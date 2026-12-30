"""The planetary roller screw."""

import math
import random


from meshes import TAU, box, copy, disc, empty, lathe, pipe, rock, rod, thread, tooth_ring, tube
from scenes_gear import abrasive_wheel, sparks
from studio import EMBER, Level, clip, ease, glow, material, mix

O = (0, 0, 0)
# Screw with 5 starts; ten rollers with a single start; the nut matches the screw.
RS, RR, STARTS, PITCH, ROLLERS = 0.9, 0.3, 5, 0.16, 10


@clip("roller-screw-turning", 108, 48)
def turn(s):
    lie = empty("lie", rot=(0, math.pi / 2, 0))
    spin = empty("spin", lie)
    disc(1.7, -4.9, -3.6, s.dark, spin, 0.08)
    for k in range(3):
        a = TAU * k / 3
        box((0.8, 0.6, 0.9), (1.05 * math.cos(a), 1.05 * math.sin(a), -3.4), s.satin, spin, 0.05).rotation_euler.z = a
    done = lathe(tube(0, 0.72, 0, 1, 0.0), s.steel, spin, 64)
    raw = lathe(tube(0, 0.98, 0, 1, 0.0), s.dark, spin, 64)
    lathe([(0, 3.9), (0.35, 4.3), (0.6, 4.4), (0.6, 5.4), (0, 5.4)], s.satin, lie)
    box((0.8, 1.6, 1.6), (5.4, 0, -0.1), s.frame, None, 0.1)
    tool = empty("tool")
    box((0.3, 0.5, 0.2), (0, -0.2, 0), s.brass, tool, 0.03).rotation_euler.z = 0.4
    box((0.5, 2.6, 0.45), (0.05, -1.6, 0), s.dark, tool, 0.05)
    curl = pipe([(0.13 * (1 + 0.1 * q) * math.cos(q * 0.7), 0.13 * (1 + 0.1 * q) * math.sin(q * 0.7), 0.035 * q) for q in range(34)], 0.02, s.steel, None)
    # Finished blanks waiting beside the lathe.
    for k in range(6):
        disc(0.26, -0.75, 0.75, s.steel, None, 0.04, 48, (-1.2 + 0.7 * k, -3.0, -1.7), (math.pi / 2 - 0.2, 0, 0))
    for x in (3.4, 4.9):
        lathe(tube(0.62, 0.95, -0.7, 0.7, 0.04), s.steel, None, 64, at=(x, -3.0, -1.5), rot=(math.pi / 2 - 0.2, 0, 0))
    s.mark("screw", (2.8, -0.7, 0.2))
    s.mark("rollers", (0.2, -3.4, -1.6))
    s.mark("nuts", (4.1, -3.5, -1.4))
    s.light(O, 10, (13, 19, 19, 8))

    def pose(i):
        spin.rotation_euler.z = TAU * i / 24
        x = mix(3.7, -0.6, min(1, i / 60))
        done.location.z, done.scale.z = x, 3.9 - x
        raw.location.z, raw.scale.z = -3.6, x + 3.6
        tool.location, curl.location = (x, -0.74, 0), (x + 0.05, -0.84, 0.1)
        curl.rotation_euler = (0.5, 0.4, -TAU * i / 12)
        s.orbit(ease(i, 0, 60), ((0, -0.4, -0.2), 19, -30, 20), ((0.9, -0.6, -0.5), 15.5, 12, 26), 50)

    return pose


@clip("screw-hardening", 120)
def induct(s):
    hot = material("shaft hot", (0.25, 0.12, 0.08), 0.5, 0.4, None, 0, EMBER, 1.3)
    done = material("shaft hard", (0.36, 0.38, 0.42), 1.0, 0.3)
    front = Level(done, hot, "X", 0.28)  # behind the coil: quenched
    shaft = empty("shaft", rot=(0, math.pi / 2, 0))
    a = lathe(tube(0, 0.8, 0, 1, 0), front.mat, shaft, 96)
    b = lathe(tube(0, 0.8, 0, 1, 0), s.steel, shaft, 96)
    ring = empty("coil")
    for k in range(3):
        lathe(tube(1.05, 1.27, -0.45 + 0.32 * k, -0.23 + 0.32 * k, 0.05), s.copper, ring, 64, (math.radians(-160), math.radians(160)), rot=(0, math.pi / 2, 0))
    for y in (-0.38, 0.38):
        box((0.9, 0.1, 1.9), (0, y, 2.0), s.copper, ring, 0.03)
    box((1.4, 1.5, 0.9), (0, 0, 3.2), s.black, ring, 0.08)
    lathe(tube(1.0, 1.35, -0.9, -0.62, 0.05), s.satin, ring, 64, rot=(0, math.pi / 2, 0))
    drop = rock(0.04, s.beam, 1, sub=1)
    glow(s.beam, 0.8)
    rng = random.Random(1)
    spray = [(copy(drop), rng.uniform(0, TAU), rng.random()) for _ in range(110)]
    drop.hide_render = True
    for x in (-4.6, 4.6):
        lathe([(0, 0), (0.3, 0), (0.7, 0.5), (0.7, 1.1), (0, 1.1)], s.dark, None, 64, at=(x, 0, 0), rot=(0, math.copysign(math.pi / 2, x), 0))
    s.mark("coil", (0.1, -1.25, 0.2), ring)
    s.mark("quench", (-0.9, -1.0, -0.8), ring)
    s.light(O, 9.5, (12, 18, 18, 7))

    def pose(i):
        x = mix(-4.0, 4.0, ease(i, 4, 116) * 0.35 + 0.65 * min(1, max(0, (i - 4) / 112)))
        ring.location.x = x
        front.set(x - 0.75)
        e = min(4.55, x + 0.35)
        a.location.z, a.scale.z = -4.55, e + 4.55
        b.location.z, b.scale.z = e, max(0.001, 4.55 - e)
        shaft.rotation_euler.x = 0
        for d, w, ph in spray:
            u = (i / 16 + ph) % 1
            r = mix(1.0, 0.82, min(1, u * 3))
            d.location = (x - 0.8 - 0.35 * u, r * math.cos(w), r * math.sin(w) - (1.6 * (u - 0.33) ** 2 if u > 0.33 else 0))
        s.orbit(ease(i, 0, 110), ((0, 0, 0.5), 18, -32, 14), ((0.4, 0, 0.5), 15, 10, 14), 50)

    return pose


@clip("screw-thread-grinding", 120, 48)
def grind(s):
    lie = empty("lie", rot=(0, math.pi / 2, 0))
    spin = empty("spin", lie)
    thread(RS - 0.05, 0.1, 0.3, STARTS, -3.6, 3.0, s.steel, spin, seg=80)
    disc(0.7, -5.0, -3.6, s.satin, spin)
    disc(0.6, 3.0, 4.6, s.satin, spin)
    for x in (-5.2, 4.8):
        box((0.9, 1.7, 1.9), (x, 0, -0.1), s.frame, None, 0.1)
    n, w = 7, 0.3
    edge = [(2.0 + (0.1 if j % 2 else 0), -n * w / 2 + j * w / 2) for j in range(2 * n + 1)]
    wheel = abrasive_wheel(s, 2.05, n * w, edge)
    wheel.rotation_euler = (0, math.pi / 2, 0)
    fly = sparks(s, 100)
    s.mark("screw", (1.8, -0.9, 0.1))
    ride = empty("ride")
    s.mark("wheel", (0.7, -1.3, 2.6), ride)
    s.light((0, 0, 0.8), 10, (13, 19, 19, 7))

    def pose(i):
        spin.rotation_euler.z = -TAU / STARTS * 3 * i / 48
        x = mix(2.3, -0.8, ease(i, 0, 72))
        wheel.location = (x, 0.25, RS + 2.02 + 0.8 * (1 - ease(i, 0, 14)))
        ride.location.x = x
        wheel.rotation_euler = (TAU / 6 * 4 * i / 48, 0, 0)
        fly(i, (x, 0, RS), (0.0, -1, 0.05))
        s.orbit(ease(i, 0, 72), ((0, 0, 0.8), 19, -34, 16), ((-0.2, 0, 0.9), 14.5, -14, 14), 50)

    # The wheel's own axis is z; lay it along x inside a carrier so it can spin.
    for c in list(wheel.children):
        c.rotation_euler = (0, math.pi / 2, 0)
        if c.location.length > 0:
            c.location = (c.location.z, c.location.y, -c.location.x)
    return pose


@clip("roller-thread-grinding", 96, 48)
def rollers(s):
    seed = empty("roller")
    thread(RR * 1.5 - 0.05, 0.1, 0.24, 1, -1.5, 1.5, s.steel, seed, seg=40)
    tooth_ring(20, 0.33, 0.4, 0.0, 1.55, 1.85, s.satin, seed)
    tooth_ring(20, 0.33, 0.4, 0.0, -1.85, -1.55, s.satin, seed)
    disc(0.16, -2.3, 2.3, s.dark, seed)
    items = []
    for k in range(ROLLERS):
        r = empty("r", at=(-4.5 + k, 0, 0), rot=(math.pi / 2, 0, 0))
        sp = empty("sp", r)
        for part in seed.children:
            copy(part, sp, part.location)
        items.append(sp)
    for part in seed.children:
        part.hide_render = True
    for y in (-2.25, 2.25):
        box((10.6, 0.35, 0.8), (0, y, -0.25), s.frame, None, 0.05)
    w = 0.24
    edge = [(1.6 + (0.1 if j % 2 else 0), -1.44 + j * w / 2) for j in range(25)]
    wheel = abrasive_wheel(s, 1.65, 2.88, edge)
    for c in list(wheel.children):
        c.rotation_euler = (math.pi / 2, 0, 0)
        c.location = (c.location.x, 0, c.location.y)
    fly = sparks(s, 80)
    s.mark("roller", (2.5, -0.8, 0.45))
    s.mark("wheel", (0, -1.5, 1.2), wheel)
    s.light((0, 0, 0.6), 10, (13, 19, 19, 7))

    def pose(i):
        for sp in items:
            sp.rotation_euler.z = TAU * 2 * i / 48
        x = mix(-4.5, -1.5, ease(i, 0, 48)) if i < 48 else -1.5
        wheel.location = (x, 0, 0.45 + 1.68)
        wheel.rotation_euler.y = TAU / 6 * 4 * i / 48
        fly(i, (x + 0.1, -1.0, 0.45), (1, -0.4, 0.1))
        s.orbit(ease(i, 0, 60), ((0, 0, 0.2), 18, -34, 26), ((0, 0, 0.3), 16, -16, 32), 48)

    return pose


@clip("nut-thread-grinding", 108, 48)
def nut(s):
    lie = empty("lie", rot=(0, math.pi / 2, 0))
    spin = empty("spin", lie)
    # Cut open towards the viewer, so the quill shows.
    arc = (math.radians(-10), math.radians(200))
    lathe(tube(1.72, 2.2, -2.3, 2.3, 0.05), s.satin, spin, 96, arc, cut=s.cutface)
    thread(1.72, 0.1, 0.3, STARTS, -2.28, 2.28, s.steel, spin, inner=1.76, arc=arc, seg=60, cut=s.cutface)
    quill = empty("quill")
    lathe(tube(0, 0.42, 0.3, 6.5, 0.04), s.dark, quill, 48, rot=(0, math.pi / 2, 0))
    lathe(tube(0, 0.9, 5.4, 7.0, 0.08), s.black, quill, 64, rot=(0, math.pi / 2, 0))
    tip = empty("tip", quill)
    w = 0.3
    edge = [(0.78 + (0.1 if j % 2 else 0), -0.3 + j * w / 2) for j in range(5)]
    lathe([(0, -0.3), *edge, (0, 0.3)], s.abrasive, tip, 64, rot=(0, math.pi / 2, 0))
    fly = sparks(s, 70)
    s.mark("quill", (3.4, -0.3, 0.3), quill)
    s.mark("thread", (-1.2, 0.9, -1.2))
    s.mark("wheel", (0, -0.6, 0.5), tip)
    s.light(O, 9, (14, 19, 19, 9))

    def pose(i):
        x = mix(4.2, 0.3, ease(i, 0, 58))
        wave = 0.05 * math.sin(TAU * i / 48)
        quill.location = (x + wave, 0.82, -0.12)
        tip.rotation_euler.x = TAU * 6 * i / 48
        fly(i, (x, 1.5, -0.3), (-0.6, -1, 0.35))
        s.orbit(ease(i, 0, 58), ((0.8, 0, 0), 17, 26, 14), ((0.6, 0, 0), 12.5, 8, 14), 50)

    return pose


class RollerScrew:
    """Screw, planetary rollers and a cut nut, on the z axis."""

    def __init__(self, s, parent, cut=True, length=5.0, nut_mat=None):
        self.root = parent
        self.screw = empty("screw", parent)
        thread(RS - 0.05, 0.1, PITCH, STARTS, -length, length, s.steel, self.screw, seg=80)
        self.nut = empty("nut", parent)
        self.cage = empty("cage", self.nut)
        self.items = []
        seed = empty("seed")
        thread(RR - 0.05, 0.1, PITCH, 1, -1.35, 1.35, s.enamel, seed, seg=28)
        tooth_ring(16, 0.2, 0.26, 0.0, 1.38, 1.62, s.satin, seed)
        tooth_ring(16, 0.2, 0.26, 0.0, -1.62, -1.38, s.satin, seed)
        orbit = RS + RR
        for k in range(ROLLERS):
            a = TAU * k / ROLLERS
            e = empty("roller", self.cage, (orbit * math.cos(a), orbit * math.sin(a), 0))
            for part in seed.children:
                copy(part, e, part.location)
            self.items.append(e)
        for part in seed.children:
            part.hide_render = True
        arc = (math.radians(35), math.radians(255)) if cut else (0, TAU)
        ro = RS + 2 * RR
        lathe(tube(ro + 0.03, ro + 0.5, -1.75, 1.75, 0.05), nut_mat or s.satin, self.nut, 96, arc, cut=s.cutface)
        for z in (-1.72, 1.62):
            lathe(tube(RS + 0.06, ro + 0.02, z, z + 0.1, 0.02), s.dark, self.nut, 96, arc)

    def turn(self, a):
        """Screw turns by a; the cage follows at under half speed, rollers spin on their own axes."""
        self.screw.rotation_euler.z = a
        orbit = a * RS / (2 * (RS + RR))
        self.cage.rotation_euler.z = orbit
        for e in self.items:
            e.rotation_euler.z = -a * RS / (2 * RR) * 0.5 - orbit


@clip("roller-screw-assembly", 168, 72)
def assembly(s):
    lie = empty("lie", rot=(0, math.pi / 2, 0))
    rs = RollerScrew(s, lie)
    s.mark("screw", (-RS, 0, -3.6), lie)
    s.mark("roller", (0, -(RS + RR), 0.5), rs.nut)
    s.mark("nut", (-1.9, -0.6, 1.0), rs.nut)
    s.light(O, 9.5, (13, 20, 20, 8))
    # In one loop the cage must advance by one roller, so the picture repeats.
    full = TAU / ROLLERS * 2 * (RS + RR) / RS

    def pose(i):
        k = 1 - ease(i, 12, 78)
        for j, e in enumerate(rs.items):
            a = TAU * j / ROLLERS
            far = RS + RR + 2.2 * k
            e.location = (far * math.cos(a), far * math.sin(a), 0)
        spread = 6.4 * (1 - ease(i, 36, 92))
        for part in rs.nut.children:
            if part is not rs.cage:
                part.location.z = spread
        rs.turn(full * max(0, i - 96) / 72)
        for e in rs.items:
            e.rotation_euler.z = -TAU * max(0, i - 96) / 72
        rs.screw.rotation_euler.z = TAU / STARTS * 2 * max(0, i - 96) / 72
        s.orbit(ease(i, 0, 96), ((0.6, 0, 0), 18, -34, 20), ((0, 0, 0), 12.5, 10, 14), 50)

    return pose


@clip("lead-accuracy-test", 132)
def lead(s):
    lie = empty("lie", rot=(0, math.pi / 2, 0))
    rs = RollerScrew(s, lie, cut=False, length=5.2)
    for x in (-5.6, 5.6):
        box((0.8, 2.2, 2.6), (x, 0, -0.5), s.frame, None, 0.1)
    box((13, 2.6, 0.4), (0, 0, -2.2), s.dark, None, 0.06)
    box((1.6, 1.3, 1.1), (7.4, 0, 2.35), s.black, None, 0.1)
    box((0.9, 0.9, 0.3), (7.4, 0, 1.6), s.frame, None, 0.03)
    box((0.7, 0.7, 3.0), (7.4, 0, -0.1), s.frame, None, 0.04)
    mirror = empty("mirror")
    box((0.35, 0.7, 0.7), (0, 0, 2.35), s.steel, mirror, 0.05)
    box((0.2, 0.3, 0.6), (0, 0, 1.75), s.frame, mirror, 0.02)
    beam = rod((0, 0, 0), (1, 0, 0), 0.035, s.beam)
    s.mark("nut", (0, -1.8, 0.8), mirror)
    s.mark("laser", (7.0, -0.7, 2.4))
    s.light((0.5, 0, 0.3), 11, (13, 19, 19, 7))

    def pose(i):
        x = mix(-3.3, 3.3, ease(i, 10, 124))
        rs.nut.location.z = x
        rs.turn(TAU * x / (PITCH * STARTS))
        mirror.location.x = x
        beam.location = (x + 0.18, 0, 2.35)
        beam.scale.z = 6.6 - x - 0.18
        s.orbit(ease(i, 0, 124), ((0.8, 0, 0.2), 21, -30, 16), ((0.8, 0, 0.2), 20, -8, 14), 48)

    return pose
