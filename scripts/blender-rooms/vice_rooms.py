"""Vice City nightlife and money rooms, rendered into the EP2 location slots they replace.

    python scripts/blender-rooms/vice_rooms.py <room> [--quick]

Rooms (EP2 slot -> Vice City place); layer names are kept so the layouts and tile shots still find them:
    club          The Flamingo Room, stage side
    club-bar      The Flamingo Room, bar (the sign's name is drawn by location-signs.tsx)
    events-table  Coral Royale casino, high-limit salon
    velour-vip    The card room behind the Flamingo Room (the sign's name is drawn by location-signs.tsx)
    label-boardroom  Brickell tower offices, the boardroom
    jet-cabin     The private jet at night
    jet-stairs    The private terminal apron at night
    tourbus       Car interior: the back of the town car, driving
    livingroom    The penthouse
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from vicekit import *


CLUB_SIGN = (70, 85, 630, 170)


# ---------------------------------------------------------------- the club's stage
def build_club():
    night_reset(exposure=0.6, sky_strength=1.2)
    B = 6.6
    room = Room('club', round(px((0, B, 0))[1]))
    wall = m_plaster()
    velvet = m_velvet()
    brass = m_brass()
    wood = m_darkwood()
    plane('Floor', (20, B + 2), (0, B / 2 - 1, 0), m_terrazzo())
    box('Back wall', (20, 0.2, 4.5), (0, B + 0.1, 0), wall)
    # stage-side: curtain inside a stepped deco proscenium
    curtain('Curtain', -4.6, -0.2, B - 0.12, 3.3, velvet)
    for x in (-4.75, -0.05):
        box(f'Proscenium {x}', (0.3, 0.25, 3.0), (x, B - 0.2, 0), wall, bev=0.01)
        box(f'Proscenium trim {x}', (0.34, 0.27, 0.03), (x, B - 0.2, 3.0), brass)
    for k in range(3):
        w = 5.0 - k * 0.5
        box(f'Proscenium crown {k}', (w, 0.26, 0.14), (-2.4, B - 0.2 - k * 0.01, 3.0 + k * 0.14), wall, bev=0.006)
    # the one lit sign above the stage
    # the club's name is lit by location-signs.tsx over this board, in the city you're in
    sign_board('Club sign', CLUB_SIGN, B - 0.2)
    # bar side wall: fluted pilasters, eyebrow ledge and a backlit bottle shelf
    for x in (0.6, 4.2):
        fluted_pilaster(f'Pilaster {x}', x, B - 0.05, 2.9, mat=wall, cap=brass)
    eyebrow('Bar eyebrow', 2.4, B, 2.5, 3.4, wall)
    box('Back bar', (3.2, 0.3, 0.9), (2.4, B - 0.15, 0), wood, bev=0.01)
    box('Back panel', (3.1, 0.02, 1.0), (2.4, B - 0.01, 1.05), velvet)
    for z in (1.15, 1.6):
        box(f'Shelf {z}', (3.0, 0.22, 0.03), (2.4, B - 0.11, z), m_chrome('shelf'))
        bottles(f'Bottles {z}', 1.0, 3.8, B - 0.12, z + 0.03, seed=int(z * 10))
    for z in (1.15, 1.6):
        amber_strip(f'Shelf glow {z}', (3.0, 0.02, 0.012), (2.4, B - 0.2, z - 0.015), 4)
    spot_light('Shelf wash', (2.4, B - 0.6, 2.3), 120, hexrgb(AMBER), 80, 0.9, rot=(20, 0, 0), radius=0.2)
    mirror = mat_plain('bar-mirror', '#4a4580', metal=0.6, rough=0.45)
    box('Mirror', (3.0, 0.02, 0.5), (2.4, B - 0.02, 1.9), mirror)
    # porthole windows in the far left
    # lights
    area_light('Fill', (0, 0.5, 3.0), (8, 2), 495, hexrgb('#e0b8e0'), rot=(75, 0, 0))
    area_light('Stage wash', (-2.4, 5.0, 3.3), (3.5, 1.2), 140, hexrgb('#ffd2b8'), rot=(12, 0, 0))
    for x in (0.6, 4.2):
        cyl(f'Sconce {x}', 0.12, 0.3, (x, B - 0.16, 1.9), brass, r2=0.2)
        cyl(f'Sconce glow {x}', 0.19, 0.01, (x, B - 0.16, 2.2), mat_emit('sconce', AMBER, 5))
        spot_light(f'Sconce wash {x}', (x, B - 0.35, 2.15), 160, hexrgb(AMBER), 70, 0.9, rot=(180 - 8, 0, 0), radius=0.08)
    spot_light('Bar spot', (2.4, 3.6, 3.2), 500, hexrgb(AMBER), 60, 0.8, rot=(25, 0, 0), radius=0.2)

    # ---- props
    stage = [box('Stage', (4.6, 1.9, 0.36), (-2.4, B - 1.05, 0), mat_plain('stage-black', '#14112f', rough=0.7), bev=0.01)]
    room.prop('Small stage', stage)
    trim = [box('Stage lip', (4.64, 0.04, 0.05), (-2.4, B - 2.0, 0.33), brass, bev=0.004)]
    for k in range(9):
        trim.append(cyl(f'Footlight {k}', 0.03, 0.03, (-4.4 + k * 0.5, B - 1.98, 0.36), mat_emit('footlight', AMBER, 6)))
    room.prop('Stage trim', trim)
    kit = []
    kx, ky, kz = -2.7, B - 0.55, 0.36
    shell = mat_plain('drum-shell', '#3a1834', rough=0.3, coat=0.8)
    head = mat_plain('drum-head', '#e8e2d6', rough=0.6)
    kit.append(cyl('Kick', 0.26, 0.4, (kx, ky, kz + 0.26), shell, rot=(90, 0, 0)))
    kit.append(cyl('Kick head', 0.255, 0.01, (kx, ky - 0.205, kz + 0.26), head, rot=(90, 0, 0)))
    kit.append(cyl('Snare', 0.17, 0.12, (kx + 0.45, ky - 0.1, kz + 0.55), shell))
    kit.append(cyl('Floor tom', 0.2, 0.36, (kx - 0.5, ky, kz + 0.18), shell))
    for dx, h in ((0.6, 0.9), (-0.65, 1.05)):
        kit.append(rod(f'Cymbal stand {dx}', (kx + dx, ky, kz), (kx + dx, ky, kz + h), 0.008, m_chrome()))
        kit.append(cyl(f'Cymbal {dx}', 0.2, 0.004, (kx + dx, ky, kz + h), brass, r2=0.05))
    room.prop('Drum kit', kit)
    mic = []
    mx, my = -1.3, B - 1.3
    mic.append(cyl('Mic base', 0.12, 0.02, (mx, my, 0.36), m_chrome()))
    mic.append(rod('Mic pole', (mx, my, 0.36), (mx, my, 1.78), 0.01, m_chrome()))
    mic.append(box('Mic head', (0.07, 0.05, 0.1), (mx, my, 1.78), m_chrome(), bev=0.02))
    room.prop('Stage microphone', mic)
    bar = []
    bar.append(box('Bar front', (2.6, 0.6, 1.02), (2.5, B - 1.2, 0), wood, bev=0.012))
    for k in range(9):
        bar.append(box(f'Bar flute {k}', (0.08, 0.03, 0.8), (1.42 + k * 0.27, B - 1.52, 0.11), mat_plain('bar-flute', '#2a1a12', rough=0.4, coat=0.4), bev=0.02))
    bar.append(box('Bar top', (2.75, 0.7, 0.05), (2.5, B - 1.2, 1.02), mat_marble('bar-marble', '#2c2950', '#6a64a0'), bev=0.01))
    bar.append(box('Bar rail', (2.7, 0.04, 0.04), (2.5, B - 1.56, 0.98), brass, bev=0.01))
    bar.append(amber_strip('Bar glow', (2.5, 0.02, 0.02), (2.5, B - 1.54, 0.08), 8))
    bar.append(cyl('Lamp', 0.07, 0.24, (1.6, B - 1.1, 1.07), brass, r2=0.03))
    bar.append(sphere('Lamp shade', 0.1, (1.6, B - 1.1, 1.36), mat_emit('lamp-amber', AMBER, 4), scale=(1, 1, 0.6)))
    bar.append(cyl('Coupe', 0.04, 0.12, (3.1, B - 1.25, 1.07), mat_glass('coupe', '#fff2d8'), r2=0.05))
    point_light('Lamp light', (1.6, B - 1.3, 1.45), 25, hexrgb(AMBER), 0.1)
    room.prop('Bar counter', bar)
    return room


# ---------------------------------------------------------------- the club's bar
CLUB_BAR_SIGN = (660, 66, 1260, 140)   # location-signs.tsx


def stool(name, x, y, seat, chrome):
    return [cyl(name + ' base', 0.2, 0.02, (x, y, 0), chrome),
            rod(name + ' post', (x, y, 0), (x, y, 0.72), 0.022, chrome),
            cyl(name + ' ring', 0.16, 0.015, (x, y, 0.3), chrome),
            cyl(name + ' seat', 0.2, 0.08, (x, y, 0.72), seat, bev=0.02)]


def build_club_bar():
    night_reset()
    B = 6.2
    room = Room('club-bar', round(px((0, B, 0))[1]))
    wall, velvet, brass, chrome, wood = m_plaster(), m_velvet(), m_brass(), m_chrome(), m_darkwood()
    plane('Floor', (24, B + 2), (0, B / 2 - 1, 0), m_terrazzo())
    box('Back wall', (24, 0.2, 5), (0, B + 0.1, 0), wall)
    sign_board('Bar sign', CLUB_BAR_SIGN, B - 0.06)
    # back bar: velvet panel, two glass shelves of bottles, a mirror band and fluted pilasters
    box('Back bar', (9.4, 0.4, 0.95), (0, B - 0.2, 0), wood, bev=0.01)
    box('Back bar top', (9.5, 0.45, 0.04), (0, B - 0.2, 0.95), mat_marble('bb-marble', '#2c2950', '#6a64a0'), bev=0.008)
    box('Back panel', (9.4, 0.02, 1.25), (0, B - 0.01, 0.99), velvet)
    for z in (1.2, 1.68):
        box(f'Shelf {z}', (9.0, 0.24, 0.025), (0, B - 0.13, z), mat_glass('shelf-glass', '#cfd6ff'))
        amber_strip(f'Shelf glow {z}', (9.0, 0.02, 0.012), (0, B - 0.24, z - 0.012), 4)
        bottles(f'Bottles {z}', -4.4, 4.4, B - 0.13, z + 0.025, seed=int(z * 7))
    box('Mirror band', (9.4, 0.02, 0.32), (0, B - 0.02, 2.28), mat_plain('mirror', '#4a4580', metal=0.6, rough=0.45))
    for x in (-4.9, -1.6, 1.6, 4.9):
        fluted_pilaster(f'Pilaster {x}', x, B - 0.04, 3.1, w=0.42, mat=wall, cap=brass)
    eyebrow('Eyebrow', 0, B, 2.68, 12, wall, 0.32)
    for x in (-3.25, 3.25):
        spot_light(f'Shelf wash {x}', (x, B - 0.7, 2.6), 160, hexrgb(AMBER), 80, 0.9, rot=(20, 0, 0), radius=0.2)
    for k, x in enumerate((-3.3, 0, 3.3)):
        rod(f'Pendant cord {k}', (x, 4.9, 3.5), (x, 4.9, 2.25), 0.004, chrome)
        sphere(f'Pendant {k}', 0.12, (x, 4.9, 2.18), mat_emit('pendant', AMBER, 5), scale=(1, 1, 0.75))
        point_light(f'Pendant light {k}', (x, 4.9, 2.05), 45, hexrgb(AMBER), 0.12)
    area_light('Fill', (0, 0.5, 3.0), (8, 2), 385, hexrgb('#e0b8e0'), rot=(75, 0, 0))

    bar = [box('Bar front', (9.6, 0.62, 1.04), (0, 5.3, 0), wood, bev=0.012),
           box('Bar top', (9.8, 0.72, 0.05), (0, 5.3, 1.04), mat_marble('bar-marble', '#2c2950', '#6a64a0'), bev=0.01),
           box('Bar rail', (9.7, 0.04, 0.04), (0, 4.96, 0.99), brass, bev=0.01),
           amber_strip('Bar glow', (9.5, 0.02, 0.02), (0, 4.98, 0.08), 8)]
    for k in range(32):
        bar.append(box(f'Bar flute {k}', (0.09, 0.03, 0.82), (-4.65 + k * 0.3, 4.98, 0.12), mat_plain('bar-flute', '#2a1a12', rough=0.4, coat=0.4), bev=0.02))
    for k, x in enumerate((-2.6, -0.4, 2.2, 3.0)):
        bar.append(cyl(f'Coupe {k}', 0.045, 0.13, (x, 5.25, 1.09), mat_glass('coupe', '#fff2d8'), r2=0.055))
    bar.append(cyl('Ice bucket', 0.11, 0.24, (1.0, 5.3, 1.09), brass, r2=0.13))
    room.prop('Bar counter', bar)
    seat = m_leather('stool-leather')
    stools = []
    for k, x in enumerate((-2.3, -1.5, 1.5, 2.3)):
        stools += stool(f'Stool {k}', x, 4.75, seat, chrome)
    room.prop('Bar stools', stools)
    return room


# ---------------------------------------------------------------- the club's dance floor
VF_SIGN = (612, 62, 1334, 192)  # location-signs.tsx, Wall layer


def build_velour_floor():
    night_reset()
    B = 7.6
    room = Room('velour-floor', round(px((0, B, 0))[1]))
    wall, velvet, brass, chrome = m_plaster(), m_velvet(), m_brass(), m_chrome()
    plane('Floor', (30, B + 2), (0, B / 2 - 1, 0), m_terrazzo(scale=30))
    # dance floor inlay: a polished indigo field with a thin brass border
    plane('Dance floor', (7.0, 3.4), (0, 5.4, 0.002), mat_plain('dance-floor', '#1b1745', rough=0.12, coat=0.8))
    for (sx, sy, x, y) in ((7.04, 0.04, 0, 3.7), (7.04, 0.04, 0, 7.1), (0.04, 3.44, -3.5, 5.4), (0.04, 3.44, 3.5, 5.4)):
        plane(f'Inlay {x},{y}', (sx, sy), (x, y, 0.003), brass)
    box('Back wall', (30, 0.2, 6), (0, B + 0.1, 0), wall)
    sign_board('Floor sign', VF_SIGN, B - 0.06)
    # stepped deco recess behind the booth, velvet inside
    for k in range(3):
        w = 4.6 - k * 0.5
        box(f'Recess frame {k}', (w, 0.1, 0.12), (0, B - 0.05 - k * 0.04, 2.3 + k * 0.12), wall, bev=0.006)
    box('Recess velvet', (3.4, 0.02, 2.3), (0, B - 0.01, 0), velvet)
    for x in (-1.85, 1.85):
        fluted_pilaster(f'Recess pilaster {x}', x, B - 0.06, 2.3, w=0.36, mat=wall, cap=brass)
    for x in (-5.6, -3.7, 3.7, 5.6):
        fluted_pilaster(f'Pilaster {x}', x, B - 0.04, 3.6, w=0.42, mat=wall, cap=brass)
        cyl(f'Sconce {x}', 0.12, 0.3, (x, B - 0.2, 2.1), brass, r2=0.2)
        cyl(f'Sconce glow {x}', 0.19, 0.01, (x, B - 0.2, 2.4), mat_emit('sconce', AMBER, 5))
        spot_light(f'Sconce wash {x}', (x, B - 0.4, 2.35), 180, hexrgb(AMBER), 70, 0.9, rot=(172, 0, 0), radius=0.08)
    # portholes either side
    for x in (-4.65, 4.65):
        cyl(f'Porthole {x}', 0.36, 0.06, (x, B - 0.02, 1.7), brass, rot=(90, 0, 0), verts=48)
        cyl(f'Porthole glass {x}', 0.31, 0.07, (x, B - 0.03, 1.7), mat_emit('porthole', '#2a3070', 0.6), rot=(90, 0, 0), verts=48)
    area_light('Fill', (0, 0.5, 3.4), (10, 2), 495, hexrgb('#e0b8e0'), rot=(75, 0, 0))
    area_light('Booth wash', (0, B - 1.6, 3.5), (3, 1), 220, hexrgb(AMBER), rot=(18, 0, 0))
    spot_light('Floor pool', (0, 5.3, 4.2), 450, hexrgb('#ffd9b0'), 60, 0.9, radius=0.3)

    booth = []
    booth.append(box('Booth riser', (3.4, 1.3, 0.3), (0, B - 0.75, 0), mat_plain('riser', '#15122f', rough=0.7), bev=0.01))
    booth.append(box('Booth riser lip', (3.44, 0.03, 0.03), (0, B - 1.4, 0.28), brass))
    booth.append(box('Booth', (2.6, 0.7, 1.05), (0, B - 1.05, 0.3), wood_m := m_darkwood('booth-wood'), bev=0.015))
    booth.append(box('Booth top', (2.7, 0.78, 0.05), (0, B - 1.05, 1.35), mat_plain('booth-top', '#111024', rough=0.3), bev=0.01))
    booth.append(box('Booth front panel', (0.5, 0.02, 0.5), (0, B - 1.41, 0.58), mat_plain('booth-panel', '#1a1640', rough=0.6), bev=0.006))
    for k in range(10):
        booth.append(box(f'Booth flute {k}', (0.07, 0.03, 0.85), (-1.2 + k * 0.27 + (0.27 if k >= 5 else 0) - 0.135, B - 1.41, 0.4), mat_plain('booth-flute', '#2a1a12', rough=0.4, coat=0.4), bev=0.02))
    for x in (-0.55, 0.55):
        booth.append(cyl(f'Deck {x}', 0.16, 0.03, (x, B - 1.05, 1.4), mat_plain('deck', '#202030', metal=0.6, rough=0.3)))
        booth.append(cyl(f'Deck ring {x}', 0.165, 0.005, (x, B - 1.05, 1.432), mat_emit('deck-on', CYAN, 3)))
    booth.append(box('Mixer', (0.36, 0.3, 0.05), (0, B - 1.05, 1.4), mat_plain('mixer', '#18182a', rough=0.4), bev=0.006))
    room.prop('DJ booth', booth)
    room.booth_panel = (0, B - 1.42, 0.83)
    return room


# ---------------------------------------------------------------- the Flamingo Room casino
def roulette(name, x, y, felt, wood, brass):
    o = [box(name + ' base', (2.2, 0.9, 0.7), (x, y, 0), wood, bev=0.02),
         box(name + ' felt', (2.1, 0.8, 0.03), (x, y, 0.7), felt, bev=0.005),
         box(name + ' rail front', (2.24, 0.08, 0.08), (x, y - 0.45, 0.68), m_leather('rail-leather', '#2a1d3e', '#22182f'), bev=0.03),
         cyl(name + ' wheel bowl', 0.34, 0.14, (x - 0.75, y + 0.05, 0.7), wood, r2=0.3),
         cyl(name + ' wheel', 0.27, 0.03, (x - 0.75, y + 0.05, 0.83), mat_plain('wheel-face', '#3a1a1a', rough=0.3, coat=0.8)),
         cyl(name + ' turret', 0.04, 0.12, (x - 0.75, y + 0.05, 0.85), brass, r2=0.015)]
    # chalk layout lines on the felt
    for k in range(6):
        o.append(box(f'{name} line {k}', (0.012, 0.6, 0.002), (x - 0.25 + k * 0.22, y, 0.732), mat_plain('chalk', '#cfe8e2', rough=0.9)))
    random.seed(len(name))
    chip_cols = ('#FFC872', '#d9a24a', '#f1eef8', '#2c2563', '#8a2846')
    for k in range(7):
        cx, cy = x - 0.2 + random.uniform(0, 1.0), y + random.uniform(-0.25, 0.25)
        n = random.randint(2, 9)
        c = random.choice(chip_cols)
        o.append(cyl(f'{name} chips {k}', 0.025, 0.006 * n, (cx, cy, 0.732), mat_plain('chip-' + c, c, rough=0.4), verts=20))
    return o


def card_table(name, x, y, felt, wood, brass, chairs=True, round_top=False):
    o = []
    if round_top:
        o.append(cyl(name + ' pedestal', 0.18, 0.66, (x, y, 0), wood, r2=0.12))
        o.append(cyl(name + ' top', 0.78, 0.06, (x, y, 0.66), m_leather('card-rail', '#2a1d3e', '#22182f'), bev=0.02))
        o.append(cyl(name + ' felt', 0.66, 0.065, (x, y, 0.665), felt))
    else:
        o.append(box(name + ' base', (1.6, 0.8, 0.7), (x, y, 0), wood, bev=0.03))
        o.append(box(name + ' felt', (1.5, 0.7, 0.03), (x, y, 0.7), felt, bev=0.005))
        o.append(box(name + ' rail', (1.64, 0.08, 0.07), (x, y - 0.4, 0.69), m_leather('card-rail', '#2a1d3e', '#22182f'), bev=0.03))
    top = 0.735 if round_top else 0.732
    random.seed(len(name) + 7)
    card = mat_plain('card', '#f4efe4', rough=0.5)
    back = mat_plain('card-back', '#3a2a6e', rough=0.5)
    for k in range(6):
        a = random.uniform(-30, 30)
        o.append(box(f'{name} card {k}', (0.06, 0.09, 0.002), (x - 0.45 + k * 0.18, y - 0.15 + random.uniform(-0.05, 0.05), top + 0.001 * k), card if k % 3 else back, rot=(0, 0, a)))
    chip_cols = ('#FFC872', '#d9a24a', '#f1eef8', '#2c2563')
    for k in range(5):
        c = chip_cols[k % 4]
        o.append(cyl(f'{name} chips {k}', 0.022, 0.006 * random.randint(3, 10), (x - 0.4 + k * 0.2, y + 0.15, top), mat_plain('chip-' + c, c, rough=0.4), verts=20))
    return o


def club_chair(name, x, y, leather, wood, face=0):
    return [box(name + ' seat', (0.55, 0.55, 0.16), (x, y, 0.32), leather, bev=0.05),
            box(name + ' back', (0.55, 0.14, 0.55), (x, y + 0.24, 0.42), leather, rot=(-6, 0, 0), bev=0.05),
            box(name + ' plinth', (0.5, 0.5, 0.32), (x, y, 0), wood, bev=0.02)]


def build_casino():
    night_reset()
    B = 7.4
    room = Room('casino-floor', round(px((0, B, 0))[1]))
    wall, velvet, brass, chrome, wood = m_plaster(), m_velvet(), m_brass(), m_chrome(), m_darkwood()
    felt = m_felt()
    plane('Floor', (30, B + 2), (0, B / 2 - 1, 0), m_terrazzo(scale=30))
    plane('Carpet', (12, 3.2), (0, 5.9, 0.002), mat_textured('casino-carpet', '#2a1f5a', '#1e1748', scale=14, rough=0.95, bump=0.2, sheen=0.05))
    box('Back wall', (30, 0.2, 6), (0, B + 0.1, 0), wall)
    # tall arched mirrors between fluted pilasters, the one lit sign over the middle arch
    niche = m_velvet('niche-velvet', '#2a2260', '#211b50')
    for k, x in enumerate((-4.2, -1.4, 1.4, 4.2)):
        box(f'Arch niche {k}', (1.6, 0.03, 1.9), (x, B - 0.02, 0.4), niche)
        cyl(f'Arch top {k}', 0.8, 0.03, (x, B - 0.02, 2.3), niche, rot=(90, 0, 0), verts=48)
        cyl(f'Arch frame {k}', 0.86, 0.025, (x, B - 0.005, 2.3), brass, rot=(90, 0, 0), verts=48)
        box(f'Arch cove {k}', (1.5, 0.02, 0.02), (x, B - 0.05, 0.42), mat_emit('arch-cove', AMBER, 2.5))
    for x in (-5.6, -2.8, 0.0, 2.8, 5.6):
        fluted_pilaster(f'Pilaster {x}', x, B - 0.06, 3.9, w=0.44, mat=wall, cap=brass)
    neon('Casino sign', 'Flamingo Room', (0, B - 0.25, 2.95), 0.46, 'bodoni-italic', MAGENTA, light=55)
    # deco chandelier: stacked brass rings with amber glass
    for x in (-2.3, 2.3):
        for k in range(3):
            r = 0.34 - k * 0.09
            cyl(f'Chandelier ring {x} {k}', r, 0.03, (x, 6.0, 2.45 + k * 0.1), brass, verts=48)
            cyl(f'Chandelier glass {x} {k}', r - 0.02, 0.08, (x, 6.0, 2.37 + k * 0.1), mat_emit('chand-glass', AMBER, 2.2), verts=48)
        rod(f'Chandelier rod {x}', (x, 6.0, 2.7), (x, 6.0, 4.0), 0.012, brass)
        point_light(f'Chandelier light {x}', (x, 6.0, 2.3), 90, hexrgb(AMBER), 0.3)
    area_light('Fill', (0, 0.5, 3.4), (10, 2), 495, hexrgb('#e0b8e0'), rot=(75, 0, 0))


    room.prop('Roulette table', roulette('Roulette', -2.35, 5.9, felt, wood, brass))
    room.prop('Card table', card_table('Blackjack', 2.45, 5.9, felt, wood, brass))
    rope = []
    rope_m = mat_textured('rope-velvet', '#5a2a6e', '#4a2260', scale=40, rough=0.7, sheen=1)
    posts = (-1.2, 1.2)
    for x in posts:
        rope += [cyl(f'Post base {x}', 0.14, 0.03, (x, 6.6, 0), brass), rod(f'Post {x}', (x, 6.6, 0), (x, 6.6, 0.92), 0.025, brass), sphere(f'Post top {x}', 0.045, (x, 6.6, 0.95), brass)]
    for k in range(24):
        t0, t1 = k / 24, (k + 1) / 24
        def pt(t):
            return (posts[0] + (posts[1] - posts[0]) * t, 6.6, 0.88 - 0.22 * math.sin(math.pi * t))
        rope.append(rod(f'Rope {k}', pt(t0), pt(t1), 0.022, rope_m))
    room.prop('Velvet rope', rope)
    return room


def build_cardroom():
    night_reset()
    B = 6.4
    room = Room('casino-cardroom', round(px((0, B, 0))[1]))
    wall, velvet, brass, wood = m_plaster(), m_velvet(), m_brass(), m_darkwood()
    felt = m_felt()
    plane('Floor', (24, B + 2), (0, B / 2 - 1, 0), mat_planks('cardroom-floor', '#3a2418', '#2a180f', '#140b06', plank=(1.4, 0.14), rough=0.35, coat=0.4))
    plane('Rug', (5, 3), (0, 5.1, 0.002), mat_textured('cardroom-rug', '#2a1f5a', '#221a4c', scale=10, rough=0.95, bump=0.2, sheen=0.05))
    bw = box('Back wall', (24, 0.2, 5), (0, B + 0.1, 0), velvet)
    window_hole(bw, -1.6, 1.6, B + 0.1, 1.1, 2.9)
    box('Wainscot', (24, 0.08, 1.0), (0, B - 0.02, 0), wood, bev=0.01)
    box('Wainscot cap', (24, 0.12, 0.04), (0, B - 0.03, 1.0), brass)
    # a tall window over the bay at night, blinds half down
    city_window('Bay window', -1.6, 1.6, B - 0.05, 1.1, 2.9, seed=9, towers=14)
    for k in range(9):
        box(f'Blind {k}', (3.2, 0.02, 0.06), (0, B - 0.12, 2.9 - k * 0.085), mat_plain('blind', '#2a2550', rough=0.6), rot=(25, 0, 0))
    for x in (-1.7, 1.7):
        box(f'Window jamb {x}', (0.12, 0.2, 1.9), (x, B - 0.08, 1.05), wood, bev=0.01)
    box('Window head', (3.5, 0.22, 0.12), (0, B - 0.08, 2.95), wood, bev=0.01)
    # framed race-day prints, a humidor cabinet, the safe
    for x in (-4.0, 4.0):
        box(f'Print {x}', (0.8, 0.03, 0.6), (x, B - 0.03, 1.5), brass, bev=0.005)
        box(f'Print art {x}', (0.7, 0.03, 0.5), (x, B - 0.05, 1.55), mat_plain('print-art', '#3a3466', rough=0.7))
    box('Humidor', (0.9, 0.5, 1.6), (-3.0, B - 0.3, 0), wood, bev=0.01)
    box('Humidor glass', (0.7, 0.02, 0.9), (-3.0, B - 0.56, 0.6), mat_glass('humidor-glass', '#ffe6c0', 0.05))
    point_light('Humidor light', (-3.0, B - 0.3, 1.3), 6, hexrgb(AMBER), 0.05)
    box('Safe', (0.7, 0.6, 0.9), (3.1, B - 0.35, 0), mat_plain('safe', '#22203a', metal=0.6, rough=0.4), bev=0.02)
    cyl('Safe dial', 0.08, 0.03, (3.1, B - 0.66, 0.55), brass, rot=(90, 0, 0))
    area_light('Fill', (0, 0.5, 3.0), (8, 2), 275, hexrgb('#e0b8e0'), rot=(75, 0, 0))

    table = card_table('Poker', 0, 5.2, felt, wood, brass, round_top=True)
    # the one hanging lamp over the felt
    table.append(rod('Lamp cord', (0, 5.2, 3.6), (0, 5.2, 1.75), 0.006, brass))
    table.append(cyl('Lamp shade', 0.42, 0.22, (0, 5.2, 1.55), mat_plain('lamp-shade', '#1a3b3a', rough=0.4, coat=0.6), r2=0.12, verts=48))
    table.append(cyl('Lamp glow', 0.4, 0.005, (0, 5.2, 1.55), mat_emit('lamp-under', AMBER, 6), verts=48))
    spot_light('Felt light', (0, 5.2, 1.5), 110, hexrgb('#ffe2bf'), 80, 0.6, radius=0.2)
    room.prop('Bottle table', table)
    leather = m_leather('booth-leather', '#3a2a5e', '#2c2050')
    ban = [box('Banquette seat', (3.6, 0.7, 0.45), (-2.9, 5.85, 0), leather, bev=0.06),
           box('Banquette back', (3.6, 0.2, 0.75), (-2.9, 6.2, 0.4), leather, bev=0.07)]
    for k in range(5):
        ban.append(box(f'Banquette tuft {k}', (0.66, 0.06, 0.62), (-4.35 + k * 0.72, 6.09, 0.48), leather, bev=0.05))
    room.prop('Banquette', ban)
    chairs = []
    chairs += club_chair('Chair right', 1.2, 5.6, leather, wood)
    chairs += club_chair('Chair right 2', 2.3, 5.7, leather, wood)
    room.prop('Velvet rope', chairs)
    return room


# ---------------------------------------------------------------- Brickell tower offices
def build_boardroom():
    night_reset()
    B = 6.8
    room = Room('label-boardroom', round(px((0, B, 0))[1]))
    wall, brass, chrome, wood = m_plaster('office-plaster', '#25205a', '#1e1a4c'), m_brass(), m_chrome(), m_darkwood()
    plane('Floor', (24, B + 2), (0, B / 2 - 1, 0), mat_textured('office-carpet', '#221d4e', '#1b173f', scale=40, rough=0.95, bump=0.2))
    plane('Ceiling', (24, B + 2), (0, B / 2 - 1, 3.4), wall, rot=(180, 0, 0))
    # floor-to-ceiling glass over Brickell and the bay, one pink crown far off on a tower
    city_window('Skyline', -6.6, 6.6, B, 0.02, 3.4, seed=21, towers=34)
    box('Sill', (14, 0.3, 0.05), (0, B - 0.15, 0), mat_plain('sill', '#14112f', rough=0.4))
    box('Crown tower', (9, 4, 26), (3.2, B + 72, -12), mat_plain('crown-tower', '#1c1946', rough=0.8))
    neon('Tower crown', 'BRICKELL', (3.2, B + 69.9, 11.5), 2.0, 'josefin', RED, strength=14, light=0, spacing=1.2)
    area_light('Fill', (0, 0.5, 3.2), (8, 2), 600, hexrgb('#e0b8e0'), rot=(75, 0, 0))
    for x in (-2.2, 0, 2.2):
        cyl(f'Downlight {x}', 0.08, 0.01, (x, 5.4, 3.39), mat_emit('downlight', '#ffe2bf', 8))
        spot_light(f'Down {x}', (x, 5.4, 3.38), 380, hexrgb('#ffe2bf'), 60, 0.8, radius=0.06)

    table = [box('Table top', (5.6, 1.3, 0.06), (0, 5.6, 0.74), mat_wood('table-wood', '#5a341f', '#2a160c', 5, rough=0.2, coat=0.9, axis='X'), bev=0.02)]
    for x in (-2.2, 2.2):
        table.append(box(f'Table leg {x}', (0.12, 0.9, 0.74), (x, 5.6, 0), chrome, bev=0.01))
    table.append(box('Table inlay', (5.4, 0.04, 0.003), (0, 5.6, 0.8), brass))
    for x in (-1.6, 0.2, 1.8):
        table.append(box(f'Folder {x}', (0.3, 0.22, 0.02), (x, 5.3, 0.8), mat_plain('folder', '#e9e2d4', rough=0.6), rot=(0, 0, 8)))
    table.append(cyl('Water carafe', 0.06, 0.26, (-0.6, 5.7, 0.8), mat_glass('carafe'), r2=0.04))
    room.prop('Boardroom table', table)
    leather = m_leather('board-leather', '#2c2346', '#221b38')
    chairs = []
    for k, x in enumerate((-2.0, -1.0, 0.0, 1.0, 2.0)):
        chairs += [box(f'Chair back {k}', (0.5, 0.1, 0.75), (x, 6.42, 0.5), leather, rot=(8, 0, 0), bev=0.04),
                   box(f'Chair seat {k}', (0.5, 0.48, 0.1), (x, 6.2, 0.46), leather, bev=0.03),
                   rod(f'Chair post {k}', (x, 6.2, 0.05), (x, 6.2, 0.46), 0.025, chrome),
                   cyl(f'Chair foot {k}', 0.28, 0.03, (x, 6.2, 0.0), chrome)]
    room.prop('Boardroom chairs', chairs)
    return room


LOBBY_SIGN = (1390, 178, 1880, 250)  # location-signs.tsx


def build_lobby():
    night_reset()
    B = 7.4
    room = Room('label-lobby', round(px((0, B, 0))[1]))
    wall, brass, chrome, wood = m_plaster('lobby-plaster', '#25205a', '#1e1a4c'), m_brass(), m_chrome(), m_darkwood()
    plane('Floor', (30, B + 2), (0, B / 2 - 1, 0), m_terrazzo('lobby-terrazzo', base='#2e2a5a', scale=24))
    bw = box('Back wall', (30, 0.2, 7), (0, B + 0.1, 0), mat_marble('lobby-marble', '#2a2654', '#3a3570', scale=1.5, rough=0.35))
    window_hole(bw, -1.2, 3.8, B + 0.1, 0.6, 3.6)
    sign_board('Lobby sign', LOBBY_SIGN, B - 0.06)
    # brass elevator bank with stepped deco crowns
    for k, x in enumerate((-4.4, -2.6)):
        box(f'Elevator frame {k}', (1.3, 0.12, 2.6), (x, B - 0.06, 0), brass, bev=0.01)
        box(f'Elevator doors {k}', (1.1, 0.04, 2.4), (x, B - 0.13, 0), mat_plain('elevator', '#6e5426', metal=0.7, rough=0.45), bev=0.004)
        box(f'Elevator seam {k}', (0.01, 0.05, 2.4), (x, B - 0.155, 0), mat_plain('seam', '#2a1f10'))
        stepped_crown(f'Elevator crown {k}', x, B - 0.06, 2.6, 1.3, brass, steps=3, step_h=0.1)
        cyl(f'Elevator lamp {k}', 0.04, 0.02, (x, B - 0.2, 2.98), mat_emit('floor-lamp', AMBER, 6), rot=(90, 0, 0))
    # double-height window strip over Biscayne
    city_window('Lobby window', -1.2, 3.8, B - 0.02, 0.6, 3.6, seed=4, towers=16)
    for x in (-1.3, 3.9):
        fluted_pilaster(f'Pilaster {x}', x, B - 0.08, 4.2, w=0.46, mat=wall, cap=brass)
    eyebrow('Eyebrow', 0, B, 4.2, 14, wall, 0.4)
    area_light('Fill', (0, 0.5, 3.6), (10, 2), 495, hexrgb('#e0b8e0'), rot=(75, 0, 0))
    for x in (-3.5, 1.3):
        cyl(f'Downlight {x}', 0.1, 0.01, (x, 5.6, 4.5), mat_emit('downlight', '#ffe2bf', 8))
        spot_light(f'Down {x}', (x, 5.6, 4.4), 350, hexrgb('#ffe2bf'), 60, 0.8, radius=0.08)

    desk = [box('Desk', (2.8, 0.8, 1.05), (3.2, 5.7, 0), wood, bev=0.03),
            box('Desk top', (2.9, 0.9, 0.05), (3.2, 5.7, 1.05), mat_marble('desk-marble', '#ece6dc', '#8f8677'), bev=0.01),
            amber_strip('Desk glow', (2.6, 0.02, 0.02), (3.2, 5.28, 0.06), 6)]
    for k in range(9):
        desk.append(box(f'Desk flute {k}', (0.1, 0.03, 0.85), (2.0 + k * 0.3, 5.29, 0.1), mat_plain('desk-flute', '#2a1a12', rough=0.4, coat=0.4), bev=0.02))
    desk.append(box('Desk monitor', (0.5, 0.04, 0.32), (3.6, 5.85, 1.12), mat_plain('monitor', '#121218', rough=0.3)))
    desk.append(cyl('Desk orchid pot', 0.08, 0.14, (2.3, 5.7, 1.1), mat_plain('pot', '#f1eef8', rough=0.3, coat=0.5)))
    for k in range(4):
        desk.append(sphere(f'Orchid {k}', 0.035, (2.3 + 0.03 * k, 5.7, 1.4 + 0.05 * k), mat_plain('orchid', '#f1eef8', rough=0.5)))
    room.prop('Reception desk', desk)
    bench = [box('Bench', (2.0, 0.55, 0.42), (-2.9, 5.8, 0), m_leather('lobby-bench', '#3a2a5e', '#2c2050'), bev=0.08),
             box('Bench plinth', (1.9, 0.45, 0.08), (-2.9, 5.8, 0), brass)]
    room.prop('Signing table', bench)
    return room


# ---------------------------------------------------------------- the private jet at night
def build_jet_night():
    import jet
    night_reset(sky='#16152c', sky_strength=0.5)
    back = 5.9
    room = Room('jet-cabin', round(px((0, back, 0))[1]))
    lining = mat_textured('cabin-suede', '#2a2558', '#231f4c', scale=10, rough=0.85, bump=0.04, sheen=0.05)
    wood = mat_wood('jet-wood', '#5a341f', '#2e180c', 9, rough=0.15, coat=1.0, axis='X', distortion=2)
    carpet = mat_textured('jet-carpet', '#221e44', '#1b1838', scale=80, rough=0.95, bump=0.3, sheen=0.05)
    leather = mat_textured('jet-leather', '#e2d6c0', '#cfc0a4', scale=16, rough=0.42, bump=0.06, sheen=0.2, coat=0.15)
    brass = m_brass('jet-brass')
    plane('Floor', (12, back + 1), (0, (back - 1) / 2, 0), carpet)
    wall = box('Cabin wall', (14, 0.25, 1.75), (0, back + 0.12, 0), lining)
    box('Dado', (14, 0.1, 0.62), (0, back - 0.02, 0), wood, bev=0.01)
    box('Dado cap', (14, 0.14, 0.035), (0, back - 0.03, 0.62), brass, bev=0.006)
    for k in range(10):
        a = math.radians(k * 9)
        box(f'Curve {k}', (14, 0.1, 0.1), (0, back - (1 - math.cos(a)) * 0.55 + 0.05, 1.75 + math.sin(a) * 0.55), lining, rot=(-k * 9, 0, 0))
    plane('Ceiling', (14, back), (0, back / 2 - 0.5, 2.3), lining, rot=(180, 0, 0))
    amber_strip('Ceiling LED', (14, 0.03, 0.02), (0, back - 0.62, 2.25), 6)
    for i, x in enumerate([-1.65, -0.55, 0.55, 1.65, 2.75, 3.85]):
        c = cyl(f'Window cut {i}', 0.17, 0.8, (x, back + 0.5, 1.18), None, rot=(90, 0, 0), verts=48)
        c.scale = (1, 1.45, 1)
        boolean_cut(wall, c)
        fr = cyl(f'Window frame {i}', 0.215, 0.05, (x, back, 1.18), mat_plain('frame', '#d9d2c4', rough=0.4), rot=(90, 0, 0), verts=48)
        fr.scale = (1, 1.4, 1)
        boolean_cut(fr, c)
        box(f'Shade {i}', (0.3, 0.02, 0.14), (x, back + 0.05, 1.36), mat_plain('shade', '#2a2558', rough=0.6))
    # outside: indigo night, a moonlit cloud deck and the lights of a coast far below through the gaps
    world_sky(sun_elevation=2.5, sun_rotation=-40, strength=0.35)
    clouds = mat_textured('cloud-dusk', '#ffd9c8', '#c9a0c8', scale=0.08, rough=1, bump=0.6, contrast=(0.35, 0.75))
    random.seed(11)
    for k in range(90):
        y = random.uniform(150, 1400)
        sphere(f'Cloud {k}', random.uniform(0.06, 0.14) * y, (random.uniform(-0.9, 0.9) * y, y, -0.06 * y + random.uniform(-0.02, 0.01) * y), clouds, scale=(1.8, 1.0, 0.4))
    plane('Cloud floor', (6000, 6000), (0, 2500, -95), mat_textured('cloud-floor-dusk', '#f0b8b0', '#b58ab8', scale=0.01, rough=1, bump=0.2))
    sunset_backdrop('Jet sky', 3000, 8000, 3000, -400)
    sun_light('Low sun', (86, 0, 160), 2.5, hexrgb('#ffb35c'), 1.0)
    # bulkhead screen: the moving map in cyan (it's on)
    box('Bulkhead', (1.7, 0.3, 2.3), (-3.15, back - 0.25, 0), wood, bev=0.01)
    box('Screen bezel', (1.25, 0.04, 0.72), (-3.0, back - 0.42, 1.05), mat_plain('bezel', '#111214', rough=0.2))
    box('Screen', (1.18, 0.01, 0.66), (-3.0, back - 0.445, 1.08), mat_emit('screen-pic', '#101848', 1.0))
    for k in range(12):
        a = math.radians(25 + k * 11.5)
        box(f'Route {k}', (0.08, 0.005, 0.01), (-3.0 + math.cos(a) * 0.4, back - 0.452, 1.38 + math.sin(a) * 0.2), mat_emit('route', CYAN, 3), rot=(0, -math.degrees(a) + 90, 0))
    sphere('Plane dot', 0.025, (-2.9, back - 0.455, 1.42), mat_emit('dot', AMBER, 6))
    box('Credenza', (1.5, 0.45, 0.62), (4.1, back - 0.35, 0), wood, bev=0.01)
    box('Credenza top', (1.55, 0.5, 0.03), (4.1, back - 0.35, 0.62), mat_marble('jet-marble', '#2c2950', '#6a64a0'), bev=0.008)
    cyl('Champagne', 0.04, 0.3, (4.4, back - 0.35, 0.65), mat_plain('champ-bottle', '#173a24', rough=0.08, coat=1), r2=0.035)
    for k in range(2):
        cyl(f'Flute {k}', 0.028, 0.2, (4.6 + k * 0.1, back - 0.38, 0.65), mat_glass('jet-flute', '#fff8e0', 0.0), r2=0.034)
    cyl('Table lamp', 0.05, 0.25, (3.7, back - 0.35, 0.65), brass, r2=0.03)
    sphere('Table lamp shade', 0.09, (3.7, back - 0.35, 0.95), mat_emit('lamp-amber', AMBER, 4), scale=(1, 1, 0.7))
    point_light('Table lamp light', (3.7, back - 0.55, 0.95), 18, hexrgb(AMBER), 0.1)
    for x in (-3, -1, 1, 3):
        cyl(f'Reading light {x}', 0.04, 0.01, (x, 3.6, 2.295), mat_emit('reading', '#ffe6c4', 25))
        spot_light(f'Reading beam {x}', (x, 3.6, 2.28), 45, hexrgb('#ffd9a8'), 55, 0.8, radius=0.04)
    area_light('Fill', (0, 1.0, 2.1), (4, 1), 66, hexrgb('#e0b8e0'), rot=(75, 0, 0))

    left = jet.club_seat('Seat L1', -3.55, 4.9, leather, wood, True) + jet.club_seat('Seat L2', -1.85, 4.9, leather, wood, False)
    left += [box('Table top', (0.85, 0.6, 0.03), (-2.7, 4.85, 0.68), wood, bev=0.012), cyl('Table post', 0.04, 0.68, (-2.7, 4.85, 0), brass),
             cyl('Table foot', 0.2, 0.02, (-2.7, 4.85, 0), brass), cyl('Tumbler', 0.035, 0.08, (-2.5, 4.9, 0.71), mat_glass('tumbler', '#ffe2b0'))]
    room.prop('Club seats left', left)
    right = jet.club_seat('Seat R1', 2.0, 4.9, leather, wood, True) + jet.club_seat('Seat R2', 3.7, 4.9, leather, wood, False)
    right += [box('Side table top', (0.85, 0.6, 0.03), (2.85, 4.85, 0.68), wood, bev=0.012), cyl('Side table post', 0.04, 0.68, (2.85, 4.85, 0), brass),
              cyl('Side table foot', 0.2, 0.02, (2.85, 4.85, 0), brass),
              box('Briefcase', (0.42, 0.12, 0.3), (2.85, 4.85, 0.71), mat_plain('briefcase', '#3a2414', rough=0.35, coat=0.4), bev=0.02),
              box('Briefcase clasp', (0.3, 0.01, 0.02), (2.85, 4.785, 0.95), brass)]
    room.prop('Club seats right', right)
    return room


def build_jet_stairs():
    night_reset(sky='#1b1932', sky_strength=0.6)
    B = 9.0
    room = Room('jet-stairs', round(px((0, B, 0))[1]))
    brass, chrome = m_brass(), m_chrome()
    tarmac = mat_textured('tarmac', '#1d1b38', '#16142c', scale=6, rough=0.75, bump=0.2)
    plane('Floor', (60, 80), (0, 38, 0), tarmac)
    for x in (-8, 8):
        plane(f'Taxi line {x}', (0.15, 80), (x, 38, 0.002), mat_plain('line', '#7a6a3a', rough=0.8))
    # the jet side-on across the frame: white fuselage, lit oval windows, the door open
    body = mat_plain('fuselage', '#d6d4e6', rough=0.3, coat=0.6)
    cyl('Fuselage', 1.25, 19, (-16, B + 1.2, 2.1), body, rot=(0, 90, 0), verts=64)
    cyl('Nose', 1.25, 2.8, (3, B + 1.2, 2.1), body, rot=(0, 90, 0), r2=0.15, verts=64)
    box('Cheat line', (19, 0.02, 0.08), (-6.5, B - 0.06, 1.55), mat_plain('cheatline', '#2c2563', rough=0.4))
    box('Cheat line 2', (19, 0.02, 0.03), (-6.5, B - 0.06, 1.45), brass)
    win = mat_emit('jet-window', AMBER, 3)
    for k, x in enumerate((-5.8, -4.4, -3.0, 0.8, 2.0)):
        w = cyl(f'Jet window {k}', 0.16, 0.06, (x, B - 0.06, 2.35), win, rot=(90, 0, 0), verts=32)
        w.scale = (1, 1.35, 1)
    box('Door opening', (0.95, 0.1, 1.75), (-0.9, B - 0.06, 1.2), mat_emit('door-light', '#ffd9a8', 1.6))
    box('Cockpit glass', (0.9, 0.05, 0.3), (4.3, B - 0.05, 2.55), mat_plain('cockpit', '#14123a', rough=0.1, coat=1), rot=(0, -12, 0))
    for x in (-6.0, 3.6):
        cyl(f'Gear {x}', 0.35, 0.3, (x, B + 0.6, 0.35), mat_plain('tyre', '#111018', rough=0.8), rot=(90, 0, 0))
        rod(f'Gear strut {x}', (x, B + 0.6, 0.35), (x, B + 0.8, 1.1), 0.06, chrome)
    # the terminal behind: low deco block, glass lit warm, the one pink sign
    term = mat_plain('terminal', '#1c1846', rough=0.9)
    box('Terminal', (40, 6, 5.0), (0, 30, 0), term)
    box('Terminal glass', (18, 0.1, 2.6), (14, 26.95, 0.4), mat_emit('terminal-glass', '#8a6a3a', 0.35))
    stepped_crown('Terminal crown', 13, 27, 5.0, 10, term, steps=3, step_h=0.6)
    neon('Terminal sign', 'Private Terminal', (13.5, 26.8, 4.4), 1.0, 'bodoni-italic', NEON_AMBER, light=0)
    point_light('Terminal sign spill', (13.5, 26, 4.4), 900, hexrgb(NEON_AMBER), 2.0)
    for x in (-14, 14):
        rod(f'Apron mast {x}', (x, 20, 0), (x, 20, 12), 0.15, chrome)
        spot_light(f'Apron flood {x}', (x, 20, 12), 9000, hexrgb('#ffd29a'), 70, 0.8, rot=(-38, 0, -x * 1.5), radius=0.6)
    area_light('Fill', (0, 0.5, 4), (10, 3), 605, hexrgb('#e0b8e0'), rot=(75, 0, 0))

    stair = []
    step_m = mat_plain('step', '#c9c7da', metal=0.5, rough=0.35)
    side_m = mat_plain('stair-side', '#bfbdd2', metal=0.5, rough=0.35)
    top = (B - 0.15, 1.2)
    n = 8
    for k in range(n):
        y, z = top[0] - k * 0.27, top[1] - (k + 1) * 0.15
        stair.append(box(f'Step {k}', (0.9, 0.27, 0.04), (-0.9, y - 0.135, z), step_m))
    foot = (top[0] - n * 0.27, 0.0)
    ang = math.degrees(math.atan2(1.2, n * 0.27))
    for x in (-1.37, -0.43):
        stair.append(rod(f'Stringer {x}', (x, top[0], top[1]), (x, foot[0], foot[1]), 0.04, side_m))
        stair.append(rod(f'Rail {x}', (x, top[0], top[1] + 0.9), (x, foot[0] + 0.2, 0.9), 0.018, chrome))
        stair.append(rod(f'Rail post {x}', (x, foot[0] + 0.2, 0.0), (x, foot[0] + 0.2, 0.9), 0.018, chrome))
    room.prop('Airstair', stair)
    runner = [plane('Runner', (1.0, 4.4), (-0.9, foot[0] - 2.2, 0.004), mat_textured('runner', '#2c2563', '#241e55', scale=30, rough=0.9, bump=0.2, sheen=0.05))]
    for x in (-1.4, -0.4):
        runner.append(plane(f'Runner edge {x}', (0.03, 4.4), (x, foot[0] - 2.2, 0.005), brass))
    for k, y in enumerate((foot[0] - 0.6, foot[0] - 3.4)):
        for x in (-1.75, -0.05):
            runner += [cyl(f'Runner post {k}{x}', 0.12, 0.03, (x, y, 0), brass), rod(f'Runner post rod {k}{x}', (x, y, 0), (x, y, 0.9), 0.022, brass)]
    room.prop('Carpet runner', runner)
    return room


# ---------------------------------------------------------------- car interior, driving at night
def build_car():
    night_reset(sky='#1b1932', sky_strength=0.5)
    B = 5.9
    room = Room('tourbus', round(px((0, B, 0))[1]))
    leather = m_leather('car-leather', '#2e2552', '#251e45')
    wood = mat_wood('car-wood', '#5a341f', '#2e180c', 9, rough=0.15, coat=1.0, axis='X', distortion=2)
    chrome, brass = m_chrome(), m_brass()
    lining = mat_textured('car-headliner', '#231e4a', '#1d1940', scale=20, rough=0.9, bump=0.03, sheen=0.05)
    plane('Floor', (14, B + 1), (0, (B - 1) / 2, 0), mat_textured('car-carpet', '#1f1a44', '#19153a', scale=80, rough=0.95, bump=0.3, sheen=0.05))
    plane('Ceiling', (14, B), (0, B / 2 - 0.5, 2.4), lining, rot=(180, 0, 0))
    # far door side: leather lower panel, wood rail, long tinted window, headliner curve
    lower = box('Door panel', (14, 0.2, 1.0), (0, B + 0.1, 0), leather, bev=0.02)
    box('Wood rail', (14, 0.14, 0.08), (0, B - 0.02, 1.0), wood, bev=0.02)
    box('Chrome sill', (14, 0.12, 0.02), (0, B - 0.03, 1.08), chrome)
    box('Roof panel', (14, 0.2, 0.5), (0, B + 0.1, 1.95), lining, bev=0.02)
    for x in (-3.7, -0.1, 3.5):
        box(f'Pillar {x}', (0.22, 0.24, 0.9), (x, B + 0.05, 1.08), leather, bev=0.03)
    plane('Window tint', (14, 0.88), (0, B + 0.08, 1.52), mat_glass('car-tint', '#9aa0d8', 0.03), rot=(90, 0, 0))
    amber_strip('Roof LED', (14, 0.02, 0.015), (0, B - 0.02, 2.3), 3)
    # outside, moving: streetlight streaks, a row of dark facades, and one pink sign smeared by speed
    random.seed(3)
    streak = mat_emit('streak', AMBER, 5)
    for k in range(22):
        y = B + random.uniform(4, 14)
        z = 1.4 + random.uniform(-0.3, 0.45) * (y / B)
        box(f'Streak {k}', (random.uniform(1.5, 4.5), 0.02, 0.025 * y / B), (random.uniform(-10, 10), y, z), streak)
    for k in range(14):
        y = B + random.uniform(10, 18)
        box(f'Facade {k}', (random.uniform(3, 6), 1, random.uniform(6, 14)), (-20 + k * 3.2, y, -1.5), mat_plain('facade', '#141136', rough=0.9))
    box('Pink smear', (5.5, 0.02, 0.18), (2.0, B + 7, 2.05), mat_emit('pink-smear', PINK, 10))
    box('Pink smear 2', (4.0, 0.02, 0.07), (2.6, B + 7, 1.85), mat_emit('pink-smear', PINK, 10))
    plane('Night out', (200, 100), (0, B + 22, 10), mat_emit('night-out', '#14123a', 0.5), rot=(90, 0, 0))
    area_light('Fill', (0, 1.0, 2.3), (6, 1.5), 165, hexrgb('#e0b8e0'), rot=(75, 0, 0))
    for x in (-2.4, 0, 2.4):
        cyl(f'Map light {x}', 0.04, 0.01, (x, 4.3, 2.395), mat_emit('map-light', '#ffe6c4', 18))
        spot_light(f'Map beam {x}', (x, 4.3, 2.38), 55, hexrgb('#ffd9a8'), 60, 0.8, radius=0.04)

    # the rear bench, at the sofa's place so the seated poses still land on it
    bench = [box('Bench base', (3.05, 0.85, 0.3), (0, 4.75, 0), wood, bev=0.02),
             box('Bench seat', (3.05, 0.85, 0.16), (0, 4.72, 0.3), leather, bev=0.06),
             box('Bench back', (3.05, 0.22, 0.6), (0, 5.12, 0.42), leather, rot=(-8, 0, 0), bev=0.07)]
    for k in range(6):
        bench.append(box(f'Bench pleat {k}', (0.46, 0.05, 0.5), (-1.27 + k * 0.508, 5.0, 0.48), leather, rot=(-8, 0, 0), bev=0.04))
    for x in (-1.6, 1.6):
        bench.append(box(f'Bench arm {x}', (0.16, 0.85, 0.62), (x, 4.75, 0), leather, bev=0.06))
    room.prop('Lounge sofa', bench)
    console = [box('Console', (1.4, 0.55, 0.3), (0, 3.85, 0), wood, bev=0.02),
               box('Console top', (1.42, 0.57, 0.02), (0, 3.85, 0.3), mat_plain('console-top', '#111024', rough=0.25, coat=0.8)),
               cyl('Decanter', 0.07, 0.2, (-0.3, 3.85, 0.32), mat_glass('decanter', '#ffd9a0'), r2=0.03),
               cyl('Tumbler a', 0.035, 0.08, (0.1, 3.8, 0.32), mat_glass('tumbler', '#ffe2b0')),
               cyl('Tumbler b', 0.035, 0.08, (0.25, 3.9, 0.32), mat_glass('tumbler', '#ffe2b0')),
               box('Phone', (0.08, 0.15, 0.01), (0.45, 3.82, 0.32), mat_plain('phone', '#111018', rough=0.3), rot=(0, 0, 12)),
               amber_strip('Console glow', (1.3, 0.02, 0.015), (0, 3.57, 0.05), 5)]
    room.prop('Coffee table', console)
    bucket = [cyl('Ice bucket', 0.14, 0.3, (2.1, 4.3, 0), brass, r2=0.17), cyl('Bucket bottle', 0.045, 0.32, (2.12, 4.3, 0.15), mat_plain('bucket-bottle', '#173a24', rough=0.08, coat=1), r2=0.03)]
    room.prop('Road cases', bucket)
    return room


# ---------------------------------------------------------------- the penthouse
def build_penthouse():
    night_reset(sky='#1b1932', sky_strength=0.6)
    B = 6.9
    room = Room('livingroom-vice', round(px((0, B, 0))[1]))
    wall, brass, chrome, wood = m_plaster('pent-plaster', '#262160', '#1f1b50'), m_brass(), m_chrome(), m_darkwood()
    plane('Floor', (26, B + 2), (0, B / 2 - 1, 0), m_terrazzo('pent-terrazzo', base='#302b60', chips=('#8e89b8', '#b9bcd6', '#c9a24a', '#6c64a0'), scale=22))
    plane('Rug', (5.2, 3.6), (0, 4.6, 0.003), mat_textured('pent-rug', '#2c2563', '#251f56', scale=12, rough=0.95, bump=0.25, sheen=0.05))
    plane('Ceiling', (26, B + 2), (0, B / 2 - 1, 3.6), wall, rot=(180, 0, 0))
    # glass to either side of a solid centre panel, the bay and the Beach at night beyond
    city_window('Bay left', -6.8, -1.7, B, 0.02, 3.6, seed=31, towers=18)
    city_window('Bay right', 1.7, 6.8, B, 0.02, 3.6, seed=32, towers=18)
    box('Centre panel', (3.4, 0.25, 3.6), (0, B - 0.05, 0), wall, bev=0.01)
    for x in (-1.75, 1.75):
        fluted_pilaster(f'Panel pilaster {x}', x, B - 0.2, 3.6, w=0.3, mat=wall, cap=None)
    box('Panel cove', (3.4, 0.05, 0.02), (0, B - 0.2, 3.5), mat_emit('cove', AMBER, 3))
    box('Beach sign tower', (8, 4, 22), (-4.6, B + 62, -12), mat_plain('sign-tower', '#1c1946', rough=0.8))
    neon('Beach sign', 'Hotel', (-4.6, B + 59.9, 7.0), 2.4, 'bodoni-italic', MAGENTA, strength=14, light=0)
    area_light('Fill', (0, 0.5, 3.4), (8, 2), 385, hexrgb('#e0b8e0'), rot=(75, 0, 0))
    area_light('Panel wash', (0, B - 1.2, 3.5), (3, 0.6), 60, hexrgb('#ffd9b0'), rot=(15, 0, 0))
    for x in (-3.3, 3.3):
        cyl(f'Floor lamp base {x}', 0.16, 0.03, (x, 5.6, 0), brass)
        rod(f'Floor lamp rod {x}', (x, 5.6, 0), (x, 5.6, 1.5), 0.012, brass)
        cyl(f'Floor lamp shade {x}', 0.22, 0.3, (x, 5.6, 1.45), mat_plain('lamp-shade', '#efe3cf', rough=0.7), r2=0.16)
        point_light(f'Floor lamp light {x}', (x, 5.6, 1.55), 60, hexrgb(AMBER), 0.15)

    linen = mat_textured('sofa-boucle', '#e3dacb', '#d4c9b6', scale=60, rough=0.9, bump=0.25, sheen=0.6)
    sofa = [box('Sofa plinth', (3.05, 0.9, 0.1), (0, 4.75, 0), wood, bev=0.01),
            box('Sofa seat', (3.0, 0.9, 0.32), (0, 4.72, 0.1), linen, bev=0.1),
            box('Sofa back', (3.05, 0.28, 0.58), (0, 5.12, 0.38), linen, rot=(-6, 0, 0), bev=0.12)]
    for x in (-1.48, 1.48):
        sofa.append(box(f'Sofa arm {x}', (0.26, 0.9, 0.62), (x, 4.75, 0.08), linen, bev=0.12))
    for x in (-1.05, 1.05):
        sofa.append(box(f'Cushion {x}', (0.42, 0.14, 0.4), (x, 5.0, 0.44), m_velvet('cushion-velvet', '#2c2563', '#241e55'), rot=(-10, 0, 0), bev=0.07))
    room.prop('Sofa', sofa)
    table = [box('Table top', (1.4, 0.55, 0.05), (0, 3.83, 0.25), mat_marble('table-marble', '#ece6dc', '#8f8677'), bev=0.01),
             box('Table base', (1.1, 0.35, 0.25), (0, 3.83, 0), brass, bev=0.01),
             box('Book', (0.3, 0.22, 0.05), (-0.35, 3.85, 0.3), mat_plain('book', '#2c2563', rough=0.6), rot=(0, 0, 8)),
             cyl('Bowl', 0.12, 0.06, (0.3, 3.82, 0.3), mat_plain('bowl', '#c9a24a', metal=1, rough=0.3), r2=0.15)]
    room.prop('Coffee table', table)
    chand = []
    for k in range(4):
        r = 0.42 - k * 0.09
        chand.append(cyl(f'Pendant ring {k}', r, 0.03, (0, 5.4, 2.55 + k * 0.12), brass, verts=48))
        chand.append(cyl(f'Pendant glass {k}', r - 0.02, 0.09, (0, 5.4, 2.46 + k * 0.12), mat_emit('pendant-glass', AMBER, 2.2), verts=48))
    chand.append(rod('Pendant rod', (0, 5.4, 2.9), (0, 5.4, 3.6), 0.012, brass))
    point_light('Pendant light', (0, 5.4, 2.4), 120, hexrgb(AMBER), 0.3)
    room.prop('Chandelier', chand)
    art = [box('Painting frame', (1.9, 0.04, 1.05), (0, B - 0.2, 1.55), brass, bev=0.01),
           box('Painting canvas', (1.8, 0.04, 0.95), (0, B - 0.22, 1.6), mat_sky('canvas', stops=(('#FFE29A', 0.0), ('#FFB35C', 0.25), ('#FF7A8A', 0.45), ('#C04FA5', 0.65), ('#5B4BB7', 1.0)), strength=0.4, axis='Z'))]
    room.prop('Painting', art)
    for side, x in (('left', -2.75), ('right', 2.75)):
        room.prop(f'Bust {side}', [box(f'Plinth {side}', (0.4, 0.4, 1.0), (x, 6.2, 0), mat_marble('plinth-marble', '#ece6dc', '#8f8677'), bev=0.01),
                                    cyl(f'Sculpture step a {side}', 0.16, 0.06, (x, 6.2, 1.0), brass),
                                    cyl(f'Sculpture step b {side}', 0.11, 0.06, (x, 6.2, 1.06), brass),
                                    sphere(f'Sculpture {side}', 0.14, (x, 6.2, 1.24), m_chrome('sculpt-chrome')),
                                    cyl(f'Sculpture ring {side}', 0.2, 0.012, (x, 6.2, 1.24), brass, rot=(90, 0, 0))])
    return room


# ---------------------------------------------------------------- dressing: neon, palms and clutter
def dress_club(r):
    B = 6.6
    sign('Cocktails', 'Cocktails', (2.4, B - 0.12, 2.82), 0.24, NEON_AMBER, 'bodoni-italic', light=25)
    sign('Live', 'LIVE', (-0.05, B - 0.4, 2.2), 0.2, RED, 'josefin', light=20, spacing=1.2)
    tube('Stage tube', (-4.6, B - 2.03, 0.2), (-0.2, B - 2.03, 0.2), MAGENTA, light=30)
    tube_rect('Mirror tube', 0.95, 3.85, 1.65, 2.15, B - 0.04, RED, light=15)
    palm('Club palm', 0.3, B - 0.55, 1.7)
    for k, (x, c) in enumerate(((1.7, '#d8283a'), (2.0, '#d8283a'), (3.3, '#22a0e4'))):
        solo_cup(f'Club cup {k}', x, B - 1.25, 1.07, c)
    cash('Club cash', 2.6, B - 1.3, 1.07)
    phone('Club phone', 2.95, B - 1.15, 1.075)
    shades('Club shades', 3.5, B - 1.3, 1.08)
    cocktail('Club cocktail', 2.25, B - 1.2, 1.07)


def dress_club_bar(r):
    B = 6.2
    sign('Bar open', 'OPEN', (-2.7, B - 0.08, 2.48), 0.2, RED, 'josefin', light=25, spacing=1.2)
    sign('Bar cocktails', 'Cocktails', (2.7, B - 0.08, 2.48), 0.22, NEON_AMBER, 'bodoni-italic', light=25)
    tube('Eyebrow tube', (-6, B - 0.34, 2.66), (6, B - 0.34, 2.66), MAGENTA, light=0)
    point_light('Eyebrow spill', (0, B - 0.6, 2.5), 80, hexrgb(MAGENTA), 1.0)
    tube('Shelf accent', (-4.5, B - 0.25, 0.99), (4.5, B - 0.25, 0.99), CYAN)
    random.seed(4)
    for k in range(9):
        x = -3.4 + k * 0.85 + random.uniform(-0.15, 0.15)
        solo_cup(f'Bar cup {k}', x, 5.25, 1.09, random.choice(('#d8283a', '#d8283a', '#22a0e4', '#FFC857')))
    for k, x in enumerate((-2.0, 1.6)):
        cash(f'Bar cash {k}', x, 5.35, 1.09, 2 + k)
    phone('Bar phone', -0.9, 5.2, 1.095)
    shades('Bar shades', 0.5, 5.25, 1.1)
    cocktail('Bar cocktail a', -1.4, 5.3, 1.09, '#FF7A8A')
    cocktail('Bar cocktail b', 2.4, 5.3, 1.09, '#FFB35C')


def dress_velour_floor(r):
    B = 7.6
    tube_arch('Recess arch', 0, B - 0.2, 2.3, 1.75, MAGENTA, light=60)
    for x in (-1.75, 1.75):
        tube(f'Recess side {x}', (x, B - 0.2, 0.3), (x, B - 0.2, 2.3), MAGENTA)
    sign('Dance', 'Dance', (-2.9, B - 0.08, 3.05), 0.38, RED, 'bodoni-italic', light=40)
    sign('VIP', 'VIP', (2.9, B - 0.08, 3.05), 0.32, NEON_AMBER, 'josefin', light=40, spacing=1.3)
    for x in (-3.7, 3.7, -5.6, 5.6):
        tube(f'Pilaster tube {x}', (x, B - 0.12, 0.2), (x, B - 0.12, 3.4), NEON_AMBER if abs(x) > 4 else RED)
    tube_rect('Floor edge', -3.5, 3.5, 0.012, 0.012, 3.7, MAGENTA)
    for x in (-2.7, 2.7):
        palm(f'Floor palm {x}', x, B - 0.6, 1.9)
    point_light('Floor magenta', (-2.5, 4.5, 2.6), 160, hexrgb(MAGENTA), 1.0)
    point_light('Floor red', (2.5, 4.5, 2.6), 160, hexrgb(RED), 1.0)


def dress_casino(r):
    B = 7.4
    for k, x in enumerate((-4.2, -1.4, 1.4, 4.2)):
        tube_arch(f'Niche arch {k}', x, B - 0.06, 2.3, 0.78, GOLD)
    sign('Jackpot', 'JACKPOT', (-2.8, B - 0.12, 0.25 + 1.95), 0.22, NEON_AMBER, 'josefin', light=30, spacing=1.2)
    sign('High limit', 'High Limit', (2.8, B - 0.12, 2.2), 0.24, RED, 'bodoni-italic', light=30)
    for x in (-3.9, 3.9):
        palm(f'Casino palm {x}', x, 6.9, 1.9)
    cash('Roulette cash', -1.6, 5.75, 0.735, 3)
    cocktail('Roulette cocktail', -1.4, 5.65, 0.735, '#FFB35C')
    cash('Blackjack cash', 3.1, 5.8, 0.735, 2)
    phone('Blackjack phone', 2.0, 5.65, 0.735)
    shades('Blackjack shades', 3.4, 5.7, 0.74)
    point_light('Gold smoke', (0, 5.5, 2.6), 200, hexrgb('#ffb347'), 1.5)


def dress_cardroom(r):
    B = 6.4
    sign('High rollers', 'High Rollers', (2.75, B - 0.08, 3.25), 0.2, NEON_AMBER, 'bodoni-italic', light=25)
    sign('No limit', 'NO LIMIT', (-2.7, B - 0.08, 3.25), 0.16, RED, 'josefin', light=20, spacing=1.2)
    cash('Pot', 0.1, 5.15, 0.735, 5)
    cash('Stack left', -0.45, 5.0, 0.735, 2, rot=40)
    for k, x in enumerate((-0.3, 0.42)):
        cyl(f'Whiskey {k}', 0.035, 0.08, (x, 5.35, 0.735), mat_glass('whiskey', '#ffb35c'))
    cyl('Ashtray', 0.07, 0.02, (0.35, 4.95, 0.735), mat_glass('ashtray', '#c9a0a0'))
    rod('Cigar', (0.33, 4.95, 0.76), (0.5, 4.9, 0.765), 0.008, mat_plain('cigar', '#5a3a20', rough=0.8))
    phone('Card phone', -0.5, 5.35, 0.735)
    palm('Card palm', 2.9, B - 0.5, 1.6)
    sun_light('Window sun', (82, 0, 185), 2.0, hexrgb('#ffb35c'), 1.5)


def dress_boardroom(r):
    B = 6.8
    sun_light('Low sun', (84, 0, 200), 3.0, hexrgb('#ffb35c'), 1.0)
    for k, x in enumerate((-1.9, 1.2)):
        box(f'Laptop {k}', (0.32, 0.22, 0.015), (x, 5.55, 0.8), mat_plain('laptop', '#c4c7ca', metal=0.8, rough=0.3), bev=0.004)
        box(f'Laptop lid {k}', (0.32, 0.012, 0.21), (x, 5.67, 0.81), mat_plain('laptop', '#c4c7ca', metal=0.8, rough=0.3), rot=(-15, 0, 0), bev=0.004)
    box('Cash case', (0.5, 0.35, 0.12), (0.6, 5.5, 0.8), mat_plain('case', '#1a1a1e', rough=0.3, coat=0.6), bev=0.01)
    cash('Case cash', 0.45, 5.48, 0.92, 4)
    for k, x in enumerate((-0.9, 2.0)):
        cyl(f'Glass {k}', 0.035, 0.1, (x, 5.4, 0.8), mat_glass('water-glass'))
    phone('Board phone', -0.2, 5.4, 0.805)
    for x in (-3.6, 3.6):
        palm(f'Board palm {x}', x, 6.2, 1.8)


def dress_lobby(r):
    B = 7.4
    sun_light('Low sun', (84, 0, 200), 2.2, hexrgb('#ffb35c'), 1.0)
    tube('Eyebrow tube', (-7, B - 0.42, 4.18), (7, B - 0.42, 4.18), MAGENTA)
    tube_rect('Window tube', -1.2, 3.8, 0.6, 3.6, B - 0.1, NEON_AMBER, light=40)
    for x in (-1.0, 4.6):
        palm(f'Lobby palm {x}', x, 6.4, 2.0)
    for k, (x, c) in enumerate(((-3.4, '#FFB8C9'), (-3.0, '#9FE8D6'))):
        box(f'Shopping bag {k}', (0.3, 0.14, 0.36), (x, 5.45, 0.42), mat_plain('bag-' + c, c, rough=0.6))
    shades('Lobby shades', 2.7, 5.5, 1.11)
    phone('Lobby phone', 3.9, 5.55, 1.105)


def dress_jet(r):
    back = 5.9
    cash('Jet cash', -2.55, 4.75, 0.71, 3)
    shades('Jet shades', -2.9, 4.95, 0.715)
    phone('Jet phone', 3.1, 4.8, 0.715)
    cocktail('Jet cocktail', 2.55, 4.9, 0.71, '#FF7A8A')
    tube('Cabin accent', (-2.2, back - 0.06, 0.66), (5, back - 0.06, 0.66), NEON_AMBER)


def dress_stairs(r):
    B = 9.0
    sunset_backdrop('Apron sky', 120, 700, 260, -40).active_material.node_tree.nodes['Emission'].inputs['Strength'].default_value = 0.8
    sports_car('Apron car', 3.6, B - 3.4, '#FF2E93', facing=-1)
    for x in (-4.6, 5.4, -6.5):
        palm(f'Apron palm {x}', x, B + 4, 3.5)
    for k, (x, c) in enumerate(((-2.2, '#FFC857'), (-2.6, '#1b1a3a'), (-2.4, '#FFB8C9'))):
        box(f'Luggage {k}', (0.35, 0.25, 0.55 - k * 0.12), (x, B - 3.0 + k * 0.05, k * 0.0), mat_plain('lug-' + c, c, rough=0.4, coat=0.5), bev=0.03)
    tube('Door tube', (-1.4, B - 0.11, 2.98), (-0.4, B - 0.11, 2.98), NEON_AMBER)


def dress_car(r):
    B = 5.9
    sunset_backdrop('Drive sky', B + 30, 400, 120, -10)
    cash('Car cash', 0.35, 3.85, 0.32, 3)
    shades('Car shades', -0.55, 3.9, 0.33)
    tube('Door tube', (-7, B - 0.04, 0.96), (7, B - 0.04, 0.96), MAGENTA)
    random.seed(7)
    for k in range(10):
        y = B + random.uniform(5, 12)
        box(f'Neon streak {k}', (random.uniform(1, 3), 0.02, 0.03 * y / B), (random.uniform(-9, 9), y, 1.4 + random.uniform(-0.2, 0.4) * y / B), mat_emit('neon-streak', random.choice((RED, MAGENTA, NEON_AMBER, CYAN)), 8))


def dress_penthouse(r):
    B = 6.9
    sun_light('Low sun', (84, 0, 210), 3.0, hexrgb('#ffb35c'), 1.0)
    for x in (-2.2, 2.2):
        palm(f'Pent palm {x}', x, B - 0.7, 1.8)
    cocktail('Pent cocktail a', 0.45, 3.8, 0.3, '#FF7A8A')
    cocktail('Pent cocktail b', 0.6, 3.9, 0.3, '#FFB35C')
    shades('Pent shades', -0.1, 3.75, 0.31)
    box('Magazine', (0.24, 0.3, 0.01), (-0.55, 3.8, 0.3), mat_plain('magazine', '#FFB8C9', rough=0.5), rot=(0, 0, -10))
    tube('Cove neon', (-1.7, B - 0.22, 3.48), (1.7, B - 0.22, 3.48), MAGENTA)


DRESS = {'club': dress_club, 'club-bar': dress_club_bar, 'velour-floor': dress_velour_floor, 'casino-floor': dress_casino,
         'casino-cardroom': dress_cardroom, 'label-boardroom': dress_boardroom, 'label-lobby': dress_lobby,
         'jet-cabin': dress_jet, 'jet-stairs': dress_stairs, 'tourbus': dress_car, 'livingroom-vice': dress_penthouse}
# casinos and card rooms are smoky gold
HAZE_FOR = {'casino-floor': ('#c08a3a', 0.34), 'casino-cardroom': ('#c08a3a', 0.36), 'label-boardroom': ('#c04fa5', 0.2),
            'label-lobby': ('#c04fa5', 0.22), 'livingroom-vice': ('#c04fa5', 0.2), 'jet-cabin': ('#c04fa5', 0.18), 'tourbus': ('#7B2CBF', 0.28)}

BUILDERS = {'club': build_club, 'club-bar': build_club_bar, 'velour-floor': build_velour_floor, 'casino-floor': build_casino,
            'casino-cardroom': build_cardroom, 'label-boardroom': build_boardroom, 'label-lobby': build_lobby,
            'jet-cabin': build_jet_night, 'jet-stairs': build_jet_stairs, 'tourbus': build_car, 'livingroom-vice': build_penthouse}

if __name__ == '__main__':
    import json
    name = [a for a in sys.argv[1:] if not a.startswith('--')][0]
    r = BUILDERS[name]()
    DRESS[name](r)
    bpy.context.view_layer.update()
    if hasattr(r, 'booth_panel'):
        print('BOOTH_PANEL_PX', px(r.booth_panel))
    # clear the old EP2 layers so stale files don't linger
    if '--quick' not in sys.argv:
        for f in os.listdir(r.out):
            if f.startswith('layer-') and f.endswith('.png'):
                os.remove(os.path.join(r.out, f))
    haze, hs = HAZE_FOR.get(name, (HAZE, 0.22))
    finish(r, haze=haze, haze_strength=hs)
