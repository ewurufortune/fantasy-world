# Brand artwork

Generated with the built-in image generation tool. The game composes transparent PNG layers from `assets/branding/products` and adds editable label text and a color overlay at runtime. `customizable-bottle.ora` opens in Krita with separate cap and glass layers. Clothing and accessory artwork retains its existing renderer; the new generated artwork is the bottle family.

Bottle prompt:
Create a single premium mobile fashion game asset: a capless perfume bottle body, straight-on front view, centered, perfectly upright, symmetrical rounded rectangular silhouette with subtly chamfered corners, short narrow open gold atomizer neck at top, heavy thick clear glass base, translucent pale lavender liquid, beautiful dimensional polished glass highlights and soft dark edge refractions, painterly glossy 3D game illustration, crisp at phone scale, luxurious editorial product design. NO cap, NO label, NO lettering, NO packaging, NO background, NO cast shadow. The entire isolated bottle body visible, transparent background, generous empty margins. This is a composable layer for a customizable bottle designer. Bottle body occupies x 25%-75%, y 15%-90% of a square canvas; neck centered x50%, y12%-20%. Avoid photographic scenery or flat simple vector shapes.

Cap prompt:
Single isolated luxury perfume bottle CAP only, front elevation, no bottle. Glossy black lacquer and champagne gold wide cylindrical cap, gently domed top, fine vertical fluting around sides, gold narrow bottom rim, dimensional stylized 3D mobile fashion game illustration. Crisp polished specular highlights, symmetrical front view, no perspective rotation, no text, no label, no background, no shadow. Centered object occupying central 65% width and 45% height of square canvas. Transparent background. This separate cap will be assembled on a glass bottle in a game.

## Bottle workshop v2

`bottle-workshop.ora` replaces the two-layer prototype. It contains six bottle groups and six cap groups. Each palette option has separate masked color, shading and highlight layers; each shape also includes a hidden silhouette reference mask. Switch visibility between shape and palette groups in Krita. These are OpenRaster paint layers, not proprietary Krita filter-mask nodes. The document is generated programmatically, not painted through the Krita UI.

The game uses 36 precomposited bottle renders and 24 cap renders from those same layers. There is no rectangular runtime color overlay. All layers use a common 600 × 720 canvas with neck/base alignment. Labels are live text inside shape-specific bounds.

Source images were created with the built-in image-generation tool. Added shapes: round, faceted, heart, column, fan; added caps: crystal, pearl, bow, block, rose. Prompts requested isolated straight-on luxury product artwork, neutral clear/silver material, transparent background, no labels or scenery, and either a capless bottle or a standalone cap. Original source PNGs are preserved in `sources`. Rebuild exports using `scripts/build-brand-art.py` with Pillow and NumPy installed.

## Clothing, makeup and skincare workshops

Each category has six distinct source designs and six masked color exports per design. The three category `.ora` documents contain named design groups, palette groups, separate color/shading/highlight layers and hidden silhouette reference masks. They are built with `scripts/build-product-lines.py`; `src/product-line-art.ts` contains the Metro asset manifest and design-specific label rectangles.

Clothing: oversized tee, hoodie, cropped tee, bomber, tank and sweatshirt. Makeup: eye palette, powder compact, lipstick carton, gloss carton, foundation carton and blush compact. Skincare: cleanser carton, serum carton, moisturizer carton, SPF carton, mask pouch and gift box. Makeup and skincare depict packaging only. All source art is generated using the built-in image tool, preserved in `sources`, and recolored through the same silhouette-masked pipeline as the bottle workshop.

Shared generation direction: isolated front-view premium product game artwork; neutral medium grey fabric or satin cardboard/case material; dimensional folds/edges; transparent background; no text, logos, scenery or floor shadow; large clean front branding area. Clothing uses a ghost mannequin without any visible person or hanger. Packaging contains no exposed product.

Makeup revision: the supplied `make up ref.jpg` replaces the outer-carton plan with an open eye palette, powder compact, lipstick, gloss, foundation and mascara. Added prompts reference that image for presentation only and explicitly exclude real names/logos. Warm cosmetic colors are preserved in a separate protected-contents layer while neutral cases are recolored. Label placement is specific to each container; the compact uses a shallow rim area.
