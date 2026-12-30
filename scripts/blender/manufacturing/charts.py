"""Full-screen charts and the small side charts, drawn to scale from the numbers shown."""

import json
import pathlib

import skia
from canvas import CYAN, GREY, HOT, LINE, WHITE, W, bar, ease, paint, panel, text

DATA = json.loads(pathlib.Path(__file__).with_name("steps.json").read_text())

PARTS = [
    ("magnet", "Magnet", "ore to rotor"),
    ("strain-wave", "Strain-wave gear", "forging to test"),
    ("roller-screw", "Roller screw", "bar to nut"),
    ("bearing", "Bearing", "clean steel to quiet ring"),
    ("encoder", "Encoder", "glass to angle"),
]


def count(part):
    return sum(part in (s["chain"], s["cluster"]) for s in DATA["steps"].values())


def roadmap(c, t, at, _):
    """at: spoken start of each sentence."""
    text(c, "51 steps", 130, 300, "sans", 76, WHITE, ease(t, at[0], at[0] + 0.5))
    text(c, "as listed on actuatorlist.com/manufacturing", 130, 346, "text", 26, GREY, ease(t, at[0], at[0] + 0.5))
    said = [at[1], at[2], at[3], at[4], at[4] + 1.5]
    n = 0
    for i, (key, name, note) in enumerate(PARTS):
        a, y, total = ease(t, said[i], said[i] + 0.4), 450 + i * 92, count(key)
        text(c, name, 130, y, "sans", 34, WHITE, a)
        text(c, note, 130, y + 32, "text", 22, GREY, a)
        text(c, str(total), 620, y + 10, "mono", 44, CYAN, a, 1)
        for k in range(total):
            b = ease(t, said[i] + 0.05 * k, said[i] + 0.05 * k + 0.2)
            bar(c, 670 + k * 54, y - 24, 40, 40, CYAN, 0.85 * b)
        n += total
    assert n == 51


def heat(c, t, at, on):
    """Remanence of N42SH against temperature: a straight -0.12 %/C from the maker's catalogue."""
    x0, y0, x1, y1 = 250, 880, 1640, 250

    def spot(temp, keep):
        return x0 + (x1 - x0) * (temp - 20) / 160, y0 - (y0 - y1) * (keep - 70) / 32

    a = ease(t, 0.3, 0.9)
    text(c, "Magnet strength left, %", x0 - 70, y1 - 46, "text", 26, GREY, a)
    for keep in (70, 80, 90, 100):
        y = spot(20, keep)[1]
        c.drawLine(x0, y, x1, y, paint(LINE, a, 1.5))
        text(c, str(keep), x0 - 20, y + 9, "mono", 26, GREY, a, 1)
    for temp in (20, 50, 100, 150):
        text(c, f"{temp}", spot(temp, 70)[0], y0 + 44, "mono", 26, GREY, a, 0.5)
    text(c, "magnet temperature, \u00b0C", (x0 + x1) / 2, y0 + 88, "text", 26, GREY, a, 0.5)
    grow = max(ease(t, on[2], on[2] + 1.6) * 0.3, 0.3 + 0.7 * ease(t, on[3], on[3] + 3.2) if t > on[3] else 0)
    line = lambda temp: 100 - 0.12 * (temp - 20)  # noqa: E731
    if t > on[1]:
        c.drawCircle(*spot(20, 100), 11, paint(CYAN, ease(t, on[1], on[1] + 0.3)))
        text(c, "100%", spot(20, 100)[0] + 22, spot(20, 100)[1] - 20, "mono", 38, CYAN, ease(t, on[1], on[1] + 0.3))
    if grow:
        end = 20 + 130 * grow
        c.drawLine(*spot(20, 100), *spot(end, line(end)), paint(CYAN, 1, 6))
        c.drawCircle(*spot(end, line(end)), 9, paint(CYAN))
    text(c, "N42SH: loses 0.12% per \u00b0C", *spot(68, 97), "sans", 32, WHITE, ease(t, on[2], on[2] + 0.4))
    for temp, wait in ((100, 1.9), (150, 3.2)):
        b = ease(t, on[3] + wait, on[3] + wait + 0.4)
        x, y = spot(temp, line(temp))
        c.drawLine(x, y, x, y0, paint(CYAN, 0.5 * b, 2))
        c.drawCircle(x, y, 11, paint(CYAN, b))
        text(c, f"{line(temp):.0f}%", x + 18, y - 22, "mono", 40, CYAN, b)
    b = ease(t, on[4], on[4] + 0.5)
    x = spot(150, 70)[0]
    bar(c, x, y1, x1 - x, y0 - y1, HOT, 0.16 * b)
    text(c, "past the limit:", x + 16, y1 + 40, "sans", 26, HOT, b)
    text(c, "some loss is", x + 16, y1 + 74, "text", 24, HOT, b)
    text(c, "permanent", x + 16, y1 + 104, "text", 24, HOT, b)
    text(c, "Reported by the maker: Arnold Magnetic Technologies catalogue, N42SH. The line is our arithmetic from its coefficient. The axis starts at 70%.", 130, 1030, "text", 22, GREY, a)


def shares(c, t, at, on):
    rows = [("ree-mining", "Mining"), ("ree-separation", "Refining"), ("hree-separation", "Heavy rare earth separation"), ("metal-alloy", "Metal and alloy"), ("ndfeb-magnets", "Sintered magnets")]
    text(c, "China's share of each stage", 130, 270, "sans", 44, WHITE, ease(t, 0.4, 0.9))
    for i, (key, name) in enumerate(rows):
        s = DATA["shares"][key]
        whole = sum(s["value"].values())
        part = s["value"]["CN"] / whole
        a, y = ease(t, on[i + 1], on[i + 1] + 0.4), 370 + i * 122
        grow = ease(t, on[i + 1], on[i + 1] + 1.1)
        text(c, name, 130, y, "sans", 32, WHITE, a)
        text(c, f"{s['status']}: {s['by'][0].split(' via ')[0]}, {s['asOf']}", 1520, y, "text", 22, GREY, a, 1)
        bar(c, 130, y + 20, 1390, 38, LINE, a)
        bar(c, 130, y + 20, 1390 * part * grow, 38, CYAN, a)
        text(c, f"{'over ' if key == 'metal-alloy' else ''}{part * 100:.0f}%", 1550, y + 53, "mono", 42, CYAN, a)


def fit(c, t, at, on):
    text(c, "Strain-wave joint", W / 2, 260, "sans", 48, WHITE, ease(t, 0.4, 0.9), 0.5)
    good = ("Exact motion in a small space", "Cables through the middle", "Many moves a day")
    weak = ("Hard knocks and falls", "Very low price", "Non-stop running for years")
    for k, (title, rows, color, x) in enumerate((("Good fit", good, CYAN, 210), ("Weaker fit", weak, HOT, 1000))):
        s = on[k + 1]
        a = ease(t, s, s + 0.4)
        panel(c, x, 350, 710, 430, a, color)
        text(c, title, x + 44, 430, "sans", 42, color, a)
        for i, row in enumerate(rows):
            w = s + (1.4, 3.6, 5.2)[i]
            text(c, row, x + 44, 520 + i * 82, "text", 34, WHITE, ease(t, w, w + 0.4))
    text(c, "Our engineering view", W / 2, 850, "text", 24, GREY, ease(t, on[1], on[1] + 0.5), 0.5)


SOURCES = [
    ("Magnets", "USGS, IEA, NUS East Asian Institute, Critical Materials Institute, TU Darmstadt, RWTH Aachen, Case Western, University of Birmingham, USPTO"),
    ("Motor", "Materials (MDPI) 2020; Applied Sciences 2022; US 8,704,422 B2 (Nidec); US 10,370,569 B2 (GE); Arnold Magnetic Technologies"),
    ("Gear", "Harmonic Drive LLC, EMAG, US 4,934,212, Surface and Coatings Technology 2022, GB/T 14118-1993, TQG, HONPINE"),
    ("Roller screw", "Rollvis via Med-Tech News, Nook Industries, EMAG, China Daily, Humanoid.guide, KIM Co."),
    ("Bearing", "ISIJ, National Central University, Cranfield University, USPTO, Kugel Pompel, THK, Sugawara Laboratories"),
    ("Encoder", "HEIDENHAIN, RLS, Renishaw, iC-Haus, Max Levy Autograph, University of British Columbia"),
    ("Models", "Humanoid: Unitree G1 (BSD-3). Arm: I2RT YAM (MIT). Both from MuJoCo Menagerie, simplified. The makers have not endorsed this film."),
    ("Illustrative", "Machines, inside layouts and colours are our own drawings. Steps, speeds and sizes are simplified."),
]


def sources(c, t, at, _):
    text(c, "Sources", 130, 230, "sans", 60, WHITE, ease(t, 0.2, 0.7))
    text(c, "actuatorlist.com/manufacturing", W - 130, 230, "mono", 34, CYAN, ease(t, 0.4, 0.9), 1)
    for i, (name, row) in enumerate(SOURCES):
        a, y = ease(t, 0.6 + 0.15 * i, 1.0 + 0.15 * i), 320 + i * 82
        text(c, name, 130, y, "sans", 26, CYAN, a)
        words, lines = row.split(" "), [""]
        for w in words:
            if len(lines[-1]) + len(w) > 112:
                lines.append("")
            lines[-1] += w + " "
        for k, part in enumerate(lines):
            text(c, part, 340, y + k * 32, "text", 25, GREY, a)


FULL = {"roadmap": roadmap, "heat": heat, "shares": shares, "fit": fit, "sources": sources}

SIDE = {
    "dysprosium": ("Dysprosium in the magnet", "same SH grade", [("mixed through", 4.2, "4.2%", GREY), ("diffused in", 2.0, "about 2%", CYAN)], "Reported: Arnold Magnetic, 2015"),
    "waste": ("Steel thrown away", "share of starting weight", [("turned from bar", 35, "35%", HOT), ("forged and rolled", 7, "7%", CYAN)], "Reported: National Central Univ., 2011"),
    "rough": ("Raceway roughness", "\u00b5m Ra", [("after grinding", 0.3, "0.3", GREY), ("after the stone", 0.03, "0.03", CYAN)], "Reported: Cranfield 2023, USPTO 2014"),
}


def side(c, name, t):
    """A small bar chart on the right. t is seconds since it was cued."""
    title, note, rows, source = SIDE[name]
    a, x, y, w = ease(t, 0, 0.5), 1290, 250, 540
    panel(c, x, y, w, 420, a)
    text(c, title, x + 30, y + 54, "sans", 32, WHITE, a)
    text(c, note, x + 30, y + 88, "text", 23, GREY, a)
    top = max(r[1] for r in rows)
    for i, (label, value, shown, color) in enumerate(rows):
        s = 0.5 + 1.6 * i
        b, yy = ease(t, s, s + 0.4), y + 140 + i * 112
        text(c, label, x + 30, yy, "text", 25, WHITE, b)
        size = 330 * value / top * ease(t, s, s + 1.0)
        c.drawRect(skia.Rect.MakeXYWH(x + 30, yy + 16, size, 34), paint(color, b))
        text(c, shown, x + 30 + size + 14, yy + 45, "mono", 30, color, b)
    text(c, source, x + 30, y + 392, "text", 20, GREY, a)
