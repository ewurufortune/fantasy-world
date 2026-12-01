"""Before/after previews and a contact sheet for the per-city dressing. Run after build-poppywood-newyork-atlanta.py.
python3 scripts/city-dress/preview-poppywood-newyork-atlanta.py <out-dir>"""
import os, re, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(__file__))
import importlib; build = importlib.import_module("build-poppywood-newyork-atlanta")
ROOT = build.ROOT
src = open(os.path.join(ROOT, 'src', 'location-assets.ts')).read()

def layers(roomname):
    i = src.find(f"{roomname}:[") if f"{roomname}:[" in src else -1
    for key in (f"'{roomname}': [", f'"{roomname}":[', f"{roomname}:[", f"{roomname}: ["):
        i = src.find(key)
        if i >= 0: break
    j = src.find(']', src.find('source', i))
    j = src.find('\n', i)
    block = src[i:src.find('],', i) if src[i:].find('],') < src[i:].find('\n],') or src[i:].find('\n],') < 0 else src.find('\n],', i)]
    out = []
    for m in re.finditer(r'"?name"?:\s*"([^"]+)",\s*"?x"?:\s*(\d+),\s*"?y"?:\s*(\d+),\s*"?width"?:\s*(\d+),\s*"?height"?:\s*(\d+),\s*source:\s*require\("\.\./([^"]+)"\)', block):
        out.append((m.group(1), *map(int, m.groups()[1:5]), m.group(6)))
    return out

def render(roomname, props=(), skip=()):
    ls = layers(roomname)
    im = Image.new('RGBA', (1920, 1080), (0, 0, 0, 255))
    for k, (name, x, y, w, h, p) in enumerate(reversed(ls)):
        if any(s in name for s in skip): continue
        im.alpha_composite(Image.open(os.path.join(ROOT, p)).convert('RGBA').resize((w, h)), (x, y))
        if name in ('Floor',) or (k == 1):
            for f, x2, y2 in props:
                im.alpha_composite(Image.open(f).convert('RGBA'), (x2, y2))
            props = ()
    return im

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    rooms = ['label-boardroom', 'rooftop', 'yacht-deck', 'jet-cabin', 'street', 'label-lobby', 'courthouse-steps', 'club-door']
    cities = ['poppywood', 'newyork', 'atlanta']
    import json
    boxes = json.load(open(os.path.join(out, 'boxes.json')))
    font = ImageFont.truetype(build.FONT, 26)
    for r in rooms:
        tiles = [('shared', render(r))]
        for c in cities:
            ps = [(os.path.join(build.OUT, c, f), x, y) for (cc, f), (x, y, w, h) in [((k.split('/')[0], k.split('/')[1]), v) for k, v in boxes.items()] if cc == c and f.startswith(r + '-')]
            tiles.append((c, render(r, ps)))
        tw, th = 640, 360
        sheet = Image.new('RGB', (tw * 2 + 12, (th + 40) * 2 + 4), (24, 24, 28))
        d = ImageDraw.Draw(sheet)
        for i, (label, im) in enumerate(tiles):
            x, y = (i % 2) * (tw + 12), (i // 2) * (th + 40)
            sheet.paste(im.convert('RGB').resize((tw, th), Image.LANCZOS), (x, y + 36))
            d.text((x + 8, y + 4), f'{r} · {label}', font=font, fill=(240, 240, 240))
        sheet.save(os.path.join(out, f'{r}.png'))
        print('wrote', r)
