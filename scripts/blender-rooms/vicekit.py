"""Vice City night look for the Blender rooms, on top of roomkit.

Revised direction (vice-city-art-audit/art-direction.md, from the GTA 6 trailers and key art):
night is loud. Several neon signs per room in hot pink, cyan and violet, a violet haze, warm lit windows,
gold and chrome accents, wet glossy floors, busy dressed rooms, and windows showing a violet or sunset sky.
Deco shapes stay: stepped crowns, portholes, fluted pilasters, eyebrow ledges, terrazzo.
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from roomkit import *
import roomkit

VICE_FONTS = os.path.join(ROOT, 'assets', 'fonts', 'vice')
roomkit.FONTS.update({
    'bodoni': os.path.join(VICE_FONTS, 'ViceBodoni.ttf'),
    'bodoni-italic': os.path.join(VICE_FONTS, 'ViceBodoniItalic.ttf'),
    'bodoni-semi': os.path.join(VICE_FONTS, 'ViceBodoniSemi.ttf'),
    'tube': os.path.join(VICE_FONTS, 'ViceJosefinLight.ttf'),
    'josefin': os.path.join(VICE_FONTS, 'ViceJosefinSemi.ttf'),
    'numbers': os.path.join(VICE_FONTS, 'ViceNumbers.ttf'),
})

CAM_H, HORIZON, LENS = 1.4, 440, 30
PINK, PINK_CORE, CYAN, AMBER = '#FF2E93', '#FFE1EF', '#22E4FF', '#FFC872'
VIOLET, HAZE, GOLD = '#B14CFF', '#7B2CBF', '#FFC857'
RED, MAGENTA, NEON_AMBER, SODIUM = '#FF3B5C', '#FF2E93', '#FFB347', '#FF9D4D'
PINK = MAGENTA


def night_reset(samples=40, exposure=0.7, sky='#2a1848', sky_strength=0.7):
    sc = reset(samples=samples, exposure=exposure)
    world_color(hexrgb(sky), sky_strength)
    camera(CAM_H, HORIZON, LENS)
    bpy.context.view_layer.update()
    return sc


# ---------------------------------------------------------------- materials
def m_plaster(name='violet-plaster', a='#2a1a52', b='#221544'):
    return mat_textured(name, a, b, scale=3, rough=0.92, bump=0.04)


def m_velvet(name='velvet', a='#3a1a5e', b='#2a1248'):
    return mat_textured(name, a, b, scale=24, rough=0.8, bump=0.05, sheen=0.25)


def m_brass(name='brass'):
    return mat_plain(name, '#e8b04a', metal=1, rough=0.22)


def m_chrome(name='chrome'):
    return mat_plain(name, '#c4c7de', metal=1, rough=0.18)


def m_darkwood(name='dark-wood'):
    return mat_wood(name, '#4a2c1c', '#22140c', 7, rough=0.3, coat=0.5, axis='X', distortion=3)


def m_leather(name='leather', a='#3a2a5e', b='#2c2050'):
    return mat_textured(name, a, b, scale=14, rough=0.45, bump=0.05, sheen=0.25, coat=0.1)


def m_terrazzo(name='terrazzo', base='#2a2050', chips=('#6c64a0', '#8e89b8', '#d07ab0', '#e8b04a'), rough=0.07, scale=38):
    """Polished terrazzo: a dark base with scattered chips, a clear coat that catches the one sign."""
    m, nt, b = roomkit._mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
    # chip mask: small distance -> chip
    msk = nt.nodes.new('ShaderNodeMath'); msk.operation = 'LESS_THAN'; msk.inputs[1].default_value = 0.22
    nt.links.new(vor.outputs['Distance'], msk.inputs[0])
    rnd = nt.nodes.new('ShaderNodeValToRGB')
    cr = rnd.color_ramp
    cr.interpolation = 'CONSTANT'
    cr.elements[0].color = col(hexrgb(base)); cr.elements[0].position = 0
    cr.elements[1].color = col(hexrgb(chips[0])); cr.elements[1].position = 0.55
    for i, c in enumerate(chips[1:]):
        e = cr.elements.new(0.7 + i * 0.1); e.color = col(hexrgb(c))
    nt.links.new(vor.outputs['Color'], rnd.inputs[0])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    nt.links.new(msk.outputs[0], mix.inputs['Factor'])
    mix.inputs['A'].default_value = col(hexrgb(base))
    nt.links.new(rnd.outputs['Color'], mix.inputs['B'])
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    ov = nt.nodes.new('ShaderNodeMix'); ov.data_type = 'RGBA'; ov.blend_type = 'OVERLAY'
    ov.inputs['Factor'].default_value = 0.25
    nt.links.new(mix.outputs['Result'], ov.inputs['A']); nt.links.new(n.outputs['Color'], ov.inputs['B'])
    nt.links.new(ov.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    roomkit._set(b, 'Coat Weight', 1.0)
    roomkit._set(b, 'Coat Roughness', 0.03)
    return m


def m_felt(name='felt', a='#0f4c5c', b='#0c4050'):
    return mat_textured(name, a, b, scale=60, rough=0.95, bump=0.08, sheen=0.0, contrast=(0.45, 0.55))


# ---------------------------------------------------------------- pieces
def neon(name, body, loc, size, font='bodoni-italic', color=PINK, strength=26, light=60, backing=None, spacing=1.0, depth=0.02):
    """The scene's one lit sign: emissive letters with a soft pink spill on the wall around it."""
    core = mat_emit(name + '-tube', color, strength)
    t = text(name, body, loc, size, core, font, extrude=0.008, spacing=spacing)
    objs = [t]
    if backing:
        w, h = backing
        objs.append(box(name + ' backing', (w, 0.03, h), (loc[0], loc[1] + 0.03, loc[2] - h / 2), mat_plain(name + '-plate', '#141133', rough=0.8), bev=0.01))
    point_light(name + ' spill', (loc[0], loc[1] - 0.45, loc[2]), light, hexrgb(color), 0.6)
    return objs


def fluted_pilaster(name, x, y, h, w=0.34, mat=None, cap=None, flutes=5):
    objs = [box(name, (w, 0.08, h), (x, y, 0), mat, bev=0.006)]
    fw = w / (flutes * 2 + 1)
    for k in range(flutes):
        objs.append(cyl(f'{name} flute {k}', fw * 0.6, h - 0.3, (x - w / 2 + fw * (2 * k + 1.5), y - 0.04, 0.15), mat, verts=12))
    if cap is not None:
        objs.append(box(name + ' cap', (w + 0.08, 0.14, 0.06), (x, y - 0.02, h), cap, bev=0.006))
        objs.append(box(name + ' cap2', (w + 0.02, 0.12, 0.05), (x, y - 0.02, h + 0.06), cap, bev=0.006))
    return objs


def stepped_crown(name, x, y, z, w, mat, steps=3, step_h=0.12):
    """A deco stepped crown: stacked boxes narrowing upward."""
    objs = []
    for k in range(steps):
        ww = w * (1 - k * 0.22)
        objs.append(box(f'{name} {k}', (ww, 0.12, step_h), (x, y, z + k * step_h), mat, bev=0.006))
    return objs


def eyebrow(name, x, y, z, w, mat, depth=0.28):
    return box(name, (w, depth, 0.05), (x, y - depth / 2, z), mat, bev=0.01)


def curtain(name, x0, x1, y, h, mat, r=0.075):
    objs = []
    n = int((x1 - x0) / (r * 1.6))
    for k in range(n):
        x = x0 + (k + 0.5) * (x1 - x0) / n
        objs.append(cyl(f'{name} fold {k}', r, h, (x, y + (0.02 if k % 2 else -0.02), 0), mat, verts=16))
    return objs


def bottles(name, x0, x1, y, z, colors=('#3b2a12', '#1d3a2a', '#4a1f2a', '#2a2a40'), seed=3):
    random.seed(seed)
    objs = []
    x = x0
    k = 0
    while x < x1:
        h = random.uniform(0.24, 0.34)
        r = random.uniform(0.03, 0.04)
        c = random.choice(colors)
        objs.append(cyl(f'{name} {k}', r, h * 0.7, (x, y, z), mat_plain(f'{name}-glass-{c}', c, rough=0.08, coat=1.0, spec=0.8), verts=20))
        objs.append(cyl(f'{name} neck {k}', r * 0.35, h * 0.3, (x, y, z + h * 0.7), mat_plain(f'{name}-glass-{c}', c, rough=0.08, coat=1.0, spec=0.8), verts=12, r2=r * 0.3))
        x += r * 2 + random.uniform(0.02, 0.06)
        k += 1
    return objs


def city_window(name, x0, x1, y, z0, z1, seed=5, towers=26, far=60.0, crown_sign=None):
    """A night skyline seen through glass: towers with a few amber windows, black water below."""
    random.seed(seed)
    objs = []
    glass = mat_glass(name + '-glass', '#cfd6ff', 0.02)
    objs.append(plane(name + ' pane', (x1 - x0, z1 - z0), ((x0 + x1) / 2, y, (z0 + z1) / 2), glass, rot=(90, 0, 0)))
    for k in range(int((x1 - x0) / 1.1) + 1):
        objs.append(box(f'{name} mullion {k}', (0.05, 0.08, z1 - z0), (x0 + k * 1.1, y - 0.02, z0), mat_plain('mullion', '#0d0b26', rough=0.5)))
    sky = mat_sky(name + '-sky', strength=0.9)
    objs.append(plane(name + ' sky', (far * 6, 60), (0, y + far * 1.5, 5), sky, rot=(90, 0, 0)))
    objs.append(sphere(name + ' sun', 3.5, (far * 0.5, y + far * 1.45, -1.0), mat_emit(name + '-sun', '#FFE29A', 3)))
    water = mat_plain(name + '-water', '#3a2050', rough=0.05, spec=0.9)
    objs.append(plane(name + ' water', (far * 6, far * 3), (0, y + far * 1.4, -40), water))
    tower_m = mat_emit(name + '-tower', '#1a1236', 0.5)
    lit = mat_emit(name + '-lit', '#ffc872', 4.0)
    crowns = [mat_emit(name + '-crown-' + c, c, 8) for c in (RED, MAGENTA, NEON_AMBER, MAGENTA, CYAN)]
    lit_cool = mat_emit(name + '-lit2', '#c9d2ff', 1.6)
    for k in range(towers):
        d = random.uniform(far * 0.45, far * 1.3)
        tx = random.uniform(-0.55, 0.55) * d * 1.3
        tw = random.uniform(4, 9)
        th = random.uniform(18, 46)
        objs.append(box(f'{name} tower {k}', (tw, 4, th), (tx, y + d, -40), tower_m))
        if random.random() < 0.35:
            objs.append(box(f'{name} crown {k}', (tw + 0.2, 4.2, 0.6), (tx, y + d, -40 + th - 1.5), random.choice(crowns)))
        rows = int(th / 3.2)
        for r in range(rows):
            if random.random() < 0.7:
                for c in range(int(tw / 1.6)):
                    if random.random() < 0.45:
                        objs.append(box(f'{name} w{k}-{r}-{c}', (0.5, 0.05, 0.6), (tx - tw / 2 + 0.8 + c * 1.6, y + d - 2.03, -40 + 2 + r * 3.2), lit if random.random() < 0.75 else lit_cool))
    for o in objs:
        if o.type == 'MESH' and 'mullion' not in o.name:
            o.visible_shadow = False
    return objs


def window_hole(wall, x0, x1, y, z0, z1):
    """Cut a window opening through a wall box so the skyline behind shows."""
    c = box(wall.name + ' hole', (x1 - x0, 1.0, z1 - z0), ((x0 + x1) / 2, y, z0))
    boolean_cut(wall, c)
    return c


def amber_strip(name, size, loc, strength=6, rot=(0, 0, 0)):
    return box(name, size, loc, mat_emit(name + '-amber', AMBER, strength), rot=rot)


def finish(room, bloom=0.5, haze=HAZE, haze_strength=0.32):
    bpy.context.view_layer.update()
    room.render()
    return room.export(bloom=bloom, post=haze_post(haze, haze_strength))


F_PX = 1600.0  # focal length in pixels at 1920 wide (30 mm on a 36 mm sensor)


def at_px(px_x, row, depth):
    """World (x, z) on the plane at `depth` that shows at pixel (px_x, row)."""
    return (px_x - 960) * depth / F_PX, CAM_H + (HORIZON - row) * depth / F_PX


def sign_board(name, box_px, depth, layer_origin=(0, 0), pad=0.06, light=40):
    """An unlit sign board where location-signs.tsx writes the place's name in tube pink.
    box_px is (x0, y0, x1, y1) in the layer's pixels; the board sits on the wall at `depth`."""
    x0, y0, x1, y1 = box_px
    ox, oy = layer_origin
    ax0, az1 = at_px(x0 + ox, y0 + oy, depth)
    ax1, az0 = at_px(x1 + ox, y1 + oy, depth)
    w, h = ax1 - ax0 + pad * 2, az1 - az0 + pad * 2
    objs = [box(name, (w, 0.04, h), ((ax0 + ax1) / 2, depth - 0.03, az0 - pad), mat_plain(name + '-plate', '#151236', rough=0.85), bev=0.01)]
    objs.append(box(name + ' rim', (w + 0.03, 0.03, h + 0.03), ((ax0 + ax1) / 2, depth - 0.005, az0 - pad - 0.015), m_brass(name + '-rim'), bev=0.006))
    point_light(name + ' spill', ((ax0 + ax1) / 2, depth - 0.5, (az0 + az1) / 2), light, hexrgb(PINK), 0.8)
    return objs


def mat_sky(name, stops=(('#FFE29A', 0.40), ('#FFB35C', 0.47), ('#FF7A8A', 0.55), ('#C04FA5', 0.66), ('#5B4BB7', 0.85), ('#2A1660', 1.0)), strength=1.5, axis='Y'):
    """Golden-hour sky on a vertical plane: sun yellow at the horizon up through peach, coral, magenta and lavender."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    r = nt.nodes.new('ShaderNodeValToRGB')
    cr = r.color_ramp
    cr.elements[0].color = col(hexrgb(stops[0][0])); cr.elements[0].position = stops[0][1]
    cr.elements[1].color = col(hexrgb(stops[-1][0])); cr.elements[1].position = stops[-1][1]
    for c, pos in stops[1:-1]:
        e = cr.elements.new(pos); e.color = col(hexrgb(c))
    nt.links.new(sep.outputs[axis], r.inputs[0])
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = strength
    nt.links.new(r.outputs['Color'], em.inputs['Color'])
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(em.outputs[0], o.inputs[0])
    return m


def sunset_backdrop(name, y, width=400, height=200, z0=-20):
    """A big sunset sky card far behind a scene."""
    o = plane(name, (width, height), (0, y, z0 + height / 2), mat_sky(name + '-sky'), rot=(90, 0, 0))
    o.visible_shadow = False
    return o
    return plane(name, (width, height), (0, y, z0 + height / 2), mat_sky(name + '-sky'), rot=(90, 0, 0))


def tube(name, p0, p1, color=CYAN, r=0.012, strength=18, light=0.0):
    """A straight neon tube between two points, with an optional soft spill."""
    o = rod(name, p0, p1, r, mat_emit(name + '-' + color, color, strength), verts=10)
    if light:
        mid = tuple((a + b) / 2 for a, b in zip(p0, p1))
        point_light(name + ' spill', (mid[0], mid[1] - 0.35, mid[2]), light, hexrgb(color), 0.5)
    return o


def tube_rect(name, x0, x1, z0, z1, y, color=CYAN, light=0.0, r=0.012):
    pts = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]
    out = [tube(f'{name} {i}', pts[i], pts[(i + 1) % 4], color, r) for i in range(4)]
    if light:
        point_light(name + ' spill', ((x0 + x1) / 2, y - 0.4, (z0 + z1) / 2), light, hexrgb(color), 0.8)
    return out


def tube_arch(name, x, y, z, radius, color=VIOLET, segs=18, light=0.0):
    out = []
    for i in range(segs):
        a0, a1 = math.pi * i / segs, math.pi * (i + 1) / segs
        out.append(tube(f'{name} {i}', (x + radius * math.cos(a0), y, z + radius * math.sin(a0)), (x + radius * math.cos(a1), y, z + radius * math.sin(a1)), color))
    if light:
        point_light(name + ' spill', (x, y - 0.4, z + radius * 0.6), light, hexrgb(color), 0.8)
    return out


def sign(name, body, loc, size, color=PINK, font='bodoni-italic', light=40, strength=24, spacing=1.0):
    """Another neon sign: the room can have several now."""
    return neon(name, body, loc, size, font, color, strength, light, spacing=spacing)


def palm(name, x, y, h=1.6, pot=None):
    """A potted palm: brass pot, a slim trunk and arching fronds."""
    leaf = mat_textured('palm-leaf', '#1f5a3a', '#16442c', scale=20, rough=0.6, bump=0.1, sheen=0.2)
    trunk = mat_textured('palm-trunk', '#5a3e28', '#3e2a1a', scale=30, rough=0.9, bump=0.3)
    objs = [cyl(name + ' pot', 0.22, 0.42, (x, y, 0), pot or m_brass(name + '-pot'), r2=0.27),
            rod(name + ' trunk', (x, y, 0.4), (x + 0.05, y, h), 0.04, trunk)]
    random.seed(len(name) * 13 + int(x * 10))
    for k in range(9):
        a = k * 40 + random.uniform(-10, 10)
        ln = random.uniform(0.6, 0.85)
        tip = (x + 0.05 + math.cos(math.radians(a)) * ln, y + math.sin(math.radians(a)) * ln * 0.5, h - random.uniform(0.15, 0.45))
        objs.append(rod(f'{name} frond {k}', (x + 0.05, y, h), tip, 0.05, leaf, r2=0.005))
    return objs


def haze_post(top=HAZE, strength=0.32, glow_amt=0.35):
    """Violet haze: a screen-blended glow that is thickest near the ceiling and around bright light."""
    def post(im):
        from PIL import Image, ImageChops, ImageFilter
        rgb = im.convert('RGB')
        w, h = rgb.size
        grad = Image.linear_gradient('L').resize((w, h)).transpose(Image.FLIP_TOP_BOTTOM)
        grad = grad.point(lambda v: int((v / 255) ** 1.6 * 255 * strength))
        r, g, b = [int(c * 255) for c in [pow(v, 1 / 2.2) for v in hexrgb(top)]]
        tint = Image.new('RGB', (w, h), (r, g, b))
        layer = Image.composite(tint, Image.new('RGB', (w, h)), grad)
        glow = rgb.filter(ImageFilter.GaussianBlur(60)).point(lambda v: int(v * glow_amt))
        out = ImageChops.screen(ImageChops.screen(rgb, layer), glow)
        if im.mode == 'RGBA':
            out = out.convert('RGBA'); out.putalpha(im.getchannel('A'))
        return out
    return post


def cash(name, x, y, z, n=3, rot=0):
    bill = mat_plain('cash', '#8fbf7a', rough=0.7)
    band = mat_plain('cash-band', '#FFC857', rough=0.5)
    out = []
    for k in range(n):
        out.append(box(f'{name} {k}', (0.16, 0.07, 0.04), (x + k * 0.02, y + (k % 2) * 0.03, z + k * 0.04), bill, rot=(0, 0, rot + k * 7)))
        out.append(box(f'{name} band {k}', (0.03, 0.075, 0.042), (x + k * 0.02, y + (k % 2) * 0.03, z + k * 0.04), band, rot=(0, 0, rot + k * 7)))
    return out


def solo_cup(name, x, y, z, color='#d8283a'):
    return cyl(name, 0.045, 0.12, (x, y, z), mat_plain('cup-' + color, color, rough=0.4), r2=0.055)


def cocktail(name, x, y, z, drink='#FF7A8A'):
    return [cyl(name + ' stem', 0.008, 0.1, (x, y, z), mat_glass('stem')),
            cyl(name + ' bowl', 0.01, 0.07, (x, y, z + 0.1), mat_glass('cocktail-glass', '#fff0f4'), r2=0.06),
            cyl(name + ' drink', 0.008, 0.05, (x, y, z + 0.11), mat_plain('drink-' + drink, drink, rough=0.1, coat=1), r2=0.05)]


def phone(name, x, y, z, rot=15):
    return [box(name, (0.075, 0.15, 0.01), (x, y, z), mat_plain('phone', '#111018', rough=0.25, coat=1), rot=(0, 0, rot)),
            box(name + ' screen', (0.065, 0.135, 0.002), (x, y, z + 0.01), mat_emit('phone-screen', '#ffb0c8', 1.5), rot=(0, 0, rot))]


def shades(name, x, y, z):
    lens = mat_plain('shades-lens', '#2a1a10', rough=0.05, coat=1, metal=0.4)
    return [box(name + ' l', (0.06, 0.03, 0.012), (x - 0.035, y, z), lens), box(name + ' r', (0.06, 0.03, 0.012), (x + 0.035, y, z), lens),
            box(name + ' bridge', (0.13, 0.008, 0.008), (x, y + 0.015, z + 0.005), m_brass('shades-gold'))]


def sports_car(name, x, y, paint='#FF2E93', facing=1):
    """A low wedge sports car, side-on: body, glasshouse, wheels, chrome strip."""
    body = mat_plain(name + '-paint', paint, rough=0.15, coat=1.0, metal=0.3)
    glass = mat_plain(name + '-glass', '#1a1030', rough=0.05, coat=1)
    tyre = mat_plain('tyre', '#111018', rough=0.8)
    rim = m_chrome(name + '-rim')
    o = [box(name + ' body', (4.3, 1.85, 0.62), (x, y, 0.2), body, bev=0.12),
         profile_extrude(name + ' cabin', [(-1.0 * facing, 0), (1.1 * facing, 0), (0.55 * facing, 0.42), (-0.6 * facing, 0.42)], 1.5, (x, y - 0.75, 0.8), glass, bev=0.03),
         box(name + ' strip', (4.2, 0.02, 0.03), (x, y - 0.94, 0.5), rim)]
    for dx in (-1.35, 1.35):
        o += [cyl(f'{name} tyre {dx}', 0.34, 0.26, (x + dx, y - 0.8, 0.34), tyre, rot=(90, 0, 0)),
              cyl(f'{name} rim {dx}', 0.22, 0.27, (x + dx, y - 0.8, 0.34), rim, rot=(90, 0, 0))]
    o.append(box(name + ' tail', (0.04, 1.6, 0.08), (x - 2.16 * facing, y, 0.55), mat_emit(name + '-tail', RED, 6)))
    return o
