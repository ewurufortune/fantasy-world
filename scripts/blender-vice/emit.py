"""Write the Vice City street scenes into src/location-assets.ts from outputs/blender-vice/<id>.json.

    python scripts/blender-vice/emit.py [vc-bodyshop vc-corner ...]     # default: every vc-* json there

Adds each id to the LocationId union (once) and replaces or appends its locationAssets entry.
"""
import glob, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'outputs', 'blender-vice')
TS = os.path.join(ROOT, 'src', 'location-assets.ts')

ids = sys.argv[1:] or sorted(os.path.basename(p)[:-5] for p in glob.glob(os.path.join(OUT, 'vc-*.json')))
src = open(TS).read()
for room in ids:
    entries = json.load(open(os.path.join(OUT, room + '.json')))
    parts = [f'{{"name": {json.dumps(e["name"])}, "x": {e["x"]}, "y": {e["y"]}, "width": {e["width"]}, "height": {e["height"]},'
             f'source:require("../assets/scene/locations/{room}/{e["file"]}")}}' for e in entries]
    line = f'"{room}":[' + ','.join(parts) + '],'
    union_end = src.index(';', src.index('export type LocationId'))
    if f'"{room}"' not in src[:union_end]:
        src = src[:union_end] + f' | "{room}"' + src[union_end:]
    pat = re.compile(r'^"' + re.escape(room) + r'":\[.*\],$', re.M)
    if pat.search(src):
        src = pat.sub(lambda m: line, src)
    else:
        end = src.rindex('};')
        src = src[:end] + line + '\n' + src[end:]
    print('wrote', room, len(entries), 'layers')
open(TS, 'w').write(src)
