"""São Paulo's places in Streamer Life, built and rendered in Blender in the Classic rooms' layer format (a Wall and a
Floor layer plus transparent prop layers the characters stand in front of). Every place on the São Paulo map has its
own set, ids sl-sp-<place>; nothing is shared with Miami's or Vice City's rooms.

    /tmp/bpyenv/bin/python scripts/stream-cities/sl_saopaulo/rooms.py -- [paulista masp ...] [--quick]
    node scripts/stream-cities/sl_saopaulo/emit.mjs        # writes src/classic/cities/sl_saopaulo-rooms.ts

Needs the `bpy` wheel (Blender 5.x) with Pillow and numpy. Each scene writes assets/scene/locations/sl-sp-<id>/ and a
preview to outputs/going-live/. The people in the rooms are São Paulo's own Rive characters
(assets/city/sl_saopaulo/people, from scripts/build-stream-people.mjs), stood in after the render.

Look: real São Paulo, bright subtropical daylight on concrete, glass and green; at night lit by what's in the room.
Every place's name appears in its room exactly as the map pin says it.
"""
import math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'blender-going-live'))
import scenes as S                    # noqa: E402  (Going Live's kit: people, panels, banners, LED strips, grading)
from scenes import *                  # noqa: F401,F403,E402
import streetkit, roomkit             # noqa: E402
import bpy                            # noqa: E402

S.NPC_POSES = os.path.join(roomkit.ROOT, 'assets', 'city', 'sl_saopaulo', 'people')
PURPLE, KICK, SP_YELLOW, SP_GREEN, MASP_RED = '#9146FF', '#53FC18', '#FFCC29', '#1F9A57', '#D2232A'
STREAMERS = ['gaules', 'casimiro', 'alanzoka', 'cellbit', 'felipe-neto', 'lari-tavares', 'thiago-brasa']
LOCALS = ['bia-mota', 'rafa-kenji', 'juninho-moto', 'duda-grafite', 'leo-nascimento', 'camila-rocha', 'gabi-luz',
          'dona-cida', 'seu-antonio', 'katia-samba', 'wellington', 'marina-sato', 'caio-pixel', 'nobru']
EVERYONE = STREAMERS + LOCALS + ['juninho-varzea', 'paulinha-lima', 'diego-kart', 'carol-antunes', 'fernanda-reis',
                                 'gustavo-lemos', 'patricia-moura']


# ----------------------------------------------------------------------------------------------- shared pieces
def ground(FY, mat, depth=30):
    return plane('Floor', (70, depth), (0, FY - depth / 2 + 4, 0), mat)


def sign_board(name, text_, loc, w, h, bg, fg='#ffffff', sub=None, sub_fg=None, glow=0.5, border=None):
    """A painted or lit board facing the camera, its bottom centre at loc."""
    return panel(name, (w, h), loc, banner('sp-' + roomkit.slug(name), text_, int(w * 400), int(h * 400), bg=bg, fg=fg,
                                         sub=sub, sub_fg=sub_fg, border=border), glow=glow, rough=0.5)


def crowd(rnd, n, xs, ys, pool=EVERYONE, hmin=1.62, hmax=1.84, behind=None, z=0.0):
    for _ in range(n):
        cutout(rnd.choice(pool), rnd.uniform(*xs), rnd.uniform(*ys), h=rnd.uniform(hmin, hmax), pose=rnd.choice(('hip', 'hips')),
               flip=rnd.random() < .5, behind=behind, z=z)


def tree(name, x, y, h=6.0, r=2.2, seed=1, color=None, flowers=None):
    """A broadleaf street tree: a trunk and a cluster of leafy balls; flowers= a colour for an ipê in bloom."""
    rnd = random.Random(seed)
    o = [cyl(name + ' trunk', 0.16, h * 0.55, (x, y, 0), mat_textured('bark', '#6a5040', '#4a382c', 12, 0.9, bump=0.3), verts=12)]
    leaf = mat_textured(f'leaf-{color or flowers or "g"}', flowers or color or '#4f8f3d', flowers or '#3a7030', 9, 0.8, bump=0.25) if flowers \
        else mat_textured('leaf-' + (color or 'g'), color or '#4f8f3d', '#36702c', 9, 0.8, bump=0.25)
    for k in range(7):
        a = k / 7 * math.tau + rnd.uniform(-.3, .3)
        rr = r * rnd.uniform(.35, .7)
        o.append(sphere(f'{name} crown {k}', r * rnd.uniform(.45, .65), (x + math.cos(a) * rr, y + math.sin(a) * rr * .6, h * rnd.uniform(.7, .92)), leaf, segs=16))
    o.append(sphere(name + ' crown top', r * .6, (x, y, h), leaf, segs=16))
    return o


def bench(name, x, y, color='#7a5232', w=1.8):
    B = [box(name, (w, 0.5, 0.08), (x, y, 0.44), mat_wood(name + '-seat', color, '#4a3020', scale=6, rough=0.5))]
    for sx in (-w / 2 + 0.12, w / 2 - 0.12):
        B.append(box(f'{name} leg {sx:.1f}', (0.08, 0.44, 0.44), (x + sx, y, 0), mat_plain('bench-leg', '#2a2a2e', metal=0.6)))
    return B


def ring_light(name, x, y, h=1.7):
    m = mat_plain('stand', '#1d1d20', metal=0.6)
    o = [rod(name + ' pole', (x, y, 0), (x, y, h), 0.015, m)]
    bpy.ops.mesh.primitive_torus_add(major_radius=0.28, minor_radius=0.03, location=(x, y, h + 0.28), rotation=(math.radians(90), 0, 0))
    r = bpy.context.active_object
    r.name = name + ' ring'
    r.data.materials.append(lit(name + '-ring', '#fff8ee', 8))
    o.append(r)
    for j in range(3):
        a = j / 3 * math.tau
        o.append(rod(f'{name} leg {j}', (x, y, 0.3), (x + 0.3 * math.cos(a), y + 0.3 * math.sin(a), 0), 0.012, m))
    return o


def tripod_cam(name, x, y, h=1.5):
    m = mat_plain('tripod', '#1a1a1c', metal=0.5)
    o = [box(name + ' body', (0.22, 0.32, 0.18), (x, y, h), mat_plain('cam-body', '#222226', rough=0.35)),
         cyl(name + ' lens', 0.06, 0.16, (x, y - 0.24, h + 0.09), mat_glass('lens', '#1a2a3a', 0.05), rot=(90, 0, 0), verts=24)]
    for j in range(3):
        a = j / 3 * math.tau + .5
        o.append(rod(f'{name} leg {j}', (x, y, h), (x + 0.36 * math.cos(a), y + 0.36 * math.sin(a), 0), 0.012, m))
    return o


def far_skyline(FY, seed=1, n=16, dist=40, hmin=10, hmax=34, colors=('#d9d6cf', '#c9ccd0', '#e6e1d6', '#bfc6cc')):
    """Distant towers on the ridge: São Paulo's endless skyline behind everything."""
    rnd = random.Random(seed)
    for k in range(n):
        x = -60 + k * (120 / n) + rnd.uniform(-2, 2)
        w = rnd.uniform(3, 7)
        box(f'Skyline {seed}-{k}', (w, 3, rnd.uniform(hmin, hmax)), (x, FY + dist + rnd.uniform(-4, 6), 0),
            mat_plain(f'skyline-{k % 4}', colors[k % len(colors)], rough=0.6))


def shopfront(name, accent, seed):
    """An open shopfront crammed with stock: shelves of colour behind a dark doorway."""
    rnd = random.Random(seed)

    def draw(im, d):
        w, h = im.size
        d.rectangle((0, 0, w, h), fill='#3a3430')
        for r in range(5):
            y = int(h * (0.1 + r * 0.17))
            for c in range(14):
                x = int(w * (0.04 + c * 0.068))
                d.rectangle((x, y, x + int(w * 0.055), y + int(h * 0.12)), fill=rnd.choice([accent, '#f4d03a', '#e8402a', '#2a6ad8', '#1f9a57', '#ff4f8a', '#f4f0e6']))
        d.rectangle((0, 0, w, int(h * 0.05)), fill=accent)
    return tex(name, 500, 260, draw)


def painting(name):
    """An old oil landscape in a gilt frame: sky, hills, a river and a figure, like the gallery's Brazilian moderns."""
    def draw(im, d):
        w, h = im.size
        d.rectangle((0, 0, w, h), fill='#b8902e')
        d.rectangle((14, 14, w - 14, h - 14), fill='#d8c8a0')
        d.rectangle((20, 20, w - 20, int(h * .45)), fill='#9cc0d0')
        d.polygon([(20, int(h * .5)), (w * .4, h * .3), (w * .7, h * .48), (w - 20, h * .36), (w - 20, h - 20), (20, h - 20)], fill='#5a8a3a')
        d.polygon([(20, h * .75), (w * .5, h * .62), (w - 20, h * .8), (w - 20, h - 20), (20, h - 20)], fill='#3a6a8a')
        d.ellipse((w * .62, h * .12, w * .78, h * .24), fill='#f4e0a0')
        d.rectangle((w * .3, h * .52, w * .36, h * .66), fill='#c8402a')
    return tex(name, 280, 360, draw)


def city_view(name):
    """The view from the Terraço Itália at sunset, painted: layer on layer of towers fading into a peach haze to the
    horizon, the Copan's white S-curve in front. The card is drawn 3800 x 300 to stand 253 m x 20 m at 200 m; eye level is 43% down."""
    rnd = random.Random(41)

    def draw(im, d):
        w, h = im.size
        hz = int(h * 0.43)
        for y in range(h):
            t = y / h
            c = tuple(int(a + (b - a) * t) for a, b in zip((255, 196, 140), (232, 170, 140)))
            d.line((0, y, w, y), fill=c)
        for layer in range(5):
            base = hz + int(h * (0.02 + layer * 0.09))
            shade = [(214, 170, 150), (200, 154, 138), (184, 140, 128), (168, 126, 118), (150, 112, 106)][layer]
            x = 0
            while x < w:
                bw = rnd.randint(int(w * 0.004), int(w * 0.014))
                bh = rnd.randint(int(h * 0.03), int(h * (0.10 + layer * 0.05)))
                d.rectangle((x, base - bh, x + bw, h), fill=shade)
                for wy in range(base - bh + 6, base, 10):
                    d.line((x + 2, wy, x + bw - 2, wy), fill=tuple(min(255, v + 18) for v in shade))
                x += bw + rnd.randint(0, int(w * 0.004))
        # the Copan, front and centre-left: a white wave with its brise-soleil lines
        cx, cw, top, bot = int(w * 0.36), int(w * 0.16), int(h * 0.52), h
        pts = [(cx + int(cw * i / 40), top + int(h * 0.05 * math.sin(i / 40 * math.pi * 1.4))) for i in range(41)]
        d.polygon(pts + [(cx + cw, bot), (cx, bot)], fill=(246, 238, 226))
        for k in range(1, 18):
            d.line([(x, y + k * int(h * 0.025)) for x, y in pts], fill=(214, 204, 190), width=2)
        d.ellipse((int(w * 0.7), int(h * 0.2), int(w * 0.7) + int(w * 0.015), int(h * 0.2) + int(w * 0.015)), fill=(255, 226, 160))
    return tex(name, 3800, 300, draw)


def side_panel(name, size, loc, path, side, glow=0.0, rough=0.7):
    """A picture on a wall that runs away from the camera: side -1 is the left wall (facing right), 1 the right."""
    o = panel(name, size, loc, path, glow=glow, rough=rough)
    o.rotation_euler = (0, 0, math.radians(-90 * side))
    return o


def coconut_cart(name, x, y):
    """A street seller's cart of green coconuts under a striped umbrella, as on every São Paulo pavement."""
    o = [box(name + ' body', (1.3, 0.7, 0.75), (x, y, 0.25), mat_plain(name + '-body', '#f4f2ec', rough=0.4), bev=0.04),
         box(name + ' stripe', (1.32, 0.72, 0.12), (x, y, 0.62), mat_plain(name + '-stripe', '#1f9a57', rough=0.5))]
    for dx in (-0.45, 0.45):
        o.append(cyl(f'{name} wheel {dx}', 0.22, 0.06, (x + dx, y - 0.37, 0.22), mat_plain('tyre', '#1a1a1a', rough=0.8), rot=(90, 0, 0), verts=24))
    for k in range(9):
        o.append(sphere(f'{name} coconut {k}', 0.13, (x - 0.42 + (k % 3) * 0.42, y - 0.18 + (k // 3) * 0.18, 1.08 + (k // 3) * 0.04), mat_textured('coconut', '#5a9a3a', '#4a8a2a', 10, 0.5), segs=14))
    o.append(rod(name + ' pole', (x + 0.5, y + 0.2, 0.8), (x + 0.5, y + 0.2, 2.3), 0.025, mat_plain('umb-pole', '#e8e8e8', metal=0.3)))
    o.append(cyl(name + ' umbrella', 1.1, 0.3, (x + 0.5, y + 0.2, 2.1), mat_textured('umbrella', '#e8402a', '#f4f0e6', 3, 0.7), r2=0.04, verts=12))
    return o


def pastel_stall(name, x, y, color, w=2.0):
    o = [box(name + ' counter', (w, 0.9, 1.0), (x, y, 0), mat_wood(name + '-wood', '#b58a5a', '#7a5a3a', scale=4, rough=0.5)),
         box(name + ' awning', (w + 0.3, 1.2, 0.06), (x, y - 0.2, 2.3), mat_plain(name + '-aw', color, rough=0.7))]
    for sx in (-w / 2, w / 2):
        o.append(rod(f'{name} post {sx}', (x + sx, y - 0.6, 0), (x + sx, y - 0.6, 2.3), 0.03, mat_plain('post', '#dcdcdc', metal=0.4)))
    return o


# The camera (streetkit): eye 1.4 m up, looking level along +y, horizon at row 440 of 1080, focal 1600 px. At depth d
# the frame is ±0.6·d wide and shows up to 1.4 + 0.275·d metres high, and the floor starts 3.5 m out. So the near
# props stand at x ±3.4..4.6, y 6.6..7.4, the crowd 8..11 m out, and a landmark has to stand far enough back to fit:
# 30 m out shows ±18 m across and 9.6 m up, 60 m out ±36 m and 18 m up.
def push_sky(k=2.4):
    """Move the sky plane k times further out (scaled about the eye, so its gradient stays put on screen), making room
    for landmarks beyond 60 m."""
    o = bpy.data.objects.get('Sky')
    if not o:
        return
    eye = (0.0, 0.0, streetkit.CAM_H)
    o.location = tuple(eye[i] + k * (o.location[i] - eye[i]) for i in range(3))
    o.scale = tuple(v * k for v in o.scale)


def windows_tex(name, cols, rows, wall, glass, frame=None, lit_frac=0.0, lit_col='#ffe8b8', seed=1, px=48):
    """A facade texture: a grid of windows in a wall colour, for towers seen from a distance."""
    rnd = random.Random(seed)

    def draw(im, d):
        w, h = im.size
        d.rectangle((0, 0, w, h), fill=wall)
        cw, rh = w / cols, h / rows
        for i in range(cols):
            for j in range(rows):
                c = lit_col if rnd.random() < lit_frac else glass
                d.rectangle((i * cw + cw * .14, j * rh + rh * .18, (i + 1) * cw - cw * .14, (j + 1) * rh - rh * .12), fill=c)
                if frame:
                    d.line((i * cw + cw * .5, j * rh + rh * .18, i * cw + cw * .5, (j + 1) * rh - rh * .12), fill=frame, width=2)
    return tex(name, int(cols * px), int(rows * px), draw)


def tower(name, x, y, w, h, wall='#e6e2da', glass='#7f97a8', d=None, cols=None, rows=None, seed=1, roof=None, lit_frac=0.0):
    """A tower block seen from afar: a box faced with a window grid, a plain roof slab on top."""
    d = d or w
    cols = cols or max(3, int(w / 1.6))
    rows = rows or max(3, int(h / 3.0))
    p = windows_tex(f'sp-{name}', cols, rows, wall, glass, seed=seed, lit_frac=lit_frac)
    b = box(name, (w, d, h), (x, y, 0), mat_plain(name + '-side', wall, rough=0.7))
    panel(name + ' face', (w, h), (x, y - d / 2 - 0.02, 0), p, glow=0.0, rough=0.7)
    box(name + ' roof', (w * 0.5, d * 0.5, 1.4), (x, y, h), mat_plain('roof-house', roof or wall, rough=0.7))
    return b


def skyline(y, x0, x1, seed=1, hmin=8, hmax=20, walls=('#e8e4dc', '#d9d6cf', '#cfd3d6', '#e2dccf', '#c8ccd0')):
    """São Paulo's endless towers along a far line y, between x0 and x1."""
    rnd = random.Random(seed)
    x = x0
    k = 0
    while x < x1:
        w = rnd.uniform(4, 9)
        tower(f'Sky tower {seed}-{k}', x + w / 2, y + rnd.uniform(-3, 6), w, rnd.uniform(hmin, hmax), wall=rnd.choice(walls),
              glass=rnd.choice(('#7f97a8', '#8aa0ae', '#6f8796', '#9aaab4')), seed=seed * 100 + k)
        x += w + rnd.uniform(0.5, 3)
        k += 1


# ======================================================================= Avenida Paulista (day, car-free Sunday)
def build_paulista():
    """Avenida Paulista on a car-free Sunday, looking across the avenue: the FIESP building's pyramid of glass, the
    Conjunto Nacional's long slab and rooftop sign, towers behind, the red bike lane, buskers and the city walking."""
    streetkit.light_scene('day', samples=48)
    push_sky(2.5)
    FY = 11.0
    room = make_room('sl-sp-paulista', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('paulista-asphalt', '#5d6066', '#52555a', 14, 0.85, bump=0.08), depth=60))
    plane('Bike lane', (80, 1.2), (0, 6.4, 0.004), mat_plain('bike-red', '#b8352b', rough=0.8))
    plane('Bike lane edge', (80, 0.08), (0, 7.05, 0.005), mat_plain('lane-white', '#eeeeea', rough=0.7))
    for k in range(14):
        plane(f'Lane mark {k}', (2.0, 0.14), (-26 + k * 4, 13.0, 0.005), mat_plain('lane-white', '#eeeeea', rough=0.7))
    plane('Far sidewalk', (120, 6), (0, 21, 0.03), mat_tiles('paulista-walk', '#d8d4cc', '#cfcac0', '#a8a49c', size=0.5, rough=0.5))
    # FIESP, 40 m out: the trapezoid of dark glass with its grid of floors
    glass = mat_glass('fiesp-glass', '#8fa9b8', 0.08)
    x0, x1, xt0, xt1, y0, h = -16, -4, -13, -7, 38, 11.5
    mesh('FIESP', [(x0, y0, 0), (x1, y0, 0), (xt1, y0, h), (xt0, y0, h), (x0, y0 + 8, 0), (x1, y0 + 8, 0), (xt1, y0 + 8, h), (xt0, y0 + 8, h)],
         [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], glass)
    for k in range(16):
        z = 0.7 * k + 0.5
        t = z / h
        a, b = x0 + (xt0 - x0) * t, x1 + (xt1 - x1) * t
        box(f'FIESP floor {k}', (b - a, 0.06, 0.07), ((a + b) / 2, y0 - 0.05, z), mat_plain('fiesp-band', '#26303a', rough=0.4))
    box('FIESP base', (16, 9, 2.2), (-10, y0 + 4, 0), mat_plain('fiesp-base', '#2a3038', rough=0.5))
    # Conjunto Nacional, 30 m out: the long white slab with the blue sign on its roof
    box('Conjunto Nacional', (16, 8, 5.2), (7, 34, 0), mat_plain('cn-white', '#efeeea', rough=0.6))
    for k in range(3):
        box(f'CN band {k}', (16, 0.06, 0.7), (7, 29.97, 1.2 + k * 1.4), mat_glass('cn-glass', '#5f7a8c', 0.1))
    sign_board('CN sign', 'CONJUNTO NACIONAL', (7, 30.6, 5.3), 10.0, 1.1, '#ffffff', '#1d4f91', glow=0.3)
    tower('CN tower', 12, 40, 7, 13, wall='#e6e4de', seed=3)
    tower('Paulista tower 1', 24, 44, 8, 15, wall='#d9d6cf', glass='#6f8796', seed=4)
    tower('Paulista tower 2', -26, 44, 9, 15, wall='#e2dccf', seed=5)
    tower('Paulista tower 3', -1, 52, 6, 15, wall='#cfd3d6', seed=6)
    skyline(80, -60, 60, seed=7, hmin=12, hmax=24)
    # the far kerb's trees and the street sign on the median
    for k, x in enumerate((-11.5, -0.5, 13.5)):
        tree(f'Paulista tree {k}', x, 20.5, h=6.5, r=2.2, seed=k, flowers='#e86aa8' if k == 2 else None)
    sign_board('Street sign', 'AVENIDA PAULISTA', (-5.6, 12.4, 2.4), 2.6, 0.5, '#1d4f91', '#ffffff', glow=0.2)
    rod('Street sign pole', (-5.6, 12.45, 0), (-5.6, 12.45, 2.4), 0.04, mat_plain('pole', '#3a3a3e', metal=0.6))
    # props: a busker's amp, mic and guitar case (left), an orange bike-share bike (right)
    A = [box('Amp', (0.6, 0.4, 0.7), (-4.0, 7.0, 0), mat_plain('amp', '#1d1d20', rough=0.4), bev=0.03),
         box('Amp grille', (0.5, 0.02, 0.5), (-4.0, 6.79, 0.12), mat_textured('grille', '#3a3a3e', '#2a2a2e', 60, 0.8)),
         rod('Mic stand', (-3.2, 6.9, 0), (-3.2, 6.9, 1.6), 0.015, mat_plain('stand', '#1d1d20', metal=0.6)),
         sphere('Mic', 0.05, (-3.2, 6.86, 1.62), mat_plain('mic', '#2a2a2e', metal=0.7)),
         box('Guitar case', (1.1, 0.4, 0.12), (-4.4, 6.5, 0), mat_plain('case', '#2a2a30', rough=0.5))]
    room.prop('Busker', A)
    room.prop('Coconut cart', coconut_cart('Coco cart', 4.2, 7.1))
    crowd(random.Random(21), 6, (-7, 7), (FY - 1.0, FY + 2.0))
    crowd(random.Random(22), 8, (-11, 11), (17, 20), hmin=1.6, hmax=1.8)
    cutout('bia-mota', 1.6, 8.0, h=1.7, flip=True)
    return room, 'day'


# ======================================================================= MASP (day, under the red frames)
def build_masp():
    """The free span under MASP: the red frames and the glass box over the plaza, the Sunday antiques fair in its
    shade and the towers of Paulista beyond."""
    streetkit.light_scene('day', samples=48)
    push_sky(2.0)
    FY = 12.0
    room = make_room('sl-sp-masp', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('masp-floor', '#c6c1b7', '#bbb6ac', '#9a958c', size=1.2, rough=0.7, coat=0.05), depth=50))
    red = mat_plain('masp-red', MASP_RED, rough=0.45)
    # the frames at 24 m: two pillars each side and the beams over the top, the glass box between them
    for x in (-12.5, 12.5):
        box(f'Pillar {x}', (1.4, 1.4, 8.0), (x, 24, 0), red, bev=0.04)
    box('Beam', (26.4, 1.3, 1.4), (0, 24, 7.8), red, bev=0.04)
    box('Glass box', (24.8, 8, 3.6), (0, 28.6, 4.1), mat_glass('masp-glass', '#3a4a58', 0.06))
    box('Glass box floor', (25, 8.2, 0.3), (0, 28.6, 3.9), mat_plain('masp-soffit', '#d8d4cc', rough=0.6))
    for k in range(13):
        box(f'Mullion {k}', (0.08, 0.06, 3.6), (-12 + k * 2, 24.56, 4.1), mat_plain('mullion', '#1a1e24', metal=0.5))
    sign_board('MASP letters', 'MASP', (-7.5, 24.4, 0.0), 3.4, 1.1, '#1a1e24', '#ffffff', glow=0.3)
    tower('Beyond 1', -20, 46, 9, 16, wall='#e2dccf', seed=11)
    tower('Beyond 2', 18, 50, 8, 18, wall='#d9d6cf', glass='#6f8796', seed=12)
    skyline(70, -50, 50, seed=13, hmin=10, hmax=22)
    for k, x in enumerate((-17, 17)):
        tree(f'Trianon tree {k}', x, 30, h=8.5, r=3.2, seed=10 + k, color='#3f7f35')
    # the fair's tables under the box
    for k, x in enumerate((-6, -1.5, 3, 7.5)):
        box(f'Fair stall {k}', (2.4, 1.0, 0.8), (x, 20, 0), mat_plain(f'stall-cloth{k % 2}', ['#e8e0cc', '#c8d8e8'][k % 2], rough=0.9))
        umb = ['#d23a2a', '#f4f0e6', '#1d4f91', SP_YELLOW][k]
        cyl(f'Stall umbrella {k}', 1.5, 0.3, (x, 20, 2.2), mat_plain(f'umb{k}', umb, rough=0.7), r2=0.05, verts=12)
        rod(f'Umbrella pole {k}', (x, 20, 0), (x, 20, 2.3), 0.03, mat_plain('umb-pole', '#e8e8e8', metal=0.3))
    # props: an antiques table (left), a painting on a glass easel like the gallery's (right)
    T = [box('Fair table', (2.0, 0.9, 0.78), (-4.2, 7.0, 0), mat_plain('cloth', '#e8e0cc', rough=0.9))]
    for k in range(5):
        T.append(box(f'Antique {k}', (0.2, 0.2, 0.15 + 0.1 * (k % 3)), (-4.9 + k * 0.36, 7.0, 0.78), mat_plain(f'antique{k}', ['#b58a3a', '#4a6a8a', '#8a3a2a', '#d8d0b8', '#2a4a3a'][k], rough=0.4, metal=0.3 if k == 0 else 0)))
    T.append(cyl('Old radio', 0.16, 0.12, (-3.5, 7.0, 0.94), mat_wood('radio', '#7a4a2a', '#4a2a18', scale=6), rot=(90, 0, 0), verts=24))
    room.prop('Antiques table', T)
    E = [box('Easel base', (0.8, 0.5, 0.3), (4.0, 7.2, 0), mat_plain('concrete-cube', '#d8d4cc', rough=0.7)),
         box('Easel glass', (1.0, 0.03, 2.0), (4.0, 7.2, 0.3), mat_glass('easel-glass', '#e8f4f6', 0.02)),
         panel('Painting', (0.7, 0.9), (4.0, 7.17, 0.9), painting('sp-masp-painting'), glow=0.05, rough=0.6)]
    room.prop('Glass easel', E)
    crowd(random.Random(5), 10, (-8, 8), (FY - 3.0, FY + 2.0))
    crowd(random.Random(6), 6, (-10, 10), (18.5, 21), hmin=1.6, hmax=1.8)
    cutout('rafa-kenji', -1.4, 8.0, h=1.76)
    return room, 'day'


# ======================================================================= Beco do Batman (day)
def build_batman():
    """Beco do Batman: a narrow Vila Madalena lane where every wall, step and door is painted, looking down the alley
    as it bends uphill under the trees."""
    streetkit.light_scene('day', samples=48)
    FY = 9.0
    room = make_room('sl-sp-batman', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('beco-stones', '#a49d92', '#968f86', '#6e6a62', size=0.3, rough=0.9, coat=0.0), depth=40))
    pal = ['#ff5a5f', '#ffd23f', '#3bceac', '#0ead69', '#540d6e', '#ee4266', '#1e90ff', '#ff9f1c', '#2ec4b6', '#f72585']
    # walls down both sides of the alley, angled in, every one a mural
    for side in (-1, 1):
        for k in range(5):
            y = 9 + k * 5.5
            x = side * (6.8 - k * 0.5)
            h = random.Random(k * 7 + side).uniform(3.6, 5.2)
            m = S.mural(f'sp-beco-{side}-{k}', 1100, int(1100 * h / 5.5), 30 + k * 3 + side, random.Random(k + side * 5).sample(pal, 5))
            side_panel(f'Mural {side}-{k}', (5.6, h), (x - side * 0.01, y, 0), m, side, rough=0.8)
            box(f'Wall body {side}-{k}', (0.4, 5.6, h), (x + side * 0.22, y, 0), mat_plain('wall-body', '#d8d0c4', rough=0.8))
    # the end of the alley: a painted house and the steps up
    m = S.mural('sp-beco-end', 1400, 800, 99, ['#3bceac', '#ffd23f', '#ee4266', '#540d6e', '#ff9f1c'])
    panel('Alley end', (8.0, 4.6), (0, 36, 0), m, glow=0.0, rough=0.8)
    box('Alley end body', (8.2, 0.4, 4.6), (0, 36.25, 0), mat_plain('wall-body', '#d8d0c4', rough=0.8))
    for s in range(6):
        box(f'Step {s}', (3.0, 0.5, 0.18 * (s + 1)), (-2.2, 30 + s * 0.5, 0), mat_plain(f'step{s}', pal[s], rough=0.7))
    for k, (x, y) in enumerate(((-4, 34), (4.4, 33), (0, 42))):
        tree(f'Beco tree {k}', x, y, h=7.5, r=3.0, seed=3 + k, flowers='#f5d04a' if k == 1 else None)
    sign_board('Beco sign', 'BECO DO BATMAN', (4.2, 12.0, 2.4), 2.6, 0.5, '#1a1a1e', SP_YELLOW, glow=0.3)
    rod('Beco sign pole', (4.2, 12.05, 0), (4.2, 12.05, 2.4), 0.04, mat_plain('pole', '#3a3a3e', metal=0.6))
    # props: a ladder and spray cans (left), a café table (right)
    L = [rod('Ladder l', (-4.3, 7.2, 0), (-4.1, 7.6, 2.4), 0.03, mat_plain('ladder', '#c9c9c9', metal=0.6)),
         rod('Ladder r', (-3.7, 7.2, 0), (-3.5, 7.6, 2.4), 0.03, mat_plain('ladder', '#c9c9c9', metal=0.6))]
    for r in range(6):
        t = r / 6
        L.append(rod(f'Rung {r}', (-4.3 + 0.2 * t, 7.2 + 0.4 * t, 0.4 * r + 0.3), (-3.7 + 0.2 * t, 7.2 + 0.4 * t, 0.4 * r + 0.3), 0.02, mat_plain('ladder', '#c9c9c9', metal=0.6)))
    for k in range(6):
        L.append(cyl(f'Spray {k}', 0.04, 0.2, (-4.9 + k * 0.12, 6.8, 0), mat_plain(f'spray{k}', pal[k], rough=0.3, metal=0.4), verts=12))
    room.prop('Ladder and cans', L)
    C = [cyl('Cafe table', 0.4, 0.74, (4.0, 7.0, 0), mat_plain('cafe-top', '#e6e1d6', rough=0.4), verts=32),
         cyl('Coffee', 0.05, 0.1, (4.1, 7.0, 0.74), mat_plain('cup', '#ffffff', rough=0.3), verts=16)]
    room.prop('Cafe table', C)
    crowd(random.Random(9), 6, (-4, 4), (FY - 0.5, 20), pool=['duda-grafite', 'gabi-luz', 'leo-nascimento', 'camila-rocha', 'lari-tavares', 'rafa-kenji'])
    cutout('duda-grafite', -2.4, 8.0, h=1.68, flip=True)
    return room, 'day'


# ======================================================================= Parque Ibirapuera (day)
def build_ibirapuera():
    """Parque Ibirapuera from the lawn: the white dome of the Oca, the long Marquise canopy on its thin columns, the
    lake, ipês in flower and the skyline over the trees."""
    streetkit.light_scene('day', samples=48)
    push_sky(2.2)
    FY = 12.0
    room = make_room('sl-sp-ibirapuera', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('ibira-lawn', '#7fb35a', '#6a9e48', 18, 0.9, bump=0.2), depth=60))
    plane('Path', (90, 2.0), (0, 10.6, 0.004), mat_textured('ibira-path', '#cfc6b4', '#c2b8a4', 6, 0.85, bump=0.05))
    white = mat_plain('niemeyer-white', '#f6f4ee', rough=0.55)
    # the Oca, 34 m out: a low white dome with round windows
    bpy.ops.mesh.primitive_uv_sphere_add(radius=11, location=(-9, 36, -4.2), segments=64, ring_count=32)
    oca = bpy.context.active_object
    oca.name = 'Oca'
    oca.scale = (1, 1, 0.68)
    oca.data.materials.append(white)
    bpy.ops.object.shade_smooth()
    for k in range(5):
        a = math.radians(-50 + k * 25)
        cyl(f'Oca window {k}', 0.6, 0.2, (-9 + 10.2 * math.sin(a), 36 - 10.2 * math.cos(a), 1.9), mat_plain('oca-win', '#2a3038'), rot=(90, 0, math.degrees(a)), verts=24)
    # the Marquise, 26 m out: a thin slab on slender columns, running off to the right
    box('Marquise', (26, 6, 0.45), (9, 28, 3.4), white)
    for k in range(7):
        for dy in (-2.4, 2.4):
            cyl(f'Marquise column {k} {dy}', 0.14, 3.4, (-3 + k * 4, 28 + dy, 0), white, verts=16)
    plane('Lake', (60, 10), (0, 22, 0.01), mat_water('ibira-lake', '#3a8aa8'))
    tower('Over the trees 1', -30, 90, 9, 18, wall='#e2dccf', seed=21)
    skyline(110, -70, 70, seed=22, hmin=12, hmax=24)
    for k, (x, y) in enumerate(((-15, 17), (-3, 31), (21, 24), (12, 34), (-24, 27), (28, 36))):
        tree(f'Park tree {k}', x, y, h=random.Random(k).uniform(6, 8.5), r=2.8, seed=20 + k, flowers={1: '#f2c230', 3: '#e889b8', 5: '#f2c230'}.get(k))
    # on two posts above the crowd's heads, so nobody standing in the park hides it
    for dx in (-1.2, 1.2):
        rod(f'Park sign post {dx}', (-3.4 + dx, 10.95, 0), (-3.4 + dx, 10.95, 2.2), 0.04, mat_plain('park-post', '#2a3a2a', metal=0.3))
    sign_board('Park sign', 'PARQUE IBIRAPUERA', (-3.4, 10.9, 1.7), 2.8, 0.55, '#2f5a2a', '#ffffff', glow=0.2)
    # props: a picnic blanket with a basket (left), a skateboard and cone (right)
    P = [box('Blanket', (2.0, 1.4, 0.02), (-4.0, 6.6, 0), mat_textured('blanket', '#d23a2a', '#f4f0e6', 4, 0.9)),
         box('Basket', (0.5, 0.35, 0.3), (-3.4, 6.4, 0.02), mat_wood('basket', '#c49a5a', '#8a6a3a', scale=12, rough=0.7)),
         cyl('Guarana', 0.04, 0.2, (-4.5, 6.7, 0.02), mat_plain('guarana', '#1f8a3a', rough=0.3), verts=12)]
    room.prop('Picnic', P)
    K = [box('Skateboard', (0.82, 0.22, 0.03), (4.0, 7.2, 0.08), mat_plain('deck', SP_YELLOW, rough=0.5)),
         box('Cone', (0.2, 0.2, 0.3), (4.9, 7.0, 0), mat_plain('cone', '#ff7a1a', rough=0.5))]
    room.prop('Skateboard', K)
    crowd(random.Random(14), 9, (-8, 8), (FY - 2.6, FY + 2.0))
    crowd(random.Random(15), 6, (2, 14), (25.8, 30), hmin=1.6, hmax=1.8)
    cutout('gabi-luz', 2.0, 8.0, h=1.7)
    return room, 'day'


# ======================================================================= Mercadão (day, inside the hall)
def build_mercadao():
    """Inside the Mercado Municipal: the stained-glass windows of farmers and harvests along the back, the fruit
    stalls stacked high and the mortadella counter with its sandwich."""
    streetkit.light_scene('day', samples=48)
    roomkit.world_color(hexrgb('#f0e6d4'), 0.8)
    FY = 14.0
    room = make_room('sl-sp-mercadao', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('merc-floor', '#cbbba3', '#bbab93', '#8a7a64', size=0.5, rough=0.4), depth=30))
    box('Back wall', (40, 0.4, 7), (0, FY + 2, 0), mat_plain('merc-wall', '#ecdfc6', rough=0.7))
    # three tall stained-glass windows, the arches over them
    for k, x in enumerate((-5.4, 0, 5.4)):
        def draw(im, d, k=k):
            rnd = random.Random(k)
            w, h = im.size
            d.rectangle((0, 0, w, h), fill='#2a2014')
            for i in range(0, w, 32):
                for j in range(0, h, 32):
                    d.rectangle((i + 2, j + 2, i + 30, j + 30), fill=rnd.choice(['#d8a03a', '#3a7aa8', '#c8402a', '#5aa048', '#e8c860', '#8a4aa0', '#e8d8a8']))
            d.ellipse((w * .2, h * .08, w * .8, h * .36), fill='#f0d070', outline='#2a2014', width=6)
            d.rectangle((w * .3, h * .5, w * .7, h * .9), fill='#5aa048', outline='#2a2014', width=6)
        p = tex(f'sp-vitral-{k}', 320, 560, draw)
        panel(f'Stained glass {k}', (2.4, 3.5), (x, FY + 1.78, 1.0), p, glow=1.2, rough=0.6)
        box(f'Window frame {k}', (2.8, 0.3, 0.2), (x, FY + 1.76, 4.5), mat_plain('arch', '#c8b898'))
    sign_board('Mercado sign', 'MERCADO MUNICIPAL', (0, FY + 1.7, 4.8), 6.0, 0.6, '#7a2a1a', '#f4e8c8', glow=0.3)
    for x in (-8.1, -2.7, 2.7, 8.1):
        box(f'Column {x}', (0.4, 0.4, 7), (x, FY + 1.6, 0), mat_plain('merc-col', '#3a4a3a', metal=0.5))
    # fruit stalls in front of the wall
    fruit = ['#f2a01a', '#d82a2a', '#f4d03a', '#7ab030', '#8a2a5a', '#f07030']
    for s, x in enumerate((-6.4, -2.1, 2.1, 6.4)):
        box(f'Stall {s}', (3.8, 1.4, 0.9), (x, FY - 0.2, 0), mat_wood(f'stall{s}', '#8a5a34', '#5a3a20', scale=4, rough=0.5))
        for r in range(3):
            for c in range(8):
                sphere(f'Fruit {s}-{r}-{c}', 0.13, (x - 1.6 + c * 0.45 + r * .1, FY - 0.6 + r * 0.35, 0.98 + r * 0.22), mat_plain(f'fruit{(s + c + r) % 6}', fruit[(s + c + r) % 6], rough=0.5), segs=12)
        sign_board(f'Stall sign {s}', ['FRUTAS DO ZÉ', 'BANCA DA LU', 'EMPÓRIO', 'FRUTAS TROPICAIS'][s], (x, FY - 0.95, 1.8), 2.0, 0.4, ['#1f7a3a', '#c8402a', '#1d4f91', '#7a2a1a'][s], '#ffffff', glow=0.2)
        rod(f'Stall rod {s}', (x, FY - 0.9, 0.9), (x, FY - 0.9, 2.0), 0.02, mat_plain('rod', '#c8c8c8', metal=0.6))
    # props: the mortadella counter with its giant sandwich (left), a crate of mangoes (right)
    M = [box('Counter', (2.4, 0.9, 1.05), (-3.8, 6.8, 0), mat_marble('merc-marble', '#f0ece4', '#a89c8c')),
         box('Plate', (0.7, 0.5, 0.02), (-3.8, 6.7, 1.05), mat_plain('plate', '#ffffff', rough=0.2)),
         box('Bread low', (0.5, 0.3, 0.08), (-3.8, 6.7, 1.07), mat_plain('bread', '#d8a060', rough=0.6)),
         box('Mortadella', (0.48, 0.28, 0.42), (-3.8, 6.7, 1.15), mat_textured('mortadella', '#e8a0a0', '#d88888', 30, 0.5)),
         box('Bread top', (0.5, 0.3, 0.08), (-3.8, 6.7, 1.57), mat_plain('bread', '#d8a060', rough=0.6))]
    room.prop('Mortadella counter', M)
    C = [box('Crate', (0.8, 0.6, 0.45), (4.2, 7.0, 0), mat_wood('crate', '#c49a5a', '#8a6a3a', scale=5, rough=0.6))]
    for c in range(8):
        C.append(sphere(f'Mango {c}', 0.12, (3.9 + (c % 4) * 0.2, 6.9 + (c // 4) * 0.2, 0.5), mat_plain('mango', '#f2a01a', rough=0.5), segs=12))
    room.prop('Fruit crate', C)
    crowd(random.Random(19), 8, (-7, 7), (FY - 4.5, FY - 1.6))
    cutout('seu-antonio', -1.4, 8.0, h=1.72)
    return room, 'day'


# ======================================================================= Liberdade (day)
def build_liberdade():
    """Liberdade: the red torii over Rua Galvão Bueno, the lantern posts, shopfronts in Japanese and Portuguese
    receding uphill, and the Sunday fair's crowd."""
    streetkit.light_scene('day', samples=48)
    push_sky(1.6)
    FY = 11.0
    room = make_room('sl-sp-liberdade', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('lib-stones', '#bdb6aa', '#b1aa9e', '#8a857c', size=0.5, rough=0.85, coat=0.0), depth=60))
    red = mat_plain('torii-red', '#c8102e', rough=0.45)
    # the torii at 22 m, framing the street
    for x in (-3.6, 3.6):
        cyl(f'Torii post {x}', 0.36, 6.4, (x, 22, 0), red, verts=24)
    box('Torii kasagi', (10.6, 0.7, 0.55), (0, 22, 6.4), mat_plain('torii-black', '#1a1a1e', rough=0.5))
    box('Torii lintel', (9.2, 0.6, 0.5), (0, 22, 5.6), red)
    box('Torii nuki', (8.4, 0.5, 0.4), (0, 22, 4.7), red)
    sign_board('Lib sign', 'LIBERDADE', (0, 21.6, 5.0), 2.4, 0.5, '#f4efe2', '#c8102e', glow=0.2)
    # shopfronts down both sides, receding
    shops = [('#f4efe2', 'RAMEN'), ('#2a2a30', 'KARAOKÊ'), ('#e8d8c0', 'ANIME'), ('#f0e6d4', 'MERCEARIA'), ('#c8402a', 'SUSHI'), ('#f4efe2', 'MANGÁ')]
    for side in (-1, 1):
        for k in range(3):
            c, label = shops[k + (3 if side > 0 else 0)]
            y = 14 + k * 8
            x = side * 9.5
            box(f'Shop {side}-{k}', (4, 7.8, 6 + k), (x + side * 1.6, y, 0), mat_plain(f'shop{side}{k}', c, rough=0.6))
            p = banner(f'sp-libshop-{side}-{k}', label, 1200, 300, bg='#1a1a1e' if label != 'KARAOKÊ' else '#ff4f8a')
            side_panel(f'Shop sign {side}-{k}', (4.0, 1.0), (x - side * 0.42, y, 2.9), p, side, glow=0.6)
            side_panel(f'Shop window {side}-{k}', (5.4, 2.4), (x - side * 0.41, y, 0.2), banner(f'sp-libwin-{side}-{k}', '', 540, 240, bg='#f4e6c8'), side, glow=0.8)
    # lantern posts: three red-and-white suzurantō each
    for x, y in ((-6.6, 14), (6.6, 14), (-6.6, 26), (6.6, 26)):
        rod(f'Lantern post {x}{y}', (x, y, 0), (x, y, 4.4), 0.06, red)
        box(f'Lantern arm {x}{y}', (1.6, 0.08, 0.08), (x, y, 4.4), red)
        for j, dx in enumerate((-0.7, 0, 0.7)):
            cyl(f'Lantern {x}{y}-{j}', 0.2, 0.55, (x + dx, y, 3.6 if j != 1 else 3.8), lit('lantern', '#fff4e4', 1.2), verts=16)
    tower('Liberdade tower', 4, 56, 9, 18, wall='#e2dccf', seed=31)
    skyline(80, -50, 50, seed=32, hmin=12, hmax=22)
    # props: a takoyaki stall (left), a rack of anime posters (right)
    T = pastel_stall('Takoyaki stall', -4.0, 6.9, '#c8102e', w=1.8)
    T.append(sign_board('Takoyaki sign', 'TAKOYAKI', (-4.0, 6.42, 1.05), 1.6, 0.36, '#f4efe2', '#c8102e', glow=0.2))
    room.prop('Takoyaki stall', T)
    R = [box('Poster rack', (1.2, 0.5, 1.6), (4.2, 7.2, 0), mat_plain('rack', '#2a2a30', metal=0.4))]
    for k in range(3):
        R.append(panel(f'Poster {k}', (0.36, 0.5), (3.8 + k * 0.4, 6.94, 0.9), banner(f'sp-poster-{k}', '★', 200, 280, bg=['#ff4f8a', '#3a7aff', SP_YELLOW][k], fg='#ffffff'), glow=0.3))
    room.prop('Poster rack', R)
    crowd(random.Random(23), 12, (-6, 6), (FY - 2.6, 26))
    cutout('rafa-kenji', 1.6, 8.0, h=1.76, flip=True)
    return room, 'day'


# ======================================================================= Rua 25 de Março (day)
def build_25marco():
    """Rua 25 de Março looking up the street: shopfront after shopfront of everything, signs stacked up the facades
    and a river of people with bags."""
    streetkit.light_scene('day', samples=48)
    push_sky(1.6)
    FY = 10.0
    room = make_room('sl-sp-25marco', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('25-asphalt', '#7a7670', '#6a6660', 12, 0.85, bump=0.08), depth=60))
    signs = ['ARMARINHOS', 'BIJUTERIAS', 'FANTASIAS', 'TECIDOS', 'BRINQUEDOS', 'ELETRÔNICOS', 'PAPELARIA', 'FESTAS']
    cols = ['#f4d03a', '#e8402a', '#2a6ad8', '#1f9a57', '#ff7a1a', '#c8102e', '#7a3ac8', '#ff4f8a']
    walls = ['#e8dcc4', '#d8c8b0', '#cfc6b8', '#e2d4bc']
    for side in (-1, 1):
        for k in range(4):
            i = k * 2 + (side > 0)
            y = 11 + k * 7
            x = side * 7.2
            h = 8 + (i * 37 % 5)
            box(f'Building {side}-{k}', (4, 6.9, h), (x + side * 2, y, 0), mat_plain(f'b25-{i}', walls[i % 4], rough=0.7))
            p = banner(f'sp-25sign-{i}', signs[i], 1400, 300, bg=cols[i])
            side_panel(f'Store sign {side}-{k}', (5.6, 1.1), (x - side * 0.03, y, 2.7), p, side, glow=0.4)
            side_panel(f'Store opening {side}-{k}', (5.0, 2.6), (x - side * 0.02, y, 0), shopfront(f'sp-25shop-{i}', cols[i], i), side, glow=0.3)
            for r in range(2):
                side_panel(f'Window {side}-{k}-{r}', (1.2, 1.2), (x - side * 0.03, y - 1.4 + r * 2.8, 4.8), banner('sp-win25', '', 120, 120, bg='#5a6a78'), side)
    # banners strung across the street
    for k in range(3):
        y = 16 + k * 8
        panel(f'Street banner {k}', (10, 0.9), (0, y, 5.6), banner(f'sp-25ban-{k}', ['PROMOÇÃO', 'TUDO R$10', 'ATACADO E VAREJO'][k], 1600, 144, bg=cols[k * 2 + 1]), glow=0.3, rough=0.7)
    tower('Ladeira tower', 0, 58, 10, 16, wall='#d9d6cf', seed=41)
    skyline(80, -50, 50, seed=42, hmin=12, hmax=20)
    sign_board('Street sign', 'RUA 25 DE MARÇO', (-5.0, 11.0, 2.4), 2.6, 0.45, '#1d4f91', '#ffffff', glow=0.2)
    rod('Street sign pole', (-5.0, 11.05, 0), (-5.0, 11.05, 2.4), 0.04, mat_plain('pole', '#3a3a3e', metal=0.6))
    # props: a street seller's table (left), boxes on a hand truck (right)
    T = [box('Seller table', (2.0, 0.8, 0.8), (-4.0, 7.0, 0), mat_plain('table-cloth', '#2a6ad8', rough=0.9))]
    for k in range(10):
        T.append(box(f'Thing {k}', (0.16, 0.16, 0.08 + (k % 3) * 0.06), (-4.8 + k * 0.17, 7.0 + (k % 2) * 0.2 - 0.1, 0.8), mat_plain(f'thing{k % 6}', cols[k % 8], rough=0.4)))
    room.prop('Seller table', T)
    H = [rod('Hand truck', (4.4, 7.4, 0), (4.4, 7.6, 1.4), 0.03, mat_plain('truck', '#c8c8c8', metal=0.6))]
    for k in range(4):
        H.append(box(f'Box {k}', (0.6, 0.5, 0.36), (4.2, 7.3, k * 0.36 + 0.05), mat_plain('cardboard', '#c49a6a', rough=0.8)))
    room.prop('Hand truck', H)
    crowd(random.Random(25), 16, (-5, 5), (FY - 2.0, 30))
    cutout('wellington', -1.8, 8.0, h=1.76)
    return room, 'day'


# ======================================================================= Allianz Parque (day, the stands)
def build_allianz():
    """Pitchside at Allianz Parque on derby day: the green pitch, the ad boards, the stands rising in green and white
    full of the torcida, and the stadium's white rippled roof over them."""
    streetkit.light_scene('day', samples=48)
    push_sky(2.0)
    FY = 12.0
    room = make_room('sl-sp-allianz', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('pitch', '#3f9a3a', '#378a32', 6, 0.9, bump=0.1), depth=70))
    for k in range(10):
        plane(f'Stripe {k}', (120, 2.5), (0, 14 + k * 5, 0.003), mat_plain('stripe', '#48a943', rough=0.9))
    plane('Touchline', (120, 0.12), (0, 10.5, 0.006), mat_plain('line', '#f4f4f0'))
    plane('Track', (120, 6), (0, 7.4, 0.002), mat_textured('track', '#5a8a4a', '#4f7a40', 8, 0.9))
    # the far stand, 62 m out across the pitch, rising in rows; the roof's white ribs over it
    for r in range(12):
        box(f'Stand row {r}', (120, 1.2, 0.7), (0, 62 + r * 1.2, r * 0.75), mat_plain('stand-green' if r % 4 else 'stand-white', '#1f7a3a' if r % 4 else '#f0f0ec', rough=0.6))
    box('Roof edge', (120, 4, 1.0), (0, 76, 13.6), mat_plain('allianz-white', '#f6f6f2', rough=0.4))
    for k in range(30):
        box(f'Rib {k}', (0.5, 3.6, 4.6), (-60 + k * 4, 77, 9.0), mat_plain('allianz-white', '#f6f6f2', rough=0.4))
    panel('Big screen', (12, 4.8), (20, 74, 8.4), banner('sp-allianz-screen', 'DÉRBI', 1200, 480, bg='#0a5a2a', sub='ALLIANZ PARQUE', sub_fg='#d8f4d8'), glow=1.6, rough=1.0)
    sign_board('Ad board', 'ALLIANZ PARQUE', (-4.6, 13.0, 0), 7.4, 0.8, '#0a5a2a', '#ffffff', glow=0.5)
    sign_board('Ad board 2', 'SÃO PAULO', (3.6, 13.0, 0), 6.4, 0.8, '#ffffff', '#0a5a2a', glow=0.4)
    # the torcida in the far stand
    rnd = random.Random(7)
    for r in range(5):
        for k in range(26):
            cutout(rnd.choice(EVERYONE), -34 + k * 2.7 + rnd.uniform(-.6, .6), 63 + r * 2.4, h=1.7, z=r * 1.5 + 0.7, pose=rnd.choice(('hip', 'hips')), flip=rnd.random() < .5, shade=0.85)
    # props: a corner flag (left), the dugout (right)
    F = [rod('Corner flag', (-4.6, 7.4, 0), (-4.6, 7.4, 1.6), 0.02, mat_plain('flagpole', '#f4d03a')),
         box('Flag', (0.5, 0.02, 0.36), (-4.34, 7.4, 1.22), mat_plain('flag-green', '#1f7a3a', rough=0.8))]
    room.prop('Corner flag', F)
    B = [box('Dugout', (3.0, 1.2, 0.5), (4.8, 7.6, 0), mat_plain('dugout', '#1a3a2a', rough=0.5)),
         box('Dugout roof', (3.2, 1.4, 0.06), (4.8, 7.6, 1.7), mat_glass('dugout-glass', '#dfeef2', 0.04))]
    for sx in (-1.5, 1.5):
        B.append(rod(f'Dugout post {sx}', (4.8 + sx, 8.1, 0), (4.8 + sx, 8.1, 1.7), 0.03, mat_plain('post', '#c8c8c8', metal=0.6)))
    room.prop('Dugout', B)
    cutout('casimiro', 0.8, 8.0, h=1.76)
    cutout('juninho-varzea', -2.0, 11.6, h=1.74, flip=True)
    return room, 'day'


# ======================================================================= Praça Charles Miller (golden)
def build_pacaembu():
    """Praça Charles Miller at golden hour: the art deco front of the Pacaembu stadium, the football museum's
    banner, and a street match on the square."""
    streetkit.light_scene('golden', samples=48)
    push_sky(1.6)
    FY = 12.0
    room = make_room('sl-sp-pacaembu', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('praca', '#d2c7b2', '#c5b9a3', 10, 0.8, bump=0.06), depth=50))
    deco = mat_plain('pacaembu-stone', '#ecdfc2', rough=0.65)
    # the stadium front, 30 m out
    box('Stadium front', (40, 4, 7.2), (0, 31, 0), deco)
    for k in range(11):
        box(f'Deco pier {k}', (0.9, 0.6, 8.2), (-15 + k * 3, 28.8, 0), deco, bev=0.05)
    for k in range(10):
        box(f'Deco window {k}', (1.8, 0.05, 4.4), (-13.5 + k * 3, 28.95, 1.4), mat_glass('deco-win', '#5a6a6a', 0.1))
    box('Deco crown', (32, 0.8, 0.8), (0, 28.8, 8.2), deco)
    sign_board('Stadium name', 'ESTÁDIO DO PACAEMBU', (0, 28.4, 6.2), 10.0, 1.0, '#ecdfc2', '#3a3428', glow=0.1)
    panel('Museum banner', (3.6, 2.4), (7.6, 28.4, 2.4), banner('sp-museu', 'MUSEU', 1500, 1000, bg='#1f7a3a', sub='DO FUTEBOL', sub_fg=SP_YELLOW), glow=0.3)
    skyline(70, -50, 50, seed=51, hmin=10, hmax=18, walls=('#f0d8b8', '#e8c8a8', '#f4e0c4', '#dcc0a0'))
    for k, x in enumerate((-14, 15)):
        tree(f'Praca tree {k}', x, 24, h=8.5, r=3.2, seed=40 + k, color='#3f7f35')
    sign_board('Praca sign', 'PRAÇA CHARLES MILLER', (-4.0, 11.4, 0.0), 2.8, 0.5, '#1d4f91', '#ffffff', glow=0.2)
    # props: a ball and two backpacks for a goal (left), a water cooler (right)
    G = [sphere('Ball', 0.11, (-1.4, 7.0, 0.11), mat_textured('ball', '#f4f4f0', '#1a1a1e', 30, 0.4)),
         box('Backpack 1', (0.3, 0.2, 0.4), (-4.4, 7.0, 0), mat_plain('bag1', '#c8102e', rough=0.8)),
         box('Backpack 2', (0.3, 0.2, 0.4), (-3.0, 7.0, 0), mat_plain('bag2', '#1d4f91', rough=0.8))]
    room.prop('Backpack goal', G)
    W = [box('Water cooler', (0.5, 0.4, 0.5), (4.6, 7.0, 0), mat_plain('cooler-red', '#c8402a', rough=0.4), bev=0.04),
         cyl('Water bottle', 0.05, 0.25, (4.1, 7.0, 0), mat_glass('bottle', '#bfe0f0', 0.05), verts=12)]
    room.prop('Cooler', W)
    crowd(random.Random(31), 9, (-8, 8), (FY - 2.6, 22), pool=['juninho-varzea', 'paulinha-lima', 'nobru', 'thiago-brasa', 'casimiro', 'wellington', 'juninho-moto'])
    cutout('paulinha-lima', 1.2, 8.0, h=1.7, pose='hips')
    return room, 'golden'


# ======================================================================= Interlagos (day, the pit straight)
def build_interlagos():
    """The pit straight at Interlagos: the start gantry, the garages under the grandstand, the kerbs and the green
    hills of the Zona Sul behind."""
    streetkit.light_scene('day', samples=48)
    push_sky(2.0)
    FY = 11.0
    room = make_room('sl-sp-interlagos', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('pitlane', '#5c5e62', '#505256', 16, 0.8, bump=0.06), depth=60))
    plane('Grid line', (2.0, 0.2), (-2, 15, 0.005), mat_plain('grid-white', '#f4f4f0'))
    plane('Grid line 2', (2.0, 0.2), (3, 19, 0.005), mat_plain('grid-white', '#f4f4f0'))
    for k in range(30):
        plane(f'Kerb {k}', (1.2, 0.6), (-36 + k * 2.5, 24, 0.006), mat_plain('kerb-red' if k % 2 else 'kerb-white', '#d0202a' if k % 2 else '#f4f4f0'))
    plane('Pit wall top', (120, 0.6), (0, 26, 1.0), mat_plain('pitwall', '#f4f4f0'))
    box('Pit wall', (120, 0.6, 1.0), (0, 26, 0), mat_plain('pitwall', '#f4f4f0'))
    # garages under the grandstand, 32 m out
    for k in range(9):
        x = -24 + k * 6
        box(f'Garage {k}', (5.8, 4, 4.2), (x, 33, 0), mat_plain('garage', '#e8e8e6', rough=0.5))
        box(f'Garage door {k}', (4.6, 0.05, 3.2), (x, 30.98, 0), mat_plain(f'garagein{k % 2}', '#2a2a30' if k % 2 else '#3a3a42', rough=0.5))
    for r in range(6):
        box(f'Seats {r}', (60, 1.2, 0.6), (0, 32 + r * 1.2, 4.4 + r * 0.7), mat_plain('seat-blue' if r % 2 else 'seat-yellow', '#1d4f91' if r % 2 else SP_YELLOW, rough=0.6))
    box('Stand roof', (60, 9, 0.4), (0, 35, 9.6), mat_plain('stand-roof', '#d8d8d4', rough=0.5))
    sign_board('Circuit sign', 'AUTÓDROMO DE INTERLAGOS', (0, 30.6, 4.2), 13, 1.1, '#1a1a1e', '#ffffff', glow=0.4)
    # the start gantry, 20 m out
    for x in (-8, 8):
        box(f'Gantry post {x}', (0.5, 0.5, 6.5), (x, 20, 0), mat_plain('gantry', '#2a2a2e', metal=0.5))
    box('Gantry beam', (16.5, 0.6, 0.9), (0, 20, 6.0), mat_plain('gantry', '#2a2a2e', metal=0.5))
    for k in range(5):
        sphere(f'Start light {k}', 0.2, (-1.8 + k * 0.9, 19.6, 6.45), lit('start-red', '#ff2020', 2.0), segs=16)
    for k, (x, y) in enumerate(((-30, 50), (26, 54), (-6, 60), (12, 62))):
        tree(f'Hill tree {k}', x, y, h=10, r=4.4, seed=50 + k, color='#3f7f35')
    plane('Hills', (300, 30), (0, 110, 6), mat_textured('hills', '#5a9a4a', '#4a8a3a', 4, 0.9), rot=(90, 0, 0))
    # props: a kart (left), a tyre stack (right)
    kart = mat_plain('kart', '#d0202a', rough=0.3)
    K = [box('Kart body', (1.6, 0.9, 0.2), (-4.0, 7.2, 0.12), kart, bev=0.06),
         box('Kart seat', (0.4, 0.4, 0.36), (-3.8, 7.2, 0.3), mat_plain('kart-seat', '#1a1a1e')),
         box('Kart nose', (0.4, 0.8, 0.16), (-4.8, 7.2, 0.14), mat_plain('kart-white', '#f4f4f0'), bev=0.04)]
    for dx in (-0.6, 0.6):
        for dy in (-0.5, 0.5):
            K.append(cyl(f'Kart wheel {dx}{dy}', 0.13, 0.14, (-4.0 + dx, 7.2 + dy, 0.13), mat_plain('tyre', '#1a1a1a', rough=0.8), rot=(90, 0, 0), verts=24))
    room.prop('Kart', K)
    room.prop('Tyre stack', [cyl(f'Tyre {n}', 0.34, 0.24, (4.4, 7.0, n * 0.25), mat_plain('tyre', '#1a1a1a', rough=0.8), verts=32) for n in range(4)])
    crowd(random.Random(37), 5, (-7, 7), (FY - 2.0, 24))
    cutout('diego-kart', -1.4, 8.0, h=1.78, flip=True)
    return room, 'day'


# ======================================================================= Sambódromo do Anhembi (night)
def build_anhembi():
    """The Sambódromo at night: the avenue between the grandstands, a samba school's float lit gold with feathers
    fanning over it, and the name over the stands."""
    streetkit.light_scene('night', samples=48)
    roomkit.world_color(hexrgb('#1a1430'), 0.5)
    push_sky(1.8)
    FY = 12.0
    room = make_room('sl-sp-anhembi', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('avenue', '#4a4448', '#3e3a3e', 16, 0.6, bump=0.05, coat=0.1), depth=70))
    # the far grandstand, 40 m out across the avenue
    for r in range(10):
        box(f'Grandstand {r}', (120, 1.2, 0.7), (0, 40 + r * 1.2, r * 0.8), mat_plain('gstand', '#d8d0c0', rough=0.6))
    box('Stand roof', (120, 8, 0.5), (0, 48, 10.4), mat_plain('gstand-roof', '#e8e4dc', rough=0.5))
    sign_board('Anhembi sign', 'SAMBÓDROMO DO ANHEMBI', (9.5, 44, 10.9), 13, 1.2, '#1a1430', '#ffd860', glow=2.0)
    rnd = random.Random(3)
    for r in range(4):
        for k in range(22):
            cutout(rnd.choice(EVERYONE), -30 + k * 2.8 + rnd.uniform(-.5, .5), 41 + r * 2.4, h=1.7, z=r * 1.6 + 0.8, pose=rnd.choice(('hip', 'hips')), flip=rnd.random() < .5, shade=0.8)
    for k in range(8):
        spot_light(f'Stand light {k}', (-28 + k * 8, 30, 14), 2600, hexrgb('#ffe2b0'), 50, rot=(60, 0, 0))
    # the float, 22 m out: a golden base, a blue tier, a crown and a fan of feathers
    gold = mat_plain('float-gold', '#e8b830', rough=0.25, metal=0.8)
    box('Float base', (14, 6, 1.8), (-2, 24, 0), gold, bev=0.1)
    box('Float tier', (9, 4, 1.6), (-2, 24.6, 1.8), mat_plain('float-blue', '#1d3fa8', rough=0.4), bev=0.1)
    cyl('Float crown', 1.8, 2.4, (-2, 24.6, 3.4), gold, verts=10)
    for k in range(13):
        a = k / 12 * math.pi
        rod(f'Feather {k}', (-2, 25, 5.6), (-2 + 3.4 * math.cos(a), 25.2, 5.6 + 3.0 * math.sin(a)), 0.1, lit(f'feather{k % 3}', ['#ff4f8a', '#ffd860', '#4fd8ff'][k % 3], 3.0))
    led_strip('Float LED', -9, 5, 20.9, 0.9, '#ffd860', strength=10, light=400)
    area_light('Avenue fill', (0, 10, 9), (24, 8), 1600, hexrgb('#ffd8a8'), rot=(30, 0, 0))
    # props: a surdo (left), a feathered headdress on a stand (right)
    D = [cyl('Surdo', 0.34, 0.6, (-4.2, 7.0, 0.4), mat_plain('surdo', '#e8e8e8', metal=0.7, rough=0.25), rot=(90, 0, 0), verts=32),
         cyl('Surdo skin', 0.33, 0.02, (-4.2, 6.69, 0.4), mat_plain('skin', '#f4ecd8', rough=0.6), rot=(90, 0, 0), verts=32),
         box('Surdo stand', (0.5, 0.4, 0.06), (-4.2, 7.0, 0), mat_plain('stand', '#1a1a1e'))]
    room.prop('Surdo', D)
    H = [rod('Headdress stand', (4.4, 7.2, 0), (4.4, 7.2, 1.3), 0.02, mat_plain('stand', '#1a1a1e', metal=0.6)),
         sphere('Headdress', 0.18, (4.4, 7.2, 1.4), gold, segs=16)]
    for k in range(9):
        a = math.radians(20 + k * 17.5)
        H.append(rod(f'Plume {k}', (4.4, 7.2, 1.45), (4.4 + 0.9 * math.cos(a), 7.25, 1.45 + 0.9 * math.sin(a)), 0.03, lit(f'plume{k % 2}', '#ff4f8a' if k % 2 else '#ffd860', 2.0)))
    room.prop('Headdress', H)
    crowd(random.Random(41), 8, (-7, 7), (FY - 2.4, 19), pool=['katia-samba', 'patricia-moura', 'dona-cida', 'wellington', 'bia-mota', 'thiago-brasa'])
    cutout('katia-samba', 1.6, 8.0, h=1.7, pose='hips')
    return room, 'night'


# ======================================================================= Expo Center Norte (Brasil Game Show)
def build_expo():
    """Brasil Game Show in the Expo Center Norte: the main stage's LED wall under truss, booth towers of screens
    either side, a queue for every demo."""
    streetkit.light_scene('night', samples=48)
    roomkit.world_color(hexrgb('#141428'), 0.6)
    FY = 14.0
    room = make_room('sl-sp-expo', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('expo-carpet', '#2a2a40', '#24243a', 30, 0.95, bump=0.05), depth=50))
    box('Hall wall', (120, 0.4, 16), (0, 34, 0), mat_plain('hall', '#14141c', rough=0.8))
    # the main stage at 26 m
    box('Stage', (18, 5, 1.2), (0, 27, 0), mat_plain('stage', '#1a1a1e', rough=0.3))
    panel('Main LED', (16, 6.4), (0, 28.6, 1.6), stream_ui('sp-bgs-led', title='AO VIVO', viewers='412K', accent=KICK), glow=2.2, rough=1.0)
    sign_board('BGS sign', 'BRASIL GAME SHOW', (0, 28.4, 8.3), 12, 1.3, '#0a0a14', '#ffffff', glow=1.8)
    led_strip('Stage edge', -9, 9, 24.48, 1.2, PURPLE, strength=14, light=400)
    # booths either side at 18 m
    for x, c, label in ((-11, '#3a7aff', 'PLAY'), (11, '#ff3a5a', 'DEMO')):
        box(f'Booth {x}', (6, 4, 7), (x, 19, 0), mat_plain(f'booth{x}', '#202030', rough=0.4))
        panel(f'Booth screen {x}', (5.0, 2.8), (x, 16.96, 3.2), banner(f'sp-booth{x}', label, 1000, 560, bg=c, sub='BGS', sub_fg='#ffffff'), glow=2.0, rough=1.0)
        led_strip(f'Booth LED {x}', x - 3, x + 3, 16.95, 6.9, c, strength=12, light=150)
    for k in range(5):
        rod(f'Truss {k}', (-24 + k * 12, 14, 11), (-24 + k * 12, 30, 11), 0.1, mat_plain('truss', '#8a8a90', metal=0.8))
    rod('Truss front', (-30, 18, 11), (30, 18, 11), 0.1, mat_plain('truss', '#8a8a90', metal=0.8))
    for k in range(8):
        spot_light(f'Hall spot {k}', (-21 + k * 6, 18, 10.8), 1400, hexrgb(['#b98aff', '#5ad8ff'][k % 2]), 40, rot=(35, 0, 0))
    area_light('Hall fill', (0, 8, 9), (24, 10), 1200, hexrgb('#c8c8ff'), rot=(20, 0, 0))
    # props: a demo station (left), a queue rope (right)
    P = [box('Demo desk', (1.8, 0.7, 0.75), (-4.2, 7.0, 0), mat_plain('demo-desk', '#ffffff', rough=0.4)),
         panel('Demo monitor', (1.0, 0.6), (-4.2, 7.1, 0.85), stream_ui('sp-demo', title='DEMO', viewers='2.1K', accent=PURPLE), glow=1.6, rough=1.0),
         box('Controller', (0.16, 0.1, 0.04), (-4.0, 6.8, 0.75), mat_plain('pad', '#1a1a1e'))]
    room.prop('Demo station', P)
    Q = [box('Queue post a', (0.08, 0.08, 1.0), (3.6, 7.0, 0), mat_plain('chrome', '#d8d8d8', metal=0.9)),
         box('Queue post b', (0.08, 0.08, 1.0), (5.2, 7.0, 0), mat_plain('chrome', '#d8d8d8', metal=0.9)),
         box('Queue rope', (1.6, 0.04, 0.06), (4.4, 7.0, 0.92), mat_plain('rope', PURPLE, rough=0.6))]
    room.prop('Queue rope', Q)
    crowd(random.Random(43), 12, (-8, 8), (FY - 4, 22), pool=['marina-sato', 'caio-pixel', 'nobru', 'gaules', 'alanzoka', 'cellbit', 'thiago-brasa', 'lari-tavares', 'rafa-kenji'])
    cutout('marina-sato', 0.6, 26.0, h=1.72, z=1.2)
    return room, 'night'


# ======================================================================= D-Edge (night)
def build_dedge():
    """D-Edge: the club in Barra Funda whose back wall is a grid of coloured light, the DJ booth in front of it."""
    streetkit.light_scene('night', samples=48)
    roomkit.world_color(hexrgb('#0a0a14'), 0.3)
    FY = 12.0
    room = make_room('sl-sp-dedge', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('dedge-floor', '#1a1a24', '#16161e', '#2a2a3a', size=0.8, rough=0.2, coat=0.6), depth=30))
    cols = ['#ff2f8a', '#2fd0ff', '#9146ff', '#ffcc29', '#2fff9a']
    for i in range(14):
        for j in range(6):
            c = cols[(i * 3 + j * 2) % 5]
            box(f'Cell {i}-{j}', (1.5, 0.1, 0.85), (-10.4 + i * 1.6, 17.5, 0.3 + j * 1.0), lit(f'cell-{c}', c, 2.4 if (i + j) % 3 else 0.4))
    box('Grid wall', (30, 0.3, 7.0), (0, 17.75, 0), mat_plain('grid-wall', '#08080c', rough=0.4))
    sign_board('Club sign', 'D-EDGE', (7.0, 17.3, 5.6), 2.6, 0.7, '#08080c', '#ffffff', glow=2.2)
    box('DJ booth', (4, 1.4, 1.2), (0, 15.6, 0), mat_plain('booth', '#0e0e14', rough=0.3))
    box('Decks', (2.4, 0.6, 0.08), (0, 15.5, 1.2), mat_plain('decks', '#2a2a30', metal=0.5))
    led_strip('Booth LED', -2, 2, 14.88, 1.1, '#2fd0ff', strength=14, light=200)
    for k in range(4):
        spot_light(f'Club beam {k}', (-6 + k * 4, 8, 6), 1600, hexrgb(cols[k]), 18, rot=(50, 0, (-1) ** k * 10))
    cutout('gustavo-lemos', 0.0, 16.2, h=1.78)
    T = [cyl('High table', 0.4, 1.05, (-4.2, 6.8, 0), mat_plain('table', '#1a1a1e', rough=0.2, metal=0.4), verts=32)]
    T += [cyl(f'Glass {k}', 0.04, 0.14, (-4.4 + k * 0.2, 6.8, 1.05), lit('drink', ['#ff2f8a', '#2fd0ff', '#ffcc29'][k], 1.0), verts=12) for k in range(3)]
    room.prop('High table', T)
    SP = [box('Speaker', (0.9, 0.8, 1.8), (4.6, 7.4, 0), mat_plain('speaker', '#121216', rough=0.5)),
          cyl('Woofer', 0.3, 0.03, (4.6, 6.99, 0.5), mat_plain('cone', '#2a2a30', rough=0.6), rot=(90, 0, 0), verts=32),
          cyl('Tweeter', 0.14, 0.03, (4.6, 6.99, 1.3), mat_plain('cone', '#2a2a30', rough=0.6), rot=(90, 0, 0), verts=24)]
    room.prop('Speaker', SP)
    crowd(random.Random(47), 12, (-7, 7), (FY - 3.4, 14.4), pool=STREAMERS + ['camila-rocha', 'gabi-luz', 'leo-nascimento'])
    return room, 'night'


# ======================================================================= Terraço Itália (golden, the 41st floor)
def build_italia():
    """The Terraço Itália on the 41st floor at sunset: white tablecloths, the long window, and beyond it the whole
    city to the horizon with the Copan's wave below."""
    streetkit.light_scene('golden', samples=48)
    push_sky(4.0)
    FY = 10.0
    room = make_room('sl-sp-italia', seam_for(FY))
    room.floor_catcher(ground(FY, mat_planks('italia-floor', '#8a5a34', '#5a3a20', '#2a1a10'), depth=14))
    # the window wall at 13 m: sill, header and mullions; the city 150 m below it
    for k in range(9):
        box(f'Window mullion {k}', (0.12, 0.12, 3.1), (-8 + k * 2, 13, 0.8), mat_plain('mullion', '#2a2a2e', metal=0.6))
    box('Sill', (30, 0.6, 0.8), (0, 13, 0), mat_plain('sill', '#e8e0d0', rough=0.5))
    box('Header', (30, 0.6, 2.5), (0, 13, 3.9), mat_plain('header', '#e8e0d0', rough=0.5))
    # what you see level from the 41st floor: the city to the horizon, its towers in a warm haze, and the Copan's wave
    # 200 m out, inside the camera's reach and in front of the pushed sky; its painted horizon sits at eye level
    panel('City view', (253, 20), (0, 200, -9.9), city_view('sp-italia-view'), glow=1.0, rough=1.0)
    sign_board('Italia sign', 'TERRAÇO ITÁLIA', (5.6, 12.68, 3.98), 3.6, 0.5, '#1a1a1e', '#e8d0a0', glow=0.6)
    cloth = mat_plain('tablecloth', '#f8f6f0', rough=0.8)
    for x in (-5.5, 5.5):
        cyl(f'Back table {x}', 0.6, 0.76, (x, 11.4, 0), cloth, verts=32)
        cyl(f'Back candle {x}', 0.03, 0.12, (x, 11.4, 0.76), lit('candle', '#ffd8a0', 2.0), verts=12)
    point_light('Candle glow', (-3.6, 6.8, 1.1), 30, (1, .8, .55), 0.05)
    T = [cyl('Table', 0.7, 0.76, (-3.6, 6.8, 0), cloth, verts=48),
         cyl('Wine', 0.04, 0.3, (-3.4, 6.8, 0.76), mat_glass('wine-bottle', '#2a4a2a', 0.05), verts=16),
         cyl('Candle', 0.03, 0.12, (-3.8, 6.8, 0.76), lit('candle', '#ffd8a0', 2.0), verts=12)]
    room.prop('Dinner table', T)
    C = [box('Wine cart', (1.0, 0.5, 0.9), (4.4, 7.0, 0), mat_wood('cart', '#5a3a20', '#3a2414', scale=5, rough=0.3, coat=0.5))]
    for k in range(4):
        C.append(cyl(f'Cart bottle {k}', 0.04, 0.3, (4.1 + k * 0.2, 7.0, 0.9), mat_glass(f'cbottle{k % 2}', ['#3a1a1a', '#2a4a2a'][k % 2], 0.05), verts=12))
    room.prop('Wine cart', C)
    cutout('carol-antunes', 0.6, 8.0, h=1.72)
    cutout('camila-rocha', -5.0, 11.0, h=1.7, flip=True)
    return room, 'golden'


# ======================================================================= Pinheiros Loft (day, your studio)
def build_studio():
    """Your loft in an old Pinheiros warehouse: brick walls, tall steel windows, the streaming desk, a couch for
    guests, the camera and ring light and the subathon clock."""
    streetkit.light_scene('day', samples=48)
    roomkit.world_color(hexrgb('#e8dcc8'), 0.7)
    FY = 9.0
    room = make_room('sl-sp-studio', seam_for(FY))
    room.floor_catcher(ground(FY, mat_planks('loft-floor', '#a87a4a', '#7a5432', '#3a2414'), depth=14))
    box('Brick wall', (30, 0.3, 6), (0, 10.4, 0), streetkit.mat_brick('loft-brick', '#a5543c', '#8a4330', '#cfc2b0'))
    for k, x in enumerate((-4.4, 4.4)):
        box(f'Steel window {k}', (2.6, 0.05, 2.6), (x, 10.22, 1.0), mat_glass('loft-glass', '#d8ecf4', 0.04))
        for g in range(4):
            box(f'Window bar {k}-{g}', (0.05, 0.06, 2.6), (x - 0.975 + g * 0.65, 10.2, 1.0), mat_plain('steel', '#1a1a1e', metal=0.6))
            box(f'Window rail {k}-{g}', (2.6, 0.06, 0.05), (x, 10.2, 1.0 + g * 0.65 + 0.32), mat_plain('steel', '#1a1a1e', metal=0.6))
        area_light(f'Window light {k}', (x, 10.0, 2.3), (2.4, 2.4), 300, hexrgb('#fff4e4'), rot=(90, 0, 0))
    panel('Subathon clock', (1.8, 0.6), (0, 10.22, 3.1), banner('sp-subathon', '23:59:12', 960, 320, bg='#0e0e10', fg=KICK), glow=1.6, rough=1.0)
    panel('Neon', (2.0, 0.55), (0, 10.22, 2.3), banner('sp-loft-neon', 'AO VIVO', 1040, 280, bg='#1a0e2a', fg='#c9b6ff'), glow=2.2, rough=1.0)
    panel('Loft sign', (1.8, 0.4), (0, 10.22, 1.7), banner('sp-loft-name', 'PINHEIROS LOFT', 900, 200, bg='#2a1a14', fg='#f4e8d0'), glow=0.4, rough=0.6)
    for k in range(2):
        box(f'Plant pot {k}', (0.5, 0.5, 0.5), (-6.8 + k * 0.8, 9.6, 0), mat_plain('pot', '#c86a4a', rough=0.7))
        sphere(f'Plant {k}', 0.5, (-6.8 + k * 0.8, 9.6, 0.9), mat_textured('plant', '#4f8f3d', '#36702c', 9, 0.8, bump=0.3), segs=16)
    box('Couch', (3.2, 1.0, 0.45), (2.4, 9.4, 0), mat_textured('couch', '#3a4a5a', '#34424f', 16, 0.9, bump=0.2), bev=0.08)
    box('Couch back', (3.2, 0.3, 0.6), (2.4, 9.85, 0.45), mat_textured('couch', '#3a4a5a', '#34424f', 16, 0.9, bump=0.2), bev=0.08)
    D = [box('Desk', (2.2, 0.9, 0.76), (-3.6, 6.8, 0), mat_wood('desk', '#2a2a2e', '#1a1a1e', scale=4, rough=0.3, coat=0.4)),
         panel('Monitor left', (0.9, 0.52), (-4.1, 7.0, 0.86), stream_ui('sp-loft-mon1', title='AO VIVO', viewers='18.4K', accent=PURPLE), glow=1.6, rough=1.0),
         panel('Monitor right', (0.9, 0.52), (-3.1, 7.0, 0.86), stream_ui('sp-loft-mon2', title='CHAT', viewers='18.4K', accent=KICK), glow=1.6, rough=1.0),
         box('Keyboard', (0.5, 0.16, 0.03), (-3.6, 6.6, 0.76), mat_plain('kb', '#1a1a1e')),
         cyl('Mic arm', 0.02, 0.5, (-2.7, 6.7, 0.76), mat_plain('arm', '#1a1a1e', metal=0.6), verts=12)]
    room.prop('Streaming desk', D)
    room.prop('Camera', tripod_cam('Loft camera', 3.6, 6.8) + ring_light('Loft ring', 4.6, 7.2))
    cutout('lari-tavares', 2.0, 9.2, h=1.7, flip=True)
    return room, 'day'


# ======================================================================= Faria Lima (day)
def build_farialima():
    """Faria Lima's plaza: glass towers of the money district, a red sculpture, bike-share docks and people in
    lanyards on their lunch break."""
    streetkit.light_scene('day', samples=48)
    push_sky(2.4)
    FY = 12.0
    room = make_room('sl-sp-farialima', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('fl-plaza', '#d8d4cc', '#cfcac0', '#a8a49c', size=1.0, rough=0.35, coat=0.2), depth=60))
    for k, (x, y, w, h, c) in enumerate(((-16, 44, 12, 15, '#9cb8cc'), (-1, 54, 12, 20, '#7a9ab0'), (14, 46, 11, 14, '#a8c4d4'), (28, 58, 10, 19, '#8aa8bc'))):
        box(f'Tower {k}', (w, 8, h), (x, y, 0), mat_glass(f'fl-glass{k}', c, 0.06))
        for f in range(int(h / 1.2)):
            box(f'Tower band {k}-{f}', (w, 0.04, 0.12), (x, y - 4.02, 0.6 + f * 1.2), mat_plain('fl-band', '#3a4a58', metal=0.4))
    box('Lobby', (16, 0.3, 4.0), (-1, 49.9, 0), mat_glass('lobby', '#dfeef2', 0.03))
    sign_board('Building sign', 'FARIA LIMA', (-1, 49.6, 4.3), 6.0, 0.9, '#1f3f6a', '#ffffff', glow=0.3)
    skyline(90, -60, 60, seed=61, hmin=14, hmax=26, walls=('#c8d8e2', '#b8c8d4', '#d8e2e8', '#a8bccb'))
    bpy.ops.mesh.primitive_torus_add(major_radius=1.6, minor_radius=0.4, location=(7, 24, 2.6), rotation=(math.radians(90), 0, math.radians(20)))
    sc = bpy.context.active_object
    sc.name = 'Sculpture'
    sc.data.materials.append(mat_plain('sculpture', '#d23a2a', rough=0.3, metal=0.4))
    box('Sculpture base', (1.4, 1.4, 0.6), (7, 24, 0), mat_plain('base', '#e8e4dc', rough=0.5))
    for k, (x, y) in enumerate(((-12, 26), (16, 30), (-24, 34))):
        tree(f'Plaza tree {k}', x, y, h=6.5, r=2.6, seed=60 + k)
    T = [cyl('Cafe table', 0.45, 0.74, (-4.0, 6.8, 0), mat_plain('cafe-top', '#f4f4f2', rough=0.3), verts=32),
         box('Laptop', (0.36, 0.26, 0.02), (-4.0, 6.8, 0.74), mat_plain('laptop', '#b8bcc2', metal=0.7)),
         cyl('Coffee', 0.04, 0.1, (-3.7, 6.7, 0.74), mat_plain('cup', '#ffffff', rough=0.3), verts=16)]
    room.prop('Cafe table', T)
    B = [box('Dock', (2.0, 0.3, 0.9), (4.4, 7.4, 0), mat_plain('dock', '#e8541e', rough=0.4)),
         box('Dock screen', (0.3, 0.05, 0.3), (3.6, 7.24, 0.6), lit('dock-screen', '#c8f0ff', 1.0))]
    room.prop('Bike dock', B)
    crowd(random.Random(53), 12, (-9, 9), (FY - 2.6, 26), pool=['carol-antunes', 'fernanda-reis', 'gustavo-lemos', 'felipe-neto', 'camila-rocha', 'leo-nascimento'])
    cutout('fernanda-reis', 1.4, 8.0, h=1.72)
    return room, 'day'


# ======================================================================= Estadão (night, 4 AM)
def build_estadao():
    """Estadão at four in the morning: the long red counter under strip lights, the menu and the yellow sign, the
    pernil on the carving board and Dona Cida behind the counter."""
    streetkit.light_scene('night', samples=48)
    roomkit.world_color(hexrgb('#141828'), 0.4)
    FY = 10.0
    room = make_room('sl-sp-estadao', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('estadao-floor', '#d8d0c0', '#c8c0b0', '#8a8478', size=0.4, rough=0.3, coat=0.3), depth=16))
    box('Back wall', (30, 0.3, 4.2), (0, 12.6, 0), mat_tiles('estadao-wall', '#f4f0e6', '#ece6d8', '#c8c0b0', size=0.2, rough=0.3, coat=0.4))
    box('Ceiling', (30, 12, 0.2), (0, 7, 4.0), mat_plain('ceiling', '#e8e4dc', rough=0.6))
    for k in range(5):
        box(f'Strip light {k}', (2.0, 0.2, 0.06), (-8 + k * 4, 10, 3.95), lit('strip', '#f4f8ff', 6))
        area_light(f'Strip {k}', (-8 + k * 4, 10, 3.8), (2.0, 0.3), 260, hexrgb('#f4f8ff'), rot=(180, 0, 0))
    panel('Menu board', (4.4, 1.0), (1.6, 12.42, 2.3), banner('sp-estadao-menu', 'PERNIL · BAURU · FILÉ', 1760, 400, bg='#1a1a1e', fg=SP_YELLOW, sub='ABERTO 24 HORAS', sub_fg='#ffffff'), glow=0.8, rough=1.0)
    sign_board('Estadao sign', 'ESTADÃO', (-4.4, 12.42, 2.4), 2.6, 0.7, SP_YELLOW, '#c8102e', glow=0.8)
    box('Counter', (14, 0.8, 1.05), (0, 11.0, 0), mat_plain('counter', '#c8102e', rough=0.4))
    box('Counter top', (14.2, 0.9, 0.05), (0, 11.0, 1.05), mat_plain('steel-top', '#d8d8d8', metal=0.8, rough=0.2))
    for k in range(7):
        cyl(f'Stool {k}', 0.22, 0.75, (-6 + k * 2, 10.2, 0), mat_plain('stool', '#c8102e', rough=0.4), verts=20)
    cutout('dona-cida', 2.6, 11.9, h=1.68)
    P = [box('Board stand', (1.1, 0.7, 0.9), (-4.0, 6.8, 0), mat_plain('steel', '#c8c8c8', metal=0.8, rough=0.3)),
         box('Carving board', (1.0, 0.6, 0.05), (-4.0, 6.8, 0.9), mat_wood('board', '#c49a5a', '#8a6a3a', scale=8)),
         sphere('Pernil', 0.3, (-4.0, 6.8, 1.12), mat_textured('pernil', '#8a4a2a', '#6a3a1a', 12, 0.6), scale=(1.4, 1, 0.7), segs=24)]
    room.prop('Carving board', P)
    S2 = [box('Side table', (0.8, 0.6, 0.9), (4.2, 6.8, 0), mat_plain('side-steel', '#c8c8c8', metal=0.8, rough=0.3)),
          box('Sandwich plate', (0.4, 0.4, 0.02), (4.2, 6.8, 0.9), mat_plain('plate', '#ffffff', rough=0.2)),
          box('Sandwich', (0.3, 0.16, 0.16), (4.2, 6.8, 0.92), mat_plain('bread', '#d8a060', rough=0.6))]
    room.prop('Sandwich', S2)
    crowd(random.Random(59), 4, (-6, 6), (9.4, 9.8), pool=['thiago-brasa', 'juninho-moto', 'gaules', 'bia-mota', 'casimiro'])
    return room, 'night'


# ======================================================================= Guarulhos Airport (day, arrivals)
def build_gru():
    """GRU's Terminal 3 arrivals hall: the glass wall onto the apron, the arrivals board, the doors fans crowd round,
    and a jet outside."""
    streetkit.light_scene('day', samples=48)
    roomkit.world_color(hexrgb('#e8eef4'), 0.9)
    push_sky(2.0)
    FY = 14.0
    room = make_room('sl-sp-gru', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('gru-floor', '#e8e6e0', '#dedcd6', '#b8b6b0', size=1.2, rough=0.2, coat=0.5), depth=16))
    for k in range(13):
        box(f'Glass mullion {k}', (0.12, 0.12, 9.0), (-18 + k * 3, 21, 0), mat_plain('mullion', '#d8dce0', metal=0.6))
    box('Glass wall', (60, 0.05, 9.0), (0, 21, 0), mat_glass('gru-glass', '#e8f4f8', 0.02))
    box('Roof', (60, 20, 0.4), (0, 12, 9.0), mat_plain('gru-roof', '#f4f4f2', rough=0.5))
    plane('Apron', (300, 120), (0, 80, -0.02), mat_textured('apron', '#9a9c9e', '#8e9092', 12, 0.8))
    jet = mat_plain('jet-white', '#f4f6f8', rough=0.3)
    cyl('Fuselage', 2.2, 34, (4, 46, 2.6), jet, rot=(0, 90, 0), verts=32)
    box('Wing', (7, 30, 0.3), (6, 50, 2.0), jet)
    box('Tail', (4.5, 0.4, 7), (-11, 46, 3.6), mat_plain('jet-tail', '#1f9a57', rough=0.4))
    box('Tail stripe', (4.5, 0.45, 1.4), (-11, 46, 7.0), mat_plain('jet-yellow', SP_YELLOW, rough=0.4))
    for k in range(6):
        cyl(f'Jet window {k}', 0.16, 0.1, (10 - k * 2.4, 43.8, 3.0), mat_plain('jetwin', '#2a3038'), rot=(90, 0, 0), verts=12)
    panel('Arrivals board', (7.0, 2.2), (-5.4, 20.8, 4.6), banner('sp-arrivals', 'CHEGADAS · ARRIVALS', 1900, 600, bg='#0e1a2a', fg=SP_YELLOW, sub='MIAMI · LONDON · TOKYO · LAGOS', sub_fg='#ffffff'), glow=1.2, rough=1.0)
    sign_board('GRU sign', 'GUARULHOS AIRPORT', (6.2, 20.8, 6.4), 6.4, 0.8, '#ffffff', '#1d4f91', glow=0.3)
    box('Arrival doors', (5, 0.3, 3.0), (6.2, 20.6, 0), mat_glass('doors', '#cfe4ec', 0.03))
    box('Door frame', (5.4, 0.35, 0.3), (6.2, 20.6, 3.0), mat_plain('door-frame', '#c8ccd0', metal=0.6))
    L = [box('Trolley base', (0.9, 0.5, 0.05), (-4.0, 7.0, 0.2), mat_plain('trolley', '#c8c8c8', metal=0.7)),
         box('Suitcase', (0.6, 0.3, 0.8), (-4.0, 7.0, 0.25), mat_plain('suitcase', '#2a5a8a', rough=0.3), bev=0.04),
         box('Bag', (0.5, 0.3, 0.3), (-4.0, 7.0, 1.05), mat_plain('bag', '#1a1a1e', rough=0.6), bev=0.04),
         rod('Trolley handle', (-4.45, 7.0, 0.2), (-4.55, 7.0, 1.2), 0.02, mat_plain('trolley', '#c8c8c8', metal=0.7))]
    room.prop('Trolley', L)
    W = [box('Barrier', (2.4, 0.06, 1.0), (4.4, 7.4, 0), mat_plain('barrier', '#d8d8d8', metal=0.7)),
         panel('Welcome sign', (1.2, 0.6), (4.4, 7.34, 1.1), banner('sp-welcome', 'BEM-VINDO!', 600, 300, bg='#ffffff', fg='#1f9a57'), glow=0.2)]
    room.prop('Welcome barrier', W)
    crowd(random.Random(61), 12, (-8, 8), (FY - 4, 19.4))
    cutout('juninho-moto', 1.2, 8.0, h=1.74, flip=True)
    return room, 'day'


SCENES = {k[6:]: v for k, v in globals().items() if k.startswith('build_') and callable(v) and getattr(v, '__module__', None) == __name__}

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    which = [a for a in args if not a.startswith('--')] or list(SCENES)
    for name in which:
        S.PEOPLE.clear()
        r, mode = SCENES[name]()
        if roomkit.QUICK:
            bpy.context.scene.cycles.samples = 12
        r.render()
        r.export(bloom=0.3 if mode == 'night' else 0.12, post=S.people_post(mode) if S.PEOPLE else None)
        S.grade(r.id, mode)
