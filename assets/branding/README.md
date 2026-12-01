# Essential Popstar 2 icon

Generated with the built-in image-generation tool on 2026-09-28.

- `essential-popstar-2-icon.png`: opaque 1024 × 1024 native app icon.
- `essential-popstar-2-favicon.png`: 64 × 64 browser icon.
- `essential-popstar-2.ico`: 256 × 256 PNG-backed ICO export.

Configured in `app.json`. Android uses the standard icon path rather than the previous template adaptive artwork. Existing template assets remain untouched. Install a new native build to update its home-screen icon.

## Generation prompt

Create a polished final square mobile game app icon for Essential Popstar 2, a glamorous celebrity-life drama game. Full bleed opaque square, no rounded corners (OS applies mask). One large sculpted glossy hot-pink five-point star with elegant metallic gold bevel, centered against a rich deep plum background with restrained magenta glow. A beautifully simplified silver stage microphone diagonally across the star, and a large glossy gold numeral '2' integrated into the lower-right of the central emblem. Premium playful 3D casual-game asset rendering, bright specular highlights, clean strong silhouette, glamorous stage lighting, 3 small tasteful sparkle glints. No people, no other lettering, no app store mockup, no border, no tiny details. Emblem including numeral entirely within central 62 percent of square so it survives Android circle mask and looks fantastic at 60px. Fill remaining background with subtle radiant purple color, not empty white. 1024x1024.

# Going Live icon set

## App icon: Versus (2026-11-30)

Two of the game's Rive characters (Dash Delgado and Coco Lux, wearing the headset mic) baked at 3x from the rig, split-lit
blue and red in front of the blurred Blender boxing-ring room, with rim light, bloom and grain. Fortune picked it ("7 Versus")
from eight cinematic options; it replaces the glossy Toy Camera that went in on 2026-11-29 by mistake.
Source: `scripts/going-live-icon-cinematic/` (`render.mjs <out> '<jobs json>'` bakes the cut-outs with Playwright,
`icons.py rivals` composites; set `ICON_WORK` to the folder holding the `chars*/` renders).

- `going-live-icon.png`: opaque 1024 × 1024 app and store icon (iOS, Android legacy, App Store, Play Store).
- `going-live-adaptive-background.png`: the full picture; `going-live-adaptive-foreground.png` is empty, so the launcher
  mask simply crops the picture's edges.
- `going-live-adaptive-monochrome.png`: both characters' silhouette inside the 66% safe zone, for Android themed icons.
- `going-live-favicon.png`: 48 × 48 web icon.

The glossy Blender options (including the Toy Camera) can be re-rendered from `scripts/blender-going-live-icon/`.

Install a new native build to see the home-screen icon. Expo Go shows its own icon, not this one.

## Splash and title studio

Drawn as SVG and rendered by `scripts/going-live-brand-art.cjs` (run it with Playwright and an output folder) on 2026-11-26.
The mark is a camera viewfinder (four warm-white corners, #F3F1EC) around a red tally dot (#FF4B3A) on graphite:
"you're on". It matches the in-app look in `src/classic/vice/theme.ts`.

- `going-live-splash.png`: transparent mark for the splash screen on #101113.
- `assets/ui/going-live/title.jpg` and `menu-backdrop.jpg`: the title studio (cyclorama wall, ring light) from the same script.

Install a new native build to see the home-screen icon and splash.
