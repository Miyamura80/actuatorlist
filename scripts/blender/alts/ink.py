"""Text, boxes and leaders shared by the overlays and the charts."""

import functools

import skia

W, H, FPS = 1920, 1080, 24
WHITE, GREY, CYAN, PANEL, LINE = 0xFFF9F9F9, 0xFF9BA4A6, 0xFFC3FFFD, 0xF20A0A0A, 0xFF383838
COPPER, ALUMINIUM, HOT = 0xFFE8925F, 0xFFDDE1E4, 0xFFFF8A4C
COLORS = {"white": WHITE, "grey": GREY, "cyan": CYAN, "copper": COPPER, "hot": HOT, "aluminium": ALUMINIUM}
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


def wide(s, kind, size):
    return font(kind, size).measureText(s)


def fade(color, alpha):
    return (int((color >> 24) * max(0, min(1, alpha))) << 24) | (color & 0xFFFFFF)


def paint(color, alpha=1.0, stroke=0.0, dash=None):
    p = skia.Paint(AntiAlias=True, Color=fade(color, alpha))
    if stroke:
        p.setStyle(skia.Paint.kStroke_Style)
        p.setStrokeWidth(stroke)
        p.setStrokeJoin(skia.Paint.kRound_Join)
    if dash:
        p.setPathEffect(skia.DashPathEffect.Make(list(dash), 0))
    return p


def text(c, s, x, y, kind, size, color, alpha=1.0, align=0.0):
    if alpha > 0 and s:
        f = font(kind, size)
        c.drawString(s, x - f.measureText(s) * align, y, f, paint(color, alpha))


def rect(c, x, y, w, h, color, alpha=1.0, stroke=0.0):
    if alpha > 0 and w > 0:
        c.drawRect(skia.Rect.MakeXYWH(x, y, w, h), paint(color, alpha, stroke))


def rule(c, x0, y0, x1, y1, color, alpha=1.0, stroke=2, dash=None):
    if alpha > 0:
        c.drawLine(x0, y0, x1, y1, paint(color, alpha, stroke, dash))


def panel(c, x, y, w, h, alpha, edge=LINE):
    rect(c, x, y, w, h, PANEL, alpha)
    rect(c, x, y, w, h, edge, alpha, 1.5)


def curve(c, spots, color, alpha=1.0, stroke=5, dash=None):
    if len(spots) > 1 and alpha > 0:
        path = skia.Path()
        path.moveTo(*spots[0])
        for spot in spots[1:]:
            path.lineTo(*spot)
        p = paint(color, alpha, stroke, dash)
        p.setStrokeCap(skia.Paint.kRound_Cap)
        c.drawPath(path, p)


def label(c, spot, dx, dy, title, note, alpha, hot=False, fixed=False):
    """A boxed label joined to a tracked point by a thin leader."""
    if alpha <= 0:
        return
    x, y = spot[0] * W, spot[1] * H
    w = max(wide(title, "sans", 30), wide(note, "text", 23)) + 40
    h = 92 if note else 58
    if fixed:  # dx, dy is where the box is centred on the screen
        dx, dy = dx - x, dy - y - h / 2 if dy > y else dy - y + h / 2
    bx, by = x + dx, y + dy
    left, top = bx - w / 2, by - h if dy < 0 else by
    # Keep the box on screen and off the chapter tag while its part is still moving.
    shift = max(40 - left, 0) + min(W - 40 - w - left, 0)
    drop = max(30 - top, 0) + min(H - 30 - h - top, 0)
    left, top, bx, by = left + shift, top + drop, bx + shift, by + drop
    if abs(dx) > w / 2 + 20:  # a box beside its part: join the leader to the near side
        bx, by = (left if dx > 0 else left + w), top + h / 2
    c.drawLine(x, y, bx, by, paint(CYAN if hot else GREY, alpha, 2))
    c.drawCircle(x, y, 5, paint(CYAN if hot else WHITE, alpha))
    panel(c, left, top, w, h, alpha, CYAN if hot else LINE)
    text(c, title, left + 20, top + 39, "sans", 30, CYAN if hot else WHITE, alpha)
    text(c, note, left + 20, top + 73, "text", 23, GREY, alpha)


def card(c, title, note, color, alpha):
    w = max(wide(title, "sans", 38), wide(note, "text", 26)) + 56
    panel(c, 90, 866, w, 122, alpha)
    text(c, title, 118, 920, "sans", 38, COLORS[color], alpha)
    text(c, note, 118, 962, "text", 26, GREY, alpha)


def stat(c, value, title, whose, color, alpha):
    w = max(wide(value, "mono", 76), wide(title, "text", 28), wide(whose, "text", 23)) + 56
    panel(c, 90, 792, w, 196, alpha)
    text(c, value, 114, 872, "mono", 76, COLORS[color], alpha)
    text(c, title, 118, 920, "text", 28, WHITE, alpha)
    text(c, whose, 118, 960, "text", 23, GREY, alpha)


def foot(c, spot, title, note, color, alpha):
    text(c, title, spot[0] * W, 985, "sans", 36, COLORS[color], alpha, 0.5)
    text(c, note, spot[0] * W, 1025, "text", 25, GREY, alpha, 0.5)


def fit(c, good, rows, t, s):
    a = ease(t, s, s + 0.4)
    title, color = ("Good fit", CYAN) if good else ("Weaker fit", HOT)
    w = max(max(wide(r, "text", 28) for r in rows), wide(title, "sans", 38)) + 56
    x = 90 if good else W - 90 - w
    panel(c, x, 806, w, 200, a)
    text(c, title, x + 28, 858, "sans", 38, color, a)
    for i, row in enumerate(rows):
        text(c, row, x + 28, 902 + i * 40, "text", 28, WHITE, ease(t, s + 0.5 * i + 0.2, s + 0.5 * i + 0.6))
