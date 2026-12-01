# Crops, sizes and compresses the raw Blender renders from scripts/blender/luxury-bags.py into assets/luxury/bags:
# 720×480 transparent PNGs (the 3:2 of the other Luxury Store paintings, smaller files), the bag centred with even margins.
#   python scripts/build-luxury-bags.py /tmp/luxury-bags
import os, sys
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/luxury-bags'
DST = os.path.join(os.path.dirname(__file__), '..', 'assets', 'luxury', 'bags')
W, H, BOX_W, BOX_H = 720, 480, 615, 420
os.makedirs(DST, exist_ok=True)
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.png'): continue
    im = Image.open(os.path.join(SRC, f)).convert('RGBA')
    bbox = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    im = im.crop(bbox)
    k = min(BOX_W / im.width, BOX_H / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out.alpha_composite(im, ((W - im.width) // 2, H - 30 - im.height))
    out.save(os.path.join(DST, f), optimize=True)
    print(f, os.path.getsize(os.path.join(DST, f)) // 1024, 'KB')
