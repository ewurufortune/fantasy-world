"""Shared helpers for the Velour rooms built in Blender (scripts/blender/velour_rooms.py).

The painted rooms are flat 2D side-on scenes: a 1920 x 1080 frame split into a wall (top 648 px) and a floor
(bottom 432 px), plus furniture cut out as separate PNG layers the character can stand in front of. These helpers
build a 3D room in front of an eye-level camera, then render the background and every furniture layer on its own
so the scene system can stack them exactly like the painted rooms.
"""
import math
import os

import bpy
import numpy as np
from mathutils import Vector

W, H = 1920, 1080
WALL_H = 648
FONT = os.path.join(os.path.dirname(__file__), 'fonts', 'InterDisplay-Bold.otf')


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    s.cycles.volume_bounces = 1
    s.cycles.caustics_reflective = False
    s.cycles.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y = W, H
    s.render.resolution_percentage = int(os.environ.get('PCT', '100'))
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'
    try:
        s.view_settings.look = 'AgX - Punchy'
    except TypeError:
        pass
    world = bpy.data.worlds.new('World')
    s.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0
    return s


def camera(height=1.35, lens=35.0, horizon_px=500, x=0.0, size=(W, H)):
    """Eye-level camera at the origin looking down +Y, horizon at `horizon_px` from the top of the frame."""
    s = bpy.context.scene
    cam = bpy.data.cameras.new('Camera')
    cam.lens = lens
    cam.sensor_fit = 'HORIZONTAL'
    cam.sensor_width = 36
    cam.shift_y = -(size[1] / 2 - horizon_px) / size[0]
    cam.clip_end = 400
    ob = bpy.data.objects.new('Camera', cam)
    s.collection.objects.link(ob)
    ob.location = (x, 0, height)
    ob.rotation_euler = (math.radians(90), 0, 0)
    s.camera = ob
    return ob


def link(ob, coll=None):
    (coll or bpy.context.scene.collection).objects.link(ob)
    return ob


# ---------- materials ----------

def mat(name, color=(0.5, 0.5, 0.5), rough=0.5, metal=0.0, emit=None, strength=0.0, coat=0.0, sheen=0.0,
        alpha=1.0, transmission=0.0, ior=1.45, spec=0.5):
    m = bpy.data.materials.new(name)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Specular IOR Level'].default_value = spec
    p.inputs['IOR'].default_value = ior
    if coat:
        p.inputs['Coat Weight'].default_value = coat
        p.inputs['Coat Roughness'].default_value = 0.03
    if sheen:
        p.inputs['Sheen Weight'].default_value = sheen
        p.inputs['Sheen Roughness'].default_value = 0.35
    if emit:
        p.inputs['Emission Color'].default_value = (*emit, 1)
        p.inputs['Emission Strength'].default_value = strength
    if transmission:
        p.inputs['Transmission Weight'].default_value = transmission
    if alpha < 1:
        p.inputs['Alpha'].default_value = alpha
    return m


def emission(name, color, strength):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*color, 1)
    e.inputs[1].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs[0])
    return m


def nodes(m):
    return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']


def ramp(nt, stops):
    r = nt.nodes.new('ShaderNodeValToRGB')
    els = r.color_ramp.elements
    while len(els) > 2:
        els.remove(els[-1])
    for i, (pos, col) in enumerate(stops):
        e = els[i] if i < 2 else els.new(pos)
        e.position = pos
        e.color = (*col, 1) if len(col) == 3 else col
    return r


def tufted_velvet(name, color, scale=0.42, button=(0.6, 0.45, 0.2), seam=None, mortar=0.035):
    """Diamond-quilted velvet: seams from a brick texture turned 45 degrees, a button at every crossing."""
    m = mat(name, color, rough=0.75, sheen=1.0, spec=0.25)
    n, l, p = nodes(m)
    p.inputs['Sheen Tint'].default_value = (min(1, color[0] * 6 + .3), min(1, color[1] * 6 + .2), min(1, color[2] * 6 + .3), 1)
    tc = n.new('ShaderNodeTexCoord')
    mp = n.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (0, 0, math.radians(45))  # walls are planes: their own X and Y
    l.new(tc.outputs['Object'], mp.inputs['Vector'])
    br = n.new('ShaderNodeTexBrick')
    br.offset = 0.0
    br.inputs['Scale'].default_value = 1 / scale
    br.inputs['Mortar Size'].default_value = mortar
    br.inputs['Mortar Smooth'].default_value = 0.9
    br.inputs['Brick Width'].default_value = 1.0
    br.inputs['Row Height'].default_value = 1.0
    l.new(mp.outputs['Vector'], br.inputs['Vector'])
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.8
    bump.inputs['Distance'].default_value = 0.04
    inv = n.new('ShaderNodeMath')
    inv.operation = 'SUBTRACT'
    inv.inputs[0].default_value = 1.0
    l.new(br.outputs['Fac'], inv.inputs[1])
    l.new(inv.outputs[0], bump.inputs['Height'])
    l.new(bump.outputs['Normal'], p.inputs['Normal'])
    # Seams darker than the puffed cushions.
    mix = n.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = (*color, 1)
    mix.inputs['B'].default_value = (*(seam or (color[0] * .25, color[1] * .25, color[2] * .25)), 1)
    l.new(br.outputs['Fac'], mix.inputs['Factor'])
    l.new(mix.outputs['Result'], p.inputs['Base Color'])
    return m


def led_floor(name, cell=0.6, palette=None, strength=3.5, seed=3.0, center=(0, 12), falloff=9.0):
    """Glass LED tiles: every tile its own colour and brightness, a dark gap between them and a clear glossy top."""
    palette = palette or [(0.0, (0.02, 0.0, 0.03)), (0.3, (0.9, 0.03, 0.55)), (0.55, (0.42, 0.04, 1.0)),
                          (0.75, (0.02, 0.55, 1.0)), (0.9, (1.0, 0.25, 0.75)), (1.0, (1.0, 0.85, 0.95))]
    m = mat(name, (0.01, 0.01, 0.012), rough=0.22, coat=1.0, spec=0.5)
    n, l, p = nodes(m)
    p.inputs['Coat Roughness'].default_value = 0.12
    tc = n.new('ShaderNodeTexCoord')
    sc = n.new('ShaderNodeVectorMath')
    sc.operation = 'SCALE'
    sc.inputs['Scale'].default_value = 1 / cell
    l.new(tc.outputs['Object'], sc.inputs[0])
    fl = n.new('ShaderNodeVectorMath')
    fl.operation = 'FLOOR'
    l.new(sc.outputs[0], fl.inputs[0])
    fr = n.new('ShaderNodeVectorMath')
    fr.operation = 'FRACTION'
    l.new(sc.outputs[0], fr.inputs[0])
    wn = n.new('ShaderNodeTexWhiteNoise')
    wn.noise_dimensions = '4D'
    wn.inputs['W'].default_value = seed
    l.new(fl.outputs[0], wn.inputs['Vector'])
    cr = ramp(m.node_tree, palette)
    cr.color_ramp.interpolation = 'CONSTANT'
    l.new(wn.outputs['Value'], cr.inputs['Fac'])
    # A soft square inside each tile so the gaps read as grout.
    sep = n.new('ShaderNodeSeparateXYZ')
    l.new(fr.outputs[0], sep.inputs[0])
    def edge(sock):
        a = n.new('ShaderNodeMath'); a.operation = 'PINGPONG'; a.inputs[1].default_value = 0.5
        l.new(sock, a.inputs[0])
        b = n.new('ShaderNodeMapRange'); b.inputs['From Min'].default_value = 0.02; b.inputs['From Max'].default_value = 0.5; b.inputs['To Min'].default_value = 0.0; b.inputs['To Max'].default_value = 1.0
        b.interpolation_type = 'SMOOTHERSTEP'
        l.new(a.outputs[0], b.inputs['Value'])
        return b.outputs['Result']
    mn = n.new('ShaderNodeMath'); mn.operation = 'MINIMUM'
    l.new(edge(sep.outputs['X']), mn.inputs[0]); l.new(edge(sep.outputs['Y']), mn.inputs[1])
    # Glow dims away from the middle of the floor.
    dist = n.new('ShaderNodeVectorMath'); dist.operation = 'DISTANCE'
    dist.inputs[1].default_value = (center[0], center[1], 0)
    l.new(tc.outputs['Object'], dist.inputs[0])
    fall = n.new('ShaderNodeMapRange'); fall.inputs['From Min'].default_value = 0; fall.inputs['From Max'].default_value = falloff
    fall.inputs['To Min'].default_value = 1.0; fall.inputs['To Max'].default_value = 0.25
    l.new(dist.outputs['Value'], fall.inputs['Value'])
    s1 = n.new('ShaderNodeMath'); s1.operation = 'MULTIPLY'
    l.new(mn.outputs[0], s1.inputs[0]); l.new(fall.outputs['Result'], s1.inputs[1])
    s2 = n.new('ShaderNodeMath'); s2.operation = 'MULTIPLY'; s2.inputs[1].default_value = strength
    l.new(s1.outputs[0], s2.inputs[0])
    l.new(cr.outputs['Color'], p.inputs['Emission Color'])
    l.new(s2.outputs[0], p.inputs['Emission Strength'])
    return m


def image_mat(name, path, emit_strength=0.0, tint=(1, 1, 1), shadow=True, rough=0.8):
    """An alpha-cut card: a silhouette or a printed sign."""
    m = bpy.data.materials.new(name)
    n, l, p = nodes(m)
    img = bpy.data.images.load(path, check_existing=True)
    t = n.new('ShaderNodeTexImage'); t.image = img; t.interpolation = 'Cubic'
    mul = n.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1
    l.new(t.outputs['Color'], mul.inputs['A']); mul.inputs['B'].default_value = (*tint, 1)
    l.new(mul.outputs['Result'], p.inputs['Base Color'])
    l.new(t.outputs['Alpha'], p.inputs['Alpha'])
    p.inputs['Roughness'].default_value = rough
    p.inputs['Specular IOR Level'].default_value = 0.0
    if emit_strength:
        l.new(mul.outputs['Result'], p.inputs['Emission Color'])
        p.inputs['Emission Strength'].default_value = emit_strength
    return m


# ---------- geometry ----------

def box(name, loc, size, material=None, bevel=0.0, coll=None, segments=3):
    me = bpy.data.meshes.new(name)
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]; v.co.y *= size[1]; v.co.z *= size[2]
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    link(ob, coll)
    if material:
        me.materials.append(material)
    if bevel:
        mod = ob.modifiers.new('bevel', 'BEVEL'); mod.width = bevel; mod.segments = segments; mod.limit_method = 'ANGLE'
        mod.harden_normals = False
        for poly in me.polygons:
            poly.use_smooth = True
    return ob


def plane(name, loc, size, material=None, rot=(0, 0, 0), coll=None):
    """A plane `size` = (x, y) in its local XY, rotated by `rot` (radians)."""
    me = bpy.data.meshes.new(name)
    x, y = size[0] / 2, size[1] / 2
    me.from_pydata([(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0)], [], [(0, 1, 2, 3)])
    me.uv_layers.new()
    uv = me.uv_layers[0].data
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv[i].uv = c
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    link(ob, coll)
    if material:
        me.materials.append(material)
    return ob


def wall(name, loc, size, material, coll=None):
    """A vertical plane facing the camera (-Y), `size` = (width, height), `loc` its centre."""
    return plane(name, loc, size, material, rot=(math.radians(90), 0, 0), coll=coll)


def cylinder(name, loc, radius, depth, material=None, verts=48, rot=(0, 0, 0), coll=None, smooth=True):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    if coll:
        for c in ob.users_collection:
            c.objects.unlink(ob)
        coll.objects.link(ob)
    if material:
        ob.data.materials.append(material)
    if smooth:
        for poly in ob.data.polygons:
            poly.use_smooth = len(poly.vertices) == 4
    return ob


def sphere(name, loc, radius, material=None, coll=None, ico=False, subdiv=3):
    if ico:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=radius, location=loc)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=radius, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    if coll:
        for c in ob.users_collection:
            c.objects.unlink(ob)
        coll.objects.link(ob)
    if material:
        ob.data.materials.append(material)
    if not ico:
        for poly in ob.data.polygons:
            poly.use_smooth = True
    return ob


def text(name, body, loc, size, material, extrude=0.02, bevel=0.0, spacing=1.0, rot=(math.radians(90), 0, 0), coll=None, align='CENTER'):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.font = bpy.data.fonts.load(FONT, check_existing=True)
    cu.size = size
    cu.extrude = extrude
    cu.bevel_depth = bevel
    cu.space_character = spacing
    cu.align_x = align
    cu.align_y = 'CENTER'
    ob = bpy.data.objects.new(name, cu)
    ob.location = loc
    ob.rotation_euler = rot
    link(ob, coll)
    cu.materials.append(material)
    return ob


def neon_text(name, body, loc, size, color, strength=18, spacing=1.15, tube=0.012, coll=None):
    """Bent-glass neon: the letters' outlines as glowing tubes, with a dim backing plate of the letter shapes."""
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.font = bpy.data.fonts.load(FONT, check_existing=True)
    cu.size = size
    cu.space_character = spacing
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.fill_mode = 'NONE'
    cu.bevel_depth = tube
    cu.bevel_resolution = 4
    ob = bpy.data.objects.new(name, cu)
    ob.location = loc
    ob.rotation_euler = (math.radians(90), 0, 0)
    link(ob, coll)
    cu.materials.append(emission(name + ' glow', color, strength))
    back = text(name + ' backing', body, (loc[0], loc[1] + 0.03, loc[2]), size, mat(name + ' acrylic', (color[0] * .15, color[1] * .15, color[2] * .15), rough=0.3, emit=color, strength=0.6), extrude=0.005, spacing=spacing, coll=coll)
    return ob, back


def spot(name, loc, target, color, power, size_deg=8, blend=0.4, radius=0.05, coll=None, volume=True):
    li = bpy.data.lights.new(name, 'SPOT')
    li.color = color
    li.energy = power
    li.spot_size = math.radians(size_deg)
    li.spot_blend = blend
    li.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, li)
    ob.location = loc
    link(ob, coll)
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    if not volume:
        ob.visible_volume_scatter = False
    return ob


def point(name, loc, color, power, radius=0.1, coll=None):
    li = bpy.data.lights.new(name, 'POINT')
    li.color = color; li.energy = power; li.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, li); ob.location = loc; link(ob, coll)
    ob.visible_glossy = False
    return ob


def area(name, loc, target, color, power, size=(1, 1), coll=None):
    li = bpy.data.lights.new(name, 'AREA')
    li.color = color; li.energy = power; li.shape = 'RECTANGLE'; li.size = size[0]; li.size_y = size[1]
    ob = bpy.data.objects.new(name, li); ob.location = loc; link(ob, coll)
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    ob.visible_volume_scatter = False
    ob.visible_glossy = False
    ob.visible_camera = False
    return ob


def haze(bounds_min, bounds_max, density=0.012, anisotropy=0.55, color=(1, 1, 1), coll=None, noise=0.0):
    c = [(a + b) / 2 for a, b in zip(bounds_min, bounds_max)]
    s = [b - a for a, b in zip(bounds_min, bounds_max)]
    m = bpy.data.materials.new('Haze')
    nt = m.node_tree
    nt.nodes.clear()
    v = nt.nodes.new('ShaderNodeVolumePrincipled')
    v.inputs['Density'].default_value = density
    v.inputs['Anisotropy'].default_value = anisotropy
    v.inputs['Color'].default_value = (*color, 1)
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(v.outputs[0], o.inputs['Volume'])
    if noise:
        tx = nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = 0.35; tx.inputs['Detail'].default_value = 3
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.3; mr.inputs['From Max'].default_value = 0.75
        mr.inputs['To Min'].default_value = density * (1 - noise); mr.inputs['To Max'].default_value = density * (1 + noise)
        nt.links.new(tx.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], v.inputs['Density'])
    ob = box('Haze', c, s, m, coll=coll)
    ob.visible_shadow = False
    return ob


# ---------- rendering ----------

def collection(name):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c


def set_visible(coll, on):
    coll.hide_render = not on


def bloom(img, threshold=0.72, radius=18, strength=0.55):
    """A soft glow round the brightest pixels (neon, LEDs) on top of an RGBA float image (0-1)."""
    from PIL import Image, ImageFilter
    rgb = img[..., :3]
    lum = rgb.max(axis=2)
    mask = np.clip((lum - threshold) / (1 - threshold), 0, 1)[..., None]
    bright = (rgb * mask * 255).astype(np.uint8)
    glow = np.zeros_like(rgb)
    for r, w in ((radius * .35, .5), (radius, .35), (radius * 2.6, .25)):
        g = Image.fromarray(bright).filter(ImageFilter.GaussianBlur(r))
        glow += np.asarray(g).astype(np.float32) / 255 * w
    out = img.copy()
    out[..., :3] = 1 - (1 - rgb) * (1 - np.clip(glow * strength, 0, 1))
    return out


def render(path):
    s = bpy.context.scene
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    from PIL import Image
    return np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255


def save(arr, path):
    from PIL import Image
    Image.fromarray((np.clip(arr, 0, 1) * 255 + .5).astype(np.uint8)).save(path, optimize=True)


def crop_layer(arr, pad=6, full=(W, H)):
    """Trim a transparent full-frame render to what is drawn; returns the cut and its place in 1920 x 1080 units."""
    a = arr[..., 3]
    ys, xs = np.where(a > 0.04)
    sx = full[0] / arr.shape[1]
    y0, y1 = max(0, ys.min() - pad), min(arr.shape[0], ys.max() + pad + 1)
    x0, x1 = max(0, xs.min() - pad), min(arr.shape[1], xs.max() + pad + 1)
    # Round the box to multiples of 5 like the painted layers' coordinates.
    X0, Y0 = int(x0 * sx) // 5 * 5, int(y0 * sx) // 5 * 5
    X1, Y1 = min(full[0], -(-int(x1 * sx) // 5) * 5), min(full[1], -(-int(y1 * sx) // 5) * 5)
    cut = arr[int(Y0 / sx):int(Y1 / sx), int(X0 / sx):int(X1 / sx)]
    return cut, {'x': X0, 'y': Y0, 'width': X1 - X0, 'height': Y1 - Y0}


def channel_velvet(name, color, width=0.16, axis='X'):
    """Channel-tufted velvet: soft vertical rolls, the way banquettes are upholstered."""
    m = mat(name, color, rough=0.7, sheen=1.0, spec=0.3)
    n, l, p = nodes(m)
    p.inputs['Sheen Tint'].default_value = (1, 0.6, 0.8, 1)
    tc = n.new('ShaderNodeTexCoord')
    sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sep.inputs[0])
    sc = n.new('ShaderNodeMath'); sc.operation = 'DIVIDE'; sc.inputs[1].default_value = width
    l.new(sep.outputs[axis], sc.inputs[0])
    fr = n.new('ShaderNodeMath'); fr.operation = 'PINGPONG'; fr.inputs[1].default_value = 0.5
    l.new(sc.outputs[0], fr.inputs[0])
    sm = n.new('ShaderNodeMapRange'); sm.interpolation_type = 'SMOOTHERSTEP'; sm.inputs['From Max'].default_value = 0.5
    l.new(fr.outputs[0], sm.inputs['Value'])
    bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.9; bump.inputs['Distance'].default_value = 0.05
    l.new(sm.outputs['Result'], bump.inputs['Height']); l.new(bump.outputs['Normal'], p.inputs['Normal'])
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = (color[0] * .35, color[1] * .35, color[2] * .35, 1); mix.inputs['B'].default_value = (*color, 1)
    l.new(sm.outputs['Result'], mix.inputs['Factor']); l.new(mix.outputs['Result'], p.inputs['Base Color'])
    return m


def marble(name, base=(0.012, 0.01, 0.012), vein=(0.05, 0.042, 0.046), rough=0.16):
    m = mat(name, base, rough=rough, coat=0.6, spec=0.6)
    n, l, p = nodes(m)
    tc = n.new('ShaderNodeTexCoord')
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.2; nz.inputs['Detail'].default_value = 8; nz.inputs['Distortion'].default_value = 4
    l.new(tc.outputs['Object'], nz.inputs['Vector'])
    wv = n.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 0.6; wv.inputs['Distortion'].default_value = 9; wv.inputs['Detail'].default_value = 6
    l.new(tc.outputs['Object'], wv.inputs['Vector'])
    r = ramp(m.node_tree, [(0.0, base), (0.955, base), (0.98, vein), (1.0, base)])
    l.new(wv.outputs['Fac'], r.inputs['Fac'])
    l.new(r.outputs['Color'], p.inputs['Base Color'])
    return m


def rope(name, a, b, sag, radius, material, coll=None, n=24):
    """A swag of rope between two points, hanging `sag` metres in the middle."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 4
    sp = cu.splines.new('POLY')
    sp.points.add(n - 1)
    for i in range(n):
        t = i / (n - 1)
        x = a[0] + (b[0] - a[0]) * t
        y = a[1] + (b[1] - a[1]) * t
        z = a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t)
        sp.points[i].co = (x, y, z, 1)
    ob = bpy.data.objects.new(name, cu)
    link(ob, coll)
    cu.materials.append(material)
    return ob


def lathe(name, profile, loc, material, coll=None, steps=48):
    """A turned object (bottle, glass, post) from (radius, z) pairs."""
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        ring = [bm.verts.new((r * math.cos(2 * math.pi * k / steps), r * math.sin(2 * math.pi * k / steps), z)) for k in range(steps)]
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for k in range(steps):
            bm.faces.new((a[k], a[(k + 1) % steps], b[(k + 1) % steps], b[k]))
    bm.to_mesh(me); bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    link(ob, coll)
    me.materials.append(material)
    return ob
