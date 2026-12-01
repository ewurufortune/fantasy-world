"""Backstory scenes for the Classic "Where did you come from?" step (src/classic/ClassicOrigin.tsx).

One small, lit vignette per backstory in strategy/classic-data/career-paths.js ORIGINS. Each is a portrait
1080x1440 render with open floor in the middle, where the player's own character stands on screen.

    pip install bpy pillow numpy        # Blender 5.x as a Python module
    python scripts/blender-origins/origins.py [id ...] [--quick]

Writes assets/scene/origins/<id>.jpg (the full scene), thumbs/<id>.jpg (the filmstrip) and outputs/blender-origins/<id>.png previews.
"""
import math, os, random, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'blender-rooms'))
import roomkit as rk
from roomkit import (box, cyl, sphere, plane, wall_plane, rod, text, mat_plain, mat_emit, mat_glass, mat_wood,
                     mat_planks, mat_tiles, mat_textured, mat_marble, area_light, point_light, spot_light, sun_light,
                     world_color, world_sky, hexrgb, boolean_cut)
import bpy

rk.W, rk.H = 1080, 1440
CAM_H, HORIZON, LENS = 1.25, 600, 26
OUT = os.path.join(rk.ROOT, 'assets', 'scene', 'origins')
PREVIEW = os.path.join(rk.ROOT, 'outputs', 'blender-origins')


def beam_mat(name, color, strength=0.6, alpha=0.25):
    """A soft visible light shaft: emission blended with transparency."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*hexrgb(color), 1)
    e.inputs['Strength'].default_value = strength
    t = nt.nodes.new('ShaderNodeBsdfTransparent')
    # fade along the beam's length with the generated Z coordinate
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (1 - alpha * 0.15, 1 - alpha * 0.15, 1 - alpha * 0.15, 1)
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = (1 - alpha, 1 - alpha, 1 - alpha, 1)
    nt.links.new(sep.outputs['Z'], ramp.inputs[0])
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(ramp.outputs[0], mix.inputs[0])
    nt.links.new(e.outputs[0], mix.inputs[1])
    nt.links.new(t.outputs[0], mix.inputs[2])
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(mix.outputs[0], o.inputs[0])
    return m


def beam(name, top, bottom, r_top, r_bottom, mat):
    """Light shaft from `top` to `bottom` (a cone)."""
    return rod(name, bottom, top, r_bottom, mat, verts=32, r2=r_top)


def start(samples=48, exposure=0.0):
    rk.reset(samples=samples, exposure=exposure)
    rk.camera(CAM_H, HORIZON, LENS)


def render(id_):
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(PREVIEW, exist_ok=True)
    png = os.path.join(PREVIEW, id_ + '.png')
    sc = bpy.context.scene
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    from PIL import Image
    im = Image.open(png).convert('RGB')
    if im.width != rk.W:
        im = im.resize((rk.W, rk.H), Image.LANCZOS)
    im = rk.add_bloom(im, 0.28)
    im.save(os.path.join(OUT, id_ + '.jpg'), quality=84, optimize=True, progressive=True)
    print('RENDERED', id_)


# ---------------------------------------------------------------- 1. small-town voice: the chapel
def small_town():
    start(exposure=-0.4)
    world_color(hexrgb('#2a1c12'), 0.25)
    back = 6.0
    floor = mat_planks('chapel-floor', '#a06c3e', '#6e4423', '#2d1a0e', plank=(2.2, 0.14))
    plaster = mat_textured('chapel-plaster', '#efe2c9', '#d9c7a6', scale=4, rough=0.9, bump=0.12)
    pew_wood = mat_wood('pew', '#7a4524', '#3e1f0c', 5, rough=0.3, coat=0.7)
    plane('Floor', (14, 14), (0, 3, 0), floor)
    wall = box('Back wall', (14, 0.3, 7), (0, back + 0.15, 0), plaster)
    box('Wainscot', (14, 0.06, 1.0), (0, back - 0.02, 0), pew_wood, bev=0.01)
    for x in (-3.4, 3.4):
        box(f'Side wall {x}', (0.3, 10, 7), (x * 1.0 + (0.15 if x > 0 else -0.15), 1.5, 0), plaster)
    # tall arched stained-glass window, behind and above where the singer stands
    glass_cols = ['#d23b3b', '#e8a93a', '#2f6fc7', '#3a9a5b', '#8a3fb5', '#f0d36a']
    random.seed(3)
    cut = box('Window cut', (1.3, 1.0, 3.0), (0, back, 1.6))
    arch = cyl('Window arch cut', 0.65, 1.0, (0, back + 0.5, 4.6), rot=(90, 0, 0), verts=48)
    boolean_cut(wall, cut); boolean_cut(wall, arch)
    cut.hide_render = arch.hide_render = True
    cut.hide_viewport = arch.hide_viewport = True
    for i in range(6):
        for j in range(12):
            c = random.choice(glass_cols)
            box(f'Pane {i}-{j}', (0.2, 0.02, 0.25), (-0.54 + i * 0.216, back + 0.1, 1.6 + j * 0.26), mat_emit(f'pane-{c}', c, 6.0))
    for k in range(9):
        a = math.radians(k * 22.5)
        box(f'Arch pane {k}', (0.22, 0.02, 0.22), (math.cos(a) * 0.4, back + 0.1, 4.6 + math.sin(a) * 0.4), mat_emit(f'pane-a{k}', glass_cols[k % 6], 6.0))
    lead = mat_plain('lead', '#1b1410', rough=0.6)
    for i in range(7):
        box(f'Mullion {i}', (0.025, 0.04, 3.1), (-0.65 + i * 0.216, back + 0.08, 1.6), lead)
    for j in range(13):
        box(f'Transom {j}', (1.3, 0.04, 0.02), (0, back + 0.08, 1.6 + j * 0.26), lead)
    box('Sill', (1.6, 0.25, 0.08), (0, back - 0.05, 1.52), plaster, bev=0.01)
    sun_light('Window sun', (-62, 0, 180), 6.0, (1.0, 0.86, 0.62), 2.0)
    shaft = beam_mat('shaft', '#ffd79a', 0.9, 0.22)
    beam('Shaft', (0, back + 0.2, 3.6), (0, 2.8, 0.0), 0.8, 1.3, shaft)
    # pews receding on both sides
    for side in (-1, 1):
        for k in range(4):
            y = 1.2 + k * 1.15
            x = side * 2.25
            box(f'Pew seat {side}{k}', (1.9, 0.42, 0.06), (x, y, 0.44), pew_wood, bev=0.01)
            box(f'Pew back {side}{k}', (1.9, 0.06, 0.55), (x, y + 0.22, 0.5), pew_wood, bev=0.01)
            for e in (-0.95, 0.95):
                box(f'Pew end {side}{k}{e}', (0.07, 0.5, 1.0), (x + e, y, 0), pew_wood, bev=0.015)
    # altar step, candles and a vintage mic stand by the window
    box('Altar step', (3.2, 1.2, 0.14), (0, back - 0.6, 0), mat_textured('step', '#8b6a4a', '#6d5036', scale=8, rough=0.6), bev=0.02)
    gold = mat_plain('brass', '#c9a14a', metal=1, rough=0.25)
    for x in (-1.15, -0.95, 1.0, 1.2):
        h = random.uniform(0.25, 0.45)
        cyl(f'Candle stand {x}', 0.05, 0.9, (x, back - 0.5, 0.14), gold, r2=0.03)
        cyl(f'Candle {x}', 0.03, h, (x, back - 0.5, 1.04), mat_plain('wax', '#f5eddc', rough=0.4))
        sphere(f'Flame {x}', 0.022, (x, back - 0.5, 1.07 + h), mat_emit('flame', '#ffb347', 40), scale=(0.7, 0.7, 1.5))
        point_light(f'Candle light {x}', (x, back - 0.6, 1.1 + h), 6, (1, 0.6, 0.25), 0.03)
    chrome = mat_plain('chrome', '#d8d8d8', metal=1, rough=0.12)
    cyl('Mic base', 0.16, 0.03, (0.95, 2.1, 0), chrome)
    cyl('Mic pole', 0.012, 1.45, (0.95, 2.1, 0.03), chrome)
    sphere('Mic head', 0.05, (0.95, 2.05, 1.55), chrome, scale=(1, 1, 1.5))
    # hymn board
    box('Hymn board', (0.6, 0.05, 0.9), (-2.3, back - 0.05, 1.7), pew_wood, bev=0.01)
    for k in range(3):
        text(f'Hymn {k}', str([142, 27, 309][k]), (-2.3, back - 0.09, 2.35 - k * 0.27), 0.17, mat_plain('ivory', '#f2ead8'), 'serif')
    area_light('Fill', (0, -0.5, 2.5), (5, 2), 160, (1.0, 0.85, 0.7), rot=(-70, 0, 0))
    area_light('Warm bounce', (0, 2, 0.3), (4, 3), 40, (1.0, 0.7, 0.45), rot=(0, 0, 0))
    render('small-town')


# ---------------------------------------------------------------- 2. child actor: the commercial set
def child_actor():
    start(exposure=0.0)
    world_color(hexrgb('#0d0d10'), 0.3)
    concrete = mat_textured('stage-floor', '#2e2d2c', '#1f1e1d', scale=3, rough=0.7, bump=0.08)
    plane('Floor', (16, 16), (0, 3, 0), concrete)
    box('Stage back', (16, 0.2, 8), (0, 8.5, 0), mat_plain('stage-black', '#0b0b0d', rough=0.9))
    # the set flat: a bright sunny kitchen with a window, standing on the dark sound stage
    back = 3.9
    wallpaper = mat_tiles('set-tiles', '#f4f1e8', '#ebe6d8', '#cfc8b5', size=0.18, rough=0.3, vertical=True, mortar=0.01)
    yellow = mat_plain('set-yellow', '#f2c94c', rough=0.55)
    box('Set flat', (4.2, 0.08, 2.8), (0, back, 0), yellow)
    box('Set flat tiles', (4.2, 0.02, 0.8), (0, back - 0.05, 0.9), wallpaper)
    box('Set brace L', (0.06, 1.0, 2.4), (-2.0, back + 0.5, 0), mat_wood('brace', '#c49a6c', '#9a7148', 3))
    box('Set brace R', (0.06, 1.0, 2.4), (2.0, back + 0.5, 0), mat_wood('brace2', '#c49a6c', '#9a7148', 3))
    win = box('Set window', (1.1, 0.03, 0.8), (0.6, back - 0.06, 1.75), mat_emit('fake-sky', '#9fd3ff', 2.2))
    box('Window frame top', (1.2, 0.05, 0.06), (0.6, back - 0.08, 2.55), mat_plain('white', '#fafafa'))
    box('Window frame bottom', (1.2, 0.1, 0.06), (0.6, back - 0.1, 1.72), mat_plain('white', '#fafafa'))
    box('Window mullion', (0.04, 0.05, 0.8), (0.6, back - 0.08, 1.75), mat_plain('white', '#fafafa'))
    counter = mat_plain('counter', '#3f8f86', rough=0.4)
    box('Counter', (2.8, 0.6, 0.88), (-0.2, back - 0.35, 0), counter, bev=0.01)
    box('Counter top', (2.9, 0.65, 0.04), (-0.2, back - 0.35, 0.88), mat_marble('top', '#fbfaf6', '#c8c2b5'), bev=0.008)
    # a cereal box hero product, bowl and a jug of milk
    box('Cereal', (0.24, 0.08, 0.34), (-0.9, back - 0.4, 0.92), mat_plain('cereal', '#e8452f', rough=0.4), bev=0.004)
    text('Cereal logo', 'CRUNCH!', (-0.9, back - 0.45, 1.14), 0.05, mat_plain('cereal-text', '#ffe25a'), 'sans')
    cyl('Bowl', 0.11, 0.06, (-0.45, back - 0.45, 0.92), mat_plain('bowl', '#ffffff', rough=0.2, coat=0.6), r2=0.14)
    cyl('Milk', 0.06, 0.24, (-0.15, back - 0.4, 0.92), mat_plain('milk', '#f5f7fb', rough=0.3))
    # set lights: a big softbox on a C-stand on the left, a fresnel on the right
    steel = mat_plain('steel', '#2a2a2c', metal=0.8, rough=0.35)
    for k, a in enumerate((0, 120, 240)):
        rod(f'Stand leg L{k}', (-2.1, 2.6, 1.0), (-2.1 + 0.5 * math.cos(math.radians(a)), 2.6 + 0.5 * math.sin(math.radians(a)), 0), 0.015, steel)
    rod('Stand pole L', (-2.1, 2.6, 1.0), (-2.1, 2.6, 2.6), 0.018, steel)
    sb = box('Softbox', (1.0, 0.5, 1.0), (-1.75, 2.75, 1.7), mat_plain('softbox-shell', '#121212', rough=0.8), rot=(0, 0, 35))
    box('Softbox face', (1.0, 0.02, 1.0), (-1.6, 2.55, 1.7), mat_emit('softbox', '#fff6e8', 2.2), rot=(0, 0, 35))
    area_light('Softbox light', (-1.5, 2.4, 2.6), (1.0, 1.0), 900, (1.0, 0.96, 0.9), rot=(70, 0, -145))
    for k, a in enumerate((60, 180, 300)):
        rod(f'Stand leg R{k}', (2.2, 3.4, 0.9), (2.2 + 0.45 * math.cos(math.radians(a)), 3.4 + 0.45 * math.sin(math.radians(a)), 0), 0.015, steel)
    rod('Stand pole R', (2.2, 3.4, 0.9), (2.2, 3.4, 2.2), 0.018, steel)
    cyl('Fresnel', 0.18, 0.38, (2.2, 3.4, 2.25), steel, rot=(80, 0, 40))
    cyl('Fresnel lens', 0.15, 0.02, (2.05, 3.15, 2.2), mat_emit('fresnel', '#ffd9a0', 20), rot=(80, 0, 40))
    spot_light('Fresnel beam', (2.0, 3.1, 2.25), 900, (1, 0.85, 0.62), 40, 0.4, rot=(70, 0, 130))
    spot_light('Set key', (0, 1.0, 3.6), 2200, (1, 0.95, 0.88), 70, 0.5, rot=(-20, 0, 0))
    # a director's chair and a film camera on sticks, foreground right
    canvas = mat_plain('canvas', '#1c1c1c', rough=0.8)
    wood = mat_wood('chair', '#b98a5a', '#8a5f35', 4)
    cx, cy = 1.55, 1.75
    for dx in (-0.25, 0.25):
        rod(f'Chair X1 {dx}', (cx + dx, cy - 0.2, 0), (cx + dx, cy + 0.2, 0.5), 0.015, wood)
        rod(f'Chair X2 {dx}', (cx + dx, cy + 0.2, 0), (cx + dx, cy - 0.2, 0.5), 0.015, wood)
        rod(f'Chair post {dx}', (cx + dx, cy + 0.2, 0.5), (cx + dx, cy + 0.2, 1.0), 0.015, wood)
    box('Chair seat', (0.5, 0.4, 0.01), (cx, cy, 0.5), canvas)
    box('Chair back', (0.52, 0.01, 0.2), (cx, cy + 0.2, 0.78), canvas)
    text('Chair name', 'TALENT', (cx, cy + 0.19, 0.88), 0.06, mat_plain('chair-text', '#f0e6d2'), 'sans')
    for k, a in enumerate((90, 210, 330)):
        rod(f'Tripod {k}', (-1.25, 1.4, 1.2), (-1.25 + 0.4 * math.cos(math.radians(a)), 1.4 + 0.4 * math.sin(math.radians(a)), 0), 0.018, wood)
    body = box('Camera body', (0.36, 0.22, 0.24), (-1.25, 1.4, 1.22), mat_plain('cam', '#151517', rough=0.4), bev=0.02)
    cyl('Camera lens', 0.07, 0.25, (-1.25, 1.51, 1.34), mat_plain('lens', '#0b0b0c', rough=0.2), rot=(-90, 0, 0))
    for k in range(2):
        cyl(f'Reel {k}', 0.12, 0.05, (-1.25 + (k - 0.5) * 0.26, 1.42, 1.58), mat_plain('reel', '#1b1b1d', metal=0.5, rough=0.3), rot=(90, 0, 0))
    # tape mark on the floor where the talent stands
    tape = mat_plain('tape', '#ff4f8b', rough=0.6)
    box('Tape 1', (0.3, 0.04, 0.002), (0, 2.3, 0), tape, rot=(0, 0, 45))
    box('Tape 2', (0.3, 0.04, 0.002), (0, 2.3, 0), tape, rot=(0, 0, -45))
    area_light('Fill', (0, -0.5, 2.0), (4, 2), 60, (0.85, 0.9, 1.0), rot=(-75, 0, 0))
    render('child-actor')


# ---------------------------------------------------------------- 3. famous parent: the wings of a sold-out show
def famous_parent():
    start(exposure=-0.3)
    world_color(hexrgb('#05040a'), 0.1)
    plane('Floor', (16, 16), (0, 3, 0), mat_textured('deck', '#1a1716', '#121010', scale=5, rough=0.45, bump=0.05, coat=0.2))
    # the stage beyond the wing: a wash of light and haze through a gap in the black legs
    velvet = mat_textured('velvet', '#140c14', '#07040a', scale=30, rough=0.9, bump=0.4, sheen=0.8)
    for side in (-1, 1):
        for k in range(5):
            x = side * (1.25 + k * 0.32)
            box(f'Leg {side}{k}', (0.34, 0.3, 6), (x, 4.2 + k * 0.6, 0), velvet, rot=(0, 0, side * 8 + k * 3))
    box('Border', (8, 0.3, 1.2), (0, 6.0, 3.3), velvet)
    plane('Stage glow', (6, 4), (0, 9.5, 2), mat_emit('stage-wash', '#ff4fa3', 3.5), rot=(90, 0, 0))
    plane('Stage glow core', (2.2, 3), (0, 9.4, 1.4), mat_emit('stage-core', '#ffe9c9', 12), rot=(90, 0, 0))
    haze = beam_mat('haze', '#ff9ccd', 0.8, 0.28)
    for k, x in enumerate((-0.9, 0, 0.9)):
        beam(f'Stage beam {k}', (x * 1.6, 9.0, 5.5), (x, 6.5, 0), 0.08, 0.7, haze)
    point_light('Stage spill', (0, 7.0, 1.5), 900, (1, 0.45, 0.75), 1.0)
    point_light('Stage spill warm', (0, 7.5, 3.5), 600, (1, 0.85, 0.6), 1.0)
    # road cases stencilled for the parent's tour, a rack of guitars and a gold record on a case
    case = mat_plain('roadcase', '#1d1d20', rough=0.35)
    alu = mat_plain('alu', '#b9bcc0', metal=1, rough=0.3)
    stencil = mat_plain('stencil', '#e9e2d0', rough=0.6)
    def roadcase(name, x, y, w, d, h, label=None, rot=0):
        objs = [box(name, (w, d, h), (x, y, 0), case, bev=0.02, rot=(0, 0, rot))]
        for z in (0.02, h - 0.04):
            objs.append(box(name + f' rim{z}', (w + 0.01, d + 0.01, 0.03), (x, y, z), alu, rot=(0, 0, rot)))
        if label:
            text(name + ' label', label, (x, y - d / 2 - 0.006, h * 0.55), 0.1, stencil, 'sans', rot=(90, 0, rot))
        return objs
    roadcase('Case 1', -1.7, 2.4, 0.9, 0.6, 0.75, 'WORLD TOUR')
    roadcase('Case 2', -1.7, 2.4 + 0.02, 0.8, 0.55, 0.0001)
    box('Case 2 stack', (0.7, 0.5, 0.45), (-1.75, 2.45, 0.75), case, bev=0.02)
    text('Case 2 label', 'FRAGILE', (-1.75, 2.19, 0.98), 0.07, stencil, 'sans')
    roadcase('Case 3', 1.8, 2.7, 0.7, 0.6, 1.1, 'BACKLINE')
    # gold record leaning on top of the tall case
    frame = box('Record frame', (0.5, 0.03, 0.6), (1.8, 2.5, 1.1), mat_plain('frame', '#0d0d0d', rough=0.3), rot=(-8, 0, -6))
    cyl('Gold record', 0.16, 0.01, (1.8, 2.47, 1.42), mat_plain('gold-rec', '#e8c15a', metal=1, rough=0.12), rot=(82, 0, -6))
    # guitar stand with two guitars, left
    def guitar(name, x, y, color, tilt):
        b = mat_plain(name + '-body', color, rough=0.2, coat=1.0)
        objs = [sphere(name + ' lower', 0.2, (x, y, 0.32), b, scale=(1, 0.28, 1.15)),
                sphere(name + ' upper', 0.15, (x, y, 0.6), b, scale=(1, 0.28, 1.0)),
                box(name + ' neck', (0.05, 0.03, 0.62), (x, y - 0.02, 0.68), mat_wood(name + 'neck', '#6d4122', '#3b200f', 6)),
                box(name + ' head', (0.08, 0.03, 0.16), (x, y - 0.02, 1.3), mat_plain('head', '#111', rough=0.3))]
        for o in objs:
            o.rotation_euler[1] = math.radians(tilt)
        return objs
    guitar('Gtr1', -1.0, 3.3, '#a0101c', -8)
    guitar('Gtr2', -0.7, 3.4, '#f2efe6', 6)
    # a set list taped to the floor and a stage monitor wedge, foreground
    box('Wedge', (0.7, 0.45, 0.32), (1.25, 1.6, 0), case, rot=(0, 0, -15), bev=0.03)
    box('Wedge grille', (0.62, 0.02, 0.24), (1.18, 1.37, 0.06), mat_plain('grille', '#2c2c2e', metal=0.3, rough=0.6), rot=(-30, 0, -15))
    box('Set list', (0.3, 0.42, 0.002), (-0.6, 1.5, 0), mat_plain('paper', '#f4f0e6', rough=0.8), rot=(0, 0, 12))
    for k in range(7):
        box(f'Set line {k}', (0.18, 0.012, 0.003), (-0.62, 1.66 - k * 0.045, 0), mat_plain('ink', '#202020'), rot=(0, 0, 12))
    # blue running light, cable runs
    for k in range(6):
        sphere(f'Running light {k}', 0.012, (-2.4 + k * 0.4, 1.0 + k * 0.6, 0.01), mat_emit('blue-led', '#3a7bff', 30))
    rod('Cable 1', (-2.5, 1.0, 0.01), (0.5, 6.0, 0.01), 0.012, mat_plain('cable', '#090909', rough=0.4))
    rod('Cable 2', (2.5, 1.5, 0.01), (0.2, 6.0, 0.01), 0.012, mat_plain('cable', '#090909', rough=0.4))
    area_light('Work light', (-2.2, 1.0, 2.4), (0.6, 0.6), 60, (0.65, 0.75, 1.0), rot=(-50, 0, -40))
    area_light('Front fill', (0, -0.6, 1.6), (3, 1), 60, (1, 0.7, 0.85), rot=(-80, 0, 0))
    render('famous-parent')


# ---------------------------------------------------------------- 4. bedroom producer
def bedroom_producer():
    start(exposure=0.6)
    world_color(hexrgb('#06070d'), 0.3)
    back = 4.4
    plane('Floor', (12, 12), (0, 2, 0), mat_planks('bp-floor', '#4a3426', '#2c1d14', '#120a06', plank=(1.4, 0.12)))
    wall = mat_textured('bp-wall', '#20263a', '#181d2c', scale=5, rough=0.9, bump=0.05)
    box('Back wall', (12, 0.2, 5), (0, back + 0.1, 0), wall)
    box('Left wall', (0.2, 8, 5), (-2.6, 1.5, 0), wall)
    # acoustic foam squares and an LED strip washing the wall purple
    foam = mat_textured('foam', '#1a1c27', '#0e0f16', scale=40, rough=1, bump=0.6)
    for i in range(4):
        for j in range(3):
            box(f'Foam {i}{j}', (0.42, 0.08, 0.42), (-2.0 + i * 0.46, back - 0.04, 1.55 + j * 0.46), foam, bev=0.02)
    box('LED strip', (12, 0.02, 0.02), (0, back - 0.02, 2.75), mat_emit('led-violet', '#9b5cff', 25))
    area_light('LED wash', (0, back - 0.25, 2.7), (6, 0.1), 500, (0.6, 0.35, 1.0), rot=(-120, 0, 0))
    # desk with two monitors glowing with a DAW, laptop, MIDI keys and speakers, on the right
    desk = mat_plain('desk', '#141414', rough=0.4)
    dx = 1.15
    box('Desk top', (1.9, 0.75, 0.04), (dx, back - 0.55, 0.74), desk, bev=0.005)
    for x in (dx - 0.9, dx + 0.9):
        box(f'Desk leg {x}', (0.05, 0.7, 0.74), (x, back - 0.55, 0), desk)
    for k, x in enumerate((dx - 0.42, dx + 0.42)):
        box(f'Monitor {k}', (0.62, 0.03, 0.38), (x, back - 0.75, 1.02), mat_plain('bezel', '#0a0a0a', rough=0.3), rot=(0, 0, (-1) ** k * -10))
        box(f'Screen {k}', (0.58, 0.005, 0.34), (x, back - 0.768, 1.04), mat_emit(f'daw-{k}', ['#2fd4ff', '#ff5fa8'][k], 3.5), rot=(0, 0, (-1) ** k * -10))
        cyl(f'Monitor stand {k}', 0.02, 0.26, (x, back - 0.73, 0.78), desk)
    # coloured clip rectangles on the screens
    random.seed(7)
    for k in range(18):
        sx = dx - 0.68 + random.random() * 0.5
        box(f'Clip {k}', (random.uniform(0.04, 0.14), 0.004, 0.025), (sx, back - 0.775, 0.92 + (k % 6) * 0.045), mat_emit(f'clip{k%3}', ['#ffd166', '#06d6a0', '#ef476f'][k % 3], 5))
    keys = box('MIDI keys', (0.8, 0.22, 0.05), (dx, back - 0.38, 0.78), mat_plain('keys-body', '#1a1a1a', rough=0.4), bev=0.01)
    for k in range(22):
        box(f'Key {k}', (0.03, 0.12, 0.012), (dx - 0.33 + k * 0.0315, back - 0.43, 0.83), mat_plain('ivory', '#f2f0ea', rough=0.3))
    for k in range(8):
        cyl(f'Pad {k}', 0.012, 0.008, (dx - 0.35 + k * 0.03, back - 0.33, 0.83), mat_emit(f'pad{k%2}', ['#ff7a00', '#00e5ff'][k % 2], 6))
    for x in (dx - 0.85, dx + 0.85):
        box(f'Speaker {x}', (0.2, 0.22, 0.32), (x, back - 0.7, 0.78), mat_plain('spk', '#151515', rough=0.5), bev=0.01)
        cyl(f'Woofer {x}', 0.07, 0.01, (x, back - 0.815, 0.9), mat_plain('cone', '#2d2d2d', rough=0.7), rot=(90, 0, 0))
    # office chair, headphones on the desk, posters, lamp
    chair = mat_plain('chair', '#1e1e24', rough=0.6)
    box('Chair seat', (0.5, 0.5, 0.1), (dx - 0.05, back - 1.25, 0.46), chair, bev=0.04)
    box('Chair back', (0.48, 0.08, 0.6), (dx - 0.05, back - 1.5, 0.58), chair, rot=(-8, 0, 0), bev=0.04)
    cyl('Chair post', 0.03, 0.42, (dx - 0.05, back - 1.25, 0.04), chair)
    for a in range(5):
        r = math.radians(a * 72)
        rod(f'Chair foot {a}', (dx - 0.05, back - 1.25, 0.06), (dx - 0.05 + 0.3 * math.cos(r), back - 1.25 + 0.3 * math.sin(r), 0.04), 0.02, chair)
    t = mat_plain('hp', '#d8d4cc', rough=0.4)
    for s in (-1, 1):
        cyl(f'Ear cup {s}', 0.05, 0.03, (dx + 0.65 + s * 0.08, back - 0.35, 0.78), t, rot=(0, 90, 0))
    # posters on the left wall, lit by the LED, and a beanbag on the floor
    for k, c in enumerate(('#ffb703', '#8ecae6')):
        box(f'Poster {k}', (0.02, 0.5, 0.7), (-2.48, 2.6 + k * 0.75, 1.4), mat_plain(f'poster{k}', c, rough=0.7))
    sphere('Beanbag', 0.45, (-1.6, 1.8, 0.25), mat_textured('beanbag', '#3a2d6b', '#2a2050', scale=20, rough=0.8, sheen=0.6), scale=(1.1, 1.0, 0.6))
    # crates of records and a cracked laptop on the beanbag
    box('Crate', (0.4, 0.35, 0.32), (-1.9, back - 0.5, 0), mat_wood('crate', '#a87b4f', '#7a5534', 5), bev=0.01)
    for k in range(10):
        box(f'Record {k}', (0.31, 0.006, 0.31), (-1.9, back - 0.62 + k * 0.024, 0.04), mat_plain(f'sleeve{k%4}', ['#d62828', '#f77f00', '#fcbf49', '#eae2b7'][k % 4]))
    box('Laptop base', (0.32, 0.22, 0.015), (-1.55, 1.75, 0.52), mat_plain('lt', '#8d9196', metal=0.7, rough=0.3), rot=(0, 0, 18))
    box('Laptop screen', (0.32, 0.01, 0.21), (-1.5, 1.85, 0.53), mat_emit('lt-screen', '#5eead4', 2.0), rot=(-15, 0, 18))
    area_light('Monitor spill', (dx, back - 1.2, 1.1), (1.2, 0.5), 160, (0.5, 0.75, 1.0), rot=(-90, 0, 180))
    area_light('Front fill', (0, -0.5, 1.8), (3, 1), 70, (0.7, 0.6, 1.0), rot=(-80, 0, 0))
    render('bedroom-producer')


# ---------------------------------------------------------------- 5. from the block: a stoop at dusk
def the_block():
    start(exposure=-0.4)
    world_sky(sun_elevation=-2, sun_rotation=160, strength=0.25)
    back = 4.2
    plane('Street', (20, 20), (0, 3, 0), mat_textured('sidewalk', '#5d5a57', '#47443f', scale=2, rough=0.85, bump=0.15))
    for k in range(8):
        box(f'Sidewalk joint {k}', (8, 0.02, 0.003), (0, 0.5 + k * 0.55, 0), mat_plain('joint', '#2b2a28'))
    brick = mat_tiles('brick', '#8a3b25', '#6e2c1a', '#b8ae9f', size=0.22, rough=0.85, row=0.075, offset=0.5, bump=0.25, vertical=True, mortar=0.012, mottle=6)
    box('Building', (12, 0.4, 4.2), (0, back + 0.2, 0), brick)
    box('Cornice', (12, 0.6, 0.25), (0, back - 0.05, 4.2), stone if False else mat_plain('cornice', '#5a4a3e', rough=0.7), bev=0.02)
    plane('Dusk sky', (40, 20), (0, 30, 8), mat_emit('dusk-sky', '#3b4f8f', 1.0), rot=(90, 0, 0))
    plane('Dusk glow', (40, 4), (0, 29.9, 4.5), mat_emit('dusk-glow', '#ff8a5c', 1.6), rot=(90, 0, 0))
    for k in range(7):
        box(f'Skyline {k}', (random.uniform(1.5, 3), 1, random.uniform(5, 11)), (-12 + k * 4, 26, 0), mat_plain('skyline', '#141a2c', rough=0.9))
    # stoop: stone steps up to a door, iron railings
    stone = mat_textured('stone', '#9b9488', '#7f786c', scale=6, rough=0.8, bump=0.1)
    for k in range(5):
        box(f'Step {k}', (1.6, 1.2 - k * 0.24, 0.18), (-1.35, back - 0.6 + k * 0.12, k * 0.18), stone, bev=0.01)
    box('Door', (1.0, 0.08, 2.2), (-1.35, back - 0.02, 0.9), mat_plain('door', '#1f3a2c', rough=0.4, coat=0.5), bev=0.01)
    box('Door glass', (0.6, 0.02, 0.5), (-1.35, back - 0.07, 2.35), mat_emit('door-glow', '#ffc477', 3.0))
    iron = mat_plain('iron', '#0f0f10', metal=0.6, rough=0.4)
    for s in (-1, 1):
        x = -1.35 + s * 0.82
        rod(f'Rail {s}', (x, back - 1.2, 0.9), (x, back - 0.1, 1.8), 0.015, iron)
        for k in range(6):
            yy = back - 1.2 + k * 0.22
            rod(f'Baluster {s}{k}', (x, yy, k * 0.18), (x, yy, k * 0.18 + 0.9), 0.008, iron)
    # windows with warm light, fire escape zig-zag on the right
    for k, (x, z) in enumerate(((1.0, 1.4), (2.4, 1.4), (1.0, 3.3), (2.4, 3.3), (-1.35, 3.3))):
        lit = k in (1, 2, 4)
        box(f'Window {k}', (0.9, 0.05, 1.3), (x, back - 0.01, z), mat_emit(f'win{lit}', '#ffcf8a' if lit else '#1c2633', 3.2 if lit else 0.6))
        box(f'Sill {k}', (1.05, 0.12, 0.06), (x, back - 0.05, z - 0.04), stone)
    for z in (2.6,):
        box(f'Escape deck {z}', (2.2, 0.8, 0.04), (1.7, back - 0.45, z), iron)
        for k in range(12):
            rod(f'Escape bar {z}{k}', (0.6 + k * 0.2, back - 0.85, z), (0.6 + k * 0.2, back - 0.85, z + 0.9), 0.008, iron)
        rod(f'Escape rail {z}', (0.6, back - 0.85, z + 0.9), (2.8, back - 0.85, z + 0.9), 0.012, iron)
    rod('Ladder 1', (1.0, back - 0.75, 0.0), (2.2, back - 0.75, 2.8), 0.012, iron)
    rod('Ladder 2', (1.2, back - 0.75, 0.0), (2.4, back - 0.75, 2.8), 0.012, iron)
    # street lamp, warm pool of light; a boombox and spiral notebook on the steps
    random.seed(5)
    rod('Lamp post', (2.4, 1.6, 0), (2.4, 1.6, 3.1), 0.05, iron)
    rod('Lamp arm', (2.4, 1.6, 3.1), (1.9, 1.6, 3.2), 0.03, iron)
    sphere('Lamp', 0.12, (1.85, 1.6, 3.12), mat_emit('lamp', '#ffb85c', 25), scale=(1.3, 1.3, 0.8))
    spot_light('Lamp pool', (1.85, 1.6, 3.05), 1600, (1, 0.7, 0.4), 80, 0.7, rot=(0, 0, 0), radius=0.2)
    point_light('Lamp glow', (1.85, 1.6, 2.95), 80, (1, 0.7, 0.4), 0.3)
    bb = mat_plain('boombox', '#c7c9cc', metal=0.6, rough=0.3)
    box('Boombox', (0.5, 0.15, 0.28), (-1.6, back - 0.95, 0.36), bb, bev=0.02)
    for s in (-1, 1):
        cyl(f'Boombox spk {s}', 0.08, 0.01, (-1.6 + s * 0.15, back - 1.03, 0.5), mat_plain('spkc', '#151515', rough=0.6), rot=(90, 0, 0))
    box('Notebook', (0.2, 0.27, 0.015), (-1.0, back - 0.95, 0.36), mat_plain('nb', '#d9cfa8', rough=0.8), rot=(0, 0, -20))
    # chain link fence segment on the far left, a hydrant, trash bags
    for k in range(10):
        rod(f'Fence {k}', (-3.2 + k * 0.12, 1.4, 0), (-3.2 + k * 0.12 + 0.6, 1.4, 1.6), 0.005, mat_plain('chain', '#8a8f94', metal=1, rough=0.4))
        rod(f'Fence b {k}', (-2.6 + k * 0.12 - 0.6, 1.4, 0), (-2.6 + k * 0.12, 1.4, 1.6), 0.005, mat_plain('chain', '#8a8f94', metal=1, rough=0.4))
    cyl('Hydrant', 0.11, 0.6, (1.3, 1.2, 0), mat_plain('hydrant', '#c62828', rough=0.4, coat=0.4))
    sphere('Hydrant cap', 0.11, (1.3, 1.2, 0.6), mat_plain('hydrant', '#c62828', rough=0.4))
    for k in range(3):
        sphere(f'Bag {k}', 0.28, (-2.5 + k * 0.35, back - 0.6 + (k % 2) * 0.2, 0.22), mat_plain('bag', '#0c0c0c', rough=0.25, coat=0.4), scale=(1, 1, 0.85))
    area_light('Sky fill', (0, 0, 4), (8, 4), 120, (0.45, 0.55, 1.0), rot=(-40, 0, 0))
    render('the-block')


# ---------------------------------------------------------------- 6. quiet loner: the attic room
def quiet_loner():
    start(exposure=-0.5)
    world_color(hexrgb('#0a1020'), 0.2)
    back = 4.3
    plane('Floor', (12, 12), (0, 2, 0), mat_planks('attic-floor', '#6d5440', '#45331f', '#1a120a', plank=(1.8, 0.16)))
    wall = mat_textured('attic-wall', '#c9bba3', '#b0a088', scale=4, rough=0.95, bump=0.1)
    box('Back wall', (12, 0.2, 2.4), (0, back + 0.1, 0), wall)
    # slanted ceilings on both sides meeting at a ridge, a dormer window in the middle
    for s in (-1, 1):
        box(f'Slope {s}', (4.0, 8, 0.15), (s * 2.2, 2, 2.0), wall, rot=(0, s * 42, 0))
    win_wall = box('Gable', (12, 0.2, 3.0), (0, back + 0.1, 2.4), wall)
    cut = box('Gable cut', (1.2, 1.0, 1.25), (0, back, 1.1))
    boolean_cut(bpy.data.objects['Back wall'], cut)
    cut.hide_render = True
    plane('Night sky', (8, 6), (0, back + 3.0, 2.0), mat_emit('night', '#22355e', 0.9), rot=(90, 0, 0))
    sphere('Moon', 0.25, (0.35, back + 2.9, 2.0), mat_emit('moon', '#f4f1e1', 10))
    for k in range(30):
        random.seed(k + 40)
        sphere(f'Star {k}', 0.012, (random.uniform(-0.8, 0.8), back + 2.95, random.uniform(1.2, 2.4)), mat_emit('star', '#ffffff', 15))
    frame = mat_plain('wframe', '#f1ebe0', rough=0.5)
    for x in (-0.6, 0, 0.6):
        box(f'Win v {x}', (0.05, 0.12, 1.25), (x, back + 0.05, 1.1), frame)
    for z in (1.1, 1.72, 2.35):
        box(f'Win h {z}', (1.25, 0.12, 0.05), (0, back + 0.05, z), frame)
    box('Window seat', (1.5, 0.55, 0.45), (0, back - 0.27, 0), mat_wood('seat', '#7a5a3c', '#4f3923', 4), bev=0.01)
    box('Cushion', (1.4, 0.5, 0.1), (0, back - 0.28, 0.45), mat_textured('cushion', '#6b7fa6', '#53668c', scale=20, rough=0.8, sheen=0.7), bev=0.04)
    sun_light('Moonlight', (-70, 0, 180), 1.4, (0.6, 0.72, 1.0), 1.0)
    shaft = beam_mat('moonshaft', '#9fb8ff', 0.35, 0.12)
    beam('Moon shaft', (0, back + 0.1, 1.7), (0, 2.4, 0), 0.6, 1.0, shaft)
    # acoustic guitar leaning on the wall, stacked diaries, a candle and a record player on a crate
    gb = mat_wood('ac-body', '#c98b4a', '#9a5f2a', 6, rough=0.25, coat=1.0)
    gx, gy = -1.55, back - 0.35
    for o in (sphere('Ac lower', 0.24, (gx, gy, 0.34), gb, scale=(1, 0.3, 1.1)),
              sphere('Ac upper', 0.18, (gx, gy, 0.66), gb, scale=(1, 0.3, 1.0)),
              cyl('Ac hole', 0.06, 0.01, (gx, gy - 0.075, 0.6), mat_plain('hole', '#140b05'), rot=(90, 0, 0)),
              box('Ac neck', (0.055, 0.04, 0.62), (gx, gy - 0.02, 0.8), mat_wood('acneck', '#4a2b14', '#2a170a', 6)),
              box('Ac head', (0.09, 0.04, 0.18), (gx, gy - 0.02, 1.42), mat_plain('achead', '#2a170a'))):
        o.rotation_euler[1] = math.radians(-12)
        o.location.x += 0
    paper = ['#e8dcc0', '#d6c49a', '#7a4b3a', '#3f4a5c', '#8a6b4a']
    for k in range(7):
        box(f'Diary {k}', (0.26, 0.2, 0.05), (-1.0 + (k % 2) * 0.02, 2.2, k * 0.05), mat_plain(f'diary{k%5}', paper[k % 5], rough=0.7), rot=(0, 0, (k * 17) % 13 - 6), bev=0.006)
    box('Open diary', (0.42, 0.28, 0.01), (-0.55, 1.65, 0), mat_plain('pages', '#efe6cf', rough=0.8), rot=(0, 0, -12))
    cyl('Pen', 0.006, 0.14, (-0.4, 1.6, 0.012), mat_plain('pen', '#151515'), rot=(0, 90, 30))
    crate = mat_wood('lcrate', '#8f6a45', '#664a2e', 5)
    box('Crate', (0.5, 0.4, 0.38), (1.45, back - 0.6, 0), crate, bev=0.01)
    box('Turntable', (0.42, 0.34, 0.08), (1.45, back - 0.6, 0.38), mat_wood('tt', '#5a3a22', '#3a2414', 4), bev=0.01)
    cyl('Platter', 0.13, 0.01, (1.42, back - 0.6, 0.46), mat_plain('vinyl', '#0d0d0d', rough=0.2))
    cyl('Label', 0.04, 0.012, (1.42, back - 0.6, 0.46), mat_plain('label', '#c0392b'))
    cyl('Candle', 0.04, 0.12, (1.7, back - 0.7, 0.46), mat_plain('wax', '#efe4cc', rough=0.4))
    sphere('Flame', 0.02, (1.7, back - 0.7, 0.6), mat_emit('flame', '#ffb347', 40), scale=(0.7, 0.7, 1.6))
    point_light('Candle light', (1.7, back - 0.8, 0.64), 12, (1, 0.6, 0.25), 0.03)
    # string of paper cranes and a bare bulb
    rod('Bulb cord', (0.9, 2.2, 3.5), (0.9, 2.2, 2.4), 0.004, mat_plain('cord', '#111'))
    sphere('Bulb', 0.05, (0.9, 2.2, 2.35), mat_emit('bulb', '#ffcf8a', 8), scale=(1, 1, 1.3))
    point_light('Bulb light', (0.9, 2.2, 2.3), 18, (1, 0.75, 0.45), 0.05)
    box('Rug', (1.8, 1.2, 0.01), (0, 2.1, 0), mat_textured('rug', '#7b3b3b', '#5a2a2a', scale=12, rough=0.95, sheen=0.5), rot=(0, 0, 4))
    area_light('Front fill', (0, -0.5, 1.6), (3, 1), 12, (0.7, 0.75, 1.0), rot=(-80, 0, 0))
    render('quiet-loner')


# ---------------------------------------------------------------- 7. garage band kid
def garage_band():
    start(exposure=-1.1)
    world_color(hexrgb('#1a1420'), 0.3)
    back = 4.8
    plane('Floor', (12, 12), (0, 2, 0), mat_textured('garage-floor', '#6b6862', '#57544e', scale=1.5, rough=0.6, bump=0.05, coat=0.2))
    block = mat_tiles('cinder', '#9d978b', '#8f897d', '#76705f', size=0.4, rough=0.9, row=0.2, offset=0.5, bump=0.2, vertical=True, mortar=0.01, mottle=4)
    wall = box('Back wall', (12, 0.2, 3.2), (0, back + 0.1, 0), block)
    box('Left wall', (0.2, 8, 3.2), (-2.6, 2, 0), block)
    # half-open roll-up door showing dusk outside, on the right of the back wall
    cut = box('Door cut', (2.4, 1.0, 1.25), (1.1, back, 0))
    boolean_cut(wall, cut)
    cut.hide_render = True
    alu = mat_textured('door-alu', '#d9dde0', '#c4c9cd', scale=2, rough=0.4, metal=0.7)
    for k in range(6):
        box(f'Door slat {k}', (2.45, 0.05, 0.3), (1.1, back + 0.02, 1.25 + k * 0.3), alu, bev=0.01)
    plane('Dusk', (14, 6), (1.1, back + 6, 1.5), mat_emit('dusk', '#ff8a5a', 2.2), rot=(90, 0, 0))
    plane('Driveway', (6, 8), (1.1, back + 4, 0), mat_textured('drive', '#5a5652', '#4a4642', scale=2, rough=0.8))
    sun_light('Dusk sun', (-82, 0, 180), 4, (1.0, 0.6, 0.35), 3)
    # string lights across the ceiling, pegboard with tools, a rug, drum kit and amps
    for k in range(18):
        x = -2.4 + k * 0.28
        z = 2.75 - 0.18 * math.sin(math.pi * k / 17)
        sphere(f'Bulb {k}', 0.025, (x, 3.0, z), mat_emit('fairy', '#ffd58a', 30))
    point_light('Fairy glow L', (-1.2, 3.0, 2.6), 40, (1, 0.8, 0.5), 0.5)
    point_light('Fairy glow R', (1.2, 3.0, 2.6), 40, (1, 0.8, 0.5), 0.5)
    box('Pegboard', (1.4, 0.03, 0.9), (-1.6, back - 0.02, 1.4), mat_textured('peg', '#c49a6c', '#b08658', scale=40, rough=0.8))
    for k, (x, z, w, h) in enumerate(((-2.0, 1.9, 0.04, 0.3), (-1.7, 1.85, 0.25, 0.04), (-1.3, 1.7, 0.05, 0.4), (-1.9, 1.55, 0.3, 0.05))):
        box(f'Tool {k}', (w, 0.03, h), (x, back - 0.05, z), mat_plain(f'tool{k%2}', ['#c0392b', '#7f8c8d'][k % 2], metal=0.5, rough=0.4))
    box('Rug', (2.6, 1.8, 0.01), (-0.2, 2.6, 0), mat_textured('grug', '#6d2d3f', '#4d1f2c', scale=10, rough=0.95, sheen=0.5))
    # drum kit, left-back
    shell = mat_plain('drum-shell', '#1f4fa0', rough=0.2, coat=1.0)
    head = mat_plain('drum-head', '#f3efe6', rough=0.6)
    chrome = mat_plain('chrome', '#d9d9d9', metal=1, rough=0.12)
    kx, ky = -1.3, 3.8
    cyl('Kick', 0.28, 0.4, (kx, ky, 0.28), shell, rot=(90, 0, 0))
    cyl('Kick head', 0.27, 0.01, (kx, ky - 0.2, 0.28), head, rot=(90, 0, 0))
    text('Kick logo', 'NOISE', (kx, ky - 0.215, 0.28), 0.08, mat_plain('logo', '#1a1a1a'), 'sans')
    cyl('Snare', 0.18, 0.14, (kx + 0.5, ky - 0.3, 0.55), shell)
    cyl('Snare head', 0.18, 0.01, (kx + 0.5, ky - 0.3, 0.69), head)
    cyl('Tom', 0.15, 0.18, (kx - 0.05, ky - 0.1, 0.62), shell, rot=(20, 0, 0))
    cyl('Floor tom', 0.2, 0.34, (kx - 0.55, ky - 0.3, 0.12), shell)
    for x, z in ((kx - 0.55, 1.05), (kx + 0.6, 1.0)):
        rod(f'Cymbal stand {x}', (x, ky, 0), (x, ky, z), 0.012, chrome)
        cyl(f'Cymbal {x}', 0.22, 0.01, (x, ky, z), mat_plain('bronze', '#c9a24a', metal=1, rough=0.25), r2=0.03)
    cyl('Stool', 0.17, 0.05, (kx, ky + 0.55, 0.48), mat_plain('stool', '#111', rough=0.6))
    rod('Stool post', (kx, ky + 0.55, 0), (kx, ky + 0.55, 0.48), 0.02, chrome)
    # amp stack and a guitar on its stand, right
    amp = mat_textured('tolex', '#1b1b1b', '#111111', scale=60, rough=0.8, bump=0.3)
    grille = mat_textured('grille', '#4a4136', '#3a3229', scale=80, rough=0.9, bump=0.2)
    box('Cab', (0.75, 0.38, 0.75), (1.65, 2.8, 0), amp, bev=0.02)
    box('Cab grille', (0.65, 0.02, 0.65), (1.65, 2.6, 0.05), grille)
    box('Head', (0.75, 0.32, 0.26), (1.65, 2.82, 0.75), amp, bev=0.02)
    box('Head panel', (0.65, 0.02, 0.1), (1.65, 2.65, 0.85), mat_plain('panel', '#c9a24a', metal=1, rough=0.3))
    sphere('Amp jewel', 0.015, (1.35, 2.64, 0.9), mat_emit('jewel', '#ff3b3b', 20))
    gb = mat_plain('strat', '#e2b23c', rough=0.2, coat=1.0)
    gx, gy = 1.0, 2.2
    for o in (sphere('G lower', 0.19, (gx, gy, 0.32), gb, scale=(1, 0.25, 1.1)),
              sphere('G upper', 0.15, (gx, gy, 0.58), gb, scale=(1, 0.25, 1.0)),
              box('G guard', (0.2, 0.03, 0.25), (gx + 0.03, gy - 0.03, 0.34), mat_plain('guard', '#f6f3ec', rough=0.3)),
              box('G neck', (0.05, 0.03, 0.6), (gx, gy - 0.02, 0.68), mat_wood('gneck', '#d8a86a', '#b07f45', 6)),
              box('G head', (0.07, 0.03, 0.16), (gx, gy - 0.02, 1.28), mat_wood('ghead', '#d8a86a', '#b07f45', 6))):
        o.rotation_euler[1] = math.radians(10)
    rod('Cable', (1.1, 2.15, 0.3), (1.5, 2.6, 0.01), 0.01, mat_plain('cable', '#0a0a0a'))
    area_light('Bare tube', (0, 2.6, 2.95), (1.2, 0.08), 60, (0.95, 0.97, 1.0), rot=(0, 0, 0))
    box('Tube', (1.2, 0.04, 0.04), (0, 2.6, 2.96), mat_emit('tube', '#f0f6ff', 6))
    area_light('Front fill', (0, -0.5, 1.6), (3, 1), 18, (1, 0.8, 0.65), rot=(-80, 0, 0))
    render('garage-band')


# ---------------------------------------------------------------- 8. always online: the ring-light corner
def always_online():
    start(exposure=-0.4)
    world_color(hexrgb('#140c1a'), 0.15)
    back = 4.2
    plane('Floor', (12, 12), (0, 2, 0), mat_planks('ao-floor', '#d8c3a8', '#bfa888', '#8b7860', plank=(1.6, 0.14)))
    wall = mat_textured('ao-wall', '#f2c6d3', '#e6b4c4', scale=4, rough=0.9, bump=0.04)
    box('Back wall', (12, 0.2, 4), (0, back + 0.1, 0), wall)
    box('Left wall', (0.2, 8, 4), (-2.5, 1.5, 0), wall)
    # neon squiggle sign, cloud shelves, fairy curtain, bed with plushies
    neon = mat_emit('neon', '#ff5fbf', 14)
    pts = [(math.cos(t / 10 * math.pi * 2) * 0.12 + t * 0.07 - 0.65, math.sin(t / 10 * math.pi * 3) * 0.12 + 2.55) for t in range(20)]
    for k in range(len(pts) - 1):
        rod(f'Neon {k}', (pts[k][0], back - 0.04, pts[k][1]), (pts[k + 1][0], back - 0.04, pts[k + 1][1]), 0.012, neon)
    text('Neon word', 'post it', (-0.1, back - 0.05, 2.15), 0.22, mat_emit('neon2', '#7af0ff', 12), 'serif', extrude=0.008)
    point_light('Neon glow', (-0.2, back - 0.4, 2.4), 40, (1, 0.45, 0.8), 0.4)
    for k in range(16):
        x = -2.2 + k * 0.12
        for j in range(8):
            sphere(f'Curtain {k}-{j}', 0.012, (x, back - 0.05, 3.4 - j * 0.28 - (k % 2) * 0.14), mat_emit('fairy', '#ffe0a8', 20))
    box('Bed', (1.6, 2.0, 0.42), (-1.6, 2.6, 0), mat_textured('duvet', '#fdf7f2', '#efe6dc', scale=12, rough=0.9, sheen=0.6), bev=0.08)
    box('Headboard', (1.7, 0.1, 1.0), (-1.6, 3.62, 0), mat_textured('hb', '#c79bb0', '#b6889e', scale=20, rough=0.8, sheen=0.7), bev=0.05)
    for k, c in enumerate(('#ffffff', '#b8e0d2', '#f7a8c4')):
        sphere(f'Pillow {k}', 0.22, (-2.0 + k * 0.38, 3.35, 0.55), mat_plain(f'pillow{k}', c, rough=0.9, sheen=0.6), scale=(1.2, 0.5, 0.7))
    sphere('Plush body', 0.16, (-1.25, 2.9, 0.58), mat_textured('plush', '#d9a066', '#c08850', scale=40, rough=1, sheen=1.0))
    sphere('Plush head', 0.12, (-1.25, 2.9, 0.82), mat_textured('plush', '#d9a066', '#c08850', scale=40, rough=1, sheen=1.0))
    for s in (-1, 1):
        sphere(f'Plush ear {s}', 0.045, (-1.25 + s * 0.09, 2.9, 0.93), mat_textured('plush', '#d9a066', '#c08850', scale=40, rough=1, sheen=1.0))
    # the ring light on its stand, phone in the middle, facing where the creator stands
    steel = mat_plain('ao-steel', '#1a1a1a', metal=0.6, rough=0.35)
    rx, ry = 0.85, 1.9
    for k, a in enumerate((30, 150, 270)):
        rod(f'RL leg {k}', (rx, ry, 0.6), (rx + 0.38 * math.cos(math.radians(a)), ry + 0.38 * math.sin(math.radians(a)), 0), 0.012, steel)
    rod('RL pole', (rx, ry, 0.6), (rx, ry, 1.45), 0.015, steel)
    ring = bpy.ops.mesh.primitive_torus_add(major_radius=0.3, minor_radius=0.03, location=(rx, ry, 1.75), rotation=(math.radians(90), 0, math.radians(-25)))
    ring = bpy.context.active_object
    ring.data.materials.append(mat_emit('ring', '#fff7ef', 16))
    for p in ring.data.polygons:
        p.use_smooth = True
    box('Phone', (0.08, 0.01, 0.16), (rx, ry - 0.01, 1.75), mat_plain('phone', '#0e0e10', rough=0.2, coat=1), rot=(0, 0, -25), bev=0.008)
    box('Phone screen', (0.07, 0.002, 0.15), (rx - 0.005, ry - 0.018, 1.75), mat_emit('phone-screen', '#ff3d6e', 2.0), rot=(0, 0, -25))
    area_light('Ring light', (rx - 0.05, ry - 0.1, 1.75), (0.5, 0.5), 220, (1, 0.97, 0.94), rot=(90, 0, 155))
    # desk with a mirror and makeup, shelf of products, a rug
    box('Vanity', (1.0, 0.45, 0.72), (1.6, back - 0.3, 0), mat_plain('vanity', '#ffffff', rough=0.3), bev=0.01)
    cyl('Mirror', 0.35, 0.02, (1.6, back - 0.15, 1.15), mat_plain('mirror', '#e8eef2', metal=1, rough=0.02), rot=(90, 0, 0))
    for k in range(12):
        a = math.radians(k * 30)
        sphere(f'Mirror bulb {k}', 0.025, (1.6 + math.cos(a) * 0.4, back - 0.18, 1.15 + math.sin(a) * 0.4), mat_emit('vanity-bulb', '#fff1d6', 18))
    for k, c in enumerate(('#ff7aa2', '#f6d365', '#a18cd1', '#84fab0')):
        cyl(f'Bottle {k}', 0.03, 0.1 + k * 0.03, (1.25 + k * 0.12, back - 0.35, 0.72), mat_plain(f'bottle{k}', c, rough=0.15, coat=1))
    cyl('Rug', 0.9, 0.01, (0.2, 2.1, 0), mat_textured('ao-rug', '#ffffff', '#f0ebe6', scale=30, rough=1, sheen=1.0))
    area_light('Window daylight', (-2.3, 2.0, 2.0), (2, 2), 120, (0.85, 0.9, 1.0), rot=(0, -90, 0))
    area_light('Front fill', (0, -0.5, 1.6), (3, 1), 25, (1, 0.85, 0.9), rot=(-80, 0, 0))
    render('always-online')


SCENES = {'small-town': small_town, 'child-actor': child_actor, 'famous-parent': famous_parent,
          'bedroom-producer': bedroom_producer, 'the-block': the_block, 'quiet-loner': quiet_loner,
          'garage-band': garage_band, 'always-online': always_online}

def thumbs():
    """The picker's filmstrip: the middle of each scene, without the empty floor."""
    from PIL import Image
    os.makedirs(os.path.join(OUT, 'thumbs'), exist_ok=True)
    for i in SCENES:
        im = Image.open(os.path.join(OUT, i + '.jpg'))
        w, h = im.size
        im.crop((int(w * .15), int(h * .1), int(w * .85), int(h * .8))).resize((210, 280), Image.LANCZOS).save(
            os.path.join(OUT, 'thumbs', i + '.jpg'), quality=82, optimize=True)


if __name__ == '__main__':
    if '--thumbs' in sys.argv:
        thumbs()
        sys.exit()
    ids = [a for a in sys.argv[1:] if not a.startswith('--')] or list(SCENES)
    for i in ids:
        SCENES[i]()
    thumbs()
