"""Streamer Life's dock images: glossy, jelly-like tab pictures for Home, Live, Apps and Life, and the Next Week arrows.

Fortune asked for "very curvy, jelly-like, glossy" images rendered in Blender rather than flat icons.
Each picture is a 2D outline puffed up with a deep round bevel, in a candy material (clear coat, a little
subsurface glow, low roughness), lit by a big soft key from the top left and a rim from behind.
Output: 192x192 transparent PNGs in assets/live/dock/.

    python scripts/blender-live/dock_icons.py [home live apps life next]   (needs the `bpy` package)
"""
import math, os, sys
import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'live', 'dock')
SIZE = 192


def hexrgb(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (a,)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 96
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = SIZE * 2
    sc.render.resolution_percentage = 50
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = hexrgb('#dfe6f2')
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.45
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = 2.85
    co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
    co.location = (0, -6, 1.1); co.rotation_euler = (math.radians(80), 0, 0)
    for name, loc, energy, size, rot in (('key', (-3, -4, 5), 520, 4, (50, 0, -35)),
                                         ('fill', (4, -3, 1), 110, 5, (75, 0, 50)),
                                         ('rim', (0, 4, 4), 450, 3, (-45, 0, 0))):
        l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.size = size
        o = bpy.data.objects.new(name, l); o.location = loc
        o.rotation_euler = tuple(math.radians(a) for a in rot); sc.collection.objects.link(o)


def jelly(name, color, glow=0.35):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexrgb(color)
    b.inputs['Roughness'].default_value = 0.14
    b.inputs['Subsurface Weight'].default_value = glow
    b.inputs['Subsurface Radius'].default_value = (0.4, 0.25, 0.2)
    b.inputs['Subsurface Scale'].default_value = 0.15
    b.inputs['Coat Weight'].default_value = 1.0
    b.inputs['Coat Roughness'].default_value = 0.02
    b.inputs['Specular IOR Level'].default_value = 0.7
    return m


def rounded(points, r, n=8):
    """Round every corner of a closed polygon by radius r."""
    out = []
    k = len(points)
    for i in range(k):
        p0, p1, p2 = points[i - 1], points[i], points[(i + 1) % k]
        v1 = (p0[0] - p1[0], p0[1] - p1[1]); v2 = (p2[0] - p1[0], p2[1] - p1[1])
        l1 = math.hypot(*v1); l2 = math.hypot(*v2)
        v1 = (v1[0] / l1, v1[1] / l1); v2 = (v2[0] / l2, v2[1] / l2)
        ang = math.acos(max(-1, min(1, v1[0] * v2[0] + v1[1] * v2[1])))
        d = min(r / math.tan(ang / 2), l1 / 2.1, l2 / 2.1)
        a = (p1[0] + v1[0] * d, p1[1] + v1[1] * d); b = (p1[0] + v2[0] * d, p1[1] + v2[1] * d)
        for j in range(n + 1):  # quadratic bezier through the corner
            t = j / n
            out.append(((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * p1[0] + t * t * b[0],
                        (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * p1[1] + t * t * b[1]))
    return out


def circle(cx, cy, r, n=48):
    return [(cx + r * math.cos(math.tau * i / n), cy + r * math.sin(math.tau * i / n)) for i in range(n)]


def puff(name, loops, mat, depth=0.16, bevel=0.17, y=0.0):
    """Closed 2D loops (holes allowed) puffed into a soft slab facing the camera."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = depth; cu.bevel_depth = bevel; cu.bevel_resolution = 10; cu.resolution_u = 4
    for loop in loops:
        sp = cu.splines.new('POLY'); sp.points.add(len(loop) - 1)
        for p, (x, z) in zip(sp.points, loop):
            p.co = (x, z, 0, 1)
        sp.use_cyclic_u = True
    o = bpy.data.objects.new(name, cu); o.rotation_euler = (math.radians(90), 0, 0); o.location = (0, y, 0)
    o.data.materials.append(mat); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.shade_smooth()
    o.select_set(False)
    return o


def tube(name, pts, mat, r=0.14):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = r; cu.bevel_resolution = 10; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, (x, z) in zip(sp.points, pts):
        p.co = (x, 0, z, 1)
    o = bpy.data.objects.new(name, cu); o.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(o)
    return o


def ball(name, x, z, r, mat, y=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=48, ring_count=24)
    o = bpy.context.active_object; o.name = name; o.data.materials.append(mat); bpy.ops.object.shade_smooth()
    return o


def home():
    m = jelly('home', '#FF8A3D')
    house = rounded([(-0.95, -0.85), (0.95, -0.85), (0.95, 0.15), (0, 0.95), (-0.95, 0.15)], 0.28)
    door = list(reversed(rounded([(-0.26, -0.85 + 0.02), (0.26, -0.85 + 0.02), (0.26, -0.18), (-0.26, -0.18)], 0.2)))
    puff('house', [house], m)
    puff('door', [door[::-1]], jelly('door', '#FFD2A8', 0.2), depth=0.05, bevel=0.08, y=-0.28)


def live():
    m = jelly('live', '#FF4B5C')
    ball('dot', 0, 0, 0.36, m)
    for side in (-1, 1):
        for r, a in ((0.68, 50), (1.02, 48)):
            pts = [(side * r * math.cos(math.radians(t)), r * math.sin(math.radians(t))) for t in range(-a, a + 1, 4)]
            tube(f'wave{side}{r}', pts, m, r=0.12)


def apps():
    m = jelly('apps', '#3D7BFF')
    puff('phone', [rounded([(-0.62, -1.0), (0.62, -1.0), (0.62, 1.0), (-0.62, 1.0)], 0.32)], m)
    puff('screen', [rounded([(-0.44, -0.62), (0.44, -0.62), (0.44, 0.8), (-0.44, 0.8)], 0.16)],
         jelly('glass', '#A9C6FF', 0.15), depth=0.03, bevel=0.06, y=-0.3)
    ball('button', 0, -0.81, 0.09, jelly('btn', '#CFE0FF', 0.15), y=-0.3)


def life():
    m = jelly('life', '#B65CFF')
    gem = rounded([(-1.0, 0.35), (-0.55, 0.85), (0.55, 0.85), (1.0, 0.35), (0, -0.95)], 0.16)
    puff('gem', [gem], m, depth=0.12, bevel=0.2)
    hi = jelly('facet', '#D9A8FF', 0.15)
    puff('band', [rounded([(-0.78, 0.32), (0.78, 0.32), (0.66, 0.5), (-0.66, 0.5)], 0.06)], hi, depth=0.02, bevel=0.04, y=-0.36)


def next_week():
    m = jelly('next', '#FFFFFF', 0.25)
    for dx in (-0.4, 0.4):
        puff(f'tri{dx}', [rounded([(dx - 0.42, -0.58), (dx + 0.46, 0), (dx - 0.42, 0.58)], 0.22)], m, depth=0.1, bevel=0.15)


SHAPES = {'home': home, 'live': live, 'apps': apps, 'life': life, 'next': next_week}

if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if a in SHAPES] or list(SHAPES)
    os.makedirs(OUT, exist_ok=True)
    for n in names:
        reset(); SHAPES[n]()
        bpy.context.scene.render.filepath = os.path.join(OUT, f'{n}.png')
        bpy.ops.render.render(write_still=True)
        print('wrote', n)
