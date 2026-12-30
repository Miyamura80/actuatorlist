"""Mining and separation: from a hillside to rare earth oxide."""

import math
import random

from meshes import TAU, ball, box, copy, disc, empty, lathe, pipe, pot, rock, rod, tooth_ring, tube
from studio import clip, ease, material, mix

O = (0, 0, 0)


@clip("open-pit-mining", 132, 60)
def pit(s):
    steps, prof = 7, [(0, -4.4)]
    for k in range(steps):
        r, z = 1.5 + k * 0.95, -4.2 + k * 0.6
        prof += [(r, z), (r + 0.3, z + 0.56)]
    prof += [(9.6, -0.04), (9.6, -5), (0, -5)]
    lathe(prof, s.stone, seg=180)
    truck = empty("truck")
    box((0.62, 0.34, 0.1), (0, 0, 0.17), s.dark, truck, 0.02)
    box((0.42, 0.38, 0.2), (-0.1, 0, 0.32), s.frame, truck, 0.04)
    box((0.15, 0.3, 0.2), (0.24, 0, 0.3), s.black, truck, 0.03)
    for k in range(5):
        rock(0.11, s.enamel if k == 2 else s.stone, k, truck).location = (-0.24 + 0.075 * k, 0.06 * (-1) ** k, 0.45)
    for x in (-0.2, 0.2):
        for y in (-0.18, 0.18):
            disc(0.11, -0.04, 0.04, s.rubber, truck, 0.015, 24, (x, y, 0.11), (math.pi / 2, 0, 0))
    fleet, n = [], 5
    for bench, way in ((2, 1), (4, -1), (6, 1)):
        for k in range(n):
            t = empty("run")
            for part in truck.children:
                c = copy(part, t, part.location)
                c.rotation_euler = part.rotation_euler
            fleet.append((t, 1.5 + bench * 0.95 + 0.62, -4.2 + bench * 0.6 + 0.57, TAU * (k + bench * 0.17) / n, way))
    for part in truck.children:
        part.hide_render = True
    s.light(O, 13, (16, 17, 18, 4))
    s.mark("bench", (4.5, -3.6, -1.5))
    s.mark("truck", (0, 0, 0.4), fleet[7][0])

    def pose(i):
        for t, r, z, a0, way in fleet:
            a = a0 + way * TAU / n * i / 60
            t.location = (r * math.cos(a), r * math.sin(a), z)
            t.rotation_euler.z = a + (math.pi / 2 if way > 0 else -math.pi / 2)
        s.orbit(ease(i, 0, 72), ((0, 0, -1.8), 30, -30, 44), ((0, 0, -2.0), 25, 6, 38), 50)

    return pose


@clip("ionic-clay-leaching", 108, 48)
def clay(s):
    for z0, z1, mat in ((-2.6, -1.7, s.stone), (-1.7, 0.9, s.clay), (0.9, 1.2, s.murk)):
        box((8, 3, z1 - z0), (0, 0, (z0 + z1) / 2), mat, None, 0.05)
    for x in (-3, -1, 1, 3):
        rod((x, -0.9, 0.2), (x, -0.9, 2.1), 0.09, s.steel)
        disc(0.16, 2.05, 2.2, s.dark, at=(x, -0.9, 0))
    pipe([(-4.4, -0.9, 2.12), (3.1, -0.9, 2.12)], 0.1, s.steel, smooth=False)
    pipe([(-4.1, -1.62, -1.5), (4.3, -1.62, -1.75), (4.9, -1.62, -2.0)], 0.13, s.steel)
    lathe(pot(0.75, 1.1, 0.06), s.frame, at=(5.4, -1.62, -3.4), arc=(math.radians(-60), math.radians(240)))
    disc(0.69, 0, 0.6, s.liquid, at=(5.4, -1.62, -3.3))
    rng, drops = random.Random(3), []
    seed = ball(0.07, s.cyan)
    for k in range(110):
        x = rng.choice((-3, -1, 1, 3)) + rng.gauss(0, 0.42)
        drops.append((copy(seed), x, rng.random(), rng.uniform(-0.25, 0.25)))
    seed.hide_render = True
    s.mark("well", (-1, -0.9, 2.1))
    s.mark("clay", (-3.2, -1.5, -0.4))
    s.mark("pail", (5.4, -2.2, -2.8))
    s.light(O, 10, (15, 16, 16, 8))

    def pose(i):
        for d, x, ph, sway in drops:
            u = (i / 48 + ph) % 1
            if u < 0.72:
                v = u / 0.72
                d.location = (x + sway * math.sin(v * 5), -1.52, mix(0.75, -1.45, v))
            else:
                v = (u - 0.72) / 0.28
                d.location = (mix(x, 4.9, v), -1.78, mix(-1.45, -1.8, v))
            d.scale = [math.sin(math.pi * min(u, 1 - u) * 8 if min(u, 1 - u) < 0.0625 else math.pi / 2)] * 3
        s.orbit(ease(i, 0, 60), ((0.3, 0, -0.4), 19, -34, 24), ((1.0, 0, -0.5), 17, -10, 13), 50)

    return pose


@clip("beneficiation", 96, 48)
def froth(s):
    arc = (math.radians(-35), math.radians(215))
    lathe(pot(2.5, 4.2, 0.1), s.satin, arc=arc, cut=s.cutface, at=(0, 0, -2))
    lathe([(2.5, 1.6), (3.1, 1.75), (3.1, 2.05), (3.04, 2.05), (3.04, 1.82), (2.5, 1.68)], s.satin, arc=arc)
    lathe([(0, -1.9), (2.38, -1.9), (2.38, 1.7), (0, 1.7)], s.murk, arc=arc)
    shaft = empty("shaft")
    rod((0, 0, -1.4), (0, 0, 4), 0.11, s.steel, shaft)
    disc(0.75, -1.5, -1.38, s.steel, shaft)
    for k in range(6):
        b = box((0.55, 0.07, 0.42), (0.5 * math.cos(TAU * k / 6), 0.5 * math.sin(TAU * k / 6), -1.25), s.steel, shaft, 0.02)
        b.rotation_euler.z = TAU * k / 6
    box((1.1, 1.1, 1), (0, 0, 4.3), s.black, None, 0.12)
    rng = random.Random(5)
    air = material("bubble", (0.45, 0.48, 0.5), 0.6, 0.12, None, 1.0)
    seed, grain = ball(0.13, air), rock(0.05, s.cyan, 1, sub=1)
    bubbles = []
    for k in range(120):
        e = empty("b")
        copy(seed, e)
        for j in range(3):
            a = rng.uniform(0, TAU)
            copy(grain, e, (0.13 * math.cos(a), -0.06, 0.13 * math.sin(a)))
        a = rng.uniform(math.pi * 1.24, math.pi * 1.76)
        r = rng.uniform(0.2, 1.0) * 2.1
        bubbles.append((e, r * math.cos(a) * 1.15, r * math.sin(a) * 0.35 - 0.12, rng.random(), rng.uniform(0.7, 1.3), rng.uniform(0, TAU)))
    for k in range(260):
        r, a = 2.3 * math.sqrt(rng.random()), rng.uniform(0, TAU)
        f = copy(seed, None, (r * math.cos(a), r * math.sin(a), 1.75 + rng.uniform(-0.05, 0.14)))
        f.scale = [rng.uniform(0.9, 1.8)] * 3
        if k % 2:
            copy(grain, f, (0.03, -0.1, 0.09))
    seed.hide_render = grain.hide_render = True
    s.mark("froth", (1.2, -1.4, 1.95))
    s.mark("bubble", (-0.45, -0.8, 0.2))
    s.mark("rotor", (0.6, -0.3, -1.3))
    s.light(O, 9, (13, 17, 17, 7))

    def pose(i):
        shaft.rotation_euler.z = TAU * i / 48
        for e, x, y, ph, size, w in bubbles:
            u = (i / 48 + ph) % 1
            e.location = (x * (0.35 + 0.65 * min(1, u * 2.2)) + 0.07 * math.sin(TAU * u + w), y, mix(-1.2, 1.68, u))
            e.scale = [size * (0.6 + 0.4 * u)] * 3
        s.orbit(ease(i, 0, 60), ((0, 0, 0.8), 18, 24, 20), ((0, 0, 0.25), 12.5, 4, 11), 52)

    return pose


@clip("cracking", 96, 48)
def kiln(s):
    tilt = empty("tilt", rot=(0, math.radians(5), 0))
    drum = empty("drum", tilt)
    lie = empty("lie", drum, rot=(0, math.pi / 2, 0))
    lathe(tube(0.98, 1.15, -5, 3.6, 0.03), s.satin, lie)
    lathe(tube(0.9, 0.98, -5, 3.58, 0.02), s.hot, lie)
    for z in (-3.6, 1.6):
        lathe(tube(1.15, 1.4, z - 0.2, z + 0.2), s.dark, lie)
    for z in (-1.4,):
        tooth_ring(48, 1.42, 1.54, 1.15, z - 0.14, z + 0.14, s.steel, lie)
    for z in (-4.6, -2.6, 0.2, 2.8):
        for k in range(8):
            disc(0.05, 0, 0.06, s.dark, lie, 0.01, 12, (1.15 * math.cos(TAU * k / 8), 1.15 * math.sin(TAU * k / 8), z), (0, math.pi / 2, TAU * k / 8))
    for x in (-3.6, 1.6):
        for y in (-0.85, 0.85):
            disc(0.4, -0.25, 0.25, s.steel, tilt, at=(x, y, -1.5), rot=(0, math.pi / 2, 0))
        box((0.9, 2.8, 0.5), (x, 0, -2.0), s.frame, tilt, 0.05)
    lathe(pot(1.6, 1.9, 0.09), s.satin, at=(4.6, 0, -3.9), arc=(math.radians(-45), math.radians(225)), cut=s.cutface)
    lathe([(0, 0.1), (1.5, 0.1), (1.5, 1.3), (0, 1.3)], s.liquid, at=(4.6, 0, -3.9), arc=(math.radians(-45), math.radians(225)))
    rng, seed = random.Random(2), rock(0.11, s.hot, 4, sub=1)
    grit = [(copy(seed), rng.random(), rng.uniform(-0.4, 0.4), rng.uniform(0.6, 1.3)) for _ in range(90)]
    seed.hide_render = True
    s.mark("kiln", (-1.8, -1.15, 0.5))
    s.mark("bath", (4.6, -1.2, -2.7))
    s.light((0, 0, -1), 11, (13, 17, 17, 6))

    def pose(i):
        drum.rotation_euler.x = TAU / 8 * i / 48
        for g, ph, y, size in grit:
            u = (2 * i / 48 + ph) % 1
            g.location = (3.5 + 0.9 * u, y, -1.1 - 1.55 * u * u)
            g.scale = [size] * 3
        s.orbit(ease(i, 0, 60), ((-0.6, 0, -0.8), 21, 40, 18), ((0.4, 0, -1.0), 17, 16, 12), 50)

    return pose


def cascade(s, n, parent, wide=0.42):
    """n mixer-settler cells in a line along x, each with a mixer and two liquid layers."""
    spins = []
    a = box((wide * 0.94, 1.5, 0.06), (0, 0, -0.5), s.frame, parent, 0.01)
    side = box((wide * 0.94, 0.04, 0.9), (0, -0.75, -0.08), s.glass, parent, 0)
    back = box((wide * 0.94, 0.05, 1.0), (0, 0.75, -0.02), s.satin, parent, 0.01)
    wall = box((0.035, 1.5, 1.0), (wide / 2, 0, -0.02), s.satin, parent, 0.01)
    low = box((wide * 0.92, 1.42, 0.45), (0, 0, -0.24), s.murk, parent, 0)
    top = box((wide * 0.92, 1.42, 0.3), (0, 0, 0.14), s.liquid, parent, 0)
    motor = box((0.2, 0.24, 0.3), (0, 0.42, 1.0), s.black, parent, 0.03)
    for k in range(n):
        x = (k - (n - 1) / 2) * wide
        for part in (a, side, back, wall, low, top, motor):
            c = part if k == 0 else copy(part, parent, part.location)
            c.location.x = part.location.x if k == 0 else x + (wide / 2 if part is wall else 0)
        mixer = empty("mixer", parent, (x, 0.42, 0))
        rod((0, 0, 0.1), (0, 0, 0.9), 0.025, s.steel, mixer, 12)
        for q in (0, 1):
            box((0.26, 0.05, 0.07), (0, 0, 0.33), s.steel, mixer, 0.01).rotation_euler.z = q * math.pi / 2
        spins.append(mixer)
    for part in (a, side, back, low, top, motor):
        part.location.x = -(n - 1) / 2 * wide
    wall.location.x = -(n - 1) / 2 * wide + wide / 2
    return spins


def run_spins(spins, i, loop=48):
    for k, m in enumerate(spins):
        m.rotation_euler.z = TAU * i / loop + k * 0.7


@clip("solvent-extraction", 120, 48)
def settlers(s):
    """62 stages, drawn as 62 cells in two rows of 31."""
    rows = [empty("row", at=(0, -1.5, 0)), empty("row", at=(0, 1.5, 0.25))]
    spins = [m for r in rows for m in cascade(s, 31, r)]
    s.light(O, 12, (14, 19, 19, 6))
    s.mark("organic", (-1.0, -2.26, 0.14))
    s.mark("water", (0.9, -2.26, -0.26))
    s.mark("row", (0, 1.5, 1.4))
    orbs = [ball(0.075, m) for m in (s.cyan, s.steel)]
    dots = [(copy(orbs[k % 2]), k % 2, k / 24, r) for r in (0, 1) for k in range(24)]
    for o in orbs:
        o.hide_render = True

    def pose(i):
        run_spins(spins, i)
        for d, kind, ph, r in dots:
            u = (ph + (1 if kind else -1) * i / 48 / 12) % 1
            y, z = (-2.3, 0.0) if r == 0 else (0.7, 0.25)
            d.location = (mix(-6.4, 6.4, u), y, z + (-0.24 if kind else 0.14))
        s.orbit(ease(i, 0, 72), ((0, 0, 0), 11, -52, 22), ((0, 0, 0.1), 19, -18, 30), 42)

    return pose


@clip("heavy-separation", 96, 48)
def heavy(s):
    """37 stages for terbium behind 39 for dysprosium."""
    spins = cascade(s, 39, empty("dy", at=(-1.2, -1.4, 0)), 0.3) + cascade(s, 37, empty("tb", at=(-1.5, 1.4, 0.3)), 0.3)
    brown = material("terbium oxide", (0.09, 0.035, 0.016), 0, 0.85, ("noise", 40, 0.4))
    for y, z, mat, name in ((-1.4, -0.5, s.white, "dy"), (1.4, -0.2, brown, "tb")):
        disc(0.85, 0, 0.08, s.dark, at=(6.1, y, z))
        lathe([(0, 0.08), (0.72, 0.08), (0.5, 0.3), (0.2, 0.62), (0, 0.7)], mat, at=(6.1, y, z), seg=48)
        s.mark(name, (6.1, y - 0.3, z + 0.5))
    s.light(O, 12, (14, 19, 19, 6))

    def pose(i):
        run_spins(spins, i)
        s.orbit(ease(i, 0, 60), ((0, 0, 0), 20, 36, 26), ((0.6, 0, 0), 17.5, 16, 28), 42)

    return pose


@clip("precipitation", 108, 48)
def precipitate(s):
    arc = (math.radians(-40), math.radians(220))
    e = empty("tank", at=(-3.3, 0, -1.6))
    lathe(pot(1.8, 3.4, 0.08), s.satin, e, arc=arc, cut=s.cutface)
    lathe([(0, 0.1), (1.7, 0.1), (1.7, 2.8), (0, 2.8)], s.liquid, e, arc=arc)
    lathe([(0, 0.1), (1.72, 0.1), (1.72, 0.5), (1.0, 0.75), (0, 0.85)], s.white, e, arc=(math.radians(-41), math.radians(221)))
    pipe([(-3.3, 1.8, 3.6), (-3.3, 0.4, 3.5), (-3.3, 0, 2.6)], 0.1, s.steel)
    rng, seed = random.Random(8), rock(0.07, s.white, 3, sub=1)
    flakes = [(copy(seed), rng.uniform(-1.4, 1.4), rng.random(), rng.uniform(0, 6)) for _ in range(130)]
    # A tunnel kiln with trays riding through it.
    k = empty("kiln", at=(2.6, 0, -0.6))
    box((4.2, 2.4, 0.3), (0, 0, -0.65), s.frame, k, 0.05)
    box((4.2, 0.35, 1.7), (0, 1.0, 0.35), s.frame, k, 0.05)
    box((4.2, 2.4, 0.3), (0, 0, 1.3), s.frame, k, 0.05)
    for x in range(-4, 5):
        rod((x * 0.45, 0.78, 0.0), (x * 0.45, 0.78, 1.0), 0.04, s.molten, k, 12)
    trays, dish = [], empty("dish")
    box((0.95, 0.95, 0.08), (0, 0, 0), s.dark, dish, 0.02)
    lathe([(0, 0.04), (0.42, 0.04), (0.3, 0.16), (0, 0.3)], s.white, dish, 32)
    for j in range(7):
        t = empty("tray", k)
        for part in dish.children:
            copy(part, t, part.location)
        trays.append(t)
    for part in dish.children:
        part.hide_render = True
    box((8.0, 0.9, 0.1), (0.4, -0.1, -0.42), s.dark, k, 0.02)
    seed.hide_render = True
    s.mark("flakes", (-3.0, -1.2, -0.2))
    s.mark("oxide", (0.1, -0.4, -0.1), k)
    s.mark("kiln", (1.0, -1.2, 1.3), k)
    s.light(O, 10, (13, 17, 18, 7))

    def pose(i):
        for f, x, ph, w in flakes:
            u = (i / 48 + ph) % 1
            f.location = (-3.3 + x + 0.12 * math.sin(TAU * u + w), -0.75 - 0.35 * math.cos(x), mix(1.1, -0.9, u))
            f.scale = [min(1, 4 * u) * min(1, 8 * (1 - u))] * 3
        for j, t in enumerate(trays):
            t.location = (mix(-3.4, 4.2, (j + i / 48) / 7), -0.1, -0.32)
        s.orbit(ease(i, 0, 60), ((-2, 0, 0), 15, -26, 16), ((0.1, 0, 0), 16.5, 6, 14), 48)

    return pose
