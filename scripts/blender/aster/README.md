# Aster coil explainer

A two minute exploded-view film of how Aster's stacked-plate motor coil works, built in Blender.

```
narration.json -> narrate.py -> voice.wav + cues.json --+
                                                        +-> compose.py -> film.mp4 + .srt
parts.py -> scene.py (Blender) -> frames + label points -+
```

- `parts.py`: meshes and materials. Plate sizes are solved so every turn has equal area.
- `scene.py`: one pose function per clip. `--blend FILE` writes a keyframed `.blend` instead of rendering.
- `compose.py`: cuts clips to the narration, then draws labels, gauges and heat dots.

## Run

Needs Python 3.11 with `bpy`, and Python 3.12 with `kokoro-onnx`, `soundfile`, `skia-python` and `numpy`, plus `ffmpeg` and the Inter and JetBrains Mono fonts. The voice files are on the `kokoro-onnx` GitHub releases page.

```bash
for clip in hero explode dive gaps swap make heat alu; do python scene.py frames $clip; done
python narrate.py kokoro-v1.0.int8.onnx voices-v1.0.bin audio
python compose.py frames audio film.mp4
```

Rendering takes about an hour on 4 CPU cores. Finished frames are skipped, so it can be stopped and resumed.

## Where each claim comes from

| Claim | Source |
|---|---|
| Fill about 50% for round wire, 90% for plates; IP67; no vents | [Aster technology page](https://www.ast-aster.biz/en/technology) |
| Wide thin plates to narrow thick plates; coating after forming | [NEDO results deck, Feb 2023](https://www.nedo.go.jp/content/100957625.pdf), pages 6 and 10 |
| Aluminium: 1.6x resistivity, 0.47x weight for the same current | Same deck, page 7 |
| Flat pieces pressure-welded end to end into a helix | [US 12,068,653 B2](https://patents.google.com/patent/US12068653B2/en) |
| Round wires touch at points; heat leaves through the core | [JMAG interview with Aster](https://www.jmag-international.com/case/aster/) |

All performance figures are Aster's own.

Our choices, not published by Aster: the motor's internal layout, 12 teeth and 14 poles, 12 turns, the U-shaped split of each turn, and the number of heat dots. The drawn slot fills are 50% and 85%.
