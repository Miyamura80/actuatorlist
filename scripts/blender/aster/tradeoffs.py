"""Clips for the "what's the catch" section: one shot per drawback of the coil."""

import math

import bpy
import parts as P
from mathutils import Matrix, Vector
from parts import ease, mix

HOT = (1.0, 0.22, 0.04)
# Extra-loss estimate: a stator 110 mm across, aluminium at about 120 C, 1 kHz.
MM, RHO, HERTZ = 110 / (2 * P.YOKE_OUT), 3.9e-8, 1000


def extra_loss():
    """AC loss over DC loss for each plate, tip first (Dowell's one-dimensional layers)."""
    depth = 1000 * math.sqrt(RHO / (math.pi * HERTZ * 4e-7 * math.pi))
    out = []
    for i, (_, thick, _) in enumerate(P.plate_table()):
        z, layer = thick * MM / depth, P.TURNS - i
        own = z * (math.sinh(2 * z) + math.sin(2 * z)) / (math.cosh(2 * z) - math.cos(2 * z))
        near = 2 * z * (math.sinh(z) - math.sin(z)) / (math.cosh(z) + math.cos(z))
        out.append(own + layer * (layer - 1) * near)
    return out


class Tradeoffs:
    """Mixed into scene.Film, which supplies the camera, lights and materials."""

    def hot(self, name, color=P.ALUMINIUM, metallic=0.5):
        return P.material(name, color, metallic, 0.45, None, 0, HOT)

    # 1: extra loss at high speed, plate by plate
    def build_loss(self):
        self.section()
        self.top.location.z = 50
        self.air.hide_render = True
        for wire in self.wires:
            wire.hide_render = True
        loss = extra_loss()
        self.heated = []
        for i, plate in enumerate(self.plates[0]):
            mat = self.hot(f"warm plate {i}")
            plate.data.materials[1] = mat
            self.heated.append((mat, (loss[i] - 1) / (loss[0] - 1)))

    def pose_loss(self, t):
        self.view_slot(1)
        k = ease(t, 0.2, 1)
        self.aim((0, mix(1.55, 1.35, k), mix(5.6, 4.3, k)), (0, mix(2.36, 2.12, k), 0), 82, 8)
        for mat, share in self.heated:
            heat = share**0.6 * ease(t, 0, 0.8)
            base = [mix(cold, warm, heat) for cold, warm in zip(P.ALUMINIUM, (0.3, 0.04, 0.01))]
            mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*base, 1)
            self.glow(mat, 1.1 * heat)

    # 2: every joint in the spiral, then one bad one
    def build_joints(self):
        self.build_make()
        for obj, _, _, _ in self.bits:
            obj.data.materials[0] = self.bare
        self.bad = 12
        self.ember = self.hot("bad joint", (0, 0, 0), 0)
        self.bits[self.bad][1].data.materials[0] = self.ember
        lamp = bpy.data.lights.new("ember", "POINT")
        lamp.color, lamp.shadow_soft_size = HOT, 0.12
        self.ember_lamp = bpy.data.objects.new("ember", lamp)
        self.scene.collection.objects.link(self.ember_lamp)

    def pose_joints(self, t):
        n = len(self.bits) - 1
        fault = ease(t, 0.7, 0.95)
        for i, (obj, flash, _, layer) in enumerate(self.bits):
            obj.location = (layer * 0.05, 0, 0)
            if not flash:
                continue
            flash.location.x = layer * 0.05
            flash.hide_render = t < 0.08 + 0.5 * (i - 1) / n
            flash.scale = (1, 1, 1 + (1.6 * fault if i == self.bad else 0))
        self.glow(self.spark, mix(4, 0.25, ease(t, 0.66, 0.8)))
        tint = [mix(a, b, fault) for a, b in zip(P.GLOW, HOT)]
        self.ember.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (*tint, 1)
        self.glow(self.ember, mix(4, 9, fault))
        x, thick, wide = P.plate_table()[(self.bad - 1) // 2]
        up = x + thick / 2 + self.bits[self.bad][3] * 0.05
        self.ember_lamp.location = (0, -(P.TOOTH + wide + 0.22), up)
        self.ember_lamp.data.energy = 14 * fault
        a, target = math.radians(mix(-112, -72, ease(t))), (0, 0, 2.5)
        reach = mix(8.6, 7.2, ease(t))
        self.aim((reach * math.cos(a), reach * math.sin(a), 4.3), target, 62, 11)
        self.light(target, 6, (11, 11, 11, 7))

    # 3: coating thins over a sharp edge
    def build_coating(self):
        self.root = P.empty("plates")
        deck = P.material("backdrop", (0.02, 0.021, 0.023), 0, 0.6)
        P.box("tooth", (0.5, 6, 6), (-4.25, 3, 0), self.lam, self.root)
        P.box("back", (14, 0.2, 12), (0, 6.2, 0), deck, self.root)
        film, tall, gap = 0.1, 0.9, 0.05
        for k in range(4):
            z = (k - 1.5) * (tall + gap)
            wide = 5.6 - 0.32 * k
            x = -3.95 + wide / 2
            P.bar(f"coating {k}", wide, tall, 0.24, 0, 5, (x, z), self.enamel, self.root)
            P.bar(f"core {k}", wide - 2 * film, tall - 2 * film, 0.03, -0.012, 4.9, (x, z), self.cut_alu, self.root)
        self.corner = Vector((-3.95 + 5.6 - 0.32 * 2 - 0.13, -0.05, 0))
        self.arc = self.hot("arc", (0, 0, 0), 0)
        self.arcs = []
        for k in range(3):
            curve = bpy.data.curves.new(f"arc{k}", "CURVE")
            curve.dimensions, curve.bevel_depth = "3D", 0.011
            line = curve.splines.new("POLY")
            line.points.add(6)
            for i, point in enumerate(line.points):
                jag = 0.05 * math.sin(7.3 * i + 2.1 * k) * (0 < i < 6)
                point.co = (self.corner.x + jag, -0.05, -0.17 + 0.34 * i / 6, 1)
            curve.materials.append(self.arc)
            obj = bpy.data.objects.new(curve.name, curve)
            self.scene.collection.objects.link(obj)
            self.arcs.append(obj)
        lamp = bpy.data.lights.new("arc", "POINT")
        lamp.color, lamp.shadow_soft_size = HOT, 0.05
        self.arc_lamp = bpy.data.objects.new("arc", lamp)
        self.arc_lamp.location = self.corner + Vector((0.15, -0.35, 0))
        self.scene.collection.objects.link(self.arc_lamp)
        self.mark("edge", self.corner + Vector((0.08, 0, 0.09)), None)
        self.mark("flat", (-0.4, -0.02, 0.05), None)

    def pose_coating(self, t):
        k = ease(t, 0, 0.6)
        target = Vector((-0.9, 0, 0)).lerp(self.corner + Vector((-0.25, 0, 0)), k)
        self.aim(target + Vector((mix(2.6, 0.7, k), mix(-9, -3.4, k), mix(1.6, 0.35, k))), target, 58, 11)
        self.light(target, 6, (12, 9, 11, 9))
        live, beat = t > 0.68, round(t * 47)
        for i, arc in enumerate(self.arcs):
            arc.hide_render = not live or beat % 3 != i
        self.glow(self.arc, 14)
        self.arc_lamp.data.energy = (5 + 3 * (beat % 2)) * live

    # 4: wire suits any motor, a plate set suits one
    def build_tooling(self):
        self.root = P.empty("bench")
        spool = P.empty("spool", self.root)
        spool.location = (-2.55, 0, 0)
        for z in (-1.12, 1.0):
            P.lathe(f"flange{z}", P.tube(0.25, 1.35, z, z + 0.12, 0.03), self.black, spool)
        P.lathe("core", P.tube(0.25, 0.5, -1, 1), self.black, spool)
        turns, r = 22, 1 / 22
        wound = [(0.5, -1.0), *(
            (1.12 + r * math.sin(math.pi * k / 6), -1 + r * (2 * i + 1 - math.cos(math.pi * k / 6)))
            for i in range(turns) for k in range(7)
        ), (0.5, 1.0)]  # fmt: skip
        P.lathe("wound", wound, self.wire, spool)
        self.spool = spool
        self.kits = []
        full = P.TURNS
        for count in (full, 7):
            P.TURNS = count
            stand = P.empty(f"kit {count}", self.root)
            coil = P.empty(f"stack {count}", stand)
            coil.rotation_euler = (0, -math.pi / 2, 0)
            pieces = []
            for i, (_, v, f) in enumerate(P.coil_pieces(0.7)):
                layer = min(max(0, (i - 1) / 2), count - 1)
                pieces.append((P.add(f"kit{count}.{i}", v, f, self.bare, coil), layer / (count - 1)))
            self.kits.append((stand, pieces))
        P.TURNS = full
        self.mark("spool_foot", (-2.55, 0, -1.3), None)
        self.mark("kit_foot", (1.65, 0, -1.3), None)

    def pose_tooling(self, t):
        self.spool.rotation_euler = (math.radians(12), 0, 0.6 * t)
        swap = ease(t, 0.5, 0.85)
        for n, (stand, pieces) in enumerate(self.kits):
            stand.location = (1.65, 0, -2.22 + (6 * swap if n == 0 else -6 * (1 - swap)))
            stand.rotation_euler.z = math.radians(mix(-70, -20, t))
            stretch = 1.25 * ease(t, 0, 0.3) if n == 0 else 1.25
            for obj, share in pieces:
                obj.location.x = (share - 0.5) * stretch
        self.aim((0, -14.4, 4), (-0.45, 0, -0.05), 56, 11)
        self.light((0, 0, 0), 7, (15, 13, 13, 10))

    # 5: a finished coil cannot pass a wide tooth tip
    def build_layout(self):
        self.root = P.empty("teeth")
        axes = Matrix(((0, 1, 0), (0, 0, -1), (-1, 0, 0))).to_4x4()
        self.solid = []
        for name, x, tip in (("wide", -1.25, 0.43), ("straight", 1.25, 0)):
            base = P.empty(name, self.root)
            base.matrix_world = Matrix.Translation((x, 0, 2.2)) @ axes
            P.tooth_half(name + " steel", -P.HALF, P.HALF, self.lam, base, tip)
            coil = P.empty(name + " coil", base)
            for i, (_, v, f) in enumerate(P.coil_pieces(0.7)):
                P.add(f"{name}{i}", v, f, self.enamel, coil)
            self.solid.append(coil)
            self.mark(name + "_foot", (x, -0.45, -0.85), None)
        self.mark("tip", (-1.25 - 0.4, -0.45, 0.53), None)

    def pose_layout(self, t):
        # Both coils drop together. One lands on the tip and stays there.
        stop = P.COIL_OUT - P.TIP + 0.105
        drop = min(1, t / 0.62)
        fall = 3.6 * (1 - ease(drop))
        bump = 0.09 * abs(math.sin(9 * (t - 0.4))) * math.exp(-9 * max(0, t - 0.4)) if fall <= stop else 0
        self.solid[0].location.x = -max(fall, stop + bump)
        self.solid[1].location.x = -fall
        self.aim((mix(1.2, 0.5, ease(t)), -11, 3.5), (-0.25, 0, 0.36), 58)
        self.light((0, 0, 0.3), 6.5, (13, 12, 12, 9))

    # 6: the housing still has to shed the heat
    def build_warm(self):
        self.motor()
        node = self.black.node_tree.nodes["Principled BSDF"]
        node.inputs["Emission Color"].default_value = (1.0, 0.09, 0.012, 1)

    def pose_warm(self, t):
        self.spin(math.pi / 2 * t * 47 / 24)
        self.view_motor(0)
        self.glow(self.black, 0.06 * ease(t, 0, 0.5))
