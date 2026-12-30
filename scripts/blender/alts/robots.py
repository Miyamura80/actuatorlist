"""The robots around the actuator: Unitree G1 and I2RT YAM, from the site's own
simplified copies of the makers' published CAD (see robot-models/NOTICE.txt)."""

import math

import kit as K
from kit import TAU, ease, mix
from mathutils import Matrix, Vector


def step(side, hip, knee):
    return {f"{side}_hip_pitch_joint": hip, f"{side}_knee_joint": knee, f"{side}_ankle_pitch_joint": -hip - knee}


def reach(side, pitch, elbow, roll=0.12):
    return {f"{side}_shoulder_pitch_joint": pitch, f"{side}_shoulder_roll_joint": roll if side == "left" else -roll, f"{side}_elbow_joint": elbow}


STAND = {**step("left", -0.08, 0.16), **step("right", -0.02, 0.1), **reach("left", 0, 0.35), **reach("right", 0, 0.35)}
ARM = {"joint1": -0.1, "joint2": 1.0, "joint3": 1.2, "joint4": -0.3, "left_finger": 0.01, "right_finger": -0.01}
KNEE = 0.038  # radius of the drive drawn in the knee, metres


class Robots:
    CLIPS = {"robot": (168, False), "arm": (96, True), "swarm": (72, True)}

    def skins(self):
        self.shell_white = K.material("shell", (0.62, 0.64, 0.65), 0.0, 0.38, None, 0.3)
        self.drive = K.material("drive", K.CYAN, 0.5, 0.32, None, 0.3, K.CYAN)
        glass = K.material("visor", (0.016, 0.017, 0.019), 0.0, 0.6)
        return {"shell": self.shell_white, "dark": self.black, "joint": self.drive, "metal": self.steel, "glass": glass, "rubber": self.rubber}

    def build_robot(self):
        """The reference joint stays at the origin; the humanoid is built round it."""
        self.build_joint_explode()
        self.pose_joint_explode(0)
        scale = 3.35 / KNEE
        self.craft = K.empty("robot")
        frames, pieces = K.robot("humanoid", STAND, self.skins(), self.craft, scale)
        knee = frames["right_knee_link"]
        self.craft.rotation_euler.z = math.radians(-37)
        spin = Matrix.Rotation(self.craft.rotation_euler.z, 4, "Z")
        centre = spin @ knee.translation
        self.craft.location = -centre
        self.outward = (spin @ knee).to_3x3() @ Vector((0, -1, 0))
        # Cyan discs mark the drives while the whole robot is in view.
        for side, y in (("left", 1), ("right", -1)):
            for name, at, axis, r in (("hip_pitch", (0, 0.03, 0), "y", 0.04), ("knee", (0, 0, 0), "y", 0.038), ("shoulder_pitch", (0, 0.03, -0.01), "y", 0.026), ("elbow", (0, 0, 0), "y", 0.025), ("hip_roll", (0, 0, 0), "x", 0.036), ("shoulder_roll", (0, 0, 0), "x", 0.025)):
                if (side, name) == ("right", "knee"):
                    continue
                turn = Matrix.Rotation(-math.pi / 2 * y, 4, "X") if axis == "y" else Matrix.Rotation(math.pi / 2, 4, "Y")
                placed = frames[f"{side}_{name}_link"] @ Matrix.Translation((at[0], at[1] * y, at[2])) @ turn
                disc = K.lathe(f"{side} {name} drive", K.tube(0, r, -0.03, 0.03, 0.003), self.drive, self.craft, 64)
                disc.matrix_local = placed
                pieces.append((disc, placed))
        self.parts = []
        for obj, placed in pieces:
            middle = sum((Vector(c) for c in obj.bound_box), Vector()) / 8
            self.parts.append((obj, placed.translation.copy(), (placed @ middle) - knee.translation))
        K.bpy.context.view_layer.update()
        self.band = K.lathe("knee marker", K.tube(3.42, 3.6, -0.6, 1.6, 0.02), K.material("marker", K.CYAN, 0.3, 0.3, None, 0, K.CYAN), self.root, 96)
        self.mark("knee", self.outward * 3.2)
        head = spin @ frames["torso_link"].translation - centre
        self.mark("body", head + Vector((0, 0, 20)))

    def pose_robot(self, t):
        near = ease(t, 0.3, 0.84)
        K.alpha(self.shell_white, 1 - 0.72 * ease(t, 0.1, 0.22))
        for i, (obj, home, at) in enumerate(self.parts):
            lag = 0.05 * (i % 5) / 5
            k = ease(t, 0.32 + lag, 0.72 + lag)
            way = at.normalized() if at.length > 0.5 else Vector((0, 1, 0))
            obj.location = home + way * 95 * k
            obj.hide_render = k > 0.985
        K.glow(self.drive, 0.35 * (1 - near))
        aim = self.outward.to_track_quat("Z", "Y").to_euler()
        turn = ease(t, 0.76, 1)
        self.band.hide_render = t > 0.62
        K.glow(self.band.data.materials[0], 0.5 * (1 - ease(t, 0.45, 0.62)))
        q = aim.to_quaternion().slerp(Vector((0, 0, 1)).to_track_quat("Z", "Y"), turn)
        self.root.rotation_euler = q.to_euler()
        self.root.location = (0, 0, 0)
        goal = Vector((0, 0, -0.1))
        start = Vector((8, 0, 27))
        target = start.lerp(goal, ease(t, 0.28, 0.7))
        wide, close = Vector((0.05, -0.97, 0.1)).normalized(), (Vector((2.2, -14, 9.5)) - goal).normalized()
        dist = math.exp(mix(math.log(335), math.log((Vector((2.2, -14, 9.5)) - goal).length), near))
        self.aim(target + wide.lerp(close, near).normalized() * dist, target, mix(52, 56, near))
        size = math.exp(mix(math.log(105), math.log(9), near))
        self.light(target, size, (mix(26, 14, near), mix(26, 22, near), mix(28, 24, near), mix(13, 3.5, near)))

    def build_arm(self):
        self.root = K.empty("arm")
        frames, _ = K.robot("robot_arm", ARM, self.skins(), self.root, 10)
        for name, z0, z1, r in (("arm", 0.0465, 0.0545, 0.0297), ("link_2", -0.036, 0.036, 0.0265), ("link_3", -0.036, 0.036, 0.0265), ("link_4", -0.032, 0.032, 0.023), ("link_5", -0.034, -0.026, 0.0297)):
            drive = K.empty(name + " drive", self.root)
            drive.matrix_local = frames[name]
            K.lathe("drive", K.tube(0, r, z0, z1, 0.001), self.drive, drive, 64)
        for i, name in enumerate(("link_2", "link_3", "link_4")):
            self.mark(f"joint{i}", frames[name].translation, self.root)

    def pose_arm(self, t):
        self.root.rotation_euler.z = math.radians(200) + 0.35 * math.sin(TAU * t)
        self.aim((0, -15.5, 4.8), (0.3, 0, 2.55), 44)
        self.light((0, 0, 2), 8.5, (13, 18, 18, 8))

    def build_swarm(self):
        """Rows of the same robot. Moving one row forward closes the loop."""
        self.root = K.empty("swarm")
        first = K.empty("robot 0", self.root)
        _, pieces = K.robot("humanoid", STAND, self.skins(), first, 5)
        self.gap = 5.2
        for row in range(14):
            for col in range(-9, 10):
                seat = K.empty(f"seat {row} {col}", self.root)
                seat.location = (row * self.gap, col * 3.7, 0)
                for obj, placed in pieces:
                    K.instance(obj, obj.name, seat).matrix_local = placed
        first.location.x = 400
        self.root.rotation_euler.z = math.pi / 2

    def pose_swarm(self, t):
        self.root.location.y = self.gap * (t - 1)
        self.aim((0, -25, 9.5), (0, 6, 0.6), 40)
        self.light((0, 0, 0), 26, (16, 14, 14, 9))
