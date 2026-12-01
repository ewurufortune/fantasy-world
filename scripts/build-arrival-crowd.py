# Packs Essential Popstar 2.5's crowd silhouettes (Resources/Poppywood/Crowd) into a small atlas for Classic's
# arrival scene: each person cropped, at half size, in one strip per pose, with their feet point.
# Run: python3 scripts/build-arrival-crowd.py
import json, os
from PIL import Image
SRC='../essential-popstar-2-5/Assets/Resources/Poppywood/Crowd'
OUT='assets/arrivals'
K=.5
sheet=json.load(open(f'{SRC}/crowd-people.json'));img=Image.open(f'{SRC}/people.png').convert('RGBA')
people=sorted(sheet['people'],key=lambda p:p['pose'])
W=1024;x=y=0;row=0;placed=[]
for p in people:
    w,h=round(p['w']*K),round(p['h']*K)
    if x+w>W:x=0;y+=row+2;row=0
    placed.append((p,x,y,w,h));x+=w+2;row=max(row,h)
atlas=Image.new('RGBA',(W,y+row))
for p,x,y,w,h in placed:
    atlas.paste(img.crop((p['x'],p['y'],p['x']+p['w'],p['y']+p['h'])).resize((w,h),Image.LANCZOS),(x,y))
atlas.getchannel('A').point(lambda a:a//17*17).save(f'{OUT}/crowd-alpha.png',optimize=True)
Image.merge('LA',(Image.new('L',atlas.size,0),Image.open(f'{OUT}/crowd-alpha.png'))).save(f'{OUT}/crowd.png',optimize=True);os.remove(f'{OUT}/crowd-alpha.png')
data={'width':W,'height':atlas.height,'tall':round(sheet['px']*K,2),'people':[{'x':x,'y':y,'w':w,'h':h,'footX':round(p['footX']*K,1),'footY':round(p['footY']*K,1),'pose':p['pose']} for p,x,y,w,h in placed]}
with open('src/classic/arrival-crowd.json','w') as f:json.dump(data,f,separators=(',',':'))
print(atlas.size,os.path.getsize(f'{OUT}/crowd.png'))
