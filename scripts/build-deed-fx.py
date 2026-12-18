# Draws the deed scenes' particle sprites (src/classic/deed-cinema/DeedFX.tsx) into assets/fx/deed:
#   python3 scripts/build-deed-fx.py
# Every sprite is white or self-coloured on transparency, drawn at 4x and scaled down for soft edges. The white ones
# (streak, swoosh, puff, star, ring, flake) are tinted in the scene, so one picture serves sparks, embers and magic.
from PIL import Image, ImageDraw, ImageFilter
import math, os

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'fx', 'deed')
os.makedirs(OUT, exist_ok=True)
K = 4


def save(img, name, size):
    img = img.resize(size, Image.LANCZOS)
    img.save(os.path.join(OUT, name + '.webp'), 'WEBP', lossless=True)


def streak():
    # A spark in flight: a bright head and a tail that fades, pointing right.
    w, h = 96 * K, 12 * K
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i in range(w):
        t = i / w
        a = int(255 * t ** 1.6)
        r = (h / 2) * (0.25 + 0.75 * t)
        d.ellipse([i - r * .2, h / 2 - r, i + r * .2, h / 2 + r], fill=(255, 255, 255, a))
    d.ellipse([w - h, 0, w, h], fill=(255, 255, 255, 255))
    save(img.filter(ImageFilter.GaussianBlur(K * .6)), 'streak', (96, 12))


def swoosh():
    # The smear a blade leaves for a frame or two: a crescent, thick and bright at the leading end, thin at the tail.
    w, h = 320 * K, 200 * K
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy, R = w * .5, h * 1.05, w * .48
    steps = 400
    for i in range(steps):
        t = i / steps
        ang = math.pi * (1.12 + .76 * t)
        x, y = cx + R * math.cos(ang), cy + R * math.sin(ang)
        thick = (4 + 40 * t ** 1.3) * K
        a = int(235 * t ** 1.2)
        d.ellipse([x - thick * .5, y - thick * .5, x + thick * .5, y + thick * .5], fill=(255, 255, 255, a))
    img = img.filter(ImageFilter.GaussianBlur(K * 2.5))
    save(img, 'swoosh', (320, 200))


def puff():
    # Dust or snow kicked up: overlapping soft blobs.
    s = 128 * K
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    blobs = [(.5, .55, .3), (.33, .6, .2), (.67, .6, .22), (.45, .4, .2), (.6, .42, .17)]
    for x, y, r in blobs:
        d.ellipse([(x - r) * s, (y - r) * s, (x + r) * s, (y + r) * s], fill=(255, 255, 255, 150))
    save(img.filter(ImageFilter.GaussianBlur(K * 6)), 'puff', (128, 128))


def star():
    # A four-pointed twinkle for magic and the gleam on a new blade.
    s = 96 * K
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = s / 2
    for ang in (0, math.pi / 2):
        pts = []
        for k in range(4):
            a = ang + k * math.pi / 2
            ln = c * (.98 if k % 2 == 0 else .98)
            wd = c * .07
            pts = [(c + math.cos(a) * ln, c + math.sin(a) * ln), (c + math.cos(a + math.pi / 2) * wd, c + math.sin(a + math.pi / 2) * wd),
                   (c, c), (c + math.cos(a - math.pi / 2) * wd, c + math.sin(a - math.pi / 2) * wd)]
            d.polygon(pts, fill=(255, 255, 255, 255))
    glow = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([c - s * .16, c - s * .16, c + s * .16, c + s * .16], fill=(255, 255, 255, 200))
    glow = glow.filter(ImageFilter.GaussianBlur(K * 5))
    img = Image.alpha_composite(glow, img.filter(ImageFilter.GaussianBlur(K * .7)))
    save(img, 'star', (96, 96))


def ring():
    # The shockwave of an impact: a thin ring that is brightest on its inside edge.
    s = 160 * K
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i in range(14):
        t = i / 13
        r = s * (.36 + .1 * t)
        d.ellipse([s / 2 - r, s / 2 - r, s / 2 + r, s / 2 + r], outline=(255, 255, 255, int(230 * (1 - t) ** 1.5)), width=K * 2)
    save(img.filter(ImageFilter.GaussianBlur(K * 1.2)), 'ring', (160, 160))


def coin():
    # A gold crown: rim, face, stamped crown and a highlight.
    s = 64 * K
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([2 * K, 2 * K, s - 2 * K, s - 2 * K], fill=(156, 104, 22, 255))
    d.ellipse([6 * K, 6 * K, s - 6 * K, s - 6 * K], fill=(236, 182, 58, 255))
    d.ellipse([12 * K, 12 * K, s - 12 * K, s - 12 * K], fill=(250, 208, 92, 255))
    c = s / 2
    crown = [(c - 12 * K, c + 8 * K), (c - 13 * K, c - 7 * K), (c - 6 * K, c), (c, c - 11 * K), (c + 6 * K, c), (c + 13 * K, c - 7 * K), (c + 12 * K, c + 8 * K)]
    d.polygon(crown, fill=(196, 140, 34, 255))
    d.ellipse([14 * K, 10 * K, 26 * K, 18 * K], fill=(255, 246, 210, 210))
    save(img, 'coin', (64, 64))


def chip():
    # A splinter of oak off the quintain or a shield.
    w, h = 40 * K, 12 * K
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.polygon([(0, h * .55), (w * .3, h * .1), (w, h * .35), (w * .85, h * .9), (w * .2, h)], fill=(150, 104, 58, 255))
    d.line([(w * .1, h * .55), (w * .9, h * .45)], fill=(196, 150, 96, 255), width=K * 2)
    save(img, 'chip', (40, 12))


def arrow():
    # The arrow that stays in the butt: an ash shaft, a steel head pointing right, red goose fletching and the nock.
    w, h = 120 * K, 16 * K
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = h / 2
    for side in (-1, 1):
        d.polygon([(4 * K, c), (10 * K, c + side * 7 * K), (30 * K, c + side * 6 * K), (34 * K, c)], fill=(186, 40, 32, 255))
        d.line([(10 * K, c + side * 5 * K), (31 * K, c + side * 4 * K)], fill=(232, 96, 72, 255), width=K)
    d.rectangle([2 * K, c - 2 * K, 106 * K, c + 2 * K], fill=(92, 60, 30, 255))
    d.line([(2 * K, c - 1.5 * K), (106 * K, c - 1.5 * K)], fill=(156, 112, 66, 255), width=K)
    d.rectangle([0, c - 2.5 * K, 3 * K, c + 2.5 * K], fill=(40, 26, 14, 255))
    d.polygon([(104 * K, c - 4.5 * K), (120 * K, c), (104 * K, c + 4.5 * K)], fill=(120, 124, 132, 255))
    d.line([(104 * K, c - 4 * K), (119 * K, c - .3 * K)], fill=(206, 210, 216, 255), width=K)
    save(img, 'arrow', (120, 16))


def flake():
    # A snowflake: six spokes with little branches.
    s = 48 * K
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = s / 2
    for k in range(6):
        a = k * math.pi / 3
        ex, ey = c + math.cos(a) * c * .9, c + math.sin(a) * c * .9
        d.line([(c, c), (ex, ey)], fill=(255, 255, 255, 255), width=K * 3)
        for f in (.5, .72):
            bx, by = c + math.cos(a) * c * .9 * f, c + math.sin(a) * c * .9 * f
            for side in (-1, 1):
                b = a + side * .7
                d.line([(bx, by), (bx + math.cos(b) * c * .22, by + math.sin(b) * c * .22)], fill=(255, 255, 255, 255), width=K * 2)
    save(img.filter(ImageFilter.GaussianBlur(K * .5)), 'flake', (48, 48))


def petal():
    # A rose petal for the processions and the crown of love and beauty.
    w, h = 40 * K, 28 * K
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([0, h * .1, w * .9, h * .95], fill=(196, 28, 58, 255))
    d.ellipse([w * .15, h * .2, w * .7, h * .6], fill=(232, 70, 96, 255))
    save(img.filter(ImageFilter.GaussianBlur(K * .8)), 'petal', (40, 28))


for fn in (streak, swoosh, puff, star, ring, coin, chip, arrow, flake, petal):
    fn()
print('Wrote', sorted(os.listdir(OUT)))
