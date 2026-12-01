"""Procedural Blender kit for luxury-store aircraft renders.

Axes: +X is the nose, +Y is the aircraft's left side, +Z is up. Units are metres-ish.
Run through render_aircraft.py with Blender's Python (bpy 5.x).
"""
import math
import bpy
import bmesh
from mathutils import Vector, Matrix

TAU = math.pi * 2


# ---------------------------------------------------------------- scene setup
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 64
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 6
    s.render.film_transparent = True
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.render.image_settings.color_depth = '8'
    s.render.image_settings.compression = 100
    s.view_settings.view_transform = 'Standard'
    try:
        s.view_settings.look = 'Medium High Contrast'
    except TypeError:
        pass
    return s


def studio(world_strength=0.55, key=1400.0):
    """Studio horizon world (bright top, dark floor reflection) plus soft key lights."""
    s = bpy.context.scene
    w = bpy.data.worlds.new('Studio')
    s.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    bg = nt.nodes.new('ShaderNodeBackground')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    # Generated world coords are the view direction, Z in [-1, 1] -> remap to [0, 1]
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -1
    mr.inputs['From Max'].default_value = 1
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.05, 0.055, 0.06, 1)
    cr.elements[1].position = 0.49
    cr.elements[1].color = (0.18, 0.19, 0.2, 1)
    e = cr.elements.new(0.53)
    e.color = (0.85, 0.87, 0.9, 1)
    e = cr.elements.new(1.0)
    e.color = (1.0, 1.0, 1.0, 1)
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = world_strength
    nt.links.new(bg.outputs[0], out.inputs[0])

    def area(name, loc, target, size, energy, color=(1, 1, 1)):
        d = bpy.data.lights.new(name, 'AREA')
        d.shape = 'RECTANGLE'
        d.size = size[0]
        d.size_y = size[1]
        d.energy = energy
        d.color = color
        o = bpy.data.objects.new(name, d)
        bpy.context.collection.objects.link(o)
        o.location = loc
        look_at(o, target)
        return o

    area('Key', (16, 12, 16), (0, 0, 0), (12, 8), key)
    area('Fill', (2, 20, 3), (0, 0, 0), (10, 6), key * 0.3)
    area('Rim', (-14, -6, 10), (0, 0, 0), (10, 6), key * 0.6)
    area('Top', (0, 0, 22), (0, 0, 0), (20, 6), key * 0.35)


def look_at(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def camera(loc, target, lens=50, res=(960, 640)):
    s = bpy.context.scene
    c = bpy.data.cameras.new('Cam')
    c.lens = lens
    o = bpy.data.objects.new('Cam', c)
    s.collection.objects.link(o)
    o.location = loc
    look_at(o, target)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = res
    s.render.resolution_percentage = 100
    return o


def frame_camera(cam, margin=0.05, margin_y=None):
    """Zoom (lens) and shift the camera so every mesh fits the frame with a margin."""
    from bpy_extras.object_utils import world_to_camera_view
    s = bpy.context.scene
    margin_y = margin if margin_y is None else margin_y
    cam.data.shift_x = cam.data.shift_y = 0
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    xs, ys = [], []
    for o in s.objects:
        if o.type != 'MESH' or o.hide_render:
            continue
        ev = o.evaluated_get(dg)
        m = ev.to_mesh()
        mw = ev.matrix_world
        for v in m.vertices:
            u = world_to_camera_view(s, cam, mw @ v.co)
            xs.append(u.x)
            ys.append(u.y)
        ev.to_mesh_clear()
    rx, ry = s.render.resolution_x, s.render.resolution_y
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    k = min((1 - 2 * margin) / (max(xs) - min(xs)), (1 - 2 * margin_y) / (max(ys) - min(ys)))
    cam.data.lens *= k
    cam.data.shift_x = (cx - 0.5) * k
    cam.data.shift_y = (cy - 0.5) * k * ry / rx
    return cam


# ---------------------------------------------------------------- materials
def mat_principled(name, color, metallic=0.0, rough=0.3, coat=0.0, coat_rough=0.03,
                   alpha=1.0, transmission=0.0, ior=1.45, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = coat_rough
    b.inputs['IOR'].default_value = ior
    b.inputs['Transmission Weight'].default_value = transmission
    b.inputs['Alpha'].default_value = alpha
    return m


def srgb(hexstr):
    h = hexstr.lstrip('#')
    out = []
    for i in range(3):
        c = int(h[i * 2:i * 2 + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


class Mats:
    def __init__(self, paint_hex='#10c9d8'):
        self.paint = mat_principled('Paint', srgb(paint_hex), rough=0.22, coat=1.0, coat_rough=0.02)
        self.silver = mat_principled('Silver', (0.8, 0.82, 0.85), metallic=1.0, rough=0.16)
        self.chrome = mat_principled('Chrome', (0.9, 0.9, 0.92), metallic=1.0, rough=0.06)
        self.glass = mat_principled('Glass', (0.012, 0.014, 0.018), rough=0.04, coat=1.0, coat_rough=0.0, spec=0.8)
        self.rubber = mat_principled('Rubber', (0.018, 0.018, 0.02), rough=0.6)
        self.dark = mat_principled('DarkMetal', (0.04, 0.042, 0.048), metallic=0.8, rough=0.35)
        self.grey = mat_principled('Grey', (0.32, 0.33, 0.35), metallic=0.7, rough=0.3)
        self.red = mat_principled('Beacon', (0.8, 0.02, 0.02), rough=0.2)
        self.white = mat_principled('White', (0.85, 0.86, 0.88), rough=0.25, coat=1.0)

    def set_paint(self, hexstr):
        b = self.paint.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (*srgb(hexstr), 1)


# ---------------------------------------------------------------- mesh helpers
def mesh_object(name, verts, faces, mat=None, smooth=True, auto=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.validate()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if mat:
        me.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if auto is not None:
        smooth_by_angle(o, auto)
    return o


def smooth_by_angle(o, degrees):
    with bpy.context.temp_override(selected_editable_objects=[o], active_object=o, object=o, selected_objects=[o]):
        try:
            bpy.ops.object.shade_auto_smooth(angle=math.radians(degrees))
        except Exception:
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(degrees))


def loft(name, rings, mat=None, cap_start=True, cap_end=True, smooth=True, auto=None):
    """Skin consecutive closed rings (lists of 3D points of equal length)."""
    m = len(rings[0])
    verts = [p for r in rings for p in r]
    faces = []
    for i in range(len(rings) - 1):
        a, b = i * m, (i + 1) * m
        for j in range(m):
            k = (j + 1) % m
            faces.append((a + j, a + k, b + k, b + j))
    if cap_start:
        c = sum((Vector(p) for p in rings[0]), Vector()) / m
        verts.append(tuple(c))
        ci = len(verts) - 1
        for j in range(m):
            faces.append((ci, (j + 1) % m, j))
    if cap_end:
        base = (len(rings) - 1) * m
        c = sum((Vector(p) for p in rings[-1]), Vector()) / m
        verts.append(tuple(c))
        ci = len(verts) - 1
        for j in range(m):
            faces.append((ci, base + j, base + (j + 1) % m))
    return mesh_object(name, verts, faces, mat, smooth, auto)


def catmull(pts, t):
    """Catmull-Rom through a list of (x, values...) control rows; t in [0, 1] over the row index."""
    n = len(pts) - 1
    f = t * n
    i = min(int(f), n - 1)
    u = f - i
    p0 = pts[max(i - 1, 0)]
    p1 = pts[i]
    p2 = pts[i + 1]
    p3 = pts[min(i + 2, n)]
    return [0.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u ** 3)
            for a, b, c, d in zip(p0, p1, p2, p3)]


def hermite_x(rows, x):
    """Monotone-in-x cubic Hermite through station rows (x, values...) sorted by descending x."""
    n = len(rows)
    xs = [r[0] for r in rows]
    if x >= xs[0]:
        return list(rows[0])
    if x <= xs[-1]:
        return list(rows[-1])
    i = 0
    while not (xs[i] >= x >= xs[i + 1]):
        i += 1

    def tangent(k, f):
        if k == 0 or k == n - 1:
            j0, j1 = max(k - 1, 0), min(k + 1, n - 1)
            return (rows[j1][f] - rows[j0][f]) / (xs[j1] - xs[j0])
        d0 = (rows[k][f] - rows[k - 1][f]) / (xs[k] - xs[k - 1])
        d1 = (rows[k + 1][f] - rows[k][f]) / (xs[k + 1] - xs[k])
        if d0 * d1 <= 0:
            return 0.0
        return 2 / (1 / d0 + 1 / d1)  # harmonic mean keeps it monotone (Fritsch-Carlson)

    h = xs[i + 1] - xs[i]
    t = (x - xs[i]) / h
    h00, h10, h01, h11 = 2 * t ** 3 - 3 * t ** 2 + 1, t ** 3 - 2 * t ** 2 + t, -2 * t ** 3 + 3 * t ** 2, t ** 3 - t ** 2
    out = [x]
    for f in range(1, len(rows[0])):
        out.append(h00 * rows[i][f] + h10 * h * tangent(i, f) + h01 * rows[i + 1][f] + h11 * h * tangent(i + 1, f))
    return out


def body_rings(stations, samples=160, seg=72, offset=0.0, power=2.3, flat_bottom=None):
    """stations: rows of (x, half_width, half_height_top, half_height_bottom, z_centre), nose first.

    Rings are sampled along x (dense at both ends) with a monotone cubic through the stations.
    """
    x0, x1 = stations[0][0], stations[-1][0]
    rings = []
    for s in range(samples + 1):
        t = 0.5 - 0.5 * math.cos(math.pi * s / samples)
        t = 0.5 * t + 0.5 * (s / samples)
        x, w, ht, hb, zc = hermite_x(stations, x0 + (x1 - x0) * t)
        w = max(w, 0.0) + offset
        ht = max(ht, 0.0) + offset
        hb = max(hb, 0.0) + offset
        ring = []
        for j in range(seg):
            a = TAU * j / seg
            ca, sa = math.cos(a), math.sin(a)
            e = 2 / power
            y = w * math.copysign(abs(ca) ** e, ca)
            z = (ht if sa > 0 else hb) * math.copysign(abs(sa) ** e, sa)
            ring.append((x, y, zc + z))
        rings.append(ring)
    return rings


def body(name, stations, mat, offset=0.0, samples=160, seg=72, power=2.3):
    return loft(name, body_rings(stations, samples, seg, offset, power), mat)


def prism_xz(name, poly, y0=-50, y1=50):
    """Extrude a side-view polygon (list of (x, z)) along Y into a closed prism."""
    n = len(poly)
    verts = [(x, y0, z) for x, z in poly] + [(x, y1, z) for x, z in poly]
    faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return mesh_object(name, verts, faces, None, smooth=False)


def prism_xy(name, poly, z0=-50, z1=50):
    n = len(poly)
    verts = [(x, y, z0) for x, y in poly] + [(x, y, z1) for x, y in poly]
    faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return mesh_object(name, verts, faces, None, smooth=False)


def ellipse_poly(cx, cz, rx, rz, n=40, power=2.0):
    e = 2 / power
    out = []
    for i in range(n):
        a = TAU * i / n
        ca, sa = math.cos(a), math.sin(a)
        out.append((cx + rx * math.copysign(abs(ca) ** e, ca), cz + rz * math.copysign(abs(sa) ** e, sa)))
    return out


def rounded_rect(cx, cz, w, h, r, n=8):
    pts = []
    for (qx, qz, a0) in ((cx + w / 2 - r, cz + h / 2 - r, 0), (cx - w / 2 + r, cz + h / 2 - r, 90),
                         (cx - w / 2 + r, cz - h / 2 + r, 180), (cx + w / 2 - r, cz - h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((qx + r * math.cos(a), qz + r * math.sin(a)))
    return pts


def join(objs, name=None):
    objs = [o for o in objs if o]
    if len(objs) == 1:
        if name:
            objs[0].name = name
        return objs[0]
    with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs):
        bpy.ops.object.join()
    if name:
        objs[0].name = name
    return objs[0]


def boolean(target, cutter, op='INTERSECT', apply=True):
    m = target.modifiers.new('bool', 'BOOLEAN')
    m.operation = op
    m.object = cutter
    m.solver = 'EXACT'
    if apply:
        with bpy.context.temp_override(object=target, active_object=target):
            bpy.ops.object.modifier_apply(modifier=m.name)
        bpy.data.objects.remove(cutter, do_unlink=True)
    return target


def decal(stations, polys_xz, mat, offset, name, y_side=None, power=2.3, seg=96, samples=200):
    """Shell of the body (offset outward) intersected with side-view polygons -> conforming panel."""
    shell = body(name, stations, mat, offset=0.0, samples=samples, seg=seg, power=power)
    me = shell.data
    centre = sum((v.co for v in me.vertices), Vector()) / len(me.vertices)
    flip = 1.0
    probe = max(me.vertices, key=lambda v: v.co.z)
    if probe.normal.z < 0:
        flip = -1.0
    for v in me.vertices:
        n = v.normal
        if not all(map(math.isfinite, n)) or n.length < 0.5:
            continue
        v.co += n * (offset * flip)
    cutters = []
    for i, poly in enumerate(polys_xz):
        if y_side == '+':
            c = prism_xz(f'{name}_c{i}', poly, 0.0, 50)
        elif y_side == '-':
            c = prism_xz(f'{name}_c{i}', poly, -50, 0.0)
        else:
            c = prism_xz(f'{name}_c{i}', poly)
        cutters.append(c)
    cut = join(cutters, name + '_cut')
    boolean(shell, cut, 'INTERSECT')
    return shell


def shell_cut(src_rings_fn, polys_xz, mat, name, y_range=(-50, 50)):
    shell = loft(name, src_rings_fn(), mat)
    cut = join([prism_xz(f'{name}_c{i}', p, *y_range) for i, p in enumerate(polys_xz)], name + '_cut')
    boolean(shell, cut, 'INTERSECT')
    return shell


# ---------------------------------------------------------------- airfoils / wings
def airfoil(n=28, thick=0.12, camber=0.02):
    """Closed airfoil outline as (u, v) with u in [0, 1] from LE, v normalised to chord."""
    pts = []
    for i in range(n):
        b = math.pi * i / (n - 1)
        u = 0.5 - 0.5 * math.cos(b)
        t = 5 * thick * (0.2969 * math.sqrt(u) - 0.126 * u - 0.3516 * u ** 2 + 0.2843 * u ** 3 - 0.1036 * u ** 4)
        c = camber * 4 * u * (1 - u)
        pts.append((u, c + t))
    lower = []
    for i in range(n - 2, 0, -1):
        b = math.pi * i / (n - 1)
        u = 0.5 - 0.5 * math.cos(b)
        t = 5 * thick * (0.2969 * math.sqrt(u) - 0.126 * u - 0.3516 * u ** 2 + 0.2843 * u ** 3 - 0.1036 * u ** 4)
        c = camber * 4 * u * (1 - u)
        lower.append((u, c - t))
    # upper goes LE->TE; return TE->LE upper then LE->TE lower for a closed loop
    return list(reversed(pts)) + list(reversed(lower))


def wing_rings(sections, n=28, thick=0.12, camber=0.02):
    """sections: (le_x, y, z, chord, thickness_scale, roll_deg) - wing lies along the Y axis.

    roll_deg rotates the profile about the X axis so a winglet can stand up (90 = vertical).
    """
    prof = airfoil(n, thick, camber)
    rings = []
    for le_x, y, z, chord, ts, roll in sections:
        r = math.radians(roll)
        ring = []
        for u, v in prof:
            px = le_x - u * chord
            vz = v * chord * ts
            # profile thickness direction is Z; rolled about X axis
            ring.append((px, y - vz * math.sin(r), z + vz * math.cos(r)))
        rings.append(ring)
    return rings


def wing(name, sections, mat, thick=0.12, camber=0.02, mirror=True, auto=35):
    objs = [loft(name, wing_rings(sections, thick=thick, camber=camber), mat, auto=auto)]
    if mirror:
        mir = [(lx, -y, z, c, ts, -roll) for lx, y, z, c, ts, roll in sections]
        r = wing_rings(mir, thick=thick, camber=camber)
        r = [list(reversed(x)) for x in r]
        objs.append(loft(name + 'R', r, mat, auto=auto))
    return join(objs, name)


def fin_rings(sections, n=28, thick=0.1):
    """Vertical surface: sections (le_x, z, y_centre, chord, thickness_scale)."""
    prof = airfoil(n, thick, 0.0)
    rings = []
    for le_x, z, yc, chord, ts in sections:
        rings.append([(le_x - u * chord, yc + v * chord * ts, z) for u, v in prof])
    return rings


def fin(name, sections, mat, thick=0.1, auto=35):
    return loft(name, fin_rings(sections, thick=thick), mat, auto=auto)


# ---------------------------------------------------------------- lathe parts
def lathe(name, profile, mat, axis='X', seg=48, origin=(0, 0, 0), cap_start=True, cap_end=True, auto=None,
          rot=None):
    """profile: list of (along, radius). Built along +X then rotated to the axis."""
    rings = []
    for a, r in profile:
        ring = []
        for j in range(seg):
            t = TAU * j / seg
            ring.append((a, r * math.cos(t), r * math.sin(t)))
        rings.append(ring)
    o = loft(name, rings, mat, cap_start, cap_end, auto=auto)
    if axis == 'Y':
        o.rotation_euler = (0, 0, math.pi / 2)
    elif axis == 'Z':
        o.rotation_euler = (0, -math.pi / 2, 0)
    elif axis == '-Y':
        o.rotation_euler = (0, 0, -math.pi / 2)
    if rot is not None:
        o.rotation_euler = rot
    o.location = origin
    return o


def box(name, center, size, mat, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    if mat:
        o.data.materials.append(mat)
    if bevel:
        m = o.modifiers.new('bev', 'BEVEL')
        m.width = bevel
        m.segments = 3
    return o


def cyl(name, center, radius, depth, mat, rot=(0, 0, 0), seg=40, smooth=True, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=radius, depth=depth, location=center, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if mat:
        o.data.materials.append(mat)
    if smooth:
        smooth_by_angle(o, 40)
    if bevel:
        m = o.modifiers.new('bev', 'BEVEL')
        m.width = bevel
        m.segments = 3
        m.limit_method = 'ANGLE'
    return o


def sphere(name, center, radius, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=radius, location=center)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    if mat:
        o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


def strut(name, p0, p1, radius, mat, seg=20):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    o = cyl(name, (p0 + p1) / 2, radius, d.length, mat, seg=seg)
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return o


def wheel(name, center, radius, width, M, axis='Y'):
    """Tyre + silver hub, axle along Y."""
    rot = (math.pi / 2, 0, 0)
    t = cyl(name + 'Tyre', center, radius, width, M.rubber, rot=rot, seg=48, bevel=width * 0.3)
    h = cyl(name + 'Hub', center, radius * 0.58, width * 1.04, M.silver, rot=rot, seg=32, bevel=width * 0.08)
    return [t, h]


def turbofan(name, front, length, radius, M, inlet_paint=True):
    """Pod nacelle along X with silver inlet lip, dark fan face with blades and an exhaust cone."""
    fx, fy, fz = front
    prof = [(0, radius * 0.93), (-0.03 * length, radius * 1.0), (-0.25 * length, radius * 1.04),
            (-0.6 * length, radius * 1.0), (-0.92 * length, radius * 0.82), (-length, radius * 0.72)]
    pod = lathe(name, [(a, r) for a, r in prof], M.paint, cap_start=False, cap_end=False, seg=56)
    pod.location = front
    lip = bpy.ops.mesh.primitive_torus_add(major_radius=radius * 0.93, minor_radius=radius * 0.075,
                                           major_segments=56, minor_segments=16, location=(fx + 0.005, fy, fz),
                                           rotation=(0, math.pi / 2, 0))
    lip = bpy.context.active_object
    lip.name = name + 'Lip'
    lip.data.materials.append(M.chrome)
    bpy.ops.object.shade_smooth()
    # inner duct (dark) so we never see through
    duct = lathe(name + 'Duct', [(0.0, radius * 0.92), (-0.12 * length, radius * 0.86), (-0.9 * length, radius * 0.7)],
                 M.dark, cap_start=False, cap_end=True, seg=48)
    duct.location = front
    # fan blades + spinner
    parts = [pod, lip, duct]
    hub = lathe(name + 'Spinner', [(0.0, 0.0), (-0.02, radius * 0.12), (-0.07, radius * 0.24), (-0.16, radius * 0.3)],
                M.silver, cap_start=False, seg=32)
    hub.location = (fx - 0.1 * length, fy, fz)
    parts.append(hub)
    nb = 18
    for i in range(nb):
        a = TAU * i / nb
        b = box(name + f'Blade{i}', (fx - 0.15 * length, fy + math.cos(a) * radius * 0.55, fz + math.sin(a) * radius * 0.55),
                (0.035, radius * 0.6, radius * 0.16), M.grey, rot=(a + math.pi / 2, 0.5, 0))
        b.rotation_euler = (a - math.pi / 2, 0, 0)
        b.rotation_mode = 'XYZ'
        b.rotation_euler.rotate_axis('Y', 0.6)
        parts.append(b)
    # exhaust cone
    cone = lathe(name + 'Cone', [(0, radius * 0.5), (-0.12 * length, radius * 0.3), (-0.2 * length, 0.0)], M.silver,
                 cap_start=True, cap_end=False, seg=32)
    cone.location = (fx - length + 0.02, fy, fz)
    parts.append(cone)
    return parts


def propeller(name, center, radius, blades, M, axis='X', spinner_len=0.5, blade_mat=None, phase=0.2):
    """Spinner + blades in the YZ plane facing +X."""
    cx, cy, cz = center
    parts = []
    sp = lathe(name + 'Spinner', [(spinner_len, 0.0), (spinner_len * 0.8, radius * 0.09), (spinner_len * 0.4, radius * 0.16),
                                  (0.0, radius * 0.18)], M.silver, cap_start=False, seg=40)
    sp.location = center
    parts.append(sp)
    for i in range(blades):
        a = TAU * i / blades + phase
        sec = []
        n = 8
        for k in range(n + 1):
            r = radius * (0.15 + 0.85 * k / n)
            ch = radius * (0.11 - 0.06 * (k / n) ** 1.5) * (1 if k < n else 0.6)
            twist = math.radians(55 - 40 * k / n)
            sec.append((r, ch, twist))
        rings = []
        for r, ch, tw in sec:
            ring = []
            for u, v in airfoil(14, 0.12, 0.03):
                lx = (0.5 - u) * ch
                lz = v * ch
                # blade local: span along +Y(radial), chord in plane rotated by twist
                x = lx * math.sin(tw) + lz * math.cos(tw)
                t = lx * math.cos(tw) - lz * math.sin(tw)
                ring.append((x, r, t))
            rings.append(ring)
        o = loft(name + f'Blade{i}', rings, blade_mat or M.dark)
        o.location = (cx + spinner_len * 0.3, cy, cz)
        o.rotation_euler = (a, 0, 0)
        parts.append(o)
    return parts


def rotor(name, center, radius, blades, M, chord=0.32, phase=0.3, droop=0.02, hub_mat=None):
    cx, cy, cz = center
    parts = []
    hub = cyl(name + 'Hub', (cx, cy, cz), radius * 0.06, 0.18, hub_mat or M.dark, seg=32, bevel=0.02)
    parts.append(hub)
    for i in range(blades):
        a = TAU * i / blades + phase
        n = 10
        rings = []
        for k in range(n + 1):
            r = radius * (0.06 + 0.94 * k / n)
            ch = chord * (1.0 if k < n else 0.85)
            dz = -droop * (k / n) ** 2 * radius
            ring = []
            for u, v in airfoil(14, 0.1, 0.02):
                ring.append(((0.4 - u) * ch, r, dz + v * ch))
            rings.append(ring)
        # swept tip
        o = loft(name + f'Blade{i}', rings, M.grey)
        o.location = center
        o.rotation_euler = (0, 0, a)
        parts.append(o)
        g = box(name + f'Grip{i}', (cx - math.sin(a) * radius * 0.1, cy + math.cos(a) * radius * 0.1, cz),
                (0.12, radius * 0.1, 0.08), M.silver)
        g.rotation_euler = (0, 0, a)
        parts.append(g)
    return parts
