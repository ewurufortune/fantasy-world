// Fantasy World dresses everyone in medieval garb. The character file still holds the modern clothes it shares with
// the other apps (shirts, jackets, sneakers, caps), so every look passes through here on its way to Rive: the
// modern pieces come off, and a look that has no garb yet (older saves, the generated cast) gets a garment and boots
// picked from its old clothes, so the same person always wears the same thing.
// Garments, boots and armour are the controls in the Garb group (src/controls.json); their art is in
// scripts/rive-moves/garb.
// GARMENT_COUNT and BOOT_COUNT are the pools a look is dressed from when it has no garb yet (the generated cast):
// the knights' harnesses (garb 21 to 24) and the steel sabatons (boots 4) are only worn by choice.
export const GARMENT_COUNT=20,BOOT_COUNT=3;
// Knight's harnesses and the Templar's mail: their pieces cover the legs, so no hose goes under them.
export const KNIGHT={milanese:21,maximilian:22,greenwich:23,templar:24},LEG_ARMOUR=[21,22,23,24],STEEL_BOOTS=4;
// Hose: the plain trouser fabrics only (Charcoal, Navy, Plum, Sand, Black).
export const HOSE_FABRICS=[1,2,3,4,5];
const MODERN_OFF={shirtStyle:0,femaleShirtStyle:0,vestStyle:0,frontSleeveStyle:0,backSleeveStyle:0,frontFullSleeveVariant:0,backFullSleeveVariant:0,
 frontChestPocket:0,backChestPocket:0,frontHipPocket:0,backHipPocket:0,collar:0,shirtFastener:0,frontShoe:0,backShoe:0,glasses:0,headwear:0};
const mix=(...xs)=>xs.reduce((h,x)=>Math.imul(h^(x|0),2654435761)>>>0,2166136261);
const hose=v=>HOSE_FABRICS.includes(v)?v:HOSE_FABRICS[((v||1)-1)%HOSE_FABRICS.length];
/** @param {Record<string, number>} a */
export function medievalLook(a){
 const seed=mix(a.shirtStyle,a.shirtVariant,a.femaleShirtStyle,a.femaleShirtVariant,a.vestStyle,a.outerwearVariant,a.frontThighPantsVariant,a.bodyType,a.headStyle,a.maleHairStyle,a.femaleHairStyle,a.hairColor,a.skinTone,a.mouth);
 const next={...a,...MODERN_OFF};
 // Pick from the old clothes only while the look has never had garb; a chosen garment or boot is kept.
 if(!(a.garb>0))next.garb=1+seed%GARMENT_COUNT;
 if(!(a.garbBoots>0))next.garbBoots=1+(seed>>>8)%BOOT_COUNT;
 // The rig's own plate (armourStyle) is retired for the harnesses in the Garb list: Steel plate armour becomes the
 // Milanese harness, Plate & Templar surcoat the Acre Templar, in steel sabatons.
 if(a.armourStyle>0){next.garb=a.armourStyle===2?KNIGHT.templar:KNIGHT.milanese;next.garbBoots=STEEL_BOOTS;next.armourStyle=0;next.armourHelmet=0;}
 // Hose under the garment: full-length trousers in one plain fabric.
 const fabric=hose(a.frontThighPantsVariant||a.frontThighShortsVariant||1);
 Object.assign(next,{frontThighStyle:1,backThighStyle:1,frontShinStyle:1,backShinStyle:1,frontThighPantsVariant:fabric,backThighPantsVariant:fabric,
  frontShinPantsVariant:fabric,backShinPantsVariant:fabric,frontShinPants2Variant:fabric,backShinPants2Variant:fabric,waistClothingVariant:fabric});
 if(LEG_ARMOUR.includes(next.garb))Object.assign(next,{frontThighStyle:0,backThighStyle:0,frontShinStyle:0,backShinStyle:0});
 // Iced chains and the wristwatch are modern; pendants on plain chains and bracelets stay.
 if([5,6,7].includes(a.necklace))next.necklace=1;
 if(a.wristAccessory===1)next.wristAccessory=0;
 return next;
}
