"""Fantasy World's entrance fronts: the still at the top of every place's screen, for all twenty places of the Realms,
in the frame src/classic/places/entrance-plan.ts expects (1200 x 800 art units, ground from row 446, kerb at 600, the
door at x 820), with the camera of scripts/blender/vice_entrances.py (orthographic, tilted 30 degrees down).

    GL_PYPATH=~/CodeForge/blender-pylib /Applications/Blender.app/Contents/MacOS/Blender -b \
        --python scripts/blender-fantasy-world/fronts.py -- [winterfell bree ...] [--preview] [--resume]

Writes assets/arrivals/vicecity/<placeId>.webp (1800 x 1200) and outputs/fantasy-world/fronts.json (the box round each
front's built-in name, in art units, and the sky colour). The name built into each front is the place's name exactly.
"""
import json, math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import placekit as P             # noqa: E402
from placekit import (box, cyl, sphere, plane, rod, mesh, mat_plain, mat_textured, mat_wood, mat_emit, mat_water, mat_glass,   # noqa: E402
                      hexrgb, col, point_light, area_light, sun_light, world_color, stone, cobbles, flags, snow, grass, plaster,
                      planks, lit, iron, brass, cloth, banner, shield, tree, rock, barrel, crate, lantern, flame, figure, GOLD, CINZEL)
import roomkit                   # noqa: E402
import bpy                       # noqa: E402

K = 0.02
THETA = math.radians(30)
DOOR_X = (820 - 600) * K
OUTDIR = os.path.join(P.ROOT, 'assets', 'arrivals', 'vicecity')
os.makedirs(OUTDIR, exist_ok=True)
SIGNS = []


def art_depth(row):
    return -(row - 446) * K / math.sin(THETA)


def ax(x_art):
    return (x_art - 600) * K


def zr(row, y):
    """The height at depth y that lands on art row `row`."""
    return ((446 - row) * K - y * math.sin(THETA)) / math.cos(THETA)


KERB_Y = art_depth(600)

SKIES = {'golden': ['#FFE0B0', '#F8B888', '#D88E8A', '#8E7AA8', '#4E5288'],
         'dusk': ['#F2A070', '#C0607A', '#6A4A8A', '#2C2656', '#141432'],
         'night': ['#3A3A6A', '#22224A', '#141434', '#0C0C24', '#06061A'],
         'snow': ['#F4E4D4', '#E0CCC8', '#AEB0C8', '#7A84A8', '#4E5A86'],
         'ash': ['#FF7A2A', '#C0401A', '#5A1E14', '#2A100C', '#120806']}
SKY_TOP = {'golden': '#4E5288', 'dusk': '#141432', 'night': '#06061A', 'snow': '#4E5A86', 'ash': '#120806'}


def setup(look):
    sc = roomkit.reset(samples=40)
    P.gpu(sc)
    sc.render.resolution_x, sc.render.resolution_y = 1800, 1200
    cam = bpy.data.cameras.new('Camera'); cam.type = 'ORTHO'; cam.ortho_scale = 1200 * K; cam.sensor_fit = 'HORIZONTAL'; cam.clip_end = 600
    ob = bpy.data.objects.new('Camera', cam); sc.collection.objects.link(ob)
    d = (0, math.cos(THETA), -math.sin(THETA)); u = (0, math.sin(THETA), math.cos(THETA)); off = 46 * K
    ob.location = (0, -80 * d[1] + u[1] * off, -80 * d[2] + u[2] * off)
    ob.rotation_euler = (math.pi / 2 - THETA, 0, 0)
    sc.camera = ob
    colours = SKIES[look]
    m = bpy.data.materials.new('Sky card'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); cr = ramp.color_ramp; n = len(colours)
    cr.elements[0].position, cr.elements[0].color = 0.5, col(hexrgb(colours[0]))
    cr.elements[1].position, cr.elements[1].color = 1.0, col(hexrgb(colours[-1]))
    for i, c in enumerate(colours[1:-1], 1):
        e = cr.elements.new(0.5 + i / (n - 1) * 0.5); e.color = col(hexrgb(c))
    nt.links.new(sep.outputs['Y'], ramp.inputs[0])
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value = 1.0; nt.links.new(ramp.outputs[0], em.inputs[0])
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], out.inputs[0])
    cz = (46 * K - 30 * math.sin(THETA)) / math.cos(THETA)
    card = roomkit.plane('Sky card', (200, 20), (0, 30, cz), m, rot=(90 - 30, 0, 0))
    card.visible_shadow = False; card.visible_diffuse = False
    if look in ('golden', 'snow'):
        world_color(hexrgb('#C8A8A0'), 0.7)
        sun_light('Sun', (62, 0, -38), 3.6, hexrgb('#FFC080'), 2.0)
        area_light('Front fill', (0, -16, 6), (30, 6), 1400, hexrgb('#FFD8B0'), rot=(70, 0, 0))
    elif look == 'dusk':
        world_color(hexrgb('#6A5A8A'), 0.6)
        sun_light('Sun', (78, 0, -50), 1.8, hexrgb('#FF9A6A'), 2.0)
        area_light('Front fill', (0, -16, 6), (30, 6), 1100, hexrgb('#C8B0E0'), rot=(70, 0, 0))
    else:
        world_color(hexrgb('#3A3A6A' if look == 'night' else '#4A2418'), 0.8)
        sun_light('Moon', (50, 0, 30), 0.4, hexrgb('#A8B8FF' if look == 'night' else '#FF8A5A'), 2.0)
        area_light('Front fill', (0, -16, 6), (30, 6), 1800, hexrgb('#8A98D0' if look == 'night' else '#FF7A4A'), rot=(70, 0, 0))
    return sc


def ground(mat, edge=None):
    roomkit.plane('Ground', (60, 40), (0, -12, 0), mat)
    if edge:
        box('Kerb', (60, 0.3, 0.12), (0, KERB_Y, 0), edge)


def name(text, x_art, y_art, size, mat, y=-0.4, extrude=0.05, board=None, pad=(0.5, 0.3)):
    board = board or dark_board()
    size *= 1.2
    """Built-in lettering in Cinzel, centred on art point (x_art, y_art), on an optional board; its box is recorded."""
    cu = bpy.data.curves.new('Name ' + text, 'FONT')
    cu.body = text; cu.font = bpy.data.fonts.load(CINZEL); cu.size = size; cu.extrude = extrude
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_character = 1.05
    ob = bpy.data.objects.new('Name ' + text, cu); bpy.context.collection.objects.link(ob)
    cx, cz = ax(x_art), zr(y_art, y)
    ob.location = (cx, y, cz); ob.rotation_euler = (math.radians(90), 0, 0)
    cu.materials.append(mat)
    bpy.context.view_layer.update()
    w, h = ob.dimensions.x, ob.dimensions.y
    if board:
        box('Name board', (w + pad[0] * 2, 0.12, h + pad[1] * 2), (cx, y + 0.12, cz - h / 2 - pad[1]), board, bev=0.02)
        w += pad[0] * 2; h += pad[1] * 2
    top = 446 - ((cz + h / 2) * math.cos(THETA) + y * math.sin(THETA)) / K
    bot = 446 - ((cz - h / 2) * math.cos(THETA) + y * math.sin(THETA)) / K
    SIGNS.append([round(600 + (cx - w / 2) / K - 6), round(600 + (cx + w / 2) / K + 6), round(top - 6), round(bot + 6)])
    return ob


def gilt():
    """Painted gilt lettering: bright gold that glows a little, so the name reads from across the street at any hour."""
    m = mat_plain('gilt', '#F0C050', rough=0.35, metal=0.35, coat=0.5)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Emission Color'].default_value = col(hexrgb('#FFC860'))
    b.inputs['Emission Strength'].default_value = 1.6
    return m


def dark_board():
    return mat_wood('board', '#2a180c', '#140a04')


def gate(x, w, h, wood=None, arch=True, glow=None, frame=None):
    """A doorway at x: wooden doors (or a glowing opening) under a round arch."""
    wood = wood or mat_wood('gate-wood', '#5a3a20', '#2e1c0e', axis='Z')
    o = []
    if glow:
        o.append(box('Door glow', (w, 0.05, h), (x, -0.05, 0), lit('door-glow', glow, 2.2)))
        point_light('Door spill', (x, -1.2, 1.4), 220, hexrgb(glow), radius=0.6)
    else:
        o.append(box('Door', (w, 0.1, h), (x, -0.06, 0), wood))
        for k in range(3):
            o.append(box('Door strap', (w, 0.04, 0.08), (x, -0.13, 0.4 + k * h * 0.35), iron()))
    if arch:
        o.append(cyl('Door arch', w / 2, 0.06, (x, 0.0, h), lit('door-glow', glow, 2.2) if glow else wood, verts=32, rot=(90, 0, 0)))
        if frame:
            o.append(cyl('Arch surround', w / 2 + 0.3, 0.05, (x, 0.06, h), frame, verts=32, rot=(90, 0, 0)))
    if frame:
        box('Lintel shadow', (w + 0.6, 0.05, 0.12), (x, -0.08, h), frame)
        for sx in (-1, 1):
            o.append(box('Jamb', (0.3, 0.3, h), (x + sx * (w / 2 + 0.15), -0.1, 0), frame))
    return o


def windows(xs, zs, w, h, mat, frame=None):
    for x in xs:
        for z in zs:
            box('Window', (w, 0.05, h), (x, -0.03, z), mat)
            if frame:
                box('Window sill', (w + 0.2, 0.2, 0.1), (x, -0.1, z - 0.1), frame)


def castle_wall(mat, h, merlon=True, x0=-14, x1=14):
    box('Wall', (x1 - x0, 1.2, h), ((x0 + x1) / 2, 0.6, 0), mat)
    if merlon:
        x = x0
        while x < x1:
            box('Merlon', (0.8, 1.2, 0.8), (x + 0.4, 0.6, h), mat)
            x += 1.5


def tower(x, r, h, mat, roof=None, y=1.0):
    cyl('Tower', r, h, (x, y, 0), mat, verts=32)
    if roof:
        cyl('Tower roof', r * 1.2, r * 2.4, (x, y, h), roof, verts=32, r2=0.03)
    else:
        for k in range(8):
            a = k / 8 * math.tau
            box('Tower merlon', (0.6, 0.6, 0.7), (x + math.cos(a) * r * 0.9, y + math.sin(a) * r * 0.9, h), mat)


def torches(xs, z=2.6, power=120):
    for x in xs:
        cyl('Torch', 0.05, 0.5, (x, -0.35, z - 0.3), mat_wood('torch', '#4a2e18', '#2a180a'), verts=8)
        flame('Torch flame', x, -0.35, z + 0.2, 2.0, power)


# ---------------------------------------------------------------- the fronts
def f_winterfell(rng):
    look = 'snow'; setup(look)
    g = mat_textured('wf-g', '#7d7a74', '#64615c', 1.5, 0.85, bump=0.3)
    gs = stone('wf-s', '#7d7a74', '#64615c')
    ground(snow('wf-snow'))
    castle_wall(gs, 8.5)
    tower(-9.5, 2.6, 12, gs); tower(9.5, 2.6, 12, gs)
    for x in (-9.5, -4.0, 9.5):
        box('Snow cap', (1.6, 1.3, 0.25), (x, 0.4, 8.5), snow('wf-snow'))
    gate(DOOR_X, 2.8, 3.6, frame=gs)
    for x in (-5.0, 6.3):
        banner('WF banner', x, -0.2, 7.4, 1.0, 3.2, '#5a5e66', '#d8d6d0', 'mountain', '#9a9a9a')
    name('WINTERFELL', 600, 220, 1.1, gilt(), board=mat_plain('wf-plaque', '#3e3c3a', rough=0.7))
    torches((DOOR_X - 2.2, DOOR_X + 2.2))
    figure('WF guard', -7.0, -1.0, 1.8)
    return look


def f_castleblack(rng):
    look = 'snow'; setup(look)
    ground(snow('cb-snow'))
    box('The Wall', (60, 4, 24), (0, 12, 0), mat_textured('cb-ice', '#d8eaf6', '#a8c4dc', 2, 0.25, bump=0.4, coat=0.6))
    wood = mat_wood('cb-wood', '#3a2616', '#1e120a', axis='Z')
    box('Keep', (14, 6, 7), (0, 3, 0), stone('cb-stone', '#5e5852', '#46423d'))
    box('Timber hall', (8, 5, 3.4), (6.5, 2.5, 7), wood)
    gate(DOOR_X, 2.4, 3.2)
    name('CASTLE BLACK', 560, 260, 0.95, gilt(), board=dark_board())
    torches((DOOR_X - 1.9, DOOR_X + 1.9))
    rod('Lift rail', (-6, 6, 0), (-6, 9.8, 22), 0.08, wood)
    figure('CB brother', -3.0, -1.2, 1.8, hood=True)
    return look


def f_kingslanding(rng):
    look = 'golden'; setup(look)
    ground(cobbles('kl-c', '#9a8676', '#7a6858'))
    red = stone('kl-red', '#b0604a', '#94503e', grout='#5a3024')
    castle_wall(red, 9)
    tower(-8.5, 2.8, 13, red, mat_plain('kl-roof', '#7a2e22', rough=0.6)); tower(10, 2.4, 11, red, mat_plain('kl-roof', '#7a2e22', rough=0.6))
    gate(DOOR_X, 3.0, 3.8, frame=stone('kl-frame', '#c87a62', '#a8624e'))
    for x in (6.75,):
        banner('KL banner', x, -0.2, 8.0, 1.0, 3.6, '#8a1418', GOLD, 'sun')
    name("KING'S LANDING", 560, 215, 1.0, gilt(), board=dark_board())
    figure('KL gold cloak', -6.0, -1.2, 1.85, mat_plain('kl-gold', '#8a6420', rough=0.7))
    return look


def f_minastirith(rng):
    look = 'golden'; setup(look)
    white = mat_textured('mt-w', '#f0ece4', '#d8d2c6', 2, 0.6, bump=0.08)
    ground(flags('mt-f', '#e8e2d6', '#d6cfc2', '#9a9286', 1.0))
    castle_wall(white, 10, merlon=True)
    box('Upper tier', (30, 6, 8), (0, 8, 10), white)
    cyl('Citadel tower', 1.8, 22, (-4, 14, 10), white, verts=32)
    gate(DOOR_X, 3.2, 4.4, frame=white)
    for k in range(6):
        cyl('Pilaster', 0.3, 9, (-12 + k * 3.0, -0.2, 0), white, verts=16)
    name('MINAS TIRITH', 560, 210, 1.05, gilt())
    figure('MT guard 1', DOOR_X - 2.4, -0.8, 1.9, mat_plain('mt-black', '#1a1a20', rough=0.5)); figure('MT guard 2', DOOR_X + 2.4, -0.8, 1.9, mat_plain('mt-black', '#1a1a20', rough=0.5))
    return look


def f_rivendell(rng):
    look = 'golden'; setup(look)
    pale = mat_textured('rv-p', '#efe2c8', '#d8c8a8', 2, 0.6, bump=0.06)
    ground(flags('rv-f', '#e4d4b4', '#cdbd9c', '#8e8068', 0.8))
    box('House', (24, 6, 7), (-1, 3, 0), pale)
    box('Cornice', (24.4, 6.4, 0.4), (-1, 3, 7), pale)
    for x in (-8, -4, 0, 2.4, 6.4, 9.6):
        cyl('Slender column', 0.18, 6.6, (x, -0.6, 0), pale, verts=16)
    gate(DOOR_X, 2.6, 3.8, glow='#FFD8A0', frame=pale)
    leaf = mat_textured('rv-leaf', '#7a8a3a', '#a8862e', 6, 0.85, bump=0.3)
    for x in (-11.5, 11.5):
        tree('RV tree', x, -1.5, 8, 'oak', random.Random(int(x)), foliage=leaf)
    P.waterfall('RV falls', -9, 8, 0, 1.6, 16)
    name('RIVENDELL', 560, 225, 1.1, gilt())
    figure('RV elf', -5.5, -1.2, 1.9)
    return look


def f_hobbiton(rng):
    look = 'golden'; setup(look)
    ground(grass('hb-g', '#6e8a3a', '#56702a'))
    hill = mat_textured('hb-hill', '#6e8a3a', '#56702a', 3, 0.9, bump=0.4)
    sphere('Hill', 9, (0, 6, -3), hill, scale=(1.6, 0.8, 1.05), segs=48)
    door_o = cyl('Round door', 1.3, 0.2, (DOOR_X, -1.6, 1.3), mat_plain('hb-door', '#2e6a3a', rough=0.35, coat=0.5), verts=48, rot=(90, 0, 0))
    bpy.ops.mesh.primitive_torus_add(major_radius=1.38, minor_radius=0.12, location=(DOOR_X, -1.7, 1.3), rotation=(math.radians(90), 0, 0))
    bpy.context.object.data.materials.append(mat_wood('hb-frame', '#7a5230', '#46301a'))
    sphere('Knob', 0.1, (DOOR_X, -1.85, 1.3), brass(), segs=16)
    for x in (-1.2, 7.4):
        cyl('Round window', 0.7, 0.1, (x, -1.2, 1.6), lit('hb-win', '#ffd890', 1.4), verts=32, rot=(90, 0, 0))
    wood = mat_wood('hb-fence', '#8a6a3a', '#5a4220')
    for k in range(14):
        box('Picket', (0.1, 0.1, 0.9), (-10 + k * 0.9, -4, 0), wood)
    box('Fence rail', (12, 0.08, 0.08), (-4, -4, 0.6), wood)
    flowers = [mat_plain(f'hb-fl{k}', c, rough=0.6) for k, c in enumerate(('#e84a5a', '#f4d03a', '#e8e8f8', '#a04ad8'))]
    for k in range(40):
        sphere('Flower', 0.12, (rng.uniform(-11, 11), rng.uniform(-5, -3.2), 0.15), flowers[k % 4], segs=8)
    box('Signpost', (0.15, 0.15, 2.6), (-4, -3.0, 0), wood)
    name('HOBBITON', 400, 300, 0.75, gilt(), y=-3.2, board=dark_board(), pad=(0.3, 0.2))
    return look


def inn(rng, look, text_, sub=None, wall_c=('#d8c4a0', '#c0a882'), x_name=560, snowy=False):
    setup(look)
    ground(snow('inn-snow') if snowy else cobbles('inn-c', '#8a8070', '#6a6254'))
    timber = mat_wood('inn-timber', '#3a2616', '#1e120a')
    box('Inn', (22, 6, 9.5), (0, 3, 0), plaster('inn-plaster', *wall_c))
    for x in (-10.8, -6, -1.5, 3, 7.5, 10.8):
        box('Post', (0.3, 0.2, 9.5), (x, -0.08, 0), timber)
    for z in (3.4, 6.6):
        box('Rail', (22, 0.2, 0.3), (0, -0.08, z), timber)
    roofm = mat_plain('inn-roof', '#4a3a2e' if not snowy else '#e8eef6', rough=0.8)
    box('Eave', (23, 1.2, 0.35), (0, -0.3, 9.5), roofm)
    box('Roof', (23, 7, 0.4), (0, 3.2, 9.6), roofm, rot=(-28, 0, 0))
    windows((-8.4, -3.8, 5.3, 9.2), (1.2, 4.2, 7.2), 1.4, 1.4, lit('inn-win', '#ffc070', 1.8))
    gate(DOOR_X, 2.2, 2.8, glow='#FFC070', arch=False)
    lantern('Inn lantern l', DOOR_X - 1.8, -0.4, 2.6, 90, hang=False); lantern('Inn lantern r', DOOR_X + 1.8, -0.4, 2.6, 90, hang=False)
    if sub:
        name(sub, x_name, 255, 0.45, gilt(), board=dark_board(), pad=(0.4, 0.15))
        name(text_, x_name, 300, 0.85, gilt(), board=dark_board())
    else:
        name(text_, x_name, 280, 0.95, gilt(), board=dark_board())
    return look


def f_bree(rng):
    look = 'dusk'; setup(look)
    ground(cobbles('br-c', '#7a7062', '#5e564a'))
    wood = mat_wood('br-pal', '#5a3c22', '#33200f', axis='Z')
    for k in range(30):
        x = -14 + k * 0.6
        if abs(x - DOOR_X) < 2.0:
            continue
        cyl('Palisade', 0.3, 6.5 + (k % 3) * 0.3, (x, 0.5, 0), wood, verts=10)
        cyl('Stake tip', 0.3, 0.6, (x, 0.5, 6.5 + (k % 3) * 0.3), wood, verts=10, r2=0.02)
    box('Gate beam', (5, 0.6, 0.6), (DOOR_X, 0.3, 4.4), wood)
    for sx in (-1, 1):
        box('Gate post', (0.6, 0.6, 5.0), (DOOR_X + sx * 2.2, 0.3, 0), wood)
    gate(DOOR_X, 3.6, 4.2, glow='#FFB060', arch=False)
    for k in range(3):
        box('Roof beyond', (5, 4, 3), (-8 + k * 6, 8, 5), plaster('br-house', '#c8b08a', '#a89068'))
    name('BREE', 820, 205, 1.2, gilt(), board=dark_board())
    torches((DOOR_X - 2.9, DOOR_X + 2.9), 4.0)
    figure('Gatekeeper', DOOR_X - 3.4, -1.2, 1.75, hood=True)
    return look


def f_home(rng):
    look = inn(rng, 'dusk', 'THE PRANCING PONY', sub='YOUR ROOM AT', wall_c=('#c8b08a', '#a89068'))
    figure('Wren', -6.0, -1.0, 1.65)
    return look


def f_hogsmeade(rng):
    look = inn(rng, 'snow', 'HOGSMEADE', wall_c=('#c8a882', '#a88a64'), snowy=True)
    for k in range(6):
        tree('HS pine', -13 + (k % 2) * 26, 2 + k, 7, 'pine', random.Random(k), snowy=True)
    return look


def f_hogwarts(rng):
    look = 'night'; setup(look)
    gs = stone('hw-s', '#7a7064', '#5e564c')
    ground(flags('hw-f', '#6e6660', '#58524c', '#2a2622', 1.0))
    castle_wall(gs, 9, merlon=False)
    roof = mat_plain('hw-roof', '#2a3046', rough=0.5)
    tower(-9.5, 2.6, 14, gs, roof); tower(9.5, 2.2, 16, gs, roof); tower(-5.6, 1.4, 18, gs, roof, y=3.0)
    windows((-11, -6.5, -3, 1, 6.5), (2.2, 5.6), 0.8, 1.6, lit('hw-win', '#ffc070', 2.2))
    gate(DOOR_X, 3.0, 4.2, glow='#FFC070', frame=gs)
    name('HOGWARTS', 560, 225, 1.05, gilt())
    torches((DOOR_X - 2.4, DOOR_X + 2.4), 3.0)
    for k in range(40):
        sphere('Star', 0.05, (rng.uniform(-12, 12), 20, rng.uniform(14, 22)), lit('star', '#ffffff', 8), segs=6)
    figure('HW student', -5, -1, 1.65, hood=True)
    return look


def f_novigrad(rng):
    look = 'golden'; setup(look)
    ground(cobbles('nv-c', '#8e8a82', '#6e6a62'))
    st = stone('nv-s', '#a8a49a', '#8a867c')
    castle_wall(st, 8)
    tower(-9, 2.5, 12, st, mat_plain('nv-roof', '#8a3a2a', rough=0.6)); tower(9.5, 2.5, 12, st, mat_plain('nv-roof', '#8a3a2a', rough=0.6))
    gate(DOOR_X, 3.0, 3.8, frame=st)
    for k in range(4):
        box('House beyond', (4, 4, 6), (-6 + k * 4.2, 6, 6), plaster(f'nv-h{k}', '#e2d4b4', '#c8b490'))
    for x in (-5.3,):
        banner('NV banner', x, -0.2, 7.2, 1.3, 3.2, '#2a4a7a', '#e8e0c8', 'key')
    name('NOVIGRAD', 560, 220, 1.05, gilt(), board=dark_board())
    figure('NV guard', -6.5, -1.0, 1.8)
    return look


def f_kaermorhen(rng):
    look = 'golden'; setup(look)
    ground(mat_textured('km-g', '#6e6658', '#544c40', 4, 0.9, bump=0.3))
    old = stone('km-s', '#7a766e', '#5e5a54')
    box('Mountains', (80, 6, 20), (0, 30, 0), mat_textured('km-mt', '#5a6070', '#3e4452', 1, 0.9))
    castle_wall(old, 7.5, x0=-14, x1=4)
    box('Broken wall', (8, 1.2, 4.5), (10, 0.6, 0), old)
    tower(-8, 2.8, 12, old)
    gate(DOOR_X, 2.8, 3.6, frame=old)
    for k in range(6):
        rock('KM rubble', 6 + k * 1.2, -1.0, 0.5, old)
    name('KAER MORHEN', 520, 235, 0.95, gilt(), board=dark_board())
    figure('KM witcher', -4, -1.2, 1.85)
    return look


def f_cairparavel(rng):
    look = 'golden'; setup(look)
    white = mat_textured('cp-w', '#f0e8d8', '#d8ccb6', 2, 0.6, bump=0.06)
    ground(flags('cp-f', '#e8e0d0', '#d4c8b4', '#9a8e7a', 1.0))
    plane('Sea', (80, 30), (0, 20, -0.3), mat_water('cp-sea', '#2a5a8a'))
    castle_wall(white, 9, x0=-12, x1=12)
    roof = mat_plain('cp-roof', '#b08a2a', rough=0.35, metal=0.6)
    tower(-9, 2.4, 13, white, roof); tower(9, 2.4, 13, white, roof); tower(-3, 1.8, 15, white, roof)
    gate(DOOR_X, 3.0, 4.0, frame=white)
    for x in (-5.2,):
        banner('CP banner', x, -0.2, 7.6, 1.2, 3.4, '#8a1e1e', GOLD, 'sun')
    name('CAIR PARAVEL', 560, 215, 1.0, gilt())
    return look


def f_lanternwaste(rng):
    look = 'snow'; setup(look)
    ground(snow('lw-snow'))
    for k in range(22):
        x = rng.uniform(-12, 12); y = rng.uniform(-1, 10)
        if abs(x - DOOR_X) < 1.5 and y < 3:
            continue
        tree('LW pine', x, y, rng.uniform(5, 9), 'pine', random.Random(k), snowy=True)
    ir = iron()
    cyl('Lamp-post', 0.08, 3.6, (DOOR_X, -1.0, 0), ir, verts=16)
    box('Lamp cage', (0.4, 0.4, 0.55), (DOOR_X, -1.0, 3.6), mat_glass('lw-g', '#ffe0a0', 0.15))
    sphere('Lamp flame', 0.1, (DOOR_X, -1.0, 3.88), lit('lw-f', '#FFC46A', 40), segs=12)
    cyl('Lamp cap', 0.32, 0.25, (DOOR_X, -1.0, 4.15), ir, verts=16, r2=0.05)
    point_light('Lamp light', (DOOR_X, -1.4, 3.9), 300, hexrgb('#FFB060'), radius=0.1)
    wood = mat_wood('lw-sign', '#5a3a20', '#2e1c0e')
    box('Sign post', (0.15, 0.15, 3.2), (-1.2, -1.5, 0), wood)
    name('THE LANTERN WASTE', 520, 300, 0.7, gilt(), y=-1.7, board=dark_board(), pad=(0.3, 0.2))
    return look


def f_mountdoom(rng):
    look = 'ash'; setup(look)
    ash = mat_textured('md-ash', '#3a302c', '#221c1a', 5, 0.95, bump=0.5)
    ground(ash)
    rockm = mat_textured('md-rock', '#2a2422', '#141010', 3, 0.9, bump=0.6)
    cyl('Cone', 22, 24, (0, 16, -4), rockm, verts=48, r2=4)
    box('Rock face', (30, 3, 9), (0, 1.5, 0), rockm)
    gate(DOOR_X, 3.0, 4.2, glow='#FF5A10', arch=True)
    point_light('Door fire', (DOOR_X, -0.5, 2), 1500, hexrgb('#FF5A1A'), radius=1.0)
    lava = mat_emit('md-lava', '#ff4a0a', 6)
    mesh('Lava', [(-11, -1.5, 0.02), (-10.3, -1.5, 0.02), (-8.6, -9, 0.02), (-9.6, -9, 0.02)], [(0, 1, 2, 3)], lava)
    for k in range(10):
        rock('MD boulder', rng.uniform(-12, 12), rng.uniform(-6, -1.5), rng.uniform(0.3, 0.9), rockm)
    name('MOUNT DOOM', 560, 240, 1.0, gilt(), board=mat_plain('md-slab', '#1a1412', rough=0.9))
    return look


def f_club(rng):
    look = 'night'; setup(look)
    ground(cobbles('ch-c', '#5a5450', '#3e3a36'))
    box('Cabaret', (22, 6, 9), (0, 3, 0), plaster('ch-p', '#6a2a3a', '#4a1e2a'))
    for x in (-10.8, -5, 0, 5, 10.8):
        box('Post', (0.3, 0.2, 9), (x, -0.08, 0), mat_wood('ch-t', '#2a1a10', '#140c06'))
    windows((-8, -2.5, 7.5), (1.4, 5.0), 1.6, 1.6, lit('ch-win', '#ffb070', 2.2))
    box('Canopy', (6, 1.6, 0.15), (DOOR_X, -0.8, 3.4), cloth('ch-canopy', '#8a1424'))
    gate(DOOR_X, 2.2, 3.0, glow='#FFB070', arch=False)
    for k in range(8):
        lantern('String lantern', -10 + k * 2.8, -0.5, 6.6, 40, hang=False)
    name('THE CHAMELEON', 560, 230, 0.95, gilt(), board=mat_plain('ch-board', '#2a0e14', rough=0.5))
    figure('CH patron', -6, -1.2, 1.7); figure('CH patron 2', -4.8, -1.4, 1.65, hood=True)
    return look


def f_events(rng):
    look = 'golden'; setup(look)
    ground(grass('tg-g', '#7a8a3e', '#5e6e2c'))
    wood = mat_wood('tg-w', '#7a5230', '#46301a')
    for k, (x, c) in enumerate(((-9, '#1e3a7a'), (-3.5, '#8a1e1e'), (11, '#1e6a3a'))):
        cyl('Pavilion', 2.4, 3.2, (x, 4, 0), cloth(f'tg-p{k}', c), verts=16)
        cyl('Pavilion roof', 2.7, 2.2, (x, 4, 3.2), cloth(f'tg-r{k}', '#e8d8b0'), verts=16, r2=0.05)
    for sx in (-1, 1):
        box('Gate tower', (1.2, 1.2, 7.5), (DOOR_X + sx * 2.6, 0, 0), wood)
    box('Gate beam', (6.4, 1.0, 1.2), (DOOR_X, 0, 6.3), wood)
    box('Gate cloth', (5, 0.1, 1.0), (DOOR_X, -0.55, 5.1), cloth('tg-gc', '#8a1e1e'))
    for k in range(9):
        x = -12 + k * 2.6
        rod('Pennant pole', (x, 1.5, 0), (x, 1.5, 6), 0.04, wood)
        mesh('Pennant', [(x, 1.5, 5.9), (x + 1.4, 1.5, 5.6), (x, 1.5, 5.3)], [(0, 1, 2)], cloth(f'tg-pen{k % 3}', ['#8a1e1e', '#1e3a7a', '#b08a1e'][k % 3]))
    name('THE TOURNEY GROUNDS', 780, 160, 0.72, gilt(), y=-0.7, board=dark_board(), pad=(0.3, 0.2))
    figure('TG knight', -6, -1, 1.9)
    return look


def f_court(rng):
    look = 'golden'; setup(look)
    ground(flags('sc-f', '#9a8070', '#7e6858', '#4a3a2e', 1.0))
    red = stone('sc-red', '#a8584a', '#8a4a3e', grout='#5a3024')
    castle_wall(red, 10)
    tower(-9, 2.8, 14, red, mat_plain('sc-roof', '#6a2a22', rough=0.6))
    windows((-4, 0, 4), (5.0,), 0.9, 1.8, lit('sc-win', '#ffc070', 1.4))
    gate(DOOR_X, 2.6, 3.6, frame=stone('sc-fr', '#c87a62', '#a8624e'))
    banner('SC banner', -6.0, -0.2, 8.2, 1.2, 3.0, '#7a1418', GOLD, 'sun')
    name('THE SMALL COUNCIL CHAMBER', 600, 175, 0.62, gilt(), board=dark_board(), pad=(0.35, 0.2))
    figure('SC guard', DOOR_X - 2.2, -0.8, 1.85)
    return look


def f_police(rng):
    look = 'golden'; setup(look)
    ground(cobbles('gc-c', '#8a7e6e', '#6a6052'))
    st = stone('gc-s', '#8a7e6e', '#6e6456')
    box('Barracks', (24, 6, 8), (0, 3, 0), st)
    crenel = 0
    x = -12
    while x < 12:
        box('Merlon', (0.8, 1.0, 0.8), (x + 0.4, 0.2, 8), st); x += 1.5
    windows((-9, -5, -1, 4.0, 8.5), (4.6,), 0.7, 1.2, lit('gc-win', '#ffb060', 1.2))
    gate(DOOR_X, 2.6, 3.4, frame=st)
    for x in (-6.4, -8.6):
        banner('GC banner', x, -0.2, 7.2, 1.2, 3.2, '#c8962a', '#3a1a10', 'tower', '#3a1a10')
    name("THE GOLD CLOAKS' BARRACKS", 600, 175, 0.6, gilt(), board=dark_board(), pad=(0.35, 0.2))
    figure('GC 1', DOOR_X - 2.2, -0.8, 1.85, mat_plain('gc-gold', '#8a6420', rough=0.7)); figure('GC 2', DOOR_X + 2.2, -0.8, 1.85, mat_plain('gc-gold', '#8a6420', rough=0.7))
    return look


def f_yacht(rng):
    look = 'golden'; setup(look)
    white = mat_textured('gh-w', '#f2eee4', '#dcd6c8', 2, 0.5, bump=0.05)
    roomkit.plane('Quay', (60, 8), (0, -2, 0), flags('gh-f', '#e8e2d8', '#d4cec2', '#9a9286', 1.2))
    roomkit.plane('Water', (60, 30), (0, -20, -0.6), mat_water('gh-sea', '#4a6a8a'))
    box('Quay edge', (60, 0.4, 0.6), (0, -6, -0.6), white)
    for k, (x, h) in enumerate(((-10, 14), (-6, 9), (10, 12))):
        cyl('Haven tower', 1.6, h, (x, 3, 0), white, verts=24)
        cyl('Haven roof', 1.8, 3, (x, 3, h), mat_plain('gh-roof', '#8a9ab0', rough=0.4), verts=24, r2=0.05)
    box('Arch wall', (8, 1, 7), (DOOR_X, 0.5, 0), white)
    gate(DOOR_X, 3.0, 4.2, glow='#FFE0B0', frame=white)
    # the ship moored at the quay: a white hull and a tall mast with its sail
    box('Hull', (9, 2.2, 1.4), (-2.5, -8.0, -0.8), mat_plain('gh-hull', '#f4f0e6', rough=0.3, coat=0.5), bev=0.4)
    cyl('Mast', 0.12, 9, (-2.5, -8.0, 0.6), mat_wood('gh-mast', '#c8b090', '#9a8060'), verts=12)
    mesh('Sail', [(-2.4, -8.0, 1.6), (1.6, -7.6, 2.0), (-2.4, -8.0, 9.0)], [(0, 1, 2)], mat_plain('gh-sail', '#f6f2ea', rough=0.8))
    name('THE GREY HAVENS', 800, 250, 0.7, gilt(), y=-0.3, board=mat_plain('gh-board', '#6a7a8e', rough=0.6), pad=(0.3, 0.15))
    name('YOUR SHIP AT', 800, 205, 0.4, gilt(), y=-0.3, board=mat_plain('gh-board', '#6a7a8e', rough=0.6), pad=(0.3, 0.1))
    return look


FRONTS = {'winterfell': f_winterfell, 'castleblack': f_castleblack, 'kingslanding': f_kingslanding, 'minastirith': f_minastirith,
          'rivendell': f_rivendell, 'hobbiton': f_hobbiton, 'bree': f_bree, 'hogwarts': f_hogwarts, 'hogsmeade': f_hogsmeade,
          'novigrad': f_novigrad, 'kaermorhen': f_kaermorhen, 'cairparavel': f_cairparavel, 'lanternwaste': f_lanternwaste,
          'mountdoom': f_mountdoom, 'club': f_club, 'events': f_events, 'home': f_home, 'court': f_court, 'police': f_police,
          'yacht': f_yacht}
WATER = {'yacht'}


def render(front, preview):
    SIGNS.clear()
    rng = random.Random(sum(map(ord, front)) * 31)
    look = FRONTS[front](rng)
    s = bpy.context.scene
    s.cycles.samples = 16 if preview else (40 if '--full' in P.ARGS else 24)
    s.render.resolution_percentage = 40 if preview else (100 if '--full' in P.ARGS else 67)
    png = os.path.join(P.OUT, f'front-{front}.png')
    s.render.filepath = png
    bpy.ops.render.render(write_still=True)
    from PIL import Image, ImageFilter
    im = Image.open(png).convert('RGB')
    im = roomkit.add_bloom(im, 0.3)
    im = im.filter(ImageFilter.ModeFilter(5)).filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=3))
    if preview:
        im.save(os.path.join(P.OUT, f'front-{front}-preview.jpg'), quality=85)
    else:
        im = im.resize((1800, 1200), Image.LANCZOS)
        im.save(os.path.join(OUTDIR, f'{front}.webp'), 'WEBP', quality=80, method=6)
        im.resize((600, 400), Image.LANCZOS).save(os.path.join(P.PREVIEWS, f'front-{front}.jpg'), quality=85)
    xs = [b[0] for b in SIGNS] + [b[1] for b in SIGNS]
    ys = [b[2] for b in SIGNS] + [b[3] for b in SIGNS]
    box_ = [max(0, min(xs)), min(1200, max(xs)), max(0, min(ys)), max(ys)] if SIGNS else None
    d = {'sign': box_, 'sky': SKY_TOP[look]}
    if front in WATER:
        d['water'] = True
    return d


if __name__ == '__main__':
    argv = P.ARGS
    preview = '--preview' in argv
    names = [a for a in argv if not a.startswith('--')] or list(FRONTS)
    jpath = os.path.join(P.OUT, 'fronts.json')
    data = json.load(open(jpath)) if os.path.exists(jpath) else {}
    for n in names:
        if '--resume' in argv and os.path.exists(os.path.join(OUTDIR, f'{n}.webp')) and n in data:
            continue
        r = render(n, preview)
        if not preview:
            data[n] = r
            json.dump(data, open(jpath, 'w'), indent=1)
        print('FRONT', n, json.dumps(r), flush=True)
