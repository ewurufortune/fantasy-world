# Renders the Luxury Store's designer bags (Classic's Aurelle store, Fashion department) as product shots in the
# style of assets/luxury: a three-quarter studio view on a transparent background.
#
#   pip install bpy            # Blender as a Python module (5.x)
#   python scripts/blender/luxury-bags.py [out_dir] [bag-id ...]
#
# Writes raw renders to out_dir (default /tmp/luxury-bags). scripts/build-luxury-bags.py crops, sizes and compresses
# them into assets/luxury/bags. Every bag is modelled here from primitives: shapes evoke each style, with no logos.
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix

OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('bag-') else '/tmp/luxury-bags'
ONLY = [a for a in sys.argv[1:] if a.startswith('bag-')]

def rgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1,)

# ---------------------------------------------------------------- scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = 96
    s.cycles.use_denoising = True
    s.render.film_transparent = True
    s.render.resolution_x, s.render.resolution_y = 1500, 1100
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Punchy'
    s.view_settings.exposure = 0.1
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 0.4
    global REF
    REF = bpy.data.objects.new('ref', None); link(REF)
    return s

def light(name, loc, energy, size, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.size = size; d.color = color
    o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o); o.location = loc
    c = o.constraints.new('TRACK_TO'); c.target = TARGET; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    return o

def camera(h, az=-28, el=13, dist=2.4):
    global TARGET
    TARGET = bpy.data.objects.new('target', None); bpy.context.scene.collection.objects.link(TARGET)
    TARGET.location = (0, 0, h * 0.55)
    cd = bpy.data.cameras.new('cam'); cd.lens = 85
    cam = bpy.data.objects.new('cam', cd); bpy.context.scene.collection.objects.link(cam)
    a, e = math.radians(az), math.radians(el)
    cam.location = (math.sin(a) * dist * math.cos(e), -math.cos(a) * dist * math.cos(e), h * 0.55 + dist * math.sin(e))
    c = cam.constraints.new('TRACK_TO'); c.target = TARGET; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    bpy.context.scene.camera = cam
    light('key', (-1.4, -1.6, 1.9), 300, 1.6)
    light('fill', (1.8, -1.0, 0.8), 90, 2.2)
    light('rim', (0.6, 1.8, 1.6), 220, 1.2)
    light('top', (0, 0, 2.6), 70, 2.5)

# ---------------------------------------------------------------- materials
def node(nt, kind, x=0, y=0, **inputs):
    n = nt.nodes.new(kind); n.location = (x, y)
    for k, v in inputs.items(): n.inputs[k].default_value = v
    return n

def math_node(nt, op, a, b=None, clamp=False):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
    for i, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: nt.links.new(v, n.inputs[i])
    return n.outputs[0]

def leather(name, color, rough=0.42, pattern=None, scale=26.0, coat=0.0, sheen=0.0, grain=0.35, metallic=0.0):
    """Leather with a bump pattern: None (smooth, grained), 'quilt' (diamond), 'chevron', 'cannage', 'saffiano', 'pleat', 'canvas'."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = rgb(color) if isinstance(color, str) else color
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metallic
    p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = 0.05
    p.inputs['Sheen Weight'].default_value = sheen
    tc = nt.nodes.new('ShaderNodeTexCoord'); tc.object = REF; sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
    X, Y, Z = sep.outputs
    height = None
    if pattern in ('quilt', 'cannage'):
        u = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', X, Z), scale)
        v = math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', X, Z), scale)
        # Y joins in a little so the quilting wraps round the sides
        u = math_node(nt, 'ADD', u, math_node(nt, 'MULTIPLY', Y, scale))
        v = math_node(nt, 'ADD', v, math_node(nt, 'MULTIPLY', Y, scale))
        du = math_node(nt, 'PINGPONG', u, 0.5); dv = math_node(nt, 'PINGPONG', v, 0.5)
        d = math_node(nt, 'MINIMUM', du, dv)
        height = math_node(nt, 'POWER', math_node(nt, 'MULTIPLY', d, 2.0, clamp=True), 0.45)
    elif pattern == 'chevron':
        u = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', math_node(nt, 'ABSOLUTE', X), math_node(nt, 'MULTIPLY', Z, -0.9)), scale)
        d = math_node(nt, 'PINGPONG', u, 0.5)
        height = math_node(nt, 'POWER', math_node(nt, 'MULTIPLY', d, 2.0, clamp=True), 0.45)
    elif pattern == 'pleat':
        # soft gathers that fan in toward the frame at the top
        u = math_node(nt, 'MULTIPLY', math_node(nt, 'DIVIDE', X, math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', Z, -2.2), 1.0)), scale)
        height = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', math_node(nt, 'SINE', math_node(nt, 'MULTIPLY', u, 6.2832)), 1.0), 0.5)
    elif pattern == 'saffiano':
        u = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', X, Z), 900); v = math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', X, Z), 900)
        height = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', math_node(nt, 'PINGPONG', u, 0.5), math_node(nt, 'PINGPONG', v, 0.5)), 0.6)
    elif pattern == 'canvas':
        u = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', X, Y), 1400); v = math_node(nt, 'MULTIPLY', Z, 1400)
        height = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', math_node(nt, 'PINGPONG', u, 0.5), math_node(nt, 'PINGPONG', v, 0.5)), 0.6)
    bump_out = None
    if height is not None:
        b = node(nt, 'ShaderNodeBump', Strength=(1.6 if pattern == 'pleat' else 0.9) if pattern != 'saffiano' else 0.25, Distance=0.004 if pattern not in ('saffiano', 'canvas') else 0.0006)
        nt.links.new(height, b.inputs['Height']); bump_out = b.outputs[0]
    if grain:
        vor = node(nt, 'ShaderNodeTexVoronoi', Scale=520.0)
        nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
        g = node(nt, 'ShaderNodeBump', Strength=grain * 0.25, Distance=0.0005)
        nt.links.new(vor.outputs['Distance'], g.inputs['Height'])
        if bump_out is not None: nt.links.new(bump_out, g.inputs['Normal'])
        bump_out = g.outputs[0]
    if bump_out is not None: nt.links.new(bump_out, p.inputs['Normal'])
    return m

def metal(kind='gold'):
    c = {'gold': '#e8c27a', 'silver': '#dcdde2', 'gunmetal': '#5a5c63', 'rose': '#e3b49c'}[kind]
    return leather(kind, c, rough=0.18, metallic=1.0, grain=0)

# ---------------------------------------------------------------- geometry helpers
def link(obj):
    bpy.context.scene.collection.objects.link(obj); return obj

def mesh_obj(name, bm, mats):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me))
    for m in mats: o.data.materials.append(m)
    for poly in o.data.polygons: poly.use_smooth = True
    return o

def smooth_mods(o, bevel=0.0, segs=4, sub=2, solid=0.0):
    if solid:
        s = o.modifiers.new('solid', 'SOLIDIFY'); s.thickness = solid; s.offset = 0
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL'); b.width = bevel; b.segments = segs; b.limit_method = 'ANGLE'
        b.angle_limit = math.radians(35); b.harden_normals = False
    if sub:
        s = o.modifiers.new('sub', 'SUBSURF'); s.levels = sub; s.render_levels = sub
    return o

class Body:
    """A bag body: a box w×h×d, its top resized to tw×td (taper or flare), optionally open at the top with a lining."""
    def __init__(s, w, h, d, tw=None, td=None, bevel=0.02, sub=2, mat=None, lining=None, open_top=False, bulge=0.0,
                 round_bottom=0.0, cuts=3):
        s.w, s.h, s.d, s.tw, s.td = w, h, d, tw if tw is not None else w, td if td is not None else d
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, 0.5))
        # loop cuts give the bulge and the bevel something to hold on to
        edges = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 0.5]
        bmesh.ops.subdivide_edges(bm, edges=edges, cuts=cuts, use_grid_fill=True)
        for v in bm.verts:
            z = v.co.z
            v.co.x *= w + (s.tw - w) * z
            v.co.y *= d + (s.td - d) * z
            v.co.z *= h
            if bulge:  # the front and back swell between the seams
                fx = 1 - (2 * v.co.x / max(w, s.tw)) ** 2; fz = math.sin(math.pi * min(max(z, 0), 1))
                v.co.y += math.copysign(bulge * max(fx, 0) * fz, v.co.y) if abs(v.co.y) > 1e-6 else 0
            if round_bottom and z < 0.01:
                fx = (2 * v.co.x / w) ** 2
                v.co.z += round_bottom * fx
        if open_top:
            top = [f for f in bm.faces if f.normal.z > 0.9 and all(v.co.z > h - 1e-4 for v in f.verts)]
            r = bmesh.ops.inset_region(bm, faces=top, thickness=0.006, depth=0)
            r = bmesh.ops.extrude_face_region(bm, geom=top)
            nv = [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]
            bmesh.ops.translate(bm, verts=nv, vec=(0, 0, -h * 0.35))
            for f in bm.faces:
                c = f.calc_center_median()
                if c.z < h - 0.002 and abs(c.x) < s.tw / 2 - 0.004 and abs(c.y) < s.td / 2 - 0.004 and c.z > h * 0.6: f.material_index = 1
            for f in top: f.material_index = 1
        s.obj = mesh_obj('body', bm, [mat] + ([lining] if lining else []))
        smooth_mods(s.obj, bevel=bevel, sub=sub)

    def half_w(s, z): return (s.w + (s.tw - s.w) * z / s.h) / 2
    def front_y(s, z): return -(s.d + (s.td - s.d) * z / s.h) / 2
    def front_basis(s, z, out=0.0):
        """A matrix placing local XY on the front face at height z: x across, y up the face, z out of it."""
        ey = Vector((0, s.front_y(s.h) - s.front_y(0), s.h)).normalized(); ex = Vector((1, 0, 0)); ez = ex.cross(ey)
        o = Vector((0, s.front_y(z), z)) + ez * out
        return Matrix(((ex.x, ey.x, ez.x, o.x), (ex.y, ey.y, ez.y, o.y), (ex.z, ey.z, ez.z, o.z), (0, 0, 0, 1)))

def shape2d(name, pts, depth, mat, matrix, bevel=0.0015):
    """An extruded flat shape (a flap, a plaque) from a closed outline in local XY."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = depth / 2; cu.bevel_depth = bevel; cu.bevel_resolution = 3; cu.resolution_u = 6
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, (x, y) in zip(sp.points, pts): p.co = (x, y, 0, 1)
    sp.use_cyclic_u = True
    o = link(bpy.data.objects.new(name, cu)); o.data.materials.append(mat); o.matrix_world = matrix
    return o

def rounded_outline(top_hw, bot_hw, length, r, kind='round', n=10):
    """Flap outline hanging from y=0 down to -length. kind: round corners, 'arc' (semicircle bottom), 'tri' (point)."""
    pts = [(-top_hw, 0.0), (top_hw, 0.0)]
    if kind == 'tri':
        return pts + [(bot_hw, -length * 0.15), (r * 1.6, -length + r * 0.7), (r * 0.6, -length + r * 0.1), (-r * 0.6, -length + r * 0.1),
                      (-r * 1.6, -length + r * 0.7), (-bot_hw, -length * 0.15)]
    if kind == 'arc':
        ry = min(bot_hw, length * 0.9)
        return pts + [(bot_hw * math.cos(-math.pi * i / (2 * n)), -(length - ry) + ry * math.sin(-math.pi * i / (2 * n))) for i in range(2 * n + 1)]
    pts += [(bot_hw, -length + r)]
    for i in range(n + 1):
        a = -math.pi / 2 * i / n
        pts.append((bot_hw - r + r * math.cos(a), -length + r + r * math.sin(a)))
    for i in range(n + 1):
        a = -math.pi / 2 - math.pi / 2 * i / n
        pts.append((-bot_hw + r + r * math.cos(a), -length + r + r * math.sin(a)))
    return pts

def tube(name, pts, radius, mat, flat=1.0):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = 4
    cu.resolution_u = 4; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts): p.co = (*c, 1)
    o = link(bpy.data.objects.new(name, cu)); o.data.materials.append(mat)
    if flat != 1.0:
        # flatten the cross-section into a strap: a taper object is overkill, scale the bevel profile instead
        cu.bevel_mode = 'OBJECT'
        prof = bpy.data.curves.new(name + '-p', 'CURVE'); prof.dimensions = '2D'
        ps = prof.splines.new('POLY'); k = 16; ps.points.add(k - 1)
        for i, p in enumerate(ps.points):
            a = 2 * math.pi * i / k; p.co = (radius * math.cos(a), radius * flat * math.sin(a), 0, 1)
        ps.use_cyclic_u = True
        po = bpy.data.objects.new(name + '-p', prof); cu.bevel_object = po
    return o

def arc(p0, p1, rise, n=40, sag_y=0.0):
    p0, p1 = Vector(p0), Vector(p1); out = []
    for i in range(n + 1):
        t = i / n; p = p0.lerp(p1, t)
        p.z += rise * math.sin(math.pi * t) ** 0.85; p.y += sag_y * math.sin(math.pi * t)
        out.append(tuple(p))
    return out

def handle_pair(b, mat, rise, spread=0.55, radius=0.007, back=True, inset=0.35, ring=None):
    z = b.h - 0.004
    ys = [b.front_y(b.h) * inset * 2 * 0.5] + ([-b.front_y(b.h) * inset] if back else [])
    out = []
    for y in ys:
        hw = b.half_w(b.h) * spread
        out.append(tube('handle', arc((-hw, y, z), (hw, y, z), rise), radius, mat))
        if ring:
            for x in (-hw, hw): torus('ring', (x, y, z + 0.004), 0.011, 0.0028, ring, rot=(0, math.pi / 2, 0))
    return out

def torus(name, loc, R, r, mat, rot=(0, 0, 0), scale=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, segments=1, radius=1)  # placeholder so bm isn't empty when ops fail
    bm.clear()
    seg, ring = 32, 12
    verts = []
    for i in range(seg):
        a = 2 * math.pi * i / seg; row = []
        for j in range(ring):
            b2 = 2 * math.pi * j / ring
            row.append(bm.verts.new(((R + r * math.cos(b2)) * math.cos(a) * scale[0], (R + r * math.cos(b2)) * math.sin(a) * scale[1], r * math.sin(b2) * scale[2])))
        verts.append(row)
    for i in range(seg):
        for j in range(ring):
            bm.faces.new((verts[i][j], verts[(i + 1) % seg][j], verts[(i + 1) % seg][(j + 1) % ring], verts[i][(j + 1) % ring]))
    o = mesh_obj(name, bm, [mat]); o.location = loc; o.rotation_euler = rot
    return o

def box(name, size, mat, matrix, bevel=0.002, sub=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    o = mesh_obj(name, bm, [mat]); o.matrix_world = matrix
    smooth_mods(o, bevel=bevel, segs=3, sub=sub)
    return o

def cylinder(name, r, depth, mat, matrix, seg=32, bevel=0.001):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=depth)
    o = mesh_obj(name, bm, [mat]); o.matrix_world = matrix
    smooth_mods(o, bevel=bevel, segs=2, sub=0)
    return o

def chain(name, pts, mat, R=0.0075, r=0.0022, stretch=1.55):
    """Curb chain along a polyline: links placed by arc length, every other one turned 90° about the path."""
    P = [Vector(p) for p in pts]; L = [0.0]
    for a, b2 in zip(P, P[1:]): L.append(L[-1] + (b2 - a).length)
    pitch = (2 * R * stretch) * 0.78
    bm = bmesh.new(); k = 0; s = pitch / 2
    while s < L[-1] - pitch / 2:
        i = max(j for j in range(len(L) - 1) if L[j] <= s); t = (s - L[i]) / max(L[i + 1] - L[i], 1e-9)
        pos = P[i].lerp(P[i + 1], t); tan = (P[i + 1] - P[i]).normalized()
        q = tan.to_track_quat('X', 'Z').to_matrix().to_4x4()
        twist = Matrix.Rotation(math.pi / 2 if k % 2 else 0, 4, 'X')
        M = Matrix.Translation(pos) @ q @ twist
        seg, ring = 20, 8; rows = []
        for a_ in range(seg):
            a = 2 * math.pi * a_ / seg; row = []
            for j in range(ring):
                b2 = 2 * math.pi * j / ring
                v = Vector(((R + r * math.cos(b2)) * math.cos(a) * stretch, (R + r * math.cos(b2)) * math.sin(a), r * math.sin(b2)))
                row.append(bm.verts.new(M @ v))
            rows.append(row)
        for a_ in range(seg):
            for j in range(ring):
                bm.faces.new((rows[a_][j], rows[(a_ + 1) % seg][j], rows[(a_ + 1) % seg][(j + 1) % ring], rows[a_][(j + 1) % ring]))
        s += pitch; k += 1
    return mesh_obj(name, bm, [mat])

def studs(name, points, normal_of, size, mat):
    """Pyramid studs at points, each facing out along normal_of(point)."""
    bm = bmesh.new()
    for p in points:
        n = Vector(normal_of(p)).normalized(); q = n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        M = Matrix.Translation(Vector(p)) @ q @ Matrix.Rotation(math.pi / 4, 4, 'Z')
        base = [bm.verts.new(M @ Vector((size * math.cos(a), size * math.sin(a), 0))) for a in (0, math.pi / 2, math.pi, 1.5 * math.pi)]
        tip = bm.verts.new(M @ Vector((0, 0, size * 0.95)))
        for i in range(4): bm.faces.new((base[i], base[(i + 1) % 4], tip))
        bm.faces.new(base[::-1])
    o = mesh_obj(name, bm, [mat])
    for poly in o.data.polygons: poly.use_smooth = False
    return o

def padlock(loc_matrix, mat, size=0.022):
    box('lock', (size, size * 1.05, size * 0.42), mat, loc_matrix @ Matrix.Translation((0, 0, 0)), bevel=size * 0.18, sub=2)
    t = torus('shackle', (0, 0, 0), size * 0.32, size * 0.08, mat, scale=(1, 1, 1))
    t.matrix_world = loc_matrix @ Matrix.Translation((0, size * 0.6, 0))

def on_front(b, z, out, local=Matrix()):
    return b.front_basis(z, out) @ local

def strap_tab(b, x, z, mat, metal_mat):
    """A small leather tab with a ring, where a strap meets the side of the bag."""
    torus('tab-ring', (x, 0, z), 0.010, 0.0026, metal_mat, rot=(math.pi / 2, 0, 0))

# ---------------------------------------------------------------- the bags
BAGS = {}
def bag(id_):
    def deco(fn): BAGS[id_] = fn; return fn
    return deco

def inner(b, mat):
    """An open top: the lining seen just inside the rim."""
    return box('inside', (b.tw - 0.022, b.td - 0.014, 0.004), mat, Matrix.Translation((0, 0, b.h + 0.0005)), bevel=0.003, sub=1)

def flap_on(b, length, mat, kind='round', r=0.03, cover=1.0, out=0.004, depth=0.006, z_top=None):
    zt = b.h if z_top is None else z_top
    th = b.half_w(zt) * cover
    zb = zt - length
    bh = b.half_w(zb) * cover
    pts = rounded_outline(th, bh, length, r, kind)
    return shape2d('flap', pts, depth, mat, on_front(b, zt, out))

def lid(b, mat, depth=0.004, cover=1.0):
    """The part of a flap that lies across the top before folding down the front."""
    m = Matrix.Translation((0, 0, b.h + depth / 2 - 0.001))
    return box('lid', (b.tw * cover * 0.99, b.td * 0.99, depth), mat, m, bevel=0.003, sub=1)

@bag('bag-le-sac-11')  # Armani Le Sac 11: soft, rounded, two top handles
def _(gold):
    m = leather('taupe', '#9c8576', rough=0.55, grain=0.8)
    b = Body(0.36, 0.26, 0.15, tw=0.40, td=0.10, bevel=0.05, sub=2, mat=m, bulge=0.012, round_bottom=0.0)
    handle_pair(b, m, 0.13, spread=0.42, radius=0.008)
    box('zip', (b.tw * 0.8, 0.012, 0.004), metal('gold'), Matrix.Translation((0, 0, b.h + 0.003)), bevel=0.001, sub=0)
    return b

@bag('bag-heroine')  # Alexander McQueen Heroine: big slouchy hobo, one handle, metal bar
def _(gold):
    m = leather('black', '#1d1c1f', rough=0.38, grain=0.7)
    b = Body(0.40, 0.27, 0.13, tw=0.30, td=0.06, bevel=0.07, sub=3, mat=m, bulge=0.02, round_bottom=0.04)
    tube('handle', arc((-0.11, 0, b.h - 0.01), (0.11, 0, b.h - 0.01), 0.15), 0.010, m)
    g = metal('silver')
    for x in (-0.11, 0.11): torus('ring', (x, 0, b.h + 0.004), 0.016, 0.004, g, rot=(math.pi / 2, 0, 0))
    box('bar', (0.12, 0.010, 0.012), g, on_front(b, b.h * 0.72, 0.012), bevel=0.004, sub=1)
    return b

@bag('bag-rockstud')  # Valentino Rockstud: structured tote with pyramid studs on every edge
def _(gold):
    m = leather('blush', '#e7b5ad', rough=0.45, grain=0.6)
    b = Body(0.32, 0.24, 0.13, tw=0.36, td=0.10, bevel=0.012, sub=1, mat=m)
    handle_pair(b, m, 0.10, spread=0.45, radius=0.0065)
    g = metal('gold'); pts = []
    for i in range(15):
        t = i / 14; z = b.h * (0.06 + 0.88 * t)
        for sx in (-1, 1): pts.append((sx * (b.half_w(z) - 0.004), b.front_y(z) - 0.003, z))
    for i in range(17):
        t = i / 16; x = (-0.5 + t) * (b.tw - 0.03)
        pts.append((x, b.front_y(b.h) - 0.003, b.h - 0.006))
        pts.append(((-0.5 + t) * (b.w - 0.03), b.front_y(0) - 0.003, 0.006))
    studs('studs', pts, lambda p: (0, -1, 0.15), 0.0058, g)
    return b

@bag('bag-sac-de-jour')  # Saint Laurent Sac de Jour: tall structured tote, accordion sides, rolled handles, small lock
def _(gold):
    m = leather('cognac', '#8a4b2a', rough=0.35, grain=0.5)
    b = Body(0.33, 0.27, 0.16, tw=0.36, td=0.08, bevel=0.008, sub=1, mat=m)
    inner(b, leather('lining', '#2b1a12', rough=0.7))
    handle_pair(b, m, 0.10, spread=0.40, radius=0.0075)
    padlock(on_front(b, b.h * 0.80, 0.014), metal('gold'), size=0.020)
    tube('lock-cord', arc((-0.004, b.front_y(b.h) * 0.6, b.h), (0.0, b.front_y(b.h * 0.86) - 0.012, b.h * 0.86), 0.01, n=10), 0.0018, m)
    return b

@bag('bag-sicily')  # Dolce & Gabbana Sicily: boxy trapezoid, flap with a plaque, one top handle
def _(gold):
    m = leather('red', '#b3172d', rough=0.32, grain=0.5)
    b = Body(0.30, 0.22, 0.12, tw=0.24, td=0.10, bevel=0.012, sub=1, mat=m)
    lid(b, m); flap_on(b, 0.12, m, r=0.012, cover=1.0)
    box('plaque', (0.06, 0.022, 0.004), metal('gold'), on_front(b, b.h - 0.085, 0.009), bevel=0.0015, sub=1)
    tube('handle', arc((-0.06, 0, b.h + 0.004), (0.06, 0, b.h + 0.004), 0.085), 0.008, m)
    for x in (-0.06, 0.06): box('tab', (0.016, 0.024, 0.012), m, Matrix.Translation((x, 0, b.h + 0.006)), bevel=0.003)
    return b

@bag('bag-antigona')  # Givenchy Antigona: trapezoid, triangular front flap, one handle
def _(gold):
    m = leather('ink', '#2a3550', rough=0.12, grain=0.15, coat=0.6)
    b = Body(0.36, 0.25, 0.14, tw=0.28, td=0.10, bevel=0.010, sub=1, mat=m)
    flap_on(b, 0.13, m, kind='tri', r=0.012, cover=0.98)
    g = metal('silver')
    cylinder('stud', 0.008, 0.006, g, on_front(b, b.h - 0.12, 0.011))
    tube('handle', arc((-0.07, 0, b.h + 0.004), (0.07, 0, b.h + 0.004), 0.09), 0.008, m)
    for x in (-0.07, 0.07): torus('ring', (x, 0, b.h + 0.006), 0.010, 0.0026, g, rot=(math.pi / 2, 0, 0))
    return b

@bag('bag-loulou')  # YSL LouLou: chevron-quilted shoulder bag with a chain
def _(gold):
    m = leather('fog', '#8f8a86', rough=0.6, pattern='chevron', scale=17, grain=0.6)
    b = Body(0.31, 0.22, 0.09, tw=0.29, td=0.08, bevel=0.03, sub=2, mat=m, bulge=0.008)
    flap_on(b, 0.12, m, r=0.025, cover=1.0, out=0.005, depth=0.007)
    g = metal('silver')
    box('clasp', (0.05, 0.03, 0.005), g, on_front(b, b.h - 0.10, 0.011), bevel=0.003)
    chain('chain', arc((-b.half_w(b.h) + 0.01, 0, b.h - 0.02), (b.half_w(b.h) - 0.01, 0, b.h - 0.02), 0.15, n=60), g)
    return b

@bag('bag-matelasse')  # Miu Miu Matelassé: puffy diamond quilting, flap, two top handles
def _(gold):
    m = leather('powder', '#a9c3dc', rough=0.5, pattern='quilt', scale=20, grain=0.5)
    b = Body(0.30, 0.21, 0.13, tw=0.28, td=0.11, bevel=0.03, sub=2, mat=m, bulge=0.006)
    lid(b, m, cover=0.98); flap_on(b, 0.10, m, r=0.02, cover=0.98)
    g = metal('gold')
    box('clasp', (0.045, 0.02, 0.005), g, on_front(b, b.h - 0.09, 0.010), bevel=0.002)
    handle_pair(b, m, 0.085, spread=0.38, radius=0.0065, ring=g)
    return b

@bag('bag-lola')  # Burberry Lola: quilted shoulder bag, chain, small flap
def _(gold):
    m = leather('honey', '#c08a4a', rough=0.45, pattern='quilt', scale=16, grain=0.5)
    b = Body(0.27, 0.18, 0.08, tw=0.27, td=0.07, bevel=0.025, sub=2, mat=m, bulge=0.006)
    flap_on(b, 0.13, m, r=0.03, cover=1.0, out=0.005)
    g = metal('gold')
    cylinder('disc', 0.014, 0.005, g, on_front(b, b.h - 0.10, 0.011))
    chain('chain', arc((-0.12, 0, b.h - 0.015), (0.12, 0, b.h - 0.015), 0.13, n=60), g)
    return b

@bag('bag-alix')  # Tom Ford Alix: soft shoulder bag with a padlock chain across the front
def _(gold):
    m = leather('emerald', '#1f5b47', rough=0.4, grain=0.6)
    b = Body(0.34, 0.22, 0.10, tw=0.32, td=0.08, bevel=0.035, sub=2, mat=m, bulge=0.01)
    flap_on(b, 0.10, m, kind='arc', cover=0.92, out=0.006)
    g = metal('gold')
    padlock(on_front(b, b.h - 0.11, 0.015), g, size=0.024)
    tube('strap', arc((-0.15, 0, b.h - 0.02), (0.15, 0, b.h - 0.02), 0.16), 0.007, m, flat=0.4)
    for x in (-0.15, 0.15): torus('ring', (x, 0, b.h - 0.01), 0.011, 0.003, g, rot=(math.pi / 2, 0, 0))
    return b

@bag('bag-city')  # Balenciaga City: slouchy moto bag, studded, two handles, zip
def _(gold):
    m = leather('slate', '#4e5257', rough=0.65, grain=1.2)
    b = Body(0.36, 0.22, 0.13, tw=0.34, td=0.10, bevel=0.05, sub=3, mat=m, bulge=0.012, round_bottom=0.01)
    g = metal('silver')
    handle_pair(b, m, 0.10, spread=0.48, radius=0.007)
    box('zip', (b.tw * 0.75, 0.010, 0.004), metal('gunmetal'), Matrix.Translation((0, 0, b.h + 0.002)), bevel=0.001, sub=0)
    pts = []
    for sx in (-1, 1):
        for i in range(6):
            a = 2 * math.pi * i / 6; pts.append((sx * 0.13 + 0.014 * math.cos(a), b.front_y(b.h * 0.86) - 0.006, b.h * 0.86 + 0.014 * math.sin(a)))
    for p in pts: cylinder('stud', 0.0045, 0.004, g, Matrix.Translation(p) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    tube('strap', [(x, b.front_y(b.h * 0.5) - 0.009, b.h * 0.5) for x in (-0.12, 0.12)], 0.006, m, flat=0.3)
    return b

@bag('bag-lady-dior')  # Lady Dior: boxy, cannage stitching, arched handles, hanging charms
def _(gold):
    m = leather('patent-black', '#151417', rough=0.08, pattern='cannage', scale=17, coat=1.0, grain=0)
    b = Body(0.24, 0.20, 0.11, tw=0.23, td=0.10, bevel=0.02, sub=2, mat=m, bulge=0.004)
    g = metal('gold')
    handle_pair(b, m, 0.10, spread=0.52, radius=0.0075, back=True, ring=g)
    x = b.half_w(b.h) * 0.52; y = b.front_y(b.h) * 0.35
    torus('charm-ring', (x, y - 0.012, b.h - 0.012), 0.009, 0.0022, g, rot=(math.pi / 2, 0, 0))
    for i, (dx, dz) in enumerate(((0, -0.03), (0.012, -0.045), (-0.012, -0.05))):
        cylinder('charm', 0.010 - 0.002 * i, 0.003, g, Matrix.Translation((x + dx, y - 0.016 - 0.003 * i, b.h + dz)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    return b

@bag('bag-peekaboo')  # Fendi Peekaboo: structured tote, front opens to show the lining, one handle
def _(gold):
    m = leather('butter', '#e9cf73', rough=0.42, grain=0.5)
    lin = leather('lining', '#c98d3c', rough=0.6, grain=0.8)
    b = Body(0.33, 0.24, 0.14, tw=0.33, td=0.13, bevel=0.010, sub=1, mat=m)
    # the front half tips open: a lining wedge and the tilted upper front panel
    box('opening', (b.w - 0.02, 0.03, 0.018), lin, on_front(b, b.h * 0.6, 0.004), bevel=0.003)
    panel = box('panel', (b.w - 0.004, b.h * 0.42, 0.010), m, on_front(b, b.h * 0.79, 0.016, Matrix.Rotation(math.radians(-9), 4, 'X')), bevel=0.004)
    g = metal('silver')
    box('turnlock', (0.03, 0.04, 0.012), metal('gold'), on_front(b, b.h * 0.62, 0.02), bevel=0.004)
    tube('handle', arc((-0.06, 0, b.h + 0.004), (0.06, 0, b.h + 0.004), 0.09), 0.008, m)
    return b

@bag('bag-b-buzz')  # Balmain B-Buzz: trapezoid, top handle, a big buckle on the front
def _(gold):
    m = leather('ivory', '#efe5d2', rough=0.45, grain=0.6)
    b = Body(0.30, 0.22, 0.12, tw=0.24, td=0.10, bevel=0.015, sub=1, mat=m)
    lid(b, m); flap_on(b, 0.09, m, r=0.010, cover=1.0)
    g = metal('gold')
    t = torus('buckle', (0, 0, 0), 0.03, 0.0045, g, scale=(1.1, 1.0, 1))
    t.matrix_world = on_front(b, b.h - 0.07, 0.012)
    tube('handle', arc((-0.07, 0, b.h + 0.006), (0.07, 0, b.h + 0.006), 0.09), 0.008, leather('tan', '#a46b3c', rough=0.4))
    return b

@bag('bag-classic-flap')  # Chanel Classic Flap: diamond quilting, flap, gold chain interlaced with leather, turn lock
def _(gold):
    m = leather('black', '#18171a', rough=0.38, pattern='quilt', scale=24, grain=0.6, sheen=0.2)
    b = Body(0.26, 0.16, 0.07, tw=0.26, td=0.065, bevel=0.022, sub=2, mat=m, bulge=0.006)
    flap_on(b, 0.10, m, r=0.02, cover=1.0, out=0.005, depth=0.007)
    g = metal('gold')
    box('turnlock', (0.036, 0.022, 0.006), g, on_front(b, b.h - 0.10, 0.010), bevel=0.003)
    chain('chain', arc((-0.115, 0, b.h - 0.01), (0.115, 0, b.h - 0.01), 0.17, n=60), g)
    tube('weave', arc((-0.115, 0, b.h - 0.01), (0.115, 0, b.h - 0.01), 0.17, n=60), 0.0035, m)
    return b

@bag('bag-galleria')  # Prada Galleria: saffiano leather, double handles, wide trapezoid
def _(gold):
    m = leather('cameo', '#d9a7a0', rough=0.35, pattern='saffiano', grain=0, coat=0.25)
    b = Body(0.36, 0.25, 0.16, tw=0.30, td=0.12, bevel=0.012, sub=1, mat=m)
    handle_pair(b, m, 0.10, spread=0.42, radius=0.0075)
    box('plate', (0.06, 0.02, 0.004), metal('gold'), on_front(b, b.h * 0.72, 0.004), bevel=0.0015)
    for sx in (-1, 1): box('side', (0.004, b.td * 0.6, 0.06), m, Matrix.Translation((sx * (b.half_w(b.h * 0.85) + 0.001), 0, b.h * 0.85)), bevel=0.001)
    return b

@bag('bag-pouch')  # Bottega Veneta Pouch: a soft gathered clutch like a cloud
def _(gold):
    m = leather('lilac', '#b9a3d6', rough=0.6, pattern='pleat', scale=18, grain=0.5)
    # a dumpling: full and deep at the bottom, gathered into a thin straight frame at the top
    bm = bmesh.new(); H, A, B, N, K = 0.21, 0.20, 0.085, 64, 40
    rows = []
    for k in range(1, K + 1):
        t = k / K; f = (1 - (1 - t) ** 2.5) ** (1 / 2.5)
        a = A * f * (1 - 0.06 * t); bb = max(B * f * (1 - t ** 2.2) ** 0.7, 0.006)
        row = []
        for i in range(N):
            th = 2 * math.pi * i / N; c, s_ = math.cos(th), math.sin(th)
            row.append(bm.verts.new((a * math.copysign(abs(c) ** 0.7, c), bb * math.copysign(abs(s_) ** 0.9, s_), t * H)))
        rows.append(row)
    for r0, r1 in zip(rows, rows[1:]):
        for i in range(N): bm.faces.new((r0[i], r0[(i + 1) % N], r1[(i + 1) % N], r1[i]))
    bot = bm.verts.new((0, 0, 0)); topc = bm.verts.new((0, 0, H))
    for i in range(N):
        bm.faces.new((bot, rows[0][(i + 1) % N], rows[0][i])); bm.faces.new((topc, rows[-1][i], rows[-1][(i + 1) % N]))
    o = mesh_obj('pouch', bm, [m]); smooth_mods(o, sub=1)
    b = type('B', (), {})(); b.obj = o; b.h = H
    return b

@bag('bag-dionysus')  # Gucci Dionysus: suede shoulder bag, arched flap, round gold closure, chain
def _(gold):
    m = leather('dusty-rose', '#c48f8e', rough=0.85, grain=1.2, sheen=0.6)
    b = Body(0.28, 0.18, 0.08, tw=0.27, td=0.07, bevel=0.014, sub=1, mat=m)
    flap_on(b, 0.13, m, kind='arc', cover=1.0, out=0.005)
    g = metal('gold')
    t = torus('closure', (0, 0, 0), 0.016, 0.004, g, scale=(1.5, 1, 1)); t.matrix_world = on_front(b, b.h - 0.115, 0.011)
    chain('chain', arc((-0.13, 0, b.h - 0.012), (0.13, 0, b.h - 0.012), 0.13, n=60), g)
    return b

@bag('bag-neverfull')  # Louis Vuitton Neverfull: wide coated-canvas tote, open top, slim handles, tan trim
def _(gold):
    m = leather('canvas', '#5a3a26', rough=0.55, pattern='canvas', grain=0)
    lin = leather('lining', '#a83a32', rough=0.7)
    b = Body(0.36, 0.27, 0.15, tw=0.46, td=0.07, bevel=0.012, sub=1, mat=m)
    inner(b, lin)
    tan = leather('vachetta', '#d9a273', rough=0.45)
    for sy in (-1, 1):
        for sx in (-1, 1):
            p0 = (sx * b.half_w(b.h) * 0.38, sy * b.front_y(b.h) * 0.9, b.h - 0.004)
        tube('handle', arc((-b.half_w(b.h) * 0.42, sy * b.front_y(b.h) * 0.9, b.h - 0.005), (b.half_w(b.h) * 0.42, sy * b.front_y(b.h) * 0.9, b.h - 0.005), 0.20), 0.005, tan, flat=0.5)
    box('trim', (b.tw - 0.004, b.td + 0.004, 0.012), tan, Matrix.Translation((0, 0, b.h - 0.006)), bevel=0.002)
    return b

@bag('bag-whitney')  # Michael Kors Whitney: structured top-handle satchel with a shoulder strap
def _(gold):
    m = leather('navy', '#1f2c49', rough=0.4, grain=0.6)
    b = Body(0.30, 0.22, 0.13, tw=0.26, td=0.11, bevel=0.016, sub=1, mat=m)
    lid(b, m); flap_on(b, 0.08, m, r=0.010, cover=1.0)
    g = metal('gold')
    box('clasp', (0.04, 0.016, 0.006), g, on_front(b, b.h - 0.08, 0.010), bevel=0.003)
    tube('handle', arc((-0.06, 0, b.h + 0.006), (0.06, 0, b.h + 0.006), 0.085), 0.0085, m)
    for x in (-0.06, 0.06): torus('ring', (x, 0, b.h + 0.008), 0.010, 0.0028, g, rot=(math.pi / 2, 0, 0))
    return b

@bag('bag-luggage')  # Celine Luggage: a face-like tote with winged sides, front zip pocket, two handles
def _(gold):
    m = leather('dune', '#b49a7c', rough=0.5, grain=0.7)
    wing = leather('wing', '#3b3a3c', rough=0.45, grain=0.7)
    b = Body(0.30, 0.27, 0.12, tw=0.24, td=0.08, bevel=0.014, sub=1, mat=m)
    for sx in (-1, 1):
        pts = [(0, 0), (0.07, 0.02), (0.075, -0.10), (0, -0.16)]
        pts = [(sx * x, y) for x, y in pts]
        if sx < 0: pts = pts[::-1]
        shape2d('wing', pts, 0.006, m, Matrix.Translation((sx * b.half_w(b.h * 0.95), 0, b.h * 0.95)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), bevel=0.002)
    box('pocket', (b.w * 0.82, b.h * 0.42, 0.006), wing, on_front(b, b.h * 0.28, 0.004), bevel=0.003)
    box('zip', (b.w * 0.78, 0.010, 0.006), metal('gold'), on_front(b, b.h * 0.49, 0.008), bevel=0.001, sub=0)
    handle_pair(b, wing, 0.11, spread=0.36, radius=0.007)
    return b

@bag('bag-birkin')  # Hermès Birkin: trapezoid, flap with straps, turn-lock plate and padlock, two rolled handles
def _(gold):
    m = leather('orange', '#d9611f', rough=0.5, grain=1.4)
    b = Body(0.35, 0.25, 0.17, tw=0.31, td=0.15, bevel=0.012, sub=1, mat=m)
    lid(b, m, cover=1.0); flap_on(b, 0.10, m, r=0.006, cover=1.0)
    g = metal('gold')
    for x in (-0.09, 0.09):
        box('strap', (0.03, 0.06, 0.006), m, on_front(b, b.h - 0.05, 0.010, Matrix.Translation((x, 0, 0))), bevel=0.002)
    box('plate', (0.07, 0.016, 0.004), g, on_front(b, b.h - 0.078, 0.009), bevel=0.0015)
    padlock(on_front(b, b.h - 0.13, 0.018), g, size=0.024)
    handle_pair(b, m, 0.09, spread=0.30, radius=0.0085)
    return b

# ---------------------------------------------------------------- run
os.makedirs(OUT, exist_ok=True)
for id_, fn in BAGS.items():
    if ONLY and id_ not in ONLY: continue
    reset()
    b = fn(True)
    camera(getattr(b, 'h', 0.22))
    bpy.context.scene.render.filepath = os.path.join(OUT, id_ + '.png')
    bpy.ops.render.render(write_still=True)
    print('rendered', id_, flush=True)
