"""Colours, fonts, cue times and drawing helpers shared by compose.py and catch.py."""

import functools
import os

import skia

W, H, FPS = 1920, 1080, 24
WHITE, GREY, CYAN, BLACK, LINE = 0xFFF9F9F9, 0xFF9BA4A6, 0xFFC3FFFD, 0xF20A0A0A, 0xFF383838
COPPER, ALUMINIUM = 0xFFE8925F, 0xFFDDE1E4
# Archivo Medium everywhere: static TTF from Google Fonts.
FONT = os.environ.get("ARCHIVO", "/usr/share/fonts/truetype/archivo/Archivo-Medium.ttf")
HOT = 0xFFFF8A4C
CUES = {}


def ease(t, a, b):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * (3 - 2 * t)


@functools.lru_cache(None)
def font(size):
    return skia.Font(skia.Typeface.MakeFromFile(FONT), size)


def cue(beat, line, end=False):
    return CUES[beat]["lines"][line][1 if end else 0]


def run(t, start, first, last):
    """Frame index for a clip that starts playing at `start` seconds."""
    step = 1 if last >= first else -1
    return first + step * min(abs(last - first), max(0, int((t - start) * FPS)))


def fade(color, alpha):
    return (int((color >> 24) * alpha) << 24) | (color & 0xFFFFFF)


def paint(color, alpha=1.0, stroke=0.0):
    p = skia.Paint(AntiAlias=True, Color=fade(color, alpha))
    if stroke:
        p.setStyle(skia.Paint.kStroke_Style)
        p.setStrokeWidth(stroke)
    return p


def text(c, s, x, y, size, color, alpha=1.0, align=0.0):
    f = font(size)
    c.drawString(s, x - f.measureText(s) * align, y, f, paint(color, alpha))


def label(c, spot, offset, title, note, alpha, hot=False):
    """A boxed label joined to a tracked point by a thin leader."""
    if alpha <= 0:
        return
    x, y = spot[0] * W, spot[1] * H
    bx, by = x + offset[0], y + offset[1]
    wide = max(font(30).measureText(title), font(23).measureText(note)) + 40
    tall = 92 if note else 58
    left = bx - wide / 2
    top = by - tall if offset[1] < 0 else by
    # Keep the box on screen while its part is still moving.
    shift = max(40 - left, 0) + min(W - 40 - wide - left, 0)
    drop = max(30 - top, 0) + min(H - 30 - tall - top, 0)
    left, top, bx, by = left + shift, top + drop, bx + shift, by + drop
    edge = CYAN if hot else LINE
    c.drawLine(x, y, bx, by, paint(CYAN if hot else GREY, alpha, 2))
    c.drawCircle(x, y, 5, paint(CYAN if hot else WHITE, alpha))
    box = skia.Rect.MakeXYWH(left, top, wide, tall)
    c.drawRect(box, paint(BLACK, alpha))
    c.drawRect(box, paint(edge, alpha, 1.5))
    text(c, title, left + 20, top + 39, 30, CYAN if hot else WHITE, alpha)
    text(c, note, left + 20, top + 73, 23, GREY, alpha)


def panel(c, x, y, w, h, alpha):
    box = skia.Rect.MakeXYWH(x, y, w, h)
    c.drawRect(box, paint(BLACK, alpha))
    c.drawRect(box, paint(LINE, alpha, 1.5))




# ----------------------------------------------------- photos and screenshots

MEDIA = {}  # "dir" is set by compose.py


@functools.lru_cache(40)
def photo(name):
    return skia.Image.open(str(MEDIA["dir"] / name))


def footage(name, t):
    """Frame of a clip cut by media.py, held on its last frame."""
    count = MEDIA.setdefault(name, len(list((MEDIA["dir"] / name).iterdir())))
    return photo(f"{name}/{min(count - 1, max(0, int(t * FPS))):04d}.jpg")


def picture_box(c, image, x, y, w, h, alpha=1.0, zoom=1.0):
    """Draw an image to fill a box, cropped to its shape."""
    if alpha <= 0:
        return
    k = max(w / image.width(), h / image.height()) * zoom
    wide, tall = w / k, h / k
    crop = skia.Rect.MakeXYWH((image.width() - wide) / 2, (image.height() - tall) / 2, wide, tall)
    sampling = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)
    c.drawImageRect(image, crop, skia.Rect.MakeXYWH(x, y, w, h), sampling, skia.Paint(Alphaf=alpha))


def inset(c, image, x, y, w, title, alpha):
    """A framed screenshot or photo with its source underneath."""
    h = w * image.height() / image.width()
    panel(c, x - 14, y - 14, w + 28, h + 72, alpha)
    picture_box(c, image, x, y, w, h, alpha)
    c.drawRect(skia.Rect.MakeXYWH(x, y, w, h), paint(LINE, alpha, 2))
    text(c, title, x, y + h + 34, 22, GREY, alpha)


def logo(c, x, y, wide, alpha, align=0.0):
    image = photo("logo.png")
    picture_box(c, image, x - wide * align, y, wide, wide * image.height() / image.width(), alpha)


def shade(c, top, bottom, alpha):
    """Darken a band of the picture so text on it stays readable."""
    p = skia.Paint(Shader=skia.GradientShader.MakeLinear([(0, top), (0, bottom)], [0x00000000, 0xE6000000]), Alphaf=alpha)
    c.drawRect(skia.Rect.MakeLTRB(0, min(top, bottom), W, max(top, bottom)), p)
