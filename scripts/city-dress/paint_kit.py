"""Small painting kit for the per-city room dressing (scripts/city-dress/build-poppywood-newyork-atlanta.py).

Everything is drawn in numpy float RGBA (0..1) at the room's own world pixels, with shapes antialiased by
supersampling a PIL mask. Pieces: gradients, building silhouettes with lit windows, palms, round trees, hills.
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SS = 3  # supersampling for shape masks
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'
SERIF = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'


def rgb(c):
    if isinstance(c, str):
        c = c.lstrip('#')
        return np.array([int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)], dtype=np.float32)
    c = np.array(c, dtype=np.float32)
    return c / 255 if c.max() > 1.001 else c


def mix(a, b, t):
    return rgb(a) * (1 - t) + rgb(b) * t


def _box(a, r, axis):
    if r < 1:
        return a
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode='edge'), axis=axis)
    n = a.shape[axis]
    hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
    lo = np.take(c, np.arange(0, n), axis=axis)
    return (hi - lo) / (2 * r + 1)


def gauss(a, sigma):
    """Approximate gaussian blur (three box passes) over the first two axes."""
    r = max(1, int(round(math.sqrt(12 * sigma * sigma / 3 + 1) / 2)))
    if sigma < .9:  # small: a single 3-tap kernel
        k = np.array([sigma / 2, 1 - sigma, sigma / 2], np.float32)
        for ax in (0, 1):
            p = [(0, 0)] * a.ndim; p[ax] = (1, 1)
            b = np.pad(a, p, mode='edge')
            n = a.shape[ax]
            a = sum(k[i] * np.take(b, np.arange(i, i + n), axis=ax) for i in range(3))
        return a
    for _ in range(3):
        a = _box(_box(a, r, 0), r, 1)
    return a


class Canvas:
    def __init__(self, w, h, fill=None):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), np.float32)
        if fill is not None:
            self.a[..., :3] = rgb(fill)
            self.a[..., 3] = 1

    # -- masks -------------------------------------------------------------------------------------------
    def mask(self, fn):
        """fn(draw, s) draws white shapes on a supersampled L image; s scales coordinates."""
        im = Image.new('L', (self.w * SS, self.h * SS), 0)
        fn(ImageDraw.Draw(im), SS)
        return np.asarray(im.resize((self.w, self.h), Image.LANCZOS), np.float32) / 255

    def poly_mask(self, pts):
        return self.mask(lambda d, s: d.polygon([(x * s, y * s) for x, y in pts], fill=255))

    # -- painting ----------------------------------------------------------------------------------------
    def paint(self, m, color, alpha=1.0):
        """Paint color (rgb, or an HxWx3 array) through mask m (HxW float)."""
        m = np.clip(m * alpha, 0, 1)[..., None]
        col = color if isinstance(color, np.ndarray) and color.ndim == 3 else rgb(color)[None, None, :]
        src_a = m
        dst_a = self.a[..., 3:4]
        out_a = src_a + dst_a * (1 - src_a)
        out_rgb = (col * src_a + self.a[..., :3] * dst_a * (1 - src_a)) / np.maximum(out_a, 1e-6)
        self.a[..., :3] = out_rgb
        self.a[..., 3:4] = out_a

    def over(self, other, x=0, y=0):
        """Composite another canvas onto this one at (x, y)."""
        h, w = other.h, other.w
        sub = Canvas(w, h)
        sub.a = self.a[y:y + h, x:x + w].copy()
        sub.paint(other.a[..., 3], other.a[..., :3])
        self.a[y:y + h, x:x + w] = sub.a

    def vgrad(self, stops, y0=0, y1=None):
        """HxWx3 colour array: vertical gradient through (t, colour) stops between rows y0 and y1."""
        y1 = self.h if y1 is None else y1
        t = np.clip((np.arange(self.h) - y0) / max(1, y1 - y0), 0, 1)
        ts = [s[0] for s in stops]
        cols = np.stack([rgb(s[1]) for s in stops])
        out = np.stack([np.interp(t, ts, cols[:, k]) for k in range(3)], -1)
        return np.broadcast_to(out[:, None, :], (self.h, self.w, 3)).astype(np.float32)

    def blur(self, r):
        if r <= 0:
            return
        pre = self.a.copy()
        pre[..., :3] *= pre[..., 3:4]
        out = gauss(pre, r)
        out[..., :3] /= np.maximum(out[..., 3:4], 1e-6)
        self.a = np.clip(out, 0, 1)

    def grain(self, rng, amt=0.012):
        self.a[..., :3] = np.clip(self.a[..., :3] + rng.normal(0, amt, self.a[..., :3].shape).astype(np.float32), 0, 1)

    def image(self):
        return Image.fromarray((np.clip(self.a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')

    def save(self, path, colors=None):
        im = self.image()
        # Fully transparent pixels carry no colour, so they compress away.
        arr = np.asarray(im).copy()
        arr[arr[..., 3] == 0] = 0
        im = Image.fromarray(arr, 'RGBA')
        if colors:
            im = im.quantize(colors=colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
        im.save(path, optimize=True)


# -- shapes ------------------------------------------------------------------------------------------------
def tower_outline(kind, x, base, w, h):
    """Polygon (list of points) for a tower whose footprint starts at x, base row `base`, size w×h."""
    top = base - h
    cx = x + w / 2
    if kind == 'box':
        return [(x, base), (x, top), (x + w, top), (x + w, base)]
    if kind == 'slant':
        return [(x, base), (x, top + h * .08), (x + w, top), (x + w, base)]
    if kind == 'spire':  # flat top with a thin mast
        t2 = top + h * .12
        return [(x, base), (x, t2), (cx - w * .06, t2), (cx, top), (cx + w * .06, t2), (x + w, t2), (x + w, base)]
    if kind == 'stepped':  # art deco setbacks and a mast (Empire State style)
        y1, y2, y3, y4 = base - h * .55, base - h * .72, base - h * .82, base - h * .9
        return [(x, base), (x, y1), (x + w * .12, y1), (x + w * .12, y2), (x + w * .27, y2), (x + w * .27, y3),
                (x + w * .38, y3), (x + w * .38, y4), (cx - w * .04, y4), (cx, top), (cx + w * .04, y4),
                (x + w * .62, y4), (x + w * .62, y3), (x + w * .73, y3), (x + w * .73, y2), (x + w * .88, y2),
                (x + w * .88, y1), (x + w, y1), (x + w, base)]
    if kind == 'crown':  # stacked arches and a needle (Chrysler style)
        y1 = base - h * .74
        pts = [(x, base), (x, y1)]
        steps = 5
        for i in range(steps):
            f0 = i / steps
            inset = w * (.08 + .07 * i)
            yb = y1 - h * .035 * i
            pts += [(x + inset, yb), (x + inset + w * .02, yb - h * .03)]
        pts += [(cx - w * .03, y1 - h * .2), (cx, top), (cx + w * .03, y1 - h * .2)]
        for i in reversed(range(steps)):
            inset = w * (.08 + .07 * i)
            yb = y1 - h * .035 * i
            pts += [(x + w - inset - w * .02, yb - h * .03), (x + w - inset, yb)]
        pts += [(x + w, y1), (x + w, base)]
        return pts
    if kind == 'taper':  # tapering glass tower with a spire (One World Trade style)
        y1 = base - h * .78
        return [(x, base), (x, base - h * .15), (x + w * .2, y1), (cx - w * .02, y1), (cx, top),
                (cx + w * .02, y1), (x + w * .8, y1), (x + w, base - h * .15), (x + w, base)]
    if kind == 'pyramid':  # box with a pyramid cap and gold mast (Bank of America Plaza style)
        y1, y2 = base - h * .76, base - h * .9
        return [(x, base), (x, y1), (x + w * .1, y1), (cx - w * .06, y2), (cx, top), (cx + w * .06, y2),
                (x + w * .9, y1), (x + w, y1), (x + w, base)]
    if kind == 'dome':
        y1 = base - h * .82
        pts = [(x, base), (x, y1)]
        for i in range(13):
            a = math.pi * (1 - i / 12)
            pts.append((cx + math.cos(a) * w / 2, y1 - math.sin(a) * h * .18))
        return pts + [(x + w, y1), (x + w, base)]
    if kind == 'round':  # cylinder (Westin style): rounded top edge
        return [(x, base), (x, top + 4), (x + w * .15, top), (x + w * .85, top), (x + w, top + 4), (x + w, base)]
    if kind == 'gable':  # pitched roof (rowhouse, studio)
        return [(x, base), (x, top + h * .25), (cx, top), (x + w, top + h * .25), (x + w, base)]
    if kind == 'arch':  # soundstage: barrel roof
        pts = [(x, base), (x, top + h * .3)]
        for i in range(13):
            a = math.pi * (1 - i / 12)
            pts.append((cx + math.cos(a) * w / 2, top + h * .3 - math.sin(a) * h * .3))
        return pts + [(x + w, top + h * .3), (x + w, base)]
    raise ValueError(kind)


def tower(cv, rng, kind, x, base, w, h, body, *, lit=.3, win=None, win_cols=('#ffd9a0', '#ffe8c2', '#cfe0ff'),
          shade=None, rim=None, rim_side=1, flat=False, dot=None, gap=None, glow=0.0):
    """Draws one building: a filled silhouette, optional rim light, and a grid of lit windows clipped to it."""
    pts = tower_outline(kind, x, base, w, h)
    m = cv.poly_mask(pts)
    if flat:
        cv.paint(m, body)
    else:
        top_c = rgb(shade) if shade is not None else mix(body, '#ffffff', .12)
        col = cv.vgrad([(0, top_c), (1, body)], base - h, base)
        if kind == 'round':
            xs = np.clip((np.arange(cv.w) - x) / max(w, 1), 0, 1)
            k = (.75 + .35 * np.sin(xs * math.pi))[None, :, None]
            col = np.clip(col * k, 0, 1)
        cv.paint(m, col)
        if rim is not None:
            xs = (np.arange(cv.w, dtype=np.float32) - x) / max(w, 1)
            ramp = np.clip((xs - .55) / .45, 0, 1) if rim_side > 0 else np.clip((.45 - xs) / .45, 0, 1)
            cv.paint(m * (ramp ** 1.5)[None, :], rim, .32)
    # windows
    if win is None:
        return m
    sx, sy = win
    dot = dot or max(1.5, sx * .45)
    cols = [rgb(c) for c in win_cols]
    picks = []
    yy = base - h * .05 - sy
    while yy > base - h * .95:
        xx = x + sx * .6
        while xx < x + w - sx * .4:
            if rng.random() < lit:
                picks.append((xx, yy, int(rng.integers(len(cols))), int(150 + 105 * rng.random())))
            xx += sx
        yy -= sy
    for ci, wc in enumerate(cols):
        def draw(d, s, ci=ci):
            for xx, yy, c, v in picks:
                if c == ci:
                    d.rectangle([xx * s, yy * s, (xx + dot) * s, (yy + dot * (sy / sx) * .9) * s], fill=v)
        wm = cv.mask(draw) * m
        cv.paint(wm, wc)
        if glow:
            g = Canvas(cv.w, cv.h)
            g.paint(wm, wc)
            g.blur(3)
            cv.paint(g.a[..., 3] * glow, wc)
    return m


def palm(cv, x, base, h, color, lean=0.15, fronds=7, frond_len=None, width=None):
    """A palm silhouette: a curved trunk and drooping fronds."""
    frond_len = frond_len or h * .32
    width = width or max(2, h * .035)
    tx, ty = x + lean * h, base - h
    def draw(d, s):
        n = 24
        pts_l, pts_r = [], []
        for i in range(n + 1):
            t = i / n
            px = x + lean * h * (t ** 1.6)
            py = base - h * t
            wd = width * (1 - .45 * t)
            pts_l.append(((px - wd / 2) * s, py * s))
            pts_r.append(((px + wd / 2) * s, py * s))
        d.polygon(pts_l + pts_r[::-1], fill=255)
        for k in range(fronds):
            a = -math.pi * .95 + (math.pi * 1.9) * k / max(1, fronds - 1)
            ln = frond_len * (.8 + .25 * math.cos(k * 1.7))
            pts_a, pts_b = [], []
            for i in range(12):
                t = i / 11
                fx = tx + math.cos(a) * ln * t
                fy = ty + math.sin(a) * ln * t * .5 + (ln * .55) * t * t
                wd = frond_len * .09 * math.sin(math.pi * min(1, t * 1.15 + .05))
                pts_a.append((fx * s, (fy - wd) * s))
                pts_b.append((fx * s, (fy + wd) * s))
            d.polygon(pts_a + pts_b[::-1], fill=255)
        d.ellipse([(tx - width) * s, (ty - width) * s, (tx + width) * s, (ty + width) * s], fill=255)
    cv.paint(cv.mask(draw), color)


def trees(cv, rng, x0, x1, base, size, color, color2=None, rows=2, density=1.0):
    """A band of round canopies (southern greenery)."""
    def draw(d, s):
        for r in range(rows):
            xx = x0 - size
            while xx < x1 + size:
                rr = size * (.6 + .6 * rng.random())
                yy = base - size * .4 - r * size * .55 - rng.random() * size * .3
                d.ellipse([(xx - rr) * s, (yy - rr) * s, (xx + rr) * s, (yy + rr) * s], fill=255)
                xx += size * (.7 + .5 * rng.random()) / density
        d.rectangle([x0 * s, (base - size * .5) * s, x1 * s, base * s], fill=255)
    m = cv.mask(draw)
    if color2 is not None:
        col = cv.vgrad([(0, color2), (1, color)], base - size * 2.5, base)
        cv.paint(m, col)
    else:
        cv.paint(m, color)
    return m


def ridge(w, rng, base, amp, waves=((1.0, 1.0),), phase=None):
    """Row heights for a hill line: base minus a sum of sines."""
    xs = np.arange(w, dtype=np.float32)
    y = np.full(w, base, np.float32)
    for f, a in waves:
        p = rng.random() * 6.28 if phase is None else phase
        y -= amp * a * (.5 + .5 * np.sin(xs / w * math.pi * 2 * f + p))
    return y


def hill(cv, ys, color, x0=0, bottom=None):
    bottom = cv.h if bottom is None else bottom
    pts = [(x0, bottom)] + [(x0 + i, float(v)) for i, v in enumerate(ys)] + [(x0 + len(ys) - 1, bottom)]
    m = cv.poly_mask(pts)
    cv.paint(m, color)
    return m


def text_mask(cv, txt, x, y, size, font=FONT, anchor='la', spacing=0):
    f = ImageFont.truetype(font, int(size * SS))
    def draw(d, s):
        if spacing:
            xx = x * s
            for ch in txt:
                d.text((xx, y * s), ch, font=f, fill=255, anchor=anchor)
                xx += f.getlength(ch) + spacing * s
        else:
            d.text((x * s, y * s), txt, font=f, fill=255, anchor=anchor)
    return cv.mask(draw)


def sign_letters(cv, txt, xs, ys, size, color, font=FONT):
    """Hillside sign: each letter stands on its own spot (xs[i], ys[i] = foot of the letter)."""
    f = ImageFont.truetype(font, int(size * SS))
    def draw(d, s):
        for ch, x, y in zip(txt, xs, ys):
            d.text((x * s, y * s), ch, font=f, fill=255, anchor='ms')
    cv.paint(cv.mask(draw), color)
