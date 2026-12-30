"""Colours, fonts, cue times and drawing helpers shared by compose.py and catch.py."""

import functools

import skia

W, H, FPS = 1920, 1080, 24
WHITE, GREY, CYAN, BLACK, LINE = 0xFFF9F9F9, 0xFF9BA4A6, 0xFFC3FFFD, 0xF20A0A0A, 0xFF383838
COPPER, ALUMINIUM = 0xFFE8925F, 0xFFDDE1E4
FONTS = {
    "sans": "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf",
    "text": "/usr/share/fonts/opentype/inter/Inter-Regular.otf",
    "mono": "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf",
}
HOT = 0xFFFF8A4C
CUES = {}


def ease(t, a, b):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * (3 - 2 * t)


@functools.lru_cache(None)
def font(kind, size):
    return skia.Font(skia.Typeface.MakeFromFile(FONTS[kind]), size)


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


def text(c, s, x, y, kind, size, color, alpha=1.0, align=0.0):
    f = font(kind, size)
    c.drawString(s, x - f.measureText(s) * align, y, f, paint(color, alpha))


def label(c, spot, offset, title, note, alpha, hot=False):
    """A boxed label joined to a tracked point by a thin leader."""
    if alpha <= 0:
        return
    x, y = spot[0] * W, spot[1] * H
    bx, by = x + offset[0], y + offset[1]
    wide = max(font("sans", 30).measureText(title), font("text", 23).measureText(note)) + 40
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
    text(c, title, left + 20, top + 39, "sans", 30, CYAN if hot else WHITE, alpha)
    text(c, note, left + 20, top + 73, "text", 23, GREY, alpha)


def panel(c, x, y, w, h, alpha):
    box = skia.Rect.MakeXYWH(x, y, w, h)
    c.drawRect(box, paint(BLACK, alpha))
    c.drawRect(box, paint(LINE, alpha, 1.5))


