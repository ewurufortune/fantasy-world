import controls from './controls.json' with {type:'json'};
import {editorControls,changeAppearance} from './editor-controls.mjs';
import {storyOptionAllowed,storyAppearance} from './story-appearance.mjs';
import {HOSE_FABRICS,LEG_ARMOUR} from './medieval-look.mjs';
import {fabricKind,fabricName,fabricShown,fabricOptions,dressFabric,keepTopFabric} from './fabrics.mjs';
export {fabricKind,fabricShown};
const order={
 Face:['bodyType','skinTone','torsoStyle','headStyle','eyebrows','eyes','nose','mouth','lipColor'],
 Hair:['maleHairStyle','femaleHairStyle','hairColor','sideFringe'],
 // Fantasy World: medieval garb only (src/medieval-look.mjs takes the modern clothes off every look).
 Outfit:['garb','frontThighPantsVariant','garbBoots'],
 Accessories:['necklace','pendant','jewelryColor','earrings','wristAccessory'],
};
// Garments and boots are always worn (no None); hose come in the plain fabrics; iced chains and the watch are modern.
function medievalOption(name,value){
 if(name==='garb'||name==='garbBoots')return value>0;
 if(name==='frontThighPantsVariant')return HOSE_FABRICS.includes(value);
 if(name==='necklace')return ![5,6,7].includes(value);
 if(name==='wristAccessory')return value!==1;
 return true;
}
export function outfitSection(name){return /^armour/.test(name)?'Armour':/Thigh|Shin|waist|garbBoots|Shoe|shoes/.test(name)?'Hose & boots':'Garb';}
/** @param {Record<string,number>} appearance @param {string} category @param {string|null} section */
export function customizerRows(appearance,category,section=null){
 const available=['Face & body','Hair & details','Clothing','Sleeves','Legs & shoes','Pelvis','Garb'].flatMap(g=>editorControls(appearance,g));
 return (order[category]||[]).map(name=>available.find(c=>c.name===name)).filter(Boolean).filter(c=>category!=='Outfit'||!section||outfitSection(c.name)===section).filter(c=>{
  if(c.name==='pendant')return [5,6,7].includes(appearance.necklace);
  if(c.name==='headwearColor')return appearance.headwear>0;
  if(c.name==='jewelryColor')return appearance.necklace>0||appearance.earrings>0||appearance.wristAccessory>0;
  // Under plate armour the garb, hose and boots don't show; the helm goes with armour.
  if(['garb','frontThighPantsVariant','garbBoots'].includes(c.name)&&appearance.armourStyle>0)return false;
  // Leg armour and mail cover the hose.
  if(c.name==='frontThighPantsVariant'&&LEG_ARMOUR.includes(appearance.garb))return false;
  if(c.name==='armourHelmet')return appearance.armourStyle>0;
  if(c.name==='hairColor')return appearance.hairSet>0;
  // The body shapes are drawn for the masculine build only (the Rive file hides them on the feminine body).
  if(c.name==='torsoStyle')return appearance.bodyType!==1;
  // Trousers are one fabric from waist to hem, chosen on the thigh row (see dressFabric).
  if(['waistClothingVariant','frontShinPantsVariant','frontShinPants2Variant'].includes(c.name))return false;
  return true;
 }).map(c=>({...c,appearance,options:fabricOptions(c.name,c.options,appearance).filter(o=>storyOptionAllowed(appearance,c.name,o.value)&&medievalOption(c.name,o.value)).map(o=>({...o,label:controls.find(x=>x.name===(c.name==='shoes'?'frontShoe':c.name))?.options.find(x=>x.value===o.value)?.label||o.label}))}));
}
export function cycleCustomizer(appearance,control,direction){
 const options=control.options;if(!options.length)return appearance;
 const index=options.findIndex(o=>o.value===control.value);
 const value=options[(Math.max(0,index)+direction+options.length)%options.length].value;
 let next=changeAppearance(appearance,control.name,value);
 if(control.name.startsWith('front'))next=changeAppearance(next,control.name.replace(/^front/,'back'),value);
 if(control.name==='mouth')next.lips=value;
 if(fabricKind(control.name))next=dressFabric(next,control.name,value);
 if(['shirtStyle','femaleShirtStyle'].includes(control.name))next=keepTopFabric(appearance,next);
 return storyAppearance(next);
}
export function customizerOptionText(control,development=false){const index=control.options.findIndex(o=>o.value===control.value);return development?(control.options[index]?.label||'—'):`${index+1} / ${control.options.length}`;}
/** Jump straight to one option (chips and swatches), with the same side effects as the arrows. */
export function setCustomizer(appearance,control,value){
 const index=control.options.findIndex(o=>o.value===value);if(index<0)return appearance;
 const current=Math.max(0,control.options.findIndex(o=>o.value===control.value));
 return cycleCustomizer(appearance,control,index-current);
}
// Player-facing names. The Rive file's own labels are asset ids ("head_base", "Necklaces - Variant 03"),
// so numbered pieces get a plain noun and a contiguous number, and named pieces keep their name.
const nouns={headStyle:'Face',maleHairStyle:'Cut',femaleHairStyle:'Style',mouth:'Look',nose:'Nose',headwear:'Hat',necklace:'Chain',earrings:'Earrings',glasses:'Frames',femaleShirtStyle:'Style'};
const renames={bodyType:{0:'Masculine',1:'Feminine'},skinTone:{0:'Light',1:'Brown'},torsoStyle:{0:'Natural',1:'Buff',2:'Muscular',3:'Big belly'},eyes:{0:'Hidden'},hairColor:{0:'Natural'},lipColor:{0:'Natural'},headwearColor:{0:'Silver'}};
const tidy={'Full rounded beard':'Full beard','Pants2':'Pants 2','Formal shoe':'Formal shoes','suit fabric black':'Black suiting','suit fabric blue':'Blue suiting','suit fabric biege':'Beige suiting','suit fabric deep plum':'Plum suiting','suit fabric grey':'Grey suiting','Black Leather':'Black leather','jeans':'Denim'};
const raw=/variant|_|\.png|^\d+$|previous|copy of|merged|^(fe)?male hair \d+$|^hair \d+$|^nose \d+$|^style \d+$|^new \d+$/i;
/** @returns {string} */
export function customizerOptionName(control,value){
 const fixed=renames[control.name]?.[value];if(fixed)return fixed;
 const option=control.options.find(o=>o.value===value);if(!option)return '—';
 if(fabricKind(control.name))return fabricName(control.name,value,control.appearance);
 if(option.value===0&&/^(none|off)$/i.test(option.label))return 'None';
 if(/^texture \d+$/i.test(option.label))return `Fabric ${option.value}`;
 if(!raw.test(option.label))return tidy[option.label]||option.label.charAt(0).toUpperCase()+option.label.slice(1);
 const numbered=control.options.filter(o=>o.value>0&&raw.test(o.label));
 return `${nouns[control.name]||(/Variant$/.test(control.name)?'Fabric':'Option')} ${numbered.findIndex(o=>o.value===value)+1}`;
}
/** Swatch colours for the rows that are a colour choice. */
export const customizerSwatches={
 skinTone:['#F0C6A2','#8D5A3B'],
 hairColor:['#6E4A32','#18130F','#5A3A24','#E8E2D6','#E2BE6E'],
 lipColor:['#C98B7B','#E87FA6','#D9667F','#8E2F57','#C68A6E','#8A4A4A','#5E3A2E','#2A2226'],
 shoeColor:['#F4F1EA','#3A3A40','#111114','#C9A27A','#6B4428','#1F2A4D','#6E1F32','#5D6236'],
 headwearColor:['#C9CDD6','#C8303A','#1F2A4D','#111114'],
 jewelryColor:['#D7DBE3','#E5B94E','#E3A38C','#1A1A1A'],
};
