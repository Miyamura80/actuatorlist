"""Fill single missing frames between two rendered ones by optical flow.

    python tween.py FRAMES_DIR [CLIP ...]

Results go to FRAMES_DIR/tween, so a later render of the real frame always wins. Where the
two neighbours do not agree on the guess (fast or crossing parts), nothing is written and the
frame is listed in FRAMES_DIR/todo.json, to be rendered: render.py FRAMES_DIR CLIP --frames LIST.
"""

import json
import pathlib
import sys

import cv2
import numpy as np

root = pathlib.Path(sys.argv[1])
clips = json.loads((root / "clips.json").read_text())
flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)


LIMIT = 0.006  # share of the picture where the two guesses may clearly differ


def between(a, b):
    """(middle frame, share of pixels in doubt)."""
    ga, gb = (cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) for x in (a, b))
    h, w = ga.shape
    grid = np.dstack(np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)))
    there, back = flow.calc(ga, gb, None), flow.calc(gb, ga, None)
    pa = cv2.remap(a, grid - there * 0.5, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    pb = cv2.remap(b, grid - back * 0.5, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    doubt = float((cv2.absdiff(pa, pb).max(axis=2) > 36).mean())
    return cv2.addWeighted(pa, 0.5, pb, 0.5, 0), doubt


todo = {}
for clip in sys.argv[2:] or clips:
    out = root / "tween" / clip
    out.mkdir(parents=True, exist_ok=True)
    worst = []
    for i in range(1, clips[clip][0] - 1):
        real = [root / clip / f"{j:04d}.png" for j in (i - 1, i, i + 1)]
        if real[1].exists() or (out / real[1].name).exists() or not (real[0].exists() and real[2].exists()):
            continue
        middle, doubt = between(cv2.imread(str(real[0])), cv2.imread(str(real[2])))
        if doubt > LIMIT:
            todo.setdefault(clip, []).append(i)
        else:
            cv2.imwrite(str(out / real[1].name), middle)
        worst.append((round(doubt, 4), i))
    print(clip, "filled", len(list(out.glob("*.png"))), "to render", len(todo.get(clip, [])), "worst", sorted(worst)[-3:], "middle", sorted(worst)[len(worst) // 2 : len(worst) // 2 + 1], flush=True)
(root / "todo.json").write_text(json.dumps(todo))
