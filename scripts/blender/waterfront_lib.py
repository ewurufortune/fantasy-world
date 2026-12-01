"""Shared pieces for Vice City's waterfront and beach rooms (scripts/blender/waterfront_rooms.py).

The night direction: matte indigo, and only what's lit glows. One lit neon sign per room at most (pink is a sign,
cyan is something active, amber is money: windows, lamps, fire). Everything else stays dark and matte.
"""
import math
import os
import random

import bmesh
import bpy
from mathutils import Vector

import velour_lib as L

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
VICE_FONT = os.path.join(ROOT, 'assets', 'fonts', 'vice', 'ViceJosefinSemi.ttf')
BODONI = os.path.join(ROOT, 'assets', 'fonts', 'vice', 'ViceBodoniSemi.ttf')

PINK = (1.0, 0.12, 0.55)
CYAN = (0.05, 0.65, 1.0)
AMBER = (1.0, 0.55, 0.18)
SODIUM = (1.0, 0.45, 0.12)
VIOLET = (0.42, 0.12, 1.0)
INDIGO = (0.012, 0.012, 0.04)


def night_sky(top=(0.002, 0.002, 0.009), mid=(0.012, 0.01, 0.04), horizon=(0.05, 0.03, 0.11), strength=1.0):
    """World: a matte indigo gradient, darkest overhead with a faint violet city glow at the horizon."""
    w = bpy.context.scene.world
    nt = w.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = (*horizon, 1)
    cr.elements[1].position = 0.45
    cr.elements[1].color = (*top, 1)
    e = cr.elements.new(0.08)
    e.color = (*mid, 1)
    absz = nt.nodes.new('ShaderNodeMath')
    absz.operation = 'ABSOLUTE'
    nt.links.new(sep.outputs['Z'], absz.inputs[0])
    nt.links.new(absz.outputs[0], ramp.inputs[0])
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs[1].default_value = strength
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], out.inputs[0])


def water(name='Water', color=(0.003, 0.005, 0.014), rough=0.035, chop=0.3, scale=0.55):
    """Night water: near-black, glossy, with long horizontal ripples so lights smear into vertical streaks."""
    m = L.mat(name, color, rough=rough, spec=0.6)
    n, l, p = L.nodes(m)
    tc = n.new('ShaderNodeTexCoord')
    mp = n.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale * 0.35, scale * 3.2, scale)
    l.new(tc.outputs['Object'], mp.inputs['Vector'])
    nz = n.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 1.6
    nz.inputs['Detail'].default_value = 6
    nz.inputs['Roughness'].default_value = 0.6
    l.new(mp.outputs['Vector'], nz.inputs['Vector'])
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = chop
    bump.inputs['Distance'].default_value = 0.2
    l.new(nz.outputs['Fac'], bump.inputs['Height'])
    l.new(bump.outputs['Normal'], p.inputs['Normal'])
    return m


def textured(name, color, var=0.35, scale=6.0, rough=0.7, stretch=(1, 1, 1), bump=0.0, metal=0.0, coat=0.0):
    """A matte surface with noisy colour variation (plaster, sand, concrete, weathered wood)."""
    m = L.mat(name, color, rough=rough, metal=metal, coat=coat)
    n, l, p = L.nodes(m)
    tc = n.new('ShaderNodeTexCoord')
    mp = n.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = stretch
    l.new(tc.outputs['Object'], mp.inputs['Vector'])
    nz = n.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale
    nz.inputs['Detail'].default_value = 8
    l.new(mp.outputs['Vector'], nz.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (*[c * (1 - var) for c in color], 1)
    r.color_ramp.elements[1].color = (*[min(1, c * (1 + var)) for c in color], 1)
    l.new(nz.outputs['Fac'], r.inputs[0])
    l.new(r.outputs[0], p.inputs['Base Color'])
    if bump:
        b = n.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = bump
        l.new(nz.outputs['Fac'], b.inputs['Height'])
        l.new(b.outputs['Normal'], p.inputs['Normal'])
    return m


def windows_mat(name, wall=(0.02, 0.02, 0.05), lit=AMBER, density=0.18, cols=1.6, rows=1.0 / 3.2, strength=5.0,
                frame=0.28, seed=0.0, cool=0.0):
    """A facade with a grid of windows; a random few are lit (warm amber, a cooler white-blue share if `cool`)."""
    m = L.mat(name, wall, rough=0.85)
    n, l, p = L.nodes(m)
    tc = n.new('ShaderNodeTexCoord')
    sep = n.new('ShaderNodeSeparateXYZ')
    l.new(tc.outputs['Object'], sep.inputs[0])

    def scaled(axis, k):
        mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = k
        l.new(sep.outputs[axis], mm.inputs[0])
        return mm

    # Horizontal cell index uses X (and Y, so side faces work too); vertical uses Z.
    ax = n.new('ShaderNodeMath'); ax.operation = 'ADD'
    l.new(sep.outputs['X'], ax.inputs[0]); l.new(sep.outputs['Y'], ax.inputs[1])
    hx = n.new('ShaderNodeMath'); hx.operation = 'MULTIPLY'; hx.inputs[1].default_value = cols
    l.new(ax.outputs[0], hx.inputs[0])
    hz = scaled('Z', 1 / rows)
    cells = []
    masks = []
    for node in (hx, hz):
        fl = n.new('ShaderNodeMath'); fl.operation = 'FLOOR'; l.new(node.outputs[0], fl.inputs[0]); cells.append(fl)
        fr = n.new('ShaderNodeMath'); fr.operation = 'FRACT'; l.new(node.outputs[0], fr.inputs[0])
        # inside the pane: frame < fract < 1 - frame
        a = n.new('ShaderNodeMath'); a.operation = 'GREATER_THAN'; a.inputs[1].default_value = frame
        b = n.new('ShaderNodeMath'); b.operation = 'LESS_THAN'; b.inputs[1].default_value = 1 - frame
        l.new(fr.outputs[0], a.inputs[0]); l.new(fr.outputs[0], b.inputs[0])
        mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'
        l.new(a.outputs[0], mm.inputs[0]); l.new(b.outputs[0], mm.inputs[1])
        masks.append(mm)
    comb = n.new('ShaderNodeCombineXYZ')
    l.new(cells[0].outputs[0], comb.inputs[0]); l.new(cells[1].outputs[0], comb.inputs[1]); comb.inputs[2].default_value = seed
    wn = n.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '3D'
    l.new(comb.outputs[0], wn.inputs['Vector'])
    on = n.new('ShaderNodeMath'); on.operation = 'LESS_THAN'; on.inputs[1].default_value = density
    l.new(wn.outputs['Value'], on.inputs[0])
    pane = n.new('ShaderNodeMath'); pane.operation = 'MULTIPLY'
    l.new(masks[0].outputs[0], pane.inputs[0]); l.new(masks[1].outputs[0], pane.inputs[1])
    lit_mask = n.new('ShaderNodeMath'); lit_mask.operation = 'MULTIPLY'
    l.new(pane.outputs[0], lit_mask.inputs[0]); l.new(on.outputs[0], lit_mask.inputs[1])
    # Brightness varies window to window.
    var = n.new('ShaderNodeMath'); var.operation = 'MULTIPLY_ADD'
    var.inputs[1].default_value = 0.9; var.inputs[2].default_value = 0.35
    l.new(wn.outputs['Value'], var.inputs[0])
    st = n.new('ShaderNodeMath'); st.operation = 'MULTIPLY'
    l.new(lit_mask.outputs[0], st.inputs[0]); l.new(var.outputs[0], st.inputs[1])
    st2 = n.new('ShaderNodeMath'); st2.operation = 'MULTIPLY'; st2.inputs[1].default_value = strength / max(density, 0.05) * density * 4
    l.new(st.outputs[0], st2.inputs[0])
    col = lit
    if cool:
        mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'
        cool_on = n.new('ShaderNodeMath'); cool_on.operation = 'LESS_THAN'; cool_on.inputs[1].default_value = density * cool
        l.new(wn.outputs['Value'], cool_on.inputs[0])
        l.new(cool_on.outputs[0], mix.inputs['Factor'])
        mix.inputs['A'].default_value = (*lit, 1)
        mix.inputs['B'].default_value = (0.75, 0.85, 1.0, 1)
        l.new(mix.outputs['Result'], p.inputs['Emission Color'])
    else:
        p.inputs['Emission Color'].default_value = (*col, 1)
    l.new(st2.outputs[0], p.inputs['Emission Strength'])
    # Dark glass in the panes, the wall colour around them.
    bc = n.new('ShaderNodeMix'); bc.data_type = 'RGBA'
    l.new(pane.outputs[0], bc.inputs['Factor'])
    bc.inputs['A'].default_value = (*wall, 1)
    bc.inputs['B'].default_value = (0.03, 0.05, 0.07, 1)
    l.new(bc.outputs['Result'], p.inputs['Base Color'])
    gl = n.new('ShaderNodeMix'); gl.data_type = 'FLOAT'
    l.new(pane.outputs[0], gl.inputs['Factor'])
    gl.inputs['A'].default_value = 0.85
    gl.inputs['B'].default_value = 0.12
    l.new(gl.outputs['Result'], p.inputs['Roughness'])
    return m


def skyline(x0, x1, y, rng, coll, hmin=8, hmax=45, wmin=5, wmax=14, density=0.14, gap=(0.5, 3.0), depth=8,
            wall=None, towers=0.25, cool=0.25, seed=1.0):
    """A row of distant blocks with a few windows lit. Returns the boxes."""
    x = x0
    out = []
    k = 0
    while x < x1:
        w = rng.uniform(wmin, wmax)
        h = rng.uniform(hmin, hmax) * (rng.uniform(1.4, 2.2) if rng.random() < towers else 1)
        tone = wall or tuple(c * rng.uniform(0.45, 0.75) for c in rng.choice(list(PASTELS.values())))
        m = windows_mat(f'Facade {seed}-{k}', wall=tone, density=density * rng.uniform(0.5, 1.4), cols=rng.uniform(1.3, 1.9),
                        rows=rng.uniform(3.0, 3.5), seed=seed * 31 + k, cool=cool, strength=6)
        b = L.box(f'Block {k}', (x + w / 2, y + rng.uniform(-depth / 2, depth / 2), h / 2 - 0.5), (w, depth, h), m, coll=coll)
        out.append(b)
        if h > hmax * 1.1 and rng.random() < 0.6:
            # A red aviation light on the tall ones.
            L.sphere(f'Beacon {k}', (x + w / 2, b.location.y - depth / 2, h - 0.3), 0.35, L.emission('Beacon', (1, 0.05, 0.03), 30), coll=coll)
        x += w + rng.uniform(*gap)
        k += 1
    return out


def curve_tube(name, pts, radius, material, coll=None, taper=None, res=12):
    """A tube along a smooth path of points (a palm trunk, a rope, a rail)."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    sp = cu.splines.new('POLY' if len(pts) < 3 else 'NURBS')
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c[:3], 1)
        if len(c) > 3:
            p.radius = c[3]
    if sp.type == 'NURBS':
        sp.use_endpoint_u = True
        sp.order_u = min(4, len(pts))
    cu.resolution_u = res
    ob = bpy.data.objects.new(name, cu)
    L.link(ob, coll)
    cu.materials.append(material)
    return ob


def frond_mesh(name, base, direction, length, droop, width, n=16, leaflets=True):
    """One palm frond: an arching spine with leaflets hanging off both sides."""
    bm = bmesh.new()
    d = Vector(direction).normalized()
    side = d.cross(Vector((0, 0, 1)))
    if side.length < 1e-4:
        side = Vector((1, 0, 0))
    side.normalize()
    pts = []
    for i in range(n + 1):
        t = i / n
        p = Vector(base) + d * (length * t) + Vector((0, 0, length * (0.35 * t - droop * t * t)))
        pts.append(p)
    for i in range(n):
        t = (i + 0.5) / n
        p0, p1 = pts[i], pts[i + 1]
        wl = width * math.sin(math.pi * min(1, t * 1.15)) * (1 - 0.3 * t)
        for s in (-1, 1):
            tip = (p0 + p1) / 2 + side * (s * wl) + Vector((0, 0, -wl * 0.9))
            v0 = bm.verts.new(p0)
            v1 = bm.verts.new(p1)
            v2 = bm.verts.new(tip)
            bm.faces.new((v0, v1, v2))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me


def palm(name, loc, height, rng, coll, trunk_mat, frond_mat, lean=(0.0, 0.0), fronds=13, size=1.0):
    """A coconut palm: a curved ringed trunk and a crown of arching fronds."""
    x, y, z = loc
    lx, ly = lean
    pts = []
    for i in range(7):
        t = i / 6
        pts.append((x + lx * height * t * t, y + ly * height * t * t, z + height * t, 1.0 - 0.35 * t))
    curve_tube(name + ' trunk', pts, 0.2 * size, trunk_mat, coll=coll)
    top = Vector(pts[-1][:3])
    L.sphere(name + ' crown', top + Vector((0, 0, -0.1)), 0.32 * size, trunk_mat, coll=coll)
    me_all = []
    for k in range(fronds):
        a = 2 * math.pi * k / fronds + rng.uniform(-0.2, 0.2)
        up = rng.uniform(-0.25, 0.45)
        d = (math.cos(a), math.sin(a), up)
        me = frond_mesh(f'{name} frond {k}', top, d, rng.uniform(2.6, 3.4) * size, rng.uniform(0.7, 1.05), 0.55 * size)
        ob = bpy.data.objects.new(f'{name} frond {k}', me)
        L.link(ob, coll)
        me.materials.append(frond_mat)
        me_all.append(ob)
    return top


def mesh_from(name, verts, faces, material=None, coll=None, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    L.link(ob, coll)
    if material:
        me.materials.append(material)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return ob


def hull(name, x, y, length, beam, height, material, coll=None, bow_right=True, deck_mat=None, z=0.0):
    """A motorboat hull seen side-on: a sheer line rising to a raked, pointed bow and a flat transom."""
    n = 14
    verts, faces = [], []
    sgn = 1 if bow_right else -1
    for i in range(n + 1):
        t = i / n
        # beam narrows to a point at the bow; keel rises toward the bow
        hb = beam / 2 * (1 - max(0, (t - 0.55) / 0.45) ** 1.6)
        keel = z - height * 0.55 + height * 0.5 * max(0, (t - 0.5) / 0.5) ** 2
        sheer = z + height * 0.45 + height * 0.25 * t * t
        xx = x + sgn * (t - 0.5) * length
        for (yy, zz) in ((y - hb, sheer), (y - hb * 0.9, keel + 0.1), (y, keel), (y + hb * 0.9, keel + 0.1), (y + hb, sheer)):
            verts.append((xx, yy, zz))
    for i in range(n):
        for j in range(4):
            a = i * 5 + j
            faces.append((a, a + 1, a + 6, a + 5) if bow_right else (a, a + 5, a + 6, a + 1))
    # transom
    faces.append(tuple(range(4, -1, -1)) if bow_right else tuple(range(5)))
    ob = mesh_from(name, verts, faces, material, coll, smooth=True)
    if deck_mat:
        dv = [(verts[i * 5][0], verts[i * 5][1], verts[i * 5][2]) for i in range(n + 1)] + \
             [(verts[i * 5 + 4][0], verts[i * 5 + 4][1], verts[i * 5 + 4][2]) for i in range(n + 1)]
        df = [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]
        mesh_from(name + ' deck', dv, df, deck_mat, coll)
    return ob


def motorboat(name, x, y, length, rng, coll, hull_mat, glass, cabin_glow=None, bow_right=True, z=0.0, tower=False):
    """A sport-fisher / cruiser: hull, low cabin with dark glass, rails, and an optional lit cabin."""
    beam = length * 0.3
    h = length * 0.17
    hull(name, x, y, length, beam, h, hull_mat, coll, bow_right=bow_right, deck_mat=hull_mat, z=z)
    sgn = 1 if bow_right else -1
    top = z + h * 0.45
    cab_l = length * 0.38
    cx = x + sgn * length * 0.02
    L.box(name + ' cabin', (cx, y, top + h * 0.35), (cab_l, beam * 0.7, h * 0.7), hull_mat, bevel=0.15, coll=coll)
    L.box(name + ' glass', (cx + sgn * 0.05, y - beam * 0.36, top + h * 0.45), (cab_l * 0.85, 0.04, h * 0.32), glass, bevel=0.06, coll=coll)
    if cabin_glow:
        L.box(name + ' lit window', (cx - sgn * cab_l * 0.15, y - beam * 0.355, top + h * 0.45), (cab_l * 0.35, 0.03, h * 0.26),
              L.emission(name + ' window glow', cabin_glow, 4.0), coll=coll)
        L.point(name + ' cabin light', (cx, y - beam * 0.2, top + h * 0.5), cabin_glow, 25, radius=0.3, coll=coll)
    steel = L.mat(name + ' steel', (0.6, 0.6, 0.64), rough=0.2, metal=1.0)
    if tower:
        for dx in (-0.6, 0.6):
            L.cylinder(name + ' tower leg', (cx + dx, y - beam * 0.25, top + h * 1.4), 0.04, h * 1.5, steel, verts=8, coll=coll)
        L.box(name + ' tower top', (cx, y, top + h * 2.15), (1.6, beam * 0.6, 0.08), hull_mat, coll=coll)
    # bow rail
    for k in range(5):
        xx = x + sgn * (length * 0.18 + k * length * 0.06)
        L.cylinder(name + ' stanchion', (xx, y - beam * 0.4 * (1 - k * 0.15), top + 0.3 + length * 0.017 * k), 0.02, 0.5, steel, verts=6, coll=coll)
    return top


def deco_hotel(name, x, y, width, floors, coll, body, trim, rng, glass=None, fin=None, lit=0.12, seed=0.0,
               round_corner=True, floor_h=3.2, eyebrows=True):
    """An Art Deco hotel facade: a stepped parapet, eyebrow ledges over the windows, a vertical fin, rounded corner."""
    H = floors * floor_h + 1.6
    d = 6.0
    win = windows_mat(name + ' windows', wall=body, density=lit, cols=1 / 1.8, rows=floor_h, frame=0.34, seed=seed, cool=0.1,
                      strength=2.2)
    L.box(name, (x, y + d / 2, H / 2), (width, d, H), win, coll=coll)
    if round_corner:
        L.cylinder(name + ' corner', (x - width / 2, y + 1.6, H / 2 - 0.4), 1.6, H - 0.8, win, verts=40, coll=coll)
    # ground floor: a deep porch with a canopy
    L.box(name + ' porch', (x, y - 0.6, 1.6), (width * 0.98, 1.2, 0.25), trim, coll=coll)
    if eyebrows:
        for f in range(1, floors + 1):
            L.box(name + f' eyebrow {f}', (x, y - 0.25, f * floor_h + 0.9), (width + 0.2, 0.5, 0.08), trim, coll=coll)
    # stepped parapet: three tiers in the middle
    for k, (w, h) in enumerate(((width * 0.5, 1.2), (width * 0.3, 2.2), (width * 0.12, 3.6))):
        L.box(name + f' parapet {k}', (x, y + 0.4, H + h / 2), (w, 0.8, h), win if k % 2 == 0 else trim, coll=coll)
    for s in (-1, 1):
        L.box(name + ' pilaster', (x + s * width * 0.2, y - 0.08, H / 2 + 0.6), (0.35, 0.2, H + 1.2), trim, coll=coll)
    if fin:
        L.box(name + ' fin', (x + fin, y - 0.6, H * 0.62), (0.22, 1.2, H * 0.62), trim, coll=coll)
    return H


def rail(name, x0, x1, y, z, coll, metal, glass=None, posts=1.6, height=1.0, wires=3):
    """A stainless railing: posts, a top rail and wires (or a glass panel)."""
    n = max(2, int((x1 - x0) / posts) + 1)
    for k in range(n):
        xx = x0 + (x1 - x0) * k / (n - 1)
        L.cylinder(name + ' post', (xx, y, z + height / 2), 0.025, height, metal, verts=10, coll=coll)
    L.cylinder(name + ' top', ((x0 + x1) / 2, y, z + height), 0.03, x1 - x0, metal, verts=12, rot=(0, math.radians(90), 0), coll=coll)
    if glass:
        L.box(name + ' glass', ((x0 + x1) / 2, y + 0.02, z + height * 0.48), (x1 - x0, 0.02, height * 0.85), glass, coll=coll)
    else:
        for w in range(1, wires + 1):
            L.cylinder(name + ' wire', ((x0 + x1) / 2, y, z + height * w / (wires + 1)), 0.006, x1 - x0, metal, verts=6,
                       rot=(0, math.radians(90), 0), coll=coll)


def neon(name, body, loc, size, color=PINK, strength=22, font=BODONI, spacing=1.12, tube=0.02, vertical=False, coll=None):
    """Bent-glass neon in a Vice typeface."""
    old = L.FONT
    L.FONT = font
    try:
        if vertical:
            body = '\n'.join(body)
        ob, back = L.neon_text(name, body, loc, size, color, strength=strength, spacing=spacing, tube=tube, coll=coll)
        if vertical:
            for o in (ob, back):
                o.data.space_line = 0.82
    finally:
        L.FONT = old
    return ob, back


def planks(name, x0, x1, y0, y1, z, coll, wood, width=0.16, gap=0.012, thick=0.06, along='X', rng=None):
    """Deck boards. along='X': long boards running across the frame; 'Y': running away from the camera."""
    rng = rng or random.Random(4)
    if along == 'X':
        y = y0
        while y < y1:
            seg_x = x0
            while seg_x < x1:
                ln = rng.uniform(3.0, 6.0)
                L.box(name, ((seg_x + min(x1, seg_x + ln)) / 2, y + width / 2, z - thick / 2),
                      (min(x1, seg_x + ln) - seg_x - gap, width - gap, thick), wood, coll=coll)
                seg_x += ln
            y += width
    else:
        x = x0
        while x < x1:
            L.box(name, (x + width / 2, (y0 + y1) / 2, z - thick / 2), (width - gap, y1 - y0, thick), wood, coll=coll)
            x += width
    L.box(name + ' gaps', ((x0 + x1) / 2, (y0 + y1) / 2, z - thick - 0.01), (x1 - x0, y1 - y0, 0.02), L.mat('Gap', (0.004, 0.003, 0.003)), coll=coll)


# ---------- golden hour (the revised Vice City direction) ----------

def hexc(h):
    """'#RRGGBB' (sRGB) to linear RGB for Blender."""
    h = h.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


LAVENDER, MAGENTA, CORAL, PEACH, SUN = (hexc(c) for c in ('#5B4BB7', '#C04FA5', '#FF7A8A', '#FFB35C', '#FFE29A'))
TURQUOISE = hexc('#25C7C2')
PASTELS = {k: hexc(v) for k, v in dict(flamingo='#F4A6B8', mint='#A8E6CF', peach='#FFC8A2', butter='#FFE8A3', sky='#A7D8F0',
                                       lilac='#C9B6E4', white='#F6F1E9').items()}


def golden_sky(strength=1.0, sun_x=-0.35, sun_disc=True, sun_power=6.0):
    """World: a sunset gradient (sun yellow at the horizon, peach, coral, magenta, lavender overhead), a low warm sun
    from the left so faces and facades catch gold, and a soft sun disc sitting on the horizon."""
    w = bpy.context.scene.world
    nt = w.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    absz = nt.nodes.new('ShaderNodeMath')
    absz.operation = 'ABSOLUTE'
    nt.links.new(sep.outputs['Z'], absz.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    stops = [(0.0, SUN), (0.035, PEACH), (0.09, CORAL), (0.2, MAGENTA), (0.45, LAVENDER)]
    cr.elements[0].position, cr.elements[0].color = stops[0][0], (*stops[0][1], 1)
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], (*stops[-1][1], 1)
    for pos, col in stops[1:-1]:
        e = cr.elements.new(pos)
        e.color = (*col, 1)
    nt.links.new(absz.outputs[0], ramp.inputs[0])
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs[1].default_value = strength
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], out.inputs[0])
    li = bpy.data.lights.new('Sun', 'SUN')
    li.color = (1.0, 0.62, 0.38)
    li.energy = sun_power
    li.angle = math.radians(2.0)
    ob = bpy.data.objects.new('Sun', li)
    bpy.context.scene.collection.objects.link(ob)
    # low in the sky, from the left and a little behind the camera, so the cast is lit three-quarter
    ob.rotation_euler = (math.radians(80), 0, math.radians(-65))
    if sun_disc:
        L.sphere('Sun disc', (sun_x * 400, 380, 9), 9, L.emission('Sun disc', (1.0, 0.85, 0.55), 6))


def golden_water(name='Water', depth=0.35, chop=0.25):
    """Vice water: glossy turquoise that mirrors the sunset; `depth` darkens the body colour."""
    return water(name, color=tuple(c * depth for c in TURQUOISE), rough=0.03, chop=chop)


def day_sky(strength=1.2, sun_power=9.0, haze=0.0016, haze_far=420):
    """Bleached, sun-faded midday: a hazy peach-white horizon rising to a washed lilac-blue, a hard high sun,
    shadows filled lilac by the sky, and a thin humid haze that fades the far shore."""
    w = bpy.context.scene.world
    nt = w.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    absz = nt.nodes.new('ShaderNodeMath')
    absz.operation = 'ABSOLUTE'
    nt.links.new(sep.outputs['Z'], absz.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.elements[0].position, cr.elements[0].color = 0.0, (*hexc('#FFEBD8'), 1)
    cr.elements[1].position, cr.elements[1].color = 0.5, (*hexc('#4F8FE8'), 1)
    e = cr.elements.new(0.06)
    e.color = (*hexc('#E6D9EE'), 1)
    e = cr.elements.new(0.2)
    e.color = (*hexc('#8DB6F2'), 1)
    nt.links.new(absz.outputs[0], ramp.inputs[0])
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs[1].default_value = strength
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], out.inputs[0])
    li = bpy.data.lights.new('Sun', 'SUN')
    li.color = (1.0, 0.94, 0.84)
    li.energy = sun_power
    li.angle = math.radians(1.0)
    ob = bpy.data.objects.new('Sun', li)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = (math.radians(42), 0, math.radians(-40))
    if haze:
        h = L.haze((-haze_far, 30, -3), (haze_far, haze_far, 120), density=haze, anisotropy=0.3, color=hexc('#F3E3E8'))
        h.visible_shadow = False
