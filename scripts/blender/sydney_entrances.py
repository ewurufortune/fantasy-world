"""Sydney's street fronts for Streamer Life (the entrance still at the top of a place's screen), built in Blender.

  python scripts/blender/sydney_entrances.py <front|all> [--preview]

Each front writes assets/arrivals/sl_sydney/<place>.jpg (1800 x 1200) in the frame src/classic/places/entrance-plan.ts
expects: 1200 x 800 art units, the pavement from y 446, the kerb at 600, the traffic lane at 706 and the door at x 820.
The camera and frame are vice_entrances.py's (orthographic, tilted 30 degrees down). Every front is Sydney in clear
daylight: a deep blue sky, hard sun, sandstone, white tiles, green ironwork and the harbour. Each place's name is built
into the art, and the box round it goes to sign-boxes.json so people in the still never stand over it
(src/classic/cities/sl_sydney.tsx reads the numbers).
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import velour_lib as L  # noqa: E402
import waterfront_lib as V  # noqa: E402
from vice_entrances import K, THETA, DOOR_X, art_z, art_depth, ax, KERB_Y, LANE_Y, sky_card  # noqa: E402

ROOT = V.ROOT
OUT = os.environ.get('OUT', os.path.join(ROOT, 'assets', 'arrivals', 'sl_sydney'))
WORK = os.environ.get('WORK', '/tmp/sydney-entrances')
os.makedirs(OUT, exist_ok=True)
os.makedirs(WORK, exist_ok=True)

FONTS = os.path.join(ROOT, 'assets', 'fonts')
SANS = os.path.join(FONTS, 'going-live', 'DMSans-Bold.ttf')
SANS_HEAVY = os.path.join(FONTS, 'going-live', 'DMSans-ExtraBold.ttf')
SERIF = os.path.join(FONTS, 'forbes', 'PlayfairDisplay-Bold.ttf')
BOOK = os.path.join(FONTS, 'forbes', 'SourceSerif4-Bold.ttf')
CONDENSED = os.path.join(FONTS, 'branding', 'BebasNeue-Regular.ttf')

SIGN_BOXES = {}
_current = None
_mats = {}


def hx(h):
    return V.hexc(h)


def mat(h, rough=0.6, metal=0.0, coat=0.0):
    key = ('m', h, rough, metal, coat)
    if key not in _mats:
        _mats[key] = L.mat(f'{h} {rough}', hx(h), rough=rough, metal=metal, coat=coat)
    return _mats[key]


def tex(h, var=0.08, scale=5, rough=0.8, bump=0.0, stretch=(1, 1, 1)):
    key = ('t', h, var, scale, rough, bump, stretch)
    if key not in _mats:
        _mats[key] = V.textured(f'{h} tex', hx(h), var=var, scale=scale, rough=rough, bump=bump, stretch=stretch)
    return _mats[key]


def glow(h, strength):
    key = ('e', h, strength)
    if key not in _mats:
        _mats[key] = L.emission(f'{h} glow', hx(h), strength)
    return _mats[key]


GLASS = '#2E4A63'
SANDSTONE = '#D8AE72'


def dark(h, f):
    """A hex colour scaled toward black (the hard sun lifts pale paving a long way)."""
    h = h.lstrip('#')
    return '#' + ''.join(f'{int(int(h[i:i + 2], 16) * f):02X}' for i in (0, 2, 4))


def glass(h=GLASS):
    return mat(h, rough=0.04, coat=1.0)


def sandstone(h=SANDSTONE):
    return tex(h, var=0.16, scale=3.5, rough=0.92, bump=0.25)


# ---------------------------------------------------------------------------------------------------------------
# Frame, sky and street
# ---------------------------------------------------------------------------------------------------------------

def setup():
    """vice_entrances.setup('day') with Sydney's sky: clear, deep and blue, paler only at the horizon."""
    s = L.reset()
    s.render.resolution_x, s.render.resolution_y = 1800, 1200
    cam = bpy.data.cameras.new('Camera')
    cam.type = 'ORTHO'
    cam.ortho_scale = 1200 * K
    cam.sensor_fit = 'HORIZONTAL'
    cam.clip_end = 600
    ob = bpy.data.objects.new('Camera', cam)
    s.collection.objects.link(ob)
    d = (0, math.cos(THETA), -math.sin(THETA))
    u = (0, math.sin(THETA), math.cos(THETA))
    off = 46 * K
    ob.location = (0, -80 * d[1] + u[1] * off, -80 * d[2] + u[2] * off)
    ob.rotation_euler = (math.pi / 2 - THETA, 0, 0)
    s.camera = ob
    V.day_sky(haze=0, sun_power=7.5)
    sun = bpy.data.objects['Sun']
    sun.rotation_euler = (math.radians(48), 0, math.radians(-32))
    sun.data.color = (1.0, 0.96, 0.9)
    sky_card(['#EEF3F6', '#BFD9F0', '#7DB4EC', '#3C82DA', '#2468C4'])
    return s


def street(rng, pave='#C9C4BC', trees=(), pines=(), lamps=(-10.6, 10.6), road=True, pavement=True, kerb='#B9B4AC'):
    """A Sydney footpath: grey concrete flags with sandstone kerbs, dark green heritage lamp posts, plane trees or
    Norfolk pines, and an asphalt road with white lane dashes."""
    if pavement:
        L.plane('Footpath', (0, (KERB_Y + 2) / 2, 0), (40, 2 - KERB_Y), tex(dark(pave, 0.86), var=0.06, scale=7, rough=0.85))
        for x in range(-12, 13, 2):
            L.box('Joint', (x, KERB_Y / 2, 0.002), (0.02, -KERB_Y, 0.003), mat('#9C978F', 0.9))
        for k in range(1, 4):
            L.box('Joint', (0, KERB_Y * k / 4, 0.002), (40, 0.02, 0.003), mat('#9C978F', 0.9))
    L.box('Kerb', (0, KERB_Y - 0.1, 0.08), (40, 0.25, 0.16), sandstone('#C9B08A'))
    if road:
        L.plane('Road', (0, KERB_Y - 10, -0.02), (40, 20), tex('#3B3C40', var=0.14, scale=22, rough=0.82))
        L.box('Gutter', (0, KERB_Y - 0.35, -0.015), (40, 0.3, 0.01), mat('#8F8B85', 0.9))
        for x in range(-12, 13, 4):
            L.box('Dash', (x, art_depth(762), -0.01), (2.2, 0.16, 0.01), mat('#ECECE6', 0.6))
    for x in trees:
        plane_tree(x, -1.7, rng)
    for x in pines:
        norfolk_pine(x, -1.7, rng.uniform(9.5, 11.0), rng)
    for x in lamps:
        lamp(x)


def lamp(x, y=None):
    """Sydney's heritage lamp post: dark green fluted iron with a lantern."""
    y = KERB_Y + 0.6 if y is None else y
    green = mat('#24382C', 0.45, metal=0.5)
    L.lathe('Lamp base', [(0, 0), (0.2, 0), (0.18, 0.5), (0.1, 0.7), (0.07, 0.8), (0, 0.8)], (x, y, 0), green)
    L.cylinder('Lamp post', (x, y, 2.6), 0.065, 3.8, green, verts=12)
    L.lathe('Lantern', [(0, 0), (0.12, 0), (0.24, 0.42), (0.2, 0.55), (0.04, 0.72), (0, 0.72)], (x, y, 4.4), green)
    L.cylinder('Lantern glass', (x, y, 4.62), 0.17, 0.3, mat('#F4EBD6', 0.2), verts=16)


def plane_tree(x, y, rng, h=7.5):
    """A London plane, the street tree of the city's old suburbs: a mottled trunk and a broad, loose crown."""
    bark = tex('#9C8F78', var=0.3, scale=4, rough=0.9, bump=0.3)
    L.cylinder('Plane trunk', (x, y, h * 0.3), 0.22, h * 0.6, bark, verts=14)
    leaf = tex('#58803E', var=0.35, scale=9, rough=0.8, bump=0.6)
    for _ in range(12):
        L.sphere('Plane crown', (x + rng.uniform(-1.8, 1.8), y + rng.uniform(-0.6, 1.0), h * 0.74 + rng.uniform(-0.6, 1.2)),
                 rng.uniform(0.9, 1.4), leaf, ico=True, subdiv=3)


def norfolk_pine(x, y, h, rng):
    """A Norfolk Island pine: a straight trunk and flat tiers of branches, the beachfront tree of Bondi and Manly."""
    bark = tex('#6E5A48', var=0.3, scale=6, rough=0.9, bump=0.3)
    L.lathe('Pine trunk', [(0, 0), (0.28, 0), (0.06, h), (0, h)], (x, y, 0), bark, steps=14)
    needles = tex('#2F5B33', var=0.3, scale=10, rough=0.85, bump=0.5)
    tiers = 8
    for i in range(tiers):
        z = h * (0.3 + 0.66 * i / tiers)
        r = (1 - i / tiers) * 1.9 + 0.4
        L.lathe('Pine tier', [(0, 0.16), (r * 0.3, 0.18), (r, -0.1), (r * 0.92, -0.2), (0, -0.04)], (x, y, z), needles, steps=10)
    L.lathe('Pine tip', [(0, 0), (0.35, 0), (0, 1.0)], (x, y, h - 0.2), needles, steps=10)


def gum_tree(x, y, rng, h=8.0):
    """A eucalypt: a pale, smooth trunk that forks, with a sparse grey-green crown."""
    bark = tex('#D9CFC0', var=0.18, scale=3, rough=0.7, stretch=(1, 1, 0.3))
    L.cylinder('Gum trunk', (x, y, h * 0.25), 0.2, h * 0.5, bark, verts=12)
    for a in (-0.35, 0.3):
        L.cylinder('Gum fork', (x + math.sin(a) * h * 0.18, y, h * 0.6), 0.12, h * 0.4, bark, verts=10, rot=(0, a, 0))
    leaf = tex('#6F8A5A', var=0.3, scale=11, rough=0.85, bump=0.5)
    for _ in range(8):
        L.sphere('Gum crown', (x + rng.uniform(-2.2, 2.2), y + rng.uniform(-0.5, 1.0), h * 0.82 + rng.uniform(-0.8, 1.2)),
                 rng.uniform(0.8, 1.3), leaf, ico=True, subdiv=3)


# ---------------------------------------------------------------------------------------------------------------
# Building pieces
# ---------------------------------------------------------------------------------------------------------------

def block(x0, x1, z0, z1, m, y=0.0, depth=8.0, name='Block'):
    return L.box(name, ((x0 + x1) / 2, y + depth / 2, (z0 + z1) / 2), (x1 - x0, depth, z1 - z0), m)


def band(x0, x1, z, h, m, y=-0.12, d=0.3, name='Band'):
    return L.box(name, ((x0 + x1) / 2, y, z), (x1 - x0, d, h), m)


def courses(x0, x1, z0, z1, step=0.42, y=-0.005, h='#B48D58'):
    """Mortar lines between sandstone courses."""
    z = z0 + step
    while z < z1 - 0.05:
        L.box('Course', ((x0 + x1) / 2, y, z), (x1 - x0, 0.012, 0.02), mat(h, 0.95))
        z += step


def windows(x0, x1, z, h, n, frame='#F2EEE6', pane=GLASS, w=0.62, y=-0.05, arch=False, sill=None):
    """A row of sash windows with frames, glazing bars and sills."""
    step = (x1 - x0) / n
    for i in range(n):
        cx = x0 + step * (i + 0.5)
        L.box('Window frame', (cx, y, z), (step * w + 0.16, 0.1, h + 0.16), mat(frame, 0.5))
        L.box('Window pane', (cx, y - 0.06, z), (step * w, 0.04, h), glass(pane))
        L.box('Glazing bar', (cx, y - 0.09, z), (step * w, 0.03, 0.05), mat(frame, 0.5))
        if arch:
            L.cylinder('Arch head', (cx, y, z + h / 2), step * w / 2 + 0.08, 0.1, mat(frame, 0.5), rot=(math.pi / 2, 0, 0), verts=24)
        L.box('Sill', (cx, y - 0.1, z - h / 2 - 0.12), (step * w + 0.4, 0.25, 0.1), mat(sill or frame, 0.6))


def door(x, w=2.0, h=2.7, frame='#2C3A32', warm='#FFE3B8', strength=0.9, name='Door'):
    """A glazed double door in a dark recess, a little warm light inside."""
    L.box(name + ' recess', (x, 0.05, h / 2), (w + 0.3, 0.4, h + 0.15), mat('#141414', 0.7))
    L.box(name + ' frame', (x, -0.12, h / 2 + 0.05), (w + 0.4, 0.08, h + 0.25), mat(frame, 0.4, metal=0.3))
    L.box(name + ' glass', (x, -0.1, h / 2), (w, 0.04, h), glow(warm, strength))
    L.box(name + ' split', (x, -0.13, h / 2), (0.06, 0.04, h), mat(frame, 0.4, metal=0.3))
    for dx in (-0.22, 0.22):
        L.box(name + ' handle', (x + dx, -0.17, h * 0.48), (0.03, 0.04, 0.6), mat('#B79A5B', 0.3, metal=1.0))


def veranda(x0, x1, z, depth=2.4, roof='#3F5548', posts='#2E4236', lace=True, name='Veranda'):
    """A street veranda: a corrugated roof on cast-iron posts at the kerb, with iron lace in the corners."""
    y = -depth / 2
    L.box(name + ' roof', ((x0 + x1) / 2, y, z), (x1 - x0, depth, 0.12), tex(roof, var=0.1, scale=30, stretch=(8, 0.4, 1), rough=0.5))
    L.box(name + ' fascia', ((x0 + x1) / 2, -depth, z - 0.12), (x1 - x0, 0.06, 0.3), mat(posts, 0.5))
    n = max(2, int((x1 - x0) / 3.2) + 1)
    for i in range(n):
        px = x0 + 0.15 + (x1 - x0 - 0.3) * i / (n - 1)
        L.cylinder(name + ' post', (px, -depth + 0.1, z / 2), 0.06, z, mat(posts, 0.45, metal=0.4), verts=10)
        if lace:
            for s in (-1, 1):
                if (s < 0 and i == 0) or (s > 0 and i == n - 1):
                    continue
                for k in range(5):
                    L.box(name + ' lace', (px + s * (0.15 + k * 0.1), -depth + 0.1, z - 0.3 - k * 0.04), (0.08, 0.02, 0.4 - k * 0.07), mat(posts, 0.45, metal=0.4))


def iron_lace(x0, x1, z, y=-0.9, h=1.0, colour='#2E4236'):
    """A balcony balustrade of cast-iron lace."""
    m = mat(colour, 0.45, metal=0.4)
    L.box('Balcony rail', ((x0 + x1) / 2, y, z + h), (x1 - x0, 0.08, 0.08), m)
    L.box('Balcony rail', ((x0 + x1) / 2, y, z + 0.08), (x1 - x0, 0.06, 0.06), m)
    x = x0
    while x < x1:
        L.box('Baluster', (x, y, z + h / 2), (0.025, 0.025, h), m)
        L.box('Lace', (x + 0.06, y, z + h * 0.62), (0.1, 0.02, 0.1), m)
        x += 0.13
    L.box('Balcony floor', ((x0 + x1) / 2, y / 2, z), (x1 - x0, -y, 0.16), mat('#DDD6CA', 0.7))


def awning(x0, x1, z, colour, depth=1.4, stripes=None):
    """A shopfront awning, plain or striped."""
    w = x1 - x0
    if stripes:
        n = int(w / 0.5)
        for i in range(n):
            L.box('Awning stripe', (x0 + (i + 0.5) * w / n, -depth / 2, z), (w / n, depth, 0.08), mat(colour if i % 2 == 0 else stripes, 0.8))
    else:
        L.box('Awning', ((x0 + x1) / 2, -depth / 2, z), (w, depth, 0.1), mat(colour, 0.8))
    L.box('Awning valance', ((x0 + x1) / 2, -depth, z - 0.18), (w, 0.04, 0.36), mat(colour, 0.8))


def words(text, cx, cy, size, m, font=SANS, y=-0.03, extrude=0.012, spacing=1.0, sign=True, align='CENTER'):
    """Lettering on a facade, centred on art point (cx, cy); its box is kept for the game when `sign`."""
    old = L.FONT
    L.FONT = font
    try:
        ob = L.text('Name ' + text[:12], text, (ax(cx), y, art_z(cy)), size, m, extrude=extrude, spacing=spacing, align=align)
    finally:
        L.FONT = old
    if sign:
        bpy.context.view_layer.update()
        w = ob.dimensions.x / K
        h = ob.dimensions.y * math.cos(THETA) / K
        x0 = cx - w / 2 if align == 'CENTER' else cx if align == 'LEFT' else cx - w
        box = [round(x0 - 10), round(x0 + w + 10), round(cy - h / 2 - 8), round(cy + h / 2 + 8)]
        old_box = SIGN_BOXES.get(_current)
        SIGN_BOXES[_current] = box if not old_box else [min(old_box[0], box[0]), max(old_box[1], box[1]), min(old_box[2], box[2]), max(old_box[3], box[3])]
    return ob


def plaque(cx, cy, w, h, m, y=-0.14, d=0.08):
    """A panel behind lettering, in art units."""
    return L.box('Plaque', (ax(cx), y, art_z(cy)), (w * K, d, h * K / math.cos(THETA)), m)


def water(y0, y1, z=-0.4, colour='#1F6E9C', chop=0.18):
    return L.plane('Harbour', (0, (y0 + y1) / 2, z), (80, y1 - y0), V.water('Harbour', color=tuple(c * 0.55 for c in hx(colour)), rough=0.05, chop=chop))


def flag_pole(x, y, colours, h=6.0):
    L.cylinder('Flag pole', (x, y, h / 2), 0.04, h, mat('#E8E8E8', 0.3, metal=0.6), verts=8)
    n = len(colours)
    for i, c in enumerate(colours):
        L.box('Flag', (x + 0.55, y, h - 0.3 - i * 0.8 / n), (1.0, 0.02, 0.8 / n), mat(c, 0.8))


def surfboard(x, y, colour, lean=0.18, h=2.1):
    b = L.box('Surfboard', (x, y, h / 2 + 0.02), (0.52, 0.07, h), mat(colour, 0.3, coat=1.0), bevel=0.24, segments=6)
    b.rotation_euler = (0, lean, 0)
    L.box('Stringer', (x + math.sin(lean) * 0.0, y - 0.04, h / 2 + 0.02), (0.02, 0.01, h * 0.92), mat('#F4F0E6', 0.5)).rotation_euler = (0, lean, 0)


def bench(x, y):
    wood = tex('#8A6A48', var=0.25, scale=4, stretch=(6, 1, 1), rough=0.7)
    L.box('Bench seat', (x, y, 0.45), (1.8, 0.45, 0.06), wood)
    L.box('Bench back', (x, y + 0.22, 0.75), (1.8, 0.06, 0.4), wood)
    for dx in (-0.8, 0.8):
        L.box('Bench leg', (x + dx, y, 0.22), (0.06, 0.45, 0.45), mat('#2E3A33', 0.5, metal=0.5))


def bin_(x, y, colour='#C93A2E'):
    L.box('Wheelie bin', (x, y, 0.5), (0.55, 0.6, 1.0), mat('#2E3A33', 0.6), bevel=0.04)
    L.box('Bin lid', (x, y, 1.02), (0.58, 0.64, 0.05), mat(colour, 0.5))


def bike(x, y, colour):
    tyre = mat('#141414', 0.8)
    for dx in (-0.5, 0.5):
        L.cylinder('Bike wheel', (x + dx, y, 0.34), 0.34, 0.04, tyre, rot=(math.pi / 2, 0, 0), verts=24)
        L.cylinder('Bike hub', (x + dx, y - 0.02, 0.34), 0.29, 0.03, mat('#B8BCC0', 0.3, metal=1.0), rot=(math.pi / 2, 0, 0), verts=24)
    f = mat(colour, 0.3, coat=0.8)
    L.box('Bike frame', (x, y - 0.03, 0.6), (0.9, 0.04, 0.05), f)
    L.box('Bike frame', (x - 0.2, y - 0.03, 0.47), (0.05, 0.04, 0.5), f).rotation_euler = (0, 0.4, 0)
    L.box('Bike seat', (x - 0.28, y - 0.03, 0.82), (0.26, 0.08, 0.05), mat('#141414', 0.6))
    L.box('Bike bars', (x + 0.42, y - 0.03, 0.9), (0.06, 0.4, 0.04), mat('#141414', 0.6))


def pelican(x, y, z):
    """An Australian pelican on a bollard: white body, black wings, a long pale pink bill."""
    white = mat('#F2F0EA', 0.7)
    L.sphere('Pelican body', (x, y, z + 0.38), 0.32, white).scale = (1.0, 0.8, 0.85)
    L.box('Pelican wing', (x + 0.1, y - 0.12, z + 0.38), (0.45, 0.2, 0.3), mat('#202020', 0.7), bevel=0.1)
    L.cylinder('Pelican neck', (x - 0.22, y, z + 0.7), 0.07, 0.45, white, verts=12, rot=(0, 0.25, 0))
    L.sphere('Pelican head', (x - 0.28, y, z + 0.94), 0.1, white)
    L.box('Pelican bill', (x - 0.5, y, z + 0.86), (0.42, 0.08, 0.08), mat('#E8B9A0', 0.5), bevel=0.03).rotation_euler = (0, -0.35, 0)
    L.cylinder('Bollard', (x, y, z / 2), 0.2, z, tex('#6B5A48', var=0.3, scale=6, rough=0.9), verts=16)


# ---------------------------------------------------------------------------------------------------------------
# The fronts
# ---------------------------------------------------------------------------------------------------------------

def shell(name, cx, y0, w, h, depth, lean, m, flip=False, steps=24):
    """One of the Opera House's tiled shells seen end-on: a pointed, curved vault rising to a ridge, leaning back."""
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    grid = []
    for j in range(steps + 1):
        t = j / steps
        row = []
        for i in range(steps + 1):
            s = -1 + 2 * i / steps
            half = w * (1 - t ** 1.35) ** 0.75
            x = cx + s * half + (t * w * 0.18 if flip else -t * w * 0.18)
            z = h * t
            y = y0 + lean * t ** 1.6 - depth * (1 - s * s) * (1 - t) ** 0.6
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for j in range(steps):
        for i in range(steps):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    L.link(ob)
    me.materials.append(m)
    sol = ob.modifiers.new('thick', 'SOLIDIFY')
    sol.thickness = 0.35
    return ob


def tiles():
    """The shells' tiles: off-white and cream in a fine chevron grid, a little glossy."""
    m = bpy.data.materials.new('Opera tiles')
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n['Principled BSDF']
    p.inputs['Roughness'].default_value = 0.32
    p.inputs['Coat Weight'].default_value = 0.4
    tc = n.new('ShaderNodeTexCoord')
    br = n.new('ShaderNodeTexBrick')
    br.inputs['Scale'].default_value = 3.2
    br.inputs['Color1'].default_value = (*hx('#F4F1EA'), 1)
    br.inputs['Color2'].default_value = (*hx('#E6DFCF'), 1)
    br.inputs['Mortar'].default_value = (*hx('#CFC7B6'), 1)
    br.inputs['Mortar Size'].default_value = 0.012
    l.new(tc.outputs['Object'], br.inputs['Vector'])
    l.new(br.outputs['Color'], p.inputs['Base Color'])
    return m


def opera():
    """Sydney Opera House: the forecourt below the podium, the box office doors in its granite wall, the sails above."""
    granite = tex('#C9A58C', var=0.1, scale=6, rough=0.75)
    block(-12.5, 12.5, 0, 2.6, granite, depth=7, name='Podium wall')
    courses(-12.5, 12.5, 0, 2.6, step=0.65, h='#A9886F')
    band(-12.5, 12.5, 2.62, 0.12, tex('#B8957C', var=0.1, scale=6, rough=0.7), d=0.4, name='Podium coping')
    # Glass and the box office doors in the podium wall.
    for x in (DOOR_X - 3.4, DOOR_X + 3.4):
        L.box('Podium glass', (x, -0.06, 1.15), (2.6, 0.06, 2.1), glass('#3A4652'))
    door(DOOR_X, w=2.6, h=2.3, frame='#4A3F36', warm='#FFE6C4', strength=0.8)
    # The shells on the podium: two rows of tiled vaults leaning toward the harbour, bronze glass under them.
    t = tiles()
    bronze = mat('#8C7A62', 0.15, coat=1.0)
    for cx, y0, w, h, dep, lean, flip in ((-5.6, 2.4, 2.4, 4.2, 1.1, 1.4, False), (-1.6, 3.0, 3.0, 5.0, 1.4, 1.8, False),
                                          (2.8, 3.6, 2.5, 4.5, 1.2, 1.6, False), (-8.8, 2.4, 1.8, 3.3, 0.9, 0.9, True),
                                          (6.4, 2.8, 2.0, 3.6, 1.0, 1.0, True), (9.6, 2.2, 1.4, 2.7, 0.8, 0.7, True)):
        o = shell('Shell', cx, y0, w, h, dep, lean, t, flip=flip)
        o.location.z = 2.7
        L.box('Shell glass', (cx, y0 + 0.4, 2.7 + h * 0.15), (w * 1.6, 0.08, h * 0.3), bronze)
    L.box('Podium top', (0, 4.0, 2.65), (25, 7, 0.1), granite)
    words('SYDNEY OPERA HOUSE', 330, 395, 0.5, mat('#3C3026', 0.6), font=SERIF, y=-0.03, spacing=1.15)
    words('BOX OFFICE', 820, 352, 0.22, mat('#F2E8DA', 0.6), font=SANS, spacing=1.4, sign=False, y=-0.2)
    for x in (-1.0, 9.8):
        bench(x, -1.2)
    street(random.Random(1), pave='#BDB2A3', lamps=(-12.0, 11.6))


def bridge():
    """Harbour Bridge: BridgeClimb's door in the sandstone approach arches, the south pylon and the steel deck above."""
    stone = sandstone('#CDA56E')
    block(-12.5, 12.5, 0, 6.2, stone, depth=6, name='Approach')
    courses(-12.5, 12.5, 0, 6.2, step=0.5)
    for cx in (-7.4, -1.2, DOOR_X + 0.0, 10.6):
        if abs(cx - DOOR_X) < 0.1:
            continue
        L.cylinder('Voussoirs', (cx, -0.04, 4.0), 1.95, 0.04, sandstone('#C29A62'), rot=(math.pi / 2, 0, 0), verts=32)
        L.box('Voussoir jambs', (cx, -0.04, 2.0), (3.9, 0.04, 4.0), sandstone('#C29A62'))
        L.box('Arch void', (cx, -0.08, 2.0), (3.4, 0.04, 4.0), mat('#2A2620', 0.9))
        L.cylinder('Arch head', (cx, -0.08, 4.0), 1.7, 0.04, mat('#2A2620', 0.9), rot=(math.pi / 2, 0, 0), verts=32)
    # BridgeClimb's shopfront in the arch over the door: glass, a steel frame and the name in white.
    L.cylinder('Voussoirs', (DOOR_X, -0.04, 4.2), 2.35, 0.04, sandstone('#C29A62'), rot=(math.pi / 2, 0, 0), verts=32)
    L.box('Voussoir jambs', (DOOR_X, -0.04, 2.1), (4.7, 0.04, 4.2), sandstone('#C29A62'))
    L.box('Shopfront', (DOOR_X, -0.08, 2.1), (4.2, 0.04, 4.2), glass('#33495C'))
    L.cylinder('Shop arch', (DOOR_X, -0.08, 4.2), 2.1, 0.04, glass('#33495C'), rot=(math.pi / 2, 0, 0), verts=32)
    door(DOOR_X, w=2.0, h=2.6, frame='#3A3F44', warm='#EAF2FF', strength=0.7)
    plaque(820, 248, 300, 46, mat('#2C3238', 0.5))
    words('BRIDGECLIMB', 820, 248, 0.5, mat('#F4F4F2', 0.5), font=SANS_HEAVY, y=-0.24, spacing=1.2)
    # The deck: grey steel girders and a lattice parapet, carrying the road over the approach.
    steel = mat('#7C858E', 0.45, metal=0.6)
    L.box('Deck girder', (0, 3, 7.4), (40, 6, 1.0), steel)
    L.box('Deck edge', (0, -0.15, 6.85), (40, 0.3, 0.12), mat('#5F6870', 0.5, metal=0.6))
    for x in [i * 0.9 - 18 for i in range(41)]:
        L.box('Rivet plate', (x, -0.06, 7.4), (0.12, 0.04, 0.9), mat('#6A737B', 0.5, metal=0.6))
    for x in [i * 1.2 - 18 for i in range(31)]:
        L.box('Parapet post', (x, 0.2, 8.4), (0.12, 0.12, 1.1), steel)
        L.box('Parapet brace', (x + 0.6, 0.2, 8.4), (0.08, 0.08, 1.45), steel).rotation_euler = (0, 0.9, 0)
    L.box('Parapet rail', (0, 0.2, 8.95), (40, 0.14, 0.14), steel)
    # The south-east pylon on the left: granite blocks, rising out of frame.
    granite = tex('#B7A790', var=0.12, scale=2.5, rough=0.9, bump=0.2)
    L.box('Pylon', (-9.5, 2.5, 8.0), (7.0, 9, 16), granite)
    courses(-13, -6, 6.4, 16, step=0.9, y=-2.02, h='#8F826F')
    for z in (11.2,):
        L.box('Pylon window', (-9.5, -2.02, z), (1.2, 0.04, 2.6), mat('#2A2D33', 0.3))
    L.box('Pylon arch', (-9.5, -2.02, 9.6), (2.6, 0.04, 0.3), mat('#9C8D78', 0.8))
    # The arch's lower chord climbing away on the right behind the deck.
    for i in range(10):
        a = 0.62 - i * 0.05
        L.box('Arch chord', (2 + i * 2.6, 12, 9.3 + i * 1.3), (2.9, 1.2, 0.9), steel).rotation_euler = (0, -a, 0)
    words('MILSONS POINT  ·  BRADFIELD HWY', -260, 300, 0.24, mat('#5F4E3A', 0.8), font=SANS, sign=False)
    street(random.Random(2), pave='#C7C0B4', lamps=(-5.0, 11.0))


def quay():
    """Circular Quay: the ferry wharf's cream and green pavilion, a Manly ferry at the berth behind it."""
    cream = tex('#EFE6D2', var=0.05, scale=5, rough=0.7)
    green = mat('#1E5E3C', 0.5)
    block(-12.5, 12.5, 0, 3.4, cream, depth=5, name='Wharf pavilion')
    for x in [-12 + i * 2.4 for i in range(11)]:
        L.box('Pilaster', (x, -0.12, 1.7), (0.3, 0.24, 3.4), green)
    for x in [-10.8 + i * 2.4 for i in range(10)]:
        if abs(x - DOOR_X) > 1.6:
            L.box('Wharf glass', (x, -0.04, 1.5), (1.8, 0.06, 2.6), glass('#3D5468'))
    door(DOOR_X, w=2.0, h=2.6, frame='#1E5E3C', warm='#FFF0D8', strength=0.6)
    # The gabled canopy roof in green with a deep eave and a gold-on-green name board.
    L.box('Eave', (0, -0.6, 3.6), (25.5, 2.0, 0.22), green)
    V.mesh_from('Roof', [(-12.8, -1.6, 3.7), (12.8, -1.6, 3.7), (12.8, 5, 3.7), (-12.8, 5, 3.7), (-12.8, 1.7, 5.4), (12.8, 1.7, 5.4)],
                [(0, 1, 5, 4), (3, 2, 5, 4), (0, 4, 3), (1, 2, 5)], tex('#3E7656', var=0.08, scale=25, stretch=(10, 0.3, 1), rough=0.55))
    plaque(600, 228, 760, 54, green, y=-1.68)
    words('CIRCULAR QUAY', 600, 228, 0.64, mat('#F6CF5E', 0.4, metal=0.3), font=BOOK, y=-1.74, spacing=1.25)
    for i, (x, txt) in enumerate(((-8.4, 'WHARF 2'), (-3.6, 'WHARF 3'), (DOOR_X, 'MANLY'), (9.2, 'TARONGA ZOO'))):
        L.box('Wharf board', (x, -1.62, 3.15), (2.0, 0.05, 0.46), mat('#F1D35E' if txt in ('MANLY', 'TARONGA ZOO') else '#1E5E3C', 0.5))
        old = L.FONT
        L.FONT = SANS
        L.text('Board', txt, (x, -1.67, 3.15), 0.26, mat('#1E5E3C' if txt in ('MANLY', 'TARONGA ZOO') else '#F4EEDD', 0.5), extrude=0.01)
        L.FONT = old
    # The ferry behind the wharf: a green hull, cream decks, and the harbour beyond.
    water(6, 60, z=-0.6)
    L.box('Ferry hull', (-3, 12, 1.2), (24, 6, 2.4), mat('#1E5E3C', 0.35, coat=0.6), bevel=0.8)
    L.box('Ferry deck', (-3, 12, 3.3), (20, 5, 1.8), mat('#F1EADB', 0.4), bevel=0.2)
    L.box('Ferry windows', (-3, 9.48, 3.4), (18, 0.06, 0.9), glass('#2A3846'))
    L.box('Ferry wheelhouse', (-3, 12, 4.8), (6, 3.6, 1.3), mat('#F1EADB', 0.4), bevel=0.2)
    L.box('Wheelhouse glass', (-3, 10.18, 4.9), (5.4, 0.06, 0.6), glass('#2A3846'))
    L.box('Gold band', (-3, 9.0, 2.35), (23, 0.06, 0.18), mat('#E2B657', 0.4))
    for x in (-13.5, -11.4):
        pelican(x, -1.3, 0.85) if x == -11.4 else None
    street(random.Random(3), pave='#D3CBBE', lamps=(-12.2, 12.2))


def rocks():
    """The Rocks: the Fortune of War on George Street, sandstone and green tiles, with a cast-iron veranda."""
    stone = sandstone('#D3A468')
    block(-12.5, 3.0, 0, 8.4, stone, name='Pub')
    courses(-12.5, 3.0, 3.6, 8.4)
    block(-12.5, 3.0, 0, 3.4, tex('#2F5E46', var=0.06, scale=3, rough=0.35), y=-0.02, depth=0.1, name='Tiled dado')
    for x in (-11.2, -8.4, -1.6):
        L.box('Pub window', (x, -0.1, 1.9), (1.9, 0.06, 2.2), glass('#2A2F2C'))
        L.box('Pub window glow', (x, -0.08, 1.9), (1.7, 0.03, 2.0), glow('#FFC98A', 0.5))
    door(-5.0, w=1.6, h=2.8, frame='#2F5E46', warm='#FFD3A0', strength=0.8, name='Corner door')
    windows(-12.0, 2.5, 5.6, 1.9, 5, frame='#F0E7D4', pane='#3C4A52')
    band(-12.5, 3.0, 7.6, 1.1, stone, d=0.2, name='Parapet')
    plaque(240, 120, 620, 64, mat('#2F5E46', 0.35), y=-0.3)
    words('FORTUNE OF WAR', 240, 120, 0.7, mat('#F2D27A', 0.4, metal=0.3), font=SERIF, y=-0.38, spacing=1.1)
    words('HOTEL  ·  EST. 1828', 240, 172, 0.28, mat('#2F5E46', 0.6), font=BOOK, y=-0.26, spacing=1.6, sign=False)
    veranda(-12.5, 3.0, 3.6, depth=2.3)
    # A narrow sandstone terrace with the door, then a heritage shop.
    block(3.0, 7.4, 0, 7.0, sandstone('#C99A5E'), name='Terrace')
    courses(3.0, 7.4, 0, 7.0)
    door(DOOR_X, w=1.6, h=2.6, frame='#5A2F28', warm='#FFE0B0', strength=0.7)
    windows(3.4, 7.0, 5.0, 1.7, 2, frame='#EFE5D2')
    block(7.4, 12.5, 0, 6.2, tex('#8E3A2E', var=0.1, scale=12, rough=0.85), name='Brick shop')
    windows(7.8, 12.2, 4.6, 1.6, 2, frame='#EFE5D2')
    L.box('Shop window', (10.0, -0.06, 1.6), (3.6, 0.06, 2.2), glass('#2E3A40'))
    awning(7.6, 12.4, 3.0, '#2F5E46', stripes='#EFE5D2')
    # The bridge approach in the background over the roofs.
    L.box('Approach deck', (6, 30, 11.2), (60, 4, 1.2), mat('#7C858E', 0.45, metal=0.6))
    for x in [i * 1.4 - 10 for i in range(30)]:
        L.box('Approach rail', (x, 29, 12.2), (0.1, 0.1, 0.9), mat('#7C858E', 0.45, metal=0.6))
    bench(-9.0, -3.2)
    street(random.Random(4), pave='#BDB5A8', lamps=(11.4,))


def botanic():
    """The Royal Botanic Garden: sandstone gate pillars and iron gates on Macquarie Street, Moreton Bay figs beyond."""
    rng = random.Random(5)
    stone = sandstone('#D7B07A')
    lawn = tex('#5E8E3E', var=0.2, scale=10, rough=0.9)
    L.plane('Lawn', (0, 7, 0.01), (40, 14), lawn)
    # A low sandstone wall with iron railings along the frontage.
    for x0, x1 in ((-12.5, 1.6), (7.2, 12.5)):
        L.box('Garden wall', ((x0 + x1) / 2, 0.3, 0.45), (x1 - x0, 0.6, 0.9), stone)
        x = x0 + 0.1
        while x < x1:
            L.box('Railing', (x, 0.3, 1.6), (0.04, 0.04, 1.4), mat('#1E2A22', 0.45, metal=0.5))
            L.lathe('Spear', [(0, 0), (0.05, 0), (0, 0.14)], (x, 0.3, 2.3), mat('#B79A5B', 0.35, metal=1.0), steps=8)
            x += 0.18
        L.box('Rail bar', ((x0 + x1) / 2, 0.3, 2.1), (x1 - x0, 0.04, 0.05), mat('#1E2A22', 0.45, metal=0.5))
    for x in (1.9, 6.9):
        L.box('Gate pillar', (x, 0.3, 2.0), (0.9, 0.9, 4.0), stone)
        L.box('Pillar cap', (x, 0.3, 4.1), (1.15, 1.15, 0.25), stone)
        L.sphere('Pillar urn', (x, 0.3, 4.55), 0.32, stone)
    # Open wrought-iron gates, swung in.
    for s in (-1, 1):
        g = L.box('Gate', (DOOR_X + s * 1.15, 0.9 + 0.4, 1.7), (2.2, 0.05, 2.9), mat('#1E2A22', 0.45, metal=0.5))
        g.rotation_euler = (0, 0, s * 0.9)
    L.box('Gate path', (DOOR_X, 6, 0.02), (4.2, 12, 0.02), tex('#D9C9A4', var=0.1, scale=8, rough=0.9))
    # The name on a sandstone tablet on the left pillar's wall.
    plaque(330, 300, 470, 76, sandstone('#E2C08C'), y=-0.05)
    words('ROYAL BOTANIC GARDEN', 330, 290, 0.4, mat('#3F3020', 0.7), font=BOOK, y=-0.12, spacing=1.15)
    words('SYDNEY  ·  1816', 330, 318, 0.22, mat('#3F3020', 0.7), font=BOOK, y=-0.12, spacing=2.0, sign=False)
    # Big Moreton Bay figs, palms and a glimpse of the Conservatorium's castellated tower.
    fig = tex('#3F6B33', var=0.35, scale=8, rough=0.8, bump=0.6)
    for cx, cy in ((-8.5, 6), (-0.5, 9), (10.0, 5.5)):
        L.cylinder('Fig trunk', (cx, cy, 1.6), 0.7, 3.2, tex('#8A7E6C', var=0.3, scale=3, rough=0.9, bump=0.4), verts=18)
        for _ in range(14):
            L.sphere('Fig crown', (cx + rng.uniform(-3.4, 3.4), cy + rng.uniform(-0.5, 1.5), rng.uniform(3.6, 5.4)), rng.uniform(1.2, 1.9), fig, ico=True, subdiv=3)
    flower = (mat('#D9486A', 0.7), mat('#F2C230', 0.7), mat('#F4F1EA', 0.7))
    for k in range(60):
        x = rng.uniform(-12, 12)
        if 1.2 < x < 7.6:
            continue
        L.sphere('Bed flower', (x, rng.uniform(1.0, 2.5), 0.25), 0.12, flower[k % 3], ico=True, subdiv=1)
    street(rng, pave='#CFC6B6', trees=(), lamps=(-5.0, 11.2))


def luna():
    """Luna Park: the grinning face entrance between two striped towers, the Ferris wheel and the bridge behind."""
    rng = random.Random(6)
    yellow = mat('#F4C534', 0.45)
    red = mat('#D93A2E', 0.45)
    cream = mat('#F6EFDD', 0.6)
    # The towers either side of the face.
    for x in (DOOR_X - 5.2, DOOR_X + 5.2):
        for k in range(9):
            L.box('Tower band', (x, 0.6, 0.55 + k * 1.1), (1.6, 1.6, 1.1), yellow if k % 2 == 0 else red)
        L.lathe('Tower cap', [(0, 0), (1.2, 0), (0, 2.2)], (x, 0.6, 9.9), red)
        L.sphere('Tower ball', (x, 0.6, 12.2), 0.25, yellow)
    # The face: a pale oval with eyes, eyebrows and a wide red-lipped mouth that is the gate.
    face = L.sphere('Face', (DOOR_X, 1.4, 5.2), 1.0, cream)
    face.scale = (3.2, 1.0, 4.3)
    for s in (-1, 1):
        L.sphere('Eye white', (DOOR_X + s * 1.2, 0.5, 6.8), 0.62, mat('#FFFFFF', 0.3)).scale = (1, 0.5, 1.2)
        L.sphere('Eye', (DOOR_X + s * 1.15, 0.2, 6.75), 0.3, mat('#2A4E8C', 0.3)).scale = (1, 0.5, 1.15)
        L.box('Brow', (DOOR_X + s * 1.25, 0.25, 7.9), (1.2, 0.2, 0.2), mat('#2A2A2A', 0.5)).rotation_euler = (0, s * 0.25, 0)
        L.sphere('Cheek', (DOOR_X + s * 2.0, 0.3, 5.5), 0.45, mat('#F2A0A0', 0.6)).scale = (1, 0.4, 0.8)
    L.sphere('Nose', (DOOR_X, 0.0, 5.9), 0.28, mat('#F2B8A0', 0.6)).scale = (1, 0.8, 1.2)
    L.box('Lips', (DOOR_X, -0.1, 3.0), (4.6, 0.6, 1.0), red, bevel=0.45)
    door(DOOR_X, w=3.4, h=2.6, frame='#D93A2E', warm='#FFE9B0', strength=0.9)
    for k in range(7):
        L.box('Tooth', (DOOR_X - 1.5 + k * 0.5, -0.45, 2.55), (0.4, 0.1, 0.35), mat('#FFFFFF', 0.3))
    # The name across the top on a scalloped arch between the towers.
    plaque(820, 105, 360, 66, mat('#2A4E8C', 0.4), y=-0.2)
    words('LUNA PARK', 820, 105, 0.78, yellow, font=SANS_HEAVY, y=-0.26, spacing=1.15)
    for k in range(16):
        L.sphere('Bulb', (DOOR_X - 3.4 + k * 0.45, -0.32, art_z(140)), 0.08, glow('#FFE8A8', 6))
    # The ticket kiosks, a striped fence and the Ferris wheel behind on the left.
    L.box('Kiosk', (-4.0, -0.4, 1.4), (2.4, 1.8, 2.8), yellow, bevel=0.1)
    L.box('Kiosk glass', (-4.0, -1.32, 1.6), (1.6, 0.04, 1.0), glass())
    awning(-5.3, -2.7, 2.9, '#D93A2E', depth=1.0, stripes='#F6EFDD')
    for x in [-12.4 + i * 0.6 for i in range(12)]:
        L.box('Fence', (x, 0.0, 0.7), (0.5, 0.06, 1.4), red if (i := int((x + 12.4) / 0.6)) % 2 == 0 else yellow)
    wheel_c = (-8.0, 3.5, 4.6)
    for k in range(48):
        a = 2 * math.pi * k / 48
        L.box('Wheel rim', (wheel_c[0] + math.cos(a) * 4.0, wheel_c[1], wheel_c[2] + math.sin(a) * 4.0), (0.56, 0.12, 0.14), mat('#E8E8E8', 0.4, metal=0.5)).rotation_euler = (0, -a - math.pi / 2, 0)
    L.box('Wheel leg', (wheel_c[0] - 1.4, wheel_c[1] + 0.3, wheel_c[2] / 2), (0.16, 0.16, wheel_c[2] + 0.4), mat('#E8E8E8', 0.4, metal=0.5)).rotation_euler = (0, -0.3, 0)
    L.box('Wheel leg', (wheel_c[0] + 1.4, wheel_c[1] + 0.3, wheel_c[2] / 2), (0.16, 0.16, wheel_c[2] + 0.4), mat('#E8E8E8', 0.4, metal=0.5)).rotation_euler = (0, 0.3, 0)
    for k in range(16):
        a = 2 * math.pi * k / 16
        L.box('Spoke', (wheel_c[0] + math.cos(a) * 2.0, wheel_c[1], wheel_c[2] + math.sin(a) * 2.0), (4.0, 0.08, 0.08), mat('#E8E8E8', 0.4, metal=0.5)).rotation_euler = (0, -a, 0)
        L.box('Gondola', (wheel_c[0] + math.cos(a) * 4.0, wheel_c[1] - 0.4, wheel_c[2] + math.sin(a) * 4.0 - 0.4), (0.6, 0.5, 0.6), red if k % 2 else yellow, bevel=0.15)
    street(rng, pave='#D8CCB8', lamps=(-11.5, 11.6))


def taronga():
    """Taronga Zoo: the timber and stone entry pavilion on Bradleys Head Road, the Sky Safari cable car overhead."""
    rng = random.Random(7)
    timber = tex('#9C7048', var=0.22, scale=3, stretch=(12, 1, 0.3), rough=0.75)
    stone = tex('#A8A094', var=0.14, scale=3, rough=0.9, bump=0.3)
    block(-12.5, -2.0, 0, 3.6, stone, depth=5, name='Entry wall')
    block(DOOR_X + 3.4, 12.5, 0, 3.6, stone, depth=5, name='Entry wall')
    # The entry: a floating timber roof on steel columns over glass ticket windows.
    L.box('Entry roof', (2.0, 0.5, 4.6), (15.0, 5.0, 0.45), timber)
    for k in range(30):
        L.box('Roof batten', (-5.3 + k * 0.5, -1.98, 4.6), (0.08, 0.04, 0.45), mat('#6E4E30', 0.7))
    L.box('Roof fascia', (2.0, -1.95, 4.6), (15.0, 0.1, 0.45), mat('#5C4128', 0.6))
    for x in (-5.0, -1.0, 3.0, 7.6):
        L.cylinder('Column', (x, -1.6, 2.2), 0.1, 4.4, mat('#3A3A38', 0.4, metal=0.6), verts=12)
    for x in (-0.2, 1.8):
        L.box('Ticket window', (x, 0.4, 1.6), (1.6, 0.06, 1.6), glass('#344C5C'))
    door(DOOR_X, w=2.6, h=2.8, frame='#3A3A38', warm='#F2F6E8', strength=0.6)
    plaque(190, 300, 420, 70, mat('#2E4A2E', 0.6))
    words('TARONGA ZOO', 190, 300, 0.6, mat('#F2E7C9', 0.6), font=SANS_HEAVY, y=-0.22, spacing=1.2)
    words('SYDNEY', 190, 336, 0.22, mat('#F2E7C9', 0.6), font=SANS, y=-0.22, spacing=2.2, sign=False)
    # A bronze giraffe on a plinth by the gate.
    bronze = mat('#7E5A38', 0.4, metal=0.7)
    gx = 10.0
    L.box('Plinth', (gx, -1.2, 0.4), (1.6, 1.0, 0.8), stone)
    body = L.sphere('Giraffe body', (gx, -1.2, 2.45), 0.5, bronze)
    body.scale = (1.5, 0.6, 0.8)
    body.rotation_euler = (0, -0.18, 0)
    for dx in (-0.55, 0.5):
        for dy in (-0.14, 0.14):
            L.cylinder('Giraffe leg', (gx + dx, -1.2 + dy, 1.4), 0.07, 1.4 + (0.12 if dx > 0 else 0), bronze, verts=10)
    L.cylinder('Giraffe neck', (gx + 0.95, -1.2, 3.55), 0.13, 1.9, bronze, verts=12, rot=(0, 0.42, 0))
    L.box('Giraffe head', (gx + 1.5, -1.2, 4.45), (0.55, 0.22, 0.24), bronze, bevel=0.1).rotation_euler = (0, 0.35, 0)
    for dy in (-0.06, 0.06):
        L.cylinder('Ossicone', (gx + 1.32, -1.2 + dy, 4.68), 0.03, 0.22, bronze, verts=8)
    L.cylinder('Giraffe tail', (gx - 0.8, -1.2, 2.2), 0.025, 0.7, bronze, verts=6, rot=(0, -0.3, 0))
    # The cable car: a cable across the sky with two gondolas.
    L.cylinder('Cable', (0, 6, 10.5), 0.03, 40, mat('#2A2A2A', 0.4, metal=0.8), rot=(0, math.pi / 2 - 0.08, 0), verts=6)
    for x in (-6.0, 7.0):
        z = 10.5 + x * 0.08 - 1.3
        L.box('Gondola', (x, 6, z), (1.4, 1.2, 1.4), mat('#E2422E', 0.4), bevel=0.25)
        L.box('Gondola glass', (x, 5.38, z + 0.2), (1.1, 0.04, 0.6), glass())
        L.cylinder('Hanger', (x, 6, z + 1.0), 0.03, 0.8, mat('#2A2A2A', 0.4, metal=0.8), verts=6)
    for x in (-10.6, -3.4, 11.4):
        gum_tree(x, 2.6 + rng.uniform(0, 1.0), rng, h=rng.uniform(5.6, 6.4))
    street(rng, pave='#C8C1B4', lamps=(11.6,))


def manly():
    """Manly Beach: the surf club on the beachfront, red and yellow flags, Norfolk pines along South Steyne."""
    rng = random.Random(8)
    cream = tex('#F1E6CF', var=0.05, scale=5, rough=0.7)
    block(-12.5, 12.5, 0, 6.8, cream, depth=6, name='Surf club')
    L.box('Club balcony', (0, -0.9, 3.4), (25, 1.8, 0.2), mat('#E8DCC4', 0.6))
    iron_lace(-12.4, 12.4, 3.5, y=-1.75, h=1.0, colour='#F4F1EA')
    windows(-11.8, 12.0, 5.3, 1.7, 8, frame='#F4F1EA', pane='#3E5E78')
    for x in (-10.0, -6.0, -2.0, 9.0):
        L.box('Roller door', (x, -0.05, 1.4), (3.0, 0.06, 2.8), tex('#C9C3B6', var=0.05, scale=40, stretch=(1, 1, 20), rough=0.6))
    door(DOOR_X, w=2.0, h=2.8, frame='#C73A2E', warm='#FFF2D8', strength=0.6)
    band(-12.5, 12.5, 6.9, 0.3, mat('#C73A2E', 0.5), d=0.4, name='Red cornice')
    plaque(600, 112, 640, 50, mat('#F4F1EA', 0.6), y=-0.25)
    words('MANLY LIFE SAVING CLUB', 600, 112, 0.46, mat('#C73A2E', 0.5), font=SANS_HEAVY, y=-0.3, spacing=1.1)
    for x in (-11.8, 11.6):
        flag_pole(x, -0.9, ['#E0302A', '#F2C230'], h=8.2)
    # Rescue boards and a beach flag pair on the footpath.
    for x, c in ((-4.6, '#F2C230'), (-4.0, '#E0302A'), (-3.4, '#F2C230')):
        surfboard(x, -0.3, c, lean=0.12, h=2.6)
    L.box('Beach flag', (1.5, -1.8, 1.6), (0.6, 0.02, 0.9), mat('#E0302A', 0.8))
    L.box('Beach flag', (1.5, -1.8, 1.15), (0.6, 0.02, 0.0), mat('#F2C230', 0.8))
    L.box('Flag top', (1.5, -1.81, 1.85), (0.6, 0.02, 0.45), mat('#E0302A', 0.8))
    L.box('Flag bottom', (1.5, -1.81, 1.4), (0.6, 0.02, 0.45), mat('#F2C230', 0.8))
    L.cylinder('Flag stick', (1.2, -1.8, 1.0), 0.02, 2.0, mat('#E8E8E8', 0.4), verts=6)
    street(rng, pave='#D9CDB5', pines=(-7.6, 6.2), lamps=(11.0,))


def icc():
    """ICC Sydney at Darling Harbour: a glass hall behind white louvres, and the expo's welcome banner."""
    rng = random.Random(9)
    L.box('Glass hall', (0, 3, 5.0), (25, 6, 10), glass('#4A6C88'))
    for x in [-12.4 + i * 0.6 for i in range(42)]:
        L.box('Louvre', (x, -0.25, 6.4), (0.14, 0.5, 7.0), mat('#F2F2EE', 0.4))
    L.box('Louvre head', (0, -0.3, 10.0), (25.5, 0.7, 0.3), mat('#F2F2EE', 0.4))
    L.box('Mullions', (0, -0.05, 2.9), (25, 0.08, 0.08), mat('#B8BEC4', 0.3, metal=0.8))
    for x in [-12 + i * 2.0 for i in range(13)]:
        L.box('Mullion', (x, -0.05, 1.45), (0.08, 0.08, 2.9), mat('#B8BEC4', 0.3, metal=0.8))
    L.box('Canopy', (DOOR_X, -1.4, 3.4), (8.0, 2.8, 0.25), mat('#E9ECEE', 0.3, metal=0.4))
    door(DOOR_X, w=3.4, h=2.8, frame='#B8BEC4', warm='#F2F6FF', strength=0.8)
    plaque(330, 200, 330, 70, mat('#F2F2EE', 0.4), y=-0.55)
    words('ICC SYDNEY', 330, 200, 0.68, mat('#1E2C3C', 0.5), font=SANS_HEAVY, y=-0.6, spacing=1.05)
    # A tall banner for the expo, in the city's teal.
    L.box('Banner', (-10.4, -0.6, 5.6), (1.6, 0.06, 5.6), mat('#1F8A8A', 0.6))
    old = L.FONT
    L.FONT = SANS_HEAVY
    t = L.text('Banner words', 'GAME\nON', (-10.4, -0.65, 6.6), 0.48, mat('#F4F4EE', 0.5), extrude=0.01)
    t.data.space_line = 0.9
    L.FONT = old
    L.plane('Plaza', (0, -1.0, 0.003), (40, 2.0), tex('#D8D2C8', var=0.05, scale=8, rough=0.7))
    for x in (-5.5, 1.0):
        L.box('Planter', (x, -1.0, 0.4), (2.0, 1.0, 0.8), mat('#C9C2B4', 0.7))
        L.sphere('Shrub', (x, -1.0, 1.1), 0.75, tex('#4E7A3C', var=0.3, scale=8, rough=0.8, bump=0.5)).scale = (1.3, 0.7, 0.7)
    street(rng, pave='#D3CDC2', lamps=())


def fishmarket():
    """Sydney Fish Market at Blackwattle Bay: the wave of the new timber roof over glass, crates of ice, a pelican."""
    rng = random.Random(10)
    L.box('Market glass', (0, 3, 2.6), (25, 6, 5.2), glass('#3E5C70'))
    for x in [-12 + i * 2.0 for i in range(13)]:
        L.box('Mullion', (x, -0.05, 2.6), (0.12, 0.1, 5.2), mat('#3A3A38', 0.4, metal=0.6))
    # The undulating roof: timber battens rising and falling over the hall.
    batten = tex('#B98A58', var=0.2, scale=3, stretch=(1, 10, 1), rough=0.7)
    for i in range(70):
        x = -12.6 + i * 0.36
        z = 6.8 + 1.4 * math.sin(x * 0.42) + 0.6 * math.sin(x * 0.17 + 1.0)
        L.box('Batten', (x, 2.0, z), (0.14, 9.0, 0.32), batten)
        L.box('Batten drop', (x, -2.2, z - 0.6), (0.14, 0.6, 1.3), batten)
    L.box('Roof soffit', (0, 3.0, 5.4), (26, 7, 0.1), mat('#7A5A3C', 0.8))
    door(DOOR_X, w=3.0, h=2.8, frame='#3A3A38', warm='#F4F8FF', strength=0.7)
    plaque(300, 345, 520, 52, mat('#1F4F66', 0.5), y=-0.3)
    words('SYDNEY FISH MARKET', 300, 345, 0.46, mat('#F4F1EA', 0.5), font=SANS_HEAVY, y=-0.36, spacing=1.15)
    # Polystyrene boxes of ice and fish on a trolley, a pelican on a bollard.
    for k in range(6):
        x = -9.6 + (k % 3) * 0.9
        z = 0.25 + (k // 3) * 0.5
        L.box('Fish box', (x, -1.0, z), (0.8, 0.55, 0.45), mat('#F4F4F2', 0.8))
    for k in range(3):
        L.box('Ice', (-9.6 + k * 0.9, -1.0, 1.0), (0.7, 0.45, 0.08), mat('#DCEFF4', 0.15, coat=0.6))
    pelican(-4.6, -1.4, 0.9)
    pelican(10.8, -1.6, 1.0)
    water(16, 80, z=-0.6, colour='#2A7FA0')
    street(rng, pave='#CFC9BE', lamps=(-12.0, 12.0))


def newtown():
    """King Street, Newtown: Victorian shopfronts under verandas, painted terraces and a big mural on a side wall."""
    rng = random.Random(11)
    shops = ((-12.5, -7.0, '#E1B44C'), (-7.0, -2.4, '#3C6E8E'), (-2.4, 2.4, '#C9573E'), (2.4, 7.4, '#E9E1D0'), (7.4, 12.5, '#5C7A4A'))
    names = ('VINYL & CO', 'GOOD THAI', '', 'KING ST', 'BOOKS')
    for (x0, x1, c), nm in zip(shops, names):
        h = rng.uniform(7.2, 8.4)
        block(x0, x1, 0, h, tex(c, var=0.08, scale=6, rough=0.8), name='Shop')
        band(x0, x1, h - 0.6, 0.9, tex(c, var=0.08, scale=6, rough=0.8), d=0.25, name='Parapet')
        L.box('Parapet pediment', ((x0 + x1) / 2, -0.12, h + 0.35), (1.6, 0.25, 0.7), tex(c, var=0.08, scale=6, rough=0.8))
        if abs((x0 + x1) / 2) > 1.0:
            windows(x0 + 0.4, x1 - 0.4, 5.4, 1.8, 2, frame='#F4EFE4', pane='#3A4A55', arch=True)
        if abs((x0 + x1) / 2 - DOOR_X) > 1.0:
            L.box('Shop window', ((x0 + x1) / 2 - 0.6, -0.06, 1.6), (x1 - x0 - 2.4, 0.06, 2.4), glass('#2E3A40'))
            L.box('Shop door', (x1 - 0.9, -0.05, 1.35), (1.0, 0.08, 2.7), mat('#2A2A2A', 0.5))
        if nm:
            old = L.FONT
            L.FONT = BOOK
            L.text('Shop name', nm, ((x0 + x1) / 2, -2.42, 3.15), 0.26, mat('#F4EFE4', 0.5), extrude=0.01)
            L.FONT = old
    door(DOOR_X, w=1.8, h=2.7, frame='#2A2A2A', warm='#FFE3B8', strength=0.8)
    veranda(-12.5, 12.5, 3.4, depth=2.4, roof='#5D6A6E', posts='#2A2A2A')
    # The painted fascia carries the street's name like the old shop signs.
    plaque(330, 296, 440, 44, mat('#2A2A2A', 0.6), y=-2.46)
    words('KING STREET  NEWTOWN', 330, 296, 0.36, mat('#F2C230', 0.5), font=SANS_HEAVY, y=-2.5, spacing=1.15)
    # The mural on the middle shop's upper wall: warm, loose shapes of colour.
    for k, c in enumerate(('#1E4E6E', '#2F8FBF', '#7CC4D8', '#F2C230', '#E9824A')):
        L.box('Mural band', (0, -0.04 - k * 0.002, 4.1 + k * 0.7), (4.8, 0.02, 0.7), mat(c, 0.85))
    L.cylinder('Mural sun', (0, -0.06, 5.6), 1.1, 0.02, mat('#F7E7B0', 0.85), rot=(math.pi / 2, 0, 0))
    for k in range(5):
        L.box('Mural wave', (-1.8 + k * 0.9, -0.07, 4.45), (0.7, 0.02, 0.14), mat('#F4F1EA', 0.85)).rotation_euler = (0, 0.3 if k % 2 else -0.3, 0)
    bike(-9.6, -2.0, '#2F8FBF')
    bin_(11.6, -0.6)
    street(rng, pave='#BDB6AA', lamps=())


def studio():
    """Surry Hills Studio: an old brick warehouse on a back street, black steel windows, a roller door and terraces."""
    rng = random.Random(12)
    brick = tex('#9A4B34', var=0.12, scale=14, rough=0.9, bump=0.15)
    block(-12.5, 7.6, 0, 9.0, brick, name='Warehouse')
    for z in (3.4, 5.7, 7.1):
        band(-12.5, 7.6, z, 0.18, tex('#C9B79A', var=0.05, scale=6, rough=0.8), d=0.2, name='Header')
    for z in (4.55, 8.3):
        for x in (-10.5, -6.5, -2.5, 1.5, 5.4):
            L.box('Steel window', (x, -0.06, z), (2.6, 0.06, 1.8), mat('#1A1A1A', 0.4, metal=0.5))
            L.box('Steel glass', (x, -0.09, z), (2.4, 0.03, 1.6), glass('#3A4E5E'))
            for k in range(1, 4):
                L.box('Muntin', (x - 1.3 + k * 0.65, -0.11, z), (0.04, 0.02, 1.6), mat('#1A1A1A', 0.4))
            L.box('Muntin', (x, -0.11, z), (2.4, 0.02, 0.04), mat('#1A1A1A', 0.4))
    L.box('Roller door', (-6.6, -0.05, 1.6), (4.2, 0.06, 3.2), tex('#2C2C2C', var=0.05, scale=40, stretch=(1, 1, 20), rough=0.6))
    door(DOOR_X, w=1.8, h=2.8, frame='#1A1A1A', warm='#FFE2B0', strength=0.8)
    L.box('Door lamp', (DOOR_X, -0.25, 3.2), (0.3, 0.3, 0.3), mat('#1A1A1A', 0.4, metal=0.5))
    # The name stencil-painted across the brick in white.
    words('SURRY HILLS STUDIO', 230, 168, 0.62, mat('#EDE8DE', 0.85), font=CONDENSED, y=-0.04, extrude=0.002, spacing=1.25)
    words('EST. 1912  ·  PRODUCTION  ·  STREAMING', 230, 220, 0.22, mat('#EDE8DE', 0.85), font=SANS, y=-0.04, extrude=0.002, spacing=1.6, sign=False)
    # A Victorian terrace pair on the right with iron-lace balconies.
    block(7.6, 12.5, 0, 7.4, tex('#E8DCC8', var=0.06, scale=5, rough=0.75), name='Terrace')
    iron_lace(7.7, 12.4, 3.5, y=-1.1, h=1.0)
    L.box('Terrace roof', (10.05, 0.4, 7.6), (5.0, 1.0, 0.4), mat('#5D6A6E', 0.6))
    windows(8.0, 12.2, 5.2, 1.8, 2, frame='#F4EFE4', pane='#3A4A55')
    windows(8.0, 12.2, 1.5, 2.0, 2, frame='#F4EFE4', pane='#3A4A55')
    for x in (-11.4,):
        L.box('Downpipe', (x, -0.1, 4.5), (0.12, 0.12, 9), mat('#4A4A48', 0.5, metal=0.5))
    bike(-1.5, -1.0, '#E2B657')
    street(rng, pave='#BEB7AB', lamps=(11.6,))


def scg():
    """The Sydney Cricket Ground: the members' gates in sandstone and iron, the green-roofed stands and a light tower."""
    rng = random.Random(13)
    stone = sandstone('#D2AC76')
    # The stands behind: cream with green copper roofs and white iron lace (the old Members and Ladies stands).
    L.box('Stand', (-2, 5, 3.2), (30, 4, 6.4), tex('#EDE3CE', var=0.05, scale=5, rough=0.7))
    for x in [-14 + i * 2 for i in range(15)]:
        L.box('Stand arch', (x, 2.95, 4.6), (1.4, 0.1, 1.6), mat('#35302A', 0.8))
    lace_m = mat('#F4F1EA', 0.5)
    for x in [-16 + i * 0.25 for i in range(120)]:
        L.box('Stand lace', (x, 2.9, 6.1), (0.03, 0.03, 0.5), lace_m)
    V.mesh_from('Stand roof', [(-17, 2.6, 6.4), (13, 2.6, 6.4), (13, 7, 7.6), (-17, 7, 7.6)], [(0, 1, 2, 3)], mat('#5C9A7E', 0.5, metal=0.3))
    L.box('Clock tower', (-6, 4, 8.0), (2.0, 2.0, 2.4), tex('#EDE3CE', var=0.05, scale=5, rough=0.7))
    L.lathe('Clock spire', [(0, 0), (1.3, 0), (0, 1.8)], (-6, 4, 9.2), mat('#5C9A7E', 0.5, metal=0.3), steps=4)
    L.cylinder('Clock face', (-6, 2.98, 8.1), 0.55, 0.05, mat('#F4F1EA', 0.4), rot=(math.pi / 2, 0, 0))
    # A light tower on the right.
    L.box('Light mast', (10.8, 6, 4.5), (0.5, 0.5, 9), mat('#BFC4C8', 0.4, metal=0.6))
    L.box('Light head', (10.8, 5.7, 9.4), (3.2, 0.5, 1.8), mat('#E8ECEE', 0.3, metal=0.4))
    for k in range(12):
        L.box('Lamp', (9.6 + (k % 4) * 0.8, 5.42, 8.9 + (k // 4) * 0.5), (0.5, 0.1, 0.35), mat('#FFFFFF', 0.2))
    # The gates: sandstone piers, iron gates, a sandstone arch with the name.
    for x0, x1 in ((-12.5, -1.4), (DOOR_X + 2.6, 12.5)):
        block(x0, x1, 0, 3.4, stone, depth=1.0, name='Boundary wall')
        courses(x0, x1, 0, 3.4, step=0.45)
    for x in (-1.0, DOOR_X - 2.4, DOOR_X + 2.4):
        L.box('Gate pier', (x, 0.0, 2.4), (1.0, 1.1, 4.8), stone)
        L.lathe('Pier finial', [(0, 0), (0.45, 0), (0.3, 0.3), (0.12, 0.7), (0, 0.8)], (x, 0.0, 4.8), stone)
    L.box('Gate arch', (DOOR_X, 0.0, 5.0), (5.8, 0.9, 1.0), stone)
    plaque(820, 229, 300, 34, mat('#2F5E46', 0.5), y=-0.47)
    words('SYDNEY CRICKET GROUND', 820, 229, 0.3, mat('#F2E8D0', 0.5), font=BOOK, y=-0.53, spacing=1.15)
    for x in (DOOR_X - 1.1, DOOR_X + 1.1):
        L.box('Gate', (x, 0.3, 1.6), (2.0, 0.05, 3.0), mat('#2F5E46', 0.45, metal=0.5))
        for k in range(10):
            L.box('Gate bar', (x - 0.9 + k * 0.2, 0.26, 1.6), (0.03, 0.03, 3.0), mat('#1E3A2A', 0.45, metal=0.5))
    L.box('Turnstile booth', (-1.0 - 1.6, -0.5, 1.2), (1.6, 1.0, 2.4), mat('#2F5E46', 0.5), bevel=0.05)
    for x in (-11.5, -9.0):
        plane_tree(x, -1.7, rng, h=7.6)
    street(rng, pave='#C8C1B4', lamps=(12.0,))


def bondi():
    """Bondi Beach: the cream Bondi Pavilion with its arches and terracotta roof, pines and boards on the promenade."""
    rng = random.Random(14)
    cream = tex('#F0E2C4', var=0.06, scale=5, rough=0.75)
    terracotta = tex('#C2643E', var=0.12, scale=18, stretch=(1, 4, 1), rough=0.7)
    block(-12.5, 12.5, 0, 4.4, cream, depth=8, name='Pavilion')
    block(-4.0, 12.5, 4.4, 7.4, cream, y=1.0, depth=6, name='Pavilion upper')
    for x in [-11.4 + i * 2.2 for i in range(11)]:
        if abs(x - DOOR_X) < 1.2:
            continue
        L.box('Arch void', (x, -0.02, 1.2), (1.6, 0.06, 2.4), mat('#4A3A2C', 0.8))
        L.cylinder('Arch head', (x, -0.02, 2.4), 0.8, 0.06, mat('#4A3A2C', 0.8), rot=(math.pi / 2, 0, 0), verts=24)
    band(-12.5, 12.5, 4.4, 0.3, tex('#E6D3AE', var=0.05, scale=5, rough=0.7), d=0.5, name='Cornice')
    V.mesh_from('Roof tiles', [(-12.8, -0.3, 4.6), (12.8, -0.3, 4.6), (12.8, 1.2, 5.6), (-12.8, 1.2, 5.6)], [(0, 1, 2, 3)], terracotta)
    V.mesh_from('Upper roof', [(-4.3, 0.8, 7.5), (12.8, 0.8, 7.5), (12.8, 3.4, 8.9), (-4.3, 3.4, 8.9)], [(0, 1, 2, 3)], terracotta)
    windows(-3.4, 12.0, 6.2, 1.4, 6, frame='#F4EFE4', pane='#46667E', arch=True, y=0.95)
    door(DOOR_X, w=1.8, h=2.8, frame='#6A4A2E', warm='#FFE8C4', strength=0.7)
    words('BONDI PAVILION', 330, 282, 0.56, mat('#7A4A2E', 0.6), font=SERIF, y=-0.04, spacing=1.15)
    # The clock and the flagpole on the parapet.
    for x, c in ((-1.8, '#2F8FBF'), (-1.2, '#F4F1EA'), (-0.6, '#E2422E'), (10.4, '#F2C230')):
        surfboard(x, -0.25, c, lean=0.1, h=2.1)
    street(rng, pave='#E1D6BF', pines=(-11.9, 11.6), lamps=(2.2,))


def icebergs():
    """Bondi Icebergs: the white club on the southern headland, its blue name, and the ocean behind on the left."""
    rng = random.Random(15)
    water(4, 120, z=-1.6, colour='#1F7FB0', chop=0.3)
    white = tex('#F6F4EF', var=0.03, scale=5, rough=0.6)
    block(-3.5, 12.5, 0, 7.6, white, depth=7, name='Club')
    block(-3.5, 12.5, 7.6, 9.0, white, y=1.2, depth=5, name='Upper')
    L.box('Glass band', (4.5, -0.05, 4.7), (15.0, 0.06, 1.8), glass('#3E6E8E'))
    for x in [-3.0 + i * 1.5 for i in range(11)]:
        L.box('Mullion', (x, -0.08, 4.7), (0.08, 0.04, 1.8), mat('#E8E8E6', 0.4))
    L.box('Balcony', (4.5, -0.8, 3.7), (16.0, 1.6, 0.18), white)
    L.box('Balcony glass', (4.5, -1.58, 4.25), (16.0, 0.04, 1.0), mat('#A9D2E4', 0.05, coat=1.0))
    door(DOOR_X, w=2.0, h=2.8, frame='#1E6F9E', warm='#F2FAFF', strength=0.6)
    L.box('Blue panel', (DOOR_X, -0.1, 3.4), (5.0, 0.12, 0.5), mat('#1E6F9E', 0.5))
    words('BONDI ICEBERGS', 820, 150, 0.62, mat('#1E6F9E', 0.5), font=SANS_HEAVY, y=-0.12, spacing=1.15)
    words('SWIMMING CLUB  ·  1929', 820, 186, 0.22, mat('#1E6F9E', 0.5), font=SANS, y=-0.12, spacing=2.0, sign=False)
    # The rail along the cliff walk on the left, with the sea beyond.
    for x in [-12.4 + i * 0.4 for i in range(23)]:
        L.box('Cliff rail post', (x, 0.4, 0.55), (0.05, 0.05, 1.1), mat('#E8E8E6', 0.4, metal=0.5))
    L.box('Cliff rail', (-8.0, 0.4, 1.1), (9.0, 0.06, 0.06), mat('#E8E8E6', 0.4, metal=0.5))
    L.plane('Cliff walk', (-8.0, 0.3, 0.003), (9.0, 2.0), tex('#CFC4B0', var=0.08, scale=6, rough=0.9))
    for k in range(5):
        L.box('Wave line', (rng.uniform(-14, -6), rng.uniform(20, 70), -1.55), (rng.uniform(3, 6), 0.3, 0.02), mat('#F4F8FA', 0.4))
    street(rng, pave='#D6CFC2', lamps=(-4.4, 11.6))


def ivy():
    """The Ivy on George Street: a tall sandstone and glass front with planting spilling from every terrace."""
    rng = random.Random(16)
    stone = sandstone('#D9BC8E')
    block(-12.5, 12.5, 0, 10.5, stone, depth=8, name='Ivy block')
    courses(-12.5, 12.5, 0, 10.5, step=0.7, h='#BFA172')
    for z in (4.4, 7.6):
        L.box('Terrace glass', (0, -0.05, z + 1.2), (24, 0.06, 2.2), glass('#2E3E4C'))
        L.box('Terrace slab', (0, -0.6, z), (25, 1.2, 0.22), stone)
        for k in range(40):
            L.sphere('Trailing plant', (rng.uniform(-12, 12), -1.1, z - rng.uniform(0, 0.7)), rng.uniform(0.2, 0.42), tex('#3E6E36', var=0.35, scale=9, rough=0.8, bump=0.5), ico=True, subdiv=2)
    for x in (-9.6, 9.8):
        L.box('Shop glass', (x, -0.05, 1.7), (3.4, 0.06, 3.0), glass('#2A3440'))
    L.box('Door surround', (DOOR_X, -0.1, 1.9), (3.8, 0.16, 3.8), mat('#1C1C1C', 0.35, metal=0.3))
    door(DOOR_X, w=2.2, h=3.0, frame='#B79A5B', warm='#FFD9A8', strength=1.0)
    L.box('Canopy', (DOOR_X, -1.3, 3.9), (4.2, 2.6, 0.14), mat('#1C1C1C', 0.35, metal=0.3))
    plaque(330, 345, 300, 60, mat('#1C1C1C', 0.35, metal=0.3), y=-0.12)
    words('THE IVY', 330, 345, 0.62, mat('#D9B86A', 0.3, metal=0.8), font=SERIF, y=-0.18, spacing=1.3)
    words('330 GEORGE STREET', 820, 368, 0.18, mat('#B79A5B', 0.3, metal=1.0), font=SANS, y=-0.2, spacing=2.0, sign=False)
    for x in (DOOR_X - 2.6, DOOR_X + 2.6):
        L.cylinder('Planter', (x, -1.0, 0.45), 0.42, 0.9, mat('#2A2A2A', 0.4), verts=24)
        L.lathe('Topiary cone', [(0, 0), (0.45, 0), (0, 1.8)], (x, -1.0, 0.9), tex('#2F5B33', var=0.3, scale=10, rough=0.8, bump=0.5))
    street(rng, pave='#C9C2B6', lamps=(-11.4,))


def theatre():
    """The State Theatre on Market Street: an ornate gothic front, the vertical blade sign and the marquee."""
    rng = random.Random(17)
    stone = tex('#E2CFAE', var=0.06, scale=5, rough=0.75)
    block(-12.5, 12.5, 0, 10.5, stone, depth=8, name='Theatre')
    for x in (-11.8, -7.8, -3.8, 0.2, 8.6, 11.8):
        L.box('Pier', (x, -0.15, 5.2), (0.5, 0.3, 10.4), tex('#D7C29E', var=0.06, scale=5, rough=0.75))
        L.lathe('Pinnacle', [(0, 0), (0.28, 0), (0, 1.0)], (x, -0.15, 10.4), stone, steps=4)
    for x in (-9.8, -5.8, -1.8, 10.2):
        L.box('Gothic window', (x, -0.05, 6.6), (2.2, 0.06, 4.2), glass('#3A3E4A'))
        V.mesh_from('Gothic head', [(x - 1.1, -0.05, 8.7), (x + 1.1, -0.05, 8.7), (x, -0.05, 9.9)], [(0, 1, 2)], glass('#3A3E4A'))
        for k in (-0.55, 0.55):
            L.box('Tracery', (x + k, -0.09, 6.6), (0.06, 0.03, 4.2), stone)
    # The marquee: red with gold edging, a soft glow underneath; the doors.
    L.box('Marquee', (2.0, -1.4, 3.6), (14, 2.8, 0.9), mat('#9E1E2C', 0.5))
    band(-5.0, 9.0, 3.15, 0.08, mat('#D9B05A', 0.3, metal=1.0), y=-2.82, d=0.06, name='Marquee edge')
    band(-5.0, 9.0, 4.05, 0.08, mat('#D9B05A', 0.3, metal=1.0), y=-2.82, d=0.06, name='Marquee edge')
    L.box('Marquee soffit', (2.0, -1.4, 3.13), (13.8, 2.6, 0.04), glow('#FFE2B0', 1.4))
    for x in (-2.0, 1.4):
        L.box('Glass door', (x, -0.06, 1.4), (2.6, 0.06, 2.8), glow('#FFD9A8', 0.6))
    door(DOOR_X, w=2.6, h=2.8, frame='#D9B05A', warm='#FFD9A8', strength=0.9)
    words('STATE THEATRE', 700, 290, 0.5, mat('#F6E3B0', 0.4), font=SERIF, y=-2.86, spacing=1.2)
    # The vertical blade sign: STATE in red, with gold bulbs.
    L.box('Blade', (6.2, -1.2, 7.2), (0.4, 2.4, 6.2), mat('#9E1E2C', 0.5))
    old = L.FONT
    L.FONT = SANS_HEAVY
    t = L.text('Blade words', 'S\nT\nA\nT\nE', (6.2, -2.42, 7.2), 0.95, mat('#F6E3B0', 0.4), extrude=0.02)
    t.data.space_line = 0.75
    L.FONT = old
    for k in range(14):
        L.sphere('Blade bulb', (6.2, -2.42, 4.4 + k * 0.42), 0.06, glow('#FFE8A8', 5))
    street(rng, pave='#C9C2B6', lamps=(-12.0,))


def rosebay():
    """Rose Bay: the marina office on the jetty, a seaplane moored behind, and the harbour bay beyond."""
    rng = random.Random(18)
    water(1.2, 120, z=-0.5, colour='#2A86B8', chop=0.22)
    wood = tex('#8A6A4C', var=0.25, scale=4, stretch=(0.2, 3, 1), rough=0.8)
    L.plane('Jetty', (0, 0.2, 0.002), (40, 3.0), wood)
    # The weatherboard marina office: white boards, blue trim, a hipped roof.
    white = tex('#F4F1EA', var=0.04, scale=40, stretch=(1, 1, 14), rough=0.6)
    block(-2.4, 8.6, 0, 4.2, white, y=0.6, depth=5, name='Office')
    V.mesh_from('Office roof', [(-2.8, 0.2, 4.2), (9.0, 0.2, 4.2), (9.0, 6.0, 4.2), (-2.8, 6.0, 4.2), (0.6, 3.1, 6.2), (5.6, 3.1, 6.2)],
                [(0, 1, 5, 4), (3, 2, 5, 4), (0, 4, 3), (1, 2, 5)], mat('#2F5E86', 0.5))
    windows(-1.8, 2.6, 2.2, 1.5, 2, frame='#2F5E86', pane='#2E4A63', y=0.55)
    windows(6.4, 8.2, 2.2, 1.5, 1, frame='#2F5E86', pane='#2E4A63', y=0.55)
    door(DOOR_X, w=1.6, h=2.6, frame='#2F5E86', warm='#FFF2DC', strength=0.5)
    L.box('Door step', (DOOR_X, 0.1, 0.05), (2.2, 1.0, 0.1), wood)
    plaque(820, 228, 380, 50, mat('#2F5E86', 0.5), y=0.35)
    words('ROSE BAY MARINA', 820, 228, 0.44, mat('#F4F1EA', 0.5), font=SANS_HEAVY, y=0.3, spacing=1.2)
    # A seaplane on floats behind, left; masts on the right.
    sx, sy = -8.0, 9.0
    L.box('Float', (sx, sy - 1.2, 0.0), (5.0, 0.5, 0.5), mat('#E9E6DE', 0.4), bevel=0.2)
    L.box('Float', (sx, sy + 1.2, 0.0), (5.0, 0.5, 0.5), mat('#E9E6DE', 0.4), bevel=0.2)
    L.box('Fuselage', (sx, sy, 1.7), (6.5, 1.2, 1.3), mat('#F4F1EA', 0.3, coat=0.6), bevel=0.4)
    L.box('Fuselage stripe', (sx, sy - 0.61, 1.6), (6.5, 0.02, 0.22), mat('#C73A2E', 0.4))
    L.box('Cockpit glass', (sx + 2.2, sy - 0.62, 2.0), (1.2, 0.02, 0.5), glass())
    L.box('Wing', (sx + 0.8, sy, 2.45), (1.2, 6.0, 0.12), mat('#F4F1EA', 0.3))
    L.box('Tail', (sx - 3.4, sy, 2.7), (1.0, 0.12, 1.4), mat('#C73A2E', 0.4))
    L.box('Prop hub', (sx + 3.35, sy, 1.75), (0.3, 0.3, 0.3), mat('#2A2A2A', 0.4))
    for x in (-12.0, -5.0, 11.0):
        L.cylinder('Pile', (x, -1.2, 0.0), 0.15, 2.0, tex('#6B5A48', var=0.3, scale=6, rough=0.9), verts=12)
    L.box('Life ring board', (-4.0, 0.5, 1.2), (0.9, 0.08, 1.2), mat('#F4F1EA', 0.5))
    L.cylinder('Life ring', (-4.0, 0.44, 1.2), 0.36, 0.08, mat('#E2622E', 0.5), rot=(math.pi / 2, 0, 0))
    pelican(-12.0, -1.2, 1.0)
    street(rng, pave='#C9C2B6', lamps=(11.2,), pavement=False)
    L.plane('Seawall walk', (0, (KERB_Y - 1.2) / 2, 0.001), (40, -KERB_Y - 1.2), tex('#CFC6B6', var=0.06, scale=7, rough=0.85))


def airport():
    """Sydney Airport: the international terminal's departures kerb, a glass wall under a long steel canopy."""
    rng = random.Random(19)
    L.box('Terminal glass', (0, 3, 5.0), (25, 6, 10), glass('#4E7090'))
    for x in [-12 + i * 1.5 for i in range(17)]:
        L.box('Mullion', (x, -0.04, 5.0), (0.1, 0.08, 10), mat('#B8BEC4', 0.3, metal=0.8))
    for z in (3.2, 6.4):
        L.box('Transom', (0, -0.04, z), (25, 0.08, 0.1), mat('#B8BEC4', 0.3, metal=0.8))
    L.box('Canopy', (0, -1.9, 4.6), (26, 4.0, 0.3), mat('#E6EAEC', 0.3, metal=0.4))
    for x in (-9.0, -1.0, 7.0):
        L.cylinder('Canopy column', (x, -3.6, 2.3), 0.16, 4.6, mat('#B8BEC4', 0.3, metal=0.8), verts=16)
    door(DOOR_X, w=3.6, h=2.8, frame='#B8BEC4', warm='#F4F8FF', strength=0.8)
    for x in (DOOR_X - 5, DOOR_X + 5, -5.0):
        door(x, w=2.6, h=2.8, frame='#B8BEC4', warm='#F4F8FF', strength=0.6, name='Side door')
    plaque(380, 212, 620, 56, mat('#1E3A5C', 0.5), y=-3.95)
    words('SYDNEY AIRPORT', 380, 212, 0.52, mat('#F4F6F8', 0.5), font=SANS_HEAVY, y=-4.0, spacing=1.15)
    L.box('Departures board', (DOOR_X, -3.9, 4.15), (5.0, 0.08, 0.5), mat('#F2C230', 0.5))
    old = L.FONT
    L.FONT = SANS_HEAVY
    L.text('Departures', 'DEPARTURES  T1', (DOOR_X, -3.95, 4.15), 0.28, mat('#1E2A3A', 0.5), extrude=0.01)
    L.FONT = old
    for x in (-11.0, -10.3):
        L.box('Trolley', (x, -1.0, 0.45), (0.6, 1.0, 0.7), mat('#B8BEC4', 0.4, metal=0.7))
    street(rng, pave='#CFCAC0', lamps=())


FRONTS = {
    'sy-opera': opera, 'sy-bridge': bridge, 'sy-quay': quay, 'sy-rocks': rocks, 'sy-botanic': botanic,
    'sy-luna': luna, 'sy-taronga': taronga, 'sy-manly': manly, 'sy-icc': icc, 'sy-fishmarket': fishmarket,
    'sy-newtown': newtown, 'sy-studio': studio, 'sy-scg': scg, 'sy-bondi': bondi, 'sy-icebergs': icebergs,
    'sy-ivy': ivy, 'sy-theatre': theatre, 'sy-rosebay': rosebay, 'sy-airport': airport,
}


def render(name, preview):
    global _current
    _current = name
    _mats.clear()
    s = setup()
    FRONTS[name]()
    s.cycles.samples = int(os.environ.get('SAMPLES', '24' if preview else '96'))
    if preview:
        s.render.resolution_percentage = 50
    png = os.path.join(WORK, f'{name}.png')
    img = L.render(png)
    img = L.bloom(img, threshold=0.9, radius=10, strength=0.3)
    from PIL import Image
    import numpy as np
    out = Image.fromarray((np.clip(img[..., :3], 0, 1) * 255 + .5).astype(np.uint8))
    if preview:
        out.save(os.path.join(WORK, f'{name}-preview.jpg'), quality=86)
    else:
        out.save(os.path.join(OUT, f'{name}.jpg'), quality=88, optimize=True)
    boxes = os.path.join(OUT if not preview else WORK, 'sign-boxes.json')
    try:
        with open(boxes) as f:
            all_boxes = json.load(f)
    except (OSError, ValueError):
        all_boxes = {}
    all_boxes[name] = SIGN_BOXES.get(name)
    with open(boxes, 'w') as f:
        json.dump(all_boxes, f, indent=1, sort_keys=True)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    names = list(FRONTS) if args == ['all'] else args
    for n in names:
        render(n, '--preview' in sys.argv)
