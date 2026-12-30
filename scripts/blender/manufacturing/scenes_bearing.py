"""The crossed-roller bearing."""

import math
import random

from mathutils import Vector

from meshes import TAU, ball, box, copy, disc, empty, lathe, pipe, pot, rock, rod, tube
from scenes_gear import abrasive_wheel, sparks
from studio import EMBER, clip, ease, glow, material, mix, show

O = (0, 0, 0)
OPEN = (math.radians(-35), math.radians(215))


@clip("bearing-steel-refining", 96, 48)
def degas(s):
    """RH degassing: steel climbs one leg into a vacuum chamber, sheds its gas and runs back."""
    lathe(pot(2.6, 3.2, 0.3), s.frame, at=(0, 0, -3.6), arc=OPEN, cut=s.cutface)
    steel = material("steel melt", (0.12, 0.03, 0.01), 0, 0.3, ("rock", 1.0, 0.6), 0.4, EMBER, 0.8)
    lathe([(0, -3.3), (2.28, -3.3), (2.28, -1.0), (0, -1.0)], steel, arc=OPEN)
    lathe([(1.7, 0.6), (1.7, 3.2), (1.1, 3.8), (0.45, 3.9), (0.45, 4.4), (0.25, 4.4), (0.25, 3.7), (1.0, 3.6), (1.5, 3.1), (1.5, 0.8), (0, 0.8), (0, 0.6)], s.satin, arc=OPEN, cut=s.cutface)
    lathe([(0, 0.82), (1.48, 0.82), (1.48, 1.35), (0, 1.35)], steel, arc=OPEN)
    for x in (-0.85, 0.85):
        lathe(tube(0.3, 0.5, -2.0, 0.7, 0.03), s.satin, None, 48, (0, math.pi), at=(x, 0, 0), cut=s.cutface)
        lathe([(0, -2.0), (0.29, -2.0), (0.29, 0.9), (0, 0.9)], steel, None, 32, at=(x, 0, 0))
    pipe([(0, 0, 4.4), (0, 0, 5.0), (0.8, 0, 5.4), (3, 0, 5.4)], 0.3, s.satin)
    gas = ball(0.09, s.cyan)
    rng = random.Random(1)
    flow = [(copy(gas), rng.random(), rng.gauss(0, 0.13), rng.uniform(0.6, 1.2)) for _ in range(54)]
    gas.hide_render = True
    s.mark("vacuum", (-1.0, -0.4, 2.8))
    s.mark("melt", (1.6, -1.2, -1.7))
    s.mark("gas", (-0.85, -0.3, -0.6))
    s.light((0, 0, 0.6), 10, (12, 18, 18, 7))

    def pose(i):
        for g, ph, off, size in flow:
            u = (i / 48 + ph) % 1
            if u < 0.55:
                g.location = (-0.85 + off, -0.34, mix(-2.0, 1.35, u / 0.55))
            else:
                v = (u - 0.55) / 0.45
                g.location = (mix(-0.85, 0, v) + off * (1 + 3 * v), -0.34, mix(1.35, 3.5, v))
            g.scale = [size * min(1, 8 * u, 5 * (1 - u))] * 3
        s.orbit(ease(i, 0, 60), ((0, 0, 0.6), 22, -28, 16), ((0, 0, 0.5), 18.5, 0, 12), 50)

    return pose


@clip("ring-forging", 132)
def roll(s):
    work = material("ring", (0.2, 0.1, 0.07), 0.3, 0.5, ("noise", 30, 0.15), 0, EMBER, 0.65)
    ring = lathe(tube(0.999, 1.0, -0.5, 0.5, 0), work, None, 128)
    drive = empty("drive", at=(4.4, 0, 0))
    lathe(tube(0, 1.7, -0.62, 0.62, 0.08), s.dark, drive, 96)
    for z in (-0.9, 0.62):
        lathe(tube(0, 1.95, z, z + 0.28, 0.05), s.satin, drive, 96)
    disc(0.4, -1.8, 1.8, s.steel, drive)
    for k in range(6):
        disc(0.16, 0.88, 0.93, s.black, drive, 0.01, 24, (1.2 * math.cos(TAU * k / 6), 1.2 * math.sin(TAU * k / 6), 0))
    pin = empty("mandrel")
    disc(0.42, -1.8, 1.8, s.steel, pin)
    guides = []
    for side in (-1, 1):
        g = empty("guide")
        disc(0.45, -0.7, 0.7, s.satin, g)
        disc(0.16, -1.2, 1.2, s.dark, g)
        guides.append((g, side))
    box((10, 6.4, 0.3), (0.8, 0, -1.6), s.frame, None, 0.06)
    # A dab of scale on the ring shows that it turns.
    marks = [rock(0.1, s.graphite, k, sub=1) for k in range(7)]
    spot = empty("spot")
    s.mark("ring", O, spot)
    s.mark("roll", (3.3, -1.0, 0.9))
    s.light((1, 0, 0), 10, (12, 18, 18, 7))
    verts = [(math.hypot(v.co.x, v.co.y) > 0.9995, math.atan2(v.co.y, v.co.x), v.co.z) for v in ring.data.vertices]

    def pose(i):
        grow = ease(i, 14, 112)
        ro = mix(1.75, 2.75, grow)
        ri = math.sqrt(ro * ro - (1.75**2 - 0.75**2))  # same metal, so the wall thins as it grows
        cx = 2.7 - ro
        for v, (outer, a, z) in zip(ring.data.vertices, verts):
            r = ro if outer else ri
            v.co = (r * math.cos(a), r * math.sin(a), z)
        ring.data.update()
        ring.location.x = cx
        a, r = math.radians(-105), (ro + ri) / 2
        spot.location = (cx + r * math.cos(a), r * math.sin(a), 0.5)
        turn = -TAU * i / 48
        drive.rotation_euler.z = TAU * 1.5 * i / 48
        pin.location.x = cx + ri - 0.42
        for g, side in guides:
            a = side * math.radians(128)
            g.location = (cx + (ro + 0.45) * math.cos(a), (ro + 0.45) * math.sin(a), 0)
        for k, m in enumerate(marks):
            a = turn + TAU * k / 7
            m.location = (cx + (ro + ri) / 2 * math.cos(a), (ro + ri) / 2 * math.sin(a), 0.5)
            m.scale = (1, 1, 0.3)
        glow(work, mix(0.7, 0.4, grow))
        s.orbit(ease(i, 0, 110), ((1, 0, 0), 19, -30, 38), ((0.9, 0, 0), 16, 8, 42), 50)

    return pose


@clip("ring-hardening", 108, 48)
def quench(s):
    box((4.6, 3.6, 0.35), (-3, 0, 1.7), s.frame, None, 0.06)
    box((4.6, 0.3, 2.6), (-3, 1.7, 0.4), s.frame, None, 0.04)
    for k in range(7):
        rod((-4.9 + 0.65 * k, 1.5, -0.5), (-4.9 + 0.65 * k, 1.5, 1.4), 0.07, s.molten)
    box((6.8, 2.8, 0.14), (-2.8, 0, -0.75), s.dark, None, 0.05)
    for k in range(10):
        lathe(tube(0, 0.2, -1.5, 1.5), s.satin, None, 32, at=(-5.9 + 0.68 * k, 0, -1.0), rot=(math.pi / 2, 0, 0))
    lathe(pot(2.4, 2.7, 0.1), s.satin, at=(3.2, 0, -3.8), arc=OPEN, cut=s.cutface)
    lathe([(0, 0.1), (2.28, 0.1), (2.28, 2.1), (0, 2.1)], s.oil, at=(3.2, 0, -3.8), arc=(math.radians(-34), math.radians(214)))
    hot = material("ring hot", (0.3, 0.14, 0.09), 0.5, 0.4, None, 0, EMBER, 0.9)
    warm = material("ring warm", (0.5, 0.45, 0.42), 0.9, 0.35, None, 0, EMBER, 0.12)
    rings = []
    for k in range(6):
        e = empty("ring")
        a = lathe(tube(0.66, 0.95, -0.2, 0.2, 0.04), hot, e, 64)
        b = lathe(tube(0.66, 0.95, -0.2, 0.2, 0.04), warm, e, 64)
        rings.append((e, a, b))
    lathe(tube(0.66, 0.95, -0.2, 0.2, 0.04), warm, None, 64, at=(3.3, -0.2, -3.37))
    rng, seed = random.Random(2), ball(0.08, s.nickel)
    fizz = [(copy(seed), rng.uniform(-1.6, 1.6), rng.random(), rng.uniform(0.5, 1.2)) for _ in range(50)]
    seed.hide_render = True
    s.mark("furnace", (-3, -1.8, 1.8))
    s.mark("oil", (4.2, -1.6, -2.5))
    s.light(O, 11, (12, 18, 18, 7))

    def pose(i):
        for k, (e, a, b) in enumerate(rings):
            u = (k + i / 48) % 6 / 6
            x = mix(-6.6, 3.4, u / 0.8)
            if u < 0.68:
                e.location, e.rotation_euler = (x, 0, -0.47), (0, 0, 0)
            else:
                v = (u - 0.68) / 0.32
                e.location = (mix(1.9, 3.3, min(1, v * 1.6)), -0.2 * v, -0.47 - 2.9 * v**1.5)
                e.rotation_euler = (0, 1.1 * math.sin(math.pi * min(1, v)), 0)
            cold = e.location.z < -1.9
            a.hide_render, b.hide_render = cold, not cold
        for f, x, ph, size in fizz:
            u = (i / 24 + ph) % 1
            f.location = (3.2 + x, -0.3 - 0.5 * math.cos(x), mix(-3.2, -1.75, u))
            f.scale = [size * u] * 3
        s.orbit(ease(i, 0, 60), ((-0.6, 0, -0.6), 22, -28, 20), ((0, 0, -0.8), 18.5, -8, 18), 50)

    return pose


def vee(ro, ri, w, depth, inner=False):
    """Ring section with a 90 degree V raceway on its outside (inner ring) or inside (outer ring)."""
    if inner:
        return [(ri, -w), (ro, -w), (ro, -depth), (ro - depth, 0), (ro, depth), (ro, w), (ri, w)]
    return [(ri, -w), (ro, -w), (ro, w), (ri, w), (ri, depth), (ri + depth, 0), (ri, -depth)]


@clip("raceway-grinding", 120, 48)
def race(s):
    spin = empty("spin", rot=(0, 0, 0))
    lathe(vee(2.3, 1.55, 0.6, 0.38, True), s.steel, spin, 160)
    disc(1.5, -0.7, 0.45, s.dark, spin)
    disc(0.5, -1.8, 1.0, s.satin, spin)
    for k in range(3):
        box((0.9, 0.3, 0.18), (0.85 * math.cos(TAU * k / 3), 0.85 * math.sin(TAU * k / 3), 0.52), s.satin, spin, 0.03).rotation_euler.z = TAU * k / 3
    wheel = abrasive_wheel(s, 1.9, 0.9, [(1.5, -0.45), (1.9, -0.04), (1.9, 0.04), (1.5, 0.45)])
    fly = sparks(s, 110)
    rod((2.2, -3.4, 1.8), (2.55, -1.5, 0.7), 0.13, s.brass)
    s.mark("race", (-1.0, -2.05, 0))
    s.mark("wheel", (0.4, -1.4, 0.45), wheel)
    s.light((0.8, 0, 0), 9, (13, 20, 20, 8))

    def pose(i):
        spin.rotation_euler.z = TAU / 3 * i / 48
        wheel.location.x = 2.3 - 0.36 + 1.9 + 1.5 * (1 - ease(i, 4, 56))
        wheel.rotation_euler.z = -TAU / 6 * 5 * i / 48
        fly(i, (1.96, -0.1, 0), (0.1, -1, 0.1))
        s.orbit(ease(i, 0, 70), ((0.9, 0, 0), 18, -34, 30), ((1.0, 0, 0), 14, 2, 26), 50)

    return pose


@clip("raceway-superfinishing", 96, 48)
def stone(s):
    spin = empty("spin")
    mirror = material("mirror race", (0.85, 0.87, 0.88), 1.0, 0.2)
    lathe(tube(1.5, 2.5, -0.7, 0.7, 0.05), s.satin, spin, 160)
    lathe([(2.46, -0.42), (2.52, -0.42), (2.52, 0.42), (2.46, 0.42)], mirror, spin, 160)
    disc(1.5, -0.8, 0.55, s.dark, spin)
    disc(0.45, -1.8, 1.0, s.satin, spin)
    for k in range(6):
        a = TAU * k / 6
        disc(0.15, 0.54, 0.57, s.black, spin, 0.01, 24, (1.05 * math.cos(a), 1.05 * math.sin(a), 0))
    arm = empty("arm")
    lathe(tube(2.53, 3.0, -0.2, 0.2, 0.03), s.enamel, arm, 20, (math.radians(-68), math.radians(-52)))
    way = Vector((math.cos(math.radians(-60)), math.sin(math.radians(-60)), 0))
    holder = box((1.6, 0.9, 0.7), way * 3.6, s.dark, arm, 0.06)
    holder.rotation_euler.z = math.radians(-60)
    post = box((1.0, 1.0, 2.6), way * 4.7, s.black, None, 0.1)
    post.rotation_euler.z = math.radians(-60)
    s.mark("stone", way * 2.8 + Vector((0, 0, 0.2)), arm)
    s.mark("race", (-1.4, -2.05, 0.1))
    s.light(O, 9, (13, 20, 20, 8))

    def pose(i):
        spin.rotation_euler.z = -TAU / 6 * 2 * i / 48
        arm.location.z = 0.17 * math.sin(TAU * 6 * i / 48)
        s.orbit(ease(i, 0, 60), ((0.4, -0.4, 0), 18, -30, 26), ((0.5, -0.8, 0), 13, -6, 18), 52)

    return pose


@clip("rolling-element-sorting", 96, 48)
def sort(s):
    """Rollers ride two rails that slowly part, and drop where the gap matches their size."""
    base = empty("base", rot=(0, math.radians(6), 0))
    for side in (-1, 1):
        rod((-6, side * 0.33, 0), (5.2, side * 0.47, 0), 0.13, s.steel, base)
    bins = []
    for k in range(4):
        x = -2.7 + 2.3 * k
        e = empty("bin", at=(x, 0, -3.1))
        for y in (-0.85, 0.85):
            box((2.1, 0.07, 1.0), (0, y, 0), s.glass if y < 0 else s.frame, e, 0.01)
        for dx in (-1.05, 1.05):
            box((0.07, 1.7, 1.0), (dx, 0, 0), s.frame, e, 0.01)
        box((2.1, 1.7, 0.07), (0, 0, -0.5), s.frame, e, 0.01)
        bins.append(x)
        if k == 1:
            s.mark("bin", (0, -0.85, 0.2), e)
    sizes = [0.30, 0.325, 0.35, 0.375]
    seeds = [lathe(tube(0, r, -r, r, 0.03), s.nickel, None, 40, rot=(math.pi / 2, 0, 0)) for r in sizes]
    rng = random.Random(6)
    for k, x in enumerate(bins):
        for j in range(16):
            c = copy(seeds[k], None, (x + rng.uniform(-0.65, 0.65), rng.uniform(-0.45, 0.45), -3.25 + 0.45 * (j // 8)))
            c.rotation_euler = (math.pi / 2, rng.uniform(0, 6), rng.uniform(0, 3))
    ride = []
    for k in range(4):
        for j in range(2):
            ride.append((copy(seeds[k]), k, (j / 2 + k * 0.29) % 1))
    for c in seeds:
        c.hide_render = True
    s.mark("rail", (-3.6, -0.36, 0.15), base)
    s.light((0, 0, -1), 10.5, (13, 19, 19, 9))
    tilt = math.tan(math.radians(6))

    def pose(i):
        for c, k, ph in ride:
            u = (i / 48 + ph) % 1
            end, r = bins[k], sizes[k]
            if u < 0.78:
                x = mix(-6, end, u / 0.78)
                gap = mix(0.33, 0.47, (x + 6) / 11.2) - 0.13
                lift = math.sqrt(max(0.0, (r + 0.13) ** 2 - (gap + 0.13) ** 2))
                c.location = (x, 0, -x * tilt + lift)
            else:
                v = (u - 0.78) / 0.22
                c.location = (end + 0.25 * v, 0, -end * tilt - 2.7 * v * v)
            c.rotation_euler = (math.pi / 2, u * 14, 0)
            c.scale = [min(1, 14 * u)] * 3
        s.orbit(ease(i, 0, 60), ((0, 0, -1.4), 22, -34, 22), ((0.4, 0, -1.5), 17.5, -14, 18), 48)

    return pose


CROSS = 18  # rollers drawn, alternating by 90 degrees


class CrossedRoller:
    def __init__(self, s, parent, cut=True):
        self.inner = empty("inner", parent)
        self.top, self.low = empty("top", parent), empty("low", parent)
        self.cage = empty("cage", parent)
        mid, h = 2.35, 0.32
        d = h * math.sqrt(2)
        lathe([(1.45, -0.6), (mid - 0.09, -0.6), (mid - 0.09, -d + 0.09), (mid - d, 0), (mid - 0.09, d - 0.09), (mid - 0.09, 0.6), (1.45, 0.6)], s.satin, self.inner, 160)
        for k in range(12):
            a = TAU * k / 12
            disc(0.09, 0.59, 0.605, s.black, self.inner, 0.004, 20, (1.72 * math.cos(a), 1.72 * math.sin(a), 0))
        arc = (math.radians(-35), math.radians(215)) if cut else (0, TAU)
        for e, sgn in ((self.top, 1), (self.low, -1)):
            prof = [(mid + d, 0.01 * sgn), (3.25, 0.01 * sgn), (3.25, 0.6 * sgn), (mid + 0.09, 0.6 * sgn), (mid + 0.09, (d - 0.09) * sgn)]
            lathe(prof if sgn > 0 else prof[::-1], s.steel, e, 160, arc, cut=s.cutface)
        self.rollers = []
        seed = lathe(tube(0, h, -h * 0.96, h * 0.96, 0.03), s.enamel, None, 40)
        gapper = box((0.5, 0.1, 0.5), (0, 0, 0), s.brass, None, 0.04)
        for k in range(CROSS):
            a = TAU * k / CROSS
            e = empty("r", self.cage, (mid * math.cos(a), mid * math.sin(a), 0), (0, 0, a))
            tip = empty("t", e, rot=(0, math.radians(45 if k % 2 else -45), 0))
            self.rollers.append((e, copy(seed, tip), a))
            b = a + TAU / CROSS / 2
            g = copy(gapper, self.cage, (mid * math.cos(b), mid * math.sin(b), 0))
            g.rotation_euler = (0, math.radians(45), b)
            self.rollers.append((g, None, b))
        seed.hide_render = gapper.hide_render = True
        self.mid = mid


@clip("bearing-assembly", 156, 48)
def cross(s):
    root = empty("root")
    b = CrossedRoller(s, root)
    s.mark("roller", (0.82, -2.45, 0.1))
    s.mark("outer", (2.9, -0.6, 0.6), b.top)
    s.mark("inner", (-1.5, 0.3, 0.6), b.inner)
    s.light(O, 9, (13, 20, 20, 8))

    def pose(i):
        b.top.location.z = 2.7 * (1 - ease(i, 62, 100))
        b.low.location.z = -2.2 * (1 - ease(i, 4, 34))
        for k, (e, _, a) in enumerate(b.rollers):
            u = ease(i, 20 + k * 0.9, 34 + k * 0.9)
            r = b.mid + 2.4 * (1 - u)
            e.location = (r * math.cos(a), r * math.sin(a), 0.7 * math.sin(math.pi * u))
            show(e, u > 0.01)
        w = max(0, i - 108) / 48
        b.cage.rotation_euler.z = TAU / CROSS * 2 * w
        b.inner.rotation_euler.z = TAU / 12 * 2 * w
        for e, r, _ in b.rollers:
            if r:
                r.rotation_euler.z = TAU * w
        s.orbit(ease(i, 0, 108), (O, 18, -30, 34), (O, 12.5, 4, 32), 50)

    return pose


@clip("bearing-noise-test", 96, 48)
def noise(s):
    lie = empty("lie", rot=(0, math.pi / 2, 0))
    lathe(tube(1.9, 2.5, -0.55, 0.55, 0.05), s.satin, lie, 128)
    inner = empty("inner", lie)
    lathe(tube(0.95, 1.4, -0.55, 0.55, 0.05), s.satin, inner, 128)
    disc(0.95, -3.4, 0.7, s.dark, inner)
    for k in range(6):
        disc(0.1, 0.68, 0.72, s.black, inner, 0.005, 20, (0.62 * math.cos(TAU * k / 6), 0.62 * math.sin(TAU * k / 6), 0))
    cage = empty("cage", lie)
    for k in range(12):
        a = TAU * k / 12
        lathe(tube(0, 0.245, -0.42, 0.42, 0.03), s.enamel, cage, 32, at=(1.65 * math.cos(a), 1.65 * math.sin(a), 0))
    box((2.4, 3.4, 3.4), (-3.9, 0, -0.1), s.black, None, 0.25)
    box((5.4, 3.2, 0.4), (-1.6, 0, -2.75), s.frame, None, 0.06)
    pick = empty("pickup")
    rod((0, 0, 2.52), (0, 0, 3.3), 0.05, s.steel, pick)
    disc(0.28, 3.2, 4.4, s.brass, pick)
    box((1.0, 0.8, 0.5), (0, 0, 4.6), s.black, pick, 0.06)
    waves = [
        pipe([(0, (2.75 + 0.36 * k) * math.sin(a), (2.75 + 0.36 * k) * math.cos(a)) for a in [math.radians(-52 + 3.5 * j) for j in range(12)]], 0.028, s.cyan, None, smooth=False) for k in range(4)
    ]
    s.mark("pickup", (0, -0.28, 3.3), pick)
    s.mark("inner", (0.6, -0.9, 0.7))
    s.light(O, 10, (13, 20, 20, 8))

    def pose(i):
        inner.rotation_euler.z = TAU / 6 * 4 * i / 48
        cage.rotation_euler.z = TAU / 12 * 3 * i / 48
        pick.location.z = 0.03 * math.sin(TAU * 8 * i / 48)
        for k, w in enumerate(waves):
            w.hide_render = (i // 4) % 4 < k
        s.orbit(ease(i, 0, 60), ((-0.9, 0, 0.6), 20, 58, 18), ((-0.6, 0, 0.95), 18, 48, 14), 50)

    return pose
