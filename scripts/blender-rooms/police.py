"""Poppywood PD: the booking room (height chart, booking desk, holding cell) and the inside of a cell."""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from roomkit import *

CAM_H, HORIZON, LENS = 1.4, 440, 30
BACK = 8.9          # back wall depth
HALF = 5.6          # half room width
CEIL = 3.5


def height_chart(x, y, width=4.2):
    """Mugshot height chart: pale panel, a line every 2 inches, labels every 6 inches (feet/inches)."""
    panel = mat_textured('chart-panel', '#e9e7e1', '#d9d6cf', scale=3, rough=0.6, bump=0.02)
    ink = mat_plain('chart-ink', '#1c1d22', rough=0.5)
    objs = [box('Chart panel', (width, 0.03, 2.35), (x, y - 0.015, 0.55), panel, bev=0.004)]
    inch = 0.0254
    for i in range(0, 37, 2):           # 4'0" .. 7'0"
        h = (48 + i) * inch
        major = i % 12 == 0
        half = i % 6 == 0
        lw = width - 0.1 if (major or half) else width * 0.86
        th = 0.012 if major else 0.006 if half else 0.003
        objs.append(box(f'line{i}', (lw, 0.004, th), (x, y - 0.033, h - th / 2), ink))
        if half:
            ft, inch_ = divmod(48 + i, 12)
            label = f"{ft}'{inch_}\"" if inch_ else f"{ft}'"
            for side in (-1, 1):
                objs.append(text(f'lab{i}{side}', label, (x + side * (width / 2 - 0.2), y - 0.04, h + 0.06), size=0.1, mat=ink, font='sans', extrude=0.001))
    return objs


def seal(x, z, y, r=0.42):
    gold = mat_plain('seal-gold', '#c99a3b', rough=0.3, metal=1)
    navy = mat_plain('seal-navy', '#16264a', rough=0.4)
    cream = mat_plain('seal-cream', '#efe6cf', rough=0.5)
    objs = [cyl('Seal rim', r, 0.03, (x, y, z), gold, rot=(90, 0, 0), verts=96),
            cyl('Seal face', r * 0.86, 0.035, (x, y, z), navy, rot=(90, 0, 0), verts=96),
            cyl('Seal centre', r * 0.5, 0.04, (x, y, z), cream, rot=(90, 0, 0), verts=96)]
    # badge star
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rr = r * 0.42 if i % 2 == 0 else r * 0.19
        pts.append((math.cos(a) * rr, math.sin(a) * rr))
    objs.append(profile_extrude('Seal star', pts, 0.02, (x, y - 0.06, z), gold))
    objs.append(text('Seal text top', 'POPPYWOOD', (x, y - 0.04, z + r * 0.66), size=0.075, mat=gold, font='serif', extrude=0.003))
    objs.append(text('Seal text bottom', 'POLICE DEPT.', (x, y - 0.04, z - r * 0.68), size=0.065, mat=gold, font='serif', extrude=0.003))
    return objs


def fluorescent(x, y, z, w=1.2, d=0.6, strength=1.0):
    frame = mat_plain('lamp-frame', '#e8e8e4', rough=0.4)
    diff = mat_emit('lamp-diffuser', (1.0, 0.97, 0.9), 9 * strength)
    box('Lamp frame', (w + 0.06, d + 0.06, 0.05), (x, y, z - 0.05), frame)
    box('Lamp diffuser', (w, d, 0.01), (x, y, z - 0.055), diff)
    area_light('Lamp', (x, y, z - 0.08), (w, d), 140 * strength, (1.0, 0.97, 0.9), rot=(0, 0, 0))


def build_booking():
    sc = reset(samples=128, exposure=-0.7)
    world_color((0.02, 0.02, 0.025), 0.2)
    cam = camera(CAM_H, HORIZON, LENS)
    back = 6.6
    half = 4.3
    room = Room('police', round(px((0, back, 0))[1]))

    # ---- shell
    floor = mat_tiles('vinyl', '#8e9493', '#6c767b', '#59605f', size=0.305, rough=0.25, coat=0.7, bump=0.05, mottle=45)
    plane('Floor', (2 * half, back + 1), (0, (back - 1) / 2, 0), floor)
    room.floor_catcher(bpy.data.objects['Floor'])
    lower = mat_tiles('block-low', '#2e3f5c', '#2b3b56', '#24324a', size=0.4, row=0.2, offset=0.5, rough=0.4, coat=0.25, bump=0.5, vertical=True, mortar=0.012, mottle=3)
    upper = mat_tiles('block-up', '#cfc7b1', '#c9c1ab', '#aaa18a', size=0.4, row=0.2, offset=0.5, rough=0.5, coat=0.08, bump=0.5, vertical=True, mortar=0.012, mottle=3)
    stripe = mat_plain('stripe', '#c29a3e', rough=0.35)
    for side in (-1, 1):
        box(f'Side wall {side}', (0.2, back + 2, CEIL), (side * (half + 0.1), back / 2, 0), upper)
        box(f'Side low {side}', (0.21, back + 2, 1.2), (side * (half + 0.09), back / 2, 0), lower)
    box('Back wall low', (2 * half, 0.2, 1.2), (0, back + 0.1, 0), lower)
    box('Back wall up', (2 * half, 0.2, CEIL - 1.2), (0, back + 0.1, 1.2), upper)
    box('Stripe', (2 * half, 0.03, 0.08), (0, back - 0.0, 1.2), stripe)
    box('Skirting', (2 * half, 0.04, 0.12), (0, back - 0.0, 0), mat_plain('base', '#1a1e24', rough=0.4))
    plane('Ceiling', (2 * half, back + 2), (0, back / 2, CEIL), mat_plain('ceil', '#d8d6cf', rough=0.9), rot=(180, 0, 0))
    for x in (-2.4, 0.4, 3.0):
        fluorescent(x, 2.8, CEIL, strength=0.45)
        fluorescent(x, 5.0, CEIL, strength=0.4)

    # ---- height chart behind the characters, lit like a mugshot wall
    height_chart(0.15, back, 3.3)
    spot_light('Chart wash', (0.15, back - 2.6, 3.1), 200, (1, 0.97, 0.92), 75, 0.9, rot=(-58, 0, 0), radius=0.5)
    text('Wall lettering', 'POPPYWOOD POLICE DEPARTMENT', (0.15, back - 0.02, 2.62), 0.14, mat_plain('letters', '#1b2a47', rough=0.3, metal=0.3), 'sans', 0.02, spacing=1.12)

    # ---- left: door with wired glass, bulletin board
    door_m = mat_plain('door', '#3e4c56', rough=0.35, coat=0.3)
    frame_m = mat_plain('door-frame', '#22272d', rough=0.35, metal=0.6)
    glass = mat_glass('wired-glass', '#bcd0d6', rough=0.18)
    dx = -3.75
    box('Door frame', (1.15, 0.08, 2.3), (dx, back - 0.04, 0), frame_m)
    box('Door', (1.0, 0.06, 2.2), (dx, back - 0.08, 0), door_m, bev=0.008)
    box('Door glass', (0.34, 0.02, 0.6), (dx, back - 0.12, 1.3), glass)
    area_light('Corridor glow', (dx, back + 0.6, 1.6), (0.5, 0.8), 40, (1, 0.85, 0.6), rot=(90, 0, 0))
    wire = mat_plain('wire', '#7b8285', metal=1, rough=0.4)
    for i in range(7):
        box(f'wire-h{i}', (0.34, 0.005, 0.004), (dx, back - 0.135, 1.3 + i * 0.1), wire)
        box(f'wire-v{i}', (0.004, 0.005, 0.6), (dx - 0.17 + i * 0.057, back - 0.135, 1.3), wire)
    cyl('Door handle', 0.02, 0.14, (dx + 0.38, back - 0.14, 1.02), mat_plain('chrome', '#d0d0d0', metal=1, rough=0.15), rot=(0, 90, 0))
    box('Exit box', (0.4, 0.08, 0.15), (dx, back - 0.06, 2.36), mat_plain('exitbox', '#efefef', rough=0.4))
    text('Exit', 'EXIT', (dx, back - 0.105, 2.435), 0.095, mat_emit('exit', '#ff2a1a', 6), 'sans', 0.002)

    cork = mat_textured('cork', '#a87a4c', '#8a5d36', scale=40, rough=0.9, bump=0.3)
    oak = mat_wood('board-frame', '#8a5a33', '#5b3519', 4)
    bx0 = -2.35
    box('Board frame', (1.5, 0.05, 1.0), (bx0, back - 0.03, 1.4), oak, bev=0.01)
    box('Cork', (1.38, 0.03, 0.88), (bx0, back - 0.06, 1.46), cork)
    import random
    random.seed(4)
    paper_cols = ['#f4f1e8', '#fbf4c6', '#f1f4f8', '#f8e0d8', '#e6f0e2']
    for i in range(10):
        w, h = random.uniform(0.17, 0.28), random.uniform(0.21, 0.3)
        px_, pz = bx0 - 0.55 + random.uniform(0, 1.1), 1.5 + random.uniform(0, 0.5)
        pm = mat_textured(f'paper{i}', random.choice(paper_cols), '#d8d4c8', scale=8, rough=0.8, bump=0.0)
        box(f'Paper {i}', (w, 0.004, h), (px_, back - 0.08 - i * 0.001, pz), pm, rot=(0, random.uniform(-6, 6), 0))
        ink = mat_plain(f'pink{i}', '#3a3a40', rough=0.7)
        for k in range(4):
            box(f'Paper {i} line {k}', (w * 0.7, 0.002, 0.011), (px_, back - 0.084 - i * 0.001, pz + h * 0.62 - k * 0.035 - 0.07), ink)
        if i % 3 == 0:
            box(f'Paper {i} photo', (w * 0.55, 0.002, h * 0.33), (px_, back - 0.085 - i * 0.001, pz + h * 0.52), mat_plain(f'photo{i}', '#6a6460', rough=0.6))
        sphere(f'Pin {i}', 0.012, (px_, back - 0.095 - i * 0.001, pz + h - 0.02), mat_plain(f'pin{i}', random.choice(['#d62f2f', '#2f6fd6', '#2fb35a', '#e8b12a']), rough=0.3))
    # clock above the board
    cyl('Clock rim', 0.19, 0.06, (bx0, back, 2.35), mat_plain('clock-rim', '#202226', rough=0.3), rot=(90, 0, 0), verts=96)
    cyl('Clock face', 0.17, 0.065, (bx0, back, 2.35), mat_plain('clock-face', '#f7f6f1', rough=0.4), rot=(90, 0, 0), verts=96)
    hand = mat_plain('hand', '#111111', rough=0.4)
    for i in range(12):
        a = i * math.pi / 6
        box(f'tick{i}', (0.008, 0.004, 0.028), (bx0 + math.sin(a) * 0.145, back - 0.068, 2.35 - 0.014 + math.cos(a) * 0.145), hand, rot=(0, math.degrees(a), 0))
    box('Hour hand', (0.012, 0.004, 0.085), (bx0, back - 0.072, 2.35), hand, rot=(0, -60, 0))
    box('Minute hand', (0.008, 0.004, 0.13), (bx0, back - 0.074, 2.35), hand, rot=(0, 25, 0))

    # ---- right: holding cell
    cell_l, cell_r, cell_front = 2.15, half, 5.45
    steel = mat_plain('bars', '#5d646b', metal=0.9, rough=0.32)
    dark_steel = mat_plain('bars-dark', '#3a3f45', metal=0.9, rough=0.4)
    box('Cell side', (0.25, back - cell_front, CEIL), (cell_l - 0.125, (cell_front + back) / 2, 0), upper)
    box('Cell side low', (0.26, back - cell_front, 1.2), (cell_l - 0.125, (cell_front + back) / 2, 0), lower)
    box('Cell pillar', (0.3, 0.3, CEIL), (cell_l - 0.15, cell_front, 0), upper)
    box('Cell pillar low', (0.32, 0.32, 1.2), (cell_l - 0.15, cell_front, 0), lower)
    box('Cell header', (cell_r - cell_l, 0.3, CEIL - 2.3), ((cell_l + cell_r) / 2 + 0.02, cell_front + 0.03, 2.3), upper)
    box('Bar top rail', (cell_r - cell_l, 0.1, 0.1), ((cell_l + cell_r) / 2, cell_front, 2.22), dark_steel, bev=0.01)
    box('Bar mid rail', (cell_r - cell_l, 0.06, 0.06), ((cell_l + cell_r) / 2, cell_front, 1.0), dark_steel, bev=0.008)
    box('Bar bottom rail', (cell_r - cell_l, 0.1, 0.06), ((cell_l + cell_r) / 2, cell_front, 0.0), dark_steel, bev=0.008)
    n = int((cell_r - cell_l) / 0.13)
    for i in range(n):
        cyl(f'Bar {i}', 0.018, 2.25, (cell_l + 0.07 + i * 0.13, cell_front, 0), steel, verts=16)
    box('Lock box', (0.2, 0.14, 0.3), (cell_l + 0.22, cell_front - 0.03, 0.9), dark_steel, bev=0.01)
    text('Cell number', 'HOLDING 2', ((cell_l + cell_r) / 2, cell_front - 0.16, 2.6), 0.11, mat_plain('cellno', '#1b2a47', rough=0.3), 'sans', 0.01)
    box('Bunk', (1.7, 0.7, 0.07), (3.25, back - 0.37, 0.46), steel, bev=0.01)
    box('Mattress', (1.6, 0.62, 0.1), (3.25, back - 0.37, 0.53), mat_textured('mattress', '#c56a2e', '#a4531f', scale=14, rough=0.85, bump=0.1, sheen=0.4), bev=0.04)
    box('Pillow', (0.42, 0.45, 0.1), (3.85, back - 0.37, 0.63), mat_textured('pillow', '#e9e7e0', '#d6d3cb', 10, 0.9, bump=0.1), bev=0.05)
    graffiti = mat_plain('tally', '#2b2b2b', rough=0.8)
    for g in range(3):
        for t in range(4):
            box(f'tally{g}{t}', (0.012, 0.004, 0.15), (2.7 + g * 0.22 + t * 0.04, back - 0.005, 1.65), graffiti)
        box(f'tally{g}x', (0.19, 0.004, 0.012), (2.76 + g * 0.22, back - 0.005, 1.72), graffiti, rot=(0, -30, 0))
    sphere('Cell bulb', 0.06, (3.3, back - 0.6, CEIL - 0.25), mat_emit('cellbulb', '#ffd39a', 18))
    point_light('Cell light', (3.3, back - 0.6, CEIL - 0.32), 45, (1, 0.8, 0.55), 0.05)

    # ---- props: booking counter (front left) and the water cooler with filing cabinet (front right)
    lam = mat_wood('counter-wood', '#7a4a29', '#4a2a15', 2.5, rough=0.4, coat=0.4)
    top = mat_textured('counter-top', '#2c2f33', '#202326', scale=20, rough=0.25, coat=0.6, bump=0.02)
    cx, cy = -2.6, 4.75
    desk = []
    desk.append(box('Counter body', (2.4, 0.7, 1.02), (cx, cy, 0.08), lam, bev=0.01))
    desk.append(box('Counter kick', (2.35, 0.65, 0.08), (cx, cy + 0.02, 0), mat_plain('kick', '#15171a', rough=0.5)))
    desk.append(box('Counter top', (2.55, 0.8, 0.05), (cx, cy, 1.1), top, bev=0.01))
    desk.append(box('Counter panel', (2.2, 0.02, 0.58), (cx, cy - 0.36, 0.32), mat_plain('panel', '#1e2f4d', rough=0.35, coat=0.3), bev=0.004))
    desk.append(text('Counter sign', 'BOOKING', (cx + 0.1, cy - 0.375, 0.61), 0.14, mat_plain('sign-gold', '#d8b25a', metal=1, rough=0.25), 'sans', 0.006, spacing=1.2))
    mon = mat_plain('monitor', '#141518', rough=0.3)
    desk.append(box('Monitor stand', (0.05, 0.05, 0.22), (cx - 0.55, cy + 0.15, 1.15), mon))
    desk.append(box('Monitor foot', (0.22, 0.18, 0.015), (cx - 0.55, cy + 0.15, 1.15), mon, bev=0.004))
    desk.append(box('Monitor', (0.56, 0.045, 0.36), (cx - 0.55, cy + 0.12, 1.3), mon, bev=0.01))
    desk.append(box('Monitor back glow', (0.5, 0.01, 0.3), (cx - 0.55, cy + 0.096, 1.33), mat_emit('screen', '#7fb4e6', 1.2)))
    desk.append(box('Scanner', (0.2, 0.17, 0.06), (cx + 0.1, cy - 0.1, 1.15), mat_plain('scanner', '#2a2d31', rough=0.3), bev=0.01))
    desk.append(box('Scanner glass', (0.11, 0.09, 0.005), (cx + 0.1, cy - 0.1, 1.21), mat_emit('scan', '#55ff9a', 2)))
    for k in range(5):
        desk.append(box(f'Form {k}', (0.22, 0.29, 0.004), (cx + 0.48 + k * 0.004, cy - 0.12 + k * 0.003, 1.15 + k * 0.004), mat_plain(f'form{k}', '#f4f2ea', rough=0.8), rot=(0, 0, 4 * k - 6)))
    desk.append(box('Clipboard', (0.23, 0.32, 0.012), (cx + 0.85, cy - 0.05, 1.15), mat_plain('clip', '#7a5631', rough=0.5), rot=(0, 0, 12)))
    desk.append(cyl('Pen cup', 0.038, 0.1, (cx - 0.98, cy - 0.15, 1.15), mat_plain('cup', '#1f2b44', rough=0.3)))
    for k in range(3):
        desk.append(cyl(f'Pen {k}', 0.005, 0.14, (cx - 0.98 + (k - 1) * 0.012, cy - 0.15, 1.17), mat_plain(f'pen{k}', ['#1e4fd0', '#d01e1e', '#111111'][k], rough=0.3), rot=(8 * (k - 1), 6, 0)))
    brass = mat_plain('brass', '#b8893b', metal=1, rough=0.25)
    desk.append(cyl('Lamp base', 0.075, 0.02, (cx + 1.0, cy + 0.2, 1.15), brass))
    desk.append(cyl('Lamp arm', 0.01, 0.35, (cx + 1.0, cy + 0.2, 1.17), brass, rot=(0, -12, 0)))
    desk.append(cyl('Lamp shade', 0.11, 0.12, (cx + 0.94, cy + 0.2, 1.47), mat_plain('shade', '#1f4b33', rough=0.3, coat=0.5), r2=0.045))
    point_light('Desk lamp glow', (cx + 0.94, cy + 0.2, 1.45), 22, (1, 0.8, 0.55), 0.04)
    desk.append(box('Desk phone', (0.19, 0.21, 0.06), (cx - 0.15, cy + 0.2, 1.15), mat_plain('phone', '#202226', rough=0.3), bev=0.012))
    room.prop('Booking desk', desk)

    corner = []
    fx, fy = 2.25, 4.65
    cab = mat_plain('cabinet', '#6f7a72', metal=0.5, rough=0.4, coat=0.2)
    corner.append(box('Filing cabinet', (0.48, 0.6, 1.32), (fx + 0.45, fy + 0.3, 0), cab, bev=0.008))
    for k in range(4):
        corner.append(box(f'Drawer {k}', (0.43, 0.02, 0.28), (fx + 0.45, fy - 0.005, 0.07 + k * 0.315), mat_plain('drawer', '#78847b', metal=0.5, rough=0.35), bev=0.006))
        corner.append(box(f'Drawer pull {k}', (0.14, 0.03, 0.025), (fx + 0.45, fy - 0.03, 0.27 + k * 0.315), mat_plain('pull', '#cfd3d6', metal=1, rough=0.2), bev=0.005))
        corner.append(box(f'Label {k}', (0.09, 0.01, 0.05), (fx + 0.45, fy - 0.02, 0.18 + k * 0.315), mat_plain('label', '#f2efe4', rough=0.7)))
    for k in range(3):
        corner.append(box(f'Box file {k}', (0.1, 0.3, 0.32), (fx + 0.3 + k * 0.12, fy + 0.3, 1.32), mat_plain(f'boxfile{k}', ['#8a2b2b', '#2b4a8a', '#2f6b45'][k], rough=0.5), rot=(0, -6 * k, 0), bev=0.005))
    # water cooler
    wx = fx - 0.12
    corner.append(box('Cooler body', (0.32, 0.34, 0.95), (wx, fy + 0.15, 0), mat_plain('cooler', '#e8e6e0', rough=0.35), bev=0.02))
    corner.append(box('Cooler tray', (0.18, 0.08, 0.02), (wx, fy - 0.03, 0.62), mat_plain('tray', '#3a3d42', rough=0.4)))
    corner.append(box('Tap blue', (0.03, 0.04, 0.04), (wx - 0.05, fy - 0.03, 0.78), mat_plain('tapb', '#2a63d8', rough=0.3)))
    corner.append(box('Tap red', (0.03, 0.04, 0.04), (wx + 0.05, fy - 0.03, 0.78), mat_plain('tapr', '#d83a2a', rough=0.3)))
    bottle = mat_glass('bottle', '#9fd0ea', rough=0.05, ior=1.33)
    corner.append(cyl('Bottle', 0.13, 0.42, (wx, fy + 0.15, 0.95), bottle, r2=0.13))
    corner.append(cyl('Bottle neck', 0.05, 0.06, (wx, fy + 0.15, 0.92), bottle))
    corner.append(cyl('Cup stack', 0.03, 0.22, (wx + 0.2, fy + 0.1, 0.6), mat_plain('cups', '#f5f5f2', rough=0.6), rot=(180, 0, 0)))
    room.prop('Water cooler and files', corner)

    area_light('Fill', (0, 0.8, 2.4), (4, 1), 150, (0.92, 0.95, 1.0), rot=(-70, 0, 0))
    return room


def build_cell():
    """A single cell seen from inside the bars, for the songwriting scene."""
    reset(samples=128, exposure=-0.4)
    world_sky(sun_elevation=22, sun_rotation=140, strength=0.35)
    cam = camera(CAM_H, HORIZON, LENS)
    room = Room('police-cell', 691)
    back = 7.6
    concrete = mat_textured('cell-wall', '#c9c6b8', '#a9a597', scale=3, rough=0.85, bump=0.15, contrast=(0.2, 0.8))
    block = mat_tiles('cell-block', '#a9a796', '#a2a08f', '#7f7c6c', size=0.4, row=0.2, offset=0.5, rough=0.75, coat=0.0, bump=0.5, mottle=2.5, vertical=True, mortar=0.012)
    floor = mat_textured('cell-floor', '#7a7973', '#55544f', scale=2.5, rough=0.5, bump=0.15, coat=0.25)
    plane('Floor', (12, 12), (0, 5, 0), floor)
    wall = box('Back wall', (12, 0.3, 4.2), (0, back + 0.15, 0), block)
    for side in (-1, 1):
        box(f'Side {side}', (0.3, 10, 4.2), (side * 4.3, back - 4, 0), block)
    plane('Ceiling', (12, 12), (0, 4, 3.6), mat_plain('cell-ceil', '#bdb9ab', rough=0.9), rot=(180, 0, 0))
    # high window with bars and a beam of daylight
    cutter = box('Window cut', (1.3, 1.0, 0.7), (1.6, back + 0.15, 2.45), None)
    boolean_cut(wall, cutter)
    steel = mat_plain('cell-steel', '#4e555c', metal=0.9, rough=0.35)
    for i in range(6):
        cyl(f'Win bar {i}', 0.016, 0.7, (1.0 + i * 0.24, back + 0.05, 2.45), steel, verts=12)
    sun_light('Sun', (-52, 0, 18), 6.0, (1.0, 0.84, 0.62), 1.0)
    # bunk with folded blanket, steel toilet-sink, a shelf with a notebook
    box('Bunk', (2.3, 0.8, 0.07), (-1.9, back - 0.42, 0.48), steel, bev=0.01)
    for sx in (-2.95, -0.85):
        box(f'Bunk chain {sx}', (0.012, 0.012, 1.0), (sx, back - 0.78, 0.55), steel)
    mattress = mat_textured('cell-mattress', '#c56a2e', '#a4531f', scale=14, rough=0.85, bump=0.1, sheen=0.4)
    box('Mattress', (2.2, 0.72, 0.11), (-1.9, back - 0.42, 0.55), mattress, bev=0.045)
    box('Blanket', (0.7, 0.6, 0.12), (-2.65, back - 0.42, 0.66), mat_textured('blanket', '#5b6a52', '#46543f', 20, 0.9, bump=0.2, sheen=0.5), bev=0.04)
    box('Pillow', (0.5, 0.45, 0.1), (-1.0, back - 0.42, 0.66), mat_textured('cell-pillow', '#f0eee6', '#d8d5cc', 10, 0.9, bump=0.1), bev=0.05)
    fixture = mat_plain('fixture', '#c3c7cb', metal=1, rough=0.2)
    box('Toilet sink', (0.6, 0.5, 1.0), (2.9, back - 0.25, 0), fixture, bev=0.05)
    box('Shelf', (0.9, 0.3, 0.04), (0.6, back - 0.15, 1.45), steel, bev=0.005)
    box('Notebook', (0.24, 0.18, 0.02), (0.45, back - 0.18, 1.49), mat_plain('notebook', '#2f4f8a', rough=0.5), rot=(0, 0, 8), bev=0.004)
    box('Cup', (0.08, 0.08, 0.1), (0.85, back - 0.15, 1.49), mat_plain('cup2', '#e8e4d8', rough=0.4), bev=0.02)
    graffiti = mat_plain('scratch', '#3a3833', rough=0.9)
    for g in range(5):
        for t in range(4):
            box(f'tally{g}{t}', (0.012, 0.004, 0.17), (-2.9 + g * 0.26 + t * 0.045, back - 0.002, 1.75), graffiti)
        box(f'tally{g}x', (0.22, 0.004, 0.012), (-2.83 + g * 0.26, back - 0.002, 1.83), graffiti, rot=(0, -30, 0))
    text('Scratched words', 'NOT GUILTY', (-1.4, back - 0.003, 2.15), 0.13, graffiti, 'sans-regular', 0.001)
    cage = mat_plain('cage-lamp', '#2c2f33', metal=0.6, rough=0.4)
    sphere('Bulb', 0.07, (-0.4, back - 1.6, 3.42), mat_emit('bulb', '#ffd9a0', 22))
    point_light('Bulb light', (-0.4, back - 1.6, 3.38), 70, (1, 0.82, 0.58), 0.05)
    area_light('Fill', (0, 1.5, 2.6), (3, 1), 80, (0.9, 0.95, 1.0), rot=(-70, 0, 0))

    grime = mat_textured('grime', '#3d3a30', '#5a5646', scale=5, rough=0.9, bump=0.1, contrast=(0.2, 0.9))
    box('Lower wall paint', (8.3, 0.02, 1.05), (0, back - 0.01, 0), mat_tiles('cell-low', '#4f5d52', '#4a584d', '#3a463d', size=0.4, row=0.2, offset=0.5, rough=0.5, coat=0.15, bump=0.5, vertical=True, mortar=0.012, mottle=2.5))
    box('Paint line', (8.3, 0.025, 0.05), (0, back - 0.012, 1.05), mat_plain('paint-line', '#8a2f25', rough=0.4))
    for side in (-1, 1):
        box(f'Side low {side}', (0.02, 10, 1.05), (side * 4.14, back - 4, 0), mat_tiles(f'cell-low-side{side}', '#4f5d52', '#4a584d', '#3a463d', size=0.4, row=0.2, offset=0.5, rough=0.5, coat=0.15, bump=0.5, mottle=2.5, mortar=0.012))
    haze = bpy.data.materials.new('haze')
    haze.use_nodes = True
    nt = haze.node_tree
    for nd in list(nt.nodes):
        nt.nodes.remove(nd)
    vol = nt.nodes.new('ShaderNodeVolumePrincipled')
    vol.inputs['Density'].default_value = 0.035
    vol.inputs['Anisotropy'].default_value = 0.45
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(vol.outputs[0], o.inputs['Volume'])
    box('Haze', (8.2, back - 2.9, 3.55), (0, (back + 2.9) / 2, 0.02), haze)
    bpy.context.scene.cycles.volume_step_rate = 4.0
    # full-width bars right in front of the camera
    bars = []
    fy = 2.6
    dark = mat_textured('front-bars', '#3b4248', '#2a2f34', scale=30, rough=0.38, metal=0.85, bump=0.05)
    for i in range(-14, 15):
        bars.append(cyl(f'Front bar {i}', 0.022, 3.6, (i * 0.22, fy, 0), dark, verts=20))
    bars.append(box('Front rail top', (7, 0.08, 0.09), (0, fy, 2.35), dark, bev=0.01))
    bars.append(box('Front rail low', (7, 0.07, 0.07), (0, fy, 0.95), dark, bev=0.01))
    room.prop('Cell bars', bars)
    return room


if __name__ == '__main__':
    which = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not which or 'booking' in which:
        r = build_booking(); r.render(); r.export(bloom=0.25)
    if not which or 'cell' in which:
        r = build_cell(); r.render(); r.export(bloom=0.3)
