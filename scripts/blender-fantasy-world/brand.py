"""Fantasy World's brand renders in Blender (Cycles): the app icon (a glossy longsword standing through a golden crown on
a lapis-to-night sky over snowy peaks), the title screen (a castle on a cliff at dusk over a sea of clouds, seen from a
stone terrace) and the menu backdrop (the same castle, nearer, as the light goes).

    /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender-fantasy-world/brand.py -- icon|title|menu [--quick]

Writes artwork/fantasy-world/<name>.png; scripts/build-fantasy-world-brand.cjs turns them into the app's assets.
Title geometry matches src/GameLanding.tsx: 1080 x 1920, camera 1.7 m above the terrace looking level with the horizon
at y 1000, and the two title models standing about 4.2 m from the camera (feet at y 1540 to 1560).
Cycles tries the METAL GPU first and falls back to the CPU (this Mac's Radeon is not offered by Blender 4.5).
"""
import bpy, bmesh, math, os, sys, random
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'artwork', 'fantasy-world')
os.makedirs(OUT, exist_ok=True)
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['icon']
WHAT, QUICK = ARGS[0], '--quick' in ARGS
random.seed(1207)

GOLD = (1.0, 0.66, 0.22)
LAPIS = (0.05, 0.12, 0.48)


def reset(w, h, spp):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        pr.compute_device_type = 'METAL'; pr.get_devices()
        gpus = [d for d in pr.devices if d.type != 'CPU']
        for d in pr.devices: d.use = True
        s.cycles.device = 'GPU' if gpus else 'CPU'
    except Exception:
        s.cycles.device = 'CPU'
    s.cycles.samples = 24 if QUICK else spp
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.03
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 6
    s.cycles.sample_clamp_indirect = 6
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = 50 if QUICK else 100
    s.render.image_settings.file_format = 'PNG'
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True
    return s


def mat(name, color, rough=0.5, metal=0.0, emit=None, strength=0.0, coat=0.0, spec=0.5, sss=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = 0.03
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Radius'].default_value = (0.4, 0.2, 0.1)
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = strength
    return m


def emission(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL': nt.nodes.remove(n)
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = strength
    nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
    return m


def put(o, m):
    o.data.materials.clear(); o.data.materials.append(m); return o


def smooth(o, angle=40):
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    except Exception:
        bpy.ops.object.shade_smooth()
    o.select_set(False)
    return o


def bevel(o, w, seg=4):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'
    return o


def box(loc, size, m, bev=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.object; o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bev:
        bevel(o, bev); smooth(o)
    return put(o, m)


def cyl(a, b, r, m, verts=32, r2=None):
    a, b = Vector(a), Vector(b); d = b - a
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(a + b) / 2)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    smooth(o)
    return put(o, m)


def ball(loc, r, m, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=24)
    o = bpy.context.object; o.scale = scale; bpy.ops.object.shade_smooth()
    return put(o, m)


def torus(loc, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=96, minor_segments=24)
    o = bpy.context.object; bpy.ops.object.shade_smooth()
    return put(o, m)


def from_data(name, verts, faces, m):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return put(o, m)


def camera(loc, target, lens, shift_y=0.0, sensor_fit='VERTICAL'):
    bpy.ops.object.camera_add(location=loc)
    c = bpy.context.object; c.data.lens = lens; c.data.sensor_fit = sensor_fit; c.data.sensor_height = 24; c.data.sensor_width = 24
    c.data.shift_y = shift_y; c.data.clip_end = 5000
    c.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = c
    return c


def area(loc, target, energy, size, color=(1, 1, 1), sy=None):
    bpy.ops.object.light_add(type='AREA', location=loc)
    l = bpy.context.object; l.data.energy = energy; l.data.color = color
    if sy:
        l.data.shape = 'RECTANGLE'; l.data.size = size; l.data.size_y = sy
    else:
        l.data.size = size
    l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    l.visible_camera = False      # reflected in the gloss, never seen straight on
    return l


def point(loc, energy, color=(1, .6, .3), r=0.1):
    bpy.ops.object.light_add(type='POINT', location=loc)
    l = bpy.context.object; l.data.energy = energy; l.data.color = color; l.data.shadow_soft_size = r
    return l


def sun(rot_deg, energy, color, angle=1.5):
    bpy.ops.object.light_add(type='SUN')
    l = bpy.context.object; l.data.energy = energy; l.data.color = color; l.data.angle = math.radians(angle)
    l.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    return l


def world_gradient(stops, strength=1.0):
    """Sky from the view direction's height: stops = [(z, (r, g, b)), ...] with z from -1 (down) to 1 (up)."""
    nt = bpy.context.scene.world.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1
    nt.links.new(sep.outputs['Z'], mr.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); cr = ramp.color_ramp
    cr.elements[0].position = (stops[0][0] + 1) / 2; cr.elements[0].color = (*stops[0][1], 1)
    cr.elements[1].position = (stops[-1][0] + 1) / 2; cr.elements[1].color = (*stops[-1][1], 1)
    for z, c in stops[1:-1]:
        e = cr.elements.new((z + 1) / 2); e.color = (*c, 1)
    nt.links.new(mr.outputs[0], ramp.inputs[0])
    bg = nt.nodes.new('ShaderNodeBackground'); bg.inputs[1].default_value = strength
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    out = nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(bg.outputs[0], out.inputs[0])


def fogged(m, color, near, far, top=0.85):
    """Aerial perspective: mix a material towards an emission of the haze colour with distance from the camera."""
    nt = m.node_tree; outn = nt.nodes['Material Output']; surf = outn.inputs[0].links[0].from_socket
    cd = nt.nodes.new('ShaderNodeCameraData')
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = near; mr.inputs[2].default_value = far
    mr.inputs[3].default_value = 0; mr.inputs[4].default_value = top
    nt.links.new(cd.outputs['View Distance'], mr.inputs[0])
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (*color, 1); em.inputs[1].default_value = 1.0
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(mr.outputs[0], mix.inputs[0]); nt.links.new(surf, mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], outn.inputs[0])
    return m


def noise_color(m, c1, c2, scale=3.0, detail=6.0, by_z=None):
    """Give a material's base colour a noise mottle between c1 and c2 (or snow above by_z = (z0, z1, snow))."""
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = detail
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (*c1, 1); ramp.color_ramp.elements[1].color = (*c2, 1)
    ramp.color_ramp.elements[0].position = 0.35; ramp.color_ramp.elements[1].position = 0.7
    nt.links.new(nz.outputs['Fac'], ramp.inputs[0])
    col = ramp.outputs[0]
    if by_z:
        z0, z1, snow = by_z
        sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
        add = nt.nodes.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'; add.inputs[1].default_value = (z1 - z0) * 0.35
        nt.links.new(nz.outputs['Fac'], add.inputs[0]); nt.links.new(sep.outputs['Z'], add.inputs[2])
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = z0; mr.inputs[2].default_value = z1
        nt.links.new(add.outputs[0], mr.inputs[0])
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
        nt.links.new(mr.outputs[0], mix.inputs['Factor']); nt.links.new(col, mix.inputs['A']); mix.inputs['B'].default_value = (*snow, 1)
        col = mix.outputs['Result']
    nt.links.new(col, b.inputs['Base Color'])
    return m


# ---------------------------------------------------------------- shared pieces
def peaks(name, x0, x1, y, base_z, height, n, m, seed=1, depth=6.0, jag=0.35, sharp=False):
    """A ridge of mountains: a jagged crest line extruded back, as one mesh."""
    rnd = random.Random(seed)
    xs = [x0 + (x1 - x0) * i / (n * 6) for i in range(n * 6 + 1)]
    tops = [rnd.uniform(0.35, 1.0) * height for _ in range(n + 1)]
    crest = []
    for i, x in enumerate(xs):
        t = i / 6; k = int(t); f = t - k
        a, b = tops[min(k, n)], tops[min(k + 1, n)]
        z = (1 - abs(2 * f - 1)) * tops[min(k, n)] if sharp else (1 - abs(2 * f - 1) ** 1.3) * (max(a, b)) * 0.6 + (a * (1 - f) + b * f) * 0.4
        z += rnd.uniform(-jag, jag) * height * 0.12
        crest.append((x, z))
    verts, faces = [], []
    rows = 5
    for r in range(rows + 1):
        t = r / rows
        for x, z in crest:
            verts.append((x, y + t * depth, base_z + z * (1 - t * 0.6) * (1 - t * 0.3)))
    for x, z in crest:
        verts.append((x, y - 0.5, base_z - height))
    cols = len(crest)
    for r in range(rows):
        for i in range(cols - 1):
            a = r * cols + i
            faces.append((a, a + 1, a + cols + 1, a + cols))
    bot = (rows + 1) * cols
    for i in range(cols - 1):
        faces.append((bot + i, bot + i + 1, i + 1, i))
    o = from_data(name, verts, faces, m)
    sub = o.modifiers.new('s', 'SUBSURF'); sub.levels = 1; sub.render_levels = 1 if sharp else 2
    if sharp: sub.subdivision_type = 'SIMPLE'
    d = o.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new(name + '-n', 'CLOUDS'); tx.noise_scale = height * 0.18
    d.texture = tx; d.strength = height * 0.08
    smooth(o, 60)
    return o


def silhouette_figure(loc, h, m, facing=0.0):
    """A cloaked figure: body cone, shoulders and head, for the dark people far off."""
    x, y, z = loc
    cyl((x, y, z), (x, y, z + h * 0.78), h * 0.17, m, 16, r2=h * 0.09)
    ball((x, y, z + h * 0.7), h * 0.11, m, (1.3, 0.8, 0.6))
    ball((x, y, z + h * 0.88), h * 0.075, m)


# ---------------------------------------------------------------- castle
def castle(cx, cy, z0, k, stone, roof, window, banner_mats, seed=4):
    """A castle on top of a rock at (cx, cy, z0), scale k: curtain wall, a tall keep, round towers with conical roofs,
    lit windows and banners."""
    rnd = random.Random(seed)
    def win(x, y, z, w, h, face_y):
        box((x, y - 0.02 * k, z), (w, 0.05 * k, h), window)
    # curtain wall
    W, D, H = 26 * k, 14 * k, 7 * k
    box((cx, cy - D / 2, z0 + H / 2), (W, 1.6 * k, H), stone)
    box((cx - W / 2, cy, z0 + H / 2), (1.6 * k, D, H), stone)
    box((cx + W / 2, cy, z0 + H / 2), (1.6 * k, D, H), stone)
    for i in range(int(W / (1.2 * k))):
        x = cx - W / 2 + (i + 0.5) * 1.2 * k
        if i % 2 == 0:
            box((x, cy - D / 2, z0 + H + 0.45 * k), (0.7 * k, 1.7 * k, 0.9 * k), stone)
    # gatehouse
    box((cx - 3 * k, cy - D / 2 - 0.6 * k, z0 + 5 * k), (5 * k, 2.6 * k, 10 * k), stone)
    box((cx - 3 * k, cy - D / 2 - 1.95 * k, z0 + 1.8 * k), (2.2 * k, 0.1 * k, 3.6 * k), emission('gate', (1.0, 0.55, 0.2), 3.0))
    # keep
    kx, ky = cx + 3 * k, cy + 1 * k
    box((kx, ky, z0 + 11 * k), (9 * k, 8 * k, 22 * k), stone)
    for i in range(6):
        box((kx - 3.6 * k + i * 1.45 * k, ky - 4.0 * k, z0 + 22.5 * k), (0.8 * k, 0.6 * k, 1.1 * k), stone)
    for r_ in range(4):
        for c_ in range(3):
            if rnd.random() < 0.75:
                win(kx - 2.8 * k + c_ * 2.8 * k, ky - 4.0 * k, z0 + (6 + r_ * 4) * k, 0.9 * k, 1.8 * k, -1)
    # a slim tower on the keep
    cyl((kx + 2.6 * k, ky - 1 * k, z0 + 22 * k), (kx + 2.6 * k, ky - 1 * k, z0 + 31 * k), 1.6 * k, stone, 24)
    cyl((kx + 2.6 * k, ky - 1 * k, z0 + 31 * k), (kx + 2.6 * k, ky - 1 * k, z0 + 37 * k), 2.1 * k, roof, 24, r2=0.02)
    win(kx + 2.6 * k, ky - 2.65 * k, z0 + 27 * k, 0.6 * k, 1.4 * k, -1)
    # round towers at the corners and along the front
    towers = [(cx - W / 2, cy - D / 2, 15), (cx + W / 2, cy - D / 2, 13), (cx - W / 2, cy + D / 2, 12), (cx + W / 2, cy + D / 2, 16),
              (cx - 9 * k, cy + 4 * k, 19)]
    for i, (tx, ty, th) in enumerate(towers):
        th *= k; r = 2.2 * k
        cyl((tx, ty, z0), (tx, ty, z0 + th), r, stone, 28)
        cyl((tx, ty, z0 + th), (tx, ty, z0 + th + 0.7 * k), r * 1.18, stone, 28)
        cyl((tx, ty, z0 + th + 0.7 * k), (tx, ty, z0 + th + 0.7 * k + r * 3.0), r * 1.28, roof, 28, r2=0.02)
        for j in range(2):
            if rnd.random() < 0.8:
                win(tx, ty - r - 0.02 * k, z0 + th * (0.45 + j * 0.25), 0.55 * k, 1.3 * k, -1)
        pole_top = z0 + th + 0.7 * k + r * 3.0 + 2.2 * k
        cyl((tx, ty, z0 + th + r * 2.4), (tx, ty, pole_top), 0.08 * k, stone, 8)
        bm = banner_mats[i % len(banner_mats)]
        from_data(f'pennant{i}', [(tx, ty, pole_top - 0.1 * k), (tx + 3.2 * k, ty - 0.3 * k, pole_top - 0.5 * k), (tx, ty, pole_top - 1.1 * k)], [(0, 1, 2)], bm)


def rock_spire(cx, cy, top_z, r_top, r_bot, bottom_z, m, seed=2):
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=r_bot, radius2=r_top, depth=top_z - bottom_z, location=(cx, cy, (top_z + bottom_z) / 2))
    o = bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.subdivide(number_cuts=12); bpy.ops.object.mode_set(mode='OBJECT')
    d = o.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new('rock-n', 'VORONOI'); tx.noise_scale = r_top * 0.5
    d.texture = tx; d.strength = r_top * 0.35; d.texture_coords = 'OBJECT' if False else 'LOCAL'
    d2 = o.modifiers.new('d2', 'DISPLACE'); tx2 = bpy.data.textures.new('rock-c', 'CLOUDS'); tx2.noise_scale = r_top * 0.2
    d2.texture = tx2; d2.strength = r_top * 0.12
    smooth(o, 50)
    return put(o, m)


def cloud_sea(z, size, m, seed=1, scale=24.0, strength=6.0, res=7):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=2 ** res, y_subdivisions=2 ** res, size=size, location=(0, size * 0.35, z))
    o = bpy.context.object
    d = o.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new('cloud-n', 'CLOUDS'); tx.noise_scale = scale; tx.noise_depth = 3
    tx.noise_basis = 'ORIGINAL_PERLIN'; d.texture = tx; d.strength = strength; d.mid_level = 0.3
    d2 = o.modifiers.new('d2', 'DISPLACE'); tx2 = bpy.data.textures.new('cloud-b', 'CLOUDS'); tx2.noise_scale = scale * 0.25
    d2.texture = tx2; d2.strength = strength * 0.25
    bpy.ops.object.shade_smooth()
    return put(o, m)


def flagstones(name, size, loc, c1, c2, grout, tile=0.9):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    br = nt.nodes.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1.0 / tile
    br.inputs['Color1'].default_value = (*c1, 1); br.inputs['Color2'].default_value = (*c2, 1); br.inputs['Mortar'].default_value = (*grout, 1)
    br.inputs['Mortar Size'].default_value = 0.025; br.offset = 0.5
    nt.links.new(tc.outputs['Object'], br.inputs['Vector'])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3; nz.inputs['Detail'].default_value = 8
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 0.45
    nt.links.new(br.outputs['Color'], mix.inputs['A']); nt.links.new(nz.outputs['Color'], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.7
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.35
    nt.links.new(br.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs[0], b.inputs['Normal'])
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc); o = bpy.context.object; o.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    return put(o, m)


def brazier(x, y, z, flame_power=180):
    iron = mat('iron', (0.05, 0.045, 0.04), 0.45, 0.9)
    cyl((x, y, z), (x, y, z + 1.0), 0.06, iron, 12)
    cyl((x, y, z + 1.0), (x, y, z + 1.25), 0.12, iron, 24, r2=0.32)
    fire = emission('fire', (1.0, 0.42, 0.08), 7)
    for i in range(5):
        a = i / 5 * math.tau
        bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.12, radius2=0.0, depth=0.42 + 0.1 * (i % 2),
                                        location=(x + math.cos(a) * 0.1, y + math.sin(a) * 0.1, z + 1.42))
        put(bpy.context.object, fire)
    point((x, y, z + 1.6), flame_power, (1.0, 0.55, 0.22), 0.15)


# ---------------------------------------------------------------- icon
def blade(z0=-2.4, z1=1.3, w0=0.5, t0=0.13, tip=0.75):
    """A longsword blade from its point (z0) up to the guard (z1): a bevelled diamond section with a raised central
    ridge, tapering all the way from the guard to a sharp point, so its two faces catch the light differently."""
    steps = 40
    rings = []
    for i in range(steps + 1):
        z = z0 + (z1 - z0) * i / steps
        t = (z - z0) / (z1 - z0)
        ww = w0 * (0.42 + 0.58 * t)
        u = (z - z0) / tip
        if u < 1:
            ww *= math.sin(u * math.pi / 2) ** 0.8
        tt = t0 * max(ww / w0, 0.18)
        # edge, bevel, ridge, bevel, edge, back bevel, back ridge, back bevel
        rings.append([(ww, 0, z), (ww * 0.78, -tt * 0.32, z), (0, -tt, z), (-ww * 0.78, -tt * 0.32, z),
                      (-ww, 0, z), (-ww * 0.78, tt * 0.32, z), (0, tt, z), (ww * 0.78, tt * 0.32, z)])
    verts = [(0, 0, z0 - 0.02)]
    for r in rings: verts += r
    n = 8
    faces = [(0, 1 + (j + 1) % n, 1 + j) for j in range(n)]
    for i in range(steps):
        a_, b_ = 1 + i * n, 1 + (i + 1) * n
        for j in range(n):
            faces.append((a_ + j, a_ + (j + 1) % n, b_ + (j + 1) % n, b_ + j))
    top = 1 + steps * n
    faces.append(tuple(top + j for j in range(n)))
    steel = mat('steel', (0.93, 0.96, 1.0), 0.04, 1.0, coat=1.0)
    o = from_data('Blade', verts, faces, steel)
    bevel(o, 0.006, 2)
    smooth(o, 18)
    return o


def icon():
    s = reset(1024, 1024, 128)
    s.view_settings.look = 'AgX - Punchy'
    world_gradient([(-1, (0.01, 0.015, 0.05)), (0, (0.03, 0.06, 0.2)), (0.4, (0.01, 0.02, 0.08)), (1, (0.005, 0.008, 0.03))], 0.6)
    # backdrop: lapis at the bottom to night at the top, with a soft glow behind the emblem
    bm = bpy.data.materials.new('back'); bm.use_nodes = True; nt = bm.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL': nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord'); grad = nt.nodes.new('ShaderNodeTexGradient'); grad.gradient_type = 'SPHERICAL'
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (0.5, 0.5, 0); mp.inputs['Scale'].default_value = (1, 1, 1)
    nt.links.new(tc.outputs['UV'], mp.inputs[0])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['UV'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); cr = ramp.color_ramp
    cr.elements[0].position = 0.3; cr.elements[0].color = (0.05, 0.13, 0.5, 1)
    e = cr.elements.new(0.5); e.color = (0.02, 0.045, 0.2, 1)
    cr.elements[1].position = 0.7; cr.elements[1].color = (0.004, 0.006, 0.03, 1)
    nt.links.new(sep.outputs['Y'], ramp.inputs[0])
    # radial glow
    vec = nt.nodes.new('ShaderNodeVectorMath'); vec.operation = 'DISTANCE'; vec.inputs[1].default_value = (0.5, 0.55, 0)
    nt.links.new(tc.outputs['UV'], vec.inputs[0])
    gr = nt.nodes.new('ShaderNodeMapRange'); gr.inputs[1].default_value = 0.0; gr.inputs[2].default_value = 0.28; gr.inputs[3].default_value = 0.7; gr.inputs[4].default_value = 0.0
    nt.links.new(vec.outputs['Value'], gr.inputs[0])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'ADD'
    nt.links.new(gr.outputs[0], mix.inputs['Factor']); nt.links.new(ramp.outputs[0], mix.inputs['A']); mix.inputs['B'].default_value = (0.03, 0.06, 0.2, 1)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value = 1.0
    nt.links.new(mix.outputs['Result'], em.inputs[0]); nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 14, 0.8), rotation=(math.radians(90), 0, 0))
    bk = bpy.context.object; bk.scale = (34, 34, 1); put(bk, bm)
    # snowy peaks along the bottom, half lost in the night
    rockm = noise_color(mat('peak', (0.1, 0.13, 0.3), 0.8), (0.03, 0.04, 0.13), (0.07, 0.09, 0.22), 1.2, by_z=(-5.6, -4.2, (0.7, 0.78, 1.0)))
    peaks('Peaks far', -18, 18, 11, -9.6, 5.0, 5, rockm, seed=5, depth=3, sharp=True)
    rockn = noise_color(mat('peak2', (0.08, 0.1, 0.25), 0.75), (0.02, 0.03, 0.09), (0.05, 0.06, 0.16), 1.4, by_z=(-6.4, -5.4, (0.8, 0.86, 1.0)))
    peaks('Peaks near', -15, 15, 8.5, -9.6, 3.4, 4, rockn, seed=9, depth=3, sharp=True)
    # the stone the sword is plunged into: a glossy slate boulder with frost on its shoulders
    stonem = mat('slate', (0.007, 0.011, 0.03), 0.35, coat=0.6)
    rnd = random.Random(31)
    def boulder(loc, r, scl, subdiv=2, jit=0.13):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=r, location=loc)
        o = bpy.context.object; o.scale = scl
        for v in o.data.vertices:
            v.co *= 1 + rnd.uniform(-jit, jit)
        bevel(o, 0.03 * r, 2)
        for p_ in o.data.polygons: p_.use_smooth = False
        return put(o, stonem)
    boulder((0, 0, -2.95), 1.0, (2.3, 1.6, 1.3))
    for x, y, r in ((-2.05, -0.6, 0.55), (2.15, -0.4, 0.45), (1.35, -1.1, 0.32)):
        boulder((x, y, -3.75 + r * 0.6), r, (1.3, 1, 0.8), 1, 0.1)
    # the sword
    bl = blade()
    bl.rotation_euler.z = math.radians(24)
    # a bright studio card behind the camera-left, so the steel and gold have something to mirror
    card = emission('studio-card', (1.0, 0.97, 0.92), 3.0)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(-6, -24, 2), rotation=(math.radians(90), 0, math.radians(-14)))
    c_ = bpy.context.object; c_.scale = (9, 7, 1); put(c_, card); c_.visible_camera = False
    card2 = emission('studio-card2', (0.55, 0.65, 1.0), 1.2)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(7, -24, 1), rotation=(math.radians(90), 0, math.radians(14)))
    c2 = bpy.context.object; c2.scale = (6, 7, 1); put(c2, card2); c2.visible_camera = False
    gold = mat('gold', GOLD, 0.12, 1.0, coat=1.0)
    gold2 = mat('gold-deep', (0.95, 0.5, 0.12), 0.14, 1.0, coat=1.0)
    grip = mat('grip', (0.03, 0.09, 0.42), 0.22, 0.0, coat=1.0)
    ruby = mat('ruby', (0.75, 0.02, 0.06), 0.04, 0.0, coat=1.0, spec=1.0)
    sapph = mat('sapphire', (0.02, 0.15, 0.85), 0.04, 0.0, coat=1.0, spec=1.0)
    emer = mat('emerald', (0.02, 0.55, 0.22), 0.04, 0.0, coat=1.0, spec=1.0)
    gz = 1.38
    box((0, 0, gz), (2.5, 0.42, 0.34), gold, bev=0.14)
    for sx in (-1, 1):
        ball((sx * 1.36, 0, gz + 0.06), 0.27, gold2)
        cyl((sx * 0.55, 0, gz), (sx * 1.2, 0, gz + 0.12), 0.13, gold, 24)
    ball((0, -0.22, gz), 0.17, ruby, (1, 0.6, 1))
    cyl((0, 0, gz + 0.15), (0, 0, gz + 1.2), 0.17, grip, 32)
    for zz in (gz + 0.36, gz + 0.68, gz + 1.0):
        torus((0, 0, zz), 0.175, 0.035, gold)
    cyl((0, 0, gz + 1.18), (0, 0, gz + 1.32), 0.24, gold, 32, r2=0.2)
    ball((0, 0, gz + 1.55), 0.34, gold)
    ball((0, -0.27, gz + 1.55), 0.15, sapph, (1, 0.55, 1))
    # the crown, tipped towards the camera, the blade through it
    cz = -1.45
    band = mat('crown', GOLD, 0.1, 1.0, coat=1.0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=1.55, depth=0.66, location=(0, 0, 0), end_fill_type='NOTHING')
    b = bpy.context.object
    so = b.modifiers.new('s', 'SOLIDIFY'); so.thickness = 0.16; so.offset = 0
    bevel(b, 0.05, 3); smooth(b, 50); put(b, band)
    crown_parts = [b]
    crown_parts.append(torus((0, 0, -0.33), 1.57, 0.12, gold2))
    crown_parts.append(torus((0, 0, 0.33), 1.57, 0.1, gold2))
    for i in range(8):
        a = i / 8 * math.tau + math.pi / 8
        x, y = math.cos(a) * 1.55, math.sin(a) * 1.55
        hgt = 0.95 if i % 2 else 0.65
        bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.38, radius2=0.03, depth=hgt, location=(x, y, 0.3 + hgt / 2),
                                        rotation=(0, 0, a + math.pi / 2))
        c = bpy.context.object; c.scale = (1.15, 0.42, 1); smooth(c); put(c, band); crown_parts.append(c)
        crown_parts.append(ball((x, y, 0.3 + hgt + 0.05), 0.14 if i % 2 else 0.11, gold2))
        gem = [ruby, sapph, emer][i % 3]
        gx, gy = math.cos(a) * 1.68, math.sin(a) * 1.68
        crown_parts.append(ball((gx, gy, 0), 0.19, gem, (1, 1, 1)))
    bpy.ops.object.select_all(action='DESELECT')
    for p in crown_parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = b
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    crown_o = bpy.context.object
    crown_o.scale = (0.72, 0.72, 0.72)
    crown_o.location = (0.15, -0.35, cz)
    crown_o.rotation_euler = (math.radians(-24), math.radians(12), math.radians(10))
    # lights: soft key top-left, strong rim lights behind both sides, long strips for the shine stripes, a glint fill
    area((-5, -9, 8), (0, 0, 0), 2400, 4.5, (1, .96, .9))
    area((-5.5, 5, 4), (0, 0, 0), 4200, 3.0, (0.5, 0.65, 1.0))
    area((5.5, 5, 3), (0, 0, 0), 3800, 3.0, (1.0, 0.72, 0.4))
    area((0, -7, 4.5), (0, 0, 0.6), 1100, 0.5, (1, 1, 1), sy=7)
    area((-3, -8, 0), (0, 0, 0), 600, 0.4, (1, 1, 1), sy=9)
    area((0, -6, -6), (0, 0, -1), 500, 4, (0.6, 0.7, 1.0))
    area((-9, -12, 1.5), (0, 0, 0.5), 1600, 6, (0.9, 0.95, 1.0), sy=12)
    area((7, -12, 1.5), (0, 0, 0.5), 220, 6, (0.5, 0.6, 1.0), sy=12)
    camera((0, -15.5, 0.6), (0, 0, -0.42), 47, sensor_fit='HORIZONTAL')
    s.render.filepath = os.path.join(OUT, 'icon.png')


# ---------------------------------------------------------------- title and menu
DUSK = [(-1, (0.25, 0.12, 0.16)), (-0.02, (0.95, 0.42, 0.22)), (0.03, (0.85, 0.36, 0.3)), (0.12, (0.42, 0.2, 0.42)),
        (0.3, (0.1, 0.07, 0.25)), (0.6, (0.03, 0.025, 0.1)), (1, (0.01, 0.01, 0.04))]
HAZE = (0.8, 0.42, 0.36)


def landscape(castle_at, castle_k, spire_top, spire_r):
    cloudm = mat('cloud', (0.95, 0.82, 0.8), 0.95, sss=0.0)
    b = cloudm.node_tree.nodes['Principled BSDF']; b.inputs['Sheen Weight'].default_value = 0.6
    fogged(cloudm, HAZE, 120, 900, 0.75)
    cloud_sea(-38, 2400, cloudm, scale=60, strength=16, res=8)
    stone = noise_color(mat('castle-stone', (0.55, 0.5, 0.48), 0.8), (0.42, 0.38, 0.36), (0.66, 0.62, 0.58), 0.4)
    fogged(stone, HAZE, 80, 1200, 0.55)
    roof = fogged(mat('roof', (0.12, 0.16, 0.34), 0.45), HAZE, 80, 1200, 0.5)
    window = emission('window', (1.0, 0.62, 0.25), 9)
    pen = [fogged(mat('pen-r', (0.6, 0.04, 0.05), 0.6), HAZE, 80, 1200, .4), fogged(mat('pen-b', (0.05, 0.12, 0.5), 0.6), HAZE, 80, 1200, .4),
           fogged(mat('pen-g', (0.85, 0.6, 0.15), 0.5, 0.6), HAZE, 80, 1200, .4)]
    rockm = noise_color(mat('cliff', (0.25, 0.2, 0.2), 0.85), (0.16, 0.13, 0.13), (0.34, 0.28, 0.26), 0.05)
    fogged(rockm, HAZE, 80, 1200, 0.6)
    cx, cy = castle_at
    rock_spire(cx, cy, spire_top, spire_r, spire_r * 2.4, -60, rockm)
    castle(cx, cy, spire_top - 0.5 * castle_k, castle_k, stone, roof, window, pen)
    # far snowy peaks above the clouds
    far = noise_color(mat('far-peaks', (0.4, 0.3, 0.4), 0.8), (0.32, 0.24, 0.36), (0.45, 0.34, 0.44), 0.01,
                      by_z=(10, 40, (1.0, 0.86, 0.82)))
    fogged(far, HAZE, 300, 2200, 0.8)
    peaks('Far range', -1400, -200, 1500, -30, 120, 6, far, seed=3, depth=120)
    peaks('Far range 2', 300, 1500, 1800, -30, 150, 6, far, seed=8, depth=120)
    # evening star and a crescent moon
    ball((-260, 1600, 600), 3.0, emission('star', (1, 0.95, 0.85), 30))
    for i in range(70):
        r = random.Random(i)
        ball((r.uniform(-1600, 1600), 2000, r.uniform(500, 2400)), r.uniform(1.0, 2.2), emission('stars', (0.9, 0.9, 1.0), r.uniform(3, 10)))


def terrace(depth=11.0, width=14.0):
    flagstones('Terrace', (width, depth), (0, depth / 2 - 0.5, 0), (0.42, 0.36, 0.32), (0.33, 0.28, 0.25), (0.12, 0.1, 0.09), 0.55)
    edge = noise_color(mat('edge', (0.4, 0.34, 0.3), 0.8), (0.3, 0.26, 0.23), (0.45, 0.4, 0.36), 1.5)
    box((0, depth - 0.5, -0.25), (width, 0.6, 0.5), edge)
    box((0, depth - 0.2, -8), (width + 2, 1.0, 16), edge)


def title():
    s = reset(1080, 1920, 96)
    world_gradient(DUSK, 1.0)
    sun((86, 0, 200), 2.2, (1.0, 0.55, 0.3), 2.0)
    landscape((60, 300), 2.7, 14, 36)
    terrace()
    stone = noise_color(mat('balustrade', (0.46, 0.4, 0.36), 0.75), (0.36, 0.31, 0.28), (0.52, 0.46, 0.42), 2)
    # balustrade only at the two sides, so the clouds stay open behind the two models
    for sx in (-1, 1):
        x0 = sx * 3.2
        box((x0 + sx * 2.5, 9.9, 0.95), (5.2, 0.5, 0.18), stone, bev=0.03)
        box((x0 + sx * 2.5, 9.9, 0.08), (5.2, 0.55, 0.16), stone, bev=0.03)
        for i in range(9):
            x = x0 + sx * (0.3 + i * 0.58)
            cyl((x, 9.9, 0.16), (x, 9.9, 0.86), 0.11, stone, 16, r2=0.07)
        box((x0, 9.9, 0.6), (0.5, 0.6, 1.25), stone, bev=0.03)
    brazier(-2.2, 9.2, 0, 160)
    brazier(2.5, 9.4, 0, 160)
    # banners on poles at the terrace's corners
    cloth_r = mat('banner-r', (0.5, 0.03, 0.04), 0.7, sss=0.0)
    cloth_g = mat('banner-g', GOLD, 0.35, 0.8)
    for sx, cm in ((-1, cloth_r), (1, mat('banner-b', (0.04, 0.1, 0.42), 0.7))):
        x = sx * 2.9
        cyl((x, 7.0, 0), (x, 7.0, 5.0), 0.06, mat('pole', (0.2, 0.12, 0.06), 0.5), 12)
        ball((x, 7.0, 5.08), 0.12, cloth_g)
        from_data('Banner', [(x - 0.55, 7.0, 4.6), (x + 0.55, 7.0, 4.6), (x + 0.55, 7.0, 2.2), (x, 7.0, 1.8), (x - 0.55, 7.0, 2.2)], [(0, 1, 2, 3, 4)], cm)
        cyl((x - 0.65, 6.98, 4.62), (x + 0.65, 6.98, 4.62), 0.04, cloth_g, 8)
    area((0, -2, 6), (0, 4, 0), 220, 8, (1.0, 0.7, 0.5))
    camera((0, 0, 1.7), (0, 10, 1.7), 17.35, shift_y=-40 / 1920)
    s.render.filepath = os.path.join(OUT, 'title.png')


def menu():
    s = reset(1080, 1920, 96)
    world_gradient([(-1, (0.12, 0.06, 0.12)), (-0.02, (0.7, 0.26, 0.2)), (0.04, (0.45, 0.18, 0.3)), (0.15, (0.15, 0.08, 0.25)),
                    (0.4, (0.03, 0.025, 0.1)), (1, (0.008, 0.008, 0.03))], 1.0)
    sun((88, 0, 160), 1.6, (1.0, 0.45, 0.28), 2.0)
    landscape((-12, 150), 1.6, 4, 26)
    camera((6, 0, 24), (-12, 150, 34), 26)
    s.render.filepath = os.path.join(OUT, 'menu.png')


{'icon': icon, 'title': title, 'menu': menu}[WHAT]()
bpy.ops.render.render(write_still=True)
print('wrote', bpy.context.scene.render.filepath)
