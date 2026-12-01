"""Write the Lagos rooms and street fronts into the app.

    python3 scripts/blender-lagos/emit.py

Reads outputs/lagos/<room>.json (rooms.py writes one per room) and outputs/lagos/fronts.json (fronts.py), and writes
src/classic/cities/sl_lagos-rooms.ts (each room's layers, seats and lines) and src/classic/cities/sl_lagos-fronts.ts
(each place's street front, its name box and sky colour). src/classic/cities/sl_lagos.tsx hands both to stream.ts.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'outputs', 'lagos')
CITIES = os.path.join(ROOT, 'src', 'classic', 'cities')

# room id: (label, the other person's role, [their line, your line, their reply]) — docs/ideas/dialogue-guide.md
ROOMS = {
    'sl-lagos-loft': ('Yaba Creator Loft', 'Producer', [
        'The podcast table is free until four, and the ring light is already charged.',
        'Can we record the skit first?',
        'Yes, but do it in one take. The power goes off at six, and the generator is too loud for the microphones.']),
    'sl-lagos-balogun': ('Balogun Market', 'Trader', [
        'This lace came in from the warehouse this morning. Nobody else on this street has the colour yet.',
        'Can I show it on my stream?',
        'Show it, and tell them my stall number. Anyone who mentions your name gets a good price from me.']),
    'sl-lagos-freedom': ('Freedom Park', 'Organiser', [
        'Tonight there is poetry on the stage and highlife after it. The steps fill up by eight.',
        'Is there room for me to go live from here?',
        'Sit near the drummers. The sound is best there, and nobody will walk in front of your camera.']),
    'sl-lagos-onikan': ('Mobolaji Johnson Arena', 'Coach', [
        'It is five-a-side, creators against the coaches, and half the city is watching on their phones.',
        'How hard are you going to play?',
        'Hard enough to win. Keep your phone in your bag until the final whistle.']),
    'sl-lagos-cms': ('CMS Bus Stop', 'Conductor', [
        'This one is going to Lekki. There are two seats left at the back, and we are leaving now.',
        'Can I film the ride?',
        'Film it, but pay first. And hold on when we reach the bridge, because the driver does not slow down.']),
    'sl-lagos-house': ('The Banana Island House', 'Housemate', [
        'The brand sent three boxes this morning. They want the unboxing live tonight.',
        'Who is hosting it?',
        'You are. I set up the desk by the window so the lagoon is behind you.']),
    'sl-lagos-bridge': ('Lekki-Ikoyi Link Bridge', 'Runner', [
        'We run the bridge every Saturday morning. Today there are almost two hundred of us.',
        'Can I join you for one lap?',
        'Come with us. Start slowly, because the climb to the middle is longer than it looks.']),
    'sl-lagos-civic': ('Civic Towers', 'Brand manager', [
        'The launch starts in twenty minutes. Our chief executive wants a picture with you in front of the board.',
        'What does the deal look like?',
        'Three posts and one live session this month. We can talk about the fee after the speeches.']),
    'sl-lagos-quilox': ('Quilox', 'Promoter', [
        'Your table is ready, and the DJ has your song on his list for one o’clock.',
        'Is it all right if I stream from the booth?',
        'Stream as much as you like. Just keep the guests in the VIP section out of your shot.']),
    'sl-lagos-eko': ('Eko Convention Centre', 'Stage manager', [
        'You go on after the second act. The hall is full, and your name is already on the screens.',
        'How long do I have on stage?',
        'Ten minutes. When the lights turn blue, say goodnight and walk off on the left.']),
    'sl-lagos-beach': ('Landmark Beach', 'Friend', [
        'The cabana is ours until sunset. I brought coconuts and the speaker.',
        'Should we go live now or wait?',
        'Wait until the light turns gold. Your followers love it when the sea is behind you.']),
    'sl-lagos-atlantic': ('Eko Atlantic', 'Director', [
        'We have the promenade until noon. After that, security wants it clear.',
        'Where do you want me?',
        'In front of the letters, walking toward the camera. We will shoot it three times and keep the best one.']),
    'sl-lagos-admiralty': ('Admiralty Way', 'Suya seller', [
        'The suya is fresh off the grill. I put extra pepper on yours, the way you like it.',
        'Can I review it on my stream?',
        'Go ahead. Tell them it is the best suya on Admiralty Way, because it is.']),
    'sl-lagos-nike': ('Nike Art Gallery', 'Curator', [
        'There are four floors of art in this building, and most of the painters are under thirty.',
        'Can I film the adire room?',
        'Yes. Ask before you film anyone who is working, and tag the gallery when you post.']),
    'sl-lagos-canopy': ('Lekki Conservation Centre', 'Guide', [
        'The walkway is very high in the middle. Hold the rope and take one step at a time.',
        'Is it safe to stream while I walk?',
        'Keep one hand on the rope and let your friend hold the phone. The monkeys come closer when you stay quiet.']),
}


def ts(v):
    return json.dumps(v, ensure_ascii=False)


lines = ["// Lagos's rooms for Streamer Life, written by scripts/blender-lagos/emit.py from scripts/blender-lagos/rooms.py's",
         "// renders. Each room's layers (props first, then the floor and the wall), its two seats and its three lines.",
         "import type {SceneAsset} from '../../location-assets';",
         "import type {LocationLayout} from '../../location-layouts';",
         '', 'export const ROOMS:Record<string,SceneAsset[]>={']
for room in ROOMS:
    entries = json.load(open(os.path.join(OUT, room + '.json')))
    parts = [f'{{name:{ts(e["name"])},x:{e["x"]},y:{e["y"]},width:{e["width"]},height:{e["height"]},'
             f'source:require("../../../assets/scene/locations/{room}/{e["file"]}")}}' for e in entries]
    lines.append(f" '{room}':[" + ','.join(parts) + '],')
lines += ['};', '', 'export const LAYOUTS:Record<string,LocationLayout>={']
for room, (label, role, said) in ROOMS.items():
    props = [e['name'] for e in json.load(open(os.path.join(OUT, room + '.json'))) if e['name'] not in ('Floor', 'Wall')]
    lines.append(f" '{room}':{{label:{ts(label)},seats:[")
    lines.append("  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},")
    lines.append(f"  {{cast:'jordan',label:{ts(role)},x:796,y:71,size:.98,flip:true,seated:false}},")
    lines.append(f" ],order:{ts(props + ['@maya', '@jordan'])},")
    lines.append(f" lines:{ts(said)}}},")
lines += ['};', '']
open(os.path.join(CITIES, 'sl_lagos-rooms.ts'), 'w').write('\n'.join(lines))

fronts = json.load(open(os.path.join(OUT, 'fronts.json')))
fl = ["// Lagos's street fronts for Streamer Life, written by scripts/blender-lagos/emit.py from scripts/blender-lagos/fronts.py.",
      "// Each place's front, the box round the name built into it (art units) and the sky colour above it.",
      '', 'export const FRONTS:Record<string,{img:any;sign:[number,number,number,number]|null;sky:string}>={']
for place in sorted(fronts):
    f = fronts[place]
    if not os.path.exists(os.path.join(ROOT, 'assets', 'city', 'sl_lagos', 'fronts', place + '.jpg')):
        raise SystemExit(f'missing front {place}.jpg: render it with fronts.py (without --preview)')
    fl.append(f" '{place}':{{img:require('../../../assets/city/sl_lagos/fronts/{place}.jpg'),sign:{ts(f['sign'])},sky:'{f['sky']}'}},")
fl += ['};', '']
open(os.path.join(CITIES, 'sl_lagos-fronts.ts'), 'w').write('\n'.join(fl))
print(len(ROOMS), 'rooms,', len(fronts), 'fronts')
