#!/usr/bin/env python3
"""City dressing PNGs for Seoul, Tokyo and Lagos (src/classic/places/city-dress/*.ts).

Each picture is a small transparent layer cut to the box it covers in a room's 1920 x 1080 world pixels: a window
view, a skyline on the yacht's horizon, a neon sign, a pair of banners. Pictures that sit inside a window (the
boardroom glass, the jet's portholes, the street's far end) are masked from the room's own wall layer, so its
mullions, rings and frames stay on top. Everything is drawn here in the rooms' flat night-city style.

  python3 scripts/city-dress/build-seoul-tokyo-lagos.py          # writes assets/scene/city/<city>/*.png
                                                                    # and src/classic/places/city-dress/<city>.ts
"""
import json, math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ROOMS = os.path.join(ROOT, 'assets', 'scene', 'locations')
OUT = os.path.join(ROOT, 'assets', 'scene', 'city')
TS = os.path.join(ROOT, 'src', 'classic', 'places', 'city-dress')
SS = 3  # supersampling
CJK = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
LATIN = '/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'
if not os.path.exists(LATIN):
    LATIN = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def room_layer(room, name):
    """A room's layer image and box, by layer name, read from src/location-assets.ts."""
    import re
    src = open(os.path.join(ROOT, 'src', 'location-assets.ts')).read()
    for m in re.finditer(r'\{\s*"?name"?\s*:\s*"([^"]+)"\s*,\s*"?x"?\s*:\s*(\d+)\s*,\s*"?y"?\s*:\s*(\d+)\s*,\s*"?width"?\s*:\s*(\d+)\s*,\s*"?height"?\s*:\s*(\d+)\s*,\s*source\s*:\s*require\("\.\./(assets/scene/locations/' + re.escape(room) + r'/[^"]+)"\)', src):
        if m.group(1) == name:
            return Image.open(os.path.join(ROOT, m.group(6))).convert('RGBA'), tuple(int(m.group(i)) for i in range(2, 6))
    raise KeyError((room, name))


# ---------------------------------------------------------------- drawing kit (all coordinates in output pixels)
class Pic:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.im = Image.new('RGBA', (w * SS, h * SS), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def S(self, pts):
        return [(x * SS, y * SS) for x, y in pts]

    def rect(self, x0, y0, x1, y1, fill):
        self.d.rectangle([x0 * SS, y0 * SS, x1 * SS - 1, y1 * SS - 1], fill=fill)

    def poly(self, pts, fill):
        self.d.polygon(self.S(pts), fill=fill)

    def ell(self, x0, y0, x1, y1, fill=None, outline=None, width=1):
        self.d.ellipse([x0 * SS, y0 * SS, x1 * SS, y1 * SS], fill=fill, outline=outline, width=int(width * SS))

    def line(self, pts, fill, width):
        self.d.line(self.S(pts), fill=fill, width=max(1, int(round(width * SS))), joint='curve')

    def text(self, xy, s, font, size, fill, anchor='mm', stroke=0, stroke_fill=None):
        f = ImageFont.truetype(font, int(size * SS))
        self.d.text((xy[0] * SS, xy[1] * SS), s, font=f, fill=fill, anchor=anchor, stroke_width=int(stroke * SS), stroke_fill=stroke_fill)

    def paste(self, other, x=0, y=0):
        self.im.alpha_composite(other.im, (int(x * SS), int(y * SS)))

    def glow(self, radius, strength=1.0):
        """Adds a soft halo of the layer's own colours under it."""
        b = self.im.filter(ImageFilter.GaussianBlur(radius * SS))
        if strength != 1.0:
            a = b.getchannel('A').point(lambda v: min(255, int(v * strength)))
            b.putalpha(a)
        b.alpha_composite(self.im)
        self.im = b
        self.d = ImageDraw.Draw(self.im)
        return self

    def out(self):
        return self.im.resize((self.w, self.h), Image.LANCZOS)


def vgrad(w, h, stops):
    """A vertical gradient: stops = [(t, (r,g,b)), ...]."""
    a = np.zeros((h, w, 4), np.float32)
    ts = [s[0] for s in stops]
    for y in range(h):
        t = y / max(1, h - 1)
        for i in range(len(stops) - 1):
            if ts[i] <= t <= ts[i + 1]:
                k = (t - ts[i]) / max(1e-6, ts[i + 1] - ts[i])
                c = [stops[i][1][j] * (1 - k) + stops[i + 1][1][j] * k for j in range(3)]
                break
        else:
            c = stops[-1][1]
        a[y, :, :3] = c
        a[y, :, 3] = 255
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def mix(c1, c2, k):
    return tuple(int(c1[i] * (1 - k) + c2[i] * k) for i in range(3))


WARM = [(246, 205, 140), (240, 186, 110), (255, 226, 170)]
COOL = [(176, 205, 232), (150, 185, 225), (210, 228, 240)]


def tower_block(p, rng, x, base, w, h, body, lit=.45, win=(5, 7), step=(9, 12), warm=.6, top=None, dim=1.0):
    """A flat building with a grid of lit windows, like the rooms' own skylines."""
    p.rect(x, base - h, x + w, base, body)
    if top == 'spire':
        p.poly([(x + w * .42, base - h), (x + w * .5, base - h - h * .18), (x + w * .58, base - h)], body)
    elif top == 'step':
        p.rect(x + w * .2, base - h - 14, x + w * .8, base - h + 1, body)
    elif top == 'mast':
        p.rect(x + w * .48, base - h - h * .22, x + w * .52, base - h, body)
        p.ell(x + w * .5 - 2.5, base - h - h * .22 - 2.5, x + w * .5 + 2.5, base - h - h * .22 + 2.5, fill=(255, 60, 50, 255))
    ww, wh = win
    sx, sy = step
    cols = max(1, int((w - 6) // sx))
    x0 = x + (w - (cols - 1) * sx - ww) / 2
    yy = base - h + 8
    while yy + wh < base - 4:
        for c in range(cols):
            if rng.random() < lit:
                col = rng.choice(WARM if rng.random() < warm else COOL)
                col = tuple(int(v * dim + body[i] * (1 - dim)) for i, v in enumerate(col))
                p.rect(x0 + c * sx, yy, x0 + c * sx + ww, yy + wh, col + (255,))
        yy += sy


def apartment_slab(p, rng, x, base, w, h, body, number, dim=1.0):
    """A Korean apartment block: long slab, rows of balcony lights, its block number painted near the top."""
    p.rect(x, base - h, x + w, base, body)
    for yy in range(int(base - h + 18), int(base - 6), 9):
        for xx in range(int(x + 5), int(x + w - 8), 9):
            if rng.random() < .5:
                col = rng.choice(WARM + COOL[:1])
                col = tuple(int(v * dim + body[i] * (1 - dim)) for i, v in enumerate(col))
                p.rect(xx, yy, xx + 6, yy + 4, col + (255,))
    p.text((x + w / 2, base - h + 9), number, LATIN, 9, mix(body, (220, 220, 230), .55 * dim) + (255,))


def church_cross(p, x, y, s=1.0):
    p.rect(x - 1 * s, y, x + 1.5 * s, y + 13 * s, (255, 40, 50, 255))
    p.rect(x - 4.5 * s, y + 3.5 * s, x + 5 * s, y + 5.5 * s, (255, 40, 50, 255))


def namsan(p, cx, base, s, hill, tower_col=(176, 140, 255), lit=True):
    """Namsan hill and the N Seoul Tower: shaft, round observation deck, red-and-white mast."""
    pts = [(cx - 260 * s, base)]
    for i in range(41):
        t = i / 40
        xx = cx - 260 * s + t * 520 * s
        yy = base - 70 * s * math.exp(-((t - .5) / .23) ** 2) - 6 * s * math.sin(t * 9)
        pts.append((xx, yy))
    pts.append((cx + 260 * s, base))
    p.poly(pts, hill)
    top = base - 70 * s
    sh = p if True else None
    sh.poly([(cx - 5 * s, top + 2), (cx + 5 * s, top + 2), (cx + 3 * s, top - 95 * s), (cx - 3 * s, top - 95 * s)], tower_col + (255,))
    sh.ell(cx - 15 * s, top - 112 * s, cx + 15 * s, top - 92 * s, fill=tower_col + (255,))
    sh.rect(cx - 13 * s, top - 106 * s, cx + 13 * s, top - 100 * s, (255, 236, 200, 255))
    sh.rect(cx - 2 * s, top - 160 * s, cx + 2 * s, top - 110 * s, (235, 235, 245, 255))
    for k in range(4):
        sh.rect(cx - 2 * s, top - (150 - k * 12) * s, cx + 2 * s, top - (145 - k * 12) * s, (230, 60, 70, 255))
    sh.ell(cx - 3 * s, top - 164 * s, cx + 3 * s, top - 158 * s, fill=(255, 70, 70, 255))


def lotte(p, cx, base, h, w, body, light=(200, 220, 255)):
    """Lotte World Tower: a tall, gently tapering cone with a split crown."""
    p.poly([(cx - w / 2, base), (cx + w / 2, base), (cx + w * .16, base - h), (cx - w * .16, base - h)], body)
    p.poly([(cx - w * .16, base - h), (cx - w * .02, base - h - h * .05), (cx - w * .02, base - h)], body)
    p.poly([(cx + w * .16, base - h), (cx + w * .02, base - h - h * .05), (cx + w * .02, base - h)], body)
    for k in range(1, 7):
        t = k / 7
        p.line([(cx - w / 2 * (1 - t) - w * .16 * t, base - h * t * .98), (cx + w / 2 * (1 - t) + w * .16 * t, base - h * t * .98)], mix(body[:3], light, .35) + (255,), .8)
    p.line([(cx, base), (cx, base - h)], mix(body[:3], light, .5) + (255,), 1.2)
    p.ell(cx - 2, base - h * 1.05 - 2, cx + 2, base - h * 1.05 + 2, fill=(255, 70, 70, 255))


def tokyo_tower(p, cx, base, h, col=(255, 112, 36), dark=(150, 45, 20)):
    """Tokyo Tower lit orange: splayed lattice legs, main deck, top deck, antenna."""
    w = h * .42
    legs = [(cx - w / 2, base), (cx - w * .09, base - h * .62), (cx - w * .05, base - h * .82), (cx + w * .05, base - h * .82), (cx + w * .09, base - h * .62), (cx + w / 2, base),
            (cx + w * .34, base), (cx, base - h * .3), (cx - w * .34, base)]
    p.poly(legs, col + (255,))
    for k in range(9):
        t0, t1 = k / 9 * .62, (k + 1) / 9 * .62
        hw0 = w / 2 * (1 - t0 / .62) + w * .09 * (t0 / .62)
        hw1 = w / 2 * (1 - t1 / .62) + w * .09 * (t1 / .62)
        for sgn in (-1, 1):
            p.line([(cx + sgn * hw0, base - h * t0), (cx + sgn * hw1 * .55, base - h * t1)], dark + (255,), .9)
    p.rect(cx - w * .17, base - h * .64, cx + w * .17, base - h * .58, (255, 236, 196, 255))
    p.rect(cx - w * .08, base - h * .845, cx + w * .08, base - h * .81, (255, 236, 196, 255))
    p.poly([(cx - w * .03, base - h * .845), (cx + w * .03, base - h * .845), (cx + w * .008, base - h), (cx - w * .008, base - h)], (250, 250, 250, 255))


def skytree(p, cx, base, h, col=(214, 230, 255)):
    """Tokyo Skytree: very tall and slender, two ring decks, a long spire."""
    w = h * .085
    p.poly([(cx - w / 2, base), (cx + w / 2, base), (cx + w * .16, base - h * .78), (cx - w * .16, base - h * .78)], col + (255,))
    p.rect(cx - w * .4, base - h * .56, cx + w * .4, base - h * .52, (120, 170, 255, 255))
    p.rect(cx - w * .28, base - h * .74, cx + w * .28, base - h * .715, (120, 170, 255, 255))
    p.poly([(cx - w * .08, base - h * .78), (cx + w * .08, base - h * .78), (cx + w * .02, base - h), (cx - w * .02, base - h)], col + (255,))
    for k in range(10):
        t = k / 10 * .5
        hw = w / 2 * (1 - t / .78) + w * .16 * (t / .78)
        p.line([(cx - hw, base - h * t), (cx + hw * .9, base - h * (t + .05))], (150, 180, 230, 255), .7)


def lagos_towers(p, rng, x0, x1, base, scale, body, dim=1.0):
    """Lekki / Eko skyline: the Civic Centre's rounded glass tower, NECOM House's tall mast, mid-rise blocks."""
    x = x0
    specs = [(.9, 'step'), (1.25, 'mast'), (.7, None), (1.0, 'round'), (.8, None), (1.45, 'mast'), (.6, None), (1.1, 'round'), (.75, 'step')]
    i = 0
    while x < x1:
        hk, top = specs[i % len(specs)]
        w = rng.randint(34, 58) * scale
        h = (90 + rng.randint(0, 40)) * hk * scale
        if top == 'round':
            p.ell(x, base - h - w * .45, x + w, base - h + w * .45, fill=body)
            tower_block(p, rng, x, base, w, h, body, lit=.5, win=(4 * scale, 5 * scale), step=(8 * scale, 10 * scale), warm=.35, dim=dim)
        else:
            tower_block(p, rng, x, base, w, h, body, lit=.45, win=(4 * scale, 5 * scale), step=(8 * scale, 10 * scale), warm=.55, top=top, dim=dim)
        x += w + rng.randint(-6, 10) * scale
        i += 1


def bridge(p, x0, x1, y, s, deck=(30, 26, 40), lamp=(255, 214, 140)):
    """The Third Mainland Bridge: a long low deck on piers over the lagoon, its lamps and traffic."""
    p.rect(x0, y, x1, y + 5 * s, deck + (255,))
    for xx in np.arange(x0 + 8 * s, x1, 34 * s):
        p.rect(xx, y + 5 * s, xx + 4 * s, y + 22 * s, deck + (255,))
    for xx in np.arange(x0 + 4 * s, x1, 26 * s):
        p.rect(xx, y - 9 * s, xx + 1.2 * s, y, (60, 55, 70, 255))
        p.ell(xx - 1.6 * s, y - 11 * s, xx + 2.8 * s, y - 7 * s, fill=lamp + (255,))
    rng = random.Random(7)
    for xx in np.arange(x0 + 3 * s, x1 - 10 * s, 7 * s):
        if rng.random() < .55:
            c = (255, 245, 220) if rng.random() < .5 else (255, 70, 60)
            p.rect(xx, y + 1 * s, xx + 4 * s, y + 2.6 * s, c + (255,))


def palm(p, x, base, h, col, lean=.15, fronds=9):
    """A coconut palm silhouette."""
    pts = []
    for i in range(13):
        t = i / 12
        pts.append((x + math.sin(t * 1.4) * h * lean, base - t * h))
    for i in range(12):
        w = 5 * (1 - i / 12) + 2.2
        p.line([pts[i], pts[i + 1]], col, w * h / 160)
    tx, ty = pts[-1]
    for k in range(fronds):
        # Fronds fan out from the crown and droop under their own weight.
        a = math.radians(-205 + k * 230 / (fronds - 1))
        L = h * (.26 + .08 * ((k * 5) % 3) / 2)
        droop = .35 + .9 * abs(math.cos(a)) ** 2
        spine = [(tx + math.cos(a) * L * t, ty + math.sin(a) * L * t * .7 + droop * L * t * t) for t in np.linspace(0, 1, 14)]
        left, right = [], []
        for i in range(len(spine) - 1):
            (x0, y0), (x1, y1) = spine[i], spine[i + 1]
            nx, ny = -(y1 - y0), x1 - x0
            n = math.hypot(nx, ny) or 1
            t = i / (len(spine) - 1)
            wd = h * .02 * math.sin(math.pi * min(1, t * 1.1 + .1))
            left.append((x0 + nx / n * wd, y0 + ny / n * wd))
            right.append((x0 - nx / n * wd, y0 - ny / n * wd))
        p.poly(left + [spine[-1]] + right[::-1], col)
    p.ell(tx - h * .03, ty - h * .015, tx + h * .03, ty + h * .035, fill=col)


def danfo(p, x, base, w):
    """A yellow Lagos danfo bus, side view, with its two black stripes."""
    h = w * .42
    Y = (246, 196, 28, 255)
    p.poly([(x, base - h * .25), (x + w * .04, base - h), (x + w * .8, base - h), (x + w * .97, base - h * .55), (x + w, base - h * .25), (x + w, base - h * .12), (x, base - h * .12)], Y)
    p.rect(x, base - h * .38, x + w, base - h * .31, (25, 22, 20, 255))
    p.rect(x, base - h * .24, x + w, base - h * .2, (25, 22, 20, 255))
    for k in range(4):
        wx = x + w * (.07 + k * .17)
        p.rect(wx, base - h * .9, wx + w * .14, base - h * .5, (40, 52, 66, 255))
    p.poly([(x + w * .8, base - h * .9), (x + w * .9, base - h * .55), (x + w * .76, base - h * .55), (x + w * .76, base - h * .9)], (52, 66, 82, 255))
    for wx in (x + w * .2, x + w * .78):
        p.ell(wx - h * .19, base - h * .3, wx + h * .19, base + h * .08, fill=(20, 18, 18, 255))
        p.ell(wx - h * .08, base - h * .19, wx + h * .08, base - h * .03, fill=(150, 150, 150, 255))
    p.rect(x + w * .965, base - h * .45, x + w, base - h * .36, (255, 240, 190, 255))


def lantern(p, cx, top, r, body=(214, 32, 30), txt='祭'):
    """A red paper chochin lantern, lit from inside."""
    p.rect(cx - 1, top - 14, cx + 1, top, (30, 20, 20, 255))
    p.rect(cx - r * .55, top, cx + r * .55, top + r * .2, (28, 22, 22, 255))
    p.ell(cx - r, top + r * .1, cx + r, top + r * 2.5, fill=body + (255,))
    p.ell(cx - r * .6, top + r * .5, cx + r * .6, top + r * 2.1, fill=mix(body, (255, 190, 90), .45) + (255,))
    for k in range(1, 6):
        yy = top + r * .1 + k * r * 2.4 / 6
        hw = r * math.sqrt(max(0, 1 - ((yy - (top + r * 1.3)) / (r * 1.2)) ** 2))
        p.line([(cx - hw, yy), (cx + hw, yy)], mix(body, (60, 0, 0), .45) + (255,), .8)
    p.rect(cx - r * .55, top + r * 2.4, cx + r * .55, top + r * 2.62, (28, 22, 22, 255))
    if txt:
        p.text((cx, top + r * 1.32), txt, CJK, r * 1.05, (30, 10, 10, 255))


def hanok_roofs(p, x0, x1, base, h, tile=(40, 42, 52), wall=(90, 70, 58), lit=(255, 205, 130)):
    """A row of hanok houses: pale walls, warm paper windows, dark tiled roofs with upturned eaves."""
    x = x0
    while x < x1:
        w = h * 2.3
        p.rect(x + w * .1, base - h * .55, x + w * .9, base, wall + (255,))
        for k in range(3):
            wx = x + w * (.2 + k * .22)
            p.rect(wx, base - h * .45, wx + w * .14, base - h * .15, lit + (255,))
            p.line([(wx + w * .07, base - h * .45), (wx + w * .07, base - h * .15)], wall + (255,), .8)
        pts = [(x - w * .08, base - h * .78)]
        for i in range(21):
            t = i / 20
            pts.append((x + t * w, base - h * .62 - h * .32 * min(1, math.sin(t * math.pi) * 2.2) + h * .03 - h * .16 * (abs(t - .5) * 2) ** 8))
        pts += [(x + w * 1.08, base - h * .78), (x + w * .95, base - h * .55), (x + w * .05, base - h * .55)]
        p.poly(pts, tile + (255,))
        for k in range(1, 12):
            tx = x + w * k / 12
            p.line([(tx, base - h * .56), (tx, base - h * .62 - h * .28 * min(1, math.sin(k / 12 * math.pi) * 2.2))], mix(tile, (110, 110, 125), .35) + (255,), .7)
        x += w * .98


def neon_sign(w, h, lines, frame=None, bg=None, vertical=False):
    """A neon sign: lines = [(text, font, size, colour, (cx, cy))]. Glowing tubes with a pale core."""
    p = Pic(w, h)
    if bg:
        p.rect(*bg[0], bg[1])
    tubes = Pic(w, h)
    for text, font, size, col, (cx, cy) in lines:
        tubes.text((cx, cy), text, font, size, col + (255,), stroke=size * .05, stroke_fill=col + (255,))
    if frame:
        (fx0, fy0, fx1, fy1), fcol = frame
        tubes.d.rounded_rectangle([fx0 * SS, fy0 * SS, fx1 * SS, fy1 * SS], radius=10 * SS, outline=fcol + (255,), width=4 * SS)
    halo = Pic(w, h)
    halo.im = tubes.im.filter(ImageFilter.GaussianBlur(9 * SS))
    halo.im.putalpha(halo.im.getchannel('A').point(lambda v: min(255, int(v * 1.6))))
    core = Pic(w, h)
    for text, font, size, col, (cx, cy) in lines:
        core.text((cx, cy), text, font, size, mix(col, (255, 255, 255), .7) + (255,))
    if frame:
        core.d.rounded_rectangle([(fx0 + 1) * SS, (fy0 + 1) * SS, (fx1 - 1) * SS, (fy1 - 1) * SS], radius=10 * SS, outline=mix(fcol, (255, 255, 255), .6) + (255,), width=int(1.6 * SS))
    p.paste(halo)
    p.paste(tubes)
    p.paste(core)
    return p


def masked(pic_img, mask):
    """Keeps a picture only where mask (L image, same size) allows."""
    a = ImageChops.multiply(pic_img.getchannel('A'), mask)
    pic_img.putalpha(a)
    return pic_img


# ---------------------------------------------------------------- the rooms
def boardroom_window(city):
    """The boardroom's floor-to-ceiling glass: the city at night, behind the room's own mullions."""
    wall, (wx, wy, ww, wh) = room_layer('label-boardroom', 'Wall')
    X0, Y0, X1, Y1 = 1078, 160, 1920, 648
    W, H = X1 - X0, Y1 - Y0
    a = np.array(wall.convert('RGB')).astype(int)[Y0:Y1, X0:X1]
    # The glass is the deep-blue part; frames, mullions and the soffit stay as the room drew them.
    dark_neutral = (a.max(2) < 26) & (a[:, :, 2] - a[:, :, 0] < 6)
    colfrac = dark_neutral[150:].mean(0)
    keep = np.zeros_like(dark_neutral)
    keep[:, colfrac > .8] = True
    keep[:6, :] = True
    glass = Image.fromarray(np.where(keep, 0, 255).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(.6))
    rng = random.Random(city + 'board')
    sky = {'seoul': [(0, (3, 4, 16)), (.6, (12, 12, 44)), (1, (26, 22, 70))],
           'tokyo': [(0, (4, 3, 14)), (.6, (16, 12, 44)), (1, (44, 24, 70))],
           'lagos': [(0, (6, 4, 18)), (.55, (26, 14, 48)), (1, (64, 30, 62))]}[city]
    p = Pic(W, H)
    p.im = vgrad(W * SS, H * SS, sky)
    p.d = ImageDraw.Draw(p.im)
    far = (22, 24, 56, 255)
    body = (7, 8, 20, 255)
    if city == 'seoul':
        x = -10
        while x < W:
            w = rng.randint(40, 70)
            tower_block(p, rng, x, H, w, rng.randint(150, 230), far, lit=.25, dim=.45)
            x += w + 4
        nam = Pic(W, H)
        namsan(nam, 250, H - 120, 1.0, (14, 16, 40, 255))
        nam.glow(3, .8)
        p.paste(nam)
        lt = Pic(W, H)
        lotte(lt, 680, H - 40, 380, 64, (18, 22, 52, 255))
        lt.glow(2, .6)
        p.paste(lt)
        x = -8
        for i in range(10):
            w = rng.randint(58, 86)
            if i % 3 == 1:
                apartment_slab(p, rng, x, H, w + 30, rng.randint(150, 200), body, str(101 + i))
                w += 30
            else:
                tower_block(p, rng, x, H, w, rng.randint(120, 260), body, top=rng.choice([None, 'step']))
            if rng.random() < .4:
                church_cross(p, x + w / 2, H - 290 + rng.randint(0, 30), .9)
            x += w + rng.randint(4, 16)
        sign = neon_sign(160, 60, [('서울', CJK, 40, (255, 80, 150), (80, 30))])
        p.paste(sign, 530, H - 300)
    elif city == 'tokyo':
        x = -10
        while x < W:
            w = rng.randint(36, 60)
            tower_block(p, rng, x, H, w, rng.randint(160, 260), far, lit=.25, dim=.45)
            x += w + 3
        st = Pic(W, H)
        skytree(st, 700, H - 60, 400)
        st.glow(4, 1.0)
        p.paste(st)
        tt = Pic(W, H)
        tokyo_tower(tt, 300, H - 70, 300)
        tt.glow(6, 1.2)
        p.paste(tt)
        x = -6
        for i in range(12):
            w = rng.randint(46, 80)
            h = rng.randint(110, 230)
            tower_block(p, rng, x, H, w, h, body, top=rng.choice([None, None, 'mast']), warm=.5)
            p.ell(x + w / 2 - 2, H - h - 6, x + w / 2 + 2, H - h - 2, fill=(255, 50, 40, 255))
            x += w + rng.randint(3, 10)
        sign = neon_sign(70, 150, [('東', CJK, 46, (255, 70, 90), (35, 42)), ('京', CJK, 46, (255, 70, 90), (35, 104))])
        p.paste(sign, 470, H - 270)
    else:
        # Lagos: the lagoon with the Third Mainland Bridge across it, the Lekki towers on the far shore.
        water = vgrad(W * SS, 120 * SS, [(0, (40, 22, 56)), (1, (8, 6, 20))])
        p.im.alpha_composite(water, (0, (H - 120) * SS))
        far_l = Pic(W, H)
        lagos_towers(far_l, rng, -10, W, H - 118, .8, (28, 22, 54, 255), dim=.5)
        p.paste(far_l)
        near = Pic(W, H)
        lagos_towers(near, rng, 20, W - 40, H - 118, 1.25, body)
        p.paste(near)
        # Light trails reflected in the water.
        refl = Pic(W, H)
        for xx in range(0, W, 9):
            if rng.random() < .5:
                ry = H - 112 + rng.randint(0, 40)
                refl.rect(xx, ry, xx + rng.randint(4, 16), ry + 2, rng.choice(WARM) + (120,))
        refl.glow(2, .8)
        p.paste(refl)
        br = Pic(W, H)
        bridge(br, -5, W + 5, H - 70, 1.3)
        br.glow(3, 1.0)
        p.paste(br)
        sign = neon_sign(130, 56, [('EKO', LATIN, 40, (60, 230, 120), (65, 28))])
        p.paste(sign, 560, H - 360)
    img = masked(p.out(), glass)
    return img, X0, Y0


def jet_windows(city):
    """The jet's five portholes: the city at dusk below the wing, inside each ring."""
    wall, _ = room_layer('jet-cabin', 'Wall')
    X0, Y0, X1, Y1 = 440, 430, 1780, 540
    W, H = X1 - X0, Y1 - Y0
    a = np.array(wall.convert('RGB')).astype(int)[Y0:Y1, X0:X1]
    yy, xx = np.mgrid[0:H, 0:W]
    mask = np.zeros((H, W), bool)
    glassy = (a[:, :, 2] - a[:, :, 0] >= -5) & (a.sum(2) > 420) & (a.sum(2) < 662)
    for cx in (509, 810, 1110, 1412, 1711):
        e = ((xx - (cx - X0)) / 49.0) ** 2 + ((yy - (515 - Y0)) / 46.0) ** 2 <= 1
        mask |= e & glassy
    m = Image.fromarray((mask * 255).astype(np.uint8), 'L').filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.7))
    rng = random.Random(city + 'jet')
    p = Pic(W, H)
    sky = {'seoul': [(0, (92, 110, 170)), (.55, (230, 150, 150)), (1, (250, 196, 150))],
           'tokyo': [(0, (80, 96, 160)), (.55, (232, 140, 140)), (1, (252, 186, 140))],
           'lagos': [(0, (110, 120, 170)), (.5, (246, 160, 110)), (1, (255, 206, 130))]}[city]
    p.im = vgrad(W * SS, H * SS, sky)
    p.d = ImageDraw.Draw(p.im)
    ground = (46, 40, 66, 255)
    base = H - 6
    for i, cx in enumerate((509, 810, 1110, 1412, 1711)):
        lx = cx - X0
        q = Pic(W, H)
        for k in range(12):
            bx = lx - 60 + k * 10 + rng.randint(-2, 2)
            tower_block(q, rng, bx, base + 4, 8 + rng.randint(0, 4), rng.randint(12, 36), ground, lit=.6, win=(2, 2), step=(4, 5), dim=.8)
        if city == 'seoul' and i in (1, 3):
            namsan(q, lx + (8 if i == 1 else -10), base + 2, .32, ground, tower_col=(120, 110, 200))
        if city == 'seoul' and i == 2:
            lotte(q, lx + 6, base + 4, 74, 13, ground)
        if city == 'tokyo' and i in (1, 3):
            tokyo_tower(q, lx + (6 if i == 1 else -8), base + 2, 52)
        if city == 'tokyo' and i == 2:
            skytree(q, lx + 4, base + 4, 84)
        if city == 'lagos':
            if i in (0, 2, 4):
                bridge(q, lx - 60, lx + 60, base - 4, .45)
            if i in (1, 3):
                palm(q, lx - 20, base + 4, 34, (40, 34, 50, 255))
                palm(q, lx + 22, base + 4, 28, (40, 34, 50, 255), lean=-.2)
        p.paste(q)
    img = masked(p.out(), m)
    return img, X0, Y0


def yacht_skyline(city):
    """The yacht's horizon: the city's skyline in the sunset haze, sat on the waterline."""
    X0, Y0, X1, Y1 = 960, 230, 1860, 452
    W, H = X1 - X0, Y1 - Y0
    rng = random.Random(city + 'yacht')
    base = 446 - Y0
    p = Pic(W, H)
    far, near = (150, 96, 92, 255), (82, 58, 62, 255)
    if city == 'seoul':
        namsan(p, 240, base, .55, far, tower_col=(168, 112, 104))
        x = 380
        while x < W - 20:
            w = rng.randint(22, 40)
            if rng.random() < .35:
                apartment_slab(p, rng, x, base, w + 14, rng.randint(40, 70), near, '', dim=.6)
                w += 14
            else:
                tower_block(p, rng, x, base, w, rng.randint(40, 110), near, lit=.35, win=(3, 3), step=(6, 7), dim=.6)
            x += w + rng.randint(1, 6)
        lotte(p, 640, base, 190, 30, near)
    elif city == 'tokyo':
        skytree(p, 700, base, 210, col=(120, 82, 86))
        x = 60
        while x < W - 20:
            w = rng.randint(18, 36)
            tower_block(p, rng, x, base, w, rng.randint(30, 100), near if x > 200 else far, lit=.35, win=(3, 3), step=(6, 7), dim=.6)
            x += w + rng.randint(1, 5)
        tokyo_tower(p, 330, base - 30, 150, col=(255, 110, 50), dark=(130, 50, 30))
    else:
        lagos_towers(p, rng, 120, W - 30, base, .75, near, dim=.6)
        bridge(p, 0, W, base - 8, .7, deck=(70, 50, 56))
        for px, ph in ((60, 70), (96, 56), (W - 20, 64)):
            palm(p, px, base + 2, ph, (70, 48, 54, 255))
    p.glow(1.5, .6)
    img = p.out()
    # Into the haze: fade the silhouettes toward the sky at their tops.
    arr = np.array(img).astype(np.float32)
    fade = np.clip((np.arange(H)[:, None] - (base - 200)) / 200.0, .55, 1.0)
    arr[:, :, 3] *= fade
    return Image.fromarray(arr.astype(np.uint8), 'RGBA'), X0, Y0


def rooftop_view(city):
    """The rooftop's skyline: a landmark added among its towers (and Namsan's tower painted out away from Seoul)."""
    wall, _ = room_layer('rooftop', 'Wall')
    X0, Y0, X1, Y1 = 330, 120, 1700, 600
    W, H = X1 - X0, Y1 - Y0
    p = Pic(W, H)
    if city != 'seoul':
        # Paint N Seoul Tower out of the hills: the same rows from just left of it, feathered in.
        src = wall.crop((1568, 286, 1608, 356))
        patch = Image.new('RGBA', (40, 70))
        patch.paste(src)
        fm = Image.new('L', (40, 70), 0)
        ImageDraw.Draw(fm).rectangle([6, 4, 34, 66], fill=255)
        fm = fm.filter(ImageFilter.GaussianBlur(3))
        patch.putalpha(fm)
        pp = Pic(W, H)
        pp.im.alpha_composite(patch.resize((40 * SS, 70 * SS), Image.LANCZOS), ((1608 - X0) * SS, (286 - Y0) * SS))
        p.paste(pp)
    rng = random.Random(city + 'roof')
    dusk = (34, 22, 44, 255)
    lm = Pic(W, H)
    if city == 'seoul':
        lotte(lm, 420, 470 - Y0 + 20, 300, 46, (74, 52, 84, 255), light=(255, 200, 160))
    elif city == 'tokyo':
        tokyo_tower(lm, 1150 - X0, 452 - Y0, 230)
        skytree(lm, 1490 - X0, 400 - Y0, 220, col=(200, 214, 245))
    else:
        bridge(lm, 980 - X0, 1700 - X0, 528 - Y0, 1.0, deck=(36, 26, 40))
    lm.glow(3, .9)
    p.paste(lm)
    return p.out(), X0, Y0


def rooftop_decor(city):
    """Something local on the rooftop's right-hand wall: a hangul neon, a pair of lanterns, a palm."""
    if city == 'seoul':
        s = neon_sign(90, 300, [('루', CJK, 52, (90, 210, 255), (45, 50)), ('프', CJK, 52, (90, 210, 255), (45, 120)), ('탑', CJK, 52, (90, 210, 255), (45, 190))],
                      frame=((10, 8, 80, 236), (255, 90, 170)))
        return s.out(), 1790, 110
    if city == 'tokyo':
        p = Pic(200, 230)
        lantern(p, 60, 30, 34, txt='祭')
        lantern(p, 145, 52, 30, txt='東')
        p.glow(10, .9)
        return p.out(), 1712, 70
    p = Pic(300, 560)
    # A palm in the right-hand planter.
    palm(p, 190, 556, 340, (24, 30, 22, 255), lean=-.3)
    return p.out(), 1640, 70


def street_vista(city):
    """The street's far end, past the brick wall: the city's own skyline and shopfronts."""
    wall, _ = room_layer('street', 'Wall')
    X0, Y0, X1, Y1 = 1683, 0, 1920, 490
    W, H = X1 - X0, Y1 - Y0
    a = np.array(wall.convert('RGB')).astype(int)
    top, mid = tuple(a[4, 1760]), tuple(a[200, 1760])
    rng = random.Random(city + 'street')
    p = Pic(W, H)
    p.im = vgrad(W * SS, H * SS, [(0, top), (.42, mid), (.75, (238, 150, 110)), (1, (60, 40, 60))])
    p.d = ImageDraw.Draw(p.im)
    far = (96, 74, 110, 255)
    body = (54, 38, 52, 255)
    base = H - 6
    if city == 'seoul':
        namsan(p, 120, 330, .62, far, tower_col=(150, 120, 200))
        lotte(p, 200, 300, 220, 34, far, light=(255, 190, 150))
        hanok_roofs(p, -20, W + 20, base, 60, wall=(120, 94, 76))
        for i, (sx, txt, col) in enumerate(((30, '노래방', (90, 210, 255)), (150, '치킨', (255, 80, 140)))):
            s = neon_sign(46, 160, [(ch, CJK, 30, col, (23, 26 + k * 40)) for k, ch in enumerate(txt)], frame=((4, 4, 42, 30 + len(txt) * 40), col))
            p.paste(s, sx, base - 300)
            p.rect(sx + 22, base - 140 + len(txt) * 40 - 160 + 30, sx + 24, base - 60, (40, 30, 40, 255))
    elif city == 'tokyo':
        skytree(p, 170, 330, 300, col=(200, 196, 230))
        x = -6
        while x < W:
            w = rng.randint(34, 50)
            h = rng.randint(150, 260)
            tower_block(p, rng, x, base, w, h, body, lit=.55)
            s = neon_sign(30, 120, [(ch, CJK, 22, rng.choice([(255, 80, 120), (80, 220, 255), (255, 200, 70)]), (15, 18 + k * 28)) for k, ch in enumerate(rng.choice(['カラオケ', 'ラーメン', '居酒屋']))])
            p.paste(s, x + w - 22, base - h + 16)
            x += w + 2
        for lx in (40, 100, 160, 210):
            lantern(p, lx, base - 110, 12, txt='')
    else:
        lagos_towers(p, rng, -10, W, 330, .85, far, dim=.6)
        for i in range(3):
            x = -4 + i * 84
            h = rng.randint(70, 110)
            tower_block(p, rng, x, base, 80, h, body, lit=.6, step=(12, 16), win=(7, 9))
            p.rect(x, base - h - 4, x + 82, base - h + 6, (36, 120, 70, 255))
        palm(p, 40, base - 10, 210, (34, 30, 30, 255))
        palm(p, 205, base - 10, 180, (34, 30, 30, 255), lean=-.2)
        danfo(p, 40, base - 4, 170)
    # The street's own lamps, where the room's are, so their poles meet.
    for lx in (1727, 1892):
        x = lx - X0
        p.rect(x - 2.5, base - 120, x + 2.5, H, (22, 20, 24, 255))
        p.ell(x - 9, base - 142, x + 9, base - 118, fill=(255, 210, 120, 255))
    g = Pic(W, H)
    g.paste(p)
    img = g.out()
    # Hide its edge against the brick: the brick wall's own pixels stay on top.
    m = Image.new('L', (W, H), 255)
    ImageDraw.Draw(m).rectangle([0, 0, 1, H], fill=0)
    return masked(img, m.filter(ImageFilter.GaussianBlur(.8))), X0, Y0


def club_door_sign(city):
    """A blade sign beside the club door."""
    if city == 'seoul':
        s = neon_sign(110, 380, [(ch, CJK, 58, (255, 70, 160), (55, 70 + k * 80)) for k, ch in enumerate('클럽밤')] + [('SEOUL', LATIN, 18, (110, 220, 255), (55, 340))],
                      frame=((8, 10, 102, 366), (110, 220, 255)), bg=((10, 12, 100, 364), (24, 10, 30, 230)))
        return s.out(), 545, 200
    if city == 'tokyo':
        p = Pic(330, 420)
        s = neon_sign(100, 340, [(ch, CJK, 56, (255, 210, 80), (50, 64 + k * 78)) for k, ch in enumerate('夜遊び')] + [('TOKYO', LATIN, 16, (255, 90, 120), (50, 316))],
                      frame=((8, 10, 92, 330), (255, 90, 120)), bg=((10, 12, 90, 328), (20, 8, 16, 230)))
        p.paste(s, 115, 40)
        l = Pic(330, 420)
        lantern(l, 50, 60, 30, txt='祭')
        lantern(l, 280, 60, 30, txt='祭')
        l.glow(10, .9)
        p.paste(l)
        return p.out(), 440, 180
    s = neon_sign(110, 370, [(ch, LATIN, 64, (60, 235, 120), (55, 66 + k * 84)) for k, ch in enumerate('EKO')] + [('LAGOS', LATIN, 18, (255, 255, 255), (55, 336))],
                  frame=((8, 10, 102, 356), (255, 255, 255)), bg=((10, 12, 100, 354), (8, 26, 16, 230)))
    return s.out(), 545, 200


def courthouse_banners(city):
    """The courthouse's two banners in the city's colours, keeping their seal and the light on their folds."""
    wall, _ = room_layer('courthouse-steps', 'Wall')
    out = []
    for side, (bx0, bx1) in (('left', (418, 553)), ('right', (1369, 1488))):
        by0, by1 = 0, 322
        crop = wall.crop((bx0, by0, bx1, by1))
        a = np.array(crop.convert('RGB')).astype(np.float32)
        lum = a.mean(2)
        ref = np.median(lum[150:300])
        shade = np.clip(lum / max(ref, 1), .55, 1.35)[:, :, None]
        W, H = bx1 - bx0, by1 - by0
        p = Pic(W, H)
        if city == 'seoul':
            p.rect(0, 0, W, H, (238, 234, 226, 255))
            p.text((W / 2, 180), '법', CJK, W * .46, (30, 32, 40, 255))
            p.text((W / 2, 245), '원', CJK, W * .46, (30, 32, 40, 255))
            p.rect(0, H - 10, W, H, (196, 36, 50, 255))
            p.rect(0, H - 18, W, H - 12, (0, 72, 160, 255))
        elif city == 'tokyo':
            p.rect(0, 0, W, H, (34, 38, 82, 255))
            for k, ch in enumerate('裁判所'):
                p.text((W / 2, 168 + k * 52), ch, CJK, W * .38, (244, 240, 230, 255))
            p.rect(0, H - 12, W, H, (196, 30, 40, 255))
        else:
            p.rect(0, 0, W, H, (0, 135, 81, 255))
            p.rect(W / 3, 0, W * 2 / 3, H, (246, 246, 240, 255))
        img = np.array(p.out()).astype(np.float32)
        img[:, :, :3] = np.clip(img[:, :, :3] * shade, 0, 255)
        # Keep the original seal (the round badge near the top) and the banner's own outline.
        orig = np.array(crop).astype(np.float32)
        yy, xx = np.mgrid[0:H, 0:W]
        sm = ((xx - W / 2) ** 2 + (yy - 66) ** 2) <= 47 ** 2
        img[sm] = orig[sm]
        bannerish = (np.abs(a[:, :, 0] - a[:, :, 2]) > 30)
        bannerish = np.array(Image.fromarray((bannerish * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
        img[:, :, 3] = np.where(bannerish | sm, 255, 0)
        out.append((Image.fromarray(img.astype(np.uint8), 'RGBA'), bx0, by0, side))
    return out


def lobby_sign(city):
    """A neon of the city on the lobby's pink wall, between the plaques and the slats."""
    if city == 'seoul':
        p = Pic(420, 300)
        t = Pic(420, 300)
        namsan(t, 120, 300, 1.45, (0, 0, 0, 0), tower_col=(110, 220, 255))
        t.glow(5, 1.0)
        p.paste(t)
        s = neon_sign(420, 300, [('서울', CJK, 84, (255, 80, 160), (300, 130)), ('SEOUL', LATIN, 30, (110, 220, 255), (300, 215))])
        p.paste(s)
        return p.out(), 900, 140
    if city == 'tokyo':
        p = Pic(420, 300)
        t = Pic(420, 300)
        tokyo_tower(t, 120, 290, 270)
        t.glow(6, 1.0)
        p.paste(t)
        s = neon_sign(420, 300, [('東京', CJK, 70, (255, 70, 100), (290, 130)), ('TOKYO', LATIN, 30, (110, 220, 255), (290, 210))])
        p.paste(s)
        return p.out(), 900, 140
    p = Pic(420, 300)
    s = neon_sign(420, 300, [('EKO', LATIN, 96, (60, 235, 120), (250, 140)), ('LAGOS', LATIN, 30, (255, 255, 255), (250, 222))])
    pl = Pic(420, 300)
    palm(pl, 80, 296, 280, (60, 235, 120, 255), lean=.1)
    pl.glow(6, 1.0)
    p.paste(pl)
    p.paste(s)
    return p.out(), 900, 140


# ---------------------------------------------------------------- write
def save(img, path):
    """Small files: a 256-colour palette, except the window views, whose sky gradients a palette would band."""
    if os.path.basename(path).split('.')[0].endswith(('window', 'windows', 'vista')):
        img.save(path, optimize=True)
    else:
        img.quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(path, optimize=True)


def build(city):
    os.makedirs(os.path.join(OUT, city), exist_ok=True)
    rooms = {}

    def add(room, thing, img, x, y, under=True, front=False):
        bb = img.getchannel('A').getbbox()
        if not bb:
            return
        img = img.crop(bb)
        x, y = x + bb[0], y + bb[1]
        name = f'{room}-{thing}'
        save(img, os.path.join(OUT, city, name + '.png'))
        rooms.setdefault(room, []).append({'name': f'{city} {thing}', 'file': name + '.png', 'x': x, 'y': y, 'width': img.width, 'height': img.height, 'under': under, 'front': front})

    add('label-boardroom', 'window', *boardroom_window(city))
    add('label-lobby', 'neon', *lobby_sign(city))
    add('jet-cabin', 'windows', *jet_windows(city))
    add('yacht-deck', 'skyline', *yacht_skyline(city))
    add('rooftop', 'skyline', *rooftop_view(city))
    img, x, y = rooftop_decor(city)
    add('rooftop', 'decor', img, x, y)
    add('street', 'vista', *street_vista(city))
    add('club-door', 'sign', *club_door_sign(city))
    for img, x, y, side in courthouse_banners(city):
        add('courthouse-steps', f'banner-{side}', img, x, y)
    return rooms


def emit_ts(city, rooms):
    lines = [f"// {city.capitalize()}'s own dressing for the shared rooms. Generated by scripts/city-dress/build-seoul-tokyo-lagos.py;",
             '// see ../city-dress.ts for how swap and props are drawn.',
             "import type {LocationId} from '../../../location-assets';",
             "import type {CityDress} from '../city-dress';",
             '',
             f'export const {city.upper()}:Partial<Record<LocationId,CityDress>>={{']
    for room, props in rooms.items():
        lines.append(f" '{room}':{{props:[")
        for pr in props:
            flags = (',under:true' if pr['under'] else '') + (',front:true' if pr['front'] else '')
            lines.append(f"  {{name:'{pr['name']}',source:require('../../../../assets/scene/city/{city}/{pr['file']}'),x:{pr['x']},y:{pr['y']},width:{pr['width']},height:{pr['height']}{flags}}},")
        lines.append(' ]},')
    lines.append('};')
    os.makedirs(TS, exist_ok=True)
    open(os.path.join(TS, city + '.ts'), 'w').write('\n'.join(lines) + '\n')


if __name__ == '__main__':
    for city in (sys.argv[1:] or ['seoul', 'tokyo', 'lagos']):
        rooms = build(city)
        emit_ts(city, rooms)
        print(city, {r: [p['file'] for p in ps] for r, ps in rooms.items()})
