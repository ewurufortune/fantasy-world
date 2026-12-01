"""More corners for the yacht, the jet, home, the precinct, the courthouse and each city's landmarks, built and
rendered in Blender (bpy 4.2+/5.x, Cycles) with the same camera and layer export as place_rooms.py.

  python scripts/blender/venue_rooms.py <room> [--preview]       # one room
  python scripts/blender/venue_rooms.py all                       # every room below
  python scripts/blender/venue_rooms.py yacht                     # every room whose name starts with yacht-

These rooms are rendered at half size (PCT=50 by default) and saved as palette PNGs so they stay small: the tiles
show them small, and the layer boxes are still in 1920 x 1080 units. Register them afterwards with
  WORK=/tmp/velour-render python3 scripts/blender/add_place_rooms.py <room> ...
A spot at depth d metres has feet at 500 + 2304 / d px; world x at depth d is 960 + 1707 * x / d px across.
"""
import math
import os
import random
import sys

os.environ.setdefault('PCT', '50')
sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import velour_lib as L  # noqa: E402
import velour_rooms as V  # noqa: E402
import place_rooms as P  # noqa: E402
from place_rooms import texture, font, materials, plant, floor_lamp, chair, stool, pendant, ceiling, framed_record, guitar  # noqa: E402,F401

WORK = V.WORK
WARM = P.WARM
PINK = P.PINK
DAY = (1.0, 0.96, 0.9)
COOL = (0.75, 0.85, 1.0)


# ---------------------------------------------------------------- skies, water, ground

def gradient(im, d, stops):
    """Vertical gradient through (t, (r, g, b)) stops."""
    w, h = im.size
    for y in range(h):
        t = y / max(1, h - 1)
        for (t0, c0), (t1, c1) in zip(stops, stops[1:]):
            if t0 <= t <= t1:
                k = (t - t0) / max(1e-6, t1 - t0)
                d.line([(0, y), (w, y)], fill=tuple(int(a + (b - a) * k) for a, b in zip(c0, c1)) + (255,))
                break


def clouds(im, d, n=9, seed=1, color=(255, 255, 255), alpha=150, band=(0.2, 0.75)):
    from PIL import Image, ImageDraw, ImageFilter
    w, h = im.size
    rng = random.Random(seed)
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    for _ in range(n):
        cx, cy = rng.randint(0, w), rng.randint(int(h * band[0]), int(h * band[1]))
        for _k in range(7):
            rx, ry = rng.randint(w // 30, w // 12), rng.randint(h // 40, h // 18)
            ox, oy = rng.randint(-w // 14, w // 14), rng.randint(-h // 50, h // 50)
            ld.ellipse([cx + ox - rx, cy + oy - ry, cx + ox + rx, cy + oy + ry], fill=color + (alpha,))
    im.alpha_composite(layer.filter(ImageFilter.GaussianBlur(w / 220)))


SKIES = {
    'day': [(0, (70, 130, 215)), (0.75, (150, 195, 240)), (1, (225, 236, 245))],
    'golden': [(0, (80, 110, 175)), (0.55, (240, 170, 120)), (0.85, (255, 205, 140)), (1, (255, 230, 180))],
    'sunset': [(0, (50, 50, 110)), (0.5, (200, 100, 120)), (0.8, (255, 150, 90)), (1, (255, 200, 120))],
    'sunrise': [(0, (110, 140, 200)), (0.55, (240, 190, 190)), (0.85, (255, 210, 160)), (1, (255, 235, 200))],
    'dusk': [(0, (25, 30, 75)), (0.6, (110, 70, 130)), (0.9, (230, 120, 110)), (1, (255, 170, 120))],
    'night': [(0, (5, 7, 22)), (0.7, (20, 22, 55)), (1, (45, 40, 85))],
}


def sky(name, kind, coll, y=150, sun=None, cloud=0, seed=1, strength=1.0, extra=None):
    """A far sky card: a gradient (SKIES), clouds, a sun or moon disc at (u, v) in 0-1, and an optional drawing."""
    def draw(im, d):
        gradient(im, d, SKIES[kind])
        if kind == 'night':
            rng = random.Random(seed)
            for _ in range(260):
                x, yy = rng.randint(0, im.size[0]), rng.randint(0, int(im.size[1] * .8))
                d.point((x, yy), fill=(255, 255, 255, rng.randint(90, 230)))
        if cloud:
            clouds(im, d, n=cloud, seed=seed, color=(255, 255, 255) if kind == 'day' else (255, 210, 190), alpha=170 if kind == 'day' else 120)
        if sun:
            u, v, r, c = sun
            from PIL import Image, ImageDraw, ImageFilter
            g = Image.new('RGBA', im.size, (0, 0, 0, 0))
            gd = ImageDraw.Draw(g)
            cx, cy = u * im.size[0], v * im.size[1]
            gd.ellipse([cx - r * 4, cy - r * 4, cx + r * 4, cy + r * 4], fill=c + (70,))
            g = g.filter(ImageFilter.GaussianBlur(r * 1.6))
            im.alpha_composite(g)
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 250, 235, 255))
        if extra:
            extra(im, d)
    path = texture(f'sky-{name}', 2048, 768, draw)
    h = 1.35 + 0.293 * y + 2
    width = 1.2 * y * 1.2
    return L.wall(name, (0, y, h / 2 - 1.5), (width, h + 3), L.image_mat(name, path, emit_strength=strength, rough=1), coll=coll)


def bump(m, scale=6.0, strength=0.2, detail=4.0, coords='Object'):
    n, l, p = L.nodes(m)
    tc = n.new('ShaderNodeTexCoord')
    nz = n.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale
    nz.inputs['Detail'].default_value = detail
    b = n.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength
    l.new(tc.outputs[coords], nz.inputs['Vector'])
    l.new(nz.outputs['Fac'], b.inputs['Height'])
    l.new(b.outputs['Normal'], p.inputs['Normal'])
    return m


def water(name, color=(0.02, 0.08, 0.14), rough=0.06, waves=0.12, scale=1.2):
    return bump(L.mat(name, color, rough=rough, spec=0.6), scale=scale, strength=waves, detail=3)


def sea(name, coll, color=(0.02, 0.08, 0.14), y0=4.0, rough=0.06, waves=0.12):
    return L.plane(name, (0, y0 + 200, -0.02), (600, 400), water(name, color, rough, waves), coll=coll)


def noise_color(m, c1, c2, scale=3.0):
    n, l, p = L.nodes(m)
    tc = n.new('ShaderNodeTexCoord')
    nz = n.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale
    nz.inputs['Detail'].default_value = 6
    r = n.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (*c1, 1)
    r.color_ramp.elements[1].color = (*c2, 1)
    l.new(tc.outputs['Object'], nz.inputs['Vector'])
    l.new(nz.outputs['Fac'], r.inputs['Fac'])
    l.new(r.outputs['Color'], p.inputs['Base Color'])
    return m


def sand(name, color=(0.62, 0.48, 0.32)):
    m = L.mat(name, color, rough=0.9)
    noise_color(m, tuple(c * 0.85 for c in color), tuple(min(1, c * 1.1) for c in color), scale=8)
    return bump(m, scale=14, strength=0.15)


def grass(name):
    m = L.mat(name, (0.08, 0.2, 0.05), rough=0.9)
    noise_color(m, (0.05, 0.14, 0.03), (0.13, 0.27, 0.06), scale=5)
    return bump(m, scale=40, strength=0.3)


def bricks(name, c1, c2, mortar, scale=4.0, width=0.5, height=0.25, rough=0.6, coat=0.0, offset=0.5):
    """Planks, tiles or bricks from the brick texture (object space)."""
    m = L.mat(name, c1, rough=rough, coat=coat)
    n, l, p = L.nodes(m)
    br = n.new('ShaderNodeTexBrick')
    br.offset = offset
    br.inputs['Color1'].default_value = (*c1, 1)
    br.inputs['Color2'].default_value = (*c2, 1)
    br.inputs['Mortar'].default_value = (*mortar, 1)
    br.inputs['Scale'].default_value = scale
    br.inputs['Mortar Size'].default_value = 0.012
    br.inputs['Brick Width'].default_value = width
    br.inputs['Row Height'].default_value = height
    tc = n.new('ShaderNodeTexCoord')
    l.new(tc.outputs['Object'], br.inputs['Vector'])
    l.new(br.outputs['Color'], p.inputs['Base Color'])
    return m


def teak(name='Teak'):
    return bricks(name, (0.36, 0.2, 0.1), (0.3, 0.16, 0.08), (0.05, 0.04, 0.03), scale=1.0, width=2.4, height=0.12, rough=0.45, coat=0.3)


def sun(name, rot_deg, color, strength, angle=2.0, coll=None):
    li = bpy.data.lights.new(name, 'SUN')
    li.color = color
    li.energy = strength
    li.angle = math.radians(angle)
    ob = bpy.data.objects.new(name, li)
    ob.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    L.link(ob, coll)
    return ob


def world(s, color, strength):
    s.world.node_tree.nodes['Background'].inputs[0].default_value = (*color, 1)
    s.world.node_tree.nodes['Background'].inputs[1].default_value = strength


def setup(lens=32):
    return P.setup(lens)


# ---------------------------------------------------------------- props

def rail(name, x0, x1, y, M, coll, z=1.0, glass=True, posts=8):
    L.box(name + ' top', ((x0 + x1) / 2, y, z), (abs(x1 - x0), 0.05, 0.05), M['chrome'], bevel=0.02, coll=coll)
    for k in range(posts + 1):
        x = x0 + (x1 - x0) * k / posts
        L.cylinder(f'{name} post {k}', (x, y, z / 2), 0.022, z, M['chrome'], coll=coll)
    if glass:
        L.box(name + ' glass', ((x0 + x1) / 2, y, z * 0.5), (abs(x1 - x0), 0.015, z * 0.85), M['glass'], coll=coll)


def side_rail(name, x, y0, y1, M, coll, z=1.0, posts=10):
    """A rail running away from the camera (along y)."""
    L.box(name + ' top', (x, (y0 + y1) / 2, z), (0.05, abs(y1 - y0), 0.05), M['chrome'], coll=coll)
    L.box(name + ' mid', (x, (y0 + y1) / 2, z * 0.5), (0.025, abs(y1 - y0), 0.025), M['chrome'], coll=coll)
    for k in range(posts + 1):
        L.cylinder(f'{name} post {k}', (x, y0 + (y1 - y0) * k / posts, z / 2), 0.022, z, M['chrome'], coll=coll)


def cushion_pad(name, x, y, w, d, M, coll, color=(0.86, 0.84, 0.8), z=0.3, pillows=2, pillow=(0.1, 0.35, 0.6)):
    L.box(name + ' base', (x, y, z / 2), (w, d, z), M['white'], bevel=0.03, coll=coll)
    L.box(name + ' pad', (x, y, z + 0.07), (w - 0.04, d - 0.04, 0.14), L.mat(name + ' fabric', color, rough=0.85, sheen=0.4), bevel=0.05, coll=coll)
    for k in range(pillows):
        px = x - w / 2 + (k + 0.5) * w / pillows
        pl = L.box(f'{name} pillow {k}', (px, y + d / 2 - 0.2, z + 0.3), (0.45, 0.14, 0.38), L.mat(f'{name} pillow {k}', pillow, rough=0.9, sheen=0.5), bevel=0.06, coll=coll)
        pl.rotation_euler.x = -0.25


def palm(name, x, y, coll, height=5.0, lean=0.12, seed=1, night=False):
    rng = random.Random(seed)
    trunk = L.mat(name + ' trunk', (0.22, 0.15, 0.09) if not night else (0.05, 0.04, 0.03), rough=0.9)
    leaf = L.mat(name + ' leaf', (0.08, 0.25, 0.06) if not night else (0.015, 0.03, 0.015), rough=0.7)
    t = L.cylinder(name + ' trunk', (x + math.sin(lean) * height / 2, y, height / 2), 0.13, height, trunk, verts=16, coll=coll)
    t.rotation_euler.y = lean
    for k in range(8):
        z = height * (k + 0.5) / 8
        L.cylinder(f'{name} ring {k}', (x + math.sin(lean) * z, y, z), 0.15, 0.06, trunk, verts=16, rot=(0, lean, 0), coll=coll)
    top = (x + math.sin(lean) * height, y, height)
    for k in range(10):
        a = 2 * math.pi * k / 10 + rng.uniform(-.2, .2)
        droop = rng.uniform(0.35, 0.6)
        fl = L.box(f'{name} frond {k}', (top[0] + 0.85 * math.cos(a), top[1] + 0.85 * math.sin(a), top[2] - 0.3), (1.8, 0.4, 0.04), leaf, coll=coll)
        fl.rotation_euler = (0, droop, a)
    L.sphere(name + ' crown', top, 0.22, trunk, coll=coll, ico=True, subdiv=2)


def tree(name, x, y, coll, height=4.0, r=1.4, seed=2, color=(0.07, 0.2, 0.05)):
    rng = random.Random(seed)
    L.cylinder(name + ' trunk', (x, y, height * 0.35), 0.14, height * 0.7, L.mat(name + ' bark', (0.16, 0.1, 0.06), rough=0.9), verts=12, coll=coll)
    leaves = L.mat(name + ' leaves', color, rough=0.8)
    noise_color(leaves, tuple(c * .7 for c in color), tuple(min(1, c * 1.4) for c in color), scale=4)
    for k in range(9):
        L.sphere(f'{name} crown {k}', (x + rng.uniform(-r, r) * .6, y + rng.uniform(-r, r) * .4, height * 0.75 + rng.uniform(-.3, .7)), r * rng.uniform(.45, .7), leaves, coll=coll, ico=True, subdiv=2)


def string_lights(name, x0, x1, y, z, coll, n=24, sag=0.25, color=WARM, strength=14):
    m = L.emission(name, color, strength)
    for k in range(n):
        t = k / (n - 1)
        L.sphere(f'{name} {k}', (x0 + (x1 - x0) * t, y, z - sag * math.sin(math.pi * t)), 0.035, m, coll=coll, ico=True, subdiv=1)


def city_card(name, coll, y=60, width=90, height=14, dusk=False, seed=4, strength=1.4, z0=0.0):
    path = texture(f'city-{name}', 2048, 340, lambda im, d: P.skyline(im, d, seed=seed, dusk=dusk))
    return L.wall(name, (0, y, z0 + height / 2), (width, height), L.image_mat(name, path, emit_strength=strength, rough=1), coll=coll)


def poster(name, x, y, z, w, h, coll, seed=1, title='', M=None):
    path = texture(f'poster-{name}', 360, int(360 * h / w), lambda im, d: P.poster_art(im, d, seed, title) if title else P.sleeve_art(im, d, seed))
    if M:
        L.box(name + ' frame', (x, y + 0.02, z), (w + 0.08, 0.03, h + 0.08), M['black'], coll=coll)
    return L.wall(name, (x, y, z), (w, h), L.image_mat(name, path, rough=0.5), coll=coll)


def sign(name, text, x, y, z, w, h, coll, bg=(20, 20, 30), fg=(255, 255, 255), glow=0.0, size=None):
    def draw(im, d):
        W, H = im.size
        d.rectangle([0, 0, W, H], fill=bg + (255,))
        f = font(size or int(H * 0.6))
        tw = d.textlength(text, font=f)
        d.text(((W - tw) / 2, H * 0.18), text, font=f, fill=fg + (255,))
    path = texture(f'sign-{name}', 512, int(512 * h / w), draw)
    return L.wall(name, (x, y, z), (w, h), L.image_mat(name, path, emit_strength=glow, rough=0.4), coll=coll)


def mic_stand(name, x, y, M, coll, z=1.5, vintage=False):
    L.cylinder(name + ' base', (x, y, 0.015), 0.18, 0.03, M['black'], coll=coll)
    L.cylinder(name + ' pole', (x, y, z / 2), 0.012, z, M['chrome'], coll=coll)
    if vintage:
        L.box(name + ' head', (x, y, z + 0.1), (0.1, 0.06, 0.16), M['chrome'], bevel=0.03, coll=coll)
    else:
        L.cylinder(name + ' mic', (x, y - 0.05, z + 0.04), 0.022, 0.16, M['black'], rot=(math.radians(70), 0, 0), coll=coll)


def speaker(name, x, y, w, h, M, coll, z=0.0, d=0.45):
    L.box(name, (x, y, z + h / 2), (w, d, h), M['black'], bevel=0.015, coll=coll)
    cone = L.mat(name + ' cone', (0.03, 0.03, 0.035), rough=0.7)
    n = max(1, int(h / w))
    for k in range(n):
        L.cylinder(f'{name} cone {k}', (x, y - d / 2 - 0.005, z + h * (k + 0.5) / n), w * 0.36, 0.02, cone, rot=(math.radians(90), 0, 0), coll=coll)
        L.cylinder(f'{name} dust {k}', (x, y - d / 2 - 0.012, z + h * (k + 0.5) / n), w * 0.1, 0.02, M['chrome'], rot=(math.radians(90), 0, 0), coll=coll)


def table_round(name, x, y, r, M, coll, top=None, z=0.75, cloth=None):
    if cloth:
        L.cylinder(name + ' cloth', (x, y, z / 2), r, z, cloth, coll=coll)
    else:
        L.cylinder(name + ' leg', (x, y, z / 2), 0.04, z, M['chrome'], coll=coll)
        L.cylinder(name + ' foot', (x, y, 0.01), 0.25, 0.02, M['chrome'], coll=coll)
    L.cylinder(name + ' top', (x, y, z), r, 0.04, top or M['white'], coll=coll)


def flute(name, x, y, z, M, coll, wine=(0.95, 0.8, 0.4)):
    L.lathe(name, [(0.0, 0.0), (0.035, 0.0), (0.004, 0.01), (0.004, 0.1), (0.028, 0.13), (0.03, 0.27), (0.0, 0.2)], (x, y, z), M['glass'], coll=coll)
    L.cylinder(name + ' wine', (x, y, z + 0.19), 0.024, 0.1, L.mat(name + ' wine', wine, rough=0.1, transmission=0.6), coll=coll)


def bottle(name, x, y, z, coll, color=(0.05, 0.18, 0.08), h=0.32):
    L.lathe(name, [(0.0, 0.0), (0.045, 0.0), (0.045, h * .62), (0.016, h * .82), (0.014, h), (0.0, h)], (x, y, z), L.mat(name, color, rough=0.08, transmission=0.6, ior=1.5), coll=coll, steps=20)


def seal(im, d, ring=(212, 175, 90), field=(20, 40, 90)):
    """A round badge: a ring, a star, laurel dots (no words)."""
    w, h = im.size
    cx, cy, r = w / 2, h / 2, min(w, h) / 2 - 4
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=ring + (255,))
    d.ellipse([cx - r * .82, cy - r * .82, cx + r * .82, cy + r * .82], fill=field + (255,))
    for k in range(24):
        a = 2 * math.pi * k / 24
        d.ellipse([cx + r * .91 * math.cos(a) - r * .04, cy + r * .91 * math.sin(a) - r * .04, cx + r * .91 * math.cos(a) + r * .04, cy + r * .91 * math.sin(a) + r * .04], fill=field + (255,))
    pts = [(cx + r * (.55 if k % 2 == 0 else .23) * math.cos(-math.pi / 2 + k * math.pi / 5), cy + r * (.55 if k % 2 == 0 else .23) * math.sin(-math.pi / 2 + k * math.pi / 5)) for k in range(10)]
    d.polygon(pts, fill=ring + (255,))


def round_card(name, x, y, z, r, coll, draw, emit=0.0):
    path = texture(f'card-{name}', 400, 400, draw)
    return L.wall(name, (x, y, z), (2 * r, 2 * r), L.image_mat(name, path, emit_strength=emit, rough=0.4), coll=coll)


# ================================================================ The yacht

def yacht_bow():
    """The bow in full sun: teak converging on the point, chrome rails, sun pads, open sea and sky."""
    s, room, fx = setup()
    M = materials()
    pad, winch = L.collection('Bow sunpad'), L.collection('Windlass')
    world(s, (0.55, 0.7, 0.95), 0.6)
    sky('Sky', 'day', room, cloud=10, seed=3)
    sea('Sea', room, color=(0.01, 0.07, 0.13), waves=0.15)
    # The deck: a wedge narrowing away from the camera to the bow point.
    me = bpy.data.meshes.new('Deck')
    me.from_pydata([(-3.6, 2.5, 0), (3.6, 2.5, 0), (0.5, 13.5, 0.2), (-0.5, 13.5, 0.2)], [], [(0, 1, 2, 3)])
    ob = bpy.data.objects.new('Deck', me)
    L.link(ob, room)
    me.materials.append(teak())
    hull = L.mat('Hull white', (0.85, 0.86, 0.88), rough=0.25, coat=0.6)
    for sgn in (-1, 1):
        mh = bpy.data.meshes.new('Gunwale')
        mh.from_pydata([(sgn * 3.6, 2.5, 0), (sgn * 0.5, 13.5, 0.2), (sgn * 0.5, 13.5, -1.0), (sgn * 3.6, 2.5, -1.0)], [], [(0, 1, 2, 3)])
        o = bpy.data.objects.new('Gunwale', mh)
        L.link(o, room)
        mh.materials.append(hull)
        # Rails following the edge.
        for k in range(9):
            t = k / 8
            x, y = sgn * (3.5 - 3.0 * t), 2.6 + 10.8 * t
            L.cylinder(f'Stanchion {sgn} {k}', (x, y, 0.5 + 0.1 * t), 0.022, 1.0, M['chrome'], coll=room)
        for z in (1.0, 0.55):
            rr = L.box(f'Rail {sgn} {z}', (sgn * 2.0, 8.0, z + 0.05), (0.04, 11.2, 0.04), M['chrome'], coll=room)
            rr.rotation_euler.z = sgn * math.atan2(3.0, 10.8)
    L.cylinder('Flag staff', (0, 13.4, 1.3), 0.025, 2.4, M['chrome'], coll=room)
    # Sun pads on the foredeck (left) and the anchor windlass (right).
    cushion_pad('Pad', -1.7, 6.0, 1.6, 2.0, M, pad, color=(0.92, 0.9, 0.86), z=0.32, pillows=2, pillow=(0.05, 0.3, 0.55))
    L.box('Towel', (-1.7, 5.6, 0.48), (0.7, 0.9, 0.02), L.mat('Towel', (0.95, 0.5, 0.35), rough=0.95), coll=pad)
    for k, x in enumerate((1.3, 2.0)):
        L.cylinder(f'Capstan {k}', (x, 7.0, 0.22), 0.16, 0.44, M['chrome'], coll=winch)
        L.cylinder(f'Capstan cap {k}', (x, 7.0, 0.46), 0.19, 0.05, M['chrome'], coll=winch)
    L.box('Hatch', (1.65, 8.3, 0.06), (1.0, 0.9, 0.12), L.mat('Hatch glass', (0.02, 0.03, 0.04), rough=0.05, coat=1.0), coll=winch)
    sun('Sun', (40, 0, 160), DAY, 4.5, coll=room)
    L.area('Fill', (0, 1.0, 3.0), (0, 6, 0.8), (0.9, 0.95, 1.0), 300, size=(4, 2), coll=room)
    return s, room, fx, [('Bow sunpad', pad), ('Windlass', winch)]


def yacht_hottub():
    """The aft deck at night: a glowing hot tub, string lights, a moon on the water, champagne on ice."""
    s, room, fx = setup()
    M = materials()
    tub, bucket = L.collection('Hot tub'), L.collection('Champagne bucket')
    world(s, (0.03, 0.04, 0.09), 0.5)
    sky('Sky', 'night', room, sun=(0.72, 0.28, 18, (200, 210, 255)), seed=5)
    sea('Sea', room, color=(0.005, 0.01, 0.025), rough=0.05, waves=0.2)
    L.plane('Deck', (0, 5.5, 0), (14, 7), teak('Night teak'), coll=room)
    rail('Transom rail', -6, 6, 8.9, M, room, z=1.0, posts=12)
    L.box('Transom', (0, 9.0, -0.3), (14, 0.1, 0.6), L.mat('Hull', (0.85, 0.86, 0.88), rough=0.25, coat=0.6), coll=room)
    string_lights('Lights', -6, 6, 8.7, 2.6, room, n=30, sag=0.35)
    for x in (-6, 6):
        L.cylinder('Light pole', (x, 8.7, 1.3), 0.03, 2.6, M['chrome'], coll=room)
    # The hot tub: a raised teak ring around glowing water.
    L.cylinder('Tub surround', (0.2, 6.6, 0.3), 1.45, 0.6, teak('Tub teak'), verts=64, coll=tub)
    L.cylinder('Tub rim', (0.2, 6.6, 0.61), 1.48, 0.04, M['white'], verts=64, coll=tub)
    L.cylinder('Tub water', (0.2, 6.6, 0.58), 1.3, 0.04, L.mat('Tub water', (0.05, 0.6, 0.75), rough=0.05, emit=(0.15, 0.8, 1.0), strength=2.2, transmission=0.3), verts=64, coll=tub)
    L.point('Tub glow', (0.2, 6.6, 0.75), (0.3, 0.85, 1.0), 120, radius=0.8, coll=tub)
    bubbles = L.mat('Bubbles', (0.9, 0.98, 1.0), rough=0.3, emit=(0.6, 0.9, 1.0), strength=1.0)
    rng = random.Random(4)
    for k in range(40):
        a, r = rng.uniform(0, 2 * math.pi), rng.uniform(0, 1.2)
        L.sphere(f'Bubble {k}', (0.2 + r * math.cos(a), 6.6 + r * math.sin(a) * .8, 0.61), rng.uniform(0.015, 0.04), bubbles, coll=tub, ico=True, subdiv=1)
    # Champagne on ice, a little table to the right.
    table_round('Side table', 2.6, 5.3, 0.35, M, bucket, z=0.6)
    L.lathe('Ice bucket', [(0.0, 0.0), (0.11, 0.0), (0.14, 0.24), (0.0, 0.24)], (2.6, 5.3, 0.62), M['chrome'], coll=bucket)
    b = L.lathe('Champagne', [(0.0, 0.0), (0.045, 0.0), (0.045, 0.2), (0.016, 0.27), (0.014, 0.33), (0.0, 0.33)], (2.62, 5.3, 0.7), L.mat('Champagne glass', (0.03, 0.12, 0.05), rough=0.1), coll=bucket)
    b.rotation_euler.y = 0.3
    for k in range(2):
        flute(f'Flute {k}', 2.4 + k * 0.4, 5.15, 0.62, M, bucket)
    cushion_pad('Lounger', -3.0, 6.2, 1.9, 0.9, M, room, color=(0.7, 0.7, 0.72), z=0.3, pillows=2, pillow=(0.6, 0.2, 0.3))
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (0.8, 0.82, 1.0), 220, size=(3, 2), coll=room)
    L.area('Moon fill', (3, 20, 8), (0, 5, 0), (0.6, 0.7, 1.0), 400, size=(6, 6), coll=room)
    return s, room, fx, [('Hot tub', tub), ('Champagne bucket', bucket)]


def yacht_sundeck():
    """The top deck at midday: a white canopy, a curved sofa, the deck bar with stools, the sea all round."""
    s, room, fx = setup()
    M = materials()
    bar, sofa = L.collection('Sundeck bar'), L.collection('Sundeck sofa')
    world(s, (0.55, 0.72, 0.95), 0.7)
    sky('Sky', 'day', room, cloud=7, seed=8)
    sea('Sea', room, color=(0.0, 0.1, 0.16), waves=0.14)
    L.plane('Deck', (0, 6, 0), (14, 8), L.mat('Deck white', (0.82, 0.82, 0.8), rough=0.35, coat=0.2), coll=room)
    rail('Deck rail', -7, 7, 9.5, M, room, posts=14)
    # Canopy on four posts over the back of the deck.
    L.box('Canopy', (-0.5, 7.6, 3.0), (6.5, 3.0, 0.08), L.mat('Canopy', (0.95, 0.94, 0.9), rough=0.7, sheen=0.3), coll=room)
    for x in (-3.6, 2.6):
        for y in (6.2, 9.0):
            L.cylinder('Canopy post', (x, y, 1.5), 0.04, 3.0, M['chrome'], coll=room)
    # Curved sofa on the left.
    cushion_pad('Sofa', -2.4, 7.2, 2.6, 0.9, M, sofa, color=(0.95, 0.94, 0.9), z=0.34, pillows=3, pillow=(0.0, 0.35, 0.5))
    L.box('Sofa back', (-2.4, 7.62, 0.7), (2.6, 0.2, 0.55), M['white'], bevel=0.05, coll=sofa)
    table_round('Sofa table', -2.4, 6.2, 0.45, M, sofa, z=0.42, top=teak('Table teak'))
    L.lathe('Fruit bowl', [(0.0, 0.0), (0.06, 0.0), (0.18, 0.1), (0.0, 0.1)], (-2.4, 6.2, 0.44), M['glass'], coll=sofa)
    for k in range(5):
        L.sphere(f'Fruit {k}', (-2.48 + k * 0.04, 6.2 + (k % 2) * 0.05, 0.52), 0.04, L.mat(f'Fruit {k}', [(0.9, 0.5, 0.1), (0.8, 0.1, 0.15), (0.6, 0.75, 0.15)][k % 3], rough=0.4), coll=sofa)
    # The deck bar on the right with three stools.
    L.box('Bar front', (2.6, 6.4, 0.55), (2.2, 0.6, 1.1), teak('Bar teak'), bevel=0.02, coll=bar)
    L.box('Bar top', (2.6, 6.35, 1.12), (2.35, 0.8, 0.05), M['white'], bevel=0.01, coll=bar)
    for k, x in enumerate((1.8, 2.6, 3.4)):
        stool(f'Bar stool {k}', x, 5.85, M, bar)
    for k in range(3):
        bottle(f'Bar bottle {k}', 2.2 + k * 0.3, 6.5, 1.145, bar, color=[(0.05, 0.18, 0.08), (0.5, 0.25, 0.05), (0.7, 0.7, 0.72)][k])
    sun('Sun', (30, 0, 200), DAY, 5.0, coll=room)
    L.area('Fill', (0, 1.0, 3.0), (0, 6, 0.8), (0.9, 0.95, 1.0), 400, size=(4, 2), coll=room)
    return s, room, fx, [('Sundeck bar', bar), ('Sundeck sofa', sofa)]


# ================================================================ The jet

def cabin_shell(s, room, M, length=10, warm=True, width=2.6):
    """A jet cabin's curved walls and ceiling seen straight down the aisle."""
    wall_m = L.mat('Cabin leather', (0.75, 0.68, 0.58), rough=0.6)
    L.plane('Aisle', (0, 6, 0.0), (width, 12), L.mat('Cabin carpet', (0.28, 0.24, 0.2), rough=0.95), coll=room)
    for sgn in (-1, 1):
        # Side walls as tall boxes leaning in (a curve in four facets).
        for k, (h0, h1, inset) in enumerate(((0.0, 0.7, 0.0), (0.7, 1.5, 0.05), (1.5, 2.0, 0.25), (2.0, 2.3, 0.6))):
            pl = L.box(f'Wall {sgn} {k}', (sgn * (width / 2 + 0.05 - inset), 6 + length / 2 - 4, (h0 + h1) / 2), (0.06, length + 4, h1 - h0 + 0.05), wall_m if k else M['walnut'], coll=room)
            pl.rotation_euler.y = sgn * [0, 0.05, 0.45, 1.0][k]
        for k in range(6):
            y = 4.5 + k * 1.4
            L.cylinder(f'Window {sgn} {k}', (sgn * (width / 2 - 0.02), y, 1.25), 0.16, 0.05, L.emission(f'Window sky {sgn} {k}', (0.75, 0.85, 1.0), 3.0), rot=(0, math.radians(90), 0), coll=room)
            L.cylinder(f'Window rim {sgn} {k}', (sgn * (width / 2 - 0.01), y, 1.25), 0.2, 0.04, M['white'], rot=(0, math.radians(90), 0), coll=room)
    L.box('Ceiling', (0, 6 + length / 2 - 4, 2.32), (width + 0.4, length + 4, 0.06), L.mat('Ceiling', (0.85, 0.82, 0.78), rough=0.7), coll=room)
    L.box('Cove', (0, 6 + length / 2 - 4, 2.28), (0.6, length + 4, 0.02), L.emission('Cove light', WARM, 4), coll=room)


def jet_galley():
    """The galley up front: steel lockers, a marble counter set with champagne, the cockpit door."""
    s, room, fx = setup()
    M = materials()
    counter = L.collection('Galley counter')
    cabin_shell(s, room, M, length=6, width=3.0)
    BW = 7.4
    L.wall('Bulkhead', (0, BW, 1.2), (3.2, 2.4), L.mat('Bulkhead', (0.8, 0.76, 0.7), rough=0.5), coll=room)
    L.box('Cockpit door', (0, BW - 0.04, 1.0), (0.75, 0.05, 1.9), L.mat('Door', (0.7, 0.66, 0.6), rough=0.4, coat=0.3), bevel=0.02, coll=room)
    L.box('Door handle', (0.28, BW - 0.08, 1.0), (0.05, 0.04, 0.16), M['brass'], coll=room)
    L.cylinder('Peephole', (0, BW - 0.08, 1.55), 0.03, 0.02, M['chrome'], rot=(math.radians(90), 0, 0), coll=room)
    steel = L.mat('Galley steel', (0.75, 0.76, 0.78), rough=0.25, metal=1.0)
    for r in range(4):
        for c in range(2):
            L.box(f'Locker {r}{c}', (-1.25, 5.0 + r * 0.55, 0.55 + c * 0.6), (0.3, 0.5, 0.54), steel, bevel=0.01, coll=room)
            L.box(f'Locker latch {r}{c}', (-1.09, 5.0 + r * 0.55, 0.7 + c * 0.6), (0.02, 0.12, 0.03), M['black'], coll=room)
    L.box('Locker top', (-1.25, 5.8, 1.17), (0.34, 2.3, 0.04), L.marble('Locker marble', base=(0.85, 0.82, 0.78), vein=(0.5, 0.45, 0.42), rough=0.1), coll=room)
    # The counter across the right, set with flutes and a bottle.
    L.box('Counter base', (0.85, 5.6, 0.48), (0.7, 1.6, 0.96), L.mat('Counter wood', (0.2, 0.1, 0.05), rough=0.3, coat=0.5), bevel=0.01, coll=counter)
    L.box('Counter top', (0.82, 5.6, 0.98), (0.8, 1.7, 0.04), L.marble('Galley marble', base=(0.85, 0.82, 0.78), vein=(0.5, 0.45, 0.42), rough=0.1), coll=counter)
    for k in range(4):
        flute(f'Flute {k}', 0.7 + (k % 2) * 0.15, 5.05 + k * 0.18, 1.0, M, counter)
    L.lathe('Ice bucket', [(0.0, 0.0), (0.1, 0.0), (0.13, 0.22), (0.0, 0.22)], (0.9, 6.0, 1.0), M['chrome'], coll=counter)
    b = L.lathe('Champagne', [(0.0, 0.0), (0.045, 0.0), (0.045, 0.2), (0.016, 0.27), (0.014, 0.33), (0.0, 0.33)], (0.9, 6.0, 1.08), L.mat('Champagne glass', (0.03, 0.12, 0.05), rough=0.1), coll=counter)
    b.rotation_euler.x = -0.3
    L.box('Tray', (0.75, 6.4, 1.01), (0.4, 0.3, 0.02), M['chrome'], coll=counter)
    for k in range(5):
        L.sphere(f'Macaron {k}', (0.62 + k * 0.06, 6.4, 1.04), 0.025, L.mat(f'Macaron {k}', [(0.95, 0.6, 0.7), (0.6, 0.85, 0.6), (0.95, 0.85, 0.5)][k % 3], rough=0.6), coll=counter)
    L.area('Key', (0, 2.0, 2.2), (0, 6, 1.0), WARM, 220, size=(1.5, 1), coll=room)
    L.area('Down', (0, 5.8, 2.2), (0, 5.8, 0), WARM, 140, size=(1, 2), coll=room)
    return s, room, fx, [('Galley counter', counter)]


def jet_stairs():
    """On the tarmac at dusk: the jet's side, its door open and the airstair down to a red carpet."""
    s, room, fx = setup()
    M = materials()
    stair, carpet = L.collection('Airstair'), L.collection('Carpet runner')
    world(s, (0.2, 0.15, 0.25), 0.5)
    sky('Sky', 'dusk', room, cloud=6, seed=2)
    L.plane('Tarmac', (0, 30, 0), (120, 60), bump(L.mat('Tarmac', (0.06, 0.06, 0.065), rough=0.6, coat=0.2), scale=30, strength=0.1), coll=room)
    for k in range(14):
        L.sphere(f'Runway light {k}', (-30 + k * 5, 40, 0.1), 0.12, L.emission(f'RL {k}', (0.4, 0.6, 1.0) if k % 2 else (1, 0.85, 0.5), 30), coll=room)
    # The fuselage: a long white cylinder across the frame, left to right.
    body = L.mat('Fuselage', (0.88, 0.88, 0.9), rough=0.2, coat=0.8)
    FY, FR, FZ = 17.0, 1.6, 2.5
    face = FY - FR
    L.cylinder('Fuselage', (2.0, FY, FZ), FR, 34, body, rot=(0, math.radians(90), 0), verts=64, coll=room)
    L.box('Cheat line', (2.0, face + 0.12, FZ - 0.45), (34, 0.02, 0.14), L.mat('Cheat line', (0.55, 0.42, 0.22), rough=0.3, metal=0.6), coll=room)
    for k in range(10):
        L.cylinder(f'Porthole {k}', (0.6 + k * 1.2, face - 0.02, FZ + 0.2), 0.2, 0.04, L.emission(f'Porthole {k}', WARM, 4), rot=(math.radians(90), 0, 0), coll=room)
    L.box('Wing', (8.0, FY + 2.0, FZ - 1.1), (8, 4, 0.2), body, coll=room)
    L.cylinder('Engine', (10.5, FY + 0.6, FZ + 0.5), 0.6, 2.4, body, rot=(0, math.radians(90), 0), coll=room)
    # The open door (warm light inside) and the airstair coming down towards the camera.
    L.box('Door opening', (-1.2, face, FZ - 0.05), (1.0, 0.1, 1.9), L.emission('Door glow', WARM, 3.0), coll=room)
    L.point('Door light', (-1.2, face - 0.6, FZ + 0.3), WARM, 160, radius=0.3, coll=room)
    top, foot, rise = face - 0.1, face - 4.2, FZ - 0.95
    steps = 14
    for k in range(steps):
        t = k / steps
        L.box(f'Step {k}', (-1.2, foot + (top - foot) * t, rise * t + 0.06), (1.0, 0.32, 0.06), L.mat('Step carpet', (0.45, 0.04, 0.06), rough=0.8, sheen=0.5), coll=stair)
    ang = math.atan2(rise, top - foot)
    ln = math.hypot(rise, top - foot)
    for sgn in (-1, 1):
        rr = L.box(f'Stair rail {sgn}', (-1.2 + sgn * 0.55, (top + foot) / 2, rise / 2 + 0.95), (0.04, ln, 0.04), M['chrome'], coll=stair)
        rr.rotation_euler.x = ang
        sd = L.box(f'Stair side {sgn}', (-1.2 + sgn * 0.52, (top + foot) / 2, rise / 2 - 0.05), (0.04, ln, 0.3), body, coll=stair)
        sd.rotation_euler.x = ang
        for k in range(5):
            t = (k + 0.5) / 5
            L.cylinder(f'Stair post {sgn} {k}', (-1.2 + sgn * 0.55, foot + (top - foot) * t, rise * t + 0.5), 0.015, 0.9, M['chrome'], coll=stair)
    # Red carpet runner from the stair foot to the camera, two stanchions.
    L.plane('Carpet', (-0.9, 6.0, 0.005), (1.1, 5.0), L.mat('Red carpet', (0.45, 0.03, 0.05), rough=0.9, sheen=0.6), rot=(0, 0, 0.12), coll=carpet)
    for k, (x, y) in enumerate(((0.2, 6.2), (-2.1, 6.4), (0.0, 7.4), (-2.0, 7.6))):
        L.lathe(f'Stanchion {k}', [(0.0, 0.0), (0.15, 0.0), (0.15, 0.03), (0.025, 0.08), (0.025, 0.92), (0.05, 0.97), (0.0, 1.0)], (x, y, 0), M['brass'], coll=carpet)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.8, 0.7), 450, size=(3, 2), coll=room)
    L.area('Sky fill', (-3, 15, 6), (0, 6, 0), (0.6, 0.55, 0.9), 600, size=(8, 4), coll=room)
    return s, room, fx, [('Airstair', stair), ('Carpet runner', carpet)]


def world_map(im, d):
    """A dark tour screen: continents as soft blobs, tour stops joined by an arc."""
    w, h = im.size
    d.rectangle([0, 0, w, h], fill=(12, 16, 32, 255))
    rng = random.Random(3)
    blobs = [(0.2, 0.35, 0.12, 0.16), (0.27, 0.68, 0.06, 0.15), (0.5, 0.33, 0.07, 0.1), (0.53, 0.6, 0.07, 0.17), (0.72, 0.38, 0.16, 0.14), (0.83, 0.72, 0.06, 0.06)]
    for u, v, rx, ry in blobs:
        for _ in range(12):
            cx, cy = (u + rng.uniform(-rx, rx) * .7) * w, (v + rng.uniform(-ry, ry) * .7) * h
            r = rng.uniform(.03, .06) * w
            d.ellipse([cx - r, cy - r * .7, cx + r, cy + r * .7], fill=(40, 60, 110, 255))
    stops = [(0.2, 0.37), (0.49, 0.3), (0.53, 0.34), (0.74, 0.36), (0.83, 0.7), (0.28, 0.68)]
    pts = [(u * w, v * h) for u, v in stops]
    d.line(pts, fill=(255, 140, 180, 255), width=6)
    for x, y in pts:
        d.ellipse([x - 14, y - 14, x + 14, y + 14], fill=(255, 210, 90, 255))
    d.text((40, 30), 'WORLD TOUR', font=font(64), fill=(255, 255, 255, 255))


def jet_lounge():
    """The rear lounge: a long divan, a big screen with the tour on it, a table with the setlist."""
    s, room, fx = setup()
    M = materials()
    divan, table = L.collection('Lounge divan'), L.collection('Lounge table')
    cabin_shell(s, room, M, length=6, width=3.4)
    BW = 7.6
    L.wall('Bulkhead', (0, BW, 1.2), (3.6, 2.4), L.mat('Walnut bulkhead', (0.16, 0.08, 0.04), rough=0.3, coat=0.5), coll=room)
    screen = texture('tour-map', 1280, 720, world_map)
    L.box('Screen bezel', (0, BW - 0.04, 1.35), (1.6, 0.04, 0.95), M['gloss'], coll=room)
    L.wall('Screen', (0, BW - 0.07, 1.35), (1.52, 0.86), L.image_mat('Tour screen', screen, emit_strength=1.6, rough=0.2), coll=room)
    # The divan along the left wall.
    leather = L.mat('Cream leather', (0.82, 0.76, 0.66), rough=0.45, coat=0.3)
    L.box('Divan base', (-1.2, 6.0, 0.22), (0.7, 2.6, 0.44), M['walnut'], coll=divan)
    L.box('Divan seat', (-1.2, 6.0, 0.5), (0.68, 2.55, 0.16), leather, bevel=0.04, coll=divan)
    L.box('Divan back', (-1.5, 6.0, 0.85), (0.16, 2.55, 0.6), leather, bevel=0.05, coll=divan)
    for k in range(2):
        L.box(f'Divan pillow {k}', (-1.3, 5.3 + k * 1.3, 0.75), (0.14, 0.42, 0.38), L.mat(f'Divan pillow {k}', (0.3, 0.12, 0.08), rough=0.9, sheen=0.5), bevel=0.06, coll=divan)
    # A low table on the right with the setlist, headphones and a drink.
    L.box('Table', (1.0, 5.6, 0.62), (0.7, 1.0, 0.04), M['walnut'], bevel=0.01, coll=table)
    L.box('Table pedestal', (1.0, 5.6, 0.31), (0.2, 0.5, 0.6), M['walnut'], coll=table)
    sheet = texture('setlist', 300, 400, lambda im, d: (d.rectangle([0, 0, 300, 400], fill=(248, 246, 240, 255)), d.text((24, 20), 'SETLIST', font=font(40), fill=(30, 30, 30, 255)), [d.line([(24, 90 + i * 32), (24 + random.Random(i).randint(120, 250), 90 + i * 32)], fill=(60, 60, 60, 255), width=6) for i in range(9)]))
    sl = L.plane('Setlist', (0.95, 5.5, 0.645), (0.22, 0.3), L.image_mat('Setlist', sheet, rough=0.6), coll=table)
    sl.rotation_euler.z = 0.2
    L.cylinder('Headphones', (1.15, 5.85, 0.67), 0.09, 0.03, M['black'], coll=table)
    L.cylinder('Tumbler', (0.8, 5.95, 0.69), 0.035, 0.1, M['glass'], coll=table)
    chair('Club chair', 1.15, 6.6, M, table, turn=math.radians(200))
    L.area('Key', (0, 2.0, 2.2), (0, 6, 1.0), WARM, 220, size=(1.5, 1), coll=room)
    L.area('Screen glow', (0, 7.2, 1.3), (0, 4, 1.0), (0.6, 0.6, 1.0), 40, size=(1.5, 0.8), coll=room)
    return s, room, fx, [('Lounge divan', divan), ('Lounge table', table)]



# ================================================================ Home

def home_shell(room, wall_color, floor, BW=7.8, M=None, ceiling_color=(0.85, 0.83, 0.8)):
    L.plane('Floor', (0, 6, 0), (30, 14), floor, coll=room)
    L.wall('Back wall', (0, BW, 2.0), (16, 4.4), L.mat('Wall', wall_color, rough=0.85), coll=room)
    ceiling('Ceiling', -3, 9, ceiling_color, room)
    L.plane('Floor behind', (0, -1.5, 0), (30, 3), floor, coll=room)
    L.plane('Rear wall', (0, -2.8, 2.0), (16, 4.4), L.mat('Rear wall', wall_color, rough=0.85), rot=(math.radians(90), 0, math.radians(180)), coll=room)


def oak_floor(name='Oak floor', c=(0.42, 0.26, 0.14)):
    return bricks(name, c, tuple(x * 0.85 for x in c), tuple(x * 0.5 for x in c), scale=1.0, width=1.6, height=0.18, rough=0.35, coat=0.3)


def home_closet():
    """A walk-in closet: lit shelves of shoes and bags, rails of clothes, a long mirror, a jewellery island."""
    s, room, fx = setup()
    M = materials()
    island, mirror = L.collection('Closet island'), L.collection('Closet mirror')
    home_shell(room, (0.78, 0.7, 0.64), oak_floor('Pale oak', (0.55, 0.4, 0.26)))
    BW = 7.8
    rng = random.Random(6)
    cabinet = L.mat('Cabinet', (0.9, 0.88, 0.84), rough=0.4, coat=0.3)
    glow = L.emission('Shelf light', WARM, 5)
    # Shoe shelves (centre), lit from each shelf.
    L.box('Shoe wall', (0, BW - 0.2, 1.6), (2.4, 0.4, 3.2), cabinet, coll=room)
    for r in range(6):
        z = 0.35 + r * 0.42
        L.box(f'Shoe shelf {r}', (0, BW - 0.42, z), (2.2, 0.3, 0.03), M['glass'], coll=room)
        L.box(f'Shoe light {r}', (0, BW - 0.42, z + 0.38), (2.2, 0.02, 0.01), glow, coll=room)
        for c in range(6):
            col = rng.choice([(0.8, 0.05, 0.08), (0.02, 0.02, 0.02), (0.9, 0.85, 0.75), (0.85, 0.65, 0.2), (0.6, 0.4, 0.75)])
            x = -0.9 + c * 0.36
            sh = L.box(f'Shoe {r}{c}', (x, BW - 0.45, z + 0.07), (0.1, 0.24, 0.1), L.mat(f'Shoe {r}{c}', col, rough=0.25, coat=0.6), bevel=0.03, coll=room)
            L.box(f'Heel {r}{c}', (x + 0.08, BW - 0.5, z + 0.06), (0.1, 0.18, 0.06), L.mat(f'Shoe {r}{c}', col, rough=0.25, coat=0.6), bevel=0.02, coll=room)
    # Clothes rails left and right: hangers with garments in a run of colours.
    for sgn, x0 in ((-1, -3.8), (1, 1.6)):
        for dx in (-0.05, 2.25):
            L.box(f'Niche side {sgn} {dx}', (x0 + dx, BW - 0.3, 1.6), (0.1, 0.6, 3.2), cabinet, coll=room)
        L.box(f'Niche head {sgn}', (x0 + 1.1, BW - 0.3, 3.0), (2.3, 0.6, 0.4), cabinet, coll=room)
        L.box(f'Niche back {sgn}', (x0 + 1.1, BW - 0.04, 1.4), (2.1, 0.02, 2.4), L.mat('Niche', (0.55, 0.45, 0.4), rough=0.8), coll=room)
        L.cylinder(f'Rail {sgn}', (x0 + 1.1, BW - 0.35, 2.0), 0.015, 2.1, M['brass'], rot=(0, math.radians(90), 0), coll=room)
        for k in range(14):
            col = rng.choice([(0.9, 0.2, 0.4), (0.1, 0.1, 0.12), (0.95, 0.92, 0.85), (0.2, 0.3, 0.7), (0.85, 0.7, 0.3), (0.45, 0.1, 0.2), (0.6, 0.75, 0.85)])
            length = rng.uniform(0.7, 1.3)
            L.box(f'Garment {sgn}{k}', (x0 + 0.15 + k * 0.14, BW - 0.35, 2.0 - length / 2 - 0.05), (0.06, 0.42, length), L.mat(f'Garment {sgn}{k}', col, rough=0.85, sheen=0.6), bevel=0.02, coll=room)
        L.box(f'Niche light {sgn}', (x0 + 1.1, BW - 0.4, 2.55), (2.1, 0.02, 0.02), glow, coll=room)
        for k in range(4):
            col = rng.choice([(0.6, 0.3, 0.15), (0.05, 0.05, 0.05), (0.85, 0.15, 0.2), (0.9, 0.85, 0.75)])
            L.box(f'Bag {sgn}{k}', (x0 + 0.4 + k * 0.48, BW - 0.4, 2.8), (0.32, 0.16, 0.24), L.mat(f'Bag {sgn}{k}', col, rough=0.3, coat=0.5), bevel=0.03, coll=room)
    for k, x in enumerate((-2.6, 0.0, 2.6)):
        L.cylinder(f'Chandelier {k}', (x, 6.2, 2.85), 0.25, 0.25, L.mat('Crystal', (1, 0.95, 0.85), rough=0.05, emit=WARM, strength=4, transmission=0.4), coll=room)
        L.point(f'Chandelier light {k}', (x, 6.2, 2.6), WARM, 70, radius=0.2, coll=room)
    # The island (right, in front of the rail) and the long mirror (left).
    L.box('Island', (1.9, 5.6, 0.45), (1.6, 0.8, 0.9), cabinet, bevel=0.02, coll=island)
    L.box('Island top', (1.9, 5.6, 0.92), (1.7, 0.9, 0.05), L.marble('Island marble', base=(0.88, 0.86, 0.84), vein=(0.6, 0.55, 0.55), rough=0.1), coll=island)
    L.box('Island glass', (1.9, 5.6, 0.86), (1.4, 0.6, 0.02), M['glass'], coll=island)
    for k in range(5):
        L.cylinder(f'Watch {k}', (1.4 + k * 0.25, 5.6, 0.84), 0.045, 0.02, M['gold'], coll=island)
    L.box('Island bag', (2.3, 5.55, 1.07), (0.38, 0.18, 0.26), L.mat('Island bag', (0.85, 0.1, 0.15), rough=0.3, coat=0.5), bevel=0.03, coll=island)
    L.box('Mirror frame', (-2.2, 5.5, 1.05), (0.9, 0.06, 2.0), M['brass'], bevel=0.01, coll=mirror)
    L.box('Mirror glass', (-2.2, 5.46, 1.05), (0.8, 0.02, 1.9), L.mat('Mirror', (0.9, 0.9, 0.92), rough=0.02, metal=1.0), coll=mirror)
    mr = mirror.objects
    for ob in mr:
        ob.rotation_euler.z = math.radians(-25)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 420, size=(3, 2), coll=room)
    L.area('Fill', (-3, 3, 2.5), (-1, 6, 1.0), (1, 0.9, 0.85), 150, size=(2, 2), coll=room)
    return s, room, fx, [('Closet island', island), ('Closet mirror', mirror)]


def home_studio():
    """The home studio corner: foam panels, two monitors and speakers on a desk, a keyboard, a mic, an LED strip."""
    s, room, fx = setup()
    M = materials()
    desk, mic = L.collection('Studio desk'), L.collection('Home mic')
    home_shell(room, (0.06, 0.06, 0.08), oak_floor('Dark oak', (0.18, 0.1, 0.06)), ceiling_color=(0.06, 0.06, 0.07))
    BW = 7.6
    L.wall('Corner wall', (0, BW, 2.0), (16, 4.4), L.mat('Charcoal', (0.04, 0.04, 0.05), rough=0.9), coll=room)
    foam = L.mat('Foam', (0.08, 0.08, 0.1), rough=1.0)
    for i in range(12):
        for j in range(6):
            pyr = L.cylinder(f'Foam {i}{j}', (-2.0 + i * 0.36, BW - 0.06, 0.9 + j * 0.36), 0.2, 0.1, foam, verts=4, rot=(math.radians(90), 0, math.radians(45)), coll=room)
            pyr.scale = (1, 1, 1)
    L.box('LED strip', (0, BW - 0.1, 3.1), (10, 0.02, 0.04), L.emission('LED', (0.65, 0.25, 1.0), 12), coll=room)
    L.box('LED strip low', (0, BW - 0.1, 0.05), (10, 0.02, 0.04), L.emission('LED low', (1.0, 0.2, 0.55), 10), coll=room)
    poster('Poster', 3.4, BW - 0.03, 1.8, 0.8, 1.1, room, seed=12, title='DEMO', M=M)
    L.box('Shelf', (-3.4, BW - 0.15, 1.7), (1.4, 0.3, 0.03), M['walnut'], coll=room)
    framed = L.box('Plaque frame', (-3.4, BW - 0.06, 2.3), (0.6, 0.04, 0.8), M['black'], coll=room)
    L.cylinder('Plaque disc', (-3.4, BW - 0.09, 2.35), 0.2, 0.01, M['gold'], rot=(math.radians(90), 0, 0), coll=room)
    for k in range(3):
        L.box(f'Shelf vinyl {k}', (-3.8 + k * 0.08, BW - 0.15, 1.88), (0.02, 0.31, 0.31), L.mat(f'Shelf vinyl {k}', [(0.9, 0.4, 0.3), (0.2, 0.2, 0.6), (0.9, 0.8, 0.3)][k], rough=0.5), coll=room)
    # The desk across the back right: monitors, speakers, a MIDI keyboard.
    L.box('Desk top', (1.2, 6.4, 0.76), (2.6, 0.8, 0.05), M['walnut'], bevel=0.01, coll=desk)
    for x in (0.0, 2.4):
        L.box('Desk leg', (x, 6.4, 0.37), (0.05, 0.7, 0.74), M['black'], coll=desk)
    for k, x in enumerate((0.85, 1.55)):
        L.box(f'Monitor {k}', (x, 6.6, 1.12), (0.66, 0.03, 0.4), M['gloss'], coll=desk)
        art = texture(f'daw-{k}', 512, 300, lambda im, d, k=k: (d.rectangle([0, 0, 512, 300], fill=(18, 20, 28, 255)), [d.rectangle([10, 20 + r * 34, 10 + random.Random(r + k * 9).randint(120, 480), 44 + r * 34], fill=[(255, 120, 170), (120, 200, 255), (255, 210, 90), (150, 120, 255)][r % 4] + (255,)) for r in range(8)]))
        L.wall(f'Monitor screen {k}', (x, 6.58, 1.12), (0.62, 0.36), L.image_mat(f'DAW {k}', art, emit_strength=1.5, rough=0.2), coll=desk)
        L.box(f'Monitor stand {k}', (x, 6.62, 0.86), (0.05, 0.05, 0.2), M['black'], coll=desk)
    for k, x in enumerate((0.2, 2.2)):
        speaker(f'Speaker {k}', x, 6.5, 0.24, 0.36, M, desk, z=0.785, d=0.26)
    L.box('Keyboard', (1.2, 6.15, 0.81), (1.0, 0.25, 0.06), M['black'], coll=desk)
    L.box('Keys', (1.2, 6.08, 0.845), (0.95, 0.1, 0.01), M['white'], coll=desk)
    for k in range(8):
        L.cylinder(f'Pad {k}', (0.82 + k * 0.1, 6.2, 0.85), 0.018, 0.01, L.emission(f'Pad {k}', [(1, 0.3, 0.6), (0.3, 0.7, 1)][k % 2], 4), coll=desk)
    chair('Desk chair', 1.2, 5.6, M, desk, turn=math.radians(180))
    # Condenser mic with a pop filter, left.
    mic_stand('Mic', -1.3, 5.4, M, mic, z=1.45)
    L.cylinder('Mic body', (-1.3, 5.4, 1.62), 0.045, 0.22, M['chrome'], coll=mic)
    L.cylinder('Pop filter', (-1.2, 5.25, 1.62), 0.1, 0.005, L.mat('Pop mesh', (0.02, 0.02, 0.02), rough=0.8, alpha=0.6), rot=(math.radians(90), 0, math.radians(20)), coll=mic)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.85, 0.95), 380, size=(3, 2), coll=room)
    L.area('Purple', (-3, 4, 2.5), (0, 6, 1.0), (0.6, 0.35, 1.0), 200, size=(2, 2), coll=room)
    return s, room, fx, [('Studio desk', desk), ('Home mic', mic)]


def home_kitchen():
    """An open kitchen at night: a marble island with stools, pendant lights, a window wall on the city."""
    s, room, fx = setup()
    M = materials()
    island, stools = L.collection('Kitchen island'), L.collection('Kitchen stools')
    L.plane('Floor', (0, 6, 0), (30, 14), L.marble('Kitchen floor', base=(0.55, 0.52, 0.5), vein=(0.4, 0.38, 0.37), rough=0.15), coll=room)
    BW = 8.0
    city_card('City', room, y=70, width=110, height=22, seed=11, z0=-12)
    sky('Sky', 'night', room, y=150, seed=3)
    for k in range(7):
        L.box(f'Mullion {k}', (-1.0 + k * 1.15, BW, 1.7), (0.06, 0.08, 3.4), M['black'], coll=room)
    L.box('Window sill', (2.4, BW, 0.05), (7.2, 0.1, 0.1), M['black'], coll=room)
    # Cabinets along the left of the back wall.
    cab = L.mat('Kitchen cabinet', (0.12, 0.13, 0.12), rough=0.35, coat=0.4)
    L.box('Cabinet wall', (-3.6, BW - 0.3, 1.7), (4.4, 0.6, 3.4), cab, coll=room)
    L.box('Counter back', (-3.6, BW - 0.65, 0.45), (4.4, 0.7, 0.9), cab, coll=room)
    L.box('Counter back top', (-3.6, BW - 0.65, 0.92), (4.5, 0.75, 0.04), L.marble('Back marble', base=(0.85, 0.83, 0.8), vein=(0.4, 0.38, 0.38), rough=0.1), coll=room)
    L.box('Splash light', (-3.6, BW - 0.62, 1.45), (4.3, 0.02, 0.02), L.emission('Splash', WARM, 6), coll=room)
    L.box('Range hood', (-3.4, BW - 0.65, 2.0), (1.0, 0.6, 0.3), M['chrome'], coll=room)
    for k in range(3):
        bottle(f'Oil {k}', -2.6 + k * 0.12, BW - 0.7, 0.94, room, color=[(0.6, 0.45, 0.1), (0.15, 0.3, 0.1), (0.5, 0.1, 0.1)][k], h=0.28)
    ceiling('Ceiling', 3, 9, (0.12, 0.12, 0.12), room)
    # The island across the middle with a bowl of lemons, wine and glasses.
    L.box('Island', (0.4, 6.1, 0.45), (3.2, 0.95, 0.9), cab, bevel=0.01, coll=island)
    L.box('Island top', (0.4, 6.05, 0.93), (3.4, 1.1, 0.06), L.marble('Island marble', base=(0.88, 0.86, 0.84), vein=(0.35, 0.33, 0.33), rough=0.08), coll=island)
    L.lathe('Bowl', [(0.0, 0.0), (0.08, 0.0), (0.2, 0.1), (0.0, 0.1)], (-0.6, 6.05, 0.96), M['white'], coll=island)
    for k in range(5):
        L.sphere(f'Lemon {k}', (-0.68 + (k % 3) * 0.08, 6.02 + (k // 3) * 0.08, 1.05), 0.045, L.mat('Lemon', (0.95, 0.8, 0.1), rough=0.4), coll=island)
    bottle('Wine', 0.9, 6.0, 0.96, island, color=(0.25, 0.02, 0.05))
    for k in range(3):
        L.lathe(f'Wine glass {k}', [(0.0, 0.0), (0.04, 0.0), (0.005, 0.01), (0.005, 0.1), (0.045, 0.14), (0.04, 0.22), (0.0, 0.16)], (1.2 + k * 0.2, 5.9, 0.96), M['glass'], coll=island)
    for k, x in enumerate((-0.7, 0.4, 1.5)):
        pendant(f'Pendant {k}', x, 6.05, 2.2, M, room, power=40)
    for k, x in enumerate((-0.6, 0.4, 1.4)):
        stool(f'Stool {k}', x, 5.45, M, stools, height=0.7)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 420, size=(3, 2), coll=room)
    L.area('City fill', (2.5, 7.5, 2.0), (0, 4, 1.0), (0.55, 0.6, 1.0), 120, size=(5, 2), coll=room)
    return s, room, fx, [('Kitchen island', island), ('Kitchen stools', stools)]


def home_pool():
    """A pool in the hills at night: lit water across the frame, loungers, palms, the city lights below."""
    s, room, fx = setup()
    M = materials()
    loungers, palms = L.collection('Pool loungers'), L.collection('Pool palms')
    world(s, (0.04, 0.04, 0.1), 0.4)
    sky('Sky', 'dusk', room, y=160, seed=7)
    city_card('City lights', room, y=90, width=160, height=8, seed=21, z0=-6.5, strength=1.6)
    L.plane('Deck', (0, 5.0, 0), (30, 4.0), L.mat('Limestone', (0.6, 0.56, 0.5), rough=0.5), coll=room)
    L.plane('Far deck', (0, 9.6, 0), (30, 1.2), L.mat('Limestone far', (0.6, 0.56, 0.5), rough=0.5), coll=room)
    L.box('Pool', (0, 8.0, -0.4), (30, 2.4, 0.8), L.mat('Pool tile', (0.05, 0.35, 0.55), rough=0.3, emit=(0.1, 0.6, 0.9), strength=0.4), coll=room)
    L.plane('Pool water', (0, 8.0, -0.04), (30, 2.4), L.mat('Pool water', (0.2, 0.75, 0.9), rough=0.03, emit=(0.15, 0.7, 1.0), strength=1.2, transmission=0.5), coll=room)
    L.point('Pool glow L', (-2.5, 8.0, 0.3), (0.3, 0.8, 1.0), 200, radius=1.0, coll=room)
    L.point('Pool glow R', (2.5, 8.0, 0.3), (0.3, 0.8, 1.0), 200, radius=1.0, coll=room)
    for k, x in enumerate((-3.4, -2.1, 2.3, 3.6)):
        L.box(f'Lounger {k}', (x, 5.6, 0.2), (0.7, 1.9, 0.12), M['white'], bevel=0.03, coll=loungers)
        L.box(f'Lounger pad {k}', (x, 5.55, 0.3), (0.65, 1.8, 0.08), L.mat('Lounger pad', (0.92, 0.9, 0.86), rough=0.8), bevel=0.03, coll=loungers)
        bk = L.box(f'Lounger back {k}', (x, 6.4, 0.55), (0.65, 0.5, 0.08), L.mat('Lounger pad', (0.92, 0.9, 0.86), rough=0.8), bevel=0.03, coll=loungers)
        bk.rotation_euler.x = math.radians(55)
        L.box(f'Towel {k}', (x, 5.3, 0.36), (0.5, 0.6, 0.02), L.mat(f'Towel {k}', [(0.95, 0.5, 0.4), (0.3, 0.6, 0.9)][k % 2], rough=0.95), coll=loungers)
    palm('Palm L', -4.4, 12.0, palms, height=4.0, lean=0.1, seed=3, night=True)
    palm('Palm R', 4.9, 12.5, palms, height=4.3, lean=-0.12, seed=5, night=True)
    string_lights('Lights', -5, 5, 10.0, 3.6, room, n=26, sag=0.5)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (0.85, 0.85, 1.0), 300, size=(3, 2), coll=room)
    return s, room, fx, [('Pool loungers', loungers), ('Pool palms', palms)]


def home_beach():
    """Your own beach at sunrise: the sea, palms, a fire pit ringed with driftwood logs."""
    s, room, fx = setup()
    M = materials()
    fire, logs = L.collection('Bonfire'), L.collection('Driftwood logs')
    world(s, (0.6, 0.55, 0.6), 0.5)
    sky('Sky', 'sunrise', room, sun=(0.3, 0.86, 26, (255, 200, 140)), cloud=8, seed=4)
    sea('Sea', room, color=(0.05, 0.18, 0.25), y0=9.0, waves=0.12)
    L.plane('Sand', (0, 5.0, 0), (60, 10), sand('Sand'), coll=room)
    L.plane('Wet sand', (0, 9.6, -0.01), (60, 1.6), L.mat('Wet sand', (0.3, 0.24, 0.17), rough=0.2, coat=0.4), coll=room)
    L.plane('Foam', (0, 10.2, 0.0), (60, 0.25), L.mat('Foam', (0.9, 0.92, 0.95), rough=0.6), coll=room)
    palm('Palm L', -4.6, 11.0, room, height=4.0, lean=0.2, seed=2)
    palm('Palm R', 5.0, 12.0, room, height=4.4, lean=-0.18, seed=6)
    # Fire pit with flames, logs round it.
    L.cylinder('Pit ring', (0.9, 6.4, 0.08), 0.6, 0.16, L.mat('Pit stones', (0.25, 0.23, 0.22), rough=0.9), coll=fire)
    flame = L.mat('Flame', (1.0, 0.5, 0.1), rough=0.5, emit=(1.0, 0.45, 0.08), strength=14)
    rng = random.Random(3)
    for k in range(9):
        a = 2 * math.pi * k / 9
        hgt = rng.uniform(0.45, 0.85)
        fl = L.lathe(f'Flame {k}', [(0.0, 0.0), (0.1, 0.0), (0.07, hgt * 0.4), (0.0, hgt)], (0.9 + 0.2 * math.cos(a), 6.4 + 0.12 * math.sin(a), 0.12), flame, coll=fire, steps=12)
        fl.rotation_euler = (rng.uniform(-.2, .2), rng.uniform(-.2, .2), 0)
    L.point('Fire light', (0.9, 6.4, 0.6), (1.0, 0.55, 0.2), 400, radius=0.3, coll=fire)
    wood = L.mat('Driftwood', (0.45, 0.38, 0.3), rough=0.9)
    for k, (x, y, rz) in enumerate(((-0.6, 6.2, 0.2), (2.5, 6.6, -0.3), (0.9, 7.5, 1.5))):
        L.cylinder(f'Log {k}', (x, y, 0.16), 0.16, 1.5, wood, rot=(0, math.radians(90), rz), verts=16, coll=logs)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.85, 0.75), 380, size=(3, 2), coll=room)
    sun('Sun', (82, 0, 200), (1.0, 0.75, 0.55), 2.5, coll=room)
    return s, room, fx, [('Bonfire', fire), ('Driftwood logs', logs)]


# ================================================================ The precinct

def precinct_shell(room, M, BW=7.6, upper=(0.82, 0.8, 0.72), lower=(0.08, 0.14, 0.3)):
    L.plane('Floor', (0, 6, 0), (30, 14), bricks('Precinct tile', (0.55, 0.56, 0.55), (0.45, 0.47, 0.47), (0.3, 0.3, 0.3), scale=1.6, width=0.5, height=0.5, rough=0.3, coat=0.2, offset=0.0), coll=room)
    L.wall('Upper wall', (0, BW, 2.6), (16, 3.2), bricks('Block wall', upper, tuple(c * 0.95 for c in upper), tuple(c * 0.8 for c in upper), scale=1.0, width=0.4, height=0.2, rough=0.8), coll=room)
    L.wall('Lower wall', (0, BW - 0.01, 0.55), (16, 1.1), L.mat('Lower wall', lower, rough=0.5, coat=0.3), coll=room)
    ceiling('Ceiling', 3, 9, (0.7, 0.7, 0.68), room)
    for k, x in enumerate((-3, 0, 3)):
        L.box(f'Strip light {k}', (x, 6.0, 3.13), (1.4, 0.3, 0.03), L.emission(f'Strip {k}', (0.95, 0.98, 1.0), 6), coll=room)


def precinct_seal(name, x, y, z, r, coll):
    return round_card(name, x, y, z, r, coll, lambda im, d: seal(im, d))


def police_desk():
    """The front desk: a high counter behind glass, the department seal, a wanted board, a waiting bench."""
    s, room, fx = setup()
    M = materials()
    desk, bench = L.collection('Front desk'), L.collection('Waiting bench')
    precinct_shell(room, M)
    BW = 7.6
    precinct_seal('Seal', 0.9, BW - 0.03, 2.55, 0.42, room)
    for k, (x, c) in enumerate(((-0.1, (0.1, 0.15, 0.45)), (1.9, (0.7, 0.1, 0.1)))):
        L.cylinder(f'Flag pole {k}', (x, BW - 0.3, 1.2), 0.02, 2.4, M['brass'], coll=room)
        fl = L.box(f'Flag {k}', (x + 0.02, BW - 0.3, 1.85), (0.04, 0.55, 0.8), L.mat(f'Flag {k}', c, rough=0.8, sheen=0.5), coll=room)
    board = texture('wanted', 900, 600, lambda im, d: (d.rectangle([0, 0, 900, 600], fill=(170, 125, 80, 255)), [(d.rectangle([30 + (i % 5) * 172, 30 + (i // 5) * 280, 170 + (i % 5) * 172, 270 + (i // 5) * 280], fill=(240, 236, 225, 255)), d.ellipse([70 + (i % 5) * 172, 60 + (i // 5) * 280, 130 + (i % 5) * 172, 130 + (i // 5) * 280], fill=(60, 60, 60, 255)), d.rectangle([60 + (i % 5) * 172, 140 + (i // 5) * 280, 140 + (i % 5) * 172, 200 + (i // 5) * 280], fill=(60, 60, 60, 255))) for i in range(10)]))
    L.box('Board frame', (-3.2, BW - 0.03, 1.9), (1.9, 0.04, 1.3), M['oak'], coll=room)
    L.wall('Wanted board', (-3.2, BW - 0.06, 1.9), (1.8, 1.2), L.image_mat('Wanted', board, rough=0.8), coll=room)
    L.box('Door', (3.6, BW - 0.04, 1.1), (1.0, 0.06, 2.2), L.mat('Steel door', (0.3, 0.35, 0.4), rough=0.4, metal=0.5), coll=room)
    L.box('Door window', (3.6, BW - 0.08, 1.6), (0.3, 0.02, 0.4), M['glass'], coll=room)
    # The front desk (right of centre): wood front, high top, security glass, a bell and a sign-in book.
    L.box('Desk front', (1.2, 6.1, 0.6), (3.0, 0.6, 1.2), M['oak'], bevel=0.02, coll=desk)
    L.box('Desk band', (1.2, 5.79, 0.85), (3.0, 0.02, 0.12), L.mat('Desk band', (0.08, 0.14, 0.3), rough=0.4), coll=desk)
    L.box('Desk top', (1.2, 6.05, 1.22), (3.1, 0.75, 0.05), M['walnut'], coll=desk)
    L.box('Security glass', (1.2, 6.25, 1.75), (3.0, 0.02, 1.0), L.mat('Security glass', (0.85, 0.9, 0.95), rough=0.03, transmission=0.9, ior=1.5), coll=desk)
    L.box('Glass frame', (1.2, 6.25, 2.26), (3.05, 0.05, 0.05), M['chrome'], coll=desk)
    L.box('Speak slot', (1.2, 6.23, 1.3), (0.5, 0.03, 0.1), M['chrome'], coll=desk)
    L.box('Sign-in book', (0.5, 5.9, 1.26), (0.36, 0.26, 0.03), L.mat('Ledger', (0.15, 0.2, 0.35), rough=0.6), coll=desk)
    L.sphere('Desk bell', (1.9, 5.9, 1.27), 0.05, M['chrome'], coll=desk)
    L.box('Monitor', (2.2, 6.45, 1.45), (0.5, 0.04, 0.32), M['gloss'], coll=desk)
    # A waiting bench on the left.
    L.box('Bench seat', (-2.6, 6.4, 0.45), (2.2, 0.45, 0.06), M['oak'], coll=bench)
    L.box('Bench back', (-2.6, 6.62, 0.8), (2.2, 0.05, 0.5), M['oak'], coll=bench)
    for x in (-3.6, -1.6):
        L.box('Bench leg', (x, 6.4, 0.22), (0.06, 0.4, 0.44), M['chrome'], coll=bench)
    L.lathe('Coffee cup', [(0.0, 0.0), (0.035, 0.0), (0.045, 0.11), (0.0, 0.11)], (-3.1, 6.4, 0.48), L.mat('Cup', (0.95, 0.95, 0.92), rough=0.5), coll=bench)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (0.95, 0.97, 1.0), 380, size=(3, 2), coll=room)
    return s, room, fx, [('Front desk', desk), ('Waiting bench', bench)]


def police_interview():
    """The interview room: grey walls, a one-way mirror, a steel table under one hanging lamp."""
    s, room, fx = setup()
    M = materials()
    table = L.collection('Interview table')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Linoleum', (0.18, 0.19, 0.2), rough=0.4, coat=0.2), coll=room)
    BW = 7.0
    L.wall('Back wall', (0, BW, 2.0), (16, 4.4), L.mat('Grey paint', (0.32, 0.34, 0.35), rough=0.9), coll=room)
    L.box('Mirror frame', (0.0, BW - 0.03, 1.55), (3.4, 0.06, 1.3), M['black'], coll=room)
    L.box('One-way mirror', (0.0, BW - 0.07, 1.55), (3.2, 0.02, 1.15), L.mat('One-way', (0.04, 0.045, 0.05), rough=0.03, metal=0.8, coat=1.0), coll=room)
    L.box('Camera', (3.4, BW - 0.2, 2.9), (0.2, 0.3, 0.14), M['black'], coll=room)
    L.sphere('Camera tally', (3.4, BW - 0.36, 2.9), 0.02, L.emission('Rec', (1, 0.05, 0.05), 25), coll=room)
    L.box('Wall clock', (-3.0, BW - 0.03, 2.6), (0.35, 0.04, 0.35), M['white'], coll=room)
    L.box('Door', (-3.3, BW - 0.04, 1.1), (1.0, 0.06, 2.2), L.mat('Steel door', (0.25, 0.28, 0.3), rough=0.4, metal=0.5), coll=room)
    ceiling('Ceiling', 3, 9, (0.2, 0.2, 0.2), room)
    # Steel table, two chairs, a file and a cup of coffee, the lamp over it.
    steel = L.mat('Steel', (0.55, 0.57, 0.6), rough=0.35, metal=1.0)
    L.box('Table top', (0.3, 5.7, 0.76), (1.8, 0.9, 0.04), steel, coll=table)
    for x in (-0.5, 1.1):
        for y in (5.35, 6.05):
            L.box('Table leg', (x, y, 0.37), (0.05, 0.05, 0.74), steel, coll=table)
    L.box('Case file', (0.0, 5.6, 0.79), (0.32, 0.24, 0.02), L.mat('Manila', (0.8, 0.65, 0.4), rough=0.8), coll=table)
    for k in range(3):
        ph = L.box(f'Photo {k}', (0.35 + k * 0.17, 5.55 + (k % 2) * 0.05, 0.785), (0.13, 0.1, 0.004), M['white'], coll=table)
        ph.rotation_euler.z = 0.1 * (k - 1)
    L.lathe('Coffee', [(0.0, 0.0), (0.04, 0.0), (0.05, 0.12), (0.0, 0.12)], (0.95, 5.7, 0.78), L.mat('Paper cup', (0.95, 0.93, 0.88), rough=0.6), coll=table)
    for k, (y, rz) in enumerate(((6.45, 0), (4.95, math.pi))):
        L.box(f'Chair seat {k}', (0.3, y, 0.46), (0.45, 0.42, 0.04), steel, coll=table)
        L.box(f'Chair back {k}', (0.3, y + (0.2 if k == 0 else -0.2), 0.75), (0.45, 0.03, 0.5), steel, coll=table)
        for dx in (-0.2, 0.2):
            for dy in (-0.18, 0.18):
                L.box(f'Chair leg {k}', (0.3 + dx, y + dy, 0.22), (0.03, 0.03, 0.44), steel, coll=table)
    L.cylinder('Lamp cord', (0.3, 5.7, 2.6), 0.006, 1.0, M['black'], coll=room)
    L.lathe('Lamp shade', [(0.05, 0.0), (0.3, -0.22), (0.0, -0.22)], (0.3, 5.7, 2.1), L.mat('Lamp shade', (0.1, 0.2, 0.15), rough=0.4, metal=0.5), coll=room)
    L.spot('Lamp', (0.3, 5.7, 1.95), (0.3, 5.7, 0), (1.0, 0.9, 0.7), 400, size_deg=70, blend=0.6, radius=0.1, coll=room, volume=False)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (0.85, 0.9, 1.0), 160, size=(3, 2), coll=room)
    return s, room, fx, [('Interview table', table)]


def police_briefing():
    """The briefing room: a blue backdrop with the badge, flags, a podium and road-safety cones."""
    s, room, fx = setup()
    M = materials()
    podium, cones = L.collection('Briefing podium'), L.collection('Traffic cones')
    precinct_shell(room, M, BW=7.8, upper=(0.86, 0.86, 0.84), lower=(0.86, 0.86, 0.84))
    def backdrop(im, d):
        w, h = im.size
        d.rectangle([0, 0, w, h], fill=(18, 40, 95, 255))
        from PIL import Image
        for row, y in enumerate(range(90, h, 200)):
            for x in range(-100 if row % 2 else 100, w + 200, 400):
                b = Image.new('RGBA', (140, 140), (0, 0, 0, 0))
                from PIL import ImageDraw
                seal(b, ImageDraw.Draw(b), ring=(220, 225, 235), field=(18, 40, 95))
                im.alpha_composite(b, (x - 70, y - 70))
        d.rectangle([0, h - 70, w, h], fill=(220, 170, 50, 255))
    bd = texture('briefing-backdrop', 1600, 760, backdrop)
    L.wall('Backdrop', (0, 7.2, 1.55), (5.2, 2.5), L.image_mat('Backdrop', bd, rough=0.7), coll=room)
    for k, (x, c) in enumerate(((-3.1, (0.1, 0.15, 0.45)), (3.1, (0.75, 0.1, 0.1)))):
        L.cylinder(f'Flag pole {k}', (x, 7.0, 1.2), 0.02, 2.4, M['brass'], coll=room)
        L.sphere(f'Flag finial {k}', (x, 7.0, 2.43), 0.05, M['gold'], coll=room)
        L.box(f'Flag {k}', (x + 0.3, 7.0, 1.85), (0.6, 0.04, 0.85), L.mat(f'Flag {k}', c, rough=0.8, sheen=0.5), coll=room)
    # The podium with the seal, right of centre.
    L.box('Podium', (1.3, 5.3, 0.58), (0.7, 0.5, 1.16), L.mat('Podium wood', (0.24, 0.13, 0.07), rough=0.35, coat=0.5), bevel=0.02, coll=podium)
    L.box('Podium top', (1.3, 5.25, 1.18), (0.8, 0.6, 0.04), M['walnut'], coll=podium)
    precinct_seal('Podium seal', 1.3, 5.04, 0.8, 0.2, podium)
    mic = L.cylinder('Podium mic', (1.3, 5.15, 1.33), 0.01, 0.28, M['black'], coll=podium)
    mic.rotation_euler.x = math.radians(-20)
    # Road-safety cones and an easel with a poster (left).
    cone = L.mat('Cone', (1.0, 0.35, 0.05), rough=0.5)
    band = L.mat('Cone band', (0.95, 0.95, 0.95), rough=0.3)
    for k, x in enumerate((-2.6, -1.9, -1.2)):
        L.box(f'Cone base {k}', (x, 5.6, 0.02), (0.38, 0.38, 0.04), cone, coll=cones)
        L.lathe(f'Cone {k}', [(0.0, 0.0), (0.15, 0.0), (0.03, 0.7), (0.0, 0.7)], (x, 5.6, 0.04), cone, coll=cones)
        L.lathe(f'Cone band {k}', [(0.0, 0.0), (0.1, 0.0), (0.075, 0.12), (0.0, 0.12)], (x, 5.6, 0.3), band, coll=cones)
    def road_poster(im, d):
        w, h = im.size
        d.rectangle([0, 0, w, h], fill=(255, 210, 40, 255))
        d.polygon([(w / 2, 60), (w - 60, h - 200), (60, h - 200)], fill=(20, 20, 20, 255))
        d.polygon([(w / 2, 110), (w - 100, h - 225), (100, h - 225)], fill=(255, 210, 40, 255))
        d.rectangle([w / 2 - 14, 190, w / 2 + 14, h - 330], fill=(20, 20, 20, 255))
        d.ellipse([w / 2 - 18, h - 300, w / 2 + 18, h - 264], fill=(20, 20, 20, 255))
        f = font(70)
        for i, t in enumerate(('SLOW', 'DOWN')):
            tw = d.textlength(t, font=f)
            d.text(((w - tw) / 2, h - 180 + i * 80), t, font=f, fill=(20, 20, 20, 255))
    rp = texture('road-poster', 500, 700, road_poster)
    L.wall('Road poster', (-3.4, 6.4, 1.35), (0.75, 1.05), L.image_mat('Road poster', rp, rough=0.6), coll=cones)
    for dx in (-0.3, 0.3):
        lg = L.box('Easel leg', (-3.4 + dx, 6.45, 0.75), (0.03, 0.03, 1.5), M['black'], coll=cones)
        lg.rotation_euler.y = -dx * 0.3
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.97, 0.94), 420, size=(3, 2), coll=room)
    L.area('Backdrop wash', (0, 5.0, 3.0), (0, 7.2, 1.5), (1, 1, 1), 160, size=(4, 0.5), coll=room)
    return s, room, fx, [('Briefing podium', podium), ('Traffic cones', cones)]


# ================================================================ The courthouse

def court_hallway():
    """The courthouse hall: marble floor, tall arched windows with daylight, wooden benches, bronze doors."""
    s, room, fx = setup()
    M = materials()
    benches = L.collection('Hallway bench')
    world(s, (0.7, 0.75, 0.85), 0.4)
    L.plane('Floor', (0, 6, 0), (30, 16), bricks('Hall marble', (0.75, 0.72, 0.66), (0.55, 0.52, 0.48), (0.3, 0.28, 0.26), scale=0.8, width=0.6, height=0.6, rough=0.12, coat=0.4, offset=0.0), coll=room)
    BW = 8.4
    stone = L.mat('Stone', (0.78, 0.74, 0.66), rough=0.7)
    L.wall('Back wall', (0, BW, 3.0), (18, 6.4), stone, coll=room)
    sky('Sky', 'day', room, y=40, cloud=6, seed=11, strength=1.4)
    for k, x in enumerate((-4.2, -1.4, 1.4, 4.2)):
        # A tall arched window: a cut-out of light framed by stone columns.
        L.box(f'Window {k}', (x, BW - 0.02, 2.4), (1.4, 0.04, 3.2), L.emission(f'Window light {k}', (0.92, 0.95, 1.0), 2.8), coll=room)
        L.cylinder(f'Arch {k}', (x, BW - 0.02, 4.0), 0.7, 0.04, L.emission(f'Arch light {k}', (0.92, 0.95, 1.0), 2.8), rot=(math.radians(90), 0, 0), coll=room)
        for j in range(3):
            L.box(f'Muntin {k}{j}', (x, BW - 0.06, 1.2 + j * 1.1), (1.4, 0.04, 0.04), M['black'], coll=room)
        L.box(f'Muntin v {k}', (x, BW - 0.06, 2.8), (0.04, 0.04, 3.9), M['black'], coll=room)
        L.box(f'Pilaster {k}', (x + 1.4, BW - 0.15, 2.8), (0.5, 0.3, 5.6), stone, coll=room)
        if k == 0:
            L.box(f'Pilaster {k} l', (x - 1.4, BW - 0.15, 2.8), (0.5, 0.3, 5.6), stone, coll=room)
    L.box('Cornice', (0, BW - 0.25, 5.2), (18, 0.5, 0.3), stone, coll=room)
    for k, y in enumerate((5.0, 6.5, 8.0)):
        L.area(f'Sun patch {k}', (-2 + k * 2, y - 1.0, 5.5), (-2 + k * 2, y, 0), (1, 0.95, 0.85), 300, size=(1.2, 2.5), coll=room)
    # Benches against the wall, left and right.
    bench_wood = L.mat('Bench wood', (0.25, 0.13, 0.06), rough=0.35, coat=0.4)
    for k, x in enumerate((-2.8, 2.8)):
        L.box(f'Bench seat {k}', (x, 7.6, 0.46), (2.0, 0.5, 0.07), bench_wood, coll=benches)
        L.box(f'Bench back {k}', (x, 7.85, 0.85), (2.0, 0.06, 0.65), bench_wood, coll=benches)
        for dx in (-0.9, 0.9):
            L.box(f'Bench end {k}', (x + dx, 7.65, 0.42), (0.07, 0.55, 0.84), bench_wood, coll=benches)
    L.lathe('Bin', [(0.0, 0.0), (0.18, 0.0), (0.18, 0.75), (0.0, 0.75)], (0.0, 7.9, 0), M['brass'], coll=room)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.97, 0.92), 350, size=(3, 2), coll=room)
    L.area('Window fill', (0, 7.5, 3.0), (0, 3, 1.0), (0.85, 0.9, 1.0), 300, size=(8, 3), coll=room)
    return s, room, fx, [('Hallway bench', benches)]


def court_witness():
    """The witness stand close up: the panelled box with its microphone, the judge's bench beside it, the seal."""
    s, room, fx = setup()
    M = materials()
    box, bench = L.collection('Witness box'), L.collection('Judge bench')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Court carpet', (0.3, 0.06, 0.06), rough=0.95), coll=room)
    BW = 7.8
    panel = L.mat('Court panel', (0.22, 0.11, 0.05), rough=0.35, coat=0.4)
    L.wall('Back wall', (0, BW, 2.2), (16, 4.4), panel, coll=room)
    for k in range(13):
        L.box(f'Panel stile {k}', (-6 + k * 1.0, BW - 0.03, 2.0), (0.08, 0.04, 4.0), L.mat('Stile', (0.15, 0.07, 0.03), rough=0.35, coat=0.4), coll=room)
    L.box('Dado rail', (0, BW - 0.04, 1.2), (16, 0.05, 0.06), M['brass'], coll=room)
    round_card('Court seal', -0.8, BW - 0.05, 2.75, 0.5, room, lambda im, d: seal(im, d, ring=(212, 175, 90), field=(110, 30, 25)))
    for k, (x, c) in enumerate(((-3.6, (0.1, 0.15, 0.45)), (0.6, (0.6, 0.08, 0.1)))):
        L.cylinder(f'Flag pole {k}', (x, BW - 0.35, 1.3), 0.02, 2.6, M['brass'], coll=room)
        L.box(f'Flag {k}', (x + 0.02, BW - 0.35, 2.0), (0.04, 0.5, 0.85), L.mat(f'Flag {k}', c, rough=0.8, sheen=0.5), coll=room)
    ceiling('Ceiling', 3, 9, (0.25, 0.2, 0.16), room, z=3.6)
    # The judge's bench, raised, on the left; a green banker's lamp and the gavel.
    L.box('Bench front', (-1.6, 6.6, 0.75), (3.2, 0.7, 1.5), panel, bevel=0.02, coll=bench)
    for k in range(4):
        L.box(f'Bench inset {k}', (-2.8 + k * 0.8, 6.24, 0.75), (0.62, 0.02, 1.2), L.mat('Inset', (0.18, 0.09, 0.04), rough=0.35, coat=0.4), coll=bench)
    L.box('Bench top', (-1.6, 6.6, 1.52), (3.3, 0.85, 0.06), M['walnut'], coll=bench)
    L.box('Lamp base', (-0.8, 6.7, 1.6), (0.1, 0.1, 0.1), M['brass'], coll=bench)
    L.cylinder('Lamp shade', (-0.8, 6.7, 1.75), 0.1, 0.35, L.mat('Banker green', (0.02, 0.25, 0.1), rough=0.2, coat=0.8, emit=(0.1, 0.6, 0.2), strength=0.3), rot=(0, math.radians(90), 0), coll=bench)
    L.point('Lamp light', (-0.8, 6.65, 1.62), WARM, 30, radius=0.05, coll=bench)
    L.cylinder('Gavel head', (-1.8, 6.5, 1.6), 0.04, 0.14, M['walnut'], rot=(0, math.radians(90), 0), coll=bench)
    L.cylinder('Gavel block', (-1.6, 6.5, 1.56), 0.07, 0.03, M['walnut'], coll=bench)
    chair('Judge chair', -1.6, 7.2, M, bench)
    # The witness box on the right: a low panelled rail with a microphone on a gooseneck.
    L.box('Box front', (1.7, 5.6, 0.55), (1.5, 0.08, 1.1), panel, bevel=0.01, coll=box)
    L.box('Box side', (0.95, 6.0, 0.55), (0.08, 0.8, 1.1), panel, bevel=0.01, coll=box)
    L.box('Box rail', (1.7, 5.6, 1.12), (1.6, 0.16, 0.05), M['walnut'], coll=box)
    L.box('Box inset', (1.7, 5.55, 0.55), (1.2, 0.02, 0.8), L.mat('Inset', (0.18, 0.09, 0.04), rough=0.35, coat=0.4), coll=box)
    neck = L.cylinder('Gooseneck', (1.4, 5.62, 1.32), 0.008, 0.4, M['black'], coll=box)
    neck.rotation_euler.x = math.radians(-25)
    L.cylinder('Witness mic', (1.4, 5.53, 1.5), 0.016, 0.1, M['black'], rot=(math.radians(-60), 0, 0), coll=box)
    L.box('Water jug', (2.1, 5.6, 1.22), (0.1, 0.1, 0.18), M['glass'], coll=box)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 380, size=(3, 2), coll=room)
    L.area('Wall wash', (0, 6.8, 3.4), (0, 7.8, 1.8), WARM, 160, size=(6, 0.3), coll=room)
    return s, room, fx, [('Witness box', box), ('Judge bench', bench)]



# ================================================================ City landmarks (one corner each)

def ring(name, loc, r, thick, material, coll, rot=(math.radians(90), 0, 0)):
    """A torus (a hoop facing the camera by default)."""
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick, major_segments=96, minor_segments=8, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    for c in ob.users_collection:
        c.objects.unlink(ob)
    coll.objects.link(ob)
    ob.data.materials.append(material)
    return ob


def ferris_wheel(name, x, y, z, r, coll, night=True):
    steel = L.mat(name + ' steel', (0.85, 0.85, 0.88), rough=0.3, metal=0.8)
    bulbs = L.emission(name + ' bulbs', (1.0, 0.7, 0.9), 8 if night else 0.5)
    ring(name + ' rim', (x, y, z), r, 0.1, steel, coll)
    ring(name + ' rim glow', (x, y - 0.12, z), r * 0.97, 0.05, bulbs, coll)
    ring(name + ' inner', (x, y, z), r * 0.55, 0.06, bulbs, coll)
    for k in range(16):
        a = 2 * math.pi * k / 16
        sp = L.box(f'{name} spoke {k}', (x + r / 2 * math.cos(a), y, z + r / 2 * math.sin(a)), (r, 0.05, 0.05), steel, coll=coll)
        sp.rotation_euler.y = -a
        L.box(f'{name} gondola {k}', (x + r * math.cos(a), y - 0.2, z + r * math.sin(a) - 0.5), (0.7, 0.6, 0.7), L.mat(f'{name} cab {k}', [(0.9, 0.2, 0.3), (0.2, 0.5, 0.9), (0.95, 0.8, 0.2), (0.2, 0.75, 0.5)][k % 4], rough=0.4, emit=(1, 0.85, 0.6), strength=0.6 if night else 0), bevel=0.05, coll=coll)
    for sgn in (-1, 1):
        lg = L.box(f'{name} leg {sgn}', (x + sgn * r * 0.35, y + 0.4, z / 2), (0.15, 0.15, z * 1.1), steel, coll=coll)
        lg.rotation_euler.y = sgn * 0.33
    L.cylinder(name + ' hub', (x, y - 0.1, z), 0.4, 0.3, steel, rot=(math.radians(90), 0, 0), coll=coll)


def landmark_pier():
    """The boardwalk at dusk: planks and a rail over the sea, a lit Ferris wheel, string lights."""
    s, room, fx = setup()
    M = materials()
    bench, lamp = L.collection('Pier bench'), L.collection('Pier lamp')
    world(s, (0.2, 0.15, 0.25), 0.5)
    sky('Sky', 'dusk', room, cloud=5, seed=9)
    sea('Sea', room, color=(0.03, 0.04, 0.08), y0=8.0, waves=0.15)
    L.plane('Boardwalk', (0, 5.5, 0), (40, 7), bricks('Boardwalk', (0.42, 0.3, 0.2), (0.36, 0.25, 0.16), (0.08, 0.06, 0.04), scale=1.0, width=3.0, height=0.16, rough=0.6, offset=0.3), coll=room)
    wood_rail = L.mat('Rail wood', (0.35, 0.24, 0.15), rough=0.6)
    L.box('Rail top', (0, 8.9, 1.05), (40, 0.1, 0.08), wood_rail, coll=room)
    L.box('Rail mid', (0, 8.9, 0.6), (40, 0.05, 0.06), wood_rail, coll=room)
    for k in range(25):
        L.box(f'Rail post {k}', (-12 + k * 1.0, 8.9, 0.52), (0.1, 0.1, 1.05), wood_rail, coll=room)
    ferris_wheel('Wheel', 5.8, 18, 9.5, 8.0, room)
    string_lights('Lights', -9, 9, 8.8, 2.8, room, n=34, sag=0.3, color=(1.0, 0.75, 0.6))
    for x in (-9, 0, 9):
        L.cylinder('Light pole', (x, 8.9, 1.5), 0.04, 3.0, wood_rail, coll=room)
    # A bench (left) and an old lamp post (right).
    for k in range(4):
        L.box(f'Bench slat {k}', (-2.4, 6.3 + k * 0.1, 0.46), (1.8, 0.07, 0.04), wood_rail, coll=bench)
    for k in range(3):
        L.box(f'Bench back slat {k}', (-2.4, 6.75, 0.62 + k * 0.14), (1.8, 0.04, 0.08), wood_rail, coll=bench)
    for x in (-3.2, -1.6):
        L.box('Bench iron', (x, 6.5, 0.4), (0.06, 0.5, 0.8), M['black'], coll=bench)
    L.cylinder('Lamp post', (2.4, 6.6, 1.6), 0.06, 3.2, M['black'], coll=lamp)
    L.sphere('Lamp globe', (2.4, 6.6, 3.3), 0.2, L.emission('Pier globe', WARM, 12), coll=lamp)
    L.point('Lamp light', (2.4, 6.4, 3.2), WARM, 300, radius=0.2, coll=lamp)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.8, 0.8), 380, size=(3, 2), coll=room)
    return s, room, fx, [('Pier bench', bench), ('Pier lamp', lamp)]


def led_panel(im, d, palette, seed=1):
    w, h = im.size
    rng = random.Random(seed)
    d.rectangle([0, 0, w, h], fill=(10, 8, 20, 255))
    for k in range(18):
        c = rng.choice(palette)
        cx, cy, r = rng.randint(0, w), rng.randint(0, h), rng.randint(h // 8, h // 2)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c + (255,))
    for x in range(0, w, 12):
        d.line([(x, 0), (x, h)], fill=(0, 0, 0, 255), width=3)
    for y in range(0, h, 12):
        d.line([(0, y), (w, y)], fill=(0, 0, 0, 255), width=3)


def tv_camera(name, x, y, M, coll, turn=0.0):
    parts = []
    parts.append(L.cylinder(name + ' pedestal', (x, y, 0.55), 0.08, 1.1, M['chrome'], coll=coll))
    parts.append(L.cylinder(name + ' base', (x, y, 0.06), 0.4, 0.12, M['black'], coll=coll))
    parts.append(L.box(name + ' body', (x, y, 1.3), (0.3, 0.6, 0.35), M['black'], bevel=0.02, coll=coll))
    parts.append(L.cylinder(name + ' lens', (x, y + 0.38, 1.3), 0.11, 0.25, M['gloss'], rot=(math.radians(90), 0, 0), coll=coll))
    parts.append(L.box(name + ' prompter', (x, y + 0.5, 1.3), (0.4, 0.04, 0.32), M['glass'], coll=coll))
    parts.append(L.sphere(name + ' tally', (x, y + 0.2, 1.5), 0.025, L.emission('Tally', (1, 0.05, 0.05), 25), coll=coll))
    for p in parts:
        p.rotation_euler.z += turn


def landmark_musicshow():
    """A TV music show stage: glossy floor, an LED wall, light rigs overhead, cameras on pedestals."""
    s, room, fx = setup()
    M = materials()
    cams, table = L.collection('Stage cameras'), L.collection('Fansign table')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Stage gloss', (0.03, 0.03, 0.05), rough=0.08, coat=1.0), coll=room)
    L.wall('Back wall', (0, 9.0, 3.0), (20, 6.4), L.mat('Black', (0.01, 0.01, 0.012), rough=0.9), coll=room)
    led = texture('musicshow-led', 1600, 700, lambda im, d: led_panel(im, d, [(255, 90, 170), (120, 90, 255), (90, 210, 255), (255, 220, 120)], seed=3))
    L.wall('LED wall', (0, 8.6, 2.2), (8.5, 3.7), L.image_mat('LED wall', led, emit_strength=1.6, rough=0.2), coll=room)
    for sgn in (-1, 1):
        L.wall(f'LED tower {sgn}', (sgn * 5.4, 8.0, 2.0), (1.4, 4.0), L.image_mat(f'LED tower {sgn}', led, emit_strength=1.3, rough=0.2), coll=room)
    L.box('Riser', (0, 7.6, 0.15), (7.0, 1.8, 0.3), L.mat('Riser', (0.9, 0.9, 0.95), rough=0.3, emit=(0.8, 0.5, 1.0), strength=0.3), coll=room)
    V.truss('Truss', -6, 6, 6.5, 3.6, room, M['chrome'])
    for k in range(7):
        x = -4.5 + k * 1.5
        V.moving_head(f'Head {k}', (x, 6.5, 3.4), room, M['black'], (1.0, 0.5, 0.9) if k % 2 else (0.5, 0.7, 1.0))
        L.spot(f'Beam {k}', (x, 6.5, 3.3), (x * 0.4, 4.5, 0), (1.0, 0.5, 0.9) if k % 2 else (0.5, 0.7, 1.0), 300, size_deg=12, blend=0.5, coll=room, volume=True)
    L.haze((-8, 3, 0), (8, 9, 4), density=0.01, coll=fx)
    tv_camera('Cam L', -2.6, 4.8, M, cams, turn=math.radians(-160))
    tv_camera('Cam R', 2.8, 5.2, M, cams, turn=math.radians(155))
    # The fan-sign table (used on its own tile): long table, name cards, gifts.
    cloth = L.mat('Table cloth', (0.95, 0.85, 0.9), rough=0.9, sheen=0.5)
    L.box('Fansign top', (0, 5.0, 0.75), (2.6, 0.7, 0.04), cloth, coll=table)
    L.box('Fansign skirt', (0, 4.66, 0.4), (2.6, 0.02, 0.74), cloth, coll=table)
    for k in range(5):
        L.box(f'Album {k}', (-0.9 + k * 0.45, 4.95, 0.79), (0.3, 0.3, 0.02), L.mat(f'Album {k}', [(0.95, 0.4, 0.6), (0.4, 0.5, 0.95), (0.95, 0.85, 0.3)][k % 3], rough=0.5), coll=table)
    L.box('Gift', (1.1, 5.1, 0.9), (0.25, 0.25, 0.25), L.mat('Gift', (0.85, 0.15, 0.3), rough=0.5), coll=table)
    L.sphere('Plush', (-1.15, 5.1, 0.88), 0.11, L.mat('Plush', (0.95, 0.9, 0.7), rough=1.0, sheen=1.0), coll=table)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.9, 1.0), 420, size=(3, 2), coll=room)
    return s, room, fx, [('Stage cameras', cams), ('Fansign table', table)]


def landmark_academy():
    """The trainees' practice room: a mirror wall, a sprung floor, a barre, speakers, the clock at midnight."""
    s, room, fx = setup()
    M = materials()
    barre, spk = L.collection('Barre'), L.collection('Practice speaker')
    L.plane('Floor', (0, 3, 0), (30, 20), oak_floor('Practice floor', (0.48, 0.32, 0.18)), coll=room)
    BW = 7.8
    L.plane('Rear wall', (0, -2.5, 2.0), (16, 4.4), L.mat('Rear wall', (0.8, 0.8, 0.82), rough=0.8), rot=(math.radians(90), 0, math.radians(180)), coll=room)
    poster('Rear poster', 1.5, -2.45, 1.8, 1.4, 1.0, room, seed=77, title='DEBUT')
    L.box('Rear ceiling', (0, -0.5, 3.2), (16, 6, 0.1), L.mat('Rear ceiling', (0.85, 0.85, 0.85), rough=0.8), coll=room)
    for k, x in enumerate((-3, 0, 3)):
        L.box(f'Rear light {k}', (x, 0.0, 3.13), (1.2, 1.2, 0.03), L.emission(f'Rear panel {k}', (1, 0.98, 0.95), 6), coll=room)
    L.wall('Back wall', (0, BW + 0.02, 2.0), (16, 4.4), L.mat('White wall', (0.85, 0.85, 0.86), rough=0.8), coll=room)
    L.box('Mirror', (0, BW - 0.03, 1.4), (9.0, 0.02, 2.2), L.mat('Practice mirror', (0.92, 0.93, 0.95), rough=0.01, metal=1.0), coll=room)
    for k in range(6):
        L.box(f'Mirror seam {k}', (-4.5 + k * 1.8, BW - 0.05, 1.4), (0.02, 0.01, 2.2), M['black'], coll=room)
    L.box('Clock', (3.6, BW - 0.04, 2.95), (0.5, 0.04, 0.22), M['black'], coll=room)
    clock = texture('clock', 300, 130, lambda im, d: (d.rectangle([0, 0, 300, 130], fill=(10, 10, 10, 255)), d.text((24, 18), '23:58', font=font(84), fill=(255, 60, 60, 255))))
    L.wall('Clock face', (3.6, BW - 0.07, 2.95), (0.46, 0.2), L.image_mat('Clock', clock, emit_strength=2, rough=0.4), coll=room)
    ceiling('Ceiling', 3, 9, (0.85, 0.85, 0.85), room)
    for k, x in enumerate((-3, 0, 3)):
        L.box(f'Panel light {k}', (x, 6.0, 3.13), (1.2, 1.2, 0.03), L.emission(f'Panel {k}', (1, 0.98, 0.95), 6), coll=room)
    for z in (0.95, 0.75):
        L.cylinder(f'Barre {z}', (0, BW - 0.25, z), 0.025, 9.0, M['oak'], rot=(0, math.radians(90), 0), coll=barre)
    for x in (-4.2, -1.4, 1.4, 4.2):
        L.box('Barre bracket', (x, BW - 0.14, 0.85), (0.04, 0.22, 0.04), M['chrome'], coll=barre)
    speaker('Speaker L', -3.4, BW - 0.6, 0.5, 0.95, M, spk)
    speaker('Speaker R', 3.4, BW - 0.6, 0.5, 0.95, M, spk)
    L.lathe('Water bottle', [(0.0, 0.0), (0.035, 0.0), (0.035, 0.2), (0.014, 0.25), (0.0, 0.25)], (-2.6, BW - 0.8, 0), L.mat('Bottle', (0.5, 0.8, 1.0), rough=0.1, transmission=0.7), coll=spk)
    L.box('Towel', (-2.9, BW - 0.8, 0.02), (0.5, 0.35, 0.04), L.mat('Towel', (0.95, 0.5, 0.6), rough=0.95), coll=spk)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1, 0.97, 0.95), 420, size=(3, 2), coll=room)
    return s, room, fx, [('Barre', barre), ('Practice speaker', spk)]


def landmark_stagedoor():
    """A West End stage door at night: an alley of old brick, the lit door sign, posters, a crowd barrier."""
    s, room, fx = setup()
    M = materials()
    barrier = L.collection('Crowd barrier')
    L.plane('Cobbles', (0, 6, 0), (30, 14), bump(bricks('Cobbles', (0.12, 0.11, 0.11), (0.09, 0.085, 0.085), (0.03, 0.03, 0.03), scale=3.0, width=0.3, height=0.2, rough=0.2, coat=0.6), scale=12, strength=0.2), coll=room)
    BW = 7.6
    brick = bricks('Old brick', (0.28, 0.14, 0.09), (0.22, 0.1, 0.07), (0.12, 0.11, 0.1), scale=4.0, width=0.5, height=0.25, rough=0.85)
    L.wall('Brick', (0, BW, 3.0), (18, 6.4), brick, coll=room)
    L.box('Stage door', (0.6, BW - 0.04, 1.15), (1.2, 0.08, 2.3), L.mat('Stage door', (0.05, 0.12, 0.08), rough=0.3, coat=0.6), coll=room)
    L.box('Door step', (0.6, BW - 0.2, 0.08), (1.6, 0.4, 0.16), L.mat('Step stone', (0.4, 0.38, 0.36), rough=0.8), coll=room)
    sign('Door sign', 'STAGE DOOR', 0.6, BW - 0.05, 2.65, 1.6, 0.36, room, bg=(240, 236, 220), fg=(20, 20, 20), glow=1.6)
    L.box('Canopy', (0.6, BW - 0.45, 2.95), (2.0, 0.9, 0.08), M['black'], coll=room)
    L.point('Door light', (0.6, BW - 0.6, 2.8), WARM, 200, radius=0.15, coll=room)
    for k, (x, t) in enumerate(((-3.0, 'TONIGHT'), (-1.6, 'ENCORE'), (2.7, 'MATINEE'), (4.1, 'LAST WEEKS'))):
        poster(f'Show poster {k}', x, BW - 0.03, 1.6, 1.0, 1.4, room, seed=60 + k, title=t, M=M)
    L.cylinder('Drain pipe', (-4.6, BW - 0.08, 3), 0.06, 6, M['black'], coll=room)
    L.wall('Night', (0, 30, 8), (60, 12), L.emission('Night', (0.02, 0.02, 0.05), 1), coll=room)
    # Barrier: steel crowd-control rail across behind the spot.
    steel = L.mat('Barrier steel', (0.7, 0.72, 0.74), rough=0.3, metal=1.0)
    for k, x0 in enumerate((-3.6, -1.4, 1.6)):
        L.box(f'Barrier top {k}', (x0 + 1.0, 6.4, 1.05), (2.0, 0.04, 0.04), steel, coll=barrier)
        L.box(f'Barrier bottom {k}', (x0 + 1.0, 6.4, 0.2), (2.0, 0.04, 0.04), steel, coll=barrier)
        for j in range(11):
            L.box(f'Barrier bar {k}{j}', (x0 + j * 0.2, 6.4, 0.62), (0.02, 0.02, 0.84), steel, coll=barrier)
        for dx in (0.05, 1.95):
            ft = L.box(f'Barrier foot {k}{dx}', (x0 + dx, 6.4, 0.03), (0.06, 0.6, 0.04), steel, coll=barrier)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (0.95, 0.85, 0.8), 360, size=(3, 2), coll=room)
    L.spot('Street lamp', (-3.5, 4.5, 4.5), (0, 7, 0), WARM, 900, size_deg=60, blend=0.8, coll=room, volume=False)
    return s, room, fx, [('Crowd barrier', barrier)]


def landmark_radio():
    """A radio studio: the presenter desk with mic arms, ON AIR light, foam panels, the control room window."""
    s, room, fx = setup()
    M = materials()
    desk, sofa = L.collection('Radio desk'), L.collection('Live lounge sofa')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Studio carpet', (0.08, 0.08, 0.12), rough=0.95), coll=room)
    BW = 7.6
    L.wall('Back wall', (0, BW, 2.0), (16, 4.4), L.mat('Studio wall', (0.15, 0.08, 0.2), rough=0.9), coll=room)
    for i in range(6):
        for j in range(3):
            L.box(f'Panel {i}{j}', (-4.6 + i * 0.62, BW - 0.05, 0.9 + j * 0.65), (0.56, 0.08, 0.58), L.mat(f'Panel {(i + j) % 3}', [(0.55, 0.15, 0.3), (0.2, 0.15, 0.4), (0.12, 0.12, 0.2)][(i + j) % 3], rough=1.0), bevel=0.02, coll=room)
    # Control room window with someone's desk lights behind.
    L.box('Window frame', (1.6, BW - 0.02, 1.8), (3.2, 0.06, 1.4), M['black'], coll=room)
    L.box('Window', (1.6, BW - 0.05, 1.8), (3.0, 0.02, 1.2), L.mat('Control glass', (0.05, 0.08, 0.12), rough=0.03, emit=(0.15, 0.3, 0.5), strength=0.6), coll=room)
    for k in range(10):
        L.sphere(f'Desk led {k}', (0.4 + k * 0.25, BW + 0.3, 1.3), 0.02, L.emission(f'Led {k}', [(0.2, 1, 0.4), (1, 0.6, 0.1), (1, 0.1, 0.1)][k % 3], 20), coll=room)
    sign('On air', 'ON AIR', -1.6, BW - 0.06, 2.75, 1.0, 0.32, room, bg=(200, 20, 30), fg=(255, 240, 240), glow=3.0)
    ceiling('Ceiling', 3, 9, (0.08, 0.06, 0.1), room)
    # The presenter desk: a curved front, mic arms, a desk console.
    L.box('Desk front', (0.8, 6.2, 0.45), (3.0, 0.7, 0.9), L.mat('Desk front', (0.2, 0.2, 0.25), rough=0.4, coat=0.3), bevel=0.03, coll=desk)
    L.box('Desk top', (0.8, 6.2, 0.92), (3.1, 0.85, 0.05), M['walnut'], coll=desk)
    L.box('Console', (0.8, 6.35, 0.99), (1.0, 0.45, 0.08), M['black'], coll=desk)
    for k in range(12):
        L.box(f'Fader {k}', (0.36 + k * 0.08, 6.25, 1.04), (0.02, 0.06, 0.02), L.mat(f'Fader {k}', [(0.9, 0.9, 0.9), (0.9, 0.2, 0.2)][k % 2], rough=0.5), coll=desk)
    for k, x in enumerate((-0.3, 1.9)):
        arm = L.box(f'Mic arm {k}', (x, 6.1, 1.25), (0.03, 0.03, 0.6), M['black'], coll=desk)
        arm.rotation_euler.x = math.radians(-35)
        L.cylinder(f'Broadcast mic {k}', (x, 5.9, 1.48), 0.045, 0.2, M['black'], rot=(math.radians(70), 0, 0), coll=desk)
    L.cylinder('Desk mug', (1.6, 6.05, 0.99), 0.04, 0.1, L.mat('Mug', (0.95, 0.85, 0.2), rough=0.4), coll=desk)
    # The live lounge corner (left): a small sofa and a guitar on a stand.
    L.box('Sofa', (-3.0, 6.6, 0.3), (1.8, 0.8, 0.45), L.mat('Sofa velvet', (0.6, 0.3, 0.1), rough=0.8, sheen=0.6), bevel=0.06, coll=sofa)
    L.box('Sofa back', (-3.0, 6.95, 0.7), (1.8, 0.2, 0.55), L.mat('Sofa velvet', (0.6, 0.3, 0.1), rough=0.8, sheen=0.6), bevel=0.06, coll=sofa)
    guitar('Lounge guitar', -1.8, 6.6, 0.45, M, sofa, body=(0.75, 0.5, 0.25), lean=0.15)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1, 0.9, 1.0), 380, size=(3, 2), coll=room)
    L.area('Purple', (-3, 4, 2.5), (-2, 7, 1.0), (0.7, 0.4, 1.0), 160, size=(2, 2), coll=room)
    return s, room, fx, [('Radio desk', desk), ('Live lounge sofa', sofa)]


def landmark_park():
    """A city park on a sunny day: lawn, trees, a paved trail with a mural wall, the skyline beyond."""
    s, room, fx = setup()
    M = materials()
    dj, bench = L.collection('Park DJ table'), L.collection('Park bench')
    world(s, (0.55, 0.7, 0.95), 0.6)
    sky('Sky', 'day', room, cloud=8, seed=15)
    path = texture('city-park', 2048, 340, lambda im, d: P.skyline(im, d, seed=31, dusk=False))
    def day_city(im, d):
        w, h = im.size
        rng = random.Random(8)
        x = 0
        while x < w:
            bw, bh = rng.randint(40, 120), rng.randint(int(h * .2), int(h * .95))
            c = rng.choice([(150, 165, 185), (120, 140, 165), (170, 180, 195), (100, 120, 150)])
            d.rectangle([x, h - bh, x + bw, h], fill=c + (255,))
            for wy in range(h - bh + 8, h - 4, 12):
                d.line([(x + 4, wy), (x + bw - 4, wy)], fill=tuple(int(v * .85) for v in c) + (255,), width=3)
            x += bw + rng.randint(0, 8)
    city = texture('city-day', 2048, 340, day_city)
    L.wall('Skyline', (0, 70, 5), (120, 20), L.image_mat('Skyline', city, emit_strength=0.9, rough=1), coll=room)
    L.plane('Lawn', (0, 30, 0), (120, 60), grass('Lawn'), coll=room)
    L.plane('Trail', (0, 7.4, 0.005), (60, 1.8), L.mat('Trail', (0.55, 0.55, 0.52), rough=0.8), coll=room)
    def mural(im, d):
        w, h = im.size
        d.rectangle([0, 0, w, h], fill=(250, 210, 60, 255))
        rng = random.Random(5)
        for _ in range(26):
            c = rng.choice([(240, 80, 120), (60, 160, 230), (60, 190, 120), (250, 130, 40), (120, 70, 200)])
            cx, cy, r = rng.randint(0, w), rng.randint(0, h), rng.randint(30, 140)
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c + (255,))
        for k in range(8):
            d.line([(k * w / 8, 0), (k * w / 8 + 120, h)], fill=(20, 20, 30, 255), width=10)
    mur = texture('mural', 1600, 400, mural)
    L.box('Mural wall', (-1.0, 9.0, 1.1), (9.0, 0.3, 2.2), L.mat('Concrete', (0.5, 0.5, 0.5), rough=0.9), coll=room)
    L.wall('Mural', (-1.0, 8.84, 1.1), (8.9, 2.1), L.image_mat('Mural', mur, rough=0.8), coll=room)
    for k, (x, y) in enumerate(((-6, 11), (5.5, 10), (8, 14), (-9, 15), (3, 16))):
        tree(f'Tree {k}', x, y, room, height=4.5 + (k % 2), r=1.6, seed=k)
    # A DJ table with decks (block party) and a park bench.
    L.box('DJ table', (1.8, 6.2, 0.45), (1.6, 0.7, 0.9), L.mat('DJ cloth', (0.05, 0.05, 0.06), rough=0.9), coll=dj)
    for k, x in enumerate((1.4, 2.2)):
        L.cylinder(f'Deck {k}', (x, 6.2, 0.92), 0.18, 0.04, M['black'], coll=dj)
        L.cylinder(f'Platter {k}', (x, 6.2, 0.95), 0.15, 0.01, M['chrome'], coll=dj)
    speaker('DJ speaker L', 0.7, 6.4, 0.45, 1.0, M, dj)
    speaker('DJ speaker R', 2.9, 6.4, 0.45, 1.0, M, dj)
    wood = L.mat('Bench wood', (0.4, 0.25, 0.12), rough=0.6)
    for k in range(3):
        L.box(f'Bench slat {k}', (-2.6, 6.6 + k * 0.12, 0.46), (1.6, 0.09, 0.04), wood, coll=bench)
        L.box(f'Bench back {k}', (-2.6, 6.95, 0.62 + k * 0.13), (1.6, 0.04, 0.09), wood, coll=bench)
    for x in (-3.3, -1.9):
        L.box('Bench leg', (x, 6.7, 0.4), (0.06, 0.5, 0.8), M['black'], coll=bench)
    sun('Sun', (45, 0, 210), DAY, 4.5, coll=room)
    L.area('Fill', (0, 1.0, 3.0), (0, 6, 0.8), (0.9, 0.95, 1.0), 300, size=(4, 2), coll=room)
    return s, room, fx, [('Park DJ table', dj), ('Park bench', bench)]


def landmark_market():
    """A market hall: steel trusses under skylights, stalls with awnings, a merch rack of tees, hanging bulbs."""
    s, room, fx = setup()
    M = materials()
    rack, counter = L.collection('Merch rack'), L.collection('Market counter')
    world(s, (0.7, 0.75, 0.85), 0.3)
    L.plane('Floor', (0, 6, 0), (30, 16), L.mat('Polished concrete', (0.35, 0.33, 0.3), rough=0.25, coat=0.4), coll=room)
    BW = 9.0
    L.wall('Back wall', (0, BW, 3.0), (20, 6.4), bricks('Hall brick', (0.45, 0.2, 0.12), (0.38, 0.17, 0.1), (0.2, 0.18, 0.16), scale=4.0, rough=0.85), coll=room)
    L.box('Skylight', (0, 6.5, 4.6), (12, 6, 0.05), L.emission('Skylight', (0.9, 0.95, 1.0), 2.5), coll=room)
    for k in range(5):
        L.box(f'Truss {k}', (0, 4.5 + k * 1.2, 4.4), (14, 0.1, 0.25), M['black'], coll=room)
    for k in range(8):
        L.box(f'Purlin {k}', (-6 + k * 1.7, 6.5, 4.5), (0.08, 7, 0.08), M['black'], coll=room)
    # Stalls along the back with striped awnings.
    for k, x in enumerate((-4.6, -1.4, 4.4)):
        def stripes(im, d, k=k):
            w, h = im.size
            cols = [(220, 60, 70), (40, 140, 120), (240, 170, 40)][k]
            for i in range(0, w, 40):
                d.rectangle([i, 0, i + 20, h], fill=cols + (255,))
                d.rectangle([i + 20, 0, i + 40, h], fill=(245, 240, 230, 255))
        aw = texture(f'awning-{k}', 400, 100, stripes)
        a = L.plane(f'Awning {k}', (x, BW - 0.9, 2.3), (2.6, 0.9), L.image_mat(f'Awning {k}', aw, rough=0.7), rot=(math.radians(60), 0, 0), coll=room)
        L.box(f'Stall {k}', (x, BW - 0.8, 0.5), (2.4, 0.8, 1.0), M['oak'], coll=room)
        for j in range(6):
            L.sphere(f'Produce {k}{j}', (x - 0.9 + j * 0.36, BW - 0.85, 1.08), 0.12, L.mat(f'Produce {k}{j}', [(0.9, 0.3, 0.1), (0.95, 0.75, 0.1), (0.3, 0.6, 0.15), (0.6, 0.1, 0.25)][(j + k) % 4], rough=0.5), coll=room)
    sign('Market sign', 'MARKET HALL', 1.6, BW - 0.06, 3.6, 3.0, 0.5, room, bg=(25, 30, 35), fg=(250, 220, 140), glow=1.0)
    string_lights('Bulbs', -7, 7, 6.0, 3.4, room, n=24, sag=0.6)
    # Merch rack (left of the spot) with tees and a counter with a till (right).
    L.cylinder('Rack rail', (-1.9, 6.0, 1.6), 0.015, 1.8, M['chrome'], rot=(0, math.radians(90), 0), coll=rack)
    for x in (-2.8, -1.0):
        L.cylinder('Rack upright', (x, 6.0, 0.8), 0.015, 1.6, M['chrome'], coll=rack)
        L.box('Rack foot', (x, 6.0, 0.02), (0.05, 0.6, 0.04), M['chrome'], coll=rack)
    rng = random.Random(4)
    for k in range(10):
        col = rng.choice([(0.05, 0.05, 0.06), (0.95, 0.95, 0.92), (0.9, 0.3, 0.45), (0.3, 0.45, 0.9)])
        L.box(f'Tee {k}', (-2.6 + k * 0.15, 6.0, 1.25), (0.05, 0.5, 0.65), L.mat(f'Tee {k}', col, rough=0.95, sheen=0.5), bevel=0.02, coll=rack)
    L.box('Counter', (2.2, 6.0, 0.5), (1.8, 0.7, 1.0), L.mat('Counter', (0.08, 0.08, 0.09), rough=0.4), bevel=0.02, coll=counter)
    L.box('Counter top', (2.2, 6.0, 1.02), (1.9, 0.8, 0.04), M['oak'], coll=counter)
    for k in range(4):
        L.box(f'Folded tee {k}', (1.6 + k * 0.3, 5.9, 1.06 + 0.02), (0.26, 0.3, 0.04 + 0.02 * (k % 3)), L.mat(f'Folded {k}', [(0.95, 0.95, 0.92), (0.05, 0.05, 0.06), (0.9, 0.3, 0.45), (0.3, 0.45, 0.9)][k], rough=0.95), coll=counter)
    L.box('Till', (2.9, 6.15, 1.15), (0.3, 0.25, 0.2), M['black'], coll=counter)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1, 0.95, 0.9), 400, size=(3, 2), coll=room)
    L.area('Sky', (0, 6.5, 4.4), (0, 6.5, 0), (0.9, 0.95, 1.0), 600, size=(10, 5), coll=room)
    return s, room, fx, [('Merch rack', rack), ('Market counter', counter)]


def landmark_karaoke():
    """A private karaoke room: neon walls, a big lyrics screen, a U of velvet sofa, a disco ball, mics on the table."""
    s, room, fx = setup()
    M = materials()
    sofa, table = L.collection('Karaoke sofa'), L.collection('Karaoke table')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Karaoke carpet', (0.06, 0.02, 0.08), rough=0.95), coll=room)
    BW = 7.2
    L.wall('Back wall', (0, BW, 2.0), (16, 4.4), L.mat('Karaoke wall', (0.05, 0.02, 0.1), rough=0.6), coll=room)
    def lyrics(im, d):
        w, h = im.size
        gradient(im, d, [(0, (40, 20, 90)), (1, (220, 70, 140))])
        for i, (t, hl) in enumerate((('TONIGHT WE OWN THE CITY', 14), ('SING IT LIKE YOU MEAN IT', 0))):
            f = font(56)
            tw = d.textlength(t, font=f)
            x, y = (w - tw) / 2, h * 0.58 + i * 80
            d.text((x + 3, y + 3), t, font=f, fill=(0, 0, 0, 255))
            d.text((x, y), t, font=f, fill=(255, 255, 255, 255))
            if hl:
                cut = d.textlength(t[:hl], font=f)
                d.text((x, y), t[:hl], font=f, fill=(90, 230, 255, 255))
        d.ellipse([w * .4, h * .12, w * .6, h * .48], fill=(255, 200, 220, 120))
    ly = texture('lyrics', 1280, 720, lyrics)
    L.box('Screen bezel', (0, BW - 0.04, 1.75), (3.0, 0.05, 1.72), M['gloss'], coll=room)
    L.wall('Lyrics screen', (0, BW - 0.07, 1.75), (2.9, 1.63), L.image_mat('Lyrics', ly, emit_strength=1.5, rough=0.2), coll=room)
    for sgn, c in ((-1, (1.0, 0.2, 0.7)), (1, (0.2, 0.6, 1.0))):
        for k in range(4):
            L.box(f'Neon {sgn}{k}', (sgn * (2.4 + k * 0.5), BW - 0.04, 1.8), (0.04, 0.02, 2.8 - k * 0.3), L.emission(f'Neon {sgn}{k}', c, 10), coll=room)
    ceiling('Ceiling', 3, 9, (0.04, 0.02, 0.06), room)
    L.sphere('Disco ball', (0, 5.8, 2.8), 0.22, L.mat('Mirror ball', (0.9, 0.9, 0.95), rough=0.05, metal=1.0), coll=room, ico=True, subdiv=2)
    L.cylinder('Ball wire', (0, 5.8, 3.05), 0.004, 0.3, M['black'], coll=room)
    velvet = L.mat('Booth velvet', (0.35, 0.03, 0.2), rough=0.7, sheen=0.8)
    L.box('Sofa back L', (-2.9, 6.0, 0.35), (0.7, 2.4, 0.5), velvet, bevel=0.06, coll=sofa)
    L.box('Sofa back R', (2.9, 6.0, 0.35), (0.7, 2.4, 0.5), velvet, bevel=0.06, coll=sofa)
    for sgn in (-1, 1):
        L.box(f'Sofa rest {sgn}', (sgn * 3.3, 6.0, 0.75), (0.2, 2.4, 0.6), velvet, bevel=0.06, coll=sofa)
    L.box('Table', (0.0, 5.9, 0.42), (1.8, 0.8, 0.05), M['gloss'], coll=table)
    L.box('Table glow', (0.0, 5.9, 0.2), (1.6, 0.6, 0.38), L.emission('Table glow', (0.8, 0.3, 1.0), 2.0), coll=table)
    for k, x in enumerate((-0.4, 0.3)):
        m = L.cylinder(f'Table mic {k}', (x, 5.85, 0.48), 0.025, 0.24, M['black'], rot=(0, math.radians(90), 0.3 * k), coll=table)
    L.cylinder('Tambourine', (0.65, 6.0, 0.47), 0.12, 0.04, L.mat('Tambourine', (0.85, 0.6, 0.3), rough=0.6), coll=table)
    for k in range(3):
        L.cylinder(f'Glass {k}', (-0.7 + k * 0.15, 6.05, 0.5), 0.03, 0.12, M['glass'], coll=table)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1, 0.8, 1.0), 300, size=(3, 2), coll=room)
    L.spot('Pink spot', (-3, 4, 3), (0, 6, 0), PINK, 400, size_deg=50, blend=0.9, coll=room, volume=False)
    L.spot('Blue spot', (3, 4, 3), (0, 6, 0), (0.3, 0.5, 1.0), 400, size_deg=50, blend=0.9, coll=room, volume=False)
    return s, room, fx, [('Karaoke sofa', sofa), ('Karaoke table', table)]


def anime_banner(im, d, seed, palette):
    w, h = im.size
    rng = random.Random(seed)
    gradient(im, d, [(0, palette[0]), (1, palette[1])])
    for _ in range(14):
        c = rng.choice([(255, 255, 255), palette[2], (20, 20, 40)])
        cx, cy, r = rng.randint(0, w), rng.randint(0, h), rng.randint(w // 14, w // 4)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=c + (255,), width=10)
    # A big-eyed mascot face (just shapes).
    cx, cy = w / 2, h * 0.45
    d.ellipse([cx - w * .3, cy - w * .3, cx + w * .3, cy + w * .3], fill=(255, 230, 210, 255))
    for sx in (-1, 1):
        d.ellipse([cx + sx * w * .12 - w * .07, cy - w * .08, cx + sx * w * .12 + w * .07, cy + w * .1], fill=palette[2] + (255,))
        d.ellipse([cx + sx * w * .12 - w * .025, cy - w * .04, cx + sx * w * .12 + w * .015, cy], fill=(255, 255, 255, 255))
    d.polygon([(cx - w * .32, cy - w * .1), (cx - w * .2, cy - w * .42), (cx, cy - w * .28), (cx + w * .2, cy - w * .42), (cx + w * .32, cy - w * .1)], fill=palette[0] + (255,))


def landmark_convention():
    """An anime convention booth: hanging banners with a mascot, a signing table, a backdrop of colour."""
    s, room, fx = setup()
    M = materials()
    table = L.collection('Signing table')
    L.plane('Floor', (0, 6, 0), (30, 16), L.mat('Hall carpet', (0.12, 0.14, 0.3), rough=0.95), coll=room)
    BW = 8.4
    L.wall('Hall wall', (0, BW + 2, 3.5), (24, 7.4), L.mat('Hall', (0.12, 0.12, 0.15), rough=0.9), coll=room)
    pals = [((255, 120, 170), (120, 90, 220), (40, 160, 255)), ((90, 220, 255), (255, 240, 140), (255, 80, 120)), ((255, 200, 90), (255, 90, 120), (90, 60, 200))]
    bd = texture('booth-backdrop', 1600, 800, lambda im, d: anime_banner(im, d, 4, pals[0]))
    L.wall('Booth backdrop', (0, BW, 1.6), (5.4, 2.7), L.image_mat('Booth backdrop', bd, rough=0.6), coll=room)
    L.box('Booth header', (0, BW - 0.1, 3.15), (5.6, 0.2, 0.4), L.mat('Header', (0.95, 0.95, 0.98), rough=0.4), coll=room)
    sign('Booth sign', 'SIGNING 2PM', 0, BW - 0.21, 3.15, 3.0, 0.32, room, bg=(250, 250, 252), fg=(220, 40, 110))
    for k, x in enumerate((-4.3, 4.3)):
        bn = texture(f'banner-{k}', 400, 1000, lambda im, d, k=k: anime_banner(im, d, 10 + k, pals[1 + k]))
        L.wall(f'Banner {k}', (x, BW - 0.6, 2.4), (1.2, 3.0), L.image_mat(f'Banner {k}', bn, rough=0.6), coll=room)
        L.cylinder(f'Banner pole {k}', (x, BW - 0.6, 3.92), 0.02, 1.3, M['chrome'], rot=(0, math.radians(90), 0), coll=room)
    for k in range(5):
        L.box(f'Hanging banner {k}', (-6 + k * 3, 12, 5.2), (1.4, 0.02, 2.4), L.mat(f'HB {k}', [(0.9, 0.3, 0.5), (0.3, 0.5, 0.9), (0.95, 0.8, 0.3)][k % 3], rough=0.6, emit=(1, 1, 1), strength=0.1), coll=room)
    # The signing table: cloth, posters to sign, a figure and a stack of artbooks.
    cloth = L.mat('Booth cloth', (0.9, 0.2, 0.45), rough=0.9, sheen=0.5)
    L.box('Table top', (0, 5.6, 0.75), (2.8, 0.75, 0.04), cloth, coll=table)
    L.box('Table skirt', (0, 5.24, 0.4), (2.8, 0.02, 0.74), cloth, coll=table)
    for k in range(4):
        L.box(f'Artbook {k}', (-1.0 + (k % 2) * 0.05, 5.55, 0.78 + k * 0.03), (0.3, 0.4, 0.03), L.mat(f'Artbook {k}', [(0.95, 0.95, 0.98), (0.3, 0.3, 0.8)][k % 2], rough=0.5), coll=table)
    L.box('Shikishi', (0.5, 5.5, 0.775), (0.27, 0.3, 0.01), L.mat('Board', (0.98, 0.96, 0.9), rough=0.7), coll=table)
    L.cylinder('Figure base', (1.1, 5.7, 0.78), 0.06, 0.02, M['black'], coll=table)
    L.sphere('Figure head', (1.1, 5.7, 1.0), 0.06, L.mat('Figure hair', (0.3, 0.6, 1.0), rough=0.4), coll=table)
    L.cylinder('Figure body', (1.1, 5.7, 0.88), 0.035, 0.16, L.mat('Figure dress', (0.95, 0.3, 0.5), rough=0.4), coll=table)
    for k, x in enumerate((-0.5, 0.0)):
        L.cylinder(f'Marker {k}', (x, 5.45, 0.785), 0.01, 0.14, M['black'], rot=(0, math.radians(90), 0.4), coll=table)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1, 0.97, 0.95), 450, size=(3, 2), coll=room)
    L.area('Booth wash', (0, 6.0, 3.6), (0, BW, 1.5), (1, 1, 1), 250, size=(5, 0.5), coll=room)
    return s, room, fx, [('Signing table', table)]


def landmark_opera():
    """The opera house from its stage: tiers of red velvet and gold balconies, a chandelier, the footlights."""
    s, room, fx = setup()
    M = materials()
    lights, prompter = L.collection('Footlights'), L.collection('Prompter box')
    L.plane('Stage', (0, 5.5, 0), (30, 3.0), L.mat('Stage boards', (0.25, 0.14, 0.07), rough=0.4, coat=0.4), coll=room)
    L.plane('Stalls floor', (0, 20, -1.2), (40, 24), L.mat('Stalls', (0.08, 0.01, 0.02), rough=0.9), coll=room)
    velvet = L.mat('Seat velvet', (0.35, 0.02, 0.04), rough=0.7, sheen=0.8)
    for r in range(10):
        y = 8.5 + r * 1.0
        z = -1.2 + r * 0.18
        for c in range(26):
            x = -9.5 + c * 0.75
            L.box(f'Seat {r}{c}', (x, y, z + 0.45), (0.6, 0.55, 0.9), velvet, bevel=0.05, coll=room)
    gold = L.mat('Balcony gold', (0.9, 0.65, 0.25), rough=0.3, metal=0.9)
    red = L.mat('Balcony red', (0.3, 0.02, 0.03), rough=0.6, sheen=0.6)
    for t, (z, y) in enumerate(((2.2, 15.0), (4.4, 16.5), (6.6, 18.0))):
        L.box(f'Balcony {t}', (0, y, z), (26, 0.3, 0.8), gold, coll=room)
        L.box(f'Balcony face {t}', (0, y - 0.16, z), (26, 0.02, 0.6), red, coll=room)
        L.wall(f'Tier back {t}', (0, y + 1.6, z + 0.9), (26, 2.2), L.mat(f'Tier {t}', (0.15, 0.01, 0.02), rough=0.9), coll=room)
        for k in range(14):
            L.sphere(f'Sconce {t}{k}', (-12 + k * 1.85, y - 0.2, z + 0.5), 0.07, L.emission(f'Sconce {t}', WARM, 15), coll=room)
    for sgn in (-1, 1):
        for t in range(3):
            L.box(f'Box {sgn}{t}', (sgn * 7.0, 11.0, 2.6 + t * 1.9), (0.3, 3.0, 0.7), gold, coll=room)
    L.wall('Ceiling', (0, 22, 10), (30, 6), L.mat('Dome', (0.5, 0.35, 0.2), rough=0.6), coll=room)
    # A chandelier hanging over the stalls.
    crystal = L.mat('Chandelier', (1, 0.92, 0.75), rough=0.05, emit=WARM, strength=8, transmission=0.3)
    for k in range(3):
        L.cylinder(f'Chandelier tier {k}', (0, 13, 8.5 - k * 0.35), 1.1 - k * 0.3, 0.2, crystal, coll=room)
    L.point('Chandelier light', (0, 13, 7.6), WARM, 1500, radius=0.8, coll=room)
    # Footlights along the lip of the stage and the prompter's hood.
    L.box('Stage lip', (0, 7.0, -0.6), (30, 0.1, 1.2), L.mat('Lip', (0.08, 0.04, 0.02), rough=0.5), coll=room)
    for k in range(20):
        x = -5.7 + k * 0.6
        L.box(f'Footlight {k}', (x, 6.85, 0.06), (0.4, 0.15, 0.1), M['black'], coll=lights)
        L.box(f'Footlight glow {k}', (x, 6.78, 0.08), (0.36, 0.02, 0.06), L.emission(f'Foot {k}', WARM, 12), coll=lights)
    L.cylinder('Prompter hood', (0, 6.8, 0.0), 0.5, 0.9, L.mat('Hood', (0.08, 0.04, 0.02), rough=0.5), rot=(0, math.radians(90), 0), coll=prompter)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 450, size=(3, 2), coll=room)
    L.area('Foot wash', (0, 6.8, 0.2), (0, 4.5, 1.5), WARM, 200, size=(6, 0.2), coll=room)
    return s, room, fx, [('Footlights', lights), ('Prompter box', prompter)]


def lattice_tower(name, x, y, height, coll, mat_):
    """An iron lattice tower: four curved legs, platforms, criss-cross bracing (seen from afar)."""
    levels = 24
    for sgn in (-1, 1):
        for k in range(levels):
            t0, t1 = k / levels, (k + 1) / levels
            w0, w1 = (1 - t0) ** 2.2 * height * 0.22 + 0.4, (1 - t1) ** 2.2 * height * 0.22 + 0.4
            z0, z1 = t0 * height, t1 * height
            leg = L.box(f'{name} leg {sgn} {k}', (x + sgn * (w0 + w1) / 2, y, (z0 + z1) / 2), (0.5 + 0.6 * (1 - t0), 0.5, z1 - z0 + 0.05), mat_, coll=coll)
            leg.rotation_euler.y = sgn * math.atan2(w0 - w1, z1 - z0)
            if k % 2 == 0 and k < levels - 4:
                br = L.box(f'{name} brace {sgn} {k}', (x, y, (z0 + z1) / 2), (2 * (w0 + w1) / 2, 0.2, 0.2), mat_, coll=coll)
                br.rotation_euler.y = sgn * math.atan2(z1 - z0, 2 * w0)
    for t in (0.17, 0.36, 0.78):
        w = (1 - t) ** 2.2 * height * 0.22 + 0.4
        L.box(f'{name} deck {t}', (x, y, t * height), (2 * w + 1.2, 1.0, 0.6), mat_, coll=coll)
    a = (1 - 0.0) ** 2.2 * height * 0.22 + 0.4
    for sgn in (-1, 1):
        pass
    L.cylinder(f'{name} spire', (x, y, height + 2), 0.15, 4, mat_, coll=coll)
    # The arch between the legs.
    ring(f'{name} arch', (x, y, height * 0.05), height * 0.14, 0.25, mat_, coll)


def landmark_eiffel():
    """The terrace across from the iron tower at sunrise: stone balustrade, rooftops, a bistro table set for two."""
    s, room, fx = setup()
    M = materials()
    table, lamp = L.collection('Bistro table'), L.collection('Terrace lamp')
    world(s, (0.7, 0.6, 0.6), 0.5)
    sky('Sky', 'sunrise', room, sun=(0.18, 0.84, 22, (255, 200, 150)), cloud=6, seed=13)
    lattice_tower('Tower', 4.0, 120, 32, room, L.mat('Tower iron', (0.18, 0.12, 0.09), rough=0.6, metal=0.4))
    def roofs(im, d):
        w, h = im.size
        rng = random.Random(3)
        x = 0
        while x < w:
            bw, bh = rng.randint(60, 140), rng.randint(int(h * .35), int(h * .7))
            d.rectangle([x, h - bh, x + bw, h], fill=(220, 200, 180, 255))
            d.polygon([(x - 6, h - bh), (x + bw + 6, h - bh), (x + bw - 14, h - bh - 30), (x + 14, h - bh - 30)], fill=(110, 115, 130, 255))
            for wx in range(x + 10, x + bw - 14, 24):
                for wy in range(h - bh + 16, h - 10, 34):
                    d.rectangle([wx, wy, wx + 10, wy + 18], fill=(90, 80, 90, 255))
            for c in range(rng.randint(1, 3)):
                cx_ = x + rng.randint(10, bw - 20)
                d.rectangle([cx_, h - bh - 50, cx_ + 10, h - bh - 20], fill=(170, 100, 80, 255))
            x += bw
    rf = texture('paris-roofs', 2048, 300, roofs)
    L.wall('Rooftops', (0, 60, 1.5), (130, 14), L.image_mat('Rooftops', rf, emit_strength=0.8, rough=1), coll=room)
    L.plane('Terrace', (0, 5.0, 0), (30, 6), bricks('Terrace stone', (0.7, 0.66, 0.58), (0.62, 0.58, 0.5), (0.4, 0.38, 0.34), scale=1.0, width=0.8, height=0.5, rough=0.7), coll=room)
    stone = L.mat('Balustrade', (0.82, 0.78, 0.7), rough=0.7)
    L.box('Balustrade rail', (0, 8.0, 1.0), (30, 0.4, 0.12), stone, coll=room)
    L.box('Balustrade base', (0, 8.0, 0.08), (30, 0.4, 0.16), stone, coll=room)
    for k in range(60):
        L.lathe(f'Baluster {k}', [(0.0, 0.0), (0.08, 0.0), (0.05, 0.2), (0.1, 0.5), (0.04, 0.78), (0.07, 0.84), (0.0, 0.84)], (-15 + k * 0.5, 8.0, 0.16), stone, coll=room, steps=12)
    # A bistro table set for two (dinner) and a lamp post.
    table_round('Bistro', -1.8, 6.0, 0.4, M, table, top=L.marble('Bistro marble', base=(0.9, 0.88, 0.85), vein=(0.6, 0.55, 0.5), rough=0.1))
    for k, x in enumerate((-2.0, -1.6)):
        L.lathe(f'Wine glass {k}', [(0.0, 0.0), (0.04, 0.0), (0.005, 0.01), (0.005, 0.1), (0.045, 0.14), (0.04, 0.22), (0.0, 0.16)], (x, 5.95, 0.77), M['glass'], coll=table)
    L.cylinder('Candle', (-1.8, 6.1, 0.82), 0.02, 0.12, L.mat('Wax', (0.95, 0.93, 0.88), rough=0.6), coll=table)
    L.sphere('Candle flame', (-1.8, 6.1, 0.9), 0.012, L.emission('Candle', (1, 0.7, 0.3), 30), coll=table)
    L.lathe('Rose vase', [(0.0, 0.0), (0.03, 0.0), (0.02, 0.15), (0.0, 0.15)], (-1.65, 6.15, 0.77), M['glass'], coll=table)
    L.sphere('Rose', (-1.65, 6.15, 0.95), 0.03, L.mat('Rose', (0.8, 0.05, 0.1), rough=0.6), coll=table)
    for k, (x, rz) in enumerate(((-2.5, 0.4), (-1.1, -0.4))):
        L.box(f'Bistro chair {k}', (x, 6.2, 0.45), (0.4, 0.4, 0.04), M['black'], coll=table)
        L.box(f'Bistro back {k}', (x + (-0.15 if k == 0 else 0.15), 6.35, 0.7), (0.06, 0.35, 0.5), M['black'], coll=table)
    L.cylinder('Lamp post', (4.0, 7.4, 1.8), 0.06, 3.6, M['black'], coll=lamp)
    L.lathe('Lamp lantern', [(0.0, 0.0), (0.15, 0.0), (0.2, 0.4), (0.0, 0.45)], (4.0, 7.4, 3.55), M['black'], coll=lamp)
    L.sphere('Lantern glow', (4.0, 7.4, 3.75), 0.12, L.emission('Lantern', WARM, 6), coll=lamp)
    sun('Sun', (84, 0, 195), (1.0, 0.75, 0.55), 3.0, coll=room)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.88, 0.8), 380, size=(3, 2), coll=room)
    return s, room, fx, [('Bistro table', table), ('Terrace lamp', lamp)]


def pattern_wall(im, d, palette, seed=1):
    """Bold woven geometric bands (no motifs from any one textile)."""
    w, h = im.size
    rng = random.Random(seed)
    band = h // 8
    for r in range(8):
        c = palette[r % len(palette)]
        d.rectangle([0, r * band, w, (r + 1) * band], fill=c + (255,))
        c2 = palette[(r + 2) % len(palette)]
        step = rng.choice((60, 80, 100))
        for x in range(0, w, step):
            if r % 2:
                d.polygon([(x, r * band), (x + step / 2, (r + 1) * band), (x + step, r * band)], fill=c2 + (255,))
            else:
                d.rectangle([x + step * .3, r * band + band * .3, x + step * .7, r * band + band * .7], fill=c2 + (255,))


def drum_kit(name, x, y, M, coll):
    shell = L.mat(name + ' shell', (0.6, 0.08, 0.06), rough=0.2, coat=1.0)
    head = L.mat(name + ' head', (0.92, 0.9, 0.85), rough=0.5)
    L.cylinder(name + ' kick', (x, y, 0.3), 0.3, 0.4, shell, rot=(math.radians(90), 0, 0), coll=coll)
    L.cylinder(name + ' kick head', (x, y - 0.21, 0.3), 0.29, 0.01, head, rot=(math.radians(90), 0, 0), coll=coll)
    for k, (dx, z, r) in enumerate(((-0.25, 0.75, 0.13), (0.25, 0.75, 0.15), (0.5, 0.5, 0.2))):
        L.cylinder(f'{name} tom {k}', (x + dx, y, z), r, 0.18, shell, coll=coll)
        L.cylinder(f'{name} tom head {k}', (x + dx, y, z + 0.1), r, 0.01, head, coll=coll)
    for k, (dx, z) in enumerate(((-0.6, 1.0), (0.7, 1.15))):
        L.cylinder(f'{name} cymbal stand {k}', (x + dx, y + 0.1, z / 2), 0.012, z, M['chrome'], coll=coll)
        cy = L.cylinder(f'{name} cymbal {k}', (x + dx, y + 0.1, z), 0.22, 0.01, M['gold'], coll=coll)
        cy.rotation_euler.x = 0.2


def landmark_shrine():
    """A Lagos music shrine: a low stage before a bold patterned wall, a drum kit, horn stands, hanging bulbs."""
    s, room, fx = setup()
    M = materials()
    drums, horns = L.collection('Drum kit'), L.collection('Horn stands')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Club floor', (0.2, 0.12, 0.08), rough=0.6, coat=0.2), coll=room)
    BW = 8.0
    pw = texture('shrine-wall', 1600, 700, lambda im, d: pattern_wall(im, d, [(230, 170, 40), (30, 120, 60), (200, 50, 40), (20, 20, 25), (240, 230, 210)], seed=2))
    L.wall('Pattern wall', (0, BW, 2.2), (12, 4.4), L.image_mat('Pattern wall', pw, rough=0.8), coll=room)
    L.wall('Side wall', (0, BW + 0.05, 2.2), (20, 4.4), L.mat('Dark wall', (0.05, 0.03, 0.02), rough=0.9), coll=room)
    L.box('Stage', (0, 7.0, 0.2), (8.0, 2.0, 0.4), L.mat('Stage wood', (0.3, 0.17, 0.08), rough=0.5), coll=room)
    for k in range(18):
        x = -5 + k * 0.6
        L.cylinder(f'Bulb cord {k}', (x, 6.5, 3.0 - 0.15 * (k % 3)), 0.004, 0.6, M['black'], coll=room)
        L.sphere(f'Hanging bulb {k}', (x, 6.5, 2.7 - 0.15 * (k % 3)), 0.06, L.emission(f'Bulb {k % 3}', WARM, 14), coll=room)
    ceiling('Ceiling', 3, 9.5, (0.05, 0.04, 0.03), room, z=3.4)
    drum_kit('Drums', -1.8, 7.3, M, drums)
    for k in range(3):
        L.cylinder(f'Drums riser {k}', (-1.8, 7.3, 0.2), 0.9, 0.4, L.mat('Riser', (0.3, 0.17, 0.08), rough=0.5), coll=drums)
    for d_ in drums.objects:
        if 'riser' not in d_.name:
            d_.location.z += 0.4
    # Horn stands: a trumpet and a sax on stands, music stands.
    brass = M['brass']
    for k, x in enumerate((1.2, 2.0, 2.8)):
        L.cylinder(f'Music stand {k}', (x, 6.9, 0.85), 0.012, 0.9, M['black'], coll=horns)
        L.box(f'Music desk {k}', (x, 6.85, 1.3), (0.45, 0.02, 0.3), M['black'], coll=horns)
        L.cylinder(f'Music foot {k}', (x, 6.9, 0.42), 0.2, 0.02, M['black'], coll=horns)
    L.lathe('Sax body', [(0.0, 0.0), (0.06, 0.0), (0.05, 0.4), (0.03, 0.75), (0.0, 0.75)], (1.6, 6.6, 0.45), brass, coll=horns)
    L.lathe('Sax bell', [(0.0, 0.0), (0.06, 0.0), (0.12, 0.15), (0.0, 0.15)], (1.66, 6.6, 0.42), brass, coll=horns)
    L.cylinder('Trumpet', (2.4, 6.55, 0.95), 0.025, 0.5, brass, rot=(0, math.radians(90), 0), coll=horns)
    L.lathe('Trumpet bell', [(0.0, 0.0), (0.03, 0.0), (0.08, 0.12), (0.0, 0.12)], (2.68, 6.55, 0.95), brass, coll=horns).rotation_euler.y = math.radians(90)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.82, 0.6), 400, size=(3, 2), coll=room)
    L.spot('Stage spot', (0, 4, 3.2), (0, 7.5, 0.5), (1.0, 0.7, 0.4), 700, size_deg=60, blend=0.8, coll=room, volume=False)
    return s, room, fx, [('Drum kit', drums), ('Horn stands', horns)]


def landmark_beach():
    """A Lagos beach in the late afternoon: golden sand, palms, a DJ under a thatched canopy, a bonfire stacked for later."""
    s, room, fx = setup()
    M = materials()
    canopy, fire = L.collection('DJ canopy'), L.collection('Beach bonfire')
    world(s, (0.8, 0.65, 0.5), 0.5)
    sky('Sky', 'golden', room, sun=(0.82, 0.78, 24, (255, 190, 120)), cloud=7, seed=21)
    sea('Sea', room, color=(0.06, 0.15, 0.18), y0=10.0, waves=0.18)
    L.plane('Sand', (0, 5.5, 0), (60, 11), sand('Gold sand', (0.75, 0.55, 0.3)), coll=room)
    L.plane('Foam', (0, 11.0, 0.0), (60, 0.3), L.mat('Foam', (0.9, 0.92, 0.95), rough=0.6), coll=room)
    for k, (x, y, h) in enumerate(((-5.2, 12, 4.5), (-3.6, 14, 5.0), (5.4, 13, 4.8))):
        palm(f'Palm {k}', x, y, room, height=h, lean=0.15 * (-1) ** k, seed=k + 3)
    # A thatched DJ canopy on the right.
    thatch = L.mat('Thatch', (0.55, 0.42, 0.22), rough=1.0)
    bump(thatch, scale=30, strength=0.5)
    for x in (1.2, 3.4):
        for y in (6.0, 7.4):
            L.cylinder('Canopy post', (x, y, 1.2), 0.06, 2.4, L.mat('Pole', (0.35, 0.22, 0.12), rough=0.8), coll=canopy)
    roof = L.lathe('Canopy roof', [(0.0, 0.7), (1.6, 0.0), (0.0, 0.0)], (2.3, 6.7, 2.35), thatch, coll=canopy, steps=4)
    roof.rotation_euler.z = math.radians(45)
    L.box('DJ booth', (2.3, 6.5, 0.5), (1.5, 0.6, 1.0), L.mat('Booth', (0.9, 0.85, 0.75), rough=0.8), coll=canopy)
    for k, x in enumerate((1.9, 2.7)):
        L.cylinder(f'Deck {k}', (x, 6.5, 1.02), 0.16, 0.04, M['black'], coll=canopy)
    speaker('Beach speaker', 3.6, 6.2, 0.45, 1.0, M, canopy)
    flags = L.mat('Bunting', (0.1, 0.6, 0.3), rough=0.6)
    string_lights('Canopy lights', 1.2, 3.4, 6.0, 2.2, canopy, n=10, sag=0.12)
    # A bonfire stacked on the left (lit low).
    wood = L.mat('Firewood', (0.35, 0.22, 0.12), rough=0.9)
    for k in range(7):
        a = 2 * math.pi * k / 7
        lg = L.cylinder(f'Firewood {k}', (-2.2 + 0.18 * math.cos(a), 6.6 + 0.18 * math.sin(a), 0.45), 0.06, 1.0, wood, verts=10, coll=fire)
        lg.rotation_euler = (0.35 * math.sin(a), -0.35 * math.cos(a), 0)
    L.cylinder('Fire stones', (-2.2, 6.6, 0.07), 0.55, 0.14, L.mat('Stones', (0.3, 0.28, 0.26), rough=0.9), coll=fire)
    flame = L.mat('Flame', (1.0, 0.5, 0.1), rough=0.5, emit=(1.0, 0.45, 0.08), strength=10)
    for k in range(5):
        L.lathe(f'Flame {k}', [(0.0, 0.0), (0.08, 0.0), (0.05, 0.15), (0.0, 0.4)], (-2.2 + 0.08 * math.cos(k), 6.6 + 0.05 * math.sin(k), 0.15), flame, coll=fire, steps=10)
    L.point('Fire light', (-2.2, 6.4, 0.5), (1.0, 0.55, 0.2), 200, radius=0.3, coll=fire)
    sun('Sun', (78, 0, 160), (1.0, 0.8, 0.55), 3.5, coll=room)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.88, 0.75), 380, size=(3, 2), coll=room)
    return s, room, fx, [('DJ canopy', canopy), ('Beach bonfire', fire)]


def landmark_kiosk():
    """A Rio beach kiosk at sunset: the wave-patterned promenade, a kiosk with stools, a volleyball net, the peaks."""
    s, room, fx = setup()
    M = materials()
    kiosk, net = L.collection('Beach kiosk'), L.collection('Volleyball net')
    world(s, (0.8, 0.55, 0.5), 0.5)
    def peaks(im, d):
        w, h = im.size
        d.polygon([(int(w * .05), h), (int(w * .14), int(h * .62)), (int(w * .2), int(h * .7)), (int(w * .3), h)], fill=(70, 60, 90, 255))
        d.polygon([(int(w * .62), h), (int(w * .7), int(h * .4)), (int(w * .73), int(h * .38)), (int(w * .78), int(h * .6)), (int(w * .86), h)], fill=(60, 50, 80, 255))
    sky('Sky', 'sunset', room, sun=(0.45, 0.84, 24, (255, 170, 110)), cloud=6, seed=31, extra=peaks)
    sea('Sea', room, color=(0.08, 0.12, 0.2), y0=12.0, waves=0.16)
    L.plane('Sand', (0, 9.0, 0), (60, 8), sand('Rio sand', (0.78, 0.66, 0.5)), coll=room)
    def waves(im, d):
        w, h = im.size
        d.rectangle([0, 0, w, h], fill=(240, 236, 228, 255))
        for k in range(-2, 10):
            pts = [(x, k * h / 8 + 28 * math.sin(x / w * 6 * math.pi)) for x in range(0, w + 8, 8)]
            pts += [(x, k * h / 8 + 30 + 28 * math.sin(x / w * 6 * math.pi)) for x in range(w, -8, -8)]
            d.polygon(pts, fill=(25, 25, 28, 255))
    wv = texture('promenade', 1024, 1024, waves)
    L.plane('Promenade', (0, 4.75, 0.005), (14, 1.5), L.image_mat('Promenade', wv, rough=0.6), coll=room)
    # The kiosk on the left: a round counter with a striped roof, stools.
    L.cylinder('Kiosk counter', (-2.5, 6.6, 0.55), 0.9, 1.1, L.mat('Kiosk', (0.1, 0.45, 0.35), rough=0.4, coat=0.3), coll=kiosk)
    L.cylinder('Kiosk top', (-2.5, 6.6, 1.12), 1.0, 0.05, M['white'], coll=kiosk)
    L.cylinder('Kiosk post', (-2.5, 6.6, 1.8), 0.08, 1.4, M['white'], coll=kiosk)
    L.lathe('Kiosk roof', [(0.0, 0.55), (1.4, 0.0), (0.0, 0.0)], (-2.5, 6.6, 2.5), L.mat('Kiosk roof', (0.95, 0.85, 0.3), rough=0.6), coll=kiosk, steps=12)
    for k in range(4):
        L.lathe(f'Coconut {k}', [(0.0, 0.0), (0.09, 0.03), (0.1, 0.12), (0.0, 0.2)], (-2.9 + k * 0.25, 6.0, 1.14), L.mat('Coconut', (0.35, 0.55, 0.15), rough=0.5), coll=kiosk)
    for k, x in enumerate((-3.2, -1.8)):
        stool(f'Kiosk stool {k}', x, 5.6, M, kiosk, height=0.7)
    L.cylinder('Sun umbrella pole', (-4.4, 7.4, 1.2), 0.03, 2.4, M['white'], coll=kiosk)
    L.lathe('Sun umbrella', [(0.0, 0.4), (1.1, 0.0), (0.0, 0.0)], (-4.4, 7.4, 2.2), L.mat('Umbrella', (0.9, 0.3, 0.25), rough=0.7), coll=kiosk, steps=10)
    # A volleyball net on the right of the sand.
    for x in (1.0, 5.0):
        L.cylinder('Net post', (x, 8.5, 1.2), 0.05, 2.4, M['white'], coll=net)
    def mesh(im, d):
        w, h = im.size
        for x in range(0, w, 16):
            d.line([(x, 0), (x, h)], fill=(30, 30, 30, 255), width=2)
        for y in range(0, h, 16):
            d.line([(0, y), (w, y)], fill=(30, 30, 30, 255), width=2)
    nt = texture('volley-net', 800, 160, mesh)
    L.wall('Net', (3.0, 8.5, 2.05), (4.0, 0.8), L.image_mat('Net', nt, rough=0.6), coll=net)
    L.box('Net tape', (3.0, 8.5, 2.45), (4.0, 0.02, 0.06), M['white'], coll=net)
    L.sphere('Volleyball', (2.2, 7.6, 0.11), 0.11, L.mat('Ball', (0.95, 0.9, 0.3), rough=0.5), coll=net)
    sun('Sun', (82, 0, 180), (1.0, 0.7, 0.5), 3.0, coll=room)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.82, 0.72), 400, size=(3, 2), coll=room)
    return s, room, fx, [('Beach kiosk', kiosk), ('Volleyball net', net)]


def hillside(im, d, seed=3):
    """Houses stacked up a hill at night, windows lit, wires across."""
    w, h = im.size
    rng = random.Random(seed)
    gradient(im, d, SKIES['night'])
    for row in range(9):
        base = h - row * h / 11
        x = rng.randint(-40, 0)
        while x < w:
            bw, bh = rng.randint(40, 90), rng.randint(40, 80)
            c = rng.choice([(70, 60, 60), (100, 70, 60), (60, 70, 90), (120, 100, 80), (80, 90, 70)])
            d.rectangle([x, base - bh, x + bw, base], fill=c + (255,))
            for k in range(rng.randint(1, 3)):
                wx = x + rng.randint(6, max(7, bw - 18))
                d.rectangle([wx, base - bh + 10, wx + 10, base - bh + 22], fill=rng.choice([(255, 210, 120), (255, 180, 90), (180, 220, 255), (40, 40, 50)]) + (255,))
            x += bw + rng.randint(0, 6)
    for k in range(5):
        y0 = rng.randint(int(h * .2), int(h * .7))
        d.line([(0, y0), (w / 2, y0 + 30), (w, y0 - 10)], fill=(10, 10, 15, 255), width=3)


def landmark_baile():
    """A baile funk on the hill at night: a wall of speakers, coloured lights, the houses stacked up behind."""
    s, room, fx = setup()
    M = materials()
    wall_ = L.collection('Speaker wall')
    world(s, (0.03, 0.03, 0.08), 0.4)
    hs = texture('hillside', 2048, 900, hillside)
    L.wall('Hillside', (0, 40, 7), (80, 30), L.image_mat('Hillside', hs, emit_strength=1.0, rough=1), coll=room)
    L.plane('Street', (0, 10, 0), (40, 20), bump(L.mat('Concrete street', (0.12, 0.12, 0.13), rough=0.6), scale=10, strength=0.15), coll=room)
    for k, (x, c) in enumerate(((-6.5, (0.85, 0.3, 0.4)), (7.0, (0.3, 0.5, 0.75)))):
        L.box(f'House {k}', (x, 10, 2.2), (3.0, 3.0, 4.4), L.mat(f'House {k}', c, rough=0.9), coll=room)
        L.box(f'House window {k}', (x, 8.48, 2.8), (0.7, 0.02, 0.8), L.emission(f'HW {k}', WARM, 3), coll=room)
    string_lights('Party lights', -6, 6, 8.0, 3.6, room, n=22, sag=0.4, color=(1.0, 0.3, 0.6))
    string_lights('Party lights 2', -6, 6, 9.0, 4.2, room, n=22, sag=0.4, color=(0.3, 0.8, 1.0))
    # The speaker wall: stacked cabinets behind the spot.
    for r in range(2):
        for c in range(6):
            x = -2.75 + c * 1.1
            speaker(f'Cab {r}{c}', x, 7.6, 1.0, 0.8, M, wall_, z=r * 0.82, d=0.7)
    L.box('Speaker LED', (0, 7.22, 1.68), (6.6, 0.02, 0.05), L.emission('Speaker LED', (0.2, 1.0, 0.5), 12), coll=wall_)
    L.box('Speaker LED low', (0, 7.22, 0.02), (6.6, 0.02, 0.05), L.emission('Speaker LED low', (1.0, 0.2, 0.6), 12), coll=wall_)
    for k, (x, c) in enumerate(((-3.5, (1.0, 0.2, 0.6)), (0, (0.3, 0.9, 0.4)), (3.5, (0.3, 0.5, 1.0)))):
        L.spot(f'Party spot {k}', (x, 4.5, 4.0), (x * 0.5, 7, 0), c, 600, size_deg=40, blend=0.8, coll=room, volume=True)
    L.haze((-8, 3, 0), (8, 10, 5), density=0.008, coll=fx)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.8, 1.0), 320, size=(3, 2), coll=room)
    return s, room, fx, [('Speaker wall', wall_)]


def billboard_art(im, d, seed):
    w, h = im.size
    rng = random.Random(seed)
    pal = rng.choice([[(255, 60, 120), (255, 200, 60)], [(60, 200, 255), (120, 60, 255)], [(255, 120, 40), (255, 240, 200)], [(40, 230, 150), (20, 40, 80)]])
    gradient(im, d, [(0, pal[0]), (1, pal[1])])
    for _ in range(5):
        cx, cy, r = rng.randint(0, w), rng.randint(0, h), rng.randint(w // 10, w // 3)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, 80))
    title = rng.choice(['NOW PLAYING', 'TONIGHT', 'ENCORE', 'BIG CITY', 'SHOWTIME', 'LIVE'])
    f = font(int(h * 0.18))
    tw = d.textlength(title, font=f)
    d.text(((w - tw) / 2, h * 0.65), title, font=f, fill=(255, 255, 255, 255))


def landmark_timessquare():
    """A neon square at night: towers of glowing billboards, red bleacher steps, a ticket booth, yellow cabs."""
    s, room, fx = setup()
    M = materials()
    booth, steps = L.collection('Ticket booth'), L.collection('Red steps')
    world(s, (0.05, 0.04, 0.1), 0.4)
    L.plane('Plaza', (0, 10, 0), (40, 24), L.mat('Plaza', (0.06, 0.06, 0.07), rough=0.25, coat=0.5), coll=room)
    L.wall('Night', (0, 60, 20), (100, 40), L.emission('Night', (0.03, 0.03, 0.07), 1), coll=room)
    for k, (x, y, w, h, z) in enumerate(((-7, 16, 5, 6, 6), (-2, 22, 6, 4, 9), (4, 18, 5, 7, 7.5), (9, 15, 4, 5, 5), (-6, 20, 4, 3, 12), (1.5, 24, 6, 3, 14), (7.5, 21, 4, 4, 12.5))):
        art = texture(f'billboard-{k}', 640, int(640 * h / w), lambda im, d, k=k: billboard_art(im, d, k + 40))
        L.box(f'Tower {k}', (x, y + 1.0, z), (w + 0.6, 2.0, h + 20), L.mat(f'Tower {k}', (0.04, 0.04, 0.05), rough=0.6), coll=room)
        L.wall(f'Billboard {k}', (x, y - 0.02, z), (w, h), L.image_mat(f'Billboard {k}', art, emit_strength=2.2, rough=0.3), coll=room)
    # The red steps (behind the spot, centre) and a ticket booth (right).
    red = L.mat('Red steps', (0.7, 0.03, 0.05), rough=0.25, coat=0.6, emit=(1.0, 0.05, 0.1), strength=0.4)
    for k in range(6):
        L.box(f'Step {k}', (-0.6, 8.0 + k * 0.45, 0.2 + k * 0.4), (4.0, 0.45, 0.4 + k * 0.0), red, coll=steps)
    L.box('Booth', (2.6, 6.6, 1.1), (1.4, 1.0, 2.2), L.mat('Booth', (0.9, 0.85, 0.75), rough=0.3, coat=0.5), bevel=0.03, coll=booth)
    L.box('Booth window', (2.6, 6.08, 1.4), (1.1, 0.02, 0.7), L.emission('Booth window', WARM, 2.5), coll=booth)
    sign('Booth sign', 'TICKETS', 2.6, 6.06, 2.05, 1.2, 0.3, booth, bg=(200, 20, 30), fg=(255, 255, 255), glow=2.5)
    # Two yellow cabs passing in the back.
    for k, x in enumerate((-4.5, 5.5)):
        L.box(f'Cab {k}', (x, 11.5, 0.55), (2.2, 1.0, 0.7), L.mat('Cab', (0.95, 0.75, 0.05), rough=0.3, coat=0.8), bevel=0.08, coll=room)
        L.box(f'Cab roof {k}', (x, 11.5, 1.1), (1.2, 0.9, 0.45), L.mat('Cab', (0.95, 0.75, 0.05), rough=0.3, coat=0.8), bevel=0.08, coll=room)
        for dx in (-0.7, 0.7):
            L.cylinder(f'Wheel {k}{dx}', (x + dx, 11.0, 0.22), 0.22, 0.12, M['black'], rot=(math.radians(90), 0, 0), coll=room)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.85, 1.0), 380, size=(3, 2), coll=room)
    L.area('Billboard glow', (0, 14, 6), (0, 5, 0), (1.0, 0.5, 0.8), 800, size=(12, 6), coll=room)
    return s, room, fx, [('Ticket booth', booth), ('Red steps', steps)]


def landmark_apollo():
    """A grand old theatre stage: red curtains swagged, gold proscenium, footlights, a lucky stump on a plinth."""
    s, room, fx = setup()
    M = materials()
    stump, mic = L.collection('Lucky stump'), L.collection('Vintage mic')
    L.plane('Stage', (0, 6, 0), (30, 14), L.mat('Stage boards', (0.22, 0.12, 0.06), rough=0.4, coat=0.4), coll=room)
    BW = 8.6
    L.wall('Cyc', (0, BW + 0.2, 2.5), (18, 6), L.mat('Back drop', (0.12, 0.03, 0.05), rough=0.9), coll=room)
    curtain = L.mat('Curtain', (0.45, 0.02, 0.05), rough=0.6, sheen=0.9)
    # Pleated curtains: a row of half-cylinders left and right, and a swag across the top.
    for sgn in (-1, 1):
        for k in range(10):
            L.cylinder(f'Pleat {sgn}{k}', (sgn * (2.6 + k * 0.28), BW - 0.4, 2.4), 0.16, 4.8, curtain, verts=16, coll=room)
    for k in range(40):
        L.cylinder(f'Swag {k}', (-5.6 + k * 0.28, BW - 0.6, 4.2), 0.16, 1.2, curtain, verts=16, coll=room)
    gold = L.mat('Proscenium gold', (0.85, 0.6, 0.22), rough=0.3, metal=0.9)
    L.box('Proscenium top', (0, BW - 0.9, 4.9), (14, 0.4, 0.6), gold, coll=room)
    for sgn in (-1, 1):
        L.box(f'Proscenium side {sgn}', (sgn * 5.8, BW - 0.9, 2.5), (0.6, 0.4, 5.0), gold, coll=room)
    for k in range(16):
        x = -5.0 + k * 0.66
        L.box(f'Footlight {k}', (x, 4.4, 0.05), (0.5, 0.15, 0.1), M['black'], coll=room)
        L.box(f'Footlight glow {k}', (x, 4.48, 0.08), (0.46, 0.02, 0.06), L.emission(f'Foot {k}', WARM, 10), coll=room)
    # The lucky stump on its plinth (right) and a vintage ribbon mic (centre, its own layer).
    L.box('Plinth', (2.6, 6.6, 0.5), (0.5, 0.5, 1.0), L.mat('Plinth', (0.1, 0.06, 0.04), rough=0.4, coat=0.5), bevel=0.02, coll=stump)
    st = L.cylinder('Stump', (2.6, 6.6, 1.16), 0.2, 0.32, L.mat('Stump', (0.35, 0.22, 0.12), rough=0.9), verts=14, coll=stump)
    bump(st.data.materials[0], scale=20, strength=0.6)
    L.cylinder('Stump rings', (2.6, 6.6, 1.33), 0.19, 0.01, L.mat('Rings', (0.6, 0.45, 0.3), rough=0.8), coll=stump)
    mic_stand('Ribbon mic', 0.0, 6.2, M, mic, z=1.45, vintage=True)
    L.spot('Follow spot', (0, -2, 6), (0, 5.5, 0.5), (1.0, 0.95, 0.85), 2500, size_deg=14, blend=0.5, coll=room, volume=True)
    L.haze((-7, 2, 0), (7, 9, 5), density=0.008, coll=fx)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 300, size=(3, 2), coll=room)
    L.area('Curtain wash', (0, 4.5, 4.5), (0, BW, 2.0), (1.0, 0.6, 0.5), 300, size=(8, 0.5), coll=room)
    return s, room, fx, [('Lucky stump', stump), ('Vintage mic', mic)]



# ---------------------------------------------------------------- Poppywood: the Linden Wellness Centre and The Lantern

def linden_tree(name, x, y, coll, height=5.2, r=2.0, seed=4):
    """The old linden in the Linden's courtyard: a thick trunk and a wide, soft crown of pale green."""
    rng = random.Random(seed)
    bark = L.mat(name + ' bark', (0.2, 0.14, 0.1), rough=0.95)
    bump(bark, scale=14, strength=0.5)
    L.cylinder(name + ' trunk', (x, y, height * 0.3), 0.32, height * 0.6, bark, verts=18, coll=coll)
    for k in range(3):
        a = k * 2.1 + 0.4
        br = L.cylinder(f'{name} branch {k}', (x + 0.45 * math.cos(a), y + 0.2 * math.sin(a), height * 0.62), 0.12, 1.4, bark, verts=10, coll=coll)
        br.rotation_euler = (0.6 * math.sin(a), 0.7 * math.cos(a), 0)
    leaves = L.mat(name + ' leaves', (0.2, 0.36, 0.1), rough=0.8)
    noise_color(leaves, (0.13, 0.26, 0.07), (0.38, 0.52, 0.16), scale=5)
    dark = L.mat(name + ' shade leaves', (0.12, 0.24, 0.07), rough=0.85)
    for k in range(70):
        L.sphere(f'{name} crown {k}', (x + rng.uniform(-r, r) * .85, y + rng.uniform(-r, r) * .45, height * 0.85 + rng.uniform(-.6, 1.0)), r * rng.uniform(.17, .3), leaves if k % 3 else dark, coll=coll, ico=True, subdiv=2)


def canyon(im, d, seed=6, evening=False):
    """Hills of the canyon behind the Linden: dry gold slopes, dark chaparral, a few houses on the ridge."""
    w, h = im.size
    rng = random.Random(seed)
    for layer, (col, base, amp) in enumerate(((150, 140, 110), (176, 150, 96), (140, 118, 74)) if not evening else ((92, 80, 110), (120, 92, 96), (86, 66, 72))):
        pts = [(0, h)]
        for x in range(0, w + 40, 40):
            pts.append((x, h * (0.35 + 0.18 * layer) - amp * 0 - 60 * math.sin(x / (230 + 60 * layer) + seed + layer) - 25 * math.sin(x / 71 + layer)))
        pts.append((w, h))
        d.polygon(pts, fill=(col, base, amp) + (255,))
        for _ in range(260):
            x, yy = rng.randint(0, w), rng.randint(int(h * (0.45 + 0.18 * layer)), h)
            r = rng.randint(2, 6)
            shade = (52, 70, 40) if not evening else (40, 40, 52)
            d.ellipse([x - r, yy - r * .6, x + r, yy + r * .6], fill=shade + (255,))
    for _ in range(9):
        x = rng.randint(0, w)
        yy = int(h * 0.42 - 60 * math.sin(x / 230 + seed))
        d.rectangle([x, yy - 14, x + 26, yy], fill=(236, 228, 214, 255))
        d.polygon([(x - 3, yy - 14), (x + 13, yy - 24), (x + 29, yy - 14)], fill=(176, 92, 64, 255))


def linden_mark(im, d, fg=(84, 112, 92), bg=None):
    """The Linden's mark: a heart-shaped linden leaf over the name, as on its door."""
    w, h = im.size
    if bg:
        d.rectangle([0, 0, w, h], fill=bg + (255,))
    cx, cy, r = w / 2, h * 0.34, h * 0.22
    d.ellipse([cx - r, cy - r * .9, cx, cy + r * .3], fill=fg + (255,))
    d.ellipse([cx, cy - r * .9, cx + r, cy + r * .3], fill=fg + (255,))
    d.polygon([(cx - r * .98, cy - r * .1), (cx + r * .98, cy - r * .1), (cx, cy + r * 1.05)], fill=fg + (255,))
    d.line([(cx, cy - r * .6), (cx, cy + r * 1.3)], fill=(bg or (240, 236, 226)) + (255,), width=max(2, int(h * .012)))
    f = font(int(h * 0.12))
    for t, yy in (('THE LINDEN', h * 0.66), ('WELLNESS CENTRE', h * 0.82)):
        ff = f if t == 'THE LINDEN' else font(int(h * 0.075))
        tw = d.textlength(t, font=ff)
        d.text(((w - tw) / 2, yy), t, font=ff, fill=fg + (255,))


def books(name, x0, x1, y, z, coll, seed=1, h=(0.2, 0.3)):
    rng = random.Random(seed)
    x = x0
    while x < x1:
        t = rng.uniform(0.03, 0.06)
        hh = rng.uniform(*h)
        col = rng.choice([(0.55, 0.35, 0.25), (0.3, 0.38, 0.32), (0.82, 0.76, 0.62), (0.2, 0.25, 0.35), (0.62, 0.5, 0.3), (0.45, 0.2, 0.18), (0.75, 0.7, 0.66)])
        L.box(f'{name} {x:.2f}', (x + t / 2, y, z + hh / 2), (t, 0.2, hh), L.mat(f'{name} {x:.2f}', col, rough=0.7), coll=coll)
        x += t + 0.004


def landmark_therapy():
    """Dr. Hale's room upstairs at the Linden: a linen sofa, her armchair, a low table with tissues and water, books,
    and a tall window onto the canyon in the afternoon."""
    s, room, fx = setup()
    M = materials()
    sofa, armchair, table = L.collection('Therapy sofa'), L.collection('Therapist armchair'), L.collection('Side table')
    world(s, (0.7, 0.72, 0.75), 0.35)
    BW = 7.6
    plaster = L.mat('Warm plaster', (0.8, 0.72, 0.62), rough=0.9)
    L.plane('Floor', (0, 6, 0), (30, 14), oak_floor('Pale oak', (0.52, 0.38, 0.25)), coll=room)
    L.plane('Rug', (-0.4, 5.9, 0.004), (4.6, 2.6), L.mat('Wool rug', (0.42, 0.24, 0.17), rough=1.0, sheen=0.4), coll=room)
    L.plane('Rug border', (-0.4, 5.9, 0.002), (4.9, 2.9), L.mat('Rug border', (0.62, 0.55, 0.44), rough=1.0), coll=room)
    # The back wall with a tall window on the right: canyon hills and the linden's crown outside.
    L.wall('Back wall left', (-3.4, BW, 2.0), (8.4, 4.4), plaster, coll=room)
    L.wall('Back wall right', (5.4, BW, 2.0), (3.6, 4.4), plaster, coll=room)
    L.wall('Back wall top', (2.1, BW, 3.75), (3.2, 0.9), plaster, coll=room)
    L.wall('Back wall low', (2.1, BW, 0.25), (3.2, 0.5), plaster, coll=room)
    wood = L.mat('Window wood', (0.85, 0.82, 0.76), rough=0.5)
    for x in (0.5, 2.1, 3.7):
        L.box(f'Window jamb {x}', (x, BW - 0.04, 1.9), (0.08, 0.12, 2.8), wood, coll=room)
    for z in (0.5, 1.9, 3.3):
        L.box(f'Window rail {z}', (2.1, BW - 0.04, z), (3.3, 0.12, 0.08), wood, coll=room)
    L.box('Window sill', (2.1, BW - 0.16, 0.5), (3.5, 0.3, 0.05), wood, coll=room)
    sky('Sky', 'day', room, y=90, cloud=4, seed=21)
    hills = texture('canyon-day', 2048, 600, lambda im, d: canyon(im, d, seed=6))
    L.wall('Canyon', (2.0, 40, 6.5), (60, 17), L.image_mat('Canyon', hills, emit_strength=0.85, rough=1), coll=room)
    linden_tree('Window linden', 3.4, 12, room, height=6.0, r=2.2)
    for k, (dx, h) in enumerate(((-0.6, 0.0), (0.6, 0.15))):
        L.box(f'Curtain {k}', (0.35 + dx * 0 + (0 if k == 0 else 3.5), BW - 0.18, 1.9 + h * 0), (0.32, 0.06, 3.0), L.mat('Linen curtain', (0.92, 0.89, 0.82), rough=0.9, sheen=0.5), bevel=0.04, coll=room)
    # Bookshelves on the left wall section, a framed print, and the Linden's leaf mark on a little brass plate.
    walnut = M['walnut']
    L.box('Shelf case', (-3.2, BW - 0.2, 1.4), (2.2, 0.4, 2.8), walnut, coll=room)
    for k in range(5):
        z = 0.15 + k * 0.62
        L.box(f'Shelf {k}', (-3.2, BW - 0.32, z), (2.1, 0.3, 0.03), L.mat('Shelf oak', (0.5, 0.34, 0.2), rough=0.5), coll=room)
        if k < 4:
            books(f'Books {k}', -4.2, -2.4 if k % 2 else -2.9, BW - 0.34, z + 0.02, room, seed=k + 3)
    plant('Shelf plant', -2.55, BW - 0.34, M, room, height=0.6, seed=3)
    def print_art(im, d):
        w, h = im.size
        d.rectangle([0, 0, w, h], fill=(238, 232, 220, 255))
        for k, (c, cx, cy, r) in enumerate((((198, 134, 96), .38, .45, .28), ((112, 140, 118), .62, .55, .24), ((226, 196, 140), .5, .32, .14))):
            d.ellipse([w * (cx - r), h * (cy - r * .8), w * (cx + r), h * (cy + r * .8)], fill=c + (255,))
    art = texture('therapy-print', 600, 800, print_art)
    L.box('Print frame', (-0.9, BW - 0.03, 2.1), (1.0, 0.04, 1.3), walnut, coll=room)
    L.wall('Print', (-0.9, BW - 0.06, 2.1), (0.88, 1.18), L.image_mat('Print', art, rough=0.6), coll=room)
    plate = texture('linden-plate', 512, 400, lambda im, d: linden_mark(im, d, fg=(72, 58, 38), bg=(196, 160, 92)))
    L.wall('Linden plate', (-0.9, BW - 0.03, 1.2), (0.36, 0.28), L.image_mat('Linden plate', plate, rough=0.3), coll=room)
    floor_lamp('Lamp', -3.0, 6.3, M, room)
    ceiling('Ceiling', -3, 9, (0.9, 0.88, 0.85), room)
    # Her room's furniture: the sofa (left), her armchair angled toward it (right), and the low table between.
    linen = L.mat('Oatmeal linen', (0.72, 0.66, 0.56), rough=0.95, sheen=0.6)
    L.box('Sofa base', (-1.6, 6.5, 0.24), (2.4, 0.95, 0.3), linen, bevel=0.06, coll=sofa)
    for k in range(2):
        L.box(f'Sofa seat {k}', (-2.18 + k * 1.16, 6.42, 0.47), (1.12, 0.85, 0.18), linen, bevel=0.07, coll=sofa)
        L.box(f'Sofa back {k}', (-2.18 + k * 1.16, 6.88, 0.78), (1.12, 0.2, 0.55), linen, bevel=0.08, coll=sofa)
    for sx in (-2.88, -0.32):
        L.box(f'Sofa arm {sx}', (sx, 6.5, 0.55), (0.18, 0.95, 0.42), linen, bevel=0.07, coll=sofa)
    for k, col in enumerate(((0.36, 0.48, 0.4), (0.78, 0.58, 0.42))):
        pl = L.box(f'Cushion {k}', (-2.55 + k * 1.95, 6.72, 0.78), (0.42, 0.14, 0.4), L.mat(f'Cushion {k}', col, rough=0.9, sheen=0.5), bevel=0.06, coll=sofa)
        pl.rotation_euler = (-0.25, 0, 0.15 * (1 - 2 * k))
    L.box('Throw', (-2.4, 6.45, 0.57), (0.5, 0.8, 0.03), L.mat('Throw', (0.45, 0.52, 0.48), rough=1.0, sheen=0.7), bevel=0.01, coll=sofa)
    leather = L.mat('Cognac leather', (0.36, 0.17, 0.07), rough=0.4, coat=0.3)
    parts = [
        L.box('Armchair seat', (2.6, 6.0, 0.42), (0.85, 0.8, 0.16), leather, bevel=0.06, coll=armchair),
        L.box('Armchair back', (2.6, 6.36, 0.8), (0.85, 0.16, 0.66), leather, bevel=0.07, coll=armchair),
        L.box('Armchair arm L', (2.18, 6.05, 0.62), (0.12, 0.75, 0.12), leather, bevel=0.05, coll=armchair),
        L.box('Armchair arm R', (3.02, 6.05, 0.62), (0.12, 0.75, 0.12), leather, bevel=0.05, coll=armchair),
    ]
    for dx, dy in ((-0.36, -0.32), (0.36, -0.32), (-0.36, 0.32), (0.36, 0.32)):
        parts.append(L.cylinder('Armchair leg', (2.6 + dx, 6.0 + dy, 0.17), 0.025, 0.34, M['walnut'], coll=armchair))
    pad = L.box('Notepad', (2.85, 6.05, 0.69), (0.22, 0.3, 0.015), L.mat('Notepad', (0.95, 0.94, 0.9), rough=0.7), coll=armchair)
    parts.append(pad)
    for o in parts:
        o.rotation_euler.z += math.radians(-28)
    L.cylinder('Table top', (0.55, 5.9, 0.42), 0.36, 0.04, M['walnut'], coll=table)
    L.cylinder('Table stem', (0.55, 5.9, 0.21), 0.05, 0.42, M['walnut'], coll=table)
    L.cylinder('Table foot', (0.55, 5.9, 0.015), 0.22, 0.03, M['walnut'], coll=table)
    L.box('Tissue box', (0.42, 5.88, 0.5), (0.24, 0.13, 0.1), L.mat('Tissue box', (0.86, 0.84, 0.78), rough=0.6), bevel=0.01, coll=table)
    L.box('Tissue', (0.42, 5.88, 0.57), (0.08, 0.06, 0.06), L.mat('Tissue', (1, 1, 1), rough=0.9), coll=table)
    L.lathe('Water glass', [(0.0, 0.0), (0.035, 0.0), (0.04, 0.13), (0.0, 0.13)], (0.72, 5.82, 0.44), M['glass'], coll=table)
    L.cylinder('Water', (0.72, 5.82, 0.5), 0.034, 0.09, L.mat('Water', (0.8, 0.9, 1.0), rough=0.02, transmission=1.0), coll=table)
    sun('Sun', (55, 0, 200), (1.0, 0.92, 0.8), 3.2, coll=room)
    L.area('Window light', (2.1, BW - 0.6, 2.0), (0, 5, 0.6), (1.0, 0.95, 0.88), 500, size=(3, 2.6), coll=room)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.9, 0.82), 300, size=(3, 2), coll=room)
    return s, room, fx, [('Therapy sofa', sofa), ('Therapist armchair', armchair), ('Side table', table)]


def landmark_wellness_courtyard():
    """The Linden's courtyard in the morning: the old linden in a stone circle, cream arches, a training deck with mats
    and kettlebells (left) and the chef's outdoor counter with the day's produce (right)."""
    s, room, fx = setup()
    M = materials()
    mats, counter = L.collection('Training mats'), L.collection('Kitchen counter')
    world(s, (0.6, 0.72, 0.9), 0.55)
    sky('Sky', 'day', room, y=150, cloud=6, seed=33)
    stone = bricks('Courtyard stone', (0.72, 0.66, 0.56), (0.66, 0.6, 0.5), (0.5, 0.46, 0.4), scale=1.0, width=0.9, height=0.6, rough=0.85, offset=0.5)
    L.plane('Floor', (0, 8, 0), (40, 20), stone, coll=room)
    BW = 10.5
    stucco = L.mat('Cream stucco', (0.86, 0.8, 0.68), rough=0.95)
    bump(stucco, scale=30, strength=0.08)
    # A low garden wall with a timber pergola over it, and the hedge and trees of the garden beyond.
    L.box('Garden wall', (0, BW, 0.55), (26, 0.4, 1.1), stucco, coll=room)
    L.box('Wall cap', (0, BW - 0.02, 1.12), (26, 0.5, 0.06), L.mat('Terracotta cap', (0.66, 0.34, 0.22), rough=0.8), coll=room)
    timber = L.mat('Pergola timber', (0.4, 0.27, 0.16), rough=0.7)
    for k in range(-5, 6):
        L.box(f'Post {k}', (k * 2.2, BW - 0.6, 1.6), (0.18, 0.18, 3.2), stucco, coll=room)
    L.box('Pergola beam', (0, BW - 0.6, 3.25), (26, 0.22, 0.24), timber, coll=room)
    for k in range(-12, 13):
        L.box(f'Rafter {k}', (k * 0.9, BW - 1.4, 3.42), (0.1, 2.2, 0.14), timber, coll=room)
    hedge = L.mat('Hedge', (0.12, 0.26, 0.08), rough=0.9)
    noise_color(hedge, (0.08, 0.18, 0.05), (0.2, 0.36, 0.1), scale=6)
    L.box('Garden hedge', (0, BW + 1.6, 1.0), (30, 1.4, 2.0), hedge, coll=room)
    for k, x in enumerate((-9, -4, 5, 10)):
        tree(f'Garden tree {k}', x, BW + 6, room, height=6.5, r=2.0, seed=k + 40, color=(0.1, 0.24, 0.07))
    hills = texture('canyon-court', 2048, 600, lambda im, d: canyon(im, d, seed=9))
    L.wall('Canyon', (0, 70, 9), (130, 26), L.image_mat('Canyon', hills, emit_strength=0.85, rough=1), coll=room)
    # The linden in its stone circle, just right of centre, with a round bench.
    L.cylinder('Tree circle', (0.6, 8.6, 0.2), 1.3, 0.4, L.mat('Circle stone', (0.62, 0.58, 0.5), rough=0.8), verts=48, coll=room)
    L.cylinder('Tree soil', (0.6, 8.6, 0.41), 1.17, 0.02, L.mat('Mulch', (0.18, 0.12, 0.08), rough=1.0), verts=48, coll=room)
    linden_tree('Linden', 0.6, 8.6, room, height=3.9, r=2.0)
    sign_path = texture('linden-court', 600, 420, lambda im, d: linden_mark(im, d, fg=(78, 104, 84)))
    L.wall('Linden mark', (-3.3, BW - 0.21, 0.58), (0.86, 0.6), L.image_mat('Linden mark', sign_path, rough=0.6), coll=room)
    for k, x in enumerate((-5.6, 5.8)):
        L.lathe(f'Olive pot {k}', [(0.0, 0.0), (0.3, 0.0), (0.42, 0.7), (0.0, 0.7)], (x, 8.2, 0), L.mat('Terracotta pot', (0.62, 0.32, 0.2), rough=0.8), coll=room)
        tree(f'Olive {k}', x, 8.2, room, height=2.4, r=0.8, seed=k + 70, color=(0.22, 0.3, 0.16))
    # The training deck (left): two mats, kettlebells, a wooden box and a rolled towel.
    L.box('Deck', (-2.2, 6.4, 0.04), (2.6, 1.8, 0.08), teak('Deck teak'), coll=mats)
    for k, col in enumerate(((0.36, 0.5, 0.44), (0.82, 0.62, 0.48))):
        L.box(f'Mat {k}', (-2.85 + k * 1.2, 6.35, 0.095), (0.62, 1.5, 0.012), L.mat(f'Mat {k}', col, rough=0.9), coll=mats)
    for k, (x, r) in enumerate(((-1.2, 0.12), (-0.95, 0.1), (-0.75, 0.09))):
        L.sphere(f'Kettlebell {k}', (x, 7.0, 0.08 + r), r, M['black'], coll=mats)
        L.cylinder(f'Kettlebell handle {k}', (x, 7.0, 0.1 + 2 * r), r * 0.6, 0.03, M['black'], rot=(math.radians(90), 0, 0), coll=mats)
    L.box('Plyo box', (-3.3, 7.0, 0.33), (0.6, 0.5, 0.5), L.mat('Box ply', (0.7, 0.55, 0.36), rough=0.7), bevel=0.02, coll=mats)
    L.cylinder('Towel', (-1.6, 5.85, 0.16), 0.07, 0.5, L.mat('Towel', (0.95, 0.94, 0.9), rough=1.0), rot=(0, math.radians(90), 0), coll=mats)
    L.lathe('Water bottle', [(0.0, 0.0), (0.04, 0.0), (0.04, 0.2), (0.02, 0.24), (0.0, 0.24)], (-1.5, 6.4, 0.1), L.mat('Bottle steel', (0.4, 0.55, 0.5), rough=0.3, metal=0.6), coll=mats)
    # The chef's counter (right): a long oak top, a board of vegetables, bowls, a juicer and herb pots.
    L.box('Counter body', (2.20, 6.7, 0.45), (2.6, 0.75, 0.9), L.mat('Counter tile', (0.3, 0.42, 0.38), rough=0.5, coat=0.3), bevel=0.01, coll=counter)
    L.box('Counter top', (2.20, 6.68, 0.92), (2.7, 0.85, 0.06), M['oak'], bevel=0.01, coll=counter)
    L.box('Board', (1.90, 6.6, 0.96), (0.6, 0.38, 0.03), L.mat('Board', (0.62, 0.44, 0.26), rough=0.6), bevel=0.01, coll=counter)
    rng = random.Random(12)
    veg = [((0.9, 0.35, 0.1), 0.05), ((0.2, 0.5, 0.15), 0.06), ((0.8, 0.1, 0.12), 0.045), ((0.95, 0.8, 0.2), 0.04)]
    for k in range(9):
        c, r = veg[k % 4]
        L.sphere(f'Veg {k}', (1.68 + (k % 5) * 0.1 + rng.uniform(-.02, .02), 6.55 + (k // 5) * 0.12, 0.99 + r * 0.6), r, L.mat(f'Veg {k}', c, rough=0.45), coll=counter, ico=True, subdiv=2)
    for k, x in enumerate((2.55, 2.9)):
        L.lathe(f'Bowl {k}', [(0.0, 0.0), (0.06, 0.0), (0.16, 0.09), (0.0, 0.09)], (x, 6.62, 0.95), L.mat(f'Bowl {k}', [(0.92, 0.9, 0.85), (0.5, 0.62, 0.55)][k], rough=0.3, coat=0.4), coll=counter)
    for k in range(3):
        L.sphere(f'Lemon {k}', (2.52 + k * 0.05, 6.6, 1.02), 0.04, L.mat('Lemon', (0.95, 0.8, 0.1), rough=0.4), coll=counter)
    L.cylinder('Juicer', (3.25, 6.75, 1.08), 0.08, 0.26, M['chrome'], coll=counter)
    L.lathe('Juice', [(0.0, 0.0), (0.035, 0.0), (0.04, 0.14), (0.0, 0.14)], (3.10, 6.5, 0.95), L.mat('Green juice', (0.35, 0.6, 0.15), rough=0.1, transmission=0.4), coll=counter)
    for k in range(3):
        x = 1.2 + k * 0.22
        L.lathe(f'Herb pot {k}', [(0.0, 0.0), (0.06, 0.0), (0.075, 0.12), (0.0, 0.12)], (x, 6.85, 0.95), L.mat('Herb pot', (0.66, 0.34, 0.2), rough=0.8), coll=counter)
        for j in range(5):
            lf = L.sphere(f'Herb {k}{j}', (x + rng.uniform(-.04, .04), 6.85 + rng.uniform(-.03, .03), 1.12 + rng.uniform(0, .08)), 0.04, M['green'], coll=counter, ico=True, subdiv=1)
            lf.scale = (1, 0.5, 1.4)
    sun('Sun', (50, 0, 215), DAY, 4.2, coll=room)
    L.area('Fill', (0, 1.0, 3.0), (0, 6, 0.8), (0.95, 0.97, 1.0), 300, size=(4, 2), coll=room)
    return s, room, fx, [('Training mats', mats), ('Kitchen counter', counter)]


def landmark_wellness_suite():
    """A room in the Linden's residential wing at dusk: a made bed, sheer curtains on the canyon, a desk with tea, a
    humidifier and a whiteboard for vocal rest, and a packed bag by the door."""
    s, room, fx = setup()
    M = materials()
    bed, desk, bag = L.collection('Suite bed'), L.collection('Writing desk'), L.collection('Packed bag')
    world(s, (0.3, 0.26, 0.34), 0.3)
    BW = 7.6
    sage = L.mat('Sage wall', (0.56, 0.62, 0.54), rough=0.9)
    L.plane('Floor', (0, 6, 0), (30, 14), oak_floor('Honey oak', (0.46, 0.3, 0.17)), coll=room)
    L.wall('Back wall left', (-4.2, BW, 2.0), (7.6, 4.4), sage, coll=room)
    L.wall('Back wall right', (5.8, BW, 2.0), (7.6, 4.4), sage, coll=room)
    L.wall('Back wall top', (0.8, BW, 3.9), (2.4, 1.0), sage, coll=room)
    L.wall('Back wall low', (0.8, BW, 0.3), (2.4, 0.6), sage, coll=room)
    frame = L.mat('Frame white', (0.9, 0.88, 0.84), rough=0.5)
    for x in (-0.4, 0.8, 2.0):
        L.box(f'Jamb {x}', (x, BW - 0.04, 2.0), (0.07, 0.1, 2.8), frame, coll=room)
    for z in (0.6, 3.4):
        L.box(f'Rail {z}', (0.8, BW - 0.04, z), (2.5, 0.1, 0.07), frame, coll=room)
    sky('Sky', 'dusk', room, y=90, seed=12)
    hills = texture('canyon-dusk', 2048, 600, lambda im, d: canyon(im, d, seed=14, evening=True))
    L.wall('Canyon', (0.8, 40, 6.0), (60, 17), L.image_mat('Canyon dusk', hills, emit_strength=0.7, rough=1), coll=room)
    sheer = L.mat('Sheer', (0.98, 0.96, 0.92), rough=0.9, alpha=0.55, transmission=0.3)
    for k, x in enumerate((-0.15, 1.75)):
        L.box(f'Sheer {k}', (x, BW - 0.2, 2.0), (0.5, 0.04, 3.0), sheer, coll=room)
    L.box('Curtain rod', (0.8, BW - 0.2, 3.55), (3.4, 0.03, 0.03), M['brass'], coll=room)
    ceiling('Ceiling', -3, 9, (0.88, 0.86, 0.82), room)
    plate = texture('linden-suite', 512, 400, lambda im, d: linden_mark(im, d, fg=(236, 232, 220), bg=(84, 104, 88)))
    L.wall('Door plate', (-4.4, BW - 0.03, 1.6), (0.36, 0.28), L.image_mat('Door plate', plate, rough=0.4), coll=room)
    L.box('Door', (-4.4, BW - 0.02, 1.05), (1.0, 0.05, 2.1), L.mat('Door oak', (0.42, 0.28, 0.16), rough=0.5), coll=room)
    L.cylinder('Door handle', (-4.0, BW - 0.08, 1.0), 0.02, 0.14, M['brass'], rot=(0, math.radians(90), 0), coll=room)
    # The bed (right), made tight with a wool blanket folded at the foot.
    oak = M['oak']
    L.box('Bed frame', (2.9, 6.5, 0.22), (2.0, 2.2, 0.3), oak, bevel=0.02, coll=bed)
    L.box('Headboard', (2.9, 7.55, 0.75), (2.1, 0.1, 1.1), L.mat('Headboard linen', (0.76, 0.72, 0.64), rough=0.95, sheen=0.5), bevel=0.04, coll=bed)
    L.box('Mattress', (2.9, 6.45, 0.48), (1.9, 2.0, 0.24), L.mat('Duvet', (0.95, 0.94, 0.9), rough=0.9, sheen=0.4), bevel=0.08, coll=bed)
    L.box('Blanket', (2.9, 5.8, 0.62), (1.95, 0.6, 0.06), L.mat('Wool blanket', (0.42, 0.5, 0.44), rough=1.0, sheen=0.6), bevel=0.03, coll=bed)
    for k in range(2):
        pl = L.box(f'Pillow {k}', (2.42 + k * 0.96, 7.2, 0.7), (0.8, 0.3, 0.22), L.mat('Pillow', (0.97, 0.96, 0.93), rough=0.9), bevel=0.08, coll=bed)
        pl.rotation_euler.x = -0.35
    L.box('Night table', (4.25, 7.2, 0.3), (0.5, 0.45, 0.6), oak, bevel=0.01, coll=bed)
    L.lathe('Night lamp', [(0.0, 0.0), (0.08, 0.0), (0.05, 0.25), (0.13, 0.25), (0.1, 0.45), (0.0, 0.45)], (4.25, 7.2, 0.6), L.mat('Lamp ceramic', (0.9, 0.86, 0.78), rough=0.4, emit=WARM, strength=1.5), coll=bed)
    L.point('Night light', (4.25, 7.1, 1.0), WARM, 60, radius=0.1, coll=bed)
    # The desk (left): a tea set, a humidifier breathing mist, and a whiteboard with the day's vocal-rest note.
    L.box('Desk top', (-2.2, 6.9, 0.76), (1.7, 0.7, 0.05), oak, bevel=0.01, coll=desk)
    for x in (-2.95, -1.45):
        L.box(f'Desk leg {x}', (x, 6.9, 0.37), (0.05, 0.6, 0.74), oak, coll=desk)
    L.box('Desk chair seat', (-2.2, 6.35, 0.46), (0.48, 0.45, 0.05), oak, coll=desk)
    L.box('Desk chair back', (-2.2, 6.15, 0.75), (0.48, 0.04, 0.5), oak, coll=desk)
    for x in (-2.41, -1.99):
        for y in (6.15, 6.55):
            L.box(f'Desk chair leg {x} {y}', (x, y, 0.22), (0.04, 0.04, 0.44), oak, coll=desk)
    L.cylinder('Humidifier', (-2.8, 7.0, 0.92), 0.1, 0.28, L.mat('Humidifier', (0.92, 0.94, 0.95), rough=0.3), coll=desk)
    mist = L.mat('Mist', (1, 1, 1), rough=1.0, alpha=0.12)
    for k in range(3):
        L.sphere(f'Mist {k}', (-2.8 + k * 0.02, 7.0, 1.1 + k * 0.07), 0.035 + k * 0.02, mist, coll=desk)
    L.lathe('Teapot', [(0.0, 0.0), (0.08, 0.0), (0.11, 0.08), (0.08, 0.15), (0.03, 0.17), (0.0, 0.17)], (-2.2, 7.0, 0.79), L.mat('Teapot', (0.36, 0.48, 0.42), rough=0.3, coat=0.5), coll=desk)
    L.lathe('Mug', [(0.0, 0.0), (0.045, 0.0), (0.05, 0.1), (0.0, 0.1)], (-1.85, 6.85, 0.79), L.mat('Mug', (0.92, 0.9, 0.86), rough=0.3), coll=desk)
    L.cylinder('Honey', (-1.65, 6.95, 0.84), 0.035, 0.1, L.mat('Honey', (0.85, 0.55, 0.1), rough=0.1, transmission=0.4), coll=desk)
    def whiteboard(im, d):
        w, h = im.size
        d.rectangle([0, 0, w, h], fill=(246, 246, 244, 255))
        ink = (40, 70, 140, 255)
        for t, yy, sz in (('VOCAL REST', 30, 64), ('NO TALKING.', 120, 48), ('WHISPERING COUNTS!', 186, 40), ('- Dr. Rao', 270, 34)):
            d.text((34, yy), t, font=font(sz), fill=ink)
    wb = texture('vocal-rest-board', 640, 340, whiteboard)
    L.box('Whiteboard frame', (-2.2, BW - 0.03, 1.75), (1.3, 0.03, 0.72), M['chrome'], coll=desk)
    L.wall('Whiteboard', (-2.2, BW - 0.05, 1.75), (1.24, 0.66), L.image_mat('Whiteboard', wb, rough=0.3), coll=desk)
    # A packed duffel by the bed: you're checking in, or you're going home.
    canvas = L.mat('Duffel canvas', (0.1, 0.16, 0.24), rough=0.85)
    strap = L.mat('Strap', (0.45, 0.28, 0.14), rough=0.5)
    L.cylinder('Duffel', (1.35, 5.6, 0.2), 0.2, 0.72, canvas, rot=(0, math.radians(90), 0), coll=bag)
    for sx in (-1, 1):
        L.cylinder(f'Duffel end {sx}', (1.35 + sx * 0.36, 5.6, 0.2), 0.205, 0.03, strap, rot=(0, math.radians(90), 0), coll=bag)
    for sx in (-0.15, 0.15):
        L.box(f'Duffel band {sx}', (1.35 + sx, 5.6, 0.2), (0.05, 0.41, 0.41), strap, bevel=0.02, coll=bag)
    L.rope('Duffel handle', (1.2, 5.6, 0.4), (1.5, 5.6, 0.4), -0.14, 0.015, strap, coll=bag)
    L.area('Window glow', (0.8, BW - 0.6, 2.0), (0, 5, 0.8), (1.0, 0.7, 0.6), 260, size=(2.4, 2.6), coll=room)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.86, 0.75), 280, size=(3, 2), coll=room)
    return s, room, fx, [('Suite bed', bed), ('Writing desk', desk), ('Packed bag', bag)]


def landmark_lantern():
    """The Lantern, Poppywood's indie club in an old print shop: a brick wall with the printer's ghost sign, a low stage
    with a stool and a mic under a paper lantern, string bulbs, the open-mic chalkboard, and the demo table by the door."""
    s, room, fx = setup()
    M = materials()
    stool_c, mic, board, demos = L.collection('Lantern stool'), L.collection('Open mic stand'), L.collection('Sign-up board'), L.collection('Demo table')
    world(s, (0.05, 0.04, 0.05), 0.2)
    BW = 7.4
    L.plane('Floor', (0, 6, 0), (30, 14), oak_floor('Old boards', (0.26, 0.15, 0.08)), coll=room)
    brick = bricks('Print shop brick', (0.42, 0.18, 0.11), (0.36, 0.15, 0.09), (0.24, 0.2, 0.17), scale=4.0, rough=0.9)
    bump(brick, scale=40, strength=0.15)
    L.wall('Back wall', (0, BW, 2.4), (18, 5.2), brick, coll=room)
    def ghost(im, d):
        w, h = im.size
        f = font(int(h * 0.42))
        t = 'HOLLIS PRINTING CO.'
        tw = d.textlength(t, font=f)
        d.text(((w - tw) / 2, h * 0.08), t, font=f, fill=(178, 120, 92, 255))
        f2 = font(int(h * 0.2))
        t2 = 'POSTERS · HANDBILLS · TICKETS'
        tw2 = d.textlength(t2, font=f2)
        d.text(((w - tw2) / 2, h * 0.62), t2, font=f2, fill=(170, 112, 86, 255))
    gp = texture('ghost-sign', 2000, 300, ghost)
    L.wall('Ghost sign', (1.2, BW - 0.02, 3.1), (4.6, 0.69), L.image_mat('Ghost sign', gp, rough=0.9), coll=room)
    def painted(im, d):
        w, h = im.size
        f = font(int(h * 0.62))
        t = 'THE LANTERN'
        tw = d.textlength(t, font=f)
        d.text(((w - tw) / 2 + 4, h * 0.14 + 4), t, font=f, fill=(40, 16, 8, 200))
        d.text(((w - tw) / 2, h * 0.14), t, font=f, fill=(250, 196, 92, 255))
    tp = texture('lantern-name', 1400, 240, painted)
    L.wall('Lantern name', (-2.6, BW - 0.02, 2.75), (3.2, 0.55), L.image_mat('Lantern name', tp, emit_strength=0.4, rough=0.6), coll=room)
    for k, x in enumerate((-3.75, -2.95)):
        poster(f'Gig poster {k}', x, BW - 0.03, 1.75 - k * 0.08, 0.66, 0.94, room, seed=40 + k, title=['SUN ACOUSTIC', 'TUE OPEN MIC'][k])
    ceiling('Ceiling', -3, 9, (0.06, 0.05, 0.05), room, z=3.6)
    for k in range(5):
        L.box(f'Beam {k}', (0, 1.0 + k * 1.6, 3.5), (18, 0.18, 0.2), L.mat('Beam', (0.16, 0.1, 0.06), rough=0.8), coll=room)
    string_lights('Bulbs front', -6, 6, 5.0, 3.2, room, n=30, sag=0.35, color=(1.0, 0.72, 0.4), strength=10)
    string_lights('Bulbs back', -6, 6, 6.8, 3.3, room, n=30, sag=0.3, color=(1.0, 0.72, 0.4), strength=10)
    # The stage: a low platform of painted boards across the back left, a worn rug on it, a small amp.
    L.box('Stage', (-0.6, 6.85, 0.15), (5.4, 1.5, 0.3), L.mat('Stage black', (0.05, 0.04, 0.04), rough=0.6), coll=room)
    L.box('Stage edge', (-0.6, 6.1, 0.29), (5.4, 0.04, 0.02), L.mat('Stage edge', (0.85, 0.7, 0.3), rough=0.4), coll=room)
    L.plane('Stage rug', (-0.6, 6.9, 0.305), (2.4, 1.3), L.mat('Stage rug', (0.45, 0.12, 0.1), rough=1.0, sheen=0.4), coll=room)
    speaker('Amp', 1.3, 7.1, 0.55, 0.45, M, room, z=0.3, d=0.3)
    # The paper lantern over the mic: a glowing ribbed globe on a cord.
    paper = L.mat('Lantern paper', (1.0, 0.86, 0.62), rough=0.8, emit=(1.0, 0.7, 0.36), strength=6)
    lan = L.sphere('Paper lantern', (-0.3, 6.75, 2.55), 0.42, paper, coll=room)
    lan.scale = (1, 1, 0.92)
    for k in range(6):
        L.cylinder(f'Lantern rib {k}', (-0.3, 6.75, 2.55 - 0.32 + k * 0.13), 0.42 * math.sin(math.acos(max(-0.99, min(0.99, (-0.32 + k * 0.13) / 0.42)))) + 0.004, 0.01, M['black'], coll=room)
    L.cylinder('Lantern cord', (-0.3, 6.75, 3.25), 0.006, 0.9, M['black'], coll=room)
    L.point('Lantern light', (-0.3, 6.6, 2.5), (1.0, 0.68, 0.34), 220, radius=0.35, coll=room)
    L.spot('Stage spot', (-0.3, 3.5, 3.4), (-0.3, 6.6, 0.6), (1.0, 0.85, 0.65), 900, size_deg=30, blend=0.7, coll=room, volume=True)
    L.haze((-6, 3, 0), (6, 8, 3.6), density=0.006, coll=fx)
    # The stool and the mic, each a layer so you can stand or sit at the mic.
    wood = L.mat('Stool wood', (0.48, 0.3, 0.16), rough=0.5)
    L.cylinder('Stool seat', (-0.75, 6.75, 1.0), 0.19, 0.05, wood, coll=stool_c)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        leg = L.cylinder(f'Stool leg {k}', (-0.75 + 0.12 * math.cos(a), 6.75 + 0.12 * math.sin(a), 0.65), 0.018, 0.72, wood, coll=stool_c)
        leg.rotation_euler = (0.12 * math.sin(a), -0.12 * math.cos(a), 0)
    L.cylinder('Stool ring', (-0.75, 6.75, 0.6), 0.15, 0.015, wood, coll=stool_c)
    mic_stand('Open mic', 0.15, 6.55, M, mic, z=1.42)
    L.cylinder('Mic cable', (0.4, 6.7, 0.31), 0.008, 0.6, M['black'], rot=(0, math.radians(90), 0.3), coll=mic)
    # The tip jar sits on the stage edge with the sign-up board: a chalkboard easel at the right of the stage.
    L.lathe('Tip jar', [(0.0, 0.0), (0.08, 0.0), (0.085, 0.2), (0.06, 0.23), (0.0, 0.23)], (1.55, 6.25, 0.3), M['glass'], coll=board)
    for k in range(5):
        bill = L.box(f'Tip {k}', (1.55 + (k - 2) * 0.02, 6.25, 0.36 + k * 0.025), (0.1, 0.05, 0.004), L.mat('Bill', (0.55, 0.7, 0.5), rough=0.8), coll=board)
        bill.rotation_euler = (0.3 * k, 0.2, 0.5 * k)
    def chalk(im, d):
        w, h = im.size
        d.rectangle([0, 0, w, h], fill=(30, 38, 34, 255))
        white = (236, 236, 228, 255)
        d.text((40, 30), 'OPEN MIC', font=font(80), fill=(250, 200, 110, 255))
        d.text((40, 120), 'SIGN UP · 2 SONGS EACH', font=font(34), fill=white)
        for i, t in enumerate(('1. Rosa D.', '2. The Hollow Pines', '3. Marcus (poems)', '4. Jade + cello', '5.', '6.', '7.')):
            d.text((50, 190 + i * 52), t, font=font(38), fill=white)
        d.text((40, h - 70), 'Mags runs the list. Be nice.', font=font(30), fill=(200, 210, 200, 255))
    cb = texture('open-mic-board', 640, 760, chalk)
    L.box('Easel frame', (2.35, 6.45, 1.05), (0.72, 0.04, 0.86), L.mat('Easel wood', (0.5, 0.33, 0.18), rough=0.6), coll=board)
    L.wall('Chalkboard', (2.35, 6.42, 1.05), (0.66, 0.8), L.image_mat('Chalkboard', cb, rough=0.9), coll=board)
    for dx in (-0.3, 0.3):
        leg = L.cylinder('Easel leg', (2.35 + dx, 6.5, 0.55), 0.015, 1.15, L.mat('Easel wood', (0.5, 0.33, 0.18), rough=0.6), coll=board)
        leg.rotation_euler.y = -dx * 0.25
    # The demo table by the door (left): a card table with a stack of burned CDs, a marker and a cash box.
    L.box('Card table', (-2.6, 5.5, 0.72), (1.0, 0.6, 0.03), L.mat('Card table top', (0.12, 0.25, 0.18), rough=0.8), coll=demos)
    for dx in (-0.45, 0.45):
        for dy in (-0.25, 0.25):
            L.cylinder('Card table leg', (-2.6 + dx, 5.5 + dy, 0.36), 0.012, 0.72, M['black'], coll=demos)
    rng = random.Random(3)
    for k in range(12):
        L.cylinder(f'Demo CD {k}', (-2.85 + rng.uniform(-.02, .02), 5.45, 0.745 + k * 0.012), 0.06, 0.01, L.mat('CD case', (0.9, 0.92, 0.95), rough=0.15, coat=0.6), coll=demos)
    for k in range(3):
        cd = L.box(f'Demo fan {k}', (-2.55 + k * 0.16, 5.42, 0.75), (0.13, 0.13, 0.008), L.mat(f'Demo sleeve {k}', [(0.95, 0.94, 0.9), (0.9, 0.72, 0.4), (0.7, 0.2, 0.2)][k], rough=0.5), coll=demos)
        cd.rotation_euler.z = 0.2 * (k - 1)
    L.box('Cash box', (-2.25, 5.65, 0.79), (0.24, 0.16, 0.1), L.mat('Cash box', (0.6, 0.1, 0.08), rough=0.4, coat=0.4), bevel=0.01, coll=demos)
    L.cylinder('Marker', (-2.65, 5.32, 0.745), 0.01, 0.13, M['black'], rot=(0, math.radians(90), 0.4), coll=demos)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.78, 0.55), 260, size=(3, 2), coll=room)
    L.area('Fill', (-3, 3, 2.5), (-1, 6, 1.0), (0.9, 0.65, 0.5), 90, size=(2, 2), coll=room)
    return s, room, fx, [('Lantern stool', stool_c), ('Open mic stand', mic), ('Sign-up board', board), ('Demo table', demos)]


ROOMS = {
    'yacht-bow': yacht_bow, 'yacht-hottub': yacht_hottub, 'yacht-sundeck': yacht_sundeck,
    'jet-galley': jet_galley, 'jet-stairs': jet_stairs, 'jet-lounge': jet_lounge,
    'home-closet': home_closet, 'home-studio': home_studio, 'home-kitchen': home_kitchen, 'home-pool': home_pool, 'home-beach': home_beach,
    'police-desk': police_desk, 'police-interview': police_interview, 'police-briefing': police_briefing,
    'court-hallway': court_hallway, 'court-witness': court_witness,
    'landmark-pier': landmark_pier, 'landmark-musicshow': landmark_musicshow, 'landmark-academy': landmark_academy,
    'landmark-stagedoor': landmark_stagedoor, 'landmark-radio': landmark_radio, 'landmark-park': landmark_park,
    'landmark-market': landmark_market, 'landmark-karaoke': landmark_karaoke, 'landmark-convention': landmark_convention,
    'landmark-opera': landmark_opera, 'landmark-eiffel': landmark_eiffel, 'landmark-shrine': landmark_shrine,
    'landmark-beach': landmark_beach, 'landmark-kiosk': landmark_kiosk, 'landmark-baile': landmark_baile,
    'landmark-timessquare': landmark_timessquare, 'landmark-apollo': landmark_apollo,
    'landmark-therapy': landmark_therapy, 'landmark-wellness-courtyard': landmark_wellness_courtyard,
    'landmark-wellness-suite': landmark_wellness_suite, 'landmark-lantern': landmark_lantern,
}
LABELS = {
    'yacht-bow': 'Yacht bow', 'yacht-hottub': 'Yacht hot tub', 'yacht-sundeck': 'Yacht sun deck',
    'jet-galley': 'Jet galley', 'jet-stairs': 'Jet airstair', 'jet-lounge': 'Jet lounge',
    'home-closet': 'Walk-in closet', 'home-studio': 'Home studio', 'home-kitchen': 'Kitchen', 'home-pool': 'Pool in the hills', 'home-beach': 'Private beach',
    'police-desk': 'Precinct front desk', 'police-interview': 'Interview room', 'police-briefing': 'Precinct briefing room',
    'court-hallway': 'Courthouse hallway', 'court-witness': 'Witness stand',
    'landmark-pier': 'Pier boardwalk', 'landmark-musicshow': 'TV music show stage', 'landmark-academy': 'Trainee practice room',
    'landmark-stagedoor': 'Theatre stage door', 'landmark-radio': 'Radio studio', 'landmark-park': 'City park',
    'landmark-market': 'Market hall', 'landmark-karaoke': 'Karaoke room', 'landmark-convention': 'Anime convention booth',
    'landmark-opera': 'Opera house stage', 'landmark-eiffel': 'Tower terrace', 'landmark-shrine': 'Music shrine',
    'landmark-beach': 'Lagos beach', 'landmark-kiosk': 'Beach kiosk', 'landmark-baile': 'Baile funk street',
    'landmark-timessquare': 'Neon square', 'landmark-apollo': 'Old theatre stage',
    'landmark-therapy': "Dr. Hale's room", 'landmark-wellness-courtyard': "The Linden's courtyard",
    'landmark-wellness-suite': 'A room in the residential wing', 'landmark-lantern': "The Lantern's stage",
}


def shrink(room):
    """Palette the room's PNGs (256 colours, dithered) so the half-size render stays small on the phone."""
    from PIL import Image
    out = os.path.join(V.OUT, room)
    for f in sorted(os.listdir(out)):
        p = os.path.join(out, f)
        im = Image.open(p).convert('RGBA')
        alpha = im.getchannel('A')
        if alpha.getextrema()[0] == 255:
            q = im.convert('RGB').quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG)
        else:
            q = im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
        q.save(p, optimize=True)


if __name__ == '__main__':
    which = sys.argv[1]
    samples = int(os.environ.get('SAMPLES', '64'))
    names = list(ROOMS) if which == 'all' else [n for n in ROOMS if n == which or n.startswith(which + '-')]
    for name in names:
        V.export(name, *ROOMS[name](), samples=samples)
        if '--preview' not in sys.argv:
            shrink(name)
