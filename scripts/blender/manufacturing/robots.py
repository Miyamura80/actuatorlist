"""Unitree G1 and I2RT YAM, read from the site's own model files (see NOTICE.txt there).

The meshes come from MuJoCo Menagerie (BSD-3 and MIT). The drives inside are our stand-ins.
"""

import gzip
import json
import pathlib
import struct

import numpy as np
from mathutils import Matrix, Quaternion, Vector

from meshes import add, empty

MODELS = pathlib.Path(__file__).resolve().parents[3] / "frontend/public/robot-models"
SCALE = 10.0  # one unit is 10 cm here

POSES = {
    "robot_arm": {"joint1": -0.1, "joint2": 1.0, "joint3": 1.2, "joint4": -0.3, "left_finger": 0.01, "right_finger": -0.01},
    "humanoid": {
        "left_hip_pitch_joint": -0.08,
        "left_knee_joint": 0.16,
        "left_ankle_pitch_joint": -0.08,
        "right_hip_pitch_joint": -0.02,
        "right_knee_joint": 0.1,
        "right_ankle_pitch_joint": -0.08,
        "left_shoulder_roll_joint": 0.12,
        "left_elbow_joint": 0.35,
        "right_shoulder_roll_joint": -0.12,
        "right_elbow_joint": 0.35,
    },
}


def humanoid_drives():
    out = []
    for s, y in (("left", 1), ("right", -1)):
        out += [
            (f"{s}_hip_pitch_link", (0, y * 0.03, 0), (0, y, 0), 0.04, 0.05),
            (f"{s}_hip_roll_link", (0, 0, 0), (1, 0, 0), 0.036, 0.05),
            (f"{s}_hip_yaw_link", (0, 0, -0.03), (0, 0, 1), 0.034, 0.05),
            (f"{s}_knee_link", (0, 0, 0), (0, y, 0), 0.038, 0.045),
            (f"{s}_shoulder_pitch_link", (0, y * 0.03, -0.01), (0, y, 0), 0.026, 0.04),
            (f"{s}_shoulder_roll_link", (0, 0, 0), (1, 0, 0), 0.025, 0.04),
            (f"{s}_shoulder_yaw_link", (0, 0, 0), (0, 0, 1), 0.024, 0.04),
            (f"{s}_elbow_link", (0, 0, 0), (0, y, 0), 0.025, 0.04),
        ]
    return out


DRIVES = {
    "humanoid": humanoid_drives(),
    "robot_arm": [
        ("arm", (0, 0, 0.034), (0, 0, 1), 0.026, 0.04),
        ("link_2", (0, 0, 0), (0, 0, 1), 0.025, 0.042),
        ("link_3", (0, 0, 0), (0, 0, 1), 0.025, 0.042),
        ("link_4", (0, 0, 0), (0, 0, 1), 0.022, 0.036),
    ],
}


def load(kind):
    data = gzip.decompress((MODELS / f"{kind}.bin").read_bytes())
    size = struct.unpack("<I", data[:4])[0]
    head, base = json.loads(data[4 : 4 + size]), 4 + size
    meshes = []
    for m in head["meshes"]:
        pos = np.frombuffer(data, "<u2", m["verts"] * 3, base + m["at"]).reshape(-1, 3)
        pos = np.cumsum(pos, axis=0, dtype=np.uint16).astype(float)
        idx = np.cumsum(np.frombuffer(data, "<u2", m["tris"] * 3, base + m["idx"]), dtype=np.uint16).reshape(-1, 3)
        meshes.append((np.array(m["lo"]) + pos / 16383 * np.array(m["size"]), idx))
    return head["nodes"], meshes


def robot(kind, mats, root):
    """Builds one empty per link under root, posed. Returns name -> empty."""
    nodes, meshes = load(kind)
    pose, world, links = POSES[kind], [], {}
    grow = Matrix.Scale(SCALE, 4)
    for node in nodes:
        here = Matrix.LocRotScale(Vector(node["pos"]), Quaternion(node["quat"]), None)
        q = pose.get(node.get("joint"), 0.0)
        if node.get("joint"):
            axis = Vector(node["axis"])
            here = here @ (Matrix.Translation(axis * q) if node.get("slide") else Matrix.Rotation(q, 4, axis))
        if node["parent"] >= 0:
            here = world[node["parent"]] @ here
        world.append(here)
        link = empty(node["name"], root)
        links[node["name"]] = (link, here)
        for piece in node["pieces"]:
            verts, tris = meshes[piece["mesh"]]
            if piece.get("mirror"):
                verts, tris = verts * (1, -1, 1), tris[:, [0, 2, 1]]
            place = grow @ here @ Matrix.LocRotScale(Vector(piece.get("pos", (0, 0, 0))), Quaternion(piece.get("quat", (1, 0, 0, 0))), None)
            m = np.array(place)
            pts = verts @ m[:3, :3].T + m[:3, 3]
            add(node["name"], pts, tris.tolist(), mats[piece["mat"]], link, 35)
    return links


def seat(kind, links, name):
    """Position, rotation, radius and length of a link's drive, in scene units."""
    link, centre, axis, r, length = next(d for d in DRIVES[kind] if d[0] == name)
    here = links[link][1]
    way = (here.to_3x3() @ Vector(axis)).normalized()
    return here @ Vector(centre) * SCALE, way.to_track_quat("Z", "Y").to_euler(), r * SCALE, length * SCALE


__all__ = ["DRIVES", "robot", "seat"]
