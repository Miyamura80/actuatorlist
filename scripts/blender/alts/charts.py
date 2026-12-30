"""Full-screen charts. Each takes the canvas, the time, and the start of every spoken line."""

import math

import thermal as T
from ink import CYAN, GREY, HOT, LINE, WHITE, curve, ease, paint, panel, rect, rule, text, wide

X0, Y0, X1, Y1 = 230, 870, 1500, 310  # the plot area


def on(t, s, d=0.4):
    return ease(t, s, s + d)


def heading(c, t, title, note=""):
    a = on(t, 0.3)
    text(c, title, 90, 192, "sans", 40, WHITE, a)
    text(c, note, 90, 232, "text", 26, GREY, a)


# ------------------------------------------------------------------ the idea


def heatlaw(c, t, q):
    heading(c, t, "Heat grows with the square of torque")

    def at(x, y):
        return X0 + 700 * x / 2.2, Y0 - 600 * y / 4.6

    a = on(t, q[0])
    rule(c, *at(0, 0), *at(2.2, 0), LINE, a)
    rule(c, *at(0, 0), *at(0, 4.6), LINE, a)
    text(c, "torque", at(2.2, 0)[0] + 16, Y0 + 8, "text", 26, GREY, a)
    text(c, "heat in the copper", at(0, 0)[0] + 16, at(0, 4.45)[1], "text", 26, GREY, a)
    top = 1 + ease(t, q[1] + 0.3, q[1] + 2.6)
    reach = top * ease(t, q[0] + 0.6, q[0] + 2.6)
    curve(c, [at(reach * i / 60, (reach * i / 60) ** 2) for i in range(61)], HOT, a, 6)
    for x, heat, s in ((1, "1x", q[0] + 2.6), (2, "4x", q[1] + 2.6)):
        b = on(t, s)
        px, py = at(x, x * x)
        rule(c, px, py, px, Y0, LINE, b, 2, (4, 8))
        rule(c, px, py, X0, py, LINE, b, 2, (4, 8))
        c.drawCircle(px, py, 11, paint(HOT, b))
        text(c, f"{x}x", px, Y0 + 40, "mono", 30, WHITE, b, 0.5)
        text(c, heat, X0 - 18, py + 10, "mono", 30, HOT, b, 1)
    # The price of a weaker motor.
    s = q[2]
    x = 1090
    for i, (k, name, color) in enumerate(((1.0, "Magnet motor", WHITE), (0.85, "85% of the torque", CYAN), (0.7, "70% of the torque", CYAN))):
        b, y = on(t, s + 0.4 + 1.3 * i), 360 + i * 170
        heat = 1 / k**2
        text(c, name, x, y, "sans", 32, color, b)
        rect(c, x, y + 22, 280 * heat * ease(t, s + 0.4 + 1.3 * i, s + 1.6 + 1.3 * i), 34, HOT, b)
        text(c, f"{heat:.1f}x heat", x + 280 * heat + 18, y + 49, "mono", 30, HOT, b)
    text(c, "to push equally hard", x, 300, "text", 26, GREY, on(t, s))


STAGES = (
    ("In production", "somewhere, not always in robots", (
        ("Induction motor", "motor", ""), ("Switched reluctance", "motor", ""), ("Synchronous reluctance", "motor", ""), ("Wound rotor", "motor", ""),
        ("Ferrite magnets", "motor", ""), ("Ultrasonic motor", "motor", "+"), ("Cycloidal gear", "gear", ""), ("Roller screw", "gear", ""), ("Cable drive", "gear", ""),
        ("Electro-hydraulic", "other", ""), ("Air muscle", "other", ""), ("Shape memory wire", "other", ""),
    )),
    ("Pilots and samples", "on sale in small numbers, or being tested", (
        ("Axial flux, for robots", "motor", ""), ("Iron nitride magnets", "motor", ""), ("Electrostatic motor", "motor", "+"), ("Magnetic gear", "gear", ""),
        ("Traction drive", "gear", "+"), ("Magnetic fluid clutch", "gear", "+"),
    )),
    ("Lab", "no product cited", (
        ("Oil-filled muscle", "other", ""), ("Hydraulic muscle", "other", ""), ("Stretchy film", "other", ""), ("Coiled nylon", "other", ""),
    )),
)  # fmt: skip


def map(c, t, q):
    heading(c, t, "What we compared")
    groups = {"motor": "motor", "gear": "gear", "other": "no motor at the joint"}
    for i, (title, note, rows) in enumerate(STAGES):
        x, s = 90 + i * 600, q[i + 1]
        a = on(t, s)
        text(c, title, x, 310, "sans", 36, WHITE, a)
        text(c, note, x, 346, "text", 23, GREY, a)
        rule(c, x, 366, x + 520, 366, LINE, a)
        for j, (name, group, new) in enumerate(rows):
            b, y = on(t, s + 0.35 + 0.22 * j), 412 + j * 47
            added = bool(new) and t > q[4]
            text(c, name, x, y, "text", 29, CYAN if added else WHITE, b * (1 if i < 2 or j == 0 else 0.55))
            if added:
                text(c, "added", x + wide(name, "text", 29) + 16, y - 1, "mono", 22, CYAN, on(t, q[4] + 0.5))
            text(c, groups[group].split()[0] if group != "other" else "neither", x + 520, y - 1, "mono", 22, GREY, on(t, q[5]) * b, 1)


# ------------------------------------------------------------------- heat


def _axes(c, t, span, ticks, top=160):
    def at(s, y):
        return X0 + (X1 - X0) * s / span, Y0 - (Y0 - Y1) * y / top

    a = on(t, 0.4)
    for y in range(0, top + 1, 50):
        rule(c, *at(0, y), *at(span, y), LINE, a, 1)
        text(c, f"{y}", X0 - 18, at(0, y)[1] + 9, "mono", 26, GREY, a, 1)
    for s, name in ticks:
        text(c, name, at(s, 0)[0], Y0 + 42, "mono", 26, GREY, a, 0.5)
    return at


MINUTES = tuple((60 * m, f"{m} min") for m in range(6))


def _trace(c, at, kind, until, color, alpha=1.0, stroke=5, torque=10, dash=None):
    """Draw a heating curve up to `until` seconds, or to the limit; return where it ends."""
    stop = T.seconds_to_limit(kind, torque)
    end = min(until, stop or 1e9)
    curve(c, [at(end * i / 90, T.temperature(kind, torque, end * i / 90)) for i in range(91)], color, alpha, stroke, dash)
    return at(end, T.temperature(kind, torque, end)), stop is not None and until >= stop


def _limit(c, at, span, a):
    x, y = at(span, T.LIMIT)
    rule(c, X0, y, x, y, HOT, 0.9 * a, 2, (4, 8))
    text(c, f"limit, {T.LIMIT} \u00b0C", x + 18, y + 9, "text", 26, HOT, a)


BASIS = "Our estimate. The magnet curve is fitted to RobStride's RS02 time-to-limit table (145 \u00b0C, on an aluminium plate). The rest scale from published torque comparisons."
WORDS = {"induction": "~30 s", "srm": "~1 min", "synrm": "~1 min 15 s", "wound": "~1 min 30 s", "ferrite": "~30 s", "axial": "stays below"}


def duel(c, t, q, kind):
    heading(c, t, "Holding 10 Nm in a small robot actuator", "Winding temperature, \u00b0C")
    span = 300
    at = _axes(c, t, span, MINUTES)
    _limit(c, at, span, on(t, 0.8))
    go = q[0] + 0.8
    # Both curves share a clock, so the gap between them is the story.
    clock = span * min(1, max(0, (t - go) / 5.5))
    # The two-line beats name the magnet motor first and hold the other back.
    late = q[1] + 1.2 if kind == "induction" else go
    other = span * min(1, max(0, (t - late) / 5.5))
    if clock:
        head, _ = _trace(c, at, "pm", clock, WHITE)
        c.drawCircle(*head, 9, paint(WHITE, 1))
        a = on(t, go + 4.7)
        text(c, "~4 min", head[0], head[1] - 24, "mono", 38, WHITE, a, 0.5)
        text(c, "Rare earth magnets", *(at(50, 122) if kind == "axial" else at(135, 104)), "sans", 28, WHITE, on(t, go + 2.6))
    if other:
        head, _ = _trace(c, at, kind, other, CYAN, 1, 6)
        c.drawCircle(*head, 11, paint(CYAN, 1))
        stop = T.seconds_to_limit(kind, 10)
        a = on(t, late + 5.5 * (stop or span) / span)
        if stop:
            x, y = at(stop, T.LIMIT)
            text(c, WORDS[kind], x, y - 24, "mono", 38, CYAN, a)
            text(c, T.NAMES[kind], x + wide(WORDS[kind], "mono", 38) + 20, y - 26, "sans", 28, CYAN, a)
        else:
            text(c, T.NAMES[kind], *at(170, 72), "sans", 28, CYAN, on(t, late + 3.6))
    text(c, BASIS, 90, 1030, "text", 22, GREY, on(t, 1))


def temps(c, t, q):
    heading(c, t, "Every motor holds 10 Nm", "Winding temperature, \u00b0C")
    span = 300
    at = _axes(c, t, span, MINUTES)
    _limit(c, at, span, on(t, q[0] + 3))
    plan = (("pm", 1, WHITE), ("synrm", 2, CYAN), ("wound", 2, CYAN), ("induction", 3, CYAN), ("ferrite", 3, CYAN), ("srm", 4, CYAN), ("axial", 4, CYAN))
    names = {"pm": (175, 118, "Magnets"), "synrm": (84, 152, "Synchronous"), "wound": (98, 96, "Wound rotor"), "induction": (42, 152, "Induction"), "ferrite": (4, 152, "Ferrite"), "axial": (225, 88, "Axial")}  # fmt: skip
    for kind, line, color in plan:
        s = q[line] + 0.3
        live = line in (1, 4) or t < (q[line + 1] if line + 1 < len(q) else 1e9)
        if t > s:
            head, _ = _trace(c, at, kind, span * min(1, (t - s) / 3.2), color if live else GREY, 1 if live else 0.8, 5 if live else 4)
            if kind != "pm" or t < s + 3.2:
                c.drawCircle(*head, 8, paint(color if live else GREY, 1))
    s = q[1] + 3.6
    for torque, stop in T.TABLE.items():
        a = on(t, s) * (1 - on(t, q[2]) * (torque != 10))
        if torque != 10:
            _trace(c, at, "pm", 1e9, WHITE, 0.45 * a, 2, torque, (3, 7))
        x, y = at(stop, T.LIMIT)
        c.drawCircle(x, y, 10, paint(WHITE, a))
        text(c, f"{torque} Nm", x, y - 22, "mono", 24, WHITE, a, 0.5)
    rows = (("pm", 1, "~4 min"), ("wound", 2, "~90 s"), ("synrm", 2, "~75 s"), ("srm", 4, "~60 s"), ("induction", 3, "~30 s"), ("ferrite", 3, "~30 s"), ("axial", 4, "stays below"))
    for i, (kind, line, words) in enumerate(rows):
        a, y = on(t, q[line] + 2.2), 620 + i * 36
        x = 1560
        text(c, {"pm": "Magnets", "axial": "Axial"}.get(kind, names.get(kind, (0, 0, "Switched"))[2]), x, y, "text", 24, WHITE if kind == "pm" else CYAN, a)
        text(c, words, x + 290, y, "mono", 22, WHITE, a, 1)
    if t > q[5]:
        a = on(t, q[5] + 0.8)
        x, y = at(130, 74)
        panel(c, x, y, 690, 150, a)
        text(c, "18 s", x + 26, y + 92, "mono", 66, HOT, a)
        text(c, "2010 Prius motor, 60 kW, to 150 \u00b0C", x + 210, y + 66, "text", 25, WHITE, a)
        text(c, "measured by Oak Ridge National Laboratory", x + 210, y + 102, "text", 22, GREY, a)
    text(c, BASIS, 90, 1030, "text", 22, GREY, on(t, 1))


def power(c, t, q):
    heading(c, t, "Same size, same speed, kept below the temperature limit", "Power, as a share of what the magnet motor can give for ever")
    mid = X0 + (X1 - X0) * 0.45

    def at(s, p):
        x = X0 + (mid - X0) * s / 30 if s <= 30 else mid + (X1 - mid) * (s - 30) / 570
        return x, Y0 - (Y0 - 330) * p / 2.1

    a = on(t, 0.4)
    for p in (0, 0.5, 1, 1.5, 2):
        rule(c, X0, at(0, p)[1], X1, at(0, p)[1], LINE, a, 1)
        text(c, f"{p * 100:.0f}%", X0 - 18, at(0, p)[1] + 9, "mono", 26, GREY, a, 1)
    for s, name in ((0, "0"), (10, "10 s"), (20, "20 s"), (30, "30 s"), (180, "3 min"), (330, "5.5 min"), (600, "10 min")):
        text(c, name, at(s, 0)[0], Y0 + 42, "mono", 26, GREY, a, 0.5)
    rule(c, mid, 320, mid, Y0, LINE, a, 2, (4, 8))
    text(c, "first half minute", mid - 16, 312, "text", 23, GREY, a, 1)
    text(c, "the next ten minutes", mid + 16, 312, "text", 23, GREY, a)
    go, order = q[0] + 3, ("axial", "wound", "synrm", "srm", "induction", "ferrite", "pm")
    first = 30 * min(1, max(0, (t - go) / (q[2] - go - 0.3)))
    clock = first if first < 30 else 30 + 570 * min(1, max(0, (t - q[2]) / 4))
    late = on(t, q[2] + 3.6)
    for kind in order:
        data = T.sprint(kind)
        color = WHITE if kind == "pm" else CYAN if kind in ("induction", "ferrite") and q[1] < t < q[2] else GREY if t < q[2] else CYAN
        steps = [i for i in range(int(clock * 2) + 1) if i <= 60 or i % 8 == 0]
        spots = [at(i / 2, data[i]) for i in steps]
        if clock > 0:
            curve(c, spots, color, 1 if color != GREY else 0.75, 6 if kind == "pm" else 4)
            c.drawCircle(*spots[-1], 8, paint(color, 1))
    names = {"axial": "Axial", "pm": "Magnets", "wound": "Wound rotor", "synrm": "Synchronous", "srm": "Switched", "induction": "Induction", "ferrite": "Ferrite"}
    row = 0
    for kind, name in names.items():
        # Close values keep their order, spread out enough to read.
        row = max(row + 34, at(600, T.TORQUE[kind])[1] + 9)
        color = WHITE if kind == "pm" else CYAN
        text(c, f"{T.TORQUE[kind] * 100:.0f}%", X1 + 90, row, "mono", 26, color, late, 1)
        text(c, name, X1 + 108, row, "text", 26, color, late)
    for s, words, color, line, y in ((9.2, "9 s", WHITE, 1, 2), (4, "4 s", CYAN, 1, 2)):
        b = on(t, q[line] + (2.6 if color == WHITE else 6)) * (1 - on(t, q[2]))
        text(c, words, at(s, y)[0] + 8, at(s, y)[1] - 16, "mono", 34, color, b)
    text(c, "Our estimate, from the same heat model as the last chart. Speed limits and drive limits are left out.", 90, 1030, "text", 22, GREY, on(t, 1))


# -------------------------------------------------------------------- bars


def magnets(c, t, q):
    heading(c, t, "How strong is the magnet?", "Energy product, MGOe")
    rows = (("Rare earth (NdFeB)", 50, "~50", 1, WHITE), ("Ferrite", 5, "~5", 2, CYAN), ("Iron nitride, today", 10, "~10", 3, CYAN))
    for i, (name, value, words, line, color) in enumerate(rows):
        s = q[line] + (1.8 if line == 3 else 1.6)
        a, y = on(t, s), 360 + i * 180
        text(c, name, 230, y, "sans", 34, color, a)
        size = 1200 * value / 50 * ease(t, s, s + 1.2)
        rect(c, 230, y + 24, size, 54, color, a)
        text(c, words, 230 + size + 20, y + 66, "mono", 42, color, a)
    text(c, "Niron's figure, early 2024", 230 + 240 + 160, 360 + 360 + 64, "text", 26, GREY, on(t, q[3] + 3))


def torque(c, t, q):
    heading(c, t, "Torque from the same volume, for the same copper heat", "Rare earth motor = 1.00")
    order = ("pm", "axial", "wound", "synrm", "srm", "induction", "ferrite", "swap")
    lines = {"pm": q[1], "axial": q[1] + 1.6, "swap": q[3]}
    x, scale = 640, 800
    for i, kind in enumerate(order):
        s = lines.get(kind, q[2] + 0.6 + 0.9 * (i - 2))
        a, y = on(t, s), 292 + i * 82
        color = WHITE if kind == "pm" else CYAN
        value = T.TORQUE[kind]
        text(c, T.NAMES[kind], x - 28, y + 33, "sans", 29, color, a, 1)
        size = scale * value * ease(t, s, s + 0.9)
        rect(c, x, y, size, 46, color, a * (0.9 if kind == "pm" else 0.75))
        end = x + size
        if kind in T.SPREAD:
            low, high = (x + scale * v for v in T.SPREAD[kind])
            b = on(t, q[4] + 0.5)
            rule(c, low, y + 23, high, y + 23, WHITE, b, 3)
            for e in (low, high):
                rule(c, e, y + 12, e, y + 34, WHITE, b, 3)
            end = max(end, end + (high - end) * b)
        text(c, f"{value:.2f}", end + 20, y + 35, "mono", 32, color, a)
    rule(c, x + scale, 280, x + scale, 940, LINE, on(t, q[1]), 2, (4, 8))
    text(c, "Our estimate. Lines: the range in published comparisons and simulations, most of them on car or factory motors. Sources in the notes.", 90, 1030, "text", 22, GREY, on(t, 1))


WKG = (
    ("Ultrasonic motor", 19, 38, "maker, motor only", 2), ("Electrostatic motor", 25, None, "maker, with drive", 2),
    ("Small electric motors", 100, None, "review, typical", 3), ("Oil-filled muscle", 50, 160, "lab, no power supply", 3),
    ("Air muscle", None, 2000, "review, no compressor", 4), ("Hydraulic cylinder", None, 2000, "older review, no pump", 4),
    ("Car motors", None, 3000, "Oak Ridge, 1,100 to 3,000", 5), ("YASA prototype", None, 59000, "maker, short peak", 5),
)  # fmt: skip


def wkg(c, t, q):
    heading(c, t, "Watts per kilogram", "Each step to the right is ten times more")
    x, step = 560, 270

    def at(v):
        return x + step * math.log10(v / 10)

    a = on(t, q[1])
    for v, name in ((10, "10"), (100, "100"), (1000, "1,000"), (10000, "10,000"), (100000, "100,000")):
        rule(c, at(v), 280, at(v), 950, LINE, a, 1)
        text(c, name, at(v), 982, "mono", 24, GREY, a, 0.5)
    for i, (name, steady, peak, whose, line) in enumerate(WKG):
        s = q[line] + 0.3 + 1.2 * (i % 2)
        b, y, grow = on(t, s), 292 + i * 82, ease(t, s, s + 0.9)
        text(c, name, x - 28, y + 20, "sans", 28, WHITE, b, 1)
        text(c, whose, x - 28, y + 48, "text", 21, GREY, b, 1)
        if peak:
            rect(c, x, y + 4, (at(peak) - x) * grow, 42, CYAN, b, 2.5)
        if steady:
            rect(c, x, y + 4, (at(steady) - x) * grow, 42, CYAN, b * 0.8)
        value = f"{steady:,} / {peak:,} peak" if steady and peak else f"{peak:,} peak" if peak else f"~{steady:,}"
        text(c, value, at(peak or steady) + 18, y + 35, "mono", 27, CYAN, b)


NMKG = (
    ("Strain wave gear", 195, False, "bare gear set, rated, maker", 1), ("Traction drive", 182, False, "bare core, maker", 1),
    ("Cycloidal gear", 64, False, "with housing and bearings, rated, maker", 1), ("Hydraulic joint", 81, True, "without pump, stall", 2),
    ("Axial robot motor", 36, True, "Conifer design target, no gear", 3), ("Electrostatic motor", 1.3, False, "with drive, maker", 3),
)  # fmt: skip


def nmkg(c, t, q):
    heading(c, t, "Newton metres per kilogram", "Filled: steady. Outlined: short peak")
    x = 640
    for i, (name, value, peak, whose, line) in enumerate(NMKG):
        s = q[line] + (0.4 + (1.0 * i if i < 2 else 3.4) if line == 1 else 0.3 if line == 2 else 0.6 + 4.4 * (i - 4))
        b, y = on(t, s), 310 + i * 104
        text(c, name, x - 28, y + 22, "sans", 30, WHITE, b, 1)
        text(c, whose, x - 28, y + 54, "text", 22, GREY, b, 1)
        size = max(4, 900 * value / 195) * ease(t, s, s + 0.9)
        rect(c, x, y, size, 54, CYAN, b * (1 if peak else 0.8), 2.5 if peak else 0)
        text(c, f"~{value}", x + size + 20, y + 40, "mono", 34, CYAN, b)
    text(c, "Divided by us from published torque and mass. Bare cores, full gearboxes and motors are not like for like. Sources in the notes.", 90, 1030, "text", 22, GREY, on(t, 1))


EFF = (
    ("Four motor types", 92, 95, "simulated, 37 kW", 1), ("Electrostatic", 85, 85, "maker's test", 1), ("Hydraulics", 40, 70, "review", 2),
    ("Air muscles", 10, 30, "review", 2), ("Oil-filled muscle", 14, 20, "lab tests", 2), ("Memory wire", 1, 10, "review", 2),
)  # fmt: skip


def eff(c, t, q):
    heading(c, t, "How much of the electricity becomes movement?", "At each design's best point, percent")
    x, scale = 440, 6.2
    a = on(t, q[1])
    for v in (0, 50, 100):
        rule(c, x + scale * v, 290, x + scale * v, 900, LINE, a, 1)
        text(c, f"{v}", x + scale * v, 936, "mono", 24, GREY, a, 0.5)
    for i, (name, low, high, whose, line) in enumerate(EFF):
        s = q[line] + 0.3 + (2.8 * i if line == 1 else 0.8 * (i - 2))
        b, y = on(t, s), 306 + i * 98
        text(c, name, x - 28, y + 20, "sans", 28, WHITE, b, 1)
        text(c, whose, x - 28, y + 50, "text", 22, GREY, b, 1)
        rect(c, x, y, scale * low * ease(t, s, s + 0.9), 46, CYAN, b * 0.8)
        rect(c, x + scale * low, y, scale * (high - low), 46, CYAN, b * 0.35)
        text(c, f"{low}" if low == high else f"{low}-{high}", x + scale * high + 16, y + 34, "mono", 28, CYAN, b)
    a = on(t, q[3] + 1.5)
    panel(c, 1230, 290, 600, 180, a, HOT)
    text(c, "Holding still", 1262, 344, "sans", 34, WHITE, a)
    text(c, "0%", 1262, 432, "mono", 72, HOT, a)
    text(c, "for ordinary motors: all heat", 1400, 426, "text", 28, GREY, a)
    s = q[4]
    a = on(t, s)
    panel(c, 1230, 500, 600, 300, a, CYAN)
    text(c, "Hold for free, or nearly", 1262, 554, "sans", 34, CYAN, a)
    for i, row in enumerate(("Ultrasonic: locked by friction", "Air or oil: valve closed", "Electrostatic: voltage only", "Oil-filled muscle: voltage only")):
        text(c, row, 1262, 610 + i * 48, "text", 28, WHITE, on(t, s + 1.6 + 1.2 * i))


def sma(c, t, q):
    heading(c, t, "Memory wire works in pulses", "Pull for one second, then wait for the wire to cool")
    x0, x1, span = 420, 1780, 40
    clock = span * min(1, max(0, (t - q[0] - 1.5) / 12))
    for i, (name, note, cool, height) in enumerate((("0.10 mm wire", "pulls 150 g", 0.8, 70), ("0.51 mm wire", "pulls 3,560 g", 17, 200))):
        s, y = q[0] + (1.0 if i == 0 else 5), 440 + i * 330
        a = on(t, s)
        text(c, name, x0 - 40, y - 34, "sans", 32, WHITE, a, 1)
        text(c, note, x0 - 40, y + 2, "text", 26, GREY, a, 1)
        rule(c, x0, y, x1, y, LINE, a)
        k, cycle = 0, 1 + cool
        while k * cycle < clock:
            left, right = k * cycle, min(clock, k * cycle + 1)
            px = x0 + (x1 - x0) * left / span
            rect(c, px, y - height, (x1 - x0) * (right - left) / span, height, HOT, a)
            k += 1
        words = f"cools in {cool} s" if i == 0 else "cools in 17 s"
        text(c, words, x0 + (x1 - x0) * 3.2 / span if i else x0, y - height - 20 if i == 0 else y - 80, "mono", 28, GREY, a)
    for s in range(0, 41, 10):
        text(c, f"{s} s", x0 + (x1 - x0) * s / span, 820, "mono", 24, GREY, on(t, q[0]), 0.5)
    a = on(t, q[1] + 3)
    text(c, "1-10%", 90, 930, "mono", 60, HOT, a)
    text(c, "of the electricity becomes movement (published review)", 330, 924, "text", 28, WHITE, a)


# --------------------------------------------------------------- scaling up


def magneed(c, t, q):
    heading(c, t, "Rare earth magnets for robots, tonnes a year")
    x, full = 90, 1740
    a = on(t, q[1])
    text(c, "World output today, roughly 300,000 t", x, 300, "text", 28, GREY, a)
    rect(c, x, 320, full * ease(t, q[1], q[1] + 1.2), 44, LINE, a)
    for i, (name, low, high, words, line) in enumerate((("1 million robots", 1170, 4000, "1,200 to 4,000 t, about 1%", 1), ("10 million robots", 11700, 40000, "12,000 to 40,000 t, 4 to 13%", 2))):
        s = q[line] + (0.6 if line == 2 else 0.3)
        b, y = on(t, s), 440 + i * 130
        text(c, name, x, y, "sans", 32, WHITE, b)
        size = [full * v / 300000 * ease(t, s, s + 1) for v in (low, high)]
        rect(c, x, y + 18, size[1], 44, CYAN, b * 0.4)
        rect(c, x, y + 18, size[0], 44, CYAN, b)
        text(c, words, x + size[1] + 20, y + 51, "mono", 30, CYAN, b)
    text(c, "solid: our 1.2 kg per robot. pale: Adamas, 4 kg per robot", x + 330, 440, "text", 24, GREY, on(t, q[0] + 3))
    for i, (name, value) in enumerate((("Mining", 60), ("Refining", 91), ("Magnet making", 94))):
        s = q[3] + 1.2 + 0.5 * i
        b, px = on(t, s), 90 + i * 400
        text(c, f"{value}%", px, 800, "mono", 64, HOT, b)
        text(c, name, px, 842, "text", 28, WHITE, b)
    text(c, "China's share in 2024 (IEA, as reported)", 90, 890, "text", 24, GREY, on(t, q[3] + 1.2))
    b = on(t, q[4] + 1)
    panel(c, 1310, 730, 520, 170, b, HOT)
    text(c, "10 Jan 2027", 1340, 806, "mono", 54, HOT, b)
    text(c, "reported end of the export rule pause", 1340, 852, "text", 25, WHITE, b)


def screws(c, t, q):
    heading(c, t, "Roller screws needed a year", "14 in each robot, as Optimus is reported to use")
    rows = (("1 million robots", 14, "14 million", q[0] + 4.5, CYAN), ("10 million robots", 140, "140 million", q[1], CYAN), ("The two largest factory plans", 4.4, "4.4 million, planned", q[2], HOT))
    for i, (name, value, words, s, color) in enumerate(rows):
        a, y = on(t, s), 340 + i * 190
        text(c, name, 90, y, "sans", 34, WHITE, a)
        size = 1340 * value / 140 * ease(t, s, s + 1.4)
        rect(c, 90, y + 24, size, 60, color, a * 0.85)
        text(c, words, 90 + size + 22, y + 68, "mono", 38, color, a)


LIMITS = (
    ("Induction, reluctance, wound", "steel, copper", "weight, thin electrical steel", 1), ("Ferrite", "iron oxide", "size and weight", 2),
    ("Iron nitride", "iron, nitrogen", "1,500 t a year planned, from 2027", 2), ("Axial flux", "magnets, copper", "precise assembly", 3),
    ("Electrostatic", "circuit boards", "high voltage drives, special fluid", 3), ("Cycloidal, traction, roller screw", "hard, clean steel", "precision grinding", 4),
    ("Ultrasonic", "lead based ceramic", "lead exemption, small makers", 5), ("Memory wire", "nickel, titanium", "special melting and drawing", 5),
)  # fmt: skip


def limits(c, t, q):
    _table(c, t, ("Design", "Made from", "What runs short first"), LIMITS, q, (90, 730, 1160), 70)


VERDICT = (
    ("Knees, hips, ankles", "Magnet motor, using less magnet", "most torque for the heat", 1), ("Wheels, pumps, heavy base", "Synchronous reluctance, ferrite", "ready now, room to spare", 2),
    ("Fingers and grippers", "Ultrasonic, memory wire, soft muscle", "small, or holds for free", 3), ("The factory", "Grinding, and magnets from more places", "what runs short first", 4),
)  # fmt: skip


def verdict(c, t, q):
    _table(c, t, ("Where", "What to try first", "Why"), VERDICT, q, (90, 700, 1380), 130)


def _table(c, t, head, rows, q, xs, step):
    a = on(t, 0.3)
    for x, name in zip(xs, head):
        text(c, name, x, 230, "text", 26, GREY, a)
    rule(c, 90, 252, 1830, 252, LINE, a)
    seen = {}
    for i, (name, middle, last, line) in enumerate(rows):
        s = q[line] + 0.4 + 1.4 * seen.get(line, 0)
        seen[line] = seen.get(line, 0) + 1
        b, y = on(t, s), 252 + step * (i + 0.62)
        live = line + 1 >= len(q) or t < q[line + 1]
        text(c, name, xs[0], y, "sans", 31, WHITE, b)
        text(c, middle, xs[1], y, "text", 29, CYAN if live else GREY, b)
        text(c, last, xs[2], y, "text", 29, WHITE if live else GREY, b)
        rule(c, 90, 252 + step * (i + 1), 1830, 252 + step * (i + 1), LINE, b, 1)


SOURCES = (
    "Actuator heat table: RobStride RS02 manual. Car motor tests: Oak Ridge National Laboratory.",
    "Motor simulations: MDPI Electronics 2022, Applied Sciences 2023, and others in the notes.",
    "Magnets: MIT Technology Review, IEA, Adamas Intelligence, US Geological Survey. Demand: Goldman Sachs and Bank of America, as reported.",
    "Makers' own figures: YASA, Conifer, C-Motive, Shinsei, Dynalloy, IMSystems, Nabtesco, ABB, Exonetik, Mitsubishi Heavy Industries, Niron.",
    "Muscles and hydraulics: MDPI Actuators, Micromachines and Biomimetics reviews; Moog and IIT, 2021.",
    "Robots, gears and motors are drawn to explain. Internal layouts, plate counts and tooth counts are illustrative.",
    "Curves of temperature and power over time are our estimates. Checked 30 December 2026.",
)


def sources(c, t, q):
    a = on(t, 0.3, 0.8)
    text(c, "Beyond the magnet", 960, 340, "sans", 84, WHITE, a, 0.5)
    text(c, "actuatorlist.com/alts", 960, 420, "mono", 38, CYAN, a, 0.5)
    for i, row in enumerate(SOURCES):
        text(c, row, 960, 600 + i * 46, "text", 24, GREY, on(t, 0.8 + 0.15 * i), 0.5)


def draw(c, name, t, q):
    head, _, kind = name.partition(":")
    if kind:
        duel(c, t, q, kind)
    else:
        globals()[head](c, t, q)
