"""Backstory scenes for the Classic "Where you came from" step (src/classic/ClassicOrigin.tsx), for Vice City.

Each backstory gets a Vice City street scene built from the place art already in the game (the layered Blender renders
listed in src/location-assets.ts): the layers are flattened, the props pulled in towards the middle, and a portrait
1080x1440 window is cut out with open floor in the middle, where the player's own character stands.

    python3 scripts/vice-origins.py

Writes assets/scene/origins/<id>.jpg and thumbs/<id>.jpg.
"""
import re,sys,os
from PIL import Image
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
src=open(ROOT+'/src/location-assets.ts').read()
def layers(loc):
    # JSON-ish vc entries
    m=re.search(r'"%s":\s*\[(.*?)\]\s*,?\s*\n'%re.escape(loc),src,re.S)
    body=m.group(1)
    out=[]
    for mm in re.finditer(r'"?name"?:\s*"([^"]+)",\s*"?x"?:\s*(\d+),\s*"?y"?:\s*(\d+),\s*"?width"?:\s*(\d+),\s*"?height"?:\s*(\d+),\s*source:\s*require\("\.\./([^"]+)"\)',body):
        n,x,y,w,h,p=mm.groups();out.append((n,int(x),int(y),int(w),int(h),p))
    return out
def flat(loc,skip=()):
    im=Image.new('RGBA',(1920,1080),(0,0,0,255))
    seen=set()
    for n,x,y,w,h,p in reversed(layers(loc)):
        if n in skip or p in seen: continue
        seen.add(p)
        L=Image.open(os.path.join(ROOT,p)).convert('RGBA').resize((w,h))
        im.alpha_composite(L,(x,y))
    return im

from PIL import ImageEnhance
OUT=os.path.join(ROOT,'assets','scene','origins')
os.makedirs(OUT+'/thumbs',exist_ok=True)
def portrait(layers_list,cx=960):
    L0,L1=cx-405,cx+405
    im=Image.new('RGBA',(1920,1080),(0,0,0,255))
    for n,x,y,w,h,p in reversed(layers_list):
        L=Image.open(os.path.join(ROOT,p)).convert('RGBA').resize((w,h))
        if w<1900:  # a prop: pull it in to the edge of the portrait window
            if x+w/2<cx: x=max(x,int(L0-w*0.3))
            else: x=min(x,int(L1-w*0.7))
        im.alpha_composite(L,(x,y))
    return im.crop((L0,0,L1,1080)).convert('RGB').resize((1080,1440),Image.LANCZOS)
LR='assets/scene/locations/livingroom-vice/layer-%d.png'
living=[('Sofa',275,495,1370,585,LR%0),('Table',560,775,795,305,LR%1),('Chandelier',770,0,405,260,LR%2),('Painting',720,150,480,280,LR%3),('Bust left',90,345,315,595,LR%4),('Bust right',1515,345,315,520,LR%5),('Floor',0,765,1920,315,LR%6),('Wall',0,0,1920,765,LR%7)]
SCENES={'small-town':'vc-motel','child-actor':'vc-calleocho','famous-parent':living,'bedroom-producer':'vc-bodyshop','the-block':'vc-corner','quiet-loner':'vc-warehouse','garage-band':'vc-garage','always-online':'vc-wynwood'}
for oid,loc in SCENES.items():
    lay=layers(loc) if isinstance(loc,str) else loc
    if oid=='famous-parent': lay=[l for l in lay if l[0]!='Table']
    im=portrait(lay,{'small-town':1300}.get(oid,960))
    im.save(f'{OUT}/{oid}.jpg',quality=84,optimize=True,progressive=True)
    im.resize((210,280),Image.LANCZOS).save(f'{OUT}/thumbs/{oid}.jpg',quality=85,optimize=True)
    print(oid)
