"""The hero joint: inside a robot, taken apart, compared, put together and tested.

Sizes follow the site's strain-wave cobot joint case (one unit is 10 mm). The inside is our
own typical layout, not a maker's drawing.
"""

import math

import bpy
from mathutils import Vector

from meshes import TAU, ball, box, disc, ellipse_disc, empty, lathe, tooth_ring, tube
from robots import DRIVES, robot, seat
from scenes_gear import RING_TEETH, R, Strain
from scenes_motor import lamination, windings
from studio import CYAN, clip, ease, material, mix, show, tint

O = (0, 0, 0)
FULL = (0, TAU)
TALL = (0, 0, 7.7)  # middle of the standing robot
OPEN = (math.radians(-10), math.radians(200))  # the housing cut for assembly shots, seen from -y

# Where each part goes in the exploded view, along the joint's own axis.
SPREAD = {"cover": -9.6, "board": -8.3, "encoder": -7.2, "brake": -5.4, "housing": 0, "stator": 6.6, "rotor": 9.3, "ring": 13.0, "wave": 14.6, "cup": 15.4, "bearing": 18.4, "flange": 19.6}


class Joint:
    def __init__(self, s, parent, arc=FULL, skin=None):
        self.parts = {k: empty(k, parent) for k in SPREAD}
        p, black = self.parts, skin or s.black
        cut = s.cutface
        # Housing: a ribbed tube with a flange at the output end.
        h = p["housing"]
        lathe([(4.14, -3.75), (4.4, -3.75), (4.5, -3.65), (4.5, 2.3), (4.42, 2.4), (4.14, 2.4), (4.14, 0.55), (4.02, 0.55), (4.02, -0.85), (4.14, -0.85)], black, h, 160, arc, cut=cut)
        for k in range(36):
            a = TAU * (k + 0.5) / 36
            if arc[0] <= a <= arc[1] - 0.02:
                box((0.22, 0.12, 2.5), (4.56 * math.cos(a), 4.56 * math.sin(a), -2.1), black, h, 0.04).rotation_euler.z = a
        lathe(tube(4.49, 4.53, 0.2, 0.42, 0.01), s.enamel, h, 160, arc)
        # Rear cover.
        lathe([(0.9, -4.25), (4.25, -4.25), (4.5, -4.05), (4.5, -3.8), (0.9, -3.8)], black, p["cover"], 160)
        for k in range(12):
            a = TAU * k / 12
            lathe([(0, -4.3), (0.17, -4.3), (0.17, -4.2), (0, -4.2)], s.steel, p["cover"], 24, at=(4.0 * math.cos(a), 4.0 * math.sin(a), 0))
        # Driver board.
        b = p["board"]
        lathe(tube(1.0, 3.0, -3.55, -3.4, 0.01), s.board, b, 128)
        box((0.9, 0.9, 0.14), (-2.0, 0, -3.62), s.black, b, 0.02)
        for k in range(6):
            a = -0.95 + 0.38 * k
            box((0.45, 0.4, 0.12), (2.1 * math.cos(a), 2.1 * math.sin(a), -3.61), s.black, b, 0.02).rotation_euler.z = a
        for k in range(9):
            a = 1.7 + 0.18 * k
            box((0.2, 0.12, 0.1), (2.65 * math.cos(a), 2.65 * math.sin(a), -3.6), s.wire, b, 0.01).rotation_euler.z = a
        # Encoder: a ring of written poles on a hub.
        e = p["encoder"]
        lathe(tube(0.8, 1.35, -3.35, -3.1, 0.02), s.satin, e, 96)
        for k in range(32):
            a = TAU * k / 32
            lathe(tube(1.35, 1.6, -3.35, -3.1, 0.004), s.enamel if k % 2 else s.black, e, 4, (a, a + TAU / 32))
        # Brake.
        lathe(tube(0.82, 2.0, -3.0, -2.55, 0.04), s.dark, p["brake"], 128)
        lathe(tube(0.82, 1.9, -2.5, -2.4, 0.02), s.copper, p["brake"], 128)
        # Motor.
        lamination(-2.25, -0.95, s.lam, p["stator"], 4.0, 2.7, 3.62)
        windings(s, p["stator"], -2.25, -0.95, 3.58, 2.88)
        r = p["rotor"]
        lathe(tube(2.08, 2.3, -2.3, -0.9, 0.02), s.dark, r, 160)
        lathe([(0.8, -1.75), (2.1, -1.75), (2.1, -1.5), (0.8, -1.5)], s.satin, r, 128)
        lathe(tube(0.62, 0.8, -3.7, 2.35, 0.03), s.steel, r, 96)
        for k in range(20):
            a = TAU * k / 20
            lathe(tube(2.3, 2.6, -2.25, -0.95, 0.03), s.nickel, r, 8, (a + 0.02, a + TAU / 20 - 0.02))
        # Gear.
        ring = p["ring"]
        tooth_ring(RING_TEETH, R + 0.045, R - 0.015, 3.0, -0.3, 0.5, s.satin, ring)
        lathe(tube(3.0, 4.0, -0.3, 0.5, 0.04), black, ring, 160)
        for k in range(12):
            a = TAU * k / 12
            lathe(tube(0, 0.14, -0.33, 0.52, 0.01), s.steel, ring, 24, at=(3.5 * math.cos(a), 3.5 * math.sin(a), 0))
        w = p["wave"]
        ellipse_disc(1.68, 1.52, -0.22, 0.42, s.dark, w, 0.82)
        ellipse_disc(1.74, 1.58, -0.18, 0.38, s.steel, w, 1.5)
        for k in range(23):
            a = TAU * k / 23
            d = R - 0.215 + 0.052 * math.cos(2 * a)
            ball(0.075, s.steel, w, (d * math.cos(a), d * math.sin(a), -0.2))
        self.strain = Strain(s, p["cup"], ring=False)
        self.strain.wave.location.z = 40  # the cup is drawn alone; its wave generator is the part above
        for o in (*self.strain.balls, *self.strain.wave.children):
            o.hide_render = True
            o.scale = (0, 0, 0)
        self.strain.turn(0)
        for obj, *_ in self.strain.soft:
            obj.location.z = -0.3
        # Output bearing and flange.
        lathe(tube(2.95, 3.4, 1.2, 2.0, 0.04), s.steel, p["bearing"], 160)
        lathe(tube(2.4, 2.75, 1.2, 2.0, 0.04), s.steel, p["bearing"], 160)
        for k in range(30):
            a = TAU * k / 30
            box((0.19, 0.2, 0.44), (2.85 * math.cos(a), 2.85 * math.sin(a), 1.6), s.enamel, p["bearing"], 0.03).rotation_euler.z = a
        f = p["flange"]
        lathe([(0.9, 2.32), (3.9, 2.32), (3.95, 2.38), (3.95, 2.62), (3.6, 2.8), (0.9, 2.8)], s.alu, f, 160)
        for k in range(8):
            a = TAU * k / 8
            lathe(tube(0, 0.18, 2.77, 2.83, 0.01), s.black, f, 24, at=(2.6 * math.cos(a), 2.6 * math.sin(a), 0))

    def spread(self, k):
        for i, name in enumerate(SPREAD):
            u = k(i, name) if callable(k) else k
            self.parts[name].location.z = SPREAD[name] * u

    def label(self, s):
        for name, at in {
            "cover": (0, -4.4, -4.0),
            "board": (0, -2.9, -3.5),
            "encoder": (0, -1.6, -3.2),
            "brake": (0, -2.0, -2.8),
            "housing": (0, -4.5, -0.4),
            "stator": (0, -4.0, -1.6),
            "rotor": (0, -2.6, -1.6),
            "ring": (0, -4.0, 0.1),
            "wave": (0, -1.7, 0.1),
            "cup": (0, -2.0, 1.2),
            "bearing": (0, -3.4, 1.6),
            "flange": (0, -3.9, 2.5),
        }.items():
            s.mark(name, at, self.parts[name])


def bodies(s):
    shell = material("shell", (0.62, 0.63, 0.64), 0.0, 0.38, None, 0.3)
    dark = material("limb", (0.03, 0.031, 0.034), 0.0, 0.45, None, 0.2)
    drive = material("drive", CYAN, 0.0, 0.3, None, 0.6, CYAN, 0.35)
    visor = material("visor", (0.012, 0.012, 0.013), 0.0, 0.65)
    return {"shell": shell, "dark": dark, "joint": drive, "metal": s.satin, "glass": visor, "rubber": s.rubber}


def fade(mats, alpha):
    for name in ("shell", "dark", "glass"):
        mats[name].node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = alpha


def fit_drives(s, kind, links, mat, root, skip=()):
    for name, *_ in DRIVES[kind]:
        if name in skip:
            continue
        at, rot, r, length = seat(kind, links, name)
        e = empty("drive", root, at, rot)
        h = length / 2
        lathe(tube(0, r, -h, h, 0.03), mat, e, 64)
        lathe(tube(0, r * 0.72, h, h + 0.05, 0.01), s.satin, e, 48)


@clip("robot", 156)
def whole(s):
    mats, root = bodies(s), empty("robot")
    links = robot("humanoid", mats, root)
    fit_drives(s, "humanoid", links, mats["joint"], root)
    knee = seat("humanoid", links, "left_knee_link")[0]
    s.mark("knee", knee + Vector((0.3, 0, 0)))
    s.mark("shoulder", seat("humanoid", links, "left_shoulder_pitch_link")[0])
    s.light((0, 0, 6.6), 14, (13, 19, 19, 7))

    def pose(i):
        fade(mats, mix(1, 0.13, ease(i, 60, 110)))
        # The robot faces +x, so the viewer stands in front and to its left.
        s.orbit(ease(i, 0, 150), ((0, 0, 7.7), 44, 128, 6), (TALL, 38, 108, 4), 60)

    return pose


@clip("arm", 120)
def yam(s):
    mats, root = bodies(s), empty("arm")
    links = robot("robot_arm", mats, root)
    fit_drives(s, "robot_arm", links, mats["joint"], root)
    s.mark("shoulder", seat("robot_arm", links, "link_2")[0])
    s.mark("elbow", seat("robot_arm", links, "link_3")[0])
    s.light((1.5, 0, 2), 8, (13, 19, 19, 7))

    def pose(i):
        fade(mats, mix(1, 0.13, ease(i, 30, 80)))
        s.orbit(ease(i, 0, 118), ((1.6, 0, 2.7), 21, 24, 16), ((1.7, 0, 2.7), 17, 4, 12), 60)

    return pose


@clip("takeapart", 150)
def apart(s):
    """Every link leaves until only the left knee drive remains, then it turns into the joint."""
    mats, root = bodies(s), empty("robot")
    links = robot("humanoid", mats, root)
    knee, rot, r, _ = seat("humanoid", links, "left_knee_link")
    others = {}
    for name, *_ in DRIVES["humanoid"]:
        if name == "left_knee_link":
            continue
        at, turn, rr, length = seat("humanoid", links, name)
        e = empty("drive", links[name][0], at, turn)
        lathe(tube(0, rr, -length / 2, length / 2, 0.03), mats["joint"], e, 64)
        others[name] = e
    skin = material("skin", CYAN, 0.0, 0.42, None, 0.25)
    hero = empty("hero", None, knee, rot)
    hero.scale = [r / 4.5] * 3
    joint = Joint(s, hero, skin=skin)
    joint.spread(0)
    moves = []
    for name, (link, here) in links.items():
        c = here.translation * 10
        away = c - knee
        if name == "left_knee_link":
            away = Vector((0.2, 0.3, -1))
        elif name == "left_hip_yaw_link":
            away = Vector((-0.1, 0.4, 1))
        order = min(1, (c - knee).length / 8)
        moves.append((link, away.normalized() * 16, order))
    s.mark("joint", knee)
    s.light(knee, 12, (13, 19, 19, 7))

    def pose(i):
        fade(mats, 0.13)
        for link, way, order in moves:
            u = ease(i, 14 + 34 * (1 - order), 74 + 34 * (1 - order))
            link.location = way * u**1.6
            show(link, u < 0.995)
        k = ease(i, 96, 146)
        tint(skin, [mix(a, b, k) for a, b in zip(CYAN, (0.022, 0.023, 0.025))])
        z = ease(i, 40, 146)
        s.light(Vector((0, 0, 6.6)).lerp(knee, z), mix(14, 0.95, z), (13, 19, 19, 7))
        # The aim closes in with the distance, so the knee stays in frame.
        dist = 38 * (2.3 / 38) ** z
        aim = knee.lerp(Vector(TALL), (dist - 2.3) / (38 - 2.3))
        s.orbit(0, (aim, dist, mix(108, 145, z), mix(4, 16, z)), None, 60)

    return pose


def lying(s, **kw):
    """The joint on its side, output to the right."""
    root = empty("joint", rot=(0, math.pi / 2, 0))
    j = Joint(s, root, **kw)
    j.label(s)
    return j


WIDE = ((3.6, 0, 0), 70, -22, 20)


@clip("explode", 156)
def explode(s):
    j = lying(s)
    s.light((3, 0, 0), 17, (15, 20, 20, 7))

    def pose(i):
        # Outer parts leave first, as a mechanic would take them off.
        order = {"cover": 0, "flange": 0, "board": 1, "bearing": 1, "encoder": 2, "cup": 2, "brake": 3, "wave": 3, "ring": 4, "rotor": 5, "stator": 6, "housing": 6}
        j.spread(lambda _, n: ease(i, 10 + 8 * order[n], 84 + 9 * order[n]))
        s.orbit(ease(i, 0, 146), ((-0.6, 0, 0), 27, -38, 20), WIDE, 60)

    return pose


@clip("joint-turn", 72)
def still(s):
    """The finished joint, a slow walk round it."""
    lying(s).spread(0)
    s.light(O, 11, (14, 20, 20, 7))

    def pose(i):
        s.orbit(ease(i, 0, 71), ((-0.5, 0, 0), 27, 42, 18), ((-0.5, 0, 0), 24, 30, 16), 60)

    return pose


def halves(objs):
    """Cut every mesh at the plane y = 0. Returns (back, front) empties."""
    knife = {}
    out = []
    bpy.context.view_layer.update()
    for sign, name in ((1, "back"), (-1, "front")):
        e = empty(name)
        cutter = box((60, 30, 60), (0, sign * 15, 0), None, None, 0)
        cutter.hide_render = True
        cutter.display_type = "WIRE"
        knife[sign] = cutter
        for obj in objs:
            half = obj.copy()
            half.data = obj.data.copy()
            bpy.context.scene.collection.objects.link(half)
            half.parent = None
            half.data.transform(obj.matrix_world)
            half.matrix_world.identity()
            half.parent = e
            ys = [v.co.y * sign for v in half.data.vertices]
            half.hide_render = not ys or max(ys) < 0
            if half.hide_render or min(ys) > 0:
                continue
            for m in list(half.modifiers):
                half.modifiers.remove(m)
            mod = half.modifiers.new("cut", "BOOLEAN")
            mod.operation, mod.object, mod.solver = "INTERSECT", cutter, "EXACT"
            mod.use_self = False
        out.append(e)
    return out


SUN, PLANET, OUTER = 18, 18, 54  # ratio 1 + 54/18 = 4


def planetary(s, root):
    p = 0.733
    sun, carrier = empty("sun", root), empty("carrier", root)
    tooth_ring(SUN, p - 0.09, p + 0.07, 0.4, 0, 0.8, s.dark, sun).rotation_euler.z = -math.pi / SUN
    disc(0.36, -1.3, 1.3, s.steel, sun)
    tooth_ring(OUTER, 3 * p + 0.09, 3 * p - 0.07, 3.0, 0, 0.8, s.satin, root).rotation_euler.z = -math.pi / OUTER
    planets = []
    for k in range(3):
        a = TAU * k / 3
        e = empty("planet", carrier, (2 * p * math.cos(a), 2 * p * math.sin(a), 0), (0, 0, a))
        tooth_ring(PLANET, p - 0.09, p + 0.07, 0.24, 0, 0.8, s.steel, e)
        disc(0.22, -0.5, 0.95, s.brass, e)
        planets.append((e, a))
    lathe(tube(0.45, 2.1, -0.55, -0.15, 0.04), s.dark, carrier, 128)
    lathe(tube(2.25, 3.0, -0.8, 0, 0.03), s.satin, root, 128)

    def turn(a):
        sun.rotation_euler.z = a
        carrier.rotation_euler.z = a / 4
        for e, at in planets:
            e.rotation_euler.z = at - 0.75 * a

    return turn


def pair(s):
    left, right = empty("left", at=(-3.9, 0, 0)), empty("right", at=(3.9, 0, 0))
    turn = planetary(s, left)
    flip = empty("flip", right, (0, 0, 0.8), (math.pi, 0, 0))
    strain = Strain(s, flip)
    disc(0.36, -1.0, 1.3, s.steel, strain.wave)
    s.mark("planetary", (-2.5, -0.8, 0.7), left)
    s.mark("strain", (0, -1.88, 0.7), right)
    s.mark("sun", (0.3, -0.42, 0.8), left)
    s.mark("planet", (1.4 * math.cos(TAU / 3), 1.4 * math.sin(TAU / 3), 0.9), left)
    s.mark("cup", (0, 1.95, 0.4), right)
    s.mark("wave", (0.9, 0, 0.75), right)
    s.mark("wall", (1.95, 0, -0.9), right)
    return turn, strain


@clip("versus", 168, 48)
def versus(s):
    turn, strain = pair(s)
    s.light(O, 11, (13, 20, 20, 8))
    spin = lambda i: TAU * 2 * (i / 48)  # noqa: E731

    def pose(i):
        turn(spin(i))
        strain.turn(-spin(i))
        s.orbit(ease(i, 0, 110), (O, 28, -8, 42), ((0, 0, 0.1), 25, 0, 38), 55)

    return pose


@clip("cut", 120)
def cut(s):
    """Both gears split at the same plane; the near halves leave together."""
    turn, strain = pair(s)
    turn(0)
    strain.turn(0)
    solid = [o for o in bpy.context.scene.objects if o.type == "MESH" and not o.hide_render]
    back, front = halves(solid)
    for o in solid:
        o.hide_render = True
    assert back
    s.light(O, 11, (13, 20, 20, 9))

    def pose(i):
        u = ease(i, 14, 84)
        front.location = (0, -9.0 * u, -3.2 * u * u)
        show_front = u < 0.985
        for o in front.children:
            if "cut" in o.modifiers or o.get("on", not o.hide_render):
                o["on"] = True
                o.hide_render = not show_front
        s.orbit(ease(i, 0, 118), ((0, 0, 0.1), 25, 0, 38), ((0, 0, -0.3), 23, 0, 20), 55)

    return pose


@clip("mesh-close", 120, 72)
def mesh_close(s):
    """The two tooth rings where they meet. Half a turn of the oval moves the cup by one tooth."""
    root = empty("flip", None, (0, 0, 0.8), (math.pi, 0, 0))
    strain = Strain(s, root)
    s.mark("cup", (1.9, -0.45, 0.8))
    s.mark("ring", (2.07, 0.25, 0.8))
    s.mark("oval", (1.2, 0, 0.75))
    s.mark("engaged", (2.0, 0.05, 0.8))
    s.light((1, 0, 0), 9, (14, 20, 20, 9))

    def pose(i):
        strain.turn(-math.pi * (i / 72))
        s.orbit(ease(i, 0, 60), ((0.2, 0, 0.5), 13, 0, 58), ((1.6, 0, 0.7), 5.4, 4, 56), 55, 11)

    return pose


def build(name, frames, start, moves, a, b, loop=0):
    """An assembly shot: `start` parts are in place, `moves` slide in as (part, from z, begin, end)."""

    @clip(name, frames, loop)
    def shot(s):
        j = lying(s, arc=OPEN)
        j.spread(0)
        for p, e in j.parts.items():
            if p not in start and p not in {m[0] for m in moves}:
                show(e, False)
        s.mark("shaft", (0, -0.75, 1.6), j.parts["rotor"])
        s.light(O, 12, (14, 20, 20, 9))

        def pose(i):
            for p, z, t0, t1 in moves:
                j.parts[p].location.z = z * (1 - ease(i, t0, t1))
            s.orbit(ease(i, 0, frames - 10), a, b, 60)

        return pose

    return shot


build("fit-motor", 132, {"housing"}, [("stator", 9, 4, 52), ("rotor", 15, 50, 112)], ((3.6, 0, 0), 48, 32, 20), ((0.6, 0, 0), 29, 20, 24))
build(
    "fit-gear",
    156,
    {"housing", "stator", "rotor"},
    [("ring", 10, 2, 40), ("wave", 11, 30, 68), ("cup", 12, 60, 100), ("bearing", 12, 88, 124), ("flange", 13, 112, 148)],
    ((2.6, 0, 0), 40, 28, 22),
    ((0.6, 0, 0), 30, 18, 24),
)
build(
    "fit-back",
    132,
    {"housing", "stator", "rotor", "ring", "wave", "cup", "bearing", "flange"},
    [("brake", -9, 2, 42), ("encoder", -10, 26, 66), ("board", -11, 54, 94), ("cover", -12, 84, 124)],
    ((-3.0, 0, 0), 40, -30, 22),
    ((-1.2, 0, 0), 30, -22, 24),
)


@clip("joint-test", 144, 72)
def test(s):
    """The finished joint on a stand, swinging a weight on an arm."""
    root = empty("joint", rot=(0, math.pi / 2, 0))
    j = Joint(s, root)
    j.spread(0)
    box((2.6, 7.0, 0.5), (-2.4, 0, -6.6), s.frame, None, 0.08)
    for y in (-1, 1):
        box((1.2, 0.9, 3.2), (-2.4, y * 2.3, -4.9), s.frame, None, 0.08).rotation_euler.x = -y * 0.25
    arm = empty("arm", at=(2.8, 0, 0))
    disc(2.4, 0, 0.35, s.dark, arm, 0.04, 96, None, (0, math.pi / 2, 0))
    box((0.5, 7.2, 1.0), (0.55, -3.4, 0), s.dark, arm, 0.1)
    for y in (-7.0,):
        lathe(tube(0, 1.35, 0.2, 1.8, 0.08), s.steel, arm, 96, at=(0, y, 0), rot=(0, math.pi / 2, 0))
        lathe(tube(1.35, 1.38, 0.9, 1.1, 0.005), s.enamel, arm, 96, at=(0, y, 0), rot=(0, math.pi / 2, 0))
    s.mark("weight", (1.8, -7.0, 0), arm)
    s.mark("joint", (-1.0, -3.6, 2.6))
    s.light((0, -2, 0), 13, (14, 20, 20, 8))

    def pose(i):
        w = 0.42 * math.sin(TAU * i / 72)
        arm.rotation_euler.x = w
        j.parts["flange"].rotation_euler.z = w
        s.orbit(ease(i, 0, 70), ((0, -2.4, -0.8), 42, 62, 16), ((0, -2.6, -0.8), 35, 50, 14), 60)

    return pose
