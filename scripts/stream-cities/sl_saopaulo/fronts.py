"""São Paulo's street fronts in Streamer Life: the entrance still at the top of every São Paulo place's screen, built
in Blender with the camera and frame maths of scripts/blender/vice_entrances.py (the same helpers as Miami's fronts).

  /tmp/bpyenv/bin/python scripts/stream-cities/sl_saopaulo/fronts.py -- [front ...] [--preview]   # default: all

Each front writes assets/arrivals/sl_saopaulo/<place>.jpg (1800 x 1200) in the frame src/classic/places/entrance-plan.ts
expects (1200 x 800 art units, the pavement from y 446, the kerb at 600, the traffic lane at 706, the door at x 820),
and outputs/streamer-fronts-sl_saopaulo/signs.json with the box round each front's built-in name. Then
  node scripts/stream-cities/sl_saopaulo/emit.mjs
writes them into src/classic/cities/sl_saopaulo-art.ts.

Real São Paulo buildings, one per place on the map, each with its name built into the facade as the map pin says it.
"""
import json
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'blender'))
import bpy  # noqa: E402
import vice_entrances as E  # noqa: E402
import velour_lib as L  # noqa: E402
import waterfront_lib as V  # noqa: E402

ROOT = V.ROOT
OUT = os.path.join(ROOT, 'assets', 'arrivals', 'sl_saopaulo')
WORK = os.path.join(ROOT, 'outputs', 'streamer-fronts-sl_saopaulo')
os.makedirs(OUT, exist_ok=True)
os.makedirs(WORK, exist_ok=True)
K, THETA, DOOR_X, ax, az, ad = E.K, E.THETA, E.DOOR_X, E.ax, E.art_z, E.art_depth
KERB_Y, LANE_Y = E.KERB_Y, E.LANE_Y
INTER = os.path.join(ROOT, 'scripts', 'blender', 'fonts', 'InterDisplay-Bold.otf')
SIGNS = []   # boxes round this front's built-in names, in art units


def zr(row, y):
    """The height at depth y that lands on art row `row`."""
    return ((446 - row) * K - y * math.sin(THETA)) / math.cos(THETA)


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


def name(text, x_art, y_art, size, mat, y=-0.32, font=INTER, spacing=1.05, extrude=0.06, glow_light=None):
    """Built-in lettering centred on art point (x_art, y_art), with its box recorded for the app's camera."""
    # Placed so it lands on art row y_art at its own depth (the camera looks 30 degrees down).
    cx = ax(x_art)
    cz = ((446 - y_art) * K - y * math.sin(THETA)) / math.cos(THETA)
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
    if glow_light:
        L.area('Name light', (cx, y - 3, cz - 2.5), (cx, 0, cz), hx(glow_light), 300, size=(w, 0.4))
    return ob


def windows(x0, x1, z0, z1, cols, rows, look, rng, glass='#3b5a74', frame='#ffffff', lit=0.5, warm=True, inset=0.06):
    """A grid of windows on the facade; at night some lit."""
    w, h = (x1 - x0) / cols, (z1 - z0) / rows
    pal = [(1.0, 0.72, 0.42), (1.0, 0.82, 0.58), (0.7, 0.85, 1.0)] if warm else [(0.6, 0.85, 1.0), (0.8, 0.9, 1.0)]
    fm = m('Win frame ' + frame, frame, rough=0.5)
    for i in range(cols):
        for j in range(rows):
            cx, cz = x0 + w * (i + .5), z0 + h * (j + .5)
            box('Win frame', cx, -0.04, cz, w * .82, 0.08, h * .78, fm)
            if look == 'night' and rng.random() < lit:
                mt = glow(f'Lit {i}{j}', rng.choice(pal), rng.uniform(1.4, 3.2))
            elif look == 'night':
                mt = m('Dark pane', (0.02, 0.025, 0.04), rough=0.1, coat=1.0)
            else:
                mt = m('Pane ' + glass, glass, rough=0.05, coat=1.0)
            box('Win pane', cx, -0.08 - inset, cz, w * .72, 0.04, h * .68, mt)


def glass_door(x, look, w=2.2, h=2.8, light='#fff1d6', frame='#202226'):
    box('Door frame', x, -0.1, h / 2 + 0.06, w + 0.3, 0.1, h + 0.2, m('Door frame ' + frame, frame, rough=0.35, metal=0.6))
    box('Door glass', x, -0.15, h / 2, w, 0.04, h, glow('Door light', light, 2.6 if look == 'night' else 0.9))
    box('Door split', x, -0.18, h / 2, 0.05, 0.03, h, m('Door frame ' + frame, frame, rough=0.35, metal=0.6))
    if look == 'night':
        L.point('Door spill', (x, -0.9, 1.4), hx(light), 140, radius=0.6)


def sky(look):
    s = E.setup('day' if look in ('day', 'golden') else 'night')
    if look == 'golden':
        # Late sun: the day rig turned warm and low, a peach fill from the street.
        for ob in bpy.data.objects:
            if ob.type == 'LIGHT' and ob.data.type == 'SUN':
                ob.data.color = (1.0, 0.72, 0.48)
                ob.rotation_euler = (math.radians(68), 0, math.radians(-35))
        L.area('Golden fill', (0, -14, 5), (0, 0, 4), (1.0, 0.75, 0.55), 1800, size=(30, 6))
    # Streamer Life's own skies (cards in front of vice_entrances' ones): a clear blue, a peach-gold evening, a deep
    # blue night with a teal city glow; never Vice's purple.
    cards = {'day': ['#F4F8FF', '#D7ECFB', '#9DD0F2', '#4FA6E0'], 'golden': ['#FFE9B8', '#FFC98A', '#F59A6E', '#7A86C8', '#3F5EA8'],
             'night': ['#3FA8B8', '#1E5E86', '#123A68', '#0B2148', '#071430']}[look if look in ('day', 'golden') else 'night']
    card = E.sky_card(cards)
    card.location.y -= 0.5
    if look == 'night':
        # A soft teal-blue fill from the street so the facades read at night.
        L.area('Night fill', (0, -14, 6), (0, 0, 4), (0.55, 0.75, 1.0), 5200, size=(30, 6))
    return s


def street(look, rng, pave='#dcd6cc', lamps=(-10.8, 10.8), trees=(), palms=(), road=True, joints=1.5, kerb='#cfcac2',
           water=False, sand=None, bike=False, bus=False, pavement=True):
    """The pavement and road in front of every place: concrete pavers, slim LED poles, shade trees."""
    night = look == 'night'
    if sand:
        L.plane('Sand', (0, (KERB_Y + 2) / 2 - 1, 0), (40, 4 - KERB_Y), V.textured('Sand', hx(sand), var=0.12, scale=18, rough=0.95, bump=0.1))
    elif pavement:
        L.plane('Pavement', (0, (KERB_Y + 2) / 2, 0), (40, 2 - KERB_Y), V.textured('Pavement', hx(pave), var=0.06, scale=8, rough=0.75))
        jm = m('Joint', '#a9a297', rough=0.8)
        for x in [i * joints for i in range(int(-13 / joints), int(13 / joints) + 1)]:
            box('Joint', x, KERB_Y / 2, 0.002, 0.02, -KERB_Y, 0.003, jm)
        for yy in [KERB_Y + i * joints for i in range(1, int(-KERB_Y / joints) + 1)]:
            box('Joint', 0, yy, 0.002, 40, 0.02, 0.003, jm)
    if water:
        L.plane('Water', (0, KERB_Y - 10, -0.25), (60, 20), V.water('Bay', color=(0.02, 0.32, 0.36) if not night else (0.004, 0.02, 0.04), rough=0.05, chop=0.18))
        box('Seawall', 0, KERB_Y - 0.12, -0.05, 40, 0.3, 0.4, m('Seawall', '#ece6da', rough=0.7))
    elif road:
        box('Kerb', 0, KERB_Y - 0.1, 0.07, 40, 0.24, 0.14, m('Kerb', kerb, rough=0.7))
        L.plane('Road', (0, KERB_Y - 10, -0.02), (40, 20), V.textured('Asphalt', hx('#45474e' if not night else '#1d2128'), var=0.12, scale=22, rough=0.85 if not night else 0.45))
        line = m('Line', '#ffffff', rough=0.6)
        box('Edge line', 0, KERB_Y - 0.55, -0.01, 40, 0.12, 0.01, line)
        for x in range(-12, 13, 5):
            box('Dash', x, ad(770), -0.01, 2.6, 0.14, 0.01, m('Dash', '#f2d04a', rough=0.6))
        if night:
            for k in range(6):
                box('Head trail', rng.uniform(-12, 12), ad(790), 0.55, rng.uniform(2, 5), 0.05, 0.06, glow('Head', (0.9, 0.95, 1.0), 12))
                box('Tail trail', rng.uniform(-12, 12), ad(796), 0.5, rng.uniform(2, 5), 0.05, 0.05, glow('Tail', (1, 0.08, 0.05), 11))
    pole = m('Pole', '#5d646c', rough=0.35, metal=0.8)
    for x in lamps:
        L.cylinder('LED pole', (x, KERB_Y + 0.5, 2.6), 0.06, 5.2, pole, verts=12)
        box('LED arm', x + 0.5, KERB_Y + 0.5, 5.15, 1.1, 0.12, 0.08, pole)
        box('LED head', x + 0.95, KERB_Y + 0.5, 5.08, 0.6, 0.22, 0.06, glow('LED', (0.85, 0.95, 1.0), 9 if night else 0.3))
        if night:
            L.spot('LED light', (x + 0.95, KERB_Y + 0.5, 5.0), (x + 0.95, KERB_Y + 0.2, 0), (0.85, 0.95, 1.0), 900, size_deg=70, volume=False)
    leaf = m('Leaf', (0.06, 0.2, 0.05) if not night else (0.02, 0.06, 0.03), rough=0.8)
    bark = m('Bark', '#6b5544', rough=0.9)
    for x in trees:
        L.cylinder('Trunk', (x, -1.8, 1.4), 0.14, 2.8, bark, verts=10)
        for k in range(5):
            L.sphere('Canopy', (x + rng.uniform(-1, 1), -1.8 + rng.uniform(-0.5, 0.5), 3.4 + rng.uniform(-0.3, 0.8)), rng.uniform(0.9, 1.4), leaf, ico=True, subdiv=2)
        box('Tree grate', x, -1.8, 0.01, 1.2, 1.2, 0.02, m('Grate', '#3b3b3b', rough=0.5, metal=0.6))
    trunk = V.textured('Palm trunk', (0.42, 0.36, 0.28), var=0.3, scale=14, stretch=(1, 1, 6), rough=0.9, bump=0.4)
    frond = m('Frond', (0.07, 0.22, 0.07) if not night else (0.02, 0.06, 0.03), rough=0.6)
    for x in palms:
        V.palm('Palm', (x, -1.2, 0), rng.uniform(8, 10), rng, None, trunk, frond, lean=(rng.uniform(-0.06, 0.06), 0), size=0.9)
    if bike:
        # A bike-share dock: a green rail and three bikes.
        box('Dock rail', bike, -3.4, 0.4, 3.6, 0.15, 0.1, m('Dock', '#2f9e5a', rough=0.4))
        for k in range(3):
            bx = bike - 1.2 + k * 1.2
            for dx in (-0.35, 0.35):
                L.cylinder('Bike wheel', (bx, -3.4 + dx, 0.32), 0.3, 0.04, m('Tyre', (0.02, 0.02, 0.02), rough=0.8), rot=(0, math.radians(90), 0), verts=20)
            box('Bike frame', bx, -3.4, 0.6, 0.06, 0.7, 0.06, m('Bike', '#2f9e5a', rough=0.4))
    if bus:
        # A bus shelter: a glass box with a lit ad panel.
        box('Shelter roof', bus, -3.6, 2.5, 3.2, 1.4, 0.1, m('Shelter', '#e8e8e8', rough=0.4))
        box('Shelter back', bus, -3.0, 1.25, 3.0, 0.04, 2.4, m('Shelter glass', '#bfd8e0', rough=0.05, transmission=0.6))
        box('Shelter ad', bus + 1.45, -3.6, 1.25, 0.06, 1.2, 1.9, glow('Ad', '#ffd6e8' if night else '#f7f1e6', 2.0))


# ---------------------------------------------------------------------------------------------------------------
# The fronts. Each returns its look: 'day', 'golden' or 'night'.
# ---------------------------------------------------------------------------------------------------------------
SP_YELLOW, MASP_RED, SP_GREEN, PURPLE, KICK = '#ffcc29', '#d2232a', '#1f9a57', '#9146ff', '#53fc18'


def paulista(rng):
    """Avenida Paulista: the FIESP building's trapezoid of dark glass over a broad pavement, the red bike lane."""
    look = 'day'; sky(look)
    glassm = m('FIESP glass', '#5f7f94', rough=0.05, coat=1.0)
    V.mesh_from('FIESP', [(-12, 0, 0), (2, 0, 0), (-1, 0, 11.5), (-9, 0, 11.5), (-12, 9, 0), (2, 9, 0), (-1, 9, 11.5), (-9, 9, 11.5)],
                [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], glassm)
    band = m('FIESP band', '#202830', rough=0.4)
    for k in range(14):
        z = 0.8 * k + 1.4
        t = z / 11.5
        a, b = -12 + 3 * t, 2 - 3 * t
        box('FIESP floor', (a + b) / 2, -0.06, z, b - a, 0.06, 0.08, band)
    box('FIESP base', -5, -0.3, 0.7, 14, 0.6, 1.4, m('FIESP base', '#22282e', rough=0.4))
    box('Neighbour', 8.5, 4, 6.0, 9, 8, 12, plain('Neighbour stone', '#e6e1d8', rough=0.6))
    windows(4.4, 12.6, 4.2, 11.6, 5, 5, look, rng, glass='#6f8a9c', frame='#f4f2ec')
    box('Name slab', -5.0, -0.7, zr(372, -0.7), 9.5, 0.14, 1.0, m('Granite', '#1d2228', rough=0.3))
    name('AVENIDA PAULISTA', 350, 372, 0.6, m('White letters', '#ffffff', rough=0.4), y=-0.82, spacing=1.2)
    glass_door(DOOR_X, look, w=3.0, h=3.0, frame='#22282e')
    box('Bike lane', 0, ad(650), -0.005, 40, 1.4, 0.01, m('Bike red', '#b8352b', rough=0.8))
    street(look, rng, pave='#d8d4cc', lamps=(-12.0, 11.6), trees=(-11.4, 10.8))
    return look


def masp(rng):
    """MASP: the glass box held up by two red frames over the open plaza."""
    look = 'day'; sky(look)
    red = m('MASP red', MASP_RED, rough=0.45)
    for x in (-11.0, 11.0):
        box('Pillar', x, 2, 4.2, 1.2, 1.2, 8.4, red)
    box('Beam', 0, 2, 8.6, 23.4, 1.2, 1.2, red)
    box('Glass box', 0, 4.4, 5.8, 21, 7, 4.0, m('MASP glass', '#2e3c48', rough=0.04, coat=1.0))
    for k in range(12):
        box('Mullion', -10 + k * 1.82, 0.88, 5.8, 0.08, 0.06, 4.0, m('Mullion', '#141a20', rough=0.4, metal=0.6))
    box('Soffit', 0, 4.4, 3.7, 21.2, 7.2, 0.2, plain('Soffit', '#dcd6cc', rough=0.6))
    box('Plaza', 0, 4, 0.02, 30, 12, 0.04, plain('Plaza', '#d0cbc2', rough=0.7))
    name('MASP', 250, 300, 1.2, m('MASP white', '#ffffff', rough=0.4), y=0.82, spacing=1.2)
    box('Name back', -7.0, 0.9, zr(300, 0.9), 4.0, 0.08, 1.6, m('Name back', '#141a20', rough=0.4))
    for k, x in enumerate((-4, 0, 4)):
        L.cylinder('Fair umbrella', (x, 6, 2.0), 1.2, 0.2, m(f'Umb{k}', ['#e8402a', '#f4f0e6', '#1d4f91'][k], rough=0.7), verts=10)
        L.cylinder('Fair pole', (x, 6, 1.0), 0.03, 2.0, m('Pole', '#cccccc', metal=0.5), verts=8)
    street(look, rng, pave='#d8d4cc', lamps=(-12.6,), trees=(-13.0, 12.8))
    return look


def batman(rng):
    """Beco do Batman: the mouth of the painted alley between two muralled houses, a staircase of colour."""
    look = 'day'; sky(look)
    pal = ['#ff5a5f', '#ffd23f', '#3bceac', '#0ead69', '#540d6e', '#ee4266', '#1e90ff', '#ff9f1c']
    for side, x0, x1, h in ((-1, -12.5, -1.5, 7.2), (1, 3.0, 12.5, 6.4)):
        w = x1 - x0
        box('House', (x0 + x1) / 2, 4, h / 2, w, 8, h, plain('Render', '#e8dccb', rough=0.85))
        for k in range(18):
            c = rng.choice(pal)
            r = rng.uniform(0.6, 1.8)
            L.cylinder('Mural blob', (rng.uniform(x0 + 0.6, x1 - 0.6), -0.03 - k * 0.002, rng.uniform(0.6, h - 0.6)), r, 0.02, m('Paint ' + c, c, rough=0.7), rot=(math.radians(90), 0, 0), verts=24)
        for k in range(6):
            c = rng.choice(pal)
            box('Paint stroke', rng.uniform(x0 + 1, x1 - 1), -0.08, rng.uniform(1, h - 1), rng.uniform(2, 4), 0.02, 0.25, m('Paint ' + c, c, rough=0.7))
    for s in range(7):
        box('Alley step', 0.7, 2 + s * 0.8, 0.12 * (s + 1), 4.0, 0.8, 0.24 * (s + 1), m('Step ' + pal[s], pal[s], rough=0.7))
    L.sphere('Alley tree', (0.7, 9, 7.5), 3.2, m('Leaf', '#4f8f3d', rough=0.8), ico=True, subdiv=2)
    box('Name board', -7.0, -0.25, zr(320, -0.25), 6.0, 0.1, 1.0, m('Board', '#1a1a1e', rough=0.4))
    name('BECO DO BATMAN', 260, 320, 0.62, m('Yellow letters', SP_YELLOW, rough=0.4), y=-0.36, spacing=1.15)
    street(look, rng, pave='#a8a196', lamps=(-12.4,), trees=(11.4,), joints=0.6)
    return look


def ibirapuera(rng):
    """Parque Ibirapuera's gate: the white Marquise canopy on thin columns, the Oca's dome, lawn and ipês."""
    look = 'day'; sky(look)
    white = plain('Niemeyer white', '#f6f4ee', rough=0.5)
    L.plane('Lawn', (0, 6, 0.01), (40, 14), V.textured('Lawn', hx('#6fa84c'), var=0.2, scale=30, rough=0.9))
    box('Marquise', 2, 5, 4.2, 20, 7, 0.4, white)
    for k in range(6):
        for dy in (2.2, 7.8):
            L.cylinder('Column', (-6 + k * 3.4, dy, 2.0), 0.12, 4.0, white, verts=16)
    L.sphere('Oca', (-8.5, 9, -2.0), 6.5, white, ico=False)
    for k in range(4):
        a = math.radians(-40 + k * 25)
        L.cylinder('Oca window', (-8.5 + 6.3 * math.sin(a), 9 - 6.3 * math.cos(a), 1.6), 0.45, 0.1, m('Oca window', '#2a3038'), rot=(math.radians(90), 0, a), verts=20)
    for x, c in ((-12, '#f2c230'), (11.5, '#e889b8'), (6.5, None)):
        L.cylinder('Trunk', (x, 2.5, 2.0), 0.2, 4.0, m('Bark', '#6b5544'), verts=10)
        L.sphere('Crown', (x, 2.5, 5.6), 2.4, m('Crown ' + (c or 'g'), c or '#4f8f3d', rough=0.8), ico=True, subdiv=2)
    box('Name wall', -1.0, -0.3, 0.8, 10.0, 0.5, 1.6, plain('Name wall', '#ece8de', rough=0.6))
    name('PARQUE IBIRAPUERA', 550, 420, 0.62, m('Green letters', '#2f5a2a', rough=0.4), y=-0.58, spacing=1.15)
    street(look, rng, pave='#d8d0c0', lamps=(-12.0, 12.0))
    return look


def mercadao(rng):
    """The Mercado Municipal: the 1930s hall's honey-coloured front, its arched stained-glass windows and domes."""
    look = 'day'; sky(look)
    stone = plain('Mercado stone', '#e2c99a', rough=0.75)
    box('Hall', 0, 5, 5.3, 26, 10, 10.6, stone)
    for x in (-11, 11):
        box('Tower', x, 1, 6.2, 3.0, 3.0, 12.4, stone)
        L.sphere('Dome', (x, 1, 12.8), 1.4, m('Dome', '#b85a3a', rough=0.6))
    for k, x in enumerate((-7.2, -3.6, 0, 3.6, 7.2)):
        box('Arch window', x, -0.06, 4.8, 2.4, 0.1, 4.4, m('Vitral', '#3a5a7a', rough=0.1, coat=1.0))
        L.cylinder('Arch top', (x, -0.06, 7.0), 1.2, 0.1, m('Vitral', '#3a5a7a'), rot=(math.radians(90), 0, 0), verts=24)
        for j in range(4):
            c = ['#d8a03a', '#c8402a', '#5aa048', '#e8c860'][(k + j) % 4]
            box('Glass pane', x - 0.6 + (j % 2) * 1.2, -0.13, 3.6 + (j // 2) * 1.6, 1.0, 0.03, 1.4, glow('Pane ' + c, c, 0.5))
    box('Cornice', 0, -0.2, 10.0, 26, 0.4, 0.4, plain('Cornice', '#d4b884', rough=0.6))
    box('Name band', 0, -0.25, zr(72, -0.25), 12.5, 0.12, 1.0, m('Mercado band', '#4a2c18', rough=0.45))
    name('MERCADO MUNICIPAL', 600, 72, 0.62, m('Gilt letters', '#f0d49a', rough=0.35, metal=0.4), y=-0.36, spacing=1.15)
    glass_door(DOOR_X, look, w=2.6, h=3.0, light='#fff1d6', frame='#5a3a20')
    for x in (-5.0, -1.4):
        box('Fruit crate', x, -1.8, 0.3, 1.2, 0.8, 0.6, m('Crate', '#b58a5a', rough=0.8))
        for k in range(6):
            L.sphere('Fruit', (x - 0.4 + (k % 3) * 0.4, -1.8 + (k // 3) * 0.3 - 0.15, 0.7), 0.16, m('Fruit' + str(k % 3), ['#f2a01a', '#d82a2a', '#7ab030'][k % 3]))
    street(look, rng, pave='#c9c0b0', lamps=(-12.6, 12.6))
    return look


def liberdade(rng):
    """Liberdade: the red torii over Rua Galvão Bueno, the lantern posts and shopfronts in Japanese and Portuguese."""
    look = 'day'; sky(look)
    for k, (x, c, label) in enumerate(((-9, '#f4efe2', 'RAMEN'), (9, '#c8402a', 'KARAOKÊ'))):
        box('Shop', x, 4, 4.5, 7, 8, 9, plain('Shop ' + c, c, rough=0.6))
        windows(x - 3, x + 3, 4.6, 8.6, 3, 2, look, rng, glass='#6f8a9c', frame='#ffffff')
        box('Shop sign', x, -0.1, 3.4, 5.6, 0.1, 0.9, glow('Sign ' + label, '#1a1a1e' if k == 0 else '#ff4f8a', 0.6))
        L.text('Shop label', label, (x, -0.2, 3.4), 0.5, m('Label ' + label, '#ffffff' if k else '#f2cf6a', rough=0.4), extrude=0.04, spacing=1.1)
        box('Shopfront', x, -0.08, 1.4, 5.6, 0.06, 2.6, glow('Shop light', '#fff0d6', 0.6))
    red = m('Torii red', '#c8102e', rough=0.45)
    for x in (-3.0, 3.0):
        L.cylinder('Torii post', (x, 3.0, 3.6), 0.32, 7.2, red, verts=24)
    box('Kasagi', 0, 3.0, 7.4, 9.6, 0.7, 0.5, m('Torii black', '#1a1a1e', rough=0.5))
    box('Lintel', 0, 3.0, 6.6, 8.4, 0.6, 0.45, red)
    box('Nuki', 0, 3.0, 5.6, 7.4, 0.5, 0.36, red)
    box('Torii plaque', 0, 2.55, zr(119, 2.55), 4.2, 0.1, 0.95, m('Plaque', '#1a1a1e', rough=0.5))
    name('LIBERDADE', 600, 119, 0.55, m('Gold letters', '#f2cf6a', rough=0.35, metal=0.4), y=2.45, spacing=1.15)
    for x in (-5.2, 5.2):
        L.cylinder('Lantern post', (x, -1.6, 2.2), 0.06, 4.4, red, verts=10)
        box('Lantern arm', x, -1.6, 4.4, 1.6, 0.08, 0.08, red)
        for dx in (-0.7, 0, 0.7):
            L.cylinder('Lantern', (x + dx, -1.6, 3.8), 0.2, 0.55, glow('Lantern', '#fff4e4', 1.2), verts=16)
    street(look, rng, pave='#c9c2b6', lamps=(), joints=0.5)
    return look


def marco25(rng):
    """Rua 25 de Março: shopfronts of everything with signs stacked up the facades, boxes on the pavement."""
    look = 'day'; sky(look)
    cols = ['#f4d03a', '#e8402a', '#2a6ad8', '#1f9a57']
    signs = ['ARMARINHOS', 'BIJUTERIAS', 'FANTASIAS', 'TECIDOS']
    for k in range(4):
        x = -9 + k * 6
        h = 8.5 + (k % 2) * 1.6
        box('Building', x, 4, h / 2, 5.95, 8, h, plain('Bldg' + str(k), ['#e8dcc4', '#d8c8b0', '#cfc6b8', '#e2d4bc'][k], rough=0.7))
        windows(x - 2.4, x + 2.4, 5.7, h - 0.5, 3, 2, look, rng, glass='#5a6a78', frame='#f4f0e6')
        box('Store sign', x, -0.1, 3.5, 5.6, 0.1, 1.0, m('Sign ' + cols[k], cols[k], rough=0.5))
        L.text('Store label', signs[k], (x, -0.2, 3.5), 0.45, m('Label ink ' + str(k), '#1a1a1e' if k == 0 else '#ffffff', rough=0.4), extrude=0.04, spacing=1.1)
        box('Store opening', x, -0.06, 1.4, 5.0, 0.06, 2.7, m('Store dark', '#3a3430', rough=0.8))
        for j in range(10):
            c = rng.choice(cols + ['#ff4f8a', '#f4f0e6'])
            box('Stock', x - 2.2 + j * 0.48, -0.12, rng.uniform(0.6, 2.4), 0.36, 0.06, 0.36, m('Stock ' + c, c, rough=0.5))
    name('RUA 25 DE MARÇO', 300, 250, 0.62, m('White letters', '#ffffff', rough=0.4), y=-0.5, spacing=1.15)
    box('Street plate', -6.0, -0.4, zr(250, -0.4), 6.6, 0.1, 0.9, m('Plate', '#1d4f91', rough=0.4))
    for k in range(3):
        box('Box stack', -10 + k * 1.0, -1.6, 0.3 + (k % 2) * 0.3, 0.8, 0.6, 0.6 + (k % 2) * 0.6, m('Cardboard', '#c49a6a', rough=0.8))
    street(look, rng, pave='#a8a096', lamps=(11.6,))
    return look


def allianz(rng):
    """Allianz Parque: the stadium's white rippled skin over the gates in Pompeia, green banners."""
    look = 'day'; sky(look)
    white = plain('Allianz white', '#f4f4f0', rough=0.45)
    box('Stand wall', 0, 6, 4.2, 30, 10, 8.4, plain('Allianz grey', '#c8ccd0', rough=0.6))
    for k in range(26):
        x = -13 + k * 1.04
        h = 9.4 + 0.6 * math.sin(k * 0.7)
        box('Rib', x, 0.6, h / 2, 0.6, 1.2, h, white)
    box('Roof edge', 0, 1.2, 10.0, 30, 2.4, 0.6, white)
    box('Name band', -1.0, -0.2, zr(210, -0.2), 13, 0.14, 1.2, m('Allianz blue', '#0038a8', rough=0.4))
    name('ALLIANZ PARQUE', 560, 210, 0.85, m('White letters', '#ffffff', rough=0.4), y=-0.32, spacing=1.15)
    for x in (-10, -6.5):
        box('Banner', x, -0.25, 4.0, 2.2, 0.06, 4.0, m('Banner green', '#0a5a2a', rough=0.7))
    box('Gate', DOOR_X, -0.1, 1.6, 4.6, 0.1, 3.2, m('Gate', '#22262c', rough=0.4, metal=0.6))
    for k in range(10):
        box('Gate bar', DOOR_X - 2.1 + k * 0.46, -0.2, 1.6, 0.05, 0.05, 3.1, m('Gate bar', '#5a5e64', rough=0.4, metal=0.8))
    E.stanchions(DOOR_X)
    street(look, rng, pave='#cfcac2', lamps=(-12.6, 12.6))
    return look


def pacaembu(rng):
    """Praça Charles Miller: the art deco front of the Pacaembu stadium at golden hour, the football museum banner."""
    look = 'golden'; sky(look)
    deco = plain('Deco stone', '#ecdfc2', rough=0.65)
    box('Stadium', 0, 6, 4.6, 30, 10, 9.2, deco)
    for k in range(9):
        box('Pier', -12 + k * 3, -0.4, 4.8, 0.9, 0.8, 9.6, deco)
    for k in range(8):
        box('Deco window', -10.5 + k * 3, -0.05, 4.0, 1.8, 0.06, 4.8, m('Deco glass', '#4a5a5a', rough=0.08, coat=1.0))
    box('Crown', 0, -0.4, 9.4, 28, 1.0, 0.6, deco)
    box('Name band', 0, -0.95, zr(70, -0.95), 15, 0.12, 1.1, m('Deco band', '#3a2c1c', rough=0.45))
    name('ESTÁDIO DO PACAEMBU', 600, 70, 0.66, m('Cream letters', '#f4e8cc', rough=0.4), y=-1.06, spacing=1.15)
    box('Museum banner', -9.0, -0.9, 3.4, 2.4, 0.06, 4.2, m('Museum green', '#1f7a3a', rough=0.7))
    L.cylinder('Banner ball', (-9.0, -0.95, 4.2), 0.7, 0.02, m('Ball', '#f4f4f0'), rot=(math.radians(90), 0, 0), verts=24)
    box('Banner stripe', -9.0, -0.95, 2.4, 2.4, 0.02, 0.3, m('Banner yellow', SP_YELLOW, rough=0.6))
    L.cylinder('Ball', (-2.0, -2.6, 0.11), 0.11, 0.22, m('Ball', '#f4f4f0'), verts=16)
    street(look, rng, pave='#d2c7b2', lamps=(-12.6, 12.6), trees=(-12.2,))
    return look


def interlagos(rng):
    """Interlagos: the circuit's main gate and grandstand, the start gantry's lights and kerbs in red and white."""
    look = 'day'; sky(look)
    box('Grandstand', 0, 7, 3.8, 30, 10, 7.6, plain('Stand', '#e8e8e6', rough=0.5))
    for r in range(5):
        box('Seats', 0, 2.4 + r * 1.0, 4.4 + r * 0.7, 30, 1.0, 0.5, m('Seat ' + str(r % 2), '#1d4f91' if r % 2 else SP_YELLOW, rough=0.6))
    box('Stand roof', 0, 6, 9.4, 30, 9, 0.4, plain('Roof', '#d8d8d4', rough=0.5))
    for k in range(6):
        box('Garage', -10 + k * 4, -0.05, 1.6, 3.4, 0.06, 3.0, m('Garage door', '#2a2a30' if k % 2 else '#3a3a42', rough=0.5))
    box('Name band', 0, -0.2, zr(250, -0.2), 18, 0.14, 1.1, m('Black band', '#1a1a1e', rough=0.4))
    name('AUTÓDROMO DE INTERLAGOS', 600, 250, 0.62, m('White letters', '#ffffff', rough=0.4), y=-0.32, spacing=1.15)
    for k in range(5):
        L.sphere('Start light', (-2 + k * 1.0, -0.4, zr(180, -0.4)), 0.22, glow('Start red', '#ff2020', 3.0))
    box('Gantry', 0, -0.3, zr(180, -0.3), 6.4, 0.3, 0.7, m('Gantry', '#2a2a2e', metal=0.5))
    for k in range(20):
        box('Kerb', -12 + k * 1.2, -1.0, 0.02, 1.2, 0.5, 0.04, m('Kerb ' + str(k % 2), '#d0202a' if k % 2 else '#f4f4f0'))
    street(look, rng, pave='#9a9c9e', lamps=(-12.6, 12.6))
    return look


def anhembi(rng):
    """The Sambódromo do Anhembi: the grandstands' white arches, a float's gold glow and feathers."""
    look = 'day'; sky(look)
    box('Grandstand', 0, 6, 4.4, 30, 10, 8.8, plain('Stand', '#d8d0c0', rough=0.6))
    for k in range(9):
        L.cylinder('Arch', (-12 + k * 3, -0.1, 6.4), 1.3, 0.3, plain('Arch', '#ece4d4', rough=0.6), rot=(math.radians(90), 0, 0), verts=24)
    box('Name band', 0, -0.25, zr(160, -0.25), 20, 0.14, 1.2, m('Night band', '#1a1430', rough=0.4))
    name('SAMBÓDROMO DO ANHEMBI', 600, 160, 0.7, glow('Gold letters', '#ffd860', 6), y=-0.37, spacing=1.15)
    gold = m('Float gold', '#e8b830', rough=0.25, metal=0.8)
    box('Float', -6, -1.2, 1.0, 7, 2.6, 2.0, gold)
    for k in range(9):
        a = k / 8 * math.pi
        L.cylinder('Feather', (-6 + 1.6 * math.cos(a), -1.2, 3.2 + 1.6 * math.sin(a)), 0.07, 3.4, glow('Feather' + str(k % 3), ['#ff4f8a', '#ffd860', '#4fd8ff'][k % 3], 4), rot=(0, a - math.pi / 2, 0), verts=8)
    street(look, rng, pave='#6a6468', lamps=(-12.6, 12.6))
    return look


def expo(rng):
    """Expo Center Norte during Brasil Game Show: the long hall with a giant banner, a queue round the block."""
    look = 'day'; sky(look)
    box('Hall', 0, 6, 4.4, 30, 10, 8.8, plain('Hall', '#e6e6e8', rough=0.5))
    box('Banner', -2, -0.12, 5.4, 16, 0.06, 4.6, glow('BGS banner', '#1a1a2e', 0.3))
    cols = ['#3a7aff', '#ff3a5a', PURPLE, KICK]
    for k in range(4):
        box('Banner stripe', -8.5 + k * 4.3, -0.16, 3.4, 4.0, 0.03, 0.4, glow('Stripe ' + cols[k], cols[k], 2.0))
    name('BRASIL GAME SHOW', 560, 200, 0.95, glow('White LED', (1, 1, 1), 3), y=-0.2, spacing=1.15)
    glass_door(DOOR_X, look, w=3.6, h=3.0, light='#e8e8ff', frame='#22262c')
    E.stanchions(DOOR_X)
    street(look, rng, pave='#cfcac2', lamps=(-12.6, 12.6))
    return look


def dedge(rng):
    """D-Edge: a black box whose facade is a grid of coloured light, a line at the door."""
    look = 'day'; sky(look)
    box('Club', 0, 5, 4.0, 22, 10, 8.0, m('Club black', '#0c0c10', rough=0.4))
    cols = ['#ff2f8a', '#2fd0ff', '#9146ff', '#ffcc29', '#2fff9a']
    for i in range(14):
        for j in range(5):
            c = cols[(i * 3 + j * 2) % 5]
            box('Light cell', -10 + i * 1.5, -0.08, 1.8 + j * 1.0, 1.3, 0.06, 0.8, glow('Cell ' + c, c, 3.0 if (i + j) % 3 else 0.4))
    name('D-EDGE', 600, 140, 1.2, glow('White', (1, 1, 1), 8), y=-0.3, spacing=1.3)
    box('Entry', DOOR_X, -0.5, 1.4, 2.6, 1.0, 2.8, m('Entry', '#08080a', rough=0.4))
    E.stanchions(DOOR_X)
    street(look, rng, pave='#4a4a4e', lamps=(-12.6,))
    return look


def italia(rng):
    """The Edifício Itália in Centro: the triangular tower's grid of windows rising out of frame, the lobby canopy."""
    look = 'golden'; sky(look)
    stone = plain('Italia stone', '#e8dcc8', rough=0.6)
    box('Tower', 0, 6, 6.0, 26, 10, 12, stone)
    windows(-12, 12, 3.6, 11.8, 14, 6, look, rng, glass='#5a6a7a', frame='#d8ccb8')
    box('Canopy', DOOR_X - 2.0, -1.0, 3.4, 9, 2.0, 0.3, m('Canopy', '#2a2a2e', rough=0.4))
    box('Name band', -7.0, -0.2, zr(310, -0.2), 8.2, 0.12, 1.0, m('Band', '#2a2a2e', rough=0.4))
    name('TERRAÇO ITÁLIA', 250, 310, 0.65, m('Gold letters', '#e8d0a0', rough=0.3, metal=0.6), y=-0.3, spacing=1.15)
    glass_door(DOOR_X, look, w=3.0, h=2.9, light='#ffe2b0', frame='#2a2a2e')
    street(look, rng, pave='#cfc6b4', lamps=(-12.6, 12.6), trees=(11.6,))
    return look


def studio(rng):
    """Your loft in Pinheiros: an old red-brick warehouse with tall steel windows and a purple glow inside."""
    look = 'day'; sky(look)
    brick = V.textured('Red brick', hx('#a5543c'), var=0.2, scale=28, stretch=(1, 1, 3), rough=0.85, bump=0.25)
    box('Warehouse', 0, 6, 4.6, 26, 10, 9.2, brick)
    steel = m('Black steel', '#18191c', rough=0.35, metal=0.7)
    for i in range(6):
        x = -11 + i * 3.2
        if abs(x - DOOR_X) < 2:
            continue
        box('Steel window', x, -0.04, 5.0, 2.4, 0.08, 3.4, steel)
        box('Steel pane', x, -0.1, 5.0, 2.2, 0.04, 3.2, glow('Loft glow', '#c9b6ff', 0.5))
        for j in range(1, 4):
            box('Muntin', x, -0.14, 3.4 + j * 0.8, 2.2, 0.03, 0.04, steel)
        box('Muntin', x, -0.14, 5.0, 0.04, 0.03, 3.2, steel)
    box('Name board', -3.0, -0.2, zr(92, -0.2), 9.0, 0.12, 1.0, m('Purple board', PURPLE, rough=0.4))
    name('PINHEIROS LOFT', 450, 92, 0.62, m('White letters', '#ffffff', rough=0.4), y=-0.32, spacing=1.15)
    glass_door(DOOR_X, look, w=2.2, h=2.8, frame='#18191c')
    street(look, rng, pave='#cfc8bc', lamps=(-12.0,), trees=(-7.0, 11.4))
    return look


def farialima(rng):
    """Faria Lima: a glass tower's lobby, a red sculpture on the plaza, bike-share at the kerb."""
    look = 'day'; sky(look)
    box('Tower', 0, 6, 6.0, 26, 10, 12, m('Tower glass', '#8aa8bc', rough=0.04, coat=1.0))
    for k in range(10):
        box('Floor band', 0, -0.06, 3.6 + k * 0.9, 26, 0.06, 0.08, m('Band', '#3a4a58', rough=0.4, metal=0.4))
    box('Lobby', 0, -0.05, 1.6, 26, 0.06, 3.2, glow('Lobby', '#eaf4f8', 0.4))
    box('Name band', -4.0, -0.2, zr(300, -0.2), 7.4, 0.12, 1.0, m('Navy band', '#1f3f6a', rough=0.4))
    name('FARIA LIMA', 400, 300, 0.75, m('White letters', '#ffffff', rough=0.4), y=-0.32, spacing=1.2)
    L.cylinder('Sculpture', (-9.0, -2.2, 1.6), 1.0, 0.5, m('Sculpture', '#d23a2a', rough=0.3, metal=0.4), rot=(math.radians(90), 0, math.radians(20)), verts=24)
    glass_door(DOOR_X, look, w=3.2, h=3.0, frame='#3a4a58')
    street(look, rng, pave='#d8d4cc', lamps=(-12.6, 12.6), bike=0.0)
    return look


def estadao(rng):
    """Estadão: the all-night corner bar under the Viaduto Nove de Julho's arches, its yellow sign and open counter."""
    look = 'day'; sky(look)
    conc = plain('Viaduct concrete', '#8a8a86', rough=0.8)
    box('Viaduct deck', 0, 4, 9.0, 30, 6, 1.2, conc)
    for x in (-10, 10):
        box('Viaduct pier', x, 4, 4.2, 1.6, 5, 8.4, conc)
    box('Bar', 1, 4, 3.0, 16, 7, 6.0, plain('Bar wall', '#f3ead6', rough=0.6))
    box('Counter glow', 1, -0.05, 1.5, 14, 0.06, 2.4, glow('Counter', '#fff0c8', 2.0))
    box('Yellow sign', 1, -0.2, zr(270, -0.2), 9, 0.14, 1.1, glow('Estadao yellow', SP_YELLOW, 1.4))
    name('ESTADÃO', 620, 270, 0.85, m('Red letters', '#c8102e', rough=0.4), y=-0.32, spacing=1.2)
    for k in range(6):
        L.cylinder('Stool', (-4 + k * 1.6, -1.0, 0.4), 0.22, 0.8, m('Stool red', '#c8102e', rough=0.4), verts=16)
    street(look, rng, pave='#6a6660', lamps=(-12.6, 12.6))
    return look


def gru(rng):
    """Guarulhos Airport's Terminal 3: the long glass front under its canopy, taxis at the kerb."""
    look = 'day'; sky(look)
    box('Terminal', 0, 6, 4.6, 30, 10, 9.2, m('Terminal glass', '#a8c4d4', rough=0.04, coat=1.0))
    for k in range(13):
        box('Mullion', -12 + k * 2, -0.06, 4.6, 0.12, 0.06, 9.2, m('Mullion', '#d8dce0', metal=0.6))
    box('Canopy', 0, -2.0, 6.0, 30, 4, 0.4, plain('Canopy', '#f4f4f2', rough=0.4))
    for x in (-9, -3, 3, 9):
        L.cylinder('Canopy column', (x, -3.6, 3.0), 0.16, 6.0, m('Column', '#d8dce0', metal=0.6), verts=16)
    box('Name band', 0, -0.15, zr(130, -0.15), 14, 0.12, 1.0, m('White band', '#ffffff', rough=0.4))
    name('GUARULHOS AIRPORT', 600, 130, 0.68, m('Blue letters', '#1d4f91', rough=0.4), y=-0.27, spacing=1.15)
    glass_door(DOOR_X, look, w=3.6, h=3.0, frame='#d8dce0')
    street(look, rng, pave='#d8d6d0', lamps=(-12.6,))
    return look


def home(rng):
    """Your flat in Jardins: a 1950s modernist block on pilotis, a cobogó screen, balconies with plants."""
    look = 'day'; sky(look)
    white = plain('Modernist white', '#f2ede2', rough=0.6)
    box('Block', 0, 6, 6.4, 22, 10, 9.6, white)
    for z in (3.6, 5.6, 7.6, 9.6):
        box('Balcony', -2, -0.6, z, 16, 1.2, 0.2, white)
        box('Planter', -6, -1.1, z + 0.3, 3, 0.3, 0.4, m('Planter green', '#4f8f3d', rough=0.8))
        windows(-10, 6, z + 0.3, z + 1.8, 8, 1, look, rng, glass='#6f8a9c', frame='#f2ede2')
    cob = m('Cobogo', '#d8d0c0', rough=0.7)
    for i in range(6):
        for j in range(16):
            L.cylinder('Cobogo hole', (8.0 + i * 0.5, -0.06, 1.8 + j * 0.5), 0.18, 0.06, m('Cobogo shade', '#6a645a'), rot=(math.radians(90), 0, 0), verts=12)
    box('Cobogo wall', 9.25, 0.1, 5.8, 3.4, 0.2, 9.0, cob)
    for x in (-8, -3, 2):
        L.cylinder('Piloti', (x, 1.2, 0.8), 0.25, 1.6, white, verts=16)
    box('Lobby', -3, 2.0, 0.8, 14, 0.06, 1.6, m('Lobby glass', '#a8c4d0', rough=0.05, coat=1.0))
    box('Pink wall', -11.1, 6, 6.4, 0.2, 10, 9.6, plain('Pink', '#d98a74', rough=0.7))
    glass_door(DOOR_X, look, w=2.2, h=2.6, frame='#2a2a2e')
    street(look, rng, pave='#d4cec4', lamps=(-12.0,), trees=(-10.0, 12.0))
    return look


FRONTS = {'sp-paulista': paulista, 'sp-masp': masp, 'sp-batman': batman, 'sp-ibirapuera': ibirapuera, 'sp-mercadao': mercadao,
          'sp-liberdade': liberdade, 'sp-25marco': marco25, 'sp-allianz': allianz, 'sp-pacaembu': pacaembu,
          'sp-interlagos': interlagos, 'sp-anhembi': anhembi, 'sp-expo': expo, 'sp-dedge': dedge, 'sp-italia': italia,
          'sp-studio': studio, 'sp-farialima': farialima, 'sp-estadao': estadao, 'sp-gru': gru, 'home': home}

SKY_TOP = {'day': '#4FA6E0', 'golden': '#3F5EA8', 'night': '#071430'}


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
    img = L.bloom(img, threshold=0.82, radius=12, strength=0.45)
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
    return {'sign': box_, 'sky': SKY_TOP[look], 'parts': SIGNS[:] if len(SIGNS) > 1 else None}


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
