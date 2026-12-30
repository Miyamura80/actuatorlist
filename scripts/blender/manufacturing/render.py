"""Render the clips of the manufacturing film.

    python render.py OUT_DIR CLIP [CLIP ...] [--frames A,B,C] [--scale 100] [--samples 4] [--every 2]
    python render.py OUT_DIR all
    python render.py OUT_DIR explode --blend FILE    # keyframed .blend, no render

Needs the `bpy` wheel (Blender 5 as a Python module). Every clip is a pure function of
its frame number, so finished frames are skipped and a stopped render can be resumed.
"""

import argparse
import json
import pathlib
import sys
import time

import bpy
from bpy_extras import anim_utils

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import scenes_bearing  # noqa: E402, F401
import scenes_encoder  # noqa: E402, F401
import scenes_gear  # noqa: E402, F401
import scenes_joint  # noqa: E402, F401
import scenes_magnet  # noqa: E402, F401
import scenes_metal  # noqa: E402, F401
import scenes_motor  # noqa: E402, F401
import scenes_ore  # noqa: E402, F401
import scenes_screw  # noqa: E402, F401
from studio import CLIPS, Studio  # noqa: E402


def bake(studio, pose, total, path):
    """Write the moves as keyframes, so the shot can be edited in Blender.

    Only channels that move get keys, and only as many as the curve needs.
    """
    scene = studio.scene
    scene.render.fps, scene.frame_start, scene.frame_end = 24, 1, total
    channels = [(obj, ch) for obj in scene.objects for ch in ("location", "rotation_euler", "scale", "hide_render")]
    channels += [(studio.cam.data, "lens")] + [(lamp.data, "energy") for lamp in studio.lights.values()]
    track = [[] for _ in channels]
    for f in range(total):
        pose(f)
        for values, (item, ch) in zip(track, channels):
            v = getattr(item, ch)
            values.append(tuple(v) if hasattr(v, "__len__") else (v,))
    for values, (item, ch) in zip(track, channels):
        for axis, line in enumerate(zip(*values)):
            span = max(line) - min(line)
            if span < 1e-5:
                continue
            flip = isinstance(line[0], bool)
            index = axis if len(values[0]) > 1 else -1

            def key(f):
                setattr(item, ch, values[f] if index >= 0 else line[f])
                item.keyframe_insert(ch, index=index, frame=f + 1)

            if flip:
                for f in range(total):
                    if f == 0 or line[f] != line[f - 1]:
                        key(f)
                continue
            key(0)
            key(total - 1)
            data = item.animation_data
            bag = anim_utils.action_get_channelbag_for_slot(data.action, data.action_slot)
            curve = bag.fcurves.find(ch, index=max(index, 0))
            for _ in range(total):
                miss, f = max((abs(curve.evaluate(f + 1) - line[f]), f) for f in range(total))
                if miss < span * 0.004:
                    break
                key(f)
                curve.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()), compress=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out", type=pathlib.Path)
    ap.add_argument("clips", nargs="+")
    ap.add_argument("--frames")
    ap.add_argument("--scale", type=int, default=100)
    ap.add_argument("--samples", type=int, default=4)
    ap.add_argument("--every", type=int, default=1, help="2 renders every second frame, for a first pass")
    ap.add_argument("--points", action="store_true", help="rewrite label points only")
    ap.add_argument("--blend", type=pathlib.Path)
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "clips.json").write_text(json.dumps({k: [n, loop] for k, (_, n, loop) in CLIPS.items()}))
    for name in CLIPS if args.clips == ["all"] else args.clips:
        build, total, _ = CLIPS[name]
        out = args.out / name
        frames = sorted({*range(0, total, args.every), total - 1})
        if args.frames:
            # Negative numbers count back from the end.
            frames = sorted({min(total - 1, int(f) % total) for f in args.frames.split(",")})
        if not args.blend and not args.points and all((out / f"{f:04d}.png").exists() for f in frames):
            continue
        studio = Studio(args.scale, args.samples)
        studio.light()
        pose = build(studio)
        if args.blend:
            bake(studio, pose, total, args.blend)
            return
        out.mkdir(exist_ok=True)
        start, done = time.time(), 0
        for f in frames:
            path = out / f"{f:04d}.png"
            if path.exists() and not args.points:
                continue
            pose(f)
            (out / f"{f:04d}.json").write_text(json.dumps(studio.points()))
            if args.points:
                continue
            part = path.with_name(f"part_{f:04d}.png")
            studio.scene.render.filepath = str(part)
            bpy.ops.render.render(write_still=True)
            part.rename(path)
            done += 1
        print(f"CLIP {name} {done} frames {(time.time() - start) / max(done, 1):.1f}s each", flush=True)


if __name__ == "__main__":
    main()
