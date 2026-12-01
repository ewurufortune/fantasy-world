"""Vice City's street fronts (the entrance still at the top of a place's screen), built and rendered in Blender.

  python scripts/blender/vice_entrances.py <front> [--preview]

<front> is one of club, events, court, police, home, mansion, island, yacht. Each writes assets/arrivals/<front>.jpg
(1800 x 1200) in the frame src/classic/places/entrance-plan.ts expects: 1200 x 800 art units, the pavement from
y 446, the kerb at 600, the traffic lane at 706 and the door at x 820. The camera is orthographic, tilted 30 degrees
down, so the facade reads flat like the old painted fronts while the pavement and road show as bands. Sign panels sit
where src/classic/places/entrance-signs.tsx writes each place's name; club, mansion and yacht have their names built in.

Times of day vary by place (art-direction.md): busy, colourful nights for the club and the theatre, bleached
daylight for the courthouse, the police station, the apartment block, the island and the marina, sunset at the mansion.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import velour_lib as L  # noqa: E402
import waterfront_lib as V  # noqa: E402

ROOT = V.ROOT
OUT = os.environ.get('OUT', os.path.join(ROOT, 'assets', 'arrivals'))
WORK = os.environ.get('WORK', '/tmp/vice-entrances')
os.makedirs(WORK, exist_ok=True)

K = 0.02                 # metres per art unit on screen
THETA = math.radians(30)  # camera tilt
DOOR_X = (820 - 600) * K


def art_z(y_art):
    """Height on the facade plane (y = 0) that lands on art row `y_art`."""
    return (446 - y_art) * K / math.cos(THETA)


def art_depth(y_art):
    """Ground depth (negative = toward the camera) that lands on art row `y_art`."""
    return -(y_art - 446) * K / math.sin(THETA)


def ax(x_art):
    return (x_art - 600) * K


KERB_Y, LANE_Y = art_depth(600), art_depth(706)


def setup(look):
    s = L.reset()
    s.render.resolution_x, s.render.resolution_y = 1800, 1200
    cam = bpy.data.cameras.new('Camera')
    cam.type = 'ORTHO'
    cam.ortho_scale = 1200 * K
    cam.sensor_fit = 'HORIZONTAL'
    cam.clip_end = 600
    ob = bpy.data.objects.new('Camera', cam)
    s.collection.objects.link(ob)
    d = (0, math.cos(THETA), -math.sin(THETA))
    u = (0, math.sin(THETA), math.cos(THETA))
    off = 46 * K  # art centre row 400 sits 46 units above the door sill
    ob.location = (0, -80 * d[1] + u[1] * off, -80 * d[2] + u[2] * off)
    ob.rotation_euler = (math.pi / 2 - THETA, 0, 0)
    s.camera = ob
    if look == 'day':
        V.day_sky(haze=0)
        sky_card(['#FFEBD8', '#E6D9EE', '#9CC0F2', '#5E95E6'])
    elif look == 'sunset':
        V.golden_sky(sun_disc=False)
        sky_card(['#FFE29A', '#FFB35C', '#FF7A8A', '#C04FA5', '#5B4BB7'])
    else:
        night_world()
        sky_card(['#FF8A5C', '#C04FA5', '#4A2C8A', '#1E1A5C', '#0E1240'], strength=1.0)
    return s


def night_world():
    """A Vice night: deep blue overhead with the city's warm glow low down; a soft blue moon fill."""
    w = bpy.context.scene.world
    nt = w.node_tree
    bg = nt.nodes['Background']
    bg.inputs[0].default_value = (*V.hexc('#2A2466'), 1)
    bg.inputs[1].default_value = 0.6
    li = bpy.data.lights.new('Moon', 'SUN')
    li.color = V.hexc('#9DB4FF')
    li.energy = 0.35
    ob = bpy.data.objects.new('Moon', li)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = (math.radians(50), 0, math.radians(30))


def sky_card(colours, strength=1.0):
    """The sky behind the buildings: an emissive gradient card (an orthographic camera sees no world gradient)."""
    m = bpy.data.materials.new('Sky card')
    nt = m.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    n = len(colours)
    cr.elements[0].position, cr.elements[0].color = 0.5, (*V.hexc(colours[0]), 1)
    cr.elements[1].position, cr.elements[1].color = 1.0, (*V.hexc(colours[-1]), 1)
    for i, c in enumerate(colours[1:-1], 1):
        e = cr.elements.new(0.5 + i / (n - 1) * 0.5)
        e.color = (*V.hexc(c), 1)
    nt.links.new(sep.outputs['Y'], ramp.inputs[0])
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs[1].default_value = strength
    nt.links.new(ramp.outputs[0], em.inputs[0])
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(em.outputs[0], out.inputs[0])
    # Facing the camera, 30 m back and centred on the frame (an orthographic camera sees it flat): the gradient's
    # upper half fills the strip of sky above the roofs.
    cz = (46 * K - 30 * math.sin(THETA)) / math.cos(THETA)
    card = L.plane('Sky card', (0, 30, cz), (200, 20), m, rot=(math.pi / 2 - THETA, 0, 0))
    card.visible_shadow = False
    card.visible_diffuse = False
    return card


# ---------------------------------------------------------------------------------------------------------------
# The street every front shares
# ---------------------------------------------------------------------------------------------------------------

def street(look, rng, pave='#E9D9CC', kerb_right=False, palms=(), lamps=(-10.5, 10.5), traffic=True, road=True, pavement=True):
    night = look == 'night'
    pav = V.textured('Pavement', V.hexc(pave), var=0.08, scale=6, rough=0.75)
    if pavement:
        L.plane('Pavement', (0, (KERB_Y + 2) / 2, 0), (40, 2 - KERB_Y), pav)
    for x in (range(-12, 13, 2) if pavement else ()):
        L.box('Paver joint', (x, KERB_Y / 2, 0.002), (0.02, -KERB_Y, 0.003), L.mat('Joint', V.hexc('#B9A89C'), rough=0.8))
    L.box('Kerb', (0, KERB_Y - 0.1, 0.08), (40, 0.25, 0.16), L.mat('Kerb', V.hexc('#D8D2CC'), rough=0.7))
    if road:
        asphalt = V.textured('Asphalt', V.hexc('#3A3840' if not night else '#22202A'), var=0.15, scale=20, rough=0.5 if night else 0.8)
        L.plane('Road', (0, KERB_Y - 10, -0.02), (40, 20), asphalt)
        dash = L.mat('Lane dash', V.hexc('#F2E6C8'), rough=0.6)
        for x in range(-12, 13, 4):
            L.box('Dash', (x, art_depth(762), -0.01), (2.0, 0.18, 0.01), dash)
        if traffic and night:
            # Light trails on the far side of the road: warm white one way, red the other.
            for k in range(7):
                xx = rng.uniform(-12, 12)
                L.box('Headlight trail', (xx, art_depth(785), 0.6), (rng.uniform(2, 5), 0.06, 0.07), L.emission('Headlights', (1, 0.9, 0.75), 14))
                L.box('Taillight trail', (rng.uniform(-12, 12), art_depth(790), 0.55), (rng.uniform(2, 5), 0.06, 0.06), L.emission('Taillights', (1, 0.06, 0.03), 12))
    trunk = V.textured('Palm trunk', (0.3, 0.22, 0.15), var=0.4, scale=14, stretch=(1, 1, 6), rough=0.9, bump=0.4)
    frond = L.mat('Frond', (0.04, 0.13, 0.05) if not night else (0.02, 0.05, 0.03), rough=0.6)
    for x in palms:
        L.cylinder('Planter', (x, -1.6, 0.3), 0.55, 0.6, L.mat('Planter', V.PASTELS['white'], rough=0.6), verts=24)
        V.palm('Palm', (x, -1.6, 0.6), rng.uniform(7.5, 8.5), rng, None, trunk, frond, lean=(rng.uniform(-0.05, 0.05), 0), size=1.0)
    lamp_m = L.mat('Lamp black', (0.03, 0.03, 0.035), rough=0.4, metal=0.6)
    for x in lamps:
        L.cylinder('Lamp post', (x, KERB_Y + 0.6, 2.4), 0.07, 4.8, lamp_m, verts=12)
        L.sphere('Lamp globe', (x, KERB_Y + 0.6, 4.95), 0.25, L.emission('Lamp globe', (1, 0.78, 0.5), 8 if night else 0.4))
        if night:
            L.point('Lamp light', (x, KERB_Y + 0.4, 4.7), (1, 0.62, 0.32), 900, radius=0.3)


def facade(x0, x1, z1, colour, depth=10.0, lit=0.0, cols=1 / 1.8, rows=3.2, frame=0.32, seed=0, y=0.0, name='Facade'):
    m = V.windows_mat(name, wall=colour, density=lit, cols=cols, rows=rows, frame=frame, seed=seed, cool=0.25, strength=3.5)
    return L.box(name, ((x0 + x1) / 2, y + depth / 2, z1 / 2), (x1 - x0, depth, z1), m)


def plain(name, colour, rough=0.8, var=0.06):
    return V.textured(name, colour, var=var, scale=5, rough=rough)


def band(x0, x1, z, h, mat, y=-0.12, d=0.3, name='Band'):
    return L.box(name, ((x0 + x1) / 2, y, z), (x1 - x0, d, h), mat)


def door(x, glow, look, w=2.0, h=2.7, frame='#F6F1E9', name='Door'):
    """A double glass door in a recess, warm light inside."""
    L.box(name + ' recess', (x, 0.05, h / 2), (w + 0.3, 0.4, h + 0.15), L.mat(name + ' recess', (0.05, 0.04, 0.05), rough=0.6))
    L.box(name + ' frame', (x, -0.12, h / 2 + 0.05), (w + 0.4, 0.08, h + 0.25), L.mat(name + ' frame', V.hexc(frame), rough=0.4, metal=0.3))
    strength = 3.0 if look == 'night' else 1.2
    L.box(name + ' glass', (x, -0.1, h / 2), (w, 0.04, h), L.emission(name + ' light', glow, strength))
    L.box(name + ' split', (x, -0.13, h / 2), (0.05, 0.04, h), L.mat(name + ' bar', (0.75, 0.6, 0.3), rough=0.3, metal=1.0))
    for dx in (-0.25, 0.25):
        L.box(name + ' handle', (x + dx, -0.16, h * 0.48), (0.03, 0.04, 0.7), L.mat(name + ' bar', (0.75, 0.6, 0.3), rough=0.3, metal=1.0))
    if look == 'night':
        L.point(name + ' spill', (x, -0.8, 1.4), glow, 120, radius=0.6)


def stanchions(x, coll=None):
    brass = L.mat('Brass', (0.85, 0.6, 0.3), rough=0.25, metal=1.0)
    rope = L.mat('Rope velvet', V.hexc('#B0123F'), rough=0.6, sheen=1.0)
    for side in (-1, 1):
        pts = [x + side * 1.4, x + side * 2.6]
        for px in pts:
            L.lathe('Stanchion', [(0, 0), (0.15, 0), (0.15, 0.03), (0.04, 0.06), (0.025, 0.08), (0.025, 0.9), (0.05, 0.95), (0, 1.0)],
                    (px, -1.2, 0), brass)
        L.rope('Rope', (pts[0], -1.2, 0.88), (pts[1], -1.2, 0.88), 0.18, 0.025, rope)


def window_row(x0, x1, z, h, n, look, rng, glass='#2C3E50', warm=0.5, name='Window'):
    """A row of separate windows with white frames; at night some are lit in assorted warm and cool colours."""
    w = (x1 - x0) / n
    palette = [(1.0, 0.62, 0.3), (1.0, 0.75, 0.45), (1.0, 0.45, 0.55), (0.55, 0.75, 1.0), (1.0, 0.85, 0.6)]
    for i in range(n):
        cx = x0 + w * (i + 0.5)
        L.box(name + ' frame', (cx, -0.05, z), (w * 0.72, 0.1, h), L.mat('Window frame', V.PASTELS['white'], rough=0.5))
        if look == 'night' and rng.random() < warm:
            mat = L.emission(name + f' lit {i}', rng.choice(palette), rng.uniform(1.5, 3.5))
        elif look == 'night':
            mat = L.mat('Dark pane', (0.02, 0.025, 0.04), rough=0.1, coat=1.0)
        else:
            mat = L.mat('Pane', V.hexc(glass), rough=0.05, coat=1.0)
        L.box(name + ' pane', (cx, -0.1, z), (w * 0.62, 0.04, h * 0.84), mat)


# ---------------------------------------------------------------------------------------------------------------
# The fronts
# ---------------------------------------------------------------------------------------------------------------

def club(rng):
    """Neon Palms: the pink Deco nightclub on Ocean Drive, on a busy night."""
    look = 'night'
    setup(look)
    pink = plain('Club pink', V.hexc('#E58FAA'))
    white = plain('Trim', V.PASTELS['white'], rough=0.6)
    facade(-12.5, 12.5, 8.2, V.hexc('#D9809E'), lit=0.0, name='Club body')
    window_row(-9.5, -1.0, 4.6, 1.3, 4, look, rng, warm=0.7)
    window_row(-9.5, -1.0, 6.7, 1.3, 4, look, rng, warm=0.6)
    window_row(9.4, 12.4, 4.6, 1.3, 1, look, rng, warm=1.0)
    for z in (art_z(300), 5.6, 8.2):
        band(-12.5, 12.5, z, 0.12, white, d=0.5, name='Eyebrow')
    # A rounded corner tower on the left with a vertical neon fin.
    L.cylinder('Corner tower', (-11.5, 0.6, 4.9), 1.6, 9.8, pink, verts=48)
    band(-13.2, -9.8, 9.9, 0.5, white, name='Tower cap')
    L.box('Fin', (-9.2, -0.7, art_z(150)), (0.3, 1.4, 4.6), white)
    V.neon('Fin neon', 'OPEN', (-9.2, -1.45, art_z(150)), 0.62, (1.0, 0.55, 0.15), strength=26, vertical=True, tube=0.03)
    # Name sign over the door (the art keeps the club's name): NEON PALMS in hot pink, a cyan palm beside it.
    L.box('Sign board', (DOOR_X, -0.25, art_z(162)), (8.6, 0.12, 1.6), L.mat('Sign board', (0.08, 0.03, 0.06), rough=0.5))
    V.neon('Club neon', 'NEON PALMS', (DOOR_X, -0.35, art_z(162)), 1.05, V.PINK, strength=30, tube=0.035)
    V.neon('Palm neon', '*', (DOOR_X + 4.7, -0.35, art_z(162)), 1.2, (0.15, 0.85, 0.8), strength=20, tube=0.03)
    # A marquee canopy with bulbs, the door, ropes.
    L.box('Canopy', (DOOR_X, -0.9, 3.3), (4.6, 1.8, 0.3), white)
    for k in range(13):
        L.sphere('Bulb', (DOOR_X - 2.2 + k * 0.367, -1.81, 3.2), 0.06, L.emission('Bulb', (1, 0.78, 0.45), 18))
    door(DOOR_X, (1.0, 0.35, 0.55), look)
    L.area('Door wash', (DOOR_X, -2.0, 3.0), (DOOR_X, 0, 0.5), V.PINK, 260, size=(3, 1))
    stanchions(DOOR_X)
    # Magenta tube lines along the eyebrows and warm neon names down the block.
    for z in (art_z(300) - 0.12,):
        L.box('Eyebrow tube', (-5.5, -0.42, z), (12.5, 0.04, 0.04), L.emission('Tube', V.hexc('#FF4FA0'), 14))
    V.neon('Cocktails neon', 'Cocktails', (-5.2, -0.3, 3.7), 0.7, (1.0, 0.2, 0.1), strength=22, tube=0.025)
    L.area('Facade wash L', (-6, -4, 0.3), (-6, 0, 7), (1.0, 0.45, 0.6), 600, size=(8, 0.5))
    L.area('Facade wash R', (8, -4, 0.3), (8, 0, 7), (1.0, 0.55, 0.35), 400, size=(6, 0.5))
    # Street clutter: a scooter, a newspaper box, a bin.
    scooter(-3.2, -3.2, V.hexc('#2FB7B0'))
    L.box('News box', (-7.6, -0.9, 0.55), (0.5, 0.45, 1.1), L.mat('News box', V.hexc('#E2574C'), rough=0.4), bevel=0.04)
    street(look, rng, pave='#CFC3C9', palms=(-7.4, -2.6))
    return 'club'


def scooter(x, y, colour):
    body = L.mat('Scooter', colour, rough=0.25, coat=1.0)
    tyre = L.mat('Tyre', (0.02, 0.02, 0.02), rough=0.8)
    L.box('Scooter body', (x, y, 0.5), (1.3, 0.4, 0.4), body, bevel=0.15, segments=4)
    L.box('Scooter seat', (x - 0.2, y, 0.78), (0.6, 0.32, 0.1), L.mat('Seat', (0.05, 0.04, 0.04), rough=0.6), bevel=0.04)
    L.cylinder('Scooter column', (x + 0.55, y, 0.85), 0.04, 0.8, body, rot=(0, math.radians(-15), 0))
    for dx in (-0.5, 0.55):
        L.cylinder('Scooter wheel', (x + dx, y, 0.22), 0.22, 0.12, tyre, rot=(math.radians(90), 0, 0))


def events(rng):
    """The Starlite Theatre: the old Deco movie palace with a neon fin, on gala night."""
    look = 'night'
    setup(look)
    cream = plain('Theatre cream', V.hexc('#F1DFC6'))
    peach = plain('Theatre peach', V.hexc('#F2B79A'))
    gold = L.mat('Gold', (0.85, 0.6, 0.28), rough=0.3, metal=1.0)
    facade(-12.5, 12.5, 8.4, V.hexc('#EBC3A8'), name='Theatre body')
    # Name frieze across the top (the game writes the venue in gold here).
    band(-6.6, 6.6, art_z(150), 1.25, L.mat('Frieze ink', V.hexc('#22304A'), rough=0.5), d=0.4, name='Frieze')
    band(-6.8, 6.8, art_z(150) + 0.72, 0.1, gold, d=0.45, name='Frieze rule')
    band(-6.8, 6.8, art_z(150) - 0.72, 0.1, gold, d=0.45, name='Frieze rule')
    # Stepped deco crown and fluted pilasters.
    for k, (w, h) in enumerate(((16, 0.8), (10, 1.6), (4, 2.6))):
        L.box('Crown', (0, 0.5, 8.4 + h / 2 + (0.8 if k == 2 else 0) * 0), (w, 1.0, h), peach if k % 2 == 0 else cream)
    for x in (-11.5, -4.4, 4.4 if False else -10.0, 11.5):
        pass
    for x in (-11.8, -3.5, 2.0, 11.8):
        L.box('Pilaster', (x, -0.15, 4.2), (0.5, 0.3, 8.4), cream)
        for f in (-0.12, 0.0, 0.12):
            L.box('Flute', (x + f, -0.31, 4.2), (0.03, 0.04, 8.0), gold)
    # Poster cases where the game hangs the show's boards.
    for x0 in (155, 455):
        cx, cz = ax(x0 + 70), art_z(320)
        L.box('Poster frame', (cx, -0.18, cz), (ax(x0 + 150) - ax(x0 - 10), 0.12, art_z(220) - art_z(420)), gold)
        L.box('Poster light', (cx, -0.22, cz), (ax(x0 + 140) - ax(x0), 0.04, art_z(230) - art_z(410)), L.emission('Poster glow', (1, 0.85, 0.65), 1.5))
    # The vertical fin with STARLITE and a star on top, on the right edge.
    L.box('Fin', (10.4, -0.9, 6.8), (0.5, 1.8, 7.6), L.mat('Fin', V.hexc('#2A2244'), rough=0.5))
    V.neon('Fin neon', 'STARLITE', (10.4, -1.85, 6.8), 0.82, (1.0, 0.25, 0.55), strength=28, vertical=True, tube=0.03)
    V.neon('Fin star', '*', (10.4, -1.85, 11.2), 1.6, (1.0, 0.75, 0.25), strength=30, tube=0.04)
    # The marquee over the door: a dark face for the show's name, chaser bulbs, a red underside.
    mz = art_z(194)
    L.box('Marquee', (DOOR_X, -1.1, mz), (5.6, 2.2, 1.3), L.mat('Marquee face', (0.06, 0.04, 0.08), rough=0.5))
    for row in (mz + 0.75, mz - 0.75):
        for k in range(17):
            L.sphere('Bulb', (DOOR_X - 2.7 + k * 0.3375, -2.25, row), 0.06, L.emission('Bulb', (1, 0.8, 0.45), 20))
    L.box('Marquee soffit', (DOOR_X, -1.1, mz - 0.7), (5.6, 2.2, 0.08), L.emission('Soffit', (1.0, 0.5, 0.3), 2.5))
    L.point('Under marquee', (DOOR_X, -1.5, mz - 1.0), (1.0, 0.6, 0.35), 500, radius=0.8)
    door(DOOR_X, (1.0, 0.7, 0.4), look, w=2.4)
    L.box('Ticket booth', (ax(640), -0.9, 1.3), (1.4, 1.2, 2.6), L.mat('Booth', V.hexc('#C0405E'), rough=0.3, coat=1.0), bevel=0.2)
    L.box('Booth glass', (ax(640), -1.52, 1.6), (1.0, 0.04, 0.9), L.emission('Booth light', (1, 0.8, 0.55), 2.5))
    L.box('Red carpet', (DOOR_X, -2.9, 0.012), (2.6, 5.8, 0.02), L.mat('Carpet', V.hexc('#9E1030'), rough=0.9))
    stanchions(DOOR_X)
    L.area('Facade wash', (-3, -5, 0.3), (-3, 0, 8), (1.0, 0.62, 0.4), 900, size=(14, 0.5))
    L.area('Fin wash', (10.4, -4, 0.5), (10.4, -1, 8), V.MAGENTA, 250, size=(1, 0.5))
    street(look, rng, pave='#D2C4BC', palms=(-11.2,), lamps=(-9.6, 6.3))
    return 'events'


def court(rng):
    """Dade County Courthouse: white limestone Deco civic block, hard midday light."""
    look = 'day'
    setup(look)
    stone = plain('Limestone', V.hexc('#EFE6D6'), var=0.05)
    sand = plain('Sand stone', V.hexc('#E3CFA9'))
    facade(-12.5, 12.5, 8.0, V.hexc('#EAE0CF'), name='Court body')
    band(-6.4, 6.4, art_z(154), 1.2, stone, d=0.35, name='Name frieze')
    band(-12.5, 12.5, 8.1, 0.4, sand, d=0.6, name='Cornice')
    # A stepped tower rising behind the centre.
    for k, (w, h, y) in enumerate(((10, 3.0, 3), (6, 4.0, 5), (3, 3.0, 7))):
        L.box('Tower', (0, y, 8.0 + h / 2 + sum(x[1] for x in ((10, 3.0, 3), (6, 4.0, 5))[:k])), (w, 4, h), stone if k % 2 == 0 else sand)
    # Deco pilasters as flattened columns, tall windows between.
    for i in range(9):
        x = -11.3 + i * 2.8
        L.box('Pilaster', (x, -0.2, 2.8), (0.55, 0.4, 5.6), stone)
        L.box('Capital', (x, -0.3, 5.75), (0.8, 0.5, 0.35), sand)
    for i in range(8):
        x = -9.9 + i * 2.8
        if abs(x - DOOR_X) < 1.6:
            continue
        L.box('Window', (x, -0.05, 3.0), (1.3, 0.1, 3.6), L.mat('Window glass', V.hexc('#4F7FA8'), rough=0.05, coat=1.0))
        for z in (2.2, 3.6):
            L.box('Mullion', (x, -0.1, z), (1.3, 0.05, 0.06), L.mat('Bronze', (0.4, 0.28, 0.15), rough=0.3, metal=1.0))
    door(DOOR_X, (1.0, 0.9, 0.75), look, w=2.2, h=3.4, frame='#8C6A3E')
    # Steps up to the door, banners, palms, a bench, a hot-dog cart.
    for k in range(3):
        L.box('Step', (DOOR_X, -0.5 - k * 0.35, 0.05 + 0.0), (4.4 + k * 0.6, 0.35, 0.1), stone)
    for x in (-10.6, 9.4 + 0.0):
        L.box('Banner', (x, -0.35, 3.6), (0.9, 0.05, 2.6), L.mat('Banner', V.hexc('#1E6F78'), rough=0.7))
    L.box('Bench', (-3.6, -2.2, 0.45), (1.8, 0.45, 0.08), L.mat('Bench wood', (0.35, 0.2, 0.1), rough=0.6))
    for dx in (-0.7, 0.7):
        L.box('Bench leg', (-3.6 + dx, -2.2, 0.22), (0.06, 0.4, 0.44), L.mat('Iron', (0.05, 0.05, 0.05), rough=0.4, metal=0.8))
    L.box('Cart', (-8.5, -3.0, 0.7), (1.6, 0.8, 0.9), L.mat('Cart', V.PASTELS['white'], rough=0.4), bevel=0.05)
    L.box('Umbrella', (-8.5, -3.0, 2.3), (2.0, 2.0, 0.08), L.mat('Umbrella', V.hexc('#F2B33D'), rough=0.7))
    L.cylinder('Umbrella pole', (-8.5, -3.0, 1.6), 0.03, 1.4, L.mat('Pole', (0.6, 0.6, 0.6), rough=0.3, metal=1.0))
    street(look, rng, pave='#E6DCD0', palms=(-11.6, 11.6), lamps=(-9.0, 9.0))
    return 'court'


def police(rng):
    """Metro-Dade PD: a mint-and-white Streamline station, harsh daylight."""
    look = 'day'
    setup(look)
    mint = plain('Mint', V.hexc('#BFE8D8'))
    white = plain('White', V.PASTELS['white'], rough=0.6)
    navy = L.mat('Navy', V.hexc('#1E2C48'), rough=0.5)
    facade(-12.5, 12.5, 8.4, V.hexc('#BFE8D8'), name='Station body')
    # Two pale sign panels for the station's name (the game writes it in navy).
    band(ax(230), ax(590), art_z(164), 1.15, white, d=0.35, name='Sign panel')
    band(ax(865), ax(1135), art_z(164), 1.15, white, d=0.35, name='Sign panel')
    L.box('Star', (ax(728), -0.3, art_z(164)), (0.7, 0.05, 0.7), L.mat('Star gold', (0.95, 0.72, 0.2), rough=0.3, metal=1.0)).rotation_euler[1] = math.radians(45)
    # Streamline speed lines and a curved glass-block corner.
    for z in (art_z(225), art_z(240)):
        band(-12.5, 12.5, z, 0.08, navy, d=0.32, name='Speed line')
    L.cylinder('Glass block corner', (-11.6, 0.5, 4.2), 1.5, 8.4, L.mat('Glass block', V.hexc('#D7EEF2'), rough=0.35, transmission=0.4), verts=40)
    window_row(-9.5, 2.6, art_z(330), 1.6, 4, look, rng, glass='#3E6E8E')
    window_row(6.3, 12.0, art_z(330), 1.6, 2, look, rng, glass='#3E6E8E')
    band(-12.5, 12.5, 8.5, 0.35, white, d=0.6, name='Parapet')
    door(DOOR_X, (0.9, 0.95, 1.0), look, w=2.2, frame='#1E2C48')
    L.box('Door canopy', (DOOR_X, -0.9, 3.2), (3.6, 1.8, 0.18), white)
    L.box('Lamp blue', (DOOR_X - 2.0, -0.3, 2.8), (0.3, 0.2, 0.45), L.emission('Blue lamp', (0.2, 0.45, 1.0), 6))
    L.box('Lamp blue', (DOOR_X + 2.0, -0.3, 2.8), (0.3, 0.2, 0.45), L.emission('Blue lamp', (0.2, 0.45, 1.0), 6))
    # Clutter: barrier, cones, a vending machine, bikes.
    for k in range(3):
        L.lathe('Cone', [(0, 0), (0.18, 0), (0.18, 0.03), (0.05, 0.6), (0, 0.6)], (-2.0 + k * 0.6, -4.6, 0), L.mat('Cone', V.hexc('#F26B2A'), rough=0.5))
    L.box('Barrier', (-7.5, -4.2, 0.6), (2.4, 0.1, 0.25), L.mat('Barrier', V.PASTELS['white'], rough=0.5))
    for dx in (-1.1, 1.1):
        L.box('Barrier leg', (-7.5 + dx, -4.2, 0.3), (0.08, 0.5, 0.6), L.mat('Barrier leg', (0.1, 0.1, 0.1), rough=0.5))
    L.box('Vending', (-10.0, -0.7, 0.95), (1.0, 0.8, 1.9), L.mat('Vending', V.hexc('#E2574C'), rough=0.3, coat=1.0), bevel=0.04)
    street(look, rng, pave='#E3DDD6', palms=(), lamps=(-11.2,))
    return 'police'


def home(rng):
    """Biscayne Towers: your apartment block, sky-blue and white, a hot afternoon."""
    look = 'day'
    setup(look)
    sky = plain('Sky blue', V.hexc('#A7D8F0'))
    white = plain('White', V.PASTELS['white'], rough=0.6)
    facade(-12.5, 12.5, 9.0, V.hexc('#A7D8F0'), name='Block body')
    for z in (art_z(150), art_z(260)):
        band(-12.5, 12.5, z - 0.85, 0.16, white, d=0.9, name='Balcony slab')
        for x in [-11 + i * 0.32 for i in range(40)]:
            if x < 1.8:
                L.cylinder('Rail', (x, -0.82, z - 0.42), 0.012, 0.8, white, verts=6)
        window_row(-11.5, 1.6, z, 1.5, 5, look, rng, glass='#5B8DB0', name='Flat')
    # Glass lobby with the awning (the game writes the building's name on it).
    L.box('Lobby glass', (DOOR_X, -0.05, 2.2), (5.0, 0.1, 4.4), L.mat('Lobby glass', V.hexc('#6FA3BF'), rough=0.05, coat=1.0))
    L.box('Awning', (DOOR_X, -0.9, art_z(234)), (4.2, 1.8, 0.62), L.mat('Awning', V.hexc('#1E6F78'), rough=0.7))
    door(DOOR_X, (1.0, 0.9, 0.75), look, w=2.0)
    # Clutter: bikes, a mailbox, potted palms, a parked scooter.
    L.box('Mailbox', (ax(1080), -0.6, 0.6), (0.55, 0.5, 1.2), L.mat('Mailbox', V.hexc('#3A5BA0'), rough=0.4), bevel=0.06)
    scooter(-2.6, -3.0, V.hexc('#F4A6B8'))
    for x in (2.0, 6.8):
        L.cylinder('Pot', (x, -0.8, 0.35), 0.35, 0.7, L.mat('Pot', V.hexc('#E9A27C'), rough=0.7), verts=20)
        L.sphere('Shrub', (x, -0.8, 1.05), 0.55, L.mat('Shrub', (0.05, 0.16, 0.06), rough=0.8))
    street(look, rng, pave='#EBDFD3', palms=(-8.6, -4.6), lamps=(11.2,))
    return 'home'


def mansion(rng):
    """Star Island: a white modern villa at sunset, a gate and a long drive."""
    look = 'sunset'
    setup(look)
    white = plain('Villa white', V.hexc('#F4EEE6'), rough=0.6)
    stone = plain('Travertine', V.hexc('#E6D3BC'))
    L.box('Villa low', (0, 3, 2.1), (25, 6, 4.2), white)
    L.box('Villa upper', (-3, 4, 6.3), (15, 5, 4.2), white)
    L.box('Roof slab', (-3, 3.4, 8.55), (16.5, 6.2, 0.3), white)
    L.box('Low roof slab', (0, 1.6, 4.35), (25.5, 3.4, 0.3), white)
    glass = L.mat('Villa glass', V.hexc('#3A4C6A'), rough=0.03, coat=1.0)
    for x in (-10, -6.5, -3.0):
        L.box('Glass wall', (x, -0.02, 2.0), (3.2, 0.06, 3.6), glass)
    for x in (-8.5, -3.0, 2.5):
        L.box('Upper glass', (x, 1.45, 6.3), (4.8, 0.06, 3.4), L.emission('Interior', (1.0, 0.72, 0.45), 1.6))
    L.box('Wood screen', (8.5, -0.05, 2.1), (6.5, 0.1, 4.0), V.textured('Teak', (0.35, 0.18, 0.08), var=0.3, scale=3, stretch=(6, 1, 0.2)))
    # The name in brushed letters on the upper fascia (built into the art).
    V.neon('Villa name', 'STAR ISLAND', (ax(380), 1.3, art_z(208)), 0.42, (1.0, 0.82, 0.5), strength=6, tube=0.015)
    door(DOOR_X, (1.0, 0.75, 0.45), look, w=2.4, h=3.4, frame='#B08A3E')
    for x in (-12.2, 12.2):
        L.box('Gate pillar', (x, -0.8, 1.0), (0.7, 0.7, 2.0), stone)
    L.box('Drive', (DOOR_X, -2.9, 0.011), (3.4, 5.8, 0.02), L.mat('Drive', V.hexc('#D9C7B0'), rough=0.6))
    for x in (2.2, 6.6):
        L.lathe('Urn', [(0, 0), (0.3, 0), (0.42, 0.5), (0.3, 0.8), (0, 0.8)], (x, -0.9, 0), stone)
        L.sphere('Topiary', (x, -0.9, 1.25), 0.5, L.mat('Topiary', (0.05, 0.14, 0.05), rough=0.8))
    L.area('Uplights', (0, -3, 0.2), (0, 2, 6), (1.0, 0.7, 0.45), 500, size=(24, 0.5))
    street(look, rng, pave='#E9D7C2', palms=(-11.5, -8.6, 0.9), lamps=(11.4,))
    return 'mansion'


def island(rng):
    """The private island: a thatch-and-white villa on the sand, turquoise water in front, bright day."""
    look = 'day'
    setup(look)
    white = plain('Villa white', V.hexc('#F6F1E9'), rough=0.6)
    L.box('Villa', (0, 3, 2.2), (14, 6, 4.4), white)
    thatch = V.textured('Thatch', V.hexc('#B8875A'), var=0.35, scale=12, stretch=(1, 1, 4), rough=0.95, bump=0.5)
    V.mesh_from('Roof', [(-8, -0.4, 4.4), (8, -0.4, 4.4), (8, 6.4, 4.4), (-8, 6.4, 4.4), (-5, 3, 8.6), (5, 3, 8.6)],
                [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], thatch)
    for x in (-5.5, -2.2):
        L.box('Glass', (x, -0.02, 2.0), (2.6, 0.06, 3.4), L.mat('Glass', V.hexc('#4F86A8'), rough=0.03, coat=1.0))
    door(DOOR_X, (1.0, 0.9, 0.75), look, w=2.2, h=3.2, frame='#B8875A')
    # Sand instead of pavement, a boardwalk to the door, water where the road would be.
    sand = V.textured('Sand', V.hexc('#F3DDB8'), var=0.12, scale=18, rough=0.95, bump=0.1)
    L.plane('Sand', (0, (KERB_Y + 2) / 2 - 1, 0), (40, 4 - KERB_Y), sand)
    L.plane('Lagoon', (0, KERB_Y - 10, -0.15), (60, 20), V.water('Lagoon', color=V.TURQUOISE, rough=0.04, chop=0.15))
    L.box('Boardwalk', (DOOR_X, (KERB_Y - 6) / 2, 0.05), (2.6, -KERB_Y + 6, 0.1), V.textured('Boards', (0.45, 0.3, 0.18), var=0.3, scale=4, stretch=(3, 0.2, 1)))
    trunk = V.textured('Palm trunk', (0.32, 0.24, 0.16), var=0.4, scale=14, stretch=(1, 1, 6), rough=0.9, bump=0.4)
    frond = L.mat('Frond', (0.05, 0.16, 0.06), rough=0.6)
    for x in (-11.5, -9.0, 9.6, 11.8):
        V.palm('Palm', (x, -0.5, 0), rng.uniform(7, 9), rng, None, trunk, frond, lean=(rng.uniform(-0.12, 0.12), -0.05))
    for x in (-6.5, -4.0):
        L.box('Lounger', (x, -3.0, 0.3), (0.8, 1.9, 0.12), L.mat('Lounger', V.PASTELS['white'], rough=0.6), bevel=0.04)
    L.box('Umbrella', (-5.2, -3.0, 2.4), (2.2, 2.2, 0.06), L.mat('Umbrella', V.hexc('#2FB7B0'), rough=0.7))
    L.cylinder('Umbrella pole', (-5.2, -3.0, 1.2), 0.03, 2.4, L.mat('Pole', V.PASTELS['white'], rough=0.4))
    L.box('Cooler', (2.6, -2.4, 0.22), (0.7, 0.42, 0.44), L.mat('Cooler', V.hexc('#E2574C'), rough=0.4), bevel=0.05)
    return 'island'


def yacht(rng):
    """Your yacht at the marina off Star Island: a white superyacht alongside the dock, bright day."""
    look = 'day'
    setup(look)
    white = L.mat('Hull white', V.hexc('#F6F4EF'), rough=0.2, coat=1.0)
    navy = L.mat('Hull navy', V.hexc('#1E2C48'), rough=0.25, coat=1.0)
    glass = L.mat('Yacht glass', V.hexc('#1C2A3A'), rough=0.03, coat=1.0)
    # Water behind the dock line, the hull rising out of it.
    L.plane('Harbour', (0, 40, -1.2), (200, 80), V.water('Harbour', color=tuple(c * 0.5 for c in V.TURQUOISE), rough=0.04, chop=0.15))
    L.box('Hull', (-1, 4.0, 1.4), (30, 6, 5.2), white, bevel=0.6)
    L.box('Boot stripe', (-1, 0.95, -0.6), (30, 0.1, 0.5), navy)
    V.mesh_from('Bow', [(14, 1, -1.2), (19, 4, 3.9), (14, 7, -1.2), (14, 1, 4.0), (14, 7, 4.0)], [(0, 1, 3), (2, 4, 1), (0, 3, 4, 2)], white)
    L.box('Deck 2', (-2, 4.5, 5.0), (22, 5, 2.0), white, bevel=0.3)
    L.box('Deck 3', (-4, 5.0, 7.0), (14, 4, 2.0), white, bevel=0.3)
    L.box('Deck 2 glass', (-2, 1.95, 5.0), (20, 0.06, 1.1), glass)
    L.box('Deck 3 glass', (-4, 2.95, 7.0), (12, 0.06, 1.0), glass)
    L.box('Radar arch', (-6, 5.5, 8.6), (3, 1.2, 1.4), white, bevel=0.3)
    for k in range(12):
        L.cylinder('Porthole', (-13 + k * 2.2, 0.95, 1.9), 0.22, 0.06, glass, rot=(math.radians(90), 0, 0), verts=20)
    # Its name in brushed letters on the hull, the gangway opening at the door.
    V.neon('Yacht name', 'LA VIDA', (ax(325), 0.85, art_z(287)), 0.95, V.hexc('#B08A3E'), strength=2.0, tube=0.03)
    L.box('Gangway door', (DOOR_X, 0.9, 1.35), (2.0, 0.1, 2.7), L.mat('Door dark', (0.05, 0.06, 0.08), rough=0.3))
    L.box('Gangway', (DOOR_X, -0.2, 0.12), (1.6, 2.2, 0.08), L.mat('Gangway', (0.75, 0.75, 0.78), rough=0.3, metal=1.0))
    # The dock as the pavement: teak planks, cleats, a dock box, fenders.
    wood = V.textured('Dock', (0.42, 0.3, 0.2), var=0.3, scale=4, stretch=(0.2, 3, 1), rough=0.8)
    L.plane('Dock', (0, (KERB_Y + 0.5) / 2, 0), (40, 0.5 - KERB_Y), wood)
    for y in [KERB_Y + i * 0.25 for i in range(int(-KERB_Y / 0.25) + 2)]:
        L.box('Plank gap', (0, y, 0.001), (40, 0.012, 0.002), L.mat('Gap', (0.1, 0.07, 0.05)))
    for x in (-9, -1, 7, 11):
        L.box('Cleat', (x, -0.3, 0.06), (0.4, 0.1, 0.1), L.mat('Steel', (0.7, 0.7, 0.72), rough=0.2, metal=1.0))
    for x in (-7, 0, 9.5):
        L.cylinder('Fender', (x, 0.75, 0.3), 0.22, 0.9, L.mat('Fender', V.PASTELS['white'], rough=0.4), verts=16)
    L.box('Dock box', (-4.5, -1.0, 0.45), (1.4, 0.7, 0.9), L.mat('Dock box', V.PASTELS['white'], rough=0.5), bevel=0.05)
    L.box('Cooler', (-2.5, -1.4, 0.22), (0.7, 0.42, 0.44), L.mat('Cooler', V.hexc('#2FB7B0'), rough=0.4), bevel=0.05)
    street(look, rng, palms=(-11.2,), lamps=(11.4,), pavement=False)
    return 'yacht'


FRONTS = dict(club=club, events=events, court=court, police=police, home=home, mansion=mansion, island=island, yacht=yacht)

if __name__ == '__main__':
    name = sys.argv[1]
    rng = random.Random(hash(name) % 1000)
    FRONTS[name](rng)
    s = bpy.context.scene
    s.cycles.samples = int(os.environ.get('SAMPLES', '96'))
    png = os.path.join(WORK, f'{name}.png')
    img = L.render(png)
    img = L.bloom(img, threshold=0.8, radius=14, strength=0.5)
    from PIL import Image
    import numpy as np
    out = Image.fromarray((np.clip(img[..., :3], 0, 1) * 255 + .5).astype(np.uint8))
    if '--preview' in sys.argv:
        out.save(os.path.join(WORK, f'{name}-preview.jpg'), quality=88)
    else:
        out.save(os.path.join(OUT, f'{name}.jpg'), quality=88, optimize=True)
        out.save(os.path.join(WORK, f'{name}-preview.jpg'), quality=88)
