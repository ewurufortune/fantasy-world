"""Streamer Life's London: a room of its own for every place on the London map (strategy/stream-cities/sl_london.js),
built and rendered in Blender in the Classic rooms' layer format (a Wall and a Floor layer plus transparent prop layers
the characters stand in front of).

    python3 scripts/blender-streamer/london_rooms.py -- [camden soho chicken ...] [--quick] [--check]

Needs the `bpy` wheel (Blender 5.x) with Pillow and numpy importable. Each scene writes assets/scene/locations/sl-london-<id>/
and a preview to outputs/going-live/; `python3 scripts/blender-going-live/emit.py sl-london-<id> ...` adds the EXPORTED
layers to src/location-assets.ts. The people in the rooms are the game's own Rive characters,
stood in after the render (assets/city/sl_london/people, baked by scripts/build-stream-people.mjs).

Look: London as it is. Soft grey-white daylight, brick and Portland stone, black ironwork, wet-looking paving, red buses
and black cabs; indoor rooms are lit by what's in them (a fridge, a menu board, a ring light, the arena rig). Every
place's name appears in its room exactly as on the map pin. Nothing here reuses a Miami or Vice City room.
"""
import math, os, random, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'blender-going-live'))
import scenes as S                    # noqa: E402  (Going Live's kit: people, panels, banners, LED strips, grading)
from scenes import *                  # noqa: F401,F403,E402
import streetkit, roomkit             # noqa: E402
import bpy                            # noqa: E402

RED, NAVY, BUS, CAB, BRICK, STONE = '#c8102e', '#1d2a4a', '#d0202e', '#18191d', '#8e4a35', '#e6dfd0'
# London's own people, baked from the game's Rive rig by scripts/build-stream-people.mjs sl_london.
S.NPC_POSES = os.path.join(roomkit.ROOT, 'assets', 'city', 'sl_london', 'people')
LONDON = sorted(f[:-8] for f in os.listdir(S.NPC_POSES) if f.endswith('-hip.png'))


def who(key):
    """A London person's cut-out (fails loudly if they haven't been baked)."""
    if key not in LONDON:
        raise SystemExit(f'{key} has no baked pose: node scripts/build-stream-people.mjs sl_london')
    return key


def person(key, x, y, **kw):
    if abs(x) > 0.6 * y:
        print(f'WARNING {key} at x {x} is outside the frame at depth {y}')
    cutout(who(key), x, y, **kw)


def crowd(rnd, n, xs, ys, pool=LONDON, hmin=1.6, hmax=1.86, behind=None):
    """n people at random in a band, kept inside the frame at whatever depth each one lands."""
    for _ in range(n):
        y = rnd.uniform(*ys)
        lim = 0.55 * y
        person(rnd.choice(pool), rnd.uniform(max(xs[0], -lim), min(xs[1], lim)), y, h=rnd.uniform(hmin, hmax),
               pose=rnd.choice(('hip', 'hips')), flip=rnd.random() < .5, behind=behind)


def ground(FY, mat, depth=30):
    return plane('Floor', (60, depth), (0, FY - depth / 2 + 4, 0), mat)


def board(name, text_, loc, w, h, bg, fg='#ffffff', sub=None, sub_fg=None, glow=0.5, border=None):
    """A painted or lit board facing the camera, its bottom centre at loc."""
    return panel(name, (w, h), loc, banner(slug(name), text_, int(w * 400), int(h * 400), bg=bg, fg=fg, sub=sub, sub_fg=sub_fg, border=border), glow=glow, rough=0.5)


def bench(name, x, y, color='#3a2c22', w=1.8):
    B = [box(name, (w, 0.45, 0.06), (x, y, 0.44), mat_wood(name + '-slats', '#8a6040', '#5a3a22', scale=6, rough=0.6, coat=0.1))]
    B.append(box(name + ' back', (w, 0.05, 0.4), (x, y + 0.22, 0.62), mat_wood(name + '-slats', '#8a6040', '#5a3a22', scale=6, rough=0.6, coat=0.1)))
    for sx in (-w / 2 + 0.12, w / 2 - 0.12):
        B.append(box(f'{name} leg {sx:.1f}', (0.07, 0.5, 0.44), (x + sx, y, 0), mat_plain('bench-iron', color, metal=0.6, rough=0.4)))
    return B


def ring_light(name, x, y, h=1.7):
    m = mat_plain('stand', '#1d1d20', metal=0.6)
    o = [rod(name + ' pole', (x, y, 0), (x, y, h), 0.015, m)]
    bpy.ops.mesh.primitive_torus_add(major_radius=0.28, minor_radius=0.03, location=(x, y, h + 0.28), rotation=(math.radians(90), 0, 0))
    r = bpy.context.active_object
    r.name = name + ' ring'
    r.data.materials.append(lit(name + '-ring', '#fff8ee', 8))
    o.append(r)
    for j in range(3):
        a = j / 3 * math.tau
        o.append(rod(f'{name} leg {j}', (x, y, 0.3), (x + 0.3 * math.cos(a), y + 0.3 * math.sin(a), 0), 0.012, m))
    return o


def camera_rig(name, x, y, h=1.5):
    m = mat_plain('rig', '#1a1a1c', metal=0.7, rough=0.3)
    o = [box(name + ' body', (0.32, 0.22, 0.2), (x, y, h), m, bev=0.02), cyl(name + ' lens', 0.07, 0.18, (x, y - 0.2, h + 0.1), m, rot=(90, 0, 0))]
    for j in range(3):
        a = j / 3 * math.tau + 0.4
        o.append(rod(f'{name} leg {j}', (x, y, h), (x + 0.45 * math.cos(a), y + 0.45 * math.sin(a), 0), 0.014, m))
    return o


def awning_stall(name, x, y, color, w=2.4, goods=None, rnd=None):
    """A market stall: a trestle, a striped awning, things on the table."""
    rnd = rnd or random.Random(name)
    o = [box(name + ' table', (w, 0.9, 0.85), (x, y, 0), mat_wood(name + '-wood', '#7a5a3a', '#4a3020', scale=5, rough=0.6, coat=0.1))]
    for sx in (-w / 2, w / 2):
        o.append(rod(f'{name} pole {sx}', (x + sx, y - 0.45, 0), (x + sx, y - 0.45, 2.3), 0.025, mat_plain('stall-pole', '#2a2a2a', metal=0.5)))
    stripes = tex(slug(name) + '-stripe', 400, 100, lambda im, d: [d.rectangle((i * 50, 0, i * 50 + 25, 100), fill=color) or d.rectangle((i * 50 + 25, 0, i * 50 + 50, 100), fill='#f6f2ea') for i in range(8)])
    aw = plane(name + ' awning', (w + 0.3, 1.2), (x, y - 0.2, 2.35), mat_image(name + '-aw', stripes, rough=0.8), rot=(-20, 0, 0))
    o.append(aw)
    for k in range(goods or 6):
        o.append(box(f'{name} item {k}', (rnd.uniform(.15, .35), rnd.uniform(.15, .3), rnd.uniform(.08, .3)), (x - w / 2 + 0.25 + k * (w - 0.5) / max(1, (goods or 6) - 1), y - 0.1, 0.85),
                     mat_plain(f'{name}-item{k % 4}', rnd.choice(['#e2558f', '#f2c14e', '#2f8ce0', '#3fa36b', '#d63c3c', '#f4f4f4', '#1d1d22']), rough=0.6)))
    return o


def london_skyline(y, z0=0.0, n=26, seed=4, tint='#c9cfd6', s=1.0):
    """Far towers and domes on the horizon: the Shard, the City's cluster, St Paul's, the BT Tower. `s` scales the
    whole skyline (the sky is a plane at y 60, so a far city is made smaller rather than pushed back)."""
    r = random.Random(seed)
    far = mat_plain('far-city', tint, rough=0.8)
    glass = mat_plain('far-glass', '#aebdca', rough=0.6)
    for k in range(n):
        x = (-46 + k * 3.6 + r.uniform(-1, 1)) * s
        box(f'Far block {k}', (r.uniform(1.6, 3.4) * s, 2, r.uniform(2, 7) * s), (x, y, z0), far)
    # the Shard
    mesh('Far Shard', [(-1.8 * s, y, z0), (1.8 * s, y, z0), (0, y - .6, z0 + 22 * s), (0, y + 1, z0)], [(0, 1, 2), (1, 3, 2), (3, 0, 2)], mat_plain('far-shard', '#b8c6d2', rough=0.4), loc=(14 * s, 0, 0))
    # St Paul's: a base, the drum and the dome
    box('Far cathedral', (6 * s, 2, 5 * s), (-10 * s, y, z0), far)
    cyl('Far drum', 2.2 * s, 3.0 * s, (-10 * s, y, z0 + 5 * s), far, verts=24)
    sphere('Far dome', 2.4 * s, (-10 * s, y, z0 + 8.0 * s), far, scale=(1, 1, 1.15))
    # the BT Tower
    cyl('Far BT', 0.6 * s, 15 * s, (-22 * s, y, z0), far, verts=16)
    cyl('Far BT top', 0.9 * s, 2.6 * s, (-22 * s, y, z0 + 12 * s), mat_plain('far-bt', '#9aa3ad'), verts=16)
    # the City cluster
    for k, (x, h, w) in enumerate(((4, 16, 2.4), (6.6, 19, 2.0), (8.8, 13, 2.6), (2, 11, 2.2))):
        box(f'Far City {k}', (w * s, 2, h * s), (x * s, y, z0), glass)


def black_cab(name, x, y, facing=1):
    m = mat_plain(name + '-paint', CAB, rough=0.25, metal=0.5, coat=1.0)
    o = [box(name + ' body', (4.4, 1.7, 0.9), (x, y, 0.3), m, bev=0.18), box(name + ' cabin', (2.6, 1.6, 0.75), (x - 0.2 * facing, y, 1.15), m, bev=0.16),
         box(name + ' glass', (2.5, 1.62, 0.5), (x - 0.2 * facing, y, 1.25), mat_glass(name + '-glass', '#3a4656', 0.05))]
    o.append(box(name + ' sign', (0.4, 0.2, 0.14), (x + 0.4 * facing, y, 1.9), lit(name + '-taxi', '#ffb43a', 3)))
    for sx in (-1.4, 1.4):
        for sy in (-0.8, 0.8):
            o.append(cyl(f'{name} wheel {sx}{sy}', 0.34, 0.24, (x + sx, y + sy, 0.34), mat_plain('tyre', '#111', rough=0.8), rot=(90, 0, 0), verts=20))
    return o


def double_decker(name, x, y):
    m = mat_plain(name + '-red', BUS, rough=0.35, coat=0.6)
    o = [box(name + ' body', (11, 2.5, 4.2), (x, y, 0.3), m, bev=0.12)]
    for z in (1.5, 3.3):
        o.append(box(f'{name} windows {z}', (10.6, 2.52, 0.85), (x, y, z), mat_glass(name + '-glass', '#2a3440', 0.05)))
    o.append(box(name + ' roof', (10.9, 2.4, 0.08), (x, y, 4.5), mat_plain(name + '-roof', '#e8e8e8')))
    for sx in (-3.6, 3.6):
        o.append(cyl(f'{name} wheel {sx}', 0.5, 0.3, (x + sx, y - 1.2, 0.5), mat_plain('tyre', '#111', rough=0.8), rot=(90, 0, 0), verts=20))
    return o


def lamp_post(name, x, y, h=4.2, lit_=False):
    m = mat_plain('lamp-iron', '#1d1f22', metal=0.5, rough=0.4)
    o = [cyl(name + ' post', 0.07, h, (x, y, 0), m, verts=12), cyl(name + ' base', 0.16, 0.6, (x, y, 0), m, verts=12)]
    o.append(box(name + ' lantern', (0.36, 0.36, 0.5), (x, y, h), lit(name + '-glow', '#ffe6b0', 2.4 if lit_ else 0.3) if lit_ else mat_glass(name + '-pane', '#f2eee4', 0.1)))
    o.append(cyl(name + ' cap', 0.26, 0.18, (x, y, h + 0.5), m, r2=0.04, verts=12))
    return o


def brick_wall(name, y, x0, x1, h, color=BRICK):
    return box(name, (x1 - x0, 0.4, h), ((x0 + x1) / 2, y, 0), streetkit.mat_brick(name, color, '#6e3a28', '#bdb2a2'))


def shop_window(name, size, loc, warm='#f2d2a0', kind='shop', glow=0.9, seed=0):
    """A lit shopfront seen from outside: the interior's light falling off towards the floor, pendant lamps, shelves
    or racks and a counter in silhouette, so a window reads as a room and not a flat board."""
    w, h = size
    r = random.Random(seed)

    def draw(im, d):
        W_, H_ = im.size
        top = tuple(int(warm[i:i + 2], 16) for i in (1, 3, 5))
        for y in range(H_):
            f = 1 - 0.55 * y / H_
            d.line((0, y, W_, y), fill=tuple(int(c * f) for c in top))
        for k in range(3):
            x = int(W_ * (0.2 + 0.3 * k))
            d.line((x, 0, x, int(H_ * 0.18)), fill=(40, 34, 30), width=3)
            d.ellipse((x - 22, int(H_ * 0.18) - 6, x + 22, int(H_ * 0.18) + 18), fill=(255, 244, 214))
        dark = (int(top[0] * .32), int(top[1] * .28), int(top[2] * .26))
        if kind == 'shop':
            for j in range(3):
                y = int(H_ * (0.36 + j * 0.16))
                d.rectangle((int(W_ * .06), y, int(W_ * .42), y + 8), fill=dark)
                for i in range(7):
                    x = int(W_ * .07) + i * int(W_ * .05)
                    d.rectangle((x, y - r.randint(16, 40), x + int(W_ * .035), y), fill=r.choice([(200, 70, 60), (60, 90, 140), (230, 200, 120), (90, 120, 80), dark]))
            d.rectangle((int(W_ * .55), int(H_ * .62), int(W_ * .95), H_), fill=dark)
        else:  # rails of clothes or stools at a bar
            d.line((int(W_ * .08), int(H_ * .38), int(W_ * .92), int(H_ * .38)), fill=dark, width=6)
            for i in range(14):
                x = int(W_ * .1) + i * int(W_ * .058)
                d.rectangle((x, int(H_ * .39), x + int(W_ * .04), int(H_ * .39) + r.randint(70, 120)), fill=r.choice([(160, 60, 60), (50, 60, 90), (220, 214, 200), (30, 30, 34), (120, 130, 110)]))
            d.rectangle((0, int(H_ * .8), W_, H_), fill=dark)
        d.rectangle((0, 0, W_ - 1, H_ - 1), outline=(30, 30, 32), width=10)
    return panel(name, (w, h), loc, tex(slug(name) + '-win', int(w * 200), int(h * 200), draw), glow=glow, rough=0.3)


def tv_pitch(name):
    """A football match on a screen: green pitch, white lines, a score bug."""
    def draw(im, d):
        w, h = im.size
        for y in range(h):
            d.line((0, y, w, y), fill=(46, 122 + (y // 40) % 2 * 10, 58))
        d.rectangle((40, 60, w - 40, h - 40), outline='#e8f4e0', width=5)
        d.line((w // 2, 60, w // 2, h - 40), fill='#e8f4e0', width=5)
        d.ellipse((w // 2 - 70, h // 2 - 50, w // 2 + 70, h // 2 + 90), outline='#e8f4e0', width=5)
        d.rectangle((24, 14, 330, 54), fill='#ffffff')
        d.text((38, 18), 'ENG  1 - 0  BRA', font=font(30), fill='#1d1d22')
        d.text((w - 120, 18), "67'", font=font(30), fill='#ffffff')
    return tex(name, 1280, 720, draw)


# The camera is the Classic rooms' (1.4 m up, 30 mm, horizon row 440): at depth d it sees x within about ±0.58·d and up
# to 1.4 + 0.27·d metres. Everything that matters in a room sits inside that, so nothing is cut off at the sides. The
# game stands you and whoever you're with in the middle (x between about -0.13·d and 0.23·d), so the room's own named
# people stand clear of that band, where they won't end up hidden behind the two of you.

# ======================================================================= Primrose Hill (golden)
def build_primrose():
    """The top of Primrose Hill at the end of the day: the summit's paved circle and a bench, the railing with the
    viewpoint plaque, the slope falling away to the trees and the whole skyline beyond."""
    streetkit.light_scene('golden', samples=40)
    FY = 9.0
    room = make_room('sl-london-primrose', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('hill-grass', '#8fb766', '#76a04e', 14, 0.95, bump=0.25)))
    plane('Summit paving', (9, 3.2), (0, 7.4, 0.004), mat_tiles('summit', '#d9d2c2', '#cfc6b4', '#a89f8e', size=0.5, rough=0.7))
    # the slope falls away, the city beyond
    plane('Slope', (200, 80), (0, FY + 44, -1.2), mat_textured('far-grass', '#9cc070', '#86ad5c', 30, 0.95))
    for k in range(18):
        r = random.Random(k)
        sphere(f'Park tree {k}', r.uniform(1.4, 2.6), (-40 + k * 4.8 + r.uniform(-1, 1), FY + r.uniform(10, 26), -3.4 + r.uniform(0, 0.8)), mat_plain('tree-far', r.choice(['#5e8f45', '#6a9a4c', '#4f7d3c']), rough=0.9), scale=(1, 1, 1.1), segs=16)
    london_skyline(FY + 46, z0=-0.4, tint='#b3adbd', s=0.5)  # the sky is a plane at y 60: keep everything nearer
    # the view-point railing and plaque
    rail = mat_plain('rail', '#1d1f22', metal=0.5, rough=0.4)
    box('Rail', (12, 0.05, 0.05), (0, FY - 0.6, 1.0), rail)
    for k in range(13):
        rod(f'Rail post {k}', (-6 + k, FY - 0.6, 0), (-6 + k, FY - 0.6, 1.0), 0.02, rail)
    P = [box('Plaque stand', (0.8, 0.2, 0.9), (2.6, FY - 0.9, 0), mat_plain('stone', STONE, rough=0.7)),
         box('Plaque', (0.8, 0.5, 0.04), (2.6, FY - 1.05, 0.95), mat_plain('plaque', '#8a6a3a', metal=0.8, rough=0.3), rot=(-35, 0, 0))]
    room.prop('Plaque', P)
    room.prop('Bench', bench('Summit bench', -2.7, 7.0) + lamp_post('Summit lamp', -3.9, 7.6))
    rnd = random.Random(11)
    crowd(rnd, 5, (-9, 9), (FY - 2.4, FY - 1.3))
    person('ruby-hale', 3.4, 7.4, h=1.68, flip=True)
    return room, 'golden'


# ======================================================================= Camden Market (day)
def build_camden():
    """Camden Lock market's yard: food stalls under striped awnings, the black iron bridge with CAMDEN LOCK on it
    across the top, the canal and a lock gate glimpsed between the stalls, the brick of the Stables Market behind."""
    streetkit.light_scene('day', samples=40)
    FY = 10.0
    room = make_room('sl-london-camden', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('setts', '#7e7a74', '#6c6862', '#4a4744', size=0.22, rough=0.6, bump=0.3, mottle=0.2)))
    plane('Canal', (60, 4), (0, FY + 2.5, -0.6), mat_water('canal', '#3c6a6e'))
    box('Towpath', (60, 1.4, 0.6), (0, FY + 0.2, -0.6), mat_tiles('towpath', '#b8ae9c', '#a99f8c', '#857c6c', size=0.4))
    # lock gates: black beams with white tips
    for k, x in enumerate((-3.2, 0.6)):
        box(f'Lock gate {k}', (0.3, 3.6, 1.5), (x, FY + 2.6, -0.6), mat_plain('gate', '#1a1a1a', rough=0.6))
        box(f'Balance beam {k}', (3.2, 0.3, 0.3), (x - 1.5, FY + 0.9, 0.5), mat_plain('beam', '#1a1a1a', rough=0.6))
        box(f'Beam tip {k}', (0.5, 0.31, 0.31), (x - 2.9, FY + 0.9, 0.5), mat_plain('tip', '#f4f4f4'))
    # Stables Market brick ranges behind the canal
    brick_wall('Stables', FY + 6.0, -30, 30, 7.5)
    for k in range(10):
        box(f'Arch {k}', (1.6, 0.1, 2.6), (-18 + k * 4, FY + 5.78, 0), mat_plain('arch-dark', '#2a1c18', rough=0.8))
    # the iron rail bridge across the top of the frame
    iron = mat_plain('bridge-iron', '#25262a', metal=0.6, rough=0.45)
    box('Bridge deck', (26, 1.6, 1.3), (0, FY + 1.0, 3.3), iron)
    for x in (-5.8, 5.8):
        box(f'Bridge pier {x}', (1.1, 1.6, 3.3), (x, FY + 1.0, 0), streetkit.mat_brick('pier', '#6e3a28', '#5a2e20', '#9a8e7e'))
    board('Bridge name', 'CAMDEN LOCK', (0, FY + 0.18, 3.42), 4.6, 0.78, '#1d1d22', '#f6f2ea', glow=0.2)
    # the stalls
    rnd = random.Random(5)
    cols = ['#2f8ce0', '#3fa36b', '#7a4fd6', '#f2c14e']
    for k in range(4):
        awning_stall(f'Back stall {k}', -4.5 + k * 3.0, FY - 1.6, cols[k], w=2.3, rnd=rnd)
    room.prop('Food stall', awning_stall('Front stall', -2.6, 6.5, '#d63c3c', w=2.4, goods=7, rnd=rnd)
              + [board('Stall menu', 'JERK CHICKEN · £9', (-2.6, 5.72, 2.6), 2.0, 0.4, '#1d1d22', '#f2c14e', glow=0.3)])
    room.prop('Bins', [cyl('Bin', 0.32, 1.0, (2.5, 6.9, 0), mat_plain('bin', '#1d2a4a', rough=0.5)), box('Crates', (0.8, 0.6, 0.55), (3.25, 7.1, 0), mat_wood('crate', '#a07a4a', '#6a4a2a'))])
    crowd(rnd, 7, (-6, 6), (FY - 3.0, FY - 0.7))
    person('roxy-camden', -2.4, 7.25, h=1.7, flip=True, behind=(6.05, 0.85))
    return room, 'day'


# ======================================================================= Coal Drops Yard (day)
def build_kingscross():
    """Coal Drops Yard at King's Cross: the Victorian brick coal sheds with lit shops in their arches, the bent slate
    roofs leaning in overhead, Granary Square's fountain jets in front."""
    streetkit.light_scene('day', samples=40)
    FY = 9.5
    room = make_room('sl-london-kingscross', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('granite', '#a8a49c', '#9c9890', '#7a766e', size=0.6, rough=0.5)))
    brick_wall('Shed', FY + 0.6, -30, 30, 4.0, '#9a5638')
    for k in range(5):
        x = -7.2 + k * 3.6
        box(f'Shop frame {k}', (2.8, 0.12, 0.16), (x, FY + 0.36, 2.6), mat_plain('shop-frame', '#2a2b2e', metal=0.6))
        shop_window(f'Shop glow {k}', (2.4, 1.95), (x, FY + 0.39, 0.05), warm=['#f2d2a0', '#efe2c8', '#e2e6ea'][k % 3], kind='shop' if k % 2 == 0 else 'rail', glow=0.8, seed=k)
        for sx in (-1.25, 0, 1.25):
            box(f'Shop mullion {k} {sx}', (0.06, 0.08, 2.0), (x + sx, FY + 0.36, 0), mat_plain('shop-frame', '#2a2b2e', metal=0.6))
        board(f'Shop name {k}', ['BOOKS', 'COFFEE', 'RECORDS', 'DESIGN', 'BAKERY'][k], (x, FY + 0.34, 2.05), 2.2, 0.42, '#2a2b2e', '#f0e6d2', glow=0.2)
    # the kissing roofs: slate, leaning in towards the middle
    slate = mat_plain('slate', '#4a525a', rough=0.6)
    mesh('Roof left', [(-30, FY + 0.6, 3.7), (0, FY + 0.6, 3.7), (0, FY - 1.4, 5.0), (-30, FY + 0.6, 4.6)], [(0, 1, 2, 3)], slate)
    mesh('Roof right', [(0, FY + 0.6, 3.7), (30, FY + 0.6, 3.7), (30, FY + 0.6, 4.6), (0, FY - 1.4, 5.0)], [(0, 1, 2, 3)], slate)
    board('Yard sign', 'COAL DROPS YARD', (0, FY + 0.3, 2.95), 3.8, 0.55, '#1d1d22', '#f0c04e', glow=0.4)
    # Granary Square fountain jets in the foreground band
    water = mat_glass('jet', '#e8f8ff', 0.05)
    J = []
    for k in range(9):
        J.append(cyl(f'Jet {k}', 0.05, 0.4 + (k % 3) * 0.35, (-3.5 + k * 0.38, 6.9, 0), water, verts=8))
    room.prop('Fountains', J)
    room.prop('Planter', [box('Planter', (1.8, 0.8, 0.5), (2.9, 7.0, 0), mat_plain('planter', '#3a3c40', rough=0.5))]
              + [sphere(f'Shrub {k}', 0.32, (2.35 + k * 0.55, 7.0, 0.7), mat_plain('shrub', '#4f7d3c', rough=0.9), segs=12) for k in range(3)])
    rnd = random.Random(8)
    crowd(rnd, 6, (-6, 6), (FY - 2.4, FY - 0.7))
    person('priya-shah', -2.4, 6.6, h=1.7)
    return room, 'day'


# ======================================================================= Bar Italia (night, inside)
def build_soho():
    """Inside Bar Italia on Frith Street: the long zinc counter and the chrome espresso machine, red stools, the mirror
    and old photos, the football on the TV in the corner, the neon name over the back bar."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#2a1a14'), 0.4)
    FY = 6.0
    room = make_room('sl-london-soho', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('terrazzo', '#c9b9a0', '#b9a888', '#8a7a62', size=0.3, rough=0.35, coat=0.3)))
    box('Back wall', (30, 0.3, 4.2), (0, FY + 0.6, 0), mat_wood('panel', '#6a2a1e', '#3a1410', scale=2, rough=0.4, coat=0.5))
    def back_bar(im, d):
        # the mirrored back bar: glass shelves of bottles and stacked cups, warm light behind
        w, h = im.size
        d.rectangle((0, 0, w, h), fill=(58, 34, 24))
        r = random.Random(7)
        for row, y in enumerate((int(h * .44), int(h * .92))):
            d.rectangle((0, y, w, y + 6), fill=(200, 190, 170))
            x = 10
            while x < w - 30:
                bw = r.randint(16, 26); bh = r.randint(int(h * .22), int(h * .34))
                c = r.choice([(70, 110, 60), (130, 60, 30), (190, 150, 70), (40, 50, 40), (160, 160, 150)])
                d.rectangle((x, y - bh + 14, x + bw, y), fill=c)
                d.rectangle((x + bw // 3, y - bh, x + 2 * bw // 3, y - bh + 14), fill=c)
                x += bw + r.randint(6, 14)
    panel('Back bar', (3.4, 0.9), (-0.6, FY + 0.43, 1.5), tex('sl-london-backbar', 1020, 270, back_bar), glow=0.5, rough=0.3)

    def photo(k):
        def draw(im, d):
            # old signed photos: sepia, a white border, a figure (a cyclist, a boxer, a footballer, a singer)
            w, h = im.size
            d.rectangle((0, 0, w, h), fill=(236, 230, 214))
            d.rectangle((10, 10, w - 10, h - 34), fill=(150 - k * 8, 124 - k * 6, 92 - k * 4))
            cx = w // 2 + (k - 1.5) * 8
            d.ellipse((cx - 16, 40, cx + 16, 74), fill=(70, 54, 40))
            d.polygon([(cx - 30, h - 34), (cx - 22, 80), (cx + 22, 80), (cx + 30, h - 34)], fill=(70, 54, 40))
            d.line((24, h - 22, w - 30, h - 16), fill=(60, 60, 70), width=2)
        return draw
    for k, x in enumerate((-1.95, -1.05, -0.15, 0.75)):
        box(f'Photo frame {k}', (0.42, 0.03, 0.5), (x, FY + 0.43, 2.48), mat_plain('photo-frame', '#1d1410', rough=0.5))
        panel(f'Photo {k}', (0.38, 0.46), (x, FY + 0.41, 2.5), tex(f'sl-london-photo{k}', 190, 230, photo(k)), glow=0.25, rough=0.6)
    box('Counter', (6.4, 0.9, 1.1), (-0.3, FY - 0.6, 0), mat_wood('bar-front', '#5a1e14', '#3a1008', scale=3, rough=0.35, coat=0.6))
    box('Counter top', (6.6, 1.0, 0.06), (-0.3, FY - 0.6, 1.1), mat_plain('zinc', '#a8acb0', metal=0.9, rough=0.25))
    E = [box('Espresso machine', (1.2, 0.55, 0.6), (-0.4, FY - 0.4, 1.16), mat_plain('chrome', '#d8dadc', metal=1.0, rough=0.12), bev=0.06),
         box('Machine top', (1.2, 0.55, 0.1), (-0.4, FY - 0.4, 1.76), mat_plain('cups', '#f4f2ee'))]
    board('Price board', 'ESPRESSO £2.80 · CAPPUCCINO £3.80', (2.1, FY + 0.42, 1.55), 2.2, 0.36, '#111111', '#f6f2ea', glow=0.6)
    panel('Corner TV', (1.1, 0.62), (2.9, FY + 0.35, 2.3), tv_pitch('soho-tv'), glow=1.6, rough=1.0)
    streetkit.neon_text('Neon name', 'BAR ITALIA', (-2.9, FY + 0.4, 2.45), size=0.28, color='#ff2b2b', font='caps', strength=18)
    point_light('Counter lamp', (-0.6, FY - 0.4, 3.0), 160, (1.0, 0.78, 0.5), 0.3)
    point_light('Room fill', (0, 3.0, 3.0), 220, (1.0, 0.82, 0.6), 0.6)
    stool = mat_plain('stool-red', '#b0141e', rough=0.35, coat=0.5)
    chrome = mat_plain('chrome', '#d8dadc', metal=1.0, rough=0.12)
    T = []
    for k in range(4):
        x = -2.6 + k * 1.1
        T += [cyl(f'Stool {k}', 0.2, 0.08, (x, FY - 1.3, 0.78), stool, verts=20), rod(f'Stool leg {k}', (x, FY - 1.3, 0), (x, FY - 1.3, 0.78), 0.03, chrome)]
    room.prop('Stools', T)
    room.prop('Espresso', E)
    room.prop('Window table', [cyl('Table', 0.36, 0.04, (2.0, 4.4, 0.74), mat_plain('marble', '#ece6dc', rough=0.2), verts=24),
                               rod('Table leg', (2.0, 4.4, 0), (2.0, 4.4, 0.74), 0.03, chrome),
                               cyl('Cup', 0.05, 0.07, (2.1, 4.4, 0.78), mat_plain('cup', '#f4f2ee'), verts=16)])
    person('enzo-bar-italia', -2.3, FY - 0.25, h=1.74, behind=(FY - 1.05, 1.1))
    person('theo-marsh', 2.6, 5.0, h=1.78, flip=True)
    return room, 'night'


# ======================================================================= Piccadilly Circus (day)
def build_piccadilly():
    """Piccadilly Circus from the fountain steps: the curved bank of lit screens over the shopfronts, a red bus and a
    black cab going round, Eros on his fountain to one side."""
    streetkit.light_scene('day', samples=40)
    FY = 16.0
    room = make_room('sl-london-piccadilly', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('york-stone', '#bdb6a8', '#b0a898', '#8a8270', size=0.7, rough=0.6)))
    plane('Road', (60, 4), (0, FY - 2.6, 0.003), mat_textured('tarmac', '#55585e', '#4a4d52', 8, 0.7))
    for x in range(-14, 15, 3):
        plane(f'Lane mark {x}', (1.4, 0.12), (x, FY - 2.6, 0.006), mat_plain('lane', '#f2f0ea'))
    plane('Pavement', (60, 3), (0, FY + 1.0, 0.02), mat_tiles('far-pave', '#c4bdae', '#b8b1a2', '#8a8270', size=0.6))
    box('Stone front', (40, 0.6, 12), (0, FY + 3.0, 0), streetkit.mat_stucco('portland', '#e8e1d2', '#ddd5c4'))
    for k in range(6):
        x = -10 + k * 4
        box(f'Shopfront {k}', (3.4, 0.1, 2.3), (x, FY + 2.68, 0), lit(f'picc-shop{k % 3}', ['#fff2dc', '#f2f6ff', '#ffe8d0'][k % 3], 0.7))
        box(f'Shop fascia {k}', (3.4, 0.12, 0.4), (x, FY + 2.66, 2.3), mat_plain(f'picc-fascia{k % 3}', ['#1d1d22', '#2a3a5a', '#5a1e14'][k % 3]))
    scr = tex('picc-screens', 2400, 450, lambda im, d: [d.rectangle((x0, 0, x0 + 380, 450), fill=c) or d.text((x0 + (380 - font(84).getlength(t)) / 2, 180), t, font=font(84), fill='#ffffff' if c != '#f4f4f4' else '#1d1d22')
                                                        for x0, c, t in ((0, '#1d1d22', 'LIVE'), (390, '#d0202e', 'LDN'), (780, '#2f6bd8', 'WATCH'), (1170, '#f2c14e', 'NOW'), (1560, '#1aa673', 'ON'), (1950, '#7a4fd6', 'AIR'))])
    panel('Screens', (17, 3.2), (0, FY + 2.6, 2.75), scr, glow=1.4, rough=1.0)
    room.prop('Cab', black_cab('Cab', 5.6, FY - 3.2, facing=-1))
    bronze = mat_plain('bronze', '#4f6a60', metal=0.7, rough=0.4)
    step = mat_plain('step', '#cfc6b4', rough=0.7)
    F = [cyl('Fountain step 1', 1.3, 0.22, (-4.0, 7.4, 0), step, verts=36),
         cyl('Fountain step 2', 1.0, 0.22, (-4.0, 7.4, 0.22), step, verts=36),
         cyl('Fountain basin', 0.7, 0.35, (-4.0, 7.4, 0.44), bronze, verts=24),
         cyl('Fountain column', 0.16, 1.3, (-4.0, 7.4, 0.79), bronze, verts=16),
         cyl('Eros legs', 0.05, 0.4, (-4.0, 7.4, 2.09), bronze, verts=10),
         sphere('Eros body', 0.11, (-4.0, 7.4, 2.6), bronze, scale=(0.8, 0.7, 1.5), segs=16),
         sphere('Eros head', 0.07, (-4.0, 7.4, 2.86), bronze, segs=12),
         box('Eros wing l', (0.42, 0.02, 0.14), (-4.18, 7.44, 2.62), bronze, rot=(0, -28, 0)),
         box('Eros wing r', (0.42, 0.02, 0.14), (-3.82, 7.44, 2.62), bronze, rot=(0, 28, 0)),
         rod('Eros bow', (-4.15, 7.36, 2.5), (-4.1, 7.36, 2.95), 0.012, bronze)]
    room.prop('Fountain', F)
    rnd = random.Random(14)
    crowd(rnd, 6, (-7, 7), (FY - 5.0, FY - 4.2))
    crowd(rnd, 6, (-9, 9), (FY + 0.4, FY + 1.6))
    return room, 'day'


# ======================================================================= Hyde Park Winter Wonderland (dusk)
def build_hydepark():
    """Winter Wonderland in Hyde Park as it gets dark: wooden chalets with warm hatches and snowy roofs, festoon bulbs,
    the big wheel and the helter-skelter behind, a mulled-wine counter in front."""
    streetkit.light_scene('golden', samples=40)
    roomkit.world_color(hexrgb('#3a4a7a'), 0.5)
    FY = 9.0
    room = make_room('sl-london-hydepark', seam_for(FY))
    room.floor_catcher(ground(FY, mat_planks('boardwalk', '#9a7a52', '#6a4e30', '#3a2a1a', plank=(1.4, 0.2), rough=0.6)))
    for k in range(3):
        x = -4.2 + k * 4.2
        box(f'Chalet {k}', (3.8, 2.6, 2.6), (x, FY + 1.2, 0), mat_planks(f'chalet{k % 2}', '#8a5a34', '#6a4226', '#3a2414', plank=(2, 0.18), rough=0.7))
        mesh(f'Chalet roof {k}', [(x - 2.1, FY - 0.2, 2.6), (x + 2.1, FY - 0.2, 2.6), (x + 2.1, FY + 1.2, 3.6), (x - 2.1, FY + 1.2, 3.6)], [(0, 1, 2, 3)], mat_plain('snow-roof', '#f4f6f8', rough=0.8))
        box(f'Chalet hatch {k}', (2.6, 0.1, 1.1), (x, FY - 0.12, 1.0), lit(f'hatch{k % 2}', '#c9884a', 0.7))
        board(f'Chalet sign {k}', ['BRATWURST', 'HOT CHOCOLATE', 'CHURROS'][k], (x, FY - 0.2, 2.15), 2.4, 0.36, '#f6efe0', '#7a1f2b', glow=0.3)
        for j in range(5):
            cyl(f'Chalet goods {k}{j}', 0.08, 0.16, (x - 1.0 + j * 0.5, FY - 0.3, 1.06), mat_plain(f'goods{(k + j) % 3}', ['#c8102e', '#f4f2ee', '#2f6b4a'][(k + j) % 3]), verts=12)
        box(f'Hatch ledge {k}', (2.8, 0.4, 0.06), (x, FY - 0.3, 1.0), mat_wood('ledge', '#6a4226', '#3a2414', scale=3))
    # the wheel behind
    cyl('Wheel rim', 9, 0.3, (-4, FY + 18, 10), mat_plain('wheel', '#f4f4f4', metal=0.4), verts=64, rot=(90, 0, 0))
    for k in range(24):
        a = k / 24 * math.tau
        rod(f'Spoke {k}', (-4, FY + 18, 10), (-4 + 9 * math.cos(a), FY + 18, 10 + 9 * math.sin(a)), 0.05, lit('spoke', '#ffe0a0', 1.5))
        box(f'Gondola {k}', (0.6, 0.6, 0.6), (-4 + 9.4 * math.cos(a), FY + 17.6, 10 + 9.4 * math.sin(a) - 0.4), mat_plain(f'gond{k % 4}', ['#d0202e', '#f2c14e', '#2f8ce0', '#3fa36b'][k % 4]))
    cyl('Helter skelter', 1.6, 10, (7.5, FY + 12, 0), mat_plain('hs', '#d0202e'), r2=0.8, verts=24)
    cyl('HS top', 1.8, 2.4, (7.5, FY + 12, 10), mat_plain('hs-top', '#f4f4f4'), r2=0.05, verts=24)
    for k in range(30):
        x = -6 + k * 0.42
        z = 3.3 - 0.35 * math.sin((k % 10) / 10 * math.pi)
        sphere(f'Bulb {k}', 0.05, (x, FY - 1.5, z), lit('bulb', '#ffd890', 6), segs=8)
    board('WW sign', 'WINTER WONDERLAND', (0, FY - 0.32, 2.66), 4.2, 0.72, '#1d3a5f', '#f4f4f4', sub='HYDE PARK', sub_fg='#f2c14e', glow=0.8)
    room.prop('Mulled wine', [box('Wine counter', (2.2, 0.8, 1.05), (2.7, 6.8, 0), mat_wood('counter', '#6a4226', '#3a2414', scale=3)),
                              board('Wine sign', 'MULLED WINE £7', (2.7, 6.38, 1.1), 1.9, 0.36, '#7a1f2b', '#f6e8c8', glow=0.6)]
              + [cyl(f'Cup {k}', 0.05, 0.1, (2.15 + k * 0.32, 6.8, 1.05), mat_plain('cup-red', '#c8102e'), verts=12) for k in range(4)])
    point_light('Stall warm', (0, 5.0, 3.0), 400, (1.0, 0.75, 0.45), 1.0)
    rnd = random.Random(31)
    crowd(rnd, 7, (-6, 6), (FY - 2.8, FY - 0.9))
    person('sophie-reid', -2.3, 6.8, h=1.66)
    return room, 'golden'


# ======================================================================= Southbank Skate Space (day, under the slab)
def build_southbank():
    """The Undercroft under the Southbank Centre: every surface sprayed over and over, concrete banks and ledges, the slab
    low overhead and the river light coming in from the walk."""
    streetkit.light_scene('day', samples=40)
    FY = 9.0
    room = make_room('sl-london-southbank', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('concrete', '#9a9890', '#8a8880', 6, 0.8, bump=0.2)))
    rnd = random.Random(7)

    def graffiti(im, d):
        w, h = im.size
        d.rectangle((0, 0, w, h), fill='#a8a59c')
        for _ in range(160):
            c = rnd.choice(['#e2558f', '#2f8ce0', '#f2c14e', '#3fa36b', '#d63c3c', '#7a4fd6', '#1d1d22', '#ff8a3b', '#f4f4f4'])
            x, y = rnd.randint(0, w), rnd.randint(0, h)
            d.ellipse((x, y, x + rnd.randint(20, 140), y + rnd.randint(14, 90)), fill=c)
        for _ in range(40):
            x, y = rnd.randint(0, w), rnd.randint(0, h)
            d.text((x, y), rnd.choice(['SB', 'LDN', 'SKATE', 'LONG LIVE', 'UNDERCROFT', '1973']), font=font(rnd.randint(30, 80)), fill=rnd.choice(['#1d1d22', '#f4f4f4', '#ffcc00']))
    panel('Graffiti back', (30, 3.4), (0, FY + 0.3, 0), tex('sl-london-undercroft', 3000, 340, graffiti), glow=0.05, rough=0.8)
    box('Slab', (40, 14, 0.8), (0, FY - 2, 3.4), mat_textured('slab', '#bab6ac', '#a8a49a', 3, 0.8))
    col = mat_textured('col', '#b0aca2', '#a09c92', 3, 0.8)
    for x in (-3.6, 3.6):
        box(f'Column {x}', (0.7, 0.7, 3.4), (x, FY - 0.6, 0), col)
    board('Space sign', 'SOUTHBANK SKATE SPACE', (1.6, FY + 0.15, 2.65), 3.4, 0.42, '#1d1d22', '#f4f4f4', glow=0.2)
    room.prop('Bank', [mesh('Bank', [(-3.9, 6.2, 0), (-1.4, 6.2, 0), (-1.4, 7.6, 0.9), (-3.9, 7.6, 0.9)], [(0, 1, 2, 3)], mat_textured('bank', '#9e9a90', '#8e8a80', 4, 0.8)),
                       box('Bank back', (2.5, 0.3, 0.9), (-2.65, 7.75, 0), mat_textured('bank', '#9e9a90', '#8e8a80', 4, 0.8))])
    room.prop('Ledge', [box('Ledge', (2.2, 0.6, 0.45), (2.3, 6.9, 0), mat_textured('ledge', '#b4b0a6', '#a4a096', 4, 0.6)),
                        box('Board', (0.82, 0.22, 0.04), (1.7, 6.3, 0.08), mat_plain('deck', '#f2c14e'))])
    area_light('River light', (0, 2, 3), (30, 2), 600, (0.9, 0.95, 1.0), rot=(70, 0, 0))
    crowd(rnd, 3, (-5, 5), (FY - 1.4, FY - 0.6))
    person('kieran-southbank', -2.5, 7.95, h=1.76, behind=(7.6, 0.9))
    return room, 'day'


# ======================================================================= OVO Arena Wembley (night, fight night)
def build_wembley():
    """Ringside at OVO Arena Wembley on a creator fight night: white canvas and red ropes under the lighting rig, the
    tiers going up into the dark lit by phones, the big screen above."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#0a0c14'), 0.3)
    FY = 12.0
    room = make_room('sl-london-wembley', seam_for(FY))
    room.floor_catcher(ground(FY, mat_plain('arena-floor', '#1a1c22', rough=0.6)))
    for r in range(9):
        box(f'Tier {r}', (60, 1.4, 0.7), (0, FY + 1 + r * 1.4, r * 0.7), mat_plain('tier', '#20232c', rough=0.7))
        for k in range(44):
            rr_ = random.Random(r * 100 + k)
            if rr_.random() < .7:
                sphere(f'Fan {r}-{k}', 0.18, (-22 + k + rr_.uniform(-.3, .3), FY + 1 + r * 1.4, r * 0.7 + 0.9), lit('phone', '#cfd8ff', 0.6) if rr_.random() < .15 else mat_plain('fan', '#2a2a30', rough=0.9), segs=8)
    panel('Big screen', (5.6, 3.0), (0, FY + 12, 4.8), banner('sl-london-fight', 'FIGHT NIGHT', 1600, 860, bg='#0e0e12', fg='#ffffff', sub='OVO ARENA WEMBLEY', sub_fg='#c8102e'), glow=2.4, rough=1.0)
    ring = [box('Apron', (6.4, 6.4, 1.2), (0, FY - 3.4, 0), mat_plain('apron', '#14161c', rough=0.5)),
            box('Canvas', (6.0, 6.0, 0.04), (0, FY - 3.4, 1.2), mat_plain('canvas', '#ecebe6', rough=0.8))]
    for cx in (-3, 3):
        for cy in (-3, 3):
            ring.append(cyl(f'Post {cx}{cy}', 0.1, 1.6, (cx, FY - 3.4 + cy, 1.2), mat_plain('post', '#c8102e' if cx < 0 else '#1d3a8a', metal=0.4), verts=12))
    for z in (1.6, 2.0, 2.4):
        for cy in (-3, 3):
            ring.append(box(f'Rope {z}{cy}', (6, 0.05, 0.05), (0, FY - 3.4 + cy, z), mat_plain('rope', '#c8102e', rough=0.5)))
        for cx in (-3, 3):
            ring.append(box(f'Rope side {z}{cx}', (0.05, 6, 0.05), (cx, FY - 3.4, z), mat_plain('rope', '#c8102e', rough=0.5)))
    ring.append(panel('Apron banner', (6.4, 1.1), (0, FY - 6.61, 0.05), banner('sl-london-apron', 'CREATOR FIGHT NIGHT', 2560, 440, bg='#0e0e12', fg='#f4f4f4', sub='OVO ARENA WEMBLEY', sub_fg='#c8102e'), glow=0.5, rough=0.6))
    room.prop('Ring', ring)
    spot_light('Ringside', (0, 2.0, 5.0), 900, (1.0, 0.96, 0.9), size_deg=60, rot=(35, 0, 0))
    for k, x in enumerate((-4, 0, 4)):
        spot_light(f'Ring spot {k}', (x, FY - 3.4, 9), 2400, (1.0, 0.97, 0.92), size_deg=40, rot=(0, 0, 0))
    area_light('Truss', (0, FY - 3.4, 7.5), (8, 8), 900, (1.0, 0.96, 0.9))
    rnd = random.Random(19)
    crowd(rnd, 3, (-6.6, -3.7), (FY - 1.6, FY + 0.6))
    crowd(rnd, 3, (3.7, 6.6), (FY - 1.6, FY + 0.6))
    person('deji', 2.1, 5.0, h=1.82, flip=True)
    return room, 'night'


# ======================================================================= The Highgate House (night, the living room)
def build_highgate():
    """The living room of the Highgate House: a big grey sectional, a wall of screens over the media unit, a ring light,
    a framed football shirt, and the bay window onto the dark garden."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#141a2a'), 0.4)
    FY = 7.0
    room = make_room('sl-london-highgate', seam_for(FY))
    room.floor_catcher(ground(FY, mat_planks('oak', '#b8956a', '#8a6a44', '#4a3622', plank=(1.8, 0.18), rough=0.4, coat=0.3)))
    box('Back wall', (30, 0.3, 4.0), (0, FY + 0.6, 0), mat_plain('wall', '#e6e2da', rough=0.8))
    box('Picture rail', (30, 0.32, 0.06), (0, FY + 0.58, 3.0), mat_plain('rail', '#f4f2ee'))
    box('Skirting', (30, 0.34, 0.14), (0, FY + 0.58, 0), mat_plain('skirting', '#f4f2ee'))
    # the bay window and the garden at night
    for k in range(3):
        box(f'Bay pane {k}', (0.8, 0.05, 2.2), (-3.4 + k * 0.92, FY + 0.43, 0.55), mat_glass('bay', '#1a2638', 0.05))
        box(f'Bay sash {k}', (0.84, 0.07, 0.05), (-3.4 + k * 0.92, FY + 0.42, 1.75), mat_plain('sash', '#f4f2ee'))
    point_light('Garden lamp', (-2.6, FY + 4, 1.5), 60, (0.9, 0.95, 1.0), 0.3)
    # wall of screens
    for k, (x, z) in enumerate(((0.55, 1.35), (2.2, 1.35), (0.55, 2.25), (2.2, 2.25))):
        panel(f'Screen {k}', (1.5, 0.82), (x, FY + 0.42, z), stream_ui(f'sl-london-hg-{k}', title='LIVE', viewers=['84K', '31K', '12K', '220K'][k], accent='#9146FF'), glow=1.8, rough=1.0)
    box('Media unit', (3.8, 0.5, 0.6), (1.4, FY + 0.2, 0), mat_wood('unit', '#2a2a2e', '#1a1a1e', scale=3, rough=0.3))
    S.led_strip('Unit LED', -0.5, 3.3, FY + 0.0, 0.62, '#9146FF', strength=14, light=80)
    # the framed shirt
    box('Shirt frame', (0.8, 0.05, 1.0), (-0.55, FY + 0.42, 1.6), mat_plain('frame', '#1d1d22'))
    box('Shirt', (0.62, 0.04, 0.8), (-0.55, FY + 0.39, 1.7), mat_plain('shirt', '#c8102e'))
    board('Shirt number', '7', (-0.55, FY + 0.38, 1.95), 0.3, 0.3, '#c8102e', '#f4f4f4', glow=0.05)
    sofa = mat_textured('sofa', '#5a5e66', '#4e525a', 10, 0.95, sheen=0.3)
    room.prop('Sofa', [box('Sofa seat', (3.2, 1.0, 0.45), (-1.3, 5.4, 0), sofa, bev=0.08), box('Sofa back', (3.2, 0.3, 0.5), (-1.3, 5.8, 0.45), sofa, bev=0.08),
                       box('Sofa arm', (0.3, 1.0, 0.65), (-2.75, 5.4, 0), sofa, bev=0.08), box('Controller', (0.16, 0.1, 0.05), (-0.8, 5.3, 0.46), mat_plain('pad', '#f4f4f4'))])
    room.prop('Ring light', ring_light('Ring light', 2.3, 5.9))
    point_light('Room warm', (0, 3, 3.2), 260, (1.0, 0.85, 0.65), 0.6)
    person('zerkaa', -2.3, 6.6, h=1.8, behind=(5.95, 0.95))
    person('behzinga', -1.3, 6.9, h=1.8, flip=True, behind=(5.95, 0.95))
    person('miniminter', 3.3, 6.9, h=1.82, flip=True)
    return room, 'night'


# ======================================================================= Sam's Chicken (night, inside)
def build_chicken():
    """Inside Sam's Chicken on Kingsland Road at night: the lit menu boards with a photo of every box, the hot cabinet,
    the drinks fridge, white tiles under a red band, and the little table by the door where the interviews happen."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#141820'), 0.4)
    FY = 6.5
    room = make_room('sl-london-chicken', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('shop-floor', '#d9d6d0', '#c9c6c0', '#9a968e', size=0.3, rough=0.3, coat=0.2)))
    box('Back wall', (30, 0.3, 4.0), (0, FY + 0.6, 0), mat_tiles('wall-tile', '#f4f2ee', '#f0eee8', '#cfcac2', size=0.15, rough=0.25, vertical=True))
    box('Red band', (30, 0.32, 0.42), (0, FY + 0.58, 2.92), mat_plain('band', '#d0202e', rough=0.4))

    def menu(im, d):
        w, h = im.size
        d.rectangle((0, 0, w, h), fill='#1d1d22')
        items = [('2 PC MEAL', '£4.49'), ('WINGS BOX', '£5.99'), ('BURGER MEAL', '£5.49'), ('FAMILY BUCKET', '£14.99'), ('PERI CHIPS', '£2.29'), ('6 HOT WINGS', '£3.99')]
        for i, (n, p) in enumerate(items):
            x, y = (i % 3) * w // 3, (i // 3) * h // 2
            d.rectangle((x + 10, y + 10, x + w // 3 - 10, y + h // 2 - 10), fill='#d0202e' if (i % 2) == 0 else '#f2c14e')
            d.ellipse((x + 60, y + 30, x + w // 3 - 60, y + h // 2 - 90), fill='#c87a2a')
            d.text((x + 30, y + h // 2 - 80), n, font=font(40), fill='#ffffff')
            d.text((x + w // 3 - 160, y + h // 2 - 80), p, font=font(40), fill='#ffffff')
    panel('Menu boards', (4.6, 1.15), (-0.9, FY + 0.42, 1.7), tex('sl-london-chicken-menu', 1800, 450, menu), glow=1.8, rough=1.0)
    board('Shop name', "SAM'S CHICKEN", (-0.9, FY + 0.4, 2.96), 2.4, 0.34, '#d0202e', '#fbfaf6', glow=0.8)
    box('Counter', (5.0, 0.8, 1.05), (-0.9, FY - 0.6, 0), mat_plain('counter', '#d0202e', rough=0.4))
    box('Counter top', (5.1, 0.9, 0.05), (-0.9, FY - 0.6, 1.05), mat_plain('steel', '#c8cacc', metal=0.9, rough=0.25))
    box('Hot cabinet', (1.4, 0.6, 0.55), (-2.3, FY - 0.6, 1.1), lit('hot-cabinet', '#ffb860', 1.6))
    box('Till', (0.4, 0.35, 0.3), (0.5, FY - 0.6, 1.1), mat_plain('till', '#1d1d22'))
    room.prop('Fridge', [box('Drinks fridge', (1.1, 0.7, 2.0), (2.65, FY - 0.1, 0), mat_plain('fridge', '#1d1d22')),
                         box('Fridge glass', (0.9, 0.05, 1.7), (2.65, FY - 0.47, 0.15), lit('fridge-glow', '#e8f4ff', 1.4))]
              + [box(f'Can row {k}', (0.8, 0.05, 0.12), (2.65, FY - 0.5, 0.35 + k * 0.4), mat_plain(f'cans{k % 3}', ['#d0202e', '#2f8ce0', '#f2c14e'][k % 3])) for k in range(4)])
    steel = mat_plain('steel', '#c8cacc', metal=0.9, rough=0.25)
    room.prop('Table', [cyl('Table top', 0.36, 0.04, (1.75, 4.5, 0.74), steel, verts=24), rod('Table leg', (1.75, 4.5, 0), (1.75, 4.5, 0.74), 0.03, steel),
                        box('Box', (0.24, 0.17, 0.12), (1.68, 4.5, 0.78), mat_plain('box', '#f4f2ee')),
                        box('Box band', (0.245, 0.175, 0.03), (1.68, 4.5, 0.86), mat_plain('box-red', '#d0202e'))]
              + [cyl(f'Stool {k}', 0.17, 0.62, (x, 4.75, 0), mat_plain('stool', '#d0202e'), verts=16) for k, x in enumerate((1.2, 2.3))])
    area_light('Strip light', (0, 3.5, 3.6), (8, 1), 900, (0.95, 0.98, 1.0), rot=(0, 0, 0))
    person('hassan-chicken-shop', -1.4, FY - 0.25, h=1.76, behind=(FY - 1.0, 1.05))
    person('amelia-dimoldenberg', 2.4, 5.2, h=1.66, flip=True)
    return room, 'night'


# ======================================================================= Boxpark Shoreditch (night, match on)
def build_boxpark():
    """Boxpark Shoreditch's upstairs terrace on match night: black shipping-container units stacked two high, festoon
    lights, England flags, long beer tables and the big screen with the game on."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#141a2a'), 0.45)
    FY = 10.0
    room = make_room('sl-london-boxpark', seam_for(FY))
    room.floor_catcher(ground(FY, mat_planks('decking', '#6a5a4a', '#4a3e32', '#2a221a', plank=(1.6, 0.16), rough=0.6)))
    blk = streetkit.mat_corrugated('container', '#1f2024', '#16171a', axis='Z')
    for k in range(4):
        x = -9 + k * 6
        box(f'Container {k}', (5.8, 2.4, 2.6), (x, FY + 1.6, 0), blk)
        shop_window(f'Unit glow {k}', (4.4, 1.5), (x, FY + 0.37, 0.15), warm=['#ffcf8a', '#ffd9a8', '#ffc070', '#ffd090'][k], kind='shop', glow=1.1, seed=10 + k)
        board(f'Unit sign {k}', ['BURGERS', 'BAO', 'PIZZA', 'TACOS'][k], (x, FY + 0.36, 1.8), 2.6, 0.42, '#111114', ['#ffd27a', '#ff6b5e', '#7ad0ff', '#9be07a'][k], glow=0.9)
        box(f'Container top {k}', (5.8, 2.4, 2.6), (x, FY + 1.6, 2.62), blk)
    board('Boxpark name', 'BOXPARK', (-3.0, FY + 0.35, 3.05), 3.6, 0.7, '#1d1d22', '#f4f4f4', glow=0.8)
    panel('Big screen', (3.6, 2.0), (3.3, FY - 0.6, 1.5), tv_pitch('sl-london-boxpark-tv'), glow=2.0, rough=1.0)
    box('Screen frame', (3.8, 0.2, 2.2), (3.3, FY - 0.5, 1.4), mat_plain('frame', '#111'))
    rod('Screen leg a', (1.7, FY - 0.45, 0), (1.7, FY - 0.45, 1.4), 0.05, mat_plain('frame', '#111'))
    rod('Screen leg b', (4.9, FY - 0.45, 0), (4.9, FY - 0.45, 1.4), 0.05, mat_plain('frame', '#111'))
    for k in range(26):
        sphere(f'Bulb {k}', 0.05, (-5.2 + k * 0.42, FY - 2.0, 3.35 - 0.3 * math.sin((k % 9) / 9 * math.pi)), lit('bulb', '#ffd890', 6), segs=8)
    flag = tex('sl-london-flag', 300, 200, lambda im, d: (d.rectangle((0, 0, 300, 200), fill='#ffffff'), d.rectangle((130, 0, 170, 200), fill='#c8102e'), d.rectangle((0, 80, 300, 120), fill='#c8102e')))
    for k, x in enumerate((-5.6, 0.2)):
        panel(f'Flag {k}', (1.0, 0.66), (x, FY + 0.3, 2.9), flag, glow=0.05, rough=0.8)
    wood = mat_wood('trestle', '#a07a4a', '#6a4a2a', scale=4)
    room.prop('Beer table', [box('Table', (3.0, 0.8, 0.08), (-1.8, 6.8, 0.75), wood), box('Bench a', (3.0, 0.3, 0.06), (-1.8, 6.2, 0.45), wood),
                             box('Table leg a', (0.08, 0.7, 0.75), (-3.1, 6.8, 0), wood), box('Table leg b', (0.08, 0.7, 0.75), (-0.5, 6.8, 0), wood)]
              + [cyl(f'Pint {k}', 0.05, 0.16, (-2.9 + k * 0.7, 6.8, 0.83), mat_glass('pint', '#d8a040', 0.1), verts=12) for k in range(4)])
    point_light('Terrace warm', (0, 5, 3.2), 380, (1.0, 0.8, 0.55), 1.0)
    rnd = random.Random(41)
    crowd(rnd, 7, (-6, 1.2), (FY - 2.8, FY - 0.8))
    person('dev-boxpark', 2.2, 7.0, h=1.78, flip=True)
    return room, 'night'


# ======================================================================= Beigel Bake (night, inside)
def build_bricklane():
    """The counter at Beigel Bake on Brick Lane at 3 AM: racks of beigels on the white tiles, the glass case, the salt
    beef being cut, the price board and the queue rail."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#141820'), 0.4)
    FY = 6.0
    room = make_room('sl-london-bricklane', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('lino', '#b8b2a6', '#a8a296', '#7a7468', size=0.3, rough=0.4)))
    box('Back wall', (30, 0.3, 4.0), (0, FY + 0.6, 0), mat_tiles('white-tile', '#f4f2ee', '#eceae4', '#c8c4bc', size=0.15, rough=0.2, vertical=True))
    for k in range(3):
        box(f'Rack {k}', (1.3, 0.4, 0.05), (-2.8 + k * 1.5, FY + 0.35, 1.85), mat_plain('rack', '#a8acb0', metal=0.8))
        for j in range(5):
            cyl(f'Beigel {k}{j}', 0.1, 0.06, (-3.3 + k * 1.5 + j * 0.24, FY + 0.35, 1.9), mat_plain('beigel', '#c8904a', rough=0.7), verts=16, rot=(90, 0, 0))
    board('Shop name', 'BEIGEL BAKE', (-1.3, FY + 0.42, 2.45), 3.0, 0.5, '#fbfaf6', '#c8102e', glow=0.4)

    def prices(im, d):
        w, h = im.size
        d.rectangle((0, 0, w, h), fill='#f8f4e8')
        lines = ['SALT BEEF BEIGEL  £8.20', 'SMOKED SALMON  £4.50', 'PLAIN BEIGEL  60p', 'OPEN 24 HOURS']
        for i, t in enumerate(lines):
            d.text((30, 30 + i * 110), t, font=font(58), fill='#c8102e' if i == 3 else '#1d1d22')
    panel('Price board', (1.9, 1.25), (2.3, FY + 0.42, 1.35), tex('sl-london-beigel-prices', 900, 480, prices), glow=0.5, rough=0.6)
    box('Glass case', (5.2, 0.8, 1.1), (-1.4, FY - 0.6, 0), mat_plain('case-base', '#e6e2da'))
    box('Case glass', (5.2, 0.8, 0.5), (-1.4, FY - 0.6, 1.1), mat_glass('case', '#e8f2f4', 0.03))
    for j in range(14):
        cyl(f'Case beigel {j}', 0.1, 0.06, (-3.6 + j * 0.3, FY - 0.75, 1.17), mat_plain('beigel-light', '#dca560', rough=0.7), verts=16, rot=(90, 0, 0))
    room.prop('Salt beef', [box('Board', (0.9, 0.5, 0.06), (-2.2, FY - 0.6, 1.62), mat_wood('board', '#c89a6a', '#8a6a44', scale=4)),
                            box('Beef', (0.45, 0.28, 0.2), (-2.2, FY - 0.6, 1.68), mat_plain('beef', '#9a3a2a', rough=0.6))])
    chrome = mat_plain('chrome', '#d8dadc', metal=1.0, rough=0.12)
    room.prop('Queue rail', [rod('Queue rail', (0.7, 4.5, 1.0), (2.3, 4.5, 1.0), 0.03, chrome),
                             rod('Rail post a', (0.7, 4.5, 0), (0.7, 4.5, 1.0), 0.03, chrome),
                             rod('Rail post b', (2.3, 4.5, 0), (2.3, 4.5, 1.0), 0.03, chrome)])
    area_light('Strip light', (0, 3.5, 3.6), (8, 1), 1000, (0.95, 0.98, 1.0))
    person('irene-beigel-bake', -1.0, FY - 0.25, h=1.66, behind=(FY - 1.0, 1.1))
    person('harry-pinero', 1.5, 5.0, h=1.8, flip=True)
    person('jamal-pierce', 2.5, 5.5, h=1.78, flip=True)
    return room, 'night'


# ======================================================================= Hackney Wick Studio (night, your unit)
def build_studio():
    """Your unit at Hackney Wick: painted brick, steel windows over the canal, cameras on tripods, a green screen on a
    frame, a worn leather sofa, the subathon timer and a plant in the corner."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#141a26'), 0.4)
    FY = 7.5

    def canal_view(k):
        def draw(im, d):
            # the Lea at blue hour through the steel windows: sky, the warehouses across the water, their lit windows
            w, h = im.size
            for y in range(h):
                t = y / h
                d.line((0, y, w, y), fill=(int(40 + 50 * t), int(52 + 46 * t), int(96 + 40 * t)))
            r = random.Random(40 + k)
            x = 0
            while x < w:
                bw, bh = r.randint(70, 160), r.randint(150, 330)
                d.rectangle((x, h - bh, x + bw, h), fill=(26, 28, 38))
                for wy in range(h - bh + 20, h - 40, 34):
                    for wx in range(x + 12, x + bw - 18, 28):
                        if r.random() < 0.35:
                            d.rectangle((wx, wy, wx + 12, wy + 16), fill=(255, 206, 140))
                x += bw + r.randint(0, 20)
            d.rectangle((0, int(h * .9), w, h), fill=(30, 44, 66))
        return draw
    room = make_room('sl-london-studio', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('studio-concrete', '#7a7872', '#6a6862', 5, 0.6, bump=0.1, coat=0.2)))
    brick_wall('Brick', FY + 0.6, -30, 30, 4.6, '#8e5a42')
    for k in range(2):
        x = -3.5 + k * 1.8
        panel(f'Canal view {k}', (1.6, 2.0), (x, FY + 0.4, 1.0), tex(f'sl-london-canal-{k}', 480, 600, canal_view(k)), glow=1.1, rough=0.2)
        box(f'Window bar {k}', (1.6, 0.06, 0.04), (x, FY + 0.36, 2.0), mat_plain('steel', '#1d1f22', metal=0.6))
        box(f'Window mullion {k}', (0.04, 0.06, 2.0), (x, FY + 0.36, 1.0), mat_plain('steel', '#1d1f22', metal=0.6))
    box('Green screen', (3.0, 0.05, 2.6), (2.6, FY + 0.3, 0.1), mat_plain('green', '#2fb04a', rough=0.9))
    for x in (1.1, 4.1):
        rod(f'Screen pole {x}', (x, FY + 0.3, 0), (x, FY + 0.3, 2.85), 0.025, mat_plain('rig', '#1a1a1c', metal=0.7))

    def timer(im, d):
        w, h = im.size
        d.rectangle((0, 0, w, h), fill='#0b0b0e')
        d.text((40, 30), '71:12:44', font=font(150), fill='#ff4747')
        d.text((44, 210), 'SUBATHON', font=font(46), fill='#ffffff')
    panel('Timer', (1.5, 0.5), (2.6, FY + 0.4, 2.85), tex('sl-london-timer', 900, 300, timer), glow=1.8, rough=1.0)
    board('Studio sign', 'HACKNEY WICK STUDIO', (-1.6, FY + 0.4, 3.0), 3.0, 0.36, '#f4f4f4', '#1d1d22', glow=0.2)
    leather = mat_textured('leather', '#6a3a22', '#4a2414', 8, 0.5, coat=0.3)
    room.prop('Sofa', [box('Sofa seat', (2.4, 1.0, 0.45), (-2.0, 5.6, 0), leather, bev=0.1), box('Sofa back', (2.4, 0.3, 0.55), (-2.0, 6.0, 0.45), leather, bev=0.1),
                       box('Sofa arm', (0.28, 1.0, 0.62), (-0.85, 5.6, 0), leather, bev=0.1)])
    room.prop('Cameras', camera_rig('Cam A', 0.9, 5.5) + camera_rig('Cam B', 2.7, 6.3))
    room.prop('Ring light', ring_light('Ring', -0.3, 6.7))
    room.prop('Plants', [cyl('Pot', 0.25, 0.45, (-3.5, 7.3, 0), mat_plain('pot', '#c86a4a')), sphere('Plant', 0.5, (-3.5, 7.3, 0.9), mat_plain('leaf', '#3f7a3c', rough=0.9), scale=(1, 1, 1.4), segs=16)])
    S.led_strip('Wall LED', -6, 6, FY + 0.35, 3.45, '#9146FF', strength=12, light=140)
    point_light('Desk lamp', (2, 5, 2.6), 160, (1.0, 0.85, 0.65), 0.3)
    point_light('Sofa lamp', (-2.4, 4.6, 2.4), 260, (1.0, 0.8, 0.6), 0.5)
    person('zara-okafor', 2.1, 7.0, h=1.7, flip=True)
    return room, 'night'


# ======================================================================= Hackney Marshes (day)
def build_marshes():
    """The touchline at Hackney Marshes on a Sunday morning: pitch after pitch to the trees, a goal with its net, a
    corner flag, kit bags and cones, the changing pavilion and the tower blocks beyond."""
    streetkit.light_scene('day', samples=40)
    FY = 14.0
    room = make_room('sl-london-marshes', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('marsh-grass', '#7caa55', '#6c9a48', 16, 0.95, bump=0.2), depth=40))
    line = mat_plain('line', '#f4f8ee', rough=0.9)
    plane('Touchline', (60, 0.12), (0, 7.4, 0.004), line)
    plane('Far touchline', (60, 0.12), (0, FY + 10, 0.004), line)
    plane('Halfway', (0.12, 16.6), (-3.0, 15.7, 0.004), line)
    goal = mat_plain('goal', '#f8f8f8', rough=0.4)
    gy = FY + 6.0
    rod('Post a', (1.6, gy, 0), (1.6, gy, 2.44), 0.06, goal)
    rod('Post b', (8.9, gy, 0), (8.9, gy, 2.44), 0.06, goal)
    rod('Bar', (1.6, gy, 2.44), (8.9, gy, 2.44), 0.06, goal)
    plane('Net', (7.3, 2.4), (5.25, gy + 1.0, 1.22), mat_glass('net', '#f4f4f4', 0.4), rot=(90, 0, 0))
    box('Pavilion', (14, 4, 3.2), (-6, FY + 22, 0), streetkit.mat_brick('pav', '#b07a5a', '#8a5a40', '#c8bcaa'))
    box('Pavilion roof', (14.6, 4.6, 0.3), (-6, FY + 22, 3.2), mat_plain('pav-roof', '#5f6872'))
    board('Pavilion sign', 'HACKNEY MARSHES', (-6, FY + 19.9, 2.2), 5.0, 0.7, '#2f6b4a', '#f4f4f4', glow=0.2)
    for k in range(14):
        r = random.Random(k)
        sphere(f'Tree {k}', r.uniform(1.6, 2.8), (-40 + k * 6, FY + 30, 2.4), mat_plain('tree', r.choice(['#5e8f45', '#6a9a4c', '#4f7d3c']), rough=0.9), scale=(1, 1, 1.2), segs=16)
    for k in range(3):
        box(f'Tower block {k}', (3.4, 3, 11), (12 + k * 6, FY + 40, 0), mat_plain('estate', '#c9c6bf', rough=0.8))
    rnd = random.Random(60)
    crowd(rnd, 11, (-16, 16), (FY + 1, FY + 7))
    room.prop('Kit', [box('Kit bag', (0.9, 0.4, 0.4), (-3.0, 6.8, 0), mat_plain('bag', '#1d2a4a'), bev=0.1),
                      box('Kit bag 2', (0.8, 0.4, 0.35), (-2.1, 6.95, 0), mat_plain('bag2', '#c8102e'), bev=0.1)]
              + [cyl(f'Cone {k}', 0.12, 0.25, (1.0 + k * 0.7, 6.8, 0), mat_plain('cone', '#ff8a1a'), r2=0.02, verts=16) for k in range(4)]
              + [sphere('Ball', 0.11, (0.3, 6.6, 0.11), mat_plain('ball', '#f4f4f4'), segs=16)])
    room.prop('Corner flag', [rod('Flag pole', (3.6, 7.4, 0), (3.6, 7.4, 1.5), 0.02, mat_plain('pole', '#f4f4f4')),
                              box('Flag', (0.4, 0.02, 0.3), (3.8, 7.4, 1.35), mat_plain('flag', '#f2c14e'))])
    person('gaz-sunday-league', -1.4, 6.5, h=1.78)
    return room, 'day'


# ======================================================================= London Stadium (day, charity match)
def build_stadium():
    """Pitchside at London Stadium for the charity match: the stands full under the roof, LED boards running round,
    the dugout, and two of the lads on the touchline."""
    streetkit.light_scene('day', samples=40)
    FY = 16.0
    room = make_room('sl-london-stadium', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('pitch', '#4f9a44', '#45903c', 6, 0.9, bump=0.1), depth=40))
    for k in range(10):
        plane(f'Stripe {k}', (60, 1.6), (0, 5 + k * 3.2, 0.003), mat_plain('stripe', '#56a34a', rough=0.9))
    plane('Pitch line', (60, 0.14), (0, 8.2, 0.006), mat_plain('line', '#f4f8ee'))

    def boards(im, d):
        w, h = im.size
        d.rectangle((0, 0, w, h), fill='#7a2f5f')
        for k in range(6):
            d.text((40 + k * w // 6, 22), ['CHARITY MATCH', 'LONDON STADIUM', 'ALL STARS', 'DONATE NOW', 'STREAMER XI', 'LIVE'][k], font=font(56), fill='#ffffff')
    panel('LED boards', (40, 1.0), (0, FY + 0.2, 0), tex('sl-london-led', 2400, 100, boards), glow=1.8, rough=1.0)
    for r in range(12):
        box(f'Stand {r}', (60, 1.0, 0.6), (0, FY + 2 + r * 1.0, r * 0.6), mat_plain('stand', '#e8e6e2', rough=0.8))
        for k in range(56):
            rr_ = random.Random(r * 1000 + k)
            if rr_.random() < .82:
                sphere(f'Fan {r}-{k}', 0.2, (-28 + k + rr_.uniform(-.3, .3), FY + 2 + r * 1.0, r * 0.6 + 0.85), mat_plain(f'fan{k % 5}', ['#d0202e', '#1d2a4a', '#f4f4f4', '#7a2f5f', '#f2c14e'][k % 5], rough=0.9), segs=8)
    box('Roof', (60, 8, 0.4), (0, FY + 16, 7.4), mat_plain('roof', '#f4f2ee', rough=0.5))
    room.prop('Dugout', [box('Dugout', (3.6, 1.4, 2.0), (-3.0, 7.6, 0), mat_glass('dugout', '#c8d8e4', 0.05)),
                         box('Dugout seats', (3.2, 0.6, 0.5), (-3.0, 7.8, 0), mat_plain('seats', '#1d2a4a'))])
    room.prop('Ball', [sphere('Match ball', 0.11, (2.0, 6.6, 0.11), mat_plain('ball', '#f4f4f4'), segs=16)])
    rnd = random.Random(70)
    crowd(rnd, 6, (-8, 8), (FY - 4.0, FY - 1.0))
    person('chunkz', 2.8, 7.0, h=1.84, flip=True)
    person('w2s', -1.4, 6.8, h=1.8)
    return room, 'day'


# ======================================================================= Westfield Stratford City (day, the atrium)
def build_westfield():
    """The atrium at Westfield Stratford City: lit shopfronts under the gallery, a crossing escalator, planters and a
    pop-up stage for a meet-and-greet."""
    streetkit.light_scene('day', samples=40)
    FY = 12.0
    room = make_room('sl-london-westfield', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('mall-floor', '#ece8e0', '#e2ded6', '#c8c4bc', size=0.9, rough=0.15, coat=0.6)))
    box('Mall wall', (60, 0.3, 10), (0, FY + 0.4, 0), mat_plain('mall-wall', '#f2efe8', rough=0.6))
    for k in range(5):
        x = -9.2 + k * 4.6
        shop_window(f'Shop {k}', (4.2, 3.2), (x, FY + 0.22, 0.1), warm=['#fbf2e2', '#eef2fa', '#faeef0', '#f0f6ee', '#f6f0e6'][k], kind='rail' if k in (0, 4) else 'shop', glow=0.9, seed=20 + k)
        board(f'Fascia {k}', ['TRAINERS', 'CAFÉ', 'BOOKS', 'TECH', 'SPORTS'][k], (x, FY + 0.12, 3.33), 4.2, 0.45, ['#1d1d22', '#f4f4f4', '#2a3a5a', '#1d1d22', '#5a1e14'][k], ['#f4f4f4', '#1d1d22', '#f4f4f4', '#9be0ff', '#f4f4f4'][k], glow=0.4)
        box(f'Pier {k}', (0.4, 0.2, 3.8), (x + 2.3, FY + 0.15, 0), mat_plain('pier', '#e2ded6'))
    box('Gallery', (60, 1.6, 0.4), (0, FY - 0.6, 3.9), mat_plain('gallery', '#f4f2ee'))
    box('Balustrade', (60, 0.05, 1.0), (0, FY - 1.38, 4.3), mat_glass('balustrade', '#e8f2f4', 0.03))
    for x in (-4.6, 4.6):
        box(f'Atrium column {x}', (0.6, 0.6, 4.3), (x, FY - 1.0, 0), mat_plain('column', '#e8e4dc', rough=0.4))
    board('Mall sign', 'WESTFIELD STRATFORD CITY', (-2.6, FY - 1.42, 3.5), 4.6, 0.42, '#1d1d22', '#f4f4f4', glow=0.3)
    room.prop('Stage', [box('Pop-up stage', (3.2, 2.0, 0.4), (-2.3, 7.4, 0), mat_plain('stage', '#1d1d22')),
                        board('Stage banner', 'MEET & GREET', (-2.3, 8.35, 0.4), 3.0, 0.8, '#9146FF', '#ffffff', glow=0.6)])
    room.prop('Planter', [box('Planter', (1.4, 1.4, 0.6), (2.9, 7.2, 0), mat_plain('planter', '#d9d6cf'))]
              + [sphere('Planter tree', 0.62, (2.9, 7.2, 1.75), mat_plain('leaf', '#4f8a3c', rough=0.9), scale=(1, 1, 1.25), segs=16),
                 cyl('Planter trunk', 0.08, 1.1, (2.9, 7.2, 0.6), mat_plain('trunk', '#6a5a44'), verts=12)])
    rnd = random.Random(80)
    crowd(rnd, 8, (-7, 7), (FY - 3.4, FY - 0.6))
    person('nella-rose', -2.3, 7.9, h=1.68, z=0.4, flip=True)
    return room, 'day'


# ======================================================================= ExCeL London (night-lit hall, Comic Con)
def build_excel():
    """A hall at ExCeL London during MCM Comic Con: banners hanging off the roof truss, booths with screens, a queue
    line, the long hall going back into the dark."""
    streetkit.light_scene('night', samples=40)
    roomkit.world_color(hexrgb('#1a1e2a'), 0.6)
    FY = 16.0
    room = make_room('sl-london-excel', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('hall-floor', '#5a5e66', '#52565e', '#3a3e44', size=1.2, rough=0.4), depth=40))
    box('Hall back', (80, 0.5, 12), (0, FY + 14, 0), mat_plain('hall-wall', '#2a2e38', rough=0.8))
    for k in range(7):
        x = -18 + k * 6
        rod(f'Truss {k}', (x, FY - 8, 6.6), (x, FY + 14, 6.6), 0.12, mat_plain('truss', '#9aa3ad', metal=0.8, rough=0.3))
    names = [('MCM COMIC CON', '#d0202e'), ('GAMES ZONE', '#9146FF'), ('CREATOR STAGE', '#2f8ce0'), ('ARTIST ALLEY', '#f2c14e'), ('MEET THE CREATORS', '#1aa673')]
    for k, (n, c) in enumerate(names):
        board(f'Banner {k}', n, (-10 + k * 5, FY + 2 + (k % 2) * 4, 4.5 + (k % 2) * 0.8), 4.2, 0.95, c, '#ffffff', glow=1.0)
    for k in range(4):
        x = -7.5 + k * 5
        box(f'Booth {k}', (4.2, 3, 3), (x, FY + 1.5, 0), mat_plain(f'booth{k % 2}', ['#1d1d22', '#2a2a36'][k % 2]))
        panel(f'Booth screen {k}', (2.6, 1.5), (x, FY - 0.05, 1.0), stream_ui(f'sl-london-excel-{k}', title='LIVE', viewers=['5.2K', '18K', '940', '61K'][k], accent=['#d0202e', '#9146FF', '#2f8ce0', '#1aa673'][k]), glow=1.6, rough=1.0)
    board('Hall sign', 'EXCEL LONDON · HALL S2', (0, FY - 0.6, 3.3), 4.0, 0.46, '#1d3a5f', '#f4f4f4', glow=0.6)
    area_light('Hall wash', (0, FY - 4, 9), (40, 12), 2400, (0.95, 0.97, 1.0))
    chrome = mat_plain('chrome', '#d8dadc', metal=1.0, rough=0.12)
    room.prop('Queue posts', [rod(f'Queue post {k}', (-3.4 + k * 1.2, 6.8, 0), (-3.4 + k * 1.2, 6.8, 1.0), 0.03, chrome) for k in range(5)]
              + [box('Queue tape', (4.8, 0.02, 0.06), (-1.0, 6.8, 0.95), mat_plain('tape', '#d0202e'))])
    rnd = random.Random(90)
    crowd(rnd, 10, (-9, 9), (FY - 4.0, FY - 1.0))
    person('niko-omilana', 2.6, 6.8, h=1.8, flip=True)
    return room, 'night'


# ======================================================================= London City Airport (day, the gate)
def build_airport():
    """The departure lounge at London City Airport: the floor-to-ceiling window onto the stand and the dock, a jet at
    the gate, the gate desk and a row of seats."""
    streetkit.light_scene('day', samples=40)
    FY = 9.0
    room = make_room('sl-london-airport', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('lounge', '#d8d6d0', '#cecac4', '#a8a49c', size=0.6, rough=0.2, coat=0.4)))
    for k in range(9):
        box(f'Mullion {k}', (0.12, 0.2, 5.0), (-16 + k * 4, FY + 0.3, 0), mat_plain('mullion', '#3a3e44', metal=0.6))
    box('Window', (40, 0.05, 5.0), (0, FY + 0.4, 0), mat_glass('lounge-window', '#e8f2f8', 0.02))
    box('Window sill', (40, 0.4, 0.4), (0, FY + 0.2, 0), mat_plain('sill', '#3a3e44', metal=0.4))
    plane('Apron', (200, 40), (0, FY + 24, -0.02), mat_textured('apron', '#8a8c90', '#7a7c80', 10, 0.7))
    plane('Dock', (200, 14), (0, FY + 40, -0.3), mat_water('dock', '#3c6a7e'))
    jet = mat_plain('jet', '#f4f4f6', rough=0.3, coat=0.6)
    cyl('Fuselage', 1.4, 22, (-2, FY + 14, 2.2), jet, rot=(0, 90, 0), verts=32)
    sphere('Nose', 1.4, (9, FY + 14, 2.2), jet, scale=(2.2, 1, 1), segs=24)
    mesh('Wing', [(-4, FY + 14, 1.8), (2, FY + 14, 1.8), (-6, FY + 24, 1.6), (-9, FY + 24, 1.6)], [(0, 1, 2, 3)], jet)
    mesh('Tail', [(-12, FY + 14, 3.4), (-9, FY + 14, 3.4), (-11, FY + 14, 8), (-13, FY + 14, 8)], [(0, 1, 2, 3)], mat_plain('tail', '#4a3a8a'))
    box('Livery', (20, 2.82, 0.3), (-2, FY + 14, 1.6), mat_plain('livery', '#4a3a8a'))
    london_skyline(FY + 48, z0=-0.4, seed=9, s=0.6)
    board('Gate sign', 'LONDON CITY AIRPORT · GATE 6', (2.6, FY + 0.15, 3.1), 4.4, 0.48, '#4a3a8a', '#ffffff', glow=0.6)
    room.prop('Gate desk', [box('Desk', (2.0, 0.8, 1.05), (2.6, 7.6, 0), mat_plain('desk', '#2a2e38')),
                            board('Desk screen', 'BOARDING', (2.6, 7.15, 1.05), 1.3, 0.34, '#1d1d22', '#3fe08a', glow=1.2)])
    room.prop('Seats', [box(f'Seat {k}', (0.6, 0.55, 0.45), (-3.6 + k * 0.65, 6.8, 0), mat_plain('seat', '#3a3e44', rough=0.4)) for k in range(5)]
              + [box('Seat beam', (3.2, 0.2, 0.08), (-2.3, 7.0, 0.3), mat_plain('beam', '#9aa3ad', metal=0.8))])
    rnd = random.Random(99)
    crowd(rnd, 4, (-6, 6), (FY - 2.0, FY - 0.8))
    person('olly-grant', 2.0, 6.5, h=1.8)
    return room, 'day'


def slug(name):
    return name.lower().replace(' ', '-').replace("'", '')


SCENES = {k[6:]: v for k, v in globals().items() if k.startswith('build_') and callable(v) and v.__module__ == __name__}

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    which = [a for a in args if not a.startswith('--')] or list(SCENES)
    for name in which:
        if '--resume' in args and os.path.exists(os.path.join(S.OUT, f'sl-london-{name}.json')):
            continue          # already rendered (lets a long run pick up where it stopped)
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
