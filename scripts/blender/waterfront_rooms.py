"""Vice City's waterfront and beach rooms, built and rendered in Blender (bpy 5.x, Cycles).

  python scripts/blender/waterfront_rooms.py <room> [--preview]

<room> is one of the LocationIds below. Each render replaces that Essential Popstar 2 room's painted set in
assets/scene/locations/<room>/ (Wall, Floor and one PNG per furniture layer) and writes $WORK/<room>-layers.json
with each layer's box in the 1920 x 1080 frame; scripts/blender/register_waterfront_rooms.py then updates
src/location-assets.ts and the room's layout order. Set PCT=40 for a quick look; --preview renders only the composite.

  landmark-pier    Coconut Marina docks
  yacht-bow        Cruise port, from the bow of the yacht
  yacht-deck       Yacht aft deck on the bay
  landmark-beach   Ocean Drive strip
  hotel            Art Deco beach hotel room
  home-pool        Star Island mansion pool terrace
  home-beach       Star Island beach, facing the causeway

Look (vice-city-art-audit/art-direction.md): GTA-6-style Leonida. Bleached, sun-faded midday with lilac shadows and haze
for the marina, port and pool; golden hour (lavender, magenta, coral, peach, sun-yellow sky, turquoise water mirroring
pink and gold) for the yacht, Ocean Drive, the hotel room and the causeway. Pastel deco with white trim; warm neon.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import velour_lib as L  # noqa: E402
import waterfront_lib as V  # noqa: E402
from waterfront_lib import AMBER, CYAN, PINK, SODIUM, VIOLET  # noqa: E402

os.environ.setdefault('WORK', '/tmp/waterfront-render')
from velour_rooms import export  # noqa: E402


def common():
    return dict(
        steel=L.mat('Steel', (0.62, 0.62, 0.66), rough=0.18, metal=1.0),
        black=L.mat('Black metal', (0.012, 0.012, 0.016), rough=0.4, metal=0.8),
        glass=L.mat('Dark glass', (0.01, 0.012, 0.02), rough=0.03, coat=1.0),
        clear=L.mat('Clear glass', (0.9, 0.95, 1.0), rough=0.02, transmission=1.0, ior=1.5),
        white_hull=L.mat('Hull', (0.75, 0.74, 0.72), rough=0.22, coat=1.0),
        navy_hull=L.mat('Navy hull', (0.01, 0.014, 0.03), rough=0.18, coat=1.0),
        teak=V.textured('Teak', (0.16, 0.085, 0.04), var=0.35, scale=3.0, stretch=(0.15, 3, 1), rough=0.55),
        old_wood=V.textured('Dock wood', (0.12, 0.09, 0.07), var=0.45, scale=4.0, stretch=(0.2, 3, 1), rough=0.85, bump=0.15),
        trunk=V.textured('Palm trunk', (0.2, 0.15, 0.1), var=0.4, scale=14, stretch=(1, 1, 6), rough=0.9, bump=0.4),
        frond=L.mat('Frond', (0.03, 0.09, 0.035), rough=0.6),
        water=V.golden_water(),
    )


def lamp_post(name, x, y, coll, light_coll, M, height=3.6, color=SODIUM, power=180, arm=0.5, globe=True):
    """A slim black post with a warm lantern; the light itself stays in the room so the pool of light remains."""
    L.cylinder(name + ' post', (x, y, height / 2), 0.055, height, M['black'], verts=16, coll=coll)
    L.cylinder(name + ' base', (x, y, 0.2), 0.11, 0.4, M['black'], verts=16, coll=coll)
    if globe:
        L.sphere(name + ' globe', (x, y, height + 0.18), 0.2, L.emission(name + ' glow', (1.0, 0.72, 0.42), 9), coll=coll)
        L.cylinder(name + ' cap', (x, y, height + 0.42), 0.12, 0.08, M['black'], verts=16, coll=coll)
        L.point(name + ' light', (x, y - 0.3, height + 0.05), color, power, radius=0.2, coll=light_coll)
    else:
        L.box(name + ' arm', (x - arm / 2, y, height), (arm, 0.06, 0.06), M['black'], coll=coll)
        L.box(name + ' head', (x - arm, y, height - 0.05), (0.4, 0.18, 0.1), M['black'], coll=coll)
        L.box(name + ' lens', (x - arm, y, height - 0.11), (0.34, 0.14, 0.02), L.emission(name + ' glow', (1.0, 0.6, 0.3), 12), coll=coll)
        L.spot(name + ' light', (x - arm, y, height - 0.15), (x - arm, y, 0), color, power * 6, size_deg=95, blend=0.9, radius=0.15,
               coll=light_coll, volume=False)


def night_key(coll, power=1.0):
    """Golden-hour fill: the sun (in golden_sky) does the key; this adds lavender sky bounce and a coral lift."""
    L.area('Sky fill', (0, 8, 14), (0, 10, 0), V.LAVENDER, 600 * power, size=(30, 20), coll=coll)
    L.area('Coral lift', (4, 0, 2.0), (0, 6.5, 0.9), V.CORAL, 120 * power, size=(4, 2), coll=coll)


def crate(name, loc, size, coll, wood, rot=0.0):
    ob = L.box(name, loc, size, wood, bevel=0.01, coll=coll)
    ob.rotation_euler[2] = rot
    for dz in (-size[2] * 0.3, size[2] * 0.3):
        s = L.box(name + ' slat', (loc[0], loc[1] - size[1] / 2 - 0.005, loc[2] + dz), (size[0] * 1.002, 0.02, size[2] * 0.12), wood, coll=coll)
        s.rotation_euler[2] = rot
    return ob


# =====================================================================================================
# Coconut Marina docks (landmark-pier)
# =====================================================================================================

def build_pier():
    s = L.reset()
    L.camera(height=1.35, lens=32, horizon_px=500)
    rng = random.Random(7)
    V.day_sky()
    M = common()
    room, fx = L.collection('Room'), L.collection('Haze')
    crates, lamp = L.collection('Dock crates'), L.collection('Dock lamp')

    V.planks('Dock', -12, 12, 2.5, 10.0, 0.0, room, M['old_wood'], width=0.2, rng=rng)
    L.box('Dock fascia', (0, 10.05, -0.18), (24, 0.12, 0.3), M['old_wood'], coll=room)
    L.box('Dock bumper', (0, 10.12, -0.05), (24, 0.08, 0.1), L.mat('Rubber', (0.01, 0.01, 0.012), rough=0.6), coll=room)
    L.plane('Water', (0, 150, -0.45), (600, 300), M['water'], coll=room)
    for x in range(-12, 13, 3):
        L.cylinder('Piling', (x + 0.3, 10.2, 0.05), 0.15, 1.3, M['old_wood'], verts=20, coll=room)
        L.cylinder('Piling cap', (x + 0.3, 10.2, 0.71), 0.16, 0.03, M['black'], verts=20, coll=room)
    for x in (-7.2, -1.6, 4.5):
        L.box('Cleat', (x, 9.8, 0.05), (0.32, 0.06, 0.07), M['steel'], bevel=0.01, coll=room)
    # Low amber dock lights along the edge (lit = amber).
    for x in (-9.5, -4.0, 1.5, 7.0):
        L.cylinder('Dock light', (x, 9.75, 0.2), 0.07, 0.4, M['black'], verts=12, coll=room)
        L.box('Dock light lens', (x, 9.68, 0.33), (0.1, 0.02, 0.06), L.emission('Dock light lens', AMBER, 8), coll=room)
        L.point('Dock light pool', (x, 9.55, 0.3), AMBER, 6, radius=0.05, coll=room)

    # Boats along the dock, a second row of masts behind, and the open water.
    motorboat('Fisher', 7.5, 16.5, 12.0, rng, room, M['white_hull'], M['glass'], cabin_glow=AMBER, bow_right=True, z=-0.55, tower=True)
    motorboat('Cruiser', 1.0, 21.0, 10.0, rng, room, M['navy_hull'], M['glass'], cabin_glow=AMBER, bow_right=False, z=-0.55)
    for i, x in enumerate((-16, -11, -3, 2.5, 9, 15, 21)):
        h = rng.uniform(11, 16)
        V.hull(f'Sloop {i}', x, 24 + rng.uniform(-1, 1), 9, 2.8, 1.4, M['white_hull'] if i % 2 else M['navy_hull'], room,
               bow_right=i % 2 == 0, z=-0.2)
        L.cylinder(f'Mast {i}', (x, 24, h / 2), 0.07, h, M['steel'], verts=8, coll=room)
        L.sphere(f'Anchor light {i}', (x, 24, h + 0.1), 0.06, L.emission('Anchor light', (1, 0.95, 0.85), 40), coll=room)
    V.skyline(-260, 260, 190, rng, room, hmin=5, hmax=16, wmin=8, wmax=22, density=0.06, depth=10, towers=0.3, seed=3)

    # The dockmaster's hut and the one lit sign: COCONUT MARINA in pink.
    hut_wall = V.textured('Hut wall', V.PASTELS['mint'], var=0.12, scale=8, rough=0.9)
    hx, hy = -4.6, 17.5
    L.box('Hut', (hx, hy, 0.95), (4.4, 3.0, 2.4), hut_wall, coll=room)
    L.box('Hut roof', (hx, hy, 2.25), (4.9, 3.5, 0.2), L.mat('White trim', V.PASTELS['white'], rough=0.7), coll=room)
    L.box('Hut deck', (hx, hy - 0.6, -0.2), (6.0, 4.2, 0.2), M['old_wood'], coll=room)
    L.box('Hut window', (hx + 0.9, hy - 1.51, 1.15), (1.3, 0.02, 0.8), L.emission('Hut window', (1.0, 0.62, 0.3), 3.0), coll=room)
    L.point('Hut light', (hx + 0.9, hy - 2.0, 1.2), AMBER, 40, radius=0.4, coll=room)
    L.box('Sign frame', (hx, hy - 1.3, 3.05), (5.2, 0.08, 1.2), L.mat('Sign board', V.hexc('#1E6F78'), rough=0.6), coll=room)
    V.neon('Marina neon', 'COCONUT MARINA', (hx, hy - 1.4, 3.05), 0.52, (1.0, 0.35, 0.3), strength=14, coll=room)
    # Clutter: coolers, folding chairs, a bait table, a moped.
    cooler = L.mat('Cooler', V.hexc('#2FB7B0'), rough=0.4)
    for k, (x, y) in enumerate(((-1.2, 8.6), (0.8, 9.2), (3.4, 8.8))):
        L.box('Cooler', (x, y, 0.22), (0.7, 0.42, 0.44), cooler if k != 1 else L.mat('Red cooler', V.hexc('#E2574C'), rough=0.4), bevel=0.05, coll=room)
        L.box('Cooler lid', (x, y, 0.46), (0.72, 0.44, 0.06), L.mat('Lid', V.PASTELS['white'], rough=0.4), bevel=0.02, coll=room)
    canvas = L.mat('Chair canvas', V.hexc('#F2B33D'), rough=0.8)
    for x in (-3.3, 4.6):
        L.box('Chair seat', (x, 8.2, 0.38), (0.55, 0.5, 0.04), canvas, coll=room)
        back = L.box('Chair back', (x, 8.45, 0.7), (0.55, 0.04, 0.55), canvas, coll=room)
        back.rotation_euler[0] = math.radians(-12)
        for dx in (-0.25, 0.25):
            L.cylinder('Chair leg', (x + dx, 8.2, 0.2), 0.012, 0.42, M['steel'], verts=6, coll=room)
    L.box('Bait table', (hx + 2.6, hy - 2.2, 0.45), (1.6, 0.7, 0.06), L.mat('Bait table', V.PASTELS['white'], rough=0.6), coll=room)
    scoot = L.mat('Scooter', V.hexc('#F4A6B8'), rough=0.3, coat=1.0)
    L.box('Moped body', (-2.9, 13.2, 0.5), (1.4, 0.35, 0.45), scoot, bevel=0.15, coll=room, segments=4)
    for dx in (-0.55, 0.55):
        L.cylinder('Moped wheel', (-2.9 + dx, 13.2, 0.2), 0.2, 0.1, L.mat('Tyre', (0.01, 0.01, 0.01), rough=0.8), rot=(math.radians(90), 0, 0), coll=room)

    # Furniture: crates on the left, a dock lamp on the right.
    crate('Crate', (-2.0, 5.1, 0.3), (0.62, 0.62, 0.6), crates, M['old_wood'], rot=0.12)
    crate('Crate', (-1.4, 5.3, 0.25), (0.5, 0.5, 0.5), crates, M['old_wood'], rot=-0.2)
    crate('Crate', (-1.9, 5.15, 0.85), (0.5, 0.5, 0.48), crates, M['old_wood'], rot=0.3)
    rope_m = L.mat('Rope', (0.32, 0.27, 0.2), rough=0.9)
    for k in range(5):
        r = 0.22 - k * 0.025
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.025, location=(-0.95, 4.7, 0.03 + k * 0.045))
        t = bpy.context.active_object
        for c in t.users_collection:
            c.objects.unlink(t)
        crates.objects.link(t)
        t.data.materials.append(rope_m)
    L.cylinder('Fuel can', (-0.85, 5.7, 0.22), 0.13, 0.44, L.mat('Red can', (0.25, 0.02, 0.02), rough=0.4), verts=16, coll=crates)
    lamp_post('Dock lamp', 2.15, 5.6, lamp, room, M, height=3.7, power=220)

    night_key(room)
    return s, room, fx, [('Dock crates', crates), ('Dock lamp', lamp)]


def motorboat(*a, **k):
    return V.motorboat(*a, **k)


# =====================================================================================================
# Cruise port, from the bow of the yacht (yacht-bow)
# =====================================================================================================

def cruise_ship(x, y, length, coll, rng):
    """A cruise liner side-on across the channel: dark hull, stacked decks of cabins and balconies, a funnel."""
    hull_m = L.mat('Liner hull', V.PASTELS['white'], rough=0.35, coat=0.5)
    super_m = V.windows_mat('Liner cabins', wall=V.PASTELS['white'], density=0.0, cols=1 / 1.3, rows=2.9, frame=0.26, seed=11,
                            strength=3.5, cool=0.15)
    deck_m = V.windows_mat('Liner promenade', wall=V.hexc('#1E6F78'), density=0.0, cols=1 / 2.6, rows=3.3, frame=0.16, seed=4,
                           strength=3.0)
    L.box('Liner hull', (x, y, 5.0), (length, 30, 14), hull_m, bevel=1.5, coll=coll)
    # Bow rake on the right end
    V.mesh_from('Liner bow', [(x + length / 2, y - 15, -2), (x + length / 2 + 14, y, 12), (x + length / 2, y + 15, -2),
                              (x + length / 2, y - 15, 12), (x + length / 2, y + 15, 12)],
                [(0, 1, 3), (2, 4, 1), (0, 3, 4, 2)], hull_m, coll)
    z = 12.0
    for k, (inset, h, m) in enumerate(((4, 3.3, deck_m), (6, 14.5, super_m), (14, 6.0, super_m), (30, 4, deck_m))):
        L.box(f'Liner deck {k}', (x - inset * 0.3, y + 1, z + h / 2), (length - inset * 2, 26 - k * 2, h), m, coll=coll)
        z += h
    L.box('Liner funnel', (x - length * 0.22, y + 2, z + 6), (12, 9, 12), L.mat('Funnel', V.hexc('#E2574C'), rough=0.4), bevel=1.0, coll=coll)
    L.box('Liner funnel band', (x - length * 0.22, y - 2.6, z + 9), (12.1, 0.2, 1.4), L.mat('Funnel band', V.PASTELS['white'], rough=0.4), coll=coll)
    # A thin line of deck lights along the hull top.
    L.box('Liner stripe', (x, y - 15.1, 9.5), (length * 0.98, 0.1, 1.2), L.mat('Liner stripe', V.hexc('#25C7C2'), rough=0.4), coll=coll)
    for k in range(10):
        L.box('Lifeboat', (x - length * 0.42 + k * length * 0.09, y - 13.5, 13.4), (6.5, 2.4, 2.0),
              L.mat('Lifeboat', (0.35, 0.14, 0.03), rough=0.5), bevel=0.7, coll=coll)


def build_bow():
    s = L.reset()
    L.camera(height=1.35, lens=32, horizon_px=500)
    rng = random.Random(12)
    V.day_sky()
    M = common()
    room, fx = L.collection('Room'), L.collection('Haze')
    pad, windlass = L.collection('Bow sunpad'), L.collection('Windlass')

    # Teak foredeck with a white gunwale, a stainless rail, and the channel.
    V.planks('Foredeck', -10, 10, 2.5, 9.6, 0.0, room, M['teak'], width=0.11, gap=0.008, rng=rng)
    L.box('Gunwale', (0, 9.75, 0.12), (20, 0.35, 0.3), M['white_hull'], bevel=0.05, coll=room)
    L.box('Toe rail', (0, 9.6, 0.05), (20, 0.06, 0.1), M['teak'], coll=room)
    V.rail('Bow rail', -10, 10, 9.75, 0.27, room, M['steel'], posts=1.8, height=0.75, wires=2)
    L.plane('Water', (0, 150, -1.2), (700, 300), M['water'], coll=room)

    # Across the channel: the terminal and a liner alongside, gantries, the port's one sign.
    cruise_ship(-60, 165, 230, room, rng)
    term = V.windows_mat('Terminal glass', wall=V.PASTELS['peach'], density=0.0, cols=1 / 3.0, rows=4.5, frame=0.08, seed=8, strength=2.0)
    L.box('Terminal', (90, 200, 6), (70, 14, 14), term, coll=room)
    L.box('Terminal roof', (90, 200, 13.4), (74, 16, 0.8), L.mat('Terminal roof', V.PASTELS['white'], rough=0.6), coll=room)
    L.box('Quay', (20, 205, -0.6), (500, 30, 1.6), V.textured('Quay', (0.35, 0.33, 0.33), var=0.2, rough=0.9), coll=room)
    for k, xx in enumerate((-150, 40)):
        for dx in (-5, 5):
            L.box('Gantry leg', (xx + dx, 196, 14), (0.8, 0.8, 30), M['black'], coll=room)
        L.box('Gantry boom', (xx, 194, 29), (36, 1.2, 1.4), M['black'], coll=room)
        L.sphere('Gantry beacon', (xx + 18, 193, 29.8), 0.6, L.emission('Gantry beacon', (1, 0.05, 0.03), 25), coll=room)
    L.box('Port sign frame', (90, 192.6, 17.8), (40, 0.4, 5.0), M['black'], coll=room)
    V.neon('Port neon', 'PORT OF VICE', (90, 192.2, 17.8), 3.6, (1.0, 0.3, 0.35), strength=8, tube=0.1, coll=room)
    for xx in range(-200, 200, 18):
        L.cylinder('Quay lamp', (xx, 194, 6), 0.2, 12, M['black'], verts=8, coll=room)
        L.sphere('Quay lamp head', (xx, 194, 12.2), 0.8, M['black'], coll=room)
    V.skyline(-300, 300, 330, rng, room, hmin=8, hmax=22, wmin=10, wmax=24, density=0.05, depth=12, towers=0.35, seed=5)

    # Furniture: a bow sunpad on the left, the anchor windlass on the right.
    cushion = L.mat('Cushion', (0.38, 0.38, 0.42), rough=0.85, sheen=0.6)
    piping = L.mat('Piping', (0.03, 0.03, 0.06), rough=0.6)
    L.box('Sunpad base', (-1.75, 6.0, 0.18), (2.0, 1.7, 0.36), M['white_hull'], bevel=0.1, coll=pad)
    L.box('Sunpad mattress', (-1.75, 6.0, 0.45), (1.9, 1.6, 0.2), cushion, bevel=0.08, coll=pad, segments=5)
    L.box('Sunpad piping', (-1.75, 5.2, 0.45), (1.9, 0.03, 0.2), piping, coll=pad)
    for dx in (-0.55, 0.55):
        L.box('Sunpad pillow', (-1.75 + dx, 6.6, 0.66), (0.8, 0.3, 0.28), cushion, bevel=0.1, coll=pad, segments=5)
    L.box('Towel', (-1.4, 5.7, 0.56), (0.7, 1.1, 0.03), L.mat('Towel', (0.04, 0.05, 0.14), rough=0.95), bevel=0.01, coll=pad)
    wx, wy = 1.95, 5.8
    L.box('Windlass plate', (wx, wy, 0.02), (0.9, 0.6, 0.04), M['steel'], bevel=0.01, coll=windlass)
    L.cylinder('Windlass drum', (wx, wy, 0.28), 0.17, 0.4, M['steel'], rot=(0, math.radians(90), 0), coll=windlass)
    L.cylinder('Windlass gypsy', (wx + 0.3, wy, 0.28), 0.12, 0.16, M['steel'], rot=(0, math.radians(90), 0), coll=windlass)
    L.box('Windlass housing', (wx - 0.15, wy, 0.18), (0.36, 0.4, 0.32), M['steel'], bevel=0.05, coll=windlass)
    chain = L.mat('Chain', (0.3, 0.3, 0.32), rough=0.35, metal=1.0)
    for k in range(10):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.05, minor_radius=0.012, location=(wx + 0.3, wy + 0.1 + k * 0.08, 0.15 - k * 0.012),
                                         rotation=(0, math.radians(90) if k % 2 else 0, 0))
        t = bpy.context.active_object
        for c in t.users_collection:
            c.objects.unlink(t)
        windlass.objects.link(t)
        t.data.materials.append(chain)

    L.area('Deck wash', (0, 3, 3.2), (0, 6, 0), (1.0, 0.85, 0.75), 30, size=(6, 2), coll=room)
    night_key(room)
    return s, room, fx, [('Bow sunpad', pad), ('Windlass', windlass)]


# =====================================================================================================
# Yacht aft deck on the bay (yacht-deck)
# =====================================================================================================

def causeway(y, x0, x1, coll, M, rng, z=7.5, lamp_every=14, violet=True):
    """The causeway: a long low bridge on piers, sodium lamps, violet under-lights and headlights."""
    conc = V.textured('Causeway concrete', (0.45, 0.42, 0.45), var=0.15, rough=0.9)
    L.box('Causeway deck', ((x0 + x1) / 2, y, z), (x1 - x0, 14, 1.4), conc, coll=coll)
    L.box('Causeway parapet', ((x0 + x1) / 2, y - 7, z + 1.1), (x1 - x0, 0.4, 0.9), conc, coll=coll)
    span = 22
    x = x0
    while x < x1:
        L.box('Causeway pier', (x, y, (z - 0.7) / 2 - 1), (2.2, 9, z + 1.2), conc, coll=coll)
        if violet:
            L.box('Underlight', (x, y - 4.6, z - 0.9), (1.6, 0.2, 0.25), L.emission('Underlight', V.MAGENTA, 12), coll=coll)
            L.spot('Underlight beam', (x, y - 5.5, z - 1.0), (x, y - 4, -2), V.MAGENTA, 900, size_deg=70, blend=1.0, coll=coll, volume=False)
        x += span
    x = x0
    while x < x1:
        L.cylinder('Causeway lamp', (x, y - 6.6, z + 4.5), 0.12, 7, M['black'], verts=8, coll=coll)
        L.box('Causeway lamp head', (x + 0.8, y - 6.6, z + 7.9), (1.6, 0.4, 0.3), M['black'], coll=coll)
        L.box('Causeway lamp lens', (x + 1.2, y - 6.6, z + 7.73), (0.6, 0.3, 0.04), L.emission('Causeway lamp', SODIUM, 25), coll=coll)
        L.point('Causeway lamp light', (x + 1.2, y - 6.6, z + 7.4), SODIUM, 2500, radius=0.3, coll=coll)
        x += lamp_every
    # Traffic: pairs of headlights (warm white) and tail lights (red), short streaks.
    for k in range(int((x1 - x0) / 9)):
        xx = rng.uniform(x0, x1)
        lane = rng.choice((-2.5, 2.5))
        col, st = ((1, 0.92, 0.8), 30) if lane < 0 else ((1, 0.05, 0.02), 18)
        L.box('Car lights', (xx, y + lane - 2.0, z + 1.1), (rng.uniform(2.0, 5.0), 0.1, 0.12), L.emission('Car light', col, st), coll=coll)


def build_deck():
    s = L.reset()
    L.WALL_H = 760
    L.camera(height=1.35, lens=32, horizon_px=500)
    rng = random.Random(21)
    V.golden_sky()
    M = common()
    room, fx = L.collection('Room'), L.collection('Haze')
    loungers, table = L.collection('Sun loungers'), L.collection('Champagne table')

    V.planks('Aft deck', -10, 10, 2.5, 9.4, 0.0, room, M['teak'], width=0.12, gap=0.008, rng=rng)
    L.box('Deck edge', (0, 9.55, 0.06), (20, 0.3, 0.12), M['white_hull'], bevel=0.04, coll=room)
    V.rail('Aft rail', -10, 10, 9.55, 0.12, room, M['steel'], glass=L.mat('Rail glass', (0.6, 0.7, 0.8), rough=0.02, transmission=0.95, ior=1.5),
           posts=2.5, height=1.0)
    L.plane('Water', (0, 150, -1.0), (700, 300), M['water'], coll=room)
    # The bay: Vice City's skyline across the water and the causeway lights low on the right.
    V.skyline(-220, 40, 300, rng, room, hmin=10, hmax=34, wmin=10, wmax=24, density=0.07, depth=14, towers=0.45, seed=9, cool=0.3)
    causeway(150, 10, 260, room, M, rng, z=6)
    # One sign: a pink neon crown on the tallest hotel tower, far off.
    L.box('Tower', (-60, 290, 29), (18, 16, 60), V.windows_mat('Tower', wall=(0.02, 0.02, 0.05), density=0.16, cols=0.8, rows=3.4, seed=2),
          coll=room)
    V.neon('Tower neon', 'VICE', (-60, 281.5, 62.5), 6.0, PINK, strength=40, tube=0.16, coll=room)
    for x, y in ((-120, 60), (30, 45)):
        motorboat('Bay boat', x, y, 18, rng, room, M['white_hull'], M['glass'], cabin_glow=AMBER, z=-0.6)

    # Furniture: two loungers on the right, a champagne table on the left.
    cushion = L.mat('Lounger cushion', (0.36, 0.36, 0.4), rough=0.85, sheen=0.6)
    for k, x in enumerate((1.75, 2.95)):
        L.box('Lounger frame', (x, 6.2, 0.18), (0.75, 2.0, 0.08), M['teak'], bevel=0.02, coll=loungers)
        for dy in (-0.85, 0.85):
            for dx in (-0.3, 0.3):
                L.box('Lounger leg', (x + dx, 6.2 + dy, 0.08), (0.05, 0.05, 0.16), M['steel'], coll=loungers)
        L.box('Lounger pad', (x, 5.95, 0.28), (0.72, 1.4, 0.12), cushion, bevel=0.05, coll=loungers, segments=4)
        back = L.box('Lounger back', (x, 6.95, 0.55), (0.72, 0.65, 0.12), cushion, bevel=0.05, coll=loungers, segments=4)
        back.rotation_euler[0] = math.radians(55)
        L.box('Lounger towel', (x, 5.8, 0.35), (0.5, 0.7, 0.02), L.mat('Navy towel', (0.02, 0.03, 0.1), rough=0.95), coll=loungers)
    tx, ty = -2.15, 5.6
    L.lathe('Table top', [(0, 0.62), (0.4, 0.62), (0.42, 0.64), (0.4, 0.66), (0, 0.66)], (tx, ty, 0), L.marble('Table marble'), coll=table)
    L.lathe('Table stem', [(0, 0), (0.28, 0), (0.28, 0.03), (0.05, 0.06), (0.04, 0.62), (0, 0.62)], (tx, ty, 0), M['steel'], coll=table)
    L.lathe('Ice bucket', [(0, 0.66), (0.1, 0.66), (0.13, 0.69), (0.14, 0.9), (0.12, 0.9), (0.11, 0.69), (0, 0.68)], (tx + 0.1, ty, 0),
            M['steel'], coll=table)
    L.lathe('Bottle', [(0, 0.7), (0.05, 0.7), (0.05, 0.92), (0.02, 0.98), (0.016, 1.06), (0, 1.07)], (tx + 0.1, ty, 0),
            L.mat('Bottle', (0.01, 0.04, 0.02), rough=0.08, coat=1), coll=table)
    for dx in (-0.2, -0.05):
        L.lathe('Flute', [(0, 0.66), (0.04, 0.66), (0.005, 0.67), (0.005, 0.78), (0.02, 0.8), (0.028, 0.9), (0.02, 0.92), (0, 0.8)],
                (tx + dx, ty - 0.1, 0), M['clear'], coll=table)
    L.point('Table candle', (tx - 0.12, ty + 0.1, 0.74), AMBER, 2.5, radius=0.02, coll=room)
    L.cylinder('Candle glass', (tx - 0.12, ty + 0.1, 0.71), 0.035, 0.09, L.emission('Candle', AMBER, 3), coll=table)

    night_key(room)
    return s, room, fx, [('Sun loungers', loungers), ('Champagne table', table)]


# =====================================================================================================
# Ocean Drive strip (landmark-beach)
# =====================================================================================================

def build_ocean():
    s = L.reset()
    L.camera(height=1.35, lens=26, horizon_px=500)
    rng = random.Random(33)
    V.golden_sky()
    M = common()
    room, fx = L.collection('Room'), L.collection('Haze')
    table, lamp = L.collection('Sidewalk table'), L.collection('Street lamp')

    # Promenade pavers in front, the curb, the road, the far sidewalk, the hotels.
    pav = V.textured('Promenade', (0.5, 0.42, 0.4), var=0.25, scale=5, rough=0.8)
    L.plane('Promenade', (0, 6.5, 0), (40, 9), pav, coll=room)
    for y in (4.0, 6.0, 8.0, 10.0):
        L.box('Paver joint', (0, y, 0.002), (40, 0.025, 0.003), L.mat('Joint', (0.02, 0.02, 0.025)), coll=room)
    L.box('Curb', (0, 11.1, 0.07), (60, 0.25, 0.14), V.textured('Curb', (0.08, 0.08, 0.09), var=0.2), coll=room)
    asphalt = V.textured('Asphalt', (0.05, 0.045, 0.05), var=0.3, scale=30, rough=0.55)
    L.plane('Road', (0, 15.0, 0), (80, 7.6), asphalt, coll=room)
    L.box('Lane line', (0, 15.0, 0.002), (80, 0.1, 0.003), L.mat('Lane', (0.25, 0.2, 0.1), rough=0.6), coll=room)
    L.box('Far curb', (0, 18.9, 0.07), (80, 0.25, 0.14), V.textured('Curb', (0.08, 0.08, 0.09), var=0.2), coll=room)
    L.plane('Far sidewalk', (0, 24.5, 0.14), (90, 11), pav, coll=room)
    for xx in range(-36, 37, 9):
        lamp_post('Far lamp', xx + 4.5, 21.0, room, room, M, height=4.2, power=650)
    # A parked convertible at the curb, dark, one taillight glint.
    car = L.mat('Car paint', V.hexc('#2FB7B0'), rough=0.15, coat=1.0)
    L.box('Car body', (-7.5, 17.6, 0.55), (4.6, 1.8, 0.6), car, bevel=0.25, coll=room, segments=5)
    L.box('Car deck', (-7.5, 17.6, 0.88), (2.6, 1.6, 0.12), car, bevel=0.06, coll=room)
    L.box('Windshield', (-6.4, 17.6, 1.05), (0.05, 1.5, 0.35), M['glass'], coll=room)
    for dx in (-1.5, 1.5):
        L.cylinder('Wheel', (-7.5 + dx, 16.75, 0.32), 0.32, 0.25, L.mat('Tyre', (0.01, 0.01, 0.01), rough=0.8),
                   rot=(math.radians(90), 0, 0), coll=room)
    # Hotels: pastel bodies gone dusky at night, one lit sign on the middle fin.
    bodies = [V.PASTELS[k] for k in ('flamingo', 'mint', 'peach', 'lilac', 'sky')]
    trims = [V.PASTELS['white'], V.PASTELS['white']]
    xs = [(-27, 13, 3), (-13.5, 12, 3), (0, 14, 3), (13.5, 12, 3), (27, 13, 3)]
    for k, (x, w, fl) in enumerate(xs):
        V.deco_hotel(f'Hotel {k}', x, 30.0, w, fl, room, bodies[k], V.textured(f'Trim {k}', trims[k % 2], var=0.1, rough=0.8), rng, fin=(-w * 0.22 if k == 2 else None),
                     lit=rng.uniform(0.12, 0.22), seed=k * 7, round_corner=k in (1, 3), floor_h=3.0)
        # A low warm wash up each facade, so the deco lines read without lighting the whole sky.
        for dx in (-w * 0.3, w * 0.3):
            L.spot(f'Facade wash {k}', (x + dx, 27.5, 0.3), (x + dx, 30.0, 9.0), (1.0, 0.68, 0.45), 300, size_deg=55, blend=0.8, coll=room,
                   volume=False)
        # Porch lights: a warm glow under each canopy.
        L.area(f'Porch {k}', (x, 29.2, 1.45), (x, 29.0, 0), (1.0, 0.65, 0.4), 160, size=(w * 0.8, 1.0), coll=room)
    fx_ = -14 * 0.22
    V.neon('Hotel neon', 'DORADO', (fx_, 29.25, 6.6), 1.0, PINK, strength=28, vertical=True, tube=0.035, coll=room)
    # More signs switching on down the strip: warm red, amber and magenta.
    V.neon('Belmar neon', 'BELMAR', (-27, 29.3, 10.4), 1.1, (1.0, 0.12, 0.08), strength=22, tube=0.035, coll=room)
    V.neon('Cafe neon', 'Café Luna', (13.5, 29.3, 2.4), 0.7, (1.0, 0.55, 0.15), strength=20, tube=0.025, coll=room)
    V.neon('Tides neon', 'TIDES', (27, 29.3, 10.4), 1.1, (1.0, 0.2, 0.6), strength=22, tube=0.035, coll=room)
    L.area('Hotel neon spill', (fx_, 28.2, 6.6), (fx_, 20, 0), PINK, 900, size=(1.0, 6), coll=room)
    # Palms on the far sidewalk and in front of the hotels, behind the cast.
    for k, x in enumerate((-20, -7, 6.5, 19.5)):
        V.palm(f'Palm {k}', (x, 23.0, 0.14), rng.uniform(6.5, 7.5), rng, room, M['trunk'], M['frond'], lean=(rng.uniform(-0.06, 0.06), 0))
    V.skyline(-200, 200, 160, rng, room, hmin=10, hmax=30, wmin=10, wmax=20, density=0.05, depth=12, towers=0.3, seed=13)

    # Furniture: a café table on the left, a deco street lamp on the right.
    iron = M['black']
    tx, ty = -1.85, 4.6
    L.lathe('Cafe table top', [(0, 0.72), (0.35, 0.72), (0.36, 0.74), (0.35, 0.76), (0, 0.76)], (tx, ty, 0), L.marble('Cafe marble',
            base=(0.12, 0.11, 0.12), vein=(0.2, 0.19, 0.2)), coll=table)
    L.lathe('Cafe table stem', [(0, 0), (0.25, 0), (0.25, 0.02), (0.04, 0.05), (0.03, 0.72), (0, 0.72)], (tx, ty, 0), iron, coll=table)
    for dx, flip in ((-0.6, 1), (0.55, -1)):
        cx = tx + dx
        L.box('Chair seat', (cx, ty, 0.45), (0.42, 0.42, 0.04), iron, bevel=0.01, coll=table)
        for ddx in (-0.18, 0.18):
            for ddy in (-0.18, 0.18):
                L.cylinder('Chair leg', (cx + ddx, ty + ddy, 0.22), 0.012, 0.45, iron, verts=6, coll=table)
        L.box('Chair back', (cx - flip * 0.2, ty, 0.72), (0.03, 0.42, 0.5), iron, coll=table)
    L.lathe('Glass', [(0, 0.76), (0.03, 0.76), (0.04, 0.88), (0, 0.88)], (tx + 0.1, ty - 0.05, 0), M['clear'], coll=table)
    L.cylinder('Candle', (tx - 0.1, ty, 0.79), 0.03, 0.06, L.emission('Candle', AMBER, 3), coll=table)
    L.point('Candle light', (tx - 0.1, ty - 0.05, 0.85), AMBER, 3, radius=0.02, coll=room)
    lamp_post('Street lamp', 1.95, 5.0, lamp, room, M, height=3.9, power=240)

    night_key(room)
    return s, room, fx, [('Sidewalk table', table), ('Street lamp', lamp)]


# =====================================================================================================
# Art Deco beach hotel room (hotel)
# =====================================================================================================

def build_hotel():
    s = L.reset()
    L.camera(height=1.35, lens=30, horizon_px=500)
    rng = random.Random(44)
    V.golden_sky()
    M = common()
    room, fx = L.collection('Room'), L.collection('Haze')
    side, chair, bed = L.collection('Side table'), L.collection('Lounge chair'), L.collection('Bed')

    BW = 8.6  # back wall
    plaster = V.textured('Plaster', (0.3, 0.25, 0.27), var=0.12, scale=3, rough=0.92)
    terrazzo = V.textured('Terrazzo', (0.3, 0.26, 0.25), var=0.5, scale=60, rough=0.35)
    brass = L.mat('Brass', (0.85, 0.6, 0.3), rough=0.25, metal=1.0)
    L.plane('Floor', (0, 5, 0), (16, 10), terrazzo, coll=room)
    for x in (-4.5, 4.5):
        L.box('Floor inlay', (x, 5, 0.002), (0.025, 10, 0.003), brass, coll=room)
    L.box('Floor inlay', (0, 3.2, 0.002), (9, 0.025, 0.003), brass, coll=room)
    # Back wall with a ribbon window on the left (the sea at night outside) and a deco frieze.
    L.box('Wall right', (3.2, BW + 0.15, 1.8), (9.2, 0.3, 3.6), plaster, coll=room)
    L.box('Wall left low', (-5.5, BW + 0.15, 0.45), (5.0, 0.3, 0.9), plaster, coll=room)
    L.box('Wall left high', (-5.5, BW + 0.15, 3.25), (5.0, 0.3, 0.7), plaster, coll=room)
    L.box('Wall end', (-8.3, BW + 0.15, 1.8), (0.8, 0.3, 3.6), plaster, coll=room)
    L.box('Ceiling', (0, 5, 3.6), (18, 10, 0.1), plaster, coll=room)
    for z in (2.95, 3.05, 3.15):
        L.box('Frieze line', (0, BW - 0.01, z), (16, 0.02, 0.025), brass, coll=room)
    for x in (-3.0, -8.0):
        L.box('Mullion', (x, BW + 0.1, 1.75), (0.08, 0.1, 2.0), brass, coll=room)
    L.box('Mullion mid', (-5.5, BW + 0.1, 1.75), (0.05, 0.08, 2.0), brass, coll=room)
    L.box('Window sill', (-5.5, BW - 0.05, 0.9), (5.1, 0.25, 0.05), L.marble('Sill marble', base=(0.1, 0.09, 0.1)), coll=room)
    # Outside: balcony rail, the beach and sea, and the hotel's own vertical sign glowing just outside.
    L.plane('Sea', (0, 150, -12), (600, 300), M['water'], coll=room)
    L.plane('Beach', (0, 30, -11.9), (200, 30), V.textured('Night sand', (0.04, 0.035, 0.04), var=0.25), coll=room)
    V.rail('Balcony', -9, -2, BW + 1.2, 0.0, room, M['black'], posts=0.9, height=1.0, wires=0)
    for k in range(18):
        L.cylinder('Baluster', (-8.8 + k * 0.38, BW + 1.2, 0.5), 0.012, 1.0, M['black'], verts=6, coll=room)
    V.neon('Hotel neon', 'DORADO', (-4.8, BW + 2.4, 2.25), 0.5, PINK, strength=30, vertical=True, tube=0.02, coll=room)
    L.box('Sign fin', (-4.8, BW + 2.6, 2.25), (0.5, 0.1, 4.2), M['black'], coll=room)
    L.area('Neon in', (-4.6, BW + 1.8, 1.8), (-2, 4, 0.5), PINK, 150, size=(1.0, 2.5), coll=room)
    L.area('Sunset in', (-5.5, BW + 3.0, 1.8), (1.5, 3.0, 0.0), (1.0, 0.55, 0.35), 2500, size=(5.0, 1.8), coll=room)
    # Curtains at the window's ends
    curtain = L.mat('Curtain', (0.09, 0.04, 0.07), rough=0.95, sheen=0.5)
    for x in (-8.15, -2.75):
        for k in range(6):
            L.cylinder('Curtain fold', (x + (k - 2.5) * 0.09, BW - 0.15, 1.75), 0.07, 3.4, curtain, verts=12, coll=room)
    # Sconces either side of the bed.
    for x in (0.75, 4.35):
        L.box('Sconce', (x, BW - 0.06, 2.0), (0.14, 0.1, 0.42), L.emission('Sconce', (1.0, 0.7, 0.42), 5), bevel=0.04, coll=room)
        L.point('Sconce light', (x, BW - 0.3, 2.0), AMBER, 120, radius=0.15, coll=room)

    # Bed (right): a rounded deco headboard, crisp sheets, a teal throw.
    bx, by = 2.55, 7.4
    L.box('Headboard', (bx, by + 1.05, 0.85), (2.4, 0.12, 1.3), L.channel_velvet('Headboard velvet', (0.1, 0.04, 0.08), width=0.2), bevel=0.06,
          coll=bed)
    L.cylinder('Headboard crown', (bx, by + 1.05, 1.5), 1.2, 0.12, L.channel_velvet('Headboard velvet 2', (0.1, 0.04, 0.08), width=0.2),
               rot=(math.radians(90), 0, 0), coll=bed)
    L.box('Bed base', (bx, by, 0.2), (2.2, 2.1, 0.36), L.mat('Bed base', (0.03, 0.02, 0.025), rough=0.4, coat=0.5), bevel=0.04, coll=bed)
    L.box('Mattress', (bx, by, 0.5), (2.1, 2.0, 0.26), L.mat('Sheets', (0.36, 0.35, 0.36), rough=0.9), bevel=0.06, coll=bed, segments=4)
    L.box('Throw', (bx, by - 0.65, 0.65), (2.16, 0.7, 0.05), L.mat('Throw', (0.02, 0.06, 0.07), rough=0.9, sheen=0.5), bevel=0.02, coll=bed)
    for dx in (-0.5, 0.5):
        L.box('Pillow', (bx + dx, by + 0.75, 0.78), (0.8, 0.28, 0.3), L.mat('Pillow', (0.38, 0.37, 0.38), rough=0.9), bevel=0.1, coll=bed,
              segments=5)
    # Lounge chair (left of centre): a curved club chair.
    cx, cy = -1.65, 4.9
    vel = L.mat('Chair velvet', (0.02, 0.05, 0.06), rough=0.7, sheen=1.0)
    L.box('Chair seat', (cx, cy, 0.38), (0.9, 0.8, 0.26), vel, bevel=0.1, coll=chair, segments=5)
    L.box('Chair back', (cx, cy + 0.36, 0.72), (0.9, 0.18, 0.6), vel, bevel=0.08, coll=chair, segments=5)
    for dx in (-0.45, 0.45):
        L.cylinder('Chair arm', (cx + dx, cy, 0.55), 0.1, 0.8, vel, rot=(math.radians(90), 0, 0), coll=chair)
    for dx in (-0.35, 0.35):
        L.cylinder('Chair foot', (cx + dx, cy - 0.3, 0.14), 0.025, 0.28, brass, verts=8, coll=chair)
    # Side table (front centre-left): a round brass-ringed table with a lamp, the money on it.
    tx, ty = -0.46, 4.6
    L.lathe('Side table top', [(0, 0.5), (0.32, 0.5), (0.33, 0.52), (0.32, 0.54), (0, 0.54)], (tx, ty, 0), L.marble('Side marble',
            base=(0.02, 0.018, 0.02)), coll=side)
    L.lathe('Side table base', [(0, 0), (0.22, 0), (0.22, 0.02), (0.05, 0.04), (0.04, 0.5), (0, 0.5)], (tx, ty, 0), brass, coll=side)
    L.box('Cash stack', (tx + 0.1, ty - 0.05, 0.57), (0.16, 0.07, 0.05), L.mat('Bills', (0.12, 0.17, 0.1), rough=0.8), coll=side)
    L.box('Cash band', (tx + 0.1, ty - 0.05, 0.57), (0.03, 0.072, 0.052), L.mat('Band', (0.5, 0.35, 0.1), rough=0.6), coll=side)
    L.lathe('Ashtray', [(0, 0.54), (0.07, 0.54), (0.08, 0.57), (0.06, 0.57), (0.05, 0.55), (0, 0.55)], (tx - 0.12, ty + 0.05, 0), M['clear'],
            coll=side)

    L.area('Room fill', (0, 2, 3.4), (0, 6, 0), V.LAVENDER, 200, size=(8, 4), coll=room)
    L.area('Lamp key', (-2.5, 3.0, 2.2), (1, 7, 0.6), (1.0, 0.7, 0.5), 220, size=(1.5, 1.5), coll=room)
    L.box('Cove light', (1.5, BW - 0.2, 3.5), (8.5, 0.05, 0.03), L.emission('Cove', (1.0, 0.72, 0.5), 6), coll=room)
    L.area('Cove wash', (1.5, BW - 0.4, 3.45), (1.5, BW - 0.3, 0), (1.0, 0.7, 0.5), 260, size=(8.5, 0.3), coll=room)
    return s, room, fx, [('Side table', side), ('Lounge chair', chair), ('Bed', bed)]


# =====================================================================================================
# Star Island: pool terrace (home-pool) and beach facing the causeway (home-beach)
# =====================================================================================================

def build_pool():
    s = L.reset()
    L.camera(height=1.35, lens=32, horizon_px=500)
    rng = random.Random(55)
    V.day_sky()
    M = common()
    room, fx = L.collection('Room'), L.collection('Haze')
    loungers, palms = L.collection('Pool loungers'), L.collection('Pool palms')

    trav = V.textured('Travertine', (0.62, 0.55, 0.46), var=0.18, scale=4, rough=0.6)
    L.plane('Terrace', (0, 5.8, 0), (40, 7.6), trav, coll=room)
    for x in range(-20, 21, 1):
        L.box('Tile joint', (x * 0.9, 5.8, 0.001), (0.01, 7.6, 0.002), L.mat('Joint', (0.03, 0.03, 0.03)), coll=room)
    # The infinity pool: lit cyan from below (the one active thing), its far edge spilling into the bay.
    pool_y0, pool_y1 = 9.6, 15.0
    L.box('Coping', (0, pool_y0 - 0.15, 0.03), (40, 0.3, 0.06), trav, coll=room)
    pw = L.mat('Pool water', V.TURQUOISE, rough=0.02, transmission=0.0, coat=0.0)
    n, l, p = L.nodes(pw)
    p.inputs['Emission Color'].default_value = (*CYAN, 1)
    p.inputs['Emission Strength'].default_value = 0.0
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.5; nz.inputs['Detail'].default_value = 4
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.15
    l.new(nz.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
    L.plane('Pool', (0, (pool_y0 + pool_y1) / 2, -0.04), (40, pool_y1 - pool_y0), pw, coll=room)
    L.box('Pool wall', (0, pool_y1 + 0.1, -0.15), (40, 0.2, 0.3), L.mat('Pool edge', (0.02, 0.06, 0.08), rough=0.3), coll=room)
    for x in ():
        L.area('Pool light', (x, (pool_y0 + pool_y1) / 2, -0.3), (x, (pool_y0 + pool_y1) / 2, 2), CYAN, 140, size=(4, 3), coll=room)
    L.plane('Bay', (0, 150, -2.5), (700, 300), M['water'], coll=room)
    # Across the bay: downtown Vice City, warm windows; a sea wall with lamps closer in.
    V.skyline(-220, 220, 320, rng, room, hmin=12, hmax=38, wmin=10, wmax=26, density=0.08, depth=16, towers=0.5, seed=17, cool=0.3)
    V.skyline(-260, 260, 170, rng, room, hmin=3, hmax=8, wmin=8, wmax=20, density=0.05, depth=8, towers=0.1, seed=19)
    # Hedges at the far ends and garden lights (amber).
    hedge = V.textured('Hedge', (0.04, 0.12, 0.05), var=0.5, scale=12, rough=0.95, bump=0.6)
    for x in (-11.5, 11.5):
        L.box('Hedge', (x, 12.5, 0.7), (4.0, 6, 1.4), hedge, bevel=0.3, coll=room)
    for x in (-6.5, -2.0, 2.5, 7.0):
        L.cylinder('Bollard', (x, 9.2, 0.25), 0.06, 0.5, M['black'], verts=12, coll=room)
        L.box('Bollard lens', (x, 9.14, 0.42), (0.08, 0.02, 0.06), L.emission('Bollard', AMBER, 8), coll=room)
        L.point('Bollard light', (x, 9.0, 0.4), AMBER, 5, radius=0.05, coll=room)

    # Furniture: loungers along the front, two palms framing the view.
    cushion = L.mat('Lounger cushion', (0.38, 0.38, 0.42), rough=0.85, sheen=0.6)
    for x, flip in ((-3.6, 1), (-2.4, 1), (2.6, -1), (3.8, -1)):
        y = 5.6
        L.box('Lounger frame', (x, y, 0.2), (0.75, 2.0, 0.08), M['teak'], bevel=0.02, coll=loungers)
        L.box('Lounger pad', (x, y - 0.2, 0.3), (0.72, 1.4, 0.12), cushion, bevel=0.05, coll=loungers, segments=4)
        back = L.box('Lounger back', (x, y + 0.75, 0.55), (0.72, 0.65, 0.12), cushion, bevel=0.05, coll=loungers, segments=4)
        back.rotation_euler[0] = math.radians(55)
        for dy in (-0.85, 0.85):
            for dx in (-0.3, 0.3):
                L.box('Lounger leg', (x + dx, y + dy, 0.08), (0.05, 0.05, 0.16), M['steel'], coll=loungers)
    L.box('Towel', (-2.4, 5.3, 0.37), (0.55, 0.8, 0.03), L.mat('Towel', (0.03, 0.05, 0.12), rough=0.95), coll=loungers)
    for x, h, ln in ((-4.6, 4.6, (-0.1, 0.0)), (4.7, 5.1, (0.1, 0.0))):
        V.palm('Palm', (x, 12.5, 0), h, rng, palms, M['trunk'], M['frond'], lean=ln)
        L.spot('Palm uplight', (x - 0.6 * (1 if x > 0 else -1), 11.5, 0.1), (x, 12.5, h), AMBER, 280, size_deg=25, blend=0.6, coll=room,
               volume=False)

    night_key(room)
    return s, room, fx, [('Pool loungers', loungers), ('Pool palms', palms)]


def build_beach():
    s = L.reset()
    L.camera(height=1.35, lens=32, horizon_px=500)
    rng = random.Random(66)
    V.golden_sky()
    M = common()
    room, fx = L.collection('Room'), L.collection('Haze')
    fire, daybed = L.collection('Bonfire'), L.collection('Beach daybed')

    sand = V.textured('Sand', (0.62, 0.5, 0.4), var=0.25, scale=25, rough=0.95, bump=0.15)
    L.plane('Sand', (0, 7.5, 0), (40, 11), sand, coll=room)
    wet = L.mat('Wet sand', (0.25, 0.18, 0.15), rough=0.15)
    L.plane('Wet sand', (0, 13.5, -0.02), (60, 2.0), wet, coll=room)
    L.plane('Bay', (0, 150, -0.08), (700, 280), M['water'], coll=room)
    # The causeway across the water: the subject of this room. Downtown rises behind it.
    causeway(70, -160, 160, room, M, rng, z=6.5, lamp_every=12)
    V.skyline(-260, 260, 300, rng, room, hmin=10, hmax=36, wmin=10, wmax=26, density=0.07, depth=16, towers=0.5, seed=23, cool=0.3)
    # A dock post line and a moored tender, close in on the right.
    for k in range(4):
        L.cylinder('Post', (6.5 + k * 1.6, 14.5 + k * 0.4, 0.4), 0.09, 1.2, M['old_wood'], verts=12, coll=room)
    motorboat('Tender', 9.5, 17.5, 7, rng, room, M['white_hull'], M['glass'], z=-0.15)

    # Furniture: a copper fire bowl (amber) right of centre, a daybed on the left.
    copper = L.mat('Copper', (0.35, 0.15, 0.08), rough=0.35, metal=1.0)
    fx0, fy0 = 1.95, 6.0
    L.lathe('Fire bowl', [(0, 0.3), (0.5, 0.48), (0.55, 0.5), (0.52, 0.52), (0.46, 0.5), (0, 0.33)], (fx0, fy0, 0), copper, coll=fire)
    L.lathe('Fire stand', [(0, 0), (0.25, 0), (0.25, 0.02), (0.1, 0.05), (0.08, 0.32), (0, 0.32)], (fx0, fy0, 0), M['black'], coll=fire)
    flame = L.emission('Flame', (1.0, 0.32, 0.05), 7)
    core = L.emission('Flame core', (1.0, 0.55, 0.15), 10)
    for k in range(9):
        a = k / 9 * 2 * math.pi
        r = 0.18 + 0.08 * (k % 2)
        h = rng.uniform(0.35, 0.6)
        V.mesh_from('Flame', [(fx0 + r * math.cos(a) - 0.06, fy0 + r * math.sin(a) * 0.5, 0.5), (fx0 + r * math.cos(a) + 0.06, fy0 + r * math.sin(a) * 0.5, 0.5),
                              (fx0 + r * 0.6 * math.cos(a) + rng.uniform(-0.05, 0.05), fy0 + r * math.sin(a) * 0.3, 0.5 + h)],
                    [(0, 1, 2)], flame if k % 3 else core, fire)
    L.point('Fire light', (fx0, fy0 - 0.2, 0.8), (1.0, 0.5, 0.18), 160, radius=0.3, coll=room)
    for k in range(6):
        a = k / 6 * 2 * math.pi
        L.box('Ember log', (fx0 + 0.2 * math.cos(a), fy0 + 0.2 * math.sin(a), 0.5), (0.36, 0.06, 0.06), L.mat('Charred', (0.01, 0.008, 0.006), rough=0.9,
              emit=(1, 0.3, 0.05), strength=1.5), coll=fire).rotation_euler[2] = a
    dx0, dy0 = -1.85, 5.6
    cushion = L.mat('Daybed cushion', (0.34, 0.33, 0.35), rough=0.9, sheen=0.5)
    L.box('Daybed base', (dx0, dy0, 0.2), (2.2, 1.5, 0.4), M['teak'], bevel=0.04, coll=daybed)
    L.box('Daybed cushion', (dx0, dy0, 0.48), (2.1, 1.4, 0.18), cushion, bevel=0.07, coll=daybed, segments=5)
    for ddx in (-0.6, 0.0, 0.6):
        L.box('Daybed pillow', (dx0 + ddx, dy0 + 0.55, 0.7), (0.5, 0.2, 0.36), L.mat('Pillow navy', (0.02, 0.03, 0.09), rough=0.9), bevel=0.08,
              coll=daybed, segments=5)
    L.box('Daybed throw', (dx0 + 0.5, dy0 - 0.2, 0.585), (0.8, 1.0, 0.03), L.mat('Throw', (0.12, 0.08, 0.05), rough=0.95), coll=daybed)

    night_key(room)
    return s, room, fx, [('Bonfire', fire), ('Beach daybed', daybed)]


BUILDS = {
    'landmark-pier': build_pier,
    'yacht-bow': build_bow,
    'yacht-deck': build_deck,
    'landmark-beach': build_ocean,
    'hotel': build_hotel,
    'home-pool': build_pool,
    'home-beach': build_beach,
}

if __name__ == '__main__':
    which = sys.argv[1]
    export(which, *BUILDS[which](), samples=int(os.environ.get('SAMPLES', '128')))
