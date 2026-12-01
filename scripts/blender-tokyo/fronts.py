"""Streamer Life's Tokyo street fronts: the entrance still at the top of every Tokyo place's screen, built in Blender.

  python scripts/blender-tokyo/fronts.py -- [front ...] [--preview]     # default: every front

Each front writes assets/arrivals/sl_tokyo/<place>.jpg (1800 x 1200) in the frame src/classic/places/entrance-plan.ts
expects (1200 x 800 art units, the pavement from y 446, the kerb at 600, the traffic lane at 706, the door at x 820),
and outputs/tokyo-fronts/signs.json with the box round each front's built-in name and its sky colour, which
src/classic/cities/sl_tokyo.tsx's `fronts` carries. Same camera and frame maths as Miami's (scripts/blender/
vice_entrances.py), so people and cars land on the pavement; every building is Tokyo's own.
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
OUT = os.path.join(ROOT, 'assets', 'arrivals', 'sl_tokyo')
WORK = os.path.join(ROOT, 'outputs', 'tokyo-fronts')
TEX = os.path.join(WORK, 'tex')
for d in (OUT, WORK, TEX):
    os.makedirs(d, exist_ok=True)
K, THETA, DOOR_X, ax = E.K, E.THETA, E.DOOR_X, E.ax
KERB_Y, LANE_Y = E.KERB_Y, E.LANE_Y
INTER = os.path.join(ROOT, 'scripts', 'blender', 'fonts', 'InterDisplay-Bold.otf')
JP_FONTS = ['/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', '/usr/share/fonts/truetype/fonts-japanese-gothic.ttf',
            '/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc']
JP = next((f for f in JP_FONTS if os.path.exists(f)), INTER)
SIGNS = []


def zr(row, y):
    """The height at depth y that lands on art row `row`."""
    return ((446 - row) * K - y * math.sin(THETA)) / math.cos(THETA)


def m(name, colour, **kw):
    return L.mat(name, V.hexc(colour) if isinstance(colour, str) else colour, **kw)


def glow(name, colour, strength):
    return L.emission(name, V.hexc(colour) if isinstance(colour, str) else colour, strength)


def plain(name, colour, rough=0.8, var=0.06, scale=5):
    return V.textured(name, V.hexc(colour), var=var, scale=scale, rough=rough)


def box(name, x, y, z, w, d, h, mat, bevel=0.0):
    """A box by its centre (metres; y is depth, negative toward the camera)."""
    return L.box(name, (x, y, z), (w, d, h), mat, bevel=bevel)


def name(text, x_art, y_art, size, mat, y=-0.32, font=INTER, spacing=1.05, extrude=0.06):
    """Built-in lettering centred on art point (x_art, y_art), its box recorded for the app's camera."""
    cx = ax(x_art)
    cz = zr(y_art, y)
    old = L.FONT
    L.FONT = font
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


def sign_tex(key, lines, w, h, bg, fg='#ffffff', vertical=False, sub=None, sub_fg=None, border=None):
    """A painted sign as a texture (Japanese welcome): `vertical` stacks one character per row."""
    from PIL import Image, ImageDraw, ImageFont
    pw, ph = int(w * 200), int(h * 200)
    im = Image.new('RGBA', (pw, ph), bg)
    d = ImageDraw.Draw(im)
    f = lambda s, latin=False: ImageFont.truetype(INTER if latin else JP, max(8, int(s)))
    if border:
        d.rectangle((5, 5, pw - 5, ph - 5), outline=border, width=max(3, pw // 80))
    if vertical:
        chars = list(lines[0])
        size = min(pw * 0.74, ph * 0.88 / len(chars))
        y = (ph - size * len(chars)) / 2
        for c in chars:
            ft = f(size)
            d.text(((pw - d.textlength(c, font=ft)) / 2, y), c, font=ft, fill=fg)
            y += size
    else:
        main = 0.64 if sub else 0.82
        each = ph * main / len(lines)
        y = ph * (0.06 if sub else 0.09)
        for l in lines:
            latin = all(ord(c) < 0x2E80 for c in l)
            ft = f(each * 0.82, latin)
            while d.textlength(l, font=ft) > pw * 0.9:
                ft = f(ft.size * 0.92, latin)
            d.text(((pw - d.textlength(l, font=ft)) / 2, y + (each - ft.size) / 2), l, font=ft, fill=fg)
            y += each
        if sub:
            ft = f(ph * 0.2, True)
            while d.textlength(sub, font=ft) > pw * 0.9:
                ft = f(ft.size * 0.92, True)
            d.text(((pw - d.textlength(sub, font=ft)) / 2, ph * 0.72), sub, font=ft, fill=sub_fg or fg)
    p = os.path.join(TEX, key + '.png')
    im.save(p)
    return p


def board(key, lines, x, y, z, w, h, bg, fg='#ffffff', lit=0.0, rot=0.0, named=False, **kw):
    """A sign card on the facade, centred at (x, y, z), facing the street. `named`: it carries the place's name, so
    its box goes to the app like a built-in name's."""
    if named:
        top = 446 - ((z + h / 2) * math.cos(THETA) + y * math.sin(THETA)) / K
        bot = 446 - ((z - h / 2) * math.cos(THETA) + y * math.sin(THETA)) / K
        SIGNS.append([round(600 + (x - w / 2) / K - 6), round(600 + (x + w / 2) / K + 6), round(top - 6), round(bot + 6)])
    ob = L.plane('Sign ' + key, (x, y, z), (w, h), L.image_mat('Sign ' + key, sign_tex(key, lines, w, h, bg, fg, **kw), emit_strength=lit), rot=(math.pi / 2, 0, rot))
    return ob


def windows(x0, x1, z0, z1, cols, rows, look, rng, glass='#3b5a74', frame='#ffffff', lit=0.5, y=0.0):
    w, h = (x1 - x0) / cols, (z1 - z0) / rows
    fm = m('Win frame ' + frame, frame, rough=0.5)
    pal = [(1.0, 0.78, 0.5), (1.0, 0.88, 0.66), (0.78, 0.88, 1.0)]
    for i in range(cols):
        for j in range(rows):
            cx, cz = x0 + w * (i + .5), z0 + h * (j + .5)
            box('Win frame', cx, y - 0.04, cz, w * .84, 0.08, h * .8, fm)
            if look == 'night' and rng.random() < lit:
                mt = glow(f'Lit {i}{j}', rng.choice(pal), rng.uniform(1.2, 2.6))
            elif look == 'night':
                mt = m('Dark pane', (0.02, 0.025, 0.04), rough=0.1, coat=1.0)
            else:
                mt = m('Pane ' + glass, glass, rough=0.05, coat=1.0)
            box('Win pane', cx, y - 0.1, cz, w * .74, 0.04, h * .7, mt)


def glass_door(x, look, w=2.2, h=2.8, light='#fff1d6', frame='#202226', auto=True):
    """Glass doors: Tokyo's are automatic sliders in a slim steel frame."""
    fm = m('Door frame ' + frame, frame, rough=0.35, metal=0.6)
    box('Door frame', x, -0.1, h / 2 + 0.06, w + 0.3, 0.1, h + 0.2, fm)
    box('Door glass', x, -0.15, h / 2, w, 0.04, h, glow('Door light', light, 2.6 if look == 'night' else 0.9))
    box('Door split', x, -0.18, h / 2, 0.05, 0.03, h, fm)
    if auto:
        box('Door sensor', x, -0.2, h + 0.05, 0.6, 0.1, 0.12, m('Sensor', '#1a1a1a', rough=0.4))
    if look == 'night':
        L.point('Door spill', (x, -0.9, 1.4), V.hexc(light), 140, radius=0.6)


def sky(look):
    s = E.setup('day' if look in ('day', 'golden') else 'night')
    if look == 'golden':
        for ob in bpy.data.objects:
            if ob.type == 'LIGHT' and ob.data.type == 'SUN':
                ob.data.color = (1.0, 0.74, 0.5)
                ob.rotation_euler = (math.radians(68), 0, math.radians(-35))
        L.area('Golden fill', (0, -14, 5), (0, 0, 4), (1.0, 0.78, 0.58), 1600, size=(30, 6))
    # Tokyo's skies: a pale clean blue, a peach evening over the bay, a navy night with the city's warm glow low down.
    cards = {'day': ['#F2F6F8', '#DCE8F0', '#B4CEE2', '#7FA8CC'], 'golden': ['#FFE2B8', '#FFC48E', '#EE9E8A', '#8E8CBE', '#4E5E9C'],
             'night': ['#C88A6A', '#5A4A6E', '#26304E', '#141C34', '#0A1024']}[look]
    card = E.sky_card(cards)
    card.location.y -= 0.5
    if look == 'night':
        L.area('Night fill', (0, -14, 6), (0, 0, 4), (0.75, 0.8, 1.0), 4200, size=(30, 6))
    return s


def street(look, rng, pave='#cfcac0', lamps=(-10.8, 10.8), road=True, zebra=False, kerb='#c4c0b8', pavement=True, water=False):
    """The pavement and road in front of every Tokyo place: grey interlocking pavers, the yellow tactile strip,
    slim street lamps, white lines on the road."""
    night = look == 'night'
    if pavement:
        L.plane('Pavement', (0, (KERB_Y + 2) / 2, 0), (40, 2 - KERB_Y), V.textured('Pavement', V.hexc(pave), var=0.07, scale=10, rough=0.75))
        jm = m('Joint', '#a6a198', rough=0.8)
        for x in [i * 0.6 for i in range(-22, 23)]:
            box('Joint', x, KERB_Y / 2, 0.002, 0.015, -KERB_Y, 0.003, jm)
        box('Tactile strip', 0, KERB_Y * 0.45, 0.004, 40, 0.3, 0.008, m('Tactile', '#e8c02a', rough=0.6))
    if water:
        L.plane('Water', (0, KERB_Y - 10, -0.25), (60, 20), V.water('Bay', color=(0.03, 0.18, 0.28), rough=0.06, chop=0.15))
        box('Seawall', 0, KERB_Y - 0.12, -0.05, 40, 0.3, 0.4, m('Seawall', '#d8d4cc', rough=0.7))
    elif road:
        box('Kerb', 0, KERB_Y - 0.1, 0.07, 40, 0.24, 0.14, m('Kerb', kerb, rough=0.7))
        L.plane('Road', (0, KERB_Y - 10, -0.02), (40, 20), V.textured('Asphalt', V.hexc('#4a4c50' if not night else '#22252c'), var=0.1, scale=22, rough=0.85 if not night else 0.5))
        white = m('Line', '#f2f2ee', rough=0.6)
        box('Edge line', 0, KERB_Y - 0.5, -0.01, 40, 0.12, 0.01, white)
        if zebra:
            for x in [i * 0.9 for i in range(-14, 15)]:
                box('Zebra', x, E.art_depth(700), -0.01, 0.45, 3.4, 0.01, white)
        else:
            for x in range(-12, 13, 5):
                box('Dash', x, E.art_depth(770), -0.01, 2.6, 0.14, 0.01, white)
        if night:
            for k in range(6):
                box('Head trail', rng.uniform(-12, 12), E.art_depth(790), 0.55, rng.uniform(2, 5), 0.05, 0.06, glow('Head', (0.95, 0.95, 1.0), 12))
                box('Tail trail', rng.uniform(-12, 12), E.art_depth(796), 0.5, rng.uniform(2, 5), 0.05, 0.05, glow('Tail', (1, 0.1, 0.06), 10))
    pole = m('Pole', '#8a9096', rough=0.35, metal=0.7)
    for x in lamps:
        L.cylinder('Lamp pole', (x, KERB_Y + 0.5, 2.6), 0.06, 5.2, pole, verts=12)
        box('Lamp arm', x + 0.5, KERB_Y + 0.5, 5.15, 1.1, 0.12, 0.08, pole)
        box('Lamp head', x + 0.95, KERB_Y + 0.5, 5.08, 0.6, 0.22, 0.06, glow('Lamp', (1.0, 0.95, 0.85), 9 if night else 0.3))
        if night:
            L.spot('Lamp light', (x + 0.95, KERB_Y + 0.5, 5.0), (x + 0.95, KERB_Y + 0.2, 0), (1.0, 0.9, 0.75), 900, size_deg=70, volume=False)


def tree(x, y, rng, colour=(0.08, 0.22, 0.07), h=2.8, r=1.2):
    bark = m('Bark', '#5a4636', rough=0.9)
    leaf = m('Leaf ' + str(colour), colour, rough=0.8)
    L.cylinder('Trunk', (x, y, h / 2), 0.14, h, bark, verts=10)
    for k in range(5):
        L.sphere('Canopy', (x + rng.uniform(-1, 1) * r * 0.7, y + rng.uniform(-0.5, 0.5), h + rng.uniform(-0.2, 0.9)), rng.uniform(0.75, 1.1) * r, leaf, ico=True, subdiv=2)


def vending(x, y, colour='#e8eef2'):
    box('Vending', x, y, 0.92, 1.0, 0.75, 1.84, m('Vending ' + colour, colour, rough=0.35))
    box('Vending window', x, y - 0.39, 1.2, 0.86, 0.03, 0.9, glow('Vending glow', '#f4f8ff', 1.6))


# ---------------------------------------------------------------------------------------------------------------
# The fronts, one per Tokyo place. Each returns its look: 'day', 'golden' or 'night'.
# ---------------------------------------------------------------------------------------------------------------

def scramble(rng):
    """The station side of the scramble: the glass corner building with its big screen, the zebra stripes in front."""
    look = 'day'; sky(look)
    box('Glass block', -2, 6, 6.5, 22, 10, 13, m('Corner glass', '#46607a', rough=0.04, coat=1.0))
    for x in range(-12, 10, 2):
        box('Mullion', x, 0.95, 6.5, 0.1, 0.1, 13, m('Mullion', '#d6dade', rough=0.3, metal=0.7))
    box('Screen frame', -2.5, 0.6, zr(150, 0.6), 13.4, 0.3, 5.4, m('Screen frame', '#111418', rough=0.4))
    box('Screen', -2.5, 0.42, zr(150, 0.42), 12.8, 0.05, 4.9, glow('Screen', '#e8463f', 1.6))
    board('scr-screen', ['渋谷'], -6.0, 0.38, zr(150, 0.38), 4.0, 3.2, '#e8463f', '#ffffff', lit=1.4)
    name('SHIBUYA SCRAMBLE', 460, 270, 0.62, glow('Band letters', '#ffffff', 3.0), y=-0.2, spacing=1.15)
    box('Name band', -2.5, -0.05, zr(270, -0.05), 13.4, 0.12, 0.9, m('Band', '#111418', rough=0.4))
    box('Right block', 9.5, 5, 5.0, 5, 10, 10, plain('Tile', '#d8d4cc'))
    windows(7.2, 11.8, 3.4, 9.6, 3, 4, look, rng, glass='#6a8aa6')
    board('station', ['渋谷駅'], 9.5, -0.02, 2.6, 3.4, 0.9, '#1d5c3a', '#ffffff', sub='Shibuya Sta.')
    glass_door(DOOR_X, look, w=2.6, h=2.8, frame='#c0c4c8')
    street(look, rng, zebra=True, lamps=(-11.5, 1.0))
    return look


def shibuyasky(rng):
    """The foot of Shibuya Scramble Square: vertical glass fins rising out of frame, the Shibuya Sky entrance."""
    look = 'golden'; sky(look)
    box('Tower', 0, 8, 9, 26, 16, 18, m('Tower glass', '#5a7290', rough=0.04, coat=1.0))
    for x in [-12.5 + i * 0.9 for i in range(29)]:
        box('Fin', x, -0.2, 9, 0.12, 0.5, 18, m('Fin', '#e6e8ea', rough=0.3, metal=0.6))
    box('Podium', 0, 0.45, 1.8, 26, 1.0, 3.6, m('Podium', '#2a2e34', rough=0.4))
    mull = m('Mullion', '#2a2e34', rough=0.35, metal=0.6)
    for x in [-12.0 + i * 1.6 for i in range(16)]:
        if abs(x - DOOR_X) > 2.0:
            box('Lobby pane', x, -0.1, 1.55, 1.5, 0.04, 3.0, glow('Lobby glass', '#f6dcb4', 0.7))
        box('Mullion', x + 0.8, -0.12, 1.55, 0.08, 0.06, 3.1, mull)
    box('Lobby head', 0, -0.12, 3.15, 26, 0.1, 0.18, mull)
    L.area('Lobby', (0, -2, 2), (0, 0, 1.5), (1.0, 0.85, 0.65), 900, size=(20, 3))
    box('Name panel', -2.8, -0.95, zr(205, -0.95), 10.5, 0.1, 1.4, m('Name panel', '#14181e', rough=0.4))
    name('SHIBUYA SKY', 455, 205, 0.95, glow('Sky letters', '#f6e6c8', 2.6), y=-1.05, spacing=1.2)
    board('sky-floor', ['46F 展望施設'], -2.8, -1.02, zr(250, -1.02), 4.2, 0.45, '#14181e', '#f6e6c8', lit=1.2)
    glass_door(DOOR_X, look, w=3.0, h=2.9, light='#ffe6c0', frame='#2a2e34')
    street(look, rng, lamps=(-11.0,))
    return look


def donki(rng):
    """MEGA Don Quijote at night: a yellow-and-red wall of signs, the windows stacked with goods, the doors wide open."""
    look = 'night'; sky(look)
    box('Building', 0, 6, 6, 26, 10, 12, plain('Donki wall', '#f2c230', rough=0.6))
    for k in range(3):
        box('Floor band', 0, -0.06, 3.6 + k * 2.6, 26, 0.12, 0.25, m('Red band', '#d8231c', rough=0.5))
    board('donki-main', ['MEGA ドン・キホーテ'], -2.5, -0.2, zr(150, -0.2), 13.0, 2.2, '#1a1a8a', '#f2e033', lit=2.2, named=True, sub='DON QUIJOTE SHIBUYA', sub_fg='#ffffff')
    for k, (txt, c) in enumerate((('驚安', '#d8231c'), ('激安', '#1a1a8a'), ('24時間', '#d8231c'), ('免税', '#1a1a8a'))):
        board(f'donki-pop-{k}', [txt], -10.5 + k * 3.2, -0.12, zr(300, -0.12), 2.6, 1.1, '#ffffff' if k % 2 else '#f2e033', c, lit=1.6)
    for x in (-10, -6.5, -3, 0.5):
        box('Goods window', x, -0.04, 1.4, 3.0, 0.06, 2.2, glow('Goods glow', '#fff4dc', 1.4))
        for k in range(12):
            box('Goods', x - 1.3 + (k % 6) * 0.5, -0.1, 0.6 + (k // 6) * 0.9, 0.38, 0.1, 0.6, m(f'Goods {k % 5}', ['#e8392e', '#2a6fd0', '#f2c230', '#3aa25a', '#e85aa0'][k % 5], rough=0.5))
    glass_door(DOOR_X, look, w=3.4, h=2.9, light='#fff4dc', frame='#d8231c')
    street(look, rng, lamps=(-11.5, 11.5))
    return look


def konbini(rng):
    """The Lawson at night: white walls, the blue band and its milk-can sign, the shop glowing through the glass."""
    look = 'night'; sky(look)
    box('Upper floors', 0, 6, 7.0, 26, 10, 14, plain('Mansion tile', '#cfcac0'))
    windows(-12, 12, 4.4, 13, 12, 3, look, rng, lit=0.4, frame='#e8e4dc')
    box('Shop', 0, -0.1, 1.9, 16, 0.4, 3.8, m('Shop white', '#f4f4f2', rough=0.5))
    box('Blue band', 0, -0.35, zr(300, -0.35), 16, 0.12, 1.0, glow('Lawson blue', '#1d6fd0', 1.8))
    name('LAWSON', 470, 300, 0.75, glow('Lawson white', '#ffffff', 3.0), y=-0.45, spacing=1.2)
    for x in (-6.5, -3.2, 0.1):
        box('Shop glass', x, -0.32, 1.35, 3.0, 0.04, 2.3, glow('Shop light', '#f4f8ff', 2.2))
        for k in range(10):
            box('Shelf goods', x - 1.2 + (k % 5) * 0.6, -0.36, 0.5 + (k // 5) * 0.7, 0.4, 0.06, 0.4, m(f'Goods {k % 4}', ['#e8392e', '#3aa25a', '#f2c230', '#2a6fd0'][k % 4], rough=0.5))
    L.point('Shop spill', (-3, -1.5, 1.6), (0.9, 0.95, 1.0), 600, radius=1.0)
    glass_door(DOOR_X, look, w=2.2, h=2.6, light='#f4f8ff', frame='#c0c4c8')
    vending(-10.2, -0.8, '#e8392e')
    vending(-8.9, -0.8, '#e8eef2')
    street(look, rng, lamps=(-11.8, 11.5))
    return look


def home(rng):
    """Your building over the Meguro canal: a four-storey tiled mansion with balconies, cherry trees on the canal path."""
    look = 'day'; sky(look)
    box('Mansion', 0.5, 6, 6, 18, 10, 12, plain('Mansion tile', '#e6dfd2', scale=12))
    for j in range(3):
        box('Balcony', 0.5, -0.5, 3.4 + j * 3.0, 17, 1.0, 0.1, m('Balcony slab', '#d8d2c6', rough=0.6))
        box('Balcony rail', 0.5, -1.0, 3.95 + j * 3.0, 17, 0.05, 1.0, m('Balcony glass', '#c8d8e0', rough=0.05, coat=1.0))
        windows(-7.5, 8.5, 3.6 + j * 3.0, 6.0 + j * 3.0, 6, 1, look, rng, glass='#8aa4b8', frame='#bfc2c4')
    box('Entrance', DOOR_X, 0.3, 1.5, 3.0, 0.6, 3.0, m('Entrance stone', '#8a8478', rough=0.6))
    glass_door(DOOR_X, look, w=1.8, h=2.5, frame='#5a5650')
    board('mansion-name', ['中目黒ハイツ'], DOOR_X + 2.3, -0.08, 2.0, 1.4, 0.4, '#3a3630', '#f2ead8', sub='NAKAMEGURO HEIGHTS', sub_fg='#d8c8a8')
    for x in (-12, -9.5):
        box('Neighbour', x, 6, 5, 2.6, 10, 10, plain('Neighbour', '#d0cac0'))
    for x in (-10.5, -5.5, 1.0, 11.5):
        tree(x, -2.2, rng, colour=(0.9, 0.5, 0.62), h=2.6, r=1.3)
    street(look, rng, lamps=(-12.0,), road=False)
    L.plane('Canal', (0, KERB_Y - 10, -1.2), (60, 20), V.water('Canal', color=(0.04, 0.12, 0.12), rough=0.05, chop=0.12))
    box('Canal rail', 0, KERB_Y - 0.1, 0.5, 40, 0.06, 0.06, m('Rail', '#4a4e52', rough=0.4, metal=0.6))
    return look


def takeshita(rng):
    """The station end of Takeshita Street: the arch with its name, shops crowding both sides under bright signs."""
    look = 'day'; sky(look)
    cols = ['#f4d2de', '#ffe9a8', '#cfe8f2', '#e8d8f4', '#ffffff']
    for i, x in enumerate((-10.5, -6.0, 6.5, 11.0)):
        box('Shop block', x, 5, 4.5, 4.4, 10, 9 + i % 2, plain(f'Shop {i}', cols[i]))
        box('Shopfront', x, -0.05, 1.3, 4.0, 0.06, 2.4, glow(f'Shopfront {i % 2}', '#fff4ec', 1.0))
        board(f'tk-shop-{i}', [['クレープ', '古着', 'プリクラ', 'カフェ'][i]], x, -0.1, 3.2, 3.6, 0.8, ['#e8458a', '#5a4ad0', '#2ab8c8', '#f28a2a'][i], '#ffffff', sub=['CREPES', 'VINTAGE', 'PURIKURA', 'CAFE'][i])
    box('Street beyond', 0.25, 12, 3, 8, 6, 6, plain('Beyond', '#e8e0f0'))
    for x in (-3.6, 4.1):
        L.cylinder('Arch post', (x, -0.6, 2.8), 0.14, 5.6, m('Arch white', '#f4f2ec', rough=0.4, metal=0.3), verts=16)
    board('tk-arch', ['竹下通り'], 0.25, -0.6, zr(200, -0.6), 7.2, 1.5, '#ffffff', '#e8458a', border='#5a4ad0')
    name('TAKESHITA STREET', 610, 262, 0.42, m('Arch letters', '#5a4ad0', rough=0.4), y=-0.68, spacing=1.15)
    for k in range(-6, 7):
        L.sphere('Arch balloon', (0.25 + k * 0.6, -0.6, zr(158, -0.6) + 0.25 * math.cos(k)), 0.22, m(f'Balloon {k % 4}', ['#e8458a', '#f2c230', '#3ab0e0', '#9a6ad8'][k % 4], rough=0.3))
    box('Door block', DOOR_X + 2.5, 0.3, 1.5, 4.0, 0.6, 3.0, plain('Door block', '#f4d2de'))
    glass_door(DOOR_X, look, w=2.0, h=2.6, frame='#e8458a')
    street(look, rng, lamps=(-12.0, 12.0))
    return look


def yoyogi(rng):
    """Yoyogi Park's Harajuku gate: stone posts, the park's name on a low wall, ginkgos gone gold and the forest behind."""
    look = 'day'; sky(look)
    for k in range(12):
        tree(-13 + k * 2.4, 6 + rng.uniform(0, 4), rng, colour=(0.08, 0.22, 0.07), h=4.5, r=2.0)
    for x in (-8.5, -3.0, 7.0, 11.5):
        tree(x, 1.5, rng, colour=(0.8, 0.6, 0.12), h=3.2, r=1.4)
    stone = plain('Gate stone', '#b8b2a6', rough=0.8)
    box('Gate wall L', -6.0, 0, 0.6, 10, 0.6, 1.2, stone)
    box('Gate wall R', 10.5, 0, 0.6, 6, 0.6, 1.2, stone)
    for x in (-1.0, DOOR_X - 1.6, DOOR_X + 1.6):
        box('Gate post', x, 0, 1.3, 0.8, 0.8, 2.6, stone)
    box('Name stone', -5.5, -0.32, 1.0, 7.0, 0.1, 1.0, m('Name stone', '#5a564e', rough=0.6))
    name('YOYOGI PARK', 330, 425, 0.55, m('Park letters', '#f2ead8', rough=0.4), y=-0.4, spacing=1.15)
    board('yoyogi-jp', ['代々木公園'], -10.2, -0.38, 1.0, 2.0, 0.7, '#5a564e', '#f2ead8')
    L.plane('Park path', (DOOR_X, 5, 0.003), (3.0, 10), V.textured('Park path', V.hexc('#d8ccb4'), var=0.08, scale=6, rough=0.8))
    street(look, rng, lamps=(-12.0, 12.0))
    return look


def goldengai(rng):
    """The mouth of a Golden Gai alley at night: two-storey bars a door wide, red lanterns, the district's arch sign."""
    look = 'night'; sky(look)
    woods = ['#5a3a2a', '#4a3226', '#6a4a36', '#3a2a22', '#7a5a3e']
    bars = ['花', '月', '凛', 'ナナ', '蛍', '夢', '暁', '灯']
    xs = [-11.5, -9.3, -7.1, -4.9, -2.7, 7.6, 9.8, 12.0]
    for i, x in enumerate(xs):
        box('Bar', x, 4, 2.8, 2.1, 8, 5.6 + (i % 3) * 0.4, plain(f'Bar wood {i % 5}', woods[i % 5], rough=0.85))
        box('Bar door', x, -0.05, 1.0, 0.9, 0.06, 2.0, glow(f'Bar door {i % 3}', ['#ffb870', '#ff9a58', '#ffd09a'][i % 3], 1.4))
        board(f'gg-{i}', [bars[i]], x, -0.12, 3.4, 0.6, 1.4, ['#f4ead6', '#1a1a1a', '#e8442e', '#f2c230'][i % 4], ['#1a1a1a', '#f4ead6'][i % 2], lit=1.2, vertical=True)
        L.cylinder('Lantern', (x + 0.7, -0.4, 2.5), 0.2, 0.45, glow('Lantern', '#e8442e', 4.0), verts=16)
    box('Alley', 2.5, 8, 2.5, 6, 16, 5, m('Alley dark', '#140e0c', rough=0.9))
    for k in range(5):
        L.sphere('Alley lantern', (1.0 + (k % 2) * 3, 1 + k * 3, 2.6), 0.18, glow('Lantern', '#ff8a5a', 5.0))
    box('Arch beam', 2.5, -0.3, 5.4, 6.4, 0.3, 0.3, m('Arch steel', '#2a2a2a', rough=0.4, metal=0.6))
    for x in (-0.6, 5.6):
        L.cylinder('Arch post', (x, -0.3, 2.7), 0.08, 5.4, m('Arch steel', '#2a2a2a', rough=0.4, metal=0.6), verts=12)
    board('gg-arch', ['新宿ゴールデン街'], 2.5, -0.5, 4.7, 5.4, 1.0, '#f2c230', '#1a1a1a', lit=1.6)
    name('GOLDEN GAI', 650, 210, 0.55, glow('Arch letters', '#f2c230', 3.0), y=-0.55, spacing=1.2)
    L.point('Alley glow', (2.5, 0.5, 3.0), (1.0, 0.6, 0.35), 900, radius=1.5)
    street(look, rng, lamps=(-12.0,), road=True)
    return look


def akiba(rng):
    """Chuo-dori in Akihabara at night: a wall of lit signs and screens over the game shops."""
    look = 'night'; sky(look)
    names = [('ゲーム', 'GAMES'), ('フィギュア', 'FIGURES'), ('PCパーツ', 'PC PARTS'), ('アニメ', 'ANIME'), ('レトロゲーム', 'RETRO'), ('カード', 'CARDS')]
    cols = ['#e8392e', '#2a6fd0', '#f2c230', '#e85aa0', '#3aa25a', '#7a4ad0']
    for i, x in enumerate((-9.5, -1.0, 8.5)):
        box('Tower', x, 6, 7.5, 8.2, 10, 15, plain(f'Akiba {i}', ['#2e323a', '#3a3e46', '#d8d4cc'][i], rough=0.6))
        windows(x - 3.6, x + 3.6, 9.5, 14.5, 5, 2, look, rng, lit=0.5, frame='#20242a')
        for r in range(2):
            j, e = names[(i * 2 + r) % 6]
            board(f'ak-{i}-{r}', [j], x, -0.15, 4.6 + r * 2.4, 6.6, 1.8, cols[(i * 2 + r) % 6], '#ffffff', lit=2.2, sub=e)
        board(f'ak-vert-{i}', [['電気街', '秋葉原', '免税店'][i]], x + 3.7, -0.5, 7.0, 0.9, 5.0, cols[(i + 3) % 6], '#ffffff', lit=2.2, vertical=True, rot=math.radians(90))
        box('Ground floor', x, -0.04, 1.4, 7.6, 0.06, 2.6, glow(f'Akiba shop {i}', ['#fff2dc', '#eaf4ff', '#ffe8f2'][i], 1.8))
    box('Name band', 0, -0.25, zr(130, -0.25), 9.0, 0.12, 1.2, m('Band', '#111418', rough=0.4))
    name('AKIHABARA', 600, 130, 0.85, glow('Akiba letters', '#ffffff', 3.2), y=-0.35, spacing=1.2)
    glass_door(DOOR_X, look, w=2.4, h=2.6, light='#fff2dc')
    street(look, rng, lamps=(-12.0, 12.0))
    return look


def arcade(rng):
    """GiGO at night: the red arcade tower, the name down the corner, crane games glowing through every ground-floor pane."""
    look = 'night'; sky(look)
    box('Arcade', 0, 6, 7.5, 18, 10, 15, plain('Arcade red', '#c8281e', rough=0.55))
    tints = ['#ffd6e4', '#d6e8ff', '#fff0c8', '#e4d8ff']
    for j in range(4):
        for i in range(10):
            x = -7.2 + i * 1.6
            box('Floor pane', x, -0.05, 4.4 + j * 2.6, 1.44, 0.06, 1.4, glow(f'Floor pane {(i + j) % 4}', tints[(i + j) % 4], 1.1 + 0.4 * ((i * 7 + j) % 3) / 2))
        box('Floor sill', 0, -0.1, 3.65 + j * 2.6, 16.2, 0.12, 0.08, m('Sill', '#8a1a14', rough=0.5))
    box('Name panel', -5.8, -0.2, zr(150, -0.2), 5.0, 0.12, 2.2, glow('Name white', '#ffffff', 2.0))
    name('GiGO', 360, 150, 1.4, m('GiGO red', '#c8281e', rough=0.4), y=-0.32, spacing=1.05)
    board('gigo-floor', ['クレーンゲーム  音ゲー  格闘ゲーム'], 0.6, -0.15, zr(250, -0.15), 9.0, 0.7, '#1a1a1a', '#f2c230', lit=1.6)
    pastel = ['#f2c4d0', '#f2e6a8', '#bfe0f4', '#d8c4f4', '#f4f0e6']
    for k in range(6):
        x = -7.6 + k * 1.6
        box('Crane back', x, -0.05, 1.45, 1.2, 0.04, 1.3, glow(f'Crane back {k % 5}', pastel[k % 5], 1.4))
        for dx in (-0.62, 0.62):
            box('Crane post', x + dx, -0.4, 1.45, 0.06, 0.8, 1.3, m('Crane chrome', '#d8dce0', rough=0.25, metal=0.8))
        box('Crane claw', x, -0.4, 1.85, 0.08, 0.08, 0.45, m('Claw', '#c8ccd0', rough=0.3, metal=0.9))
        box('Crane light', x, -0.4, 2.15, 1.2, 0.7, 0.08, glow('Crane light', '#fff6ee', 6))
        box('Crane base', x, -0.4, 0.4, 1.3, 0.8, 0.8, m(f'Crane base {k % 4}', ['#e8392e', '#2a6fd0', '#e85aa0', '#f2c230'][k % 4], rough=0.35))
        for j in range(4):
            L.sphere('Plush', (x - 0.35 + j * 0.23, -0.4, 0.95), 0.14, m(f'Plush {j}', pastel[j], rough=0.95))
    glass_door(DOOR_X, look, w=2.4, h=2.8, light='#ffe6ee', frame='#1a1a1a')
    street(look, rng, lamps=(-12.0, 12.0))
    return look


def sensoji(rng):
    """The Kaminarimon at Senso-ji: the vermilion gate, its great red lantern, the gods in their niches either side."""
    look = 'day'; sky(look)
    red = m('Vermilion', '#c8342a', rough=0.5)
    roof = m('Roof', '#3a3e44', rough=0.6)
    box('Gate body', 0.5, 2, 3.0, 13, 3.6, 6.0, red)
    for x in (-5.0, -2.2, 3.2, 6.0):
        L.cylinder('Gate pillar', (x, -0.1, 3.0), 0.32, 6.0, red, verts=24)
    box('Gate opening', 0.5, -0.05, 2.6, 4.4, 0.1, 5.2, m('Opening dark', '#2a1a14', rough=0.8))
    V.mesh_from('Gate roof', [(-7.5, -2.4, 6.0), (8.5, -2.4, 6.0), (8.5, 4.4, 6.0), (-7.5, 4.4, 6.0), (-4.5, 1.0, 8.4), (5.5, 1.0, 8.4)],
                [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], roof)
    L.cylinder('Lantern', (0.5, -0.9, 3.0), 1.25, 3.2, m('Lantern red', '#c8281e', rough=0.6), verts=48)
    board('kaminarimon', ['雷門'], 0.5, -2.16, 3.0, 1.4, 2.2, '#c8281e', '#1a1a1a', vertical=True)
    L.cylinder('Lantern base', (0.5, -0.9, 1.3), 0.95, 0.25, m('Lantern black', '#1a1a1a', metal=0.3, rough=0.4), verts=32)
    for x, god in ((-3.6, '風神'), (4.6, '雷神')):
        box('Niche', x, -0.05, 2.4, 1.8, 0.1, 3.8, m('Niche grille', '#2a1a14', rough=0.8))
        board(f'god-{god}', [god], x, -0.12, 4.8, 1.0, 0.5, '#1a1a1a', '#f2c230')
    box('Name plaque', -9.0, -0.3, 1.4, 4.4, 0.12, 1.0, m('Plaque wood', '#4a321e', rough=0.6))
    name('SENSO-JI', 150, 400, 0.5, m('Plaque letters', '#f2ead8', rough=0.4), y=-0.38, spacing=1.15)
    for x in (-11.5, 11.5):
        box('Shop', x, 4, 2.0, 3.2, 8, 4, plain('Shop', '#e8e0d0'))
        box('Shop roof', x, 4, 4.1, 3.6, 8.4, 0.3, roof)
    street(look, rng, pave='#b8b2a6', lamps=(), road=True)
    return look


def tsukiji(rng):
    """A Tsukiji outer-market lane in the morning: stall awnings, hanging signs, styrofoam boxes on ice."""
    look = 'day'; sky(look)
    signs = [('まぐろ', '#1d3a6a'), ('玉子焼', '#c8281e'), ('海鮮丼', '#1d5c3a'), ('寿司', '#1a1a1a'), ('かき', '#2a6fd0')]
    for i, x in enumerate((-10.5, -6.2, -1.9, 7.4, 11.6)):
        box('Stall', x, 4, 2.5, 4.0, 8, 5.0, plain(f'Stall {i}', ['#d8d2c6', '#cfc8bc', '#e0dace'][i % 3]))
        box('Awning', x, -0.9, 2.7, 4.0, 1.8, 0.06, m(f'Awning {i % 3}', ['#2a6fd0', '#e8e4d8', '#c8281e'][i % 3], rough=0.7))
        board(f'ts-{i}', [signs[i][0]], x, -0.1, 3.8, 3.0, 0.9, signs[i][1], '#ffffff')
        box('Counter', x, -0.8, 0.45, 3.6, 1.0, 0.9, m('Counter', '#f2f0ea', rough=0.4))
        for j in range(5):
            box('Fish box', x - 1.4 + j * 0.7, -0.8, 1.0, 0.6, 0.8, 0.18, m('Styro', '#f4f4f2', rough=0.8))
    box('Market gate', 2.6, 0.5, 2.5, 5.0, 1.0, 5.0, plain('Gate', '#c8c2b6'))
    box('Name band', 1.0, -0.3, zr(200, -0.3), 10, 0.12, 1.1, m('Band', '#1d3a6a', rough=0.5))
    name('TSUKIJI OUTER MARKET', 650, 200, 0.5, m('Market letters', '#ffffff', rough=0.4), y=-0.4, spacing=1.12)
    board('ts-jp', ['築地場外市場'], 1.0, -0.36, zr(240, -0.36), 4.4, 0.6, '#1d3a6a', '#ffffff')
    glass_door(DOOR_X, look, w=2.2, h=2.6, light='#fff6e6', frame='#5a5650', auto=False)
    street(look, rng, pave='#9a9890', lamps=(-12.0,))
    return look


def seaside(rng):
    """Odaiba Seaside Park at golden hour: the boardwalk and beach, Liberty on her plinth, the Rainbow Bridge over the bay."""
    look = 'golden'; sky(look)
    L.plane('Bay far', (0, 40, -0.3), (200, 80), V.water('Bay far', color=(0.08, 0.2, 0.32), rough=0.08, chop=0.1))
    L.plane('Sand', (0, 8, 0.01), (40, 12), V.textured('Sand', V.hexc('#e6d4b4'), var=0.12, scale=18, rough=0.95))
    white = m('Bridge white', '#f2f0ea', rough=0.4)
    for x in (-8, 8):
        box('Bridge tower', x, 40, 6, 1.0, 1.0, 12, white)
    box('Bridge deck', 0, 40, 3.5, 60, 1.2, 0.5, white)
    for k in range(24):
        t0, t1 = k / 24, (k + 1) / 24
        zc = 12 - 8 * math.sin((t0 + t1) / 2 * math.pi)
        L.box('Cable', (-8 + 16 * (t0 + t1) / 2, 40, zc), (16 / 24 + 0.05, 0.1, 0.1), white)
    for k in range(20):
        h = rng.uniform(3, 9)
        box('Far city', -30 + k * 3.2, 60, h / 2, 2.6, 2, h, m(f'Far {k % 3}', ['#c8b8bc', '#bcaeb6', '#d0c0bc'][k % 3], rough=0.6))
    # black pines along the beach path, as on the real promenade
    for x, h in ((-10.5, 3.4), (-7.0, 2.9)):
        tree(x, 1.6, rng, colour=(0.1, 0.24, 0.14), h=h, r=1.0)
    for x in (-3.6, 1.6):
        box('Board post', x, -0.25, 0.6, 0.12, 0.12, 1.2, m('Board post', '#4a4e52', rough=0.4, metal=0.5))
    board('od-name', ['お台場海浜公園'], -1.0, -0.33, 1.55, 5.6, 1.1, '#1d3a6a', '#ffffff', named=True, sub='ODAIBA SEASIDE PARK', sub_fg='#cfe0f4')
    for x in (5.5, 10.5):
        box('Pavilion post', x, -0.5, 1.4, 0.15, 0.15, 2.8, m('Post wood', '#a07a54', rough=0.6))
    box('Pavilion roof', 8.0, -0.5, 2.9, 6.0, 2.0, 0.15, m('Roof wood', '#b08a5e', rough=0.6))
    street(look, rng, pave='#c4b49a', lamps=(-12.0, 12.0))
    return look


def bigsight(rng):
    """Tokyo Big Sight: the four upside-down pyramids on their legs over the glass entrance hall."""
    look = 'day'; sky(look)
    glassm = m('Hall glass', '#7a96ae', rough=0.04, coat=1.0)
    box('Entrance hall', 0, 3, 2.5, 26, 6, 5.0, glassm)
    for x in range(-12, 13, 2):
        box('Hall mullion', x, -0.02, 2.5, 0.1, 0.1, 5.0, m('Mullion', '#d6dade', rough=0.3, metal=0.7))
    steel = m('Pyramid steel', '#c8ccd0', rough=0.3, metal=0.8)
    for i, x in enumerate((-9.0, -3.0, 3.0)):
        cz = 9.5
        V.mesh_from('Pyramid', [(x - 2.8, 2.0 - 2.8, cz + 2.4), (x + 2.8, 2.0 - 2.8, cz + 2.4), (x + 2.8, 2.0 + 2.8, cz + 2.4), (x - 2.8, 2.0 + 2.8, cz + 2.4), (x, 2.0, cz - 2.2)],
                    [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 1, 2, 3)], steel)
        L.cylinder('Pyramid leg', (x, 2.0, 6.0), 0.35, 3.4, steel, verts=16)
    box('Name band', -3.0, -0.3, zr(300, -0.3), 14.0, 0.12, 1.1, m('Band', '#1d3a6a', rough=0.5))
    name('TOKYO BIG SIGHT', 450, 300, 0.62, m('Sight letters', '#ffffff', rough=0.4), y=-0.4, spacing=1.15)
    board('bs-jp', ['東京ビッグサイト'], 9.0, -0.12, zr(300, -0.12), 5.0, 1.0, '#ffffff', '#1d3a6a')
    for x in (-11.5, -6.5):
        L.cylinder('Banner pole', (x, -3.5, 2.6), 0.05, 5.2, m('Pole', '#8a9096', metal=0.7, rough=0.3), verts=10)
        board(f'bs-banner-{x}', ['GAME EXPO'], x + 0.55, -3.5, 3.6, 1.0, 2.4, '#e8392e' if x < -8 else '#2a6fd0', '#ffffff', vertical=True)
    glass_door(DOOR_X, look, w=3.4, h=2.9, frame='#c0c4c8')
    street(look, rng, lamps=(-12.0, 12.0))
    return look


FRONTS = {'tk-scramble': scramble, 'tk-shibuyasky': shibuyasky, 'tk-donki': donki, 'tk-konbini': konbini, 'home': home,
          'tk-takeshita': takeshita, 'tk-yoyogi': yoyogi, 'tk-goldengai': goldengai, 'tk-akiba': akiba, 'tk-arcade': arcade,
          'tk-sensoji': sensoji, 'tk-tsukiji': tsukiji, 'tk-seaside': seaside, 'tk-bigsight': bigsight}
SKY_TOP = {'day': '#7FA8CC', 'golden': '#4E5E9C', 'night': '#0A1024'}


def render(front, preview):
    SIGNS.clear()
    rng = random.Random(sum(map(ord, front)) * 31)
    look = FRONTS[front](rng)
    s = bpy.context.scene
    s.cycles.samples = int(os.environ.get('SAMPLES', '16' if preview else '64'))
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
        data[n] = render(n, preview)
        json.dump(data, open(jpath, 'w'), indent=1)
        print('FRONT', n, json.dumps(data[n]), flush=True)
