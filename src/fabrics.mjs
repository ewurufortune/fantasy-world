// Player-facing fabrics. Most garments (sleeves, outerwear, trousers, the newer tops) number their
// fabrics 1-14 the same way: the shared list below. Two groups of tops differ in the character file,
// checked by rendering every top (scripts/build-fabric-swatches.mjs):
//  - Tucked, Untucked and Turtleneck (shirtStyle 1-3) store them reversed: number n draws shared 15-n.
//  - The first nine women's tops (femaleShirtStyle 1-9) have 15 fabrics, with lemon velvet at 8, so
//    their 9-15 are the shared 8-14.
// The editor shows and stores fabrics by what they look like, so a name, swatch and matching sleeve
// always agree with what the character wears.
export const FABRICS=['Charcoal','Navy','Plum','Sand','Black','Black leather','Red leather','Sky blue velvet','Wine velvet','Gold sequin','Silver sequin','Crushed chrome','Holographic','Denim'];
export const FEMALE_TOP_FABRICS=[...FABRICS.slice(0,7),'Lemon velvet',...FABRICS.slice(7)];
const reversedTop=a=>[1,2,3].includes(a?.shirtStyle);
const classicFemaleTop=a=>(a?.femaleShirtStyle??0)>=1&&a.femaleShirtStyle<=9;

/** Which swatch set a fabric row shows ('top', 'ftop' or 'pants'), or null when the row is not a fabric. */
export function fabricKind(name,appearance){
 if(!/Variant$/.test(name))return null;
 if(name==='femaleShirtVariant')return classicFemaleTop(appearance)?'ftop':'top';
 return /Thigh|Shin|waist/.test(name)?'pants':'top';
}
/** The swatch number (in fabricKind's set) that a stored value draws. */
export function fabricShown(name,value,appearance){
 if(!value)return 0;
 if(name==='shirtVariant'&&reversedTop(appearance))return 15-value;
 return value;
}
export function fabricName(name,value,appearance){
 if(!value)return 'None';
 const list=fabricKind(name,appearance)==='ftop'?FEMALE_TOP_FABRICS:FABRICS;
 return list[fabricShown(name,value,appearance)-1]||`Fabric ${value}`;
}
/** The shared fabric number a top's value draws, or null for lemon velvet (no sleeve or trouser twin). */
export function sharedFabric(name,value,appearance){
 const shown=fabricShown(name,value,appearance);
 if(fabricKind(name,appearance)!=='ftop')return shown;
 return shown===8?null:shown>8?shown-1:shown;
}
/** The value that makes a top draw shared fabric `shared` (inverse of sharedFabric). */
export function topValueFor(name,shared,appearance){
 if(name==='shirtVariant')return reversedTop(appearance)?15-shared:shared;
 return classicFemaleTop(appearance)&&shared>=8?shared+1:shared;
}
/** Options a fabric row offers, in the shared order (Charcoal … Denim). Newer women's tops have no 15th fabric. */
export function fabricOptions(name,options,appearance){
 const kind=fabricKind(name,appearance);if(!kind)return options;
 const usable=options.filter(o=>!(name==='femaleShirtVariant'&&kind==='top'&&o.value>14));
 return usable.slice().sort((a,b)=>(a.value?fabricShown(name,a.value,appearance):0)-(b.value?fabricShown(name,b.value,appearance):0));
}
const SLEEVES=['Shoulder','Short','Extended'];
const LEGS=['ThighPants','ThighShorts','ShinPants','ShinPants2'];
/** One fabric choice dresses the whole garment: a top's sleeves follow it, and trousers are one fabric from waist to hem. */
export function dressFabric(appearance,name,value){
 const next={...appearance};
 if(name==='shirtVariant'||name==='femaleShirtVariant'){
  const f=sharedFabric(name,value,appearance);if(!f)return next;
  for(const side of ['front','back']){
   for(const cut of SLEEVES)next[`${side}${cut}SleeveVariant`]=f;
   if(next[`${side}FullSleeveVariant`])next[`${side}FullSleeveVariant`]=f;
  }
 } else if(fabricKind(name,appearance)==='pants'){
  for(const side of ['front','back'])for(const leg of LEGS)next[`${side}${leg}Variant`]=value;
  next.waistClothingVariant=value;
 }
 return next;
}
/** Changing the cut of a top keeps the fabric it shows, even when the new cut numbers fabrics differently. */
export function keepTopFabric(before,after){
 const next={...after};
 for(const [style,variant] of [['shirtStyle','shirtVariant'],['femaleShirtStyle','femaleShirtVariant']]){
  if(before[style]===after[style]||!before[style]||!after[style]||!before[variant])continue;
  const shared=sharedFabric(variant,before[variant],before);
  if(shared)next[variant]=topValueFor(variant,shared,after);
 }
 return next;
}
