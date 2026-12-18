"""Set pieces for the deed scenes (src/classic/deed-cinema): props cut from the Realms' own rendered rooms, so a smith
has an anvil under the hammer, a pell stands where the sword and the arrow land, and a game of Gwent has its table.
  python3 scripts/build-deed-set.py   -> assets/fx/deed/set-*.webp
Anchors (in the cut image's pixels) are in src/classic/deed-cinema/set-pieces.ts."""
from PIL import Image
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CUTS={
 # The anvil on its stump from the stables (fw-stables "Anvil and tack").
 'anvil':('fw-stables/layer-0.webp',(30,340,290,630)),
 # The straw pell from the Kaer Morhen yard (fw-kaermorhen "Training dummy"), without the hay bale.
 'dummy':('fw-kaermorhen/layer-0.webp',(0,0,300,505)),
 # The Gwent table from The Chameleon (sl-club "Gwent table").
 'table':('sl-club/layer-1.webp',(70,75,510,380)),
}
for name,(src,box) in CUTS.items():
    im=Image.open(os.path.join(ROOT,'assets/scene/locations',src)).convert('RGBA').crop(box)
    im.save(os.path.join(ROOT,'assets/fx/deed',f'set-{name}.webp'),'WEBP',quality=88,method=6)
    print(name,im.size)

# The anvil itself: the stables' one is a dark block that reads as a box in a lit street, so the anvil is drawn here in
# the rooms' warm light (an iron anvil with its horn and heel, on a wooden stump), at twice the size and scaled down.
from PIL import ImageDraw, ImageFilter
import random
S=2;W,H=260*S,290*S
img=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(img)
def P(pts):return [(x*S,y*S) for x,y in pts]
# Floor shadow.
sh=Image.new('RGBA',(W,H),(0,0,0,0));ImageDraw.Draw(sh).ellipse(P([(40,268),(232,298)]),fill=(10,6,2,120))
img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8*S)))
d=ImageDraw.Draw(img)
# Stump: a squared log, lit from the upper left, with grain.
d.rectangle(P([(72,112),(200,282)]),fill=(92,56,30,255))
d.rectangle(P([(72,112),(96,282)]),fill=(116,72,40,255))
d.rectangle(P([(178,112),(200,282)]),fill=(66,40,22,255))
rnd=random.Random(4)
for i in range(14):
    x=rnd.uniform(80,192);d.line(P([(x,116),(x+rnd.uniform(-3,3),278)]),fill=(70,42,22,140),width=S)
d.rectangle(P([(72,112),(200,118)]),fill=(132,86,50,255))
# The iron: feet, waist, the face with its horn and heel.
iron=(58,60,66,255)
d.polygon(P([(80,96),(194,96),(206,114),(68,114)]),fill=iron)
d.polygon(P([(96,64),(180,64),(166,98),(110,98)]),fill=(50,52,58,255))
d.polygon(P([(58,40),(218,40),(222,46),(218,64),(58,64)]),fill=iron)
d.polygon(P([(58,40),(28,44),(6,52),(28,58),(58,64)]),fill=(54,56,62,255))
# Light on the face and the horn, a cooler edge underneath.
d.polygon(P([(58,40),(218,40),(220,44),(58,45)]),fill=(176,182,188,255))
d.polygon(P([(58,40),(28,44),(8,51),(30,47),(58,45)]),fill=(150,156,162,255))
d.line(P([(58,64),(218,64)]),fill=(34,35,40,255),width=2*S)
d.rectangle(P([(196,44),(204,50)]),fill=(30,31,35,255))
img=img.resize((260,290),Image.LANCZOS)
img.save(os.path.join(ROOT,'assets/fx/deed','set-anvil.webp'),'WEBP',quality=90,method=6)
print('anvil drawn',img.size)
