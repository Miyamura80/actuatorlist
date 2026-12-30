"""The encoder: scale, grating or poles, read head, chip, calibration and seal."""

import math
import random

from meshes import TAU, add, ball, box, copy, disc, empty, lathe, pipe, rod, tooth_ring, tube
from studio import clip, ease, glow, material

O = (0, 0, 0)
OPEN = (math.radians(-35), math.radians(215))


@clip("scale-substrate", 96, 48)
def lap(s):
    table = empty("table")
    lathe(tube(0.7, 3.6, -0.5, 0, 0.05), s.satin, table, 160)
    for k in range(24):
        a = TAU * k / 24
        box((2.8, 0.035, 0.01), (2.15 * math.cos(a), 2.15 * math.sin(a), 0.001), s.graphite, table, 0).rotation_euler.z = a
    disc(0.7, -0.6, 0.5, s.dark, table)
    blank = material("glass blank", (0.35, 0.5, 0.52), 0.1, 0.05, None, 1.0)
    works = []
    for k in range(3):
        a = TAU * k / 3 + 0.3
        e = empty("carrier", at=(2.15 * math.cos(a), 2.15 * math.sin(a), 0))
        lathe(tube(1.12, 1.3, 0.0, 0.16, 0.03), s.enamel, e, 96)
        lathe(tube(0.32, 1.1, 0.02, 0.2, 0.02), blank if k else s.steel, e, 96)
        for q in range(3):
            b = TAU * q / 3
            disc(0.07, 0.15, 0.2, s.dark, e, 0.01, 20, (1.21 * math.cos(b), 1.21 * math.sin(b), 0))
        works.append(e)
    rng, drop = random.Random(1), ball(0.045, s.white)
    drip = [(copy(drop), rng.random()) for _ in range(12)]
    drop.hide_render = True
    pipe([(-3.4, 2.6, 2.6), (-1.2, 1.0, 2.6), (-0.5, -0.9, 2.1), (-0.5, -1.0, 1.6)], 0.09, s.steel)
    s.mark("plate", (-2.6, -2.2, 0))
    s.light(O, 10, (13, 19, 19, 7))
    s.mark("steel", (2.15 * math.cos(0.3), 2.15 * math.sin(0.3) - 0.7, 0.2))
    a = TAU * 2 / 3 + 0.3
    s.mark("glass", (2.15 * math.cos(a) + 0.7, 2.15 * math.sin(a), 0.2))

    def pose(i):
        table.rotation_euler.z = TAU / 24 * 4 * i / 48
        for e in works:
            e.rotation_euler.z = -TAU / 3 * i / 48
        for d, ph in drip:
            u = (i / 24 + ph) % 1
            d.location = (-0.5, -1.0, 1.6 - 1.55 * u * u)
        s.orbit(ease(i, 0, 60), (O, 19, -30, 36), (O, 14.5, 2, 40), 50)

    return pose


def grating(s, parent, mat, lines=180, r0=1.75, r1=2.25, z=0.055):
    """Radial bars: half line, half gap."""
    verts, faces = [], []
    for k in range(lines):
        a, h = TAU * k / lines, math.pi / lines / 2
        base = len(verts)
        for r in (r0, r1):
            for q in (-h, h):
                verts.append((r * math.cos(a + q), r * math.sin(a + q), z))
        faces.append((base, base + 2, base + 3, base + 1))
    return add("grating", verts, faces, mat, parent, 0)


def glass_disc(s, parent, r=2.45):
    blank = material("glass disc", (0.03, 0.045, 0.05), 0.0, 0.05, None, 1.0)
    lathe(tube(0.6, r, -0.05, 0.05, 0.01), blank, parent, 160)
    return blank


@clip("grating-lithography", 120)
def litho(s):
    low = empty("low", at=(0, 0, -1.3))
    glass_disc(s, low)
    lathe(tube(1.72, 2.28, 0.05, 0.053, 0), s.nickel, low, 160)
    lines = grating(s, low, s.cyan, z=0.056)
    mask = empty("mask", at=(0, 0, 0.5))
    lathe(tube(0.6, 1.75, -0.05, 0.05, 0.01), s.black, mask, 160)
    lathe(tube(2.25, 2.9, -0.05, 0.05, 0.01), s.black, mask, 160)
    grating(s, mask, s.black, z=0)
    lamp = empty("lamp", at=(0, 0, 3.4))
    lathe([(0, 0.9), (0.7, 0.9), (2.7, 0), (2.62, -0.05), (0.6, 0.8), (0, 0.8)], s.satin, lamp, 128, OPEN, cut=s.cutface)
    rays = []
    for k in range(60):
        a = TAU * k / 60
        rays.append(rod((2.0 * math.cos(a), 2.0 * math.sin(a), 3.4), (2.0 * math.cos(a), 2.0 * math.sin(a), 0.52), 0.011, s.beam, None, 8))
        rays.append(rod((2.0 * math.cos(a), 2.0 * math.sin(a), 0.48), (2.0 * math.cos(a), 2.0 * math.sin(a), -1.24), 0.006, s.beam, None, 8))
    s.mark("lamp", (1.6, -1.2, 3.8))
    s.mark("mask", (2.0, -1.65, 0.05), mask)
    s.mark("disc", (1.6, -1.75, -1.25))
    s.light((0, 0, 0.6), 10, (12, 18, 18, 6))

    def pose(i):
        on = ease(i, 16, 26) * (1 - ease(i, 66, 76))
        glow(s.beam, 2.4 * on)
        for r in rays:
            r.hide_render = on < 0.02
        done = ease(i, 24, 66)
        lines.hide_render = done < 0.02
        glow(s.cyan, 1.5 * done)
        up = ease(i, 78, 112)
        mask.location.z, lamp.location.z = 0.5 + 4.6 * up, 3.4 + 4.6 * up
        s.orbit(ease(i, 0, 60) * 0.5 + 0.5 * ease(i, 78, 118), ((0, 0, 0.8), 20, -26, 26), ((0, 0, -1.2), 11, 10, 38), 50)

    return pose


@clip("magnetic-pole-writing", 96, 48)
def poles(s):
    n = 40
    spin = empty("spin")
    lathe(tube(1.6, 2.36, -0.42, 0.42, 0.04), s.satin, spin, 160)
    north, south = material("north", (0.2, 0.79, 0.76), 0, 0.45), material("south", (0.05, 0.053, 0.056), 0, 0.45)
    for k in range(n):
        a = TAU * k / n
        lathe(tube(2.36, 2.5, -0.38, 0.38, 0.01), north if k % 2 else south, spin, 4, (a, a + TAU / n))
    disc(1.55, -0.55, 0.3, s.dark, spin)
    disc(0.4, -1.8, 0.8, s.satin, spin)
    head = empty("head", rot=(0, 0, math.radians(-70)))
    box((0.7, 0.3, 0.6), (2.98, 0, 0), s.satin, head, 0.03)
    for k in range(5):
        lathe(tube(0.3, 0.42, -0.05, 0.05, 0.03), s.wire, head, 40, at=(3.2 + 0.13 * k, 0, 0), rot=(0, math.pi / 2, 0))
    box((1.0, 0.9, 1.1), (4.4, 0, 0), s.black, head, 0.08)
    box((0.06, 0.26, 0.6), (2.6, 0, 0), s.cyan, head, 0)
    ref = empty("ref", rot=(0, 0, math.radians(200)))
    box((0.9, 0.8, 0.9), (3.1, 0, 0), s.frame, ref, 0.08)
    s.mark("head", (4.4, -0.45, 0.2), head)
    s.mark("ref", (3.1, 0, 0.45), ref)
    s.mark("poles", (-1.0, -2.3, 0.2))
    s.light(O, 9, (13, 20, 20, 9))

    def pose(i):
        spin.rotation_euler.z = -TAU / n * 4 * i / 48
        glow(s.cyan, 0.3 + 3.0 * max(0, math.cos(TAU * 4 * i / 48)) ** 6)
        s.orbit(ease(i, 0, 60), (O, 17, -26, 30), ((0.4, -0.3, 0), 12.5, 14, 24), 50)

    return pose


@clip("readhead-assembly", 96, 48)
def readhead(s):
    spin = empty("spin")
    glass_disc(s, spin)
    chrome = material("chrome", (0.85, 0.87, 0.88), 1.0, 0.18)
    grating(s, spin, chrome, 120)
    grating(s, spin, chrome, 120, z=-0.056)
    disc(0.75, -0.3, 0.3, s.satin, spin)
    disc(0.4, -1.8, 1.4, s.steel, spin)
    at = (0, -2.0, 0)
    head = empty("head", at=at)
    lathe(tube(0, 0.24, 1.35, 1.75, 0.06), s.glass, head, 48)
    lathe([(0, 1.5), (0.16, 1.5), (0.16, 1.32), (0, 1.25)], s.beam, head, 32)
    box((0.9, 0.7, 0.3), (0, 0, 1.95), s.black, head, 0.05)
    lathe([(0, 0.95), (0.3, 0.88), (0.36, 0.8), (0.3, 0.74), (0, 0.72)], s.glass, head, 48)
    lathe(tube(0.36, 0.46, 0.68, 0.94, 0.02), s.satin, head, 48)
    box((2.0, 1.1, 0.09), (0, 0, -1.25), s.board, head, 0.02)
    for k in range(4):
        box((0.2, 0.55, 0.05), (-0.36 + 0.24 * k, 0, -1.18), s.enamel, head, 0.01)
    for k in range(8):
        box((0.12, 0.08, 0.05), (-0.85 + 0.24 * k, -0.45, -1.19), s.brass, head, 0.005)
    box((0.3, 0.7, 3.5), (1.25, -2.0, 0.35), s.black, None, 0.05)
    for dx in (-1, 0, 1):
        rod((0.14 * dx, 0, 1.3), (0.2 * dx, 0, 0.9), 0.02, s.beam, head, 8)
    for dx in (-1.5, -0.5, 0.5, 1.5):
        rod((0.18 * dx, 0, 0.7), (0.24 * dx, 0, -1.15), 0.018, s.beam, head, 8)
    s.mark("led", (0, -0.2, 1.6), head)
    s.mark("lens", (-0.4, -0.2, 0.85), head)
    s.mark("diode", (-0.36, -0.3, -1.18), head)
    s.mark("scale", (-1.6, -1.35, 0.06))
    s.light((0, -0.8, 0), 9, (12, 18, 18, 8))

    def pose(i):
        spin.rotation_euler.z = TAU / 120 * 6 * i / 48
        glow(s.beam, 2.0 + 0.9 * math.cos(TAU * 6 * i / 48))
        s.orbit(ease(i, 0, 60), ((0, -0.6, 0), 17, -36, 24), ((0.0, -1.6, 0.35), 11, -18, 14), 50)

    return pose


@clip("interpolation-asic", 96)
def asic(s):
    box((8, 5.6, 0.2), (0, 0, -0.35), s.board, None, 0.04)
    box((2.7, 2.7, 0.12), (0, 0, -0.18), s.satin, None, 0.02)
    die = material("die", (0.12, 0.14, 0.17), 0.7, 0.14, None, 0.6)
    box((1.9, 1.9, 0.16), (0, 0, -0.04), die, None, 0.01)
    trace = material("die metal", (0.55, 0.5, 0.42), 1.0, 0.25)
    for bx, by, w, h in ((-0.42, 0.42, 0.66, 0.6), (0.42, 0.45, 0.6, 0.54), (-0.46, -0.4, 0.58, 0.66), (0.4, -0.4, 0.7, 0.66)):
        n = 11
        for k in range(n):
            box((w, h / n * 0.45, 0.012), (bx, by - h / 2 + h * (k + 0.5) / n, 0.046), trace if (k + int(bx > 0)) % 3 else s.enamel, None, 0)
    for side in range(4):
        r = side * math.pi / 2
        for k in range(9):
            u = -0.8 + 0.2 * k
            pts = [(u, 0.9, 0.05), (u * 1.12, 1.15, 0.42), (u * 1.45, 1.75, -0.18)]
            pipe([(x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r), z) for x, y, z in pts], 0.016, s.brass)
            lead = box((0.14, 0.5, 0.04), (0, 0, 0), s.brass, None, 0.01)
            x, y = u * 1.45, 1.95
            lead.location, lead.rotation_euler.z = (x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r), -0.22), r
    for k in range(7):
        box((0.42, 0.22, 0.18), (-3.3 + 1.1 * k, -2.45 if k % 2 else 2.45, -0.15), s.black if k % 3 else s.wire, None, 0.02)
        for dx in (-0.21, 0.21):
            box((0.09, 0.23, 0.19), (-3.3 + 1.1 * k + dx, -2.45 if k % 2 else 2.45, -0.15), s.nickel, None, 0.01)
    s.mark("die", (0.82, 0.6, 0.04))
    s.mark("wire", (1.3, -0.7, 0.36))
    s.light(O, 8, (12, 18, 18, 6))

    def pose(i):
        s.orbit(ease(i, 0, 95), (O, 14, -40, 46), ((0, -0.1, 0), 7.6, 12, 40), 50, 5)

    return pose


@clip("encoder-calibration", 96, 48)
def calibrate(s):
    shaft = empty("shaft")
    disc(0.32, -3.2, 3.2, s.steel, shaft)
    for z, r in ((-1.3, 2.5), (1.3, 1.7)):
        lathe(tube(0.32, r, z - 0.12, z + 0.12, 0.02), s.satin, shaft, 160)
        m = s.enamel if r > 2 else s.nickel
        tooth_ring(150 if r > 2 else 96, r, r + 0.035, r - 0.05, z - 0.12, z + 0.12, m, shaft)
    lathe(tube(0.32, 0.62, -0.5, 0.5, 0.04), s.dark, shaft, 64)
    for z in (-0.3, 0.3):
        disc(0.07, 0.55, 0.64, s.black, shaft, 0.01, 16, (0, 0, z), (math.pi / 2, 0, 0))
    for k in range(2):
        e = empty("head", rot=(0, 0, math.radians(-90 + 180 * k)))
        box((0.7, 0.9, 0.6), (2.98, 0, -1.3), s.black, e, 0.06)
        box((0.04, 0.4, 0.2), (2.62, 0, -1.3), s.beam, e, 0)
    e = empty("head", rot=(0, 0, math.radians(-90)))
    box((0.7, 0.9, 0.6), (2.18, 0, 1.3), s.black, e, 0.06)
    box((0.04, 0.4, 0.2), (1.82, 0, 1.3), s.beam, e, 0)
    box((2.4, 2.4, 1.2), (0, 0, -3.4), s.frame, None, 0.1)
    s.mark("reference", (-2.0, -1.5, -1.2))
    s.mark("test", (-1.3, -1.1, 1.4))
    s.light(O, 10, (13, 19, 19, 8))

    def pose(i):
        shaft.rotation_euler.z = TAU / 6 * i / 48
        glow(s.beam, 1.8 + 0.8 * math.cos(TAU * 8 * i / 48))
        s.orbit(ease(i, 0, 60), ((0, 0, -0.3), 20, -30, 26), ((0, 0, -0.2), 16, -10, 24), 50)

    return pose


@clip("encoder-sealing", 144, 24)
def seal(s):
    lathe([(0.5, -1.0), (2.8, -1.0), (2.9, -0.9), (2.9, 0.3), (2.4, 0.3), (2.4, -0.7), (0.5, -0.7)], s.black, seg=160)
    glass_disc(s, None, 2.1)
    chrome = material("chrome", (0.85, 0.87, 0.88), 1.0, 0.18)
    grating(s, None, chrome, 140, 1.5, 2.0)
    disc(0.42, -1.6, 1.9, s.steel)
    box((0.7, 0.9, 0.5), (1.75, 0, 0.0), s.board, None, 0.04)
    ring = lathe([(2.62 + 0.09 * math.cos(TAU * k / 14), 0.09 * math.sin(TAU * k / 14)) for k in range(14)], s.enamel, None, 160)
    lid = empty("lid")
    lathe([(0.62, 0.32), (2.86, 0.32), (2.9, 0.36), (2.9, 0.6), (2.8, 0.7), (0.72, 0.7), (0.62, 0.62)], s.black, lid, 160)
    lathe(tube(0.44, 0.62, 0.35, 0.68, 0.04), s.rubber, lid, 96)
    bolts = []
    for k in range(6):
        a = TAU * k / 6 + 0.3
        e = empty("bolt")
        disc(0.13, 0.68, 0.82, s.steel, e, 0.02, 24, (2.6 * math.cos(a), 2.6 * math.sin(a), 0))
        bolts.append(e)
    rng, drop = random.Random(3), ball(0.05, s.cyan)
    glow(s.cyan, 0.9)
    rain = [(copy(drop), 2.7 * math.sqrt(rng.random()), rng.uniform(0, TAU), rng.random(), rng.uniform(0.2, 0.7)) for _ in range(90)]
    drop.hide_render = True
    s.mark("oring", (0.6, -2.55, 0.05), ring)
    s.mark("lid", (-1.6, -1.6, 0.7), lid)
    s.light(O, 9, (13, 20, 20, 8))

    def pose(i):
        ring.location.z = 0.31 + 1.5 * (1 - ease(i, 6, 36))
        lid.location.z = 3.0 * (1 - ease(i, 30, 66))
        for k, b in enumerate(bolts):
            b.location.z = 4.0 * (1 - ease(i, 58 + 3 * k, 80 + 3 * k))
        for d, r, a, ph, out in rain:
            u = (i / 24 + ph) % 1
            if u < 0.5:
                rr, z = r, 0.72 + 5 * (0.5 - u)
            else:
                v = (u - 0.5) * 2
                rr, z = r + out * v, 0.72 + 1.2 * v * (1 - v)
            d.location = (rr * math.cos(a), rr * math.sin(a), z)
            d.hide_render = i < 104 + 12 * ph
        s.orbit(ease(i, 0, 100), (O, 17, -26, 38), (O, 13, 4, 28), 50)

    return pose
