"""Cut the rendered clips to the narration and draw labels, counters and heat.

    python compose.py FRAMES_DIR AUDIO_DIR OUT.mp4 [--still SECONDS,...]
"""

import argparse
import functools
import json
import math
import pathlib
import random
import subprocess
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import skia

W, H, FPS = 1920, 1080, 24
LAST = {"explode": 95, "dive": 59, "swap": 71, "make": 215, "alu": 35}
WHITE, GREY, CYAN, BLACK, LINE = 0xFFF9F9F9, 0xFF9BA4A6, 0xFFC3FFFD, 0xF20A0A0A, 0xFF383838
FONTS = {
    "sans": "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf",
    "text": "/usr/share/fonts/opentype/inter/Inter-Regular.otf",
    "mono": "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf",
}
CHAPTERS = {
    "hero": "THE MOTOR", "explode": "EXPLODED VIEW", "round": "ROUND WIRE", "plates": "ASTER COIL",
    "make": "HOW IT IS BUILT", "heat": "HEAT PATH", "alu": "WHY ALUMINIUM",
}  # fmt: skip
CUTS = 0.4  # seconds of dissolve between beats
FRAMES = AUDIO = CUES = None


def ease(t, a, b):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * (3 - 2 * t)


@functools.lru_cache(None)
def font(kind, size):
    return skia.Font(skia.Typeface.MakeFromFile(FONTS[kind]), size)


@functools.lru_cache(6)
def picture(clip, index):
    return skia.Image.open(str(FRAMES / clip / f"{index:04d}.png"))


@functools.lru_cache(400)
def points(clip, index):
    return json.loads((FRAMES / clip / f"{index:04d}.json").read_text())


def cue(beat, line, end=False):
    return CUES[beat]["lines"][line][1 if end else 0]


def run(t, start, first, last):
    """Frame index for a clip that starts playing at `start` seconds."""
    step = 1 if last >= first else -1
    return first + step * min(abs(last - first), max(0, int((t - start) * FPS)))


def source(beat, t):
    """(clip, frame, zoom, second clip and its opacity) on screen at beat time t."""
    zoom = 1 + 0.045 * t / CUES[beat]["length"]
    if beat == "hero":
        return "hero", int(t * FPS) % 24, 1, None
    if beat == "explode":
        return "explode", run(t, 0.9, 0, 95), 1, None
    if beat == "round":
        lit = ease(t, cue("round", 2) + 0.6, cue("round", 2) + 1.4)
        return "dive", run(t, 0.4, 0, 59), 1, ("gaps", 0, 0.75 * lit)
    if beat == "plates":
        return "swap", run(t, 0.5, 0, 71), 1, None
    if beat == "make":
        if t < cue("make", 3) + 0.4:
            return "make", run(t, cue("make", 1) + 1.6, 0, 160), 1, None
        return "make", run(t, cue("make", 3) + 0.4, 160, 215), 1, None
    if beat == "heat":
        return "heat", 0, 1, None
    if beat == "alu":
        return "alu", run(t, cue("alu", 2) + 0.5, 0, 35), zoom, None
    back = run(t, 0.3, 95, 0)
    if back:
        return "explode", back, 1, None
    return "hero", int((t - 0.3) * FPS - 95) % 24, 1, None


def fade(color, alpha):
    return (int((color >> 24) * alpha) << 24) | (color & 0xFFFFFF)


def paint(color, alpha=1.0, stroke=0.0):
    p = skia.Paint(AntiAlias=True, Color=fade(color, alpha))
    if stroke:
        p.setStyle(skia.Paint.kStroke_Style)
        p.setStrokeWidth(stroke)
    return p


def text(c, s, x, y, kind, size, color, alpha=1.0, align=0.0):
    f = font(kind, size)
    c.drawString(s, x - f.measureText(s) * align, y, f, paint(color, alpha))


def label(c, spot, offset, title, note, alpha, hot=False):
    """A boxed label joined to a tracked point by a thin leader."""
    if alpha <= 0:
        return
    x, y = spot[0] * W, spot[1] * H
    bx, by = x + offset[0], y + offset[1]
    wide = max(font("sans", 30).measureText(title), font("text", 23).measureText(note)) + 40
    tall = 92 if note else 58
    left = bx - wide / 2
    top = by - tall if offset[1] < 0 else by
    # Keep the box on screen while its part is still moving.
    shift = max(40 - left, 0) + min(W - 40 - wide - left, 0)
    drop = max(30 - top, 0) + min(H - 30 - tall - top, 0)
    left, top, bx, by = left + shift, top + drop, bx + shift, by + drop
    edge = CYAN if hot else LINE
    c.drawLine(x, y, bx, by, paint(CYAN if hot else GREY, alpha, 2))
    c.drawCircle(x, y, 5, paint(CYAN if hot else WHITE, alpha))
    box = skia.Rect.MakeXYWH(left, top, wide, tall)
    c.drawRect(box, paint(BLACK, alpha))
    c.drawRect(box, paint(edge, alpha, 1.5))
    text(c, title, left + 20, top + 39, "sans", 30, CYAN if hot else WHITE, alpha)
    text(c, note, left + 20, top + 73, "text", 23, GREY, alpha)


def panel(c, x, y, w, h, alpha):
    box = skia.Rect.MakeXYWH(x, y, w, h)
    c.drawRect(box, paint(BLACK, alpha))
    c.drawRect(box, paint(LINE, alpha, 1.5))


def meter(c, value, title, alpha):
    """Slot-fill gauge, bottom left."""
    x, y = 90, 806
    panel(c, x, y, 430, 190, alpha)
    text(c, title, x + 24, y + 42, "text", 24, GREY, alpha)
    text(c, f"~{value:.0f}%", x + 24, y + 122, "mono", 76, CYAN if value > 60 else WHITE, alpha)
    c.drawRect(skia.Rect.MakeXYWH(x + 24, y + 150, 382, 10), paint(LINE, alpha))
    c.drawRect(skia.Rect.MakeXYWH(x + 24, y + 150, 3.82 * value, 10), paint(CYAN if value > 60 else WHITE, alpha))


# ------------------------------------------------------------------- overlays


def draw_explode(c, t, p):
    end = cue("explode", 5) + 1.6
    dim = 1 - 0.75 * ease(t, end, end + 0.5)
    for name, line, off, title, note in (
        ("cover", 1, (210, -30), "Cover", "sealed, no vents"),
        ("rotor", 2, (30, 110), "Rotor", "carries the magnets"),
        ("housing", 4, (50, -70), "Housing", "sheds the heat"),
    ):
        s = cue("explode", line)
        label(c, p[name], off, title, note, ease(t, s, s + 0.35) * dim)
    s = cue("explode", 3)
    label(c, p["coils"], (40, -110), "Stator + coils", "steel teeth, one coil each", ease(t, s, s + 0.35), t > end)


def draw_round(c, t, p):
    s = cue("round", 1)
    gone = 1 - ease(t, cue("round", 2), cue("round", 2) + 0.3)
    label(c, p["tooth_left"], (-330, 60), "Steel tooth", "", ease(t, s - 0.4, s) * gone)
    label(c, p["wire"], (420, -60), "Round wire", "touches only at points", ease(t, s + 0.5, s + 0.9) * gone)
    s = cue("round", 2)
    meter(c, 50 * ease(t, s + 0.3, s + 2), "Slot fill, round wire (ASTER)", ease(t, s, s + 0.4))
    s = cue("round", 3)
    label(c, p["gap"], (520, -60), "Coating and air", "gaps lit in cyan", ease(t, s, s + 0.4), True)


def draw_plates(c, t, p):
    s = cue("plates", 1)
    label(c, p["plate_wide"], (480, -60), "Wide and thin", "at the ring", ease(t, s + 0.8, s + 1.2), True)
    s = cue("plates", 2)
    label(c, p["plate_narrow"], (480, -60), "Narrow and thick", "at the tooth tip", ease(t, s + 1.2, s + 1.6), True)
    s = cue("plates", 3)
    meter(c, 50 + 40 * ease(t, s + 1.4, s + 3.6), "Slot fill, plates (ASTER)", ease(t, s, s + 0.4))


STEPS = ("Flat pieces", "Press ends together", "One spiral", "Coat last")


def draw_make(c, t, p):
    starts = [cue("make", 0) + 0.8, cue("make", 1) + 1.8, cue("make", 2), cue("make", 3)]
    for i, (step, s) in enumerate(zip(STEPS, starts)):
        a = ease(t, s, s + 0.4)
        live = a > 0 and (i == 3 or t < starts[i + 1])
        x, y = 90, 760 + i * 62
        text(c, f"{i + 1}", x, y, "mono", 26, CYAN if live else GREY, a)
        text(c, step, x + 44, y, "sans", 32, WHITE if live else GREY, a)


def warp(p):
    """Plane-to-screen map for the section, from four tracked points."""
    src = [(1.7, -1), (1.7, 1), (3.3, 1), (3.3, -1)]
    rows, rhs = [], []
    for (x, y), name in zip(src, ("p0", "p1", "p2", "p3")):
        u, v = p[name][0] * W, p[name][1] * H
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        rhs += [u, v]
    return np.append(np.linalg.solve(rows, rhs), 1).reshape(3, 3)


@functools.lru_cache(None)
def heat_paths():
    """Tooth-local routes: plate to tooth, up the tooth, through yoke and housing."""
    rng, out = random.Random(4), []
    for tooth, count, speed in ((0, 120, 0.2), (1, 22, 0.11)):
        for i in range(count):
            x = rng.uniform(1.76, 2.66)
            room = x * math.tan(math.pi / 12) - 0.26
            side, lane = rng.choice((-1, 1)), rng.uniform(0.05, 0.9) * 0.25
            route = [(x, side * (0.25 + room * rng.uniform(0.3, 0.95))), (x, side * lane), (2.85, side * lane * 1.3), (3.3, side * lane * 1.8)]
            out.append((tooth, speed, (i + rng.random()) / count, route))
    return out


def draw_heat(c, t, p):
    m = warp(p)
    for tooth, speed, phase, route in heat_paths():
        s = cue("heat", 2) - 0.3 if tooth == 0 else cue("heat", 1)
        a = ease(t, s, s + 1)
        if a <= 0:
            continue
        u = (t * speed + phase) % 1
        k = 0 if u < 0.3 else 1 if u < 0.8 else 2
        lo, hi = ((0, 0.3), (0.3, 0.8), (0.8, 1))[k]
        f = (u - lo) / (hi - lo)
        x, y = (route[k][j] + (route[k + 1][j] - route[k][j]) * f for j in (0, 1))
        turn = tooth * math.pi / 6
        q = m @ (x * math.cos(turn) - y * math.sin(turn), x * math.sin(turn) + y * math.cos(turn), 1)
        a *= min(1, u / 0.1, (1 - u) / 0.12)
        c.drawCircle(q[0] / q[2], q[1] / q[2], 16, paint(CYAN, 0.16 * a))
        c.drawCircle(q[0] / q[2], q[1] / q[2], 6.5, paint(WHITE, a))
    s = cue("heat", 1)
    label(c, p["wire_left"], (-440, 60), "Round wire", "point contact", ease(t, s, s + 0.4))
    s = cue("heat", 2)
    label(c, p["plate_mid"], (470, 60), "Flat plates", "face to face with steel", ease(t, s, s + 0.4), True)
    s = cue("heat", 4) + 0.4
    a = ease(t, s, s + 0.5)
    panel(c, 90, 90, 400, 150, a)
    text(c, "IP67", 114, 168, "mono", 64, CYAN, a)
    text(c, "sealed drone motor (ASTER)", 114, 212, "text", 24, GREY, a)


def draw_alu(c, t, p):
    s = cue("alu", 1)
    for name, title, ohm, mass, hot in (("cu", "Copper", "1.0x", "1.00x", False), ("al", "Aluminium", "1.6x", "0.47x", True)):
        x, y = p[name + "_pan"][0] * W, p[name + "_pan"][1] * H + 10
        a, b = ease(t, s, s + 0.4), ease(t, cue("alu", 2) + 1.6, cue("alu", 2) + 2.1)
        color = CYAN if hot else WHITE
        panel(c, x - 170, y, 340, 150, a)
        text(c, title, x, y + 42, "sans", 30, color, a, 0.5)
        text(c, "resistivity", x - 150, y + 84, "text", 23, GREY, a)
        text(c, ohm, x + 150, y + 84, "mono", 25, WHITE, a, 1)
        text(c, "weight", x - 150, y + 122, "text", 23, GREY, b)
        text(c, mass, x + 150, y + 122, "mono", 25, color, b, 1)
    text(c, "Same current, same length. Source: ASTER / NEDO, 2023", 90, 168, "text", 25, GREY, ease(t, 3.4, 4))


def draw_close(c, t, p):
    s = cue("close", 1, True)
    a = ease(t, s - 0.2, s + 0.5)
    c.drawRect(skia.Rect.MakeWH(W, H), paint(0xFF000000, 0.72 * a))
    text(c, "The Aster coil", W / 2, 430, "sans", 84, WHITE, a, 0.5)
    text(c, "~50%  \u2192  ~90% slot fill", W / 2, 520, "mono", 44, CYAN, a, 0.5)
    for i, row in enumerate((
        "Sources: ast-aster.biz/en/technology, NEDO results deck (Feb 2023), US 12,068,653 B2, JMAG case study",
        "Figures are ASTER's own. The motor layout is illustrative. Independent explainer, not made by ASTER.",
    )):  # fmt: skip
        text(c, row, W / 2, 880 + i * 42, "text", 25, GREY, a, 0.5)


def draw_beat(c, beat, t):
    clip, index, zoom, second = source(beat, t)
    # Bicubic from 1600x900 straight to the zoomed output size.
    k = W / 1600 * zoom
    c.save()
    c.translate(W / 2, H / 2)
    c.scale(k, k)
    c.translate(-800, -450)
    sampling = skia.SamplingOptions(skia.CubicResampler.Mitchell())
    c.drawImage(picture(clip, index), 0, 0, sampling)
    if second and second[2] > 0:
        c.drawImage(picture(*second[:2]), 0, 0, sampling, skia.Paint(Alphaf=second[2]))
    c.restore()
    p = {n: (0.5 + (x - 0.5) * zoom, 0.5 + (y - 0.5) * zoom) for n, (x, y) in points(clip, index).items()}
    draw = globals().get(f"draw_{beat}")
    if draw:
        draw(c, t, p)
    if beat in CHAPTERS and not (beat == "heat" and t > cue("heat", 4)):
        a = ease(t, 0.3, 0.8)
        name = CHAPTERS[beat]
        panel(c, 90, 76, font("mono", 26).measureText(name) + 40, 52, a)
        text(c, name, 110, 111, "mono", 26, CYAN, a)


def compose(n):
    t = n / FPS
    beats = list(CUES)
    beat = max((b for b in beats if CUES[b]["start"] <= t), key=lambda b: CUES[b]["start"])
    local = t - CUES[beat]["start"]
    surface = skia.Surface(W, H)
    c = surface.getCanvas()
    c.clear(skia.ColorBLACK)
    i = beats.index(beat)
    # Clips that share a pose cut straight through; the others dissolve.
    if i and local < CUTS and beat not in ("explode", "plates"):
        before = beats[i - 1]
        draw_beat(c, before, CUES[before]["length"])
        c.saveLayerAlpha(None, int(255 * ease(local, 0, CUTS)))
        c.drawColor(skia.ColorBLACK)
        draw_beat(c, beat, local)
        c.restore()
    else:
        draw_beat(c, beat, local)
    total = CUES[beats[-1]]["start"] + CUES[beats[-1]]["length"]
    dark = max(1 - ease(t, 0, 0.6), ease(t, total - 0.8, total - 0.05))
    c.drawColor(int(dark * 255) << 24)
    return surface.makeImageSnapshot()


def pixels(n):
    return compose(n).tobytes()


def setup(frames, audio):
    global FRAMES, AUDIO, CUES
    FRAMES, AUDIO = pathlib.Path(frames), pathlib.Path(audio)
    CUES = json.loads((AUDIO / "cues.json").read_text())


def subtitles(path):
    def stamp(s):
        return f"{int(s // 3600):02d}:{int(s // 60 % 60):02d}:{int(s % 60):02d},{int(s % 1 * 1000):03d}"

    lines = [(c["start"] + a, c["start"] + b, s) for c in CUES.values() for a, b, s in c["lines"]]
    path.write_text("\n".join(f"{i}\n{stamp(a)} --> {stamp(b)}\n{s}\n" for i, (a, b, s) in enumerate(lines, 1)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames")
    ap.add_argument("audio")
    ap.add_argument("out", type=pathlib.Path)
    ap.add_argument("--still", help="write PNGs at these times instead of the film")
    args = ap.parse_args()
    setup(args.frames, args.audio)
    if args.still:
        for s in args.still.split(","):
            compose(int(float(s) * FPS)).save(str(args.out.with_name(f"still_{float(s):06.1f}.png")))
        return
    srt = args.out.with_suffix(".srt")
    subtitles(srt)
    last = list(CUES.values())[-1]
    total = int((last["start"] + last["length"]) * FPS)
    cmd = [
        "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS),
        "-i", "-", "-i", str(AUDIO / "voice.wav"), "-i", str(srt), "-map", "0:v", "-map", "1:a", "-map", "2:s",
        "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
        "-c:s", "mov_text", "-metadata:s:s:0", "language=eng", str(args.out),
    ]  # fmt: skip
    pipe = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with ProcessPoolExecutor(3, initializer=setup, initargs=(args.frames, args.audio)) as pool:
        for data in pool.map(pixels, range(total), chunksize=24):
            pipe.stdin.write(data)
    pipe.stdin.close()
    if pipe.wait():
        raise SystemExit("ffmpeg failed")


if __name__ == "__main__":
    main()
