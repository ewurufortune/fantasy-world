# Image guidelines

Every image `require()`d from `src/` ships inside the app and, in Expo Go, is downloaded from Metro the first time it
shows. The phone decodes each one to 4 bytes per pixel whatever the file size, so a 1920x1080 picture costs about 8 MB of
memory while it is on screen. Keep new art in line with this:

- **Size to the screen, not the source.** Draw at most 3x the largest size the image is shown at, in points. A
  full-screen background is about 1290x2796 px at most; a card or tile shown 360 pt wide needs no more than 1080 px; an
  avatar or cover shown under 130 pt needs no more than 384 px. Scene layers stay at their 1920 px width.
- **Photos and opaque backgrounds:** JPEG (quality 85 to 90, baseline, not progressive: progressive JPEGs decode more
  slowly on iPhone). City maps are already JPEG.
- **Anything with transparency, or flat UI art:** PNG, then run it through the lossless optimiser before committing:

  ```
  pip install pyoxipng
  python3 scripts/optimize-pngs.py path/to/new/images
  ```

  It keeps every pixel identical and usually saves 15 to 20%. (In November 2026 it took the bundled PNGs from 287 MB to
  236 MB.)
- **Aim for** under 300 KB for a tile, card or template, and under 1 MB for a full-screen picture.
- **Don't commit the same picture twice** under two paths: reuse one `require()`. Expo Go downloads and caches each path
  separately.
