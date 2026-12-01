# Career scenery

Two new game backgrounds generated with the built-in image generation tool on September 27, 2026. Existing game artwork was inspected as a style reference. The following are generation briefs, not an exact transcript of the tool prompts.

- **The Lantern**: wide, straight-on illustrated venue wall for the game’s small open-mic scene; warm brick, teal details, curtains, stage lighting and a readable Lantern sign. No people or baked-in foreground furniture. Source output: `exec-b80e308d-1584-4b6c-ba4c-be46354ddc2d.png`.
- **Signal Live press room**: wide, straight-on illustrated media-room wall with plum and gold details, suitable behind independently placed characters and office furniture. No people or baked-in furniture. Source output: `exec-2dfb901c-b69f-4651-85e3-d92fff9f79bf.png`.

Original generated outputs were 2158×729 and resized to 1920×648 PNG walls. Runtime uses the existing room wall rectangle, 1920×648 for the Lantern and 1920×760 for the press room. Floor and prop images reuse the project’s existing assets.

## Editable files

- [The Lantern OpenRaster file](open-mic/open-mic.ora)
- [Signal Live press room OpenRaster file](press-room/press-room.ora)

Open these `.ora` files in Krita. Each is a 1920×1080 composition with independently editable wall, floor and prop layers, a merged preview and a thumbnail. Characters are rendered separately by Rive in the game. Moving a layer in Krita does not automatically change code coordinates; export that layer and update its runtime placement when making layout changes.

`src/career-scenery.ts` selects these walls and removes unrelated bar/office branding. `LocationScene.tsx` retains character/prop depth order, chair facing and loading gates. `preview.png` files show the source compositions without the runtime camera or characters.

Run `node scripts/package-career-scenes.mjs` from the repository root, then run `scripts/package-career-scenes.py` with a Python environment containing Pillow to rebuild the editable packages from the layer manifest. The manifest records local source files, not remote assets.
