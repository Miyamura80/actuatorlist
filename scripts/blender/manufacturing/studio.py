"""The black studio every clip is shot in: renderer, lights, camera, materials and label points."""

import math

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

from meshes import ease, mix

CYAN, GLOW, EMBER = (0.20, 0.79, 0.76), (0.55, 1.0, 0.98), (1.0, 0.13, 0.008)
ALUMINIUM, COPPER = (0.88, 0.89, 0.9), (0.86, 0.4, 0.22)

CLIPS = {}  # name -> (builder, frames, looping tail)


def clip(name, frames, loop=0):
    """Register a scene. The builder returns pose(frame); the last `loop` frames repeat."""

    def wrap(build):
        CLIPS[name] = (build, frames, loop)
        return build

    return wrap


def material(name, color, metallic=0.0, rough=0.4, bump=None, coat=0.0, emit=None, strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    node = tree.nodes["Principled BSDF"]
    node.inputs["Base Color"].default_value = (*color, 1)
    node.inputs["Metallic"].default_value = metallic
    node.inputs["Roughness"].default_value = rough
    node.inputs["Coat Weight"].default_value = coat
    if emit:
        node.inputs["Emission Color"].default_value = (*emit, 1)
        node.inputs["Emission Strength"].default_value = strength
    if bump:
        kind, scale, amount = bump
        coord = tree.nodes.new("ShaderNodeTexCoord")
        tex = tree.nodes.new("ShaderNodeTexWave" if kind == "wave" else "ShaderNodeTexNoise")
        if kind == "wave":
            tex.bands_direction = "Z"
        tex.inputs["Scale"].default_value = scale
        knob = tree.nodes.new("ShaderNodeBump")
        knob.inputs["Strength"].default_value = amount
        knob.inputs["Distance"].default_value = 0.01 if kind != "rock" else 0.12
        tree.links.new(coord.outputs["Object"], tex.inputs["Vector"])
        tree.links.new(tex.outputs[0], knob.inputs["Height"])
        tree.links.new(knob.outputs["Normal"], node.inputs["Normal"])
    return mat


def glow(mat, strength):
    mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = strength


def tint(mat, color):
    mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*color, 1)


class Level:
    """Two looks split by a soft edge at a moving distance along a world axis (or radius)."""

    def __init__(self, below, above, axis="Z", soft=0.05):
        self.soft = soft
        self.mat = mat = below.copy()
        tree = mat.node_tree
        low = tree.nodes["Principled BSDF"]
        src = above.node_tree.nodes["Principled BSDF"]
        high = tree.nodes.new("ShaderNodeBsdfPrincipled")
        for name in ("Base Color", "Metallic", "Roughness", "Coat Weight", "Emission Color", "Emission Strength"):
            high.inputs[name].default_value = src.inputs[name].default_value
        geo = tree.nodes.new("ShaderNodeNewGeometry")
        split = tree.nodes.new("ShaderNodeSeparateXYZ")
        self.ramp = tree.nodes.new("ShaderNodeMapRange")
        blend = tree.nodes.new("ShaderNodeMixShader")
        tree.links.new(geo.outputs["Position"], split.inputs[0])
        tree.links.new(split.outputs[axis], self.ramp.inputs["Value"])
        tree.links.new(self.ramp.outputs[0], blend.inputs[0])
        tree.links.new(low.outputs[0], blend.inputs[1])
        tree.links.new(high.outputs[0], blend.inputs[2])
        tree.links.new(blend.outputs[0], tree.nodes["Material Output"].inputs["Surface"])

    def set(self, at):
        self.ramp.inputs["From Min"].default_value = at - self.soft
        self.ramp.inputs["From Max"].default_value = at + self.soft


class Studio:
    def __init__(self, scale=100, samples=4):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.scene = s = bpy.context.scene
        s.render.engine = "CYCLES"
        c = s.cycles
        c.samples, c.use_denoising, c.denoising_quality = samples, True, "FAST"
        c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        c.max_bounces, c.diffuse_bounces, c.glossy_bounces = 4, 1, 3
        c.sample_clamp_indirect, c.seed, c.use_auto_tile = 3, 7, False
        s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = 1600, 900, scale
        s.render.use_persistent_data = True
        s.render.image_settings.compression = 25
        s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
        s.world = world = bpy.data.worlds.new("w")
        world.use_nodes = True
        world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
        s.camera = self.cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        s.collection.objects.link(self.cam)
        self.cam.data.shift_y = -0.045  # leave room for the number cards under the subject
        self.lights = {}
        for name in ("key", "left", "right", "fill", "back", "low"):
            data = bpy.data.lights.new(name, "AREA")
            data.shape = "RECTANGLE"
            self.lights[name] = bpy.data.objects.new(name, data)
            s.collection.objects.link(self.lights[name])
        self.labels = {}
        self.materials()

    def materials(self):
        m = material
        self.black = m("cast black", (0.022, 0.023, 0.025), 0.0, 0.42, ("noise", 90, 0.12), 0.25)
        self.frame = m("machine grey", (0.075, 0.078, 0.082), 0.35, 0.45, ("noise", 60, 0.08))
        self.cutface = m("section grey", (0.16, 0.165, 0.17), 0.6, 0.5)
        self.steel = m("machined", (0.72, 0.74, 0.76), 1.0, 0.24)
        self.satin = m("satin steel", (0.55, 0.57, 0.59), 1.0, 0.36)
        self.dark = m("dark steel", (0.2, 0.21, 0.22), 1.0, 0.38)
        self.lam = m("laminated steel", (0.42, 0.435, 0.45), 1.0, 0.4, ("wave", 16, 0.18))
        self.nickel = m("nickel", (0.78, 0.77, 0.73), 1.0, 0.36)
        self.magnet = m("magnet", (0.3, 0.31, 0.32), 0.8, 0.45, ("noise", 70, 0.15))
        self.rubber = m("rubber", (0.012, 0.012, 0.013), 0.0, 0.6)
        self.alu = m("aluminium", ALUMINIUM, 0.9, 0.42, ("noise", 120, 0.05))
        self.copper = m("copper", COPPER, 1.0, 0.3)
        self.wire = m("enamelled copper", (0.42, 0.12, 0.045), 0.75, 0.32, None, 0.5)
        self.brass = m("brass", (0.72, 0.52, 0.25), 1.0, 0.3)
        self.white = m("oxide powder", (0.72, 0.74, 0.76), 0.0, 0.85, ("noise", 40, 0.4))
        self.stone = m("stone", (0.2, 0.185, 0.17), 0.0, 0.85, ("rock", 1.6, 1.0))
        self.clay = m("clay", (0.32, 0.17, 0.1), 0.0, 0.9, ("rock", 2.2, 0.9))
        self.graphite = m("graphite", (0.03, 0.03, 0.032), 0.3, 0.5)
        self.abrasive = m("abrasive", (0.24, 0.235, 0.22), 0.0, 0.85, ("noise", 45, 0.7))
        self.glass = m("glass", (0.05, 0.07, 0.075), 0.0, 0.06, None, 1.0)
        self.board = m("circuit board", (0.012, 0.03, 0.03), 0.0, 0.4, None, 0.4)
        self.enamel = m("cyan enamel", CYAN, 0.0, 0.3, None, 0.6)
        self.cyan = m("cyan light", (0, 0, 0), 0, 1, None, 0, CYAN, 2.2)
        self.liquid = m("cyan liquid", (0.08, 0.42, 0.42), 0.0, 0.08, None, 1.0)
        self.murk = m("dark liquid", (0.03, 0.035, 0.04), 0.0, 0.06, None, 1.0)
        self.oil = m("oil", (0.05, 0.035, 0.015), 0.0, 0.05, None, 1.0)
        self.molten = m("molten", (0.1, 0.02, 0.0), 0, 0.4, None, 0, EMBER, 3.0)
        self.hot = m("hot steel", (0.2, 0.1, 0.07), 0.3, 0.5, None, 0, EMBER, 0.9)
        self.spark = m("spark", (0, 0, 0), 0, 1, None, 0, (1.0, 0.42, 0.12), 14.0)
        self.beam = m("beam", (0, 0, 0), 0, 1, None, 0, GLOW, 3.0)

    def light(self, target=(0, 0, 0), reach=9.0, powers=(14, 21, 23, 6), low=3.0):
        spots = {"key": (-0.3, -0.4, 1), "left": (-1, 0.2, 0.25), "right": (1, 0.35, 0.3), "fill": (0.3, -1, 0.35), "back": (0.1, 0.95, 0.95), "low": (-0.25, -1, -0.45)}
        sizes = ((6, 3), (1.2, 9), (1.2, 9), (8, 8), (9, 6), (7, 3))
        for name, power, size in zip(spots, (*powers, 5.5, low), sizes):
            lamp, grow = self.lights[name], reach / 9
            lamp.data.size, lamp.data.size_y = size[0] * grow, size[1] * grow
            lamp.location = Vector(target) + Vector(spots[name]) * reach
            lamp.rotation_euler = (Vector(target) - lamp.location).to_track_quat("-Z", "Y").to_euler()
            lamp.data.energy = power * reach * reach

    def aim(self, pos, target, lens=60, fstop=None):
        cam = self.cam
        aim = Vector(target) - Vector(pos)
        cam.location, cam.data.lens = pos, lens
        cam.rotation_euler = aim.to_track_quat("-Z", "Y").to_euler()
        cam.data.clip_end = 5000
        cam.data.dof.use_dof = bool(fstop)
        if fstop:
            cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = aim.length, fstop

    def orbit(self, k, a, b=None, lens=60, fstop=None):
        """Camera on a sphere: a and b are (target, distance, azimuth, elevation); k blends them."""
        b = b or a
        target = Vector(a[0]).lerp(Vector(b[0]), k)
        dist = math.exp(mix(math.log(a[1]), math.log(b[1]), k))
        az, el = math.radians(mix(a[2], b[2], k)), math.radians(mix(a[3], b[3], k))
        # Azimuth 0 looks along +y, so the viewer stands at -y.
        d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
        self.aim(target + d * dist, target, lens, fstop)

    def mark(self, name, point, parent=None):
        self.labels[name] = (Vector(point), parent)

    def points(self):
        bpy.context.view_layer.update()
        out = {}
        for name, (point, parent) in self.labels.items():
            v = world_to_camera_view(self.scene, self.cam, parent.matrix_world @ point if parent else point)
            out[name] = (round(v.x, 5), round(1 - v.y, 5))
        return out


def show(obj, on):
    obj.hide_render = not on
    for child in obj.children_recursive:
        child.hide_render = not on


__all__ = ["CLIPS", "Level", "Studio", "clip", "ease", "glow", "material", "mix", "show", "tint", "CYAN", "GLOW", "EMBER", "COPPER", "ALUMINIUM"]
