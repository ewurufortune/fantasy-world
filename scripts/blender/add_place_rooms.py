"""Registers rooms rendered by place_rooms.py in src/location-assets.ts and src/location-layouts.ts.

  WORK=/tmp/velour-render python3 scripts/blender/add_place_rooms.py label-lobby studio-live ...

Reads $WORK/<room>-layers.json (written by the render) and adds or replaces the room's entry, its LocationId and a
simple standing layout (you in the middle, a second person to your right) so scenes and the editor can use it.
"""
import json
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WORK = os.environ.get('WORK', '/tmp/velour-render')
LABELS = {
    'label-lobby': 'Record label lobby', 'label-boardroom': 'Label boardroom', 'label-press': 'Label press room',
    'studio-live': 'Studio live room', 'studio-lounge': 'Studio lounge',
    'club-bar': 'Club bar', 'club-door': 'Club entrance',
    'events-arrival': 'Premiere arrivals', 'events-press': 'Winners press room', 'events-table': 'Gala dinner',
    'events-afterparty': 'After-party', 'arena-wing': 'Side of stage', 'arena-dressing': 'Star dressing room',
    'arena-crowd': 'Stage view of the crowd', 'arena-soundcheck': 'Arena soundcheck', 'backlot-soundstage': 'Sound stage',
    'backlot-trailer': 'Star trailer', 'backlot-craft': 'Craft services', 'backlot-photo': 'Photo studio',
}


def _venue_labels():
    """The labels venue_rooms.py keeps for its rooms (read as text: that file needs Blender to import)."""
    import ast
    src = open(os.path.join(os.path.dirname(__file__), 'venue_rooms.py')).read()
    for node in ast.parse(src).body:
        if isinstance(node, ast.Assign) and getattr(node.targets[0], 'id', '') == 'LABELS':
            return ast.literal_eval(node.value)
    return {}


LABELS.update(_venue_labels())


def main(rooms):
    assets_path = os.path.join(ROOT, 'src', 'location-assets.ts')
    layouts_path = os.path.join(ROOT, 'src', 'location-layouts.ts')
    src = open(assets_path).read()
    lay = open(layouts_path).read()
    for room in rooms:
        layers = json.load(open(os.path.join(WORK, f'{room}-layers.json')))
        lines = [f"{{name: {json.dumps(l['name'])}, x: {l['x']}, y: {l['y']}, width: {l['width']}, height: {l['height']}, source: require(\"../assets/scene/locations/{room}/{l['file']}\")}}" for l in layers]
        block = f"'{room}': [\n" + ',\n'.join(lines) + "\n],\n"
        # Replace an existing entry, or add before the end of the object.
        pat = re.compile(r"^'" + re.escape(room) + r"': \[\n.*?^\],\n", re.S | re.M)
        if pat.search(src):
            src = pat.sub(lambda _: block, src)
        else:
            end = src.rindex('};')
            src = src[:end] + block + src[end:]
        m = re.search(r'^export type LocationId = (.*);$', src, re.M)
        if f'"{room}"' not in m.group(1):
            src = src[:m.end(1)] + f' | "{room}"' + src[m.end(1):]
        furniture = [l['name'] for l in layers if l['name'] not in ('Wall', 'Floor')]
        if f"'{room}':" not in lay:
            entry = (f" '{room}':{{label:{json.dumps(LABELS.get(room, room))},seats:[\n"
                     f"  {{cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false}},\n"
                     f"  {{cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false}},\n"
                     f" ],order:{json.dumps(furniture + ['@maya', '@jordan'])},\n"
                     f" lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']}},\n")
            end = lay.rindex('};')
            lay = lay[:end] + entry + lay[end:]
    open(assets_path, 'w').write(src)
    open(layouts_path, 'w').write(lay)


if __name__ == '__main__':
    main(sys.argv[1:])
