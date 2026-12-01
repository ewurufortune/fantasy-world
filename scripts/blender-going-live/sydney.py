"""Sydney's rooms for Streamer Life (strategy/stream-cities/sl_sydney.js): the places its actions are streamed from,
built and rendered in Blender in the Classic rooms' layer format, with the same camera and kit as scenes.py.

    python3 scripts/blender-going-live/sydney.py -- [opera bridge ferry pub fishmarket bondi icebergs studio icc scg
                                                    manly luna zoo newtown] [--quick] [--emit]

Each room writes its layers to assets/scene/locations/sl-sydney-<room>/; --emit (alone, or after rendering) writes
src/classic/cities/sl_sydney-rooms.ts, which src/classic/cities/sl_sydney.tsx hands to the streamer-city seam.

Look: harbour daylight. A high, clean sun with crisp shadows and a deep blue sky (Sydney's light is harder and bluer
than Miami's haze), sandstone, white tiles, green and gold ferries. The people are Sydney's own (cut-outs baked by
scripts/build-stream-people.mjs sl_sydney into assets/city/sl_sydney/people/).
"""
import json, math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
import scenes as S                # noqa: E402  (Going Live's helpers: cut-outs, panels, banners, the room camera)
from scenes import *              # noqa: F401,F403,E402
import streetkit, roomkit         # noqa: E402
import bpy                        # noqa: E402

ROOT = roomkit.ROOT
S.NPC_POSES = os.path.join(ROOT, 'assets', 'city', 'sl_sydney', 'people')
SKY_SYD = [(0.0, '#E8F6FF'), (0.25, '#A8DBF6'), (1.0, '#3E9BE0')]
GREEN, GOLD, CREAM = '#1f6b3f', '#e8b53a', '#efe5c6'
SAND = '#e4c58f'


def sydney_light(mode='day', samples=48, sky_y=330):
    """A clear Sydney day: the hard high sun, a blue world fill and a deep blue sky card. 'golden' is late afternoon."""
    sc = roomkit.reset(samples=samples, exposure=-0.75 if mode == 'day' else -0.2)
    if mode == 'day':
        roomkit.world_color(hexrgb('#9fd2f2'), 1.05)
        roomkit.sun_light('Sun', (40, 0, -35), 6.2, hexrgb('#fff4e2'), 0.9)
        streetkit.sky_gradient(SKY_SYD, y=sky_y, width=sky_y * 4.2, height=sky_y * 1.2, strength=1.55)
    else:
        roomkit.world_color(hexrgb('#b8c4dc'), 0.85)
        roomkit.sun_light('Sun', (72, 0, -52), 6.0, hexrgb('#ffc890'), 1.2)
        streetkit.sky_gradient([(0.0, '#ffe7b8'), (0.18, '#ffc98a'), (0.5, '#a9c8e8'), (1.0, '#5a8fd0')], y=sky_y, width=sky_y * 4.2, height=sky_y * 1.2, strength=1.45, span=1.6)
    roomkit.camera(streetkit.CAM_H, streetkit.HORIZON, streetkit.LENS)
    sc.camera.data.clip_end = max(2000, sky_y * 1.5)  # the far sky card must stay inside the camera's range
    return sc


# ---------------------------------------------------------------- Sydney pieces
def ocean(name, y0=14, colour='#1f78b4', far=320):
    """Open water from y0 to the horizon, with a few breaking lines near the shore."""
    plane(name, (400, far), (0, y0 + far / 2, -0.05), mat_water(name.lower().replace(' ', '-'), deep=colour, rough=0.04, wave_scale=3.0, bump=0.25))


def surf(name, y, x0=-14, x1=14, n=3):
    rnd = random.Random(name)
    foam = mat_plain('foam', '#f4fbff', rough=0.6)
    out = []
    for k in range(n):
        yy = y + k * 2.2 + rnd.uniform(-0.3, 0.3)
        for j in range(8):
            xa = x0 + (x1 - x0) * j / 8 + rnd.uniform(-0.3, 0.3)
            out.append(box(f'{name} {k} {j}', ((x1 - x0) / 8 * rnd.uniform(.5, .95), 0.35, 0.04), (xa, yy, -0.04), foam))
    return out


def norfolk_pine(name, x, y, h=11.0, seed=1):
    """Manly's Norfolk Island pines: a straight trunk and flat, evenly spaced tiers of dark green whorls."""
    rnd = random.Random(seed)
    trunk = mat_textured('np-trunk', '#6b5440', '#4a3a2c', 30, 0.9, bump=0.4)
    leaf = mat_textured('np-leaf', '#2c5a32', '#1d4426', 10, 0.85, bump=0.5)
    out = [cyl(f'{name} trunk', 0.2, h, (x, y, 0), trunk, verts=12, r2=0.06)]
    tiers = 13
    for t in range(tiers):
        z = h * (0.22 + 0.76 * t / tiers)
        r = 1.7 * (1 - t / tiers) ** 0.9 + 0.3
        out.append(cyl(f'{name} tier {t}', r, 0.3, (x + rnd.uniform(-.05, .05), y, z), leaf, verts=10, r2=r * 0.55))
    out.append(cyl(f'{name} top', 0.35, 1.0, (x, y, h * 0.98), leaf, verts=8, r2=0.02))
    return out


def gum_tree(name, x, y, h=8.0, seed=2):
    """A eucalypt: a pale, smooth trunk forking into thin branches, with grey-green clumps of leaves."""
    rnd = random.Random(seed)
    bark = mat_textured('gum-bark', '#e6ddd0', '#bdb1a2', 14, 0.7, bump=0.15)
    leaf = mat_textured('gum-leaf', '#7d9a6a', '#5b7a4e', 9, 0.8, bump=0.3)
    out = [rod(f'{name} trunk', (x, y, 0), (x + .3, y, h * .45), 0.24, bark, verts=12, r2=0.17)]
    for k in range(5):
        a = k / 5 * math.tau + rnd.uniform(-.3, .3)
        tip = (x + .3 + 2.0 * math.cos(a), y + 1.2 * math.sin(a), h * rnd.uniform(.7, .95))
        out.append(rod(f'{name} limb {k}', (x + .3, y, h * .45), tip, 0.11, bark, verts=8, r2=0.05))
        for j in range(3):
            out.append(sphere(f'{name} leaves {k}{j}', rnd.uniform(.7, 1.1), (tip[0] + rnd.uniform(-.6, .6), tip[1] + rnd.uniform(-.4, .4), tip[2] + rnd.uniform(-.2, .5)), leaf, scale=(1.3, 1.0, .7), segs=12))
    return out


def sail(name, loc, w, h, d=None, rot_z=0.0, mat=None, lean=0.0):
    """One of the Opera House's shells, side-on: the pointed sail profile (its back rising in a quarter-ellipse from
    the rear foot and curling over to the tip, its open front dropping almost straight to the front foot), rounded
    across its width w so the light runs over it. rot_z 0 opens it toward +x, 180 toward -x."""
    L = 0.95 * h
    verts, faces = [], []
    nv, nphi = 22, 24
    for j in range(nv + 1):
        v = j / nv
        xb = -L / 2 + 0.85 * L * (1 - math.sqrt(max(0.0, 1 - v * v)))
        xf = 0.5 * L - 0.15 * L * v ** 1.6
        xm, hx = (xb + xf) / 2, max(1e-3, (xf - xb) / 2)
        hy = w / 2 * (1 - v) ** 0.55 + 1e-3
        for i in range(nphi):
            ph = i / nphi * math.tau
            verts.append((xm + hx * math.cos(ph), hy * math.sin(ph), h * v))
    for j in range(nv):
        for i in range(nphi):
            a, b2 = j * nphi + i, j * nphi + (i + 1) % nphi
            faces.append((a, b2, b2 + nphi, a + nphi))
    o = mesh(name, verts, faces, mat or tile_mat(), loc=loc, smooth=True)
    o.rotation_euler = (0, 0, math.radians(rot_z))
    return o


_TILE = {}


def tile_mat():
    """The sails' white and cream chevron tiles."""
    if 'm' not in _TILE:
        _TILE['m'] = mat_tiles('opera-tiles', '#fbfaf3', '#ece6d2', '#d9d2bd', size=0.35, rough=0.25, coat=0.6, bump=0.06)
    return _TILE['m']


def opera_house(prefix, x, y, s=1.0):
    """The whole building at a distance: podium and two rows of shells."""
    out = [box(f'{prefix} podium', (34 * s, 60 * s, 4 * s), (x, y, 0), mat_textured('opera-pod', '#d9bd8f', '#c9aa78', 6, 0.7))]
    for k, (dy, w, h, d) in enumerate(((-18, 11, 14, 9), (-8, 13, 19, 11), (4, 15, 24, 13), (14, 13, 20, 11))):
        for side in (-1, 1):
            sc = 1 if side < 0 else 0.86
            out.append(sail(f'{prefix} shell {k}{side}', (x + side * 7.5 * s, y + dy * s, 4 * s), w * s * sc, h * s * sc, d * s * sc, rot_z=180 if k == 3 else 0))
    return out


def harbour_bridge(prefix, x, y, span=60.0, z0=0.0):
    """A distant Harbour Bridge: four granite pylons and the steel arch with its deck, running across the view."""
    steel = mat_plain('hb-steel', '#7d8791', metal=0.5, rough=0.5)
    gran = mat_textured('hb-granite', '#d6c3a0', '#bfa983', 8, 0.8)
    out = []
    for sx in (-1, 1):
        for dz in (-1.6, 1.6):
            out.append(box(f'{prefix} pylon {sx}{dz}', (5, 3, 16), (x + sx * span / 2, y + dz, z0), gran))
    yt = lambda u: z0 + 6 + 20 * (1 - u * u)
    yb = lambda u: z0 + 2 + 17 * (1 - u * u)
    n = 24
    for dz in (-1.6, 1.6):
        for i in range(n):
            u0, u1 = -1 + 2 * i / n, -1 + 2 * (i + 1) / n
            xa, xb = x + u0 * span * .45, x + u1 * span * .45
            out.append(rod(f'{prefix} top {dz} {i}', (xa, y + dz, yt(u0)), (xb, y + dz, yt(u1)), 0.35, steel, verts=6))
            out.append(rod(f'{prefix} bot {dz} {i}', (xa, y + dz, yb(u0)), (xb, y + dz, yb(u1)), 0.4, steel, verts=6))
            out.append(rod(f'{prefix} web {dz} {i}', (xa, y + dz, yb(u0)), (xb, y + dz, yt(u1)), 0.15, steel, verts=4))
    out.append(box(f'{prefix} deck', (span * 1.1, 4, 0.8), (x, y, z0 + 9), mat_plain('hb-deck', '#6b737c', rough=0.6)))
    return out


def city_skyline(prefix, x0, x1, y, seed=4, hmax=28):
    """Sydney's towers across the water: pale glass and sandstone, Sydney Tower's golden turret among them."""
    rnd = random.Random(seed)
    out = []
    x = x0
    while x < x1:
        w = rnd.uniform(2.5, 6)
        h = rnd.uniform(6, hmax) * (1.3 if abs(x - (x0 + x1) / 2) < (x1 - x0) * .2 else 1)
        c = rnd.choice(['#c9d6e0', '#b4c6d4', '#dccfb8', '#a9bccc', '#e8e2d6'])
        out.append(box(f'{prefix} tower {len(out)}', (w, 3, h), (x, y + rnd.uniform(-2, 2), 0), mat_plain(f'sky-{c}', c, rough=0.3, metal=0.2)))
        x += w + rnd.uniform(0.2, 1.4)
    tx = (x0 + x1) / 2 + 2
    out.append(cyl(f'{prefix} Sydney Tower', 0.5, hmax * 1.7, (tx, y - 1, 0), mat_plain('st-shaft', '#d8dce0')))
    out.append(cyl(f'{prefix} Sydney Tower turret', 2.2, 3.2, (tx, y - 1, hmax * 1.55), mat_plain('st-turret', '#e2b544', metal=0.5, rough=0.3), r2=1.6))
    return out


def ferry(prefix, x, y, s=1.0, rot=0.0):
    """A Sydney ferry: green hull, gold trim, a cream deckhouse with a row of windows and a white roof."""
    grp = []
    grp.append(box(f'{prefix} hull', (12 * s, 3.4 * s, 1.4 * s), (x, y, -0.4), mat_plain('ferry-hull', GREEN, rough=0.4, coat=0.5), bev=0.3 * s))
    grp.append(box(f'{prefix} trim', (12.1 * s, 3.5 * s, 0.2 * s), (x, y, 0.95 * s), mat_plain('ferry-gold', GOLD, rough=0.4)))
    grp.append(box(f'{prefix} house', (9 * s, 3 * s, 1.5 * s), (x, y, 1.15 * s), mat_plain('ferry-cream', CREAM, rough=0.5)))
    grp.append(box(f'{prefix} windows', (9.05 * s, 3.05 * s, 0.6 * s), (x, y, 1.6 * s), mat_plain('ferry-win', '#2a3a3f', rough=0.15, metal=0.4)))
    grp.append(box(f'{prefix} roof', (9.6 * s, 3.3 * s, 0.2 * s), (x, y, 2.65 * s), mat_plain('ferry-roof', '#fbfaf6')))
    grp.append(box(f'{prefix} wheelhouse', (2.5 * s, 2 * s, 1.0 * s), (x, y, 2.85 * s), mat_plain('ferry-cream', CREAM)))
    for o in grp:
        o.rotation_euler[2] = math.radians(rot)
    return grp


def sign_board(name, text_, loc, w, h, bg, fg, sub=None, glow=0.0, rough=0.5):
    """A flat painted sign (Pillow) facing the camera."""
    return panel(name, (w, h), loc, banner(name.lower().replace(' ', '-'), text_, int(w * 400), int(h * 400), bg=bg, fg=fg, sub=sub), glow=glow, rough=rough)


def bench(name, x, y, rot=0, wood='#b07a45'):
    m = mat_planks(f'{name}-slats', wood, '#6b4220', '#2a1a10', plank=(1.6, 0.1))
    out = [box(f'{name} seat', (1.7, 0.5, 0.06), (x, y, 0.44), m), box(f'{name} back', (1.7, 0.06, 0.4), (x, y + 0.24, 0.56), m, rot=(-10, 0, 0))]
    for sx in (-0.75, 0.75):
        out.append(box(f'{name} leg {sx}', (0.07, 0.5, 0.44), (x + sx, y, 0), mat_plain('bench-iron', '#2a2c30', metal=0.6)))
    return out


def surfboard(name, x, y, z, color, length=2.2, rot=(0, 0, 0)):
    b = sphere(name, 0.5, (x, y, z), mat_plain(f'board-{color}', color, rough=0.2, coat=0.8), scale=(0.28, 0.06, length / 2))
    b.rotation_euler = tuple(math.radians(a) for a in rot)
    return b


# ======================================================================= Opera House forecourt (golden hour)
def build_opera():
    """The Monumental Steps at golden hour: the sails rising behind, the forecourt, the lamp standards and a crowd on
    the steps."""
    sydney_light('golden', samples=48)
    FY = 9.0
    room = make_room('sl-sydney-opera', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_tiles('opera-forecourt', '#e2d2b4', '#d6c4a2', '#b9a682', size=1.2, rough=0.75, coat=0.0, bump=0.08))
    room.floor_catcher(floor)
    # the Monumental Steps: a broad flight of granite treads up to the podium terrace
    for k in range(10):
        box(f'Step {k}', (60, 0.45, 0.16), (0, FY + 0.22 + k * 0.45, k * 0.16), mat_plain('step', '#d8bf98' if k % 2 else '#cfb48a', rough=0.65))
    plane('Terrace', (300, 140), (0, FY + 74.5, 1.6), mat_tiles('terrace', '#d8c4a0', '#ccb690', '#b09a76', size=1.6, rough=0.75, coat=0.0))
    # the building side-on across the terrace: the sandstone podium and the two rows of shells, the big ones at the
    # city end leaning back over the smaller ones toward the harbour
    OX, OY, K = 2.0, FY + 140, 1.3
    box('Podium', (86 * K, 26 * K, 5.2 * K), (OX, OY + 6 * K, 1.6), mat_textured('podium', '#d6b98a', '#c4a676', 8, 0.7))
    rows = ((-26, 13, 15, 9), (-14, 16, 21, 12), (0, 19, 27, 14), (14, 16, 23, 12))
    for r, (dx, w, h, d) in enumerate(rows):
        for row, (dy, sc) in enumerate(((0, 1.0), (14, 0.86))):
            sc *= K
            sail(f'Sail {r}{row}', (OX + dx * sc, OY + dy * K, 1.6 + 5.2 * K), w * sc, h * sc, d * sc, rot_z=0 if r < 3 else 180)
    for k in range(2):
        sail(f'Restaurant sail {k}', (OX + 30 * K, OY - 8 * K + k * 2, 1.6 + 5.2 * K), 6 * K, 9 * K, 4 * K, rot_z=0 if k else 180)
    # lamp standards and the bollards along the forecourt
    for k, x in enumerate((-8.5, -3.0, 3.0, 8.5)):
        rod(f'Lamp {k}', (x, FY - 0.6, 0), (x, FY - 0.6, 4.2), 0.06, mat_plain('lamp-post', '#2d3036', metal=0.6))
        sphere(f'Lamp {k} globe', 0.22, (x, FY - 0.6, 4.35), lit('lamp-globe', '#fff1d6', 2.5))
    for k in range(9):
        cyl(f'Bollard {k}', 0.12, 0.7, (-8 + k * 2, FY - 1.4, 0), mat_plain('bollard', '#c9b18a', rough=0.6))
    # people sitting and standing on the steps
    S.cutout('lena-costa', -1.6, FY + 0.2, h=1.7)
    S.cutout('mia-tran', -4.2, FY + 1.6, h=1.66, z=0.48, pose='hips')
    S.cutout('benji-tran', 4.6, FY + 2.0, h=1.74, z=0.64, flip=True)
    S.cutout('fasffy', 1.6, FY + 0.5, h=1.68, z=0.16, flip=True, pose='hips')
    S.cutout('jack-rivers', 6.4, FY - 0.2, h=1.78, flip=True)
    # ---- props: a bench with a tote bag (left) and the sandstone name plinth (right)
    B = bench('Opera bench', -3.4, 7.2)
    B.append(box('Tote bag', (0.35, 0.15, 0.35), (-3.0, 7.15, 0.5), mat_plain('tote', '#2f6e9a', rough=0.8), bev=0.03))
    room.prop('Bench', B)
    P = [box('Name plinth', (1.9, 0.6, 1.0), (2.8, 7.2, 0), mat_textured('plinth', '#d6b98a', '#c4a676', 8, 0.7), bev=0.03)]
    P.append(painted_text('Plinth words', 'SYDNEY OPERA HOUSE', (2.8, 6.89, 0.55), 0.13, '#5a4630', 'caps'))
    room.prop('Name plinth', P)
    return room, 'golden'


# ======================================================================= the top of the Harbour Bridge
def build_bridge():
    """BridgeClimb at the summit: the catwalk on the arch's top chord with its railings and the flags, and far below
    the harbour, the Opera House, the city and a ferry crossing."""
    sydney_light('day', samples=48, sky_y=1900)
    FY = 8.6
    room = make_room('sl-sydney-bridge', seam_for(FY))
    steel = mat_plain('bridge-steel', '#87909a', metal=0.45, rough=0.5)
    floor = plane('Floor', (24, FY + 4), (0, (FY - 4) / 2 + 0.2, 0), mat_tiles('catwalk', '#7d858d', '#737b83', '#4f565c', size=0.3, coat=0.0, rough=0.6, bump=0.2))
    room.floor_catcher(floor)
    # the far rail and the chord falling away beyond it
    for k in range(13):
        rod(f'Far post {k}', (-6 + k, FY, 0), (-6 + k, FY, 1.1), 0.03, steel)
    for z in (0.5, 1.1):
        rod(f'Far rail {z}', (-7, FY, z), (7, FY, z), 0.035, steel)
    box('Chord', (24, 1.2, 0.5), (0, FY + 0.6, -0.5), steel)
    for k in range(8):
        rod(f'Hanger {k}', (-7 + k * 2, FY + 1.0, -0.5), (-7 + k * 2, FY + 2.5, -14), 0.12, steel)
    # the arch itself: the upper and lower chords falling away left and right of the crown, braced with a lattice,
    # so the summit reads as the top of the coathanger
    for side in (-1, 1):
        for dy, dz in ((3.0, -0.8), (3.0, -4.2)):
            pts = [(side * (1.5 + t * 2.2), FY + dy, dz - 0.035 * (t * 2.2) ** 2) for t in range(12)]
            for a, b in zip(pts, pts[1:]):
                rod(f'Arch chord {side} {dz}', a, b, 0.45, steel)
        for t in range(11):
            x0 = side * (1.5 + t * 2.2)
            x1 = side * (1.5 + (t + 1) * 2.2)
            ztop0 = -0.8 - 0.035 * (t * 2.2) ** 2
            zbot1 = -4.2 - 0.035 * ((t + 1) * 2.2) ** 2
            rod(f'Arch brace {side} {t}', (x0, FY + 3.0, ztop0), (x1, FY + 3.0, zbot1), 0.16, steel)
            rod(f'Arch post {side} {t}', (x0, FY + 3.0, ztop0), (x0, FY + 3.0, -4.2 - 0.035 * (t * 2.2) ** 2), 0.14, steel)
    # the flags on their masts at the crown
    for k, (x, kind) in enumerate(((-2.4, 'au'), (2.4, 'nsw'))):
        rod(f'Mast {k}', (x, FY + 0.4, 0), (x, FY + 0.4, 3.6), 0.04, mat_plain('mast', '#e6e8ea', metal=0.4))

        def flag(im, d, kind=kind):
            d.rectangle((0, 0, 400, 200), fill='#012169')
            d.line((0, 0, 200, 100), fill='white', width=22); d.line((200, 0, 0, 100), fill='white', width=22)
            d.line((0, 0, 200, 100), fill='#c8102e', width=8); d.line((200, 0, 0, 100), fill='#c8102e', width=8)
            d.rectangle((84, 0, 116, 100), fill='white'); d.rectangle((0, 34, 200, 66), fill='white')
            d.rectangle((92, 0, 108, 100), fill='#c8102e'); d.rectangle((0, 42, 200, 58), fill='#c8102e')
            if kind == 'au':
                for (sx, sy, r) in ((300, 40, 12), (340, 90, 12), (300, 160, 12), (260, 100, 10), (100, 160, 20)):
                    d.ellipse((sx - r, sy - r, sx + r, sy + r), fill='white')
            else:
                d.ellipse((270, 70, 330, 130), fill='white'); d.line((300, 76, 300, 124), fill='#c8102e', width=8); d.line((276, 100, 324, 100), fill='#c8102e', width=8)
        panel(f'Flag {k}', (1.2, 0.6), (x + 0.6, FY + 0.4, 2.9), tex(f'bridge-flag-{k}', 400, 200, flag), glow=0.0, rough=0.9)
    # far below and far off: the harbour, the Opera House on its point, the city, the north shore and a ferry
    D = -134
    plane('Harbour', (6000, 3000), (0, 1500, D), mat_water('harbour-below', deep='#1f78b4', rough=0.05, wave_scale=0.4, bump=0.2))
    for o in opera_house('Distant opera', 380, 1150, s=4.4):
        o.location[2] += D
    for o in city_skyline('Distant city', -500, -120, 1450, hmax=40):
        o.location[2] += D
        o.location[0] *= 3
        o.scale = (3.5, 3, 3.5)
    box('Bennelong point', (240, 380, 4), (382, 1150, D), mat_textured('point', '#d8c4a0', '#c4ae86', 3, 0.8))
    box('Botanic garden', (900, 700, 6), (1100, 1500, D), mat_textured('garden', '#6f9a58', '#5a8648', 3, 0.9))
    box('City land', (2600, 900, 5), (-900, 1700, D), mat_textured('cityland', '#bdb4a2', '#a89f8e', 3, 0.9))
    for o in ferry('Distant ferry', 80, 950, s=6.0, rot=25):
        o.location[2] += D
    S.cutout('hamish-croft', -0.6, FY - 0.3, h=1.8)
    S.cutout('kirra-walsh', 2.6, FY - 0.4, h=1.7, flip=True)
    # ---- props: the near railing (left) and a safety-line post with its sign (right)
    R = []
    for k in range(4):
        R.append(rod(f'Near post {k}', (-4.4 + k * 0.6, 7.0, 0), (-4.4 + k * 0.6, 7.0, 1.1), 0.035, steel))
    for z in (0.5, 1.1):
        R.append(rod(f'Near rail {z}', (-4.6, 7.0, z), (-2.4, 7.0, z), 0.04, steel))
    room.prop('Railing', R)
    P = [rod('Line post', (3.4, 7.0, 0), (3.4, 7.0, 1.2), 0.06, mat_plain('line-post', '#e2b544', metal=0.4)),
         rod('Static line', (3.4, 7.0, 1.0), (5.4, 7.6, 1.0), 0.02, mat_plain('line', '#2a2c30', metal=0.6)),
         box('Sign', (0.7, 0.04, 0.4), (3.4, 6.97, 1.25), mat_plain('sign-white', '#f4f4f0'))]
    P.append(painted_text('Sign words', 'CLIP ON', (3.4, 6.94, 1.4), 0.08, '#c8102e', 'caps'))
    room.prop('Line post', P)
    return room, 'day'


# ======================================================================= the front deck of the Manly ferry
def build_ferry():
    """The open bow of a Manly ferry heading out: green rails and life rings, timber benches, the Opera House and the
    bridge behind across the water."""
    sydney_light('day', samples=48)
    FY = 8.0
    room = make_room('sl-sydney-ferry', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_planks('ferry-deck', '#b58a5a', '#8a6038', '#3a2616', plank=(2.4, 0.14)))
    room.floor_catcher(floor)
    green = mat_plain('rail-green', GREEN, rough=0.4, coat=0.4)
    # the bow rail across the frame and the bulwark under it
    box('Bulwark', (30, 0.15, 0.9), (0, FY, 0), mat_plain('bulwark', CREAM, rough=0.5))
    box('Bulwark trim', (30, 0.2, 0.08), (0, FY, 0.9), mat_plain('ferry-gold', GOLD, rough=0.4))
    rod('Top rail', (-15, FY, 1.2), (15, FY, 1.2), 0.05, green)
    for k in range(31):
        rod(f'Stanchion {k}', (-15 + k, FY, 0.9), (-15 + k, FY, 1.2), 0.03, green)
    for k, x in enumerate((-5.5, 4.8)):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.32, minor_radius=0.07, location=(x, FY - 0.12, 0.55), rotation=(math.radians(90), 0, 0))
        t = bpy.context.active_object
        t.name = f'Life ring {k}'
        t.data.materials.append(mat_tiles(f'ring{k}', '#e85a2a', '#f4f4f0', '#f4f4f0', size=0.25, rough=0.5))
    painted_text('Ferry name', 'FRESHWATER  ·  MANLY', (0, FY - 0.08, 0.42), 0.16, GREEN, 'caps')
    # the harbour behind: the water, the Opera House and the bridge, the city between them, a sailing boat
    ocean('Harbour', y0=8.2, colour='#1f78b4')
    for o in opera_house('Opera', 18, 90, s=0.9):
        pass
    harbour_bridge('Bridge', -36, 120, span=70)
    city_skyline('City', -20, 6, 130, hmax=24)
    plane('Far shore', (400, 40), (0, 150, 0.2), mat_textured('far-shore', '#6f8f58', '#5a7a48', 4, 0.9))
    box('Yacht hull', (3, 1, 0.6), (-12, 40, -0.2), mat_plain('yacht', '#fbfaf6'))
    mesh('Yacht sail', [(-12, 40, 0.4), (-12, 40, 6.5), (-9.6, 40, 0.5)], [(0, 1, 2)], mat_plain('sail-cloth', '#f6f4ee', rough=0.7))
    S.cutout('tomo-nguyen', -2.0, FY - 0.6, h=1.74)
    S.cutout('jack-rivers', 2.4, FY - 0.7, h=1.78, flip=True, pose='hips')
    # ---- props: a timber bench (left) and the anchor winch (right)
    room.prop('Bench', bench('Deck bench', -3.6, 6.8, wood='#a87a48'))
    Wn = [cyl('Winch drum', 0.35, 0.6, (3.6, 6.9, 0.3), mat_plain('winch', '#2a2c30', metal=0.6), rot=(0, 90, 0)),
          box('Winch base', (1.0, 0.6, 0.3), (3.6, 6.9, 0), mat_plain('winch-base', GREEN, rough=0.4)),
          rod('Chain', (3.6, 7.0, 0.4), (3.6, 7.9, 0.05), 0.04, mat_plain('chain', '#3a3c40', metal=0.7))]
    room.prop('Winch', Wn)
    return room, 'day'


# ======================================================================= a pub in The Rocks
def build_pub():
    """The front bar of an old sandstone pub in The Rocks: the long timber bar and its taps, a chalkboard, framed
    photos of the bridge being built, and light from the lane through the windows."""
    sydney_light('day', samples=48)
    roomkit.world_color(hexrgb('#d9c4a4'), 0.5)
    FY = 6.8
    room = make_room('sl-sydney-pub', seam_for(FY))
    floor = plane('Floor', (20, 14), (0, FY - 5, 0), mat_planks('pub-floor', '#8a5a34', '#5e3a1e', '#2a1a0e', plank=(1.8, 0.16)))
    room.floor_catcher(floor)
    sand = mat_textured('pub-sandstone', '#d7b27a', '#c49a62', 3, 0.85, bump=0.25)
    box('Back wall', (20, 0.3, 4.0), (0, FY + 0.15, 0), sand)
    box('Ceiling', (20, 10, 0.15), (0, FY - 4, 3.6), mat_plain('pub-ceiling', '#efe6d4', rough=0.9))
    for k in range(4):
        box(f'Joist {k}', (20, 0.2, 0.25), (0, FY - k * 1.8, 3.35), mat_wood('joist', '#7a4a26', '#4a2a12'))
    # the bar along the back wall, with its brass foot rail, taps and the shelves of bottles
    wood = mat_wood('bar-wood', '#8a4a22', '#4a220e', coat=0.7)
    box('Bar', (5.0, 0.8, 1.08), (-1.9, FY - 0.9, 0), wood, bev=0.03)
    box('Bar top', (5.2, 0.95, 0.06), (-1.9, FY - 0.9, 1.08), mat_wood('bar-top', '#6a3414', '#3a1a08', coat=0.9))
    rod('Foot rail', (-4.4, FY - 1.4, 0.2), (0.6, FY - 1.4, 0.2), 0.03, mat_plain('brass', '#c9a24a', metal=0.9, rough=0.25))
    for k in range(6):
        x = -3.6 + k * 0.5
        rod(f'Tap {k}', (x, FY - 0.85, 1.14), (x, FY - 0.85, 1.5), 0.025, mat_plain('brass', '#c9a24a', metal=0.9, rough=0.25))
        box(f'Tap handle {k}', (0.06, 0.04, 0.22), (x, FY - 0.88, 1.5), mat_plain(f'taph{k}', ['#1b3a5a', '#c8102e', '#2f6e4a', '#e8b53a', '#1b1b1b', '#7a2a12'][k], rough=0.4))
    for r in range(3):
        box(f'Shelf {r}', (4.6, 0.3, 0.04), (-1.9, FY - 0.15, 1.5 + r * 0.45), mat_wood('shelf', '#7a4a26', '#4a2a12'))
        rnd = random.Random(r)
        for j in range(16):
            c = rnd.choice(['#3a5a2a', '#6a3a14', '#c9b88a', '#1a1a1a', '#8a2a2a', '#2a4a6a'])
            cyl(f'Bottle {r}{j}', 0.045, rnd.uniform(.22, .32), (-4.1 + j * 0.29, FY - 0.15, 1.54 + r * 0.45), mat_glass(f'bottle{c}', c, 0.05))
    box('Name board', (4.8, 0.05, 0.42), (-1.9, FY - 0.02, 2.86), mat_wood('nameboard', '#2a4a3a', '#1a3a2a', coat=0.6))
    painted_text('Pub name', 'FORTUNE OF WAR  ·  EST. 1828', (-1.9, FY - 0.06, 2.95), 0.17, '#e8c86a', 'deco')

    def chalk(im, d):
        d.rectangle((0, 0, 600, 800), fill='#1e2420')
        d.text((50, 40), 'ON TAP', font=S.font(70), fill='#f2efe6')
        for k, t in enumerate(('Pale ale', 'Lager', 'Ginger beer', 'Cider', 'Stout')):
            d.text((50, 160 + k * 90), t, font=S.font(48, bold=False), fill='#f2efe6')
            d.text((450, 160 + k * 90), f'${9 + k}', font=S.font(48, bold=False), fill='#f2c230')
        d.text((50, 650), 'TRIVIA TONIGHT 7PM', font=S.font(44), fill='#9ad0a0')
    box('Chalkboard frame', (1.3, 0.06, 1.7), (1.9, FY - 0.04, 0.9), mat_wood('frame', '#5a3418', '#2a1408'))
    panel('Chalkboard', (1.2, 1.6), (1.9, FY - 0.08, 0.95), tex('pub-chalk', 600, 800, chalk), glow=0.0, rough=0.9)
    # framed photos of the bridge going up, and a window to the lane
    for k, x in enumerate((3.4, 3.4)):
        def photo(im, d, k=k):
            d.rectangle((0, 0, 400, 300), fill='#d8ccb0')
            for i in range(9):
                u = -1 + i / 4
                d.line((40 + i * 40, 260, 40 + i * 40, 260 - 150 * (1 - u * u) * (1 if k else .6)), fill='#4a3a2a', width=4)
            d.arc((40, 110 if k else 170, 360, 410 if k else 350), 180, 360, fill='#3a2a1a', width=8)
        box(f'Photo frame {k}', (0.95, 0.05, 0.75), (x, FY - 0.03, 1.0 + k * 0.95), mat_wood('frame', '#5a3418', '#2a1408'))
        panel(f'Photo {k}', (0.82, 0.62), (x, FY - 0.07, 1.07 + k * 0.95), tex(f'pub-photo-{k}', 400, 300, photo), glow=0.0)
    area_light('Window light', (5.0, FY - 2.5, 2.4), (1.8, 1.6), 900, hexrgb('#fff4e0'), rot=(70, 0, 60))
    for k in range(4):
        x = -3.3 + k * 2.2
        rod(f'Pendant cord {k}', (x, FY - 1.4, 3.35), (x, FY - 1.4, 2.6), 0.008, mat_plain('cord', '#111'))
        cyl(f'Pendant {k}', 0.18, 0.2, (x, FY - 1.4, 2.42), mat_plain('pendant', '#2a4a3a', metal=0.3), r2=0.06)
        point_light(f'Pendant light {k}', (x, FY - 1.4, 2.35), 60, hexrgb('#ffd9a0'), 0.1)
    area_light('Room fill', (0, 2.0, 3.0), (8, 4), 220, hexrgb('#ffe6c8'))
    S.cutout('shaz-doyle', -2.2, FY - 0.45, h=1.68, behind=(FY - 1.35, 1.14))
    S.cutout('jules-marchetti', 0.9, FY - 1.9, h=1.76, flip=True, pose='hips')
    # ---- props: a stool (left) and a round table with schooners (right)
    st = [cyl('Stool seat', 0.22, 0.06, (-3.4, 5.4, 0.72), mat_wood('stool', '#7a4a26', '#4a2a12'))]
    for k in range(4):
        a = k / 4 * math.tau + .4
        st.append(rod(f'Stool leg {k}', (-3.4 + .1 * math.cos(a), 5.4 + .1 * math.sin(a), 0.72), (-3.4 + .24 * math.cos(a), 5.4 + .24 * math.sin(a), 0), 0.02, mat_wood('stool', '#7a4a26', '#4a2a12')))
    room.prop('Stool', st)
    T = [cyl('Table top', 0.45, 0.05, (3.3, 5.5, 0.74), mat_wood('table', '#6a3414', '#3a1a08', coat=0.8)),
         cyl('Table post', 0.05, 0.74, (3.3, 5.5, 0), mat_plain('iron', '#1e1e20', metal=0.6)),
         cyl('Table foot', 0.3, 0.04, (3.3, 5.5, 0), mat_plain('iron', '#1e1e20', metal=0.6))]
    for k, dx in enumerate((-0.15, 0.15)):
        T.append(cyl(f'Schooner {k}', 0.045, 0.16, (3.3 + dx, 5.45, 0.79), mat_glass('beer', '#e0a030', 0.05), r2=0.035))
    room.prop('Table', T)
    return room, 'day'


# ======================================================================= Sydney Fish Market
def build_fishmarket():
    """Inside the fish market in the morning: ice tables of snapper, prawns and rock lobster, price tags, the oyster
    bar sign, and the steel trusses of the hall."""
    sydney_light('day', samples=48)
    roomkit.world_color(hexrgb('#dfe9ee'), 0.7)
    FY = 7.6
    room = make_room('sl-sydney-fishmarket', seam_for(FY))
    floor = plane('Floor', (24, 16), (0, FY - 6, 0), mat_textured('market-floor', '#b8c0c2', '#a2abad', 3, 0.35, bump=0.04, coat=0.6))
    room.floor_catcher(floor)
    box('Back wall', (24, 0.3, 5), (0, FY + 0.15, 0), mat_tiles('market-tile', '#f2f4f2', '#e6ebea', '#c6cccb', size=0.3, rough=0.3))
    box('Ceiling', (24, 12, 0.2), (0, FY - 5, 5.0), mat_plain('market-ceiling', '#e8ecec', rough=0.8))
    for k in range(5):
        box(f'Truss {k}', (24, 0.2, 0.4), (0, FY - k * 2.0, 4.6), mat_plain('truss', '#3a6a8a', metal=0.5))
    for k in range(4):
        area_light(f'Hall light {k}', (-6 + k * 4, FY - 2, 4.4), (2.5, 0.6), 420, hexrgb('#f4fbff'))
    # the counters: crushed ice on steel, fish laid out in rows
    steel = mat_plain('counter-steel', '#c9cfd2', metal=0.85, rough=0.25)
    ice = mat_textured('ice', '#f4fbff', '#d8eaf2', 40, 0.15, bump=0.4, coat=0.6)
    rnd = random.Random(7)
    for c, (x0, w) in enumerate(((-4.6, 4.0), (0.6, 4.0))):
        box(f'Counter {c}', (w, 1.0, 0.9), (x0 + w / 2, FY - 1.0, 0), steel)
        box(f'Ice {c}', (w - 0.1, 0.95, 0.08), (x0 + w / 2, FY - 1.0, 0.9), ice)
        for j in range(int(w / 0.5)):
            x = x0 + 0.3 + j * 0.5
            kind = rnd.choice(['snapper', 'prawn', 'lobster', 'salmon', 'oyster'])
            if kind == 'snapper':
                for r in range(2):
                    sphere(f'Fish {c}{j}{r}', 0.2, (x, FY - 1.2 + r * 0.35, 1.0), mat_plain('snapper', '#e07a6a', rough=0.3, coat=0.5), scale=(1.4, 0.5, 0.3))
            elif kind == 'prawn':
                for r in range(6):
                    sphere(f'Prawn {c}{j}{r}', 0.06, (x - 0.15 + (r % 3) * 0.15, FY - 1.2 + (r // 3) * 0.3, 1.0), mat_plain('prawn', '#f08a5a', rough=0.35, coat=0.4), scale=(1.6, 0.7, 0.6))
            elif kind == 'lobster':
                sphere(f'Lobster {c}{j}', 0.18, (x, FY - 1.0, 1.02), mat_plain('lobster', '#c8402a', rough=0.35, coat=0.5), scale=(1.8, 0.6, 0.45))
            elif kind == 'salmon':
                box(f'Salmon {c}{j}', (0.4, 0.6, 0.06), (x, FY - 1.0, 0.98), mat_plain('salmon', '#f0905a', rough=0.4, coat=0.4))
            else:
                for r in range(8):
                    sphere(f'Oyster {c}{j}{r}', 0.05, (x - 0.15 + (r % 4) * 0.1, FY - 1.25 + (r // 4) * 0.25, 0.99), mat_plain('oyster', '#cfc7b8', rough=0.5), scale=(1.4, 1.0, 0.4))
            if j % 2 == 0:
                box(f'Tag {c}{j}', (0.18, 0.02, 0.12), (x, FY - 1.48, 1.02), mat_plain('tag', '#ffffff'))
    # the stall signs and the oyster bar's neon
    sign_board('Stall sign left', 'BLACKWATTLE OYSTERS', (-2.6, FY - 0.05, 2.55), 3.6, 0.6, '#1b4a6a', '#ffffff')
    sign_board('Stall sign right', 'NICK’S SEAFOOD', (2.6, FY - 0.05, 2.55), 3.6, 0.6, '#c8402a', '#ffffff', sub='FRESH EVERY MORNING SINCE 1974')
    sign_board('Price board right', 'KING PRAWNS  $42 A KILO', (2.6, FY - 0.06, 1.75), 3.0, 0.42, '#f4f0e6', '#1b2a3a')
    sign_board('Price board', 'SYDNEY ROCK OYSTERS  $28 A DOZEN', (-2.6, FY - 0.06, 1.75), 3.0, 0.42, '#f4f0e6', '#1b2a3a')
    S.cutout('nick-angelopoulos', 0.0, FY - 0.4, h=1.78)
    S.cutout('priya-raman', -3.0, FY - 0.3, h=1.64, pose='hips', behind=(FY - 1.5, 0.98))
    # ---- props: a stack of polystyrene fish boxes (left) and a trolley with ice (right)
    Bx = []
    for k in range(4):
        Bx.append(box(f'Fish box {k}', (0.8, 0.5, 0.32), (-3.6 + (k % 2) * 0.1, 6.3, k * 0.32), mat_plain('poly', '#f6f8f8', rough=0.8), bev=0.02))
    Bx.append(painted_text('Box label', 'FRAGILE · FRESH FISH', (-3.55, 6.04, 0.95), 0.05, '#1b4a6a', 'caps'))
    room.prop('Fish boxes', Bx)
    Tr = [box('Trolley tub', (0.9, 0.6, 0.5), (3.5, 6.3, 0.3), mat_plain('tub', '#2f6e9a', rough=0.5), bev=0.04),
          box('Trolley ice', (0.85, 0.55, 0.06), (3.5, 6.3, 0.78), ice)]
    for sx in (-0.38, 0.38):
        Tr.append(cyl(f'Trolley wheel {sx}', 0.1, 0.06, (3.5 + sx, 6.05, 0.1), mat_plain('wheel', '#111'), rot=(90, 0, 0)))
    room.prop('Trolley', Tr)
    return room, 'day'


# ======================================================================= Bondi Beach
def build_bondi():
    """Bondi in the middle of the day: the red and yellow flags, the lifeguard tower, the surf and the bathers, and
    North Bondi's headland at the end of the beach."""
    sydney_light('day', samples=48)
    FY = 9.0
    room = make_room('sl-sydney-bondi', seam_for(FY))
    floor = plane('Floor', (60, 40), (0, 14, 0), mat_textured('bondi-sand', '#ecd3a0', '#dcbf88', 8, 0.95, bump=0.35))
    room.floor_catcher(floor)
    plane('Wet sand', (60, 4), (0, FY + 6, 0.002), mat_textured('wet-sand', '#c9a876', '#b8966a', 8, 0.25, bump=0.1, coat=0.6))
    ocean('Sea', y0=FY + 8, colour='#1a7fbf')
    surf('Breakers', FY + 9, n=4)
    # the headland at the north end, its houses and a gum tree on the left edge
    sphere('Headland', 1.0, (-42, FY + 70, -2), mat_textured('headland', '#8a9a62', '#6f7f4c', 4, 0.9, bump=0.3), scale=(30, 26, 9))
    sphere('Headland cliff', 1.0, (-30, FY + 60, -3), mat_textured('cliff', '#c9a26a', '#a8824e', 4, 0.9, bump=0.3), scale=(10, 18, 7))
    rnd = random.Random(11)
    for k in range(14):
        c = rnd.choice(['#f4f0e6', '#e8d8c0', '#d8e4ea', '#f2e2c8'])
        box(f'Headland house {k}', (rnd.uniform(2, 4), 3, rnd.uniform(2, 4)), (-58 + k * 2.2, FY + 74 + rnd.uniform(-4, 4), 4.5 + rnd.uniform(0, 1.5)), mat_plain(f'hh{c}', c))
    # the lifeguard tower: stilts, a yellow and red cabin, binoculars
    for sx in (-0.8, 0.8):
        for sy in (-0.6, 0.6):
            rod(f'Tower leg {sx}{sy}', (4.6 + sx, FY + 1.6 + sy, 0), (4.6 + sx * .8, FY + 1.6 + sy * .8, 2.4), 0.07, mat_plain('tower-leg', '#f4f4f0'))
    box('Tower cabin', (2.0, 1.6, 1.6), (4.6, FY + 1.6, 2.4), mat_plain('tower-yellow', '#f2c230', rough=0.5))
    box('Tower band', (2.05, 1.65, 0.45), (4.6, FY + 1.6, 3.0), mat_plain('tower-red', '#d8261e', rough=0.5))
    box('Tower window', (1.6, 0.04, 0.5), (4.6, FY + 0.78, 2.95), mat_glass('tower-glass', '#4a6070', 0.05))
    box('Tower roof', (2.4, 2.0, 0.12), (4.6, FY + 1.6, 4.0), mat_plain('tower-roof', '#f4f4f0'))
    painted_text('Tower words', 'LIFEGUARD', (4.6, FY + 0.76, 3.1), 0.2, '#ffffff', 'caps')
    # the flags: swim between them
    for k, x in enumerate((-6.5, 1.0)):
        rod(f'Flag pole {k}', (x, FY + 3.5, 0), (x, FY + 3.5, 2.8), 0.03, mat_plain('pole', '#e6e6e0'))

        def rf(im, d):
            d.rectangle((0, 0, 300, 100), fill='#d8261e'); d.rectangle((0, 100, 300, 200), fill='#f2c230')
        panel(f'Flag {k}', (0.9, 0.6), (x + 0.45, FY + 3.5, 2.15), tex('bondi-flag', 300, 200, rf), glow=0.0, rough=0.9)
    # umbrellas, towels and swimmers further down the beach
    for k in range(7):
        x = -12 + k * 3.6 + rnd.uniform(-.6, .6)
        y = FY + rnd.uniform(1, 5)
        col = rnd.choice(['#e85a2a', '#2f8fd8', '#f2c230', '#ffffff', '#3aa66a'])
        rod(f'Umbrella pole {k}', (x, y, 0), (x + .2, y, 2.0), 0.02, mat_plain('upole', '#eee'))
        cyl(f'Umbrella {k}', 1.0, 0.35, (x + .2, y, 1.75), mat_tiles(f'umb{k}', col, '#ffffff', '#ffffff', size=0.5, rough=0.7), r2=0.05)
        plane(f'Towel {k}', (0.8, 1.7), (x + 0.8, y - .4, 0.01), mat_plain(f'towel{k}', rnd.choice(['#2a6ad8', '#e83a5a', '#f4b030', '#2aaa8a'])))
    S.cutout('kirra-walsh', -1.2, FY + 0.2, h=1.7)
    S.cutout('tash-moore', 2.6, FY - 0.2, h=1.66, flip=True, pose='hips')
    S.cutout('crayator', -5.0, FY + 2.6, h=1.78)
    S.cutout('benji-tran', 7.8, FY + 3.4, h=1.74, flip=True)
    # ---- props: a surfboard rack (left) and the cooler and towel (right)
    Rk = [box('Rack frame', (1.6, 0.3, 0.08), (-3.6, 7.0, 1.2), mat_plain('rack', '#d8d4cc', metal=0.4))]
    for sx in (-0.75, 0.75):
        Rk.append(rod(f'Rack post {sx}', (-3.6 + sx, 7.0, 0), (-3.6 + sx, 7.0, 1.3), 0.03, mat_plain('rack', '#d8d4cc', metal=0.4)))
    for k, c in enumerate(('#f2c230', '#2f8fd8', '#f4f4f0', '#e85a2a')):
        Rk.append(surfboard(f'Board {k}', -4.2 + k * 0.4, 7.1, 1.05, c, rot=(0, 8 - k * 4, 0)))
    room.prop('Surfboard rack', Rk)
    Co = [box('Esky', (0.7, 0.45, 0.45), (3.6, 6.9, 0), mat_plain('esky', '#2f8fd8', rough=0.4), bev=0.04),
          box('Esky lid', (0.72, 0.47, 0.08), (3.6, 6.9, 0.45), mat_plain('esky-lid', '#f4f4f0', rough=0.4), bev=0.03),
          plane('Beach towel', (1.0, 1.8), (2.6, 6.9, 0.01), mat_tiles('towel-stripe', '#e83a5a', '#f4f4f0', '#f4f4f0', size=0.2, rough=0.9))]
    room.prop('Esky', Co)
    return room, 'day'


# ======================================================================= Bondi Icebergs pool
def build_icebergs():
    """The pool deck at Bondi Icebergs: the lane ropes of the ocean pool below the rail, waves breaking over the far
    wall, the white clubhouse above and the beach curving away."""
    sydney_light('day', samples=48)
    FY = 7.4
    room = make_room('sl-sydney-icebergs', seam_for(FY))
    floor = plane('Floor', (40, FY + 4), (0, (FY - 4) / 2 + 0.2, 0), mat_tiles('pool-deck', '#e8e4dc', '#dcd6cc', '#bdb6aa', size=0.5, coat=0.0, rough=0.5, bump=0.05))
    room.floor_catcher(floor)
    # the rail along the deck edge and the pool below it
    white = mat_plain('rail-white', '#f4f4f0', rough=0.4)
    rod('Pool rail', (-14, FY, 1.05), (14, FY, 1.05), 0.04, white)
    for k in range(29):
        rod(f'Rail post {k}', (-14 + k, FY, 0), (-14 + k, FY, 1.05), 0.025, white)
    box('Pool edge', (40, 0.4, 1.2), (0, FY + 0.2, -1.2), mat_plain('pool-edge', '#f2f0ea'))
    plane('Pool', (40, 12), (0, FY + 6.4, -1.2), mat_water('icebergs-pool', deep='#2fa8c8', rough=0.03, wave_scale=5.0, bump=0.15))
    for k in range(6):
        y = FY + 1.6 + k * 1.8
        for j in range(40):
            sphere(f'Lane float {k}{j}', 0.08, (-20 + j, y, -1.15), mat_plain('float-blue' if j % 3 else 'float-red', '#2a6ad8' if j % 3 else '#e8402a', rough=0.4))
    box('Ocean wall', (40, 0.8, 1.6), (0, FY + 13, -1.6), mat_textured('ocean-wall', '#d8d4cc', '#bdb8b0', 6, 0.7))
    ocean('Pacific', y0=FY + 13.5, colour='#1a6fb0')
    surf('Spray', FY + 13.6, n=2)
    # the clubhouse on the right, white with its name on the parapet
    box('Clubhouse', (9, 6, 7), (9.5, FY + 6, -1.2), mat_plain('club-white', '#f4f2ec', rough=0.6))
    for k in range(5):
        box(f'Club window {k}', (1.2, 0.05, 1.4), (6.1 + k * 1.7, FY + 2.97, 1.4), mat_glass('club-glass', '#5a7a8a', 0.05))
    painted_text('Club name', 'BONDI ICEBERGS', (8.0, FY + 2.94, 3.6), 0.42, '#1e4a7a', 'caps')
    # the beach and the headland far off to the left
    plane('Far beach', (60, 30), (-40, FY + 40, 0.0), mat_textured('far-sand', '#ecd3a0', '#dcbf88', 8, 0.95))
    sphere('North headland', 1.0, (-70, FY + 110, -2), mat_textured('nh', '#8a9a62', '#6f7f4c', 4, 0.9, bump=0.3), scale=(40, 30, 10))
    S.cutout('ellie-park', -1.4, FY - 0.3, h=1.68)
    S.cutout('dazza-kelly', 2.2, FY - 0.4, h=1.82, flip=True, pose='hips')
    # ---- props: a sun lounge (left) and a striped umbrella with a side table (right)
    Ln = [box('Lounge bed', (0.7, 1.9, 0.08), (-3.8, 6.2, 0.35), mat_plain('lounge', '#f4f4f0', rough=0.5)),
          box('Lounge back', (0.7, 0.7, 0.08), (-3.8, 7.2, 0.5), mat_plain('lounge', '#f4f4f0', rough=0.5), rot=(40, 0, 0)),
          box('Lounge cushion', (0.62, 1.8, 0.06), (-3.8, 6.2, 0.43), mat_plain('cushion-navy', '#1e3a6a', rough=0.8))]
    for sx in (-0.3, 0.3):
        for sy in (5.4, 7.0):
            Ln.append(rod(f'Lounge leg {sx}{sy}', (-3.8 + sx, sy, 0), (-3.8 + sx, sy, 0.35), 0.02, mat_plain('steel', '#c8ccd0', metal=0.7)))
    room.prop('Sun lounge', Ln)
    Um = [rod('Umbrella pole', (3.6, 6.6, 0), (3.6, 6.6, 2.3), 0.03, mat_plain('upole', '#eee')),
          cyl('Umbrella canopy', 1.2, 0.4, (3.6, 6.6, 2.0), mat_tiles('canopy', '#1e3a6a', '#f4f4f0', '#f4f4f0', size=0.45, rough=0.7), r2=0.06),
          cyl('Side table', 0.3, 0.05, (3.0, 6.3, 0.6), mat_plain('table-white', '#f4f4f0')),
          cyl('Side table post', 0.03, 0.6, (3.0, 6.3, 0), mat_plain('steel', '#c8ccd0', metal=0.7)),
          cyl('Glass', 0.04, 0.14, (3.0, 6.3, 0.65), mat_glass('spritz', '#f08a3a', 0.05))]
    room.prop('Umbrella', Um)
    return room, 'day'


# ======================================================================= Surry Hills studio
def build_studio():
    """Your studio upstairs in a Surry Hills warehouse: whitewashed brick, tall arched windows onto the terrace roofs
    and the city, the set with three cameras, a green screen and the couch."""
    sydney_light('day', samples=48)
    FY = 8.2
    room = make_room('sl-sydney-studio', seam_for(FY))
    floor = plane('Floor', (24, 16), (0, FY - 6, 0), mat_planks('studio-floor', '#a87c52', '#7a5434', '#3a2614', plank=(2.0, 0.14)))
    room.floor_catcher(floor)
    brick = streetkit.mat_brick('studio-brick', '#e6ded2', '#d6cdbf', '#b9ae9e')
    WX, WW, WZ0, WZ1 = 2.7, 2.0, 0.9, 3.5
    for k, (x0, x1) in enumerate(((-12, -WX - WW / 2), (-WX + WW / 2, WX - WW / 2), (WX + WW / 2, 12))):
        box(f'Back wall {k}', (x1 - x0, 0.3, 5.0), ((x0 + x1) / 2, FY + 0.15, 0), brick)
    for sx in (-1, 1):
        box(f'Under window {sx}', (WW, 0.3, WZ0), (sx * WX, FY + 0.15, 0), brick)
        box(f'Over window {sx}', (WW, 0.3, 5.0 - WZ1), (sx * WX, FY + 0.15, WZ1), brick)
    box('Ceiling', (24, 12, 0.2), (0, FY - 5, 5.0), mat_plain('ceiling', '#f0ece4', rough=0.9))
    for k in range(5):
        box(f'Beam {k}', (24, 0.25, 0.35), (0, FY - k * 2.2, 4.65), mat_wood('beam', '#8a5a34', '#5a3618'))
    # two tall steel windows onto Surry Hills: terrace roofs, the city towers, a blue sky
    frame = mat_plain('frame', '#2a2c30', metal=0.5)
    for k, x in enumerate((-WX, WX)):
        for j in range(4):
            box(f'Window {k} bar {j}', (0.04, 0.08, WZ1 - WZ0), (x - WW / 2 + j * WW / 3, FY + 0.05, WZ0), frame)
        for j in range(4):
            box(f'Window {k} rail {j}', (WW, 0.08, 0.04), (x, FY + 0.05, WZ0 + j * (WZ1 - WZ0) / 3), frame)
        area_light(f'Window {k} sun', (x, FY - 0.8, 2.6), (1.8, 2.2), 900, hexrgb('#fff6e6'), rot=(70, 0, 0))
    rnd = random.Random(5)
    for k in range(22):
        box(f'Terrace roof {k}', (2.6, 6, 3 + rnd.uniform(0, 1)), (-20 + k * 2, 40, 0), mat_plain(f'terr{k % 3}', ['#9a4a32', '#b0603e', '#8a3a2a'][k % 3]))
    city_skyline('Skyline', -12, 14, 90, hmax=30)
    # the set: a rug, softboxes, a neon of the channel and the sub goal on a screen
    plane('Rug', (4.0, 2.6), (2.4, FY - 1.8, 0.006), mat_textured('rug', '#d8b48a', '#b8946a', 20, 0.95, bump=0.2))
    for k, x in enumerate((-1.4, 4.0)):
        rod(f'Softbox {k} stand', (x, FY - 0.8, 0), (x, FY - 0.8, 1.9), 0.015, mat_plain('stand', '#222', metal=0.7))
        box(f'Softbox {k}', (0.7, 0.3, 0.7), (x, FY - 0.85, 1.9), mat_plain('softbox', '#1a1a1a'), rot=(0, 0, 25 if k else -25))
        box(f'Softbox {k} face', (0.62, 0.02, 0.62), (x, FY - 1.0, 1.94), lit(f'sb{k}', '#fff8ee', 6), rot=(0, 0, 25 if k else -25))
    gs = mat_plain('green', '#2fb34a', rough=0.95)
    box('Green screen', (1.8, 0.05, 2.8), (-4.8, FY - 0.3, 0), gs)

    def goal(im, d):
        d.rectangle((0, 0, 1200, 400), fill='#0d1a24')
        d.text((70, 50), 'SUB GOAL', font=S.font(80), fill='#9ad8ff')
        d.rectangle((70, 190, 1130, 270), outline='#9ad8ff', width=6)
        d.rectangle((76, 196, 820, 264), fill='#2fb3e8')
        d.text((70, 300), '7,412 / 10,000  ·  SYDNEY 3 AM SHIFT', font=S.font(44), fill='#e8f6ff')
    box('Goal screen case', (2.5, 0.08, 0.88), (0, FY - 0.05, 2.45), mat_plain('screen-case', '#111'), bev=0.02)
    panel('Goal screen', (2.4, 0.8), (0, FY - 0.1, 2.49), tex('syd-studio-goal', 1200, 400, goal), glow=2.6)
    plant('Studio plant', 4.3, FY - 0.6, 1.4, pot='#d8d2c6')
    S.cutout('bec-hollis', -2.0, FY - 0.6, h=1.66)
    S.cutout('muselk', 1.4, FY - 1.6, h=1.78, flip=True, pose='hips')
    # ---- props: the couch (right) and the cameras on sticks (left)
    cm = mat_textured('couch', '#4a6a5a', '#3a5a4a', 30, 0.9, bump=0.2)
    couch = [box('Couch base', (2.4, 0.9, 0.42), (2.6, 6.5, 0.0), cm, bev=0.06),
             box('Couch back', (2.4, 0.25, 0.5), (2.6, 6.85, 0.42), cm, bev=0.08),
             box('Couch arm L', (0.25, 0.9, 0.3), (1.45, 6.5, 0.42), cm, bev=0.08),
             box('Couch arm R', (0.25, 0.9, 0.3), (3.75, 6.5, 0.42), cm, bev=0.08),
             box('Cushion', (0.5, 0.15, 0.4), (2.0, 6.65, 0.45), mat_plain('cushion', GOLD, rough=0.8), rot=(-15, 0, 10), bev=0.06)]
    room.prop('Couch', couch)
    cam = []
    for k, (x, y) in enumerate(((-3.2, 6.0), (-1.4, 6.4))):
        for j in range(3):
            a = j / 3 * math.tau + 0.4
            cam.append(rod(f'Tripod {k} leg {j}', (x, y, 1.25), (x + 0.4 * math.cos(a), y + 0.4 * math.sin(a), 0), 0.015, mat_plain('tripod', '#1d1d20', metal=0.5)))
        cam.append(box(f'Camera {k}', (0.22, 0.38, 0.2), (x, y, 1.25), mat_plain('cam', '#151517', rough=0.35), rot=(0, 0, 30 if k else 15), bev=0.015))
        cam.append(cyl(f'Lens {k}', 0.06, 0.16, (x + 0.06, y + 0.15, 1.35), mat_plain('lens', '#0a0a0c', rough=0.2), rot=(-90, 0, 30 if k else 15)))
        cam.append(sphere(f'Tally {k}', 0.015, (x, y - 0.16, 1.47), lit(f'tally{k}', '#ff2a2a', 25)))
    room.prop('Cameras', cam)
    return room, 'day'


# ======================================================================= ICC Sydney, the gaming expo
def build_icc():
    """The expo hall at ICC Sydney: the big stage screen of the esports final, rows of demo pods, a truss of lights
    and the harbour through the glass wall."""
    sydney_light('day', samples=48)
    roomkit.world_color(hexrgb('#4a5272'), 0.9)
    FY = 9.0
    room = make_room('sl-sydney-icc', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_textured('expo-carpet', '#2a3242', '#222a38', 30, 0.95, bump=0.2))
    room.floor_catcher(floor)
    box('Back wall', (40, 0.3, 7), (0, FY + 0.15, 0), mat_plain('expo-wall', '#1a1e2a', rough=0.8))
    box('Ceiling', (40, 14, 0.2), (0, FY - 6, 7.0), mat_plain('expo-ceiling', '#14161e', rough=0.9))

    def stage(im, d):
        d.rectangle((0, 0, 1920, 1080), fill='#081428')
        for y in range(0, 1080, 6):
            d.line((0, y, 1920, y), fill=(8, 20 + y // 30, 40 + y // 20))
        d.text((120, 120), 'SYDNEY GAMES FESTIVAL', font=S.font(110), fill='#5fd0ff')
        d.text((120, 290), 'GRAND FINAL  ·  HARBOUR CITY vs. BONDI BLUES', font=S.font(64), fill='#ffffff')
        d.rectangle((120, 470, 1800, 900), outline='#5fd0ff', width=8)
        d.text((180, 520), 'MAP 3', font=S.font(90), fill='#f2c230')
        d.text((180, 680), '12  :  11', font=S.font(160), fill='#ffffff')
    panel('Stage screen', (4.8, 2.7), (0, FY - 0.1, 0.95), tex('icc-stage', 1920, 1080, stage), glow=2.6)
    box('Stage', (7, 2, 0.5), (0, FY - 1.0, 0), mat_plain('stage', '#101420', rough=0.5))
    led_strip('Stage edge', -3.5, 3.5, FY - 2.0, 0.5, '#5fd0ff', 20, 120)
    area_light('Hall fill', (0, FY - 4, 3.8), (10, 4), 900, hexrgb('#e8f0ff'))
    for k in range(9):
        x = -12 + k * 3
        rod(f'Truss {k}', (x, FY - 0.6, 3.75), (x + 3, FY - 0.6, 3.75), 0.08, mat_plain('truss', '#c8ccd0', metal=0.7))
        spot_light(f'Truss spot {k}', (x, FY - 2.5, 4.5), 400, hexrgb(['#5fd0ff', '#ff5fa8', '#f2c230'][k % 3]), size_deg=30, rot=(25, 0, 0))
    # the glass wall onto Darling Harbour at the right end
    area_light('Glass light', (8, FY - 3, 3.4), (5, 5), 1200, hexrgb('#f4fbff'), rot=(80, 0, 60))
    # the demo pods along each side
    for side in (-1, 1):
        for k in range(3):
            x = side * (3.9 + k * 1.5)
            box(f'Pod {side}{k}', (1.2, 0.8, 0.9), (x, FY - 0.6, 0), mat_plain('pod', '#f4f4f0', rough=0.4))
            panel(f'Pod screen {side}{k}', (1.0, 0.6), (x, FY - 1.02, 1.0), S.stream_ui(f'icc-pod-{side}{k}', viewers=f'{(k + 2) * 7}.{k}K', accent='#5fd0ff'), glow=2.2)
    sign_board('Expo banner left', 'ICC SYDNEY', (-4.3, FY - 0.08, 2.5), 2.2, 0.6, '#5fd0ff', '#081428')
    sign_board('Expo banner right', 'GRAND FINAL', (4.3, FY - 0.08, 2.5), 2.2, 0.6, '#f2c230', '#081428')
    S.cutout('sam-okafor', -2.0, FY - 2.6, h=1.8)
    S.cutout('loserfruit', 2.2, FY - 2.8, h=1.68, flip=True)
    S.cutout('lachlan', 3.6, FY - 1.9, h=1.8, flip=True, pose='hips')
    # ---- props: crowd barrier (left) and a gaming chair at a pod (right)
    Bar = []
    for k in range(3):
        Bar.append(box(f'Barrier {k}', (1.2, 0.06, 0.9), (-4.4 + k * 1.25, 6.2, 0.2), mat_plain('barrier', '#c8ccd0', metal=0.6)))
        for sx in (-0.5, 0.5):
            Bar.append(rod(f'Barrier foot {k}{sx}', (-4.4 + k * 1.25 + sx, 6.0, 0), (-4.4 + k * 1.25 + sx, 6.4, 0), 0.03, mat_plain('barrier', '#c8ccd0', metal=0.6)))
    room.prop('Barrier', Bar)
    ch = mat_plain('chair', '#18171e', rough=0.45, coat=0.3)
    Ch = [box('Chair seat', (0.6, 0.6, 0.12), (3.8, 6.4, 0.48), ch, bev=0.05),
          box('Chair back', (0.6, 0.12, 0.9), (3.8, 6.7, 0.55), ch, rot=(-8, 0, 0), bev=0.06),
          box('Chair stripe', (0.08, 0.13, 0.85), (3.8, 6.68, 0.58), mat_plain('chair-acc', '#5fd0ff'), rot=(-8, 0, 0)),
          cyl('Chair post', 0.04, 0.42, (3.8, 6.4, 0.06), mat_plain('post', '#333', metal=0.7))]
    room.prop('Gaming chair', Ch)
    return room, 'day'


# ======================================================================= the SCG
def build_scg():
    """The Sydney Cricket Ground in the afternoon: the outfield, the pitch square, and the old green-roofed Members
    and Ladies stands with their white iron lace and the scoreboard."""
    sydney_light('golden', samples=48)
    FY = 10.0
    G = FY + 8                                   # the boundary fence; the outfield runs out to it
    room = make_room('sl-sydney-scg', seam_for(FY))
    floor = plane('Floor', (80, 60), (0, 24, 0), mat_tiles('outfield', '#4f9a3c', '#5aa846', '#5aa846', size=2.4, rough=0.95, coat=0.0, bump=0.02, vertical=True, mortar=0.0))
    room.floor_catcher(floor)
    plane('Pitch', (3, 22), (5, FY + 2, 0.004), mat_textured('pitch', '#c9b88a', '#b8a676', 10, 0.8))
    for k in range(2):
        for j in range(3):
            rod(f'Stump {k}{j}', (4.85 + j * 0.12, FY - 8 + k * 20, 0), (4.85 + j * 0.12, FY - 8 + k * 20, 0.72), 0.02, mat_plain('stump', '#f2e6c8'))
    # the stands: white seating rising behind a picket fence, green roofs, iron lace
    box('Picket fence', (60, 0.1, 0.9), (0, G, 0), mat_tiles('picket', '#f4f4f0', '#f4f4f0', '#3a6a3a', size=0.12, rough=0.6, vertical=True))
    for k in range(10):
        box(f'Terrace {k}', (60, 1.0, 0.45), (0, G + 1 + k * 0.9, k * 0.45), mat_plain('terrace', '#e8e2d6' if k % 2 else '#dcd4c6', rough=0.7))
    rnd = random.Random(8)
    for k in range(320):
        x = rnd.uniform(-22, 22)
        r = rnd.randint(0, 9)
        sphere(f'Fan {k}', 0.16, (x, G + 1.3 + r * 0.9, r * 0.45 + 0.75), mat_plain(f'fan{k % 5}', ['#1f4a8a', '#f2f2ee', '#d84a3a', '#2a2a2a', '#f2c230'][k % 5], rough=0.7), scale=(1, 1, 1.6), segs=10)
    for k, (x, w) in enumerate(((-10, 14), (8, 16))):
        box(f'Stand roof {k}', (w, 10, 0.3), (x, G + 6, 7.2), mat_plain('stand-roof', '#2f6e4a', rough=0.5), rot=(-8, 0, 0))
        for j in range(int(w / 2) + 1):
            rod(f'Stand column {k}{j}', (x - w / 2 + j * 2, G + 1.6, 0.45), (x - w / 2 + j * 2, G + 1.6, 7.0), 0.07, mat_plain('column', '#f4f4f0'))
        box(f'Iron lace {k}', (w, 0.05, 0.6), (x, G + 1.55, 6.4), mat_tiles('lace', '#f4f4f0', '#2f6e4a', '#2f6e4a', size=0.18, rough=0.6))
        box(f'Turret {k}', (2, 2, 3), (x, G + 6, 7.5), mat_plain('turret', '#f2ead8'))
        cyl(f'Turret roof {k}', 1.5, 1.6, (x, G + 6, 10.5), mat_plain('stand-roof', '#2f6e4a'), r2=0.05, verts=4)

    def board(im, d):
        d.rectangle((0, 0, 900, 400), fill='#16301e')
        d.text((40, 30), 'AUSTRALIA  4 / 287', font=S.font(70), fill='#ffffff')
        d.text((40, 140), 'OVERS 71.2   RUN RATE 4.02', font=S.font(44), fill='#f2c230')
        d.text((40, 240), 'SYDNEY CRICKET GROUND', font=S.font(52), fill='#9ad0a0')
    panel('Scoreboard', (6, 2.6), (9, G + 9, 5.0), tex('scg-board', 900, 400, board), glow=1.5)
    S.cutout('coby-fraser', 0.8, FY - 1.2, h=1.86)
    S.cutout('crayator', -2.2, FY - 1.0, h=1.78, flip=True)
    # ---- props: a kit bag with a bat (left) and a practice net (right)
    Kb = [box('Kit bag', (1.0, 0.4, 0.35), (-3.6, 7.0, 0), mat_plain('kit', '#1f4a8a', rough=0.7), bev=0.06),
          box('Bat blade', (0.11, 0.05, 0.6), (-3.2, 7.0, 0.35), mat_wood('bat', '#e6cf9a', '#c8a86a'), rot=(0, 25, 0)),
          rod('Bat handle', (-3.0, 7.0, 0.85), (-2.9, 7.0, 1.1), 0.02, mat_plain('grip', '#2a2a2a')),
          sphere('Ball', 0.036, (-3.9, 6.75, 0.036), mat_plain('ball', '#b8241e', rough=0.3, coat=0.6))]
    room.prop('Kit bag', Kb)
    nm = mat_plain('net-cord', '#2a2a2a', rough=0.8)
    Nt = [rod(f'Net post {k}', (2.8 + k * 1.2, 7.2, 0), (2.8 + k * 1.2, 7.2, 2.6), 0.03, mat_plain('net-post', '#d8d8d4', metal=0.5)) for k in range(3)]
    for k in range(13):
        Nt.append(rod(f'Net row {k}', (2.8, 7.2, 0.1 + k * 0.2), (5.2, 7.2, 0.1 + k * 0.2), 0.006, nm, verts=4))
    for k in range(25):
        Nt.append(rod(f'Net col {k}', (2.8 + k * 0.1, 7.2, 0.05), (2.8 + k * 0.1, 7.2, 2.55), 0.006, nm, verts=4))
    room.prop('Practice net', Nt)
    return room, 'golden'


# ======================================================================= Manly
def build_manly():
    """The south end of Manly beach in the morning: the Norfolk pines along the promenade, the surf school's van and
    its boards, and the long beach curving to Queenscliff."""
    sydney_light('day', samples=48)
    FY = 9.0
    room = make_room('sl-sydney-manly', seam_for(FY))
    floor = plane('Floor', (60, 40), (0, 14, 0), mat_tiles('promenade', '#d8cfc0', '#cdc3b2', '#b0a594', size=0.6, coat=0.0, rough=0.7, bump=0.1))
    room.floor_catcher(floor)
    box('Sea wall', (60, 0.4, 0.6), (0, FY + 0.6, 0), mat_textured('seawall', '#d6c2a0', '#c2ab86', 6, 0.8))
    plane('Beach', (60, 10), (0, FY + 5.8, -0.6), mat_textured('manly-sand', '#efd8a8', '#e0c690', 8, 0.95, bump=0.3))
    ocean('Sea', y0=FY + 10.5, colour='#1a7fbf')
    surf('Breakers', FY + 11, n=4)
    for k, x in enumerate((-9, -3.5, 2.5, 8.5)):
        norfolk_pine(f'Pine {k}', x * 0.75, FY + 3.2, h=9 + k % 2 * 1.2, seed=k)
    box('Queenscliff', (40, 30, 10), (40, FY + 70, 0), mat_textured('qc', '#9aa87a', '#7a8a5a', 4, 0.9))
    # the surf school van and its sign
    box('Van body', (4.4, 2.0, 1.9), (-4.9, FY - 1.4, 0.35), mat_plain('van', '#f4f2ea', rough=0.4, coat=0.5), bev=0.2)
    box('Van stripe', (4.45, 2.05, 0.35), (-4.9, FY - 1.4, 1.0), mat_plain('van-stripe', '#2fa8c8', rough=0.4))
    box('Van window', (1.2, 0.04, 0.6), (-3.5, FY - 2.42, 1.5), mat_glass('van-glass', '#3a4a52', 0.05))
    painted_text('Van words', 'MANLY SURF SCHOOL', (-4.6, FY - 2.43, 1.05), 0.18, '#ffffff', 'caps')
    for sx in (-1.5, 1.5):
        cyl(f'Van wheel {sx}', 0.38, 0.25, (-4.9 + sx, FY - 2.4, 0.38), mat_plain('tyre', '#121216'), rot=(90, 0, 0))
    for k, c in enumerate(('#f2c230', '#e85a2a', '#2fa8c8', '#f4f4f0', '#3aa66a')):
        surfboard(f'Van board {k}', -6.4 + k * 0.55, FY - 0.3, 1.15, c, length=2.4, rot=(0, 4 - k * 2, 0))
    bench('Prom bench', 3.9, FY - 0.3)
    S.cutout('dazza-kelly', -1.6, FY - 0.9, h=1.82)
    S.cutout('tash-moore', 1.6, FY - 0.6, h=1.66, flip=True, pose='hips')
    # ---- props: a stack of soft-top boards (left) and a sandwich board with lesson times (right)
    St = [surfboard(f'Soft top {k}', -3.6, 7.0, 0.1 + k * 0.13, ['#2fa8c8', '#f2c230', '#e85a2a', '#2fa8c8'][k], length=2.4, rot=(90, 0, 90)) for k in range(4)]
    room.prop('Soft tops', St)

    def times(im, d):
        d.rectangle((0, 0, 500, 700), fill='#f4f2ea')
        d.text((40, 40), 'LESSONS', font=S.font(72), fill='#1b4a6a')
        for k, t in enumerate(('7:00 AM', '9:00 AM', '11:00 AM', '2:00 PM')):
            d.text((40, 170 + k * 110), t, font=S.font(60, bold=False), fill='#1b2a3a')
        d.text((40, 620), 'BOARD & WETSUIT INCLUDED', font=S.font(26), fill='#2fa8c8')
    Sb = [box('Board A L', (0.7, 0.04, 1.0), (3.6, 6.9, 0.05), mat_plain('aframe', '#3a3c40'), rot=(12, 0, 0)),
          panel('Lesson times', (0.62, 0.86), (3.6, 6.86, 0.12), tex('manly-times', 500, 700, times), glow=0.0, rough=0.8)]
    room.prop('Sandwich board', Sb)
    return room, 'day'


# ======================================================================= Luna Park
def build_luna():
    """Inside Luna Park's gates in the late afternoon: the grinning face and its two striped towers behind, the
    Ferris wheel over the top, and the midway with a fairy-floss stand."""
    sydney_light('golden', samples=48)
    FY = 8.0
    room = make_room('sl-sydney-luna', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_tiles('luna-path', '#d9c6a6', '#cdb894', '#b09a76', size=0.5, coat=0.0, rough=0.7))
    room.floor_catcher(floor)
    # the face: a big round panel with the painted grin, its towers either side
    def face(im, d):
        d.rectangle((0, 0, 1000, 1000), fill='#f6d36a')
        d.ellipse((40, 60, 960, 980), fill='#f4b8a0')
        d.chord((80, -40, 920, 480), 200, 340, fill='#2b2b2b')
        for ex in (330, 670):
            d.ellipse((ex - 90, 300, ex + 90, 440), fill='white')
            d.ellipse((ex - 45, 330, ex + 45, 420), fill='#2f7fd8')
            d.ellipse((ex - 20, 355, ex + 20, 395), fill='#111')
        d.chord((180, 420, 820, 940), 10, 170, fill='#c8102e')
        d.rectangle((300, 660, 700, 710), fill='white')
    panel('Face', (4.4, 4.4), (0, FY + 4.0, 0.3), tex('luna-face', 1000, 1000, face), glow=0.25, rough=0.5)
    box('Mouth arch', (1.4, 0.3, 1.8), (0, FY + 3.9, 0), mat_plain('mouth-dark', '#2a1a1a'))
    for sx in (-1, 1):
        for k in range(4):
            box(f'Tower {sx} {k}', (1.2, 1.2, 1.1), (sx * 3.4, FY + 4.2, k * 1.1), mat_plain(f'stripe{k % 2}', '#c8102e' if k % 2 else '#f6f2ea', rough=0.5))
        cyl(f'Tower {sx} cap', 0.85, 1.2, (sx * 3.4, FY + 4.2, 4.4), mat_plain('tower-cap', '#f2c230', metal=0.3), r2=0.05)
    # the wheel behind and to the right
    wx, wy, wr = 7.0, FY + 18, 7.0
    rim = mat_plain('wheel-white', '#f4f4f0', metal=0.3)
    for i in range(40):
        a0, a1 = i / 40 * math.tau, (i + 1) / 40 * math.tau
        rod(f'Rim {i}', (wx + wr * math.cos(a0), wy, 8 + wr * math.sin(a0)), (wx + wr * math.cos(a1), wy, 8 + wr * math.sin(a1)), 0.12, rim, verts=6)
    for i in range(16):
        a = i / 16 * math.tau
        rod(f'Spoke {i}', (wx, wy, 8), (wx + wr * math.cos(a), wy, 8 + wr * math.sin(a)), 0.05, rim, verts=4)
        box(f'Gondola {i}', (0.9, 0.8, 0.8), (wx + wr * math.cos(a), wy - 0.4, 8 + wr * math.sin(a) - 0.9), mat_plain(f'gond{i % 4}', ['#c8102e', '#f2c230', '#2f7fd8', '#3aa66a'][i % 4], rough=0.5))
    for sx in (-1, 1):
        rod(f'Wheel leg {sx}', (wx + sx * 3.5, wy, 0), (wx, wy, 8), 0.25, mat_plain('wheel-leg', '#c8ccd0', metal=0.6))
    # string lights from the towers and the Coney Island hall to the left
    for k in range(18):
        sphere(f'Bulb {k}', 0.05, (-3.2 + k * 0.38, FY + 3.6, 4.0 - 0.5 * math.sin(math.pi * k / 17)), lit('luna-bulb', '#ffe6a0', 10))
    box('Coney Island hall', (6, 5, 5), (-7, FY + 7, 0), mat_plain('coney', '#f4e6c8', rough=0.6))
    painted_text('Coney sign', 'CONEY ISLAND', (-6.0, FY + 4.45, 3.6), 0.42, '#c8102e', 'deco')
    S.cutout('crayator', -1.6, FY - 0.4, h=1.78)
    S.cutout('loserfruit', 1.6, FY - 0.6, h=1.68, flip=True, pose='hips')
    # ---- props: the fairy-floss stand (left) and a ticket booth (right)
    Ff = [box('Floss cart', (1.4, 0.8, 1.0), (-3.6, 6.9, 0), mat_plain('cart', '#f4b8d0', rough=0.5), bev=0.04),
          box('Floss awning', (1.6, 1.0, 0.05), (-3.6, 6.9, 2.0), mat_tiles('awning', '#f4b8d0', '#ffffff', '#ffffff', size=0.2, rough=0.7, vertical=True), rot=(-10, 0, 0))]
    for sx in (-0.65, 0.65):
        Ff.append(rod(f'Floss pole {sx}', (-3.6 + sx, 6.6, 1.0), (-3.6 + sx, 6.6, 1.95), 0.02, mat_plain('pole', '#ddd')))
    for k in range(3):
        Ff.append(sphere(f'Floss {k}', 0.16, (-4.0 + k * 0.4, 6.7, 1.3), mat_plain('floss', '#ffb8d8', rough=0.95)))
    room.prop('Fairy floss', Ff)
    Tb = [box('Ticket booth', (1.3, 1.1, 2.2), (3.7, 7.1, 0), mat_plain('booth', '#c8102e', rough=0.5), bev=0.04),
          box('Booth window', (0.8, 0.04, 0.6), (3.7, 6.54, 1.2), mat_glass('booth-glass', '#ffe6b0', 0.05)),
          box('Booth roof', (1.6, 1.4, 0.15), (3.7, 7.1, 2.2), mat_plain('booth-roof', '#f2c230', metal=0.3))]
    Tb.append(painted_text('Booth words', 'TICKETS', (3.7, 6.53, 1.95), 0.12, '#ffffff', 'caps'))
    room.prop('Ticket booth', Tb)
    return room, 'golden'


# ======================================================================= Taronga Zoo
def build_zoo():
    """The giraffe enclosure at Taronga, high on the hill: giraffes at the feeding platform's rail, and across the
    harbour the Opera House, the bridge and the city."""
    sydney_light('day', samples=48)
    FY = 8.4
    room = make_room('sl-sydney-zoo', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_planks('platform', '#a88058', '#7a5a3a', '#3a2a1a', plank=(2.0, 0.16), rough=0.7, coat=0.0))
    room.floor_catcher(floor)
    wood = mat_wood('zoo-rail', '#8a6038', '#5a3a1e')
    box('Rail', (30, 0.15, 0.1), (0, FY, 1.1), wood)
    for k in range(31):
        box(f'Rail post {k}', (0.1, 0.1, 1.1), (-15 + k, FY, 0), wood)
    plane('Enclosure', (60, 30), (0, FY + 15, -0.8), mat_textured('enclosure', '#9aa86a', '#82905a', 6, 0.9, bump=0.3))
    # two giraffes: long legs, a sloping back, the long neck and the patchwork coat
    def coat_tex(im, d):
        rnd2 = random.Random(9)
        d.rectangle((0, 0, 512, 512), fill='#f2e2c0')
        pts = [(rnd2.uniform(0, 512), rnd2.uniform(0, 512)) for _ in range(60)]
        for px_ in range(0, 512, 4):
            for py_ in range(0, 512, 4):
                ds = sorted(((px_ - x) ** 2 + (py_ - y) ** 2, i) for i, (x, y) in enumerate(pts))
                if ds[1][0] ** .5 - ds[0][0] ** .5 > 5:
                    c = ['#b8742e', '#a8662a', '#c4823a'][ds[0][1] % 3]
                    d.rectangle((px_, py_, px_ + 4, py_ + 4), fill=c)
    coat = mat_image('giraffe-coat', tex('giraffe-coat', 512, 512, coat_tex), rough=0.75)
    nt = coat.node_tree
    ti = [n for n in nt.nodes if n.type == 'TEX_IMAGE'][0]
    ti.extension = 'REPEAT'
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.9, 0.9, 0.9)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], ti.inputs['Vector'])
    dark = mat_plain('hoof', '#3a2a1e')
    for k, (gx, gy, s, flip) in enumerate(((-2.4, FY + 2.0, 1.0, 1), (4.2, FY + 5.5, 0.9, -1))):
        f = flip
        for sx in (-0.55, 0.55):
            for sy in (-0.22, 0.22):
                top = 1.85 * s if sx * f < 0 else 1.65 * s
                rod(f'Giraffe {k} leg {sx}{sy}', (gx + sx * s, gy + sy * s, -0.8), (gx + sx * s * .9, gy + sy * s, top), 0.07 * s, coat, verts=10, r2=0.09 * s)
                cyl(f'Giraffe {k} hoof {sx}{sy}', 0.08 * s, 0.12, (gx + sx * s, gy + sy * s, -0.8), dark)
        body = sphere(f'Giraffe {k} body', 0.62 * s, (gx, gy, 2.05 * s), coat, scale=(1.45, 0.62, 0.72))
        body.rotation_euler = (0, math.radians(12 * f), 0)
        sphere(f'Giraffe {k} chest', 0.42 * s, (gx - 0.62 * s * f, gy, 2.25 * s), coat, scale=(1.0, 0.75, 1.0))
        rod(f'Giraffe {k} neck', (gx - 0.66 * s * f, gy, 2.35 * s), (gx - 1.25 * s * f, gy, 4.4 * s), 0.3 * s, coat, verts=16, r2=0.13 * s)
        head = sphere(f'Giraffe {k} head', 0.2 * s, (gx - 1.42 * s * f, gy, 4.5 * s), coat, scale=(1.7, 0.75, 0.8))
        head.rotation_euler = (0, math.radians(-25 * f), 0)
        for ox in (-0.06, 0.06):
            rod(f'Giraffe {k} ossicone {ox}', (gx - 1.3 * s * f, gy + ox, 4.62 * s), (gx - 1.3 * s * f, gy + ox, 4.85 * s), 0.025 * s, dark)
        rod(f'Giraffe {k} mane', (gx - 0.75 * s * f, gy, 2.6 * s), (gx - 1.22 * s * f, gy, 4.45 * s), 0.05 * s, mat_plain('mane', '#7a4a1e', rough=0.9))
    gum_tree('Gum left', -9, FY + 3, h=9, seed=3)
    gum_tree('Gum right', 10, FY + 2, h=8, seed=4)
    # across the harbour
    ocean('Harbour', y0=FY + 30, colour='#1f78b4')
    for o in opera_house('Opera', -2, 120, s=0.9):
        o.location[2] -= 4
    harbour_bridge('Bridge', -55, 140, span=60, z0=-4)
    for o in city_skyline('City', -40, 20, 150, hmax=30):
        o.location[2] -= 4
    S.cutout('priya-raman', 0.8, FY - 0.4, h=1.64)
    S.cutout('benji-tran', -5.6, FY - 0.3, h=1.74, pose='hips')
    # ---- props: the feeding bucket on a stand (left) and the zoo sign (right)
    Fb = [cyl('Bucket', 0.25, 0.35, (-3.6, 7.0, 0.8), mat_plain('bucket', '#3aa66a', rough=0.5), r2=0.2),
          box('Bucket stand', (0.6, 0.6, 0.8), (-3.6, 7.0, 0), mat_wood('stand', '#8a6038', '#5a3a1e')),
          sphere('Leaves', 0.25, (-3.6, 7.0, 1.2), mat_plain('leaves', '#5b7a4e', rough=0.9), scale=(1.2, 1.2, .6))]
    room.prop('Feeding bucket', Fb)
    Zs = [box('Sign post L', (0.1, 0.1, 1.6), (3.0, 7.0, 0), wood), box('Sign post R', (0.1, 0.1, 1.6), (4.4, 7.0, 0), wood),
          box('Sign board', (1.6, 0.06, 0.7), (3.7, 6.95, 0.9), mat_plain('zoo-sign', '#2f5a3a'))]
    Zs.append(painted_text('Sign words', 'GIRAFFES · TARONGA', (3.7, 6.91, 1.2), 0.11, '#f4f0e0', 'caps'))
    room.prop('Zoo sign', Zs)
    return room, 'day'


# ======================================================================= King Street, Newtown
def build_newtown():
    """King Street on a warm afternoon: two-storey Victorian shopfronts with iron-lace verandahs, a record shop, a
    Thai noodle bar, and a mural down the side lane."""
    sydney_light('day', samples=48)
    FY = 8.6
    room = make_room('sl-sydney-newtown', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_tiles('kingst-path', '#c9c1b4', '#bdb4a6', '#9e9486', size=0.45, coat=0.0, rough=0.75, bump=0.1))
    room.floor_catcher(floor)
    plane('Road', (40, 6), (0, FY - 5.6, -0.12), mat_textured('kingst-road', '#4a4a4e', '#3e3e42', 20, 0.8))
    shops = [(-6.6, '#c9774a', 'RECORDS', 'KING ST RECORDS'), (-2.2, '#f2e6c8', 'THAI', 'NOODLE BAR'),
             (2.2, '#7a9a8a', 'BOOKS', 'SECOND CHAPTER BOOKS')]
    for k, (x, c, short, name) in enumerate(shops):
        box(f'Shop {k}', (4.4, 0.4, 7.0), (x, FY + 0.2, 0), mat_stucco(f'shop{k}', c))
        box(f'Shop {k} window', (2.8, 0.06, 2.0), (x - 0.4, FY - 0.03, 0.4), mat_glass(f'sw{k}', '#3a4448', 0.05))
        box(f'Shop {k} inside', (2.7, 0.05, 1.9), (x - 0.4, FY + 0.05, 0.45), lit(f'sin{k}', '#ffe8c8', 1.6))
        box(f'Shop {k} door', (0.9, 0.06, 2.3), (x + 1.5, FY - 0.03, 0), mat_plain('door', '#2a3a3a'))
        sign_board(f'Shop {k} sign', name, (x, FY - 0.06, 2.6), 4.0, 0.5, '#1e1e20' if k % 2 == 0 else '#f4f0e6', '#f4f0e6' if k % 2 == 0 else '#1e1e20')
        # the verandah: posts, a curved iron roof and lace under the edge
        box(f'Verandah {k}', (4.4, 2.6, 0.08), (x, FY - 1.3, 3.25), mat_plain('verandah', '#d8dcd8', metal=0.5))
        box(f'Lace {k}', (4.4, 0.04, 0.4), (x, FY - 2.58, 2.85), mat_tiles('lace', '#f4f4f0', '#2a3a3a', '#2a3a3a', size=0.12, rough=0.6))
        rod(f'Post {k}', (x - 2.1, FY - 2.55, 0), (x - 2.1, FY - 2.55, 3.25), 0.05, mat_plain('post', '#2a3a3a', metal=0.4))
        for j in range(4):
            box(f'Upper window {k}{j}', (0.7, 0.06, 1.4), (x - 1.5 + j, FY - 0.03, 4.4), mat_glass('uw', '#5a6a72', 0.05))
        box(f'Parapet {k}', (4.4, 0.45, 0.5), (x, FY + 0.2, 7.0), mat_plain(f'parapet{k}', '#f2ead8'))
    # the lane mural at the right edge
    box('Lane wall', (4.4, 0.3, 4.0), (6.6, FY + 2.6, 0), mat_stucco('lane', '#e8e0d0'))
    box('Lane side', (0.3, 2.6, 4.0), (8.8, FY + 1.3, 0), mat_stucco('lane', '#e8e0d0'))
    panel('Lane mural', (4.2, 3.6), (6.6, FY + 2.42, 0), S.mural('newtown-mural', 720, 1000, 21, ['#f2c230', '#2f8fd8', '#e85a2a', '#1e1e20', '#f4f0e6', '#3aa66a']), glow=0.0, rough=0.85)
    S.cutout('jules-marchetti', -3.4, FY - 0.6, h=1.76)
    S.cutout('bec-hollis', -1.0, FY - 0.9, h=1.66, flip=True)
    S.cutout('benji-tran', 2.6, FY - 0.7, h=1.74, pose='hips')
    # ---- props: a crate of records (left) and a bike against a pole (right)
    Rc = [box('Record crate', (0.8, 0.5, 0.45), (-3.6, 7.0, 0), mat_wood('crate', '#b08a5a', '#7a5a34'), bev=0.02)]
    for k in range(9):
        Rc.append(box(f'Record {k}', (0.31, 0.02, 0.31), (-3.6, 6.82 + k * 0.04, 0.3), mat_plain(f'sleeve{k % 4}', ['#e85a2a', '#1e1e20', '#2f8fd8', '#f2c230'][k % 4]), rot=(-8, 0, 0)))
    room.prop('Record crate', Rc)
    Bk = []
    for sx in (-0.5, 0.5):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.33, minor_radius=0.025, location=(3.6 + sx, 7.0, 0.35), rotation=(math.radians(90), 0, 0))
        t = bpy.context.active_object
        t.name = f'Bike wheel {sx}'
        t.data.materials.append(mat_plain('tyre', '#121216'))
        Bk.append(t)
    Bk += [rod('Bike frame 1', (3.1, 7.0, 0.35), (3.6, 7.0, 0.75), 0.025, mat_plain('bike', '#2fa8a0', metal=0.4)),
           rod('Bike frame 2', (3.6, 7.0, 0.75), (4.1, 7.0, 0.35), 0.025, mat_plain('bike', '#2fa8a0', metal=0.4)),
           rod('Bike frame 3', (3.3, 7.0, 0.8), (3.95, 7.0, 0.8), 0.025, mat_plain('bike', '#2fa8a0', metal=0.4)),
           rod('Pole', (4.5, 7.2, 0), (4.5, 7.2, 2.6), 0.04, mat_plain('pole', '#6a6e72', metal=0.5))]
    room.prop('Bike', Bk)
    return room, 'day'


SCENES = {'opera': build_opera, 'bridge': build_bridge, 'ferry': build_ferry, 'pub': build_pub, 'fishmarket': build_fishmarket,
          'bondi': build_bondi, 'icebergs': build_icebergs, 'studio': build_studio, 'icc': build_icc, 'scg': build_scg,
          'manly': build_manly, 'luna': build_luna, 'zoo': build_zoo, 'newtown': build_newtown}

# Each room's seats, layer order and three lines of dialogue (src/location-layouts.ts' shape). You stand left, the
# person you're with on the right, between the two front props.
def _seats(other):
    return [{'cast': 'maya', 'label': 'You', 'x': 502, 'y': 71, 'size': .98, 'seated': False},
            {'cast': 'jordan', 'label': other, 'x': 796, 'y': 71, 'size': .98, 'flip': True, 'seated': False}]


LAYOUTS = {
    'opera': ('Sydney Opera House', 'Stage manager', ['Bench', 'Name plinth'],
              ['Half of Sydney sits on these steps when the sun goes down behind the bridge.', 'Is it always this busy?',
               'Only when the light is good, which in this city is most evenings.']),
    'bridge': ('Harbour Bridge summit', 'Climb guide', ['Railing', 'Line post'],
               ['We are a hundred and thirty-four metres above the water, so keep your clip on the line.', 'I can see the whole harbour from up here.',
                'That is why people propose up here. Please do not drop your phone while you film it.']),
    'ferry': ('Manly ferry', 'Deckhand', ['Bench', 'Winch'],
              ['Stand at the front when we pass the Heads, because that is where the ocean swell comes in.', 'How rough does it get?',
               'Rough enough that chat will see you hold on to the rail.']),
    'pub': ('The Rocks pub', 'Publican', ['Stool', 'Table'],
            ['This pub has poured beer since before the bridge was built, so behave yourself on camera.', 'Can I stream the trivia night?',
             'You can, but if your chat feeds you the answers, everyone in this room will know.']),
    'fishmarket': ('Sydney Fish Market', 'Fishmonger', ['Fish boxes', 'Trolley'],
                   ['These prawns came off the boat at four this morning, and the oysters are from up the coast.', 'What should I try first?',
                    'Try a Sydney rock oyster. If you pull a face, the whole market will laugh at you.']),
    'bondi': ('Bondi Beach', 'Lifeguard', ['Surfboard rack', 'Esky'],
              ['Swim between the red and yellow flags. Outside them the rip will take you out past the break.', 'How do I spot a rip?',
               'Look for the calm, dark patch where no waves are breaking. It looks safe, and it is not.']),
    'icebergs': ('Bondi Icebergs', 'Swimmer', ['Sun lounge', 'Umbrella'],
                 ['When a big set comes in, the waves come straight over that wall and into the pool.', 'People still swim when that happens?',
                  'The members swim every Sunday all winter. It is the only way to join the club.']),
    'studio': ('Surry Hills studio', 'Barista', ['Couch', 'Cameras'],
               ['I brought your coffee up. It is three in the morning and your American chat is just waking up.', 'Thanks. Is the sub goal close?',
                'You need another two and a half thousand subs, so stay on until the sun comes up.']),
    'icc': ('ICC Sydney', 'Esports coach', ['Barrier', 'Gaming chair'],
            ['The final goes to map five if the Blues win this round, and the hall is already full.', 'Can I get a seat on the media desk?',
             'You can if you co-stream it properly and do not spoil the result for the broadcast.']),
    'scg': ('Sydney Cricket Ground', 'Fast bowler', ['Kit bag', 'Practice net'],
            ['I bowl at about a hundred and forty kilometres an hour, so wear the helmet.', 'What if I actually hit one?',
             'Then the Hill will cheer for you, and I will bowl the next one faster.']),
    'manly': ('Manly Beach', 'Surf coach', ['Soft tops', 'Sandwich board'],
              ['We start on the sand. You learn to pop up on the board before you go anywhere near a wave.', 'How long until I can stand up?',
               'Most people stand up by the end of the first lesson, and fall off straight after.']),
    'luna': ('Luna Park', 'Friend', ['Fairy floss', 'Ticket booth'],
             ['The face has been grinning over the harbour since 1935, and the Coney Island slides are just as old.', 'Which ride first?',
              'The wheel first, so you can see the bridge. Then the Rotor, if you think chat can handle it.']),
    'zoo': ('Taronga Zoo', 'Keeper', ['Feeding bucket', 'Zoo sign'],
            ['Hold the leaves up high and keep your hand flat. Their tongues are about half a metre long.', 'Will they really eat from my hand?',
             'They will, and they have the best view in Sydney while they do it.']),
    'newtown': ('King Street, Newtown', 'Record shop owner', ['Record crate', 'Bike'],
                ['Every band in Newtown has played upstairs at the pub on the corner at least once.', 'What should I dig for?',
                 'Look for the local pressings in that crate, because nobody else has them on their wall.']),
}


def emit():
    """Write src/classic/cities/sl_sydney-rooms.ts from the rendered rooms' layer lists and LAYOUTS."""
    rooms, layouts = [], []
    for key in SCENES:
        rid = f'sl-sydney-{key}'
        meta = os.path.join(ROOT, 'outputs', 'going-live', rid + '.json')
        if not os.path.exists(meta):
            print('NOT RENDERED', rid)
            continue
        entries = json.load(open(meta))
        parts = [f'{{name:{json.dumps(e["name"])},x:{e["x"]},y:{e["y"]},width:{e["width"]},height:{e["height"]},'
                 f'source:require("../../../assets/scene/locations/{rid}/{e["file"]}")}}' for e in entries]
        rooms.append(f' "{rid}":[{",".join(parts)}],')
        label, other, props, lines = LAYOUTS[key]
        order = props + ['@maya', '@jordan']
        layouts.append(f' "{rid}":{json.dumps({"label": label, "seats": _seats(other), "order": order, "lines": lines}, ensure_ascii=False)},')
    ts = ('// Generated by scripts/blender-going-live/sydney.py --emit: Sydney\'s rooms (layers front to back, then Floor and Wall)\n'
          '// and their seats and lines, handed to the streamer-city seam by ./sl_sydney.tsx.\n'
          'import type {SceneAsset} from \'../../location-assets\';\nimport type {LocationLayout} from \'../../location-layouts\';\n\n'
          'export const SYDNEY_ROOMS:Record<string,SceneAsset[]>={\n' + '\n'.join(rooms) + '\n};\n'
          'export const SYDNEY_LAYOUTS:Record<string,LocationLayout>={\n' + '\n'.join(layouts) + '\n};\n')
    open(os.path.join(ROOT, 'src', 'classic', 'cities', 'sl_sydney-rooms.ts'), 'w').write(ts)
    print('wrote sl_sydney-rooms.ts with', len(rooms), 'rooms')


def harbour_grade(room_id, mode):
    """A light grade, the same on every layer so props match the set: a touch more contrast and colour, cool clean
    shadows and warm highlights. No haze: Sydney's air is clear."""
    import numpy as np
    from PIL import Image
    out = os.path.join(ROOT, 'assets', 'scene', 'locations', room_id)
    meta = json.load(open(os.path.join(ROOT, 'outputs', 'going-live', room_id + '.json')))
    warm = np.array((1.0, 0.97, 0.92) if mode == 'day' else (1.0, 0.92, 0.82), np.float32)
    cool = np.array((0.86, 0.93, 1.0), np.float32)
    for e in meta:
        p = os.path.join(out, e['file'])
        a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32) / 255
        rgb = a[..., :3]
        lum = (rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
        rgb = lum + (rgb - lum) * 1.08                                    # a little more colour
        rgb = np.clip((rgb - 0.5) * 1.05 + 0.5, 0, 1)                     # a little more contrast
        sh = np.clip(1 - lum * 2.4, 0, 1)
        hi = np.clip((lum - 0.6) * 2.2, 0, 1)
        rgb = rgb * (1 - 0.18 * sh) + rgb * cool * 0.18 * sh
        rgb = rgb * (1 - 0.2 * hi) + rgb * warm * 0.2 * hi
        a[..., :3] = np.clip(rgb, 0, 1)
        im = Image.fromarray((a * 255 + 0.5).astype(np.uint8), 'RGBA')
        (im if e['name'] not in ('Floor', 'Wall') else im.convert('RGB')).save(p, optimize=True)


if __name__ == '__main__':
    which = [a for a in S.ARGS if not a.startswith('--')]
    if '--emit' in S.ARGS and not which:
        emit()
        sys.exit(0)
    for name in which or list(SCENES):
        S.PEOPLE.clear()
        _TILE.clear()
        r, mode = SCENES[name]()
        if roomkit.QUICK:
            bpy.context.scene.cycles.samples = 12
        if '--check' in S.ARGS:
            bpy.context.scene.render.filepath = os.path.join(S.OUT, r.id + '-check.png')
            bpy.ops.render.render(write_still=True)
            continue
        r.render()
        r.export(bloom=0.12, post=S.people_post('day' if mode == 'day' else 'golden') if S.PEOPLE else None)
        harbour_grade(r.id, mode)
    if '--emit' in S.ARGS:
        emit()
