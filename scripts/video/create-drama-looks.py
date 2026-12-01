import json
from pathlib import Path
# Every value comes from the five supplied customizer exports. Mirrored limbs
# are expanded here only to keep the transcription readable.
base=dict(femaleHairStyle=0,backChestPocket=0,backFullSleeveVariant=0,backHipPocket=0,bodyType=0,collar=0,eyebrows=2,eyes=1,femaleShirtStyle=0,frontChestPocket=0,frontHipPocket=0,nose=1,shirtFastener=0,skinTone=0,earrings=0,frontFullSleeveVariant=0,hairSet=1,headwear=0,necklace=0,glasses=0,hairColor=2,vestStyle=0,wristAccessory=1,musicMode=0,bootShinLength=0,talkMode=0,pendant=0,headwearColor=0,jewelryColor=0)
def look(sleeve,pants,shin,shoe,sl,**kw):
 d=base.copy()
 for side in ['front','back']:
  for x in ['ExtendedSleeveVariant','ShortSleeveVariant','ShoulderSleeveVariant']:d[side+x]=sleeve
  for x in ['ShinPants2Variant','ShinPantsVariant','ThighPantsVariant','ThighShortsVariant']:d[side+x]=pants
  d[side+'ShinStyle']=shin;d[side+'ThighStyle']=1;d[side+'SleeveStyle']=sl;d[side+'Shoe']=shoe
 d.update(waistClothingVariant=pants,femaleShirtVariant=sleeve,outerwearVariant=sleeve)
 d.update(kw);return d
looks=[
 look(5,9,1,3,3,headStyle=9,lips=1,mouth=1,maleHairStyle=6,shirtStyle=6,shirtVariant=5,glasses=3,lipColor=4,shoeColor=3),
 look(1,6,2,4,0,headStyle=11,lips=6,mouth=6,nose=2,skinTone=1,headwear=11,maleHairStyle=11,necklace=1,shirtStyle=2,shirtVariant=9,lipColor=6,shoeColor=4,wristAccessory=0,frontShoulderSleeveVariant=2,backShoulderSleeveVariant=2),
 look(7,4,1,2,1,femaleHairStyle=5,bodyType=1,eyebrows=1,femaleShirtStyle=1,headStyle=9,lips=9,mouth=9,earrings=3,hairSet=2,maleHairStyle=0,shirtStyle=0,shirtVariant=7,hairColor=1,vestStyle=5,lipColor=0,shoeColor=2,frontShoulderSleeveVariant=4,backShoulderSleeveVariant=4,frontFullSleeveVariant=4,backFullSleeveVariant=4,frontShinPants2Variant=10,backShinPants2Variant=10,frontThighShortsVariant=10,backThighShortsVariant=10),
 look(14,14,1,2,2,eyebrows=1,headStyle=8,lips=9,mouth=9,nose=2,skinTone=1,earrings=5,maleHairStyle=3,shirtStyle=6,shirtVariant=14,hairColor=3,lipColor=5,shoeColor=4,wristAccessory=2),
 look(12,6,2,4,2,femaleHairStyle=6,bodyType=1,eyebrows=1,femaleShirtStyle=19,headStyle=8,lips=3,mouth=3,nose=2,hairSet=2,headwear=5,maleHairStyle=0,necklace=3,shirtStyle=0,shirtVariant=12,lipColor=4,shoeColor=1)
]
Path('scripts/video/drama-looks.json').write_text(json.dumps(looks,indent=2)+'\n')
