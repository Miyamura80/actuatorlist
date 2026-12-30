"""Our heat model for the comparison charts.

The magnet motor is a fit to one maker's published time-to-limit table (RobStride
RS02, in data/benchmarks): 120 C of allowed rise, a small mass that warms in
seconds (the copper) and a large one that warms in minutes (the body). Each
alternative makes TORQUE[kind] times the torque for the same heat, so the same
torque costs 1 / TORQUE**2 times the heat. That is an estimate, not a test.
"""

import functools
import math

AMBIENT, LIMIT = 25, 145
STEADY = 8.9  # Nm the fitted actuator can hold for ever
FAST, SLOW, SHARE = 9, 216, 0.35  # seconds, seconds, share of the rise in the fast part
# Same volume, same copper loss: our estimate and the spread of published comparisons.
TORQUE = {"pm": 1.0, "axial": 1.15, "wound": 0.85, "synrm": 0.83, "srm": 0.80, "induction": 0.74, "ferrite": 0.72, "swap": 0.5}
SPREAD = {"axial": (1.0, 1.3), "wound": (0.75, 1.0), "synrm": (0.80, 0.87), "srm": (0.7, 1.0), "induction": (0.71, 0.77), "ferrite": (0.65, 0.85)}
NAMES = {
    "pm": "Rare earth magnets", "axial": "Axial flux, rare earth", "wound": "Wound rotor", "synrm": "Synchronous reluctance",
    "srm": "Switched reluctance", "induction": "Induction", "ferrite": "Ferrite, redesigned", "swap": "Ferrite, simply swapped in",
}  # fmt: skip
TABLE = {10: 250, 12: 71, 13: 42}  # the maker's table: Nm, seconds to the limit


def temperature(kind, torque, s):
    rise = (LIMIT - AMBIENT) * (torque / (STEADY * TORQUE[kind])) ** 2
    return AMBIENT + rise * (SHARE * (1 - math.exp(-s / FAST)) + (1 - SHARE) * (1 - math.exp(-s / SLOW)))


@functools.lru_cache(None)
def seconds_to_limit(kind, torque):
    if temperature(kind, torque, 1e5) <= LIMIT:
        return None
    low, high = 0.0, 1e5
    for _ in range(80):
        mid = (low + high) / 2
        low, high = (mid, high) if temperature(kind, torque, mid) < LIMIT else (low, mid)
    return low


@functools.lru_cache(None)
def sprint(kind, start=2.0, until=600, step=0.05):
    """Power each 0.5 s, as a share of the magnet motor's steady power, cut back at the limit."""
    fast = slow = 0.0
    out = []
    for i in range(int(until / step) + 1):
        heat = (start / TORQUE[kind]) ** 2  # 1 = the heat that settles exactly at the limit
        if fast + slow >= 1:
            heat = min(heat, (fast / FAST + slow / SLOW) / (SHARE / FAST + (1 - SHARE) / SLOW))
        if i % 10 == 0:
            out.append(TORQUE[kind] * math.sqrt(heat))
        fast += step * (SHARE * heat - fast) / FAST
        slow += step * ((1 - SHARE) * heat - slow) / SLOW
    return out


if __name__ == "__main__":
    for name in TORQUE:
        print(name, seconds_to_limit(name, 10), [round(sprint(name)[2 * s], 2) for s in (0, 5, 10, 60, 600)])
