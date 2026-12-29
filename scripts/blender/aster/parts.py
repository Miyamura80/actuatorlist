"""Mesh and material builders for the Aster coil explainer.

Tooth-local axes: x is radial (the coil's stacking axis), y is tangential, z is
the motor axis. Every coil turn is split at z=0 into a lower and an upper half,
so hiding the upper halves gives a true section with no booleans.
"""

import math

import bmesh
import bpy
from mathutils import Vector

TEETH = 12
POLES = 14
YOKE_OUT, YOKE_IN, TIP = 3.0, 2.7, 1.72
TOOTH = 0.25  # half width
HALF = 0.45  # half stack height
CLEAR = 0.003
TURNS = 12
PLATE_GAP = 0.003
TAN = math.tan(math.pi / TEETH)
COIL_IN, COIL_OUT = 1.722, 2.698
WIRE_PITCH, WIRE_R = 0.09, 0.0396
CYAN = (0.20, 0.79, 0.76)
GLOW = (0.55, 1.0, 0.98)
ALUMINIUM, COPPER = (0.88, 0.89, 0.9), (0.86, 0.4, 0.22)


def ease(t, a=0.0, b=1.0):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * t * (t * (6 * t - 15) + 10)


def mix(a, b, t):
    return a + (b - a) * t


def room(x):
    """Free width beside a tooth at radius x, up to the middle of the slot."""
    return x * TAN - 0.003 - TOOTH - CLEAR


def plate_table():
    """(x, thickness, width) per turn: equal copper area, so thin where wide."""

    def fill(area):
        x, rows = COIL_IN, []
        for _ in range(TURNS):
            w = room(x)
            rows.append((x, area / w, w))
            x += area / w + PLATE_GAP
        return rows, x - PLATE_GAP

    lo, hi = 0.001, 0.2
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if fill(mid)[1] < COIL_OUT else (lo, mid)
    return fill(lo)[0]


def wire_table():
    """(x, y) wire centres for a hand-wound round-wire coil in the same slot."""
    spots, layer, y = [], 0, TOOTH + 0.015 + WIRE_PITCH / 2
    while y < room(COIL_OUT) + TOOTH:
        x = COIL_OUT - WIRE_PITCH / 2 - (layer % 2) * WIRE_PITCH / 2
        while x > COIL_IN + WIRE_PITCH / 2 and y + WIRE_PITCH / 2 < x * TAN - 0.006:
            spots.append((x, y))
            x -= WIRE_PITCH
        y += WIRE_PITCH * 0.9
        layer += 1
    return spots


def fill_factors():
    slot = (YOKE_IN**2 - TIP**2) / 2 * TAN - TOOTH * (YOKE_IN - TIP)
    plates = sum(t * w for _, t, w in plate_table())
    return len(wire_table()) * math.pi * WIRE_R**2 / slot, plates / slot


# ---------------------------------------------------------------- mesh helpers


def add(name, verts, faces, mat, parent=None, smooth=35):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.validate()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if mat:
        mesh.materials.append(mat)
    if smooth:
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=math.radians(smooth))
    obj.parent = parent
    return obj


def bare_ends(obj, metal, rim=0.007):
    """Give the section faces at z=0 a bare metal core inside a coating rim."""
    obj.data.materials.append(metal)
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    ends = [f for f in mesh.faces if all(abs(v.co.z) < 1e-6 for v in f.verts)]
    bmesh.ops.inset_individual(mesh, faces=ends, thickness=rim)
    for face in ends:
        face.material_index = 1
    mesh.to_mesh(obj.data)
    mesh.free()
    return obj


def box(name, size, at, mat, parent=None, edge=0.0):
    x, y, z = (s / 2 for s in size)
    verts = [(a * x + at[0], b * y + at[1], c * z + at[2]) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    obj = add(name, verts, faces, mat, parent, 0)
    if edge:
        mod = obj.modifiers.new("edge", "BEVEL")
        mod.width, mod.segments = edge, 3
    return obj


def bar(name, wide, tall, corner, y0, y1, at, mat, parent=None):
    """A rounded rectangle in x and z, extruded along y."""
    ring = []
    for q, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for k in range(9):
            a = math.pi / 2 * (q + k / 8)
            ring.append((
                at[0] + sx * (wide / 2 - corner) + corner * math.cos(a),
                at[1] + sz * (tall / 2 - corner) + corner * math.sin(a),
            ))  # fmt: skip
    n = len(ring)
    verts = [(x, y, z) for y in (y0, y1) for x, z in ring]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return add(name, verts, [*faces, tuple(range(n))[::-1], tuple(range(n, 2 * n))], mat, parent)


def instance(src, name, parent=None):
    obj = bpy.data.objects.new(name, src.data)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def empty(name, parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def lathe(name, profile, mat, parent=None, seg=160, arc=(0, 2 * math.pi)):
    """Revolve a closed (r, z) profile about z, capping partial arcs."""
    full = abs(arc[1] - arc[0] - 2 * math.pi) < 1e-6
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
    return [
        (r0, z0 + c), (r0 + c, z0), (r1 - c, z0), (r1, z0 + c),
        (r1, z1 - c), (r1 - c, z1), (r0 + c, z1), (r0, z1 - c),
    ]  # fmt: skip


def half_loop(w0, w1, sign, x0, x1, t0, t1):
    """Stations for one half turn, from (+y, z=0) round the end to (-y, z=0)."""
    yi, zi, ri, steps = TOOTH + CLEAR, HALF + CLEAR, 0.02, 8

    def corner(side, w, x, t):
        ro = min(0.12, w * 0.7)
        out = []
        for k in range(steps + 1):
            a = math.pi / 2 * k / steps
            d = (math.cos(a), math.sin(a))
            inner = (yi - ri + ri * d[0], zi - ri + ri * d[1])
            outer = (yi + w - ro + ro * d[0], zi + w - ro + ro * d[1])
            out.append(((side * inner[0], sign * inner[1]), (side * outer[0], sign * outer[1]), x, t))
        return out

    start = [((yi, 0), (yi + w0, 0), x0, t0)]
    end = [((-yi, 0), (-yi - w1, 0), x1, t1)]
    return start + corner(1, w0, x0, t0) + corner(-1, w1, x1, t1)[::-1] + end


def sweep(stations, c=0.007):
    """Chamfered rectangular bar through (inner, outer, x, thickness) stations."""
    verts, faces = [], []
    for inner, outer, x, t in stations:
        a, b = Vector(inner), Vector(outer)
        w = (b - a).length
        for u, v in (
            (c, 0), (w - c, 0), (w, c), (w, t - c), (w - c, t), (c, t), (0, t - c), (0, c),
        ):  # fmt: skip
            p = a + (b - a) * (u / w)
            verts.append((x + v, p.x, p.y))
    for i in range(len(stations) - 1):
        p, q = i * 8, i * 8 + 8
        faces += [(p + j, p + (j + 1) % 8, q + (j + 1) % 8, q + j) for j in range(8)]
    last = (len(stations) - 1) * 8
    return verts, faces + [tuple(range(8))[::-1], tuple(range(last, last + 8))]


def coil_pieces(lead):
    """Ordered (kind, verts, faces) pieces that join end to end into one spiral."""
    rows = plate_table()
    yi = TOOTH + CLEAR

    def terminal(side, row):
        x, t, w = row
        return sweep([((side * yi, z), (side * (yi + w), z), x, t) for z in (0, lead)])

    pieces = [("lead", *terminal(1, rows[0]))]
    for i, (x, t, w) in enumerate(rows):
        pieces.append(("lower", *sweep(half_loop(w, w, -1, x, x, t, t))))
        if i + 1 < TURNS:
            x2, t2, w2 = rows[i + 1]
            # The upper half climbs one layer; walk it back to front (-y to +y).
            path = half_loop(w2, w, 1, x2, x, t2, t)
            pieces.append(("upper", *sweep(path[::-1])))
    pieces.append(("lead", *terminal(-1, rows[-1])))
    return pieces


def round_half(sign, only=None):
    """One half (lower or upper) of the round-wire coil, or of a single turn."""
    verts, faces, ring, steps = [], [], 14, 6
    for x, y in wire_table() if only is None else [wire_table()[only]]:
        off, path = y - TOOTH, []
        z = HALF + off
        rad = min(off, 0.2)
        for side in (1, -1):
            leg = [((side * y, 0), (0, sign))]
            for k in range(steps + 1):
                a = math.pi / 2 * k / steps
                leg.append((
                    (side * (y - rad + rad * math.cos(a)), sign * (z - rad + rad * math.sin(a))),
                    (-side * math.sin(a), sign * math.cos(a)),
                ))  # fmt: skip
            path += leg if side == 1 else [(p, (-d[0], -d[1])) for p, d in leg[::-1]]
        base = len(verts)
        for (py, pz), (dy, dz) in path:
            for k in range(ring):
                a = 2 * math.pi * k / ring
                n = WIRE_R * math.cos(a)
                verts.append((x + WIRE_R * math.sin(a), py - dz * n, pz + dy * n))
        for i in range(len(path) - 1):
            p, q = base + i * ring, base + (i + 1) * ring
            faces += [(p + j, p + (j + 1) % ring, q + (j + 1) % ring, q + j) for j in range(ring)]
        end = base + (len(path) - 1) * ring
        faces += [tuple(range(base, base + ring))[::-1], tuple(range(end, end + ring))]
    return verts, faces


def stator_half(name, z0, z1, mat, parent):
    inner, outer = [], []
    root, tip = math.atan(TOOTH / YOKE_IN), math.asin(TOOTH / TIP)
    for k in range(TEETH):
        mid = 2 * math.pi * k / TEETH
        spots = [(TIP, tip * s, root * 0.8 * s) for s in (-1, -0.5, 0, 0.5, 1)]
        # Flat slot floors: plates are straight, so a round floor would clip them.
        pitch = 2 * math.pi / TEETH
        for s in range(13):
            a = root + (pitch - 2 * root) * s / 12
            spots.append((YOKE_IN / math.cos(min(a, pitch - a)), a, a))
        for r, a, b in spots:
            inner.append((r * math.cos(mid + a), r * math.sin(mid + a)))
            outer.append((YOKE_OUT * math.cos(mid + b), YOKE_OUT * math.sin(mid + b)))
    n = len(inner)
    verts = [(*p, z) for z in (z0, z1) for ring in (inner, outer) for p in ring]
    faces = []
    for i in range(n):
        j = (i + 1) % n
        faces += [
            (i, j, n + j, n + i), (2 * n + i, 3 * n + i, 3 * n + j, 2 * n + j),
            (i, 2 * n + i, 2 * n + j, j), (n + i, n + j, 3 * n + j, 3 * n + i),
        ]  # fmt: skip
    return add(name, verts, faces, mat, parent, smooth=12)


def tooth_half(name, z0, z1, mat, parent, tip=0.0):
    """One tooth with its slice of the ring. `tip` is the half width of a flared end."""
    edge = math.pi / TEETH
    flare = [(TIP + 0.1, -TOOTH), (TIP + 0.04, -tip), (TIP - 0.06, -tip), (TIP - 0.06, tip), (TIP + 0.04, tip), (TIP + 0.1, TOOTH)]
    outline = [*(flare if tip else [(TIP, -TOOTH), (TIP, TOOTH)]), (YOKE_IN, TOOTH), (YOKE_IN, YOKE_IN * TAN)]
    outline += [(YOKE_OUT * math.cos(edge * (1 - k / 8)), YOKE_OUT * math.sin(edge * (1 - k / 8))) for k in range(17)]
    outline += [(YOKE_IN, -YOKE_IN * TAN), (YOKE_IN, -TOOTH)]
    n = len(outline)
    verts = [(*p, z) for z in (z0, z1) for p in outline]
    faces = [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    faces += [tuple(range(n)), tuple(range(n, 2 * n))[::-1]]
    return add(name, verts, faces, mat, parent, smooth=12)


def blade(name, mat, parent, length=24.0):
    """Two-blade propeller: a tapered, twisted aerofoil each side of the hub."""
    verts, faces, ring, steps = [], [], 16, 28
    for side in (1, -1):
        base = len(verts)
        for i in range(steps + 1):
            u = i / steps
            chord = 0.8 + 2.4 * math.exp(-(((u - 0.28) / 0.3) ** 2)) + 0.9 * (1 - u)
            chord *= math.sqrt(max(0.02, 1 - max(0, (u - 0.93) / 0.07) ** 2))
            twist = math.radians(24 - 16 * u)
            for k in range(ring):
                a = 2 * math.pi * k / ring
                x, z = chord * 0.5 * math.cos(a), (0.13 - 0.07 * u) * chord * 0.6 * math.sin(a) + 0.02 * math.sin(a)
                verts.append((
                    side * (0.5 + length * u), side * (x * math.cos(twist) - z * math.sin(twist)),
                    x * math.sin(twist) + z * math.cos(twist),
                ))  # fmt: skip
        for i in range(steps):
            p, q = base + i * ring, base + (i + 1) * ring
            faces += [(p + j, p + (j + 1) % ring, q + (j + 1) % ring, q + j) for j in range(ring)]
        faces += [tuple(range(base, base + ring))[::-1], tuple(range(base + steps * ring, base + steps * ring + ring))]
    return add(name, verts, faces, mat, parent, 50)


# ------------------------------------------------------------------- materials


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


def coating_material():
    """Bare aluminium turning to enamel below a moving world-height level."""
    mat = material("coating", ALUMINIUM, 0.9, 0.42)
    tree = mat.node_tree
    bare = tree.nodes["Principled BSDF"]
    enamel = tree.nodes.new("ShaderNodeBsdfPrincipled")
    enamel.inputs["Base Color"].default_value = (*CYAN, 1)
    enamel.inputs["Roughness"].default_value = 0.3
    enamel.inputs["Coat Weight"].default_value = 0.6
    geo = tree.nodes.new("ShaderNodeNewGeometry")
    split = tree.nodes.new("ShaderNodeSeparateXYZ")
    ramp = tree.nodes.new("ShaderNodeMapRange")
    ramp.name = "level"
    mix = tree.nodes.new("ShaderNodeMixShader")
    tree.links.new(geo.outputs["Position"], split.inputs[0])
    tree.links.new(split.outputs["Z"], ramp.inputs["Value"])
    tree.links.new(ramp.outputs[0], mix.inputs[0])
    tree.links.new(bare.outputs[0], mix.inputs[1])
    tree.links.new(enamel.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], tree.nodes["Material Output"].inputs["Surface"])
    ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = 1, 0
    return mat


def set_coating(mat, level):
    ramp = mat.node_tree.nodes["level"]
    ramp.inputs["From Min"].default_value = level - 0.03
    ramp.inputs["From Max"].default_value = level + 0.03
