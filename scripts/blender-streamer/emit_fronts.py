"""Write Streamer Life's Miami fronts into the app from outputs/streamer-fronts/signs.json (fronts.py writes it).

    python3 scripts/blender-streamer/emit_fronts.py

Fills the streamer-fronts block in src/classic/places/entrance-plan.ts (each front's name box and sky colour) and in
src/classic/places/entrance.tsx (the image requires).
"""
import json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
data = json.load(open(os.path.join(ROOT, 'outputs', 'streamer-fronts', 'signs.json')))
WATER = {'island'}                     # water where the road would be: nobody drives up
HOME_SIGN = [690, 950, 326, 372]       # the canopy over the lofts' door, where entrance-signs.tsx writes the building


def block(path, lines):
    src = open(path).read()
    start, end = src.index('// streamer-fronts:start'), src.index('// streamer-fronts:end')
    start = src.index('\n', start) + 1
    end = src.rindex('\n', 0, end) + 1
    open(path, 'w').write(src[:start] + ''.join(lines) + src[end:])


plan, req = [], []
for k in sorted(data):
    d = data[k]
    sign = HOME_SIGN if k == 'home' else d['sign']
    extra = ',water:true' if k in WATER else ''
    plan.append(f" 'vicecity/{k}':{{sign:{json.dumps(sign) if sign else 'null'},sky:'{d['sky']}'{extra}}},\n")
    req.append(f" 'vicecity/{k}':require('../../../assets/arrivals/vicecity/{k}.jpg'),\n")
block(os.path.join(ROOT, 'src', 'classic', 'places', 'entrance-plan.ts'), plan)
block(os.path.join(ROOT, 'src', 'classic', 'places', 'entrance.tsx'), req)
print(len(plan), 'fronts')
