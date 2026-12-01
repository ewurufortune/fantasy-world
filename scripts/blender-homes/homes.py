"""Renders a distinct picture for each home in Classic's Luxury Store (assets/luxury/homes/<slug>.png).

    python scripts/blender-homes/homes.py [--quick] [slug ...]

Needs the `bpy` wheel (Blender 5.x) and Pillow. Three homes keep the store's original paintings (see
src/classic/luxury-look.ts); every other home is built here from homekit.py's parts.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from homekit import *  # noqa: F401,F403
import homekit as HK

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'luxury', 'homes'))
HOMES = {}


def home(slug, **cam):
    def wrap(fn):
        HOMES[slug] = (fn, cam)
        return fn
    return wrap


# ---------------------------------------------------------------- the homes
@home('portland-craftsman')
def portland_craftsman():
    wall = siding('#5f7f6a', 0.2)
    plinth(-1, -3.2, 13, 11, lawn='#79a957')
    box('found', (10.2, 7.2, 0.6), (5, 3.6, 0), plain('#8d8a84', 0.8), bev=0.02)
    b = block(0, 0, 10, 7, 3.1, wall, z=0.6, cornice=0)
    gable(0, 0, 10, 7, 3.7, 2.2, roofing('#5a4a42'), wall, along='X', over=0.6)
    # porch with tapered columns under a front gable
    box('porch', (5.2, 2.4, 0.6), (3.0, -1.2, 0), plain('#8d8a84', 0.8), bev=0.02)
    for xx in (0.6, 5.4):
        box('pier', (0.55, 0.55, 1.2), (xx, -2.1, 0.6), brick('#8a5a44', stone=True), bev=0.02)
        box('col', (0.32, 0.32, 1.6), (xx, -2.1, 1.8), plain(TRIM, 0.4), bev=0.02)
    gable(0.3, -2.5, 5.4, 2.5, 3.4, 1.4, roofing('#5a4a42'), plain('#c9b48a', 0.6), along='Y', over=0.3)
    steps(3.0, -2.4, 1.6, n=3, rise=0.2)
    door('F', (3.0, 0), z=0.6)
    window('F', (1.3, 0), 1.4, 1.1, 1.3)
    window('F', (7.5, 0), 1.4, 1.6, 1.3)
    windows(b, 1, 0, 3, w=0.9, h=1.3, sill_z=0.8)
    chimney(8.6, 5.2, 0, 7.4, brick('#8a4a38'))
    shrub(-0.3, -1.0, 0.5); shrub(9.6, -0.6, 0.55); potted(2.1, -2.0, 0.6); potted(3.9, -2.0, 0.6)
    broadleaf(11.0, 4.0, 5.0, 1.8)


@home('st-louis-colonial')
def st_louis_colonial():
    wall = brick('#9b4a35')
    plinth(-1.5, -3.5, 14, 11, color='#e3dfd6')
    b = block(0, 0, 11, 6.5, 6.4, wall, cornice=0.25)
    gable(0, 0, 11, 6.5, 6.4, 2.3, roofing('#3b3f45'), wall, along='X', over=0.35)
    windows(b, 2, 4, 2, w=0.95, h=1.45, sill_z=0.95, floor_h=3.1, skip_front={(0, 1), (0, 2)}, shutters='#1f2a24')
    window('F', (5.5, 0), 4.05, 0.9, 1.45, shutters='#1f2a24')
    door('F', (5.5, 0), z=0.5, w=1.2, h=2.3, color='#1f3a2c')
    box('stoop', (3.2, 1.6, 0.5), (5.5, -0.8, 0), plain('#d9d6cf', 0.7), bev=0.02)
    for xx in (4.2, 6.8):
        column(xx, -1.3, 3.0, 0.13)
    gable(3.9, -1.6, 3.2, 1.6, 3.0, 0.9, roofing('#3b3f45'), plain(TRIM, 0.4), along='Y', over=0.15)
    steps(5.5, -1.6, 1.8, n=2, rise=0.25)
    chimney(0.7, 3.2, 6.0, 3.6, wall); chimney(10.3, 3.2, 6.0, 3.6, wall)
    for xx in (1.0, 3.0, 8.0, 10.0):
        shrub(xx, -0.7, 0.55, '#3b7334')
    potted(4.3, -2.0); potted(6.7, -2.0)


@home('nashville-farmhouse')
def nashville_farmhouse():
    wall = siding('#f3f1ec', 0.32, vertical=True)
    plinth(-1.5, -4.0, 15, 12, color='#e6e2da')
    b = block(0, 0, 9, 6.5, 5.8, wall, cornice=0)
    gable(0, 0, 9, 6.5, 5.8, 3.0, plain('#26292d', 0.35, 0.7), wall, along='X', over=0.35)
    w2 = block(9, 1.2, 3.5, 5.3, 3.4, wall, cornice=0)
    gable(9, 1.2, 3.5, 5.3, 3.4, 1.7, plain('#26292d', 0.35, 0.7), wall, along='Y', over=0.3)
    # wrap porch
    box('deck', (13, 2.3, 0.45), (6.0, -1.15, 0), plain('#b9a183', 0.7), bev=0.02)
    for xx in (0.2, 2.6, 6.4, 8.8, 11.8):
        box('post', (0.22, 0.22, 2.6), (xx, -2.1, 0.45), plain('#2b2f33', 0.4), bev=0.01)
    shed(-0.3, -2.5, 12.6, 2.5, 3.0, 0.6, plain('#26292d', 0.35, 0.7), over=0.2, thick=0.12)
    door('F', (4.5, 0), z=0.45, w=1.1, h=2.3, color='#2b2f33')
    window('F', (2.0, 0), 1.3, 1.1, 1.6, frame='#2b2f33', sill=False)
    window('F', (7.0, 0), 1.3, 1.1, 1.6, frame='#2b2f33', sill=False)
    window('F', (2.5, 0), 4.0, 1.0, 1.2, frame='#2b2f33', sill=False)
    window('F', (6.5, 0), 4.0, 1.0, 1.2, frame='#2b2f33', sill=False)
    window('F', (4.5, 0), 6.6, 0.8, 0.9, frame='#2b2f33', sill=False)
    windows(w2, 1, 1, 2, w=0.9, h=1.4, sill_z=1.1, frame='#2b2f33', sill=False)
    steps(4.5, -2.3, 1.6, n=2, rise=0.22)
    for xx in (3.2, 5.8):
        cyl('planter', 0.25, 0.5, (xx, -1.8, 0.45), plain('#2b2f33', 0.5), verts=20)
        shrub(xx, -1.8, 0.32, '#4a8a3c', z=0.9, n=4)
    broadleaf(-0.6, 5.5, 5.5, 2.0); hedge(0.3, -3.6, 3.2, 0.6, 0.6); hedge(6.8, -3.6, 4.5, 0.6, 0.6)
    box('swing', (1.4, 0.4, 0.08), (10.6, -1.2, 1.2), plain('#b9a183', 0.6))


@home('minneapolis-lakefront-home')
def minneapolis_lakefront_home():
    wall = siding('#8f2f2a', 0.22, vertical=True)
    box('lake', (16, 7, 0.2), (6, -5.4, -0.25), water())
    box('shore', (16, 8, 0.3), (6, 3.8, -0.3), leaf('#6f9c4f'))
    b = block(0, 0, 8, 6, 3.2, wall, z=0.0, cornice=0)
    gable(0, 0, 8, 6, 3.2, 2.8, plain('#2a2c30', 0.4, 0.5), wall, along='Y', over=0.4)
    b2 = block(8, 1.5, 4.5, 4.5, 3.0, siding('#2d2f33', 0.22, vertical=True), cornice=0)
    flat(8, 1.5, 4.5, 4.5, 3.0, plain('#2a2c30', 0.4), over=0.25, thick=0.18)
    glass_wall('F', 1.2, 0, 5.6, 0.2, 2.6, panes=4)
    window('F', (4, 0), 4.0, 1.4, 1.4, frame='#f2f0ea')
    glass_wall('F', 8.6, 1.5, 3.3, 0.2, 2.4, panes=2)
    windows(b, 1, 0, 2, w=0.9, h=1.3, sill_z=1.0, frame='#f2f0ea')
    box('deck', (9, 2.0, 0.2), (4, -1.0, -0.05), plain('#b08a5e', 0.7))
    box('dock', (1.6, 6.0, 0.15), (2.5, -5.0, -0.1), plain('#a07a50', 0.7))
    for yy in (-7.7, -5.5, -3.2):
        for xx in (1.8, 3.2):
            cyl('pile', 0.08, 0.5, (xx, yy, -0.45), plain('#6a5038'), verts=8)
    box('canoe', (0.6, 3.0, 0.3), (4.2, -4.5, -0.2), plain('#c8892e', 0.4, coat=0.5), bev=0.12)
    for xx, yy in ((-1.5, 3), (13.5, 4), (12.5, 0.2), (-2.2, 0.5)):
        pine(xx, yy, 5.5)
    box('chairs', (0.6, 0.6, 0.45), (6.2, -1.2, 0.15), plain('#e4e0d6', 0.5), bev=0.05)


@home('atlanta-luxury-home')
def atlanta_luxury_home():
    wall = brick('#b06d50', '#e6ddd0')
    plinth(-2, -4.5, 18, 13, color='#e4e0d8', lawn='#79a957')
    b = block(0, 0, 14, 7, 6.6, wall, cornice=0.3)
    hip(0, 0, 14, 7, 6.6, 2.6, roofing('#3e4247'), over=0.45)
    # two-storey portico
    for xx in (4.0, 5.7, 8.3, 10.0):
        column(xx, -1.8, 6.4, 0.22)
    box('portico', (7.2, 2.4, 0.5), (7.0, -1.1, 6.15), plain(TRIM, 0.4), bev=0.02)
    gable(3.4, -2.3, 7.2, 2.3, 6.6, 1.6, roofing('#3e4247'), plain(TRIM, 0.4), along='Y', over=0.2)
    box('portfloor', (7.6, 2.6, 0.35), (7.0, -1.3, 0), plain('#dcd8d0', 0.6), bev=0.02)
    steps(7.0, -2.6, 3.0, n=2, rise=0.18)
    door('F', (7.0, 0), z=0.35, w=1.6, h=2.6, color='#1d2b3a', double=True)
    window('F', (7.0, 0), 3.9, 1.4, 1.5, arch=True)
    windows(b, 2, 6, 2, w=1.0, h=1.5, sill_z=1.0, floor_h=3.2, skip_front={(0, 2), (0, 3), (1, 2), (1, 3)}, shutters='#25303a')
    chimney(1.2, 3.5, 6.0, 3.8, wall); chimney(12.8, 3.5, 6.0, 3.8, wall)
    for xx in (1.0, 2.6, 11.4, 13.0):
        shrub(xx, -0.8, 0.6, '#3b7334')
    broadleaf(-1.2, -2.6, 4.8, 1.6, '#4f8f3e'); broadleaf(15.4, 2.0, 5.5, 2.0, '#4f8f3e')
    potted(5.0, -2.2, 0.35); potted(9.0, -2.2, 0.35)


@home('scottsdale-desert-oasis')
def scottsdale_desert_oasis():
    wall = stucco('#d7a679')
    plinth(-2, -6, 18, 15, color='#e3cfb2')
    b = block(0, 0, 9, 6, 3.6, wall, cornice=0)
    b2 = block(5.5, 2.5, 5.5, 3.5, 6.6, wall, cornice=0)
    b3 = block(9, -0.5, 4, 6.5, 3.0, stucco('#c99467'), cornice=0)
    for bb in (b, b2, b3):
        x, y, w, d, h, z = bb
        box('parapet', (w + 0.1, d + 0.1, 0.3), (x + w / 2, y + d / 2, h - 0.1), stucco('#dcae84'), bev=0.1)
    for i in range(6):
        cyl('viga', 0.1, 0.8, (0.8 + i * 1.4, -0.4, 3.0), plain('#6a4a30', 0.8), rot=(90, 0, 0), verts=10)
    door('F', (2.0, 0), w=1.2, h=2.3, color='#6a4428', lamp=False)
    for xx in (4.3, 6.8):
        window('F', (xx, 0), 1.0, 1.2, 1.4, frame='#6a4428', mull=False, sill=False)
    window('F', (8.2, 2.5), 4.3, 1.3, 1.2, frame='#6a4428', mull=False, sill=False)
    glass_wall('F', 9.5, -0.5, 3.0, 0.0, 2.4, panes=2, frame='#4a3a2c')
    windows(b2, 1, 0, 1, w=1.1, h=1.2, sill_z=4.3, frame='#6a4428', mull=False, sill=False)
    pool(4.0, -4.6, 6.0, 2.6)
    for xx in (1.0, 13.5):
        cactus(xx, -3.6, 2.6)
    cactus(14.5, 4.0, 3.2)
    for xx, yy in ((0.5, -1.5), (11.5, -3.6), (2.8, -4.2), (12.8, -1.8)):
        agave(xx, yy)
    palm(-1.0, 3.0, 6.0); palm(13.8, -4.8, 5.0)
    for xx in (5.0, 7.0):
        box('lounger', (0.7, 1.8, 0.35), (xx, -0.9, 0), plain('#f2ede4', 0.6), bev=0.05)


@home('fort-lauderdale-waterfront-home')
def fort_lauderdale_waterfront_home():
    white = stucco('#f5f4f0', 0.5)
    box('canal', (18, 4.5, 0.2), (6, -7.4, -0.5), water())
    plinth(-2, -5, 18, 13, color='#ebe7df')
    b = block(0, 0, 12, 6, 3.4, white, cornice=0)
    b2 = block(2, 1, 9, 5, 3.2, white, z=3.4, cornice=0)
    flat(0, 0, 12, 6, 3.4, plain(TRIM, 0.4), over=0.5, thick=0.25)
    flat(2, 1, 9, 5, 6.6, plain(TRIM, 0.4), over=0.6, thick=0.3)
    glass_wall('F', 0.6, 0, 10.8, 0.0, 3.1, panes=6)
    glass_wall('F', 2.6, 1, 7.8, 3.6, 2.8, panes=4)
    rail('F', 1.2, -0.3, 9.6, 3.65, 1.0, glass_panel=True)
    box('woodfin', (1.6, 6.2, 3.2), (11.0, 3.1, 3.4), plain('#9b6b43', 0.5), bev=0.02)
    pool(1.0, -3.6, 8.0, 2.2)
    box('dock', (16, 1.6, 0.3), (6.0, -5.6, -0.35), plain('#a8825a', 0.6))
    box('hull', (2.4, 7.5, 1.0), (6.0, -7.8, -0.55), plain('#f7f7f5', 0.25, coat=0.8), bev=0.4, rot=(0, 0, 90))
    box('cabin', (1.5, 3.2, 0.7), (5.4, -7.8, 0.4), plain('#2c3a48', 0.15, coat=0.8), bev=0.2, rot=(0, 0, 90))
    palm(-1.2, -3.8, 6.5); palm(13.2, -3.8, 5.8); palm(14.0, 3.0, 7.0)
    for xx in (10.5, 11.6):
        box('lounger', (0.7, 1.8, 0.35), (xx, -2.6, 0), plain('#f2ede4', 0.6), bev=0.05)
    shrub(-1.0, 0.5, 0.6, '#3f8a3a')


@home('greenwich-country-estate')
def greenwich_country_estate():
    wall = brick('#a7543d')
    plinth(-3, -6, 24, 15, color='#e3dfd6', lawn='#76a654')
    b = block(4, 0, 10, 7, 7.0, wall, cornice=0.35)
    hip(4, 0, 10, 7, 7.0, 2.6, roofing('#3a3e44'), over=0.4)
    for x0 in (0, 14):
        bw = block(x0, 1.0, 4, 6, 4.0, wall, cornice=0.3)
        hip(x0, 1.0, 4, 6, 4.0, 1.8, roofing('#3a3e44'), over=0.35)
        windows(bw, 1, 2, 1 if x0 else 0, w=0.95, h=1.6, sill_z=1.0, shutters='#1b2620')
    b2 = (4, 0, 10, 7, 7.0, 0)
    windows(b2, 2, 5, 2, w=1.0, h=1.6, sill_z=1.0, floor_h=3.3, skip_front={(0, 2)}, shutters='#1b2620')
    for xx in (7.6, 10.4):
        column(xx, -1.2, 4.0, 0.18)
    box('pediment', (3.6, 1.6, 0.35), (9, -0.6, 3.9), plain(TRIM, 0.4), bev=0.02)
    gable(7.2, -1.5, 3.6, 1.5, 4.25, 0.9, plain(TRIM, 0.4), plain(TRIM, 0.4), along='Y', over=0.1)
    door('F', (9, 0), z=0.3, w=1.3, h=2.6, color='#1a1f26')
    box('terrace', (5, 2, 0.3), (9, -1.0, 0), plain('#d8d4cc', 0.6), bev=0.02)
    steps(9, -2.0, 3.0, n=2, rise=0.15)
    for xx in (5.2, 12.8):
        chimney(xx, 3.5, 7.0, 3.6, wall)
    box('drive', (6, 3.5, 0.03), (9, -4.0, -0.02), plain('#d9d2c2', 0.9))
    cyl('fount', 0.9, 0.5, (9, -4.0, 0), plain('#d8d4cc', 0.6), verts=32)
    cyl('fountw', 0.75, 0.05, (9, -4.0, 0.48), water(), verts=32)
    for xx in (0.3, 2.8, 15.3, 17.8):
        cypress(xx, -0.9, 3.0, '#2f5e2c')
    hedge(-1.5, -5.4, 7.5, 0.6, 0.6); hedge(13, -5.4, 7.5, 0.6, 0.6)
    broadleaf(-1.6, 6.0, 6.5, 2.4)


@home('santa-barbara-coastal-estate')
def santa_barbara_coastal_estate():
    wall = stucco('#f4efe4')
    tile = roofing('#b8573a', 0.16, tile=True)
    plinth(-2, -5, 20, 13, color='#ead9c0')
    b = block(0, 0, 9, 6.5, 6.2, wall, cornice=0)
    hip(0, 0, 9, 6.5, 6.2, 2.0, tile, over=0.5)
    b2 = block(9, 1.5, 6, 5, 3.4, wall, cornice=0)
    gable(9, 1.5, 6, 5, 3.4, 1.4, tile, wall, along='X', over=0.4)
    tower = block(6.4, -1.2, 2.6, 2.6, 8.6, wall, cornice=0)
    hip(6.4, -1.2, 2.6, 2.6, 8.6, 1.6, tile, over=0.35, ridge=0)
    window('F', (7.7, -1.2), 6.6, 0.8, 1.2, frame='#5a3d2a', arch=True, mull=False, sill=False)
    # arcade
    for i in range(4):
        box('pier', (0.45, 0.6, 2.8), (9.4 + i * 1.8, 1.2, 0), wall, bev=0.03)
    box('arcade', (6.2, 0.6, 0.7), (12.1, 1.2, 2.7), wall, bev=0.03)
    for i in range(3):
        window('F', (10.3 + i * 1.8, 1.5), 0.0, 1.2, 1.8, frame='#5a3d2a', mull=False, sill=False, arch=True)
    door('F', (3.0, 0), w=1.3, h=2.4, color='#5a3d2a', lamp=True)
    window('F', (3.0, 0), 3.9, 1.1, 1.5, frame='#5a3d2a', arch=True)
    for xx in (1.0, 5.2):
        window('F', (xx, 0), 1.0, 1.0, 1.5, frame='#5a3d2a', shutters='#2e5a4c')
        window('F', (xx, 0), 3.9, 1.0, 1.5, frame='#5a3d2a', shutters='#2e5a4c')
    box('balc', (2.2, 0.6, 0.15), (5.2, -0.3, 3.6), plain('#3a3a3a'))
    rail('F', 4.1, -0.55, 2.2, 3.7, 0.8, color='#262626')
    windows(b, 2, 0, 2, w=1.0, h=1.4, sill_z=1.0, floor_h=3.0, frame='#5a3d2a')
    chimney(8.2, 4.0, 6.0, 3.2, wall)
    palm(-1.2, -3.5, 7.0); palm(16.5, -3.0, 6.0); palm(17.5, 4.5, 7.5)
    for xx in (1.5, 4.5):
        potted(xx, -1.2, pot='#b8653e', color='#d0457a')
    shrub(15.5, 0.0, 0.7, '#3f8a3a'); shrub(-1.0, 2.0, 0.7, '#3f8a3a')


@home('telluride-mountain-retreat')
def telluride_mountain_retreat():
    stone = brick('#8f8b84', '#5f5c58', scale=0.32, stone=True)
    wood = siding('#7a5236', 0.18)
    snow = plain('#f7f9fc', 0.55)
    box('snowbase', (20, 14, 0.4), (7, 2, -0.4), snow, bev=0.2)
    b = block(0, 0, 7, 6, 3.3, stone, cornice=0)
    b2 = block(0, 0, 7, 6, 3.4, wood, z=3.3, cornice=0)
    shed(0, 0, 7, 6, 6.7, 1.6, snow, over=0.6, up='F', thick=0.3)
    b3 = block(7, 1.2, 6.5, 4.8, 3.2, wood, cornice=0)
    shed(7, 1.2, 6.5, 4.8, 3.2, 1.0, snow, over=0.5, up='B', thick=0.3)
    glass_wall('F', 0.6, 0, 5.8, 3.5, 3.0, panes=4)
    glass_wall('F', 1.4, 0, 4.2, 0.2, 2.6, panes=3)
    glass_wall('F', 7.5, 1.2, 5.5, 0.2, 2.6, panes=4)
    windows(b2, 1, 0, 2, w=1.0, h=1.6, sill_z=0.9, frame='#2a2d31', sill=False)
    chimney(6.0, 4.0, 6.5, 2.6, stone, w=0.9)
    box('deck', (7.4, 1.4, 0.2), (3.5, -0.7, 3.2), plain('#6a4a30', 0.7))
    rail('F', -0.2, -1.4, 7.4, 3.4, 1.0, glass_panel=True)
    for xx, yy in ((-2.2, 1.0), (-1.5, 5.0), (15.0, 3.0), (14.5, -1.0), (-2.8, -2.5)):
        pine(xx, yy, 6.0, snow=True)
    box('path', (1.4, 4, 0.05), (10, -2.5, -0.02), plain('#9a9690', 0.8))


@home('maui-oceanfront-villa')
def maui_oceanfront_villa():
    wall = stucco('#f2ebdc')
    roof = roofing('#4a3b30', 0.2)
    box('beach', (18, 4, 0.3), (6, -5.8, -0.4), plain('#ecdcb7', 0.9))
    box('sea', (18, 3, 0.2), (6, -9.2, -0.45), water())
    plinth(-1, -3.8, 16, 11, color='#e7ddc9', lawn='#6fa24c')
    b = block(0, 0, 8, 6, 3.4, wall, cornice=0)
    hip(0, 0, 8, 6, 3.4, 2.4, roof, over=1.2)
    b2 = block(8.5, 1.0, 5, 5, 3.0, wall, cornice=0)
    hip(8.5, 1.0, 5, 5, 3.0, 2.0, roof, over=0.9, ridge=0)
    glass_wall('F', 0.8, 0, 6.4, 0.0, 2.8, panes=4, frame='#5b4130')
    glass_wall('F', 9.2, 1.0, 3.6, 0.0, 2.6, panes=2, frame='#5b4130')
    for xx in (-0.8, 3.0, 8.8):
        box('post', (0.22, 0.22, 3.0), (xx if xx != 3.0 else 8.6, -1.1, 0), plain('#5b4130', 0.6), bev=0.02)
    pool(1.0, -3.0, 6.0, 1.8)
    for xx, yy, h in ((-1.6, -2.8, 7.0), (14.6, -2.6, 6.2), (-2.0, 3.5, 8.0), (15.2, 3.0, 7.5), (9.5, 6.8, 6.5)):
        palm(xx, yy, h)
    for xx in (10.0, 11.3):
        box('lounger', (0.7, 1.8, 0.35), (xx, -1.6, 0), plain('#f2ede4', 0.6), bev=0.05)
    for xx in (-0.5, 13.5):
        shrub(xx, 0.5, 0.6, '#2f7a3a'); shrub(xx, 5.0, 0.7, '#2f7a3a')
    for xx in (2.0, 5.5):
        shrub(xx, -0.6, 0.35, '#d0457a')


@home('central-park-west-penthouse')
def central_park_west_penthouse():
    lime = brick('#ddd2bd', '#c8bca6', scale=0.6, stone=True)
    box('tower', (12, 9, 5.8), (6, 4.5, -5.8), lime, bev=0.02)
    for f in range(2):
        for i in range(6):
            window('F', (1.0 + i * 2.0, 0), -5.2 + f * 2.9, 0.9, 1.6, frame='#efe7d8')
        for i in range(4):
            window('R', (12, 1.2 + i * 2.2), -5.2 + f * 2.9, 0.9, 1.6, frame='#efe7d8')
    box('ledge', (12.4, 9.4, 0.35), (6, 4.5, -0.3), plain('#e9e1d0', 0.5), bev=0.02)
    box('terr', (12, 9, 0.08), (6, 4.5, 0), plain('#bba98e', 0.7))
    pent = block(3.0, 3.0, 8.0, 5.5, 3.2, lime, cornice=0.3)
    glass_wall('F', 3.4, 3.0, 7.2, 0.1, 2.7, panes=5, frame='#2b2a28')
    windows(pent, 1, 0, 2, w=1.2, h=1.8, sill_z=0.5, frame='#efe7d8')
    box('crown', (5, 3.5, 2.6), (7, 5.5, 3.2), lime, bev=0.02)
    hip(4.5, 3.75, 5, 3.5, 5.8, 1.6, plain('#3c6b5e', 0.4, 0.6), over=0.2, ridge=1.2)
    rail('F', 0.15, 0.15, 11.7, 0.0, 1.0, color='#2b2a28')
    rail('R', 11.85, 0.15, 8.7, 0.0, 1.0, color='#2b2a28')
    for xx in (1.0, 11.0):
        cyl('planter', 0.5, 0.6, (xx, 1.0, 0), plain('#2b2a28', 0.5), verts=16)
        broadleaf(xx, 1.0, 2.8, 0.9, '#4a8a3c')
    hedge(0.6, 7.6, 2.0, 0.8, 0.8)
    cyl('umb', 1.2, 0.08, (8.5, 1.3, 2.2), plain('#efe7d8', 0.6), verts=24, r2=0.05)
    cyl('pole', 0.04, 2.2, (8.5, 1.3, 0), plain('#2b2a28'), verts=8)
    cyl('table', 0.5, 0.75, (8.5, 1.3, 0), plain(TRIM, 0.4), verts=20)
    box('sofa', (2.2, 0.8, 0.5), (5.0, 1.0, 0), plain('#e7e2d8', 0.6), bev=0.08)


@home('bel-air-luxury-estate')
def bel_air_luxury_estate():
    white = stucco('#f6f5f1', 0.5)
    stone = brick('#c9bda9', '#b0a48f', scale=0.5, stone=True)
    plinth(-3, -7, 25, 16, color='#ece8e0', lawn='#72a552', inset=0.5)
    b = block(0, 0, 18, 6.5, 3.4, white, cornice=0)
    flat(0, 0, 18, 6.5, 3.4, plain(TRIM, 0.4), over=0.8, thick=0.3)
    b2 = block(4, 0.8, 11, 5.7, 3.2, white, z=3.7, cornice=0)
    flat(4, 0.8, 11, 5.7, 6.9, plain(TRIM, 0.4), over=1.0, thick=0.35)
    box('stonewall', (3.0, 6.7, 7.0), (2.5, 3.3, 0), stone, bev=0.02)
    glass_wall('F', 4.2, 0, 13.4, 0.0, 3.1, panes=7)
    glass_wall('F', 4.6, 0.8, 9.8, 3.9, 2.8, panes=5)
    rail('F', 3.6, -0.6, 11.8, 3.75, 1.0, glass_panel=True)
    box('woodsoffit', (11.8, 0.1, 0.12), (9.5, -0.1, 6.85), plain('#9b6b43', 0.5))
    pool(3.5, -5.6, 12.0, 3.0)
    for xx in (16.0, 17.2):
        box('lounger', (0.7, 1.8, 0.35), (xx, -4.4, 0), plain('#f2ede4', 0.6), bev=0.05)
    for xx in (-2.0, 20.0):
        cypress(xx, -5.5, 4.5); cypress(xx, -2.5, 4.5)
    palm(19.5, 3.0, 8.0); palm(-1.8, 3.5, 7.5)
    for xx in (0.5, 1.5):
        potted(xx, -1.0, h=0.7, pot='#3a3a3a')
    hedge(0, -6.5, 2.5, 0.6, 0.7)


@home('san-francisco-victorian')
def san_francisco_victorian():
    wall = siding('#b7a4d6', 0.16)
    trim = '#fbf7ee'
    plinth(-0.8, -2.8, 7.6, 10, color='#d9d4cb')
    box('base', (6, 7, 1.2), (3, 3.5, 0), plain('#8e7fb0', 0.6), bev=0.02)
    b = block(0, 0, 6, 7, 6.4, wall, z=1.2, cornice=0.3, trim=trim)
    gable(0, 0, 6, 7, 7.6, 2.8, roofing('#4a4458'), wall, along='Y', over=0.25)
    # bay window
    box('bay', (2.8, 0.9, 5.6), (1.8, -0.45, 1.6), wall, bev=0.02)
    box('baytop', (3.1, 1.2, 0.3), (1.8, -0.5, 7.2), plain(trim, 0.4), bev=0.02)
    for f in range(2):
        window('F', (1.8, -0.9), 2.0 + f * 2.8, 1.5, 1.7, frame=trim)
    window('F', (3, 0), 8.0, 1.0, 1.2, frame=trim, arch=True)
    box('gableorn', (4.0, 0.12, 0.25), (3, -0.15, 7.7), plain(trim, 0.4))
    steps(4.6, 0, 1.4, n=6, rise=0.2, run=0.3)
    box('porchroof', (1.8, 0.8, 0.2), (4.6, -0.35, 3.6), plain(trim, 0.4), bev=0.02)
    for xx in (3.8, 5.4):
        column(xx, -0.7, 3.6, 0.08, trim)
    door('F', (4.6, 0), z=1.2, w=1.0, h=2.3, color='#3b2f52', lamp=False)
    window('F', (4.6, 0), 4.6, 0.9, 1.6, frame=trim)
    windows(b, 2, 0, 3, w=0.8, h=1.6, sill_z=1.9, floor_h=2.9, frame=trim)
    potted(1.2, -1.6); shrub(5.8, -1.8, 0.35, '#3f8a3a')


@home('denver-mountain-home')
def denver_mountain_home():
    logs = siding('#9a6b43', 0.3)
    stone = brick('#8c8780', '#5e5a55', scale=0.35, stone=True)
    plinth(-1.5, -4, 15, 12, color='#cfc8bb', lawn='#7a9a52')
    box('stonebase', (9.6, 6.6, 1.0), (4.6, 3.1, 0), stone, bev=0.02)
    b = block(-0.2, -0.2, 9.6, 6.6, 3.0, logs, z=1.0, cornice=0)
    gable(-0.2, -0.2, 9.6, 6.6, 4.0, 2.6, plain('#3d4a3c', 0.4, 0.5), logs, along='X', over=0.7)
    gable(2.6, -2.6, 4.2, 2.4, 3.8, 2.6, plain('#3d4a3c', 0.4, 0.5), logs, along='Y', over=0.4)
    for xx in (2.8, 6.6):
        box('timber', (0.32, 0.32, 3.4), (xx, -2.3, 0.4), plain('#6b4a2c', 0.7), bev=0.03)
    box('deck', (5, 2.6, 0.4), (4.7, -1.3, 0), plain('#7a5536', 0.7))
    glass_wall('F', 3.3, -0.2, 2.8, 1.0, 4.4, panes=2, frame='#4a3420')
    windows(b, 1, 2, 3, w=1.0, h=1.4, sill_z=0.9, frame='#4a3420', skip_front=())
    chimney(0.6, 3.0, 0, 8.6, stone, w=1.0)
    for xx, yy in ((-2.0, 2.0), (11.5, 1.0), (12.0, 5.0), (-1.0, 6.5)):
        pine(xx, yy, 6.5)
    shrub(8.6, -1.2, 0.5, '#4f7a3c'); steps(4.7, -2.6, 1.6, n=2, rise=0.2)


@home('chicago-penthouse')
def chicago_penthouse():
    wall = brick('#7d3f30', '#cfc6b8', scale=0.2)
    lime = plain('#e3dccd', 0.6)
    box('tower', (10, 10, 6.0), (5, 5, -6.0), wall, bev=0.02)
    for f in range(2):
        for i in range(4):
            window('F', (1.25 + i * 2.5, 0), -5.4 + f * 3.0, 1.4, 1.8, frame='#e3dccd')
            window('R', (10, 1.25 + i * 2.5), -5.4 + f * 3.0, 1.4, 1.8, frame='#e3dccd')
    for xx in (0, 10):
        for yy in (0, 10):
            box('pier', (0.7, 0.7, 6.4), (xx, yy, -6.0), lime, bev=0.02)
    box('ledge', (10.6, 10.6, 0.4), (5, 5, -0.2), lime, bev=0.02)
    pent = block(1.5, 2.5, 7, 6, 3.4, wall, cornice=0)
    box('deco', (7.4, 6.4, 0.6), (5, 5.5, 3.2), lime, bev=0.02)
    for i in range(3):
        box('step', (4.5 - i * 1.3, 3.8 - i * 1.0, 0.7), (5, 5.5, 3.8 + i * 0.7), lime, bev=0.02)
    cyl('spire', 0.12, 2.2, (5, 5.5, 5.9), plain('#c8a45a', 0.25, 1.0), verts=12, r2=0.01)
    glass_wall('F', 2.0, 2.5, 6.0, 0.1, 2.9, panes=4)
    windows(pent, 1, 0, 2, w=1.2, h=2.0, sill_z=0.6, frame='#e3dccd')
    rail('F', 0.3, 0.3, 9.4, 0.0, 1.0, color='#222')
    rail('R', 9.7, 0.3, 9.4, 0.0, 1.0, color='#222')
    for xx in (1.0, 9.0):
        cyl('planter', 0.4, 0.5, (xx, 1.0, 0), plain('#222', 0.5), verts=16)
        shrub(xx, 1.0, 0.5, '#4a8a3c', z=0.5, n=4)
    box('sofa', (2.2, 0.8, 0.5), (5.0, 1.2, 0), plain('#c9b9a0', 0.6), bev=0.08)


@home('austin-hill-country-estate')
def austin_hill_country_estate():
    stone = brick('#d8c7a4', '#bfae8c', scale=0.4, stone=True)
    metal = plain('#9aa3a8', 0.35, 0.8)
    plinth(-2, -5, 20, 13, color='#e2d8c6', lawn='#8aa65a')
    b = block(0, 0, 10, 6.5, 3.6, stone, cornice=0)
    gable(0, 0, 10, 6.5, 3.6, 2.6, metal, stone, along='X', over=0.5)
    b2 = block(10, 1.0, 5, 5.5, 3.2, stone, cornice=0)
    gable(10, 1.0, 5, 5.5, 3.2, 2.2, metal, stone, along='Y', over=0.4)
    box('porchdeck', (10, 2.4, 0.3), (5, -1.2, 0), plain('#a88c66', 0.7))
    for xx in (0.3, 3.4, 6.6, 9.7):
        box('cedar', (0.3, 0.3, 3.1), (xx, -2.2, 0.3), plain('#8a5a34', 0.6), bev=0.02)
    shed(-0.1, -2.6, 10.2, 2.6, 3.2, 0.5, metal, over=0.15, thick=0.1)
    door('F', (5, 0), z=0.3, w=1.6, h=2.4, color='#6a4428', double=True)
    for xx in (2.0, 8.0):
        window('F', (xx, 0), 1.0, 1.4, 1.8, frame='#3a3330', sill=False)
    window('F', (12.5, 1.0), 1.0, 1.6, 1.6, frame='#3a3330', sill=False)
    windows(b2, 1, 0, 2, w=1.0, h=1.5, sill_z=1.0, frame='#3a3330', sill=False)
    chimney(1.2, 3.5, 0, 7.5, stone, w=1.0)
    broadleaf(-1.5, -2.5, 5.0, 2.2, '#5a8a3c'); broadleaf(16.5, 4.0, 5.5, 2.4, '#5a8a3c')
    for xx in (11.0, 14.5):
        agave(xx, -1.6)
    steps(5, -2.4, 2.2, n=2, rise=0.15)
    for xx in (2.0, 3.2):
        box('rocker', (0.6, 0.6, 0.9), (xx, -1.4, 0.3), plain('#f2efe8', 0.5), bev=0.05)


@home('seattle-lakefront-home')
def seattle_lakefront_home():
    cedar = siding('#6d4a33', 0.16)
    dark = siding('#2f3236', 0.3, vertical=True)
    box('lake', (17, 7, 0.2), (6, -5.8, -0.4), water())
    box('shore', (17, 8, 0.4), (6, 3.6, -0.4), leaf('#5d8a48'))
    b = block(0, 0, 7, 6, 3.2, dark, cornice=0)
    b2 = block(-0.5, -1.2, 8, 6, 3.0, cedar, z=3.2, cornice=0)
    shed(-0.5, -1.2, 8, 6, 6.2, 1.2, plain('#2a2c30', 0.4), over=0.7, up='F')
    b3 = block(7, 1, 5, 5, 3.0, cedar, cornice=0)
    flat(7, 1, 5, 5, 3.0, plain('#2a2c30', 0.4), over=0.3, thick=0.2)
    glass_wall('F', 0.6, 0, 5.8, 0.1, 2.7, panes=4)
    glass_wall('F', 0.0, -1.2, 7.0, 3.4, 2.8, panes=5)
    glass_wall('F', 7.6, 1, 3.8, 0.1, 2.5, panes=3)
    windows(b2, 1, 0, 2, w=1.0, h=1.6, sill_z=0.7, frame='#2a2c30', sill=False)
    box('deck', (10, 2.4, 0.2), (5, -1.4, -0.1), plain('#9a7650', 0.7))
    box('dock', (1.8, 6.5, 0.15), (9.5, -5.5, -0.15), plain('#9a7650', 0.7))
    box('kayak', (0.5, 2.8, 0.25), (10.8, -5.8, -0.2), plain('#c43c2e', 0.3, coat=0.6), bev=0.1)
    for xx, yy, h in ((-2.0, 2.0, 7.5), (-1.2, 5.5, 8.5), (13.5, 3.5, 8.0), (14.2, 0.5, 6.5), (12.8, 6.5, 7.0)):
        pine(xx, yy, h, '#2a5232')
    box('firepit', (1.0, 1.0, 0.3), (3.5, -4.0, -0.2), plain('#7a7570', 0.8), bev=0.1)


@home('palm-springs-desert-retreat')
def palm_springs_desert_retreat():
    white = stucco('#f6f3ec', 0.5)
    plinth(-2, -6, 20, 14, color='#ecdfca')
    b = block(0, 0, 12, 6, 3.0, white, cornice=0)
    flat(0, 0, 12, 6, 3.0, plain(TRIM, 0.4), over=1.2, thick=0.22)
    box('breeze', (3.6, 0.3, 2.8), (2.0, -0.2, 0), plain('#e3a24a', 0.6), bev=0.01)
    for i in range(4):
        for j in range(5):
            cyl('hole', 0.28, 0.32, (0.65 + i * 0.9, -0.2, 0.5 + j * 0.5), plain('#c2822e', 0.7), rot=(90, 0, 0), verts=16)
    door('F', (4.6, 0), w=1.2, h=2.4, color='#e8762f', lamp=False)
    glass_wall('F', 5.6, 0, 6.0, 0.0, 2.8, panes=4, frame='#d9d6cf')
    box('carport', (4.5, 5.5, 0.18), (14.5, 2.0, 2.6), plain(TRIM, 0.4), bev=0.02)
    for yy in (-0.5, 4.5):
        box('cp', (0.15, 0.15, 2.6), (16.6, yy, 0), plain('#d9d6cf', 0.4))
    box('car', (2.0, 4.2, 1.0), (14.5, 2.2, 0.15), plain('#5ab3a8', 0.2, coat=0.9), bev=0.35)
    pool(2.0, -4.8, 7.0, 2.6)
    for xx, yy, h in ((-1.4, -3.2, 7.5), (-1.0, 3.0, 8.5), (11.5, -4.6, 6.5)):
        palm(xx, yy, h)
    for xx, yy in ((10.0, -2.0), (12.6, -2.5), (0.0, -5.2)):
        agave(xx, yy)
    cactus(17.5, -4.0, 2.2)
    for xx in (3.0, 4.5, 6.0):
        box('lounger', (0.7, 1.8, 0.35), (xx, -1.6, 0), plain('#f4f1ea', 0.6), bev=0.05)


@home('napa-valley-vineyard-estate')
def napa_valley_vineyard_estate():
    stone = brick('#c9ae84', '#a99068', scale=0.4, stone=True)
    tile = roofing('#b0603e', 0.16, tile=True)
    plinth(-3, -9, 22, 18, color='#d9c9a8')
    vines(-2.4, -8.6, 20.8, 4.0, rows=6)
    b = block(0, 0, 10, 6.5, 6.0, stone, cornice=0)
    hip(0, 0, 10, 6.5, 6.0, 2.0, tile, over=0.6)
    b2 = block(10, 1.0, 5.5, 5.5, 3.4, stone, cornice=0)
    gable(10, 1.0, 5.5, 5.5, 3.4, 1.6, tile, stone, along='X', over=0.4)
    tower = block(-1.8, 1.5, 2.6, 2.6, 8.0, stone, cornice=0)
    hip(-1.8, 1.5, 2.6, 2.6, 8.0, 1.6, tile, over=0.4, ridge=0)
    for i in range(3):
        window('F', (2.0 + i * 3.0, 0), 0.0, 1.6, 2.3, frame='#4a3826', arch=True, mull=False, sill=False)
        window('F', (2.0 + i * 3.0, 0), 3.6, 1.0, 1.5, frame='#4a3826', shutters='#5d6b45')
    windows(b, 2, 0, 2, w=1.0, h=1.5, sill_z=1.0, floor_h=3.0, frame='#4a3826', shutters='#5d6b45')
    windows(b2, 1, 2, 2, w=1.0, h=1.4, sill_z=1.0, frame='#4a3826', shutters='#5d6b45')
    box('pergola', (6, 3.0, 0.15), (13.0, -1.6, 2.8), plain('#7a5a3a', 0.7))
    for xx in (10.2, 15.8):
        box('pp', (0.2, 0.2, 2.8), (xx, -2.9, 0), plain('#7a5a3a', 0.7))
    shrub(13.0, -1.6, 1.2, '#5d8f3a', z=2.8, n=6)
    for xx in (-2.8, 17.6):
        cypress(xx, -3.6, 5.0); cypress(xx, 4.5, 5.5)
    for i in range(4):
        cyl('barrel', 0.4, 0.8, (10.5 + i * 1.0, -0.6, 0), plain('#7a5232', 0.6), verts=20, rot=(0, 0, 0))
    broadleaf(18.0, 1.0, 5.0, 1.8, '#6b8f45')


@home('hamptons-oceanfront-home')
def hamptons_oceanfront_home():
    shingle = siding('#b4ada4', 0.17)
    roof = roofing('#6a6560', 0.18)
    box('dune', (20, 4, 0.4), (7, -6.0, -0.5), plain('#e6d6b4', 0.9))
    box('sea', (20, 3, 0.2), (7, -9.4, -0.6), water())
    plinth(-2, -4, 20, 12, color='#e6e2da', lawn='#7aa957')
    b = block(0, 0, 12, 7, 6.0, shingle, cornice=0)
    gable(0, 0, 12, 7, 6.0, 3.2, roof, shingle, along='X', over=0.4)
    for x0 in (1.0, 7.4):
        gable(x0, -0.6, 3.6, 2.0, 5.2, 2.2, roof, shingle, along='Y', over=0.25)
        box('gfront', (3.6, 0.6, 5.2), (x0 + 1.8, -0.3, 0), shingle)
        window('F', (x0 + 1.8, -0.6), 1.0, 1.6, 1.6, frame=TRIM)
        window('F', (x0 + 1.8, -0.6), 3.7, 1.4, 1.4, frame=TRIM)
        window('F', (x0 + 1.8, -0.6), 5.8, 0.6, 0.8, frame=TRIM, mull=False)
    b2 = block(12, 1.5, 5, 5.5, 3.6, shingle, cornice=0)
    gable(12, 1.5, 5, 5.5, 3.6, 2.2, roof, shingle, along='Y', over=0.35)
    door('F', (6.0, 0), z=0.3, w=1.3, h=2.4, color='#2c4a6a')
    box('porch', (14, 2.6, 0.3), (7, -1.9, 0), plain('#d8d0c4', 0.6))
    for xx in (0.4, 3.0, 5.0, 7.0, 9.4, 12.6):
        column(xx, -3.0, 3.0, 0.12)
    box('porchroof', (14.4, 3.0, 0.2), (7, -1.8, 3.0), plain(TRIM, 0.4), bev=0.02)
    rail('F', 6.0, -3.0, 6.5, 3.2, 0.8, color=TRIM)
    windows(b2, 1, 1, 2, w=1.0, h=1.5, sill_z=1.0)
    windows(b, 2, 0, 2, w=1.0, h=1.5, sill_z=1.0, floor_h=3.0)
    chimney(3.5, 5.0, 6.0, 4.0, brick('#a05a42'))
    for xx in range(-1, 18, 2):
        shrub(xx, -5.5, 0.4, '#8fa860', n=3)
    hedge(-1.5, 7.0, 18, 0.6, 1.0); broadleaf(18.0, 6.5, 5.0, 1.8)
    steps(6, -3.2, 2.0, n=2, rise=0.15)


@home('aspen-ski-chalet')
def aspen_ski_chalet():
    wood = siding('#8a5a36', 0.22)
    stone = brick('#8f8b84', '#615d58', scale=0.32, stone=True)
    snow = plain('#f7f9fc', 0.55)
    box('snow', (20, 15, 0.4), (5, 3, -0.4), snow, bev=0.2)
    box('base', (10, 7, 1.6), (5, 3.5, 0), stone, bev=0.02)
    b = block(0, 0, 10, 7, 3.6, wood, z=1.6, cornice=0)
    gable(0, 0, 10, 7, 5.2, 4.4, snow, wood, along='Y', over=1.0, thick=0.3)
    gable(0, 0, 10, 7, 5.0, 4.4, plain('#3a3330', 0.5), None, along='Y', over=1.05, thick=0.12)
    glass_wall('F', 1.4, 0, 7.2, 1.8, 3.2, panes=4, frame='#4a3420')
    mesh('triglass', [(2.2, -0.04, 5.2), (7.8, -0.04, 5.2), (5.0, -0.04, 8.4)], [(0, 1, 2)], glass())
    box('balc', (10.6, 1.6, 0.2), (5, -0.8, 1.6), plain('#6a4a30', 0.7))
    rail('F', -0.3, -1.6, 10.6, 1.8, 1.0, color='#5a3d24')
    box('balc2', (5, 1.2, 0.15), (5, -0.6, 5.0), plain('#6a4a30', 0.7))
    rail('F', 2.5, -1.2, 5, 5.15, 0.9, color='#5a3d24')
    windows(b, 1, 0, 3, w=0.9, h=1.4, sill_z=1.0, frame='#4a3420')
    chimney(8.0, 5.5, 7.0, 3.5, stone, w=0.9)
    door('R', (10, 5.5), z=0.0, w=1.1, h=2.3, color='#4a3420')
    for xx, yy, h in ((-2.4, 1.0, 6.5), (-1.6, 6.0, 7.5), (12.5, 0.0, 6.0), (13.0, 6.5, 8.0), (-3.0, -3.0, 5.0)):
        pine(xx, yy, h, snow=True)
    for xx in (2.0, 8.0):
        box('ski', (0.08, 0.08, 1.8), (xx, -2.0, 0), plain('#d24a3a', 0.3), rot=(10, 0, 0))


@home('malibu-beachfront-estate')
def malibu_beachfront_estate():
    white = stucco('#f7f6f2', 0.5)
    box('sand', (20, 4.5, 0.4), (8, -5.6, -0.45), plain('#ecdcb7', 0.9))
    box('sea', (20, 3, 0.2), (8, -9.3, -0.55), water())
    plinth(-2, -3.5, 20, 11, color='#efebe3')
    b = block(0, 0, 9, 6, 3.4, white, cornice=0)
    b2 = block(5, -1.2, 9, 6.5, 3.3, white, z=3.4, cornice=0)
    b3 = block(9, 1, 6, 5, 3.4, siding('#c8b9a3', 0.25, vertical=True), cornice=0)
    flat(0, 0, 9, 6, 3.4, plain(TRIM, 0.4), over=0.3, thick=0.2)
    flat(5, -1.2, 9, 6.5, 6.7, plain(TRIM, 0.4), over=0.5, thick=0.3)
    flat(9, 1, 6, 5, 3.4, plain(TRIM, 0.4), over=0.3, thick=0.2)
    glass_wall('F', 0.5, 0, 8.0, 0.0, 3.1, panes=5)
    glass_wall('F', 5.5, -1.2, 8.0, 3.6, 2.9, panes=5)
    glass_wall('F', 9.6, 1, 4.8, 0.0, 3.0, panes=3)
    rail('F', 0.1, -0.15, 4.8, 3.6, 1.0, glass_panel=True)
    pool(1.0, -3.0, 9.0, 1.8)
    box('deck', (6, 2.2, 0.15), (13, -2.2, -0.05), plain('#b08a5e', 0.6))
    for xx in (11.5, 13.0, 14.5):
        box('lounger', (0.7, 1.8, 0.35), (xx, -2.4, 0.1), plain('#f2ede4', 0.6), bev=0.05)
    cyl('umb', 1.3, 0.08, (16.2, -2.4, 2.3), plain('#f2ede4', 0.6), verts=24, r2=0.05)
    cyl('pole', 0.04, 2.3, (16.2, -2.4, 0), plain('#aaa'), verts=8)
    palm(-1.2, -2.6, 7.5); palm(17.0, 3.5, 8.0); palm(-1.6, 4.5, 6.5)
    for xx in range(0, 16, 3):
        shrub(xx + 1, -4.5, 0.3, '#8fa860', z=-0.25, n=3)


@home('private-island-villa')
def private_island_villa():
    box('ocean', (28, 21, 0.2), (6, 4, -0.6), water())
    sphere('island', 1.0, (6, 4, -1.4), plain('#ecdcb7', 0.9), scale=(13, 9.5, 2.0), segs=48)
    sphere('green', 1.0, (6, 5.5, -0.6), leaf('#5f9a45'), scale=(9, 6, 1.0), segs=40)
    roof = M('thatch', lambda: K.mat_textured('thatch', hexrgb('#c49a5a'), hexrgb('#8a6532'), scale=40, rough=0.9, bump=0.3))
    b = block(1.5, 3.0, 9, 6, 3.4, stucco('#f4efe4'), z=0.35, cornice=0)
    hip(1.5, 3.0, 9, 6, 3.75, 3.2, roof, over=1.4, thick=0.4)
    glass_wall('F', 2.0, 3.0, 8.0, 0.4, 3.0, panes=5, frame='#6a4a30')
    windows(b, 1, 0, 2, w=1.2, h=1.6, sill_z=0.9, frame='#6a4a30')
    box('deck', (9, 2.6, 0.25), (6, 2.0, 0.1), plain('#a07a50', 0.7))
    pool(3.5, -0.4, 5.0, 1.6, z=0.35)
    box('jetty', (1.6, 8.0, 0.2), (12.5, -2.0, -0.35), plain('#a07a50', 0.7))
    box('hull', (1.8, 5.0, 0.8), (14.2, -3.5, -0.6), plain('#f7f7f5', 0.25, coat=0.8), bev=0.35)
    for xx, yy, h in ((-2.0, 3.0, 7.5), (-0.5, 7.5, 6.5), (11.5, 6.5, 8.0), (13.0, 3.0, 6.0), (0.5, -0.5, 6.0), (8.5, 9.0, 7.0)):
        palm(xx, yy, h)
    for xx in (1.0, 10.5):
        shrub(xx, 5.0, 0.7, '#2f7a3a', z=0.2)


@home('beverly-hills-mansion')
def beverly_hills_mansion():
    wall = stucco('#f1e6d2')
    tile = roofing('#b3603f', 0.16, tile=True)
    plinth(-3, -8, 26, 17, color='#ebe4d6', lawn='#74a653', inset=0.5)
    b = block(5, 0, 10, 7, 7.0, wall, cornice=0.3)
    hip(5, 0, 10, 7, 7.0, 2.4, tile, over=0.6)
    for x0 in (0, 15):
        bw = block(x0, 1.2, 5, 5.8, 4.0, wall, cornice=0.25)
        hip(x0, 1.2, 5, 5.8, 4.0, 1.8, tile, over=0.5)
        for i in range(2):
            window('F', (x0 + 1.25 + i * 2.5, 1.2), 0.6, 1.3, 2.3, arch=True, mull=False, sill=False)
        if x0:
            windows(bw, 1, 0, 2, w=1.2, h=2.0, sill_z=0.7, arch=True, mull=False, sill=False)
    for i in range(4):
        window('F', (6.25 + i * 2.5, 0), 4.0, 1.1, 1.6, shutters='#4a5a3a')
    windows((5, 0, 10, 7, 7.0, 0), 2, 0, 2, w=1.1, h=1.6, sill_z=1.0, floor_h=3.2)
    for xx in (7.6, 9.0, 11.0, 12.4):
        column(xx, -1.6, 3.6, 0.2)
    box('portico', (5.8, 2.2, 0.4), (10, -0.8, 3.5), plain(TRIM, 0.4), bev=0.02)
    rail('F', 7.2, -1.85, 5.6, 3.9, 0.8, color=TRIM)
    door('F', (10, 0), z=0.3, w=1.8, h=2.8, color='#5a3d2a', double=True)
    window('F', (8.2, 0), 0.9, 1.0, 1.9, mull=False)
    window('F', (11.8, 0), 0.9, 1.0, 1.9, mull=False)
    box('terrace', (7, 2.6, 0.3), (10, -1.3, 0), plain('#e3dccb', 0.6), bev=0.02)
    steps(10, -2.6, 3.6, n=2, rise=0.15)
    box('drive', (9, 3.6, 0.03), (10, -5.2, -0.02), plain('#e0d6c2', 0.9))
    cyl('fount', 1.2, 0.5, (10, -5.2, 0), plain('#e3dccb', 0.6), verts=32)
    cyl('fountw', 1.0, 0.05, (10, -5.2, 0.48), water(), verts=32)
    cyl('fountc', 0.25, 1.4, (10, -5.2, 0.5), plain('#e3dccb', 0.6), verts=16)
    for xx in (-1.6, 21.6):
        palm(xx, -6.0, 8.0); palm(xx, 0.0, 9.0)
    for xx in (1.0, 3.5, 16.5, 19.0):
        hedge(xx - 0.9, -0.9, 1.8, 0.7, 0.8)
    potted(7.0, -2.2, 0.3, pot='#b8653e'); potted(13.0, -2.2, 0.3, pot='#b8653e')


@home('manhattan-penthouse')
def manhattan_penthouse():
    glassy = plain('#2f4152', 0.08, 0.3, coat=0.8)
    steel = plain('#c9ced3', 0.3, 0.8)
    box('tower', (11, 9, 6.0), (5.5, 4.5, -6.0), glassy, bev=0.02)
    for i in range(12):
        box('fin', (0.12, 0.2, 6.0), (i * 1.0, -0.1, -6.0), steel)
    for i in range(10):
        box('finr', (0.2, 0.12, 6.0), (11.1, i * 1.0, -6.0), steel)
    for z in (-3.0,):
        box('band', (11.3, 9.3, 0.25), (5.5, 4.5, z), steel)
    box('ledge', (11.4, 9.4, 0.3), (5.5, 4.5, -0.3), steel, bev=0.02)
    box('terr', (11, 9, 0.06), (5.5, 4.5, 0), plain('#d6d2ca', 0.6))
    pent = block(3.0, 3.0, 7.5, 5.5, 3.2, plain('#f3f2ee', 0.5), cornice=0)
    flat(3.0, 3.0, 7.5, 5.5, 3.2, plain(TRIM, 0.4), over=0.9, thick=0.25)
    glass_wall('F', 3.2, 3.0, 7.1, 0.0, 3.1, panes=5)
    glass_wall('R', 10.5, 3.2, 5.1, 0.0, 3.1, panes=3)
    rail('F', 0.2, 0.2, 10.6, 0.0, 1.1, glass_panel=True)
    rail('R', 10.8, 0.2, 8.6, 0.0, 1.1, glass_panel=True)
    pool(0.8, 0.8, 5.0, 1.4, z=0.1)
    for xx in (7.2, 8.4):
        box('lounger', (0.7, 1.6, 0.35), (xx, 1.4, 0), plain('#f2ede4', 0.6), bev=0.05)
    for xx, yy in ((0.8, 7.8), (10.0, 1.0)):
        cyl('planter', 0.45, 0.6, (xx, yy, 0), plain('#3a3a3a', 0.5), verts=16)
        broadleaf(xx, yy, 2.6, 0.8, '#4a8a3c')
    hedge(0.4, 3.0, 0.8, 4.0, 0.8)


def run(slugs):
    os.makedirs(OUT, exist_ok=True)
    for slug in slugs:
        fn, cam = HOMES[slug]
        HK._cache.clear()
        HK.reset()
        fn()
        path = os.path.join(OUT, f'{slug}.png')
        HK.frame_and_render(path, **cam)
        size, _ = HK.compress(path)
        print(f'{slug}: {size // 1024} KB', flush=True)


if __name__ == '__main__':
    picked = [a for a in sys.argv[1:] if not a.startswith('--')]
    run(picked or list(HOMES))
