"""Writes src/classic/cities/sl_tokyo-rooms.ts from the Tokyo rooms' exported layers (outputs/going-live/<id>.json, written
by scripts/blender-tokyo/rooms.py): each room's layers for src/location-assets.ts and its seats, layer order and
sample lines for src/location-layouts.ts; and each place's street front (assets/arrivals/sl_tokyo/<place>.jpg) with the
sign box and sky colour scripts/blender-tokyo/fronts.py wrote to outputs/tokyo-fronts/signs.json.
src/classic/cities/sl_tokyo.tsx passes all three to stream.ts.

    python3 scripts/blender-tokyo/emit.py
"""
import json, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'outputs', 'going-live')

# room: (label, the other person's label, three lines: you, them, you)
ROOMS = {
    'scramble': ('Shibuya Scramble Crossing', 'Stranger', ['The lights just went red for every car at once. Everyone is crossing in every direction.', 'Are you filming? Can I say hello to your chat?', 'Go on, wave at the camera. They have been asking where I am all morning.']),
    'shibuyasky': ('Shibuya Sky', 'Friend', ['That is the crossing right underneath us. From up here the people look like rice.', 'Look the other way. You can see Tokyo Tower from here.', 'Hold still. I want the sunset behind you for the thumbnail.']),
    'donki': ('MEGA Don Quijote', 'Shop assistant', ['I have ten thousand yen, and chat gets to choose everything that goes in the basket.', 'That aisle is snacks and the next one is costumes. Please do not open anything before you pay.', 'Chat, you heard her. Nothing gets opened until we reach the till.']),
    'konbini': ('Lawson Udagawacho', 'Clerk', ['It is three in the morning, and this is the warmest place in Shibuya.', 'The fried chicken just came out. Would you like it warmed?', 'Yes, please. Chat says I have to try every flavour.']),
    'home': ('Nakameguro Apartment', 'Friend', ['This is the whole apartment. The desk is small, but the light from the canal is perfect.', 'Is that where you stream from every night?', 'Every night. When the cherry trees bloom, chat asks me to open the window.']),
    'takeshita': ('Takeshita Street', 'Shop owner', ['I am letting chat pick my whole outfit from these racks, so please be patient with me.', 'The jacket by the door just came in today. It suits you.', 'Chat agrees with you, so I suppose the jacket is mine now.']),
    'yoyogi': ('Yoyogi Park', 'Friend', ['The ginkgos have turned completely gold this week. It is the best time to come.', 'Do you want to join the football game over there?', 'Only if you film it. I want proof when I score.']),
    'goldengai': ('Golden Gai', 'Bar master', ['Thank you for letting me film. I know most bars on this alley say no.', 'Six seats and forty years. Keep the camera on the drinks, not the customers.', 'That is fair. Chat, you heard him. We only show the glasses tonight.']),
    'akiba': ('Akihabara Electric Town', 'Shop clerk', ['Chat wants a game from before I was born, and they have given me a budget.', 'The retro shop is up on the fourth floor. They keep the rare cartridges behind the counter.', 'Then that is where we start. Chat, keep an eye on the price tags for me.']),
    'arcade': ('GiGO Akihabara', 'Regular', ['I have been on this crane for twenty minutes, and the prize has not moved once.', 'You are grabbing it from the wrong side. Push it toward the hole instead.', 'Do not tell chat you helped me. They think I am a natural.']),
    'sensoji': ('Senso-ji', 'Guide', ['This is the Kaminarimon. The lantern is bigger than I expected it to be.', 'The temple is through the gate, past the snack stalls on Nakamise.', 'Then we eat our way to the temple. Chat, you can pick the first stall.']),
    'tsukiji': ('Tsukiji Outer Market', 'Stall owner', ['It is six in the morning, and the market is already full of people.', 'Try the tamagoyaki. My family has made it at this stall for sixty years.', 'It is still warm. Chat, I am not sharing this one.']),
    'seaside': ('Odaiba Seaside Park', 'Friend', ['The Rainbow Bridge lights up as soon as the sun goes down.', 'Is that really a Statue of Liberty over there?', 'It is a small copy of one. Every tourist takes a picture with it, so we have to as well.']),
    'bigsight': ('Tokyo Big Sight', 'Booth host', ['Every booth in this hall has a game nobody else has played yet.', 'The demo takes ten minutes. You can stream it, but please do not show the ending.', 'Deal. Chat, we are keeping the ending a secret.']),
}

assets, layouts = [], []
for room, (label, them, lines) in ROOMS.items():
    rid = f'sl-tokyo-{room}'
    meta = json.load(open(os.path.join(OUT, rid + '.json')))
    layers = ','.join(
        '{name:%s,x:%d,y:%d,width:%d,height:%d,source:require(\'../../../assets/scene/locations/%s/%s\')}' % (json.dumps(e['name']), e['x'], e['y'], e['width'], e['height'], rid, e['file'])
        for e in meta)
    assets.append(f" '{rid}':[{layers}],")
    props = [e['name'] for e in meta if e['name'] not in ('Floor', 'Wall')]
    order = json.dumps(props + ['@maya', '@jordan'], ensure_ascii=False)
    layouts.append(f" '{rid}':{{label:{json.dumps(label, ensure_ascii=False)},seats:[{{cast:'maya',label:'You',x:502,y:71,size:.98,seated:false}},"
                   f"{{cast:'jordan',label:{json.dumps(them)},x:796,y:71,size:.98,flip:true,seated:false}}],order:{order},lines:{json.dumps(lines, ensure_ascii=False)}}},")

signs = json.load(open(os.path.join(ROOT, 'outputs', 'tokyo-fronts', 'signs.json')))
fronts = [f" {json.dumps(p)}:{{img:require('../../../assets/arrivals/sl_tokyo/{p}.jpg'),sign:{json.dumps(v['sign'])},sky:{json.dumps(v['sky'])}}},"
          for p, v in sorted(signs.items())]

src = ('// Generated by scripts/blender-tokyo/emit.py from the Tokyo rooms (scripts/blender-tokyo/rooms.py). Do not edit by hand.\n'
       "import type {SceneAsset} from '../../location-assets';\nimport type {LocationLayout} from '../../location-layouts';\n\n"
       'export const ROOMS:Record<string,SceneAsset[]>={\n' + '\n'.join(assets) + '\n};\n\n'
       'export const LAYOUTS:Record<string,LocationLayout>={\n' + '\n'.join(layouts) + '\n};\n\n'
       'export const FRONTS:Record<string,{img:any;sign:[number,number,number,number]|null;sky:string}>={\n' + '\n'.join(fronts) + '\n};\n')
open(os.path.join(ROOT, 'src', 'classic', 'cities', 'sl_tokyo-rooms.ts'), 'w').write(src)
print('wrote', len(assets), 'rooms and', len(fronts), 'fronts')
