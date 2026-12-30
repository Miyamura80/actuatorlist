"""Mesh, material and robot-file helpers for the alternatives film.

Motor axes: z is the shaft. Machines are split at z=0 into a lower and an upper
half, so lifting the upper half gives a true section with no booleans.
"""

import gzip
import json
import math
import pathlib
import struct

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

TAU = 2 * math.pi
CYAN, GLOW = (0.20, 0.79, 0.76), (0.55, 1.0, 0.98)
HOT = (1.0, 0.27, 0.05)
ALUMINIUM, COPPER = (0.88, 0.89, 0.9), (0.86, 0.4, 0.22)


def ease(t, a=0.0, b=1.0):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * t * (t * (6 * t - 15) + 10)


def mix(a, b, t):
    return a + (b - a) * t


def polar(r, a, z=None):
    return (r * math.cos(a), r * math.sin(a)) if z is None else (r * math.cos(a), r * math.sin(a), z)


# ---------------------------------------------------------------- objects


def link(obj, parent=None):
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def add(name, verts, faces, mat, parent=None, smooth=35):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.validate()
    if mat:
        mesh.materials.append(mat)
    if smooth:
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=math.radians(smooth))
    return link(bpy.data.objects.new(name, mesh), parent)


def instance(src, name, parent=None):
    return link(bpy.data.objects.new(name, src.data), parent)


def empty(name, parent=None):
    return link(bpy.data.objects.new(name, None), parent)


def move(obj, verts):
    """Replace a mesh's points in place; the topology must not change."""
    obj.data.vertices.foreach_set("co", np.asarray(verts, np.float32).ravel())
    obj.data.update()


def grid_faces(rows, cols, wrap_col=True, base=0):
    faces = []
    for i in range(rows - 1):
        for j in range(cols if wrap_col else cols - 1):
            k = (j + 1) % cols
            faces.append((base + i * cols + j, base + i * cols + k, base + (i + 1) * cols + k, base + (i + 1) * cols + j))
    return faces


def join(name, pieces, mat, parent=None, smooth=35):
    """One object from many (verts, faces) pieces."""
    verts, faces = [], []
    for v, f in pieces:
        n = len(verts)
        verts += v
        faces += [tuple(n + i for i in face) for face in f]
    return add(name, verts, faces, mat, parent, smooth)


def box(name, size, at, mat, parent=None, edge=0.0):
    x, y, z = (s / 2 for s in size)
    verts = [(a * x + at[0], b * y + at[1], c * z + at[2]) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    obj = add(name, verts, faces, mat, parent, 0)
    if edge:
        mod = obj.modifiers.new("edge", "BEVEL")
        mod.width, mod.segments = edge, 3
    return obj


def lathe(name, profile, mat, parent=None, seg=128, arc=(0, TAU)):
    """Revolve a closed (r, z) profile about z, capping partial arcs."""
    full = abs(arc[1] - arc[0] - TAU) < 1e-6
    n, rings = len(profile), seg if full else seg + 1
    verts = []
    for i in range(rings):
        a = arc[0] + (arc[1] - arc[0]) * i / seg
        verts += [(r * math.cos(a), r * math.sin(a), z) for r, z in profile]
    faces = []
    for i in range(seg):
        p, q = i * n, (i + 1) % rings * n
        faces += [(p + j, q + j, q + (j + 1) % n, p + (j + 1) % n) for j in range(n)]
    if not full:
        faces += [tuple(range(n))[::-1], tuple(range(seg * n, seg * n + n))]
    return add(name, verts, faces, mat, parent)


def tube(r0, r1, z0, z1, c=0.02):
    """Chamfered ring profile for lathe()."""
    return [
        (r0, z0 + c), (r0 + c, z0), (r1 - c, z0), (r1, z0 + c),
        (r1, z1 - c), (r1 - c, z1), (r0 + c, z1), (r0, z1 - c),
    ]  # fmt: skip


def rod(name, r, a, b, mat, parent=None, seg=20):
    """A straight cylinder between two points."""
    a, b = Vector(a), Vector(b)
    obj = lathe(name, tube(0, r, 0, (b - a).length, min(0.02, r * 0.2)), mat, parent, seg)
    obj.location = a
    obj.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    return obj


def plate(name, loops, z0, z1, mat, parent=None, bevel=0.0):
    """Extrude 2D outlines (the first is the edge, the rest are holes) along z."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions, curve.fill_mode = "2D", "BOTH"
    curve.extrude = (z1 - z0) / 2 - bevel
    curve.bevel_depth, curve.bevel_resolution, curve.offset = bevel, 1, -bevel
    for loop in loops:
        line = curve.splines.new("POLY")
        line.points.add(len(loop) - 1)
        for point, (x, y) in zip(line.points, loop):
            point.co = (x, y, 0, 1)
        line.use_cyclic_u = True
    temp = bpy.data.objects.new(name, curve)
    mesh = bpy.data.meshes.new_from_object(temp)
    bpy.data.objects.remove(temp)
    bpy.data.curves.remove(curve)
    mesh.transform(Matrix.Translation((0, 0, (z0 + z1) / 2)))
    mesh.materials.clear()
    mesh.materials.append(mat)
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=math.radians(20))
    return link(bpy.data.objects.new(name, mesh), parent)


def cable(name, points, r, mat, parent=None, smooth=True, res=3, cyclic=False):
    """Round wire through the points."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.resolution_u = "3D", r, res, 6
    curve.use_fill_caps = True
    line = curve.splines.new("BEZIER" if smooth else "POLY")
    spots = line.bezier_points if smooth else line.points
    spots.add(len(points) - 1)
    for spot, p in zip(spots, points):
        spot.co = p if smooth else (*p, 1)
        if smooth:
            spot.handle_left_type = spot.handle_right_type = "AUTO"
    line.use_cyclic_u = cyclic
    curve.materials.append(mat)
    return link(bpy.data.objects.new(name, curve), parent)


def circle(r, n=96, at=(0, 0), start=0.0):
    return [(at[0] + r * math.cos(start + TAU * k / n), at[1] + r * math.sin(start + TAU * k / n)) for k in range(n)]


def gear_outline(teeth, r, h, n=12, inner=False):
    """Rounded trapezoid teeth. `r` is the pitch radius and `h` the tooth height."""
    out = []
    for k in range(teeth):
        for j in range(n):
            u = j / n
            s = min(1, max(-1, 2.2 * math.cos(TAU * u)))
            out.append(polar(r + (-1 if inner else 1) * h / 2 * s, TAU * (k + u) / teeth))
    return out


# ------------------------------------------------------------------ coils


def ring_wire(paths, r, ring=9):
    """Sweep a round section along closed or open 3D paths. Paths are (points, closed)."""
    pieces = []
    for pts, closed in paths:
        p = np.asarray(pts, float)
        if closed:
            d = np.roll(p, -1, 0) - np.roll(p, 1, 0)
        else:
            d = np.gradient(p, axis=0)
        d /= np.linalg.norm(d, axis=1)[:, None]
        up = np.array([0, 0, 1.0]) if abs(d[:, 2]).max() < 0.9 else np.array([0.3, 0.5, 0.8])
        n1 = np.cross(d, up)
        n1 /= np.maximum(1e-9, np.linalg.norm(n1, axis=1))[:, None]
        n2 = np.cross(d, n1)
        a = TAU * np.arange(ring) / ring
        v = p[:, None] + r * (np.cos(a)[None, :, None] * n1[:, None] + np.sin(a)[None, :, None] * n2[:, None])
        rows = len(p)
        faces = grid_faces(rows, ring)
        if closed:
            faces += [((rows - 1) * ring + j, (rows - 1) * ring + (j + 1) % ring, (j + 1) % ring, j) for j in range(ring)]
        else:
            faces += [tuple(range(ring))[::-1], tuple(range((rows - 1) * ring, rows * ring))]
        pieces.append(([tuple(q) for q in v.reshape(-1, 3)], faces))
    return pieces


def offset_loop(corners, d, steps=5):
    """A convex counter-clockwise polygon grown by d, with round corners."""
    out, n = [], len(corners)
    for i in range(n):
        p, q, s = (Vector(corners[(i + k) % n]) for k in (-1, 0, 1))
        # Outward normal of a counter-clockwise edge (dx, dy) is (dy, -dx).
        a0, a1 = math.atan2(-(q - p).x, (q - p).y), math.atan2(-(s - q).x, (s - q).y)
        while a1 < a0:
            a1 += TAU
        for k in range(steps + 1):
            a = mix(a0, a1, k / steps)
            out.append((q.x + d * math.cos(a), q.y + d * math.sin(a)))
    return out


def wound(corners, z0, z1, layers, r, gap=0.012, room=None):
    """Wire loops round a post: a list of closed paths for ring_wire()."""
    paths, pitch = [], 2 * r * 1.06
    turns = max(1, int((z1 - z0) / pitch))
    for layer in range(layers):
        d = gap + r + layer * pitch * 0.9
        loop = offset_loop(corners, d)
        for k in range(turns - layer % 2):
            z = z0 + pitch * (k + 0.5 + (layer % 2) / 2)
            if room and d > room(z):
                continue
            paths.append(([(x, y, z) for x, y in loop], True))
    return paths


# -------------------------------------------------------------- materials


def material(name, color, metallic=0.0, rough=0.4, bump=None, coat=0.0, emit=None):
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
        node.inputs["Emission Strength"].default_value = 0
    if bump:
        kind, scale, strength = bump
        coord = tree.nodes.new("ShaderNodeTexCoord")
        tex = tree.nodes.new("ShaderNodeTexWave" if kind == "wave" else "ShaderNodeTexNoise")
        if kind == "wave":
            tex.bands_direction = "Z"
        tex.inputs["Scale"].default_value = scale
        knob = tree.nodes.new("ShaderNodeBump")
        knob.inputs["Strength"].default_value = strength
        knob.inputs["Distance"].default_value = 0.01
        tree.links.new(coord.outputs["Object"], tex.inputs["Vector"])
        tree.links.new(tex.outputs[0], knob.inputs["Height"])
        tree.links.new(knob.outputs["Normal"], node.inputs["Normal"])
    return mat


def glow(mat, strength, color=None):
    node = mat.node_tree.nodes["Principled BSDF"]
    node.inputs["Emission Strength"].default_value = strength
    if color:
        node.inputs["Emission Color"].default_value = (*color, 1)


def alpha(mat, value):
    mat.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = value


# ------------------------------------------------------------------ robots

MODELS = pathlib.Path(__file__).resolve().parents[3] / "frontend/public/robot-models"


def robot(kind, pose, mats, parent=None, scale=1.0):
    """Load a packed robot (see frontend/src/three/looks/robot-file.ts).

    Returns ({link name: matrix}, [(object, matrix)]) in scene units.
    """
    data = gzip.decompress((MODELS / f"{kind}.bin").read_bytes())
    size = struct.unpack_from("<I", data)[0]
    head = json.loads(data[4 : 4 + size])
    base = 4 + size

    def pull(at, dtype, count, stride):
        raw = np.frombuffer(data, dtype, count, base + at).reshape(-1, stride)
        return np.cumsum(raw, 0, dtype=dtype) if stride > 1 else np.cumsum(raw, dtype=dtype)

    def place(pos, quat):
        return Matrix.Translation(pos or (0, 0, 0)) @ Quaternion(quat or (1, 0, 0, 0)).to_matrix().to_4x4()

    meshes = {}

    def mesh(i, mat):
        if (i, mat) not in meshes:
            m = head["meshes"][i]
            co = pull(m["at"], np.uint16, m["verts"] * 3, 3) / 16383 * np.array(m["size"]) + np.array(m["lo"])
            idx = pull(m["idx"], np.uint16, m["tris"] * 3, 1).reshape(-1, 3)
            out = bpy.data.meshes.new(f"{kind}{i}")
            out.from_pydata(co.tolist(), [], idx.tolist())
            out.materials.append(mats[mat])
            out.validate()
            out.shade_smooth()
            out.set_sharp_from_angle(angle=math.radians(32))
            meshes[i, mat] = out
        return meshes[i, mat]

    grow, frames, at, pieces = Matrix.Scale(scale, 4), {}, [], []
    for node in head["nodes"]:
        m = (at[node["parent"]] if node["parent"] >= 0 else Matrix()) @ place(node["pos"], node["quat"])
        q = pose.get(node.get("joint"), 0)
        if q and node.get("axis"):
            axis = Vector(node["axis"])
            m = m @ (Matrix.Translation(axis * q) if node.get("slide") else Matrix.Rotation(q, 4, axis))
        at.append(m)
        frames[node["name"]] = grow @ m
        for piece in node["pieces"]:
            w = grow @ m @ place(piece.get("pos"), piece.get("quat"))
            if piece.get("mirror"):
                w = w @ Matrix.Diagonal((1, -1, 1, 1))
            obj = link(bpy.data.objects.new(f"{node['name']} {len(pieces)}", mesh(piece["mesh"], piece["mat"])), parent)
            obj.matrix_local = w
            pieces.append((obj, w))
    return frames, pieces
