"""Blender kit for the Luxury Store's home pictures (Classic's Aurelle store, Homes department).

Each home is a small isolated building in a front-right three-quarter view on a transparent background, in the
store paintings' look: crisp white trim, warm-lit windows, potted plants and a pale plinth. The camera frames the
building automatically. Builds on scripts/blender-rooms/roomkit.py (materials, primitives, Cycles setup).
"""
import math, os, sys
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'blender-rooms'))
import roomkit as K  # noqa: E402
from roomkit import box, cyl, sphere, mesh, mat_plain, hexrgb, _mat, _set  # noqa: E402,F401

W, H = 960, 640
QUICK = '--quick' in sys.argv


# ---------------------------------------------------------------- scene
def reset():
    K.W, K.H = W, H
    sc = K.reset(samples=64)
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.resolution_percentage = 50 if QUICK else 100
    sc.render.film_transparent = True
    sc.cycles.samples = 12 if QUICK else 64
    K.world_color(hexrgb('#e8eef5'), 0.6)
    K.sun_light('Sun', (48, 6, 28), energy=4.6, color=hexrgb('#fff1dc'), angle=3)
    return sc


_cache = {}


def M(key, fn):
    if key not in _cache or _cache[key].name not in bpy.data.materials:
        _cache[key] = fn()
    return _cache[key]


def plain(color, rough=0.5, metal=0.0, coat=0.0):
    return M(('plain', color, rough, metal, coat), lambda: mat_plain(f'p{len(_cache)}', color, rough, metal, coat))


def _noise_bump(nt, b, scale=30, strength=0.08):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    nt.links.new(nz.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return nz


def _wall_uv(nt):
    """(x + y, z): runs along both visible faces of an axis-aligned wall."""
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    add = nt.nodes.new('ShaderNodeMath')
    nt.links.new(sep.outputs['X'], add.inputs[0])
    nt.links.new(sep.outputs['Y'], add.inputs[1])
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(add.outputs[0], comb.inputs['X'])
    nt.links.new(sep.outputs['Z'], comb.inputs['Y'])
    return comb


def siding(color, spacing=0.18, vertical=False):
    """Lap siding or board-and-batten: shaded bands with a bump."""
    def make():
        m, nt, b = _mat(f'siding{len(_cache)}')
        b.inputs['Base Color'].default_value = (*hexrgb(color), 1)
        b.inputs['Roughness'].default_value = 0.55
        uv = _wall_uv(nt)
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(uv.outputs[0], sep.inputs[0])
        div = nt.nodes.new('ShaderNodeMath'); div.operation = 'DIVIDE'
        nt.links.new(sep.outputs['X' if vertical else 'Y'], div.inputs[0]); div.inputs[1].default_value = spacing
        fr = nt.nodes.new('ShaderNodeMath'); fr.operation = 'FRACT'
        nt.links.new(div.outputs[0], fr.inputs[0])
        bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.35
        nt.links.new(fr.outputs[0], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (*[c * 0.82 for c in hexrgb(color)], 1)
        ramp.color_ramp.elements[1].color = (*hexrgb(color), 1)
        ramp.color_ramp.elements[1].position = 0.25
        nt.links.new(fr.outputs[0], ramp.inputs[0])
        nt.links.new(ramp.outputs[0], b.inputs['Base Color'])
        return m
    return M(('siding', color, spacing, vertical), make)


def brick(color='#9a4a34', mortar='#d9d2c6', scale=0.22, stone=False):
    def make():
        m, nt, b = _mat(f'brick{len(_cache)}')
        b.inputs['Roughness'].default_value = 0.8
        uv = _wall_uv(nt)
        br = nt.nodes.new('ShaderNodeTexBrick')
        br.inputs['Scale'].default_value = 1 / scale
        br.inputs['Mortar Size'].default_value = 0.02
        br.inputs['Brick Width'].default_value = 0.9 if stone else 0.5
        br.inputs['Row Height'].default_value = 0.3 if stone else 0.25
        br.offset = 0.5
        c = hexrgb(color)
        br.inputs['Color1'].default_value = (*c, 1)
        br.inputs['Color2'].default_value = (*[x * 0.78 for x in c], 1)
        br.inputs['Mortar'].default_value = (*hexrgb(mortar), 1)
        nt.links.new(uv.outputs[0], br.inputs['Vector'])
        nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
        bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.3; bump.invert = True
        nt.links.new(br.outputs['Fac'], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
        return m
    return M(('brick', color, mortar, scale, stone), make)


def stucco(color, rough=0.75):
    def make():
        m, nt, b = _mat(f'stucco{len(_cache)}')
        b.inputs['Base Color'].default_value = (*hexrgb(color), 1)
        b.inputs['Roughness'].default_value = rough
        _noise_bump(nt, b, 60, 0.05)
        return m
    return M(('stucco', color), make)


def roofing(color, rows=0.22, tile=False):
    """Shingles or clay tiles: rows that follow the slope (object Z)."""
    def make():
        m, nt, b = _mat(f'roof{len(_cache)}')
        b.inputs['Roughness'].default_value = 0.6 if tile else 0.85
        tc = nt.nodes.new('ShaderNodeTexCoord')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Object'], sep.inputs[0])
        wave = nt.nodes.new('ShaderNodeTexWave')
        wave.wave_type = 'BANDS'; wave.bands_direction = 'Z'
        wave.inputs['Scale'].default_value = 1 / rows / 6.28 * 6.28
        wave.inputs['Distortion'].default_value = 0.0
        nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
        wave.inputs['Scale'].default_value = 0.5 / rows
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 9
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
        c = hexrgb(color)
        mix.inputs[6].default_value = (*[x * 0.72 for x in c], 1)
        mix.inputs[7].default_value = (*[min(1, x * 1.12) for x in c], 1)
        mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
        nt.links.new(wave.outputs['Fac'], mul.inputs[0]); nt.links.new(nz.outputs['Fac'], mul.inputs[1])
        nt.links.new(mul.outputs[0], mix.inputs[0])
        nt.links.new(mix.outputs[2], b.inputs['Base Color'])
        bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.45
        nt.links.new(wave.outputs['Fac'], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
        return m
    return M(('roof', color, rows, tile), make)


def glass():
    def make():
        m, nt, b = _mat('window')
        b.inputs['Base Color'].default_value = (*hexrgb('#2a3b4c'), 1)
        b.inputs['Roughness'].default_value = 0.05
        _set(b, 'Coat Weight', 0.8)
        # a soft lamp-lit glow toward the bottom of each pane, reflections above
        tc = nt.nodes.new('ShaderNodeTexCoord')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Generated'], sep.inputs[0])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (*hexrgb('#ffc77a'), 1)
        ramp.color_ramp.elements[1].color = (*hexrgb('#3a2a1c'), 1)
        nt.links.new(sep.outputs['Z'], ramp.inputs[0])
        nt.links.new(ramp.outputs[0], b.inputs['Emission Color'])
        _set(b, 'Emission Strength', 0.7)
        return m
    return M('glass', make)


def water():
    return M('water', lambda: K.mat_water('water', deep='#1f8fb8', rough=0.04, wave_scale=3, bump=0.2))


def leaf(color='#3f7d34'):
    def make():
        m, nt, b = _mat(f'leaf{len(_cache)}')
        b.inputs['Base Color'].default_value = (*hexrgb(color), 1)
        b.inputs['Roughness'].default_value = 0.7
        _set(b, 'Sheen Weight', 0.3)
        nz = _noise_bump(nt, b, 14, 0.6)
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        c = hexrgb(color)
        ramp.color_ramp.elements[0].color = (*[x * 0.55 for x in c], 1)
        ramp.color_ramp.elements[1].color = (*[min(1, x * 1.35) for x in c], 1)
        nt.links.new(nz.outputs['Fac'], ramp.inputs[0])
        nt.links.new(ramp.outputs[0], b.inputs['Base Color'])
        return m
    return M(('leaf', color), make)


TRIM = '#f6f4ef'


# ---------------------------------------------------------------- building parts
def block(x, y, w, d, h, mat, z=0.0, trim=TRIM, cornice=0.12, bev=0.01):
    """A wall volume from (x, y) to (x+w, y+d), standing on z, with a trim band on top."""
    box('wall', (w, d, h), (x + w / 2, y + d / 2, z), mat, bev=bev)
    if cornice:
        box('cornice', (w + 0.08, d + 0.08, cornice), (x + w / 2, y + d / 2, z + h - cornice * 0.6), plain(trim, 0.4), bev=0.01)
    return (x, y, w, d, h, z)


def window(face, at, z, w, h, frame=TRIM, mull=True, sill=True, shutters=None, depth=0.07, arch=False):
    """A window on the front face (face='F', wall plane y=at[1], centre x=at[0]) or right face ('R', plane x=at[0], centre y=at[1])."""
    fx, fy = at
    fm = plain(frame, 0.35)
    if face == 'F':
        box('frame', (w + 0.12, depth, h + 0.12), (fx, fy - depth / 2 + 0.02, z - 0.06), fm, bev=0.008)
        box('pane', (w, depth, h), (fx, fy - depth / 2 - 0.005, z), glass())
        if mull:
            box('mv', (0.04, depth + 0.03, h), (fx, fy - depth / 2 - 0.01, z), fm)
            box('mh', (w, depth + 0.03, 0.04), (fx, fy - depth / 2 - 0.01, z + h * 0.55), fm)
        if sill:
            box('sill', (w + 0.22, 0.12, 0.05), (fx, fy - 0.07, z - 0.1), fm, bev=0.005)
        if arch:
            cyl('arch', w / 2 + 0.06, depth, (fx, fy + 0.02, z + h), fm, rot=(90, 0, 0), verts=32)
            cyl('archg', w / 2, depth + 0.01, (fx, fy + 0.015, z + h), glass(), rot=(90, 0, 0), verts=32)
        if shutters:
            for s in (-1, 1):
                box('shutter', (w * 0.45, 0.04, h + 0.1), (fx + s * (w / 2 + w * 0.28), fy - 0.03, z - 0.05), plain(shutters, 0.5), bev=0.005)
    else:
        box('frame', (depth, w + 0.12, h + 0.12), (fx + depth / 2 - 0.02, fy, z - 0.06), fm, bev=0.008)
        box('pane', (depth, w, h), (fx + depth / 2 + 0.005, fy, z), glass())
        if mull:
            box('mv', (depth + 0.03, 0.04, h), (fx + depth / 2 + 0.01, fy, z), fm)
            box('mh', (depth + 0.03, w, 0.04), (fx + depth / 2 + 0.01, fy, z + h * 0.55), fm)
        if sill:
            box('sill', (0.12, w + 0.22, 0.05), (fx + 0.07, fy, z - 0.1), fm, bev=0.005)
        if arch:
            cyl('arch', w / 2 + 0.06, depth, (fx - 0.02, fy, z + h), fm, rot=(0, 90, 0), verts=32)
            cyl('archg', w / 2, depth + 0.01, (fx - 0.015, fy, z + h), glass(), rot=(0, 90, 0), verts=32)
        if shutters:
            for s in (-1, 1):
                box('shutter', (0.04, w * 0.45, h + 0.1), (fx + 0.03, fy + s * (w / 2 + w * 0.28), z - 0.05), plain(shutters, 0.5), bev=0.005)


def windows(b, floors, per_front, per_side, w=0.7, h=1.1, sill_z=0.9, floor_h=3.0, skip_front=(), **kw):
    """A grid of windows on a block's front and right faces."""
    x, y, bw, d, bh, z = b
    for f in range(floors):
        zz = z + sill_z + f * floor_h
        for i in range(per_front):
            if (f, i) in skip_front:
                continue
            window('F', (x + bw * (i + 0.5) / per_front, y), zz, w, h, **kw)
        for i in range(per_side):
            window('R', (x + bw, y + d * (i + 0.5) / per_side), zz, w, h, **kw)


def glass_wall(face, x0, y0, length, z, h, panes=3, frame='#2a2d33'):
    """Floor-to-ceiling glazing on the front ('F': from x0 along +X at y0) or right ('R': from y0 along +Y at x0)."""
    fm = plain(frame, 0.3, 0.6)
    if face == 'F':
        box('gl', (length, 0.06, h), (x0 + length / 2, y0 - 0.02, z), glass())
        for i in range(panes + 1):
            box('gm', (0.05, 0.09, h), (x0 + length * i / panes, y0 - 0.03, z), fm)
        box('gt', (length, 0.09, 0.06), (x0 + length / 2, y0 - 0.03, z + h - 0.06), fm)
    else:
        box('gl', (0.06, length, h), (x0 + 0.02, y0 + length / 2, z), glass())
        for i in range(panes + 1):
            box('gm', (0.09, 0.05, h), (x0 + 0.03, y0 + length * i / panes, z), fm)
        box('gt', (0.09, length, 0.06), (x0 + 0.03, y0 + length / 2, z + h - 0.06), fm)


def door(face, at, z=0.0, w=1.0, h=2.2, color='#2e3640', frame=TRIM, double=False, lamp=True):
    fx, fy = at
    fm = plain(frame, 0.35)
    if face == 'F':
        box('dframe', (w + 0.2, 0.08, h + 0.12), (fx, fy - 0.03, z), fm, bev=0.008)
        box('door', (w, 0.1, h), (fx, fy - 0.04, z), plain(color, 0.35, coat=0.5), bev=0.01)
        if double:
            box('dsplit', (0.03, 0.12, h), (fx, fy - 0.05, z), plain('#1d2228', 0.4))
        box('knob', (0.05, 0.06, 0.05), (fx + w * 0.3, fy - 0.12, z + h * 0.45), plain('#c8a45a', 0.25, 1.0))
        if lamp:
            for s in (-1, 1):
                box('lamp', (0.12, 0.12, 0.26), (fx + s * (w / 2 + 0.3), fy - 0.1, z + h * 0.62), K.mat_emit('lampg', hexrgb('#ffd38a'), 6))
    else:
        box('dframe', (0.08, w + 0.2, h + 0.12), (fx + 0.03, fy, z), fm, bev=0.008)
        box('door', (0.1, w, h), (fx + 0.04, fy, z), plain(color, 0.35, coat=0.5), bev=0.01)


def gable(x, y, w, d, z, rise, mat, wall_mat=None, along='X', over=0.35, thick=0.14):
    """Pitched roof over the rectangle; the ridge runs along X or Y. Gable ends filled with wall_mat."""
    if along == 'X':
        x0, x1, y0, y1 = x - over, x + w + over, y - over, y + d + over
        ym = y + d / 2
        verts = [(x0, y0, z - over * rise / (d / 2)), (x1, y0, z - over * rise / (d / 2)), (x1, ym, z + rise), (x0, ym, z + rise),
                 (x0, y1, z - over * rise / (d / 2)), (x1, y1, z - over * rise / (d / 2))]
        faces = [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2), (0, 4, 5, 1)]
        if wall_mat:
            mesh('gableend', [(x, y, z), (x + w, y, z), (x + w, ym, z + rise), (x, ym, z + rise), (x, y + d, z), (x + w, y + d, z)],
                 [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2), (0, 4, 5, 1)], wall_mat)
    else:
        x0, x1, y0, y1 = x - over, x + w + over, y - over, y + d + over
        xm = x + w / 2
        dz = over * rise / (w / 2)
        verts = [(x0, y0, z - dz), (xm, y0, z + rise), (x1, y0, z - dz), (x1, y1, z - dz), (xm, y1, z + rise), (x0, y1, z - dz)]
        faces = [(0, 1, 4, 5), (1, 2, 3, 4), (0, 2, 1), (5, 4, 3), (0, 5, 3, 2)]
        if wall_mat:
            mesh('gableend', [(x, y, z), (xm, y, z + rise), (x + w, y, z), (x + w, y + d, z), (xm, y + d, z + rise), (x, y + d, z)],
                 [(0, 1, 4, 5), (1, 2, 3, 4), (0, 2, 1), (5, 4, 3), (0, 5, 3, 2)], wall_mat)
    o = mesh('roof', verts, faces, mat)
    sol = o.modifiers.new('thick', 'SOLIDIFY'); sol.thickness = thick; sol.offset = 1
    _recalc(o)
    return o


def hip(x, y, w, d, z, rise, mat, over=0.4, ridge=None, thick=0.14):
    """Hip roof; ridge = ridge length along the longer side (0 makes a pyramid)."""
    x0, x1, y0, y1 = x - over, x + w + over, y - over, y + d + over
    cx, cy = x + w / 2, y + d / 2
    if ridge is None:
        ridge = max(0.0, abs(w - d))
    if w >= d:
        a, b2 = (cx - ridge / 2, cy, z + rise), (cx + ridge / 2, cy, z + rise)
    else:
        a, b2 = (cx, cy - ridge / 2, z + rise), (cx, cy + ridge / 2, z + rise)
    dz = over * rise / (min(w, d) / 2)
    v = [(x0, y0, z - dz), (x1, y0, z - dz), (x1, y1, z - dz), (x0, y1, z - dz), a, b2]
    if w >= d:
        f = [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (0, 3, 2, 1)]
    else:
        f = [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5), (0, 3, 2, 1)]
    o = mesh('hip', v, f, mat)
    sol = o.modifiers.new('thick', 'SOLIDIFY'); sol.thickness = thick; sol.offset = 1
    _recalc(o)
    return o


def shed(x, y, w, d, z, rise, mat, over=0.4, thick=0.2, up='B'):
    """Single-slope roof rising toward the back ('B') or the front ('F')."""
    lo, hi = (z, z + rise) if up == 'B' else (z + rise, z)
    o = box('shed', (w + over * 2, d + over * 2, thick), (x + w / 2, y + d / 2, (lo + hi) / 2), mat, bev=0.02)
    o.rotation_euler = (math.atan2(hi - lo, d), 0, 0)
    return o


def flat(x, y, w, d, z, mat=None, over=0.3, thick=0.25):
    return box('flat', (w + over * 2, d + over * 2, thick), (x + w / 2, y + d / 2, z), mat or plain(TRIM, 0.4), bev=0.02)


def _recalc(o):
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()


def chimney(x, y, z, h, mat, w=0.7):
    box('chim', (w, w, h), (x, y, z), mat, bev=0.01)
    box('chimcap', (w + 0.12, w + 0.12, 0.1), (x, y, z + h), plain('#55585c', 0.6), bev=0.01)


def column(x, y, h, r=0.16, color=TRIM, square=False):
    m = plain(color, 0.4)
    if square:
        box('col', (r * 2, r * 2, h), (x, y, 0), m, bev=0.01)
    else:
        cyl('col', r, h, (x, y, 0), m, verts=24)
        box('base', (r * 2.6, r * 2.6, 0.18), (x, y, 0), m, bev=0.01)
        box('cap', (r * 2.6, r * 2.6, 0.18), (x, y, h - 0.18), m, bev=0.01)


def steps(x, y, w, n=3, rise=0.17, run=0.32, color='#d9d6cf', face='F'):
    m = plain(color, 0.7)
    for i in range(n):
        if face == 'F':
            box('step', (w, run * (n - i), rise), (x, y - run * (n - i) / 2, i * rise), m, bev=0.01)
        else:
            box('step', (run * (n - i), w, rise), (x + run * (n - i) / 2, y, i * rise), m, bev=0.01)


def rail(face, x0, y0, length, z, h=1.0, color='#2a2d33', glass_panel=False):
    m = plain(color, 0.35, 0.6)
    if glass_panel:
        gm = M('railglass', lambda: K.mat_glass('railglass', tint='#cfe6ee', rough=0.02))
        if face == 'F':
            box('rg', (length, 0.03, h), (x0 + length / 2, y0, z), gm)
            box('rt', (length, 0.06, 0.05), (x0 + length / 2, y0, z + h), m)
        else:
            box('rg', (0.03, length, h), (x0, y0 + length / 2, z), gm)
            box('rt', (0.06, length, 0.05), (x0, y0 + length / 2, z + h), m)
        return
    n = max(2, int(length / 0.14))
    for i in range(n + 1):
        t = length * i / n
        if face == 'F':
            box('bal', (0.035, 0.035, h), (x0 + t, y0, z), m)
        else:
            box('bal', (0.035, 0.035, h), (x0, y0 + t, z), m)
    if face == 'F':
        box('rt', (length + 0.05, 0.07, 0.06), (x0 + length / 2, y0, z + h), m)
    else:
        box('rt', (0.07, length + 0.05, 0.06), (x0, y0 + length / 2, z + h), m)


def plinth(x, y, w, d, h=0.3, color='#e6e2da', lawn=None, inset=0.35):
    box('plinth', (w, d, h), (x + w / 2, y + d / 2, -h), plain(color, 0.7), bev=0.03)
    if lawn:
        box('lawn', (w - inset * 2, d - inset * 2, 0.04), (x + w / 2, y + d / 2, -0.035), leaf(lawn))


def pool(x, y, w, d, z=0.0, rim='#f2efe8'):
    box('poolrim', (w + 0.5, d + 0.5, 0.12), (x + w / 2, y + d / 2, z - 0.1), plain(rim, 0.6), bev=0.02)
    box('pool', (w, d, 0.05), (x + w / 2, y + d / 2, z - 0.02), water())


# ---------------------------------------------------------------- plants
def shrub(x, y, r=0.45, color='#3f7d34', z=0.0, n=5, seed=0):
    import random
    rnd = random.Random(seed + int(x * 100) + int(y * 37))
    m = leaf(color)
    for i in range(n):
        a = rnd.random() * 6.28
        rr = r * (0.55 + rnd.random() * 0.4)
        sphere('sh', rr, (x + math.cos(a) * r * 0.45, y + math.sin(a) * r * 0.45, z + rr * 0.8), m, segs=16)


def hedge(x, y, w, d, h=0.7, color='#3c7a33'):
    box('hedge', (w, d, h), (x + w / 2, y + d / 2, 0), leaf(color), bev=0.12, segments=2)


def potted(x, y, z=0.0, h=0.45, pot='#f4f2ee', color='#3f8a3a'):
    cyl('pot', 0.2, h, (x, y, z), plain(pot, 0.4), verts=24, r2=0.25)
    shrub(x, y, 0.3, color, z + h - 0.05, n=4)


def palm(x, y, h=5.0, lean=8, fronds=9, color='#3f8c35', seed=0):
    import random
    rnd = random.Random(seed + int(x * 10 + y * 7))
    trunk = M('palmtrunk', lambda: K.mat_textured('palmtrunk', hexrgb('#a48a68'), hexrgb('#6e5a42'), scale=18, rough=0.9, bump=0.4))
    a = math.radians(lean)
    d = rnd.random() * 6.28
    t = cyl('trunk', 0.17, h, (x, y, 0), trunk, verts=14, r2=0.11)
    t.rotation_euler = (-math.sin(d) * a, math.cos(d) * a, 0)
    px_ = x + math.cos(d) * math.sin(a) * h
    py_ = y + math.sin(d) * math.sin(a) * h
    h = h * math.cos(a)
    lm = leaf(color)
    for i in range(fronds):
        ang = 6.28 * i / fronds + rnd.random() * 0.3
        L = 1.8 + rnd.random() * 0.5
        o = sphere('frond', 1.0, (px_ + math.cos(ang) * L * 0.45, py_ + math.sin(ang) * L * 0.45, h - 0.15), lm, scale=(L / 2, 0.22, 0.05), segs=12)
        o.rotation_euler = (0, math.radians(18 + rnd.random() * 18), ang)
        o.rotation_mode = 'ZYX'
        o.rotation_euler = (0, math.radians(20 + rnd.random() * 18), ang)


def cypress(x, y, h=4.0, color='#2f5e2c'):
    cyl('ct', 0.07, 0.4, (x, y, 0), plain('#5b4632'), verts=8)
    sphere('cyp', 1.0, (x, y, h * 0.5 + 0.2), leaf(color), scale=(0.42, 0.42, h * 0.5), segs=20)


def pine(x, y, h=5.0, color='#2d5a35', snow=False):
    cyl('pt', 0.12, h * 0.25, (x, y, 0), plain('#5a4330'), verts=8)
    for i in range(4):
        r = h * 0.28 * (1 - i * 0.2)
        cyl('pc', r, h * 0.35, (x, y, h * 0.18 + i * h * 0.18), leaf(color), verts=16, r2=0.02)
        if snow:
            cyl('ps', r * 0.6, h * 0.12, (x, y, h * 0.18 + i * h * 0.18 + h * 0.23), plain('#f7f9fb', 0.6), verts=16, r2=0.02)


def broadleaf(x, y, h=4.5, r=1.6, color='#4a8a3c'):
    cyl('bt', 0.15, h * 0.5, (x, y, 0), plain('#5b4632', 0.8), verts=10)
    shrub(x, y, r, color, z=h * 0.42, n=7)


def cactus(x, y, h=2.2):
    m = leaf('#4f7f45')
    cyl('cac', 0.18, h, (x, y, 0), m, verts=14)
    sphere('cact', 0.18, (x, y, h), m, segs=14)
    for s, hh in ((1, 0.45), (-1, 0.6)):
        box('arm', (0.3, 0.2, 0.18), (x + s * 0.25, y, h * hh), m, bev=0.06)
        cyl('arm2', 0.13, h * 0.3, (x + s * 0.38, y, h * hh), m, verts=12)
        sphere('armt', 0.13, (x + s * 0.38, y, h * hh + h * 0.3), m, segs=12)


def agave(x, y, r=0.5):
    m = leaf('#7fa38a')
    for i in range(9):
        a = 6.28 * i / 9
        o = sphere('ag', 1.0, (x + math.cos(a) * r * 0.4, y + math.sin(a) * r * 0.4, 0.2), m, scale=(r * 0.55, 0.08, 0.04), segs=10)
        o.rotation_euler = (0, math.radians(-40), a)


def vines(x, y, w, d, rows=6):
    m = leaf('#5d8f3a')
    for i in range(rows):
        box('vine', (w, 0.3, 0.6), (x + w / 2, y + d * i / rows, 0), m, bev=0.12, segments=2)


def snowcap(obj_like_box):
    pass


# ---------------------------------------------------------------- camera and output
def frame_and_render(path, az=34, elev=9, lens=60, margin=0.05):
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    pts = []
    for o in sc.objects:
        if o.type in ('MESH', 'CURVE', 'FONT') and not o.hide_render:
            for c in o.bound_box:
                pts.append(o.matrix_world @ Vector(c))
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    centre = (lo + hi) / 2
    cd = bpy.data.cameras.new('Cam'); cd.lens = lens; cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    a, e = math.radians(az), math.radians(elev)
    direction = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))

    def place(dist):
        cam.location = centre + direction * dist
        cam.rotation_euler = (-direction).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.view_layer.update()

    def bounds():
        cs = [world_to_camera_view(sc, cam, p) for p in pts]
        return min(c.x for c in cs), max(c.x for c in cs), min(c.y for c in cs), max(c.y for c in cs)

    lo_d, hi_d = 1.0, 500.0
    for _ in range(40):
        mid = (lo_d + hi_d) / 2
        place(mid)
        cd.shift_x = cd.shift_y = 0
        x0, x1, y0, y1 = bounds()
        # room needed, measured around the centre so shifting can recentre it
        need = max((x1 - x0) / (1 - 2 * margin), (y1 - y0) / (1 - 2 * margin))
        if need > 1:
            lo_d = mid
        else:
            hi_d = mid
    place(hi_d)
    x0, x1, y0, y1 = bounds()
    cd.shift_x = ((x0 + x1) / 2 - 0.5)
    cd.shift_y = ((y0 + y1) / 2 - 0.5) * H / W
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def compress(path, colors=256):
    """Palette PNG with alpha: a fraction of the size of the full-colour render."""
    from PIL import Image
    im = Image.open(path).convert('RGBA')
    bbox = im.getchannel('A').getbbox()
    q = im.quantize(colors=colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    q.save(path, optimize=True)
    return os.path.getsize(path), bbox
