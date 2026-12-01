"""Streamer Life's London: the street front at the top of every London place's screen, built in Blender.

  python3 scripts/blender-streamer/london_fronts.py -- [front ...] [--preview]     # default: every front

Each front writes assets/arrivals/sl_london/<place>.jpg (1800 x 1200) in the frame src/classic/places/entrance-plan.ts
expects (1200 x 800 art units, the pavement from row 446, the kerb at 600, the traffic lane at 706, the door at x 820),
and outputs/london-fronts/signs.json with the box round each front's built-in name; src/classic/cities/sl_london.tsx
reads both (StreamCityUI.fronts). Only the camera and frame maths come from scripts/blender/vice_entrances.py.

London as it is: York-stone paving and granite kerbs, double yellow lines, black heritage lamp posts, London stock and
red brick, white sash windows, black-painted shopfronts and lit fascias. Every place's name is built into its front.
"""
import json
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'blender'))
import bpy  # noqa: E402
import vice_entrances as E  # noqa: E402
import velour_lib as L  # noqa: E402
import waterfront_lib as V  # noqa: E402

ROOT = V.ROOT
OUT = os.path.join(ROOT, 'assets', 'arrivals', 'sl_london')
WORK = os.path.join(ROOT, 'outputs', 'london-fronts')
os.makedirs(OUT, exist_ok=True)
os.makedirs(WORK, exist_ok=True)
K, THETA, DOOR_X, ax, ad = E.K, E.THETA, E.DOOR_X, E.ax, E.art_depth
KERB_Y = E.KERB_Y
INTER = os.path.join(ROOT, 'scripts', 'blender', 'fonts', 'InterDisplay-Bold.otf')
SIGNS = []   # boxes round this front's built-in names, in art units


def hx(h):
    return V.hexc(h)


def m(name, colour, **kw):
    return L.mat(name, hx(colour) if isinstance(colour, str) else colour, **kw)


def glow(name, colour, strength):
    return L.emission(name, hx(colour) if isinstance(colour, str) else colour, strength)


def plain(name, colour, rough=0.8, var=0.06, scale=5):
    return V.textured(name, hx(colour), var=var, scale=scale, rough=rough)


def box(name, x, y, z, w, d, h, mat, bevel=0.0):
    """A box by its centre (metres; y is depth, negative toward the camera)."""
    return L.box(name, (x, y, z), (w, d, h), mat, bevel=bevel)


def zr(row, y):
    """The height at depth y that lands on art row `row`."""
    return ((446 - row) * K - y * math.sin(THETA)) / math.cos(THETA)


def brick(name, colour, mortar='#c9c1b2', scale=2.3):
    """Brickwork: running bond in `colour` with light mortar, a little variation brick to brick."""
    mt = L.mat(name, hx(colour), rough=0.85)
    n, l, p = L.nodes(mt)
    tc = n.new('ShaderNodeTexCoord')
    br = n.new('ShaderNodeTexBrick')
    br.inputs['Color1'].default_value = (*hx(colour), 1)
    br.inputs['Color2'].default_value = (*[c * 0.82 for c in hx(colour)], 1)
    br.inputs['Mortar'].default_value = (*hx(mortar), 1)
    br.inputs['Scale'].default_value = scale
    br.inputs['Mortar Size'].default_value = 0.018
    br.inputs['Brick Width'].default_value = 0.5
    br.inputs['Row Height'].default_value = 0.18
    mp = n.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (math.radians(90), 0, 0)
    l.new(tc.outputs['Object'], mp.inputs['Vector'])
    l.new(mp.outputs['Vector'], br.inputs['Vector'])
    l.new(br.outputs['Color'], p.inputs['Base Color'])
    return mt


def name(text, x_art, y_art, size, mat, y=-0.32, spacing=1.05, extrude=0.06):
    """Built-in lettering centred on art point (x_art, y_art), with its box recorded for the app's camera."""
    cx = ax(x_art)
    cz = zr(y_art, y)
    old = L.FONT
    L.FONT = INTER
    try:
        ob = L.text('Name ' + text, text, (cx, y, cz), size, mat, extrude=extrude, spacing=spacing)
    finally:
        L.FONT = old
    bpy.context.view_layer.update()
    w, h = ob.dimensions.x, ob.dimensions.y
    top = 446 - ((cz + h / 2) * math.cos(THETA) + y * math.sin(THETA)) / K
    bot = 446 - ((cz - h / 2) * math.cos(THETA) + y * math.sin(THETA)) / K
    SIGNS.append([round(600 + (cx - w / 2) / K - 6), round(600 + (cx + w / 2) / K + 6), round(top - 6), round(bot + 6)])
    return ob


def sashes(x0, x1, z0, z1, cols, rows, look, rng, lit=0.45, frame='#f4f2ec', glass='#3a4a5a'):
    """A grid of white-framed sash windows; at night some lit warm behind the curtains."""
    w, h = (x1 - x0) / cols, (z1 - z0) / rows
    fm = m('Sash frame', frame, rough=0.5)
    for i in range(cols):
        for j in range(rows):
            cx, cz = x0 + w * (i + .5), z0 + h * (j + .5)
            box('Sash frame', cx, -0.04, cz, w * .56, 0.08, h * .7, fm)
            if look == 'night' and rng.random() < lit:
                mt = glow(f'Sash lit {i}{j}', rng.choice([(1.0, 0.74, 0.46), (1.0, 0.84, 0.62), (0.95, 0.66, 0.4)]), rng.uniform(1.2, 2.6))
            else:
                mt = m('Sash pane ' + glass + look, glass if look != 'night' else '#0c1018', rough=0.06, coat=1.0)
            box('Sash pane', cx, -0.09, cz, w * .46, 0.04, h * .62, mt)
            box('Sash bar', cx, -0.12, cz, w * .48, 0.03, 0.05, fm)
            box('Sill', cx, -0.14, cz - h * .36, w * .62, 0.18, 0.08, m('Sill', '#e6e0d4', rough=0.6))


def door(x, look, w=2.0, h=2.7, light='#ffe9c8', frame='#16171a'):
    box('Door frame', x, -0.1, h / 2 + 0.06, w + 0.3, 0.1, h + 0.2, m('Door frame ' + frame, frame, rough=0.35, metal=0.4))
    box('Door glass', x, -0.15, h / 2, w, 0.04, h, glow('Door light', light, 2.6 if look == 'night' else 0.9))
    box('Door split', x, -0.18, h / 2, 0.05, 0.03, h, m('Door frame ' + frame, frame, rough=0.35, metal=0.4))
    if look == 'night':
        L.point('Door spill', (x, -0.9, 1.4), hx(light), 140, radius=0.6)


def shopfront(x, w, look, glass_light='#ffe6c0', frame='#141518', h=2.9, fascia=None):
    """A black-painted London shopfront: stall riser, big glass, a fascia board over it."""
    fm = m('Shopfront ' + frame, frame, rough=0.35, coat=0.6)
    box('Riser', x, -0.12, 0.3, w, 0.2, 0.6, fm)
    picture('Shop glass', x, -0.13, 0.6 + (h - 0.6) / 2, w - 0.2, h - 0.6, interior(glass_light, 'shop' if w > 6 else 'rail', seed=int(x * 10)), 2.2 if look == 'night' else 0.9, key=f'shop-{glass_light}-{w:.1f}-{x:.1f}')
    for dx in (-w / 2 + 0.06, w / 2 - 0.06):
        box('Pilaster', x + dx, -0.14, h / 2, 0.16, 0.24, h, fm)
    if fascia:
        box('Fascia', x, -0.18, h + 0.3, w + 0.2, 0.18, 0.6, m('Fascia ' + fascia, fascia, rough=0.4, coat=0.5))


TEX = os.path.join(WORK, 'tex')


def font(size):
    from PIL import ImageFont
    return ImageFont.truetype(INTER, size)


def picture(name, x, y, zc, w, h, draw, strength=0.0, key=None, px=150):
    """A camera-facing picture of size (w, h) centred at (x, y, zc), drawn with PIL: shop interiors, screens, murals.
    `key` reuses one drawing for every picture that shares it."""
    from PIL import Image, ImageDraw
    os.makedirs(TEX, exist_ok=True)
    path = os.path.join(TEX, (key or name).replace(' ', '-').replace("'", '') + '.png')
    if not key or not os.path.exists(path):
        im = Image.new('RGB', (max(8, int(w * px)), max(8, int(h * px))), '#000000')
        draw(im, ImageDraw.Draw(im))
        im.save(path)
    return L.plane(name, (x, y, zc), (w, h), L.image_mat(name, path, emit_strength=strength, rough=0.35), rot=(math.pi / 2, 0, 0))


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def interior(warm='#f2d2a0', kind='shop', seed=0):
    """A lit room seen through glass: light falling off to the floor, pendant lamps, shelves, rails or tables."""
    def draw(im, d):
        r = random.Random(seed)
        W_, H_ = im.size
        top = rgb(warm)
        for yy in range(H_):
            f = 1 - 0.5 * yy / H_
            d.line((0, yy, W_, yy), fill=tuple(int(c * f) for c in top))
        dark = (int(top[0] * .3), int(top[1] * .26), int(top[2] * .24))
        for k in range(max(2, W_ // 160)):
            x = int(W_ * (k + .5) / max(2, W_ // 160))
            d.line((x, 0, x, int(H_ * .16)), fill=(40, 34, 30), width=2)
            d.ellipse((x - 14, int(H_ * .16) - 4, x + 14, int(H_ * .16) + 12), fill=(255, 246, 220))
        if kind == 'shop':
            for j in range(3):
                yy = int(H_ * (0.34 + j * 0.15))
                d.rectangle((int(W_ * .04), yy, int(W_ * .46), yy + 5), fill=dark)
                x = int(W_ * .05)
                while x < W_ * .45:
                    bw = r.randint(6, 14)
                    d.rectangle((x, yy - r.randint(10, 26), x + bw, yy), fill=r.choice([(200, 70, 60), (60, 90, 140), (230, 200, 120), (90, 120, 80), dark]))
                    x += bw + 3
            d.rectangle((int(W_ * .56), int(H_ * .6), int(W_ * .96), H_), fill=dark)
        elif kind == 'rail':
            d.line((int(W_ * .06), int(H_ * .36), int(W_ * .94), int(H_ * .36)), fill=dark, width=4)
            x = int(W_ * .08)
            while x < W_ * .92:
                bw = r.randint(8, 16)
                d.rectangle((x, int(H_ * .37), x + bw, int(H_ * .37) + r.randint(int(H_ * .2), int(H_ * .32))), fill=r.choice([(160, 60, 60), (50, 60, 90), (220, 214, 200), (30, 30, 34), (120, 130, 110)]))
                x += bw + 2
            d.rectangle((0, int(H_ * .82), W_, H_), fill=dark)
        else:  # tables: a cafe or a bar, people as soft shapes
            for k in range(r.randint(3, 5)):
                x = r.randint(int(W_ * .05), int(W_ * .85))
                d.ellipse((x, int(H_ * .42), x + int(H_ * .14), int(H_ * .56)), fill=dark)
                d.rectangle((x - 4, int(H_ * .55), x + int(H_ * .18), int(H_ * .9)), fill=dark)
            d.rectangle((0, int(H_ * .66), W_, int(H_ * .7)), fill=(int(top[0] * .6), int(top[1] * .5), int(top[2] * .4)))
        d.rectangle((0, 0, W_ - 1, H_ - 1), outline=(24, 24, 26), width=4)
    return draw


def curtains(warm='#ffd9a0'):
    """A lit window with its curtains half drawn."""
    def draw(im, d):
        W_, H_ = im.size
        top = rgb(warm)
        for yy in range(H_):
            d.line((0, yy, W_, yy), fill=tuple(int(c * (1 - .35 * yy / H_)) for c in top))
        cur = (int(top[0] * .55), int(top[1] * .4), int(top[2] * .32))
        d.rectangle((0, 0, int(W_ * .24), H_), fill=cur)
        d.rectangle((int(W_ * .76), 0, W_, H_), fill=cur)
    return draw


def graffiti(seed, base='#a8a59c', words=('SB', 'LDN', 'SKATE', 'LONG LIVE', 'UNDERCROFT')):
    def draw(im, d):
        r = random.Random(seed)
        W_, H_ = im.size
        d.rectangle((0, 0, W_, H_), fill=base)
        pal = ['#e2558f', '#2f8ce0', '#f2c14e', '#3fa36b', '#d63c3c', '#7a4fd6', '#1d1d22', '#ff8a3b', '#f4f4f4']
        for _ in range(W_ // 6):
            x, y = r.randint(-40, W_), r.randint(-20, H_)
            d.ellipse((x, y, x + r.randint(20, 120), y + r.randint(12, 70)), fill=r.choice(pal))
        for _ in range(W_ // 40):
            d.text((r.randint(0, W_), r.randint(0, H_)), r.choice(words), font=font(r.randint(18, 54)), fill=r.choice(['#1d1d22', '#f4f4f4', '#ffcc00', '#e2558f']))
    return draw


SKIES = {'day': ['#F4F5F6', '#E2E7EC', '#C3D0DC', '#94AEC6'],
         'golden': ['#FFE7C6', '#F8C89E', '#DFA08E', '#9C8EB8', '#5F6C9E'],
         'night': ['#5C6D86', '#34425E', '#1D2946', '#101833', '#090E20']}
SKY_TOP = {'day': '#94aec6', 'golden': '#5f6c9e', 'night': '#090e20'}


def sky(look):
    s = E.setup({'day': 'day', 'golden': 'sunset', 'night': 'night'}[look])
    if look == 'day':
        # London light: soft and high, a touch cool.
        for ob in bpy.data.objects:
            if ob.type == 'LIGHT' and ob.data.type == 'SUN':
                ob.data.energy *= 0.8
                ob.data.color = (1.0, 0.97, 0.93)
    if look == 'golden':
        for ob in bpy.data.objects:
            if ob.type == 'LIGHT' and ob.data.type == 'SUN':
                ob.data.color = (1.0, 0.74, 0.52)
                ob.rotation_euler = (math.radians(66), 0, math.radians(-35))
        L.area('Golden fill', (0, -14, 5), (0, 0, 4), (1.0, 0.78, 0.6), 1600, size=(30, 6))
    card = E.sky_card(SKIES[look])
    card.location.y -= 0.5
    if look == 'night':
        L.area('Night fill', (0, -14, 6), (0, 0, 4), (0.62, 0.72, 1.0), 4800, size=(30, 6))
    return s


def street(look, rng, pave='#b8b4aa', lamps=(-10.6, 10.6), trees=(), road=True, yellow=True, bollards=(), bus_stop=None):
    """The London pavement in front of every place: big York-stone slabs, a granite kerb, double yellow lines, a black
    heritage lamp post or two, plane trees in grates."""
    night = look == 'night'
    L.plane('Pavement', (0, (KERB_Y + 2) / 2, 0), (40, 2 - KERB_Y), V.textured('York stone', hx(pave), var=0.1, scale=7, rough=0.8))
    jm = m('Slab joint', '#8e8a80', rough=0.8)
    for x in [i * 0.9 for i in range(-15, 16)]:
        box('Slab joint', x, KERB_Y / 2, 0.002, 0.02, -KERB_Y, 0.003, jm)
    for yy in [KERB_Y + i * 0.9 for i in range(1, int(-KERB_Y / 0.9) + 1)]:
        box('Slab joint', 0, yy, 0.002, 40, 0.02, 0.003, jm)
    box('Kerb', 0, KERB_Y - 0.12, 0.07, 40, 0.26, 0.14, m('Granite kerb', '#8f9196', rough=0.6))
    if road:
        L.plane('Road', (0, KERB_Y - 10, -0.02), (40, 20), V.textured('Asphalt', hx('#3c3e44' if not night else '#1c1e24'), var=0.12, scale=22, rough=0.85 if not night else 0.4))
        if yellow:
            for dy in (0.32, 0.5):
                box('Double yellow', 0, KERB_Y - dy, -0.01, 40, 0.08, 0.01, m('Yellow line', '#e8c23a', rough=0.6))
        for x in range(-12, 13, 4):
            box('Centre dash', x, ad(770), -0.01, 2.0, 0.12, 0.01, m('White line', '#f2f0ea', rough=0.6))
        if night:
            for k in range(6):
                box('Head trail', rng.uniform(-12, 12), ad(790), 0.55, rng.uniform(2, 5), 0.05, 0.06, glow('Head', (1.0, 0.92, 0.8), 12))
                box('Tail trail', rng.uniform(-12, 12), ad(796), 0.5, rng.uniform(2, 5), 0.05, 0.05, glow('Tail', (1, 0.08, 0.05), 11))
    iron = m('Heritage black', '#141518', rough=0.4, metal=0.6)
    for x in lamps:
        L.cylinder('Lamp base', (x, KERB_Y + 0.55, 0.4), 0.16, 0.8, iron, verts=16)
        L.cylinder('Lamp post', (x, KERB_Y + 0.55, 2.6), 0.07, 4.4, iron, verts=12)
        box('Lamp lantern', x, KERB_Y + 0.55, 4.95, 0.42, 0.42, 0.55, glow('Lantern', (1.0, 0.86, 0.6), 7 if night else 0.35))
        L.cylinder('Lamp cap', (x, KERB_Y + 0.55, 5.3), 0.28, 0.16, iron, verts=12)
        if night:
            L.point('Lamp light', (x, KERB_Y + 0.3, 4.8), (1.0, 0.75, 0.45), 800, radius=0.3)
    leaf = m('Plane leaf', (0.1, 0.24, 0.08) if not night else (0.02, 0.05, 0.03), rough=0.85)
    bark = m('Plane bark', '#8a8270', rough=0.9)
    for x in trees:
        L.cylinder('Trunk', (x, -1.8, 1.6), 0.15, 3.2, bark, verts=10)
        for k in range(6):
            L.sphere('Canopy', (x + rng.uniform(-1.2, 1.2), -1.8 + rng.uniform(-0.5, 0.5), 4.0 + rng.uniform(-0.4, 0.9)), rng.uniform(0.9, 1.5), leaf, ico=True, subdiv=2)
        box('Tree grate', x, -1.8, 0.01, 1.2, 1.2, 0.02, m('Grate', '#2a2a2c', rough=0.5, metal=0.6))
    for x in bollards:
        L.cylinder('Bollard', (x, KERB_Y + 0.35, 0.45), 0.1, 0.9, iron, verts=12)
    if bus_stop is not None:
        box('Bus flag pole', bus_stop, KERB_Y + 0.4, 1.4, 0.07, 0.07, 2.8, m('Pole grey', '#55585e', rough=0.4, metal=0.6))
        L.cylinder('Bus flag', (bus_stop, KERB_Y + 0.4, 2.9), 0.32, 0.06, m('Roundel red', '#d0202e', rough=0.4), rot=(math.radians(90), 0, 0), verts=32)
        box('Roundel bar', bus_stop, KERB_Y + 0.36, 2.9, 0.78, 0.04, 0.14, m('Roundel blue', '#1d2a6a', rough=0.4))


# ---------------------------------------------------------------------------------------------------------------
# The fronts. Each builds its scene and returns its look: 'day', 'golden' or 'night'.
# ---------------------------------------------------------------------------------------------------------------

def home(rng):
    """Your flat: a red-brick mansion block in Kentish Town, white sashes, a black door with a fanlight, railings."""
    look = 'day'; sky(look)
    box('Block', 0, 6, 5.5, 26, 12, 11, brick('Red brick', '#8e4a35'))
    for z in (3.4, 6.6):
        box('String course', 0, -0.12, z, 26, 0.24, 0.22, m('Stone band', '#e6dfd0', rough=0.6))
    sashes(-12, 12, 3.6, 10.2, 8, 2, look, rng)
    sashes(-12, 2.6, 0.8, 3.2, 5, 1, look, rng)
    box('Portico', DOOR_X, -0.3, 3.15, 2.8, 0.6, 0.3, m('Portico', '#efe9dc', rough=0.6))
    for dx in (-1.25, 1.25):
        box('Pilaster', DOOR_X + dx, -0.2, 1.5, 0.3, 0.3, 3.0, m('Portico', '#efe9dc', rough=0.6))
    box('Front door', DOOR_X, -0.1, 1.3, 1.3, 0.1, 2.6, m('Door black', '#121316', rough=0.3, coat=0.8))
    box('Fanlight', DOOR_X, -0.12, 2.75, 1.3, 0.05, 0.3, glow('Fanlight', '#ffe8c0', 1.2))
    iron = m('Railing', '#141518', rough=0.4, metal=0.6)
    for x in [i * 0.18 for i in range(-62, 14)]:
        box('Railing bar', x, -0.9, 0.55, 0.03, 0.03, 1.1, iron)
    box('Railing rail', -4.4, -0.9, 1.08, 15.6, 0.05, 0.05, iron)
    street(look, rng, lamps=(-10.6,), trees=(-6.8,))
    return look


def camden(rng):
    """Camden Market: the black iron railway bridge over the street with CAMDEN LOCK on it, brick market arches under
    the high street's painted shopfronts, the market gate below."""
    look = 'day'; sky(look)
    box('Shops left', -8.5, 6, 4.5, 9, 12, 9, plain('Painted render', '#3a5f8a', rough=0.8))
    box('Shops right', 8.8, 6, 4.0, 8.4, 12, 8, plain('Painted render pink', '#c8506a', rough=0.8))
    sashes(-12.6, -4.4, 4.6, 8.4, 3, 1, look, rng)
    sashes(4.8, 12.6, 4.4, 7.6, 3, 1, look, rng)
    shopfront(-8.5, 7.6, look, fascia='#1d1d22')
    shopfront(8.8, 7.0, look, glass_light='#fff0d8', fascia='#f2c14e')
    box('Market wall', 0.6, 4, 3.0, 8.4, 8, 6, brick('Stock brick', '#8e5a42'))
    picture('Market arch', 0.6, -0.06, 1.5, 4.4, 3.0, interior('#ffd9a0', 'rail', seed=4), 1.0, key='camden-market')
    box('Market band', 0.6, -0.2, 3.4, 5.6, 0.2, 0.6, m('Market band', '#f2c14e', rough=0.5))
    name('CAMDEN MARKET', 630, 312, 0.36, m('Market letters', '#1d1d22', rough=0.4), y=-0.36, spacing=1.1)
    iron = m('Bridge iron', '#1e1f23', rough=0.45, metal=0.6)
    box('Bridge girder', 0, -0.6, zr(150, -0.6), 26, 1.0, 1.7, iron)
    for x in range(-12, 13, 2):
        box('Rivet strip', x, -1.12, zr(150, -0.6), 0.08, 0.04, 1.6, m('Bridge highlight', '#3a3c42', rough=0.4, metal=0.6))
    name('CAMDEN LOCK', 600, 150, 0.95, m('Bridge letters', '#f4f0e6', rough=0.4), y=-1.2, spacing=1.12)
    door(DOOR_X + 0.4, look, w=2.0, h=2.7)
    street(look, rng, lamps=(-11.4, 11.4), bus_stop=-3.6)
    return look


def primrose(rng):
    """The gate into Primrose Hill: stone piers and black railings, the green park board, the grass rising to the summit
    with its path and lamp posts, the late sun on it."""
    look = 'day'; sky(look)
    grass = V.textured('Hill grass', hx('#86ad5c'), var=0.18, scale=10, rough=0.95)
    V.mesh_from('Hill', [(-20, 0.2, 0), (20, 0.2, 0), (20, 30, 3.0), (-4, 30, 9.0), (-20, 30, 4.0)], [(0, 1, 2, 3, 4)], grass)
    V.mesh_from('Hill top', [(-20, 30, 4.0), (-4, 30, 9.0), (20, 30, 3.0), (20, 40, 2.0), (-20, 40, 2.0)], [(0, 1, 2, 3, 4)], grass)
    path = m('Path', '#d8cdb8', rough=0.8)
    V.mesh_from('Summit path', [(1.6, 0.2, 0.01), (3.0, 0.2, 0.01), (-3.2, 30, 9.05), (-4.0, 30, 9.05)], [(0, 1, 2, 3)], path)
    leaf = m('Park leaf', (0.12, 0.26, 0.08), rough=0.85)
    bark = m('Park bark', '#5a4a3a', rough=0.9)
    for x, y in ((-10, 8), (-6.5, 14), (7.5, 10), (11, 16), (-13, 18)):
        zt = 3.0 * y / 30
        L.cylinder('Park trunk', (x, y, zt + 1.4), 0.18, 2.8, bark, verts=10)
        for k in range(6):
            L.sphere('Park canopy', (x + rng.uniform(-1.4, 1.4), y + rng.uniform(-0.6, 0.6), zt + 3.6 + rng.uniform(-0.4, 1.0)), rng.uniform(1.0, 1.7), leaf, ico=True, subdiv=2)
    iron = m('Railing', '#141518', rough=0.4, metal=0.6)
    for x in [i * 0.16 for i in range(-75, 76)]:
        if abs(x - DOOR_X) < 1.6:
            continue
        box('Railing bar', x, -0.1, 0.7, 0.03, 0.03, 1.4, iron)
        L.sphere('Railing tip', (x, -0.1, 1.42), 0.03, iron)
    box('Rail left', (-12 + DOOR_X - 1.6) / 2, -0.1, 1.25, (DOOR_X - 1.6) + 12, 0.05, 0.05, iron)
    box('Rail right', (12 + DOOR_X + 1.6) / 2, -0.1, 1.25, 12 - (DOOR_X + 1.6), 0.05, 0.05, iron)
    stone = plain('Pier stone', '#e2dccd', rough=0.7)
    for dx in (-1.6, 1.6):
        box('Gate pier', DOOR_X + dx, -0.1, 1.1, 0.6, 0.6, 2.2, stone)
        box('Pier cap', DOOR_X + dx, -0.1, 2.28, 0.74, 0.74, 0.16, stone)
    box('Park board', -3.0, -0.4, zr(300, -0.4), 6.2, 0.1, 1.5, m('Park green', '#1f4a34', rough=0.5))
    for dx in (-2.6, 2.6):
        box('Board leg', -3.0 + dx, -0.4, 0.8, 0.1, 0.06, 1.6, iron)
    name('PRIMROSE HILL', 450, 286, 0.5, m('Park letters', '#f2eee2', rough=0.4), y=-0.48, spacing=1.1)
    street(look, rng, lamps=(-11.0,), trees=(10.4,))
    return look


def kingscross(rng):
    """Coal Drops Yard: the two Victorian coal sheds in yellow stock brick, their slate roofs bending in to touch over
    the middle, shops in the arches, Granary Square's granite in front."""
    look = 'day'; sky(look)
    stock = brick('Yellow stock', '#a8906a')
    box('Shed', 0, 5, 3.4, 26, 10, 6.8, stock)
    slate = m('Slate', '#4a525a', rough=0.6)
    V.mesh_from('Roof', [(-13, -0.4, 6.8), (13, -0.4, 6.8), (13, 4.0, 9.6), (-13, 4.0, 9.6)], [(0, 1, 2, 3)], slate)
    box('Eaves', 0, -0.5, 6.85, 26, 0.3, 0.2, m('Eaves', '#2a2b2e', rough=0.5))
    for k, x in enumerate((-9.6, -5.6, -1.6, 9.6)):
        L.cylinder('Arch head', (x, -0.06, 3.0), 1.5, 0.12, m('Arch dark glass', '#2a3238', rough=0.08, coat=1.0), rot=(math.radians(90), 0, 0), verts=32)
        picture('Arch shop', x, -0.13, 1.5, 3.0, 3.0, interior(['#f2d2a0', '#efe2c8', '#e2e6ea', '#f6dcc0'][k], ['shop', 'rail', 'tables', 'shop'][k], seed=k), 1.0, key=f'cdy-{k}')
        box('Arch mullion', x, -0.14, 2.2, 0.06, 0.05, 4.4, m('Steel frame', '#2a2b2e', rough=0.4, metal=0.6))
        box('Arch transom', x, -0.14, 3.0, 3.0, 0.05, 0.06, m('Steel frame', '#2a2b2e', rough=0.4, metal=0.6))
    box('Name board', -2.6, -0.3, zr(212, -0.3), 9.6, 0.12, 0.9, m('Board black', '#1d1d22', rough=0.4))
    name('COAL DROPS YARD', 470, 212, 0.52, glow('Yard letters', '#f0c04e', 2.2), y=-0.4, spacing=1.12)
    door(DOOR_X + 0.2, look, w=2.4, h=3.0, frame='#2a2b2e')
    street(look, rng, pave='#a8a49c', lamps=(), yellow=False, bollards=(-11, -8, 11.6))
    return look


def soho(rng):
    """Bar Italia on Frith Street at night: the black shopfront under the red BAR ITALIA neon and the clock, the
    Georgian brick above with lit sashes, tables on the pavement."""
    look = 'day'; sky(look)
    box('Terrace', 0, 6, 5.5, 26, 12, 11, brick('Soho brick', '#6a4434', mortar='#a89a88'))
    sashes(-12, 12, 4.4, 10.4, 7, 2, look, rng, lit=0.6)
    box('Neighbour', -8.2, -0.1, 1.8, 7.0, 0.2, 3.6, m('Neighbour front', '#2a3a4a', rough=0.4, coat=0.5))
    picture('Neighbour glass', -8.2, -0.23, 1.8, 6.4, 2.6, interior('#ffd8a8', 'rail', seed=8), 1.4, key='soho-next')
    fm = m('Bar black', '#0f1012', rough=0.3, coat=0.8)
    box('Bar front', 2.6, -0.12, 1.9, 9.6, 0.24, 3.8, fm)
    picture('Bar glass', 1.4, -0.27, 1.7, 5.2, 2.4, interior('#ffcf94', 'tables', seed=7), 2.4, key='bar-italia')
    box('Bar fascia', 2.6, -0.3, 3.5, 9.6, 0.2, 0.6, fm)
    L.neon_text('BAR ITALIA neon', 'BAR ITALIA', (ax(560), -0.5, zr(258, -0.5)), 0.62, hx('#ff2a2a'), strength=26)
    SIGNS.append([420, 700, 236, 282])
    L.cylinder('Clock', (ax(560), -0.6, zr(196, -0.6)), 0.36, 0.1, glow('Clock face', '#f4f0e6', 1.6), rot=(math.radians(90), 0, 0), verts=32)
    L.neon_text('Clock ring', 'O', (ax(560), -0.66, zr(196, -0.6)), 0.95, hx('#3ad16a'), strength=14)
    door(DOOR_X, look, w=1.8, h=2.7, light='#ffd49a', frame='#0f1012')
    for k, x in enumerate((-4.4, -1.6)):
        L.cylinder('Table', (x, -2.2, 0.74), 0.34, 0.04, m('Marble', '#ece6dc', rough=0.2), verts=24)
        L.cylinder('Table leg', (x, -2.2, 0.37), 0.03, 0.74, m('Chrome', '#d8dadc', rough=0.15, metal=1.0), verts=10)
        for dx in (-0.55, 0.55):
            box('Chair', x + dx, -2.2, 0.45, 0.4, 0.4, 0.06, m('Chair red', '#b0141e', rough=0.4))
    street(look, rng, pave='#8e8a82', lamps=(-11.6,))
    return look


def piccadilly(rng):
    """Piccadilly Circus: the curved Portland-stone corner with its bank of lit screens, shops below, Eros' fountain on
    the pavement and a red bus going past."""
    look = 'day'; sky(look)
    box('Corner', 0, 6, 6.0, 26, 12, 12, plain('Portland stone', '#e6dfd0', rough=0.7))
    cols = ['#1d1d22', '#d0202e', '#2f6bd8', '#f2c14e', '#1aa673', '#7a4fd6']
    def screens(im, d):
        W_, H_ = im.size
        cw = W_ // 6
        for k, (c, t) in enumerate(zip(cols, ('LIVE', 'LDN', 'WATCH', 'NOW', 'ON', 'AIR'))):
            d.rectangle((k * cw + 4, 0, (k + 1) * cw - 4, H_), fill=c)
            size = int(H_ * .3)
            while font(size).getlength(t) > cw * 0.72:
                size -= 2
            tw = font(size).getlength(t)
            d.text((k * cw + (cw - tw) / 2, (H_ - size) / 2), t, font=font(size), fill='#ffffff' if c != '#f2c14e' else '#1d1d22')
    picture('Screens', -1.6, -0.12, 7.2, 21.6, 4.0, screens, 1.8)
    box('Screen frame', -1.6, -0.06, 7.2, 22.0, 0.06, 4.3, m('Screen frame', '#101012', rough=0.4))
    box('Shop row', -1.6, -0.1, 1.6, 22, 0.2, 3.2, m('Shop row', '#16171a', rough=0.35, coat=0.6))
    for k in range(5):
        picture('Shop window', -10.4 + k * 4.0, -0.23, 1.7, 3.4, 2.4, interior(['#fff2dc', '#f2f6ff', '#ffe8d0'][k % 3], ['shop', 'rail', 'tables'][k % 3], seed=k), 0.9, key=f'picc-{k}')
    box('Name band', -2.0, -0.3, zr(270, -0.3), 12, 0.12, 0.8, m('Band navy', '#1d2a4a', rough=0.4))
    name('PICCADILLY CIRCUS', 460, 270, 0.48, m('Circus letters', '#f4f0e6', rough=0.4), y=-0.4, spacing=1.12)
    door(DOOR_X, look, w=2.2, h=2.8, frame='#16171a')
    bronze = m('Bronze', '#4f6a60', rough=0.4, metal=0.7)
    stone = m('Step stone', '#cfc6b4', rough=0.7)
    L.cylinder('Fountain step', (-7.0, -2.6, 0.12), 1.5, 0.24, stone, verts=36)
    L.cylinder('Fountain basin', (-7.0, -2.6, 0.45), 0.9, 0.42, bronze, verts=32)
    L.cylinder('Fountain column', (-7.0, -2.6, 1.6), 0.2, 1.9, bronze, verts=16)
    L.sphere('Eros', (-7.0, -2.6, 2.95), 0.22, bronze)
    box('Eros wings', -7.0, -2.6, 3.05, 0.9, 0.04, 0.26, bronze)
    street(look, rng, lamps=(-11.4,), yellow=False)
    return look


def hydepark(rng):
    """The gate into Hyde Park Winter Wonderland at dusk: a timber arch with the lit name, fir trees in lights, chalets
    behind and the big wheel lit up over them."""
    look = 'day'; sky(look)
    grass = V.textured('Park grass', hx('#6c8a52'), var=0.18, scale=10, rough=0.95)
    L.plane('Park', (0, 15, 0), (40, 30), grass)
    wood = V.textured('Chalet wood', hx('#8a5a34'), var=0.2, scale=12, stretch=(1, 1, 4), rough=0.7)
    snow = m('Snow roof', '#f4f6f8', rough=0.8)
    for k, x in enumerate((-10, -5.5, 8.5, 12.6)):
        box('Chalet', x, 4, 1.4, 3.8, 3, 2.8, wood)
        V.mesh_from('Chalet roof', [(x - 2.1, 2.4, 2.8), (x + 2.1, 2.4, 2.8), (x + 2.1, 4.0, 3.9), (x - 2.1, 4.0, 3.9)], [(0, 1, 2, 3)], snow)
        picture('Chalet hatch', x, 2.44, 1.4, 2.6, 1.0, interior('#ffcf8a', 'shop', seed=k), 2.0, key=f'hatch-{k}')
    wheel = glow('Wheel lights', '#ffe0a0', 3.0)
    for k in range(48):
        a = k / 48 * math.tau
        L.sphere('Wheel bulb', (-2.0 + 7 * math.cos(a), 16, 7.5 + 7 * math.sin(a)), 0.12, wheel)
    for k in range(12):
        a = k / 12 * math.tau
        box('Spoke', -2.0 + 3.5 * math.cos(a), 16, 7.5 + 3.5 * math.sin(a), 0.06, 0.06, 7.0, wheel).rotation_euler = (0, -a + math.pi / 2, 0)
    timber = V.textured('Arch timber', hx('#6a4226'), var=0.2, scale=10, stretch=(1, 1, 4), rough=0.7)
    for dx in (-3.6, 3.6):
        box('Arch post', DOOR_X - 0.6 + dx, -0.3, 2.6, 0.6, 0.6, 5.2, timber)
    box('Arch beam', DOOR_X - 0.6, -0.3, zr(232, -0.3), 8.6, 0.6, 1.3, timber)
    V.mesh_from('Arch roof', [(DOOR_X - 5.2, -0.9, zr(232, -0.3) + 0.6), (DOOR_X + 4.0, -0.9, zr(232, -0.3) + 0.6), (DOOR_X - 0.6, -0.3, zr(232, -0.3) + 2.0)], [(0, 1, 2)], snow)
    name('WINTER WONDERLAND', 790, 232, 0.5, glow('Wonderland letters', '#fff4d8', 4.0), y=-0.66, spacing=1.08)
    fir = m('Fir', (0.04, 0.16, 0.08), rough=0.8)
    bulbs = glow('Tree lights', '#ffd27a', 5.0)
    for x in (-1.6, 9.8):
        for k in range(4):
            bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=1.4 - k * 0.3, radius2=0.15, depth=1.5, location=(x, -0.8, 1.1 + k * 0.85))
            bpy.context.object.data.materials.append(fir)
        for k in range(18):
            a = rng.uniform(0, math.tau); zz = rng.uniform(0.6, 3.6); rr = 1.3 * (1 - (zz - 0.5) / 4.0)
            L.sphere('Fir bulb', (x + rr * math.cos(a), -0.8 + rr * math.sin(a) * 0.5 - 0.3, zz), 0.06, bulbs)
    door(DOOR_X - 0.6, look, w=4.4, h=3.2, light='#ffdca0', frame='#6a4226')
    street(look, rng, pave='#a8a49a', lamps=(-11.6,), road=True)
    return look


def southbank(rng):
    """The Southbank Undercroft from the river walk: the brutalist slab over a cave of graffiti, the skaters' banks
    inside, the sign on the concrete."""
    look = 'day'; sky(look)
    concrete = V.textured('Board concrete', hx('#b2aea4'), var=0.14, scale=6, stretch=(1, 1, 0.3), rough=0.85, bump=0.2)
    box('Centre', 0, 6, 7.0, 26, 12, 6.0, concrete)
    box('Slab', 0, 1, 3.7, 26, 2.4, 0.8, concrete)
    box('Undercroft back', 0, 3.4, 1.65, 26, 0.2, 3.3, m('Graffiti base', '#8a8780', rough=0.85))
    picture('Graffiti', 0, 3.28, 1.65, 26, 3.3, graffiti(3), 0.15)
    for k, x in enumerate((-8.4, -2.0, 10.6)):
        box('Column', x, 0.4, 1.65, 0.8, 0.8, 3.3, concrete)
        picture('Column tags', x, -0.02, 1.65, 0.8, 3.3, graffiti(10 + k, base='#b2aea4', words=('SB', 'LDN')), 0.1)
    V.mesh_from('Bank', [(-7.2, 3.2, 0), (-4.2, 3.2, 0), (-4.2, 1.6, 0.0), (-7.2, 1.6, 0.0), (-7.2, 3.2, 1.1), (-4.2, 3.2, 1.1)], [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2)], concrete)
    box('Ledge', 4.2, 1.8, 0.25, 3.0, 0.6, 0.5, concrete)
    box('Sign band', -3.6, -0.3, zr(232, -0.3), 10.6, 0.12, 0.8, m('Sign black', '#1d1d22', rough=0.4))
    name('SOUTHBANK SKATE SPACE', 420, 232, 0.4, m('Skate letters', '#f4f4f4', rough=0.4), y=-0.4, spacing=1.1)
    for k in range(3):
        box('River rail', -12 + k * 12, KERB_Y + 0.3, 0.5, 11.6, 0.05, 0.05, m('Rail', '#3a3c40', rough=0.4, metal=0.6))
    street(look, rng, pave='#a8a49c', lamps=(-11.0, 11.0), road=False, yellow=False)
    L.plane('River', (0, KERB_Y - 10, -0.6), (40, 20), V.water('Thames', color=(0.05, 0.1, 0.1), rough=0.08, chop=0.2))
    box('River wall', 0, KERB_Y - 0.12, -0.2, 40, 0.3, 0.5, m('River wall', '#a8a49c', rough=0.7))
    return look


def wembley(rng):
    """OVO Arena Wembley on fight night: the big grey box with its red name across the top, the glass foyer lit and the
    queue at the barriers."""
    look = 'day'; sky(look)
    box('Arena', 0, 6, 5.5, 26, 12, 11, plain('Arena cladding', '#5a5e66', rough=0.5))
    for x in range(-12, 13, 2):
        box('Cladding seam', x, -0.04, 5.5, 0.05, 0.05, 11, m('Seam', '#3a3e44', rough=0.5))
    box('Foyer', -1.0, -0.06, 2.0, 18, 0.1, 4.0, m('Foyer glass', '#26303c', rough=0.06, coat=1.0))
    picture('Foyer hall', -1.0, -0.12, 2.0, 17.6, 3.8, interior('#eef2fa', 'tables', seed=7), 0.8, key='wembley-foyer')
    for x in range(-10, 9, 2):
        box('Foyer mullion', x, -0.18, 2.0, 0.08, 0.06, 4.0, m('Mullion', '#20232a', rough=0.4, metal=0.6))
    box('Name band', -1.0, -0.3, zr(140, -0.3), 18, 0.14, 1.6, m('Band dark', '#16181d', rough=0.4))
    name('OVO ARENA WEMBLEY', 580, 140, 0.95, glow('Arena letters', '#ff2a3a', 5.0), y=-0.42, spacing=1.1)
    def poster(im, d):
        W_, H_ = im.size
        d.rectangle((0, 0, W_, H_), fill='#141518')
        d.rectangle((0, int(H_ * .62), W_, int(H_ * .8)), fill='#c8102e')
        for t, y, f in (('FIGHT', .14, .2), ('NIGHT', .36, .2), ('LIVE ON', .655, .08), ('STREAM', .73, .06)):
            size = int(H_ * f)
            while font(size).getlength(t) > W_ * .86:
                size -= 2
            d.text(((W_ - font(size).getlength(t)) / 2, H_ * y), t, font=font(size), fill='#ffffff')
    for x in (-10.4, 8.4):
        box('Poster frame', x, -0.22, 2.2, 2.2, 0.06, 3.2, m('Poster frame', '#20232a', rough=0.4, metal=0.6))
        picture('Poster', x, -0.27, 2.2, 2.0, 3.0, poster, 0.6, key='fight-poster')
    door(DOOR_X, look, w=3.0, h=3.0, light='#f0f4ff', frame='#20232a')
    for k in range(4):
        box('Barrier', -4.0 + k * 1.6, -2.4, 0.5, 1.4, 0.06, 0.9, m('Barrier', '#c8cacc', rough=0.3, metal=0.8))
    street(look, rng, pave='#8a8880', lamps=(-11.8, 11.8), yellow=False)
    return look


def highgate(rng):
    """The Highgate House at night: a big white villa behind a hedge and black gates, every window lit, a car on the
    drive, the house's name on the gate pier."""
    look = 'day'; sky(look)
    render_w = plain('White render', '#ece8e0', rough=0.7)
    box('Villa', 0.8, 9, 4.2, 18, 8, 8.4, render_w)
    V.mesh_from('Villa roof', [(-8.4, 5.0, 8.4), (10.0, 5.0, 8.4), (8.0, 9.0, 10.6), (-6.4, 9.0, 10.6)], [(0, 1, 2, 3)], m('Roof slate', '#3a4048', rough=0.6))
    for k, x in enumerate((-5.4, -1.8, 3.4, 7.0)):
        for z in (2.0, 5.8):
            picture('Villa window', x, 4.93, z, 1.6, 2.0, curtains(['#ffd9a0', '#ffe6c0', '#ffcf8a'][k % 3]), 0.6, key=f'villa-{k % 3}')
    box('Bay', 0.8, 4.6, 2.0, 2.4, 0.8, 4.0, render_w)
    box('Bay glass', 0.8, 4.18, 2.0, 2.0, 0.04, 3.2, m('Bay glass', '#2a3442', rough=0.05, coat=1.0))
    gravel = m('Gravel', '#c8c0b0', rough=0.9)
    L.plane('Drive', (0, 2.5, 0.01), (26, 5), gravel)
    car = m('Car black', '#121316', rough=0.2, coat=1.0, metal=0.5)
    box('Car body', -4.6, 2.6, 0.6, 4.6, 1.9, 0.9, car, bevel=0.2)
    box('Car cabin', -4.8, 2.6, 1.3, 2.6, 1.7, 0.6, m('Car glass', '#1a2232', rough=0.05, coat=1), bevel=0.15)
    hedge = V.textured('Hedge', hx('#1e3a22'), var=0.25, scale=14, rough=0.9, bump=0.3)
    box('Hedge left', -7.0, -0.2, 1.1, 10, 0.9, 2.2, hedge)
    box('Hedge right', 10.8, -0.2, 1.1, 2.6, 0.9, 2.2, hedge)
    stone = plain('Pier', '#e2dccd', rough=0.7)
    for x in (-1.6, 9.2):
        box('Gate pier', x, -0.2, 1.3, 0.8, 0.8, 2.6, stone)
        box('Pier lamp', x, -0.2, 2.8, 0.36, 0.36, 0.4, glow('Pier lamp', '#ffe2b0', 4.0))
    iron = m('Gate iron', '#141518', rough=0.4, metal=0.6)
    for x in [-1.0 + i * 0.2 for i in range(52)]:
        box('Gate bar', x, -0.2, 1.0 + 0.3 * math.sin((x + 1) / 9.6 * math.pi), 0.03, 0.03, 2.0 + 0.6 * math.sin((x + 1) / 9.6 * math.pi), iron)
    box('House plate', -1.6, -0.62, zr(372, -0.62), 0.78, 0.04, 0.5, m('Plate', '#1d1d22', rough=0.4))
    name('THE HIGHGATE HOUSE', 300, 330, 0.36, m('House letters', '#f4f0e6', rough=0.4), y=-0.5, spacing=1.08)
    box('House sign', ax(300), -0.42, zr(330, -0.42), 6.0, 0.06, 0.7, m('Sign slate', '#20242a', rough=0.4))
    street(look, rng, pave='#8a8880', lamps=(-11.8,), trees=(), yellow=False)
    return look


def chicken(rng):
    """Sam's Chicken on Kingsland Road at night: the red-and-white lit fascia, the bright window full of menu photos,
    a flat above with its curtains drawn, the night bus stop outside."""
    look = 'day'; sky(look)
    box('Terrace', 0, 6, 5.5, 26, 12, 11, brick('Hackney brick', '#7a5a46', mortar='#a89a88'))
    sashes(-12, 12, 4.6, 10.4, 7, 2, look, rng, lit=0.5)
    box('Kebab next door', -8.4, -0.12, 1.8, 7.0, 0.2, 3.6, m('Next door', '#2a2a2e', rough=0.4))
    picture('Next door glass', -8.4, -0.25, 1.6, 6.4, 2.4, interior('#e8f0ff', 'tables', seed=3), 1.4, key='kingsland-next')
    box('Shop fascia', 3.0, -0.3, zr(282, -0.3), 12.4, 0.2, 1.4, glow('Fascia red', '#d0202e', 1.6))
    box('Fascia trim', 3.0, -0.42, zr(282, -0.3) - 0.66, 12.4, 0.06, 0.1, glow('Fascia white', '#ffffff', 2.0))
    name("SAM'S CHICKEN", 660, 282, 0.86, glow('Chicken letters', '#ffffff', 3.4), y=-0.46, spacing=1.06)
    box('Shop front', 3.0, -0.12, 1.6, 12.4, 0.2, 3.2, m('Shop frame', '#d8dadc', rough=0.3, metal=0.7))
    picture('Shop glass', 1.0, -0.25, 1.6, 7.6, 2.6, interior('#fff6e6', 'tables', seed=5), 2.6, key='sams-window')
    for k in range(4):
        box('Menu photo', -1.6 + k * 1.7, -0.28, 2.3, 1.4, 0.03, 0.8, glow(f'Photo {k}', ['#c87a2a', '#f2c14e', '#d0202e', '#c87a2a'][k], 2.4))
    door(DOOR_X + 1.2, look, w=1.6, h=2.7, light='#fff6e6', frame='#d8dadc')
    street(look, rng, pave='#8e8a82', lamps=(-11.6,), bus_stop=-3.6)
    return look


def boxpark(rng):
    """Boxpark Shoreditch at night: black shipping containers stacked two high, warm unit windows, the white BOXPARK
    letters across the top, the bridge of the Overground behind."""
    look = 'day'; sky(look)
    corr = V.textured('Container', hx('#1d1e22'), var=0.12, scale=40, stretch=(8, 1, 1), rough=0.5)
    for k in range(5):
        x = -10.4 + k * 5.2
        box('Container low', x, 1.3, 1.3, 5.1, 2.6, 2.6, corr)
        box('Container high', x, 1.3, 3.92, 5.1, 2.6, 2.6, corr)
        if k != 3:
            picture('Unit window', x, -0.03, 1.2, 4.2, 1.9, interior(['#ffd9a0', '#ffe8c4', '#ffcf8a'][k % 3], ['shop', 'tables', 'rail'][k % 3], seed=k), 1.8, key=f'boxpark-{k}')
        picture('Upper window', x, -0.03, 3.9, 3.6, 1.4, interior(['#ffe0b0', '#ffcf94'][k % 2], 'tables', seed=20 + k), 1.4 if k % 2 == 0 else 0.3, key=f'boxpark-up-{k}')
    box('Name band', -2.6, -0.3, zr(150, -0.3), 12.0, 0.12, 1.3, m('Band', '#111214', rough=0.4))
    name('BOXPARK', 470, 150, 1.0, glow('Boxpark letters', '#f4f4f4', 3.0), y=-0.4, spacing=1.2)
    bulbs = glow('Festoon', '#ffd890', 6)
    for k in range(60):
        x = -12 + k * 0.4
        L.sphere('Festoon bulb', (x, -0.5, 5.4 - 0.25 * math.sin((k % 12) / 12 * math.pi)), 0.05, bulbs)
    door(DOOR_X + 0.2, look, w=2.4, h=2.6, light='#ffe0b0', frame='#111214')
    street(look, rng, pave='#8a8880', lamps=(-11.8, 11.8), yellow=True)
    return look


def bricklane(rng):
    """Beigel Bake on Brick Lane at 3 AM: the little white-and-red shop open all night, the queue on the pavement,
    brick terraces either side, the Brick Lane street sign."""
    look = 'day'; sky(look)
    box('Terrace', 0, 6, 5.5, 26, 12, 11, brick('Spitalfields brick', '#7a5240', mortar='#a89a88'))
    sashes(-12, 12, 4.6, 10.4, 7, 2, look, rng, lit=0.4)
    box('Curry house', -7.8, -0.12, 1.8, 8.4, 0.2, 3.6, m('Curry front', '#5a1e14', rough=0.4, coat=0.5))
    picture('Curry glass', -7.8, -0.25, 1.6, 7.6, 2.4, interior('#ffb870', 'tables', seed=6), 1.6, key='brick-curry')
    box('Bake front', 4.0, -0.12, 1.7, 9.6, 0.2, 3.4, m('Bake white', '#f4f2ee', rough=0.4))
    picture('Bake glass', 2.8, -0.25, 1.6, 5.2, 2.4, interior('#fffaf0', 'shop', seed=9), 2.6, key='beigel-window')
    for k in range(10):
        L.cylinder('Window beigel', (0.8 + k * 0.42, -0.3, 1.0), 0.15, 0.08, m('Beigel', '#c8904a', rough=0.7), rot=(math.radians(90), 0, 0), verts=16)
    box('Bake fascia', 4.0, -0.3, zr(284, -0.3), 9.6, 0.16, 1.1, m('Bake fascia', '#f8f4e8', rough=0.4))
    name('BEIGEL BAKE', 680, 284, 0.72, m('Bake letters', '#c8102e', rough=0.4), y=-0.42, spacing=1.08)
    box('Hours board', 10.2, -0.4, 2.6, 1.4, 0.04, 0.5, m('Hours', '#1d1d22', rough=0.4))
    door(DOOR_X + 0.6, look, w=1.4, h=2.6, light='#fffaf0', frame='#f4f2ee')
    box('Street sign', -11.0, -0.3, 3.4, 2.6, 0.06, 0.5, m('Street sign', '#f4f2ee', rough=0.4))
    box('Street sign border', -11.0, -0.28, 3.4, 2.7, 0.04, 0.6, m('Sign border', '#1d1d22', rough=0.4))
    street(look, rng, pave='#8e8a82', lamps=(-11.6,), yellow=True)
    return look


def studio(rng):
    """Hackney Wick: a painted-over brick warehouse on the canal, the roller shutter half up and the studio lit purple
    inside, murals all over, your unit's name stencilled above."""
    look = 'day'; sky(look)
    box('Warehouse', 0, 6, 4.5, 26, 12, 9, brick('Wick brick', '#6e4a3a', mortar='#8a7c6c'))
    picture('Mural', -6.2, -0.03, 2.4, 12.4, 4.6, graffiti(9, base='#2a3a5a', words=('WICK', 'E9', 'HACKNEY', 'LIVE')), 0.6)
    for k, x in enumerate((-9.0, -4.6, 8.6)):
        box('Steel window', x, -0.04, 6.2, 3.0, 0.06, 2.0, glow(f'Wick window {k}', ['#b48cff', '#ffcf8a', '#9146ff'][k], 1.6))
        for dx in (-0.75, 0, 0.75):
            box('Window bar', x + dx, -0.08, 6.2, 0.05, 0.04, 2.0, m('Steel', '#1d1f22', rough=0.4, metal=0.6))
    box('Shutter opening', DOOR_X, -0.05, 1.6, 4.4, 0.08, 3.2, glow('Studio inside', '#9146ff', 2.4))
    box('Shutter', DOOR_X, -0.12, 2.9, 4.6, 0.12, 1.0, m('Shutter steel', '#8a8e94', rough=0.4, metal=0.7))
    box('Stencil band', 0, -0.2, zr(214, -0.2), 11, 0.08, 0.8, m('Stencil board', '#f4f4f4', rough=0.6))
    name('HACKNEY WICK STUDIO', 600, 214, 0.42, m('Stencil letters', '#1d1d22', rough=0.5), y=-0.3, spacing=1.12)
    street(look, rng, pave='#7a7872', lamps=(-11.6,), yellow=False, road=False)
    L.plane('Canal', (0, KERB_Y - 10, -0.5), (40, 20), V.water('Canal', color=(0.03, 0.06, 0.06), rough=0.06, chop=0.15))
    box('Canal edge', 0, KERB_Y - 0.12, -0.15, 40, 0.3, 0.4, m('Canal edge', '#7a7872', rough=0.7))
    return look


def marshes(rng):
    """Hackney Marshes on a Sunday morning: the pavilion's brick and green doors, the green fence, goals and pitches
    out behind it and the tower blocks past the trees."""
    look = 'day'; sky(look)
    grass = V.textured('Marsh grass', hx('#7caa55'), var=0.18, scale=10, rough=0.95)
    L.plane('Pitches', (0, 18, 0), (60, 36), grass)
    for x in (-16, 0, 16):
        for k, y in enumerate((14, 22)):
            box('Goal post', x - 3.6, y, 1.2, 0.1, 0.1, 2.4, m('Goal', '#f8f8f8', rough=0.4))
            box('Goal post', x + 3.6, y, 1.2, 0.1, 0.1, 2.4, m('Goal', '#f8f8f8', rough=0.4))
            box('Goal bar', x, y, 2.4, 7.3, 0.1, 0.1, m('Goal', '#f8f8f8', rough=0.4))
    for k in range(4):
        box('Tower', -10 + k * 7, 34, 9, 4, 3, 18, plain('Estate', '#d9d6cf', rough=0.8))
    leaf = m('Leaf', (0.1, 0.26, 0.08), rough=0.85)
    for k in range(16):
        L.sphere('Tree', (-15 + k * 2, 28 + rng.uniform(-1, 1), 2.4 + rng.uniform(0, 1)), rng.uniform(1.4, 2.2), leaf, ico=True, subdiv=2)
    pav = brick('Pavilion brick', '#a8704e')
    box('Pavilion', -1.0, 2.5, 1.7, 16, 5, 3.4, pav)
    box('Pavilion roof', -1.0, 2.5, 3.55, 16.6, 5.6, 0.3, m('Pavilion roof', '#5f6872', rough=0.6))
    for x in (-7.4, -4.4, -1.4):
        box('Changing door', x, -0.02, 1.1, 1.4, 0.06, 2.2, m('Door green', '#2f6b4a', rough=0.4, coat=0.5))
    box('Pavilion board', -1.0, -0.3, zr(286, -0.3), 7.4, 0.1, 0.8, m('Board green', '#2f6b4a', rough=0.5))
    name('HACKNEY MARSHES', 570, 286, 0.44, m('Marsh letters', '#f4f4f4', rough=0.4), y=-0.4, spacing=1.12)
    fence = m('Fence green', '#2f5a3a', rough=0.5, metal=0.4)
    for x in [i * 2.0 for i in range(-6, 7)]:
        if abs(x - DOOR_X) < 1.6:
            continue
        box('Fence post', x, -1.2, 1.0, 0.06, 0.06, 2.0, fence)
    box('Fence mesh left', (-12 + DOOR_X - 1.6) / 2, -1.2, 1.0, DOOR_X - 1.6 + 12, 0.02, 2.0, m('Mesh', '#2f5a3a', rough=0.6, alpha=0.35))
    box('Fence mesh right', (12 + DOOR_X + 1.6) / 2, -1.2, 1.0, 12 - DOOR_X - 1.6, 0.02, 2.0, m('Mesh', '#2f5a3a', rough=0.6, alpha=0.35))
    door(DOOR_X, look, w=2.0, h=2.4, light='#e8eef0', frame='#2f5a3a')
    street(look, rng, pave='#a8a49c', lamps=(-11.4,), yellow=False)
    return look


def stadium(rng):
    """London Stadium on match day: the white bowl wrapped in its triangular fabric, the floodlight roof ring above,
    turnstiles and the name on the wrap."""
    look = 'day'; sky(look)
    box('Bowl', 0, 8, 5.0, 26, 14, 10, plain('Bowl concrete', '#d9d6cf', rough=0.7))
    wrap = m('Wrap', '#f4f2ee', rough=0.6)
    for k in range(13):
        x = -12 + k * 2
        V.mesh_from('Wrap panel', [(x, -0.2, 3.6), (x + 2, -0.2, 3.6), (x + 1, -0.6, 8.6)], [(0, 1, 2)], wrap)
        V.mesh_from('Wrap panel b', [(x + 1, -0.6, 8.6), (x + 3, -0.6, 8.6), (x + 2, -0.2, 3.6)], [(0, 1, 2)], m('Wrap shade', '#e2e0da', rough=0.6))
    box('Roof ring', 0, 6, 10.4, 28, 10, 0.4, m('Roof', '#f4f2ee', rough=0.5))
    for x in range(-12, 13, 3):
        box('Floodlight', x, 1.4, 10.1, 1.2, 0.3, 0.2, glow('Flood', '#ffffff', 2.0))
    box('Concourse', 0, -0.1, 1.8, 26, 0.1, 3.6, m('Concourse', '#3a3e44', rough=0.4))
    for k in range(6):
        box('Turnstile', -10 + k * 1.6, -0.6, 0.6, 0.9, 0.6, 1.2, m('Turnstile', '#7a2f5f', rough=0.4))
    box('Name band', -1.6, -0.7, zr(210, -0.7), 13, 0.1, 1.0, m('Band claret', '#7a2f5f', rough=0.4))
    name('LONDON STADIUM', 520, 210, 0.66, m('Stadium letters', '#f4f4f4', rough=0.4), y=-0.8, spacing=1.12)
    door(DOOR_X, look, w=3.0, h=3.0, light='#f0f4ff', frame='#3a3e44')
    street(look, rng, pave='#c8c4ba', lamps=(-11.6, 11.6), yellow=False, road=False)
    L.plane('Plaza', (0, KERB_Y - 10, -0.01), (40, 20), V.textured('Plaza', hx('#bdb8ac'), var=0.08, scale=8, rough=0.8))
    return look


def westfield(rng):
    """Westfield Stratford City: the big glass entrance under its canopy, the name in white on the stone, shoppers'
    bags and the olympic-park planting out front."""
    look = 'day'; sky(look)
    box('Mall', 0, 7, 6.0, 26, 14, 12, plain('Mall stone', '#d8d4cc', rough=0.6))
    box('Glass wall', 1.0, -0.1, 4.0, 16, 0.1, 8, m('Mall glass', '#7fa0b8', rough=0.03, coat=1.0))
    for x in range(-7, 10, 2):
        box('Mall mullion', x, -0.18, 4.0, 0.1, 0.06, 8, m('Mullion', '#e8eaec', rough=0.3, metal=0.7))
    box('Inside glow', 1.0, 0.4, 2.0, 15, 0.1, 4, glow('Mall inside', '#fff6e8', 1.4))
    V.mesh_from('Canopy', [(-7, -0.2, 4.4), (9, -0.2, 4.4), (9, -3.6, 4.0), (-7, -3.6, 4.0)], [(0, 1, 2, 3)], m('Canopy', '#f4f4f2', rough=0.4))
    name('WESTFIELD', 340, 186, 1.0, m('Westfield letters', '#1d1d22', rough=0.4), y=-0.3, spacing=1.2)
    name('STRATFORD CITY', 340, 240, 0.42, m('Westfield sub', '#5a5e66', rough=0.4), y=-0.3, spacing=1.3)
    for x in (-10.6, 11.2):
        L.cylinder('Planter', (x, -1.8, 0.35), 0.8, 0.7, m('Planter', '#cfcac0', rough=0.6), verts=24)
        L.sphere('Shrub', (x, -1.8, 1.2), 0.8, m('Shrub', (0.12, 0.28, 0.1), rough=0.85), ico=True, subdiv=2)
    door(DOOR_X, look, w=3.4, h=3.2, light='#fff6e8', frame='#e8eaec')
    street(look, rng, pave='#d4d0c6', lamps=(-12.0,), yellow=False, road=False)
    L.plane('Boulevard', (0, KERB_Y - 10, -0.01), (40, 20), V.textured('Boulevard', hx('#c8c4ba'), var=0.06, scale=8, rough=0.8))
    return look


def excel(rng):
    """ExCeL London's boulevard entrance during Comic Con: the long steel-and-glass hall, the masts, the event banners
    and the name over the doors."""
    look = 'day'; sky(look)
    box('Hall', 0, 7, 4.6, 26, 14, 9.2, plain('Hall cladding', '#c9cdd2', rough=0.5))
    box('Entrance glass', 2.0, -0.1, 3.0, 14, 0.1, 6, m('Hall glass', '#8fb0c6', rough=0.03, coat=1.0))
    for x in range(-5, 10, 2):
        box('Hall mullion', x, -0.18, 3.0, 0.1, 0.06, 6, m('Mullion', '#e8eaec', rough=0.3, metal=0.7))
    steel = m('Mast', '#9aa3ad', rough=0.3, metal=0.9)
    for x in (-10.6, -6.0):
        L.cylinder('Mast', (x, -0.8, 5.5), 0.14, 11, steel, verts=12)
        for k, c in enumerate(('#d0202e', '#9146ff')):
            box('Mast banner', x + 0.5, -0.8, 7.6 - k * 3.0, 0.9, 0.04, 2.6, m(f'Banner {c}', c, rough=0.6))
    box('Name band', 2.0, -0.3, zr(150, -0.3), 13, 0.12, 1.1, m('Band navy', '#1d3a5f', rough=0.4))
    name('EXCEL LONDON', 700, 150, 0.8, m('Excel letters', '#f4f4f4', rough=0.4), y=-0.4, spacing=1.15)
    box('Con banner', 2.0, -0.22, 6.4, 10, 0.04, 0.9, glow('Con banner', '#d0202e', 1.4))
    door(DOOR_X, look, w=3.4, h=3.0, light='#f0f4ff', frame='#e8eaec')
    for k in range(4):
        box('Queue barrier', -2.4 + k * 1.6, -3.2, 0.5, 1.4, 0.06, 0.9, m('Barrier', '#d0d0d0', rough=0.3, metal=0.8))
    street(look, rng, pave='#c8c4ba', lamps=(-12.0,), yellow=False, road=False)
    L.plane('Boulevard', (0, KERB_Y - 10, -0.01), (40, 20), V.textured('Boulevard', hx('#bdb8ac'), var=0.06, scale=8, rough=0.8))
    return look


def airport(rng):
    """London City Airport: the low terminal's glass front, the purple-and-white name, the drop-off with a black cab
    pulled in and wheelie cases on the kerb."""
    look = 'day'; sky(look)
    box('Terminal', 0, 6, 3.8, 26, 12, 7.6, plain('Terminal white', '#eceae4', rough=0.5))
    box('Terminal glass', 0, -0.1, 2.2, 24, 0.1, 4.4, m('Terminal glass', '#8fb0c6', rough=0.03, coat=1.0))
    for x in range(-12, 13, 2):
        box('Terminal mullion', x, -0.18, 2.2, 0.1, 0.06, 4.4, m('Mullion', '#3a3e44', rough=0.3, metal=0.7))
    V.mesh_from('Canopy', [(-13, -0.2, 4.8), (13, -0.2, 4.8), (13, -3.8, 4.4), (-13, -3.8, 4.4)], [(0, 1, 2, 3)], m('Canopy', '#f6f6f4', rough=0.4))
    box('Name band', -1.6, -0.3, zr(166, -0.3), 15, 0.12, 1.2, m('Band white', '#f8f8f8', rough=0.4))
    name('LONDON CITY AIRPORT', 520, 166, 0.66, m('Airport letters', '#4a3a8a', rough=0.4), y=-0.4, spacing=1.12)
    door(DOOR_X, look, w=3.0, h=2.8, light='#f0f4ff', frame='#3a3e44')
    for k in range(3):
        box('Suitcase', -8 + k * 0.6, -2.4, 0.35, 0.4, 0.25, 0.7, m(f'Case {k}', ['#c8102e', '#1d2a4a', '#111111'][k], rough=0.3, coat=1), bevel=0.05)
    cab = m('Cab black', '#18191d', rough=0.25, metal=0.5, coat=1.0)
    box('Cab body', -3.0, ad(668), 0.75, 4.4, 1.7, 0.9, cab, bevel=0.18)
    box('Cab cabin', -3.2, ad(668), 1.55, 2.6, 1.6, 0.75, cab, bevel=0.16)
    box('Cab light', -2.6, ad(668), 2.0, 0.4, 0.2, 0.14, glow('Taxi', '#ffb43a', 2.0))
    street(look, rng, pave='#c8c4ba', lamps=(), yellow=False)
    return look


FRONTS = {'home': home, 'ld-camden': camden, 'ld-primrose': primrose, 'ld-kingscross': kingscross, 'ld-soho': soho,
          'ld-piccadilly': piccadilly, 'ld-hydepark': hydepark, 'ld-southbank': southbank, 'ld-wembley': wembley,
          'ld-highgate': highgate, 'ld-chicken': chicken, 'ld-boxpark': boxpark, 'ld-bricklane': bricklane,
          'ld-studio': studio, 'ld-marshes': marshes, 'ld-stadium': stadium, 'ld-westfield': westfield,
          'ld-excel': excel, 'ld-airport': airport}


def render(front, preview):
    SIGNS.clear()
    rng = random.Random(sum(map(ord, front)) * 31)
    look = FRONTS[front](rng)
    s = bpy.context.scene
    s.cycles.samples = int(os.environ.get('SAMPLES', '24' if preview else '64'))
    if preview:
        s.render.resolution_percentage = 50
    png = os.path.join(WORK, f'{front}.png')
    img = L.render(png)
    img = L.bloom(img, threshold=0.82, radius=12, strength=0.4)
    from PIL import Image
    import numpy as np
    out = Image.fromarray((np.clip(img[..., :3], 0, 1) * 255 + .5).astype(np.uint8))
    if preview:
        out.save(os.path.join(WORK, f'{front}-preview.jpg'), quality=85)
    else:
        out.resize((1800, 1200)).save(os.path.join(OUT, f'{front}.jpg'), quality=86, optimize=True)
    xs = [b[0] for b in SIGNS] + [b[1] for b in SIGNS]
    ys = [b[2] for b in SIGNS] + [b[3] for b in SIGNS]
    box_ = [max(0, min(xs)), min(1200, max(xs)), max(0, min(ys)), max(ys)] if SIGNS else None
    return {'sign': box_, 'sky': SKY_TOP[look]}


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    preview = '--preview' in argv
    names = [a for a in argv if not a.startswith('--')] or list(FRONTS)
    jpath = os.path.join(WORK, 'signs.json')
    data = json.load(open(jpath)) if os.path.exists(jpath) else {}
    for n in names:
        done = os.path.join(WORK, f'{n}-preview.jpg') if preview else os.path.join(OUT, f'{n}.jpg')
        if '--resume' in argv and os.path.exists(done):
            continue          # already rendered (lets a long run pick up where it stopped)
        data[n] = render(n, preview)
        json.dump(data, open(jpath, 'w'), indent=1)
        print('FRONT', n, json.dumps(data[n]), flush=True)
