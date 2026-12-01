import numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageChops
import os, math, random
SP = os.environ.get('ICON_WORK', os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
N = 1024

def arr(im): return np.asarray(im.convert('RGBA')).astype(np.float32) / 255
def img(a): return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA' if a.shape[2] == 4 else 'RGB')

_cache = {}
def char(name):
    if name not in _cache:
        for d in ('chars3', 'chars2', 'chars'):
            p = f'{SP}/{d}/{name}.png'
            if os.path.exists(p):
                _cache[name] = Image.open(p).convert('RGBA'); break
    return _cache[name]

def frame_char(name, box, flip=False):
    """box = (x0, y0, w) square-ish crop in the 3600x3750 render; returns 1024 RGBA layer."""
    im = char(name)
    x0, y0, w = box
    c = im.crop((x0, y0, x0 + w, y0 + w)).resize((N, N), Image.LANCZOS)
    return c.transpose(Image.FLIP_LEFT_RIGHT) if flip else c

def bg(path, box=None, blur=0, bright=1.0, sat=1.0, tint=None):
    im = Image.open(path if path.startswith('/') else f'{REPO}/{path}').convert('RGB')
    if box:
        im = im.crop(box)
    w, h = im.size; s = max(N / w, N / h)
    im = im.resize((math.ceil(w * s), math.ceil(h * s)), Image.LANCZOS)
    w, h = im.size; im = im.crop(((w - N) // 2, (h - N) // 2, (w - N) // 2 + N, (h - N) // 2 + N))
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    a = arr(im)[..., :3]
    g = a.mean(2, keepdims=True); a = g + (a - g) * sat
    a = a * bright
    if tint is not None: a = a * np.array(tint)
    return np.clip(a, 0, 1)

def solid(c):
    return np.ones((N, N, 3), np.float32) * np.array(c, np.float32)

def radial(cx, cy, r, c0, c1, power=1.0):
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    d = np.clip(np.hypot(x - cx, y - cy) / r, 0, 1) ** power
    return np.array(c0) * (1 - d[..., None]) + np.array(c1) * d[..., None]

def blur_a(a, r):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255

def blur_rgb(a, r):
    return arr(img(a).convert('RGB').filter(ImageFilter.GaussianBlur(r)))[..., :3]

def light_char(layer, key=(1, .9, .8), key_dir=(-1, 0), key_amt=.35, ambient=(.75, .75, .85),
               rim=(1, .3, .8), rim_dir=(1, 0), rim_w=14, rim_amt=1.2, rim2=None, rim2_dir=(-1, 0), contrast=1.08):
    """Relight a cut-out: ambient tint, directional key gradient, coloured rim light from the alpha edge."""
    a = arr(layer); rgb, al = a[..., :3], a[..., 3]
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N
    g = np.clip(.5 + (x - .5) * key_dir[0] + (y - .5) * key_dir[1], 0, 1)[..., None]
    out = rgb * np.array(ambient) * (1 - key_amt + key_amt * 2 * g * np.array(key))
    out = np.clip((out - .5) * contrast + .5, 0, 1)
    def rimlight(col, d, amt):
        dx, dy = int(-d[0] * rim_w), int(-d[1] * rim_w)
        sh = np.roll(np.roll(al, dy, 0), dx, 1)
        edge = np.clip(al - sh, 0, 1)
        edge = blur_a(edge, rim_w * .35) * al
        return edge[..., None] * np.array(col) * amt
    out = out + rimlight(rim, rim_dir, rim_amt)
    if rim2: out = out + rimlight(rim2, rim2_dir, rim_amt * .8)
    return np.dstack([np.clip(out, 0, 1), al])

def over(base, layer, opacity=1.0):
    al = layer[..., 3:4] * opacity
    return base * (1 - al) + layer[..., :3] * al

def add(base, light): return np.clip(base + light, 0, 1)
def screen(base, light): return 1 - (1 - base) * (1 - np.clip(light, 0, 1))

def glow_from_alpha(layer, col, r, amt):
    al = blur_a(layer[..., 3], r)
    return al[..., None] * np.array(col) * amt

def vignette(a, amt=.55, power=2.2, cx=.5, cy=.5):
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N
    d = np.clip(np.hypot(x - cx, y - cy) / .72, 0, 1) ** power
    return a * (1 - amt * d)[..., None]

def bloom(a, thresh=.7, r=24, amt=.6):
    b = np.clip((a - thresh) / (1 - thresh), 0, 1)
    return screen(a, blur_rgb(b, r) * amt)

def grade(a, lift=(0, 0, 0), gain=(1, 1, 1), gamma=1.0, sat=1.0):
    a = np.clip(a * np.array(gain) + np.array(lift), 0, 1) ** gamma
    g = a.mean(2, keepdims=True)
    return np.clip(g + (a - g) * sat, 0, 1)

def grain(a, amt=.025, seed=1):
    rng = np.random.default_rng(seed)
    return np.clip(a + rng.normal(0, amt, (N, N, 1)).astype(np.float32), 0, 1)

def draw_layer(fn, blur=0):
    """fn(draw) on an RGBA 4x supersampled canvas -> float RGBA layer."""
    S = 2
    im = Image.new('RGBA', (N * S, N * S), (0, 0, 0, 0)); fn(ImageDraw.Draw(im), S)
    im = im.resize((N, N), Image.LANCZOS)
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    return arr(im)

def light_layer(fn, col, blur, amt=1.0):
    """Additive light shape: draw white shapes, blur, colourise."""
    l = draw_layer(fn, blur)
    return l[..., 3:4] * np.array(col) * amt

def bokeh(n, cols, rmin, rmax, region=(0, 0, N, N), seed=3, alpha=(.15, .5), blur=3):
    rng = random.Random(seed)
    def f(d, S):
        for _ in range(n):
            r = rng.uniform(rmin, rmax) * S
            x = rng.uniform(region[0], region[2]) * S; y = rng.uniform(region[1], region[3]) * S
            c = rng.choice(cols); al = int(255 * rng.uniform(*alpha))
            d.ellipse((x - r, y - r, x + r, y + r), fill=(int(c[0] * 255), int(c[1] * 255), int(c[2] * 255), al))
    l = draw_layer(f, blur)
    return l[..., :3] * l[..., 3:4]

def tally(cx, cy, r, col=(1, .29, .23)):
    """Red on-air dot with a soft glow: returns (glow light, dot layer)."""
    glow = light_layer(lambda d, S: d.ellipse(((cx - r * 2.2) * S, (cy - r * 2.2) * S, (cx + r * 2.2) * S, (cy + r * 2.2) * S), fill='white'), col, r * 1.4, .9)
    def dot(d, S):
        d.ellipse(((cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S), fill=(int(col[0] * 255), int(col[1] * 255), int(col[2] * 255), 255))
        h = r * .35
        d.ellipse(((cx - r * .45 - h) * S, (cy - r * .45 - h) * S, (cx - r * .45 + h) * S, (cy - r * .45 + h) * S), fill=(255, 210, 200, 110))
    return glow, draw_layer(dot)

def save(a, name):
    os.makedirs(f'{SP}/icons', exist_ok=True)
    im = img(a[..., :3] if a.shape[2] == 4 else a).convert('RGB')
    im.save(f'{SP}/icons/{name}.png')
    return im
