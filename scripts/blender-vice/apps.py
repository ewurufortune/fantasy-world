"""Icons for the phone apps that only Vice City has (the shared apps keep their usual icons). Minimal, flat, one idea
per icon. Output: 360x360 PNGs in assets/apps/.

    python scripts/blender-vice/apps.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'apps')
N = 1440
SIZE = 360


def gradient(top, bottom):
    t = np.linspace(0, 1, N, dtype=np.float32)[:, None, None]
    a = np.array([int(top[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
    b = np.array([int(bottom[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
    rows = a + (b - a) * t
    return Image.fromarray(np.broadcast_to(rows, (N, N, 3)).astype(np.uint8), 'RGB')


def ledger():
    """The Street Ledger: the city's rankings. Ledger rules with one gold line climbing across them."""
    im = gradient('#14684E', '#0A3F30')
    d = ImageDraw.Draw(im)
    u = N / 100
    for y in (34, 50, 66):
        d.rounded_rectangle((22 * u, (y - 1.2) * u, 78 * u, (y + 1.2) * u), radius=1.2 * u, fill=(236, 229, 210))
    gold = (246, 196, 83)
    pts = [(24 * u, 70 * u), (42 * u, 54 * u), (54 * u, 60 * u), (76 * u, 30 * u)]
    d.line(pts, fill=gold, width=int(7 * u), joint='curve')
    for x, y in pts[:-1]:
        d.ellipse((x - 3.5 * u, y - 3.5 * u, x + 3.5 * u, y + 3.5 * u), fill=gold)
    # Arrow head at the top of the climb.
    d.polygon([(82 * u, 22 * u), (67 * u, 26 * u), (78 * u, 37 * u)], fill=gold)
    return im


ICONS = {'ledger': ledger}

if __name__ == '__main__':
    for name, fn in ICONS.items():
        fn().resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(OUT, name + '.png'), optimize=True)
        print('WROTE', name)
