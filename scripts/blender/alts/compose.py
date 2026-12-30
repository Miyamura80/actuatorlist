"""Cut the rendered clips to the narration, and draw labels, charts and subtitles.

    python compose.py FRAMES_DIR AUDIO_DIR OUT.mp4 [--still SECONDS,...] [--beat NAME[:SECONDS],...]
"""

import argparse
import functools
import json
import pathlib
import subprocess
from concurrent.futures import ProcessPoolExecutor

import charts
import ink
import skia
from ink import CYAN, FPS, GREY, H, W, ease, text
from story import BEATS

CUTS = 0.4  # seconds of dissolve between shots
JOINED = {("robot", "joint_explode")}  # these share a pose, so they cut straight through
FRAMES = AUDIO = CUES = None


@functools.lru_cache(8)
def picture(clip, index):
    return skia.Image.open(str(FRAMES / clip / f"{index:04d}.png"))


@functools.lru_cache(400)
def points(clip, index):
    return json.loads((FRAMES / clip / f"{index:04d}.json").read_text())


@functools.lru_cache(None)
def frames(clip):
    return json.loads((FRAMES / "clips.json").read_text())[clip]


@functools.lru_cache(None)
def nearest(clip, index):
    """The frame itself, or the closest one rendered so far when previewing."""
    if (FRAMES / clip / f"{index:04d}.png").exists():
        return index
    return min((int(p.stem) for p in (FRAMES / clip).glob("[0-9]*.png")), key=lambda n: abs(n - index))


def begins(beat, i):
    return CUES[beat["name"]]["lines"][i][0]


@functools.lru_cache(None)
def overlays(n):
    """(second it comes in, overlay) for shot n; a "|" sits at its share of the line."""
    out = []
    for i, (words, *items) in enumerate(BEATS[n]["lines"]):
        a, b, _ = CUES[BEATS[n]["name"]]["lines"][i]
        pieces = words.split("|")
        total, marks, seen = sum(map(len, pieces)), [], 0
        for piece in pieces[:-1]:
            seen += len(piece)
            marks.append(a + (b - a) * seen / total)
        out += [(marks[k] if k < len(marks) else a, item) for k, item in enumerate(items)]
    return out


def moment(beat, at):
    """Seconds into the beat, from a number or "line+seconds"."""
    if isinstance(at, str):
        line, _, extra = at.replace("-", "+-").partition("+")
        at = begins(beat, int(line)) + float(extra or 0)
    return at


def frame(beat, t):
    clip, at, count = beat["clip"], moment(beat, beat["at"]), frames(beat["clip"])
    n = max(0, int((t - at) * FPS))
    if beat["pause"]:
        stop, until = beat["pause"]
        n = max(min(n, stop), stop + int((t - moment(beat, until)) * FPS))
    if beat["mode"] == "loop":
        return clip, n % count
    return clip, max(0, count - 1 - n) if beat["mode"] == "back" else min(n, count - 1)


def shot(c, beat, t):
    """Draw the clip and return its label points in screen space."""
    clip, index = frame(beat, t)
    index = nearest(clip, index)
    z0, x0, y0, z1, x1, y1 = beat["look"]
    k = ease(t, 0, CUES[beat["name"]]["length"])
    zoom, x, y = z0 + (z1 - z0) * k, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k
    half = 0.5 / zoom
    x, y = min(1 - half, max(half, x)), min(1 - half, max(half, y))
    size = W / 1600 * zoom
    c.save()
    c.translate(W / 2 - x * W * zoom, H / 2 - y * H * zoom)
    c.scale(size, size)
    c.drawImage(picture(clip, index), 0, 0, skia.SamplingOptions(skia.CubicResampler.Mitchell()))
    c.restore()
    return {n: (0.5 + (px - x) * zoom, 0.5 + (py - y) * zoom) for n, (px, py) in points(clip, index).items()}


def draw_beat(c, n, t):
    beat = BEATS[n]
    if beat["chart"]:
        c.drawColor(skia.ColorBLACK)
        charts.draw(c, beat["chart"], t, [line[0] for line in CUES[beat["name"]]["lines"]])
        spots = {}
    else:
        spots = shot(c, beat, t)
    items = overlays(n)
    slot = [s for s, item in items if item[0] in ("card", "stat")]  # one at a time, bottom left
    for s, (kind, *args) in items:
        a = ease(t, s, s + 0.35)
        if kind in ("label", "pin"):
            point, dx, dy, title, note, hot = args
            ink.label(c, spots[point], dx, dy, title, note, a, hot, kind == "pin")
        elif kind == "foot":
            ink.foot(c, spots[args[0]], *args[1:], a)
        elif kind in ("card", "stat"):
            after = [x for x in slot if x > s]
            if after:
                a *= 1 - ease(t, after[0] - 0.3, after[0])
            getattr(ink, kind)(c, *args, a)
        else:
            ink.fit(c, kind == "good", args[0], t, s)
    if beat["tag"]:
        a = ease(t, 0.2, 0.6)
        ink.panel(c, 90, 76, ink.wide(beat["tag"], "mono", 26) + 40, 52, a)
        text(c, beat["tag"], 110, 111, "mono", 26, CYAN, a)
    if beat["source"]:
        text(c, beat["source"], 90, 1030, "text", 22, GREY, ease(t, 0.8, 1.2))


def compose(n):
    t = n / FPS
    k = max(i for i, b in enumerate(BEATS) if CUES[b["name"]]["start"] <= t)
    local = t - CUES[BEATS[k]["name"]]["start"]
    surface = skia.Surface(W, H)
    c = surface.getCanvas()
    c.clear(skia.ColorBLACK)
    if k and local < CUTS and (BEATS[k - 1]["name"], BEATS[k]["name"]) not in JOINED:
        draw_beat(c, k - 1, CUES[BEATS[k - 1]["name"]]["length"] + local)
        c.saveLayerAlpha(None, int(255 * ease(local, 0, CUTS)))
        c.drawColor(skia.ColorBLACK)
        draw_beat(c, k, local)
        c.restore()
    else:
        draw_beat(c, k, local)
    last = CUES[BEATS[-1]["name"]]
    total = last["start"] + last["length"]
    dark = max(1 - ease(t, 0, 0.6), ease(t, total - 0.8, total - 0.05))
    c.drawColor(int(dark * 255) << 24)
    return surface.makeImageSnapshot()


def pixels(n):
    return compose(n).tobytes()


def setup(frames_dir, audio):
    global FRAMES, AUDIO, CUES
    FRAMES, AUDIO = pathlib.Path(frames_dir), pathlib.Path(audio)
    CUES = json.loads((AUDIO / "cues.json").read_text())


def subtitles(path):
    def stamp(s):
        return f"{int(s // 3600):02d}:{int(s // 60 % 60):02d}:{int(s % 60):02d},{int(s % 1 * 1000):03d}"

    out = []
    for cue in CUES.values():
        for a, b, words in cue["lines"]:
            # Split long lines into pieces of even length, so no word is left alone.
            tokens, parts, rows = words.split(), -(-len(words) // 84), [[]]
            for token in tokens:
                done = sum(len(" ".join(row)) + 1 for row in rows)
                if rows[-1] and done >= len(words) * len(rows) / parts - len(token) / 2:
                    rows.append([])
                rows[-1].append(token)
            total, seen = len(words), 0
            for row in rows:
                size = len(" ".join(row)) + 1
                start, seen = seen, seen + size
                out.append((cue["start"] + a + (b - a) * start / total, cue["start"] + a + (b - a) * min(1, seen / total), " ".join(row)))
    path.write_text("\n".join(f"{i}\n{stamp(a)} --> {stamp(b)}\n{s}\n" for i, (a, b, s) in enumerate(out, 1)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames")
    ap.add_argument("audio")
    ap.add_argument("out", type=pathlib.Path)
    ap.add_argument("--still", help="write PNGs at these times instead of the film")
    ap.add_argument("--beat", help="write PNGs of these shots, at a second or near the end")
    args = ap.parse_args()
    setup(args.frames, args.audio)
    if args.still or args.beat:
        stills = [(f"still_{float(s):06.1f}", float(s)) for s in (args.still or "").split(",") if s]
        for name in (args.beat or "").split(","):
            name, _, s = name.partition(":")
            if name:
                cue = CUES[name]
                stills.append((f"beat_{name}{s}", cue["start"] + (float(s) if s else cue["length"] - 0.15)))
        for name, s in stills:
            compose(int(s * FPS)).save(str(args.out.with_name(f"{name}.png")))
        return
    srt = args.out.with_suffix(".srt")
    subtitles(srt)
    last = CUES[BEATS[-1]["name"]]
    total = int((last["start"] + last["length"]) * FPS)
    cmd = [
        "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS),
        "-i", "-", "-i", str(AUDIO / "voice.wav"), "-i", str(srt), "-map", "0:v", "-map", "1:a", "-map", "2:s",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
        "-c:s", "mov_text", "-metadata:s:s:0", "language=eng", str(args.out),
    ]  # fmt: skip
    pipe = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with ProcessPoolExecutor(3, initializer=setup, initargs=(args.frames, args.audio)) as pool:
        # Feed the pool in slices, so finished frames never pile up in memory.
        for first in range(0, total, 240):
            for data in pool.map(pixels, range(first, min(total, first + 240)), chunksize=8):
                pipe.stdin.write(data)
    pipe.stdin.close()
    if pipe.wait():
        raise SystemExit("ffmpeg failed")


if __name__ == "__main__":
    main()
