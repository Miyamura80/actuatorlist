# How an actuator is made, the film

A narrated film of every step on `actuatorlist.com/manufacturing`: 51 steps, plus five motor steps and
the final assembly. It uses the method of the ASTER film in `../aster/`, which is left untouched.

```text
script.txt ----> narrate.py ----> voice.wav + cues.json ----+
  words and cues   Kokoro voice     sentence times          |
                                                            v
scenes_*.py ---> render.py ----> PNG frames + label ----> compose.py ----> MP4 + SRT
  meshes.py        Cycles          points per frame         ^  labels, cards, charts
  studio.py                                                 |
  robots.py                                                 |
steps.ts ------> steps.json --------------------------------+
  site registry    key numbers and their sources
```

All text is drawn in `compose.py` and `charts.py`, so a wording change needs no new render.
Shots that are slowed to fit the voice get their in-between pictures from `flow.py`, which moves parts along instead of fading two frames over each other.

## Run it

```bash
python3.11 -m venv bl && bl/bin/pip install bpy==5.0.1
python3 -m venv av && av/bin/pip install kokoro-onnx soundfile skia-python numpy pillow opencv-python-headless
# kokoro-v1.0.int8.onnx and voices-v1.0.bin come from the kokoro-onnx releases page
bun steps.ts                                                       # refresh steps.json from the site data
av/bin/python narrate.py kokoro-v1.0.int8.onnx voices-v1.0.bin audio
bl/bin/python render.py frames all --every 2                       # first pass, resumable
av/bin/python tween.py frames                                      # fills the gaps by optical flow
bl/bin/python render.py frames all                                 # optional: render the gaps instead
av/bin/python compose.py frames audio stills --sheet all           # check labels
av/bin/python compose.py frames audio film.mp4
bl/bin/python render.py frames explode --blend exploded-view.blend # keyframed, editable
```

Preview a clip with `render.py pv CLIP --frames 0,50,-1 --scale 40`, then `sheet.py pv sheet.jpg CLIP`.
The render has about 8,000 frames at 1600x900 and takes many hours on four CPU cores.

## What is illustrative

- The joint's inside is our own typical layout. Sizes follow the site's strain-wave cobot joint case
  (`src/supply-chain/bom/cases/harmonic-frameless.ts`). It is not a Unitree or I2RT part, and the
  makers do not publish theirs. The drives inside the two robots are our stand-ins.
- Factory machines are simplified and not to scale with each other. Speeds are shortened.
- Coating layers, sorter size steps and the encoder line count are exaggerated so they can be seen. The
  narration says so.
- The bearing noise test shows a plain roller bearing, so that the inside is visible.

Counts that do match the numbers spoken: 100 and 102 gear teeth, 18/18/54 planetary teeth (4 to 1),
62 mixer-settlers, 39 and 37 for dysprosium and terbium, 10 rollers in the nut (the source says 7 to 14),
and the magnet block shrinking 11% each way (70% to 100% density: 0.7^(1/3) = 0.89).

## Our own figures and views

- 50 to 1 is arithmetic on the drawn gear: 100 / (102 - 100).
- Magnet strength at 100 and 150 degrees C is a straight line from the maker's coefficient.
- "25 to 45% lost" in cutting is 100% minus the sourced material yield of 55 to 75%.
- "22 to 35% of the current wasted" is 100% minus the sourced current efficiency of 65 to 78%.
- The trade-off cards, the good fit card, the assembly order and the general explanations of why a step
  is done are our engineering view. The film labels the cards that way.

## Sources outside the manufacturing page

| Claim | Source | Checked |
| --- | --- | --- |
| Laminations 0.2 to 0.65 mm | Materials (MDPI) 2020 review, PMC7602500 | page read |
| Slot fill of a full-round stator limited to about 65% | US 8,704,422 B2, Nidec Motor | page read |
| Resin cured at 220 C for 2 h | US 10,370,569 B2, General Electric, example 5 | page summary only |
| Die casting melt at 660 to 680 C (ADC12) | Applied Sciences 12(9), 4757, 2022 | abstract read |
| N42SH loses 0.12% of strength per degree C, rated to 150 C | Arnold Magnetic Technologies catalogue 151021 | search extract only, page unreachable. Two resellers list 0.11% |
| Dysprosium 4.2% to about 2% with diffusion | Arnold Magnetic Technologies, 2015, via the site | site registry |
| Rated life 7,000 h (CSF) and 10,000 h (CSG) | TQG, `tqg-csg-csf-life` in `src/trends/sources.ts` | site registry |
| Gear is 36% of a rotary actuator's cost | HONPINE, `honpine-actuator-cost-2025` in `src/supply-chain/bom/sources.ts` | site registry |

These site sources could not be opened from here, so their figures rest on the site's own record:
`uspto-us11270840-magnet`, `uspto-us11569012-hd`, `cnipa-cn1702785a-pressing`, `radialmagnet-n35sh-block`.

## China's share of each stage

| Stage | Value | Source |
| --- | --- | --- |
| ree-mining | 270000 CN | estimated: USGS, 2025 |
| ree-separation | 0.91 CN | estimated: IEA, 2024 |
| hree-separation | 0.95 CN | estimated: NUS East Asian Institute, 2025 |
| metal-alloy | 0.9 CN | estimated: Reuters via Investing.com, 2023 |
| ndfeb-magnets | 0.94 CN | estimated: IEA, 2024 |

## Sources for the 51 steps

Generated from `steps.json`.

| Step | Key numbers | Sources |
| --- | --- | --- |
| Open-pit mining | Ore grade 7.06 % REO (reported, 2020); World output 390,000 t (estimated, 2025) | Wikipedia: `https://en.wikipedia.org/wiki/Mountain_Pass_Rare_Earth_Mine`, USGS: `https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-rare-earths.pdf` |
| Ionic clay leaching | Clay grade 0.05 to 0.3 wt% (reported, 2019) | University of Cape Town: `https://open.uct.ac.za/handle/11427/30161`, Nature Communications: `https://nora.nerc.ac.uk/id/eprint/529134/1/s41467-020-17801-5.pdf` |
| Flotation | Concentrate 60 % REO (reported, 2017); Recovery 65 to 70% (reported, 2017) | 911 Metallurgist: `https://www.911metallurgist.com/blog/flotation-rare-earths-bastnasite-ore/` |
| Acid cracking | Acid-roasted 90% (reported, 2024) | MDPI Minerals: `https://www.mdpi.com/2075-163X/14/2/185` |
| Solvent extraction | Pr/Nd stages 62 stages (modeled, 2026); Pr/Nd factor 1.7 (reported, 2026) | International Islamic University Malaysia: `https://irep.iium.edu.my/129144/` |
| Heavy REE separation | Tb circuit 37 stages (reported, 2014); Dy circuit 39 stages (reported, 2014) | OneMine: `https://onemine.org/documents/study-of-separation-of-terbium-and-dysprosium-from-other-ree-by-solvent-extraction` |
| Precipitate and calcine | Calcining 900 °C (reported, 2020); Kiln time 2 h (reported, 2020) | USPTO: `https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10865463` |
| Molten-salt electrolysis | Bath 1,050 °C (reported, 2025); Energy 8 kWh/kg (estimated, 2025); Current eff. 65 to 78% (reported, 2015) | Case Western Reserve University: `https://engineering.case.edu/sites/default/files/2025-10_Holcombe_MSE%20for%20REE.pdf`, RWTH Aachen IME: `https://test.greenmetallurgy.rwth-aachen.de/wp-content/uploads/2025/08/emc_2015_vogel_id_2892.pdf` |
| Dy/Tb metal reduction | Reduction 1,450 to 1,460 °C (reported, 2024); Yield 85.7% (reported, 2024) | Vietnam Journal of Science, Technology and Engineering: `https://vietnamscience.vjst.vn/index.php/vjste/article/view/1220` |
| Strip casting | Cooling rate 10,000 K/s (estimated, 2015); Flake 0.3 mm (reported, 2022) | University of Birmingham: `https://etheses.bham.ac.uk/6791`, USPTO: `https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11270840` |
| Hydrogen decrepitation | H2 pressure 0.1 to 0.25 MPa (reported, 2023); Degassing 300 to 400 °C (reported, 2023) | USPTO: `https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11569012` |
| Jet milling | Particle size 2 to 5 µm (reported, 2026) | Advanced Magnets: `https://www.advancedmagnets.com/?p=47` |
| Pressing in field | Green density 50 to 70% (reported, 2005) | PatSnap (CNIPA patent CN1702785A): `https://eureka.patsnap.com/patent-CN1702785A`, Advanced Magnets: `https://www.advancedmagnets.com/?p=47` |
| Sintering and annealing | Sintering 1,000 to 1,100 °C (reported, 2026); Anneal 400 to 600 °C (reported, 2026) | Advanced Magnets: `https://www.advancedmagnets.com/?p=47` |
| Grain boundary diffusion | Diffusion 900 °C (reported, 2016); Coercivity gain 350 kA/m (reported, 2016) | TU Darmstadt: `https://tuprints.ulb.tu-darmstadt.de/5872` |
| Machining and slicing | Material yield 55 to 75% (reported, 2022) | USPTO: `https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11373802`, Radial Magnets: `https://radialmagnet.com/magnet-machining-and-finishing/` |
| Surface coating | Ni-Cu-Ni 10 to 20 µm (reported, 2026) | Radial Magnets: `https://radialmagnet.com/our-magnets/neodymium-magnet-block-n35sh-1-x-1-x-1` |
| Magnetising | Field 1,600 to 4,000 kA/m (reported, 2008); Pulse voltage 450 to 3,000 V (reported, 2016) | USPTO: `https://patents.google.com/patent/US7324320`, MDPI Sensors: `https://www.mdpi.com/1424-8220/16/4/569` |
| Inspection | none shown | MDPI Sensors: `https://www.mdpi.com/1424-8220/16/4/569` |
| Scrap recycling | Plant scrap 20 to 30% (reported, 2015); Recycled 1% (estimated, 2015) | Critical Materials Institute (Idaho National Laboratory): `https://am.inl.gov/SiteAssets/Research%20Posters/CMI%20Recycling%20of%20NdFeB%20Magnets%20final%20(1).pdf` |
| Flexspline forging | none shown | CNIPA (via Google Patents): `https://patents.google.com/patent/CN118143592A/en` |
| Thin-wall turning | Max wall 1 mm (reported, 2026); Wall share 0.6% (reported, 1990) | EMAG: `https://www.emag.com/industries-solutions/workpieces/flexspline/`, USPTO: `https://patents.google.com/patent/US4934212` |
| Hardening and tempering | Hardness 38 to 42 HRC (reported, 2026) | EMAG: `https://www.emag.com/industries-solutions/workpieces/flexspline/` |
| Tooth hobbing | Module 0.15 to 1.5 mm (reported, 2026); Teeth 100 to 400 (reported, 2026) | EMAG: `https://www.emag.com/industries-solutions/workpieces/flexspline/` |
| Shot peening | Residual stress 470 MPa (estimated, 2022); Roughness Sa 0.5 µm (reported, 2022) | Surface and Coatings Technology: `https://search.napstic.cn/literature/periodical/1cd46be1e652131a7b8d0181f30b4a57`, CNIPA (via Google Patents): `https://patents.google.com/patent/CN118143592A/en` |
| Circular spline teeth | Extra teeth 2 teeth (reported, 2026) | Harmonic Drive LLC: `https://www.harmonicdrive.net/_hd/content/documents/csf-csg.pdf`, USPTO: `https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6227775` |
| Wave generator grinding | Tolerance 3 µm (reported, 2026); Time saved 30 to 40% (reported, 2026) | EMAG: `https://www.emag.com/industries-solutions/workpieces/wave-generator/` |
| Matched set assembly | Ratio to 1 50 to 160 (reported, 2026) | Harmonic Drive LLC: `https://www.harmonicdrive.net/products/servo-mount-gearheads/harmonic-drive/csg-gh`, Harmonic Drive LLC: `https://www.harmonicdrive.net/_hd/content/documents/csf-csg.pdf` |
| Stiffness and backlash test | Accuracy 1 arc-min (reported, 2026); Repeatability 4 to 10 arc-sec (reported, 2026); Lost motion 1 arc-min (reported, 1993) | Harmonic Drive LLC: `https://www.harmonicdrive.net/products/servo-mount-gearheads/harmonic-drive/csg-gh`, SAC (via Chinese Standard): `https://www.chinesestandard.net/Related.aspx/GBT14118-1993` |
| Blank turning | Screw diameter 3.5 to 210 mm (reported, 2026); Lead 1 to 50 mm (reported, 2026) | Med-Tech News: `https://med-technews.com/swiss-roll-rollvis-satellite-roller-screws-on-display-at-med`, Nook Industries: `https://www.nookindustries.com/ProductDetail/ProductConfig/?id=105732` |
| Induction hardening | Surface 56 HRC (reported, 2026) | Nook Industries: `https://www.nookindustries.com/ProductDetail/ProductConfig/?id=105732` |
| Screw thread grinding | Max pitch error 2 µm (reported, 2026) | EMAG: `https://www.emag.com/industries-solutions/workpieces/robotics/nuts-for-planetary-roller-screws/` |
| Roller thread grinding | Rollers 7 to 14 per nut (reported, 2026) | doc.surf (Wikipedia mirror): `https://www.doc.surf/wiki/roller-screw`, USPTO: `https://patents.google.com/patent/US10267394` |
| Nut thread grinding | Thread tolerance 3 µm (reported, 2026) | EMAG: `https://www.emag.com/industries-solutions/workpieces/robotics/nuts-for-planetary-roller-screws/`, China Daily (Ningbo): `https://ningbo.chinadaily.com.cn/2026-01/27/c_1157428.htm` |
| Assembly and preload | China price 499 CNY (reported, 2026); Swiss price 1,350 to 2,700 USD (estimated, 2026) | USPTO: `https://patents.google.com/patent/US10267394`, Humanoid.guide: `https://humanoid.guide/humanoid-actuator-supplier-landscape/`, China Daily (Ningbo): `https://ningbo.chinadaily.com.cn/2026-01/27/c_1157428.htm` |
| Lead accuracy test | G1 grade 6 µm/300 mm (reported, 2024); G5 grade 23 µm/300 mm (reported, 2024); Laser residual 0.48 µm (reported, 2010) | KIM Co., Ltd.: `https://www.targikielce.pl/storage/file/core_files/2025/7/28/78a0aad485dac78ff8a4cc5656bff7dc/2024-Roller-Screw-KIM-Co-Ltd.pdf`, Chinese Optics: `https://chineseoptics.net.cn/en/article/id/8486` |
| Clean bearing steel | Oxygen 5.8 ppm (reported, 1985); Life gain 2 to 3 x (reported, 1985) | Tetsu-to-Hagane (ISIJ): `https://www.jstage.jst.go.jp/article/tetsutohagane1955/71/14/71_14_1631/_article`, NSK Europe: `https://nsk.com/content/dam/nsk/eu/en_gb/documents/P_TI-0004_EN.pdf` |
| Ring forging and rolling | Waste, turned 35% (reported, 2011); Waste, forged 7% (reported, 2011) | National Central University (Taiwan): `https://ir.lib.ncu.edu.tw/handle/987654321/66930` |
| Through hardening | Raceway 58 to 65 HRC (reported, 2017) | USPTO: `https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9540705` |
| Raceway grinding | Ground finish 0.3 µm Ra (reported, 2023) | Cranfield University: `https://dspace.lib.cranfield.ac.uk/handle/1826/19427` |
| Raceway superfinishing | Finish 0.03 µm Ra (reported, 2014); P4 limit 63 nm (reported, 2017); Cycle 6 s (reported, 2023) | USPTO: `https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8757886`, Machinery & Electronics (via NAPSTIC): `https://opaj.napstic.cn/periodicalArticle/0120170400593583`, Cranfield University: `https://dspace.lib.cranfield.ac.uk/handle/1826/19427` |
| Ball and roller sorting | G3 variation 0.08 µm (reported, 2026) | Kugel Pompel: `https://www.kugelpompel.at/img/cms/Downloads/Datenbl%C3%A4tter%20Normen/Data%20sheet%20Dimensional%20shape%20accuracy%20and%20roughness%20DIN%205401%20V1-03.pdf` |
| Cage fit and preload | Runout P5 4 µm (reported, 2026); Runout P2 2.5 µm (reported, 2026) | THK (distributor copy): `https://cdn.shopify.com/s/files/1/1148/4670/files/Cross_Roller_Ring_-_Catalog.pdf` |
| Noise and vibration test | Test speed 1,800 rpm (reported, 2026); Bands 50 to 10,000 Hz (reported, 2026) | Sugawara Laboratories: `https://www.sugawara-labs.co.jp/sites/default/files/pdf/bearing_inspection_system_en.pdf` |
| Scale substrate | none shown | HEIDENHAIN: `https://www.heidenhain.com/fileadmin/pdf/en/01_Products/Prospekte/PR_General_Catalog_ID350457_en.pdf`, Renishaw: `https://www.renishaw.com/en/resolute-rotary-angle-absolute-encoder-options--10939` |
| Grating lithography | Grating period 10 µm (reported, 2026); Resolution 500 to 600 lp/mm (reported, 2026) | HEIDENHAIN: `https://www.heidenhain.com/fileadmin/pdf/en/01_Products/Prospekte/PR_General_Catalog_ID350457_en.pdf`, Max Levy Autograph: `https://static.elitesecurity.org/uploads/3/2/3220517/maxlevy.pdf` |
| Magnetic pole writing | Pole length 2 mm (reported, 2026); Ring error 0.16° (reported, 2026) | RLS: `https://www.rls.si/media/wysiwyg/RLS/FAQ/Accuracy_Magnetic_rings.pdf`, RLS: `https://www.rls.si/eng/aksim-2` |
| Read head optics | Scale pitch 30 µm (reported, 2026); Max jitter 10 nm RMS (reported, 2026) | Renishaw: `https://www.renishaw.com/en/resolute-rotary-angle-absolute-encoder-options--10939`, Renishaw: `https://www.renishaw.com/resourcecentre/en/download/data-sheet-resolute-absolute-optical-encoder-system--146358` |
| Interpolation ASIC | Resolution 16 bit (reported, 2026); Input 125 kHz (reported, 2026) | iC-Haus (via dtsheet): `https://dtsheet.com/model/2006800` |
| Calibration | Installed 1.9 arc-sec (reported, 2026); Self-calibrated 0.04 arc-sec (reported, 2008) | Renishaw: `https://www.renishaw.com/en/resolute-rotary-angle-absolute-encoder-options--10939`, University of British Columbia: `https://circle.ubc.ca/handle/2429/7573` |
| Sealing | IP rating 64 (reported, 2026); Max temp 80 °C (reported, 2026) | Renishaw: `https://www.renishaw.com/resourcecentre/en/download/data-sheet-resolute-absolute-optical-encoder-system--146358` |

## Credits

The humanoid is the Unitree G1 (BSD 3-Clause) and the arm is the I2RT YAM (MIT). Both come from MuJoCo
Menagerie, simplified for this site. See `frontend/public/robot-models/NOTICE.txt`. The makers have not
endorsed the film. The voice is Kokoro, `am_michael`, speed 1.05.
