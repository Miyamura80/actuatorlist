"""Overlays, charts and clip timing for the drawbacks section.

Each drawback is two beats: what happens in the coil, then ("_use") what it does
to a drone or a robot, ending on what engineers do about it.
"""

import functools
import math

import skia
from canvas import ALUMINIUM, COPPER, CYAN, FPS, GREY, HOT, LINE, WHITE, H, W, cue, ease, font, label, paint, panel, run, text

CATCH = {
    "loss": "CATCH 1 OF 6: HIGH SPEED", "loss_use": "SO WHAT? LESS LIFT, LESS FLIGHT",
    "joints": "CATCH 2 OF 6: JOINTS", "joints_use": "SO WHAT? A LOST MOTOR",
    "coating": "CATCH 3 OF 6: INSULATION", "coating_use": "SO WHAT? A DROPPED LOAD",
    "tooling": "CATCH 4 OF 6: COST", "tooling_use": "SO WHAT? THE PRICE OF A ROBOT",
    "layout": "CATCH 5 OF 6: MOTOR SHAPE", "layout_use": "SO WHAT? A SHAKY HAND",
    "warm": "CATCH 6 OF 6: THE HOUSING", "warm_use": "SO WHAT? STRENGTH THAT FADES",
    "verdict": "WHERE IT FITS",
}  # fmt: skip


def catch_source(beat, t):
    if beat == "loss":
        return "loss", run(t, cue("loss", 2) + 0.6, 0, 95)
    if beat == "joints_use":
        # Fifteen frames is one propeller turn, so the hover loops until the motor fails.
        start = max(0, int((cue(beat, 1) - 0.9) * FPS) // 15 * 15)
        n = int(t * FPS)
        return "crash", n % 15 if n < start else min(95, n - start)
    if beat == "coating_use":
        late = cue(beat, 2) + 1.4
        return "fail", run(t, cue(beat, 0) + 2.5, 0, 45) if t < late else run(t, late, 45, 95)
    if beat == "layout_use":
        late = cue(beat, 1) + 1.8
        return "ripple", run(t, 1.5, 0, 71) if t < late else run(t, late, 72, 143)
    if beat == "warm_use":
        late = cue(beat, 2)
        return "lift", run(t, cue(beat, 1) + 1.5, 0, 32) if t < late else run(t, late, 33, 71)
    if beat in CHARTS:
        return "heat", 0  # a chart covers the picture
    if beat in ("loss_use", "verdict"):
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
    s = cue("warm", 1) + 1.6
    card(c, "Same housing, same cooling", "the heat still ends up here", ease(t, s, s + 0.4), HOT)


def draw_verdict(c, t, p):
    for x, s, title, rows, color in (
        (90, cue("verdict", 0) + 1.6, "Good fit", ("slow and strong", "must be light", "made in volume"), CYAN),
        (1370, cue("verdict", 1), "Weaker fit", ("very high speed", "early prototypes", "slow, delicate work"), HOT),
    ):  # fmt: skip
        a = ease(t, s, s + 0.4)
        panel(c, x, 770, 460, 230, a)
        text(c, title, x + 28, 824, "sans", 38, color, a)
        for i, row in enumerate(rows):
            text(c, row, x + 28, 874 + i * 44, "text", 28, WHITE, ease(t, s + 0.5 * i, s + 0.5 * i + 0.4))


# ------------------------------------------------- what it does to the machine


def remedy(c, t, start, words):
    """Top-right card: what engineers do about the drawback."""
    a = ease(t, start, start + 0.5)
    wide = max(font("text", 28).measureText(words), 330) + 48
    x = W - 90 - wide
    panel(c, x, 76, wide, 106, a)
    text(c, "WHAT ENGINEERS DO", x + 24, 116, "mono", 24, CYAN, a)
    text(c, words, x + 24, 158, "text", 28, WHITE, a)


def gauge(c, x, title, words, note, share, a):
    panel(c, x, 770, 500, 226, a)
    text(c, title, x + 28, 818, "text", 27, GREY, a)
    text(c, words, x + 28, 892, "mono", 58, HOT if share < 1 else WHITE, a)
    c.drawRect(skia.Rect.MakeXYWH(x + 28, 918, 444, 12), paint(LINE, a))
    c.drawRect(skia.Rect.MakeXYWH(x + 28, 918, 444 * share, 12), paint(HOT if share < 1 else CYAN, a))
    text(c, note, x + 28, 970, "text", 24, GREY, a)


def draw_loss_use(c, t, p):
    s = cue("loss_use", 1)
    k = ease(t, s + 2.4, s + 4)
    seconds = round(1800 - 86 * k)
    clock = f"{seconds // 60}:{seconds % 60:02d}"
    gauge(c, 90, "Flight time, minutes", clock, "if coil heat doubles, our example", 1 - 0.048 * k, ease(t, s, s + 0.4))
    s = cue("loss_use", 2)
    k = ease(t, s + 3.2, s + 5)
    gauge(c, W - 590, "Pull it can hold while cool", f"{100 - 29 * k:.0f}%", "same coil temperature, twice the heat", 1 - 0.29 * k, ease(t, s, s + 0.4))
    remedy(c, t, cue("loss_use", 3) + 3, "Thinner plates, or gear for a slower motor")


def draw_joints_use(c, t, p):
    s = cue("joints_use", 0) + 0.6
    fall = cue("joints_use", 1) + 0.6
    label(c, p["lost"], (300, 120), "Joint burned open", "this motor stops", ease(t, s + 3, s + 3.4) * (1 - ease(t, fall, fall + 0.3)), True)
    s = cue("joints_use", 2)
    e = cue("joints_use", 3)
    lift = 170 * ease(t, e, e + 0.8)
    steps = ((1.7, "24", "joints in a coil"), (3.2, "x 12", "coils in a motor"), (4.7, "x 4", "motors in a drone"), (5.6, "= 1,152", "joints in the air"))
    for (wait, big, small), x in zip(steps, (330, 700, 1070, 1500)):
        a = ease(t, s + wait, s + wait + 0.4)
        color = CYAN if big[0] == "=" else WHITE
        text(c, big, x, 520 - lift, "mono", 84, color, a, 0.5)
        text(c, small, x, 575 - lift, "text", 28, GREY, a, 0.5)
    a = ease(t, e + 0.6, e + 1.2)
    bad = ease(t, e + 3.2, e + 3.8)
    for i in range(90):
        x, y = 445 + i % 30 * 35.5, 560 + i // 30 * 46
        hit = i == 49
        c.drawCircle(x, y, 11 + 5 * bad * hit, paint(HOT if hit and bad > 0 else GREY, a * (max(bad, 0.5) if hit else 0.5)))
    text(c, "About 1 drone in 90 would carry a bad joint", W / 2, 760, "sans", 40, HOT, bad, 0.5)
    text(c, "Example: 1 bad joint in every 100,000. Joints counted from our drawing.", W / 2, 806, "text", 26, GREY, bad, 0.5)
    remedy(c, t, e + 7, "Measure every coil before it ships")


def draw_coating_use(c, t, p):
    s, e = cue("coating_use", 0) + 3.2, cue("coating_use", 2) + 1.4
    label(c, p["elbow"], (330, -90), "Shorted coil", "heats while the motor turns", ease(t, s + 0.8, s + 1.2) * (1 - ease(t, e, e + 0.3)), True)
    s = cue("coating_use", 1)
    steps = ("Coating wears through", "Two turns short together", "Neighbours burn", "Joint goes weak")
    for i, (step, wait) in enumerate(zip(steps, (-5.6, -4.2, 2.8, 7.4))):
        a = ease(t, s + wait, s + wait + 0.4)
        x, y = 1310, 420 + i * 66
        text(c, f"{i + 1}", x, y, "mono", 28, HOT, a)
        text(c, step, x + 46, y, "sans", 34, WHITE, a)
    a = ease(t, e + 2, e + 2.4)
    text(c, "5", 1310, 684, "mono", 28, HOT, a)
    text(c, "Load falls", 1356, 684, "sans", 34, HOT, a)
    remedy(c, t, cue("coating_use", 3) + 2.6, "Brakes in the arm, high-voltage test on every coil")


TRACE = {}  # filled by compose.py: the pen tip in every frame of the ripple clip


def draw_layout_use(c, t, p):
    n = catch_source("layout_use", t)[1]
    for first, last, color, title, y in ((4, 66, CYAN, "Smooth motor", -34), (78, 139, HOT, "Ripple, exaggerated", 62)):
        spots = [TRACE["ripple"][i] for i in range(first, min(n, last) + 1)]
        if len(spots) < 2:
            continue
        path = skia.Path()
        path.moveTo(spots[0][0] * W, spots[0][1] * H)
        for x, v in spots[1:]:
            path.lineTo(x * W, v * H)
        ink = paint(color, 1, 6)
        ink.setStrokeJoin(skia.Paint.kRound_Join)
        c.drawPath(path, ink)
        done = ease(n, last - 12, last)
        right = max(TRACE["ripple"][first][0], TRACE["ripple"][last][0])
        v = TRACE["ripple"][last if first < 72 else first][1]
        text(c, title, right * W + 34, v * H + 10, "sans", 30, color, done if first < 72 else ease(n, 84, 92))
    s = cue("layout_use", 2)
    a = ease(t, s + 0.4, s + 0.8)
    panel(c, 1370, 250, 460, 176, a)
    text(c, "0.1\u00b0 at the shoulder", 1398, 302, "text", 28, WHITE, a)
    text(c, "1.2 mm", 1398, 370, "mono", 54, HOT, ease(t, s + 3.4, s + 3.8))
    text(c, "at the hand of a 70 cm arm", 1398, 406, "text", 25, GREY, ease(t, s + 3.4, s + 3.8))
    remedy(c, t, cue("layout_use", 3) + 2.8, "Angle the magnets, or cancel it in software")


# Example costs in dollars: tooling up front, then each motor.
WIRE_COST, PLATE_COST = (10_000, 15), (200_000, 20)


def each(cost, made):
    return cost[0] / made + cost[1]


def curve(c, spots, color):
    path = skia.Path()
    path.moveTo(*spots[0])
    for spot in spots[1:]:
        path.lineTo(*spot)
    ink = paint(color, 1, 6)
    ink.setStrokeCap(skia.Paint.kRound_Cap)
    c.drawPath(path, ink)


def draw_tooling_use(c, t, p):
    """Cost of one motor against how many are made."""
    x0, x1, y0, y1 = 200, 1180, 860, 290

    def at(made, cost):
        return x0 + (x1 - x0) * (math.log10(made) - 3) / 2, y0 - (y0 - y1) * cost / 240

    a = ease(t, 0.5, 1)
    text(c, "Cost of one motor, dollars", x0 - 60, y1 - 44, "text", 27, GREY, a)
    for cost in (0, 100, 200):
        y = at(1000, cost)[1]
        c.drawLine(x0, y, x1, y, paint(LINE, a, 1))
        text(c, f"${cost}", x0 - 18, y + 9, "mono", 26, GREY, a, 1)
    for made, robots in ((1000, "33 robots"), (10_000, "333 robots"), (100_000, "3,333 robots")):
        x = at(made, 0)[0]
        text(c, f"{made:,}", x, y0 + 44, "mono", 26, GREY, a, 0.5)
        text(c, robots, x, y0 + 80, "text", 24, GREY, a, 0.5)
    text(c, "motors made, at 30 in each robot", (x0 + x1) / 2, y0 + 124, "text", 26, GREY, a, 0.5)
    for line, cost, color, title, spot in ((1, WIRE_COST, COPPER, "Round wire", (1150, 38)), (2, PLATE_COST, CYAN, "Plate coil", (2300, 128))):
        s = cue("tooling_use", line) + 0.6
        if t <= s:
            continue
        # The plate curve starts at the cheap end and climbs as volume falls.
        grow = ease(t, s, s + 2.6)
        span = [i / 80 * grow for i in range(81)]
        powers = [3 + 2 * u for u in span] if line == 1 else [5 - 2 * u for u in span]
        curve(c, [at(10**q, each(cost, 10**q)) for q in powers], color)
        text(c, title, *at(*spot), "sans", 32, color, ease(t, s + 1.4, s + 1.9))
    s = cue("tooling_use", 3)
    rows = ((s + 0.8, 1000, "1,000 motors made", "$5,850"), (s + 4.8, 100_000, "100,000 motors made", "$207"))
    for i, (when, made, title, extra) in enumerate(rows):
        b, y = ease(t, when, when + 0.4), 290 + i * 220
        low, high = at(made, each(WIRE_COST, made)), at(made, each(PLATE_COST, made))
        c.drawLine(*low, *high, paint(HOT, b, 5))
        c.drawCircle(*high, 11, paint(CYAN, b))
        c.drawCircle(*low, 11, paint(COPPER, b))
        panel(c, 1330, y, 500, 190, b)
        text(c, title, 1358, y + 46, "text", 27, GREY, b)
        text(c, "+" + extra, 1358, y + 118, "mono", 62, HOT, b)
        text(c, "per robot, against wire", 1358, y + 162, "text", 25, GREY, b)
    text(c, "Example numbers, not quotes. Wire: $10,000 tooling, $15 a motor. Plates: $200,000 tooling, $20 a motor.", 90, 1036, "text", 23, GREY, a)
    remedy(c, t, cue("tooling_use", 4) + 3, "Prototype with wire, switch to plates at volume")


# Heat model: coil (gets the heat) -> housing -> air. K/W and J/K, for a joint-sized motor.
LIMIT, HOUSING = 155, (0.8, 900)
ROUND, PLATES = (1.0, 100, 1.0), (0.4, 180, 1 / 1.8)  # coil-to-housing, coil heat capacity, resistance
SHIFT = 8 * 3600


@functools.lru_cache(None)
def strength(coil):
    """[(seconds, pull)]: the most a motor can pull for that long without passing the limit."""
    (path, mass, ohms), (sink, bulk) = coil, HOUSING
    hot = shell = 0.0
    out, mark = [], 60
    for s in range(1, SHIFT + 1):
        flow = (hot - shell) / path
        hot += (1 - flow) / mass
        shell += (flow - shell / sink) / bulk
        if s >= mark:
            out.append((s, math.sqrt(LIMIT / hot / ohms)))
            mark *= 1.08
    out.append((SHIFT, math.sqrt(LIMIT / hot / ohms)))
    return out


def draw_warm_use(c, t, p):
    """How hard each motor can pull against how long it has to."""
    x0, x1, y0, y1 = 1050, 1790, 830, 330
    base = strength(ROUND)[-1][1]

    def at(s, pull):
        return x0 + (x1 - x0) * math.log(s / 60) / math.log(SHIFT / 60), y0 - (y0 - y1) * pull / 4

    s = cue("warm_use", 1)
    a = ease(t, s - 0.6, s)
    text(c, "Pull, against round wire all day", x0 - 50, y1 - 44, "text", 26, GREY, a)
    for pull in range(5):
        y = at(60, pull)[1]
        c.drawLine(x0, y, x1, y, paint(LINE, a, 1))
        text(c, f"{pull}x", x0 - 16, y + 9, "mono", 25, GREY, a, 1)
    for when, words in ((60, "1 min"), (600, "10 min"), (3600, "1 h"), (SHIFT, "8 h")):
        text(c, words, at(when, 0)[0], y0 + 42, "mono", 25, GREY, a, 0.5)
    text(c, "how long it has to hold", (x0 + x1) / 2, y0 + 86, "text", 26, GREY, a, 0.5)
    go = cue("warm_use", 2) + 0.8
    for coil, color, title, lift, start in ((ROUND, COPPER, "Round wire", 64, go), (PLATES, CYAN, "Plate coil", -26, go)):
        line = [at(when, pull / base) for when, pull in strength(coil)]
        first = ease(t, s + 0.8, s + 1.2)
        c.drawCircle(*line[0], 11, paint(color, first))
        value = strength(coil)[0][1] / base
        text(c, f"{value:.1f}x", line[0][0] + 22, line[0][1] - 14, "mono", 34, color, first * (1 - ease(t, go, go + 0.4)))
        if t > start:
            k = max(2, int(len(line) * ease(t, start, start + 4.5)))
            curve(c, line[:k], color)
            b = ease(t, start + 4.5, start + 5)
            c.drawCircle(*line[-1], 11, paint(color, b))
            text(c, f"{strength(coil)[-1][1] / base:.1f}x", line[-1][0], line[-1][1] - 24, "mono", 34, color, b, 0.5)
            x, y = line[len(line) // 3]
            text(c, title, x + 26, y + lift, "sans", 30, color, ease(t, start + 1.6, start + 2.1), 0 if lift < 0 else 1.25)
    note = ease(t, s, s + 0.5)
    text(c, "Our simple heat model: same slot, current path and housing, copper in both. Not a test of a real motor.", W - 90, 1036, "text", 23, GREY, note, 1)
    remedy(c, t, cue("warm_use", 3) + 4, "Size for the all-day number, then add cooling")


OVERLAYS = {
    "loss": draw_loss, "loss_use": draw_loss_use, "joints": draw_joints, "joints_use": draw_joints_use,
    "coating": draw_coating, "coating_use": draw_coating_use, "tooling": draw_tooling, "layout": draw_layout,
    "layout_use": draw_layout_use, "warm": draw_warm, "warm_use": draw_warm_use, "verdict": draw_verdict,
}  # fmt: skip
CHARTS = {"tooling_use": draw_tooling_use}
