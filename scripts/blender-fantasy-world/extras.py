"""Fantasy World's smaller rendered art, in the family's glossy style:

  dock-home dock-live dock-apps dock-life dock-next   the tab dock icons (assets/live/dock/*.webp, 192 x 192, transparent)
  realm-westeros realm-middleearth realm-continent    the three realm app icons (assets/apps/twitch.webp, youtube.png,
                                                     kick.webp, 360 x 360, full bleed)
  hero-<name>                                        the Deeds tab hero art (assets/vice/live-<name>.webp, 960 x 540)

    GL_PYPATH=~/CodeForge/blender-pylib /Applications/Blender.app/Contents/MacOS/Blender -b \
        --python scripts/blender-fantasy-world/extras.py -- [names ...] [--quick]

No franchise logos: the crown, the tree and the wolf medallion are our own simple charges.
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import placekit as P            # noqa: E402
from placekit import *          # noqa: F401,F403,E402
import roomkit                  # noqa: E402
import bpy                      # noqa: E402
from mathutils import Vector    # noqa: E402

ROOT = P.ROOT
WORK = os.path.join(P.OUT, 'extras')
os.makedirs(WORK, exist_ok=True)


def scene(w, h, samples=64, transparent=False, world='#101018', strength=0.4):
    sc = roomkit.reset(samples=samples)
    P.gpu(sc)
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 50 if P.roomkit.QUICK else 100
    sc.render.film_transparent = transparent
    world_color(hexrgb(world), strength)
    return sc


def cam(loc, target, lens=50):
    c = bpy.data.cameras.new('Cam'); c.lens = lens; c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.clip_end = 3000
    o = bpy.data.objects.new('Cam', c); bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o
    return o


def gloss(name, color, rough=0.12, metal=0.0):
    return mat_plain(name, color, rough=rough, metal=metal, coat=1.0)


def studio(key=900, rim=400):
    area_light('Key', (-3, -5, 6), (4, 4), key, hexrgb('#FFF4E8'), rot=(45, 0, -30))
    area_light('Rim', (4, 3, 3), (3, 3), rim, hexrgb('#B8C8FF'), rot=(-60, 0, 130))
    area_light('Under', (0, -4, -2), (4, 2), key * 0.25, hexrgb('#FFE0C0'), rot=(115, 0, 0))


def save(sc, out, size=None, fmt='WEBP', q=90):
    png = os.path.join(WORK, os.path.basename(out) + '.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    from PIL import Image
    im = Image.open(png)
    if size:
        im = im.resize(size, Image.LANCZOS)
    if fmt == 'PNG':
        im.save(out, optimize=True)
    else:
        im.save(out, 'WEBP', quality=q, method=6)
    print('WROTE', out, flush=True)


def smooth_bevel(o, w=0.08, seg=5):
    roomkit.bevel(o, w, seg)
    return o


# ---------------------------------------------------------------- dock icons
def dock_home():
    sc = scene(384, 384, transparent=True)
    walls = gloss('home-wall', '#F2B46A'); roof = gloss('home-roof', '#C8452E'); door = gloss('home-door', '#6A3A1E')
    smooth_bevel(box('Walls', (2.0, 1.6, 1.3), (0, 0, 0), walls), 0.18)
    from roomkit import mesh
    r = mesh('Roof', [(-1.3, -1.0, 1.2), (1.3, -1.0, 1.2), (0, -1.0, 2.4), (-1.3, 1.0, 1.2), (1.3, 1.0, 1.2), (0, 1.0, 2.4)],
             [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], roof)
    smooth_bevel(r, 0.16)
    d = cyl('Door', 0.35, 0.1, (0.2, -0.82, 0.5), door, verts=32, rot=(90, 0, 0)); smooth_bevel(d, 0.04)
    smooth_bevel(box('Door low', (0.7, 0.1, 0.5), (0.2, -0.82, 0.0), door), 0.04)
    smooth_bevel(box('Chimney', (0.3, 0.3, 0.8), (-0.6, 0.2, 1.6), roof), 0.08)
    cyl('Window', 0.22, 0.08, (-0.55, -0.82, 0.75), lit('home-win', '#FFD27A', 3), verts=32, rot=(90, 0, 0))
    studio()
    cam((3.6, -5.2, 3.0), (0, 0, 0.95), 52)
    save(sc, os.path.join(ROOT, 'assets/live/dock/home.webp'), (192, 192))


def dock_live():
    """The Deeds tab: a glossy shield."""
    sc = scene(384, 384, transparent=True)
    red = gloss('sh-red', '#C8202E'); gold = gloss('sh-gold', '#F2B23A', 0.15, 0.8)
    from roomkit import mesh
    pts = []
    for i in range(25):
        t = i / 24
        x = -1 + 2 * t
        pts.append((x, 1.0))
    outline = [(-1.0, 1.0), (1.0, 1.0), (1.0, 0.1), (0.75, -0.6), (0.0, -1.25), (-0.75, -0.6), (-1.0, 0.1)]
    def plate(name, s, y, m, d):
        vs = [(x * s, y, z * s) for x, z in outline] + [(x * s, y + d, z * s) for x, z in outline]
        n = len(outline)
        fs = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        o = mesh(name, vs, fs, m)
        sub = o.modifiers.new('s', 'SUBSURF'); sub.levels = 2; sub.render_levels = 3
        for p in o.data.polygons: p.use_smooth = True
        return o
    plate('Rim', 1.0, 0.0, gold, 0.35)
    plate('Field', 0.86, -0.08, red, 0.3)
    # a gold star charge
    star = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = 0.42 if i % 2 == 0 else 0.18
        star.append((math.cos(a) * r, math.sin(a) * r + 0.05))
    vs = [(x, -0.14, z) for x, z in star] + [(x, -0.04, z) for x, z in star]
    n = 10
    fs = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    s = mesh('Star', vs, fs, gold); smooth_bevel(s, 0.03, 3)
    studio()
    cam((1.0, -4.0, 0.6), (0, 0, -0.1), 50)
    save(sc, os.path.join(ROOT, 'assets/live/dock/live.webp'), (192, 192))


def dock_apps():
    """The apps tab: a glossy blue tome with a gold clasp."""
    sc = scene(384, 384, transparent=True)
    blue = gloss('tome-blue', '#2E62D8'); page = gloss('tome-page', '#F4E8C8', 0.4); gold = gloss('tome-gold', '#F2B23A', 0.15, 0.8)
    smooth_bevel(box('Cover', (1.5, 0.6, 2.0), (0, 0, -1.0), blue), 0.14)
    smooth_bevel(box('Pages', (1.36, 0.5, 1.84), (0.1, -0.0, -0.92), page), 0.04)
    smooth_bevel(box('Clasp', (0.5, 0.7, 0.3), (0.62, 0, -0.15), gold), 0.08)
    sphere('Gem', 0.16, (0, -0.33, 0.25), gloss('tome-gem', '#D82E5A'), scale=(1, 0.5, 1))
    for z in (-0.85, 0.75):
        smooth_bevel(box('Corner', (1.56, 0.66, 0.12), (0, 0, z), gold), 0.04)
    studio()
    cam((2.0, -4.1, 1.1), (0, 0, -0.05), 48)
    save(sc, os.path.join(ROOT, 'assets/live/dock/apps.webp'), (192, 192))


def dock_life():
    """The life tab: a glossy potion flask."""
    sc = scene(384, 384, transparent=True)
    glass = gloss('flask', '#8E4AE8', 0.08); cork = gloss('cork', '#B07A44', 0.5); gold = gloss('fl-gold', '#F2B23A', 0.15, 0.8)
    sphere('Belly', 0.95, (0, 0, -0.35), glass, segs=48)
    cyl('Neck', 0.32, 0.8, (0, 0, 0.45), glass, verts=32)
    smooth_bevel(cyl('Cork', 0.36, 0.35, (0, 0, 1.2), cork, verts=32), 0.06)
    roomkit.bevel(cyl('Collar', 0.4, 0.14, (0, 0, 1.08), gold, verts=32), 0.04)
    sphere('Shine', 0.18, (-0.42, -0.72, 0.0), mat_emit('shine', '#FFFFFF', 2.5), scale=(0.6, 0.3, 1.2))
    studio()
    cam((0.9, -5.2, 0.6), (0, 0, 0.1), 50)
    save(sc, os.path.join(ROOT, 'assets/live/dock/life.webp'), (192, 192))


def dock_next():
    """Next Week: a glossy gold hourglass."""
    sc = scene(384, 384, transparent=True)
    gold = gloss('hg-gold', '#F2B23A', 0.15, 0.85); glass = gloss('hg-glass', '#CFE6FF', 0.05); sand = gloss('hg-sand', '#F4D27A', 0.5)
    for z in (-1.25, 1.05):
        smooth_bevel(cyl('Plate', 0.95, 0.2, (0, 0, z), gold, verts=48), 0.06)
    for a in range(3):
        ang = a / 3 * math.tau + 0.4
        cyl('Post', 0.07, 2.1, (math.cos(ang) * 0.78, math.sin(ang) * 0.78, -1.05), gold, verts=16)
    cyl('Bulb low', 0.62, 1.05, (0, 0, -1.05), glass, verts=48, r2=0.08)
    cyl('Bulb high', 0.08, 1.05, (0, 0, 0.0), glass, verts=48, r2=0.62)
    cyl('Sand low', 0.5, 0.35, (0, 0, -1.03), sand, verts=48, r2=0.3)
    cyl('Sand high', 0.15, 0.4, (0, 0, 0.12), sand, verts=48, r2=0.42)
    studio()
    cam((1.0, -5.4, 0.8), (0, 0, -0.1), 50)
    save(sc, os.path.join(ROOT, 'assets/live/dock/next.webp'), (192, 192))


# ---------------------------------------------------------------- realm icons
def draw_crown(d, cx, cy, r, fill):
    d.polygon([(cx - r, cy + r * .5), (cx - r, cy - r * .4), (cx - r * .5, cy + r * .05), (cx, cy - r * .7), (cx + r * .5, cy + r * .05),
               (cx + r, cy - r * .4), (cx + r, cy + r * .5)], fill=fill)
    for x, y in ((cx - r, cy - r * .5), (cx, cy - r * .82), (cx + r, cy - r * .5)):
        d.ellipse((x - r * .12, y - r * .12, x + r * .12, y + r * .12), fill=fill)
    d.rectangle((cx - r, cy + r * .58, cx + r, cy + r * .78), fill=fill)


def draw_tree(d, cx, cy, r, fill):
    """A tree of our own: a trunk with three crowns of seven leaves, and a ring of small stars round it."""
    d.rectangle((cx - r * .07, cy - r * .1, cx + r * .07, cy + r * .9), fill=fill)
    for k in range(-3, 4):
        a = -math.pi / 2 + k * 0.38
        x2, y2 = cx + math.cos(a) * r * .85, cy - r * .05 + math.sin(a) * r * .85
        d.line((cx, cy + r * .05, x2, y2), fill=fill, width=int(r * .08))
        d.ellipse((x2 - r * .12, y2 - r * .12, x2 + r * .12, y2 + r * .12), fill=fill)
    for k in range(5):
        a = math.pi * 0.85 + k * 0.33
        x, y = cx + math.cos(a) * r * 1.05, cy + math.sin(a) * r * .2 - r * .9
    for sx in (-1, 1):
        d.line((cx, cy + r * .9, cx + sx * r * .35, cy + r * 1.0), fill=fill, width=int(r * .07))


def draw_wolf(d, cx, cy, r, fill, bg):
    """A round medallion with a wolf's head of our own, facing left."""
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=fill)
    d.ellipse((cx - r * .86, cy - r * .86, cx + r * .86, cy + r * .86), fill=bg)
    s = r * .78
    head = [(cx - s * .9, cy + s * .05), (cx - s * .35, cy - s * .2), (cx - s * .15, cy - s * .75), (cx + s * .05, cy - s * .35),
            (cx + s * .3, cy - s * .8), (cx + s * .4, cy - s * .2), (cx + s * .6, cy + s * .35), (cx + s * .2, cy + s * .75),
            (cx - s * .1, cy + s * .45), (cx - s * .55, cy + s * .35), (cx - s * .9, cy + s * .2)]
    d.polygon(head, fill=fill)
    d.ellipse((cx - s * .02, cy - s * .12, cx + s * .12, cy - s * .02), fill=bg)


def realm(key, out, field, bg, charge_fn, fmt='WEBP'):
    sc = scene(720, 720, samples=64, world=bg, strength=0.6)
    w, h = 300, 700

    def draw(im, d):
        d.rectangle((0, 0, w, h), fill=field)
        d.rectangle((int(w * .05), int(h * .02), int(w * .95), int(h * .98)), outline='#E8B84A', width=int(w * .035))
        charge_fn(d, w / 2, h * .4, w * .3)
    path = P.tex('realm-' + key, w, h, draw)
    # a big hanging banner filling the icon, its rod across the top, on a glossy back
    back = mat_plain('back-' + key, bg, rough=0.35, coat=0.6)
    roomkit.plane('Back', (20, 20), (0, 1.5, 0), back, rot=(90, 0, 0))
    nx, nz = 24, 16
    verts, faces, uvs = [], [], []
    bw, bh = 2.2, 3.6
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            z = 1.8 - bh * (1 - v)
            if v == 0:
                z = 1.8 - bh + bh * 0.18 * (1 - abs(2 * u - 1))
            verts.append((-bw / 2 + u * bw, 0.06 * math.sin(u * math.pi * 5) * (0.5 + 0.5 * (1 - v)), z)); uvs.append((u, v))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new('Banner'); me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new()
    for poly in me.polygons:
        for li in poly.loop_indices:
            uv.data[li].uv = uvs[me.loops[li].vertex_index]
        poly.use_smooth = True
    o = bpy.data.objects.new('Banner', me); bpy.context.collection.objects.link(o)
    m = mat_image('banner-' + key, path, rough=0.45); m.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0.6
    o.data.materials.append(m)
    gold = mat_plain('rod-gold', '#F2B23A', rough=0.15, metal=0.9, coat=1.0)
    rod('Rod', (-1.45, -0.05, 1.85), (1.45, -0.05, 1.85), 0.07, gold)
    for sx in (-1, 1):
        sphere('Finial', 0.13, (sx * 1.5, -0.05, 1.85), gold, segs=24)
    studio(1100, 500)
    cam((0, -6.1, 0.05), (0, 0, 0.0), 50)
    save(sc, os.path.join(ROOT, out), (360, 360), fmt)


def realm_westeros():
    realm('westeros', 'assets/apps/twitch.webp', '#9A1420', '#3A0A10', lambda d, x, y, r: draw_crown(d, x, y, r, '#F2C25A'))


def realm_middleearth():
    realm('middleearth', 'assets/apps/youtube.png', '#1E6A34', '#0A2A14', lambda d, x, y, r: draw_tree(d, x, y, r, '#F4F2EA'), fmt='PNG')


def realm_continent():
    realm('continent', 'assets/apps/kick.webp', '#1E3E8A', '#0A1636', lambda d, x, y, r: draw_wolf(d, x, y, r * 1.05, '#D8DCE4', '#1E3E8A'))


# ---------------------------------------------------------------- Deeds heroes (960 x 540)
def hero_scene(world='#C9A9A0', ws=0.6, sky_stops=None, sun=(80, 0, -40), energy=4.0, sun_c='#FFB46A', samples=48):
    sc = scene(960, 540, samples=samples, world=world, strength=ws)
    if energy:
        sun_light('Sun', sun, energy, hexrgb(sun_c), 2.0)
    roomkit.camera(1.4, 300, 30)
    if sky_stops:
        P.sky(sky_stops, y=160)
    return sc


def knight(name, x, y, color='#8a1e1e', h=1.85, mounted=False, lance=False, flip=1):
    """A knight in armour: a steel body, a surcoat in his colour, a helm with a plume; on a horse when mounted."""
    steel = mat_plain('k-steel', '#a8acb4', rough=0.25, metal=1.0)
    coat = mat_plain('k-coat-' + color, color, rough=0.7, sheen=0.5)
    z = 0.0
    o = []
    if mounted:
        horse = mat_plain('horse-' + color, '#4a3424', rough=0.6)
        bard = mat_plain('bard-' + color, color, rough=0.7, sheen=0.5)
        o.append(box(name + ' horse body', (1.9, 0.7, 0.8), (x, y, 1.0), horse, bev=0.25))
        o.append(box(name + ' barding', (2.0, 0.76, 0.6), (x, y, 0.75), bard, bev=0.1))
        o.append(box(name + ' neck', (0.4, 0.4, 1.0), (x + flip * 0.9, y, 1.5), horse, rot=(0, flip * 30, 0), bev=0.12))
        o.append(box(name + ' head', (0.6, 0.3, 0.3), (x + flip * 1.3, y, 2.25), horse, rot=(0, flip * -20, 0), bev=0.1))
        for dx in (-0.7, 0.7):
            for dy in (-0.22, 0.22):
                o.append(cyl(name + ' leg', 0.08, 1.0, (x + dx, y + dy, 0), horse, verts=10))
        z = 1.6
        h *= 0.7
    o.append(cyl(name + ' body', 0.24, h * 0.55, (x, y, z + (0 if mounted else h * 0.25)), coat, verts=16, r2=0.2))
    if not mounted:
        for dx in (-0.1, 0.1):
            o.append(cyl(name + ' leg', 0.08, h * 0.28, (x + dx, y, 0), steel, verts=10))
    top = z + (h * 0.55 if mounted else h * 0.8)
    o.append(sphere(name + ' shoulders', 0.3, (x, y, top - 0.05), steel, scale=(1.1, 0.7, 0.45), segs=16))
    o.append(cyl(name + ' helm', 0.14, 0.3, (x, y, top + 0.02), steel, verts=16))
    o.append(sphere(name + ' plume', 0.1, (x - flip * 0.05, y, top + 0.4), coat, scale=(1.4, 0.6, 1.8), segs=12))
    if lance:
        o.append(rod(name + ' lance', (x - flip * 0.2, y - 0.2, top - 0.3), (x + flip * 3.4, y - 0.4, top - 0.1), 0.05, mat_plain('lance-' + color, '#e8d8b0', rough=0.5), r2=0.015))
    return o


def hero_hero():
    """A hero on a ridge at dawn."""
    hero_scene(sky_stops=[(0, '#FFD8A0'), (0.15, '#F8A878'), (0.4, '#C88AA0'), (0.75, '#6A70A8'), (1, '#343A70')], sun=(86, 0, 160), energy=3.0)
    hills('Ridge', 8, -12, 12, -1.5, 2.4, mat_textured('ridge', '#3a3a3a', '#262426', 3, 0.9), n=2, seed=4, depth=6)
    hills('Far hills', 40, -50, 50, -2, 6, mat_textured('farhill', '#6a6a8a', '#58587a', 2, 0.9), n=5, seed=8, depth=20)
    peaks('Far peaks', 120, -140, 140, -2, 30, 7, seed=3, rock_c=('#7a7a9a', '#5e5e7e'))
    fog_card('Dawn haze', 30, -2, 10, '#FFD8B0', 0.5)
    sil = mat_plain('hero-sil', '#140e0c', rough=0.8)
    hills('Near ridge', 5.5, -8, 8, -1.2, 1.4, mat_textured('ridge2', '#2a2826', '#1c1a1a', 3, 0.9), n=2, seed=7, depth=3)
    figure('Hero', 0.8, 6.2, 1.9, sil)
    for o in [bpy.data.objects[n] for n in ('Hero', 'Hero shoulders', 'Hero head')]:
        o.location.z += 0.2
    rod('Sword', (1.2, 6.1, 1.3), (1.9, 6.1, 2.8), 0.03, sil)
    banner('Hero cloak', 0.45, 6.3, 1.75, 0.5, 1.3, '#7a1418', '#7a1418', 'star', '#7a1418')
    save(bpy.context.scene, os.path.join(ROOT, 'assets/vice/live-hero.webp'))


def hero_premiere():
    """A tourney joust."""
    hero_scene(sky_stops=P.GOLDEN_SKY)
    plane('Field', (80, 60), (0, 28, 0), grass('j-grass', '#7a8a3e', '#5e6e2c'))
    plane('Lists', (40, 2.6), (0, 9, 0.01), mat_textured('j-sand', '#c8a878', '#a88a5a', 6, 0.9))
    box('Tilt', (30, 0.15, 1.3), (0, 9, 0), mat_wood('tilt', '#7a5230', '#46301a'))
    knight('Red knight', -2.4, 8.6, '#8a1e1e', mounted=True, lance=True, flip=1)
    knight('Blue knight', 2.6, 9.4, '#1e3a7a', mounted=True, lance=True, flip=-1)
    for r in range(3):
        box('Stand', (24, 1, 0.5 + r * 0.6), (0, 15 + r, 0), mat_wood('stand', '#6a4224', '#36200e'))
        for k in range(30):
            figure(f'Crowd {r}{k}', -11 + k * 0.75, 15 + r, 1.2, mat_plain(f'cr{k % 3}', ['#3a2a3a', '#4a2a1a', '#2a3a4a'][k % 3]), cloak=False)
            for suffix in ('', ' shoulders', ' head'):
                bpy.data.objects[f'Crowd {r}{k}{suffix}'].location.z += 0.5 + r * 0.6
    box('Canopy', (24, 3.5, 0.1), (0, 16.2, 4.2), cloth('j-can', '#8a1e1e'))
    for k in range(8):
        x = -12 + k * 3.4
        rod('Pole', (x, 13, 0), (x, 13, 4.6), 0.04, mat_wood('pole', '#6a4224', '#36200e'))
        mesh('Pennant', [(x, 13, 4.5), (x + 1.2, 13, 4.2), (x, 13, 3.9)], [(0, 1, 2)], cloth(f'pn{k % 3}', ['#8a1e1e', '#1e3a7a', '#b08a1e'][k % 3]))
    save(bpy.context.scene, os.path.join(ROOT, 'assets/vice/live-premiere.webp'))


def hero_irl24():
    """A road journey through hills."""
    hero_scene(sky_stops=[(0, '#FFE6B8'), (0.3, '#B8D0E8'), (1, '#6A90C8')], sun=(60, 0, -50), energy=4.5, sun_c='#FFE0B0')
    plane('Meadow', (120, 120), (0, 58, 0), grass('r-grass', '#7a9a44', '#5e7e30'))
    road = mat_textured('road', '#b8a07a', '#9a845e', 5, 0.9)
    mesh('Road', [(-0.9, 2, 0.01), (1.6, 2, 0.01), (6, 60, 0.01), (5.2, 60, 0.01)], [(0, 1, 2, 3)], road)
    hills('Hills', 25, -60, 60, -0.5, 6, mat_textured('r-hill', '#6a8a3a', '#56722e', 2, 0.9), n=5, seed=2, depth=20)
    hills('Far hills', 60, -100, 100, -1, 12, mat_textured('r-far', '#7a9ab0', '#6a8aa0', 2, 0.9), n=6, seed=6, depth=30)
    for k in range(10):
        tree(f'Tree {k}', random.Random(k).uniform(-16, 16) + (6 if k % 2 else -6), 10 + k * 3, 6, 'oak', random.Random(k))
    sil = mat_plain('trav', '#2a1e16', rough=0.8)
    figure('Traveller', 0.8, 7, 1.8, sil, hood=True); figure('Companion', 1.5, 8, 1.6, sil)
    rod('Staff', (1.1, 7, 0), (1.2, 7, 2.0), 0.03, sil)
    save(bpy.context.scene, os.path.join(ROOT, 'assets/vice/live-irl24.webp'))


def hero_charity():
    """A relief wagon of grain at a city gate."""
    hero_scene(sky_stops=P.GOLDEN_SKY)
    plane('Road', (80, 60), (0, 28, 0), cobbles('c-cob', '#9a8a76', '#7a6a58'))
    st = stone('c-wall', '#a89a86', '#8a7e6c')
    box('City wall', (40, 2, 9), (0, 14, 0), st)
    box('Gate arch', (4, 0.2, 5), (0, 12.9, 0), lit('c-gate', '#ffd8a0', 1.2))
    for sx in (-1, 1):
        P.tower('Gate tower', sx * 4, 13, 2.2, 12, st, mat_plain('c-roof', '#7a2e22', rough=0.6), 4)
    wood = mat_wood('wagon', '#7a5230', '#46301a')
    box('Wagon bed', (3.2, 1.6, 0.8), (-0.8, 8, 0.7), wood, bev=0.03)
    for dx in (-1.9, 0.3):
        for dy in (-0.85, 0.85):
            cyl('Wheel', 0.6, 0.1, (dx, 8 + dy, 0.6), wood, verts=24, rot=(90, 0, 0))
    for k in range(9):
        sack(f'Grain {k}', -2.0 + (k % 3) * 0.8, 7.6 + (k // 3) * 0.5, 1.4 + (k // 3) * 0.1)
    figure('Carter', 1.6, 7.4, 1.75); figure('Gate guard', 2.6, 12, 1.85); figure('Townsfolk', -3.6, 10, 1.6, hood=True)
    save(bpy.context.scene, os.path.join(ROOT, 'assets/vice/live-charity.webp'))


def hero_subathon():
    """A night vigil on an ice wall with torches."""
    hero_scene(world='#1a2040', ws=0.5, sky_stops=[(0, '#3a4a7a'), (0.4, '#1a2448'), (1, '#080c20')], sun=(40, 0, 30), energy=0.4, sun_c='#A8C0FF')
    ice = mat_textured('ice', '#cfe4f4', '#9ec0dc', 2, 0.2, bump=0.4, coat=0.6)
    plane('Wall top', (60, 8), (0, 7, 0), snow('w-snow'))
    box('Parapet', (60, 0.6, 1.0), (0, 10.4, 0), ice)
    plane('Below', (200, 200), (0, 100, -40), snow('far-snow'))
    hills('Far forest', 60, -80, 80, -40, 14, mat_textured('forest', '#1a2a2a', '#0e1a1a', 3, 0.9), n=6, seed=3, depth=30)
    rnd = random.Random(5)
    for k in range(120):
        sphere('Star', 0.12, (rnd.uniform(-60, 60), 150, rnd.uniform(5, 60)), lit('star', '#ffffff', 10), segs=6)
    sil = mat_plain('watch', '#0c0c10', rough=0.8)
    for k, x in enumerate((-3.5, 0.8, 4.4)):
        figure(f'Watchman {k}', x, 9.6, 1.85, sil, hood=True)
        cyl('Torch', 0.04, 1.6, (x + 0.4, 9.5, 0), mat_wood('t', '#4a2e18', '#2a180a'), verts=8)
        flame('Torch fire', x + 0.4, 9.5, 1.6, 2.5, 200)
    save(bpy.context.scene, os.path.join(ROOT, 'assets/vice/live-subathon.webp'))


def hero_fightcard():
    """A monster contract: a griffin in a ruined village."""
    hero_scene(sky_stops=[(0, '#E8B890'), (0.3, '#A88A9A'), (1, '#4A4A6A')], energy=3.0)
    plane('Ground', (80, 60), (0, 28, 0), mat_textured('mud', '#6a5a44', '#4e4232', 4, 0.9, bump=0.4))
    burnt = mat_textured('burnt', '#3a2e26', '#22201c', 3, 0.9)
    for k, x in enumerate((-9, -4.5, 5, 10)):
        box(f'Ruin {k}', (3.2, 3, 2.5 + (k % 2) * 1.5), (x, 14, 0), plaster(f'r{k}', '#a89880', '#887860'))
        for j in range(3):
            rod('Rafter', (x - 1.5 + j, 14, 3), (x - 1 + j * 0.8, 14, 4.6), 0.08, burnt)
    gr = mat_plain('griffin', '#6a4a2a', rough=0.7); wing = mat_plain('wing', '#8a6a3a', rough=0.75); beak = mat_plain('beak', '#d8a83a', rough=0.4)
    sphere('Griffin body', 1.0, (0.8, 11, 1.6), gr, scale=(1.6, 0.8, 0.8), segs=24)
    sphere('Griffin head', 0.45, (-0.9, 11, 2.6), mat_plain('ghead', '#e8e0d0', rough=0.7), segs=20)
    cyl('Beak', 0.16, 0.5, (-1.3, 11, 2.55), beak, verts=12, rot=(0, -100, 0), r2=0.01)
    for sy in (-1, 1):
        mesh('Wing', [(0.4, 11 + sy * 0.5, 2.0), (2.4, 11 + sy * 0.6, 2.2), (3.4, 11 + sy * 1.4, 4.6), (0.2, 11 + sy * 1.2, 4.0)], [(0, 1, 2, 3)], wing)
    for dx in (-0.5, 0.4, 1.4, 2.0):
        cyl('Griffin leg', 0.12, 1.0, (dx + 0.4, 11, 0), gr, verts=10)
    figure('Witcher', -3.6, 8, 1.85, mat_plain('w', '#1a1612', rough=0.8))
    rod('Silver sword', (-3.2, 7.9, 1.0), (-2.2, 7.9, 2.0), 0.03, mat_plain('silver', '#d8dce4', rough=0.2, metal=1.0))
    save(bpy.context.scene, os.path.join(ROOT, 'assets/vice/live-fightcard.webp'))


def hero_festival():
    """A dragon in flight over a sea."""
    hero_scene(sky_stops=[(0, '#FFC88A'), (0.2, '#F28A6A'), (0.5, '#9A5A8A'), (1, '#2A2A5A')], sun=(86, 0, 180), energy=3.0)
    plane('Sea', (400, 300), (0, 150, -2), mat_water('d-sea', '#2a4a7a'))
    hills('Cliffs', 60, -80, -10, -2, 14, mat_textured('cl', '#5a4a44', '#3e3430', 2, 0.9), n=2, seed=2, depth=20)
    scale = mat_plain('dragon', '#2a3a2a', rough=0.35, coat=0.3); wingm = mat_plain('dwing', '#4a2a2a', rough=0.6)
    dx, dy, dz = 4, 46, 3.4
    sphere('Dragon body', 1.6, (dx, dy, dz), scale, scale=(2.2, 0.8, 0.8), segs=24)
    rod('Dragon neck', (dx - 2.8, dy, dz + 0.3), (dx - 5, dy, dz + 2.0), 0.5, scale, r2=0.35)
    sphere('Dragon head', 0.7, (dx - 5.4, dy, dz + 2.2), scale, scale=(1.6, 0.7, 0.7), segs=16)
    rod('Dragon tail', (dx + 3, dy, dz), (dx + 9, dy, dz - 1.5), 0.45, scale, r2=0.05)
    for sy in (-1, 1):
        mesh('Dragon wing', [(dx - 1.2, dy + sy * 0.6, dz + 0.4), (dx + 1.6, dy + sy * 0.6, dz + 0.4), (dx + 6.5, dy + sy * 3, dz + 3.2), (dx - 2.5, dy + sy * 3, dz + 4.2)], [(0, 1, 2, 3)], wingm)
    for k in range(3):
        mesh(f'Gull {k}', [(-8 + k * 3, 20, 5 + k), (-7.5 + k * 3, 20, 5.3 + k), (-7 + k * 3, 20, 5 + k)], [(0, 1, 2)], mat_plain('gull', '#1a1a20'))
    save(bpy.context.scene, os.path.join(ROOT, 'assets/vice/live-festival.webp'))


def hero_chart():
    """The bards' board: the heralds' notice board in a square, notices pinned up."""
    hero_scene(sky_stops=P.GOLDEN_SKY)
    plane('Square', (80, 60), (0, 28, 0), cobbles('ch-cob', '#9a8a76', '#7a6a58'))
    for k in range(5):
        box(f'House {k}', (5, 5, 9), (-12 + k * 5.4, 18, 0), plaster(f'h{k}', ['#e2d4b4', '#d8b890', '#c8c0a8'][k % 3], '#b8a080'))
    wood = mat_wood('board-w', '#6a4a2a', '#3e2a14')
    box('Board', (5.2, 0.15, 2.8), (0, 9, 1.0), wood, bev=0.03)
    cyl('Board roof', 3.2, 0.8, (0, 9, 3.8), mat_plain('roof', '#7a3a2a', rough=0.6), verts=4, rot=(0, 0, 45), r2=0.1)
    for sx in (-1, 1):
        box('Board post', (0.18, 0.18, 4), (sx * 2.5, 9, 0), wood)
    rnd = random.Random(3)
    def notice(i):
        def draw(im, d):
            W_, H_ = im.size
            d.rectangle((0, 0, W_, H_), fill='#e8d8b0')
            f = P.font(26)
            d.text((W_ / 2 - 20, 12), str(i + 1), font=f, fill='#5a2a1a')
            for k in range(6):
                d.rectangle((16, 56 + k * 22, W_ - 16 - rnd.randint(0, 50), 62 + k * 22), fill='#8a6a4a')
        return P.tex(f'notice-{i}', 180, 220, draw)
    for i in range(10):
        P.panel(f'Notice {i}', (0.7, 0.85), (-2.0 + (i % 5) * 1.0, 8.9, 1.35 + (i // 5) * 1.1), notice(i), rough=0.9)
    P.panel('Board title', (3.2, 0.5), (0, 8.88, 3.25), P.sign_tex("Bards' Board", "THE BARDS' BOARD", 1400, 220), glow=0.2)
    figure('Herald', -3.6, 8, 1.8); figure('Reader', 3.4, 8.4, 1.7, hood=True)
    save(bpy.context.scene, os.path.join(ROOT, 'assets/vice/live-chart.webp'))


def hero_rival():
    """Two knights facing off."""
    hero_scene(sky_stops=[(0, '#FFC890'), (0.25, '#E08A70'), (0.6, '#7A5A8A'), (1, '#2E2E5A')], sun=(84, 0, 90), energy=3.5)
    plane('Field', (80, 60), (0, 28, 0), grass('rv-grass', '#6a7a3a', '#4e5e2a'))
    hills('Hills', 30, -60, 60, -0.5, 5, mat_textured('rh', '#5a6a3a', '#465630', 2, 0.9), n=4, seed=3, depth=20)
    knight('Red knight', -1.4, 7.5, '#8a1e1e')
    knight('Black knight', 1.6, 7.5, '#1e1e24', flip=-1)
    steel = mat_plain('blade', '#c8ccd4', rough=0.2, metal=1.0)
    rod('Blade red', (-1.1, 7.3, 1.2), (0.2, 7.2, 2.4), 0.03, steel)
    rod('Blade black', (1.3, 7.3, 1.2), (0.0, 7.2, 2.4), 0.03, steel)
    for sx, f in ((-1, '#8a1e1e'), (1, '#1e1e24')):
        banner(f'Rival banner {sx}', sx * 5, 12, 4, 1.2, 2.6, f, GOLD, 'star' if sx < 0 else 'crescent')
        rod('Banner pole', (sx * 5, 12.02, 0), (sx * 5, 12.02, 4.1), 0.04, mat_wood('bp', '#6a4224', '#36200e'))
    save(bpy.context.scene, os.path.join(ROOT, 'assets/vice/live-rival.webp'))


def hero_deals():
    """A sealed letter with red wax and a crown pressed into it, on a desk by candlelight."""
    sc = scene(960, 540, samples=64, world='#1a120c', strength=0.2)
    cam((0.2, 0.9, 2.5), (0, 2.6, 1.0), 40)
    desk = mat_wood('desk', '#5a3418', '#2a160a')
    box('Desk', (8, 4, 0.1), (0, 3.2, 0.9), desk)
    box('Back wall', (12, 0.2, 5), (0, 5.2, 0.9), plaster('wall', '#5a4a3a', '#3a2e24'))
    def letter(im, d):
        W_, H_ = im.size
        d.rectangle((0, 0, W_, H_), fill='#ecdcb4')
        d.polygon([(0, 0), (W_ / 2, H_ * 0.55), (W_, 0)], fill='#e0cca0', outline='#b8a070')
        d.line((0, H_, W_ / 2, H_ * 0.55), fill='#c8b080', width=3); d.line((W_, H_, W_ / 2, H_ * 0.55), fill='#c8b080', width=3)
    p = P.tex('letter', 700, 460, letter)
    l = box('Letter', (1.4, 0.92, 0.01), (0, 2.5, 1.0), mat_textured('letter-paper', '#efe2bc', '#d8c69a', 8, 0.85, bump=0.05), rot=(0, 0, 4))
    for sx in (-1, 1):
        rod('Fold', (0, 2.04, 1.012), (sx * 0.7, 2.96, 1.012), 0.004, mat_plain('fold', '#b8a070', rough=0.9))
    wax = mat_plain('wax', '#9a1420', rough=0.3, coat=0.8)
    cyl('Seal', 0.18, 0.04, (0, 2.42, 1.0), wax, verts=32, bev=0.015)
    gold = mat_plain('crown-g', '#F2B23A', rough=0.2, metal=1.0)
    for k in range(5):
        cyl('Crown point', 0.022, 0.06, (-0.08 + k * 0.04, 2.42 - 0.02, 1.04), gold, verts=6, r2=0.0)
    box('Crown band', (0.2, 0.03, 0.025), (0, 2.4, 1.04), gold)
    candle('Candle', 0.9, 2.9, 1.0, 0.4, 120)
    cyl('Quill pot', 0.1, 0.18, (-0.9, 3.0, 1.0), mat_plain('ink', '#1a1a20', rough=0.2, coat=1))
    rod('Quill', (-0.9, 3.0, 1.1), (-1.2, 3.1, 1.7), 0.015, mat_plain('quill', '#f4f0e8', rough=0.6))
    books('Books', -2.4, 3.6, 1.0, 1.0, random.Random(2), h=0.4, lean=False)
    area_light('Fill', (0, 0.5, 2.5), (3, 1), 60, hexrgb('#FFC890'), rot=(50, 0, 0))
    save(sc, os.path.join(ROOT, 'assets/vice/live-deals.webp'))


JOBS = {'dock-home': dock_home, 'dock-live': dock_live, 'dock-apps': dock_apps, 'dock-life': dock_life, 'dock-next': dock_next,
        'realm-westeros': realm_westeros, 'realm-middleearth': realm_middleearth, 'realm-continent': realm_continent,
        'hero-hero': hero_hero, 'hero-premiere': hero_premiere, 'hero-irl24': hero_irl24, 'hero-charity': hero_charity,
        'hero-subathon': hero_subathon, 'hero-fightcard': hero_fightcard, 'hero-festival': hero_festival, 'hero-chart': hero_chart,
        'hero-rival': hero_rival, 'hero-deals': hero_deals}

if __name__ == '__main__':
    for n in [a for a in P.ARGS if not a.startswith('--')] or list(JOBS):
        JOBS[n]()
