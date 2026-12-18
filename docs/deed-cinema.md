# Deed scenes

Fortune, December 2026: doing a deed was "just the player character on a background playing one animation", then a line
saying you did it. Every Realms deed (all 110: the city deeds and the Tourney, Chameleon, Grey Havens, City Watch, Red
Keep, home and event deeds) now plays as a short scene of three and a half to seven seconds before the partner's line
and the reward card. It is not a movie: a tap skips it.

## What a scene has

- **Two live characters**: you and a named partner from the Realms' own people (Arya in the yard, Butterbur in the
  taproom, Hal on the Street of Steel), in their own look. Two Rive characters is the most a scene draws live.
  Onlookers (Jon Snow watching your sword practice, Jaime at the Red Keep) are still cutouts rendered from our own rig
  (`PortraitCache` poses), standing a step back between the two of you (where every two-shot frames them; the edges
  of a phone-wide frame are cut by closer shots), smaller and darker. Nobody is drawn that isn't one of our characters.
- **Two or three real moves each, with props in hand**: 26 new rig moves (`scripts/rive-moves/deeds.mjs`, actions 70
  to 95): sword guard, slash, parry, thrust and salute with the rig's longsword; a coin purse, bread, a candle, a notice
  and a wand handed over and caught; tankards that clink; a drumstick; a map; a quill; kneeling and rising; a smith's
  hammer; a wand flourish; a yawn and stretch; a lantern; a longbow drawn to the cheek and loosed.
- **A room that fits the deed** (`casting.mjs` `room`): sword practice in a yard or on the lists, sailing on the ship,
  the hot springs in the godswood with steam rising, fireworks under the sky, a wand bought among Ollivander's shelves.
  No water is ever drawn over a room that has none.
- **Set pieces where the action lands** (`set-pieces` in `DeedCinema.tsx`, cut from our rooms by
  `scripts/build-deed-set.py`): an anvil under every hammer, a straw pell where the quintain thrust and the arrow land
  (the arrow, a drawn shaft with red fletching, stays in the straw), the Gwent table in front of the two players.
- **A director's camera** over the room's two-shot: establishing push, inserts on the purse and the tankards, contact
  shots on the clash of blades, over-the-shoulder and reverse cuts, a low tilted hero shot to finish, a slow drift on
  held shots. Letterbox bars come in for the scene and go out for the line after it.
- **Hits**: on a blade clash or a punch, a short punch-in, a shake that falls off with the square of its strength, a
  soft flash (never more than twice a second, and off when Flashing is off), a haptic tap, sparks and a ring.
- **Particles and sounds on the frame they belong to**: sparks off the parry, coins out of the purse, foam off the
  clink, embers off the anvil, wood chips off the pell, magic off the wand, snow off a snowball, steam off the springs.
  Eight new CC0 sounds (`assets/audio/scene/CREDITS.md`).
- **Place and name cards**: the place's name and what's happening there at the top, the partner's name and who they
  are at the bottom left.

## The logic rules (tested in `scripts/deed-cinema.test.mjs`)

Fortune doesn't want anything illogical (a swimmer in thin air, water filling half a city). So:

- Nothing strikes thin air. A sword cut meets a parrying blade, a pell or a body. A hunt (wolves, a griffin,
  barrow-wights) happens in the dip to black: you draw and set your feet, the cut, and you come back with the blade up.
- No creature that isn't drawn. Hagrid hands you the feed and points into the paddock; what Buckbeak does happens in the
  cut, and he tells you about it.
- A crowd sound only where people are, and petals only where there's a crowd drawn in to throw them.
- Fireworks and snow only under the sky, snow only in the Lantern Waste, sailing only on the ship.
- Every forge has its anvil, every target is there to be hit, every game has its table.
- No limb crosses a face: you are drawn in front of your partner (your purse, bread and tankard stay in view), except in
  a beat where your arm reaches toward them (arms out, explaining, pointing, pleading, cheering: `WIDE` in
  `cinema.mjs`), when you stand a step behind so the arm passes behind them.
- No blade is held on someone handing you something: the sword stays sheathed for every handover (a test checks it).
- Cheering, applause and petals only where people are drawn in the room (stands, squares, halls, taverns, the yard,
  the deck); a kitchen or an empty throne room stays quiet.
- No arm-flipping moves: the rig's Greeting wave, Dismissive wave and Large shrug flip an arm's scale and fold it flat
  while blending, so scenes never use them.
- Every move plays. The rig's state machine drops a trigger fired within about 0.1 s of the actor's last cue or of a
  move's end (it is still blending), so `settleCues` in `cinema.mjs` moves such a cue to just before the end or just
  after the blend (never more than 0.12 s) and the test fails on any cue left in a blend.

## Timing and camera research

- The twelve principles of animation (anticipation before a strike, follow-through after it, slow in and slow out):
  every move has a wind-up and a settle, built at 60 fps with eased curves.
- Hit-stop and screen shake (Squirrel Eiserloh, "Juicing Your Cameras With Math", GDC 2016): shake grows with the
  square of the hit's strength, falls off over about a third of a second, and a short punch-in sells the impact.
  True hit-stop would freeze the Rive canvas, which isn't reliable across the web and the app, so the punch, shake
  and flash carry it instead.
- Material Design 3 easing: camera moves that land use the emphasized decelerate curve (0.05, 0.7, 0.1, 1), moves that
  leave use accelerate (0.3, 0, 0.8, 0.15), resets use standard (0.2, 0, 0, 1).
- Film framing for two people: establishing shot, two-shot, over-the-shoulder and reverse, insert on the object that
  matters, a low angle with a slight Dutch tilt for the heroic finish; cut on the action, never mid-hold.

## Adding a deed

1. Add it to `CASTING` in `src/classic/deed-cinema/casting.mjs` with a template, a room that fits, a named partner,
   where it happens, and the partner's line (read `docs/ideas/dialogue-guide.md`).
2. `node --test scripts/deed-cinema.test.mjs` checks it against the rules above.
3. New moves go in `scripts/rive-moves/deeds.mjs`; `npm run rive:moves` rebuilds the rig.
