"""Pose and render the clips of the Aster coil explainer.

    python scene.py OUT_DIR CLIP [--frames A,B,C] [--scale 100] [--samples 8]
    python scene.py OUT_DIR CLIP --blend FILE   # keyframed .blend, no render

Needs the `bpy` wheel (Blender as a Python module). Each clip is a pure function
of t in [0, 1], so frames can be rendered in any order and resumed.
"""

import argparse
import json
import math
import pathlib
import sys
import time

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import parts as P  # noqa: E402
from outcomes import Outcomes  # noqa: E402
from parts import ease, mix  # noqa: E402
from tradeoffs import Tradeoffs  # noqa: E402

FRAMES = {"drone": 150, "wrap": 120, "hero": 24, "explode": 96, "dive": 60, "gaps": 1, "swap": 72, "make": 216, "heat": 1, "alu": 36, "metals": 60}
FRAMES |= {"loss": 96, "joints": 120, "coating": 72, "tooling": 96, "layout": 72, "warm": 48}
FRAMES |= {"crash": 96, "fail": 96, "ripple": 144, "lift": 72}
SLOT = math.pi / P.TEETH  # turns the stator so one slot sits at the top of frame


class Film(Tradeoffs, Outcomes):
    def __init__(self, scale, samples):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.scene = s = bpy.context.scene
        s.render.engine = "CYCLES"
        s.cycles.samples = samples
        s.cycles.use_denoising = True
        s.cycles.denoising_quality = "FAST"
        s.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        s.cycles.max_bounces = 5
        s.cycles.diffuse_bounces = 2
        s.cycles.glossy_bounces = 3
        s.cycles.sample_clamp_indirect = 3
        s.cycles.seed = 7
        s.render.resolution_x, s.render.resolution_y = 1600, 900
        s.render.resolution_percentage = scale
        s.render.use_persistent_data = True
        s.view_settings.view_transform = "AgX"
        s.view_settings.look = "AgX - Medium High Contrast"
        world = bpy.data.worlds.new("w")
        world.use_nodes = True
        world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
        s.world = world
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        s.collection.objects.link(cam)
        s.camera = self.cam = cam
        self.lights = {}
        for name, size, size_y in (("key", 6, 3), ("left", 1.2, 9), ("right", 1.2, 9), ("fill", 8, 8)):
            data = bpy.data.lights.new(name, "AREA")
            data.shape, data.size, data.size_y = "RECTANGLE", size, size_y
            self.lights[name] = bpy.data.objects.new(name, data)
            s.collection.objects.link(self.lights[name])
        self.materials()
        self.labels = {}

    def materials(self):
        m = P.material
        self.black = m("cast black", (0.018, 0.019, 0.021), 0.0, 0.42, ("noise", 90, 0.12), 0.25)
        self.cutface = m("section grey", (0.09, 0.095, 0.1), 0.6, 0.5)
        self.steel = m("machined", (0.72, 0.74, 0.76), 1.0, 0.24)
        self.dark = m("dark steel", (0.2, 0.21, 0.22), 1.0, 0.38)
        self.lam = m("laminated steel", (0.36, 0.375, 0.39), 1.0, 0.42, ("wave", 16, 0.35))
        self.magnet = m("magnet", (0.55, 0.57, 0.58), 1.0, 0.3)
        self.rubber = m("rubber", (0.012, 0.012, 0.013), 0.0, 0.6)
        self.enamel = m("enamel", P.CYAN, 0.0, 0.3, None, 0.6)
        self.bare = m("aluminium", P.ALUMINIUM, 0.9, 0.42)
        self.wire = m("enamelled copper", (0.42, 0.12, 0.045), 0.75, 0.32, None, 0.5)
        self.cut_copper = m("cut copper", P.COPPER, 0.6, 0.45)
        self.cut_alu = m("cut aluminium", P.ALUMINIUM, 0.5, 0.45)
        self.gap = m("air gap", (0, 0, 0), 0, 1, None, 0, P.CYAN)
        self.spark = m("spark", (0, 0, 0), 0, 1, None, 0, P.GLOW)
        self.spark.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 5
        self.copper = m("copper", P.COPPER, 1.0, 0.34)

    def glow(self, mat, strength):
        mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = strength

    def light(self, target, reach, powers):
        spots = {"key": (-0.3, -0.4, 1), "left": (-1, 0.2, 0.25), "right": (1, 0.35, 0.3), "fill": (0.3, -1, 0.35)}
        sizes = ((6, 3), (1.2, 9), (1.2, 9), (8, 8))
        for name, power, size in zip(("key", "left", "right", "fill"), powers, sizes):
            lamp = self.lights[name]
            grow = max(1, reach / 9)
            lamp.data.size, lamp.data.size_y = size[0] * grow, size[1] * grow
            lamp.location = Vector(target) + Vector(spots[name]) * reach
            lamp.rotation_euler = (Vector(target) - lamp.location).to_track_quat("-Z", "Y").to_euler()
            lamp.data.energy = power * reach * reach

    def aim(self, pos, target, lens=60, fstop=None, up=None):
        cam = self.cam
        cam.location = pos
        aim = Vector(target) - Vector(pos)
        cam.rotation_euler = aim.to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = lens
        cam.data.dof.use_dof = bool(fstop)
        if fstop:
            cam.data.dof.focus_distance = aim.length
            cam.data.dof.aperture_fstop = fstop

    def mark(self, name, point, parent=None):
        """Track a 3D point so the compositor can pin a label to it."""
        self.labels[name] = (Vector(point), parent)

    # ----------------------------------------------------------------- motor

    def motor(self):
        self.root = root = P.empty("motor")
        g = {n: P.empty(n, root) for n in ("housing", "bearing_low", "stator", "rotor", "bearing_up", "cover", "seal", "hub")}
        self.groups = g
        P.lathe("housing", [
            (0.45, -1.1), (3.2, -1.1), (3.35, -0.95), (3.35, 0.86), (3.31, 0.9), (3.03, 0.9), (3.01, 0.88),
            (3.01, -0.94), (0.85, -0.94), (0.85, -0.5), (0.45, -0.5),
        ], self.black, g["housing"])  # fmt: skip
        self.cables(g["housing"])
        for name, z in (("bearing_low", -0.62), ("bearing_up", 0.62)):
            P.lathe(name + "o", P.tube(0.68, 0.84, z - 0.12, z + 0.12), self.steel, g[name])
            P.lathe(name + "i", P.tube(0.4, 0.54, z - 0.12, z + 0.12), self.steel, g[name])
            P.lathe(name + "s", P.tube(0.54, 0.68, z - 0.09, z + 0.09), self.dark, g[name])
        self.stator_parts(g["stator"], round_wire=False)
        r = g["rotor"]
        P.lathe("rotor ring", P.tube(1.38, 1.53, -0.45, 0.45), self.dark, r)
        P.lathe("web", P.tube(0.3, 1.4, 0.1, 0.24), self.steel, r)
        P.lathe("shaft", P.tube(0.12, 0.4, -0.75, 1.0), self.steel, r)
        for k in range(P.POLES):
            a, h = 2 * math.pi * k / P.POLES, math.pi / P.POLES * 0.9
            P.lathe(f"magnet{k}", P.tube(1.53, 1.67, -0.45, 0.45, 0.015), self.magnet, r, 10, (a - h, a + h))
        P.lathe("cover", [
            (0.98, 0.93), (3.31, 0.93), (3.35, 0.97), (3.35, 1.03), (3.18, 1.2), (3.1, 1.22), (1.05, 1.22), (0.98, 1.17),
        ], self.black, g["cover"])  # fmt: skip
        P.lathe("seal", P.tube(0.86, 0.975, 0.98, 1.2, 0.03), self.rubber, g["seal"])
        P.lathe("hub", [
            (0.2, 1.0), (0.85, 1.0), (0.85, 1.22), (0.94, 1.25), (0.94, 1.31), (0.9, 1.35), (0.66, 1.37),
            (0.66, 1.52), (0.63, 1.55), (0.25, 1.55), (0.2, 1.5),
        ], self.steel, g["hub"])  # fmt: skip
        for k in range(4):
            a = math.pi / 2 * k + math.pi / 4
            hole = P.lathe(f"bolt{k}", P.tube(0.0, 0.085, 1.5, 1.556, 0.004), self.rubber, g["hub"], 24)
            hole.location = (0.45 * math.cos(a), 0.45 * math.sin(a), 0)
        for name, point in {
            "housing": (-3.35, 0, 0.6), "coils": (-2.2, 0, 0.8), "rotor": (1.62, 0, 0.45), "cover": (-3.2, 0, 1.2),
        }.items():  # fmt: skip
            self.mark(name, point, g["stator" if name == "coils" else name])

    def cables(self, parent):
        P.lathe("grommet", P.tube(3.3, 3.5, -0.85, -0.45), self.rubber, parent, 12, (-2.0, -1.66))
        for k in range(3):
            curve = bpy.data.curves.new(f"cable{k}", "CURVE")
            curve.dimensions, curve.bevel_depth, curve.bevel_resolution = "3D", 0.1, 6
            line = curve.splines.new("BEZIER")
            line.bezier_points.add(2)
            a = -1.83 + (k - 1) * 0.095
            d = Vector((math.cos(a), math.sin(a), 0))
            for point, reach in zip(line.bezier_points, (3.3, 8.5, 16)):
                point.co = d * reach + Vector(((k - 1) * 0.05 * (reach - 3.3), 0, -0.65 - 0.1 * (reach - 3.3)))
                point.handle_left_type = point.handle_right_type = "AUTO"
            obj = bpy.data.objects.new(curve.name, curve)
            curve.materials.append(self.rubber)
            self.scene.collection.objects.link(obj)
            obj.parent = parent

    def stator_parts(self, parent, round_wire, split=False):
        """Steel plus twelve coils. Upper halves share one parent so they lift off."""
        self.top = P.empty("upper", parent)
        P.stator_half("steel low", -P.HALF, 0, self.lam, parent)
        P.stator_half("steel up", 0, P.HALF, self.lam, self.top)
        merged = {"lower": ([], []), "upper": ([], [])}
        for kind, v, f in P.coil_pieces(0.86):
            verts, faces = merged["lower" if kind == "lower" else "upper"]
            base = len(verts)
            verts += v
            faces += [tuple(base + i for i in face) for face in f]
        self.plates, self.wires = [], []
        shapes = {k: P.add(f"coil {k}", *m, self.enamel) for k, m in merged.items()}
        wires = {k: P.add(f"wire {k}", *P.round_half(s), self.wire, None, 50) for k, s in (("lower", -1), ("upper", 1))}
        rows = [P.add(f"turn{i}", v, f, self.enamel) for i, (_, v, f) in
                enumerate(p for p in P.coil_pieces(0.86) if p[0] == "lower")]  # fmt: skip
        for part in (shapes["lower"], *rows):
            P.bare_ends(part, self.cut_alu)
        P.bare_ends(wires["lower"], self.cut_copper)
        for k in range(P.TEETH):
            turn = P.empty(f"tooth{k}", parent)
            turn.rotation_euler.z = 2 * math.pi * k / P.TEETH
            if split:
                self.plates.append([P.instance(r, f"p{k}.{i}", turn) for i, r in enumerate(rows)])
            else:
                P.instance(shapes["lower"], f"pl{k}", turn)
            if round_wire:
                self.wires.append(P.instance(wires["lower"], f"wl{k}", turn))
            lid = P.empty(f"lid{k}", self.top)
            lid.rotation_euler.z = turn.rotation_euler.z
            P.instance((wires if round_wire else shapes)["upper"], f"up{k}", lid)
        for obj in (*shapes.values(), *wires.values(), *rows):
            bpy.data.objects.remove(obj)

    def section(self):
        self.root = P.empty("section")
        self.root.rotation_euler.z = math.pi / 2 - SLOT
        self.stator_parts(self.root, round_wire=True, split=True)
        P.lathe("cut housing", P.tube(3.01, 3.35, -1.1, 0, 0.01), self.cutface, self.root)
        self.air = P.lathe("air", [(1.72, -0.09), (2.82, -0.09), (2.82, -0.08), (1.72, -0.08)], self.gap, self.root)
        # The framed slot sits between tooth 0 (right of frame) and tooth 1 (left).
        self.mark("gap", (1.95 * math.cos(SLOT), 1.95 * math.sin(SLOT), 0), self.root)
        for name, tooth, x, y in (
            ("plate_wide", 0, 2.667, 0.42), ("plate_narrow", 0, 1.79, 0.36), ("plate_mid", 0, 2.05, 0.4),
            ("wire", 0, 2.35, 0.42), ("wire_left", 1, 2.05, -0.36), ("tooth_left", 1, 2.2, 0),
        ):  # fmt: skip
            a = tooth * 2 * SLOT
            self.mark(name, (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), 0), self.root)

    # ----------------------------------------------------------------- clips

    def build_drone(self):
        """The hero motor on a quadcopter. The motor stays at the origin throughout."""
        self.motor()
        self.arm = Vector((math.cos(1.92), math.sin(1.92), 0))
        self.craft = craft = P.empty("craft")
        hub = self.arm * 36
        self.band = P.material("motor band", (0, 0, 0), 0, 1, None, 0, P.CYAN)
        carbon = P.material("carbon", (0.03, 0.031, 0.034), 0.0, 0.36, ("noise", 6, 0.08), 0.5)
        pod = P.empty("pod", craft)
        pod.location = hub
        pod.rotation_euler.z = 1.92
        for name, z0, z1, r in (("deck low", -4.4, -3.9, 10), ("deck up", -0.3, 0.2, 9)):
            P.lathe(name, P.tube(0, r, z0, z1, 0.12), carbon, pod, 8)
        P.box("bay", (11, 7.5, 3.4), (0, 0, -2.1), self.black, pod, 0.5)
        P.box("battery", (13, 6.4, 4.4), (0, 0, 2.5), self.dark, pod, 0.6)
        for x in (-3.6, 3.6):
            P.box(f"strap{x}", (1.1, 6.6, 4.6), (x, 0, 2.5), self.rubber, pod, 0.6)
        for side in (-1, 1):
            leg = P.lathe(f"leg{side}", P.tube(0, 0.45, -16, -4, 0.05), carbon, pod, 24)
            leg.location.y = side * 4.5
            leg.rotation_euler.x = math.radians(16) * side
            P.box(f"skid{side}", (20, 0.9, 0.9), (0, side * 9, -16), carbon, pod, 0.4)
        self.props = []
        for k in range(4):
            seat = P.empty(f"seat{k}", craft)
            seat.location = hub + Vector((math.cos(1.92 + math.pi + k * math.pi / 2), math.sin(1.92 + math.pi + k * math.pi / 2), 0)) * 36
            seat.rotation_euler.z = 1.92 + k * math.pi / 2
            tube = P.lathe(f"arm{k}", P.tube(0, 0.95, 0, 28, 0.05), carbon, seat, 48)
            tube.rotation_euler.y = math.pi / 2
            tube.location = (2.5, 0, -2.25)
            P.lathe(f"mount{k}", P.tube(0, 2.7, -1.75, -1.15), self.dark, seat, 96)
            P.box(f"clamp{k}", (4.6, 2.6, 2.6), (1.6, 0, -2.4), self.dark, seat, 0.3)
            P.box(f"root{k}", (4.4, 3.2, 3), (27.5, 0, -2.25), self.dark, seat, 0.3)
            if k:
                body = P.empty(f"motor{k}", seat)
                for part in ("housing", "cover", "hub"):
                    for piece in self.groups[part].children:
                        if piece.type == "MESH":
                            P.instance(piece, f"{piece.name} {k}", body).location = piece.location
            prop = P.empty(f"prop{k}", None if k == 0 else seat)
            P.blade(f"blade{k}", carbon, prop)
            P.lathe(f"cap{k}", P.tube(0, 1.0, -0.3, 0.45, 0.08), self.steel, prop, 64)
            prop.location.z = 1.95
            self.props.append(prop)
            P.lathe(f"band{k}", P.tube(3.34, 3.4, -0.35, 0.35, 0.01), self.band, self.root if k == 0 else seat)
        self.mark("prop", (6, 0, 0.1), self.props[0])
        self.mark("motor", (0, 0, 1.4), self.root)
        self.mark("body", (0, 0, 4.7), pod)

    def pose_drone(self, t):
        near = ease(t, 0.14, 0.64)
        gone = ease(t, 0.7, 1)
        for k, prop in enumerate(self.props):
            # Spin eases to a stop, so the angle is the integral of a falling rate.
            s = min(t / 0.42, 1)
            turn = 26 * (s - s**3 / 3)
            prop.rotation_euler.z = (1 if k % 2 else -1) * turn - 1.47
        self.props[0].location = (0, 0, 1.95 + 14 * ease(t, 0.42, 0.72))
        self.props[0].rotation_euler.x = 0.25 * ease(t, 0.45, 0.7)
        self.props[0].hide_render = t > 0.76
        for child in self.props[0].children:
            child.hide_render = t > 0.76
        self.craft.location = self.arm * 75 * gone
        self.root.rotation_euler.z = mix(1.92 + 1.83, 2 * math.pi, ease(t, 0.72, 1))
        self.glow(self.band, 1.6 * (1 - ease(t, 0.45, 0.68)))
        bpy.data.objects["band0"].hide_render = t > 0.68
        goal = Vector((0, 0, -0.1))
        target = (self.arm * 36).lerp(goal, ease(t, 0.06, 0.42))
        wide, close = Vector((0.32, -0.86, 0.42)).normalized(), (Vector((2.2, -14, 9.5)) - goal).normalized()
        reach = math.exp(mix(math.log(150), math.log((Vector((2.2, -14, 9.5)) - goal).length), near))
        self.aim(target + wide.lerp(close, near).normalized() * reach, target, mix(46, 56, near))
        size = math.exp(mix(math.log(70), math.log(9), near))
        self.light(target, size, (mix(34, 14, near), mix(34, 22, near), mix(34, 24, near), mix(16, 3.5, near)))

    def build_wrap(self):
        """One tooth of each design, stood on its slice of ring and wound in view."""
        self.root = P.empty("pair")
        axes = Matrix(((0, 1, 0), (0, 0, -1), (-1, 0, 0))).to_4x4()
        self.sides, self.fronts = {}, []
        turns = len(P.wire_table())
        for name, x in (("round", -1.2), ("aster", 1.2)):
            base = P.empty(name, self.root)
            base.matrix_world = Matrix.Translation((x, 0, 2.36)) @ axes
            front = P.empty(name + " front", base)
            self.fronts.append(front)
            P.tooth_half(name + " back", -P.HALF, 0, self.lam, base)
            P.tooth_half(name + " fore", 0, P.HALF, self.lam, front)
            if name == "round":
                self.loops = []
                for i in range(turns):
                    low = P.add(f"low{i}", *P.round_half(-1, i), self.wire, base, 50)
                    P.bare_ends(low, self.cut_copper)
                    self.loops.append((low, P.add(f"high{i}", *P.round_half(1, i), self.wire, front, 50)))
            else:
                self.slide = [P.empty("slide back", base), P.empty("slide fore", front)]
                for i, (kind, v, f) in enumerate(P.coil_pieces(0.8)):
                    obj = P.add(f"turn{i}", v, f, self.enamel, self.slide[0 if kind == "lower" else 1])
                    if kind == "lower":
                        P.bare_ends(obj, self.cut_alu)
        for name, x, off in (("round_coil", -1.2, -0.62), ("aster_coil", 1.2, 0.62)):
            self.mark(name, (x + off, -0.5, 0.0), None)
            self.mark(name + "_foot", (x, -0.45, -0.72), None)

    def pose_wrap(self, t):
        # Wound from the ring outwards, layer by layer.
        count = len(self.loops) * min(1, max(0, (t - 0.03) / 0.45))
        for i, pair in enumerate(self.loops):
            for loop in pair:
                loop.hide_render = i >= count
        for slide in self.slide:
            slide.location.x = -2.6 * (1 - ease(t, 0.08, 0.5))
        cut = ease(t, 0.62, 0.96)
        for front in self.fronts:
            front.location.z = 4.5 * cut
            front.location.x = 3.2 * cut**1.5
        k = ease(t, 0.5, 1)
        self.aim((mix(1.6, 0, k), mix(-7.4, -7.6, k), mix(3.1, 1.5, k)), (0, 0, mix(0.15, 0, k)), 58)
        self.light((0, 0, 0), 6, (13, 11, 11, mix(6, 9, k)))

    def build_hero(self):
        self.motor()

    def pose_hero(self, t):
        # The hub repeats every quarter turn, so a quarter turn loops cleanly.
        self.spin(math.pi / 2 * t)
        self.view_motor(0)

    def spin(self, a):
        for name in ("rotor", "hub"):
            self.groups[name].rotation_euler.z = a

    def view_motor(self, t):
        k = ease(t)
        self.root.rotation_euler = Euler((0, mix(0, math.radians(80), k), mix(0, math.radians(-31), k)))
        self.root.location = (mix(0, -0.35, k), 0, 0)
        self.aim((mix(2.2, 0, k), mix(-14, -29, k), mix(9.5, 7.5, k)), (0, 0, mix(-0.1, 0, k)), mix(56, 58, k))
        self.light((0, 0, 0), 9, (mix(14, 20, k), 22, 24, mix(3.5, 9, k)))

    def build_explode(self):
        self.motor()

    def pose_explode(self, t):
        self.view_motor(ease(t, 0, 0.75))
        far = {"housing": -6.0, "bearing_low": -3.7, "stator": -2.1, "rotor": 0.9, "bearing_up": 2.3, "cover": 4.3, "seal": 5.4, "hub": 6.6}
        order = ["hub", "seal", "cover", "bearing_up", "rotor", "stator", "bearing_low", "housing"]
        for i, name in enumerate(order):
            self.groups[name].location.z = far[name] * ease(t, 0.08 + 0.035 * i, 0.72 + 0.035 * i)

    def build_dive(self):
        self.section()
        for row in self.plates:
            for p in row:
                p.hide_render = True
        self.air.hide_render = True

    def view_slot(self, k):
        """From a three-quarter view (k=0) to looking straight into one slot (k=1)."""
        self.aim((0, mix(-9.5, 1.55, k), mix(8.5, 5.6, k)), (0, mix(0, 2.36, k), mix(-0.1, 0, k)), mix(52, 82, k), mix(16, 8, k))
        self.light((0, mix(0, 2.3, k), 0), mix(8, 5, k), (mix(13, 6, k), mix(12, 8, k), mix(12, 8, k), mix(3, 3, k)))

    def pose_dive(self, t):
        lift = ease(t, 0.05, 0.6)
        self.top.location.z = 7.5 * lift
        self.view_slot(ease(t, 0.25, 1))

    def build_swap(self):
        self.section()
        self.top.location.z = 50

    build_gaps = build_swap

    def pose_gaps(self, t):
        self.pose_swap(0)

    def pose_swap(self, t):
        self.view_slot(1)
        self.glow(self.gap, 1.3 * (1 - ease(t, 0, 0.12)))
        self.air.hide_render = t > 0.12
        for wire in self.wires:
            wire.location.z = -2.4 * ease(t, 0.02, 0.36)
            wire.hide_render = t > 0.36
        for row in self.plates:
            for i, plate in enumerate(row):
                start = 0.3 + 0.03 * (P.TURNS - 1 - i)
                plate.location.z = -2.2 * (1 - ease(t, start, start + 0.36))
                plate.hide_render = t < start

    def build_heat(self):
        self.section()
        self.top.location.z = 50
        self.air.hide_render = True
        for k, row in enumerate(self.plates):
            for p in row:
                p.hide_render = k % 2 == 1
        for k, wire in enumerate(self.wires):
            wire.hide_render = k % 2 == 0
        # Heat dots are drawn by compose.py; these four points give it the plane.
        for name, x, y in (("p0", 1.7, -1), ("p1", 1.7, 1), ("p2", 3.3, 1), ("p3", 3.3, -1)):
            self.mark(name, (x, y, 0), self.root)

    def pose_heat(self, t):
        self.view_slot(1)

    def build_make(self):
        self.root = P.empty("coil")
        self.root.rotation_euler = (0, -math.pi / 2, 0)  # stacking axis points up
        self.coat = P.coating_material()
        self.bits, layer = [], 0
        rows, yi = P.plate_table(), P.TOOTH + P.CLEAR
        for i, (kind, v, f) in enumerate(P.coil_pieces(1.15)):
            obj = P.add(f"piece{i}", v, f, self.coat, self.root)
            layer = (i - 1) / 2 if 0 < i < 2 * P.TURNS else (0 if i == 0 else P.TURNS - 1)
            flash = None
            if i:
                # The joint this piece makes with the one before it, at z=0.
                row = rows[(i - 1) // 2]
                side = 1 if i % 2 else -1
                t, w = row[1], row[2]
                x0, x1, y0, y1 = row[0] - 0.006, row[0] + t + 0.006, yi - 0.006, yi + w + 0.006
                y0, y1 = sorted((side * y0, side * y1))
                d = 0.014
                box = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (-d, d)]
                quads = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
                flash = P.add(f"joint{i}", box, quads, self.spark, self.root, 0)
            self.bits.append((obj, flash, kind, layer))

    def pose_make(self, t):
        n = len(self.bits)
        squeeze = 1 - ease(t, 0.66, 0.74)
        for i, (obj, flash, kind, layer) in enumerate(self.bits):
            hit = 0.12 + 0.5 * i / (n - 1)
            away = 1 - ease(t, hit - 0.12, hit)
            spread = layer * 0.045 * squeeze
            sign = -1 if kind == "lower" else 1
            obj.location = (spread + away * (layer * 0.1 + 0.1), 0, sign * away * 1.15)
            if flash:
                flash.location.x = spread
                since = (t - hit) / 0.03
                flash.hide_render = not 0 <= since < 1
                flash.scale.z = max(0.05, 1 - since)
        level = mix(1.5, 3.0, ease(t, 0.78, 0.95))
        P.set_coating(self.coat, level)
        k = ease(t, 0, 0.75)
        a = math.radians(mix(-62, -28, ease(t, 0, 1)))
        reach, target = mix(11.5, 7.5, k), (0, 0, mix(2.9, 2.27, k))
        pos = (reach * math.cos(a), reach * math.sin(a), target[2] + mix(3.4, 3.1, k))
        self.aim(pos, target, 62, 11)
        self.light(target, 6, (13, 13, 13, 8))

    def build_alu(self):
        """A balance: two conductors that carry the same current over the same length."""
        self.root = P.empty("scale")
        P.lathe("post", [(0, 0), (0.75, 0), (0.75, 0.06), (0.09, 0.14), (0.07, 2.5), (0, 2.55)], self.dark, self.root)
        self.beam = P.empty("beam", self.root)
        self.beam.location.z = 2.5

        P.box("arm", (4.4, 0.1, 0.12), (0, 0, 0), self.steel, self.beam, 0.025)
        self.pans = []
        for side, name, mat, edge in ((-1, "cu", self.copper, 0.5), (1, "al", self.bare, 0.5 * math.sqrt(1.6))):
            pan = P.empty(name, self.root)
            for x in (-0.8, 0.8):
                rod = P.lathe(f"rod{name}{x}", [(0, -1.7), (0.012, -1.7), (0.012, 0), (0, 0)], self.steel, pan, 12)
                rod.rotation_euler.y = math.atan2(-x, 1.5)
            P.lathe(f"pan{name}", P.tube(0, 0.95, -1.56, -1.5), self.dark, pan)
            block = P.box(f"block {name}", (edge, 1.1, edge), (0, 0, -1.5 + edge / 2), mat, pan, 0.025)
            block.rotation_euler.z = math.radians(24)
            self.pans.append((pan, side))
            self.mark(name + "_pan", (0, -0.9, -1.56), pan)

    def pose_alu(self, t):
        tilt = -math.radians(13) * (ease(t, 0, 0.7) - 0.12 * math.sin(math.pi * ease(t, 0.55, 1)))
        self.beam.rotation_euler.y = tilt
        for pan, side in self.pans:
            pan.location = (side * 2.15 * math.cos(tilt), 0, 2.5 - side * 2.15 * math.sin(tilt))
        self.aim((0.6, -11, 3.6), (0, 0, 1.45), 60, 11)
        self.light((0, 0, 1.2), 7, (15, 13, 13, 11))

    def build_metals(self):
        """The same coil twice, uncoated: one in copper, one in aluminium."""
        self.root = P.empty("two coils")
        self.pair = []
        for name, x, mat in (("cu", -3.5, self.copper), ("al", -1.05, self.bare)):
            stand = P.empty(name, self.root)
            stand.location = (x, 0, -2.2)
            coil = P.empty(name + " coil", stand)
            coil.rotation_euler = (0, -math.pi / 2, 0)
            for i, (_, v, f) in enumerate(P.coil_pieces(0.8)):
                P.add(f"{name}{i}", v, f, mat, coil)
            self.pair.append(stand)
            self.mark(name + "_foot", (x, 0, -0.62), None)

    def pose_metals(self, t):
        for stand in self.pair:
            stand.rotation_euler.z = math.radians(mix(-80, 35, ease(t)))
        self.aim((0, -14.6, 5.3), (0, 0, -0.05), 52, 11)
        self.light((-2.2, 0, 0), 6.5, (15, 14, 14, 10))

    # ---------------------------------------------------------------- output

    def points(self):
        bpy.context.view_layer.update()
        out = {}
        for name, (point, parent) in self.labels.items():
            world = parent.matrix_world @ point if parent else point
            v = world_to_camera_view(self.scene, self.cam, world)
            out[name] = (round(v.x, 5), round(1 - v.y, 5))
        return out


def bake(film, pose, total, path):
    """Write every pose as keyframes, so the shot can be edited in Blender."""
    scene = film.scene
    scene.render.fps, scene.frame_start, scene.frame_end = 24, 1, total
    for f in range(total):
        pose(f / max(1, total - 1))
        for obj in scene.objects:
            for channel in ("location", "rotation_euler", "scale", "hide_render"):
                obj.keyframe_insert(channel, frame=f + 1)
        film.cam.data.keyframe_insert("lens", frame=f + 1)
        film.cam.data.dof.keyframe_insert("focus_distance", frame=f + 1)
        for lamp in film.lights.values():
            lamp.data.keyframe_insert("energy", frame=f + 1)
        if hasattr(film, "coat"):
            for name in ("From Min", "From Max"):
                film.coat.node_tree.nodes["level"].inputs[name].keyframe_insert("default_value", frame=f + 1)
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()), compress=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out", type=pathlib.Path)
    ap.add_argument("clip", choices=FRAMES)
    ap.add_argument("--frames")
    ap.add_argument("--scale", type=int, default=100)
    ap.add_argument("--samples", type=int, default=8)
    ap.add_argument("--points", action="store_true", help="rewrite label points only")
    ap.add_argument("--blend", type=pathlib.Path)
    args = ap.parse_args()
    film = Film(args.scale, args.samples)
    getattr(film, f"build_{args.clip}")()
    pose, total = getattr(film, f"pose_{args.clip}"), FRAMES[args.clip]
    frames = [int(f) for f in args.frames.split(",")] if args.frames else range(total)
    loops = args.clip == "hero"
    if args.blend:
        bake(film, pose, total, args.blend)
        return
    out = args.out / args.clip
    out.mkdir(parents=True, exist_ok=True)
    for f in frames:
        path = out / f"{f:04d}.png"
        if path.exists() and not args.points:
            continue
        pose(f / (total if loops else max(1, total - 1)))
        (out / f"{f:04d}.json").write_text(json.dumps(film.points()))
        if args.points:
            continue
        film.scene.render.filepath = str(path)
        start = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"FRAME {args.clip} {f} {time.time() - start:.1f}s", flush=True)


if __name__ == "__main__":
    main()
