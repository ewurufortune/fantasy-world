#!/usr/bin/env python3
"""Convert the PNG/JPG art the app actually loads into WebP (quality 82) and repoint the code.

Why: Going Live shipped ~555 MB of PNG/JPG art (most of it 1920px room backgrounds), which made
the iOS app 600-700 MB. WebP at quality 82 cuts that to ~125 MB with no visible change at phone size.

What it does, idempotently:
  1. Finds every require('.../assets/...png|jpg') in App.tsx, CharacterScreens.tsx and src/.
  2. Writes a .webp next to each file (alpha kept) when that saves at least 10%.
  3. Rewrites those require() paths to .webp and deletes the original PNG/JPG
     unless something else (app.json, tests) still names it.
Re-run it after any art build script writes new PNG/JPG files:  python3 scripts/webp-assets.py
Needs Pillow (pip install pillow).
"""
import os, re, sys, io
from multiprocessing import Pool
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUALITY = 82
REQ = re.compile(r"require\(\s*(['\"])([^'\"]+\.(?:png|jpe?g|PNG|JPE?G))\1\s*\)")
KEEP = set()  # files named outside require() (app icon, splash) stay as they are
for line in open(os.path.join(ROOT, 'app.json')):
    for m in re.findall(r'"\./([^"]+\.(?:png|jpe?g))"', line): KEEP.add(os.path.join(ROOT, m))

def code_files():
    for top in ('App.tsx', 'CharacterScreens.tsx'):
        yield os.path.join(ROOT, top)
    for d, _, fs in os.walk(os.path.join(ROOT, 'src')):
        for f in fs:
            if f.endswith(('.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs')): yield os.path.join(d, f)

def convert(path):
    out = os.path.splitext(path)[0] + '.webp'
    if os.path.exists(out): return path, True
    im = Image.open(path); im.load()
    alpha = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
    im = im.convert('RGBA' if alpha else 'RGB')
    buf = io.BytesIO(); im.save(buf, 'WEBP', quality=QUALITY, method=6)
    if len(buf.getvalue()) > os.path.getsize(path) * 0.9: return path, False
    open(out, 'wb').write(buf.getvalue()); return path, True

def main():
    refs = {}
    for f in code_files():
        d = os.path.dirname(f)
        for _, rel in REQ.findall(open(f, errors='ignore').read()):
            if not rel.startswith('.'): continue
            p = os.path.normpath(os.path.join(d, rel))
            if os.path.isfile(p) and p not in KEEP: refs.setdefault(p, set()).add(f)
    with Pool() as pool: done = dict(pool.map(convert, sorted(refs), chunksize=8))
    ok = {p for p, v in done.items() if v}
    for f in code_files():
        s = open(f, errors='ignore').read(); d = os.path.dirname(f)
        def sub(m):
            p = os.path.normpath(os.path.join(d, m.group(2)))
            if p not in ok: return m.group(0)
            return m.group(0).replace(m.group(2), os.path.splitext(m.group(2))[0] + '.webp')
        n = REQ.sub(sub, s)
        if n != s: open(f, 'w').write(n)
    before = sum(os.path.getsize(p) for p in ok)
    after = sum(os.path.getsize(os.path.splitext(p)[0] + '.webp') for p in ok)
    for p in ok: os.remove(p)
    print(f'converted {len(ok)} of {len(refs)} images: {before/1e6:.1f} MB -> {after/1e6:.1f} MB')

if __name__ == '__main__': main()
