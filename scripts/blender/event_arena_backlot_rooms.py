"""More rooms for the events, arena and backlot place tiles, built and rendered in Blender (bpy 4.2+/5.x, Cycles).

  python scripts/blender/event_arena_backlot_rooms.py <room> [--preview]
  python scripts/blender/event_arena_backlot_rooms.py all

Same camera, scale and output as place_rooms.py (read its notes): eye level 1.35 m, 32 mm, horizon 500 px; you
stand 4.5 m from the camera by default, furniture sits 4.5-6 m back and back walls 7-9 m. Rooms are named
<venue>-<spot>. These are rendered small (PCT=60, then palette-quantised by scripts/blender/shrink_rooms.py)
because they are only ever seen as tiles. Register them with add_place_rooms.py.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import velour_lib as L  # noqa: E402
import velour_rooms as V  # noqa: E402
import place_rooms as P  # noqa: E402

WARM = P.WARM
GOLD = (1.0, 0.7, 0.3)
COOL = (0.6, 0.75, 1.0)
DAY = (1.0, 0.95, 0.88)
_CARDS = None


def cards():
    global _CARDS
    if _CARDS is None:
        _CARDS = V.silhouettes()
    return _CARDS


def scatter(name, coll, n, xr, yr, poses=('stand',), seed=1, rim=0.0, height=(1.6, 1.82), tint=(0.008, 0.006, 0.01), z=0.0):
    rng = random.Random(seed)
    c = cards()
    for k in range(n):
        pose = rng.choice(poses)
        V.person(f'{name} {k}', rng.choice(c[pose]), rng.uniform(*xr), rng.uniform(*yr), height=rng.uniform(*height),
                 flip=rng.random() < .5, coll=coll, tint=tint, rim=rim, z=z)


def sky(im, d, top, bottom, sun=None):
    w, h = im.size
    for y in range(h):
        t = y / h
        d.line([(0, y), (w, y)], fill=tuple(int(a + (b - a) * t) for a, b in zip(top, bottom)) + (255,))
    if sun:
        x, y, r = sun
        for k in range(12, 0, -1):
            a = int(18 * (13 - k) / 12)
            d.ellipse([x - r * k / 3, y - r * k / 3, x + r * k / 3, y + r * k / 3], fill=(255, 230, 170, a))


def text_sign(name, body, size, w, h, fg, bg, path_w=1024):
    """A flat printed sign as a texture path."""
    ph = int(path_w * h / w)

    def draw(im, d):
        d.rectangle([0, 0, path_w, ph], fill=bg)
        f = P.font(size)
        bb = d.textbbox((0, 0), body, font=f)
        d.text(((path_w - (bb[2] - bb[0])) / 2 - bb[0], (ph - (bb[3] - bb[1])) / 2 - bb[1]), body, font=f, fill=fg)
    return P.texture(name, path_w, ph, draw)


def road_case(name, x, y, w, d, h, M, coll, label=None, seed=0):
    case = L.mat(f'{name} skin', (0.025, 0.025, 0.028), rough=0.55)
    L.box(name, (x, y, h / 2 + 0.06), (w, d, h), case, bevel=0.01, coll=coll)
    for zz in (0.08, h + 0.04):
        L.box(f'{name} edge {zz}', (x, y, zz), (w + 0.01, d + 0.01, 0.03), M['chrome'], coll=coll)
    for sx in (-1, 1):
        L.box(f'{name} corner {sx}', (x + sx * (w / 2 - 0.03), y - d / 2, h / 2 + 0.06), (0.05, 0.02, h + 0.02), M['chrome'], coll=coll)
    if label:
        path = text_sign(f'case-{name}', label, 120, 1, 0.3, (240, 240, 240, 255), (0, 0, 0, 0), 512)
        L.wall(f'{name} stencil', (x, y - d / 2 - 0.006, h * 0.62 + 0.06), (w * 0.7, w * 0.21), L.image_mat(f'{name} stencil', path, rough=0.7), coll=coll)
    for k in range(2):
        L.cylinder(f'{name} wheel {k}', (x + (k - .5) * (w - 0.15), y - d / 2 + 0.08, 0.04), 0.04, 0.04, M['black'], rot=(0, math.radians(90), 0), coll=coll)


def bulb_frame(name, x, y, z, w, h, M, coll, power=6):
    """A dressing-room mirror ringed with bulbs."""
    L.box(f'{name} frame', (x, y - 0.02, z), (w + 0.2, 0.04, h + 0.2), L.mat(f'{name} frame', (0.85, 0.82, 0.78), rough=0.4), coll=coll)
    L.wall(f'{name} glass', (x, y - 0.045, z), (w, h), L.mat(f'{name} glass', (0.62, 0.6, 0.62), rough=0.18, metal=1.0, emit=(0.45, 0.4, 0.42), strength=0.6), coll=coll)
    n_w, n_h = max(3, int(w / 0.22)), max(3, int(h / 0.22))
    pts = [(x - w / 2 + w * i / (n_w - 1), z + h / 2 + 0.07) for i in range(n_w)] + [(x - w / 2 - 0.07, z - h / 2 + h * i / (n_h - 1)) for i in range(n_h)] + [(x + w / 2 + 0.07, z - h / 2 + h * i / (n_h - 1)) for i in range(n_h)]
    glow = L.emission(f'{name} bulb', (1.0, 0.85, 0.65), 9)
    for k, (bx, bz) in enumerate(pts):
        L.sphere(f'{name} bulb {k}', (bx, y - 0.07, bz), 0.035, glow, coll=coll, ico=True, subdiv=2)
    L.area(f'{name} light', (x, y - 0.4, z), (x, y - 3, z - 0.3), (1.0, 0.85, 0.65), 25 * power, size=(w, h), coll=coll)


def balloons(name, x, y, z, M, coll, n=9, seed=1, colors=((1.0, 0.72, 0.3), (0.95, 0.9, 0.85), (0.1, 0.08, 0.1))):
    rng = random.Random(seed)
    mats = [L.mat(f'{name} {i}', c, rough=0.18, metal=0.8 if i == 0 else 0.0, coat=1.0) for i, c in enumerate(colors)]
    for k in range(n):
        b = L.sphere(f'{name} {k}', (x + rng.uniform(-.45, .45), y + rng.uniform(-.25, .25), z + rng.uniform(-.4, .5)), 0.2, rng.choice(mats), coll=coll)
        b.scale = (1, 1, 1.15)


def umbrella_strobe(name, x, y, M, coll, turn=0.0, height=2.1, beauty=False):
    L.cylinder(f'{name} stand', (x, y, height / 2), 0.018, height, M['black'], coll=coll)
    for j in range(3):
        a = 2 * math.pi * j / 3
        leg = L.box(f'{name} leg {j}', (x + 0.22 * math.cos(a), y + 0.22 * math.sin(a), 0.12), (0.44, 0.025, 0.025), M['black'], coll=coll)
        leg.rotation_euler = (0, math.radians(28), a)
    L.box(f'{name} head', (x, y, height + 0.05), (0.16, 0.24, 0.16), M['black'], coll=coll)
    if beauty:
        dish = L.lathe(f'{name} dish', [(0.0, 0.0), (0.06, 0.0), (0.3, 0.12), (0.31, 0.14), (0.0, 0.14)], (x, y - 0.2, height + 0.05), M['white'], coll=coll)
        dish.rotation_euler = (math.radians(90), 0, turn)
        L.point(f'{name} glow', (x, y - 0.35, height + 0.05), (1, 0.97, 0.94), 60, radius=0.2, coll=coll)
    else:
        um = L.lathe(f'{name} umbrella', [(0.0, 0.42), (0.35, 0.3), (0.6, 0.0), (0.0, 0.0)], (x, y + 0.15, height + 0.1), L.mat(f'{name} silk', (0.95, 0.95, 0.95), rough=0.6, emit=(1, 0.98, 0.95), strength=1.5), coll=coll)
        um.rotation_euler = (math.radians(-80), 0, turn)
        L.cylinder(f'{name} shaft', (x, y + 0.15, height + 0.1), 0.008, 0.9, M['chrome'], rot=(math.radians(-80), 0, turn), coll=coll)


def director_chair(name, x, y, M, coll, label='DIRECTOR', turn=0.0):
    wood = L.mat(f'{name} wood', (0.28, 0.16, 0.08), rough=0.5)
    canvas = L.mat(f'{name} canvas', (0.04, 0.04, 0.05), rough=0.9)
    parts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            leg = L.box(f'{name} leg {sx}{sy}', (x + sx * 0.26, y + sy * 0.2, 0.42), (0.035, 0.035, 0.9), wood, coll=coll)
            leg.rotation_euler.y = sx * sy * 0.35
            parts.append(leg)
        parts.append(L.box(f'{name} post {sx}', (x + sx * 0.27, y + 0.24, 1.05), (0.035, 0.035, 0.6), wood, coll=coll))
        parts.append(L.box(f'{name} arm {sx}', (x + sx * 0.28, y, 0.84), (0.05, 0.5, 0.03), wood, coll=coll))
    parts.append(L.box(f'{name} seat', (x, y, 0.8), (0.52, 0.42, 0.02), canvas, coll=coll))
    path = text_sign(f'chair-{name}', label, 120, 1, 0.3, (240, 236, 220, 255), (14, 14, 18, 255), 600)
    parts.append(L.box(f'{name} back', (x, y + 0.25, 1.18), (0.54, 0.02, 0.2), L.image_mat(f'{name} back', path, rough=0.8), coll=coll))
    return parts


def chandelier(name, x, y, z, M, coll, power=120):
    L.cylinder(f'{name} chain', (x, y, z + 0.6), 0.01, 1.2, M['brass'], coll=coll)
    crystal = L.mat(f'{name} crystal', (1, 0.95, 0.85), rough=0.05, emit=(1, 0.85, 0.6), strength=3)
    for r, zz, n in ((0.55, 0.0, 14), (0.38, -0.25, 10), (0.2, -0.45, 6)):
        for k in range(n):
            a = 2 * math.pi * k / n
            L.sphere(f'{name} drop {r} {k}', (x + r * math.cos(a), y + r * math.sin(a) * .6, z + zz), 0.045, crystal, coll=coll, ico=True, subdiv=1)
    L.point(f'{name} light', (x, y, z - 0.2), WARM, power, radius=0.4, coll=coll)


def seats_bowl(name, coll, y0, rows, z0, rise, width, color=(0.12, 0.04, 0.05), empty=True):
    """Tiered arena seating facing the camera: steps with seat backs."""
    seat = L.mat(f'{name} seat', color, rough=0.6)
    step = L.mat(f'{name} step', (0.08, 0.08, 0.09), rough=0.8)
    for r in range(rows):
        y = y0 + r * 0.9
        z = z0 + r * rise
        L.box(f'{name} step {r}', (0, y + 0.45, z / 2), (width, 0.9, max(z, 0.05)), step, coll=coll)
        L.box(f'{name} seats {r}', (0, y + 0.55, z + 0.25), (width, 0.08, 0.5), seat, coll=coll)
        for k in range(int(width / 0.55)):
            L.box(f'{name} gap {r} {k}', (-width / 2 + k * 0.55, y + 0.5, z + 0.3), (0.04, 0.1, 0.52), step, coll=coll)


def setup(world=0.3, color=(0.02, 0.02, 0.025)):
    s, room, fx = P.setup()
    s.world.node_tree.nodes['Background'].inputs[0].default_value = (*color, 1)
    s.world.node_tree.nodes['Background'].inputs[1].default_value = world
    return s, room, fx


# ================================================================ The Grand Hall (events)

def events_arrival():
    """The drop-off: a black limo at the kerb, a velvet-roped carpet start, photographers behind a barricade, a marquee."""
    s, room, fx = setup()
    M = P.materials()
    car, barricade = L.collection('Limousine'), L.collection('Press barricade')
    L.plane('Street', (0, 8, 0), (40, 20), L.mat('Wet asphalt', (0.03, 0.03, 0.035), rough=0.25, coat=0.5), coll=room)
    L.plane('Kerb carpet', (0.6, 6.5, 0.006), (2.0, 8), L.mat('Carpet red', (0.42, 0.02, 0.03), rough=0.85, sheen=0.4), coll=room)
    L.box('Kerb', (0, 7.4, 0.07), (40, 0.3, 0.14), L.mat('Kerb stone', (0.4, 0.38, 0.36), rough=0.8), coll=room)
    L.plane('Pavement', (0, 10.5, 0.14), (40, 6), L.mat('Pavement', (0.2, 0.19, 0.19), rough=0.7), coll=room)
    BW = 10.2
    facade = L.mat('Facade stone', (0.14, 0.11, 0.1), rough=0.8)
    L.wall('Facade', (0, BW, 3.5), (30, 7), facade, coll=room)
    for k, x in enumerate((-4.5, -1.5, 1.5, 4.5)):
        L.box(f'Column {k}', (x, BW - 0.25, 2.6), (0.5, 0.5, 5.2), L.mat('Column', (0.2, 0.17, 0.15), rough=0.6), coll=room)
    for k, x in enumerate((-3.0, 0.0, 3.0)):
        L.wall(f'Doors {k}', (x, BW - 0.02, 1.4), (1.8, 2.6), L.emission(f'Door glow {k}', (1.0, 0.62, 0.35), 0.9), coll=room)
        for j in (-0.45, 0.45):
            L.box(f'Door bar {k}{j}', (x + j, BW - 0.05, 1.4), (0.04, 0.03, 2.6), M['brass'], coll=room)
    # The marquee canopy with chaser bulbs.
    L.box('Marquee', (0, BW - 1.2, 3.5), (9.5, 2.4, 0.5), L.mat('Marquee face', (0.06, 0.04, 0.05), rough=0.4), coll=room)
    bulb = L.emission('Marquee bulb', (1.0, 0.82, 0.55), 14)
    for k in range(48):
        L.sphere(f'Marquee bulb {k}', (-4.7 + k * 0.2, BW - 2.42, 3.35), 0.04, bulb, coll=room, ico=True, subdiv=1)
        L.sphere(f'Marquee bulb top {k}', (-4.7 + k * 0.2, BW - 2.42, 3.66), 0.04, bulb, coll=room, ico=True, subdiv=1)
    sign = text_sign('premiere', 'PREMIERE TONIGHT', 150, 6, 0.6, (255, 230, 190, 255), (20, 10, 14, 255), 1400)
    L.wall('Marquee sign', (0, BW - 2.43, 3.5), (6.0, 0.22), L.image_mat('Marquee sign', sign, emit_strength=1.5, rough=0.6), coll=room)
    # Fans and photographers on the pavement, behind the barricade.
    scatter('Photographers', room, 6, (2.6, 5.6), (8.2, 8.9), poses=('film',), seed=3, rim=0.3)
    scatter('Fans', room, 7, (-6.0, -2.4), (8.4, 9.4), poses=('cheer', 'film', 'stand'), seed=4, rim=0.2)
    flash = L.emission('Flash', (1, 1, 1), 80)
    for k, (x, y, z) in enumerate(((3.1, 8.3, 1.85), (4.4, 8.5, 1.95), (5.2, 8.4, 1.7), (-3.4, 8.8, 1.9))):
        L.sphere(f'Flash {k}', (x, y, z), 0.05, flash, coll=room, ico=True, subdiv=1)
    # The limo, side-on, parked at the kerb on the left.
    paint = L.mat('Limo paint', (0.01, 0.01, 0.012), rough=0.12, coat=1.0, metal=0.4)
    L.box('Limo body', (-3.6, 6.8, 0.62), (5.8, 1.9, 0.72), paint, bevel=0.15, coll=car)
    L.box('Limo cabin', (-3.5, 6.8, 1.2), (4.6, 1.7, 0.5), paint, bevel=0.12, coll=car)
    L.box('Limo glass', (-3.5, 5.94, 1.22), (4.4, 0.02, 0.36), L.mat('Tint', (0.02, 0.02, 0.03), rough=0.05, coat=1.0), coll=car)
    for x in (-5.4, -1.3):
        L.cylinder(f'Wheel {x}', (x, 5.84, 0.34), 0.34, 0.25, M['black'], rot=(math.radians(90), 0, 0), coll=car)
        L.cylinder(f'Rim {x}', (x, 5.71, 0.34), 0.2, 0.02, M['chrome'], rot=(math.radians(90), 0, 0), coll=car)
    L.box('Limo trim', (-3.3, 5.84, 0.62), (5.6, 0.02, 0.04), M['chrome'], coll=car)
    L.box('Tail light', (-0.42, 6.0, 0.8), (0.04, 0.3, 0.12), L.emission('Tail', (1, 0.05, 0.03), 8), coll=car)
    # The barricade: steel crowd-control fence on the right.
    for k in range(3):
        x0 = 1.9 + k * 2.1
        for zz in (0.25, 1.05):
            L.cylinder(f'Rail {k} {zz}', (x0 + 1.0, 7.7, zz), 0.022, 2.0, M['chrome'], rot=(0, math.radians(90), 0), coll=barricade)
        for j in range(9):
            L.cylinder(f'Bar {k} {j}', (x0 + 0.1 + j * 0.225, 7.7, 0.65), 0.01, 0.8, M['chrome'], coll=barricade)
        for sx in (0.02, 1.98):
            L.cylinder(f'Foot {k} {sx}', (x0 + sx, 7.7, 0.08), 0.02, 0.4, M['chrome'], rot=(math.radians(90), 0, 0), coll=barricade)
    L.area('Key', (1.0, 1.5, 3.2), (0, 6, 1.0), WARM, 350, size=(3, 2), coll=room)
    L.area('Door spill', (0, BW - 3, 2.5), (0, 6, 0), (1.0, 0.65, 0.4), 220, size=(8, 1), coll=room)
    L.area('Flash fill', (4.5, 7.6, 1.9), (0, 4, 1.2), (0.9, 0.95, 1.0), 260, size=(2, 1), coll=room)
    return s, room, fx, [('Limousine', car), ('Press barricade', barricade)]


def events_press():
    """The winners' press room: a navy-and-gold step-and-repeat, a trophy on a plinth, a riser of photographers."""
    s, room, fx = setup()
    M = P.materials()
    plinth, riser = L.collection('Trophy plinth'), L.collection('Photo riser')

    def backdrop(im, d):
        w, h = im.size
        d.rectangle([0, 0, w, h], fill=(14, 20, 48, 255))
        f = P.font(44)
        for row, y in enumerate(range(60, h, 130)):
            for x in range(-100 if row % 2 else 40, w + 200, 280):
                # a little statuette: head, body, base
                d.ellipse([x - 10, y - 46, x + 10, y - 26], fill=(220, 170, 70, 255))
                d.polygon([(x - 14, y - 24), (x + 14, y - 24), (x + 8, y + 18), (x - 8, y + 18)], fill=(220, 170, 70, 255))
                d.rectangle([x - 20, y + 18, x + 20, y + 30], fill=(220, 170, 70, 255))
                d.text((x + 50, y - 26), 'GALA', font=f, fill=(235, 228, 210, 255))
    wall = P.texture('gala-wall', 1600, 760, backdrop)
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Press carpet', (0.05, 0.05, 0.08), rough=0.9), coll=room)
    L.wall('Room wall', (0, 8.4, 2.0), (16, 4.4), L.mat('Black drape', (0.015, 0.015, 0.02), rough=0.95, sheen=0.4), coll=room)
    for k in range(40):
        L.box(f'Drape fold {k}', (-8 + k * 0.4, 8.35, 2.0), (0.12, 0.08, 4.4), L.mat('Drape fold', (0.02, 0.02, 0.028), rough=0.9, sheen=0.5), coll=room)
    L.wall('Gala backdrop', (0, 6.9, 1.45), (5.6, 2.65), L.image_mat('Gala backdrop', wall, rough=0.5), coll=room)
    L.box('Backdrop truss', (0, 6.92, 2.82), (5.8, 0.08, 0.08), M['chrome'], coll=room)
    for x in (-2.85, 2.85):
        L.box(f'Backdrop upright {x}', (x, 6.92, 1.41), (0.08, 0.08, 2.82), M['chrome'], coll=room)
    # A gold statuette on a white plinth (left).
    L.box('Plinth', (-1.7, 5.3, 0.55), (0.5, 0.5, 1.1), L.mat('Plinth', (0.9, 0.88, 0.85), rough=0.3, coat=0.3), bevel=0.01, coll=plinth)
    L.cylinder('Trophy base', (-1.7, 5.3, 1.17), 0.1, 0.12, M['black'], coll=plinth)
    gold = L.mat('Trophy gold', (1.0, 0.72, 0.28), rough=0.15, metal=1.0)
    L.lathe('Trophy body', [(0.0, 0.0), (0.05, 0.0), (0.045, 0.2), (0.07, 0.3), (0.05, 0.42), (0.0, 0.44)], (-1.7, 5.3, 1.23), gold, coll=plinth)
    L.sphere('Trophy head', (-1.7, 5.3, 1.72), 0.05, gold, coll=plinth)
    L.spot('Plinth spot', (-1.7, 4.4, 3.2), (-1.7, 5.3, 1.3), WARM, 200, size_deg=18, blend=0.6, coll=plinth, volume=False)
    # The photographers' riser (right foreground) with a few photographers on it.
    L.box('Riser', (2.9, 5.5, 0.2), (2.2, 1.2, 0.4), L.mat('Riser', (0.03, 0.03, 0.035), rough=0.6), bevel=0.01, coll=riser)
    rng = random.Random(5)
    c = cards()
    for k, (x, y) in enumerate(((2.3, 5.8), (2.95, 5.6), (3.6, 5.85))):
        V.person(f'Snapper {k}', rng.choice(c['film']), x, y, height=1.72, flip=True, coll=riser, rim=0.4, z=0.4)
    flash = L.emission('Flash', (1, 1, 1), 90)
    L.sphere('Flash A', (2.5, 5.7, 2.05), 0.05, flash, coll=riser, ico=True, subdiv=1)
    L.sphere('Flash B', (3.4, 5.75, 2.0), 0.05, flash, coll=riser, ico=True, subdiv=1)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1, 0.96, 0.92), 700, size=(3, 2), coll=room)
    L.area('Backdrop wash', (0, 5.0, 3.2), (0, 6.9, 1.4), (1, 0.95, 0.9), 300, size=(5, 0.4), coll=room)
    return s, room, fx, [('Trophy plinth', plinth), ('Photo riser', riser)]


def events_table():
    """The gala dinner: round tables, candles and roses, chandeliers, the ceremony stage glowing violet at the back."""
    s, room, fx = setup()
    M = P.materials()
    table, bucket = L.collection('Gala table'), L.collection('Champagne bucket')
    L.plane('Floor', (0, 8, 0), (40, 20), L.mat('Ballroom carpet', (0.12, 0.03, 0.05), rough=0.95), coll=room)
    BW = 13.0
    L.wall('Back wall', (0, BW, 3.5), (30, 7), L.mat('Ballroom wall', (0.05, 0.03, 0.06), rough=0.9), coll=room)
    # Stage at the back: violet drape, a gold frame, a big screen.
    L.box('Stage', (0, BW - 1.2, 0.5), (10, 2.4, 1.0), L.mat('Stage front', (0.02, 0.02, 0.025), rough=0.5), coll=room)
    L.wall('Stage drape', (0, BW - 0.1, 3.2), (12, 5.0), L.channel_velvet('Stage drape', (0.18, 0.03, 0.35), width=0.3), coll=room)
    L.box('Proscenium', (0, BW - 0.3, 5.3), (11, 0.3, 0.4), M['gold'], coll=room)
    for x in (-5.4, 5.4):
        L.box(f'Proscenium side {x}', (x, BW - 0.3, 2.9), (0.4, 0.3, 4.8), M['gold'], coll=room)
    L.spot('Stage wash', (0, BW - 4, 6), (0, BW - 0.5, 1.5), (0.6, 0.3, 1.0), 2500, size_deg=60, blend=0.8, coll=room, volume=False)
    L.spot('Stage pin', (0, BW - 5, 6), (0, BW - 1.2, 1.0), (1, 0.85, 0.6), 1500, size_deg=10, blend=0.5, coll=room, volume=False)
    for k, x in enumerate((-3.0, 3.0)):
        chandelier(f'Chandelier {k}', x, 8.0, 3.4, M, room, power=150)
    # Far tables with guests (silhouettes).
    cloth = L.mat('Table linen', (0.86, 0.83, 0.8), rough=0.7)
    for k, (x, y) in enumerate(((-4.2, 8.6), (0.2, 9.3), (4.4, 8.4), (-2.0, 10.6), (2.6, 10.8))):
        L.cylinder(f'Far table {k}', (x, y, 0.38), 0.85, 0.76, cloth, coll=room)
        L.cylinder(f'Far candle {k}', (x, y, 0.85), 0.03, 0.14, L.emission(f'Far candle {k}', (1, 0.7, 0.35), 12), coll=room)
    scatter('Guests', room, 14, (-5.5, 5.5), (8.0, 11.5), poses=('stand', 'clap'), seed=9, rim=0.15, height=(1.25, 1.75))
    # The near table, left of the spot: white cloth, roses, candles, glasses, a bid paddle.
    L.cylinder('Table cloth', (-1.9, 5.6, 0.38), 0.9, 0.76, cloth, coll=table)
    L.cylinder('Table top', (-1.9, 5.6, 0.77), 0.92, 0.02, cloth, coll=table)
    L.cylinder('Vase', (-1.9, 5.6, 0.92), 0.08, 0.28, M['glass'], coll=table)
    rose = L.mat('Rose', (0.6, 0.02, 0.06), rough=0.6, sheen=0.4)
    rng = random.Random(2)
    for k in range(12):
        L.sphere(f'Rose {k}', (-1.9 + rng.uniform(-.16, .16), 5.6 + rng.uniform(-.1, .1), 1.12 + rng.uniform(0, .14)), 0.055, rose, coll=table, ico=True, subdiv=2)
    for k, (x, y) in enumerate(((-2.5, 5.3), (-1.3, 5.3), (-2.3, 5.95))):
        L.cylinder(f'Candle {k}', (x, y, 0.86), 0.025, 0.16, M['white'], coll=table)
        L.sphere(f'Flame {k}', (x, y, 0.96), 0.015, L.emission(f'Flame {k}', (1, 0.7, 0.3), 40), coll=table)
        L.point(f'Candle light {k}', (x, y, 1.0), (1, 0.7, 0.35), 6, radius=0.05, coll=table)
    for k in range(5):
        a = math.pi * (0.15 + k * 0.17)
        L.cylinder(f'Flute {k}', (-1.9 + 0.7 * math.cos(a), 5.6 - 0.45 * math.sin(a), 0.88), 0.025, 0.2, M['glass'], coll=table)
    paddle = L.mat('Paddle', (0.95, 0.92, 0.85), rough=0.5)
    L.cylinder('Bid paddle', (-1.35, 5.2, 0.79), 0.12, 0.01, paddle, coll=table)
    # Champagne bucket on a stand (right).
    L.cylinder('Bucket stand', (1.7, 5.7, 0.4), 0.02, 0.8, M['chrome'], coll=bucket)
    L.lathe('Bucket', [(0.0, 0.0), (0.14, 0.0), (0.17, 0.26), (0.0, 0.26)], (1.7, 5.7, 0.8), M['chrome'], coll=bucket)
    bottle = L.mat('Bottle', (0.02, 0.06, 0.03), rough=0.1, coat=1.0)
    b = L.cylinder('Bottle', (1.72, 5.7, 1.12), 0.045, 0.32, bottle, coll=bucket)
    b.rotation_euler.y = 0.3
    L.cylinder('Foil', (1.78, 5.7, 1.3), 0.02, 0.08, M['gold'], rot=(0, 0.3, 0), coll=bucket)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 450, size=(3, 2), coll=room)
    L.area('Room fill', (0, 4, 4), (0, 10, 0), (0.7, 0.55, 0.9), 400, size=(8, 4), coll=room)
    return s, room, fx, [('Gala table', table), ('Champagne bucket', bucket)]


def events_afterparty():
    """The after-party: gold balloons, a champagne tower, a velvet sofa, the video playing on a big screen."""
    s, room, fx = setup()
    M = P.materials()
    tower, sofa = L.collection('Champagne tower'), L.collection('Party sofa')
    L.plane('Floor', (0, 6, 0), (30, 14), L.marble('Party marble', base=(0.04, 0.035, 0.04), vein=(0.18, 0.14, 0.1), rough=0.12), coll=room)
    BW = 8.0
    L.wall('Back wall', (0, BW, 2.2), (18, 4.8), L.tufted_velvet('Party velvet', (0.08, 0.02, 0.06), scale=0.45), coll=room)

    def screen(im, d):
        w, h = im.size
        sky(im, d, (255, 110, 150), (60, 30, 110))
        for k in range(9):
            x = 80 + k * 150
            d.rectangle([x, h - 120 - (k * 37 % 160), x + 90, h], fill=(20, 10, 40, 255))
        d.ellipse([w / 2 - 70, h / 2 - 70, w / 2 + 70, h / 2 + 70], fill=(255, 255, 255, 200))
        d.polygon([(w / 2 - 22, h / 2 - 38), (w / 2 - 22, h / 2 + 38), (w / 2 + 38, h / 2)], fill=(40, 20, 60, 255))
        d.rectangle([40, h - 40, w - 40, h - 30], fill=(255, 255, 255, 120))
        d.rectangle([40, h - 40, w * .38, h - 30], fill=(255, 90, 140, 255))
    tex = P.texture('party-screen', 1280, 720, screen)
    L.box('Screen bezel', (0.3, BW - 0.1, 2.25), (3.9, 0.1, 2.25), M['gloss'], coll=room)
    L.wall('Screen', (0.3, BW - 0.16, 2.25), (3.75, 2.1), L.image_mat('Party screen', tex, emit_strength=1.8, rough=0.2), coll=room)
    # Balloon clusters in the corners and over the screen.
    balloons('Balloons L', -4.0, BW - 0.6, 2.6, M, room, n=14, seed=1)
    balloons('Balloons R', 4.4, BW - 0.6, 2.4, M, room, n=12, seed=2)
    balloons('Balloons top', 0.3, BW - 0.5, 3.75, M, room, n=10, seed=3)
    # Disco ball and its sparkles.
    L.sphere('Disco ball', (-2.2, 6.6, 3.0), 0.25, L.mat('Mirror', (0.9, 0.9, 0.9), rough=0.05, metal=1.0), coll=room, ico=True, subdiv=2)
    L.cylinder('Disco cord', (-2.2, 6.6, 3.5), 0.004, 0.8, M['black'], coll=room)
    L.spot('Disco hit', (-2.2, 4.0, 4.0), (-2.2, 6.6, 3.0), (1, 0.9, 1.0), 400, size_deg=6, coll=room, volume=False)
    scatter('Party', room, 8, (-5.5, 5.5), (6.8, 7.6), poses=('dance', 'cheer'), seed=12, rim=0.25)
    # Champagne tower on a gold table (left).
    L.cylinder('Tower table', (-2.4, 5.2, 0.45), 0.5, 0.9, M['gold'], coll=tower)
    for lvl, n in enumerate((4, 3, 2, 1)):
        r = 0.05 * n
        for k in range(n * n):
            gx, gy = k % n, k // n
            x = -2.4 + (gx - (n - 1) / 2) * 0.11
            y = 5.2 + (gy - (n - 1) / 2) * 0.11
            L.lathe(f'Coupe {lvl} {k}', [(0.0, 0.0), (0.03, 0.0), (0.008, 0.01), (0.008, 0.08), (0.06, 0.1), (0.06, 0.13), (0.0, 0.11)], (x, y, 0.9 + lvl * 0.13), M['glass'], coll=tower)
    L.point('Tower glow', (-2.4, 4.9, 1.3), GOLD, 25, radius=0.1, coll=tower)
    # Low velvet sofa (right).
    velvet = L.mat('Sofa velvet', (0.5, 0.33, 0.12), rough=0.6, sheen=0.8)
    L.box('Sofa base', (2.4, 5.9, 0.25), (2.2, 0.85, 0.4), velvet, bevel=0.08, coll=sofa)
    L.box('Sofa back', (2.4, 6.3, 0.65), (2.2, 0.22, 0.6), velvet, bevel=0.1, coll=sofa)
    for x in (1.3, 3.5):
        L.box(f'Sofa arm {x}', (x, 5.9, 0.45), (0.2, 0.85, 0.45), velvet, bevel=0.08, coll=sofa)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 500, size=(3, 2), coll=room)
    L.area('Pink fill', (-3.5, 3.0, 2.5), (0, 6, 1.0), (1.0, 0.45, 0.7), 200, size=(2, 2), coll=room)
    L.area('Screen light', (0.3, 7.0, 2.2), (0, 3, 1.2), (0.9, 0.5, 0.8), 140, size=(3, 2), coll=room)
    return s, room, fx, [('Champagne tower', tower), ('Party sofa', sofa)]


# ================================================================ The arena

def arena_wing():
    """The side of the stage: black legs, road cases, a monitor desk, the show blazing through the gap on the right."""
    s, room, fx = setup()
    M = P.materials()
    cases, desk = L.collection('Road cases'), L.collection('Monitor desk')
    L.plane('Floor', (0, 6, 0), (30, 16), L.mat('Stage deck', (0.03, 0.03, 0.032), rough=0.45, coat=0.2), coll=room)
    BW = 8.0
    L.wall('Back wall', (-4.0, BW, 3.0), (10, 6), L.mat('Back black', (0.012, 0.012, 0.014), rough=0.95), coll=room)
    # Gap on the right: the lit stage and crowd glow beyond.
    L.wall('Show glow', (4.0, BW + 4, 3.0), (12, 8), L.emission('Show', (0.45, 0.2, 0.9), 2.2), coll=room)
    for k, (c, x) in enumerate((((1.0, 0.2, 0.6), 2.2), ((0.2, 0.5, 1.0), 3.6), ((1.0, 0.7, 0.3), 5.0))):
        L.spot(f'Beam {k}', (x, BW + 2.5, 6.5), (x - 1.2 + k, BW + 1.0, 0), c, 6000, size_deg=7, blend=0.3, coll=room)
    L.haze((1.0, BW - 1, 0), (10, BW + 6, 7), density=0.05, coll=fx)
    scatter('Band', room, 3, (2.0, 4.6), (BW + 1.5, BW + 2.5), poses=('dance',), seed=2, rim=1.2, tint=(0.02, 0.015, 0.03))
    # Black masking legs.
    drape = L.mat('Leg drape', (0.015, 0.015, 0.018), rough=0.9, sheen=0.5)
    for k, x in enumerate((-5.5, -2.6, 0.4)):
        L.box(f'Leg {k}', (x, BW - 0.5 - k * 0.3, 3.0), (1.6, 0.12, 6.0), drape, coll=room)
    L.box('Truss upright', (1.3, BW - 1.0, 3.0), (0.3, 0.3, 6.0), M['chrome'], coll=room)
    # Cable runs and gaffer tape marks.
    for k in range(5):
        c = L.cylinder(f'Cable {k}', (0.2 + k * 0.08, 6.2, 0.02), 0.018, 8, M['black'], rot=(0, math.radians(90), 0.12 * k), coll=room)
    tape = L.mat('Glow tape', (0.2, 1.0, 0.4), emit=(0.2, 1.0, 0.4), strength=1.5)
    for k, (x, y) in enumerate(((-0.4, 5.0), (0.8, 5.4), (2.2, 6.6))):
        L.box(f'Spike {k}', (x, y, 0.003), (0.18, 0.04, 0.004), tape, coll=room)
    # A blue work light on the wall, and setlist taped up.
    L.point('Blue work', (-3.0, BW - 1.2, 2.8), (0.3, 0.45, 1.0), 120, radius=0.2, coll=room)
    setlist = P.texture('setlist', 300, 420, lambda im, d: (d.rectangle([0, 0, 300, 420], fill=(240, 238, 230, 255)), [d.text((24, 20 + i * 40), t, font=P.font(26), fill=(20, 20, 20, 255)) for i, t in enumerate(('SETLIST', '1  INTRO', '2  NEON', '3  RUN IT', '4  GOLDEN', '5  ENCORE', '6  NIGHT', '7  BOW', '8  OUT'))]))
    L.wall('Setlist', (-1.0, BW - 0.62, 1.6), (0.3, 0.42), L.image_mat('Setlist', setlist, rough=0.7), coll=room)
    # Road cases stacked left.
    road_case('Case A', -2.6, 5.6, 1.2, 0.7, 0.9, M, cases, label='TOUR')
    road_case('Case B', -2.6, 5.6, 1.0, 0.6, 0.55, M, cases, label='FRAGILE')
    cases.objects['Case B'].location.z = 1.27
    road_case('Case C', -1.25, 5.9, 0.8, 0.6, 0.7, M, cases, label='MIC')
    # The monitor desk on the right: a console on a case, screens glowing.
    road_case('Desk case', 2.4, 5.4, 1.4, 0.8, 0.75, M, desk)
    L.box('Console', (2.1, 5.35, 0.98), (1.3, 0.7, 0.1), M['gloss'], coll=desk)
    for k in range(16):
        L.box(f'Fader {k}', (1.55 + k * 0.073, 5.22, 1.04), (0.02, 0.2, 0.02), M['chrome'], coll=desk)
    L.box('Screen', (2.1, 5.65, 1.3), (0.7, 0.04, 0.42), L.emission('Desk screen', (0.3, 0.7, 1.0), 2.5), coll=desk)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (0.85, 0.85, 1.0), 700, size=(3, 2), coll=room)
    L.area('Case fill', (-2.0, 3.0, 2.6), (-2.2, 5.8, 0.6), (0.5, 0.6, 1.0), 220, size=(2, 2), coll=room)
    L.area('Stage spill', (4.5, 6.0, 2.5), (0, 5, 1.0), (0.8, 0.4, 1.0), 400, size=(1, 3), coll=room)
    return s, room, fx, [('Road cases', cases), ('Monitor desk', desk)]


def arena_dressing():
    """The star's dressing room: a bulb mirror and counter, a rack of stage outfits, flowers, a gold star on the door."""
    s, room, fx = setup()
    M = P.materials()
    rack, chair_c = L.collection('Outfit rack'), L.collection('Makeup chair')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Dressing floor', (0.32, 0.22, 0.16), rough=0.4, coat=0.3), coll=room)
    BW = 7.6
    L.wall('Back wall', (0, BW, 2.0), (16, 4.4), L.mat('Blush wall', (0.55, 0.32, 0.3), rough=0.8), coll=room)
    L.box('Skirting', (0, BW - 0.02, 0.06), (16, 0.04, 0.12), M['white'], coll=room)
    ceiling('Ceiling', 3, 9, (0.4, 0.3, 0.28), room)
    # Mirror and counter, left of centre.
    bulb_frame('Mirror', -1.4, BW, 1.75, 1.6, 1.0, M, room)
    L.box('Counter', (-1.4, BW - 0.3, 0.42), (2.4, 0.6, 0.84), M['white'], bevel=0.01, coll=room)
    L.box('Counter top', (-1.4, BW - 0.3, 0.86), (2.5, 0.65, 0.04), L.marble('Counter marble', base=(0.85, 0.82, 0.8), vein=(0.6, 0.55, 0.52), rough=0.1), coll=room)
    rng = random.Random(3)
    for k in range(9):
        c = rng.choice([(0.9, 0.2, 0.3), (0.95, 0.8, 0.6), (0.1, 0.1, 0.1), (0.85, 0.6, 0.9)])
        L.cylinder(f'Bottle {k}', (-2.4 + k * 0.22, BW - 0.3, 0.95), 0.03 + rng.random() * 0.02, 0.12 + rng.random() * 0.12, L.mat(f'Cosmetic {k}', c, rough=0.2, coat=0.6), coll=room)
    L.cylinder('Flower vase', (0.1, BW - 0.35, 1.0), 0.09, 0.26, M['glass'], coll=room)
    for k in range(10):
        L.sphere(f'Bloom {k}', (0.1 + rng.uniform(-.2, .2), BW - 0.35 + rng.uniform(-.1, .1), 1.25 + rng.uniform(0, .25)), 0.07, L.mat(f'Bloom {k}', rng.choice([(1, 0.6, 0.7), (1, 1, 0.95), (0.95, 0.35, 0.5)]), rough=0.6, sheen=0.5), coll=room, ico=True, subdiv=2)
    # The door on the right with a gold star.
    L.box('Door', (3.2, BW - 0.03, 1.05), (1.0, 0.06, 2.1), L.mat('Door', (0.9, 0.88, 0.85), rough=0.4), coll=room)
    L.cylinder('Door knob', (2.82, BW - 0.08, 1.0), 0.03, 0.06, M['brass'], rot=(math.radians(90), 0, 0), coll=room)
    star = L.mat('Star gold', (1.0, 0.72, 0.28), rough=0.2, metal=1.0)
    pts = [(0.28 * (1 if k % 2 == 0 else .42) * math.cos(math.pi / 2 + k * math.pi / 5), 0.28 * (1 if k % 2 == 0 else .42) * math.sin(math.pi / 2 + k * math.pi / 5)) for k in range(10)]
    import bpy
    me = bpy.data.meshes.new('Star')
    me.from_pydata([(x, 0, z) for x, z in pts] + [(0, 0, 0)], [], [(i, (i + 1) % 10, 10) for i in range(10)])
    ob = bpy.data.objects.new('Star', me)
    ob.location = (3.2, BW - 0.08, 1.6)
    me.materials.append(star)
    L.link(ob, room)
    # Rack of stage outfits on the right, in front of the wall.
    L.cylinder('Rack bar', (1.9, 6.4, 1.75), 0.02, 2.0, M['chrome'], rot=(0, math.radians(90), 0), coll=rack)
    for x in (0.9, 2.9):
        L.cylinder(f'Rack post {x}', (x, 6.4, 0.88), 0.02, 1.75, M['chrome'], coll=rack)
        L.cylinder(f'Rack foot {x}', (x, 6.4, 0.02), 0.02, 0.6, M['chrome'], rot=(math.radians(90), 0, 0), coll=rack)
    looks = [((0.9, 0.75, 0.3), 1.0, 0.8, True), ((0.85, 0.1, 0.2), 0.6, 0.5, False), ((0.05, 0.05, 0.06), 0.4, 0.2, True),
             ((0.95, 0.95, 0.98), 0.9, 0.6, True), ((0.4, 0.15, 0.7), 0.3, 0.4, False), ((0.2, 0.75, 0.85), 0.8, 0.9, True)]
    for k, (c, metal, rough_, long) in enumerate(looks):
        x = 1.05 + k * 0.33
        fabric = L.mat(f'Outfit {k}', c, rough=0.25 if metal else 0.7, metal=metal, sheen=0.6, coat=0.3)
        L.box(f'Hanger {k}', (x, 6.4, 1.68), (0.02, 0.38, 0.08), M['chrome'], coll=rack)
        h = 1.15 if long else 0.7
        top = L.box(f'Outfit top {k}', (x, 6.4, 1.62 - 0.28), (0.12, 0.38, 0.55), fabric, bevel=0.04, coll=rack)
        skirt = L.lathe(f'Outfit skirt {k}', [(0.0, 0.0), (0.24 if long else 0.18, 0.0), (0.1, h - 0.55), (0.0, h - 0.55)], (x, 6.4, 1.62 - h), fabric, coll=rack)
        skirt.scale = (0.45, 1.0, 1.0)
    # The makeup chair in front of the mirror (left).
    L.cylinder('Chair base', (-1.4, 6.2, 0.03), 0.28, 0.05, M['chrome'], coll=chair_c)
    L.cylinder('Chair post', (-1.4, 6.2, 0.32), 0.04, 0.55, M['chrome'], coll=chair_c)
    L.box('Chair seat', (-1.4, 6.2, 0.62), (0.55, 0.5, 0.12), L.mat('Chair pink', (0.9, 0.45, 0.55), rough=0.4, coat=0.4), bevel=0.04, coll=chair_c)
    L.box('Chair back', (-1.4, 6.45, 1.0), (0.55, 0.1, 0.65), L.mat('Chair pink 2', (0.9, 0.45, 0.55), rough=0.4, coat=0.4), bevel=0.05, coll=chair_c)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 450, size=(3, 2), coll=room)
    L.area('Fill', (-3.0, 3.0, 2.5), (-1, 6, 1.0), (1.0, 0.85, 0.8), 150, size=(2, 2), coll=room)
    return s, room, fx, [('Outfit rack', rack), ('Makeup chair', chair_c)]


def ceiling(name, y0, y1, color, coll, z=3.2, width=16):
    P.ceiling(name, y0, y1, color, coll, z=z, width=width)


def arena_crowd():
    """From the stage, looking out: the front-row crowd with phones up behind the barrier, the bowl full of lights."""
    s, room, fx = setup(world=0.0)
    M = P.materials()
    wedges = L.collection('Wedge monitors')
    # The stage deck (you stand on it); the camera is a little above the deck, like a crew camera on stage.
    L.plane('Stage', (0, 4.2, 0), (30, 6.0), L.mat('Stage gloss', (0.012, 0.012, 0.014), rough=0.12, coat=0.6), coll=room)
    L.box('Stage lip', (0, 7.25, -0.5), (30, 0.1, 1.0), L.mat('Lip', (0.01, 0.01, 0.01), rough=0.6), coll=room)
    L.box('LED lip', (0, 7.19, -0.05), (30, 0.02, 0.06), L.emission('LED lip', (1.0, 0.2, 0.6), 6), coll=room)
    # The pit floor sits 1.5 m below; the barrier, security, then the crowd.
    L.plane('Pit', (0, 12, -1.0), (40, 12), L.mat('Pit floor', (0.02, 0.02, 0.025), rough=0.8), coll=room)
    for k in range(40):
        L.cylinder(f'Barrier post {k}', (-10 + k * 0.5, 8.0, -0.5), 0.025, 1.0, M['chrome'], coll=room)
    L.box('Barrier top', (0, 8.0, 0.02), (20, 0.25, 0.05), M['chrome'], coll=room)
    scatter('Front row', room, 26, (-6.5, 6.5), (8.3, 9.3), poses=('cheer', 'film', 'dance'), seed=21, rim=0.0, z=-1.0, tint=(0.01, 0.008, 0.015))
    scatter('Crowd', room, 70, (-12, 12), (9.5, 16), poses=('cheer', 'dance', 'film', 'clap'), seed=22, rim=0.0, z=-1.0, tint=(0.015, 0.01, 0.02), height=(1.65, 1.9))

    def bowl(im, d):
        w, h = im.size
        sky(im, d, (10, 6, 24), (150, 50, 130))
        rng = random.Random(4)
        for t in range(6):
            y = int(h * (.3 + t * .12))
            d.line([(0, y), (w, y)], fill=(30, 12, 40, 255), width=6)
        for _ in range(1800):
            x, y = rng.uniform(0, w), rng.uniform(h * .3, h)
            r = 1 + rng.random() * 2.2 * (y / h)
            c = rng.choice([(255, 255, 255), (255, 240, 200), (200, 220, 255), (255, 120, 190)])
            d.ellipse([x - r, y - r, x + r, y + r], fill=c + (255,))
    tex = P.texture('arena-bowl', 1800, 700, bowl)
    L.wall('Bowl', (0, 30, 5.0), (60, 23), L.image_mat('Bowl', tex, emit_strength=1.4, rough=1.0), coll=room)
    L.plane('Bowl floor', (0, 24, -1.0), (60, 12), L.mat('Bowl floor', (0.01, 0.01, 0.015), rough=1.0), coll=room)
    for k, (c, x) in enumerate((((1.0, 0.2, 0.6), -5), ((0.3, 0.5, 1.0), 0), ((1.0, 0.6, 0.2), 5))):
        L.spot(f'Crowd sweep {k}', (x * 0.4, 22, 9.0), (x * 1.3, 9, -1.0), c, 20000, size_deg=9, blend=0.4, coll=room)
    L.haze((-15, 7.5, -1.0), (15, 26, 9), density=0.02, coll=fx)
    # Wedge monitors along the front edge of the stage.
    for k, x in enumerate((-2.6, 2.8)):
        w = L.box(f'Wedge {k}', (x, 6.2, 0.2), (0.85, 0.5, 0.36), M['black'], bevel=0.02, coll=wedges)
        w.rotation_euler.x = math.radians(-28)
        g = L.box(f'Wedge grille {k}', (x, 5.96, 0.22), (0.75, 0.02, 0.28), L.mat(f'Grille {k}', (0.06, 0.06, 0.07), rough=0.9), coll=wedges)
        g.rotation_euler.x = math.radians(-28)
    L.area('Key', (1.0, 1.5, 3.2), (0, 4.5, 1.0), (1.0, 0.9, 0.95), 700, size=(3, 2), coll=room)
    L.area('Back light', (0, 7.0, 4.0), (0, 4.5, 1.2), (0.8, 0.4, 1.0), 300, size=(4, 1), coll=room)
    return s, room, fx, [('Wedge monitors', wedges)]


def arena_soundcheck():
    """Afternoon soundcheck from the empty floor: work lights on, drums and amps on the stage, empty seats, the FOH desk."""
    s, room, fx = setup(world=0.6, color=(0.05, 0.05, 0.06))
    M = P.materials()
    foh, case = L.collection('FOH desk'), L.collection('Flight case')
    L.plane('Floor', (0, 10, 0), (40, 24), L.mat('Arena floor', (0.12, 0.11, 0.1), rough=0.6), coll=room)
    # Stage at the back: deck, drum riser, amps, the LED wall showing a test grid.
    SY = 10.0
    L.box('Stage deck', (0, SY + 2, 0.9), (14, 4, 1.8), L.mat('Deck side', (0.02, 0.02, 0.02), rough=0.6), coll=room)
    L.box('Riser', (0, SY + 3, 2.1), (3, 1.8, 0.6), L.mat('Riser', (0.05, 0.05, 0.05), rough=0.6), coll=room)
    chrome = M['chrome']
    for k, (x, r) in enumerate(((-0.6, 0.25), (0.6, 0.25), (0.0, 0.35))):
        L.cylinder(f'Drum {k}', (x, SY + 2.6, 2.75 if k < 2 else 2.65), r, 0.3, L.mat(f'Drum {k}', (0.7, 0.1, 0.12), rough=0.3, coat=0.8), rot=(math.radians(90 if k == 2 else 0), 0, 0), coll=room)
    for x in (-1.1, 1.1):
        L.cylinder(f'Cymbal {x}', (x, SY + 2.6, 3.2), 0.28, 0.01, M['gold'], coll=room)
    for k, x in enumerate((-4.5, -3.6, 3.6, 4.5)):
        L.box(f'Amp stack {k}', (x, SY + 2.5, 2.6), (0.8, 0.5, 1.6), M['black'], bevel=0.01, coll=room)
    for k, x in enumerate((-2.5, 2.5, 0.0)):
        L.cylinder(f'Stage mic {k}', (x, SY + 0.6, 2.55), 0.012, 1.5, M['black'], coll=room)
    def grid(im, d):
        w, h = im.size
        d.rectangle([0, 0, w, h], fill=(20, 20, 26, 255))
        for x in range(0, w, 64):
            d.line([(x, 0), (x, h)], fill=(80, 80, 96, 255), width=2)
        for y in range(0, h, 64):
            d.line([(0, y), (w, y)], fill=(80, 80, 96, 255), width=2)
        for k, c in enumerate([(255, 255, 255), (255, 230, 0), (0, 230, 255), (0, 220, 60), (255, 0, 200), (255, 30, 30), (30, 30, 255)]):
            d.rectangle([w * .15 + k * w * .1, h * .3, w * .15 + (k + 1) * w * .1, h * .62], fill=c + (255,))
        d.text((w * .38, h * .72), 'SOUNDCHECK', font=P.font(70), fill=(220, 220, 230, 255))
    tex = P.texture('led-grid', 1600, 640, grid)
    L.wall('LED wall', (0, SY + 4.1, 5.2), (11, 4.4), L.image_mat('LED test', tex, emit_strength=1.0, rough=0.5), coll=room)
    V.truss('Truss', -8, 8, SY + 1.0, 7.6, room, chrome)
    for k, x in enumerate((-6, -3, 0, 3, 6)):
        L.spot(f'Work light {k}', (x, SY + 1.0, 7.4), (x, SY + 2, 1.8), (1.0, 0.95, 0.85), 1800, size_deg=50, blend=0.6, coll=room, volume=False)
    # Empty tiered seats on both sides.
    for side in (-1, 1):
        for r in range(9):
            L.box(f'Tier {side} {r}', (side * (9.0 + r * 0.8), 9 + r * 0.2, 0.4 + r * 0.5), (0.8, 16, 0.8 + r * 1.0), L.mat(f'Tier {side} {r}', (0.12, 0.03, 0.05), rough=0.6), coll=room)
    # A couple of crew.
    scatter('Crew', room, 3, (-4, 4), (SY - 0.5, SY + 0.2), poses=('stand',), seed=7, rim=0.0, tint=(0.03, 0.03, 0.035))
    # Cable snake along the floor.
    L.cylinder('Snake', (0.6, 7, 0.03), 0.05, 12, M['black'], rot=(math.radians(90), 0, 0.08), coll=room)
    # FOH desk under a tent, front left.
    road_case('FOH case', -2.5, 5.4, 1.8, 0.9, 0.8, M, foh)
    L.box('FOH console', (-2.5, 5.35, 1.04), (1.7, 0.85, 0.12), M['gloss'], coll=foh)
    for k in range(24):
        L.box(f'FOH fader {k}', (-3.25 + k * 0.064, 5.18, 1.12), (0.02, 0.24, 0.02), chrome, coll=foh)
    L.box('FOH screen', (-2.5, 5.75, 1.4), (0.9, 0.04, 0.5), L.emission('FOH screen', (0.3, 0.8, 0.6), 2.0), coll=foh)
    road_case('Spare case', 2.4, 5.6, 1.1, 0.7, 0.85, M, case, label='STAGE L')
    L.area('Key', (1.0, 1.5, 3.4), (0, 6, 1.0), DAY, 600, size=(3, 2), coll=room)
    L.area('House', (0, 5, 9), (0, 9, 0), (0.95, 0.95, 1.0), 1600, size=(14, 8), coll=room)
    return s, room, fx, [('FOH desk', foh), ('Flight case', case)]


# ================================================================ The backlot

def backlot_soundstage():
    """Inside a sound stage: a green screen cyc, the lighting grid, a cinema camera on a dolly, the director's chair."""
    s, room, fx = setup()
    M = P.materials()
    camera, chair_c = L.collection('Film camera'), L.collection('Director chair')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Stage concrete', (0.18, 0.17, 0.16), rough=0.6), coll=room)
    green = L.mat('Chroma green', (0.05, 0.55, 0.12), rough=0.85)
    BW = 8.4
    L.wall('Back wall', (0, BW + 0.6, 3.0), (20, 6), L.mat('Stage wall', (0.03, 0.03, 0.035), rough=0.9), coll=room)
    L.wall('Green cyc', (-0.8, BW, 2.4), (7.0, 4.8), green, coll=room)
    L.plane('Green floor', (-0.8, BW - 1.5, 0.004), (7.0, 3.0), green, coll=room)
    tape = L.mat('Track mark', (0.9, 0.9, 0.9), rough=0.5)
    for k, (x, z) in enumerate(((-2.8, 1.2), (-0.8, 1.2), (1.2, 1.2), (-2.8, 3.2), (-0.8, 3.2), (1.2, 3.2))):
        L.box(f'Mark {k} a', (x, BW - 0.01, z), (0.18, 0.005, 0.03), tape, coll=room)
        L.box(f'Mark {k} b', (x, BW - 0.01, z), (0.03, 0.005, 0.18), tape, coll=room)
    # Lighting grid and fresnels.
    for k in range(6):
        L.box(f'Grid pipe {k}', (0, 4 + k * 0.9, 4.6), (16, 0.05, 0.05), M['black'], coll=room)
    for k, x in enumerate((-3.5, -1.5, 0.5, 2.5)):
        L.cylinder(f'Fresnel {k}', (x, 6.5, 4.35), 0.18, 0.4, M['black'], rot=(math.radians(60), 0, 0), coll=room)
        L.spot(f'Fresnel light {k}', (x, 6.5, 4.3), (x, BW, 1.0), (1.0, 0.95, 0.85), 600, size_deg=40, blend=0.7, coll=room, volume=False)
    # Flags, a C-stand, a boom pole on the right.
    L.cylinder('C-stand', (3.4, 7.0, 1.2), 0.018, 2.4, M['chrome'], coll=room)
    L.box('Flag', (3.1, 7.0, 2.3), (0.7, 0.02, 0.5), M['black'], coll=room)
    boom = L.cylinder('Boom pole', (1.3, 6.4, 2.9), 0.015, 3.2, M['chrome'], rot=(0, math.radians(75), 0), coll=room)
    L.cylinder('Boom mic', (-0.2, 6.4, 2.55), 0.04, 0.36, L.mat('Fuzz', (0.3, 0.28, 0.26), rough=1.0), rot=(0, math.radians(75), 0), coll=room)
    scatter('Crew', room, 3, (2.2, 4.6), (7.2, 7.8), poses=('stand',), seed=31, tint=(0.03, 0.03, 0.035))
    # Cinema camera on a dolly with track (right).
    L.box('Dolly track L', (2.4, 5.2, 0.03), (3.0, 0.04, 0.04), M['chrome'], coll=camera)
    L.box('Dolly track R', (2.4, 5.7, 0.03), (3.0, 0.04, 0.04), M['chrome'], coll=camera)
    for k in range(8):
        L.box(f'Sleeper {k}', (1.0 + k * 0.4, 5.45, 0.01), (0.08, 0.7, 0.02), M['oak'], coll=camera)
    L.box('Dolly', (2.3, 5.45, 0.25), (0.8, 0.6, 0.3), L.mat('Dolly', (0.08, 0.2, 0.45), rough=0.4, coat=0.4), bevel=0.02, coll=camera)
    L.cylinder('Column', (2.3, 5.45, 0.85), 0.07, 0.9, M['chrome'], coll=camera)
    L.box('Camera body', (2.25, 5.35, 1.45), (0.25, 0.5, 0.28), M['black'], bevel=0.02, coll=camera)
    L.cylinder('Lens', (2.25, 5.0, 1.45), 0.09, 0.3, M['gloss'], rot=(math.radians(90), 0, 0), coll=camera)
    L.box('Matte box', (2.25, 4.83, 1.45), (0.3, 0.06, 0.24), M['black'], coll=camera)
    L.box('Monitor', (2.5, 5.5, 1.72), (0.3, 0.03, 0.2), L.emission('Cam monitor', (0.4, 0.7, 0.5), 2.0), coll=camera)
    # Director's chair (left).
    director_chair('Chair', -2.6, 5.3, M, chair_c)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 500, size=(3, 2), coll=room)
    return s, room, fx, [('Film camera', camera), ('Director chair', chair_c)]


def backlot_trailer():
    """Out on the lot in the sun: a star trailer with steps, sound-stage doors, the water tower, a golf cart."""
    s, room, fx = setup(world=1.0, color=(0.55, 0.7, 1.0))
    M = P.materials()
    cart, steps = L.collection('Golf cart'), L.collection('Trailer steps')
    sun = L.mat('Lot asphalt', (0.2, 0.19, 0.18), rough=0.8)
    L.plane('Lot', (0, 12, 0), (60, 30), sun, coll=room)
    L.plane('Lane line', (0, 7.4, 0.003), (40, 0.12), L.mat('Lane paint', (0.85, 0.75, 0.3), rough=0.6), coll=room)
    skytex = P.texture('lot-sky', 1600, 800, lambda im, d: sky(im, d, (90, 150, 230), (200, 225, 245)))
    L.wall('Sky', (0, 60, 10), (140, 40), L.image_mat('Lot sky', skytex, emit_strength=1.0, rough=1.0), coll=room)
    # Sound stages along the back with their big numbered doors.
    stucco = L.mat('Stage stucco', (0.82, 0.74, 0.6), rough=0.85)
    for k, (x, n) in enumerate(((-9, '6'), (0, '7'), (9, '8'))):
        L.box(f'Stage {n}', (x, 18, 4), (8.6, 4, 8), stucco, coll=room)
        L.wall(f'Stage door {n}', (x, 15.98, 2.6), (4.2, 5.2), L.mat(f'Stage door {n}', (0.55, 0.45, 0.35), rough=0.7), coll=room)
        for j in range(8):
            L.box(f'Door rib {n} {j}', (x, 15.96, 0.4 + j * 0.65), (4.2, 0.02, 0.03), L.mat('Rib', (0.4, 0.33, 0.26), rough=0.7), coll=room)
        path = text_sign(f'stage-{n}', n, 380, 1, 1, (40, 30, 30, 255), (0, 0, 0, 0), 512)
        L.wall(f'Stage number {n}', (x, 15.97, 6.2), (2.4, 2.4), L.image_mat(f'Stage number {n}', path, rough=0.8), coll=room)
    # The water tower, peeking over the stages.
    L.cylinder('Tower tank', (5.0, 26, 16), 2.2, 3.0, L.mat('Tank', (0.75, 0.75, 0.72), rough=0.5, metal=0.4), coll=room)
    L.lathe('Tower roof', [(0.0, 0.0), (2.4, 0.0), (0.0, 1.2)], (5.0, 26, 17.5), L.mat('Tank roof', (0.6, 0.6, 0.58), rough=0.5, metal=0.4), coll=room)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        L.cylinder(f'Tower leg {k}', (5.0 + 1.6 * math.cos(a), 26 + 1.6 * math.sin(a), 7.25), 0.12, 14.5, L.mat('Tower leg', (0.5, 0.5, 0.5), rough=0.6, metal=0.6), coll=room)
    # A couple of palms.
    for k, x in enumerate((-6.5, 7.8)):
        L.cylinder(f'Palm trunk {k}', (x, 12.5, 4), 0.18, 8, L.mat('Palm trunk', (0.4, 0.3, 0.2), rough=0.9), coll=room)
        for j in range(8):
            a = 2 * math.pi * j / 8
            f = L.box(f'Frond {k} {j}', (x + 0.9 * math.cos(a), 12.5 + 0.9 * math.sin(a), 7.8), (1.8, 0.35, 0.03), M['green'], coll=room)
            f.rotation_euler = (0, -0.4, a)
    # The star trailer (left/back), side-on, with its door and a gold star.
    shell = L.mat('Trailer shell', (0.85, 0.86, 0.88), rough=0.25, metal=0.8)
    L.box('Trailer', (-3.2, 9.8, 1.6), (7.0, 2.4, 2.6), shell, bevel=0.25, coll=room)
    L.box('Trailer stripe', (-3.2, 8.59, 1.2), (7.0, 0.02, 0.12), L.mat('Stripe', (0.9, 0.35, 0.3), rough=0.4), coll=room)
    L.box('Trailer door', (-1.7, 8.58, 1.45), (0.85, 0.03, 1.9), L.mat('Trailer door', (0.75, 0.76, 0.78), rough=0.3, metal=0.7), coll=room)
    for k, x in enumerate((-4.6, -3.2)):
        L.box(f'Trailer window {k}', (x - 0.6, 8.58, 1.9), (0.9, 0.02, 0.6), L.mat('Trailer glass', (0.1, 0.12, 0.15), rough=0.05, coat=1.0), coll=room)
    L.box('Awning', (-4.2, 8.0, 2.85), (3.2, 1.2, 0.05), L.mat('Awning', (0.95, 0.4, 0.35), rough=0.7), coll=room)
    star_sign = P.texture('trailer-star', 400, 400, lambda im, d: d.polygon([(200 + 180 * (1 if k % 2 == 0 else .42) * math.cos(-math.pi / 2 + k * math.pi / 5), 200 + 180 * (1 if k % 2 == 0 else .42) * math.sin(-math.pi / 2 + k * math.pi / 5)) for k in range(10)], fill=(240, 180, 60, 255)))
    L.wall('Door star', (-1.7, 8.56, 2.0), (0.4, 0.4), L.image_mat('Door star', star_sign, rough=0.3), coll=room)
    for k in range(2):
        L.cylinder(f'Trailer wheel {k}', (-4.0 + k * 1.0, 8.55, 0.35), 0.35, 0.25, M['black'], rot=(math.radians(90), 0, 0), coll=room)
    scatter('Crew', room, 3, (2.0, 6.0), (11.5, 13.0), poses=('stand',), seed=41, tint=(0.05, 0.05, 0.06))
    # Metal steps up to the trailer door.
    for k in range(3):
        L.box(f'Step {k}', (-1.7, 8.25 - k * 0.25, 0.2 + k * 0.2), (0.9, 0.25, 0.04), M['chrome'], coll=steps)
    L.box('Step rail', (-1.2, 8.0, 0.7), (0.03, 0.8, 0.03), M['chrome'], coll=steps)
    # Golf cart (right).
    L.box('Cart body', (3.4, 7.0, 0.55), (1.8, 1.1, 0.5), M['white'], bevel=0.12, coll=cart)
    L.box('Cart roof', (3.4, 7.0, 1.95), (2.0, 1.2, 0.06), M['white'], bevel=0.03, coll=cart)
    for x in (1.8, 3.4):
        L.box(f'Cart post {x + 0.8}', (x + 0.8, 6.55, 1.3), (0.04, 0.04, 1.3), M['black'], coll=cart)
    L.box('Cart seat', (3.6, 7.0, 0.95), (0.9, 0.9, 0.18), L.mat('Cart seat', (0.6, 0.12, 0.1), rough=0.6), bevel=0.05, coll=cart)
    for x in (1.95, 3.25):
        L.cylinder(f'Cart wheel {x}', (x + 0.8, 6.42, 0.22), 0.22, 0.18, M['black'], rot=(math.radians(90), 0, 0), coll=cart)
    import bpy
    sunlight = bpy.data.lights.new('Sun', 'SUN')
    sunlight.energy = 3.2
    sunlight.color = (1.0, 0.93, 0.82)
    sunlight.angle = math.radians(2)
    so = bpy.data.objects.new('Sun', sunlight)
    so.rotation_euler = (math.radians(50), math.radians(20), math.radians(-30))
    L.link(so, room)
    return s, room, fx, [('Golf cart', cart), ('Trailer steps', steps)]


def backlot_craft():
    """Craft services under a white tent: a long table of snacks, coffee urns, a donut tower, the stage wall behind."""
    s, room, fx = setup(world=0.45, color=(0.6, 0.7, 0.9))
    M = P.materials()
    table, cart = L.collection('Craft table'), L.collection('Coffee cart')
    L.plane('Lot', (0, 10, 0), (40, 24), L.mat('Lot concrete', (0.42, 0.4, 0.37), rough=0.8), coll=room)
    BW = 8.6
    L.wall('Stage wall', (0, BW, 4.0), (24, 8), L.mat('Stage stucco', (0.82, 0.74, 0.6), rough=0.85), coll=room)
    L.wall('Elephant door', (3.5, BW - 0.02, 2.4), (3.8, 4.8), L.mat('Elephant door', (0.5, 0.42, 0.33), rough=0.7), coll=room)
    path = text_sign('quiet', 'QUIET ON SET', 140, 3, 0.4, (255, 255, 255, 255), (180, 30, 30, 255), 1200)
    L.wall('Quiet sign', (3.5, BW - 0.04, 5.1), (2.2, 0.3), L.image_mat('Quiet sign', path, rough=0.6), coll=room)
    L.sphere('Red light', (5.6, BW - 0.1, 5.1), 0.12, L.emission('Red light', (1, 0.05, 0.03), 12), coll=room)
    # The tent: white canopy, poles.
    canopy = L.mat('Canopy', (0.95, 0.95, 0.93), rough=0.8)
    L.box('Canopy', (-1.4, 6.6, 3.0), (6.4, 3.4, 0.05), canopy, coll=room)
    L.box('Valance', (-1.4, 4.92, 2.9), (6.4, 0.02, 0.25), canopy, coll=room)
    for x in (-4.5, 1.7):
        for y in (5.0, 8.2):
            L.cylinder(f'Tent pole {x} {y}', (x, y, 1.5), 0.03, 3.0, M['chrome'], coll=room)
    # Director chairs along the wall, a bin, crew.
    for k, x in enumerate((-4.2, -3.5)):
        director_chair(f'Crew chair {k}', x, 7.8, M, room, label=('CAST', 'CREW')[k])
    scatter('Crew', room, 3, (1.5, 5.5), (7.4, 8.2), poses=('stand',), seed=51, tint=(0.05, 0.05, 0.06))
    # The long table (behind the spot, left), covered in snacks.
    cloth = L.mat('Craft cloth', (0.12, 0.35, 0.65), rough=0.85)
    L.box('Table top', (-1.6, 6.3, 0.76), (3.2, 0.8, 0.04), cloth, coll=table)
    L.box('Table skirt', (-1.6, 5.9, 0.4), (3.2, 0.02, 0.72), cloth, coll=table)
    rng = random.Random(6)
    fruit = [(0.9, 0.15, 0.1), (1.0, 0.6, 0.1), (0.95, 0.85, 0.2), (0.3, 0.7, 0.15)]
    L.cylinder('Fruit bowl', (-2.7, 6.3, 0.84), 0.25, 0.1, M['white'], coll=table)
    for k in range(10):
        L.sphere(f'Fruit {k}', (-2.7 + rng.uniform(-.15, .15), 6.3 + rng.uniform(-.12, .12), 0.92 + rng.uniform(0, .08)), 0.05, L.mat(f'Fruit {k}', rng.choice(fruit), rough=0.4, coat=0.5), coll=table)
    donut = [L.mat(f'Icing {k}', c, rough=0.3, coat=0.6) for k, c in enumerate(((1.0, 0.5, 0.7), (0.35, 0.2, 0.1), (0.95, 0.9, 0.85)))]
    for lvl in range(4):
        for k in range(6 - lvl):
            L.cylinder(f'Donut {lvl} {k}', (-1.6 + (k - (5 - lvl) / 2) * 0.13, 6.3, 0.81 + lvl * 0.06), 0.055, 0.05, rng.choice(donut), coll=table)
    for k in range(6):
        L.cylinder(f'Snack {k}', (-0.6 + (k % 3) * 0.14, 6.2 + (k // 3) * 0.16, 0.84), 0.06, 0.12, L.mat(f'Snack {k}', rng.choice([(0.9, 0.3, 0.2), (0.2, 0.5, 0.9), (0.95, 0.8, 0.2)]), rough=0.5), coll=table)
    # Coffee cart (right) with urns and cups.
    L.box('Cart', (1.6, 5.8, 0.48), (1.2, 0.6, 0.9), L.mat('Cart steel', (0.75, 0.75, 0.78), rough=0.3, metal=0.8), bevel=0.02, coll=cart)
    for k, x in enumerate((1.25, 1.6, 1.95)):
        L.cylinder(f'Urn {k}', (x, 5.8, 1.15), 0.12, 0.42, M['chrome'], coll=cart)
        L.box(f'Tap {k}', (x, 5.66, 1.0), (0.03, 0.06, 0.03), M['black'], coll=cart)
    for k in range(5):
        L.cylinder(f'Cup {k}', (1.2 + k * 0.05, 5.62, 0.98 + k * 0.08), 0.04, 0.08, M['white'], coll=cart)
    L.area('Shade', (0, 2, 3.5), (0, 6, 1.0), DAY, 300, size=(4, 3), coll=room)
    import bpy
    sunlight = bpy.data.lights.new('Sun', 'SUN')
    sunlight.energy = 2.6
    sunlight.color = (1.0, 0.93, 0.82)
    sunlight.angle = math.radians(3)
    so = bpy.data.objects.new('Sun', sunlight)
    so.rotation_euler = (math.radians(45), math.radians(-25), math.radians(25))
    L.link(so, room)
    return s, room, fx, [('Craft table', table), ('Coffee cart', cart)]


def backlot_photo():
    """The photo studio: a coral paper sweep, strobes with umbrellas and a beauty dish, a wind machine, apple boxes."""
    s, room, fx = setup()
    M = P.materials()
    strobes, fan = L.collection('Strobes'), L.collection('Wind machine')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Studio floor', (0.1, 0.1, 0.11), rough=0.5, coat=0.2), coll=room)
    L.wall('Studio wall', (0, 9.0, 3.0), (20, 6), L.mat('Studio wall', (0.06, 0.06, 0.065), rough=0.9), coll=room)
    paper = L.mat('Coral paper', (0.9, 0.38, 0.3), rough=0.9)
    # The sweep: a vertical sheet curving onto the floor.
    import bpy
    me = bpy.data.meshes.new('Sweep')
    verts, faces = [], []
    W_, R, H_ = 5.6, 0.9, 3.4
    prof = [(0.0, -1.6 - R)] + [(R - R * math.cos(t * math.pi / 2), -R + R * math.sin(t * math.pi / 2)) for t in [i / 8 for i in range(9)]] + [(H_, 0.0)]
    # prof entries are (z, dy) going from floor-front to the top of the wall.
    for i, (z, dy) in enumerate(prof):
        verts += [(-W_ / 2, dy, z), (W_ / 2, dy, z)]
        if i:
            a = 2 * (i - 1)
            faces.append((a, a + 1, a + 3, a + 2))
    me.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new('Sweep', me)
    ob.location = (-0.2, 8.0, 0.004)
    me.materials.append(paper)
    for p in me.polygons:
        p.use_smooth = True
    L.link(ob, room)
    L.cylinder('Paper roll', (-0.2, 8.0, 3.5), 0.12, 5.8, L.mat('Roll', (0.85, 0.36, 0.28), rough=0.9), rot=(0, math.radians(90), 0), coll=room)
    for x in (-3.2, 2.8):
        L.cylinder(f'Roll stand {x}', (x, 8.0, 1.8), 0.02, 3.6, M['black'], coll=room)
    # Apple boxes stacked by the sweep, a V-flat on the left.
    for k, (x, z) in enumerate(((-2.6, 0.1), (-2.6, 0.3), (-2.35, 0.1))):
        L.box(f'Apple box {k}', (x, 6.9, z), (0.5, 0.3, 0.2), M['oak'], coll=room)
    vf = L.box('V-flat', (-4.0, 7.2, 1.2), (1.2, 0.04, 2.4), M['white'], coll=room)
    vf.rotation_euler.z = 0.5
    scatter('Team', room, 2, (3.4, 4.6), (7.6, 8.4), poses=('stand', 'film'), seed=61, tint=(0.03, 0.03, 0.035))
    # Strobes either side.
    umbrella_strobe('Strobe L', -2.2, 5.6, M, strobes, turn=math.radians(20))
    umbrella_strobe('Strobe R', 2.4, 5.8, M, strobes, turn=math.radians(-20), beauty=True, height=2.4)
    # Wind machine on the floor, front right.
    L.box('Fan stand', (1.6, 4.9, 0.25), (0.5, 0.4, 0.5), M['black'], coll=fan)
    L.cylinder('Fan housing', (1.6, 4.85, 0.75), 0.36, 0.25, M['black'], rot=(math.radians(90), 0, math.radians(-20)), coll=fan)
    L.cylinder('Fan grille', (1.55, 4.72, 0.75), 0.33, 0.01, L.mat('Fan grille', (0.3, 0.3, 0.32), rough=0.4, metal=0.8), rot=(math.radians(90), 0, math.radians(-20)), coll=fan)
    L.area('Key', (0.5, 1.5, 3.0), (0, 6, 1.0), (1, 0.97, 0.94), 600, size=(3, 2), coll=room)
    L.area('Sweep wash', (0, 5.5, 3.6), (0, 8, 1.2), (1, 0.95, 0.9), 500, size=(5, 1), coll=room)
    return s, room, fx, [('Strobes', strobes), ('Wind machine', fan)]


ROOMS = {
    'events-arrival': events_arrival, 'events-press': events_press, 'events-table': events_table, 'events-afterparty': events_afterparty,
    'arena-wing': arena_wing, 'arena-dressing': arena_dressing, 'arena-crowd': arena_crowd, 'arena-soundcheck': arena_soundcheck,
    'backlot-soundstage': backlot_soundstage, 'backlot-trailer': backlot_trailer, 'backlot-craft': backlot_craft, 'backlot-photo': backlot_photo,
}

if __name__ == '__main__':
    which = sys.argv[1]
    samples = int(os.environ.get('SAMPLES', '64'))
    for name in (ROOMS if which == 'all' else which.split(',')):
        V.export(name, *ROOMS[name](), samples=samples)
