"""Flake to finished, magnetised segment."""

import math
import random

from mathutils import Vector

from meshes import TAU, ball, box, cells, coil, copy, disc, empty, lathe, pipe, pot, prism, rock, rod, segment, tube
from studio import COPPER, Level, clip, ease, glow, material, mix, show

O = (0, 0, 0)
OPEN = (math.radians(-35), math.radians(215))


@clip("hydrogen-decrepitation", 108)
def decrepitate(s):
    root = empty("flake", rot=(0, 0, math.radians(8)))
    parts, rng = [], random.Random(3)
    for c, poly in cells(8, 4.6, 10, 6, 7, 0.0):
        g = prism(poly, -0.28, 0.28, s.satin, root, tuple(c), 0.015)
        parts.append((g, Vector((*c, 0)), [rng.uniform(-1, 1) for _ in range(3)], rng.uniform(0.6, 1.3)))
    gas, seed = [], ball(0.075, s.cyan)
    for k in range(120):
        c = parts[rng.randrange(len(parts))][1]
        gas.append((copy(seed), Vector((c.x + rng.uniform(-0.5, 0.5), c.y + rng.uniform(-0.5, 0.5), 0)), rng.uniform(0, 0.5), rng.uniform(1.8, 3.2)))
    seed.hide_render = True
    for name, x, y in (("flake", -2.2, -1.0), ("gas", 0.9, 0.5)):
        s.mark(name, (0, 0, 0.28), min(parts, key=lambda p, at=Vector((x, y, 0)): (p[1] - at).length)[0])
    s.light(O, 9, (12, 20, 20, 6))

    def pose(i):
        burst = ease(i, 46, 106)
        for g, c, d, v in parts:
            crack = 0.02 * ease(i, 34, 48)
            g.location = c * (1 + crack + 0.34 * burst) + Vector((0, 0, d[2] * 0.75 * burst))
            g.rotation_euler = [x * 0.8 * burst for x in d]
        for b, at, wait, high in gas:
            u = ease(i, 40 * wait, 40 * wait + 26)
            b.location = at + Vector((0, 0, mix(high, 0.2, u)))
            b.hide_render = u >= 1
        s.orbit(ease(i, 0, 100), (O, 15, -20, 48), (O, 17, 8, 38), 50)

    return pose


@clip("jet-milling", 96, 48)
def jet(s):
    arc = OPEN
    lathe([(0, -0.9), (3.2, -0.9), (3.2, 0.7), (3.0, 0.7), (3.0, -0.7), (0, -0.7)], s.satin, arc=arc, cut=s.cutface)
    lathe(tube(1.0, 3.2, 0.7, 0.86), s.satin, arc=arc, cut=s.cutface)
    rotor = empty("classifier", at=(0, 0, 1.4))
    disc(1.0, 0.35, 0.45, s.steel, rotor)
    disc(1.0, -0.45, -0.35, s.steel, rotor)
    for k in range(24):
        b = box((0.24, 0.03, 0.72), (0.86 * math.cos(TAU * k / 24), 0.86 * math.sin(TAU * k / 24), 0), s.steel, rotor, 0)
        b.rotation_euler.z = TAU * k / 24 + 0.6
    pipe([(0, 0, 1.9), (0, 0, 2.9), (0.8, 0, 3.5), (3.4, 0, 3.5)], 0.42, s.satin)
    noz = []
    for a in (0, 90, 180):
        r = math.radians(a)
        d = Vector((math.cos(r), math.sin(r), 0))
        n = lathe([(0.1, 0), (0.3, 0), (0.3, 0.8), (0.14, 1.3), (0.06, 1.3)], s.steel, None, 32)
        n.location, n.rotation_mode, n.rotation_quaternion = d * 3.6, "QUATERNION", (-d).to_track_quat("Z", "Y")
        jet_ = lathe([(0, 0), (0.05, 0), (0.16, 1.7), (0, 1.7)], s.cyan, None, 24)
        jet_.location, jet_.rotation_mode, jet_.rotation_quaternion = d * 2.3, "QUATERNION", (-d).to_track_quat("Z", "Y")
        noz.append(jet_)
    rng = random.Random(2)
    big, small = rock(0.13, s.magnet, 1, sub=1), rock(0.05, s.satin, 2, sub=1)
    inward = [(copy(big), rng.choice((0, 90, 180)), rng.random(), rng.uniform(-0.12, 0.12)) for _ in range(54)]
    swirl = [(copy(small), rng.random(), rng.uniform(0, TAU), rng.uniform(0.5, 2.4)) for _ in range(230)]
    big.hide_render = small.hide_render = True
    s.mark("nozzle", (3.4, -0.2, 0))
    s.mark("clash", (0, -0.2, 0))
    s.mark("wheel", (0.7, -0.7, 1.5))
    glow(s.cyan, 1.0)
    s.light(O, 9, (12, 18, 18, 7))

    def pose(i):
        rotor.rotation_euler.z = TAU / 24 * 7 * i / 48
        for g, a, ph, off in inward:
            u = (2 * i / 48 + ph) % 1
            r = math.radians(a)
            d = 2.4 * (1 - u**1.6)
            g.location = (d * math.cos(r) - off * math.sin(r), d * math.sin(r) + off * math.cos(r) - 0.06, off)
            g.scale = [1 - 0.55 * u] * 3
        for g, ph, a0, r0 in swirl:
            u = (i / 48 + ph) % 1
            a = a0 + TAU * u
            r = mix(0.2, r0, math.sin(math.pi * min(1, u * 1.2))) if u < 0.7 else mix(r0 * 0.8, 1.02, (u - 0.7) / 0.3)
            g.location = (r * math.cos(a), r * math.sin(a), mix(-0.3, 1.4, u**1.4))
        s.orbit(ease(i, 0, 60), ((0, 0, 0.5), 17, -28, 36), ((0, 0, 0.75), 13.5, 4, 26), 50)

    return pose


@clip("field-pressing", 132)
def press(s):
    """Grains drawn as needles, so their direction shows. They turn to face the field, then get pressed."""
    for x in (-1.75, 1.75):
        box((0.5, 1.9, 3.4), (x, 0.1, 0), s.satin, None, 0.04)
        w = coil(1.35, 0.2, 7, 0.09, s.wire, z0=-0.6)
        w.rotation_euler.y, w.location.x = math.pi / 2, x + (0.55 if x > 0 else -0.65)
        disc(1.2, -0.75, 0.75, s.dark, None, 0.04, 64, (x * 1.62, 0, 0), (0, math.pi / 2, 0))
    top, low = empty("top"), empty("low")
    for e, z in ((top, 1), (low, -1)):
        box((2.96, 1.7, 2.2), (0, 0.1, z * 1.1), s.steel, e, 0.03)
        box((3.4, 2.1, 0.4), (0, 0.1, z * 2.4), s.dark, e, 0.05)
    rng, grains = random.Random(9), []
    seed = lathe([(0, -0.17), (0.055, -0.1), (0.055, 0.07), (0, 0.19)], s.enamel, None, 10)
    for k in range(420):
        x, y, z = rng.uniform(-1.38, 1.38), rng.uniform(-0.72, 0.7), rng.uniform(-1, 1)
        g = copy(seed)
        g.rotation_mode = "QUATERNION"
        d = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
        grains.append((g, x, y, z, d.to_track_quat("Z", "Y"), Vector((1, rng.gauss(0, 0.07), rng.gauss(0, 0.07))).to_track_quat("Z", "Y")))
    seed.hide_render = True
    lines = [rod((-1.5, -0.85, z), (1.5, -0.85, z), 0.014, s.cyan) for z in (-0.6, -0.3, 0, 0.3, 0.6)]
    s.mark("coil", (2.6, -1.3, 0.3))
    s.mark("grain", (-0.5, -0.8, 0.1))
    s.mark("punch", (1.0, -0.76, -0.75), low)
    s.light(O, 9, (12, 18, 18, 8))

    def pose(i):
        turn, squeeze = ease(i, 30, 66), ease(i, 84, 126)
        half = mix(1.0, 0.72, squeeze)
        top.location.z, low.location.z = half + 0.1, -half - 0.1
        for g, x, y, z, q0, q1 in grains:
            g.location = (x, y, z * half)
            g.rotation_quaternion = q0.slerp(q1, turn)
        for ln in lines:
            ln.hide_render = not 34 < i < 122
        s.orbit(ease(i, 0, 110), (O, 15.5, -24, 18), (O, 11.5, 0, 9), 50)

    return pose


@clip("sintering", 120)
def sinter(s):
    lie = empty("lie", rot=(math.pi / 2, 0, 0))

    lathe(tube(3.1, 3.4, -2.6, 2.6, 0.05), s.satin, lie, 96)
    lathe(tube(2.72, 3.08, -2.55, 2.55, 0.05), s.graphite, lie, 96)
    disc(3.4, -2.9, -2.6, s.satin, lie)
    bars = material("element", (0.05, 0.03, 0.02), 0, 0.5, None, 0, (1, 0.16, 0.01), 0)
    for k in range(10):
        a = TAU * k / 10 + 0.3
        rod((2.4 * math.cos(a), -2.3, 2.4 * math.sin(a)), (2.4 * math.cos(a), 2.3, 2.4 * math.sin(a)), 0.1, bars, None, 16)
    green = material("compact", (0.16, 0.165, 0.17), 0.5, 0.6, ("noise", 60, 0.25), 0, (1, 0.13, 0.008), 0)
    blocks = []
    for z in (-1.0, 0.35):
        box((3.8, 3.6, 0.09), (0, 0, z - 0.06), s.graphite, None, 0.02)
        for x in (-1.1, 0, 1.1):
            for y in (-1.1, 0.4):
                e = empty("blk", at=(x, y, z))
                box((0.86, 1.1, 0.86), (0, 0, 0.43), green, e, 0.03)
                blocks.append(e)
    s.mark("block", (-1.1, -1.65, 0.8))
    s.mark("element", (-2.25, -2.0, 1.0))
    s.light((0, -1, 0), 9, (11, 14, 14, 7))

    def pose(i):
        heat = ease(i, 14, 60) * (1 - 0.95 * ease(i, 86, 118))
        glow(bars, 4 * heat)
        glow(green, 0.7 * heat)
        # 70% to full density is a 11% shrink along each edge.
        k = mix(1, 0.7 ** (1 / 3), ease(i, 40, 84))
        for e in blocks:
            e.scale = (k, k, k)
        s.orbit(ease(i, 0, 110), (O, 17, 30, 10), ((0, -1, 0), 12.5, 8, 5), 50)

    return pose


@clip("grain-boundary-diffusion", 120)
def diffuse(s):
    """A slice of magnet: the coating's cyan front works in along the gaps between grains."""
    grain = material("grain", (0.33, 0.34, 0.35), 0.85, 0.38, ("noise", 30, 0.1))
    tiles = cells(8.4, 4.8, 13, 8, 11, 0.085)
    for c, poly in tiles:
        prism(poly, -0.5, 0.18, grain, None, tuple(c), 0.02)
    bare = material("boundary", (0.02, 0.02, 0.02), 0, 0.6)
    lit = material("dysprosium path", (0, 0, 0), 0, 1, None, 0, (0.2, 0.79, 0.76), 3.2)
    top = Level(bare, lit, "Y", 0.35)
    low = Level(lit, bare, "Y", 0.35)
    box((8.4, 2.4, 0.4), (0, 1.2, -0.3), top.mat, None, 0)
    box((8.4, 2.4, 0.4), (0, -1.2, -0.3), low.mat, None, 0)
    coat = [box((8.5, 0.2, 0.75), (0, y, -0.14), s.enamel, None, 0.03) for y in (2.5, -2.5)]
    s.mark("coat", (2.6, -2.55, 0.2))
    core, _ = min(tiles, key=lambda t: math.dist(t[0], (0.3, 0.1)))
    near, poly = min(tiles, key=lambda t: math.dist(t[0], (-2.2, -1.6)))
    tip = max(poly, key=lambda p: math.dist(p, near))
    s.mark("grain", (*core, 0.2))
    s.mark("path", (*(tip + 0.05 * (tip - near) / math.dist(tip, near)), -0.05))
    s.light(O, 9, (12, 19, 19, 5))

    def pose(i):
        reach = 2.7 - 2.0 * ease(i, 28, 112)
        top.set(reach)
        low.set(-reach)
        drop = 1 - ease(i, 2, 24)
        coat[0].location.y, coat[1].location.y = 2.5 + 2.2 * drop, -2.5 - 2.2 * drop
        s.orbit(ease(i, 0, 110), (O, 17, -24, 50), (O, 14, -4, 58), 50)

    return pose


@clip("machining", 120)
def saw(s):
    rolls = []
    for x in (-2.7, 2.7):
        e = empty("roll", at=(x, 0, -1.2))
        lathe(tube(0, 0.7, -1.9, 1.9, 0.04), s.dark, e, 64).rotation_euler.x = math.pi / 2
        for k in range(6):
            a = TAU * k / 6
            lathe(tube(0, 0.08, -1.93, -1.88, 0.01), s.steel, e, 16, at=(0.45 * math.cos(a), 0, 0.45 * math.sin(a))).rotation_euler.x = math.pi / 2
        rolls.append(e)
    n = 9
    for k in range(n + 1):
        y = (k - n / 2) * 0.32
        rod((-2.7, y, -0.49), (2.7, y, -0.49), 0.022, s.steel, None, 8)
        rod((-2.7, y, -1.91), (2.7, y, -1.91), 0.022, s.steel, None, 8)
    dot = ball(0.045, s.beam)
    dots = [(copy(dot), k, j / 6) for k in range(n + 1) for j in range(6)]
    dot.hide_render = True
    holder = empty("holder")
    box((2.2, 3.1, 0.35), (0, 0, 1.75), s.frame, holder, 0.04)
    slices = []
    for k in range(n):
        y = (k - (n - 1) / 2) * 0.32
        b = box((1.8, 0.29, 1.5), (0, y, 0.82), s.magnet, holder, 0.012)
        slices.append((b, y))
    web = box((1.83, n * 0.32, 1.51), (0, 0, 0.82), s.magnet, holder, 0.012)
    rng, chip = random.Random(3), rock(0.03, s.satin, 1, sub=1)
    dust = [(copy(chip), rng.uniform(-1.2, 1.2), rng.uniform(-1.4, 1.4), rng.random()) for _ in range(120)]
    flake, heap = rock(0.055, s.satin, 2, sub=1), []
    for _ in range(700):  # what the wire took, piling up in a tray
        r, a = math.sqrt(rng.random()), rng.uniform(0, TAU)
        heap.append(copy(flake, None, (1.35 * r * math.cos(a), 1.25 * r * math.sin(a), -2.3 + 0.42 * (1 - r) * rng.random())))
        heap[-1].rotation_euler = (rng.random() * 6, rng.random() * 6, 0)
    heap.sort(key=lambda g: g.location.z)
    box((3.4, 3.2, 0.08), (0, 0, -2.38), s.dark, None, 0.02)
    flake.hide_render = chip.hide_render = True
    s.mark("wire", (-1.9, -1.44, -0.49))
    s.mark("block", (0.5, -1.45, 1.0), holder)
    s.mark("dust", (0.5, -0.75, -2.2))
    s.light(O, 9, (13, 19, 19, 7))

    def pose(i):
        down = ease(i, 10, 84)
        holder.location.z = mix(0.35, -1.45, down) + 1.9 * ease(i, 90, 118)
        web.hide_render = i > 86
        web.scale.z = max(0.01, 1 - down) if i > 10 else 1
        cut = max(0, min(1, (-0.49 - (0.07 + holder.location.z)) / 1.5)) if i <= 86 else 1
        web.scale.z = max(0.002, 1 - cut)
        web.location.z = 1.57 - 0.75 * (1 - cut)
        for k, r in enumerate(rolls):
            r.rotation_euler.y = TAU / 6 * i / 6
        for d, k, ph in dots:
            d.location = (mix(-2.6, 2.6, (ph + i / 18) % 1), (k - n / 2) * 0.32, -0.49)
        spread = ease(i, 92, 118)
        for b, y in slices:
            b.location.y = y * (1 + 0.55 * spread)
        for g, x, y, ph in dust:
            u = (i / 24 + ph) % 1
            g.location = (x, y, -0.55 - 1.7 * u * u)
            g.hide_render = not 0.05 < cut < 0.98
        for k, g in enumerate(heap):
            g.hide_render = k >= cut * len(heap)
        s.orbit(ease(i, 0, 110), ((0, 0, -0.2), 16, -40, 22), ((0, 0, -0.35), 14, -24, 16), 50)

    return pose


@clip("coating", 120)
def plate(s):
    """One segment gets nickel, copper and nickel, each layer left short so all three show."""
    root = empty("seg", rot=(0, math.radians(-90), 0))
    segment(4.0, 4.55, -1.5, 1.5, 0.42, s.magnet, root)
    skins = []
    for k, (mat, reach) in enumerate(((s.nickel, 0.24), (s.copper, 0.02), (s.nickel, -0.2))):
        t = 0.05 * (k + 1)
        e = empty("skin", root)
        lathe(tube(4.0 - t, 4.55 + t, -1.5 - t, 1.5 + t, 0.05), mat, e, 24, (-0.42 - t / 4, reach))
        skins.append(e)
    s.mark("ni", (4.62, 4.6 * math.sin(0.09), 1.0), root)
    s.mark("cu", (4.66, 4.6 * math.sin(-0.08), 1.0), root)
    s.mark("ni2", (4.7, 4.6 * math.sin(-0.32), 1.0), root)
    s.mark("bare", (4.55 * math.cos(0.38), 4.55 * math.sin(0.38), 1.0), root)
    s.light((0, 0, 4.2), 7.5, (14, 20, 20, 7))

    def pose(i):
        for k, e in enumerate(skins):
            u = ease(i, 12 + 28 * k, 38 + 28 * k)
            e.rotation_euler.z = -1.1 * (1 - u)
            show(e, u > 0.02)
        s.orbit(ease(i, 0, 110), ((0, 0, 4.2), 11, -38, 34), ((0, 0, 4.2), 9.6, -16, 30), 52)

    return pose


@clip("magnetising", 120, 36)
def pulse(s):
    lie = empty("lie", rot=(0, math.pi / 2, 0))
    hot = material("coil", COPPER, 1.0, 0.3, None, 0, (0.35, 0.95, 0.9), 0)
    coil(1.9, 0.42, 9, 0.17, hot, lie, -1.9)
    for x in (-2.35, 2.35):
        lathe(tube(1.3, 2.35, x - 0.12, x + 0.12), s.black, lie, 96)
    part = empty("part", rot=(0, math.radians(-90), 0))
    segment(3.2, 3.75, -0.95, 0.95, 0.3, s.nickel, empty("d", part, (-3.45, 0, 0)))
    lines = []
    for k in range(8):
        plane = TAU * k / 8 + 0.2
        for j, (a, b) in enumerate(((3.3, 1.5), (4.4, 2.5), (5.8, 3.6))):
            pts = [(a * math.cos(t), 0.35 + j * 0.25 + b * (1 + math.sin(t)) / 1.35) for t in [TAU * q / 40 for q in range(40)]]
            lines.append(pipe([(x, r * math.cos(plane), r * math.sin(plane)) for x, r in pts], 0.018, s.cyan, None, True, False))
    s.mark("coil", (0.4, -1.9, 0.6))
    own = []
    for k in range(6):
        plane = TAU * k / 6
        for a, b in ((1.25, 0.55), (1.7, 1.0)):
            pts = [(a * math.cos(t), 0.12 + b * (1 + math.sin(t)) / 1.3) for t in [TAU * q / 40 for q in range(40)]]
            own.append(pipe([(x, r * math.cos(plane), r * math.sin(plane)) for x, r in pts], 0.02, s.cyan, part, True, False))
    s.mark("part", (0.5, -0.3, 0.3), part)
    s.light(O, 9, (13, 18, 18, 6))

    def pose(i):
        part.location.x = mix(-6.5, 0, ease(i, 2, 34)) + 5.4 * ease(i, 60, 83)
        flash = math.exp(-(((i - 46) / 4) ** 2)) if i < 46 else math.exp(-(i - 46) / 6)
        glow(hot, 1.6 * flash if i < 84 else 0)
        level = ease(i, 42, 48) * (0.7 + 0.1 * math.cos(TAU * (i - 84) / 36)) + 2.5 * flash
        glow(s.cyan, level)
        for ln in lines:
            ln.hide_render = not 42 <= i < 60
        for ln in own:
            ln.hide_render = i < 60
        s.orbit(ease(i, 0, 78), (O, 18, -38, 20), ((1.9, 0, 0), 17.5, -20, 16), 50)

    return pose


@clip("inspection", 96, 48)
def inspect(s):
    box((13, 1.9, 0.3), (0, 0, -0.75), s.frame, None, 0.05)
    for y in (-0.95, 0.95):
        box((13, 0.08, 0.5), (0, y, -0.65), s.satin, None, 0.02)
    items = []
    for k in range(9):
        e = empty("m")
        segment(3.2, 3.6, -0.55, 0.55, 0.2, s.nickel, empty("d", e, (0, 0, -3.55), (0, -math.pi / 2, 0)))
        items.append(e)
    gantry = empty("gantry")
    for y in (-1.3, 1.3):
        box((0.5, 0.3, 3.0), (-1.6, y, 0.4), s.black, gantry, 0.06)
    box((0.7, 3.0, 0.6), (-1.6, 0, 2.0), s.black, gantry, 0.08)
    sheet = box((0.02, 1.5, 2.2), (-1.6, 0, 0.65), s.beam, None, 0)
    glow(s.beam, 1.2)
    sheet.scale = (1, 1, 1)
    for y in (-1.05, 1.05):
        lathe(tube(0.85, 1.1, -0.12, 0.12, 0.05), s.wire, None, 64, at=(1.8, y * 1.25, 0.1), rot=(math.pi / 2, 0, 0))
        lathe(tube(1.1, 1.18, -0.18, 0.18, 0.02), s.black, None, 64, at=(1.8, y * 1.25, 0.1), rot=(math.pi / 2, 0, 0))
    s.mark("laser", (-1.6, -0.75, 1.3))
    s.mark("flux", (1.8, -1.4, 1.1))
    s.light(O, 9, (13, 19, 19, 7))

    def pose(i):
        for k, e in enumerate(items):
            e.location = ((k - 4) * 1.7 + 1.7 * i / 48 - 0.85, 0, -0.38)
        s.orbit(ease(i, 0, 60), ((0, 0, 0), 16, -42, 26), ((0.1, 0, 0.2), 13.5, -26, 22), 50)

    return pose


@clip("scrap-recycling", 96, 48)
def recycle(s):
    arc = OPEN
    lathe(pot(2.2, 2.6, 0.1), s.satin, at=(1.9, 0, -2.9), arc=arc, cut=s.cutface)
    lathe([(0, 0.1), (2.08, 0.1), (2.08, 1.5), (0, 1.5)], s.liquid, at=(1.9, 0, -2.9), arc=arc)
    belt = empty("belt", at=(-2.6, 0, 0.4), rot=(0, math.radians(-14), 0))
    box((6, 1.7, 0.16), (0, 0, 0), s.rubber, belt, 0.06)
    for y in (-0.92, 0.92):
        box((6.1, 0.1, 0.42), (0, y, 0), s.satin, belt, 0.03)
    for x in (-1.6, 1.6):
        box((0.25, 1.5, 3.2), (x, 0, -1.7), s.frame, belt, 0.04)
    for x in (-2.9, 2.9):
        lathe(tube(0, 0.24, -0.95, 0.95), s.dark, belt, 48, at=(x, 0, -0.15), rot=(math.pi / 2, 0, 0))
    rng = random.Random(4)
    kinds = [rock(0.2, m, k, sub=1) for k, m in enumerate((s.magnet, s.nickel, s.magnet))]
    kinds.append(segment(1.0, 1.2, -0.3, 0.3, 0.25, s.nickel))
    ride = [(copy(kinds[k % 4]), rng.random(), rng.uniform(-0.65, 0.65), rng.uniform(0, 6), rng.uniform(0.7, 1.2)) for k in range(90)]
    for k in kinds:
        k.hide_render = True
    s.mark("scrap", (-3.4, -0.6, 0.5))
    s.mark("bath", (2.6, -1.8, -1.9))
    s.light(O, 10, (13, 18, 18, 7))
    end = Vector((-2.6 + 2.95 * math.cos(math.radians(14)), 0, 0.4 + 2.95 * math.sin(math.radians(14))))

    def pose(i):
        for g, ph, y, spin, size in ride:
            u = (i / 48 + ph) % 1
            if u < 0.7:
                q = belt.location + Vector((mix(-3, 2.95, u / 0.7) * math.cos(math.radians(14)), 0, mix(-3, 2.95, u / 0.7) * math.sin(math.radians(14)) + 0.2))
                g.rotation_euler = (spin, 0, spin)
            else:
                v = (u - 0.7) / 0.3
                q = end + Vector((0.95 * v + 0.2, 0, 0.2 - 2.75 * v * v))
                g.rotation_euler = (spin + 3 * v, 3 * v, spin)
            g.location = (q.x, y, q.z)
            g.scale = [size * (min(1, 12 * u) if u < 0.5 else 1)] * 3
        s.orbit(ease(i, 0, 60), ((-0.4, 0, -0.5), 18, 26, 22), ((-0.2, 0, -0.7), 15, 6, 14), 50)

    return pose
