These four source files were copied unchanged from
`/Users/mac/CodeForge/rive-character-app/src/` for the portrait wardrobe refresh:
`random-character.mjs`, `story-appearance.mjs`, `character.mjs`, and `controls.json`.

The website's `scripts/refresh-wardrobe.mjs` calls Popstar's actual
`generateRandomCharacter` with a repeatable random source. It takes only the
upper-body clothing and sleeve settings; existing faces, body types, hair and
skin tones stay unchanged. Both sleeves use the generator's mirrored settings.

Run the wardrobe script with Node 24, then open `/portraits.html` and press
“Render & save all portraits” while the local Node server is running. The
playable website loads the resulting PNGs, not the Rive rig.
