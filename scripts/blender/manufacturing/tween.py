"""Fill single missing frames between two rendered ones by optical flow.

    python tween.py FRAMES_DIR [CLIP ...]

Results go to FRAMES_DIR/tween, so a later render of the real frame always wins.
"""

import json
import pathlib
import sys

import cv2
import numpy as np

root = pathlib.Path(sys.argv[1])
clips = json.loads((root / "clips.json").read_text())
flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)


def between(a, b):
    ga, gb = (cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) for x in (a, b))
    h, w = ga.shape
    grid = np.dstack(np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)))
    there, back = flow.calc(ga, gb, None), flow.calc(gb, ga, None)
    pa = cv2.remap(a, grid - there * 0.5, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    pb = cv2.remap(b, grid - back * 0.5, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(pa, 0.5, pb, 0.5, 0)


for clip in sys.argv[2:] or clips:
    out = root / "tween" / clip
    out.mkdir(parents=True, exist_ok=True)
    for i in range(1, clips[clip][0] - 1):
        real = [root / clip / f"{j:04d}.png" for j in (i - 1, i, i + 1)]
        if real[1].exists() or (out / real[1].name).exists() or not (real[0].exists() and real[2].exists()):
            continue
        cv2.imwrite(str(out / real[1].name), between(cv2.imread(str(real[0])), cv2.imread(str(real[2]))))
    print(clip, len(list(out.glob("*.png"))), flush=True)
