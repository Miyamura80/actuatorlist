"""Radial motors: one shared stator family and six interchangeable rotors.

Every group has an `up` child holding the half above z=0, so lifting `up` cuts
the machine in half. Layouts are ours: representative, not any one product.
"""

import math

import kit as K
from kit import TAU, polar

HALF = 0.62
YOKE, FLOOR, TIP = 3.0, 2.7, 1.72  # concentrated stator: outside, slot floor, bore
BORE, DEEP = 1.96, 2.62  # distributed stator: bore and slot bottom
TEETH, TOOTH = 12, 0.25
SLOTS, SPAN = 24, 5
R12, R24 = 1.67, 1.925  # rotor radii for the two stators


def arc(r, a0, a1, n=8):
    return [polar(r, a0 + (a1 - a0) * k / n) for k in range(n + 1)]


class Group:
    """A part that comes in two halves. `half` runs the builder once per half."""

    def __init__(self, name, parent):
        self.low = K.empty(name, parent)
        self.up = K.empty(name + " up", self.low)

    def plate(self, name, loops, mat, h=HALF, bevel=0.0):
        K.plate(name + " low", loops, -h, 0, mat, self.low, bevel)
        K.plate(name + " high", loops, 0, h, mat, self.up, bevel)


def phase_slot(obj, mat):
    slot = obj.material_slots[0]
    slot.link, slot.material = "OBJECT", mat


# ---------------------------------------------------------------- stators


def wire_spots(pitch=0.105, r=0.046):
    """Wire centres beside one tooth: hand-wound layers in the free slot."""
    tan, spots, layer, y = math.tan(math.pi / TEETH), [], 0, TOOTH + 0.02 + pitch / 2
    while y < 0.8:
        x = FLOOR - pitch / 2 - (layer % 2) * pitch / 2
        while x > 1.78 and y + pitch / 2 < x * tan - 0.006:
            spots.append((x, y))
            x -= pitch
        y += pitch * 0.9
        layer += 1
    return spots, r


def half_turn(x, y, sign, h, tooth=TOOTH):
    """One wire from (+y, z=0) round the end of the tooth to (-y, z=0)."""
    off = y - tooth
    z, rad, pts = h + off, min(off + 0.03, 0.22), [(x, y, 0)]
    for side in (1, -1):
        turn = [(x, side * (y - rad + rad * math.cos(a)), sign * (z - rad + rad * math.sin(a))) for a in [math.pi / 2 * k / 5 for k in range(6)]]
        pts += turn if side == 1 else turn[::-1]
    return [*pts, (x, -y, 0)]


def concentrated(m, parent, phases, h=HALF):
    """Twelve teeth, a wire coil on each."""
    g = Group("stator", parent)
    bore, root = [], math.asin(TOOTH / FLOOR)
    tip = math.asin(TOOTH / TIP)
    for k in range(TEETH):
        mid = TAU * k / TEETH
        bore += [polar(TIP, mid + tip * s) for s in (-1, -0.5, 0, 0.5, 1)]
        bore += [polar(FLOOR, mid + root + (TAU / TEETH - 2 * root) * s / 6) for s in range(7)]
    g.plate("steel", [K.circle(YOKE, 144), bore], m.lam, h)
    spots, r = wire_spots()
    halves = {s: K.join(f"coil{s}", K.ring_wire([(half_turn(x, y, s, h), False) for x, y in spots], r), m.phase[0]) for s in (-1, 1)}
    # Bare metal where the section cuts each wire.
    caps = [([(x + r * 0.86 * math.cos(TAU * k / 10), s * y + r * 0.86 * math.sin(TAU * k / 10), 0.004) for k in range(10)], [tuple(range(10))]) for x, y in spots for s in (1, -1)]
    caps = K.join("cut wires", caps, m.cut_copper, None, 0)
    for k in range(TEETH):
        for src, home in ((halves[-1], g.low), (caps, g.low), (halves[1], g.up)):
            obj = K.instance(src, f"coil {k}", home)
            obj.rotation_euler.z = TAU * k / TEETH
            if src is not caps:
                phase_slot(obj, m.phase[phases[k]])
    for obj in (*halves.values(), caps):
        K.bpy.data.objects.remove(obj)
    return g


def distributed(m, parent, h=HALF):
    """Twenty-four slots; each coil spans five of them, as in induction motors."""
    g = Group("stator", parent)
    bore = []
    for k in range(SLOTS):
        a, w = TAU * k / SLOTS, 0.135
        for r, half in ((BORE, 0.05), (BORE + 0.07, 0.05), (BORE + 0.12, w), (DEEP, w * 1.25)):
            bore.append(polar(r, a - math.asin(half / r)))
        for r, half in ((DEEP, w * 1.25), (BORE + 0.12, w), (BORE + 0.07, 0.05), (BORE, 0.05)):
            bore.append(polar(r, a + math.asin(half / r)))
        bore += [polar(BORE, a + TAU / SLOTS * s) for s in (0.35, 0.5, 0.65)]
    g.plate("steel", [K.circle(YOKE, 144), bore], m.lam, h)
    r = 0.04
    rows = [(BORE + 0.17 + 0.083 * i, s * 0.047) for i in range(3) for s in (-1, 1)]
    tops = [(BORE + 0.43 + 0.083 * i, s * 0.047) for i in range(3) for s in (-1, 1)]

    def path(i, sign):
        (r0, y0), (r1, y1) = rows[i], tops[i]
        a0, a1, out = math.asin(y0 / r0), TAU * SPAN / SLOTS + math.asin(y1 / r1), []
        lift = 0.1 + 0.05 * (i // 2)
        for z in (0, h, h + 0.05):
            out.append(polar(r0, a0, sign * z))
        for k in range(1, 12):
            u = k / 12
            bulge = math.sin(math.pi * u)
            out.append(polar(K.mix(r0, r1, K.ease(u)) + 0.06 * bulge, K.mix(a0, a1, u), sign * (h + 0.06 + (lift + 0.2) * bulge)))
        return out + [polar(r1, a1, sign * z) for z in (h + 0.05, h, 0)]

    halves = {s: K.join(f"coil{s}", K.ring_wire([(path(i, s), False) for i in range(6)], r, 8), m.phase[0]) for s in (-1, 1)}
    caps = [([(q + r * 0.86 * math.cos(TAU * k / 10), y + r * 0.86 * math.sin(TAU * k / 10), 0.004) for k in range(10)], [tuple(range(10))]) for q, y in rows + tops]
    caps = K.join("cut wires", caps, m.cut_copper, None, 0)
    for k in range(SLOTS):
        for src, home in ((halves[-1], g.low), (caps, g.low), (halves[1], g.up)):
            obj = K.instance(src, f"coil {k}", home)
            obj.rotation_euler.z = TAU * k / SLOTS
            if src is not caps:
                phase_slot(obj, m.phase[k // 2 % 3])
    for obj in (*halves.values(), caps):
        K.bpy.data.objects.remove(obj)
    return g


# ----------------------------------------------------------------- rotors


def shaft(m, parent, top=1.0, r=0.4):
    K.lathe("shaft", K.tube(0.12, r, -0.95, top), m.steel, parent)


def rotor_pm(m, parent, mat=None, poles=14):
    g = Group("rotor", parent)
    g.plate("rotor ring", [K.circle(R12 - 0.15), K.circle(1.3)], m.dark)
    K.lathe("web", K.tube(0.3, 1.32, -0.12, -0.002), m.steel, g.low)
    shaft(m, g.low)
    a = math.pi / poles * 0.9
    outline = arc(R12, -a, a) + arc(R12 - 0.148, a, -a)
    for k in range(poles):
        spin = TAU * k / poles
        loop = [(x * math.cos(spin) - y * math.sin(spin), x * math.sin(spin) + y * math.cos(spin)) for x, y in outline]
        g.plate(f"magnet{k}", [loop], mat or m.magnet, bevel=0.012)
    return g


def rotor_cage(m, parent, bars=28):
    """Induction: conductor bars through steel, shorted by a ring at each end."""
    g, r = Group("rotor", parent), R24
    seat = r - 0.2
    holes = [K.circle(0.118, 20, polar(seat, TAU * k / bars)) for k in range(bars)]
    g.plate("rotor steel", [K.circle(r, 144), K.circle(0.4), *holes], m.lam)
    g.bars = []
    for k in range(bars):
        mat = K.material(f"bar{k}", K.COPPER, 1.0, 0.36, None, 0, K.CYAN)
        g.bars.append(mat)
        loop = [K.circle(0.114, 20, polar(seat, TAU * k / bars))]
        K.plate(f"bar{k}", loop, -HALF - 0.1, 0.002, mat, g.low)
        K.plate(f"bar{k}", loop, 0.002, HALF + 0.1, mat, g.up)
    for sign, home in ((-1, g.low), (1, g.up)):
        z0, z1 = sorted((sign * (HALF + 0.02), sign * (HALF + 0.22)))
        K.lathe("end ring", K.tube(seat - 0.22, r - 0.03, z0, z1, 0.03), m.copper, home)
        for k in range(14):
            a = TAU * (k + 0.5) / 14
            fin = K.box("fin", (0.26, 0.06, 0.16), (seat, 0, sign * (HALF + 0.29)), m.copper, home, 0.015)
            fin.rotation_euler.z = a
    shaft(m, g.low, 1.1)
    return g


def rotor_teeth(m, parent, poles=8):
    """Switched reluctance: plain steel with teeth, nothing else."""
    g, out = Group("rotor", parent), []
    w = 0.29
    for k in range(poles):
        a, tip, root = TAU * k / poles, math.asin(w / R12), math.asin(w * 1.12 / 1.12)
        out += [polar(1.12, a - root), *[polar(R12, a + tip * s) for s in (-1, -0.5, 0, 0.5, 1)], polar(1.12, a + root)]
        mid = a + math.pi / poles
        out += [polar(1.08, mid)]
    g.plate("rotor steel", [out, K.circle(0.4)], m.lam)
    shaft(m, g.low)
    return g


def barrier(inner, width, half, r_end, n=14):
    """One curved air slot, bowed towards the shaft, for a pole centred on +x."""
    centre = 2.04
    radius = centre - inner
    ang = lambda q: math.acos(max(-1, min(1, (centre**2 + q**2 - r_end**2) / (2 * centre * q))))
    a, b = ang(radius), ang(radius - width)
    outer = [(centre - radius * math.cos(s), radius * math.sin(s)) for s in [K.mix(-a, a, k / n) for k in range(n + 1)]]
    back = [(centre - (radius - width) * math.cos(s), (radius - width) * math.sin(s)) for s in [K.mix(b, -b, k / n) for k in range(n + 1)]]
    return outer + back


def rotor_barriers(m, parent, poles=4):
    """Synchronous reluctance: air slots steer the flux. Returns lit slot fills too."""
    g, r = Group("rotor", parent), R24
    rows = ((0.62, 0.15), (0.93, 0.15), (1.24, 0.13), (1.52, 0.1))
    holes = []
    for k in range(poles):
        spin = TAU * k / poles
        for inner, width in rows:
            loop = barrier(inner, width, 0, r - 0.06)
            holes.append([(x * math.cos(spin) - y * math.sin(spin), x * math.sin(spin) + y * math.cos(spin)) for x, y in loop])
    g.plate("rotor steel", [K.circle(r, 180), K.circle(0.4), *holes], m.lam)
    g.lit = K.material("lit air", (0, 0, 0), 0, 1, None, 0, K.CYAN)
    for i, loop in enumerate(holes):
        K.plate(f"air{i}", [loop], -0.12, -0.1, g.lit, g.low)
    shaft(m, g.low, 1.1)
    return g


def rotor_wound(m, parent, poles=8):
    """Wound field: a copper coil on every rotor pole, fed through slip rings."""
    g, out, tooth = Group("rotor", parent), [], 0.2
    for k in range(poles):
        a = TAU * k / poles
        root, shoe = math.asin(tooth / 1.0), math.pi / poles * 0.72
        out += [polar(1.0, a - root), polar(1.45, a - math.asin(tooth / 1.45)), polar(1.52, a - shoe)]
        out += arc(R12, a - shoe, a + shoe, 6)
        out += [polar(1.52, a + shoe), polar(1.45, a + math.asin(tooth / 1.45)), polar(1.0, a + root)]
    g.plate("rotor steel", [out, K.circle(0.4)], m.lam)
    g.field = K.material("field copper", (0.42, 0.12, 0.045), 0.75, 0.32, None, 0.5, K.CYAN)
    r, spots = 0.034, []
    for layer in range(3):
        for i in range(5 - layer):
            spots.append((1.42 - 0.076 * i - 0.038 * (layer % 2), tooth + 0.045 + 0.066 * layer))
    halves = {s: K.join(f"field{s}", K.ring_wire([(half_turn(x, y, s, HALF, tooth), False) for x, y in spots], r, 8), g.field) for s in (-1, 1)}
    caps = K.join("cut field", [([(x + r * 0.86 * math.cos(TAU * k / 10), s * y + r * 0.86 * math.sin(TAU * k / 10), 0.004) for k in range(10)], [tuple(range(10))]) for x, y in spots for s in (1, -1)], m.cut_copper, None, 0)
    for k in range(poles):
        for src, home in ((halves[-1], g.low), (caps, g.low), (halves[1], g.up)):
            K.instance(src, f"field {k}", home).rotation_euler.z = TAU * k / poles
    for obj in (*halves.values(), caps):
        K.bpy.data.objects.remove(obj)
    shaft(m, g.low, 1.75)
    # Slip rings stand on the shaft above the rotor.
    for z in (1.12, 1.4):
        K.lathe("slip ring", K.tube(0.4, 0.56, z, z + 0.18, 0.02), m.copper, g.up)
        K.lathe("ring seat", K.tube(0.4, 0.5, z - 0.06, z + 0.24, 0.01), m.rubber, g.up)
    return g


def rotor_spoke(m, parent, poles=10, mat=None):
    """Ferrite spokes: tall magnets face each other and squeeze flux into the steel."""
    g = Group("rotor", parent)
    w = 0.13
    for k in range(poles):
        a, b = TAU * k / poles, TAU * (k + 1) / poles

        def side(r, at, s):
            t = math.asin(w / r) * s
            return polar(r, at + t)

        loop = [side(0.72, a, 1), side(1.58, a, 1), *arc(R12, a + 0.1, b - 0.1, 6), side(1.58, b, -1), side(0.72, b, -1)]
        g.plate(f"wedge{k}", [loop], m.lam)
        c, s = math.cos(a), math.sin(a)
        slab = [(x * c - y * s, x * s + y * c) for x, y in ((0.74, -w + 0.004), (1.6, -w + 0.004), (1.6, w - 0.004), (0.74, w - 0.004))]
        g.plate(f"ferrite{k}", [slab], mat or m.ferrite, HALF - 0.004, 0.01)
    K.lathe("hub", K.tube(0.39, 0.7, -HALF, -0.002), m.steel, g.low)
    K.lathe("hub", K.tube(0.39, 0.7, 0, HALF), m.steel, g.up)
    shaft(m, g.low)
    return g


MAKE = {
    "pm": (rotor_pm, [0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2]),
    "nitride": (rotor_pm, [0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2]),
    "ferrite": (rotor_spoke, [0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2]),
    "srm": (rotor_teeth, [0, 1, 2] * 4),
    "wound": (rotor_wound, [0, 1, 2] * 4),
    "induction": (rotor_cage, None),
    "synrm": (rotor_barriers, None),
}
# Electrical cycles per turn: how fast the stator field runs ahead of the rotor.
PAIRS = {"pm": 7, "nitride": 7, "ferrite": 5, "srm": 8, "wound": 4, "induction": 2, "synrm": 2}


class Machine:
    def __init__(self, m, kind, parent=None):
        self.kind = kind
        self.root = K.empty(kind, parent)
        rotor, phases = MAKE[kind]
        self.stator = concentrated(m, self.root, phases) if phases else distributed(m, self.root)
        self.rotor = rotor(m, self.root)

    def lift(self, z, x=0.0):
        for g in (self.stator, self.rotor):
            g.up.location = (x, 0, z)

    def turn(self, m, u, glow=1.0):
        """Advance by `u` electrical cycles and light the phases that carry current."""
        kind, pairs = self.kind, PAIRS[self.kind]
        self.rotor.low.rotation_euler.z = TAU * u / pairs
        if kind == "srm":
            # One phase at a time; the rotor snaps towards the lit teeth.
            step = u * 3
            k, f = int(step) % 3, step % 1
            self.rotor.low.rotation_euler.z = -TAU / 24 * (int(step) + K.ease(f, 0.0, 0.8)) + TAU / 24
            for i in range(3):
                K.glow(m.phase[i], glow * 0.55 * (min(1, f / 0.12, (1 - f) / 0.12) if i == k else 0), K.CYAN)
            return
        for i in range(3):
            K.glow(m.phase[i], glow * 0.42 * max(0, math.cos(TAU * (u - i / 3))) ** 1.5, K.CYAN)
        if kind == "induction":
            # Bars see the field slip past, so their current moves slower than the rotor.
            for i, mat in enumerate(self.rotor.bars):
                a = TAU * i / len(self.rotor.bars)
                K.glow(mat, glow * 1.1 * max(0, math.cos(2 * a - TAU * u)) ** 2, K.CYAN)
