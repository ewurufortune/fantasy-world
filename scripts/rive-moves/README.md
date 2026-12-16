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
