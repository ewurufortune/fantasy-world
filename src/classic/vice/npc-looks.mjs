// Vice City's NPCs (the approved list in the "Vice City: actions and opportunities" doc, "The NPCs"), each with a look
// for the character rig. Keyed by npcId(name), so the game data can find a face or a look by the NPC's display name.
// scripts/build-vice-faces.mjs bakes a face (assets/vice/npc/<id>.png) and a standing pose (assets/vice/npc-poses/)
// from these. Rig values are src/controls.json's: hairSet 1 + maleHairStyle for men, bodyType 1 + hairSet 2 +
// femaleHairStyle/femaleShirtStyle/femaleShirtVariant for women; vestStyle is the outer layer (4–7 pastel jackets,
// 9 blazer, 1 police vest, 2 tactical vest); headStyle 11 full beard, 12 goatee; necklace 5–7 iced chains.

/** "Tony Montero" → "tony-montero"; accents and quotes dropped. */
export const npcId=name=>String(name).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/["“”]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

const LEGS={frontThighStyle:1,backThighStyle:1,frontShinStyle:1,backShinStyle:1,frontShoe:1,backShoe:1,shoeColor:3};
const M=(o)=>({...LEGS,eyes:1,bodyType:0,hairSet:1,maleHairStyle:1,shirtStyle:2,shirtVariant:1,frontSleeveStyle:3,backSleeveStyle:3,eyebrows:1,...o});
const F=(o)=>({...LEGS,eyes:1,bodyType:1,hairSet:2,femaleHairStyle:14,femaleShirtStyle:1,femaleShirtVariant:1,eyebrows:1,...o});
const BALD={hairSet:0,maleHairStyle:0};

/** [name, crowd, look] in the doc's order. */
const LIST=[
 // The cocaine cowboys: pastel jackets, silk, gold.
 ['Tony Montero','cowboys',M({maleHairStyle:4,hairColor:1,shirtStyle:5,shirtVariant:9,vestStyle:7,necklace:5,eyebrows:3})],
 ['Manny Riviera','cowboys',M({maleHairStyle:9,hairColor:1,shirtStyle:5,shirtVariant:6,necklace:1,collar:1})],
 ['Elvira Hanley','cowboys',F({femaleHairStyle:19,hairColor:3,femaleShirtStyle:14,femaleShirtVariant:13,necklace:2,earrings:3,lipColor:3})],
 ['Alejandro Sosaya','cowboys',M({maleHairStyle:2,hairColor:3,shirtStyle:10,shirtVariant:4,vestStyle:7,glasses:1})],
 ['Frank Lopes','cowboys',M({headStyle:2,maleHairStyle:6,hairColor:2,shirtStyle:1,shirtVariant:8,vestStyle:9,wristAccessory:1})],
 ['Graciela Blanca','cowboys',F({femaleHairStyle:15,hairColor:1,femaleShirtStyle:12,femaleShirtVariant:10,necklace:3,earrings:5,lipColor:5,eyebrows:3})],
 ['George Junger','cowboys',M({maleHairStyle:10,hairColor:4,shirtStyle:5,shirtVariant:11,vestStyle:5,glasses:2})],
 ['Carlo Lederman','cowboys',M({maleHairStyle:3,hairColor:1,shirtStyle:5,shirtVariant:8,necklace:4,glasses:4})],
 ['Willie Halcón','cowboys',M({maleHairStyle:5,hairColor:1,shirtStyle:6,shirtVariant:7,vestStyle:4,necklace:6,glasses:2})],
 // The street: knits, varsity jackets, caps, chains.
 ['Avon Barkley','street',M({skinTone:1,headStyle:12,...BALD,shirtStyle:6,shirtVariant:12,necklace:5,eyebrows:3})],
 ['Stringer Belle','street',M({skinTone:1,headStyle:12,maleHairStyle:1,hairColor:1,shirtStyle:3,shirtVariant:1,vestStyle:9,glasses:3})],
 ['Omar Lyttle','street',M({skinTone:1,maleHairStyle:13,hairColor:1,shirtStyle:6,shirtVariant:2,vestStyle:5,eyebrows:3})],
 ['Marlo Stanford','street',M({skinTone:1,maleHairStyle:1,hairColor:1,shirtStyle:6,shirtVariant:1,headwear:2,eyebrows:3})],
 ['Prop Joe Stewart','street',M({skinTone:1,headStyle:11,...BALD,shirtStyle:10,shirtVariant:5,vestStyle:9,glasses:1})],
 ['Frank Lucius','street',M({skinTone:1,maleHairStyle:1,hairColor:1,shirtStyle:3,shirtVariant:1,vestStyle:9,wristAccessory:1})],
 ['Nino Brownlee','street',M({skinTone:1,maleHairStyle:11,hairColor:1,shirtStyle:5,shirtVariant:10,necklace:7,glasses:2})],
 ['Ace Bougie','street',M({skinTone:1,maleHairStyle:1,hairColor:1,shirtStyle:7,shirtVariant:3,necklace:6})],
 ['James "Phantom" St. Pierre','street',M({skinTone:1,headStyle:12,maleHairStyle:1,hairColor:1,shirtStyle:8,shirtVariant:1,vestStyle:9,wristAccessory:1})],
 ['Dushawn','street',M({skinTone:1,maleHairStyle:12,hairColor:1,shirtStyle:6,shirtVariant:4,necklace:1})],
 // Cooks, suits and money: shirts, blazers, glasses.
 ['Walter Whyte','cooks',M({headStyle:12,...BALD,shirtStyle:1,shirtVariant:4,collar:1,glasses:1,eyebrows:3})],
 ['Jesse Pinkham','cooks',M({maleHairStyle:8,hairColor:2,shirtStyle:6,shirtVariant:14,headwear:3,eyebrows:2})],
 ['Saul Goodmon','cooks',M({maleHairStyle:7,hairColor:2,shirtStyle:1,shirtVariant:9,collar:2,vestStyle:9,outerwearVariant:6,eyebrows:2})],
 ['Gus Frangi','cooks',M({skinTone:1,maleHairStyle:1,hairColor:1,shirtStyle:1,shirtVariant:5,collar:1,glasses:3})],
 ['Mike Ehrmann','cooks',M({...BALD,headStyle:4,shirtStyle:1,shirtVariant:4,vestStyle:6,eyebrows:3})],
 ['Tuco Salamandra','cooks',M({headStyle:12,...BALD,shirtStyle:6,shirtVariant:12,necklace:7,eyebrows:3})],
 ['Marty Bird','cooks',M({maleHairStyle:10,hairColor:2,shirtStyle:1,shirtVariant:4,collar:1,vestStyle:5,eyebrows:2})],
 ['Wendy Bird','cooks',F({femaleHairStyle:14,hairColor:4,femaleShirtStyle:13,femaleShirtVariant:4,earrings:1,lipColor:4})],
 ['Chris Wolfe','cooks',M({maleHairStyle:1,hairColor:2,shirtStyle:1,shirtVariant:4,collar:1,vestStyle:9,glasses:1})],
 // Up from the north: suits, turtlenecks, rings.
 ['Hyman Ruth','north',M({maleHairStyle:2,hairColor:3,shirtStyle:10,shirtVariant:4,vestStyle:7,glasses:1,wristAccessory:1})],
 ['Michael Corleoni','north',M({maleHairStyle:1,hairColor:1,shirtStyle:1,shirtVariant:4,collar:1,vestStyle:9,eyebrows:3})],
 ['Henry Hull','north',M({maleHairStyle:4,hairColor:1,shirtStyle:5,shirtVariant:2,vestStyle:9,necklace:1})],
 ['Tommy DeVino','north',M({maleHairStyle:5,hairColor:1,shirtStyle:10,shirtVariant:3,collar:2,vestStyle:9,eyebrows:3})],
 ['Tony Sopranzo','north',M({headStyle:3,maleHairStyle:2,hairColor:2,shirtStyle:2,shirtVariant:8,collar:1,necklace:1})],
 ['Sam "Ace" Rothman','north',M({maleHairStyle:2,hairColor:3,shirtStyle:10,shirtVariant:9,vestStyle:4,glasses:4})],
 ['Nicky Santori','north',M({maleHairStyle:1,hairColor:1,shirtStyle:5,shirtVariant:2,vestStyle:9,necklace:4,eyebrows:3})],
 // Cons and the money men: sharp suits, a watch.
 ['Jordan Bellport','cons',M({maleHairStyle:10,hairColor:2,shirtStyle:1,shirtVariant:4,collar:1,vestStyle:9,wristAccessory:1})],
 ['Frank Abagnalo','cons',M({maleHairStyle:4,hairColor:2,shirtStyle:1,shirtVariant:4,collar:2,vestStyle:5})],
 ['Danny Oceano','cons',M({maleHairStyle:2,hairColor:3,shirtStyle:3,shirtVariant:1,vestStyle:9})],
 ['Rusty Rayne','cons',M({maleHairStyle:8,hairColor:4,shirtStyle:5,shirtVariant:6,vestStyle:4})],
 ['Ramona Vega','cons',F({skinTone:1,femaleHairStyle:18,hairColor:1,femaleShirtStyle:11,femaleShirtVariant:7,earrings:2,necklace:6,lipColor:2})],
 ['Gordon Gecko','cons',M({maleHairStyle:2,hairColor:2,shirtStyle:1,shirtVariant:5,collar:2,vestStyle:9,wristAccessory:1})],
 // Muscle and cleanup: dark, plain, heavy.
 ['Winston Woolf','muscle',M({maleHairStyle:2,hairColor:3,headStyle:12,shirtStyle:1,shirtVariant:4,collar:1,vestStyle:9})],
 ['Marsellus Wallis','muscle',M({skinTone:1,...BALD,headStyle:3,shirtStyle:3,shirtVariant:1,vestStyle:9,necklace:4,eyebrows:3})],
 ['Jules Winfield','muscle',M({skinTone:1,maleHairStyle:13,hairColor:1,headStyle:12,shirtStyle:1,shirtVariant:4,collar:1,vestStyle:9,eyebrows:3})],
 ['Vincent Vegas','muscle',M({maleHairStyle:9,hairColor:1,shirtStyle:1,shirtVariant:4,collar:1,vestStyle:9})],
 ['Neil McAuley','muscle',M({maleHairStyle:2,hairColor:3,shirtStyle:3,shirtVariant:1,vestStyle:5,eyebrows:3})],
 ['Jon Wicke','muscle',M({maleHairStyle:9,hairColor:1,headStyle:11,shirtStyle:1,shirtVariant:4,vestStyle:9,eyebrows:3})],
 ['Brick Tap','muscle',M({maleHairStyle:2,hairColor:3,shirtStyle:10,shirtVariant:4,vestStyle:9,glasses:1,eyebrows:3})],
 ['Bullet Tooth Toni','muscle',M({...BALD,headStyle:4,shirtStyle:6,shirtVariant:1,vestStyle:6,necklace:5,eyebrows:3})],
 ['Hatchet Harold','muscle',M({...BALD,headStyle:11,shirtStyle:1,shirtVariant:4,vestStyle:9,wristAccessory:1})],
 ['Yuri Orloff','muscle',M({maleHairStyle:1,hairColor:2,shirtStyle:3,shirtVariant:1,vestStyle:9,glasses:3})],
 ['Max Cherri','muscle',M({maleHairStyle:2,hairColor:3,shirtStyle:1,shirtVariant:4,collar:1,vestStyle:5})],
 // Wheels and the water: tees, jackets, sunglasses.
 ['Dom Toretti','wheels',M({...BALD,headStyle:4,shirtStyle:6,shirtVariant:1,necklace:1,eyebrows:3})],
 ['Brian O\'Connell','wheels',M({maleHairStyle:10,hairColor:4,shirtStyle:6,shirtVariant:2,vestStyle:5})],
 ['Letty Ortega','wheels',F({femaleHairStyle:15,hairColor:2,femaleShirtStyle:14,femaleShirtVariant:6,necklace:1,eyebrows:3})],
 ['Memphis Raynes','wheels',M({maleHairStyle:4,hairColor:4,headStyle:12,shirtStyle:6,shirtVariant:1,vestStyle:6})],
 ['Frank Marten','wheels',M({...BALD,headStyle:2,shirtStyle:1,shirtVariant:4,collar:1,vestStyle:9,glasses:2})],
 ['Baby','wheels',M({maleHairStyle:8,hairColor:2,shirtStyle:6,shirtVariant:1,vestStyle:5,glasses:2})],
 ['Barry Seale','wheels',M({maleHairStyle:10,hairColor:2,shirtStyle:10,shirtVariant:7,glasses:2,wristAccessory:1})],
 ['The Bandit','wheels',M({maleHairStyle:6,hairColor:2,headStyle:12,shirtStyle:6,shirtVariant:4,vestStyle:6})],
 ['Frank Sobota','wheels',M({maleHairStyle:2,hairColor:3,shirtStyle:10,shirtVariant:8,vestStyle:3})],
 // Cops and feds: vests, blazers, pastels for the undercover pair.
 ['Sonny Crockley','cops',M({maleHairStyle:10,hairColor:4,headStyle:7,shirtStyle:6,shirtVariant:7,vestStyle:7,glasses:2})],
 ['Rico Tubman','cops',M({skinTone:1,headStyle:12,maleHairStyle:1,hairColor:1,shirtStyle:3,shirtVariant:1,vestStyle:9,necklace:1})],
 ['Lt. Marty Castell','cops',M({maleHairStyle:1,hairColor:1,shirtStyle:1,shirtVariant:4,collar:1,vestStyle:9,eyebrows:3})],
 ['Mike Lowell','cops',M({skinTone:1,headStyle:12,...BALD,shirtStyle:6,shirtVariant:2,vestStyle:2,necklace:1,glasses:2})],
 ['Det. Alonzo Harrow','cops',M({skinTone:1,headStyle:12,maleHairStyle:1,hairColor:1,shirtStyle:6,shirtVariant:1,vestStyle:1,necklace:5,headwear:2})],
 ['Vic Mackie','cops',M({...BALD,headStyle:4,shirtStyle:1,shirtVariant:4,vestStyle:2,eyebrows:3})],
 ['Hank Schroeder','cops',M({...BALD,headStyle:12,shirtStyle:1,shirtVariant:8,collar:1,glasses:1})],
 ['Steve Murfey','cops',M({maleHairStyle:4,hairColor:4,headStyle:12,shirtStyle:10,shirtVariant:4,vestStyle:1})],
 // Fixers and leverage: tailored, quiet.
 ['Ray Donavan','fixers',M({maleHairStyle:1,hairColor:2,shirtStyle:1,shirtVariant:4,collar:1,vestStyle:9,eyebrows:3})],
 ['Olivia Pape','fixers',F({skinTone:1,femaleHairStyle:14,hairColor:1,femaleShirtStyle:13,femaleShirtVariant:4,earrings:1,lipColor:4})],
 ['Lou Bloome','fixers',M({maleHairStyle:14,hairColor:1,shirtStyle:6,shirtVariant:1,vestStyle:6,eyebrows:2})],
 ['Brian Flanigan','fixers',M({maleHairStyle:10,hairColor:2,shirtStyle:5,shirtVariant:11,collar:1})],
 ['Monsieur Gustav','fixers',M({maleHairStyle:2,hairColor:2,headStyle:2,shirtStyle:1,shirtVariant:3,collar:1,vestStyle:4})],
 ['Dave Kleinman','fixers',M({maleHairStyle:13,hairColor:4,headStyle:11,shirtStyle:5,shirtVariant:2,vestStyle:9,glasses:1})],
 // A little entertainment: the loudest clothes in town.
 ['Carlito Brigandi','entertainment',M({maleHairStyle:9,hairColor:1,headStyle:11,shirtStyle:3,shirtVariant:1,vestStyle:9})],
 ['Steve Rubel','entertainment',M({maleHairStyle:5,hairColor:2,shirtStyle:3,shirtVariant:1,vestStyle:9,glasses:1})],
 ['Gloria Esteban','entertainment',F({femaleHairStyle:16,hairColor:2,femaleShirtStyle:12,femaleShirtVariant:10,earrings:4,necklace:2,lipColor:1})],
 ['Uncle Luc','entertainment',M({skinTone:1,headStyle:11,maleHairStyle:1,hairColor:1,shirtStyle:5,shirtVariant:9,necklace:7,glasses:4})],
 ['Vanilla Rice','entertainment',M({maleHairStyle:11,hairColor:4,shirtStyle:7,shirtVariant:2,necklace:6})],
 ['Don Jansen','entertainment',M({maleHairStyle:10,hairColor:4,headStyle:7,shirtStyle:6,shirtVariant:2,vestStyle:4,glasses:2})],
 ['Iron Mike Tyler','entertainment',M({skinTone:1,...BALD,headStyle:3,shirtStyle:6,shirtVariant:1,necklace:6,eyebrows:3})],
 ['Don Kong','entertainment',M({skinTone:1,maleHairStyle:13,hairColor:3,shirtStyle:10,shirtVariant:9,vestStyle:9,necklace:7})],
 ['Dan Marina','entertainment',M({maleHairStyle:10,hairColor:2,shirtStyle:7,shirtVariant:5})],
];

/** Display names the doc lists as a pair; the face goes with the first of them. */
export const NPC_ALIASES={
 'willie-halcon-and-sal-maguire':'willie-halcon',
 'mike-lowell-and-marcus-barnett':'mike-lowell',
 'steve-murfey-and-javier-pina':'steve-murfey',
};

// Like Popstar 2's celebrity looks: every sleeve and the jacket share the shirt's fabric index, and the waist, thighs and
// shins share one trouser fabric, so a figure never shows a mismatched arm or a bare gap at the belt.
const TROUSERS={cowboys:[4,8,3],street:[5,2,1],cooks:[4,1,3],north:[1,5,2],cons:[1,5,4],muscle:[5,1,2],wheels:[2,1,4],cops:[1,2,5],fixers:[1,5,4],entertainment:[7,8,4]};
// The sleeve fabric that matches each outer layer (vestStyle); blazers and varsity jackets take the shirt's own index.
const JACKET_SLEEVE={1:5,2:5,3:5,4:3,5:2,6:5,7:4};
const hash=s=>[...s].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
function dress(name,crowd,look){
 const v=look.bodyType===1?(look.femaleShirtVariant||1):(look.shirtVariant||1);
 const opts=TROUSERS[crowd]||[1],p=opts[hash(name)%opts.length];
 const out={...look,outerwearVariant:look.outerwearVariant||v,waistClothingVariant:p};
 // Sleeve fabric 1's forearm is maroon, not charcoal; 6 is the charcoal that matches shirt fabric 1.
 const sv=JACKET_SLEEVE[look.vestStyle]??(v===1?6:v);
 for(const side of ['front','back']){
  for(const k of ['Shoulder','Short','Extended','Full'])out[`${side}${k}SleeveVariant`]=sv;
  for(const k of ['ThighPants','ShinPants','ShinPants2','ThighShorts'])out[`${side}${k}Variant`]=p;
 }
 return out;
}
export const VICE_NPCS=LIST.map(([name,crowd,look])=>({id:npcId(name),name,crowd,look:dress(name,crowd,look)}));
export const VICE_NPC_LOOKS=Object.fromEntries(VICE_NPCS.map(n=>[n.id,n.look]));
/** The look for an NPC by display name (or id), or undefined. */
export const lookForNpc=nameOrId=>{const id=npcId(nameOrId);return VICE_NPC_LOOKS[NPC_ALIASES[id]||id];};
