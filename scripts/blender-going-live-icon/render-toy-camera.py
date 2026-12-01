# Renders the Going Live app icon (the glossy Toy Camera) and its Android adaptive layers with Blender's Python module.
#   pip install bpy pillow
#   RES=1024 SPP=160 python3 scripts/blender-going-live-icon/render-toy-camera.py
# Writes scripts/blender-going-live-icon/out/; copy the finished files into assets/branding/ (see its README).
# scenes.py also holds the seven other options Fortune chose between (python3 scenes.py <name>).
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from scenes import camera_toy
from PIL import Image
camera_toy('full', 'cam-icon', 90)
camera_toy('fg', 'cam-fg', 90)
camera_toy('bg', 'cam-bg', 90)
o = os.path.join(HERE, 'out')
ic = Image.open(f'{o}/cam-icon.png').convert('RGB')
ic.save(f'{o}/going-live-icon.png'); ic.resize((48, 48), Image.LANCZOS).save(f'{o}/going-live-favicon.png')
fg = Image.open(f'{o}/cam-fg.png').convert('RGBA'); c = fg.crop(fg.split()[3].getbbox())
k = 1024 * .62 / max(c.size); c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
out = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); out.paste(c, ((1024 - c.width) // 2, (1024 - c.height) // 2), c)
out.save(f'{o}/going-live-adaptive-foreground.png')
mono = Image.new('RGBA', (1024, 1024), (255, 255, 255, 0)); mono.putalpha(out.split()[3]); mono.save(f'{o}/going-live-adaptive-monochrome.png')
Image.open(f'{o}/cam-bg.png').convert('RGB').save(f'{o}/going-live-adaptive-background.png')
