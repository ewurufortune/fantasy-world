"""Vice City title and loading art, rendered in Blender.

    python scripts/blender/vice_title.py title     -> artwork/vice-title/title.png    (portrait key art for GameLanding)
    python scripts/blender/vice_title.py loading   -> artwork/vice-title/loading.png  (sunset palms behind the loading screen)
    python scripts/blender/vice_title.py icon      -> artwork/vice-title/icon.png     (square app icon emblem)

Run with the `bpy` wheel (pip install bpy) or `blender -b -P`. PCT=25 renders a quick preview, SAMPLES sets quality.

Title: Ocean Drive at golden hour. Pastel deco hotels recede on the left, palms line the promenade, the sun sits on
the sea to the right. The middle of the frame is open pavement for the two live characters; the sky at the top
leaves room for the logo and the street at the bottom goes quiet for the menu.
"""
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import velour_lib as L  # noqa: E402
import waterfront_lib as V  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'artwork', 'vice-title')
hexc = V.hexc


def setup(size):
    s = L.reset()
    s.render.resolution_x, s.render.resolution_y = size
    s.cycles.samples = int(os.environ.get('SAMPLES', '96'))
    return s


def portrait_camera(loc, yaw=0.0, pitch=0.0, lens=20.0, size=(1080, 1920), shift_y=0.0):
    s = bpy.context.scene
    cam = bpy.data.cameras.new('Camera')
    cam.lens = lens
    cam.sensor_fit = 'VERTICAL'
    cam.sensor_height = 36
    cam.shift_y = shift_y
    cam.clip_end = 1500
    ob = bpy.data.objects.new('Camera', cam)
    s.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (math.radians(90 + pitch), 0, math.radians(yaw))
    s.camera = ob
    return ob


def rotated(fn, pivot, angle, *a, **k):
    """Build something with one of the lib helpers, then turn every new object `angle` degrees round `pivot`."""
    before = set(bpy.data.objects)
    out = fn(*a, **k)
    piv = bpy.data.objects.new('pivot', None)
    bpy.context.scene.collection.objects.link(piv)
    for ob in set(bpy.data.objects) - before:
        if ob is piv or ob.parent:
            continue
        ob.parent = piv
        ob.location -= Vector(pivot)
    piv.location = pivot
    piv.rotation_euler[2] = math.radians(angle)
    return out


def sunset_world(stops, strength=1.0):
    nt = bpy.context.scene.world.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    absz = nt.nodes.new('ShaderNodeMath')
    absz.operation = 'ABSOLUTE'
    nt.links.new(sep.outputs['Z'], absz.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.elements[0].position, cr.elements[0].color = stops[0][0], (*hexc(stops[0][1]), 1)
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], (*hexc(stops[-1][1]), 1)
    for pos, col in stops[1:-1]:
        cr.elements.new(pos).color = (*hexc(col), 1)
    nt.links.new(absz.outputs[0], ramp.inputs[0])
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs[1].default_value = strength
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], out.inputs[0])


def chord(r, dz):
    return 2 * math.sqrt(max(0.0, r * r - dz * dz)) + 0.3


def flat(name, color, rough=0.75):
    return L.mat(name, hexc(color), rough=rough)


def convertible(name, x, y, body, coll, yaw=0.0):
    """A low 80s two-seater, built from rounded boxes. Long nose, wedge shape, white interior, chrome bumpers."""
    before = set(bpy.data.objects)
    chrome = L.mat(name + ' chrome', (0.8, 0.8, 0.82), rough=0.12, metal=1.0)
    tyre = L.mat(name + ' tyre', (0.015, 0.015, 0.017), rough=0.7)
    seat = flat(name + ' seats', '#F4EDE2', 0.6)
    glass = L.mat(name + ' glass', (0.3, 0.35, 0.4), rough=0.03, metal=0.3)
    L.box(name + ' body', (0, 0, 0.55), (4.4, 1.85, 0.5), body, bevel=0.18, coll=coll, segments=5)
    L.box(name + ' nose', (1.55, 0, 0.72), (1.4, 1.8, 0.16), body, bevel=0.08, coll=coll, segments=4)
    L.box(name + ' tail', (-1.6, 0, 0.78), (1.1, 1.82, 0.2), body, bevel=0.08, coll=coll, segments=4)
    L.box(name + ' interior', (-0.35, 0, 0.82), (1.5, 1.5, 0.12), seat, bevel=0.05, coll=coll)
    for dy in (-0.4, 0.4):
        b = L.box(name + ' seatback', (-0.75, dy, 1.05), (0.18, 0.55, 0.5), seat, bevel=0.07, coll=coll, segments=4)
        b.rotation_euler[1] = math.radians(-12)
    w = L.box(name + ' windscreen', (0.55, 0, 1.08), (0.06, 1.6, 0.45), glass, bevel=0.03, coll=coll)
    w.rotation_euler[1] = math.radians(-35)
    for dx in (-2.22, 2.22):
        L.box(name + ' bumper', (dx, 0, 0.45), (0.1, 1.9, 0.12), chrome, bevel=0.04, coll=coll)
    for dx in (-1.35, 1.35):
        for dy in (-0.88, 0.88):
            L.cylinder(name + ' tyre', (dx, dy, 0.34), 0.34, 0.26, tyre, rot=(math.radians(90), 0, 0), coll=coll)
            L.cylinder(name + ' rim', (dx, dy * 1.07, 0.34), 0.2, 0.06, chrome, rot=(math.radians(90), 0, 0), coll=coll)
    L.box(name + ' tail lights', (-2.2, 0, 0.66), (0.04, 1.5, 0.1), L.emission(name + ' tl', (1, 0.08, 0.06), 2), coll=coll)
    piv = bpy.data.objects.new(name + ' pivot', None)
    bpy.context.scene.collection.objects.link(piv)
    for ob in set(bpy.data.objects) - before:
        if ob is not piv and not ob.parent:
            ob.parent = piv
    piv.location = (x, y, 0)
    piv.rotation_euler[2] = math.radians(yaw)


def build_title():
    s = setup((1080, 1920))
    rng = random.Random(1986)
    # The sun low on the sea to the right of the street; warm three-quarter light on the hotels.
    sunset_world([(0.0, '#FFE6A0'), (0.05, '#FFB862'), (0.13, '#FF8590'), (0.25, '#EC6BAE'), (0.42, '#A45FC6'), (0.65, '#5B4BB7')], 1.6)
    li = bpy.data.lights.new('Sun', 'SUN')
    li.color, li.energy, li.angle = (1.0, 0.7, 0.45), 6.0, math.radians(2.0)
    sun = bpy.data.objects.new('Sun', li)
    s.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(72), 0, math.radians(-160))
    L.sphere('Sun disc', (150, 640, 14), 20, L.emission('Sun disc', (1.0, 0.85, 0.55), 9))
    coll = L.collection('Title')

    # Ground: hotel sidewalk, the road, the palm promenade, then sand and the sea.
    concrete = V.textured('Sidewalk', hexc('#E9D9CF'), var=0.25, scale=3, rough=0.8)
    asphalt = V.textured('Asphalt', hexc('#6E6070'), var=0.3, scale=4, rough=0.28)
    sand = V.textured('Sand', hexc('#F2D3B0'), var=0.35, scale=2.5, rough=0.95)
    grass = V.textured('Grass', hexc('#7FB98C'), var=0.4, scale=5, rough=0.9)
    L.plane('Hotel sidewalk', (-14, 300, 0.12), (8, 700), concrete, coll=coll)
    L.plane('Road', (-6.0, 300, 0.0), (8, 700), asphalt, coll=coll)
    L.plane('Promenade', (0.6, 300, 0.14), (5.2, 700), concrete, coll=coll)
    L.plane('Grass verge', (4.4, 300, 0.1), (2.4, 700), grass, coll=coll)
    L.plane('Beach', (30, 300, 0.05), (48, 700), sand, coll=coll)
    L.plane('Sea', (300, 300, -0.2), (520, 1400), V.golden_water(depth=0.55, chop=0.2), coll=coll)
    L.plane('Far sea', (0, 900, -0.2), (1400, 400), V.golden_water(depth=0.55, chop=0.2), coll=coll)
    kerb = flat('Kerb', '#FFFFFF', 0.6)
    for x in (-10.0, -2.0):
        L.box('Kerb', (x, 300, 0.07), (0.25, 700, 0.14), kerb, coll=coll)
    line = L.emission('Lane paint', hexc('#FFF1A8'), 0.6)
    for y in range(4, 400, 7):
        L.box('Lane dash', (-6.0, y, 0.01), (0.14, 3.0, 0.01), line, coll=coll)

    # Pastel deco hotels along the left, facing the sea (+X).
    names = ['flamingo', 'mint', 'peach', 'butter', 'sky', 'lilac', 'flamingo', 'mint', 'peach', 'sky', 'butter', 'lilac']
    y = 6.0
    trim = flat('Deco trim', '#FFFFFF', 0.5)
    for k, n in enumerate(names):
        width = rng.uniform(16, 24)
        floors = rng.choice((3, 4, 4, 5, 6))
        body = tuple(c * 0.92 for c in V.PASTELS[n])
        fin = rng.choice((None, -width * 0.3, width * 0.25))
        rotated(V.deco_hotel, (-18.0, y + width / 2, 0), 90, f'Hotel {k}', -18.0, y + width / 2, width, floors, coll, body, trim, rng,
                fin=fin, lit=0.0, seed=k * 3.1, round_corner=(k % 2 == 0))
        # Awnings over the café tables on the ground floor.
        awn = flat(f'Awning {k}', rng.choice(['#FF7A8A', '#25C7C2', '#FFB35C', '#C04FA5']), 0.7)
        a = L.box(f'Awning {k}', (-17.0, y + width / 2, 3.3), (2.4, width * 0.8, 0.08), awn, coll=coll)
        a.rotation_euler[1] = math.radians(-14)
        y += width + rng.uniform(1.0, 4.0)

    # Two soft neon signs, unlit by day but catching colour: a vertical blade and a rooftop name.
    V.neon('Blade', 'VICE', (-9.5 - 0.0, 30.0, 9.5), 1.6, V.PINK, strength=6, tube=0.05, vertical=True, coll=coll)
    blade = bpy.data.objects.get('Blade')
    for ob in [o for o in bpy.data.objects if o.name.startswith('Blade')]:
        ob.rotation_euler = (math.radians(90), 0, math.radians(90))
        ob.location.x = -9.2

    # Palms: a row on the promenade and verge, two big ones close to the lens framing the shot.
    trunk = V.textured('Palm trunk', hexc('#9C7B63'), var=0.4, scale=8, rough=0.9, bump=0.3)
    frond = L.mat('Palm frond', hexc('#3E8E5A'), rough=0.7, sheen=0.3)
    frond.use_backface_culling = False
    for k, yy in enumerate(range(16, 260, 13)):
        V.palm(f'Promenade palm {k}', (3.6, yy + rng.uniform(-1, 1), 0.1), rng.uniform(9, 12), rng, coll, trunk, frond,
               lean=(rng.uniform(0.0, 0.12), rng.uniform(-0.05, 0.05)), size=1.15)
    for k, yy in enumerate(range(22, 200, 17)):
        V.palm(f'Hotel palm {k}', (-11.0, yy, 0.1), rng.uniform(8, 10), rng, coll, trunk, frond, lean=(-0.06, 0.0), size=1.0)
    V.palm('Hero palm right', (5.0, 9.0, 0.1), 13.5, random.Random(4), coll, trunk, frond, lean=(0.14, 0.02), size=1.5)
    V.palm('Hero palm left', (-11.5, 9.0, 0.1), 12.0, random.Random(9), coll, trunk, frond, lean=(-0.16, 0.03), size=1.45)

    # Deco street lamps along both kerbs, a bench or two on the promenade.
    lamp_metal = flat('Lamp metal', '#2E2B45', 0.4)
    globe = L.emission('Lamp globe', hexc('#FFE6B0'), 1.5)
    for yy in range(12, 220, 18):
        for x in (-1.6, -10.4):
            L.cylinder('Lamp post', (x, yy, 2.2), 0.07, 4.4, lamp_metal, verts=10, coll=coll)
            L.sphere('Lamp globe', (x, yy, 4.55), 0.28, globe, coll=coll)
    bench = flat('Bench', '#25C7C2', 0.5)
    for yy in (20, 44, 70):
        L.box('Bench', (0.2, yy, 0.6), (0.6, 2.2, 0.1), bench, bevel=0.03, coll=coll)
        L.box('Bench back', (0.5, yy, 0.95), (0.08, 2.2, 0.5), bench, bevel=0.03, coll=coll)

    # Street clutter: cars, lifeguard hut, beach umbrellas, boats on the water.
    convertible('Car red', -7.6, 15, flat('Car red paint', '#E8364F', 0.25), coll, yaw=90)
    convertible('Car white', -4.2, 48, flat('Car white paint', '#F7F3EE', 0.25), coll, yaw=-90)
    convertible('Car teal', -7.8, 72, flat('Car teal paint', '#25C7C2', 0.25), coll, yaw=90)
    hut_body = flat('Hut', '#FFB8C9', 0.7)
    L.box('Lifeguard hut', (22, 40, 3.2), (3, 3, 2.2), hut_body, bevel=0.1, coll=coll)
    L.box('Hut roof', (22, 40, 4.5), (3.6, 3.6, 0.3), flat('Hut roof', '#25C7C2', 0.6), bevel=0.1, coll=coll)
    for dx in (-1.2, 1.2):
        for dy in (-1.2, 1.2):
            L.cylinder('Hut leg', (22 + dx, 40 + dy, 1.05), 0.1, 2.1, trim, verts=8, coll=coll)
    for k in range(9):
        ux, uy = rng.uniform(10, 40), rng.uniform(18, 140)
        L.cylinder('Umbrella pole', (ux, uy, 1.2), 0.04, 2.4, trim, verts=6, coll=coll)
        L.cylinder('Umbrella', (ux, uy, 2.35), 1.3, 0.25, flat(f'Umbrella {k}', rng.choice(['#FF7A8A', '#FFF1A8', '#25C7C2', '#FFFFFF', '#C04FA5'])),
                   verts=10, coll=coll, smooth=False)
    hull = flat('Hull white', '#FFFFFF', 0.25)
    glass = L.mat('Boat glass', (0.05, 0.07, 0.1), rough=0.05)
    for bx, by, ln in ((90, 160, 16), (150, 260, 22), (60, 330, 14)):
        V.motorboat('Bay boat', bx, by, ln, rng, coll, hull, glass, bow_right=False, z=-0.3)
    # Long sunset clouds, lit coral underneath.
    cloud = L.mat('Cloud', hexc('#FFB3A8'), rough=1.0, sheen=0.5)
    cloud_rng = random.Random(77)
    for k in range(14):
        cx, cz = cloud_rng.uniform(-260, 260), cloud_rng.uniform(70, 330)
        for j in range(cloud_rng.randint(3, 6)):
            ob = L.sphere('Cloud', (cx + cloud_rng.uniform(-40, 40), 700 + cloud_rng.uniform(-30, 30), cz + cloud_rng.uniform(-5, 5)),
                          1.0, cloud, coll=coll)
            ob.scale = (cloud_rng.uniform(25, 60), 6, cloud_rng.uniform(2.5, 6))
    # Far skyline of the city across the bay, hazy.
    V.skyline(-260, 60, 620, rng, coll, hmin=12, hmax=40, wmin=10, wmax=26, density=0.0, depth=14, towers=0.5, seed=4, cool=0)
    h = L.haze((-400, 60, -3), (600, 900, 90), density=0.0022, anisotropy=0.5, color=hexc('#FFD9C9'))
    h.visible_shadow = False
    # Fill: lavender sky bounce so shadows go lilac, not grey.
    L.area('Sky fill', (0, 30, 40), (0, 30, 0), V.LAVENDER, 2500, size=(80, 80), coll=coll)
    # Camera: chest height on the road's centre line, turned a little toward the sea, looking slightly up.
    portrait_camera((-5.0, -3.0, 1.7), yaw=-3, pitch=11, lens=19)
    return s


def build_loading():
    """Pink-to-blue sunset sky, the sun on the sea, palm silhouettes. Duotone figures are composited later."""
    s = setup((1080, 1920))
    rng = random.Random(84)
    w = s.world
    nt = w.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    absz = nt.nodes.new('ShaderNodeMath')
    absz.operation = 'ABSOLUTE'
    nt.links.new(sep.outputs['Z'], absz.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    stops = [(0.0, '#FFE29A'), (0.04, '#FFB35C'), (0.11, '#FF7A8A'), (0.22, '#E85FA8'), (0.34, '#9C5BC9'), (0.5, '#3E6FD8')]
    cr.elements[0].position, cr.elements[0].color = stops[0][0], (*hexc(stops[0][1]), 1)
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], (*hexc(stops[-1][1]), 1)
    for pos, col in stops[1:-1]:
        cr.elements.new(pos).color = (*hexc(col), 1)
    nt.links.new(absz.outputs[0], ramp.inputs[0])
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs[1].default_value = 1.0
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], out.inputs[0])
    s.view_settings.view_transform = 'Standard'
    coll = L.collection('Loading')
    # Sun with retro bands cut through its lower half.
    sun = L.emission('Sun', hexc('#FFD36E'), 1.0)
    L.cylinder('Sun', (0, 400, 26), 40, 0.5, sun, rot=(math.radians(90), 0, 0), verts=96, coll=coll)
    sky_band = L.emission('Band', hexc('#FF8A7A'), 1.0)
    for k in range(6):
        z = 22 - k * 5.2
        L.box('Sun band', (0, 399, z), (chord(40, z - 26), 0.6, 0.9 + k * 0.6), sky_band, coll=coll)
    L.plane('Sea', (0, 300, 0.0), (1600, 800), V.water('Sea', color=hexc('#2A2F7A'), rough=0.02, chop=0.35, scale=0.4), coll=coll)
    ink = L.mat('Silhouette', hexc('#1B1A3A'), rough=1.0)
    ink.use_backface_culling = False
    # Silhouetted palms framing both sides, a low headland and a far deco skyline on the horizon.
    for name, x, y, hgt, lean, size in (('Palm L1', -9, 18, 15, (0.12, 0), 1.6), ('Palm L2', -14, 30, 18, (0.18, 0.02), 1.7),
                                        ('Palm R1', 9, 16, 13, (-0.18, 0), 1.5), ('Palm R2', 15, 34, 19, (-0.12, 0.02), 1.7),
                                        ('Palm far', 34, 90, 16, (-0.08, 0), 1.3), ('Palm far2', -40, 110, 14, (0.06, 0), 1.2)):
        V.palm(name, (x, y, 0), hgt, random.Random(hash(name) % 1000), coll, ink, ink, lean=lean, size=size)
    L.box('Shore', (0, 6, 0.0), (80, 22, 1.6), ink, coll=coll)
    L.box('Dune', (0, 2, 0.6), (80, 6, 2.2), ink, bevel=1.0, coll=coll)
    L.box('Headland', (-160, 380, 2), (220, 20, 6), ink, coll=coll)
    for b in V.skyline(-120, -30, 395, rng, coll, hmin=6, hmax=22, wmin=4, wmax=9, density=0, depth=4, towers=0.4, seed=8, cool=0):
        b.data.materials.clear()
        b.data.materials.append(ink)
    portrait_camera((0, -6, 3.0), pitch=6, lens=22)
    return s


def build_icon():
    """Square emblem: retro banded sun dropping into a pink sea, one palm in silhouette, pink-to-violet sky."""
    s = setup((1024, 1024))
    w = s.world
    nt = w.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    absz = nt.nodes.new('ShaderNodeMath')
    absz.operation = 'ABSOLUTE'
    nt.links.new(sep.outputs['Z'], absz.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    stops = [(0.0, '#FF9A6B'), (0.08, '#FF5E8E'), (0.2, '#C04FA5'), (0.4, '#4A2C9C')]
    cr.elements[0].position, cr.elements[0].color = stops[0][0], (*hexc(stops[0][1]), 1)
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], (*hexc(stops[-1][1]), 1)
    for pos, col in stops[1:-1]:
        cr.elements.new(pos).color = (*hexc(col), 1)
    nt.links.new(absz.outputs[0], ramp.inputs[0])
    bg = nt.nodes.new('ShaderNodeBackground')
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], out.inputs[0])
    s.view_settings.view_transform = 'Standard'
    coll = L.collection('Icon')
    sun = L.emission('Sun', hexc('#FFD36E'), 1.0)
    L.cylinder('Sun', (0, 100, 10.5), 16, 0.3, sun, rot=(math.radians(90), 0, 0), verts=128, coll=coll)
    band = L.emission('Band', hexc('#FF6F8E'), 1.0)
    for k in range(5):
        L.box('Sun band', (0, 99.5, 8.6 - k * 2.6), (chord(16, 8.6 - k * 2.6 - 10.5), 0.3, 0.6 + k * 0.4), band, coll=coll)
    L.plane('Sea', (0, 60, 0.0), (400, 200), V.water('Sea', color=hexc('#3A1F6E'), rough=0.015, chop=0.25, scale=0.8), coll=coll)
    ink = L.mat('Ink', hexc('#1B1A3A'), rough=1.0)
    ink.use_backface_culling = False
    V.palm('Palm', (-6.5, 30, 0), 18, random.Random(12), coll, ink, ink, lean=(0.28, 0), fronds=11, size=1.9)
    isl = L.sphere('Islet', (-7, 30, -0.6), 1.0, ink, coll=coll)
    isl.scale = (6, 3, 1.4)
    cam = portrait_camera((0, 0, 7.5), pitch=2.5, lens=34, size=(1024, 1024))
    return s


def main(which):
    os.makedirs(OUT, exist_ok=True)
    {'title': build_title, 'loading': build_loading, 'icon': build_icon}[which]()
    path = os.path.join(OUT, f'{which}.png')
    img = L.render(path)
    img = L.bloom(img, threshold=0.8, radius=22, strength=0.35)
    img[..., 3] = 1
    if which != 'icon':
        from PIL import Image, ImageEnhance
        import numpy as np
        im = Image.fromarray((np.clip(img[..., :3], 0, 1) * 255).astype('uint8'))
        im = ImageEnhance.Color(im).enhance(1.3)
        img[..., :3] = np.asarray(im).astype('float32') / 255
    L.save(img, path)
    print('wrote', path)


if __name__ == '__main__':
    main(sys.argv[-1])
