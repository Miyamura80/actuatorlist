"""Estimate the picture part way between two frames, by moving each one along the optical flow."""

import cv2
import numpy as np

FLOW = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
FLOW.setPatchSize(16)  # wide patches at half size keep the edges of fast parts straight
FLOW.setPatchStride(4)


def motion(a, b):
    """(flow a to b, flow b to a) of two BGR pictures."""
    h, w = a.shape[:2]
    ga, gb = (cv2.resize(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY), (w // 2, h // 2), interpolation=cv2.INTER_AREA) for x in (a, b))
    return [cv2.resize(FLOW.calc(p, q, None), (w, h)) * 2 for p, q in ((ga, gb), (gb, ga))]


def guesses(a, b, flows, s):
    """The picture at share s of the way from a to b, guessed once from each side."""
    h, w = a.shape[:2]
    grid = np.dstack(np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)))
    return [cv2.remap(x, grid - f * k, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) for x, f, k in ((a, flows[0], s), (b, flows[1], 1 - s))]


def middle(a, b, flows, s):
    """One clean picture at share s. Where the guesses differ, only the nearer one is used, so nothing shows double."""
    pa, pb = guesses(a, b, flows, s)
    apart = cv2.GaussianBlur((cv2.absdiff(pa, pb).max(axis=2) > 24).astype(np.float32), (0, 0), 3)
    clear = np.clip(1 - 3 * apart, 0, 1)[..., None]
    share = s * clear + (1 - clear) * (s >= 0.5)
    return np.clip(pa * (1 - share) + pb * share, 0, 255).astype(np.uint8)
