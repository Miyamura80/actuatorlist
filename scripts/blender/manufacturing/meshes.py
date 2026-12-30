"""Mesh builders for the manufacturing film. Lathe, box and tube come from the Aster film's parts.py."""

import math
import random

import bpy
import numpy as np
from mathutils import Vector

TAU = 2 * math.pi


def ease(t, a=0.0, b=1.0):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * t * (t * (6 * t - 15) + 10)


def mix(a, b, t):
    return a + (b - a) * t


def link(obj, parent=None):
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def empty(name="e", parent=None, at=None, rot=None):
    obj = link(bpy.data.objects.new(name, None), parent)
    if at:
        obj.location = at
    if rot:
        obj.rotation_euler = rot
    return obj


def add(name, verts, faces, mat=None, parent=None, smooth=35):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], faces)
    mesh.validate()
    if mat:
        mesh.materials.append(mat)
    if smooth:
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=math.radians(smooth))
    return link(bpy.data.objects.new(name, mesh), parent)


def copy(src, parent=None, at=None):
    obj = link(bpy.data.objects.new(src.name + ".c", src.data), parent)
    for mod in src.modifiers:
        if mod.type == "BEVEL":
            new = obj.modifiers.new("edge", "BEVEL")
            new.width, new.segments = mod.width, mod.segments
    if at:
        obj.location = at
    return obj


def box(size, at=(0, 0, 0), mat=None, parent=None, edge=0.03, name="box"):
    x, y, z = (s / 2 for s in size)
    verts = [(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    obj = add(name, verts, faces, mat, parent, 0)
    obj.location = at
    if edge:
        mod = obj.modifiers.new("edge", "BEVEL")
        mod.width, mod.segments = min(edge, min(size) * 0.45), 3
    return obj


def lathe(profile, mat=None, parent=None, seg=128, arc=(0, TAU), at=None, rot=None, name="lathe", cut=None):
    """Revolve a closed (r, z) profile about z. Partial arcs get caps, in `cut` when given."""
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
    obj = add(name, verts, faces, mat, parent)
    if cut and not full:
        cap(obj, cut, 2)
    if at:
        obj.location = at
    if rot:
        obj.rotation_euler = rot
    return obj


def cap(obj, mat, count):
    """Give the last `count` faces, the section faces, their own material."""
    obj.data.materials.append(mat)
    total = len(obj.data.polygons)
    for i in range(total - count, total):
        obj.data.polygons[i].material_index = 1


def tube(r0, r1, z0, z1, c=0.02):
    c = min(c, (r1 - r0) * 0.45, (z1 - z0) * 0.45)
    return [
        (r0, z0 + c), (r0 + c, z0), (r1 - c, z0), (r1, z0 + c),
        (r1, z1 - c), (r1 - c, z1), (r0 + c, z1), (r0, z1 - c),
    ]  # fmt: skip


def disc(r, z0, z1, mat, parent=None, c=0.02, seg=96, at=None, rot=None, arc=(0, TAU), cut=None):
    return lathe(tube(0, r, z0, z1, c), mat, parent, seg, arc, at, rot, cut=cut)


def pot(r, h, wall, floor=None, c=0.02):
    """Profile of an open vessel standing on z=0."""
    floor = floor or wall
    return [(0, 0), (r - c, 0), (r, c), (r, h - c), (r - c, h), (r - wall + c, h), (r - wall, h - c), (r - wall, floor), (0, floor)]


def rod(p, q, r, mat, parent=None, seg=24):
    p, q = Vector(p), Vector(q)
    d = q - p
    obj = lathe(tube(0, r, 0, d.length, min(0.01, r / 3)), mat, parent, seg)
    obj.location, obj.rotation_mode = p, "QUATERNION"
    obj.rotation_quaternion = d.to_track_quat("Z", "Y")
    return obj


def pipe(points, r, mat, parent=None, closed=False, smooth=True):
    curve = bpy.data.curves.new("pipe", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.resolution_u = "3D", r, 5, 10
    curve.use_fill_caps = True
    if smooth:
        line = curve.splines.new("BEZIER")
        line.bezier_points.add(len(points) - 1)
        for spot, p in zip(line.bezier_points, points):
            spot.co = p
            spot.handle_left_type = spot.handle_right_type = "AUTO"
    else:
        line = curve.splines.new("POLY")
        line.points.add(len(points) - 1)
        for spot, p in zip(line.points, points):
            spot.co = (*p, 1)
    line.use_cyclic_u = closed
    curve.materials.append(mat)
    return link(bpy.data.objects.new("pipe", curve), parent)


def coil(r, pitch, turns, wire, mat, parent=None, z0=0.0):
    n = int(turns * 40)
    pts = [(r * math.cos(TAU * i / 40), r * math.sin(TAU * i / 40), z0 + pitch * i / 40) for i in range(n + 1)]
    return pipe(pts, wire, mat, parent, smooth=False)


def ball(r, mat, parent=None, at=None, seg=24):
    prof = [(r * math.sin(math.pi * k / 14), -r * math.cos(math.pi * k / 14)) for k in range(15)]
    return lathe(prof, mat, parent, seg, at=at, name="ball")


def rock(r, mat, seed=0, parent=None, rough=0.28, sub=2):
    """A faceted lump."""
    import bmesh

    rng = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    dirs = [(Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized(), rng.uniform(0.62, 0.95)) for _ in range(12)]
    for v in bm.verts:
        for d, cutoff in dirs:
            over = v.co.dot(d) - cutoff * r
            if over > 0:
                v.co -= d * over
        v.co *= 1 + rng.uniform(-0.04, 0.04) * rough
    mesh = bpy.data.meshes.new("rock")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    return link(bpy.data.objects.new("rock", mesh), parent)


def tooth_ring(teeth, root, tip, other, z0, z1, mat, parent=None, arc=(0, TAU), steps=1, warp=None, cut=None, fat=0.5, name="gear"):
    """A toothed boundary (root to tip) joined to a plain circle at radius `other`.

    External gears have other < root; internal ones have tip < root < other.
    `warp(a, z)` returns a radial shift, for a flexing cup.
    """
    full = abs(arc[1] - arc[0] - TAU) < 1e-6
    count = round(teeth * (arc[1] - arc[0]) / TAU)
    shape = [(0.0, root), (0.5 - fat * 0.62, root), (0.5 - fat * 0.3, tip), (0.5, tip), (0.5 + fat * 0.3, tip), (0.5 + fat * 0.62, root)]
    ring = [(arc[0] + TAU / teeth * (k + u), r) for k in range(count) for u, r in shape]
    if not full:
        ring.append((arc[1], root))
    n, levels = len(ring), steps + 1
    verts = []
    for lv in range(levels):
        z = mix(z0, z1, lv / steps)
        for a, r in ring:
            d = warp(a, z) if warp else 0
            verts.append(((r + d) * math.cos(a), (r + d) * math.sin(a), z))
        for a, _ in ring:
            d = warp(a, z) if warp else 0
            verts.append(((other + d) * math.cos(a), (other + d) * math.sin(a), z))
    faces, wrap = [], n if full else n - 1
    for lv in range(steps):
        b, t = lv * 2 * n, (lv + 1) * 2 * n
        for i in range(wrap):
            j = (i + 1) % n
            faces += [(b + i, b + j, t + j, t + i), (b + n + i, t + n + i, t + n + j, b + n + j)]
    top = steps * 2 * n
    for i in range(wrap):
        j = (i + 1) % n
        faces += [(i, n + i, n + j, j), (top + i, top + j, top + n + j, top + n + i)]
    if not full:
        for lv in range(steps):
            b, t = lv * 2 * n, (lv + 1) * 2 * n
            faces += [(b, t, t + n, b + n), (b + n - 1, b + 2 * n - 1, t + 2 * n - 1, t + n - 1)]
    obj = add(name, verts, faces, mat, parent, 30)
    if cut and not full:
        cap(obj, cut, 2 * steps)
    return obj


def thread(r, depth, pitch, starts, z0, z1, mat, parent=None, hand=1, seg=64, inner=None, arc=(0, TAU), cut=None):
    """A threaded rod, or with `inner` as the outer radius, a threaded bore."""
    full = abs(arc[1] - arc[0] - TAU) < 1e-6
    rows = max(8, int((z1 - z0) / pitch * 8))
    cols = seg if full else seg + 1
    verts, faces = [], []
    for i in range(rows + 1):
        z = mix(z0, z1, i / rows)
        for j in range(cols):
            a = arc[0] + (arc[1] - arc[0]) * j / seg
            u = (z / pitch - hand * starts * a / TAU) % 1
            h = depth * (1 - abs(2 * u - 1))
            rr = r + h if inner is None else r - h
            verts.append((rr * math.cos(a), rr * math.sin(a), z))
    wrap = seg
    for i in range(rows):
        for j in range(wrap):
            k = (j + 1) % cols
            p, q = i * cols, (i + 1) * cols
            faces.append((p + j, p + k, q + k, q + j) if inner is None else (p + j, q + j, q + k, p + k))
    if inner is None:
        for row in (0, rows):
            base = len(verts)
            verts.append((0, 0, z0 if row == 0 else z1))
            for j in range(wrap):
                p = row * cols
                tri = (base, p + (j + 1) % cols, p + j)
                faces.append(tri if row == 0 else tri[::-1])
        return add("thread", verts, faces, mat, parent, 80)
    outer = len(verts)
    for z in (z0, z1):
        verts += [(inner * math.cos(a), inner * math.sin(a), z) for a in (arc[0] + (arc[1] - arc[0]) * j / seg for j in range(cols))]
    top = rows * cols
    for j in range(wrap):
        k = (j + 1) % cols
        faces += [
            (outer + j, outer + k, outer + cols + k, outer + cols + j),
            (j, k, outer + k, outer + j), (top + j, outer + cols + j, outer + cols + k, top + k),
        ]  # fmt: skip
    obj = add("nut", verts, faces, mat, parent, 80)
    if not full:
        # Section faces: a strip from the thread's zigzag to the plain outside.
        for j in (0, cols - 1):
            strip = [i * cols + j for i in range(rows + 1)] + [outer + cols + j, outer + j]
            cap_obj = add("cut", [obj.data.vertices[v].co for v in strip], [tuple(range(len(strip)))], cut or mat, parent, 0)
            cap_obj.data.polygons[0].use_smooth = False
    return obj


def ellipse_disc(a, b, z0, z1, mat, parent=None, bore=0.0, seg=160, name="cam"):
    verts, faces = [], []
    for z in (z0, z1):
        for k in range(seg):
            t = TAU * k / seg
            verts += [(a * math.cos(t), b * math.sin(t), z), (bore * math.cos(t), bore * math.sin(t), z)]
    n = 2 * seg
    for k in range(seg):
        p, q = 2 * k, 2 * ((k + 1) % seg)
        faces += [(p, q, n + q, n + p), (p, p + 1, q + 1, q), (n + p, n + q, n + q + 1, n + p + 1)]
        if bore:
            faces.append((p + 1, n + p + 1, n + q + 1, q + 1))
    return add(name, verts, faces, mat, parent)


def cells(w, h, nx, ny, seed=1, gap=0.03):
    """Irregular polygons filling a w by h tile: grains or crack pieces. Returns (centre, points)."""
    rng = random.Random(seed)
    sx, sy = w / nx, h / ny
    seeds = np.array([
        ((i + 0.5 + rng.uniform(-0.36, 0.36)) * sx - w / 2, (j + 0.5 + rng.uniform(-0.36, 0.36)) * sy - h / 2)
        for i in range(nx) for j in range(ny)
    ])  # fmt: skip
    out = []
    for i, c in enumerate(seeds):
        poly = [np.array(p) for p in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]
        for j, o in enumerate(seeds):
            if i == j or np.hypot(*(o - c)) > 3 * max(sx, sy):
                continue
            d = o - c
            length = np.hypot(*d)
            limit = (d @ (o + c)) / 2 - gap / 2 * length
            new = []
            for k, p in enumerate(poly):
                q = poly[(k + 1) % len(poly)]
                a, b = d @ p - limit, d @ q - limit
                if a <= 0:
                    new.append(p)
                if a * b < 0:
                    new.append(p + (q - p) * a / (a - b))
            poly = new
            if not poly:
                break
        if len(poly) > 2:
            out.append((c, poly))
    return out


def prism(poly, z0, z1, mat, parent=None, centre=(0, 0), edge=0.02):
    n = len(poly)
    verts = [(p[0] - centre[0], p[1] - centre[1], z) for z in (z0, z1) for p in poly]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    obj = add("prism", verts, faces, mat, parent, 0)
    obj.location = (*centre, 0)
    if edge:
        mod = obj.modifiers.new("edge", "BEVEL")
        mod.width, mod.segments = edge, 2
    return obj


def segment(r0, r1, z0, z1, half, mat, parent=None, at=None):
    """An arc-shaped magnet, centred on +x."""
    return lathe(tube(r0, r1, z0, z1, 0.03), mat, parent, 20, (-half, half), at=at, name="segment")
