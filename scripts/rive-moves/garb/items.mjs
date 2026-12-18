// Fantasy World's medieval garb: what each garment looks like (read by paint.cjs) and which pictures it adds to the
// character (read by ../apply-garb.mjs). Each garment is the `garb` setting's value (1 = first in GARMENTS); boots
// are `garbBoots`. Pictures are painted on the rig's own limb outlines and torso, never invented bodies.
//
// tex: linen | wool | velvet | leather | brocade. trimKind: plain | brocade | embroidery | fur | leather.
// neck: laced | v | buttoned. capelet: a hood down with a short cape over the shoulders (the gugel), dag = dagged edge.
// sleeve (forearm, past the arm's outline): full | trumpet | wide | angel | bag | quilted.
// upper (upper arm): puff (slashed) | billow (bishop sleeve gathered at the elbow) | padded (gambeson rolls) | fur
// (the bearskin carried over the shoulder). mantle: true (fur collar) | 'bearskin' (heavy shaggy mantle). baldric: strap colour.
// coat: an open coat or robe over the garment in `inner`: open [half-width at neck, waist, hem], hem, edge band
// (trimKind, fur). cloak: a cloak hanging behind the body {base, lining, hem, fur, brooch}. quilt: gambeson channels.
// belt: rope | leather | gold | sash, hang: pouch, knife, scroll, keys. hem: skirt length (560 knee, 566 longest).
const wool=(base,light,dark)=>({tex:'wool',base,light,dark,fold:'rgba(0,0,0,.22)'});
export const GARMENTS=[
 {id:'shire-linen',sleeve:'full',upper:'billow',name:'Shire-spun Linen Tunic',tex:'linen',base:'#cbb48c',light:'rgba(255,248,225,.9)',dark:'rgba(90,65,35,.9)',fold:'rgba(80,55,20,.2)',
  trim:'#6d4c2e',trimKind:'plain',neck:'laced',lace:'#4a3020',belt:'rope',hem:560},
 {id:'casterly-doublet',upper:'puff',slash:'#e8c56a',name:'Casterly Crimson Doublet',tex:'velvet',base:'#7a0f1e',light:'rgba(255,120,130,.6)',dark:'rgba(30,0,5,.7)',fold:'rgba(0,0,0,.3)',
  trim:'#4a0a12',trimKind:'brocade',neck:'buttoned',belt:'gold',tail:true,mantle:true,mantleFur:'#f1ece1',ermine:true,hem:560},
 {id:'rivendell-robe',sleeve:'angel',lining:'#b8c2dc',name:'Rivendell Midnight Robe',...wool('#1f2c5e','rgba(150,170,230,.7)','rgba(5,8,25,.8)'),trim:'#121a3d',trimKind:'embroidery',thread:'silver',
  neck:'v',under:'#d8dbe6',belt:'sash',sash:'#9aa3bf',hang:[{kind:'scroll',at:.22}],hem:566,cuff:.95,
  capelet:{base:'#283a74',hem:132,point:150,trim:'#c9cfdf',trimKind:'embroidery',lining:'#1a2550'}},
 {id:'ranger-gugel',name:"Dúnedain Ranger's Gugel",...wool('#3a5233','rgba(170,200,150,.6)','rgba(10,20,8,.8)'),trim:'#4a2f1a',trimKind:'leather',
  neck:'laced',lace:'#2a1a0e',belt:'leather',hang:[{kind:'pouch',at:.2},{kind:'knife',at:.85}],split:true,hem:560,
  capelet:{base:'#4b3a26',light:'rgba(220,190,150,.5)',dark:'rgba(20,10,0,.8)',hem:150,point:166,dag:true,lining:'#3a2c1c'}},
 {id:'winterfell-surcoat',cloak:{base:'#4a4d52',lining:'#2c2e31',hem:640,fur:'#8b8378'},name:'Winterfell Grey Wool Surcoat',...wool('#6f7377','rgba(220,225,230,.6)','rgba(20,22,25,.8)'),trim:'#3a3d42',trimKind:'leather',
  neck:'laced',lace:'#22252a',emblem:'wolf',emblemColor:'#e7e4dc',belt:'leather',hang:[{kind:'knife',at:.82}],mantle:true,mantleFur:'#8b8378',hem:560},
 {id:'nights-watch',cloak:{base:'#141316',lining:'#0b0b0c',hem:650},name:"Night's Watch Blacks",...wool('#1d1c1f','rgba(140,140,150,.45)','rgba(0,0,0,.8)'),trim:'#101012',trimKind:'leather',
  neck:'laced',lace:'#050505',belt:'leather',beltColor:'#1a120c',hang:[{kind:'knife',at:.84}],mantle:true,mantleFur:'#2b2622',hem:560},
 {id:'kaer-morhen-jerkin',name:'Kaer Morhen Leather Jerkin',tex:'leather',base:'#4d3322',light:'rgba(255,220,180,.5)',dark:'rgba(15,8,2,.8)',fold:'rgba(0,0,0,.25)',
  trim:'#2e1d12',trimKind:'leather',neck:'buttoned',belt:'leather',beltColor:'#2a1a10',hang:[{kind:'pouch',at:.25},{kind:'knife',at:.8}],hem:520,cuffKind:'leather'},
 {id:'dornish-kaftan',sleeve:'wide',upper:'billow',lining:'#b4521e',name:'Dornish Sand Kaftan',tex:'linen',base:'#d9b77a',light:'rgba(255,245,215,.9)',dark:'rgba(120,80,30,.8)',fold:'rgba(110,70,20,.2)',
  trim:'#b4521e',trimKind:'embroidery',thread:'gold',neck:'v',under:'#f2e7cf',belt:'sash',sash:'#c4561f',hem:566},
 {id:'highgarden-kirtle',name:'Highgarden Rose Kirtle',...wool('#b2475e','rgba(255,190,200,.6)','rgba(60,10,20,.7)'),trim:'#5f1a2a',trimKind:'embroidery',thread:'gold',
  neck:'laced',chest:'lacedbodice',lace:'#f0dca0',belt:'gold',tail:true,hem:566,flare:10},
 {id:'braavosi-houppelande',sleeve:'bag',name:'Braavosi Merchant Houppelande',tex:'brocade',base:'#1f5b5a',light:'rgba(160,230,220,.8)',dark:'rgba(0,20,20,.7)',fold:'rgba(0,0,0,.28)',
  trim:'#7a5a2a',trimKind:'fur',fur:'#8a6a48',neck:'buttoned',belt:'gold',hang:[{kind:'keys',at:.78},{kind:'pouch',at:.24}],hem:566,cuffKind:'fur'},
 {id:'hogwarts-robe',sleeve:'wide',lining:'#7a1d26',name:"Hogwarts Scholar's Robe",...wool('#18171b','rgba(150,150,160,.45)','rgba(0,0,0,.85)'),trim:'#6e1a22',trimKind:'plain',
  neck:'v',under:'#ece6da',belt:null,hem:566,flare:6,cuff:.95,capelet:{base:'#1d1c21',hem:120,point:136,trim:'#7a1d26',trimKind:'plain',lining:'#7a1d26'}},
 {id:'lorien-tunic',sleeve:'trumpet',lining:'#5b6650',name:'Lothlórien Elven Tunic',...wool('#6f7d63','rgba(230,240,210,.6)','rgba(20,30,15,.7)'),trim:'#3e4a37',trimKind:'embroidery',thread:'silver',
  neck:'v',under:'#e4e4d4',belt:'leather',beltColor:'#5a4a35',hem:560,capelet:{base:'#8a9479',hem:140,point:160,lining:'#5b6650'}},
 // Open coats and robes over a garment, fur coats, a cloak and a quilted gambeson.
 {id:'skellige-fur-coat',name:'Skellige Wolf-Fur Coat',...wool('#4a3524','rgba(220,190,150,.5)','rgba(15,8,2,.8)'),trim:'#3a2a1c',trimKind:'fur',fur:'#9a9288',cuffKind:'fur',
  mantle:true,mantleFur:'#a39a8e',belt:'leather',beltColor:'#2a1a10',hang:[{kind:'knife',at:.86}],hem:560,
  coat:{open:[14,30,62],hem:630,flare:18,edge:16,trimKind:'fur',fur:'#9a9288'},
  inner:{tex:'linen',base:'#cbb48c',light:'rgba(255,248,225,.9)',dark:'rgba(90,65,35,.9)',fold:'rgba(80,55,20,.2)',trim:'#6d4c2e',trimKind:'plain',neck:'laced',lace:'#4a3020',hem:560}},
 {id:'valyrian-silk-robe',name:'Valyrian Silk Robe',tex:'velvet',base:'#1b1012',light:'rgba(255,120,110,.4)',dark:'rgba(0,0,0,.8)',fold:'rgba(0,0,0,.35)',
  trim:'#3a0d12',trimKind:'embroidery',thread:'gold',upper:'billow',sleeve:'full',cuffKind:'embroidery',belt:'sash',sash:'#a3171f',hem:566,
  coat:{open:[10,22,48],hem:650,flare:20,edge:12,trimKind:'embroidery'},
  inner:{tex:'velvet',base:'#8e1620',light:'rgba(255,140,140,.6)',dark:'rgba(40,0,5,.7)',fold:'rgba(0,0,0,.3)',trim:'#4a0a12',trimKind:'embroidery',neck:'v',under:'#e8dcc4',hem:566}},
 {id:'edoras-riding-coat',name:'Edoras Riding Coat',...wool('#2f4a2a','rgba(190,220,160,.5)','rgba(8,18,6,.8)'),trim:'#b38a2e',trimKind:'brocade',cuffKind:'brocade',
  belt:'leather',beltColor:'#4a2e1a',hang:[{kind:'pouch',at:.2}],hem:540,cloak:{base:'#1f3320',lining:'#b38a2e',hem:630,brooch:'gold',gem:'#1d5a2a'},
  coat:{open:[6,16,40],hem:600,flare:12,edge:9,trimKind:'brocade'},
  inner:{tex:'leather',base:'#6b4a2e',light:'rgba(255,220,180,.5)',dark:'rgba(15,8,2,.8)',fold:'rgba(0,0,0,.25)',trim:'#3a2616',trimKind:'leather',neck:'buttoned',hem:540}},
 {id:'riverrun-gambeson',name:'Riverrun Quilted Gambeson',tex:'linen',base:'#b7a27c',light:'rgba(255,245,220,.8)',dark:'rgba(80,60,30,.8)',fold:'rgba(70,50,20,.2)',
  trim:'#3c5a8a',trimKind:'plain',quilt:true,upper:'padded',sleeve:'quilted',cuffKind:'leather',neck:'buttoned',belt:'leather',beltColor:'#3a2414',hang:[{kind:'pouch',at:.3}],hem:520},
 // The Lord Commander's look at Castle Black: a heavy bearskin over the shoulders and upper arms, a black leather
 // jerkin with a baldric, a long black wool coat lined with fur at its edges and hem, and a black wool cloak.
 {id:'castle-black-bearskin',name:'Castle Black Bearskin',...wool('#1f1e23','rgba(150,150,165,.35)','rgba(0,0,0,.9)'),nap:true,
  trim:'#0e0c0a',trimKind:'fur',cuffKind:'leather',belt:'leather',beltColor:'#120c08',hang:[{kind:'knife',at:.84}],hem:770,
  mantle:'bearskin',mantleSplit:12,upper:'fur',
  // A long, heavy black wool coat that drags on the ground in deep folds, close round the chest, its edges and hem
  // lined with the same shaggy fur.
  coat:{open:[6,11,22],hem:772,flare:22,heavy:true,edge:16,trimKind:'fur',shaggy:true},
  // The black leather jerkin under it, long enough that the coat's opening never shows the legs.
  inner:{tex:'leather',nap:false,base:'#0c0b0b',hi:.05,light:'rgba(160,150,140,.12)',dark:'rgba(0,0,0,.9)',fold:'rgba(0,0,0,.35)',trim:'#0e0c0a',trimKind:'leather',neck:'laced',lace:'#050505',baldric:'#2b1e15',hem:768,flare:10},
  cloak:{base:'#121114',light:'rgba(140,140,150,.35)',dark:'rgba(0,0,0,.9)',lining:'#0a0a0b',hem:788,heavy:true,full:true}},
 // Armour, worn and dirty rather than polished: blackened plate, and steel over riveted leather.
 // Dragonstone Blackplate: a blackened breastplate with a dragon roundel, a spiked collar and spiked pauldrons, black
 // vambraces and hanging tassets of riveted leather.
 {id:'dragonstone-blackplate',name:'Dragonstone Blackplate',tex:'leather',grit:true,base:'#19191b',light:'rgba(200,200,210,.3)',dark:'rgba(0,0,0,.85)',fold:'rgba(0,0,0,.3)',
  trim:'#0c0c0d',trimKind:'leather',cuffKind:'none',belt:'leather',beltColor:'#0d0d0e',hem:600,flare:10,points:8,pattern:'tassets',
  armour:{breast:{base:'#27282b',light:'rgba(210,210,220,.35)',dark:'rgba(0,0,0,.85)',emblem:'dragon'},collar:{base:'#1f2023',light:'rgba(210,210,220,.3)',dark:'rgba(0,0,0,.85)',spikes:true}},
  upper:'pauldron',sleeve:'vambrace',spikes:true,lames:3,pauldronW:1.6,
  metal:{base:'#25262a',light:'rgba(210,210,220,.35)',dark:'rgba(0,0,0,.85)'},
  arms:{tex:'leather',base:'#161618',grit:true,pattern:null}},
 // Winterfell Riveted Brigandine: a steel gorget plate with two wolf heads ending in a V, over a long coat of hard
 // leather riveted in diamonds and split up the front, a quilted gambeson under it, and buckled leather bracers.
 {id:'winterfell-brigandine',name:'Winterfell Riveted Brigandine',tex:'leather',grit:true,base:'#2b2723',light:'rgba(220,200,180,.3)',dark:'rgba(0,0,0,.85)',fold:'rgba(0,0,0,.3)',
  trim:'#3a2e24',trimKind:'leather',cuffKind:'none',belt:'leather',beltColor:'#141010',hang:[{kind:'knife',at:.84}],hem:630,pattern:'diamond',
  coat:{open:[2,3,22],hem:636,flare:10,edge:6,trimKind:'leather'},
  inner:{tex:'linen',pattern:null,grit:false,quilt:true,base:'#4e3d2e',light:'rgba(220,190,150,.4)',dark:'rgba(30,18,8,.8)',fold:'rgba(0,0,0,.25)',trimKind:'plain',hem:626},
  armour:{gorget:{base:'#6a6b6c',light:'rgba(240,240,240,.5)',dark:'rgba(20,20,20,.8)',emblem:'wolfheads',v:200,rust:.35},collar:{base:'#2a2420',light:'rgba(220,200,180,.3)',dark:'rgba(0,0,0,.85)'}},
  upper:'padded',sleeve:'bracer',bracer:{base:'#2a1d14',light:'rgba(220,200,180,.3)',dark:'rgba(0,0,0,.85)'},
  arms:{tex:'linen',base:'#4e3d2e',light:'rgba(220,190,150,.4)',dark:'rgba(30,18,8,.8)',fold:'rgba(0,0,0,.25)',pattern:null,grit:false}},
 // King in the North Plate: steel pauldrons and arms, a steel gorget plate over a black breastplate embossed with two
 // wolves, and the riveted diamond coat to mid-shin with a ragged fur hem.
 {id:'king-in-the-north-plate',name:'King in the North Plate',tex:'leather',grit:true,base:'#222225',light:'rgba(210,200,190,.3)',dark:'rgba(0,0,0,.85)',fold:'rgba(0,0,0,.3)',
  trim:'#2a2522',trimKind:'leather',cuffKind:'none',belt:'leather',beltColor:'#121012',hem:650,pattern:'diamond',furRoot:'#120b07',furMid:'#33221a',furTip:'#5e4632',
  coat:{open:[2,3,16],hem:656,flare:12,edge:5,trimKind:'leather',shaggy:'hem'},
  inner:{tex:'leather',pattern:null,base:'#121113',light:'rgba(160,150,140,.12)',dark:'rgba(0,0,0,.9)',hi:.05,hem:650},
  armour:{breast:{base:'#232326',light:'rgba(210,210,220,.35)',dark:'rgba(0,0,0,.85)',emblem:'wolves'},gorget:{base:'#6f7173',light:'rgba(240,240,240,.5)',dark:'rgba(20,20,20,.8)',v:140,rust:.3}},
  upper:'pauldron',sleeve:'vambrace',lames:4,pauldronW:1.7,pauldronLen:.85,
  metal:{base:'#6b6d70',light:'rgba(240,240,240,.5)',dark:'rgba(20,20,20,.8)',rust:.3},
  arms:{tex:'metal',base:'#5f6164',light:'rgba(240,240,240,.5)',dark:'rgba(20,20,20,.8)',pattern:null,rust:.25}},
 // Knight's harness: full plate from the 15th and 16th century armourers, each with its own look.
 // Milanese Steel Harness: smooth, rounded Italian plate in bright steel, big pauldrons, a plackart over the breast,
 // couters, a fauld of lames to mid-thigh, cuisses with poleyns.
 {id:'milanese-harness',name:'Milanese Steel Harness',tex:'metal',base:'#7d8085',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',fold:'rgba(0,0,0,.25)',rust:.12,
  trim:'#5a5d62',trimKind:'plain',cuffKind:'none',belt:'leather',beltColor:'#2a1a10',hem:430,flare:6,pattern:'lames',
  armour:{breast:{base:'#878b90',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',plackart:true,rust:.12,hi:.3}},
  upper:'pauldron',sleeve:'vambrace',lames:4,pauldronW:1.85,pauldronLen:.8,couter:true,vambraceTop:.06,
  metal:{base:'#808388',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',rust:.12},arms:{tex:'metal',base:'#73767b',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',pattern:null,rust:.12},legs:{tex:'metal',base:'#7a7d82',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',pattern:null,rust:.12},poleyn:true},
 // Maximilian Fluted Plate: German plate rippled with flutes on the breast, fauld, pauldrons and vambraces.
 {id:'maximilian-fluted-plate',name:'Maximilian Fluted Plate',tex:'metal',base:'#888b8f',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',fold:'rgba(0,0,0,.25)',rust:.1,fluted:true,
  trim:'#5a5d62',trimKind:'plain',cuffKind:'none',belt:'leather',beltColor:'#1e130c',hem:430,flare:6,pattern:'lames',
  armour:{breast:{base:'#8c9094',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',fluted:true,rust:.1,hi:.3}},
  upper:'pauldron',sleeve:'vambrace',lames:4,pauldronW:1.7,pauldronLen:.78,couter:true,vambraceTop:.06,
  metal:{base:'#868a8e',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',rust:.1},arms:{tex:'metal',base:'#7b7e83',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',pattern:null,rust:.1},legs:{tex:'metal',base:'#80838a',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',pattern:null,rust:.1},poleyn:true},
 // Greenwich Gilt-Etched Plate: the Greenwich armoury's blued steel with etched and gilt bands and gilt edges.
 {id:'greenwich-etched-plate',name:'Greenwich Gilt-Etched Plate',tex:'metal',base:'#323a46',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',fold:'rgba(0,0,0,.25)',rust:.05,gilt:true,
  trim:'#b38a2e',trimKind:'plain',cuffKind:'none',belt:'leather',beltColor:'#3a1a10',hem:430,flare:6,pattern:'lames',
  armour:{breast:{base:'#38414e',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',etched:true,gilt:true,plackart:true,rust:.05,hi:.26}},
  upper:'pauldron',sleeve:'vambrace',lames:4,pauldronW:1.75,pauldronLen:.8,couter:true,vambraceTop:.06,
  metal:{base:'#353d49',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',rust:.05},arms:{tex:'metal',base:'#2f3742',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',pattern:null,rust:.05},legs:{tex:'metal',base:'#333b47',light:'rgba(255,255,255,.5)',dark:'rgba(20,20,25,.8)',pattern:null,rust:.05},poleyn:true},
 // Acre Templar: a Knight Templar of Acre in a white surcoat with the red cross, split for riding, over a mail
 // hauberk and mail chausses.
 {id:'acre-templar',name:'Acre Templar Surcoat',tex:'linen',base:'#e6e0d0',light:'rgba(255,252,240,.9)',dark:'rgba(90,80,60,.8)',fold:'rgba(70,60,40,.22)',
  trim:'#cfc6b2',trimKind:'plain',cuffKind:'none',emblem:'cross',emblemColor:'#a3171f',belt:'leather',beltColor:'#2a1a10',hem:600,flare:14,split:true,
  arms:{tex:'mail',base:'#6d7073',light:'rgba(255,255,255,.4)',dark:'rgba(0,0,0,.8)',pattern:null},
  legs:{tex:'mail',base:'#6a6d70',light:'rgba(255,255,255,.4)',dark:'rgba(0,0,0,.8)',pattern:null}},
];
export const BOOTS=[
 {id:'riding-brown',name:'Brown riding boots',base:'#5a3a22',top:.04,cuff:.14,cuffShade:.1},
 {id:'riding-black',name:'Black riding boots',base:'#24201d',top:.04,cuff:.14,cuffShade:.14},
 {id:'turnshoes',name:'Tan turnshoes',base:'#8a6238',top:.62,cuff:0,strap:true},
 // Plate for the legs: steel greaves over the shins and sabatons of overlapping lames.
 {id:'steel-sabatons',name:'Steel greaves & sabatons',metal:true,base:'#7c7f83',top:.02,cuff:0,rust:.12},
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
  // Leg armour or mail (cuisses and greaves, or chausses), in front of the hose and behind the fauld or skirt.
  // Each piece goes just behind the one before: skirt, near cuisse, near greave, far cuisse, far greave.
  ...(g.legs?[['fThigh','skirt'],['fShin','fThigh'],['bThigh','fShin'],['bShin','bThigh']]:[]).map(([p,o])=>({kind:'limb',setting:'garb',on:[v],art:a(p),src:p,overArt:a(o),place:1})),
  ...['fShoulder','fArm'].map(p=>({kind:'limb',setting:'garb',on:[v],art:a(p),src:p,over:'fShoulderTop',place:0})),
  ...['bShoulder','bArm'].map(p=>({kind:'limb',setting:'garb',on:[v],art:a(p),src:p})),
  // Styled sleeves over the garment's own fitted sleeve: on the forearm (sleeve) or the upper arm (upper).
  ...(g.sleeve?[['fSleeve','fArm','f_Arm'],['bSleeve','bArm','b_Arm']]:[]).map(([p,ref,bone])=>({kind:'prop',setting:'garb',on:[v],art:a(p),ref,parent:bone,overArt:a(ref),place:0})),
  ...(g.upper?[['fUpper','fShoulder','f_Shoulder'],['bUpper','bShoulder','b_Shoulder']]:[]).map(([p,ref,bone])=>({kind:'prop',setting:'garb',on:[v],art:a(p),ref,parent:bone,overArt:a(ref),place:0})),
  // A cloak hangs behind the whole body: just behind the far leg's hose (the far arm draws in front of that). It hangs
  // from the pelvis bone
  // because the torso's group clips anything below the torso picture.
  ...(g.cloak?[{kind:'prop',setting:'garb',on:[v],art:a('cloak'),ref:'torso',parent:'Pelvis',over:'bThighTop',place:1}]:[])];}),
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
