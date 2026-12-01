"""Vice City's button icons (src/GlossyIcon.tsx), replacing Popstar 2's glossy enamel set.

Each icon is a flat 2D shape lifted into a thin slab: a matte pastel face (the deco hotels' paint) on a brushed chrome
rim, lit softly from the top left. Nothing wet or glassy. Output: 192x192 transparent PNGs in assets/vice/icons/.

    python scripts/blender-vice/icons.py [home cash ...]
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import vicekit as vk
import roomkit as rk
from roomkit import hexrgb, mat_plain

OUT = os.path.join(vk.ROOT, 'assets', 'vice', 'icons')
MINT, AMBER, PINK, LILAC, MOON, SKY = '#8fe3d6', '#ffc872', '#ff8fbf', '#b4a9ff', '#f1eef8', '#8fd0ff'


def circle(cx, cy, r, n=48, start=0.0, end=math.tau):
    return [(cx + r * math.cos(start + (end - start) * i / n), cy + r * math.sin(start + (end - start) * i / n)) for i in range(n)]


def rrect(x0, y0, x1, y1, r, n=8):
    pts = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def star(cx, cy, r1, r2, n=5, rot=90):
    return [(cx + (r1 if i % 2 == 0 else r2) * math.cos(math.radians(rot + 180 * i / n)),
             cy + (r1 if i % 2 == 0 else r2) * math.sin(math.radians(rot + 180 * i / n))) for i in range(2 * n)]


def shape(name, loops, color, z=0.0, depth=0.09, rim=0.05):
    """A filled 2D shape (outer loop counter-clockwise, holes clockwise) on a satin-silver rim with a thin ink keyline
    outside it, so it reads at 30 px on the velvet buttons."""
    layers = [('face', 0.0, depth, mat_plain(name + ' face', color, rough=0.6, spec=0.3), 0.0, 0.012)]
    if rim:
        layers += [('rim', rim, depth * 0.7, mat_plain(name + ' rim', '#d4d6ea', rough=0.32, metal=0.55), -depth * 0.45, 0.01),
                   ('ink', rim + 0.035, depth * 0.4, mat_plain(name + ' ink', '#1b1a3a', rough=0.8), -depth * 0.8, 0.0)]
    objs = []
    for part, off, ext, mat, dz, bev in layers:
        cu = bpy.data.curves.new(name + part, 'CURVE')
        cu.dimensions = '2D'
        cu.fill_mode = 'BOTH'
        cu.extrude = ext
        cu.offset = off
        cu.bevel_depth = bev
        cu.bevel_resolution = 3
        for loop in loops:
            sp = cu.splines.new('POLY')
            sp.points.add(len(loop) - 1)
            for p, (x, y) in zip(sp.points, loop):
                p.co = (x, y, 0, 1)
            sp.use_cyclic_u = True
        o = bpy.data.objects.new(name + part, cu)
        bpy.context.collection.objects.link(o)
        o.location = (0, 0, z + dz)
        o.data.materials.append(mat)
        objs.append(o)
    return objs


# ---------------------------------------------------------------- the icons
def home():
    out = [(-0.62, -0.7), (0.62, -0.7), (0.62, 0.12), (0.8, 0.12), (0.0, 0.82), (-0.8, 0.12), (-0.62, 0.12)]
    door = rrect(-0.17, -0.7, 0.17, -0.18, 0.15)[::-1]
    shape('Home', [out, door], MINT)
    # Deco touch: a window band.
    shape('Home window', [rrect(0.28, -0.22, 0.46, -0.04, 0.03)], AMBER, z=0.1, depth=0.03, rim=0.0)


def people():
    shape('Head A', [circle(-0.28, 0.32, 0.22)], LILAC, z=0.0)
    shape('Body A', [circle(-0.28, -0.35, 0.42, n=32, start=0, end=math.pi) + [(-0.7, -0.5), (0.14, -0.5)]], LILAC)
    shape('Head B', [circle(0.33, 0.42, 0.24)], SKY, z=0.12)
    shape('Body B', [circle(0.33, -0.28, 0.46, n=32, start=0, end=math.pi) + [(-0.13, -0.62), (0.79, -0.62)]], SKY, z=0.12)


def artist():
    shape('Head', [circle(0, 0.3, 0.3)], LILAC)
    shape('Body', [circle(0, -0.45, 0.6, n=40, start=0, end=math.pi) + [(-0.6, -0.72), (0.6, -0.72)]], LILAC, z=-0.2)
    shape('Star', [star(0.5, 0.55, 0.26, 0.11)], AMBER, z=0.12)


def music():
    shape('Note head A', [circle(-0.38, -0.5, 0.2, n=32)], PINK, z=0.15)
    shape('Note head B', [circle(0.42, -0.36, 0.2, n=32)], PINK, z=0.15)
    shape('Stems', [[(-0.24, -0.5), (-0.24, 0.55), (0.56, 0.72), (0.56, -0.36), (0.46, -0.36), (0.46, 0.5), (-0.14, 0.36), (-0.14, -0.5)]], PINK)


def catalog():
    shape('Record', [circle(0, 0, 0.78, 64), circle(0, 0, 0.07, 24)[::-1]], '#3a3270')
    shape('Label', [circle(0, 0, 0.3, 48), circle(0, 0, 0.07, 24)[::-1]], PINK, z=0.1, depth=0.02, rim=0.0)
    shape('Groove', [circle(0, 0, 0.58, 64), circle(0, 0, 0.55, 64)[::-1]], '#5a4fa0', z=0.1, depth=0.01, rim=0.0)


def phone():
    shape('Phone', [rrect(-0.42, -0.8, 0.42, 0.8, 0.14)], MOON)
    shape('Screen', [rrect(-0.32, -0.55, 0.32, 0.62, 0.05)], '#2c2563', z=0.1, depth=0.02, rim=0.0)
    shape('Glow', [rrect(-0.22, 0.1, 0.22, 0.4, 0.04)], PINK, z=0.13, depth=0.01, rim=0.0)


def reach():
    shape('Mast', [[(-0.1, 0.1), (0.1, 0.1), (0.32, -0.8), (0.18, -0.8), (0, -0.2), (-0.18, -0.8), (-0.32, -0.8)]], MOON)
    shape('Dot', [circle(0, 0.2, 0.13, 24)], PINK, z=0.05)
    for r, c in ((0.42, SKY), (0.68, SKY)):
        for s in (1, -1):
            a0, a1 = (-0.7, 0.7) if s == 1 else (math.pi - 0.7, math.pi + 0.7)
            outer = circle(0, 0.2, r + 0.06, 16, a0, a1)
            inner = circle(0, 0.2, r - 0.04, 16, a1, a0)
            shape('Wave', [outer + inner], c)


def cash():
    shape('Bill back', [rrect(-0.66, -0.3, 0.84, 0.54, 0.06)], '#7fc39a', z=-0.2)
    shape('Bill', [rrect(-0.8, -0.5, 0.7, 0.34, 0.06)], '#a6e0b4')
    shape('Seal', [circle(-0.05, -0.08, 0.17, 32)], '#7fc39a', z=0.1, depth=0.02, rim=0.0)
    shape('Band', [rrect(-0.24, -0.56, 0.08, 0.4, 0.03)], AMBER, z=0.12, depth=0.04, rim=0.0)


def mental():
    pts = []
    for i in range(64):
        if i in (0, 32):
            continue  # drop the two cusps so the rim doesn't spike
        t = math.tau * i / 64
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x / 20, y / 20 + 0.08))
    shape('Heart', [pts[::-1]], PINK)


def energy():
    shape('Bolt', [[(0.1, 0.85), (-0.45, -0.05), (-0.05, -0.05), (-0.2, -0.85), (0.5, 0.15), (0.08, 0.15), (0.32, 0.85)]], AMBER)


def gem():
    shape('Gem', [[(-0.75, 0.25), (-0.4, 0.65), (0.4, 0.65), (0.75, 0.25), (0.0, -0.75)]], '#8fe9ff')
    shape('Facet', [[(-0.4, 0.25), (0.4, 0.25), (0.0, -0.55)]], '#c9f6ff', z=0.1, depth=0.02, rim=0.0)


ICONS = {'home': home, 'people': people, 'people-tab': people, 'artist': artist, 'music': music, 'catalog': catalog,
         'phone': phone, 'reach': reach, 'cash': cash, 'story-cash': cash, 'mental': mental, 'energy': energy,
         'story-gem': gem}


def main():
    names = [a for a in sys.argv[1:] if a in ICONS] or list(ICONS)
    from PIL import Image
    for name in names:
        sc = rk.reset(samples=32 if vk.QUICK else 128)
        sc.render.resolution_x = sc.render.resolution_y = 384
        sc.render.film_transparent = True
        sc.view_settings.view_transform = 'Standard'
        sc.view_settings.look = 'None'
        rk.world_color(hexrgb('#3a3380'), 0.6)
        cd = bpy.data.cameras.new('Cam')
        cd.type = 'ORTHO'
        cd.ortho_scale = 2.1
        c = bpy.data.objects.new('Cam', cd)
        bpy.context.collection.objects.link(c)
        c.location = (0, 0, 5)
        sc.camera = c
        ICONS[name]()
        rk.area_light('Key', (-2.5, 2.5, 4), size=(3, 3), energy=420, color=(1, .97, .94), rot=(-30, -30, 0))
        rk.area_light('Fill', (2.5, -1.5, 3), size=(4, 4), energy=140, color=hexrgb('#b9b4ff'), rot=(25, 35, 0))
        # A chrome rim needs something to reflect: a soft pink strip and an indigo floor in the reflections only.
        strip = rk.plane('Reflect strip', (6, 0.8), (0, 2.2, 1.5), vk.mat_emit('Strip', '#ff9cc6', 1.5), rot=(-60, 0, 0))
        strip.visible_camera = False
        tmp = os.path.join(OUT, name + '.raw.png')
        os.makedirs(OUT, exist_ok=True)
        sc.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        im = Image.open(tmp).convert('RGBA').resize((192, 192), Image.LANCZOS)
        os.remove(tmp)
        im.save(os.path.join(OUT, name + '.png'), optimize=True)
        print('WROTE', name)


if __name__ == '__main__':
    main()
