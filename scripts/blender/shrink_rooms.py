"""Tidies and shrinks rendered room layers for tile use.

  WORK=/tmp/velour-render python3 scripts/blender/shrink_rooms.py events-arrival arena-wing ...

Run after a render and before add_place_rooms.py. For each furniture layer it drops stray specks (bits of
reflection or glow far from the furniture that make the cut-out box needlessly wide), re-crops the layer and
updates $WORK/<room>-layers.json. Then every layer is saved as a 256-colour palette PNG (alpha kept).
"""
import json
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WORK = os.environ.get('WORK', '/tmp/velour-render')
CELL = 8


def despeckle(path, entry):
    """Keep the large connected parts of a furniture layer (on an 8 px grid), re-crop, return the new box."""
    im = np.asarray(Image.open(path).convert('RGBA')).copy()
    a = im[..., 3] > 60  # people cards leave faint (alpha 35) outlines behind in the holdout; ignore them
    h, w = a.shape
    gh, gw = -(-h // CELL), -(-w // CELL)
    grid = np.zeros((gh, gw), bool)
    for y in range(gh):
        for x in range(gw):
            grid[y, x] = a[y * CELL:(y + 1) * CELL, x * CELL:(x + 1) * CELL].any()
    seen = np.zeros_like(grid)
    comps = []
    for y in range(gh):
        for x in range(gw):
            if grid[y, x] and not seen[y, x]:
                stack, cells = [(y, x)], []
                seen[y, x] = True
                while stack:
                    cy, cx = stack.pop()
                    cells.append((cy, cx))
                    for ny in range(cy - 1, cy + 2):
                        for nx in range(cx - 1, cx + 2):
                            if 0 <= ny < gh and 0 <= nx < gw and grid[ny, nx] and not seen[ny, nx]:
                                seen[ny, nx] = True
                                stack.append((ny, nx))
                comps.append(cells)
    if not comps:
        return entry
    biggest = max(len(c) for c in comps)
    keep = np.zeros((gh, gw), bool)
    for c in comps:
        if len(c) == biggest or len(c) >= max(30, biggest * 0.04):
            for cy, cx in c:
                keep[cy, cx] = True
    mask = np.kron(keep, np.ones((CELL, CELL), bool))[:h, :w]
    im[..., 3] = np.where(mask, im[..., 3], 0)
    ys, xs = np.where(im[..., 3] > 10)
    sx = entry['width'] / w
    pad = 3
    x0, x1 = max(0, xs.min() - pad), min(w, xs.max() + pad + 1)
    y0, y1 = max(0, ys.min() - pad), min(h, ys.max() + pad + 1)
    Image.fromarray(im[y0:y1, x0:x1]).save(path)
    return {**entry, 'x': entry['x'] + round(x0 * sx), 'y': entry['y'] + round(y0 * sx),
            'width': round((x1 - x0) * sx), 'height': round((y1 - y0) * sx)}


def shrink(path):
    """256 colours. Opaque walls and floors get a median-cut palette with dithering (smooth light falloff stays
    smooth instead of banding); cut-out furniture keeps its alpha with an octree palette."""
    before = os.path.getsize(path)
    im = Image.open(path).convert('RGBA')
    if im.getextrema()[3][0] == 255:
        rgb = im.convert('RGB')
        pal = rgb.quantize(256, method=Image.Quantize.MEDIANCUT)
        q = rgb.quantize(palette=pal, dither=Image.Dither.FLOYDSTEINBERG)
    else:
        q = im.quantize(256, method=Image.Quantize.FASTOCTREE)
    q.save(path, optimize=True)
    return before, os.path.getsize(path)


if __name__ == '__main__':
    for room in sys.argv[1:]:
        d = os.path.join(ROOT, 'assets', 'scene', 'locations', room)
        meta_path = os.path.join(WORK, f'{room}-layers.json')
        meta = json.load(open(meta_path))
        meta = [e if e['name'] in ('Wall', 'Floor') else despeckle(os.path.join(d, e['file']), e) for e in meta]
        json.dump(meta, open(meta_path, 'w'), indent=1)
        tb = ta = 0
        for f in sorted(os.listdir(d)):
            if f.endswith('.png'):
                b, a = shrink(os.path.join(d, f))
                tb += b
                ta += a
        print(f'{room}: {tb // 1024} KB -> {ta // 1024} KB')
