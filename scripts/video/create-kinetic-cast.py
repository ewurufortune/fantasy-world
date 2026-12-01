import json
from pathlib import Path
p=Path(__file__).parent
base=json.loads((p/'trailer-looks.json').read_text())['you']
common={k:0 for k in ['backChestPocket','frontChestPocket','backHipPocket','frontHipPocket','collar','shirtFastener','earrings','headwear','maleHairStyle','necklace','glasses','vestStyle','wristAccessory','musicMode','bootShinLength','talkMode','pendant','headwearColor','jewelryColor','sideFringe']}
pairs=['ExtendedSleeveVariant','FullSleeveVariant','ShinPants2Variant','ShinPantsVariant','ShinStyle','Shoe','ShortSleeveVariant','ShoulderSleeveVariant','SleeveStyle','ThighPantsVariant','ThighShortsVariant','ThighStyle']
rows=[
([4,0,7,7,1,4,4,4,2,7,7,1],dict(femaleHairStyle=16,sideFringe=1,bodyType=1,eyebrows=1,eyes=1,femaleShirtStyle=18,femaleShirtVariant=4,headStyle=4,lips=7,mouth=7,nose=2,skinTone=0,waistClothingVariant=7,hairSet=2,necklace=3,shirtStyle=0,shirtVariant=4,hairColor=1,outerwearVariant=4,lipColor=5,shoeColor=2,wristAccessory=1)),
([7,0,7,7,1,3,7,7,1,7,7,1],dict(femaleHairStyle=6,bodyType=1,eyebrows=2,eyes=1,femaleShirtStyle=16,femaleShirtVariant=7,headStyle=1,lips=2,mouth=2,nose=2,skinTone=1,waistClothingVariant=7,hairSet=2,shirtStyle=0,shirtVariant=7,glasses=1,hairColor=2,outerwearVariant=7,lipColor=6,shoeColor=4)),
([4,0,13,13,1,2,4,4,0,13,13,1],dict(femaleHairStyle=19,sideFringe=1,bodyType=1,eyebrows=1,eyes=1,femaleShirtStyle=15,femaleShirtVariant=4,headStyle=1,lips=4,mouth=4,nose=1,skinTone=0,waistClothingVariant=13,hairSet=2,headwear=4,shirtStyle=0,shirtVariant=4,glasses=1,hairColor=2,outerwearVariant=4,lipColor=4,shoeColor=2)),
([9,9,14,14,2,4,9,9,1,14,14,1],dict(femaleHairStyle=0,bodyType=0,eyebrows=1,eyes=1,femaleShirtStyle=0,femaleShirtVariant=9,headStyle=3,lips=12,mouth=12,nose=2,skinTone=1,waistClothingVariant=14,hairSet=1,maleHairStyle=6,necklace=4,shirtStyle=6,shirtVariant=9,hairColor=3,vestStyle=8,outerwearVariant=9,lipColor=6,shoeColor=4,wristAccessory=1)),
([3,3,8,8,1,1,3,3,1,8,8,1],dict(femaleHairStyle=0,bodyType=0,eyebrows=1,eyes=1,femaleShirtStyle=0,femaleShirtVariant=3,headStyle=12,lips=4,mouth=4,nose=1,skinTone=1,waistClothingVariant=8,hairSet=1,maleHairStyle=9,necklace=2,shirtStyle=1,shirtVariant=3,hairColor=2,vestStyle=9,outerwearVariant=3,lipColor=6,shoeColor=3)),
([5,0,7,7,1,1,5,5,1,7,7,1],dict(femaleHairStyle=0,bodyType=0,eyebrows=1,eyes=1,femaleShirtStyle=0,femaleShirtVariant=5,headStyle=7,lips=6,mouth=6,nose=1,skinTone=0,waistClothingVariant=7,hairSet=1,maleHairStyle=4,shirtStyle=10,shirtVariant=5,hairColor=1,outerwearVariant=5,lipColor=0,shoeColor=3,earrings=3,wristAccessory=1))]
looks=[]
for values,details in rows:
 a={**base,**common,**details}
 for key,v in zip(pairs,values):
  for side in ['front','back']:a[side+key]=v
 looks.append({'format':'essential-popstar-look','version':1,'appearance':a})
(p/'kinetic-cast-looks.json').write_text(json.dumps(looks,indent=2)+'\n')
print('Saved all six supplied supporting looks; main character unchanged.')
