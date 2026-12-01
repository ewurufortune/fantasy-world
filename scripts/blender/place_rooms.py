"""Extra rooms for the place screens' action tiles, built and rendered in Blender (bpy 4.2+/5.x, Cycles).

  python scripts/blender/place_rooms.py <room> [--preview]      # one room
  python scripts/blender/place_rooms.py all                      # every room below

Each room writes a painted-room set to assets/scene/locations/<room>/ (Wall, Floor and one PNG per furniture layer)
and prints its layers as JSON (also saved to $WORK/<room>-layers.json) for src/location-assets.ts.
Rooms are named <venue>-<spot> so a venue's corners sort together: label-lobby, label-boardroom, club-bar...

The camera matches the painted rooms: eye level 1.35 m, 32 mm, horizon 500 px from the top. A character standing
on the default tile spot (feet at y = 1010 px) is 4.5 m from the camera, so the furniture a pose plays against
sits 4.5-6 m back, and back walls 7-8 m. A spot at depth d metres has feet at 500 + 2304 / d px and scale 4.52 / d.
Set PCT=40 for a quick low-resolution look; SAMPLES sets the render samples (default 96, denoised).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import velour_lib as L  # noqa: E402
import velour_rooms as V  # noqa: E402

WORK = V.WORK
FONT_BOLD = L.FONT
WARM = (1.0, 0.78, 0.58)
PEACH = (1.0, 0.55, 0.42)
PINK = V.PINK


# ---------------------------------------------------------------- textures drawn with PIL

def texture(name, w, h, draw):
    from PIL import Image, ImageDraw
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    draw(im, ImageDraw.Draw(im))
    path = os.path.join(WORK, f'tex-{name}.png')
    im.save(path)
    return path


def font(size):
    from PIL import ImageFont
    return ImageFont.truetype(FONT_BOLD, size)


def skyline(im, d, seed=4, dusk=False):
    """A night (or dusk) city through a window: gradient sky, tower blocks, lit windows."""
    w, h = im.size
    rng = random.Random(seed)
    top, bottom = ((40, 30, 80), (230, 120, 110)) if dusk else ((8, 10, 30), (52, 38, 86))
    for y in range(h):
        t = y / h
        d.line([(0, y), (w, y)], fill=tuple(int(a + (b - a) * t) for a, b in zip(top, bottom)) + (255,))
    x = 0
    while x < w:
        bw = rng.randint(50, 140)
        bh = rng.randint(int(h * .25), int(h * .8))
        shade = rng.randint(14, 30)
        d.rectangle([x, h - bh, x + bw, h], fill=(shade, shade, shade + 14, 255))
        for wy in range(h - bh + 10, h - 6, 16):
            for wx in range(x + 6, x + bw - 8, 13):
                if rng.random() < .38:
                    c = rng.choice([(255, 214, 140), (255, 236, 190), (180, 220, 255)])
                    d.rectangle([wx, wy, wx + 6, wy + 8], fill=c + (255,))
        x += bw + rng.randint(2, 12)


def rollout_board(im, d):
    """The marketing screen: a release rollout, week by week."""
    w, h = im.size
    d.rectangle([0, 0, w, h], fill=(18, 16, 30, 255))
    d.text((40, 30), 'RELEASE ROLLOUT', font=font(56), fill=(255, 140, 180, 255))
    cols = ['MON', 'TUE', 'WED', 'THU', 'FRI']
    items = [(0, 'TEASER', (255, 120, 170)), (2, 'PRE-SAVE', (120, 200, 255)), (4, 'SINGLE', (255, 200, 90)),
             (1, 'TIKTOK', (160, 120, 255)), (3, 'RADIO', (120, 230, 170)), (4, 'VIDEO', (255, 120, 170))]
    cw = (w - 80) // 5
    for i, c in enumerate(cols):
        d.text((40 + i * cw + 10, 120), c, font=font(34), fill=(200, 200, 220, 255))
        d.line([(40 + i * cw, 110), (40 + i * cw, h - 30)], fill=(60, 56, 90, 255), width=3)
    for k, (col, label, color) in enumerate(items):
        y = 190 + (k % 3) * 110
        d.rounded_rectangle([46 + col * cw, y, 40 + (col + 1) * cw - 10, y + 80], 14, fill=color + (255,))
        d.text((60 + col * cw, y + 20), label, font=font(30), fill=(20, 16, 30, 255))
    # a little chart line in the corner
    pts = [(w - 360 + i * 50, h - 60 - int(25 * i + 18 * math.sin(i))) for i in range(7)]
    d.line(pts, fill=(255, 200, 90, 255), width=8)


def record_mark(d, x, y, r, ink=(40, 22, 40, 255), accent=(236, 96, 140, 255)):
    """The label's mark: a record with a coloured centre (no name: names are per city)."""
    d.ellipse([x - r, y - r, x + r, y + r], fill=ink)
    for k in (0.8, 0.62):
        d.ellipse([x - r * k, y - r * k, x + r * k, y + r * k], outline=(90, 70, 90, 255), width=max(1, r // 18))
    d.ellipse([x - r * .36, y - r * .36, x + r * .36, y + r * .36], fill=accent)
    d.ellipse([x - r * .07, y - r * .07, x + r * .07, y + r * .07], fill=ink)


def press_wall(im, d):
    """A step-and-repeat: the label's record mark, tiled, with a gold star between."""
    w, h = im.size
    d.rectangle([0, 0, w, h], fill=(246, 240, 236, 255))
    for row, y in enumerate(range(70, h, 150)):
        for x in range(-75 if row % 2 else 75, w + 150, 300):
            record_mark(d, x, y, 46)
            cx = x + 150
            d.polygon([(cx + 22 * math.cos(math.pi / 2 + k * math.pi / 5) * (1 if k % 2 == 0 else .45), y - 22 * math.sin(math.pi / 2 + k * math.pi / 5) * (1 if k % 2 == 0 else .45)) for k in range(10)], fill=(214, 168, 70, 255))


def sticky_board(im, d):
    """A glass board with sticky notes and a marker plan."""
    w, h = im.size
    d.rounded_rectangle([0, 0, w - 1, h - 1], 18, fill=(242, 244, 246, 235), outline=(190, 196, 204, 255), width=6)
    rng = random.Random(9)
    colors = [(255, 220, 90), (255, 150, 190), (130, 210, 255), (150, 235, 160)]
    for i in range(14):
        x, y = 40 + (i % 5) * 150 + rng.randint(-10, 10), 60 + (i // 5) * 150 + rng.randint(-10, 10)
        d.rectangle([x, y, x + 110, y + 110], fill=rng.choice(colors) + (255,))
        for k in range(3):
            d.line([(x + 14, y + 26 + k * 24), (x + 14 + rng.randint(40, 80), y + 26 + k * 24)], fill=(60, 60, 70, 255), width=5)
    d.line([(800, 80), (980, 200), (860, 360)], fill=(220, 60, 90, 255), width=8)
    d.text((780, 400), 'LAUNCH!', font=font(54), fill=(220, 60, 90, 255))


def sleeve_art(im, d, seed):
    w, h = im.size
    rng = random.Random(seed)
    base = rng.choice([(255, 140, 110), (60, 40, 90), (240, 220, 200), (30, 30, 34), (120, 200, 230)])
    d.rectangle([0, 0, w, h], fill=base + (255,))
    for _ in range(4):
        c = tuple(rng.randint(40, 255) for _ in range(3)) + (255,)
        x, y, r = rng.randint(0, w), rng.randint(0, h), rng.randint(w // 8, w // 2)
        d.ellipse([x - r, y - r, x + r, y + r], fill=c)


def poster_art(im, d, seed, title):
    w, h = im.size
    sleeve_art(im, d, seed)
    d.rectangle([0, h - 90, w, h], fill=(20, 16, 24, 230))
    d.text((24, h - 76), title, font=font(48), fill=(255, 255, 255, 255))


# ---------------------------------------------------------------- shared pieces

def materials():
    return dict(
        walnut=L.mat('Walnut', (0.16, 0.07, 0.035), rough=0.35, coat=0.3),
        oak=L.mat('Oak', (0.42, 0.24, 0.12), rough=0.45),
        brass=L.mat('Brass', (0.95, 0.68, 0.32), rough=0.2, metal=1.0),
        chrome=L.mat('Chrome', (0.9, 0.9, 0.92), rough=0.08, metal=1.0),
        black=L.mat('Black', (0.015, 0.015, 0.018), rough=0.4),
        gloss=L.mat('Gloss black', (0.006, 0.006, 0.008), rough=0.12, coat=1.0),
        white=L.mat('White', (0.82, 0.8, 0.78), rough=0.5),
        gold=L.mat('Gold disc', (1.0, 0.72, 0.28), rough=0.32, metal=0.85),
        platinum=L.mat('Platinum disc', (0.85, 0.87, 0.9), rough=0.3, metal=0.85),
        leather=L.mat('Leather', (0.05, 0.025, 0.018), rough=0.38, coat=0.4),
        glass=L.mat('Glass', (0.95, 0.95, 1.0), rough=0.02, transmission=1.0, ior=1.5),
        green=L.mat('Leaf', (0.05, 0.22, 0.06), rough=0.55),
        pot=L.mat('Planter', (0.85, 0.82, 0.78), rough=0.4),
    )


def framed_record(name, x, y, z, M, coll, disc='gold', w=0.62, h=0.82):
    """A framed gold/platinum record with its plaque, hung on a wall at depth y."""
    L.box(name + ' frame', (x, y - 0.03, z), (w, 0.05, h), M['black'], bevel=0.01, coll=coll)
    L.box(name + ' mat', (x, y - 0.06, z), (w - 0.08, 0.01, h - 0.08), M['white'], coll=coll)
    L.cylinder(name + ' disc', (x, y - 0.075, z + 0.07), 0.22, 0.01, M[disc], rot=(math.radians(90), 0, 0), coll=coll)
    L.cylinder(name + ' label', (x, y - 0.082, z + 0.07), 0.07, 0.006, L.mat(name + ' label', (0.9, 0.35, 0.3), rough=0.4), rot=(math.radians(90), 0, 0), coll=coll)
    L.box(name + ' plaque', (x, y - 0.075, z - h / 2 + 0.11), (0.3, 0.01, 0.08), M['brass'], coll=coll)


def plant(name, x, y, M, coll, height=1.4, seed=1):
    rng = random.Random(seed)
    L.lathe(name + ' pot', [(0.0, 0.0), (0.2, 0.0), (0.26, 0.5), (0.0, 0.5)], (x, y, 0), M['pot'], coll=coll)
    for k in range(16):
        a = rng.uniform(0, 2 * math.pi)
        r = rng.uniform(0.05, 0.38)
        z = 0.55 + rng.uniform(0.1, height - 0.5)
        leaf = L.sphere(f'{name} leaf {k}', (x + r * math.cos(a), y + r * math.sin(a) * .6, z), 0.16, M['green'], coll=coll, ico=True, subdiv=2)
        leaf.scale = (1.0, 0.25, 1.8)
        leaf.rotation_euler = (rng.uniform(-.5, .5), rng.uniform(-.6, .6), a)


def floor_lamp(name, x, y, M, coll, color=WARM):
    L.cylinder(name + ' base', (x, y, 0.02), 0.18, 0.04, M['black'], coll=coll)
    L.cylinder(name + ' pole', (x, y, 0.8), 0.015, 1.6, M['brass'], coll=coll)
    L.lathe(name + ' shade', [(0.16, 0.0), (0.24, 0.32), (0.0, 0.32)], (x, y, 1.48), L.mat(name + ' shade', (1.0, 0.85, 0.65), rough=0.6, emit=color, strength=3), coll=coll)
    L.point(name + ' light', (x, y, 1.55), color, 80, radius=0.1, coll=coll)


def chair(name, x, y, M, coll, turn=0.0):
    """A low-back office chair on a star base."""
    o = []
    o.append(L.box(name + ' seat', (x, y, 0.5), (0.52, 0.5, 0.09), M['leather'], bevel=0.03, coll=coll))
    back = L.box(name + ' back', (x, y + 0.24, 0.85), (0.5, 0.08, 0.6), M['leather'], bevel=0.04, coll=coll)
    o.append(back)
    o.append(L.cylinder(name + ' post', (x, y, 0.27), 0.03, 0.42, M['chrome'], coll=coll))
    for k in range(5):
        a = 2 * math.pi * k / 5
        leg = L.box(f'{name} leg {k}', (x + 0.16 * math.cos(a), y + 0.16 * math.sin(a), 0.05), (0.32, 0.04, 0.03), M['chrome'], coll=coll)
        leg.rotation_euler = (0, 0, a)
    for ob in o:
        ob.rotation_euler = (0, 0, turn)


def guitar(name, x, y, z, M, coll, body=(0.6, 0.18, 0.08), lean=0.0):
    """A guitar hung flat on a wall (facing the camera)."""
    wood = L.mat(name + ' body', body, rough=0.2, coat=1.0)
    lower = L.cylinder(name + ' lower', (x, y, z), 0.2, 0.08, wood, rot=(math.radians(90), 0, 0), coll=coll)
    upper = L.cylinder(name + ' upper', (x, y, z + 0.25), 0.15, 0.08, wood, rot=(math.radians(90), 0, 0), coll=coll)
    hole = L.cylinder(name + ' hole', (x, y - 0.045, z + 0.14), 0.05, 0.005, M['black'], rot=(math.radians(90), 0, 0), coll=coll)
    neck = L.box(name + ' neck', (x, y - 0.02, z + 0.68), (0.06, 0.03, 0.62), M['walnut'], coll=coll)
    head = L.box(name + ' head', (x, y - 0.02, z + 1.04), (0.09, 0.03, 0.16), M['black'], coll=coll)
    hook = L.box(name + ' hanger', (x, y + 0.03, z + 0.98), (0.12, 0.04, 0.03), M['black'], coll=coll)
    for ob in (lower, upper, hole, neck, head):
        ob.rotation_euler.y = lean


def stool(name, x, y, M, coll, height=0.78):
    L.cylinder(name + ' seat', (x, y, height), 0.2, 0.06, M['leather'], coll=coll)
    L.cylinder(name + ' post', (x, y, height / 2), 0.025, height, M['chrome'], coll=coll)
    L.cylinder(name + ' ring', (x, y, 0.3), 0.17, 0.02, M['chrome'], coll=coll)
    L.cylinder(name + ' foot', (x, y, 0.015), 0.22, 0.03, M['chrome'], coll=coll)


def vinyl_stack(name, x, y, z, M, coll, n=6, seed=0):
    rng = random.Random(seed)
    for k in range(n):
        path = texture(f'sleeve-{seed}-{k}', 256, 256, lambda im, d, k=k: sleeve_art(im, d, seed * 31 + k))
        art = L.image_mat(f'{name} sleeve {k}', path, rough=0.5)
        sl = L.box(f'{name} {k}', (x + rng.uniform(-.015, .015), y + rng.uniform(-.015, .015), z + 0.006 + k * 0.009), (0.31, 0.31, 0.008), art, coll=coll)
        sl.rotation_euler.z = rng.uniform(-.12, .12)


def standing_sleeves(name, x, y, z, M, coll, n=3, seed=0):
    """Records stood up on a little rack, sleeves facing out."""
    for k in range(n):
        path = texture(f'standing-{seed}-{k}', 256, 256, lambda im, d, k=k: sleeve_art(im, d, seed * 17 + k + 5))
        art = L.image_mat(f'{name} {k}', path, rough=0.5)
        L.wall(f'{name} {k}', (x + (k - (n - 1) / 2) * 0.34, y, z + 0.16), (0.31, 0.31), art, coll=coll)
        L.box(f'{name} stand {k}', (x + (k - (n - 1) / 2) * 0.34, y + 0.06, z + 0.08), (0.04, 0.12, 0.16), M['black'], coll=coll)


def ceiling(name, y0, y1, color, coll, z=3.2, width=16):
    L.box(name, (0, (y0 + y1) / 2, z), (width, y1 - y0, 0.1), L.mat(name, color, rough=0.8), coll=coll)


def pendant(name, x, y, z, M, coll, color=WARM, power=60):
    L.cylinder(name + ' cord', (x, y, z + 0.6), 0.005, 1.2, M['black'], coll=coll)
    L.sphere(name + ' globe', (x, y, z), 0.15, L.mat(name + ' globe', (1, 0.95, 0.85), rough=0.3, emit=color, strength=5), coll=coll)
    L.point(name + ' light', (x, y, z - 0.05), color, power, radius=0.12, coll=coll)


def setup(lens=32):
    s = L.reset()
    L.camera(height=1.35, lens=lens, horizon_px=500)
    s.world.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.02, 0.025, 1)
    s.world.node_tree.nodes['Background'].inputs[1].default_value = 0.3
    return s, L.collection('Room'), L.collection('Haze')


# ================================================================ The record label

def label_lobby():
    """Reception: a gold-record wall, the reception desk, a signing table stacked with vinyl."""
    s, room, fx = setup()
    M = materials()
    desk, table = L.collection('Reception desk'), L.collection('Signing table')
    plaster = L.mat('Blush plaster', (0.62, 0.36, 0.3), rough=0.85)
    L.plane('Lobby floor', (0, 6, 0), (30, 14), L.marble('Cream marble', base=(0.62, 0.56, 0.5), vein=(0.42, 0.36, 0.33), rough=0.12), coll=room)
    BW = 8.0
    L.wall('Back wall', (0, BW, 2.0), (16, 4.4), plaster, coll=room)
    L.box('Wainscot', (0, BW - 0.03, 0.5), (16, 0.04, 1.0), M['walnut'], coll=room)
    L.box('Wainscot rail', (0, BW - 0.06, 1.01), (16, 0.05, 0.04), M['brass'], coll=room)
    # Walnut slat feature wall behind reception (right).
    for k in range(18):
        L.box(f'Slat {k}', (2.0 + k * 0.17, BW - 0.08, 2.0), (0.09, 0.08, 4.0), M['walnut'], coll=room)
    # The record wall: two rows of gold and platinum, left of centre.
    for r, z in enumerate((2.55, 1.6)):
        for c in range(4):
            framed_record(f'Record {r}{c}', -3.6 + c * 0.85, BW, z, M, room, disc='platinum' if (r + c) % 3 == 0 else 'gold')
    # The label's name over reception is written by the app in the city's own name (src/location-signs.tsx):
    # leave the slats above the desk clear for it.
    ceiling('Ceiling', 3, 9, (0.5, 0.45, 0.42), room)
    for k, x in enumerate((-3.0, -0.6, 1.8, 4.2)):
        pendant(f'Pendant {k}', x, 6.6, 2.85, M, room, power=40)
    # Reception desk (right): walnut front, marble top, brass kick.
    L.box('Desk front', (3.4, 6.4, 0.55), (2.6, 0.7, 1.1), M['walnut'], bevel=0.02, coll=desk)
    L.box('Desk top', (3.4, 6.35, 1.12), (2.75, 0.85, 0.05), L.marble('Desk marble', base=(0.8, 0.77, 0.74), vein=(0.5, 0.45, 0.42), rough=0.1), coll=desk)
    L.box('Desk kick', (3.4, 6.04, 0.04), (2.6, 0.04, 0.08), M['brass'], coll=desk)
    L.box('Desk monitor', (3.9, 6.55, 1.38), (0.5, 0.03, 0.32), M['gloss'], coll=desk)
    L.cylinder('Desk vase', (2.6, 6.3, 1.25), 0.06, 0.22, M['glass'], coll=desk)
    # Signing table (left of the spot): black cloth, stacks of records, three stood up, a pen pot.
    cloth = L.mat('Table cloth', (0.03, 0.02, 0.03), rough=0.9, sheen=0.6)
    L.box('Table top', (-1.9, 5.0, 0.76), (1.4, 0.7, 0.04), cloth, coll=table)
    L.box('Table skirt', (-1.9, 4.66, 0.4), (1.4, 0.02, 0.74), cloth, coll=table)
    vinyl_stack('Stack A', -2.3, 5.0, 0.78, M, table, n=8, seed=1)
    vinyl_stack('Stack B', -1.9, 4.95, 0.78, M, table, n=5, seed=2)
    standing_sleeves('Display', -1.45, 5.2, 0.78, M, table, n=3, seed=3)
    L.cylinder('Pen pot', (-2.55, 4.85, 0.85), 0.04, 0.14, M['brass'], coll=table)
    for k in range(3):
        L.cylinder(f'Sharpie {k}', (-2.55 + (k - 1) * 0.015, 4.85, 0.97), 0.008, 0.14, M['black'], coll=table)
    plant('Plant', -3.3, 6.6, M, room, height=1.7, seed=4)
    # Light: warm key from the front, soft fill, a wash on the record wall.
    L.area('Key', (1.5, 1.0, 3.0), (0, 6, 1.0), WARM, 450, size=(3, 2), coll=room)
    L.area('Fill', (-3.5, 2.0, 2.4), (-1.5, 6, 1.0), (0.9, 0.85, 1.0), 150, size=(2, 2), coll=room)
    L.area('Wall wash', (-2.4, 6.5, 3.1), (-2.4, 8, 1.8), WARM, 260, size=(4, 0.3), coll=room)
    return s, room, fx, [('Reception desk', desk), ('Signing table', table)]


def label_boardroom():
    """Marketing: a long table, the rollout on the big screen, a sticky-note board, the city at night."""
    s, room, fx = setup()
    M = materials()
    table, chairs = L.collection('Boardroom table'), L.collection('Boardroom chairs')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Charcoal carpet', (0.05, 0.045, 0.05), rough=0.95), coll=room)
    BW = 7.6
    L.wall('Back wall', (-4.0, BW, 2.0), (9, 4.4), L.mat('Walnut panel', (0.13, 0.06, 0.03), rough=0.4, coat=0.2), coll=room)
    for k in range(9):
        L.box(f'Panel seam {k}', (-8.0 + k * 1.0, BW - 0.02, 2.0), (0.015, 0.02, 4.4), M['black'], coll=room)
    # Window wall on the right: the city at night.
    sky = texture('boardroom-sky', 1400, 700, lambda im, d: skyline(im, d, seed=7))
    L.wall('City', (3.6, BW + 2.5, 1.9), (9.5, 4.75), L.image_mat('City view', sky, emit_strength=1.2, rough=1), coll=room)
    for k in range(5):
        L.box(f'Mullion {k}', (0.5 + k * 1.6, BW, 1.9), (0.06, 0.08, 4.2), M['black'], coll=room)
    L.box('Window sill', (3.6, BW, 0.25), (7.0, 0.1, 0.5), M['black'], coll=room)
    L.box('Window head', (3.6, BW, 3.3), (7.0, 0.1, 0.4), M['black'], coll=room)
    # The big screen with the rollout, and the sticky-note board.
    board = texture('rollout', 1280, 720, rollout_board)
    L.box('Screen bezel', (-2.4, BW - 0.05, 1.95), (2.3, 0.06, 1.35), M['gloss'], coll=room)
    L.wall('Screen', (-2.4, BW - 0.09, 1.95), (2.2, 1.24), L.image_mat('Rollout screen', board, emit_strength=1.6, rough=0.2), coll=room)
    notes = texture('sticky-board', 1100, 520, sticky_board)
    L.wall('Sticky board', (-5.2, BW - 0.06, 1.75), (2.1, 1.0), L.image_mat('Sticky notes', notes, rough=0.3), coll=room)
    ceiling('Ceiling', 3, 9, (0.12, 0.11, 0.11), room)
    L.box('Light slot', (0, 5.8, 3.14), (6.0, 0.12, 0.02), L.emission('Slot', WARM, 8), coll=room)
    # Table across the room behind the standing spot, chairs on the far side.
    L.box('Table top', (0, 5.9, 0.75), (5.2, 1.2, 0.06), L.mat('Table walnut', (0.12, 0.055, 0.03), rough=0.18, coat=0.6), bevel=0.02, coll=table)
    for x in (-1.9, 1.9):
        L.box('Table leg', (x, 5.9, 0.37), (0.12, 0.9, 0.72), M['black'], coll=table)
    for k, x in enumerate((-1.6, -0.3, 1.0)):
        L.box(f'Laptop {k}', (x, 5.75, 0.79), (0.36, 0.25, 0.015), M['chrome'], coll=table)
        lid = L.box(f'Laptop lid {k}', (x, 5.87, 0.92), (0.36, 0.015, 0.25), M['chrome'], coll=table)
    for k in range(4):
        L.cylinder(f'Glass {k}', (-2.1 + k * 1.3, 5.6, 0.84), 0.035, 0.13, M['glass'], coll=table)
    for k, x in enumerate((-1.95, -0.65, 0.65, 1.95)):
        chair(f'Chair {k}', x, 6.75, M, chairs)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 800, size=(3, 2), coll=room)
    L.area('Screen glow', (-2.4, 6.6, 1.9), (-1, 4, 1.2), (0.9, 0.6, 1.0), 80, size=(2, 1), coll=room)
    L.area('Window fill', (3.5, 7.0, 2.0), (0, 4, 1.0), (0.55, 0.6, 1.0), 120, size=(5, 2), coll=room)
    return s, room, fx, [('Boardroom table', table), ('Boardroom chairs', chairs)]


def label_press():
    """Media training: a step-and-repeat wall, softboxes, a podium of mics and the camera."""
    s, room, fx = setup()
    M = materials()
    podium, lights, cam = L.collection('Press podium'), L.collection('Softboxes'), L.collection('Press camera')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Studio floor', (0.07, 0.065, 0.07), rough=0.6, coat=0.2), coll=room)
    L.wall('Room wall', (0, 8.0, 2.0), (16, 4.4), L.mat('Grey wall', (0.05, 0.05, 0.06), rough=0.9), coll=room)
    wall = texture('press-wall', 1500, 750, press_wall)
    L.wall('Step and repeat', (0, 6.6, 1.4), (4.6, 2.3), L.image_mat('Press wall', wall, rough=0.6), coll=room)
    for x in (-2.33, 2.33):
        L.cylinder('Banner pole', (x, 6.6, 1.3), 0.02, 2.6, M['black'], coll=room)
        L.cylinder('Banner foot', (x, 6.6, 0.01), 0.25, 0.02, M['black'], coll=room)
    L.box('Banner bar', (0, 6.6, 2.57), (4.7, 0.03, 0.03), M['black'], coll=room)
    # Podium with a cluster of press mics, just in front of where you stand.
    L.box('Podium', (0, 4.15, 0.55), (0.7, 0.45, 1.1), L.mat('Podium', (0.9, 0.88, 0.86), rough=0.3, coat=0.4), bevel=0.02, coll=podium)
    L.box('Podium top', (0, 4.1, 1.12), (0.78, 0.55, 0.04), M['walnut'], coll=podium)
    logo = texture('podium-mark', 300, 300, lambda im, d: record_mark(d, 150, 150, 120))
    L.wall('Podium logo', (0, 3.92, 0.75), (0.28, 0.28), L.image_mat('Podium logo', logo, rough=0.4), coll=podium)
    mic_colors = [(0.8, 0.1, 0.15), (0.1, 0.3, 0.8), (0.95, 0.75, 0.1), (0.1, 0.6, 0.3), (0.9, 0.9, 0.9)]
    for k, c in enumerate(mic_colors):
        a = (k - 2) * 0.22
        stem = L.cylinder(f'Mic stem {k}', (math.sin(a) * 0.1, 4.0, 1.25), 0.008, 0.22, M['black'], coll=podium)
        stem.rotation_euler = (math.radians(-18), a, 0)
        L.cylinder(f'Mic flag {k}', (math.sin(a) * 0.16, 3.97, 1.37), 0.045, 0.08, L.mat(f'Flag {k}', c, rough=0.4), verts=4, coll=podium)
        L.sphere(f'Mic head {k}', (math.sin(a) * 0.18, 3.95, 1.43), 0.035, M['black'], coll=podium)
    # Softboxes either side.
    for k, x in enumerate((-2.9, 2.9)):
        L.cylinder(f'Stand {k}', (x, 5.3, 0.9), 0.02, 1.8, M['black'], coll=lights)
        for j in range(3):
            a = 2 * math.pi * j / 3
            leg = L.box(f'Stand leg {k}{j}', (x + 0.2 * math.cos(a), 5.3 + 0.2 * math.sin(a), 0.12), (0.4, 0.025, 0.025), M['black'], coll=lights)
            leg.rotation_euler = (0, math.radians(30), a)
        box = L.box(f'Softbox {k}', (x, 5.3, 2.0), (0.9, 0.35, 0.7), M['black'], coll=lights)
        box.rotation_euler.z = math.radians(-25 if x > 0 else 25)
        face = L.box(f'Softbox face {k}', (x * 0.97, 5.12, 2.0), (0.84, 0.02, 0.64), L.emission(f'Diffuser {k}', (1, 0.97, 0.92), 3), coll=lights)
        face.rotation_euler.z = box.rotation_euler.z
    # The camera on its tripod, front right (drawn over you when a tile wants the camera in shot).
    L.box('Camera body', (1.55, 3.0, 1.45), (0.22, 0.42, 0.24), M['black'], bevel=0.02, coll=cam)
    L.cylinder('Camera lens', (1.55, 3.28, 1.45), 0.08, 0.2, M['gloss'], rot=(math.radians(90), 0, 0), coll=cam)
    L.box('Camera handle', (1.55, 2.95, 1.62), (0.05, 0.3, 0.05), M['black'], coll=cam)
    L.box('Viewfinder', (1.42, 2.82, 1.5), (0.1, 0.1, 0.12), M['black'], coll=cam)
    L.sphere('Tally', (1.55, 3.2, 1.59), 0.015, L.emission('Tally light', (1, 0.05, 0.05), 20), coll=cam)
    for j in range(3):
        a = 2 * math.pi * j / 3 + 0.4
        leg = L.cylinder(f'Tripod {j}', (1.55 + 0.22 * math.cos(a), 3.0 + 0.22 * math.sin(a), 0.68), 0.015, 1.45, M['black'], coll=cam)
        leg.rotation_euler = (0.3 * math.sin(a), -0.3 * math.cos(a), 0)
    L.area('Key L', (-2.6, 4.6, 2.3), (0, 4.5, 1.4), (1, 0.97, 0.92), 220, size=(1, 1), coll=room)
    L.area('Key R', (2.6, 4.6, 2.3), (0, 4.5, 1.4), (1, 0.97, 0.92), 180, size=(1, 1), coll=room)
    L.area('Front', (0, 1.0, 2.8), (0, 6, 1.2), (1, 0.95, 0.9), 220, size=(3, 2), coll=room)
    return s, room, fx, [('Press podium', podium), ('Softboxes', lights), ('Press camera', cam)]


# ================================================================ Starlight Studios

def studio_live():
    """The live room: guitars on the wall, an upright piano, a condenser mic and an amp, warm string lights."""
    s, room, fx = setup()
    M = materials()
    piano, mic, amp, rug = L.collection('Upright piano'), L.collection('Live room mic'), L.collection('Guitar amp'), L.collection('Rug')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Studio oak floor', (0.3, 0.17, 0.08), rough=0.35, coat=0.3), coll=room)
    BW = 7.8
    L.wall('Back wall', (0, BW, 2.0), (16, 4.4), L.mat('Warm grey', (0.09, 0.07, 0.065), rough=0.9), coll=room)
    # Wooden diffuser blocks behind the spot.
    rng = random.Random(3)
    for i in range(14):
        for j in range(8):
            d = rng.choice((0.04, 0.08, 0.12))
            L.box(f'Diffuser {i}{j}', (-1.3 + i * 0.19, BW - d / 2, 1.2 + j * 0.19), (0.17, d, 0.17), M['oak'], coll=room)
    for k, (x, c) in enumerate(((-3.2, (0.6, 0.18, 0.08)), (-2.6, (0.05, 0.05, 0.06)), (-2.0, (0.75, 0.55, 0.3)), (2.6, (0.12, 0.25, 0.55)), (3.2, (0.6, 0.1, 0.1)))):
        guitar(f'Guitar {k}', x, BW - 0.06, 1.25, M, room, body=c)
    # String lights across the top.
    for k in range(26):
        x = -6 + k * 0.48
        z = 3.0 - 0.18 * math.sin(math.pi * ((k % 9) / 8))
        L.sphere(f'Bulb {k}', (x, BW - 0.3, z), 0.03, L.emission(f'Bulb {k}', WARM, 14), coll=room)
    ceiling('Ceiling', 3, 9, (0.08, 0.07, 0.065), room, z=3.3)
    # Rug under the spot.
    L.plane('Rug', (0.2, 5.0, 0.005), (3.4, 2.2), L.mat('Rug', (0.45, 0.12, 0.08), rough=0.95, sheen=0.5), coll=rug)
    L.plane('Rug border', (0.2, 5.0, 0.003), (3.6, 2.4), L.mat('Rug border', (0.85, 0.65, 0.35), rough=0.95), coll=rug)
    # Upright piano, left, keys facing the camera.
    L.box('Piano body', (-2.5, 5.7, 0.65), (1.5, 0.6, 1.3), M['gloss'], bevel=0.02, coll=piano)
    L.box('Piano keybed', (-2.5, 5.32, 0.74), (1.42, 0.26, 0.06), M['gloss'], coll=piano)
    L.box('Piano keys', (-2.5, 5.27, 0.78), (1.32, 0.16, 0.02), M['white'], coll=piano)
    for k in range(30):
        if k % 7 in (2, 6):
            continue
        L.box(f'Black key {k}', (-3.12 + k * 0.043, 5.3, 0.8), (0.022, 0.1, 0.02), M['black'], coll=piano)
    L.box('Piano music desk', (-2.5, 5.4, 1.0), (0.9, 0.04, 0.28), M['gloss'], coll=piano)
    sheet = texture('sheet', 300, 400, lambda im, d: (d.rectangle([0, 0, 300, 400], fill=(245, 240, 228, 255)), [d.line([(20, 40 + i * 40 + k * 6), (280, 40 + i * 40 + k * 6)], fill=(60, 60, 60, 255), width=2) for i in range(8) for k in range(5)]))
    L.wall('Sheet music', (-2.5, 5.37, 1.04), (0.24, 0.3), L.image_mat('Sheet', sheet, rough=0.6), coll=piano)
    L.box('Piano bench', (-2.5, 4.95, 0.45), (0.9, 0.35, 0.06), M['leather'], coll=piano)
    for x in (-2.9, -2.1):
        L.box('Bench leg', (x, 4.95, 0.22), (0.05, 0.3, 0.44), M['gloss'], coll=piano)
    # Condenser mic with a pop filter, right of the spot.
    L.cylinder('Mic stand', (1.15, 4.6, 0.75), 0.015, 1.5, M['black'], coll=mic)
    L.cylinder('Mic base', (1.15, 4.6, 0.01), 0.2, 0.02, M['black'], coll=mic)
    L.cylinder('Mic body', (1.15, 4.6, 1.62), 0.045, 0.22, M['chrome'], coll=mic)
    L.sphere('Mic grille', (1.15, 4.6, 1.75), 0.05, L.mat('Grille', (0.4, 0.4, 0.42), rough=0.3, metal=1.0), coll=mic)
    L.cylinder('Pop filter', (1.0, 4.5, 1.72), 0.1, 0.005, L.mat('Pop mesh', (0.02, 0.02, 0.02), rough=0.8, alpha=0.6), rot=(math.radians(90), 0, math.radians(30)), coll=mic)
    # Amp, right.
    L.box('Amp', (2.55, 5.5, 0.42), (0.75, 0.38, 0.84), M['black'], bevel=0.02, coll=amp)
    L.box('Amp grille', (2.55, 5.3, 0.36), (0.66, 0.02, 0.6), L.mat('Amp cloth', (0.25, 0.2, 0.14), rough=0.95), coll=amp)
    L.box('Amp panel', (2.55, 5.3, 0.76), (0.66, 0.02, 0.12), M['chrome'], coll=amp)
    floor_lamp('Lamp', 3.6, 6.2, M, amp)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 500, size=(3, 2), coll=room)
    L.area('Fill', (-3.0, 3.0, 2.5), (-2, 6, 1.0), (0.85, 0.85, 1.0), 140, size=(2, 2), coll=room)
    L.area('Wall wash', (0, 6.6, 3.2), (0, 7.8, 1.6), WARM, 220, size=(6, 0.3), coll=room)
    return s, room, fx, [('Upright piano', piano), ('Live room mic', mic), ('Guitar amp', amp), ('Rug', rug)]


def studio_lounge():
    """The lounge: a leather sofa, platinum records, a neon sign, a fridge of drinks."""
    s, room, fx = setup()
    M = materials()
    sofa, table, bar = L.collection('Lounge sofa'), L.collection('Lounge table'), L.collection('Drinks fridge')
    L.plane('Floor', (0, 6, 0), (30, 14), L.mat('Concrete', (0.22, 0.21, 0.2), rough=0.5, coat=0.2), coll=room)
    BW = 7.8
    L.wall('Back wall', (0, BW, 2.0), (16, 4.4), L.mat('Navy wall', (0.03, 0.04, 0.08), rough=0.85), coll=room)
    # The studio's name (left, above the sofa) is written by the app in the city's own name.
    for k in range(3):
        framed_record(f'Platinum {k}', 1.3 + k * 0.85, BW, 1.95, M, room, disc='platinum')
    for k, t in enumerate(('NIGHT DRIVE', 'GOLDEN')):
        art = texture(f'lounge-poster-{k}', 400, 560, lambda im, d, k=k, t=t: poster_art(im, d, 40 + k, t))
        L.box(f'Poster frame {k}', (-5.0 + k * 1.1, BW - 0.03, 1.85), (0.82, 0.04, 1.12), M['black'], coll=room)
        L.wall(f'Poster {k}', (-5.0 + k * 1.1, BW - 0.06, 1.85), (0.74, 1.04), L.image_mat(f'Poster {k}', art, rough=0.4), coll=room)
    ceiling('Ceiling', 3, 9, (0.05, 0.05, 0.06), room)
    for k, x in enumerate((-2.5, 0.5)):
        pendant(f'Pendant {k}', x, 6.4, 2.6, M, room, power=50)
    # Sofa against the back, left of centre.
    L.box('Sofa base', (-1.6, 6.6, 0.28), (2.6, 0.95, 0.42), M['leather'], bevel=0.05, coll=sofa)
    L.box('Sofa back', (-1.6, 7.05, 0.72), (2.6, 0.25, 0.7), M['leather'], bevel=0.06, coll=sofa)
    for x in (-2.95, -0.25):
        L.box('Sofa arm', (x, 6.6, 0.55), (0.22, 0.95, 0.55), M['leather'], bevel=0.06, coll=sofa)
    for k, x in enumerate((-2.25, -1.6, -0.95)):
        L.box(f'Cushion {k}', (x, 6.45, 0.55), (0.6, 0.6, 0.14), M['leather'], bevel=0.05, coll=sofa)
    pillow = L.box('Pillow', (-2.5, 6.85, 0.75), (0.45, 0.14, 0.4), L.mat('Pillow', (0.75, 0.35, 0.2), rough=0.9, sheen=0.5), bevel=0.06, coll=sofa)
    pillow.rotation_euler.y = 0.2
    # Coffee table with a few things on it.
    L.box('Table top', (-1.4, 5.6, 0.4), (1.4, 0.65, 0.05), M['walnut'], bevel=0.01, coll=table)
    for x in (-2.0, -0.8):
        L.box('Table leg', (x, 5.6, 0.19), (0.05, 0.55, 0.38), M['brass'], coll=table)
    vinyl_stack('Table vinyl', -1.8, 5.6, 0.425, M, table, n=3, seed=8)
    L.cylinder('Headphones', (-0.95, 5.55, 0.46), 0.1, 0.03, M['black'], coll=table)
    # Drinks fridge on the right, glowing.
    L.box('Fridge', (3.2, 6.9, 0.9), (0.75, 0.6, 1.8), M['gloss'], bevel=0.02, coll=bar)
    L.box('Fridge glass', (3.2, 6.59, 0.95), (0.62, 0.02, 1.55), L.emission('Fridge glow', (0.6, 0.85, 1.0), 2.5), coll=bar)
    for r in range(4):
        for c in range(5):
            col = [(0.9, 0.3, 0.2), (0.2, 0.7, 0.3), (0.95, 0.85, 0.2), (0.2, 0.4, 0.9)][r]
            L.cylinder(f'Can {r}{c}', (2.98 + c * 0.11, 6.56, 0.35 + r * 0.38), 0.035, 0.12, L.mat(f'Can {r}', col, rough=0.3, metal=0.6), coll=bar)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), WARM, 650, size=(3, 2), coll=room)
    L.area('Blue fill', (3.0, 4.0, 2.0), (0, 6, 1.0), (0.5, 0.65, 1.0), 200, size=(2, 2), coll=room)
    return s, room, fx, [('Lounge sofa', sofa), ('Lounge table', table), ('Drinks fridge', bar)]


# ================================================================ Velour (the club)

def club_bar():
    """Velour's bar: backlit bottle shelves, a marble bar top, stools out front."""
    s, room, fx = setup()
    M = materials()
    bar, stools = L.collection('Bar counter'), L.collection('Bar stools')
    L.plane('Floor', (0, 6, 0), (30, 14), L.marble('Black marble'), coll=room)
    BW = 7.6
    L.wall('Back wall', (0, BW, 2.0), (16, 4.4), L.tufted_velvet('Bar velvet', (0.05, 0.008, 0.035), scale=0.4), coll=room)
    # Shelves of bottles, lit from behind.
    L.wall('Shelf glow', (0, BW - 0.05, 1.95), (7.0, 1.9), L.emission('Shelf back', (0.9, 0.25, 0.55), 0.55), coll=room)
    rng = random.Random(5)
    bottle_colors = [(0.1, 0.35, 0.12), (0.45, 0.2, 0.05), (0.7, 0.7, 0.75), (0.5, 0.05, 0.1), (0.85, 0.6, 0.15)]
    for r, z in enumerate((1.15, 1.75, 2.35)):
        L.box(f'Shelf {r}', (0, BW - 0.2, z), (7.0, 0.3, 0.03), M['glass'], coll=room)
        x = -3.4
        while x < 3.4:
            c = rng.choice(bottle_colors)
            h = rng.uniform(0.26, 0.38)
            L.lathe(f'Bottle {r} {x:.2f}', [(0.0, 0.0), (0.045, 0.0), (0.045, h * .62), (0.016, h * .82), (0.014, h), (0.0, h)], (x, BW - 0.2, z + 0.015), L.mat(f'Bottle glass {r} {x:.2f}', c, rough=0.06, transmission=0.7, ior=1.5), coll=room, steps=20)
            x += rng.uniform(0.11, 0.16)
    # The club's name above the shelves is written by the app in the city's own name.
    ceiling('Ceiling', 3, 9, (0.015, 0.01, 0.012), room, z=3.4)
    # The bar: dark lacquer front with an LED strip, marble top, behind the standing spot.
    L.box('Bar front', (0, 5.9, 0.53), (6.2, 0.6, 1.06), L.channel_velvet('Bar front velvet', (0.28, 0.02, 0.11), width=0.18), coll=bar)
    L.box('Bar top', (0, 5.85, 1.08), (6.4, 0.8, 0.06), L.marble('Bar marble', base=(0.75, 0.72, 0.7), vein=(0.3, 0.28, 0.3), rough=0.08), coll=bar)
    L.box('Bar LED', (0, 5.58, 0.06), (6.2, 0.03, 0.03), L.emission('Bar LED', V.HOT, 10), coll=bar)
    L.box('Bar rail', (0, 5.55, 0.25), (6.2, 0.04, 0.04), M['brass'], coll=bar)
    for k, x in enumerate((-2.4, -1.6, 1.5, 2.5)):
        L.lathe(f'Coupe {k}', [(0.0, 0.0), (0.04, 0.0), (0.006, 0.01), (0.006, 0.09), (0.05, 0.12), (0.055, 0.15), (0.0, 0.11)], (x, 5.8, 1.11), M['glass'], coll=bar)
    for k, x in enumerate((-2.7, -1.6, 1.6, 2.7)):
        stool(f'Stool {k}', x, 5.25, M, stools)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (1.0, 0.75, 0.85), 600, size=(3, 2), coll=room)
    L.spot('Pink rim', (-3.5, 4.0, 3.2), (0, 4.5, 1.2), PINK, 600, size_deg=40, blend=0.9, coll=room, volume=False)
    L.area('Bar wash', (0, 5.0, 3.2), (0, 5.9, 1.0), WARM, 200, size=(5, 0.4), coll=room)
    return s, room, fx, [('Bar counter', bar), ('Bar stools', stools)]


def club_door():
    """Outside Velour: the brick front, the neon over the door, a velvet rope and the wet street."""
    s, room, fx = setup()
    M = materials()
    rope, lamp = L.collection('Velvet rope'), L.collection('Street lamp')
    m = L.mat('Wet street', (0.02, 0.02, 0.025), rough=0.12, coat=0.6)
    L.plane('Street', (0, 6, 0), (30, 14), m, coll=room)
    L.box('Kerb', (0, 6.6, 0.07), (30, 0.3, 0.14), L.mat('Kerb', (0.18, 0.17, 0.17), rough=0.8), coll=room)
    L.box('Pavement', (0, 7.3, 0.07), (30, 1.4, 0.14), L.mat('Pavement', (0.1, 0.1, 0.11), rough=0.6, coat=0.3), coll=room)
    BW = 8.0
    brick = L.mat('Brick', (0.3, 0.1, 0.07), rough=0.85)
    n, l, p = L.nodes(brick)
    br = n.new('ShaderNodeTexBrick')
    br.inputs['Color1'].default_value = (0.32, 0.1, 0.07, 1)
    br.inputs['Color2'].default_value = (0.22, 0.07, 0.05, 1)
    br.inputs['Mortar'].default_value = (0.08, 0.07, 0.07, 1)
    br.inputs['Scale'].default_value = 9.0
    tc = n.new('ShaderNodeTexCoord')
    l.new(tc.outputs['Object'], br.inputs['Vector'])
    l.new(br.outputs['Color'], p.inputs['Base Color'])
    L.wall('Brick front', (0, BW, 2.4), (16, 5.0), brick, coll=room)
    # The door: black lacquer double doors with brass pulls, an awning above.
    L.box('Door frame', (0.0, BW - 0.05, 1.3), (2.0, 0.1, 2.6), M['brass'], coll=room)
    L.box('Door', (0.0, BW - 0.1, 1.27), (1.86, 0.06, 2.5), M['gloss'], coll=room)
    for x in (-0.12, 0.12):
        L.box('Pull', (x, BW - 0.16, 1.2), (0.03, 0.04, 0.6), M['brass'], coll=room)
    for x in (-0.47, 0.47):
        L.cylinder('Porthole', (x, BW - 0.14, 1.75), 0.18, 0.02, M['brass'], rot=(math.radians(90), 0, 0), coll=room)
        L.cylinder('Porthole glass', (x, BW - 0.155, 1.75), 0.15, 0.02, L.emission('Porthole glow', (1.0, 0.35, 0.7), 1.5), rot=(math.radians(90), 0, 0), coll=room)
        L.box('Door panel', (x, BW - 0.135, 0.65), (0.6, 0.02, 0.8), M['black'], coll=room)
    L.box('Door split', (0, BW - 0.14, 1.27), (0.02, 0.02, 2.5), M['brass'], coll=room)
    L.box('Awning', (0.0, BW - 0.5, 2.95), (2.6, 1.0, 0.06), L.mat('Awning', (0.25, 0.02, 0.1), rough=0.6, sheen=0.6), coll=room)
    # The club's name above the awning is written by the app in the city's own name.
    for x in (-3.3, 3.3):
        L.box('Window', (x, BW - 0.04, 1.7), (1.6, 0.04, 1.6), L.mat('Window glass', (0.03, 0.01, 0.03), rough=0.05, emit=(0.9, 0.3, 0.6), strength=0.35), coll=room)
        L.box('Window frame', (x, BW - 0.03, 1.7), (1.7, 0.03, 1.7), M['black'], coll=room)
        L.box('Mullion v', (x, BW - 0.07, 1.7), (0.05, 0.03, 1.6), M['black'], coll=room)
        L.box('Mullion h', (x, BW - 0.07, 1.95), (1.6, 0.03, 0.05), M['black'], coll=room)
        L.box('Planter box', (x, BW - 0.3, 0.45), (1.5, 0.4, 0.35), M['black'], coll=room)
        for k in range(7):
            L.sphere(f'Hedge {x} {k}', (x - 0.6 + k * 0.2, BW - 0.3, 0.7), 0.16, M['green'], coll=room, ico=True, subdiv=2)
    L.wall('Night sky', (0, 18, 6), (40, 8), L.emission('Night', (0.02, 0.02, 0.05), 1), coll=room)
    # Velvet rope across the pavement, behind the standing spot.
    posts = [-2.4, -1.2, 1.2, 2.4]
    ry = 6.4
    rv = L.mat('Rope velvet', (0.5, 0.02, 0.08), rough=0.6, sheen=1.0)
    for x in posts:
        L.lathe('Stanchion', [(0.0, 0.0), (0.17, 0.0), (0.17, 0.03), (0.05, 0.06), (0.025, 0.08), (0.025, 0.88), (0.04, 0.9), (0.055, 0.95), (0.04, 1.0), (0.0, 1.01)], (x, ry, 0.14), M['brass'], coll=rope)
    for a, b in ((-2.4, -1.2), (1.2, 2.4)):
        L.rope('Rope', (a + 0.05, ry, 1.04), (b - 0.05, ry, 1.04), 0.22, 0.028, rv, coll=rope)
    # A street lamp on the right.
    L.cylinder('Lamp post', (3.7, 6.9, 2.0), 0.06, 4.0, M['black'], coll=lamp)
    L.lathe('Lamp head', [(0.0, 0.0), (0.22, 0.0), (0.12, 0.3), (0.0, 0.32)], (3.7, 6.9, 3.95), M['black'], coll=lamp)
    L.sphere('Lamp bulb', (3.7, 6.9, 3.92), 0.1, L.emission('Lamp bulb', WARM, 30), coll=lamp)
    L.point('Lamp light', (3.7, 6.9, 3.8), WARM, 800, radius=0.2, coll=lamp)
    L.area('Key', (1.0, 1.5, 3.0), (0, 6, 1.0), (0.9, 0.8, 1.0), 500, size=(3, 2), coll=room)
    L.spot('Door glow', (0, BW - 1.2, 3.3), (0, BW - 0.6, 0), PINK, 500, size_deg=60, blend=0.9, coll=room, volume=False)
    return s, room, fx, [('Velvet rope', rope), ('Street lamp', lamp)]


ROOMS = {
    'label-lobby': label_lobby, 'label-boardroom': label_boardroom, 'label-press': label_press,
    'studio-live': studio_live, 'studio-lounge': studio_lounge,
    'club-bar': club_bar, 'club-door': club_door,
}

if __name__ == '__main__':
    which = sys.argv[1]
    samples = int(os.environ.get('SAMPLES', '96'))
    for name in (ROOMS if which == 'all' else [which]):
        V.export(name, *ROOMS[name](), samples=samples)
