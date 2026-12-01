# Fantasy World branding

Rendered in Blender (Cycles) by `scripts/blender-fantasy-world/brand.py`, then built into the app's files by
`scripts/build-fantasy-world-brand.cjs`, the same way Top Rope's branding is made:

```
/Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender-fantasy-world/brand.py -- icon    # artwork/fantasy-world/icon.png
/Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender-fantasy-world/brand.py -- title   # artwork/fantasy-world/title.png
/Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender-fantasy-world/brand.py -- menu    # artwork/fantasy-world/menu.png
node scripts/build-fantasy-world-brand.cjs
```

Add `--quick` for a half-size, low-sample check render. On this Mac Cycles falls back to the CPU (Blender 4.5 offers no
Metal device for the Radeon Pro 560); a full icon takes a few minutes, the title and menu much longer.

## App icon

A glossy, jelly, high-shine longsword standing point-down through a jewelled golden crown, on a deep lapis-to-night
sky with snowy peaks along the bottom: the family's chunky coated-plastic look (Top Rope's ring corner, Going Live's
toy camera). Three small glints are added by the build script. No franchise sigils or logos.

- `fantasy-world-icon.png`: opaque 1024 x 1024 app and store icon (iOS, Android legacy, App Store, Play Store).
- `fantasy-world-adaptive-foreground.png`: the render inside Android's 66% safe circle, on transparent.
- `fantasy-world-adaptive-background.png`: a night-to-lapis gradient behind it.
- `fantasy-world-adaptive-monochrome.png`: a sword-through-crown silhouette for Android themed icons.
- `fantasy-world-favicon.png`: 48 x 48 web icon.

## Splash

`fantasy-world-splash.png`: the FANTASY WORLD wordmark in Cinzel Bold (`assets/fonts/fantasy-world/Cinzel-Bold.ttf`), gold
with a dark drop and a gilt rule, on transparent; `app.json` puts it on #120E0A.

## Title and menu

- `assets/ui/fantasy-world/title.webp` (1080 x 1920): a castle on a rock at dusk above a sea of clouds, seen from a stone
  terrace with braziers and two banners. It keeps `src/GameLanding.tsx`'s geometry: camera 1.7 m up, level, horizon at
  y 1000, the title models standing about 4.2 m away with their feet near y 1550, so the open terrace between the
  braziers is where they stand.
- `assets/ui/fantasy-world/menu-backdrop.webp` (1080 x 1920): the same castle nearer, as the light goes, darkened 42% so
  menus read over it (`src/ViceMenu.tsx`, `src/SceneLoading.tsx`, the title's loading cover).

Install a new native build to see the home-screen icon and splash. Expo Go shows its own icon.

## Other folders here

`products/` holds the product-line art the in-game brand designer uses; it is not app branding.
