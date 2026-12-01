"""Los Angeles kit for the city's rooms and street fronts (scripts/sl_losangeles/places.py), on top of Going Live's
Blender helpers (scripts/blender-going-live/scenes.py: the people cut-outs, rooms and panels) and streetkit/roomkit.

Each LA place is ONE scene, rendered twice:
  * the room: the Blender rooms' eye-level camera (1.4 m, 30 mm, horizon at row 440), exported as Wall, Floor and prop
    layers, with LA's people (assets/city/sl_losangeles/people, baked from the Rive rig) stood in the shell;
  * the street front: the arrival still's orthographic camera (src/classic/places/entrance-plan.ts: 1200 x 800 art
    units, pavement from row 446, kerb at 600, lane at 706, the door at x 820), tilted 30 degrees down, with the
    place's name built into the art (city fronts get no words written over them).
The facade stands at depth FY (row 446 in the front). The pavement in front of it is what the room sees; the kerb and
road (FY - 6.2 m and nearer) are only in the front, as is anything listed in FRONT_ONLY.

The look is Southern California, not Miami: dry, bright light, a pale hazy blue sky that warms to cream at the horizon,
sage and khaki hills behind the roofs, white and sand stucco, terracotta, black steel and glass, tall skinny palms.
"""
import json, math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'blender-going-live'))
import scenes as GL                      # noqa: E402  Going Live's helpers (people cut-outs, panels, rooms)
from scenes import *                     # noqa: E402,F401,F403  streetkit + roomkit
import streetkit, roomkit                # noqa: E402
import bpy                               # noqa: E402
from mathutils import Vector             # noqa: E402
from bpy_extras.object_utils import world_to_camera_view   # noqa: E402

ROOT = roomkit.ROOT
LA_OUT = os.path.join(ROOT, 'outputs', 'sl_losangeles')
FRONT_DIR = os.path.join(ROOT, 'assets', 'city', 'sl_losangeles', 'fronts')
for d in (LA_OUT, FRONT_DIR, os.path.join(LA_OUT, 'tex')):
    os.makedirs(d, exist_ok=True)
GL.NPC_POSES = os.path.join(ROOT, 'assets', 'city', 'sl_losangeles', 'people')
GL.TEX = os.path.join(LA_OUT, 'tex')
FONT_ROOT = os.path.join(ROOT, 'assets', 'fonts')
roomkit.FONTS.update({
    'bebas': os.path.join(FONT_ROOT, 'branding', 'BebasNeue-Regular.ttf'),
    'italiana': os.path.join(FONT_ROOT, 'branding', 'Italiana-Regular.ttf'),
    'allura': os.path.join(FONT_ROOT, 'branding', 'Allura-Regular.ttf'),
    'playfair': os.path.join(FONT_ROOT, 'forbes', 'PlayfairDisplay-Black.ttf'),
    'playfair-b': os.path.join(FONT_ROOT, 'forbes', 'PlayfairDisplay-Bold.ttf'),
    'caslon': os.path.join(FONT_ROOT, 'pitchfork', 'LibreCaslonDisplay-Regular.ttf'),
    'bodoni': os.path.join(FONT_ROOT, 'vice', 'ViceBodoni.ttf'),
    'dm': os.path.join(FONT_ROOT, 'going-live', 'DMSans-Bold.ttf'),
    'dmx': os.path.join(FONT_ROOT, 'going-live', 'DMSans-ExtraBold.ttf'),
    'dm-med': os.path.join(FONT_ROOT, 'going-live', 'DMSans-Medium.ttf'),
    'sans-heavy': os.path.join(FONT_ROOT, 'vice', 'ViceSansHeavy.ttf'),
    'sans-semi': os.path.join(FONT_ROOT, 'vice', 'ViceSansSemi.ttf'),
})

CAM_H, HORIZON, LENS = 1.4, 440, 30
K = 0.02                       # metres per front art unit
THETA = math.radians(30)       # the front camera's tilt
PAVE = 6.16                    # front: pavement depth, row 446 to the kerb at 600

ROOM_ONLY, FRONT_ONLY, SIGN = [], [], []


def flat(objs):
    out = []
    for o in objs if isinstance(objs, (list, tuple)) else [objs]:
        if isinstance(o, (list, tuple)):
            out += flat(o)
        elif o is not None:
            out.append(o)
    return out


def front_only(*objs):
    FRONT_ONLY.extend(flat(list(objs)))
    return objs


def room_only(*objs):
    ROOM_ONLY.extend(flat(list(objs)))
    return objs


def sign(*objs):
    """The place's name: its screen box becomes the front's sign box (people and cars keep off it)."""
    SIGN.extend(flat(list(objs)))
    return objs


# ---------------------------------------------------------------- light
SKY = {'day': [(0.0, '#F3E6D2'), (0.16, '#E2E6E4'), (0.45, '#B4CDE4'), (1.0, '#86AEDB')],
       'golden': [(0.0, '#FFD7A2'), (0.18, '#F7BE93'), (0.5, '#D3AAC0'), (1.0, '#8B97CC')],
       'dusk': [(0.0, '#FFB47C'), (0.14, '#F28F80'), (0.42, '#A274AE'), (1.0, '#3E417E')]}


def la_light(mode, samples=40):
    sc = reset(samples=samples, exposure={'day': -0.65, 'golden': -0.35, 'dusk': -0.1}[mode])
    if mode == 'day':
        world_color(hexrgb('#C4D8EA'), 1.0)
        sun_light('Sun', (50, 0, -36), 5.4, hexrgb('#FFF1DC'), 1.0)
    elif mode == 'golden':
        world_color(hexrgb('#D8BBAE'), 0.8)
        sun_light('Sun', (72, 0, -52), 5.2, hexrgb('#FFC380'), 1.2)
    else:
        world_color(hexrgb('#7B70A8'), 0.65)
        sun_light('Sun', (84, 0, -60), 1.6, hexrgb('#FF9C6E'), 2.0)
    room_only(streetkit.sky_gradient(SKY[mode], y=150, width=460, height=150, strength=1.25))
    camera(CAM_H, HORIZON, LENS)
    return sc


def hills(y=105, seed=3, x0=-260, x1=260, base='#B9A98A', dark='#8E8A6A', lo=8, hi=24):
    """The Santa Monica Mountains behind the roofs: a dusty sage-and-khaki ridge that peeks over the facades."""
    rnd = random.Random(seed)
    n = 90
    ph = [rnd.uniform(0, 6.28) for _ in range(4)]
    verts, faces = [], []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        t = i / n
        z = lo + (hi - lo) * (0.5 + 0.22 * math.sin(t * 7 + ph[0]) + 0.16 * math.sin(t * 17 + ph[1]) + 0.07 * math.sin(t * 41 + ph[2]))
        verts += [(x, y + 30, -3), (x, y + 10, z * 0.92), (x, y, -3)]
        if i:
            a, b = (i - 1) * 3, i * 3
            faces += [(a, b, b + 1, a + 1), (a + 1, b + 1, b + 2, a + 2)]
    return room_only(mesh('Hills', verts, faces, mat_textured('la-hills', base, dark, scale=0.9, rough=0.95, bump=0.3, contrast=(0.35, 0.65)), smooth=True))


def floor(FY, mat, back=0.6, name='Floor'):
    """The pavement in front of the facade, from the kerb (front) back to just under the facade."""
    y0, y1 = FY - PAVE, FY + back
    return plane(name, (90, y1 - y0), (0, (y0 + y1) / 2, 0), mat)


def street_front(FY, kerb='#D9D3C8', asphalt='#5F5C5A', lines=True):
    """The kerb and Sunset-grey road in front, seen only from the front's camera."""
    ky = FY - PAVE
    objs = [box('Kerb', (90, 0.32, 0.14), (0, ky - 0.16, -0.0), mat_plain('la-kerb', kerb, rough=0.8)),
            plane('Road', (90, 16), (0, ky - 8.3, -0.002), mat_textured('la-asphalt', asphalt, '#545150', scale=14, rough=0.9, bump=0.05))]
    if lines:
        for k in range(-9, 10):
            objs.append(plane('Lane dash', (2.4, 0.14), (k * 5.0, ky - 9.6, 0.0), mat_plain('la-lane', '#E8E2D2', rough=0.7)))
        objs.append(plane('Gutter', (90, 0.5), (0, ky - 0.55, -0.001), mat_plain('la-gutter', '#8C8780', rough=0.9)))
    front_only(objs)
    return objs


# ---------------------------------------------------------------- materials
def stucco(name, c, c2=None):
    return streetkit.mat_stucco(name, c, c2 or c)


def concrete(name='la-concrete', c='#D8D1C4', c2='#C9C1B3'):
    return mat_textured(name, c, c2, scale=3.0, rough=0.85, bump=0.05)


def glass(name='la-glass', tint='#5E7484', rough=0.06):
    return mat_plain(name, tint, rough=rough, coat=1.0, metal=0.35, spec=0.8)


def steel(name='la-steel', c='#1B1C1F'):
    return mat_plain(name, c, rough=0.45, metal=0.7)


def paint_glow(name, color, glow=1.0, rough=0.35):
    """Sign paint with a faint lit face, so letters read in daylight (streetkit.channel_letters' material)."""
    m, nt, b = roomkit._mat(name)
    b.inputs['Base Color'].default_value = col(hexrgb(color))
    b.inputs['Roughness'].default_value = rough
    if 'Emission Color' in b.inputs:
        b.inputs['Emission Color'].default_value = col(hexrgb(color))
        b.inputs['Emission Strength'].default_value = glow
    return m


def lit(name, color, strength):
    return mat_emit(name, color, strength)


# ---------------------------------------------------------------- dressing
def la_palm(name, x, y, h=12.0, seed=1, lean=(0.3, 0.0), scale=0.85):
    """A Washingtonia: the tall skinny LA fan palm, a thin grey trunk and a small dark crown up high."""
    return palm(name, x, y, h=h, lean=lean, seed=seed, fronds=13, dark=False, scale=scale)


def store(name, x0, x1, FY, h, wall, *, trim='#F4EFE6', glass_c='#3E4C56', warm=0.9, door=None, awning=None,
          label=None, label_font='dm', label_color='#1B1C1F', label_size=0.42, label_z=None, windows=True, parapet=True):
    """A low LA storefront: stucco box, parapet, plate-glass windows with a warm interior, optional awning and name."""
    w = x1 - x0
    cx = (x0 + x1) / 2
    objs = [box(f'{name} wall', (w, 0.5, h), (cx, FY + 0.25, 0), wall if not isinstance(wall, str) else stucco(f'{name}-st', wall))]
    if parapet:
        objs.append(box(f'{name} cap', (w + 0.1, 0.62, 0.16), (cx, FY + 0.25, h), mat_plain('la-trim', trim, rough=0.6)))
    if windows:
        gh = min(2.6, h * 0.55)
        objs.append(box(f'{name} glass', (w - 0.8, 0.06, gh), (cx, FY - 0.02, 0.35), glass(f'{name}-gl', glass_c)))
        objs.append(box(f'{name} inside', (w - 0.9, 0.04, gh - 0.1), (cx, FY + 0.06, 0.4), lit('la-shop-in', '#FFF1DC', warm)))
        objs.append(box(f'{name} sill', (w - 0.7, 0.14, 0.35), (cx, FY - 0.04, 0), mat_plain('la-sill', trim, rough=0.6)))
        for k in range(1, max(2, int(w / 2.4))):
            objs.append(box(f'{name} mullion {k}', (0.06, 0.1, gh), (x0 + 0.4 + (w - 0.8) * k / max(2, int(w / 2.4)), FY - 0.06, 0.35), steel()))
    if door is not None:
        objs.append(box(f'{name} door', (1.3, 0.08, 2.4), (door, FY - 0.06, 0), glass(f'{name}-door', '#2C343A')))
        objs.append(box(f'{name} door frame', (1.45, 0.06, 2.5), (door, FY - 0.03, 0), steel()))
    az = min(2.7, h * 0.6)
    if awning:
        objs.append(box(f'{name} awning', (w - 0.4, 1.2, 0.08), (cx, FY - 0.55, az), mat_plain(f'{name}-aw', awning, rough=0.7), rot=(-14, 0, 0)))
        objs.append(box(f'{name} valance', (w - 0.4, 0.04, 0.32), (cx, FY - 1.15, az - 0.28), mat_plain(f'{name}-aw', awning, rough=0.7)))
    if label:
        # the room's eye-level camera sees the wall up to about 3.8 m, so names sit just above the awning
        z = label_z if label_z is not None else min(h - 0.5, 3.4)
        objs.append(text(f'{name} label', label, (cx, FY - 0.03, z), label_size, mat_plain('la-label-' + label_color, label_color, rough=0.5), label_font, extrude=0.03))
    return objs


def fill_block(FY, x0, x1, seed=1, skip=()):
    """Neighbouring LA low-rise between x0 and x1 (for the front's wide view), avoiding the spans in skip."""
    rnd = random.Random(seed)
    WALLS = ['#EFE6D6', '#E7D3BC', '#D9C6AE', '#F3EEE6', '#C9B9A3', '#E3C9B4', '#D4D9D6']
    AWN = ['#2F4A3E', '#7A2E2A', '#1F2A3A', '#C8A24A', None, None]
    objs, x = [], x0
    while x < x1 - 0.5:
        w = min(rnd.uniform(4.5, 7.5), x1 - x)
        if any(a < x + w and x < b for a, b in skip):
            x += 0.5
            continue
        h = rnd.uniform(4.2, 7.5)
        objs += store(f'Block {x:.0f}', x, x + w, FY + rnd.uniform(0.0, 0.5), h, WALLS[rnd.randrange(len(WALLS))],
                      awning=AWN[rnd.randrange(len(AWN))], door=x + w * rnd.uniform(0.25, 0.75))
        if h > 6 and rnd.random() < 0.6:
            for k in range(int(w / 1.6)):
                objs.append(box(f'Block {x:.0f} upper {k}', (0.9, 0.06, 1.2), (x + 0.9 + k * 1.6, FY - 0.02, h - 2.2), glass('la-upper', '#55646E')))
        x += w
    return objs


def bench(name, x, y, rot=0, wood='#9A7A55'):
    m = mat_planks('la-bench', wood, '#6F5538', '#3A2C20', plank=(2.0, 0.09), rough=0.7, coat=0.1)
    s = steel('la-bench-leg', '#2B2C2F')
    return [box(f'{name} seat', (1.7, 0.46, 0.06), (x, y, 0.44), m), box(f'{name} back', (1.7, 0.06, 0.42), (x, y + 0.22, 0.56), m),
            box(f'{name} leg L', (0.06, 0.5, 0.44), (x - 0.75, y, 0), s), box(f'{name} leg R', (0.06, 0.5, 0.44), (x + 0.75, y, 0), s)]


def planter(name, x, y, w=1.0, h=0.7, c='#2B2C2F', leaf='#4E6A3E', tall=1.1):
    objs = [box(f'{name} pot', (w, w, h), (x, y, 0), mat_plain(f'la-pot-{c}', c, rough=0.6))]
    objs.append(sphere(f'{name} shrub', w * 0.55, (x, y, h + tall * 0.45), mat_textured('la-shrub', leaf, '#3A5230', scale=12, rough=0.9, bump=0.4), scale=(1, 1, tall)))
    return objs


def cafe_table(name, x, y, chairs=2, top='#F4EFE6', frame='#1F1F22'):
    s = steel(f'la-cafe-{frame}', frame)
    objs = [cyl(f'{name} top', 0.36, 0.04, (x, y, 0.74), mat_plain('la-table-top', top, rough=0.4)),
            cyl(f'{name} post', 0.03, 0.74, (x, y, 0), s), cyl(f'{name} foot', 0.22, 0.03, (x, y, 0), s)]
    for k in range(chairs):
        dx = -0.6 if k == 0 else 0.6
        objs += [box(f'{name} chair {k}', (0.42, 0.42, 0.04), (x + dx, y, 0.45), s),
                 box(f'{name} chair back {k}', (0.04 if True else 0.42, 0.42, 0.45), (x + dx + (-0.2 if dx < 0 else 0.2), y, 0.47), s)]
        for lx in (-0.18, 0.18):
            objs.append(box(f'{name} chair leg {k}{lx}', (0.03, 0.03, 0.45), (x + dx + lx, y, 0), s))
    return objs


def umbrella(name, x, y, c='#F4EFE6', h=2.4, r=1.2):
    return [cyl(f'{name} pole', 0.025, h, (x, y, 0), steel()),
            cyl(f'{name} canopy', r, 0.35, (x, y, h - 0.25), mat_plain(f'la-umb-{c}', c, rough=0.8), r2=0.05, verts=8)]


def street_sign(name, x, y, words, color='#1E6B3A', h=3.0, size=0.2):
    """An LA street-name blade on a pole: white letters on the city's green."""
    objs = [cyl(f'{name} pole', 0.04, h + 0.3, (x, y, 0), steel('la-pole', '#6B6D70'))]
    tw = max(1.0, len(words) * size * 0.62 + 0.3)
    objs.append(box(f'{name} blade', (tw, 0.03, size * 1.7), (x, y - 0.06, h), mat_plain(f'la-blade-{color}', color, rough=0.4)))
    objs.append(text(f'{name} words', words, (x, y - 0.085, h + size * 0.85), size, mat_plain('la-blade-ink', '#F4F2EC', rough=0.4), 'dm', extrude=0.004))
    return objs


def arc_text(name, body, cx, y, cz, radius, size, mat, font='bebas', span=None, extrude=0.03):
    """Letters set one by one along an arch (centre cx, cz; radius): each letter upright to the curve."""
    objs = []
    span = span or len(body) * size * 0.58 / radius
    n = len(body)
    for i, ch in enumerate(body):
        if ch == ' ':
            continue
        a = -span / 2 + span * (i + 0.5) / n
        x, z = cx + radius * math.sin(a), cz + radius * math.cos(a)
        objs.append(text(f'{name} {i}', ch, (x, y, z), size, mat, font, extrude=extrude, rot=(90, math.degrees(a), 0)))
    return objs


def ring(name, loc, r, tube, mat, axis='Y', verts=96):
    """A torus-like bent tube (a curve circle with a bevel), facing the camera when axis='Y'."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = tube
    cu.bevel_resolution = 3
    sp = cu.splines.new('POLY')
    sp.points.add(verts - 1)
    for i in range(verts):
        a = 2 * math.pi * i / verts
        sp.points[i].co = (r * math.cos(a), 0, r * math.sin(a), 1) if axis == 'Y' else (r * math.cos(a), r * math.sin(a), 0, 1)
    sp.use_cyclic_u = True
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.data.materials.append(mat)
    return o


def tube_path(name, pts, r, mat, closed=False):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = r
    cu.bevel_resolution = 2
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (p[0], p[1], p[2], 1)
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def suv(name, x, y, color='#1B1C1F', facing=1):
    """A black LA SUV, side-on: the valet line, the creator's ride."""
    objs = streetkit.car(name, x, y, color=color, length=4.9, facing=facing, chrome=False)
    return objs


def ring_light(name, x, y, h=1.7):
    s = steel('la-tripod', '#202124')
    objs = [rod(f'{name} leg {k}', (x, y, h - 0.2), (x + 0.35 * math.cos(k * 2.1), y + 0.35 * math.sin(k * 2.1), 0), 0.015, s) for k in range(3)]
    objs.append(rod(f'{name} mast', (x, y, h - 0.2), (x, y, h), 0.018, s))
    objs.append(ring(f'{name} ring', (x, y - 0.02, h + 0.24), 0.24, 0.035, lit('la-ringlight', '#FFF8EE', 6)))
    objs.append(box(f'{name} phone', (0.08, 0.01, 0.15), (x, y - 0.04, h + 0.17), mat_plain('la-phone', '#111', rough=0.2)))
    return objs


def tripod_cam(name, x, y, h=1.5):
    s = steel('la-tripod', '#202124')
    objs = [rod(f'{name} leg {k}', (x, y, h - 0.15), (x + 0.4 * math.cos(k * 2.1 + 0.4), y + 0.4 * math.sin(k * 2.1 + 0.4), 0), 0.015, s) for k in range(3)]
    objs.append(box(f'{name} body', (0.22, 0.32, 0.18), (x, y, h - 0.12), mat_plain('la-cam', '#151517', rough=0.4)))
    objs.append(cyl(f'{name} lens', 0.06, 0.16, (x, y - 0.16, h - 0.03), mat_plain('la-lens', '#0B0B0C', rough=0.2), rot=(90, 0, 0)))
    return objs


# ---------------------------------------------------------------- the grade
def la_grade_image(im, mode, y0=0, horizon=HORIZON, haze_band=260.0):
    """LA's dry grade: warm highlights, a faint teal in the shadows, and the golden smog haze along the horizon."""
    import numpy as np
    from PIL import Image
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    rgb = a[..., :3]
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    teal = np.array(hexrgb('#5F8A94')) ** (1 / 2.2)
    warm = np.array({'day': (1.0, 0.97, 0.9), 'golden': (1.0, 0.9, 0.76), 'dusk': (1.0, 0.86, 0.8)}[mode])
    haze = np.array({'day': (0.97, 0.93, 0.86), 'golden': (1.0, 0.85, 0.66), 'dusk': (0.98, 0.72, 0.62)}[mode])
    amt = {'day': 0.1, 'golden': 0.12, 'dusk': 0.1}[mode]
    sh = np.clip(1 - lum * 2.4, 0, 1)[..., None]
    rgb = rgb * (1 - 0.14 * sh) + teal * 0.14 * sh * np.maximum(rgb.mean(-1, keepdims=True) + 0.12, 0.12)
    hi = np.clip((lum - 0.55) * 2, 0, 1)[..., None]
    rgb = rgb * (1 - 0.22 * hi) + (rgb * warm) * 0.22 * hi
    rgb = rgb * 0.95 + 0.03
    if horizon is not None:
        ys = np.arange(y0, y0 + a.shape[0], dtype=np.float32)
        band = np.exp(-((ys - horizon) / haze_band) ** 2)[:, None, None]
        rgb = rgb * (1 - amt * band) + haze * amt * band
    a[..., :3] = np.clip(rgb, 0, 1)
    out = Image.fromarray((a * 255).astype(np.uint8), 'RGBA')
    return out if im.mode == 'RGBA' else out.convert(im.mode)


def la_grade_room(room_id, mode):
    from PIL import Image
    out = os.path.join(ROOT, 'assets', 'scene', 'locations', room_id)
    meta = json.load(open(os.path.join(LA_OUT, room_id + '.json')))
    for e in meta:
        p = os.path.join(out, e['file'])
        im = Image.open(p)
        la_grade_image(im, mode, y0=e['y']).save(p, optimize=True)
    prev = os.path.join(LA_OUT, room_id + '.jpg')
    if os.path.exists(prev):
        la_grade_image(Image.open(prev), mode).save(prev, quality=90)


# ---------------------------------------------------------------- the front
def sky_card(mode, cx, FY, dist):
    """Front only: a gradient card square to the camera, `dist` metres behind the facade base along the view."""
    d = Vector((0, math.cos(THETA), -math.sin(THETA)))
    u = Vector((0, math.sin(THETA), math.cos(THETA)))
    target = Vector((cx, FY, 0)) + u * (46 * K)
    c = target + d * dist
    m = bpy.data.materials.new('la-front-sky')
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = 0.0      # card centre = art row 400
    mr.inputs['From Max'].default_value = 8.0      # art top
    nt.links.new(sep.outputs['Y'], mr.inputs['Value'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    stops = SKY[mode]
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], col(hexrgb(stops[0][1]))
    els[1].position, els[1].color = stops[-1][0], col(hexrgb(stops[-1][1]))
    for p, cc in stops[1:-1]:
        els.new(p).color = col(hexrgb(cc))
    nt.links.new(mr.outputs['Result'], ramp.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Strength'].default_value = 1.0
    nt.links.new(ramp.outputs['Color'], e.inputs['Color'])
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs[0])
    p = plane('Front sky', (80, 60), tuple(c), m, rot=(60, 0, 0))
    p.visible_diffuse = False
    p.visible_shadow = False
    p.visible_glossy = False
    return p, stops[-1][1]


def render_front(key, mode, door_x, FY, card=2.5, samples=48):
    """The place's street front: assets/city/sl_losangeles/fronts/<key>.jpg, and its sign box and sky colour."""
    from PIL import Image
    sc = bpy.context.scene
    for o in FRONT_ONLY:
        o.hide_render = False
    for o in ROOM_ONLY:
        o.hide_render = True
    cx = door_x - (820 - 600) * K
    cam = bpy.data.cameras.new('Front camera')
    cam.type = 'ORTHO'
    cam.ortho_scale = 1200 * K
    cam.sensor_fit = 'HORIZONTAL'
    cam.clip_end = 600
    ob = bpy.data.objects.new('Front camera', cam)
    sc.collection.objects.link(ob)
    d = Vector((0, math.cos(THETA), -math.sin(THETA)))
    u = Vector((0, math.sin(THETA), math.cos(THETA)))
    target = Vector((cx, FY, 0)) + u * (46 * K)
    ob.location = target - d * 80
    ob.rotation_euler = (math.pi / 2 - THETA, 0, 0)
    sc.camera = ob
    card_obj, top = sky_card(mode, cx, FY, card)
    sc.render.resolution_x, sc.render.resolution_y = 1200, 800
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    sc.render.use_border = False
    sc.cycles.samples = 16 if roomkit.QUICK else samples
    png = os.path.join(LA_OUT, f'front-{key}.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    im = la_grade_image(Image.open(png).convert('RGB'), mode, horizon=None)
    im.save(os.path.join(FRONT_DIR, f'{key}.jpg'), quality=86, optimize=True)
    box_ = None
    if SIGN:
        bpy.context.view_layer.update()
        xs, ys = [], []
        for o in SIGN:
            if o.type not in ('MESH', 'CURVE', 'FONT'):
                continue
            for c in o.bound_box:
                v = world_to_camera_view(sc, ob, o.matrix_world @ Vector(c))
                xs.append(v.x * 1200)
                ys.append((1 - v.y) * 800)
        if xs:
            box_ = [max(0, int(min(xs)) - 8), min(1200, int(max(xs)) + 8), max(0, int(min(ys)) - 8), min(800, int(max(ys)) + 8)]
    rec_path = os.path.join(LA_OUT, 'fronts.json')
    rec = json.load(open(rec_path)) if os.path.exists(rec_path) else {}
    rec[key] = {'sign': box_, 'sky': top}
    json.dump(rec, open(rec_path, 'w'), indent=1, sort_keys=True)
    print('FRONT', key, box_, top)
    return box_


def people_post(mode):
    return GL.people_post({'dusk': 'golden'}.get(mode, mode))


class NoRoom:
    """A front-only scene (the club and events fronts): props and floor catchers go nowhere."""
    def prop(self, name, objs):
        pass

    def floor_catcher(self, obj):
        pass


def make_room(room_id, FY):
    r = Room(room_id, GL.seam_for(FY))
    r.preview = LA_OUT
    return r


# ---------------------------------------------------------------- more dressing
def pavers(name='la-pave', c='#D9D0C2', c2='#CEC4B5', grout='#B3AA9C', size=1.5):
    """Poured-concrete sidewalk slabs."""
    return mat_tiles(name, c, c2, grout, size=size, rough=0.85, coat=0.0, bump=0.04, mortar=0.006)


def base(S, pave=None, hill_seed=3, hills_on=True, street=True, kerb='#D9D3C8', back=0.6):
    """A street scene's room, its pavement (the room's floor catcher), the hills behind and the front's road."""
    FY = S['FY']
    room = make_room(S['room'], FY) if S['room'] else NoRoom()
    f = floor(FY, pave or pavers(), back=back)
    room.floor_catcher(f)
    if hills_on:
        hills(seed=hill_seed)
    if street:
        street_front(FY, kerb=kerb)
    return room


def la_mural(name, w, h, seed, palette, words=None):
    """A painted LA wall: sun discs, palm silhouettes, big soft bands and (optionally) a word."""
    rnd = random.Random(seed)

    def draw(im, d):
        d.rectangle((0, 0, w, h), fill=palette[0])
        for k in range(6):
            y = int(h * (0.15 + 0.13 * k))
            d.rectangle((0, y, w, y + h // 10), fill=palette[1 + k % (len(palette) - 1)])
        cx, cy, r = int(w * rnd.uniform(.25, .75)), int(h * .42), int(h * .3)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=palette[-1])
        for k in range(rnd.randint(3, 5)):
            x = rnd.randint(0, w)
            th = rnd.randint(h // 3, int(h * .8))
            d.line([(x, h), (x + rnd.randint(-h // 12, h // 12), h - th)], fill=palette[1], width=max(3, h // 40))
            tx, ty = x, h - th
            for a in range(9):
                ang = a * 0.7 - 2.8
                d.line([(tx, ty), (tx + int(math.cos(ang) * h * .12), ty + int(math.sin(ang) * h * .07) + h // 30)], fill=palette[1], width=max(2, h // 70))
        if words:
            f = GL.font(int(h * .2))
            d.text((int(w * .05), int(h * .72)), words, font=f, fill=palette[0] if palette[0] != palette[-1] else '#ffffff')
    return GL.tex(name, w, h, draw)


def image_floor(name, path, size, loc, tile=2.0, rough=0.6, bump=0.0):
    """A floor plane textured with a repeating picture `tile` metres square (terrazzo stars, painted courts)."""
    m, nt, b = roomkit._mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / tile, 1 / tile, 1)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    tx = nt.nodes.new('ShaderNodeTexImage')
    tx.image = bpy.data.images.load(path)
    tx.extension = 'REPEAT'
    nt.links.new(mp.outputs['Vector'], tx.inputs['Vector'])
    nt.links.new(tx.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    return plane(name, size, loc, m)


def lamp_post(name, x, y, h=4.2, c='#2A2B2E', globe='#FFF4E2', glow=0.0):
    """LA's ornamental street lamp: fluted post and a white acorn globe."""
    m = mat_plain(f'la-lamp-{c}', c, rough=0.5, metal=0.5)
    objs = [cyl(f'{name} base', 0.18, 0.7, (x, y, 0), m, r2=0.11), cyl(f'{name} post', 0.07, h - 0.7, (x, y, 0.7), m, r2=0.05),
            cyl(f'{name} collar', 0.12, 0.12, (x, y, h), m)]
    objs.append(sphere(f'{name} globe', 0.2, (x, y, h + 0.32), lit('la-globe', globe, glow) if glow else mat_plain('la-globe', globe, rough=0.3), scale=(1, 1, 1.35)))
    return objs


def bollard(name, x, y, c='#3A3B3E', h=0.95):
    return [cyl(f'{name}', 0.12, h, (x, y, 0), mat_plain(f'la-bollard-{c}', c, rough=0.5, metal=0.3)),
            cyl(f'{name} cap', 0.13, 0.05, (x, y, h), mat_plain('la-bollard-cap', '#C9C6BE', metal=0.6, rough=0.3))]


def trash_can(name, x, y, c='#2E4A3A'):
    return [cyl(f'{name}', 0.3, 0.95, (x, y, 0), mat_plain(f'la-bin-{c}', c, rough=0.55)),
            cyl(f'{name} lid', 0.32, 0.08, (x, y, 0.95), mat_plain('la-bin-lid', '#1E1F21', rough=0.5))]


def hydrant(name, x, y):
    m = mat_plain('la-hydrant', '#E7E3D8', rough=0.4)
    return [cyl(f'{name}', 0.13, 0.6, (x, y, 0), m), sphere(f'{name} top', 0.13, (x, y, 0.62), m),
            cyl(f'{name} nozzle', 0.05, 0.36, (x - 0.18, y, 0.42), m, rot=(0, 90, 0))]


def a_frame(name, x, y, words, color='#1B1C1F', ink='#F4EFE6', size=0.11):
    m = mat_plain(f'la-aframe-{color}', color, rough=0.6)
    objs = [box(f'{name} face', (0.62, 0.05, 0.95), (x, y, 0.02), m, rot=(-12, 0, 0)),
            box(f'{name} back', (0.62, 0.05, 0.95), (x, y + 0.36, 0.02), m, rot=(12, 0, 0))]
    for i, line in enumerate(words):
        z = 0.82 - i * 0.17  # on the face, which leans back 12 degrees from its foot
        objs.append(text(f'{name} line {i}', line, (x, y - 0.032 + math.tan(math.radians(12)) * (z - 0.02), z), size, mat_plain(f'la-chalk-{ink}', ink, rough=0.9), 'dm', extrude=0.003, rot=(78, 0, 0)))
    return objs


def suitcase(name, x, y, c='#2E3440', w=0.45, h=0.68, d=0.26):
    m = mat_plain(f'la-case-{c}', c, rough=0.35, coat=0.5)
    return [box(f'{name}', (w, d, h), (x, y, 0.06), m, bev=0.04), rod(f'{name} handle', (x - 0.12, y, h + 0.06), (x + 0.12, y, h + 0.06), 0.015, steel()),
            rod(f'{name} pull L', (x - 0.12, y + d / 2, h), (x - 0.12, y + d / 2, h + 0.4), 0.012, steel()),
            rod(f'{name} pull R', (x + 0.12, y + d / 2, h), (x + 0.12, y + d / 2, h + 0.4), 0.012, steel())]


def olive_tree(name, x, y, h=2.6, s=1.0):
    trunk = mat_textured('la-olive-bark', '#6B6152', '#4E4639', scale=20, rough=0.9, bump=0.4)
    leaf = mat_textured('la-olive-leaf', '#8C9A72', '#6E7C58', scale=14, rough=0.9, bump=0.3)
    objs = [rod(f'{name} trunk', (x, y, 0), (x + 0.15 * s, y, h * 0.55), 0.09 * s, trunk, r2=0.06 * s)]
    rnd = random.Random(hash(name) % 997)
    for k in range(5):
        objs.append(sphere(f'{name} crown {k}', 0.55 * s, (x + rnd.uniform(-0.5, 0.5) * s, y + rnd.uniform(-0.3, 0.3) * s, h * rnd.uniform(0.7, 0.95)),
                           leaf, scale=(1.2, 1, 0.75), segs=16))
    return objs


def board(name, x, y, color, h=2.0, w=0.52, lean=8):
    """A surfboard standing on its tail against a wall: a long flat lozenge with a stringer down the middle."""
    m = mat_plain(f'la-board-{color}', color, rough=0.25, coat=1.0)
    b = sphere(f'{name}', 1.0, (x, y + 0.05, h / 2 + 0.02), m, scale=(w / 2, 0.035, h / 2), segs=32)
    b.rotation_euler = (math.radians(-lean), 0, 0)
    s_ = box(f'{name} stringer', (0.015, 0.075, h * 0.96), (x, y + 0.05, 0.06), mat_plain('la-stringer', '#F4EFE6', rough=0.4), rot=(-lean, 0, 0))
    return [b, s_]


def scaled(objs, s, pivot):
    """Scale already-built objects about a pivot (for the front's shrunken backdrops)."""
    for o in flat(objs):
        o.location = Vector(pivot) + (o.location - Vector(pivot)) * s
        o.scale = o.scale * s
    return objs
