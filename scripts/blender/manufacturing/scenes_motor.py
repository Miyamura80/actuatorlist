"""The rest of the motor: laminations, windings, resin, housing and board (routes from /bom)."""

import math
import random

from meshes import TAU, add, ball, box, copy, disc, empty, lathe, pipe, pot, rod, tube
from studio import EMBER, clip, ease, glow, material, mix, show

O = (0, 0, 0)
OPEN = (math.radians(-35), math.radians(215))
SLOTS = 24


def lamination(z0, z1, mat, parent=None, ro=2.73, ri=1.8, yoke=2.42, slots=SLOTS, arc=(0, TAU), cut=None):
    """Stator sheet with inward teeth and flared tips."""
    pitch = TAU / slots
    pts = []
    count = round(slots * (arc[1] - arc[0]) / TAU)
    for k in range(count):
        m = arc[0] + pitch * (k + 0.5)
        for a, r in ((-0.5, yoke), (-0.24, yoke), (-0.24, ri + 0.13), (-0.42, ri + 0.07), (-0.42, ri), (0, ri), (0.42, ri), (0.42, ri + 0.07), (0.24, ri + 0.13), (0.24, yoke), (0.5, yoke)):
            pts.append((m + a * pitch, r))
    full = abs(arc[1] - arc[0] - TAU) < 1e-6
    n = len(pts)
    verts = [(r * math.cos(a), r * math.sin(a), z) for z in (z0, z1) for a, r in pts]
    verts += [(ro * math.cos(a), ro * math.sin(a), z) for z in (z0, z1) for a, _ in pts]
    faces = []
    for i in range(n if full else n - 1):
        j = (i + 1) % n
        if pts[i][0] == pts[j][0] and pts[i][1] == pts[j][1]:
            continue
        faces += [(i, n + i, n + j, j), (2 * n + i, 2 * n + j, 3 * n + j, 3 * n + i), (i, j, 2 * n + j, 2 * n + i), (n + i, 3 * n + i, 3 * n + j, n + j)]
    if not full:
        for i in (0, n - 1):
            faces.append((i, n + i, 3 * n + i, 2 * n + i))
    obj = add("lamination", verts, faces, mat, parent, 12)
    if cut and not full:
        obj.data.materials.append(cut)
        for p in obj.data.polygons[-2:]:
            p.material_index = 1
    return obj


def windings(s, parent, z0, z1, ro=2.36, ri=1.96, slots=SLOTS, keep=None):
    """One coil round every tooth, drawn as a stack of wire loops."""
    pitch = TAU / slots
    for k in range(slots):
        m = pitch * (k + 0.5)
        if keep and not keep(m):
            continue
        e = empty("coil", parent, rot=(0, 0, m))
        for j in range(5):
            r = mix(ri + 0.04, ro - 0.04, j / 4)
            w = r * pitch * 0.36
            h0, h1 = z0 - 0.1, z1 + 0.1
            ring = [(r, -w, h0), (r, w, h0), (r, w, h1), (r, -w, h1)]
            pts = []
            for q in range(4):
                a, b, c = ring[q - 1], ring[q], ring[(q + 1) % 4]
                for t in (0.0, 0.5, 1.0):
                    ax, cx = [b[d] + (a[d] - b[d]) * min(1, 0.08 / max(1e-6, math.dist(a, b))) for d in range(3)], [b[d] + (c[d] - b[d]) * min(1, 0.08 / max(1e-6, math.dist(c, b))) for d in range(3)]
                    pts.append(tuple((1 - t) ** 2 * ax[d] + 2 * t * (1 - t) * b[d] + t * t * cx[d] for d in range(3)))
            pipe(pts, 0.05, s.wire, e, True, False)


@clip("lamination-stamping", 120, 48)
def stamp(s):
    box((14, 6.4, 0.03), (0, 0, 0.9), s.satin, None, 0)
    ram = empty("ram")
    lathe(tube(1.8, 2.76, 0, 1.0, 0.03), s.steel, ram, 128)
    box((7, 6.6, 0.7), (0, 0, 1.4), s.dark, ram, 0.08)
    for x in (-3.0, 3.0):
        for y in (-2.8, 2.8):
            rod((x, y, -0.6), (x, y, 5.6), 0.2, s.steel)
    holes = []
    for k in range(3):
        h = lamination(0.917, 0.921, s.black, None)
        holes.append(h)
    lathe(tube(2.8, 3.1, -3.4, -0.3, 0.04), s.frame, None, 128, OPEN, cut=s.cutface)
    for k in range(20):
        lamination(-3.3 + 0.075 * k, -3.3 + 0.075 * k + 0.06, s.nickel)
    fall = [lamination(-0.03, 0.03, s.enamel) for _ in range(2)]
    s.mark("strip", (-4.5, -2.6, 0.92))
    s.mark("sheet", (0.4, -2.6, 0), fall[0])
    s.mark("stack", (0, -2.7, -2.4))
    s.light((0, 0, -0.4), 11, (13, 18, 18, 7))

    def pose(i):
        beat = (i % 24) / 24
        down = ease(beat, 0.05, 0.3) * (1 - ease(beat, 0.4, 0.75))
        ram.location.z = mix(2.6, 0.92, down)
        feed = 5.9 * ease(beat, 0.62, 0.98)
        for k, h in enumerate(holes):
            h.hide_render = k == 0 and beat < 0.3
            h.location.x = 5.9 * k + feed
        for k, f in enumerate(fall):
            u = beat - 0.28
            f.hide_render = k > 0 or u < 0
            f.location.z = max(-1.78, 0.9 - 11 * max(0, u) ** 2)
        s.orbit(ease(i, 0, 72), ((0, 0, -0.4), 22, -34, 26), ((0, 0, -0.7), 17.5, -14, 16), 50)

    return pose


@clip("winding", 132)
def wind(s):
    """Needle winding on an open segment of three teeth."""
    root = empty("seg", at=(-6.4, 0, 0))
    arc = (math.radians(-22.5), math.radians(22.5))
    k = 3.0
    body = empty("body", root)
    body.scale = (k, k, k)
    lamination(-0.45, 0.45, s.lam, body, slots=SLOTS, arc=arc)
    body.rotation_euler.z = math.pi
    body.location.x = 2 * 2.2 * k - 0.4
    pitch, loops = TAU / SLOTS, []
    centre = root.location.x + body.location.x
    turns = 9
    for t in (-1, 0, 1):
        ang = math.pi + t * pitch
        for lay in range(2):
            for j in range(turns):
                r = k * mix(1.99, 2.36, (j if lay == 0 else turns - 1 - j) / (turns - 1))
                w = r * pitch * 0.255 + 0.1 + 0.13 * lay
                h = 0.45 * k + 0.12 + 0.13 * lay
                pts = []
                for q in range(24):
                    b = TAU * q / 24
                    c, d = math.cos(b), math.sin(b)
                    y = w * math.copysign(min(1, abs(c) ** 0.35), c)
                    z = h * math.copysign(min(1, abs(d) ** 0.35), d)
                    pts.append((centre + r * math.cos(ang) - y * math.sin(ang), r * math.sin(ang) + y * math.cos(ang), z))
                loops.append((pipe(pts, 0.062, s.wire, None, True), ang, r, w, h))
    needle = empty("needle")
    lathe(tube(0.04, 0.11, 0, 2.4, 0.02), s.steel, needle, 32, rot=(0, math.pi / 2, 0))
    lathe(tube(0.0, 0.3, 2.2, 3.6, 0.05), s.black, needle, 48, rot=(0, math.pi / 2, 0))
    s.mark("needle", (1.6, 0, 0.1), needle)
    s.mark("tooth", (centre - 1.9 * k, 0, 1.4))
    s.mark("coil", (centre + 2.2 * k * math.cos(math.pi - pitch), 2.2 * k * math.sin(math.pi + pitch), 1.6))
    s.light((0, 0, 0), 9.5, (13, 19, 19, 9))
    n = len(loops)

    def pose(i):
        done = min(n, max(0, (i - 6) / 108 * n))
        cur = min(n - 1, int(done))
        for j, (lp, *_) in enumerate(loops):
            lp.hide_render = j >= done
        _, ang, r, w, h = loops[cur]
        a = TAU * i / 8
        y, z = (w + 0.1) * math.cos(a), (h + 0.16) * math.sin(a)
        back = 2.4 * ease(i, 114, 126)
        needle.location = (centre + r * math.cos(ang) - y * math.sin(ang) + back, r * math.sin(ang) + y * math.cos(ang), z)
        s.orbit(ease(i, 0, 120), ((0.4, 0, 0), 17, 62, 24), ((0.4, 0, 0), 14, 40, 28), 50)

    return pose


@clip("impregnation", 120)
def resin(s):
    lathe(pot(3.6, 4.4, 0.14), s.satin, at=(0, 0, -2.4), arc=OPEN, cut=s.cutface)
    lathe([(0, 2.05), (3.7, 2.05), (3.7, 2.3), (1.8, 2.75), (0, 2.85)], s.satin, arc=OPEN, cut=s.cutface)
    pipe([(1.2, 0.8, 2.6), (1.2, 0.8, 3.4), (2.4, 0.8, 3.9), (4.6, 0.8, 3.9)], 0.16, s.steel)
    disc(0.5, 0, 0.18, s.black, at=(-1.4, 0.2, 2.85), rot=(0.5, 0, 0))
    part = empty("stator")
    lamination(-0.8, 0.8, s.lam, part)
    windings(s, part, -0.8, 0.8)
    for x in (-1, 0, 1):
        rod((2.2 * math.sin(x * 2.1), 2.2 * math.cos(x * 2.1), -2.3), (2.2 * math.sin(x * 2.1), 2.2 * math.cos(x * 2.1), -0.8), 0.1, s.dark)
    pool = lathe([(0, 0), (3.44, 0), (3.44, 1), (0, 1)], s.liquid, arc=(math.radians(-34), math.radians(214)))
    gas = ball(0.07, s.nickel)
    rng = random.Random(4)
    fizz = [(copy(gas), rng.uniform(0, TAU), rng.uniform(1.8, 2.7), rng.random()) for _ in range(80)]
    gas.hide_render = True
    s.mark("stator", (-0.6, -2.7, 0.4))
    s.mark("resin", (2.6, -1.5, -1.6))
    s.mark("vacuum", (2.4, -0.9, 2.65))
    s.light(O, 10.5, (13, 19, 19, 8))

    def pose(i):
        level = mix(-2.2, 1.3, ease(i, 26, 88))
        pool.location.z, pool.scale.z = -2.26, max(0.01, level + 2.26)
        # Only the back of the tank is filled in front, so the stator stays in view.
        for g, a, r, ph in fizz:
            u = (i / 24 + ph) % 1
            g.location = (r * math.cos(a), r * math.sin(a), mix(-0.8, 1.9, u))
            g.hide_render = not 30 < i < 100 or g.location.z > 1.9 or g.location.z < level - 0.6
        s.orbit(ease(i, 0, 110), ((0, 0, 0.5), 21, -28, 20), ((0, 0, 0.3), 17, -4, 22), 50)

    return pose


@clip("housing-casting", 132)
def cast(s):
    skin = material("casting", (0.8, 0.81, 0.82), 0.85, 0.42, ("noise", 50, 0.1), 0, EMBER, 0)
    part = empty("part", rot=(0, math.pi / 2, 0))
    lathe([(1.0, -1.6), (2.0, -1.6), (2.05, -1.55), (2.05, 1.5), (2.3, 1.55), (2.3, 1.8), (1.86, 1.8), (1.86, -1.4), (1.0, -1.4)], skin, part, 128)
    for k in range(20):
        a = TAU * k / 20
        box((0.34, 0.07, 2.8), (2.17 * math.cos(a), 2.17 * math.sin(a), 0), skin, part, 0.02).rotation_euler.z = a
    for k in range(6):
        a = TAU * k / 6
        lathe(tube(0.06, 0.2, 1.3, 1.82, 0.02), skin, part, 24, at=(2.22 * math.cos(a), 2.22 * math.sin(a), 0))
    halves = []
    for sgn in (-1, 1):
        e = empty("die")
        d = empty("d", e, rot=(0, math.pi / 2 * sgn, 0))
        # A block with a round cavity, built as a ring so the inside shows when it opens.
        lathe([(2.45, 0), (4.4, 0), (4.4, 2.6), (0, 2.6), (0, 2.0), (2.45, 2.0)], s.dark, d, 4, (math.pi / 4, math.pi / 4 + TAU))
        lathe([(2.42, 0.02), (2.7, 0.02), (2.7, 2.05), (2.42, 2.05)], s.satin, d, 128)
        halves.append((e, sgn))
    s.mark("die", (2.6, -2.0, 1.6), halves[1][0])
    s.mark("part", (0, -2.2, 0.6))
    s.light(O, 11, (13, 19, 19, 8))

    def pose(i):
        gap = 3.6 * ease(i, 34, 82)
        for e, sgn in halves:
            e.location.x = sgn * gap
        glow(skin, 0.7 * (1 - ease(i, 44, 112)))
        part.rotation_euler = (math.radians(70) * ease(i, 40, 130), math.pi / 2, 0)
        s.orbit(ease(i, 0, 110), (O, 24, -30, 20), ((0, 0, 0.1), 19, -26, 16), 50)

    return pose


@clip("board-assembly", 132)
def board(s):
    root = empty("board", rot=(0, 0, 0.2))
    lathe(tube(0.5, 3.1, -0.07, 0.07, 0.01), s.board, root, 160)
    trace = material("trace", (0.05, 0.14, 0.14), 0.2, 0.35)
    rng = random.Random(5)
    for k in range(46):
        a = rng.uniform(0, TAU)
        r0, r1 = rng.uniform(0.7, 1.6), rng.uniform(1.8, 2.9)
        b = a + rng.uniform(-0.3, 0.3)
        pipe(
            [(r0 * math.cos(a), r0 * math.sin(a), 0.072), (0.5 * (r0 + r1) * math.cos(a), 0.5 * (r0 + r1) * math.sin(a), 0.072), (r1 * math.cos(b), r1 * math.sin(b), 0.072)],
            0.012,
            trace,
            root,
            smooth=False,
        )
    solder = material("solder", (0.75, 0.76, 0.78), 1.0, 0.3, None, 0, EMBER, 0)
    chips = []

    def chip(x, y, w, d, h, mat, turn=0.0, pins=0):
        e = empty("chip", root, (x, y, 0), (0, 0, turn))
        box((w, d, h), (0, 0, 0.1 + h / 2), mat, e, 0.02)
        for q in range(pins):
            for side in (-1, 1):
                u = -w / 2 + w * (q + 0.5) / pins
                box((w / pins * 0.5, 0.16, 0.05), (u, side * (d / 2 + 0.05), 0.11), s.nickel, e, 0.005)
        pad = box((w * 0.92, d + 0.3, 0.012), (x, y, 0.076), solder, root, 0)
        pad.rotation_euler.z = turn
        chips.append(e)

    chip(-1.6, 0.2, 1.1, 1.1, 0.2, s.black, 0, 10)
    for k in range(6):
        a = -0.95 + 0.38 * k
        chip(2.1 * math.cos(a), 2.1 * math.sin(a), 0.55, 0.5, 0.18, s.black, a + math.pi / 2, 4)
    chip(-0.4, 1.8, 0.7, 0.5, 0.18, s.black, 0, 6)
    chip(-0.4, -1.9, 0.8, 0.55, 0.2, s.black, 0, 7)
    for k in range(10):
        a = 1.6 + 0.19 * k
        chip(2.75 * math.cos(a), 2.75 * math.sin(a), 0.2, 0.12, 0.1, s.wire, a + math.pi / 2)
    for k in range(3):
        a = -2.4 + 0.45 * k
        chip(2.3 * math.cos(a), 2.3 * math.sin(a), 0.42, 0.42, 0.45, s.dark, a)
    s.mark("power", (2.1, 0.1, 0.3), root)
    s.mark("brain", (-1.6, -0.3, 0.3), root)
    s.light(O, 9, (12, 18, 18, 7))

    def pose(i):
        for k, e in enumerate(chips):
            u = ease(i, 6 + 2.2 * k, 26 + 2.2 * k)
            e.location.z = 2.6 * (1 - u)
            show(e, u > 0.02)
        glow(solder, 1.6 * ease(i, 84, 98) * (1 - ease(i, 106, 128)))
        s.orbit(ease(i, 0, 120), (O, 17, -34, 34), (O, 11, 6, 44), 50)

    return pose
