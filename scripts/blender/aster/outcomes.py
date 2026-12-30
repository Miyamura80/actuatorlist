"""Clips that show what each drawback does to a whole machine: a robot arm and the drone."""

import math

import parts as P
from mathutils import Matrix, Vector
from parts import ease, mix

UPPER, FORE, HAND, SHOULDER = 2.6, 2.4, 1.32, 1.5
EMBER = (1.0, 0.2, 0.03)


def bend(x, z):
    """Shoulder and elbow angles that put the wrist at (x, z), elbow up."""
    z -= SHOULDER
    d = min(math.hypot(x, z), UPPER + FORE - 1e-3)
    lift = math.acos((UPPER**2 + d**2 - FORE**2) / (2 * UPPER * d))
    fold = math.acos((UPPER**2 + FORE**2 - d**2) / (2 * UPPER * FORE))
    a = math.atan2(z, x) + lift
    return a, a - (math.pi - fold)


class Outcomes:
    """Mixed into scene.Film, which supplies the camera, lights and materials."""

    # ------------------------------------------------------------- robot arm

    def ring(self, name):
        """A cyan joint marker that can turn ember orange."""
        mat = P.material(name, (0, 0, 0), 0, 1, None, 0, P.CYAN)
        self.glow(mat, 1.4)
        return mat

    def heat_ring(self, mat, k):
        tint = [mix(a, b, k) for a, b in zip(P.CYAN, EMBER)]
        mat.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (*tint, 1)
        self.glow(mat, mix(1.4, 2.6, k))

    def joint(self, name, r, w, parent):
        """A drum-shaped actuator lying across the arm, with its marker rings."""
        drum = P.empty(name + " drum", parent)
        drum.rotation_euler.x = math.pi / 2
        P.lathe(name, P.tube(0, r, -w / 2, w / 2, 0.05), self.black, drum)
        P.lathe(name + " cap", P.tube(0, r * 0.62, w / 2 - 0.02, w / 2 + 0.05, 0.02), self.steel, drum)
        P.lathe(name + " hub", P.tube(0, r * 0.2, w / 2, w / 2 + 0.08, 0.02), self.dark, drum)
        mat = self.ring(name + " ring")
        P.lathe(name + " band", P.tube(r * 0.74, r * 0.84, w / 2 - 0.02, w / 2 + 0.012, 0.004), mat, drum)
        P.lathe(name + " rim", P.tube(r - 0.01, r + 0.012, -0.05, 0.05, 0.004), mat, drum)
        for k in range(6):
            a = math.pi / 3 * k
            bolt = P.lathe(f"{name} bolt{k}", P.tube(0, 0.03, w / 2 + 0.03, w / 2 + 0.065, 0.004), self.dark, drum, 16)
            bolt.location = (r * 0.46 * math.cos(a), r * 0.46 * math.sin(a), 0)
        return mat

    def robot(self):
        """Slim six-axis table arm: black drums at the joints, pale links between them."""
        shell = P.material("link shell", (0.5, 0.52, 0.54), 0.0, 0.4, None, 0.3)
        self.yaw = P.empty("yaw")
        P.lathe("plinth", P.tube(0, 0.95, 0, 0.16, 0.04), self.dark, None)
        P.lathe("base", P.tube(0, 0.62, 0.16, 0.82, 0.06), self.black, self.yaw)
        self.rings = {"base": self.ring("base ring")}
        P.lathe("base band", P.tube(0.6, 0.632, 0.44, 0.54, 0.004), self.rings["base"], self.yaw)
        P.box("neck", (0.62, 0.5, 0.75), (0, 0, 1.08), shell, self.yaw, 0.12)
        self.links = {}
        parent = self.yaw
        for name, at, r, w, length, tall in (
            ("shoulder", (0, 0, SHOULDER), 0.5, 0.92, UPPER, 0.5),
            ("elbow", (UPPER, 0, 0), 0.41, 0.8, FORE, 0.4),
            ("wrist", (FORE, 0, 0), 0.31, 0.62, 0, 0),
        ):
            node = P.empty(name, parent)
            node.location = at
            self.rings[name] = self.joint(name, r, w, node)
            if length:
                P.bar(name + " link", length - 0.1, tall, tall / 2 - 0.02, -0.17, 0.17, (length / 2, 0), shell, node)
                P.bar(name + " inlay", length - 1.25, tall * 0.5, tall * 0.24, -0.185, 0.185, (length / 2, 0), self.black, node)
            self.links[name] = parent = node
        hand = self.links["wrist"]
        P.box("palm", (0.5, 0.42, 0.62), (0.52, 0, 0), self.black, hand, 0.06)
        P.box("rail", (0.16, 0.26, 1.5), (0.7, 0, 0), self.dark, hand, 0.04)
        self.fingers = []
        for side in (-1, 1):
            finger = P.empty(f"finger{side}", hand)
            P.box(f"tip{side}", (0.75, 0.34, 0.09), (1.05, 0, side * 0.045), self.dark, finger, 0.025)
            self.fingers.append((finger, side))

    def reach_to(self, x, z, lean=-math.pi / 2, sag=0.0, fold=0.0):
        """Put the wrist at (x, z). `sag` and `fold` add droop at shoulder and elbow."""
        a, b = bend(x, z)
        a, b = a - sag, b - sag - fold
        self.links["shoulder"].rotation_euler.y = -a
        self.links["elbow"].rotation_euler.y = a - b
        self.links["wrist"].rotation_euler.y = b - lean
        wrist = Vector((UPPER * math.cos(a) + FORE * math.cos(b), 0, SHOULDER + UPPER * math.sin(a) + FORE * math.sin(b)))
        return wrist + Vector((math.cos(lean), 0, math.sin(lean))) * HAND

    def grip(self, half):
        for finger, side in self.fingers:
            finger.location.z = side * half

    def parcel(self):
        card = P.material("parcel", (0.36, 0.25, 0.15), 0.0, 0.75, ("noise", 30, 0.1))
        self.load = P.empty("load")
        P.box("carton", (0.8, 0.8, 0.8), (0, 0, 0), card, self.load, 0.03)
        P.box("tape", (0.16, 0.812, 0.812), (0, 0, 0), P.material("tape", (0.55, 0.5, 0.42), 0, 0.4), self.load, 0.03)

    def bench(self, x, wide):
        P.box("bench", (wide, 4.4, 0.2), (x, 0, -0.1), P.material("bench", (0.03, 0.031, 0.034), 0.0, 0.38), None, 0.04)

    # a shorted joint goes weak and the arm lets go
    def build_fail(self):
        self.robot()
        self.parcel()
        self.bench(1.9, 7.6)
        self.mark("elbow", (0, -0.45, 0.42), self.links["elbow"])
        self.mark("load", (0, -0.4, 0), self.load)

    def pose_fail(self, t):
        self.heat_ring(self.rings["elbow"], ease(t, 0.3, 0.52))
        drop = 0.62

        def arm(u):
            give = ease(u, 0.52, 0.86)
            return self.reach_to(mix(2.5, 3.25, ease(u, 0, 0.42)), mix(3.3, 3.75, ease(u, 0, 0.42)), -math.pi / 2, 0.16 * give, 0.5 * give)

        self.grip(0.4 + 0.22 * ease(t, drop - 0.02, drop + 0.04))
        held = arm(min(t, drop))
        fall = max(0, t - drop) / 0.13
        z = max(0.4, held.z - (held.z - 0.4) * fall**2)
        roll = ease(t, drop, drop + 0.2)
        bounce = 0.16 * math.sin(math.pi * min(1, max(0, (t - drop - 0.13) / 0.1)))
        self.load.location = (held.x + 0.55 * roll, 0, z + bounce)
        self.load.rotation_euler = (0, math.pi / 2 * roll, 0.25 * roll)
        arm(t)
        self.aim((mix(3.6, 3.0, t), -17, 4.4), (3.1, 0, 2.3), 50)
        self.light((1.9, 0, 1.8), 8, (15, 14, 14, 8))

    # torque ripple shakes the hand; compose.py draws the path it leaves
    def build_ripple(self):
        self.robot()
        P.lathe("pen", [(0, -0.42), (0.035, -0.3), (0.06, -0.24), (0.06, 0.3), (0, 0.3)], self.steel, self.pen_seat(), 32)
        self.bench(1.9, 7.6)
        self.mark("tip", (0, 0, -0.42), self.pen)

    def pen_seat(self):
        self.pen = P.empty("pen seat", self.links["wrist"])
        self.pen.location, self.pen.rotation_euler = (1.3, 0, 0), (0, -math.pi / 2, 0)
        return self.pen

    def pose_ripple(self, t):
        # Out along one line running smooth, back along a lower one with ripple.
        out = t < 0.5
        u = ease(t, 0.02, 0.46) if out else 1 - ease(t, 0.54, 0.98)
        step = ease(t, 0.46, 0.54)
        self.reach_to(mix(1.9, 4.1, u), mix(3.0, 2.45, step))
        shake = 0 if out else 0.02 * math.sin(2 * math.pi * 13 * u) * min(1, 4 * u * (1 - u) * 3)
        self.links["shoulder"].rotation_euler.y += shake
        self.grip(0.06)
        self.aim((1.9, -15.2, 4.0), (1.4, 0, 2.3), 54)
        self.light((1.9, 0, 1.8), 8, (15, 14, 14, 8))

    # a long lift warms every joint
    def build_lift(self):
        self.robot()
        self.parcel()
        self.bench(1.35, 5.2)

    def pose_lift(self, t):
        up = ease(t, 0, 0.45)
        tip = self.reach_to(mix(2.7, 2.9, up), mix(HAND + 0.42, 3.45, up))
        self.grip(0.4)
        self.load.location = tip
        for name, wait in (("shoulder", 0), ("elbow", 0.06), ("wrist", 0.14), ("base", 0.2)):
            self.heat_ring(self.rings[name], ease(t, 0.45 + wait, 0.8 + wait) * (0.55 if name in ("wrist", "base") else 1))
        self.aim((4.5, -17.6, 4.7), (4.2, 0, 2.4), 50)
        self.light((1.9, 0, 1.8), 8, (15, 14, 14, 8))

    # ------------------------------------------------------------- drone

    def build_crash(self):
        self.build_drone()
        self.middle = self.arm * 36
        self.whole = P.empty("whole drone")
        self.whole.location = self.middle
        for obj in (self.root, self.craft, self.props[0]):
            obj.parent = self.whole
            obj.matrix_parent_inverse = Matrix.Translation(-self.middle)
        self.lost = self.ring("lost motor")
        for obj in self.scene.objects:
            if obj.name == "band0":
                obj.data.materials[0] = self.lost
        self.glow(self.band, 1.6)
        self.root.rotation_euler.z = 1.92 + 1.83
        self.mark("lost", (0, 0, 0.4), self.root)

    def pose_crash(self, t):
        for k, prop in enumerate(self.props):
            # Motor 0 runs down between t=0.3 and 0.5; the others keep turning.
            turn = 40 * t if k else 40 * (min(t, 0.3) + 0.1 * (1 - (1 - min(1, max(0, (t - 0.3) / 0.2))) ** 2))
            prop.rotation_euler.z = (1 if k % 2 else -1) * turn - 1.47
        self.heat_ring(self.lost, ease(t, 0.18, 0.34))
        fall = max(0, t - 0.42) / 0.58
        axis = (-self.arm).cross(Vector((0, 0, -1))).normalized()
        tip = Matrix.Rotation(math.radians(115) * fall**1.7, 4, axis) @ Matrix.Rotation(0.9 * fall**1.5, 4, "Z")
        self.whole.rotation_euler = tip.to_euler("XYZ", self.whole.rotation_euler)
        self.whole.location = self.middle + Vector((0, 0, -95 * fall**2.3))
        wide = Vector((0.32, -0.86, 0.42)).normalized()
        self.aim(self.middle + wide * 150, self.middle, 46)
        self.light(self.middle, 70, (34, 34, 34, 16))
