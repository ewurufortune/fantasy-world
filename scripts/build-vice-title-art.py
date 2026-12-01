"""Turn the Blender renders in artwork/vice-title/ into the app's title, loading, menu and icon assets.

    python scripts/blender/vice_title.py title|loading|icon   (render first)
    python scripts/build-vice-title-art.py

Loading screen: the sunset-palms render with three crew figures laid over it as duotone cut-outs (ink shadows, magenta
mids, peach highlights) with a dark outline, like the 2002 loading posters. Menu backdrop: the same sunset with no figures.
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ART = os.path.join(ROOT, 'artwork', 'vice-title')
UI = os.path.join(ROOT, 'assets', 'ui', 'vice')
BRAND = os.path.join(ROOT, 'assets', 'branding')
POSES = os.path.join(ROOT, 'assets', 'vice', 'npc-poses')


def hexrgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def duotone(img, stops):
    """Gradient-map an RGBA cut-out by luminance through `stops` [(pos, '#hex'), ...]."""
    a = np.asarray(img.convert('RGBA')).astype(np.float32)
    lum = (a[..., 0] * .299 + a[..., 1] * .587 + a[..., 2] * .114) / 255
    lum = np.clip((lum - .08) / .8, 0, 1)
    pos = np.array([p for p, _ in stops])
    cols = np.stack([hexrgb(c) for _, c in stops])
    out = np.zeros_like(a)
    for ch in range(3):
        out[..., ch] = np.interp(lum, pos, cols[:, ch])
    out[..., 3] = a[..., 3]
    return Image.fromarray(out.astype(np.uint8), 'RGBA')


def outlined(img, width, color='#1B1A3A'):
    alpha = img.split()[3]
    grown = alpha.filter(ImageFilter.MaxFilter(width * 2 + 1))
    base = Image.new('RGBA', img.size, (*hexrgb(color).astype(int), 0))
    base.putalpha(grown)
    base.alpha_composite(img)
    return base


def figure(name, height, stops):
    im = Image.open(os.path.join(POSES, name + '.png')).convert('RGBA')
    im = im.crop(im.getbbox())
    w = round(im.width * height / im.height)
    im = im.resize((w, height), Image.LANCZOS)
    pad = 12
    canvas = Image.new('RGBA', (w + pad * 2, height + pad * 2))
    canvas.paste(im, (pad, pad), im)
    return outlined(duotone(canvas, stops), 5)


def loading():
    bg = Image.open(os.path.join(ART, 'loading.png')).convert('RGBA').resize((1080, 1920), Image.LANCZOS)
    menu = bg.convert('RGB').filter(ImageFilter.GaussianBlur(3)).resize((720, 1280), Image.LANCZOS)
    menu.save(os.path.join(UI, 'menu-backdrop.jpg'), quality=82, optimize=True)
    pink = [(0, '#1B1A3A'), (.45, '#C04FA5'), (.8, '#FF8A9A'), (1, '#FFD9B8')]
    teal = [(0, '#1B1A3A'), (.45, '#2B6FB0'), (.8, '#5ED6D0'), (1, '#E6FFF6')]
    peach = [(0, '#1B1A3A'), (.45, '#B4527A'), (.8, '#FFB35C'), (1, '#FFF1C8')]
    # Feet rest on the shore line; the lower legs fall into the dark band the loading text sits over.
    for name, cx, h, stops, flip in (('sonny-crockley-hip', 905, 900, peach, True), ('ramona-vega-hips', 205, 940, teal, False),
                                     ('vincent-vegas-hip', 760, 1010, pink, True)):
        f = figure(name, h, stops)
        if flip:
            f = f.transpose(Image.FLIP_LEFT_RIGHT)
        bg.alpha_composite(f, (cx - f.width // 2, 1800 - f.height))
    # Fade the bottom to ink so the text and progress bar read cleanly.
    grad = Image.new('L', (1, 1920))
    for y in range(1920):
        grad.putpixel((0, y), int(255 * min(1, max(0, (y - 1280) / 420)) ** 1.3 * .92))
    shade = Image.new('RGBA', bg.size, (27, 22, 54, 255))
    shade.putalpha(grad.resize(bg.size))
    bg.alpha_composite(shade)
    bg.convert('RGB').save(os.path.join(UI, 'loading-background.jpg'), quality=84, optimize=True)


def title():
    im = Image.open(os.path.join(ART, 'title.png')).convert('RGB').resize((1080, 1920), Image.LANCZOS)
    im.save(os.path.join(UI, 'title.jpg'), quality=84, optimize=True)


def icons():
    icon = Image.open(os.path.join(ART, 'icon.png')).convert('RGB').resize((1024, 1024), Image.LANCZOS)
    icon.save(os.path.join(BRAND, 'vice-city-icon.png'), optimize=True)
    icon.resize((64, 64), Image.LANCZOS).save(os.path.join(BRAND, 'vice-city-favicon.png'), optimize=True)
    # Splash: the emblem as a rounded tile; the native splash centres it on dusk ink.
    tile = icon.resize((600, 600), Image.LANCZOS).convert('RGBA')
    mask = Image.new('L', (600 * 4, 600 * 4))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 600 * 4 - 1, 600 * 4 - 1), radius=132 * 4, fill=255)
    tile.putalpha(mask.resize((600, 600), Image.LANCZOS))
    tile.save(os.path.join(BRAND, 'vice-city-splash.png'), optimize=True)


if __name__ == '__main__':
    os.makedirs(UI, exist_ok=True)
    loading()
    title() if os.path.exists(os.path.join(ART, 'title.png')) else None
    icons()
    print('done')
