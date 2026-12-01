"""One illustration per operation kind (strategy/classic-operations.js OPERATION_KINDS), night and day.

Operation: assets/vice/op-<kind>.jpg, each in its own light (KINDS below), on the operation sheet (`op.<kind>`).
Morning:   assets/vice/day-<kind>.jpg, the same place in plain daylight, painted cel-style (`day.<kind>`).

    python scripts/blender-vice/operations.py                 # every kind, night and day
    python scripts/blender-vice/operations.py club boat --night --quick
"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
import vicekit as vk
from vicekit import box, cyl, plane, rod, sphere, mesh, matte, stucco, neon, hexrgb, mat_emit, mat_plain
import roomkit as rk

OUT = os.path.join(vk.ROOT, 'assets', 'vice')


def street(depth=60, width=80, curb_y=3.0, walk_to=9.0, walk='#3a3560'):
    """Wet road up to the curb, then a pavement up to the buildings."""
    plane('Road', (width, depth), (0, curb_y - depth / 2, 0), vk.wet_asphalt())
    box('Curb', (width, 0.3, 0.14), (0, curb_y + 0.15, 0), matte('Curb', '#4a4573'))
    rk.mat_tiles  # pavers
    plane('Pavement', (width, walk_to - curb_y), (0, (curb_y + walk_to) / 2, 0.14),
          rk.mat_tiles('Pavement', walk, vk._shade(walk, .85), vk._shade(walk, .6), size=0.9, rough=0.8, coat=0))


# ---------------------------------------------------------------- the kinds
def club():
    """South Beach deco club: stepped parapet, a centre fin, the sign on the canopy, a velvet rope at the door."""
    vk.cam((2.5, -13.0, 1.6), (0.3, 8, 3.6), lens=30)
    street(walk='#4a4378')
    wall = vk.stucco('Deco wall', '#ff9fc0' if vk.LOOK.day else '#9a62c4')
    trim = vk.stucco('Deco trim', '#fff6f0' if vk.LOOK.day else '#e0b8f0')
    box('Facade', (16, 1, 9.5), (0, 9.5, 0.14), wall)
    for i, (w, h) in enumerate([(8, 10.3), (4.5, 11.1), (1.6, 12.4)]):
        box('Step', (w, 1.05, 0.6), (0, 9.48, h - 0.6), trim, bev=0.02)
        box('Step body', (w, 1.0, h - 9.6), (0, 9.5, 9.6), wall)
    for x in (-5.5, 5.5):
        for k in range(3):
            box('Eyebrow', (2.8, 0.5, 0.08), (x, 8.85, 3.4 + k * 2.2), trim)
            box('Win', (2.4, 0.05, 1.3), (x, 8.98, 3.8 + k * 2.2), (vk.window_glow('Club window', vk.AMBER if (k + int(x > 0)) % 2 else '#ff7ab8', 1.4) if (k * 3 + int(x)) % 4 != 1 else mat_plain('Club glass', '#3a1f5a', rough=0.15)))
    box('Fin', (1.0, 1.4, 8.6), (0, 8.6, 3.6), trim, bev=0.03)
    for k in range(5):
        box('Fin rib', (1.08, 1.45, 0.06), (0, 8.58, 4.4 + k * 1.5), wall)
    box('Canopy', (7.5, 2.4, 0.35), (0, 7.9, 3.0), trim, bev=0.04)
    box('Door glow', (2.6, 0.1, 2.5), (0, 8.95, 0.14), vk.window_glow('Door', '#ffb070', 1.6))
    box('Door frame', (3.0, 0.1, 2.75), (0, 9.02, 0.14), vk.chrome())
    neon('MIRAGE', (0, 6.68, 3.62), size=0.95, light=180, light_dist=1.6, color='#ff2e93')
    neon('COCKTAILS', (-5.5, 8.7, 7.1), size=0.42, light=50, color='#ffb347', font='tube-semi')
    neon('LIVE', (5.5, 8.7, 7.1), size=0.5, light=40, color='#ff3b5c', font='tube-semi')
    neon('OPEN', (3.0, 8.85, 1.9), size=0.32, light=20, color='#22e4ff', font='tube-semi')
    if not vk.LOOK.day:
        # Loud night: tube outlines along the canopy, the stepped parapet and the fin, the way Ocean Drive glows.
        pink, amber = vk._neon_mat('#ff2e93', 2.4), vk._neon_mat('#ffb347', 2.0)
        rod('Canopy tube', (-3.75, 6.68, 3.0), (3.75, 6.68, 3.0), 0.035, pink)
        rod('Canopy tube', (-3.75, 6.68, 3.35), (3.75, 6.68, 3.35), 0.035, pink)
        for (w, h) in [(8, 10.3), (4.5, 11.1), (1.6, 12.4)]:
            rod('Step tube', (-w / 2, 8.92, h + 0.02), (w / 2, 8.92, h + 0.02), 0.03, amber)
        for x in (-0.52, 0.52):
            rod('Fin tube', (x, 7.88, 3.6), (x, 7.88, 12.2), 0.03, pink)
        rod('Roof line', (-8, 8.97, 9.62), (8, 8.97, 9.62), 0.03, vk._neon_mat('#ff3b5c', 2.0))
        rk.area_light('Canopy glow', (0, 6.2, 2.6), size=(7.5, 0.6), energy=220, color=hexrgb('#ff4fa8'), rot=(0, 0, 0))
    for npc, x, y, pose, flip in (('vincent-vegas', -3.2, 5.6, 'hip', False), ('ramona-vega', -2.4, 5.1, 'hips', True),
                                  ('steve-rubel', 0.0, 6.1, 'hips', False), ('nino-brownlee', 1.6, 5.3, 'hip', True),
                                  ('uncle-luc', 3.3, 5.0, 'hips', True), ('elvira-hanley', 2.4, 4.4, 'hip', False)):
        vk.person(npc, (x, y, 0.14), pose=pose, flip=flip)
    # Velvet rope: chrome posts, a sagging rope between them.
    rope = mat_plain('Velvet', '#7a1b4a', rough=0.9, sheen=1.0)
    posts = [(-2.4, 6.6), (-0.9, 6.4), (0.9, 6.4), (2.4, 6.6)]
    for x, y in posts:
        cyl('Post', 0.05, 0.95, (x, y, 0.14), vk.chrome(), verts=16)
        sphere('Post top', 0.08, (x, y, 1.12), vk.chrome())
        cyl('Post base', 0.2, 0.04, (x, y, 0.14), vk.chrome())
    for (x0, y0), (x1, y1) in zip(posts, posts[1:]):
        if x0 == -0.9:
            continue
        pts = [((x0 + (x1 - x0) * t), (y0 + (y1 - y0) * t), 1.0 - 0.25 * math.sin(math.pi * t)) for t in [i / 8 for i in range(9)]]
        for a, b in zip(pts, pts[1:]):
            rod('Rope', a, b, 0.03, rope, verts=10)
    vk.palm((-7.6, 7.2, 0.14), height=8.5, lean=-6, seed=2)
    vk.palm((7.8, 6.8, 0.14), height=7.4, lean=9, seed=5)
    if not vk.LOOK.day:
        rk.point_light('Door spill', (0, 7.6, 1.4), energy=60, color=hexrgb('#ffb4d0'), radius=0.6)


def boat():
    """A yacht tied up in the bay, the city low across the water, the marina's sign at the end of the pier."""
    vk.cam((-4.0, -9.5, 2.2), (2.5, 10, 2.0), lens=30)
    plane('Bay', (400, 400), (0, 150, 0), vk.water())
    vk.skyline(120, -140, 160, base=-0.2, seed=4, hmax=34)
    vk.moon((-60, 240, 70), 5)
    # Pier in the foreground, running off to the left.
    planks = rk.mat_planks('Pier', light='#5a4a64', dark='#3a3048', gap='#151222', plank=(2.4, 0.22), rough=0.8, coat=0)
    if vk.LOOK.day:
        planks = rk.mat_planks('Pier day', light='#c8b49a', dark='#9c876b', gap='#554433', plank=(2.4, 0.22), rough=0.8, coat=0)
    box('Pier deck', (4.0, 30, 0.25), (-5.5, 6, 0.9), planks)
    for k in range(8):
        cyl('Pile', 0.18, 2.2, (-3.6, -6 + k * 3.4, -1.1), vk.matte('Pile', '#2d2640'))
        cyl('Pile', 0.18, 2.2, (-7.4, -6 + k * 3.4, -1.1), vk.matte('Pile', '#2d2640'))
    for y in (1.0, 6.5):
        cyl('Bollard', 0.16, 0.45, (-3.75, y, 1.15), vk.matte('Bollard', '#1c1830'))
    # The yacht: a white hull profile extruded across, a cabin, a flybridge, warm portholes.
    white = mat_plain('Hull', '#e9e6f2', rough=0.4, coat=0.5)
    hull = rk.profile_extrude('Hull', [(-1, 0), (13, 0.3), (15.2, 1.9), (14.8, 2.4), (-1.4, 2.2), (-1.6, 0.9)], 4.2, mat=white, bev=0.08)
    hull.location = (-1.0, 4.0, -0.4)
    stripe = box('Boot stripe', (16, 4.3, 0.18), (6.2, 6.1, 0.15), mat_plain('Stripe', '#1b1a3a', rough=.5))
    stripe.scale = (1, 1, 1)
    cab = rk.profile_extrude('Cabin', [(0.4, 2.1), (9.4, 2.1), (11.2, 2.0), (9.0, 3.6), (0.8, 3.7)], 3.4, mat=white, bev=0.06)
    cab.location = (-1.0, 4.4, -0.4)
    box('Cabin glass', (8.0, 3.5, 0.65), (3.8, 6.1, 2.25), vk.window_glow('Cabin', vk.AMBER, 2.2))
    fly = rk.profile_extrude('Flybridge', [(1.6, 3.6), (7.0, 3.6), (7.8, 4.4), (2.2, 4.5)], 3.0, mat=white, bev=0.05)
    fly.location = (-1.0, 4.6, -0.4)
    rod('Mast', (6.0, 6.1, 4.1), (6.4, 6.1, 6.2), 0.05, vk.chrome())
    for k in range(5):
        cyl('Porthole', 0.16, 0.05, (1.0 + k * 1.9, 3.95, 1.0), vk.window_glow('Porthole', vk.AMBER, 2.5), rot=(90, 0, 0), verts=20)
    # Rope from bollard to bow.
    rod('Line', (-3.75, 1.0, 1.55), (-0.9, 4.2, 1.6), 0.02, vk.matte('Line', '#cfc7b8'))
    # The sign: a post at the end of the pier, a small backing board, MARINA in pink.
    rod('Sign post', (-5.0, 10.0, 1.15), (-5.0, 10.0, 3.6), 0.07, vk.matte('Post', '#24203a'))
    neon('MARINA', (-5.0, 9.85, 3.85), size=0.62, light=60, light_dist=0.9,
         backing=(2.6, 0.75, vk.matte('Board', '#1b1838')))
    for npc, x, y, pose, flip in (('willie-halcon', -5.0, 1.5, 'hips', False), ('george-junger', -6.0, 3.6, 'hip', True),
                                  ('carlo-lederman', 2.6, 6.0, 'hip', False)):
        vk.person(npc, (x, y, 1.15 if x < -3 else 2.1), pose=pose, flip=flip)
    if not vk.LOOK.day:
        rk.point_light('Cabin spill', (4.0, 3.2, 2.3), energy=90, color=hexrgb(vk.AMBER), radius=1.5)


def cars():
    """A port yard at night: stacked containers, one sodium lamp, a white wedge coupe waiting, the gatehouse sign."""
    vk.cam((-1.0, -10.5, 1.7), (-1.8, 8, 2.2), lens=28)
    plane('Yard', (200, 200), (0, 60, 0), vk.wet_asphalt('Yard'))
    cols = ['#2e5f66', '#7a3b33', '#3b3a6b', '#5f5a48', '#264a52']
    if vk.LOOK.day:
        cols = ['#3a8f94', '#b2533f', '#4f5aa8', '#a49b74', '#3d7a80']
    k = 0
    for row, y in enumerate((10.0, 13.0)):
        for i in range(-3, 4):
            for lev in range(3 - (abs(i) % 2) - row):
                m = vk.corrugated('Box %d' % k, cols[k % len(cols)], scale=26)
                box('Container', (6.0, 2.44, 2.6), (i * 6.15 + row * 2, y, lev * 2.62), m, bev=0.02)
                k += 1
    box('Gatehouse', (3.2, 2.6, 2.9), (-6.5, 5.0, 0), vk.stucco('Gatehouse', '#d9d3ea' if vk.LOOK.day else '#4b4380'))
    box('Gate roof', (3.6, 3.0, 0.2), (-6.5, 5.0, 2.9), vk.matte('Roof', '#221e3c'))
    box('Gate window', (2.2, 0.05, 1.0), (-6.5, 3.68, 1.2), vk.window_glow('Gate window', '#b9c4ff', 1.2))
    neon('PORT 9', (-6.5, 3.64, 3.55), size=0.6, light=70, color='#ff3b5c', backing=(2.4, 0.7, vk.matte('Board', '#1b1838')),
         font='tube-semi')
    # Barrier arm.
    stripe = mat_plain('Barrier', '#e6e2ef', rough=0.6)
    rod('Barrier', (-4.9, 3.8, 1.05), (1.2, 3.8, 1.05), 0.06, stripe)
    box('Barrier post', (0.35, 0.35, 1.1), (-4.9, 3.8, 0), vk.matte('Post', '#2a2545'))
    vk.car((0.2, 1.6, 0), rot=-14, paint='#f2d24a')
    vk.person('memphis-raynes', (2.9, 0.4, 0), pose='hips', flip=True)
    vk.person('frank-lopes', (-2.6, 0.9, 0), pose='hip')
    vk.person('letty-ortega', (3.8, 1.6, 0), pose='hip', flip=True)
    # One sodium lamp over the car.
    rod('Lamp pole', (3.2, 3.5, 0), (3.2, 3.5, 6.0), 0.09, vk.matte('Pole', '#22203a'))
    rod('Lamp arm', (3.2, 3.5, 6.0), (1.4, 2.6, 6.1), 0.06, vk.matte('Pole', '#22203a'))
    box('Lamp head', (0.7, 0.35, 0.15), (1.3, 2.6, 5.95), vk.window_glow('Sodium', '#ffb35c', 6))
    if not vk.LOOK.day:
        rk.spot_light('Sodium', (1.3, 2.6, 5.9), energy=2200, color=hexrgb('#ffae55'), size_deg=70, blend=0.8, radius=0.2)


def cards():
    """A penthouse card room: green felt under one pendant, chips and cards, the city through the glass, the sign on the
    wall."""
    vk.cam((-0.6, -4.2, 2.3), (0.0, 3, 1.1), lens=24)
    floor = rk.mat_planks('Floor', light='#3a2e3e', dark='#2a2130', gap='#120e18', plank=(2.0, 0.18), rough=0.6, coat=0.1)
    if vk.LOOK.day:
        floor = rk.mat_planks('Floor day', light='#b58e6a', dark='#8d6b4e', gap='#4a3626', plank=(2.0, 0.18), rough=0.6)
    plane('Floor', (20, 20), (0, 2, 0), floor)
    wall = vk.stucco('Wall', '#e8c9a4' if vk.LOOK.day else '#5a3a2a')
    box('Wall L', (4.5, 0.3, 3.6), (-4.6, 4.6, 0), wall)
    box('Wall R', (2.2, 0.3, 3.6), (5.5, 4.6, 0), wall)
    box('Header', (6.4, 0.3, 0.6), (1.4, 4.6, 3.0), wall)
    box('Ceiling', (20, 12, 0.2), (0, 0, 3.6), wall)
    for x in (-1.8, 0.6, 3.0, 4.4):
        box('Mullion', (0.08, 0.1, 3.0), (x, 4.62, 0), vk.matte('Mullion', '#141228'))
    plane('Glass', (6.4, 3.0), (1.4, 4.7, 1.5), mat_plain('Glass', '#0d1030', rough=0.05, alpha=0.15), rot=(90, 0, 0))
    plane('Bay', (300, 300), (0, 160, -30), vk.water())
    vk.skyline(70, -80, 90, base=-30, seed=8, hmax=60, lit=0.09)
    vk.moon((30, 220, 40), 6)
    neon('ACES', (-3.3, 4.42, 2.2), size=0.75, light=70, font='serif', light_dist=0.8, color='#ffc857')
    vk.person('sam-ace-rothman', (-1.2, 2.3, 0), pose='hips')
    vk.person('rusty-rayne', (1.9, 2.4, 0), pose='hip', flip=True)
    vk.person('tony-sopranzo', (2.6, 1.1, 0), pose='hips', flip=True)
    # Table: round, green felt, a padded rail.
    felt = mat_plain('Felt', '#1f5b48' if not vk.LOOK.day else '#2e8a6b', rough=1.0, sheen=0.6)
    rail = mat_plain('Rail', '#2a1620', rough=0.55, coat=0.3)
    cyl('Table base', 0.25, 0.7, (0.3, 1.6, 0), vk.matte('Base', '#151222'))
    cyl('Table top', 1.25, 0.06, (0.3, 1.6, 0.72), felt, verts=64)
    rk.cyl('Rail', 1.35, 0.1, (0.3, 1.6, 0.7), rail, verts=64)
    import random
    rnd = random.Random(7)
    chipc = ['#e9e3f2', '#c2304f', '#1d2c66', '#d8a646', '#1b1a1f']
    for sx, sy in ((-0.4, 1.0), (0.9, 1.2), (0.2, 2.3), (1.0, 2.0), (-0.3, 1.9)):
        for k in range(rnd.randint(3, 9)):
            cyl('Chip', 0.05, 0.012, (sx + rnd.uniform(-.004, .004), sy, 0.78 + k * 0.013), mat_plain('Chip', chipc[k % 5], rough=.5), verts=24)
    cardm = mat_plain('Card', '#f4efe6', rough=0.6)
    back = mat_plain('Card back', '#7a1b4a', rough=0.6)
    for k in range(5):
        box('Card', (0.09, 0.13, 0.003), (0.0 + k * 0.12, 1.55, 0.781), cardm, rot=(0, 0, rnd.uniform(-8, 8)))
    for k, (x, y) in enumerate(((-0.6, 1.4), (1.1, 1.65), (0.35, 2.4))):
        for j in range(2):
            box('Card', (0.09, 0.13, 0.003), (x + j * 0.04, y, 0.781 + j * .003), back, rot=(0, 0, 20 * k + 10 * j))
    # Two chairs.
    leather = mat_plain('Leather', '#3b1c2c', rough=0.5, coat=0.2)
    for x, r in ((-1.4, 30), (2.0, -30)):
        box('Seat', (0.6, 0.6, 0.12), (x, 1.2, 0.45), leather, bev=0.05, rot=(0, 0, r))
        box('Back', (0.6, 0.12, 0.6), (x + (0.2 if r > 0 else -0.2), 1.45, 0.55), leather, bev=0.05, rot=(0, 0, r))
    # Pendant.
    rod('Pendant cord', (0.3, 1.6, 3.6), (0.3, 1.6, 1.85), 0.008, vk.matte('Cord', '#111'))
    cyl('Shade', 0.42, 0.22, (0.3, 1.6, 1.75), vk.matte('Shade', '#171329'), r2=0.12)
    if not vk.LOOK.day:
        rk.spot_light('Pendant', (0.3, 1.6, 1.74), energy=1100, color=hexrgb('#ffd9a0'), size_deg=85, blend=0.9, rot=(0, 0, 0), radius=0.15)
        rk.area_light('Room fill', (0.0, -3.5, 2.4), size=(6, 2), energy=1600, rot=(90, 0, 0), color=hexrgb('#7d74ff')); rk.point_light('Fill', (0.3, -1.5, 2.6), energy=60, color=hexrgb('#8d86ff'), radius=1)
    else:
        rk.area_light('Window day', (1.4, 4.2, 1.6), size=(6, 3), energy=600, color=(1, .97, .9), rot=(-90, 0, 0))


def warehouse():
    """A riverside warehouse, its roll-up door open a crack of warm light, crates on a pallet, a van, the river."""
    vk.cam((-1.0, -7.5, 1.5), (0.8, 8, 2.4), lens=30)
    plane('Lot', (200, 200), (0, 60, 0), vk.wet_asphalt('Lot'))
    shed = vk.corrugated('Shed', '#6a3a4a' if not vk.LOOK.day else '#b8704e', scale=30)
    box('Warehouse', (18, 10, 6.5), (2, 13, 0), shed)
    gable = rk.mesh('Gable', [(-7, 8, 6.5), (11, 8, 6.5), (2, 8, 8.4)], [(0, 1, 2)], shed)
    door = vk.corrugated('Roll door', '#3a365a' if not vk.LOOK.day else '#7e8691', scale=40, axis='Z')
    box('Door', (5.0, 0.15, 3.6), (0.5, 7.9, 1.1), door)
    box('Door gap', (5.0, 0.1, 1.1), (0.5, 7.97, 0), vk.window_glow('Inside', '#ffb05c', 3.5))
    box('Lintel', (5.6, 0.3, 0.3), (0.5, 7.85, 4.7), vk.matte('Lintel', '#24203a'))
    neon('DOCK 4', (0.5, 7.7, 5.5), size=0.75, light=90, font='tube-semi', color='#ff3b5c')
    vk.person('neil-mcauley', (1.4, 5.6, 0), pose='hips')
    vk.person('danny-oceano', (-0.8, 4.8, 0), pose='hip', flip=True)
    vk.person('frank-sobota', (-4.0, 5.0, 0), pose='hip')
    for x in (6.5, 9.0):
        box('Vent', (1.4, 0.1, 0.9), (x, 7.95, 4.3), vk.matte('Vent', '#1d1a30'))
    # Pallet and crates.
    pal = rk.mat_wood('Pallet', light='#5a4a3e', dark='#30261f', coat=0)
    box('Pallet', (2.2, 1.4, 0.15), (-2.6, 5.6, 0), pal)
    vk.crate((-3.1, 5.6, 0.15), (0.95, 0.95, 0.85), rot=4)
    vk.crate((-2.05, 5.6, 0.15), (0.95, 0.95, 0.85), rot=-3)
    vk.crate((-2.6, 5.6, 1.0), (0.95, 0.95, 0.75), rot=8)
    # Van: a box with a cab.
    vm = mat_plain('Van', '#d6d2e2', rough=0.55)
    box('Van body', (4.2, 2.0, 2.1), (6.4, 5.3, 0.45), vm, bev=0.08)
    box('Van cab', (1.3, 2.0, 1.5), (3.75, 5.3, 0.45), vm, bev=0.1)
    box('Van glass', (0.05, 1.7, 0.6), (3.08, 5.3, 1.3), mat_plain('Van glass', '#0b0d20', rough=0.1))
    for x in (4.2, 7.4):
        for y in (4.3, 6.3):
            t = cyl('Wheel', 0.38, 0.3, (x, y, 0.38), mat_plain('Tyre', '#0c0c10', rough=.8))
            t.rotation_euler = (math.radians(90), 0, 0)
    # River edge on the left.
    plane('River', (60, 80), (-34, 20, -0.4), vk.water())
    box('Quay', (0.6, 60, 0.4), (-4.2, 20, -0.4), vk.matte('Quay', '#2b2744'))
    vk.skyline(70, -90, -10, base=-0.4, seed=11, hmax=22, lit=0.04)
    if not vk.LOOK.day:
        rk.area_light('Door spill', (0.5, 7.6, 0.4), size=(5, 0.6), energy=110, color=hexrgb('#ffb05c'), rot=(-80, 0, 0))


def condos():
    """A pastel deco tower over the water, rounded balconies, a lobby awning with SOLD in pink."""
    vk.cam((-2.5, -12.0, 1.5), (0.5, 8, 6.0), lens=26)
    street(walk='#3d3766')
    wall = vk.stucco('Tower', '#f1d9df' if vk.LOOK.day else '#5a4b8c')
    trim = vk.stucco('Tower trim', '#fff6f2' if vk.LOOK.day else '#8073b8')
    box('Tower', (12, 8, 26), (0, 13, 0.14), wall)
    for f in range(1, 9):
        z = f * 3.0
        box('Balcony', (12.4, 1.2, 0.18), (0, 8.5, z), trim, bev=0.04)
        cyl('Balcony end', 0.6, 0.18, (6.2, 9.1, z), trim, verts=32)
        cyl('Balcony end', 0.6, 0.18, (-6.2, 9.1, z), trim, verts=32)
        rod('Rail', (-6.2, 7.95, z + 0.95), (6.2, 7.95, z + 0.95), 0.025, vk.chrome())
        for wx in (-4.2, -1.4, 1.4, 4.2):
            lit = ((f * 7 + int(wx * 3)) % 5 == 0)
            box('Win', (2.0, 0.05, 1.8), (wx, 8.98, z + 0.45), vk.window_glow('Condo win', vk.AMBER, 1.6) if lit else mat_plain('Dark glass', '#141232' if not vk.LOOK.day else '#3a4f6a', rough=0.12))
    box('Lobby', (6.0, 0.1, 2.6), (0, 8.97, 0.14), vk.window_glow('Lobby', '#ffd6a8', 0.8))
    box('Awning', (7.0, 2.2, 0.3), (0, 7.9, 2.8), trim, bev=0.05)
    neon('SOLD', (0, 6.78, 3.25), size=0.8, light=140, light_dist=1.4, color='#ff2e93')
    vk.person('stringer-belle', (-1.6, 5.4, 0.14), pose='hips')
    vk.person('gordon-gecko', (1.4, 5.2, 0.14), pose='hip', flip=True)
    vk.palm((-7.5, 6.5, 0.14), height=9.5, lean=-5, seed=8)
    vk.palm((7.0, 6.2, 0.14), height=8.0, lean=7, seed=3)
    vk.moon((-40, 160, 70), 4)


def fence():
    """The back of a pawn shop: the roll-up half open, boxes of whatever fell off a truck, a hand truck, the sign."""
    vk.cam((1.6, -9.5, 1.5), (0.0, 8, 2.6), lens=30)
    plane('Alley', (200, 200), (0, 60, 0), vk.wet_asphalt('Alley'))
    brick = vk.stucco('Pawn wall', '#ff8fb0' if vk.LOOK.day else '#8a4a7a')
    box('Back wall', (20, 1, 5.4), (0, 9.5, 0), brick)
    box('Parapet', (20.2, 1.2, 0.3), (0, 9.5, 5.4), vk.stucco('Parapet', '#fff1e6' if vk.LOOK.day else '#c58ab8'))
    vk.palm((-4.5, 12.5, 0), height=9.5, lean=-5, seed=3)
    vk.palm((6.5, 13.0, 0), height=8.0, lean=7, seed=6)
    vk.car((-4.6, 5.4, 0), rot=12, paint='#25c7c2' if vk.LOOK.day else '#1a6f7a', name='Fence car')
    door = vk.corrugated('Roll-up', '#4a4670' if not vk.LOOK.day else '#9ea4b0', scale=40, axis='Z')
    box('Roll-up', (4.0, 0.15, 1.9), (0, 8.95, 1.6), door)
    box('Inside', (3.9, 0.1, 1.6), (0, 9.02, 0), vk.window_glow('Back room', '#ffb874', 3.0))
    box('Frame', (4.4, 0.3, 0.25), (0, 8.9, 3.5), vk.matte('Frame', '#22203a'))
    neon('PAWN', (0, 8.75, 4.5), size=0.85, light=90, font='tube-semi', light_dist=1.0, color='#ff3b5c')
    vk.person('omar-lyttle', (-1.5, 6.2, 0), pose='hip')
    vk.person('prop-joe-stewart', (1.9, 6.0, 0), pose='hips', flip=True)
    card = rk.mat_textured('Cardboard', '#8a6a4c' if vk.LOOK.day else '#5b4636', '#6e543d' if vk.LOOK.day else '#45362b', scale=10, rough=0.95, bump=0.04)
    for (x, y, z, s, r) in ((-2.9, 7.4, 0, (0.9, 0.7, 0.6), 6), (-2.0, 7.6, 0, (0.8, 0.6, 0.55), -8), (-2.5, 7.5, 0.6, (0.75, 0.6, 0.5), 3),
                            (2.6, 7.2, 0, (1.1, 0.4, 0.75), -4), (3.2, 7.6, 0, (0.6, 0.6, 0.5), 12)):
        box('Box', s, (x, y, z), card, bev=0.01, rot=(0, 0, r))
    tv = mat_plain('TV', '#18162a', rough=0.4)
    box('TV', (0.9, 0.55, 0.65), (2.6, 7.2, 0.75), tv, bev=0.04, rot=(0, 0, -4))
    box('Screen', (0.7, 0.02, 0.5), (2.62, 6.92, 0.82), mat_plain('Screen', '#2a3040', rough=.15), rot=(0, 0, -4))
    rod('Truck', (1.2, 6.8, 0.1), (1.0, 7.0, 1.4), 0.03, vk.matte('Steel', '#3a3755'))
    rod('Truck', (1.6, 6.8, 0.1), (1.4, 7.0, 1.4), 0.03, vk.matte('Steel', '#3a3755'))
    box('Truck nose', (0.55, 0.3, 0.04), (1.4, 6.65, 0.05), vk.matte('Steel', '#3a3755'))
    box('Dumpster', (2.4, 1.4, 1.3), (-6.2, 8.0, 0), vk.corrugated('Dumpster', '#2b4a48' if not vk.LOOK.day else '#3f8a7a', scale=10, axis='Z'), bev=0.03)
    if not vk.LOOK.day:
        rk.area_light('Door spill', (0, 8.6, 0.6), size=(3.8, 0.5), energy=80, color=hexrgb('#ffb874'), rot=(-80, 0, 0))


def dice():
    """Behind the corner store: a crate for a table, two dice mid-game, folding chairs, a bare bulb, the store's sign."""
    vk.cam((1.2, -5.2, 1.6), (0.2, 6, 1.9), lens=28)
    plane('Alley', (200, 200), (0, 60, 0), vk.wet_asphalt('Alley'))
    wall = vk.stucco('Store wall', '#9fe8d6' if vk.LOOK.day else '#3f3870')
    box('Side wall', (14, 1, 4.4), (0, 7.5, 0), wall)
    box('Awning', (5.0, 1.2, 0.12), (1.6, 6.6, 2.75), mat_plain('Awning', '#ff7a8a', rough=0.7), rot=(-12, 0, 0))
    vk.palm((-4.8, 10.0, 0), height=8.5, lean=-7, seed=4)
    box('Side door', (1.2, 0.1, 2.2), (-0.9, 6.98, 0), mat_plain('Door', '#2b5560' if not vk.LOOK.day else '#3c8a90', rough=0.6))
    cyl('Bulb', 0.07, 0.12, (-0.9, 6.85, 2.5), vk.window_glow('Bulb', '#ffd08a', 12), verts=16)
    box('Ice machine', (1.5, 0.8, 1.7), (2.8, 6.6, 0), mat_plain('Ice', '#d9dceb', rough=0.4), bev=0.04)
    box('ICE', (1.2, 0.02, 0.35), (2.8, 6.18, 1.25), mat_plain('Ice label', '#2b6cb0', rough=.5))
    neon('BODEGA', (1.6, 6.92, 3.3), size=0.8, light=90, color='#ffb347')
    for npc, x, y, pose, flip in (('ace-bougie', -0.9, 4.1, 'hip', False), ('dushawn', 0.9, 4.0, 'hips', True),
                                  ('jesse-pinkham', -0.3, 5.0, 'hip', False), ('marlo-stanford', 0.6, 5.1, 'hips', True)):
        vk.person(npc, (x, y, 0), pose=pose, flip=flip)
    cr = rk.mat_wood('Milk crate', light='#3c5a8c', dark='#2a4170', coat=0) if not vk.LOOK.day else mat_plain('Crate day', '#3a6fc2', rough=.6)
    box('Table crate', (0.75, 0.75, 0.6), (0.0, 4.4, 0), cr, bev=0.02, rot=(0, 0, 8))
    box('Cardboard top', (0.95, 0.95, 0.02), (0.0, 4.4, 0.6), mat_plain('Board', '#7b6048', rough=.95), rot=(0, 0, 3))
    dm = mat_plain('Die', '#f2eee8', rough=0.35)
    pip = mat_plain('Pip', '#c2304f', rough=0.5)
    for (x, y, r) in ((-0.12, 4.32, 20), (0.15, 4.45, -35)):
        d = box('Die', (0.07, 0.07, 0.07), (x, y, 0.62), dm, bev=0.012, rot=(0, 0, r))
        sphere('Pip', 0.011, (x, y, 0.692), pip)
    for k in range(3):
        box('Bill', (0.16, 0.07, 0.002), (0.25 - k * 0.06, 4.25 + k * 0.03, 0.622 + k * 0.002), mat_plain('Bill', '#7da77a', rough=.8), rot=(0, 0, 10 * k))
    chair = vk.matte('Chair', '#3a3658' if not vk.LOOK.day else '#7d7f8f', 0.6)
    for x, r in ((-1.2, 20), (1.25, -25)):
        box('Chair seat', (0.45, 0.45, 0.04), (x, 4.5, 0.45), chair, rot=(0, 0, r))
        box('Chair back', (0.45, 0.04, 0.4), (x + (0.1 if r > 0 else -0.1), 4.75, 0.6), chair, rot=(0, 0, r))
        for dx in (-0.18, 0.18):
            rod('Leg', (x + dx, 4.35, 0), (x + dx, 4.65, 0.45), 0.015, chair)
    vk.palm((5.8, 7.8, 0), height=7.0, lean=6, seed=9)
    if not vk.LOOK.day:
        rk.spot_light('Bulb', (-0.6, 5.6, 2.6), energy=260, size_deg=95, blend=1.0, radius=0.08, color=hexrgb('#ffd08a'))


# Each operation's own time of day and light (see project files: vice-city-art-audit/art-direction.md).
# mode, (sun elevation, compass): compass 0 puts the sun ahead of the camera, in the sky behind the subject.
KINDS = {'club': (club, 'night', None), 'boat': (boat, 'golden', (10, 18)), 'cars': (cars, 'golden', (6, -35)),
         'cards': (cards, 'golden', (3, 8)), 'warehouse': (warehouse, 'golden', (4, -40)),
         'condos': (condos, 'golden', (24, 55)), 'fence': (fence, 'golden', (9, 50)), 'dice': (dice, 'golden', (6, -25))}


def main():
    names = [a for a in sys.argv[1:] if a in KINDS] or list(KINDS)
    sides = ['op', 'day']
    if '--night' in sys.argv or '--op' in sys.argv:
        sides = ['op']
    if '--day' in sys.argv:
        sides = ['day']
    for name in names:
        fn, mode, sun = KINDS[name]
        for side in sides:
            # The morning after is the same place in plain daylight, painted.
            vk.setup('day' if side == 'day' else mode, size=(1400, 600), samples=24 if vk.QUICK else 96, sun=sun or (40, 30))
            fn()
            im = vk.render(os.path.join(OUT, 'tmp-%s-%s.png' % (side, name)), paint=side == 'day')
            dest = os.path.join(OUT, '%s-%s.jpg' % (side, name))
            if vk.QUICK:
                dest = os.path.join(vk.ROOT, 'outputs', 'blender-vice', '%s-%s.jpg' % (side, name))
            vk.save(im, dest)


if __name__ == '__main__':
    main()
