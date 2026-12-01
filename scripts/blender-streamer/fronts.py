"""Streamer Life's street fronts: the entrance still at the top of every Miami place's screen, built in Blender.

  python scripts/blender-streamer/fronts.py -- [front ...] [--preview]     # default: every front

Each front writes assets/arrivals/vicecity/<front>.jpg (1800 x 1200) in the frame src/classic/places/entrance-plan.ts
expects (1200 x 800 art units, the pavement from y 446, the kerb at 600, the traffic lane at 706, the door at x 820),
and outputs/streamer-fronts/signs.json with the box round each front's built-in name, for entrance-plan.ts FRONTS.

These are Streamer Life's own buildings, one per place on its map: none of them reuses a Vice City front. They borrow
only the camera and the frame maths from scripts/blender/vice_entrances.py, so people and cars land on the pavement.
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
OUT = os.path.join(ROOT, 'assets', 'arrivals', 'vicecity')
WORK = os.path.join(ROOT, 'outputs', 'streamer-fronts')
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
    # Streamer Life's own skies (cards in front of vice_entrances' ones): a clear Florida blue, a peach-gold
    # evening, a deep blue night with a teal city glow; never Vice's purple.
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
    """The pavement and road in front of every Miami place: square concrete pavers, slim LED poles, shade trees."""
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

def club(rng):
    """Club Space: a black-brick downtown warehouse with a palm-and-string-light roof terrace, a white SPACE wordmark."""
    look = 'night'; sky(look)
    brick = V.textured('Black brick', hx('#2a2a2e'), var=0.25, scale=30, stretch=(1, 1, 3), rough=0.85, bump=0.3)
    box('Warehouse', 0, 5, 3.6, 25, 10, 7.2, brick)
    box('Parapet', 0, -0.1, 7.35, 25, 0.4, 0.3, m('Steel', '#111214', rough=0.4, metal=0.7))
    # The roof terrace: railings, string lights, palms and a DJ booth glowing.
    for x in [-12 + i * 0.5 for i in range(49)]:
        L.cylinder('Rail', (x, 0.2, 8.0), 0.015, 1.1, m('Steel', '#111214', rough=0.4, metal=0.7), verts=6)
    box('Rail top', 0, 0.2, 8.55, 25, 0.05, 0.05, m('Steel', '#111214', rough=0.4, metal=0.7))
    for k in range(60):
        x = -12 + k * 0.4
        L.sphere('String bulb', (x, 1.5, 9.4 - 0.4 * math.sin((k % 15) / 15 * math.pi)), 0.06, glow('Bulb', (1, 0.82, 0.55), 16))
    trunk = V.textured('Palm trunk', (0.3, 0.25, 0.2), var=0.3, scale=14, stretch=(1, 1, 6), rough=0.9)
    for x in (-9.5, -3.0, 10.5):
        V.palm('Roof palm', (x, 2.5, 7.5), rng.uniform(4.5, 5.5), rng, None, trunk, m('Frond', (0.02, 0.06, 0.03)), size=0.7)
    L.area('Terrace wash', (0, 1, 12), (0, 2, 7.5), (0.2, 0.9, 0.85), 1200, size=(20, 3))
    # Industrial windows bricked up, a steel roller door painted with stripes, the wordmark in lit white.
    for x in (-10.5, -7.0, -3.5):
        box('Steel window', x, -0.05, 4.4, 2.4, 0.1, 2.2, m('Steel window', '#16181c', rough=0.3, metal=0.6))
        for j in range(3):
            box('Mullion', x, -0.12, 3.6 + j * 0.8, 2.4, 0.04, 0.04, m('Steel', '#111214', rough=0.4, metal=0.7))
    name('SPACE', 470, 168, 1.9, glow('Space white', (1, 1, 1), 6), spacing=1.25)
    box('Entry box', DOOR_X, -0.6, 1.7, 3.6, 1.2, 3.4, m('Entry', '#0c0c0e', rough=0.4))
    glass_door(DOOR_X, look, w=1.8, h=2.6, light='#3fe0d0', frame='#0c0c0e')
    box('Teal strip', DOOR_X, -1.22, 3.3, 3.6, 0.04, 0.08, glow('Teal', '#2fe0d0', 18))
    E.stanchions(DOOR_X)
    box('Bouncer podium', DOOR_X - 2.6, -1.4, 0.55, 0.6, 0.5, 1.1, m('Podium', '#1a1a1e', rough=0.3))
    street(look, rng, pave='#9a968f', lamps=(-11.5, 2.0), bus=-7.5)
    return look


def events(rng):
    """The Adrienne Arsht Center: white fins and a curved glass hall, sunset on the bay."""
    look = 'golden'; sky(look)
    white = plain('Arsht white', '#f4f1ea', rough=0.5)
    glassm = m('Arsht glass', '#5a7fa0', rough=0.03, coat=1.0)
    box('Hall', 0, 6, 4.5, 26, 10, 9.0, white)
    for x in [-11 + i * 1.0 for i in range(23)]:
        box('Fin', x, -0.4, 2.9, 0.12, 0.9, 5.4, white)
    box('Glass wall', 0, 0.2, 4.0, 24, 0.06, 7.0, glassm)
    L.area('Lobby glow', (0, 1.2, 4), (0, -2, 3), (1.0, 0.78, 0.5), 900, size=(20, 5))
    box('Canopy', 1.0, -2.0, 3.4, 20, 3.6, 0.22, white)
    for x in (-8, -3, 2, 7):
        L.cylinder('Canopy column', (x, -3.6, 1.7), 0.12, 3.4, white, verts=16)
    box('Name band', -1.6, -0.6, zr(150, -0.6), 15, 0.2, 1.5, m('Name band', '#22262c', rough=0.5))
    name('ARSHT CENTER', 390, 150, 1.0, glow('Gold letters', '#ffd58a', 2.2), y=-0.75, spacing=1.15)
    glass_door(DOOR_X, look, w=3.0, h=2.9, light='#ffe2b0', frame='#d9d4c8')
    for x in (-10.5, 11.0):
        box('Banner pole', x, -4.8, 2.6, 0.08, 0.08, 5.2, m('Pole', '#888888', rough=0.3, metal=1))
        box('Banner', x + 0.5, -4.8, 3.6, 0.9, 0.04, 2.4, m('Banner', '#c8102e' if x < 0 else '#1f4fa8', rough=0.7))
    street(look, rng, pave='#e3ddd2', lamps=(-12.0,), palms=(-11.0, 11.8))
    return look


def court(rng):
    """The Gerstein Justice Building: raw concrete with deep vertical fins, flat midday light."""
    look = 'day'; sky(look)
    conc = V.textured('Concrete', hx('#c9c4bb'), var=0.12, scale=10, rough=0.9, bump=0.15)
    box('Block', 0, 6, 5.5, 26, 10, 11, conc)
    for x in [-12 + i * 1.6 for i in range(16)]:
        box('Fin', x, -0.6, 6.0, 0.5, 1.2, 10, conc)
    for x in [-11.2 + i * 1.6 for i in range(15)]:
        box('Slot', x, -0.02, 6.0, 1.0, 0.05, 9.0, m('Slot glass', '#4c5a66', rough=0.05, coat=1.0))
    box('Base', 0, -0.6, 1.6, 26, 1.4, 3.2, conc)
    box('Name slab', -1.2, -1.36, zr(268, -1.36) + 0.05, 13.5, 0.12, 1.0, m('Granite', '#2b2d30', rough=0.3))
    name('JUSTICE BUILDING', 420, 268, 0.62, m('Steel letters', '#d8d8d8', rough=0.2, metal=1.0), y=-1.48, spacing=1.2)
    for k in range(4):
        box('Step', DOOR_X, -1.5 - k * 0.4, 0.05 + 0.0, 6 + k * 0.6, 0.4, 0.1, conc)
    glass_door(DOOR_X, look, w=2.6, h=2.8, frame='#3a3a3a')
    for x in (-9, -6):
        box('Bollard', x, -4.4, 0.45, 0.4, 0.4, 0.9, conc)
    L.cylinder('Flag pole', (-11, -3.8, 4.5), 0.06, 9, m('Pole', '#bbbbbb', rough=0.2, metal=1), verts=12)
    box('Flag', -10.3, -3.8, 8.3, 1.4, 0.03, 0.9, m('Flag', '#cc3344', rough=0.8))
    street(look, rng, pave='#d6d0c6', lamps=(11.4,), trees=(-10.0, 9.6))
    return look


def police(rng):
    """Miami PD headquarters: a tan block with a blue glass stair tower and a badge wall."""
    look = 'day'; sky(look)
    tan = plain('Police tan', '#d9c7a4')
    blue = m('Police glass', '#2f5f9e', rough=0.04, coat=1.0)
    box('HQ', 0, 6, 5.0, 26, 10, 10, tan)
    windows(-12, -1.5, 4.2, 9.4, 6, 3, look, rng, glass='#3c628e', frame='#efe6d2')
    box('Stair tower', 9.6, -0.3, 5.2, 4.6, 1.2, 10.4, blue)
    for z in range(1, 10, 2):
        box('Tower band', 9.6, -0.95, z, 4.6, 0.05, 0.12, m('Tower band', '#d8e4f0', rough=0.3))
    box('Badge wall', -2.6, -0.4, 2.0, 9.2, 0.6, 3.6, m('Badge wall', '#1f2f4f', rough=0.5))
    name('MIAMI POLICE', 470, 326, 0.72, m('White letters', '#ffffff', rough=0.4), y=-0.78, spacing=1.15)
    L.cylinder('Badge', (-6.6, -0.75, 2.9), 0.55, 0.06, m('Badge gold', '#d9a93a', rough=0.25, metal=1), rot=(math.radians(90), 0, 0), verts=7)
    glass_door(DOOR_X, look, w=2.4, h=2.8, frame='#1f2f4f')
    box('Door canopy', DOOR_X, -1.0, 3.1, 4.0, 2.0, 0.16, m('Canopy', '#efe6d2', rough=0.4))
    for k in range(3):
        L.lathe('Cone', [(0, 0), (0.18, 0), (0.18, 0.03), (0.05, 0.6), (0, 0.6)], (-10.4 + k * 0.7, -4.8, 0), m('Cone', '#f26b2a', rough=0.5))
    street(look, rng, pave='#dad5cc', lamps=(-12.0,), trees=(1.4,))
    return look


def yacht(rng):
    """Island Gardens: the superyacht marina on Watson Island, a dark-hulled yacht alongside a teak quay at sunset."""
    look = 'golden'; sky(look)
    L.plane('Marina', (0, 40, -1.0), (200, 80), V.water('Marina', color=(0.03, 0.2, 0.26), rough=0.04, chop=0.15))
    hull = m('Hull graphite', '#2c3036', rough=0.15, coat=1.0)
    white = m('Super white', '#f2f0ea', rough=0.2, coat=1.0)
    tint = m('Yacht tint', '#14181e', rough=0.02, coat=1.0)
    box('Hull', -1, 4.0, 1.5, 32, 6, 4.8, hull, bevel=0.5)
    V.mesh_from('Bow', [(15, 1, -1), (21, 4, 4), (15, 7, -1), (15, 1, 3.9), (15, 7, 3.9)], [(0, 1, 3), (2, 4, 1), (0, 3, 4, 2)], hull)
    box('Deck A', -3, 4.5, 5.0, 24, 5, 1.8, white, bevel=0.25)
    box('Deck B', -5, 5.0, 6.8, 16, 4, 1.8, white, bevel=0.25)
    box('Deck C', -6, 5.4, 8.4, 9, 3, 1.4, hull, bevel=0.25)
    for z, w, y in ((5.0, 22, 1.95), (6.8, 14, 2.95), (8.4, 8, 3.85)):
        box('Glass band', -3 - (w < 20) * 2, y, z, w, 0.06, 0.9, tint)
    L.area('Deck glow', (-3, 1.4, 5.6), (-3, 3, 5), (1.0, 0.75, 0.5), 300, size=(20, 0.5))
    name('ISLAND GARDENS', 360, 300, 0.7, glow('Brushed', '#f2dca8', 1.6), y=0.92, spacing=1.2)
    box('Gangway door', DOOR_X, 0.95, 1.3, 2.0, 0.1, 2.6, m('Door dark', '#0a0c10', rough=0.3))
    box('Gangway', DOOR_X, -0.1, 0.12, 1.6, 2.2, 0.08, m('Gangway', '#c8c8cc', rough=0.3, metal=1.0))
    wood = V.textured('Quay teak', (0.48, 0.34, 0.22), var=0.25, scale=4, stretch=(3, 0.2, 1), rough=0.8)
    L.plane('Quay', (0, (KERB_Y + 0.5) / 2, 0.003), (40, 0.5 - KERB_Y), wood)
    for x in (-10, -3, 6, 11):
        L.cylinder('Bollard', (x, -0.3, 0.3), 0.18, 0.6, m('Bollard', '#2b2b2b', rough=0.4, metal=0.6), verts=16)
    for x in (-7, 2, 9):
        box('Planter', x, -3.6, 0.4, 1.6, 0.8, 0.8, m('Planter', '#eae4d8', rough=0.6))
        L.sphere('Shrub', (x, -3.6, 1.1), 0.6, m('Shrub', (0.05, 0.16, 0.06), rough=0.8))
    street(look, rng, lamps=(11.6,), pavement=False)
    return look


def home(rng):
    """Midtown Lofts: your rented block, red brick and black steel with big factory windows, a bright morning."""
    look = 'day'; sky(look)
    brick = V.textured('Red brick', hx('#a5523c'), var=0.2, scale=28, stretch=(1, 1, 3), rough=0.85, bump=0.25)
    box('Lofts', 0, 6, 5.5, 26, 10, 11, brick)
    steel = m('Black steel', '#18191c', rough=0.35, metal=0.7)
    for i in range(6):
        x = -11 + i * 2.6
        for z in (4.6, 8.0):
            box('Factory window', x, -0.04, z, 2.0, 0.08, 2.6, steel)
            box('Factory pane', x, -0.1, z, 1.8, 0.04, 2.4, m('Loft pane', '#6d8ea8', rough=0.05, coat=1.0))
            for j in range(1, 4):
                box('Muntin', x, -0.14, z - 1.2 + j * 0.6, 1.8, 0.03, 0.04, steel)
            box('Muntin', x, -0.14, z, 0.04, 0.03, 2.4, steel)
    box('Fire escape', -3.5, -0.8, 6.3, 3.4, 1.0, 0.08, steel)
    box('Fire escape', -3.5, -0.8, 9.7, 3.4, 1.0, 0.08, steel)
    box('Black canopy', DOOR_X, -0.9, 3.4, 4.4, 1.8, 0.7, steel)
    # The canopy's face is left blank: the app writes your building's name there (entrance-signs.tsx).
    glass_door(DOOR_X, look, w=2.0, h=2.7, frame='#18191c')
    for x in (2.2, 6.6):
        box('Planter', x, -0.9, 0.4, 1.0, 0.8, 0.8, steel)
        L.cylinder('Olive', (x, -0.9, 1.2), 0.05, 0.9, m('Bark', '#6b5544'), verts=8)
        L.sphere('Olive head', (x, -0.9, 1.9), 0.5, m('Olive', '#5d7a48', rough=0.8), ico=True, subdiv=2)
    street(look, rng, pave='#d4cec4', lamps=(-12.0,), trees=(-6.0, 11.0), bike=-1.0)
    return look


def mansion(rng):
    """A Coral Gables estate: a Mediterranean villa of coral stone and barrel-tile roofs, iron gates, a royal palm drive."""
    look = 'day'; sky(look)
    coral = V.textured('Coral stone', hx('#e8d2b0'), var=0.22, scale=10, rough=0.9, bump=0.35)
    tile = V.textured('Barrel tile', hx('#c0603a'), var=0.2, scale=18, stretch=(1, 6, 1), rough=0.8, bump=0.4)
    box('Villa', -1, 5, 3.6, 22, 8, 7.2, coral)
    V.mesh_from('Roof', [(-12.5, 0.5, 7.2), (10.5, 0.5, 7.2), (10.5, 9.5, 7.2), (-12.5, 9.5, 7.2), (-12.5, 5, 9.6), (10.5, 5, 9.6)],
                [(0, 1, 5, 4), (2, 3, 4, 5)], tile)
    box('Tower', -8, 2.6, 6.0, 4, 4, 12, coral)
    V.mesh_from('Tower roof', [(-10.3, 0.7, 12), (-5.7, 0.7, 12), (-5.7, 5.3, 12), (-10.3, 5.3, 12), (-8, 3, 14)],
                [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], tile)
    for x in (-3.5, -0.5, 2.5):
        box('Arch window', x, 0.95, 4.6, 1.6, 0.1, 2.4, m('Villa glass', '#3d5266', rough=0.05, coat=1.0))
        L.cylinder('Arch top', (x, 0.95, 5.8), 0.8, 0.1, m('Villa glass', '#3d5266'), rot=(math.radians(90), 0, 0), verts=24)
    box('Loggia', DOOR_X, 0.5, 1.8, 4.4, 1.0, 3.6, coral)
    glass_door(DOOR_X, look, w=2.0, h=2.8, light='#fff0d0', frame='#4a2e1c')
    name('VILLA CORAL', 600, 214, 0.5, m('Iron letters', '#1c1c1c', rough=0.5), y=0.85, spacing=1.3)
    iron = m('Iron', '#1c1c1c', rough=0.5, metal=0.6)
    for x in (-12.5, -7.0):
        box('Gate pillar', x, -1.0, 1.2, 0.8, 0.8, 2.4, coral)
    for k in range(18):
        L.cylinder('Gate bar', (-12 + k * 0.28, -1.0, 1.0), 0.02, 2.0, iron, verts=6)
    for x in (-4.4, 7.4, 11.6):
        V.palm('Royal palm', (x, -0.9, 0), rng.uniform(10, 11), rng, None,
               V.textured('Royal trunk', (0.75, 0.72, 0.66), var=0.15, scale=14, stretch=(1, 1, 6), rough=0.8), m('Royal frond', (0.06, 0.2, 0.06)), size=0.8)
    L.plane('Lawn', (0, -2.2, 0.005), (40, 3.2), V.textured('Lawn', hx('#5d8f3a'), var=0.2, scale=30, rough=0.9))
    street(look, rng, pave='#e4dccd', lamps=(-12.2,))
    return look


def island(rng):
    """A Stiltsville house: a weathered timber house on stilts over the Biscayne flats, bright day."""
    look = 'day'; sky(look)
    L.plane('Flats', (0, 20, -0.6), (80, 60), V.water('Flats', color=(0.04, 0.42, 0.42), rough=0.04, chop=0.12))
    wood = V.textured('Weathered', hx('#c9b79c'), var=0.25, scale=6, stretch=(1, 1, 4), rough=0.9, bump=0.25)
    trim = m('House blue', '#3f87b5', rough=0.6)
    for x in (-8, -3, 2, 7):
        for y in (1, 7):
            L.cylinder('Stilt', (x, y, 0.9), 0.18, 3.6, m('Pile', '#6a5a48', rough=0.9), verts=12)
    box('Deck', -0.5, 4, 2.7, 18, 8, 0.25, wood)
    box('House', -0.5, 5, 5.0, 14, 5, 4.4, wood)
    V.mesh_from('Tin roof', [(-8.5, 2, 7.2), (7.5, 2, 7.2), (7.5, 8, 7.2), (-8.5, 8, 7.2), (-8.5, 5, 9.0), (7.5, 5, 9.0)],
                [(0, 1, 5, 4), (2, 3, 4, 5)], m('Tin', '#c6ccd2', rough=0.35, metal=0.8))
    for x in (-5.5, -2.0):
        box('Shutter', x, 2.45, 5.0, 1.8, 0.08, 1.6, trim)
    box('Rail', -0.5, 0.1, 3.4, 18, 0.06, 0.06, wood)
    for x in [-9.4 + i * 0.6 for i in range(31)]:
        box('Baluster', x, 0.1, 3.1, 0.05, 0.05, 0.6, wood)
    name('STILTSVILLE', 330, 236, 0.8, trim, y=2.3, spacing=1.2)
    box('House door', DOOR_X, 2.44, 4.0, 1.2, 0.08, 2.2, m('Door blue', '#2f6f9a', rough=0.5))
    # The dock and steps down to the water, the boat tied up.
    planks = V.textured('Dock boards', (0.55, 0.45, 0.33), var=0.25, scale=4, stretch=(3, 0.2, 1), rough=0.85)
    L.plane('Dock', (0, (KERB_Y + 0.5) / 2, 0.003), (40, 0.5 - KERB_Y), planks)
    for k in range(6):
        box('Stair', DOOR_X, 0.4 - k * 0.0, 2.5 - k * 0.42, 1.4, 0.35, 0.06, wood)
    V.motorboat('Skiff', -6, KERB_Y - 2.0, 6, rng, None, m('Skiff hull', '#f4f4f0', rough=0.3, coat=1), m('Skiff glass', '#203040'), z=-0.5)
    for x in (-11, 11):
        L.cylinder('Dock pile', (x, KERB_Y + 0.2, 0.2), 0.16, 1.4, m('Pile', '#6a5a48', rough=0.9), verts=12)
    street(look, rng, lamps=(), road=False, water=True, pavement=False)
    return look


def bayfront(rng):
    """Bayfront Park: the white tensile canopies of the amphitheatre over palms and lawn, the bay behind."""
    look = 'day'; sky(look)
    canvas = m('Canvas', '#fbfbf8', rough=0.6)
    for k, x in enumerate((-9, -3, 3, 9)):
        h = 9.5 if k % 2 else 8.2
        V.mesh_from('Canopy', [(x - 3.0, 8, 3.4), (x + 3.0, 8, 3.4), (x + 3.0, 14, 3.4), (x - 3.0, 14, 3.4), (x, 11, h - 1.5)],
                    [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], canvas)
        L.cylinder('Mast', (x, 11, h / 2), 0.08, h, m('Mast', '#9aa0a6', rough=0.3, metal=1), verts=10)
    L.plane('Lawn', (0, 7, 0.01), (40, 14), V.textured('Lawn', hx('#5f9a3c'), var=0.2, scale=30, rough=0.9))
    box('Park wall', -3.0, -0.3, 1.0, 14, 0.6, 2.0, m('Coral wall', '#efe2c8', rough=0.8))
    name('BAYFRONT PARK', 450, 392, 0.85, m('Teal letters', '#1f8f8a', rough=0.4), y=-0.65, spacing=1.2)
    box('Gate arch', DOOR_X, -0.3, 3.2, 4.0, 0.4, 0.4, m('Gate', '#2a8c86', rough=0.4))
    for dx in (-1.9, 1.9):
        box('Gate post', DOOR_X + dx, -0.3, 1.6, 0.3, 0.3, 3.2, m('Gate', '#2a8c86', rough=0.4))
    L.cylinder('Fountain bowl', (-9.5, -2.4, 0.3), 1.4, 0.6, m('Fountain', '#e9e4d8', rough=0.5), verts=40)
    L.cylinder('Fountain water', (-9.5, -2.4, 0.58), 1.25, 0.05, V.water('Fountain', color=(0.1, 0.6, 0.7), rough=0.02, chop=0.1), verts=40)
    L.cylinder('Jet', (-9.5, -2.4, 1.4), 0.08, 1.6, m('Spray', '#e6f6fa', rough=0.1, transmission=0.6), verts=12)
    street(look, rng, pave='#e6dccb', lamps=(-12.2, 11.8), palms=(-5.8, 1.4, 10.0))
    return look


def worldcenter(rng):
    """Miami Worldcenter: a glass podium under a wraparound LED screen, the towers above, a loud night."""
    look = 'night'; sky(look)
    box('Podium', 0, 6, 3.0, 26, 10, 6, m('Podium glass', '#1a2330', rough=0.05, coat=1.0))
    L.area('Shops glow', (0, 1.0, 2.5), (0, -2, 2), (1.0, 0.85, 0.65), 1200, size=(22, 3))
    for x in range(-12, 13, 3):
        box('Shop light', x, -0.05, 2.0, 2.6, 0.04, 3.2, glow('Shop', (1.0, 0.86, 0.66), 1.6))
    # The LED screen: bands of colour like a frame from a stream.
    cols = ['#9146ff', '#2fd0c4', '#ff4fa0', '#ffc93c', '#2f6fd8']
    for i in range(26):
        box('LED', -12.5 + i + 0.5, -0.4, 7.4, 1.0, 0.1, 2.6, glow(f'LED{i}', cols[(i // 4) % len(cols)], 6))
    box('Screen frame', 0, -0.3, 7.4, 26, 0.12, 2.9, m('Frame', '#0b0d10', rough=0.4))
    name('WORLDCENTER', 600, 165, 1.0, glow('White LED', (1, 1, 1), 9), y=-0.5, spacing=1.25)
    for x, h in ((-8, 12), (2, 16), (10, 13)):
        box('Tower', x, 14, h / 2 + 6, 6, 6, h, V.windows_mat('Tower', wall=(0.04, 0.05, 0.08), density=0.35, seed=x, strength=3))
    glass_door(DOOR_X, look, w=3.0, h=3.0, light='#ffe7c2', frame='#0b0d10')
    L.area('Screen spill', (0, -4, 1), (0, 0, 7), (0.6, 0.4, 1.0), 900, size=(24, 1))
    street(look, rng, pave='#8f8c88', lamps=(-12.0, 1.4), palms=(-11.6, 11.8))
    return look


def designdistrict(rng):
    """The Design District: a luxury glass box behind a perforated gold screen, a fly's-eye dome, clean daylight."""
    look = 'day'; sky(look)
    box('Store', 0, 6, 4.2, 26, 10, 8.4, plain('Stone', '#f2efe8', rough=0.5))
    gold = m('Gold screen', '#c9a45c', rough=0.3, metal=1.0)
    for i in range(16):
        for j in range(8):
            if (i + j) % 2 == 0:
                L.cylinder('Hex', (-11.4 + i * 0.8, -0.3, 1.6 + j * 0.8), 0.36, 0.06, gold, rot=(math.radians(90), 0, 0), verts=6)
    box('Glass box', 6.5, -0.1, 3.0, 9, 0.1, 6, m('Store glass', '#b9ccd6', rough=0.03, coat=1.0))
    L.area('Store glow', (6.5, 1.0, 3), (6.5, -2, 3), (1.0, 0.95, 0.88), 500, size=(8, 4))
    L.sphere('Geodesic dome', (-6, 3, 10.0), 2.6, m('Dome', '#e8eef2', rough=0.3, metal=0.4), ico=True, subdiv=2)
    box('Name band', 0, -0.4, zr(170, -0.4), 26, 0.2, 1.0, m('Band white', '#ffffff', rough=0.4))
    name('DESIGN DISTRICT', 520, 170, 0.62, m('Black letters', '#111111', rough=0.4), y=-0.55, spacing=1.4)
    glass_door(DOOR_X, look, w=2.4, h=3.0, frame='#c9a45c')
    for x in (-2, 1):
        box('Sculpture', x, -3.0, 1.0, 0.6, 0.6, 2.0, m('Sculpture', '#e2574c', rough=0.3, coat=1.0), bevel=0.25)
    street(look, rng, pave='#ebe6dc', lamps=(-12.0,), palms=(-8.6, 11.4))
    return look


def edgewater(rng):
    """The Edgewater loft: a slim white tower with a glass-box studio at street level, golden hour."""
    look = 'golden'; sky(look)
    white = plain('Tower white', '#f6f4ef', rough=0.5)
    box('Tower', -2, 6, 6, 18, 10, 12, white)
    for z in range(3, 12, 2):
        box('Slab', -2, -0.6, z, 18.4, 1.4, 0.18, white)
        box('Railing', -2, -1.25, z + 0.5, 18.4, 0.04, 0.9, m('Railing glass', '#8fc6c8', rough=0.05, transmission=0.5))
    box('Glass back', -2, 0.05, 6, 18, 0.05, 12, m('Tower glass', '#5e88a0', rough=0.03, coat=1.0))
    box('Studio box', 8.5, -0.2, 2.0, 7, 0.1, 4, m('Studio glass', '#2a2f3a', rough=0.03, coat=1.0))
    box('Studio LED', 8.5, -0.1, 2.0, 6.4, 0.02, 3.4, glow('Studio LED', '#9146ff', 1.2))
    box('ON AIR', 10.6, -0.35, 3.6, 1.4, 0.1, 0.45, glow('On air', '#ff3344', 6))
    box('Name plinth', ax(330), -0.3, zr(412, -0.3), 8.4, 0.3, 1.1, m('Plinth', '#f6f4ef', rough=0.5))
    name('EDGEWATER', 330, 412, 0.7, m('Steel letters', '#2a2f36', rough=0.3, metal=0.6), y=-0.5, spacing=1.3)
    glass_door(DOOR_X, look, w=2.0, h=2.8, light='#ffe6c4', frame='#b8b2a6')
    street(look, rng, pave='#e6ddcf', lamps=(-12.2,), palms=(-7.0, -0.8, 12.0))
    return look


def grovehouse(rng):
    """The Grove House: a two-storey wood and glass house half-hidden in banyans in Coconut Grove, golden light."""
    look = 'golden'; sky(look)
    wood = V.textured('Cedar', hx('#9a6a44'), var=0.25, scale=5, stretch=(4, 1, 0.2), rough=0.8)
    box('House', 0, 5, 3.2, 18, 8, 6.4, wood)
    box('Upper', -2, 6, 7.6, 12, 6, 2.6, plain('White render', '#f3eee4', rough=0.6))
    box('Roof', -2, 5.5, 9.0, 13, 7, 0.25, m('Roof', '#3a3a3a', rough=0.6))
    for x in (-6, -2, 2):
        box('Glass', x, 0.95, 3.0, 3.4, 0.06, 4.6, glow('Warm interior', '#ffb874', 1.1))
    for x in [-9 + i * 0.25 for i in range(72)]:
        box('Batten', x, 0.9, 6.0, 0.06, 0.12, 0.8, wood)
    name('THE GROVE HOUSE', 370, 300, 0.6, m('Brass letters', '#e2c086', rough=0.25, metal=1.0), y=0.85, spacing=1.25)
    glass_door(DOOR_X, look, w=1.8, h=2.8, light='#ffd9a0', frame='#4a2e1c')
    # Banyans either side: thick trunks and a heavy canopy.
    bark = m('Banyan bark', '#7b6d5e', rough=0.9)
    leaf = m('Banyan leaf', (0.05, 0.18, 0.05), rough=0.8)
    for x in (-11.0, 11.0):
        for k in range(6):
            L.cylinder('Root', (x + rng.uniform(-1.2, 1.2), -1.0 + rng.uniform(-0.5, 0.5), 2.5), rng.uniform(0.08, 0.2), 5, bark, verts=8)
        for k in range(9):
            L.sphere('Banyan', (x + rng.uniform(-3, 3), rng.uniform(-1.5, 2), rng.uniform(5.5, 8.5)), rng.uniform(1.4, 2.2), leaf, ico=True, subdiv=2)
    L.plane('Lawn', (0, -1.6, 0.005), (40, 2.4), V.textured('Lawn', hx('#4f7f34'), var=0.2, scale=30, rough=0.9))
    street(look, rng, pave='#d8cdb8', lamps=(), road=True)
    return look


def birdbowl(rng):
    """Bird Bowl: a mid-century bowling alley with a giant neon pin and a zig-zag roof, Friday night."""
    look = 'night'; sky(look)
    box('Lanes hall', 0, 6, 3.0, 26, 10, 6, plain('Turquoise', '#5cb8b0'))
    for k in range(6):
        x = -12 + k * 4.2
        V.mesh_from('Zig', [(x, -0.5, 6), (x + 4.2, -0.5, 6), (x + 2.1, -0.5, 7.4), (x, 11, 6), (x + 4.2, 11, 6), (x + 2.1, 11, 7.4)],
                    [(0, 2, 5, 3), (2, 1, 4, 5)], m('Zig roof', '#f4efe2', rough=0.6))
    # The giant pin on a pole, outlined in red neon.
    L.lathe('Giant pin', [(0, 0), (0.45, 0), (0.7, 0.9), (0.55, 1.9), (0.3, 2.4), (0.42, 2.9), (0.3, 3.4), (0, 3.5)], (-9.5, -0.8, 6.0), m('Pin', '#ffffff', rough=0.3, coat=1))
    box('Pin stripe', -9.5, -1.45, 8.5, 0.9, 0.05, 0.12, glow('Red neon', '#ff2a3a', 14))
    L.cylinder('Pin pole', (-9.5, -0.8, 3.0), 0.12, 6, m('Pole', '#d0d0d0', rough=0.3, metal=1), verts=12)
    box('Sign board', -1.5, -0.4, zr(170, -0.4), 12, 0.25, 1.6, m('Sign board', '#1a1a2e', rough=0.5))
    name('BIRD BOWL', 450, 170, 1.0, glow('Bowl neon', '#ffcf3a', 10), y=-0.6, spacing=1.2)
    for x in range(-11, 2, 3):
        box('Lane window', x, -0.05, 2.0, 2.4, 0.06, 1.8, glow('Lane glow', '#7fd7ff', 1.8))
    glass_door(DOOR_X, look, w=2.4, h=2.7, light='#ffe9b8', frame='#c0c0c0')
    for k in range(18):
        L.sphere('Chaser', (DOOR_X - 2.0 + k * 0.235, -0.6, 3.1), 0.05, glow('Chaser', (1, 0.8, 0.4), 18))
    street(look, rng, pave='#7d7a78', lamps=(11.6,), palms=(12.4,))
    return look


def speedway(rng):
    """Homestead-Miami Speedway: the grandstand's back, checkered flags and the turnstile gate, hot sun."""
    look = 'day'; sky(look)
    steel = m('Grandstand steel', '#c7ccd2', rough=0.4, metal=0.8)
    V.mesh_from('Grandstand', [(-13, 1, 0), (13, 1, 0), (13, 1, 10.5), (-13, 1, 10.5), (-13, 10, 0), (13, 10, 0), (13, 10, 13), (-13, 10, 13)],
                [(0, 1, 2, 3), (3, 2, 6, 7), (1, 5, 6, 2), (4, 0, 3, 7)], steel)
    for x in range(-12, 13, 2):
        box('Truss', x, 0.9, 5.2, 0.15, 0.15, 10.4, m('Truss', '#8a9098', rough=0.4, metal=0.8))
    box('Turquoise band', 0, 0.85, 8.4, 26, 0.1, 1.6, m('Speedway teal', '#1d9aa8', rough=0.5))
    name('SPEEDWAY', 400, 120, 1.15, m('White letters', '#ffffff', rough=0.4), y=0.72, spacing=1.25)
    for k, x in enumerate((-11, -7, 9.5, 12)):
        L.cylinder('Flag pole', (x, -0.6, 5.5), 0.05, 11, m('Pole', '#dddddd', rough=0.2, metal=1), verts=8)
        for i in range(4):
            for j in range(3):
                box('Check', x + 0.25 + i * 0.25, -0.6, 10.4 - j * 0.25, 0.25, 0.02, 0.25, m('Check' + str((i + j) % 2), '#111111' if (i + j) % 2 else '#ffffff', rough=0.7))
    for dx in (-1.6, 0, 1.6):
        box('Turnstile', DOOR_X + dx, -0.6, 0.55, 0.5, 0.8, 1.1, m('Turnstile', '#9aa0a6', rough=0.3, metal=0.9))
    box('Gate arch', DOOR_X, -0.6, 3.2, 5.0, 0.6, 0.6, m('Gate red', '#d7263d', rough=0.5))
    box('Gate dark', DOOR_X, 0.7, 1.4, 5.0, 0.1, 2.8, m('Gate dark', '#1b1d22', rough=0.5))
    street(look, rng, pave='#d9d3c6', lamps=(-12.2, 11.6), joints=2.0)
    return look


def jungleisland(rng):
    """Jungle Island: a bamboo and thatch gate under a jungle canopy, parrots on the arch, day."""
    look = 'day'; sky(look)
    leaf = m('Jungle leaf', (0.05, 0.22, 0.06), rough=0.8)
    for k in range(40):
        L.sphere('Jungle', (rng.uniform(-14, 14), rng.uniform(3, 10), rng.uniform(3, 11)), rng.uniform(1.4, 2.6), leaf, ico=True, subdiv=2)
    bamboo = m('Bamboo', '#c8a65a', rough=0.6)
    for x in [-6 + i * 0.32 for i in range(36)]:
        L.cylinder('Bamboo', (x, 0.4, 1.8), 0.14, 3.6, bamboo, verts=10)
    thatch = V.textured('Thatch', hx('#b8875a'), var=0.35, scale=12, stretch=(1, 1, 4), rough=0.95, bump=0.5)
    V.mesh_from('Gate roof', [(-8, -1.6, 4.4), (8, -1.6, 4.4), (8, 2.4, 4.4), (-8, 2.4, 4.4), (-6, 0.4, 7.2), (6, 0.4, 7.2)],
                [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], thatch)
    box('Gate board', -1.6, -1.7, zr(232, -1.7), 9.6, 0.12, 1.2, m('Teak board', '#5a3a1e', rough=0.7))
    name('JUNGLE ISLAND', 450, 232, 0.6, m('Cream letters', '#f6e7c4', rough=0.6), y=-1.85, spacing=1.15)
    for x, c in ((-6.5, '#e23a2c'), (-5.6, '#2f6fd8'), (6.0, '#ffc93c')):
        L.sphere('Parrot', (x, -1.4, 4.8), 0.22, m('Parrot ' + c, c, rough=0.4))
        box('Parrot tail', x, -1.4, 4.4, 0.08, 0.05, 0.5, m('Parrot ' + c, c, rough=0.4))
    box('Gate opening', DOOR_X, 0.3, 1.5, 3.0, 0.1, 3.0, m('Shade', '#10200e', rough=0.8))
    for x in (2.8, 6.0):
        L.cylinder('Tiki post', (x, -1.6, 2.2), 0.25, 4.4, m('Tiki', '#6b4423', rough=0.8), verts=12)
    street(look, rng, pave='#d8c9a8', lamps=(-12.2,), palms=(-10.0, 11.6))
    return look


def frost(rng):
    """Frost Science: the planetarium's white sphere and the aquarium's glowing oculus, blue night."""
    look = 'night'; sky(look)
    box('Museum', 0, 6, 3.4, 26, 10, 6.8, plain('Museum white', '#e9eef0', rough=0.5))
    L.sphere('Planetarium', (-7, 6, 8.2), 5.0, m('Sphere', '#eef2f4', rough=0.35), subdiv=4)
    for k in range(5):
        L.cylinder('Sphere band', (-7, 6, 5.0 + k * 1.6), 4.0 + (k % 3) * 0.4, 0.04, glow('Sphere ring', '#5fe0ff', 4), verts=48)
    box('Aquarium cone', 7, 4, 7.6, 6, 6, 3, m('Cone', '#d8e0e4', rough=0.4))
    L.cylinder('Oculus', (7, -0.02, 3.6), 2.2, 0.08, glow('Oculus', '#1fb5e0', 3.0), rot=(math.radians(90), 0, 0), verts=48)
    L.sphere('Shark', (6.4, -0.12, 3.8), 0.3, m('Shark', '#3a4a5a', rough=0.4))
    name('FROST SCIENCE', 400, 300, 0.62, glow('Ice letters', '#dff6ff', 5), y=-0.3, spacing=1.25)
    glass_door(DOOR_X, look, w=2.6, h=2.8, light='#bff0ff', frame='#a8b0b4')
    L.area('Sphere wash', (-7, -6, 1), (-7, 4, 8), (0.3, 0.75, 1.0), 1500, size=(6, 1))
    street(look, rng, pave='#8f969a', lamps=(-12.0, 11.6), palms=(1.0,))
    return look


def vizcaya(rng):
    """Vizcaya: the Italian villa's stone loggia, urns and a clipped hedge, warm late sun."""
    look = 'golden'; sky(look)
    stone = V.textured('Coral limestone', hx('#e6d4b4'), var=0.18, scale=8, rough=0.85, bump=0.3)
    box('Villa', 0, 6, 5.0, 26, 10, 10, stone)
    box('Cornice', 0, -0.2, 9.9, 26, 0.6, 0.5, stone)
    for x in range(-11, 12, 2):
        L.cylinder('Column', (x, -0.8, 2.3), 0.28, 4.6, stone, verts=20)
        box('Capital', x, -0.8, 4.7, 0.8, 0.8, 0.3, stone)
    box('Loggia beam', 0, -0.8, 5.1, 24, 1.0, 0.6, stone)
    for x in range(-10, 11, 2):
        L.cylinder('Arch', (x, -0.3, 4.2), 0.9, 0.2, m('Loggia shadow', '#5a4a38', rough=0.9), rot=(math.radians(90), 0, 0), verts=24)
    windows(-12, 12, 5.9, 7.7, 8, 1, look, rng, glass='#4a5a64', frame='#efe2c6')
    name('VIZCAYA', 420, 78, 0.9, m('Carved', '#7a6240', rough=0.7), y=-0.3, spacing=1.6)
    box('Door shade', DOOR_X, 0.0, 1.6, 2.4, 0.1, 3.2, m('Villa door', '#4a3424', rough=0.6))
    for x in (2.6, 6.2):
        L.lathe('Urn', [(0, 0), (0.3, 0), (0.45, 0.5), (0.3, 0.9), (0.4, 1.0), (0, 1.0)], (x, -2.0, 0), stone)
    L.plane('Parterre', (0, -2.4, 0.005), (40, 3.0), V.textured('Gravel', hx('#e2d6be'), var=0.15, scale=40, rough=0.9))
    for x in (-10, -6.5, -3):
        box('Hedge', x, -2.6, 0.5, 2.6, 0.9, 1.0, m('Hedge', (0.06, 0.18, 0.06), rough=0.9), bevel=0.2)
    street(look, rng, pave='#e3d8c4', lamps=(), road=True)
    return look


def venetianpool(rng):
    """The Venetian Pool: coral-rock towers with striped poles and a loggia over turquoise water, bright day."""
    look = 'day'; sky(look)
    rock = V.textured('Coral rock', hx('#e2c9a0'), var=0.3, scale=6, rough=0.95, bump=0.6)
    tile = V.textured('Barrel tile', hx('#c0603a'), var=0.2, scale=18, stretch=(1, 6, 1), rough=0.8, bump=0.4)
    box('Loggia', 0, 6, 3.0, 26, 10, 6, rock)
    for x in (-9, 9):
        box('Tower', x, 2, 4.5, 3.2, 3.2, 9, rock)
        V.mesh_from('Tower roof', [(x - 1.8, 0.2, 9), (x + 1.8, 0.2, 9), (x + 1.8, 3.8, 9), (x - 1.8, 3.8, 9), (x, 2, 10.6)],
                    [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], tile)
    for x in range(-6, 7, 2):
        box('Arch', x, -0.02, 2.4, 1.3, 0.05, 2.6, m('Arch shadow', '#4a3a2a', rough=0.9))
    for x in (-3.5, -1.5, 0.5):
        L.cylinder('Venice pole', (x, -1.0, 1.8), 0.08, 3.6, m('Stripe' + str(x), '#e04a3a' if x < -2 else '#2f6fd8', rough=0.4), verts=12)
    box('Tile band', -1.6, -0.1, zr(250, -0.1), 10, 0.1, 0.9, m('Azulejo', '#1f6fa8', rough=0.4))
    name('VENETIAN POOL', 480, 250, 0.5, m('White letters', '#ffffff', rough=0.4), y=-0.25, spacing=1.25)
    glass_door(DOOR_X, look, w=1.8, h=2.6, light='#e8fbff', frame='#6a4a2a')
    street(look, rng, pave='#eadfc8', lamps=(11.8,), palms=(-12.0, 2.6))
    return look


def umiami(rng):
    """The University of Miami: a white modernist hall with orange and green banners and a lake, morning."""
    look = 'day'; sky(look)
    white = plain('Campus white', '#f5f3ee', rough=0.5)
    box('Hall', 0, 6, 4.5, 26, 10, 9, white)
    for x in range(-12, 13, 2):
        box('Brise', x, -0.5, 5.0, 0.2, 1.0, 8.4, white)
    windows(-12, 12, 1.2, 8.8, 12, 4, look, rng, glass='#4a6f86', frame='#f5f3ee')
    for x, c in ((-8, '#f47321'), (-6, '#005030'), (9, '#f47321'), (11, '#005030')):
        box('Banner', x, -1.1, 5.6, 1.0, 0.04, 3.2, m('Banner ' + c, c, rough=0.7))
    box('Name band', -1.6, -1.15, zr(118, -1.15), 13, 0.12, 1.0, m('Green band', '#005030', rough=0.5))
    name('UNIVERSITY OF MIAMI', 420, 118, 0.48, m('White letters', '#ffffff', rough=0.4), y=-1.25, spacing=1.2)
    glass_door(DOOR_X, look, w=2.6, h=2.8, frame='#3a3a3a')
    street(look, rng, pave='#e8e2d6', lamps=(-12.2,), trees=(-3.0, 1.6), palms=(11.6,), bike=-8.4)
    return look


def loandepot(rng):
    """loanDepot park: the ballpark's white curves and orange gate glowing on game night, the roof slabs over."""
    look = 'night'; sky(look)
    white = plain('Park white', '#eef0f2', rough=0.45)
    box('Stand', 0, 8, 5.0, 26, 12, 10, white)
    for k in range(5):
        box('Curve band', 0, 1.6 - k * 0.3, 2.2 + k * 1.8, 26, 0.3, 0.9, white, bevel=0.12)
    box('Roof slab', -3, 10, 11.4, 20, 10, 0.8, m('Roof panel', '#d8dcdf', rough=0.4, metal=0.5))
    L.area('Field glow', (0, 12, 14), (0, 10, 30), (1, 1, 0.95), 3000, size=(20, 10))
    box('Orange gate', DOOR_X, 0.1, 2.0, 6, 0.6, 4, m('Gate orange', '#ff6b2c', rough=0.4))
    box('Gate glow', DOOR_X, -0.25, 1.6, 4.8, 0.05, 3.0, glow('Gate light', '#ffd09a', 2.4))
    box('Name band', -2.5, -0.2, zr(176, -0.2), 13.5, 0.2, 1.2, m('Navy band', '#0b2348', rough=0.5))
    name('LOANDEPOT PARK', 380, 176, 0.68, glow('Park letters', '#ff7a36', 8), y=-0.36, spacing=1.15)
    for x in (-10.5, -7.5):
        L.cylinder('Light mast', (x, 8, 12), 0.2, 8, m('Mast', '#8a9098', rough=0.4, metal=1), verts=12)
        box('Light bank', x, 8, 16.2, 2.4, 0.3, 1.2, glow('Floodlights', (1, 1, 0.92), 16))
    street(look, rng, pave='#8c8884', lamps=(-12.0, 11.6), palms=(1.0,))
    return look


def gym(rng):
    """Overtown Boxing Club: an old red-brick garage with a roll-up door and a painted sign, hard daylight."""
    look = 'day'; sky(look)
    brick = V.textured('Garage brick', hx('#b35a42'), var=0.22, scale=26, stretch=(1, 1, 3), rough=0.85, bump=0.25)
    box('Garage', 0, 6, 3.6, 26, 10, 7.2, brick)
    box('Parapet cap', 0, -0.05, 7.3, 26, 0.3, 0.2, m('Cap', '#e8e2d6', rough=0.6))
    box('Painted sign', -1.6, -0.05, zr(210, -0.05), 12.5, 0.05, 1.8, m('Painted white', '#f1ece0', rough=0.9))
    name('OVERTOWN BOXING', 450, 210, 0.66, m('Red paint', '#c8102e', rough=0.8), y=-0.12, spacing=1.15, extrude=0.005)
    box('Roll door', -5.5, -0.06, 1.8, 6, 0.08, 3.6, m('Roll door', '#7a7f86', rough=0.4, metal=0.7))
    for z in range(1, 36):
        box('Slat', -5.5, -0.11, z * 0.1, 6, 0.02, 0.012, m('Slat', '#5d6268', rough=0.4, metal=0.7))
    box('Open half', -5.5, -0.12, 0.8, 6, 0.02, 1.6, m('Gym dark', '#1d1d20', rough=0.8))
    L.cylinder('Heavy bag', (-5.0, 0.6, 1.2), 0.3, 1.2, m('Bag', '#8b1a1a', rough=0.6), verts=16)
    glass_door(DOOR_X, look, w=1.6, h=2.6, frame='#1d1d20')
    box('Bench', 1.0, -2.0, 0.45, 2.0, 0.45, 0.08, m('Bench', '#4a3424', rough=0.6))
    box('Tyre stack', -11, -1.2, 0.5, 0.8, 0.8, 1.0, m('Tyre', '#1a1a1a', rough=0.8), bevel=0.3)
    street(look, rng, pave='#cfc8bc', lamps=(11.6,), trees=(9.4,))
    return look


def crandon(rng):
    """Crandon Park Beach: the lifeguard tower, the boardwalk and the dunes, the Atlantic behind, golden afternoon."""
    look = 'golden'; sky(look)
    L.plane('Atlantic', (0, 30, -0.4), (160, 50), V.water('Atlantic', color=(0.05, 0.4, 0.5), rough=0.04, chop=0.2))
    sand = V.textured('Beach', hx('#f3dcb0'), var=0.12, scale=18, rough=0.95, bump=0.1)
    L.plane('Beach behind', (0, 7.1, 0), (60, 10), sand)
    for k in range(10):
        L.sphere('Dune grass', (rng.uniform(-13, 13), rng.uniform(2.6, 5), 0.1), rng.uniform(0.4, 0.8), m('Sea oats', '#9aa860', rough=0.9), ico=True, subdiv=1)
    # The lifeguard tower: a pastel hut on stilts with a ramp.
    for dx in (-1.2, 1.2):
        for dy in (1.5, 3.5):
            L.cylinder('Tower leg', (-6 + dx, dy, 1.2), 0.1, 2.4, m('Leg', '#efe6d8', rough=0.6), verts=8)
    box('Hut', -6, 2.5, 3.5, 3.2, 2.6, 2.2, m('Hut', '#ff8fa8', rough=0.5))
    box('Hut stripe', -6, 1.18, 3.5, 3.2, 0.04, 0.4, m('Hut stripe', '#2fd0c4', rough=0.5))
    box('Hut roof', -6, 2.5, 4.75, 3.6, 3.0, 0.2, m('Hut roof', '#ffd34a', rough=0.5))
    name('CRANDON PARK', 470, 260, 0.62, m('Navy letters', '#183a6a', rough=0.5), y=-0.3, spacing=1.2)
    box('Name board', -1.6, -0.15, zr(260, -0.15), 9, 0.1, 1.0, m('Board', '#f8f2e4', rough=0.7))
    boards = V.textured('Boardwalk', (0.6, 0.48, 0.34), var=0.25, scale=4, stretch=(0.2, 3, 1), rough=0.85)
    box('Boardwalk', DOOR_X, -2.5, 0.06, 2.6, 5.0, 0.12, boards)
    for x in (2.0, 7.0):
        L.cylinder('Rope post', (x, -2.5, 0.5), 0.06, 1.0, m('Post', '#c8b896', rough=0.8), verts=8)
    box('Umbrella', 9.5, -1.6, 2.2, 2.2, 2.2, 0.06, m('Umbrella', '#2fd0c4', rough=0.7))
    L.cylinder('Umbrella pole', (9.5, -1.6, 1.1), 0.03, 2.2, m('Pole', '#ffffff', rough=0.4), verts=8)
    street(look, rng, sand='#f0d6a6', lamps=(), palms=(-11.6, 11.8))
    return look


def metromover(rng):
    """The Metromover: a concrete guideway and an open-air station with the little two-car train pulling in, day."""
    look = 'day'; sky(look)
    conc = plain('Guideway', '#d9d6cf', rough=0.8)
    box('Office block', 0, 14, 6, 26, 8, 12, V.windows_mat('Office', wall=(0.55, 0.62, 0.7), density=0.0, seed=4))
    box('Guideway', 0, 1.2, 6.2, 26, 2.2, 0.8, conc)
    for x in (-9, 0, 9):
        L.cylinder('Pier', (x, 1.2, 2.9), 0.55, 5.8, conc, verts=20)
    box('Platform', 0, 2.6, 6.8, 14, 1.4, 0.3, conc)
    box('Station roof', 0, 2.0, 10.2, 15, 3.4, 0.25, m('Station roof', '#f2f2f2', rough=0.4))
    for x in (-6.5, -2, 2.5, 6.5):
        L.cylinder('Roof column', (x, 3.0, 8.5), 0.1, 3.4, m('Column', '#9aa0a6', rough=0.3, metal=1), verts=10)
    blue = m('Mover blue', '#f4f6f8', rough=0.2, coat=1.0)
    for i, x in enumerate((-4.2, 1.0)):
        box('Mover car', x, 1.1, 7.9, 4.8, 2.0, 2.4, blue, bevel=0.35)
        box('Mover stripe', x, 0.08, 7.4, 4.8, 0.05, 0.25, m('Mover teal', '#1fa5b0', rough=0.4))
        box('Mover windows', x, 0.07, 8.4, 4.2, 0.05, 0.9, m('Mover glass', '#1c2a3a', rough=0.03, coat=1.0))
    # The stair tower down to the street with the station sign.
    box('Stair tower', DOOR_X, 0.6, 3.4, 3.6, 2.4, 6.8, m('Stair glass', '#9fc0cc', rough=0.05, transmission=0.4))
    box('Station sign', -3.6, -0.5, zr(400, -0.5), 8.0, 0.12, 0.9, m('Sign teal', '#1fa5b0', rough=0.4))
    name('METROMOVER', 330, 400, 0.52, m('White letters', '#ffffff', rough=0.4), y=-0.6, spacing=1.25)
    glass_door(DOOR_X, look, w=2.2, h=2.7, frame='#5d646c')
    street(look, rng, pave='#d6d1c8', lamps=(-12.0, 11.6), trees=(-11.0,), bus=-1.6)
    return look


def versailles(rng):
    """Versailles: the Cuban restaurant's green awnings and cream walls, the ventanita coffee window, late night."""
    look = 'night'; sky(look)
    cream = plain('Cream', '#efe3c4', rough=0.7)
    green = m('Awning green', '#2e6b4f', rough=0.7)
    box('Restaurant', 0, 6, 3.0, 26, 10, 6, cream)
    box('Mansard', 0, 0.5, 6.5, 26, 1.4, 1.0, m('Mansard', '#c2a46a', rough=0.6))
    for x in range(-11, 3, 3):
        box('Window', x, -0.05, 2.0, 2.4, 0.06, 2.0, glow('Dining', '#ffd79a', 1.8))
        V.mesh_from('Awning', [(x - 1.4, -0.1, 3.4), (x + 1.4, -0.1, 3.4), (x + 1.4, -1.1, 2.7), (x - 1.4, -1.1, 2.7)], [(0, 1, 2, 3)], green)
    box('Ventanita', 10.0, -0.05, 1.5, 2.2, 0.06, 1.2, glow('Ventanita', '#fff1d0', 3.0))
    box('Counter', 10.0, -0.4, 0.95, 2.4, 0.6, 0.08, m('Counter', '#d9d0b8', rough=0.4))
    for k in range(4):
        L.cylinder('Cup', (9.3 + k * 0.45, -0.45, 1.04), 0.04, 0.08, m('Cup', '#ffffff', rough=0.3), verts=12)
    box('Sign green', -2.5, -0.3, zr(176, -0.3), 12.5, 0.2, 1.3, green)
    name('VERSAILLES', 420, 176, 0.95, glow('Versailles neon', '#fff4d8', 6), y=-0.45, spacing=1.15)
    glass_door(DOOR_X, look, w=2.2, h=2.7, light='#ffe2a8', frame='#c2a46a')
    street(look, rng, pave='#8f8a80', lamps=(-12.0, 12.0), palms=(5.6,))
    return look


def knightcenter(rng):
    """The James L. Knight Center: the convention hall's glass atrium dressed for TwitchCon, bright morning."""
    look = 'day'; sky(look)
    box('Hall', 0, 6, 5.0, 26, 10, 10, plain('Hall grey', '#c9cdd2', rough=0.5))
    box('Atrium', 0, -0.2, 4.0, 18, 0.08, 8, m('Atrium glass', '#7fa6c0', rough=0.03, coat=1.0))
    for x in range(-9, 10, 2):
        box('Mullion', x, -0.28, 4.0, 0.1, 0.08, 8, m('Mullion', '#e8eaec', rough=0.3, metal=0.7))
    for x, c in ((-11.5, '#9146ff'), (11.5, '#9146ff')):
        box('Hanging banner', x, -0.6, 5.0, 1.6, 0.04, 6.0, m('Twitch banner', c, rough=0.6))
    box('Name band', -2.0, -0.4, zr(110, -0.4), 14, 0.2, 1.2, m('Band', '#202a36', rough=0.5))
    name('KNIGHT CENTER', 400, 110, 0.7, m('White letters', '#ffffff', rough=0.4), y=-0.55, spacing=1.2)
    box('Inflatable', -6, -2.6, 1.4, 1.6, 1.6, 2.8, m('Inflatable', '#b48cff', rough=0.5), bevel=0.7)
    glass_door(DOOR_X, look, w=3.2, h=3.0, frame='#e8eaec')
    for k in range(3):
        box('Queue barrier', -1.5 + k * 1.6, -3.6, 0.5, 1.4, 0.06, 0.9, m('Barrier', '#d0d0d0', rough=0.3, metal=0.8))
    street(look, rng, pave='#dcd8d0', lamps=(-12.2,), palms=(-12.4, 11.8))
    return look


def mia(rng):
    """Miami International: the departures kerb under the terminal's white canopy, glass behind, bright day."""
    look = 'day'; sky(look)
    box('Terminal', 0, 6, 5.0, 26, 10, 10, m('Terminal glass', '#8fb0c6', rough=0.03, coat=1.0))
    for x in range(-12, 13, 3):
        box('Terminal mullion', x, 0.95, 5.0, 0.12, 0.1, 10, m('Mullion', '#e8eaec', rough=0.3, metal=0.7))
    V.mesh_from('Canopy', [(-13, -0.2, 4.6), (13, -0.2, 4.6), (13, -4.6, 3.8), (-13, -4.6, 3.8)], [(0, 1, 2, 3)], m('Canopy', '#f6f6f4', rough=0.4))
    for x in (-9, -3, 3, 9):
        L.cylinder('Canopy strut', (x, -4.2, 1.9), 0.12, 3.8, m('Strut', '#c0c4c8', rough=0.3, metal=1), verts=12)
    box('Departures board', -2.0, -0.4, zr(250, -0.4), 11, 0.15, 1.1, m('Board', '#183a6a', rough=0.5))
    name('DEPARTURES', 420, 250, 0.62, glow('Board letters', '#ffd34a', 3.0), y=-0.5, spacing=1.3)
    name('MIA', 820, 96, 1.4, m('Terminal letters', '#183a6a', rough=0.4), y=0.8, spacing=1.2)
    glass_door(DOOR_X, look, w=3.0, h=2.8, frame='#c0c4c8')
    for k in range(3):
        box('Suitcase', -8 + k * 0.6, -2.4, 0.35, 0.4, 0.25, 0.7, m('Case' + str(k), ['#e2574c', '#2f6fd8', '#111111'][k], rough=0.3, coat=1), bevel=0.05)
    street(look, rng, pave='#d4d2cc', lamps=(), kerb='#e8d44a')
    return look


FRONTS = dict(club=club, events=events, court=court, police=police, yacht=yacht, home=home, mansion=mansion, island=island,
              bayfront=bayfront, worldcenter=worldcenter, designdistrict=designdistrict, edgewater=edgewater,
              grovehouse=grovehouse, birdbowl=birdbowl, speedway=speedway, jungleisland=jungleisland, frost=frost,
              vizcaya=vizcaya, venetianpool=venetianpool, umiami=umiami, loandepot=loandepot, gym=gym, crandon=crandon,
              metromover=metromover, versailles=versailles, knightcenter=knightcenter, mia=mia)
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
