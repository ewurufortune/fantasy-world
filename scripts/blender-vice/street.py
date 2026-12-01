"""Vice City street-level scenes, built and rendered in Blender in the Classic rooms' layer format.

    pip install bpy pillow numpy        # Blender 5.x as a Python module
    python scripts/blender-vice/street.py [bodyshop corner motel calleocho wynwood warehouse garage] [--quick]

Each scene renders the empty set plus each prop group (with its shadow) and writes the game layers to
assets/scene/locations/vc-<scene>/ (props front to back, then Floor, then Wall), previews to outputs/blender-vice/.
`python scripts/blender-vice/emit.py` then prints the location-assets.ts entries.
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from streetkit import *       # noqa: F401,F403
import roomkit

roomkit_preview = os.path.join(roomkit.ROOT, 'outputs', 'blender-vice')


def make_room(location_id, seam):
    r = Room(location_id, seam)
    r.preview = roomkit_preview
    os.makedirs(r.preview, exist_ok=True)
    return r


def sidewalk(y0, y1, width=40, slab=1.2):
    """Wet concrete sidewalk slabs from y0 to y1 with a kerb at y0."""
    m = mat_tiles('sidewalk', '#B9AA96', '#B0A08C', '#8a7e70', size=slab, rough=0.7, coat=0.05, bump=0.2, mottle=2.5)
    return plane('Sidewalk', (width, y1 - y0), (0, (y0 + y1) / 2, 0.0), m)


# ======================================================================= Benny's body shop
def build_bodyshop():
    """Golden hour on Benny's forecourt: flamingo stucco, palms over the roofline, a coupe waiting by the bays."""
    light_scene('golden')
    room = make_room('vc-bodyshop', 700)
    FY = 8.6
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_wet('forecourt', '#C9B9AA', '#B8A898', scale=0.7, puddles=0.22, bump=0.08))
    room.floor_catcher(floor)
    stucco = mat_stucco('bodyshop-stucco', '#F5AEBE', '#E99BAD')
    trim = mat_plain('bodyshop-trim', '#FFF4E8', rough=0.6)
    TOP = 2.95
    bays = [(-2.95, 2.9), (2.35, 2.9)]
    H = 2.45
    xs = [-14]
    for cx, w in bays:
        xs += [cx - w / 2 - 0.12, cx + w / 2 + 0.12]
    xs.append(14)
    for i in range(0, len(xs), 2):
        a, b = xs[i], xs[i + 1]
        box(f'Facade pier {i}', (b - a, 0.35, TOP), ((a + b) / 2, FY + 0.175, 0), stucco)
    for cx, w in bays:
        box(f'Facade lintel {cx}', (w + 0.24, 0.35, TOP - H), (cx, FY + 0.175, H), stucco)
    box('Parapet cap', (28, 0.45, 0.14), (0, FY + 0.1, TOP), trim)
    # stepped deco centre piece carrying the sign
    box('Deco crown', (2.9, 0.4, 0.75), (-0.3, FY + 0.15, TOP), stucco)
    box('Deco crown cap', (3.1, 0.5, 0.12), (-0.3, FY + 0.1, TOP + 0.75), trim)
    box('Deco crown step', (1.4, 0.42, 0.25), (-0.3, FY + 0.14, TOP + 0.87), stucco)
    for k in range(3):
        box(f'Deco band {k}', (28, 0.37, 0.035), (0, FY + 0.16, TOP - 0.15 - k * 0.07), mat_plain('deco-band', '#25C7C2', rough=0.6))
    box('Base band', (28, 0.37, 0.35), (0, FY + 0.16, 0), mat_plain('base-band', '#C9708E', rough=0.7))
    roll_door('Left bay', bays[0][0], FY + 0.05, bays[0][1], H, open_to=1.15, color='#DDE3EE')
    inside = mat_textured('bay-inside', '#8a7462', '#6e5a4a', scale=3, rough=0.8, bump=0.1)
    box('Bay back wall', (8, 0.2, 4), (bays[0][0], FY + 5.0, 0), inside)
    box('Bay side L', (0.2, 5, 4), (bays[0][0] - 2.0, FY + 2.5, 0), inside)
    box('Bay side R', (0.2, 5, 4), (bays[0][0] + 2.0, FY + 2.5, 0), inside)
    plane('Bay floor', (4.2, 5), (bays[0][0], FY + 2.6, 0.002), mat_wet('bay-floor', '#7a6a5a', '#5e5046', scale=1.5, puddles=0.5))
    box('Bay ceiling', (4.2, 5, 0.1), (bays[0][0], FY + 2.6, 3.0), inside)
    car('Lift car', bays[0][0] + 0.1, FY + 2.4, color='#C0392B', facing=1)
    for k, ox in enumerate((-1.6, 1.6)):
        box(f'Lift post {k}', (0.18, 0.18, 2.6), (bays[0][0] + ox, FY + 1.3, 0), mat_plain('lift', '#F6C453', rough=0.5, metal=0.4))
    box('Workbench', (1.6, 0.6, 0.9), (bays[0][0] - 0.6, FY + 4.6, 0), mat_plain('bench', '#4a5a6a', metal=0.5, rough=0.5))
    roomkit.area_light('Bay tube', (bays[0][0], FY + 2.5, 2.95), (2.4, 0.3), 500, hexrgb(SODIUM))
    box('Bay tube lamp', (2.4, 0.1, 0.05), (bays[0][0], FY + 2.5, 2.92), mat_emit('bay-tube', '#ffe2b0', 10))
    roll_door('Right bay', bays[1][0], FY + 0.05, bays[1][1], H, open_to=0.0, color='#BFE8F8')
    painted_text('Bay number 2', '2', (bays[1][0], FY - 0.02, 1.95), 0.42, '#1B1A3A', 'deco')
    painted_text('Bay number 1', '1', (bays[0][0], FY - 0.02, 1.95), 0.42, '#1B1A3A', 'deco')
    ox = 4.55
    box('Office door', (0.95, 0.08, 2.15), (ox, FY - 0.02, 0), mat_plain('office-door', '#25C7C2', rough=0.45, coat=0.3), bev=0.01)
    box('Office door glass', (0.5, 0.02, 0.6), (ox, FY - 0.07, 1.3), mat_plain('office-glass', '#2a3448', rough=0.05, coat=1))
    painted_text('Office stencil', 'OFFICE', (ox, FY - 0.07, 1.78), 0.08, '#FFF4E8', 'mono')
    box('Drainpipe', (0.1, 0.1, TOP), (-4.75, FY - 0.05, 0), mat_plain('pipe', '#FFF4E8', metal=0.2, rough=0.5))
    box('Meter box', (0.45, 0.2, 0.6), (-4.95, FY - 0.1, 1.3), mat_plain('meter', '#9a9cb0', metal=0.4, rough=0.5), bev=0.01)
    # signs: a lit magenta script, painted trade lines, a tin Pennzoil-style plate (no real brand)
    neon_text('Calderon neon', 'Calderón', (-0.3, FY - 0.1, 3.33), 0.4, MAGENTA, 'tube-script', light=30, strength=30)
    painted_text('Auto body paint', 'AUTO BODY · PAINT · TOWING', (-0.3, FY - 0.01, 2.62), 0.12, '#1B1A3A', 'caps', spacing=1.25)
    box('Tin sign', (0.7, 0.02, 0.45), (-4.2, FY - 0.02, 1.9), mat_plain('tin', '#F6C453', rough=0.4, metal=0.3), bev=0.01)
    painted_text('Tin sign text', 'MOTOR OIL', (-4.2, FY - 0.04, 1.9), 0.09, '#C0392B', 'caps')
    box('Price board', (0.9, 0.03, 0.6), (0.9 - 1.5, FY - 0.02, 0.9), mat_plain('board', '#FFF4E8', rough=0.8))
    painted_text('Price text', 'BRAKES $49', (-0.6, FY - 0.04, 1.32), 0.09, '#C0392B', 'caps')
    painted_text('Price text 2', 'TINT · DETAIL', (-0.6, FY - 0.04, 1.08), 0.07, '#1B1A3A', 'caps')
    # palms over the roofline and a hot sky behind
    for k, (px_, py_, h_, ln, sd) in enumerate(((-4.2, 12, 4.6, (0.7, 0), 4), (-2.4, 15, 5.4, (-0.5, 0), 5), (3.4, 12.5, 4.8, (0.6, 0), 6), (5.8, 16, 5.6, (-0.8, 0), 7))):
        palm(f'Roof palm {k}', px_, py_, h=h_, lean=ln, seed=sd, dark=False)
    plant('Door plant', 3.85, FY - 0.35, 1.0)
    cooler('Office cooler', 5.15, FY - 0.4, '#25C7C2')
    tyre_stack('Tyres by the pier', -0.3, FY - 0.45, 3)
    # ---- props: a turquoise coupe parked on the left, the tool chest and a drum on the right (behind the characters)
    room.prop('Parked car', car('Coupe', -3.6, 7.2, color='#25C7C2', facing=1, lights=False))
    chest = mat_plain('tool-chest', '#C0392B', rough=0.35, coat=0.6, metal=0.3)
    tc = [box('Tool chest', (0.8, 0.5, 1.0), (3.55, 7.3, 0.12), chest, bev=0.015)]
    for k in range(5):
        tc.append(box(f'Drawer {k}', (0.72, 0.02, 0.15), (3.55, 7.04, 0.2 + k * 0.18), mat_plain('drawer', '#A52F25', rough=0.35, coat=0.6), bev=0.005))
        tc.append(box(f'Drawer pull {k}', (0.4, 0.02, 0.02), (3.55, 7.02, 0.3 + k * 0.18), mat_plain('pull', '#d8d6e6', metal=1, rough=0.3)))
    for sx in (-0.33, 0.33):
        tc.append(cyl(f'Caster {sx}', 0.05, 0.05, (3.55 + sx, 7.1, 0.02), mat_plain('caster', '#111', rough=0.6), rot=(90, 0, 0)))
    tc += drum('Oil drum', 2.9, 7.0, '#2F6FA8')
    tc.append(box('Rag', (0.3, 0.2, 0.03), (2.9, 7.0, 0.89), mat_textured('rag', '#d8c8b0', '#b0a090', 12, 0.95, bump=0.3), rot=(0, 4, 20)))
    tc.append(box('Radio', (0.4, 0.15, 0.22), (3.5, 7.3, 1.12), mat_plain('radio', '#F6C453', rough=0.4, coat=0.4), bev=0.02))
    room.prop('Tool chest', tc)
    return room, 'golden'


# ======================================================================= The corner
def build_corner():
    light_scene('day')
    room = make_room('vc-corner', 700)
    FY = 8.6
    road = plane('Floor', (60, 60), (0, 30, -0.15), mat_wet('asphalt', '#6a6670', '#5e5a66', scale=0.6, puddles=0.15))
    sw = sidewalk(0, FY + 0.01, 40)
    box('Side street kerb', (0.25, 40, 0.15), (4.25, FY + 20, -0.15), mat_plain('kerb', '#E8DFD2', rough=0.7))
    plane('Side walk far', (3.0, 40), (5.9, FY + 20, 0.0), mat_tiles('sidewalk2', '#DCD2C4', '#D2C7B8', '#A99E90', size=1.2, rough=0.6, bump=0.2))
    room.floor_catcher(sw)
    stucco = mat_stucco('corner-stucco', '#FFF1A8', '#F4E296')
    trim = mat_plain('corner-trim', '#2FA8A0', rough=0.5, coat=0.3)
    # the store: front wall facing us, ending at the corner (x = 3.6); the side street opens to the right
    wx, ww, wh = -1.3, 3.4, 1.6
    dx = 1.55
    facade('Store front', FY, -8.4, 3.6, 3.3, [(wx, 0.7, ww, wh), (dx, 0.0, 0.9, 2.15)], stucco)
    box('Store cornice', (12.3, 0.5, 0.16), (-2.4, FY + 0.1, 3.3), mat_plain('cornice', '#FFFFFF', rough=0.6))

    box('Store base L', (5.4, 0.4, 0.4), (-5.7, FY + 0.15, 0), mat_plain('store-base', '#2FA8A0', rough=0.6))
    plane('Store floor', (5.5, 2.6), (-0.2, FY + 1.3, 0.01), mat_tiles('store-tile', '#bfc6cc', '#9aa2aa', '#55606a', size=0.3, rough=0.3, coat=0.3, bump=0.1))
    box('Store back wall', (6, 0.2, 3), (-0.2, FY + 2.7, 0), mat_plain('store-back', '#8a9a9c', rough=0.7))
    box('Store side', (0.35, 14, 3.3), (3.42, FY + 7.17, 0), stucco)
    # shop window with a security grille and a cool lit interior (shelves)
    frame_box('Window frame', wx, FY - 0.03, 0.7, ww, wh, 0.08, trim)
    
    for k in range(3):
        box(f'Shelf {k}', (ww, 0.35, 0.03), (wx, FY + 1.35, 0.95 + k * 0.45), mat_plain('shelf', '#d8dce4', rough=0.6))
        for j in range(14):
            c = ['#a33f4f', '#d9b04a', '#3f7aa3', '#e6e0d2', '#5b9e6a'][(j + k) % 5]
            box(f'Goods {k}{j}', (0.16, 0.14, 0.2 + 0.08 * ((j * 7 + k) % 3)), (wx - ww / 2 + 0.15 + j * 0.23, FY + 1.3, 0.98 + k * 0.45), mat_plain(f'goods{c}', c, rough=0.5))
    box('Window glass', (ww, 0.01, wh), (wx, FY - 0.05, 0.7), mat_plain('glass', '#a8d8e8', rough=0.02, coat=1, alpha=0.15))
    roomkit.area_light('Store light', (wx + 0.8, FY + 1.3, 2.4), (4.0, 1.4), 200, hexrgb('#d2f2ff'))
    grille = mat_plain('grille', '#3a3a48', metal=0.7, rough=0.45)
    for k in range(29):
        box(f'Grille bar {k}', (0.012, 0.012, wh + 0.1), (wx - ww / 2 + k * ww / 28, FY - 0.12, 0.65), grille)
    for k in range(9):
        box(f'Grille rung {k}', (ww, 0.012, 0.012), (wx, FY - 0.12, 0.66 + k * wh / 8), grille)
    # door to the right of the window, propped by a crate
    frame_box('Door frame', dx, FY - 0.03, 0.0, 0.9, 2.15, 0.08, trim, sill=False)
    box('Door glass', (0.86, 0.02, 2.1), (dx, FY + 0.05, 0.02), mat_plain('door-glass', '#1c1c34', rough=0.02, coat=1, alpha=0.2))
    box('Door bar', (0.8, 0.04, 0.05), (dx, FY - 0.06, 1.0), mat_plain('door-bar', '#9a98ae', metal=1, rough=0.3))
    # posters, painted name, and the one lit sign: "La Esquina"
    for k, (px_, c) in enumerate(((-4.2, '#FF7A8A'), (-5.0, '#25C7C2'))):
        box(f'Poster {k}', (0.6, 0.01, 0.85), (px_, FY - 0.01, 1.0), mat_textured(f'poster{k}', c, '#FFF4E8', 6, 0.9, bump=0.1, contrast=(0.3, 0.95)))
    channel_letters('Esquina letters', 'La Esquina', (-1.3, FY - 0.08, 2.98), 0.42, RED)
    painted_text('Store paint', 'GROCERY · CAFÉ · LOTTO', (-1.3, FY - 0.01, 2.56), 0.14, '#C0392B', 'caps', spacing=1.3)
    painted_text('Open hours', 'OPEN TILL 2', (dx, FY - 0.06, 2.38), 0.07, '#1B1A3A', 'mono')
    # the side street: a far block, a palm and a lit street lamp
    box('Far block', (14, 0.5, 5.2), (12, FY + 18, 0), mat_stucco('far-block', '#FFB8C9', '#F2A4B8'))
    for k in range(6):
        box(f'Far window {k}', (0.9, 0.05, 1.2), (6.2 + k * 1.9, FY + 17.7, 1.2 + (k % 2) * 2.2), mat_plain('far-win', '#3a6a8a', rough=0.05, coat=1))
    palm('Side palm', 6.6, FY + 7, h=6.0, lean=(0.5, 0), seed=7, dark=False)
    palm('Roof palm', -4.6, FY + 6, h=5.4, lean=(0.6, 0), seed=9, dark=False)
    palm('Roof palm 2', 1.6, FY + 9, h=6.2, lean=(-0.5, 0), seed=10, dark=False)
    palm('Far palm', 10.5, FY + 14, h=7.5, lean=(-0.6, 0), seed=11, dark=False)
    car('Kerb car', 6.0, FY + 6.0, color='#FFB8C9', facing=-1)
    for o in bpy.data.objects:
        if o.name.startswith('Kerb car'):
            o.rotation_euler.z = math.radians(90)
    scooter('Kerb scooter', -6.2 + 2.0, FY - 0.6, '#9FE8D6')
    plant('Door plant', 2.4, FY - 0.35, 0.9)
    box('Newspaper box', (0.45, 0.4, 1.0), (-4.7, FY - 0.45, 0), mat_plain('news', '#2F6FA8', rough=0.4, coat=0.3), bev=0.02)
    box('Ice chest sign', (0.8, 0.5, 0.8), (3.0, FY - 0.45, 0), mat_plain('ice-chest', '#F4F0E8', rough=0.4), bev=0.03)
    painted_text('Ice chest word', 'ICE', (3.0, FY - 0.71, 0.55), 0.16, '#2F6FA8', 'caps')
    streetlight('Corner lamp', 4.9, FY + 2.5, h=6.2, arm=1.2, facing=-1, lit=False)
    # ---- props: the pay phone on the left, the bus bench on the right (both behind the characters)
    metal = mat_plain('phone-steel', '#8d90a8', metal=0.9, rough=0.35)
    pp = [cyl('Phone post', 0.05, 1.3, (-3.15, 6.9, 0), mat_plain('post', '#38384c', metal=0.6, rough=0.4)),
          box('Phone hood', (0.62, 0.42, 0.85), (-3.15, 6.85, 1.15), mat_plain('hood', '#2F6FA8', rough=0.4, coat=0.5), bev=0.03),
          box('Phone body', (0.34, 0.16, 0.55), (-3.15, 6.72, 1.25), metal, bev=0.02),
          box('Phone handset', (0.08, 0.06, 0.32), (-3.29, 6.62, 1.36), mat_plain('handset', '#18181f', rough=0.4), bev=0.02),
          box('Phone keypad', (0.14, 0.01, 0.16), (-3.1, 6.63, 1.3), mat_plain('keypad', '#c9cad6', metal=0.6, rough=0.3)),
          box('Phone placard', (0.5, 0.01, 0.1), (-3.15, 6.63, 1.92), mat_plain('placard', '#d8d4e6', rough=0.6))]
    pp.append(painted_text('Phone word', 'PHONE', (-3.15, 6.62, 1.92), 0.06, '#2d3a5c', 'caps'))
    room.prop('Pay phone', pp)
    bench = mat_planks('bench-slats', '#B07A45', '#8a5a30', '#3a2a18', plank=(2.0, 0.12), rough=0.7, coat=0.1)
    legs = mat_plain('bench-legs', '#2a2a3a', metal=0.6, rough=0.4)
    bx, by = 2.75, 6.8
    bb = [box('Bench seat', (1.8, 0.45, 0.05), (bx, by, 0.45), bench), box('Bench back', (1.8, 0.05, 0.6), (bx, by + 0.24, 0.52), bench, rot=(8, 0, 0))]
    for sx in (-0.8, 0.8):
        bb.append(box(f'Bench leg {sx}', (0.06, 0.5, 0.45), (bx + sx, by, 0), legs))
    bb.append(box('Bench ad', (1.7, 0.03, 0.35), (bx, by + 0.3, 0.6), mat_plain('bench-ad', '#FF7A8A', rough=0.6), rot=(8, 0, 0)))
    bb.append(cyl('Bus sign post', 0.035, 2.6, (bx + 1.25, by, 0), legs))
    bb.append(box('Bus sign', (0.45, 0.03, 0.55), (bx + 1.25, by - 0.03, 2.05), mat_plain('bus-sign', '#2f6fa8', rough=0.4), bev=0.01))
    bb.append(painted_text('Bus word', 'BUS', (bx + 1.25, by - 0.05, 2.38), 0.1, '#e6eef8', 'caps'))
    bb.append(painted_text('Bus route', '8', (bx + 1.25, by - 0.05, 2.08), 0.2, '#e6eef8', 'deco'))
    room.prop('Bus bench', bb)
    return room, 'day'


# ======================================================================= Palm Court Motel
def build_motel():
    light_scene('dusk')
    room = make_room('vc-motel', 640)
    BY = 12.0
    court = plane('Floor', (60, 40), (0, 20, 0), mat_tiles('court', '#C8B49C', '#BEA990', '#8a7a66', size=0.6, rough=0.65, coat=0.05, bump=0.2, mottle=3))
    room.floor_catcher(court)
    # the drained pool: a hole in the courtyard between the characters and the rooms
    PX0, PX1, PY0, PY1, D = -2.6, 2.6, 6.2, 10.2, 1.4
    pool_tile = mat_tiles('pool-tile', '#3FB6C8', '#36A8BA', '#1e6a78', size=0.15, rough=0.3, coat=0.3, bump=0.25, mottle=2)
    stain = mat_textured('pool-floor', '#7AA8A8', '#5a8a86', scale=1.2, rough=0.6, bump=0.1)
    plane('Pool floor', (PX1 - PX0, PY1 - PY0), ((PX0 + PX1) / 2, (PY0 + PY1) / 2, -D), stain)
    box('Pool wall far', (PX1 - PX0, 0.1, D), ((PX0 + PX1) / 2, PY1, -D), pool_tile)
    box('Pool wall L', (0.1, PY1 - PY0, D), (PX0, (PY0 + PY1) / 2, -D), pool_tile)
    box('Pool wall R', (0.1, PY1 - PY0, D), (PX1, (PY0 + PY1) / 2, -D), pool_tile)
    box('Pool wall near', (PX1 - PX0, 0.1, D), ((PX0 + PX1) / 2, PY0, -D), pool_tile)
    # courtyard with the pool cut out: four slabs around it
    cm = court.data.materials[0]
    court.location.z = -5   # hide the full slab; rebuild with a hole
    court.hide_render = True
    plane('Court near', (60, PY0 - 0.0 + 10), (0, (PY0 - 10) / 2, 0), cm)
    plane('Court far', (60, 40), (0, PY1 + 20, 0), cm)
    plane('Court left', (30, PY1 - PY0), (PX0 - 15, (PY0 + PY1) / 2, 0), cm)
    plane('Court right', (30, PY1 - PY0), (PX1 + 15, (PY0 + PY1) / 2, 0), cm)
    room.shadow_catchers = [bpy.data.objects['Court near']]
    coping = mat_plain('coping', '#F4EDE2', rough=0.6)
    for nm, sz, lc in (('near', (PX1 - PX0 + 0.5, 0.3, 0.06), (0, PY0 - 0.1, 0)), ('far', (PX1 - PX0 + 0.5, 0.3, 0.06), (0, PY1 + 0.1, 0)),
                       ('L', (0.3, PY1 - PY0 + 0.5, 0.06), (PX0 - 0.1, (PY0 + PY1) / 2, 0)), ('R', (0.3, PY1 - PY0 + 0.5, 0.06), (PX1 + 0.1, (PY0 + PY1) / 2, 0))):
        box(f'Coping {nm}', sz, lc, coping, bev=0.02)
    painted_text('Pool depth', '5 FT', (1.5, PY1 - 0.06, -0.35), 0.12, '#1d2f38', 'caps')
    # pool ladder and a few dead fronds in the deep end
    for sx in (1.6, 2.0):
        rod(f'Ladder rail {sx}', (sx, PY1 - 0.05, 0.6), (sx, PY1 - 0.2, -1.0), 0.02, mat_plain('ladder', '#b9bcd6', metal=1, rough=0.25))
    # the rooms: two floors of doors with a walkway
    stucco = mat_stucco('motel-stucco', '#FFD6A5', '#F2C590')
    box('Motel block', (30, 0.4, 7), (0, BY + 0.2, 0), stucco)
    slab = mat_plain('walkway', '#E8D2B8', rough=0.7)
    box('Walkway slab', (30, 1.6, 0.22), (0, BY - 0.8, 2.85), slab)
    rail = mat_plain('rail', '#FFFFFF', metal=0.3, rough=0.4)
    box('Walkway rail top', (30, 0.05, 0.05), (0, BY - 1.55, 3.95), rail)
    for k in range(61):
        box(f'Baluster {k}', (0.025, 0.025, 0.9), (-15 + k * 0.5, BY - 1.55, 3.07), rail)
    for k in range(9):
        box(f'Column {k}', (0.18, 0.18, 2.85), (-8 + k * 2.0, BY - 1.5, 0), mat_plain('column', '#F2C590', rough=0.7))
    doors = ['#3f8f8c', '#c9708e', '#d9b66a', '#6f7fc6']
    for k in range(9):
        x = -7.0 + k * 2.0
        c = doors[k % 4]
        box(f'Door {k}', (0.9, 0.06, 2.1), (x, BY - 0.02, 0), mat_plain(f'door{c}', c, rough=0.45, coat=0.3), bev=0.01)
        painted_text(f'Door no {k}', str(8 + k), (x, BY - 0.06, 1.75), 0.12, '#f1eef8', 'deco')
        box(f'Upper door {k}', (0.9, 0.06, 2.1), (x, BY - 0.02, 3.07), mat_plain(f'door{c}', c, rough=0.45, coat=0.3), bev=0.01)
        box(f'Window {k}', (0.75, 0.05, 0.8), (x + 0.85, BY - 0.02, 1.0), mat_plain('motel-win', '#3a3048', rough=0.05, coat=1))
    # room 12 has somebody in it: a thin warm line under the curtain
    box('Room 12 glow', (0.73, 0.06, 0.78), (-7.0 + 4 * 2.0 + 0.85, BY - 0.0, 1.01), mat_emit('room12', AMBER, 1.2))
    box('Curtain 12', (0.6, 0.02, 0.62), (-7.0 + 4 * 2.0 + 0.85, BY - 0.07, 1.17), mat_textured('curtain', '#C04FA5', '#9a3a86', 20, 0.9, sheen=0.5))
    for k in range(9):
        x = -7.0 + k * 2.0
        wall_lamp(f'Porch lamp {k}', x - 0.65, BY, 2.2, lit=(k not in (3, 7)), color=SODIUM, energy=70)
    palm('Court palm L', -4.6, BY - 2.2, h=7.5, lean=(0.5, 0), seed=21)
    palm('Court palm R', 5.6, BY - 2.6, h=8.2, lean=(-0.7, 0), seed=22)
    # the sign: a pylon on the right, "Palm Court" lit, "VACANCY" dark
    sx_, sy_ = 3.7, 8.6
    pyl = mat_plain('pylon', '#1F5A6A', rough=0.5, coat=0.3)
    box('Sign pole', (0.2, 0.2, 2.6), (sx_, sy_ + 0.1, 0), mat_plain('pole', '#F4EDE2', metal=0.2, rough=0.5))
    box('Sign cabinet', (2.6, 0.3, 1.1), (sx_ - 0.5, sy_ + 0.1, 2.5), pyl, bev=0.04)
    neon_text('Palm Court neon', 'Palm Court', (sx_ - 0.5, sy_ - 0.08, 3.12), 0.42, RED, 'tube-script', light=40, mount=False, strength=28)
    neon_text('Motel neon', 'MOTEL', (sx_ - 0.5, sy_ - 0.08, 2.72), 0.15, NEON_AMBER, 'caps', light=0, mount=False, spacing=1.6, tube=0.0, strength=28)
    box('Vacancy box', (1.4, 0.25, 0.35), (sx_ - 0.5, sy_ + 0.1, 2.05), pyl, bev=0.02)
    neon_text('No tubes', 'NO', (sx_ - 1.0, sy_ - 0.06, 2.21), 0.16, RED, 'caps', lit=False, mount=False, tube=0.0)
    neon_text('Vacancy tubes', 'VACANCY', (sx_ - 0.3, sy_ - 0.06, 2.21), 0.16, MAGENTA, 'caps', light=15, mount=False, tube=0.0, strength=28)
    spot_light('Courtyard sodium', (-1.0, 6.0, 6.5), 1400, hexrgb(SODIUM), 110, 1.0, radius=0.3)
    for k, (px_, py_) in enumerate(((-6.0, BY - 1.0), (6.5, BY - 1.2))):
        plant(f'Court plant {k}', px_ * 0.55, BY - 1.9, 1.2)
    cooler('Pool cooler', -2.9, 5.7, '#FF7A8A')
    scooter('Lot scooter', 4.6, BY - 2.4, '#FFB8C9', facing=-1)
    # ---- props: the ice machine on the left, a strap lounger on the right
    ice = [box('Ice machine', (0.8, 0.7, 1.45), (-3.6, 7.0, 0), mat_plain('ice-white', '#E8E4EE', rough=0.45, coat=0.3), bev=0.03),
           box('Ice panel', (0.6, 0.02, 0.32), (-3.6, 6.64, 1.0), mat_emit('ice-panel', NEON_CYAN, 1.2)),
           box('Ice door', (0.6, 0.03, 0.5), (-3.6, 6.64, 0.25), mat_plain('ice-door', '#9e9bb2', metal=0.6, rough=0.35), bev=0.01)]
    ice.append(painted_text('Ice word', 'ICE', (-3.6, 6.62, 1.16), 0.17, '#0f2a3a', 'caps', spacing=1.4))
    ice.append(roomkit.area_light('Ice glow', (-3.6, 6.4, 1.15), (0.6, 0.3), 6, hexrgb(CYAN), rot=(-90, 0, 0)))
    room.prop('Ice machine', ice)
    strap = mat_plain('strap', '#e6e1ee', rough=0.5)
    frame = mat_plain('lounger-frame', '#b9bcd6', metal=0.9, rough=0.3)
    lx, ly = 2.75, 5.55
    lo = [rod('Lounger rail L', (lx - 0.9, ly - 0.3, 0.35), (lx + 0.5, ly - 0.3, 0.35), 0.02, frame),
          rod('Lounger rail R', (lx - 0.9, ly + 0.3, 0.35), (lx + 0.5, ly + 0.3, 0.35), 0.02, frame),
          rod('Lounger back L', (lx + 0.5, ly - 0.3, 0.35), (lx + 1.0, ly - 0.3, 0.95), 0.02, frame),
          rod('Lounger back R', (lx + 0.5, ly + 0.3, 0.35), (lx + 1.0, ly + 0.3, 0.95), 0.02, frame)]
    for k in range(10):
        lo.append(box(f'Strap {k}', (0.07, 0.6, 0.015), (lx - 0.85 + k * 0.14, ly, 0.35), strap))
    for k in range(4):
        t = (k + 0.5) / 4
        lo.append(box(f'Back strap {k}', (0.07, 0.6, 0.015), (lx + 0.5 + 0.5 * t, ly, 0.35 + 0.6 * t), strap, rot=(0, -50, 0)))
    for sx in (-0.85, 0.45):
        for sy in (-0.3, 0.3):
            lo.append(rod(f'Lounger leg {sx}{sy}', (lx + sx, ly + sy, 0), (lx + sx, ly + sy, 0.35), 0.018, frame))
    lo.append(box('Towel', (0.5, 0.6, 0.03), (lx - 0.3, ly, 0.37), mat_textured('towel', '#FF7A8A', '#E86A7A', 30, 0.95, sheen=0.6), rot=(0, 0, 6)))
    room.prop('Lounger', lo)
    return room, 'dusk'


# ======================================================================= Calle Ocho
def build_calleocho():
    light_scene('golden')
    room = make_room('vc-calleocho', 700)
    FY = 8.6
    sw = sidewalk(-5, FY + 0.01, 40, slab=0.9)
    room.floor_catcher(sw)
    stucco = mat_stucco('ocho-stucco', '#F7A072', '#EE9262')
    trim = mat_plain('ocho-trim', '#FFFFFF', rough=0.6)
    vx = -1.4
    facade('Shopfront', FY, -12, 12, 3.25, [(vx, 1.0, 1.8, 1.05)], stucco)
    box('Parapet', (24.4, 0.5, 0.16), (0, FY + 0.1, 3.25), trim)
    for k, (px_, py_, h_, ln, sd) in enumerate(((-5.0, 12, 5.3, (0.6, 0), 41), (-2.2, 15, 6.1, (-0.4, 0), 42), (2.0, 12.5, 5.4, (0.5, 0), 43), (5.2, 16, 6.4, (-0.7, 0), 44))):
        palm(f'Street palm {k}', px_, py_, h=h_, lean=ln, seed=sd, dark=False)
    scooter('Cafe scooter', 0.9, FY - 0.7, '#FF7A8A', facing=-1)
    plant('Cafe plant L', -2.6, FY - 0.35, 1.0)
    plant('Cafe plant R', 1.75, FY - 0.35, 0.8, pot='#2FA8A0')
    cooler('Cafe cooler', 4.6, FY - 0.4, '#F6C453')
    box('Cornice', (24, 0.5, 0.16), (0, FY + 0.1, 3.6), trim)
    # azulejo band along the base
    plane('Tile band', (24, 0.7), (0, FY - 0.01, 0.35), mat_tiles('azulejo', '#2d4f8a', '#e2dccb', '#c9c0ad', size=0.14, rough=0.25, coat=0.5, bump=0.15, mottle=6), rot=(90, 0, 0))
    # the ventanita: a walk-up coffee window, lit warm, with a counter
    frame_box('Ventanita frame', vx, FY - 0.04, 1.0, 1.8, 1.05, 0.09, mat_plain('vent-frame', '#2FA8A0', rough=0.5, coat=0.3), sill=False)
    box('Ventanita room', (2.4, 2.0, 0.1), (vx, FY + 1.2, 2.4), mat_plain('vent-ceiling', '#6a4a3a', rough=0.8))
    box('Ventanita side L', (0.1, 2.0, 2.4), (vx - 1.2, FY + 1.2, 0), mat_plain('vent-wall', '#8a6a50', rough=0.8))
    box('Ventanita side R', (0.1, 2.0, 2.4), (vx + 1.2, FY + 1.2, 0), mat_plain('vent-wall', '#8a6a50', rough=0.8))
    box('Ventanita inside', (2.4, 0.05, 2.4), (vx, FY + 2.1, 0), mat_textured('vent-back', '#c9a070', '#a88058', 4, 0.8))
    for k in range(3):
        box(f'Ventanita shelf {k}', (1.6, 0.25, 0.03), (vx, FY + 1.95, 1.3 + k * 0.3), mat_wood('shelf-w', '#7a4a30', '#4a2a18', 3))
    box('Back counter', (1.8, 0.4, 0.95), (vx, FY + 1.1, 0), mat_wood('back-counter', '#7a4a30', '#4a2a18', 3))
    cyl('Espresso machine', 0.18, 0.35, (vx - 0.4, FY + 1.0, 0.95), mat_plain('espresso', '#c9c6d6', metal=1, rough=0.25), rot=(0, 0, 0))
    box('Espresso body', (0.6, 0.35, 0.4), (vx + 0.25, FY + 1.0, 0.95), mat_plain('espresso2', '#b9b6c6', metal=1, rough=0.25), bev=0.03)
    roomkit.area_light('Ventanita light', (vx, FY + 1.2, 2.3), (1.6, 1.0), 220, hexrgb(AMBER))
    box('Counter ledge', (2.1, 0.45, 0.06), (vx, FY - 0.2, 1.0), mat_wood('ledge', '#8a5a38', '#5a3420', 3), bev=0.01)
    for k in range(4):
        cyl(f'Cafecito cup {k}', 0.03, 0.05, (vx - 0.6 + k * 0.32, FY - 0.25, 1.06), mat_plain('cup', '#f1eef8', rough=0.3, coat=0.5), verts=16)
    # striped awning above the window (dark at night)
    aw = mat_tiles('awning', '#FF5F8F', '#FFF4E8', '#FF5F8F', size=0.22, row=3, rough=0.85, coat=0, bump=0.05, mortar=0.0)
    box('Awning', (2.6, 0.9, 0.04), (vx, FY - 0.4, 2.45), aw, rot=(-22, 0, 0))
    painted_text('Ventanita menu', 'CAFECITO  25¢   COLADA  1.00   PASTELITO  50¢', (vx, FY - 0.04, 2.0), 0.065, '#1B1A3A', 'mono')
    # the one lit sign above the window
    channel_letters('Ventanita letters', 'La Ventanita', (vx, FY - 0.08, 2.98), 0.34, '#2F6FA8')
    # the cigar shop door on the right, unlit lettering
    cx_ = 2.6
    box('Tabaco door', (1.1, 0.08, 2.3), (cx_, FY - 0.02, 0), mat_wood('tabaco-door', '#5a3420', '#3a2010', 4, axis='Z'), bev=0.01)
    box('Tabaco transom', (1.1, 0.05, 0.4), (cx_, FY - 0.02, 2.4), mat_plain('transom', '#3a4a60', rough=0.05, coat=1))
    painted_text('Tabaco paint', 'TABACOS · HECHO A MANO', (cx_, FY - 0.03, 3.02), 0.11, '#FFFFFF', 'caps', spacing=1.2)
    barred_window('Tabaco window', 4.3, FY - 0.02, 0.9, 1.0, 1.3, bars=False)
    # a painted rooster mural on the left wall (flat shapes)
    mural = mat_plain('mural-ground', '#25C7C2', rough=0.9)
    plane('Mural panel', (2.2, 1.8), (-4.3, FY - 0.01, 1.85), mural, rot=(90, 0, 0))
    for k, (mx_, mz, r, c) in enumerate(((-4.6, 1.7, 0.45, '#c94f3d'), (-4.1, 2.15, 0.25, '#e0b24a'), (-3.9, 1.5, 0.3, '#2f8f6f'), (-4.75, 2.35, 0.18, '#e6dcc8'))):
        cyl(f'Mural shape {k}', r, 0.01, (mx_, FY - 0.03, mz), mat_plain(f'mshape{c}', c, rough=0.9), rot=(90, 0, 0), verts=32)
    wall_lamp('Arcade lamp', 1.0, FY, 2.75, lit=False)
    # ---- props: the domino table on the left, a planter palm on the right
    tb = mat_wood('domino-top', '#7a4e30', '#4e2e1a', 3)
    dt = [cyl('Domino table top', 0.55, 0.04, (-3.0, 6.4, 0.72), tb, verts=48, bev=0.01),
          cyl('Domino table stem', 0.05, 0.72, (-3.0, 6.4, 0), mat_plain('stem', '#2a2836', metal=0.6, rough=0.4)),
          cyl('Domino table foot', 0.3, 0.03, (-3.0, 6.4, 0), mat_plain('foot', '#2a2836', metal=0.6, rough=0.4))]
    random.seed(8)
    tile = mat_plain('domino', '#efe9da', rough=0.35, coat=0.6)
    for k in range(14):
        a = random.uniform(0, 6.28)
        r_ = random.uniform(0, 0.4)
        dt.append(box(f'Domino {k}', (0.05, 0.1, 0.015), (-3.0 + math.cos(a) * r_, 6.4 + math.sin(a) * r_, 0.76), tile, rot=(0, 0, random.choice((0, 90)) + random.uniform(-8, 8)), bev=0.004))
    chair = mat_plain('chair', '#FFB8C9', rough=0.5, metal=0.2)
    for k, cx in enumerate((-3.75, -2.25)):
        dt.append(box(f'Chair seat {k}', (0.42, 0.42, 0.04), (cx, 6.5, 0.45), chair, bev=0.01))
        dt.append(box(f'Chair back {k}', (0.04 if k else 0.04, 0.42, 0.45), (cx - 0.21 if k == 0 else cx + 0.21, 6.5, 0.49), chair))
        for sx in (-0.18, 0.18):
            for sy in (-0.18, 0.18):
                dt.append(cyl(f'Chair leg {k}{sx}{sy}', 0.015, 0.45, (cx + sx, 6.5 + sy, 0), chair, verts=8))
    room.prop('Domino table', dt)
    pot = mat_textured('pot', '#8a4a32', '#6a3624', 8, 0.8, bump=0.2)
    pl = [cyl('Planter', 0.32, 0.55, (3.25, 7.0, 0), pot, r2=0.26, verts=40, bev=0.02)]
    pl += palm('Planter palm', 3.25, 7.0, h=1.3, lean=(0.1, 0), seed=31, fronds=9, dark=False, scale=0.3)
    for o in pl[1:]:
        o.location.z += 0.55
    room.prop('Planter palm', pl)
    return room, 'golden'


# ======================================================================= Wynwood walls
def mural_image(path, seed=5, w=3072, h=1024):
    """An abstract mural for the warehouse wall: big flat arcs, a palm leaf, dots; painted, not glowing."""
    from PIL import Image, ImageDraw
    random.seed(seed)
    im = Image.new('RGB', (w, h), '#9FE8D6')
    d = ImageDraw.Draw(im)
    pal = ['#FF5F8F', '#FFC857', '#25C7C2', '#7A5CFF', '#FFF4E8', '#FF7A3D', '#2A1660']
    d.rectangle((0, int(h * 0.62), w, h), fill='#FFB8C9')
    for k in range(7):
        cx, cy = random.randint(0, w), random.randint(int(h * 0.2), h)
        r = random.randint(220, 520)
        c = pal[k % len(pal)]
        for j in range(4):
            rr = r - j * 60
            if rr > 30:
                d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=pal[(k + j) % len(pal)])
    # diagonal bands
    for k in range(5):
        x0 = random.randint(-200, w)
        d.polygon([(x0, h), (x0 + 120, h), (x0 + 520, 0), (x0 + 400, 0)], fill=pal[(k * 3) % len(pal)])
    # palm leaf silhouettes
    for k in range(3):
        bx, by = random.randint(200, w - 200), random.randint(200, h - 200)
        L = random.randint(260, 420)
        ang = random.uniform(-0.8, 0.8)
        for i in range(18):
            t = i / 17
            px_ = bx + math.cos(ang) * L * t
            py_ = by - math.sin(ang) * L * t
            ll = 120 * math.sin(math.pi * t)
            for side in (-1, 1):
                a2 = ang + side * 1.1
                d.line([(px_, py_), (px_ + math.cos(a2) * ll, py_ - math.sin(a2) * ll)], fill='#1d6b5e', width=14)
        d.line([(bx, by), (bx + math.cos(ang) * L, by - math.sin(ang) * L)], fill='#1d6b5e', width=10)
    # dot field
    for k in range(260):
        x, y = random.randint(0, w), random.randint(0, h)
        r = random.randint(5, 14)
        d.ellipse((x - r, y - r, x + r, y + r), fill='#f1e7d6')
    from PIL import ImageEnhance
    im.save(path)
    return path


def build_wynwood():
    light_scene('day')
    room = make_room('vc-wynwood', 700)
    FY = 8.6
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_wet('wyn-concrete', '#B5ADA4', '#A69E94', scale=0.8, puddles=0.2))
    room.floor_catcher(floor)
    mural = mural_image(os.path.join(roomkit_preview, 'wynwood-mural.png'))
    wall_m = mat_image('mural-wall', mural, rough=0.85)
    # warehouse wall: the mural runs the full width; a roll door left, a steel door right
    box('Warehouse wall', (24, 0.35, 3.4), (0, FY + 0.175, 0), mat_stucco('wyn-stucco', '#F4EDE2'))
    for k, (px_, py_, h_, ln, sd) in enumerate(((-5.4, 12, 4.6, (0.6, 0), 51), (-1.0, 14, 5.4, (-0.4, 0), 52), (4.6, 12.5, 4.8, (-0.5, 0), 53))):
        palm(f'Yard palm {k}', px_, py_, h=h_, lean=ln, seed=sd, dark=False)
    scooter('Wall scooter', 1.9, FY - 0.6, '#F6C453')
    cooler('Wall cooler', 4.6, FY - 0.4, '#25C7C2')
    plant('Gallery plant', 2.55, FY - 0.35, 1.0, pot='#FF7A8A')
    mp = plane('Mural', (9.8, 3.3), (-2.3, FY - 0.005, 1.65), wall_m, rot=(90, 0, 0))
    uv = mp.data.uv_layers.new(name='UVMap')
    for i, co in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = co
    box('Parapet', (24, 0.45, 0.14), (0, FY + 0.1, 3.4), mat_plain('wyn-cap', '#FFFFFF', rough=0.7))
    roll_door('Loading door', -3.5, FY - 0.01, 2.6, 2.6, open_to=0.0, color='#6a5a8a')
    gx = 3.4
    box('Gallery door', (1.0, 0.08, 2.2), (gx, FY - 0.03, 0), mat_plain('gal-door', '#1B1A3A', metal=0.6, rough=0.35), bev=0.01)
    box('Gallery canopy', (1.6, 0.6, 0.06), (gx, FY - 0.3, 2.45), mat_plain('canopy', '#FFFFFF', metal=0.2, rough=0.4))
    channel_letters('Gallery letters', 'gallery', (gx, FY - 0.08, 2.85), 0.34, MAGENTA, font='tube', depth=0.04)
    painted_text('Gallery hours', 'OPEN LATE · THURSDAYS', (gx, FY - 0.08, 2.3), 0.06, '#1B1A3A', 'mono')
    # one wall-washer flood lights the mural from below the parapet
    box('Flood fixture', (0.5, 0.25, 0.18), (-1.0, FY - 0.2, 3.4), mat_plain('flood', '#2a2840', metal=0.6, rough=0.4), bev=0.02)
    rod('Flood arm', (-1.0, FY - 0.02, 3.5), (-1.0, FY - 0.2, 3.45), 0.02, mat_plain('flood', '#2a2840', metal=0.6, rough=0.4))
    # ---- props: a stepladder with paint cans on the left, a stack of pallets on the right
    al = mat_plain('ladder-al', '#a9abc2', metal=0.9, rough=0.35)
    lx, ly = -3.1, 6.6
    ld = [rod('Ladder leg FL', (lx - 0.25, ly - 0.35, 0), (lx - 0.18, ly, 1.75), 0.02, al),
          rod('Ladder leg FR', (lx + 0.25, ly - 0.35, 0), (lx + 0.18, ly, 1.75), 0.02, al),
          rod('Ladder leg BL', (lx - 0.25, ly + 0.35, 0), (lx - 0.18, ly, 1.75), 0.02, al),
          rod('Ladder leg BR', (lx + 0.25, ly + 0.35, 0), (lx + 0.18, ly, 1.75), 0.02, al),
          box('Ladder top', (0.42, 0.18, 0.05), (lx, ly, 1.74), mat_plain('ladder-top', '#c9682f', rough=0.5))]
    for k in range(4):
        z = 0.35 + k * 0.36
        t = z / 1.75
        ld.append(box(f'Ladder step {k}', (0.48 - 0.12 * t, 0.08, 0.025), (lx, ly - 0.35 * (1 - t), z), al))
    for k, (cx, cy, c) in enumerate(((-2.5, 6.4, '#e86f5a'), (-2.3, 6.65, '#2fa8a0'), (-2.62, 6.75, '#f2c45a'), (-3.75, 6.3, '#7a5cff'))):
        ld.append(cyl(f'Paint can {k}', 0.12, 0.2, (cx, cy, 0), mat_plain('can', '#b9bcd0', metal=0.9, rough=0.3), verts=24))
        ld.append(cyl(f'Paint drip {k}', 0.121, 0.06, (cx, cy, 0.14), mat_plain(f'drip{c}', c, rough=0.4, coat=0.5), verts=24))
    for k in range(5):
        ld.append(cyl(f'Spray can {k}', 0.035, 0.2, (-2.15 + k * 0.09, 6.2, 0), mat_plain(f'spray{k}', ['#d9467a', '#f2c45a', '#2fa8a0', '#f1e7d6', '#7a5cff'][k], rough=0.3, metal=0.4, coat=0.5), verts=16))
    room.prop('Paint ladder', ld)
    pal_ = []
    for k in range(5):
        pal_ += pallet(f'Pallet {k}', 3.5, 6.9, z=k * 0.145)
    room.prop('Pallet stack', pal_)
    return room, 'day'


# ======================================================================= River warehouse
def build_warehouse():
    light_scene('dusk')
    room = make_room('vc-warehouse', 660)
    BY = 10.0
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_wet('wh-concrete', '#8A7A6A', '#76665A', scale=0.7, puddles=0.3, bump=0.06))
    room.floor_catcher(floor)
    tin = mat_corrugated('wh-tin', '#B0703F', '#6E3F28', pitch=0.08, axis='X', rough=0.6, metal=0.4)
    # back wall with a big open dock door; side walls angle in
    DX, DW, DH = 1.6, 4.0, 3.4
    box('Back wall L', (DX - DW / 2 + 9, 0.12, 6), ((DX - DW / 2 - 9) / 2, BY, 0), tin)
    box('Back wall R', (9 - DX - DW / 2, 0.12, 6), ((DX + DW / 2 + 9) / 2, BY, 0), tin)
    box('Back wall top', (DW, 0.12, 6 - DH), (DX, BY, DH), tin)
    box('Side wall L', (0.12, 12, 6), (-6.6, BY - 5, 0), tin)
    steel = mat_plain('wh-steel', '#2F5A6E', metal=0.5, rough=0.5)
    for k, cx in enumerate((-4.2, -0.6, 4.0)):
        box(f'Column {k}', (0.25, 0.25, 6), (cx, BY - 0.2, 0), steel)
    box('Dock header', (DW + 0.3, 0.3, 0.25), (DX, BY - 0.1, DH), mat_plain('header', '#F6C453', rough=0.6))
    for k in range(9):
        box(f'Hazard {k}', (0.25, 0.31, 0.25), (DX - DW / 2 + 0.25 + k * 0.45, BY - 0.1, DH), mat_plain('hazard-dark', '#1b1a22', rough=0.6), rot=(0, 30, 0))
    # outside the door: the dock edge, the river, the far bank and a bridge with a few lights
    plane('Dock apron', (DW + 4, 3.0), (DX, BY + 1.5, 0.0), mat_wet('apron', '#7a6a60', '#665850', scale=1, puddles=0.4))
    plane('River', (80, 60), (DX, BY + 33, -0.8), mat_water('river', '#1A8FB0', rough=0.05, wave_scale=3, bump=0.2))
    box('Far bank', (80, 2, 1.2), (DX, BY + 45, -0.8), mat_plain('bank', '#5a4a6a', rough=0.9))
    for k in range(18):
        box(f'Bank light {k}', (0.12, 0.05, 0.12), (DX - 20 + k * 2.4 + (k % 3) * 0.5, BY + 44, 0.2 + (k % 4) * 0.35), mat_emit('bank-light', SODIUM if k % 3 else '#FFE29A', 5))
    box('Bridge deck', (80, 1.5, 0.4), (DX, BY + 38, 4.0), mat_plain('bridge', '#4A3A5E', rough=0.8))
    for k in range(5):
        box(f'Bridge pier {k}', (0.8, 1.2, 5.0), (DX - 16 + k * 8, BY + 38, -0.8), mat_plain('bridge', '#4A3A5E', rough=0.8))
    for k in range(26):
        sphere(f'Bridge lamp {k}', 0.08, (DX - 25 + k * 2, BY + 37.2, 4.6), mat_emit('bridge-lamp', SODIUM, 12))
    bollard = mat_plain('bollard', '#2a2838', metal=0.5, rough=0.5)
    for bx_ in (DX - 1.4, DX + 1.4):
        cyl(f'Bollard {bx_}', 0.15, 0.5, (bx_, BY + 2.7, 0), bollard)
    # the work lamp over the floor and a foreman's office window with the one lit sign
    bare_bulb('Work lamp', -0.4, 7.2, 3.9, color=SODIUM, energy=600, cord=1.0)
    bare_bulb('Work lamp 2', 3.6, 8.6, 3.9, color=SODIUM, energy=350, cord=0.8)
    drum('Shell drum A', -5.4, BY - 0.6, '#C0392B')
    drum('Shell drum B', -4.8, BY - 0.5, '#2F6FA8')
    cooler('Dock cooler', 0.0, BY - 0.5, '#FF7A8A')
    crate('Shell crate', 5.4, BY - 0.7, 0.0, (1.0, 0.8, 0.8))
    cyl('Work lamp shade', 0.3, 0.2, (-0.4, 7.2, 3.82), mat_plain('shade', '#2F8F6F', metal=0.4, rough=0.4), r2=0.06)
    neon_text('Dock neon', 'DOCK 4', (-2.4, BY - 0.15, 2.2), 0.32, NEON_AMBER, 'tube', light=40, strength=28)
    painted_text('No smoking', 'NO SMOKING', (-5.2, BY - 0.07, 1.6), 0.1, '#FFF4E8', 'caps')
    painted_text('Bay paint', '4', (4.9, BY - 0.07, 1.3), 0.9, '#F6C453', 'deco')
    # ---- props: crates on pallets on the right, a forklift on the left
    random.seed(13)
    cr = []
    cr += pallet('Crate pallet A', 3.3, 6.8)
    cr += crate('Crate A1', 3.3, 6.8, 0.14, (1.1, 0.9, 0.75))
    cr += crate('Crate A2', 3.35, 6.8, 0.89, (0.95, 0.8, 0.6), rot=4)
    cr += pallet('Crate pallet B', 4.4, 7.4)
    cr += crate('Crate B1', 4.4, 7.4, 0.14, (1.1, 0.9, 0.9), rot=-3)
    cr.append(box('Tarp', (1.2, 1.0, 0.04), (3.35, 6.8, 1.49), mat_textured('tarp', '#2f4a6e', '#22385a', 6, 0.7, bump=0.2, sheen=0.3), rot=(4, 0, 6)))
    for k in range(2):
        cr.append(painted_text(f'Crate stencil {k}', ['FRÁGIL', 'PORT OF VICE'][k], (3.3 + k * 0.05, 6.34, 0.55 + k * 0.72), 0.08, '#2a2018', 'mono'))
    room.prop('Crates', cr)
    yel = mat_plain('fork-yellow', '#c99a2e', rough=0.45, coat=0.4)
    blk = mat_plain('fork-black', '#18171f', rough=0.6)
    fx, fy = -3.9, 7.2
    fk = [box('Forklift body', (1.4, 1.0, 0.75), (fx, fy, 0.2), yel, bev=0.05),
          box('Forklift counterweight', (0.4, 1.0, 0.7), (fx - 0.85, fy, 0.2), blk, bev=0.05),
          box('Forklift seat', (0.45, 0.5, 0.3), (fx - 0.2, fy, 0.95), blk, bev=0.04),
          box('Forklift seat back', (0.1, 0.5, 0.45), (fx - 0.45, fy, 1.05), blk, bev=0.03)]
    for sy in (-0.42, 0.42):
        fk.append(rod(f'Forklift post F {sy}', (fx + 0.55, fy + sy, 0.9), (fx + 0.6, fy + sy, 2.1), 0.03, blk))
        fk.append(rod(f'Forklift post B {sy}', (fx - 0.55, fy + sy, 0.9), (fx - 0.55, fy + sy, 2.1), 0.03, blk))
        fk.append(box(f'Mast {sy}', (0.08, 0.1, 2.3), (fx + 0.8, fy + sy * 0.6, 0.05), blk))
        fk.append(box(f'Fork {sy}', (1.0, 0.1, 0.04), (fx + 1.35, fy + sy * 0.6, 0.12), blk))
    fk.append(box('Forklift roof', (1.2, 0.95, 0.04), (fx, fy, 2.1), blk))
    for wx in (fx + 0.45, fx - 0.55):
        fk.append(cyl(f'Forklift wheel {wx}', 0.24, 1.05, (wx, fy - 0.52, 0.24), blk, rot=(-90, 0, 0), verts=32))
    room.prop('Forklift', fk)
    return room, 'dusk'


# ======================================================================= Back-alley garage
def build_garage():
    light_scene('night', exposure=0.6)
    room = make_room('vc-garage', 680)
    BY = 9.0
    floor = plane('Floor', (40, 40), (0, 15, 0), mat_wet('alley', '#4a3a5a', '#3a2e4a', scale=0.8, puddles=0.42))
    room.floor_catcher(floor)
    brick = mat_brick('alley-brick', '#8A4A5A', '#7A3E4E', '#3a2a3a')
    # back wall with the garage opening; the alley runs off to the right toward a lit street
    GX, GW, GH = -1.2, 3.2, 2.6
    box('Garage wall L', (8, 0.3, 7), (GX - GW / 2 - 4, BY + 0.15, 0), brick)
    box('Garage wall R', (1.6, 0.3, 7), (GX + GW / 2 + 0.8, BY + 0.15, 0), brick)
    box('Garage wall top', (GW, 0.3, 7 - GH), (GX, BY + 0.15, GH), brick)
    roll_door('Garage', GX, BY - 0.02, GW, GH, open_to=GH, color='#5c5e7c')
    inner = mat_textured('garage-in', '#6a5048', '#56403a', 4, 0.85, bump=0.15)
    box('Garage back', (4, 0.2, 3), (GX, BY + 5.5, 0), inner)
    box('Garage side L', (0.2, 5.5, 3), (GX - GW / 2 - 0.15, BY + 2.75, 0), inner)
    box('Garage side R', (0.2, 5.5, 3), (GX + GW / 2 + 0.15, BY + 2.75, 0), inner)
    box('Garage ceiling', (GW + 0.5, 5.5, 0.1), (GX, BY + 2.75, GH), inner)
    plane('Garage floor', (GW + 0.3, 5.5), (GX, BY + 2.75, 0.002), mat_wet('garage-floor', '#3a3444', '#2c2836', scale=1.6, puddles=0.5))
    # a car under a fitted cover, one wheel showing, under a single bare bulb
    cover = mat_textured('car-cover', '#C9C2D8', '#ADA6C0', 6, 0.85, bump=0.3, sheen=0.4)
    sphere('Car cover body', 1.0, (GX, BY + 2.6, 0.62), cover, scale=(2.3, 0.95, 0.62))
    sphere('Car cover cabin', 1.0, (GX - 0.2, BY + 2.6, 1.05), cover, scale=(1.15, 0.8, 0.42))
    cyl('Car wheel showing', 0.32, 0.2, (GX + 1.45, BY + 1.75, 0.32), mat_plain('tyre', '#121216', rough=0.75), rot=(-90, 0, 0), verts=40)
    cyl('Car rim showing', 0.2, 0.02, (GX + 1.45, BY + 1.73, 0.32), mat_plain('rim-chrome', '#c9cbe0', metal=1, rough=0.2), rot=(90, 0, 0), verts=32)
    bare_bulb('Garage bulb', GX, BY + 2.4, GH - 0.02, color='#ffd9a0', energy=120, cord=0.4)
    box('Tool wall', (2.2, 0.03, 1.0), (GX, BY + 5.38, 1.0), mat_tiles('peg2', '#6a5a48', '#6a5a48', '#2a2420', size=0.05, rough=0.8, bump=0.1, mortar=0.25))
    # the alley: the right-hand building turns away, a fire escape above, the street glow at the far end
    box('Alley wall R', (0.3, 22, 9), (GX + GW / 2 + 1.75, BY + 11, 0), brick)
    box('Alley wall far', (20, 0.3, 9), (12, BY + 22, 0), mat_brick('far-brick', '#6A4A6A', '#5A3E5A', '#2e2238'))
    box('Street mouth glow', (3.0, 0.1, 3.0), (6.0, BY + 21.8, 0), mat_emit('street-mouth', '#FF6FB0', 1.2))
    roomkit.area_light('Street mouth', (6.0, BY + 21.0, 2.0), (3, 3), 600, hexrgb(MAGENTA), rot=(90, 0, 0))
    # a loud alley: lit windows, a red sign over the door, an amber one down the alley, a cyan accent
    for k in range(6):
        box(f'Alley window {k}', (0.8, 0.05, 1.0), (7.4 + (k % 3) * 1.6, BY + 21.8, 1.4 + (k // 3) * 2.4), mat_emit('alley-win', '#FFC48A' if k % 2 else '#FF9D4D', 2.5))
    neon_text('Garage neon', 'GARAGE', (GX, BY - 0.12, GH + 0.75), 0.3, RED, 'caps', light=60, tube=0.008, strength=30)
    neon_text('Taller neon', 'Taller', (8.6, BY + 21.6, 3.0), 0.7, NEON_AMBER, 'tube-script', light=200, strength=30)
    neon_text('Open neon', '24H', (-4.4, BY - 0.12, 1.9), 0.22, NEON_CYAN, 'caps', light=25, tube=0.006, strength=24)
    box('Open box', (0.75, 0.08, 0.4), (-4.4, BY - 0.04, 1.72), mat_plain('open-box', '#1a1228', rough=0.5))
    scooter('Alley scooter', -3.0, BY - 0.6, '#FF7A8A')
    cooler('Alley cooler', 0.9, BY - 0.4, '#25C7C2')
    esc = mat_plain('fire-escape', '#24222e', metal=0.6, rough=0.5)
    box('Fire escape landing', (2.6, 0.9, 0.05), (-4.6, BY - 0.45, 3.3), esc)
    box('Fire escape rail', (2.6, 0.03, 0.03), (-4.6, BY - 0.9, 4.2), esc)
    for k in range(14):
        box(f'Fire escape bar {k}', (0.02, 0.02, 0.9), (-5.9 + k * 0.2, BY - 0.9, 3.3), esc)
    for k in range(6):
        rod(f'Fire escape stair {k}', (-3.4, BY - 0.6, 3.3 - k * 0.3), (-3.2, BY - 0.6, 3.3 - k * 0.3), 0.02, esc)
    box('AC unit', (0.7, 0.5, 0.45), (1.4, BY - 0.25, 3.1), mat_plain('ac', '#B9B4C8', metal=0.5, rough=0.5), bev=0.02)
    rod('Drip pipe', (1.4, BY - 0.3, 3.1), (1.4, BY - 0.3, 0.0), 0.012, mat_plain('drip', '#3a3a4a', metal=0.5, rough=0.5))
    # the one lit sign: a neon arrow pointing down at the door
    neon_path('Arrow neon', [(0, 0.55), (0, 0.0), (-0.18, 0.18), (0, 0.0), (0.18, 0.18)], (GX + GW / 2 + 0.55, BY - 0.12, 2.75), MAGENTA, tube=0.016, light=50, strength=30)
    painted_text('No parking', 'NO PARKING · TOW AWAY', (GX, BY - 0.02, GH + 0.3), 0.09, '#F4EDE2', 'caps', spacing=1.2)
    street_glow(-2.0, 2.0, 500, color=SODIUM)
    # ---- props: a dumpster on the right, oil drums and a wheel jack on the left
    dg = mat_plain('dumpster', '#2F8F6F', rough=0.45, metal=0.3)
    dx_, dy_ = 3.3, 7.2
    dm = [box('Dumpster body', (1.8, 1.1, 1.05), (dx_, dy_, 0.12), dg, bev=0.03),
          box('Dumpster lid', (1.85, 1.15, 0.06), (dx_, dy_ + 0.02, 1.17), mat_plain('dumpster-lid', '#1d1c26', rough=0.5), rot=(-6, 0, 0), bev=0.01),
          box('Dumpster rail', (1.9, 0.08, 0.08), (dx_, dy_ - 0.57, 0.85), dg)]
    for sx in (-0.75, 0.75):
        dm.append(cyl(f'Dumpster caster {sx}', 0.07, 0.06, (dx_ + sx, dy_ - 0.4, 0.07), mat_plain('caster', '#111', rough=0.6), rot=(90, 0, 0)))
    for k, (bx, by, r) in enumerate(((2.25, 6.9, 0.3), (2.55, 6.6, 0.25))):
        dm.append(sphere(f'Trash bag {k}', r, (bx, by, r * 0.8), mat_plain('trash-bag', '#14131c', rough=0.25, coat=0.6), scale=(1, 0.9, 0.85)))
    room.prop('Dumpster', dm)
    dr = drum('Drum A', -3.4, 7.0, '#5a3a4e') + drum('Drum B', -2.85, 7.3, '#2f4b6e')
    dr += [cyl('Drum C fallen', 0.29, 0.88, (-4.0, 6.6, 0.29), mat_textured('drum-fallen', '#4a4a62', '#1d1a2a', 4, 0.55, metal=0.6, bump=0.1, contrast=(0.55, 1.0)), rot=(90, 0, 70), verts=40)]
    room.prop('Oil drums', dr)
    return room, 'night'


SCENES = {'bodyshop': build_bodyshop, 'corner': build_corner, 'motel': build_motel, 'calleocho': build_calleocho,
          'wynwood': build_wynwood, 'warehouse': build_warehouse, 'garage': build_garage}


if __name__ == '__main__':
    which = [a for a in sys.argv[1:] if not a.startswith('--')] or list(SCENES)
    for name in which:
        r = SCENES[name]()
        r, mode = r if isinstance(r, tuple) else (r, 'night')
        if '--shell' in sys.argv:          # layout check: the whole set in one render, props included
            import bpy
            bpy.context.scene.render.filepath = os.path.join(roomkit_preview, r.id + '-check.png')
            bpy.ops.render.render(write_still=True)
            continue
        if '--export-only' not in sys.argv:     # re-grade from the last renders in outputs/blender-vice/<id>-tmp
            r.render()
        r.export(bloom=0.3 if mode == 'night' else 0.2)
        grade_layers(r.id, mode)
