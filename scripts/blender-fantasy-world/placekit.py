"""Fantasy World's place kit: shared Blender helpers for the layered rooms (scripts/blender-fantasy-world/rooms.py) and the
entrance fronts (fronts.py). Rooms use the Classic rooms' layer format (a Wall and a Floor layer plus transparent prop
layers the characters stand in front of), built on the Classic room toolkit (scripts/blender-rooms/roomkit.py), the
same way Top Rope's place kit is.

Run a scene file inside Blender with Pillow on GL_PYPATH, for example:

    GL_PYPATH=~/CodeForge/blender-pylib /Applications/Blender.app/Contents/MacOS/Blender -b \
        --python scripts/blender-fantasy-world/rooms.py -- winterfell bree [--quick] [--check]

Look: painterly, golden hour outside and torch or candle light inside; stone, timber, cloth banners, barrels, books
and candles; people in the background are silhouettes of the game's own Rive cast (silhouette, crowd). No franchise logos or sigils, no blood.
Cycles asks for the METAL GPU and falls back to the CPU (Blender 4.5 offers no Metal device on this Mac's Radeon).
"""
import json, math, os, random, sys, zlib
sys.path[:0] = [p for p in os.environ.get('GL_PYPATH', '').split(':') if p]
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'blender-rooms'))
import roomkit                     # noqa: E402
from roomkit import (box, cyl, sphere, plane, mesh, rod, mat_plain, mat_textured, mat_wood, mat_planks, mat_tiles,   # noqa: E402,F401
                     mat_glass, mat_image, mat_emit, mat_marble, mat_water, area_light, point_light, spot_light, sun_light,
                     hexrgb, col, world_color, px, Room, wall_plane)
import bpy                         # noqa: E402

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
roomkit.QUICK = '--quick' in ARGS
CAM_H, HORIZON, LENS = 1.4, 440, 30
ROOT = roomkit.ROOT
OUT = os.path.join(ROOT, 'outputs', 'fantasy-world')
TEX = os.path.join(OUT, 'tex')
PREVIEWS = os.path.join(ROOT, 'artwork', 'fantasy-world', 'previews')
for d in (OUT, TEX, PREVIEWS):
    os.makedirs(d, exist_ok=True)

GOLD, PARCH, NIGHT = '#E2B04A', '#EADBB8', '#120E0A'
CINZEL = os.path.join(ROOT, 'assets', 'fonts', 'fantasy-world', 'Cinzel-Bold.ttf')
ALEGREYA = os.path.join(ROOT, 'assets', 'fonts', 'fantasy-world', 'AlegreyaSans-Bold.ttf')


def font(size, kind='cinzel'):
    from PIL import ImageFont
    return ImageFont.truetype(CINZEL if kind == 'cinzel' else ALEGREYA, max(4, int(size)))


def slug(name):
    return ''.join(c if c.isalnum() else '-' for c in name.lower()).strip('-')


def gpu(sc):
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        pr.compute_device_type = 'METAL'
        pr.get_devices()
        if any(d.type != 'CPU' for d in pr.devices):
            for d in pr.devices:
                d.use = True
            sc.cycles.device = 'GPU'
    except Exception:
        pass


# ---------------------------------------------------------------- scene
def setup(samples=40, world='#1a120c', strength=0.25, exposure=0.0):
    sc = roomkit.reset(samples=samples, exposure=exposure)
    gpu(sc)
    sc.cycles.adaptive_threshold = 0.03
    sc.cycles.max_bounces = 6
    world_color(hexrgb(world), strength)
    roomkit.camera(CAM_H, HORIZON, LENS)
    return sc


def make_room(location_id, depth):
    r = Room(location_id, seam_for(depth))
    r.preview = OUT
    return r


def seam_for(depth):
    """Pixel row where a floor `depth` metres away meets the wall (camera 1.4 m, horizon row 440, 1600 px focal)."""
    return int(round(HORIZON + CAM_H / depth * 1600))


def half_width(depth):
    return depth * 18 / LENS


def top_z(depth):
    return CAM_H + depth * HORIZON / 1600


def sky(stops, y=120, strength=1.0, width=None, height=None, span=1.0):
    """An emissive gradient card far behind everything: stops [(0 horizon .. 1 top of frame, '#hex'), ...]."""
    width = width or half_width(y) * 2.4
    height = height or top_z(y) * 1.6 + 20
    m = bpy.data.materials.new('sky-grad'); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    z0 = CAM_H - (-20 + height / 2)     # local Y of eye level (plane spans z -20 .. height-20)
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = z0
    mr.inputs['From Max'].default_value = z0 + span * HORIZON * y / 1600.0
    nt.links.new(sep.outputs['Y'], mr.inputs['Value'])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); els = ramp.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], col(hexrgb(stops[0][1]))
    els[1].position, els[1].color = stops[-1][0], col(hexrgb(stops[-1][1]))
    for p, c in stops[1:-1]:
        e = els.new(p); e.color = col(hexrgb(c))
    nt.links.new(mr.outputs['Result'], ramp.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Strength'].default_value = strength
    nt.links.new(ramp.outputs['Color'], e.inputs['Color'])
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    p = wall_plane('Sky', width, height, y, m, z0=-20)
    p.visible_diffuse = False; p.visible_shadow = False; p.visible_glossy = True
    return p


GOLDEN_SKY = [(0.0, '#FFD08A'), (0.12, '#F6A866'), (0.35, '#D98A7A'), (0.6, '#8E7AA8'), (1.0, '#4A4E86')]
DUSK_SKY = [(0.0, '#F59A5C'), (0.15, '#C8687A'), (0.4, '#6A4A8A'), (0.75, '#2C2656'), (1.0, '#141432')]
GREY_SKY = [(0.0, '#D8D6D2'), (0.3, '#B4B8BE'), (1.0, '#7E8896')]
SNOW_SKY = [(0.0, '#F3E3D3'), (0.25, '#D9C9C8'), (0.6, '#9DA3B9'), (1.0, '#5E6990')]
ASH_SKY = [(0.0, '#FF6A1E'), (0.08, '#B8381A'), (0.3, '#4A1A14'), (0.7, '#1C0E0C'), (1.0, '#0C0706')]


def golden(sc_world='#C9A9A0', strength=0.7, rot=(80, 0, -60), energy=4.5, color='#FFB46A'):
    world_color(hexrgb(sc_world), strength)
    sun_light('Sun', rot, energy, hexrgb(color), 2.0)


# ---------------------------------------------------------------- materials
def stone(name, c1='#8a8076', c2='#6c635a', size=0.55, row=0.32, grout='#3e3832', bump=0.3, rough=0.85):
    """Coursed stone blocks (walls; set vertical=True for a wall facing the camera)."""
    return mat_tiles(name, c1, c2, grout, size=size, row=row, rough=rough, coat=0.0, offset=0.5, bump=bump, mottle=3.0,
                     vertical=True, mortar=0.012)


def flags(name, c1='#857a6e', c2='#6e655b', grout='#2e2924', size=0.9):
    return mat_tiles(name, c1, c2, grout, size=size, row=size * 0.7, rough=0.8, coat=0.0, offset=0.5, bump=0.35, mottle=2.0, mortar=0.015)


def cobbles(name, c1='#7a7268', c2='#5e574f', grout='#2a2622'):
    return mat_tiles(name, c1, c2, grout, size=0.22, row=0.16, rough=0.75, coat=0.05, offset=0.5, bump=0.6, mottle=4.0, mortar=0.02)


def planks(name, light='#8a5a32', dark='#4e301a'):
    return mat_planks(name, light=light, dark=dark, gap='#1c120a', plank=(2.2, 0.22), rough=0.6, coat=0.1)


def plaster(name, c1='#d8c8a8', c2='#b8a684'):
    return mat_textured(name, c1, c2, 4, 0.9, bump=0.12)


def cloth(name, color, sheen=0.6):
    return mat_plain(name, color, rough=0.8, sheen=sheen)


def grass(name, c1='#5e7a34', c2='#465e26'):
    return mat_textured(name, c1, c2, 9, 0.9, bump=0.35, contrast=(0.25, 0.8))


def snow(name='snow'):
    return mat_textured(name, '#d6dbe6', '#b8c0d0', 6, 0.6, bump=0.18, sheen=0.3)


def lit(name, color, strength):
    return mat_emit(name, color, strength)


def iron():
    return mat_plain('iron', '#1d1b19', rough=0.45, metal=0.85)


def brass():
    return mat_plain('brass', '#c8932e', rough=0.25, metal=1.0)


# ---------------------------------------------------------------- pictures
def tex(name, w, h, draw, mode='RGB', bg='#000000'):
    from PIL import Image, ImageDraw
    im = Image.new(mode, (int(w), int(h)), bg)
    draw(im, ImageDraw.Draw(im))
    p = os.path.join(TEX, name + '.png')
    im.save(p)
    return p


def fit(d, text_, w, size, kind='cinzel'):
    f = font(size, kind)
    while d.textlength(text_, font=f) > w and f.size > 6:
        f = font(f.size * 0.93, kind)
    return f


def panel(name, size, loc, path, glow=0.0, rough=0.6, rot=(0, 0, 0)):
    """A camera-facing picture of size (w, h) whose bottom centre is at loc."""
    w, h = size
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = tuple(math.radians(a) for a in rot)
    o.data.materials.append(mat_image(name, path, emission=glow, rough=rough))
    return o


EMBLEMS = ('star', 'sun', 'tree', 'tower', 'chevron', 'crescent', 'leaf', 'key', 'ship', 'bird', 'mountain', 'cross')


def emblem(d, kind, cx, cy, r, fill):
    """Plain heraldic charges of our own (never a franchise sigil)."""
    if kind == 'star':
        pts = []
        for i in range(10):
            a = -math.pi / 2 + i * math.pi / 5
            rr = r if i % 2 == 0 else r * 0.42
            pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
        d.polygon(pts, fill=fill)
    elif kind == 'sun':
        d.ellipse((cx - r * 0.5, cy - r * 0.5, cx + r * 0.5, cy + r * 0.5), fill=fill)
        for i in range(12):
            a = i * math.pi / 6
            d.polygon([(cx + math.cos(a - .12) * r * .6, cy + math.sin(a - .12) * r * .6), (cx + math.cos(a) * r, cy + math.sin(a) * r),
                       (cx + math.cos(a + .12) * r * .6, cy + math.sin(a + .12) * r * .6)], fill=fill)
    elif kind == 'tree':
        d.rectangle((cx - r * .1, cy, cx + r * .1, cy + r), fill=fill)
        for k, (dy, w) in enumerate(((-.7, .5), (-.25, .8), (.2, .95))):
            d.ellipse((cx - r * w * .6, cy + r * dy - r * .3, cx + r * w * .6, cy + r * dy + r * .3), fill=fill)
    elif kind == 'tower':
        d.rectangle((cx - r * .35, cy - r * .5, cx + r * .35, cy + r), fill=fill)
        for k in range(3):
            d.rectangle((cx - r * .45 + k * r * .35, cy - r * .8, cx - r * .25 + k * r * .35, cy - r * .45), fill=fill)
    elif kind == 'chevron':
        d.polygon([(cx - r, cy + r * .6), (cx, cy - r * .5), (cx + r, cy + r * .6), (cx + r * .7, cy + r * .9), (cx, cy - r * .05), (cx - r * .7, cy + r * .9)], fill=fill)
    elif kind == 'crescent':
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=fill)
        d.ellipse((cx - r * .55, cy - r * 1.05, cx + r * 1.3, cy + r * .85), fill=(0, 0, 0, 0) if False else None)
    elif kind == 'leaf':
        d.ellipse((cx - r * .45, cy - r, cx + r * .45, cy + r), fill=fill)
    elif kind == 'key':
        d.ellipse((cx - r * .4, cy - r, cx + r * .4, cy - r * .2), outline=fill, width=int(r * .18))
        d.rectangle((cx - r * .08, cy - r * .25, cx + r * .08, cy + r), fill=fill)
        d.rectangle((cx, cy + r * .6, cx + r * .4, cy + r * .75), fill=fill)
    elif kind == 'ship':
        d.polygon([(cx - r, cy + r * .2), (cx + r, cy + r * .2), (cx + r * .7, cy + r * .7), (cx - r * .7, cy + r * .7)], fill=fill)
        d.polygon([(cx - r * .05, cy - r), (cx - r * .05, cy + r * .1), (cx - r * .8, cy + r * .1)], fill=fill)
        d.polygon([(cx + r * .05, cy - r * .8), (cx + r * .05, cy + r * .1), (cx + r * .7, cy + r * .1)], fill=fill)
    elif kind == 'bird':
        d.polygon([(cx - r, cy - r * .3), (cx, cy + r * .2), (cx + r, cy - r * .3), (cx + r * .2, cy + r * .5), (cx, cy + r * .9), (cx - r * .2, cy + r * .5)], fill=fill)
    elif kind == 'mountain':
        d.polygon([(cx - r, cy + r * .7), (cx - r * .2, cy - r * .7), (cx + r * .2, cy - r * .1), (cx + r * .45, cy - r * .5), (cx + r, cy + r * .7)], fill=fill)
    else:
        d.rectangle((cx - r * .15, cy - r, cx + r * .15, cy + r), fill=fill)
        d.rectangle((cx - r * .7, cy - r * .35, cx + r * .7, cy - r * .05), fill=fill)


def banner_tex(name, field, charge='#E2B04A', kind='star', trim='#E2B04A', w=300, h=700, text_=None):
    def draw(im, d):
        d.rectangle((0, 0, w, h), fill=field)
        d.rectangle((int(w * .06), 0, int(w * .94), int(h * .03)), fill=trim)
        d.line((int(w * .06), 0, int(w * .06), h), fill=trim, width=int(w * .03))
        d.line((int(w * .94), 0, int(w * .94), h), fill=trim, width=int(w * .03))
        emblem(d, kind, w / 2, h * 0.36, w * 0.3, charge)
        if text_:
            f = fit(d, text_, w * 0.8, w * 0.16)
            bb = d.textbbox((0, 0), text_, font=f)
            d.text(((w - (bb[2] - bb[0])) / 2 - bb[0], h * 0.66), text_, font=f, fill=charge)
        # swallowtail cut-out at the bottom is done by the mesh; darken the folds a little
        for k in range(6):
            x = int(w * (k + .5) / 6)
            d.line((x, 0, x, h), fill=tuple(max(0, int(c * 0.86)) for c in hexbytes(field)), width=int(w * .05))
    return tex('banner-' + slug(name), w, h, draw)


def hexbytes(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def banner(name, x, y, z_top, w, h, field, charge=GOLD, kind='star', trim=GOLD, text_=None, rod_mat=None, folds=6):
    """A cloth banner hanging from a rod, swallowtailed, with soft folds (sine displacement along x)."""
    path = banner_tex(name, field, charge, kind, trim, text_=text_)
    nx, nz = 24, 12
    verts, faces, uvs = [], [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            zz = z_top - h * (1 - v)
            if v == 0:
                zz = z_top - h + h * 0.16 * (1 - abs(2 * u - 1))
            yy = y + 0.045 * math.sin(u * math.pi * folds) * (0.4 + 0.6 * (1 - v))
            verts.append((x - w / 2 + u * w, yy, zz)); uvs.append((u, v))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new()
    for poly in me.polygons:
        for li in poly.loop_indices:
            uv.data[li].uv = uvs[me.loops[li].vertex_index]
        poly.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    m = mat_image(name, path, rough=0.85)
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Sheen Weight'].default_value = 0.5
    o.data.materials.append(m)
    rod(name + ' rod', (x - w / 2 - 0.08, y - 0.03, z_top + 0.02), (x + w / 2 + 0.08, y - 0.03, z_top + 0.02), 0.025, rod_mat or brass())
    return [o]


def sign_tex(name, text_, w=1600, h=420, bg='#2a1a0e', fg=GOLD, border=GOLD, kind='cinzel', wood=True, sub=None):
    """A painted wooden signboard: dark boards, gilt lettering in Cinzel, a gilt border."""
    def draw(im, d):
        d.rectangle((0, 0, w, h), fill=bg)
        if wood:
            rnd = random.Random(len(text_))
            for k in range(0, h, max(6, h // 5)):
                d.line((0, k, w, k), fill=tuple(max(0, c - 18) for c in hexbytes(bg)), width=3)
            for k in range(60):
                y_ = rnd.uniform(0, h)
                d.line((rnd.uniform(0, w), y_, rnd.uniform(0, w), y_ + rnd.uniform(-3, 3)), fill=tuple(min(255, c + 12) for c in hexbytes(bg)), width=2)
        if border:
            m_ = int(h * 0.07)
            d.rectangle((m_, m_, w - m_, h - m_), outline=border, width=max(3, int(h * 0.025)))
        f = fit(d, text_, w * 0.86, h * (0.46 if sub else 0.56), kind)
        bb = d.textbbox((0, 0), text_, font=f)
        tw, th = bb[2] - bb[0], bb[3] - bb[1]
        y = h * (0.42 if sub else 0.5) - th / 2 - bb[1]
        d.text(((w - tw) / 2 - bb[0] + 3, y + 4), text_, font=f, fill=(0, 0, 0))
        d.text(((w - tw) / 2 - bb[0], y), text_, font=f, fill=fg)
        if sub:
            f2 = fit(d, sub, w * 0.8, h * 0.15, kind)
            bb2 = d.textbbox((0, 0), sub, font=f2)
            d.text(((w - (bb2[2] - bb2[0])) / 2 - bb2[0], h * 0.74 - (bb2[3] - bb2[1]) / 2 - bb2[1]), sub, font=f2, fill=fg)
    return tex('sign-' + slug(name), w, h, draw)


# ---------------------------------------------------------------- architecture
def wall(name, y, x0, x1, z1, mat, thick=0.4, z0=0.0):
    return box(name, (x1 - x0, thick, z1 - z0), ((x0 + x1) / 2, y + thick / 2, z0), mat)


def arch_window(name, x, y, z0, w, h, glass, frame=None, mullion=None, depth=0.25):
    """An arched window set into a wall at depth y: glowing glass, a stone surround and a mullion."""
    o = [box(name + ' glass', (w, 0.04, h - w / 2), (x, y - 0.01, z0), glass),
         cyl(name + ' arch', w / 2, 0.04, (x, y - 0.01 + 0.02, z0 + h - w / 2), glass, verts=32, rot=(90, 0, 0))]
    if frame:
        t = 0.12
        o.append(box(name + ' jamb l', (t, depth, h - w / 2), (x - w / 2 - t / 2, y - depth / 2, z0), frame))
        o.append(box(name + ' jamb r', (t, depth, h - w / 2), (x + w / 2 + t / 2, y - depth / 2, z0), frame))
        o.append(box(name + ' sill', (w + 0.36, depth + 0.1, 0.12), (x, y - depth / 2, z0 - 0.12), frame))
        bpy.ops.mesh.primitive_torus_add(major_radius=w / 2 + t / 2, minor_radius=t * 0.6, location=(x, y - 0.06, z0 + h - w / 2),
                                         rotation=(math.radians(90), 0, 0), major_segments=40, minor_segments=8)
        tor = bpy.context.object; tor.data.materials.append(frame); o.append(tor)
    if mullion:
        o.append(box(name + ' mullion', (0.06, 0.06, h - 0.1), (x, y - 0.05, z0), mullion))
        o.append(box(name + ' transom', (w, 0.06, 0.06), (x, y - 0.05, z0 + (h - w / 2) * 0.55), mullion))
    return o


def column(name, x, y, h, r, mat, cap=None):
    cap = cap or mat
    return [cyl(name, r, h, (x, y, 0.3), mat, verts=24),
            box(name + ' base', (r * 2.8, r * 2.8, 0.3), (x, y, 0), cap, bev=0.02),
            box(name + ' capital', (r * 2.8, r * 2.8, 0.32), (x, y, h + 0.3), cap, bev=0.02)]


def beams(y0, y1, z, x0, x1, step=1.6, mat=None, size=0.24):
    """Ceiling beams running front to back, seen from below."""
    mat = mat or mat_wood('beam-wood', '#5a3a20', '#2e1c0e', axis='Y')
    o = []
    x = x0
    while x <= x1:
        o.append(box('Beam', (size, y1 - y0, size * 1.3), (x, (y0 + y1) / 2, z), mat))
        x += step
    return o


def crenellations(name, y, x0, x1, z, mat, w=0.7, gap=0.6, h=0.8, d=0.6):
    o, x = [], x0
    while x + w <= x1:
        o.append(box(name, (w, d, h), (x + w / 2, y, z), mat))
        x += w + gap
    return o


def tower(name, x, y, r, h, wall_mat, roof_mat=None, roof_h=None):
    o = [cyl(name, r, h, (x, y, 0), wall_mat, verts=32)]
    o.append(cyl(name + ' parapet', r * 1.12, 0.6, (x, y, h), wall_mat, verts=32))
    if roof_mat:
        o.append(cyl(name + ' roof', r * 1.2, roof_h or r * 2.6, (x, y, h + 0.6), roof_mat, verts=32, r2=0.02))
    return o


# ---------------------------------------------------------------- light sources
FIRE = '#FF8A2A'


def flame(name, x, y, z, s=1.0, power=60, color=FIRE, light=True):
    m = lit('flame', color, 18)
    m2 = lit('flame-core', '#FFE2A0', 30)
    o = [sphere(name, 0.045 * s, (x, y, z + 0.08 * s), m, scale=(1, 1, 2.4), segs=12),
         sphere(name + ' core', 0.035 * s, (x, y, z + 0.05 * s), m2, segs=10)]
    if light:
        point_light(name + ' light', (x, y - 0.1, z + 0.15 * s), power, hexrgb(color), radius=0.08 * s)
    return o


def torch(name, x, y, z, power=80, wall_side='back'):
    """A wall torch in an iron bracket."""
    ir = iron()
    o = [rod(name + ' arm', (x, y, z - 0.25), (x, y - 0.3, z), 0.02, ir),
         cyl(name + ' haft', 0.035, 0.45, (x, y - 0.3, z - 0.2), mat_wood('torch-wood', '#5a3a20', '#2e1c0e')),
         cyl(name + ' cup', 0.06, 0.1, (x, y - 0.3, z + 0.2), ir, verts=12, r2=0.09)]
    o += flame(name + ' flame', x, y - 0.3, z + 0.3, 1.6, power)
    return o


def candle(name, x, y, z, h=0.18, power=0, color='#efe4c8'):
    o = [cyl(name, 0.025, h, (x, y, z), mat_plain('wax', color, rough=0.5, sheen=0.2), verts=12)]
    o += flame(name + ' f', x, y, z + h, 0.45, power, light=power > 0)
    return o


def candelabrum(name, x, y, z, power=25):
    br = brass()
    o = [cyl(name, 0.09, 0.03, (x, y, z), br, verts=16), rod(name + ' stem', (x, y, z), (x, y, z + 0.35), 0.015, br)]
    for dx in (-0.14, 0, 0.14):
        o.append(rod(name + ' arm', (x, y, z + 0.3), (x + dx, y, z + 0.38), 0.012, br))
        o += candle(name + f' c{dx}', x + dx, y, z + 0.38, 0.16, power if dx == 0 else 0)
    return o


def hearth(name, x, y, w=2.4, h=1.8, mat=None, power=900):
    """A big stone fireplace on the back wall at depth y with a log fire."""
    mat = mat or stone('hearth-stone', '#7c7268', '#5e564e')
    o = [box(name + ' l', (0.5, 0.7, h), (x - w / 2 - 0.25, y - 0.35, 0), mat, bev=0.02),
         box(name + ' r', (0.5, 0.7, h), (x + w / 2 + 0.25, y - 0.35, 0), mat, bev=0.02),
         box(name + ' lintel', (w + 1.4, 0.8, 0.5), (x, y - 0.4, h), mat, bev=0.02),
         box(name + ' hood', (w + 0.8, 0.6, 1.6), (x, y - 0.3, h + 0.5), mat),
         box(name + ' back', (w, 0.1, h), (x, y - 0.02, 0), mat_plain('soot', '#120c08', rough=0.95))]
    logm = mat_wood('log', '#5a3a20', '#2e1c0e')
    for k in range(3):
        o.append(rod(name + f' log{k}', (x - 0.6, y - 0.35 - k * 0.12, 0.1 + k * 0.06), (x + 0.6, y - 0.4 + k * 0.08, 0.12 + (k % 2) * 0.1), 0.08, logm))
    fire = lit('fire', FIRE, 14); hot = lit('fire-hot', '#FFD27A', 22)
    rnd = random.Random(int(x * 10))
    for k in range(9):
        fx = x + rnd.uniform(-0.6, 0.6)
        hh = rnd.uniform(0.18, 0.36)
        o.append(sphere(name + f' flame{k}', rnd.uniform(0.07, 0.12), (fx, y - 0.4 + rnd.uniform(-.1, .1), 0.25 + hh), fire if k % 3 else hot, scale=(1, 1, hh / 0.1), segs=12))
    point_light(name + ' glow', (x, y - 1.0, 0.7), power, hexrgb('#FF9A40'), radius=0.5)
    return o


def lantern(name, x, y, z, power=60, hang=True):
    ir = iron()
    o = [box(name + ' cage', (0.18, 0.18, 0.26), (x, y, z), mat_glass('lantern-glass', '#ffd9a0', 0.2)),
         box(name + ' top', (0.24, 0.24, 0.05), (x, y, z + 0.26), ir),
         box(name + ' base', (0.22, 0.22, 0.04), (x, y, z - 0.02), ir),
         sphere(name + ' light', 0.05, (x, y, z + 0.12), lit('lantern-flame', '#FFC46A', 30), segs=10)]
    if hang:
        o.append(rod(name + ' chain', (x, y, z + 0.31), (x, y, z + 0.8), 0.008, ir))
    point_light(name + ' l', (x, y - 0.05, z + 0.12), power, hexrgb('#FFB060'), radius=0.06)
    return o


# ---------------------------------------------------------------- furniture and props
def trestle_table(name, x, y, w=2.6, d=0.9, h=0.78, wood=None):
    wood = wood or mat_wood('table-wood', '#7a4e2a', '#3e2412')
    o = [box(name + ' top', (w, d, 0.07), (x, y, h - 0.07), wood, bev=0.01)]
    for sx in (-1, 1):
        o.append(box(name + ' leg', (0.1, d * 0.8, h - 0.07), (x + sx * (w / 2 - 0.25), y, 0), wood))
        o.append(box(name + ' foot', (0.14, d * 0.9, 0.08), (x + sx * (w / 2 - 0.25), y, 0), wood))
    o.append(box(name + ' stretcher', (w - 0.5, 0.08, 0.08), (x, y, 0.25), wood))
    return o


def bench(name, x, y, w=2.2, h=0.45, wood=None):
    wood = wood or mat_wood('bench-wood', '#6a4224', '#36200e')
    o = [box(name, (w, 0.32, 0.06), (x, y, h - 0.06), wood, bev=0.01)]
    for sx in (-1, 1):
        o.append(box(name + ' leg', (0.06, 0.28, h - 0.06), (x + sx * (w / 2 - 0.15), y, 0), wood))
    return o


def tableware(name, x, y, z, w, rnd, n=5):
    pew = mat_plain('pewter', '#8a8a86', rough=0.35, metal=0.9)
    o = []
    for k in range(n):
        tx = x - w / 2 + (k + 0.5) * w / n + rnd.uniform(-.08, .08)
        r = rnd.random()
        if r < 0.4:
            o.append(cyl(name + f' tankard{k}', 0.05, 0.13, (tx, y + rnd.uniform(-.15, .15), z), pew, verts=16))
        elif r < 0.7:
            o.append(cyl(name + f' plate{k}', 0.12, 0.015, (tx, y + rnd.uniform(-.15, .15), z), pew, verts=24))
            o.append(sphere(name + f' bread{k}', 0.07, (tx, y, z + 0.05), mat_textured('bread', '#c4893e', '#8a5420', 20, 0.7), scale=(1.3, 1, 0.7), segs=16))
        else:
            o.append(cyl(name + f' goblet{k}', 0.035, 0.16, (tx, y + rnd.uniform(-.15, .15), z), brass(), verts=16, r2=0.05))
    return o


def barrel(name, x, y, z=0.0, h=0.9, r=0.33, lying=False):
    wood = mat_wood('barrel-wood', '#7e5230', '#43281a', axis='Z')
    ir = iron()
    if lying:
        o = [cyl(name, r, h, (x - h / 2, y, z + r), wood, verts=24, rot=(0, 90, 0), bev=0.02)]
        for t in (0.12, 0.88):
            o.append(cyl(name + ' hoop', r + 0.012, 0.04, (x - h / 2 + h * t, y, z + r), ir, verts=24, rot=(0, 90, 0)))
        return o
    o = [cyl(name + ' lo', r * 0.9, h / 2, (x, y, z), wood, verts=24, r2=r), cyl(name + ' hi', r, h / 2, (x, y, z + h / 2), wood, verts=24, r2=r * 0.9)]
    for t in (0.1, 0.4, 0.6, 0.9):
        rr = r * (0.9 + 0.1 * (1 - abs(t - 0.5) * 2)) + 0.01
        o.append(cyl(name + ' hoop', rr, 0.035, (x, y, z + h * t), ir, verts=24))
    return o


def crate(name, x, y, z=0.0, s=0.7, rot=0):
    wood = mat_wood('crate-wood', '#9a6e40', '#5a3a1e')
    o = [box(name, (s, s, s), (x, y, z), wood, rot=(0, 0, rot), bev=0.01)]
    dark = mat_wood('crate-slat', '#6a4424', '#3a2210')
    o.append(box(name + ' slat', (s + 0.02, s + 0.02, 0.08), (x, y, z + s * 0.45), dark, rot=(0, 0, rot)))
    return o


def sack(name, x, y, z=0.0):
    return [sphere(name, 0.28, (x, y, z + 0.25), mat_textured('sack', '#b49a6a', '#8a7448', 18, 0.95), scale=(1, 0.8, 1.1), segs=20)]


def books(name, x, y, z, w, rnd, h=0.26, lean=True):
    o = []
    cs = ['#6a1e1a', '#1e3a5a', '#2a4a2a', '#5a3a1a', '#3a2a4a', '#7a5a2a', '#2a2a2a']
    xx = x - w / 2
    while xx < x + w / 2 - 0.05:
        bw = rnd.uniform(0.035, 0.07); bh = h * rnd.uniform(0.75, 1.0)
        o.append(box(name, (bw, 0.2, bh), (xx + bw / 2, y, z), mat_plain('book' + str(len(o) % 7), rnd.choice(cs), rough=0.6), rot=(0, rnd.uniform(-3, 3) if lean else 0, 0)))
        xx += bw + 0.004
    return o


def bookshelf(name, x, y, w=1.6, h=2.4, rnd=None):
    rnd = rnd or random.Random(int(x * 7))
    wood = mat_wood('shelf-wood', '#5a3a20', '#2e1c0e')
    o = [box(name + ' back', (w, 0.05, h), (x, y + 0.15, 0), wood),
         box(name + ' l', (0.06, 0.36, h), (x - w / 2, y, 0), wood), box(name + ' r', (0.06, 0.36, h), (x + w / 2, y, 0), wood)]
    for k in range(6):
        z = 0.05 + k * (h - 0.1) / 5
        o.append(box(name + ' shelf', (w, 0.36, 0.04), (x, y, z), wood))
        if k < 5:
            o += books(name + f' b{k}', x, y, z + 0.04, w - 0.12, rnd, h=0.32)
    return o


def weapon_rack(name, x, y, rnd=None):
    rnd = rnd or random.Random(3)
    wood = mat_wood('rack-wood', '#6a4224', '#36200e')
    steel = mat_plain('steel', '#b8bcc2', rough=0.25, metal=1.0)
    o = [box(name + ' base', (1.6, 0.4, 0.12), (x, y, 0), wood), box(name + ' rail', (1.6, 0.1, 0.08), (x, y, 1.2), wood),
         box(name + ' post l', (0.08, 0.08, 1.3), (x - 0.78, y, 0), wood), box(name + ' post r', (0.08, 0.08, 1.3), (x + 0.78, y, 0), wood)]
    for k in range(5):
        sx = x - 0.6 + k * 0.3
        if k % 2:
            o.append(box(name + f' spear{k}', (0.03, 0.03, 2.0), (sx, y, 0.1), wood))
            o.append(cyl(name + f' head{k}', 0.04, 0.22, (sx, y, 2.1), steel, verts=4, r2=0.0))
        else:
            o.append(box(name + f' blade{k}', (0.05, 0.012, 1.0), (sx, y, 0.35), steel))
            o.append(box(name + f' guard{k}', (0.22, 0.04, 0.04), (sx, y, 1.35), brass()))
            o.append(box(name + f' grip{k}', (0.035, 0.035, 0.22), (sx, y, 1.39), mat_plain('leather', '#3a2414', rough=0.6)))
    return o


def shield(name, x, y, z, r, field, charge=GOLD, kind='star', rot=(90, 0, 0)):
    def draw(im, d):
        W_ = im.size[0]
        d.rectangle((0, 0, W_, W_), fill=field)
        emblem(d, kind, W_ / 2, W_ / 2, W_ * 0.3, charge)
    p = tex('shield-' + slug(name) + field.strip('#'), 256, 256, draw)
    s = cyl(name, r, 0.05, (x, y, z), mat_image(name, p, rough=0.5), verts=32, rot=rot)
    # planar UVs facing the camera
    me = s.data
    uv = me.uv_layers.new()
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (0.5 + v.x / (2 * r), 0.5 + v.y / (2 * r))
    rim = bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.03, location=(x, y - 0.03, z), rotation=tuple(math.radians(a) for a in rot))
    t = bpy.context.object; t.data.materials.append(brass())
    return [s, t]


def dummy(name, x, y):
    wood = mat_wood('dummy-wood', '#6a4224', '#36200e')
    straw = mat_textured('straw', '#d4b060', '#a8843a', 30, 0.9, bump=0.4)
    return [box(name + ' post', (0.1, 0.1, 1.9), (x, y, 0), wood), cyl(name + ' body', 0.22, 0.7, (x, y, 0.9), straw, verts=16),
            sphere(name + ' head', 0.15, (x, y, 1.78), mat_textured('sackcloth', '#b49a6a', '#8a7448', 18, 0.95), segs=16),
            rod(name + ' arms', (x - 0.55, y, 1.45), (x + 0.55, y, 1.45), 0.04, wood),
            box(name + ' foot', (0.6, 0.6, 0.1), (x, y, 0), wood)]


def hay(name, x, y, z=0.0):
    straw = mat_textured('hay', '#d8b862', '#a88a3e', 25, 0.95, bump=0.5)
    return [box(name, (1.0, 0.55, 0.5), (x, y, z), straw, bev=0.06)]


def chest(name, x, y, rot=0):
    wood = mat_wood('chest-wood', '#6a4224', '#36200e')
    ir = iron()
    return [box(name, (0.9, 0.5, 0.45), (x, y, 0), wood, rot=(0, 0, rot), bev=0.01),
            cyl(name + ' lid', 0.25, 0.9, (x - 0.45, y, 0.45), wood, verts=16, rot=(0, 90, rot)),
            box(name + ' band', (0.06, 0.52, 0.72), (x - 0.25, y, 0), ir, rot=(0, 0, rot)),
            box(name + ' band2', (0.06, 0.52, 0.72), (x + 0.25, y, 0), ir, rot=(0, 0, rot))]


def throne(name, x, y, color='#6a1a1a', gold=True, h=2.0, rot=0):
    wood = mat_wood('throne-wood', '#5a3418', '#2a160a') if not gold else brass()
    cushion = mat_plain('throne-cushion', color, rough=0.7, sheen=0.8)
    o = [box(name + ' seat', (0.9, 0.8, 0.5), (x, y, 0.15), wood, bev=0.03),
         box(name + ' cushion', (0.8, 0.7, 0.12), (x, y - 0.03, 0.65), cushion, bev=0.04),
         box(name + ' back', (0.95, 0.15, h), (x, y + 0.35, 0.15), wood, bev=0.03),
         box(name + ' back pad', (0.7, 0.05, h * 0.6), (x, y + 0.26, 0.85), cushion, bev=0.02),
         box(name + ' step', (1.4, 1.2, 0.15), (x, y, 0), stone('throne-step', '#c8c0b0', '#a8a090'), bev=0.02)]
    for sx in (-1, 1):
        o.append(box(name + ' arm', (0.12, 0.7, 0.35), (x + sx * 0.48, y, 0.65), wood, bev=0.02))
        o.append(sphere(name + ' finial', 0.08, (x + sx * 0.42, y + 0.35, h + 0.2), wood, segs=16))
    return o


# ---------------------------------------------------------------- nature
def tree(name, x, y, h=6.0, kind='oak', rnd=None, foliage=None, trunk=None, snowy=False):
    rnd = rnd or random.Random(int(x * 13 + y))
    bark = trunk or mat_textured('bark', '#4a3a2c', '#2e241a', 14, 0.9, bump=0.5)
    o = []
    if kind == 'pine':
        o.append(cyl(name, 0.18 * h / 6, h * 0.3, (x, y, 0), bark, verts=12, r2=0.1))
        nm = foliage or mat_textured('pine', '#24402a', '#182c1c', 8, 0.85, bump=0.3)
        sn = snow('pine-snow')
        for k in range(5):
            z = h * 0.2 + k * h * 0.15
            r = h * 0.28 * (1 - k * 0.17)
            o.append(cyl(name + f' tier{k}', r, h * 0.26, (x, y, z), nm, verts=14, r2=0.02))
            if snowy:
                o.append(cyl(name + f' snow{k}', r * 0.8, h * 0.12, (x, y, z + h * 0.12), sn, verts=14, r2=0.02))
        return o
    if kind == 'bare':
        o.append(cyl(name, 0.2 * h / 6, h * 0.6, (x, y, 0), bark, verts=12, r2=0.1))
        bloom = foliage
        for k in range(12):
            a = (k / 12) * math.tau + rnd.uniform(-.2, .2); z = h * rnd.uniform(0.38, 0.6)
            L_ = h * rnd.uniform(0.22, 0.38)
            ex, ey, ez = x + math.cos(a) * L_, y + math.sin(a) * L_ * 0.5, z + L_ * 0.75
            o.append(rod(name + f' branch{k}', (x, y, z), (ex, ey, ez), 0.05 * h / 6, bark, r2=0.015))
            for j in range(2):
                b2 = a + rnd.uniform(-0.8, 0.8); L2 = L_ * 0.45
                tx, ty, tz = ex + math.cos(b2) * L2, ey + math.sin(b2) * L2 * 0.5, ez + L2 * rnd.uniform(0.2, 0.7)
                o.append(rod(name + f' twig{k}{j}', (ex, ey, ez), (tx, ty, tz), 0.018 * h / 6, bark, r2=0.006))
                if bloom:
                    o.append(sphere(name + f' bloom{k}{j}', h * 0.035, (tx, ty, tz), bloom, segs=8))
        return o
    o.append(cyl(name, 0.22 * h / 6, h * 0.55, (x, y, 0), bark, verts=14, r2=0.14 * h / 6))
    leaf = foliage or mat_textured('leaf', '#4e6e2c', '#2e4a1a', 10, 0.85, bump=0.4, sheen=0.3)
    for k in range(9):
        o.append(sphere(name + f' crown{k}', h * rnd.uniform(0.14, 0.22),
                        (x + rnd.uniform(-h * .22, h * .22), y + rnd.uniform(-h * .08, h * .12), h * rnd.uniform(0.55, 0.85)), leaf, segs=16))
    return o


def rock(name, x, y, s=1.0, mat=None, z=0.0, rnd=None):
    rnd = rnd or random.Random(int(x * 31 + y * 7))
    mat = mat or mat_textured('rock', '#7a7268', '#55504a', 3, 0.9, bump=0.5)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=s, location=(x, y, z + s * 0.35))
    o = bpy.context.object; o.name = name
    o.scale = (rnd.uniform(0.9, 1.4), rnd.uniform(0.7, 1.1), rnd.uniform(0.5, 0.8))
    for v in o.data.vertices:
        v.co *= rnd.uniform(0.85, 1.12)
    o.data.materials.append(mat)
    return [o]


def ground(name, size, loc, mat):
    return plane(name, size, loc, mat)


def hills(name, y, x0, x1, base, height, mat, n=6, seed=1, depth=10.0, rows=6):
    """A rolling ridge (far hills, mountains) as one mesh facing the camera."""
    rnd = random.Random(seed)
    cols = n * 8 + 1
    tops = [rnd.uniform(0.4, 1.0) * height for _ in range(n + 2)]
    verts, faces = [], []
    for r in range(rows + 1):
        t = r / rows
        for i in range(cols):
            u = i / (cols - 1)
            k = u * n; a = int(k); f = k - a
            z = tops[a] * (1 - f) ** 2 + tops[a + 1] * f ** 2 + max(tops[a], tops[a + 1]) * 2 * f * (1 - f) * 0.9
            z += rnd.uniform(-0.05, 0.05) * height
            verts.append((x0 + u * (x1 - x0), y + t * depth, base + z * (1 - t * 0.5) - (height * 0.3 if r == 0 else 0)))
    for r in range(rows):
        for i in range(cols - 1):
            a = r * cols + i
            faces.append((a, a + cols, a + cols + 1, a + 1))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces)
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(mat)
    return o


def peaks(name, y, x0, x1, base, height, n=5, seed=1, snowline=0.6, rock_c=('#5a5a6a', '#3e3e4c'), snow_c='#f2f4fa'):
    """Sharp snowy peaks: a crest line with snow above `snowline` of each peak's height (material by height)."""
    rnd = random.Random(seed)
    m = mat_textured(name + '-rock', rock_c[0], rock_c[1], 0.3, 0.85, bump=0.3)
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    src = b.inputs['Base Color'].links[0].from_socket
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.4; nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    add = nt.nodes.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'; add.inputs[1].default_value = height * 0.25
    nt.links.new(nz.outputs['Fac'], add.inputs[0]); nt.links.new(sep.outputs['Z'], add.inputs[2])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = base + height * snowline; mr.inputs[2].default_value = base + height * snowline + height * 0.08
    nt.links.new(add.outputs[0], mr.inputs[0])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    nt.links.new(mr.outputs[0], mix.inputs['Factor']); nt.links.new(src, mix.inputs['A']); mix.inputs['B'].default_value = col(hexrgb(snow_c))
    nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    tops = [rnd.uniform(0.5, 1.0) * height for _ in range(n)]
    pts = [(x0, base)]
    for i, t_ in enumerate(tops):
        xc = x0 + (i + 0.5) * (x1 - x0) / n + rnd.uniform(-0.2, 0.2) * (x1 - x0) / n
        pts.append((xc - (x1 - x0) / n * 0.22, base + t_ * 0.55))
        pts.append((xc, base + t_))
        pts.append((xc + (x1 - x0) / n * 0.25, base + t_ * 0.5))
    pts.append((x1, base))
    verts = [(x_, y, z_) for x_, z_ in pts] + [(x_, y + height * 0.8, base + (z_ - base) * 0.3) for x_, z_ in pts]
    nn = len(pts)
    faces = [(i, i + 1, nn + i + 1, nn + i) for i in range(nn - 1)]
    faces.append(tuple(range(nn))[::-1])
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    sub = o.modifiers.new('s', 'SUBSURF'); sub.subdivision_type = 'SIMPLE'; sub.levels = 3; sub.render_levels = 3
    d = o.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new(name + '-n', 'CLOUDS'); tx.noise_scale = height * 0.12
    d.texture = tx; d.strength = height * 0.06
    return o


def fog_card(name, y, z0, h, color='#e8d8c8', alpha=0.35, width=None):
    """A soft haze band (a transparent gradient card) to push the far distance back."""
    width = width or half_width(y) * 2.4
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['UV'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements
    e[0].position = 0.0; e[0].color = (alpha, alpha, alpha, 1); e[1].position = 1.0; e[1].color = (0, 0, 0, 1)
    nt.links.new(sep.outputs['Y'], ramp.inputs[0])
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = col(hexrgb(color)); em.inputs[1].default_value = 1.0
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(ramp.outputs[0], mix.inputs[0]); nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2])
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(mix.outputs[0], o.inputs[0])
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-width / 2, 0, 0), (width / 2, 0, 0), (width / 2, 0, h), (-width / 2, 0, h)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); ob.location = (0, y, z0)
    ob.data.materials.append(m); ob.visible_shadow = False; ob.visible_diffuse = False
    return ob


def waterfall(name, x, y, z0, w, h, m=None):
    """A falling sheet of white water: streaky emissive-white with mist at the foot."""
    if m is None:
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (14, 1, 0.6)
        nt.links.new(tc.outputs['Object'], mp.inputs[0])
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3; nz.inputs['Detail'].default_value = 8
        nt.links.new(mp.outputs[0], nz.inputs['Vector'])
        ramp = nt.nodes.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements
        e[0].position = 0.35; e[0].color = col(hexrgb('#7e9aa8')); e[1].position = 0.7; e[1].color = col(hexrgb('#f6fbff'))
        nt.links.new(nz.outputs['Fac'], ramp.inputs[0]); nt.links.new(ramp.outputs[0], b.inputs['Base Color'])
        nt.links.new(ramp.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 0.35
        b.inputs['Roughness'].default_value = 0.25
    o = [box(name, (w, 0.3, h), (x, y, z0), m)]
    mist = mat_plain('mist', '#f4f8ff', rough=1.0, alpha=0.5)
    for k in range(5):
        o.append(sphere(name + f' mist{k}', w * 0.35, (x + (k - 2) * w * 0.25, y - 0.4, z0 + 0.1), mist, scale=(1.2, 0.6, 0.5), segs=16))
    return o


# ---------------------------------------------------------------- people far off
# Every person in a background is a black silhouette of the game's own Rive cast in medieval garb (the crowd sheet
# scripts/medieval-crowd renders: assets/arrivals/crowd.png and src/classic/arrival-crowd.json), stood up as a card
# facing the camera. Never a drawn or modelled stand-in figure.
_SHEET = None


def _sheet():
    global _SHEET
    if _SHEET is None:
        from PIL import Image
        meta = json.load(open(os.path.join(ROOT, 'src', 'classic', 'arrival-crowd.json')))
        im = Image.open(os.path.join(ROOT, 'assets', 'arrivals', 'crowd.png')).convert('LA')
        d = os.path.join(TEX, 'crowd')
        os.makedirs(d, exist_ok=True)
        people = []
        for i, q in enumerate(meta['people']):
            f = os.path.join(d, f'p{i}.png')
            if not os.path.exists(f):
                a = im.crop((q['x'], q['y'], q['x'] + q['w'], q['y'] + q['h'])).getchannel('A')
                out = Image.new('RGBA', a.size, (0, 0, 0, 0))
                out.putalpha(a)
                out.save(f)
            people.append(dict(q, file=f))
        _SHEET = (meta['tall'], people)
    return _SHEET


def _sil_mat(i, color, cut):
    name = f'sil-{i}-{color}-{cut:.2f}'
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    tall, people = _sheet()
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = (*hexrgb(color), 1)
    b.inputs['Roughness'].default_value = 0.95
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(people[i]['file'], check_existing=True)
    t.extension = 'CLIP'
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(t.outputs['Alpha'], mix.inputs['Fac'])
    nt.links.new(tr.outputs['BSDF'], mix.inputs[1])
    nt.links.new(b.outputs['BSDF'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    return m


def silhouette(name, x, y, h=1.75, pose=None, rnd=None, z=0.0, seated=False, color='#120c0a', index=None):
    """One of the cast's silhouettes standing at (x, y) on z, `h` metres tall to the top of the head (arms up and banners
    reach higher). pose: stand, clap, cheer, film (a hand raised, some with a banner or torch) or dance."""
    tall, people = _sheet()
    rnd = rnd or random.Random(zlib.crc32(name.encode()))
    if index is None:
        pool = [i for i, q in enumerate(people) if pose is None or q['pose'] == pose] or list(range(len(people)))
        index = rnd.choice(pool)
    q = people[index]
    s = h / tall                                   # metres per sheet pixel
    w, ht = q['w'] * s, q['h'] * s
    fx, fy = q['footX'] * s, q['footY'] * s        # the feet's point in the crop
    cut = 0.45 if seated else 0.0                  # sat behind a table: only the top half shows, from seat height
    left, right = x - fx, x - fx + w
    if seated:
        bottom, top = z + 0.45, z + 0.45 + ht * (1 - cut)
    else:
        bottom, top = z - (ht - fy), z - (ht - fy) + ht
    me = bpy.data.meshes.new(name)
    me.from_pydata([(left, y, bottom), (right, y, bottom), (right, y, top), (left, y, top)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for loop, co in zip(me.loops, ((0, cut), (1, cut), (1, 1), (0, 1))):
        uv.data[loop.index].uv = co
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(_sil_mat(index, color, cut))
    if rnd.random() < 0.5:                         # mirror half of them so the same figure reads differently
        for d in uv.data:
            d.uv = (1 - d.uv[0], d.uv[1])
    return [obj]


def crowd(name, x0, x1, y, z=0.0, h=1.7, step=0.42, rows=1, row_step=0.6, rise=0.0, poses=('stand', 'cheer', 'clap', 'film', 'dance'),
          weights=None, seed=1, jitter=0.12, hvar=0.08):
    """A dense crowd of silhouettes in rows from x0 to x1, the first row at depth y and height z; each row back is
    row_step deeper and `rise` higher (stands). Shoulder to shoulder at the default step."""
    rnd = random.Random(seed)
    objs = []
    for r in range(rows):
        x = x0 + rnd.uniform(0, step)
        k = 0
        while x < x1:
            pose = rnd.choices(poses, weights=weights)[0] if weights else rnd.choice(poses)
            objs += silhouette(f'{name} {r}-{k}', x + rnd.uniform(-jitter, jitter), y + r * row_step + rnd.uniform(-0.05, 0.05),
                               h * rnd.uniform(1 - hvar, 1 + hvar * 0.6), pose, rnd, z=z + r * rise)
            x += step * rnd.uniform(0.8, 1.15)
            k += 1
    return objs


def figure(name, x, y, h=1.75, mat=None, cloak=True, hood=False, seated=False, rot=0.0):
    """A lone background person: one of the cast's silhouettes (standing, or sat behind a table)."""
    return silhouette(name, x, y, h, 'stand', seated=seated)


# ---------------------------------------------------------------- export
def paint_layers(room_id, warm=(1.0, 0.92, 0.8), shadow='#3a2a3e', haze=None, strength=1.0):
    """The painterly finish on every exported layer, the same on each so props match the set: a light mode filter
    (flattens texture into brush-like patches), warm highlights, coloured shadows, and soft edges re-sharpened."""
    import numpy as np
    from PIL import Image, ImageFilter
    d = os.path.join(ROOT, 'assets', 'scene', 'locations', room_id)
    meta = json.load(open(os.path.join(OUT, room_id + '.json')))
    sh = np.array(hexrgb(shadow)) ** (1 / 2.2)
    for e in meta:
        p = os.path.join(d, e['file'])
        im = Image.open(p).convert('RGBA')
        a = im.getchannel('A')
        rgb = im.convert('RGB').filter(ImageFilter.ModeFilter(5)).filter(ImageFilter.SMOOTH_MORE)
        rgb = rgb.filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=3))
        x = np.asarray(rgb).astype(np.float32) / 255
        lum = x @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        s_ = np.clip(1 - lum * 2.4, 0, 1)[..., None] * 0.22 * strength
        x = x * (1 - s_) + sh * s_ * np.maximum(x.mean(-1, keepdims=True) + 0.15, 0.15)
        hi = np.clip((lum - 0.5) * 2, 0, 1)[..., None] * 0.25 * strength
        x = x * (1 - hi) + x * np.array(warm) * hi
        if haze:
            hc, amt = haze
            ys = np.arange(e['y'], e['y'] + x.shape[0], dtype=np.float32)
            band = np.exp(-((ys - HORIZON) / 240.0) ** 2)[:, None, None] * amt
            x = x * (1 - band) + np.array(hexrgb(hc)) ** (1 / 2.2) * band
        out = Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8), 'RGB')
        out.putalpha(a)
        if e['name'] in ('Floor', 'Wall'):
            out = out.convert('RGB')
        out.save(p)


def to_webp(room_id, quality=80):
    """Convert the exported PNG layers to webp (app size) and rewrite the layer list to match."""
    from PIL import Image
    d = os.path.join(ROOT, 'assets', 'scene', 'locations', room_id)
    meta_p = os.path.join(OUT, room_id + '.json')
    meta = json.load(open(meta_p))
    for e in meta:
        if e['file'].endswith('.png'):
            src = os.path.join(d, e['file'])
            im = Image.open(src)
            dst = e['file'][:-4] + '.webp'
            if im.mode == 'RGBA':
                im.save(os.path.join(d, dst), 'WEBP', quality=quality, method=6, exact=False)
            else:
                im.convert('RGB').save(os.path.join(d, dst), 'WEBP', quality=quality, method=6)
            os.remove(src)
            e['file'] = dst
    json.dump(meta, open(meta_p, 'w'), indent=1)


def preview(room_id):
    """Composite the finished layers (Wall, Floor, then props back to front) into a preview jpg."""
    from PIL import Image
    d = os.path.join(ROOT, 'assets', 'scene', 'locations', room_id)
    meta = json.load(open(os.path.join(OUT, room_id + '.json')))
    comp = Image.new('RGBA', (1920, 1080))
    for e in reversed(meta):
        comp.alpha_composite(Image.open(os.path.join(d, e['file'])).convert('RGBA'), (e['x'], e['y']))
    comp.convert('RGB').resize((960, 540), Image.LANCZOS).save(os.path.join(PREVIEWS, room_id + '.jpg'), quality=86)


def clear_layers(room_id):
    d = os.path.join(ROOT, 'assets', 'scene', 'locations', room_id)
    if os.path.isdir(d):
        for f in os.listdir(d):
            if f.startswith('layer-'):
                os.remove(os.path.join(d, f))


def keep_in_frame(room, frac=0.39):
    """Slide each prop group sideways so it sits in the frame's outer thirds (centre about 330 or 1590 px), clear of
    the two of you in the middle and not cut off at the edge."""
    for name, objs in room.props:
        bpy.context.view_layer.update()
        pts = [o.matrix_world.translation.copy() for o in objs]
        if not pts:
            continue
        cx = sum(p.x for p in pts) / len(pts); cy = max(1.0, sum(p.y for p in pts) / len(pts))
        lim = frac * cy
        if abs(cx) > lim:
            dx = (lim if cx > 0 else -lim) - cx
            for o in objs:
                if o.parent is None:
                    o.location.x += dx


def run(scenes):
    which = [a for a in ARGS if not a.startswith('--')] or list(scenes)
    for name in which:
        builder, room_id = scenes[name]
        if '--resume' in ARGS and os.path.exists(os.path.join(PREVIEWS, room_id + '.jpg')):
            continue
        r, look = builder()
        keep_in_frame(r)
        sc = bpy.context.scene
        # This Mac renders on the CPU (and shares it): render at 60% with 24 samples and the denoiser; the export scales
        # the layers back to 1920 x 1080 and the painterly finish hides the difference. --full renders at 100%.
        if '--full' not in ARGS:
            sc.render.resolution_percentage = 60
            sc.cycles.samples = 24
        if roomkit.QUICK:
            sc.cycles.samples = 12
            sc.render.resolution_percentage = 40
        if '--check' in ARGS:
            bpy.context.scene.render.filepath = os.path.join(OUT, r.id + '-check.png')
            bpy.ops.render.render(write_still=True)
            continue
        clear_layers(r.id)
        r.render()
        r.export(bloom=0.22 if look in ('night', 'torch') else 0.12)
        paint_layers(r.id, **({'haze': ('#F6C89A', 0.10)} if look == 'golden' else {}))
        to_webp(r.id)
        preview(r.id)
        print('ROOM DONE', r.id, flush=True)
