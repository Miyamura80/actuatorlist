"""Cut the rendered clips to the narration and draw every label, number and chart.

    python compose.py FRAMES_DIR AUDIO_DIR OUT.mp4 [--still SECONDS,...] [--jobs 4]
    python compose.py FRAMES_DIR AUDIO_DIR OUT_DIR --sheet BEAT,...   # one still per label, for checks

Frames that are not rendered yet fall back to the nearest one.
"""

import argparse
import bisect
import functools
import json
import pathlib
import subprocess
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import skia
from canvas import BLACK, CYAN, FPS, GREY, LINE, WHITE, H, W, bar, ease, paint, panel, text, width
from charts import DATA, FULL, side
from flow import middle, motion

DISSOLVE = 0.4
CARD_TOP, CARD_H = 874, 136
SHIFT = -250  # the picture slides left to make room for a side chart
DROP = {"versus": 110, "cut": 110, "explode": 70}  # shots framed high, moved down on black
KEEP = {"explode": 3, "magnetising": 1, "coating": 3, "fit-motor": 1, "fit-gear": 1, "fit-back": 2}  # labels on screen at once; the rest fade
PICKS_AT = {"trade-gear": (1180, 180)}  # choice cards placed under the part they name
# Clips whose action should wait for a sentence, as (beat, sentence index).
WAIT = {"grating-lithography": 2, "cut": 0, "takeapart": 0, "coating": 2, "magnetising": 4, "sintering": 0, "field-pressing": 1, "grain-boundary-diffusion": 4}
# Assembly shots follow the voice: (time in the beat, frame) pairs, straight lines between them.
SYNC = {
    "fit-motor": ((0, 0), (8.0, 6), (13.5, 52), (16.4, 54), (21.0, 112), (26.9, 131)),
    "fit-gear": ((0, 0), (1.5, 2), (4.1, 36), (6.9, 64), (10.4, 92), (16.4, 94), (19.5, 132), (20.6, 148), (23.1, 155)),
    "fit-back": ((0, 0), (3.7, 2), (5.5, 34), (6.6, 60), (8.0, 86), (11.7, 90), (13.4, 124), (23.6, 131)),
}
PUBLISHER = {
    "International Islamic University Malaysia": "IIU Malaysia", "Vietnam Journal of Science, Technology and Engineering": "Vietnam J. Sci. Tech.", "PatSnap (CNIPA patent CN1702785A)": "patent CN1702785A",
    "Critical Materials Institute (Idaho National Laboratory)": "Critical Materials Inst.", "Case Western Reserve University": "Case Western Reserve", "Surface and Coatings Technology": "Surf. Coat. Technol.",
    "SAC (via Chinese Standard)": "GB/T 14118", "doc.surf (Wikipedia mirror)": "Wikipedia mirror", "Tetsu-to-Hagane (ISIJ)": "ISIJ journal", "National Central University (Taiwan)": "National Central Univ.",
    "Machinery & Electronics (via NAPSTIC)": "NAPSTIC", "THK (distributor copy)": "THK catalogue", "iC-Haus (via dtsheet)": "iC-Haus", "University of British Columbia": "Univ. of British Columbia", "Wikipedia": "Wikipedia",
}  # fmt: skip
# Units and names that read better on screen than the raw catalogue label.
SHOWN = {
    ("flexspline-forming", 0): ("under 1 mm", "Wall thickness"), ("flexspline-forming", 1): ("0.6%", "Wall, share of diameter"), ("screw-hardening", 0): ("56 HRC", "Surface, at least"), ("screw-thread-grinding", 0): ("under 2 \u00b5m", "Turn-to-turn error"),
    ("electrolysis", 1): ("8 kWh/kg", "Energy, per kg Nd"), ("scrap-recycling", 1): ("about 1%", "Of that scrap, recycled"), ("strip-casting", 0): ("~10,000 K/s", "Cooling rate"), ("strain-wave-testing", 0): ("under 1 arc-min", "Transmission error"),
    ("strain-wave-assembly", 0): ("50 to 160 : 1", "Single-stage ratio"), ("magnetic-pole-writing", 1): ("\u00b10.16\u00b0", "Ring error"), ("encoder-calibration", 0): ("\u00b11.9 arc-sec", "550 mm ring, installed"), ("sintering", 1): ("400 to 600 \u00b0C", "Second hold"),
    ("open-pit-mining", 0): ("7.06%", "Oxide in the ore, Mountain Pass"), ("open-pit-mining", 1): ("390,000 t", "World output, as oxide"), ("beneficiation", 0): ("60%", "Oxide in the concentrate"), ("ionic-clay-leaching", 0): ("0.05 to 0.3%", "Rare earth in the clay"),
    ("cracking", 0): ("90%", "Chinese concentrate, acid roasted"), ("solvent-extraction", 0): ("62 stages", "To split Pr from Nd"), ("solvent-extraction", 1): ("1.7 : 1", "Preference, Nd over Pr"), ("field-pressing", 0): ("50 to 70%", "Of full density"),
    ("machining", 0): ("55 to 75%", "Of the block ends as product"), ("bearing-steel-refining", 0): ("5.8 ppm", "Oxygen left"), ("bearing-steel-refining", 1): ("2 to 3x", "Fatigue life"), ("roller-thread-grinding", 0): ("7 to 14", "Rollers in one nut"),
    ("rolling-element-sorting", 0): ("0.08 \u00b5m", "Diameter variation, G3 ball"), ("interpolation-asic", 0): ("16 bit", "Per line of the scale"), ("scrap-recycling", 0): ("20 to 30%", "Magnets rejected in the plant"),
    ("raceway-superfinishing", 2): ("6 s", "Finishing time in one test"), ("flexspline-shot-peening", 0): ("470 MPa", "Squeeze left in the surface"), ("screw-hardening", 1): ("", ""), ("coating", 0): ("10 to 20 \u00b5m", "All three layers"),
    ("hydrogen-decrepitation", 1): ("300 to 400 \u00b0C", "Heating to drive gas out"), ("bearing-assembly", 0): ("4 \u00b5m", "Wobble, P5 grade"), ("bearing-assembly", 1): ("2.5 \u00b5m", "Wobble, P2 grade"),
}  # fmt: skip
FRAMES = AUDIO = None
SHEET, STARTS, CLIPS = [], [], {}


def setup(frames, audio):
    global FRAMES, AUDIO
    FRAMES, AUDIO = pathlib.Path(frames), pathlib.Path(audio)
    SHEET[:] = json.loads((AUDIO / "cues.json").read_text())
    STARTS[:] = [b["start"] for b in SHEET]
    CLIPS.update(json.loads((FRAMES / "clips.json").read_text()))


@functools.lru_cache(64)
def ready(clip):
    return sorted(int(p.stem) for home in (FRAMES, FRAMES / "tween") for p in (home / clip).glob("[0-9]*.png"))


def nearest(clip, i):
    have = ready(clip)
    k = bisect.bisect_left(have, i)
    return min(have[max(0, k - 1) : k + 1], key=lambda f: (abs(f - i), f))


@functools.lru_cache(80)
def picture(clip, i):
    path = FRAMES / clip / f"{i:04d}.png"
    return skia.Image.open(str(path if path.exists() else FRAMES / "tween" / clip / path.name)).makeRasterImage()


@functools.lru_cache(4)
def pair(clip, i, q):
    pics = [picture(clip, j).toarray(colorType=skia.kBGRA_8888_ColorType)[..., :3].copy() for j in (i, q)]
    return *pics, motion(*pics)


def picture_at(clip, i, q, blend):
    """The picture between two frames, with parts moved along instead of faded over each other."""
    if q == i or blend < 0.02:
        return picture(clip, i)
    bgr = middle(*pair(clip, i, q), blend)
    return skia.Image.fromarray(np.dstack([bgr, np.full(bgr.shape[:2], 255, np.uint8)]), colorType=skia.kBGRA_8888_ColorType)


@functools.lru_cache(4000)
def points(clip, i):
    path = FRAMES / clip / f"{i:04d}.json"
    if path.exists():
        return json.loads(path.read_text())
    a, b = (json.loads((FRAMES / clip / f"{j:04d}.json").read_text()) for j in (i - 1, i + 1))
    return {k: [(a[k][0] + b[k][0]) / 2, (a[k][1] + b[k][1]) / 2] for k in a}


# ------------------------------------------------------------------ timeline


@functools.lru_cache(None)
def shots(n):
    """[(start, end, clip, reversed)] inside beat n."""
    beat = SHEET[n]
    marks = [(0.0, beat["clip"])] + [(t - 0.15, a[0]) for t, k, a in beat["cues"] if k == ">"]
    ends = [m[0] for m in marks[1:]] + [beat["length"] + DISSOLVE]
    return [(a, b, c.rstrip("~"), c.endswith("~")) for (a, c), b in zip(marks, ends)]


def frame_at(n, shot, t):
    """(frame, next frame, blend) of a shot at beat time t."""
    start, end, clip, back = shot
    total, loop = CLIPS[clip]
    if clip in SYNC:
        f = float(np.interp(t, *zip(*SYNC[clip])))
        return int(f), min(total - 1, int(f) + 1), f % 1
    begin = start + 0.3
    if start == 0 and clip in WAIT and SHEET[n]["id"] == clip or clip in ("cut", "takeapart"):
        begin = SHEET[n]["lines"][min(WAIT.get(clip, 0), len(SHEET[n]["lines"]) - 1)][0]
    if back:
        begin = 0.5
    # Shots without a loop may run down to half speed, so the action fills the talk.
    rate = 1.0 if loop else min(1.0, max(0.5, total / FPS / max(0.1, (end - begin) * 0.62)))
    f = max(0.0, (t - begin) * FPS * rate)
    if f >= total - 1:
        if loop:
            k = total - loop + (int(round(f)) - total) % loop if f >= total else total - 1
            return k, k, 0.0
        f = total - 1
    if back:
        f = total - 1 - f
    a = int(f)
    return a, min(total - 1, a + 1), (f - a if rate < 1 else 0.0)


def zoom_at(n, t):
    return 1 + 0.035 * min(1, t / SHEET[n]["length"])


def slide(n, t):
    """Sideways move of the picture, for beats with a side chart."""
    when = [x for x, k, _ in SHEET[n]["cues"] if k == "B"]
    return SHIFT * ease(t, when[0] - 0.9, when[0] + 0.1) if when else 0.0


def drop(n):
    beat = SHEET[n]
    return 0 if beat["id"] in PICKS_AT else DROP.get(beat["clip"], 0)


def to_screen(n, t, x, y):
    z = zoom_at(n, t)
    return W / 2 + (x - 0.5) * W * z + slide(n, t), H / 2 + drop(n) + (y - 0.5) * H * z


# ------------------------------------------------------------------- labels


def crosses(line, box):
    """Whether a leader runs behind a box."""
    x0, y0, x1, y1 = line
    spots = [(x0 + (x1 - x0) * k / 12, y0 + (y1 - y0) * k / 12) for k in range(12)]
    return any(box[0] - 6 < x < box[2] + 6 and box[1] - 6 < y < box[3] + 6 for x, y in spots)


@functools.lru_cache(None)
def layout(n):
    """Fixed box places for every label of a beat: near the part, off the subject, clear of other boxes."""
    beat, out, taken = SHEET[n], [], []
    cards = [c for c in beat["cues"] if c[1] in "KCP"]
    if any(c[1] == "P" for c in beat["cues"]):
        taken.append((0, 850, W, H))
    elif cards:
        taken.append((0, CARD_TOP - 24, 100 + 480 * len(cards), H))
    if any(c[1] == "B" for c in beat["cues"]):
        taken.append((1250, 200, W, 720))
    if any(c[1] == "F" for c in beat["cues"]):
        taken.append((1280, 740, W, H))
    taken.append((0, 0, 760, 190))
    masks, leads = {}, []
    for t, kind, args in beat["cues"]:
        if kind != "L":
            continue
        shot = next(s for s in shots(n) if s[0] <= t + 0.01 < s[1])
        name, title, note = args[0], args[1], args[2] if len(args) > 2 else ""
        w = max(width(title, "sans", 29), width(note, "text", 22)) + 38
        h = 88 if note else 56
        # Judge against the picture a little after the cue, when the label is being read.
        look = min(t + 2.2, shot[1] - 0.2)
        i = nearest(shot[2], frame_at(n, shot, look)[0])
        if (shot[2], i) not in masks:
            img = picture(shot[2], i).resize(160, 90)
            luma = img.toarray()[..., :3].max(axis=2) > 26
            if shot[2] in SYNC:  # the part is still sliding in, so keep clear of its way as well
                for wait in (0.3, 0.9, 1.5):
                    path = picture(shot[2], nearest(shot[2], frame_at(n, shot, t + wait)[0])).resize(160, 90)
                    luma = luma | (path.toarray()[..., :3].max(axis=2) > 26)
            masks[shot[2], i] = luma
        x, y = to_screen(n, look, *points(shot[2], i)[name])
        best = None
        for left in range(40, int(W - 40 - w), 40):
            for top in range(40, int(H - 40 - h), 32):
                right, foot = left + w, top + h
                cx, cy = min(max(x, left), right), min(max(y, top), foot)
                reach = ((cx - x) ** 2 + (cy - y) ** 2) ** 0.5
                if reach < 70:
                    continue
                hit = sum(max(0, min(right + 16, b[2]) - max(left - 16, b[0])) * max(0, min(foot + 14, b[3]) - max(top - 14, b[1])) for b in taken)
                m = masks[shot[2], i]
                dx, dy = slide(n, look), drop(n)
                patch = m[int(max(0, (top - dy) / 12)) : int(foot / 12) + 1, int(max(0, (left - dx) / 12)) : int(max(0, (right - dx) / 12)) + 1]
                cost = reach + 2200 * (patch.mean() if patch.size else 0) + (5000 + hit if hit > 0 else 0)
                cost += 2500 * sum(crosses((x, y, cx, cy), b) for b in taken[1:]) + 2500 * sum(crosses(s, (left, top, right, foot)) for s in leads)
                if best is None or cost < best[0]:
                    best = (cost, left, top, (x, y, cx, cy))
        _, left, top, lead = best
        leads.append(lead)
        taken.append((left, top, left + w, top + h))
        out.append((t, shot, name, title, note, left, top, w, h))
    return out


def draw_labels(c, n, t):
    marks = layout(n)
    keep = KEEP.get(SHEET[n]["clip"], 4)
    for j, (at, shot, name, title, note, left, top, w, h) in enumerate(marks):
        a = ease(t, at, at + 0.35)
        later = marks[j + keep][0] if j + keep < len(marks) else 1e9
        later = min([later] + [m[0] for m in marks[j + 1 :] if m[2] == "cover"])  # the cover hides whatever is behind it
        a *= 1 - ease(t, later - 0.1, later + 0.3)
        a *= 1 - ease(t, shot[1] - 0.35, shot[1]) if shot[1] < SHEET[n]["length"] else 1
        if a <= 0:
            continue
        i, j2, blend = frame_at(n, shot, t)
        p, q = points(shot[2], nearest(shot[2], i))[name], points(shot[2], nearest(shot[2], j2))[name]
        x, y = to_screen(n, t, p[0] + (q[0] - p[0]) * blend, p[1] + (q[1] - p[1]) * blend)
        ex, ey = min(max(x, left + 18), left + w - 18), min(max(y, top), top + h)
        if top < y < top + h:
            ex = left if x < left else left + w
            ey = min(max(y, top + 14), top + h - 14)
        # A part that leaves the picture takes its label with it.
        a *= 1 - max(0.0, min(1.0, max(-x, x - W, -y, y - H) / 60))
        if a <= 0:
            continue
        c.drawLine(x, y, ex, ey, paint(BLACK, 0.55 * a, 5))
        c.drawLine(x, y, ex, ey, paint(GREY, a, 2))
        c.drawCircle(x, y, 7, paint(BLACK, a))
        c.drawCircle(x, y, 5, paint(WHITE, a))
        panel(c, left, top, w, h, a)
        text(c, title, left + 19, top + 37, "sans", 29, WHITE, a)
        text(c, note, left + 19, top + 70, "text", 22, GREY, a)


# -------------------------------------------------------------------- cards


def cards(n):
    """[(time, value, name, source)] number cards along the bottom."""
    beat, out = SHEET[n], []
    for t, kind, args in beat["cues"]:
        if kind == "K":
            k = int(args[0]) - 1
            key = DATA["steps"][beat["id"]]["keys"][k]
            value, name = SHOWN.get((beat["id"], k), (key["value"], key["label"]))
            out.append((t, value, name, f"{key['status']}: {PUBLISHER.get(key['by'], key['by'])}, {key['year']}"))
        elif kind == "C":
            out.append((t, args[0], args[1], ":".join(args[2:]).strip()))
    return out


def draw_cards(c, n, t):
    x = 90
    for at, value, name, source in cards(n):
        w = max(width(value, "mono", 46), width(name, "text", 24), width(source, "text", 20)) + 48
        a = ease(t, at, at + 0.4)
        if a > 0:
            panel(c, x, CARD_TOP, w, CARD_H, a)
            text(c, value, x + 24, CARD_TOP + 54, "mono", 46, CYAN, a)
            text(c, name, x + 24, CARD_TOP + 88, "text", 24, WHITE, a)
            text(c, source, x + 24, CARD_TOP + 118, "text", 20, GREY, a)
        x += w + 24
    x = 90
    picks = [q for q in SHEET[n]["cues"] if q[1] == "P"]
    for k, (at, _, (title, use)) in enumerate(picks):
        x = PICKS_AT.get(SHEET[n]["id"], {k: x})[k]
        a = ease(t, at, at + 0.4)
        w = max(width(title, "sans", 34), width(use, "text", 28)) + 60
        w = max(w, 560)
        if a > 0:
            panel(c, x, CARD_TOP, w, 122, a)
            text(c, title, x + 28, CARD_TOP + 52, "sans", 34, CYAN, a)
            text(c, use, x + 28, CARD_TOP + 94, "text", 28, WHITE, a)
        x += w + 24
    if picks:
        a = ease(t, picks[0][0], picks[0][0] + 0.4)
        text(c, "Our engineering view", W - 90, 1052, "text", 22, GREY, a, 1)
    for at, kind, args in SHEET[n]["cues"]:
        if kind == "F" and t > at - 0.1:
            a = ease(t, at, at + 0.5)
            big = f"{args[0].strip()} : {args[1].strip()}" if len(args) == 3 else args[0]
            panel(c, 1300, 760, 530, 250, a, CYAN)
            text(c, big, 1565, 890, "mono", 104, CYAN, a, 0.5)
            text(c, args[-1].split(",")[0], 1565, 940, "text", 25, WHITE, a, 0.5)
            text(c, "from the tooth counts drawn here", 1565, 974, "text", 21, GREY, a, 0.5)
        if kind == "B":
            if t > at:
                side(c, args[0], t - at)


def plate(c, n, a, w):
    """Dark backing for the chapter tag, so it stays readable over a bright picture."""
    beat = SHEET[n]
    step = DATA["steps"].get(beat["id"])
    if step:
        same = [s for s in DATA["steps"].values() if (s["chain"] if step["chain"] == "magnet" else s["cluster"]) == (step["chain"] if step["chain"] == "magnet" else step["cluster"])]
        panel(c, 90, 60, max(w + 30 + 15 * len(same), width(step["label"], "sans", 32) + 40), 110, a)
    elif beat["id"] in EXTRA:
        panel(c, 90, 60, 370, 146, a)
    else:
        panel(c, 90, 60, w, 50, a)


def draw_tag(c, n, t):
    beat = SHEET[n]
    a = 1.0 if n and SHEET[n - 1]["chapter"] == beat["chapter"] else ease(t, 0.2, 0.7)
    w = width(beat["chapter"], "mono", 26) + 40
    plate(c, n, a, w)
    text(c, beat["chapter"], 110, 94, "mono", 26, CYAN, a)
    step = DATA["steps"].get(beat["id"])
    if step:
        group = [k for k, s in DATA["steps"].items() if s["chain"] == "magnet"] if step["chain"] == "magnet" else [k for k, s in DATA["steps"].items() if s["cluster"] == step["cluster"]]
        k = group.index(beat["id"])
        text(c, step["label"], 110, 150, "sans", 32, WHITE, ease(t, 0.25, 0.7))
        for j in range(len(group)):
            on = j < k or (j == k and t > 0.4)
            bar(c, 110 + w + j * 15, 72, 9, 26, CYAN if j == k else GREY if on else LINE, a * (1 if j <= k else 0.9))
    elif beat["chapter"] == "THE MOTOR":
        text(c, EXTRA[beat["id"]], 110, 150, "sans", 32, WHITE, ease(t, 0.25, 0.7))
        text(c, "extra step, not on the page", 110, 186, "text", 22, GREY, ease(t, 0.25, 0.7))


EXTRA = {"lamination-stamping": "Stamping the steel", "winding": "Winding", "impregnation": "Resin filling", "housing-casting": "Casting the housing", "board-assembly": "Driver board"}


# -------------------------------------------------------------------- frames


def draw_picture(c, n, t):
    beat = SHEET[n]
    if beat["clip"].startswith("@"):
        c.drawColor(skia.ColorBLACK)
        return
    sampling = skia.SamplingOptions(skia.CubicResampler.Mitchell())
    c.save()
    k = W / 1600 * zoom_at(n, t)
    c.translate(W / 2 + slide(n, t), H / 2 + drop(n))
    c.scale(k, k)
    c.translate(-800, -450)
    live = [s for s in shots(n) if s[0] <= t < s[1] + DISSOLVE]
    for j, shot in enumerate(live[-2:]):
        i, q, blend = frame_at(n, shot, t)
        a = ease(t, shot[0], shot[0] + DISSOLVE) if j else 1.0
        i, q = nearest(shot[2], i), nearest(shot[2], q)
        full = skia.Rect.MakeWH(1600, 900)  # small preview frames work too
        c.drawImageRect(picture_at(shot[2], i, q, blend), full, sampling, skia.Paint(Alphaf=a))
    c.restore()


def draw_beat(c, n, t):
    beat = SHEET[n]
    c.drawColor(skia.ColorBLACK)
    draw_picture(c, n, t)
    if beat["clip"].startswith("@"):
        on = {int(a[0]): x for x, k, a in beat["cues"] if k == "H"}
        FULL[beat["clip"][1:]](c, t, [ln[0] for ln in beat["lines"]], on)
    else:
        draw_labels(c, n, t)
    draw_cards(c, n, t)
    draw_tag(c, n, t)


def compose(seconds):
    n = max(0, bisect.bisect_right(STARTS, seconds + 1e-6) - 1)
    t = seconds - STARTS[n]
    surface = skia.Surface(W, H)
    c = surface.getCanvas()
    c.clear(skia.ColorBLACK)
    if t < DISSOLVE and n:
        draw_beat(c, n - 1, SHEET[n - 1]["length"] + t)
        c.saveLayerAlpha(None, int(255 * ease(t, 0, DISSOLVE)))
        draw_beat(c, n, t)
        c.restore()
    else:
        draw_beat(c, n, t)
    whole = SHEET[-1]["start"] + SHEET[-1]["length"]
    dark = max(1 - ease(seconds, 0, 0.8), ease(seconds, whole - 1.0, whole - 0.1))
    if dark > 0:
        c.drawRect(skia.Rect.MakeWH(W, H), paint(0xFF000000, dark))
    return surface.makeImageSnapshot()


def piece(job):
    frames, audio, path, first, last = job
    setup(frames, audio)
    if path.exists():
        return path
    part = path.with_suffix(".part.mp4")
    enc = subprocess.Popen(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "bgra",
            "-s",
            f"{W}x{H}",
            "-r",
            str(FPS),
            "-i",
            "-",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "20",
            "-pix_fmt",
            "yuv420p",
            "-colorspace",
            "bt709",
            "-color_primaries",
            "bt709",
            "-color_trc",
            "bt709",
            "-vf",
            "scale=out_color_matrix=bt709",
            "-threads",
            "2",
            str(part),
        ],
        stdin=subprocess.PIPE,
    )
    for f in range(first, last):
        enc.stdin.write(compose(f / FPS).toarray(colorType=skia.kBGRA_8888_ColorType).tobytes())
    enc.stdin.close()
    assert enc.wait() == 0
    part.rename(path)
    return path


def stamp(s):
    ms = int(round(s * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def subtitles(path):
    rows = []
    for beat in SHEET:
        for a, b, words in beat["lines"]:
            parts = [words]
            if len(words) > 84:
                mid = min((i for i, ch in enumerate(words) if ch == " "), key=lambda i: abs(i - len(words) / 2))
                parts = [words[:mid], words[mid + 1 :]]
            at = beat["start"] + a
            for p in parts:
                end = at + (b - a) * len(p) / sum(map(len, parts))
                rows.append((at, end + 0.12, p))
                at = end
    path.write_text("".join(f"{i}\n{stamp(a)} --> {stamp(min(b, rows[i][0]) if i < len(rows) else b)}\n{p}\n\n" for i, (a, b, p) in enumerate(rows, 1)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames")
    ap.add_argument("audio")
    ap.add_argument("out", type=pathlib.Path)
    ap.add_argument("--still")
    ap.add_argument("--sheet")
    ap.add_argument("--jobs", type=int, default=4)
    args = ap.parse_args()
    setup(args.frames, args.audio)
    if args.still or args.sheet:
        args.out.mkdir(parents=True, exist_ok=True)
        times = [float(x) for x in args.still.split(",")] if args.still else []
        if args.sheet:
            # The end of a beat shows all of its labels and cards together.
            ids = [b["id"] for b in SHEET] if args.sheet == "all" else args.sheet.split(",")
            times = [b["start"] + b["length"] - 0.7 for b in SHEET if b["id"] in ids and (b["clip"][0] == "@" or all((FRAMES / s[2]).exists() and ready(s[2]) for s in shots(SHEET.index(b))))]
        for t in times:
            compose(t).save(str(args.out / f"{t:09.3f}.png"))
        return
    whole = SHEET[-1]["start"] + SHEET[-1]["length"]
    total, size = int(whole * FPS), 24 * 60
    work = args.out.with_suffix(".parts")
    work.mkdir(exist_ok=True)
    jobs = [(args.frames, args.audio, work / f"{a:06d}.mp4", a, min(total, a + size)) for a in range(0, total, size)]
    with ProcessPoolExecutor(args.jobs) as pool:
        paths = []
        for p in pool.map(piece, jobs):
            paths.append(p)
            print(f"{len(paths)}/{len(jobs)}", flush=True)
    listing = work / "list.txt"
    listing.write_text("".join(f"file '{p.resolve()}'\n" for p in paths))
    srt = args.out.with_suffix(".srt")
    subtitles(srt)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(listing),
            "-i",
            str(AUDIO / "voice.wav"),
            "-i",
            str(srt),
            "-map",
            "0:v",
            "-map",
            "1:a",
            "-map",
            "2:s",
            "-c:v",
            "copy",
            "-af",
            "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ar",
            "48000",
            "-c:a",
            "aac",
            "-b:a",
            "160k",
            "-c:s",
            "mov_text",
            "-metadata:s:s:0",
            "language=eng",
            "-movflags",
            "+faststart",
            str(args.out),
        ],
        check=True,
    )


if __name__ == "__main__":
    main()
