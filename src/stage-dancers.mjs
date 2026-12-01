import {generateRandomCharacter} from './random-character.mjs';
export const dancerOutfit={femaleHairStyle:6,backChestPocket:0,backExtendedSleeveVariant:10,backFullSleeveVariant:0,backHipPocket:0,backShinPants2Variant:1,backShinPantsVariant:5,backShinStyle:2,backShoe:4,backShortSleeveVariant:10,backShoulderSleeveVariant:10,backSleeveStyle:0,backThighPantsVariant:1,backThighShortsVariant:5,backThighStyle:1,bodyType:1,collar:0,eyebrows:2,eyes:1,femaleShirtStyle:4,femaleShirtVariant:1,frontChestPocket:0,frontExtendedSleeveVariant:10,frontHipPocket:0,frontShinPants2Variant:1,frontShinPantsVariant:5,frontShinStyle:2,frontShortSleeveVariant:10,frontShoulderSleeveVariant:10,frontThighShortsVariant:5,headStyle:4,lips:3,mouth:3,nose:2,shirtFastener:0,skinTone:0,waistClothingVariant:1,earrings:1,frontFullSleeveVariant:0,frontShoe:4,frontSleeveStyle:0,frontThighPantsVariant:1,frontThighStyle:1,hairSet:2,headwear:0,maleHairStyle:0,necklace:0,shirtStyle:0,shirtVariant:10,glasses:0,hairColor:1,vestStyle:0,outerwearVariant:10,lipColor:4,shoeColor:2,wristAccessory:1,musicMode:0,bootShinLength:1,talkMode:0,pendant:0,headwearColor:1,jewelryColor:0};
export const dancerHats=[2,3,4,5,9,10,11,12,13,14,15,16,17];
export function dancerLook(index,headwear){
 let seed=137+index*811;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const face=generateRandomCharacter(random),male=index%2===1;
 const look={...dancerOutfit,headwear,skinTone:face.skinTone,headStyle:face.headStyle,eyes:face.eyes,nose:face.nose};
 return male?{...look,bodyType:0,hairSet:1,femaleHairStyle:0,femaleShirtStyle:0,maleHairStyle:3,shirtStyle:6,shirtVariant:1}:look;
}
export function dancerPlacement(index,platform,center=940){
 const row=Math.floor(index/2),direction=index%2===0?-1:1;
 const size=.66-row*.10-(platform===1?.08:0);
 const feet=915-row*48-(platform===1?64:0);
 const width=361.25*size,height=564.995*size;
 return {left:center+direction*(230+row*190)-width/2,top:feet-height,width,height,row};
}
export function dancerCount(value){return [2,4,6].includes(value)?2:0;}

export function leadPlacement(center=940,y=0){const size=.84,width=361.25*size,height=564.995*size;return {left:center-width/2,top:1029.845+y-height,width,height};}
