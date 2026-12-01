"""Render the Classic Luxury Store's yachts (assets/luxury/yachts/yacht-*.png) in Blender.

Each yacht in strategy/classic-data/luxury.js gets its own picture, built procedurally from a few hull and
superstructure types, in the store paintings' look: a glossy coloured hull, white decks, dark glass bands and
chrome rails, seen three-quarters from the bow on a transparent background.

    pip install bpy pillow   # Blender as a Python module (bpy 5.x, Python 3.13)
    python scripts/render-yachts.py [slug ...]
"""
import math, os, sys
import bpy, bmesh
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'luxury', 'yachts')
W, H = 960, 640

# Hull paints, close to the store's finishes so the yachts sit with the other paintings.
PAINT = {
    'turquoise': (0.10, 0.79, 0.85), 'sapphire': (0.04, 0.15, 0.55), 'navy': (0.03, 0.06, 0.18),
    'pearl': (0.93, 0.93, 0.91), 'graphite': (0.10, 0.11, 0.14), 'gold': (0.62, 0.42, 0.16),
    'ruby': (0.62, 0.07, 0.13), 'silver': (0.62, 0.64, 0.67), 'emerald': (0.03, 0.30, 0.22),
    'rose': (0.90, 0.48, 0.66), 'black': (0.015, 0.015, 0.02), 'sand': (0.74, 0.64, 0.46),
}

# One entry per store yacht: type, length (m), hull paint and a few distinguishing touches.
YACHTS = [
    dict(slug='hanse-588', kind='sail', L=18, paint='navy', masts=1),
    dict(slug='beneteau-oceanis-46-1', kind='sail', L=14.6, paint='pearl', masts=1, stripe='sapphire'),
    dict(slug='ferretti-yachts-920', kind='flybridge', L=28, paint='pearl', stripe='navy'),
    dict(slug='pershing-9x', kind='sport', L=28, paint='silver', house='graphite'),
    dict(slug='azimut-verve-47', kind='open', L=14.6, paint='turquoise'),
    dict(slug='arcadia-sherpa-xl', kind='explorer', L=25, paint='sand', levels=2, solar=True),
    dict(slug='azimut-grande-35-metri', kind='super', L=35, paint='graphite', levels=2),
    dict(slug='wider-165', kind='explorer', L=50, paint='graphite', house='graphite', levels=3, plumb=True),
    dict(slug='mangusta-gransport-54', kind='super', L=54, paint='sapphire', levels=3, sleek=True),
    dict(slug='heesen-custom-yacht', kind='super', L=50, paint='pearl', levels=3, stripe='gold'),
    dict(slug='amels-limited-editions-yacht', kind='super', L=60, paint='navy', levels=3),
    dict(slug='crn-custom-yacht', kind='super', L=60, paint='rose', levels=3, sleek=True),
    dict(slug='nobiskrug-custom-superyacht', kind='super', L=75, paint='black', levels=4, plumb=True),
    dict(slug='oceanco-custom-superyacht', kind='super', L=90, paint='emerald', levels=4, heli=True),
    dict(slug='lurssen-custom-megayacht', kind='super', L=100, paint='ruby', levels=5, heli=True),
    dict(slug='feadship-custom-yacht', kind='super', L=80, paint='pearl', levels=4, stripe='turquoise', plumb=True),
    dict(slug='blohm-voss-custom-megayacht', kind='super', L=85, paint='graphite', levels=5, heli=True, sleek=True),
    dict(slug='abeking-rasmussen-custom-superyacht', kind='super', L=80, paint='gold', levels=4),
    dict(slug='benetti-custom-superyacht', kind='super', L=70, paint='turquoise', levels=4, heli=True),
]

# ---------------------------------------------------------------- materials
def mat(name, color, rough=0.3, metal=0.0, coat=0.0, spec=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Coat Roughness'].default_value = 0.05
    if spec is not None: p.inputs['Specular IOR Level'].default_value = spec
    return m

def teak():
    m = bpy.data.materials.get('teak')
    if m: return m
    m = mat('teak', (0.50, 0.30, 0.15), 0.55)
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'; wave.bands_direction = 'Y'; wave.inputs['Scale'].default_value = 1.4
    wave.inputs['Distortion'].default_value = 0.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.08; ramp.color_ramp.elements[0].color = (0.12, 0.08, 0.05, 1)
    ramp.color_ramp.elements[1].position = 0.16; ramp.color_ramp.elements[1].color = (0.55, 0.33, 0.17, 1)
    nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
    nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    return m

# ---------------------------------------------------------------- mesh helpers
def mesh_obj(name, verts, faces, material, smooth=True, bevel=0.0, segs=3, subsurf=0):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    ob.data.materials.append(material)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    if bevel > 0:
        b = ob.modifiers.new('bevel', 'BEVEL'); b.width = bevel; b.segments = segs; b.limit_method = 'ANGLE'
    if subsurf:
        s = ob.modifiers.new('sub', 'SUBSURF'); s.levels = subsurf; s.render_levels = subsurf
    if smooth:
        try: ob.modifiers.new('ws', 'WEIGHTED_NORMAL').keep_sharp = True
        except Exception: pass
    return ob

def prism(name, x0b, x1b, x0t, x1t, wb0, wb1, wt0, wt1, z0, z1, material, bevel=0.0):
    """A deck box: bottom spans x0b..x1b, top x0t..x1t; widths at the aft (0) and forward (1) ends."""
    v = [(x0b, -wb0/2, z0), (x1b, -wb1/2, z0), (x1b, wb1/2, z0), (x0b, wb0/2, z0),
         (x0t, -wt0/2, z1), (x1t, -wt1/2, z1), (x1t, wt1/2, z1), (x0t, wt0/2, z1)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return mesh_obj(name, v, f, material, smooth=True, bevel=bevel)

def tube(name, pts, radius, material, cyclic=False):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    sp.use_cyclic_u = cyclic
    cu.bevel_depth = radius; cu.bevel_resolution = 2; cu.use_fill_caps = True
    ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob)
    ob.data.materials.append(material)
    return ob

def cyl(name, loc, radius, depth, material, rot=(0, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    ob = bpy.context.active_object; ob.name = name; ob.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return ob

def sphere(name, loc, radius, material, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc, segments=32, ring_count=16)
    ob = bpy.context.active_object; ob.name = name; ob.scale = scale; ob.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return ob

def lerp(a, b, t): return a + (b - a) * t
def smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- hull
class Hull:
    def __init__(s, L, B, D, rise, T, plumb=False, sail=False):
        s.L, s.B, s.D, s.rise, s.T, s.plumb, s.sail = L, B, D, rise, T, plumb, sail

    def beam(s, t):  # half beam at station t (0 stern .. 1 bow)
        if t <= 0.42: return s.B / 2 * (0.86 + 0.14 * math.sin(t / 0.42 * math.pi / 2))
        k = (t - 0.42) / 0.58
        return s.B / 2 * max(0.0, math.cos(k * math.pi / 2)) ** (0.6 if not s.plumb else 0.45)

    def sheer(s, t): return s.D + s.rise * t ** 2

    def keel(s, t):
        bow = smooth(0.45, 1.0, t)
        top = -s.T * 0.25 if s.plumb else s.sheer(1.0) * 0.45
        return lerp(-s.T, top, bow ** (1.6 if s.plumb else 1.0))

    def section(s, t, u):  # u: 0 deck edge .. 1 keel (starboard side, y<0)
        b, z0, z1 = s.beam(t), s.sheer(t), s.keel(t)
        p0, p1, p2 = (b, z0), (b * 1.0, lerp(z1, z0, 0.42)), (0.0, z1)
        y = (1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0]
        z = (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1]
        return y, z

    def side_y(s, x, z):  # hull half-width at x and height z
        t = x / s.L; best = (1e9, 0)
        for i in range(41):
            y, zz = s.section(t, i / 40)
            if abs(zz - z) < best[0]: best = (abs(zz - z), y)
        return best[1]

    def build(s, paint):
        N, M = 48, 14; verts = []; faces = []
        for i in range(N + 1):
            t = (i / N); t = 1 - (1 - t) ** 1.0
            x = t * s.L
            for j in range(M + 1):
                y, z = s.section(t, j / M)
                verts.append((x, -y, z))
            for j in range(M - 1, -1, -1):
                y, z = s.section(t, j / M)
                verts.append((x, y, z))
        R = 2 * M + 1
        for i in range(N):
            for j in range(R - 1):
                a = i * R + j; faces.append((a, a + 1, a + 1 + R, a + R))
        faces.append(tuple(range(R - 1, -1, -1)))  # transom
        hull = mesh_obj('hull', verts, faces, paint, smooth=True, bevel=min(0.12, s.L * 0.004))
        # deck cap (teak), slightly below the sheer so the hull edge reads as a bulwark
        dv, df = [], []
        for i in range(N + 1):
            t = i / N; x = t * s.L; b = s.beam(t) * 0.97; z = s.sheer(t) - 0.04
            dv += [(x, -b, z), (x, b, z)]
        for i in range(N): df.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        mesh_obj('deck', dv, df, teak(), smooth=True)
        return hull

    def edge(s, t0, t1, dz=0.0, inset=0.0, side=-1, n=40):
        pts = []
        for i in range(n + 1):
            t = lerp(t0, t1, i / n)
            pts.append((t * s.L, side * max(0.0, s.beam(t) - inset), s.sheer(t) + dz))
        return pts

# ---------------------------------------------------------------- building blocks
def rails(h, t0, t1, height, mat_, both=True, posts=True):
    r = max(0.018, h.L * 0.0007)
    for side in ((-1, 1) if both else (-1,)):
        pts = h.edge(t0, t1, height, inset=0.15, side=side)
        tube('rail', pts, r, mat_)
        tube('rail2', [(p[0], p[1], p[2] - height * 0.5) for p in pts], r * 0.7, mat_)
        if posts:
            n = max(3, int((t1 - t0) * h.L / 1.6))
            for i in range(n + 1):
                t = lerp(t0, t1, i / n); x = t * h.L; y = side * max(0, h.beam(t) - 0.15); z = h.sheer(t)
                tube('post', [(x, y, z), (x, y, z + height)], r * 0.8, mat_)
    # join the two sides at the bow
    if both and t1 > 0.97:
        x = t1 * h.L; z = h.sheer(t1) + height
        tube('railbow', [(x, -max(0, h.beam(t1) - 0.15), z), (x + 0.05, 0, z), (x, max(0, h.beam(t1) - 0.15), z)], r, mat_)

def level(name, h, t0, t1, z0, ht, white, glass, rake=0.55, band=(0.38, 0.85), aft_open=0.0, sleek=False,
          roof_over=0.35, teak_top=True, glass_wrap=True, wf=0.88):
    """One superstructure deck from station t0 to t1, bottom z0, height ht."""
    L = h.L
    x0, x1 = t0 * L, t1 * L
    wb0, wb1 = 2 * h.beam(t0) * wf, 2 * h.beam(min(t1, 0.97)) * wf
    taper = 0.92 if sleek else 0.96
    rf = ht * (1.6 if sleek else 1.05) * rake
    ra = ht * 0.12
    prism(name, x0, x1, x0 + ra, x1 - rf, wb0, wb1, wb0 * taper, wb1 * taper * 0.92, z0, z0 + ht, white,
          bevel=min(0.18, ht * 0.08))
    # glass band: same slab cut between the band heights, a little proud of the walls and wrapping the front
    za, zb = z0 + ht * band[0], z0 + ht * band[1]
    fa, fb = band
    gx0b, gx0t = x0 + ra * fa + ht * 0.25, x0 + ra * fb + ht * 0.25
    gx1b, gx1t = x1 - rf * fa + 0.04, x1 - rf * fb + 0.04
    if not glass_wrap:
        gx1b -= ht * 0.6; gx1t -= ht * 0.6
    w0a, w0b = lerp(wb0, wb0 * taper, fa) + 0.05, lerp(wb0, wb0 * taper, fb) + 0.05
    w1a, w1b = lerp(wb1, wb1 * taper * 0.92, fa) + 0.05, lerp(wb1, wb1 * taper * 0.92, fb) + 0.05
    prism(name + '-glass', gx0b, gx1b, gx0t, gx1t, w0a, w1a, w0b, w1b, za, zb, glass, bevel=min(0.08, ht * 0.04))
    # roof slab overhanging aft and to the sides
    zt = z0 + ht
    prism(name + '-roof', x0 - roof_over * ht * 1.4, x1 - rf + 0.15, x0 - roof_over * ht * 1.4, x1 - rf + 0.05,
          wb0 * taper + 0.18, wb1 * taper * 0.92 + 0.12, wb0 * taper + 0.18, wb1 * taper * 0.92 + 0.12,
          zt, zt + max(0.12, ht * 0.07), white, bevel=0.05)
    return dict(x0=x0 - roof_over * ht * 1.4, x1=x1 - rf, w0=wb0 * taper, w1=wb1 * taper * 0.92, top=zt + max(0.12, ht * 0.07))

def roof_rails(info, height, mat_, r):
    x0, x1, w0, z = info['x0'] + 0.2, lerp(info['x0'], info['x1'], 0.45), info['w0'] / 2 + 0.05, info['top']
    for side in (-1, 1):
        tube('rr', [(x1, side * w0, z + height), (x0, side * w0, z + height)], r, mat_)
        for i in range(5):
            x = lerp(x0, x1, i / 4); tube('rp', [(x, side * w0, z), (x, side * w0, z + height)], r * 0.8, mat_)
    tube('rr', [(x0, -w0, z + height), (x0, w0, z + height)], r, mat_)

def cushions(x0, x1, w, z, white, accent, n=3):
    th = 0.22
    prism('pad', x0, x1, x0 + 0.05, x1 - 0.05, w, w, w - 0.05, w - 0.05, z, z + th, white, bevel=0.08)
    for i in range(n):
        y = lerp(-w / 2 + 0.35, w / 2 - 0.35, i / max(1, n - 1)) if n > 1 else 0
        prism('pillow', x0 + 0.05, x0 + 0.35, x0 + 0.08, x0 + 0.3, 0.55, 0.55, 0.5, 0.5, z + th, z + th + 0.32,
              accent, bevel=0.1).location.y = y

def mast(info, h, white, glass, chrome, height, style='arch'):
    xm = lerp(info['x0'], info['x1'], 0.7); z = info['top']; w = info['w1'] * 0.55
    xb = xm - height * 0.35
    prism('mast', xb, xm, xb - height * 0.25, xm - height * 0.35, w, w * 0.8, w * 0.5, w * 0.45, z, z + height, white,
          bevel=min(0.1, height * 0.08))
    zt = z + height
    r = max(0.25, h.L * 0.009)
    sphere('dome', (xm - height * 0.55, -w * 0.18, zt + r * 0.85), r, white)
    sphere('dome2', (xm - height * 0.55, w * 0.2, zt + r * 0.7), r * 0.75, white)
    tube('ant', [(xm - height * 0.4, 0, zt), (xm - height * 0.4, 0, zt + height * 0.9)], max(0.02, r * 0.08), chrome)
    tube('yard', [(xm - height * 0.45, -w * 0.4, zt + height * 0.45), (xm - height * 0.45, w * 0.4, zt + height * 0.45)],
         max(0.02, r * 0.07), chrome)

def hull_windows(h, glass, x0t, x1t, zfrac, height, n=0, port=0.0):
    """A long dark window on each side of the hull, or a row of n portholes."""
    for side in (-1, 1):
        if n:
            for i in range(n):
                t = lerp(x0t, x1t, i / max(1, n - 1)); x = t * h.L
                z = lerp(0, h.sheer(t), zfrac)
                y = h.side_y(x, z) + 0.02
                cyl('port', (x, side * y, z), port, 0.1, glass, rot=(math.pi / 2, 0, 0))
        else:
            pts = []
            steps = 10
            for i in range(steps + 1):
                t = lerp(x0t, x1t, i / steps); x = t * h.L; z = lerp(0, h.sheer(t), zfrac)
                pts.append((x, side * (h.side_y(x, z) + 0.01), z))
            # a flattened tube reads as a recessed window band
            ob = tube('hwin', pts, height / 2, glass)
            ob.data.bevel_resolution = 4
            ob.scale = (1, 1, 1)

def stripe(h, color_mat, t0=0.0, t1=1.0, dz=-0.35, r=0.06):
    for side in (-1, 1):
        pts = []
        for i in range(41):
            t = lerp(t0, t1, i / 40); x = t * h.L; z = h.sheer(t) + dz
            pts.append((x, side * (h.side_y(x, z) + 0.01), z))
        tube('stripe', pts, r, color_mat)

def tender(x, z, w, paint, white):
    L = w * 1.6
    hull = Hull(L, w * 0.75, 0.45, 0.06, 0.3)
    ob = hull.build(paint)
    for o in list(bpy.context.collection.objects)[-2:]:
        o.location.x += x; o.location.z += z + 0.35
    prism('tconsole', x + L * 0.45, x + L * 0.6, x + L * 0.48, x + L * 0.56, w * 0.3, w * 0.3, w * 0.28, w * 0.28,
          z + 0.75, z + 1.3, white, bevel=0.05)

def helipad(h, t0, t1, grey, white):
    t = lerp(t0, t1, 0.5); x = t * h.L; z = h.sheer(t)
    r = h.beam(t) * 0.8
    cyl('helipad', (x, 0, z + 0.03), r, 0.06, grey, verts=48)
    bpy.ops.mesh.primitive_torus_add(location=(x, 0, z + 0.07), major_radius=r * 0.8, minor_radius=r * 0.035)
    ring = bpy.context.active_object; ring.scale.z = 0.15; ring.data.materials.append(white)
    for dy in (-r * 0.25, r * 0.25):
        prism('h', x - r * 0.3, x + r * 0.3, x - r * 0.3, x + r * 0.3, r * 0.08, r * 0.08, r * 0.08, r * 0.08,
              z + 0.06, z + 0.09, white).location.y = dy
    prism('h', x - r * 0.04, x + r * 0.04, x - r * 0.04, x + r * 0.04, r * 0.5, r * 0.5, r * 0.5, r * 0.5,
          z + 0.06, z + 0.09, white)

# ---------------------------------------------------------------- yacht types
def build(y):
    L = y['L']; kind = y['kind']
    paint = mat('paint-' + y['paint'], PAINT[y['paint']], 0.12, 0.0, 1.0)
    white = mat('white', (0.90, 0.90, 0.88), 0.28, 0.0, 0.4)
    house = mat('house-' + y.get('house', 'w'), PAINT[y['house']], 0.15, 0.0, 1.0) if y.get('house') else white
    glass = mat('glass', (0.008, 0.012, 0.018), 0.1, 0.0, 0.0, spec=0.25)
    chrome = mat('chrome', (0.92, 0.92, 0.94), 0.12, 1.0)
    grey = mat('grey', (0.35, 0.36, 0.38), 0.6)
    accent = mat('accent-' + y['paint'], PAINT[y['paint']] if y['paint'] not in ('pearl', 'sand', 'silver') else PAINT['turquoise'], 0.7)
    stripe_mat = mat('stripe-' + y['stripe'], PAINT[y['stripe']], 0.15, 0.0, 1.0) if y.get('stripe') else None
    r = max(0.018, L * 0.0007)

    if kind == 'sail':
        h = Hull(L, L * 0.30, L * 0.075, L * 0.02, L * 0.05, sail=True)
        h.build(paint); rails(h, 0.05, 0.99, 0.6, chrome)
        z = h.sheer(0.4)
        info = level('coach', h, 0.32, 0.68, z - 0.2, 0.75, white, glass, rake=0.9, band=(0.3, 0.75), roof_over=0.0)
        prism('cockpit', 0.02 * L, 0.3 * L, 0.02 * L, 0.3 * L, L * 0.22, L * 0.24, L * 0.22, L * 0.24, z - 0.15, z + 0.25,
              white, bevel=0.06)
        xm = 0.52 * L; mh = L * 1.1
        mastc = mat('mastc', (0.85, 0.86, 0.88), 0.25, 0.6)
        tube('mast', [(xm, 0, z), (xm, 0, z + mh)], L * 0.008, mastc)
        tube('boom', [(xm, 0, z + 1.6), (0.12 * L, 0, z + 1.8)], L * 0.006, mastc)
        canvas = mat('canvas', PAINT['navy'] if y['paint'] != 'navy' else PAINT['silver'], 0.7)
        tube('sailcover', [(xm - 0.3, 0, z + 1.95), (0.14 * L, 0, z + 2.05)], L * 0.016, canvas)
        tube('forestay', [(xm, 0, z + mh * 0.97), (0.985 * L, 0, h.sheer(0.985) + 0.2)], L * 0.0016, chrome)
        tube('jib', [(xm + 0.05 * L * 0.0 + 0.4, 0, z + mh * 0.9), (0.96 * L, 0, h.sheer(0.96) + 0.4)], L * 0.008, white)
        tube('backstay', [(xm, 0, z + mh * 0.97), (0.02 * L, 0, h.sheer(0.02) + 0.3)], L * 0.0014, chrome)
        for side in (-1, 1):
            tube('shroud', [(xm, 0, z + mh * 0.75), (xm - 0.4, side * h.beam(0.52) * 0.95, h.sheer(0.52))], L * 0.0013, chrome)
            tube('spreader', [(xm, 0, z + mh * 0.45), (xm, side * L * 0.07, z + mh * 0.45)], L * 0.003, mastc)
        hull_windows(h, glass, 0.38, 0.62, 0.62, L * 0.018)
        if stripe_mat: stripe(h, stripe_mat, 0.0, 0.95, dz=-L * 0.012, r=L * 0.004)
        return

    if kind == 'open':  # outboard dayboat with a T-top
        h = Hull(L, L * 0.30, L * 0.09, L * 0.02, L * 0.03)
        h.build(paint); rails(h, 0.55, 0.99, 0.45, chrome)
        z = h.sheer(0.4)
        cushions(0.62 * L, 0.86 * L, L * 0.17, h.sheer(0.7) - 0.1, white, accent, 2)
        prism('console', 0.4 * L, 0.55 * L, 0.42 * L, 0.5 * L, L * 0.16, L * 0.15, L * 0.15, L * 0.13, z - 0.1, z + 1.1,
              white, bevel=0.08)
        prism('screen', 0.5 * L, 0.556 * L, 0.48 * L, 0.505 * L, L * 0.17, L * 0.16, L * 0.16, L * 0.15, z + 1.0, z + 1.5,
              glass, bevel=0.02)
        prism('ttop', 0.28 * L, 0.56 * L, 0.28 * L, 0.55 * L, L * 0.2, L * 0.17, L * 0.2, L * 0.17, z + 2.2, z + 2.35,
              white, bevel=0.06)
        for xx in (0.32, 0.48):
            for side in (-1, 1):
                tube('strut', [(xx * L, side * L * 0.075, z), (xx * L - 0.2, side * L * 0.08, z + 2.25)], L * 0.004, chrome)
        cushions(0.06 * L, 0.3 * L, L * 0.22, z - 0.1, white, accent, 3)
        motor = mat('motor', (0.95, 0.95, 0.96), 0.25, 0.2, 0.6)
        for side in (-0.6, 0.6):
            prism('outboard', -0.75, 0.1, -0.7, 0.05, 0.42, 0.42, 0.4, 0.4, h.sheer(0) - 0.9, h.sheer(0) + 0.6, motor,
                  bevel=0.12).location.y = side
        return

    if kind == 'sport':  # low open-sport coupé with a dark hardtop
        h = Hull(L, L * 0.24, L * 0.085, L * 0.015, L * 0.035)
        h.build(paint); rails(h, 0.6, 0.99, 0.45, chrome)
        z = h.sheer(0.3)
        info = level('house', h, 0.24, 0.66, z - 0.3, L * 0.07, house, glass, rake=1.3, band=(0.2, 0.92), sleek=True,
                     roof_over=0.6)
        cushions(0.04 * L, 0.2 * L, L * 0.17, z - 0.1, white, accent, 3)
        cushions(0.7 * L, 0.84 * L, L * 0.12, h.sheer(0.75) - 0.08, white, accent, 2)
        hull_windows(h, glass, 0.38, 0.62, 0.5, L * 0.03)
        stripe(h, chrome, 0.0, 0.97, dz=-L * 0.01, r=L * 0.0016)
        return

    if kind == 'flybridge':
        h = Hull(L, L * 0.25, L * 0.095, L * 0.02, L * 0.04)
        h.build(paint); rails(h, 0.55, 0.99, 0.8, chrome)
        z = h.sheer(0.3)
        i1 = level('main', h, 0.12, 0.64, z - 0.3, L * 0.085, white, glass, rake=1.0, band=(0.25, 0.85))
        i2 = level('fly', h, 0.2, 0.52, i1['top'], L * 0.04, white, glass, rake=1.4, band=(0.15, 0.7), roof_over=1.2)
        prism('hardtop', 0.16 * L, 0.42 * L, 0.16 * L, 0.42 * L, i2['w0'] + 0.2, i2['w1'], i2['w0'] + 0.2, i2['w1'],
              i2['top'] + 1.3, i2['top'] + 1.45, white, bevel=0.08)
        for xx in (0.18, 0.3):
            for side in (-1, 1):
                tube('strut', [(xx * L, side * i2['w0'] * 0.45, i2['top']), (xx * L, side * i2['w0'] * 0.45, i2['top'] + 1.35)],
                     L * 0.003, white)
        mast(dict(x0=0.3 * L, x1=0.42 * L, w1=i2['w1'], top=i2['top'] + 1.45), h, white, glass, chrome, L * 0.03)
        cushions(0.68 * L, 0.84 * L, L * 0.13, h.sheer(0.75) - 0.06, white, accent, 3)
        hull_windows(h, glass, 0.42, 0.66, 0.48, L * 0.025)
        if stripe_mat: stripe(h, stripe_mat, 0.0, 0.97, dz=-L * 0.015, r=L * 0.0035)
        return

    if kind == 'explorer':
        plumb = True
        h = Hull(L, L * 0.27, L * 0.1, L * 0.012, L * 0.05, plumb=plumb)
        h.build(paint); rails(h, 0.6, 0.995, 1.0, chrome)
        z = h.sheer(0.3)
        n = y.get('levels', 2)
        info = None; zb = z - 0.3
        for i in range(n):
            t0 = 0.22 + 0.05 * i; t1 = 0.74 - 0.08 * i
            info = level(f'lvl{i}', h, t0, t1, zb, max(2.6, L * 0.06) if i == 0 else max(2.3, L * 0.05), house, glass,
                         rake=0.35, band=(0.3, 0.82), roof_over=0.4 + 0.2 * i)
            zb = info['top']
        mast(info, h, white, glass, chrome, max(2.0, L * 0.06))
        tender(0.04 * L, h.sheer(0.05) - 0.1, max(1.6, L * 0.07), mat('tender', PAINT['graphite'] if y['paint'] != 'graphite' else PAINT['sand'], 0.2, 0, 1), white)
        if y.get('solar'):
            solar = mat('solar', (0.03, 0.05, 0.12), 0.15, 0.3)
            prism('solar', info['x0'] - 0.5, info['x1'] - 0.3, info['x0'] - 0.5, info['x1'] - 0.3, info['w0'] + 0.6,
                  info['w1'] + 0.4, info['w0'] + 0.6, info['w1'] + 0.4, info['top'] + 0.05, info['top'] + 0.15, solar,
                  bevel=0.03)
        hull_windows(h, glass, 0.3, 0.7, 0.55, 0, n=int(L / 4), port=max(0.15, L * 0.006))
        stripe(h, white if y['paint'] != 'pearl' else glass, 0.0, 0.995, dz=-L * 0.012, r=L * 0.003)
        return

    # super / mega yachts
    sleek = y.get('sleek', False); plumb = y.get('plumb', False); n = y['levels']
    h = Hull(L, L * (0.18 if sleek else 0.19), L * 0.08, L * 0.012, L * 0.03, plumb=plumb)
    h.build(paint)
    fore = 0.72 if not y.get('heli') else 0.68
    rails(h, fore - 0.04, 0.995, max(0.9, L * 0.012), chrome)
    z = h.sheer(0.3)
    info = None; zb = z - 0.3
    lh = max(2.6, L * 0.036)
    for i in range(n):
        t0 = 0.05 + 0.09 * i + (0.03 if sleek else 0)
        t1 = fore + 0.01 - 0.035 * i - 0.006 * i * i
        if i == n - 1 and n >= 4: t1 -= 0.03
        info = level(f'lvl{i}', h, t0, t1, zb, lh * (1.0 if i < n - 1 else 0.85), house, glass,
                     rake=0.7 if not sleek else 0.95, band=(0.3, 0.86) if i else (0.35, 0.8), sleek=sleek,
                     roof_over=0.8 + 0.15 * i, wf=0.9 - 0.07 * i)
        if i < n - 1:
            roof_rails(info, max(0.9, L * 0.012), chrome, r)
            prism('aftdeck', info['x0'] + 0.15, info['x0'] + (info['x1'] - info['x0']) * 0.22, info['x0'] + 0.15,
                  info['x0'] + (info['x1'] - info['x0']) * 0.22, info['w0'] - 0.1, info['w0'] - 0.1, info['w0'] - 0.1,
                  info['w0'] - 0.1, info['top'], info['top'] + 0.04, teak())
        zb = info['top']
    mast(info, h, white, glass, chrome, max(2.5, L * 0.05))
    cushions(info['x0'] + 0.6, info['x0'] + 0.6 + L * 0.06, info['w0'] * 0.6, info['top'], white, accent, 3)
    if y.get('heli'): helipad(h, fore + 0.02, 0.9, grey, white)
    else: cushions((fore + 0.03) * L, (fore + 0.13) * L, h.beam(fore + 0.08) * 1.1, h.sheer(fore + 0.08), white, accent, 3)
    hull_windows(h, glass, 0.3, 0.6 if not sleek else 0.66, 0.55, max(0.5, L * 0.013))
    hull_windows(h, glass, 0.63 if not sleek else 0.7, 0.82, 0.5, 0, n=max(3, int(L / 12)), port=max(0.15, L * 0.0045))
    stripe(h, stripe_mat or chrome, 0.0, 0.995, dz=-L * 0.014, r=L * (0.003 if stripe_mat else 0.0012))
    # swim platform
    prism('platform', -L * 0.035, 0.02, -L * 0.035, 0.02, h.B * 0.8, h.B * 0.85, h.B * 0.8, h.B * 0.85,
          L * 0.008, L * 0.014, teak(), bevel=0.04)

# ---------------------------------------------------------------- scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 64
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'Medium High Contrast'
    sc.view_settings.exposure = 0.0
    world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
    nt = world.node_tree; bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.45; ramp.color_ramp.elements[0].color = (0.22, 0.24, 0.27, 1)
    ramp.color_ramp.elements[1].position = 0.6; ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1)
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1
    nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.28

def lights_and_camera(L):
    def area(loc, size, energy, color=(1, 1, 1)):
        d = bpy.data.lights.new('a', 'AREA'); d.size = size; d.energy = energy; d.color = color
        o = bpy.data.objects.new('a', d); bpy.context.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((L * 0.45, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    s = L * L
    area((L * 1.2, -L * 1.0, L * 1.4), L * 1.2, 110 * s)     # key, front-right above
    area((-L * 0.6, -L * 0.8, L * 0.6), L * 1.0, 25 * s, (0.9, 0.95, 1.0))  # fill from the stern
    area((L * 0.4, L * 1.2, L * 1.0), L * 1.0, 40 * s)      # rim from behind
    cam_d = bpy.data.cameras.new('c'); cam_d.lens = 55
    cam = bpy.data.objects.new('c', cam_d); bpy.context.collection.objects.link(cam)
    target = Vector((L * 0.48, 0, L * 0.05))
    cam.location = target + Vector((L * 1.45, -L * 1.5, L * 0.6))
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    return cam

def frame(cam, margin=0.04):
    sc = bpy.context.scene; bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    xs, ys = [], []
    for ob in sc.objects:
        if ob.type not in ('MESH', 'CURVE'): continue
        ev = ob.evaluated_get(dg)
        try: me = ev.to_mesh()
        except Exception: continue
        mw = ev.matrix_world
        for v in me.vertices[::max(1, len(me.vertices) // 4000)]:
            p = world_to_camera_view(sc, cam, mw @ v.co); xs.append(p.x); ys.append(p.y)
        ev.to_mesh_clear()
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    k = min((1 - 2 * margin) / (x1 - x0), (1 - 2 * margin) / (y1 - y0))
    cam.data.lens *= k
    # camera shift is in units of the larger sensor dimension (width here)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    cam.data.shift_x = (cx - 0.5) * k
    cam.data.shift_y = (cy - 0.5) * k * H / W

def render(y):
    reset(); build(y)
    cam = lights_and_camera(y['L'])
    frame(cam)
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, f"yacht-{y['slug']}.png")
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    # Keep the files small: 720x480 like the finish paintings, full colour so the hull gradients don't band.
    from PIL import Image
    Image.open(path).convert('RGBA').resize((720, 480), Image.LANCZOS).save(path, optimize=True)
    return path

if __name__ == '__main__':
    want = set(sys.argv[1:])
    for y in YACHTS:
        if want and y['slug'] not in want: continue
        print('rendered', render(y), flush=True)
