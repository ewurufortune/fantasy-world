"""Renders the private-terminal street front for Classic's airports (assets/arrivals/<city>/jet.jpg and jet.jpg).

    pip install bpy pillow numpy        # Blender 5.x as a Python module
    python scripts/blender-arrivals/airport.py [--quick] [dusk|night]
    python scripts/blender-arrivals/finish_airports.py     # names each city's terminal, writes the jpgs

A long-range business jet parked at the private terminal at dusk, its airstair down, a red carpet running from the
stairs to the kerb. It replaces the flat painted jet fronts. The frame keeps the arrival scene's street front
layout (src/classic/places/entrance-plan.ts): 1200 x 800 units rendered at 1800 x 1200, kerb at y 600, the traffic
lane at 706 and the carpet meeting the kerb at x 820. The terminal's name board is left blank here and written per
city by finish_airports.py. Writes outputs/blender-arrivals/airport-<light>.png and airport-points.json (where the
door, the stair foot and the board land in the frame).
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'blender-aircraft'))
import bpy  # noqa: E402
from mathutils import Vector, Matrix  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402
from kit import reset, mat_principled, srgb, Mats, box, cyl, strut, sphere, decal  # noqa: E402
import aircraft  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'outputs', 'blender-arrivals')
W, H = 1800, 1200
UNIT = W / 1200  # pixels per art unit

# The camera: level (vertical lines stay vertical, like the painted fronts), 3.5 m up, 10.7 m back from the kerb.
CAM_Y, CAM_Z, LENS = -10.67, 3.5, 32.0
HORIZON = 250  # art units from the top
KERB_X = 2.2   # where the carpet meets the kerb (x 820 in the frame)


def emit(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*color, 1)
    e.inputs['Strength'].default_value = strength
    nt.links.new(e.outputs[0], o.inputs[0])
    return m


def slabs(name, color, line, scale, mortar=0.012, rough=0.75, offset=0.0):
    """Concrete in square slabs: a brick texture with no offset."""
    m = mat_principled(name, color, rough=rough)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.offset = offset
    br.squash = 1.0
    br.inputs['Color1'].default_value = (*color, 1)
    br.inputs['Color2'].default_value = (*[c * 0.93 for c in color], 1)
    br.inputs['Mortar'].default_value = (*line, 1)
    br.inputs['Scale'].default_value = scale
    br.inputs['Mortar Size'].default_value = mortar
    br.inputs['Brick Width'].default_value = 1.0
    br.inputs['Row Height'].default_value = 1.0
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 3.0
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 0.12
    nt.links.new(tc.outputs['Object'], br.inputs['Vector'])
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    nt.links.new(br.outputs['Color'], mix.inputs[6])
    nt.links.new(nz.outputs['Color'], mix.inputs[7])
    nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    return m


def plane_obj(name, verts, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata([Vector(v) for v in verts], [], [list(range(len(verts)))])
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def world(light):
    """Sky: deep violet overhead to a warm band at the horizon (dusk) or a blue-black night with a city glow."""
    s = bpy.context.scene
    w = bpy.data.worlds.new('Sky')
    s.world = w
    w.use_nodes = True
    nt = w.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputWorld')
    bg = nt.nodes.new('ShaderNodeBackground')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    cr = ramp.color_ramp
    stops = {
        'dusk': [(0.0, '#ffc287'), (0.03, '#f69a7c'), (0.09, '#cf6a93'), (0.2, '#7a4aa0'), (0.34, '#3a2a78'), (1.0, '#120d33')],
        'night': [(0.0, '#4a3a70'), (0.04, '#2c2556'), (0.14, '#171438'), (0.4, '#0b0a24'), (1.0, '#05051a')],
    }[light]
    cr.elements[0].position, cr.elements[0].color = stops[0][0], (*srgb(stops[0][1]), 1)
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], (*srgb(stops[-1][1]), 1)
    for p, c in stops[1:-1]:
        e = cr.elements.new(p)
        e.color = (*srgb(c), 1)
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.4 if light == 'dusk' else 0.9
    nt.links.new(bg.outputs[0], out.inputs[0])


def ground(M):
    # the road in front of the kerb, the kerb, then the apron
    asphalt = slabs('Asphalt', srgb('#2b2833'), srgb('#2b2833'), 0.2, rough=0.85)
    plane_obj('Road', [(-60, -30, 0), (60, -30, 0), (60, -0.25, 0), (-60, -0.25, 0)], asphalt)
    dash = mat_principled('Dash', srgb('#d9cfb4'), rough=0.6)
    for i in range(-20, 21):
        x = i * 3.0
        plane_obj(f'Dash{i}', [(x, -2.58, 0.004), (x + 1.6, -2.58, 0.004), (x + 1.6, -2.38, 0.004), (x, -2.38, 0.004)], dash)
    kerb = mat_principled('Kerb', srgb('#9c98a6'), rough=0.6)
    box('Kerb', (0, -0.12, 0.07), (120, 0.25, 0.14), kerb, bevel=0.02)
    apron = slabs('Apron', srgb('#85848f'), srgb('#5a5866'), 0.3, mortar=0.008)
    plane_obj('Apron', [(-60, 0, 0.0), (60, 0, 0.0), (60, 260, 0.0), (-60, 260, 0.0)], apron)
    # the painted taxi lead-in line and the stand's stop bar
    yellow = mat_principled('Taxi', srgb('#e6b43a'), rough=0.5)
    pts = [(-30, 15.5), (-6, 15.5), (0, 16.5), (6, 18.5), (40, 18.5)]
    for i in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        plane_obj(f'Taxi{i}', [(x0, y0 - 0.12, 0.004), (x1, y1 - 0.12, 0.004), (x1, y1 + 0.12, 0.004), (x0, y0 + 0.12, 0.004)], yellow)
    red = mat_principled('Safety', srgb('#b8333f'), rough=0.6)
    plane_obj('Safe', [(-22, 6.0, 0.004), (-9, 6.0, 0.004), (-9, 6.2, 0.004), (-22, 6.2, 0.004)], red)


def terminal(M, light):
    """The private terminal on the left: a two-storey glass box under a cantilevered roof with a long name board."""
    x0, x1, y0, h = -30.0, -4.0, 40.0, 9.3
    frame = mat_principled('Frame', srgb('#d8d4cf'), rough=0.35)
    glass = mat_principled('TermGlass', srgb('#1d2333'), rough=0.05, coat=1.0, spec=0.9)
    warm = emit('Interior', srgb('#ffcf8a'), 2.2 if light == 'dusk' else 3.2)
    dim = emit('InteriorDim', srgb('#f6b26b'), 1.0 if light == 'dusk' else 1.6)
    # the interior glow, set back behind the glass
    box('Inside', ((x0 + x1) / 2, y0 + 1.6, 2.6), (x1 - x0 - 0.6, 0.2, 4.4), warm)
    box('Inside2', ((x0 + x1) / 2, y0 + 1.6, 8.6), (x1 - x0 - 0.6, 0.2, 5.6), dim)
    box('Glass', ((x0 + x1) / 2, y0, h / 2), (x1 - x0, 0.1, h), glass)
    # mullions and the floor slab
    for i in range(19):
        x = x0 + (x1 - x0) * i / 18
        box(f'Mul{i}', (x, y0 - 0.08, h / 2), (0.14, 0.14, h), frame)
    box('Slab', ((x0 + x1) / 2, y0 - 0.1, 5.2), (x1 - x0, 0.3, 0.32), frame)
    # the roof: a deep white canopy reaching out over the entrance, its underside lit
    box('Roof', ((x0 + x1) / 2 + 0.6, y0 - 1.5, h + 0.45), (x1 - x0 + 3.4, 4.4, 0.9), frame, bevel=0.05)
    box('Board', ((x0 + x1) / 2 + 1.6, y0 - 3.72, h + 1.65), (x1 - x0 - 5.0, 0.25, 1.9), mat_principled('BoardBlank', srgb('#1a1626'), rough=0.4))
    for i in range(9):
        sphere(f'Down{i}', (x0 + 1.5 + i * 2.9, y0 - 2.9, h - 0.02), 0.18, emit(f'DL{i}', srgb('#fff0d0'), 12), scale=(1, 1, 0.25))
    # the tower and the main terminal, far behind
    concrete = mat_principled('Tower', srgb('#b7b0ba'), rough=0.5)
    cyl('TowerShaft', (14, 120, 14), 1.8, 28, concrete, seg=32)
    cyl('TowerCab', (14, 120, 29.5), 3.6, 3.2, mat_principled('Cab', srgb('#2a3346'), rough=0.05, coat=1.0), seg=32)
    cyl('TowerCap', (14, 120, 31.6), 4.0, 0.8, concrete, seg=32)
    sphere('TowerBeacon', (14, 120, 33.0), 0.5, emit('Beacon', srgb('#ff3030'), 30))
    far = mat_principled('FarTerm', srgb('#3b3550') if light == 'night' else srgb('#6d5c7e'), rough=0.6)
    box('FarTerm', (40, 140, 6), (90, 14, 12), far)
    lights = emit('FarLights', srgb('#ffd59a'), 4.0)
    for i in range(30):
        box(f'FarWin{i}', (-3 + i * 3.0, 132.9, 6.5), (1.8, 0.1, 2.2), lights)
    # apron floodlight masts
    pole = mat_principled('Pole', srgb('#6c6876'), metallic=0.6, rough=0.4)
    for x, y in ((-34, 34), (26, 48), (60, 90)):
        cyl(f'Mast{x}', (x, y, 11), 0.18, 22, pole, seg=16)
        box(f'Head{x}', (x, y - 0.3, 22.2), (2.2, 0.4, 0.8), pole)
        box(f'Lamp{x}', (x, y - 0.52, 22.0), (2.0, 0.05, 0.6), emit(f'Lamp{x}', srgb('#fff2d8'), 40))
    # runway edge lights, a dotted line far out
    edge = emit('Edge', srgb('#ffe4a8'), 20)
    for i in range(40):
        sphere(f'Edge{i}', (-80 + i * 6, 95, 0.25), 0.18, edge)
    blue = emit('Taxiway', srgb('#4aa3ff'), 20)
    for i in range(30):
        sphere(f'Blue{i}', (-40 + i * 5, 70, 0.2), 0.15, blue)


def jet(M):
    """A long-range business jet, built by the store's aircraft kit, placed nose right and turned toward the camera."""
    before = set(bpy.data.objects)
    kw = dict(aircraft.AIRCRAFT['gulfstream-g650'][1])
    st = aircraft.plane(M, **kw)
    # a gold cheat line under the windows and a deep blue belly band
    gold = mat_principled('Cheat', srgb('#c9a35a'), metallic=1.0, rough=0.2)
    navy = mat_principled('Belly', srgb('#1d2440'), rough=0.25, coat=1.0)
    decal(st, [[(-9.6, -0.16), (10.2, -0.16), (10.2, -0.08), (-9.6, -0.08)]], gold, 0.016, 'CheatLine', None, kw.get('power', 2.15))
    decal(st, [[(-10.4, -0.5), (9.6, -0.5), (9.0, -0.27), (-10.4, -0.27)]], navy, 0.014, 'BellyBand', None, kw.get('power', 2.15))
    parts = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    root = bpy.data.objects.new('Jet', None)
    bpy.context.collection.objects.link(root)
    for o in parts:
        o.parent = root
    k = 1.12
    yaw = math.radians(-25)  # nose toward the camera
    # model: nose at +11, ground at z = -2, door at x 7.4 on the -y side
    door_m = Vector((7.4, -1.0, 0.0))
    root.scale = (k, k, k)
    root.rotation_euler = (0, 0, yaw)
    target_door = Vector((4.0, 9.8, 0))  # where the door's outer face sits on the ground plan
    R = Matrix.Rotation(yaw, 4, 'Z')
    off = R @ (door_m * k)
    root.location = (target_door.x - off.x, target_door.y - off.y, 2.0 * k)
    bpy.context.view_layer.update()
    mw = root.matrix_world
    return mw, k, yaw


def far_jet():
    """A second jet parked out by the main terminal, for scale."""
    before = set(bpy.data.objects)
    aircraft.plane(Mats('#e9e6ef'), **dict(aircraft.AIRCRAFT['bombardier-global-7500'][1]))
    parts = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    root = bpy.data.objects.new('FarJet', None)
    bpy.context.collection.objects.link(root)
    for o in parts:
        o.parent = root
    root.scale = (1.1, 1.1, 1.1)
    root.rotation_euler = (0, 0, math.radians(200))
    root.location = (34, 74, 2.2)


def airstair(M, mw, k, yaw):
    """The open door, lit from inside, and the airstair down to the apron, then the carpet to the kerb."""
    door_c = mw @ Vector((7.4, -1.0, 0.0))
    sill = mw @ Vector((7.4, -1.0, -0.75))
    out = Vector((math.sin(yaw), -math.cos(yaw), 0))   # away from the fuselage, toward the camera
    along = Vector((math.cos(yaw), math.sin(yaw), 0))
    warm = emit('Doorway', srgb('#ffd9a0'), 6.0)
    dw, dh = 0.9 * k, 1.5 * k
    o = box('Doorway', door_c + out * 0.03, (dw * 0.96, 0.04, dh * 0.96), warm, rot=(0, 0, yaw))
    # a soft spill of light out of the door onto the stairs
    L = bpy.data.lights.new('DoorSpill', 'AREA')
    L.energy = 180
    L.size = 0.8
    L.color = srgb('#ffcf90')
    lo = bpy.data.objects.new('DoorSpill', L)
    bpy.context.collection.objects.link(lo)
    lo.location = door_c + out * 0.4
    lo.rotation_euler = (math.radians(70), 0, yaw)
    # steps: from the sill down to the ground, running out from the hull
    rise = sill.z
    n = 7
    step_h, step_d = rise / n, 0.3
    tread = mat_principled('Tread', srgb('#2b2a30'), rough=0.5)
    nose_edge = mat_principled('StepEdge', srgb('#e8e3d6'), metallic=0.8, rough=0.2)
    for i in range(n):
        c = Vector((sill.x, sill.y, 0)) + out * (0.15 + step_d * (i + 0.5))
        z = rise - step_h * (i + 1)
        box(f'Step{i}', (c.x, c.y, z + 0.03), (dw * 0.82, step_d, 0.06), tread, rot=(0, 0, yaw))
        box(f'Edge{i}', (c.x + out.x * step_d * 0.45, c.y + out.y * step_d * 0.45, z + 0.04), (dw * 0.82, 0.04, 0.07), nose_edge, rot=(0, 0, yaw))
    foot = Vector((sill.x, sill.y, 0)) + out * (0.15 + step_d * n)
    # side panels (the door's own skin, painted) and handrails
    for s in (-1, 1):
        a = Vector((sill.x, sill.y, rise)) + along * s * dw * 0.47
        b = foot + along * s * dw * 0.47
        verts = [a + Vector((0, 0, 0.12)), b + Vector((0, 0, 0.08)), b + Vector((0, 0, 0.0)), a - Vector((0, 0, 0.25))]
        p = plane_obj(f'StairSide{s}', verts, M.paint)
        sol = p.modifiers.new('sol', 'SOLIDIFY')
        sol.thickness = 0.04
        top = a + Vector((0, 0, 0.95))
        bot = b + Vector((0, 0, 0.85))
        strut(f'Rail{s}', top, bot, 0.025, M.chrome)
        for t in (0.15, 0.5, 0.85):
            p0 = a.lerp(b, t)
            strut(f'Post{s}{t}', p0 + Vector((0, 0, 0.05)), top.lerp(bot, t), 0.018, M.chrome)
    # the carpet: from the stair foot to the kerb
    carpet = mat_principled('Carpet', srgb('#c21f35'), rough=0.85)
    cw = 0.85
    kerb = Vector((KERB_X, -0.05, 0))
    side = Vector((1, 0, 0))
    fa = foot + along * -cw
    fb = foot + along * cw
    plane_obj('Carpet', [(kerb.x - cw, kerb.y, 0.012), (kerb.x + cw, kerb.y, 0.012), (fb.x, fb.y, 0.012), (fa.x, fa.y, 0.012)], carpet)
    gold = mat_principled('Brass', srgb('#d4a84a'), metallic=1.0, rough=0.18)
    rope = mat_principled('Rope', srgb('#8f1426'), rough=0.6)
    posts = []
    for s in (-1, 1):
        row = []
        for t in (0.0, 0.33, 0.66, 1.0):
            pt = Vector((kerb.x + s * (cw + 0.35), 0.5, 0)).lerp(foot + along * s * (cw + 0.35), t * 0.92)
            cyl(f'Stan{s}{t}', (pt.x, pt.y, 0.5), 0.035, 1.0, gold, seg=16)
            cyl(f'StanB{s}{t}', (pt.x, pt.y, 0.02), 0.16, 0.04, gold, seg=24)
            sphere(f'StanT{s}{t}', (pt.x, pt.y, 1.02), 0.06, gold)
            row.append(pt)
        for a, b in zip(row, row[1:]):
            mid = (a + b) / 2
            strut(f'Rope{s}{a.y:.1f}', (a.x, a.y, 0.92), (mid.x, mid.y, 0.7), 0.025, rope)
            strut(f'RopeB{s}{a.y:.1f}', (mid.x, mid.y, 0.7), (b.x, b.y, 0.92), 0.025, rope)
        posts.append(row)
    # wheel chocks and a small baggage cart for life
    chock = mat_principled('Chock', srgb('#e2b23a'), rough=0.6)
    for x in (-0.3, 0.3):
        g = mw @ Vector((-1.3 + x, 2.6, -2.0))
        box(f'Chock{x}', (g.x, g.y - 0.45, 0.1), (0.3, 0.25, 0.2), chock, rot=(0, 0, yaw))
    return {'door': door_c, 'sill': sill, 'foot': foot}


def lights(light):
    s = bpy.context.scene
    sun = bpy.data.lights.new('Sun', 'SUN')
    sun.energy = 2.0 if light == 'dusk' else 0.35
    sun.color = srgb('#ffc39a') if light == 'dusk' else srgb('#8fa2ff')
    sun.angle = math.radians(3)
    so = bpy.data.objects.new('Sun', sun)
    s.collection.objects.link(so)
    so.rotation_euler = (math.radians(72), 0, math.radians(150))
    # a broad soft fill from behind the camera so the jet's side reads
    for name, loc, energy, col, size in (('Fill', (6, -14, 9), 2600, '#d9d4ff', 14), ('Key', (-12, -4, 14), 2600, '#ffe2c4', 8)):
        L = bpy.data.lights.new(name, 'AREA')
        L.energy = energy * (1.0 if light == 'dusk' else 0.8)
        L.size = size
        L.color = srgb(col)
        o = bpy.data.objects.new(name, L)
        s.collection.objects.link(o)
        o.location = loc
        d = Vector((2, 14, 2)) - Vector(loc)
        o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    if light == 'night':
        for x, y in ((-34, 34), (26, 48)):
            L = bpy.data.lights.new(f'Flood{x}', 'SPOT')
            L.energy = 14000
            L.spot_size = math.radians(70)
            L.color = srgb('#fff0d6')
            o = bpy.data.objects.new(f'Flood{x}', L)
            s.collection.objects.link(o)
            o.location = (x, y - 1, 21.5)
            d = Vector((2, 12, 0)) - Vector(o.location)
            o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def camera():
    s = bpy.context.scene
    c = bpy.data.cameras.new('Cam')
    c.lens = LENS
    c.sensor_fit = 'HORIZONTAL'
    c.sensor_width = 36
    c.clip_end = 2000
    o = bpy.data.objects.new('Cam', c)
    s.collection.objects.link(o)
    o.location = (0, CAM_Y, CAM_Z)
    o.rotation_euler = (math.radians(90), 0, 0)
    # level camera; the horizon sits HORIZON units from the top
    c.shift_y = -(400 - HORIZON) / 800 * (H / W)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = W, H
    return o


def to_art(cam, p):
    s = bpy.context.scene
    u = world_to_camera_view(s, cam, Vector(p))
    return [round(u.x * 1200, 1), round((1 - u.y) * 800, 1)]


def main():
    args = sys.argv[1:]
    quick = '--quick' in args
    light = 'night' if 'night' in args else 'dusk'
    s = reset()
    s.render.film_transparent = False
    s.cycles.samples = 12 if quick else 40
    s.render.resolution_percentage = 50 if quick else 100
    M = Mats('#f4f3ef')
    world(light)
    ground(M)
    terminal(M, light)
    mw, k, yaw = jet(M)
    pts = airstair(M, mw, k, yaw)
    far_jet()
    lights(light)
    cam = camera()
    bpy.context.view_layer.update()
    os.makedirs(OUT, exist_ok=True)
    board = bpy.data.objects['Board']
    bb = [board.matrix_world @ Vector(c) for c in board.bound_box]
    xs = [to_art(cam, p)[0] for p in bb]
    ys = [to_art(cam, p)[1] for p in bb]
    info = {'door': to_art(cam, pts['door']), 'sill': to_art(cam, pts['sill']), 'foot': to_art(cam, pts['foot']),
            'kerb': to_art(cam, (KERB_X, 0, 0)), 'board': [min(xs), max(xs), min(ys), max(ys)],
            'person_at_door': round(to_art(cam, pts['sill'])[1] - to_art(cam, pts['sill'] + Vector((0, 0, 1.8)))[1], 1)}
    json.dump(info, open(os.path.join(OUT, 'airport-points.json'), 'w'), indent=1)
    print(info, flush=True)
    s.render.image_settings.color_mode = 'RGB'
    s.render.filepath = os.path.join(OUT, f'airport-{light}.png')
    bpy.ops.render.render(write_still=True)
    print('wrote', s.render.filepath, flush=True)


if __name__ == '__main__':
    main()
