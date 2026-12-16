# Turns render.mjs's colour renders of the game's Rive characters into Fantasy World's black crowd silhouettes:
# - assets/arrivals/crowd.png + src/classic/arrival-crowd.json: the arrival crowd sheet the entrance stills cut people from
# - assets/scene/props/people/<name>.webp: the background people in rooms (sizes and feet printed for props.ts)
# Held things are drawn onto the silhouette at the figure's own hand: spears and staffs at the hanging hand, banners and
# torches in a raised one. Hoods are pulled up over the rig's own head. Nobody is drawn from scratch.
# Needs numpy, Pillow and scipy. Run: python3 scripts/medieval-crowd/pack.py
import json, math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, '../..'))
CACHE = os.path.join(HERE, '.cache')
INK = (9, 9, 13)
# A standing figure, crown of the head to the soles, on the arrival sheet and in the room cut-outs (both as before).
SHEET_BODY, ROOM_BODY = 100, 300

figs = json.load(open(os.path.join(CACHE, 'figures.json')))
probes = {(f['action'], f['time']): f for f in figs if f.get('probe')}

def alpha(f):
    return np.array(Image.open(os.path.join(CACHE, f['file'])).convert('RGBA'))

def skin_colour(f):
    """The bald probe's skin, sampled across its brow when standing at rest."""
    im = alpha(f).astype(int)
    ys, xs = np.nonzero(im[..., 3] > 200)
    y = ys.min() + 40
    row = np.nonzero(im[y, :, 3] > 200)[0]
    return im[y, row.min() + 4:row.max() - 4, :3].mean(0)

FACE = skin_colour(probes[(0, 0.5)])

def probe_parts(f):
    """Head box and hands in a bare-handed probe: the skin-coloured blobs (the largest is the face)."""
    im = alpha(f).astype(int)
    a = im[..., 3] > 200
    ys, xs = np.nonzero(a)
    face = FACE
    skin = a & (np.abs(im[..., :3] - face).sum(-1) < 70)
    lab, n = ndimage.label(skin)
    blobs = []
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        area = (lab[sl] == i).sum()
        if area > 150:
            blobs.append((area, sl))
    blobs.sort(key=lambda b: -b[0])
    head = blobs[0][1]
    hands = [((sl[1].start + sl[1].stop) / 2, (sl[0].start + sl[0].stop) / 2, sl[0].start) for _, sl in blobs[1:3]]
    return {'head': (head[1].start, head[1].stop, head[0].start, head[0].stop), 'hands': hands, 'feet': ys.max()}

parts = {k: probe_parts(f) for k, f in probes.items()}
idle = parts[(0, 0.5)]
_ys = np.nonzero(alpha(probes[(0, 0.5)])[..., 3] > 128)[0]
BODY = _ys.max() - _ys.min()  # the bald probe at rest, crown to soles
PAD = 500  # room above and to the sides for spears and banners

def silhouette(f):
    im = np.pad(alpha(f)[..., 3], PAD)
    m = Image.fromarray(im)
    pr = parts[(f['action'], f['time'])]
    pr = {'head': tuple(v + PAD for v in pr['head']), 'hands': [tuple(v + PAD for v in h) for h in pr['hands']]}
    d = ImageDraw.Draw(m)
    hx0, hx1, hy0, hy1 = pr['head']
    hw = hx1 - hx0
    a = np.array(m) > 40
    ys, xs = np.nonzero(a)
    feet = ys.max()
    if f.get('hood'):
        # A hood up: round the head with room for the hair, a peak falling back, and the cowl over the shoulders.
        cx, top = (hx0 + hx1) / 2, hy0 - .3 * hw
        back = 1 if int(f['file'][4:-4]) % 2 else -1
        d.ellipse([hx0 - .3 * hw, top, hx1 + .3 * hw, hy1 + .15 * hw], fill=255)
        d.ellipse([cx + back * .05 * hw - .62 * hw, top + .02 * hw, cx + back * .05 * hw + .62 * hw, top + .9 * hw], fill=255)
        tail = [(cx + back * .35 * hw, top + .2 * hw), (cx + back * .7 * hw, top + .5 * hw), (cx + back * .78 * hw, hy1 + .9 * hw), (cx + back * .62 * hw, hy1 + .95 * hw)]
        d.polygon(tail, fill=255)
        d.polygon([(hx0 - .28 * hw, hy1 - .2 * hw), (hx1 + .28 * hw, hy1 - .2 * hw), (hx1 + .7 * hw, hy1 + .6 * hw), (hx0 - .7 * hw, hy1 + .6 * hw)], fill=255)
    prop = f.get('prop')
    H = BODY
    if prop in ('spear', 'staff'):
        # The hanging hand: the figure's outer edge on the hand's row, on the probe's front-hand side.
        hand = min(pr['hands'], key=lambda h: h[0])
        y = int(hand[1])
        row = np.nonzero(a[y - 6:y + 6].any(0))[0]
        x = row.min() + .012 * H
        w = .014 * H
        top = hy0 - (.3 if prop == 'spear' else .1) * H
        d.polygon([(x - w, feet - 4), (x + w, feet - 4), (x + w * .8, top), (x - w * .8, top)], fill=255)
        if prop == 'spear':
            L, W = .1 * H, .026 * H
            d.polygon([(x, top - L), (x + W, top - L * .35), (x + w, top + .01 * H), (x - w, top + .01 * H), (x - W, top - L * .35)], fill=255)
            d.rectangle([x - w * 1.6, top - .004 * H, x + w * 1.6, top + .012 * H], fill=255)
        else:
            d.ellipse([x - 2.2 * w, top - 3 * w, x + 2.2 * w, top + 1.4 * w], fill=255)
    elif prop in ('banner', 'torch'):
        # The raised hand: the highest point of the figure above the head.
        y0 = ys.min()
        x = xs[ys <= y0 + 6].mean()
        w = .01 * H
        if prop == 'banner':
            top, bottom = y0 - .42 * H, y0 + .3 * H
            d.polygon([(x - w, bottom), (x + w, bottom), (x + w, top), (x - w, top)], fill=255)
            d.ellipse([x - 2 * w, top - 4 * w, x + 2 * w, top], fill=255)
            out = -1 if x < (hx0 + hx1) / 2 else 1
            fw, fh = .3 * H, .22 * H
            fx = x + out * fw
            d.polygon([(x, top + 2 * w), (fx, top + 2 * w), (fx - out * .07 * H, top + 2 * w + fh * .5), (fx, top + 2 * w + fh), (x, top + 2 * w + fh)], fill=255)
            d.rectangle([min(x, x + out * (fw + .02 * H)), top, max(x, x + out * (fw + .02 * H)), top + 2.4 * w], fill=255)
        else:
            w = .016 * H
            top, bottom = y0 - .12 * H, y0 + .08 * H
            d.polygon([(x - w * .8, bottom), (x + w * .8, bottom), (x + w * 1.6, top), (x - w * 1.6, top)], fill=255)
            d.ellipse([x - 2.6 * w, top - 2.2 * w, x + 2.6 * w, top + .8 * w], fill=255)
            d.polygon([(x - 2.6 * w, top - .7 * w), (x + 2.6 * w, top - .7 * w), (x + .8 * w, top - 8 * w), (x - .2 * w, top - 4.5 * w), (x - 1.4 * w, top - 7 * w)], fill=255)
    return m

def cut(f, body):
    m = silhouette(f)
    k = body * f.get('height', 1) / BODY
    bbox = m.point(lambda v: 255 if v > 8 else 0).getbbox()
    m = m.crop(bbox)
    w, h = max(1, round(m.width * k)), max(1, round(m.height * k))
    m = m.resize((w, h), Image.LANCZOS)
    a = np.array(m)
    rows = np.nonzero(a.max(1) > 128)[0]
    fy = rows.max() + .7
    foot = np.nonzero(a[rows.max() - max(2, h // 40):rows.max() + 1].max(0) > 128)[0]
    return m, (foot.min() + foot.max()) / 2, fy

# ---- the arrival sheet ----
sheet = [f for f in figs if not f.get('probe') and not f.get('room')]
order = {'cheer': 0, 'clap': 1, 'dance': 2, 'film': 3, 'stand': 4}
sheet.sort(key=lambda f: order[f['pose']])
W = 1024
x = y = row = 0
placed = []
for f in sheet:
    m, fx, fy = cut(f, SHEET_BODY)
    if x + m.width > W:
        x = 0; y += row + 2; row = 0
    placed.append((f, m, x, y, fx, fy)); x += m.width + 2; row = max(row, m.height)
atlas = Image.new('L', (W, y + row), 0)
for f, m, x, y, fx, fy in placed:
    atlas.paste(m, (x, y))
atlas = atlas.point(lambda v: v // 17 * 17)
out = os.path.join(REPO, 'assets/arrivals/crowd.png')
Image.merge('LA', (Image.new('L', atlas.size, 0), atlas)).save(out, optimize=True)
data = {'width': W, 'height': atlas.height, 'tall': float(SHEET_BODY),
        'people': [{'x': x, 'y': y, 'w': m.width, 'h': m.height, 'footX': round(fx, 1), 'footY': round(fy, 1), 'pose': f['pose']}
                   for f, m, x, y, fx, fy in placed]}
with open(os.path.join(REPO, 'src/classic/arrival-crowd.json'), 'w') as fh:
    json.dump(data, fh, separators=(',', ':'))
print('sheet', atlas.size, len(placed), os.path.getsize(out))

# ---- the room silhouettes ----
for f in [f for f in figs if f.get('room')]:
    m, fx, fy = cut(f, ROOM_BODY)
    img = Image.new('RGBA', m.size, INK + (0,))
    img.putalpha(m)
    img.save(os.path.join(REPO, f"assets/scene/props/people/{f['room']}.webp"), quality=90)
    print(f" '{f['room']}':[require('../../../assets/scene/props/people/{f['room']}.webp'),{m.width},{m.height},{round(fx, 1)},{round(fy, 1)}],")
