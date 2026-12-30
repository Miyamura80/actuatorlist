"""Oxide to metal to alloy flake."""

import math
import random

from meshes import TAU, ball, box, cells, copy, disc, empty, lathe, pipe, pot, prism, rock, rod, tube
from studio import EMBER, Level, clip, ease, glow, material, mix

O = (0, 0, 0)
OPEN = (math.radians(-35), math.radians(215))


@clip("electrolysis", 96, 48)
def cell(s):
    lathe(pot(3, 3.6, 0.45, 0.4), s.graphite, arc=OPEN, cut=s.cutface, at=(0, 0, -2.2))
    salt = material("salt", (0.12, 0.03, 0.01), 0, 0.25, ("rock", 1.2, 0.8), 0.5, EMBER, 0.55)
    lathe([(0.9, -1.8), (2.54, -1.8), (2.54, 0.9), (0, 0.9), (0, -0.9), (0.9, -0.9)], salt, arc=OPEN)
    for a in (20, 90, 160):
        lathe(tube(1.55, 2.1, -0.7, 2.6, 0.05), s.graphite, seg=24, arc=(math.radians(a - 24), math.radians(a + 24)))
    rod((0, 0, -0.35), (0, 0, 3.2), 0.24, s.steel)
    disc(0.42, 3.0, 3.35, s.copper)
    lathe(pot(0.95, 0.95, 0.1), s.dark, at=(0, -0.0, -1.79), arc=OPEN, cut=s.cutface)
    pool = material("liquid NdPr", (0.5, 0.32, 0.26), 1.0, 0.14, None, 0, EMBER, 0.12)
    lathe([(0, 0), (0.84, 0), (0.84, 0.5), (0, 0.5)], pool, at=(0, 0, -1.68), arc=OPEN)
    rng = random.Random(1)
    seed, gas = ball(0.13, pool), ball(0.06, s.nickel)
    drops = [(copy(seed), k / 5) for k in range(5)]
    fizz = [(copy(gas), rng.uniform(-1, 1), rng.random()) for _ in range(46)]
    seed.hide_render = gas.hide_render = True
    s.mark("anode", (1.75, -0.3, 1.5))
    s.mark("cathode", (0.1, -0.2, 1.4))
    s.mark("pool", (0.4, -0.7, -1.3))
    s.mark("salt", (1.6, -1.0, 0.4))
    s.light(O, 9, (10, 17, 17, 5))

    def pose(i):
        glow(salt, 0.55 + 0.05 * math.sin(TAU * i / 48))
        for d, ph in drops:
            u = (i / 48 + ph) % 1
            d.location = (0.0, -0.32, -0.35 - 0.95 * u * u)
            d.scale = [min(1, 5 * u)] * 3
        for f, x, ph in fizz:
            u = (i / 48 + ph) % 1
            side = 1 if x > 0 else -1
            f.location = (side * 1.42 + 0.12 * x, -0.72 - 0.2 * abs(x), mix(-0.6, 0.88, u))
        s.orbit(ease(i, 0, 60), ((0, 0, 0.4), 17, -30, 26), ((0, 0, 0.15), 12.5, 3, 15), 52)

    return pose


@clip("calciothermic-reduction", 108)
def reduction(s):
    lathe(pot(1.9, 3.4, 0.14), s.dark, arc=OPEN, cut=s.cutface, at=(0, 0, -1.7))
    for k in range(7):
        a0, a1 = math.radians(-20), math.radians(200)
        pipe([(2.45 * math.cos(mix(a0, a1, j / 30)), 2.45 * math.sin(mix(a0, a1, j / 30)), -1.8 + 0.55 * k) for j in range(31)], 0.14, s.copper, smooth=False)
    slag = material("slag", (0.25, 0.23, 0.21), 0, 0.5, None, 0, EMBER, 0)
    metal = material("dysprosium", (0.6, 0.59, 0.55), 1.0, 0.25, None, 0, EMBER, 0)
    top = lathe([(0, 0), (1.74, 0), (1.74, 1), (0, 1)], slag, arc=OPEN)
    low = lathe([(0, 0), (1.74, 0), (1.74, 1), (0, 1)], metal, arc=OPEN)
    rng, lumps = random.Random(4), []
    kinds = [rock(0.24, m, k) for k, m in enumerate((s.white, s.satin, s.white))]
    for k in range(150):
        r, a = 1.5 * math.sqrt(rng.random()), rng.uniform(math.pi, TAU)
        c = copy(kinds[k % 3], None, (r * math.cos(a), 0.35 * r * math.sin(a), rng.uniform(-1.35, 0.6)))
        c.rotation_euler = (rng.random() * 6, rng.random() * 6, 0)
        lumps.append((c, c.location.z))
    for k in kinds:
        k.hide_render = True
    s.mark("slag", (0.9, -0.6, -0.1))
    s.mark("metal", (0.7, -0.6, -1.25))
    s.mark("coil", (-2.45, -0.1, 0.4))
    s.light(O, 8.5, (12, 18, 18, 6))

    def pose(i):
        melt, cool = ease(i, 18, 58), ease(i, 78, 107)
        for c, z in lumps:
            c.scale = [max(0.001, 1 - melt)] * 3
            c.location.z = mix(z, -1.2, melt)
            c.hide_render = melt > 0.98
        heat = 1.3 * ease(i, 8, 50) * (1 - 0.94 * cool)
        glow(slag, heat)
        glow(metal, heat * 0.8)
        level = max(0.002, melt)
        low.location.z, low.scale.z = -1.56, 0.62 * level
        top.location.z, top.scale.z = -1.56 + 0.62 * level, 1.25 * level
        s.orbit(ease(i, 0, 100), ((0, 0, 0), 14.5, -26, 24), ((0, 0, -0.1), 11, 6, 13), 52)

    return pose


@clip("strip-casting", 108, 48)
def wheel(s):
    drum = empty("drum", rot=(math.pi / 2, 0, 0))
    lathe(tube(1.5, 2.5, -1.3, 1.3, 0.06), s.copper, drum, 160)
    lathe(tube(0.3, 1.5, -0.12, 0.12), s.satin, drum)
    for k in range(6):
        a = TAU * k / 6
        disc(0.27, -0.14, 0.14, s.black, drum, 0.02, 32, (0.92 * math.cos(a), 0.92 * math.sin(a), 0))
    lathe(tube(0, 0.32, -2, 2), s.steel, drum)
    # Tundish above the wheel with a tongue of melt.
    pan = empty("pan", at=(-1.75, 0, 2.75), rot=(0, math.radians(10), 0))
    box((2.4, 2.7, 0.18), (-0.7, 0, -0.1), s.frame, pan, 0.03)
    for y in (-1.3, 1.3):
        box((2.4, 0.16, 0.9), (-0.7, y, 0.35), s.frame, pan, 0.03)
    box((0.16, 2.7, 0.9), (-1.85, 0, 0.35), s.frame, pan, 0.03)
    box((2.3, 2.44, 0.34), (-0.68, 0, 0.14), s.molten, pan, 0.05)
    lip = box((0.9, 2.2, 0.12), (0, 0, 0), s.molten, None, 0.05)
    lip.location, lip.rotation_euler = (-0.98, 0, 2.5), (0, math.radians(20), 0)
    skin = Level(s.satin, s.hot, "Z", 0.9)
    skin.set(1.9)
    lathe(tube(2.5, 2.535, -1.05, 1.05, 0.005), skin.mat, None, 60, (math.radians(-28), math.radians(108)), rot=(math.pi / 2, 0, 0))
    rng, flakes = random.Random(6), []
    seeds = []
    for k, (_, poly) in enumerate(cells(1.6, 1.2, 4, 3, 5, 0)):
        c = [sum(p[j] for p in poly) / len(poly) for j in (0, 1)]
        seeds.append(prism([(p[0], p[1]) for p in poly], -0.02, 0.02, s.satin, None, c, 0))
    for k in range(70):
        f = copy(seeds[k % len(seeds)])
        flakes.append((f, rng.random(), rng.uniform(-0.95, 0.95), rng.uniform(1.4, 2.6), [rng.uniform(-1, 1) for _ in range(3)]))
    for k in range(150):
        f = copy(seeds[k % len(seeds)], None, (3.9 + rng.gauss(0, 0.75), rng.uniform(-1.2, 1.2), -3.05 + rng.uniform(0, 0.35)))
        f.rotation_euler = [rng.uniform(-0.5, 0.5), rng.uniform(-0.5, 0.5), rng.uniform(0, 6)]
    for f in seeds:
        f.hide_render = True
    box((4.2, 3, 0.12), (3.9, 0, -3.2), s.frame, None, 0.03)
    s.mark("wheel", (0.4, -1.3, -1.9))
    s.mark("melt", (-1.2, -1.2, 2.6))
    s.mark("flakes", (3.6, -0.6, -2.7))
    s.light((0.4, 0, 0), 10, (12, 18, 18, 7))

    def pose(i):
        drum.rotation_euler.y = TAU / 6 * 2 * i / 48
        glow(s.molten, 3 + 0.2 * math.sin(TAU * i / 24))
        a = math.radians(-28)
        for f, ph, y, v, spin in flakes:
            u = (i / 48 * 2 + ph) % 1
            f.location = (2.5 * math.cos(a) + 0.2 + v * 0.75 * u, y, 2.5 * math.sin(a) - 0.25 * u - 1.35 * u * u)
            f.rotation_euler = [TAU * round(x * 2) * u + x for x in spin]
        s.orbit(ease(i, 0, 60), ((0.2, 0, 0.6), 19, -34, 14), ((0.4, 0, 0.5), 18.5, -24, 24), 50)

    return pose
