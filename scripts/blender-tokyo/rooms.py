"""Streamer Life's Tokyo: each place on the Tokyo map gets its own room, built and rendered in Blender in the Classic
rooms' layer format (Wall and Floor layers plus transparent prop layers the characters stand in front of).

    python scripts/blender-tokyo/rooms.py -- [scramble shibuyasky donki ...] [--quick] [--check]

Needs the `bpy` wheel (Blender 5.x) with Pillow and numpy importable, and a Japanese font for the signs (IPAGothic on
Linux, Hiragino on a Mac). Each room writes assets/scene/locations/sl-tokyo-<room>/ and a preview to
outputs/going-live/; the EXPORTED lines are the src/classic/cities/sl_tokyo.tsx room entries
(scripts/blender-tokyo/emit.py writes them). The people are Tokyo's own (strategy/stream-cities/sl_tokyo.js), baked from
the game's Rive rig by scripts/build-stream-people.mjs sl_tokyo and stood in after the render.

Look: real Tokyo, clean and bright by day, lit by what's in it at night (shop fronts, lanterns, fridges, screens).
Signs carry the place's own name exactly as the map pin says it, with the Japanese the real place uses.
"""
import math, os, random, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'blender-going-live'))
import scenes as S                    # noqa: E402  (Going Live's kit: people, panels, banners, LED strips)
from scenes import *                  # noqa: F401,F403,E402
import streetkit, roomkit             # noqa: E402
import bpy                            # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
S.NPC_POSES = os.path.join(roomkit.ROOT, 'assets', 'city', 'sl_tokyo', 'people')   # Tokyo's people (scripts/build-stream-people.mjs)
JP_FONTS = ['/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', '/usr/share/fonts/truetype/fonts-japanese-gothic.ttf',
            '/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc', '/System/Library/Fonts/Hiragino Sans GB.ttc']
JP = next((f for f in JP_FONTS if os.path.exists(f)), None)

STREAMERS = ['hikakin', 'kato-junichi', 'shaka', 'aoi-takeda', 'sora-hayashi', 'dayo-adeyemi']
CREATORS = ['cdawgva', 'gigguk', 'chris-broad', 'paolo-fromtokyo', 'tokyo-lens-norm', 'ren-morita']
OTAKU = ['kenta-ishii', 'kaito-mori', 'sakura-ito', 'rina-matsuda', 'gigguk', 'shaka']
STREET = ['yuka-kinoshita', 'mika-sato', 'yui-fujimoto', 'daichi-okabe', 'emi-kobayashi', 'paolo-fromtokyo']
NIGHT = ['takumi-ono', 'haruka-nishimura', 'jun-arai', 'emi-kobayashi', 'cdawgva', 'sora-hayashi']
EVERYONE = sorted(set(STREAMERS + CREATORS + OTAKU + STREET + NIGHT))

SKY_TOKYO = [(0.0, '#EEF3F6'), (0.4, '#D2E4EF'), (1.0, '#9EC3DE')]
SKY_GOLD = [(0.0, '#FFC27E'), (0.18, '#F9A877'), (0.4, '#E79A92'), (0.7, '#A992B8'), (1.0, '#6E7CB0')]
SKY_DUSK = [(0.0, '#F7C9A0'), (0.2, '#C7A3B8'), (0.55, '#6F78A8'), (1.0, '#283462')]
SKY_NIGHT = [(0.0, '#2A3352'), (0.3, '#18203A'), (1.0, '#0B1024')]


# ---------------------------------------------------------------- light
def light(mode, samples=48):
    """Tokyo's light: a pale, clean sky by day; golden over the bay; a blue dusk; navy nights lit by the street."""
    sc = roomkit.reset(samples=samples, exposure={'day': -0.7, 'golden': 0.0, 'dusk': 0.0, 'night': 0.2, 'inside': -0.2}[mode])
    if mode == 'day':
        roomkit.world_color(hexrgb('#CFE1EE'), 1.1)
        sun_light('Sun', (50, 0, -38), 5.2, hexrgb('#FFF4E6'), 1.4)
        streetkit.sky_gradient(SKY_TOKYO, strength=1.5)
    elif mode == 'golden':
        roomkit.world_color(hexrgb('#C8B4C8'), 0.8)
        sun_light('Sun', (78, 0, -60), 5.5, hexrgb('#FFBE7A'), 1.5)
        streetkit.sky_gradient(SKY_GOLD, strength=1.4, span=1.9)
    elif mode == 'dusk':
        roomkit.world_color(hexrgb('#7C86B0'), 0.6)
        sun_light('Sun', (86, 0, -62), 1.4, hexrgb('#FFB088'), 2.0)
        streetkit.sky_gradient(SKY_DUSK, strength=1.2, span=1.6)
    elif mode == 'night':
        roomkit.world_color(hexrgb('#1E2846'), 0.7)
        sun_light('Moon', (-58, 0, -32), 0.15, hexrgb('#AFC0E8'), 1.5)
        streetkit.sky_gradient(SKY_NIGHT, strength=0.9)
    else:                                   # indoors: no sky, the room's own lights do the work
        roomkit.world_color(hexrgb('#E6E8EC'), 0.35)
    roomkit.camera(streetkit.CAM_H, streetkit.HORIZON, streetkit.LENS)
    return sc


def far_sky(stops, strength=1.4, span=1.9, y=7000):
    """Swap the 60 m sky for one far enough out that a bay, a bridge or a whole city fits in front of it."""
    old = bpy.data.objects.get('Sky')
    if old:
        bpy.data.objects.remove(old)
    k = y / 60
    return streetkit.sky_gradient(stops, y=y, width=200 * k, height=70 * k, strength=strength, span=span)


# ---------------------------------------------------------------- signs and surfaces
def jfont(size, latin=False):
    from PIL import ImageFont
    if latin or not JP:
        return S.font(size)
    return ImageFont.truetype(JP, size)


def sign(name, lines, w, h, bg, fg='#ffffff', vertical=False, border=None, latin_sub=None, sub_fg=None):
    """A painted sign texture: Japanese and/or English lines, fitted to the board; `vertical` stacks one character per row
    (the hanging signs on every Tokyo building)."""
    pw, ph = int(w * 320), int(h * 320)

    def draw(im, d):
        d.rectangle((0, 0, pw, ph), fill=bg)
        if border:
            d.rectangle((6, 6, pw - 6, ph - 6), outline=border, width=max(4, pw // 90))
        if vertical:
            chars = list(lines[0])
            size = int(min(pw * 0.72, ph * 0.86 / max(1, len(chars))))
            f = jfont(size)
            y = (ph - size * len(chars)) / 2
            for c in chars:
                tw = d.textlength(c, font=f)
                d.text(((pw - tw) / 2, y), c, font=f, fill=fg)
                y += size
            return
        rows = [l for l in lines if l]
        main = 0.62 if latin_sub else 0.8
        each = ph * main / len(rows)
        y = ph * (0.08 if latin_sub else 0.1)
        for l in rows:
            latin = all(ord(c) < 0x2E80 for c in l)
            f = jfont(int(each * 0.82), latin)
            tw = d.textlength(l, font=f)
            while tw > pw * 0.9:
                f = jfont(int(f.size * 0.92), latin)
                tw = d.textlength(l, font=f)
            d.text(((pw - tw) / 2, y + (each - f.size) / 2), l, font=f, fill=fg)
            y += each
        if latin_sub:
            f = jfont(int(ph * 0.2), True)
            tw = d.textlength(latin_sub, font=f)
            while tw > pw * 0.9:
                f = jfont(int(f.size * 0.92), True)
                tw = d.textlength(latin_sub, font=f)
            d.text(((pw - tw) / 2, ph * 0.72), latin_sub, font=f, fill=sub_fg or fg)
    return tex(name, pw, ph, draw)


def board(name, lines, loc, w, h, bg, fg='#ffffff', glow=0.4, **k):
    """A sign facing the camera, its bottom centre at loc."""
    return panel(name, (w, h), loc, sign(S.slug(name), lines, w, h, bg, fg, **k), glow=glow, rough=0.5)


def windows_tex(name, cols, rows, frame, glass, lit_share=0.0, lit_col='#ffe6b8', seed=1):
    """A facade's window grid as a texture (cheap, and it reads at a distance)."""
    rnd = random.Random(seed)
    pw, ph = cols * 64, rows * 80

    def draw(im, d):
        d.rectangle((0, 0, pw, ph), fill=frame)
        for r in range(rows):
            for c in range(cols):
                g = lit_col if rnd.random() < lit_share else glass
                d.rectangle((c * 64 + 8, r * 80 + 12, c * 64 + 56, r * 80 + 68), fill=g)
    return tex(name, pw, ph, draw)


def facade(name, x, y, w, h, frame='#d9d6cf', glass='#8fa8ba', lit_share=0.0, glow=0.0, seed=1, z=0.0):
    """A building front: a box for depth and a window-grid face toward the camera."""
    box(name + ' body', (w, 4, h), (x, y + 2.0, z), mat_plain(S.slug(name) + '-body', frame, rough=0.7))
    cols, rows = max(2, int(w / 1.4)), max(2, int(h / 3.2))
    return panel(name + ' face', (w, h), (x, y - 0.01, z), windows_tex(S.slug(name) + '-win', cols, rows, frame, glass, lit_share, seed=seed), glow=glow, rough=0.6)


def asphalt(name='asphalt'):
    return mat_textured(name, '#55585c', '#4a4d51', 22, 0.85, bump=0.12)


def ground(FY, mat, depth=40, width=80):
    return plane('Floor', (width, depth), (0, FY - depth / 2 + 6, 0), mat)


def crowd(rnd, n, xs, ys, pool=EVERYONE, hmin=1.6, hmax=1.82, keep_clear=(-0.6, 2.6), behind=None):
    """Tokyo's people standing about, kept off the spots the player and their companion stand in."""
    placed = 0
    while placed < n:
        x, y = rnd.uniform(*xs), rnd.uniform(*ys)
        if keep_clear and keep_clear[0] < x < keep_clear[1] and y < 7.0:
            continue
        cutout(rnd.choice(pool), x, y, h=rnd.uniform(hmin, hmax), pose=rnd.choice(('hip', 'hips')), flip=rnd.random() < .5, behind=behind)
        placed += 1


def lantern(name, x, y, z, color='#e8442e', r=0.28, h=0.62, glow=3.0, label=None):
    """A paper chochin lantern, lit from inside."""
    o = [cyl(name, r, h, (x, y, z), lit(name + '-paper', color, glow), verts=24, r2=r * 0.98),
         cyl(name + ' cap', r * 0.6, 0.06, (x, y, z + h), mat_plain('lantern-cap', '#1a1a1a')),
         cyl(name + ' base', r * 0.6, 0.06, (x, y, z - 0.06), mat_plain('lantern-cap', '#1a1a1a'))]
    if glow > 1:
        o.append(point_light(name + ' glow', (x, y - 0.3, z + h / 2), 25 * glow, hexrgb(color), r))
    return o


def vending(name, x, y, color='#e8eef2', drinks=True, rot=0):
    """A Japanese drinks machine: a lit window of bottles over the buttons."""
    o = [box(name, (1.0, 0.75, 1.83), (x, y, 0), mat_plain(name + '-body', color, rough=0.35), bev=0.03, rot=(0, 0, rot)),
         box(name + ' window', (0.86, 0.04, 0.9), (x, y - 0.38, 0.82), lit(name + '-win', '#f4f8ff', 1.6), rot=(0, 0, rot))]
    if drinks:
        rnd = random.Random(name)
        for r in range(3):
            for c in range(7):
                o.append(cyl(f'{name} can {r}{c}', 0.045, 0.2, (x - 0.36 + c * 0.12, y - 0.41, 0.88 + r * 0.29),
                             mat_plain(f'can{(r * 7 + c) % 6}', ['#e23a2f', '#2a6fd0', '#f2c230', '#3aa25a', '#ffffff', '#8a4a2a'][(r * 7 + c) % 6], rough=0.3, metal=0.3), verts=12))
    return o


def tree(name, x, y, h=6.0, crown=2.4, color='#5f9a4a', seed=1):
    rnd = random.Random(seed)
    o = [cyl(name + ' trunk', 0.16, h * 0.55, (x, y, 0), mat_plain('trunk', '#5a4636', rough=0.9), verts=12)]
    for k in range(5):
        o.append(sphere(f'{name} crown {k}', crown * rnd.uniform(0.55, 0.8),
                        (x + rnd.uniform(-0.6, 0.6) * crown * 0.6, y + rnd.uniform(-0.3, 0.3), h * 0.62 + rnd.uniform(0, 0.6) * crown),
                        mat_textured(S.slug(name) + '-leaf', color, '#3f6e34' if color != '#e3b43a' else '#c98f22', 14, 0.8, bump=0.3), segs=16))
    return o


def grade(room_id, mode):
    """Tokyo's grade on every exported layer, the same on each so props match the set: clean and slightly cool, a little
    warmth in the highlights, soft haze at the horizon."""
    import json, numpy as np
    from PIL import Image
    out = os.path.join(roomkit.ROOT, 'assets', 'scene', 'locations', room_id)
    meta = json.load(open(os.path.join(S.OUT, room_id + '.json')))
    cool = np.array((0.86, 0.9, 1.0))
    warm = np.array({'day': (1.0, 0.98, 0.94), 'golden': (1.0, 0.9, 0.78), 'dusk': (1.0, 0.9, 0.86), 'night': (1.0, 0.92, 0.84), 'inside': (1.0, 0.98, 0.95)}[mode])
    haze_col = np.array({'day': (0.94, 0.96, 0.98), 'golden': (1.0, 0.86, 0.72), 'dusk': (0.86, 0.78, 0.86), 'night': (0.25, 0.3, 0.48), 'inside': (1, 1, 1)}[mode])
    haze_amt = {'day': 0.08, 'golden': 0.1, 'dusk': 0.08, 'night': 0.08, 'inside': 0.0}[mode]
    for e in meta:
        p = os.path.join(out, e['file'])
        im = Image.open(p)
        a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
        rgb = a[..., :3]
        lum = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        sh = np.clip(1 - lum * 2.0, 0, 1)[..., None]
        rgb = rgb * (1 - 0.18 * sh) + rgb * cool * 0.18 * sh
        hi = np.clip((lum - 0.55) * 2, 0, 1)[..., None]
        rgb = rgb * (1 - 0.2 * hi) + rgb * warm * 0.2 * hi
        rgb = rgb * 0.96 + 0.025
        ys = np.arange(e['y'], e['y'] + a.shape[0], dtype=np.float32)
        band = np.exp(-((ys - streetkit.HORIZON) / 260.0) ** 2)[:, None, None]
        rgb = rgb * (1 - haze_amt * band) + haze_col * haze_amt * band
        a[..., :3] = np.clip(rgb, 0, 1)
        res = Image.fromarray((a * 255).astype(np.uint8), 'RGBA')
        res = res.convert(im.mode) if im.mode in ('RGB', 'RGBA') else res
        res.save(p, optimize=True)


# ======================================================================= Shibuya Scramble Crossing (day)
def build_scramble():
    """Out on the crossing with the lights red for the cars: zebra stripes every way, the screens over the station
    square, the department-store cylinder and a thousand people crossing at once."""
    light('day')
    FY = 21.0
    room = make_room('sl-tokyo-scramble', seam_for(FY))
    room.floor_catcher(ground(FY, asphalt(), depth=70))
    white = mat_plain('zebra', '#eeeeea', rough=0.6)
    for k in range(-16, 17):                      # the stripes running toward the station
        box(f'Zebra A {k}', (0.45, 8.0, 0.006), (k * 0.9, 8.8, 0), white)
    # the far crossing, at right angles
    for k in range(4):
        box(f'Zebra B {k}', (40, 0.45, 0.006), (0, 14.4 + k * 0.9, 0), white)
    for k in range(-8, 9):                        # the diagonal that makes it the scramble
        box(f'Zebra C {k}', (0.45, 5.0, 0.006), (k * 1.27 + 9, 15.0, 0), white, rot=(0, 0, 45))
    box('Kerb', (90, 0.3, 0.15), (0, FY - 1.4, 0), mat_plain('kerb', '#b8b6b0', rough=0.8))
    plane('Pavement', (90, 30), (0, FY + 13.5, 0.15), mat_tiles('pave', '#bdb9b1', '#b2aea6', '#8f8b84', size=0.5, rough=0.6))
    # the buildings round the square: the station building, the glass front with its screens, the cylinder
    facade('Station building', -14, FY + 1, 14, 12, '#cfd2d4', '#6f8aa0', seed=2)
    box('Station canopy', (14, 2.0, 0.25), (-14, FY - 0.2, 3.2), mat_plain('canopy', '#3a4048', rough=0.4))
    box('Station glow', (13, 0.05, 2.8), (-14, FY + 0.95, 0.2), lit('station-glow', '#fff2dc', 1.2))
    board('Station sign', ['渋谷駅'], (-14, FY - 1.25, 3.5), 3.6, 0.9, '#1d5c3a', glow=0.3, latin_sub='Shibuya Station')
    facade('Glass front', 0.5, FY + 1, 12, 16, '#2e3a46', '#4d6a84', seed=3)
    panel('Big screen', (8.0, 4.4), (0.5, FY + 0.9, 3.3), stream_ui('tk-scr-screen', title='LIVE', viewers='1.2M', scene='#e8463f', accent='#e8463f'), glow=2.2, rough=1.0)
    panel('Screen band', (11.0, 0.9), (0.5, FY + 0.9, 2.25), sign('scr-band', ['SHIBUYA SCRAMBLE  渋谷スクランブル交差点'], 11.0, 0.9, '#111418', '#ffffff'), glow=1.6, rough=1.0)
    for k, (x, c) in enumerate(((-3.5, '#fff0d8'), (0.5, '#e8f4ff'), (4.5, '#fff0d8'))):
        box(f'Shop window {k}', (3.6, 0.05, 1.8), (x, FY - 0.02, 0.2), lit(f'shop{k}', c, 1.1))
    cyl('Cylinder', 4.5, 24, (13.5, FY + 4.8, 0), mat_plain('cyl', '#e9e6df', rough=0.5), verts=64)
    for k in range(6):
        cyl(f'Cylinder band {k}', 4.54, 0.3, (13.5, FY + 4.8, 2.9 + k * 3.4), mat_plain('cyl-band', '#9aa4ac', rough=0.4, metal=0.4), verts=64)
    panel('Cylinder sign', (2.2, 6.4), (10.1, FY + 1.5, 1.4), sign('cyl-sign', ['ＳＨＩＢＵＹＡ'], 2.2, 6.4, '#d8433a', '#ffffff', vertical=True), glow=0.6)
    box('Cylinder doors', (5, 0.05, 2.6), (13.5, FY + 0.28, 0.15), lit('cyl-doors', '#fff2e0', 1.0))
    facade('Back right', 25, FY + 3, 11, 24, '#d6d0c6', '#8aa0b2', seed=5)
    facade('Back left', -28, FY + 4, 11, 22, '#bfc4c8', '#7790a6', seed=6)
    for k, x in enumerate((-20, -8, 7.5, 19)):
        streetkit.streetlight(f'Lamp {k}', x, FY - 1.0, h=6.0, lit=False)
    rnd = random.Random(7)
    crowd(rnd, 22, (-14, 14), (10.0, 17.0))
    crowd(rnd, 5, (-9, -2.5), (8.0, 9.5))
    # props: the pedestrian signal (left), the guard rail (right)
    pole = mat_plain('pole', '#9aa0a4', metal=0.6, rough=0.4)
    P = [cyl('Signal pole', 0.07, 3.6, (-3.3, 7.0, 0), pole, verts=16),
         box('Signal head', (0.36, 0.3, 0.8), (-3.3, 6.88, 2.5), mat_plain('sig-head', '#2a2d30', rough=0.4)),
         box('Signal blue', (0.26, 0.02, 0.26), (-3.3, 6.72, 2.55), lit('sig-blue', '#3fd4b8', 6)),
         box('Signal red off', (0.26, 0.02, 0.26), (-3.3, 6.72, 2.9), mat_plain('sig-off', '#5a2a2a'))]
    room.prop('Signal', P)
    R = [box('Rail top', (3.4, 0.06, 0.06), (5.0, 7.6, 0.9), mat_plain('rail', '#e8e6e0', metal=0.4))]
    for k in range(5):
        R.append(rod(f'Rail post {k}', (3.4 + k * 0.8, 7.6, 0), (3.4 + k * 0.8, 7.6, 0.9), 0.03, mat_plain('rail', '#e8e6e0', metal=0.4)))
    room.prop('Guard rail', R)
    return room, 'day'


# ======================================================================= Shibuya Sky (golden hour, on the roof)
def build_shibuyasky():
    """The open roof of Scramble Square at sunset: the glass parapet, the wooden deck, hammocks, and Tokyo laid out
    230 metres below to the horizon."""
    light('golden')
    FY = 8.0
    room = make_room('sl-tokyo-shibuyasky', seam_for(FY))
    room.floor_catcher(ground(FY, mat_planks('deck', '#a9886a', '#8a6c52', '#4a3a2c', plank=(2.4, 0.14)), depth=20))
    glass = mat_glass('parapet', '#e6f2f6', 0.02)
    for k in range(-8, 9):
        box(f'Parapet {k}', (1.96, 0.04, 1.6), (k * 2.0, FY, 0), glass)
        box(f'Parapet post {k}', (0.05, 0.08, 1.62), (k * 2.0 + 1.0, FY, 0), mat_plain('post', '#c8ccd0', metal=0.7))
    box('Parapet rail', (34, 0.1, 0.06), (0, FY, 1.6), mat_plain('post', '#c8ccd0', metal=0.7))
    # the city far below, out to the horizon: from 230 m up, looking out, the streets are a band just under the sky
    far_sky(SKY_GOLD)
    rnd = random.Random(4)
    city = [mat_plain(f'city{k}', c, rough=0.6) for k, c in enumerate(('#c9b6a8', '#b8a69c', '#d8c4b0', '#a8a0a4', '#e0cdb8', '#8e8a94'))]
    for k in range(700):
        d = 600 * math.exp(rnd.uniform(0, math.log(10)))
        x = rnd.uniform(-0.8, 0.8) * d
        h = rnd.uniform(15, 60) * (2.5 if rnd.random() < 0.08 else 1)
        box(f'City {k}', (rnd.uniform(25, 70) * d / 1500 + 20, 40, h), (x, FY + d, -230), rnd.choice(city))
    plane('City ground', (40000, 12000), (0, FY + 6000, -230), mat_plain('city-ground', '#a89890', rough=0.9))
    plane('Bay', (40000, 8000), (6000, FY + 10000, -229.5), mat_water('bay-gold', deep='#d0987a'))
    tw = mat_plain('tower-red', '#e2582f', rough=0.5)
    TX, TY = 900, FY + 2400
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        rod(f'Tower leg {k}', (TX + 40 * math.cos(a), TY + 40 * math.sin(a), -230), (TX, TY, 20), 4, tw)
    rod('Tower mast', (TX, TY, 20), (TX, TY, 103), 2.5, tw)
    box('Tower deck', (30, 30, 10), (TX, TY, -90), mat_plain('tower-white', '#f2efe8'))
    board('Sky sign', ['SHIBUYA SKY'], (-6.5, FY - 0.3, 1.65), 2.6, 0.45, '#1b2028', '#f2e6d4', glow=0.5)
    rnd = random.Random(12)
    crowd(rnd, 7, (-9, 9), (FY - 1.8, FY - 0.6), pool=STREAMERS + NIGHT)
    # props: a hammock frame (left), a low bench with a phone tripod (right)
    H = [sphere(f'Bean bag {k}', 0.42, (-4.4 + k * 1.0, 6.3 + k * 0.2, 0.28), mat_plain(f'beanbag{k}', ['#e8e2d6', '#2f3a4a'][k], rough=0.9, sheen=0.4), scale=(1, 1, 0.62), segs=24) for k in range(2)]
    room.prop('Bean bags', H)
    B = [box('Bench', (2.2, 0.6, 0.42), (4.6, 6.4, 0), mat_wood('bench-wood', '#b08560', '#7a5a3e', scale=4)),
         rod('Tripod', (4.0, 6.3, 0.42), (4.0, 6.3, 1.2), 0.012, mat_plain('tripod', '#1a1a1a', metal=0.5)),
         box('Phone', (0.08, 0.01, 0.16), (4.0, 6.28, 1.24), lit('phone', '#cfe4ff', 1.2))]
    room.prop('Bench', B)
    return room, 'golden'


# ======================================================================= MEGA Don Quijote (inside, an aisle)
def build_donki():
    """An aisle in Don Quijote: shelves to the ceiling packed with snacks, hand-written yellow price cards, the penguin
    banner at the end and fluorescent light on everything."""
    light('inside')
    FY = 11.0
    room = make_room('sl-tokyo-donki', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('donki-floor', '#e6e2da', '#dcd8d0', '#b8b2a8', size=0.6, rough=0.3, coat=0.3), depth=20, width=20))
    box('Ceiling', (20, 20, 0.1), (0, 6, 3.4), mat_plain('ceil', '#f2f2ee', rough=0.8))
    for k in range(6):
        box(f'Tube {k}', (0.12, 2.4, 0.04), (0, 3.0 + k * 1.6, 3.33), lit('tube', '#f8fbff', 8))
    area_light('Aisle light', (0, 6, 3.2), (3, 10), 1400, hexrgb('#f6f8ff'))
    rnd = random.Random(5)
    cols = ['#e8392e', '#f2c230', '#2a6fd0', '#3aa25a', '#f28a2a', '#e85aa0', '#ffffff', '#7a4ad0', '#2ab8c8']
    for side in (-1, 1):
        x0 = side * 2.6
        box(f'Shelf back {side}', (0.1, 14, 3.4), (x0 + side * 0.55, 8, 0), mat_plain('shelf-back', '#d8d4cc'))
        for r in range(6):
            z = 0.15 + r * 0.52
            box(f'Shelf {side} {r}', (1.0, 14, 0.03), (x0, 8, z), mat_plain('shelf', '#c8c4bc', metal=0.3))
            y = 1.2
            while y < 15:
                w = rnd.uniform(0.12, 0.3)
                h = rnd.uniform(0.18, 0.42)
                box(f'Goods {side} {r} {y:.2f}', (0.5, w, h), (x0 - side * 0.05, y, z + 0.03), mat_plain(f'goods{rnd.randrange(9)}', rnd.choice(cols), rough=0.45))
                y += w + 0.02
            for k in range(4):
                panel(f'POP {side} {r} {k}', (0.36, 0.22), (x0 - side * 0.52, 2.5 + k * 3.1 + r * 0.3, z + 0.03),
                      sign(f'pop-{side}-{r}-{k}', [rnd.choice(['激安', '驚安', '人気', '新商品', '限定'])], 0.36, 0.22, '#ffe633', '#d8231c'), glow=0.2)
    # the end wall: more shelves, the store's banner
    box('End wall', (6, 0.2, 3.4), (0, FY + 0.1, 0), mat_plain('end-wall', '#2a2a30'))
    board('Donki banner', ['MEGA ドン・キホーテ'], (0, FY - 0.05, 2.4), 4.6, 0.8, '#f2c230', '#1a1a8a', glow=0.6, latin_sub='MEGA DON QUIJOTE SHIBUYA', sub_fg='#d8231c')
    for k in range(10):
        box(f'End goods {k}', (0.4, 0.3, rnd.uniform(0.3, 0.8)), (-2.2 + k * 0.48, FY - 0.25, 0), mat_plain(f'goods{k % 9}', cols[k % 9]))
    rnd = random.Random(15)
    crowd(rnd, 3, (-1.2, 1.2), (8.0, 10.0), pool=STREET + CREATORS, keep_clear=None)
    # props: a basket stack (left), a bin of snacks with a price card (right)
    B = [box(f'Basket {k}', (0.5, 0.36, 0.06), (-1.6, 6.2, k * 0.07), mat_plain('basket', '#e23a2f', rough=0.4)) for k in range(6)]
    room.prop('Baskets', B)
    W = [box('Bin', (0.9, 0.7, 0.75), (1.7, 6.5, 0), mat_plain('bin', '#f2f0ea', rough=0.5), bev=0.03)]
    for k in range(10):
        W.append(box(f'Bin snack {k}', (0.22, 0.12, 0.3), (1.4 + (k % 4) * 0.2, 6.3 + (k // 4) * 0.2, 0.62), mat_plain(f'goods{k % 9}', cols[k % 9], rough=0.4), rot=(rnd.uniform(-20, 20), 0, rnd.uniform(-30, 30))))
    W.append(panel('Bin card', (0.5, 0.3), (1.7, 6.14, 0.75), sign('bin-card', ['¥98'], 0.5, 0.3, '#ffe633', '#d8231c'), glow=0.2))
    room.prop('Snack bin', W)
    return room, 'inside'


# ======================================================================= Lawson Udagawacho (night, inside)
def build_konbini():
    """Inside the Lawson at 3 AM: the fridge wall lit up, onigiri shelves, the fried-chicken warmer by the till, the
    blue sign through the window."""
    light('inside')
    roomkit.world_color(hexrgb('#E8ECF2'), 0.3)
    FY = 7.6
    room = make_room('sl-tokyo-konbini', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('kb-floor', '#eceae4', '#e2e0da', '#bcb8b0', size=0.45, rough=0.25, coat=0.5), depth=14, width=20))
    box('Ceiling', (20, 14, 0.1), (0, 3, 2.8), mat_plain('kb-ceil', '#f4f4f2'))
    for k in range(4):
        box(f'Panel light {k}', (1.2, 0.3, 0.03), (-3 + k * 2, 5.2, 2.76), lit('kb-light', '#ffffff', 10))
    area_light('Store light', (0, 4.5, 2.7), (8, 5), 900, hexrgb('#f4f8ff'))
    # the fridge wall
    box('Fridge wall', (9, 0.8, 2.6), (-1.0, FY + 0.8, 0), mat_plain('fridge', '#d8dce0', metal=0.3))
    rnd = random.Random(3)
    for k in range(6):
        x = -4.6 + k * 1.45
        box(f'Fridge door {k}', (1.38, 0.04, 2.0), (x, FY - 0.02, 0.25), mat_glass('fridge-glass', '#eaf6ff', 0.05))
        box(f'Fridge glow {k}', (1.3, 0.03, 1.9), (x, FY + 0.3, 0.3), lit('fridge-glow', '#eaf4ff', 2.2))
        for r in range(5):
            for c in range(6):
                cyl(f'Bottle {k}{r}{c}', 0.04, 0.24, (x - 0.5 + c * 0.2, FY + 0.15, 0.32 + r * 0.38),
                    mat_plain(f'bottle{(k + r + c) % 5}', ['#3aa25a', '#e8392e', '#f2c230', '#2a6fd0', '#f4f0e6'][(k + r + c) % 5], rough=0.3), verts=10)
    board('Fridge sign', ['ドリンク', 'DRINKS'], (-1.0, FY - 0.05, 2.28), 2.0, 0.4, '#1d5fb8', glow=0.6)
    # the counter and the warmer (right), the window (far right)
    box('Counter', (3.2, 0.8, 1.0), (4.2, FY - 1.0, 0), mat_plain('counter', '#f2f2ee', rough=0.4))
    box('Counter stripe', (3.22, 0.81, 0.12), (4.2, FY - 1.0, 0.8), mat_plain('lawson-blue', '#1d5fb8', rough=0.4))
    box('Warmer', (0.9, 0.5, 0.6), (3.5, FY - 1.0, 1.0), mat_glass('warmer', '#fff0d0', 0.05))
    box('Warmer glow', (0.85, 0.45, 0.05), (3.5, FY - 1.0, 1.5), lit('warmer-light', '#ffd8a0', 6))
    for k in range(6):
        sphere(f'Chicken {k}', 0.07, (3.2 + (k % 3) * 0.2, FY - 1.05 + (k // 3) * 0.15, 1.08), mat_textured('karaage', '#c8862e', '#9a5a1a', 30, 0.6, bump=0.4), scale=(1, 0.8, 0.7), segs=12)
    board('Warmer card', ['からあげクン'], (3.5, FY - 1.3, 1.62), 0.9, 0.22, '#e8392e', glow=0.3)
    board('Store sign', ['LAWSON'], (3.4, FY - 0.3, 2.05), 1.8, 0.5, '#1d5fb8', glow=0.8)
    for k, x in enumerate((-1.2, 1.0)):      # a mid aisle of snacks and cup noodles
        box(f'Mid shelf {k}', (1.4, 0.6, 1.4), (x, FY - 2.2, 0), mat_plain('kb-shelf', '#f4f4f2', rough=0.4))
        rs = random.Random(k)
        for r in range(3):
            for c in range(6):
                box(f'Mid goods {k}{r}{c}', (0.18, 0.1, 0.24), (x - 0.55 + c * 0.22, FY - 2.52, 0.3 + r * 0.38), mat_plain(f'bottle{rs.randrange(5)}', ['#3aa25a', '#e8392e', '#f2c230', '#2a6fd0', '#f4f0e6'][rs.randrange(5)], rough=0.4))
    rnd = random.Random(21)
    crowd(rnd, 2, (-4.0, -2.4), (FY - 1.0, FY - 0.7), pool=['takumi-ono', 'yui-fujimoto', 'kaito-mori'], keep_clear=None)
    cutout('daichi-okabe', 4.8, FY - 1.6, h=1.74, flip=True)
    # props: the onigiri shelf (left), the magazine rack (right)
    O = [box('Onigiri shelf', (2.0, 0.6, 1.1), (-2.6, 5.9, 0), mat_plain('kb-shelf', '#f4f4f2', rough=0.4))]
    for r in range(3):
        for c in range(8):
            O.append(mesh(f'Onigiri {r}{c}', [(-3.45 + c * 0.24, 5.58, 0.62 + r * 0.17), (-3.27 + c * 0.24, 5.58, 0.62 + r * 0.17), (-3.36 + c * 0.24, 5.58, 0.76 + r * 0.17)],
                          [(0, 1, 2)], mat_plain('onigiri', '#f2f2ee', rough=0.6)))
            O.append(box(f'Nori {r}{c}', (0.08, 0.005, 0.07), (-3.36 + c * 0.24, 5.575, 0.62 + r * 0.17), mat_plain('nori', '#1e2a22')))
    O.append(area_light('Shelf light', (-2.6, 5.4, 1.2), (2, 0.2), 30, hexrgb('#ffffff'), rot=(90, 0, 0)))
    room.prop('Onigiri shelf', O)
    M = [box('Magazine rack', (1.4, 0.4, 1.2), (2.2, 6.0, 0), mat_plain('rack', '#d8d8d4', metal=0.4))]
    for k in range(6):
        M.append(box(f'Magazine {k}', (0.21, 0.02, 0.29), (1.65 + k * 0.22, 5.78, 0.85), mat_plain(f'mag{k}', ['#e8392e', '#f2c230', '#2a6fd0', '#e85aa0', '#3aa25a', '#ffffff'][k], rough=0.4), rot=(-12, 0, 0)))
    room.prop('Magazines', M)
    return room, 'inside'


# ======================================================================= Nakameguro Apartment (day, home)
def build_home():
    """Your one-bedroom over the Meguro canal: pale wood, a low desk with the streaming setup, tatami in the corner and
    the cherry trees outside the big window."""
    light('day')
    FY = 6.6
    room = make_room('sl-tokyo-home', seam_for(FY))
    room.floor_catcher(ground(FY, mat_planks('home-floor', '#d8bc98', '#c4a680', '#8a6e50', plank=(1.6, 0.16)), depth=10, width=14))
    wall = mat_plain('home-wall', '#f2eee6', rough=0.9)
    WX, WW = 1.6, 3.6
    box('Wall L', (6.0, 0.2, 2.7), (WX - WW / 2 - 3.0, FY + 0.1, 0), wall)
    box('Wall R', (4.0, 0.2, 2.7), (WX + WW / 2 + 2.0, FY + 0.1, 0), wall)
    box('Wall over window', (WW, 0.2, 0.4), (WX, FY + 0.1, 2.3), wall)
    box('Wall under', (WW, 0.2, 0.5), (WX, FY + 0.1, 0), wall)
    box('Ceiling', (14, 8, 0.1), (0, FY - 4.0, 2.7), mat_plain('home-ceil', '#f6f4ee'))
    for k, x in enumerate((WX - WW / 2, WX, WX + WW / 2)):
        box(f'Window frame {k}', (0.05, 0.08, 1.8), (x, FY + 0.05, 0.5), mat_plain('frame-al', '#bfc2c4', metal=0.6))
    box('Window head', (WW, 0.08, 0.05), (WX, FY + 0.05, 2.3), mat_plain('frame-al', '#bfc2c4', metal=0.6))
    # outside: the canal, its stone walls and the cherry trees along it
    plane('Canal', (60, 6), (0, FY + 8, -4), mat_water('canal', deep='#3a6a6a'))
    box('Canal wall far', (60, 0.5, 4), (0, FY + 11, -4), mat_textured('stone', '#b8b0a2', '#a39a8c', 8, 0.8, bump=0.3))
    rnd = random.Random(9)
    for k in range(7):
        tree(f'Sakura {k}', -9 + k * 3.4 + rnd.uniform(-0.5, 0.5), FY + 12.5, h=5.5, crown=1.8, color='#f2c4d0', seed=k)
    for k in range(6):
        facade(f'Across {k}', -10 + k * 4.2, FY + 18, 4.0, rnd.uniform(6, 10), rnd.choice(['#e6e0d6', '#d8d4cc', '#cfc8bc']), '#90a4b0', seed=k, z=-4)
    # tatami corner (left), the shelf of figures and plants (right)
    for k in range(2):
        box(f'Tatami {k}', (0.9, 1.8, 0.05), (-4.6 + k * 0.92, FY - 1.2, 0), mat_textured('tatami', '#cfc48a', '#b8ae74', 40, 0.8, bump=0.2))
    box('Shelf', (1.6, 0.3, 0.04), (5.0, FY - 0.15, 1.5), mat_wood('shelf-wood', '#c8a47a', '#9a7a52', scale=4))
    for k in range(5):
        cyl(f'Shelf thing {k}', 0.06, 0.18, (4.4 + k * 0.3, FY - 0.15, 1.54), mat_plain(f'thing{k}', ['#e85aa0', '#2a6fd0', '#f2c230', '#3aa25a', '#ffffff'][k]))
    area_light('Window light', (WX, FY - 0.4, 1.4), (3.4, 1.8), 320, hexrgb('#fff6ea'), rot=(90, 0, 0))
    area_light('Ceiling fill', (0, FY - 2.5, 2.5), (6, 3), 160, hexrgb('#fff4e6'))
    box('Bookcase', (1.4, 0.35, 1.9), (-3.6, FY - 0.2, 0), mat_wood('case-wood', '#c8a47a', '#9a7a52', scale=4))
    rb = random.Random(2)
    for r in range(4):
        x = -4.2
        while x < -3.0:
            w = rb.uniform(0.04, 0.09)
            box(f'Book {r} {x:.2f}', (w, 0.22, rb.uniform(0.25, 0.36)), (x, FY - 0.38, 0.08 + r * 0.46), mat_plain(f'book{rb.randrange(5)}', ['#2a4a8a', '#c8281e', '#f2e6c8', '#3a6a4a', '#1a1a1a'][rb.randrange(5)], rough=0.7))
            x += w + 0.01
    panel('Poster', (0.7, 1.0), (-1.2, FY - 0.02, 1.2), sign('home-poster', ['東京'], 0.7, 1.0, '#f4ead6', '#c8281e', vertical=True), glow=0.0)
    # props: the low desk and streaming setup (left), a floor cushion and plant (right)
    D = [box('Desk', (1.6, 0.7, 0.04), (-2.2, 5.6, 0.7), mat_wood('desk-wood', '#c8a47a', '#9a7a52', scale=4)),
         box('Desk leg L', (0.05, 0.6, 0.7), (-2.95, 5.6, 0), mat_plain('desk-leg', '#2a2a2a')),
         box('Desk leg R', (0.05, 0.6, 0.7), (-1.45, 5.6, 0), mat_plain('desk-leg', '#2a2a2a')),
         box('Monitor', (0.9, 0.04, 0.52), (-2.2, 5.75, 0.95), mat_plain('mon', '#111', rough=0.3)),
         panel('Monitor screen', (0.86, 0.48), (-2.2, 5.72, 0.97), stream_ui('tk-home-mon', viewers='3.4K', accent='#d8433a'), glow=2.0),
         box('Monitor stand', (0.05, 0.05, 0.22), (-2.2, 5.8, 0.72), mat_plain('stand', '#333', metal=0.6)),
         rod('Mic arm', (-1.5, 5.8, 0.72), (-1.75, 5.5, 1.15), 0.012, mat_plain('arm', '#151518', metal=0.6)),
         cyl('Mic', 0.04, 0.16, (-1.78, 5.46, 1.05), mat_plain('mic', '#111114', metal=0.4))]
    room.prop('Desk', D)
    P = [cyl('Pot', 0.22, 0.4, (3.4, 5.6, 0), mat_plain('pot', '#e8e2d6', rough=0.6))] + tree('Plant', 3.4, 5.6, h=1.0, crown=0.45, color='#4e8a3e', seed=3)[1:]
    P.append(box('Cushion', (0.6, 0.6, 0.12), (2.4, 5.5, 0), mat_plain('cushion', '#d8433a', rough=0.8), bev=0.05))
    room.prop('Plant', P)
    return room, 'day'


# ======================================================================= Takeshita Street (day)
def build_takeshita():
    """The top of Takeshita Street from the station side: the arch over the street, shop signs stacked on both sides,
    a crêpe stand in front and the crowd shoulder to shoulder."""
    light('day')
    FY = 18.0
    room = make_room('sl-tokyo-takeshita', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('tk-paving', '#d8d2c6', '#cfc8bc', '#aaa294', size=0.5, rough=0.5), depth=40))
    rnd = random.Random(8)
    shop_cols = ['#f4d2de', '#ffe9a8', '#cfe8f2', '#e8d8f4', '#ffffff', '#f2c4b8']
    names = [('クレープ', 'CREPES'), ('古着', 'VINTAGE'), ('プリクラ', 'PURIKURA'), ('アクセサリー', 'ACCESSORIES'), ('カフェ', 'CAFE'), ('雑貨', 'GOODS')]
    for side in (-1, 1):
        for k in range(6):
            y = 6 + k * 3.0
            x = side * 4.6
            box(f'Shop {side} {k}', (2.0, 3.0, 4.2 + rnd.uniform(0, 3)), (x + side * 1.0, y, 0), mat_plain(f'shop-{side}-{k}', rnd.choice(shop_cols), rough=0.7))
            box(f'Shopfront {side} {k}', (0.05, 2.4, 2.2), (x - side * 0.01, y, 0.1), lit(f'shopfront{k % 3}', ['#fff4e6', '#f6faff', '#fff0f4'][k % 3], 0.9))
            j, e = names[(k + (side > 0) * 3) % 6]
            p = panel(f'Hanging sign {side} {k}', (0.6, 1.8), (x - side * 0.2, y - 0.6, 2.6), sign(f'tk-hang-{side}-{k}', [j], 0.6, 1.8, rnd.choice(['#e85aa0', '#2a6fd0', '#f28a2a', '#7a4ad0', '#3aa25a']), '#ffffff', vertical=True), glow=0.4)
            p.rotation_euler[2] = math.radians(side * 35)
    # the arch at the street's top, the street rising beyond it
    for x in (-3.6, 3.6):
        cyl(f'Arch post {x}', 0.12, 4.6, (x, FY - 2, 0), mat_plain('arch-post', '#f2f0ea', metal=0.3), verts=16)
    board('Arch sign', ['竹下通り'], (0, FY - 2.05, 4.0), 6.6, 1.2, '#ffffff', '#e8458a', glow=0.6, latin_sub='TAKESHITA STREET', sub_fg='#5a4ad0')
    for k in range(-5, 6):
        sphere(f'Arch balloon {k}', 0.22, (k * 0.62, FY - 2.1, 5.35 + 0.15 * math.cos(k)), mat_plain(f'balloon{k % 4}', ['#e8458a', '#f2c230', '#3ab0e0', '#9a6ad8'][k % 4], rough=0.3), segs=16)
    for k in range(5):
        facade(f'Beyond {k}', -8 + k * 4, FY + 4 + k % 2, 4, 7 + rnd.uniform(0, 4), rnd.choice(shop_cols), '#9ab0c0', seed=k)
    crowd(random.Random(18), 20, (-3.2, 3.2), (9.0, FY + 2), pool=STREET + CREATORS + STREAMERS, keep_clear=None)
    # props: the crêpe stand (left), a sandwich-board sign (right)
    C = [box('Crepe counter', (1.8, 0.8, 1.05), (-3.0, 6.6, 0), mat_plain('crepe-counter', '#f6e8ee', rough=0.5), bev=0.03),
         box('Crepe awning', (2.0, 1.0, 0.06), (-3.0, 6.5, 2.2), mat_plain('crepe-awning', '#e8458a', rough=0.6), rot=(-12, 0, 0))]
    C.append(panel('Crepe sign', (1.6, 0.4), (-3.0, 6.18, 1.05), sign('crepe-sign', ['CRÊPES  クレープ'], 1.6, 0.4, '#e8458a', '#ffffff'), glow=0.3))
    for k in range(5):
        C.append(cyl(f'Crepe {k}', 0.07, 0.28, (-3.7 + k * 0.32, 6.4, 1.05), mat_plain(f'crepe{k}', ['#f2d8a8', '#f4c4d0', '#f2d8a8', '#e8e0f4', '#f2d8a8'][k], rough=0.6), r2=0.01, verts=12))
    room.prop('Crepe stand', C)
    A = [panel('A-board', (0.6, 0.9), (3.2, 6.5, 0), sign('a-board', ['NEW', 'いちご'], 0.6, 0.9, '#2a2a30', '#f4f0e6'), glow=0.1)]
    room.prop('A-board', A)
    return room, 'day'


# ======================================================================= Yoyogi Park (day)
def build_yoyogi():
    """The big lawn in Yoyogi Park in autumn: ginkgos gone gold, the Meiji forest behind, picnic blankets and a ball
    being kicked about."""
    light('day')
    FY = 16.0
    room = make_room('sl-tokyo-yoyogi', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('lawn', '#8ab05a', '#78a04a', 18, 0.9, bump=0.2), depth=50))
    plane('Path', (60, 1.8), (0, 6.4, 0.004), mat_textured('park-path', '#d8ccb4', '#cbbfa6', 4, 0.8, bump=0.05))
    rnd = random.Random(14)
    for k in range(9):              # the forest wall at the back
        tree(f'Forest {k}', -30 + k * 7.5 + rnd.uniform(-1, 1), FY + 8 + rnd.uniform(0, 4), h=8, crown=3.0, color='#4e7e3e', seed=k + 20)
    for k, (x, y) in enumerate(((-11, 14), (-4, 17), (5.5, 16), (12, 13.5))):
        tree(f'Ginkgo {k}', x, y, h=5.5, crown=1.8, color='#e3b43a', seed=k)
    
    for k, (x, y, c) in enumerate(((-6, 10.5, '#4a7ac8'), (2.8, 12, '#e8458a'), (8, 13.5, '#f2c230'))):
        box(f'Blanket {k}', (2.0, 1.6, 0.02), (x, y, 0), mat_plain(f'blanket{k}', c, rough=0.9), rot=(0, 0, rnd.uniform(-15, 15)))
    crowd(rnd, 12, (-12, 12), (9.0, 15.0), pool=STREET + CREATORS + NIGHT)
    # props: a bench (left), a ball and a cooler bag on the grass (right)
    B = [box('Bench seat', (1.8, 0.45, 0.06), (-3.4, 6.9, 0.44), mat_wood('bench-wood', '#a07a54', '#7a5a3e', scale=4)),
         box('Bench back', (1.8, 0.06, 0.4), (-3.4, 7.1, 0.6), mat_wood('bench-wood', '#a07a54', '#7a5a3e', scale=4))]
    for sx in (-0.8, 0.8):
        B.append(box(f'Bench leg {sx}', (0.06, 0.45, 0.44), (-3.4 + sx, 6.9, 0), mat_plain('bench-leg', '#3a3a3a', metal=0.6)))
    room.prop('Bench', B)
    P = [sphere('Ball', 0.11, (3.2, 6.6, 0.11), mat_plain('ball', '#f4f4f0', rough=0.5), segs=24),
         box('Cooler bag', (0.45, 0.3, 0.3), (4.0, 7.0, 0), mat_plain('cooler-bag', '#3aa0c8', rough=0.7), bev=0.04)]
    room.prop('Ball', P)
    return room, 'day'


# ======================================================================= Golden Gai (night)
def build_goldengai():
    """One of Golden Gai's six alleys at night: two-storey bars a door wide on both sides, red lanterns, hand-painted
    names, cables overhead."""
    light('night')
    FY = 14.0
    room = make_room('sl-tokyo-goldengai', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('alley', '#4a4644', '#3a3634', 10, 0.75, bump=0.2), depth=30))
    rnd = random.Random(6)
    bars = ['花', '月', '凛', 'ナナ', 'はる', '蛍', '夢', '暁', 'KAZE', 'ソラ', '灯', '雫']
    woods = ['#5a3a2a', '#4a3226', '#6a4a36', '#3a2a22', '#7a5a3e']
    for side in (-1, 1):
        for k in range(7):
            y = 5.5 + k * 1.8
            x = side * 1.9
            box(f'Bar {side} {k}', (1.6, 1.7, 4.8), (x + side * 0.8, y, 0), mat_textured(f'bar-wood-{k % 5}', woods[k % 5], '#2a1e18', 6, 0.8, bump=0.2))
            box(f'Door {side} {k}', (0.04, 0.8, 1.9), (x, y, 0), lit(f'door-glow-{k % 3}', ['#ffb870', '#ff9a58', '#ffd09a'][k % 3], 0.9 + (k % 3) * 0.4))
            box(f'Upstairs {side} {k}', (0.04, 1.0, 0.8), (x, y, 2.6), lit('upstairs', '#ffcc88', 0.6 if (k + side) % 2 else 0.05))
            p = panel(f'Bar sign {side} {k}', (0.36, 0.9), (x - side * 0.05, y - 0.55, 1.95), sign(f'gg-{side}-{k}', [bars[(k * 2 + (side > 0)) % 12]], 0.36, 0.9,
                      rnd.choice(['#f4ead6', '#1a1a1a', '#e8442e', '#f2c230']), rnd.choice(['#1a1a1a', '#f4ead6']), vertical=True), glow=1.2)
            p.rotation_euler[2] = math.radians(side * 50)
            if k % 2 == 0:
                lantern(f'Lantern {side} {k}', x - side * 0.25, y + 0.5, 2.0, color=rnd.choice(['#e8442e', '#f4ead6']), r=0.18, h=0.4, glow=4)
    for k in range(5):           # the cables overhead
        rod(f'Cable {k}', (-1.9, 5 + k * 2.6, 4.2 - k * 0.1), (1.9, 6 + k * 2.6, 4.5), 0.008, mat_plain('cable', '#111111'))
    box('Alley end', (6, 1, 5), (0, FY + 0.6, 0), mat_textured('end-wood', '#3a2a22', '#2a1e18', 6, 0.8))
    board('Alley sign', ['新宿ゴールデン街'], (0, FY, 3.0), 2.4, 0.5, '#f2c230', '#1a1a1a', glow=1.2, latin_sub='GOLDEN GAI')
    point_light('Alley fill', (0, 8, 3.2), 300, hexrgb('#ffb070'), 1.0)
    crowd(random.Random(16), 4, (-1.0, 1.0), (9.0, 13.0), pool=NIGHT, keep_clear=None)
    # props: a stand sign (left), a crate of empty bottles (right)
    T = [panel('Stand sign', (0.5, 1.1), (-1.4, 6.4, 0.05), sign('gg-stand', ['営業中', 'OPEN'], 0.5, 1.1, '#f4ead6', '#c8281e'), glow=1.6),
         box('Stand base', (0.55, 0.3, 0.06), (-1.4, 6.45, 0), mat_plain('stand-base', '#1a1a1a'))]
    room.prop('Stand sign', T)
    K = [box('Crate', (0.6, 0.4, 0.32), (1.4, 6.6, 0), mat_plain('crate', '#d8a22a', rough=0.6), bev=0.02)]
    for k in range(6):
        K.append(cyl(f'Empty {k}', 0.045, 0.3, (1.2 + (k % 3) * 0.2, 6.5 + (k // 3) * 0.2, 0.3), mat_glass('bottle-glass', '#6a4a2a', 0.05), verts=12))
    room.prop('Crate', K)
    return room, 'night'


# ======================================================================= Akihabara Electric Town (dusk)
def build_akiba():
    """Chuo-dori at dusk, the road closed for the weekend: a wall of lit signs and screens, game shops and figure
    towers, the station's Electric Town exit at the end."""
    light('dusk')
    FY = 20.0
    room = make_room('sl-tokyo-akiba', seam_for(FY))
    room.floor_catcher(ground(FY, asphalt('akiba-road'), depth=60))
    for k in range(-6, 7):
        box(f'Lane {k}', (0.12, 2.0, 0.006), (0.0, 6 + k * 3.0 + 18, 0), mat_plain('lane', '#e8e4d8'))
    rnd = random.Random(10)
    names = [('電気街', 'ELECTRIC TOWN'), ('ゲーム', 'GAMES'), ('フィギュア', 'FIGURES'), ('PCパーツ', 'PC PARTS'), ('レトロゲーム', 'RETRO GAMES'), ('アニメ', 'ANIME'), ('カード', 'CARDS'), ('免税', 'TAX FREE')]
    cols = ['#e8392e', '#2a6fd0', '#f2c230', '#e85aa0', '#3aa25a', '#7a4ad0', '#f28a2a', '#2ab8c8']
    xs = [-26, -17, -9, 9, 17, 26]
    for i, x in enumerate(xs):
        y = FY + (2 if abs(x) < 12 else 0) + rnd.uniform(0, 2)
        h = rnd.uniform(16, 26)
        facade(f'Block {i}', x, y, 8, h, rnd.choice(['#3a3e46', '#4a4e56', '#d8d4cc', '#2e323a']), '#5a6a7e', lit_share=0.4, glow=0.6, seed=i)
        for r in range(3):
            j, e = names[(i * 3 + r) % 8]
            board(f'Sign {i} {r}', [j], (x + rnd.uniform(-1.8, 1.8), y - 0.3, 3 + r * 3.6), 5.4, 1.4, cols[(i + r) % 8], '#ffffff', glow=2.4, latin_sub=e)
        p = panel(f'Vertical {i}', (1.0, 7.5), (x + (3.6 if x < 0 else -3.6), y - 0.6, 3.0), sign(f'ak-vert-{i}', [names[(i + 5) % 8][0]], 1.0, 7.5, cols[(i + 3) % 8], '#ffffff', vertical=True), glow=2.4)
        box(f'Ground floor {i}', (7.6, 0.05, 2.6), (x, y - 0.03, 0.1), lit(f'ak-shop{i % 3}', ['#fff2dc', '#eaf4ff', '#ffe8f2'][i % 3], 1.6))
    # the station at the end, under the tracks
    box('Viaduct', (24, 3, 1.4), (0, FY + 6, 6.2), mat_plain('viaduct', '#8a8e94', rough=0.7))
    box('Train', (20, 2.6, 2.8), (2, FY + 6, 7.6), mat_plain('train', '#e6e8ea', metal=0.4))
    box('Train stripe', (20, 2.62, 0.3), (2, FY + 6, 8.4), mat_plain('train-stripe', '#f2c230'))
    board('Station sign', ['秋葉原駅  電気街口'], (0, FY + 4.4, 4.2), 5.4, 0.8, '#1f3a6a', glow=1.0, latin_sub='Akihabara Sta. Electric Town Exit')
    crowd(random.Random(19), 18, (-12, 12), (10.0, FY - 1), pool=OTAKU + STREAMERS + CREATORS)
    # props: a drinks machine (left), a shop's capsule-toy row (right)
    room.prop('Vending machine', vending('Vending', -3.6, 7.2, '#e8392e'))
    G = []
    for k in range(4):
        G.append(box(f'Capsule body {k}', (0.42, 0.42, 1.0), (2.6 + k * 0.46, 7.2, 0), mat_plain(f'gacha{k}', ['#2a6fd0', '#e8458a', '#f2c230', '#3aa25a'][k], rough=0.4)))
        G.append(sphere(f'Capsule dome {k}', 0.2, (2.6 + k * 0.46, 7.2, 1.2), mat_glass('gacha-dome', '#f4f8ff', 0.03), segs=16))
        for j in range(5):
            G.append(sphere(f'Capsule {k}{j}', 0.05, (2.55 + k * 0.46 + (j % 3) * 0.05, 7.2, 1.08 + (j // 3) * 0.08), mat_plain(f'capsule{j}', cols[j], rough=0.3), segs=8))
    room.prop('Capsule toys', G)
    return room, 'dusk'


# ======================================================================= GiGO Akihabara (inside, the crane floor)
def build_arcade():
    """GiGO's street floor: rows of crane games lit from inside, plush stacked behind the glass, the red sign and the
    stairs up to the rhythm and fighting floors."""
    light('inside')
    roomkit.world_color(hexrgb('#2a2440'), 0.3)
    FY = 10.0
    room = make_room('sl-tokyo-arcade', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('arcade-carpet', '#2a2a5a', '#1e1e44', 30, 0.9, bump=0.1), depth=20, width=24))
    box('Ceiling', (24, 20, 0.1), (0, 5, 3.2), mat_plain('arc-ceil', '#121218'))
    box('Back wall', (24, 0.2, 3.2), (0, FY + 0.1, 0), mat_plain('arc-wall', '#18182a'))
    rnd = random.Random(11)
    plush = ['#f2c4d0', '#f2e6a8', '#bfe0f4', '#d8c4f4', '#f4f0e6', '#f2b48a']
    trims = ['#e8392e', '#2a6fd0', '#e85aa0', '#f2c230', '#3ab0e0', '#9a6ad8']
    for row, y in enumerate((5.8, 8.2)):
        for k in range(-4, 5):
            if row == 0 and -1 <= k <= 2:
                continue
            x = k * 1.25
            trim = trims[(k + row) % 6]
            box(f'Crane base {row}{k}', (1.1, 1.0, 0.8), (x, y, 0), mat_plain(f'crane-base{(k + row) % 6}', trim, rough=0.35))
            box(f'Crane glass {row}{k}', (1.1, 1.0, 1.1), (x, y, 0.8), mat_glass('crane-glass', '#f4f8ff', 0.02))
            box(f'Crane top {row}{k}', (1.1, 1.0, 0.3), (x, y, 1.9), lit(f'crane-top{(k + row) % 6}', trim, 3))
            box(f'Crane light {row}{k}', (1.0, 0.9, 0.02), (x, y, 1.88), lit('crane-in', '#fff6ee', 6))
            for j in range(7):
                sphere(f'Plush {row}{k}{j}', rnd.uniform(0.1, 0.16), (x + rnd.uniform(-0.4, 0.4), y + rnd.uniform(-0.3, 0.3), 0.9 + rnd.uniform(0, 0.15)), mat_plain(f'plush{j % 6}', plush[j % 6], rough=0.95, sheen=0.6), segs=12)
            rod(f'Claw {row}{k}', (x, y, 1.88), (x, y, 1.45), 0.01, mat_plain('claw', '#d8d8dc', metal=0.9))
    board('GiGO sign', ['GiGO'], (-5.5, FY - 0.05, 2.0), 2.6, 0.9, '#e8392e', '#ffffff', glow=1.8)
    board('Floor sign', ['クレーンゲーム'], (0, FY - 0.05, 2.3), 3.2, 0.5, '#1a1a1a', '#f2c230', glow=1.4, latin_sub='CRANE GAMES  1F')
    board('Stairs sign', ['2F 音ゲー  3F 格闘ゲーム'], (5.6, FY - 0.05, 2.3), 3.2, 0.5, '#1a1a1a', '#ffffff', glow=1.2)
    area_light('Arcade fill', (0, 5, 3.0), (10, 6), 500, hexrgb('#f0e8ff'))
    crowd(random.Random(17), 5, (-5, 5), (6.6, 7.4), pool=OTAKU + STREAMERS, keep_clear=(-1.6, 3.2))
    # props: a crane game (left), a prize-exchange counter (right)
    x, y = -3.4, 5.6
    C = [box('Front crane base', (1.1, 1.0, 0.8), (x, y, 0), mat_plain('fcrane', '#e85aa0', rough=0.35)),
         box('Front crane glass', (1.1, 1.0, 1.1), (x, y, 0.8), mat_glass('crane-glass', '#f4f8ff', 0.02)),
         box('Front crane top', (1.1, 1.0, 0.3), (x, y, 1.9), lit('fcrane-top', '#e85aa0', 3)),
         box('Front crane light', (1.0, 0.9, 0.02), (x, y, 1.88), lit('crane-in', '#fff6ee', 6))]
    for j in range(8):
        C.append(sphere(f'Front plush {j}', rnd.uniform(0.11, 0.16), (x + rnd.uniform(-0.4, 0.4), y + rnd.uniform(-0.3, 0.3), 0.92), mat_plain(f'plush{j % 6}', plush[j % 6], rough=0.95, sheen=0.6), segs=12))
    room.prop('Crane game', C)
    P = [box('Prize counter', (1.6, 0.6, 1.0), (3.8, 6.0, 0), mat_plain('prize-counter', '#f4f0e6', rough=0.4)),
         panel('Prize sign', (1.4, 0.3), (3.8, 5.68, 0.7), sign('prize-sign', ['景品交換'], 1.4, 0.3, '#2a6fd0', '#ffffff'), glow=0.6)]
    room.prop('Prize counter', P)
    return room, 'inside'


# ======================================================================= Senso-ji (day)
def build_sensoji():
    """Senso-ji's Kaminarimon: the red gate and its great lantern, Nakamise's stalls running back to the temple, the
    five-storey pagoda over the roofs."""
    light('day')
    FY = 18.0
    room = make_room('sl-tokyo-sensoji', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('temple-stone', '#a8a298', '#9e988e', '#7e786e', size=0.9, rough=0.6), depth=40))
    red = mat_plain('vermilion', '#c8342a', rough=0.5)
    roof = mat_plain('roof', '#3a3e44', rough=0.6)
    GY = 12.0
    for x in (-3.6, -1.4, 1.4, 3.6):
        cyl(f'Gate pillar {x}', 0.28, 5.0, (x, GY, 0), red, verts=24)
    box('Gate beam', (9.2, 1.2, 0.5), (0, GY, 5.0), red)
    mesh('Gate roof', [(-5.6, GY - 1.6, 5.5), (5.6, GY - 1.6, 5.5), (5.6, GY + 1.6, 5.5), (-5.6, GY + 1.6, 5.5), (-3.6, GY, 7.0), (3.6, GY, 7.0)],
         [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], roof)
    cyl('Great lantern', 1.15, 3.2, (0, GY - 0.2, 1.7), lit('lantern-red', '#c8281e', 0.35), verts=48, r2=1.1)
    cyl('Lantern base', 0.9, 0.25, (0, GY - 0.2, 1.5), mat_plain('lantern-black', '#1a1a1a', metal=0.3), verts=32)
    panel('Lantern name', (1.4, 2.0), (0, GY - 1.42, 2.3), sign('kaminarimon', ['雷門'], 1.4, 2.0, '#c8281e', '#1a1a1a', vertical=True), glow=0.3)
    for x, label in ((-2.5, '風神'), (2.5, '雷神')):
        box(f'God niche {x}', (1.6, 1.0, 3.2), (x, GY + 0.3, 0.4), mat_plain('niche', '#2a1a14'))
        board(f'God plate {x}', [label], (x, GY - 0.25, 3.7), 0.9, 0.4, '#1a1a1a', '#f2c230', glow=0.2)
    # Nakamise beyond the gate, the main hall and pagoda over it
    for side in (-1, 1):
        for k in range(5):
            box(f'Stall {side} {k}', (2.4, 2.2, 3.0), (side * 3.6, GY + 2.5 + k * 2.4, 0), mat_plain('stall', '#e8e0d0', rough=0.7))
            box(f'Stall roof {side} {k}', (2.6, 2.3, 0.3), (side * 3.6, GY + 2.5 + k * 2.4, 3.0), roof)
    box('Main hall', (14, 6, 7), (0, FY + 12, 0), red)
    mesh('Hall roof', [(-9, FY + 8, 7), (9, FY + 8, 7), (9, FY + 16, 7), (-9, FY + 16, 7), (-5, FY + 12, 12), (5, FY + 12, 12)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], roof)
    for k in range(5):
        box(f'Pagoda {k}', (3.2 - k * 0.3, 3.2 - k * 0.3, 2.6), (-12, FY + 14, k * 3.0), red)
        box(f'Pagoda roof {k}', (5.0 - k * 0.4, 5.0 - k * 0.4, 0.4), (-12, FY + 14, 2.6 + k * 3.0), roof)
    rod('Pagoda spire', (-12, FY + 14, 15.4), (-12, FY + 14, 20), 0.15, mat_plain('spire', '#c8a03a', metal=0.8))
    crowd(random.Random(13), 14, (-8, 8), (9.0, 17.0), pool=CREATORS + STREET + NIGHT)
    # props: the incense burner (left), the omikuji stand (right)
    bronze = mat_plain('bronze', '#4a4436', metal=0.8, rough=0.45)
    I = [cyl('Burner bowl', 0.8, 0.7, (-3.6, 6.8, 0.5), bronze, verts=32, r2=0.6), cyl('Burner foot', 0.5, 0.5, (-3.6, 6.8, 0), bronze, verts=24),
         cyl('Burner roof', 0.9, 0.3, (-3.6, 6.8, 1.9), bronze, verts=6, r2=0.1)]
    for k in range(3):
        I.append(rod(f'Burner post {k}', (-3.6 + 0.6 * math.cos(k * 2.1), 6.8 + 0.6 * math.sin(k * 2.1), 1.2), (-3.6 + 0.6 * math.cos(k * 2.1), 6.8 + 0.6 * math.sin(k * 2.1), 1.95), 0.04, bronze))
    I.append(cyl('Smoke', 0.3, 1.0, (-3.6, 6.8, 1.2), mat_glass('smoke', '#f4f4f4', 0.6), verts=16, r2=0.5))
    room.prop('Incense burner', I)
    O = [box('Omikuji stand', (1.4, 0.5, 1.1), (3.6, 6.8, 0), mat_wood('omikuji-wood', '#6a4a2e', '#4a321e', scale=4)),
         panel('Omikuji sign', (1.2, 0.3), (3.6, 6.54, 1.1), sign('omikuji', ['おみくじ  ¥100'], 1.2, 0.3, '#f4ead6', '#c8281e'), glow=0.1)]
    for k in range(6):
        O.append(box(f'Drawer {k}', (0.18, 0.02, 0.14), (3.05 + k * 0.22, 6.54, 0.6), mat_plain('drawer', '#4a321e')))
    room.prop('Omikuji', O)
    return room, 'day'


# ======================================================================= Tsukiji Outer Market (morning)
def build_tsukiji():
    """A lane of the Tsukiji outer market in the morning: stall awnings and hanging signs, styrofoam boxes of fish on
    ice, the tamagoyaki stall and a queue already."""
    light('day')
    FY = 15.0
    room = make_room('sl-tokyo-tsukiji', seam_for(FY))
    room.floor_catcher(ground(FY, mat_wet('market-floor', '#6a6a66', '#5a5a56', scale=1.4, puddles=0.3), depth=40))
    rnd = random.Random(2)
    signs = [('まぐろ', '#1d3a6a'), ('玉子焼', '#c8281e'), ('海鮮丼', '#1d5c3a'), ('寿司', '#1a1a1a'), ('かき', '#2a6fd0'), ('乾物', '#7a4a2a'), ('刃物', '#3a3e44'), ('うに', '#d8862a')]
    for side in (-1, 1):
        for k in range(5):
            y = 6.5 + k * 2.6
            x = side * 4.2
            box(f'Stall {side} {k}', (2.2, 2.4, 3.4), (x + side * 0.9, y, 0), mat_plain('market-wall', '#d8d2c6', rough=0.8))
            box(f'Awning {side} {k}', (1.6, 2.4, 0.05), (x - side * 0.4, y, 2.5), mat_plain(f'awning{k % 3}', ['#2a6fd0', '#e8e4d8', '#c8281e'][k % 3], rough=0.7), rot=(0, side * 18, 0))
            j, c = signs[(k * 2 + (side > 0)) % 8]
            p = panel(f'Hanging {side} {k}', (0.5, 1.4), (x - side * 0.5, y - 0.7, 2.7), sign(f'ts-{side}-{k}', [j], 0.5, 1.4, c, '#ffffff', vertical=True), glow=0.3)
            p.rotation_euler[2] = math.radians(side * 70)
            box(f'Counter {side} {k}', (1.0, 2.0, 0.9), (x - side * 0.2, y, 0), mat_plain('stall-counter', '#f2f0ea', rough=0.4))
            for j2 in range(4):
                box(f'Fish box {side} {k} {j2}', (0.5, 0.4, 0.15), (x - side * 0.2, y - 0.75 + j2 * 0.5, 0.9), mat_plain('styro', '#f4f4f2', rough=0.8))
    box('Lane end', (12, 1, 4), (0, FY + 0.6, 0), mat_plain('market-end', '#c8c2b6'))
    board('Market sign', ['築地場外市場'], (0, FY, 3.0), 3.6, 0.7, '#1d3a6a', glow=0.3, latin_sub='TSUKIJI OUTER MARKET')
    crowd(random.Random(22), 12, (-3, 3), (9.0, 14.0), pool=STREET + CREATORS, keep_clear=None)
    # props: the fish counter on ice (left), the tamagoyaki tray (right)
    F = [box('Ice counter', (1.8, 0.8, 0.9), (-3.4, 6.4, 0), mat_plain('ice-counter', '#e8eef0', metal=0.4)),
         box('Ice', (1.7, 0.7, 0.06), (-3.4, 6.4, 0.9), mat_glass('ice', '#f4fbff', 0.2))]
    for k in range(5):
        F.append(sphere(f'Fish {k}', 0.12, (-4.0 + k * 0.3, 6.4, 0.98), mat_plain('fish', '#a8b4bc', metal=0.6, rough=0.3), scale=(2.4, 0.7, 0.6), segs=12))
    F.append(panel('Price card', (0.6, 0.3), (-3.4, 6.0, 0.9), sign('fish-price', ['本まぐろ'], 0.6, 0.3, '#f4ead6', '#c8281e'), glow=0.1))
    room.prop('Fish counter', F)
    T = [box('Tamago stand', (1.4, 0.7, 0.95), (3.4, 6.5, 0), mat_wood('tamago-wood', '#b08a5e', '#7a5a3e', scale=4))]
    for k in range(8):
        T.append(box(f'Tamagoyaki {k}', (0.14, 0.24, 0.1), (2.9 + k * 0.15, 6.4, 0.95), mat_plain('tamago', '#f2c84a', rough=0.6)))
    T.append(panel('Tamago sign', (1.2, 0.3), (3.4, 6.14, 0.95), sign('tamago-sign', ['玉子焼  ¥100'], 1.2, 0.3, '#c8281e', '#ffffff'), glow=0.1))
    room.prop('Tamagoyaki', T)
    return room, 'day'


# ======================================================================= Odaiba Seaside Park (golden)
def build_seaside():
    """Odaiba's beach at golden hour: the Rainbow Bridge across the water, the small Statue of Liberty on its plinth and
    the city lighting up on the far shore."""
    light('golden')
    FY = 14.0
    room = make_room('sl-tokyo-seaside', seam_for(FY))
    room.floor_catcher(ground(FY, mat_textured('sand', '#e6d4b4', '#d8c4a2', 20, 0.9, bump=0.15), depth=30))
    far_sky(SKY_GOLD)
    plane('Bay', (6000, 4000), (0, FY + 2000, -0.05), mat_water('bay-golden', deep='#1f4a74', rough=0.1))
    plane('Wet sand', (80, 2.0), (0, FY + 5.2, 0.002), mat_plain('wet-sand', '#b8a688', rough=0.3))
    # the Rainbow Bridge: two white towers, the deck and the cables
    white = mat_plain('bridge-white', '#f2f0ea', rough=0.4)
    BY = FY + 700
    for x in (-200, 160):
        box(f'Bridge tower {x}', (10, 10, 126), (x, BY, 0), white)
        box(f'Bridge tower cap {x}', (22, 10, 6), (x, BY, 120), white)
    box('Bridge deck', (900, 12, 4), (-10, BY, 52), white)
    for span, (x0, x1) in enumerate(((-560, -200), (-200, 160), (160, 520))):
        for k in range(16):           # the main cable, sagging between the towers
            t0, t1 = k / 16, (k + 1) / 16
            def z(t, span=span):
                return 126 - 70 * math.sin(t * math.pi) if span == 1 else (58 + 68 * t if span == 0 else 126 - 68 * t)
            rod(f'Cable {span} {k}', (x0 + (x1 - x0) * t0, BY, z(t0)), (x0 + (x1 - x0) * t1, BY, z(t1)), 1.2, white)
            if k % 2 == 0:
                rod(f'Hanger {span} {k}', (x0 + (x1 - x0) * t0, BY, z(t0)), (x0 + (x1 - x0) * t0, BY, 54), 0.4, white)
    rnd = random.Random(23)
    for k in range(42):        # the far shore, warm windows coming on
        h = rnd.uniform(10, 60)
        box(f'Shore {k}', (rnd.uniform(30, 70), 30, h * 1.1), (-1200 + k * 60 + rnd.uniform(-10, 10), BY + 500, 0), mat_plain(f'shore{k % 3}', ['#c8b8bc', '#bcaeb6', '#d0c0bc'][k % 3], rough=0.5))
    # Liberty on her plinth at the water's edge, left, facing the bay
    LX, LY = -14.0, FY + 30.0
    box('Plinth', (3.0, 3.0, 5.0), (LX, LY, 0), mat_plain('plinth', '#c8c0b2', rough=0.7), bev=0.05)
    box('Plinth cap', (3.4, 3.4, 0.4), (LX, LY, 5.0), mat_plain('plinth', '#c8c0b2', rough=0.7))
    green = mat_plain('verdigris', '#7aa898', metal=0.4, rough=0.55)
    cyl('Liberty robe', 0.8, 3.2, (LX, LY, 5.4), green, verts=24, r2=0.45)
    cyl('Liberty shoulders', 0.45, 0.6, (LX, LY, 8.6), green, verts=16, r2=0.3)
    sphere('Liberty head', 0.32, (LX, LY, 9.45), green, segs=20)
    for k in range(7):
        a = math.radians(-90 + k * 30)
        rod(f'Crown ray {k}', (LX + 0.2 * math.cos(a), LY - 0.1, 9.65), (LX + 0.6 * math.cos(a), LY - 0.15, 9.65 + 0.45 * math.sin(a) + 0.3), 0.03, green)
    rod('Liberty arm', (LX + 0.35, LY, 8.9), (LX + 0.55, LY, 10.6), 0.12, green)
    cyl('Liberty torch', 0.16, 0.35, (LX + 0.55, LY, 10.6), mat_plain('torch-gold', '#e8b84a', metal=0.9), verts=12, r2=0.24)
    box('Liberty tablet', (0.35, 0.12, 0.6), (LX - 0.55, LY - 0.4, 7.6), green, rot=(0, -20, 0))
    board('Park sign', ['お台場海浜公園'], (8.0, FY - 1.5, 0.0), 2.6, 0.9, '#1d3a6a', glow=0.3, latin_sub='ODAIBA SEASIDE PARK')
    crowd(rnd, 9, (-12, 12), (9.0, FY - 1.0), pool=NIGHT + STREET + STREAMERS)
    # props: a beach bench (left), the boardwalk rail (right)
    B = [box('Bench', (2.0, 0.5, 0.44), (-3.6, 6.8, 0), mat_wood('bench-teak', '#a07a54', '#7a5a3e', scale=4))]
    room.prop('Bench', B)
    R = [box('Rail', (3.6, 0.06, 0.06), (4.6, 7.4, 1.0), mat_plain('rail-steel', '#e0e2e4', metal=0.9))]
    for k in range(5):
        R.append(rod(f'Rail post {k}', (2.8 + k * 0.9, 7.4, 0), (2.8 + k * 0.9, 7.4, 1.0), 0.03, mat_plain('rail-steel', '#e0e2e4', metal=0.9)))
    room.prop('Rail', R)
    return room, 'golden'


# ======================================================================= Tokyo Big Sight (inside, an expo hall)
def build_bigsight():
    """An exhibition hall at Big Sight on a show day: steel roof trusses, booths with towering screens, banners over
    the aisles and a queue for every demo."""
    light('inside')
    roomkit.world_color(hexrgb('#E8ECF2'), 0.5)
    FY = 22.0
    room = make_room('sl-tokyo-bigsight', seam_for(FY))
    room.floor_catcher(ground(FY, mat_tiles('hall-floor', '#b8bcc0', '#b0b4b8', '#8a8e92', size=1.5, rough=0.4, coat=0.3), depth=50, width=60))
    box('Hall wall', (80, 0.4, 16), (0, FY + 0.2, 0), mat_plain('hall-wall', '#d8dce0', rough=0.6))
    for k in range(-6, 7):
        box(f'Truss {k}', (0.4, 40, 0.8), (k * 5.0, FY - 10, 11), mat_plain('truss', '#e8eaec', metal=0.5))
        box(f'Roof light {k}', (2.0, 30, 0.05), (k * 5.0 + 2.5, FY - 8, 11.6), lit('roof-light', '#ffffff', 4))
    area_light('Hall light', (0, FY - 8, 11), (40, 20), 6000, hexrgb('#f6f8ff'))
    booths = [('NEW GAMES', '新作ゲーム', '#e8392e'), ('INDIE', 'インディー', '#2a6fd0'), ('CREATORS', 'クリエイター', '#9a6ad8'), ('VR', 'VR体験', '#3aa25a'), ('ESPORTS', 'eスポーツ', '#f28a2a')]
    for i, x in enumerate((-16, -8, 0, 8, 16)):
        e, j, c = booths[i]
        y = FY - 4 - (i % 2) * 2
        box(f'Booth back {i}', (6.4, 0.4, 4.6), (x, y, 0), mat_plain(f'booth{i}', c, rough=0.5))
        panel(f'Booth screen {i}', (4.8, 2.7), (x, y - 0.22, 1.4), stream_ui(f'bs-screen-{i}', title='LIVE', viewers=f'{rnd_k(i)}K', scene=c, accent=c), glow=2.0, rough=1.0)
        board(f'Booth name {i}', [e], (x, y - 0.22, 4.4), 5.0, 0.8, '#ffffff', c, glow=0.4, latin_sub=j)
        box(f'Booth counter {i}', (3.0, 0.8, 1.0), (x, y - 1.4, 0), mat_plain('booth-counter', '#f4f4f2', rough=0.4))
    for k in range(3):
        board(f'Hanging banner {k}', ['東京ビッグサイト'] if k == 1 else ['GAME EXPO'], (-12 + k * 12, FY - 8, 7.0), 5.0, 1.2, ['#1d3a6a', '#ffffff', '#1d3a6a'][k], ['#ffffff', '#1d3a6a', '#ffffff'][k], glow=0.4, latin_sub='TOKYO BIG SIGHT' if k == 1 else 'HALL EAST 1')
    crowd(random.Random(24), 22, (-16, 16), (9.0, FY - 6), pool=OTAKU + STREAMERS + CREATORS)
    # props: a demo station (left), a barrier with a queue sign (right)
    D = [box('Demo table', (1.4, 0.7, 0.9), (-3.4, 6.8, 0), mat_plain('demo-table', '#1a1a1e', rough=0.4)),
         box('Demo monitor', (0.9, 0.05, 0.55), (-3.4, 6.95, 1.2), mat_plain('mon', '#111', rough=0.3)),
         panel('Demo screen', (0.86, 0.5), (-3.4, 6.92, 1.22), stream_ui('bs-demo', title='DEMO', viewers='PLAY', accent='#e8392e'), glow=2.0),
         box('Demo stand', (0.05, 0.05, 0.3), (-3.4, 6.98, 0.9), mat_plain('stand', '#333', metal=0.6)),
         box('Controller', (0.18, 0.1, 0.04), (-3.4, 6.6, 0.9), mat_plain('pad', '#f4f4f2', rough=0.4))]
    room.prop('Demo station', D)
    Q = [box('Barrier', (3.2, 0.06, 0.06), (4.4, 7.2, 0.95), mat_plain('barrier', '#e8392e', rough=0.4))]
    for k in range(3):
        Q.append(cyl(f'Barrier post {k}', 0.05, 1.0, (2.8 + k * 1.6, 7.2, 0), mat_plain('barrier-post', '#c8ccd0', metal=0.7), verts=12))
    Q.append(panel('Queue sign', (0.8, 0.5), (2.8, 7.14, 1.0), sign('queue', ['最後尾', 'END OF LINE'], 0.8, 0.5, '#f2c230', '#1a1a1a'), glow=0.2))
    room.prop('Queue', Q)
    return room, 'inside'


def rnd_k(i):
    return [212, 48, 96, 31, 154][i % 5]




if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    roomkit.QUICK = '--quick' in args
    # only this file's rooms (scenes.py's Miami builders come in with its star import)
    SCENES = {k[6:]: v for k, v in list(globals().items()) if k.startswith('build_') and callable(v) and v.__module__ == __name__}
    which = [a for a in args if not a.startswith('--')] or list(SCENES)
    for name in which:
        S.PEOPLE.clear()
        r, mode = SCENES[name]()
        if roomkit.QUICK:
            bpy.context.scene.cycles.samples = 12
        tint = {'inside': 'day', 'dusk': 'golden'}.get(mode, mode)
        if '--check' in args:
            bpy.context.scene.render.filepath = os.path.join(S.OUT, r.id + '-check.png')
            bpy.ops.render.render(write_still=True)
            from PIL import Image
            im = Image.open(bpy.context.scene.render.filepath).convert('RGBA').resize((roomkit.W, roomkit.H))
            im = S.people_post(tint)(im) if S.PEOPLE else im
            im.convert('RGB').save(os.path.join(S.OUT, r.id + '-check.jpg'), quality=85)
            continue
        r.render()
        r.export(bloom=0.25 if mode in ('night', 'dusk') else 0.12, post=S.people_post(tint) if S.PEOPLE else None)
        grade(r.id, mode)
