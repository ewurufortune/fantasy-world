"""Paints the per-city room dressing for Poppywood, New York and Atlanta (src/classic/places/city-dress/<city>.ts).

Run: python3 scripts/city-dress/build-poppywood-newyork-atlanta.py [city ...]
Writes assets/scene/city/<city>/<room>-<thing>.png. Each picture sits in its room's 1920 × 1080 world pixels at the
box printed by this script (the same numbers are in the city's .ts file). The rooms' own layers are read from
assets/scene/locations to match colours and to cut the window frames out of the views.
"""
import math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from paint_kit import Canvas, rgb, mix, tower, palm, trees, ridge, hill, text_mask, sign_letters, FONT, SERIF

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LOC = os.path.join(ROOT, 'assets', 'scene', 'locations')
OUT = os.path.join(ROOT, 'assets', 'scene', 'city')
BOXES = {}


def room(name, layer):
    return np.asarray(Image.open(os.path.join(LOC, name, layer)).convert('RGB'), np.float32) / 255


def save(cv, city, file, x, y, colors=None):
    os.makedirs(os.path.join(OUT, city), exist_ok=True)
    p = os.path.join(OUT, city, file)
    cv.save(p, colors)
    BOXES[(city, file)] = (x, y, cv.w, cv.h)
    print(f'{city}/{file}: x {x} y {y} w {cv.w} h {cv.h}  {os.path.getsize(p) // 1024} KB')


def jitter_row(rng, x0, x1, wmin, wmax, hmin, hmax, kinds=('box',), gap=(0, 6)):
    out, x = [], x0
    while x < x1:
        w = rng.uniform(wmin, wmax)
        out.append((kinds[rng.integers(len(kinds))], x, w, rng.uniform(hmin, hmax)))
        x += w + rng.uniform(*gap)
    return out


# ======================================================================================================
# Label boardroom: the night view through the floor-to-ceiling window (flat style, like the room).
# ======================================================================================================
BX, BY, BW, BH = 1079, 158, 841, 490
MULLIONS = [(1062, 1081), (1420, 1443), (1778, 1803)]


def boardroom(city, rng):
    cv = Canvas(BW, BH)
    cv.paint(np.ones((BH, BW), np.float32), cv.vgrad([(0, (1, 2, 14)), (.5, (4, 4, 26)), (1, (22, 14, 50))]))
    far, body = (16, 15, 38), (12, 13, 30)
    lit_c = ('#f2c98e', '#c8dcef')
    W = dict(win=(22, 26), dot=10, flat=True, win_cols=lit_c)
    LIT = .5
    if city == 'newyork':
        for k, x, w, h in jitter_row(rng, -10, BW, 40, 90, 120, 300, gap=(-10, 4)):
            tower(cv, rng, k, x, BH, w, h, far, flat=True)
        tower(cv, rng, 'stepped', 520, BH, 150, 430, body, lit=LIT, **W)
        tower(cv, rng, 'crown', 190, BH, 105, 380, body, lit=LIT, **W)
        for k, x, w, h in [('box', -20, 120, 250), ('slant', 95, 95, 300), ('box', 300, 110, 230), ('spire', 400, 105, 300),
                           ('box', 680, 90, 270), ('slant', 760, 100, 210)]:
            tower(cv, rng, k, x, BH, w, h, body, lit=LIT, **W)
        for k, x, w, h in jitter_row(rng, -10, BW, 50, 80, 70, 140, gap=(0, 3)):
            tower(cv, rng, k, x, BH, w, h, (3, 3, 9), lit=LIT, **W)
    elif city == 'poppywood':
        ys = ridge(BW, rng, 360, 120, ((.6, 1), (1.7, .35)), phase=1.2)
        hill(cv, ys, (13, 11, 34))
        hill(cv, ridge(BW, rng, 410, 60, ((1.1, 1), (2.3, .3))), (8, 7, 24))
        # searchlights from a premiere on the studio lot
        for bx, ang in [(330, -.32), (360, .22)]:
            def beam(d, s, bx=bx, ang=ang):
                tx = bx + math.sin(ang) * 520
                d.polygon([(bx * s, 470 * s), ((tx - 26) * s, -20 * s), ((tx + 26) * s, -20 * s)], fill=255)
            g = Canvas(BW, BH); g.paint(g.mask(beam), (170, 170, 230)); g.blur(6)
            cv.paint(g.a[..., 3] * cv.vgrad([(0, (0, 0, 0)), (1, (1, 1, 1))])[..., 0] * .22, (190, 190, 240))
        idx = np.arange(9)
        lx = 384 + idx * 26  # inside the middle pane, clear of the towers
        ly = [ys[int(min(BW - 1, x))] + 34 for x in lx]
        sign_letters(cv, 'POPPYWOOD', lx, ly, 28, (196, 194, 214))
        for k, x, w, h in [('round', 90, 70, 250), ('box', 160, 80, 200), ('spire', 250, 75, 230), ('slant', 620, 90, 170),
                           ('box', 700, 70, 140)]:
            tower(cv, rng, k, x, BH, w, h, body, lit=LIT, **W)
        for k, x, w, h in jitter_row(rng, -10, BW, 70, 130, 40, 80, kinds=('arch', 'box'), gap=(4, 14)):
            tower(cv, rng, k, x, BH, w, h, (3, 3, 9), lit=.25, **W)
        for x, h, ln in [(40, 330, .1), (300, 280, -.12), (745, 300, .08), (810, 340, -.1)]:
            palm(cv, x, BH, h, (2, 2, 6), lean=ln, frond_len=70)
    else:  # atlanta
        for k, x, w, h in jitter_row(rng, -10, BW, 40, 80, 90, 210, gap=(10, 40)):
            tower(cv, rng, k, x, BH, w, h, far, flat=True)
        tower(cv, rng, 'pyramid', 380, BH, 120, 430, body, lit=LIT, **W)
        # the gold mast glows
        g = Canvas(BW, BH)
        g.paint(g.poly_mask([(432, BH - 430 * .9 + 2), (440, BH - 430), (448, BH - 430 * .9 + 2), (488, BH - 430 * .76),
                             (392, BH - 430 * .76)]), (240, 180, 70))
        cv.over(g); g.blur(10); cv.paint(g.a[..., 3] * .8, (255, 190, 80))
        for k, x, w, h in [('round', 140, 90, 280), ('slant', 240, 100, 330), ('spire', 560, 95, 300), ('box', 670, 110, 240),
                           ('box', 20, 100, 200)]:
            tower(cv, rng, k, x, BH, w, h, body, lit=LIT, **W)
        trees(cv, rng, 0, BW, BH, 34, (3, 10, 8), rows=2)
    # cut the window frames back out
    for a, b in MULLIONS:
        cv.a[:, max(0, a - BX):max(0, b - BX)] = 0
    cv.a[:4, :, 3] *= np.linspace(0, 1, 4)[:, None]
    save(cv, city, 'label-boardroom-window.png', BX, BY, colors=96)


# ======================================================================================================
# Rooftop: the sunset skyline behind the railing.
# ======================================================================================================
RX, RY, RW, RH = 205, 150, 1520, 296
SUN = (1232 - RX, 362 - RY)


def rooftop(city, rng):
    orig = room('rooftop', 'layer-4.png')[RY:RY + RH, RX:RX + RW]
    cv = Canvas(RW, RH)
    # sky: the room's own sky colours per row, warming to the horizon
    # clouds: the room's own clear sky to the right of the sun, mirrored back and forth across
    src = orig[:, 1320 - RX:1700 - RX]
    n = src.shape[1]
    idx = np.arange(RW) % (2 * n)
    idx = np.where(idx < n, idx, 2 * n - 1 - idx)
    tiled = src[:, idx]
    cut = 340 - RY
    hz = rgb((236, 118, 72))
    rows = tiled.mean(axis=1)
    grad = np.empty((RH, 3), np.float32)
    for y in range(RH):
        t = np.clip((y - cut) / (RH - cut), 0, 1)
        grad[y] = rows[min(y, cut)] * (1 - t) + hz * t
    k = np.clip((np.arange(RH) - (cut - 40)) / 40, 0, 1)[:, None, None]
    sky = tiled * (1 - k) + grad[:, None, :] * k
    # keep the original sky at the very top so the seam disappears
    ramp = np.clip((np.arange(RH) - 6) / 26, 0, 1)[:, None, None]
    sky = orig * (1 - ramp) + sky * ramp
    left = 1000 - RX
    sm = np.ones((RH, RW), np.float32)
    sm[:, left:] = np.clip(1 - (np.arange(RW - left) / 80), 0, 1)[None, :]
    sm[:6] = 0
    sm[6:32] *= np.linspace(0, 1, 26)[:, None]
    cv.paint(sm, sky)
    B = RH  # base row
    rim, sunside = (255, 150, 96), 1
    def layer(spec, body, lit, win, glow=.0, rimc=rim):
        for k, x, w, h in spec:
            tower(cv, rng, k, x, B, w, h, body, lit=lit, win=win, dot=2.2, rim=rimc, rim_side=sunside, glow=glow,
                  win_cols=('#ffcf8a', '#ffe6b8', '#cfe0ff'))
    FAR, MID, NEAR, FRONT = (110, 62, 88), (70, 44, 72), (44, 30, 54), (28, 20, 36)
    if city == 'newyork':
        layer(jitter_row(rng, 900, RW, 30, 60, 30, 70, gap=(0, 4)), FAR, .2, (7, 9))  # across the river
        layer(jitter_row(rng, -10, 980, 40, 80, 120, 210, kinds=('box', 'slant', 'spire'), gap=(-6, 6)), MID, .3, (8, 10))
        layer([('stepped', 330, 120, 268), ('crown', 600, 80, 240), ('taper', 40, 110, 262), ('box', 170, 90, 200),
               ('spire', 470, 80, 205), ('box', 720, 100, 180), ('slant', 850, 80, 150)], NEAR, .4, (7, 9), .5)
        layer(jitter_row(rng, -10, 1000, 60, 110, 40, 100, gap=(0, 3)), FRONT, .45, (7, 8), .6)
    elif city == 'poppywood':
        ys = ridge(RW, rng, 245, 85, ((.55, 1), (1.6, .3), (3.1, .1)), phase=2.2)
        ys = np.maximum(ys, 205 + 15 * np.cos((np.arange(RW) - SUN[0]) / 90))  # keep the sun clear
        hill(cv, ys, (128, 66, 86))
        hill(cv, ridge(RW, rng, 268, 55, ((1.1, 1), (2.7, .3))), (88, 48, 70))
        lx = 1180 + np.arange(9) * 26 - 300
        sign_letters(cv, 'POPPYWOOD', lx, [ys[int(x)] + 34 for x in lx], 24, (246, 222, 210))
        layer([('round', 210, 60, 210), ('box', 280, 70, 170), ('spire', 360, 60, 190), ('slant', 430, 70, 150),
               ('box', 120, 70, 130), ('box', 510, 80, 110)], NEAR, .4, (7, 9), .5)
        layer(jitter_row(rng, -10, RW, 70, 130, 30, 55, kinds=('arch', 'box', 'gable'), gap=(4, 20)), FRONT, .35, (8, 8), .6)
        for x in [30, 90, 610, 700, 760, 1050, 1340, 1460]:
            palm(cv, x, B, rng.uniform(150, 210), (24, 14, 26), lean=rng.uniform(-.12, .12), frond_len=42)
    else:  # atlanta
        stone = [(1240 - RX + 230 + i, 0) for i in range(1)]
        # Stone Mountain on the horizon
        xs = np.arange(RW)
        sm_y = B - 95 * np.sqrt(np.clip(1 - ((xs - 1260) / 230.0) ** 2, 0, 1)) * (1 - .1 * ((xs - 1260) / 230.0))
        hill(cv, np.minimum(sm_y, B - 35 + 8 * np.sin(xs / 70)), (118, 64, 84))
        layer(jitter_row(rng, 60, 900, 40, 80, 80, 160, kinds=('box', 'slant'), gap=(8, 40)), FAR, .25, (8, 10))
        layer([('pyramid', 420, 92, 272), ('round', 250, 64, 200), ('slant', 320, 80, 225), ('spire', 540, 75, 210),
               ('box', 630, 90, 170), ('box', 150, 70, 150)], NEAR, .4, (7, 9), .5)
        g = Canvas(RW, RH)  # gold mast
        g.paint(g.poly_mask([(462, B - 245), (466, B - 272), (470, B - 245), (500, B - 207), (432, B - 207)]), (250, 196, 96))
        cv.over(g)
        trees(cv, rng, -20, RW + 20, B, 26, (22, 32, 26), (78, 64, 52), rows=3)
    haze = np.clip((np.arange(RH) - (RH - 70)) / 70, 0, 1)[:, None] ** 1.5 * np.ones((1, RW))
    cv.paint(haze * (cv.a[..., 3] > 0) * .35, (220, 120, 90))
    cv.grain(rng, .01)
    save(cv, city, 'rooftop-skyline.png', RX, RY, colors=192)


# ======================================================================================================
# Yacht deck: what's on the horizon (replaces the islands).
# ======================================================================================================
YX, YY, YW, YH = 0, 300, 1420, 146
YSUN = (560, 352 - YY)


def yacht(city, rng):
    cv = Canvas(YW, YH)
    B = 142  # the horizon is at y 442
    haze = (176, 120, 112)
    def layer(spec, body, lit=.12, win=(6, 7)):
        for k, x, w, h in spec:
            tower(cv, rng, k, x, B, w, h, body, lit=lit, win=win, dot=1.6, win_cols=('#ffe1b0',), shade=mix(body, haze, .4))
    sun_ok = lambda x, w: not (x < YSUN[0] + 40 and x + w > YSUN[0] - 40)
    if city == 'newyork':
        spec = [s for s in jitter_row(rng, 20, 1250, 14, 30, 25, 62, kinds=('box', 'slant', 'spire'), gap=(-3, 3))]
        spec = [s if sun_ok(s[1], s[2]) else (s[0], s[1], s[2], min(s[3], 48)) for s in spec]
        layer([(k, x, w, h * .7) for k, x, w, h in jitter_row(rng, 0, 1300, 18, 30, 15, 40, gap=(-2, 2))], (150, 98, 104), .05)
        layer(spec, (110, 72, 88))
        layer([('stepped', 330, 34, 98), ('taper', 820, 30, 108), ('crown', 420, 22, 86)], (98, 62, 80))
        hill(cv, np.full(YW, B - 8.0), (96, 62, 74), 0, B + 1)
        # bridge to the left
        def bridge(d, s):
            for tx in (1080, 1240):
                d.rectangle([(tx - 3) * s, (B - 70) * s, (tx + 3) * s, B * s], fill=255)
            for i in range(160):
                x = 1080 + i
                y = B - 70 + 52 * (1 - ((i - 80) / 80) ** 2)
                d.rectangle([x * s, y * s, (x + 1) * s, (y + 1.5) * s], fill=255)
            d.rectangle([1000 * s, (B - 20) * s, 1330 * s, (B - 17) * s], fill=255)
        cv.paint(cv.mask(bridge), (96, 62, 74))
        # torch statue on her island
        cv.paint(cv.poly_mask([(150, B - 6), (156, B - 30), (154, B - 44), (157, B - 52), (159, B - 44), (160, B - 30),
                               (166, B - 6)]), (100, 64, 78))
        hill(cv, np.full(240, B - 8.0), (96, 62, 74), 60, B + 1)
    elif city == 'poppywood':
        ys = ridge(YW, rng, B - 24, 64, ((.9, 1), (2.6, .45), (5.3, .18), (11, .06)), phase=.4)
        ys = np.maximum(ys, B - 62 + 40 * np.exp(-((np.arange(YW) - YSUN[0]) / 80) ** 2))
        ys[1200:] = np.maximum(ys[1200:], np.linspace(ys[1200], B + 2, YW - 1200))
        hill(cv, ys, (132, 84, 96), 0, B + 1)
        hill(cv, ridge(YW, rng, B - 8, 26, ((1.7, 1), (4.1, .3)))[:1250], (104, 66, 82), 0, B + 1)
        lx = 260 + np.arange(9) * 12
        sign_letters(cv, 'POPPYWOOD', lx, [ys[int(x)] + 16 for x in lx], 11, (238, 212, 200))
        layer(jitter_row(rng, 650, 1150, 14, 26, 10, 28, kinds=('box', 'arch'), gap=(2, 10)), (110, 70, 86), .2)
        for x in rng.uniform(40, 1200, 14):
            palm(cv, x, B, rng.uniform(26, 40), (96, 60, 76), lean=rng.uniform(-.15, .15), frond_len=8, width=1.5)
    else:  # atlanta: a lake shore, the skyline far off over the trees
        layer([('pyramid', 700, 18, 70), ('round', 660, 12, 48), ('slant', 730, 16, 56), ('box', 760, 18, 40),
               ('spire', 620, 14, 44), ('box', 600, 16, 32)], (150, 100, 110), .1)
        trees(cv, rng, -10, 1300, B, 14, (92, 70, 74), (120, 92, 92), rows=2)
        cv.a[:, 1290:, 3] *= np.clip(1 - (np.arange(YW - 1290) / 30), 0, 1)[None, :]
    # lights on the water line
    for x in rng.uniform(0, 1200, 40):
        cv.paint(cv.mask(lambda d, s, x=x: d.ellipse([(x - 1) * s, (B - 3) * s, (x + 1) * s, (B - 1) * s], fill=255)), '#fff2cc')
    save(cv, city, 'yacht-deck-horizon.png', YX, YY)


# ======================================================================================================
# Jet cabin: the city from the air in each window.
# ======================================================================================================
JX, JY, JW, JH = 455, 440, 1310, 100
PORTS = [510, 810, 1110, 1410, 1710]


def jet(city, rng):
    orig = room('jet-cabin', 'layer-3.png')[JY:JY + JH, JX:JX + JW]
    r, g, b = orig[..., 0], orig[..., 1], orig[..., 2]
    glass = ((b - r) > -0.012) & (b > .55)
    # only inside the window ovals
    yy, xx = np.mgrid[0:JH, 0:JW]
    inside = np.zeros_like(glass)
    for cx in PORTS:
        inside |= (((xx + JX - cx) / 46.0) ** 2 + ((yy + JY - 505) / 64.0) ** 2) < 1
    m = (glass & inside).astype(np.float32)
    # soften: grow by one pixel and blur
    mi = Image.fromarray((m * 255).astype(np.uint8)).filter(__import__('PIL.ImageFilter', fromlist=['x']).MaxFilter(3))
    mi = mi.filter(__import__('PIL.ImageFilter', fromlist=['x']).GaussianBlur(.8))
    m = np.minimum(np.asarray(mi, np.float32) / 255, inside.astype(np.float32))
    view = Canvas(JW, JH)
    if city == 'newyork':
        view.paint(np.ones((JH, JW), np.float32), (92, 112, 130))  # river
        def isl(d, s):
            d.polygon([(0, 20 * s), (JW * s, -10 * s), (JW * s, 80 * s), (0, 110 * s)], fill=255)
        im = view.mask(isl); view.paint(im, (150, 146, 140))
        # street grid and rooftops
        for i in range(400):
            x, y = rng.uniform(0, JW), rng.uniform(0, JH)
            w, h = rng.uniform(5, 12), rng.uniform(5, 12)
            c = mix((120, 116, 112), (196, 190, 180), rng.random())
            view.paint(view.mask(lambda d, s, x=x, y=y, w=w, h=h: d.rectangle([x * s, y * s, (x + w) * s, (y + h) * s], fill=255)) * im, c)
        for x in range(0, JW, 60):
            view.paint(view.poly_mask([(x + 40, 0), (x + 30, JH), (x + 33, JH), (x + 43, 0)]) * im, (232, 196, 72), .5)
        view.paint(view.poly_mask([(300, 10), (520, 0), (500, 100), (280, 108)]) * im, (90, 140, 80))  # the park
    elif city == 'poppywood':
        view.paint(np.ones((JH, JW), np.float32), view.vgrad([(0, (176, 150, 112)), (1, (150, 138, 96))]))
        for k in range(4):
            ys = ridge(JW, rng, 30 + k * 22, 26, ((1.3 + k * .4, 1), (3, .3)))
            hill(view, ys, mix((160, 142, 100), (110, 124, 80), k / 3))
        for i in range(120):
            x, y = rng.uniform(0, JW), rng.uniform(50, JH)
            view.paint(view.mask(lambda d, s, x=x, y=y: d.rectangle([x * s, y * s, (x + 7) * s, (y + 5) * s], fill=255)),
                       (226, 218, 204))
        for i in range(30):  # pools
            x, y = rng.uniform(0, JW), rng.uniform(50, JH)
            view.paint(view.mask(lambda d, s, x=x, y=y: d.ellipse([x * s, y * s, (x + 4) * s, (y + 2.5) * s], fill=255)), (80, 190, 220))
        sign_letters(view, 'POPPYWOOD', 860 + np.arange(9) * 8, np.full(9, 34.0), 9, (250, 250, 250))
    else:  # atlanta: a forest of a city
        view.paint(np.ones((JH, JW), np.float32), (58, 92, 52))
        for i in range(900):
            x, y, rr = rng.uniform(0, JW), rng.uniform(0, JH), rng.uniform(3, 7)
            c = mix((40, 76, 40), (98, 136, 70), rng.random())
            view.paint(view.mask(lambda d, s, x=x, y=y, rr=rr: d.ellipse([(x - rr) * s, (y - rr) * s, (x + rr) * s, (y + rr) * s], fill=255)), c)
        for cx in [700, 1110, 1400]:
            for i in range(14):
                x, y = cx + rng.normal(0, 30), rng.uniform(20, 90)
                view.paint(view.mask(lambda d, s, x=x, y=y: d.rectangle([x * s, y * s, (x + 9) * s, (y + 9) * s], fill=255)),
                           mix((150, 156, 160), (210, 210, 206), rng.random()))
        view.paint(view.poly_mask([(0, 60), (JW, 40), (JW, 46), (0, 66)]), (170, 166, 160))  # the highway
    # a little haze and a cloud wisp, as from altitude
    view.paint(np.ones((JH, JW), np.float32), (214, 226, 240), .28)
    for cx in PORTS:
        wisp = Canvas(JW, JH)
        wisp.paint(wisp.mask(lambda d, s, cx=cx: d.ellipse([(cx - JX - 60) * s, (rng.uniform(5, 70)) * s, (cx - JX + 20) * s, (rng.uniform(75, 95)) * s], fill=255)), (246, 248, 252))
        wisp.blur(9)
        view.paint(wisp.a[..., 3] * .55, (246, 248, 252))
    view.blur(.6)
    view.a[..., 3] = m
    save(view, city, 'jet-cabin-windows.png', JX, JY)


# ======================================================================================================
# Street (outside the club): the view down the block on the right.
# ======================================================================================================
SX, SY, SW, SH = 1683, 0, 237, 480


def street(city, rng):
    orig = room('street', 'layer-2.png')
    cv = Canvas(SW, SH)
    sky = orig[0:300, 1700:1840].mean(axis=1)  # the room's own sky, row by row
    rows = np.concatenate([sky, np.repeat(sky[-1:], SH - 300, 0)])
    cv.paint(np.ones((SH, SW), np.float32), np.broadcast_to(rows[:, None, :], (SH, SW, 3)).copy())
    B = 470
    def lamp(x):
        cv.paint(cv.poly_mask([(x - 2, B), (x - 2, B - 150), (x + 2, B - 150), (x + 2, B)]), (24, 18, 22))
        g = Canvas(SW, SH)
        g.paint(g.mask(lambda d, s: d.ellipse([(x - 8) * s, (B - 170) * s, (x + 8) * s, (B - 150) * s], fill=255)), (255, 214, 140))
        cv.over(g); g.blur(10); cv.paint(g.a[..., 3] * .9, (255, 190, 110))
    win = dict(dot=4, win_cols=('#ffc77a',))
    if city == 'poppywood':
        ys = ridge(SW, rng, 270, 70, ((.6, 1),), phase=1.0)
        hill(cv, ys, (124, 70, 96))
        sign_letters(cv, 'POPPY', 20 + np.arange(5) * 18, [ys[20 + i * 18] + 22 for i in range(5)], 18, (246, 226, 214))
        for k, x, w, h in [('box', 20, 70, 130), ('box', 95, 60, 105), ('gable', 150, 70, 120)]:
            tower(cv, rng, k, x, B - 20, w, h, (160, 96, 92), lit=.5, win=(14, 18), shade=(214, 140, 118), **win)
        for x, h in [(10, 330), (70, 300), (135, 280), (200, 310)]:
            palm(cv, x, B, h, (30, 22, 34), lean=.04, frond_len=46, width=5)
        lamp(46); lamp(206)
    elif city == 'newyork':
        # The room's own view down the block is already New York: add a yellow cab at the kerb.
        cab = Canvas(96, 46)
        Bc = 40
        cab.paint(cab.mask(lambda d, s: d.ellipse([4 * s, (Bc - 4) * s, 92 * s, (Bc + 5) * s], fill=255)), (10, 8, 12), .55)
        body = cab.poly_mask([(6, Bc), (6, Bc - 14), (20, Bc - 16), (31, Bc - 28), (66, Bc - 28), (76, Bc - 16), (90, Bc - 13), (90, Bc)])
        cab.paint(body, cab.vgrad([(0, (255, 212, 70)), (.6, (236, 170, 40)), (1, (150, 96, 24))], Bc - 28, Bc))
        cab.paint(cab.poly_mask([(33, Bc - 25), (47, Bc - 25), (47, Bc - 16), (24, Bc - 16)]), (54, 48, 66))
        cab.paint(cab.poly_mask([(51, Bc - 25), (64, Bc - 25), (72, Bc - 16), (51, Bc - 16)]), (54, 48, 66))
        cab.paint(cab.poly_mask([(40, Bc - 33), (56, Bc - 33), (56, Bc - 28), (40, Bc - 28)]), (255, 244, 210))
        cab.paint(cab.poly_mask([(6, Bc - 9), (90, Bc - 9), (90, Bc - 7), (6, Bc - 7)]), (30, 24, 20), .6)
        cab.paint(cab.mask(lambda d, s: d.ellipse([84 * s, (Bc - 13) * s, 91 * s, (Bc - 8) * s], fill=255)), (255, 240, 200))
        for wx in (22, 74):
            cab.paint(cab.mask(lambda d, s, wx=wx: d.ellipse([(wx - 8) * s, (Bc - 8) * s, (wx + 8) * s, (Bc + 6) * s], fill=255)), (16, 12, 14))
            cab.paint(cab.mask(lambda d, s, wx=wx: d.ellipse([(wx - 3) * s, (Bc - 3) * s, (wx + 3) * s, (Bc + 1) * s], fill=255)), (120, 110, 110))
        save(cab, city, 'street-cab.png', 1790, 452)
        return
    else:  # atlanta
        for k, x, w, h in [('pyramid', 110, 60, 400), ('round', 40, 52, 300), ('slant', 170, 60, 330)]:
            tower(cv, rng, k, x, B - 40, w, h, (96, 76, 110), lit=.25, win=(10, 13), shade=(150, 116, 140), **win)
        cv.paint(cv.poly_mask([(137, B - 40 - 360), (140, B - 440), (143, B - 40 - 360), (164, B - 40 - 304), (116, B - 40 - 304)]), (240, 190, 100))
        for k, x, w, h in [('box', 0, 80, 150), ('gable', 84, 70, 130), ('box', 158, 80, 160)]:
            tower(cv, rng, k, x, B, w, h, (120, 64, 54), lit=.5, win=(16, 22), shade=(160, 94, 78), **win)
        trees(cv, rng, -10, SW + 10, B, 22, (34, 58, 36), (70, 92, 56), rows=2)
        lamp(46); lamp(206)
    cv.a[B + 2:, :, 3] = 0
    cv.grain(rng, .01)
    save(cv, city, 'street-view.png', SX, SY, colors=160)


# ======================================================================================================
# Label lobby: a framed print of the city between the plaques and the slats.
# ======================================================================================================
LX, LY, LW, LH = 905, 186, 370, 290


def lobby(city, rng):
    cv = Canvas(LW + 16, LH + 16)
    sh = cv.mask(lambda d, s: d.rectangle([10 * s, 12 * s, (LW + 8) * s, (LH + 12) * s], fill=255))
    g = Canvas(cv.w, cv.h); g.paint(sh, (60, 30, 30)); g.blur(6)
    cv.paint(g.a[..., 3] * .45, (70, 36, 36))
    frame = cv.mask(lambda d, s: d.rectangle([4 * s, 4 * s, (LW + 4) * s, (LH + 4) * s], fill=255))
    cv.paint(frame, (44, 36, 36))
    cv.paint(cv.mask(lambda d, s: d.rectangle([12 * s, 12 * s, (LW - 4) * s, (LH - 4) * s], fill=255)), (240, 234, 226))
    art = Canvas(LW - 56, LH - 76)
    W, H = art.w, art.h
    if city == 'poppywood':
        art.paint(np.ones((H, W), np.float32), art.vgrad([(0, (255, 170, 120)), (1, (255, 214, 150))]))
        art.paint(art.mask(lambda d, s: d.ellipse([(W * .62) * s, 40 * s, (W * .62 + 70) * s, 110 * s], fill=255)), (255, 236, 190))
        ys = ridge(W, rng, 140, 60, ((.7, 1),), phase=1.5)
        hill(art, ys, (190, 90, 96))
        lx = 40 + np.arange(9) * 22
        sign_letters(art, 'POPPYWOOD', lx, [ys[int(x)] + 24 for x in lx], 20, (255, 250, 240))
        hill(art, ridge(W, rng, 190, 30, ((1.2, 1),)), (120, 50, 76))
        for x in (30, 230, 270):
            palm(art, x, H, 170, (60, 24, 50), lean=.08, frond_len=40, width=5)
        label = 'POPPYWOOD'
    elif city == 'newyork':
        art.paint(np.ones((H, W), np.float32), art.vgrad([(0, (30, 46, 92)), (1, (240, 140, 96))]))
        for k, x, w, h in [('box', 0, 40, 90), ('crown', 40, 34, 170), ('box', 76, 40, 110), ('stepped', 120, 60, 200),
                           ('box', 182, 36, 100), ('taper', 220, 44, 190), ('box', 266, 48, 80)]:
            tower(art, rng, k, x, H, w, h, (26, 26, 52), lit=.35, win=(7, 9), dot=3, win_cols=('#ffd690',), flat=True)
        label = 'NEW YORK'
    else:
        art.paint(np.ones((H, W), np.float32), (250, 226, 196))
        for k, x, w, h in [('box', 20, 30, 70), ('round', 52, 26, 90), ('pyramid', 82, 34, 130), ('slant', 120, 30, 96),
                           ('box', 214, 34, 80), ('spire', 250, 26, 100)]:
            tower(art, rng, k, x, H, w, h, (86, 120, 92), flat=True)
        # a big peach
        cxy, rr = (W * .55, H * .46), 62
        art.paint(art.mask(lambda d, s: d.ellipse([(cxy[0] - rr) * s, (cxy[1] - rr) * s, (cxy[0] + rr) * s, (cxy[1] + rr * .95) * s], fill=255)),
                  art.vgrad([(0, (255, 170, 110)), (1, (236, 96, 70))], cxy[1] - rr, cxy[1] + rr))
        art.paint(art.mask(lambda d, s: d.arc([(cxy[0] - 24) * s, (cxy[1] - rr) * s, (cxy[0] + 34) * s, (cxy[1] + rr * .9) * s], 200, 300, fill=255, width=4 * s)), (210, 86, 66))
        art.paint(art.poly_mask([(cxy[0], cxy[1] - rr + 4), (cxy[0] + 40, cxy[1] - rr - 26), (cxy[0] + 66, cxy[1] - rr - 18), (cxy[0] + 30, cxy[1] - rr + 2)]), (74, 140, 70))
        label = 'ATLANTA'
    cv.over(art, 40, 40)
    cv.paint(text_mask(cv, label, (LW + 8) / 2, LH - 14, 17, anchor='ms', spacing=4), (60, 48, 46))
    save(cv, city, 'label-lobby-print.png', LX - 4, LY - 4)


# ======================================================================================================
# Courthouse steps: the city's seal on the two banners (the room ships with Poppywood's).
# ======================================================================================================
SEALS = [(437, 14, 112), (1374, 14, 112)]  # x, y, size


def courthouse(city, rng):
    if city == 'poppywood':
        return
    orig = room('courthouse-steps', 'layer-4.png')
    name, est = {'newyork': ('NEW YORK', 'EST. 1625'), 'atlanta': ('ATLANTA', 'EST. 1847')}[city]
    for i, (x, y, n) in enumerate(SEALS):
        cv = Canvas(n, n)
        crop = orig[y:y + n, x:x + n]
        cv.a[..., :3] = crop
        cx = cy = n / 2
        ring = Canvas(n, n)
        band = ring.mask(lambda d, s: d.ellipse([12.5 * s, 12.5 * s, (n - 12.5) * s, (n - 12.5) * s], fill=255)) - \
            ring.mask(lambda d, s: d.ellipse([23 * s, 23 * s, (n - 23) * s, (n - 23) * s], fill=255))
        banner = orig[y + n + 20, x + 4]
        cv.a[..., 3] = 0
        cv.paint(np.clip(band, 0, 1), banner)
        gold = (214, 182, 112)
        from PIL import ImageFont
        f = ImageFont.truetype(SERIF, 7 * 3)
        def arc_text(txt, r, a0, a1, flip):
            def draw(d, s):
                for k, ch in enumerate(txt):
                    a = a0 + (a1 - a0) * (k / max(1, len(txt) - 1))
                    px, py = cx + r * math.cos(a), cy + r * math.sin(a)
                    tile = Image.new('L', (40 * 3, 40 * 3), 0)
                    from PIL import ImageDraw
                    ImageDraw.Draw(tile).text((60, 60), ch, font=f, fill=255, anchor='mm')
                    rot = math.degrees(-(a + math.pi / 2)) + (180 if flip else 0)
                    tile = tile.rotate(rot, resample=Image.BICUBIC)
                    d.bitmap((px * s - 60, py * s - 60), tile, fill=255)
            return cv.mask(draw)
        cv.paint(arc_text(name, n / 2 - 18, math.pi * 1.3, math.pi * 1.7, False), gold)
        cv.paint(arc_text(est, n / 2 - 18, math.pi * .64, math.pi * .36, True), gold)
        cv.a[..., 3] = np.clip(cv.a[..., 3] * 1.0, 0, 1)
        save(cv, city, f'courthouse-steps-seal-{i + 1}.png', x, y)


# ======================================================================================================
# Club door (flat): neon in the brick above the windows.
# ======================================================================================================
def neon(cv, m, color, core=(255, 255, 255)):
    g = Canvas(cv.w, cv.h); g.paint(m, color); g.blur(7)
    cv.paint(np.clip(g.a[..., 3] * 1.6, 0, 1), color, .8)
    cv.paint(m, color)
    thin = Canvas(cv.w, cv.h); thin.paint(m, core);
    cv.paint(np.clip(m - .5, 0, 1) * 2, mix(color, core, .6))


def club_door(city, rng):
    k = 1.4
    W, H = int(300 * k), int(130 * k)
    a, b = Canvas(W, H), Canvas(W, H)
    P = lambda pts: [(x * k, y * k) for x, y in pts]
    line = lambda cv, pts, wd=6, closed=False: cv.mask(lambda d, s: d.line([(x * s, y * s) for x, y in P(pts + (pts[:1] if closed else []))], fill=255, width=int(wd * k * s), joint='curve'))
    def circle(cv, x0, y0, x1, y1, wd=6):
        return cv.mask(lambda d, s: d.ellipse([x0 * k * s, y0 * k * s, x1 * k * s, y1 * k * s], outline=255, width=int(wd * k * s)))
    def fruit(cv, color, leaf=(90, 240, 120), apple=False):
        n = 48
        pts = []
        for i in range(n):
            t = 2 * math.pi * i / n
            r = 44 * (1 - (.18 * max(0, math.cos(t + math.pi / 2)) ** 6 if apple else 0))
            x = 150 + r * math.cos(t) * (1.05 if apple else 1)
            y = 72 + r * math.sin(t) * (.95 if apple else 1)
            if apple and math.sin(t) < 0:
                y += 10 * max(0, 1 - abs(math.cos(t)) * 2.4)  # the dip at the top
            pts.append((x, y))
        neon(cv, line(cv, pts, closed=True), color)
        if not apple:
            neon(cv, cv.mask(lambda d, s: d.arc([126 * k * s, 30 * k * s, 176 * k * s, 112 * k * s], 200, 300, fill=255, width=int(5 * k * s))), color)
        neon(cv, line(cv, [(150, 34), (158, 18), (163, 8)]), (180, 120, 70))
        neon(cv, line(cv, [(160, 22), (176, 12), (190, 16), (174, 26), (160, 22)]), leaf)
    if city == 'poppywood':
        star = [(150 + (52 if j % 2 == 0 else 22) * math.cos(-math.pi / 2 + j * math.pi / 5),
                 68 + (52 if j % 2 == 0 else 22) * math.sin(-math.pi / 2 + j * math.pi / 5)) for j in range(10)]
        neon(a, line(a, star, closed=True), (255, 200, 90))
        neon(b, text_mask(b, 'POPPYWOOD', W / 2, 82 * k, 40 * k, anchor='ms'), (255, 110, 190))
    elif city == 'newyork':
        fruit(a, (255, 60, 80), apple=True)
        neon(b, text_mask(b, 'NEW YORK', W / 2, 82 * k, 40 * k, anchor='ms'), (90, 200, 255))
    else:
        fruit(a, (255, 140, 80))
        neon(b, text_mask(b, 'ATLANTA', W / 2, 82 * k, 40 * k, anchor='ms'), (255, 140, 80))
    save(a, city, 'club-door-neon.png', 252 - W // 2, 60)
    save(b, city, 'club-door-name.png', 1668 - W // 2, 60)


ROOMS = [boardroom, rooftop, yacht, jet, street, lobby, courthouse, club_door]

if __name__ == '__main__':
    cities = sys.argv[1:] or ['poppywood', 'newyork', 'atlanta']
    for city in cities:
        for fn in ROOMS:
            fn(city, np.random.default_rng(sum(map(ord, city + fn.__name__))))
    if os.environ.get('BOXES'):
        import json
        json.dump({f'{c}/{f}': v for (c, f), v in BOXES.items()}, open(os.environ['BOXES'], 'w'), indent=1)
