"""The strain-wave gear: cup, circular spline, wave generator, set and test."""

import math
import random

import numpy as np
from mathutils import Vector

from meshes import TAU, ball, box, copy, disc, ellipse_disc, empty, lathe, pipe, pot, rock, rod, tooth_ring, tube
from studio import EMBER, Level, clip, ease, glow, material, mix

O = (0, 0, 0)
OPEN = (math.radians(-35), math.radians(215))
# One joint's gear, millimetres / 10: 100 teeth in a cup, 102 in the ring, 0.8 mm wall.
CUP_TEETH, RING_TEETH, R = 100, 102, 2.0


def cup_profile(r, wall, length, base=0.15, bore=0.7):
    """Thin cup standing on its base at z=0, mouth up."""
    return [(bore, 0), (r - 0.18, 0), (r - 0.05, 0.05), (r, 0.2), (r, length), (r - wall, length), (r - wall, 0.25), (r - wall - 0.12, base), (bore, base)]


def cup(s, parent, mat, wall=0.08, teeth=True, length=2.6, arc=(0, TAU), cut=None):
    lathe(cup_profile(R - 0.03 if teeth else R, wall, length), mat, parent, 160, arc, cut=cut)
    if teeth:
        tooth_ring(CUP_TEETH, R - 0.035, R + 0.03, R - 0.06, length - 0.8, length, s.enamel, parent, arc, cut=cut)


def sparks(s, n, seed=1):
    rng, dot = random.Random(seed), ball(0.028, s.spark, seg=8)
    out = [(copy(dot), rng.random(), rng.uniform(-0.35, 0.35), rng.uniform(-0.3, 0.5), rng.uniform(1.2, 3.2)) for _ in range(n)]
    dot.hide_render = True

    def fly(i, at, way, loop=24):
        way = Vector(way).normalized()
        side = way.cross(Vector((0.3, 0.5, 0.81))).normalized()
        up = way.cross(side)
        for d, ph, a, b, v in out:
            u = (i / loop + ph) % 1
            d.location = Vector(at) + (way + side * a + up * b) * v * u + Vector((0, 0, -0.9 * u * u))
            d.scale = [1 - 0.8 * u] * 3

    return fly


def abrasive_wheel(s, r, w, edge=None):
    """Grinding wheel turning about its own z. `edge` shapes the rim."""
    e = empty("wheel")
    rim = edge or [(r, -w / 2), (r, w / 2)]
    lathe([(0.35 * r, -w / 2), *rim, (0.35 * r, w / 2)], s.abrasive, e, 96)
    disc(0.42 * r, -w / 2 - 0.05, w / 2 + 0.05, s.dark, e)
    disc(0.16 * r, -w / 2 - 0.4, w / 2 + 0.4, s.steel, e)
    for k in range(6):
        for z in (-w / 2 - 0.07, w / 2 + 0.03):
            disc(0.035 * r, z, z + 0.04, s.black, e, 0.01, 16, (0.3 * r * math.cos(TAU * k / 6), 0.3 * r * math.sin(TAU * k / 6), 0))
    return e


@clip("flexspline-forging", 120)
def forge(s):
    lathe([(0, -1.6), (3.0, -1.6), (3.0, 0), (2.32, 0), (2.3, -0.9), (0, -0.9)], s.dark, arc=OPEN, cut=s.cutface)
    lathe(tube(3.0, 3.4, -1.7, -0.6, 0.05), s.frame, arc=OPEN, cut=s.cutface)
    punch = empty("punch")
    lathe([(0, 0), (1.55, 0), (1.62, 0.08), (1.62, 2.4), (2.6, 2.5), (2.6, 3.2), (0, 3.2)], s.satin, punch)
    for x in (-3.0, 3.0):
        rod((x, 1.2, -1.6), (x, 1.2, 5.4), 0.22, s.steel)
    work = material("billet", (0.2, 0.1, 0.07), 0.3, 0.5, ("noise", 30, 0.2), 0, EMBER, 0.9)
    slug = lathe([(0, 0), (1.3, 0), (1.34, 0.04), (1.34, 1.0), (1.3, 1.04), (0, 1.04)], work)
    blank = lathe([(0, -0.88), (2.2, -0.88), (2.28, -0.8), (2.28, 0.9), (1.66, 0.9), (1.64, -0.3), (0, -0.3)], work, arc=OPEN)
    whole = lathe([(0, -0.88), (2.2, -0.88), (2.28, -0.8), (2.28, 0.9), (1.66, 0.9), (1.64, -0.3), (0, -0.3)], work)
    s.mark("punch", (0.9, -1.2, 1.2), punch)
    s.mark("blank", (1.4, -1.75, 0.3), whole)
    s.light((0, 0, 1), 9.5, (12, 18, 18, 7))

    def pose(i):
        down = ease(i, 22, 50)
        punch.location.z = mix(3.0, -0.3, down) + 3.0 * ease(i, 64, 92)
        t = ease(i, 40, 51)
        slug.location.z = -0.88
        slug.scale = (mix(1, 1.65, t), mix(1, 1.65, t), mix(1, 0.4, t))
        slug.hide_render = i >= 50
        blank.hide_render = not 50 <= i < 72
        whole.hide_render = i < 72
        whole.location.z = 1.75 * ease(i, 74, 106)
        glow(work, mix(1.0, 0.18, ease(i, 40, 119)))
        s.orbit(ease(i, 0, 110), ((0, 0, 1.0), 18, -30, 20), ((0, 0, 1.0), 17.5, -6, 20), 50)

    return pose


@clip("flexspline-forming", 108, 48)
def turning(s):
    lie = empty("lie", rot=(0, math.pi / 2, 0))
    spin = empty("spin", lie)
    disc(1.5, -2.1, -0.4, s.dark, spin, 0.06)
    for k in range(3):
        a = TAU * k / 3
        b = box((0.9, 0.55, 0.7), (1.0 * math.cos(a), 1.0 * math.sin(a), -0.2), s.satin, spin, 0.04)
        b.rotation_euler.z = a
    lathe(cup_profile(R, 0.08, 2.6), s.steel, spin, 160, (math.radians(20), math.radians(340)))
    rough = lathe(tube(R - 0.08, R + 0.14, 0.2, 2.6, 0.01), s.satin, spin, 160, (math.radians(20), math.radians(340)))
    tool = empty("tool")
    bit = box((0.34, 0.5, 0.2), (0, -0.2, 0), s.brass, tool, 0.03)
    bit.rotation_euler.z = 0.4
    box((0.5, 2.6, 0.45), (0.05, -1.6, 0), s.dark, tool, 0.05)
    curl = pipe([(0.12 * (1 + 0.12 * q) * math.cos(q * 0.7), 0.12 * (1 + 0.12 * q) * math.sin(q * 0.7), 0.035 * q) for q in range(34)], 0.018, s.steel, None)
    s.mark("wall", (0, -R - 0.05, 2.45), lie)
    s.mark("tool", (0, -1.6, 0.2), tool)
    s.light(O, 8.5, (13, 20, 20, 7))

    def pose(i):
        spin.rotation_euler.z = TAU * i / 24
        x = mix(2.7, 0.9, min(1, i / 60))
        tool.location = (x, -R - 0.03, 0)
        rough.scale.z = max(0.02, (x - 0.2) / 2.4) if x > 0.95 else 0.02
        rough.hide_render = x <= 0.95
        rough.location.z = 0.2 * (1 - rough.scale.z)
        curl.location = (x + 0.05, -R - 0.12, 0.1)
        curl.rotation_euler = (0.5, 0.4, -TAU * i / 12)
        s.orbit(ease(i, 0, 60), ((0.2, 0, 0), 14, -36, 26), ((0.5, 0, 0), 11, 24, 18), 52)

    return pose


@clip("flexspline-hardening", 120)
def harden(s):
    lathe(pot(3.2, 3.2, 0.1), s.satin, at=(0, 0, -3.4), arc=OPEN, cut=s.cutface)
    lathe([(0, 0.1), (3.08, 0.1), (3.08, 2.5), (0, 2.5)], s.oil, at=(0, 0, -3.4), arc=(math.radians(-34), math.radians(214)))
    steel = material("cup steel", (0.42, 0.43, 0.45), 1.0, 0.34, None, 0, EMBER, 0)
    part = empty("part")
    lathe(cup_profile(1.6, 0.09, 2.0), steel, part)
    rod((0, 0, 0.1), (0, 0, 7), 0.08, s.dark, part)
    disc(0.75, -0.1, 0.0, s.dark, part)
    for k in range(6):
        lathe(tube(2.1, 2.3, 1.4 + 0.42 * k, 1.6 + 0.42 * k, 0.08), s.copper, None, 96)
    rng, seed = random.Random(2), ball(0.08, s.nickel)
    fizz = [(copy(seed), rng.uniform(-1.9, 1.9), rng.random(), rng.uniform(0.5, 1.4)) for _ in range(70)]
    seed.hide_render = True
    s.mark("cup", (1.05, -1.2, 1.2), part)
    s.mark("oil", (1.6, -1.2, -1.6))
    s.light(O, 10, (12, 18, 18, 7))

    def pose(i):
        heat = ease(i, 4, 40)
        cool = ease(i, 62, 84)
        glow(steel, 1.1 * heat * (1 - cool))
        part.location.z = mix(1.5, -2.9, ease(i, 46, 74))
        for f, x, ph, size in fizz:
            u = (i / 24 + ph) % 1
            f.location = (x * 0.9, -0.85 * abs(math.cos(x * 0.5)) - 0.25, mix(-2.6, -0.95, u))
            f.scale = [size * u] * 3
            f.hide_render = not 62 < i < 112 or ph > 1.3 * (1 - ease(i, 84, 112))
        s.orbit(ease(i, 0, 110), ((0, 0, 0.8), 19, -28, 16), ((0, 0, -0.4), 18.5, 0, 20), 50)

    return pose


def hob(s, parent):
    """A gashed worm: rows of cutting teeth along a helix."""
    tooth = box((0.09, 0.26, 0.16), (0, 0, 0), s.brass, None, 0.02)
    lathe(tube(0.22, 0.62, -1.25, 1.25, 0.04), s.brass, parent, 64)
    disc(0.2, -2.2, 2.2, s.steel, parent)
    for g in range(12):
        a = TAU * g / 12
        for k in range(13):
            t = copy(tooth, parent, (0.7 * math.cos(a), 0.7 * math.sin(a), -1.1 + 0.18 * k + 0.18 * g / 12))
            t.rotation_euler = (0, 0, a + math.pi / 2)
            t.scale = (2.0, 0.7, 0.55)
    tooth.hide_render = True


@clip("flexspline-hobbing", 120, 48)
def hobbing(s):
    work = empty("work", at=(0, 0, -1.3))
    lathe(cup_profile(R - 0.04, 0.08, 2.6), s.steel, work)
    level = Level(s.steel, s.enamel, "Z", 0.015)
    tooth_ring(CUP_TEETH, R - 0.05, R + 0.03, R - 0.07, 1.8, 2.6, level.mat, work)
    lathe(tube(0, 0.8, -0.8, 0), s.dark, work)
    disc(0.4, 0.1, 3.4, s.dark, work)
    slide = empty("slide", at=(0, -R - 0.68, 0), rot=(0, math.pi / 2 + 0.05, 0))
    tool = empty("tool", slide)
    hob(s, tool)
    for z in (-2.3, 2.3):
        box((0.9, 0.9, 0.5), (0, 0, z), s.black, slide, 0.08)
    rng, chip = random.Random(1), rock(0.05, s.steel, 2, sub=1)
    chips = [(copy(chip), rng.random(), rng.uniform(-0.6, 0.6), rng.uniform(0.6, 1.6)) for _ in range(40)]
    chip.hide_render = True
    s.mark("hob", (0.8, 0, -0.6), slide)
    s.mark("teeth", (R * math.sin(1.1), -R * math.cos(1.1), 0.9))
    s.light(O, 8.5, (13, 20, 20, 7))

    def pose(i):
        work.rotation_euler.z = TAU * 4 / CUP_TEETH * i / 48
        tool.rotation_euler.z = -TAU * 4 * i / 48
        z = mix(2.05, 0.9, min(1, i / 72))
        slide.location.z = z
        level.set(z if i < 72 else 0.2)
        for c, ph, x, v in chips:
            u = (2 * i / 48 + ph) % 1
            c.location = (x + 0.8 * v * u * (1 if x > 0 else -1), -R - 0.1 - 1.1 * v * u, z + 0.5 * u - 2.6 * u * u)
            c.rotation_euler = (9 * u, 5 * u, 0)
        s.orbit(ease(i, 0, 70), ((0, 0, 0.3), 15, -36, 26), ((0, -0.5, 0.3), 11.5, 34, 32), 50)

    return pose


@clip("flexspline-shot-peening", 96, 48)
def peen(s):
    work = empty("work")
    lathe(cup_profile(R - 0.03, 0.08, 2.6), s.steel, work)
    tooth_ring(CUP_TEETH, R - 0.035, R + 0.03, R - 0.06, 1.8, 2.6, s.enamel, work)
    disc(1.5, -0.35, 0, s.dark, work)
    nozzle = empty("nozzle", at=(4.6, -2.1, 3.5))
    way = (Vector((1.7, -1.0, 2.1)) - nozzle.location).normalized()
    nozzle.rotation_mode, nozzle.rotation_quaternion = "QUATERNION", way.to_track_quat("Z", "Y")
    lathe([(0.12, 0.6), (0.2, 0.6), (0.36, 0), (0.36, -1.4), (0.12, -1.4)], s.brass, nozzle, 48)
    lathe(tube(0.1, 0.46, -2.4, -1.2), s.dark, nozzle, 48)
    rng, shot = random.Random(1), ball(0.042, s.nickel, seg=12)
    shots = [(copy(shot), rng.random(), rng.gauss(0, 0.13), rng.gauss(0, 0.2), Vector((rng.uniform(0.2, 1), rng.uniform(-1.2, 0.3), rng.uniform(-0.6, 1)))) for _ in range(230)]
    shot.hide_render = True
    tip = nozzle.location + way * 0.6
    side = way.cross(Vector((0, 0, 1))).normalized()
    up = side.cross(way)
    reach = (Vector((1.72, -1.02, 2.2)) - tip).length
    s.mark("shot", tip + way * 0.9)
    s.mark("teeth", (R * math.sin(0.2), -R * math.cos(0.2), 2.2))
    s.light((0.6, 0, 1.4), 8, (13, 20, 20, 7))

    def pose(i):
        work.rotation_euler.z = TAU * 8 / CUP_TEETH * i / 48
        for g, ph, a, b, back in shots:
            u = (4 * i / 48 + ph) % 1
            if u < 0.6:
                v = u / 0.6
                g.location = tip + way * reach * v + (side * a + up * b) * (0.4 + v)
            else:
                v = (u - 0.6) / 0.4
                g.location = tip + way * reach + (side * a + up * b) * 1.4 + back * 1.3 * v - Vector((0, 0, 1.6 * v * v))
        s.orbit(ease(i, 0, 60), ((0.9, 0, 1.6), 15, 4, 28), ((1.2, -0.4, 1.8), 10.5, 24, 24), 52)

    return pose


@clip("circular-spline-cutting", 96, 48)
def spline(s):
    ring = empty("ring")
    tooth_ring(RING_TEETH, R + 0.045, R - 0.02, 3.0, -0.4, 0.4, s.steel, ring)
    for k in range(12):
        a = TAU * k / 12
        lathe(tube(0, 0.14, 0.38, 0.402, 0.004), s.rubber, ring, 24, at=(2.6 * math.cos(a), 2.6 * math.sin(a), 0))
    cutter = empty("cutter")
    n = 34
    tooth_ring(n, 0.62, 0.69, 0.3, -0.25, 0.25, s.enamel, cutter)
    disc(0.42, 0.2, 2.6, s.dark, cutter)
    disc(0.3, -0.22, 0.24, s.dark, cutter)
    lathe(tube(2.4, 3.3, -0.75, -0.42), s.frame)
    rng, chip = random.Random(1), rock(0.035, s.steel, 2, sub=1)
    chips = [(copy(chip), rng.random(), rng.uniform(-0.4, 0.4), rng.uniform(-0.3, 0.3)) for _ in range(36)]
    chip.hide_render = True
    s.mark("cutter", (0, 0, 0.8), cutter)  # on its axis, so the ring never hides it
    s.mark("teeth", (-1.3, 1.5, 0.35))
    s.light(O, 8.5, (13, 20, 20, 7))
    at = math.radians(-50)

    def pose(i):
        # The cutter strokes up and down while both parts index together.
        turn = TAU * 2 / RING_TEETH * i / 48
        ring.rotation_euler.z = turn
        cutter.rotation_euler.z = turn * RING_TEETH / n + 0.05
        c = R - 0.68 + 0.045
        cutter.location = (c * math.cos(at), c * math.sin(at), 0.55 * math.cos(TAU * 4 * i / 48))
        for g, ph, a, b in chips:
            u = (2 * i / 48 + ph) % 1
            g.location = (1.95 * math.cos(at) + a * u, 1.95 * math.sin(at) + b * u, -0.35 - 1.6 * u * u)
        s.orbit(ease(i, 0, 60), (O, 16, -30, 42), ((0.2, -0.2, 0), 11.5, 14, 46), 50)

    return pose


CAM_A, CAM_B = 1.94, 1.78  # wave generator half axes, millimetres / 10


@clip("wave-generator-grinding", 132, 72)
def cam(s):
    spin = empty("spin")
    k = 1.25
    ellipse_disc(CAM_A * k, CAM_B * k, -0.35, 0.35, s.steel, spin, 0.55)
    disc(0.54, -1.4, 1.0, s.dark, spin)
    for q in range(4):
        a = TAU * q / 4 + 0.4
        lathe(tube(0, 0.16, 0.34, 0.353, 0.004), s.rubber, spin, 24, at=(1.2 * math.cos(a), 1.2 * math.sin(a), 0))
    # A pointer line so the eye can follow the long axis.
    box((3.6, 0.03, 0.008), (0, 0, 0.352), s.cyan, spin, 0)
    rw = 1.5
    wheel = abrasive_wheel(s, rw, 0.6)
    fly = sparks(s, 90)
    s.mark("cam", (-0.9, -1.0, 0.35))
    s.mark("wheel", (0.9, -0.6, 0.32), wheel)
    s.light((0.8, 0, 0), 8.5, (13, 20, 20, 7))

    def pose(i):
        a = math.pi * i / 72
        spin.rotation_euler.z = a
        # Wheel centre on +x: find where it touches the turning ellipse.
        t = np.linspace(-1.4, 1.4, 721)
        ex = CAM_A * k * np.cos(t - a) * math.cos(a) - CAM_B * k * np.sin(t - a) * math.sin(a)
        ey = CAM_A * k * np.cos(t - a) * math.sin(a) + CAM_B * k * np.sin(t - a) * math.cos(a)
        inside = np.abs(ey) < rw
        d = ex[inside] + np.sqrt(rw**2 - ey[inside] ** 2)
        x, touch = d.max(), ey[inside][d.argmax()]
        wheel.location = (x + 1.2 * (1 - ease(i, 0, 40)), 0, 0)
        wheel.rotation_euler.z = -TAU / 6 * 8 * i / 72
        fly(i, (x - rw, touch, 0), (0.25, -1, 0.15))
        s.orbit(ease(i, 0, 60), ((0.7, 0, 0), 16, -30, 40), ((1.1, 0, 0), 12.5, 6, 46), 50)

    return pose


class Strain:
    """A running strain-wave set. The cup's mesh is bent anew for each angle."""

    def __init__(self, s, parent=None, ring=True, cut=(0, TAU)):
        self.parent = root = parent or empty("set")
        self.wave = empty("wave", root)
        ellipse_disc(CAM_A - 0.26, CAM_B - 0.26, 0.05, 0.65, s.dark, self.wave, 0.4)
        self.balls = [ball(0.075, s.steel, root) for _ in range(23)]
        self.races = [ellipse_disc(CAM_A - 0.2, CAM_B - 0.2, 0.1, 0.6, s.steel, self.wave, 1.55)]
        self.length = 2.6
        self.cup = tooth_ring(CUP_TEETH, R - 0.055, R + 0.005, R - 0.115, 0, 0.8, s.enamel, root)
        wall = lathe([(R - 0.055, 0.8), (R - 0.055, 2.4), (R - 0.12, 2.55), (0.7, 2.6), (0.7, 2.45), (R - 0.2, 2.42), (R - 0.135, 2.3), (R - 0.135, 0.8)], s.steel, root, 160)
        self.soft = []
        for obj in (self.cup, wall):
            co = np.empty(len(obj.data.vertices) * 3)
            obj.data.vertices.foreach_get("co", co)
            co = co.reshape(-1, 3)
            self.soft.append((obj, np.hypot(co[:, 0], co[:, 1]), np.arctan2(co[:, 1], co[:, 0]), co[:, 2].copy()))
        if ring:
            self.ring = empty("ring", root)
            tooth_ring(RING_TEETH, R + 0.045, R - 0.015, 3.0, 0, 0.8, s.satin, self.ring)
            for k in range(12):
                a = TAU * k / 12
                lathe(tube(0, 0.13, -0.004, 0.01, 0.003), s.rubber, self.ring, 24, at=(2.62 * math.cos(a), 2.62 * math.sin(a), 0))

    def turn(self, angle, twist=0.0):
        self.wave.rotation_euler.z = angle
        lift = 0.052
        back = -angle * 2 / CUP_TEETH + twist
        for obj, r, a, z in self.soft:
            k = lift * np.clip((2.4 - z) / 2.4, 0, 1)
            spun = a + back
            d = r + k * np.cos(2 * (spun - angle))
            w = spun - k / R * 0.5 * np.sin(2 * (spun - angle))
            obj.data.vertices.foreach_set("co", np.column_stack([d * np.cos(w), d * np.sin(w), z]).ravel())
            obj.data.update()
        for k, b in enumerate(self.balls):
            a = TAU * k / 23 + angle * 0.48
            e = R - 0.215 + 0.052 * math.cos(2 * (a - angle))
            b.location = (e * math.cos(a), e * math.sin(a), 0.05)


@clip("strain-wave-assembly", 156, 72)
def assemble(s):
    root = empty("root", rot=(math.radians(180), 0, 0))
    lead = empty("lead", root)
    st = Strain(s, lead)
    disc(0.38, -0.5, 0.65, s.steel, st.wave)
    s.mark("wave", (0.9, 0.6, 0.0), st.wave)
    s.mark("cup", (R - 0.05, 0, 1.4), lead)
    s.mark("ring", (-2.6, 0.9, 0.0), st.ring)
    s.light(O, 9, (13, 20, 20, 7))

    def pose(i):
        k = 1 - ease(i, 24, 78)
        a = math.pi * max(0, i - 84) / 72
        st.turn(a)
        st.wave.location.z = -3.0 * k
        for b in st.balls:
            b.location.z = 0.05 - 3.0 * k
        st.ring.location.z = -1.5 * k
        for obj, *_ in st.soft:
            obj.location.z = 1.0 * k
        s.orbit(ease(i, 0, 84), ((0, 0, 0.2), 17, -40, 20), ((0, 0, -0.2), 12, -10, 52), 50)

    return pose


@clip("strain-wave-testing", 132, 72)
def twist(s):
    root = empty("root", rot=(math.pi / 2, 0, 0))
    st = Strain(s, root)
    box((7.4, 1.0, 0.9), (0, -3.4, 0.4), s.frame, root, 0.08)
    box((1.6, 0.8, 0.8), (0, -2.8, 0.4), s.frame, root, 0.06)
    disc(0.38, -1.4, 0.65, s.dark, st.wave)
    box((1.3, 1.0, 0.35), (0, 0, -1.1), s.black, root, 0.06)
    out = empty("out", root)
    disc(1.5, 2.6, 2.9, s.steel, out, 0.04)
    box((8.4, 0.42, 0.24), (0, 0, 3.05), s.enamel, out, 0.05)
    for x in (-3.9, 3.9):
        disc(0.42, 2.7, 3.4, s.dark, out, 0.05, 48, (x, 0, 0))
    # Flip the set so the output arm faces the viewer.
    root.rotation_euler = (math.pi / 2, 0, 0)
    root.scale = (1, 1, -1)
    s.mark("arm", (-2.7, 0, 3.2), out)
    s.mark("lock", (0.5, 0.4, -1.2), root)
    s.light(O, 10, (13, 19, 19, 8))

    def pose(i):
        w = math.radians(9) * math.sin(TAU * i / 72)
        st.turn(0.6)
        out.rotation_euler.z = w
        s.orbit(ease(i, 0, 60), ((0, 0, -0.4), 20, -46, 16), ((0, 0, -0.6), 18, -24, 12), 50)

    return pose
