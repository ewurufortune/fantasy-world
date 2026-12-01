"""Lagos's own rooms for Streamer Life: one for each of the city's places (strategy/stream-cities/sl_lagos.js), built and
rendered in Blender in the Classic rooms' layer format (Wall, Floor and transparent prop layers the characters stand
in front of), with Lagos's own people (cut-outs baked from the character rig by scripts/build-stream-people.mjs) in
the background.

    /path/to/python-with-bpy scripts/blender-lagos/rooms.py -- [loft balogun freedom ...] [--quick] [--check]

Each room writes its layers to assets/scene/locations/sl-lagos-<room>/ and its layer list to outputs/lagos/;
`python scripts/blender-lagos/emit.py` then writes src/classic/cities/sl_lagos-rooms.ts.

Look: real places in daylight, warm and a little hazy, the way Lagos looks from the street. The club and the concert
hall are the only night rooms, lit by their own rigs. Every sign names the real place.
"""
import math, os, random, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'blender-going-live'))
import scenes as GL                      # the Going Live kit: people cut-outs, panels, banners, LED strips
from scenes import cutout, people_post, seam_for, tex, font, panel, banner, lit, led_strip, mural
from streetkit import *                  # noqa: F401,F403
import streetkit, roomkit
import bpy

ARGS = GL.ARGS
OUT = os.path.join(roomkit.ROOT, 'outputs', 'lagos')
os.makedirs(OUT, exist_ok=True)
GL.OUT = OUT
GL.NPC_POSES = os.path.join(roomkit.ROOT, 'assets', 'city', 'sl_lagos', 'people')
GREEN, OCHRE, INDIGO, TERRA = '#0f8a4a', '#d9a441', '#2f3f7a', '#c4643f'
BRIGHT = ['#e2558f', '#f2b705', '#2f8ce0', '#3fa36b', '#e04e2f', '#8a5cd6', '#ff9a3c', '#1aa6b7']


def make_room(rid, seam):
    r = Room(rid, seam)
    r.preview = OUT
    return r


# ---------------------------------------------------------------- light
LAGOS_DAY = [(0.0, '#f4e7cf'), (0.18, '#e2e6e0'), (0.5, '#a9cfe6'), (1.0, '#6ea9d8')]
LAGOS_GOLD = [(0.0, '#ffd59a'), (0.2, '#f6b98a'), (0.55, '#b9a2c8'), (1.0, '#5e78b8')]


def day(samples=48, gold=False):
    """Lagos sun: high and white-warm, a pale Harmattan haze at the horizon (or the late gold over the Atlantic)."""
    streetkit.light_scene('golden' if gold else 'day', samples=samples)
    bpy.data.objects.remove(bpy.data.objects['Sky'])
    sky_gradient(LAGOS_GOLD if gold else LAGOS_DAY, strength=1.5, span=1.6)


def night(samples=48, world='#1a1430'):
    streetkit.light_scene('night', samples=samples)
    roomkit.world_color(hexrgb(world), 0.3)


# ---------------------------------------------------------------- dressing
def ankara(name, seed, palette, w=512, h=512):
    """A wax-print fabric: big circles, diamonds and dots in two or three bold colours."""
    rnd = random.Random(seed)

    def draw(im, d):
        d.rectangle((0, 0, w, h), fill=palette[0])
        s = rnd.choice([64, 80, 96])
        for y in range(0, h + s, s):
            for x in range(0, w + s, s):
                ox = (s // 2) if (y // s) % 2 else 0
                cx, cy = x + ox, y
                kind = rnd.choice(['ring', 'diamond', 'leaf'])
                c1, c2 = palette[1], palette[2 % len(palette)]
                if kind == 'ring':
                    d.ellipse((cx - s * .4, cy - s * .4, cx + s * .4, cy + s * .4), fill=c1)
                    d.ellipse((cx - s * .22, cy - s * .22, cx + s * .22, cy + s * .22), fill=palette[0])
                    d.ellipse((cx - s * .1, cy - s * .1, cx + s * .1, cy + s * .1), fill=c2)
                elif kind == 'diamond':
                    d.polygon([(cx, cy - s * .42), (cx + s * .42, cy), (cx, cy + s * .42), (cx - s * .42, cy)], fill=c1)
                    d.polygon([(cx, cy - s * .2), (cx + s * .2, cy), (cx, cy + s * .2), (cx - s * .2, cy)], fill=c2)
                else:
                    d.ellipse((cx - s * .42, cy - s * .16, cx + s * .42, cy + s * .16), fill=c1)
                    d.ellipse((cx - s * .16, cy - s * .42, cx + s * .16, cy + s * .42), fill=c2)
    return tex(name, w, h, draw)


def fabric(name, seed, palette, scale=2.5):
    """Wax print wrapped round any shape (boxes have no UVs, so it's box-projected from the object's own space)."""
    m, nt, b = roomkit._mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale, scale, scale)
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(ankara(name, seed, palette))
    t.projection = 'BOX'
    t.projection_blend = 0.15
    t.extension = 'REPEAT'
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.8
    return m


def tree(name, x, y, h=5.0, r=1.6, seed=1, leaf='#3f7f3a'):
    rnd = random.Random(seed)
    lm = mat_textured('tree-leaf-' + leaf, leaf, '#2a5a2a', 6, 0.8, bump=0.3)
    objs = [cyl(f'{name} trunk', 0.18 * h / 5, h * 0.55, (x, y, 0), mat_textured('tree-bark', '#6b5442', '#4a3a2e', 20, 0.9, bump=0.4), r2=0.12 * h / 5, verts=12)]
    for k in range(9):
        objs.append(sphere(f'{name} crown {k}', r * rnd.uniform(0.45, 0.7), (x + rnd.uniform(-r, r) * 0.7, y + rnd.uniform(-r, r) * 0.4, h * 0.62 + rnd.uniform(0, r)), lm, scale=(1, 1, 0.8), segs=16))
    return objs


def skyline(name, y, x0, x1, seed=1, hmin=8, hmax=40, glass=0.5, base=0.0, haze='#c9d8e2'):
    """Distant towers, pale in the haze: glass ones blue-grey, concrete ones cream."""
    rnd = random.Random(seed)
    x = x0
    k = 0
    while x < x1:
        w = rnd.uniform(4, 10)
        h = rnd.uniform(hmin, hmax)
        c = rnd.choice(['#a9c2d4', '#b9cfdc', '#9db8cc']) if rnd.random() < glass else rnd.choice(['#e4dccd', '#ddd3c2', '#d2cbbd', haze])
        box(f'{name} {k}', (w, 4, h), (x + w / 2, y, base), mat_plain(f'{name}-{c}', c, rough=0.6))
        x += w + rnd.uniform(0.5, 3)
        k += 1


def danfo(name, x, y, facing=1, z=0.0):
    """A yellow danfo minibus side-on, black stripes along it and the conductor's door open."""
    def draw(im, d):
        d.rectangle((0, 0, 1024, 400), fill='#f2b705')
        d.rectangle((0, 250, 1024, 278), fill='#151515')
        d.rectangle((0, 300, 1024, 314), fill='#151515')
        for k in range(5):
            d.rectangle((90 + k * 170, 40, 220 + k * 170, 190), fill='#2a3a4a')
        d.text((80, 320), 'CMS - OBALENDE - LEKKI', font=font(40), fill='#151515')
    side = mat_image('danfo-side', tex('lg-danfo-side', 1024, 400, draw), rough=0.5)
    paint = mat_plain('danfo-yellow', '#f2b705', rough=0.45, coat=0.4)
    blk = mat_plain('tyre', '#121216', rough=0.75)
    L, W, H = 4.6, 1.9, 1.9
    objs = [box(f'{name} body', (L, W, H), (x, y, 0.35 + z), paint, bev=0.08)]
    sp = bpy.data.meshes.new(name + ' side')
    hw, hh = L * 0.48, H * 0.46
    sp.from_pydata([(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)], [], [(0, 1, 2, 3)])
    uv = sp.uv_layers.new()
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c
    so = bpy.data.objects.new(name + ' side', sp)
    bpy.context.collection.objects.link(so)
    so.location = (x, y - W / 2 - 0.012, 0.35 + z + H / 2)
    so.data.materials.append(side)
    objs.append(so)
    objs.append(box(f'{name} windscreen', (0.05, W - 0.2, 0.8), (x + facing * (L / 2 + 0.01), y, 1.25 + z), mat_plain('danfo-glass', '#22303c', rough=0.05, coat=1)))
    objs.append(box(f'{name} rack', (L * 0.7, W * 0.8, 0.06), (x, y, 0.35 + H + 0.12 + z), mat_plain('rack', '#2a2a2a', metal=0.6)))
    for wx in (x + facing * L * 0.32, x - facing * L * 0.3):
        objs.append(cyl(f'{name} tyre {wx:.1f}', 0.36, W - 0.1, (wx, y - (W - 0.1) / 2, 0.36 + z), blk, rot=(-90, 0, 0), verts=32))
    return objs


def bolt_stack(name, x, y, z, n, seed):
    """Folded lengths of ankara and lace stacked on a trader's table."""
    rnd = random.Random(seed)
    objs = []
    for k in range(n):
        pal = rnd.choice([['#f2b705', '#2f3f7a', '#e04e2f'], ['#0f8a4a', '#f4efe6', '#e2558f'], ['#8a5cd6', '#f2b705', '#1aa6b7'],
                          ['#e04e2f', '#1a1a1a', '#f2b705'], ['#1aa6b7', '#f4efe6', '#2f3f7a'], ['#ff9a3c', '#3fa36b', '#f4efe6']])
        objs.append(box(f'{name} {k}', (0.55, 0.38, 0.09), (x + rnd.uniform(-0.02, 0.02), y, z + k * 0.095), fabric(f'lg-ank-{seed}-{k}', seed * 13 + k, pal), bev=0.02))
    return objs


def plastic_chair(name, x, y, color='#e9e4da', rot=0):
    m = mat_plain('chair-' + color, color, rough=0.4, coat=0.3)
    return [box(f'{name} seat', (0.46, 0.44, 0.04), (x, y, 0.44), m, bev=0.02, rot=(0, 0, rot)),
            box(f'{name} back', (0.46, 0.04, 0.42), (x, y + 0.21, 0.48), m, bev=0.02, rot=(-8, 0, rot))] + \
        [rod(f'{name} leg {k}', (x + sx * 0.2, y + sy * 0.19, 0.44), (x + sx * 0.24, y + sy * 0.23, 0), 0.018, m) for k, (sx, sy) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1)))]


def ring_light(name, x, y, h=1.75):
    objs = [rod(f'{name} stand', (x, y, 0), (x, y, h - 0.2), 0.015, mat_plain('stand', '#222', metal=0.7))]
    for k in range(3):
        a = k / 3 * math.tau
        objs.append(rod(f'{name} foot {k}', (x, y, 0.25), (x + 0.35 * math.cos(a), y + 0.35 * math.sin(a), 0), 0.012, mat_plain('stand', '#222', metal=0.7)))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.3, minor_radius=0.03, location=(x, y, h), rotation=(math.radians(90), 0, math.radians(-25)))
    t = bpy.context.active_object
    t.name = name + ' ring'
    t.data.materials.append(lit('ringlight', '#fff4e6', 14))
    objs.append(t)
    objs.append(box(f'{name} phone', (0.08, 0.01, 0.16), (x, y - 0.01, h), mat_plain('phone', '#111', rough=0.2, coat=1), rot=(0, 0, -25)))
    return objs


def camera_rig(name, x, y, h=1.5, rot=20):
    m = mat_plain('cam-black', '#141416', rough=0.4, metal=0.3)
    objs = [rod(f'{name} leg {k}', (x, y, h - 0.15), (x + 0.4 * math.cos(a), y + 0.4 * math.sin(a), 0), 0.015, m) for k, a in enumerate((0.5, 2.6, 4.7))]
    objs.append(box(f'{name} body', (0.22, 0.32, 0.2), (x, y, h - 0.1), m, bev=0.02, rot=(0, 0, rot)))
    objs.append(cyl(f'{name} lens', 0.07, 0.22, (x - 0.1, y - 0.25, h), mat_plain('lens', '#222', rough=0.2, coat=1), rot=(90, 0, rot)))
    return objs


def lagos_grade(room_id, mode):
    """A warm Lagos grade on every layer, the same on each so the props match the set: honey highlights, a soft warm
    haze at the horizon and shadows that stay neutral (no Florida lilac)."""
    import json
    import numpy as np
    from PIL import Image
    out = os.path.join(roomkit.ROOT, 'assets', 'scene', 'locations', room_id)
    meta = json.load(open(os.path.join(OUT, room_id + '.json')))
    warm = np.array({'day': (1.02, 0.99, 0.93), 'golden': (1.03, 0.94, 0.84), 'night': (1.0, 0.92, 0.98)}[mode], np.float32)
    haze = np.array({'day': (0.98, 0.95, 0.88), 'golden': (1.0, 0.86, 0.7), 'night': (0.45, 0.28, 0.55)}[mode], np.float32)
    amt = {'day': 0.08, 'golden': 0.1, 'night': 0.08}[mode]
    for e in meta:
        p = os.path.join(out, e['file'])
        im = Image.open(p)
        a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
        rgb = a[..., :3]
        lum = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        hi = np.clip((lum - 0.5) * 2, 0, 1)[..., None]
        rgb = rgb * (1 - 0.3 * hi) + rgb * warm * 0.3 * hi
        rgb = rgb * 0.96 + 0.025
        ys = np.arange(e['y'], e['y'] + a.shape[0], dtype=np.float32)
        band = np.exp(-((ys - streetkit.HORIZON) / 240.0) ** 2)[:, None, None]
        rgb = rgb * (1 - amt * band) + haze * amt * band
        a[..., :3] = np.clip(rgb, 0, 1)
        res = Image.fromarray((a * 255).astype(np.uint8), 'RGBA')
        res = res.convert(im.mode) if im.mode in ('RGB', 'RGBA') else res
        res.save(p, optimize=True)


# ======================================================================= Yaba Creator Loft
def build_loft():
    """The Yaba Creator Loft: an old print works by the railway, brick and steel windows, now full of creators. A
    podcast table, a ring light, clothes on a rail for the next skit and Yaba's rooftops through the glass."""
    day()
    FY = 7.4
    room = make_room('sl-lagos-loft', seam_for(FY))
    floor = plane('Floor', (16, 12), (0, FY - 5, 0), mat_planks('loft-floor', '#a07a54', '#74563a', '#2a1c12', plank=(1.6, 0.2)))
    room.floor_catcher(floor)
    brick = mat_brick('loft-brick', '#b8664c', '#a45a42', '#d8cbb8')
    # the back wall: a brick base, a centre pier and two tall steel-framed windows, a brick band over them
    box('Wall base', (12, 0.3, 0.75), (0, FY + 0.15, 0), brick)
    for k, (x, w) in enumerate(((-4.85, 1.7), (0, 1.0), (4.85, 1.7))):
        box(f'Pier {k}', (w, 0.3, 2.3), (x, FY + 0.15, 0.75), brick)
    box('Wall head', (12, 0.3, 1.2), (0, FY + 0.15, 3.05), brick)
    box('Ceiling', (12, 8, 0.1), (0, FY - 3, 4.2), mat_plain('ceiling', '#d9d2c6', rough=0.9))
    steel = mat_plain('steel', '#2a2d33', metal=0.6, rough=0.45)
    sill = mat_plain('sill', '#d8cfc0', rough=0.6)
    for wx in (-2.25, 2.25):
        for j in range(5):
            box(f'Mullion {wx} {j}', (0.045, 0.07, 2.3), (wx - 1.5 + j * 0.75, FY + 0.05, 0.75), steel)
        for j in range(4):
            box(f'Transom {wx} {j}', (3.5, 0.07, 0.045), (wx, FY + 0.05, 0.75 + j * 0.76), steel)
        box(f'Sill {wx}', (3.6, 0.2, 0.05), (wx, FY - 0.05, 0.72), sill)
    # Yaba outside, one storey down: zinc and tile roofs, water tanks, then the mainland haze
    rnd = random.Random(4)
    cols = ['#eadac0', '#e6d2c2', '#dcdfd2', '#f1e4c9', '#dcc7ab']
    zinc = ['#a8653f', '#b8704a', '#9aa0a6', '#8f5a3c']
    for k in range(70):
        x = rnd.uniform(-16, 16)
        d = rnd.uniform(12, 45)
        w, h = rnd.uniform(2.5, 6), rnd.uniform(4, 9)
        box(f'Yaba block {k}', (w, 4, h), (x, FY + d, -6.5), mat_plain(f'yaba-{k % 5}', cols[k % 5], rough=0.85))
        box(f'Yaba roof {k}', (w + 0.4, 4.4, 0.18), (x, FY + d, -6.5 + h), mat_corrugated(f'yaba-zinc-{k % 4}', zinc[k % 4]))
        if rnd.random() < 0.45:
            cyl(f'Tank {k}', 0.45, 0.9, (x + rnd.uniform(-w / 3, w / 3), FY + d, -6.3 + h), mat_plain('tank-' + str(k % 2), '#1f2328' if k % 2 else '#2f5fa0', rough=0.5), verts=16)
    skyline('Mainland', FY + 90, -80, 80, seed=7, hmin=6, hmax=26, glass=0.25, base=-6.5)
    plane('Ground', (300, 200), (0, FY + 100, -6.5), mat_plain('yaba-ground', '#cbbba0', rough=1))
    # the sign over the windows, the stream schedule on the pier, the creators' set dressing
    box('Sign board', (4.4, 0.06, 0.42), (0, FY - 0.03, 3.0), mat_plain('sign-black', '#1d1f24', rough=0.6))
    channel_letters('Loft sign', 'YABA CREATOR LOFT', (0, FY - 0.08, 3.1), 0.22, '#f4efe6', font='caps', glow=0.3)
    panel('Stream schedule', (0.8, 0.56), (0, FY - 0.02, 1.45), banner('lg-loft-sched', 'LIVE 8PM', w=800, h=560, bg=GREEN, fg='#ffffff', sub='SKITS · PODCAST', sub_fg='#d9f2e4'), glow=0.0, rough=0.8)
    for k, c in enumerate(('#e04e2f', '#f2b705', '#2f3f7a', '#0f8a4a', '#f4efe6', '#8a5cd6')):
        box(f'Rail cloth {k}', (0.1, 0.42, 0.9), (3.25 + k * 0.18, FY - 0.6, 0.62), fabric(f'lg-rail-{k}', 40 + k, [c, '#f4efe6', '#1a1a1a']), rot=(0, 0, 8))
    rod('Clothes rail', (3.1, FY - 0.6, 1.55), (4.3, FY - 0.6, 1.55), 0.015, steel)
    for sx in (3.1, 4.3):
        rod(f'Rail post {sx}', (sx, FY - 0.6, 0), (sx, FY - 0.6, 1.55), 0.015, steel)
    plant('Loft plant 1', -3.9, FY - 0.45, 1.3)
    plant('Loft plant 2', 1.0, FY - 0.4, 0.9)
    area_light('Window light', (0, FY - 0.6, 1.9), (9, 2.4), 380, hexrgb('#fff3dc'), rot=(90, 0, 0))
    area_light('Room fill', (0, 2.5, 4.0), (8, 5), 160, hexrgb('#fff6ea'))
    cutout('tobi-adeyemi', -1.6, FY - 0.9, h=1.76)
    cutout('ada-vlogs', 2.2, FY - 1.1, h=1.66, flip=True)
    # ---- props: the podcast table (left) and the ring light and camera (right)
    wood = mat_wood('table-wood', '#9a6a3e', '#5a3a1e')
    TX, TY = -2.3, 5.0
    P = [box('Podcast top', (1.5, 0.75, 0.05), (TX, TY, 0.74), wood, bev=0.01)]
    for sx in (-0.65, 0.65):
        P.append(box(f'Podcast leg {sx}', (0.06, 0.6, 0.74), (TX + sx, TY, 0), mat_plain('leg', '#222', metal=0.6)))
    for k, mx in enumerate((-0.45, 0.45)):
        P.append(rod(f'Mic arm {k}', (TX + mx, TY + 0.3, 0.79), (TX + mx * 0.8, TY - 0.05, 1.12), 0.012, mat_plain('arm', '#151518', metal=0.6)))
        P.append(cyl(f'Mic {k}', 0.04, 0.16, (TX + mx * 0.8, TY - 0.1, 1.02), mat_plain('mic', '#111114', metal=0.4, rough=0.4), rot=(15, 0, 0)))
    P.append(box('Laptop', (0.36, 0.25, 0.02), (TX, TY - 0.1, 0.77), mat_plain('laptop', '#c9ccd2', metal=0.7, rough=0.3)))
    P.append(box('Laptop screen', (0.36, 0.02, 0.24), (TX, TY + 0.04, 0.78), mat_plain('laptop', '#c9ccd2', metal=0.7, rough=0.3), rot=(-12, 0, 0)))
    room.prop('Podcast table', P)
    room.prop('Ring light', ring_light('Ring', 2.5, 5.2) + camera_rig('Cam', 3.2, 5.6, rot=-25))
    return room, 'day'


# ======================================================================= Balogun Market
def build_balogun():
    """Balogun Market at midday: the market hall's shutters, traders under umbrellas, lace and ankara stacked high and
    the yellow sign over it all."""
    day()
    FY = 8.6
    room = make_room('sl-lagos-balogun', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_wet('bal-ground', '#b9a78f', '#ab9a82', scale=0.8, puddles=0.08, bump=0.1))
    room.floor_catcher(floor)
    hall = mat_stucco('bal-hall', '#efe2c8', '#e2d4b8')
    box('Market hall', (20, 0.5, 9.0), (0, FY + 3.2, 0), hall)
    rnd = random.Random(11)
    for f in range(2):
        for k in range(14):
            x = -8.8 + k * 1.36
            c = rnd.choice(BRIGHT)
            box(f'Shutter {f} {k}', (1.1, 0.06, 1.6 if f == 0 else 1.1), (x, FY + 2.92, 0.2 if f == 0 else 2.05), mat_corrugated(f'bal-shutter-{c}', c, axis='X'))
    box('Balcony rail', (20, 0.3, 0.08), (0, FY + 2.8, 1.92), mat_plain('rail', '#7a7f86', metal=0.5))
    box('Hall sign', (6.4, 0.12, 0.95), (0, FY + 2.9, 3.3), mat_plain('sign-yellow', '#f2c230', rough=0.5))
    channel_letters('Hall sign letters', 'BALOGUN MARKET', (0, FY + 2.82, 3.46), 0.56, '#1d1d1d', font='caps', glow=0.0)
    # the stalls in front: umbrellas, tables piled with cloth, hanging lengths of lace
    for k in range(7):
        x = -8.4 + k * 2.8
        c = BRIGHT[k % len(BRIGHT)]
        cyl(f'Umbrella {k}', 1.25, 0.5, (x, FY + 0.6, 2.35), mat_plain(f'umb-{c}', c, rough=0.6), verts=8, r2=0.05)
        rod(f'Umbrella pole {k}', (x, FY + 0.6, 0), (x, FY + 0.6, 2.4), 0.025, mat_plain('pole', '#ddd'))
        box(f'Stall table {k}', (1.6, 0.8, 0.8), (x, FY + 0.6, 0), mat_wood('stall-wood', '#a07a52', '#6b4a2a'), bev=0.02)
        bolt_stack(f'Stall {k} bolts', x - 0.4, FY + 0.6, 0.8, 4 + k % 3, 100 + k)
        bolt_stack(f'Stall {k} bolts b', x + 0.35, FY + 0.6, 0.8, 3 + (k + 1) % 3, 200 + k)
        for j in range(3):
            pal = [BRIGHT[(k + j) % len(BRIGHT)], '#f4efe6', '#1a1a1a']
            box(f'Hanging cloth {k} {j}', (0.4, 0.02, 1.2), (x - 0.6 + j * 0.6, FY + 1.0, 1.0), fabric(f'lg-hang-{k}-{j}', 300 + k * 3 + j, pal))
    skyline('Island', FY + 30, -40, 40, seed=12, hmin=12, hmax=30, glass=0.4, base=0)
    cutout('mama-sikira', -2.4, FY - 0.5, h=1.66)
    cutout('conductor-tunde', 1.6, FY - 0.7, h=1.76, flip=True)
    cutout('kunle-irl', 4.8, FY - 0.4, h=1.78, pose='hips')
    # ---- props: a lace trader's table (left) and pure-water cooler with plastic chairs (right)
    T = [box('Trader table', (1.5, 0.75, 0.82), (-3.1, 6.8, 0), mat_wood('stall-wood', '#a07a52', '#6b4a2a'), bev=0.02),
         box('Table cloth', (1.55, 0.8, 0.02), (-3.1, 6.8, 0.82), fabric('lg-tablecloth', 77, ['#0f8a4a', '#f4efe6', '#f2b705']))]
    T += bolt_stack('Front bolts a', -3.5, 6.8, 0.84, 6, 401) + bolt_stack('Front bolts b', -2.7, 6.8, 0.84, 4, 402)
    room.prop('Lace table', T)
    C = cooler('Water cooler', 3.0, 6.9, '#2f8ce0') + plastic_chair('Chair red', 2.3, 7.0, '#c8102e', 10) + plastic_chair('Chair white', 3.7, 7.1, '#e9e4da', -10)
    room.prop('Cooler and chairs', C)
    return room, 'day'


# ======================================================================= Freedom Park
def build_freedom():
    """Freedom Park in the late afternoon: the old prison's laterite walls, the amphitheatre steps, the white canopy
    over the stage and the big trees that make it the coolest place on the Island."""
    day(gold=True)
    FY = 9.0
    room = make_room('sl-lagos-freedom', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_tiles('fp-paving', '#d2b89a', '#c4a888', '#9a8064', size=0.5, rough=0.7, bump=0.15, coat=0.05))
    room.floor_catcher(floor)
    lat = mat_brick('fp-laterite', '#b4664a', '#a45a40', '#c99a7c')
    box('Prison wall', (22, 0.6, 3.2), (0, FY + 4.0, 0), lat)
    for k in range(9):
        box(f'Cell arch {k}', (0.9, 0.62, 1.8), (-8 + k * 2.0, FY + 3.98, 0.4), mat_plain('arch-dark', '#3a2a22', rough=0.9))
    # amphitheatre steps rising toward the wall
    for k in range(5):
        box(f'Step {k}', (14, 0.7, 0.35 * (k + 1)), (0, FY + 0.6 + k * 0.7, 0), mat_plain('step', '#ded2bf' if k % 2 else '#d4c7b2', rough=0.8))
    # the canopy and the sign
    for x in (-3, 3):
        for y in (FY - 0.5, FY + 3):
            rod(f'Canopy mast {x} {y}', (x, y, 0), (x, y, 4.2), 0.06, mat_plain('mast', '#f4f2ee', metal=0.4))
    mesh('Canopy', [(-3.4, FY - 0.6, 4.4), (3.4, FY - 0.6, 4.4), (3.4, FY + 3.1, 3.6), (-3.4, FY + 3.1, 3.6), (0, FY + 1.3, 5.2)],
         [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], mat_plain('canopy', '#fbfaf6', rough=0.6), smooth=True)
    box('Gate sign', (3.0, 0.2, 0.6), (-6.0, FY + 3.6, 3.3), mat_plain('sign-black', '#1d1f24', rough=0.6))
    channel_letters('Gate letters', 'FREEDOM PARK', (-6.0, FY + 3.48, 3.43), 0.3, '#f2c230', font='caps', glow=0.2)
    for k, (x, y, h) in enumerate(((-9, FY + 6, 8), (8.5, FY + 6.5, 9), (0.5, FY + 9, 10), (-4, FY + 8, 7))):
        tree(f'Shade tree {k}', x, y, h=h, r=2.6, seed=20 + k)
    painted_text('History plaque', 'BROAD STREET PRISON 1882 · FREEDOM PARK 2010', (6.0, FY + 3.68, 1.8), 0.13, '#f4e8d0', 'caps')
    cutout('yemi-guide', -2.0, FY - 0.6, h=1.64)
    cutout('dj-kemi', 2.4, FY + 0.2, h=1.68, z=0.35, flip=True)
    cutout('seun-booker', 4.2, FY - 0.5, h=1.78, pose='hips')
    # ---- props: a carved bench (left) and the drummers' talking drums (right)
    wood = mat_wood('bench-wood', '#8a5a32', '#4a2a12')
    B = [box('Bench seat', (2.0, 0.5, 0.08), (-3.1, 6.9, 0.45), wood, bev=0.02)]
    for sx in (-0.85, 0.85):
        B.append(box(f'Bench leg {sx}', (0.12, 0.45, 0.45), (-3.1 + sx, 6.9, 0), wood))
    B.append(box('Bench back', (2.0, 0.06, 0.4), (-3.1, 7.13, 0.55), wood))
    room.prop('Bench', B)
    D = []
    skin = mat_plain('drum-skin', '#e9dcc0', rough=0.7)
    body = mat_wood('drum-wood', '#7a4a22', '#3a1e0a')
    for k, (x, h) in enumerate(((2.6, 0.75), (3.2, 0.6), (3.8, 0.85))):
        D.append(cyl(f'Drum {k}', 0.2, h, (x, 6.9 + 0.1 * k, 0), body, r2=0.16, verts=24))
        D.append(cyl(f'Drum skin {k}', 0.205, 0.02, (x, 6.9 + 0.1 * k, h), skin, verts=24))
        for j in range(8):
            a = j / 8 * math.tau
            D.append(rod(f'Drum cord {k} {j}', (x + 0.2 * math.cos(a), 6.9 + 0.1 * k + 0.2 * math.sin(a), h), (x + 0.16 * math.cos(a), 6.9 + 0.1 * k + 0.16 * math.sin(a), 0.05), 0.006, mat_plain('cord', '#c9a26a')))
    room.prop('Talking drums', D)
    return room, 'golden'


# ======================================================================= Mobolaji Johnson Arena
def build_onikan():
    """Pitch-side at Onikan: the green and white stands, floodlights, the stadium's name over the main stand and a
    creator five-a-side about to kick off."""
    day()
    FY = 10.0
    room = make_room('sl-lagos-onikan', seam_for(FY))
    turf = mat_tiles('turf', '#4f9a45', '#46903e', '#46903e', size=1.6, rough=0.9, bump=0.05, coat=0.0)
    floor = plane('Floor', (60, 40), (0, 16, 0), turf)
    room.floor_catcher(floor)
    box('Touchline', (40, 0.08, 0.005), (0, 6.6, 0.003), mat_plain('line', '#f4f4ef'))
    box('Track', (60, 2.6, 0.01), (0, FY - 0.4, 0.002), mat_textured('track', '#b75a3c', '#a85234', 30, 0.9, bump=0.1))
    for k in range(7):
        box(f'Stand row {k}', (36, 0.8, 0.5 * (k + 1)), (0, FY + 1.0 + k * 0.8, 0), mat_plain('stand-' + str(k % 2), GREEN if k % 2 else '#f4f4ef', rough=0.7))
    box('Main stand roof', (24, 6, 0.2), (0, FY + 4.0, 4.4), mat_plain('roof', '#f6f6f2', rough=0.5))
    for x in (-9, -3, 3, 9):
        rod(f'Roof post {x}', (x, FY + 6.5, 0), (x, FY + 6.5, 4.4), 0.1, mat_plain('post', '#e8e8e4', metal=0.4))
    box('Fascia', (24, 0.2, 0.8), (0, FY + 1.05, 3.6), mat_plain('fascia', GREEN, rough=0.5))
    channel_letters('Arena letters', 'MOBOLAJI JOHNSON ARENA', (0, FY + 0.92, 3.74), 0.46, '#ffffff', font='caps', glow=0.1)
    for x in (-7.6, 7.6):
        rod(f'Floodlight {x}', (x, FY + 4, 0), (x, FY + 4, 14), 0.2, mat_plain('mast', '#c9ced4', metal=0.5))
    skyline('Island towers', FY + 40, -40, 40, seed=21, hmin=16, hmax=50, glass=0.6, base=0)
    ads = [('LAGOS CREATOR CUP', '#1d1f24', '#f2c230'), ('FIVE-A-SIDE · SATURDAYS', GREEN, '#ffffff'), ('ONIKAN', '#f4f4ef', '#0f6a3a')]
    for k in range(10):
        t, bg, fg = ads[k % 3]
        panel(f'Ad board {k}', (3.1, 0.8), (-16 + k * 3.2 + 1.6, FY - 1.6, 0), banner(f'lg-adboard-{k % 3}', t, w=1160, h=300, bg=bg, fg=fg), glow=0.0, rough=0.6)
    cutout('emeka-baller', -0.8, FY - 2.2, h=1.8)
    cutout('kola-boxer', 2.8, FY - 2.4, h=1.86, flip=True, pose='hips')
    # ---- props: the goal (left) and a ball bag with cones (right)
    white = mat_plain('goal-white', '#f4f4ef', rough=0.4)
    G = [rod('Post L', (-4.5, 7.6, 0), (-4.5, 7.6, 2.1), 0.05, white), rod('Post R', (-1.9, 7.6, 0), (-1.9, 7.6, 2.1), 0.05, white),
         rod('Bar', (-4.5, 7.6, 2.1), (-1.9, 7.6, 2.1), 0.05, white),
         box('Net', (2.6, 0.02, 2.1), (-3.2, 8.3, 0), mat_plain('net', '#e8e8e2', rough=0.9, alpha=0.35))]
    room.prop('Goal', G)
    S = [cyl('Ball bag', 0.32, 0.5, (3.2, 6.8, 0), mat_textured('bag-mesh', '#222', '#111', 60, 0.8), verts=20)]
    for k in range(4):
        S.append(sphere(f'Ball {k}', 0.11, (3.05 + 0.12 * (k % 2), 6.75 + 0.1 * (k // 2), 0.55 + 0.05 * k), mat_plain('ball', '#f4f4ef', rough=0.4)))
    for k, x in enumerate((2.1, 2.6, 4.0)):
        S.append(cyl(f'Cone {k}', 0.12, 0.3, (x, 6.4 + 0.2 * k, 0), mat_plain('cone', '#ff7a2f', rough=0.5), r2=0.02, verts=16))
    room.prop('Ball bag', S)
    return room, 'day'


# ======================================================================= CMS Bus Stop
def build_cms():
    """CMS on the Marina at rush hour: the BRT shelter, danfos three deep with conductors calling the route, the
    cathedral's spire behind and the Marina towers."""
    day()
    FY = 9.6
    room = make_room('sl-lagos-cms', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_tiles('cms-paving', '#c9c3b6', '#bdb6a8', '#9a9286', size=0.4, rough=0.7, bump=0.15, coat=0.05))
    room.floor_catcher(floor)
    plane('Road', (60, 6), (0, FY + 2.0, 0.005), mat_wet('cms-road', '#4a4a50', '#424248', scale=1.2, puddles=0.05))
    # the danfos waiting across the road
    for k, x in enumerate((-6.5, -1.4, 3.8)):
        danfo(f'Danfo {k}', x, FY + 2.2 + 0.3 * (k % 2), facing=1 if k % 2 else -1)
    # the cathedral and the Marina towers behind
    stone = mat_textured('cathedral-stone', '#cfc9be', '#bdb6aa', 8, 0.8, bump=0.2)
    box('Cathedral nave', (8, 6, 7), (-6, FY + 14, 0), stone)
    box('Cathedral tower', (2.4, 2.4, 14), (-2.2, FY + 12, 0), stone)
    cyl('Spire', 1.5, 7, (-2.2, FY + 12, 14), mat_plain('spire', '#8d8a86', rough=0.6), r2=0.02, verts=4)
    skyline('Marina', FY + 30, -10, 40, seed=31, hmin=20, hmax=60, glass=0.6)
    # the BRT shelter
    for x in (-8, -4, 0, 4, 8):
        rod(f'Shelter post {x}', (x, FY - 0.4, 0), (x, FY - 0.4, 3.0), 0.06, mat_plain('post', '#c43252', metal=0.3))
    box('Shelter roof', (18, 2.2, 0.15), (0, FY - 0.6, 3.0), mat_plain('shelter-roof', '#f6f5f0', rough=0.5))
    box('Shelter fascia', (18, 0.1, 0.5), (0, FY - 1.7, 2.75), mat_plain('fascia', '#c43252', rough=0.5))
    channel_letters('CMS letters', 'CMS', (-3.4, FY - 1.76, 2.82), 0.36, '#ffffff', font='caps', glow=0.1)
    painted_text('Route letters', 'BRT  ·  IKORODU  ·  OBALENDE  ·  LEKKI', (1.4, FY - 1.76, 2.88), 0.18, '#ffffff', 'caps')
    cutout('conductor-tunde', -1.6, FY + 0.6, h=1.74, pose='hips')
    cutout('kunle-irl', 2.2, FY - 0.6, h=1.78, flip=True)
    cutout('tobi-adeyemi', 5.2, FY - 0.8, h=1.74)
    # ---- props: the shelter bench (left) and a hawker's table under an umbrella (right)
    B = [box('Shelter bench', (2.2, 0.45, 0.06), (-3.1, 7.2, 0.46), mat_plain('bench-steel', '#9aa0a6', metal=0.7, rough=0.35))]
    for sx in (-1.0, 1.0):
        B.append(box(f'Bench leg {sx}', (0.06, 0.4, 0.46), (-3.1 + sx * 0.9, 7.2, 0), mat_plain('bench-steel', '#9aa0a6', metal=0.7)))
    room.prop('Shelter bench', B)
    H = [box('Hawker table', (1.1, 0.6, 0.8), (3.1, 6.9, 0), mat_wood('stall-wood', '#a07a52', '#6b4a2a')),
         cyl('Hawker umbrella', 1.2, 0.4, (3.1, 6.9, 2.3), mat_plain('umb-hawker', '#2f8ce0', rough=0.6), verts=8, r2=0.05),
         rod('Hawker pole', (3.1, 6.9, 0.8), (3.1, 6.9, 2.3), 0.02, mat_plain('pole', '#ddd'))]
    rnd = random.Random(5)
    for k in range(12):
        H.append(box(f'Snack {k}', (0.14, 0.1, 0.2), (2.65 + (k % 6) * 0.17, 6.75 + (k // 6) * 0.2, 0.8), mat_plain(f'snack-{k % 4}', ['#e04e2f', '#f2b705', '#2f8ce0', '#3fa36b'][k % 4], rough=0.4)))
    room.prop('Hawker table', H)
    return room, 'day'


# ======================================================================= The Banana Island House
def build_house():
    """The Banana Island House: the creator mansion's living room open to the pool, the lagoon and Ikoyi beyond, a
    long white sofa and the stream desk that never switches off."""
    day()
    FY = 8.0
    room = make_room('sl-lagos-house', seam_for(FY))
    floor = plane('Floor', (20, 14), (0, FY - 5, 0), mat_tiles('house-floor', '#ece8e0', '#e4dfd5', '#d6d0c4', size=1.0, rough=0.15, coat=0.6, bump=0.02))
    room.floor_catcher(floor)
    white = mat_plain('house-white', '#f8f6f0', rough=0.6)
    box('Ceiling', (20, 9, 0.15), (0, FY - 4, 3.4), white)
    box('Wall L', (3, 0.3, 3.4), (-5.3, FY + 0.15, 0), white)
    box('Wall R', (3, 0.3, 3.4), (5.3, FY + 0.15, 0), white)
    wood = mat_wood('house-oak', '#b08a5e', '#7a5a3a')
    box('Wall L oak', (3, 0.05, 3.4), (-5.3, FY - 0.02, 0), wood)
    panel('Wall art', (1.0, 1.3), (-4.3, FY - 0.08, 0.9), ankara('lg-house-art', 808, ['#e9dcc4', '#c4643f', '#2f3f7a'], w=400, h=520), glow=0.0, rough=0.8)
    box('Art frame', (1.08, 0.03, 1.38), (-4.3, FY - 0.045, 0.86), mat_plain('art-frame', '#2a2018', rough=0.5))
    plane('Rug', (5.0, 2.6), (0, FY - 2.2, 0.004), mat_textured('rug', '#d9cbb0', '#cfc0a2', 40, 0.95, bump=0.1))
    for x in (-3.8, -1.3, 1.3, 3.8):
        box(f'Glass frame {x}', (0.06, 0.1, 3.4), (x, FY + 0.05, 0), mat_plain('frame', '#2a2d33', metal=0.6))
    # outside: the terrace, the pool, palms, the lagoon and Ikoyi's towers
    plane('Terrace', (30, 4), (0, FY + 2.2, 0.0), mat_tiles('terrace', '#e6dccb', '#ddd2c0', '#cfc4b0', size=0.8, rough=0.6))
    plane('Pool', (14, 3), (0, FY + 5.2, 0.02), mat_water('pool', deep='#2fb6d8'))
    plane('Lagoon', (300, 120), (0, FY + 66, -0.4), mat_water('lagoon', deep='#3a9aa0'))
    for k, x in enumerate((-8, -3.5, 5, 9)):
        palm(f'House palm {k}', x, FY + 4.2 + (k % 2), h=6 + k % 2, lean=(0.5 * (-1) ** k, 0), seed=60 + k, dark=False)
    skyline('Ikoyi', FY + 70, -60, 60, seed=41, hmin=8, hmax=30, glass=0.6, base=-0.4)
    area_light('Daylight in', (0, FY - 0.6, 2.4), (14, 3), 500, hexrgb('#fff3e0'), rot=(-90, 0, 0))
    cutout('tolu-gamer', -1.6, FY + 2.6, h=1.76)
    cutout('ada-vlogs', 1.8, FY + 2.8, h=1.66, flip=True, pose='hips')
    # ---- props: the long sofa (left) and the stream desk (right)
    sofa = mat_textured('sofa', '#f2efe8', '#e6e2da', 20, 0.9, bump=0.15, sheen=0.4)
    S = [box('Sofa base', (2.2, 0.95, 0.42), (-2.6, 5.6, 0), sofa, bev=0.06), box('Sofa back', (2.2, 0.22, 0.45), (-2.6, 6.0, 0.42), sofa, bev=0.06)]
    for k, c in enumerate((GREEN, OCHRE, '#f4efe6')):
        S.append(box(f'Cushion {k}', (0.45, 0.14, 0.4), (-3.3 + k * 0.7, 5.85, 0.55), fabric(f'lg-cushion-{k}', 500 + k, [c, '#1a1a1a', '#f4efe6']), bev=0.05, rot=(-12, 0, 0)))
    room.prop('Sofa', S)
    D = [box('Desk', (1.4, 0.7, 0.05), (2.7, 5.6, 0.74), mat_plain('desk', '#1b1a20', rough=0.35))]
    for sx in (-0.75, 0.75):
        D.append(box(f'Desk leg {sx}', (0.05, 0.6, 0.74), (2.7 + sx * 0.9, 5.6, 0), mat_plain('leg', '#2a2a32', metal=0.6)))
    for k, mx in enumerate((2.35, 3.05)):
        D.append(box(f'Monitor {k}', (0.66, 0.04, 0.42), (mx, 5.75, 0.98), mat_plain('mon', '#0b0b0e', rough=0.3), bev=0.01))
        D.append(panel(f'Monitor {k} screen', (0.62, 0.36), (mx, 5.72, 1.0), GL.stream_ui(f'lg-house-mon-{k}', viewers='112K', accent='#0f8a4a'), glow=2.0))
    room.prop('Stream desk', D)
    return room, 'day'


# ======================================================================= Lekki-Ikoyi Link Bridge
def build_bridge():
    """The Link Bridge at sunset: the deck's railing, the white pylon and its fan of cables, the lagoon below and
    Ikoyi's towers turning gold. Runners, cyclists and someone always filming."""
    day(gold=True)
    FY = 9.0
    room = make_room('sl-lagos-bridge', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_tiles('bridge-walk', '#cfc9be', '#c4bdb0', '#a8a094', size=0.8, rough=0.7, bump=0.1, coat=0.05))
    room.floor_catcher(floor)
    steel = mat_plain('rail-white', '#f2f2ee', metal=0.4, rough=0.4)
    for k in range(40):
        x = -16 + k * 0.8
        rod(f'Baluster {k}', (x, FY, 0), (x, FY, 1.1), 0.025, steel)
    rod('Handrail', (-16, FY, 1.12), (16, FY, 1.12), 0.04, steel)
    box('Parapet', (32, 0.4, 0.3), (0, FY + 0.1, 0), mat_plain('parapet', '#e4e0d8', rough=0.7))
    plane('Lagoon', (400, 200), (0, FY + 100, -6), mat_water('lagoon-gold', deep='#3a7a8a'))
    # the pylon and the cables
    py = mat_plain('pylon', '#f4f4f0', rough=0.4)
    for sx in (-1, 1):
        box(f'Pylon leg {sx}', (0.9, 0.9, 32), (4 + sx * 1.6, FY + 16, -6), py, rot=(0, -sx * 3, 0))
    box('Pylon head', (4.6, 1.0, 1.6), (4, FY + 16, 24), py)
    cable = mat_plain('cable', '#e8e8e4', metal=0.6, rough=0.3)
    for k in range(9):
        rod(f'Cable L {k}', (4, FY + 16, 22.5 - k * 0.8), (4 - 4 - k * 3.6, FY + 4, 0.5), 0.03, cable)
        rod(f'Cable R {k}', (4, FY + 16, 22.5 - k * 0.8), (4 + 4 + k * 3.6, FY + 4, 0.5), 0.03, cable)
    skyline('Ikoyi towers', FY + 70, -70, 20, seed=51, hmin=10, hmax=40, glass=0.6, base=-6)
    box('Bridge sign', (3.0, 0.1, 0.46), (4.1, FY - 0.05, 1.3), mat_plain('sign-green', GREEN, rough=0.5))
    channel_letters('Bridge letters', 'LEKKI-IKOYI LINK BRIDGE', (4.1, FY - 0.12, 1.44), 0.17, '#ffffff', font='caps', glow=0.1)
    cutout('dayo-date', -1.4, FY - 0.7, h=1.8, pose='hips')
    cutout('emeka-baller', 1.9, FY - 0.5, h=1.82, flip=True)
    # ---- props: a lamp post (left) and a bicycle (right)
    L = [rod('Lamp post', (-3.1, 7.6, 0), (-3.1, 7.6, 4.2), 0.06, mat_plain('lamp', '#2a2d33', metal=0.6)),
         box('Lamp head', (0.6, 0.24, 0.12), (-2.9, 7.6, 4.2), mat_plain('lamp', '#2a2d33', metal=0.6), bev=0.03),
         box('Lamp base', (0.3, 0.3, 0.6), (-3.1, 7.6, 0), mat_plain('lamp', '#2a2d33', metal=0.6), bev=0.03)]
    room.prop('Lamp post', L)
    frame = mat_plain('bike-frame', GREEN, rough=0.35, coat=0.6)
    tyre = mat_plain('tyre', '#121216', rough=0.75)
    bx0, by = 3.0, 7.0
    Bk = []
    for wx in (bx0 - 0.52, bx0 + 0.52):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.33, minor_radius=0.025, location=(wx, by, 0.35), rotation=(math.radians(90), 0, 0))
        t = bpy.context.active_object
        t.name = f'Bike wheel {wx:.2f}'
        t.data.materials.append(tyre)
        Bk.append(t)
    Bk += [rod('Bike down', (bx0 - 0.52, by, 0.35), (bx0, by, 0.38), 0.022, frame), rod('Bike top', (bx0 - 0.1, by, 0.85), (bx0 + 0.42, by, 0.85), 0.022, frame),
           rod('Bike seat tube', (bx0, by, 0.38), (bx0 - 0.1, by, 0.9), 0.022, frame), rod('Bike fork', (bx0 + 0.52, by, 0.35), (bx0 + 0.42, by, 0.95), 0.022, frame),
           rod('Bike chain stay', (bx0 - 0.52, by, 0.35), (bx0 - 0.1, by, 0.85), 0.018, frame),
           box('Bike saddle', (0.24, 0.1, 0.05), (bx0 - 0.12, by, 0.94), mat_plain('saddle', '#111', rough=0.5)),
           box('Bike bars', (0.04, 0.5, 0.03), (bx0 + 0.42, by, 1.0), mat_plain('saddle', '#111', rough=0.5))]
    room.prop('Bicycle', Bk)
    return room, 'golden'


# ======================================================================= Civic Towers
def build_civic():
    """Inside Civic Towers for a launch: the curved glass wall over the lagoon, the step-and-repeat, a small stage
    and the people who sign the deals."""
    day()
    FY = 8.4
    room = make_room('sl-lagos-civic', seam_for(FY))
    floor = plane('Floor', (24, 16), (0, FY - 6, 0), mat_tiles('civic-floor', '#e7e3dc', '#ded9d0', '#cfc9be', size=1.2, rough=0.12, coat=0.7, bump=0.02))
    room.floor_catcher(floor)
    box('Ceiling', (24, 10, 0.2), (0, FY - 4, 4.4), mat_plain('ceiling', '#f4f4f2', rough=0.6))
    for k in range(9):
        x = -9.6 + k * 2.4
        box(f'Glass fin {k}', (0.08, 0.3, 4.4), (x, FY + 0.15, 0), mat_plain('fin', '#dfe6ea', metal=0.5, rough=0.3))
    plane('Lagoon', (300, 100), (0, FY + 50, -1.0), mat_water('lagoon', deep='#3a9aa0'))
    skyline('Ikoyi across', FY + 60, -60, 60, seed=61, hmin=8, hmax=30, glass=0.6, base=-1.0)
    box('Stage', (6, 2.4, 0.4), (0, FY - 1.4, 0), mat_plain('stage', '#1d1f24', rough=0.5))
    panel('Stage screen', (4.8, 2.2), (0, FY - 0.3, 1.0), banner('lg-civic-screen', 'CIVIC TOWERS', w=1600, h=730, bg='#2c4a6e', fg='#ffffff', sub='CREATOR AWARDS', sub_fg='#cfe2f4'), glow=1.6, rough=1.0)
    for k in range(6):
        spot_light(f'Stage spot {k}', (-5 + k * 2, FY - 3, 4.2), 300, hexrgb('#fff0d8'), 30, 0.6, rot=(30, 0, 0))
    cutout('funke-agency', -2.15, FY - 0.9, h=1.7, z=0.4, pose='hips')
    cutout('chidi-brands', 2.4, FY - 2.2, h=1.78, flip=True)
    cutout('seun-booker', 5.0, FY - 1.8, h=1.78)
    # ---- props: the step-and-repeat (left) and a cocktail table (right)
    def sr(im, d):
        d.rectangle((0, 0, 1000, 1000), fill='#f6f5f0')
        f = font(54)
        for r in range(6):
            for c in range(3):
                txt = ['CIVIC', 'LAGOS', 'CREATORS'][(r + c) % 3]
                d.text((40 + c * 330 + (r % 2) * 120, 50 + r * 160), txt, font=f, fill=['#2c4a6e', GREEN, '#c9a227'][(r + c) % 3])
    R = [panel('Step and repeat', (2.2, 2.3), (-3.1, 7.6, 0.05), tex('lg-civic-sr', 1000, 1000, sr), glow=0.2, rough=0.6),
         box('S&R frame', (2.3, 0.08, 0.05), (-3.1, 7.62, 2.35), mat_plain('frame', '#2a2d33', metal=0.6))]
    room.prop('Step and repeat', R)
    T = [cyl('Cocktail top', 0.36, 0.04, (3.1, 6.9, 1.08), mat_plain('ct-top', '#f6f5f0', rough=0.3, coat=0.5), verts=32),
         cyl('Cocktail stem', 0.04, 1.08, (3.1, 6.9, 0), mat_plain('chrome', '#d8d8de', metal=1, rough=0.2)),
         cyl('Cocktail base', 0.25, 0.03, (3.1, 6.9, 0), mat_plain('chrome', '#d8d8de', metal=1, rough=0.2), verts=32),
         cyl('Flute 1', 0.03, 0.2, (3.0, 6.85, 1.12), mat_glass('flute', '#f6e9c0', 0.02)), cyl('Flute 2', 0.03, 0.2, (3.2, 6.95, 1.12), mat_glass('flute', '#f6e9c0', 0.02))]
    room.prop('Cocktail table', T)
    return room, 'day'


# ======================================================================= Quilox
def build_quilox():
    """Inside Quilox after midnight: black stone and gold, the LED wall, the DJ booth and the bottles going past with
    sparklers."""
    night(world='#140f1c')
    FY = 8.2
    room = make_room('sl-lagos-quilox', seam_for(FY))
    floor = plane('Floor', (20, 14), (0, FY - 5, 0), mat_marble('quilox-floor', '#1a181e', '#3a3540', scale=2.0, rough=0.15))
    room.floor_catcher(floor)
    stone = mat_plain('black-stone', '#26212c', rough=0.35, coat=0.4)
    box('Back wall', (20, 0.3, 4.4), (0, FY + 0.15, 0), stone)
    box('Ceiling', (20, 10, 0.2), (0, FY - 4, 4.4), mat_plain('ceil', '#0e0d12'))
    gold = mat_plain('gold', '#d8b04c', metal=1.0, rough=0.25)
    for k in range(21):
        box(f'Gold fin {k}', (0.06, 0.12, 4.2), (-9.6 + k * 0.96, FY - 0.05, 0.1), gold)
    def wall(im, d):
        for y in range(0, 600, 4):
            t = y / 600
            d.line((0, y, 1600, y), fill=(int(120 + 100 * t), int(30 + 40 * t), int(160 - 60 * t)))
        f = font(220)
        tw = d.textlength('QUILOX', font=f)
        d.text(((1600 - tw) / 2, 160), 'QUILOX', font=f, fill='#f6d27a')
    panel('LED wall', (6.4, 2.4), (0, FY - 0.1, 1.5), tex('lg-quilox-wall', 1600, 600, wall), glow=3.0, rough=1.0)
    led_strip('Gold LED top', -9.5, 9.5, FY - 0.1, 4.2, '#ffcf6a', 16, 160)
    for k, c in enumerate(('#c86bff', '#ff4fb0', '#ffcf6a', '#4fd8ff')):
        spot_light(f'Club spot {k}', (-6 + k * 4, FY - 2.5, 4.2), 600, hexrgb(c), 20, 0.5, rot=(25, 0, (-1) ** k * 10))
    area_light('Dance floor fill', (0, 3, 4.0), (8, 4), 420, hexrgb('#c79aff'))
    area_light('Front fill', (0, 1.0, 2.6), (6, 2), 520, hexrgb('#ffd8ec'), rot=(80, 0, 0))
    area_light('Wall wash', (0, FY - 1.2, 4.2), (12, 1), 380, hexrgb('#ffcf8a'), rot=(30, 0, 0))
    cutout('bayo-promoter', -1.8, FY - 1.6, h=1.78, shade=1.0)
    cutout('dj-kemi', 1.6, FY - 1.8, h=1.68, shade=1.0, flip=True, pose='hips')
    cutout('ada-vlogs', 4.8, FY - 1.2, h=1.66, shade=0.8)
    # ---- props: the VIP banquette (left) and the DJ booth (right)
    velvet = mat_textured('velvet', '#3a0f2a', '#2a0a1e', 30, 0.7, bump=0.1, sheen=1.0)
    V = [box('Banquette seat', (2.2, 0.8, 0.45), (-3.0, 5.8, 0), velvet, bev=0.08), box('Banquette back', (2.2, 0.25, 0.7), (-3.0, 6.15, 0.45), velvet, bev=0.08),
         cyl('VIP table', 0.4, 0.5, (-2.6, 5.0, 0), mat_plain('gold', '#d8b04c', metal=1.0, rough=0.25), verts=32)]
    for k in range(3):
        V.append(cyl(f'Bottle {k}', 0.045, 0.32, (-2.75 + k * 0.15, 5.0, 0.5), mat_glass('bottle', '#2a3a2a', 0.05)))
    V.append(cyl('Sparkler', 0.01, 0.25, (-2.45, 4.95, 0.82), lit('sparkler', '#fff2c8', 30)))
    V.append(point_light('Sparkler glow', (-2.45, 4.9, 1.1), 40, hexrgb('#ffe2a0'), 0.1))
    room.prop('VIP banquette', V)
    D = [box('DJ booth', (1.8, 0.7, 1.1), (2.9, 5.8, 0), mat_plain('booth', '#1d1b22', rough=0.4), bev=0.03),
         box('Booth gold', (1.82, 0.02, 0.12), (2.9, 5.44, 0.9), gold),
         box('Decks', (1.4, 0.5, 0.06), (2.9, 5.85, 1.1), mat_plain('decks', '#0d0d10', rough=0.3))]
    for k in range(2):
        D.append(cyl(f'Platter {k}', 0.16, 0.02, (2.55 + k * 0.7, 5.85, 1.16), mat_plain('platter', '#2a2a30', metal=0.6, rough=0.3), verts=32))
    D.append(box('Booth glow', (1.6, 0.02, 0.05), (2.9, 5.44, 0.2), lit('booth-led', '#c86bff', 14)))
    room.prop('DJ booth', D)
    return room, 'night'


# ======================================================================= Eko Convention Centre
def build_eko():
    """The Eko Convention Centre's hall on a December night: the stage, the screens, the crowd's phones up and the
    hall's name over the proscenium."""
    night(world='#120e22')
    FY = 11.0
    room = make_room('sl-lagos-eko', seam_for(FY))
    floor = plane('Floor', (30, 24), (0, FY - 8, 0), mat_plain('hall-floor', '#2a2630', rough=0.6))
    room.floor_catcher(floor)
    box('Stage', (14, 3, 1.1), (0, FY + 1.5, 0), mat_plain('stage', '#141218', rough=0.5))
    box('Proscenium', (18, 0.4, 7.5), (0, FY + 3.2, 0), mat_plain('pros', '#2e2638', rough=0.5))
    def screen(im, d):
        for y in range(0, 700, 3):
            t = y / 700
            d.line((0, y, 2000, y), fill=(int(15 + 30 * t), int(138 - 60 * t), int(74 + 40 * t)))
        f = font(150)
        for txt, yy, c in (('DETTY DECEMBER', 170, '#ffffff'), ('LIVE IN LAGOS', 380, '#f2c230')):
            tw = d.textlength(txt, font=f if yy < 300 else font(110))
            d.text(((2000 - tw) / 2, yy), txt, font=f if yy < 300 else font(110), fill=c)
    panel('Main screen', (8, 2.8), (0, FY + 2.9, 1.5), tex('lg-eko-screen', 2000, 700, screen), glow=2.4, rough=1.0)
    box('Name band', (9, 0.2, 0.6), (0, FY + 2.95, 4.45), mat_plain('band', '#c9a227', metal=0.6, rough=0.3))
    channel_letters('Hall letters', 'EKO CONVENTION CENTRE', (0, FY + 2.82, 4.57), 0.36, '#1a1620', font='caps', glow=0.0)
    for k in range(8):
        spot_light(f'Stage beam {k}', (-7 + k * 2, FY + 2.5, 7), 900, hexrgb(['#c86bff', '#4fd8ff', '#ffcf6a', '#ff4fb0'][k % 4]), 14, 0.4, rot=(-15, (-1) ** k * 12, 0))
    area_light('Stage wash', (0, FY - 1, 6), (12, 3), 1600, hexrgb('#ffe2c0'), rot=(40, 0, 0))
    area_light('House lights', (0, 4, 6), (14, 6), 500, hexrgb('#b9a0ff'))
    area_light('Front fill', (0, 1.0, 2.6), (6, 2), 220, hexrgb('#ffe6f0'), rot=(80, 0, 0))
    # the crowd's raised phones between you and the stage
    rnd = random.Random(9)
    cutout('ayo-dele', -2.8, FY + 1.4, h=1.8, z=1.1)
    cutout('temi-blue', 3.6, FY - 2.6, h=1.7, shade=0.8, flip=True)
    cutout('bayo-promoter', -4.6, FY - 2.8, h=1.78, shade=0.8)
    # ---- props: the speaker stack (left) and the front barrier with a camera (right)
    spk = mat_plain('speaker', '#121214', rough=0.5)
    S = []
    for k in range(3):
        S.append(box(f'Speaker {k}', (1.1, 0.8, 0.75), (-3.3, 7.2, k * 0.78), spk, bev=0.02))
        S.append(cyl(f'Cone {k}', 0.26, 0.02, (-3.3, 6.79, k * 0.78 + 0.38), mat_plain('cone', '#2a2a30', rough=0.4), rot=(90, 0, 0), verts=32))
    room.prop('Speaker stack', S)
    barrier = mat_plain('barrier', '#9aa0a6', metal=0.7, rough=0.35)
    Bv = [box('Barrier top', (2.4, 0.06, 0.06), (3.0, 7.4, 1.04), barrier), box('Barrier foot', (2.4, 0.5, 0.05), (3.0, 7.4, 0), barrier)]
    for k in range(9):
        Bv.append(rod(f'Barrier bar {k}', (1.9 + k * 0.27, 7.38, 0.1), (1.9 + k * 0.27, 7.38, 1.05), 0.012, barrier))
    Bv += camera_rig('Hall cam', 3.7, 6.8, h=1.7, rot=15)
    room.prop('Barrier and camera', Bv)
    return room, 'night'


# ======================================================================= Landmark Beach
def build_beach():
    """Landmark Beach at golden hour: thatched cabanas, the beach bar, the boardwalk and the Atlantic coming in hard."""
    day(gold=True)
    FY = 9.0
    room = make_room('sl-lagos-beach', seam_for(FY))
    floor = plane('Floor', (60, 40), (0, 14, 0), mat_textured('sand', '#ead2a0', '#dcc290', 20, 0.95, bump=0.25))
    room.floor_catcher(floor)
    plane('Atlantic', (400, 200), (0, FY + 110, -0.05), mat_water('atlantic', deep='#2a7a9a', wave_scale=6.0))
    for k in range(4):
        box(f'Surf {k}', (60, 0.6, 0.02), (0, FY + 9 + k * 4, 0.0), mat_plain('surf', '#f4f4ef', rough=0.6))
    thatch = mat_textured('thatch', '#c2a26a', '#9a7a48', 30, 0.95, bump=0.5)
    wood = mat_wood('cabana-wood', '#a77a4e', '#6b4a2a')
    for k, x in enumerate((-10, -6, -2, 9)):
        for sx in (-0.8, 0.8):
            for sy in (-0.8, 0.8):
                rod(f'Cabana post {k} {sx} {sy}', (x + sx, FY + 2 + sy, 0), (x + sx, FY + 2 + sy, 2.2), 0.06, wood)
        cyl(f'Cabana roof {k}', 1.6, 1.0, (x, FY + 2, 2.2), thatch, r2=0.05, verts=8)
    box('Beach bar', (4.0, 1.6, 1.1), (3.6, FY + 0.4, 0), wood)
    box('Beach bar roof', (4.8, 2.6, 0.12), (3.6, FY + 0.5, 2.8), thatch)
    for sx in (-2.1, 2.1):
        rod(f'Bar post {sx}', (3.6 + sx, FY - 0.6, 0), (3.6 + sx, FY - 0.6, 2.8), 0.07, wood)
    box('Bar sign', (3.2, 0.1, 0.5), (3.6, FY - 0.65, 2.22), mat_plain('sign-teal', '#1aa6b7', rough=0.5))
    channel_letters('Beach letters', 'LANDMARK BEACH', (3.6, FY - 0.72, 2.34), 0.25, '#ffffff', font='caps', glow=0.1)
    for k, x in enumerate((-12, -4, 3, 11)):
        palm(f'Beach palm {k}', x, FY + 3 + k % 2, h=7 + k % 3, lean=(0.6 * (-1) ** k, 0.2), seed=70 + k, dark=False)
    cutout('zainab-date', -1.8, FY - 0.4, h=1.68)
    cutout('dayo-date', 2.2, FY - 0.2, h=1.8, flip=True, pose='hips')
    # ---- props: a lounger under an umbrella (left) and a cooler with coconuts (right)
    U = [box('Lounger', (1.9, 0.65, 0.08), (-3.0, 6.8, 0.32), mat_plain('lounger', '#f4efe6', rough=0.6), bev=0.02),
         box('Lounger back', (0.7, 0.65, 0.06), (-3.8, 6.8, 0.55), mat_plain('lounger', '#f4efe6', rough=0.6), rot=(0, -35, 0)),
         rod('Umbrella pole', (-2.6, 7.2, 0), (-2.6, 7.2, 2.4), 0.025, mat_plain('pole', '#ddd')),
         cyl('Umbrella', 1.3, 0.45, (-2.6, 7.2, 2.3), mat_plain('umb-yellow', '#f2b705', rough=0.6), verts=8, r2=0.05)]
    for sx in (-0.8, 0.8):
        U.append(box(f'Lounger leg {sx}', (0.05, 0.6, 0.32), (-3.0 + sx, 6.8, 0), mat_plain('leg', '#a77a4e')))
    room.prop('Lounger', U)
    Cn = cooler('Beach cooler', 3.0, 6.9, '#1aa6b7')
    for k in range(3):
        Cn.append(sphere(f'Coconut {k}', 0.13, (2.8 + k * 0.2, 6.9, 0.55), mat_textured('coconut', '#6b8a3a', '#4a6a2a', 10, 0.7), segs=16))
    room.prop('Cooler and coconuts', Cn)
    return room, 'golden'


# ======================================================================= Eko Atlantic
def build_atlantic():
    """The promenade on Eko Atlantic: new glass towers, palms in planters, the sea wall and the Atlantic. Video crews
    shoot here every week."""
    day()
    FY = 9.6
    room = make_room('sl-lagos-atlantic', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_tiles('promenade', '#e2dcd0', '#d6cfc2', '#bdb5a8', size=0.9, rough=0.5, coat=0.08, bump=0.08))
    room.floor_catcher(floor)
    glass = mat_glass('tower-glass', '#bcdced', 0.04)
    for k, (x, w, h) in enumerate(((-9, 5, 40), (-3, 4.4, 55), (4, 6, 32), (10, 5, 46))):
        box(f'Tower {k}', (w, w, h), (x, FY + 14 + k % 2 * 4, 0), mat_plain(f'tower-{k}', ['#a9c8dc', '#b9d4e4', '#9dbdd2', '#c3d9e6'][k], rough=0.15, metal=0.4, coat=0.8))
        for f in range(int(h / 3)):
            box(f'Tower {k} floor {f}', (w + 0.05, w + 0.05, 0.12), (x, FY + 14 + k % 2 * 4, f * 3), mat_plain('slab', '#eef3f5', rough=0.6))
    box('Sea wall', (40, 1, 0.9), (0, FY + 2.0, 0), mat_textured('seawall', '#c9c6be', '#b9b6ae', 6, 0.9, bump=0.3))
    plane('Sea', (300, 80), (0, FY + 3, -0.6), mat_water('sea-eko', deep='#2a8aaa'))
    for k, x in enumerate((-7, -1, 5)):
        cyl(f'Planter {k}', 0.6, 0.6, (x, FY + 0.8, 0), mat_plain('planter', '#e8e4dc'), verts=24)
        palm(f'Promenade palm {k}', x, FY + 0.8, h=5.5, lean=(0.3, 0), seed=80 + k, dark=False, scale=0.8)
    box('Letters plinth', (7.6, 0.6, 0.5), (0.2, FY + 0.6, 0), mat_plain('plinth', '#f2efe8', rough=0.6))
    channel_letters('Eko letters', 'EKO', (-2.5, FY + 0.28, 0.52), 0.9, '#f2b705', font='caps', glow=0.0)
    channel_letters('Atlantic letters', 'ATLANTIC', (1.4, FY + 0.28, 0.52), 0.9, '#1aa6b7', font='caps', glow=0.0)
    cutout('temi-blue', -4.3, FY - 0.6, h=1.7)
    cutout('ayo-dele', 4.4, FY - 0.4, h=1.8, flip=True, pose='hips')
    # ---- props: a bench (left) and the director's camera on a slider (right)
    B = [box('Promenade bench', (2.0, 0.5, 0.08), (-3.0, 7.0, 0.45), mat_wood('bench-teak', '#a77a4e', '#6b4a2a'), bev=0.02),
         box('Bench base', (1.6, 0.4, 0.45), (-3.0, 7.0, 0), mat_plain('bench-stone', '#d6d0c4', rough=0.7))]
    room.prop('Bench', B)
    Sl = [box('Slider rail', (1.4, 0.12, 0.06), (3.0, 6.9, 0.9), mat_plain('rail', '#c9ccd2', metal=0.8, rough=0.3))]
    for sx in (-0.6, 0.6):
        Sl.append(rod(f'Slider leg {sx}', (3.0 + sx, 6.9, 0.9), (3.0 + sx * 1.2, 6.9, 0), 0.02, mat_plain('cam-black', '#141416')))
    Sl.append(box('Cinema camera', (0.26, 0.4, 0.24), (2.8, 6.9, 1.05), mat_plain('cam-black', '#141416', rough=0.4), bev=0.02))
    Sl.append(cyl('Cinema lens', 0.08, 0.26, (2.8, 6.62, 1.15), mat_plain('lens', '#222', rough=0.2, coat=1), rot=(90, 0, 0)))
    room.prop('Camera slider', Sl)
    return room, 'day'


# ======================================================================= Admiralty Way
def build_admiralty():
    """Admiralty Way at dusk: grills, lounges and cafés with their signs coming on, string lights over the pavement and
    the suya man's smoke drifting across."""
    day()
    FY = 8.8
    room = make_room('sl-lagos-admiralty', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_tiles('adm-paving', '#c9bfb0', '#bdb3a4', '#9a9286', size=0.5, rough=0.7, bump=0.12, coat=0.05))
    room.floor_catcher(floor)
    fronts = [('#f3ecdf', '#d9534f', 'SUYA SPOT'), ('#e9dccb', '#2f9e6b', 'CAFÉ NEO'), ('#f6efe6', '#c9a227', 'THE GRILL HOUSE'), ('#dfe6e2', '#2f6fb0', 'LOUNGE 14')]
    for k, (wall, acc, name) in enumerate(fronts):
        x = -6.3 + k * 4.2
        box(f'Shop {k}', (4.1, 0.4, 4.6), (x, FY + 0.2, 0), mat_stucco(f'adm-wall-{k}', wall, wall))
        box(f'Shop {k} inside', (3.0, 0.03, 2.1), (x, FY - 0.02, 0.1), lit(f'adm-glow-{k}', '#efc08a', 0.85))
        for j in (-1.5, -0.5, 0.5, 1.5):
            box(f'Shop {k} mullion {j}', (0.05, 0.08, 2.1), (x + j, FY - 0.04, 0.1), mat_plain('adm-frame', '#2a2622', metal=0.5))
        box(f'Shop {k} kick', (3.0, 0.08, 0.3), (x, FY - 0.04, 0.0), mat_plain('adm-frame', '#2a2622', metal=0.5))
        box(f'Awning {k}', (3.6, 0.9, 0.06), (x, FY - 0.42, 2.4), mat_plain(f'aw-{k}', acc, rough=0.7), rot=(-12, 0, 0))
        box(f'Sign {k}', (3.0, 0.08, 0.5), (x, FY - 0.04, 2.95), mat_plain('sign-dark', '#1d1f24', rough=0.6))
        neon_text(f'Sign {k} neon', name, (x, FY - 0.1, 3.05), 0.22, acc if k != 2 else '#ffcf6a', 'caps', light=30, strength=16)
        point_light(f'Shop {k} spill', (x, FY - 1.0, 1.4), 160, hexrgb('#ffcf9a'), 0.6)
    bulbs = lit('bulb', '#ffd59a', 14)
    for k in range(26):
        x = -9 + k * 0.72
        sphere(f'String bulb {k}', 0.04, (x, FY - 1.6, 2.95 - 0.2 * math.sin(math.pi * (k % 7) / 6)), bulbs)
    point_light('String glow L', (-4, FY - 1.8, 3.0), 80, hexrgb('#ffd59a'), 0.5)
    point_light('String glow R', (4, FY - 1.8, 3.0), 80, hexrgb('#ffd59a'), 0.5)
    for k, x in enumerate((-11, 10)):
        palm(f'Adm palm {k}', x, FY + 2, h=7, lean=(0.4 * (-1) ** k, 0), seed=90 + k, dark=True)
    cutout('mallam-suya', -2.4, FY - 0.8, h=1.74)
    cutout('ada-vlogs', 2.0, FY - 1.0, h=1.66, flip=True, pose='hips')
    cutout('kunle-irl', 5.4, FY - 0.6, h=1.78)
    # ---- props: the suya grill (left) and a table with plastic chairs (right)
    G = [box('Grill box', (1.4, 0.6, 0.8), (-3.0, 6.9, 0), mat_plain('grill', '#2a2a2e', metal=0.5, rough=0.5), bev=0.02),
         box('Grill coals', (1.3, 0.5, 0.03), (-3.0, 6.9, 0.8), lit('coals', '#ff6a2a', 6)),
         point_light('Coal glow', (-3.0, 6.9, 1.0), 60, hexrgb('#ff7a3a'), 0.3)]
    for k in range(7):
        G.append(rod(f'Skewer {k}', (-3.6 + k * 0.2, 6.75, 0.86), (-3.6 + k * 0.2, 7.05, 0.86), 0.006, mat_plain('skewer', '#c9a26a')))
        G.append(box(f'Suya {k}', (0.06, 0.2, 0.04), (-3.6 + k * 0.2, 6.9, 0.87), mat_textured('suya', '#7a3a1a', '#4a2010', 30, 0.8)))
    room.prop('Suya grill', G)
    T = [box('Table', (1.0, 0.8, 0.04), (3.0, 6.9, 0.74), mat_plain('table', '#f4efe6', rough=0.4)),
         cyl('Table leg', 0.05, 0.74, (3.0, 6.9, 0), mat_plain('leg', '#2a2d33', metal=0.6))]
    T += plastic_chair('Chair a', 2.3, 7.1, '#e9e4da', 20) + plastic_chair('Chair b', 3.7, 7.1, '#e9e4da', -20)
    T.append(cyl('Malt bottle', 0.035, 0.24, (2.9, 6.85, 0.78), mat_glass('malt', '#3a1a0a', 0.05)))
    room.prop('Table and chairs', T)
    return room, 'dusk'


# ======================================================================= Nike Art Gallery
def build_nike():
    """Inside Nike Art Gallery: ochre walls hung floor to ceiling with paintings, adire indigo cloths, carved figures on
    plinths, and light from the high windows."""
    day()
    FY = 7.6
    room = make_room('sl-lagos-nike', seam_for(FY))
    floor = plane('Floor', (18, 12), (0, FY - 5, 0), mat_tiles('nike-floor', '#b98a5a', '#a87a4c', '#8a6038', size=0.6, rough=0.4, coat=0.3, bump=0.05))
    room.floor_catcher(floor)
    ochre = mat_plain('nike-ochre', '#d9a441', rough=0.85)
    box('Back wall', (18, 0.3, 4.6), (0, FY + 0.15, 0), ochre)
    box('Ceiling', (18, 10, 0.2), (0, FY - 4, 4.6), mat_plain('ceiling', '#efe6d4'))
    rnd = random.Random(14)

    def painting(i):
        w, h = rnd.choice([(600, 450), (450, 600), (500, 500)])
        pal = rnd.sample(['#e04e2f', '#f2b705', '#2f3f7a', '#0f8a4a', '#1a1a1a', '#f4efe6', '#8a5cd6', '#c4643f', '#1aa6b7'], 5)

        def draw(im, d):
            d.rectangle((0, 0, w, h), fill=pal[0])
            for k in range(12):
                x, y, r = rnd.randint(0, w), rnd.randint(0, h), rnd.randint(20, 120)
                d.ellipse((x - r, y - r, x + r, y + r), fill=rnd.choice(pal[1:]))
            for k in range(3):   # figures: tall heads and bodies, like the gallery's market scenes
                cx = rnd.randint(60, w - 60)
                d.ellipse((cx - 30, h * .25, cx + 30, h * .25 + 60), fill=pal[4])
                d.rectangle((cx - 40, h * .25 + 60, cx + 40, h * .9), fill=rnd.choice(pal[1:4]))
        return tex(f'lg-nike-art-{i}', w, h, draw), w / 500, h / 500
    i = 0
    for row, z in enumerate((0.55, 1.72)):
        x = -5.2
        while x < 5.2:
            p, sw, sh = painting(i)
            w, h = 0.85 * sw, 0.85 * sh
            if x + w > 5.2:
                break
            box(f'Frame {i}', (w + 0.08, 0.04, h + 0.08), (x + w / 2, FY - 0.02, z - 0.04), mat_plain('frame-wood', '#3a2414', rough=0.6))
            panel(f'Painting {i}', (w, h), (x + w / 2, FY - 0.05, z), p, glow=0.0, rough=0.8)
            x += w + 0.25
            i += 1
    adire = (GL.tex('lg-adire', 512, 1024, lambda im, d: [d.rectangle((0, 0, 512, 1024), fill='#2f3f7a')] + [d.ellipse((x - 30, y - 30, x + 30, y + 30), outline='#e9e2d0', width=6) for y in range(64, 1024, 128) for x in range(64, 512, 128)] + [d.line((0, y, 512, y + 64), fill='#e9e2d0', width=4) for y in range(0, 1024, 128)]))
    for k, x in enumerate((-4.0, 4.0)):
        panel(f'Adire {k}', (1.0, 2.0), (x, FY - 0.5, 0.75), adire, glow=0.0, rough=0.85)
        rod(f'Adire rod {k}', (x - 0.6, FY - 0.5, 2.78), (x + 0.6, FY - 0.5, 2.78), 0.02, mat_plain('rod', '#3a2414'))
    box('Gallery sign', (3.6, 0.06, 0.42), (0, FY - 0.03, 2.95), mat_plain('sign-dark', '#1d1f24', rough=0.6))
    channel_letters('Gallery letters', 'NIKE ART GALLERY', (0, FY - 0.08, 3.05), 0.22, '#d9a441', font='caps', glow=0.1)
    area_light('High windows', (0, FY - 2, 4.4), (12, 4), 600, hexrgb('#fff3dc'))
    cutout('zainab-date', -2.2, FY - 1.2, h=1.68)
    cutout('ngozi-films', 2.4, FY - 1.0, h=1.68, flip=True, pose='hips')
    # ---- props: a carved figure on a plinth (left) and a gallery bench (right)
    carve = mat_wood('carving', '#5a3a1e', '#2a180a')
    F = [box('Plinth', (0.7, 0.7, 1.0), (-3.0, 6.4, 0), mat_plain('plinth', '#f4efe6', rough=0.7)),
         cyl('Figure body', 0.16, 0.9, (-3.0, 6.4, 1.0), carve, r2=0.12, verts=16),
         sphere('Figure head', 0.15, (-3.0, 6.4, 2.05), carve, scale=(0.9, 0.9, 1.3), segs=16)]
    room.prop('Carved figure', F)
    Bn = [box('Gallery bench', (1.8, 0.5, 0.45), (3.0, 6.6, 0), mat_wood('bench-dark', '#6b4a2a', '#3a2414'), bev=0.03),
          box('Bench cloth', (1.8, 0.5, 0.02), (3.0, 6.6, 0.45), fabric('lg-bench-cloth', 900, ['#2f3f7a', '#e9e2d0', '#d9a441']))]
    room.prop('Gallery bench', Bn)
    return room, 'day'


# ======================================================================= Lekki Conservation Centre
def build_canopy():
    """On the canopy walkway at the Lekki Conservation Centre: wooden boards and rope rails high in the trees, the
    forest below and the next platform ahead."""
    day()
    FY = 9.0
    room = make_room('sl-lagos-canopy', seam_for(FY))
    deck = mat_planks('walkway', '#a77a4e', '#7a5634', '#2a1c12', plank=(0.25, 1.6))
    floor = plane('Floor', (3.4, 30), (0, 12, 0), deck)
    room.floor_catcher(floor)
    plane('Forest below', (200, 200), (0, 60, -14), mat_textured('canopy-below', '#3f7f3a', '#2a5a2a', 3, 0.9, bump=0.5))
    rope = mat_plain('rope', '#c9a77a', rough=0.9)
    for side in (-1.7, 1.7):
        for k in range(16):
            y = 4 + k * 1.6
            rod(f'Rail post {side} {k}', (side, y, 0), (side, y, 1.2), 0.04, mat_plain('post', '#6b4a2a'))
        rod(f'Rope top {side}', (side, 4, 1.2), (side, 30, 1.2), 0.025, rope)
        rod(f'Rope mid {side}', (side, 4, 0.7), (side, 30, 0.7), 0.018, rope)
    box('Platform ahead', (5, 4, 0.2), (1.5, FY + 8, -0.1), deck)
    rnd = random.Random(15)
    for k in range(26):
        x = rnd.choice([-1, 1]) * rnd.uniform(3, 14)
        y = rnd.uniform(FY - 2, FY + 30)
        tree(f'Forest tree {k}', x, y, h=rnd.uniform(14, 22), r=rnd.uniform(2.5, 4), seed=100 + k, leaf=rnd.choice(['#3f7f3a', '#4a8a3e', '#356f34']))
    box('Trail sign', (1.6, 0.06, 0.6), (-2.6, FY - 1.0, 1.4), mat_plain('sign-green', GREEN, rough=0.5))
    channel_letters('Trail letters', 'CANOPY WALK', (-2.6, FY - 1.04, 1.55), 0.18, '#ffffff', font='caps', glow=0.1)
    rod('Trail sign post', (-2.6, FY - 1.0, -2), (-2.6, FY - 1.0, 1.4), 0.04, mat_plain('post', '#6b4a2a'))
    area_light('Dappled sun', (0, FY, 12), (10, 10), 400, hexrgb('#fff3dc'))
    cutout('yemi-guide', -0.6, FY + 1.0, h=1.64)
    cutout('kunle-irl', 0.9, FY + 2.6, h=1.78, flip=True)
    # ---- props: a fern (left) and the guide's rope bollard (right)
    leaf = mat_textured('fern', '#3f8a3a', '#2a6a2a', 8, 0.7, bump=0.2, sheen=0.3)
    Fn = []
    for k in range(12):
        a = k / 12 * math.tau
        Fn.append(mesh(f'Fern frond {k}', [(-3.6, 6.8, 0), (-3.6 + 1.1 * math.cos(a) - 0.12 * math.sin(a), 6.8 + 0.5 * math.sin(a), 0.9), (-3.6 + 1.1 * math.cos(a) + 0.12 * math.sin(a), 6.8 + 0.5 * math.sin(a), 0.95)], [(0, 1, 2)], leaf))
    room.prop('Fern', Fn)
    Bo = [cyl('Bollard', 0.12, 1.0, (3.4, 6.9, 0), mat_wood('bollard', '#7a5634', '#4a3220'), verts=16),
          cyl('Bollard cap', 0.14, 0.06, (3.4, 6.9, 1.0), mat_plain('cap', '#2a2d33', metal=0.6), verts=16)]
    room.prop('Bollard', Bo)
    return room, 'day'


SCENES = {'loft': build_loft, 'balogun': build_balogun, 'freedom': build_freedom, 'onikan': build_onikan, 'cms': build_cms,
          'house': build_house, 'bridge': build_bridge, 'civic': build_civic, 'quilox': build_quilox, 'eko': build_eko,
          'beach': build_beach, 'atlantic': build_atlantic, 'admiralty': build_admiralty, 'nike': build_nike, 'canopy': build_canopy}

if __name__ == '__main__':
    which = [a for a in ARGS if not a.startswith('--')] or list(SCENES)
    for name in which:
        GL.PEOPLE.clear()
        r, mode = SCENES[name]()
        if roomkit.QUICK:
            bpy.context.scene.cycles.samples = 12
        if '--check' in ARGS:
            bpy.context.scene.render.filepath = os.path.join(OUT, r.id + '-check.png')
            bpy.ops.render.render(write_still=True)
            continue
        r.render()
        post_mode = 'golden' if mode in ('golden', 'dusk') else mode
        r.export(bloom=0.3 if mode == 'night' else 0.15, post=people_post(post_mode) if GL.PEOPLE else None)
        lagos_grade(r.id, 'golden' if mode == 'dusk' else mode)
