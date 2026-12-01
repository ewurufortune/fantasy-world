#!/usr/bin/env python3
"""City dressing for London, Paris and Rio (see src/classic/places/city-dress.ts).

Paints each city's window views, skylines and a few local props over the shared rooms, in the rooms' own
1920 x 1080 world pixels, and writes small PNGs to assets/scene/city/<city>/<room>-<thing>.png.
Each picture is cut from the room's own art with only the city part repainted, so its edges line up with the room.

  python3 scripts/build-city-dress-lpr.py            # writes the PNGs
  python3 scripts/build-city-dress-lpr.py --preview  # also writes contact sheets to /tmp/city-dress-preview
"""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOC = os.path.join(ROOT, 'assets/scene/locations')
OUT = os.path.join(ROOT, 'assets/scene/city')
FONT = os.path.join(ROOT, 'assets/fonts/branding/BebasNeue-Regular.ttf')
SERIF = os.path.join(ROOT, 'assets/fonts/forbes/PlayfairDisplay-Bold.ttf')
CITIES = ['london', 'paris', 'rio']
SS = 2  # supersampling for the vector work


def load(room, n, mode='RGB'):
    return Image.open(os.path.join(LOC, room, f'layer-{n}.png')).convert(mode)


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(len(a)))


def save(img, city, name, quant=None):
    d = os.path.join(OUT, city)
    os.makedirs(d, exist_ok=True)
    p = os.path.join(d, name + '.png')
    if quant:
        if img.mode == 'RGBA':
            img = img.quantize(quant, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
        else:
            img = img.quantize(quant, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG)
    img.save(p, optimize=True)
    return p


# ---------------------------------------------------------------- landmark silhouettes
# Every shape draws at (x, ground y) with a scale s (1 = about 1 px per unit) into an ImageDraw, one flat colour.
# Optional `lit` callback gets rectangles that should glow (windows, clock faces) so each style can light them.

def P(d, pts, c):
    d.polygon([(round(x), round(y)) for x, y in pts], fill=c)


def big_ben(d, x, g, s, c, lit=None):
    w = 24 * s
    P(d, [(x - w / 2, g), (x + w / 2, g), (x + w / 2, g - 150 * s), (x - w / 2, g - 150 * s)], c)
    cw = 30 * s  # clock stage
    P(d, [(x - cw / 2, g - 150 * s), (x + cw / 2, g - 150 * s), (x + cw / 2, g - 190 * s), (x - cw / 2, g - 190 * s)], c)
    P(d, [(x - cw / 2 + 2 * s, g - 190 * s), (x + cw / 2 - 2 * s, g - 190 * s), (x + 10 * s, g - 212 * s), (x - 10 * s, g - 212 * s)], c)
    P(d, [(x - 10 * s, g - 212 * s), (x + 10 * s, g - 212 * s), (x + 9 * s, g - 222 * s), (x - 9 * s, g - 222 * s)], c)
    P(d, [(x - 9 * s, g - 222 * s), (x + 9 * s, g - 222 * s), (x, g - 262 * s)], c)
    for dx in (-cw / 2, cw / 2):  # corner pinnacles
        P(d, [(x + dx - 2 * s, g - 190 * s), (x + dx + 2 * s, g - 190 * s), (x + dx, g - 204 * s)], c)
    if lit:
        r = 10 * s
        lit('clock', (x - r, g - 180 * s - r, x + r, g - 180 * s + r))
        for i in range(6):
            lit('win', (x - 4 * s, g - (30 + i * 20) * s, x + 4 * s, g - (24 + i * 20) * s))


def parliament(d, x0, x1, g, s, c, lit=None):
    P(d, [(x0, g), (x1, g), (x1, g - 46 * s), (x0, g - 46 * s)], c)
    n = int((x1 - x0) / (14 * s))
    for i in range(n + 1):
        px = x0 + i * (x1 - x0) / max(n, 1)
        P(d, [(px - 2.5 * s, g - 46 * s), (px + 2.5 * s, g - 46 * s), (px, g - 60 * s)], c)
    # Victoria Tower at the far end
    vx = x1 - 22 * s
    P(d, [(vx - 18 * s, g), (vx + 18 * s, g), (vx + 18 * s, g - 120 * s), (vx - 18 * s, g - 120 * s)], c)
    for dx in (-18, -6, 6, 18):
        P(d, [(vx + dx * s - 3 * s, g - 120 * s), (vx + dx * s + 3 * s, g - 120 * s), (vx + dx * s, g - 136 * s)], c)
    if lit:
        for i in range(n):
            px = x0 + (i + .5) * (x1 - x0) / max(n, 1)
            lit('win', (px - 2 * s, g - 34 * s, px + 2 * s, g - 22 * s))


def shard(d, x, g, s, c, lit=None):
    P(d, [(x - 34 * s, g), (x + 34 * s, g), (x + 5 * s, g - 300 * s), (x + 1 * s, g - 318 * s), (x - 2 * s, g - 306 * s), (x - 4 * s, g - 300 * s)], c)
    if lit:
        rng = random.Random(7)
        for i in range(40):
            yy = g - rng.uniform(10, 280) * s
            half = 34 * s * (1 - (g - yy) / (300 * s)) - 4 * s
            if half > 4 * s:
                xx = x + rng.uniform(-half, half)
                lit('win', (xx - 2 * s, yy - 2 * s, xx + 2 * s, yy + 2 * s))


def gherkin(d, x, g, s, c, lit=None):
    pts = []
    for i in range(41):
        t = i / 40
        y = g - 170 * s * t
        w = 26 * s * math.sin(math.pi * (0.18 + 0.82 * t)) ** .7 if t < 1 else 0
        pts.append((x + w, y))
    pts += [(2 * x - px, py) for px, py in reversed(pts)]
    P(d, pts, c)
    if lit:
        for i in range(8):
            yy = g - (15 + i * 18) * s
            lit('win', (x - 14 * s, yy, x + 14 * s, yy + 2 * s))


def walkie(d, x, g, s, c, lit=None):
    P(d, [(x - 24 * s, g), (x + 24 * s, g), (x + 32 * s, g - 150 * s), (x - 28 * s, g - 160 * s)], c)
    if lit:
        for i in range(10):
            yy = g - (12 + i * 14) * s
            lit('win', (x - 20 * s, yy, x + 22 * s, yy + 2 * s))


def london_eye(d, x, g, s, c, ring=None, lit=None):
    r = 80 * s
    cy = g - r - 10 * s
    lw = max(2, int(3 * s))
    d.ellipse((x - r, cy - r, x + r, cy + r), outline=ring or c, width=lw)
    for i in range(16):
        a = i * math.pi / 8
        d.line((x, cy, x + r * math.cos(a), cy + r * math.sin(a)), fill=ring or c, width=max(1, int(1 * s)))
        if lit:
            px, py = x + r * math.cos(a), cy + r * math.sin(a)
            lit('pod', (px - 3 * s, py - 3 * s, px + 3 * s, py + 3 * s))
    d.line((x, cy, x - 30 * s, g), fill=c, width=lw + 1)
    d.line((x, cy, x + 30 * s, g), fill=c, width=lw + 1)


def st_pauls(d, x, g, s, c):
    P(d, [(x - 50 * s, g), (x + 50 * s, g), (x + 50 * s, g - 40 * s), (x - 50 * s, g - 40 * s)], c)
    P(d, [(x - 24 * s, g - 40 * s), (x + 24 * s, g - 40 * s), (x + 24 * s, g - 62 * s), (x - 24 * s, g - 62 * s)], c)
    d.pieslice((x - 24 * s, g - 92 * s, x + 24 * s, g - 32 * s), 180, 360, fill=c)
    P(d, [(x - 4 * s, g - 62 * s), (x + 4 * s, g - 62 * s), (x + 4 * s, g - 78 * s), (x - 4 * s, g - 78 * s)], c)
    P(d, [(x - 4 * s, g - 78 * s), (x + 4 * s, g - 78 * s), (x, g - 96 * s)], c)


def eiffel(d, x, g, s, c, lit=None, hole=None):
    H = 320 * s

    def hw(t):  # half width at height fraction t
        return (62 * (1 - t) ** 2.6 + 3) * s

    pts = [(x + hw(i / 40), g - H * 0.94 * i / 40) for i in range(41)]
    pts += [(2 * x - px, py) for px, py in reversed(pts)]
    P(d, pts, c)
    P(d, [(x - 2 * s, g - H * .94), (x + 2 * s, g - H * .94), (x + 1 * s, g - H), (x - 1 * s, g - H)], c)
    for t, ex in ((.19, 8), (.40, 5), (.88, 3)):  # platforms
        y = g - H * t
        w = hw(t) + ex * s
        P(d, [(x - w, y), (x + w, y), (x + w, y - 6 * s), (x - w, y - 6 * s)], c)
    if hole:  # the arch between the legs
        aw, ah = 38 * s, 50 * s
        d.pieslice((x - aw, g - ah, x + aw, g + ah), 180, 360, fill=hole)
        d.rectangle((x - aw, g - 1, x + aw, g + 2), fill=hole)
        # the open space between the first and second platforms
        y0, y1 = g - H * .19 - 7 * s, g - H * .40 + 1 * s
        P(d, [(x - hw(.21) * .62, y0), (x + hw(.21) * .62, y0), (x + hw(.38) * .5, y1), (x - hw(.38) * .5, y1)], hole)
    if lit:
        rng = random.Random(3)
        for i in range(140):
            t = rng.uniform(0, .93)
            w = hw(t)
            xx = x + rng.choice([-1, 1]) * rng.uniform(w * .55, w)
            lit('spark', (xx - 1.6 * s, g - H * t - 1.6 * s, xx + 1.6 * s, g - H * t + 1.6 * s))
        lit('beacon', (x - 3 * s, g - H - 3 * s, x + 3 * s, g - H + 3 * s))


def invalides(d, x, g, s, c):
    P(d, [(x - 60 * s, g), (x + 60 * s, g), (x + 60 * s, g - 34 * s), (x - 60 * s, g - 34 * s)], c)
    P(d, [(x - 24 * s, g - 34 * s), (x + 24 * s, g - 34 * s), (x + 24 * s, g - 64 * s), (x - 24 * s, g - 64 * s)], c)
    d.pieslice((x - 22 * s, g - 100 * s, x + 22 * s, g - 40 * s), 180, 360, fill=c)
    P(d, [(x - 3 * s, g - 70 * s), (x + 3 * s, g - 70 * s), (x + 2 * s, g - 92 * s), (x - 2 * s, g - 92 * s)], c)
    P(d, [(x - 2 * s, g - 92 * s), (x + 2 * s, g - 92 * s), (x, g - 108 * s)], c)


def montparnasse(d, x, g, s, c, lit=None):
    P(d, [(x - 20 * s, g), (x + 20 * s, g), (x + 20 * s, g - 150 * s), (x - 20 * s, g - 150 * s)], c)
    if lit:
        rng = random.Random(11)
        for i in range(30):
            xx, yy = x + rng.uniform(-16, 16) * s, g - rng.uniform(8, 145) * s
            lit('win', (xx - 2 * s, yy - 1.5 * s, xx + 2 * s, yy + 1.5 * s))


def sacre_coeur(d, x, g, s, c):
    d.pieslice((x - 120 * s, g - 50 * s, x + 120 * s, g + 50 * s), 180, 360, fill=c)  # Montmartre hill
    b = g - 40 * s
    P(d, [(x - 30 * s, b), (x + 30 * s, b), (x + 30 * s, b - 22 * s), (x - 30 * s, b - 22 * s)], c)
    d.ellipse((x - 14 * s, b - 52 * s, x + 14 * s, b - 14 * s), fill=c)
    P(d, [(x - 2 * s, b - 50 * s), (x + 2 * s, b - 50 * s), (x, b - 64 * s)], c)
    for dx in (-24, 24):
        d.ellipse((x + dx * s - 7 * s, b - 36 * s, x + dx * s + 7 * s, b - 18 * s), fill=c)


def haussmann_row(d, x0, x1, g, s, rng, wall, roof, lit=None, detail=True):
    x = x0
    while x < x1:
        w = rng.uniform(70, 120) * s
        h = rng.uniform(52, 92) * s
        P(d, [(x, g), (x + w, g), (x + w, g - h), (x, g - h)], wall)
        rh = 22 * s
        P(d, [(x - 2 * s, g - h), (x + w + 2 * s, g - h), (x + w - 8 * s, g - h - rh), (x + 8 * s, g - h - rh)], roof)
        for cx in np.arange(x + 14 * s, x + w - 10 * s, rng.uniform(26, 38) * s):  # chimney stacks with pots
            P(d, [(cx, g - h - rh + 2), (cx + 9 * s, g - h - rh + 2), (cx + 9 * s, g - h - rh - 10 * s), (cx, g - h - rh - 10 * s)], roof)
            for k in range(3):
                d.rectangle((cx + (1 + k * 3) * s, g - h - rh - 14 * s, cx + (2.2 + k * 3) * s, g - h - rh - 10 * s), fill=roof)
        if detail:
            for dx in np.arange(x + 12 * s, x + w - 12 * s, 18 * s):  # dormers
                P(d, [(dx, g - h - 3 * s), (dx + 8 * s, g - h - 3 * s), (dx + 8 * s, g - h - 14 * s), (dx + 4 * s, g - h - 18 * s), (dx, g - h - 14 * s)], roof)
                if lit and rng.random() < .5:
                    lit('win', (dx + 2 * s, g - h - 12 * s, dx + 6 * s, g - h - 6 * s))
        if lit:
            for fy in range(4):
                for dx in np.arange(x + 9 * s, x + w - 9 * s, 16 * s):
                    if rng.random() < .55:
                        yy = g - h + (10 + fy * 15) * s
                        lit('win', (dx, yy, dx + 6 * s, yy + 9 * s))
        x += w + rng.uniform(0, 4) * s


def terraces(d, x0, x1, g, s, rng, c, lit=None):
    x = x0
    while x < x1:
        w = rng.uniform(34, 46) * s
        h = rng.uniform(46, 58) * s
        P(d, [(x, g), (x + w, g), (x + w, g - h), (x + w / 2, g - h - 14 * s), (x, g - h)], c)
        cx = x + w - 10 * s
        d.rectangle((cx, g - h - 22 * s, cx + 7 * s, g - h - 4 * s), fill=c)
        if lit:
            for fy in range(2):
                for k in range(2):
                    if rng.random() < .6:
                        xx = x + (8 + k * 16) * s
                        yy = g - h + (10 + fy * 18) * s
                        lit('win', (xx, yy, xx + 6 * s, yy + 10 * s))
        x += w


def towers(d, x0, x1, g, s, rng, c, hmin, hmax, wmin=30, wmax=60, lit=None, gap=(2, 14)):
    x = x0
    while x < x1:
        w = rng.uniform(wmin, wmax) * s
        h = rng.uniform(hmin, hmax) * s
        P(d, [(x, g), (x + w, g), (x + w, g - h), (x, g - h)], c)
        if rng.random() < .25:
            P(d, [(x + w * .3, g - h), (x + w * .7, g - h), (x + w * .7, g - h - 8 * s), (x + w * .3, g - h - 8 * s)], c)
        if lit:
            for yy in np.arange(g - h + 6 * s, g - 4 * s, 11 * s):
                for xx in np.arange(x + 5 * s, x + w - 5 * s, 9 * s):
                    if rng.random() < .38:
                        lit('win', (xx, yy, xx + 4.5 * s, yy + 5.5 * s))
        x += w + rng.uniform(*gap) * s


def sugarloaf(d, x, g, s, c):
    # Pão de Açúcar: a tall rounded dome, steep on the sea side, with the lower Morro da Urca beside it.
    pts = []
    for i in range(61):  # a leaning superellipse: sheer sides, a rounded crown
        a = math.pi * i / 60
        c_, s_ = math.cos(a), math.sin(a)
        px = 66 * s * math.copysign(abs(c_) ** (2 / 2.1), c_)
        py = 186 * s * abs(s_) ** (2 / 2.1)
        pts.append((x - px + 26 * s * py / (186 * s), g - py))
    pts = list(reversed(pts))
    P(d, [(x - 84 * s, g)] + pts + [(x + 84 * s, g)], c)
    ux = x - 150 * s
    pts = [(ux - 90 * s + 160 * s * i / 40, g - 95 * s * math.sin(math.pi * i / 40) ** .8) for i in range(41)]
    P(d, [(ux - 100 * s, g)] + pts + [(ux + 80 * s, g)], c)
    return (ux, g - 95 * s), (x + 14 * s, g - 188 * s)


def corcovado(d, x, g, s, c, statue=None):
    pts = [(x - 300 * s, g), (x - 230 * s, g - 50 * s), (x - 170 * s, g - 80 * s), (x - 120 * s, g - 105 * s), (x - 70 * s, g - 150 * s),
           (x - 40 * s, g - 200 * s), (x - 18 * s, g - 240 * s), (x - 6 * s, g - 251 * s), (x + 8 * s, g - 251 * s), (x + 16 * s, g - 236 * s),
           (x + 30 * s, g - 196 * s), (x + 60 * s, g - 160 * s), (x + 110 * s, g - 132 * s), (x + 170 * s, g - 96 * s), (x + 250 * s, g - 50 * s), (x + 320 * s, g)]
    P(d, pts, c)
    christ(d, x + 1 * s, g - 251 * s, s * 1.7, statue or c)


def christ(d, x, top_g, s, c):
    b = top_g
    P(d, [(x - 4 * s, b), (x + 4 * s, b), (x + 4 * s, b - 8 * s), (x - 4 * s, b - 8 * s)], c)  # plinth
    P(d, [(x - 3 * s, b - 8 * s), (x + 3 * s, b - 8 * s), (x + 2 * s, b - 30 * s), (x - 2 * s, b - 30 * s)], c)  # robe
    P(d, [(x - 15 * s, b - 27 * s), (x + 15 * s, b - 27 * s), (x + 15 * s, b - 30 * s), (x - 15 * s, b - 30 * s)], c)  # arms
    d.ellipse((x - 2 * s, b - 35 * s, x + 2 * s, b - 30 * s), fill=c)


def hill(d, x0, x1, g, h, c, peak=.5):
    pts = [(x0 + (x1 - x0) * i / 40, g - h * math.sin(math.pi * min(1, (i / 40) / (2 * peak) if i / 40 < peak else .5 + ((i / 40) - peak) / (2 * (1 - peak))))) for i in range(41)]
    P(d, [(x0, g)] + pts + [(x1, g)], c)
    return pts


def favela(d, pts, g, s, rng, cols, lit=None, density=1.0):
    # little stacked houses filling a hillside
    for i in range(len(pts) - 1):
        (xa, ya), (xb, yb) = pts[i], pts[i + 1]
        for _ in range(int(abs(xb - xa) / (5 * s) * density)):
            xx = rng.uniform(xa, xb)
            top = ya + (yb - ya) * (xx - xa) / max(1, xb - xa)
            yy = rng.uniform(top + 4 * s, g)
            w, h = rng.uniform(6, 12) * s, rng.uniform(5, 9) * s
            d.rectangle((xx, yy - h, xx + w, yy), fill=rng.choice(cols))
            if lit and rng.random() < .35:
                lit('win', (xx + 2 * s, yy - h + 2 * s, xx + 4 * s, yy - h + 4 * s))


def palm(d, x, g, h, s, c, lean=0.15, rng=None):
    rng = rng or random.Random(1)
    pts = []
    for i in range(13):
        t = i / 12
        pts.append((x + lean * h * t * t, g - h * t))
    for i in range(len(pts) - 1):
        d.line((pts[i], pts[i + 1]), fill=c, width=max(1, int((5 - 3 * i / 12) * s)))
    tx, ty = pts[-1]
    for k in range(8):
        a = -math.pi / 2 + (k - 3.5) * .45 + rng.uniform(-.1, .1)
        L = h * rng.uniform(.28, .38)
        q = [(tx, ty)]
        for j in range(1, 8):
            u = j / 7
            q.append((tx + math.cos(a) * L * u * 1.1, ty + math.sin(a) * L * u + L * .55 * u * u))
        for j in range(len(q) - 1):
            d.line((q[j], q[j + 1]), fill=c, width=max(1, int(3.2 * s * (1 - j / 8))))


def bus(d, x, g, s, red=(196, 30, 36), glass=(255, 214, 140), dark=(30, 20, 22)):
    # A red double-decker seen side on.
    w, h = 150 * s, 76 * s
    d.rounded_rectangle((x, g - h, x + w, g - 6 * s), radius=int(7 * s), fill=red)
    for row, yy in ((0, g - h + 8 * s), (1, g - h + 38 * s)):
        for k in range(6):
            xx = x + (10 + k * 22) * s
            d.rectangle((xx, yy, xx + 17 * s, yy + 14 * s), fill=glass)
    d.rectangle((x, g - h + 30 * s, x + w, g - h + 33 * s), fill=lerp(red, (255, 255, 255), .5))
    for wx in (x + 30 * s, x + w - 30 * s):
        d.ellipse((wx - 11 * s, g - 17 * s, wx + 11 * s, g + 5 * s), fill=dark)
        d.ellipse((wx - 5 * s, g - 11 * s, wx + 5 * s, g - 1 * s), fill=(120, 120, 120))


def phone_box(d, x, g, s, red=(200, 28, 34), glass=(255, 226, 170), shade=None, label=(250, 250, 250)):
    shade = shade or lerp(red, (0, 0, 0), .35)
    w, h = 44 * s, 140 * s
    d.rectangle((x - 3 * s, g - 6 * s, x + w + 3 * s, g), fill=shade)
    d.rectangle((x, g - h, x + w, g - 6 * s), fill=red)
    d.rectangle((x + w * .82, g - h, x + w, g - 6 * s), fill=shade)
    d.pieslice((x - 2 * s, g - h - 14 * s, x + w + 2 * s, g - h + 14 * s), 180, 360, fill=red)
    d.rectangle((x + 4 * s, g - h + 4 * s, x + w - 4 * s, g - h + 12 * s), fill=lerp(red, (0, 0, 0), .6))
    d.rectangle((x + 10 * s, g - h + 6 * s, x + w - 10 * s, g - h + 10 * s), fill=label)
    for r in range(6):
        for k in range(3):
            xx = x + (7 + k * 10.5) * s
            yy = g - h + (20 + r * 18) * s
            d.rectangle((xx, yy, xx + 8 * s, yy + 14 * s), fill=glass)


# ---------------------------------------------------------------- city scenes
# A scene paints a skyline onto an RGBA layer: scene(d, W, ground, s, palette, lit) for one depth band.

def lit_painter(img_draw, colors, rng, glow=None):
    def lit(kind, box):
        x0, y0, x1, y1 = box
        if kind == 'clock':
            img_draw.ellipse(box, fill=colors['clock'])
        elif kind == 'spark':
            img_draw.ellipse(box, fill=colors['spark'])
        elif kind == 'beacon':
            img_draw.ellipse(box, fill=colors['clock'])
        elif kind == 'pod':
            img_draw.ellipse(box, fill=colors['pod'])
        else:
            img_draw.rectangle(box, fill=rng.choice(colors['win']))
        if glow is not None:
            glow.ellipse((x0 - 4, y0 - 4, x1 + 4, y1 + 4), fill=(255, 200, 120, 60))
    return lit


def shade(im, g, span, rim=None):
    """Lighter towards the tops (haze), darker at street level, with a warm rim where the sky touches."""
    a = np.asarray(im).astype(float)
    H = a.shape[0]
    y = np.arange(H)[:, None]
    t = np.clip((g - y) / span, 0, 1)
    a[..., :3] *= (.78 + .42 * t)[..., None]
    if rim is not None:
        al = a[..., 3] > 0
        edge = al & ~np.roll(al, 3, axis=0) | al & ~np.roll(al, 2, axis=1)
        a[edge, :3] = a[edge, :3] * .45 + np.array(rim) * .55
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def draw_city(city, W, H, g, mode, rng, s=1.0, bands=(0, 1, 2), haze=None, colors=None):
    """Returns a list of RGBA layers (far to near) of the city's skyline, ground line at y=g, W x H canvas."""
    layers = []
    for band in bands:
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        c = colors['band'][band]
        lights = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        lit = lit_painter(ImageDraw.Draw(lights), colors, rng) if colors.get('lights', True) else None
        hole = colors.get('hole')
        if city == 'london':
            if band == 0:
                towers(d, 0, W, g, s * .8, rng, c, 40, 90, lit=None)
                st_pauls(d, W * .30, g, s * 1.0, c)
                shard(d, W * .62, g, s * 1.05, c, lit if mode == 'night' else None)
                walkie(d, W * .74, g, s * .95, c, lit if mode == 'night' else None)
                gherkin(d, W * .80, g, s * .95, c, lit if mode == 'night' else None)
                towers(d, W * .84, W * .97, g, s, rng, c, 90, 170, 26, 40, lit=lit if mode == 'night' else None)
            elif band == 1:
                london_eye(d, W * .48, g, s * 1.05, c, colors.get('ring'), lit)
                parliament(d, W * .06, W * .26, g, s, c, lit)
                big_ben(d, W * .05, g, s * 1.05, c, lit)
                towers(d, W * .55, W, g, s, rng, c, 40, 110, 34, 60, lit=lit)
            else:
                terraces(d, -10, W + 10, g, s * .9, rng, c, lit)
        elif city == 'paris':
            if band == 0:
                towers(d, W * .80, W * .99, g, s * .8, rng, c, 70, 140, 20, 34, lit=None)  # La Défense
                sacre_coeur(d, W * .20, g, s, c)
                invalides(d, W * .34, g, s, c)
                montparnasse(d, W * .64, g, s, c, lit if mode == 'night' else None)
            elif band == 1:
                haussmann_row(d, -20, W * .40, g, s * .8, rng, c, c, lit, detail=False)
                haussmann_row(d, W * .56, W + 20, g, s * .8, rng, c, c, lit, detail=False)
                eiffel(d, W * .48, g, s * 1.1, colors.get('eiffel', c), lit if colors.get('spark') else None, hole=(0, 0, 0, 0))
            else:
                haussmann_row(d, -20, W + 20, g, s, rng, colors.get('facade', c), c, lit)
        else:  # rio
            if band == 0:
                corcovado(d, W * .30, g, s * .85, c, colors.get('statue'))
                hill(d, W * .52, W * .74, g, 80 * s, c, .4)
            elif band == 1:
                urca, top = sugarloaf(d, W * .86, g, s * 1.0, c)
                if mode != 'flat':  # the cable car
                    d.line((urca[0], urca[1], top[0], top[1]), fill=colors.get('cable', c), width=max(1, int(1 * s)))
                pts = hill(d, W * .02, W * .38, g, 130 * s, c, .55)
                favela(d, pts, g, s, rng, colors['favela'], lit, density=1.3)
            else:
                towers(d, -10, W * .72, g, s, rng, c, 40, 95, 26, 46, lit=lit, gap=(0, 4))
                for k in range(9):  # Copacabana's palms along the front
                    palm(d, W * (.06 + k * .075), g + 2, rng.uniform(46, 64) * s, s * .9, c, rng.uniform(-.25, .25), rng)
        if colors.get('shade'):
            im = shade(im, g, colors['shade'], colors.get('rim'))
        im.alpha_composite(lights)
        layers.append(im)
    return layers


# ---------------------------------------------------------------- rooms

def sky_rows(img, x0, x1, y0, y1):
    a = np.asarray(img).astype(float)
    return np.median(a[y0:y1, x0:x1, :3], axis=1)


def label_boardroom(city):
    """Night view through the boardroom's glass wall (flat lit-window style, like the shared art)."""
    wall = load('label-boardroom', 3)
    X0, X1, Y0, Y1 = 1079, 1920, 158, 648
    W, H = X1 - X0, Y1 - Y0
    a = np.asarray(wall).astype(float)
    # The sky: the shared view's own gradient, taken from a column with no building in it.
    col = a[Y0:Y1, 1180:1200, :3].mean(1)
    top, bot = col[5], np.array([30, 18, 62])
    sky = np.zeros((H, W, 3))
    for y in range(H):
        t = y / H
        sky[y] = top * (1 - t) + bot * t
    base = Image.fromarray(sky.astype(np.uint8)).convert('RGBA').resize((W * SS, H * SS))
    rng = random.Random(f'{city}-board')
    colors = {
        'band': [(24, 26, 60, 255), (14, 15, 38, 255), (6, 7, 18, 255)],
        'win': [(244, 214, 158, 255), (250, 230, 190, 255), (196, 214, 236, 255)],
        'clock': (255, 236, 176, 255), 'spark': (255, 214, 120, 255), 'pod': (190, 160, 255, 255),
        'ring': (90, 80, 170, 255), 'favela': [(20, 18, 34, 255), (26, 22, 40, 255), (16, 14, 28, 255)],
        'statue': (226, 230, 246, 255), 'eiffel': (60, 40, 18, 255), 'cable': (40, 40, 70, 255),
        'eiffel_hole': None,
    }
    g = (H - 10) * SS
    for lay in draw_city(city, W * SS, H * SS, g, 'night', rng, s=SS * 1.65, colors=colors):
        base.alpha_composite(lay)
    if city == 'paris':  # the tower is floodlit gold at night
        glow = Image.new('RGBA', base.size, (0, 0, 0, 0))
        ImageDraw.Draw(glow).ellipse((W * SS * .48 - 200 * SS, g - 560 * SS, W * SS * .48 + 200 * SS, g + 40 * SS), fill=(255, 180, 70, 50))
        base.alpha_composite(glow.filter(ImageFilter.GaussianBlur(110)))
    if city == 'rio':  # the statue is floodlit
        glow = Image.new('RGBA', base.size, (0, 0, 0, 0))
        cx, cy = W * SS * .30, g - 1.65 * .85 * 270 * SS
        ImageDraw.Draw(glow).ellipse((cx - 60 * SS, cy - 60 * SS, cx + 60 * SS, cy + 60 * SS), fill=(220, 230, 255, 70))
        base.alpha_composite(glow.filter(ImageFilter.GaussianBlur(30)))
    view = base.resize((W, H), Image.LANCZOS).convert('RGB')
    out = wall.copy()
    out.paste(view, (X0, Y0))
    for m0, m1 in ((1067, 1079), (1423, 1440), (1780, 1802)):  # keep the window's own mullions
        out.paste(wall.crop((m0, Y0, m1, Y1)), (m0, Y0))
    crop = out.crop((X0, Y0, X1, Y1))
    return [dict(name='label-boardroom-window', img=crop, x=X0, y=Y0, quant=128)]


def rooftop(city):
    """The rooftop bar's sunset view: keeps the sky, string lights, railing and planters; repaints the city."""
    wall = load('rooftop', 4)
    a = np.asarray(wall).astype(float)
    X0, X1, Y0, Y1 = 205, 1725, 160, 596
    out = a.copy()
    # 1. Sky without the shared city: copy clean cloud texture from the right half over the left towers.
    for y in range(166, 321):
        f = np.clip((y - 166) / 5, 0, 1)
        for x0, x1, off in ((212, 900, 760),):
            src = out[y, x0 + off:x1 + off]
            blend = np.ones(x1 - x0)
            bulb = (src.sum(1) > 560) | (src.sum(1) < 150)  # string-light bulbs and wire
            if bulb.any():
                src = src.copy()
                bulb = np.convolve(bulb, np.ones(9), 'same') > 0
                src[bulb] = np.median(src[~bulb], 0)
            blend[-60:] = np.linspace(1, 0, 60)
            blend[:30] = np.linspace(0, 1, 30)
            blend *= f
            out[y, x0:x1] = out[y, x0:x1] * (1 - blend[:, None]) + src * blend[:, None]
    # Below the clouds: the glow towards the horizon, warmest under the sun.
    ref = out[325:335, 950:1700].reshape(-1, 3).mean(0)
    horizon = np.array([255, 170, 96.])
    for y in range(290, Y1):
        t = np.clip((y - 330) / 110, 0, 1)
        row = ref * (1 - t) + horizon * t
        xs = np.arange(212, 1720)
        sun = np.exp(-((xs - 1234) / 260.) ** 2)[:, None] * 40 * t
        f = np.clip((y - 290) / 28, 0, 1)
        out[y, 212:1720] = out[y, 212:1720] * (1 - f) + np.clip(row + sun, 0, 255) * f
    base = Image.fromarray(out.astype(np.uint8)).convert('RGBA')
    d = ImageDraw.Draw(base)
    # the sun, low over the city
    glow = Image.new('RGBA', base.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((1234 - 90, 364 - 90, 1234 + 90, 364 + 90), fill=(255, 210, 140, 90))
    base.alpha_composite(glow.filter(ImageFilter.GaussianBlur(40)))
    d.ellipse((1234 - 19, 364 - 19, 1234 + 19, 364 + 19), fill=(255, 236, 196, 255))
    rng = random.Random(f'{city}-roof')
    # Big canvas for the skyline (supersampled), placed over the region.
    W, H = (1720 - 212), (Y1 - 168)
    g = 452 - 168  # ground behind the railing top
    sun_tint = (255, 150, 90)
    far = (120, 66, 92)
    near = (32, 20, 34)
    cols = {
        'band': [lerp(far, sun_tint, .1) + (255,), lerp(far, near, .55) + (255,), near + (255,)],
        'win': [(255, 206, 128, 255), (255, 226, 160, 255), (255, 190, 110, 255)],
        'clock': (255, 228, 170, 255), 'spark': (255, 212, 120, 255), 'pod': (255, 200, 150, 255),
        'ring': lerp(far, near, .45) + (255,), 'favela': [(70, 40, 52, 255), (86, 48, 56, 255), (58, 34, 48, 255), (96, 60, 58, 255)],
        'statue': (238, 214, 196, 255), 'cable': (80, 50, 64, 255), 'eiffel_hole': None,
    }
    cols.update(shade=160 * SS, rim=(255, 170, 110))
    lay = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0))
    hz = (g - 14) * SS  # the far shore, just above the railing
    # far landmarks on the horizon, the river or bay, then the near rooftops seen through the glass
    far_s = {'london': 1.25, 'paris': 1.15, 'rio': 1.0}[city]
    b0 = draw_city(city, W * SS, H * SS, hz, 'dusk', rng, s=SS * far_s, bands=(0,), colors=cols)[0]
    b1 = draw_city(city, W * SS, H * SS, hz + 6 * SS, 'dusk', rng, s=SS * far_s * 1.05, bands=(1,), colors=cols)[0]
    water = Image.new('RGBA', lay.size, (0, 0, 0, 0))
    wd = ImageDraw.Draw(water)
    wy = hz + 4 * SS
    for yy in range(wy, H * SS):
        t = (yy - wy) / (H * SS - wy)
        wd.line((0, yy, W * SS, yy), fill=lerp((236, 140, 104), (120, 66, 84), t) + (255,))
    for i in range(110):
        xx = rng.uniform(0, W * SS)
        yy = rng.uniform(wy + 4, wy + 70 * SS)
        wd.line((xx, yy, xx + rng.uniform(20, 80) * SS, yy), fill=(255, 210, 160, 150), width=SS)
    b2 = draw_city(city, W * SS, H * SS, H * SS, 'dusk', rng, s=SS * 1.1, bands=(2,), colors=cols)[0]
    # far band fades into the haze
    fb = np.asarray(b0).astype(float)
    fb[..., :3] = fb[..., :3] * .7 + np.array([214, 130, 120]) * .3
    lay.alpha_composite(Image.fromarray(fb.astype(np.uint8)))
    lay.alpha_composite(b1)
    lay.alpha_composite(water)
    if city == 'rio':  # Copacabana's lit beach front
        ld = ImageDraw.Draw(lay)
        for k in range(120):
            xx = W * SS * (.02 + .96 * k / 120)
            ld.ellipse((xx - 2 * SS, wy + 8 * SS - 2 * SS, xx + 2 * SS, wy + 8 * SS + 2 * SS), fill=(255, 220, 150, 255))
    lay.alpha_composite(b2)
    # the near band sits lower so the far bands show above it
    lay = lay.resize((W, H), Image.LANCZOS)
    # warm haze over everything at the horizon
    haze = Image.new('RGBA', lay.size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(haze)
    for yy in range(0, H):
        t = np.clip(1 - abs(yy - (g - 20)) / 90, 0, 1)
        hd.line((0, yy, W, yy), fill=(255, 160, 110, int(36 * t)))
    lay.alpha_composite(haze)
    base.alpha_composite(lay, (212, 168))
    res = np.asarray(base.convert('RGB')).astype(float)
    # glass panels slightly darken what's behind them; rails, posts and planters come back from the shared art
    res[458:566, 212:1720] *= .9
    keep = np.zeros(res.shape[:2], bool)
    keep[442:459, :] = True
    keep[560:, :] = True
    for px in (228, 433, 671, 968, 1195, 1508, 1700):
        keep[442:600, px - 9:px + 10] = True
        keep[452:476, px - 16:px + 17] = True
        keep[538:562, px - 16:px + 17] = True
    keep[:, :212] = True
    keep[:, 1720:] = True
    res[keep] = a[keep]
    # soften the seams with the planters
    for xs, xe in ((212, 232), (1700, 1720)):
        t = np.linspace(0, 1, xe - xs)[None, :, None]
        if xs == 212:
            res[168:442, xs:xe] = a[168:442, xs:xe] * (1 - t) + res[168:442, xs:xe] * t
        else:
            res[168:442, xs:xe] = res[168:442, xs:xe] * (1 - t) + a[168:442, xs:xe] * t
    img = Image.fromarray(res.astype(np.uint8)).crop((X0, Y0, X1, Y1))
    return [dict(name='rooftop-skyline', img=img, x=X0, y=Y0, quant=256)]


def yacht_deck(city):
    """The city on the horizon from the yacht, hazy in the sunset, lights coming on."""
    wall = load('yacht-deck', 2)
    a = np.asarray(wall).astype(float)
    X0, X1, Y0, Y1 = 0, 1300, 250, 480
    out = a.copy()
    HZ = 446
    # rebuild the sky behind the islands from the clean rows above them
    up = a[380:408]
    for y in range(408, HZ):
        t = (y - 380) / 28.
        out[y, :1200] = up[0, :1200] + (up[-1, :1200] - up[0, :1200]) * t
    base = Image.fromarray(out.astype(np.uint8)).convert('RGBA')
    rng = random.Random(f'{city}-yacht')
    W, H = 1300, HZ - Y0 + 4
    tone = [(170, 112, 104), (122, 78, 78), (82, 50, 58)]
    cols = {'band': [c + (255,) for c in tone], 'win': [(255, 236, 190, 255), (255, 220, 160, 255)],
            'clock': (255, 236, 190, 255), 'spark': (255, 226, 160, 255), 'pod': (255, 220, 170, 255),
            'favela': [(124, 72, 72, 255), (136, 80, 76, 255), (112, 66, 70, 255)], 'statue': (240, 206, 180, 255),
            'cable': tone[1] + (255,), 'eiffel_hole': None, 'lights': True, 'shade': 50 * SS}
    lay = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0))
    for b in draw_city(city, W * SS, H * SS, (H - 2) * SS, 'dusk', rng, s=SS * .55, colors=cols):
        lay.alpha_composite(b)
    lay = lay.resize((W, H), Image.LANCZOS)
    # a strip of shoreline so nothing of the old islands peeks out
    sd = ImageDraw.Draw(lay)
    sd.rectangle((0, H - 6, 1150, H), fill=tone[2] + (255,))
    # the city thins out into a low headland towards the open sea
    la = np.asarray(lay).copy()
    end = 1300 if city == 'rio' else 1180  # Sugarloaf ends Rio's shore on its own
    cap = (H * np.clip((end - np.arange(W)) / 260., 0, 1) ** 1.6).astype(int)
    for x in range(W):
        la[:max(0, H - max(cap[x], 2 if x < end else 0)), x, 3] = 0
    lay = Image.fromarray(la)
    base.alpha_composite(lay, (0, Y0))
    # reflections of the lights in the water
    rd = ImageDraw.Draw(base)
    for i in range(60):
        xx = rng.uniform(10, 1140)
        rd.line((xx, HZ + 2, xx, HZ + rng.uniform(6, 20)), fill=(255, 226, 170, 140), width=2)
    img = base.convert('RGB').crop((X0, Y0, X1, Y1))
    return [dict(name='yacht-deck-horizon', img=img, x=X0, y=Y0, quant=256)]


def jet_cabin(city):
    """The portholes show the city below on approach, at dusk, instead of clouds."""
    wall = load('jet-cabin', 3)
    a = np.asarray(wall).astype(int)
    X0, X1, Y0, Y1 = 440, 1790, 400, 540
    reg = a[Y0:Y1, X0:X1]
    r, g_, b = reg[..., 0], reg[..., 1], reg[..., 2]
    glass = (b > r + 4) | ((r > 236) & (g_ > 236) & (b > 236))
    # only inside the porthole openings
    cx = [508, 810, 1110, 1410, 1710]
    yy, xx = np.mgrid[Y0:Y1, X0:X1]
    inside = np.zeros_like(glass)
    for c in cx:
        inside |= ((xx - c) / 46.) ** 2 + ((yy - 500) / 82.) ** 2 < 1
    mask = glass & inside
    W, H = X1 - X0, Y1 - Y0
    view = Image.new('RGBA', (W, H))
    vd = ImageDraw.Draw(view)
    for y in range(H):
        t = y / H
        vd.line((0, y, W, y), fill=lerp((96, 112, 168), (250, 170, 120), t) + (255,))
    rng = random.Random(f'{city}-jet')
    for i, c in enumerate(cx):  # each window sees its own slice of the city
        sub = Image.new('RGBA', (120 * SS, 90 * SS), (0, 0, 0, 0))
        tone = [(150, 100, 130, 255), (100, 66, 100, 255), (60, 40, 70, 255)]
        cols = {'band': tone, 'win': [(255, 220, 150, 255)], 'clock': (255, 230, 170, 255), 'spark': (255, 220, 140, 255),
                'pod': (255, 220, 170, 255), 'favela': [(110, 70, 96, 255), (90, 60, 90, 255)], 'statue': (240, 220, 210, 255),
                'cable': tone[1], 'eiffel_hole': None}
        wide = Image.new('RGBA', (600 * SS, 90 * SS), (0, 0, 0, 0))
        for lay in draw_city(city, 600 * SS, 90 * SS, 88 * SS, 'dusk', random.Random(f'{city}-jet'), s=SS * .3, colors=cols):
            wide.alpha_composite(lay)
        sub = wide.crop((i * 120 * SS, 0, (i + 1) * 120 * SS, 90 * SS)).resize((120, 90), Image.LANCZOS)
        view.alpha_composite(sub, (c - X0 - 60, H - 90))
    v = np.asarray(view).copy()
    v[..., 3] = np.where(mask, 255, 0)
    img = Image.fromarray(v)
    return [dict(name='jet-cabin-windows', img=img, x=X0, y=Y0, quant=None)]


def poster(city, W=300, H=400):
    """A framed travel print for the label's lobby wall."""
    im = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fw, mat = 10 * SS, 18 * SS
    d.rectangle((0, 0, W * SS, H * SS), fill=(24, 20, 20, 255))
    d.rectangle((fw, fw, W * SS - fw, H * SS - fw), fill=(246, 242, 234, 255))
    ix0, iy0, ix1, iy1 = fw + mat, fw + mat, W * SS - fw - mat, H * SS - fw - mat
    iw, ih = ix1 - ix0, iy1 - iy0
    art = Image.new('RGBA', (iw, ih))
    ad = ImageDraw.Draw(art)
    pal = {'london': ((232, 92, 70), (250, 196, 140), (30, 40, 80), 'LONDON'),
           'paris': ((246, 186, 160), (252, 226, 196), (36, 44, 74), 'PARIS'),
           'rio': ((248, 140, 74), (252, 214, 130), (18, 72, 74), 'RIO')}[city]
    for y in range(ih):
        ad.line((0, y, iw, y), fill=lerp(pal[0], pal[1], y / ih) + (255,))
    g = int(ih * .80)
    ink = pal[2] + (255,)
    s = SS * 1.05
    if city == 'london':
        ad.ellipse((iw * .55, ih * .18, iw * .55 + 70 * SS, ih * .18 + 70 * SS), fill=(255, 236, 200, 255))
        parliament(ad, iw * .18, iw * .95, g, s * .9, ink)
        big_ben(ad, iw * .30, g, s * .95, ink)
        ad.rectangle((0, g, iw, ih), fill=(40, 60, 110, 255))
    elif city == 'paris':
        ad.ellipse((iw * .12, ih * .14, iw * .12 + 60 * SS, ih * .14 + 60 * SS), fill=(255, 244, 222, 255))
        haussmann_row(ad, -10, iw + 10, g, s * .55, random.Random(5), (210, 170, 150, 255), (90, 92, 120, 255), detail=True)
        eiffel(ad, iw * .52, g, s * .85, ink, hole=lerp(pal[0], pal[1], .96) + (255,))
        ad.rectangle((0, g, iw, ih), fill=(60, 70, 110, 255))
    else:
        ad.ellipse((iw * .62, ih * .12, iw * .62 + 64 * SS, ih * .12 + 64 * SS), fill=(255, 240, 200, 255))
        corcovado(ad, iw * .22, g, s * .65, (40, 96, 92, 255), ink)
        sugarloaf(ad, iw * .82, g, s * .75, ink)
        ad.rectangle((0, g, iw, ih), fill=(30, 110, 130, 255))
        rng = random.Random(9)
        for k in range(4):
            palm(ad, iw * (.08 + k * .28), g + 8 * SS, 90 * SS, s * .9, (20, 50, 40, 255), rng.uniform(-.2, .2), rng)
    # the city's name
    font = ImageFont.truetype(FONT, int(54 * SS))
    tw = ad.textlength(pal[3], font=font)
    l, t, r, btm = ad.textbbox((0, 0), pal[3], font=font)
    ad.text(((iw - tw) / 2, g + (ih - g - (btm - t)) / 2 - t), pal[3], font=font, fill=(250, 240, 222, 255))
    im.paste(art, (ix0, iy0))
    im = im.resize((W, H), Image.LANCZOS)
    # a soft shadow on the wall
    out = Image.new('RGBA', (W + 24, H + 24), (0, 0, 0, 0))
    sh = Image.new('RGBA', (W + 24, H + 24), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle((10, 14, W + 10, H + 14), fill=(40, 20, 10, 90))
    out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7)))
    out.alpha_composite(im, (4, 2))
    return out


def label_lobby(city):
    img = poster(city)
    return [dict(name='label-lobby-print', img=img, x=930, y=118, quant=None)]


def street(city):
    """The street vista beside the club's brick wall, with the city's own landmark and a local touch."""
    wall = load('street', 2, 'RGBA')
    a = np.asarray(wall).astype(int)
    X0, X1, Y0, Y1 = 1676, 1920, 0, 648
    W, H = X1 - X0, Y1 - Y0
    # where the brick pillar ends, row by row
    edge = []
    for y in range(Y0, Y1):
        row = a[y, 1660:1700, :3].sum(1)
        jumps = [1660 + i for i in range(1, 40) if abs(row[i] - row[i - 1]) > 60]
        edge.append(max(jumps) if jumps and max(jumps) < 1692 else 1688)
    edge = np.array(edge)
    # smooth the edge (the pillar is straight, the base steps out)
    edge = np.where(np.arange(Y0, Y1) < 535, 1683, 1689)
    view = Image.new('RGBA', (W * SS, H * SS))
    vd = ImageDraw.Draw(view)
    top, mid, low = (74, 70, 120), (196, 120, 150), (255, 176, 110)
    for y in range(H * SS):
        t = y / (H * SS)
        c = lerp(top, mid, t / .3) if t < .3 else lerp(mid, low, min(1, (t - .3) / .2))
        vd.line((0, y, W * SS, y), fill=c + (255,))
    rng = random.Random(f'{city}-street')
    G = 488 * SS  # kerb line in the vista
    s = SS
    win = [(255, 206, 128, 255), (255, 222, 160, 255)]
    far = (120, 92, 140, 255)
    mid_c = (84, 60, 96, 255)
    if city == 'london':
        shard(vd, 70 * s, G - 40 * s, s * 1.0, far)
        big_ben(vd, 150 * s, G - 30 * s, s * 1.15, mid_c, lit_painter(vd, {'clock': (255, 230, 170, 255), 'win': win}, rng))
        # brick terraces on the right, sash windows lit
        bx = 170 * s
        vd.rectangle((bx, 60 * s, W * s, G), fill=(122, 58, 46, 255))
        for k in range(0, 40):
            yy = 60 * s + k * 11 * s
            vd.line((bx, yy, W * s, yy), fill=(104, 48, 40, 255), width=s)
        for fy in range(5):
            for k in range(2):
                xx, yy = bx + (14 + k * 32) * s, (90 + fy * 72) * s
                vd.rectangle((xx - 3 * s, yy - 3 * s, xx + 21 * s, yy + 41 * s), fill=(236, 226, 210, 255))
                vd.rectangle((xx, yy, xx + 18 * s, yy + 38 * s), fill=rng.choice(win))
                vd.line((xx, yy + 19 * s, xx + 18 * s, yy + 19 * s), fill=(236, 226, 210, 255), width=2 * s)
        vd.rectangle((0, G - 6 * s, W * s, H * s), fill=(58, 52, 66, 255))
        phone_box(vd, 190 * s, G + 4 * s, s * .9)
        bus(vd, 12 * s, G + 56 * s, s * .95)
    elif city == 'paris':
        lit = lit_painter(vd, {'spark': (255, 220, 140, 255), 'clock': (255, 240, 200, 255), 'win': win}, rng)
        eiffel(vd, 80 * s, G - 40 * s, s * 1.15, (70, 50, 70, 255), lit)
        # a Haussmann corner on the right: cream stone, wrought-iron balconies, slate mansard
        bx = 150 * s
        vd.rectangle((bx, 80 * s, W * s, G), fill=(214, 188, 160, 255))
        P(vd, [(bx - 6 * s, 80 * s), (W * s, 80 * s), (W * s, 30 * s), (bx + 14 * s, 30 * s)], (78, 82, 104, 255))
        for k in range(3):
            xx = bx + (14 + k * 30) * s
            P(vd, [(xx, 80 * s), (xx + 16 * s, 80 * s), (xx + 16 * s, 52 * s), (xx + 8 * s, 44 * s), (xx, 52 * s)], (66, 70, 92, 255))
            vd.rectangle((xx + 4 * s, 58 * s, xx + 12 * s, 74 * s), fill=rng.choice(win))
        for fy in range(4):
            yy = (100 + fy * 76) * s
            for k in range(3):
                xx = bx + (12 + k * 30) * s
                vd.rectangle((xx, yy, xx + 18 * s, yy + 44 * s), fill=rng.choice(win) if rng.random() < .7 else (92, 70, 70, 255))
            vd.rectangle((bx, yy + 44 * s, W * s, yy + 47 * s), fill=(40, 34, 40, 255))
            for k in range(0, W * s - bx, 5 * s):
                vd.line((bx + k, yy + 34 * s, bx + k, yy + 44 * s), fill=(40, 34, 40, 255), width=s)
        # cafe awning and tables on the pavement
        P(vd, [(bx - 10 * s, G - 92 * s), (W * s, G - 92 * s), (W * s, G - 70 * s), (bx - 20 * s, G - 70 * s)], (176, 28, 40, 255))
        for k in range(0, W * s - bx + 20 * s, 14 * s):
            P(vd, [(bx - 20 * s + k, G - 70 * s), (bx - 13 * s + k, G - 70 * s), (bx - 4 * s + k, G - 92 * s), (bx - 10 * s + k, G - 92 * s)], (240, 228, 210, 255))
        vd.rectangle((bx, G - 70 * s, W * s, G), fill=(255, 196, 120, 255))
        vd.rectangle((0, G - 6 * s, W * s, H * s), fill=(62, 54, 64, 255))
        for tx in (bx - 6 * s, bx + 44 * s):
            vd.ellipse((tx - 12 * s, G - 28 * s, tx + 12 * s, G - 22 * s), fill=(40, 30, 30, 255))
            vd.line((tx, G - 24 * s, tx, G + 2 * s), fill=(40, 30, 30, 255), width=2 * s)
    else:
        (ux, uy), top_ = sugarloaf(vd, 120 * s, G - 50 * s, s * .85, (98, 70, 110, 255))
        vd.line((ux, uy, top_[0], top_[1]), fill=(70, 50, 80, 255), width=s)
        vd.rectangle((0, G - 52 * s, W * s, G - 6 * s), fill=(214, 128, 110, 255))  # the bay
        for k in range(30):
            xx, yy = rng.uniform(0, W * s), rng.uniform(G - 50 * s, G - 10 * s)
            vd.line((xx, yy, xx + rng.uniform(10, 30) * s, yy), fill=(255, 200, 150, 255), width=s)
        # pastel low-rise on the right
        bx = 160 * s
        for k, c in enumerate([(236, 196, 96, 255), (110, 190, 170, 255)]):
            vd.rectangle((bx + k * 44 * s, 250 * s + k * 30 * s, bx + (k + 1) * 44 * s, G), fill=c)
            for fy in range(5):
                for j in range(2):
                    xx, yy = bx + k * 44 * s + (8 + j * 18) * s, (270 + k * 30 + fy * 40) * s
                    if yy < G - 20 * s:
                        vd.rectangle((xx, yy, xx + 10 * s, yy + 18 * s), fill=rng.choice(win))
        vd.rectangle((0, G - 6 * s, W * s, H * s), fill=(58, 52, 64, 255))
        for px, h in ((40 * s, 230), (120 * s, 200)):
            palm(vd, px, G + 4 * s, h * s, s * 1.2, (34, 30, 44, 255), .1, rng)
    # street lamps with a warm glow, like the shared street
    glow = Image.new('RGBA', view.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for lx in ((130 * s,) if city != 'london' else (165 * s,)):
        vd.line((lx, G, lx, G - 150 * s), fill=(30, 26, 34, 255), width=3 * s)
        vd.ellipse((lx - 6 * s, G - 162 * s, lx + 6 * s, G - 148 * s), fill=(255, 230, 170, 255))
        gd.ellipse((lx - 40 * s, G - 195 * s, lx + 40 * s, G - 115 * s), fill=(255, 190, 110, 110))
    view.alpha_composite(glow.filter(ImageFilter.GaussianBlur(14 * s)))
    # a little softness so the strip sits with the painted wall beside it
    view = view.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7))
    tint = Image.new('RGBA', view.size, (120, 70, 110, 38))
    view.alpha_composite(tint)
    out = Image.fromarray(a.astype(np.uint8))
    full = out.copy()
    full.alpha_composite(view.crop((0, 0, W, 500)), (X0, 0))
    # keep the shared road and kerb below the vista, and the brick wall to the left of the edge
    res = np.asarray(full).copy()
    for i, y in enumerate(range(Y0, Y1)):
        res[y, X0:edge[i]] = a[y, X0:edge[i]]
    img = Image.fromarray(res.astype(np.uint8)).crop((X0, Y0, X1, 500))
    rgba = np.asarray(img).copy()
    for i, y in enumerate(range(Y0, 500)):
        rgba[i, :edge[i] - X0, 3] = 0
    img = Image.fromarray(rgba)
    return [dict(name='street-vista', img=img, x=X0, y=Y0, quant=None)]


def club_door(city):
    """Local touches on the club's flat brick front (avoids the sign above the door)."""
    items = []
    s = SS
    if city == 'paris':  # striped cafe awnings over both windows
        for side, x in (('left', 52), ('right', 1468)):
            W, H = 404, 120
            im = Image.new('RGBA', (W * s, H * s), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            P(d, [(10 * s, 0), (W * s - 10 * s, 0), (W * s, 80 * s), (0, 80 * s)], (176, 30, 44, 255))
            n = 12
            for k in range(n):
                if k % 2:
                    continue
                x0, x1 = k / n, (k + 1) / n
                P(d, [(10 * s + (W - 20) * s * x0, 0), (10 * s + (W - 20) * s * x1, 0), (W * s * x1, 80 * s), (W * s * x0, 80 * s)], (244, 236, 222, 255))
            for k in range(n):  # scalloped valance
                x0 = W * s * k / n
                d.pieslice((x0, 66 * s, x0 + W * s / n, 100 * s), 0, 180, fill=(176, 30, 44, 255) if k % 2 else (244, 236, 222, 255))
            d.rectangle((0, 0, W * s, 6 * s), fill=(40, 30, 34, 255))
            shade = Image.new('RGBA', im.size, (0, 0, 0, 0))
            ImageDraw.Draw(shade).rectangle((0, 0, W * s, 30 * s), fill=(0, 0, 0, 40))
            im.alpha_composite(shade.filter(ImageFilter.GaussianBlur(12 * s)))
            items.append(dict(name=f'club-door-awning-{side}', img=im.resize((W, H), Image.LANCZOS), x=x, y=214, quant=None))
    elif city == 'london':
        W, H = 130, 360
        im = Image.new('RGBA', (W * s, H * s), (0, 0, 0, 0))
        phone_box(ImageDraw.Draw(im), 10 * s, H * s, s * 2.3, glass=(250, 214, 150))
        dark = np.asarray(im.resize((W, H), Image.LANCZOS)).astype(float)
        dark[..., :3] *= .8  # it's night out front
        items.append(dict(name='club-door-phone-box', img=Image.fromarray(dark.astype(np.uint8)), x=1310, y=420, quant=None))
        # a round blue heritage plaque beside the door
        W = 110
        im = Image.new('RGBA', (W * s, W * s), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.ellipse((0, 0, W * s, W * s), fill=(250, 250, 250, 255))
        d.ellipse((5 * s, 5 * s, W * s - 5 * s, W * s - 5 * s), fill=(26, 70, 148, 255))
        f = ImageFont.truetype(SERIF, 13 * s)
        for i, line in enumerate(['LONDON', '—', 'MUSIC', 'LIVED', 'HERE']):
            tw = d.textlength(line, font=f)
            d.text(((W * s - tw) / 2, (20 + i * 15) * s), line, font=f, fill=(250, 250, 250, 255))
        items.append(dict(name='club-door-plaque', img=im.resize((W, W), Image.LANCZOS), x=545, y=300, quant=None))
    else:  # rio: Copacabana's wave pavement along the kerb, and palms in pots by the door
        W, H = 1920, 50
        im = Image.new('RGBA', (W * s, H * s), (236, 232, 222, 255))
        d = ImageDraw.Draw(im)
        for k in range(-1, W // 36 + 2):
            x0 = k * 36 * s
            d.arc((x0, -10 * s, x0 + 36 * s, 30 * s), 0, 180, fill=(30, 28, 34, 255), width=7 * s)
            d.arc((x0 + 18 * s, 18 * s, x0 + 54 * s, 58 * s), 180, 360, fill=(30, 28, 34, 255), width=7 * s)
        shade = np.asarray(im.resize((W, H), Image.LANCZOS)).astype(float)
        shade[..., :3] *= .42  # the shared pavement is in shadow at night
        items.append(dict(name='club-door-pavement', img=Image.fromarray(shade.astype(np.uint8)), x=0, y=752, quant=None))
        for side, x in (('left', 600), ('right', 1180)):
            W, H = 140, 330
            im = Image.new('RGBA', (W * s, H * s), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            rng = random.Random(side)
            green = (40, 96, 60, 255)
            for k in range(9):
                a0 = -math.pi / 2 + (k - 4) * .32
                L = rng.uniform(150, 190) * s
                q = [(W * s / 2, 250 * s)]
                for j in range(1, 9):
                    u = j / 8
                    q.append((W * s / 2 + math.cos(a0) * L * u, 250 * s + math.sin(a0) * L * u + 70 * s * u * u * abs(math.cos(a0))))
                for j in range(len(q) - 1):
                    d.line((q[j], q[j + 1]), fill=green, width=int(9 * s * (1 - j / 10)))
            P(d, [(30 * s, 246 * s), (110 * s, 246 * s), (100 * s, 330 * s), (40 * s, 330 * s)], (214, 120, 60, 255))
            d.rectangle((26 * s, 240 * s, 114 * s, 252 * s), fill=(190, 100, 50, 255))
            dark = np.asarray(im.resize((W, H), Image.LANCZOS)).astype(float)
            dark[..., :3] *= .62
            items.append(dict(name=f'club-door-palm-{side}', img=Image.fromarray(dark.astype(np.uint8)), x=x, y=420, quant=None))
    return items


def courthouse(city):
    """The two banners by the doors, in the city's colours (the shared ones carry Poppywood's seal)."""
    colors = {'london': ((150, 28, 36), (28, 44, 104)), 'paris': ((30, 50, 120), (180, 30, 44)), 'rio': ((24, 112, 66), (226, 180, 30))}[city]
    name = {'london': 'LONDON', 'paris': 'PARIS', 'rio': 'RIO DE JANEIRO'}[city]
    wall = load('courthouse-steps', 4)
    items = []
    for side, (x0, x1), col in (('left', (418, 554), colors[0]), ('right', (1368, 1504), colors[1])):
        W, H = x1 - x0, 322
        s = SS
        im = Image.new('RGBA', (W * s, H * s), col + (255,))
        d = ImageDraw.Draw(im)
        # cloth shading, like the shared banners
        arr = np.asarray(im).astype(float)
        xs = np.linspace(-1, 1, W * s)
        arr[..., :3] *= (1 - .12 * xs ** 2)[None, :, None]
        arr[..., :3] *= np.linspace(1.04, .9, H * s)[:, None, None]
        im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
        d = ImageDraw.Draw(im)
        if city == 'paris':  # a thin tricolour border
            for k, c in enumerate([(30, 50, 120), (244, 240, 232), (180, 30, 44)]):
                d.rectangle((k * W * s / 3, H * s - 22 * s, (k + 1) * W * s / 3, H * s), fill=c + (255,))
        if city == 'rio':
            d.rectangle((0, H * s - 22 * s, W * s, H * s), fill=(24, 60, 130, 255))
        cx, cy, r = W * s / 2, 68 * s, 46 * s
        gold = (196, 170, 96, 255)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=gold)
        d.ellipse((cx - r + 6 * s, cy - r + 6 * s, cx + r - 6 * s, cy + r - 6 * s), fill=(226, 214, 176, 255))
        d.ellipse((cx - r + 10 * s, cy - r + 10 * s, cx + r - 10 * s, cy + r - 10 * s), outline=gold, width=2 * s)
        # scales of justice
        d.line((cx, cy - 22 * s, cx, cy + 18 * s), fill=(150, 120, 50, 255), width=3 * s)
        d.line((cx - 20 * s, cy - 14 * s, cx + 20 * s, cy - 14 * s), fill=(150, 120, 50, 255), width=3 * s)
        for dx in (-20, 20):
            d.pieslice((cx + dx * s - 9 * s, cy - 6 * s, cx + dx * s + 9 * s, cy + 6 * s), 0, 180, fill=(200, 150, 60, 255))
            d.line((cx + dx * s, cy - 14 * s, cx + dx * s - 8 * s, cy), fill=(150, 120, 50, 255), width=s)
            d.line((cx + dx * s, cy - 14 * s, cx + dx * s + 8 * s, cy), fill=(150, 120, 50, 255), width=s)
        d.rectangle((cx - 10 * s, cy + 16 * s, cx + 10 * s, cy + 20 * s), fill=(150, 120, 50, 255))
        f = ImageFont.truetype(SERIF, int((7 if len(name) > 8 else 9) * s))
        tw = d.textlength(name, font=f)
        d.text((cx - tw / 2, cy - r + 13 * s), name, font=f, fill=(120, 96, 40, 255))
        im = im.resize((W, H), Image.LANCZOS)
        # Columns stand in front of the banners in places: keep the shared art where it's lighter than cloth.
        orig = np.asarray(wall.crop((x0, 0, x1, H))).astype(int)
        ban = np.asarray(im).copy()
        stone = orig.min(2) > 150
        ban[stone, 3] = 0
        items.append(dict(name=f'courthouse-steps-banner-{side}', img=Image.fromarray(ban), x=x0, y=0, quant=None))
    return items


ROOMS = {
    'label-boardroom': label_boardroom,
    'label-lobby': label_lobby,
    'jet-cabin': jet_cabin,
    'yacht-deck': yacht_deck,
    'rooftop': rooftop,
    'street': street,
    'club-door': club_door,
    'courthouse-steps': courthouse,
}
# How each piece goes into the room (city-dress.ts): 'swap' a layer, or a prop drawn under the furniture.
UNDER = True


def main():
    preview = '--preview' in sys.argv
    manifest = {}
    for city in CITIES:
        for room, fn in ROOMS.items():
            for it in fn(city):
                p = save(it['img'], city, it['name'], it.get('quant'))
                w, h = it['img'].size
                manifest.setdefault(city, {}).setdefault(room, []).append((it['name'], it['x'], it['y'], w, h))
                print(f'{os.path.relpath(p, ROOT)}  {w}x{h}  {os.path.getsize(p) // 1024} KB')
    # the lookup entries: src/classic/places/city-dress/<city>.ts
    for city, rooms in manifest.items():
        lines = [f"// Generated by scripts/build-city-dress-lpr.py: {city.capitalize()}'s own views and local touches for the shared rooms.",
                 "import type {LocationId} from '../../../location-assets';",
                 "import type {CityDress} from '../city-dress';",
                 "",
                 f"export const {city.upper()}:Partial<Record<LocationId,CityDress>>={{"]
        for room, items in rooms.items():
            props = ','.join(f"\n  {{name:'{city}-{n}',source:require('../../../../assets/scene/city/{city}/{n}.png'),x:{x},y:{y},width:{w},height:{h},under:true}}" for n, x, y, w, h in items)
            lines.append(f" '{room}':{{props:[{props}]}},")
        lines.append("};")
        with open(os.path.join(ROOT, 'src/classic/places/city-dress', f'{city}.ts'), 'w') as f:
            f.write('\n'.join(lines) + '\n')

if __name__ == '__main__':
    main()
