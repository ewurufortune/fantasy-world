// Fantasy World's medieval garb: what each garment looks like (read by paint.cjs) and which pictures it adds to the
// character (read by ../apply-garb.mjs). Each garment is the `garb` setting's value (1 = first in GARMENTS); boots
// are `garbBoots`. Pictures are painted on the rig's own limb outlines and torso, never invented bodies.
//
// tex: linen | wool | velvet | leather | brocade. trimKind: plain | brocade | embroidery | fur | leather.
// neck: laced | v | buttoned. capelet: a hood down with a short cape over the shoulders (the gugel), dag = dagged edge.
// sleeve (forearm, past the arm's outline): full | trumpet | wide | angel | bag. upper: puff (slashed) | tippet.
// belt: rope | leather | gold | sash, hang: pouch, knife, scroll, keys. hem: skirt length (560 knee, 566 longest).
const wool=(base,light,dark)=>({tex:'wool',base,light,dark,fold:'rgba(0,0,0,.22)'});
export const GARMENTS=[
 {id:'shire-linen',sleeve:'full',name:'Shire-spun Linen Tunic',tex:'linen',base:'#cbb48c',light:'rgba(255,248,225,.9)',dark:'rgba(90,65,35,.9)',fold:'rgba(80,55,20,.2)',
  trim:'#6d4c2e',trimKind:'plain',neck:'laced',lace:'#4a3020',belt:'rope',hem:560},
 {id:'casterly-doublet',upper:'puff',slash:'#e8c56a',name:'Casterly Crimson Doublet',tex:'velvet',base:'#7a0f1e',light:'rgba(255,120,130,.6)',dark:'rgba(30,0,5,.7)',fold:'rgba(0,0,0,.3)',
  trim:'#4a0a12',trimKind:'brocade',neck:'buttoned',belt:'gold',tail:true,mantle:true,mantleFur:'#f1ece1',ermine:true,hem:560},
 {id:'rivendell-robe',sleeve:'angel',lining:'#b8c2dc',name:'Rivendell Midnight Robe',...wool('#1f2c5e','rgba(150,170,230,.7)','rgba(5,8,25,.8)'),trim:'#121a3d',trimKind:'embroidery',thread:'silver',
  neck:'v',under:'#d8dbe6',belt:'sash',sash:'#9aa3bf',hang:[{kind:'scroll',at:.22}],hem:566,cuff:.95,
  capelet:{base:'#283a74',hem:132,point:150,trim:'#c9cfdf',trimKind:'embroidery',lining:'#1a2550'}},
 {id:'ranger-gugel',name:"Dúnedain Ranger's Gugel",...wool('#3a5233','rgba(170,200,150,.6)','rgba(10,20,8,.8)'),trim:'#4a2f1a',trimKind:'leather',
  neck:'laced',lace:'#2a1a0e',belt:'leather',hang:[{kind:'pouch',at:.2},{kind:'knife',at:.85}],split:true,hem:560,
  capelet:{base:'#4b3a26',light:'rgba(220,190,150,.5)',dark:'rgba(20,10,0,.8)',hem:150,point:166,dag:true,lining:'#3a2c1c'}},
 {id:'winterfell-surcoat',name:'Winterfell Grey Wool Surcoat',...wool('#6f7377','rgba(220,225,230,.6)','rgba(20,22,25,.8)'),trim:'#3a3d42',trimKind:'leather',
  neck:'laced',lace:'#22252a',emblem:'wolf',emblemColor:'#e7e4dc',belt:'leather',hang:[{kind:'knife',at:.82}],mantle:true,mantleFur:'#8b8378',hem:560},
 {id:'nights-watch',name:"Night's Watch Blacks",...wool('#1d1c1f','rgba(140,140,150,.45)','rgba(0,0,0,.8)'),trim:'#101012',trimKind:'leather',
  neck:'laced',lace:'#050505',belt:'leather',beltColor:'#1a120c',hang:[{kind:'knife',at:.84}],mantle:true,mantleFur:'#2b2622',hem:560},
 {id:'kaer-morhen-jerkin',name:'Kaer Morhen Leather Jerkin',tex:'leather',base:'#4d3322',light:'rgba(255,220,180,.5)',dark:'rgba(15,8,2,.8)',fold:'rgba(0,0,0,.25)',
  trim:'#2e1d12',trimKind:'leather',neck:'buttoned',belt:'leather',beltColor:'#2a1a10',hang:[{kind:'pouch',at:.25},{kind:'knife',at:.8}],hem:520,cuffKind:'leather'},
 {id:'dornish-kaftan',sleeve:'wide',lining:'#b4521e',name:'Dornish Sand Kaftan',tex:'linen',base:'#d9b77a',light:'rgba(255,245,215,.9)',dark:'rgba(120,80,30,.8)',fold:'rgba(110,70,20,.2)',
  trim:'#b4521e',trimKind:'embroidery',thread:'gold',neck:'v',under:'#f2e7cf',belt:'sash',sash:'#c4561f',hem:566},
 {id:'highgarden-kirtle',upper:'tippet',tippet:'#7a2338',name:'Highgarden Rose Kirtle',...wool('#b2475e','rgba(255,190,200,.6)','rgba(60,10,20,.7)'),trim:'#5f1a2a',trimKind:'embroidery',thread:'gold',
  neck:'laced',chest:'lacedbodice',lace:'#f0dca0',belt:'gold',tail:true,hem:566,flare:10},
 {id:'braavosi-houppelande',sleeve:'bag',name:'Braavosi Merchant Houppelande',tex:'brocade',base:'#1f5b5a',light:'rgba(160,230,220,.8)',dark:'rgba(0,20,20,.7)',fold:'rgba(0,0,0,.28)',
  trim:'#7a5a2a',trimKind:'fur',fur:'#8a6a48',neck:'buttoned',belt:'gold',hang:[{kind:'keys',at:.78},{kind:'pouch',at:.24}],hem:566,cuffKind:'fur'},
 {id:'hogwarts-robe',sleeve:'wide',lining:'#7a1d26',name:"Hogwarts Scholar's Robe",...wool('#18171b','rgba(150,150,160,.45)','rgba(0,0,0,.85)'),trim:'#6e1a22',trimKind:'plain',
  neck:'v',under:'#ece6da',belt:null,hem:566,flare:6,cuff:.95,capelet:{base:'#1d1c21',hem:120,point:136,trim:'#7a1d26',trimKind:'plain',lining:'#7a1d26'}},
 {id:'lorien-tunic',sleeve:'trumpet',lining:'#5b6650',name:'Lothlórien Elven Tunic',...wool('#6f7d63','rgba(230,240,210,.6)','rgba(20,30,15,.7)'),trim:'#3e4a37',trimKind:'embroidery',thread:'silver',
  neck:'v',under:'#e4e4d4',belt:'leather',beltColor:'#5a4a35',hem:560,capelet:{base:'#8a9479',hem:140,point:160,lining:'#5b6650'}},
];
export const BOOTS=[
 {id:'riding-brown',name:'Brown riding boots',base:'#5a3a22',top:.04,cuff:.14,cuffShade:.1},
 {id:'riding-black',name:'Black riding boots',base:'#24201d',top:.04,cuff:.14,cuffShade:.14},
 {id:'turnshoes',name:'Tan turnshoes',base:'#8a6238',top:.62,cuff:0,strap:true},
];
export const SETTINGS={garb:['None',...GARMENTS.map(g=>g.name)],garbBoots:['None',...BOOTS.map(b=>b.name)]};
export const PIC={
 fShoulder:{asset:'Shoulder_L',under:'f_Shoulder'},bShoulder:{asset:'Shoulder_R',under:'b_Shoulder'},
 fArm:{asset:'Arm_L',under:'f_Arm'},bArm:{asset:'Arm_R',under:'b_Arm'},
 fThigh:{asset:'Thigh_L',under:'f_Thigh'},bThigh:{asset:'Thigh_L',under:'b_Thigh'},
 fShin:{asset:'Shin_L',under:'f_Shin'},bShin:{asset:'Shin_L',under:'b_Shin'},
 // Boot feet are painted on the formal shoe's outline: a whole, rounded foot (the rig's boot feet are cut off flat at
 // the ankle, which shows as a squared-off instep).
 fBoot:{asset:'f_formal shoe',under:'f_Feet'},bBoot:{asset:'b_formal shoe',under:'b_Feet'},
 torso:{asset:'Torso',under:'Width - Torso',w:209},buff:{asset:'Buff Soft - Original',under:'Width - Torso'},pelvis:{asset:'Pelvis',w:164},
 fShoulderTop:{asset:'Front Arm - Sleeves - Shoulder Sleeves - Variant 14',under:'f_Shoulder'},
 fThighTop:{asset:'Front Leg - Thigh Pants - Variant 01',under:'f_Thigh'},bThighTop:{asset:'Back Leg - Thigh Pants - Variant 01',under:'b_Thigh'},
 fShinTop:{asset:'Boots - Front Short Shin - White',under:'f_Shin'},bShinTop:{asset:'Boots - Back Short Shin - White',under:'b_Shin'},
 fFootTop:{asset:'Sneakers - Front Foot - White',under:'f_Feet'},bFootTop:{asset:'Sneakers - Back Foot - White',under:'b_Feet'},
 torsoTop:{asset:'Music - Acoustic Guitar',under:'Width - Torso'},
 // The rig's plate armour and surcoat are drawn for the masculine torso only; the feminine torso gets copies of them.
 plate:{asset:'Torso',w:236,under:'Width - Torso'},surcoat:{asset:'TORSO-shoulders-to-belt',under:'Width - Torso'},
};
export const ITEMS=[
 ...GARMENTS.flatMap((g,i)=>{const v=i+1,a=p=>`garb-${g.id}-${p}`;return [
  // The torso is cut for each build: the masculine chest, and the feminine torso with the bust the shirts are cut for.
  {kind:'prop',setting:'garb',on:[v],and:[['bodyType',[0]]],art:a('torso'),ref:'torso',over:'torsoTop',place:0},
  {kind:'prop',setting:'garb',on:[v],and:[['bodyType',[1]]],art:a('torsoF'),ref:'torso',over:'torsoTop',place:0},
  {kind:'prop',setting:'garb',on:[v],art:a('pelvis'),ref:'pelvis',parent:'Pelvis',over:'torsoTop',place:0},
  {kind:'prop',setting:'garb',on:[v],art:a('skirt'),ref:'pelvis',parent:'Pelvis',over:'fThighTop',place:0},
  ...['fShoulder','fArm'].map(p=>({kind:'limb',setting:'garb',on:[v],art:a(p),src:p,over:'fShoulderTop',place:0})),
  ...['bShoulder','bArm'].map(p=>({kind:'limb',setting:'garb',on:[v],art:a(p),src:p})),
  // Styled sleeves over the garment's own fitted sleeve: on the forearm (sleeve) or the upper arm (upper).
  ...(g.sleeve?[['fSleeve','fArm','f_Arm'],['bSleeve','bArm','b_Arm']]:[]).map(([p,ref,bone])=>({kind:'prop',setting:'garb',on:[v],art:a(p),ref,parent:bone,overArt:a(ref),place:0})),
  ...(g.upper?[['fUpper','fShoulder','f_Shoulder'],['bUpper','bShoulder','b_Shoulder']]:[]).map(([p,ref,bone])=>({kind:'prop',setting:'garb',on:[v],art:a(p),ref,parent:bone,overArt:a(ref),place:0}))];}),
 // No thigh pieces: the skirt covers the thighs to the knee, and below it (walking, seated) the hose show.
 ...BOOTS.flatMap((b,i)=>{const v=i+1,a=p=>`boots-${b.id}-${p}`;return [
  // Draw order on each leg, front to back: hose (always in front, tucked under the garment), boot shaft, boot foot.
  // The sneaker foot sits behind every pants picture, so the shaft goes just in front of it and the foot just behind.
  ...['fShin','bShin'].map(p=>({kind:'limb',setting:'garbBoots',on:[v],art:a(p),src:p,over:p[0]+'FootTop',place:0})),
  ...['fBoot','bBoot'].map(p=>({kind:'limb',setting:'garbBoots',on:[v],art:a(p),src:p,lift:2,over:p[0]+'FootTop',place:1}))];}),
 // Plate and surcoat on the feminine torso (armourStyle 1-6 is plate; 2 adds the surcoat).
 {kind:'copy',setting:'armourStyle',on:[1,2,3,4,5,6],and:[['bodyType',[1]]],art:'female-plate',src:'plate',over:'torsoTop',place:0},
 {kind:'copy',setting:'armourStyle',on:[2],and:[['bodyType',[1]]],art:'female-surcoat',src:'surcoat',over:'torsoTop',place:0},
];
