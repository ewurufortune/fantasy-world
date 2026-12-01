# New player animations for Streamer Life scenes

**Done (2026-11-29):** moves 55 to 63 below are in `assets/character/episodes.riv`, made by
`scripts/rive-moves/scene.mjs` (see scripts/rive-moves/README.md), and the activities use them. The editor's Episodes
file was not used: it has since gained the wrestling and weapons work and no longer matches this character. Boxing bag
work (64) and Lift weights (65) are still open.

Place actions now show the player doing something (src/classic/stream-activities.mjs): 297 of the 372 actions in
Miami and the six cities cycle a short combo of moves the rig already has. The ones below are stand-ins. Each new
animation replaces the stand-in for its group: add its number to `actions` and `storyActionSeconds` in
src/character.mjs, then put the number in that group's `combo` in stream-activities.mjs.

## How the rig plays a move

- Artboard `Main`, state machine `State Machine 1`, view model (data binding, not state machine inputs):
  - `storyAction` (number): which move.
  - `playStoryAction` (trigger): play it.
  - `postureMode` (number): 0 standing, 1 seated. These are all standing moves.
- Moves that end report the Rive event `actionFinished` when they return to idle. Loops do not.
- In the Story Actions layer, add a state for the new animation with a transition from Any State on
  `playStoryAction` when `storyAction` equals its number, like the existing moves. Use **55 upwards**: 38 to 54 are
  added after each export by `npm run rive:moves` (scripts/rive-moves/README.md), so the editor file doesn't show them.
- Upper body only where possible, so the same move can play with a held instrument or microphone if needed.

## What to make, most useful first

| # | Animation name | storyAction | Loop | Length | Used by | Spec |
|---|---|---|---|---|---|---|
| 1 | Eat — bite and chew | 55 | Loop | 2.0 s | 24 actions: every food review, mukbang, hot wings | Front hand lifts to the mouth, small head dip on the bite, two chews, hand back to chest height. A food prop is optional (a held shape that can be swapped later). |
| 2 | Vlog walk | 56 | Loop | 1.2 s (one step cycle) | 28 actions: IRL walks, campus, bridges, markets, ferry and train rides | Walking in place (reuse Walking's legs) with the front arm held out at shoulder height as if holding a phone, head turned slightly toward it. |
| 3 | Kick / throw | 57 | Once | 1.4 s | 16 actions: football, penalties, first pitch, cricket nets, basketball | Wind-up, a kick with the front leg (or a throwing arm swing), small follow-through, back to idle. One animation can cover both if the arm swings with the kick. |
| 4 | Cheer — fist pump | 58 | Loop | 1.0 s | 14 actions: watching games and fights from the stands, esports final | Both fists up, two pumps, small bounce in the knees. Reads as a fan. |
| 5 | Scream / brace | 59 | Loop | 1.5 s | 14 actions: hot laps, zip line, roller coasters, bridge climb, karting | Knees bent, arms forward gripping something (bar or wheel), body shaking a little, mouth open if the face rig allows. |
| 6 | Play a game — controller | 60 | Loop | 1.0 s | 13 actions: arcades, fighting games, PC café, tournaments, expo demos | Both hands together at chest height (controller), thumbs and shoulders twitching, a lean forward then back. |
| 7 | Balance wobble | 61 | Loop | 2.0 s | 10 actions: skating, surfing, paddleboard, ice skating, sailing | Feet apart, knees bent, arms out to the sides tipping one way then the other. |
| 8 | Swim | 62 | Loop | 1.6 s | 7 actions: grotto, ocean pool, between the flags, pool challenges | Front crawl arm circles with the torso tilted forward. Legs can stay still (the room's water hides them). |
| 9 | Paint / craft | 63 | Loop | 1.6 s | 6 actions: murals, adire dyeing, oysters, cooking | Front hand making short brush strokes in front of the body, head following the hand. |

Nice to have, if there's time: **Boxing — bag work** (64, loop 1.2 s: guard bounce with a jab-cross; the six gym
actions already cycle Jab, Overhand punch and Take a body hit, so this is polish), and **Lift weights** (65, loop 2 s:
a curl or overhead press; one action, Muscle Beach).

## What the existing moves already cover

Dancing, clubbing and karaoke (the six dances, Step touch, the handheld microphone), boxing (Jab, Overhand punch, hit
reactions), running (Running), hiking (Walking), hauls and shopping (Holding / Showing object), outfits and photo
shoots (Fashion poses, Look at me), toasts at meals (Toast), meetups (Greeting wave, Selfie hold, Praise me), stage
sets and comedy (handheld microphone with Stage bow), busking, drumming and DJing (instrument modes), plane spotting
(Point toward object, Checking phone), quiz and fortune moments (Thinking), and spooky or sneaky ones (Suspicious look
around). The 75 actions left are sit-down chats, interviews, deals and pitches, which already use talking gestures.
