"""The Realms' extra rooms: every scene the old Popstar and Going Live rooms used to play in (red carpets, studios,
offices, clubs, cells, kitchens, pools ...) now has a medieval room of its own, and src/realm-rooms.mjs sends each old
room id to one of these or to a place's own room. Same kit, camera, look and layer format as rooms.py.

    /tmp/bpyenv/bin/python scripts/blender-fantasy-world/realm_rooms.py -- [procession royalbox ...]
    (or inside Blender: Blender -b --python scripts/blender-fantasy-world/realm_rooms.py -- procession)

People are only ever the cast's silhouettes (placekit.silhouette and crowd), packed into crowds where there is one.
No real brands, no sponsor boards, no sigils of real houses.
"""
import os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from placekit import *          # noqa: F401,F403,E402
from roomkit import boolean_cut  # noqa: E402
from rooms import fill, fresh, interior, golden_out   # noqa: E402

RED, BLUE, GREEN, OCHRE = '#8a1e1e', '#1e3a7a', '#1e5a3a', '#b08a1e'


def pennants(y, x0, x1, z, n, seed=1):
    """A string of small cloth pennants hung between two points."""
    rnd = random.Random(seed)
    o = [rod('Pennant line', (x0, y, z), (x1, y, z), 0.01, mat_plain('line', '#2a2018'))]
    for k in range(n):
        x = x0 + (x1 - x0) * (k + 0.5) / n
        c = rnd.choice((RED, BLUE, GREEN, OCHRE, '#e8d8b0'))
        o.append(mesh(f'Pennant {y}-{k}', [(x - 0.18, y, z), (x + 0.18, y, z), (x, y, z - 0.45)], [(0, 1, 2)], cloth(f'pn-{c}', c)))
    return o


def barrier(name, x0, x1, y, wood):
    """A low wooden rail on posts, the kind the crowd leans on at a tourney or a procession."""
    o = [box(name + ' rail', (x1 - x0, 0.1, 0.1), ((x0 + x1) / 2, y, 1.0), wood), box(name + ' rail low', (x1 - x0, 0.08, 0.08), ((x0 + x1) / 2, y, 0.5), wood)]
    x = x0
    while x <= x1 + 1e-6:
        o.append(box(name + f' post {x:.1f}', (0.12, 0.12, 1.1), (x, y, 0), wood))
        x += 1.6
    return o


def doorway(x, w, h, y, beyond='#f2d0a0', strength=1.2):
    """Cut a real opening in the back wall at depth y, with a bright day sky behind it to see through to."""
    cutter = box('Door cutter', (w, 1.2, h), (x, y + 0.2, -0.01))
    boolean_cut(bpy.data.objects['Back wall'], cutter)
    plane('Beyond sky', (w * 6, h * 4), (x, y + 6, h), mat_emit('beyond-sky', beyond, strength), rot=(90, 0, 0))
    sun_light('Day', (50, 0, 160), 3.0, hexrgb('#ffd8a8'))


def brazier(name, x, y, power=160):
    ir = iron()
    o = [cyl(name + ' leg', 0.05, 0.9, (x, y, 0), ir, verts=8), cyl(name + ' bowl', 0.32, 0.25, (x, y, 0.9), ir, verts=20, r2=0.42)]
    o += flame(name + ' fire', x, y, 1.12, 1.2, power)
    return o


# ======================================================================= the Processional Way up to the Red Keep
@fresh
def build_procession():
    room = golden_out('fw-procession', 16)
    room.floor_catcher(plane('Floor', (60, 60), (0, 26, 0), cobbles('pw-cobbles', '#8a7e6e', '#6e6456')))
    rnd = random.Random(31)
    # petals strewn down the middle of the road instead of any carpet
    for k in range(420):
        y = rnd.uniform(2, 15); x = rnd.uniform(-1.0, 1.0) * (0.9 + y * 0.03)
        plane(f'Petal {k}', (0.07, 0.05), (x, y, 0.005), cloth('pw-petal' + str(k % 3), ('#c83a3a', '#e8c8a0', '#d87a8a')[k % 3]), rot=(0, 0, rnd.uniform(0, 180)))
    rs = stone('pw-keep', '#b87a5a', '#9a6248')
    # the gatehouse of the Red Keep at the top of the road: two towers, the arch and the raised portcullis
    for sx in (-1, 1):
        tower(f'Gate tower {sx}', sx * 4.2, 19, 1.8, 11, rs, mat_plain('pw-roof', '#5a2a1e', rough=0.8), 3.0)
    box('Gate wall', (6.6, 1.6, 8.0), (0, 19, 3.6), rs)
    box('Gate arch', (2.8, 1.8, 3.6), (0, 18.9, 0), mat_plain('pw-arch', '#1e140e', rough=0.9))
    for sx in (-1, 1):
        box(f'Gate jamb {sx}', (1.2, 1.6, 3.7), (sx * 2.0, 19, 0), rs)
    for k in range(8):
        box(f'Portcullis {k}', (0.08, 0.1, 1.2), (-1.2 + k * 0.34, 18.15, 3.0), iron())
    crenellations('Gate battlements', 18.2, -3.3, 3.3, 11.6, rs)
    wall('Curtain wall', 20, -60, -5, 9, rs); wall('Curtain wall r', 20, 5, 60, 9, rs)
    crenellations('Battlements l', 19.8, -40, -5, 9, rs); crenellations('Battlements r', 19.8, 5, 40, 9, rs)
    for x in (-2.0, 2.0):
        banner(f'Gate banner {x}', x * 1.6, 18.1, 10.5, 1.2, 4.2, (RED, BLUE)[x > 0], GOLD, ('crescent', 'star')[x > 0], GOLD)
    # the crowd packed behind rails down both sides of the road, waving banners and torches
    wood = mat_wood('pw-wood', '#6a4626', '#3a2614')
    for sx in (-1, 1):
        for k in range(5):
            y = 7 + k * 2.4
            box(f'Rail {sx}-{k}', (0.1, 2.4, 0.1), (sx * (2.2 + y * 0.02), y, 1.0), wood)
            box(f'Post {sx}-{k}', (0.12, 0.12, 1.1), (sx * (2.2 + y * 0.02), y - 1.2, 0), wood)
    for sx in (-1, 1):
        for k in range(14):
            y = 6.5 + k * 0.85
            x0 = sx * (2.55 + y * 0.02)
            for j in range(4):
                silhouette(f'Crowd {sx}-{k}-{j}', x0 + sx * (j * 0.5 + rnd.uniform(0, 0.2)), y + rnd.uniform(-0.2, 0.2), 1.72 * rnd.uniform(0.92, 1.05),
                           rnd.choices(('stand', 'cheer', 'clap', 'film', 'dance'), (3, 4, 2, 3, 1))[0], rnd)
    for k in range(6):
        y = 6 + k * 2.6
        for sx in (-1, 1):
            x = sx * (2.3 + y * 0.02)
            rod(f'Way pole {sx}-{k}', (x, y, 0), (x, y, 4.2), 0.04, wood)
            mesh(f'Way pennant {sx}-{k}', [(x, y, 4.1), (x - sx * 0.9, y, 3.8), (x, y, 3.5)], [(0, 1, 2)], cloth(f'pw-pen{k % 3}', (RED, OCHRE, BLUE)[k % 3]))
    room.prop('Banner pole', banner('Herald banner', -3.4, 5.2, 3.6, 0.9, 2.2, RED, GOLD, 'crescent', GOLD) + [cyl('Herald pole', 0.05, 3.7, (-3.4, 5.22, 0), wood, verts=12)])
    room.prop('Torch stand', brazier('Way brazier', 3.6, 5.4, 140))
    return room, 'golden'


# ======================================================================= the royal stand at the Tourney Grounds
@fresh
def build_royalbox():
    room = golden_out('fw-royalbox', 12)
    room.floor_catcher(plane('Floor', (60, 60), (0, 26, 0), grass('rb-grass', '#7a8a3e', '#5e6e2c')))
    plane('Lists', (40, 4), (0, 6.5, 0.01), mat_textured('rb-sand', '#c8a878', '#a88a5a', 6, 0.9))
    wood = mat_wood('rb-wood', '#7a5230', '#46301a')
    # the dais: draped front, steps, two thrones under a crimson canopy
    box('Dais', (7, 3, 1.4), (0, 11, 0), wood)
    box('Dais drape', (7.1, 0.05, 1.4), (0, 9.48, 0), cloth('rb-drape', RED))
    for k in range(7):
        box(f'Drape stripe {k}', (0.2, 0.06, 1.4), (-3 + k, 9.46, 0), cloth('rb-gold', OCHRE))
    for k in range(3):
        box(f'Dais step {k}', (2.4, 0.4, 0.45 * (k + 1)), (0, 9.2 - (2 - k) * 0.4 + 0.2, 0), wood)
    throne('King throne', -0.8, 11.6, RED, True, 2.2); throne('Queen throne', 0.8, 11.6, '#3a2a5a', True, 2.0)
    for x in (-3.4, 3.4):
        cyl(f'Canopy post {x}', 0.1, 5, (x, 10.2, 1.4), wood, verts=12)
    box('Canopy', (7.4, 3.4, 0.12), (0, 11.2, 6.3), cloth('rb-canopy', RED))
    box('Valance', (7.4, 0.05, 0.6), (0, 9.5, 5.8), cloth('rb-valance', OCHRE))
    banner('King banner', 0, 12.4, 6.1, 1.6, 3.4, RED, GOLD, 'sun', GOLD)
    silhouette('King', -0.8, 11.45, 1.8, 'stand', z=1.4, seated=True); silhouette('Queen', 0.8, 11.45, 1.7, 'stand', z=1.4, seated=True)
    for x in (-2.6, 2.6):
        silhouette(f'Guard {x}', x, 10.4, 1.85, 'stand', z=1.4)
    # packed stands either side of the box
    for side, x0, x1 in ((-1, -22, -4.2), (1, 4.2, 22)):
        for r in range(5):
            box(f'Stand {side}-{r}', (x1 - x0, 1.0, 0.5 + r * 0.6), ((x0 + x1) / 2, 11 + r, 0), wood)
            crowd(f'Stand crowd {side}-{r}', x0 + 0.2, x1 - 0.2, 11.15 + r, z=0.5 + r * 0.6, h=1.3, step=0.34, seed=60 + r * 2 + side, weights=(3, 4, 3, 2, 1))
        box(f'Stand roof {side}', (x1 - x0, 6, 0.1), ((x0 + x1) / 2, 13, 4.9), cloth(f'rb-roof{side}', (BLUE, GREEN)[side > 0]))
    peaks('Far hills', 120, -120, 120, 0, 20, 5, seed=11, snowline=2.0, rock_c=('#7a8a5a', '#5e6e44'))
    room.prop("Herald's lectern", [box('Lectern', (0.6, 0.5, 1.1), (-3.6, 5.6, 0), wood), box('Lectern top', (0.7, 0.55, 0.06), (-3.6, 5.6, 1.1), wood, rot=(-15, 0, 0)),
                                   box('Scroll', (0.5, 0.3, 0.02), (-3.6, 5.6, 1.16), mat_plain('rb-parch', PARCH), rot=(-15, 0, 0))]
              + banner('Lectern banner', -3.6, 5.32, 1.05, 0.55, 0.8, RED, GOLD, 'star', GOLD))
    room.prop('Brazier', brazier('Box brazier', 3.8, 5.8, 150))
    return room, 'golden'


# ======================================================================= a knight's pavilion at the Tourney Grounds
@fresh
def build_pavilion():
    canvas = mat_textured('pv-canvas', '#e8d8b0', '#cdbb92', 8, 0.9)
    stripe = cloth('pv-stripe', BLUE)
    room = interior('fw-pavilion', 7, 10, 3.6, canvas, mat_textured('pv-rushes', '#a8925e', '#8a7444', 10, 0.95), world='#1a1410')
    for k in range(-5, 6):
        if not 0.4 < k < 2.8:
            box(f'Stripe {k}', (0.5, 0.05, 3.6), (k * 1.0, 6.93, 0), stripe)
    # the door flap tied back: the lists and a packed stand beyond, bright in the sun
    doorway(1.6, 1.8, 2.5, 7.0)
    for sx in (-1, 1):
        mesh(f'Flap {sx}', [(1.6 + sx * 0.9, 6.9, 0), (1.6 + sx * 1.3, 6.9, 0), (1.6 + sx * 0.9, 6.9, 2.5)], [(0, 1, 2)], stripe)
    plane('Beyond ground', (12, 10), (1.6, 12, 0.0), grass('pv-grass', '#8a9a4e', '#6e7e3c'))
    for r in range(3):
        box(f'Beyond stand {r}', (8, 1.0, 0.5 + r * 0.6), (1.6, 11 + r, 0), mat_wood('pv-stand', '#7a5230', '#46301a'))
        crowd(f'Beyond crowd {r}', -2.4, 5.6, 11.15 + r, z=0.5 + r * 0.6, h=1.3, step=0.34, seed=71 + r, weights=(3, 4, 2, 2, 1))
    wood = mat_wood('pv-wood', '#6a4626', '#3a2614')
    cyl('Centre pole', 0.09, 3.6, (0, 5.4, 0), wood, verts=12)
    beams(0, 7, 3.3, -5, 5, 1.6, wood, 0.12)
    rnd = random.Random(33)
    # a cot, a chest, the knight's shield and helm on the back wall, a candle
    box('Cot', (0.9, 2.0, 0.45), (-3.0, 5.4, 0), wood); box('Cot fur', (0.92, 1.6, 0.08), (-3.0, 5.3, 0.45), mat_textured('pv-fur', '#6a5a4a', '#4a3e32', 30, 0.95))
    shield('Wall shield', -1.0, 6.85, 1.7, 0.42, RED, GOLD, 'chevron')
    sphere('Wall helm', 0.2, (-1.8, 6.8, 1.9), iron(), scale=(1, 1, 1.2), segs=16)
    lantern('Pole lantern', 0.0, 5.3, 2.4, 70)
    table = trestle_table('Map table', 3.6, 5.6, 1.4, 0.8) + candle('Map candle', 3.3, 5.6, 0.78, 0.15, 25) + [box('Map', (0.8, 0.5, 0.01), (3.7, 5.6, 0.79), mat_plain('pv-map', PARCH))]
    room.prop('Writing table', table)
    ir = iron()
    stand = [cyl('Stand post', 0.04, 1.7, (-3.6, 5.0, 0), wood, verts=8), box('Stand foot', (0.6, 0.6, 0.06), (-3.6, 5.0, 0), wood),
             box('Breastplate', (0.55, 0.3, 0.7), (-3.6, 5.0, 1.0), ir, bev=0.08), sphere('Stand helm', 0.17, (-3.6, 5.0, 1.65), ir, scale=(1, 1, 1.25), segs=16),
             box('Pauldron l', (0.25, 0.3, 0.18), (-3.9, 5.0, 1.55), ir, bev=0.06), box('Pauldron r', (0.25, 0.3, 0.18), (-3.3, 5.0, 1.55), ir, bev=0.06)]
    room.prop('Armour stand', stand + chest('Armour chest', -3.0, 5.4))
    fill(260, '#ffd0a0')
    return room, 'torch'


# ======================================================================= the feast hall of the Red Keep
@fresh
def build_feasthall():
    gs = stone('fh-stone', '#8a6e5a', '#6e5646')
    room = interior('fw-feasthall', 16, 16, 8, gs, flags('fh-flags', '#7a6a5a', '#625446'), world='#1a120c')
    rnd = random.Random(34)
    beams(0, 16, 7.4, -8, 8, 2.0)
    # the high table on its dais at the far end, a great hearth behind it, banners
    box('High dais', (10, 2.0, 0.5), (0, 14.4, 0), mat_wood('fh-dais', '#5a3a20', '#2e1c0e'))
    hearth('Great hearth', 0, 16, 3.0, 2.2, power=1300)
    trestle_table('High table', 0, 14.0, 7.0)
    for k in range(-3, 4):
        if k:
            silhouette(f'High seat {k}', k * 0.95, 14.6, 1.75, 'stand', z=0.5, seated=True)
    tableware('High ware', 0, 14.0, 0.78 + 0.5, 6.4, rnd, 10)
    for x, c in ((-5, RED), (-2.6, OCHRE), (2.6, OCHRE), (5, BLUE)):
        banner(f'Hall banner {x}', x, 15.9, 6.6, 1.1, 3.4, c, GOLD if c != OCHRE else RED, 'star', GOLD)
    for x in (-6.8, 6.8):
        torch(f'Torch {x}', x, 15.98, 2.8, 140)
    for x in (-3.6, 3.6):
        for y in (8.0, 11.5):
            lantern(f'Hall lantern {x}{y}', x, y, 3.6, 90)
    # two long tables running down the hall, packed with feasting silhouettes either side
    for x in (-3.6, 3.6):
        for y0 in (7.0, 10.0):
            trestle_table(f'Long table {x}{y0}', x, y0 + 1.2, 1.0, 3.0)
        for y in [7 + k * 0.55 for k in range(11)]:
            for sx in (-1, 1):
                figure(f'Diner {x}-{y:.2f}-{sx}', x + sx * 0.75, y, 1.72 * rnd.uniform(0.94, 1.04), seated=True)
        for k in range(8):
            candle(f'Hall candle {x}{k}', x, 7.4 + k * 0.8, 0.78, 0.14, 12)
    near = trestle_table('Near table', -4.2, 5.2, 2.4, 0.9) + tableware('Near ware', -4.2, 5.2, 0.78, 2.0, rnd, 6)
    near += [sphere('Roast', 0.22, (-4.4, 5.2, 0.92), mat_plain('fh-roast', '#7a3a1a', rough=0.4, coat=0.5), scale=(1.4, 1, 0.8), segs=16)]
    near += candelabrum('Near candelabrum', -3.5, 5.2, 0.78)
    room.prop('Feast table', near)
    room.prop('Wine barrels', barrel('Wine 1', 4.2, 5.8) + barrel('Wine 2', 4.9, 6.1) + barrel('Wine 3', 4.5, 5.95, 0.9, 0.8, 0.3))
    fill(380)
    return room, 'torch'


# ======================================================================= the black cells under the Red Keep
@fresh
def build_dungeon():
    gs = stone('dg-stone', '#5e564c', '#48423a', size=0.5)
    room = interior('fw-dungeon', 7, 9, 3.4, gs, flags('dg-flags', '#4e4840', '#3a352f'), gs, world='#08080a', strength=0.08)
    rnd = random.Random(35)
    ir = iron()
    # a barred cell at the back with straw and chains, a high slit window with a cold shaft of light
    for k in range(16):
        cyl(f'Bar {k}', 0.03, 3.4, (-2.4 + k * 0.3, 5.6, 0), ir, verts=8)
    box('Bar rail top', (4.8, 0.08, 0.08), (0, 5.6, 2.4), ir); box('Bar rail low', (4.8, 0.08, 0.08), (0, 5.6, 0.2), ir)
    box('Slit window', (0.25, 0.1, 0.7), (1.2, 6.95, 2.4), lit('dg-moon', '#a8b8d8', 3.0))
    area_light('Moon shaft', (1.2, 6.8, 2.6), (0.3, 0.6), 120, hexrgb('#a8b8d8'), rot=(-50, 0, 0))
    plane('Straw', (2.0, 1.2), (-1.0, 6.3, 0.01), mat_textured('dg-straw', '#a8925e', '#7a6a3e', 20, 0.95))
    for x in (-2.0, 0.6):
        for k in range(5):
            sphere(f'Chain {x}{k}', 0.035, (x, 6.95, 2.0 - k * 0.1), ir, scale=(1, 0.4, 1.4), segs=8)
    figure('Prisoner', -0.8, 6.4, 1.7, seated=True)
    torch('Cell torch', -3.8, 6.98, 2.2, 160); torch('Cell torch r', 3.0, 6.98, 2.2, 160)
    T = [box('Stool', (0.4, 0.4, 0.45), (-3.4, 4.6, 0), mat_wood('dg-stool', '#4a3020', '#26170a')),
         cyl('Bucket', 0.2, 0.35, (-2.8, 4.9, 0), mat_wood('dg-bucket', '#5a3a20', '#2e1c0e'), verts=16, r2=0.17)]
    room.prop("Gaoler's stool", T + lantern('Floor lantern', -3.9, 4.6, 0.0, 50, hang=False))
    room.prop('Key board', [box('Key board', (0.8, 0.06, 0.6), (3.6, 5.6, 1.4), mat_wood('dg-board', '#4a3020', '#26170a'))] +
              [cyl(f'Key {k}', 0.04, 0.22, (3.35 + k * 0.17, 5.55, 1.35), brass(), verts=8) for k in range(4)] +
              [box('Water butt', (0.6, 0.6, 0.8), (3.8, 5.2, 0), mat_wood('dg-butt', '#5a3a20', '#2e1c0e'))])
    fill(650, '#ffb878')
    point_light('Cell glow', (0.0, 4.0, 2.6), 160, hexrgb('#ffb070'), radius=0.4)
    return room, 'torch'


# ======================================================================= the steps of the Red Keep
@fresh
def build_keepsteps():
    room = golden_out('fw-keepsteps', 14)
    rs = stone('ks-stone', '#b87a5a', '#9a6248')
    room.floor_catcher(plane('Floor', (60, 60), (0, 26, 0), cobbles('ks-yard', '#8a7e6e', '#6e6456')))
    for k in range(9):
        box(f'Step {k}', (9 - k * 0.3, 0.5, 0.22 * (k + 1)), (0, 13 + k * 0.5, 0), stone('ks-step', '#c8a088', '#a88268'))
    box('Keep wall', (60, 2, 18), (0, 18.5, 0), rs)
    box('Great door', (3.2, 0.2, 4.4), (0, 17.45, 2.0), mat_wood('ks-door', '#5a2e1a', '#2e160a'))
    box('Door arch', (4.0, 0.3, 0.6), (0, 17.4, 6.4), rs)
    for x in (-7, -4.0, 4.0, 7):
        arch_window(f'Keep window {x}', x, 17.45, 6.0, 1.1, 2.4, lit('ks-glass', '#ffd8a0', 1.2))
    crenellations('Keep battlements', 17.6, -30, 30, 18, rs)
    for x in (-3.2, 3.2):
        banner(f'Keep banner {x}', x, 17.35, 8.4, 1.4, 4.6, RED, GOLD, 'sun', GOLD)
    for x in (-2.2, 2.2):
        silhouette(f'Gold cloak {x}', x, 16.8, 1.85, 'stand', z=2.0)
    # the crowd gathered at the foot of the steps on both sides, banners and torches up
    crowd('Crowd l', -16, -2.9, 9.6, h=1.72, step=0.4, rows=6, row_step=0.6, seed=81, weights=(3, 3, 2, 3, 1))
    crowd('Crowd r', 2.9, 16, 9.6, h=1.72, step=0.4, rows=6, row_step=0.6, seed=82, weights=(3, 3, 2, 3, 1))
    room.prop('Brazier left', brazier('Brazier l', -3.8, 5.8, 150))
    room.prop('Brazier right', brazier('Brazier r', 3.9, 6.0, 150))
    return room, 'golden'


# ======================================================================= the Fishmonger's Square market, King's Landing
@fresh
def build_market():
    room = golden_out('fw-market', 15)
    room.floor_catcher(plane('Floor', (60, 60), (0, 26, 0), cobbles('mk-cobbles', '#8a7e6e', '#6e6456')))
    rnd = random.Random(37)
    pl = plaster('mk-plaster', '#d8c0a0', '#b8a07c')
    tim = mat_wood('mk-timber', '#4a3020', '#26170a')
    # timber-framed houses around the square
    for k, x in enumerate(range(-24, 26, 6)):
        h = 7 + (k % 3) * 1.5
        box(f'House {k}', (5.8, 4, h), (x, 19, 0), pl)
        mesh(f'Roof {k}', [(x - 3.1, 17, h), (x + 3.1, 17, h), (x, 19, h + 2.6), (x - 3.1, 21, h), (x + 3.1, 21, h)], [(0, 1, 2), (3, 4, 2), (0, 2, 3), (1, 4, 2)],
             mat_plain('mk-roof', ('#6a3a24', '#5a4a3a', '#7a4a2a')[k % 3], rough=0.85))
        for z in (2.6, 5.2):
            box(f'Beam {k}{z}', (5.8, 0.1, 0.18), (x, 16.98, z), tim)
        for dx in (-2.8, 0, 2.8):
            box(f'Post {k}{dx}', (0.18, 0.1, h), (x + dx, 16.98, 0), tim)
        for dx in (-1.4, 1.4):
            box(f'Win {k}{dx}', (0.8, 0.05, 1.0), (x + dx, 16.96, 3.4), lit('mk-win', '#ffd090', 0.6))
    # stalls with striped awnings, and a busy crowd between them
    for k, x in enumerate((-9, -5.2, 5.6, 9.4)):
        y = 11 + (k % 2) * 1.5
        box(f'Stall {k}', (2.6, 1.0, 0.9), (x, y, 0), tim)
        box(f'Awning {k}', (2.9, 1.6, 0.06), (x, y - 0.3, 2.3), cloth(f'mk-aw{k}', (RED, BLUE, GREEN, OCHRE)[k]), rot=(-14, 0, 0))
        for sx in (-1, 1):
            cyl(f'Stall post {k}{sx}', 0.05, 2.3, (x + sx * 1.3, y - 0.9, 0), tim, verts=8)
        for j in range(8):
            sphere(f'Goods {k}{j}', 0.11, (x - 1.0 + j * 0.28, y - 0.2, 0.98), mat_plain(f'mk-g{k}', ('#c83a1e', '#d8a83a', '#6a8a3a', '#a8b0b8')[k], rough=0.5), segs=10)
    crowd('Market crowd', -14, -3.2, 13.0, h=1.72, step=0.55, rows=3, row_step=1.1, seed=91)
    crowd('Market crowd r', 3.4, 14, 13.2, h=1.72, step=0.55, rows=3, row_step=1.1, seed=92)
    crowd('Square crowd', -3.0, 3.2, 16.0, h=1.72, step=0.6, rows=1, seed=93)
    near = [box('Fish stall', (2.2, 0.9, 0.9), (-4.2, 5.8, 0), tim), box('Fish stall top', (2.3, 1.0, 0.06), (-4.2, 5.8, 0.9), mat_wood('mk-top', '#8a6a4a', '#5a4430'))]
    for j in range(7):
        near.append(sphere(f'Fish {j}', 0.07, (-5.0 + j * 0.27, 5.7, 1.0), mat_plain('mk-fish', '#a8b4bc', rough=0.25, metal=0.3), scale=(3, 1, 0.8), segs=10))
    near += [box('Fish awning', (2.5, 1.4, 0.05), (-4.2, 5.5, 2.3), cloth('mk-fishaw', '#e8d8b0'), rot=(-12, 0, 0)),
             cyl('Fish post l', 0.05, 2.3, (-5.3, 5.2, 0), tim, verts=8), cyl('Fish post r', 0.05, 2.3, (-3.1, 5.2, 0), tim, verts=8)]
    room.prop("Fishmonger's stall", near)
    room.prop('Crates and sacks', crate('Crate 1', 3.8, 5.8, 0, 0.7, 8) + crate('Crate 2', 4.5, 6.1, 0, 0.6, -6) + crate('Crate 3', 4.0, 5.9, 0.7, 0.55, 20)
              + sack('Sack 1', 3.2, 5.6) + barrel('Barrel', 5.0, 6.5))
    return room, 'golden'


# ======================================================================= a maester's study at the Citadel
@fresh
def build_study():
    gs = stone('st-stone', '#8a7e70', '#6e645a')
    room = interior('fw-study', 7, 10, 4.0, gs, planks('st-floor', '#6a4626', '#3a2614'), world='#140e0a')
    rnd = random.Random(38)
    beams(0, 7, 3.7, -5, 5, 1.4)
    arch_window('Study window', 1.4, 6.98, 1.2, 1.2, 2.2, lit('st-glass', '#c8b8a0', 0.55))
    area_light('Window light', (1.4, 6.6, 2.3), (1.0, 1.6), 140, hexrgb('#ffd8a0'), rot=(-60, 0, 0))
    for x in (-3.6, -1.8):
        bookshelf(f'Shelf {x}', x, 6.7, 1.7, 3.0, rnd)
    for x in (3.4,):
        bookshelf(f'Shelf {x}', x, 6.7, 1.7, 3.0, rnd)
    # the raven cage and a brass astrolabe-like sphere of rings on the far table
    box('Far table', (1.6, 0.7, 0.75), (-0.2, 6.3, 0), mat_wood('st-table', '#5a3a20', '#2e1c0e'))
    for k in range(3):
        cyl(f'Ring {k}', 0.32, 0.02, (-0.4, 6.3, 1.15), brass(), verts=32, rot=(90, k * 60, 0))
    cyl('Ring stand', 0.03, 0.4, (-0.4, 6.3, 0.75), brass(), verts=8)
    ir = iron()
    for k in range(10):
        a = k / 10 * 6.283
        cyl(f'Cage bar {k}', 0.008, 0.5, (0.3 + 0.18 * math.cos(a), 6.3 + 0.18 * math.sin(a), 0.75), ir, verts=6)
    sphere('Raven', 0.09, (0.3, 6.3, 0.85), mat_plain('st-raven', '#101014', rough=0.4), scale=(1, 1.5, 1), segs=10)
    desk = trestle_table('Reading desk', -3.4, 5.0, 1.8, 0.9) + books('Desk books', -3.8, 5.0, 0.78, 0.6, rnd)
    desk += [box('Open book', (0.5, 0.35, 0.03), (-3.0, 4.9, 0.79), mat_plain('st-page', PARCH)), cyl('Quill', 0.005, 0.3, (-2.7, 4.9, 0.8), mat_plain('st-quill', '#f0ece0'), verts=6, rot=(60, 0, 20))]
    desk += candle('Desk candle', -2.6, 5.2, 0.78, 0.18, 30)
    room.prop('Reading desk', desk)
    scrolls = [box('Scroll rack', (1.0, 0.5, 1.4), (3.8, 5.4, 0), mat_wood('st-rack', '#5a3a20', '#2e1c0e'))]
    for k in range(9):
        scrolls.append(cyl(f'Scroll {k}', 0.05, 0.48, (3.45 + (k % 3) * 0.33, 5.4, 0.3 + (k // 3) * 0.4), mat_plain('st-scroll', PARCH), verts=10, rot=(90, 0, 0)))
    room.prop('Scroll rack', scrolls)
    fill(240, '#ffcc90')
    return room, 'torch'


# ======================================================================= Dandelion's music room above The Chameleon
@fresh
def build_musicroom():
    room = interior('fw-musicroom', 6.5, 9, 3.2, plaster('mr-wall', '#9a6a4a', '#7a5238'), planks('mr-floor', '#7a5230', '#46301a'), world='#140c08')
    rnd = random.Random(39)
    beams(0, 6.5, 2.95, -4.5, 4.5, 1.3)
    wood = mat_wood('mr-wood', '#8a5a30', '#4a2e16')
    # lutes and a fiddle hung on the back wall, a harp, a rug, candles everywhere
    for k, x in enumerate((-2.6, -1.6, -0.6)):
        sphere(f'Lute body {k}', 0.22, (x, 6.42, 1.4), wood, scale=(1, 0.35, 1.25), segs=16)
        box(f'Lute neck {k}', (0.07, 0.04, 0.6), (x, 6.42, 1.65), mat_wood('mr-neck', '#3a2412', '#1e1208'))
    harp = [box('Harp pillar', (0.08, 0.08, 1.6), (1.2, 6.0, 0), wood), box('Harp base', (0.7, 0.3, 0.12), (1.5, 6.0, 0), wood)]
    harp.append(mesh('Harp neck', [(1.2, 6.0, 1.6), (1.85, 6.0, 1.2), (1.85, 6.0, 1.1), (1.2, 6.0, 1.45)], [(0, 1, 2, 3)], wood))
    for k in range(8):
        rod(f'Harp string {k}', (1.25 + k * 0.08, 6.0, 0.15), (1.25 + k * 0.08, 6.0, 1.55 - k * 0.05), 0.003, brass())
    plane('Rug', (3.2, 2.2), (0.2, 4.6, 0.005), mat_textured('mr-rug', '#7a1e1e', '#5a1414', 4, 0.95))
    box('Window', (1.2, 0.05, 1.1), (2.8, 6.48, 1.2), lit('mr-night', '#4a4a7a', 0.8))
    lantern('Lantern', 0, 5.6, 2.4, 70)
    for k in range(5):
        candle(f'Sill candle {k}', 2.4 + k * 0.18, 6.36, 1.1, 0.12 + (k % 2) * 0.05, 8)
    box('Sill', (1.4, 0.25, 0.06), (2.8, 6.36, 1.06), wood)
    room.prop('Music stand', [rod('Stand stem', (-3.4, 5.0, 0), (-3.4, 5.0, 1.1), 0.02, iron()), box('Stand desk', (0.5, 0.04, 0.35), (-3.4, 5.0, 1.1), wood, rot=(-20, 0, 0)),
                              box('Song sheet', (0.4, 0.02, 0.3), (-3.4, 4.98, 1.14), mat_plain('mr-sheet', PARCH), rot=(-20, 0, 0))]
              + [cyl('Drum', 0.3, 0.45, (-3.0, 5.6, 0), mat_wood('mr-drum', '#a87a4a', '#7a5230'), verts=24), cyl('Drum skin', 0.3, 0.02, (-3.0, 5.6, 0.45), mat_plain('mr-skin', '#e8d8b8'), verts=24)])
    room.prop('Stool and lute', [cyl('Stool', 0.22, 0.5, (3.5, 5.0, 0), wood, verts=16), sphere('Stool lute', 0.24, (3.5, 5.0, 0.75), wood, scale=(1, 0.35, 1.25), segs=16),
                                 box('Stool lute neck', (0.07, 0.04, 0.55), (3.5, 5.0, 1.0), mat_wood('mr-neck', '#3a2412', '#1e1208'))]
              + candelabrum('Candelabrum', 4.0, 5.4, 0.0))
    fill(220, '#ffc890')
    return room, 'torch'


# ======================================================================= a guest chamber in Maegor's Holdfast
@fresh
def build_bedchamber():
    gs = stone('bc-stone', '#9a8070', '#7e665a')
    room = interior('fw-bedchamber', 7, 10, 3.8, gs, planks('bc-floor', '#6a4626', '#3a2614'), world='#140c08')
    rnd = random.Random(40)
    beams(0, 7, 3.5, -5, 5, 1.4)
    # a tapestry, a hearth, a tall window, a rug
    box('Tapestry', (2.6, 0.04, 2.0), (-0.6, 6.95, 1.0), mat_textured('bc-tap', '#5a2a3a', '#3a1a2a', 5, 0.95))
    box('Tapestry border', (2.8, 0.03, 2.2), (-0.6, 6.97, 0.9), cloth('bc-tapgold', OCHRE))
    hearth('Chamber hearth', 2.6, 7, 1.6, 1.3, power=700)
    arch_window('Chamber window', -3.4, 6.98, 1.0, 0.9, 2.0, lit('bc-glass', '#6a7aa8', 1.0))
    plane('Rug', (3.4, 2.4), (0.2, 4.4, 0.005), mat_textured('bc-rug', '#3a2a5a', '#2a1e44', 4, 0.95))
    wood = mat_wood('bc-wood', '#5a3a20', '#2e1c0e')
    bed = [box('Bed frame', (2.0, 2.2, 0.55), (-3.4, 5.2, 0), wood), box('Bed linen', (1.9, 2.1, 0.2), (-3.4, 5.2, 0.55), mat_plain('bc-linen', '#e8dcc0', rough=0.9), bev=0.05),
           box('Bed cover', (1.96, 1.3, 0.1), (-3.4, 4.8, 0.72), cloth('bc-cover', RED), bev=0.03),
           box('Canopy top', (2.1, 2.3, 0.1), (-3.4, 5.2, 2.4), cloth('bc-canopy', RED))]
    for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        bed.append(cyl(f'Bed post {dx}{dy}', 0.06, 2.4, (-3.4 + dx * 0.98, 5.2 + dy * 1.08, 0), wood, verts=10))
    room.prop('Four-poster bed', bed)
    room.prop('Wardrobe', [box('Wardrobe', (1.2, 0.6, 2.2), (3.8, 5.6, 0), wood, bev=0.02), box('Wardrobe seam', (0.02, 0.62, 2.0), (3.8, 5.6, 0.1), mat_plain('bc-dark', '#1a0e06'))]
              + candle('Wardrobe candle', 3.2, 5.3, 0, 0.0, 0) + candelabrum('Floor candelabrum', 3.0, 5.0, 0.0))
    fill(240, '#ffc890')
    return room, 'torch'


# ======================================================================= the King's Stables by the Red Keep
@fresh
def build_stables():
    room = interior('fw-stables', 9, 12, 4.4, mat_wood('sb-wall', '#6a4a2a', '#3e2a16', axis='Z'), mat_textured('sb-straw', '#b89a5e', '#8a7444', 12, 0.95), world='#140e08')
    rnd = random.Random(41)
    wood = mat_wood('sb-wood', '#5a3a20', '#2e1c0e')
    beams(0, 9, 4.1, -6, 6, 1.6)
    # stall doors along the back, saddles on their racks, the yard door bright at the end
    for k, x in enumerate((-4.5, -2.5, 2.5, 4.5)):
        box(f'Stall door {k}', (1.8, 0.1, 1.3), (x, 8.6, 0), wood)
        box(f'Stall rail {k}', (1.8, 0.1, 0.08), (x, 8.6, 1.9), wood)
        box(f'Stall dark {k}', (1.8, 0.1, 0.6), (x, 8.7, 1.3), mat_plain('sb-dark', '#120a06'))
        box(f'Saddle rack {k}', (0.6, 0.3, 0.06), (x, 8.45, 1.5), wood)
        sphere(f'Saddle {k}', 0.28, (x, 8.4, 1.6), mat_plain('sb-saddle', '#5a2e14', rough=0.5, coat=0.3), scale=(1.2, 0.8, 0.5), segs=14)
    doorway(0, 2.4, 3.0, 9.0)
    plane('Yard', (14, 10), (0, 14, 0.0), cobbles('sb-yard', '#8a7e6e', '#6e6456'))
    figure('Groom', 0.4, 10.6, 1.75)
    for k in range(3):
        hay(f'Hay {k}', -5.4 + k * 0.6, 7.6)
    lantern('Stable lantern l', -2.0, 7.5, 2.8, 60); lantern('Stable lantern r', 2.2, 7.5, 2.8, 60)
    ir = iron()
    room.prop('Anvil and tack', [box('Anvil block', (0.5, 0.5, 0.5), (-3.8, 5.4, 0), wood), box('Anvil', (0.6, 0.22, 0.25), (-3.8, 5.4, 0.5), ir, bev=0.04)]
              + [cyl(f'Shoe {k}', 0.09, 0.02, (-3.2, 5.9 - k * 0.01, 1.4 - k * 0.22), ir, verts=16, rot=(90, 0, 0)) for k in range(3)]
              + [box('Shoe board', (0.4, 0.05, 0.9), (-3.2, 5.95, 0.9), wood)])
    room.prop('Cart', [box('Cart bed', (1.6, 1.2, 0.12), (3.9, 5.8, 0.55), wood), box('Cart side', (1.6, 0.06, 0.4), (3.9, 5.2, 0.67), wood)]
              + [cyl(f'Wheel {sx}', 0.45, 0.08, (3.9 + sx * 0.6, 5.15, 0.45), wood, verts=20, rot=(90, 0, 0)) for sx in (-1, 1)]
              + sack('Cart sack', 3.8, 5.8, 0.67) + sack('Cart sack 2', 4.2, 5.9, 0.67))
    fill(220, '#ffc890')
    return room, 'torch'


# ======================================================================= the castle kitchens at Winterfell
@fresh
def build_kitchen():
    gs = stone('kt-stone', '#7d7a74', '#64615c')
    room = interior('fw-kitchen', 8, 11, 4.2, gs, flags('kt-flags', '#6e6862', '#58534e'), world='#140e0a')
    rnd = random.Random(42)
    beams(0, 8, 3.9, -6, 6, 1.6)
    hearth('Kitchen hearth', -0.6, 8, 3.2, 2.0, power=1200)
    ir = iron()
    rod('Spit', (-2.0, 7.6, 0.8), (0.8, 7.6, 0.8), 0.02, ir)
    sphere('Spit roast', 0.3, (-0.6, 7.6, 0.8), mat_plain('kt-roast', '#5a2a10', rough=0.5, coat=0.3), scale=(1.6, 1, 1), segs=16)
    for k in range(6):
        x = -4.4 + k * 0.5
        rod(f'Pot hook {k}', (x, 7.4, 3.9), (x, 7.4, 2.9), 0.01, ir)
        cyl(f'Pot {k}', 0.14 + (k % 3) * 0.03, 0.22, (x, 7.4, 2.6), mat_plain('kt-copper', '#b06a3a', rough=0.3, metal=0.8), verts=16)
    for k in range(5):
        sphere(f'Onion {k}', 0.06, (3.0 + k * 0.12, 7.7, 2.6 - (k % 2) * 0.1), mat_plain('kt-onion', '#c8a06a'), segs=8)
    figure('Cook', 2.6, 7.2, 1.7)
    T = trestle_table('Kitchen table', -3.6, 5.4, 2.2, 0.9)
    for k in range(4):
        T.append(sphere(f'Loaf {k}', 0.12, (-4.3 + k * 0.4, 5.4, 0.85), mat_plain('kt-bread', '#b87a3a', rough=0.7), scale=(1.4, 1, 0.7), segs=12))
    T += [box('Board', (0.6, 0.35, 0.04), (-3.0, 5.3, 0.78), mat_wood('kt-board', '#a87a4a', '#7a5230')), cyl('Jug', 0.1, 0.3, (-2.8, 5.6, 0.78), mat_plain('kt-jug', '#8a5a3a', rough=0.6), verts=14, r2=0.07)]
    room.prop('Kitchen table', T)
    room.prop('Barrels and sacks', barrel('K1', 4.0, 5.8) + barrel('K2', 4.7, 6.1) + sack('KS1', 3.4, 5.6) + sack('KS2', 3.6, 6.2))
    fill(260, '#ffc890')
    return room, 'torch'


# ======================================================================= the godswood at Winterfell
@fresh
def build_godswood():
    room = golden_out('fw-godswood', 12, stops=[(0, '#FFD8A0'), (0.2, '#E8B890'), (0.5, '#A890A8'), (1, '#5A6A9A')], energy=2.8)
    room.floor_catcher(plane('Floor', (60, 60), (0, 26, 0), grass('gw-grass', '#5e6a3a', '#465230')))
    rnd = random.Random(43)
    # the heart tree: a pale weirwood with red leaves, the black pool before it, old pines all round
    bark = mat_plain('gw-bark', '#e8e2d8', rough=0.8)
    cyl('Weirwood trunk', 0.55, 3.2, (0.8, 12.5, 0), bark, verts=20, r2=0.4)
    for k in range(7):
        a = k / 7 * 6.283
        rod(f'Weirwood limb {k}', (0.8, 12.5, 2.8), (0.8 + 2.2 * math.cos(a), 12.5 + 1.0 * math.sin(a), 3.8 + rnd.uniform(-0.4, 0.5)), 0.14, bark, r2=0.05)
    for k in range(60):
        sphere(f'Red leaves {k}', rnd.uniform(0.35, 0.6), (0.8 + rnd.uniform(-2.8, 2.8), 12.5 + rnd.uniform(-1.2, 1.2), rnd.uniform(3.4, 4.6)),
               mat_plain('gw-leaf' + str(k % 2), ('#a8281e', '#c8382a')[k % 2], rough=0.8, sheen=0.4), segs=8)
    plane('Pool', (4.0, 2.4), (-0.4, 10.2, 0.02), mat_water('gw-pool', '#101820'))
    for k in range(9):
        rock(f'Pool stone {k}', -0.4 + 2.2 * math.cos(k / 9 * 6.283), 10.2 + 1.35 * math.sin(k / 9 * 6.283), 0.35, rnd=rnd)
    for k in range(16):
        x = rnd.choice((-1, 1)) * rnd.uniform(5, 16); y = rnd.uniform(9, 22)
        tree(f'Pine {k}', x, y, rnd.uniform(9, 14), 'pine', rnd)
    fog_card('Wood mist', 20, 0, 5, '#e8d8c8', 0.4)
    for k in range(30):
        tree(f'Far pine {k}', rnd.uniform(-30, 30), rnd.uniform(22, 30), rnd.uniform(10, 15), 'pine', rnd)
    room.prop('Old oak', tree('Near oak', -4.4, 6.2, 7.0, 'oak', rnd) + rock('Oak rock', -3.6, 5.6, 0.5, rnd=rnd))
    room.prop('Standing stone', [box('Standing stone', (0.7, 0.5, 1.9), (4.0, 6.0, 0), mat_textured('gw-stone', '#7a7a72', '#5e5e58', 4, 0.9, bump=0.4), bev=0.08)] + rock('Stone rock', 4.5, 5.6, 0.35, rnd=rnd))
    return room, 'golden'


SCENES = {
    'procession': (build_procession, 'fw-procession'), 'royalbox': (build_royalbox, 'fw-royalbox'), 'pavilion': (build_pavilion, 'fw-pavilion'),
    'feasthall': (build_feasthall, 'fw-feasthall'), 'dungeon': (build_dungeon, 'fw-dungeon'), 'keepsteps': (build_keepsteps, 'fw-keepsteps'),
    'market': (build_market, 'fw-market'), 'study': (build_study, 'fw-study'), 'musicroom': (build_musicroom, 'fw-musicroom'),
    'bedchamber': (build_bedchamber, 'fw-bedchamber'), 'stables': (build_stables, 'fw-stables'), 'kitchen': (build_kitchen, 'fw-kitchen'),
    'godswood': (build_godswood, 'fw-godswood'),
}

if __name__ == '__main__':
    run(SCENES)
