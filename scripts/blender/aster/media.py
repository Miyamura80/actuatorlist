"""Fetch Aster's logo, photos and footage, and cut them for compose.py.

    python media.py FRAMES_DIR

The files stay out of the repository because they belong to Aster. Two more go in
FRAMES_DIR/media by hand: fill.png, a screenshot of the 50% / 90% panel on
/en/technology, and coil.png, the coil on the cover of the NEDO deck.
"""

import pathlib
import re
import shutil
import subprocess
import sys
import urllib.request

import skia

SITE = "https://www.ast-aster.biz"
PHOTOS = {"staff": "/images/people-all-staff.jpg"}
# name: (video, start and length in seconds)
CLIPS = {
    "floor": ("/videos/home/hero-top.mp4", 4.6, 2.15),
    "worker": ("/videos/home/hero-top.mp4", 6.85, 2.15),
    "robot": ("/videos/home/hero-top.mp4", 11.4, 2.15),
    "dust": ("/videos/verify/dust.mp4", 0, 7),
    "water": ("/videos/verify/water.mp4", 0, 7),
}


def fetch(path):
    ask = urllib.request.Request(SITE + path, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(ask, timeout=60) as reply:
        return reply.read()


def main():
    out = pathlib.Path(sys.argv[1]) / "media"
    out.mkdir(parents=True, exist_ok=True)
    page = fetch("/en").decode()
    logo = re.search(r'<svg class="logo-mark".*?</svg>', page, re.S).group()
    shapes = "".join(re.findall(r"<(?:path|rect|polygon)[^>]*/>", logo))
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 277.83 61.68" width="1667" height="370" fill="#fff">{shapes}</svg>'
    dom = skia.SVGDOM.MakeFromStream(skia.MemoryStream(svg.encode()))
    surface = skia.Surface(1667, 370)
    dom.render(surface.getCanvas())
    surface.makeImageSnapshot().save(str(out / "logo.png"))
    for name, path in PHOTOS.items():
        (out / f"{name}.jpg").write_bytes(fetch(path))
    for path in {c[0] for c in CLIPS.values()}:
        (out / pathlib.Path(path).name).write_bytes(fetch(path))
    for name, (path, start, length) in CLIPS.items():
        shutil.rmtree(out / name, ignore_errors=True)
        (out / name).mkdir()
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-t", str(length), "-i", out / pathlib.Path(path).name, "-vf", "fps=24", "-q:v", "2", "-start_number", "0", out / name / "%04d.jpg"],
            check=True,
        )


main()
