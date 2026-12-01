"""Velour's rooms, built and rendered in Blender (bpy 5.x, Cycles).

  python scripts/blender/velour_rooms.py floor|vip [--preview]

`floor` and `vip` write a painted-room set to assets/scene/locations/velour-floor|velour-vip/ (Wall, Floor and one
PNG per furniture layer, plus layers.json with each layer's place in the 1920 x 1080 frame).
Set PCT=40 for a quick low-resolution look; --preview renders only the composite.
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
import velour_lib as L  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.environ.get('OUT', os.path.join(ROOT, 'assets', 'scene', 'locations'))
WORK = os.environ.get('WORK', '/tmp/velour-render')
os.makedirs(WORK, exist_ok=True)

PINK = (1.0, 0.12, 0.55)
HOT = (1.0, 0.3, 0.75)
VIOLET = (0.45, 0.1, 1.0)
CYAN = (0.05, 0.65, 1.0)
GOLD = (1.0, 0.62, 0.25)


def silhouettes():
    """The arrival crowd sheet's people, one card each, by pose."""
    from PIL import Image
    sheet = json.load(open(os.path.join(ROOT, 'src', 'classic', 'arrival-crowd.json')))
    im = Image.open(os.path.join(ROOT, 'assets', 'arrivals', 'crowd.png')).convert('LA')
    out = {}
    d = os.path.join(WORK, 'people')
    os.makedirs(d, exist_ok=True)
    for i, p in enumerate(sheet['people']):
        c = im.crop((p['x'], p['y'], p['x'] + p['w'], p['y'] + p['h']))
        path = os.path.join(d, f'{i:02d}.png')
        c.convert('RGBA').save(path)
        out.setdefault(p['pose'], []).append((path, p['w'], p['h'], p['footX'] - p['x'], sheet['tall']))
    return out


def person(name, card, x, y, height=1.72, flip=False, coll=None, tint=(0.008, 0.006, 0.01), rim=0.0, z=0.0):
    path, w, h, foot, tall = card
    hm = height * h / tall
    wm = hm * w / h
    m = L.image_mat(name, path, tint=tint, emit_strength=rim, rough=0.9)
    ob = L.plane(name, (x, y, z + hm / 2), (wm, hm), m, rot=(math.radians(90), 0, math.pi if flip else 0), coll=coll)
    ob.visible_shadow = True
    return ob


def truss(name, x0, x1, y, z, coll, metal):
    """A box truss: four chords and zig-zag lacing."""
    length = x1 - x0
    cx = (x0 + x1) / 2
    for dy in (-0.15, 0.15):
        for dz in (-0.15, 0.15):
            L.cylinder(f'{name} chord', (cx, y + dy, z + dz), 0.022, length, metal, verts=12, rot=(0, math.radians(90), 0), coll=coll)
    n = int(length / 0.3)
    for i in range(n):
        xa = x0 + i * 0.3
        for dy in (-0.15, 0.15):
            L.cylinder(f'{name} lace', (xa + 0.15, y + dy, z), 0.01, 0.42, metal, verts=8, rot=(0, math.radians(45 if i % 2 else -45), 0), coll=coll)


def moving_head(name, loc, coll, body, lens_color):
    L.box(name + ' yoke', (loc[0], loc[1], loc[2] - 0.12), (0.26, 0.2, 0.08), body, bevel=0.02, coll=coll)
    L.sphere(name + ' head', (loc[0], loc[1], loc[2] - 0.32), 0.16, body, coll=coll)
    L.cylinder(name + ' lens', (loc[0], loc[1] - 0.12, loc[2] - 0.36), 0.08, 0.04, L.emission(name + ' lens', lens_color, 30), rot=(math.radians(70), 0, 0), coll=coll)


# =====================================================================================================
# Main floor
# =====================================================================================================

def build_floor():
    s = L.reset()
    L.camera(height=1.35, lens=32, horizon_px=500)
    rng = random.Random(7)
    people = silhouettes()

    room = L.collection('Room')
    dj = L.collection('DJ booth')
    dancers_l = L.collection('Dancers left')
    dancers_r = L.collection('Dancers right')
    fx = L.collection('Haze')

    metal = L.mat('Black metal', (0.02, 0.02, 0.022), rough=0.35, metal=1.0)
    chrome = L.mat('Chrome', (0.9, 0.9, 0.92), rough=0.08, metal=1.0)
    gloss_black = L.mat('Gloss black', (0.004, 0.004, 0.006), rough=0.12, coat=1.0)
    velvet = L.tufted_velvet('Plum velvet', (0.11, 0.012, 0.07), scale=0.5)
    velvet_side = L.tufted_velvet('Side velvet', (0.07, 0.008, 0.05), scale=0.5)

    # --- shell: back wall 22 m away, side walls, floor and ceiling
    BACK = 22.0
    L.wall('Back wall', (0, BACK, 4.5), (30, 9), velvet, coll=room)
    for side in (-1, 1):
        w = L.plane('Side wall', (side * 11.5, 11, 4.5), (24, 9), velvet_side, rot=(math.radians(90), 0, math.radians(90)), coll=room)
        # Mirrored pillars with LED edges along the side walls.
        for i, y in enumerate((6, 11, 16, 20.5)):
            L.box('Pillar', (side * 11.2, y, 4.5), (0.7, 0.9, 9), gloss_black, bevel=0.02, coll=room)
            L.box('Pillar LED', (side * 10.84, y - 0.42, 3.6), (0.03, 0.03, 7.2), L.emission('Pillar LED', PINK if i % 2 else VIOLET, 12), coll=room)
            L.box('Pillar LED', (side * 10.84, y + 0.42, 3.6), (0.03, 0.03, 7.2), L.emission('Pillar LED', PINK if i % 2 else VIOLET, 12), coll=room)
        # Arched alcoves glowing between the pillars.
        for y in (8.5, 13.5, 18.2):
            L.plane('Alcove glow', (side * 11.45, y, 3.0), (3.0, 3.6), L.emission('Alcove', (0.55, 0.05, 0.4), 1.4), rot=(math.radians(90), 0, math.radians(90)), coll=room)
            L.box('Alcove shelf', (side * 11.3, y, 2.0), (0.3, 2.6, 0.05), chrome, coll=room)
            for k in range(6):
                L.cylinder('Bottle', (side * 11.3, y - 1.0 + k * 0.4, 2.2), 0.05, 0.32, L.mat('Bottle glass', (0.1, 0.4, 0.2) if k % 2 else (0.5, 0.25, 0.05), rough=0.05, transmission=0.9), verts=16, coll=room)
    L.plane('Ceiling', (0, 11, 8.6), (30, 30), L.mat('Ceiling', (0.01, 0.008, 0.012), rough=0.9), coll=room)

    # Floor: polished black resin all round, the LED dance floor in the middle.
    L.plane('Resin floor', (0, 12, 0), (40, 40), L.mat('Resin', (0.006, 0.005, 0.008), rough=0.08, coat=1.0, spec=0.7), coll=room)
    led = L.led_floor('LED floor', cell=0.55, strength=1.6, center=(0, 10.0), falloff=11, palette=[(0.0, (0.015, 0.0, 0.025)), (0.42, (0.9, 0.03, 0.55)), (0.6, (0.42, 0.04, 1.0)), (0.74, (0.02, 0.55, 1.0)), (0.86, (1.0, 0.25, 0.75)), (0.95, (1.0, 0.85, 0.95))])
    lf = L.plane('LED dance floor', (0, 11.0, 0.02), (16.5, 18.0), led, coll=room)
    # The tile pattern is read from object space; centre it on the floor.
    L.box('Floor edge', (-8.28, 11.0, 0.03), (0.06, 18.0, 0.06), chrome, coll=room)
    L.box('Floor edge', (8.28, 11.0, 0.03), (0.06, 18.0, 0.06), chrome, coll=room)
    L.box('Floor edge', (0, 20.02, 0.03), (16.6, 0.06, 0.06), chrome, coll=room)

    # --- LED video wall behind the DJ and the neon sign above it
    screen_m = bpy.data.materials.new('Video wall')
    n, l = screen_m.node_tree.nodes, screen_m.node_tree.links
    n.clear()
    tc = n.new('ShaderNodeTexCoord')
    wave = n.new('ShaderNodeTexNoise'); wave.inputs['Scale'].default_value = 0.45; wave.inputs['Distortion'].default_value = 2.5; wave.inputs['Detail'].default_value = 6; wave.inputs['Roughness'].default_value = 0.6
    l.new(tc.outputs['Object'], wave.inputs['Vector'])
    cr = L.ramp(screen_m.node_tree, [(0.3, (0.02, 0.0, 0.06)), (0.45, VIOLET), (0.55, PINK), (0.62, (1, .7, .9)), (0.75, CYAN)])
    l.new(wave.outputs['Fac'], cr.inputs['Fac'])
    # Pixel grid on the panel.
    sc = n.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs['Scale'].default_value = 18
    l.new(tc.outputs['Object'], sc.inputs[0])
    fr = n.new('ShaderNodeVectorMath'); fr.operation = 'FRACTION'
    l.new(sc.outputs[0], fr.inputs[0])
    sep = n.new('ShaderNodeSeparateXYZ'); l.new(fr.outputs[0], sep.inputs[0])
    mx = n.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; l.new(sep.outputs['X'], mx.inputs[0]); l.new(sep.outputs['Z'], mx.inputs[1])
    gr = n.new('ShaderNodeMapRange'); gr.inputs['From Min'].default_value = 0.8; gr.inputs['From Max'].default_value = 0.95; gr.inputs['To Min'].default_value = 1; gr.inputs['To Max'].default_value = 0.25
    l.new(mx.outputs[0], gr.inputs['Value'])
    em = n.new('ShaderNodeEmission'); l.new(cr.outputs['Color'], em.inputs['Color'])
    ms = n.new('ShaderNodeMath'); ms.operation = 'MULTIPLY'; ms.inputs[1].default_value = 1.3; l.new(gr.outputs['Result'], ms.inputs[0])
    l.new(ms.outputs[0], em.inputs['Strength'])
    o = n.new('ShaderNodeOutputMaterial'); l.new(em.outputs[0], o.inputs['Surface'])
    L.wall('Video wall', (0, BACK - 0.15, 3.3), (9.5, 3.4), screen_m, coll=room)
    L.box('Video wall frame', (0, BACK - 0.05, 3.3), (9.8, 0.12, 3.7), metal, coll=room)

    L.neon_text('VELOUR sign', 'VELOUR', (0, BACK - 0.25, 6.15), 1.35, PINK, strength=26, spacing=1.2, tube=0.022, coll=room)
    L.box('Sign plate', (0, BACK - 0.1, 6.15), (9.0, 0.06, 1.7), L.mat('Sign plate', (0.02, 0.005, 0.02), rough=0.4), bevel=0.03, coll=room)

    # --- the VIP balconies either side of the stage, looking down on the floor
    glass = L.mat('Balcony glass', (0.6, 0.5, 0.7), rough=0.02, transmission=1.0, ior=1.5)
    rail = L.emission('Balcony rail', HOT, 14)
    for side in (-1, 1):
        cx = side * 8.2
        L.box('Balcony', (cx, BACK - 1.2, 3.25), (6.0, 2.4, 0.3), gloss_black, bevel=0.02, coll=room)
        L.box('Balcony underglow', (cx, BACK - 2.39, 3.08), (6.0, 0.02, 0.03), L.emission('Underglow', VIOLET, 18), coll=room)
        L.box('Balcony glass', (cx, BACK - 2.36, 3.95), (6.0, 0.03, 1.1), glass, coll=room)
        L.box('Balcony rail', (cx, BACK - 2.36, 4.52), (6.0, 0.06, 0.05), rail, coll=room)
        L.wall('Balcony back', (cx, BACK - 0.02, 4.6), (6.0, 2.4), L.mat('Balcony back', (0.25, 0.03, 0.15), rough=0.6, emit=(0.6, 0.05, 0.35), strength=0.5), coll=room)
        for j in range(3):
            L.point('Booth lamp', (cx - 2 + j * 2, BACK - 0.6, 4.4), GOLD, 60, radius=0.15, coll=room)
        for j, x in enumerate((cx - 2.2, cx - 1.4, cx + 0.3, cx + 1.1, cx + 2.3)):
            card = people['stand' if j % 2 else 'cheer'][(j * 5 + (side > 0) * 3) % 20]
            person(f'Balcony guest {side} {j}', card, x, BACK - 1.6 + (j % 2) * 0.5, height=1.72, flip=(j + (side > 0)) % 2 == 0, coll=room, z=3.4)
    # Tall LED columns between the balconies and the video wall.
    for side in (-1, 1):
        for x in (5.05,):
            L.box('LED column', (side * x, BACK - 0.3, 3.6), (0.18, 0.18, 7.2), L.emission('LED column', CYAN, 8), coll=room)

    # --- trusses with moving heads, a mirror ball
    truss('Front truss', -9, 9, 9.0, 7.1, room, metal)
    truss('Back truss', -9, 9, 17.0, 7.4, room, metal)
    heads = []
    for i, x in enumerate((-7.5, -4.5, -1.5, 1.5, 4.5, 7.5)):
        col = (PINK, CYAN, VIOLET, VIOLET, CYAN, PINK)[i]
        moving_head(f'Head front {i}', (x, 9.0, 6.95), room, metal, col)
        moving_head(f'Head back {i}', (x, 17.0, 7.25), room, metal, (VIOLET, PINK, CYAN, CYAN, PINK, VIOLET)[i])
        heads.append((x, col))
    ball_m = L.mat('Mirror ball', (0.95, 0.95, 0.97), rough=0.02, metal=1.0)
    ball = L.sphere('Mirror ball', (0, 13.5, 6.2), 0.55, ball_m, coll=room, ico=True, subdiv=4)
    L.cylinder('Ball wire', (0, 13.5, 7.5), 0.006, 2.1, metal, verts=6, coll=room)

    # --- DJ riser and booth (its own layer so the floor scene can draw it behind the cast)
    L.box('Riser', (0, 19.6, 0.55), (8.4, 3.4, 1.1), gloss_black, bevel=0.02, coll=dj)
    L.box('Riser LED', (0, 17.88, 0.98), (8.4, 0.03, 0.05), L.emission('Riser LED', CYAN, 25), coll=dj)
    L.box('Riser LED low', (0, 17.88, 0.08), (8.4, 0.03, 0.04), L.emission('Riser LED low', PINK, 18), coll=dj)
    L.box('Step', (0, 17.65, 0.37), (2.6, 0.45, 0.74), gloss_black, bevel=0.01, coll=dj)
    L.box('Step', (0, 17.25, 0.18), (2.6, 0.45, 0.37), gloss_black, bevel=0.01, coll=dj)
    booth_front = L.mat('Booth acrylic', (0.05, 0.0, 0.03), rough=0.2, emit=HOT, strength=0.9, coat=1.0)
    L.box('Booth', (0, 19.4, 1.65), (3.6, 1.0, 1.1), booth_front, bevel=0.04, coll=dj)
    L.box('Booth top', (0, 19.4, 2.22), (3.8, 1.1, 0.06), chrome, bevel=0.01, coll=dj)
    L.text('Booth logo', 'V', (0, 18.88, 1.68), 0.7, L.emission('Booth logo', (1, .85, .95), 8), extrude=0.01, coll=dj)
    for x in (-1.05, 1.05):
        L.box('CDJ', (x, 19.45, 2.3), (0.7, 0.6, 0.1), metal, bevel=0.01, coll=dj)
        L.cylinder('Jog wheel', (x, 19.4, 2.36), 0.17, 0.02, L.mat('Jog', (0.05, 0.05, 0.06), rough=0.3, metal=0.6), coll=dj)
        L.cylinder('Jog ring', (x, 19.4, 2.365), 0.18, 0.012, L.emission('Jog ring', CYAN, 10), coll=dj)
    L.box('Mixer', (0, 19.45, 2.3), (0.55, 0.55, 0.12), metal, bevel=0.01, coll=dj)
    for i in range(10):
        L.box('Mixer LED', (-0.2 + i * 0.045, 19.18, 2.37), (0.02, 0.02, 0.02), L.emission('Mixer LED', (0.1, 1, .4) if i < 6 else (1, .2, .1), 15), coll=dj)
    L.box('Laptop base', (0.0, 19.75, 2.27), (0.45, 0.32, 0.02), chrome, coll=dj)
    L.box('Laptop lid', (0.0, 19.9, 2.43), (0.45, 0.02, 0.3), chrome, coll=dj)
    # Speaker cabinets either side of the riser.
    cab = L.mat('Cabinet', (0.012, 0.012, 0.014), rough=0.7)
    cone = L.mat('Cone', (0.03, 0.03, 0.035), rough=0.55)
    for side in (-1, 1):
        for k in range(2):
            L.box('Riser speaker', (side * 3.6, 19.4, 1.1 + 0.55 + k * 1.1), (1.0, 0.8, 1.08), cab, bevel=0.02, coll=dj)
            L.cylinder('Riser cone', (side * 3.6, 18.99, 1.1 + 0.48 + k * 1.1), 0.36, 0.04, cone, rot=(math.radians(90), 0, 0), coll=dj)
            L.cylinder('Riser cone ring', (side * 3.6, 18.985, 1.1 + 0.48 + k * 1.1), 0.39, 0.02, chrome, rot=(math.radians(90), 0, 0), coll=dj)
    # --- a front row of dancers between the riser and the cast (two layers, left and right of centre)
    poses = people['dance'] + people['cheer']
    rng.shuffle(poses)
    k = 0
    for coll, xs in ((dancers_l, (-7.6, -6.7, -5.9, -5.0, -4.1, -3.3, -2.5)), (dancers_r, (2.6, 3.4, 4.2, 5.1, 5.9, 6.8, 7.7))):
        for x in xs:
            y = 15.6 + rng.uniform(-0.7, 0.7)
            person(f'Dancer {k}', poses[k % len(poses)], x + rng.uniform(-0.2, 0.2), y, height=rng.uniform(1.62, 1.84), flip=rng.random() < 0.5, coll=coll)
            k += 1
        for x in xs[::2]:
            y = 17.0 + rng.uniform(-0.4, 0.4)
            person(f'Dancer back {k}', poses[k % len(poses)], x + 0.45, y, height=rng.uniform(1.6, 1.8), flip=rng.random() < 0.5, coll=coll)
            k += 1

    # --- light
    for i, (x, col) in enumerate(heads):
        tx = x * 0.4 + rng.uniform(-3, 3)
        L.spot(f'Beam {i}', (x, 8.85, 6.38), (tx, 13 + rng.uniform(-1, 4), 0), col, 30000, size_deg=6, blend=0.25, coll=room)
        L.spot(f'Beam back {i}', (x, 16.85, 6.68), (x * 1.3 + rng.uniform(-2, 2), 10 + rng.uniform(-2, 2), 0), (VIOLET, PINK, CYAN, CYAN, PINK, VIOLET)[i], 30000, size_deg=5, blend=0.25, coll=room)
    # Backlight behind the dancers, from the video wall, and soft fill on the cast area.
    L.area('Screen spill', (0, 20.6, 3.3), (0, 10, 1.4), (0.8, 0.3, 1.0), 2600, size=(9, 3), coll=room)
    L.area('Cast fill', (0, 2.0, 5.5), (0, 8.4, 1.0), (1.0, 0.75, 0.9), 250, size=(8, 2), coll=room)
    L.spot('Ball hit', (0, 9.5, 7.0), (0, 13.5, 6.2), (1, 1, 1), 2500, size_deg=3, blend=0.1, coll=room)
    L.area('Side wash L', (-10, 10, 6), (-11.5, 14, 2), PINK, 2400, size=(1, 10), coll=room)
    L.area('Side wash R', (10, 10, 6), (11.5, 14, 2), VIOLET, 2400, size=(1, 10), coll=room)
    for side in (-1, 1):
        for x in (5.6, 8.0):
            L.spot('Wall wash', (side * x, BACK - 0.8, 0.1), (side * x, BACK, 6.5), PINK if x < 7 else VIOLET, 9000, size_deg=26, blend=0.8, coll=room, volume=False)
    L.haze((-11.4, 1.0, 0), (11.4, 21.8, 8.5), density=0.008, anisotropy=0.7, coll=fx, noise=0.7)

    layers = [('Dancers right', dancers_r), ('Dancers left', dancers_l), ('DJ booth', dj)]
    return s, room, fx, layers


# =====================================================================================================
# VIP booth
# =====================================================================================================

def bottle(name, x, y, z, coll, glass, foil, label, scale=1.0):
    prof = [(0.0, 0.0), (0.042, 0.0), (0.045, 0.01), (0.045, 0.2), (0.04, 0.24), (0.02, 0.29), (0.016, 0.33), (0.017, 0.355), (0.0, 0.36)]
    prof = [(r * scale, h * scale) for r, h in prof]
    L.lathe(name, prof, (x, y, z), glass, coll=coll)
    L.lathe(name + ' foil', [(0.0181 * scale, 0.29 * scale), (0.0181 * scale, 0.365 * scale), (0.0, 0.366 * scale)], (x, y, z), foil, coll=coll)
    L.lathe(name + ' label', [(0.0462 * scale, 0.07 * scale), (0.0462 * scale, 0.16 * scale)], (x, y, z), label, coll=coll)


def flute(name, x, y, z, coll, glass, wine=None):
    L.lathe(name, [(0.0, 0.0), (0.035, 0.0), (0.035, 0.004), (0.004, 0.01), (0.004, 0.1), (0.022, 0.12), (0.03, 0.2), (0.031, 0.25), (0.029, 0.25), (0.028, 0.2), (0.02, 0.125), (0.0, 0.115)], (x, y, z), glass, coll=coll)
    if wine:
        L.lathe(name + ' wine', [(0.0, 0.12), (0.019, 0.125), (0.027, 0.19), (0.0, 0.19)], (x, y, z), wine, coll=coll)


def sparkler(name, loc, coll, rng):
    """A bottle sparkler mid-burn: a hot core, a spray of sparks and the light it throws."""
    L.cylinder(name + ' stick', (loc[0], loc[1], loc[2] - 0.12), 0.004, 0.24, L.mat('Sparkler stick', (0.2, 0.2, 0.2), metal=1, rough=0.4), verts=8, coll=coll)
    hot = L.emission(name + ' core', (1, 0.85, 0.55), 220)
    spark = L.emission(name + ' spark', (1, 0.7, 0.3), 90)
    L.sphere(name + ' core', loc, 0.018, hot, coll=coll)
    for k in range(140):
        th = rng.uniform(0, 2 * math.pi)
        ph = rng.uniform(-0.2, 1.3)
        r = rng.uniform(0.04, 0.42) ** 1.15
        L.sphere(f'{name} spark', (loc[0] + r * math.cos(th) * math.cos(ph), loc[1] + r * math.sin(th) * math.cos(ph) * 0.6, loc[2] + r * math.sin(ph) * 1.1), rng.uniform(0.004, 0.009), spark, coll=coll, ico=True, subdiv=1)
    L.point(name + ' light', (loc[0], loc[1] - 0.05, loc[2]), (1, 0.7, 0.35), 45, radius=0.05, coll=coll)


def build_vip():
    s = L.reset()
    L.camera(height=1.35, lens=32, horizon_px=500)
    rng = random.Random(11)
    people = silhouettes()

    room = L.collection('Room')
    bench = L.collection('Banquette')
    table = L.collection('Bottle table')
    rope = L.collection('Velvet rope')
    fx = L.collection('Haze')

    metal = L.mat('Black metal', (0.02, 0.02, 0.022), rough=0.35, metal=1.0)
    brass = L.mat('Brass', (0.95, 0.68, 0.32), rough=0.18, metal=1.0)
    chrome = L.mat('Chrome', (0.9, 0.9, 0.92), rough=0.06, metal=1.0)
    gloss_black = L.mat('Gloss black', (0.004, 0.004, 0.006), rough=0.12, coat=1.0)
    lacquer = L.mat('Lacquer', (0.01, 0.005, 0.008), rough=0.08, coat=1.0)
    wall_velvet = L.tufted_velvet('Booth wall velvet', (0.055, 0.008, 0.04), scale=0.38)
    seat_velvet = L.channel_velvet('Banquette velvet', (0.34, 0.02, 0.13), width=0.17)
    seat_velvet_flat = L.mat('Seat velvet', (0.29, 0.016, 0.11), rough=0.7, sheen=1.0, spec=0.3)
    glass = L.mat('Glass', (0.95, 0.95, 1.0), rough=0.02, transmission=1.0, ior=1.5)
    bottle_glass = L.mat('Bottle glass', (0.03, 0.12, 0.05), rough=0.08, transmission=0.6, ior=1.5)
    gold_foil = L.mat('Foil', (1.0, 0.75, 0.3), rough=0.25, metal=1.0)
    black_foil = L.mat('Black foil', (0.02, 0.02, 0.02), rough=0.3, metal=1.0)
    label = L.mat('Label', (0.95, 0.9, 0.8), rough=0.5)
    pink_label = L.mat('Pink label', (0.9, 0.2, 0.5), rough=0.4)
    champagne = L.mat('Champagne', (1.0, 0.8, 0.4), rough=0.05, transmission=0.9, ior=1.33)

    # --- VIP level: a black marble floor with brass inlay; the booth alcove on the left, the drop to the floor on the right
    L.plane('VIP floor', (0, 5.75, 0), (30, 11.7), L.marble('Black marble'), coll=room)
    for x in (-3.0, 0.6):
        L.box('Inlay', (x, 6, 0.002), (0.03, 12, 0.004), brass, coll=room)
    BW = 10.6  # booth back wall
    L.wall('Booth wall', (-4.5, BW, 2.0), (10.2, 4.0), wall_velvet, coll=room)
    L.box('Booth wall frame top', (-4.5, BW - 0.04, 3.0), (10.2, 0.06, 0.04), brass, coll=room)
    L.box('Booth wall frame low', (-4.5, BW - 0.04, 1.25), (10.2, 0.06, 0.03), brass, coll=room)
    # Mirror panel with a pink neon V above the banquette.
    L.box('Mirror', (-2.2, BW - 0.03, 2.15), (1.9, 0.02, 1.4), chrome, coll=room)
    L.box('Mirror frame', (-2.2, BW - 0.015, 2.15), (2.0, 0.02, 1.5), brass, coll=room)
    L.neon_text('V neon', 'V', (-2.2, BW - 0.12, 2.15), 1.0, PINK, strength=24, tube=0.014, coll=room)
    for x in (-4.4, 0.0):
        L.box('Sconce plate', (x, BW - 0.03, 2.2), (0.12, 0.04, 0.3), brass, coll=room)
        L.lathe('Sconce shade', [(0.07, 0.0), (0.11, 0.18), (0.0, 0.18)], (x, BW - 0.16, 2.3), L.mat('Shade', (1.0, 0.75, 0.45), rough=0.6, emit=(1.0, 0.6, 0.3), strength=6), coll=room)
        L.point('Sconce light', (x, BW - 0.25, 2.38), GOLD, 120, radius=0.06, coll=room)
    # Ceiling cove over the booth with a crystal pendant cluster.
    L.box('Booth ceiling', (-4.5, 8.0, 3.15), (10.2, 6.0, 0.1), L.mat('Ceiling', (0.015, 0.01, 0.012), rough=0.8), coll=room)
    L.box('Cove LED', (-4.5, 5.0, 3.08), (10.2, 0.04, 0.03), L.emission('Cove', HOT, 6), coll=room)
    crystal = L.mat('Crystal', (1, 1, 1), rough=0.0, transmission=1.0, ior=1.9)
    for k in range(26):
        a = rng.uniform(0, 2 * math.pi); r = rng.uniform(0, 0.55); d = rng.uniform(0.2, 0.9)
        x, y = -2.3 + r * math.cos(a), 8.4 + r * math.sin(a) * 0.6
        L.cylinder('Pendant wire', (x, y, 3.1 - d / 2), 0.002, d, metal, verts=6, coll=room)
        L.sphere('Crystal', (x, y, 3.1 - d), 0.05, crystal, coll=room, ico=True, subdiv=1)
    L.point('Pendant glow', (-2.3, 8.4, 2.4), (1.0, 0.8, 0.6), 80, radius=0.3, coll=room)

    # A mirrored column where the booth ends and the balcony begins.
    L.box('Column', (0.7, BW - 0.1, 2.0), (0.6, 0.6, 4.0), gloss_black, bevel=0.02, coll=room)
    L.box('Column LED', (0.39, BW - 0.41, 1.6), (0.025, 0.025, 3.2), L.emission('Column LED', HOT, 14), coll=room)
    L.box('Column LED', (1.01, BW - 0.41, 1.6), (0.025, 0.025, 3.2), L.emission('Column LED', VIOLET, 14), coll=room)

    # --- the balcony edge: glass with a glowing handrail, and the club 1.6 m below
    GB = 11.3
    L.box('Balcony slab edge', (5.5, GB + 0.05, -0.15), (9.6, 0.3, 0.3), gloss_black, coll=room)
    L.box('Balcony glass', (5.5, GB, 0.55), (9.6, 0.03, 1.1), glass, coll=room)
    L.box('Handrail', (5.5, GB, 1.12), (9.6, 0.08, 0.06), brass, bevel=0.01, coll=room)
    L.box('Handrail LED', (5.5, GB - 0.045, 1.08), (9.6, 0.01, 0.02), L.emission('Rail LED', HOT, 18), coll=room)
    for x in (1.2, 3.6, 6.0, 8.4):
        L.box('Glass clamp', (x, GB, 0.55), (0.05, 0.06, 1.1), brass, coll=room)
    DOWN = -0.9
    L.plane('Lower resin', (6, 25, DOWN), (40, 28), L.mat('Resin', (0.006, 0.005, 0.008), rough=0.15, coat=1.0), coll=room)
    led = L.led_floor('LED floor', cell=0.55, strength=4.0, center=(6, 24), falloff=12)
    L.plane('Lower LED floor', (6.5, 21.5, DOWN + 0.02), (18, 17), led, coll=room)
    L.box('Drop wall', (5.5, GB + 0.3, (DOWN - 0.3) / 2), (9.6, 0.3, -DOWN + 0.3), gloss_black, coll=room)
    # Far side of the club: the stage, the video wall and the VELOUR sign.
    FAR = 33.0
    L.wall('Far wall', (6, FAR, 3.0), (40, 13), L.tufted_velvet('Far velvet', (0.09, 0.01, 0.06), scale=0.5), coll=room)
    screen = L.mat('Far screen', (0.0, 0.0, 0.0), rough=0.5)
    n, l, p = L.nodes(screen)
    tc = n.new('ShaderNodeTexCoord')
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.45; nz.inputs['Distortion'].default_value = 2.5; nz.inputs['Detail'].default_value = 6
    l.new(tc.outputs['Object'], nz.inputs['Vector'])
    cr = L.ramp(screen.node_tree, [(0.3, (0.02, 0.0, 0.06)), (0.45, VIOLET), (0.55, PINK), (0.62, (1, .7, .9)), (0.75, CYAN)])
    l.new(nz.outputs['Fac'], cr.inputs['Fac']); l.new(cr.outputs['Color'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = 1.4
    L.wall('Far video wall', (6, FAR - 0.1, 1.9), (10, 3.4), screen, coll=room)
    L.neon_text('Far VELOUR', 'VELOUR', (6, FAR - 0.2, 4.6), 1.4, PINK, strength=26, spacing=1.2, tube=0.024, coll=room)
    L.box('Far riser', (6, FAR - 1.8, DOWN + 0.5), (9, 3, 1.0), gloss_black, coll=room)
    L.box('Far riser LED', (6, FAR - 3.31, DOWN + 0.95), (9, 0.02, 0.05), L.emission('Far riser LED', CYAN, 25), coll=room)
    L.box('Far booth', (6, FAR - 2.0, DOWN + 1.55), (3.4, 0.9, 1.1), L.mat('Far booth', (0.05, 0, 0.03), emit=HOT, strength=0.9, rough=0.2), coll=room)
    person('Far DJ', people['dance'][3], 6.1, FAR - 1.6, height=1.78, coll=room, z=DOWN + 1.0)
    # The crowd on the floor below.
    poses = people['dance'] + people['cheer']
    for k in range(60):
        x = rng.uniform(0.0, 13.0); y = rng.uniform(14.5, 28.5)
        person(f'Crowd {k}', poses[k % len(poses)], x, y, height=rng.uniform(1.6, 1.85), flip=rng.random() < 0.5, coll=room, z=DOWN)
    # Trusses and beams over the floor below.
    truss('Lower truss', -2, 14, 21.0, 5.2, room, metal)
    for i, x in enumerate((0.0, 3.0, 6.0, 9.0, 12.0)):
        col = (PINK, CYAN, VIOLET, CYAN, PINK)[i]
        moving_head(f'Head {i}', (x, 21.0, 5.05), room, metal, col)
        L.spot(f'Beam {i}', (x, 20.85, 4.48), (x + rng.uniform(-5, 5), 17 + rng.uniform(-3, 4), DOWN), col, 45000, size_deg=5, blend=0.25, coll=room)
    L.spot('Ball hit', (4, 18, 5.0), (6, 22, 4.2), (1, 1, 1), 2000, size_deg=3, coll=room)
    L.sphere('Mirror ball', (6, 22, 4.2), 0.5, L.mat('Mirror ball', (0.95, 0.95, 0.97), rough=0.02, metal=1.0), coll=room, ico=True, subdiv=4)
    for side_x in (-4, 16):
        L.box('Far balcony', (side_x, FAR - 1.2, 2.4), (6.0, 2.4, 0.3), gloss_black, coll=room)
        L.box('Far balcony rail', (side_x, FAR - 2.36, 3.6), (6.0, 0.06, 0.05), L.emission('Far rail', HOT, 14), coll=room)
    for x in (1.0, 11.0):
        L.box('Far LED column', (x, FAR - 0.3, 3.0), (0.18, 0.18, 9), L.emission('Far column', CYAN, 8), coll=room)
    L.area('Club spill', (6, 16, 3.0), (2, 8, 1.0), (0.8, 0.3, 1.0), 1500, size=(6, 3), coll=room)
    L.haze((0.6, GB + 0.4, DOWN), (20, FAR - 0.1, 9), density=0.02, anisotropy=0.65, coll=fx, noise=0.6)

    # --- the banquette (its own layer): a long channel-tufted bench with rolled ends
    by = 9.95
    x0, x1 = -4.9, 0.25
    L.box('Banquette plinth', ((x0 + x1) / 2, by, 0.06), (x1 - x0, 0.62, 0.12), brass, bevel=0.01, coll=bench)
    L.box('Banquette seat', ((x0 + x1) / 2, by - 0.02, 0.32), (x1 - x0 - 0.1, 0.62, 0.4), seat_velvet_flat, bevel=0.07, coll=bench, segments=5)
    back = L.box('Banquette back', ((x0 + x1) / 2, by + 0.24, 0.95), (x1 - x0 - 0.1, 0.18, 0.95), seat_velvet, bevel=0.06, coll=bench, segments=5)
    L.box('Banquette piping', ((x0 + x1) / 2, by + 0.24, 1.43), (x1 - x0 - 0.1, 0.2, 0.03), brass, bevel=0.01, coll=bench)
    for x in (x0, x1):
        L.cylinder('Banquette roll', (x, by, 0.45), 0.2, 0.62, seat_velvet_flat, rot=(math.radians(90), 0, 0), coll=bench)
        L.box('Banquette arm', (x, by, 0.27), (0.4, 0.62, 0.36), seat_velvet_flat, bevel=0.05, coll=bench)
    for k in range(3):
        L.box('Cushion', (x0 + 0.9 + k * 1.7, by + 0.08, 0.72), (0.5, 0.14, 0.42), L.mat('Cushion', (0.85, 0.65, 0.55), rough=0.6, sheen=1.0), bevel=0.06, coll=bench, segments=5)

    # --- the bottle table (front layer): black lacquer, brass rim, an ice bucket, bottles with sparklers, glasses
    tx, ty = -2.3, 8.55
    L.lathe('Table top', [(0.0, 0.42), (0.62, 0.42), (0.64, 0.43), (0.64, 0.46), (0.62, 0.47), (0.0, 0.47)], (tx, ty, 0), lacquer, coll=table)
    L.lathe('Table rim', [(0.641, 0.425), (0.655, 0.43), (0.655, 0.465), (0.641, 0.47)], (tx, ty, 0), brass, coll=table)
    L.lathe('Table base', [(0.0, 0.0), (0.36, 0.0), (0.36, 0.03), (0.08, 0.06), (0.06, 0.42), (0.0, 0.42)], (tx, ty, 0), brass, coll=table)
    L.lathe('Ice bucket', [(0.0, 0.47), (0.1, 0.47), (0.13, 0.5), (0.15, 0.72), (0.14, 0.72), (0.12, 0.5), (0.0, 0.49)], (tx - 0.05, ty + 0.08, 0), chrome, coll=table)
    ice = L.mat('Ice', (0.9, 0.95, 1.0), rough=0.15, transmission=0.9, ior=1.31)
    for k in range(9):
        a = rng.uniform(0, 2 * math.pi)
        L.box('Ice', (tx - 0.05 + 0.08 * math.cos(a), ty + 0.08 + 0.08 * math.sin(a), 0.71), (0.04, 0.04, 0.04), ice, bevel=0.008, coll=table)
    bottle('Bottle bucket', tx - 0.1, ty + 0.1, 0.5, table, bottle_glass, gold_foil, label, scale=1.25)
    bottle('Bottle bucket 2', tx + 0.02, ty + 0.05, 0.52, table, bottle_glass, gold_foil, label, scale=1.15)
    # Two bottles stood up with sparklers in their necks: the parade.
    rose_glass = L.mat('Rose bottle', (0.95, 0.4, 0.5), rough=0.05, transmission=0.8)
    bottle('Magnum', tx - 0.42, ty - 0.05, 0.47, table, L.mat('Black bottle', (0.01, 0.01, 0.012), rough=0.1, coat=1), gold_foil, pink_label, scale=1.55)
    sparkler('Sparkler L', (tx - 0.42, ty - 0.05, 0.47 + 0.36 * 1.55 + 0.2), table, rng)
    bottle('Rose', tx + 0.42, ty - 0.02, 0.47, table, rose_glass, black_foil, label, scale=1.2)
    sparkler('Sparkler R', (tx + 0.42, ty - 0.02, 0.47 + 0.36 * 1.2 + 0.2), table, rng)
    for k, (dx, dy) in enumerate(((-0.2, -0.32), (0.18, -0.34), (0.32, 0.25), (-0.36, 0.28))):
        flute(f'Flute {k}', tx + dx, ty + dy, 0.47, table, glass, champagne if k != 2 else None)

    # --- velvet rope along the balcony (behind the cast)
    posts = [1.6, 3.15, 4.7]
    ry = 9.6
    for x in posts:
        L.lathe('Stanchion', [(0.0, 0.0), (0.17, 0.0), (0.17, 0.03), (0.05, 0.06), (0.025, 0.08), (0.025, 0.88), (0.04, 0.9), (0.055, 0.95), (0.04, 1.0), (0.0, 1.01)], (x, ry, 0), brass, coll=rope)
    rv = L.mat('Rope velvet', (0.5, 0.02, 0.08), rough=0.6, sheen=1.0)
    for a, b in zip(posts, posts[1:]):
        L.rope('Rope', (a + 0.05, ry, 0.9), (b - 0.05, ry, 0.9), 0.22, 0.028, rv, coll=rope)

    # --- light
    L.area('Booth key', (-1.0, 4.0, 2.9), (-2.0, 10.0, 0.6), (1.0, 0.72, 0.55), 260, size=(4, 1), coll=room)
    L.area('Table key', (-2.0, 6.0, 2.6), (-2.3, 8.55, 0.5), (1.0, 0.8, 0.7), 90, size=(1, 1), coll=room)
    L.area('Rail glow', (5.0, 10.8, 0.4), (5, 6, 0.0), HOT, 60, size=(8, 0.2), coll=room)
    L.spot('Pink rim', (4.0, 12.0, 3.0), (-2.3, 8.55, 0.5), PINK, 900, size_deg=30, blend=0.9, coll=room, volume=False)

    layers = [('Bottle table', table), ('Velvet rope', rope), ('Banquette', bench)]
    return s, room, fx, layers


# =====================================================================================================
# Output
# =====================================================================================================

def export(name, s, room, fx, layers, samples=256):
    out = os.path.join(OUT, name)
    os.makedirs(out, exist_ok=True)
    preview = '--preview' in sys.argv
    s.cycles.samples = samples
    # Composite (everything) for the preview, then the bare room for Wall + Floor.
    if preview:
        for _, c in layers:
            L.set_visible(c, True)
        full = L.bloom(L.render(os.path.join(WORK, f'{name}-composite.png')))
        L.save(full, os.path.join(WORK, f'{name}-composite.png'))
        return
    for _, c in layers:
        L.set_visible(c, False)
    room_png = os.path.join(WORK, f'{name}-room.png')
    if os.environ.get('LAYERS_ONLY') and os.path.exists(room_png):
        from PIL import Image
        bg = L.bloom(np.asarray(Image.open(room_png).convert('RGBA')).astype(np.float32) / 255)
    else:
        bg = L.bloom(L.render(room_png))
    bg[..., 3] = 1
    sy = bg.shape[0] / L.H
    cut = int(round(L.WALL_H * sy))
    meta = []
    files = []
    # Furniture: each layer alone, the room kept for light and reflections but cut out (holdout).
    s.render.film_transparent = True
    fx.hide_render = True
    s.cycles.samples = max(64, samples // 2)
    room_objs = [o for o in room.all_objects]
    for o in room_objs:
        o.is_holdout = True
    for label, c in layers:
        for _, other in layers:
            L.set_visible(other, other is c)
        arr = L.render(os.path.join(WORK, f'{name}-{label}.png'))
        part, box = L.crop_layer(arr)
        meta.append({'name': label, **box})
        files.append(part)
    # Number the layers front to back like the painted rooms: furniture first, then Floor, then Wall.
    entries = []
    for i, (part, m) in enumerate(zip(files, meta)):
        L.save(part, os.path.join(out, f'layer-{i}.png'))
        entries.append({**m, 'file': f'layer-{i}.png'})
    i = len(files)
    L.save(bg[cut:], os.path.join(out, f'layer-{i}.png'))
    entries.append({'name': 'Floor', 'x': 0, 'y': L.WALL_H, 'width': L.W, 'height': L.H - L.WALL_H, 'file': f'layer-{i}.png'})
    L.save(bg[:cut], os.path.join(out, f'layer-{i + 1}.png'))
    entries.append({'name': 'Wall', 'x': 0, 'y': 0, 'width': L.W, 'height': L.WALL_H, 'file': f'layer-{i + 1}.png'})
    json.dump(entries, open(os.path.join(WORK, f'{name}-layers.json'), 'w'), indent=1)
    print('LAYERS', json.dumps(entries))


if __name__ == '__main__':
    which = sys.argv[1]
    if which == 'floor':
        export('velour-floor', *build_floor(), samples=int(os.environ.get('SAMPLES', '256')))
    elif which == 'vip':
        export('velour-vip', *build_vip(), samples=int(os.environ.get('SAMPLES', '256')))
