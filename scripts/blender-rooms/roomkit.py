"""Shared toolkit for the Blender-built Classic rooms.

Every room is a flat, side-on 1920x1080 scene in the painted rooms' format:
a "Wall" layer (top of the frame), a "Floor" layer (bottom of the frame) and
separate transparent furniture layers that the characters stand in front of.

The camera looks straight down +Y from x=0. Distances are in metres. Run a room
with:  python scripts/blender-rooms/<room>.py  (needs the `bpy` wheel, Blender 5.x)
"""
import json, math, os, sys
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
W, H = 1920, 1080
FONTS = {
    'serif': '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf',
    'serif-regular': '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf',
    'sans': '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
    'sans-regular': '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
}
QUICK = '--quick' in sys.argv


# ---------------------------------------------------------------- scene setup
def reset(samples=96, exposure=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 16 if QUICK else samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception:
        pass
    sc.cycles.max_bounces = 8
    sc.cycles.glossy_bounces = 4
    sc.cycles.transmission_bounces = 8
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.blur_glossy = 1.0
    sc.cycles.sample_clamp_indirect = 8.0
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.resolution_percentage = 50 if QUICK else 100
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.threads_mode = 'AUTO'
    vs = sc.view_settings
    vs.view_transform = 'AgX'
    vs.exposure = exposure
    for look in ('AgX - Medium High Contrast', 'AgX - Punchy', 'Medium High Contrast'):
        try:
            vs.look = look
            break
        except Exception:
            continue
    world = bpy.data.worlds.new('World')
    sc.world = world
    world.use_nodes = True
    return sc


def world_color(rgb, strength=1.0):
    nt = bpy.context.scene.world.node_tree
    bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
    out = nt.nodes.get('World Output') or nt.nodes.new('ShaderNodeOutputWorld')
    bg.inputs['Color'].default_value = (*rgb, 1)
    bg.inputs['Strength'].default_value = strength
    nt.links.new(bg.outputs[0], out.inputs[0])


def world_sky(sun_elevation=8, sun_rotation=200, strength=1.0, air=1.0, dust=1.0):
    nt = bpy.context.scene.world.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    sky = nt.nodes.new('ShaderNodeTexSky')
    for t in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING'):
        try:
            sky.sky_type = t
            break
        except Exception:
            continue
    sky.sun_elevation = math.radians(sun_elevation)
    sky.sun_rotation = math.radians(sun_rotation)
    for attr, v in (('air_density', air), ('dust_density', dust)):
        if hasattr(sky, attr):
            setattr(sky, attr, v)
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = strength
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(sky.outputs[0], bg.inputs[0])
    nt.links.new(bg.outputs[0], out.inputs[0])


def camera(height=1.3, horizon_y=409, lens=30, x=0.0, y=0.0):
    """Level camera at (x, y, height) looking +Y; horizon_y = eye-level pixel row."""
    cam_data = bpy.data.cameras.new('Camera')
    cam_data.lens = lens
    cam_data.sensor_fit = 'HORIZONTAL'
    cam_data.sensor_width = 36
    cam_data.clip_end = 2000
    cam_data.shift_y = (horizon_y - H / 2) / W
    cam = bpy.data.objects.new('Camera', cam_data)
    cam.location = (x, y, height)
    cam.rotation_euler = (math.radians(90), 0, 0)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    return cam


def px(point):
    """World point -> (x, y) pixel in the 1920x1080 frame."""
    sc = bpy.context.scene
    co = world_to_camera_view(sc, sc.camera, Vector(point))
    return co.x * W, (1 - co.y) * H


def depth_for_floor_row(row):
    """Distance from the camera at which the floor shows at pixel `row`."""
    cam = bpy.context.scene.camera
    lo, hi = 0.3, 500.0
    for _ in range(60):
        mid = (lo + hi) / 2
        if px((0, cam.location.y + mid, 0))[1] > row:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


# ---------------------------------------------------------------- materials
def _mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    return m, nt, bsdf


def _set(bsdf, key, value):
    for k in (key, key.replace(' ', '')):
        if k in bsdf.inputs:
            bsdf.inputs[k].default_value = value
            return


def col(rgb):
    return (*rgb, 1) if len(rgb) == 3 else rgb


def hexrgb(h):
    h = h.lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


def mat_plain(name, color, rough=0.5, metal=0.0, coat=0.0, sheen=0.0, spec=0.5, alpha=1.0):
    m, nt, b = _mat(name)
    b.inputs['Base Color'].default_value = col(hexrgb(color) if isinstance(color, str) else color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    _set(b, 'Coat Weight', coat)
    _set(b, 'Sheen Weight', sheen)
    _set(b, 'Specular IOR Level', spec)
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
    return m


def _grunge(nt, scale=6.0, detail=8.0):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    return tc, n


def _ramp(nt, src, a, b, pos=(0.35, 0.75)):
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position = pos[0]
    r.color_ramp.elements[1].position = pos[1]
    r.color_ramp.elements[0].color = col(a)
    r.color_ramp.elements[1].color = col(b)
    nt.links.new(src, r.inputs[0])
    return r


def _bump(nt, b, height_out, strength=0.15, distance=0.02):
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    if 'Distance' in bump.inputs:
        bump.inputs['Distance'].default_value = distance
    nt.links.new(height_out, bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return bump


def mat_textured(name, c1, c2, scale=6, rough=0.55, metal=0.0, bump=0.08, coat=0.0, sheen=0.0, contrast=(0.3, 0.7)):
    """Base colour mottled between c1 and c2 with matching bump (plaster, fabric, leather, stone)."""
    m, nt, b = _mat(name)
    c1 = hexrgb(c1) if isinstance(c1, str) else c1
    c2 = hexrgb(c2) if isinstance(c2, str) else c2
    tc, n = _grunge(nt, scale)
    r = _ramp(nt, n.outputs['Fac'], c1, c2, contrast)
    nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    _set(b, 'Coat Weight', coat)
    _set(b, 'Sheen Weight', sheen)
    if bump:
        n2 = nt.nodes.new('ShaderNodeTexNoise')
        n2.inputs['Scale'].default_value = scale * 12
        n2.inputs['Detail'].default_value = 6
        nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
        _bump(nt, b, n2.outputs['Fac'], bump)
    return m


def mat_wood(name, light='#9a5a2e', dark='#4a230f', scale=3.0, rough=0.35, coat=0.6, axis='X', distortion=6.0):
    m, nt, b = _mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    # stretch the grain along the chosen axis
    mp.inputs['Scale'].default_value = {'X': (0.15, 1, 1), 'Y': (1, 0.15, 1), 'Z': (1, 1, 0.15)}[axis]
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = {'X': 'Z', 'Y': 'X', 'Z': 'X'}[axis]
    wave.inputs['Scale'].default_value = scale
    wave.inputs['Distortion'].default_value = distortion
    wave.inputs['Detail'].default_value = 4
    wave.inputs['Detail Scale'].default_value = 1.5
    nt.links.new(mp.outputs['Vector'], wave.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 40
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    mix = nt.nodes.new('ShaderNodeMath')
    mix.operation = 'MULTIPLY_ADD'
    mix.inputs[1].default_value = 0.8
    nt.links.new(wave.outputs['Fac'], mix.inputs[0])
    nt.links.new(n.outputs['Fac'], mix.inputs[2])
    r = _ramp(nt, mix.outputs[0], hexrgb(dark), hexrgb(light), (0.25, 0.95))
    nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    _set(b, 'Coat Weight', coat)
    _set(b, 'Coat Roughness', 0.08)
    _bump(nt, b, wave.outputs['Fac'], 0.04)
    return m


def mat_planks(name, light='#b07a45', dark='#6b4220', gap='#2a1a10', plank=(1.6, 0.16), rough=0.35, coat=0.4, offset=0.5):
    """Plank floor/deck: brick texture gives the seams, wood rings inside each board."""
    m, nt, b = _mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.offset = offset
    br.offset_frequency = 1
    br.inputs['Scale'].default_value = 1.0
    br.inputs['Brick Width'].default_value = plank[0]
    br.inputs['Row Height'].default_value = plank[1]
    br.inputs['Mortar Size'].default_value = 0.006
    br.inputs['Mortar Smooth'].default_value = 0.2
    br.inputs['Color1'].default_value = col(hexrgb(light))
    br.inputs['Color2'].default_value = col(hexrgb(dark))
    br.inputs['Mortar'].default_value = col(hexrgb(gap))
    nt.links.new(tc.outputs['Object'], br.inputs['Vector'])
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.08, 1.0, 1.0)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.inputs['Scale'].default_value = 6
    wave.inputs['Distortion'].default_value = 8
    wave.inputs['Detail'].default_value = 3
    nt.links.new(mp.outputs['Vector'], wave.inputs['Vector'])
    grain = nt.nodes.new('ShaderNodeMix')
    grain.data_type = 'RGBA'
    grain.blend_type = 'MULTIPLY'
    grain.inputs['Factor'].default_value = 0.35
    nt.links.new(br.outputs['Color'], grain.inputs['A'])
    nt.links.new(wave.outputs['Color'], grain.inputs['B'])
    nt.links.new(grain.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    _set(b, 'Coat Weight', coat)
    _set(b, 'Coat Roughness', 0.1)
    inv = nt.nodes.new('ShaderNodeMath')
    inv.operation = 'SUBTRACT'
    inv.inputs[0].default_value = 1
    nt.links.new(br.outputs['Fac'], inv.inputs[1])
    _bump(nt, b, inv.outputs[0], 0.25)
    return m


def mat_tiles(name, c1, c2, grout, size=0.6, rough=0.25, coat=0.3, row=None, offset=0.0, bump=0.15, mottle=None, vertical=False, mortar=0.004):
    m, nt, b = _mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vec = tc.outputs['Object']
    if vertical:
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Rotation'].default_value = (math.radians(-90), 0, 0)
        nt.links.new(vec, mp.inputs['Vector'])
        vec = mp.outputs['Vector']
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.offset = offset
    br.inputs['Scale'].default_value = 1.0
    br.inputs['Brick Width'].default_value = size
    br.inputs['Row Height'].default_value = row or size
    br.inputs['Mortar Size'].default_value = mortar
    br.inputs['Color1'].default_value = col(hexrgb(c1))
    br.inputs['Color2'].default_value = col(hexrgb(c2))
    br.inputs['Mortar'].default_value = col(hexrgb(grout))
    br.inputs['Bias'].default_value = 0
    nt.links.new(vec, br.inputs['Vector'])
    out = br.outputs['Color']
    if mottle:
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = mottle
        n.inputs['Detail'].default_value = 8
        nt.links.new(vec, n.inputs['Vector'])
        mx = nt.nodes.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        mx.blend_type = 'OVERLAY'
        mx.inputs['Factor'].default_value = 0.35
        nt.links.new(out, mx.inputs['A'])
        nt.links.new(n.outputs['Color'], mx.inputs['B'])
        out = mx.outputs['Result']
    nt.links.new(out, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    _set(b, 'Coat Weight', coat)
    if bump:
        inv = nt.nodes.new('ShaderNodeMath')
        inv.operation = 'SUBTRACT'
        inv.inputs[0].default_value = 1
        nt.links.new(br.outputs['Fac'], inv.inputs[1])
        _bump(nt, b, inv.outputs[0], bump)
    return m


def mat_marble(name, base='#ece6dc', vein='#8f8677', scale=2.5, rough=0.12):
    m, nt, b = _mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = 12
    n.inputs['Distortion'].default_value = 3.0 if 'Distortion' in n.inputs else 0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.inputs['Scale'].default_value = scale * 0.6
    wave.inputs['Distortion'].default_value = 6
    wave.inputs['Detail'].default_value = 8
    nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position = 0.0
    r.color_ramp.elements[0].color = col(hexrgb(vein))
    r.color_ramp.elements[1].position = 0.035
    r.color_ramp.elements[1].color = col(hexrgb(base))
    nt.links.new(wave.outputs['Fac'], r.inputs[0])
    nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    _set(b, 'Coat Weight', 0.3)
    return m


def mat_emit(name, color, strength=5.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = col(hexrgb(color) if isinstance(color, str) else color)
    e.inputs['Strength'].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs[0])
    return m


def mat_glass(name, tint='#dfeef2', rough=0.02, ior=1.45):
    m, nt, b = _mat(name)
    b.inputs['Base Color'].default_value = col(hexrgb(tint))
    b.inputs['Roughness'].default_value = rough
    _set(b, 'Transmission Weight', 1.0)
    b.inputs['IOR'].default_value = ior
    return m


def mat_image(name, path, emission=0.0, rough=0.5):
    m, nt, b = _mat(name)
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(path)
    tex.extension = 'CLIP'
    nt.links.new(tex.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    if emission:
        nt.links.new(tex.outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = emission
    return m


def mat_water(name, deep='#0b4f6c', rough=0.03, wave_scale=4.0, bump=0.3):
    m, nt, b = _mat(name)
    b.inputs['Base Color'].default_value = col(hexrgb(deep))
    b.inputs['Roughness'].default_value = rough
    b.inputs['IOR'].default_value = 1.33
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1, 3, 1)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = wave_scale
    n.inputs['Detail'].default_value = 6
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    _bump(nt, b, n.outputs['Fac'], bump)
    return m


# ---------------------------------------------------------------- geometry
def _link(obj, coll=None):
    (coll or bpy.context.collection).objects.link(obj)
    return obj


def _assign(obj, mat):
    if mat is not None:
        obj.data.materials.append(mat)


def bevel(obj, width=0.01, segments=3):
    md = obj.modifiers.new('Bevel', 'BEVEL')
    md.width = width
    md.segments = segments
    md.limit_method = 'ANGLE'
    md.harden_normals = False
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def box(name, size, loc, mat=None, bev=0.0, rot=(0, 0, 0), segments=3):
    """Axis-aligned box: size=(sx, sy, sz), loc = centre of the bottom face."""
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z = v.co.z * size[2] + size[2] / 2
    bm.to_mesh(me)
    bm.free()
    obj = _link(bpy.data.objects.new(name, me))
    obj.location = loc
    obj.rotation_euler = [math.radians(a) for a in rot]
    _assign(obj, mat)
    if bev:
        bevel(obj, bev, segments)
    return obj


def cyl(name, r, h, loc, mat=None, verts=48, rot=(0, 0, 0), r2=None, bev=0.0, smooth=True):
    """Cylinder/cone standing on loc (bottom centre)."""
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=h)
    for v in bm.verts:
        v.co.z += h / 2
    bm.to_mesh(me)
    bm.free()
    obj = _link(bpy.data.objects.new(name, me))
    obj.location = loc
    obj.rotation_euler = [math.radians(a) for a in rot]
    _assign(obj, mat)
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = len(p.vertices) == 4
    if bev:
        bevel(obj, bev)
    return obj


def sphere(name, r, loc, mat=None, scale=(1, 1, 1), segs=48):
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=segs // 2, radius=r)
    bm.to_mesh(me)
    bm.free()
    obj = _link(bpy.data.objects.new(name, me))
    obj.location = loc
    obj.scale = scale
    for p in obj.data.polygons:
        p.use_smooth = True
    _assign(obj, mat)
    return obj


def plane(name, size, loc, mat=None, rot=(0, 0, 0)):
    """Plane of size (sx, sy) centred at loc; rot in degrees."""
    me = bpy.data.meshes.new(name)
    sx, sy = size[0] / 2, size[1] / 2
    me.from_pydata([(-sx, -sy, 0), (sx, -sy, 0), (sx, sy, 0), (-sx, sy, 0)], [], [(0, 1, 2, 3)])
    obj = _link(bpy.data.objects.new(name, me))
    obj.location = loc
    obj.rotation_euler = [math.radians(a) for a in rot]
    _assign(obj, mat)
    return obj


def wall_plane(name, width, height, y, mat=None, x=0.0, z0=0.0):
    """Vertical plane facing the camera at depth y."""
    return plane(name, (width, height), (x, y, z0 + height / 2), mat, rot=(90, 0, 0))


def text(name, body, loc, size=0.3, mat=None, font='sans', extrude=0.01, align='CENTER', rot=(90, 0, 0), spacing=1.0, bev=0.0):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.size = size
    cu.extrude = extrude
    cu.bevel_depth = bev
    cu.align_x = align
    cu.align_y = 'CENTER'
    cu.space_character = spacing
    cu.font = bpy.data.fonts.load(FONTS[font], check_existing=True)
    obj = _link(bpy.data.objects.new(name, cu))
    obj.location = loc
    obj.rotation_euler = [math.radians(a) for a in rot]
    _assign(obj, mat)
    return obj


def mesh(name, verts, faces, mat=None, loc=(0, 0, 0), smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    obj = _link(bpy.data.objects.new(name, me))
    obj.location = loc
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    _assign(obj, mat)
    return obj


def profile_extrude(name, pts, depth, loc=(0, 0, 0), mat=None, axis='Y', bev=0.0):
    """Extrude a closed 2D outline. axis='Y': pts are (x, z), extruded along +Y by depth.
    axis='X': pts are (y, z), extruded along +X by depth."""
    n = len(pts)
    if axis == 'Y':
        verts = [(p[0], 0, p[1]) for p in pts] + [(p[0], depth, p[1]) for p in pts]
    else:
        verts = [(0, p[0], p[1]) for p in pts] + [(depth, p[0], p[1]) for p in pts]
    faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    obj = mesh(name, verts, faces, mat, loc)
    if axis == 'X':
        # keep normals outward for the X extrusion
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(obj.data)
        bm.free()
    else:
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(obj.data)
        bm.free()
    if bev:
        bevel(obj, bev)
    return obj


def boolean_cut(target, cutter, apply=False):
    md = target.modifiers.new('Cut', 'BOOLEAN')
    md.operation = 'DIFFERENCE'
    md.object = cutter
    md.solver = 'EXACT'
    cutter.hide_render = True
    cutter.hide_viewport = True
    return md


def parent_all(name, objs):
    empty = bpy.data.objects.new(name, None)
    _link(empty)
    for o in objs:
        o.parent = empty
    return empty


def area_light(name, loc, size=(1, 1), energy=200, color=(1, 1, 1), rot=(0, 0, 0), spread=180):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.shape = 'RECTANGLE'
    ld.size, ld.size_y = size
    ld.energy = energy
    ld.color = color if not isinstance(color, str) else hexrgb(color)
    if hasattr(ld, 'spread'):
        ld.spread = math.radians(spread)
    obj = _link(bpy.data.objects.new(name, ld))
    obj.location = loc
    obj.rotation_euler = [math.radians(a) for a in rot]
    obj.visible_camera = False
    obj.visible_glossy = False
    return obj


def point_light(name, loc, energy=50, color=(1, 0.85, 0.65), radius=0.1):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy = energy
    ld.color = color if not isinstance(color, str) else hexrgb(color)
    ld.shadow_soft_size = radius
    obj = _link(bpy.data.objects.new(name, ld))
    obj.location = loc
    obj.visible_camera = False
    obj.visible_glossy = False
    return obj


def spot_light(name, loc, energy=300, color=(1, 0.9, 0.75), size_deg=50, blend=0.6, rot=(0, 0, 0), radius=0.05):
    ld = bpy.data.lights.new(name, 'SPOT')
    ld.energy = energy
    ld.color = color if not isinstance(color, str) else hexrgb(color)
    ld.spot_size = math.radians(size_deg)
    ld.spot_blend = blend
    ld.shadow_soft_size = radius
    obj = _link(bpy.data.objects.new(name, ld))
    obj.location = loc
    obj.rotation_euler = [math.radians(a) for a in rot]
    obj.visible_camera = False
    obj.visible_glossy = False
    return obj


def sun_light(name, rot, energy=3.0, color=(1, 0.8, 0.6), angle=2.0):
    ld = bpy.data.lights.new(name, 'SUN')
    ld.energy = energy
    ld.color = color if not isinstance(color, str) else hexrgb(color)
    ld.angle = math.radians(angle)
    obj = _link(bpy.data.objects.new(name, ld))
    obj.rotation_euler = [math.radians(a) for a in rot]
    return obj


# ---------------------------------------------------------------- rendering
class Room:
    """Collects the room shell and named furniture groups, then renders the layers."""

    def __init__(self, location_id, seam_row):
        self.id = location_id
        self.seam = seam_row
        self.props = []          # [(name, [objects])] front to back
        self.out = os.path.join(ROOT, 'assets', 'scene', 'locations', location_id)
        self.preview = os.path.join(ROOT, 'outputs', 'blender-rooms')
        os.makedirs(self.out, exist_ok=True)
        os.makedirs(self.preview, exist_ok=True)
        self.shadow_catchers = []
        self.shadows = True
        self.no_catch = set()       # shell objects that must not appear in furniture layers
        self.keep_shadows = set()   # shell objects that still shade the furniture (e.g. a ceiling)

    def prop(self, name, objs):
        self.props.append((name, list(objs)))

    def floor_catcher(self, obj):
        self.shadow_catchers.append(obj)

    def _prop_objects(self):
        s = set()
        for _, objs in self.props:
            for o in objs:
                s.add(o)
                s.update(o.children_recursive)
        return s

    def _render(self, path):
        bpy.context.scene.render.filepath = path
        bpy.ops.render.render(write_still=True)

    def render(self, only=None, post=None):
        from PIL import Image
        sc = bpy.context.scene
        prop_objs = self._prop_objects()
        everything = [o for o in sc.objects if o.type in ('MESH', 'CURVE', 'FONT')]
        tmp = os.path.join(self.preview, self.id + '-tmp')
        os.makedirs(tmp, exist_ok=True)
        meta = []
        # 1. shell: everything except the furniture
        if only is None or 'shell' in only:
            for o in prop_objs:
                o.hide_render = True
            sc.render.film_transparent = False
            self._render(os.path.join(tmp, 'shell.png'))
            for o in prop_objs:
                o.hide_render = False
        # 2. each furniture group alone; the room still lights and reflects but is invisible
        for name, objs in self.props:
            if only is not None and name not in only:
                continue
            group = set(objs)
            for o in objs:
                group.update(o.children_recursive)
            others = prop_objs - group
            for o in others:
                o.hide_render = True
            shell = [o for o in everything if o not in prop_objs]
            sc.render.film_transparent = True
            # crop the render to the group's screen bounds for speed
            xs, ys = [], []
            for o in group:
                if o.type not in ('MESH', 'CURVE', 'FONT'):
                    continue
                for c in o.bound_box:
                    p = px(o.matrix_world @ Vector(c))
                    xs.append(p[0]); ys.append(p[1])
            pad = 80
            x0, x1 = max(0, min(xs) - pad), min(W, max(xs) + pad)
            y0, y1 = max(0, min(ys) - pad), min(H, max(ys) + pad * 1.5)
            sc.render.use_border = True
            sc.render.use_crop_to_border = False
            sc.render.border_min_x, sc.render.border_max_x = x0 / W, x1 / W
            sc.render.border_min_y, sc.render.border_max_y = 1 - y1 / H, 1 - y0 / H
            # a) the furniture itself, lit by the whole room, with the room held out
            for o in shell:
                o.is_holdout = True
            self._render(os.path.join(tmp, slug(name) + '.png'))
            for o in shell:
                o.is_holdout = False
            # b) the whole room with the furniture in it: its shadows come from comparing with the empty room
            sc.render.film_transparent = False
            self._render(os.path.join(tmp, slug(name) + '-shadow.png'))
            sc.render.use_border = False
            for o in others:
                o.hide_render = False
            sc.render.film_transparent = False
        return tmp

    def export(self, post=None, bloom=0.0):
        """Crop the renders into game layers + write layers.json (front to back, Floor, Wall)."""
        from PIL import Image, ImageFilter, ImageChops
        tmp = os.path.join(self.preview, self.id + '-tmp')
        scale = W / Image.open(os.path.join(tmp, 'shell.png')).width
        def load(p):
            im = Image.open(p).convert('RGBA')
            if im.width != W:
                im = im.resize((W, H), Image.LANCZOS)
            return im
        shell = load(os.path.join(tmp, 'shell.png'))
        if bloom:
            shell = add_bloom(shell, bloom)
        if post:
            shell = post(shell)
        entries = []
        idx = 0
        for name, _ in self.props:
            im = load(os.path.join(tmp, slug(name) + '.png'))
            if bloom:
                im = add_bloom(im, bloom * 0.6)
            sp = os.path.join(tmp, slug(name) + '-shadow.png')
            if os.path.exists(sp) and self.shadows:
                im = with_shadow(im, load(sp), load(os.path.join(tmp, 'shell.png')))
            a = im.getchannel('A').point(lambda v: 255 if v > 6 else 0)
            bb = a.getbbox()
            if not bb:
                continue
            x0, y0, x1, y1 = bb
            x0 -= x0 % 5; y0 -= y0 % 5
            x1 = min(W, x1 + (-x1) % 5); y1 = min(H, y1 + (-y1) % 5)
            crop = im.crop((x0, y0, x1, y1))
            f = f'layer-{idx}.png'
            crop.save(os.path.join(self.out, f), optimize=True)
            entries.append({'name': name, 'x': x0, 'y': y0, 'width': x1 - x0, 'height': y1 - y0, 'file': f})
            idx += 1
        s = self.seam
        floor = shell.crop((0, s, W, H)).convert('RGB')
        wall = shell.crop((0, 0, W, s)).convert('RGB')
        floor.save(os.path.join(self.out, f'layer-{idx}.png'), optimize=True)
        entries.append({'name': 'Floor', 'x': 0, 'y': s, 'width': W, 'height': H - s, 'file': f'layer-{idx}.png'})
        idx += 1
        wall.save(os.path.join(self.out, f'layer-{idx}.png'), optimize=True)
        entries.append({'name': 'Wall', 'x': 0, 'y': 0, 'width': W, 'height': s, 'file': f'layer-{idx}.png'})
        with open(os.path.join(self.preview, self.id + '.json'), 'w') as fh:
            json.dump(entries, fh, indent=1)
        # composite preview
        comp = shell.copy()
        for e in reversed(entries[:-2]):
            comp.alpha_composite(Image.open(os.path.join(self.out, e['file'])).convert('RGBA'), (e['x'], e['y']))
        comp.convert('RGB').save(os.path.join(self.preview, self.id + '.jpg'), quality=90)
        print('EXPORTED', self.id, json.dumps(entries))
        return entries


def slug(name):
    return ''.join(c if c.isalnum() else '-' for c in name.lower()).strip('-')


def add_bloom(im, amount=0.35, threshold=200, radius=18):
    from PIL import Image, ImageFilter, ImageChops
    rgb = im.convert('RGB')
    lum = rgb.convert('L').point(lambda v: 0 if v < threshold else int((v - threshold) * 255 / (255 - threshold)))
    hi = Image.composite(rgb, Image.new('RGB', rgb.size), lum)
    glow = hi.filter(ImageFilter.GaussianBlur(radius))
    glow2 = hi.filter(ImageFilter.GaussianBlur(radius * 3))
    glow = ImageChops.add(glow, glow2)
    glow = glow.point(lambda v: int(v * amount))
    out = ImageChops.screen(rgb, glow)
    if im.mode == 'RGBA':
        out = out.convert('RGBA')
        out.putalpha(im.getchannel('A'))
    return out


def rod(name, p0, p1, r, mat=None, verts=16, r2=None):
    """Cylinder from point p0 to point p1."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    o = cyl(name, r, d.length, p0, mat, verts=verts, r2=r2)
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return o


def with_shadow(prop, full, shell, threshold=0.035, strength=1.0):
    """Darkening the furniture casts on the room, as black with alpha, under the furniture itself."""
    import numpy as np
    from PIL import Image, ImageFilter
    P = np.asarray(prop).astype(np.float32) / 255
    A = np.asarray(full).astype(np.float32) / 255
    S = np.asarray(shell).astype(np.float32) / 255
    w = np.array([0.2126, 0.7152, 0.0722], np.float32)
    la, ls = (A[..., :3] @ w), (S[..., :3] @ w)
    dark = np.clip(1 - (la + 1e-3) / (ls + 1e-3), 0, 1)
    dark = np.where(dark > threshold, (dark - threshold) / (1 - threshold), 0) * strength
    dark *= (A[..., 3] > 0.5)
    sh = Image.fromarray((np.clip(dark, 0, 0.92) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))
    dark = np.asarray(sh).astype(np.float32) / 255
    a = P[..., 3]
    out_a = a + dark * (1 - a)
    rgb = np.where(out_a[..., None] > 0, P[..., :3] * a[..., None] / np.maximum(out_a[..., None], 1e-6), 0)
    out = np.dstack([rgb, out_a])
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8), 'RGBA')
