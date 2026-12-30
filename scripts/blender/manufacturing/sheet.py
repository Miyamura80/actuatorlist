"""Contact sheet of preview frames, for checking clips before a full render.

python sheet.py FRAMES_DIR OUT.jpg CLIP [CLIP ...]
"""

import pathlib
import sys

from PIL import Image, ImageDraw

root, out, names = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3:]
rows = [sorted((root / n).glob("[0-9]*.png")) for n in names]
w, h = 640, 360
sheet = Image.new("RGB", (w * max(map(len, rows)), h * len(rows)))
for r, (name, files) in enumerate(zip(names, rows)):
    for c, f in enumerate(files):
        sheet.paste(Image.open(f).convert("RGB").resize((w, h)), (c * w, r * h))
        ImageDraw.Draw(sheet).text((c * w + 8, r * h + 6), f"{name} {f.stem}", fill="yellow")
sheet.save(out, quality=88)
