"""Write London's rendered rooms and street fronts into src/classic/cities/sl_london-art.ts, which
src/classic/cities/sl_london.tsx passes to the shared seam (src/classic/cities/stream.ts).

    python3 scripts/blender-streamer/emit_london.py

Reads outputs/going-live/sl-london-*.json (london_rooms.py writes them with the layers) and
outputs/london-fronts/signs.json (london_fronts.py). Nothing shared is edited: the seam registers the rooms, their
layouts and the fronts when the city's UI entry loads.
"""
import glob
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ROOMS = os.path.join(ROOT, 'outputs', 'going-live')
FRONTS = os.path.join(ROOT, 'outputs', 'london-fronts', 'signs.json')
TS = os.path.join(ROOT, 'src', 'classic', 'cities', 'sl_london-art.ts')

# Each room's name, who you're with, the props that stand nearer the camera than the two of you, and three lines.
ROOM_INFO = {
    'primrose': ('Primrose Hill', 'Friend', [], ['You can see the whole city from up here. Even the bit where I live.', 'Every time I come up here I say I will come more often.', 'Stay till the lights come on. Chat will love it.']),
    'camden': ('Camden Market', 'Stallholder', [], ['Twenty quid, and chat picks everything I eat. That was the deal.', 'They picked the jerk chicken. Good chat.', 'Eat it on camera then. Slowly.']),
    'kingscross': ('Coal Drops Yard', 'Manager', [], ['The platform has its offices right over there.', 'They have been watching your numbers this month.', 'Then let us go and give them a reason to call.']),
    'soho': ('Bar Italia', 'Barista', ['Stools', 'Window table'], ['Two in the morning and this place is still full.', 'It has been open all night since before your parents met.', 'Then make me an espresso and tell me about it on stream.']),
    'piccadilly': ('Piccadilly Circus', 'Friend', [], ['Look up. That screen is about to show your clip.', 'Count it down with chat, then.', 'Three, two, one. There it is.']),
    'hydepark': ('Winter Wonderland', 'Friend', [], ['The queue for the big wheel goes back to the gate.', 'We are not leaving until we have done it.', 'Mulled wine first, then. Hold this.']),
    'southbank': ('Southbank Skate Space', 'Skater', [], ['Nobody gets the Undercroft clean on their first go.', 'Show me once, slowly.', 'Not slowly. Watch my feet.']),
    'wembley': ('OVO Arena Wembley', 'Coach', [], ['Twelve thousand people out there and every one of them has a phone up.', 'Do not look at the cameras. Look at him.', 'Three rounds. Hands up, chin down. Go.']),
    'highgate': ('The Highgate House', 'Housemate', [], ['Everyone is here, the cameras are on, nobody knows the forfeit yet.', 'You know it is going to be you.', 'Then I am picking the next one.']),
    'chicken': ("Sam's Chicken", 'Host', ['Table'], ['Two-piece meal, wings, and a very awkward question.', 'Go on then. Ask it.', 'What is the most you have ever spent on a first date?']),
    'boxpark': ('Boxpark Shoreditch', 'Friend', [], ['England are a goal up and the whole terrace is singing.', 'Turn the mic up. Chat needs to hear this.', 'If they hold on, we are doing this every match.']),
    'bricklane': ('Beigel Bake', 'Counter', ['Queue rail'], ['Salt beef beigel, extra mustard. Same as always.', 'You were here at three in the morning last week too.', 'It is the only place open when stream ends.']),
    'studio': ('Hackney Wick Studio', 'Editor', [], ['Seventy-one hours in. The timer will not stop going up.', 'You can sleep when it hits zero.', 'It is not going to hit zero, is it.']),
    'marshes': ('Hackney Marshes', 'Gaffer', [], ['We are a man short again. You are playing.', 'In these trainers?', 'Left back. Do not do anything clever.']),
    'stadium': ('London Stadium', 'Teammate', [], ['Sixty thousand in for a charity match. Mad.', 'Do not miss a penalty in front of all of them.', 'Pass me the ball and find out.']),
    'westfield': ('Westfield Stratford City', 'Organiser', [], ['The meet-and-greet line goes round past the food court.', 'Two hours, everyone gets a photo.', 'And a hug for the ones who came from Manchester.']),
    'excel': ('ExCeL London', 'Fan', [], ['The queue for your panel started at eight this morning.', 'Did you really come as me?', 'Badly, but yes.']),
    'airport': ('London City Airport', 'Manager', [], ['Gate six. Boarding in ten.', 'Say bye to chat. Signal goes on the plane.', 'See you on the other side, London.']),
}

assets, layouts = [], []
for path in sorted(glob.glob(os.path.join(ROOMS, 'sl-london-*.json'))):
    room = os.path.basename(path)[:-5]
    key = room[len('sl-london-'):]
    if key not in ROOM_INFO:
        continue
    entries = json.load(open(path))
    parts = [f'{{name:{json.dumps(e["name"])},x:{e["x"]},y:{e["y"]},width:{e["width"]},height:{e["height"]},'
             f'source:require("../../../assets/scene/locations/{room}/{e["file"]}")}}' for e in entries]
    assets.append(f' "{room}":[' + ','.join(parts) + '],\n')
    label, other, front, lines = ROOM_INFO[key]
    props = [e['name'] for e in entries if e['name'] not in ('Floor', 'Wall')]
    back = [p for p in props if p not in front]
    order = back + ['@maya', '@jordan'] + [p for p in props if p in front]
    layouts.append(f' "{room}":{{label:{json.dumps(label)},seats:[{{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false}},'
                   f'{{cast:"jordan",label:{json.dumps(other)},x:796,y:71,size:.98,flip:true,seated:false}}],'
                   f'order:{json.dumps(order)},lines:{json.dumps(lines)}}},\n')

fronts = []
if os.path.exists(FRONTS):
    for place, d in sorted(json.load(open(FRONTS)).items()):
        if not os.path.exists(os.path.join(ROOT, 'assets', 'arrivals', 'sl_london', place + '.jpg')):
            continue
        sign = json.dumps(d['sign']) if d['sign'] else 'null'
        fronts.append(f' "{place}":{{img:require("../../../assets/arrivals/sl_london/{place}.jpg"),sign:{sign},sky:"{d["sky"]}"}},\n')

open(TS, 'w').write(
    '// Generated by scripts/blender-streamer/emit_london.py: London\'s rooms (london_rooms.py), their seats and layer order,\n'
    '// and its street fronts (london_fronts.py). src/classic/cities/sl_london.tsx hands these to the shared seam.\n'
    "import type {SceneAsset} from '../../location-assets';\n"
    "import type {LocationLayout} from '../../location-layouts';\n\n"
    'type Box=[number,number,number,number];\n'
    'export const ROOMS:Record<string,SceneAsset[]>={\n' + ''.join(assets) + '};\n'
    'export const LAYOUTS:Record<string,LocationLayout>={\n' + ''.join(layouts) + '};\n'
    'export const FRONTS:Record<string,{img:any;sign:Box|null;sky:string}>={\n' + ''.join(fronts) + '};\n')
print(len(assets), 'rooms,', len(fronts), 'fronts')
