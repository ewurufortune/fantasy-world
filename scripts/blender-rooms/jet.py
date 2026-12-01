"""Skylark, the private jet: the cabin with leather club seats, oval windows over the clouds and the lounge screen."""
import math, os, sys, random
sys.path.insert(0, os.path.dirname(__file__))
from roomkit import *

CAM_H, HORIZON, LENS = 1.4, 440, 30


def club_seat(name, x, y, leather, wood, facing_right=True):
    """A wide leather club seat seen side-on (in profile), facing left or right."""
    s = 1 if facing_right else -1
    objs = []
    objs.append(box(name + ' plinth', (0.62, 0.62, 0.22), (x, y, 0), wood, bev=0.02))
    objs.append(box(name + ' seat', (0.66, 0.66, 0.2), (x + 0.02 * s, y, 0.22), leather, bev=0.07))
    objs.append(box(name + ' back', (0.2, 0.66, 0.78), (x - 0.3 * s, y, 0.36), leather, rot=(0, -8 * s, 0), bev=0.08))
    objs.append(box(name + ' headrest', (0.16, 0.5, 0.2), (x - 0.36 * s, y, 1.12), leather, rot=(0, -8 * s, 0), bev=0.07))
    objs.append(box(name + ' arm', (0.66, 0.14, 0.2), (x, y - 0.33, 0.4), leather, bev=0.06))
    objs.append(box(name + ' arm wood', (0.5, 0.15, 0.03), (x + 0.04 * s, y - 0.33, 0.6), wood, bev=0.01))
    return objs


def build_jet():
    reset(samples=128, exposure=-1.25)
    world_sky(sun_elevation=18, sun_rotation=-40, strength=0.3)
    camera(CAM_H, HORIZON, LENS)
    back = 5.9
    room = Room('jet-cabin', round(px((0, back, 0))[1]))
    cream = mat_textured('cabin-lining', '#e6d9c2', '#dccdb3', scale=10, rough=0.6, bump=0.04, sheen=0.3)
    wood = mat_wood('jet-wood', '#6b3f22', '#3d2111', 9, rough=0.15, coat=1.0, axis='X', distortion=2)
    carpet = mat_textured('jet-carpet', '#8c8376', '#7a7164', scale=80, rough=0.95, bump=0.3, sheen=0.4)
    leather = mat_textured('jet-leather', '#e9dcc4', '#d6c6a8', scale=16, rough=0.42, bump=0.06, sheen=0.2, coat=0.15)
    gold = mat_plain('jet-gold', '#c8a45a', metal=1, rough=0.2)
    plane('Floor', (12, back + 1), (0, (back - 1) / 2, 0), carpet)
    room.floor_catcher(bpy.data.objects['Floor'])
    # far cabin wall curving into the ceiling
    wall = box('Cabin wall', (14, 0.25, 1.75), (0, back + 0.12, 0), cream)
    dado = box('Dado', (14, 0.1, 0.62), (0, back - 0.02, 0), wood, bev=0.01)
    box('Dado cap', (14, 0.14, 0.035), (0, back - 0.03, 0.62), gold, bev=0.006)
    # the curve: a ring of thin panels from the wall top over to the ceiling
    for k in range(10):
        a = math.radians(k * 9)
        z = 1.75 + math.sin(a) * 0.55
        y = back - (1 - math.cos(a)) * 0.55
        box(f'Curve {k}', (14, 0.1, 0.1), (0, y + 0.05, z), cream, rot=(-k * 9, 0, 0))
    plane('Ceiling', (14, back), (0, back / 2 - 0.5, 2.3), cream, rot=(180, 0, 0))
    box('Ceiling LED', (14, 0.03, 0.02), (0, back - 0.62, 2.25), mat_emit('jet-led', '#ffe0b4', 14))
    # oval windows: cut holes and frame them, clouds and sky behind
    cutters = []
    xs = [-1.65, -0.55, 0.55, 1.65, 2.75, 3.85]
    for i, x in enumerate(xs):
        c = cyl(f'Window cut {i}', 0.17, 0.8, (x, back + 0.5, 1.18), None, rot=(90, 0, 0), verts=48)
        c.scale = (1, 1.45, 1)
        boolean_cut(wall, c)
        fr = cyl(f'Window frame {i}', 0.215, 0.05, (x, back - 0.0, 1.18), mat_plain('frame', '#f4efe4', rough=0.4), rot=(90, 0, 0), verts=48)
        fr.scale = (1, 1.4, 1)
        inner = cyl(f'Window recess {i}', 0.18, 0.06, (x, back + 0.005, 1.18), mat_plain('recess', '#d9d1c1', rough=0.5), rot=(90, 0, 0), verts=48)
        inner.scale = (1, 1.45, 1)
        boolean_cut(fr, c)
        boolean_cut(inner, c)
        shade = box(f'Shade {i}', (0.3, 0.02, 0.14), (x, back + 0.05, 1.36), mat_plain('shade', '#e7decd', rough=0.6))
    # outside: cloud deck below, sky above, sun
    clouds = mat_textured('cloud', '#ffffff', '#d8dfe8', scale=0.08, rough=1, bump=0.6, contrast=(0.35, 0.75))
    random.seed(11)
    for k in range(110):
        y = random.uniform(150, 1400)
        sphere(f'Cloud {k}', random.uniform(0.06, 0.14) * y, (random.uniform(-0.9, 0.9) * y, y, -0.06 * y + random.uniform(-0.02, 0.01) * y), clouds, scale=(1.8, 1.0, 0.4))
    plane('Cloud floor', (6000, 6000), (0, 2500, -95), mat_textured('cloud-floor', '#f4f6f9', '#cbd5e2', scale=0.01, rough=1, bump=0.2))
    sun_light('Sun', (-60, 0, 150), 3.5, (1.0, 0.93, 0.82), 1.0)
    # lounge screen on the left bulkhead and a credenza on the right
    box('Bulkhead', (1.7, 0.3, 2.3), (-3.15, back - 0.25, 0), wood, bev=0.01)
    box('Screen bezel', (1.25, 0.04, 0.72), (-3.0, back - 0.42, 1.05), mat_plain('bezel', '#111214', rough=0.2))
    box('Screen', (1.18, 0.01, 0.66), (-3.0, back - 0.445, 1.08), mat_emit('screen-pic', '#3a6fb0', 1.4))
    # moving-map look: a pale arc and a plane dot
    for k in range(12):
        a = math.radians(25 + k * 11.5)
        box(f'Route {k}', (0.08, 0.005, 0.01), (-3.0 + math.cos(a) * 0.4, back - 0.452, 1.2 + math.sin(a) * 0.2 + 0.18), mat_emit('route', '#e8f2ff', 3), rot=(0, -math.degrees(a) + 90, 0))
    sphere('Plane dot', 0.025, (-3.0 + 0.1, back - 0.455, 1.42), mat_emit('dot', '#ffcf5a', 6))
    box('Credenza', (1.5, 0.45, 0.62), (4.1, back - 0.35, 0), wood, bev=0.01)
    box('Credenza top', (1.55, 0.5, 0.03), (4.1, back - 0.35, 0.62), mat_marble('jet-marble', '#f1ece4', '#a3998a'), bev=0.008)
    cyl('Vase', 0.07, 0.24, (3.7, back - 0.35, 0.65), mat_plain('vase', '#1d2a3a', rough=0.15, coat=1), r2=0.05)
    for k in range(5):
        sphere(f'Rose {k}', 0.035, (3.68 + 0.02 * k, back - 0.36, 0.95 + 0.02 * (k % 2)), mat_plain('rose', '#d9435a', rough=0.5))
    cyl('Champagne', 0.04, 0.3, (4.4, back - 0.35, 0.65), mat_plain('champ-bottle', '#173a24', rough=0.08, coat=1), r2=0.035)
    for k in range(2):
        cyl(f'Flute {k}', 0.028, 0.2, (4.6 + k * 0.1, back - 0.38, 0.65), mat_glass('jet-flute', '#fff8e0', 0.0), r2=0.034)
    # ceiling reading lights
    for x in (-3, -1, 1, 3):
        cyl(f'Reading light {x}', 0.04, 0.01, (x, 3.6, 2.295), mat_emit('reading', '#ffe6c4', 25))
        spot_light(f'Reading beam {x}', (x, 3.6, 2.28), 35, (1, 0.87, 0.7), 55, 0.8, radius=0.04)
    area_light('Fill', (0, 1.0, 2.1), (4, 1), 80, (1.0, 0.94, 0.88), rot=(-75, 0, 0))
    area_light('Window bounce', (0, back - 0.6, 1.2), (8, 0.6), 50, (0.92, 0.95, 1.0), rot=(90, 0, 0))

    # ---- props: club seats with a table (left) and a facing pair (right)
    left = []
    left += club_seat('Seat L1', -3.55, 4.9, leather, wood, facing_right=True)
    left += club_seat('Seat L2', -1.85, 4.9, leather, wood, facing_right=False)
    left.append(box('Table top', (0.85, 0.6, 0.03), (-2.7, 4.85, 0.68), wood, bev=0.012))
    left.append(cyl('Table post', 0.04, 0.68, (-2.7, 4.85, 0), gold))
    left.append(cyl('Table foot', 0.2, 0.02, (-2.7, 4.85, 0), gold))
    left.append(box('Notebook', (0.22, 0.28, 0.015), (-2.85, 4.8, 0.71), mat_plain('jet-notebook', '#2a2a2e', rough=0.5), rot=(0, 0, 10), bev=0.004))
    left.append(cyl('Pen', 0.005, 0.14, (-2.7, 4.75, 0.722), gold, rot=(0, 90, 30)))
    left.append(cyl('Coffee cup', 0.04, 0.07, (-2.5, 4.9, 0.71), mat_plain('cup-white', '#f6f4ef', rough=0.2, coat=0.6)))
    room.prop('Club seats left', left)
    right = []
    right += club_seat('Seat R1', 2.0, 4.9, leather, wood, facing_right=True)
    right += club_seat('Seat R2', 3.7, 4.9, leather, wood, facing_right=False)
    right.append(box('Side table top', (0.85, 0.6, 0.03), (2.85, 4.85, 0.68), wood, bev=0.012))
    right.append(cyl('Side table post', 0.04, 0.68, (2.85, 4.85, 0), gold))
    right.append(cyl('Side table foot', 0.2, 0.02, (2.85, 4.85, 0), gold))
    right.append(box('Laptop', (0.32, 0.22, 0.015), (2.85, 4.85, 0.71), mat_plain('jet-laptop', '#c4c7ca', metal=0.8, rough=0.3), bev=0.004))
    right.append(box('Laptop lid', (0.32, 0.012, 0.21), (2.85, 4.97, 0.72), mat_plain('jet-laptop', '#c4c7ca', metal=0.8, rough=0.3), rot=(-15, 0, 0), bev=0.004))
    room.prop('Club seats right', right)
    return room


if __name__ == '__main__':
    r = build_jet(); r.render(); r.export(bloom=0.3)
