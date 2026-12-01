"""Streamer Life's own places in Miami, built and rendered in Blender in the Classic rooms' layer format (a Wall and a
Floor layer plus transparent prop layers the characters stand in front of). None of these share anything with Vice
City's rooms: every place on the Streamer Life map gets its own set.

    python scripts/blender-streamer/rooms.py -- [bayfront worldcenter designdistrict ...] [--quick]

Needs the `bpy` wheel (Blender 5.x) with Pillow and numpy importable. Each scene writes assets/scene/locations/sl-<id>/
and a preview to outputs/going-live/; the EXPORTED lines are the src/location-assets.ts entries. The people in the
rooms are the game's own Rive characters (assets/vice/npc-poses), stood in after the render.

Look: real Miami places, bright and humid by day; at night lit by what's in them (screens, LED, stadium lights).
Every place's name is in the room exactly as the map pin says it.
"""
import math, os, random, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'blender-going-live'))
import scenes as S                    # noqa: E402  (Going Live's kit: people, panels, banners, LED strips, grading)
from scenes import *                  # noqa: F401,F403,E402
import streetkit, roomkit             # noqa: E402
import bpy                            # noqa: E402

PURPLE, MINT, CORAL, SUN = '#9146FF', '#2FD0C4', '#FF6B5E', '#FFC93C'
STREAMERS = ['kai-cenat', 'ishowspeed', 'xqc', 'pokimane', 'valkyrae', 'ludwig', 'jynxzi', 'caseoh', 'duke-dennis', 'fanum',
             'emiru', 'qtcinderella', 'alix-earle', 'ryan-trahan', 'tiny-tee', 'dash-delgado', 'ari-moon', 'coco-lux',
             'gigi-park', 'milo-hart', 'nova-reyes', 'chrismd', 'noah-blake', 'ellie-fox', 'moe-cam', 'clip-king']


def ground(FY, mat, depth=30):
    f = plane('Floor', (60, depth), (0, FY - depth / 2 + 4, 0), mat)
    return f


def sign_board(name, text_, loc, w, h, bg, fg='#ffffff', sub=None, sub_fg=None, glow=0.6, border=None):
    """A painted or lit board facing the camera, its bottom centre at loc."""
    return panel(name, (w, h), loc, banner(S.slug(name) if hasattr(S, 'slug') else name.replace(' ', '-').lower(), text_, int(w * 400), int(h * 400), bg=bg, fg=fg, sub=sub, sub_fg=sub_fg, border=border), glow=glow, rough=0.5)


def crowd(rnd, n, xs, ys, pool=STREAMERS, hmin=1.6, hmax=1.86, behind=None):
    for _ in range(n):
        cutout(rnd.choice(pool), rnd.uniform(*xs), rnd.uniform(*ys), h=rnd.uniform(hmin, hmax), pose=rnd.choice(('hip', 'hips')), flip=rnd.random() < .5, behind=behind)


def bench(name, x, y, color='#c97a3a', w=1.6):
    B = [box(name, (w, 0.45, 0.08), (x, y, 0.42), mat_plain(name + '-seat', color, rough=0.6))]
    for sx in (-w / 2 + 0.1, w / 2 - 0.1):
        B.append(box(f'{name} leg {sx:.1f}', (0.08, 0.4, 0.42), (x + sx, y, 0), mat_plain('bench-leg', '#222', metal=0.6)))
    return B


def ring_light(name, x, y, h=1.7):
    m = mat_plain('stand', '#1d1d20', metal=0.6)
    o = [rod(name + ' pole', (x, y, 0), (x, y, h), 0.015, m)]
    t = bpy.ops.mesh.primitive_torus_add(major_radius=0.28, minor_radius=0.03, location=(x, y, h + 0.28), rotation=(math.radians(90), 0, 0))
    r = bpy.context.active_object
    r.name = name + ' ring'
    r.data.materials.append(lit(name + '-ring', '#fff8ee', 8))
    o.append(r)
    for j in range(3):
        a = j / 3 * math.tau
        o.append(rod(f'{name} leg {j}', (x, y, 0.3), (x + 0.3 * math.cos(a), y + 0.3 * math.sin(a), 0), 0.012, m))
    return o


def umbrella(name, x, y, color, h=2.3, r=1.3):
    o = [cyl(name + ' pole', 0.025, h, (x, y, 0), mat_plain('umb-pole', '#eeeeee', metal=0.3))]
    o.append(cyl(name + ' top', r, 0.35, (x, y, h - 0.2), mat_plain(name + '-c', color, rough=0.7), r2=0.05, verts=12))
    return o


# ======================================================================= Bayfront Park (day)
def build_bayfront():
    """The lawn at Bayfront Park: the amphitheatre's white sails over the bay, palms, the fountain and the skate path."""
    streetkit.light_scene('day', samples=40)
    FY = 9.0
    room = make_room('sl-bayfront', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('lawn', '#7fb35a', '#6a9e48', 18, 0.9, bump=0.2)))
    plane('Path', (60, 1.6), (0, 6.2, 0.004), mat_textured('path', '#d8d0c2', '#c9c0b0', 4, 0.8, bump=0.05))
    # the bay behind, with Miami Beach far off
    plane('Bay', (200, 40), (0, FY + 22, 0.0), mat_water('bay', '#1d7fa6'))
    for k in range(9):
        x = -40 + k * 10 + random.Random(k).uniform(-2, 2)
        box(f'Beach tower {k}', (2.4, 1.5, random.Random(k).uniform(3, 7)), (x, FY + 40, 0), mat_plain('far-tower', '#cfe2ea', rough=0.5))
    # the amphitheatre: white tensile sails on masts
    sail = mat_plain('sail', '#fbfaf6', rough=0.6)
    for k, x in enumerate((-6.5, -2.5, 1.5, 5.5)):
        mesh(f'Sail {k}', [(x - 2.2, FY, 2.0), (x + 2.2, FY, 2.0), (x, FY + 0.4, 5.2), (x, FY - 1.4, 3.0)], [(0, 1, 2), (0, 3, 1), (1, 3, 2), (2, 3, 0)], sail)
        rod(f'Mast {k}', (x, FY + 0.4, 0), (x, FY + 0.4, 5.4), 0.06, mat_plain('mast', '#d9dcdf', metal=0.6))
    box('Stage', (12, 3, 0.9), (0, FY + 1.2, 0), mat_plain('stage', '#e6e1d6'))
    for k in range(3):
        palm(f'Park palm {k}', [-11, 10, 13][k], FY + [0.5, 0.2, 2.0][k], h=[8, 7.5, 8.5][k], lean=(0.4 - k * .3, 0), seed=40 + k, dark=False)
    sign_board('Park sign', 'BAYFRONT PARK', (-7.6, FY - 2.2, 0.0), 3.0, 0.7, '#1b2a3a', SUN, glow=0.4)
    # props: the fountain (left), a bench with a skateboard (right)
    F = [cyl('Fountain basin', 1.3, 0.45, (-3.6, 7.0, 0), mat_plain('basin', '#e8e2d6', rough=0.6), verts=48),
         cyl('Fountain water', 1.2, 0.05, (-3.6, 7.0, 0.42), mat_water('fountain', '#3aa9c8'), verts=48),
         cyl('Fountain jet', 0.08, 1.2, (-3.6, 7.0, 0.45), mat_glass('jet', '#e8f8ff', 0.05))]
    room.prop('Fountain', F)
    B = bench('Park bench', 3.6, 7.2) + [box('Skateboard', (0.8, 0.22, 0.03), (2.9, 6.9, 0.08), mat_plain('deck', '#ff6b5e'))]
    room.prop('Bench', B)
    rnd = random.Random(3)
    crowd(rnd, 6, (-10, 10), (FY - 3.0, FY - 1.0))
    cutout('tiny-tee', 6.5, 6.4, h=1.7, flip=True)
    return room, 'day'


# ======================================================================= Miami Worldcenter (night, under the screens)
def build_worldcenter():
    """The plaza at Miami Worldcenter at night: the tower's glass, two giant LED screens, a shopfront row and people
    filming everything."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#1a2140'), 0.6)
    FY = 9.4
    room = make_room('sl-worldcenter', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('plaza', '#9da2a8', '#8d9298', '#6f7378', size=1.2, rough=0.35, coat=0.4)))
    box('Tower', (14, 0.4, 14), (2, FY + 2.0, 0), mat_glass('tower-glass', '#2a3a5a', 0.05))
    for k in range(12):
        box(f'Tower floor {k}', (14, 0.05, 0.06), (2, FY + 1.75, 1.2 * k + 0.6), lit(f'tower-band{k}', '#a8c8ff', 0.6 if k % 3 else 1.6))
    box('Shopfront', (20, 0.4, 3.6), (0, FY, 0), mat_plain('shop', '#1d1d24', rough=0.4))
    for k, (x, c) in enumerate(((-7, '#ffe6c4'), (-2.4, '#d6f3ff'), (2.4, '#ffe6c4'), (7, '#e8dcff'))):
        box(f'Shop window {k}', (3.6, 0.05, 2.6), (x, FY - 0.22, 0.2), lit(f'shopwin{k}', c, 1.4))
    panel('Big screen', (8.0, 4.5), (-4.4, FY - 0.3, 4.2), stream_ui('wc-screen1', title='LIVE', viewers='212K', accent=PURPLE), glow=2.0, rough=1.0)
    panel('Side screen', (5.0, 4.5), (5.6, FY - 0.3, 4.2), banner('wc-screen2', 'GO LIVE', 1000, 900, bg=PURPLE, sub='MIAMI WORLDCENTER', sub_fg='#e6dcff'), glow=2.0, rough=1.0)
    area_light('Screen spill', (-2, FY - 2, 6), (10, 3), 900, hexrgb('#b9a0ff'), rot=(60, 0, 0))
    led_strip('Canopy LED', -10, 10, FY - 0.4, 3.7, MINT, strength=12, light=200)
    rnd = random.Random(11)
    crowd(rnd, 7, (-9, 9), (FY - 3.2, FY - 1.2))
    # props: a ring-light setup (left) and planters with palms (right)
    room.prop('Ring light', ring_light('Plaza ring', -3.4, 6.6))
    P = [box('Planter', (1.4, 1.4, 0.7), (3.8, 7.0, 0), mat_plain('planter', '#2a2a30', rough=0.4), bev=0.04)]
    P += palm('Planter palm', 3.8, 7.0, h=3.2, lean=(0.2, 0), seed=9, dark=False, scale=0.55)
    room.prop('Planter', P)
    return room, 'night'


# ======================================================================= Design District (day)
def build_designdistrict():
    """The Design District's plaza: gold perforated boutiques, a black glass storefront, the Fly's Eye Dome and a
    sneaker queue round the corner."""
    streetkit.light_scene('day', samples=40)
    FY = 9.2
    room = make_room('sl-designdistrict', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('dd-paving', '#e8e2d6', '#ddd6c8', '#bfb7a8', size=0.9, rough=0.4)))
    gold = mat_textured('gold-panel', '#d8b36a', '#b8924a', 40, 0.35, metal=0.7, bump=0.2)
    box('Gold boutique', (8, 0.5, 6), (-6, FY + 0.3, 0), gold)
    box('Gold boutique glass', (4.0, 0.05, 2.8), (-6, FY, 0.1), mat_glass('dd-glass', '#cfe6ee', 0.03))
    box('Black boutique', (8, 0.5, 5), (4.5, FY + 0.3, 0), mat_plain('black-store', '#151518', rough=0.15, coat=1.0))
    box('Black boutique window', (5.0, 0.05, 2.6), (4.5, FY, 0.2), lit('dd-black-in', '#fff2dc', 1.2))
    painted_text('Gold sign', 'DESIGN DISTRICT', (-6, FY - 0.05, 3.6), 0.42, '#3a2a12', 'caps')
    painted_text('Black sign', 'MIAMI', (4.5, FY - 0.05, 3.4), 0.36, '#e8d7a8', 'caps')
    # the dome: a geodesic glass ball
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=2.0, location=(0.4, FY - 2.6, 2.0))
    d = bpy.context.active_object
    d.name = 'Fly Eye Dome'
    d.data.materials.append(mat_glass('dome-glass', '#e8f4fb', 0.05))
    bpy.ops.object.modifier_add(type='WIREFRAME')
    d.modifiers['Wireframe'].thickness = 0.04
    d.modifiers['Wireframe'].use_replace = False
    d.data.materials.append(mat_plain('dome-frame', '#e6e8ea', metal=0.8, rough=0.3))
    for k, x in enumerate((-12, 11)):
        palm(f'DD palm {k}', x, FY - 0.2, h=7.5, lean=(0.3 if k else -0.3, 0), seed=60 + k, dark=False)
    # props: shopping bags on a bench (left), a sneaker-box stack (right)
    B = bench('DD bench', -3.4, 7.0, '#e8e2d6', 1.8)
    for k, c in enumerate(('#d8b36a', '#151518', '#ffffff')):
        B.append(box(f'Bag {k}', (0.32, 0.14, 0.4), (-4.0 + k * 0.42, 7.0, 0.5), mat_plain(f'bag{k}', c, rough=0.5)))
    room.prop('Bench', B)
    X = [box(f'Shoe box {k}', (0.5, 0.32, 0.18), (3.6 + (k % 2) * 0.05, 7.1, 0.18 * k), mat_plain(f'shoebox{k}', ['#ff6b2c', '#151518', '#ffffff', '#2fd0c4'][k % 4], rough=0.6)) for k in range(5)]
    room.prop('Sneaker boxes', X)
    rnd = random.Random(21)
    crowd(rnd, 5, (-10, 10), (FY - 3.4, FY - 1.6))
    return room, 'day'


# ======================================================================= Edgewater Loft (your studio, golden hour)
def build_edgewater():
    """Your loft studio on the top floor: floor-to-ceiling glass over Biscayne Bay at golden hour, three cameras on a
    set, a green screen, the couch and the subathon timer."""
    streetkit.light_scene('golden', samples=40)
    FY = 8.0
    room = make_room('sl-edgewater', seam_for(FY))
    room.floor_catcher(ground(FY, mat_planks('loft-oak', '#c9a27a', '#a8825c', '#5a4632', plank=(1.8, 0.2))))
    plane('Bay below', (200, 60), (0, FY + 40, -18), mat_water('loft-bay', '#2a6f9a'))
    for k in range(10):
        r = random.Random(k)
        box(f'Far tower {k}', (2.6, 2, r.uniform(8, 22)), (-40 + k * 9, FY + 34, -18), mat_plain('far', '#c8b8c8', rough=0.5))
    box('Ceiling', (24, 10, 0.2), (0, FY - 4, 4.4), mat_plain('loft-ceiling', '#f4f1ea'))
    for k in range(7):
        box(f'Mullion {k}', (0.08, 0.12, 4.4), (-9 + k * 3, FY + 0.1, 0), mat_plain('mullion', '#1c1e22', metal=0.6))
    box('Glass', (20, 0.03, 4.4), (0, FY + 0.12, 0), mat_glass('loft-glass', '#eef6fa', 0.02))
    box('Sill', (20, 0.4, 0.3), (0, FY - 0.05, 0), mat_plain('sill', '#2a2a2e'))
    gs = mat_plain('green', '#2fb34a', rough=0.95)
    box('Green screen', (3.0, 0.05, 3.0), (-7.2, FY - 0.6, 0), gs)
    box('Timer case', (2.3, 0.08, 0.8), (3.2, FY - 0.4, 3.0), mat_plain('timer-case', '#111'), bev=0.02)

    def timer(im, d):
        d.rectangle((0, 0, 1200, 400), fill='#0a0a0c')
        d.text((80, 60), '41:12:07', font=font(230), fill='#b18cff')
        d.text((80, 320), 'SUBATHON  ·  +30s PER SUB', font=font(46), fill='#d9c8ff')
    panel('Timer', (2.2, 0.72), (3.2, FY - 0.45, 3.04), tex('loft-timer', 1200, 400, timer), glow=3.0)
    neon_text('Loft neon', 'EDGEWATER LOFT', (-1.6, FY - 0.3, 3.2), 0.24, PURPLE, 'caps', light=30, strength=20)
    led_strip('Desk LED', -3.4, 0.4, FY - 1.2, 0.76, PURPLE, strength=14, light=60)
    box('Desk', (3.8, 0.9, 0.06), (-1.5, FY - 1.6, 0.74), mat_plain('desk', '#1b1b1f', rough=0.4))
    for k, x in enumerate((-2.4, -0.6)):
        panel(f'Monitor {k}', (1.3, 0.75), (x, FY - 1.3, 0.9), stream_ui(f'loft-mon{k}', title='LIVE', viewers='88.4K'), glow=1.6, rough=1.0)
    cm = mat_textured('loft-couch', '#e6dccb', '#d0c4b0', 30, 0.9, bump=0.2)
    couch = [box('Couch base', (2.6, 0.95, 0.42), (2.8, 6.4, 0.0), cm, bev=0.06),
             box('Couch back', (2.6, 0.25, 0.5), (2.8, 6.8, 0.42), cm, bev=0.08),
             box('Cushion', (0.5, 0.15, 0.4), (2.1, 6.55, 0.45), mat_plain('cushion-p', PURPLE, rough=0.8), rot=(-15, 0, 10), bev=0.06)]
    room.prop('Couch', couch)
    cam = []
    for k, (x, y) in enumerate(((-3.6, 6.1), (-1.6, 6.5))):
        for j in range(3):
            a = j / 3 * math.tau + 0.4
            cam.append(rod(f'Tripod {k} leg {j}', (x, y, 1.25), (x + 0.4 * math.cos(a), y + 0.4 * math.sin(a), 0), 0.015, mat_plain('tripod', '#1d1d20', metal=0.5)))
        cam.append(box(f'Camera {k}', (0.22, 0.38, 0.2), (x, y, 1.25), mat_plain('cam', '#151517', rough=0.35), rot=(0, 0, 30 if k else 15), bev=0.015))
        cam.append(sphere(f'Tally {k}', 0.015, (x, y - 0.16, 1.47), lit(f'tally{k}', '#ff2a2a', 25)))
    room.prop('Cameras', cam)
    cutout('ludwig', 0.8, FY - 1.9, h=1.8, pose='hips')
    return room, 'golden'


# ======================================================================= The Grove House (day)
def build_grovehouse():
    """The Grove House's pool deck: stacked glass boxes under banyans, an LED name sign, ring lights round the pool
    and housemates filming."""
    streetkit.light_scene('day', samples=40)
    FY = 10.0
    room = make_room('sl-grovehouse', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('deck', '#e9e2d4', '#ded6c6', '#c4bba8', size=0.8, rough=0.45)))
    plane('Pool', (9, 3.0), (0.6, FY - 2.6, 0.01), mat_water('house-pool', '#1fa6c8'))
    box('Pool edge', (9.4, 3.4, 0.05), (0.6, FY - 2.6, 0.0), mat_plain('coping', '#f4f0e6'))
    box('Ground floor', (16, 4, 3.6), (0, FY + 2, 0), mat_glass('house-glass', '#dfeef4', 0.03))
    box('Ground slab', (16.4, 4.4, 0.25), (0, FY + 2, 3.6), mat_plain('slab', '#fbfaf7'))
    box('Upper floor', (11, 4, 3.0), (2.5, FY + 2.6, 3.85), mat_plain('upper', '#fbfaf7'))
    box('Upper glass', (8, 0.05, 2.2), (2.5, FY + 0.58, 4.2), mat_glass('upper-glass', '#cfe6ee', 0.03))
    for k in range(4):
        box(f'Inside light {k}', (2.5, 0.05, 2.6), (-6 + k * 4, FY + 0.5, 0.4), lit(f'house-in{k}', '#fff2dc', 0.8))
    neon_text('House sign', 'GROVE HOUSE', (-4.8, FY - 0.2, 4.4), 0.42, PURPLE, 'caps', light=60, strength=18)
    for k, (x, h) in enumerate(((-11, 9), (11.5, 8.5))):
        cyl(f'Banyan {k} trunk', 0.6, h - 3, (x, FY + 1.5, 0), mat_textured('banyan', '#7a6a58', '#5e5040', 20, 0.9, bump=0.4), r2=0.4)
        sphere(f'Banyan {k} crown', 3.6, (x, FY + 1.5, h), mat_textured('banyan-leaf', '#4f8a3c', '#3a6e2e', 10, 0.8, bump=0.3), scale=(1.4, 1, .7))
    room.prop('Ring light', ring_light('Pool ring', -4.2, 6.6))
    L = []
    for k in range(2):
        L += [box(f'Lounger {k}', (0.7, 1.9, 0.3), (3.2 + k * 1.1, 6.9, 0.0), mat_plain('lounger', '#ffffff', rough=0.5), bev=0.04),
              box(f'Lounger {k} back', (0.7, 0.6, 0.06), (3.2 + k * 1.1, 7.7, 0.45), mat_plain('lounger', '#ffffff', rough=0.5), rot=(40, 0, 0))]
    room.prop('Loungers', L)
    for npc, x, y, fl in (('alix-earle', -2.0, FY - 1.0, False), ('fanum', 5.8, FY - 1.2, True), ('duke-dennis', -6.5, FY - 0.9, False), ('emiru', 7.6, FY - 1.0, True)):
        cutout(npc, x, y, h=1.75, flip=fl, pose='hips' if fl else 'hip')
    return room, 'day'


# ======================================================================= Bird Bowl (night, inside)
def build_birdbowl():
    """Inside Bird Bowl: glossy maple lanes running away, the pin deck lit at the end, retro score screens overhead,
    an arcade row and the neon name."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#1a1628'), 0.4)
    FY = 14.0
    room = make_room('sl-birdbowl', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('bowl-carpet', '#2a1f4a', '#3a2a5a', 30, 0.95, bump=0.2), depth=40))
    lane = mat_wood('lane', '#e6c48c', '#c79c62', scale=6, rough=0.12, coat=1.0)
    for k in range(6):
        x = -7.5 + k * 3
        plane(f'Lane {k}', (1.9, 12), (x, FY - 6, 0.01), lane)
        plane(f'Gutter {k}', (0.3, 12), (x + 1.1, FY - 6, 0.005), mat_plain('gutter', '#3a3a40', metal=0.5))
        for j in range(10):
            row, i = divmod(j, 4) if j < 4 else (None, None)
        for j, (dx, dy) in enumerate(((0, 0), (-.15, .25), (.15, .25), (-.3, .5), (0, .5), (.3, .5))):
            cyl(f'Pin {k}-{j}', 0.06, 0.38, (x + dx, FY - 0.6 + dy, 0), mat_plain('pin', '#fbfaf6', rough=0.3), r2=0.04, verts=16)
    box('Pin deck wall', (20, 0.3, 1.6), (0, FY + 0.1, 0), mat_plain('pindeck', '#14121c'))
    area_light('Pin deck light', (0, FY - 1.2, 1.4), (18, 0.4), 800, hexrgb('#fff4dc'), rot=(-60, 0, 0))
    box('Masking', (20, 0.3, 1.6), (0, FY + 0.1, 1.6), mat_plain('masking', '#1f1a3a'))
    for k in range(6):
        panel(f'Score {k}', (1.6, 0.9), (-7.5 + k * 3, FY - 2.4, 2.8), banner(f'score{k}', ['STRIKE!', '9 / -', 'X X X', 'SPARE', '7 2', 'TURKEY'][k], 800, 450, bg='#120c2a', fg=[SUN, MINT, CORAL][k % 3]), glow=2.2, rough=1.0)
    neon_text('Bowl neon', 'BIRD BOWL', (0, FY + 0.0, 2.25), 0.5, CORAL, 'caps', light=80, strength=24)
    for k in range(5):
        x = -9 + k * 1.1
        box(f'Arcade {k}', (0.9, 0.8, 1.8), (x, 5.8, 0), mat_plain(f'arcade{k}', ['#2f6fd8', '#d7263d', '#151518', PURPLE, '#ffc93c'][k], rough=0.4), bev=0.03)
    # props: the ball return (left), a scoring console with a pitcher (right)
    R = [box('Ball return', (0.7, 1.4, 0.7), (-3.0, 6.6, 0), mat_plain('return', '#2a2440', rough=0.4), bev=0.08)]
    for k, c in enumerate((PURPLE, CORAL, MINT)):
        R.append(sphere(f'Ball {k}', 0.11, (-3.15 + k * 0.15, 6.3 + k * 0.2, 0.8), mat_plain(f'ball{k}', c, rough=0.1, coat=1.0)))
    room.prop('Ball return', R)
    C = [box('Console', (1.2, 0.6, 0.85), (3.4, 6.8, 0), mat_plain('console', '#1b1830', rough=0.4), bev=0.04),
         box('Console screen', (0.9, 0.05, 0.5), (3.4, 6.48, 0.9), lit('console-scr', '#6fd8ff', 2.4), rot=(-20, 0, 0)),
         cyl('Pitcher', 0.09, 0.24, (3.0, 6.8, 0.85), mat_glass('pitcher', '#ffd98a', 0.05))]
    room.prop('Console', C)
    cutout('coach-ozzy', -1.0, 9.0, h=1.74)
    cutout('jynxzi', 1.4, 9.6, h=1.78, pose='hips', flip=True)
    return room, 'night'


# ======================================================================= Homestead-Miami Speedway (day, pit lane)
def build_speedway():
    """Pit lane at Homestead-Miami Speedway: the red-and-white grandstand behind the track, pit garages, a race car on
    jacks, tyre stacks and the timing tower."""
    streetkit.light_scene('day', samples=40)
    FY = 12.0
    room = make_room('sl-speedway', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('pit-asphalt', '#5a5c62', '#4b4d53', 3, 0.7, bump=0.05), depth=40))
    plane('Pit line', (60, 0.12), (0, 7.4, 0.004), mat_plain('pitline', '#f4f1ea'))
    plane('Track', (80, 3.5), (0, FY - 1.2, 0.003), mat_textured('track', '#45474d', '#3b3d43', 2, 0.6))
    for k in range(16):
        box(f'Kerb {k}', (1.0, 0.4, 0.05), (-15 + k * 2, FY - 3.1, 0), mat_plain('kerbr' if k % 2 else 'kerbw', '#d7263d' if k % 2 else '#f4f1ea'))
    for r in range(7):
        box(f'Stand {r}', (60, 0.9, 0.5), (0, FY + 1 + r * 0.9, r * 0.6), mat_plain(f'standc{r % 2}', '#d7263d' if r % 2 else '#c8ced6', rough=0.6))
    box('Stand roof', (60, 3, 0.2), (0, FY + 5, 6.0), mat_plain('stand-roof', '#eef1f3', metal=0.3))
    sign_board('Track sign', 'HOMESTEAD-MIAMI SPEEDWAY', (0, FY + 0.4, 6.3), 10.0, 1.0, '#151518', '#ffffff', glow=0.4)
    box('Timing tower', (1.2, 1.2, 7), (9, FY - 0.2, 0), mat_plain('tower', '#151518'))
    panel('Timing', (1.0, 5.5), (9, FY - 0.82, 1.2), banner('timing', '1  2  3  4  5  6', 300, 1600, bg='#151518', fg=SUN), glow=1.6, rough=1.0)
    for k in range(4):
        box(f'Garage {k}', (3.4, 0.3, 3), (-12 + k * 4, 9.2, 0), mat_plain(f'garage{k}', '#e6e3dc', rough=0.6))
        box(f'Garage door {k}', (2.8, 0.05, 2.4), (-12 + k * 4, 9.04, 0), lit(f'garage-in{k}', '#fff4e0', 0.6) if k % 2 else mat_plain('roll', '#9aa0a8', metal=0.5))
    # props: a race car on jacks (left), a tyre stack (right)
    paint = mat_plain('racecar', '#ff6b2c', rough=0.25, coat=1.0)
    Car = [box('Race car body', (3.6, 1.6, 0.5), (-3.2, 6.6, 0.4), paint, bev=0.15),
           box('Race car cabin', (1.3, 1.1, 0.5), (-3.4, 6.6, 0.85), mat_plain('race-glass', '#151518', rough=0.05, coat=1), bev=0.1),
           box('Race car wing', (0.3, 1.8, 0.06), (-5.0, 6.6, 1.1), paint)]
    for wx in (-4.4, -2.0):
        Car.append(cyl(f'Race tyre {wx}', 0.34, 1.7, (wx, 5.75, 0.36), mat_plain('slick', '#141416', rough=0.6), rot=(-90, 0, 0), verts=36))
    room.prop('Race car', Car)
    T = []
    for s in range(2):
        for k in range(4):
            T.append(cyl(f'Tyre {s}-{k}', 0.34, 0.26, (3.4 + s * 0.75, 6.9, k * 0.26), mat_plain('slick', '#141416', rough=0.6), verts=32))
    room.prop('Tyres', T)
    cutout('cleetus-mcfarland', 0.4, 8.6, h=1.8, pose='hips')
    cutout('shop-owner', 5.6, 8.9, h=1.74, flip=True)
    return room, 'day'


# ======================================================================= Jungle Island (day)
def build_jungleisland():
    """Jungle Island: palms and banyans, the thatched dome, the zip line over the lagoon, flamingos and a parrot perch."""
    streetkit.light_scene('day', samples=40)
    FY = 10.0
    room = make_room('sl-jungleisland', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('jungle-path', '#c9b38a', '#b49e76', 6, 0.9, bump=0.2)))
    plane('Lagoon', (14, 4), (2, FY - 2.4, 0.01), mat_water('lagoon', '#2a9a8c'))
    leaf = mat_textured('jungle-leaf', '#3f8a3a', '#2f6e2e', 10, 0.8, bump=0.3)
    for k in range(9):
        r = random.Random(k)
        sphere(f'Bush {k}', r.uniform(1.6, 2.6), (-14 + k * 3.6, FY + 1.0 + r.uniform(0, 2), r.uniform(0.6, 2)), leaf, scale=(1.3, 1, 1))
    sphere('Thatch dome', 4.0, (-5, FY + 4, 0), mat_textured('thatch', '#c49a5a', '#a87e44', 30, 0.95, bump=0.5), scale=(1.4, 1.2, 0.9))
    rod('Zip tower', (7.5, FY + 0.5, 0), (7.5, FY + 0.5, 6.5), 0.18, mat_plain('zip-wood', '#7a5a3a'))
    box('Zip platform', (1.6, 1.6, 0.2), (7.5, FY + 0.5, 6.4), mat_plain('zip-wood', '#7a5a3a'))
    rod('Zip line', (7.5, FY + 0.5, 6.6), (-12, FY - 1, 2.0), 0.015, mat_plain('cable', '#333', metal=0.8))
    for k in range(3):
        palm(f'Jungle palm {k}', [-11, 4, 12][k], FY + [0.5, 2.5, 1.0][k], h=[8, 9, 7.5][k], lean=(0.3 - k * .3, 0), seed=80 + k, dark=False)
    sign_board('Jungle sign', 'JUNGLE ISLAND', (-1.2, FY - 0.4, 3.0), 3.2, 0.8, '#2f5a2a', SUN, glow=0.3)
    for k in range(6):
        x = 3 + k * 0.7
        rod(f'Flamingo leg {k}', (x, FY - 2.2, 0), (x, FY - 2.2, 0.7), 0.012, mat_plain('flam-leg', '#ff8fb0'))
        sphere(f'Flamingo {k}', 0.22, (x, FY - 2.2, 0.85), mat_plain('flamingo', '#ff7aa2', rough=0.7), scale=(1.4, 0.8, 0.9))
    # props: a parrot perch (left), a feeding cart (right)
    Pp = [rod('Perch post', (-3.6, 6.8, 0), (-3.6, 6.8, 1.6), 0.04, mat_plain('perch', '#7a5a3a')),
          rod('Perch bar', (-4.1, 6.8, 1.6), (-3.1, 6.8, 1.6), 0.03, mat_plain('perch', '#7a5a3a'))]
    for k, c in enumerate(('#e8382a', '#2f8ce0', '#f2b705')):
        Pp.append(sphere(f'Parrot {k}', 0.1, (-3.95 + k * 0.32, 6.8, 1.75), mat_plain(f'parrot{k}', c, rough=0.6), scale=(0.8, 0.8, 1.4)))
    room.prop('Parrot perch', Pp)
    Cc = [box('Feed cart', (1.3, 0.7, 0.9), (3.4, 6.9, 0.25), mat_plain('cart', '#4f9a3c', rough=0.5), bev=0.04)]
    Cc += umbrella('Cart umbrella', 3.4, 6.9, SUN, h=2.2, r=0.9)
    room.prop('Feed cart', Cc)
    cutout('ryan-trahan', 0.6, 9.75, h=1.78)  # on the bank behind the lagoon (it ends at y 9.6), not on the water
    return room, 'day'


# ======================================================================= Frost Science (inside, the aquarium)
def build_frost():
    """Inside Frost Science: the deep tank's huge window with sharks and rays drifting past, the cone's ribs overhead,
    blue light on the floor and a planetarium poster."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#0a1a2a'), 0.5)
    FY = 9.0
    room = make_room('sl-frost', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('frost-floor', '#2a3440', '#222c36', 4, 0.25, coat=0.6, bump=0.03)))
    box('Tank wall', (24, 0.4, 5.5), (0, FY + 0.2, 0), mat_plain('tank-wall', '#101820'))
    plane('Tank water', (16, 4.4), (0, FY + 3, 2.4), mat_emit('tank-blue', '#1f6f9a', 1.6), rot=(90, 0, 0))
    box('Tank glass', (16, 0.05, 4.4), (0, FY - 0.05, 0.4), mat_glass('tank-glass', '#d8f0ff', 0.02))
    for k in range(5):
        r = random.Random(k)
        sphere(f'Shark {k}', 0.5, (-6 + k * 3, FY + 2 + r.uniform(0, 2), r.uniform(1.2, 4)), mat_plain('shark', '#3a4a58', rough=0.5), scale=(3, 0.6, 0.6))
    for k in range(3):
        sphere(f'Ray {k}', 0.6, (-4 + k * 4, FY + 1.5, 1.0 + k), mat_plain('ray', '#4a5a66'), scale=(1.4, 1.4, 0.15))
    area_light('Tank glow', (0, FY - 1.5, 2.5), (16, 4), 1400, hexrgb('#4fb8e8'), rot=(90, 0, 0))
    painted_text('Frost sign', 'FROST SCIENCE', (-8.4, FY - 0.1, 4.8), 0.34, '#bfe6ff', 'caps')
    panel('Planetarium poster', (1.6, 2.2), (9.6, FY - 0.1, 1.0), banner('planet', 'PLANETARIUM', 640, 880, bg='#140c3a', fg='#ffd98a', sub='SHOWS HOURLY', sub_fg='#bfa8ff'), glow=1.4, rough=1.0)
    B = bench('Frost bench', -3.4, 7.0, '#1d2a36', 2.0)
    room.prop('Bench', B)
    room.prop('Ring light', ring_light('Frost ring', 3.6, 6.8))
    rnd = random.Random(31)
    crowd(rnd, 4, (-7, 7), (FY - 2.2, FY - 1.2))
    return room, 'night'


# ======================================================================= Vizcaya (golden hour, the terrace)
def build_vizcaya():
    """Vizcaya's bay terrace at golden hour: the villa's coral-stone arcade, balustrades, the stone barge in the bay and
    a cosplay shoot on the steps."""
    streetkit.light_scene('golden', samples=40)
    FY = 10.0
    room = make_room('sl-vizcaya', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('viz-stone', '#e2d2b0', '#d6c4a0', '#b8a47c', size=0.7, rough=0.6)))
    stone = mat_textured('coral-stone', '#e6d6b4', '#cdb98e', 14, 0.85, bump=0.4)
    box('Villa', (22, 2, 7), (0, FY + 1.5, 0), stone)
    for k in range(7):
        x = -9 + k * 3
        box(f'Arch {k}', (1.8, 0.1, 2.8), (x, FY + 0.48, 0.2), mat_plain('arch-shadow', '#5a4632'))
        cyl(f'Arch top {k}', 0.9, 0.12, (x, FY + 0.45, 3.0), mat_plain('arch-shadow', '#5a4632'), rot=(90, 0, 0), verts=24)
    box('Roof', (23, 2.6, 0.6), (0, FY + 1.5, 7.0), mat_tiles('viz-roof', '#c8643c', '#b9573a', '#8a3a24', size=0.3, rough=0.7))
    painted_text('Viz sign', 'VIZCAYA', (0, FY + 0.4, 5.4), 0.6, '#7a5a36', 'deco')
    for k in range(20):
        cyl(f'Baluster {k}', 0.08, 0.8, (-9.5 + k, FY - 1.2, 0), stone, r2=0.05, verts=12)
    box('Balustrade rail', (20, 0.25, 0.12), (0, FY - 1.2, 0.8), stone)
    for k in range(2):
        palm(f'Viz palm {k}', [-12, 12][k], FY - 0.2, h=8, lean=(0.4 - k * .8, 0), seed=90 + k, dark=False)
    U = [box('Urn base', (0.6, 0.6, 0.6), (-3.8, 6.9, 0), stone), sphere('Urn', 0.42, (-3.8, 6.9, 0.95), stone, scale=(1, 1, 0.9)),
         sphere('Urn plant', 0.5, (-3.8, 6.9, 1.4), mat_textured('urn-plant', '#4f8a3c', '#3a6e2e', 10, 0.8, bump=0.3))]
    room.prop('Urn', U)
    Cam = [rod(f'Photo tripod {j}', (3.6, 6.8, 1.3), (3.6 + 0.35 * math.cos(j * 2.1), 6.8 + 0.35 * math.sin(j * 2.1), 0), 0.015, mat_plain('tripod', '#1d1d20', metal=0.5)) for j in range(3)]
    Cam.append(box('Photo camera', (0.2, 0.3, 0.18), (3.6, 6.8, 1.32), mat_plain('cam', '#151517', rough=0.35), bev=0.015))
    Cam.append(box('Reflector', (0.9, 0.02, 0.9), (4.6, 7.2, 1.1), mat_plain('reflector', '#f2d07a', metal=0.8, rough=0.2), rot=(0, 0, 30)))
    room.prop('Photo kit', Cam)
    cutout('coco-lux', 0.4, 8.8, h=1.72, pose='hips')
    cutout('gigi-park', -1.6, 9.2, h=1.7)
    return room, 'golden'


# ======================================================================= Venetian Pool (day)
def build_venetianpool():
    """Venetian Pool: the lagoon of spring water in an old coral-rock quarry, the waterfall and grotto, striped loggia
    towers with clay roofs and palms."""
    streetkit.light_scene('day', samples=40)
    FY = 11.0
    room = make_room('sl-venetianpool', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('vp-deck', '#e8d6b0', '#d8c49c', 8, 0.7, bump=0.15)))
    plane('Lagoon', (20, 4.6), (0, FY - 2.6, 0.01), mat_water('vp-water', '#2fb8c8'))
    rock = mat_textured('coral-rock', '#d8c39a', '#b8a078', 10, 0.95, bump=0.8)
    for k in range(10):
        r = random.Random(k)
        sphere(f'Rock {k}', r.uniform(0.8, 1.6), (-10 + k * 2.2, FY - 0.4, 0.3), rock, scale=(1.3, 1, r.uniform(0.6, 1.2)))
    sphere('Grotto', 3.0, (-4, FY + 0.6, 1.2), rock, scale=(1.4, 1, 1))
    box('Grotto mouth', (2.0, 0.1, 1.6), (-4, FY - 1.6, 0.2), mat_plain('grotto-dark', '#2a2418'))
    plane('Waterfall', (1.6, 2.6), (-1.6, FY - 0.6, 0.2), mat_glass('falls', '#e8f8ff', 0.15), rot=(90, 0, 0))
    for k, x in enumerate((4.5, 9.5)):
        box(f'Loggia {k}', (2.6, 2.6, 6), (x, FY + 1.0, 0), mat_plain('loggia', '#f3e2c0'))
        for j in range(4):
            box(f'Loggia {k} stripe {j}', (2.62, 0.05, 0.25), (x, FY - 0.31, 1.2 + j * 1.2), mat_plain('stripe', '#c8643c'))
        cyl(f'Loggia {k} roof', 2.0, 1.4, (x, FY + 1.0, 6.0), mat_tiles('vp-roof', '#c8643c', '#b9573a', '#8a3a24', size=0.3), r2=0.1, verts=4, rot=(0, 0, 45))
    painted_text('VP sign', 'VENETIAN POOL', (7.0, FY - 0.35, 2.4), 0.32, '#7a3a24', 'caps')
    for k in range(3):
        palm(f'VP palm {k}', [-12, 1.5, 13][k], FY + [0.8, 2.0, 0.6][k], h=[8, 9.5, 8][k], lean=(0.3 - k * .3, 0), seed=100 + k, dark=False)
    for k, c in enumerate((CORAL, MINT)):
        room.prop(f'Umbrella {k}', umbrella(f'VP umbrella {k}', [-3.8, 3.8][k], 6.9, c))
    # In the lagoon up to her waist, not standing on it: sunk below the surface and cut off at the waterline.
    cutout('valkyrae', 1.0, 8.9, h=1.72, pose='hips', z=-0.8, behind=(8.9, 0.0))
    return room, 'day'


# ======================================================================= University of Miami (day, the green)
def build_umiami():
    """The University of Miami: the green in front of the stone tower and a lecture hall, the lake beyond, orange and
    green banners on the lamp posts and students everywhere."""
    streetkit.light_scene('day', samples=40)
    FY = 11.0
    room = make_room('sl-umiami', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('quad-grass', '#7fb35a', '#6a9e48', 18, 0.9, bump=0.2)))
    plane('Walk', (2.4, 30), (0, FY - 8, 0.004), mat_tiles('walk', '#e2d6c0', '#d6c8ae', '#b8a88c', size=0.6))
    box('Hall', (16, 3, 6), (-3, FY + 2, 0), mat_plain('hall', '#f2ead8'))
    box('Hall roof', (16.6, 3.6, 0.5), (-3, FY + 2, 6), mat_tiles('um-roof', '#c8643c', '#b9573a', '#8a3a24', size=0.3))
    for k in range(7):
        box(f'Hall window {k}', (1.0, 0.05, 1.6), (-9.5 + k * 2.2, FY + 0.48, 2.4), mat_plain('um-win', '#4a6a80', rough=0.1, coat=1))
    box('Tower', (3, 3, 13), (8, FY + 3, 0), mat_plain('um-tower', '#efe4cc'))
    box('Tower cap', (3.4, 3.4, 0.5), (8, FY + 3, 13), mat_plain('um-tower', '#efe4cc'))
    painted_text('UM sign', 'UNIVERSITY OF MIAMI', (-3, FY + 0.45, 4.6), 0.4, '#005030', 'caps')
    for k in range(4):
        x = -8 + k * 5
        o = [cyl(f'Lamp {k}', 0.06, 3.4, (x, FY - 2.4, 0), mat_plain('lamp', '#2a2a2e', metal=0.6))]
        box(f'Banner {k}', (0.6, 0.02, 1.0), (x + 0.35, FY - 2.4, 2.0), mat_plain(f'umban{k % 2}', '#f47321' if k % 2 else '#005030'))
    for k in range(2):
        palm(f'UM palm {k}', [-12, 12.5][k], FY - 0.5, h=8.5, lean=(0.3 - k * .6, 0), seed=110 + k, dark=False)
    room.prop('Bench', bench('UM bench', -3.6, 7.0, '#2a2a2e', 1.8) + [box('Backpack', (0.32, 0.2, 0.4), (-3.2, 7.0, 0.5), mat_plain('backpack', '#f47321'))])
    room.prop('Bike rack', [rod(f'Rack {k}', (3 + k * 0.4, 7.0, 0), (3 + k * 0.4, 7.0, 0.8), 0.02, mat_plain('rack', '#9aa0a8', metal=0.8)) for k in range(5)])
    rnd = random.Random(41)
    crowd(rnd, 6, (-10, 10), (FY - 3.0, FY - 1.2))
    return room, 'day'


# ======================================================================= Overtown Boxing Club (inside)
def build_gym():
    """Inside Overtown Boxing Club: red brick, a ring under work lights, heavy bags on chains, fight posters and the
    club's name painted on the wall."""
    streetkit.light_scene('day', samples=40)
    roomkit.world_color(hexrgb('#2a2622'), 0.5)
    FY = 9.0
    room = make_room('sl-gym', seam_for(FY))
    room.floor_catcher(ground(FY, mat_planks('gym-floor', '#8a6a4a', '#6e5238', '#2c2018', plank=(2.0, 0.16), rough=0.6)))
    box('Brick wall', (24, 0.3, 6), (0, FY + 0.15, 0), streetkit.mat_brick('gym-brick', '#9c3f2c', '#7a2f22', '#c9b8a6'))
    box('Ceiling', (24, 12, 0.2), (0, FY - 4, 6), mat_plain('gym-ceiling', '#2a2622'))
    painted_text('Gym sign', 'OVERTOWN BOXING CLUB', (0, FY - 0.02, 4.3), 0.52, '#f2e6c8', 'caps')
    for k, (x, c) in enumerate(((-8, '#d7263d'), (-5.6, '#ffc93c'), (6.4, '#2f6fd8'), (8.8, '#d7263d'))):
        panel(f'Poster {k}', (1.6, 2.2), (x, FY - 0.03, 1.2), banner(f'gym-poster{k}', 'FIGHT NIGHT', 640, 880, bg=c, fg='#ffffff', sub='MIAMI', sub_fg='#151518'), glow=0.0, rough=0.8)
    # the ring
    box('Ring apron', (6, 4, 1.0), (0, FY - 2.4, 0), mat_plain('apron', '#151518'))
    plane('Ring canvas', (5.8, 3.8), (0, FY - 2.4, 1.01), mat_plain('canvas', '#2f6fd8', rough=0.8))
    for sx in (-2.9, 2.9):
        for sy in (-1.9, 1.9):
            cyl(f'Post {sx}{sy}', 0.08, 1.6, (sx, FY - 2.4 + sy, 1.0), mat_plain('post', '#d7263d'))
    for k in range(3):
        box(f'Rope {k}', (5.8, 0.04, 0.04), (0, FY - 4.3, 1.4 + k * 0.4), mat_plain('rope', '#f4f1ea'))
    area_light('Ring work light', (0, FY - 2.4, 5.4), (5, 3), 900, hexrgb('#fff4dc'))
    # props: heavy bags (left), a bench with gloves (right)
    Bg = []
    for k, x in enumerate((-4.4, -3.0)):
        Bg += [rod(f'Chain {k}', (x, 6.8, 2.2), (x, 6.8, 3.2), 0.01, mat_plain('chain', '#777', metal=0.9)),
               cyl(f'Heavy bag {k}', 0.22, 1.1, (x, 6.8, 1.1), mat_plain(f'bag{k}', '#151518' if k else '#d7263d', rough=0.4), verts=24)]
    room.prop('Heavy bags', Bg)
    G = bench('Gym bench', 3.6, 7.0, '#3a2a22', 1.6) + [sphere(f'Glove {k}', 0.13, (3.3 + k * 0.3, 7.0, 0.56), mat_plain('glove', '#d7263d', rough=0.4), scale=(1, 0.8, 1.2)) for k in range(2)]
    room.prop('Bench', G)
    cutout('iron-mike-tyler', -1.0, 8.6, h=1.78, pose='hips')
    cutout('jake-paul', 1.6, 8.8, h=1.82, flip=True)
    return room, 'day'


# ======================================================================= Crandon Park Beach (golden morning)
def build_crandon():
    """Crandon Park Beach on Key Biscayne: calm water, palms leaning over the sand, a row of cabanas, paddleboards and
    a beach-football net."""
    streetkit.light_scene('golden', samples=40)
    FY = 12.0
    room = make_room('sl-crandon', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('sand', '#f2e2b8', '#e6d4a6', 8, 0.95, bump=0.3), depth=40))
    plane('Sea', (200, 60), (0, FY + 30, 0.0), mat_water('sea', '#2a9ab8'))
    plane('Shore foam', (200, 0.6), (0, FY + 0.2, 0.006), mat_plain('foam', '#ffffff', rough=0.9))
    for k in range(6):
        x = -12 + k * 4.4
        box(f'Cabana {k}', (2.4, 2.0, 2.2), (x, FY - 1.6, 0), mat_plain(f'cabana{k}', [CORAL, MINT, SUN, '#ffffff', CORAL, MINT][k], rough=0.7))
        box(f'Cabana {k} roof', (2.6, 2.2, 0.15), (x, FY - 1.6, 2.2), mat_plain('cabana-roof', '#fbf8f2'))
    for k in range(4):
        palm(f'Crandon palm {k}', [-13, -6, 6, 13][k], FY + [-0.5, 0.5, 0.2, -0.4][k], h=[8, 9, 8.5, 7.5][k], lean=(0.8 - k * .5, 0), seed=120 + k, dark=False)
    sign_board('Crandon sign', 'CRANDON PARK', (7.6, FY - 3.4, 0.2), 2.8, 0.7, '#1b4a5a', SUN, glow=0.3)
    N = [rod('Net post L', (-4.6, 7.4, 0), (-4.6, 7.4, 1.9), 0.04, mat_plain('netpost', '#e8e2d6')),
         rod('Net post R', (-1.2, 7.4, 0), (-1.2, 7.4, 1.9), 0.04, mat_plain('netpost', '#e8e2d6')),
         box('Net', (3.4, 0.02, 0.8), (-2.9, 7.4, 1.1), mat_plain('net', '#f4f1ea', alpha=0.7)),
         sphere('Ball', 0.12, (-2.0, 6.8, 0.12), mat_plain('beachball', '#ffffff', rough=0.4))]
    room.prop('Net', N)
    Pb = [box(f'Paddleboard {k}', (0.7, 0.1, 3.0), (3.4 + k * 0.6, 7.6, 1.4), mat_plain(f'paddle{k}', [CORAL, MINT, SUN][k], rough=0.3, coat=1), rot=(-12, 0, 6 - k * 6), bev=0.04) for k in range(3)]
    room.prop('Paddleboards', Pb)
    cutout('noah-lyles', 0.8, 9.6, h=1.82, pose='hips')
    cutout('kai-cenat', -1.2, 10.2, h=1.8, flip=True)
    return room, 'golden'


# ======================================================================= Metromover (inside a car, day)
def build_metromover():
    """Inside a Metromover car gliding round downtown: wide windows on the towers and the bay, grab poles, the route
    map and the bench seats."""
    streetkit.light_scene('day', samples=40)
    FY = 4.6
    room = make_room('sl-metromover', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('car-floor', '#3a3d44', '#33363c', 6, 0.6, bump=0.05), depth=12))
    for k in range(14):
        r = random.Random(k)
        box(f'Downtown {k}', (3, 2, r.uniform(10, 40)), (-30 + k * 4.6, FY + 18 + r.uniform(0, 10), -6), mat_glass(f'dt{k % 3}', ['#cfe1f2', '#e4f2f2', '#b8d4e6'][k % 3], 0.05))
    plane('Bay far', (200, 40), (30, FY + 40, -6), mat_water('mm-bay', '#2a8ab0'))
    box('Car wall', (12, 0.15, 2.4), (0, FY + 0.1, 0), mat_plain('car-wall', '#eef1f3'))
    for k in range(3):
        box(f'Car window {k}', (2.6, 0.05, 1.3), (-3.6 + k * 3.6, FY, 0.95), mat_glass(f'car-glass{k}', '#e6f4fa', 0.02))
    box('Car roof', (12, 4, 0.15), (0, FY - 1.8, 2.4), mat_plain('car-roof', '#f4f6f7'))
    led_strip('Car light', -5, 5, FY - 1.0, 2.38, '#ffffff', strength=8, light=200)
    box('Stripe', (12, 0.05, 0.12), (0, FY - 0.0, 0.5), mat_plain('mm-stripe', MINT))
    panel('Route map', (1.4, 0.6), (5.2, FY - 0.03, 1.6), banner('mm-route', 'METROMOVER', 700, 300, bg='#ffffff', fg='#1b6a64', sub='OMNI · INNER · BRICKELL LOOP', sub_fg='#2fd0c4'), glow=0.2, rough=0.6)
    P = [rod(f'Pole {k}', (x, 3.6, 0), (x, 3.6, 2.4), 0.03, mat_plain('pole', '#c9ced4', metal=0.9, rough=0.2)) for k, x in enumerate((-2.2, 2.2))]
    room.prop('Poles', P)
    Sb = [box('Seat', (3.0, 0.5, 0.45), (-3.4, 4.1, 0), mat_plain('seat', '#2fd0c4', rough=0.5), bev=0.04),
          box('Seat back', (3.0, 0.1, 0.5), (-3.4, 4.35, 0.45), mat_plain('seat', '#2fd0c4', rough=0.5), bev=0.03)]
    room.prop('Seat', Sb)
    cutout('dash-delgado', 3.6, 4.0, h=1.74, flip=True)
    return room, 'day'


# ======================================================================= Versailles (night, the ventanita)
def build_versailles():
    """Versailles at night: the white restaurant front with its gold name, mirrored windows full of chandelier light,
    the cafecito window's queue and the sidewalk tables."""
    streetkit.light_scene('night', samples=40)
    FY = 9.2
    room = make_room('sl-versailles', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('vs-sidewalk', '#b8b2a6', '#aaa498', '#8a857a', size=0.8, rough=0.6)))
    box('Restaurant', (22, 0.5, 5), (0, FY + 0.25, 0), mat_plain('vs-white', '#f6f2ea'))
    box('Green band', (22, 0.6, 0.9), (0, FY - 0.1, 3.4), mat_plain('vs-green', '#2e6b4f'))
    neon_text('VS sign', 'VERSAILLES', (0, FY - 0.45, 3.55), 0.6, '#ffd98a', 'deco', light=80, strength=16)
    for k in range(4):
        x = -8 + k * 4.2
        box(f'Mirror window {k}', (3.2, 0.05, 2.2), (x, FY - 0.02, 0.6), mat_plain('mirror', '#bfe0d2', metal=0.9, rough=0.08))
        box(f'Window glow {k}', (3.0, 0.04, 2.0), (x, FY + 0.03, 0.7), lit(f'vs-in{k}', '#ffe2a8', 1.6))
        sphere(f'Chandelier {k}', 0.3, (x, FY + 0.4, 2.3), lit(f'chand{k}', '#fff2c8', 6), scale=(1, 1, 0.7))
    box('Ventanita', (2.2, 0.3, 1.2), (8.8, FY - 0.2, 1.0), lit('ventanita', '#ffd28a', 2.4))
    box('Ventanita awning', (2.6, 0.9, 0.08), (8.8, FY - 0.6, 2.35), mat_plain('vs-green', '#2e6b4f'), rot=(-14, 0, 0))
    painted_text('Ventanita sign', 'CAFECITO', (8.8, FY - 0.5, 2.55), 0.18, '#ffffff', 'caps')
    area_light('Ventanita spill', (8.8, FY - 1.5, 1.6), (2, 1), 300, hexrgb('#ffd28a'), rot=(70, 0, 0))
    for k in range(2):
        palm(f'VS palm {k}', [-13, 13.5][k], FY - 0.2, h=7.5, lean=(0.3 - k * .6, 0), seed=130 + k, dark=True)
    T = []
    for k, x in enumerate((-3.8, -2.2)):
        T += [cyl(f'Table {k}', 0.4, 0.04, (x, 7.0, 0.72), mat_plain('table', '#f4f1ea')), cyl(f'Table {k} leg', 0.04, 0.72, (x, 7.0, 0), mat_plain('table-leg', '#222', metal=0.6)),
              cyl(f'Cafecito {k}', 0.04, 0.06, (x + 0.1, 7.0, 0.76), mat_plain('cup', '#ffffff'))]
    room.prop('Tables', T)
    Q = [box('Stanchion rope', (1.6, 0.02, 0.02), (3.6, 7.2, 0.9), mat_plain('rope-red', '#b3123f'))] + [cyl(f'Stanchion {k}', 0.04, 0.95, (2.8 + k * 1.6, 7.2, 0), mat_plain('brass', '#d8b36a', metal=0.9)) for k in range(2)]
    room.prop('Queue', Q)
    cutout('cafecito-lady', 8.4, FY - 1.0, h=1.64)
    cutout('keith-lee', 6.6, FY - 1.4, h=1.82, pose='hips', flip=True)
    cutout('caseoh', -6.0, FY - 1.6, h=1.8)
    return room, 'night'


# ======================================================================= Miami International (inside the terminal)
def build_mia():
    """MIA's departures hall: the long glass wall on the apron with a jet at the gate, the departures board, check-in
    desks and travellers with suitcases."""
    streetkit.light_scene('day', samples=40)
    FY = 12.0
    room = make_room('sl-mia', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('terminal', '#e6e4de', '#dad8d2', '#c4c2bc', size=1.2, rough=0.15, coat=0.8), depth=40))
    box('Glass wall', (40, 0.05, 7), (0, FY + 0.1, 0), mat_glass('term-glass', '#e6f4fa', 0.02))
    for k in range(11):
        box(f'Mullion {k}', (0.12, 0.2, 7), (-20 + k * 4, FY + 0.1, 0), mat_plain('t-mullion', '#c9ced4', metal=0.8))
    box('Roof', (40, 14, 0.3), (0, FY - 5, 7.2), mat_plain('t-roof', '#f4f6f7'))
    plane('Apron', (200, 60), (0, FY + 30, 0.0), mat_textured('apron', '#9a9c9e', '#8a8c8e', 2, 0.7))
    paint = mat_plain('jet-white', '#fbfbfb', rough=0.3, coat=0.8)
    cyl('Jet body', 1.6, 26, (-6, FY + 12, 2.6), paint, rot=(0, 90, 0), verts=32)
    box('Jet tail', (3, 0.2, 5), (6.5, FY + 12, 3.6), mat_plain('jet-tail', MINT, rough=0.3))
    box('Jet wing', (6, 18, 0.25), (-4, FY + 13, 2.2), paint)
    panel('Departures', (6.0, 2.2), (-5, FY - 1.0, 3.6), banner('mia-board', 'DEPARTURES', 1800, 660, bg='#0e1a2a', fg=SUN, sub='LONDON 14:05   LAGOS 16:40   TOKYO 23:15   RIO 00:30', sub_fg='#ffffff'), glow=1.8, rough=1.0)
    sign_board('MIA sign', 'MIAMI INTERNATIONAL', (6, FY - 1.0, 4.8), 6.0, 0.8, '#ffffff', '#1b4a8a', glow=0.3)
    for k in range(4):
        box(f'Desk {k}', (2.2, 0.8, 1.1), (2 + k * 2.8, FY - 2.2, 0), mat_plain('desk', '#2a3442', rough=0.4))
    S_ = []
    for k, (x, c) in enumerate(((-3.8, CORAL), (-3.2, '#2a2a30'), (-2.6, MINT))):
        S_ += [box(f'Suitcase {k}', (0.4, 0.25, 0.65), (x, 6.8, 0.05), mat_plain(f'case{k}', c, rough=0.3, coat=0.6), bev=0.04),
               rod(f'Handle {k}', (x, 6.8, 0.7), (x, 6.8, 1.0), 0.012, mat_plain('handle', '#999', metal=0.8))]
    room.prop('Suitcases', S_)
    room.prop('Ring light', ring_light('MIA ring', 3.8, 6.8))
    rnd = random.Random(51)
    crowd(rnd, 6, (-10, 12), (FY - 3.4, FY - 1.6))
    return room, 'day'


# ======================================================================= loanDepot park (night game)
def build_loandepot():
    """loanDepot park on a game night: the green outfield under the lights, the blue seats rising behind, the roof
    open on the Miami sky, the scoreboard and the front-row rail."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#16223e'), 0.8)
    FY = 22.0
    room = make_room('sl-loandepot', seam_for(14.0))
    room.floor_catcher(ground(FY, mat_textured('outfield', '#3f9b47', '#358a3e', 6, 0.9, bump=0.1), depth=60))
    plane('Infield dirt', (10, 6), (0, 15, 0.004), mat_textured('dirt', '#c98a52', '#b47a46', 6, 0.95))
    for r in range(10):
        box(f'Seats {r}', (80, 1.2, 0.6), (0, FY + 1 + r * 1.2, r * 0.8), mat_textured(f'seats{r % 2}', '#1e88c8', '#166aa0', 40, 0.6) if r % 2 else mat_textured('seats-b', '#16a5d8', '#1288b8', 40, 0.6))
    for k in range(40):
        r = random.Random(k)
        sphere(f'Fan {k}', 0.25, (-30 + k * 1.5 + r.uniform(-.4, .4), FY + 2 + r.randint(0, 8) * 1.2, 1.2 + r.randint(0, 8) * 0.8), mat_plain(f'fan{k % 4}', ['#ff6b2c', '#f4f1ea', '#1e88c8', '#151518'][k % 4]))
    panel('Scoreboard', (9.0, 3.4), (0, FY + 3, 10.0), banner('ld-board', 'LOANDEPOT PARK', 1800, 680, bg='#0b1220', fg='#ff6b2c', sub='MIAMI  3   ·   VISITORS  2', sub_fg='#ffffff'), glow=2.0, rough=1.0)
    for x in (-18, 18):
        box(f'Light tower {x}', (0.4, 0.4, 16), (x, FY + 8, 0), mat_plain('lt-pole', '#c9ced4', metal=0.8))
        box(f'Light bank {x}', (3, 0.3, 1.4), (x, FY + 7.8, 16), lit('lights', '#fffbe6', 12))
    sun_light('Stadium key', (50, 0, 20), 2.6, hexrgb('#fff8e6'), 6)
    R = [box('Rail', (12, 0.08, 0.08), (0, 6.6, 1.05), mat_plain('rail', '#c9ced4', metal=0.8))] + [rod(f'Rail post {k}', (-6 + k * 2, 6.6, 0), (-6 + k * 2, 6.6, 1.05), 0.03, mat_plain('rail', '#c9ced4', metal=0.8)) for k in range(7)]
    room.prop('Rail', R)
    cutout('ishowspeed', -1.6, 8.6, h=1.78, pose='hips')
    cutout('mike-lowell', 2.0, 9.0, h=1.84, flip=True)
    return room, 'night'


# ======================================================================= Club Space's Terrace (night)
def build_club():
    """Club Space's open-air Terrace: the DJ booth under a canopy of palms and string lights, the downtown towers
    glowing behind, the crowd at the rail."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#0e1f3a'), 0.7)
    FY = 10.0
    room = make_room('sl-club', seam_for(FY))
    room.floor_catcher(ground(FY, mat_wood('terrace-deck', '#6a4a32', '#4a3020', scale=5, rough=0.5, coat=0.2)))
    for k in range(12):
        r = random.Random(k)
        h = r.uniform(14, 34)
        box(f'Downtown tower {k}', (r.uniform(4, 7), 4, h), (-36 + k * 6.4, FY + 18 + r.uniform(0, 6), 0), mat_plain(f'tower{k % 3}', ['#1c2a44', '#22334f', '#18243a'][k % 3], rough=0.4))
        for j in range(int(h // 3)):
            if r.random() < .55:
                box(f'Tower window {k}-{j}', (r.uniform(2, 4), 0.05, 0.5), (-36 + k * 6.4, FY + 15.9 + r.uniform(0, 6), 1.5 + j * 3), lit(f'tw{k % 2}', ['#ffd9a0', '#bfe6ff'][k % 2], 2.5))
    box('Rail wall', (40, 0.4, 1.1), (0, FY + 1.0, 0), mat_plain('rail-wall', '#111216', rough=0.5))
    box('Booth', (5.0, 1.6, 1.2), (0, FY - 0.6, 0), mat_plain('booth', '#141418', rough=0.3))
    led_strip('Booth LED', -2.5, 2.5, FY - 1.41, 1.15, MINT, strength=24, light=140)
    panel('Booth screen', (4.4, 2.0), (0, FY + 0.3, 1.4), stream_ui('club-screen', title='SPACE  TERRACE', viewers='88.4K', scene='#0f2d3a', accent=MINT), glow=1.6)
    neon_text('Space sign', 'SPACE', (0, FY + 0.4, 3.8), 0.9, MINT, 'caps', light=120, strength=26)
    for k in range(5):
        palm(f'Terrace palm {k}', [-11, -7, 7.5, 11.5, 14][k], FY + [0.2, 1.6, 1.4, 0.4, 2.0][k], h=[7, 6, 6.5, 7.5, 6][k], lean=(0.3 - k * 0.15, 0), seed=70 + k, dark=True)
    bulb = lit('string-bulb', '#ffcf8a', 16)
    for row in range(3):
        for k in range(40):
            x = -14 + k * 0.7
            sphere(f'Bulb {row}-{k}', 0.05, (x, 4.5 + row * 2.2, 4.6 + 0.5 * math.cos((k % 20) / 20 * math.tau)), bulb)
    T = [cyl('High table', 0.45, 1.05, (-4.2, 6.8, 0), mat_plain('table', '#d8d4cc', rough=0.4), verts=32)]
    T += [cyl(f'Cup {k}', 0.04, 0.12, (-4.4 + k * 0.2, 6.8, 1.05), lit('cup', '#ff6b5e', 0.6), verts=12) for k in range(3)]
    room.prop('High table', T)
    crowd(random.Random(11), 8, (-12, 12), (FY - 2.6, FY - 1.4))
    cutout('kai-cenat', 4.6, 7.4, h=1.8, flip=True, pose='hips')
    return room, 'night'


# ======================================================================= The Arsht Center (night, the house)
def build_arsht():
    """Inside the Arsht Center's opera house: red velvet rows rising, the gold balcony fronts, the stage dressed for a
    creator gala with a big screen and the Arsht name over the proscenium."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#1a0f14'), 0.4)
    FY = 11.0
    room = make_room('sl-arsht', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('aisle-carpet', '#7a1c24', '#5e141a', 24, 0.95, bump=0.15)))
    box('Stage', (18, 5, 1.1), (0, FY + 2.0, 0), mat_wood('stage-floor', '#3a2a20', '#22180f', scale=4, rough=0.4, coat=0.3))
    box('Proscenium left', (2, 1, 9), (-10, FY + 0.2, 0), mat_plain('prosc', '#e8dcc4', rough=0.5))
    box('Proscenium right', (2, 1, 9), (10, FY + 0.2, 0), mat_plain('prosc', '#e8dcc4', rough=0.5))
    box('Proscenium top', (22, 1, 1.6), (0, FY + 0.2, 7.4), mat_plain('prosc', '#e8dcc4', rough=0.5))
    sign_board('Arsht name', 'ADRIENNE ARSHT CENTER', (0, FY - 0.32, 7.55), 9.0, 0.9, '#e8dcc4', '#9a7a3a', glow=0.2)
    panel('Gala screen', (10, 4.4), (0, FY + 3.8, 2.0), stream_ui('arsht-screen', title='CREATOR GALA · LIVE', viewers='204K', scene='#2a1430', accent='#ffd58a'), glow=1.4)
    for k in range(2):
        box(f'Curtain {k}', (3.4, 0.3, 6.4), (-7 + k * 14, FY + 0.9, 1.1), mat_textured('curtain', '#8a1420', '#6a0e18', 8, 0.9, bump=0.3))
    seat = mat_textured('velvet', '#a01c2a', '#7e1420', 18, 0.85, bump=0.2)
    for r in range(4):
        for k in range(16):
            x = -11.5 + k * 1.5
            if abs(x) < 1.2:
                continue
            box(f'Seat {r}-{k}', (1.1, 0.7, 0.9), (x, FY - 3.2 - r * 1.1, 0), seat, bev=0.1)
    for side in (-1, 1):
        box(f'Balcony {side}', (6, 1.4, 0.9), (side * 16, FY - 1.0, 3.6), mat_plain('balcony-gold', '#c9a45c', rough=0.3, metal=0.8))
    spot_light('Stage key', (0, FY - 8, 9), 2600, hexrgb('#ffe8c4'), 40, rot=(52, 0, 0), radius=0.3)
    S1 = [box('Podium', (0.9, 0.6, 1.15), (3.2, FY - 0.4, 1.1), mat_plain('podium', '#1a1a1e', rough=0.3))]
    room.prop('Podium', S1)
    cutout('pokimane', -2.4, FY - 0.6, h=1.72, z=1.1)
    cutout('ludwig', 1.2, FY - 0.7, h=1.84, z=1.1, flip=True)
    return room, 'night'


# ======================================================================= The Gerstein Justice Building (day)
def build_court():
    """A courtroom in the Gerstein Justice Building: blond wood panels, the county seal over the bench, tall blinds,
    the gallery benches and a reporter's sketch pad."""
    streetkit.light_scene('day', samples=40)
    FY = 9.0
    room = make_room('sl-court', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('court-carpet', '#3e4c5e', '#334050', 26, 0.95, bump=0.1)))
    wood = mat_wood('court-wood', '#d9b07a', '#b88a52', scale=3, rough=0.4, coat=0.4)
    box('Back wall', (30, 0.3, 7), (0, FY + 1.6, 0), wood)
    for k in range(5):
        box(f'Blind {k}', (1.8, 0.05, 4.2), (-12 + k * 2.4, FY + 1.42, 1.6), mat_plain('blind', '#eef0ee', rough=0.6))
    box('Bench', (6, 1.4, 1.9), (2, FY + 0.4, 0), wood)
    box('Bench riser', (6.4, 1.8, 0.4), (2, FY + 0.6, 0), wood)
    cyl('Seal', 0.9, 0.06, (2, FY + 1.44, 4.6), mat_plain('seal-gold', '#c9a45c', rough=0.3, metal=0.8), verts=48, rot=(90, 0, 0))
    sign_board('Court plaque', 'MIAMI-DADE COUNTY COURT', (2, FY + 1.4, 2.6), 4.2, 0.36, '#2a2a2e', '#e8d8a8', glow=0.2)
    box('Flag pole', (0.06, 0.06, 3.2), (5.6, FY + 0.9, 0), mat_plain('pole', '#c9a45c', metal=0.8))
    box('Flag', (0.9, 0.04, 1.3), (6.1, FY + 0.9, 1.8), mat_plain('flag', '#2a4a8a', rough=0.8))
    box('Witness box', (1.8, 1.2, 1.2), (-2.6, FY - 0.4, 0), wood)
    for r in range(2):
        box(f'Gallery {r}', (8, 0.5, 0.9), (-7, FY - 4.0 - r * 1.2, 0), wood)
    P = [box('Counsel table', (3.2, 1.0, 0.76), (4.2, 6.6, 0), wood), box('Laptop', (0.5, 0.35, 0.02), (4.0, 6.5, 0.76), mat_plain('laptop', '#a8acb2', metal=0.7))]
    room.prop('Counsel table', P)
    cutout('noah-blake', -6.0, FY - 1.0, h=1.8)
    return room, 'day'


# ======================================================================= Miami PD headquarters (day, the lobby)
def build_police():
    """The lobby of Miami Police headquarters: the front desk behind glass, the badge wall, the wanted-poster board,
    blue plastic chairs and a vending machine."""
    streetkit.light_scene('day', samples=40)
    FY = 9.0
    room = make_room('sl-police', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('pd-floor', '#d6d8d4', '#c8cbc6', '#9fa49e', size=0.6, rough=0.35)))
    box('Back wall', (30, 0.3, 7), (0, FY + 1.6, 0), mat_plain('pd-wall', '#d9e2e6', rough=0.7))
    box('Wainscot', (30, 0.32, 1.1), (0, FY + 1.58, 0), mat_plain('pd-navy', '#1f2f4f', rough=0.5))
    box('Desk', (7, 1.2, 1.15), (1.5, FY + 0.2, 0), mat_plain('desk', '#2a3a58', rough=0.4))
    box('Desk glass', (7, 0.05, 1.3), (1.5, FY - 0.35, 1.15), mat_glass('desk-glass', '#d8eef4', 0.03))
    sign_board('PD name', 'MIAMI POLICE', (1.5, FY + 1.4, 3.6), 5.0, 0.8, '#1f2f4f', '#ffffff', glow=0.3)
    cyl('Badge', 0.7, 0.06, (-3.2, FY + 1.44, 3.9), mat_plain('badge', '#d9a93a', rough=0.25, metal=1), verts=7, rot=(90, 0, 0))
    panel('Wanted board', (2.6, 1.8), (-8.0, FY + 1.42, 1.6), banner('pd-wanted', 'HAVE YOU SEEN THEM?', 1040, 720, bg='#f4efe2', fg='#1f2f4f', sub='CALL 305-603-TIPS', sub_fg='#c8102e'), glow=0.2)
    for k in range(4):
        box(f'Chair {k}', (0.55, 0.5, 0.45), (-9.6 + k * 0.7, FY - 1.6, 0), mat_plain('chair-blue', '#2f6fd8', rough=0.4))
    V = [box('Vending', (1.0, 0.8, 1.9), (3.6, 7.6, 0), mat_plain('vending', '#c8102e', rough=0.3)),
         box('Vending glass', (0.7, 0.04, 1.1), (3.6, 7.18, 0.6), lit('vending-glow', '#fff4e0', 1.2))]
    room.prop('Vending', V)
    cutout('officer-diaz', 1.8, FY - 0.3, h=1.82)
    return room, 'day'


# ======================================================================= Your yacht at Island Gardens (golden)
def build_yacht():
    """The aft deck of your yacht at Island Gardens: teak, a white sun pad, the bar, the Watson Island marina's other
    superyachts and the downtown skyline across the water at sunset."""
    streetkit.light_scene('golden', samples=40)
    FY = 9.0
    room = make_room('sl-yacht', seam_for(FY))
    room.floor_catcher(ground(FY, mat_wood('yacht-teak', '#b07a4a', '#8a5a34', scale=8, rough=0.45, coat=0.5), depth=20))
    plane('Marina water', (200, 60), (0, FY + 30, -1.2), mat_water('marina', '#2a6f8a'))
    for k in range(10):
        r = random.Random(k + 5)
        h = r.uniform(12, 30)
        box(f'Skyline {k}', (r.uniform(3, 6), 3, h), (-40 + k * 9, FY + 52, -1.2), mat_plain(f'sky{k % 3}', ['#f2c8a8', '#e8b898', '#d8a890'][k % 3], rough=0.5))
    for k, x in enumerate((-14, 14)):
        box(f'Neighbour hull {k}', (12, 3, 3), (x, FY + 10, -1.2), mat_plain('neighbour', '#f4f2ee', rough=0.25))
        box(f'Neighbour deck {k}', (8, 2.6, 1.6), (x - 1, FY + 10, 1.8), mat_plain('neighbour', '#f4f2ee', rough=0.25))
    box('Aft rail', (24, 0.06, 0.06), (0, FY + 1.0, 1.0), mat_plain('rail-steel', '#e0e2e4', metal=0.9))
    for k in range(13):
        rod(f'Rail post {k}', (-12 + k * 2, FY + 1.0, 0), (-12 + k * 2, FY + 1.0, 1.0), 0.025, mat_plain('rail-steel', '#e0e2e4', metal=0.9))
    box('Sun pad', (4.6, 2.2, 0.5), (-5.0, FY - 1.0, 0), mat_plain('sun-pad', '#f8f6f0', rough=0.7), bev=0.12)
    box('Bar', (3.4, 0.9, 1.1), (5.6, FY - 0.6, 0), mat_wood('bar-wood', '#2a2a2e', '#1a1a1e', scale=3, rough=0.3, coat=0.6))
    for k in range(3):
        cyl(f'Bottle {k}', 0.05, 0.3, (5.0 + k * 0.5, FY - 0.6, 1.1), lit('bottle', ['#ffc93c', '#ff6b5e', '#2fd0c4'][k], 0.5), verts=12)
    sign_board('Marina sign', 'ISLAND GARDENS', (12.5, FY + 3, 2.0), 3.6, 0.6, '#14181e', '#e8d0a0', glow=0.4)
    C = [box('Cooler', (0.8, 0.5, 0.5), (-1.6, 6.8, 0), mat_plain('cooler', '#2fd0c4', rough=0.4), bev=0.06)]
    room.prop('Cooler', C)
    cutout('alix-earle', -3.6, FY - 0.6, h=1.72, flip=True)
    return room, 'golden'


SCENES = {k[6:]: v for k, v in globals().items() if k.startswith('build_') and callable(v) and k[6:] in (
    'bayfront', 'worldcenter', 'designdistrict', 'edgewater', 'grovehouse', 'birdbowl', 'speedway', 'jungleisland', 'frost',
    'vizcaya', 'venetianpool', 'umiami', 'gym', 'crandon', 'metromover', 'versailles', 'mia', 'loandepot',
    'club', 'arsht', 'court', 'police', 'yacht')}

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    which = [a for a in args if not a.startswith('--')] or list(SCENES)
    for name in which:
        S.PEOPLE.clear()
        r, mode = SCENES[name]()
        if roomkit.QUICK:
            bpy.context.scene.cycles.samples = 12
        if '--check' in args:
            bpy.context.scene.render.filepath = os.path.join(S.OUT, r.id + '-check.png')
            bpy.ops.render.render(write_still=True)
            continue
        r.render()
        r.export(bloom=0.3 if mode == 'night' else 0.15, post=S.people_post(mode) if S.PEOPLE else None)
        S.grade(r.id, mode)
