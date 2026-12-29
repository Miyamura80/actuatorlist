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
from mathutils import Euler, Vector

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import parts as P  # noqa: E402

FRAMES = {"hero": 24, "explode": 96, "dive": 60, "gaps": 1, "swap": 72, "make": 216, "heat": 1, "alu": 36}
SLOT = math.pi / P.TEETH  # turns the stator so one slot sits at the top of frame


def ease(t, a=0.0, b=1.0):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * t * (t * (6 * t - 15) + 10)


def mix(a, b, t):
    return a + (b - a) * t


class Film:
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
        self.bare = m("bare plate", (0.8, 0.81, 0.82), 1.0, 0.28)
        self.wire = m("round wire", (0.42, 0.43, 0.44), 0.9, 0.38)
        self.gap = m("air gap", (0, 0, 0), 0, 1, None, 0, P.CYAN)
        self.spark = m("spark", (0, 0, 0), 0, 1, None, 0, P.GLOW)
        self.spark.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 5
        self.copper = m("copper, drawn grey", (0.3, 0.3, 0.31), 1.0, 0.35)

    def glow(self, mat, strength):
        mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = strength

    def light(self, target, reach, powers):
        spots = {"key": (-0.3, -0.4, 1), "left": (-1, 0.2, 0.25), "right": (1, 0.35, 0.3), "fill": (0.3, -1, 0.35)}
        for name, power in zip(("key", "left", "right", "fill"), powers):
            lamp = self.lights[name]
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
            line.bezier_points.add(1)
            a = -1.83 + (k - 1) * 0.095
            d = Vector((math.cos(a), math.sin(a), 0))
            for point, reach in zip(line.bezier_points, (3.3, 8.5)):
                point.co = d * reach + Vector(((k - 1) * 0.05 * (reach - 3.3), 0, -0.65 - 0.02 * (reach - 3.3) ** 2))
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
        self.light(target, 6, (10, 11, 11, 4))

    def build_alu(self):
        """A balance: two conductors that carry the same current over the same length."""
        self.root = P.empty("scale")
        P.lathe("post", [(0, 0), (0.75, 0), (0.75, 0.06), (0.09, 0.14), (0.07, 2.5), (0, 2.55)], self.dark, self.root)
        self.beam = P.empty("beam", self.root)
        self.beam.location.z = 2.5

        def bar(name, size, mat, parent, at=(0, 0, 0)):
            x, y, z = (s / 2 for s in size)
            v = [(a * x + at[0], b * y + at[1], c * z + at[2]) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
            f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
            obj = P.add(name, v, f, mat, parent, 0)
            mod = obj.modifiers.new("edge", "BEVEL")
            mod.width, mod.segments = 0.025, 3
            return obj

        bar("arm", (4.4, 0.1, 0.12), self.steel, self.beam)
        self.pans = []
        for side, name, mat, edge in ((-1, "cu", self.copper, 0.5), (1, "al", self.bare, 0.5 * math.sqrt(1.6))):
            pan = P.empty(name, self.root)
            for x in (-0.8, 0.8):
                rod = P.lathe(f"rod{name}{x}", [(0, -1.7), (0.012, -1.7), (0.012, 0), (0, 0)], self.steel, pan, 12)
                rod.rotation_euler.y = math.atan2(-x, 1.5)
            P.lathe(f"pan{name}", P.tube(0, 0.95, -1.56, -1.5), self.dark, pan)
            block = bar(f"block {name}", (edge, 1.1, edge), mat, pan, (0, 0, -1.5 + edge / 2))
            block.rotation_euler.z = math.radians(24)
            self.pans.append((pan, side))
            self.mark(name + "_pan", (0, -0.9, -1.56), pan)

    def pose_alu(self, t):
        tilt = -math.radians(13) * (ease(t, 0, 0.7) - 0.12 * math.sin(math.pi * ease(t, 0.55, 1)))
        self.beam.rotation_euler.y = tilt
        for pan, side in self.pans:
            pan.location = (side * 2.15 * math.cos(tilt), 0, 2.5 - side * 2.15 * math.sin(tilt))
        self.aim((0.6, -11, 3.6), (0, 0, 1.45), 60, 11)
        self.light((0, 0, 1.2), 7, (12, 11, 11, 4))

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
