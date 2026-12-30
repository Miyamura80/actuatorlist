# Beyond the magnet: the alternatives film

A half hour narrated, exploded-view film about the actuators on [actuatorlist.com/alts](https://actuatorlist.com/alts) that are in production or in a pilot: how each works, what it costs in heat and weight, and what would limit supply if robot demand grew. Built in Blender, on the pipeline of the Aster coil film.

```
story.py -> narrate.py -> voice.wav + cues.json ---------+
                                                         +-> compose.py + charts.py -> film.mp4 + .srt
kit.py -> machines.py, devices.py, robots.py             |
             +-> scene.py (Blender) -> frames + points --+
```

- `story.py`: the whole film as data. Every spoken line, the clip behind it, and the word that brings in each label.
- `kit.py`: mesh and material helpers. `machines.py`: the radial motors. `devices.py`: everything else. `robots.py`: the humanoid, the arm and the crowd, from the site's own robot models.
- `scene.py`: 45 clips, each a pure function of time. `--blend FILE` writes a keyframed `.blend` instead of rendering.
- `thermal.py`: the heat model behind the temperature and power charts.
- `ink.py`, `charts.py`, `compose.py`: all text and charts. Changing a word needs no new render.

## Run

Needs Python 3.11 with `bpy` 5.0, and Python 3.12 with `kokoro-onnx`, `soundfile`, `skia-python` and `numpy`, plus `ffmpeg` and the Inter and JetBrains Mono fonts. The voice files are on the `kokoro-onnx` GitHub releases page.

```bash
python scene.py frames induction_explode        # once per clip in CLIPS
python narrate.py kokoro-v1.0.int8.onnx voices-v1.0.bin audio
python compose.py frames audio film.mp4
python scene.py . joint_explode --blend joint.blend
```

Rendering takes about six hours on 4 CPU cores. A few frames of moving polished steel (`robot` 118 to 150, `sma_explode` 4 to 44) need `--samples 48` to stay free of speckles. Finished frames are skipped, so it can be stopped and resumed. `compose.py --beat NAME` writes a still of any shot.

## Is the list on /alts complete?

Checked in December 2026. About ten designs were missing.

| Missing | Stage | In the film |
|---|---|---|
| Electrostatic motor (C-Motive) | pilot | yes |
| Ultrasonic motor (Shinsei, PI, Canon) | production | yes |
| Traction drive (IMSystems) | development kit | yes |
| Magnetic fluid clutch (Exonetik) | on sale | yes |
| Axial flux with rare earths (YASA) | production | as a comparison |
| High-fill coils (Aster) | production | has its own film |
| Transverse flux motor (ETM, Graco) | licensing for robots, search only | no |
| Electroadhesive clutch (ESTAT) | pilot, search only | no |
| Belt-type hydraulic cylinder (RISE) | pilot, search only | no |
| Hydraulic hand valves (Sanctuary) | in its own robots | no |

It would also help to add the ordinary planetary and strain wave gears as a baseline, and to group the "better magnet" routes (rare earth magnets without dysprosium, samarium iron nitride, manganese bismuth).

Entries on /alts that look out of date, from search extracts, so check each before editing:

- Tesla: a drive unit without rare earths is reported to be in production since September 2026. The magnet material isn't public.
- Turntide: sold its automation business in 2024, and now works on axial flux.
- Niron: the first phase at Sartell is planned for 2027 and the full plant for 2028, with a second plant in Alabama planned for 2029.
- Conifer: now lists a motor for robot joints, the CTM-85.
- Magnomatics: opened a production site, and tested a 6,400 Nm motor with Mitsubishi Heavy Industries.
- FluxWorks: raised a $5M seed round. Clone Robotics: nothing shipped that we could confirm.

Left out on purpose: linear direct drive, liquid crystal elastomers, nanotube yarn, electropermanent, memory, superconducting, Vernier and flux-switching motors. None has a robot actuator on sale or in a pilot that we could find.

## Where each claim comes from

"Read" means the page was opened and the figure seen on it. "Search only" means the page refused automated access and the figure was seen in a search extract, so check it before quoting it.

| Claim | Source | Checked |
|---|---|---|
| Time to limit at 10, 12 and 13 Nm: 250, 71, 42 s | RobStride RS02 manual, in `data/benchmarks/` | read |
| Prius motor, 60 kW, 150 C in 18 s | [Oak Ridge National Laboratory](https://info.ornl.gov/sites/publications/files/pub26762.pdf) | read |
| Car motors, 1.1 to 3.0 kW/kg | [Oak Ridge National Laboratory, Table I](https://www.osti.gov/servlets/purl/1559596) | read |
| Wound rotor, 207 Nm simulated, 86.7% efficient | [MDPI Electronics, 2022](https://www.mdpi.com/2079-9292/11/24/4116) | read |
| Four 37 kW motors, 92 to 95% efficient (simulated) | [MDPI Applied Sciences, 2023](https://www.mdpi.com/2076-3417/13/14/8557) | read |
| Induction and synchronous reluctance torque at equal heat | [KTH thesis, 2011](https://www.diva-portal.org/smash/get/diva2:417890/FULLTEXT01.pdf) | search only |
| Switched reluctance: parity in one prototype, less in most | [Chiba and others](https://ieeexplore.ieee.org/document/6884841/), [Oak Ridge](https://impact.ornl.gov/en/publications/criteria-for-design-of-high-performance-switched-reluctance-motor/) | search only |
| Ferrite: half the torque as a swap, 65 to 85% redesigned | [SimuTech](https://simutechgroup.com/resources/blog/rare-earth-free-electric-motors/), [IET, 2017](https://ietresearch.onlinelibrary.wiley.com/doi/10.1049/iet-est.2016.0068) | search only |
| Up to 30 C cooler windings | [ABB, via Drives and Controls](https://drivesncontrols.com/synchronous-reluctance-motors-offer-a-choice-of-high-outputs-or-ie4-efficiency/) | search only |
| BMW and Renault sell wound rotor cars | `src/supply-chain/alts/sources.ts` | in the repo |
| Magnets: about 50, 10 and 5 MGOe | [MIT Technology Review, 2024](https://www.technologyreview.com/2024/01/31/1087413/magnets-climate-action/) | read |
| YASA: 59 kW/kg, 12.7 kg, about half when continuous | [YASA](https://yasa.com/news/yasa-smashes-own-unofficial-power-density-world-record-pushing-state-of-the-art-electric-motor-to-staggering-new-59kw-kg-benchmark/) | read |
| Conifer CTM-85: 12 Nm peak, 334 g, production in Q1 2027 | [Conifer](https://conifer.io/order), design targets | read |
| Electrostatic: 85% up to 250 rpm | [C-Motive white paper](https://c-motive.com/wp-content/uploads/2025/11/Evaluation-of-Electrostatic-Motor-Efficiency.pdf) | read |
| Electrostatic: 60 Nm, 180 rpm, 43 or 48 kg with drive | [Product page](https://c-motive.com/products/) and [data sheet](https://c-motive.com/wp-content/uploads/2026/06/ZeroMagDataSheet.pdf), which disagree on mass | read |
| Electrostatic: 2,000 volts | [IEEE Spectrum](https://spectrum.ieee.org/electrostatic-motor) | read |
| Ultrasonic: 5 W rated, 10 W peak, 266 g, 70 C stator | [Shinsei](https://www.shinsei-motor.com/en/product/standard/index.html) | read |
| Ultrasonic: holds with no power | [PI](https://www.physikinstrumente.com/en/technology/piezoelectric-drives/piline-ultrasonic-motors/) | search only |
| Piezo ceramic is over 60% lead | [Review](https://pmc.ncbi.nlm.nih.gov/articles/PMC3264460/) | read |
| Cycloidal RV-25N: 245 Nm, 3.8 kg, five times rated torque in an emergency | [Nabtesco](https://www.nabtesco.de/en/product/rv-25n) | search only |
| Strain wave CSG-25: 82 Nm, 0.42 kg bare | Harmonic Drive, `CSG-25-80-2A-GR` product page | search only; the page returned 404 on 2026-12-30, so not confirmed |
| Magnetic gear motor: 6,400 Nm target, 150 kW | [Mitsubishi Heavy Industries](https://www.mhi.com/technology/review/pdf/e634/e634150.pdf) | read |
| Traction drive: 100 Nm, 0.55 kg core, 80% in an outside test | [IMSystems](https://imsystems.nl/products/) | read |
| Roller screw: up to 15 times a ball screw | Machine Design, in `src/supply-chain/alts/sources.ts` | in the repo |
| Optimus uses about 14 roller screws | [Press](https://www.paradigmshiftlab.com/2026/06/the-hidden-bottleneck-inside-every.html) | search only |
| Hydraulic joint: 170 Nm, 2.1 kg, no pump | [Moog and IIT](https://pmc.ncbi.nlm.nih.gov/articles/PMC7919780/) | read |
| Hydraulic cylinders about 2,000 W/kg, motors about 100 | [Review](https://www.mdpi.com/2076-0825/11/10/288), citing work from about 1990 | read |
| Air muscles 500 to 2,000 W/kg, muscle only | [Review](https://www.mdpi.com/2072-666X/13/6/827) | read |
| F-35 flight controls use sealed electro-hydraulic units | Parker, maker | search only |
| Memory wire: pull and cooling times | [Dynalloy data sheet](https://cdn.robotshop.com/media/d/dyn/rb-dyn-13/pdf/flexinol-technical-data.pdf) | read |
| Memory wire 1 to 10%, air 10 to 30%, hydraulics 40 to 70% efficient | [Review](https://www.mdpi.com/2076-0825/15/3/162) | read |
| Oil-filled muscle: 160 W/kg peak, over 50 average | [Review](https://www.mdpi.com/2313-7673/10/3/152) | read |
| Oil-filled muscle: 13.6 to 19.4% efficient; 3 to 8 kV | [Paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC6662077/), [Artimus](https://www.artimusrobotics.com/faq) | read |
| Exonetik: 30 Nm commercial unit | [Test paper](https://www.mdpi.com/2076-0825/15/3/158) | read |
| China: 94% of sintered magnets, 91% of refining, 60% of mining | IEA, 2026 | search only |
| Export licences since April 2025 | [US Geological Survey](https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-rare-earths.pdf) | read |
| Wider export rules paused to 10 January 2027 | Trade trackers; ministry text not opened | search only |
| 13,000 humanoids shipped in 2025 | Omdia, in `src/supply-chain/perspective.ts` | in the repo |
| 890,000 a year in 2030, 6.5 million in 2035 | Goldman Sachs, via press | search only |
| 1.2 million a year in 2030, 10 million in 2035 | Bank of America Institute | search only |
| About 4 kg of magnet in each robot | [Adamas Intelligence](https://www.adamasintel.com/humanoid-robotics-sector-accelerates-on-multiple-commercialization-fronts-in-march/), an expectation | read |
| Factory plans: 3.4 and 1 million screw sets a year | Chinese press, on Beite and Xinjian | search only |
| Niron: 1,500 t a year, first phase 2027 | Several outlets; `src/supply-chain/alts/sources.ts` | search only |

## Our own estimates

- **Torque for the same volume and copper heat.** Axial 1.15, wound rotor 0.85, synchronous reluctance 0.83, switched reluctance 0.80, induction 0.74, redesigned ferrite 0.72, swapped ferrite 0.50, against a rare earth motor at 1.00. Picked from the comparisons above, which mix motor sizes, peak and steady ratings, tests and simulations. Nothing here was measured at robot-joint size. We found no published motor test for iron nitride, so it has no bar.
- **Temperature over time.** A two-part heat model fitted to the RS02 table: `120 C x (torque / 8.9)^2 x [0.35 (1 - e^(-t/9)) + 0.65 (1 - e^(-t/216))]`. For the others, heat is divided by the square of the figure above. Extra rotor heat in induction and wound rotor motors is only counted through those figures. The model runs a little long at 12 Nm (79 s against the table's 71 s).
- **Power over time.** The same model, starting at twice the magnet motor's steady power and cut back to stay at 145 C. Speed and drive limits are left out.
- **Torque per kilogram.** The maker's torque divided by the maker's mass. Bare gear cores, full gearboxes and motors are marked as such, because they are not like for like.
- **Scaling.** 1.17 kg of magnet in each robot is our own joint-by-joint median; 4 kg is Adamas. World output of about 300,000 t a year is an industry figure, and other sources give 240,000 to 310,000. Fourteen roller screws in each robot is a top-end case.
- **"Good fit" and "weaker fit" cards, and the closing advice**, are our engineering judgement.

## What is illustrative

The inside of the joint, the number of teeth, bars, poles, plates and rollers, the plate spacing in the electrostatic motor, the memory wire camera, and the fluid clutch. The wave in the ultrasonic motor is drawn far larger than life. Cyan marks the technology being explained; real parts are other colours. The magnetic gear is drawn with 4 and 22 pole pairs and 26 steel pieces, which gives the 5.5 to 1 the film mentions, and the cycloidal gear with 10 lobes and 11 pins gives 10 to 1.

The motors behind the pumps, clutches, gears and screws may still use rare earth magnets. Changing the gear does not by itself remove them.
