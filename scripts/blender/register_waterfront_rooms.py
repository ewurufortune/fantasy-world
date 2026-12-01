"""Registers the rooms rendered by waterfront_rooms.py in src/location-assets.ts and src/location-layouts.ts.

  WORK=/tmp/waterfront-render python3 scripts/blender/register_waterfront_rooms.py landmark-pier yacht-bow ...

Run after shrink_rooms.py. Reads $WORK/<room>-layers.json and replaces the room's layer list in place (whatever
style the old entry was written in), then sets the room's draw order and label in its layout. Seats are kept.
"""
import json
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WORK = os.environ.get('WORK', '/tmp/waterfront-render')

LAYOUT = {
    'landmark-pier': ('Coconut Marina docks', ['Dock crates', 'Dock lamp', '@maya', '@jordan']),
    'yacht-bow': ('Cruise port, yacht bow', ['Bow sunpad', 'Windlass', '@maya', '@jordan']),
    'yacht-deck': ('Yacht deck', ['Champagne table', 'Sun loungers', '@maya', '@jordan']),
    'landmark-beach': ('Ocean Drive', ['Sidewalk table', 'Street lamp', '@maya', '@jordan']),
    'hotel': ('Art Deco hotel room', ['Bed', 'Lounge chair', '@maya', '@jordan', 'Side table']),
    'home-pool': ('Star Island pool', ['Pool loungers', 'Pool palms', '@maya', '@jordan']),
    'home-beach': ('Star Island beach', ['Bonfire', 'Beach daybed', '@maya', '@jordan']),
}


def span(src, key, opener):
    """(start of the key, index after the matching close) of `key: <opener>...` in an object literal."""
    m = re.search(r"(^|[\n,{ ])(['\"]?)" + re.escape(key) + r"\2\s*:\s*" + re.escape(opener), src)
    if not m:
        raise SystemExit(f'{key} not found')
    close = {'[': ']', '{': '}'}[opener]
    i = m.end()
    depth = 1
    quote = None
    while depth:
        c = src[i]
        if quote:
            if c == '\\':
                i += 1
            elif c == quote:
                quote = None
        elif c in '"\'':
            quote = c
        elif c == opener:
            depth += 1
        elif c == close:
            depth -= 1
        i += 1
    return m.start() + len(m.group(1)), m.end(), i


def main(rooms):
    ap = os.path.join(ROOT, 'src', 'location-assets.ts')
    lp = os.path.join(ROOT, 'src', 'location-layouts.ts')
    src, lay = open(ap).read(), open(lp).read()
    for room in rooms:
        layers = json.load(open(os.path.join(WORK, f'{room}-layers.json')))
        lines = [f"{{name: {json.dumps(l['name'])}, x: {l['x']}, y: {l['y']}, width: {l['width']}, height: {l['height']}, "
                 f"source: require(\"../assets/scene/locations/{room}/{l['file']}\")}}" for l in layers]
        start, body, end = span(src, room, '[')
        src = src[:start] + f"'{room}': [\n" + ',\n'.join(lines) + "\n]" + src[end:]
        label, order = LAYOUT[room]
        s0, b0, e0 = span(lay, room, '{')
        entry = lay[s0:e0]
        entry = re.sub(r"([\"']?order[\"']?\s*:\s*)\[[^\]]*\]", lambda m: m.group(1) + json.dumps(order), entry, count=1)
        entry = re.sub(r"([\"']?label[\"']?\s*:\s*)(\"[^\"]*\"|'[^']*')(?=\s*[,}]\s*$|\s*,\s*[\"']?seats)",
                       lambda m: m.group(1) + json.dumps(label), entry, count=1)
        lay = lay[:s0] + entry + lay[e0:]
    open(ap, 'w').write(src)
    open(lp, 'w').write(lay)


if __name__ == '__main__':
    main(sys.argv[1:] or list(LAYOUT))
