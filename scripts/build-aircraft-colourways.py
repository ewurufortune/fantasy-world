# Extra colourways of the store's two original jet paintings (assets/luxury/{private,flagship}-jet.png).
# Recolours the turquoise paint the same way scripts/build-luxury-finishes.mjs does
# (target * (max-min) + min per pixel) and leaves glass, trim and wheels alone.
# Run: python3 scripts/build-aircraft-colourways.py
import colorsys
from PIL import Image
OUT='assets/luxury/aircraft'
JOBS=[('private-jet','emerald','#1f9a5c'),('private-jet','violet','#7046c0'),('private-jet','copper','#c8642e'),('flagship-jet','emerald','#1f9a5c')]
for src,name,hexv in JOBS:
 im=Image.open(f'assets/luxury/{src}.png').convert('RGBA').resize((720,360),Image.LANCZOS)
 t=[int(hexv[i:i+2],16)/255 for i in (1,3,5)]
 px=im.load()
 for y in range(im.height):
  for x in range(im.width):
   r,g,b,a=px[x,y]
   if not a:continue
   h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255)
   # turquoise paint sits around hue 185 degrees; fade out near the edges of that band and at low saturation
   d=abs(h*360-185)
   w=max(0,min(1,(40-d)/12))*max(0,min(1,(s-.12)/.18))
   if w<=0:continue
   hi,lo=max(r,g,b)/255,min(r,g,b)/255
   n=[min(1,c*(hi-lo)+lo) for c in t]
   px[x,y]=(round((n[0]*w+r/255*(1-w))*255),round((n[1]*w+g/255*(1-w))*255),round((n[2]*w+b/255*(1-w))*255),a)
 im.quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(f'{OUT}/{src}-{name}.png',optimize=True)
 print(src,name)
