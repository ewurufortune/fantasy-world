# Blender (bpy) helpers for the glossy Going Live icon renders: scene, lights, candy/jelly materials, rounded shapes.
import bpy, math, os
from mathutils import Vector
OUT = os.path.dirname(os.path.abspath(__file__))

def reset(res=int(__import__("os").environ.get("RES","1024")), samples=int(__import__("os").environ.get("SPP","160"))):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples
    s.cycles.use_denoising = True; s.cycles.max_bounces = 16; s.cycles.transmission_bounces = 16; s.cycles.glossy_bounces = 8
    s.render.resolution_x = s.render.resolution_y = res
    s.render.film_transparent = False
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'Medium High Contrast'; s.view_settings.exposure = -0.35
    s.render.image_settings.color_mode = 'RGB'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.0
    return s

def world(color, strength=1.0):
    bg = bpy.context.scene.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (*color, 1); bg.inputs[1].default_value = strength

def camera(loc=(0, -12, 0), target=(0, 0, 0), lens=85, dof=None):
    bpy.ops.object.camera_add(location=loc)
    c = bpy.context.object; c.data.lens = lens
    d = Vector(target) - Vector(loc); c.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    if dof:
        c.data.dof.use_dof = True; c.data.dof.focus_distance = d.length; c.data.dof.aperture_fstop = dof
    bpy.context.scene.camera = c
    return c

def area(loc, target=(0, 0, 0), energy=500, size=3, color=(1, 1, 1), shape='DISK'):
    bpy.ops.object.light_add(type='AREA', location=loc)
    l = bpy.context.object; l.data.energy = energy; l.data.size = size; l.data.color = color; l.data.shape = shape
    d = Vector(target) - Vector(loc); l.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return l

def point(loc, energy=100, color=(1, 1, 1), radius=.3):
    bpy.ops.object.light_add(type='POINT', location=loc)
    l = bpy.context.object; l.data.energy = energy; l.data.color = color; l.data.shadow_soft_size = radius
    return l

def studio(key=1.0, rim_col=(1, .4, .9), rim2_col=(.4, .7, 1), top=1.0):
    area((-4, -7, 5), energy=1000 * key, size=5)              # big soft key, upper left
    area((5, -5, 1), energy=350 * key, size=4, color=(1, .95, .9))  # fill right
    area((0, -3, 8), energy=500 * top, size=6)                # top sheen
    area((-5, 4, 2), energy=900, size=2.5, color=rim_col)     # rims from behind
    area((5, 4, 3), energy=900, size=2.5, color=rim2_col)

def mat(name, color=(1, 1, 1), rough=.25, metal=0.0, coat=1.0, coat_rough=.03, trans=0.0, sss=0.0, ior=1.45,
        emit=None, emit_str=0.0, alpha=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = coat_rough
    b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior
    b.inputs['Subsurface Weight'].default_value = sss
    b.inputs['Subsurface Radius'].default_value = (1, .6, .5)
    b.inputs['Subsurface Scale'].default_value = .3
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = emit_str
    return m

def candy(name, color, rough=.18): return mat(name, color, rough=rough, coat=1, coat_rough=.02, sss=.15)
def jelly(name, color, trans=.85): return mat(name, color, rough=.04, coat=1, coat_rough=.0, trans=trans, sss=.25, ior=1.38)
def chrome(name='chrome', color=(.9, .9, .95), rough=.08): return mat(name, color, rough=rough, metal=1, coat=0)
def gold(name='gold'): return mat(name, (1, .72, .3), rough=.12, metal=1, coat=.5)
def glow(name, color, strength=8): return mat(name, (0, 0, 0), rough=.5, coat=0, emit=color, emit_str=strength)

def image_mat(name, path, strength=1.6, gloss=True):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path)
    nt.links.new(t.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = strength
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    b.inputs['Roughness'].default_value = .05 if gloss else .6
    b.inputs['Coat Weight'].default_value = 1 if gloss else 0
    return m

def gradient_backdrop(c_center, c_edge, strength=1.0, dist=6, size=16, cx=0.5, cy=0.56, spread=1.7):
    """Plane behind everything with a radial emissive gradient (the icon's background)."""
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, dist, 0), rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object
    m = bpy.data.materials.new('bg'); m.use_nodes = True; nt = m.node_tree
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    out = nt.nodes['Material Output']
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Location'].default_value = (-cx * spread, -cy * spread, 0)
    mp.inputs['Scale'].default_value = (spread, spread, 1)
    gr = nt.nodes.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*c_edge, 1); ramp.color_ramp.elements[1].color = (*c_center, 1)
    ramp.color_ramp.elements[1].position = .85
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = strength
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], gr.inputs['Vector'])
    nt.links.new(gr.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    o.data.materials.append(m)
    o.visible_shadow = False; o.visible_glossy = True
    return o

def floor(color, z=-1.5, rough=.15):
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, z))
    o = bpy.context.object; o.data.materials.append(mat('floor', color, rough=rough, coat=.6)); return o

def smooth(o, bevel=0.0, seg=6, sub=2):
    if bevel:
        m = o.modifiers.new('bev', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'NONE'
    if sub:
        m = o.modifiers.new('sub', 'SUBSURF'); m.levels = sub; m.render_levels = sub
    for p in o.data.polygons: p.use_smooth = True
    return o

def put(o, m):
    o.data.materials.clear(); o.data.materials.append(m); return o

def rbox(size, loc=(0, 0, 0), bevel=.3, m=None, rot=(0, 0, 0), sub=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    smooth(o, bevel, 6, sub)
    if m: put(o, m)
    return o

def rcyl(r, depth, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.1, m=None, verts=64):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    o = bpy.context.object; smooth(o, bevel, 6, 1)
    if m: put(o, m)
    return o

def sphere(r, loc=(0, 0, 0), scale=(1, 1, 1), m=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, rotation=rot, segments=64, ring_count=32)
    o = bpy.context.object; o.scale = scale; smooth(o, 0, 0, 1)
    if m: put(o, m)
    return o

def torus(R, r, loc=(0, 0, 0), rot=(0, 0, 0), m=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=96, minor_segments=32)
    o = bpy.context.object; smooth(o, 0, 0, 1)
    if m: put(o, m)
    return o

def plane(w, h, loc, rot=(math.pi / 2, 0, 0), m=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = (w, h, 1)
    bpy.ops.object.transform_apply(scale=True)
    if m: put(o, m)
    return o

def puffy(pts, size, loc, rot=(0, 0, 0), m=None, puff=.28, extrude=.08):
    """Puffy inflated 2D shape: closed poly curve in XZ (pts in -1..1), filled, extruded and rounded."""
    cu = bpy.data.curves.new('pf', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, (x, y) in zip(sp.points, pts): p.co = (x * size, y * size, 0, 1)
    sp.use_cyclic_u = True
    cu.extrude = extrude * size; cu.bevel_depth = puff * size; cu.bevel_resolution = 10
    o = bpy.data.objects.new('pf', cu); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.object
    r = o.modifiers.new('rm', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = size * .025
    bpy.ops.object.modifier_apply(modifier='rm')
    c = o.modifiers.new('cs', 'CORRECTIVE_SMOOTH'); c.iterations = 8; c.use_only_smooth = True
    bpy.ops.object.modifier_apply(modifier='cs')
    smooth(o, 0, 0, 0)
    o.location = loc; o.rotation_euler = (math.pi / 2 + rot[0], rot[1], rot[2])
    if m: put(o, m)
    return o

def heart_pts(n=72):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3; y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x / 17, y / 17 + .15))
    return pts

def star_pts(k=5, inner=.5, n_round=1):
    pts = []
    for i in range(2 * k):
        a = math.pi / 2 + i * math.pi / k; r = 1 if i % 2 == 0 else inner
        pts.append((r * math.cos(a), r * math.sin(a)))
    return pts

def heart(size, loc, rot=(math.pi / 2, 0, 0), m=None, depth=.5):
    """Jelly heart from two metaball capsules in a V, converted to a smooth mesh."""
    mb = bpy.data.metaballs.new('h'); mb.resolution = size * .04; mb.render_resolution = size * .025; mb.threshold = .6
    import mathutils
    def ball(x, z, r, kind='BALL', sx=0, rot=0):
        e = mb.elements.new(type=kind); e.co = (x * size, 0, z * size); e.radius = r * size; e.stiffness = 2
        if kind == 'CAPSULE':
            e.size_x = sx * size; e.rotation = mathutils.Euler((0, rot, 0)).to_quaternion()
    for s_ in (-1, 1):
        ball(s_ * .3, .2, .4)
        ball(s_ * .17, -.1, .3, 'CAPSULE', .28, -s_ * math.radians(48))
    ball(0, -.4, .2)
    ball(0, -.02, .34)
    o = bpy.data.objects.new('h', mb); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.object
    o.scale = (1.5, depth * 1.5, 1.5); bpy.ops.object.transform_apply(scale=True)
    smooth(o, 0, 0, 1)
    o.location = loc; o.rotation_euler = (rot[0] - math.pi / 2, rot[1], rot[2])
    if m: put(o, m)
    return o

def play_tri(size, loc, depth=.3, m=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=3, radius=size, depth=depth, location=loc, rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object; o.rotation_euler = (math.pi / 2 + rot[0], math.radians(90) + rot[1], rot[2])
    smooth(o, size * .25, 8, 2)
    if m: put(o, m)
    return o

def render(name):
    s = bpy.context.scene
    s.render.filepath = os.path.join(OUT, 'out', name + '.png')
    bpy.ops.render.render(write_still=True)
