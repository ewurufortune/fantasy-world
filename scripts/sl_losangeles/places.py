"""Los Angeles's places in Blender: one scene per place, rendered as its room (sl-losangeles-<room>) and its street
front (assets/city/sl_losangeles/fronts/<place>.jpg). See lakit.py for the two cameras and the look.

    python scripts/sl_losangeles/places.py [pier venice ...] [--quick] [--front-only] [--room-only]
    (Blender's Python, or bpy from PyPI: /path/to/python runbl.py scripts/sl_losangeles/places.py -- pier)

Then `node scripts/sl_losangeles/emit.mjs` writes the rooms, layouts and fronts into src/classic/cities/sl_losangeles-art.ts.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lakit import *          # noqa: F401,F403
import lakit                 # noqa: E402
from lakit import cutout     # noqa: E402

SCENES = {}


def scene(name, room, place, mode, door_x=0.0, FY=8.6, card=2.5):
    def wrap(fn):
        SCENES[name] = dict(fn=fn, room=room, place=place, mode=mode, door_x=door_x, FY=FY, card=card)
        return fn
    return wrap


# ================================================================ Santa Monica Pier
@scene('pier', 'sl-losangeles-pier', 'la-smpier', 'golden', door_x=1.2, FY=9.0, card=3.2)
def build_pier(S):
    """Out on the pier at golden hour: Pacific Park's wheel and coaster ahead, the deck running out over the Pacific.
    The front is the blue arch over the ramp at Ocean Avenue, the wheel peeking over it."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=pavers('pier-pave', '#D8CDBD', '#CEC2B0', '#B5AA98'), hills_on=False, back=0.0)
    deck_m = mat_planks('pier-deck', '#A88A68', '#8C7052', '#3E3024', plank=(2.4, 0.2), rough=0.8, coat=0.0)
    deck = plane('Deck', (34, 70), (DX, FY + 35, 0.004), deck_m)
    room.floor_catcher(deck)
    room_only(deck, plane('Sea', (900, 600), (0, FY + 300, -1.2), mat_water('pacific', deep='#2F6C8E', rough=0.06, wave_scale=2.0, bump=0.25)))
    hills(y=260, seed=11, lo=10, hi=34, base='#9FA48C', dark='#7E866E')
    blue = mat_plain('sm-blue', '#1F4F8E', rough=0.45, coat=0.3)
    white = mat_plain('sm-white', '#F3EFE6', rough=0.5)
    gold = paint_glow('sm-gold', '#F3C64F', 0.8)
    A = []
    for sx in (-1, 1):
        A += [box(f'Pylon {sx}', (0.55, 0.55, 6.4), (DX + sx * 4.3, FY, 0), white, bev=0.04),
              box(f'Pylon cap {sx}', (0.75, 0.75, 0.2), (DX + sx * 4.3, FY, 6.4), blue, bev=0.03),
              box(f'Pylon foot {sx}', (0.8, 0.8, 0.5), (DX + sx * 4.3, FY, 0), white, bev=0.03)]
    R0, R1, CZ = 7.6, 6.7, -0.4
    pts = [(DX + R0 * math.sin(math.radians(-36 + 72 * i / 32)), CZ + R0 * math.cos(math.radians(-36 + 72 * i / 32))) for i in range(33)]
    pts += [(DX + R1 * math.sin(math.radians(36 - 72 * i / 32)), CZ + R1 * math.cos(math.radians(36 - 72 * i / 32))) for i in range(33)]
    arch = profile_extrude('Arch band', pts, 0.35, (0, FY - 0.18, 0), blue, bev=0.02)
    letters = arc_text('Arch letters', 'SANTA MONICA', DX, FY - 0.22, CZ, (R0 + R1) / 2 - 0.42, 0.78, gold, font='bebas', span=math.radians(58))
    pnl = box('Harbor panel', (5.2, 0.25, 0.85), (DX, FY - 0.1, 4.95), blue, bev=0.03)
    harbor = text('Harbor words', 'YACHT HARBOR', (DX, FY - 0.25, 5.37), 0.52, white, 'bebas', extrude=0.02, spacing=1.15)
    A += [arch, letters, pnl, harbor, box('Sport plank', (4.6, 0.2, 0.42), (DX, FY - 0.1, 4.35), white, bev=0.02),
          text('Sport words', 'SPORT FISHING  ·  BOATING  ·  CAFES', (DX, FY - 0.22, 4.56), 0.2, blue, 'dm', extrude=0.01)]
    sign(arch, letters, pnl, harbor)
    front_only(A)
    # the front sees the ramp and the sea beyond the arch, and a smaller wheel tucked behind it
    front_only(plane('Front ramp', (9.6, 8), (DX, FY + 4, 0.01), deck_m),
               plane('Front sea', (90, 12), (0, FY + 6, -0.05), mat_water('pacific-f', deep='#3F7FA0', rough=0.08, wave_scale=3.0, bump=0.2)))
    rim = mat_plain('pp-rim', '#F2EEE6', rough=0.4, metal=0.3)
    GON = ['#F2C14E', '#E8574C', '#2F8FC9', '#F3EFE6']

    def wheel(tag, c, r, n, g, leg):
        W = [ring(f'{tag} rim', c, r, 0.12 * r / 8.4, rim), ring(f'{tag} rim in', c, r * 0.9, 0.06 * r / 8.4, rim)]
        for k in range(n):
            a = 2 * math.pi * k / n
            W.append(rod(f'{tag} spoke {k}', c, (c[0] + r * math.cos(a), c[1], c[2] + r * math.sin(a)), 0.03 * r / 8.4 + 0.01, rim))
            W.append(box(f'{tag} gondola {k}', (g, g, g * 1.08), (c[0] + (r + 0.2) * math.cos(a), c[1] - 0.3, c[2] + (r + 0.2) * math.sin(a) - g),
                         mat_plain(f'pp-gon{k % 4}', GON[k % 4], rough=0.4), bev=0.06))
        for sx in (-1, 1):
            W.append(rod(f'{tag} leg {sx}', c, (c[0] + sx * leg, c[1], 0), 0.22 * r / 8.4, rim))
        W.append(cyl(f'{tag} hub', 0.6 * r / 8.4, 0.6, (c[0], c[1] - 0.3, c[2]), mat_plain('pp-hub', '#E8574C'), rot=(90, 0, 0)))
        return W
    room_only(wheel('Wheel', (DX + 7.5, FY + 44, 10.0), 8.4, 20, 0.7, 4.5))
    front_only(wheel('Front wheel', (DX - 8.5, FY + 2.6, 6.2), 4.4, 16, 0.45, 2.6))
    trk = mat_plain('pp-track', '#E8574C', rough=0.4, metal=0.3)
    cpts = [(DX - 16 + t * 0.9, FY + 54, 3 + 6 * abs(math.sin(t * 0.33)) + t * 0.12) for t in range(30)]
    C = [tube_path('Coaster track', cpts, 0.16, trk)] + [rod(f'Coaster leg {i}', (cpts[i][0], cpts[i][1], 0), cpts[i], 0.07, rim) for i in range(0, 30, 3)]
    C += [box('Arcade', (12, 8, 6.2), (DX - 8, FY + 38, 0), stucco('pp-arcade', '#EFE4D2')),
          box('Arcade roof', (12.4, 8.4, 0.3), (DX - 8, FY + 38, 6.2), mat_plain('pp-roof', '#2F8FC9')),
          text('Arcade sign', 'PACIFIC PARK', (DX - 8, FY + 33.9, 4.9), 1.1, paint_glow('pp-sign', '#E8574C', 0.6), 'bebas', extrude=0.05),
          box('Cafe', (8, 6, 3.6), (DX + 12, FY + 22, 0), stucco('pp-cafe', '#F3EEE4')),
          box('Cafe awning', (8, 1.6, 0.1), (DX + 12, FY + 18.4, 2.7), mat_plain('pp-awn', '#2F8FC9'), rot=(-12, 0, 0))]
    room_only(C)
    # pier furniture: railings, the classic double lamps, string lights from post to post
    rail = mat_plain('sm-rail', '#EDE7DC', rough=0.6)
    for sx in (-1, 1):
        x = DX + sx * 5.8
        room_only(box(f'Pier rail {sx}', (0.08, 40, 0.08), (x, FY + 20, 1.05), rail),
                  [box(f'Pier post {sx}{k}', (0.1, 0.1, 1.1), (x, FY + k * 2.0, 0), rail) for k in range(20)])
        for k in range(4):
            room_only(lamp_post(f'Pier lamp {sx}{k}', x, FY + 1 + k * 7, h=4.0, c='#F3EFE6'))
    bulbs = lit('sm-bulb', '#FFE2A8', 6)
    for sx in (-1, 1):
        x = DX + sx * 5.8
        pts_ = [(x, FY + 1 + t * 0.7, 4.3 - 0.5 * math.sin(math.pi * (t % 10) / 10)) for t in range(30)]
        room_only(tube_path(f'String {sx}', pts_, 0.008, mat_plain('cord', '#2B2B2B')),
                  [sphere(f'Bulb {sx}{t}', 0.05, pts_[t], bulbs, segs=8) for t in range(0, 30, 2)])
    for k, (x, y, h) in enumerate(((DX - 8.5, FY + 4, 13), (DX - 12, FY - 2.5, 11.5), (DX + 8.2, FY - 2.8, 12.5), (DX + 13, FY + 3, 14), (DX - 17, FY + 1, 12))):
        la_palm(f'Pier palm {k}', x, y, h=h, seed=40 + k, lean=(0.4 * (-1) ** k, 0.2))
    front_only(fill_block(FY, DX - 22, DX - 6.2, seed=5), fill_block(FY, DX + 6.2, DX + 12, seed=6))
    # ---- props: a lemonade cart (left), a bench with a beach cruiser (right)
    cart = [box('Cart body', (1.6, 0.8, 0.9), (-3.2, 7.0, 0.35), mat_plain('cart', '#F3EFE6', rough=0.4), bev=0.04),
            box('Cart stripe', (1.62, 0.82, 0.14), (-3.2, 7.0, 0.95), mat_plain('cart-stripe', '#E8574C', rough=0.4))]
    for sx in (-0.6, 0.6):
        cart.append(cyl(f'Cart wheel {sx}', 0.3, 0.06, (-3.2 + sx, 6.58, 0.3), mat_plain('tyre', '#1A1A1C'), rot=(90, 0, 0)))
    cart += umbrella('Cart umbrella', -3.2, 7.0, c='#F2C14E', h=2.4, r=1.0)
    for k in range(5):
        cart.append(cyl(f'Lemonade {k}', 0.05, 0.16, (-3.75 + k * 0.26, 6.75, 1.09), mat_plain(f'lem{k % 2}', ['#F6E27A', '#F59AA0'][k % 2], rough=0.2, coat=0.8)))
    room.prop('Lemonade cart', cart)
    room.prop('Bench', bench('Pier bench', 3.3, 7.5) + bike('Cruiser', 3.5, 6.95, '#7FC8C0'))
    cutout('pier-busker', -2.4, 9.4, h=1.7, pose='hips')
    cutout('skye-laurent', 2.2, 10.5, h=1.68, flip=True)
    cutout('airrack', 4.0, 9.8, h=1.76, pose='hips', flip=True)
    return room


# ================================================================ Venice Beach
@scene('venice', 'sl-losangeles-venice', 'la-venice', 'day', door_x=1.0)
def build_venice(S):
    """Windward Avenue at the boardwalk: the old colonnades, a surf shop with boards out front, murals, and the
    VENICE sign strung across the street."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=pavers('vb-pave', '#DED3C1', '#D2C6B2', '#B9AD99', size=1.2), hill_seed=7)
    cream = stucco('vb-cream', '#F1E4CC', '#E7D7BC')
    # the colonnade on the left: arches carrying the upper floor
    C = [box('Colonnade upper', (13, 3.2, 3.6), (DX - 9.5, FY - 1.0, 3.6), cream),
         box('Colonnade cornice', (13.2, 3.4, 0.25), (DX - 9.5, FY - 1.0, 7.2), mat_plain('vb-cornice', '#E3CFAE')),
         box('Colonnade back', (13, 0.4, 3.6), (DX - 9.5, FY + 0.6, 0), cream)]
    for k in range(6):
        x = DX - 15.5 + k * 2.4
        C.append(box(f'Column {k}', (0.42, 0.42, 3.6), (x, FY - 2.4, 0), mat_plain('vb-col', '#F4EADB', rough=0.6)))
        C.append(box(f'Capital {k}', (0.6, 0.6, 0.18), (x, FY - 2.4, 3.42), mat_plain('vb-cap', '#E3CFAE')))
    for k in range(5):
        x = DX - 14.3 + k * 2.4
        C += store(f'Arcade shop {k}', x - 1.1, x + 1.1, FY + 0.35, 3.2, cream, parapet=False, awning=None, door=x)
    for k in range(4):
        C.append(box(f'Upper window {k}', (1.0, 0.06, 1.5), (DX - 14 + k * 3, FY - 2.62, 4.6), glass('vb-upper', '#54636B')))
    # the surf shop at the door, the mural wall on the right
    C += store('Surf shop', DX - 3.0, DX + 3.2, FY, 5.4, stucco('vb-surf', '#7FC4C9', '#73B8BD'), awning='#F3EFE6', door=DX,
               label='VENICE SURF CO.', label_font='bebas', label_color='#1F3B4D', label_size=0.5, label_z=3.38)
    for k, c in enumerate(('#F2C14E', '#E8574C', '#F3EFE6', '#2F8FC9', '#9BCB6B', '#F59AA0')):
        C += board(f'Board {k}', DX - 2.6 + k * 0.42 if k < 3 else DX + 1.3 + (k - 3) * 0.42, FY - 0.35, c)
    C.append(panel('Mural', (8.0, 4.6), (DX + 7.4, FY - 0.03, 0.0), la_mural('vb-mural', 1600, 920, 3, ['#F7E9D2', '#2F8FC9', '#E8574C', '#F2C14E', '#F59AA0']), glow=0.0, rough=0.85))
    C.append(box('Mural wall', (8.2, 0.4, 4.8), (DX + 7.4, FY + 0.2, 0), stucco('vb-mural-wall', '#E8DCC6')))
    # the VENICE sign across the street, hung on cables between two poles (front: over the door)
    pole = steel('vb-pole', '#3B3C3F')
    V = [cyl('Sign pole L', 0.12, 7.6, (DX - 5.4, FY - 2.2, 0), pole), cyl('Sign pole R', 0.12, 7.6, (DX + 5.4, FY - 2.2, 0), pole),
         rod('Cable', (DX - 5.4, FY - 2.2, 7.4), (DX + 5.4, FY - 2.2, 7.4), 0.015, pole)]
    frame = box('Sign frame', (7.4, 0.12, 1.5), (DX, FY - 2.2, 5.5), steel('vb-frame', '#202124'))
    word = text('VENICE', 'VENICE', (DX, FY - 2.32, 6.27), 1.45, paint_glow('vb-letters', '#FBF6EA', 1.2), 'sans-heavy', extrude=0.06, spacing=1.08)
    for k in range(22):
        V.append(sphere(f'Sign bulb {k}', 0.05, (DX - 3.5 + k / 21 * 7.0, FY - 2.3, 5.55), lit('vb-bulb', '#FFE7B0', 8), segs=8))
    V += [frame, word, rod('Hanger L', (DX - 3.3, FY - 2.2, 7.0), (DX - 3.3, FY - 2.2, 7.4), 0.012, pole), rod('Hanger R', (DX + 3.3, FY - 2.2, 7.0), (DX + 3.3, FY - 2.2, 7.4), 0.012, pole)]
    sign(frame, word)
    for k, (x, y, h) in enumerate(((DX - 6.8, FY - 3.0, 13.5), (DX + 4.6, FY - 3.4, 15), (DX + 11.5, FY - 2.6, 12.5), (DX - 17.5, FY - 3.2, 14))):
        la_palm(f'Venice palm {k}', x, y, h=h, seed=70 + k, lean=(0.3 * (-1) ** k, 0.1))
    front_only(fill_block(FY, DX - 24, DX - 16.2, seed=9))
    # ---- props: a skate ledge with a board and a boombox (left), bike rentals (right)
    sk = [box('Skate ledge', (2.4, 0.5, 0.45), (-3.3, 7.4, 0), concrete('vb-ledge', '#CFC6B8', '#BEB4A4')),
          box('Ledge edge', (2.4, 0.06, 0.04), (-3.3, 7.13, 0.45), steel('vb-coping', '#9A9DA1'))]
    deck = mat_plain('vb-deck', '#1D1D20', rough=0.6)
    sk += [box('Skateboard', (0.8, 0.22, 0.02), (-2.6, 6.9, 0.07), deck, bev=0.01)]
    for dx in (-0.28, 0.28):
        for dy in (-0.08, 0.08):
            sk.append(cyl(f'Truck wheel {dx}{dy}', 0.03, 0.03, (-2.6 + dx, 6.9 + dy, 0.02), mat_plain('vb-wheel', '#F2C14E'), rot=(90, 0, 0)))
    sk += [box('Boombox', (0.6, 0.2, 0.32), (-3.8, 7.4, 0.45), mat_plain('vb-boom', '#C9C3B8', rough=0.4), bev=0.02),
           cyl('Boombox L', 0.09, 0.02, (-3.95, 7.29, 0.6), mat_plain('vb-spk', '#1D1D20'), rot=(90, 0, 0)),
           cyl('Boombox R', 0.09, 0.02, (-3.65, 7.29, 0.6), mat_plain('vb-spk', '#1D1D20'), rot=(90, 0, 0))]
    room.prop('Skate ledge', sk)
    rack = [rod('Bike rack', (2.4, 7.6, 0.0), (4.6, 7.6, 0.0), 0.02, steel())]
    for k, c in enumerate(('#E8574C', '#7FC8C0', '#F2C14E')):
        rack += bike(f'Rental {k}', 2.8 + k * 0.85, 7.5 - k * 0.06, c)
    room.prop('Bike rentals', rack)
    cutout('deshae-frost', -1.9, 7.9, h=1.78, pose='hips')
    cutout('bryce-hall', -0.9, 7.9, h=1.76, flip=True)
    cutout('king-bach', 2.0, 7.4, h=1.8, pose='hips', flip=True)
    return room


# ================================================================ Erewhon
@scene('erewhon', 'sl-losangeles-erewhon', 'la-erewhon', 'day', door_x=0.6)
def build_erewhon(S):
    """Erewhon on Venice Boulevard: deep green steel and glass, crates of fruit in the window, the tonic bar's
    counter on the sidewalk and olive trees in black planters."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=pavers('ew-pave', '#E2DCD0', '#D8D1C3', '#BDB5A7', size=1.0), hill_seed=13)
    green = mat_plain('ew-green', '#2F4A3B', rough=0.5)
    cream = mat_plain('ew-cream', '#F2EAD8', rough=0.5)
    E_ = [box('Market wall', (22, 0.6, 4.6), (DX - 3, FY + 0.3, 0), stucco('ew-wall', '#EDE6D8')),
          box('Market parapet', (22.2, 0.7, 0.18), (DX - 3, FY + 0.3, 4.6), mat_plain('ew-parapet', '#2F4A3B', rough=0.5)),
          box('Market band', (14, 0.4, 1.4), (DX - 1.5, FY - 0.15, 2.95), green, bev=0.02),
          box('Market canopy', (14, 1.8, 0.14), (DX - 1.5, FY - 0.9, 2.75), green)]
    name = text('Erewhon name', 'erewhon', (DX - 1.5, FY - 0.38, 3.48), 0.72, paint_glow('ew-name', '#F2EAD8', 0.4), 'caslon', extrude=0.04, spacing=1.05)
    sign(name)
    E_.append(name)
    E_.append(text('Market sub', 'MARKET  ·  TONIC BAR  ·  KITCHEN', (DX - 1.5, FY - 1.82, 2.67), 0.13, cream, 'dm', extrude=0.004, rot=(90, 0, 0)))
    E_.append(box('Glass front', (13, 0.06, 2.4), (DX - 1.5, FY - 0.02, 0.3), glass('ew-glass', '#3E4E48')))
    E_.append(box('Glass inside', (12.8, 0.04, 2.3), (DX - 1.5, FY + 0.12, 0.35), lit('ew-in', '#FFF3DE', 1.1)))
    for k in range(6):
        E_.append(box(f'Glass mullion {k}', (0.08, 0.1, 2.4), (DX - 8 + k * 2.6, FY - 0.06, 0.3), steel('ew-mull', '#1E2622')))
    E_.append(box('Market door', (1.5, 0.08, 2.5), (DX, FY - 0.06, 0), glass('ew-door', '#26302B')))
    # produce in the window: crates with fruit and greens
    FRUIT = ['#E8574C', '#F2A93B', '#F6D45A', '#7DA84A', '#B33B4C', '#F08A5D']
    rnd = random.Random(4)
    for k in range(8):
        x = DX - 7.2 + k * 1.15 + (1.2 if k > 3 else 0)
        E_.append(box(f'Crate {k}', (0.9, 0.5, 0.35), (x, FY + 0.35, 0.55), mat_planks('ew-crate', '#B99068', '#9C7650', '#4A3826', plank=(1.0, 0.1), rough=0.8, coat=0)))
        c = FRUIT[k % len(FRUIT)]
        for j in range(7):
            E_.append(sphere(f'Fruit {k}{j}', 0.08, (x - 0.3 + (j % 4) * 0.2 + rnd.uniform(-0.03, 0.03), FY + 0.3 + (j // 4) * 0.14, 0.95), mat_plain(f'ew-fruit{k}', c, rough=0.45, coat=0.3), segs=12))
    # the tonic bar's window on the right
    E_ += [box('Tonic bar', (4.6, 0.6, 3.2), (DX + 6.5, FY + 0.1, 0), cream),
           box('Tonic window', (3.4, 0.05, 1.2), (DX + 6.5, FY - 0.22, 1.1), lit('ew-tonic-in', '#FFF1DA', 1.6)),
           box('Tonic counter', (3.8, 0.5, 0.06), (DX + 6.5, FY - 0.45, 1.05), mat_plain('ew-counter', '#C9B48E', rough=0.4)),
           text('Tonic sign', 'TONIC BAR', (DX + 6.5, FY - 0.23, 2.75), 0.36, green, 'dm', extrude=0.01)]
    for k, c in enumerate(('#F5B6C4', '#9BCB6B', '#F6D45A', '#C8A2E0')):
        E_.append(cyl(f'Smoothie {k}', 0.045, 0.18, (DX + 5.4 + k * 0.5, FY - 0.45, 1.11), mat_plain(f'ew-sm{k}', c, rough=0.2, coat=0.9)))
    for k, (x, h) in enumerate(((DX - 9.6, 14), (DX + 9.4, 13))):
        la_palm(f'Erewhon palm {k}', x, FY - 3.0, h=h, seed=90 + k)
    front_only(fill_block(FY, DX - 24, DX - 14, seed=12))
    # ---- props: olive trees and a cafe table (left), a planter and bench (right)
    L = olive_tree('Olive L', -4.2, 7.6, s=1.0) + planter('Olive pot L', -4.2, 7.6, w=0.9, h=0.75, leaf='#6E7C58', tall=0.1) + cafe_table('Cafe table', -2.7, 7.2)
    room.prop('Olive trees', L)
    R = olive_tree('Olive R', 4.2, 7.7, s=1.0) + planter('Olive pot R', 4.2, 7.7, w=0.9, h=0.75, leaf='#6E7C58', tall=0.1) + bench('Market bench', 2.7, 7.6, wood='#B99068')
    room.prop('Planter bench', R)
    cutout('emma-chamberlain', -1.8, 7.9, h=1.66)
    cutout('addison-rae', 1.9, 7.65, h=1.68, pose='hips', flip=True)
    cutout('mia-santos', 3.3, 7.65, h=1.66, flip=True)
    return room


# ================================================================ The Mulholland House
@scene('creatorhouse', 'sl-losangeles-creatorhouse', 'la-creatorhouse', 'day', door_x=1.4, FY=10.4)
def build_creatorhouse(S):
    """A creator house up on Mulholland: white boxes and floor-to-ceiling glass, a cantilevered roof, a wood-slat
    wall with the house's name, and the pool every video is shot beside."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=mat_tiles('ch-deck', '#ECE7DE', '#E4DED3', '#CFC8BB', size=0.9, rough=0.6, coat=0.1, bump=0.03), hill_seed=21)
    white = stucco('ch-white', '#F6F4EF', '#EEEBE4')
    H = [box('House lower', (20, 0.6, 3.4), (DX - 2, FY + 0.3, 0), white),
         box('House upper', (13, 6.0, 3.0), (DX - 4.5, FY + 2.2, 3.4), white),
         box('Roof slab', (15, 7.4, 0.28), (DX - 4.5, FY + 1.8, 6.4), mat_plain('ch-roof', '#F2F0EA')),
         box('Lower roof', (22, 2.4, 0.22), (DX - 2, FY - 0.6, 3.4), mat_plain('ch-roof2', '#F2F0EA'))]
    for k in range(5):
        H.append(box(f'Slider {k}', (2.8, 0.06, 3.0), (DX - 9.5 + k * 2.95, FY - 0.02, 0.2), glass('ch-glass', '#6E8590', rough=0.03)))
        H.append(box(f'Slider frame {k}', (0.06, 0.1, 3.0), (DX - 8.05 + k * 2.95, FY - 0.06, 0.2), steel('ch-frame', '#202124')))
    H.append(box('Interior', (14.6, 0.04, 2.9), (DX - 3.6, FY + 0.25, 0.25), lit('ch-in', '#F7EEE0', 0.9)))
    for k in range(3):
        H.append(box(f'Upper glass {k}', (3.6, 0.06, 2.4), (DX - 9.3 + k * 4.0, FY - 0.82, 3.75), glass('ch-glass', '#6E8590', rough=0.03)))
    slats = mat_wood('ch-slats', '#B8875A', '#8E6440', scale=4.0, rough=0.5, coat=0.3, axis='Z')
    H.append(box('Slat wall', (4.4, 0.3, 3.4), (DX + 6.0, FY + 0.05, 0), slats))
    for k in range(18):
        H.append(box(f'Slat {k}', (0.12, 0.08, 3.3), (DX + 3.95 + k * 0.24, FY - 0.15, 0.05), slats))
    plaque = text('House name', 'THE MULHOLLAND HOUSE', (DX + 5.4, FY - 0.25, 2.35), 0.2, mat_plain('ch-steel', '#2A2B2E', metal=0.8, rough=0.3), 'dm', extrude=0.02, spacing=1.2)
    no = text('House number', '8800', (DX + 5.4, FY - 0.25, 2.0), 0.18, mat_plain('ch-steel', '#2A2B2E', metal=0.8, rough=0.3), 'dm-med', extrude=0.02)
    H += front_only(plaque, no)  # the room would only catch its first letters at the frame's edge
    sign(plaque, no)
    # the pool between you and the house
    pool = [plane('Pool water', (9.0, 2.4), (DX - 3.8, FY - 1.9, 0.012), mat_water('ch-pool', deep='#3FA9C9', rough=0.02, wave_scale=6, bump=0.15)),
            box('Pool edge tile', (9.2, 2.6, 0.006), (DX - 3.8, FY - 1.9, 0.002), mat_plain('ch-pool-tile', '#8CC4D0', rough=0.3))]
    for sx in (-1, 1):
        pool.append(box(f'Pool coping {sx}', (9.4, 0.25, 0.04), (DX - 3.8, FY - 1.9 + sx * 1.3, 0.0), mat_plain('ch-coping', '#F4F1EA', rough=0.5)))
    H += pool
    for k, (x, y, h) in enumerate(((DX + 9.4, FY + 1.5, 12.5), (DX - 14.5, FY + 2.0, 11))):
        la_palm(f'House palm {k}', x, y, h=h, seed=110 + k)
    H += olive_tree('House olive', DX + 9.0, FY - 0.8, h=3.0, s=1.1)
    gate = front_only(box('Street wall', (7.0, 0.35, 1.4), (DX - 13.0, FY - 5.4, 0), white),
                      box('Gate post L', (0.3, 0.4, 2.0), (DX - 9.95, FY - 5.4, 0), white),
                      box('Gate post R', (0.3, 0.4, 2.0), (DX - 6.65, FY - 5.4, 0), white),
                      *[box(f'Gate slat {k}', (0.16, 0.06, 1.8), (DX - 9.6 + k * 0.245, FY - 5.4, 0.08), slats) for k in range(12)])
    # ---- props: a ring light and camera on a tripod (left), loungers under an umbrella (right)
    room.prop('Ring light', ring_light('Ring light', -3.0, 7.0) + tripod_cam('Camera', -4.1, 7.4))
    lg = []
    for k in range(2):
        x = 2.8 + k * 1.1
        cush = mat_plain('ch-cushion', '#F4F1EA', rough=0.85)
        lg += [box(f'Lounger {k}', (0.7, 1.9, 0.28), (x, 7.5, 0.1), cush, bev=0.05),
               box(f'Lounger back {k}', (0.7, 0.7, 0.08), (x, 8.3, 0.38), cush, rot=(40, 0, 0), bev=0.03),
               box(f'Lounger frame {k}', (0.74, 1.95, 0.1), (x, 7.5, 0.0), steel('ch-lounger', '#2A2B2E'))]
    lg += umbrella('Pool umbrella', 4.4, 8.3, c='#F4F1EA', h=2.6, r=1.4)
    room.prop('Loungers', lg)
    cutout('charli-damelio', 2.8, 8.4, h=1.62, pose='hips', flip=True)
    cutout('marco-vale', 3.7, 9.1, h=1.8, flip=True)
    cutout('logan-paul', -1.2, 10.1, h=1.84, pose='hips')
    return room


# ================================================================ Runyon Canyon
def city_below(y=380, z=-60, seed=5, x0=-500, x1=500):
    """The basin seen from the hills: a hazy grid floor far below and Downtown's towers at the horizon."""
    rnd = random.Random(seed)
    objs = [plane('Basin', (1600, 900), (0, y + 300, z), mat_textured('la-basin', '#B9B3A2', '#A39E8F', scale=0.05, rough=0.95, bump=0.0))]
    tower = [mat_plain('la-tower-a', '#C9CDD1', rough=0.3, metal=0.3), mat_plain('la-tower-b', '#9EA8B0', rough=0.25, metal=0.4), mat_plain('la-tower-c', '#D8D2C6', rough=0.5)]
    for k in range(26):
        x = rnd.uniform(60, 220) * (1 if k % 3 else -0.35)
        h = rnd.uniform(40, 180) if abs(x) > 40 else rnd.uniform(30, 90)
        w = rnd.uniform(10, 22)
        objs.append(box(f'Tower {k}', (w, w, h), (x, y + rnd.uniform(0, 80), z), tower[k % 3]))
    return room_only(objs)


@scene('trail', 'sl-losangeles-trail', 'la-runyon', 'golden', door_x=0.8, FY=9.0, card=2.6)
def build_trail(S):
    """The top of Runyon Canyon at golden hour: the dirt summit, the trail sign, a bench and the whole basin out to
    Downtown's towers. The front is the gate at Fuller Avenue."""
    FY, DX = S['FY'], S['door_x']
    dirt = mat_textured('rc-dirt', '#C9AE86', '#B39672', scale=3.0, rough=0.95, bump=0.25)
    room = base(S, pave=dirt, hills_on=False)
    room_only(plane('Summit', (90, 30), (0, FY + 14, 0), dirt))
    city_below()
    hills(y=520, seed=31, lo=40, hi=90, base='#A9A48E', dark='#8E8C76')
    scrub = mat_textured('rc-scrub', '#7D8A5E', '#5E6C46', scale=10, rough=0.95, bump=0.4)
    rnd = random.Random(8)
    for k in range(26):
        x = rnd.uniform(-22, 22)
        if abs(x - DX) < 3.0:
            continue
        sphere(f'Scrub {k}', rnd.uniform(0.4, 0.9), (x, FY + rnd.uniform(-0.5, 6), 0.1), scrub, scale=(1.4, 1, 0.7), segs=14)
    # a low split-rail fence along the edge and the brown trail sign
    wood = mat_wood('rc-wood', '#8A6744', '#5E4630', scale=6, rough=0.8, coat=0.0)
    F = []
    for k in range(-8, 9):
        F.append(box(f'Fence post {k}', (0.14, 0.14, 1.05), (DX + k * 2.2, FY + 0.6, 0), wood))
    for z in (0.45, 0.9):
        F.append(box(f'Fence rail {z}', (36, 0.08, 0.1), (DX, FY + 0.6, z), wood))
    brown = mat_plain('rc-sign', '#5A3F2A', rough=0.7)
    S1 = box('Trail sign', (2.6, 0.12, 1.0), (DX - 3.6, FY - 0.8, 1.2), brown, bev=0.02)
    S2 = text('Trail sign words', 'RUNYON CANYON PARK', (DX - 3.6, FY - 0.88, 1.85), 0.22, mat_plain('rc-ink', '#F1E6CF', rough=0.7), 'dm', extrude=0.005)
    S3 = text('Trail sign sub', 'CITY OF LOS ANGELES  ·  OPEN SUNRISE TO SUNSET', (DX - 3.6, FY - 0.88, 1.5), 0.08, mat_plain('rc-ink', '#F1E6CF', rough=0.7), 'dm-med', extrude=0.004)
    F += [S1, S2, S3, box('Sign leg L', (0.12, 0.12, 1.3), (DX - 4.7, FY - 0.8, 0), wood), box('Sign leg R', (0.12, 0.12, 1.3), (DX - 2.5, FY - 0.8, 0), wood)]
    room_only(F)
    # the front: the stone gate at the trailhead, its sign on the gate
    stone = mat_textured('rc-stone', '#B8A68C', '#9C8B72', scale=5, rough=0.9, bump=0.35)
    G = [box('Gate pillar L', (1.1, 1.1, 3.0), (DX - 2.4, FY, 0), stone, bev=0.06), box('Gate pillar R', (1.1, 1.1, 3.0), (DX + 2.4, FY, 0), stone, bev=0.06),
         box('Gate wall L', (14, 0.7, 1.6), (DX - 10, FY + 0.2, 0), stone), box('Gate wall R', (6, 0.7, 1.6), (DX + 6, FY + 0.2, 0), stone)]
    for k in range(11):
        G.append(rod(f'Gate bar {k}', (DX - 1.7 + k * 0.34, FY, 0.1), (DX - 1.7 + k * 0.34, FY, 2.3), 0.02, steel('rc-iron', '#1E1F21')))
    gs = box('Gate sign', (4.6, 0.14, 1.1), (DX, FY - 0.3, 3.1), brown, bev=0.02)
    gw = text('Gate sign words', 'RUNYON CANYON PARK', (DX, FY - 0.39, 3.68), 0.38, mat_plain('rc-ink', '#F1E6CF', rough=0.7), 'dm', extrude=0.005)
    gsub = text('Gate sign sub', 'CITY OF LOS ANGELES', (DX, FY - 0.39, 3.33), 0.16, mat_plain('rc-ink', '#F1E6CF', rough=0.7), 'dm-med', extrude=0.004)
    G += [gs, gw, gsub]
    sign(gs, gw, gsub)
    front_only(G)
    for k, (x, y, h) in enumerate(((DX - 7, FY + 1.5, 13), (DX + 6.2, FY + 1.0, 11.5), (DX - 13.5, FY + 0.5, 12))):
        front_only(la_palm(f'Gate palm {k}', x, y, h=h, seed=130 + k))
    front_only(fill_block(FY, DX - 24, DX - 17, seed=14))
    # ---- props: a bench (left), a dog-water station and a bin (right)
    room.prop('Summit bench', bench('Summit bench', -3.2, 7.4, wood='#8A6744'))
    dog = [cyl('Water post', 0.08, 1.0, (3.4, 7.3, 0), steel('rc-post', '#3A4A3E')),
           cyl('Water bowl', 0.22, 0.08, (3.65, 7.1, 0), steel('rc-bowl', '#9A9DA1'), r2=0.18)] + trash_can('Summit bin', 4.3, 7.6, c='#3A4A3E')
    room.prop('Dog water', dog)
    cutout('tess-harlow', -1.8, 9.0, h=1.68, pose='hips')
    cutout('bradley-martyn', 1.8, 9.0, h=1.86, flip=True)
    cutout('andre-moss', 3.0, 9.0, h=1.82, pose='hips', flip=True)
    return room


# ================================================================ The Hollywood Sign
def sign_letters(tag, x0, y, z0, h, mat, gap=0.18, tilt=0.0):
    """HOLLYWOOD, white sheet letters on a scaffold, each standing on the slope at its own height."""
    objs, x = [], x0
    w = h * 0.72
    for i, ch in enumerate('HOLLYWOOD'):
        z = z0 + tilt * i
        t = text(f'{tag} {ch}{i}', ch, (x + w / 2, y, z + h / 2), h * 1.3, mat, 'sans-heavy', extrude=h * 0.02)
        objs.append(t)
        for lx in (0.25, 0.75):
            objs.append(rod(f'{tag} leg {i}{lx}', (x + w * lx, y + h * 0.05, z - h * 0.2), (x + w * lx, y + h * 0.05, z + h * 0.8), h * 0.01, steel('hs-scaffold', '#6E6A62')))
        x += w * (1.24 if ch in 'WM' else 1.0) + h * gap
    return objs


@scene('sign', 'sl-losangeles-sign', 'la-hollywoodsign', 'day', door_x=1.0, FY=9.0, card=3.0)
def build_sign(S):
    """The lookout under Mount Lee: a stone wall and railing, coin binoculars, sage scrub, and the Hollywood Sign
    up on the ridge."""
    FY, DX = S['FY'], S['door_x']
    dirt = mat_textured('hs-ground', '#CDB993', '#B9A47E', scale=3.0, rough=0.95, bump=0.2)
    room = base(S, pave=pavers('hs-pave', '#D6CDBD', '#CBC1B0', '#B0A694', size=1.2), hills_on=False)
    room_only(plane('Lookout ground', (90, 60), (0, FY + 30, -0.02), dirt))
    # Mount Lee: the ridge rising behind, the letters on its face
    rnd = random.Random(2)
    verts, faces = [], []
    n = 60
    for i in range(n + 1):
        x = -260 + 520 * i / n
        ridge = 46 + 18 * math.exp(-((x - 30) / 90) ** 2) + 6 * math.sin(i * 0.9) + rnd.uniform(-2, 2)
        verts += [(x, 90, -2), (x, 150, ridge * 0.55), (x, 210, ridge)]
        if i:
            a, b = (i - 1) * 3, i * 3
            faces += [(a, b, b + 1, a + 1), (a + 1, b + 1, b + 2, a + 2)]
    room_only(mesh('Mount Lee', verts, faces, mat_textured('hs-hill', '#A8A27F', '#878461', scale=0.35, rough=0.95, bump=0.3, contrast=(0.3, 0.7)), smooth=True))
    white = paint_glow('hs-white', '#F7F5EF', 0.25, rough=0.6)
    room_only(sign_letters('Sign', DX - 52, 168, 32, 13.5, white, tilt=0.6))
    room_only(rod('Antenna', (DX + 70, 210, 50), (DX + 70, 210, 72), 0.6, steel('hs-ant', '#9A9DA1')))
    # the front sees a short ridge right behind the wall, with the letters on it
    rv, rf = [], []
    for i in range(41):
        x = DX - 18 + 30 * i / 40
        rv += [(x, FY + 0.8, -0.5), (x, FY + 1.8, 2.2 + 0.6 * math.sin(i * 0.5) + 0.05 * i)]
        if i:
            rf.append(((i - 1) * 2, i * 2, i * 2 + 1, (i - 1) * 2 + 1))
    front_only(mesh('Front ridge', rv, rf, mat_textured('hs-hill-f', '#A8A27F', '#878461', scale=1.2, rough=0.95, bump=0.3), smooth=True))
    fl = sign_letters('Front sign', DX - 13.5, FY + 1.6, 3.2, 2.6, white, tilt=0.08)
    front_only(fl)
    sign([o for o in fl if o.type == 'FONT'])
    # the lookout's stone wall and railing
    stone = mat_textured('hs-stone', '#B8A68C', '#9C8B72', scale=5, rough=0.9, bump=0.35)
    W = [box('Lookout wall', (40, 0.5, 0.75), (DX, FY, 0), stone)]
    for k in range(-10, 11):
        W.append(rod(f'Rail post {k}', (DX + k * 1.8, FY, 0.75), (DX + k * 1.8, FY, 1.15), 0.025, steel('hs-rail', '#3A3B3E')))
    W.append(rod('Rail', (DX - 18, FY, 1.15), (DX + 18, FY, 1.15), 0.03, steel('hs-rail', '#3A3B3E')))
    plaque = box('Lookout plaque', (1.4, 0.1, 0.5), (DX + 4.5, FY - 0.3, 0.2), mat_plain('hs-bronze', '#7A5A34', metal=0.8, rough=0.4), rot=(-20, 0, 0))
    W.append(plaque)
    scrub = mat_textured('hs-scrub', '#7D8A5E', '#5E6C46', scale=10, rough=0.95, bump=0.4)
    for k in range(18):
        x = rnd.uniform(-20, 20)
        W.append(sphere(f'Sage {k}', rnd.uniform(0.35, 0.7), (x, FY + rnd.uniform(0.6, 3.0), 0.0), scrub, scale=(1.5, 1, 0.8), segs=14))
    for k, (x, y, h) in enumerate(((DX - 12, FY - 2.0, 12.5), (DX + 7.6, FY - 2.4, 13.5))):
        la_palm(f'Lookout palm {k}', x, y, h=h, seed=150 + k)
    # ---- props: coin binoculars (left), a bench with a backpack (right)
    tm = mat_plain('hs-viewer', '#2F6A8E', rough=0.35, coat=0.5)
    vw = [cyl('Viewer post', 0.07, 1.05, (-3.3, 7.6, 0), tm), box('Viewer head', (0.5, 0.42, 0.32), (-3.3, 7.6, 1.08), tm, bev=0.08),
          cyl('Viewer eye L', 0.06, 0.12, (-3.42, 7.38, 1.25), mat_plain('hs-eye', '#151517'), rot=(90, 0, 0)),
          cyl('Viewer eye R', 0.06, 0.12, (-3.18, 7.38, 1.25), mat_plain('hs-eye', '#151517'), rot=(90, 0, 0)),
          cyl('Viewer foot', 0.25, 0.06, (-3.3, 7.6, 0), tm)]
    room.prop('Binoculars', vw)
    bb = bench('Lookout bench', 3.2, 7.5, wood='#8A6744') + [box('Backpack', (0.36, 0.22, 0.46), (3.6, 7.45, 0.5), mat_plain('hs-pack', '#C8553D', rough=0.7), bev=0.06)]
    room.prop('Bench', bb)
    cutout('kyedae', -2.1, 8.0, h=1.62, pose='hips')
    cutout('tarik', 1.6, 8.5, h=1.8, flip=True)
    cutout('jade-kim', 2.6, 8.5, h=1.62, pose='hips', flip=True)
    return room


# ================================================================ Griffith Observatory
@scene('observatory', 'sl-losangeles-observatory', 'la-griffith', 'day', door_x=0.0, FY=34.0, card=3.0)
def build_observatory(S):
    """The lawn at Griffith Observatory: the white Art Deco building with its three copper domes, the Astronomers
    Monument in the middle of the lawn, and the basin behind."""
    FY, DX = S['FY'], S['door_x']
    lawn = mat_textured('go-lawn', '#8FA864', '#7A9452', scale=1.5, rough=0.9, bump=0.1)
    room = make_room(S['room'], 8.6)
    room.seam = GL.seam_for(34.0)
    f = plane('Floor', (120, 60), (0, FY - 26, 0), pavers('go-pave', '#E2DACB', '#D7CEBD', '#BCB2A0', size=1.6))
    room.floor_catcher(f)
    room_only(plane('Lawn L', (40, 26), (-26, FY - 13, 0.01), lawn), plane('Lawn R', (40, 26), (26, FY - 13, 0.01), lawn))
    front_only(plane('Front lawn', (90, 5.4), (0, FY - 3.0, 0.01), lawn))
    street_front(FY)
    hills(y=220, seed=41, lo=14, hi=36)
    white = stucco('go-white', '#F4F0E6', '#ECE6DA')
    copper = mat_plain('go-copper', '#5E9C8C', rough=0.45, metal=0.5)
    B = [box('Observatory centre', (20, 10, 7.5), (DX, FY + 5, 0), white),
         box('Observatory wing L', (16, 8, 6.0), (DX - 17, FY + 6, 0), white),
         box('Observatory wing R', (16, 8, 6.0), (DX + 17, FY + 6, 0), white),
         cyl('Main drum', 6.2, 2.2, (DX, FY + 6, 7.5), white, verts=64),
         sphere('Main dome', 6.4, (DX, FY + 6, 9.7), copper, scale=(1, 1, 0.92), segs=64)]
    for sx in (-1, 1):
        B += [cyl(f'Side drum {sx}', 3.0, 1.6, (DX + sx * 22, FY + 6, 6.0), white, verts=48),
              sphere(f'Side dome {sx}', 3.1, (DX + sx * 22, FY + 6, 7.6), copper, scale=(1, 1, 0.95), segs=48),
              box(f'Wing frieze {sx}', (16, 0.2, 0.5), (DX + sx * 17, FY + 1.9, 5.0), mat_plain('go-frieze', '#E6DDCC'))]
    for k in range(-4, 5):
        B.append(box(f'Pilaster {k}', (0.6, 0.3, 6.6), (DX + k * 2.2, FY - 0.05, 0), mat_plain('go-pil', '#F7F4EC')))
    B += [box('Entrance', (5.0, 0.4, 4.0), (DX, FY - 0.2, 0), mat_plain('go-door', '#4A3A2A', rough=0.5)),
          box('Entrance glow', (4.6, 0.06, 3.6), (DX, FY - 0.42, 0.1), lit('go-door-in', '#FFE9C6', 0.9))]
    nm = text('Observatory name', 'GRIFFITH OBSERVATORY', (DX, FY - 0.25, 6.2), 0.72, mat_plain('go-ink', '#4C4A44', rough=0.6), 'caslon', extrude=0.02, spacing=1.15)
    B.append(nm)
    sign(nm)
    for sx in (-1, 1):
        for k in range(4):
            B.append(box(f'Wing window {sx}{k}', (1.0, 0.06, 2.2), (DX + sx * (11 + k * 3.2), FY + 1.98, 1.6), glass('go-glass', '#58676E')))
    # the Astronomers Monument on the lawn (room) / at the front of the lawn (front)
    mon = mat_plain('go-mon', '#D9D2C4', rough=0.7)
    room_only(box('Monument base', (2.6, 2.6, 1.2), (DX - 6.0, FY - 12, 0), mon), box('Monument shaft', (1.0, 1.0, 9.0), (DX - 6.0, FY - 12, 1.2), mon),
              box('Monument cap', (1.3, 1.3, 0.4), (DX - 6.0, FY - 12, 10.2), mon),
              sphere('Monument sphere', 0.6, (DX - 6.0, FY - 12, 11.1), mat_plain('go-bronze', '#7A5A34', metal=0.8, rough=0.4)))
    for k, (x, y, h) in enumerate(((DX - 30, FY - 6, 14), (DX + 29, FY - 8, 13), (DX - 13, FY - 18, 12.5), (DX + 13, FY - 20, 13.5))):
        room_only(la_palm(f'Lawn palm {k}', x, y, h=h, seed=170 + k))
    # ---- props: a public telescope (left), a bench (right)
    tel = steel('go-tel', '#E8E4DA')
    sc = [rod(f'Scope leg {k}', (-3.1, 7.3, 1.0), (-3.1 + 0.45 * math.cos(k * 2.1), 7.3 + 0.45 * math.sin(k * 2.1), 0), 0.02, steel()) for k in range(3)]
    sc += [cyl('Scope tube', 0.12, 1.3, (-3.1, 7.3, 1.0), tel, rot=(-55, 0, 0)), cyl('Scope cap', 0.13, 0.08, (-3.1, 8.36, 1.75), mat_plain('go-cap', '#1E1F21'), rot=(-55, 0, 0))]
    room.prop('Telescope', sc)
    room.prop('Bench', bench('Lawn bench', 3.3, 7.6) + trash_can('Lawn bin', 4.6, 7.8, c='#3A4A3E'))
    cutout('zach-king', -1.9, 9.4, h=1.78, pose='hips')
    cutout('sykkuno', 1.6, 9.8, h=1.74, flip=True)
    cutout('imani-cole', 2.6, 10.6, h=1.66, pose='hips', flip=True)
    return room


# ================================================================ The Comedy Store
@scene('comedy', 'sl-losangeles-comedy', 'la-comedystore', 'dusk', door_x=0.4)
def build_comedy(S):
    """The Comedy Store on Sunset at dusk: the black building with its name in white script across the wall, the
    lineup board, bulbs over the door and the Strip's billboards above."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=pavers('cs-pave', '#C9C0B2', '#BEB4A5', '#A39887', size=1.2), hill_seed=51)
    black = mat_plain('cs-black', '#1A1A1C', rough=0.7)
    C = [box('Store wall', (20, 0.6, 6.4), (DX - 2, FY + 0.3, 0), black),
         box('Store cap', (20.2, 0.7, 0.2), (DX - 2, FY + 0.3, 6.4), mat_plain('cs-cap', '#2A2A2D'))]
    script = text('Store script', 'The Comedy Store', (DX - 3.4, FY - 0.05, 3.25), 1.05, paint_glow('cs-white', '#F7F3EA', 1.6, rough=0.6), 'allura', extrude=0.02)
    C.append(script)
    sign(script)
    C += [box('Store door', (1.6, 0.1, 2.5), (DX, FY - 0.05, 0), mat_plain('cs-door', '#0E0E10', rough=0.4)),
          box('Door canopy', (3.0, 1.2, 0.18), (DX, FY - 0.6, 2.7), black)]
    for k in range(12):
        C.append(sphere(f'Canopy bulb {k}', 0.045, (DX - 1.4 + k * 0.255, FY - 1.2, 2.66), lit('cs-bulb', '#FFD08A', 14), segs=8))
    C.append(point_light('Door glow', (DX, FY - 1.4, 2.4), 160, hexrgb('#FFC27A'), radius=0.5))
    # the lineup board left of the door
    def board_tex(im, d):
        d.rectangle((0, 0, 900, 600), fill='#F4EFE4')
        f1, f2 = GL.font(64), GL.font(40, bold=False)
        d.text((40, 30), 'TONIGHT', font=f1, fill='#1A1A1C')
        for i, line in enumerate(('MAIN ROOM  ·  8 PM', 'ORIGINAL ROOM  ·  9 PM', 'BELLY ROOM  ·  10 PM', 'LATE SHOW  ·  MIDNIGHT')):
            d.text((40, 140 + i * 95), line, font=f2, fill='#1A1A1C')
    C.append(panel('Lineup board', (2.4, 1.6), (DX - 3.6, FY - 0.04, 0.9), GL.tex('cs-lineup', 900, 600, board_tex), glow=0.6, rough=0.9))
    C.append(box('Lineup frame', (2.55, 0.06, 1.75), (DX - 3.6, FY - 0.01, 0.83), mat_plain('cs-frame', '#B08A3E', metal=0.7, rough=0.3)))
    C.append(neon_text('Open neon', 'OPEN MIC MONDAYS', (DX + 4.6, FY - 0.08, 2.4), 0.24, '#FF4F6E', 'caps', light=50, strength=20))
    for k, (x, y, h) in enumerate(((DX - 9.5, FY - 3.0, 13.5), (DX + 7.4, FY - 3.2, 12.5))):
        la_palm(f'Strip palm {k}', x, y, h=h, seed=190 + k)
    # the Strip's billboards up top (front)
    bb = []
    for k, (x, c, words) in enumerate(((DX - 10, '#2F8FC9', 'NOW STREAMING'), (DX + 4.5, '#E8574C', 'LIVE AT THE STRIP'))):
        bb += [box(f'Billboard {k}', (6.8, 0.2, 2.4), (x, FY + 0.9, 7.2), mat_plain(f'cs-bb{k}', c, rough=0.5)),
               text(f'Billboard words {k}', words, (x, FY + 0.78, 8.4), 0.6, mat_plain('cs-bb-ink', '#F7F3EA'), 'bebas', extrude=0.01),
               rod(f'Billboard leg {k}', (x, FY + 1.0, 6.4), (x, FY + 1.0, 7.2), 0.12, steel())]
    front_only(bb, fill_block(FY, DX - 24, DX - 12, seed=17), fill_block(FY, DX + 8, DX + 12, seed=18))
    streetkit.street_glow(-2.0, 2.0, 250, '#FFC9A0')
    # ---- props: the sidewalk A-frame (left), the valet podium and rope (right)
    room.prop('Lineup sign', a_frame('Lineup A-frame', -3.2, 7.2, ['TONIGHT', 'SOLD OUT', 'LATE SHOW 12AM'], color='#1A1A1C'))
    vp = [box('Valet podium', (0.6, 0.45, 1.1), (3.0, 7.2, 0), mat_plain('cs-valet', '#2A2A2D', rough=0.5), bev=0.03),
          box('Valet top', (0.7, 0.55, 0.05), (3.0, 7.2, 1.1), mat_plain('cs-valet-top', '#B08A3E', metal=0.6, rough=0.3)),
          text('Valet word', 'VALET', (3.0, 6.97, 0.8), 0.12, mat_plain('cs-valet-ink', '#F7F3EA'), 'dm', extrude=0.004)]
    for k in range(3):
        x = 3.8 + k * 0.7
        vp += [cyl(f'Stanchion {k}', 0.03, 0.95, (x, 7.4, 0), mat_plain('cs-brass', '#C9A24A', metal=0.9, rough=0.25)),
               cyl(f'Stanchion foot {k}', 0.16, 0.04, (x, 7.4, 0), mat_plain('cs-brass', '#C9A24A', metal=0.9, rough=0.25))]
    vp.append(tube_path('Rope', [(3.8 + t * 0.07, 7.4, 0.88 - 0.12 * math.sin(math.pi * (t % 10) / 10)) for t in range(21)], 0.025, mat_plain('cs-rope', '#8E1B2A', rough=0.7)))
    room.prop('Valet stand', vp)
    cutout('bobby-lee', -1.9, 7.4, h=1.7, pose='hips')
    cutout('cody-ko', 1.8, 7.4, h=1.78, flip=True)
    cutout('nate-ruiz', 2.8, 7.65, h=1.76, pose='hips', flip=True)
    return room


# ================================================================ Rodeo Drive
@scene('rodeo', 'sl-losangeles-rodeo', 'la-rodeo', 'day', door_x=1.2)
def build_rodeo(S):
    """Rodeo Drive: limestone and glass maisons with black awnings and brass names, clipped topiary, the street's
    stone marker and palms down the block."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=mat_tiles('rd-pave', '#E8E2D6', '#DED7C9', '#C6BEAE', size=0.8, rough=0.5, coat=0.1, bump=0.03), hill_seed=61)
    lime = mat_textured('rd-lime', '#E9E1D0', '#DDD3BF', scale=3, rough=0.7, bump=0.06)
    brass = paint_glow('rd-brass', '#B8913E', 0.1, rough=0.3)
    R = []
    shops = [(-15.5, -9.0, 'ORSINI', '#1C1C1E'), (-9.0, -3.2, 'MAISON VERA', '#1C1C1E'), (-3.2, 3.6, 'HALCYON', '#20302A'), (3.6, 9.4, 'VELLANI', '#1C1C1E')]
    for k, (a, b, nm, aw) in enumerate(shops):
        h = 7.2 if k % 2 == 0 else 6.4
        R += store(f'Maison {k}', DX + a, DX + b, FY + (0.0 if k != 2 else -0.2), h, lime, trim='#F4F0E6', glass_c='#2E3438', warm=1.2,
                   door=DX + (a + b) / 2, awning=aw, label=nm, label_font='italiana' if k % 2 else 'playfair-b', label_color='#B8913E', label_size=0.42, label_z=3.42)
        for side in (a + 0.35, b - 0.35):
            R.append(box(f'Maison {k} pier {side}', (0.5, 0.2, h), (DX + side, FY - 0.08, 0), mat_plain('rd-pier', '#F2ECE0', rough=0.6)))
    # the street's stone marker in front of the corner maison
    mk = box('Rodeo marker', (3.0, 0.7, 1.1), (DX - 5.6, FY - 2.2, 0), mat_textured('rd-marker', '#D9CFB9', '#CFC4AC', scale=4, rough=0.7, bump=0.08), bev=0.04)
    mw = text('Rodeo marker words', 'RODEO DRIVE', (DX - 5.6, FY - 2.56, 0.7), 0.36, brass, 'playfair-b', extrude=0.015, spacing=1.15)
    ms = text('Rodeo marker sub', 'BEVERLY HILLS', (DX - 5.6, FY - 2.56, 0.36), 0.14, brass, 'dm-med', extrude=0.01, spacing=1.6)
    R += [mk, mw, ms]
    sign(mk, mw, ms)
    for k, (x, h) in enumerate(((DX - 12.5, 14.5), (DX + 6.2, 15), (DX + 9.6, 14))):
        la_palm(f'Rodeo palm {k}', x, FY - 3.3, h=h, seed=210 + k)
    R += street_sign('Rodeo blade', DX + 5.8, FY - 3.0, 'Rodeo Dr', color='#1E5B8A')
    front_only(fill_block(FY, DX - 24, DX - 15.5, seed=21))
    # ---- props: a topiary and a bench of shopping bags (left), the doorman's topiary pair (right)
    def topiary(n, x, y):
        return [box(f'{n} pot', (0.7, 0.7, 0.75), (x, y, 0), mat_plain('rd-pot', '#1C1C1E', rough=0.4, coat=0.3)),
                cyl(f'{n} cone', 0.42, 1.6, (x, y, 0.75), mat_textured('rd-box', '#4E6A3E', '#3A5230', scale=14, rough=0.9, bump=0.4), r2=0.04, verts=24)]
    bags = bench('Rodeo bench', -2.9, 7.6, wood='#2A2B2E')
    for k, c in enumerate(('#F4F0E6', '#1C1C1E', '#E9B8C4')):
        bags += [box(f'Shopping bag {k}', (0.36, 0.14, 0.42), (-3.4 + k * 0.4, 7.5, 0.5), mat_plain(f'rd-bag{k}', c, rough=0.6)),
                 rod(f'Bag handle {k}', (-3.5 + k * 0.4, 7.5, 0.92), (-3.3 + k * 0.4, 7.5, 0.92), 0.01, mat_plain('rd-cord', '#B8913E'))]
    room.prop('Shopping bags', topiary('Topiary L', -4.3, 7.8) + bags)
    room.prop('Topiaries', topiary('Topiary R', 3.2, 7.6) + topiary('Topiary R2', 4.4, 7.9))
    cutout('rodeo-doorman', 0.9, 7.4, h=1.82, pose='hips')
    cutout('harper-lane', -1.7, 7.4, h=1.68, flip=False)
    cutout('nina-okafor', 2.4, 7.4, h=1.68, pose='hips', flip=True)
    return room



# ================================================================ Hollywood Walk of Fame
def star_tile():
    """One square of the Walk: charcoal terrazzo with a coral-pink star in a brass rim."""
    def draw(im, d):
        S_ = 512
        d.rectangle((0, 0, S_, S_), fill='#3B3A3C')
        rnd = random.Random(3)
        for _ in range(900):
            x, y = rnd.randrange(S_), rnd.randrange(S_)
            d.point((x, y), fill=rnd.choice(['#555457', '#2E2D2F', '#6A6668']))
        d.rectangle((0, 0, S_ - 1, S_ - 1), outline='#2A292B', width=6)
        cx, cy, R, r = S_ // 2, S_ // 2 + 10, 200, 82
        pts = []
        for i in range(10):
            a = -math.pi / 2 + i * math.pi / 5
            rr = R if i % 2 == 0 else r
            pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
        d.polygon(pts, fill='#B8913E')
        pts2 = [(cx + (p[0] - cx) * 0.9, cy + (p[1] - cy) * 0.9) for p in pts]
        d.polygon(pts2, fill='#E9A3A8')
        d.ellipse((cx - 30, cy - 18, cx + 30, cy + 22), fill='#B8913E')
    from PIL import Image, ImageDraw
    p = os.path.join(GL.TEX, 'walk-star.png')
    im = Image.new('RGB', (512, 512))
    draw(im, ImageDraw.Draw(im))
    im.save(p)
    return p


@scene('walk', 'sl-losangeles-walk', 'la-walkoffame', 'day', door_x=0.8)
def build_walk(S):
    """Hollywood Boulevard: the Walk's pink stars underfoot, a movie palace's marquee, a souvenir shop and the
    boulevard's palms."""
    FY, DX = S['FY'], S['door_x']
    room = make_room(S['room'], FY)
    f = image_floor('Floor', star_tile(), (90, PAVE + 0.6), (0, FY - PAVE / 2 + 0.3, 0), tile=1.9, rough=0.35)
    room.floor_catcher(f)
    hills(seed=71, lo=14, hi=30)
    street_front(FY)
    cream = stucco('hw-cream', '#EFE2C9', '#E4D4B6')
    red = mat_plain('hw-red', '#9E2B2B', rough=0.5)
    W = [box('Palace', (11.5, 0.6, 9.0), (DX - 1.0, FY + 0.3, 0), cream),
         box('Palace crown', (11.7, 0.8, 0.5), (DX - 1.0, FY + 0.3, 9.0), mat_plain('hw-crown', '#D9C29A')),
         box('Marquee', (8.0, 1.6, 0.95), (DX - 0.4, FY - 0.9, 2.4), red, bev=0.03),
         box('Marquee soffit', (8.0, 1.6, 0.06), (DX - 0.4, FY - 0.9, 2.4), lit('hw-soffit', '#FFE3B0', 2.0))]
    mq = text('Marquee words', 'HOLLYWOOD', (DX - 0.4, FY - 1.72, 3.0), 0.42, paint_glow('hw-mq', '#FFF2D6', 1.2), 'bebas', extrude=0.02, spacing=1.2)
    mq2 = text('Marquee sub', 'WALK OF FAME', (DX - 0.4, FY - 1.72, 2.62), 0.2, paint_glow('hw-mq2', '#F2C14E', 0.8), 'dm', extrude=0.01, spacing=1.4)
    W += [mq, mq2]
    for k in range(26):
        W.append(sphere(f'Marquee bulb {k}', 0.045, (DX - 4.2 + k * 0.304, FY - 1.72, 3.3), lit('hw-bulb', '#FFE7B0', 10), segs=8))
    sign(mq, mq2)
    W += [box('Palace doors', (4.0, 0.1, 2.3), (DX - 0.4, FY - 0.05, 0), glass('hw-doors', '#3A2E28')),
          box('Palace doors glow', (3.8, 0.04, 2.2), (DX - 0.4, FY + 0.02, 0.05), lit('hw-door-in', '#FFE2B8', 1.0))]
    def poster(name, c1, c2):
        def draw(im, d):
            d.rectangle((0, 0, 400, 600), fill=c1)
            d.ellipse((60, 120, 340, 400), fill=c2)
            d.rectangle((40, 470, 360, 520), fill='#F4EFE6')
        return GL.tex(name, 400, 600, draw)
    for k, (x, c1, c2) in enumerate(((DX - 5.4, '#1F3B4D', '#F2C14E'), (DX + 4.6, '#5A1E2E', '#F59AA0'))):
        W += [panel(f'Poster {k}', (1.2, 1.8), (x, FY - 0.04, 0.6), poster(f'hw-poster{k}', c1, c2), glow=0.6, rough=0.6),
              box(f'Poster case {k}', (1.4, 0.08, 2.0), (x, FY - 0.0, 0.5), mat_plain('hw-case', '#B8913E', metal=0.7, rough=0.3))]
    W += store('Souvenirs', DX + 4.9, DX + 11.5, FY, 5.6, stucco('hw-souv', '#F3EEE6'), awning='#2F8FC9', door=DX + 8.2,
               label='GIFTS · T-SHIRTS · MAPS TO THE STARS', label_font='dm', label_color='#1F3B4D', label_size=0.24, label_z=3.4)
    W += store('Diner', DX - 13.5, DX - 6.8, FY, 5.0, stucco('hw-diner', '#E3C9B4'), awning='#9E2B2B', door=DX - 9.0,
               label='BOULEVARD DINER', label_font='bebas', label_color='#9E2B2B', label_size=0.46, label_z=3.4)
    for k, (x, h) in enumerate(((DX - 6.2, 15), (DX + 5.0, 14), (DX + 12.0, 15.5), (DX - 15.5, 14.5))):
        la_palm(f'Boulevard palm {k}', x, FY - 3.4, h=h, seed=230 + k)
    W += street_sign('Hollywood blade', DX - 4.2, FY - 3.1, 'Hollywood Bl', color='#1E5B8A')
    front_only(fill_block(FY, DX - 24, DX - 13.5, seed=23))
    # ---- props: a souvenir rack (left), red rope and stanchions (right)
    rack = [rod('Rack post', (-3.3, 7.4, 0), (-3.3, 7.4, 1.6), 0.02, steel()), cyl('Rack foot', 0.3, 0.04, (-3.3, 7.4, 0), steel())]
    for k in range(4):
        for j, c in enumerate(('#F2C14E', '#2F8FC9', '#E8574C')):
            rack.append(box(f'Postcard {k}{j}', (0.14, 0.01, 0.2), (-3.5 + j * 0.2, 7.28, 0.6 + k * 0.24), mat_plain(f'hw-pc{j}', c, rough=0.6)))
    rack += [box('Tee rack', (1.2, 0.04, 0.04), (-4.4, 7.6, 1.5), steel())] + [box(f'Tee {k}', (0.28, 0.05, 0.6), (-4.85 + k * 0.3, 7.6, 0.9), mat_plain(f'hw-tee{k}', ['#F4EFE6', '#1F3B4D', '#E9A3A8', '#2B2B2E'][k], rough=0.85)) for k in range(4)]
    room.prop('Souvenir rack', rack)
    rope = []
    for k in range(3):
        x = 2.6 + k * 0.9
        rope += [cyl(f'Stanchion {k}', 0.03, 0.95, (x, 7.4, 0), mat_plain('hw-brass', '#C9A24A', metal=0.9, rough=0.25)),
                 cyl(f'Stanchion foot {k}', 0.17, 0.04, (x, 7.4, 0), mat_plain('hw-brass', '#C9A24A', metal=0.9, rough=0.25))]
    rope.append(tube_path('Velvet rope', [(2.6 + t * 0.09, 7.4, 0.88 - 0.15 * math.sin(math.pi * (t % 10) / 10)) for t in range(21)], 0.03, mat_plain('hw-velvet', '#8E1B2A', rough=0.8)))
    room.prop('Red rope', rope)
    cutout('devon-price', -1.8, 7.9, h=1.8, pose='hips')
    cutout('kyedae', 1.9, 7.4, h=1.62, flip=True)
    cutout('tarik', 3.0, 7.9, h=1.8, pose='hips', flip=True)
    return room


# ================================================================ Pink's Hot Dogs
@scene('pinks', 'sl-losangeles-pinks', 'la-pinks', 'day', door_x=0.8)
def build_pinks(S):
    """Pink's on La Brea: the little white stand with its red trim and pink name, the order window and menu boards,
    and the covered patio with its wall of signed photos."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=pavers('pk-pave', '#D8CFC1', '#CEC4B5', '#B3AA9C', size=1.2), hill_seed=81)
    white = stucco('pk-white', '#F6F3EC', '#EEEAE1')
    red = mat_plain('pk-red', '#C8202B', rough=0.45, coat=0.3)
    P = [box('Stand', (8.0, 0.6, 4.2), (DX - 0.8, FY + 0.3, 0), white),
         box('Stand trim', (8.1, 0.65, 0.35), (DX - 0.8, FY + 0.3, 4.2), red),
         box('Stand stripe', (8.1, 0.62, 0.12), (DX - 0.8, FY + 0.3, 2.72), red),
         box('Order window', (4.2, 0.08, 1.3), (DX - 1.0, FY - 0.02, 1.3), lit('pk-window', '#FFF0D8', 1.4)),
         box('Order ledge', (4.4, 0.5, 0.07), (DX - 1.0, FY - 0.25, 1.22), mat_plain('pk-ledge', '#B9B4AA', metal=0.6, rough=0.3))]
    name = text('Pinks name', "Pink's", (DX - 1.0, FY - 0.06, 3.42), 0.72, paint_glow('pk-pink', '#E8478A', 0.9), 'playfair', extrude=0.05)
    sub = text('Pinks sub', 'FAMOUS CHILI DOGS  ·  SINCE 1939', (DX - 1.0, FY - 0.04, 2.98), 0.17, red, 'dm', extrude=0.01)
    sub.visible_shadow = False  # its shadow sat just under it like a second line
    P += [name, sub]
    sign(name, sub)
    def menu_tex(im, d):
        d.rectangle((0, 0, 1200, 300), fill='#C8202B')
        f1, f2 = GL.font(46), GL.font(30, bold=False)
        for i, (n, pr) in enumerate((('CHILI DOG', '6.25'), ('JUMBO POLISH', '8.95'), ('BACON CHILI', '9.75'), ('ONION RINGS', '5.50'))):
            x = 30 + (i % 2) * 600
            y = 40 + (i // 2) * 120
            d.text((x, y), n, font=f1, fill='#F6F3EC')
            d.text((x + 430, y + 8), pr, font=f2, fill='#FFE08A')
    P.append(panel('Menu', (4.0, 1.0), (DX - 1.0, FY - 0.08, 1.5), GL.tex('pk-menu', 1200, 300, menu_tex), glow=1.0, rough=1.0))
    # the patio: posts, a red roof edge and the photo wall
    P += [box('Patio roof', (6.0, 4.0, 0.15), (DX + 6.0, FY - 1.4, 3.0), white),
          box('Patio fascia', (6.0, 0.1, 0.4), (DX + 6.0, FY - 3.4, 2.75), red),
          box('Patio wall', (6.0, 0.4, 3.0), (DX + 6.0, FY + 0.4, 0), white)]
    for x in (DX + 3.1, DX + 8.9):
        P.append(box(f'Patio post {x}', (0.16, 0.16, 3.0), (x, FY - 3.3, 0), red))
    rnd = random.Random(9)
    for k in range(24):
        P.append(box(f'Signed photo {k}', (0.4, 0.03, 0.5), (DX + 3.6 + (k % 8) * 0.68, FY + 0.18, 0.9 + (k // 8) * 0.62), mat_plain(f'pk-photo{k % 5}', ['#2B2B2E', '#C9B79C', '#E7E1D3', '#8F9AA2', '#5A4A3A'][k % 5], rough=0.4)))
    for k, (x, h) in enumerate(((DX - 7.4, 13.5), (DX + 11.0, 14.5))):
        la_palm(f'La Brea palm {k}', x, FY - 3.0, h=h, seed=250 + k)
    P += street_sign('La Brea blade', DX - 5.6, FY - 3.0, 'La Brea Av', color='#1E5B8A')
    front_only(fill_block(FY, DX - 24, DX - 5.2, seed=25))
    # ---- props: patio tables (right), the menu A-frame and a bin (left)
    room.prop('Menu sign', a_frame('Pinks A-frame', -3.0, 7.2, ['CHILI DOGS', 'OPEN LATE', 'CASH OR CARD'], color='#C8202B') + trash_can('Pinks bin', -4.2, 7.6, c='#C8202B'))
    room.prop('Patio tables', cafe_table('Patio table 1', 3.0, 7.4, top='#C8202B', frame='#C8202B') + umbrella('Patio umbrella', 3.0, 7.4, c='#F6F3EC', h=2.3, r=1.0))
    cutout('pinks-counter', -0.6, 7.65, h=1.74, pose='hips')
    cutout('hasanabi', -2.4, 7.65, h=1.86, flip=False)
    cutout('disguised-toast', 2.2, 7.9, h=1.72, pose='hips', flip=True)
    return room


# ================================================================ Melrose Avenue
@scene('melrose', 'sl-losangeles-melrose', 'la-melrose', 'day', door_x=3.6)
def build_melrose(S):
    """Melrose Avenue: the flat pink wall everyone photographs, a vintage shop with a rail on the sidewalk, a
    painted wall and the electric scooters at the kerb."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=pavers('mr-pave', '#DCD4C6', '#D1C8B9', '#B6AD9F', size=1.2), hill_seed=91)
    pink = mat_textured('mr-pink', '#F29CB6', '#EE94AF', scale=4, rough=0.85, bump=0.03)
    M = [box('Pink wall', (14.0, 0.5, 6.0), (DX - 9.0, FY + 0.25, 0), pink),
         box('Pink cap', (14.1, 0.55, 0.14), (DX - 9.0, FY + 0.25, 6.0), mat_plain('mr-pink-cap', '#E98AA8'))]
    M += store('Vintage', DX - 2.0, DX + 4.6, FY, 5.6, stucco('mr-vintage', '#2B4C4A', '#264442'), trim='#E8DCC6', awning='#E8DCC6', door=DX,
               label='MELROSE VINTAGE', label_font='bebas', label_color='#F2C14E', label_size=0.5, label_z=3.38)
    vintage = [o for o in M if o.name == 'Vintage label']
    sign(vintage)
    M.append(panel('Melrose mural', (6.6, 4.6), (DX + 8.2, FY - 0.03, 0), la_mural('mr-mural', 1320, 920, 11, ['#F4EBDD', '#3A6AD8', '#F2C14E', '#E8574C', '#2B4C4A'], words='MELROSE'), glow=0.0, rough=0.85))
    M.append(box('Mural wall', (6.8, 0.4, 4.8), (DX + 8.2, FY + 0.2, 0), stucco('mr-mural-wall', '#E8DCC6')))
    for k, (x, h) in enumerate(((DX - 16.5, 14), (DX + 5.0, 13.5), (DX + 11.5, 15))):
        la_palm(f'Melrose palm {k}', x, FY - 3.2, h=h, seed=270 + k)
    M += street_sign('Melrose blade', DX - 8.6, FY - 3.0, 'Melrose Av', color='#1E5B8A')
    front_only(fill_block(FY, DX - 24, DX - 16, seed=27))
    # ---- props: a clothes rail out front (left), scooters and a hydrant (right)
    cr = [rod('Rail top', (-4.4, 7.4, 1.6), (-2.6, 7.4, 1.6), 0.02, steel()), rod('Rail leg L', (-4.4, 7.4, 0), (-4.4, 7.4, 1.6), 0.02, steel()),
          rod('Rail leg R', (-2.6, 7.4, 0), (-2.6, 7.4, 1.6), 0.02, steel())]
    for k, c in enumerate(('#C8553D', '#E8DCC6', '#3A6AD8', '#F2C14E', '#2B2B2E', '#9BCB6B')):
        cr.append(box(f'Jacket {k}', (0.26, 0.12, 0.75), (-4.15 + k * 0.29, 7.4, 0.8), mat_plain(f'mr-jacket{k}', c, rough=0.85), bev=0.03))
    room.prop('Clothes rail', cr)
    sc = []
    for k, c in enumerate(('#1F1F22', '#2F8FC9')):
        x = 2.6 + k * 0.9
        sc += [box(f'Scooter deck {k}', (0.9, 0.18, 0.06), (x, 7.4, 0.12), mat_plain(f'mr-sc{k}', c, rough=0.4)),
               rod(f'Scooter stem {k}', (x + 0.4, 7.4, 0.15), (x + 0.32, 7.4, 1.15), 0.025, mat_plain(f'mr-sc{k}', c)),
               rod(f'Scooter bar {k}', (x + 0.32, 7.2, 1.15), (x + 0.32, 7.6, 1.15), 0.02, steel()),
               ring(f'Scooter wheel f {k}', (x + 0.42, 7.4, 0.1), 0.1, 0.025, mat_plain('tyre', '#1A1A1C')),
               ring(f'Scooter wheel r {k}', (x - 0.4, 7.4, 0.1), 0.1, 0.025, mat_plain('tyre', '#1A1A1C'))]
    room.prop('Scooters', sc + hydrant('Melrose hydrant', 4.5, 7.2))
    cutout('brittany-broski', -3.0, 7.9, h=1.68, pose='hips')
    cutout('bretman-rock', -1.6, 7.65, h=1.72, flip=True)
    cutout('skye-laurent', 2.0, 7.4, h=1.68, pose='hips', flip=True)
    return room


# ================================================================ Paramount Studios
@scene('stage', 'sl-losangeles-stage', 'la-paramount', 'day', door_x=1.0, FY=8.6, card=4.2)
def build_stage(S):
    """On the lot at Paramount: a cream sound stage with its big painted number and elephant door, a golf cart, the
    director's chairs and a wardrobe rail. The front is the arched gate on Melrose."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=mat_textured('pm-lot', '#9C9890', '#8E8A82', scale=6, rough=0.85, bump=0.03), hill_seed=101)
    cream = stucco('pm-cream', '#EADFC8', '#E0D3B8')
    SY = FY + 2.0
    St = [box('Stage', (30, 14, 13), (DX, SY + 7, 0), cream),
          box('Stage trim', (30.2, 14.2, 0.3), (DX, SY + 7, 13), mat_plain('pm-trim', '#D8C9A8')),
          box('Elephant door', (7.0, 0.2, 9.0), (DX - 3.2, SY - 0.05, 0), mat_corrugated('pm-door', '#CDBF9F', '#B8AA8A', pitch=0.12, axis='Z', metal=0.3)),
          box('Stage door', (1.2, 0.1, 2.3), (DX + 2.4, SY - 0.05, 0), mat_plain('pm-sdoor', '#7A2E2A', rough=0.5)),
          box('Red light', (0.3, 0.2, 0.3), (DX + 2.4, SY - 0.1, 2.6), lit('pm-redlight', '#FF3B3B', 3))]
    st_no = text('Stage number', '18', (DX + 3.4, SY - 0.06, 2.6), 3.6, mat_plain('pm-no', '#2B4F8F', rough=0.6), 'bebas', extrude=0.02)
    st_label = text('Stage label', 'STAGE', (DX + 3.4, SY - 0.06, 0.6), 0.6, mat_plain('pm-no', '#2B4F8F', rough=0.6), 'bebas', extrude=0.02)
    St += room_only(st_no, st_label)  # from the street the gate pillar would cut the number in half
    for k in range(3):
        St.append(box(f'Stage vent {k}', (1.6, 0.2, 0.8), (DX - 12 + k * 2.2, SY - 0.05, 6.0), mat_plain('pm-vent', '#BFB194', metal=0.3)))
    # the gate (front): white pillars, the iron arch with the studio's name, and the gates
    white = stucco('pm-white', '#F4EFE4')
    G = [box('Gate pillar L', (1.2, 1.2, 5.2), (DX - 3.3, FY, 0), white, bev=0.04), box('Gate pillar R', (1.2, 1.2, 5.2), (DX + 3.3, FY, 0), white, bev=0.04),
         box('Gate cap L', (1.5, 1.5, 0.3), (DX - 3.3, FY, 5.2), mat_plain('pm-capm', '#E6DCC8')), box('Gate cap R', (1.5, 1.5, 0.3), (DX + 3.3, FY, 5.2), mat_plain('pm-capm', '#E6DCC8')),
         box('Studio wall L', (12, 0.6, 3.6), (DX - 9.9, FY + 0.2, 0), white), box('Studio wall R', (5, 0.6, 3.6), (DX + 6.4, FY + 0.2, 0), white)]
    iron = steel('pm-iron', '#1E1F21')
    arc = [(DX + 2.8 * math.sin(math.radians(a)), FY, 5.6 + 1.1 * math.cos(math.radians(a))) for a in range(-80, 81, 8)]
    G.append(tube_path('Gate arch', arc, 0.05, iron))
    G.append(tube_path('Gate arch low', [(p[0], p[1], p[2] - 0.75) for p in arc], 0.04, iron))
    gname = text('Gate name', 'PARAMOUNT', (DX, FY - 0.04, 6.05), 0.62, iron, 'playfair-b', extrude=0.03, spacing=1.12)
    gname.visible_shadow = False  # its shadow on the stage behind read as a second, ghosted name
    G.append(gname)
    sign(gname)
    for k in range(14):
        x = DX - 2.6 + k * 0.4
        G.append(rod(f'Gate bar {k}', (x, FY, 0.1), (x, FY, 2.9 + 0.3 * math.sin(math.pi * k / 13)), 0.02, iron))
    G.append(box('Guard booth', (1.8, 1.6, 2.6), (DX + 5.4, FY - 1.6, 0), white))
    G.append(box('Booth glass', (1.4, 0.04, 1.0), (DX + 5.4, FY - 2.42, 1.3), glass('pm-booth', '#55646E')))
    front_only(G)
    for k, (x, h) in enumerate(((DX - 8.0, 14), (DX + 9.4, 13.5))):
        front_only(la_palm(f'Gate palm {k}', x, FY - 2.6, h=h, seed=290 + k))
    front_only(fill_block(FY, DX - 24, DX - 16, seed=29))
    # ---- props: a studio golf cart (left), director's chairs and a wardrobe rail (right)
    gc = mat_plain('pm-cart', '#F4F1EA', rough=0.4, coat=0.4)
    cart = [box('Cart body', (2.2, 1.1, 0.6), (-3.2, 7.4, 0.25), gc, bev=0.08), box('Cart seat', (0.9, 1.0, 0.18), (-3.0, 7.4, 0.85), mat_plain('pm-seat', '#2B4F8F'), bev=0.04),
            box('Cart roof', (2.0, 1.15, 0.06), (-3.2, 7.4, 1.95), gc)]
    for sx in (-0.95, 0.95):
        cart.append(rod(f'Cart post {sx}', (-3.2 + sx, 7.0, 0.85), (-3.2 + sx, 7.0, 1.95), 0.025, steel()))
    for sx in (-0.75, 0.75):
        cart.append(cyl(f'Cart wheel {sx}', 0.22, 0.12, (-3.2 + sx, 6.84, 0.22), mat_plain('tyre', '#1A1A1C'), rot=(90, 0, 0)))
    room.prop('Golf cart', cart)
    dc = []
    canvas = mat_plain('pm-canvas', '#2B2B2E', rough=0.85)
    wood = mat_wood('pm-chair-wood', '#B88B5A', '#8E6640', scale=6, rough=0.6, coat=0.2)
    for k in range(2):
        x = 2.6 + k * 0.8
        dc += [box(f'Chair seat {k}', (0.5, 0.42, 0.04), (x, 7.4, 0.62), canvas), box(f'Chair back {k}', (0.5, 0.03, 0.3), (x, 7.6, 0.95), canvas)]
        for sx in (-0.24, 0.24):
            dc.append(rod(f'Chair leg {k}{sx}', (x + sx, 7.2, 0), (x + sx, 7.62, 1.1), 0.02, wood))
            dc.append(rod(f'Chair leg2 {k}{sx}', (x + sx, 7.62, 0), (x + sx, 7.2, 0.62), 0.02, wood))
    dc += [rod('Wardrobe top', (3.9, 7.9, 1.7), (5.1, 7.9, 1.7), 0.02, steel()), rod('Wardrobe leg L', (3.9, 7.9, 0), (3.9, 7.9, 1.7), 0.02, steel()),
           rod('Wardrobe leg R', (5.1, 7.9, 0), (5.1, 7.9, 1.7), 0.02, steel())]
    for k, c in enumerate(('#7A2E2A', '#E8DCC6', '#1F2A3A', '#C8A24A')):
        dc.append(box(f'Costume {k}', (0.26, 0.12, 0.9), (4.1 + k * 0.28, 7.9, 0.75), mat_plain(f'pm-cost{k}', c, rough=0.85), bev=0.03))
    room.prop('Directors chairs', dc)
    cutout('ricky-gold', -1.5, 9.3, h=1.78, pose='hips')
    cutout('nina-okafor', 1.6, 9.6, h=1.68, flip=True)
    cutout('devon-price', 2.6, 10.0, h=1.8, pose='hips', flip=True)
    return room


# ================================================================ The Grove
@scene('grove', 'sl-losangeles-grove', 'la-thegrove', 'day', door_x=-0.4)
def build_grove(S):
    """The Grove: the green trolley on its rails through the pavers, cream and brick shopfronts with green
    awnings, string lights and the Art Deco clock tower."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=mat_tiles('gv-pave', '#D9C2A3', '#CDB596', '#A8927A', size=0.45, rough=0.75, coat=0.0, bump=0.08, row=0.22), hills_on=False)
    rail = steel('gv-rail', '#7C7A76')
    for dy in (0.0, 1.0):
        box(f'Rail {dy}', (90, 0.08, 0.02), (0, 6.2 + dy, 0), rail)
    green = '#2F5A42'
    G = []
    G += store('Grove shop L', DX - 13.5, DX - 1.8, FY, 7.0, mat_brick('gv-brick', '#9A5A44', '#874C39', '#5A463C'), awning=green, door=DX - 6.5,
               label='THE GROVE  ·  FARMERS MARKET', label_font='dm', label_color='#F4EFE6', label_size=0.3, label_z=3.4)
    G += store('Grove shop R', DX + 1.8, DX + 11.0, FY, 7.6, stucco('gv-cream', '#F0E6D2'), awning=green, door=DX + 6.0)
    # the clock tower at the door
    cream = stucco('gv-tower', '#F2E8D4')
    T = [box('Tower', (3.6, 3.6, 12.0), (DX, FY + 1.0, 0), cream), box('Tower cap', (4.2, 4.2, 0.5), (DX, FY + 1.0, 12.0), mat_plain('gv-tcap', '#E2D3B4')),
         cyl('Tower spire', 1.2, 2.6, (DX, FY + 1.0, 12.5), mat_plain('gv-spire', '#2F5A42', rough=0.4, metal=0.4), r2=0.1, verts=8),
         cyl('Clock face', 1.1, 0.1, (DX, FY - 0.82, 9.6), mat_plain('gv-clock', '#F7F3EA', rough=0.3), rot=(90, 0, 0)),
         box('Clock hand h', (0.08, 0.04, 0.6), (DX, FY - 0.9, 9.6), steel(), rot=(0, 30, 0)), box('Clock hand m', (0.06, 0.04, 0.9), (DX, FY - 0.9, 9.6), steel(), rot=(0, -60, 0)),
         box('Tower door frame', (2.4, 0.1, 2.9), (DX, FY - 0.84, 0), mat_plain('gv-bronze', '#4A3B2A', metal=0.7, rough=0.35)),
         box('Tower doors', (2.0, 0.1, 2.6), (DX, FY - 0.86, 0), glass('gv-door', '#B9A27C', rough=0.05)),
         box('Tower lobby', (2.0, 0.04, 2.6), (DX, FY - 0.7, 0), lit('gv-lobby', '#F6DDB0', 0.7)),
         box('Tower band', (3.0, 0.12, 0.62), (DX, FY - 0.86, 2.95), mat_plain('gv-band', '#2F5A42', rough=0.45))]
    band = text('Tower band name', 'THE GROVE', (DX, FY - 0.94, 3.26), 0.36, mat_plain('gv-gold', '#D8B866', metal=0.8, rough=0.3), 'playfair-b', extrude=0.015, spacing=1.15)
    T.append(band)
    tname = text('Tower name', 'THE GROVE', (DX, FY - 0.86, 7.4), 0.62, mat_plain('gv-name', '#2F5A42', rough=0.5), 'playfair-b', extrude=0.03, spacing=1.1)
    T.append(tname)
    sign(tname, band)
    G += T
    # string lights between the shops
    bulbs = lit('gv-bulb', '#FFE2A8', 5)
    for k in range(3):
        y = FY - 2.0 - k * 1.2
        pts_ = [(-12 + t * 0.8, y, 4.6 - 0.6 * math.sin(math.pi * (t % 15) / 15)) for t in range(31)]
        G += [tube_path(f'Grove string {k}', pts_, 0.008, mat_plain('cord', '#2B2B2B'))] + [sphere(f'Grove bulb {k}{t}', 0.05, pts_[t], bulbs, segs=8) for t in range(0, 31, 2)]
    for k, (x, h) in enumerate(((DX - 5.0, 13.0), (DX + 12.6, 14))):
        la_palm(f'Grove palm {k}', x, FY - 2.6, h=h, seed=310 + k)
    front_only(fill_block(FY, DX - 24, DX - 13.5, seed=31))
    # ---- props: a flower cart (left), the trolley (right)
    fl = [box('Flower cart', (1.6, 0.8, 0.8), (-3.4, 7.3, 0.3), mat_plain('gv-fcart', '#2F5A42', rough=0.5), bev=0.03)]
    for sx in (-0.65, 0.65):
        fl.append(cyl(f'Flower wheel {sx}', 0.32, 0.05, (-3.4 + sx, 6.88, 0.32), mat_wood('gv-wheel', '#8E6640', '#6E4E30', scale=6), rot=(90, 0, 0)))
    rnd = random.Random(5)
    for k in range(18):
        fl.append(sphere(f'Bloom {k}', 0.1, (-4.0 + (k % 6) * 0.24, 7.1 + (k // 6) * 0.2, 1.15 + rnd.uniform(0, 0.12)), mat_plain(f'gv-bloom{k % 4}', ['#F59AA0', '#F6D45A', '#F4EFE6', '#E8574C'][k % 4], rough=0.7), segs=10))
    room.prop('Flower cart', fl)
    tg = mat_plain('gv-trolley', '#2F5A42', rough=0.35, coat=0.6)
    tr = [box('Trolley body', (4.6, 2.0, 1.8), (4.4, 6.7, 0.4), tg, bev=0.06), box('Trolley top', (4.4, 1.9, 0.9), (4.4, 6.7, 2.2), mat_plain('gv-trolley-top', '#F2E8D4', rough=0.4), bev=0.04),
          box('Trolley roof', (4.8, 2.1, 0.1), (4.4, 6.7, 3.1), mat_plain('gv-troof', '#7A2E2A', rough=0.5)),
          box('Trolley stripe', (4.62, 2.02, 0.1), (4.4, 6.7, 1.6), mat_plain('gv-tstripe', '#C8A24A', metal=0.6, rough=0.3))]
    for k in range(5):
        tr.append(box(f'Trolley window {k}', (0.7, 0.04, 0.55), (2.6 + k * 0.85, 5.68, 2.4), glass('gv-twin', '#4A5A60')))
    for sx in (-1.5, 1.5):
        tr.append(cyl(f'Trolley wheel {sx}', 0.35, 0.1, (4.4 + sx, 5.66, 0.35), steel('gv-twheel', '#2B2B2E'), rot=(90, 0, 0)))
    room.prop('Trolley', tr)
    cutout('imani-cole', -1.9, 7.4, h=1.66, pose='hips')
    cutout('charli-damelio', -0.8, 7.65, h=1.62)
    cutout('emma-chamberlain', 1.9, 7.9, h=1.66, pose='hips', flip=True)
    return room


# ================================================================ Koreatown
@scene('ktown', 'sl-losangeles-ktown', 'la-koreatown', 'dusk', door_x=0.6)
def build_ktown(S):
    """Koreatown on Wilshire at dusk: a karaoke house with its sign lit, a barbecue place with smoke at the door, a
    PC café upstairs, and the Wiltern's teal tower down the block."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=pavers('kt-pave', '#C9C2B8', '#BEB6AB', '#A39B90', size=1.2), hill_seed=121)
    K_ = []
    K_ += store('Karaoke', DX - 4.0, DX + 3.6, FY, 8.0, stucco('kt-kar', '#ECE6DC'), door=DX, warm=1.6)
    for k in range(3):
        K_.append(box(f'Karaoke window {k}', (2.0, 0.06, 1.3), (DX - 2.4 + k * 2.4, FY - 0.03, 5.3), lit('kt-kwin', '#C79BFF', 1.6)))
    kname = text('Karaoke name', 'STAR KARAOKE', (DX - 0.2, FY - 0.16, 3.32), 0.52, mat_neon('#FF5FA8', 16), 'bebas', extrude=0.0, spacing=1.1)
    ksub = text('Karaoke sub', 'PRIVATE ROOMS  ·  OPEN TILL 4 AM', (DX - 0.2, FY - 0.16, 2.9), 0.18, mat_neon('#5CF2FF', 10), 'dm', extrude=0.0)
    K_ += [kname, ksub, point_light('Karaoke glow', (DX, FY - 1.0, 3.6), 120, hexrgb('#FF7FC0'), radius=0.6)]
    sign(kname, ksub)
    K_ += store('Barbecue', DX + 3.6, DX + 10.0, FY, 5.6, mat_brick('kt-brick', '#7A4A3A', '#6A3E30', '#4A3A34'), awning='#8E1B2A', door=DX + 6.8, warm=1.8,
                label='WILSHIRE BBQ', label_font='bebas', label_color='#FFE2A8', label_size=0.46, label_z=3.4)
    K_.append(neon_text('BBQ neon', 'OPEN', (DX + 8.6, FY - 0.08, 2.6), 0.3, '#FF4F4F', 'caps', light=40, strength=18))
    K_ += store('PC cafe', DX - 11.0, DX - 4.0, FY, 6.6, stucco('kt-pc', '#D9DDE0'), awning='#1F2A3A', door=DX - 7.5, warm=1.2)
    K_.append(neon_text('PC neon', 'PC CAFE  24H', (DX - 7.5, FY - 0.08, 3.35), 0.3, '#5CF2FF', 'caps', light=40, strength=18))
    # the Wiltern's teal tower (front: at the left edge; room: down the block)
    teal = mat_plain('kt-teal', '#3F8F8A', rough=0.4, coat=0.3)
    tw = [box('Wiltern tower', (4.0, 4.0, 18.0), (DX - 14.5, FY + 1.6, 0), teal), box('Wiltern crown', (3.0, 3.0, 2.0), (DX - 14.5, FY + 1.6, 18.0), mat_plain('kt-teal2', '#57A69F', rough=0.4)),
          text('Wiltern word', 'WILTERN', (DX - 14.5, FY - 0.44, 14.0), 0.7, mat_neon('#FFF2D6', 10), 'bebas', extrude=0.0, rot=(90, -90, 0))]
    for k in range(6):
        tw.append(box(f'Wiltern fin {k}', (0.2, 0.3, 16), (DX - 16.2 + k * 0.68, FY - 0.45, 1.0), mat_plain('kt-fin', '#2F7570')))
    front_only(tw)
    room_only(box('Wiltern far', (8, 8, 30), (-22, FY + 60, 0), teal), box('Far block', (30, 6, 9), (16, FY + 40, 0), stucco('kt-far', '#C9C2B8')))
    # lanterns and steam
    for k in range(5):
        K_.append(sphere(f'Lantern {k}', 0.22, (DX + 4.2 + k * 1.3, FY - 1.3, 3.0), lit('kt-lantern', '#FF7A4F', 4), scale=(1, 1, 1.3), segs=16))
    for k, (x, h) in enumerate(((DX - 3.6, 13), (DX + 11.0, 12.5))):
        la_palm(f'Wilshire palm {k}', x, FY - 3.2, h=h, seed=330 + k)
    front_only(fill_block(FY, DX - 24, DX - 16.6, seed=33))
    streetkit.street_glow(-1.5, 2.0, 260, '#FFB8D8')
    # ---- props: a hotteok cart with steam (left), a sandwich board and scooter (right)
    hc = [box('Hotteok cart', (1.5, 0.8, 0.9), (-3.3, 7.2, 0.3), mat_plain('kt-cart', '#C8202B', rough=0.4), bev=0.03),
          box('Hotteok griddle', (1.2, 0.6, 0.06), (-3.3, 7.2, 1.2), steel('kt-grid', '#2B2B2E')),
          box('Hotteok glow', (1.3, 0.04, 0.35), (-3.3, 6.79, 0.75), lit('kt-cart-glow', '#FFD08A', 2.0))]
    hc += umbrella('Hotteok umbrella', -3.3, 7.3, c='#F6D45A', h=2.3, r=0.9)
    for k in range(4):
        hc.append(cyl(f'Hotteok {k}', 0.09, 0.03, (-3.75 + k * 0.3, 7.2, 1.26), mat_plain('kt-hotteok', '#C98A3E', rough=0.7)))
    room.prop('Hotteok cart', hc)
    room.prop('Sandwich board', a_frame('Karaoke A-frame', 2.8, 7.2, ['KARAOKE', '$30 AN HOUR', 'WALK-INS OK'], color='#1F1F22', ink='#FF9FCB')
              + [box('Moped', (1.4, 0.4, 0.5), (4.2, 7.6, 0.3), mat_plain('kt-moped', '#F4EFE6', rough=0.3, coat=0.8), bev=0.12),
                 cyl('Moped wheel f', 0.25, 0.1, (4.75, 7.4, 0.25), mat_plain('tyre', '#1A1A1C'), rot=(90, 0, 0)),
                 cyl('Moped wheel r', 0.25, 0.1, (3.65, 7.4, 0.25), mat_plain('tyre', '#1A1A1C'), rot=(90, 0, 0))])
    cutout('jade-kim', -1.9, 7.9, h=1.62, pose='hips')
    cutout('leo-navarro', 1.8, 7.65, h=1.76, flip=True)
    cutout('sykkuno', 2.9, 7.9, h=1.74, pose='hips', flip=True)
    return room


# ================================================================ Crypto.com Arena
@scene('courtside', 'sl-losangeles-courtside', 'la-cryptoarena', 'golden', door_x=0.8, FY=9.4)
def build_courtside(S):
    """Star Plaza outside Crypto.com Arena at dusk: the curved glass front, the giant screen, the box office and a
    bronze statue on its plinth."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=mat_tiles('ca-pave', '#B9B4AC', '#ADA8A0', '#8E8982', size=1.4, rough=0.6, coat=0.1, bump=0.03), hill_seed=131)
    room_only(box('Far towers', (12, 12, 80), (-30, FY + 90, 0), mat_plain('ca-tower', '#9EA8B0', rough=0.25, metal=0.4)),
              box('Far towers 2', (14, 14, 120), (36, FY + 120, 0), mat_plain('ca-tower2', '#C9CDD1', rough=0.3, metal=0.3)))
    # the curved glass front: a fan of glass panels on a gentle arc, a steel band above
    A = []
    gl = glass('ca-glass', '#4E6A86', rough=0.04)
    for k in range(-14, 15):
        a = math.radians(k * 2.2)
        x, y = DX + 60 * math.sin(a), FY + 60 * (1 - math.cos(a))
        A.append(box(f'Glass panel {k}', (2.7, 0.12, 7.6), (x, y, 0), gl, rot=(0, 0, k * 2.2)))
        A.append(box(f'Mullion {k}', (0.12, 0.2, 7.6), (x + 1.35 * math.cos(a), y + 1.35 * math.sin(a) - 0.05, 0), steel('ca-mull', '#D8DCE0'), rot=(0, 0, k * 2.2)))
    A.append(box('Arena band', (64, 1.2, 1.6), (DX, FY + 2.0, 7.6), mat_plain('ca-band', '#1E1F24', metal=0.5, rough=0.35)))
    A.append(box('Arena inside', (64, 0.1, 7.3), (DX, FY + 3.4, 0.2), lit('ca-inside', '#FFE6C8', 1.0)))
    aname = text('Arena name', 'CRYPTO.COM ARENA', (DX - 4.0, FY + 1.38, 8.4), 0.9, paint_glow('ca-name', '#F7F8FA', 1.6), 'dmx', extrude=0.03, spacing=1.05)
    A.append(aname)
    sign(aname)
    # the giant screen and the box office
    def screen_tex(im, d):
        for y in range(600):
            t = y / 600
            d.line([(0, y), (1600, y)], fill=(int(70 + 90 * t), int(40 + 20 * t), int(160 - 40 * t)))
        f1 = GL.font(150)
        d.text((80, 160), 'LIVE TONIGHT', font=f1, fill='#FFFFFF')
        d.text((84, 360), 'DOORS 6:30 PM', font=GL.font(80, bold=False), fill='#FFD36A')
    A.append(panel('Big screen', (8.0, 3.0), (DX + 5.2, FY - 0.1, 4.6), GL.tex('ca-screen', 1600, 600, screen_tex), glow=1.6, rough=1.0))
    A.append(box('Screen frame', (8.3, 0.3, 3.3), (DX + 5.2, FY + 0.05, 4.45), steel('ca-frame', '#1E1F21')))
    A += [box('Box office', (3.2, 1.4, 2.6), (DX - 4.9, FY - 0.8, 0), mat_plain('ca-bo', '#2B2B2E', rough=0.4)),
          box('Box office windows', (2.7, 0.04, 0.9), (DX - 4.9, FY - 1.52, 1.2), lit('ca-bo-in', '#FFEBC8', 1.8)),
          text('Box office sign', 'BOX OFFICE', (DX - 4.9, FY - 1.53, 2.3), 0.24, paint_glow('ca-bo-sign', '#F7F8FA', 1.2), 'dm', extrude=0.005)]
    for k, (x, h) in enumerate(((DX - 9.4, 14), (DX + 10.4, 13))):
        la_palm(f'Plaza palm {k}', x, FY - 3.4, h=h, seed=350 + k)
    front_only(fill_block(FY, DX - 24, DX - 15, seed=35))
    streetkit.street_glow(-1.5, 2.0, 260, '#C9B6FF')
    # ---- props: a merch stand (left), the statue and bollards (right)
    ms = [box('Merch stand', (1.8, 0.9, 1.0), (-3.3, 7.3, 0), mat_plain('ca-merch', '#5A3FA8', rough=0.5), bev=0.03),
          box('Merch canopy', (2.0, 1.1, 0.06), (-3.3, 7.3, 2.3), mat_plain('ca-merch-top', '#F6C445', rough=0.5))]
    for sx in (-0.9, 0.9):
        ms.append(rod(f'Merch post {sx}', (-3.3 + sx, 6.8, 1.0), (-3.3 + sx, 6.8, 2.3), 0.02, steel()))
    for k, c in enumerate(('#5A3FA8', '#F6C445', '#F4EFE6')):
        ms.append(box(f'Jersey {k}', (0.4, 0.04, 0.55), (-3.9 + k * 0.6, 6.85, 1.45), mat_plain(f'ca-jersey{k}', c, rough=0.8)))
    room.prop('Merch stand', ms)
    bronze = mat_plain('ca-bronze', '#6E5232', metal=0.85, rough=0.35)
    stt = [box('Plinth', (1.2, 1.2, 1.3), (3.6, 8.0, 0), mat_plain('ca-plinth', '#2B2B2E', rough=0.4)),
           cyl('Statue legs', 0.18, 1.0, (3.6, 8.0, 1.3), bronze, r2=0.16), cyl('Statue body', 0.22, 0.8, (3.6, 8.0, 2.3), bronze, r2=0.25),
           sphere('Statue head', 0.14, (3.6, 8.0, 3.25), bronze), rod('Statue arm', (3.75, 8.0, 3.0), (4.0, 8.0, 3.6), 0.06, bronze),
           sphere('Statue ball', 0.13, (4.02, 8.0, 3.75), bronze)]
    stt += bollard('Plaza bollard 1', 2.4, 7.1) + bollard('Plaza bollard 2', 4.8, 7.1)
    room.prop('Statue', stt)
    cutout('logan-paul', -1.9, 8.7, h=1.84, pose='hips')
    cutout('marco-vale', 1.7, 8.45, h=1.8, flip=True)
    cutout('bradley-martyn', 2.5, 8.7, h=1.86, pose='hips', flip=True)
    return room


# ================================================================ Arts District loft
@scene('loft', 'sl-losangeles-loft', 'la-artsdistrict', 'golden', door_x=1.4)
def build_loft(S):
    """The Arts District at golden hour: a red-brick warehouse with steel loft windows and a ghost sign, a mural,
    a roll-up door turned café, and a creator's shoot set up on the sidewalk."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=mat_textured('ad-pave', '#B8AFA2', '#A69D90', scale=4, rough=0.9, bump=0.06), hill_seed=141)
    brick = mat_brick('ad-brick', '#9A5240', '#86463A', '#5E4A42')
    L = [box('Warehouse', (18, 0.7, 10.5), (DX - 2.0, FY + 0.35, 0), brick),
         box('Warehouse cornice', (18.2, 0.8, 0.4), (DX - 2.0, FY + 0.35, 10.5), mat_plain('ad-cornice', '#6E3A2E'))]
    ghost = text('Ghost sign', 'ARTS DISTRICT', (DX - 3.0, FY - 0.02, 8.6), 1.1, mat_plain('ad-ghost', '#EBDDC3', rough=0.95), 'bebas', extrude=0.002, spacing=1.15)
    ghost2 = text('Ghost sign sub', 'LOFTS  ·  STUDIOS  ·  EST. 1924', (DX - 3.0, FY - 0.02, 7.6), 0.42, mat_plain('ad-ghost', '#EBDDC3', rough=0.95), 'dm', extrude=0.002, spacing=1.2)
    L += [ghost, ghost2]
    sign(ghost, ghost2)
    for row, z in enumerate((3.8, 5.9)):
        for k in range(5):
            x = DX - 9.6 + k * 3.3
            L.append(box(f'Loft window {row}{k}', (2.4, 0.08, 1.6), (x, FY - 0.03, z), glass('ad-glass', '#3E4C50')))
            for g in range(1, 4):
                L.append(box(f'Loft mullion {row}{k}{g}', (0.04, 0.1, 1.6), (x - 1.2 + g * 0.6, FY - 0.07, z), steel('ad-mull', '#1E1F21')))
            L.append(box(f'Loft mullion h {row}{k}', (2.4, 0.1, 0.04), (x, FY - 0.07, z + 0.8), steel('ad-mull', '#1E1F21')))
    # the café in the old roll-up door, the loading dock, the mural
    L += [box('Cafe opening', (3.6, 0.1, 3.0), (DX, FY - 0.05, 0), lit('ad-cafe-in', '#FFE2B8', 1.3)),
          box('Rollup', (3.8, 0.3, 0.5), (DX, FY - 0.15, 3.0), mat_corrugated('ad-rollup', '#5A5C5E', '#46484A', pitch=0.08, axis='Z')),
          text('Cafe sign', 'GROUNDWORK COFFEE', (DX, FY - 0.32, 3.25), 0.22, mat_plain('ad-cafe-ink', '#F4EFE6'), 'dm', extrude=0.005),
          box('Dock', (5.0, 1.4, 1.1), (DX - 6.4, FY - 0.5, 0), concrete('ad-dock', '#A69D90', '#968D80')),
          box('Dock bumper', (0.3, 0.2, 0.4), (DX - 5.0, FY - 1.25, 0.5), mat_plain('ad-bumper', '#1E1F21'))]
    L.append(panel('Arts mural', (6.4, 6.0), (DX + 10.4, FY - 0.03, 0), la_mural('ad-mural', 1280, 1200, 21, ['#F3E3C8', '#2B4C7E', '#E8574C', '#F2A93B', '#3F8F8A']), glow=0.0, rough=0.85))
    L.append(box('Mural wall', (6.6, 0.5, 6.2), (DX + 10.4, FY + 0.25, 0), brick))
    L += [box('Water tower legs', (2.0, 2.0, 3.0), (DX - 7.0, FY + 3.0, 10.9), steel('ad-wt', '#3A3B3E')),
          cyl('Water tower', 1.4, 2.6, (DX - 7.0, FY + 3.0, 13.9), mat_wood('ad-wt-wood', '#8E6A48', '#6E4E34', scale=4, axis='Z'), verts=32),
          cyl('Water tower roof', 1.55, 1.0, (DX - 7.0, FY + 3.0, 16.5), mat_plain('ad-wt-roof', '#3A3B3E', metal=0.5), r2=0.05, verts=32)]
    front_only(fill_block(FY, DX - 24, DX - 11, seed=37))
    # ---- props: a bike and café table (left), a film light on a stand and road cases (right)
    room.prop('Cafe table', cafe_table('Loft cafe table', -2.8, 7.2, top='#B99068') + bike('Fixie', -4.3, 7.5, '#1F1F22'))
    fl = [rod(f'C-stand leg {k}', (3.2, 7.6, 1.2), (3.2 + 0.5 * math.cos(k * 2.1), 7.6 + 0.5 * math.sin(k * 2.1), 0), 0.018, steel('ad-cstand', '#9A9DA1')) for k in range(3)]
    fl += [rod('C-stand mast', (3.2, 7.6, 1.2), (3.2, 7.6, 2.3), 0.02, steel('ad-cstand', '#9A9DA1')),
           box('Softbox', (0.9, 0.5, 0.7), (3.2, 7.45, 2.2), mat_plain('ad-softbox', '#1E1F21'), rot=(0, 0, -20)),
           box('Softbox face', (0.8, 0.02, 0.6), (3.05, 7.18, 2.25), lit('ad-soft', '#FFF6E8', 3.0), rot=(0, 0, -20)),
           box('Road case', (0.9, 0.6, 0.6), (4.3, 7.8, 0), mat_plain('ad-case', '#1E1F21', rough=0.5), bev=0.03),
           box('Road case 2', (0.7, 0.5, 0.45), (4.3, 7.8, 0.6), mat_plain('ad-case', '#1E1F21', rough=0.5), bev=0.03)]
    room.prop('Film light', fl)
    cutout('leo-navarro', -1.6, 7.65, h=1.76, pose='hips')
    cutout('harper-lane', 1.8, 7.4, h=1.68, flip=True)
    cutout('imani-cole', -0.6, 7.4, h=1.66, pose='hips')
    return room


# ================================================================ SoFi Stadium
@scene('stadium', 'sl-losangeles-stadium', 'la-sofi', 'day', door_x=0.8, FY=10.0)
def build_stadium(S):
    """SoFi Stadium's plaza: the great white canopy overhead on slender columns, glass concourse walls, the
    stadium's name in steel letters, and palms along the lake."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=mat_tiles('sf-pave', '#D9D6CF', '#CFCBC3', '#B4AFA6', size=1.6, rough=0.6, coat=0.1, bump=0.02), hill_seed=151)
    gl = glass('sf-glass', '#5E7484', rough=0.04)
    St = [box('Concourse glass', (40, 0.1, 6.0), (DX, FY, 0), gl), box('Concourse inside', (40, 0.1, 5.8), (DX, FY + 0.5, 0.1), lit('sf-in', '#F4EEE4', 0.7)),
          box('Concourse band', (40, 0.6, 1.0), (DX, FY + 0.2, 6.0), mat_plain('sf-band', '#E8EAEC', metal=0.4, rough=0.3))]
    for k in range(-10, 11):
        St.append(box(f'Concourse mullion {k}', (0.08, 0.14, 6.0), (DX + k * 2.0, FY - 0.06, 0), steel('sf-mull', '#C9CDD1')))
    # the canopy: a sheet of white triangular panels high overhead, tipped toward you, on slender columns
    can = mat_plain('sf-canopy', '#F4F4F2', rough=0.5, alpha=1.0)
    verts, faces = [], []
    n = 18
    for i in range(n + 1):
        for j in range(5):
            x = DX - 36 + 72 * i / n
            y = FY - 6 + j * 4
            verts.append((x, y, 11.0 + j * 0.9 + 0.6 * math.sin(i * 0.7)))
    for i in range(n):
        for j in range(4):
            a, b = i * 5 + j, (i + 1) * 5 + j
            faces += [(a, b, b + 1), (a, b + 1, a + 1)]
    St.append(mesh('Canopy', verts, faces, can))
    for k in (-15, -5, 5, 15):
        St.append(rod(f'Canopy column {k}', (DX + k, FY - 1.4, 0), (DX + k + 0.8, FY - 1.0, 11.2), 0.18, mat_plain('sf-col', '#E8EAEC', metal=0.4, rough=0.3)))
    sname = text('Stadium name', 'SOFI STADIUM', (DX, FY - 0.15, 3.25), 0.78, mat_plain('sf-letters', '#2A2B2E', metal=0.8, rough=0.3), 'dmx', extrude=0.08, spacing=1.12)
    St.append(sname)
    sign(sname)
    St += [box(f'Entry {k}', (2.4, 0.08, 2.5), (DX - 5 + k * 5, FY - 0.08, 0), lit('sf-entry', '#FFF2DC', 1.2)) for k in range(3)]
    for k, (x, h) in enumerate(((DX - 9.5, 13.5), (DX + 7.8, 14), (DX - 16.0, 12.5))):
        la_palm(f'Lake palm {k}', x, FY - 3.4, h=h, seed=370 + k)
    room_only(plane('Lake', (60, 14), (-28, FY + 40, -0.3), mat_water('sf-lake', deep='#3F7F8E', rough=0.04)))
    # ---- props: concrete planters (left), a food stand (right)
    room.prop('Planters', planter('Plaza planter 1', -3.6, 7.4, w=1.2, h=0.6, c='#CFCBC3', leaf='#7D8A5E', tall=0.6)
              + planter('Plaza planter 2', -2.2, 7.8, w=1.0, h=0.6, c='#CFCBC3', leaf='#8C9A72', tall=0.5))
    fs = [box('Food stand', (2.0, 1.0, 1.1), (3.4, 7.5, 0), mat_plain('sf-stand', '#2F6FB0', rough=0.4), bev=0.03),
          box('Food stand top', (2.2, 1.2, 0.08), (3.4, 7.5, 2.4), mat_plain('sf-stand-top', '#F4F4F2', rough=0.5)),
          text('Food stand sign', 'TACOS · NACHOS', (3.4, 6.98, 0.75), 0.16, mat_plain('sf-ink', '#F4F4F2'), 'dm', extrude=0.004)]
    for sx in (-1.0, 1.0):
        fs.append(rod(f'Stand post {sx}', (3.4 + sx, 7.0, 1.1), (3.4 + sx, 7.0, 2.4), 0.02, steel()))
    room.prop('Food stand', fs)
    cutout('king-bach', -1.8, 8.8, h=1.8, pose='hips')
    cutout('deshae-frost', 1.6, 9.3, h=1.78, flip=True)
    cutout('andre-moss', -0.4, 9.3, h=1.82, pose='hips')
    return room


# ================================================================ LAX
@scene('lax', 'sl-losangeles-lax', 'la-lax', 'day', door_x=1.0, FY=9.4)
def build_lax(S):
    """The departures curb at LAX: the terminal's glass wall and blue signs, the glowing gateway pylons, the big
    LAX letters, and the Theme Building's arches over the roof."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=mat_tiles('lx-pave', '#CFCBC3', '#C5C0B7', '#A9A49A', size=1.0, rough=0.6, coat=0.05, bump=0.02), hills_on=False)
    gl = glass('lx-glass', '#5E7484', rough=0.04)
    T = [box('Terminal glass', (44, 0.1, 7.0), (DX, FY, 0), gl), box('Terminal inside', (44, 0.1, 6.8), (DX, FY + 0.6, 0.1), lit('lx-in', '#F4EEE4', 0.8)),
         box('Terminal roof', (46, 3.0, 0.6), (DX, FY + 0.6, 7.0), mat_plain('lx-roof', '#E8EAEC', metal=0.3, rough=0.35)),
         box('Curb canopy', (44, 4.4, 0.3), (DX, FY - 2.2, 4.4), mat_plain('lx-canopy', '#F2F2F0', rough=0.4))]
    for k in range(-11, 12):
        T.append(box(f'Terminal mullion {k}', (0.08, 0.14, 7.0), (DX + k * 2.0, FY - 0.06, 0), steel('lx-mull', '#C9CDD1')))
    for k in (-5, -4, -3, -2, -1, 1, 2, 3, 4, 5):
        T.append(box(f'Canopy column {k}', (0.3, 0.3, 4.4), (DX + k * 4.0, FY - 4.0, 0), mat_plain('lx-col', '#E8EAEC', metal=0.3)))
    blue = mat_plain('lx-blue', '#1F4F8E', rough=0.4)
    T += [box('Departures sign', (6.0, 0.15, 0.7), (DX - 6.0, FY - 4.3, 3.4), blue),
          text('Departures words', 'DEPARTURES  ·  TERMINAL 4', (DX - 6.0, FY - 4.4, 3.75), 0.26, mat_plain('lx-ink', '#F4F4F2'), 'dm', extrude=0.004)]
    # the big LAX letters on the curb island (the place's name)
    letters = text('LAX letters', 'LAX', (DX, FY - 3.2, 1.4), 3.0, paint_glow('lx-letters', '#F7F8FA', 0.4, rough=0.4), 'dmx', extrude=0.5, spacing=1.15)
    T += [letters, box('Letters plinth', (5.6, 1.2, 0.3), (DX, FY - 3.0, 0), mat_plain('lx-plinth', '#2A2B2E', rough=0.5))]
    sign(letters)
    # the gateway pylons: glass columns glowing in sequence
    cols = ['#F2C14E', '#E8574C', '#B06BFF', '#2F8FC9', '#3FBF9F', '#F59AA0']
    for k in range(6):
        T.append(box(f'Pylon {k}', (0.9, 0.9, 10.0 + (k % 3) * 1.6), (DX - 15.6 + k * 2.6, FY + 1.8, 0), lit(f'lx-pylon{k}', cols[k], 1.6)))
    # the Theme Building over the roof: four parabolic arches and the disc
    th = mat_plain('lx-theme', '#F4F4F2', rough=0.4)
    tb = []
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        pts_ = [(DX + 10 + 9 * math.cos(a) * (1 - t / 10), FY + 26 + 9 * math.sin(a) * (1 - t / 10), 18 * (1 - (1 - t / 10) ** 2)) for t in range(11)]
        tb.append(tube_path(f'Theme arch {k}', pts_, 0.5, th))
    tb += [cyl('Theme disc', 4.6, 1.0, (DX + 10, FY + 26, 13.0), th, verts=48), cyl('Theme core', 1.1, 13.0, (DX + 10, FY + 26, 0), th)]
    room_only(tb)
    front_only(scaled([o for o in [tube_path(f'Front arch {k}', [(DX - 9 + 3.4 * math.cos(k * math.pi / 2 + math.pi / 4) * (1 - t / 10), FY + 2.2 + 1.2 * math.sin(k * math.pi / 2 + math.pi / 4) * (1 - t / 10), 9.0 * (1 - (1 - t / 10) ** 2)) for t in range(11)], 0.22, th) for k in range(4)]], 1.0, (DX - 9, FY + 2.2, 0)),
               cyl('Front disc', 2.0, 0.5, (DX - 9, FY + 2.2, 6.4), th, verts=48))
    for k, (x, h) in enumerate(((DX - 12.6, 13.5), (DX + 9.4, 14))):
        la_palm(f'Century palm {k}', x, FY - 5.4, h=h, seed=390 + k)
    # ---- props: a luggage cart (left), suitcases and a stand-up sign (right)
    lc = [box('Cart basket', (1.0, 0.6, 0.06), (-3.3, 7.2, 0.25), steel('lx-cart', '#9A9DA1')),
          rod('Cart handle', (-2.8, 6.95, 0.25), (-2.7, 6.95, 1.05), 0.02, steel('lx-cart', '#9A9DA1')),
          rod('Cart handle 2', (-2.8, 7.45, 0.25), (-2.7, 7.45, 1.05), 0.02, steel('lx-cart', '#9A9DA1')),
          rod('Cart bar', (-2.7, 6.95, 1.05), (-2.7, 7.45, 1.05), 0.02, mat_plain('lx-cart-grip', '#E8574C'))]
    lc += suitcase('Case 1', -3.5, 7.2, c='#2E3440', w=0.5, h=0.7)[:1] + suitcase('Case 2', -3.1, 7.2, c='#C8A24A', w=0.4, h=0.55)[:1]
    room.prop('Luggage cart', lc)
    room.prop('Suitcases', suitcase('Case 3', 3.0, 7.4, c='#E9E6DF') + suitcase('Case 4', 3.55, 7.5, c='#7A2E2A', w=0.4, h=0.58) + bollard('Curb bollard', 4.4, 7.2))
    cutout('nina-okafor', -1.9, 8.2, h=1.68, pose='hips')
    cutout('mia-santos', 1.8, 8.45, h=1.66, flip=True)
    cutout('tarik', 2.8, 8.7, h=1.8, pose='hips', flip=True)
    return room


# ================================================================ Avalon Hollywood (the club's front)
@scene('club', None, 'club', 'dusk', door_x=0.6)
def build_avalon(S):
    """Avalon Hollywood on Vine at dusk: the old Art Deco theatre in cream and teal, its tall blade sign lit, the
    marquee and the queue rope."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=pavers('av-pave', '#C9C0B2', '#BEB4A5', '#A39887', size=1.2), hills_on=False)
    cream = stucco('av-cream', '#EFE2C9', '#E4D4B6')
    teal = mat_plain('av-teal', '#2F7570', rough=0.5)
    A = [box('Avalon', (14, 0.6, 9.4), (DX - 1.0, FY + 0.3, 0), cream),
         box('Avalon crown', (6, 0.7, 1.6), (DX - 1.0, FY + 0.3, 9.4), cream),
         box('Avalon crown 2', (3, 0.7, 1.0), (DX - 1.0, FY + 0.3, 11.0), cream)]
    for k in range(-3, 4):
        A.append(box(f'Deco fin {k}', (0.3, 0.3, 5.3), (DX - 1.0 + k * 1.6, FY - 0.1, 0.8), teal))  # they break for the name
        A.append(box(f'Deco fin top {k}', (0.3, 0.3, 2.0), (DX - 1.0 + k * 1.6, FY - 0.1, 7.4), teal))
    A += [box('Marquee', (6.4, 1.6, 1.2), (DX, FY - 0.9, 3.0), mat_plain('av-mq', '#1E1F21', rough=0.5), bev=0.03),
          box('Marquee soffit', (6.4, 1.6, 0.06), (DX, FY - 0.9, 3.0), lit('av-soffit', '#FFD08A', 2.5)),
          text('Marquee words', 'TONIGHT  ·  LATE', (DX, FY - 1.72, 3.6), 0.36, paint_glow('av-mqw', '#FFE7B0', 1.2), 'bebas', extrude=0.01)]
    for k in range(20):
        A.append(sphere(f'Marquee bulb {k}', 0.045, (DX - 3.1 + k * 0.326, FY - 1.72, 4.12), lit('av-bulb', '#FFE7B0', 12), segs=8))
    A.append(box('Blade', (0.4, 1.4, 6.6), (DX + 4.4, FY - 0.8, 4.4), mat_plain('av-blade', '#1E1F21', rough=0.5)))
    blade = text('Blade word', 'AVALON', (DX + 4.4, FY - 1.52, 7.7), 0.95, mat_neon('#FF5FA8', 20), 'bebas', extrude=0.0, rot=(90, -90, 0))
    A += [blade, point_light('Blade glow', (DX + 4.4, FY - 2.4, 7.7), 220, hexrgb('#FF7FC0'), radius=0.8)]
    vt = text('Avalon name', 'AVALON HOLLYWOOD', (DX - 1.0, FY - 0.12, 6.55), 0.62, paint_glow('av-name', '#1F4F4C', 0.1, rough=0.5), 'playfair-b', extrude=0.03, spacing=1.1)
    A.append(vt)
    sign(vt, blade)
    A += [box('Doors', (3.2, 0.1, 2.6), (DX, FY - 0.05, 0), mat_plain('av-doors', '#3A2A1E', rough=0.4)),
          box('Doors glow', (3.0, 0.04, 2.4), (DX, FY + 0.02, 0.05), lit('av-door-in', '#FF9FCB', 0.8))]
    for k in range(4):
        x = DX - 2.2 + k * 1.4
        A += [cyl(f'Q stanchion {k}', 0.03, 0.95, (x, FY - 2.0, 0), mat_plain('av-brass', '#C9A24A', metal=0.9, rough=0.25))]
    A.append(tube_path('Q rope', [(DX - 2.2 + t * 0.21, FY - 2.0, 0.88 - 0.12 * math.sin(math.pi * (t % 7) / 7)) for t in range(21)], 0.025, mat_plain('av-rope', '#8E1B2A', rough=0.7)))
    for k, (x, h) in enumerate(((DX - 9.0, 13.5), (DX + 7.6, 12.5))):
        la_palm(f'Vine palm {k}', x, FY - 3.4, h=h, seed=410 + k)
    A += street_sign('Vine blade', DX - 6.4, FY - 3.1, 'Vine St', color='#1E5B8A')
    A += fill_block(FY, DX - 24, DX - 8.0, seed=41) + fill_block(FY, DX + 6.0, DX + 12, seed=42)
    streetkit.street_glow(-1.5, 2.0, 260, '#FFB8D8')
    return room


# ================================================================ YouTube Theater (the events front)
@scene('events', None, 'events', 'dusk', door_x=0.8)
def build_yttheater(S):
    """YouTube Theater at Hollywood Park at dusk: the curved metal-fin front, the lit name over the glass lobby,
    the red carpet and the plaza's palms."""
    FY, DX = S['FY'], S['door_x']
    room = base(S, pave=mat_tiles('yt-pave', '#C9C5BD', '#BFBAB1', '#A39E95', size=1.4, rough=0.6, coat=0.1, bump=0.02), hills_on=False)
    Y = [box('Theater body', (26, 0.6, 9.6), (DX - 2.0, FY + 0.6, 0), mat_plain('yt-body', '#2A2B2E', rough=0.45, metal=0.4)),
         box('Lobby glass', (12, 0.1, 4.6), (DX, FY - 0.02, 0), glass('yt-glass', '#5E7484', rough=0.04)),
         box('Lobby inside', (11.8, 0.1, 4.4), (DX, FY + 0.15, 0.1), lit('yt-in', '#FFE6C8', 1.4))]
    for k in range(-16, 17):
        x = DX - 2.0 + k * 0.75
        z0 = 4.8 + 0.8 * math.cos(k * 0.15)
        Y.append(box(f'Fin {k}', (0.12, 0.6, 9.6 - z0), (x, FY - 0.2, z0), mat_plain('yt-fin', '#C9CDD1', metal=0.7, rough=0.3)))
    nm = text('Theater name', 'YOUTUBE THEATER', (DX, FY - 0.6, 6.9), 0.95, paint_glow('yt-name', '#FFFFFF', 2.0), 'dmx', extrude=0.04, spacing=1.06)
    Y += [nm, box('Name panel', (11.4, 0.2, 1.5), (DX, FY - 0.45, 6.15), mat_plain('yt-panel', '#1E1F21', rough=0.5))]
    sign(nm)
    Y += [box('Red carpet', (3.2, 6.0, 0.02), (DX, FY - 3.0, 0.005), mat_plain('yt-carpet', '#B3122A', rough=0.9))]
    for sx in (-1, 1):
        for k in range(4):
            Y.append(cyl(f'Carpet stanchion {sx}{k}', 0.03, 0.95, (DX + sx * 1.9, FY - 0.8 - k * 1.5, 0), mat_plain('yt-brass', '#C9A24A', metal=0.9, rough=0.25)))
    Y.append(area_light('Lobby wash', (DX, FY - 4, 0.3), (12, 1), 500, hexrgb('#FFD6A8'), rot=(-70, 0, 0)))
    for k, (x, h) in enumerate(((DX - 9.4, 14), (DX + 8.4, 13), (DX - 16.5, 12.5))):
        la_palm(f'Plaza palm {k}', x, FY - 3.4, h=h, seed=430 + k)
    Y += fill_block(FY, DX - 24, DX - 15.0, seed=43)
    streetkit.street_glow(-1.5, 2.0, 260, '#FFC9A0')
    return room


def bike(name, x, y, color='#7FC8C0'):
    """A beach cruiser, side-on."""
    frame = mat_plain(f'bike-{color}', color, rough=0.3, coat=0.8)
    tyre = mat_plain('tyre', '#1A1A1C', rough=0.8)
    objs = []
    for dx in (-0.55, 0.55):
        objs.append(ring(f'{name} wheel {dx}', (x + dx, y, 0.34), 0.33, 0.035, tyre))
    objs += [rod(f'{name} down', (x - 0.55, y, 0.34), (x + 0.1, y, 0.8), 0.025, frame),
             rod(f'{name} top', (x - 0.2, y, 0.85), (x + 0.4, y, 0.85), 0.025, frame),
             rod(f'{name} fork', (x + 0.55, y, 0.34), (x + 0.42, y, 0.98), 0.025, frame),
             rod(f'{name} seat post', (x - 0.2, y, 0.34), (x - 0.25, y, 0.92), 0.025, frame),
             box(f'{name} saddle', (0.26, 0.12, 0.06), (x - 0.25, y, 0.92), mat_plain('saddle', '#5A3A26', rough=0.6)),
             rod(f'{name} bars', (x + 0.42, y - 0.25, 1.0), (x + 0.42, y + 0.25, 1.0), 0.018, steel())]
    return objs


# ================================================================ runner
def run(name, args):
    S = SCENES[name]
    lakit.ROOM_ONLY.clear(); lakit.FRONT_ONLY.clear(); lakit.SIGN.clear(); GL.PEOPLE.clear()
    la_light(S['mode'])
    room = S['fn'](S)
    if '--dry' in args:
        print('BUILT', name, len(bpy.data.objects), 'objects')
        return
    if S['room'] and '--front-only' not in args:
        for o in lakit.FRONT_ONLY:
            o.hide_render = True
        if roomkit.QUICK:
            bpy.context.scene.cycles.samples = 12
        room.render()
        room.export(bloom=0.12 if S['mode'] != 'dusk' else 0.25, post=people_post(S['mode']) if GL.PEOPLE else None)
        la_grade_room(room.id, S['mode'])
    if S['place'] and '--room-only' not in args:
        render_front(S['place'], S['mode'], S['door_x'], S['FY'], card=S['card'])


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for name in [a for a in args if not a.startswith('--')] or list(SCENES):
        run(name, args)
