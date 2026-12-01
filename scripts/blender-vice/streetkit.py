"""Vice City night kit for the street-level scenes, on top of scripts/blender-rooms/roomkit.py.

The look ("The night is the business. Only what's lit, glows"):
  * matte indigo everywhere: the world light is midnight indigo and the moon is a dim lavender fill;
  * ONE lit neon sign per scene, in tube pink; any other sign is unlit glass ("off is a state");
  * cyan only for something that is on and working (a fridge glow, an ice machine), amber only for warm
    working light that means money changing hands (a cafecito window, a lit bay);
  * no grids, no sunsets, no chrome gradients.

Camera and format are the Blender rooms' (1.4 m eye height, 30 mm lens, horizon at y 440): characters stand about
4.7 m from the camera with their feet near y 920, a facade 8.6 m away meets the ground at y 700.
"""
import math, os, random, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'blender-rooms'))
from roomkit import *          # noqa: F401,F403
import roomkit
import bpy

CAM_H, HORIZON, LENS = 1.4, 440, 30
FONT_DIR = os.path.join(roomkit.ROOT, 'assets', 'fonts', 'vice')
roomkit.FONTS.update({
    'tube': os.path.join(FONT_DIR, 'ViceJosefinLight.ttf'),
    'tube-script': os.path.join(FONT_DIR, 'ViceBodoniItalic.ttf'),
    'caps': os.path.join(FONT_DIR, 'ViceJosefinSemi.ttf'),
    'deco': os.path.join(FONT_DIR, 'ViceBodoniSemi.ttf'),
    'mono': os.path.join(FONT_DIR, 'ViceMono.ttf'),
})

PINK = '#FF5FA8'
CYAN = '#5CF2FF'
AMBER = '#FFC872'
MIDNIGHT = '#15123A'
LAVENDER = '#8E89B8'


# ---------------------------------------------------------------- scene
def night(samples=80, exposure=0.0, world=1.6, moon=0.5):
    sc = reset(samples=samples, exposure=exposure)
    world_color(hexrgb('#2C2563'), world)
    sun_light('Moon', (-58, 0, -32), moon, hexrgb('#A9A4D8'), 1.5)
    camera(CAM_H, HORIZON, LENS)
    return sc


def street_glow(x=-3.0, y=2.5, energy=600, color='#bdb8ff'):
    """An unseen street lamp behind the camera: a soft lavender pool on the ground where the characters stand."""
    return spot_light('Street glow', (x, y, 6.0), energy, hexrgb(color), 70, 1.0, rot=(35, 0, 0), radius=0.4)


def sky_backdrop(y=60, width=160, height=60, top='#0A0F2E', bottom='#2A2258'):
    """A far plane with a soft indigo gradient (no sunset, no stars) behind anything open to the sky."""
    m = bpy.data.materials.new('sky')
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.42
    ramp.color_ramp.elements[0].color = col(hexrgb(bottom))
    ramp.color_ramp.elements[1].position = 0.75
    ramp.color_ramp.elements[1].color = col(hexrgb(top))
    nt.links.new(sep.outputs['Y'], ramp.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Strength'].default_value = 1.0
    nt.links.new(ramp.outputs['Color'], e.inputs['Color'])
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs[0])
    p = wall_plane('Sky', width, height, y, m, z0=-height * 0.25)
    p.visible_diffuse = False
    p.visible_glossy = True
    p.visible_shadow = False
    return p


# ---------------------------------------------------------------- materials
def mat_neon(color=PINK, strength=22):
    return mat_emit('neon-' + color, color, strength)


def mat_tube_off(color=PINK):
    """Unlit neon: dusty tinted glass."""
    c = hexrgb(color)
    dull = tuple(0.18 + 0.25 * v for v in c)
    return mat_plain('tube-off-' + color, dull, rough=0.25, coat=0.6, spec=0.6)


def mat_wet(name, c1, c2, scale=1.2, puddles=0.45, bump=0.12):
    """Concrete or asphalt with puddles: roughness falls to near-mirror in the low patches, so neon reflects."""
    m, nt, b = roomkit._mat(name)
    tc, n = roomkit._grunge(nt, scale * 6)
    r = roomkit._ramp(nt, n.outputs['Fac'], hexrgb(c1), hexrgb(c2), (0.3, 0.75))
    big = nt.nodes.new('ShaderNodeTexNoise')
    big.inputs['Scale'].default_value = scale
    big.inputs['Detail'].default_value = 4
    nt.links.new(tc.outputs['Object'], big.inputs['Vector'])
    rr = nt.nodes.new('ShaderNodeValToRGB')
    rr.color_ramp.elements[0].position = puddles
    rr.color_ramp.elements[0].color = (0.04, 0.04, 0.04, 1)
    rr.color_ramp.elements[1].position = puddles + 0.06
    rr.color_ramp.elements[1].color = (0.82, 0.82, 0.82, 1)
    nt.links.new(big.outputs['Fac'], rr.inputs[0])
    nt.links.new(rr.outputs['Color'], b.inputs['Roughness'])
    # puddles are darker (wet)
    mx = nt.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    mx.blend_type = 'MULTIPLY'
    nt.links.new(rr.outputs['Color'], mx.inputs['Factor'])
    mx.inputs['B'].default_value = (1, 1, 1, 1)
    nt.links.new(r.outputs['Color'], mx.inputs['A'])
    dk = nt.nodes.new('ShaderNodeMix')
    dk.data_type = 'RGBA'
    dk.inputs['Factor'].default_value = 0.0
    inv = nt.nodes.new('ShaderNodeInvert')
    nt.links.new(rr.outputs['Color'], inv.inputs['Color'])
    mul = nt.nodes.new('ShaderNodeMix')
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    nt.links.new(inv.outputs['Color'], mul.inputs['Factor'])
    nt.links.new(r.outputs['Color'], mul.inputs['A'])
    mul.inputs['B'].default_value = (0.45, 0.45, 0.5, 1)
    nt.links.new(mul.outputs['Result'], b.inputs['Base Color'])
    if bump:
        n2 = nt.nodes.new('ShaderNodeTexNoise')
        n2.inputs['Scale'].default_value = scale * 60
        nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
        roomkit._bump(nt, b, n2.outputs['Fac'], bump)
    return m


def mat_stucco(name, c1, c2=None):
    c2 = c2 or c1
    return mat_textured(name, c1, c2, scale=2.2, rough=0.85, bump=0.18, contrast=(0.2, 0.9))


def mat_corrugated(name, color, dark=None, pitch=0.076, axis='X', rough=0.5, metal=0.55):
    """Corrugated sheet metal (roll doors, warehouse walls): sine ridges as bump and a faint stripe in colour."""
    m, nt, b = roomkit._mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    w = nt.nodes.new('ShaderNodeTexWave')
    w.wave_type = 'BANDS'
    w.bands_direction = axis
    w.wave_profile = 'SIN'
    w.inputs['Scale'].default_value = 0.6283 / pitch   # Blender's bands repeat every 2*pi/10 units at scale 1
    w.inputs['Distortion'].default_value = 0
    nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
    grime_tc, gn = roomkit._grunge(nt, 1.6)
    r = roomkit._ramp(nt, gn.outputs['Fac'], hexrgb(dark or color), hexrgb(color), (0.3, 0.8))
    mx = nt.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    mx.blend_type = 'MULTIPLY'
    mx.inputs['Factor'].default_value = 0.25
    nt.links.new(r.outputs['Color'], mx.inputs['A'])
    nt.links.new(w.outputs['Color'], mx.inputs['B'])
    nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    roomkit._bump(nt, b, w.outputs['Fac'], 0.6, 0.02)
    return m


def mat_brick(name, c1='#6e4a44', c2='#5a3b37', mortar='#3a3236'):
    return mat_tiles(name, c1, c2, mortar, size=0.215, row=0.065, offset=0.5, rough=0.85, coat=0, bump=0.35,
                     mottle=8, vertical=True, mortar=0.01)


# ---------------------------------------------------------------- neon
def neon_text(name, body, loc, size=0.4, color=PINK, font='tube', lit=True, tube=0.011, strength=22,
              light=90, light_dist=0.5, spacing=1.05, mount=True, align='CENTER', rot=(90, 0, 0)):
    """Neon letters: bevelled glyph outlines in emission, a dark raceway behind, and a coloured light that
    throws the glow onto the wall. Unlit (lit=False) gives dusty tubes and no light."""
    mat = mat_neon(color, strength) if lit else mat_tube_off(color)
    t = text(name, body, loc, size, mat, font, extrude=0.0, align=align, rot=rot, spacing=spacing, bev=tube)
    t.data.fill_mode = 'BOTH'
    objs = [t]
    if mount:
        bpy.context.view_layer.update()
        dims = t.dimensions
        w = max(dims.x, 0.2) + size * 0.2
        rw = box(name + ' raceway', (w, 0.04, size * 0.16), (loc[0] if align == 'CENTER' else loc[0] + dims.x / 2, loc[1] + 0.05, loc[2] - size * 0.08),
                 mat_plain('raceway', '#1b1836', rough=0.6), bev=0.01)
        objs.append(rw)
    if lit and light:
        c = hexrgb(color)
        pl = point_light(name + ' glow', (loc[0], loc[1] - light_dist, loc[2]), light, c, radius=max(0.3, size))
        objs.append(pl)
    return objs


def neon_path(name, pts, loc, color=PINK, lit=True, tube=0.012, strength=22, closed=False, light=0):
    """A bent tube through 2D points (x, z) on a wall facing the camera at loc."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = tube
    cu.bevel_resolution = 4
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for i, (x, z) in enumerate(pts):
        sp.points[i].co = (x, 0, z, 1)
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.data.materials.append(mat_neon(color, strength) if lit else mat_tube_off(color))
    objs = [o]
    if lit and light:
        xs = [p[0] for p in pts]
        zs = [p[1] for p in pts]
        objs.append(point_light(name + ' glow', (loc[0] + sum(xs) / len(xs), loc[1] - 0.5, loc[2] + sum(zs) / len(zs)), light, hexrgb(color), 0.4))
    return objs


def painted_text(name, body, loc, size=0.25, color='#d9cdb5', font='caps', spacing=1.1, align='CENTER'):
    """Sign-painter letters on a wall: flat, matte, slightly faded."""
    return text(name, body, loc, size, mat_plain('paint-' + color, color, rough=0.9), font, extrude=0.002, align=align, spacing=spacing)


# ---------------------------------------------------------------- dressing
def palm(name, x, y, h=7.0, lean=(0.5, 0.0), seed=1, fronds=11, dark=True, scale=1.0):
    """A Florida palm: a curving ringed trunk and drooping fronds with saw-tooth leaflets (reads as a silhouette)."""
    random.seed(seed)
    trunk = mat_textured('palm-trunk', '#3a3346', '#2a2436', scale=30, rough=0.9, bump=0.5) if dark else \
        mat_textured('palm-trunk-l', '#7d6a58', '#5b4a3c', scale=30, rough=0.9, bump=0.5)
    leaf = mat_textured('palm-leaf', '#1f2a3a', '#182233', scale=8, rough=0.75, bump=0.2, sheen=0.3) if dark else \
        mat_textured('palm-leaf-l', '#3d5a3a', '#2b4430', scale=8, rough=0.75, bump=0.2, sheen=0.3)
    objs = []
    n = 10
    pts = []
    for i in range(n + 1):
        t = i / n
        pts.append((x + lean[0] * t * t, y + lean[1] * t * t, h * t))
    for i in range(n):
        r0 = (0.2 - 0.07 * i / n) * max(scale, 0.45)
        objs.append(rod(f'{name} trunk {i}', pts[i], pts[i + 1], r0, trunk, verts=14, r2=r0 - 0.007))
        objs.append(cyl(f'{name} ring {i}', r0 + 0.012, 0.03, pts[i], mat_plain('palm-ring', '#231e2e', rough=0.9), verts=14))
    top = pts[-1]
    objs.append(sphere(f'{name} crown', 0.28 * scale, top, trunk, scale=(1, 1, 1.3)))
    for k in range(fronds):
        a = k * 2 * math.pi / fronds + random.uniform(-0.2, 0.2)
        up = random.uniform(-0.15, 0.55)
        L = random.uniform(2.0, 2.7) * scale
        dx, dy = math.cos(a), math.sin(a)
        verts, faces = [], []
        steps = 14
        for i in range(steps + 1):
            t = i / steps
            cx = top[0] + dx * L * t
            cy = top[1] + dy * L * t
            cz = top[2] + L * (up * t - 0.75 * t * t)
            w = 0.42 * scale * math.sin(math.pi * min(1.0, t * 1.15)) * (1.0 if i % 2 == 0 else 0.35) + 0.01
            # side vector perpendicular to the frond in the horizontal plane, tipped a little
            sx, sy = -dy, dx
            verts += [(cx + sx * w, cy + sy * w, cz - 0.12 * w), (cx, cy, cz + 0.05), (cx - sx * w, cy - sy * w, cz - 0.12 * w)]
            if i:
                b0 = (i - 1) * 3
                b1 = i * 3
                faces += [(b0, b0 + 1, b1 + 1, b1), (b0 + 1, b0 + 2, b1 + 2, b1 + 1)]
        objs.append(mesh(f'{name} frond {k}', verts, faces, leaf, smooth=True))
    return objs


def streetlight(name, x, y, h=6.5, arm=1.4, energy=900, color='#d8d6ff', lit=True, facing=1):
    """Cobra-head street lamp. Lit ones are a cool lavender-white, never orange."""
    pole = mat_plain('lamp-pole', '#3b3a4a', metal=0.7, rough=0.45)
    objs = [cyl(f'{name} pole', 0.09, h, (x, y, 0), pole, r2=0.06, verts=20),
            rod(f'{name} arm', (x, y, h - 0.1), (x + arm * facing, y, h + 0.15), 0.04, pole),
            box(f'{name} head', (0.65, 0.3, 0.14), (x + arm * facing, y, h + 0.04), pole, bev=0.04)]
    if lit:
        objs.append(box(f'{name} lens', (0.5, 0.22, 0.01), (x + arm * facing, y, h + 0.03), mat_emit('lamp-lens', color, 8)))
        objs.append(spot_light(f'{name} light', (x + arm * facing, y, h - 0.05), energy, hexrgb(color), 95, 0.9, rot=(0, 0, 0), radius=0.15))
    return objs


def car(name, x, y, color='#5a5f86', length=4.7, facing=1, chrome=True, lights=False):
    """A boxy mid-80s two-door, side-on to the camera (along X)."""
    paint = mat_plain(f'{name}-paint', color, rough=0.32, coat=0.8, metal=0.25)
    glass = mat_plain(f'{name}-glass', '#0f1022', rough=0.05, coat=1.0, spec=0.8)
    tyre = mat_plain('tyre', '#121216', rough=0.75)
    rim = mat_plain('rim', '#9a9cb0', metal=1, rough=0.3)
    trim = mat_plain('car-trim', '#1a1a20', rough=0.5)
    L, W = length, 1.78
    objs = [box(f'{name} body', (L, W, 0.62), (x, y, 0.3), paint, bev=0.06),
            box(f'{name} bumper f', (0.12, W + 0.04, 0.16), (x + facing * L / 2, y, 0.32), trim, bev=0.03),
            box(f'{name} bumper r', (0.12, W + 0.04, 0.16), (x - facing * L / 2, y, 0.32), trim, bev=0.03),
            box(f'{name} strip', (L * 0.98, W + 0.01, 0.04), (x, y, 0.58), trim)]
    # cabin: a trapezoid profile extruded across the car
    cx0 = x - facing * L * 0.28
    cx1 = x + facing * L * 0.12
    prof = [(cx0 - facing * 0.25, 0.92), (cx1 + facing * 0.45, 0.92), (cx1, 1.38), (cx0 + facing * 0.05, 1.38)]
    if facing < 0:
        prof = prof[::-1]
    objs.append(profile_extrude(f'{name} cabin', [(p[0], p[1]) for p in prof], W - 0.12, (0, y - (W - 0.12) / 2, 0), paint, bev=0.02))
    gl = [(cx0 - facing * 0.15, 0.97), (cx1 + facing * 0.36, 0.97), (cx1 - facing * 0.02, 1.33), (cx0 + facing * 0.08, 1.33)]
    if facing < 0:
        gl = gl[::-1]
    objs.append(profile_extrude(f'{name} windows', gl, W - 0.08, (0, y - (W - 0.08) / 2, 0), glass))
    objs.append(box(f'{name} pillar', (0.07, W - 0.06, 0.38), (x - facing * L * 0.05, y, 0.96), paint))
    for wx in (x + facing * L * 0.31, x - facing * L * 0.3):
        objs.append(cyl(f'{name} tyre {wx:.1f}', 0.33, W - 0.1, (wx, y - (W - 0.1) / 2, 0.33), tyre, rot=(-90, 0, 0), verts=40))
        objs.append(cyl(f'{name} rim {wx:.1f}', 0.2, 0.02, (wx, y - W / 2 + 0.03, 0.33), rim, rot=(90, 0, 0), verts=32))
    if lights:
        objs.append(box(f'{name} headlight', (0.04, 0.4, 0.12), (x + facing * (L / 2 + 0.02), y - 0.55, 0.62), mat_emit('headlamp', '#e9e8ff', 4)))
    objs.append(box(f'{name} taillight', (0.04, 0.4, 0.1), (x - facing * (L / 2 + 0.02), y - 0.55, 0.64), mat_plain('tail', '#5a1424', rough=0.3, coat=1)))
    return objs


def crate(name, x, y, z=0.0, s=(1.0, 0.8, 0.7), rot=0, mat=None):
    wood = mat or mat_planks('crate-wood', '#8a6a4a', '#6e5238', '#2c2018', plank=(3.0, 0.14), rough=0.8, coat=0)
    objs = [box(name, s, (x, y, z), wood, bev=0.01, rot=(0, 0, rot))]
    frame = mat_plain('crate-frame', '#5a4430', rough=0.85)
    for dz in (0.0, s[2] - 0.06):
        objs.append(box(name + f' band {dz:.2f}', (s[0] + 0.02, s[1] + 0.02, 0.06), (x, y, z + dz), frame, bev=0.005, rot=(0, 0, rot)))
    return objs


def pallet(name, x, y, z=0.0, w=1.2, d=1.0):
    wood = mat_plain('pallet-wood', '#6f5a44', rough=0.9)
    objs = []
    for i in range(7):
        objs.append(box(f'{name} top {i}', (w, 0.1, 0.02), (x, y - d / 2 + 0.05 + i * (d - 0.1) / 6, z + 0.12), wood))
    for sx in (-w / 2 + 0.05, 0, w / 2 - 0.05):
        objs.append(box(f'{name} block {sx:.2f}', (0.1, d, 0.1), (x + sx, y, z + 0.02), wood))
    return objs


def drum(name, x, y, color='#3a4f7a', z=0.0):
    m = mat_textured(f'drum-{color}', color, '#1d1a2a', scale=4, rough=0.55, metal=0.6, bump=0.1, contrast=(0.55, 1.0))
    objs = [cyl(name, 0.29, 0.88, (x, y, z), m, verts=40)]
    for dz in (0.29, 0.59):
        objs.append(cyl(f'{name} rib {dz}', 0.298, 0.025, (x, y, z + dz), m, verts=40))
    objs.append(cyl(f'{name} lid', 0.285, 0.01, (x, y, z + 0.88), mat_plain('drum-lid', '#24222e', metal=0.6, rough=0.4), verts=40))
    return objs


def tyre_stack(name, x, y, n=4):
    t = mat_textured('tyre-rubber', '#1b1a20', '#121116', scale=40, rough=0.75, bump=0.3)
    objs = []
    for i in range(n):
        o = cyl(f'{name} {i}', 0.34, 0.22, (x + random.uniform(-0.04, 0.04), y, i * 0.23), t, verts=40, bev=0.06)
        objs.append(o)
        objs.append(cyl(f'{name} hole {i}', 0.2, 0.225, (x, y, i * 0.23), mat_plain('tyre-in', '#060608', rough=1), verts=32))
    return objs


def barred_window(name, x, y, z0, w, h, inner='#221d3d', glow=None, glow_strength=1.5, bars=True):
    frame = mat_plain('win-frame', '#2a2742', rough=0.5, metal=0.3)
    objs = frame_box(f'{name} frame', x, y - 0.02, z0, w, h, 0.06, frame)
    back = mat_emit(f'{name}-in', glow, glow_strength) if glow else mat_plain(f'{name}-in', inner, rough=0.8)
    objs.append(box(f'{name} inside', (w, 0.01, h), (x, y - 0.005, z0), back))
    objs.append(box(f'{name} glass', (w, 0.01, h), (x, y - 0.06, z0), mat_plain('win-glass', '#20203a', rough=0.03, coat=1, alpha=0.25)))
    if bars:
        n = max(3, int(w / 0.12))
        for i in range(n + 1):
            objs.append(cyl(f'{name} bar {i}', 0.01, h, (x - w / 2 + i * w / n, y - 0.1, z0), frame, verts=8))
        for dz in (0.05, h - 0.05):
            objs.append(box(f'{name} rail {dz:.2f}', (w, 0.03, 0.03), (x, y - 0.1, z0 + dz), frame))
    if glow:
        objs.append(area_light(f'{name} spill', (x, y - 0.4, z0 + h / 2), (w, h), 25 * glow_strength, hexrgb(glow), rot=(-90, 0, 0)))
    return objs


def frame_box(name, x, y, z0, w, h, t=0.08, mat=None, depth=0.12, sill=True):
    """An open frame (jambs, head and sill) around an opening of w x h whose bottom is at z0."""
    objs = [box(f'{name} L', (t, depth, h + t), (x - w / 2 - t / 2, y, z0 - (t if sill else 0)), mat),
            box(f'{name} R', (t, depth, h + t), (x + w / 2 + t / 2, y, z0 - (t if sill else 0)), mat),
            box(f'{name} head', (w + 2 * t, depth, t), (x, y, z0 + h), mat)]
    if sill:
        objs.append(box(f'{name} sill', (w + 2 * t, depth + 0.04, t), (x, y - 0.02, z0 - t), mat))
    return objs


def facade(name, y, x0, x1, height, openings, mat, thick=0.35):
    """A wall facing the camera from x0 to x1 whose front face sits at depth y, with rectangular holes.
    openings: [(centre x, bottom z, width, height)]. Built from solid boxes around the holes."""
    edges = sorted({x0, x1, *[o[0] - o[2] / 2 for o in openings], *[o[0] + o[2] / 2 for o in openings]})
    objs = []
    for a, b in zip(edges, edges[1:]):
        if b - a < 1e-4:
            continue
        mid = (a + b) / 2
        holes = sorted((o[1], o[1] + o[3]) for o in openings if o[0] - o[2] / 2 <= mid <= o[0] + o[2] / 2)
        z = 0.0
        for h0, h1 in holes + [(height, height)]:
            if h0 - z > 1e-4:
                objs.append(box(f'{name} {a:.2f} {z:.2f}', (b - a, thick, h0 - z), (mid, y + thick / 2, z), mat))
            z = max(z, h1)
    return objs


def roll_door(name, x, y, w, h, open_to=0.0, color='#5e6080', dark=None):
    """A corrugated roll-up door in its frame; open_to = height of the door's bottom edge (0 = shut)."""
    frame = mat_plain('door-frame', '#2c2a3e', metal=0.5, rough=0.5)
    sheet = mat_corrugated(f'roll-{color}', color, dark or color, pitch=0.09, axis='Z', rough=0.45, metal=0.35)
    objs = [box(f'{name} jamb L', (0.12, 0.2, h), (x - w / 2 - 0.06, y - 0.05, 0), frame),
            box(f'{name} jamb R', (0.12, 0.2, h), (x + w / 2 + 0.06, y - 0.05, 0), frame),
            box(f'{name} head', (w + 0.36, 0.3, 0.22), (x, y + 0.05, h), frame, bev=0.02)]
    if open_to < h - 0.05:
        objs.append(box(f'{name} sheet', (w, 0.04, h - open_to), (x, y, open_to), sheet))
        objs.append(box(f'{name} bottom bar', (w, 0.07, 0.06), (x, y - 0.01, open_to), frame))
    return objs


def wall_lamp(name, x, y, z, lit=False, color='#e8e4ff', energy=120):
    metal = mat_plain('wall-lamp', '#262436', metal=0.6, rough=0.4)
    objs = [box(f'{name} plate', (0.12, 0.03, 0.18), (x, y - 0.015, z - 0.09), metal),
            rod(f'{name} neck', (x, y - 0.03, z), (x, y - 0.35, z + 0.12), 0.015, metal),
            cyl(f'{name} shade', 0.16, 0.12, (x, y - 0.42, z + 0.02), metal, r2=0.05, verts=24)]
    if lit:
        objs.append(cyl(f'{name} bulb', 0.06, 0.02, (x, y - 0.42, z + 0.015), mat_emit('bulb-' + color, color, 12), verts=16))
        objs.append(spot_light(f'{name} light', (x, y - 0.42, z), energy, hexrgb(color), 80, 0.8, radius=0.05))
    return objs


def bare_bulb(name, x, y, z, color='#ffd9a0', energy=60, cord=0.6):
    objs = [cyl(f'{name} cord', 0.005, cord, (x, y, z), mat_plain('cord', '#111', rough=0.6), verts=6),
            sphere(f'{name} bulb', 0.05, (x, y, z - 0.03), mat_emit('bulb-' + color, color, 18))]
    objs.append(point_light(f'{name} light', (x, y, z - 0.08), energy, hexrgb(color), 0.05))
    return objs


# ---------------------------------------------------------------- revised direction (GTA 6 references)
# /mnt/project-files/vice-city-art-audit/art-direction.md: streets are mostly sun-faded day or golden hour with humid
# haze and lilac shadows; docks, motels and garages run rust and sodium orange at dusk; night is loud with several warm
# neon signs (red, magenta, amber) and cyan only as an accent, wet reflections and violet haze. Every frame is dressed.
SKY_DAY = [(0.0, '#DFF6FF'), (0.35, '#BFE8F8'), (1.0, '#7FD3F2')]
SKY_SUNSET = [(0.0, '#FFE29A'), (0.12, '#FFB35C'), (0.3, '#FF7A8A'), (0.55, '#C04FA5'), (1.0, '#5B4BB7')]
SKY_DUSK = [(0.0, '#FFC48A'), (0.18, '#F49AA6'), (0.45, '#B27CC4'), (1.0, '#5B4BB7')]
SKY_NIGHT = [(0.0, '#7B2CBF'), (0.3, '#4A1F8A'), (1.0, '#2A1660')]
RED, MAGENTA, NEON_AMBER, GOLD, NEON_CYAN, SODIUM = '#FF3B5C', '#FF2E93', '#FFB347', '#FFC857', '#22E4FF', '#FF9D4D'


def sky_gradient(stops, y=60, width=200, height=70, strength=1.0, horizon_z=0.0, span=1.0):
    """Far emissive plane with a multi-stop vertical gradient; position 0 is the horizon (eye level), 1 the top."""
    m = bpy.data.materials.new('sky-grad')
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    # object z runs -height/2..height/2 around the plane centre; map eye level..top of view to 0..1
    z0 = CAM_H - (horizon_z + height * 0.35)          # local Y of eye level on the plane
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = z0
    mr.inputs['From Max'].default_value = z0 + span * HORIZON * y / 1600.0
    nt.links.new(sep.outputs['Y'], mr.inputs['Value'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], col(hexrgb(stops[0][1]))
    els[1].position, els[1].color = stops[-1][0], col(hexrgb(stops[-1][1]))
    for p, c in stops[1:-1]:
        e = els.new(p)
        e.color = col(hexrgb(c))
    nt.links.new(mr.outputs['Result'], ramp.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Strength'].default_value = strength
    nt.links.new(ramp.outputs['Color'], e.inputs['Color'])
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs[0])
    p = wall_plane('Sky', width, height, y, m, z0=horizon_z - height * 0.15)
    p.visible_diffuse = False
    p.visible_shadow = False
    return p


def light_scene(mode, samples=64, exposure=0.0):
    """Sun, sky fill and camera for one of: 'day', 'golden', 'dusk' (rust and sodium), 'night' (loud neon)."""
    sc = reset(samples=samples, exposure=exposure + (-0.7 if mode == 'day' else 0.0))
    if mode == 'day':
        world_color(hexrgb('#A9DDF5'), 1.1)
        sun_light('Sun', (48, 0, -40), 5.5, hexrgb('#FFF1DC'), 1.2)
        sky_gradient(SKY_DAY, strength=1.6)
    elif mode == 'golden':
        world_color(hexrgb('#C9A9D8'), 0.8)
        sun_light('Sun', (76, 0, -58), 6.0, hexrgb('#FFB36A'), 1.5)
        sky_gradient(SKY_SUNSET, strength=1.5, span=1.9)
    elif mode == 'dusk':
        world_color(hexrgb('#9A7CC0'), 0.55)
        sun_light('Sun', (84, 0, -62), 2.2, hexrgb('#FF9D6A'), 2.0)
        sky_gradient(SKY_DUSK, strength=1.3, span=1.7)
    else:
        world_color(hexrgb('#3A1F7A'), 1.3)
        sun_light('Moon', (-58, 0, -32), 0.25, hexrgb('#B9A4F0'), 1.5)
        sky_gradient(SKY_NIGHT, strength=1.0)
    camera(CAM_H, HORIZON, LENS)
    return sc


def grade_layers(room_id, mode):
    """Humid Florida grade on every exported layer, the same on each so props match the set: lilac in the shadows,
    warm washed-out highlights and a soft bright haze toward the horizon line."""
    import json, numpy as np
    from PIL import Image
    out = os.path.join(roomkit.ROOT, 'assets', 'scene', 'locations', room_id)
    meta = json.load(open(os.path.join(roomkit.ROOT, 'outputs', 'blender-vice', room_id + '.json')))
    lilac = np.array(hexrgb('#B9A0E0')) ** (1 / 2.2)
    warm = np.array({'day': (1.0, 0.97, 0.9), 'golden': (1.0, 0.9, 0.78), 'dusk': (1.0, 0.86, 0.78), 'night': (1.0, 0.85, 1.0)}[mode])
    haze_col = np.array({'day': (0.94, 0.97, 1.0), 'golden': (1.0, 0.83, 0.68), 'dusk': (1.0, 0.75, 0.68), 'night': (0.55, 0.3, 0.8)}[mode])
    haze_amt = {'day': 0.10, 'golden': 0.12, 'dusk': 0.1, 'night': 0.12}[mode]
    rng = np.random.default_rng(7)
    for e in meta:
        p = os.path.join(out, e['file'])
        im = Image.open(p)
        a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
        rgb = a[..., :3]
        lum = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        sh = np.clip(1 - lum * 2.2, 0, 1)[..., None]
        rgb = rgb * (1 - 0.22 * sh) + lilac * 0.22 * sh * np.maximum(rgb.mean(-1, keepdims=True) + 0.12, 0.12)
        hi = np.clip((lum - 0.55) * 2, 0, 1)[..., None]
        rgb = rgb * (1 - 0.25 * hi) + (rgb * warm) * 0.25 * hi
        rgb = rgb * 0.94 + 0.04          # washed-out blacks
        ys = np.arange(e['y'], e['y'] + a.shape[0], dtype=np.float32)
        band = np.exp(-((ys - HORIZON) / 260.0) ** 2)[:, None, None]
        rgb = rgb * (1 - haze_amt * band) + haze_col * haze_amt * band
        a[..., :3] = np.clip(rgb, 0, 1)
        res = Image.fromarray((a * 255).astype(np.uint8), 'RGBA')
        res = res.convert(im.mode) if im.mode in ('RGB', 'RGBA') else res
        res.save(p, optimize=True)


def person(name, x, y, shirt='#FF7A8A', pants='#2a2a40', skin='#b07850', h=1.72, seated=False, rot=0):
    """A simple background figure (shape only, matte), for street life behind the characters."""
    s = mat_plain(f'shirt-{shirt}', shirt, rough=0.8)
    p = mat_plain(f'pants-{pants}', pants, rough=0.8)
    k = mat_plain(f'skin-{skin}', skin, rough=0.6)
    leg = h * 0.47
    objs = []
    if not seated:
        for sx in (-0.09, 0.09):
            objs.append(cyl(f'{name} leg {sx}', 0.075, leg, (x + sx, y, 0), p, verts=12))
    else:
        objs.append(box(f'{name} lap', (0.42, 0.34, 0.16), (x + 0.12, y, 0.38), p))
        for sx in (0.3,):
            objs.append(cyl(f'{name} shin', 0.07, 0.42, (x + sx, y, 0), p, verts=12))
        leg = 0.45
    objs.append(box(f'{name} torso', (0.42, 0.24, h * 0.32), (x, y, leg), s, bev=0.08))
    objs.append(sphere(f'{name} head', 0.115, (x, y, leg + h * 0.32 + 0.16), k, scale=(0.9, 0.95, 1.1)))
    for sx in (-0.25, 0.25):
        objs.append(cyl(f'{name} arm {sx}', 0.055, h * 0.3, (x + sx, y, leg + h * 0.03), k, verts=10))
    return objs


def scooter(name, x, y, color='#9FE8D6', facing=1):
    paint = mat_plain(f'scooter-{color}', color, rough=0.35, coat=0.8)
    blk = mat_plain('scooter-black', '#1b1a22', rough=0.6)
    objs = [cyl(f'{name} wheel f', 0.2, 0.1, (x + facing * 0.6, y - 0.05, 0.2), blk, rot=(-90, 0, 0), verts=24),
            cyl(f'{name} wheel r', 0.2, 0.1, (x - facing * 0.55, y - 0.05, 0.2), blk, rot=(-90, 0, 0), verts=24),
            box(f'{name} body', (1.0, 0.36, 0.42), (x - facing * 0.2, y, 0.25), paint, bev=0.12),
            box(f'{name} seat', (0.6, 0.3, 0.1), (x - facing * 0.25, y, 0.67), blk, bev=0.04),
            rod(f'{name} stem', (x + facing * 0.55, y, 0.3), (x + facing * 0.45, y, 1.05), 0.035, paint),
            box(f'{name} bars', (0.06, 0.6, 0.04), (x + facing * 0.45, y, 1.05), blk)]
    return objs


def plant(name, x, y, h=1.0, pot='#C86A4A'):
    pm = mat_textured(f'pot-{pot}', pot, '#8a4a32', 8, 0.8, bump=0.2)
    leaf = mat_textured('plant-leaf', '#3f8a4a', '#2a6a3a', 8, 0.6, bump=0.2, sheen=0.3)
    objs = [cyl(f'{name} pot', 0.22 * h, 0.4 * h, (x, y, 0), pm, r2=0.17 * h, verts=24)]
    random.seed(hash(name) % 1000)
    for k in range(9):
        objs.append(sphere(f'{name} leaf {k}', 0.16 * h, (x + random.uniform(-0.2, 0.2) * h, y + random.uniform(-0.15, 0.15) * h, (0.5 + random.uniform(0, 0.5)) * h), leaf, scale=(1, 0.7, 0.6)))
    return objs


def cooler(name, x, y, color='#FF7A8A'):
    return [box(f'{name} body', (0.6, 0.4, 0.4), (x, y, 0), mat_plain(f'cooler-{color}', color, rough=0.4, coat=0.3), bev=0.04),
            box(f'{name} lid', (0.62, 0.42, 0.07), (x, y, 0.4), mat_plain('cooler-lid', '#F4F0E8', rough=0.4), bev=0.03)]


def channel_letters(name, body, loc, size=0.4, color=RED, font='tube-script', glow=1.5, depth=0.05, spacing=1.0):
    """Daytime sign: solid extruded letters with a faint lit face (neon reads poorly in sun)."""
    m, nt, b = roomkit._mat('chan-' + color)
    b.inputs['Base Color'].default_value = col(hexrgb(color))
    b.inputs['Roughness'].default_value = 0.35
    roomkit._set(b, 'Coat Weight', 0.5)
    if 'Emission Color' in b.inputs:
        b.inputs['Emission Color'].default_value = col(hexrgb(color))
        b.inputs['Emission Strength'].default_value = glow
    return [text(name, body, loc, size, m, font, extrude=depth, spacing=spacing, bev=0.004)]
