"""Pose and render the clips of the alternatives film.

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
import kit as K
from devices import Devices
from kit import ease, mix
from machines import HALF, Machine
from robots import Robots

RADIAL = ("induction", "srm", "synrm", "wound", "ferrite")
# clip: (frames, loops)
CLIPS = {
    **{f"{k}_explode": (84, False) for k in RADIAL},
    **{f"{k}_versus": (72, False) for k in RADIAL},
    **{f"{k}_loop": (48, True) for k in (*RADIAL, "pm")},
}
CLIPS |= Devices.CLIPS | Robots.CLIPS


class Film(Devices, Robots):
    def __init__(self, scale, samples, threads=0):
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
        if threads:
            s.render.threads_mode, s.render.threads = "FIXED", threads
        s.render.resolution_x, s.render.resolution_y = 1600, 900
        s.render.resolution_percentage = scale
        s.render.use_persistent_data = True
        s.view_settings.view_transform = "AgX"
        s.view_settings.look = "AgX - Medium High Contrast"
        world = bpy.data.worlds.new("w")
        world.use_nodes = True
        world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
        s.world = world
        self.cam = s.camera = K.link(bpy.data.objects.new("cam", bpy.data.cameras.new("cam")))
        self.lights = {}
        for name in ("key", "left", "right", "fill"):
            data = bpy.data.lights.new(name, "AREA")
            data.shape = "RECTANGLE"
            self.lights[name] = K.link(bpy.data.objects.new(name, data))
        self.materials()
        self.labels = {}

    def materials(self):
        m = K.material
        self.black = m("cast black", (0.018, 0.019, 0.021), 0.0, 0.42, ("noise", 90, 0.12), 0.25)
        self.cutface = m("section grey", (0.09, 0.095, 0.1), 0.6, 0.5)
        self.steel = m("machined", (0.72, 0.74, 0.76), 1.0, 0.24)
        self.dark = m("dark steel", (0.2, 0.21, 0.22), 1.0, 0.38)
        self.lam = m("laminated steel", (0.36, 0.375, 0.39), 1.0, 0.42, ("wave", 16, 0.35))
        self.magnet = m("magnet", (0.55, 0.57, 0.58), 1.0, 0.3)
        self.marked = m("marked magnet", K.CYAN, 0.35, 0.3, None, 0.4)
        self.ferrite = m("ferrite", (0.045, 0.044, 0.046), 0.1, 0.55, ("noise", 60, 0.1))
        self.rubber = m("rubber", (0.012, 0.012, 0.013), 0.0, 0.6)
        self.enamel = m("enamel", K.CYAN, 0.0, 0.3, None, 0.6)
        self.bare = m("aluminium", K.ALUMINIUM, 0.9, 0.42)
        self.white = m("ceramic", (0.75, 0.74, 0.7), 0.0, 0.4, None, 0.2)
        self.brass = m("brass", (0.75, 0.56, 0.28), 1.0, 0.3)
        self.board = m("circuit board", (0.012, 0.03, 0.028), 0.0, 0.4, None, 0.5)
        self.wire = m("enamelled copper", (0.42, 0.12, 0.045), 0.75, 0.32, None, 0.5)
        self.cut_copper = m("cut copper", K.COPPER, 0.6, 0.45)
        self.copper = m("copper", K.COPPER, 1.0, 0.34)
        self.phase = [m(f"phase {k}", (0.42, 0.12, 0.045), 0.75, 0.32, None, 0.5, K.CYAN) for k in "abc"]
        self.lit = m("lit", (0, 0, 0), 0, 1, None, 0, K.CYAN)

    def light(self, target, reach, powers):
        spots = {"key": (-0.3, -0.4, 1), "left": (-1, 0.2, 0.25), "right": (1, 0.35, 0.3), "fill": (0.3, -1, 0.35)}
        sizes = ((6, 3), (1.2, 9), (1.2, 9), (8, 8))
        for name, power, size in zip(spots, powers, sizes):
            lamp, grow = self.lights[name], max(1, reach / 9)
            lamp.data.size, lamp.data.size_y = size[0] * grow, size[1] * grow
            lamp.location = Vector(target) + Vector(spots[name]) * reach
            lamp.rotation_euler = (Vector(target) - lamp.location).to_track_quat("-Z", "Y").to_euler()
            lamp.data.energy = power * reach * reach

    def aim(self, pos, target, lens=60, fstop=None):
        cam, aim = self.cam, Vector(target) - Vector(pos)
        cam.location = pos
        cam.rotation_euler = aim.to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = lens
        cam.data.dof.use_dof = bool(fstop)
        if fstop:
            cam.data.dof.focus_distance = aim.length
            cam.data.dof.aperture_fstop = fstop

    def mark(self, name, point, parent=None):
        """Track a 3D point so the compositor can pin a label to it."""
        self.labels[name] = (Vector(point), parent)

    # --------------------------------------------------------- shared shots

    def side_view(self, t, wide=29.0, tip=80):
        """Three-quarter view (t=0) to an exploded view along the screen (t=1)."""
        k = ease(t)
        self.root.rotation_euler = Euler((0, mix(0, math.radians(tip), k), mix(0, math.radians(-31), k)))
        self.root.location = (mix(0, -0.35, k), 0, 0)
        self.aim((mix(2.2, 0, k), mix(-14, -wide, k), mix(9.5, 7.5 * wide / 29, k)), (0, 0, mix(-0.1, 0, k)), mix(56, 58, k))
        self.light((0, 0, 0), 9, (mix(14, 20, k), 22, 24, mix(3.5, 9, k)))

    def spread(self, t, far, wide=29.0, tip=80):
        """Slide each group along the shaft, outermost first."""
        self.side_view(ease(t, 0, 0.75), wide, tip)
        order = sorted(far, key=lambda n: -far[n])
        gap = 0.28 / max(1, len(order))
        for i, name in enumerate(order):
            self.groups[name].location.z = self.rest.get(name, 0) + far[name] * ease(t, 0.08 + gap * i, 0.72 + gap * i)

    def shell(self, hub_top=1.0):
        """Housing, bearings, cover and hub shared by the exploded radial motors."""
        g, h = self.groups, HALF + 0.55
        for name in ("housing", "bearing", "cover", "hub"):
            g[name] = K.empty(name, self.root)
        K.lathe("housing", [
            (0.45, -h - 0.2), (3.2, -h - 0.2), (3.35, -h - 0.05), (3.35, h - 0.04), (3.31, h), (3.03, h), (3.01, h - 0.02),
            (3.01, -h - 0.04), (0.85, -h - 0.04), (0.85, -h + 0.3), (0.45, -h + 0.3),
        ], self.black, g["housing"], 160)  # fmt: skip
        self.cables(g["housing"])
        for r0, r1, mat in ((0.68, 0.84, self.steel), (0.4, 0.54, self.steel), (0.55, 0.67, self.dark)):
            K.lathe("bearing", K.tube(r0, r1, 0.74, 0.98), mat, g["bearing"])
        K.lathe("cover", [
            (0.98, h + 0.03), (3.31, h + 0.03), (3.35, h + 0.07), (3.35, h + 0.13), (3.18, h + 0.3), (3.1, h + 0.32), (1.05, h + 0.32), (0.98, h + 0.27),
        ], self.black, g["cover"], 160)  # fmt: skip
        z = h + 0.1
        K.lathe("hub", [
            (0.2, z), (0.85, z), (0.85, z + 0.22), (0.94, z + 0.25), (0.94, z + 0.31), (0.9, z + 0.35), (0.66, z + 0.37),
            (0.66, z + 0.52), (0.63, z + 0.55), (0.25, z + 0.55), (0.2, z + 0.5),
        ], self.steel, g["hub"])  # fmt: skip
        for k in range(4):
            a = math.pi / 2 * k + math.pi / 4
            K.lathe(f"bolt{k}", K.tube(0, 0.085, z + 0.5, z + 0.556, 0.004), self.rubber, g["hub"], 20).location = K.polar(0.45, a, 0)
        self.mark("housing", (-3.35, 0, 0.6), g["housing"])
        self.mark("cover", (-3.2, 0, h + 0.3), g["cover"])

    def cables(self, parent, r=3.3, z=-0.75):
        K.lathe("grommet", K.tube(r, r + 0.2, z - 0.2, z + 0.2), self.rubber, parent, 12, (-2.0, -1.66))
        for k in range(3):
            a = -1.83 + (k - 1) * 0.095
            pts = [Vector(K.polar(d, a, z - 0.1 * (d - r))) + Vector(((k - 1) * 0.05 * (d - r), 0, 0)) for d in (r, r + 5, r + 13)]
            K.cable(f"cable{k}", pts, 0.1, self.rubber, parent)

    # ------------------------------------------------- the radial motors

    def build_radial(self, kind):
        self.root = K.empty("motor")
        self.groups, self.rest = {}, {}
        self.shell()
        self.machine = Machine(self, kind, self.root)
        self.groups["stator"], self.groups["rotor"] = self.machine.stator.low, self.machine.rotor.low
        self.mark("stator", (-2.6, 0, HALF + 0.1), self.groups["stator"])
        self.mark("rotor", (1.2, 0, HALF), self.groups["rotor"])
        self.mark("rotor_top", (0, 0, 1.5), self.groups["rotor"])

    def pose_radial(self, t):
        self.spread(t, {"housing": -6.2, "stator": -2.5, "rotor": 1.2, "bearing": 2.7, "cover": 4.4, "hub": 6.2})

    def build_versus(self, kind):
        """The usual magnet motor on the left, the alternative on the right."""
        self.root = K.empty("pair")
        self.pair = [Machine(self, "pm", self.root), Machine(self, kind, self.root)]
        for x, machine in zip((-3.45, 3.45), self.pair):
            machine.root.location.x = x
            K.lathe("sleeve", K.tube(3.01, 3.2, -HALF, -0.002, 0.01), self.cutface, machine.stator.low, 160)
            K.lathe("sleeve", K.tube(3.01, 3.2, 0, HALF, 0.01), self.black, machine.stator.up, 160)
        self.mark("left_foot", (-3.45, -3.2, 0))
        self.mark("right_foot", (3.45, -3.2, 0))
        self.mark("left_rotor", (-3.45 - 1.15, 1.1, 0))
        self.mark("right_rotor", (3.45 + 1.1, 1.1, 0))

    def pose_versus(self, t):
        cut = ease(t, 0.12, 0.62)
        for machine in self.pair:
            machine.lift(11 * cut)
            for part in machine.stator.up.children + machine.rotor.up.children:
                part.hide_render = cut > 0.93
        k = ease(t, 0.2, 1)
        self.aim((0, mix(-15, -5.4, k), mix(12.5, 19.4, k)), (0, mix(0, -0.35, k), 0), mix(50, 46.5, k))
        self.cam.data.shift_y = mix(0, -0.012, k)
        self.light((0, 0, 0), 11, (mix(11, 7, k), 15, 15, mix(4, 5, k)))

    def build_face(self, kind):
        self.root = K.empty("face")
        self.machine = Machine(self, kind, self.root)
        self.machine.lift(50)
        for part in self.machine.stator.up.children + self.machine.rotor.up.children:
            part.hide_render = True
        K.lathe("sleeve", K.tube(3.01, 3.25, -HALF, -0.002, 0.01), self.cutface, self.root, 160)
        r = 1.86 if kind in ("induction", "synrm") else 1.5
        self.mark("rotor", (r * math.cos(0.9), r * math.sin(0.9), 0))
        self.mark("rotor_low", (r * math.cos(-0.8), r * math.sin(-0.8), 0))
        self.mark("coil", (-2.2, 0.62, 0))
        self.mark("stator", (-2.2, -1.9, 0))
        self.mark("gap", (1.69 * math.cos(2.3), 1.69 * math.sin(2.3), 0))

    def pose_face(self, t):
        self.machine.turn(self, t, 1.0)
        self.aim((0, -5.2, 13.2), (0, -0.12, 0), 43)
        self.cam.data.shift_x = -0.125  # leave the left of the frame for captions
        self.light((0, 0, 0), 9, (9, 14, 14, 5))

    # ---------------------------------------------------------------- output

    def setup(self, clip):
        head, _, tail = clip.rpartition("_")
        if head in (*RADIAL, "pm") and tail in ("explode", "versus", "loop"):
            shot = {"explode": "radial", "versus": "versus", "loop": "face"}[tail]
            getattr(self, f"build_{shot}")(head)
            return getattr(self, f"pose_{shot}")
        getattr(self, f"build_{clip}")()
        return getattr(self, f"pose_{clip}")

    def points(self):
        bpy.context.view_layer.update()
        out = {}
        for name, (point, parent) in self.labels.items():
            v = world_to_camera_view(self.scene, self.cam, parent.matrix_world @ point if parent else point)
            out[name] = (round(v.x, 5), round(1 - v.y, 5))
        return out


def bake(film, pose, total, path):
    """Write every pose as keyframes, so the shot can be edited in Blender."""
    scene = film.scene
    scene.render.fps, scene.frame_start, scene.frame_end = 24, 1, total
    for f in range(total):
        pose(f / max(1, total - 1))
        for obj in scene.objects:
            for channel in ("location", "rotation_euler", "hide_render"):
                obj.keyframe_insert(channel, frame=f + 1)
        film.cam.data.keyframe_insert("lens", frame=f + 1)
        film.cam.data.dof.keyframe_insert("focus_distance", frame=f + 1)
        for lamp in film.lights.values():
            lamp.data.keyframe_insert("energy", frame=f + 1)
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()), compress=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out", type=pathlib.Path)
    ap.add_argument("clip", choices=CLIPS)
    ap.add_argument("--frames")
    ap.add_argument("--scale", type=int, default=100)
    ap.add_argument("--samples", type=int, default=8)
    ap.add_argument("--threads", type=int, default=0, help="1 lets several clips render side by side")
    ap.add_argument("--points", action="store_true", help="rewrite label points only")
    ap.add_argument("--blend", type=pathlib.Path)
    args = ap.parse_args()
    film = Film(args.scale, args.samples, args.threads)
    total, loops = CLIPS[args.clip]
    pose = film.setup(args.clip)
    if args.blend:
        bake(film, pose, total, args.blend)
        return
    out = args.out / args.clip
    out.mkdir(parents=True, exist_ok=True)
    (args.out / "clips.json").write_text(json.dumps({name: count for name, (count, _) in CLIPS.items()}))
    for f in [int(f) for f in args.frames.split(",")] if args.frames else range(total):
        path = out / f"{f:04d}.png"
        if path.exists() and not args.points:
            continue
        pose(f / (total if loops else max(1, total - 1)))
        (out / f"{f:04d}.json").write_text(json.dumps(film.points()))
        if args.points:
            continue
        # Write under a temporary name, so a stopped render never leaves half a frame.
        temp = out / f"tmp{f:04d}.png"
        film.scene.render.filepath = str(temp)
        start = time.time()
        bpy.ops.render.render(write_still=True)
        temp.rename(path)
        print(f"FRAME {args.clip} {f} {time.time() - start:.1f}s", flush=True)


if __name__ == "__main__":
    main()
