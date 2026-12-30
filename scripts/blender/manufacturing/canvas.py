"""Colours, fonts and drawing helpers for the overlays."""

import functools

import skia

W, H, FPS = 1920, 1080, 24
WHITE, GREY, CYAN, BLACK, LINE = 0xFFF9F9F9, 0xFF9BA4A6, 0xFFC3FFFD, 0xF20A0A0A, 0xFF383838
COPPER, ALUMINIUM, HOT = 0xFFE8925F, 0xFFDDE1E4, 0xFFFF8A4C
FONTS = {
    "sans": "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf",
    "text": "/usr/share/fonts/opentype/inter/Inter-Regular.otf",
    "mono": "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf",
}


def ease(t, a, b):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * (3 - 2 * t)


@functools.lru_cache(None)
def font(kind, size):
    return skia.Font(skia.Typeface.MakeFromFile(FONTS[kind]), size)


def width(s, kind, size):
    return font(kind, size).measureText(s)


def paint(color, alpha=1.0, stroke=0.0):
    p = skia.Paint(AntiAlias=True, Color=(int((color >> 24) * alpha) << 24) | (color & 0xFFFFFF))
    if stroke:
        p.setStyle(skia.Paint.kStroke_Style)
        p.setStrokeWidth(stroke)
    return p


def text(c, s, x, y, kind, size, color, alpha=1.0, align=0.0):
    if alpha > 0:
        f = font(kind, size)
        c.drawString(s, x - f.measureText(s) * align, y, f, paint(color, alpha))


def panel(c, x, y, w, h, alpha, edge=LINE):
    box = skia.Rect.MakeXYWH(x, y, w, h)
    c.drawRect(box, paint(BLACK, alpha))
    c.drawRect(box, paint(edge, alpha, 1.5))


def bar(c, x, y, w, h, color, alpha=1.0):
    c.drawRect(skia.Rect.MakeXYWH(x, y, w, h), paint(color, alpha))
