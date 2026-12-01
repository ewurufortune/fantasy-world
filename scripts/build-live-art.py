# Builds the Live tab's illustrations (assets/vice/live-*.jpg) from the Going Live rooms' layers in
# src/location-assets.ts: each room flattened at 1920x1080 (back layer first), cropped and saved small.
# Run: python3 scripts/build-live-art.py
import json,re,sys
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parent.parent
src=(root/'src/location-assets.ts').read_text()
# name in the app -> room, and a crop box (x0,y0,x1,y1) on the 1920x1080 room
ART={
 'live-hero':('gl-setup',(0,0,1920,1080)),
 'live-premiere':('gl-setup',(200,120,1400,795)),
 'live-irl24':('gl-calleocho',(0,0,1920,1080)),
 'live-charity':('gl-pitch',(0,0,1920,1080)),
 'live-subathon':('gl-studio',(0,0,1920,1080)),
 'live-fightcard':('gl-ring',(0,0,1920,1080)),
 'live-festival':('gl-awards',(0,0,1920,1080)),
 'live-chart':('gl-convention',(0,0,1920,1080)),
 'live-rival':('gl-sandwich',(0,0,1920,1080)),
 'live-deals':('gl-wynwood',(0,0,1920,1080)),
}
def layers(room):
 m=re.search(r'"%s":(\[.*?\]),\n'%re.escape(room),src)
 if not m:sys.exit('no room '+room)
 out=[]
 for part in re.finditer(r'\{"name": "[^"]*", "x": (-?\d+), "y": (-?\d+), "width": (\d+), "height": (\d+),source:require\("\.\./([^"]+)"\)\}',m.group(1)):
  x,y,w,h,path=part.groups();out.append((int(x),int(y),int(w),int(h),root/path))
 return out
for name,(room,box) in ART.items():
 canvas=Image.new('RGBA',(1920,1080),(16,17,19,255))
 for x,y,w,h,path in reversed(layers(room)):
  im=Image.open(path).convert('RGBA').resize((w,h))
  canvas.alpha_composite(im,(max(0,x),max(0,y)) if x>=0 and y>=0 else (0,0))
 crop=canvas.crop(box).convert('RGB')
 crop.thumbnail((960,540))
 crop.save(root/f'assets/vice/{name}.jpg',quality=82,optimize=True)
 print(name,crop.size)
