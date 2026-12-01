"""Serenade, the superyacht: the aft deck at sunset (hot tub, loungers) and the salon (bar and sofas)."""
import math, os, sys, random
sys.path.insert(0, os.path.dirname(__file__))
from roomkit import *

CAM_H, HORIZON, LENS = 1.4, 440, 30


def sea_and_sky(sun_rot=180, sun_el=4.0, sky_strength=0.32):
    world_sky(sun_elevation=sun_el, sun_rotation=sun_rot, strength=sky_strength, air=1.4, dust=2.5)
    water = mat_water('sea', '#0a2a3c', rough=0.07, wave_scale=1.2, bump=0.2)
    plane('Sea', (2000, 2000), (0, 1000, -0.9), water)
    # distant hills along the horizon on the left, with a few lights
    hill = mat_plain('hills', '#2b2230', rough=0.9)
    random.seed(3)
    pts = [(-900, -1)]
    for k in range(40):
        pts.append((-900 + k * 25, random.uniform(4, 26) * (1 - k / 45)))
    pts.append((100, -1))
    profile_extrude('Hills', pts, 5, (0, 900, -0.9), hill)
    lights = mat_emit('shore-lights', '#ffcf7a', 25)
    for k in range(60):
        x = random.uniform(-880, -150)
        sphere(f'Shore light {k}', random.uniform(0.6, 1.2), (x, 899, random.uniform(0, 3)), lights)


def lounger(name, x, y, frame, cushion, towel=None):
    objs = []
    objs.append(box(name + ' base', (0.7, 1.9, 0.28), (x, y, 0), frame, bev=0.02))
    objs.append(box(name + ' cushion', (0.66, 1.3, 0.1), (x, y - 0.28, 0.28), cushion, bev=0.04))
    back = box(name + ' back', (0.66, 0.65, 0.1), (x, y + 0.6, 0.3), cushion, rot=(38, 0, 0), bev=0.04)
    objs.append(back)
    if towel:
        objs.append(box(name + ' towel', (0.5, 0.4, 0.05), (x, y - 0.65, 0.38), towel, bev=0.02))
    return objs


def build_deck():
    reset(samples=128, exposure=-1.6)
    camera(CAM_H, HORIZON, LENS)
    room = Room('yacht-deck', 760)
    sea_and_sky(sun_rot=-14, sun_el=3.0)
    teak = mat_planks('teak', '#b77a45', '#8f5a30', '#1c130c', plank=(2.2, 0.11), rough=0.45, coat=0.25)
    white = mat_plain('gelcoat', '#f2f0ea', rough=0.18, coat=0.6)
    steel = mat_plain('stainless', '#d8dadd', metal=1, rough=0.12)
    glass = mat_glass('rail-glass', '#c8dde0', 0.02)
    deck_back = 7.0
    plane('Floor', (12, deck_back + 1.0), (0, (deck_back - 1.0) / 2, 0), teak)
    room.floor_catcher(bpy.data.objects['Floor'])
    # transom edge and glass rail along the stern
    box('Stern edge', (12, 0.3, 0.12), (0, deck_back + 0.15, -0.05), white, bev=0.03)
    box('Rail glass', (12, 0.03, 0.95), (0, deck_back, 0.06), glass)
    cyl('Rail top', 0.035, 12, (-6, deck_back, 1.05), steel, rot=(0, 90, 0))
    for k in range(9):
        cyl(f'Rail post {k}', 0.025, 1.05, (-6 + k * 1.5, deck_back, 0), steel)
    # side bulwarks
    for sx in (-1, 1):
        box(f'Bulwark {sx}', (0.25, deck_back + 1, 1.0), (sx * 5.2, deck_back / 2, 0), white, bev=0.04)
        cyl(f'Side rail {sx}', 0.035, deck_back + 1, (sx * 5.2, -0.5, 1.05), steel, rot=(-90, 0, 0))
    # upper-deck overhang framing the top of the view, with LED strip and downlights
    box('Overhang', (12, 3.4, 0.35), (0, 1.5, 2.9), white, bev=0.05)
    box('Overhang LED', (12, 0.04, 0.03), (0, 3.18, 2.92), mat_emit('led', '#ffd9a8', 12))
    for x in (-3, -1, 1, 3):
        cyl(f'Downlight {x}', 0.05, 0.01, (x, 2.5, 2.895), mat_emit('downlight', '#ffe2b8', 20))
        spot_light(f'Downlight beam {x}', (x, 2.5, 2.88), 40, (1, 0.85, 0.65), 60, 0.8, radius=0.04)
    for sx in (-4.6, 4.6):
        cyl(f'Overhang post {sx}', 0.08, 2.9, (sx, 3.0, 0), steel)
    # hot tub, back left, set into a raised teak surround
    hx, hy = -2.6, 5.5
    surround = mat_tiles('teak-surround', '#9a6234', '#87532a', '#2a1a0e', size=1.3, row=0.12, offset=0.5, rough=0.4, coat=0.3, bump=0.3, vertical=True, mortar=0.01, mottle=6)
    box('Tub surround', (2.6, 2.1, 0.5), (hx, hy, 0), surround, bev=0.02)
    box('Tub coping', (2.7, 2.2, 0.05), (hx, hy, 0.5), white, bev=0.02)
    tub_water = mat_plain('tub-water', '#0f8fb0', rough=0.08, coat=1.0)
    box('Tub water', (2.2, 1.7, 0.02), (hx, hy, 0.5), tub_water)
    box('Tub glow', (2.2, 1.7, 0.01), (hx, hy, 0.522), mat_emit('tub-light', '#2ec9ef', 0.8))
    point_light('Tub light', (hx, hy, 0.75), 90, (0.3, 0.85, 1.0), 0.6)
    # steam haze over the tub
    # champagne bucket on the coping
    bucket = mat_plain('bucket', '#c9ccd0', metal=1, rough=0.15)
    cyl('Ice bucket', 0.12, 0.22, (hx + 1.15, hy - 0.9, 0.55), bucket, r2=0.14)
    for k in range(2):
        cyl(f'Bottle {k}', 0.04, 0.3, (hx + 1.12 + k * 0.07, hy - 0.9, 0.62), mat_plain('bottle-green', '#14351f', rough=0.1, coat=1), rot=(10 - 20 * k, 8, 0))
        cyl(f'Foil {k}', 0.022, 0.08, (hx + 1.12 + k * 0.07 + (0.06 - 0.12 * k) * 0, hy - 0.9, 0.9), mat_plain('foil', '#d4af37', metal=1, rough=0.3))
    for k in range(3):
        cyl(f'Flute glass {k}', 0.03, 0.2, (hx - 1.1 + k * 0.1, hy - 0.95, 0.55), mat_glass('flute', '#fff6dc', 0.0), r2=0.035)
    # planters with palms at the stern corners
    leaf = mat_textured('palm', '#3f6e33', '#244a1d', scale=8, rough=0.6, bump=0.3, sheen=0.3)
    for sx in (-4.4, 4.4):
        cyl(f'Planter {sx}', 0.35, 0.6, (sx, deck_back - 0.5, 0), white, r2=0.28)
        cyl(f'Palm trunk {sx}', 0.05, 1.5, (sx, deck_back - 0.5, 0.6), mat_textured('trunk', '#6b5038', '#4a3524', 20, 0.9, bump=0.4), r2=0.035)
        for k in range(9):
            a = k * 2 * math.pi / 9
            rod(f'Frond {sx}{k}', (sx, deck_back - 0.5, 2.05), (sx + math.cos(a) * 0.8, deck_back - 0.5 + math.sin(a) * 0.5, 1.65 + 0.2 * math.sin(a * 3)), 0.06, leaf, verts=6, r2=0.01)
    # sun glow: warm key light from the low sun, cool fill
    sun_light('Sun', (-86, 0, 14), 5.0, (1.0, 0.62, 0.35), 1.2)
    area_light('Fill', (0, 1.2, 2.4), (4, 1), 120, (0.85, 0.85, 1.0), rot=(-70, 0, 0))

    # ---- props: loungers (front right) and the cocktail table with stools (front left)
    cushion = mat_textured('cushion', '#f1ece2', '#e1dacc', 12, 0.85, bump=0.1, sheen=0.4)
    towel = mat_textured('towel', '#1f6f8f', '#185a74', 30, 0.95, bump=0.25, sheen=0.5)
    lng = []
    lng += lounger('Lounger A', 2.55, 5.0, white, cushion, towel)
    lng += lounger('Lounger B', 3.5, 5.0, white, cushion)
    lng.append(cyl('Side table', 0.22, 0.45, (3.02, 4.35, 0), steel, r2=0.2))
    lng.append(cyl('Side top', 0.25, 0.03, (3.02, 4.35, 0.45), mat_wood('table-teak', '#b77a45', '#8f5a30', 6)))
    lng.append(cyl('Cocktail', 0.04, 0.12, (3.0, 4.35, 0.48), mat_glass('cocktail', '#ff9a52', 0.0), r2=0.05))
    lng.append(sphere('Orange slice', 0.025, (3.04, 4.33, 0.6), mat_plain('orange', '#f28a1a', rough=0.4)))
    room.prop('Sun loungers', lng)
    return room


def build_salon():
    reset(samples=128, exposure=-1.0)
    camera(CAM_H, HORIZON, LENS)
    back, half = 6.4, 4.6
    room = Room('yacht-salon', round(px((0, back, 0))[1]))
    sea_and_sky(sun_rot=-20, sun_el=5)
    floor = mat_planks('salon-floor', '#c9a77f', '#b18d65', '#3a2a1c', plank=(1.8, 0.14), rough=0.25, coat=0.6)
    plane('Floor', (2 * half, back + 1), (0, (back - 1) / 2, 0), floor)
    room.floor_catcher(bpy.data.objects['Floor'])
    rug = mat_textured('rug', '#d8cdb8', '#c5b89f', 50, 0.95, bump=0.2, sheen=0.5)
    box('Rug', (3.6, 2.6, 0.012), (0.2, 4.9, 0), rug, bev=0.004)
    white = mat_plain('salon-white', '#f1ede4', rough=0.35)
    oak = mat_wood('salon-oak', '#a87c52', '#7a5434', 6, rough=0.3, coat=0.6, axis='X', distortion=2)
    steel = mat_plain('salon-steel', '#d8dadd', metal=1, rough=0.15)
    # window wall: panoramic glass between slim oak columns, low cabinet below
    glass = mat_glass('salon-glass', '#dbe9ec', 0.01)
    box('Window glass', (2 * half, 0.03, 1.55), (0, back, 0.75), glass)
    box('Sill cabinet', (2 * half, 0.45, 0.75), (0, back - 0.15, 0), oak, bev=0.01)
    box('Sill top', (2 * half, 0.5, 0.04), (0, back - 0.15, 0.75), white, bev=0.01)
    box('Header', (2 * half, 0.3, 1.2), (0, back, 2.3), white)
    for k in range(7):
        x = -half + k * (2 * half / 6)
        box(f'Mullion {k}', (0.14, 0.2, 1.6), (x, back, 0.75), oak, bev=0.01)
    for sx in (-1, 1):
        box(f'Side wall {sx}', (0.2, back + 1, 3.5), (sx * (half + 0.1), back / 2, 0), oak)
    ceil = plane('Ceiling', (2 * half, back + 1), (0, back / 2, 2.55), white, rot=(180, 0, 0))
    box('Ceiling cove', (2 * half, 0.05, 0.05), (0, back - 0.25, 2.48), mat_emit('cove', '#ffd8a6', 10))
    for x in (-3, -1, 1, 3):
        for y in (3.2, 5.2):
            cyl(f'Salon downlight {x}{y}', 0.05, 0.01, (x, y, 2.545), mat_emit('salon-dl', '#ffe6c2', 18))
            spot_light(f'Salon spot {x}{y}', (x, y, 2.53), 45, (1, 0.86, 0.68), 70, 0.9, radius=0.05)
    # artwork? no: a long low credenza with a sculpture and orchids on the left, a wine wall on the right
    box('Credenza', (1.6, 0.42, 0.5), (-2.9, back - 0.48, 0), mat_plain('credenza', '#2b2622', rough=0.3, coat=0.6), bev=0.01)
    orchid = mat_plain('orchid', '#f6f0f5', rough=0.5)
    cyl('Orchid pot', 0.09, 0.15, (-3.3, back - 0.48, 0.5), white, r2=0.07)
    for k in range(7):
        sphere(f'Orchid {k}', 0.04, (-3.3 + 0.03 * k, back - 0.5, 0.8 + 0.05 * k), orchid, scale=(1.3, 0.5, 1))
    rod('Orchid stem', (-3.3, back - 0.48, 0.6), (-3.1, back - 0.5, 1.15), 0.006, mat_plain('stem', '#3b5e2b'))
    sphere('Sculpture', 0.16, (-2.5, back - 0.48, 0.68), mat_plain('bronze-sculpt', '#9a6a3a', metal=1, rough=0.25), scale=(0.7, 0.7, 1.2))
    # the bar along the right with lit shelves behind
    bx = 2.9
    shelf = mat_emit('shelf-glow', '#ffcf8f', 3)
    box('Bar back', (1.9, 0.3, 2.3), (bx, back - 0.2, 0), mat_plain('bar-back', '#3a2c22', rough=0.35, coat=0.5))
    for k in range(4):
        box(f'Shelf {k}', (1.7, 0.25, 0.02), (bx, back - 0.55, 0.95 + k * 0.33), mat_plain('shelf', '#efe6d6', rough=0.3))
        box(f'Shelf light {k}', (1.7, 0.02, 0.01), (bx, back - 0.66, 0.94 + k * 0.33), shelf)
        random.seed(k)
        for j in range(9):
            c = random.choice(['#3b1f12', '#14351f', '#d8b27a', '#6b1d24', '#e8e1c8', '#20314f'])
            h = random.uniform(0.18, 0.3)
            cyl(f'Bottle {k}{j}', 0.035, h, (bx - 0.75 + j * 0.185, back - 0.55, 0.97 + k * 0.33), mat_plain(f'b{k}{j}', c, rough=0.08, coat=1), r2=0.03)
    point_light('Bar glow', (bx, back - 1.0, 1.6), 60, (1, 0.8, 0.55), 0.3)

    # ---- props: the sofa (left) and the bar counter with stools (front right)
    leather = mat_textured('cream-leather', '#efe6d4', '#ddd1b9', 14, 0.45, bump=0.06, sheen=0.2, coat=0.2)
    sofa = []
    sx_, sy_ = -2.35, 5.0
    sofa.append(box('Sofa base', (2.6, 0.95, 0.42), (sx_, sy_, 0.05), leather, bev=0.06))
    sofa.append(box('Sofa plinth', (2.5, 0.85, 0.06), (sx_, sy_, 0), mat_plain('plinth', '#2b2622', rough=0.3)))
    sofa.append(box('Sofa back', (2.6, 0.25, 0.5), (sx_, sy_ + 0.38, 0.45), leather, bev=0.08))
    for k in range(3):
        sofa.append(box(f'Sofa seat {k}', (0.82, 0.75, 0.14), (sx_ - 0.85 + k * 0.85, sy_ - 0.06, 0.45), leather, bev=0.06))
    for sx in (-1, 1):
        sofa.append(box(f'Sofa arm {sx}', (0.2, 0.95, 0.62), (sx_ + sx * 1.28, sy_, 0.05), leather, bev=0.07))
    for k, c in enumerate(('#1f5f7a', '#c9a24d', '#1f5f7a')):
        sofa.append(box(f'Cushion {k}', (0.42, 0.14, 0.4), (sx_ - 0.8 + k * 0.8, sy_ + 0.22, 0.6), mat_textured(f'pillow{k}', c, c, 20, 0.9, bump=0.15, sheen=0.5), rot=(-12, 0, 6 - 6 * k), bev=0.06))
    sofa.append(box('Coffee table', (1.4, 0.7, 0.05), (sx_ + 0.1, sy_ - 1.0, 0.36), mat_marble('table-marble'), bev=0.015))
    sofa.append(box('Coffee base', (1.1, 0.45, 0.36), (sx_ + 0.1, sy_ - 1.0, 0), oak, bev=0.01))
    sofa.append(cyl('Bowl', 0.16, 0.07, (sx_ - 0.1, sy_ - 1.0, 0.41), mat_plain('bowl', '#1f2b38', rough=0.2, coat=1), r2=0.2))
    for k in range(4):
        sofa.append(sphere(f'Lemon {k}', 0.04, (sx_ - 0.15 + k * 0.04, sy_ - 1.0 + (k % 2) * 0.03, 0.48), mat_plain('lemon', '#e8c93a', rough=0.4)))
    room.prop('Salon sofa', sofa)

    bar = []
    cx, cy = 2.85, 4.75
    bar.append(box('Counter front', (2.0, 0.6, 1.02), (cx, cy, 0), mat_wood('bar-front', '#7a5434', '#5a3b22', 8, rough=0.3, coat=0.7, axis='Z', distortion=2), bev=0.015))
    bar.append(box('Counter top', (2.15, 0.75, 0.05), (cx, cy + 0.05, 1.02), mat_marble('bar-marble', '#f2ede4', '#9a8f80'), bev=0.015))
    bar.append(box('Counter footrail', (2.0, 0.04, 0.04), (cx, cy - 0.36, 0.22), steel, bev=0.01))
    bar.append(box('Counter strip', (1.95, 0.02, 0.02), (cx, cy - 0.31, 0.98), mat_emit('bar-strip', '#ffcf8f', 6)))
    for k in range(3):
        x = cx - 0.65 + k * 0.65
        bar.append(cyl(f'Stool seat {k}', 0.2, 0.08, (x, cy - 0.55, 0.72), leather, bev=0.02))
        bar.append(cyl(f'Stool post {k}', 0.03, 0.72, (x, cy - 0.55, 0), steel))
        bar.append(cyl(f'Stool foot {k}', 0.2, 0.02, (x, cy - 0.55, 0), steel))
        bar.append(cyl(f'Stool ring {k}', 0.17, 0.015, (x, cy - 0.55, 0.3), steel, r2=0.17))
    bar.append(cyl('Wine glass', 0.035, 0.18, (cx - 0.4, cy + 0.05, 1.07), mat_glass('wine-glass', '#f7f2f0', 0.0), r2=0.04))
    bar.append(cyl('Wine', 0.032, 0.06, (cx - 0.4, cy + 0.05, 1.15), mat_plain('wine', '#5a0f1c', rough=0.05, coat=1)))
    bar.append(cyl('Shaker', 0.045, 0.22, (cx + 0.5, cy + 0.12, 1.07), steel, r2=0.04))
    room.prop('Salon bar', bar)
    area_light('Fill', (0, 1.0, 2.2), (4, 1), 120, (1.0, 0.92, 0.85), rot=(-75, 0, 0))
    return room


if __name__ == '__main__':
    which = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not which or 'deck' in which:
        r = build_deck(); r.render(); r.export(bloom=0.3)
    if not which or 'salon' in which:
        r = build_salon(); r.render(); r.export(bloom=0.3)
