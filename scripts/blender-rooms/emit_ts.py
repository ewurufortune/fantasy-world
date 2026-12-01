"""Print location-assets.ts entries for the Blender rooms from outputs/blender-rooms/<id>.json."""
import json, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
for room in sys.argv[1:]:
    entries = json.load(open(os.path.join(ROOT, 'outputs', 'blender-rooms', room + '.json')))
    parts = [f'{{"name": {json.dumps(e["name"])}, "x": {e["x"]}, "y": {e["y"]}, "width": {e["width"]}, "height": {e["height"]},source:require("../assets/scene/locations/{room}/{e["file"]}")}}' for e in entries]
    print(f'"{room}":[' + ','.join(parts) + '],')
