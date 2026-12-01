"""Write the Vice City night rooms into src/location-assets.ts from outputs/blender-rooms/<room>.json.

    python scripts/blender-rooms/emit_vice.py

Replaces each slot's entry in place (or adds it for the casino's own rooms). The penthouse is one look, so it
fills all three of the living room's old tier names (Rundown/Average/Luxury) with the same layers.
"""
import json, os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TS = os.path.join(ROOT, 'src', 'location-assets.ts')
# slot in location-assets.ts -> rendered room folder
SLOTS = {'club': 'club', 'club-bar': 'club-bar', 'velour-floor': 'velour-floor', 'label-boardroom': 'label-boardroom',
         'label-lobby': 'label-lobby', 'jet-cabin': 'jet-cabin', 'jet-stairs': 'jet-stairs', 'tourbus': 'tourbus',
         'livingroom': 'livingroom-vice', 'casino-floor': 'casino-floor', 'casino-cardroom': 'casino-cardroom'}
TIER_NAMES = {'Sofa': '{t} sofa', 'Coffee table': '{t} table', 'Floor': '{t} floor', 'Wall': '{t} wall'}


def entry(name, e, folder):
    return (f'{{name: {json.dumps(name)}, x: {e["x"]}, y: {e["y"]}, width: {e["width"]}, height: {e["height"]}, '
            f'source: require("../assets/scene/locations/{folder}/{e["file"]}")}}')


def block(slot, folder):
    es = json.load(open(os.path.join(ROOT, 'outputs', 'blender-rooms', folder + '.json')))
    lines = []
    for e in es:
        if slot == 'livingroom' and e['name'] in TIER_NAMES:
            for t in ('Luxury', 'Average', 'Rundown'):
                lines.append(entry(TIER_NAMES[e['name']].format(t=t), e, folder))
        else:
            lines.append(entry(e['name'], e, folder))
    return f'{json.dumps(slot)}: [\n' + ',\n'.join(lines) + '\n]'


def find(src, slot):
    m = re.search(r'(?m)^\s*["\']?' + re.escape(slot) + r'["\']?\s*:\s*\[', src)
    if not m:
        return None
    i = m.end(); depth = 1; j = i
    while depth:
        depth += src[j] == '['; depth -= src[j] == ']'; j += 1
    start = m.start() + (len(m.group(0)) - len(m.group(0).lstrip()))
    return start, j


src = open(TS).read()
for slot, folder in SLOTS.items():
    if not os.path.exists(os.path.join(ROOT, 'outputs', 'blender-rooms', folder + '.json')):
        print('skip', slot)
        continue
    new = block(slot, folder)
    span = find(src, slot)
    if span:
        src = src[:span[0]] + new + src[span[1]:]
    else:
        k = src.rindex('};')
        src = src[:k].rstrip().rstrip(',') + ',\n// Vice City, the Flamingo Room casino (scripts/blender-rooms/vice_rooms.py).\n' + new + '\n' + src[k:]
        src = src.replace('export type LocationId = "office"', f'export type LocationId = "{slot}" | "office"', 1)
    print('wrote', slot)
open(TS, 'w').write(src)
