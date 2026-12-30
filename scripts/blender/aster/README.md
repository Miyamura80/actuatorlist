# Aster coil explainer

A five minute exploded-view film of how Aster's stacked-plate motor coil works, from drone to motor to coil, and where it falls short. Built in Blender.

```
narration.json -> narrate.py -> voice.wav + cues.json --+
                                                        +-> compose.py -> film.mp4 + .srt
parts.py -> scene.py (Blender) -> frames + label points -+
```

- `parts.py`: meshes and materials. Plate sizes are solved so every turn has equal area.
- `scene.py`: one pose function per clip. `--blend FILE` writes a keyframed `.blend` instead of rendering.
- `tradeoffs.py`: the six drawback clips, mixed into the film class in `scene.py`.
- `compose.py`: cuts clips to the narration, then draws labels, gauges, heat dots and the two charts.

## Run

Needs Python 3.11 with `bpy`, and Python 3.12 with `kokoro-onnx`, `soundfile`, `skia-python` and `numpy`, plus `ffmpeg` and the Inter and JetBrains Mono fonts. The voice files are on the `kokoro-onnx` GitHub releases page.

```bash
for clip in drone hero explode wrap dive gaps swap make heat alu metals loss joints coating tooling layout warm; do python scene.py frames $clip; done
python narrate.py kokoro-v1.0.int8.onnx voices-v1.0.bin audio
python compose.py frames audio film.mp4
```

Rendering takes about two and a half hours on 4 CPU cores. Finished frames are skipped, so it can be stopped and resumed.

## Where each claim comes from

| Claim | Source |
|---|---|
| Fill about 50% for round wire, 90% for plates; IP67; no vents | [Aster technology page](https://www.ast-aster.biz/en/technology) |
| Wide thin plates to narrow thick plates; coating after forming | [NEDO results deck, Feb 2023](https://www.nedo.go.jp/content/100957625.pdf), pages 6 and 10 |
| Aluminium: 1.6x resistivity, 0.47x weight for the same current | Same deck, page 7 |
| Flat pieces pressure-welded end to end into a helix | [US 12,068,653 B2](https://patents.google.com/patent/US12068653B2/en) |
| Round wires touch at points; heat leaves through the core | [JMAG interview with Aster](https://www.jmag-international.com/case/aster/) |
| About 100 A for 15 minutes to reach 300 C, with a coil made with Aster | [IHI Engineering Review 52-1 (2019)](https://www.ihi.co.jp/en/technology/techinfo/contents_no/__icsFiles/afieldfile/2023/06/17/b59874b4b157d4cae640b2e4f8abe2ff.pdf), Fig. 3, read off the chart |
| Eddy current loss dominates in coils with a large cross-section | [JMAG interview with Aster](https://www.jmag-international.com/case/aster/) |
| Ordinary winding coatings stop at 180 C | [IHI Engineering Review 58-2 (2025)](https://www.ihi.co.jp/en/technology/techinfo/contents_no/__icsFiles/afieldfile/2025/10/23/Vol58No2_07.pdf) |
| Aluminium at 0.3x the density of copper | NEDO deck, page 7 |
| Aluminium at 0.23x the price of copper per kg | World Bank, August 2026, from `src/supply-chain/bom/commodities.ts` |

The fill and motor figures are Aster's own. The temperature test is IHI's.

## Our own estimates

- **Round-wire heating curve (about 80 s to 180 C).** A first-order fit to IHI's curve (rise 318 C, time constant 465 s, 2.3 C rms error). Going from 90% to 50% metal in the same slot at the same current gives 1.8x the heat in 1/1.8 of the metal, with cooling unchanged. Real round wire also passes heat less well, which this leaves out.
- **Aluminium carries about 0.8x the current for equal heat.** This is the square root of 1/1.6.

- **Extra loss at high speed, plate by plate.** Dowell's one-dimensional layer formula on the plates as drawn, scaled to a stator 110 mm across, in aluminium at about 120 C and 1 kHz. The film shows only which plates suffer most. The size of the effect depends on dimensions Aster doesn't publish, so no number is shown.

Our choices, not published by Aster: the motor's internal layout, 12 teeth and 14 poles, 12 turns, the U-shaped split of each turn, and the number of heat dots. The drone is also our own design. The drawn slot fills are 50% and 91%. Cyan marks Aster's coating; the real coating is another colour.

## The drawbacks section

Apart from the JMAG remark on eddy current loss, the six drawbacks and the "where it fits" card are our own engineering judgement. Aster hasn't published them and we found no independent tests. Every shot in that section says so on screen. The 24 joints are counted from our drawing, and the coating is drawn far thicker than life.
