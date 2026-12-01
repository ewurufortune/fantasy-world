"""Vice City illustration kit, on top of the Classic rooms' Blender toolkit (scripts/blender-rooms/roomkit.py).

The look (src/classic/vice/theme.ts): night screens are matte indigo, nothing glossy, and each picture has exactly one
lit neon sign, in tube pink. The day side is flat print on Sun Paper: the same places by daylight, neon off, printed
in three inks (see `print_day`).

    pip install bpy pillow numpy        # Blender 5.x as a Python module
    python scripts/blender-vice/operations.py [club boat ...] [--quick] [--day|--night]
"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'blender-rooms'))
import bpy
from mathutils import Vector
import roomkit as rk
from roomkit import hexrgb, col, box, cyl, sphere, plane, mesh, rod, profile_extrude, mat_plain, mat_textured, mat_emit

ROOT = rk.ROOT
QUICK = rk.QUICK
FONT_DIR = os.path.join(ROOT, 'assets', 'fonts', 'vice')
FONTS = {
    'tube': os.path.join(FONT_DIR, 'ViceJosefinLight.ttf'),
    'tube-semi': os.path.join(FONT_DIR, 'ViceJosefinSemi.ttf'),
    'serif': os.path.join(FONT_DIR, 'ViceBodoniSemi.ttf'),
    'block': os.path.join(FONT_DIR, 'ViceNumbers.ttf'),
}
PINK = '#FF5FA8'
PINK_CORE = '#FFE1EF'
AMBER = '#FFC872'
INDIGO = '#15123A'


class Look:
    """The time of day, shared by every helper so one scene function draws every version.
    mode: 'golden' (low warm sun, sunset sky, neon just on), 'day' (high sun, neon off) or 'night' (loud warm neon)."""
    mode = 'golden'
    day = True        # sunlit (golden or day): windows read as glass, not lamps
    neon = True       # signs lit
    people = []       # (npc id, pose, feet xyz, height m, flip, shade)


LOOK = Look()
NPC_POSES = os.path.join(ROOT, 'assets', 'vice', 'npc-poses')


def setup(mode='golden', size=(1400, 600), samples=80, sun=(6, 20)):
    """sun = (elevation, compass) in degrees for golden and day; compass 0 puts the sun straight ahead of a camera
    looking +Y, so a golden-hour sun sits in the sky behind the subject."""
    if mode is True:
        mode = 'day'
    elif mode is False:
        mode = 'night'
    LOOK.mode, LOOK.day, LOOK.neon, LOOK.people = mode, mode != 'night', mode != 'day', []
    sc = rk.reset(samples=samples, exposure=-0.45 if mode == 'golden' else -0.75 if mode == 'day' else 0.0)
    sc.render.resolution_x, sc.render.resolution_y = size
    if mode == 'day':
        # The prints want flat, saturated paint: AgX would bleach the pastels to white in full sun.
        sc.view_settings.view_transform = 'Standard'
        sc.view_settings.look = 'None'
        sc.view_settings.exposure = -0.5
    if mode == 'night':
        night_sky()
        rk.sun_light('Moon', (58, 0, -38), energy=0.5, color=hexrgb('#b9a6ff'), angle=3)
        return sc
    elev, compass = sun if mode == 'golden' else (52, compass_day(sun))
    rk.world_sky(sun_elevation=elev, sun_rotation=180 + compass, strength=0.14 if mode == 'golden' else 0.42, air=1.4,
                 dust=2.5 if mode == 'golden' else 0.8)
    warm = (1, .58, .34) if mode == 'golden' else (1, .95, .86)
    # Blender's sun shines along its local -Z: tilt it down by the elevation, then turn it to face the camera.
    sun_obj = rk.sun_light('Sun', (90 - elev, 0, 180 + compass), energy=2.6 if mode == 'golden' else 3.6, color=warm, angle=1.2)
    painted_sky(GOLDEN_SKY if mode == 'golden' else DAY_SKY, elev, compass, mode)
    return sc


# Sky gradients from the art direction, as (sine of elevation, colour): the GTA 6 sunset, and Florida day haze.
GOLDEN_SKY = [(0.0, '#FFE29A'), (0.035, '#FFB35C'), (0.09, '#FF7A8A'), (0.2, '#C04FA5'), (0.42, '#5B4BB7')]
DAY_SKY = [(0.0, '#DFF6FF'), (0.12, '#A9DEF6'), (0.4, '#7FD3F2'), (0.8, '#5BBDE8')]


def painted_sky(stops, elev, compass, mode):
    """Keep the physical sky for lighting, but let the camera (and anything glossy, like the bay) see a painted
    gradient with a hot sun disc and glow, the way the key art and the trailers frame it."""
    nt = bpy.context.scene.world.node_tree
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_WORLD')
    phys = out.inputs[0].links[0].from_node
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], col(hexrgb(stops[0][1]))
    els[1].position, els[1].color = stops[-1][0], col(hexrgb(stops[-1][1]))
    for pos, c in stops[1:-1]:
        e = els.new(pos)
        e.color = col(hexrgb(c))
    nt.links.new(sep.outputs['Z'], ramp.inputs[0])
    # The sun: direction from elevation and compass (compass 0 = straight ahead, +Y).
    e, a = math.radians(elev), math.radians(compass)
    sd = (-math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))
    dot = nt.nodes.new('ShaderNodeVectorMath')
    dot.operation = 'DOT_PRODUCT'
    nt.links.new(tc.outputs['Generated'], dot.inputs[0])
    dot.inputs[1].default_value = sd
    glow = nt.nodes.new('ShaderNodeMath')
    glow.operation = 'POWER'
    glow.use_clamp = True
    nt.links.new(dot.outputs['Value'], glow.inputs[0])
    glow.inputs[1].default_value = 60.0 if mode == 'golden' else 400.0
    disc = nt.nodes.new('ShaderNodeMath')
    disc.operation = 'GREATER_THAN'
    nt.links.new(dot.outputs['Value'], disc.inputs[0])
    disc.inputs[1].default_value = 0.99965
    sun_c = nt.nodes.new('ShaderNodeMix')
    sun_c.data_type = 'RGBA'
    sun_c.blend_type = 'ADD'
    nt.links.new(ramp.outputs['Color'], sun_c.inputs[6])
    sun_c.inputs[7].default_value = col(hexrgb('#FFD9A0' if mode == 'golden' else '#FFFFFF'))
    add = nt.nodes.new('ShaderNodeMath')
    add.operation = 'ADD'
    nt.links.new(glow.outputs[0], add.inputs[0])
    nt.links.new(disc.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], sun_c.inputs[0])
    bg = nt.nodes.new('ShaderNodeBackground')
    nt.links.new(sun_c.outputs[2], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.5 if mode == 'golden' else 1.2
    lp = nt.nodes.new('ShaderNodeLightPath')
    seen = nt.nodes.new('ShaderNodeMath')
    seen.operation = 'MAXIMUM'
    nt.links.new(lp.outputs['Is Camera Ray'], seen.inputs[0])
    nt.links.new(lp.outputs['Is Glossy Ray'], seen.inputs[1])
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(seen.outputs[0], mix.inputs[0])
    nt.links.new(phys.outputs[0], mix.inputs[1])
    nt.links.new(bg.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])


def compass_day(sun):
    return sun[1] + 140


def night_sky(ambient='#4a2a8a', strength=1.6, horizon='#8a3fc4', zenith='#21124f'):
    """What the camera sees is a violet gradient (magenta haze at the horizon, where the city glows); what lights the
    scene is a brighter, even violet, so shadows stay readable without lamps."""
    nt = bpy.context.scene.world.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = col(hexrgb(horizon))
    ramp.color_ramp.elements[1].position = 0.45
    ramp.color_ramp.elements[1].color = col(hexrgb(zenith))
    nt.links.new(sep.outputs['Z'], ramp.inputs[0])
    sky = nt.nodes.new('ShaderNodeBackground')
    nt.links.new(ramp.outputs['Color'], sky.inputs['Color'])
    sky.inputs['Strength'].default_value = 1.0
    amb = nt.nodes.new('ShaderNodeBackground')
    amb.inputs['Color'].default_value = col(hexrgb(ambient))
    amb.inputs['Strength'].default_value = strength
    lp = nt.nodes.new('ShaderNodeLightPath')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], mix.inputs[0])
    nt.links.new(amb.outputs[0], mix.inputs[1])
    nt.links.new(sky.outputs[0], mix.inputs[2])
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(mix.outputs[0], out.inputs[0])


def cam(loc, target, lens=35):
    cd = bpy.data.cameras.new('Camera')
    cd.lens = lens
    cd.sensor_fit = 'HORIZONTAL'
    cd.sensor_width = 36
    cd.clip_end = 3000
    c = bpy.data.objects.new('Camera', cd)
    bpy.context.collection.objects.link(c)
    c.location = loc
    d = Vector(target) - Vector(loc)
    c.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = c
    return c


# ---------------------------------------------------------------- materials
def matte(name, color, rough=0.85):
    return mat_plain(name, color, rough=rough, spec=0.3)


def stucco(name, color, dark=None):
    """Painted render (the deco hotels): soft mottling, rough, never shiny."""
    return mat_textured(name, color, dark or _shade(color, .82), scale=4, rough=0.9, bump=0.05)


def _shade(h, f):
    h = h.lstrip('#')
    return '#' + ''.join('%02x' % max(0, min(255, int(int(h[i:i + 2], 16) * f))) for i in (0, 2, 4))


def wet_asphalt(name='Asphalt'):
    """Dark road with puddles: the puddles are the only mirror in the picture, so the one sign shows twice."""
    m, nt, b = rk._mat(name)
    tc, n = rk._grunge(nt, scale=1.2, detail=6)
    r = rk._ramp(nt, n.outputs['Fac'], (0.0, 0, 0), (1.0, 1, 1), (0.58, 0.64))
    c = rk._ramp(nt, n.outputs['Fac'], hexrgb('#0d0c1c'), hexrgb('#1c1a33'), (0.3, 0.7))
    nt.links.new(c.outputs['Color'], b.inputs['Base Color'])
    inv = nt.nodes.new('ShaderNodeMath')
    inv.operation = 'MULTIPLY_ADD'
    inv.inputs[1].default_value = -0.78
    inv.inputs[2].default_value = 0.85
    nt.links.new(r.outputs['Color'], inv.inputs[0])
    nt.links.new(inv.outputs[0], b.inputs['Roughness'])
    n2 = nt.nodes.new('ShaderNodeTexNoise')
    n2.inputs['Scale'].default_value = 60
    nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
    rk._bump(nt, b, n2.outputs['Fac'], 0.06)
    if LOOK.day:
        b.inputs['Roughness'].default_value = 0.9
        for l in list(nt.links):
            if l.to_socket == b.inputs['Roughness']:
                nt.links.remove(l)
    return m


def water(name='Water'):
    return rk.mat_water(name, deep='#0a1d4a' if not LOOK.day else '#1a8fb0', rough=0.04 if not LOOK.day else 0.12, wave_scale=3.0, bump=0.25 if not LOOK.day else 0.5)


def corrugated(name, color, scale=24, axis='X'):
    """Ribbed sheet metal (containers, warehouse walls, roll-up doors)."""
    m, nt, b = rk._mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    w = nt.nodes.new('ShaderNodeTexWave')
    w.wave_type = 'BANDS'
    w.bands_direction = axis
    w.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
    g, n = rk._grunge(nt, scale=3)
    r = rk._ramp(nt, n.outputs['Fac'], hexrgb(color), hexrgb(_shade(color, .7)), (0.35, 0.8))
    nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.7
    b.inputs['Metallic'].default_value = 0.3
    rk._bump(nt, b, w.outputs['Fac'], 0.35)
    return m


def window_glow(name, color=AMBER, strength=2.5):
    """A lit window or doorway. By day it is dark glass."""
    if LOOK.mode == 'day':
        return mat_plain(name + '-day', '#3a5a7a', rough=0.12, spec=0.7)
    return mat_emit(name, color, strength * (0.45 if LOOK.mode == 'night' else 0.3))


# ---------------------------------------------------------------- neon
def neon(body, loc, size=0.5, rot=(90, 0, 0), font='tube', color='#ff2e93', strength=2.2, light=60, light_dist=0.9,
         spacing=1.05, tube=0.012, backing=None):
    """The one lit sign. Glyph outlines become glass tubes (pink core, hot centre), with a coloured area light in front
    so the sign lights its own wall and the wet ground. By day the tubes are unlit pale glass."""
    cu = bpy.data.curves.new(body, 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.space_character = spacing
    cu.font = bpy.data.fonts.load(FONTS[font], check_existing=True)
    o = bpy.data.objects.new(body, cu)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = [math.radians(a) for a in rot]
    for ob in bpy.context.view_layer.objects:
        ob.select_set(False)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target='CURVE')
    o = bpy.context.view_layer.objects.active
    o.data.dimensions = '2D'
    o.data.fill_mode = 'NONE'
    o.data.bevel_depth = tube
    o.data.bevel_resolution = 3
    if not LOOK.neon:
        o.data.materials.append(mat_plain('Neon-off', '#f3d6e2', rough=0.25, spec=0.5))
    else:
        o.data.materials.append(_neon_mat(color, strength * (1.6 if LOOK.mode == 'golden' else 1.0)))
    if backing is None and LOOK.day:
        # In sunlight a bare tube sign vanishes against the stucco: mount it on a dark board, as real signs are.
        bpy.context.view_layer.update()
        d = o.dimensions
        backing = (d.x + size * 0.7, d.y + size * 0.55, matte('Sign board', '#1b1a3a', 0.6))
    if backing:
        w, h, m = backing
        # Pull the backing towards the wall side of the sign (local -Z when the sign faces the camera).
        bk = box('Sign backing', (w, 0.04, h), (0, 0, 0), m, bev=0.01)
        bk.parent = o
        bk.rotation_euler = (math.radians(-90), 0, 0)
        bk.location = (0, -h / 2, -0.035)
    if LOOK.neon and light:
        if LOOK.mode == 'golden':
            light *= 0.4
        # The glow: light the wall behind and the street in front, the way a real sign does.
        fwd = o.matrix_world.to_3x3() @ Vector((0, 0, 1))
        p = Vector(loc) + fwd * light_dist
        L = rk.area_light('Neon light', tuple(p), size=(size * len(body) * 0.55, size * 0.9), energy=light,
                          color=hexrgb(color))
        L.rotation_euler = (-fwd).to_track_quat('-Z', 'Y').to_euler()
        L2 = rk.area_light('Neon wash', tuple(Vector(loc) - fwd * 0.05), size=(size * len(body) * 0.5, size * 0.6),
                           energy=light * 0.6, color=hexrgb(color))
        L2.rotation_euler = fwd.to_track_quat('-Z', 'Y').to_euler()
    return o


def _neon_mat(color, strength, core=None):
    m = bpy.data.materials.new('Neon')
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    # Hot pale core where the tube faces the camera, saturated pink at the edges.
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.45
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = col(tuple(min(1, c * 0.5 + 0.5) for c in hexrgb(color)))
    ramp.color_ramp.elements[1].color = col(hexrgb(color))
    ramp.color_ramp.elements[0].position = 0.02
    ramp.color_ramp.elements[1].position = 0.35
    nt.links.new(lw.outputs['Facing'], ramp.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Strength'].default_value = strength
    nt.links.new(ramp.outputs['Color'], e.inputs['Color'])
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], out.inputs[0])
    return m


# ---------------------------------------------------------------- props
def palm(loc, height=7.0, lean=8, seed=0, mat_trunk=None, mat_leaf=None):
    """A Washingtonia-ish palm: a tapered, slightly curved trunk and a head of arching fronds."""
    import random
    rnd = random.Random(seed)
    mt = mat_trunk or mat_textured('Palm trunk', *(('#3a2f3e', '#251f2c') if not LOOK.day else ('#9a7a62', '#6e5444')), scale=30, rough=0.95, bump=0.3)
    ml = mat_leaf or mat_plain('Palm leaf', '#1d3a3a' if not LOOK.day else '#3f9a5a', rough=0.7)
    x, y, z = loc
    segs, pts = 8, []
    ang = math.radians(lean)
    for i in range(segs + 1):
        t = i / segs
        pts.append(Vector((x + math.sin(ang) * height * t * t, y, z + height * t)))
    for i in range(segs):
        rod('Trunk', pts[i], pts[i + 1], 0.2 - 0.07 * i / segs, mt, verts=12, r2=0.2 - 0.07 * (i + 1) / segs)
    top = pts[-1]
    for k in range(14):
        a = k / 14 * math.tau + rnd.uniform(-.15, .15)
        droop = rnd.uniform(0.2, 0.9)
        L = rnd.uniform(1.8, 2.6)
        # Each frond: a narrow strip that arches out and down, with a leaflet fan suggested by width.
        verts, faces = [], []
        n = 10
        for i in range(n + 1):
            t = i / n
            r = L * t
            h = math.sin(t * math.pi * 0.7) * 0.6 - droop * t * t * 1.6
            wdt = 0.32 * math.sin(t * math.pi) + 0.02
            c = Vector((math.cos(a) * r, math.sin(a) * r, h))
            side = Vector((-math.sin(a), math.cos(a), 0)) * wdt
            verts += [tuple(top + c - side), tuple(top + c + Vector((0, 0, 0.06)) ), tuple(top + c + side)]
        for i in range(n):
            b0 = i * 3
            faces += [(b0, b0 + 3, b0 + 4, b0 + 1), (b0 + 1, b0 + 4, b0 + 5, b0 + 2)]
        mesh('Frond', verts, faces, ml, smooth=True)
    return top


def chrome(name='Chrome'):
    return mat_plain(name, '#b9bcd6', rough=0.25, metal=1.0)


def car(loc, rot=0, paint='#e8e4ee', name='Car'):
    """A low 80s wedge coupe: one profile, glass canopy, pop-up-headlight nose, wide wheels."""
    pm = mat_plain(name + ' paint', paint, rough=0.35, coat=0.6, spec=0.5)
    glass = mat_plain(name + ' glass', '#0b0e22', rough=0.08, spec=0.8)
    tyre = mat_plain('Tyre', '#0c0c10', rough=0.8)
    rim = chrome('Rim')
    L, Wd = 4.4, 1.9
    body = profile_extrude(name, [(-L / 2, 0.28), (L / 2, 0.28), (L / 2, 0.62), (L / 2 - 1.3, 0.92), (-L / 2 + 0.35, 1.02),
                                   (-L / 2, 0.9)], Wd, mat=pm, bev=0.03)
    body.location = (0, -Wd / 2, 0)
    cab = profile_extrude(name + ' canopy', [(L / 2 - 1.35, 0.9), (-L / 2 + 1.2, 1.0), (-L / 2 + 1.0, 1.0), (-0.95, 1.22),
                                              (0.15, 1.22)], Wd - 0.3, mat=glass, bev=0.02)
    cab.location = (0, -(Wd - 0.3) / 2, 0)
    side = box(name + ' strake', (L * 0.55, Wd + 0.02, 0.05), (-0.2, 0, 0.55), mat_plain('Strake', '#14122a', rough=.6))
    tl = box(name + ' tail', (0.04, Wd - 0.3, 0.1), (-L / 2 - 0.01, 0, 0.72), window_glow('Tail', '#ff3b5c', 3))
    parts = [body, cab, side, tl]
    for sx in (L / 2 - 0.85, -L / 2 + 0.85):
        for sy in (-Wd / 2 + 0.05, Wd / 2 - 0.05):
            t = cyl('Tyre', 0.34, 0.3, (sx, sy - 0.15 if sy < 0 else sy - 0.15, 0.34), tyre, rot=(-90, 0, 0), verts=32)
            t.location = (sx, sy - 0.15, 0.34) if sy < 0 else (sx, sy + 0.15, 0.34)
            t.rotation_euler = (math.radians(90), 0, 0)
            r = cyl('Rim', 0.22, 0.31, t.location, rim, verts=24)
            r.rotation_euler = (math.radians(90), 0, 0)
            parts += [t, r]
    root = rk.parent_all(name, parts)
    root.location = loc
    root.rotation_euler = (0, 0, math.radians(rot))
    return root


def crate(loc, s=(0.8, 0.8, 0.7), rot=0, m=None):
    m = m or rk.mat_wood('Crate wood', light='#6d5a49', dark='#3b2f27', scale=4, coat=0)
    return box('Crate', s, loc, m, bev=0.015, rot=(0, 0, rot))


def stars_plane(loc, size, count=180, seed=3, color=AMBER):
    """Far-off lit windows: tiny emissive squares on a dark plane (the skyline across the bay)."""
    import random
    rnd = random.Random(seed)
    if LOOK.day:
        return
    m = mat_emit('Far window', color, 1.6)
    for _ in range(count):
        x = loc[0] + rnd.uniform(-size[0] / 2, size[0] / 2)
        z = loc[2] + rnd.uniform(0, size[1]) * rnd.random()
        plane('w', (0.5, 0.7), (x, loc[1], z), m, rot=(90, 0, 0))


def skyline(y, x0, x1, base=0, seed=1, color='#141236', hmax=40, lit=0.06):
    """Flat silhouettes across the water, a few windows lit."""
    import random
    rnd = random.Random(seed)
    tone = {'night': '#2a1a5a', 'golden': '#6e5596', 'day': '#b4cbe0'}[LOOK.mode]
    m = matte('Skyline', tone, 1)
    # By sun the far city is pastel deco in the haze (flamingo, mint, peach, butter, sky), not one grey block.
    deco = [matte('Skyline ' + c, c, 1) for c in ('#e98fb0', '#7fcdbd', '#f0b483', '#e9d98a', '#8fbbe6', '#c7a9ee')] if LOOK.day else [m]
    wm = None if LOOK.mode == 'day' else mat_emit('Skyline window', AMBER, 1.4 if LOOK.mode == 'night' else 0.6)
    lit = lit if LOOK.mode == 'night' else lit * 0.4
    x = x0
    while x < x1:
        w = rnd.uniform(6, 16)
        h = rnd.uniform(8, hmax)
        box('Tower', (w, 4, h), (x + w / 2, y, base), rnd.choice(deco))
        if wm:
            for fz in range(int(h / 2.2)):
                for fx in range(int(w / 2.0)):
                    if rnd.random() < lit:
                        plane('lw', (0.9, 1.0), (x + 1 + fx * 2.0, y - 2.05, base + 1.2 + fz * 2.2), wm, rot=(90, 0, 0))
        x += w + rnd.uniform(0, 3)


def moon(loc, r=6):
    if LOOK.day:
        return
    sphere('Moon', r, loc, mat_emit('Moon', '#e9e6ff', 2.0))


# ---------------------------------------------------------------- people
def person(npc, loc, height=1.78, pose='hips', flip=False, shade=1.0):
    """Stand one of the NPCs (a cut-out baked from the character rig, assets/vice/npc-poses/) at a spot in the scene.
    The figure is composited after the render, sized and placed by projecting its feet and head through the camera,
    tinted to the scene's light, with a soft contact shadow."""
    LOOK.people.append((npc, pose, tuple(loc), height, flip, shade))


def _project(p):
    from bpy_extras.object_utils import world_to_camera_view
    sc = bpy.context.scene
    co = world_to_camera_view(sc, sc.camera, Vector(p))
    k = sc.render.resolution_percentage / 100
    w, h = sc.render.resolution_x * k, sc.render.resolution_y * k
    return co.x * w, (1 - co.y) * h, co.z


def _composite_people(im):
    from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
    tint = {'golden': (1.0, .86, .74), 'day': (1.02, 1.0, .97), 'night': (.78, .62, .92)}[LOOK.mode]
    base = im.convert('RGBA')
    # Far figures first, so nearer ones overlap them.
    order = sorted(LOOK.people, key=lambda p: -_project(p[2])[2])
    for npc, pose, loc, height, flip, shade in order:
        f = os.path.join(NPC_POSES, '%s-%s.png' % (npc, pose))
        if not os.path.exists(f):
            print('MISSING PERSON', f)
            continue
        fx, fy, depth = _project(loc)
        hx, hy, _ = _project((loc[0], loc[1], loc[2] + height))
        if depth <= 0:
            continue
        cut = Image.open(f).convert('RGBA')
        bbox = cut.getchannel('A').getbbox()
        cut = cut.crop(bbox)
        ph = max(4, int(fy - hy))
        pw = max(2, int(cut.width * ph / cut.height))
        cut = cut.resize((pw, ph), Image.LANCZOS)
        if flip:
            cut = cut.transpose(Image.FLIP_LEFT_RIGHT)
        r, g, b, a = cut.split()
        k = shade
        r = r.point(lambda v: min(255, int(v * tint[0] * k)))
        g = g.point(lambda v: min(255, int(v * tint[1] * k)))
        b = b.point(lambda v: min(255, int(v * tint[2] * k)))
        cut = Image.merge('RGBA', (r, g, b, a))
        sh = Image.new('L', base.size, 0)
        ImageDraw.Draw(sh).ellipse((fx - pw * .55, fy - ph * .025, fx + pw * .55, fy + ph * .025), fill=150)
        sh = sh.filter(ImageFilter.GaussianBlur(max(1, ph * .02)))
        base = Image.composite(Image.new('RGBA', base.size, (20, 10, 40, 255)), base, sh)
        base.alpha_composite(cut, (int(fx - pw / 2), int(fy - ph)))
    return base.convert('RGB')


# ---------------------------------------------------------------- output
def _horizon_row():
    sc = bpy.context.scene
    c = sc.camera.location
    fwd = sc.camera.matrix_world.to_3x3() @ Vector((0, 0, -1))
    fwd.z = 0
    fwd.normalize()
    return _project(tuple(Vector(c) + fwd * 2000))[1]


def grade(im, horizon):
    """The GTA 6 grade: lilac in the shadows, warm washed highlights, humid haze sitting on the horizon, bloom on
    anything bright, a little film grain."""
    import numpy as np
    from PIL import Image
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    lum = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    lilac = np.array(hexrgb_s('#6a55b0'))
    t = np.clip((0.42 - lum) / 0.42, 0, 1)[..., None] * {'golden': 0.3, 'day': 0.08, 'night': 0.2}[LOOK.mode]
    a = a * (1 - t) + lilac * t
    warm = np.array(hexrgb_s('#fff0dc' if LOOK.mode == 'day' else '#ffd9b0' if LOOK.mode == 'golden' else '#ffc2e8'))
    hi = np.clip((lum - 0.6) / 0.4, 0, 1)[..., None] * (0.18 if LOOK.mode == 'golden' else 0.1 if LOOK.mode == 'day' else 0.3)
    a = a * (1 - hi) + warm * hi
    h, w = lum.shape
    rows = np.arange(h, dtype=np.float32)[:, None]
    haze_c = np.array(hexrgb_s({'golden': '#ffc6a0', 'day': '#eaf6ff', 'night': '#b25ad8'}[LOOK.mode]))
    band = np.exp(-((rows - horizon) / (h * 0.12)) ** 2) * {'golden': 0.22, 'day': 0.3, 'night': 0.25}[LOOK.mode]
    a = a * (1 - band[..., None]) + haze_c * band[..., None]
    # Hot, saturated colour: push chroma away from grey.
    g0 = (a @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
    a = g0 + (a - g0) * {'golden': 1.35, 'day': 1.5, 'night': 1.2}[LOOK.mode]
    a = np.clip(a, 0, 1)
    img = Image.fromarray((a * 255).astype(np.uint8))
    img = rk.add_bloom(img, amount=0.5 if LOOK.mode == 'night' else 0.32, threshold=185, radius=16)
    g = np.asarray(img).astype(np.float32)
    rng = np.random.default_rng(7)
    g += rng.normal(0, 3.2, g.shape[:2])[..., None]
    return Image.fromarray(np.clip(g, 0, 255).astype(np.uint8))


def hexrgb_s(hx):
    hx = hx.lstrip('#')
    return [int(hx[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def render(path_png, bloom=True, paint=False):
    sc = bpy.context.scene
    tmp = path_png + '.raw.png'
    sc.render.filepath = tmp
    horizon = _horizon_row()
    bpy.ops.render.render(write_still=True)
    from PIL import Image
    im = Image.open(tmp).convert('RGB')
    os.remove(tmp)
    im = _composite_people(im)
    im = grade(im, horizon)
    if paint:
        im = paint_print(im)
    return im


def paint_print(im):
    """The morning-after illustration: the render flattened into painted cel shading with clean ink lines, in the
    sunwashed pastel of the GTA key art (soft colour steps, never the four-ink cut-out of the old version)."""
    import numpy as np
    from PIL import Image, ImageFilter
    sm = im.filter(ImageFilter.MedianFilter(3 if QUICK else 7)).filter(ImageFilter.SMOOTH_MORE)
    q = sm.quantize(colors=24, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    q = q.filter(ImageFilter.ModeFilter(5))
    a = np.asarray(q).astype(np.float32) / 255
    # Lift towards pastel: a touch of paper white in everything, more in the darks.
    paper = np.array(hexrgb_s('#fff6ec'))
    a = a * 0.94 + paper * 0.06
    lum = np.asarray(sm.convert('L')).astype(np.float32) / 255
    gy, gx = np.gradient(lum)
    g = np.hypot(gx, gy)
    edge = g > np.quantile(g, 0.93)
    ink = np.array(hexrgb_s('#2a2150'))
    a[edge] = a[edge] * 0.25 + ink * 0.75
    out = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return out.filter(ImageFilter.SMOOTH)


def save(im, path, quality=86):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if path.endswith('.jpg'):
        im.convert('RGB').save(path, quality=quality, optimize=True, progressive=True)
    else:
        im.save(path, optimize=True)
    print('WROTE', os.path.relpath(path, ROOT), im.size)
