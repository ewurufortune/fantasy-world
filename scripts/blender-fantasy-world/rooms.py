"""Fantasy World's rooms: one layered scene for each of the Realms' fourteen places (fw-<placeId>) and new art for the
six shared places' rooms, which keep the ids they already use (club sl-club, events sl-arsht, home gl-setup, court
sl-court, police sl-police, yacht sl-yacht).

    GL_PYPATH=~/CodeForge/blender-pylib /Applications/Blender.app/Contents/MacOS/Blender -b \
        --python scripts/blender-fantasy-world/rooms.py -- [winterfell bree club ...] [--quick] [--check] [--resume]

Each writes assets/scene/locations/<roomId>/layer-N.webp, outputs/fantasy-world/<roomId>.json (the layer list) and a
preview in artwork/fantasy-world/previews/. Then `python3 scripts/blender-fantasy-world/emit.py` writes the app tables.
The two of you stand around x -0.2 and +0.7 m about 5 m in, so the near props keep to the sides.
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from placekit import *          # noqa: F401,F403,E402
import placekit as K            # noqa: E402

WARM = hexrgb('#FFB070')


def fill(power=380, color='#FFB878', z=3.2):
    """A soft warm fill from behind the camera so the middle of the room reads."""
    area_light('Fill', (0, -1.5, z), (8, 3), power, hexrgb(color), rot=(65, 0, 0))


def fresh(builder):
    """Start each scene from an empty file before its materials are made (the builders make some in their arguments)."""
    def go():
        setup(40)
        return builder()
    go.__name__ = builder.__name__
    return go


def interior(rid, FY, W, H, wall_m, floor_m, ceil_m=None, world='#1a120c', strength=0.15, samples=40):
    world_color(hexrgb(world), strength)
    room = make_room(rid, FY)
    f = plane('Floor', (W + 6, FY + 6), (0, FY / 2, 0), floor_m)
    room.floor_catcher(f)
    wall('Back wall', FY, -W / 2 - 3, W / 2 + 3, H, wall_m)
    for sx in (-1, 1):
        box('Side wall', (0.4, FY + 2, H), (sx * (W / 2 + 0.2), FY / 2 - 1, 0), wall_m)
    if ceil_m:
        box('Ceiling', (W + 2, FY + 4, 0.3), (0, FY / 2, H), ceil_m)
    return room


def golden_out(rid, FY, samples=40, stops=None, sun=(78, 0, -55), energy=4.0, world='#C9A9A0', wstr=0.6):
    setup(samples, world, wstr)
    golden(world, wstr, sun, energy)
    sky(stops or GOLDEN_SKY, y=140)
    return make_room(rid, FY)


# ======================================================================= Winterfell: the Great Hall
@fresh
def build_winterfell():
    gs = stone('wf-stone', '#7d7a74', '#64615c')
    room = interior('fw-winterfell', 11, 13, 6.5, gs, flags('wf-flags', '#6e6862', '#58534e'), world='#1a1612')
    rnd = random.Random(1)
    for x in (-4.6, 4.6):
        arch_window(f'Window {x}', x, 10.98, 2.6, 1.0, 2.6, lit('wf-glass', '#7f98c0', 0.9), frame=stone('wf-frame', '#8a8680', '#77736c'))
    hearth('Hearth', -1.2, 11, 2.6, 1.9, power=1100)
    for x, f in ((-3.0, '#5a5e66'), (1.8, '#d8d6d0'), (3.4, '#5a5e66')):
        banner(f'Banner {x}', x, 10.85, 5.4, 0.9, 2.6, f, '#d8d6d0' if f != '#d8d6d0' else '#3a3e46', 'mountain', '#9a9a9a')
    for x in (-5.4, 5.4):
        torch(f'Torch {x}', x, 10.98, 2.6, 120)
    beams(0, 11, 6.0, -6, 6, 2.0)
    for y in (8.0,):
        trestle_table('Far table', 2.6, y, 3.4); bench('Far bench', 2.6, y - 0.7, 3.0)
        tableware('Far ware', 2.6, y, 0.78, 3.0, rnd)
    figure('Lord', 2.0, 8.8, 1.7, seated=True); figure('Guard', -4.2, 9.6, 1.8)
    T = trestle_table('Near table', -3.6, 5.8, 2.8) + tableware('Near ware', -3.6, 5.8, 0.78, 2.4, rnd, 6) + bench('Near bench', -3.6, 5.0, 2.6)
    room.prop('Long table', T)
    room.prop('Weapon rack', weapon_rack('Rack', 4.1, 6.4, rnd) + shield('Shield', 4.1, 6.65, 1.7, 0.38, '#5a5e66', '#d8d6d0', 'mountain'))
    fill(340)
    return room, 'torch'


# ======================================================================= Castle Black: the mess hall below the Wall
@fresh
def build_castleblack():
    wood = planks('cb-planks', '#5a3c24', '#33200f')
    room = interior('fw-castleblack', 10, 12, 4.2, mat_wood('cb-wall', '#4a3220', '#26170a', axis='Z'), flags('cb-flags', '#5e5852', '#46423d'),
                    world='#10141c')
    rnd = random.Random(2)
    # the big doorway at the back, the Wall glowing pale beyond the yard
    box('Door gap', (2.6, 0.5, 3.0), (1.8, 9.95, 0), lit('cb-wall-glow', '#9ab8d8', 0.55))
    for sx in (-1, 1):
        box('Door post', (0.25, 0.6, 3.2), (1.8 + sx * 1.42, 9.8, 0), mat_wood('cb-post', '#3a2616', '#1e120a'))
    box('Lintel', (3.1, 0.6, 0.3), (1.8, 9.8, 3.0), mat_wood('cb-post', '#3a2616', '#1e120a'))
    hearth('Hearth', -3.0, 10, 2.0, 1.5, stone('cb-hearth', '#6a645e', '#4e4944'), power=900)
    beams(0, 10, 3.9, -6, 6, 1.4)
    trestle_table('Back table', 1.2, 7.6, 3.6); bench('Back bench', 1.2, 8.3, 3.2)
    tableware('Back ware', 1.2, 7.6, 0.78, 3.2, rnd, 6)
    figure('Brother 1', 0.4, 8.4, 1.75, seated=True); figure('Brother 2', 2.3, 8.4, 1.75, seated=True, hood=True)
    for x in (-5.2, 5.2):
        torch(f'Torch {x}', x, 9.98, 2.3, 100)
    for k in range(4):
        candle(f'Candle {k}', 0.0 + k * 0.6, 7.6, 0.78, 0.12)
    T = trestle_table('Mess table', -3.5, 5.6, 2.6) + bench('Mess bench', -3.5, 4.9, 2.4) + tableware('Bowls', -3.5, 5.6, 0.78, 2.2, rnd, 5)
    room.prop('Mess table', T)
    room.prop('Barrels', barrel('Barrel 1', 3.9, 6.2) + barrel('Barrel 2', 4.6, 6.6) + barrel('Barrel 3', 4.25, 6.4, 0.9, 0.9, 0.3) + sack('Sack', 3.3, 5.8))
    fill(200, '#d8c8b8')
    return room, 'torch'


# ======================================================================= King's Landing: the Street of Steel below the Red Keep
@fresh
def build_kingslanding():
    room = golden_out('fw-kingslanding', 12)
    g = plane('Floor', (60, 60), (0, 26, 0), cobbles('kl-cobbles', '#9a8676', '#7a6858'))
    room.floor_catcher(g)
    red = stone('kl-red', '#b0604a', '#94503e', grout='#5a3024')
    # the Red Keep on its hill behind, towers and walls
    box('Keep hill', (90, 10, 4), (0, 75, 0), mat_textured('kl-hill', '#8a7458', '#6a5840', 3, 0.9))
    box('Keep wall', (40, 2, 9), (2, 73, 4), red)
    crenellations('Keep merlons', 72, -18, 22, 13, red, 1.2, 1.0, 1.4, 2)
    for x, h in ((-12, 18), (-3, 22), (7, 20), (16, 17)):
        K.tower(f'Keep tower {x}', x * 1.6, 74, 3.0, h + 6, red, mat_plain('kl-roof', '#7a2e22', rough=0.6), 5)
    # shopfronts down both sides of the street
    plaster_m = plaster('kl-plaster', '#d8c0a0', '#c0a482')
    timber = mat_wood('kl-timber', '#4a2e18', '#2a180a')
    for sx, y0 in ((-1, 8), (1, 8)):
        box('Shop row', (5, 16, 5), (sx * 7.5, y0 + 8, 0), plaster_m)
        for k in range(4):
            box('Timber', (0.2, 0.3, 6), (sx * 5.02, y0 + k * 4, 0), timber)
            box('Shop window', (0.1, 1.6, 1.4), (sx * 5.0, y0 + 2 + k * 4, 1.2), lit('kl-shopglow', '#ffb060', 1.5))
    box('Forge glow', (2.0, 0.3, 1.6), (-3.4, 15.9, 0), lit('kl-forge', '#c8501a', 1.2))
    sign = sign_tex('Street of Steel', 'Street of Steel', 1600, 300)
    panel('Street sign', (3.6, 0.68), (0, 16.4, 3.4), sign, glow=0.2)
    box('Sign beam', (10.2, 0.15, 0.15), (0, 16.45, 4.12), timber)
    for sx in (-1, 1):
        rod('Sign chain', (sx * 1.6, 16.42, 4.1), (sx * 1.6, 16.42, 4.0), 0.015, iron())
    figure('Smith', -3.0, 14.5, 1.8); figure('Gold cloak', 3.2, 13.2, 1.8); figure('Passer', 1.0, 18, 1.7, hood=True)
    stall_cloth = cloth('kl-awning', '#8a1e1e')
    S = [box('Stall table', (1.8, 0.8, 0.85), (-3.6, 6.2, 0), mat_wood('kl-stall', '#7a4e2a', '#3e2412')),
         box('Awning', (2.2, 1.2, 0.05), (-3.6, 6.2, 2.2), stall_cloth, rot=(-15, 0, 0))]
    for sx in (-1, 1):
        S.append(box('Stall post', (0.08, 0.08, 2.3), (-3.6 + sx * 1.0, 5.85, 0), mat_wood('kl-stall', '#7a4e2a', '#3e2412')))
    S += shield('Stall shield', -3.9, 5.75, 1.25, 0.3, '#8a1e1e', GOLD, 'sun') + shield('Stall shield 2', -3.2, 5.75, 1.25, 0.28, '#1e3a6a', GOLD, 'star')
    room.prop('Armourer stall', S)
    steel = mat_plain('anvil', '#2e2c2a', rough=0.35, metal=0.9)
    A = [box('Anvil block', (0.45, 0.45, 0.45), (3.9, 6.0, 0), mat_wood('stump', '#5a3a20', '#2e1c0e')),
         box('Anvil', (0.6, 0.22, 0.28), (3.9, 6.0, 0.45), steel, bev=0.02), cyl('Horn', 0.1, 0.35, (3.6, 6.0, 0.6), steel, verts=12, rot=(0, -90, 0), r2=0.01)]
    A += weapon_rack('Swords', 4.5, 7.2, random.Random(4))
    room.prop('Anvil', A)
    return room, 'golden'


# ======================================================================= Minas Tirith: the Court of the Fountain
@fresh
def build_minastirith():
    room = golden_out('fw-minastirith', 13)
    white = mat_textured('mt-white', '#eeeae2', '#d6d0c4', 2, 0.6, bump=0.08)
    g = plane('Floor', (60, 60), (0, 26, 0), flags('mt-flags', '#e8e2d6', '#d6cfc2', '#9a9286', 1.2))
    room.floor_catcher(g)
    # the white tower of the citadel and the hall behind the court
    cyl('Tower', 3.0, 40, (16, 42, 0), white, verts=48)
    cyl('Tower cap', 3.4, 1.2, (16, 42, 40), white, verts=48)
    box('Hall', (24, 6, 10), (-6, 30, 0), white)
    for k in range(7):
        column(f'Hall column {k}', -16 + k * 3.2, 26.6, 7.5, 0.35, white)
    box('Hall frieze', (24, 1, 1.5), (-6, 26.8, 8.1), white)
    # the court's lawn, the fountain and the White Tree (a bare old tree, white bark)
    plane('Lawn', (6, 6), (0, 15, 0.01), grass('mt-lawn', '#7a8a4a', '#5e6e36'))
    bark = mat_textured('mt-treebark', '#f2efe8', '#cfc9be', 10, 0.7, bump=0.3)
    tree('White Tree', 0, 15, 7.0, 'bare', random.Random(8), trunk=bark, foliage=mat_plain('mt-bloom', '#fbf8f0', rough=0.6, sheen=0.4))
    figure('Guard 1', -2.0, 14.0, 1.85); figure('Guard 2', 2.0, 14.0, 1.85)
    room.prop('Stone bench', [box('Bench seat', (2.2, 0.6, 0.12), (-4.0, 6.5, 0.4), white, bev=0.03),
                              box('Bench l', (0.4, 0.5, 0.4), (-4.9, 6.5, 0), white), box('Bench r', (0.4, 0.5, 0.4), (-3.1, 6.5, 0), white)])
    F = [cyl('Basin', 1.1, 0.5, (4.4, 7.4, 0), white, verts=48), cyl('Water', 1.0, 0.05, (4.4, 7.4, 0.45), mat_water('mt-water', '#3a6a8a'), verts=48),
         cyl('Pillar', 0.18, 1.2, (4.4, 7.4, 0.45), white, verts=24), cyl('Bowl', 0.45, 0.2, (4.4, 7.4, 1.6), white, verts=32, r2=0.25)]
    room.prop('Fountain', F)
    return room, 'golden'


# ======================================================================= Rivendell: the terrace by the Hall of Fire
@fresh
def build_rivendell():
    room = golden_out('fw-rivendell', 10, stops=[(0, '#FFE0A6'), (0.2, '#F4C48A'), (0.5, '#C8A0A0'), (1, '#6E7AA8')])
    pale = mat_textured('rv-stone', '#efe2c8', '#d8c8a8', 2, 0.6, bump=0.06)
    g = plane('Floor', (40, 12), (0, 4.5, 0), flags('rv-flags', '#e4d4b4', '#cdbd9c', '#8e8068', 0.8))
    room.floor_catcher(g)
    box('Balustrade', (30, 0.35, 0.95), (0, 10.1, 0), pale, bev=0.02)
    # slender columns and arches framing the valley
    for x in (-6.5, -2.6, 2.6, 6.5):
        cyl(f'Column {x}', 0.16, 3.4, (x, 9.6, 0), pale, verts=20)
    for x0, x1 in ((-6.5, -2.6), (2.6, 6.5)):
        bpy.ops.mesh.primitive_torus_add(major_radius=(x1 - x0) / 2, minor_radius=0.14, location=((x0 + x1) / 2, 9.6, 3.4), rotation=(math.radians(90), 0, 0), major_segments=48, minor_segments=10)
        arch = bpy.context.object; arch.data.materials.append(pale)
        import bmesh
        bm = bmesh.new(); bm.from_mesh(arch.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -0.05], context='VERTS')   # keep the upper half (local y is up)
        bm.to_mesh(arch.data); bm.free()
    # the valley: wooded slopes, waterfalls and the far peaks
    leaf = mat_textured('rv-leaf', '#7a8a3a', '#a8862e', 6, 0.85, bump=0.3)
    hills('Valley left', 40, -60, -6, -6, 26, mat_textured('rv-slope', '#5e6a34', '#7a6a2e', 2, 0.9), n=3, seed=3, depth=20)
    hills('Valley right', 44, 4, 60, -6, 30, mat_textured('rv-slope2', '#56632e', '#76642a', 2, 0.9), n=3, seed=5, depth=20)
    peaks('Far peaks', 120, -120, 120, 0, 50, 6, seed=2)
    for x, h in ((-9, 24), (-4, 18), (8, 26), (12, 20)):
        waterfall(f'Falls {x}', x, 46 if x < 0 else 50, -6, 2.6, h)
    for k in range(8):
        tree(f'Valley tree {k}', -30 + k * 8, 34 + (k % 3) * 5, 5, 'oak', random.Random(k), foliage=leaf)
    fog_card('Valley haze', 28, -6, 18, '#f6dcb8', 0.4)
    figure('Elf', -4.6, 9.2, 1.9, cloak=True); figure('Elf 2', 5.0, 9.0, 1.85)
    room.prop('Lectern', [cyl('Lectern stem', 0.08, 1.0, (-4.1, 6.2, 0), pale, verts=16), box('Lectern top', (0.7, 0.5, 0.06), (-4.1, 6.2, 1.0), pale, rot=(-20, 0, 0)),
                          box('Open book', (0.55, 0.38, 0.05), (-4.1, 6.15, 1.08), mat_plain('rv-page', '#f4ead2', rough=0.8), rot=(-20, 0, 0))]
              + candle('Lectern candle', -3.75, 6.3, 1.0, 0.2))
    room.prop('Elven bench', [box('Seat', (2.0, 0.6, 0.1), (4.2, 6.8, 0.42), pale, bev=0.04), box('Back', (2.0, 0.08, 0.7), (4.2, 7.1, 0.5), pale, bev=0.03),
                              box('Leg l', (0.12, 0.5, 0.42), (3.35, 6.8, 0), pale), box('Leg r', (0.12, 0.5, 0.42), (5.05, 6.8, 0), pale)])
    return room, 'golden'


def tavern(rid, FY, wall_m, floor_m, sign_text=None, world='#140c06', round_windows=False, snowy=False):
    room = interior(rid, FY, 12, 3.6, wall_m, floor_m, world=world)
    beams(0, FY, 3.3, -6, 6, 1.5)
    for x in (-4.4, 4.4):
        if round_windows:
            cyl(f'Round window {x}', 0.55, 0.05, (x, FY - 0.02, 1.9), lit('round-glass', '#ffd890', 1.4), verts=32, rot=(90, 0, 0))
            bpy.ops.mesh.primitive_torus_add(major_radius=0.58, minor_radius=0.07, location=(x, FY - 0.06, 1.9), rotation=(math.radians(90), 0, 0))
            bpy.context.object.data.materials.append(mat_wood('round-frame', '#5a3a20', '#2e1c0e'))
        else:
            box(f'Window {x}', (1.1, 0.05, 1.0), (x, FY - 0.02, 1.4), lit('win-glass', '#c8d8f0' if snowy else '#ffd890', 1.6))
            box(f'Window bar {x}', (0.05, 0.06, 1.0), (x, FY - 0.05, 1.4), mat_wood('bar-wood', '#3a2616', '#1e120a'))
    return room


def bar_back(FY, x0, x1, rnd, sign_text=None):
    """The bar along the back wall: counter, kegs on a rack, bottles on shelves and the house's name over it."""
    wood = mat_wood('bar-wood2', '#6a4224', '#36200e')
    box('Bar counter', (x1 - x0, 0.7, 1.05), ((x0 + x1) / 2, FY - 1.6, 0), wood, bev=0.02)
    box('Bar top', (x1 - x0 + 0.1, 0.8, 0.06), ((x0 + x1) / 2, FY - 1.6, 1.05), mat_wood('bar-top', '#7a4e2a', '#3e2412'))
    for k in range(int((x1 - x0) / 0.85)):
        barrel(f'Keg {k}', x0 + 0.45 + k * 0.85, FY - 0.45, 1.12, 0.7, 0.26, lying=True)
    box('Keg rack', ((x1 - x0), 0.6, 0.06), ((x0 + x1) / 2, FY - 0.45, 1.06), wood)
    box('Shelf', ((x1 - x0), 0.3, 0.04), ((x0 + x1) / 2, FY - 0.2, 1.95), wood)
    gl = [mat_plain('bottle-g', '#2a4a2a', rough=0.15, coat=1), mat_plain('bottle-b', '#5a3a1a', rough=0.15, coat=1)]
    for k in range(int((x1 - x0) / 0.22)):
        cyl(f'Bottle {k}', 0.05, 0.28, (x0 + 0.15 + k * 0.22, FY - 0.2, 1.99), gl[k % 2], verts=12)
    tableware('Bar ware', (x0 + x1) / 2, FY - 1.6, 1.11, x1 - x0 - 0.4, rnd, 6)
    if sign_text:
        panel('House sign', (3.0, 0.62), ((x0 + x1) / 2, FY - 0.05, 2.4), sign_tex(sign_text, sign_text, 1500, 310), glow=0.25)


# ======================================================================= Hobbiton: the Green Dragon
@fresh
def build_hobbiton():
    room = tavern('fw-hobbiton', 8, plaster('hb-plaster', '#e0c890', '#c8ac72'), planks('hb-planks', '#9a6a3a', '#5e3c1e'), round_windows=True)
    rnd = random.Random(6)
    bar_back(8, -1.0, 3.0, rnd, 'The Green Dragon')
    hearth('Hearth', -3.8, 8, 1.6, 1.3, stone('hb-hearth', '#8a7a62', '#6e6048'), power=800)
    for x in (-5.0, 5.2):
        lantern(f'Lantern {x}', x, 7.6, 2.4, 70)
    figure('Hobbit', 2.2, 5.7, 1.15); figure('Hobbit 2', -0.4, 5.75, 1.1, hood=False); figure('Innkeeper', 1.0, 7.0, 1.6)
    T = trestle_table('Round table', -3.4, 5.2, 1.4, 1.2, 0.7) + tableware('Pints', -3.4, 5.2, 0.7, 1.2, rnd, 4) + bench('Stool bench', -3.4, 4.5, 1.2, 0.4)
    room.prop('Table', T)
    room.prop('Barrels', barrel('B1', 3.8, 5.6, 0, 0.8, 0.3) + barrel('B2', 4.5, 5.9, 0, 0.8, 0.3) + barrel('B3', 4.1, 5.75, 0.8, 0.75, 0.28) + sack('Sack', 3.2, 5.3))
    fill(200, '#ffc890')
    return room, 'torch'


# ======================================================================= Bree: The Prancing Pony's taproom
@fresh
def build_bree():
    room = tavern('fw-bree', 9, plaster('br-plaster', '#b89870', '#9a7c56'), planks('br-planks', '#7a5230', '#46301a'))
    rnd = random.Random(7)
    bar_back(9, -0.6, 3.6, rnd, 'The Prancing Pony')
    hearth('Hearth', -3.6, 9, 1.8, 1.4, power=900)
    for x in (-1.6, 4.6):
        lantern(f'Lantern {x}', x, 8.0, 2.4, 70)
    figure('Barliman', 1.6, 7.9, 1.7); figure('Ranger', -5.2, 7.6, 1.85, hood=True, seated=True); figure('Drinker', 4.6, 7.2, 1.7, seated=True)
    T = trestle_table('Booth table', -3.6, 5.6, 1.8, 0.9) + tableware('Booth ware', -3.6, 5.6, 0.78, 1.6, rnd, 4) + bench('Booth bench', -3.6, 4.9, 1.8)
    T += candle('Table candle', -3.2, 5.6, 0.78, 0.15, 25)
    room.prop('Booth table', T)
    room.prop('Ale barrels', barrel('Ale 1', 4.0, 6.0) + barrel('Ale 2', 4.7, 6.3) + crate('Crate', 3.6, 6.9, 0, 0.6, 10))
    fill(220, '#ffc890')
    return room, 'torch'


# ======================================================================= Hogwarts: the Great Hall
@fresh
def build_hogwarts():
    gs = stone('hw-stone', '#8a7e70', '#6e645a')
    room = interior('fw-hogwarts', 22, 16, 14, gs, flags('hw-flags', '#7a7064', '#625a50', '#2a2622', 1.0), world='#0c0e1c', strength=0.25)
    rnd = random.Random(8)
    # the enchanted ceiling: night sky with stars
    box('Night ceiling', (20, 26, 0.2), (0, 11, 9.5), mat_emit('hw-sky', '#1a2248', 0.6))
    for k in range(120):
        sphere(f'Star {k}', 0.03, (rnd.uniform(-9, 9), rnd.uniform(4, 22), 9.4), lit('hw-star', '#f0f0ff', 8), segs=6)
    for y in (8, 12, 16, 20):
        for sx in (-1, 1):
            arch_window(f'Window {sx}{y}', sx * 7.95, y, 2.5, 1.4, 5.0, lit('hw-glass', '#5a6aa8', 1.2), frame=gs)
    for o in bpy.data.objects:
        if o.name.startswith('Window') and abs(o.location.x) > 7:
            o.rotation_euler.z = math.radians(90)
    # the four long house tables running away from you, and the high table at the end
    wood = mat_wood('hw-table', '#6a4224', '#36200e')
    for x in (-4.5, -1.6, 1.6, 4.5):
        box(f'House table {x}', (1.0, 14, 0.06), (x, 13.5, 0.74), wood)
        box(f'House table base {x}', (0.3, 14, 0.74), (x, 13.5, 0), wood)
        for sx in (-0.75, 0.75):
            box('Bench', (0.35, 14, 0.45), (x + sx, 13.5, 0), wood)
        for k in range(14):
            cyl('Plate', 0.12, 0.02, (x + (0.25 if k % 2 else -0.25), 7 + k, 0.8), brass(), verts=16)
    box('High table', (9, 1.0, 1.0), (0, 21, 0.4), wood)
    box('Dais', (12, 3, 0.4), (0, 21, 0), gs)
    for x, f in ((-5.5, '#7a1e1e'), (-2, '#1e5a2e'), (2, '#1e2e6a'), (5.5, '#b08a1e')):
        banner(f'House banner {x}', x, 21.9, 8.0, 1.4, 4.0, f, '#e8d8a0' if f != '#b08a1e' else '#1a1a1a', ['bird', 'leaf', 'star', 'sun'][int(x + 6) % 4], GOLD)
    # floating candles
    for k in range(70):
        x, y, z = rnd.uniform(-6.5, 6.5), rnd.uniform(6, 21), rnd.uniform(4.0, 7.5)
        candle(f'Floating {k}', x, y, z, 0.22, power=0)
    for k in range(6):
        point_light(f'Candle glow {k}', (-5 + k * 2, 12 + (k % 2) * 4, 5.5), 260, WARM, radius=2.0)
    figure('Student', -1.6, 12, 1.6, seated=True, hood=True); figure('Professor', 0.8, 20.8, 1.8, cloak=True); figure('Student 2', 4.5, 10, 1.6, seated=True)
    T = [box('Near table', (1.0, 2.6, 0.06), (-4.5, 5.6, 0.74), wood), box('Near table base', (0.3, 2.6, 0.74), (-4.5, 5.6, 0), wood),
         box('Near bench', (0.35, 2.6, 0.45), (-3.75, 5.6, 0), wood)] + tableware('Near ware', -4.5, 5.6, 0.8, 0.8, rnd, 3)
    T += candelabrum('Near candles', -4.5, 6.2, 0.8, 30)
    room.prop('House table', T)
    owl = [cyl('Owl lectern', 0.12, 1.1, (4.4, 6.4, 0), brass(), verts=16), box('Owl wings', (0.9, 0.2, 0.5), (4.4, 6.4, 1.05), brass(), bev=0.05),
           sphere('Owl head', 0.16, (4.4, 6.4, 1.6), brass(), segs=16), sphere('Owl eye l', 0.04, (4.34, 6.26, 1.64), lit('owl-eye', '#ffcc66', 4), segs=8),
           sphere('Owl eye r', 0.04, (4.46, 6.26, 1.64), lit('owl-eye', '#ffcc66', 4), segs=8)]
    room.prop('Owl lectern', owl)
    fill(260, '#ffd0a0')
    return room, 'night'


# ======================================================================= Hogsmeade: The Three Broomsticks
@fresh
def build_hogsmeade():
    room = tavern('fw-hogsmeade', 8.5, plaster('hs-plaster', '#c8a882', '#a88a64'), planks('hs-planks', '#6a4428', '#3e2614'), snowy=True, world='#0e0e18')
    rnd = random.Random(9)
    bar_back(8.5, -0.4, 3.8, rnd, 'The Three Broomsticks')
    hearth('Hearth', -3.6, 8.5, 1.8, 1.4, power=950)
    for k in range(3):
        rod(f'Broom {k}', (-5.6 + k * 0.3, 8.3, 0.1), (-5.4 + k * 0.3, 8.3, 1.8), 0.02, mat_wood('broom', '#8a6a3a', '#5a4220'))
        cyl(f'Bristles {k}', 0.1, 0.4, (-5.6 + k * 0.3, 8.3, 0.0), mat_textured('bristle', '#c8a058', '#8a6a30', 30, 0.9), verts=10, r2=0.05)
    for x in (-1.4, 4.8):
        lantern(f'Lantern {x}', x, 7.6, 2.3, 70)
    figure('Barmaid', 1.8, 7.4, 1.7); figure('Witch', -5.0, 7.0, 1.7, hood=True, seated=True)
    T = trestle_table('Snug table', -3.5, 5.4, 1.6, 0.9) + tableware('Butterbeer', -3.5, 5.4, 0.78, 1.4, rnd, 4) + bench('Snug bench', -3.5, 4.7, 1.6)
    room.prop('Snug table', T)
    room.prop('Barrels', barrel('B1', 4.0, 5.8) + barrel('B2', 4.6, 6.2, 0, 0.8, 0.3) + hay('Firewood', 3.7, 6.8))
    fill(220, '#ffc890')
    return room, 'torch'


# ======================================================================= Novigrad: Hierarch Square
@fresh
def build_novigrad():
    room = golden_out('fw-novigrad', 14)
    room.floor_catcher(plane('Floor', (60, 60), (0, 26, 0), cobbles('nv-cobbles', '#8e8a82', '#6e6a62')))
    timber = mat_wood('nv-timber', '#3a2616', '#1e120a')
    rnd = random.Random(10)
    colors = ['#e2d4b4', '#d8b890', '#c8c0a8', '#e0c8a0', '#b8a888']
    x = -30
    for k in range(13):
        w = rnd.uniform(4.2, 5.6); h = rnd.uniform(7, 10)
        box(f'House {k}', (w, 6, h), (x + w / 2, 42, 0), plaster(f'nv-house{k}', colors[k % 5], colors[(k + 2) % 5]))
        cyl(f'Roof {k}', w * 0.75, 3.5, (x + w / 2, 42, h), mat_plain('nv-roof', '#8a3a2a', rough=0.7), verts=4, rot=(0, 0, 45), r2=0.05)
        for j in range(3):
            box('Beam', (w, 0.15, 0.2), (x + w / 2, 38.95, 3 + j * 3), timber)
            box('Window', (0.8, 0.1, 1.1), (x + w / 2 - 1, 38.95, 1.6 + j * 3), lit('nv-win', '#ffc070', 0.9 if j else 1.6))
        x += w + 0.1
    box('Temple', (8, 8, 16), (10, 52, 0), stone('nv-temple', '#a8a49a', '#8a867c'))
    K.tower('Temple spire', 10, 52, 2.4, 24, stone('nv-temple', '#a8a49a', '#8a867c'), mat_plain('nv-spire', '#3a4a5a', rough=0.5), 10)
    figure('Guard', -6, 15, 1.8); figure('Merchant', 3.5, 14, 1.75, hood=True); figure('Townsman', 0.5, 17, 1.7)
    awning = cloth('nv-awning', '#2a4a7a')
    S = [box('Stall', (2.0, 0.9, 0.85), (-3.8, 6.4, 0), mat_wood('nv-stall', '#7a4e2a', '#3e2412')),
         box('Awning', (2.4, 1.3, 0.05), (-3.8, 6.4, 2.2), awning, rot=(-15, 0, 0))]
    for sx in (-1, 1):
        S.append(box('Post', (0.08, 0.08, 2.3), (-3.8 + sx * 1.1, 6.0, 0), mat_wood('nv-stall', '#7a4e2a', '#3e2412')))
    fruit = [mat_plain('apple', '#a82a1a', rough=0.4, coat=0.5), mat_plain('pear', '#a8a02a', rough=0.4, coat=0.5), mat_plain('plum', '#4a1a4a', rough=0.4, coat=0.5)]
    for k in range(18):
        S.append(sphere('Fruit', 0.07, (-4.6 + (k % 9) * 0.2, 6.2 + (k // 9) * 0.25, 0.92), fruit[k % 3], segs=10))
    room.prop('Fruit stall', S)
    board = [box('Notice post l', (0.1, 0.1, 2.2), (3.4, 6.6, 0), timber), box('Notice post r', (0.1, 0.1, 2.2), (4.8, 6.6, 0), timber),
             box('Notice board', (1.6, 0.08, 1.0), (4.1, 6.55, 1.1), mat_wood('nv-board', '#6a4a2a', '#3e2a14'))]
    for k in range(5):
        board.append(box('Notice', (0.32, 0.02, 0.4), (3.55 + k * 0.28, 6.5, 1.3 + (k % 2) * 0.15), mat_plain('parch', '#e8d8b0', rough=0.9), rot=(0, rnd.uniform(-8, 8), 0)))
    board += crate('Crate', 4.6, 7.2, 0, 0.6, 15) + barrel('Barrel', 5.2, 6.9)
    room.prop('Notice board', board)
    return room, 'golden'


# ======================================================================= Kaer Morhen: the keep courtyard
@fresh
def build_kaermorhen():
    room = golden_out('fw-kaermorhen', 12, stops=[(0, '#FFD0A0'), (0.25, '#E8A890'), (0.6, '#8A88A8'), (1, '#4E5A86')])
    old = stone('km-stone', '#7a766e', '#5e5a54')
    room.floor_catcher(plane('Floor', (60, 40), (0, 18, 0), mat_textured('km-yard', '#6e6658', '#544c40', 4, 0.9, bump=0.3)))
    peaks('Blue Mountains', 90, -110, 110, 0, 55, 6, seed=4, rock_c=('#5a6070', '#3e4452'))
    wall('Ruined wall l', 16, -16, -3, 7, old, 1.5)
    wall('Ruined wall r', 16, 4, 16, 5.5, old, 1.5)
    crenellations('Merlons', 16, -16, -3, 7, old, 0.9, 0.8, 1.0, 1.5)
    K.tower('Keep tower', 8, 18, 3.2, 16, old)
    for k in range(5):
        rock(f'Rubble {k}', -2 + k * 1.3, 15.4, 0.5, old)
    # the pendulum training logs
    timber = mat_wood('km-timber', '#4a3220', '#26170a')
    box('Gallows beam', (6, 0.3, 0.3), (0, 11, 3.6), timber)
    for sx in (-3, 3):
        box('Gallows post', (0.3, 0.3, 3.6), (sx, 11, 0), timber)
    for k, x in enumerate((-1.8, 0, 1.8)):
        rod(f'Rope {k}', (x, 11, 3.6), (x + 0.3 * (k - 1), 11, 2.2), 0.02, mat_plain('rope', '#8a7a5a', rough=0.9))
        cyl(f'Log {k}', 0.22, 1.2, (x + 0.3 * (k - 1), 11, 1.0), timber, verts=14)
    figure('Witcher', -1.2, 10.4, 1.85); figure('Old witcher', 5.4, 13.6, 1.8, hood=True)
    room.prop('Training dummy', dummy('Dummy', -4.0, 6.4) + hay('Hay', -3.0, 7.0))
    room.prop('Weapon rack', weapon_rack('Rack', 4.2, 6.8, random.Random(11)) + barrel('Water barrel', 5.3, 6.4))
    return room, 'golden'


# ======================================================================= Cair Paravel: the hall of four thrones by the sea
@fresh
def build_cairparavel():
    white = mat_marble('cp-marble', '#f0eade', '#b8ae9a', 2.0, 0.25)
    room = interior('fw-cairparavel', 13, 15, 8, stone('cp-stone', '#e8dcc6', '#d4c6ac', grout='#9a8c74'), mat_marble('cp-floor', '#e8e0d0', '#9a8e7a', 1.5, 0.2),
                    world='#c8a888', strength=0.4)
    golden('#c8a888', 0.4, (82, 0, 180), 3.5)
    # the sea at sunset through the great arches
    for x in (-5.0, 0.0, 5.0):
        box(f'Arch opening {x}', (3.2, 0.5, 5.0), (x, 12.95, 0.6), lit('cp-sea-sky', '#ffc08a', 0.01))
    sky([(0, '#FFC27A'), (0.2, '#F69A6A'), (0.5, '#B47A9A'), (1, '#5A5A9A')], y=80)
    plane('Sea', (200, 80), (0, 50, -0.6), mat_water('cp-sea', '#2a4a7a'))
    # cut the arches: build the back wall as piers instead of one slab
    for o in list(bpy.data.objects):
        if o.name.startswith('Back wall') or o.name.startswith('Arch opening'):
            bpy.data.objects.remove(o)
    cream = stone('cp-stone', '#e8dcc6', '#d4c6ac', grout='#9a8c74')
    for x0, x1 in ((-10.5, -6.6), (-3.4, -1.6), (1.6, 3.4), (6.6, 10.5)):
        wall('Pier', 13, x0, x1, 8, cream)
    wall('Over arch', 13, -10.5, 10.5, 8, cream, z0=5.8)
    for x in (-5.0, 0.0, 5.0):
        bpy.ops.mesh.primitive_torus_add(major_radius=1.6, minor_radius=0.2, location=(x, 12.95, 5.8), rotation=(math.radians(90), 0, 0), major_segments=40)
        bpy.context.object.data.materials.append(white)
    box('Dais', (10, 3, 0.45), (0, 10.8, 0), white, bev=0.02)
    for k, x in enumerate((-3.3, -1.1, 1.1, 3.3)):
        t = throne(f'Throne {k}', x, 10.9, ['#8a1e1e', '#1e3a7a', '#1e6a3a', '#b08a1e'][k], gold=True, h=1.9)
        for o in t:
            o.location.z += 0.45
    figure('Herald', -5.6, 10.2, 1.8); figure('Faun', 5.8, 10.6, 1.7)
    sun_patch = area_light('Sun through arches', (0, 14, 4), (12, 3), 1800, hexrgb('#FFB070'), rot=(-70, 0, 0))
    room.prop('Banner stand', banner('Red banner', -4.4, 6.6, 3.4, 0.9, 2.4, '#8a1e1e', GOLD, 'sun') +
              [cyl('Banner pole', 0.04, 3.5, (-4.4, 6.62, 0), brass(), verts=12), cyl('Banner foot', 0.3, 0.1, (-4.4, 6.62, 0), brass(), verts=24)])
    room.prop('Brazier', [cyl('Brazier stem', 0.06, 1.0, (4.4, 6.6, 0), brass(), verts=12), cyl('Brazier bowl', 0.12, 0.25, (4.4, 6.6, 1.0), brass(), verts=24, r2=0.35)]
              + flame('Brazier fire', 4.4, 6.6, 1.22, 2.4, 160))
    return room, 'golden'


# ======================================================================= The Lantern Waste: the lamp-post in the snowy wood
@fresh
def build_lanternwaste():
    setup(48, '#5a6488', 0.5)
    sun_light('Low sun', (84, 0, 30), 1.6, hexrgb('#FFC8A0'), 2.0)
    sky(SNOW_SKY, y=120)
    room = make_room('fw-lanternwaste', 12)
    sn = snow('lw-snow')
    g = plane('Floor', (60, 60), (0, 26, 0), sn)
    room.floor_catcher(g)
    rnd = random.Random(12)
    for k in range(26):
        x = rnd.uniform(-18, 18); y = rnd.uniform(13, 34)
        if abs(x) < 1.2 and y < 16:
            continue
        tree(f'Pine {k}', x, y, rnd.uniform(5, 9), 'pine', rnd, snowy=True)
    fog_card('Snow haze', 18, 0, 8, '#e8e4ec', 0.5)
    figure('Faun', 1.8, 11, 1.6, hood=False)
    for k in range(80):
        sphere(f'Flake {k}', 0.02, (rnd.uniform(-6, 6), rnd.uniform(3, 12), rnd.uniform(0.3, 5)), mat_plain('flake', '#ffffff', rough=0.8), segs=6)
    room.prop('Snowy pine', tree('Near pine', -3.6, 9.0, 4.5, 'pine', random.Random(3), snowy=True) + rock('Snow rock', -3.2, 6.0, 0.4, sn))
    ir = iron()
    L = [cyl('Lamp-post base', 0.14, 0.35, (3.0, 8.0, 0), ir, verts=16), cyl('Lamp-post', 0.05, 2.4, (3.0, 8.0, 0.35), ir, verts=16),
         box('Lamp cage', (0.32, 0.32, 0.42), (3.0, 8.0, 2.75), mat_glass('lw-glass', '#ffe0a0', 0.15)),
         sphere('Lamp flame', 0.08, (3.0, 8.0, 2.95), lit('lw-flame', '#FFC46A', 40), segs=12),
         cyl('Lamp cap', 0.26, 0.2, (3.0, 8.0, 3.17), ir, verts=16, r2=0.04), box('Lamp crossbar', (0.5, 0.05, 0.05), (3.0, 8.0, 2.6), ir)]
    point_light('Lamp light', (3.0, 7.8, 2.95), 260, hexrgb('#FFB060'), radius=0.1)
    room.prop('Lamp-post', L)
    return room, 'night'


# ======================================================================= Mount Doom: the ash slope and the Sammath Naur
@fresh
def build_mountdoom():
    setup(40, '#4a1a10', 0.7)
    sky(ASH_SKY, y=150, strength=1.6)
    sun_light('Fire glow', (70, 0, 180), 2.5, hexrgb('#FF7A40'), 4.0)
    room = make_room('fw-mountdoom', 12)
    ash = mat_textured('md-ash', '#7a665c', '#4e403a', 5, 0.95, bump=0.5)
    room.floor_catcher(plane('Floor', (60, 60), (0, 26, 0), ash))
    rockm = mat_textured('md-rock', '#4a3e3a', '#2a2220', 3, 0.9, bump=0.6)
    # the slope climbing to the Sammath Naur, and the cone above it
    mesh('Slope', [(-30, 9, 0), (30, 9, 0), (30, 34, 6.5), (-30, 34, 6.5)], [(0, 1, 2, 3)], ash)
    hills('Cone', 70, -80, 80, 5, 9, rockm, n=2, seed=6, depth=20)
    box('Door frame', (3.4, 1.0, 3.4), (1.5, 27.0, 4.6), rockm)
    box('Door glow', (2.2, 0.3, 2.6), (1.5, 26.5, 4.7), lit('md-door', '#ff4a0a', 4))
    point_light('Door light', (1.5, 25.0, 6), 3000, hexrgb('#FF5A1A'), radius=1.0)
    lava = mat_emit('md-lava', '#e8380a', 1.6)
    for k, x0 in enumerate((-8.5, 7.5)):
        mesh(f'Lava {k}', [(x0, 9.5, 0.03), (x0 + 0.35, 9.5, 0.03), (x0 * 0.6 + 0.5, 33, 6.45), (x0 * 0.6 + 0.2, 33, 6.45)], [(0, 1, 2, 3)], lava)
    point_light('Lava glow l', (-7, 14, 1.8), 900, hexrgb('#FF4A10'), radius=1.0)
    point_light('Lava glow r', (6.5, 14, 1.8), 900, hexrgb('#FF4A10'), radius=1.0)
    rnd = random.Random(13)
    for k in range(12):
        rock(f'Boulder {k}', rnd.uniform(-10, 10), rnd.uniform(9, 14), rnd.uniform(0.3, 0.8), rockm, z=(rnd.random() * 0.6))
    for k in range(25):
        sphere(f'Ember {k}', 0.025, (rnd.uniform(-6, 6), rnd.uniform(3, 14), rnd.uniform(0.3, 6)), lit('ember', '#ff8a2a', 12), segs=6)
    figure('Climber', -1.4, 16.0, 1.75, hood=True)
    bpy.data.objects['Climber'].location.z = 1.9
    bpy.data.objects['Climber shoulders'].location.z += 1.9
    bpy.data.objects['Climber head'].location.z += 1.9
    bpy.data.objects['Climber hood'].location.z += 1.9
    room.prop('Rocks left', rock('Rock L1', -4.4, 6.0, 0.9, rockm) + rock('Rock L2', -3.4, 6.6, 0.5, rockm))
    room.prop('Rocks right', rock('Rock R1', 4.4, 6.4, 1.0, rockm) + rock('Rock R2', 3.5, 5.8, 0.4, rockm))
    area_light('Red fill', (0, -1, 3), (8, 3), 700, hexrgb('#FF8050'), rot=(65, 0, 0))
    return room, 'night'


# ======================================================================= shared: The Chameleon (club)
@fresh
def build_club():
    room = interior('sl-club', 10, 13, 4.5, plaster('ch-wall', '#5a2a3a', '#40202a'), planks('ch-planks', '#6a4428', '#3a2414'), world='#100810')
    rnd = random.Random(14)
    box('Stage', (7, 3, 0.7), (-0.5, 8.5, 0), mat_wood('ch-stage', '#5a3418', '#2a160a'), bev=0.02)
    velvet = mat_plain('ch-velvet', '#8a1424', rough=0.6, sheen=1.0)
    for sx in (-1, 1):
        for k in range(6):
            cyl(f'Curtain {sx}{k}', 0.2, 4.2, (-0.5 + sx * (2.6 + k * 0.28), 9.6 - k * 0.05, 0.7), velvet, verts=12)
    box('Valance', (8, 0.3, 0.7), (-0.5, 9.3, 3.8), velvet)
    for k in range(9):
        candle(f'Footlight {k}', -3.5 + k * 0.75, 7.15, 0.7, 0.14)
    spot_light('Stage spot', (-0.5, 5.0, 4.3), 1800, hexrgb('#FFD8A0'), 45, rot=(40, 0, 0))
    area_light('Stage wash', (-0.5, 7.0, 4.2), (6, 2), 500, hexrgb('#FF9A70'))
    panel('Stage sign', (3.4, 0.7), (-0.5, 9.6, 3.0), sign_tex('The Chameleon', 'The Chameleon', 1500, 310, bg='#2a0e14'), glow=0.4)
    figure('Bard', -0.2, 8.6, 1.75); figure('Patron', 3.6, 7.8, 1.7, seated=True)
    for k in range(3):
        lantern(f'Lantern {k}', -4.2 + k * 4.2 + (1.2 if k == 1 else 0), 6.0, 2.7, 90)
    T = trestle_table('Cabaret table', -3.8, 5.6, 1.2, 1.0, 0.75) + candle('Table candle', -3.8, 5.6, 0.75, 0.12, 20) + tableware('Wine', -3.8, 5.6, 0.75, 1.0, rnd, 3)
    room.prop('Cabaret table', T)
    G = trestle_table('Gwent table', 4.0, 6.0, 1.2, 0.9, 0.75)
    for k in range(10):
        G.append(box('Card', (0.07, 0.1, 0.005), (3.6 + (k % 5) * 0.18, 5.85 + (k // 5) * 0.3, 0.76), mat_plain('card', '#e8d8b0' if k % 2 else '#7a2a2a', rough=0.7)))
    G += candle('Gwent candle', 4.5, 6.2, 0.75, 0.12, 20)
    room.prop('Gwent table', G)
    fill(520, '#ffb0a0')
    return room, 'torch'


# ======================================================================= shared: The Tourney Grounds (events)
@fresh
def build_events():
    room = golden_out('sl-arsht', 14)
    room.floor_catcher(plane('Floor', (60, 60), (0, 26, 0), grass('tg-grass', '#7a8a3e', '#5e6e2c')))
    plane('Lists', (40, 3), (0, 13, 0.01), mat_textured('tg-sand', '#c8a878', '#a88a5a', 6, 0.9))
    wood = mat_wood('tg-wood', '#7a5230', '#46301a')
    box('Tilt barrier', (30, 0.15, 1.3), (0, 13, 0), wood)
    # the stands with the crowd, and striped pavilions
    for r in range(4):
        box(f'Stand tier {r}', (20, 1.0, 0.5 + r * 0.6), (0, 17 + r, 0), wood)
    rnd = random.Random(15)
    for r in range(4):
        for k in range(26):
            figure(f'Crowd {r}{k}', -9.5 + k * 0.75 + rnd.uniform(-.1, .1), 17 + r, 1.2, mat_plain(f'crowd{k % 4}', ['#3a2a3a', '#4a2a1a', '#2a3a4a', '#4a3a1a'][k % 4]), cloak=False)
            bpy.data.objects[f'Crowd {r}{k}'].location.z = 0.5 + r * 0.6
            bpy.data.objects[f'Crowd {r}{k} shoulders'].location.z += 0.5 + r * 0.6
            bpy.data.objects[f'Crowd {r}{k} head'].location.z += 0.5 + r * 0.6
    box('Canopy', (20, 4.5, 0.1), (0, 18.5, 4.4), cloth('tg-canopy', '#8a1e1e'))
    for x in (-10, 10):
        box('Canopy post', (0.2, 0.2, 4.4), (x, 16.4, 0), wood)
    for k, (x, c1, c2) in enumerate(((-16, '#e8d8b0', '#1e3a7a'), (14, '#e8d8b0', '#8a1e1e'), (19, '#e8d8b0', '#1e6a3a'))):
        cyl(f'Pavilion {k}', 2.2, 2.6, (x, 15, 0), cloth(f'tg-pav{k}', c2), verts=16)
        cyl(f'Pavilion roof {k}', 2.5, 1.8, (x, 15, 2.6), cloth(f'tg-pavr{k}', c1), verts=16, r2=0.05)
    for k in range(10):
        x = -18 + k * 4
        rod(f'Pennant pole {k}', (x, 14.3, 0), (x, 14.3, 4.5), 0.03, wood)
        mesh(f'Pennant {k}', [(x, 14.3, 4.4), (x + 1.2, 14.3, 4.1), (x, 14.3, 3.8)], [(0, 1, 2)], cloth(f'tg-pen{k % 3}', ['#8a1e1e', '#1e3a7a', '#b08a1e'][k % 3]))
    peaks('Far hills', 120, -120, 120, 0, 20, 5, seed=9, snowline=2.0, rock_c=('#7a8a5a', '#5e6e44'))
    figure('Knight', -3.0, 12.0, 1.9); figure('Squire', 2.4, 11.6, 1.6)
    R = [box('Lance rack', (1.6, 0.4, 0.15), (-4.2, 6.4, 0), wood), box('Lance rail', (1.6, 0.1, 0.1), (-4.2, 6.4, 1.6), wood)]
    for k in range(4):
        R.append(cyl(f'Lance {k}', 0.05, 3.4, (-4.8 + k * 0.4, 6.4, 0.1), cloth(f'tg-lance{k % 2}', ['#e8d8b0', '#8a1e1e'][k % 2]), verts=12, r2=0.02))
    room.prop('Lance rack', R)
    room.prop('Banner stand', banner('Tourney banner', 4.2, 6.6, 3.2, 0.9, 2.2, '#1e3a7a', GOLD, 'chevron') +
              [cyl('Stand pole', 0.04, 3.3, (4.2, 6.62, 0), wood, verts=12)] + shield('Tourney shield', 4.9, 6.4, 0.6, 0.35, '#8a1e1e', GOLD, 'crescent'))
    return room, 'golden'


# ======================================================================= shared: your room at The Prancing Pony (home)
@fresh
def build_home():
    room = interior('gl-setup', 6.5, 9, 3.0, plaster('pp-wall', '#c8b08a', '#a89068'), planks('pp-floor', '#7a5230', '#46301a'), world='#120c08')
    beams(0, 6.5, 2.75, -4, 4, 1.3)
    # the window over the inn yard, dusk outside, lanterns in the yard
    box('Window', (1.6, 0.05, 1.2), (0.6, 6.48, 1.1), lit('pp-dusk', '#6a5a8a', 1.2))
    for k in range(3):
        sphere(f'Yard lantern {k}', 0.05, (0.0 + k * 0.5, 6.46, 1.3 + (k % 2) * 0.2), lit('pp-yard', '#ffb060', 12), segs=8)
    wood = mat_wood('pp-frame', '#4a3020', '#26170a')
    box('Window bar v', (0.06, 0.08, 1.2), (0.6, 6.44, 1.1), wood); box('Window bar h', (1.6, 0.08, 0.06), (0.6, 6.44, 1.7), wood)
    box('Sill', (1.9, 0.25, 0.08), (0.6, 6.35, 1.02), wood)
    rnd = random.Random(16)
    box('Shelf', (1.6, 0.25, 0.04), (-2.4, 6.35, 1.7), wood)
    books('Shelf books', -2.4, 6.35, 1.74, 1.2, rnd)
    rod('Peg', (2.6, 6.5, 1.8), (2.6, 6.3, 1.8), 0.02, wood)
    box('Cloak', (0.5, 0.1, 1.1), (2.6, 6.3, 0.7), cloth('pp-cloak', '#3a4a2a'))
    lantern('Lantern', -0.8, 5.8, 2.1, 60)
    bed = [box('Bed frame', (1.1, 2.0, 0.4), (-2.9, 4.6, 0), wood, bev=0.02), box('Mattress', (1.0, 1.9, 0.18), (-2.9, 4.6, 0.4), mat_textured('pp-straw', '#d8c8a0', '#b8a478', 12, 0.95), bev=0.05),
           box('Blanket', (1.04, 1.2, 0.08), (-2.9, 4.3, 0.55), cloth('pp-blanket', '#7a2a1e'), bev=0.03),
           box('Pillow', (0.8, 0.4, 0.14), (-2.9, 5.35, 0.55), cloth('pp-pillow', '#e8dcc0'), bev=0.05),
           box('Headboard', (1.1, 0.08, 0.9), (-2.9, 5.62, 0), wood)]
    room.prop('Bed', bed)
    desk = [box('Desk', (1.2, 0.6, 0.06), (3.0, 4.9, 0.72), wood), box('Desk leg l', (0.06, 0.55, 0.72), (2.45, 4.9, 0), wood), box('Desk leg r', (0.06, 0.55, 0.72), (3.55, 4.9, 0), wood),
            box('Letter', (0.3, 0.22, 0.005), (2.9, 4.85, 0.78), mat_plain('pp-parch', '#e8d8b0', rough=0.9)),
            box('Stool', (0.4, 0.4, 0.45), (2.7, 4.2, 0), wood)] + candle('Desk candle', 3.3, 5.0, 0.78, 0.15, 30)
    desk += chest('Chest', 3.0, 5.9)
    desk.append(box('Sword', (0.06, 0.02, 1.0), (3.6, 6.3, 0.6), mat_plain('pp-steel', '#b8bcc2', rough=0.25, metal=1.0), rot=(0, 15, 0)))
    room.prop('Desk', desk)
    fill(150, '#ffc890')
    return room, 'torch'


# ======================================================================= shared: the Small Council chamber (court)
@fresh
def build_court():
    room = interior('sl-court', 10, 12, 5.0, stone('sc-stone', '#9a6a52', '#7e5644', grout='#4a3024'), flags('sc-flags', '#6e5a4a', '#5a4a3c'), world='#140c08')
    rnd = random.Random(17)
    # the map of the realm painted on the back wall
    def draw(im, d):
        W_, H_ = im.size
        d.rectangle((0, 0, W_, H_), fill='#d8c49a')
        r = random.Random(4)
        pts = [(W_ * 0.3 + math.cos(a) * W_ * (0.18 + r.uniform(0, .06)), H_ * 0.5 + math.sin(a) * H_ * (0.38 + r.uniform(0, .06))) for a in [i / 40 * math.tau for i in range(40)]]
        d.polygon(pts, fill='#b8a070', outline='#6a4a2a')
        pts2 = [(W_ * 0.72 + math.cos(a) * W_ * (0.16 + r.uniform(0, .05)), H_ * 0.45 + math.sin(a) * H_ * (0.32 + r.uniform(0, .06))) for a in [i / 40 * math.tau for i in range(40)]]
        d.polygon(pts2, fill='#b8a070', outline='#6a4a2a')
        for k in range(14):
            x, y = r.uniform(W_ * .15, W_ * .85), r.uniform(H_ * .2, H_ * .8)
            d.ellipse((x - 6, y - 6, x + 6, y + 6), fill='#7a1e1e')
        d.rectangle((8, 8, W_ - 8, H_ - 8), outline='#6a4a2a', width=6)
    panel('Realm map', (4.8, 2.4), (0.4, 9.95, 1.4), tex('realm-map', 960, 480, draw), rough=0.85)
    for x in (-4.6, 4.8):
        banner(f'Crimson banner {x}', x, 9.85, 4.4, 1.0, 2.8, '#7a1418', GOLD, 'sun')
    wood = mat_wood('sc-table', '#5a3418', '#2a160a')
    box('Council table', (5.0, 1.4, 0.06), (0.4, 8.0, 0.76), wood, bev=0.01)
    box('Council table base', (4.4, 0.8, 0.76), (0.4, 8.0, 0), wood)
    for k in range(5):
        box(f'Chair back {k}', (0.55, 0.08, 1.4), (-1.6 + k * 1.0, 8.9, 0), wood)
    for k in range(4):
        candle(f'Table candle {k}', -1.0 + k * 0.9, 8.0, 0.82, 0.2, 25 if k % 2 else 0)
    box('Scroll', (0.4, 0.2, 0.05), (0.8, 7.7, 0.82), mat_plain('sc-parch', '#e8d8b0', rough=0.9))
    figure('Master of Coin', -0.6, 8.9, 1.7, seated=True); figure('Hand', 1.6, 8.9, 1.6, seated=True)
    torch('Torch l', -5.6, 9.98, 2.4, 110); torch('Torch r', 5.8, 9.98, 2.4, 110)
    room.prop('Council chair', throne('Chair', -4.0, 6.4, '#7a1418', gold=False, h=1.5))
    room.prop('Brazier', [cyl('Brazier stem', 0.06, 1.0, (4.2, 6.4, 0), brass(), verts=12), cyl('Brazier bowl', 0.12, 0.25, (4.2, 6.4, 1.0), brass(), verts=24, r2=0.35)]
              + flame('Brazier fire', 4.2, 6.4, 1.22, 2.4, 150))
    fill(200)
    return room, 'torch'


# ======================================================================= shared: the Gold Cloaks' barracks (police)
@fresh
def build_police():
    room = interior('sl-police', 10, 12, 4.4, stone('gc-stone', '#8a7e6e', '#6e6456'), flags('gc-flags', '#6a6258', '#544e46'), world='#120e0a')
    rnd = random.Random(18)
    ir = iron()
    # the holding cells at the back, barred
    box('Cell back', (5, 0.2, 3), (2.8, 9.95, 0), stone('gc-cell', '#5e564c', '#4a443c'))
    for k in range(18):
        cyl(f'Bar {k}', 0.025, 2.8, (0.5 + k * 0.27, 9.3, 0), ir, verts=8)
    box('Bar rail', (5, 0.06, 0.06), (2.8, 9.3, 2.75), ir)
    figure('Prisoner', 2.4, 9.7, 1.7, hood=True)
    # gold cloaks on their pegs
    gold_cloth = mat_plain('gc-cloak', '#d8a030', rough=0.45, sheen=1.0, metal=0.2)
    for k in range(4):
        x = -4.8 + k * 0.8
        rod(f'Peg {k}', (x, 9.98, 2.2), (x, 9.75, 2.2), 0.02, mat_wood('peg', '#4a3020', '#26170a'))
        cyl(f'Gold cloak {k}', 0.22, 1.3, (x, 9.75, 0.9), gold_cloth, verts=12, r2=0.1)
    banner('Watch banner', -1.2, 9.85, 3.9, 1.0, 2.0, '#c8962a', '#3a1a10', 'tower', '#3a1a10')
    torch('Torch l', -5.6, 9.98, 2.4, 110); torch('Torch r', 5.6, 9.98, 2.4, 110)
    figure('Gold cloak', -2.8, 8.8, 1.85)
    room.prop('Spear rack', weapon_rack('Spears', -4.0, 6.6, rnd) + shield('Watch shield', -4.0, 6.85, 1.7, 0.36, '#c8962a', '#3a1a10', 'tower'))
    T = trestle_table('Duty table', 4.0, 6.0, 1.6, 0.9) + candle('Duty candle', 4.4, 6.0, 0.78, 0.15, 25)
    T += [box('Ledger', (0.4, 0.3, 0.06), (3.8, 5.95, 0.78), mat_plain('gc-ledger', '#5a2a1a', rough=0.6)), box('Stool', (0.4, 0.4, 0.45), (3.6, 5.3, 0), mat_wood('stool', '#6a4224', '#36200e'))]
    T += lantern('Duty lantern', 4.6, 6.1, 0.82, 40, hang=False)
    room.prop('Duty table', T)
    fill(560)
    lantern('Cell lantern', 3.4, 9.7, 2.2, 90, hang=False)
    return room, 'torch'


# ======================================================================= shared: your ship at the Grey Havens (yacht)
@fresh
def build_yacht():
    room = golden_out('sl-yacht', 9, stops=[(0, '#FFD8A0'), (0.15, '#F8B888'), (0.45, '#C89AB0'), (1, '#6A7AB0')], sun=(84, 0, 180), energy=3.0)
    deck = mat_planks('gh-deck', light='#d8c8a8', dark='#b8a688', gap='#6a5a44', plank=(3.0, 0.16), rough=0.5, coat=0.3)
    room.floor_catcher(plane('Floor', (20, 12), (0, 4, 0), deck))
    pale = mat_plain('gh-white', '#f2eee4', rough=0.35, coat=0.4)
    plane('Sea', (300, 200), (0, 100, -1.2), mat_water('gh-sea', '#4a6a8a'))
    # the white towers and quays of the Havens across the water
    for k, (x, h) in enumerate(((-30, 16), (-22, 22), (18, 20), (28, 14), (36, 18))):
        cyl(f'Haven tower {k}', 1.4, h * 0.5, (x * 1.4, 110, -1.2), pale, verts=24)
        cyl(f'Haven roof {k}', 1.6, 2.6, (x * 1.4, 110, h * 0.5 - 1.2), mat_plain('gh-roof', '#8a9ab0', rough=0.4), verts=24, r2=0.05)
    hills('Havens hills', 115, -120, 120, -1.2, 18, mat_textured('gh-hill', '#8a9a7a', '#6a7a5e', 2, 0.9), n=4, seed=7, depth=30)
    fog_card('Sea haze', 100, -1.2, 14, '#f8d8c0', 0.45)
    # the ship: rails both sides, the mast, the sail edge
    for sx in (-1, 1):
        box('Rail', (0.12, 9, 0.12), (sx * 5.2, 4.5, 1.0), pale)
        for k in range(10):
            box('Baluster', (0.06, 0.06, 1.0), (sx * 5.2, k * 1.0, 0), pale)
    box('Stern rail', (10.4, 0.12, 0.12), (0, 8.9, 1.0), pale)
    cyl('Mast', 0.16, 12, (3.4, 8.6, 0), mat_wood('gh-mast', '#c8b090', '#9a8060'), verts=16)
    mesh('Sail', [(3.5, 8.6, 2.2), (5.6, 9.0, 2.4), (3.5, 8.6, 11.0)], [(0, 1, 2)], mat_plain('gh-sail', '#f6f2ea', rough=0.8, sheen=0.5))
    figure('Elf mariner', -2.4, 8.2, 1.9)
    # the swan prow: a curved neck and head, carved white and gold
    import bmesh
    curve = bpy.data.curves.new('Swan neck', 'CURVE'); curve.dimensions = '3D'; curve.bevel_depth = 0.14; curve.bevel_resolution = 4
    sp = curve.splines.new('BEZIER'); sp.bezier_points.add(2)
    for i, (co, hl, hr) in enumerate((((-4.8, 7.8, 0.5), (-4.9, 8.2, 0.2), (-4.7, 7.4, 0.9)),
                                      ((-4.5, 7.0, 1.6), (-4.6, 7.3, 1.3), (-4.4, 6.7, 1.9)),
                                      ((-3.95, 6.8, 2.25), (-4.2, 6.7, 2.3), (-3.7, 6.9, 2.2)))):
        p = sp.bezier_points[i]; p.co = co; p.handle_left = hl; p.handle_right = hr
    neck = bpy.data.objects.new('Swan neck', curve); bpy.context.collection.objects.link(neck); curve.materials.append(pale)
    swan = [neck, sphere('Swan head', 0.2, (-3.85, 6.8, 2.25), pale, scale=(1.4, 0.8, 0.8), segs=16),
            cyl('Swan beak', 0.07, 0.35, (-3.65, 6.8, 2.22), brass(), verts=12, rot=(0, 90, 0), r2=0.01),
            box('Prow post', (0.4, 0.5, 0.6), (-4.8, 7.8, 0), pale, bev=0.05)]
    room.prop('Swan prow', swan)
    room.prop('Rope and chest', chest('Sea chest', 4.0, 5.8) + [cyl('Rope coil', 0.4, 0.2, (3.6, 4.9, 0), mat_textured('gh-rope', '#c8b088', '#9a8460', 30, 0.9), verts=24)]
              + lantern('Deck lantern', 4.5, 5.8, 0.5, 40, hang=False))
    return room, 'golden'


SCENES = {
    'winterfell': (build_winterfell, 'fw-winterfell'), 'castleblack': (build_castleblack, 'fw-castleblack'),
    'kingslanding': (build_kingslanding, 'fw-kingslanding'), 'minastirith': (build_minastirith, 'fw-minastirith'),
    'rivendell': (build_rivendell, 'fw-rivendell'), 'hobbiton': (build_hobbiton, 'fw-hobbiton'), 'bree': (build_bree, 'fw-bree'),
    'hogwarts': (build_hogwarts, 'fw-hogwarts'), 'hogsmeade': (build_hogsmeade, 'fw-hogsmeade'), 'novigrad': (build_novigrad, 'fw-novigrad'),
    'kaermorhen': (build_kaermorhen, 'fw-kaermorhen'), 'cairparavel': (build_cairparavel, 'fw-cairparavel'),
    'lanternwaste': (build_lanternwaste, 'fw-lanternwaste'), 'mountdoom': (build_mountdoom, 'fw-mountdoom'),
    'club': (build_club, 'sl-club'), 'events': (build_events, 'sl-arsht'), 'home': (build_home, 'gl-setup'),
    'court': (build_court, 'sl-court'), 'police': (build_police, 'sl-police'), 'yacht': (build_yacht, 'sl-yacht'),
}

if __name__ == '__main__':
    run(SCENES)
