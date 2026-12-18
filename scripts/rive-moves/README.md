# Generated story moves

`episodes.riv` is exported from the Rive editor, but story actions 38 to 48, the toast glass and the
`actionFinished` event are added afterwards by `apply.mjs`, the fight and revolver moves (49 to 54, with the
revolver and muzzle flash) by `apply-combat.mjs`, and the Streamer Life scene moves (55 to 63, with the burger, game
controller and paintbrush) by `apply-scene.mjs`, because they were made outside the editor.
After every new export, run once:

    npm run rive:moves

It refuses to run twice on the same file. Then shrink its pictures (55 MB → ~13 MB) with
`python3 scripts/compress-rive-webp.py assets/character/episodes.riv assets/character/episodes.riv 90`,
and run `npm run test:rive` and `npm run test:seated`.

- `combat.mjs` describes the fight and revolver moves the same way. The export's own Jab, Overhand, Head Hit and
  Body Hit sit on Layer 1 triggers the game never fires, and its revolver animations are empty placeholders.
- `moves.mjs` describes each move as keyframed poses (bone rotations in radians, 60 fps) and the glass prop.
- `scene.mjs` describes the scene moves as functions of the frame (eat, vlog walk, kick/throw, cheer, scream, game
  controller, balance, swim, paint). `scene-kit.mjs` turns their targets into bone rotations with IK from `rig.mjs`
  (feet stay planted while the knees bend, hands reach the mouth or the controller) and switches the mouth pictures
  the way Laugh does; `apply-scene.mjs` samples them every 2 frames into linear keys. The props draw over the front
  hand through their own draw rules. Other story moves get the resting mouth and hide these props, so an interrupted
  scene move can't leave them on. Edit a move, then rebuild from the file before this batch (or a fresh export).
- `patch.mjs` appends the animations, Story Actions states and transitions, the glass and the event.
  New components go after the artboard's existing ones, so no existing id changes.
- `riv.mjs` reads the .riv format; `defs.json` lists Rive's object and property types (from rive-runtime).
- `preview/shoot.cjs` renders actions to a PNG in headless Chromium to check poses.

The moves are not in the Rive editor's source file. To edit one there, recreate it in the editor
(the poses are in `moves.mjs`) and remove it from `MOVES`, keeping its id.

## Medieval garb (Fantasy World)

`apply-garb.mjs` (last in `npm run rive:moves`) adds the twelve garments on `garb` (Shire-spun Linen Tunic, Casterly
Crimson Doublet, Rivendell Midnight Robe, Dúnedain Ranger's Gugel, ...) and the riding boots and turnshoes on
`garbBoots`, and copies the rig's plate armour and surcoat onto the feminine torso. Garments are described in
`garb/items.mjs` and painted by `node scripts/rive-moves/garb/paint.cjs assets/character/episodes.riv` (painters in
`garb/paint-page.js`, output in assets/character/garb): sleeves and boots on each limb picture's own outline, lit along
the limb's measured axis; the torso, pelvis and skirt as pictures placed in the torso and pelvis pixels. The game takes
the shared file's modern clothes off every look in `src/medieval-look.mjs`.

Knight armour (garb 21 to 24: Milanese, Maximilian, Greenwich and the Acre Templar) replaces the rig's own plate on
`armourStyle`, which the customizer no longer offers; old looks with it are moved to these in `medieval-look.mjs`. Leg
armour pieces are chained just behind the skirt (skirt, near cuisse, near greave, far cuisse, far greave) with `overArt`,
and no hose are drawn under them. Since the deed batch runs after the garb, rebuild the garb on the file before it
(commit 9f7c631's parent), run `apply-deeds.mjs`, then carry over the in-place fixes the committed file has, as
described for the deed moves below.

## Deed moves (Fantasy World)

`apply-deeds.mjs` (last in `npm run rive:moves`) adds story actions 70 to 96 from `deeds.mjs`, the moves the deed scenes
(`src/classic/deed-cinema`) are cut from: sword guard, slash, parry, thrust and raise (with the rig's own longsword on
`heldWeapon` 2), giving and receiving a coin purse, bread, a candle, a bounty notice and a wand, the tankard toast,
handing over a notice or a wand, taking bread or a candle, eating a drumstick, reading a map, writing with a quill, kneeling and rising, hammering at an anvil, the wand
flourish, yawn and stretch, the lantern walk, drawing and loosing a longbow, and playing the lute (96: the near fist
round its neck, shown by `heldProp` 4 while it plays, src/character.mjs `FIST_MOVES`; the lute draws under the far hand,
which plucks over the rosette) (the bow, with its string at rest,
half drawn and fully drawn with the arrow, is four props switched by the move). The hand props are vector shapes on the front hand bone with
their own draw rules, hidden in every other move. Slash, parry, thrust, the receives, the toast, kneel and the flourish
hold their last pose until the scene plays the next move, so they never report `actionFinished`.
The script also writes `src/classic/deed-cinema/deed-anchors.json`: where the hand, the sword's point and the held
prop are on each move's event frame (the strike, the clink, the handover), so sparks, coins and foam land on them.

To change only the deed moves, rebuild them on the last file before the deed batch (commit ce4ba0b's
`assets/character/episodes.riv`), then carry over the in-place fixes the current file has on the earlier batches (the
snack, controller and paintbrush drawn under the hand, the calmer eyes in the scene moves): rebuild the current
`deeds.mjs` on that file too, and copy every byte run where that plain rebuild and the committed file differ into the new
file at the same surrounding bytes. December 2026's lute was added this way, and the tests in
`scripts/deed-cinema.test.mjs` pass on the result.
