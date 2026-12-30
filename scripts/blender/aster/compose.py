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
WHITE, GREY, CYAN, BLACK, LINE = 0xFFF9F9F9, 0xFF9BA4A6, 0xFFC3FFFD, 0xF20A0A0A, 0xFF383838
COPPER, ALUMINIUM = 0xFFE8925F, 0xFFDDE1E4
FONTS = {
    "sans": "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf",
    "text": "/usr/share/fonts/opentype/inter/Inter-Regular.otf",
    "mono": "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf",
}
CHAPTERS = {
    "drone": "THE DRONE", "hero": "THE MOTOR", "explode": "EXPLODED VIEW", "wrap": "TWO WAYS TO MAKE A COIL", "round": "ROUND WIRE", "plates": "ASTER COIL",
    "make": "HOW IT IS BUILT", "heat": "HEAT PATH", "curve": "HOW LONG IT CAN RUN",
    "alu": "WHY ALUMINIUM", "metals": "COPPER OR ALUMINIUM",
    "loss": "CATCH 1 OF 6: HIGH SPEED", "joints": "CATCH 2 OF 6: JOINTS", "coating": "CATCH 3 OF 6: INSULATION", "tooling": "CATCH 4 OF 6: COST",
    "layout": "CATCH 5 OF 6: MOTOR SHAPE", "warm": "CATCH 6 OF 6: THE HOUSING", "verdict": "WHERE IT FITS",
}  # fmt: skip
CATCH = ("loss", "joints", "coating", "tooling", "layout", "warm", "verdict")
HOT = 0xFFFF8A4C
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
    if beat == "drone":
        return "drone", run(t, CUES[beat]["length"] - 149 / FPS - 0.1, 0, 149), 1, None
    if beat == "wrap":
        if t < cue("wrap", 3) + 0.5:
            return "wrap", run(t, cue("wrap", 1) + 0.4, 0, 73), 1, None
        return "wrap", run(t, cue("wrap", 3) + 0.5, 73, 119), 1, None
    if beat == "metals":
        return "metals", run(t, 0.2, 0, 59), 1, None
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
    if beat in ("heat", "curve"):
        return "heat", 0, 1, None
    if beat == "alu":
        return "alu", run(t, cue("alu", 2) + 0.5, 0, 35), zoom, None
    if beat in CATCH:
        return *catch_source(beat, t), 1, None
    back = run(t, 0.3, 95, 0)
    if back:
        return "explode", back, 1, None
    return "hero", int((t - 0.3) * FPS - 95) % 24, 1, None


def catch_source(beat, t):
    if beat == "loss":
        return "loss", run(t, cue("loss", 2) + 0.6, 0, 95)
    if beat == "verdict":
        return "drone", int(t * FPS) % 8  # eight frames are close to half a propeller turn
    if beat == "layout":
        return "layout", run(t, cue("layout", 2) - 1.2, 0, 71)
    if beat == "warm":
        # Both clips turn the hub a quarter turn a second, so they join on a whole second.
        start = math.ceil(cue("warm", 1))
        n = int((t - start) * FPS)
        return ("hero", int(t * FPS) % 24) if t < start else ("warm", n if n < 48 else 24 + n % 24)
    # The rest play a first part with line 1 and a second part with line 2.
    split, last, wait = {"joints": (78, 119, 1.6), "coating": (47, 71, 0.6), "tooling": (46, 95, 0.2)}[beat]
    if t < cue(beat, 2):
        return beat, run(t, cue(beat, 1) + wait, 0, split)
    n = split + int((t - cue(beat, 2)) * FPS)
    if beat == "coating" and n > last:
        return beat, 60 + n % 12  # keep the arc flickering
    return beat, min(n, last)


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
    text(c, f"~{value:.0f}%", x + 24, y + 122, "mono", 76, CYAN if value > 60 else COPPER, alpha)
    c.drawRect(skia.Rect.MakeXYWH(x + 24, y + 150, 382, 10), paint(LINE, alpha))
    c.drawRect(skia.Rect.MakeXYWH(x + 24, y + 150, 3.82 * value, 10), paint(CYAN if value > 60 else COPPER, alpha))


# ------------------------------------------------------------------- overlays


def draw_drone(c, t, p):
    a = ease(t, cue("drone", 1), cue("drone", 1) + 0.4) * (1 - ease(t, cue("drone", 2) - 0.2, cue("drone", 2) + 0.2))
    label(c, p["motor"], (-230, 110), "Motor", "one on every arm", a, True)


def draw_wrap(c, t, p):
    # The cut halves drop past the captions, so hide them until the halves are gone.
    s = cue("wrap", 3) + 0.5
    clear = 1 - ease(t, s, s + 0.3) + ease(t, s + 1.5, s + 1.9)
    for name, line, title, note, color in (
        ("round_coil_foot", 1, "Round copper wire", "wound turn by turn", COPPER),
        ("aster_coil_foot", 2, "Aster coil", "flat plates, coated cyan here", CYAN),
    ):  # fmt: skip
        a = ease(t, cue("wrap", line), cue("wrap", line) + 0.4) * clear
        x, y = p[name][0] * W, 985
        text(c, title, x, y, "sans", 36, color, a, 0.5)
        text(c, note, x, y + 40, "text", 25, GREY, a, 0.5)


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


# Winding temperature read off IHI Engineering Review 52-1 (2019), Fig. 3.
IHI = [(20, 27), (100, 80), (200, 130), (300, 172), (400, 205), (500, 230), (600, 250), (700, 268), (800, 285), (900, 301)]
# First-order fit to those points (2.3 C rms): rise = 318 * (1 - exp(-s / 465)).
RISE, TAU, START, BASE = 318, 465, 20, 27
# Same slot and current with 50% metal instead of 90%: 1.8x the heat into 1/1.8 of the metal.
THIN = 0.9 / 0.5


def warm(s, thin=1.0):
    return BASE + RISE * thin * (1 - math.exp(-max(0, s - START) * thin / TAU))


def reach(temp, thin=1.0):
    return -TAU / thin * math.log(1 - (temp - BASE) / (RISE * thin))


def draw_curve(c, t, p):
    c.drawColor(skia.ColorBLACK)
    x0, y0, x1, y1 = 230, 880, 1560, 230

    def at(s, temp):
        return x0 + (x1 - x0) * s / 960, y0 - (y0 - y1) * temp / 340

    a = ease(t, 0.4, 1)
    for temp in (0, 100, 200, 300):
        y = at(0, temp)[1]
        c.drawLine(x0, y, x1, y, paint(LINE, a, 1))
        text(c, f"{temp}", x0 - 18, y + 9, "mono", 26, GREY, a, 1)
    for minute in (0, 5, 10, 15):
        text(c, f"{minute}", at(START + minute * 60, 0)[0], y0 + 44, "mono", 26, GREY, a, 0.5)
    text(c, "minutes at about 100 A", (x0 + x1) / 2, y0 + 92, "text", 26, GREY, a, 0.5)
    text(c, "Winding temperature, \u00b0C", x0 - 60, y1 - 40, "text", 26, GREY, a)

    def limit(temp, title, alpha):
        y = at(0, temp)[1]
        line = paint(WHITE, 0.8 * alpha, 2)
        line.setPathEffect(skia.DashPathEffect.Make([4, 8], 0))
        c.drawLine(x0, y, x1, y, line)
        text(c, title, x1 + 20, y + 9, "text", 24, WHITE, alpha)

    def trace(thin, until, color, dashed):
        path = skia.Path()
        path.moveTo(*at(START, BASE))
        s = START
        while s < until:
            s = min(until, s + 4)
            path.lineTo(*at(s, warm(s, thin)))
        ink = paint(color, 1, 6)
        ink.setStrokeCap(skia.Paint.kRound_Cap)
        if dashed:
            ink.setPathEffect(skia.DashPathEffect.Make([16, 14], 0))
        c.drawPath(path, ink)
        head = at(until, warm(until, thin))
        c.drawCircle(*head, 11, paint(color))
        return head

    def pin(temp, s, title, color, alpha, dx, dy):
        x, y = at(s, temp)
        c.drawCircle(x, y, 11, paint(color, alpha))
        c.drawLine(x, y, x, y0, paint(color, 0.55 * alpha, 2))
        text(c, title, x + dx, y + dy, "mono", 40, color, alpha, 1 if dx < 0 else 0)

    go, end = cue("curve", 1) + 0.6, cue("curve", 2) + 2.6
    if t > go:
        grow = min(1, (t - go) / (end - go))
        s = START + 880 * grow
        trace(1, s, CYAN, False)
        for q, temp in IHI:
            if q <= s:
                c.drawCircle(*at(q, temp), 8, paint(WHITE))
        name = ease(t, go + 1.2, go + 1.7)
        text(c, "Coil made with Aster", *at(560, 145), "sans", 32, CYAN, name)
        text(c, "dots: measured by IHI", at(560, 145)[0], at(560, 145)[1] + 38, "text", 25, GREY, name)
    b = ease(t, cue("curve", 2) + 1.4, cue("curve", 2) + 2)
    limit(300, "special coating", b)
    pin(300, 900, "15 min", CYAN, ease(t, end, end + 0.4), -24, -22)
    s = cue("curve", 3)
    limit(180, "ordinary coating", ease(t, s, s + 0.4))
    pin(180, START + reach(180), "5 min", CYAN, ease(t, s + 2.4, s + 2.8), 22, 48)
    s = cue("curve", 4)
    if t > s:
        full = START + reach(180, THIN)
        trace(THIN, START + (full - START) * ease(t, s, s + 1.8), COPPER, True)
        b = ease(t, s + 1.8, s + 2.2)
        pin(180, full, "~80 s", COPPER, b, 18, -58)
        x, y = at(full, 180)
        text(c, "Round wire, our estimate", x + 18, y - 26, "text", 25, COPPER, b)
    note = ease(t, go, go + 0.5)
    text(c, "IHI bench test of a stator about 110 mm across, with a 300 \u00b0C coating (IHI Engineering Review, 2019). It is not the drone motor.", 90, 1012, "text", 22, GREY, note)
    note = ease(t, cue("curve", 4), cue("curve", 4) + 0.5)
    text(c, "Estimate: same slot, current and cooling, with the slot half full of metal instead of 90%.", 90, 1044, "text", 22, GREY, note)


def draw_alu(c, t, p):
    s = cue("alu", 1)
    for name, title, ohm, mass, color in (("cu", "Copper", "1.0x", "1.00x", COPPER), ("al", "Aluminium", "1.6x", "0.47x", ALUMINIUM)):
        x, y = p[name + "_pan"][0] * W, p[name + "_pan"][1] * H + 10
        a, b = ease(t, s, s + 0.4), ease(t, cue("alu", 2) + 1.6, cue("alu", 2) + 2.1)
        panel(c, x - 170, y, 340, 150, a)
        text(c, title, x, y + 42, "sans", 30, color, a, 0.5)
        text(c, "resistivity", x - 150, y + 84, "text", 23, GREY, a)
        text(c, ohm, x + 150, y + 84, "mono", 25, WHITE, a, 1)
        text(c, "weight", x - 150, y + 122, "text", 23, GREY, b)
        text(c, mass, x + 150, y + 122, "mono", 25, color, b, 1)
    text(c, "Same current, same length. Source: ASTER / NEDO, 2023", 90, 168, "text", 25, GREY, ease(t, 3.4, 4))


def draw_metals(c, t, p):
    a = ease(t, 0.6, 1.1)
    for name, title, color in (("cu", "Copper", COPPER), ("al", "Aluminium", ALUMINIUM)):
        text(c, title, p[name + "_foot"][0] * W, max(p[name + "_foot"][1] * H + 110, 780), "sans", 36, color, a, 0.5)
    x, wide, top, step = 1040, 560, 190, 134
    rows = (
        (1, 0.0, "Weight", "same coil", 1.0, 0.30, "1.0x", "0.3x"),
        (2, 0.6, "Heat", "same current", 1.0, 1.6, "1.0x", "1.6x"),
        (3, 1.6, "Current", "same heat", 1.0, 0.79, "1.0x", "0.8x"),
        (4, 0.0, "Metal price", "per kg", 1.0, 0.23, "1.0x", "0.2x"),
    )
    for i, (line, wait, title, note, cu, al, cu_text, al_text) in enumerate(rows):
        s = cue("metals", line) + wait
        a, y, grow = ease(t, s, s + 0.35), top + i * step, ease(t, s, s + 0.9)
        text(c, title, x, y, "sans", 30, WHITE, a)
        text(c, note, x + font("sans", 30).measureText(title) + 16, y, "text", 25, GREY, a)
        for j, (value, words, color) in enumerate(((cu, cu_text, COPPER), (al, al_text, ALUMINIUM))):
            size = wide * value / 1.6 * grow
            c.drawRect(skia.Rect.MakeXYWH(x, y + 18 + j * 36, size, 26), paint(color, a))
            text(c, words, x + size + 14, y + 41 + j * 36, "mono", 26, color, a)
    s = cue("metals", 4) + 1.9
    a = ease(t, s, s + 0.4)
    y = top + 4 * step
    text(c, "Joining", x, y, "sans", 30, WHITE, a)
    text(c, "copper is easier, aluminium oxidises", x + 130, y, "text", 25, GREY, a)
    for i, (title, use, color) in enumerate((("Aluminium", "drones, anything that flies", ALUMINIUM), ("Copper", "most power in a small space", COPPER))):
        s = cue("metals", 5) + 0.2 + 2.6 * i
        a, y = ease(t, s, s + 0.4), 800 + i * 96
        panel(c, x, y, 760, 80, a)
        text(c, title, x + 24, y + 51, "sans", 32, color, a)
        text(c, use, x + 230, y + 51, "text", 28, WHITE, a)
    text(c, "ASTER / NEDO resistivity and density. World Bank prices, Aug 2026.", 90, 1030, "text", 22, GREY, ease(t, 1, 1.5))


def card(c, title, note, alpha, color=WHITE):
    """Bottom-left caption for shots with no part to pin a label to."""
    wide = max(font("sans", 38).measureText(title), font("text", 26).measureText(note)) + 56
    panel(c, 90, 880, wide, 122, alpha)
    text(c, title, 118, 934, "sans", 38, color, alpha)
    text(c, note, 118, 976, "text", 26, GREY, alpha)


def foot(c, spot, title, note, alpha, color=WHITE):
    text(c, title, spot[0] * W, 985, "sans", 36, color, alpha, 0.5)
    text(c, note, spot[0] * W, 1025, "text", 25, GREY, alpha, 0.5)


def draw_loss(c, t, p):
    s, e = cue("loss", 3), cue("loss", 4)
    swap = ease(t, e, e + 0.4)
    card(c, "Most extra heat at the tooth tip", "glow: our estimate at 1 kHz, for this drawing", ease(t, s, s + 0.4) * (1 - swap), HOT)
    card(c, "Eddy current loss", "dominant in large coil sections: ASTER, in a JMAG interview", swap)


def draw_joints(c, t, p):
    s, e = cue("joints", 1) + 1.6, cue("joints", 2) + 1.4
    lit = round(24 * min(1, max(0, (t - s) * FPS / 119 - 0.08) / 0.5))
    swap = ease(t, e, e + 0.4)
    a = ease(t, s, s + 0.4) * (1 - swap)
    card(c, f"{lit} joints", "in one coil, as drawn", a)
    card(c, "One bad joint, one hot spot", "every joint carries the full current", swap, HOT)


def draw_coating(c, t, p):
    s = cue("coating", 1) + 3.4
    a = ease(t, s, s + 0.4)
    label(c, p["edge"], (330, -150), "Thin at the edge", "", a, True)
    s = cue("coating", 2) + 0.8
    card(c, "Two turns shorted", "drawn far larger than life", ease(t, s, s + 0.4), HOT)


def draw_tooling(c, t, p):
    s, e = cue("tooling", 1), cue("tooling", 2)
    foot(c, p["spool_foot"], "Spool of wire", "winds many motors", ease(t, s, s + 0.4), COPPER)
    # The new set rises through this spot, so leave it empty while that happens.
    swap = ease(t, e - 0.2, e + 0.1)
    foot(c, p["kit_foot"], "Plate set", "fits one motor", ease(t, s + 2.4, s + 2.8) * (1 - swap), ALUMINIUM)
    foot(c, p["kit_foot"], "Fewer turns", "a new plate set", ease(t, e + 1.4, e + 1.8), ALUMINIUM)


def draw_layout(c, t, p):
    s = cue("layout", 1)
    label(c, p["tip"], (-190, -90), "Flared tip", "", ease(t, s + 0.6, s + 1) * (1 - ease(t, cue("layout", 2) - 1.4, cue("layout", 2) - 1)))
    s = cue("layout", 2) + 0.8
    foot(c, p["wide_foot"], "Blocked", "coil can't pass the tip", ease(t, s, s + 0.4), HOT)
    s = cue("layout", 3)
    foot(c, p["straight_foot"], "Straight tooth", "fits, but can add ripple", ease(t, s, s + 0.4), CYAN)


def draw_warm(c, t, p):
    s, e = cue("warm", 1) + 1.8, cue("warm", 2)
    swap = ease(t, e, e + 0.4)
    card(c, "Same housing, same cooling", "the heat still ends up here", ease(t, s, s + 0.4) * (1 - swap), HOT)
    card(c, "Short bursts gain most", "long full-power runs gain less", swap)


def draw_verdict(c, t, p):
    for x, s, title, rows, color in (
        (90, cue("verdict", 0) + 1.6, "Good fit", ("low to medium speed", "high torque", "must be light"), CYAN),
        (1370, cue("verdict", 1), "Weaker fit", ("very high speed", "high voltage, many turns", "lowest price"), HOT),
    ):  # fmt: skip
        a = ease(t, s, s + 0.4)
        panel(c, x, 770, 460, 230, a)
        text(c, title, x + 28, 824, "sans", 38, color, a)
        for i, row in enumerate(rows):
            text(c, row, x + 28, 874 + i * 44, "text", 28, WHITE, ease(t, s + 0.5 * i, s + 0.5 * i + 0.4))


def draw_close(c, t, p):
    s = cue("close", 1, True)
    a = ease(t, s - 0.2, s + 0.5)
    c.drawRect(skia.Rect.MakeWH(W, H), paint(0xFF000000, 0.72 * a))
    text(c, "The Aster coil", W / 2, 430, "sans", 84, WHITE, a, 0.5)
    text(c, "~50%  \u2192  ~90% slot fill", W / 2, 520, "mono", 44, CYAN, a, 0.5)
    for i, row in enumerate((
        "Sources: ast-aster.biz/en/technology, NEDO deck (2023), US 12,068,653 B2, JMAG case study, IHI Engineering Review 52-1 (2019)",
        "Fill figures are ASTER's own. The drone and motor layout are illustrative. Independent explainer, not made by ASTER.",
    )):  # fmt: skip
        text(c, row, W / 2, 880 + i * 42, "text", 25, GREY, a, 0.5)


def draw_beat(c, beat, t):
    clip, index, zoom, second = source(beat, t)
    if beat == "curve":
        draw_curve(c, t, None)
        clip = None
    if clip:
        draw_shot(c, beat, t, clip, index, zoom, second)
    if beat in CHAPTERS and not (beat == "heat" and t > cue("heat", 4)):
        a = ease(t, 0.3, 0.8)
        name = CHAPTERS[beat]
        panel(c, 90, 76, font("mono", 26).measureText(name) + 40, 52, a)
        text(c, name, 110, 111, "mono", 26, CYAN, a)
        if beat in CATCH:
            panel(c, 90, 138, 442, 44, a)
            text(c, "Our engineering view, not ASTER's", 110, 168, "text", 25, GREY, a)


def draw_shot(c, beat, t, clip, index, zoom, second):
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
    if i and local < CUTS and beat not in ("hero", "explode", "plates"):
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
