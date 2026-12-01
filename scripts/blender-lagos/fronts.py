"""Lagos street fronts for Streamer Life: the entrance still at the top of each Lagos place's screen, built in Blender.

  python scripts/blender-lagos/fronts.py -- [front ...] [--preview]      # default: every front

Each front writes assets/city/sl_lagos/fronts/<place>.jpg (1800 x 1200) in the frame src/classic/places/entrance-plan.ts
expects (1200 x 800 art units, the pavement from y 446, the kerb at 600, the traffic lane at 706, the door at x 820),
and outputs/lagos/fronts.json with the box round each front's built-in name and its sky colour, which
scripts/blender-lagos/emit.py writes into src/classic/cities/sl_lagos-fronts.ts.

Every building here is Lagos's own. The frame maths and the small helpers (box, name, windows, glass_door) come from
Streamer Life's Miami fronts (scripts/blender-streamer/fronts.py); the sky, the street and the buildings are new: a pale
Harmattan-hazed sky, interlocking pavers, covered drain slabs along the kerb, black-and-yellow kerbs and solar
street lights.
"""
import json
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'blender'))
sys.path.insert(0, os.path.join(HERE, '..', 'blender-streamer'))
import bpy  # noqa: E402
import vice_entrances as E  # noqa: E402
import velour_lib as L  # noqa: E402
import waterfront_lib as V  # noqa: E402
import fronts as SF  # noqa: E402   Streamer Life's Miami fronts: helpers only

ROOT = V.ROOT
OUT = os.path.join(ROOT, 'assets', 'city', 'sl_lagos', 'fronts')
WORK = os.path.join(ROOT, 'outputs', 'lagos')
os.makedirs(OUT, exist_ok=True)
os.makedirs(WORK, exist_ok=True)
K, THETA, DOOR_X, ax, ad = E.K, E.THETA, E.DOOR_X, E.ax, E.art_depth
KERB_Y = E.KERB_Y
box, m, glow, plain, name, windows, glass_door, zr, hx = SF.box, SF.m, SF.glow, SF.plain, SF.name, SF.windows, SF.glass_door, SF.zr, SF.hx
GREEN, OCHRE, INDIGO, TERRA = '#0f8a4a', '#d9a441', '#2f3f7a', '#c4643f'
SKY_TOP = {'day': '#7FB3DC', 'golden': '#6274B4', 'night': '#140F2A'}


def sky(look):
    s = E.setup('day' if look in ('day', 'golden') else 'night')
    if look == 'golden':
        for ob in bpy.data.objects:
            if ob.type == 'LIGHT' and ob.data.type == 'SUN':
                ob.data.color = (1.0, 0.76, 0.52)
                ob.rotation_euler = (math.radians(66), 0, math.radians(-32))
        L.area('Golden fill', (0, -14, 5), (0, 0, 4), (1.0, 0.78, 0.58), 1600, size=(30, 6))
    # Lagos skies: a pale, dusty blue by day (Harmattan haze low down), peach over the Atlantic at evening, a warm
    # violet night.
    cards = {'day': ['#F6EEDF', '#E7E9E2', '#BBD7EA', '#7FB3DC'], 'golden': ['#FFE4B4', '#F9C08A', '#EB9C78', '#A08EC2', '#6274B4'],
             'night': ['#C8684A', '#6A3A6E', '#2E2252', '#1A1438', '#140F2A']}[look]
    card = E.sky_card(cards)
    card.location.y -= 0.5
    if look == 'night':
        L.area('Night fill', (0, -14, 6), (0, 0, 4), (1.0, 0.8, 0.7), 4200, size=(30, 6))
    return s


def solar_lamp(x, look):
    pole = m('Lamp pole', '#8d949b', rough=0.35, metal=0.7)
    L.cylinder('Lamp pole', (x, KERB_Y + 0.5, 3.0), 0.07, 6.0, pole, verts=12)
    box('Lamp arm', x + 0.45, KERB_Y + 0.5, 5.75, 0.9, 0.1, 0.08, pole)
    box('Lamp head', x + 0.85, KERB_Y + 0.5, 5.68, 0.55, 0.22, 0.07, glow('Lamp LED', (1.0, 0.95, 0.85), 9 if look == 'night' else 0.3))
    panel = box('Solar panel', x, KERB_Y + 0.5, 6.25, 1.2, 0.7, 0.05, m('Solar', '#1d2a44', rough=0.15, metal=0.4, coat=1.0))
    panel.rotation_euler = (math.radians(-25), 0, 0)
    if look == 'night':
        L.spot('Lamp light', (x + 0.85, KERB_Y + 0.5, 5.6), (x + 0.85, KERB_Y + 0.2, 0), (1.0, 0.92, 0.8), 900, size_deg=70, volume=False)


def street(look, rng, pave='#cfc6b8', lamps=(-10.8, 10.8), trees=(), palms=(), road=True, sand=None, drain=True, kerb=True):
    """The street in front of a Lagos place: interlocking pavers, drain slabs along the kerb, a black-and-yellow kerb,
    solar street lights, almond trees or palms."""
    night = look == 'night'
    if sand:
        L.plane('Sand', (0, (KERB_Y + 2) / 2 - 1, 0), (40, 4 - KERB_Y), V.textured('Sand', hx(sand), var=0.12, scale=18, rough=0.95, bump=0.1))
    else:
        L.plane('Pavement', (0, (KERB_Y + 2) / 2, 0), (40, 2 - KERB_Y), V.textured('Interlock', hx(pave), var=0.1, scale=16, rough=0.8, bump=0.08))
        jm = m('Paver joint', '#a59c8e', rough=0.8)
        for k in range(1, 6):
            box('Paver band', 0, KERB_Y + k * 1.0 + 0.3, 0.002, 40, 0.03, 0.003, jm)
    if drain and not sand:
        slab = m('Drain slab', '#bab3a6', rough=0.85)
        for k in range(-20, 20):
            box('Drain slab', k * 1.05 + 0.5, KERB_Y + 0.42, 0.012, 1.0, 0.56, 0.025, slab)
    if road:
        if kerb:
            yel, blk = m('Kerb yellow', '#e9c22e', rough=0.6), m('Kerb black', '#1d1d1f', rough=0.6)
            for k in range(-20, 20):
                box('Kerb', k * 1.0 + 0.5, KERB_Y + 0.04, 0.08, 1.0, 0.22, 0.16, yel if k % 2 else blk)
        L.plane('Road', (0, KERB_Y - 10, -0.02), (40, 20), V.textured('Asphalt', hx('#4a4a4f' if not night else '#202027'), var=0.14, scale=22, rough=0.85 if not night else 0.45))
        for x in range(-12, 13, 4):
            box('Dash', x, ad(770), -0.01, 2.0, 0.14, 0.01, m('Dash', '#efefe8', rough=0.6))
        if night:
            for k in range(6):
                box('Head trail', rng.uniform(-12, 12), ad(790), 0.55, rng.uniform(2, 5), 0.05, 0.06, glow('Head', (1.0, 0.95, 0.85), 12))
                box('Tail trail', rng.uniform(-12, 12), ad(796), 0.5, rng.uniform(2, 5), 0.05, 0.05, glow('Tail', (1, 0.1, 0.05), 11))
    for x in lamps:
        solar_lamp(x, look)
    leaf = m('Almond leaf', (0.09, 0.24, 0.07) if not night else (0.02, 0.06, 0.03), rough=0.8)
    bark = m('Bark', '#6b5544', rough=0.9)
    for x in trees:
        L.cylinder('Trunk', (x, -1.8, 1.5), 0.15, 3.0, bark, verts=10)
        for k in range(6):
            L.sphere('Canopy', (x + rng.uniform(-1.2, 1.2), -1.8 + rng.uniform(-0.5, 0.5), 3.6 + rng.uniform(-0.3, 0.9)), rng.uniform(0.9, 1.4), leaf, ico=True, subdiv=2)
        L.cylinder('Tree ring', (x, -1.8, 0.1), 0.6, 0.2, m('Tree ring', '#e8e2d6', rough=0.7), verts=24)
    trunk = V.textured('Palm trunk', (0.45, 0.38, 0.3), var=0.3, scale=14, stretch=(1, 1, 6), rough=0.9, bump=0.4)
    frond = m('Frond', (0.08, 0.24, 0.08) if not night else (0.02, 0.06, 0.03), rough=0.6)
    for x in palms:
        V.palm('Palm', (x, -1.2, 0), rng.uniform(8, 10), rng, None, trunk, frond, lean=(rng.uniform(-0.06, 0.06), 0), size=0.9)


def zinc(name_, colour):
    return V.textured(name_, hx(colour), var=0.1, scale=3, stretch=(8, 1, 1), rough=0.5, metal=0.5, bump=0.25)


def shutter(x, z, w, h, colour, y=-0.04):
    box('Shutter', x, y, z, w, 0.06, h, V.textured('Shutter ' + colour, hx(colour), var=0.06, scale=2, stretch=(1, 1, 20), rough=0.5, metal=0.3, bump=0.3))


def umbrella(x, y, colour, h=2.4, r=1.3):
    L.cylinder('Umbrella pole', (x, y, h / 2), 0.03, h, m('Pole', '#d8d8d8', rough=0.3, metal=0.8), verts=8)
    ob = L.cylinder('Umbrella', (x, y, h), r, 0.05, m('Umbrella ' + colour, colour, rough=0.6), verts=8)
    V.mesh_from('Umbrella cone', [(x + r * math.cos(a * math.tau / 8), y + r * math.sin(a * math.tau / 8), h) for a in range(8)] + [(x, y, h + 0.45)],
                [(i, (i + 1) % 8, 8) for i in range(8)], m('Umbrella ' + colour, colour, rough=0.6))
    return ob


def fabric_stack(x, y, n, rng):
    pal = ['#f2b705', '#2f3f7a', '#e04e2f', '#0f8a4a', '#e2558f', '#8a5cd6', '#1aa6b7', '#ff9a3c', '#f4efe6']
    for k in range(n):
        box('Bolt', x + rng.uniform(-0.03, 0.03), y, 0.9 + k * 0.1, 0.6, 0.4, 0.09, m('Bolt ' + str(k % 9), rng.choice(pal), rough=0.8))


def plant_pot(x, y, s=1.0, pot='#c4643f'):
    L.cylinder('Pot', (x, y, 0.3 * s), 0.32 * s, 0.6 * s, m('Pot ' + pot, pot, rough=0.7), verts=20)
    for k in range(5):
        L.sphere('Leaves', (x + 0.18 * s * math.cos(k * 1.3), y + 0.1 * s * math.sin(k * 1.3), 0.9 * s + 0.12 * (k % 2)), 0.3 * s, m('Leaves', (0.07, 0.22, 0.07), rough=0.8), ico=True, subdiv=2)


# ---------------------------------------------------------------------------------------------------------------
# The fronts. Each returns its look: 'day', 'golden' or 'night'.
# ---------------------------------------------------------------------------------------------------------------

def yaba(rng):
    """The Yaba Creator Loft: a 1960s print works by the railway, red brick and steel windows, a green door."""
    look = 'day'; sky(look)
    brick = V.textured('Loft brick', hx('#b0583e'), var=0.2, scale=28, stretch=(1, 1, 3), rough=0.85, bump=0.25)
    box('Print works', 0, 6, 4.6, 26, 10, 9.2, brick)
    box('Cornice', 0, -0.15, 9.1, 26, 0.5, 0.25, m('Cornice', '#e9dcc4', rough=0.6))
    steel = m('Loft steel', '#22252b', rough=0.35, metal=0.7)
    for x in (-10.0, -6.2, -2.4, 9.6):
        box('Steel window', x, -0.04, 6.4, 2.8, 0.08, 3.0, m('Loft glass', '#5f7f94', rough=0.05, coat=1.0))
        for j in range(4):
            box('Mullion', x - 1.4 + j * 0.93, -0.1, 6.4, 0.05, 0.04, 3.0, steel)
        for j in range(3):
            box('Transom', x, -0.1, 5.15 + j * 1.25, 2.8, 0.04, 0.05, steel)
        box('Sill', x, -0.16, 4.86, 3.0, 0.24, 0.08, m('Sill', '#e2d6c2', rough=0.7))
    box('Sign board', -2.2, -0.3, zr(282, -0.3), 13.6, 0.12, 1.1, m('Sign black', '#1d1f24', rough=0.5))
    name('YABA CREATOR LOFT', 490, 282, 0.72, m('Sign white', '#f6f1e6', rough=0.4), y=-0.42, spacing=1.15)
    box('Live board', -8.6, -0.1, 2.0, 1.6, 0.06, 1.1, m('Live green', GREEN, rough=0.5))
    box('Live dot', -9.15, -0.15, 2.15, 0.22, 0.03, 0.22, glow('Live dot', '#ff4b4b', 3))
    for k in range(3):
        box('Green shutter', -5.4 + k * 2.2 - 2.2, -0.04, 1.4, 2.0, 0.06, 2.8, m('Green shutter', '#1e6b46', rough=0.5, metal=0.3))
    glass_door(DOOR_X, look, w=2.2, h=2.8, frame='#1e6b46')
    box('Door hood', DOOR_X, -0.7, 3.15, 3.2, 1.4, 0.12, steel)
    plant_pot(DOOR_X - 2.0, -0.6)
    plant_pot(DOOR_X + 2.0, -0.6)
    box('Bench', -10.4, -1.0, 0.45, 2.0, 0.5, 0.08, m('Bench wood', '#8a5a32', rough=0.6))
    for dx in (-0.8, 0.8):
        box('Bench leg', -10.4 + dx, -1.0, 0.22, 0.08, 0.45, 0.44, steel)
    street(look, rng, lamps=(11.4,), trees=(-12.4,))
    return look


def balogun(rng):
    """Balogun Market: a cream market block over a row of stalls with coloured shutters, the yellow sign, umbrellas,
    and lace and ankara stacked on the tables."""
    look = 'day'; sky(look)
    box('Market block', 0, 6, 5.0, 26, 10, 10, plain('Market cream', '#efe2c8'))
    windows(-12, 12, 5.0, 9.4, 12, 2, look, rng, glass='#557286', frame='#f6efe2')
    box('Balcony', 0, -0.4, 4.2, 26, 0.8, 0.12, m('Balcony', '#d8cbb4', rough=0.7))
    box('Rail', 0, -0.78, 4.65, 26, 0.04, 0.05, m('Rail', '#6a6e74', metal=0.6))
    cols = ['#e2558f', '#2f8ce0', '#3fa36b', '#f2b705', '#e04e2f', '#8a5cd6', '#1aa6b7', '#ff9a3c']
    for k in range(10):
        x = -11.4 + k * 2.5
        if abs(x - DOOR_X) < 1.6:
            continue
        shutter(x, 1.6, 2.2, 3.0, cols[k % len(cols)])
    box('Sign', -2.2, -0.45, zr(252, -0.45), 10.4, 0.15, 1.3, m('Sign yellow', '#f2c230', rough=0.5))
    name('BALOGUN MARKET', 490, 252, 0.86, m('Sign black', '#1d1d1d', rough=0.4), y=-0.58, spacing=1.12)
    box('Gate', DOOR_X, 0.1, 1.5, 2.6, 0.2, 3.0, m('Gate dark', '#2a2622', rough=0.6))
    box('Gate arch', DOOR_X, -0.1, 3.2, 3.2, 0.3, 0.4, m('Gate arch', '#d8cbb4', rough=0.7))
    # stalls on the pavement: tables, cloth, umbrellas
    wood = m('Stall wood', '#9a7048', rough=0.8)
    for x, c in ((-9.6, '#e04e2f'), (-5.4, '#2f8ce0'), (-1.2, '#3fa36b'), (9.8, '#f2b705')):
        box('Stall table', x, -2.0, 0.42, 1.8, 0.9, 0.84, wood)
        fabric_stack(x - 0.45, -2.0, rng.randint(3, 6), rng)
        fabric_stack(x + 0.45, -2.0, rng.randint(2, 5), rng)
        umbrella(x, -2.2, c)
    street(look, rng, lamps=(), pave='#c8bda9')
    return look


def freedom(rng):
    """Freedom Park: the old Broad Street prison's laterite wall, an arched gate, the shade trees behind it."""
    look = 'golden'; sky(look)
    lat = V.textured('Laterite', hx('#b4664a'), var=0.2, scale=22, stretch=(1, 1, 2.6), rough=0.9, bump=0.3)
    box('Prison wall', 0, 0.6, 2.4, 26, 1.2, 4.8, lat)
    box('Wall cap', 0, 0.5, 4.9, 26, 1.4, 0.2, m('Cap', '#d9c3a2', rough=0.7))
    box('Gate pier L', DOOR_X - 2.0, -0.2, 2.6, 1.2, 1.4, 5.2, lat)
    box('Gate pier R', DOOR_X + 2.0, -0.2, 2.6, 1.2, 1.4, 5.2, lat)
    box('Gate lintel', DOOR_X, -0.25, 5.0, 5.5, 1.55, 0.7, lat)
    box('Gate opening', DOOR_X, 0.2, 2.35, 2.8, 0.6, 4.7, m('Gate shadow', '#3a2a1e', rough=0.9))
    for k in range(6):
        box('Cell arch', -11 + k * 2.1, -0.02, 1.8, 0.9, 0.06, 1.6, m('Arch dark', '#3a2a22', rough=0.9))
    # trees and the canopy behind the wall
    leaf = m('Big tree', (0.12, 0.3, 0.1), rough=0.8)
    for x, s in ((-9, 1.3), (-3, 1.6), (2, 1.2), (10, 1.5)):
        L.cylinder('Tree trunk', (x, 5, 4), 0.3, 8, m('Bark', '#6b5544', rough=0.9), verts=10)
        for k in range(7):
            L.sphere('Tree crown', (x + rng.uniform(-2.4, 2.4), 5 + rng.uniform(-1, 1), 8.4 + rng.uniform(-0.6, 1.6)), rng.uniform(1.6, 2.4) * s, leaf, ico=True, subdiv=2)
    V.mesh_from('Canopy', [(-6, 3, 6.2), (2, 3, 6.2), (2, 8, 5.4), (-6, 8, 5.4), (-2, 5.5, 7.6)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], m('Canopy white', '#fbfaf6', rough=0.6))
    box('Name board', -3.8, -0.1, zr(300, -0.1), 8.6, 0.15, 1.2, m('Board black', '#1d1f24', rough=0.5))
    name('FREEDOM PARK', 410, 300, 0.82, m('Gold letters', '#f2c230', rough=0.3, metal=0.4), y=-0.24, spacing=1.12)
    for k in range(3):
        L.cylinder('Drum', (-10.4 + k * 0.6, -2.4, 0.38), 0.22, 0.76, m('Drum wood', '#7a4a22', rough=0.7), verts=20)
    street(look, rng, pave='#d4bfa4', lamps=(-12.0,), trees=(9.8,))
    return look


def onikan(rng):
    """The Mobolaji Johnson Arena at Onikan: green and white fins round the stadium, the name over the turnstiles and the
    floodlights above."""
    look = 'day'; sky(look)
    white = plain('Stadium white', '#f2f1ec', rough=0.6)
    box('Stadium', 0, 7, 4.2, 28, 12, 8.4, white)
    for k in range(26):
        x = -12.5 + k * 1.0
        box('Fin', x, -0.35, 4.4, 0.35, 0.7, 7.6, m('Fin green', GREEN, rough=0.5) if k % 2 else white)
    box('Name band', -1.6, -0.9, zr(196, -0.9), 17, 0.2, 1.4, m('Band green', '#0b6e3b', rough=0.5))
    name('MOBOLAJI JOHNSON ARENA', 460, 196, 0.72, m('White letters', '#ffffff', rough=0.4), y=-1.04, spacing=1.12)
    for x in (-11, 11):
        L.cylinder('Mast', (x, 10, 8), 0.25, 16, m('Mast', '#c9ced4', metal=0.5, rough=0.4), verts=12)
        box('Lamp bank', x, 10, 16.4, 3.0, 0.4, 1.6, m('Lamps', '#f4f4ea', rough=0.3))
    for k in range(3):
        box('Turnstile', DOOR_X - 1.4 + k * 1.4, -1.2, 0.5, 0.25, 0.8, 1.0, m('Turnstile', '#2a2d33', rough=0.4, metal=0.5))
    glass_door(DOOR_X, look, w=3.0, h=2.6, frame='#0b6e3b')
    for k in range(4):
        L.cylinder('Bollard', (-9 + k * 1.6, -4.6, 0.45), 0.14, 0.9, m('Bollard', '#e9e6dc', rough=0.5), verts=12)
    box('Ticket kiosk', -3.6, -1.6, 1.3, 2.0, 1.4, 2.6, m('Kiosk', GREEN, rough=0.5))
    box('Kiosk window', -3.6, -2.32, 1.5, 1.4, 0.04, 0.8, m('Kiosk glass', '#3b5a74', rough=0.05, coat=1.0))
    street(look, rng, lamps=(-12.0,), trees=(11.2,))
    return look


def cms(rng):
    """CMS on the Marina: the old mission house in cream stone with tall arched windows, the cathedral tower beside it,
    and the BRT shelter's red and white canopy along the kerb."""
    look = 'day'; sky(look)
    stone = V.textured('Mission stone', hx('#e6dccb'), var=0.08, scale=8, rough=0.8, bump=0.12)
    box('Mission house', -3, 5, 4.0, 20, 10, 8.0, stone)
    box('Mission cornice', -3, -0.2, 8.0, 20.4, 0.6, 0.3, m('Cornice', '#cbbfa8', rough=0.7))
    glassm = m('Arch glass', '#4f6a80', rough=0.05, coat=1.0)
    trim = m('Arch trim', '#f6f0e4', rough=0.6)
    for row, z in enumerate((1.2, 4.8)):
        for k in range(7):
            x = -11.8 + k * 2.6
            box('Arch window', x, -0.04, z + 1.1, 1.2, 0.06, 2.2, glassm)
            L.cylinder('Arch head', (x, -0.05, z + 2.2), 0.6, 0.06, glassm, rot=(math.radians(90), 0, 0), verts=24)
            box('Arch trim', x, -0.08, z - 0.05, 1.5, 0.1, 0.12, trim)
    stone2 = V.textured('Tower stone', hx('#d8cfbf'), var=0.08, scale=8, rough=0.8, bump=0.12)
    box('Cathedral tower', 9.6, 1.0, 5.0, 4.0, 4.0, 10.0, stone2)
    box('Tower belfry', 9.6, -1.05, 7.6, 1.2, 0.06, 2.0, m('Belfry', '#2a2622', rough=0.6))
    L.cylinder('Belfry head', (9.6, -1.06, 8.6), 0.6, 0.06, m('Belfry', '#2a2622', rough=0.6), rot=(math.radians(90), 0, 0), verts=24)
    box('Tower door', 9.6, -1.05, 1.6, 1.8, 0.06, 3.2, m('Tower door', '#5a3a22', rough=0.6))
    red = m('BRT red', '#c43252', rough=0.45)
    for x in range(-12, 8, 3):
        L.cylinder('Shelter post', (x + 0.5, -3.4, 1.6), 0.08, 3.2, red, verts=12)
    box('Shelter roof', -2.5, -3.0, 3.25, 21, 2.2, 0.14, m('Shelter white', '#f6f5f0', rough=0.4))
    box('Shelter fascia', -2.5, -4.12, 3.0, 21, 0.1, 0.55, red)
    name('CMS', 150, zr_row(3.0, -4.2), 0.62, m('White letters', '#ffffff', rough=0.4), y=-4.2, spacing=1.15)
    name('BRT  ·  IKORODU  ·  OBALENDE  ·  LEKKI', 470, zr_row(3.0, -4.2), 0.34, m('White letters', '#ffffff', rough=0.4), y=-4.2, spacing=1.1)
    box('Bench', -6.0, -2.4, 0.45, 2.4, 0.45, 0.06, m('Steel', '#9aa0a6', metal=0.7, rough=0.35))
    for dx in (-1.0, 1.0):
        box('Bench leg', -6.0 + dx, -2.4, 0.22, 0.06, 0.4, 0.44, m('Steel', '#9aa0a6', metal=0.7))
    box('Route map', -9.5, -2.2, 1.2, 1.4, 0.05, 1.6, m('Route map', '#f2f2ee', rough=0.5))
    box('Hawker table', 4.8 + 2.6, -2.2, 0.4, 1.1, 0.6, 0.8, m('Stall wood', '#9a7048', rough=0.8))
    umbrella(4.8 + 2.6, -2.2, '#2f8ce0', h=2.3, r=1.1)
    for k in range(10):
        box('Snack', 7.0 + (k % 5) * 0.2, -2.3 + (k // 5) * 0.2, 0.9, 0.14, 0.1, 0.2, m('Snack ' + str(k % 4), ['#e04e2f', '#f2b705', '#2f8ce0', '#3fa36b'][k % 4], rough=0.4))
    glass_door(DOOR_X, look, w=2.0, h=2.8, frame='#5a3a22')
    street(look, rng, lamps=(11.8,), pave='#c9c3b6')
    return look


def zr_row(z, y):
    """The art row a height z at depth y lands on (the inverse of zr)."""
    return 446 - (z * math.cos(THETA) + y * math.sin(THETA)) / K


def banana(rng):
    """The Banana Island House: a white modern villa behind its gate wall, palms, the lagoon light on the glass."""
    look = 'golden'; sky(look)
    white = plain('Villa white', '#f6f3ec', rough=0.5)
    box('Villa low', 0, 7, 2.0, 22, 8, 4.0, white)
    box('Villa upper', -2, 8, 5.6, 16, 6, 3.2, white)
    box('Villa roof', -2, 7.6, 7.3, 18, 7.4, 0.25, m('Roof slab', '#e8e3d8', rough=0.5))
    box('Upper glass', -2, 4.96, 5.6, 14, 0.06, 2.6, m('Villa glass', '#6f8ea4', rough=0.03, coat=1.0))
    L.area('Inside glow', (-2, 5.6, 5.6), (-2, 3, 5.6), (1.0, 0.82, 0.6), 400, size=(12, 2))
    box('Wall', -3.5, 0, 1.3, 19, 0.5, 2.6, plain('Gate wall', '#ece6da'))
    box('Wall cap', -3.5, -0.05, 2.65, 19.2, 0.6, 0.1, m('Wall cap', '#cfc7b8', rough=0.6))
    wood = V.textured('Teak slats', (0.45, 0.3, 0.18), var=0.2, scale=4, stretch=(1, 1, 8), rough=0.7)
    box('Gate', DOOR_X, -0.02, 1.4, 3.6, 0.12, 2.8, wood)
    for x in (DOOR_X - 2.1, DOOR_X + 2.1):
        box('Gate pier', x, -0.05, 1.5, 0.6, 0.7, 3.0, plain('Gate wall', '#ece6da'))
        L.sphere('Pier lamp', (x, -0.05, 3.2), 0.18, glow('Pier lamp', (1.0, 0.85, 0.6), 2.0))
    box('Wood band', -5.0, -0.26, zr(352, -0.26), 12.0, 0.04, 0.9, V.textured('Teak band', (0.42, 0.28, 0.17), var=0.2, scale=4, stretch=(8, 1, 1), rough=0.7))
    name('THE BANANA ISLAND HOUSE', 400, 352, 0.5, m('Brass', '#d9b45a', rough=0.25, metal=1.0), y=-0.32, spacing=1.15)
    box('Wall R', 9.6, 0, 1.3, 6, 0.5, 2.6, plain('Gate wall', '#ece6da'))
    plant_pot(-11, -0.8, 1.2, pot='#e8e2d6')
    street(look, rng, lamps=(), palms=(-8.0, 0.8, 11.6), pave='#d9d2c4')
    return look


def link(rng):
    """The Lekki-Ikoyi Link Bridge: the white pylon and its fan of cables over the walkway, the lagoon behind."""
    look = 'golden'; sky(look)
    L.plane('Lagoon', (0, 40, -4), (200, 80), V.water('Lagoon', color=(0.05, 0.3, 0.34), rough=0.05, chop=0.18))
    py = plain('Pylon', '#f4f4f0', rough=0.4)
    for sx in (-1, 1):
        ob = box('Pylon leg', 1.5 + sx * 1.4, 3, 9, 0.9, 0.9, 26, py)
        ob.rotation_euler = (0, math.radians(-sx * 3), 0)
    box('Pylon head', 1.5, 3, 22, 4.2, 1.0, 1.6, py)
    cable = m('Cable', '#e8e8e4', rough=0.3, metal=0.6)
    for k in range(9):
        for sx in (-1, 1):
            a = (1.5, 3, 21 - k * 0.7)
            b = (1.5 + sx * (3 + k * 1.4), 0.4, 1.2)
            V.curve_tube('Cable', [a, b], 0.03, cable)
    for k in range(48):
        x = -12 + k * 0.5
        L.cylinder('Baluster', (x, 0.2, 0.55), 0.02, 1.1, m('Rail white', '#f2f2ee', metal=0.4, rough=0.4), verts=6)
    box('Handrail', 0, 0.2, 1.12, 26, 0.06, 0.06, m('Rail white', '#f2f2ee', metal=0.4, rough=0.4))
    box('Parapet', 0, 0.3, 0.15, 26, 0.4, 0.3, m('Parapet', '#e4e0d8', rough=0.7))
    for k, (x, h) in enumerate(((-11, 9), (-8, 14), (-5, 7), (8, 11), (11, 16))):
        box('Ikoyi tower', x, 60, h / 2 - 4, 3.6, 3.6, h + 4, m('Ikoyi ' + str(k), ['#e4dccd', '#a9c2d4', '#d2cbbd', '#b9cfdc', '#e4dccd'][k], rough=0.6))
    box('Road sign', -6.0, -0.5, 2.9, 8.6, 0.08, 1.1, m('Sign green', GREEN, rough=0.5))
    for x in (-9.8, -2.2):
        L.cylinder('Sign post', (x, -0.5, 1.2), 0.05, 2.4, m('Post', '#8d949b', metal=0.7), verts=10)
    name('LEKKI-IKOYI LINK BRIDGE', 300, zr_row(2.9, -0.56), 0.52, m('White letters', '#ffffff', rough=0.4), y=-0.56, spacing=1.1)
    street(look, rng, lamps=(-11.6, 11.6), pave='#cfc9be', drain=False)
    return look


def civic(rng):
    """Civic Towers: a curved blue-glass tower in Victoria Island, white bands, a glass lobby and a planted forecourt."""
    look = 'day'; sky(look)
    glassm = m('Civic glass', '#6f9cbc', rough=0.03, coat=1.0, metal=0.2)
    for k in range(9):
        a0, a1 = -0.6 + k * 0.15, -0.6 + (k + 1) * 0.15
        x0, x1 = 16 * math.sin(a0) - 1, 16 * math.sin(a1) - 1
        y0, y1 = 16 * (1 - math.cos(a0)) + 0.5, 16 * (1 - math.cos(a1)) + 0.5
        V.mesh_from('Curve glass', [(x0, y0, 0), (x1, y1, 0), (x1, y1, 22), (x0, y0, 22)], [(0, 1, 2, 3)], glassm)
        box('Curve mullion', x0, y0 - 0.05, 11, 0.12, 0.1, 22, m('Civic mullion', '#e8ecef', metal=0.6, rough=0.3))
    for z in range(4, 22, 3):
        box('Floor band', -1, 0.6, z, 20, 0.2, 0.18, m('Band white', '#f2f4f5', rough=0.4))
    box('Lobby', -1, -0.4, 1.8, 22, 0.1, 3.6, m('Lobby glass', '#b7d0de', rough=0.03, coat=1.0))
    L.area('Lobby light', (-1, 0.8, 2), (-1, -2, 2), (1.0, 0.94, 0.85), 500, size=(18, 2))
    box('Canopy', DOOR_X, -1.2, 3.4, 5.4, 2.2, 0.12, m('Canopy', '#f2f4f5', rough=0.4))
    for x in (DOOR_X - 2.5, DOOR_X + 2.5):
        L.cylinder('Canopy post', (x, -2.1, 1.7), 0.06, 3.4, m('Canopy post', '#c0c4c8', metal=0.8, rough=0.3), verts=10)
    box('Name band', -5.0, -0.6, zr(318, -0.6), 9.0, 0.15, 0.9, m('Band navy', '#1f3a5c', rough=0.5))
    name('CIVIC TOWERS', 350, 318, 0.62, m('White letters', '#ffffff', rough=0.4), y=-0.72, spacing=1.2)
    glass_door(DOOR_X, look, w=3.0, h=3.0, frame='#c0c4c8')
    for x in (-10.5, -7.5):
        box('Planter', x, -3.4, 0.4, 2.2, 1.0, 0.8, m('Planter', '#e2ded6', rough=0.6))
        for k in range(4):
            L.sphere('Shrub', (x - 0.7 + k * 0.45, -3.4, 1.1), 0.38, m('Shrub', (0.06, 0.2, 0.07), rough=0.8), ico=True, subdiv=2)
    for x in (-11.6, 11.6):
        L.cylinder('Flag pole', (x, -4.4, 4.5), 0.05, 9, m('Pole', '#c0c4c8', metal=1, rough=0.2), verts=10)
        box('Flag green', x + 0.45, -4.4, 8.4, 0.3, 0.03, 0.8, m('Flag green', '#008751', rough=0.8))
        box('Flag white', x + 0.75, -4.4, 8.4, 0.3, 0.03, 0.8, m('Flag white', '#ffffff', rough=0.8))
        box('Flag green 2', x + 1.05, -4.4, 8.4, 0.3, 0.03, 0.8, m('Flag green', '#008751', rough=0.8))
    street(look, rng, lamps=(), pave='#d8d3ca')
    return look


def quilox(rng):
    """Quilox at night: black stone and gold fins, the name in warm light, the red carpet and the rope."""
    look = 'night'; sky(look)
    stone = m('Black stone', '#1c1a20', rough=0.3, coat=0.5)
    box('Club', 0, 6, 4.5, 26, 10, 9.0, stone)
    gold = m('Gold', '#d8b04c', rough=0.25, metal=1.0)
    for k in range(25):
        x = -12 + k * 1.0
        if abs(x - DOOR_X) < 2.2:
            continue
        box('Gold fin', x, -0.25, 4.6, 0.12, 0.5, 8.4, gold)
    L.area('Fin wash', (0, -4, 0.3), (0, 0, 6), (1.0, 0.7, 0.4), 1400, size=(24, 0.5))
    box('Name panel', DOOR_X, -0.4, zr(196, -0.4), 7.4, 0.12, 1.9, m('Panel black', '#0d0c10', rough=0.4))
    name('QUILOX', 820, 196, 1.45, glow('Warm gold', '#ffd27a', 5.0), y=-0.55, spacing=1.3)
    box('Entry', DOOR_X, -0.5, 1.6, 4.0, 1.0, 3.2, m('Entry', '#0c0b0e', rough=0.4))
    glass_door(DOOR_X, look, w=2.0, h=2.7, light='#ffcf8a', frame='#d8b04c')
    box('Gold strip', DOOR_X, -1.02, 3.25, 4.0, 0.04, 0.08, glow('Gold strip', '#ffcf6a', 16))
    L.plane('Red carpet', (DOOR_X, -2.5, 0.006), (2.2, 5.0), m('Carpet', '#9e1030', rough=0.9, sheen=0.6))
    E.stanchions(DOOR_X)
    box('Valet stand', DOOR_X - 4.2, -2.8, 0.55, 0.6, 0.5, 1.1, m('Valet', '#1a1a1e', rough=0.3))
    street(look, rng, lamps=(-11.5,), pave='#8f8a84', palms=(-8.6, 11.8))
    return look


def eko(rng):
    """The Eko Convention Centre on a December night: a tall glass lobby lit gold, banners for the shows, the name band."""
    look = 'night'; sky(look)
    box('Hall', 0, 7, 5.5, 28, 12, 11, m('Hall cladding', '#3a3440', rough=0.5))
    L.area('Lobby gold', (0, 1.4, 4), (0, -2, 3), (1.0, 0.78, 0.45), 2400, size=(22, 6))
    box('Lobby back', 0, 0.3, 3.8, 24, 0.1, 7.2, glow('Lobby warm', '#c98a5a', 0.3))
    for z in (2.6, 5.0):
        box('Mezzanine', 0, 0.2, z, 24, 0.2, 0.16, m('Mezzanine', '#2a2430', rough=0.5))
        box('Mezzanine light', 0, 0.1, z - 0.12, 24, 0.1, 0.05, glow('Mezz light', '#ffd9a0', 8))
    for k in range(14):
        L.sphere('Chandelier', (-11 + k * 1.7, 0.15, 6.6), 0.12, glow('Chandelier', '#ffe2b0', 10))
    for x in range(-12, 13, 2):
        box('Mullion', x, 0.1, 3.8, 0.1, 0.12, 7.2, m('Mullion', '#c9a227', metal=0.8, rough=0.3))
    box('Name band', -1.0, -0.5, zr(150, -0.5), 18, 0.2, 1.3, m('Band gold', '#c9a227', metal=0.6, rough=0.3))
    name('EKO CONVENTION CENTRE', 470, 150, 0.74, m('Dark letters', '#1a1620', rough=0.4), y=-0.64, spacing=1.14)
    for x, (t, c) in zip((-10.6, 11.4), (('DETTY', '#0f8a4a'), ('DECEMBER', '#c23a8a'))):
        box('Banner', x, -0.8, 4.0, 1.4, 0.04, 5.0, m('Banner ' + c, c, rough=0.6))
    glass_door(DOOR_X, look, w=3.2, h=3.0, light='#ffe2b0', frame='#c9a227')
    for k in range(4):
        box('Queue barrier', -3.5 + k * 1.6, -3.4, 0.5, 1.4, 0.06, 0.9, m('Barrier', '#c9ced4', rough=0.3, metal=0.8))
    street(look, rng, lamps=(-12.0, 9.0), pave='#9d968c', palms=(-12.2,))
    return look


def landmark(rng):
    """Landmark Beach: the thatched entrance gate on the sand, palms, the teal sign and the Atlantic behind."""
    look = 'golden'; sky(look)
    L.plane('Atlantic', (0, 40, -0.4), (200, 70), V.water('Atlantic', color=(0.06, 0.32, 0.42), rough=0.05, chop=0.3))
    for k in range(3):
        box('Surf', 0, 8 + k * 3, -0.35, 60, 0.4, 0.02, m('Surf', '#f4f4ef', rough=0.6))
    L.plane('Beach', (0, 4, -0.02), (60, 8), V.textured('Beach sand', hx('#ead2a0'), var=0.1, scale=18, rough=0.95))
    thatch = V.textured('Thatch', hx('#b8955c'), var=0.3, scale=30, stretch=(1, 1, 3), rough=0.95, bump=0.5)
    wood = V.textured('Gate wood', (0.45, 0.3, 0.18), var=0.25, scale=5, stretch=(1, 1, 6), rough=0.8)
    for x in (DOOR_X - 2.4, DOOR_X + 2.4):
        L.cylinder('Gate post', (x, 0, 2.0), 0.18, 4.0, wood, verts=12)
    V.mesh_from('Gate roof', [(DOOR_X - 3.4, -1.2, 3.8), (DOOR_X + 3.4, -1.2, 3.8), (DOOR_X + 3.4, 1.2, 3.8), (DOOR_X - 3.4, 1.2, 3.8), (DOOR_X, 0, 5.6)],
                [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], thatch)
    for k, x in enumerate((-10, -6, -2)):
        for sx in (-0.8, 0.8):
            for sy in (-0.8, 0.8):
                L.cylinder('Cabana post', (x + sx, 3 + sy, 1.1), 0.06, 2.2, wood, verts=8)
        V.mesh_from('Cabana roof', [(x - 1.3, 1.7, 2.2), (x + 1.3, 1.7, 2.2), (x + 1.3, 4.3, 2.2), (x - 1.3, 4.3, 2.2), (x, 3, 3.3)],
                    [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], thatch)
    box('Sign', DOOR_X, -1.25, zr(318, -1.25), 6.6, 0.12, 0.9, m('Sign teal', '#1aa6b7', rough=0.5))
    name('LANDMARK BEACH', 820, 318, 0.56, m('White letters', '#ffffff', rough=0.4), y=-1.36, spacing=1.12)
    box('Fence', -4, 0.6, 0.6, 18, 0.06, 1.2, wood)
    box('Fence', 10.6, 0.6, 0.6, 3, 0.06, 1.2, wood)
    box('Cooler', -9.8, -3.0, 0.3, 0.8, 0.5, 0.6, m('Cooler teal', '#1aa6b7', rough=0.4))
    for k in range(3):
        L.sphere('Coconut', (-10.0 + k * 0.22, -3.0, 0.72), 0.13, m('Coconut', '#6b8a3a', rough=0.7))
    street(look, rng, lamps=(-12.0,), palms=(-12.0, 0.6, 9.6), sand='#e6cc98', drain=False)
    return look


def atlantic(rng):
    """Eko Atlantic: new glass towers on the reclaimed land, palms in planters, EKO ATLANTIC in big letters."""
    look = 'day'; sky(look)
    for k, (x, w, h, c) in enumerate(((-9.5, 6, 30, '#a9c8dc'), (-2.6, 5, 40, '#b9d4e4'), (4, 7, 26, '#9dbdd2'), (10.8, 5, 34, '#c3d9e6'))):
        box('Tower', x, 8 + (k % 2) * 3, h / 2, w, w, h, m(f'Tower {k}', c, rough=0.1, metal=0.4, coat=0.8))
        for f in range(int(h / 3)):
            box('Slab', x, 8 + (k % 2) * 3 - w / 2 - 0.01, f * 3, w + 0.05, 0.06, 0.14, m('Slab', '#eef3f5', rough=0.6))
    box('Promenade wall', 0, 1.2, 0.5, 26, 0.6, 1.0, m('Promenade', '#e2ddd2', rough=0.6))
    box('Plinth', -3.4, -0.6, 0.3, 13, 1.0, 0.6, m('Plinth', '#f2efe8', rough=0.6))
    name('EKO', 300, zr_row(1.45, -0.9), 1.6, m('Yellow letters', '#f2b705', rough=0.4), y=-0.9, spacing=1.1, extrude=0.25)
    name('ATLANTIC', 560, zr_row(1.45, -0.9), 1.6, m('Teal letters', '#1aa6b7', rough=0.4), y=-0.9, spacing=1.1, extrude=0.25)
    for x in (-11, 2.4, 8.4):
        L.cylinder('Planter', (x, -1.4, 0.35), 0.6, 0.7, m('Planter', '#e8e4dc', rough=0.6), verts=24)
    box('Info board', DOOR_X, -0.2, 1.4, 2.0, 0.12, 2.6, m('Board', '#1d2a3a', rough=0.4))
    box('Info face', DOOR_X, -0.27, 1.6, 1.7, 0.02, 1.8, glow('Info face', '#cfe6f2', 0.6))
    street(look, rng, lamps=(11.6,), palms=(-11.0, 2.4, 8.4), pave='#e2dcd0', drain=False)
    return look


def admiralty(rng):
    """Admiralty Way at golden hour: a row of grills, cafés and lounges with awnings and their neon names coming on."""
    look = 'golden'; sky(look)
    shops = [('#f3ecdf', '#d9534f', 'SUYA SPOT'), ('#e9dccb', '#2f9e6b', 'CAFÉ NEO'), ('#f6efe6', '#c9a227', 'GRILL HOUSE'), ('#dfe6e2', '#2f6fb0', 'LOUNGE 14')]
    for k, (wall, acc, label) in enumerate(shops):
        x0 = -12.5 + k * 6.25
        cx = x0 + 3.125
        box(f'Shop {k}', cx, 5, 3.6 + (k % 2) * 0.6, 6.15, 10, 7.2 + (k % 2) * 1.2, plain(f'Shop wall {k}', wall))
        windows(x0 + 0.6, x0 + 5.6, 4.6, 6.8, 3, 1, look, rng, glass='#5a6f80', frame=wall)
        if abs(cx - DOOR_X) > 2:
            box(f'Shop glass {k}', cx, -0.05, 1.4, 4.6, 0.06, 2.6, glow(f'Shop glow {k}', '#f2c48e', 0.8))
            for j in (-1.5, 0, 1.5):
                box('Shop mullion', cx + j, -0.09, 1.4, 0.06, 0.04, 2.6, m('Shop frame', '#2a2622', metal=0.5))
        aw = box(f'Awning {k}', cx, -0.7, 3.0, 5.6, 1.4, 0.06, m(f'Awning {acc}', acc, rough=0.7))
        aw.rotation_euler = (math.radians(14), 0, 0)
        box(f'Sign {k}', cx, -0.12, 3.75, 4.6, 0.08, 0.6, m('Sign dark', '#1d1f24', rough=0.5))
        L.neon_text(f'Neon {k}', label, (cx, -0.2, 3.75), 0.42, hx(acc if k != 2 else '#ffcf6a'), strength=14, tube=0.014)
    glass_door(DOOR_X, look, w=2.0, h=2.6, light='#ffe0b0', frame='#2a2622')
    box('Street sign', -10.6, -4.6, 2.9, 2.6, 0.06, 0.55, m('Street blue', '#1f4f86', rough=0.5))
    L.cylinder('Sign post', (-10.6, -4.62, 1.4), 0.04, 2.8, m('Post', '#8d949b', metal=0.7), verts=10)
    name('ADMIRALTY WAY', 70, zr_row(2.9, -4.66), 0.3, m('White letters', '#ffffff', rough=0.4), y=-4.66, spacing=1.1)
    box('Suya grill', -7.4, -2.6, 0.45, 1.4, 0.6, 0.9, m('Grill', '#2a2a2e', metal=0.5, rough=0.5))
    box('Coals', -7.4, -2.6, 0.92, 1.3, 0.5, 0.03, glow('Coals', '#ff6a2a', 4))
    L.point('Coal glow', (-7.4, -2.6, 1.2), (1, 0.5, 0.2), 60, radius=0.3)
    for k in range(3):
        L.cylinder('Table', (-2.2 + k * 2.0, -2.4, 0.37), 0.4, 0.04, m('Table white', '#f4efe6', rough=0.4), verts=24).location.z = 0.74
        L.cylinder('Table leg', (-2.2 + k * 2.0, -2.4, 0.37), 0.04, 0.74, m('Leg', '#2a2d33', metal=0.6), verts=8)
    L.area('Street warm', (0, -6, 4), (0, 0, 1), (1.0, 0.75, 0.5), 900, size=(24, 2))
    street(look, rng, lamps=(11.6,), palms=(), trees=(), pave='#cdc3b4')
    return look


def nike(rng):
    """Nike Art Gallery in Lekki: a four-storey ochre house of art, adire indigo panels, carved doors and figures."""
    look = 'day'; sky(look)
    ochre = plain('Gallery ochre', '#d9a441', rough=0.8)
    box('Gallery', 0, 6, 4.8, 26, 10, 9.6, ochre)
    adire = m('Adire indigo', '#2f3f7a', rough=0.85)
    rings = m('Adire white', '#e9e2d0', rough=0.85)
    for x in (-10.6, -7.4, -4.2, 9.8):
        box('Adire panel', x, -0.05, 5.6, 2.2, 0.06, 5.2, adire)
        for r in range(5):
            for c in range(2):
                L.cylinder('Adire ring', (x - 0.5 + c * 1.0, -0.1, 3.6 + r * 1.0), 0.3, 0.02, rings, rot=(math.radians(90), 0, 0), verts=24)
                L.cylinder('Adire hole', (x - 0.5 + c * 1.0, -0.11, 3.6 + r * 1.0), 0.22, 0.02, adire, rot=(math.radians(90), 0, 0), verts=24)
    box('Roof trim', 0, -0.2, 9.5, 26, 0.6, 0.3, m('Trim terracotta', TERRA, rough=0.7))
    box('Name board', -1.6, -0.35, zr(300, -0.35), 10.6, 0.12, 1.0, m('Board dark', '#2a1c12', rough=0.5))
    name('NIKE ART GALLERY', 470, 300, 0.7, m('Ochre letters', '#f2c66a', rough=0.4, metal=0.3), y=-0.47, spacing=1.15)
    carve = V.textured('Carved door', (0.32, 0.2, 0.1), var=0.4, scale=10, stretch=(1, 1, 4), rough=0.7, bump=0.6)
    box('Door frame', DOOR_X, -0.12, 1.65, 3.0, 0.2, 3.3, m('Door frame', '#2a1c12', rough=0.6))
    box('Carved door', DOOR_X, -0.2, 1.5, 2.4, 0.08, 3.0, carve)
    for x in (DOOR_X - 2.4, DOOR_X + 2.4):
        L.cylinder('Figure', (x, -0.8, 1.1), 0.22, 1.6, carve, verts=16)
        L.sphere('Figure head', (x, -0.8, 2.15), 0.2, carve)
    box('Plinth', -1.0, -1.6, 0.4, 1.0, 1.0, 0.8, m('Plinth', '#f2ede2', rough=0.7))
    L.cylinder('Sculpture', (-1.0, -1.6, 1.4), 0.2, 1.2, carve, verts=12)
    street(look, rng, lamps=(-12.0,), trees=(11.6,), pave='#d3c5ac')
    return look


def lcc(rng):
    """The Lekki Conservation Centre: a timber gatehouse with a thatched roof at the forest's edge, the trees tall
    behind it and the canopy walk's first platform in them."""
    look = 'day'; sky(look)
    rng2 = random.Random(5)
    for k in range(30):
        x = rng2.uniform(-14, 14)
        y = rng2.uniform(2.5, 9)
        h = rng2.uniform(3.5, 6.5)
        L.cylinder('Forest trunk', (x, y, h / 2), 0.3, h, m('Forest bark', '#5a4636', rough=0.9), verts=10)
        for j in range(5):
            L.sphere('Forest crown', (x + rng2.uniform(-1.8, 1.8), y + rng2.uniform(-1, 1), h + rng2.uniform(-1.5, 1)), rng2.uniform(1.2, 2.0),
                     m('Forest leaf ' + str(k % 3), [(0.1, 0.28, 0.09), (0.12, 0.32, 0.1), (0.08, 0.24, 0.08)][k % 3], rough=0.8), ico=True, subdiv=2)
    wood = V.textured('Gate timber', (0.42, 0.28, 0.16), var=0.25, scale=5, stretch=(1, 1, 6), rough=0.8)
    thatch = V.textured('Thatch', hx('#b8955c'), var=0.3, scale=30, stretch=(1, 1, 3), rough=0.95, bump=0.5)
    box('Gatehouse', -3.0, 2.0, 1.6, 10, 4, 3.2, wood)
    V.mesh_from('Gatehouse roof', [(-8.6, -0.6, 3.2), (2.6, -0.6, 3.2), (2.6, 4.6, 3.2), (-8.6, 4.6, 3.2), (-3.0, 2.0, 5.6)],
                [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], thatch)
    for x in (DOOR_X - 2.2, DOOR_X + 2.2):
        L.cylinder('Gate post', (x, 0, 2.2), 0.2, 4.4, wood, verts=12)
    box('Gate beam', DOOR_X, 0, 4.3, 5.4, 0.4, 0.4, wood)
    box('Sign', -3.0, -0.2, zr(330, -0.2), 9.4, 0.12, 0.9, m('Sign green', GREEN, rough=0.5))
    name('LEKKI CONSERVATION CENTRE', 450, 330, 0.48, m('White letters', '#ffffff', rough=0.4), y=-0.3, spacing=1.12)
    box('Ticket window', -6.0, -0.02, 1.5, 1.6, 0.04, 1.0, m('Ticket glass', '#3b5a74', rough=0.05, coat=1.0))
    box('Platform', 8, 5, 3.4, 5, 3, 0.25, wood)
    for x in (5.8, 10.2):
        L.cylinder('Platform post', (x, 5, 1.7), 0.14, 3.4, wood, verts=10)
    box('Walkway', 2.5, 5.5, 3.45, 6, 0.9, 0.12, wood)
    street(look, rng, lamps=(), trees=(-11.0,), pave='#c9bea6', kerb=False)
    return look


def home(rng):
    """Your Lekki flat: a white three-storey block in Lekki Phase 1 with balconies, a black gate, the generator house."""
    look = 'day'; sky(look)
    white = plain('Flats white', '#f2eee6', rough=0.6)
    box('Flats', -1, 7, 4.8, 22, 10, 9.6, white)
    for z in (3.6, 6.8):
        box('Balcony slab', -1, -0.6, z, 22, 1.4, 0.18, m('Slab', '#e2ddd2', rough=0.6))
        for x in range(-11, 10):
            L.cylinder('Baluster', (x + 0.5, -1.25, z + 0.55), 0.025, 1.0, m('Rail black', '#1d1f24', metal=0.6), verts=6)
        box('Balcony rail', -1, -1.25, z + 1.06, 22, 0.05, 0.05, m('Rail black', '#1d1f24', metal=0.6))
    windows(-11.5, 9.5, 4.2, 9.2, 7, 2, look, rng, glass='#5d7f96', frame='#f2eee6')
    box('Roof', -1, 6.4, 9.75, 23, 11, 0.3, m('Roof edge', TERRA, rough=0.7))
    box('Gate wall', -2, -0.1, 1.0, 20, 0.4, 2.0, plain('Wall cream', '#e6dccb'))
    box('Gate', DOOR_X, -0.15, 1.15, 3.4, 0.08, 2.3, m('Gate black', '#1d1f24', metal=0.6, rough=0.4))
    for j in range(8):
        box('Gate bar', DOOR_X - 1.5 + j * 0.43, -0.2, 1.15, 0.05, 0.05, 2.2, m('Gate black', '#1d1f24', metal=0.6, rough=0.4))
    box('Generator house', 10.4, 1.4, 1.2, 3.0, 2.6, 2.4, plain('Gen house', '#d9cfbe'))
    box('Generator', 10.4, 0.0, 0.6, 1.6, 0.8, 1.2, m('Generator', '#d8b22e', rough=0.5))
    box('Water tank stand', 9.6, 6.0, 10.6, 1.6, 1.6, 1.4, m('Stand', '#8d949b', metal=0.6))
    L.cylinder('Water tank', (9.6, 6.0, 12.0), 0.8, 1.6, m('Tank', '#1f2328', rough=0.5), verts=20)
    plant_pot(-11.2, -0.8, 1.1)
    street(look, rng, lamps=(-12.0,), trees=(-6.0,), pave='#d5cdbf')
    return look


FRONTS = {'lg-yaba': yaba, 'lg-balogun': balogun, 'lg-freedom': freedom, 'lg-onikan': onikan, 'lg-cms': cms,
          'lg-banana': banana, 'lg-link': link, 'lg-civic': civic, 'lg-quilox': quilox, 'lg-eko': eko,
          'lg-landmark': landmark, 'lg-atlantic': atlantic, 'lg-admiralty': admiralty, 'lg-nike': nike, 'lg-lcc': lcc,
          'home': home}


def render(front, preview):
    SF.SIGNS.clear()
    rng = random.Random(sum(map(ord, front)) * 37)
    look = FRONTS[front](rng)
    s = bpy.context.scene
    s.cycles.samples = int(os.environ.get('SAMPLES', '24' if preview else '64'))
    if preview:
        s.render.resolution_percentage = 50
    png = os.path.join(WORK, f'front-{front}.png')
    img = L.render(png)
    img = L.bloom(img, threshold=0.82, radius=12, strength=0.45)
    from PIL import Image
    import numpy as np
    out = Image.fromarray((np.clip(img[..., :3], 0, 1) * 255 + .5).astype(np.uint8))
    if preview:
        out.save(os.path.join(WORK, f'front-{front}-preview.jpg'), quality=85)
    else:
        out.resize((1800, 1200)).save(os.path.join(OUT, f'{front}.jpg'), quality=86, optimize=True)
    S = SF.SIGNS
    xs = [b[0] for b in S] + [b[1] for b in S]
    ys = [b[2] for b in S] + [b[3] for b in S]
    sign = [max(0, min(xs)), min(1200, max(xs)), max(0, min(ys)), max(ys)] if S else None
    return {'sign': sign, 'sky': SKY_TOP[look], 'look': look}


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    preview = '--preview' in argv
    names = [a for a in argv if not a.startswith('--')] or list(FRONTS)
    jpath = os.path.join(WORK, 'fronts.json')
    data = json.load(open(jpath)) if os.path.exists(jpath) else {}
    for n in names:
        data[n] = render(n, preview)
        json.dump(data, open(jpath, 'w'), indent=1)
        print('FRONT', n, json.dumps(data[n]), flush=True)
