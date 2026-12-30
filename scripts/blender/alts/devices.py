"""Everything that isn't a plain radial motor: joints, gears, fluid power, muscles.

Internal layouts are illustrative. Counts that the film states (teeth, lobes,
rollers, pole pairs) are drawn as stated.
"""

import math

import kit as K
import numpy as np
from kit import TAU, ease, mix, polar
from machines import HALF, concentrated, rotor_pm

LOOP, ONCE = True, False


def swing(t):
    """0 to 1 and back, eased, for clips that loop."""
    return 0.5 - 0.5 * math.cos(TAU * t)


def screw_mesh(r, depth, pitch, starts, z0, z1, seg=48, per=14, inward=False):
    """A thread as a displaced cylinder. Returns (verts, faces)."""
    rows = int((z1 - z0) / pitch * per) + 1
    verts = []
    for i in range(rows):
        z = z0 + (z1 - z0) * i / (rows - 1)
        for j in range(seg):
            u = (z / pitch - starts * j / seg) % 1
            h = depth * (1 - abs(2 * u - 1) * 2 if inward else abs(2 * u - 1) * 2 - 1) / 2
            verts.append(polar(r + h, TAU * j / seg, z))
    return verts, K.grid_faces(rows, seg)


class Devices:
    CLIPS = {
        "joint_explode": (110, ONCE),
        "axial_explode": (84, ONCE), "axial_loop": (48, LOOP), "axial_versus": (72, ONCE),
        "estat_explode": (84, ONCE), "estat_loop": (48, LOOP),
        "maggear_explode": (84, ONCE), "maggear_loop": (48, LOOP),
        "cyclo_explode": (84, ONCE), "cyclo_loop": (72, LOOP),
        "traction_loop": (60, LOOP),
        "screw_cut": (72, ONCE), "screw_loop": (72, LOOP),
        "capstan_loop": (72, LOOP),
        "eha_explode": (84, ONCE), "eha_loop": (72, LOOP),
        "muscle_loop": (72, LOOP),
        "sma_explode": (72, ONCE), "sma_loop": (60, LOOP),
        "hasel_loop": (60, LOOP),
        "sonic_explode": (72, ONCE), "sonic_loop": (48, LOOP),
        "brake_loop": (72, LOOP),
        "cage_make": (72, ONCE), "stack_make": (144, ONCE), "grind_make": (48, LOOP),
    }  # fmt: skip

    def begin(self, *names):
        self.root = K.empty("root")
        self.groups = {n: K.empty(n, self.root) for n in names}
        self.rest = {}
        return self.groups

    def pins(self, name, n, r, rad, z0, z1, mat, parent, start=0.0, seg=20):
        first = K.lathe(name, K.tube(0, rad, z0, z1, min(0.02, rad * 0.2)), mat, None, seg)
        for k in range(n):
            K.instance(first, f"{name}{k}", parent).location = polar(r, start + TAU * k / n, 0)
        K.bpy.data.objects.remove(first)

    def bearing(self, name, r0, r1, z, h, parent):
        w = (r1 - r0) * 0.3
        K.lathe(name, K.tube(r0, r0 + w, z - h, z + h), self.steel, parent)
        K.lathe(name, K.tube(r1 - w, r1, z - h, z + h), self.steel, parent)
        K.lathe(name, K.tube(r0 + w + 0.01, r1 - w - 0.01, z - h * 0.8, z + h * 0.8), self.dark, parent)

    # ------------------------------------------------- the reference joint

    def build_joint_explode(self):
        """A quasi-direct-drive joint: magnet motor, one planetary stage, driver."""
        g = self.begin("board", "housing", "stator", "rotor", "gears", "bearing", "flange")
        h = HALF + 0.2
        K.lathe("housing", [
            (0.7, -h - 0.2), (3.2, -h - 0.2), (3.35, -h - 0.05), (3.35, h + 1.2), (3.3, h + 1.25), (3.03, h + 1.25), (3.01, h + 1.23),
            (3.01, -h - 0.04), (0.9, -h - 0.04), (0.9, -h + 0.12), (0.7, -h + 0.12),
        ], self.black, g["housing"], 160)  # fmt: skip
        for k in range(24):
            K.box("rib", (0.16, 0.1, 1.5), (3.4, 0, 0.3), self.black, g["housing"], 0.03).rotation_euler.z = TAU * (k + 0.5) / 24
        z = -h - 0.42
        K.plate("pcb", [K.circle(2.9), K.circle(0.5)], z - 0.05, z + 0.05, self.board, g["board"])
        for k in range(6):
            a = TAU * k / 6 + 0.2
            K.box("fet", (0.62, 0.55, 0.14), (2.2, 0, z + 0.1), self.rubber, g["board"], 0.03).rotation_euler.z = a
            K.box("cap", (0.24, 0.36, 0.2), (1.35, 0, z + 0.12), self.brass, g["board"], 0.03).rotation_euler.z = a + 0.4
        K.box("mcu", (0.8, 0.8, 0.12), (-0.2, -1.15, z + 0.1), self.dark, g["board"], 0.02)
        g["stator"].location.z = g["rotor"].location.z = 0
        concentrated(self, g["stator"], [0, 0, 1, 1, 2, 2] * 2)
        rotor_pm(self, g["rotor"], self.marked)
        # Planetary stage: sun 12, planets 18, ring 48, so 5:1 with the ring held.
        g["gears"].location.z = self.rest["gears"] = 1.25
        module = 2.9 / 52
        K.plate("ring", [K.circle(2.95, 160), K.gear_outline(48, 24 * module, module * 2, inner=True)], -0.3, 0.3, self.dark, g["gears"])
        K.plate("sun", [K.gear_outline(12, 6 * module, module * 2), K.circle(0.14)], -0.32, 0.32, self.brass, g["gears"])
        for k in range(3):
            planet = K.plate("planet", [K.gear_outline(18, 9 * module, module * 2), K.circle(0.2)], -0.27, 0.27, self.lam, g["gears"])
            planet.location = polar(15 * module, TAU * k / 3, 0)
            planet.rotation_euler.z = TAU * k / 3 * (48 / 18 + 1) + math.pi / 18
            K.rod("pin", 0.19, polar(15 * module, TAU * k / 3, -0.36), polar(15 * module, TAU * k / 3, 0.36), self.dark, g["gears"])
        self.bearing("crossed roller", 2.0, 2.98, 1.85, 0.2, g["bearing"])
        z = 2.05
        K.lathe("flange", [
            (0.35, z), (1.95, z), (2.0, z + 0.05), (2.0, z + 0.3), (1.94, z + 0.36), (0.9, z + 0.36), (0.86, z + 0.3), (0.4, z + 0.3), (0.35, z + 0.25),
        ], self.steel, g["flange"])  # fmt: skip
        self.pins("bolt", 8, 1.45, 0.12, z + 0.34, z + 0.37, self.rubber, g["flange"])
        for name, point in {
            "board": (-2.6, 0, z - 2.9), "housing": (-3.35, 0, 0.4), "stator": (-2.6, 0, HALF), "rotor": (1.6, 0, HALF),
            "gears": (-2.5, 0, 0.3), "bearing": (-2.5, 0, 2.05), "flange": (-1.6, 0, z + 0.3),
        }.items():  # fmt: skip
            self.mark(name, point, g[name])

    def pose_joint_explode(self, t):
        self.spread(t, {"board": -8.3, "housing": -6.0, "stator": -2.7, "rotor": 0.3, "gears": 2.3, "bearing": 3.9, "flange": 5.6}, 31)

    # ---------------------------------------------------------- axial flux

    def disc_rotor(self, parent, face, mat, poles=16):
        """Steel disc with flat magnets. `face` is +1 when the magnets look up."""
        z = -0.14 if face > 0 else 0.14
        K.lathe("disc", K.tube(0.45, 2.95, z - 0.1, z + 0.1), self.lam, parent, 160)
        for k in range(poles):
            a, half = TAU * k / poles, math.pi / poles * 0.86
            loop = [polar(1.5, a + half * s) for s in (-1, 0, 1)] + [polar(2.85, a + half * s) for s in (1, 0.5, 0, -0.5, -1)]
            K.plate("magnet", [loop], *sorted((z + 0.1 * face, z + 0.26 * face)), mat, parent, 0.012)

    def axial_stator(self, parent, teeth=12):
        half = math.pi / teeth
        core = [polar(1.55, half * 0.5 * s) for s in (-1, 1)] + [polar(2.78, half * 0.68 * s) for s in (1, -1)]
        # offset_loop wants a counter-clockwise outline.
        core = [core[0], core[3], core[2], core[1]]
        coil = K.join("coil", K.ring_wire(K.wound(core, -0.42, 0.42, 2, 0.045), 0.045, 8), self.phase[0])
        for k in range(teeth):
            K.plate("core", [core], -0.5, 0.5, self.lam, parent, 0.01).rotation_euler.z = TAU * k / teeth
            obj = K.instance(coil, "coil", parent)
            obj.rotation_euler.z = TAU * k / teeth
            obj.material_slots[0].link, obj.material_slots[0].material = "OBJECT", self.phase[k % 3]
        K.bpy.data.objects.remove(coil)
        K.lathe("rim", K.tube(3.03, 3.2, -0.45, 0.45), self.black, parent, 160)
        K.lathe("core hub", K.tube(1.05, 1.3, -0.3, 0.3), self.black, parent)

    def build_axial_explode(self):
        g = self.begin("base", "low", "stator", "high", "cover", "shaft")
        K.lathe("base", [(0.6, -1.2), (3.2, -1.2), (3.35, -1.05), (3.35, 0.1), (3.25, 0.1), (3.21, -0.95), (0.6, -0.95)], self.black, g["base"], 160)
        self.cables(g["base"], z=-0.6)
        self.disc_rotor(g["low"], 1, self.magnet)
        self.axial_stator(g["stator"])
        self.disc_rotor(g["high"], -1, self.magnet)
        K.lathe("cover", [(0.9, 0.95), (3.25, 0.95), (3.35, 0.9), (3.35, 1.05), (3.15, 1.25), (0.9, 1.25)], self.black, g["cover"], 160)
        K.lathe("shaft", K.tube(0.12, 0.43, -0.6, 1.7), self.steel, g["shaft"])
        K.lathe("shaft hub", K.tube(0.3, 0.8, 1.35, 1.6), self.steel, g["shaft"])
        self.rest = {"low": -0.72, "high": 0.72}
        for name, point in {"low": (-2.4, 0, 0.1), "stator": (-2.9, 0, 0.45), "high": (-2.4, 0, 0.1), "cover": (-3, 0, 1.2)}.items():
            self.mark(name, point, g[name])

    def pose_axial_explode(self, t):
        self.spread(t, {"base": -6.0, "low": -3.2, "stator": -0.9, "high": 1.6, "cover": 3.8, "shaft": 5.4}, tip=66)

    def build_axial_loop(self):
        g = self.begin("low", "stator", "high")
        g["low"].location.z, g["high"].location.z = -1.15, 1.45
        self.disc_rotor(g["low"], 1, self.magnet)
        self.axial_stator(g["stator"])
        self.disc_rotor(g["high"], -1, self.magnet)
        self.mark("disc", (-2.0, -2.0, 1.45))
        self.mark("coil", (0.4, -2.9, 0))
        self.mark("gap", (-2.3, -1.9, 0.8))

    def pose_axial_loop(self, t):
        for name in ("low", "high"):
            self.groups[name].rotation_euler.z = TAU / 8 * t
        for i in range(3):
            K.glow(self.phase[i], 0.42 * max(0, math.cos(TAU * (t - i / 3))) ** 1.5, K.CYAN)
        self.aim((0, -14.5, 3.6), (0, 0, 0.1), 47)
        self.cam.data.shift_x = -0.11  # leave the left of the frame for captions
        self.light((0, 0, 0), 9, (12, 20, 20, 5))

    def build_axial_versus(self):
        """Same magnets-and-coils job, two ways to face them. Arrows are drawn later."""
        self.begin()
        left, right = K.empty("radial", self.root), K.empty("axial", self.root)
        left.location.x, right.location.x = -3.6, 3.6
        self.pair = [left, right]
        from machines import Machine

        self.radial = Machine(self, "pm", left)
        low, high, mid = (K.empty(n, right) for n in ("low", "high", "mid"))
        self.disc_rotor(low, 1, self.magnet)
        self.disc_rotor(high, -1, self.magnet)
        self.axial_stator(mid)
        self.discs = (low, high)
        self.mark("left_foot", (-3.6, -3.2, -0.6))
        self.mark("right_foot", (3.6, -3.2, -0.6))

    def pose_axial_versus(self, t):
        k = ease(t, 0.1, 0.8)
        self.radial.rotor.low.location.z = 2.6 * k
        self.discs[0].location.z, self.discs[1].location.z = -0.86 - 1.3 * k, 0.86 + 1.3 * k
        for side in self.pair:
            side.rotation_euler.z = 0.5 * ease(t)
        self.aim((0, -20, 10.5), (0, 0, -0.25), 44)
        self.light((0, 0, 0), 11, (12, 16, 16, 5))

    # ------------------------------------------------------- electrostatic

    def electrode_disc(self, name, count, mats, parent, r0=1.0, r1=2.75):
        """A thin printed disc with radial copper traces on its top face."""
        K.lathe(name, K.tube(r0 - 0.25, r1 + 0.15, -0.035, 0.03, 0.005), self.board, parent, 160)
        half = math.pi / count * 0.55
        for p, mat in enumerate(mats):
            pieces = []
            for k in range(p, count, len(mats)):
                a = TAU * k / count
                v = [polar(r, a + half * s, 0.034) for r, s in ((r0, -1), (r0, 1), (r1, 1), (r1, -1))]
                pieces.append((v, [(0, 1, 2, 3)][:1]))
            K.join(f"{name} traces", [(v, [(3, 2, 1, 0)]) for v, _ in pieces], mat, parent, 0)

    def build_estat_explode(self):
        g = self.begin("case", "s0", "r0", "s1", "r1", "s2", "r2", "s3", "cover", "shaft")
        K.lathe("case", [(0.6, -1.0), (3.2, -1.0), (3.35, -0.85), (3.35, 0.7), (3.02, 0.7), (3.02, -0.75), (0.6, -0.75)], self.black, g["case"], 160)
        for i in range(4):
            self.electrode_disc(f"stator{i}", 96, [self.copper], g[f"s{i}"])
            self.rest[f"s{i}"] = -0.54 + 0.36 * i
        for i in range(3):
            self.electrode_disc(f"rotor{i}", 96, [self.enamel], g[f"r{i}"], 0.8, 2.6)
            self.rest[f"r{i}"] = -0.36 + 0.36 * i
        K.lathe("cover", [(0.9, 0.75), (3.35, 0.75), (3.35, 0.9), (3.2, 1.05), (0.9, 1.05)], self.black, g["cover"], 160)
        K.lathe("shaft", K.tube(0.12, 0.5, -0.6, 1.6), self.steel, g["shaft"])
        self.mark("stator", (-2.6, 0, 0.05), g["s1"])
        self.mark("rotor", (-2.4, 0, 0.05), g["r1"])
        self.mark("case", (-3.3, 0, 0.4), g["case"])

    def pose_estat_explode(self, t):
        far = {"case": -6.4, "cover": 4.6, "shaft": 6.0}
        far |= {n: -4.0 + 1.12 * i for i, n in enumerate(("s0", "r0", "s1", "r1", "s2", "r2", "s3"))}
        self.spread(t, far, tip=62)

    def build_estat_loop(self):
        """Close on two plates: charged strips chase each other round."""
        g = self.begin("stator", "rotor")
        self.traces = [K.material(f"trace{i}", K.COPPER, 1.0, 0.34, None, 0, K.CYAN) for i in range(3)]
        self.electrode_disc("stator", 72, self.traces, g["stator"], 1.2, 3.0)
        self.rotor_mats = [K.material(f"rtrace{i}", K.COPPER, 1.0, 0.3, None, 0, K.CYAN) for i in range(3)]
        self.electrode_disc("rotor", 72, self.rotor_mats, g["rotor"], 1.2, 3.0)
        # Cut the rotor back to a wedge-free view by sliding it up and sideways on screen.
        g["rotor"].location = (0, 0, 0.7)
        K.lathe("shaft", K.tube(0.1, 0.55, -0.8, 1.6), self.steel, self.root)
        K.glow(self.rotor_mats[0], 0.8)
        self.mark("rotor", (1.9, -1.9, 0.74))
        self.mark("stator", (1.5, -2.6, 0.03))
        self.mark("gap", (3.1, -0.6, 0.35))

    def pose_estat_loop(self, t):
        self.groups["rotor"].rotation_euler.z = TAU / 24 * t
        for i in range(3):
            K.glow(self.traces[i], 0.9 * max(0, math.cos(TAU * (t - i / 3) - 1.0)) ** 1.5)
        self.aim((0, -9.0, 3.6), (0, -0.4, 0.3), 54, 11)
        self.cam.data.shift_x = -0.09  # leave the left of the frame for captions
        self.light((0, 0, 0.3), 8, (12, 18, 18, 6))

    # ------------------------------------------------------- magnetic gear

    # 4 pole pairs inside, 22 outside, 26 steel pieces between: 22 / 4 = 5.5 to 1.
    INNER, OUTER = 4, 22

    def arcs(self, name, n, r0, r1, z, mats, parent, fill=0.94):
        half = math.pi / n * fill
        for i, mat in enumerate(mats):
            for k in range(i, n, len(mats)):
                K.lathe(f"{name}{k}", K.tube(r0, r1, -z, z, 0.015), mat, parent, max(4, 64 // n), (TAU * k / n - half, TAU * k / n + half))

    def maggear(self, g):
        n, s = self.magnet, self.dark
        K.lathe("core", K.tube(0.45, 1.35, -0.6, 0.6), self.lam, g["inner"])
        self.arcs("in", self.INNER * 2, 1.35, 1.62, 0.6, (n, s), g["inner"], 0.97)
        self.arcs("mod", self.INNER + self.OUTER, 1.72, 1.98, 0.62, (self.enamel,), g["mod"], 0.5)
        for z in (-0.68, 0.68):
            K.lathe("mod ring", K.tube(1.7, 2.0, z - 0.05, z + 0.05), self.rubber, g["mod"])
        self.arcs("out", self.OUTER * 2, 2.08, 2.3, 0.6, (n, s), g["outer"], 0.96)
        K.lathe("outer iron", K.tube(2.3, 2.65, -0.6, 0.6), self.lam, g["outer"], 160)
        K.lathe("shaft", K.tube(0.1, 0.45, -1.0, 1.2), self.steel, g["inner"])

    def build_maggear_explode(self):
        g = self.begin("case", "outer", "mod", "inner", "cover")
        self.maggear(g)
        K.lathe("case", [(0.6, -1.15), (2.9, -1.15), (3.0, -1.05), (3.0, 0.75), (2.7, 0.75), (2.7, -0.9), (0.6, -0.9)], self.black, g["case"], 160)
        K.lathe("cover", [(0.6, 0.8), (3.0, 0.8), (3.0, 0.95), (2.85, 1.1), (0.6, 1.1)], self.black, g["cover"], 160)
        for name, x in (("outer", -2.5), ("mod", -1.85), ("inner", -1.5)):
            self.mark(name, (x, 0, 0.6), g[name])

    def pose_maggear_explode(self, t):
        self.spread(t, {"case": -5.6, "outer": -2.8, "mod": 0.1, "inner": 2.6, "cover": 5.2}, 27)

    def build_maggear_loop(self):
        g = self.begin("outer", "mod", "inner")
        self.maggear(g)
        self.mark("outer", (1.6, 1.5, 0.6))
        self.mark("mod", (-1.85, 0.2, 0.7))
        self.mark("inner", (1.0, -1.1, 0.6))

    def pose_maggear_loop(self, t):
        self.groups["inner"].rotation_euler.z = TAU / self.INNER * t
        self.groups["outer"].rotation_euler.z = -TAU / self.OUTER * t
        self.aim((0, -6.2, 10.4), (0, -0.05, 0), 44)
        self.cam.data.shift_x = -0.125  # leave the left of the frame for captions
        self.light((0, 0, 0), 8, (12, 22, 22, 9))

    # ----------------------------------------------------------- cycloidal

    LOBES, PINS, ECC = 10, 11, 0.115

    def cyclo_disc(self, name, parent, mat):
        """The lobed disc for 11 pins of radius 0.19 on a 2.5 circle."""
        r, rp, e, n, out = 2.5, 0.19, self.ECC, self.PINS, []
        for i in range(660):
            a = TAU * i / 660
            psi = math.atan2(math.sin((1 - n) * a), r / (e * n) - math.cos((1 - n) * a))
            out.append((r * math.cos(a) - rp * math.cos(a + psi) - e * math.cos(n * a), -r * math.sin(a) + rp * math.sin(a + psi) + e * math.sin(n * a)))
        holes = [K.circle(0.2 + e, 32, polar(1.42, TAU * k / 5)) for k in range(5)]
        return K.plate(name, [out, K.circle(0.72), *holes], -0.17, 0.17, mat, parent, 0.012)

    def cyclo(self, g):
        K.lathe("ring", K.tube(2.62, 3.1, -0.55, 0.55), self.lam, g["ring"], 160)
        self.pins("pin", self.PINS, 2.5, 0.185, -0.55, 0.55, self.steel, g["ring"], 0, 28)
        self.discs = [self.cyclo_disc("disc a", g["discs"], self.enamel), self.cyclo_disc("disc b", g["discs"], self.dark)]
        self.pins("output pin", 5, 1.42, 0.195, -0.7, 0.55, self.steel, g["out"], 0, 28)
        K.lathe("output plate", K.tube(0.5, 2.1, -1.0, -0.7), self.steel, g["out"])
        K.lathe("shaft", K.tube(0.12, 0.42, -0.8, 1.2), self.steel, g["cam"])
        for z, s in ((0.2, 1), (-0.2, -1)):
            K.lathe("cam", K.tube(0.4, 0.7, z - 0.17, z + 0.17), self.brass, g["cam"]).location.x = s * self.ECC

    def turn_cyclo(self, a):
        """Input at angle `a`; each disc wobbles and creeps back one lobe per turn."""
        self.groups["cam"].rotation_euler.z = a
        self.groups["out"].rotation_euler.z = -a / self.LOBES
        for obj, s, z in zip(self.discs, (1, -1), (0.2, -0.2)):
            obj.location = (*polar(self.ECC * s, a), z)
            obj.rotation_euler.z = -a / self.LOBES + (0 if s > 0 else math.pi / self.LOBES)

    def build_cyclo_explode(self):
        g = self.begin("out", "ring", "discs", "cam", "cover")
        self.cyclo(g)
        K.lathe("cover", [(0.6, 0.65), (3.1, 0.65), (3.1, 0.85), (2.95, 1.0), (0.6, 1.0)], self.black, g["cover"], 160)
        self.turn_cyclo(0)
        for name, x in (("out", -1.9), ("ring", -2.9), ("discs", -2.2), ("cam", -0.5)):
            self.mark(name, (x, 0, 0.4), g[name])

    def pose_cyclo_explode(self, t):
        self.spread(t, {"out": -5.4, "ring": -2.7, "discs": 0.2, "cam": 2.6, "cover": 5.0}, 27)
        for obj, z in zip(self.discs, (0.2, -0.2)):
            obj.location.z = z * (1 + 1.6 * ease(t, 0.3, 0.9))

    def build_cyclo_loop(self):
        g = self.begin("out", "ring", "discs", "cam")
        self.cyclo(g)
        self.mark("pin", (*polar(2.5, TAU * 2 / 11), 0.55))
        self.mark("disc", (-1.9, -0.75, 0.4))
        self.mark("cam", (0.5, -0.3, 0.4))
        self.mark("out", (*polar(1.42, -TAU / 5), 0.55))

    def pose_cyclo_loop(self, t):
        # Two input turns bring the five output holes back on themselves.
        self.turn_cyclo(2 * TAU * t)
        self.aim((0, -5.6, 11.6), (0, -0.05, 0), 45)
        self.cam.data.shift_x = -0.125  # leave the left of the frame for captions
        self.light((0, 0, 0), 8, (8, 14, 14, 5))

    # ------------------------------------------------------ traction drive

    def build_traction_loop(self):
        """Smooth stepped rollers wedged between a sun and two rings."""
        g = self.begin("rings", "sun")
        self.rollers = []
        K.lathe("fixed ring", K.tube(2.6, 3.1, -0.62, -0.05), self.lam, g["rings"], 160)
        K.lathe("sun roller", K.tube(0.2, 1.0, -0.62, 0.72, 0.03), self.steel, g["sun"])
        K.box("key", (0.1, 0.5, 0.05), (0.6, 0, 0.73), self.dark, g["sun"], 0.01)
        for k in range(6):
            r = K.empty(f"roller{k}", self.root)
            K.lathe("roller", K.tube(0.52, 0.8, -0.62, -0.03, 0.03), self.enamel, r)
            K.lathe("roller", K.tube(0.5, 0.74, 0.0, 0.62, 0.03), self.enamel, r)
            K.box("tick", (0.2, 0.05, 0.02), (0.62, 0, 0.625), self.rubber, r, 0.004)
            self.rollers.append(r)
        self.mark("roller", (*polar(1.8, -2.4), 0.6))
        self.mark("ring", (2.85, 0.4, -0.05))
        self.mark("sun", (0.4, -0.7, 0.7))

    def pose_traction_loop(self, t):
        # Rolling without slip on a sun of 1.0 inside a ring of 2.6: carrier turns 1/3.6 of the sun.
        carrier = TAU / 6 * t
        self.groups["sun"].rotation_euler.z = carrier * 3.6
        for k, r in enumerate(self.rollers):
            a = carrier + TAU * k / 6
            r.location = polar(1.8, a, 0)
            r.rotation_euler.z = -carrier * 2.6 / 0.8 + a
        self.aim((0, -6.2, 11), (0, -0.05, 0), 45)
        self.cam.data.shift_x = -0.125  # leave the left of the frame for captions
        self.light((0, 0, 0), 8, (8, 14, 14, 5))

    # ----------------------------------------------- planetary roller screw

    def roller_screw(self, half):
        """Screw along x after the root is laid down. `half` cuts the nut open."""
        self.root = K.empty("root")
        self.root.rotation_euler.y = math.pi / 2
        self.nut, self.screw = K.empty("nut", self.root), K.empty("screw", self.root)
        pitch = 0.17
        v, f = screw_mesh(0.9, 0.11, pitch, 5, -6.2, 6.2, 60, 10)
        K.add("screw", v, f, self.steel, self.screw, 28)
        K.lathe("journal", K.tube(0, 0.7, 6.2, 7.4), self.steel, self.screw)
        self.satellites = []
        first = None
        for k in range(8):
            seat = K.empty(f"seat{k}", self.nut)
            if first is None:
                v, f = screw_mesh(0.3, 0.09, pitch, 1, -1.25, 1.25, 24, 10)
                first = K.add("roller", v, f, self.enamel, seat, 28)
            else:
                K.instance(first, "roller", seat)
            K.lathe("roller pin", K.tube(0, 0.16, -1.55, 1.55), self.steel, seat, 20)
            self.satellites.append(seat)
        # The front half of the nut lifts away to show the rollers.
        self.nut_front = K.empty("nut front", self.nut)
        for home, arc in ((self.nut, (0, math.pi)), (self.nut_front, (math.pi, TAU))):
            arc = (arc[0] - 0.35, arc[1] - 0.35)
            K.lathe("nut", K.tube(1.56, 2.15, -1.45, 1.45, 0.03), self.black, home, 80, arc)
            K.lathe("flange", K.tube(1.6, 2.75, -1.75, -1.45, 0.03), self.black, home, 80, arc)
        for z in (-1.42, 1.42):
            K.lathe("cage", K.tube(0.97, 1.5, z - 0.05, z + 0.05), self.brass, self.nut)
        self.mark("roller", (-0.25, -1.45, 0.3), self.nut)
        self.mark("screw", (0, -0.9, 2.9), self.root)
        self.mark("nut", (1.95, 0, -0.6), self.nut)

    def roll(self, turns):
        """Nut held from turning: rollers orbit at 3/8 of the screw's speed."""
        self.screw.rotation_euler.z = TAU * turns
        orbit = TAU * turns * 3 / 8
        for k, seat in enumerate(self.satellites):
            a = orbit + TAU * k / 8
            seat.location = polar(1.2, a, 0)
            seat.rotation_euler.z = -orbit * 4 + a
        return -turns * 0.17 * 5

    def view_screw(self, k):
        self.aim((mix(2.5, 0.6, k), mix(-15.5, -11.5, k), mix(5.5, 4.2, k)), (0, 0, 0), 56)
        self.light((0, 0, 0), 8.5, (15, 18, 18, 9))

    def build_screw_cut(self):
        self.roller_screw(True)

    def pose_screw_cut(self, t):
        self.roll(0)
        k = ease(t, 0.15, 0.75)
        self.nut_front.location = (6.8 * k * k, -2.6 * k, 0)  # off the rollers, then down out of the frame
        self.view_screw(ease(t, 0.3, 1))

    def build_screw_loop(self):
        self.roller_screw(True)
        for part in self.nut_front.children:
            part.hide_render = True

    def pose_screw_loop(self, t):
        self.nut.location.z = self.roll(0.8 * (swing(t) - 0.5))  # slow enough that threads do not strobe
        self.view_screw(1)

    # ------------------------------------------------------------- capstan

    def build_capstan_loop(self):
        g = self.begin("small", "large")
        g["large"].location, g["small"].location = (1.6, 0, 0), (-2.55, 0, 0)
        K.plate("sector", [K.circle(3.0, 160), *[K.circle(0.62, 40, polar(1.75, TAU * k / 6 + 0.5)) for k in range(6)], K.circle(0.4)], -0.35, 0.35, self.black, g["large"], 0.02)
        K.lathe("groove", K.tube(2.98, 3.03, -0.33, 0.33), self.bare, g["large"], 160)
        K.lathe("hub", K.tube(0.3, 0.7, -0.45, 0.6), self.steel, g["large"])
        K.lathe("arm", K.tube(0.12, 0.3, -0.45, 0.9), self.steel, g["large"])
        K.box("mark", (0.5, 0.1, 0.03), (2.55, 0, 0.36), self.steel, g["large"], 0.01)
        K.lathe("drum", K.tube(0.12, 0.5, -0.55, 0.55), self.steel, g["small"])
        K.lathe("motor", K.tube(0, 1.0, -2.2, -0.65, 0.05), self.black, g["small"])
        K.box("mark", (0.3, 0.08, 0.03), (0.32, 0, 0.56), self.dark, g["small"], 0.01)
        # Cable: wrapped on the drum, then a figure-of-eight run onto the big wheel.
        d, big, small = 4.15, 3.06, 0.54
        tilt = math.acos((big + small) / d)
        for s, z in ((1, 0.16), (-1, -0.16)):
            pts = [polar(big, math.pi - s * (tilt + 0.0) - s * k * 0.12, z) for k in range(18, -1, -1)]
            pts = [(1.6 + x, y, q) for x, y, q in pts]
            a = -s * tilt
            for k in range(45):
                b = a + s * k * 0.16
                pts.append((-2.55 + small * math.cos(b), small * math.sin(b), z * (1 - k / 45)))
            K.cable("cable", pts, 0.032, self.enamel, self.root, smooth=False)
        self.mark("drum", (-2.75, -0.45, 0.5))
        self.mark("wheel", (2.4, -2.4, 0.35))
        self.mark("cable", (-1.55, 0.62, 0.16))

    def pose_capstan_loop(self, t):
        a = math.radians(24) * math.sin(TAU * t)
        self.groups["large"].rotation_euler.z = a
        self.groups["small"].rotation_euler.z = -a * 3.06 / 0.54
        self.aim((0.6, -10, 10.2), (0.55, -0.1, -0.2), 52)
        self.light((0, 0, 0), 8, (11, 16, 16, 6))

    # --------------------------------------------------- electrohydrostatic

    def build_eha(self):
        g = self.begin("motor", "pump", "block", "tank", "barrel", "piston")
        # Everything lies along x: motor and pump on top, cylinder below.
        def lay(name, profile, mat, parent, x, y, z, seg=96, arc=(0, TAU)):
            obj = K.lathe(name, profile, mat, parent, seg, arc)
            obj.rotation_euler.y = math.pi / 2
            obj.location = (x, y, z)
            return obj

        lay("motor", K.tube(0, 1.0, 0, 2.6, 0.08), self.black, g["motor"], -4.4, 0, 1.6)
        for k in range(18):
            fin = K.box("fin", (2.0, 0.05, 0.14), (0, 0, 0), self.black, g["motor"], 0.01)
            a = TAU * k / 18
            fin.location = (-3.1, 1.04 * math.cos(a), 1.6 + 1.04 * math.sin(a))
            fin.rotation_euler.x = a - math.pi / 2
        lay("coupling", K.tube(0, 0.4, 0, 0.5), self.steel, g["motor"], -1.8, 0, 1.6)
        lay("pump", K.tube(0, 0.95, 0, 1.3, 0.06), self.enamel, g["pump"], -1.3, 0, 1.6)
        lay("pump face", K.tube(0, 0.6, 0, 0.12), self.steel, g["pump"], -1.42, 0, 1.6)
        K.box("block", (1.7, 1.7, 1.6), (0.95, 0, 1.35), self.bare, g["block"], 0.06)
        for y in (-0.45, 0.45):
            K.rod("valve", 0.24, (0.95, y, 2.1), (0.95, y, 2.6), self.brass, g["block"], 6)
        lay("tank", K.tube(0, 0.62, 0, 1.9, 0.25), self.steel, g["tank"], 1.95, 0, 1.6)
        lay("barrel", K.tube(0.85, 1.08, 0, 7.0, 0.02), self.steel, g["barrel"], -3.6, 0, -0.75, 96, (-0.35, math.pi + 0.35))
        for x in (-3.9, 3.3):
            lay("end", K.tube(0.3 if x > 0 else 0, 1.2, 0, 0.35, 0.04), self.black, g["barrel"], x, 0, -0.75)
        for x in (-2.9, 2.6):
            K.rod("port", 0.16, (x, 0, 0.2), (x, 0, 0.75), self.steel, g["barrel"])
        K.cable("pipe", [(-2.9, 0, 0.7), (-2.6, 0, 0.62), (0.2, 0, 0.62), (0.4, 0, 0.8)], 0.11, self.steel, g["barrel"])
        K.cable("pipe", [(2.6, 0, 0.7), (2.3, 0, 0.62), (1.9, 0, 0.62), (1.6, 0, 0.8)], 0.11, self.steel, g["barrel"])
        lay("piston", K.tube(0, 0.83, -0.25, 0.25, 0.03), self.enamel, g["piston"], 0, 0, -0.75)
        lay("rod", K.tube(0, 0.28, 0.2, 5.4), self.steel, g["piston"], 0, 0, -0.75, 40)
        lay("eye", K.tube(0, 0.42, 5.3, 5.8, 0.05), self.dark, g["piston"], 0, 0, -0.75, 40)
        self.oil = [K.material(f"oil{i}", (0.10, 0.045, 0.01), 0.0, 0.12, None, 0.8, K.CYAN) for i in range(2)]
        self.fluid = [lay(f"oil{i}", K.tube(0.0 if i == 0 else 0.29, 0.82, 0, 1, 0.001), self.oil[i], g["barrel"], 0, 0, -0.75, 64) for i in range(2)]
        for name, p in {"motor": (-3.6, -0.7, 2.3), "pump": (-0.7, -0.6, 2.3), "block": (0.9, -0.85, 1.9), "tank": (2.9, -0.4, 2.0), "barrel": (-3.2, -0.6, -1.6)}.items():
            self.mark(name, p, g[name])
        self.mark("piston", (0, -0.8, -0.75), g["piston"])
        self.mark("rod", (4.6, -0.2, -0.6), g["piston"])

    def set_piston(self, x, push):
        self.groups["piston"].location.x = x
        for obj, a, b in zip(self.fluid, (-3.55, x + 0.26), (x - 0.26, 3.3)):
            obj.location.x, obj.scale.z = a, max(0.01, b - a)
        for mat, p in zip(self.oil, (max(0, push), max(0, -push))):
            K.glow(mat, 0.35 * p)

    def view_eha(self, k=0.0):
        self.aim((mix(1.5, 0, k), mix(-20, -27, k), mix(5.6, 6.6, k)), (mix(0.6, 0.9, k), 0, mix(0.35, 0.7, k)), 56)
        self.light((0, 0, 0), 9.5, (16, 18, 18, 8))

    build_eha_explode = build_eha_loop = build_eha

    def pose_eha_explode(self, t):
        self.set_piston(-1.0, 0)
        self.view_eha(ease(t))
        for i, (name, d) in enumerate({"motor": (-1.9, 1.3), "pump": (-0.7, 1.3), "block": (0.5, 1.3), "tank": (1.7, 1.3), "barrel": (0, -0.9), "piston": (2.6, -0.9)}.items()):
            k = ease(t, 0.06 * i, 0.6 + 0.06 * i)
            self.groups[name].location.x = d[0] * k + (-1.0 if name == "piston" else 0)
            self.groups[name].location.z = d[1] * k
        for obj in self.fluid:
            obj.hide_render = t > 0.35

    def pose_eha_loop(self, t):
        self.set_piston(-1.7 * math.cos(TAU * t), math.sin(TAU * t))
        self.view_eha()

    # ------------------------------------------------------- fluid muscle

    def build_muscle_loop(self):
        """A braided sleeve that gets shorter as it gets fatter."""
        self.begin()
        self.fibres, self.sleeve = [], None
        self.turns, self.length, self.strand = 2.2, 5.6, None
        self.rows, self.count = 60, 22
        self.strand = math.hypot(self.length, TAU * self.turns * 0.42)
        rubber = K.material("bladder", (0.02, 0.021, 0.023), 0.0, 0.45, None, 0.2)
        braid = K.material("braid", K.CYAN, 0.1, 0.45, None, 0.2)
        self.sleeve = K.add("bladder", [(0, 0, 0)] * (self.rows * 48), K.grid_faces(self.rows, 48), rubber, self.root, 60)
        self.sleeve.data.shade_smooth()
        for s in (1, -1):
            faces = [f for k in range(self.count) for f in K.grid_faces(self.rows, 6, True, k * self.rows * 6)]
            obj = K.add("braid", [(0, 0, 0)] * (self.rows * 6 * self.count), faces, braid, self.root, 60)
            self.fibres.append((obj, s))
        self.caps = [K.empty("top cap", self.root), K.empty("low cap", self.root)]
        for cap, s in zip(self.caps, (1, -1)):
            K.lathe("ferrule", K.tube(0, 0.52, *sorted((-0.3 * s, 0.35 * s)), 0.04), self.bare, cap)
            K.lathe("nut", K.tube(0, 0.3, *sorted((0.35 * s, 0.75 * s)), 0.03), self.steel, cap, 6)
        K.rod("hose", 0.12, (0, 0, 0.7), (0, 0, 3), self.rubber, self.caps[0])
        K.lathe("weight", K.tube(0, 1.0, -2.0, -0.95, 0.06), self.dark, self.caps[1])
        K.rod("hook", 0.09, (0, 0, -1.0), (0, 0, -0.7), self.steel, self.caps[1])
        self.mark("braid", (0.5, -0.3, 0.6))
        self.mark("weight", (0.9, -0.4, -1.4), self.caps[1])

    def pose_muscle_loop(self, t):
        k = swing(t)
        length = self.length * (1 - 0.25 * k)
        # Fibres keep their length, so the radius follows from the geometry.
        r = math.sqrt(self.strand**2 - length**2) / (TAU * self.turns)
        top, z = 3.0, np.linspace(0, 1, self.rows)
        neck = 0.42 + (r - 0.42) * np.clip(np.sin(np.pi * z) * 2.2, 0, 1) ** 0.8
        zz = top - length * z
        a = TAU * np.arange(48) / 48
        K.move(self.sleeve, np.stack([neck[:, None] * np.cos(a), neck[:, None] * np.sin(a), np.broadcast_to(zz[:, None], (self.rows, 48))], -1))
        b = TAU * np.arange(6) / 6
        for obj, s in self.fibres:
            all_points = []
            for f in range(self.count):
                turn = s * TAU * self.turns * z + TAU * f / self.count
                lift = 0.022 + 0.012 * np.sin(z * 60 * 1.0 + f * math.pi) * s
                c = np.stack([(neck + lift) * np.cos(turn), (neck + lift) * np.sin(turn), zz], -1)
                out = np.stack([np.cos(turn), np.sin(turn), 0 * turn], -1)
                along = np.gradient(c, axis=0)
                along /= np.linalg.norm(along, axis=1)[:, None]
                side = np.cross(along, out)
                all_points.append(c[:, None] + 0.026 * (np.cos(b)[None, :, None] * out[:, None] * 0.8 + np.sin(b)[None, :, None] * side[:, None] * 1.7))
            K.move(obj, np.concatenate(all_points))
        self.caps[0].location.z, self.caps[1].location.z = top, top - length
        self.aim((0, -23, 1.2), (0, 0, -0.7), 56)
        self.light((0, 0, 0), 8.5, (13, 18, 18, 9))

    # -------------------------------------------------- shape memory alloy

    def build_sma(self):
        """A phone-camera lens carried by eight thin wires, two on each side."""
        g = self.begin("base", "lens", "wires", "can")
        K.box("base", (4.4, 4.4, 0.3), (0, 0, -1.5), self.dark, g["base"], 0.04)
        K.box("sensor", (2.0, 2.0, 0.08), (0, 0, -1.32), self.board, g["base"], 0.02)
        for sx, sy in ((1, 1), (-1, -1)):
            K.box("post", (0.42, 0.42, 2.3), (sx * 1.95, sy * 1.95, -0.25), self.steel, g["base"], 0.03)
        square = [(1.55, -1.55), (1.55, 1.55), (-1.55, 1.55), (-1.55, -1.55)]
        K.plate("carrier", [K.offset_loop(square, 0.1), K.circle(1.3)], -0.8, 0.6, self.black, g["lens"], 0.03)
        for sx, sy in ((1, -1), (-1, 1)):
            K.box("lug", (0.4, 0.4, 1.2), (sx * 1.75, sy * 1.75, -0.1), self.black, g["lens"], 0.03)
        K.lathe("barrel", [(0.75, -0.9), (1.28, -0.9), (1.28, 0.95), (1.2, 1.02), (0.95, 1.02), (0.8, 0.8), (0.75, 0.7)], self.rubber, g["lens"])
        glass = K.material("glass", (0.02, 0.05, 0.06), 0.0, 0.03, None, 1.0)
        K.lathe("glass", [(0, 0.6), (0.76, 0.6), (0.76, 0.72), (0.4, 0.82), (0, 0.86)], glass, g["lens"])
        self.nitinol = [K.material(f"nitinol{i}", (0.6, 0.6, 0.6), 1.0, 0.3, None, 0, K.HOT) for i in range(2)]
        ends = [((1.95, 1.95), (1.75, -1.75)), ((1.95, 1.95), (-1.75, 1.75)), ((-1.95, -1.95), (1.75, -1.75)), ((-1.95, -1.95), (-1.75, 1.75))]
        self.spans = []
        for (px, py), (lx, ly) in ends:
            # Push the wire just outside the carrier on its own side.
            sx, sy = (2.12 * math.copysign(1, px), None) if abs(px - lx) < 1 else (None, 2.12 * math.copysign(1, py))
            for i in range(2):
                self.spans.append(((sx or px, sy or py, 0.65 - 1.7 * i), (sx or lx, sy or ly, -0.5 + 1.0 * i), i, K.rod("wire", 0.035, (0, 0, 0), (0, 0, 1), self.nitinol[i], g["wires"], 10)))
                for x, y, z, home in ((sx or px, sy or py, 0.65 - 1.7 * i, g["base"]), (sx or lx, sy or ly, -0.5 + 1.0 * i, g["lens"])):
                    K.box("crimp", (0.16, 0.16, 0.16), (x, y, z), self.brass, home, 0.02)
        K.plate("can", [K.offset_loop([(2.2, -2.2), (2.2, 2.2), (-2.2, 2.2), (-2.2, -2.2)], 0.14), K.circle(1.42)], 1.15, 1.27, self.steel, g["can"], 0.02)
        K.plate("can side", [K.offset_loop([(2.2, -2.2), (2.2, 2.2), (-2.2, 2.2), (-2.2, -2.2)], 0.14), K.offset_loop([(2.2, -2.2), (2.2, 2.2), (-2.2, 2.2), (-2.2, -2.2)], 0.06)], -1.3, 1.16, self.steel, g["can"])
        self.mark("wire", (0, -2.12, 0), g["wires"])
        self.mark("lens", (0.7, -0.7, 1.0), g["lens"])
        self.mark("can", (-2.2, -1.6, 1.2), g["can"])
        self.mark("base", (-2.0, -2.2, -1.5), g["base"])

    def set_lens(self, z, heat):
        from mathutils import Vector

        self.groups["lens"].location.z = z
        for a, b, i, obj in self.spans:
            a, b = Vector(a), Vector(b) + Vector((0, 0, z))
            obj.location, obj.scale.z = a, (b - a).length
            obj.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
        K.glow(self.nitinol[0], 1.6 * heat)

    build_sma_explode = build_sma_loop = build_sma

    def pose_sma_explode(self, t):
        self.set_lens(0, 0)
        k = ease(t, 0.05, 0.85)
        self.groups["can"].location.z = 3.9 * k
        self.groups["base"].location.z = 0
        self.root.rotation_euler.z = mix(-0.75, -0.45, ease(t))
        self.root.location.z = -1.1 * k
        self.aim((0, -19, 9), (0, 0, 0.55), 54)
        self.light((0, 0, 0), 8, (12, 18, 18, 7))

    def pose_sma_loop(self, t):
        k = swing(t)
        self.set_lens(0.42 * k, k)
        self.groups["can"].hide_render = True
        for part in self.groups["can"].children:
            part.hide_render = True
        self.root.rotation_euler.z = -0.42
        self.aim((0, -12, 5.2), (0, 0, -0.2), 52)
        self.light((0, 0, 0), 8, (12, 18, 18, 7))

    # --------------------------------------------------------------- HASEL

    def build_hasel_loop(self):
        """Five oil pouches in a chain; voltage zips the electrodes shut."""
        self.begin()
        film = K.material("film", (0.6, 0.72, 0.74), 0.0, 0.12, None, 0.8)
        K.alpha(film, 0.42)
        self.electrode = K.material("electrode", (0.02, 0.022, 0.024), 0.1, 0.35, None, 0.3, K.CYAN)
        self.nu, self.nv, self.pouches = 40, 13, []
        for i in range(5):
            faces = K.grid_faces(self.nu, self.nv, False)
            sides = [K.add(f"film{i}{s}", [(0, 0, 0)] * (self.nu * self.nv), faces, film, self.root, 60) for s in (1, -1)]
            skins = [K.add(f"electrode{i}{s}", [(0, 0, 0)] * (self.nu * self.nv), faces, self.electrode, self.root, 60) for s in (1, -1)]
            self.pouches.append((sides, skins))
        self.bars = [K.empty("top bar", self.root), K.empty("low bar", self.root)]
        for b in self.bars:
            K.box("clamp", (2.7, 0.3, 0.32), (0, 0, 0), self.bare, b, 0.04)
        K.rod("hanger", 0.07, (0, 0, 0), (0, 0, 2), self.steel, self.bars[0])
        K.lathe("weight", K.tube(0, 0.85, -1.9, -0.95, 0.06), self.dark, self.bars[1])
        K.rod("hook", 0.07, (0, 0, -1.0), (0, 0, 0), self.steel, self.bars[1])
        self.mark("electrode", (0.9, -0.2, 1.9))
        self.mark("oil", (0.9, -0.3, 1.45))
        self.mark("weight", (0.8, -0.3, -1.3), self.bars[1])

    def pose_hasel_loop(self, t):
        # Each pouch holds a fixed film length and area of oil. Zipping the top
        # part flat drives the oil down, so the lens gets rounder and shorter.
        k, flat, top = swing(t), 1.15, 2.7
        zipped = 0.62 * k
        arc, area = flat - zipped * 0.85 * 0.5, 0.17
        lo, hi = 0.001, math.pi / 2
        for _ in range(40):
            a = (lo + hi) / 2
            r = arc / (2 * a)
            lo, hi = (a, hi) if r * r * (2 * a - math.sin(2 * a)) < area else (lo, a)
        chord = 2 * r * math.sin(a)
        z = top - 0.12
        v = np.linspace(-1, 1, self.nv)
        for sides, skins in self.pouches:
            tab = zipped * 0.85 * 0.5
            u = np.linspace(0, 1, self.nu)
            s = np.clip((u * flat - tab) / arc, 0, 1)
            ang = -a + 2 * a * s
            bulge = np.where(u * flat < tab, 0.012, r * (np.cos(ang) - math.cos(a)) + 0.012)
            down = np.where(u * flat < tab, u * flat, tab + chord / 2 + r * np.sin(ang))
            edge = np.sqrt(np.clip(1 - np.abs(v) ** 8, 0, 1))
            for shape, sign in zip(sides, (1, -1)):
                K.move(shape, np.stack([np.broadcast_to(v * 1.25, (self.nu, self.nv)), -sign * bulge[:, None] * edge, np.broadcast_to((z - down)[:, None], (self.nu, self.nv))], -1))
            keep = np.minimum(np.linspace(0, 0.55, self.nu), 1)
            for skin, sign in zip(skins, (1, -1)):
                q = keep * flat
                b2 = np.interp(q, u * flat, bulge) + 0.012
                d2 = np.interp(q, u * flat, down)
                K.move(skin, np.stack([np.broadcast_to(v * 1.08, (self.nu, self.nv)), -sign * b2[:, None] * edge, np.broadcast_to((z - d2)[:, None], (self.nu, self.nv))], -1))
            z -= tab + chord + 0.03
        K.glow(self.electrode, 0.8 * k)
        self.bars[0].location.z, self.bars[1].location.z = top, z - 0.1
        self.aim((11, -19.5, 2.4), (0, 0, -1.35), 56)
        self.light((0, 0, 0), 8.5, (13, 20, 20, 9))

    # ---------------------------------------------------------- ultrasonic

    WAVES, RIM = 9, 144

    def sonic(self, g):
        K.lathe("base", [(0.5, -1.1), (3.0, -1.1), (3.1, -1.0), (3.1, -0.75), (2.95, -0.7), (0.5, -0.7)], self.black, g["base"], 160)
        K.lathe("piezo", K.tube(1.9, 2.75, -0.42, -0.3, 0.01), self.brass, g["piezo"], 144)
        half = TAU / 18 * 0.46
        for k in range(18):
            K.lathe("electrode", K.tube(1.92, 2.73, -0.45, -0.42, 0.004), self.steel, g["piezo"], 8, (TAU * k / 18 - half, TAU * k / 18 + half))
        # Toothed ring: 72 teeth, each two columns wide with a gap column pair.
        verts, faces = [], []
        for i in range(self.RIM):
            a = TAU * i / self.RIM
            tall = 0.22 if i % 2 == 0 else 0.02
            for da, h in ((0.0, tall), (TAU / self.RIM * 0.98, tall)):
                verts += [polar(1.9, a + da, -0.3), polar(2.75, a + da, -0.3), polar(2.75, a + da, h), polar(1.9, a + da, h)]
        n = self.RIM * 2
        for i in range(n):
            p, q = i * 4, (i + 1) % n * 4
            faces += [(p + j, q + j, q + (j + 1) % 4, p + (j + 1) % 4) for j in range(4)]
        self.comb_rest = np.array(verts)
        self.comb = K.add("comb", verts, faces, self.bare, g["ring"], 20)
        K.lathe("web", K.tube(0.6, 1.92, -0.32, -0.24), self.steel, g["ring"])
        K.lathe("lining", K.tube(2.0, 2.65, 0.0, 0.07, 0.01), self.rubber, g["rotor"], 144)
        K.lathe("rotor", [(0.3, 0.12), (1.6, 0.12), (2.0, 0.07), (2.65, 0.07), (2.65, 0.3), (2.0, 0.3), (1.6, 0.24), (0.3, 0.24)], self.bare, g["rotor"], 144)
        K.box("mark", (0.5, 0.1, 0.02), (2.32, 0, 0.31), self.dark, g["rotor"], 0.005)
        K.lathe("shaft", K.tube(0, 0.3, -1.4, 1.5), self.steel, g["rotor"])
        K.lathe("spring", [(0.32, 0.42), (1.5, 0.3), (1.52, 0.35), (0.34, 0.5)], self.steel, g["spring"])

    def build_sonic_explode(self):
        g = self.begin("base", "piezo", "ring", "rotor", "spring", "cover")
        self.sonic(g)
        next(o for o in g["piezo"].children if o.name.startswith("piezo")).data.materials[0] = self.enamel
        K.lathe("cover", [(0.45, 0.75), (2.95, 0.75), (3.1, 0.6), (3.1, 0.8), (2.95, 0.95), (0.45, 0.95)], self.black, g["cover"], 160)
        for name, x, z in (("piezo", -2.6, -0.35), ("ring", -2.6, 0.1), ("rotor", -2.5, 0.2), ("spring", -1.2, 0.35)):
            self.mark(name, (x, 0, z), g[name])

    def pose_sonic_explode(self, t):
        self.spread(t, {"base": -5.2, "piezo": -3.0, "ring": -1.0, "rotor": 1.4, "spring": 3.4, "cover": 5.0}, 27, 66)

    def build_sonic_loop(self):
        g = self.begin("base", "piezo", "ring", "rotor", "spring")
        self.sonic(g)
        for part in g["spring"].children:
            part.hide_render = True
        next(o for o in g["piezo"].children if o.name.startswith("piezo")).data.materials[0] = self.enamel
        self.mark("rotor", (-1.6, -1.9, 0.75))
        self.mark("ring", (0.5, -2.75, 0.1))
        self.mark("piezo", (1.6, -2.25, -0.4))

    def pose_sonic_loop(self, t):
        v = self.comb_rest.copy()
        a = np.arctan2(v[:, 1], v[:, 0])
        # Real waves are microns high; these are drawn thousands of times larger.
        wave = np.cos(self.WAVES * a - TAU * t)
        v[:, 2] += 0.075 * wave
        slope = 0.075 * self.WAVES * np.sin(self.WAVES * a - TAU * t) / 2.3
        lean = np.clip(v[:, 2] + 0.3, 0, None) * slope * 0.45
        v[:, 0] += -np.sin(a) * lean
        v[:, 1] += np.cos(a) * lean
        K.move(self.comb, v)
        g = self.groups
        g["rotor"].location.z = 0.36
        g["rotor"].rotation_euler.z = 0
        self.aim((0, -11.5, 2.9), (0, -0.4, 0.0), 49, 11)
        self.cam.data.shift_x = -0.11  # leave the left of the frame for captions
        self.light((0, 0, 0), 8, (12, 18, 18, 7))

    # ------------------------------------------------------ clutch and brake

    def build_brake_loop(self):
        """Magnetorheological clutch: iron dust lines up between two drums."""
        g = self.begin("drive", "drum", "coil")
        K.lathe("drum out", K.tube(2.0, 2.5, -0.7, 0.7), self.lam, g["drive"], 160)
        K.lathe("drum in", K.tube(0.5, 1.55, -0.7, 0.7), self.lam, g["drum"], 160)
        self.field = K.material("clutch coil", (0.42, 0.12, 0.045), 0.75, 0.32, None, 0.5, K.CYAN)
        K.join("coil", K.ring_wire([([polar(2.62 + 0.09 * i, TAU * k / 90, -0.55 + 0.1 * j) for k in range(90)], True) for i in range(4) for j in range(12)], 0.043, 7), self.field, g["coil"])
        K.lathe("shaft", K.tube(0.1, 0.5, -1.1, 1.3), self.steel, g["drum"])
        for name, r in (("drive", 2.25), ("drum", 1.15)):
            K.box("mark", (0.3, 0.09, 0.02), (r, 0, 0.71), self.steel, g[name], 0.005)
        rng = np.random.default_rng(3)
        self.dust = []
        grain = K.lathe("grain", [(0, -0.026), (0.02, -0.017), (0.026, 0), (0.02, 0.017), (0, 0.026)], self.enamel, None, 8)
        for k in range(54):
            for j in range(6):
                loose = (rng.uniform(1.59, 1.96), TAU * rng.random())
                self.dust.append((K.instance(grain, "grain", self.root), loose, (1.59 + 0.074 * j, TAU * k / 54), rng.uniform(0.62, 0.7)))
        K.bpy.data.objects.remove(grain)
        self.mark("dust", (*polar(1.78, -1.9), 0.7))
        self.mark("coil", (*polar(2.8, -0.9), 0.55))
        self.mark("drum", (*polar(1.1, -2.6), 0.7))

    def pose_brake_loop(self, t):
        # Field on for the middle of the clip: the grains chain up and the drum follows.
        on = ease(t, 0.25, 0.4) * (1 - ease(t, 0.85, 0.98))
        self.groups["drive"].rotation_euler.z = TAU * t
        self.groups["drum"].rotation_euler.z = TAU * ease(t, 0.28, 0.95)
        K.glow(self.field, 0.5 * on)
        for obj, (r0, a0), (r1, a1), z in self.dust:
            obj.location = polar(mix(r0, r1, on), mix(a0, a1, on) + TAU * t, z)
        self.aim((0, -6.8, 11.8), (0, -0.05, 0), 45)
        self.cam.data.shift_x = -0.125  # leave the left of the frame for captions
        self.light((0, 0, 0), 8, (9, 15, 15, 5))

    # -------------------------------------------------------- how it is made

    def build_cage_make(self):
        """Rotor cage: steel stack, then the metal poured through its slots."""
        from machines import rotor_cage

        self.begin()
        g = rotor_cage(self, self.root)
        self.cage = [o for h in (g.low, g.up) for o in h.children if o.type == "MESH" and ("bar" in o.name or "ring" in o.name or "fin" in o.name)]
        self.stack = [o for h in (g.low, g.up) for o in h.children if o.name.startswith("rotor steel")]
        self.shafts = [o for o in g.low.children if o.name.startswith("shaft")]
        for o in self.shafts:
            o.hide_render = True
        for o in self.cage:
            o.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (*K.HOT, 1)
        K.glow(self.copper, 0, K.HOT)
        self.mark("stack", (-1.7, -0.9, 0.2))
        self.mark("ring", (1.3, -1.2, HALF + 0.2))

    def pose_cage_make(self, t):
        # Pour, then cool, then the steel lifts off to show the cage by itself.
        heat = 1.6 * (1 - ease(t, 0.12, 0.5))
        for o in self.cage:
            K.glow(o.data.materials[0], heat, K.HOT)
        lift = ease(t, 0.55, 0.95)
        for o in self.stack:
            o.location.z = -3.4 * lift
        self.root.rotation_euler.z = 0.6 * t
        self.aim((0, -9.6, mix(5.6, 4.6, lift)), (0, 0, mix(0, -1.45, lift)), mix(54, 38, lift))
        self.light((0, 0, -0.6), 8, (11, 17, 17, 7))

    def build_stack_make(self):
        """Stamped steel sheets piling up into a rotor core."""
        from machines import R24, barrier

        self.begin()
        holes = []
        for k in range(4):
            c, s = math.cos(TAU * k / 4), math.sin(TAU * k / 4)
            for inner, width in ((0.62, 0.15), (0.93, 0.15), (1.24, 0.13), (1.52, 0.1)):
                holes.append([(x * c - y * s, x * s + y * c) for x, y in barrier(inner, width, 0, R24 - 0.06)])
        first = K.plate("sheet", [K.circle(R24, 180), K.circle(0.4), *holes], 0, 0.05, self.steel, self.root)
        self.sheets = [first, *[K.instance(first, "sheet", self.root) for _ in range(23)]]
        self.mark("sheet", (1.5, -1.1, 0.8))

    def pose_stack_make(self, t):
        for i, sheet in enumerate(self.sheets):
            k = ease(t, 0.03 * i, 0.03 * i + 0.24)
            sheet.location.z = -0.6 + 0.056 * i + 4.2 * (1 - k)
            sheet.hide_render = k <= 0
        self.root.rotation_euler.z = 0.5 * t
        self.aim((0, -10.5, 6.8), (0, 0, 0.5), 50)
        self.light((0, 0, 0), 8, (30, 24, 24, 16))

    def build_grind_make(self):
        """A thin wheel grinding a screw thread, one flank at a time."""
        self.begin()
        self.part, self.wheel = K.empty("part", self.root), K.empty("wheel", self.root)
        v, f = screw_mesh(0.9, 0.16, 0.42, 1, -5, 5, 60, 16)
        K.add("screw", v, f, self.steel, self.part, 28)
        self.part.rotation_euler = (0, math.pi / 2, 0)
        stone = K.material("stone", (0.5, 0.52, 0.52), 0.0, 0.85, ("noise", 40, 0.5))
        disc = K.lathe("stone", [(0.6, -0.16), (2.45, -0.16), (2.6, -0.02), (2.6, 0.02), (2.45, 0.16), (0.6, 0.16)], stone, self.wheel, 160)
        hub = K.lathe("hub", K.tube(0.2, 0.75, -0.3, 0.3), self.dark, self.wheel)
        for o in (disc, hub):
            o.rotation_euler.y = math.pi / 2
        self.wheel.location = (0, 0.55, 3.33)
        self.wheel.rotation_euler.z = 0.07
        self.spot = K.material("spark", (0, 0, 0), 0, 1, None, 0, K.HOT)
        K.glow(self.spot, 5)
        self.sparks = [K.lathe("spark", [(0, 0), (0.014, 0.1), (0, 0.34)], self.spot, self.root, 6) for _ in range(46)]
        rng = np.random.default_rng(5)
        self.rays = [(rng.random(), rng.uniform(-0.5, 0.5), rng.uniform(-0.55, 0.25), rng.uniform(1.6, 3.4)) for _ in self.sparks]
        self.mark("wheel", (0.1, -0.7, 2.2))
        self.mark("thread", (-2.4, -0.7, 0.5))

    def pose_grind_make(self, t):
        from mathutils import Vector

        self.part.rotation_euler = (0, math.pi / 2, 0)
        self.part.rotation_mode = "ZYX"
        self.part.rotation_euler = (TAU * t, math.pi / 2, 0)
        for obj, (phase, yaw, lift, reach) in zip(self.sparks, self.rays):
            u = (t * 3 + phase) % 1
            d = Vector((yaw, -1, lift)).normalized()
            obj.location = Vector((0, -0.1, 0.95)) + d * reach * u + Vector((0, 0, -0.9 * u * u))
            obj.rotation_euler = (d + Vector((0, 0, -0.9 * u))).to_track_quat("Z", "Y").to_euler()
            obj.scale = (1 - u,) * 3
        self.aim((3.2, -10.5, 4.4), (-0.1, 0, 1.0), 50)
        self.light((0, 0, 1), 8.5, (13, 18, 18, 8))
