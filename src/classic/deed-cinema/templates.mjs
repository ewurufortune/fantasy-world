// The deed scenes' choreography (Fortune, December 2026: "not just the player raising his hand and then the explainer
// that says you did something"). Each template is a few beats of four to six seconds in all: the player and a named
// partner doing two or three real moves with props in their hands, while the camera pushes in, cuts and tilts, sparks,
// coins and foam land where the blade, the purse and the tankard actually are, and the sounds hit on those frames.
//
// A beat: {ms, you, them, cam, fx, sfx, hit, title, strip, talk, gap, fade}
//  you/them  a move id, or {move, at (ms into the beat), sword (true puts the rig's longsword in hand, false takes it)}
//  cam       {shot, on, zoom, tilt, at, dur, ease, drift}: where the camera is at the end of the move (DeedCinema.tsx)
//  fx        [{kind, t, on, ...}]: a particle burst at a point (DeedFX.tsx)
//  sfx       [[name, t]]: scene sounds (src/audio-assets.ts)
//  hit       {t, shake, flash, punch, haptic}: an impact; shake and punch are 0 to 1, flash is the white's opacity
//  title     true: the place card comes up with this beat; strip: ms when the partner's name comes up
//  talk      'you' | 'them': whose mouth moves (singing, telling a story)
//  gap       the distance between the two characters in this beat, in rig units: they step in for a toast
//  fade      {t, ms}: a dip to black for a cut in time (back from the hunt, asleep till morning)
//  set       [{prop, who, at}]: a set piece standing in the room for the whole scene (set-pieces.ts): the anvil under
//            the hammer, the pell where the sword or the arrow lands, the Gwent table between you. `at` is where its
//            anchor goes, in `who`'s rig units.
// Nothing in a scene acts on something that isn't there (Fortune, December 2026: a swimmer with no water is wrong): a
// sword only lands on a blade, a pell or a body; a hunt happens in the dip to black; the hammer has its anvil.
// Points are {who, p:[x, y]} in the rig's artboard units (1200 x 1250, origin 30% in from the left, the rig facing
// right), {mid:[a, b], dy}, {contact:{atk, hand, tip, def, at}} or {sky:true}; deed-anchors.json has where the hand,
// the sword's point and the prop are on each move's strike, block, handover and clink.
import anchors from './deed-anchors.json' with {type:'json'};

/** Story action ids (src/character.mjs actions). */
// No scene uses the rig's Greeting wave (14), Dismissive wave (8) or Large shrug (5): they flip an arm's scale, so the
// blend into them, or a cue that cuts them off, folds the arm into a stick for a tenth of a second. Hellos are a nod,
// or open arms in a tavern, a feast or a parade.
export const M={idle:1,nod:2,shrug:4,point:6,pointAt:7,wave:8,laugh:10,explain:11,sad:12,greet:14,applaud:16,facepalm:17,
 shy:18,flirt:19,plead:21,whisper:22,lookAround:23,run:30,stepTouch:32,overheadWave:34,hip:38,hips:39,fold:40,think:41,
 armsOut:42,chest:43,praise:44,bow:45,poses:48,jab:49,overhand:50,headHit:51,bodyHit:52,throw:57,cheer:58,brace:59,wobble:61,
 guard:70,slash:71,parry:72,thrust:73,raise:74,givePurse:75,giveBread:76,giveCandle:77,getPurse:78,getNotice:79,getWand:80,
 tankard:81,drumstick:82,map:83,quill:84,kneel:85,rise:86,hammer:87,flourish:88,yawn:89,lantern:90,giveNotice:91,giveWand:92,
 getBread:93,getCandle:94,longbow:95,lute:96};

const E=(move,event)=>{const e=anchors.moves[move]?.[event];if(!e)throw Error(`No ${event} anchor for move ${move}`);return e;};
/** Milliseconds into a move when its event happens. */
export const T=(move,event)=>Math.round(E(move,event).seconds*1000);
/** Points on a body at rest, in rig units. */
export const BODY={head:[322,196],face:[350,215],chest:[300,372],belly:[300,480],feet:[300,966],hand:[172,640],shoulder:[300,300]};
const at=(who,p)=>({who,p});
const on=(who,move,event,key='hand')=>({who,p:E(move,event)[key]});
const mid=(a,b,dy=0)=>({mid:[a,b],dy});
const other=who=>who==='you'?'them':'you';
const clash=(atk,atkMove,atkEvent,defMove,defEvent)=>({contact:{atk,hand:E(atkMove,atkEvent).hand,tip:E(atkMove,atkEvent).sword,def:other(atk),at:E(defMove,defEvent).hand}});
const S=T(M.slash,'strike'),B=T(M.parry,'block'),TH=T(M.thrust,'strike'),R=T(M.raise,'raised'),H=T(M.givePurse,'handover'),
 C=T(M.getPurse,'catch'),CL=T(M.tankard,'clink'),HM=T(M.hammer,'strike'),SP=T(M.flourish,'spell'),KD=T(M.kneel,'down');
/** Ground distance between the two characters (rig units) where a handover meets and tankards touch. */
export const GAP={duel:540,hand:590,toast:410,talk:470,side:360};

const cue=(v)=>v==null?undefined:typeof v==='number'?{move:v}:v;
const beat=(ms,o={})=>({ms,...o,you:cue(o.you),them:cue(o.them)});

// ---- beats every template shares ----
/** The opening: the place card, the partner's name, both of them in their first pose, a slow push. */
function opening(c,{you=M.idle,them=M.nod,ms=1050,sfx=[],cam={}}={}){
 return beat(ms,{title:true,strip:420,you,them,sfx,cam:{shot:'establish',dur:0,drift:.05,...cam}});
}
/** A purse changes hands: `from` gives, the other catches it as it arrives, coins burst out on the catch. */
function purse(from,{ms=1650}={}){
 const to=other(from);
 return beat(ms,{gap:GAP.hand,[from]:M.givePurse,[to]:{move:M.getPurse,at:H-C},
  fx:[{kind:'coins',t:H,on:on(from,M.givePurse,'handover','prop')},{kind:'glint',t:H+60,on:on(from,M.givePurse,'handover','prop')}],
  sfx:[['sfx-coins',H-20]],cam:{shot:'insert',on:on(from,M.givePurse,'handover','prop'),zoom:1.9,at:220,dur:700,ease:'decel'}});
}
/** Something else changes hands (bread, a candle, a notice, a wand). */
function handover(from,give,get,{ms=1650,sound='sfx-cloth',fx='glint'}={}){
 const to=other(from);
 return beat(ms,{gap:GAP.hand,[from]:give,[to]:{move:get,at:H-C},fx:[{kind:fx,t:H,on:on(from,give,'handover','prop')}],
  sfx:[[sound,H-40]],cam:{shot:'insert',on:on(from,give,'handover','prop'),zoom:1.85,at:200,dur:700,ease:'decel'}});
}
/** Both raise tankards and clink on the same frame: foam jumps where they touch. Then the long pull. */
function toast({ms=1900,tea=false}={}){
 const a=on('you',M.tankard,'clink','prop'),b=on('them',M.tankard,'clink','prop');
 return beat(ms,{gap:GAP.toast,you:M.tankard,them:M.tankard,fx:[{kind:tea?'steam':'foam',t:tea?0:CL,on:mid(a,b,-10)}],sfx:[['sfx-clink',CL]],
  hit:{t:CL,punch:.03},cam:{shot:'insert',on:mid(a,b,40),zoom:1.55,at:0,dur:520,ease:'decel',drift:-.08}});
}
/** The partner laughs, then you do: a cut to them. */
function laugh({ms=1150,crowd=false,them=M.laugh,you=M.laugh}={}){
 return beat(ms,{them,you:{move:you,at:180},sfx:crowd?[['sfx-cheer',250]]:[],cam:{shot:'them',dur:0,zoom:1.45,drift:.04}});
}
/** You end on a high: the low, tilted hero shot on you. */
function hero(youMove,{ms=1500,them=M.nod,themAt=300,fx=[],sfx=[],tilt=-2.2}={}){
 return beat(ms,{you:youMove,them:{move:them,at:themAt},fx,sfx,cam:{shot:'hero',dur:900,ease:'standard',tilt}});
}

// ---- the templates ----
export const TEMPLATES={
 /** Sword sparring: guard, your slash on their parry, theirs on yours, (your lunge,) your salute. */
 duel(c){
  const beats=[
   ...(c.coin==='give'?[opening(c,{you:M.nod,them:{move:M.nod,at:180},ms:850}),purse('you',{ms:1450}),
     beat(800,{gap:GAP.duel,you:{move:M.guard,sword:true},them:{move:M.guard,sword:true,at:120},sfx:[['sfx-unsheathe',30],['sfx-unsheathe',260]],cam:{shot:'two',dur:500,ease:'standard',zoom:1.08}})]
    :[opening(c,{you:{move:M.guard,sword:true},them:{move:M.guard,sword:true,at:140},ms:1250,sfx:[['sfx-unsheathe',30],['sfx-unsheathe',300]]})]),
   exchange('you',{zoom:1.5,shot:'contact',at:40,dur:420}),
   exchange('them',{zoom:1.55,shot:'reverse',dur:0,tilt:2.4}),
  ];
  if(c.rounds===3)beats.push(beat(1000,{you:M.thrust,them:{move:M.parry,at:TH-B},
   fx:[{kind:'sparks',t:TH,on:clash('you',M.thrust,'strike',M.parry,'block')},{kind:'dust',t:TH-40,on:at('you',[380,966])},{kind:'lunge',t:TH-70,who:'you'}],
   sfx:[['sfx-swing',TH-130],['sfx-clank',TH]],hit:{t:TH,shake:.4,punch:.05,flash:.14,haptic:'medium'},cam:{shot:'you',dur:0,zoom:1.45,tilt:-1.5}}));
  beats.push(hero({move:M.raise},{them:M.nod,fx:[{kind:'gleam',t:R,on:on('you',M.raise,'raised','sword')}],
   sfx:[['sfx-unsheathe',R-200],...(c.crowd?[['sfx-cheer',R+80]]:[])]}));
  return beats;
 },
 /** A tourney pass on foot: you and your opponent charge the same thrust; sparks, a big hit, they go down a step. */
 tourney(c){
  const clashAt=on('you',M.thrust,'strike','sword');
  return [
   opening(c,{you:{move:M.guard,sword:true},them:{move:M.guard,sword:true,at:120},ms:1200,sfx:[['sfx-unsheathe',40],['sfx-unsheathe',260]],cam:{drift:.07}}),
   beat(1250,{gap:GAP.duel+60,you:M.thrust,them:M.thrust,fx:[{kind:'sparks',t:TH,on:mid(clashAt,on('them',M.thrust,'strike','sword')),big:true},
     {kind:'dust',t:TH-40,on:at('you',[380,966])},{kind:'dust',t:TH-40,on:at('them',[380,966])},{kind:'ring',t:TH,on:mid(clashAt,on('them',M.thrust,'strike','sword'))}],
    sfx:[['sfx-swing',TH-140],['sfx-clank',TH],['sfx-cheer',TH+180]],hit:{t:TH,shake:.7,flash:.25,punch:.08,haptic:'heavy'},
    cam:{shot:'contact',on:mid(clashAt,on('them',M.thrust,'strike','sword')),zoom:1.6,at:0,dur:TH,ease:'accel'}}),
   beat(1000,{them:M.bodyHit,you:M.guard,fx:[{kind:'dust',t:100,on:at('them',[300,966])}],cam:{shot:'them',dur:0,zoom:1.5,tilt:2}}),
   hero({move:M.raise},{them:c.loser??M.applaud,fx:[{kind:'gleam',t:R,on:on('you',M.raise,'raised','sword')},{kind:'petals',t:200,on:{sky:true}}],
    sfx:[['sfx-applause',R]]}),
  ];
 },
 /** A pass at the quintain: your partner watches from behind you, you lunge into the arm off to the right; splinters. */
 quintain(c){
  const tip=on('you',M.thrust,'strike','sword');
  // The pell stands where the thrust ends, so the point goes into the straw.
  const pell={prop:'dummy',who:'you',at:[E(M.thrust,'strike').sword[0]-10,E(M.thrust,'strike').sword[1]]};
  return [
   {...opening(c,{you:{move:M.guard,sword:true},them:M.fold,ms:1100,sfx:[['sfx-unsheathe',60]]}),set:[pell]},
   beat(1150,{you:M.thrust,fx:[{kind:'chips',t:TH,on:tip},{kind:'dust',t:TH-40,on:at('you',[380,966])},{kind:'lunge',t:TH-70,who:'you'}],
    sfx:[['sfx-swing',TH-130],['sfx-wood',TH]],hit:{t:TH,shake:.45,punch:.05,haptic:'medium'},cam:{shot:'insert',on:tip,zoom:1.7,at:0,dur:TH,ease:'accel'}}),
   beat(1100,{you:M.slash,fx:[{kind:'trail',t:S-60,who:'you'},{kind:'chips',t:S,on:on('you',M.slash,'strike','sword')}],
    sfx:[['sfx-swing',S-170],['sfx-wood',S]],hit:{t:S,shake:.35,punch:.04},cam:{shot:'you',dur:0,zoom:1.4,tilt:-2}}),
   hero(M.guard,{them:M.applaud,themAt:0,sfx:c.crowd?[['sfx-applause',100]]:[],tilt:-1.5}),
  ];
 },
 /** Fists: a jab and a hook land, one comes back, you finish it and the crowd goes up. */
 brawl(c){
  const jab=at('them',BODY.face),body=at('you',BODY.belly);
  return [
   opening(c,{you:M.hips,them:M.explain,ms:1050}),
   beat(950,{you:M.jab,them:{move:M.headHit,at:120},fx:[{kind:'impact',t:220,on:jab}],sfx:[['sfx-punch',220]],
    hit:{t:220,shake:.45,punch:.05,haptic:'medium'},cam:{shot:'contact',on:jab,zoom:1.5,at:0,dur:200,ease:'accel'}}),
   beat(1000,{them:M.overhand,you:{move:M.bodyHit,at:280},fx:[{kind:'impact',t:400,on:body}],sfx:[['sfx-punch',400]],
    hit:{t:400,shake:.5,punch:.05,haptic:'medium'},cam:{shot:'reverse',dur:0,zoom:1.55,tilt:2.6}}),
   beat(1050,{you:M.overhand,them:{move:M.bodyHit,at:280},fx:[{kind:'impact',t:400,on:at('them',BODY.belly)},{kind:'dust',t:420,on:at('them',[300,966])}],
    sfx:[['sfx-punch',400],['sfx-cheer',560]],hit:{t:400,shake:.65,punch:.07,flash:.16,haptic:'heavy'},cam:{shot:'contact',on:at('them',BODY.chest),zoom:1.6,dur:0,tilt:-1.5}}),
   hero(M.cheer,{them:M.facepalm}),
   // The loser pays the stake into your hand.
   ...(c.coin?[purse('them',{ms:1500})]:[]),
  ];
 },
 /** Side by side against something off in the trees (wolves, a griffin, the Witch's wolves): your partner spots it, you
  * both draw and set your feet, the fight itself is the dip to black, and you come out of it with the blade up. */
 skirmish(c){
  return [
   opening(c,{you:M.lookAround,them:M.lookAround,ms:1150,cam:{drift:.06}}),
   beat(1150,{them:M.pointAt,you:{move:M.guard,sword:true,at:250},sfx:[['sfx-unsheathe',260]],fx:[{kind:'gleam',t:520,on:at('you',[560,330])}],
    cam:{shot:'them',dur:0,zoom:1.45,tilt:2}}),
   beat(1300,{them:{move:M.guard,sword:true},sfx:[['sfx-unsheathe',40]],fx:[{kind:'dust',t:120,on:at('you',[380,966])},{kind:'dust',t:200,on:at('them',[380,966])}],
    cam:{shot:'two',zoom:1.3,at:0,dur:1250,ease:'accel',tilt:-1.5,low:true},fade:{t:950,ms:700}}),
   hero({move:M.raise},{them:M.cheer,themAt:200,fx:[{kind:'gleam',t:R,on:on('you',M.raise,'raised','sword')},{kind:'dust',t:0,on:at('you',[300,966])}],
    sfx:c.crowd?[['sfx-cheer',R]]:[]}),
  ];
 },
 /** A paid job: they hand you the notice, you go and do it (one cut, a dip to black), they pay you. */
 bounty(c){
  const notice=handover('them',M.giveNotice,M.getNotice,{ms:1600});
  return [
   opening(c,{you:M.idle,them:M.explain,ms:950}),
   notice,
   // You draw and go: the job itself is the dip to black.
   beat(1250,{you:{move:M.raise,sword:true},them:M.nod,fx:[{kind:'gleam',t:R,on:on('you',M.raise,'raised','sword')}],
    sfx:[['sfx-unsheathe',R-220]],cam:{shot:'hero',dur:700,ease:'standard',tilt:-2.2},fade:{t:1000,ms:560}}),
   // The sword goes away in the dark, and your hand is already out when the purse comes.
   {...purse('them'),you:{move:M.getPurse,at:0,sword:false}},
   laugh({them:M.nod,you:M.nod,ms:900}),
  ];
 },
 /** The inn: you pay for the round (or they pour it), the clink, the laugh. */
 tavern(c){
  return [
   opening(c,{you:M.armsOut,them:M.nod}),
   ...(c.coin==='give'?[purse('you')]:c.coin==='get'?[purse('them')]:[]),
   toast({tea:c.drink==='tea'}),
   laugh({crowd:!!c.crowd}),
  ];
 },
 /** A feast: drumsticks, a toast across the table, a laugh. */
 feast(c){
  const leg=on('you',M.drumstick,'bite','prop');
  return [
   opening(c,{you:M.armsOut,them:M.laugh}),
   ...(c.coin==='give'?[purse('you')]:[]),
   beat(1650,{you:M.drumstick,them:{move:M.drumstick,at:260},cam:{shot:'insert',on:leg,zoom:1.6,at:0,dur:650,ease:'decel'},fx:[{kind:'steam',t:200,on:leg}]}),
   toast(),
   laugh({crowd:!!c.crowd,ms:1050}),
  ];
 },
 /** You hand something over (bread to the hungry, a purse for a fine, a candle), they take it and answer. */
 give(c){
  const g=c.give??'bread';
  const step=g==='purse'?purse('you'):g==='candle'?handover('you',M.giveCandle,M.getCandle,{fx:'candle',sound:'sfx-cloth'}):handover('you',M.giveBread,M.getBread);
  return [opening(c,{you:M.nod,them:c.them0??M.nod}),step,laugh({them:c.answer??M.bow,you:M.nod,crowd:!!c.crowd,ms:1250})];
 },
 /** They hand you something (a letter, a purse, bread for the road), you take it and answer. */
 receive(c){
  const g=c.get??'notice';
  const step=g==='purse'?purse('them'):g==='bread'?handover('them',M.giveBread,M.getBread):g==='candle'?handover('them',M.giveCandle,M.getCandle,{fx:'candle'}):g==='wand'?handover('them',M.giveWand,M.getWand,{fx:'magic',sound:'sfx-magic'}):handover('them',M.giveNotice,M.getNotice);
  return [opening(c,{you:M.idle,them:M.explain}),...(c.coin==='give'?[purse('you')]:[]),step,hero(c.answer??M.nod,{them:M.nod,ms:1250,tilt:-1.5})];
 },
 /** A forge: you pay, the hammer comes down twice in sparks, the blade comes up and catches the light. */
 smith(c){
  const smith=c.smith??'them',strike=on(smith,M.hammer,'strike','prop'),sparks=t=>[{kind:'sparks',t,on:strike},{kind:'embers',t:t+40,on:strike}];
  // The anvil stands under the hammer's face, a little lower than the head on the strike, for the whole scene, so the two
  // of you stand a handover apart around it.
  const anvil={prop:'anvil',who:smith,at:[E(M.hammer,'strike').prop[0]+6,E(M.hammer,'strike').prop[1]+22]};
  return [
   {...opening(c,{you:M.idle,them:M.nod,ms:950}),gap:GAP.hand,set:[anvil]},
   ...(c.coin==='give'?[purse('you')]:[]),
   beat(2000,{gap:GAP.hand,[smith]:M.hammer,[other(smith)]:M.fold,fx:[...sparks(HM),...sparks(HM+1000)],sfx:[['sfx-anvil',HM],['sfx-anvil',HM+1000]],
    hit:{t:HM,shake:.25,punch:.03},cam:{shot:'insert',on:strike,zoom:1.75,at:0,dur:600,ease:'decel',drift:.06}}),
   c.end?hero(c.end,{them:M.nod,fx:[{kind:'glint',t:400,on:at('you',BODY.chest)}]})
    :hero({move:M.raise,sword:true},{them:M.nod,fx:[{kind:'gleam',t:R,on:on('you',M.raise,'raised','sword')}],sfx:[['sfx-unsheathe',R-220]]}),
  ];
 },
 /** Before a throne or a council: you go down on one knee, they answer (a nod, a blade on your shoulder), you rise. */
 kneel(c){
  return [
   opening(c,{you:M.idle,them:c.them0??M.fold,ms:1000}),
   beat(1650,{you:M.kneel,them:c.them1??M.idle,fx:[{kind:'dust',t:KD,on:at('you',[260,966])}],sfx:[['sfx-cloth',KD-80]],
    cam:{shot:'them',zoom:1.35,at:150,dur:1100,ease:'standard',tilt:1.2,low:true}}),
   beat(1350,{them:c.answer??{move:M.nod},fx:c.answer?.sword?[{kind:'gleam',t:R,on:on('them',M.raise,'raised','sword')}]:[{kind:'glint',t:300,on:at('you',BODY.head)}],
    sfx:c.answer?.sword?[['sfx-unsheathe',80]]:[],cam:{shot:'two',dur:0,zoom:1.15}}),
   hero(M.rise,{them:c.close??M.applaud,themAt:200,ms:1300,sfx:c.crowd?[['sfx-applause',200]]:[]}),
  ];
 },
 /** You speak (to a hall, a crowd, a class): two gestures and a climax, your partner reacts. */
 speech(c){
  const last=c.flourish?beat(1500,{you:M.flourish,them:{move:M.applaud,at:900},fx:[{kind:'magic',t:SP,on:on('you',M.flourish,'spell','prop')}],sfx:[['sfx-magic',SP-120]],
    cam:{shot:'hero',dur:800,ease:'standard',tilt:-2}})
   :hero(c.climax??M.praise,{them:c.react??M.applaud,themAt:250,sfx:c.crowd?[['sfx-applause',250]]:[]});
  return [
   opening(c,{you:M.idle,them:c.listen??M.fold,ms:950}),
   beat(1350,{talk:'you',you:c.first??M.explain,them:c.write?M.quill:undefined,cam:{shot:'you',zoom:1.4,at:0,dur:650,ease:'decel'}}),
   beat(1300,{talk:'you',you:c.second??M.armsOut,cam:{shot:'ots',dur:0,zoom:1.5},sfx:c.crowd?[['sfx-cheer',600]]:[]}),
   {...last,talk:'you'},
  ];
 },
 /** They sing to their lute and you take it in (or you play and the two of you sing): the room comes up at the end.
  *  The singer plays the lute the whole way through (Fortune, December 2026: no microphones in the Realms). In a duet
  *  you play and they sing beside you. The lute is cued once, in the opening, and loops under the beats after it. */
 song(c){
  const singer=c.singer??'you',listener=other(singer),both=c.singer==='both';
  const player=both?'you':singer,other_=both?'them':listener;
  return [
   opening(c,{you:player==='you'?M.lute:M.idle,them:player==='them'?M.lute:M.nod,ms:950}),
   beat(1500,{talk:both?'both':singer,[other_]:both?M.armsOut:M.think,cam:{shot:both?'two':singer==='you'?'you':'them',zoom:1.4,at:0,dur:700,ease:'decel'}}),
   beat(1350,{talk:both?'both':singer,[other_]:both?M.chest:{move:M.stepTouch,at:200},cam:{shot:'ots',dur:0,zoom:1.45}}),
   beat(1400,{talk:both?'both':singer,[other_]:both?M.praise:M.applaud,fx:[{kind:'petals',t:150,on:{sky:true}}],sfx:[['sfx-cheer',200]],
    cam:{shot:'hero',dur:800,ease:'standard',tilt:-2,...(singer==='them'&&!both?{who:'them'}:{})}}),
  ];
 },
 /** A dance: step-touch together, hands up, and a bow to each other. */
 dance(c){
  return [
   opening(c,{you:M.nod,them:{move:M.nod,at:150},ms:900}),
   beat(1500,{you:M.stepTouch,them:{move:M.stepTouch,at:120},cam:{shot:'two',zoom:1.12,dur:900,ease:'standard',drift:.04}}),
   beat(1450,{you:M.overheadWave,them:M.overheadWave,fx:[{kind:'petals',t:100,on:{sky:true}}],sfx:[['sfx-cheer',300]],cam:{shot:'reverse',dur:0,zoom:1.4,tilt:2}}),
   beat(1300,{you:M.bow,them:{move:M.bow,at:150},cam:{shot:'two',dur:0,zoom:1.18},sfx:c.crowd?[['sfx-applause',500]]:[]}),
  ];
 },
 /** Maps and books: the map comes open between you, they point at it, you take it in. */
 lore(c){
  const map=on('you',M.map,'show','prop');
  return [
   opening(c,{you:M.idle,them:M.nod,ms:950}),
   beat(2000,{you:M.map,them:{move:c.write?M.quill:M.pointAt,at:400},sfx:[['sfx-cloth',40]],fx:[{kind:'motes',t:300,on:map}],
    cam:{shot:'insert',on:map,zoom:1.7,at:100,dur:900,ease:'decel',drift:.05}}),
   beat(1300,{them:c.write?M.quill:M.think,you:{move:M.nod,at:200},cam:{shot:'them',dur:0,zoom:1.45}}),
   beat(1050,{you:M.chest,them:M.nod,cam:{shot:'two',dur:600,ease:'standard',zoom:1.12}}),
  ];
 },
 /** The quill: you tell it and they write it down (or you write and they read over your shoulder). */
 write(c){
  const writer=c.writer??'them';
  return [
   opening(c,{you:M.idle,them:M.nod,ms:950}),
   beat(1700,{talk:other(writer),[writer]:M.quill,[other(writer)]:M.explain,sfx:[['sfx-cloth',100]],cam:{shot:'insert',on:on(writer,M.quill,'nib','prop'),zoom:1.75,at:0,dur:800,ease:'decel',drift:.05}}),
   beat(1350,{talk:other(writer),[other(writer)]:M.armsOut,[writer]:{move:M.laugh,at:500},cam:{shot:other(writer)==='you'?'you':'them',dur:0,zoom:1.45}}),
   hero(M.chest,{them:M.nod,ms:1200,tilt:-1.2}),
  ];
 },
 /** A wand: you pay, the wand comes to you, you try it and the air fills with sparks. */
 wand(c){
  return [
   opening(c,{you:M.idle,them:M.think,ms:950}),
   ...(c.coin==='give'?[purse('you',{ms:1500})]:[]),
   handover('them',M.giveWand,M.getWand,{fx:'glint',sound:'sfx-cloth'}),
   beat(1550,{you:M.flourish,them:{move:M.applaud,at:950},fx:[{kind:'magic',t:SP,on:on('you',M.flourish,'spell','prop')}],sfx:[['sfx-magic',SP-120]],
    hit:{t:SP,punch:.04,flash:.12},cam:{shot:'hero',dur:900,ease:'standard',tilt:-2.4}}),
  ];
 },
 /** Tricks for a crowd: the wand goes up, fireworks, they laugh, and (if they pay) coins. */
 tricks(c){
  return [
   opening(c,{you:M.lookAround,them:M.hips,ms:950}),
   beat(1550,{you:M.flourish,them:{move:M.laugh,at:950},fx:[{kind:'magic',t:SP,on:on('you',M.flourish,'spell','prop')},{kind:'fireworks',t:SP+150,on:{sky:true}}],
    sfx:[['sfx-magic',SP-120],['sfx-cheer',SP+250]],hit:{t:SP+150,flash:.14,punch:.03},cam:{shot:'you',zoom:1.35,at:0,dur:SP,ease:'accel'}}),
   beat(1300,{them:M.applaud,you:M.bow,cam:{shot:'two',dur:0,zoom:1.12},sfx:[['sfx-applause',200]]}),
   ...(c.coin==='get'?[purse('them',{ms:1500})]:[]),
  ];
 },
 /** Fireworks with a wizard: they throw their arms up, the sky opens, you cheer. */
 fireworks(c){
  return [
   opening(c,{you:M.idle,them:M.lookAround,ms:950}),
   beat(1500,{them:M.praise,you:{move:M.pointAt,at:400},fx:[{kind:'fireworks',t:450,on:{sky:true}},{kind:'fireworks',t:1050,on:{sky:true,dx:-260}}],
    sfx:[['sfx-magic',350],['sfx-cheer',600]],hit:{t:450,flash:.16},cam:{shot:'sky',zoom:1.25,at:0,dur:900,ease:'decel'}}),
   hero(M.cheer,{them:M.laugh,fx:[{kind:'fireworks',t:300,on:{sky:true,dx:200}}],sfx:[['sfx-cheer',250]]}),
  ];
 },
 /** Rest: a yawn and a stretch, a dip to black, morning, and your partner at the door. */
 rest(c){
  return [
   opening(c,{you:M.idle,them:c.them0??M.nod,ms:950}),
   beat(1700,{you:M.yawn,them:M.idle,fx:c.steam?[{kind:'steam',t:0,on:at('you',[240,940])},{kind:'steam',t:500,on:at('them',[240,940])},{kind:'steam',t:900,on:at('you',[420,960])}]:[],cam:{shot:'you',zoom:1.35,at:0,dur:1500,ease:'standard'},fade:{t:1150,ms:900}}),
   beat(1300,{you:M.armsOut,them:{move:M.laugh,at:200},cam:{shot:'two',dur:0,zoom:1.12},fx:c.steam?[{kind:'steam',t:0,on:at('you',[260,950])},{kind:'steam',t:300,on:at('them',[260,950])}]:[]}),
  ];
 },
 /** On watch: you stand guard with the blade, they point something out, you salute. */
 watch(c){
  // The sword stays sheathed while they hand you the bread or the candle, and comes out only for the watch itself.
  return [
   opening(c,{you:M.fold,them:M.nod,ms:1050,cam:{drift:.06}}),
   ...(c.get?[handover('them',c.get==='bread'?M.giveBread:M.giveCandle,c.get==='bread'?M.getBread:M.getCandle,{fx:c.get==='candle'?'candle':'steam'})]:[]),
   beat(1350,{them:M.pointAt,you:M.lookAround,cam:{shot:'them',dur:0,zoom:1.4,tilt:1.8}}),
   hero({move:M.raise,sword:true},{them:M.nod,fx:[{kind:'gleam',t:R,on:on('you',M.raise,'raised','sword')}],sfx:[['sfx-unsheathe',R-220]]}),
  ];
 },
 /** Learning from a master: they show you, you copy it, they nod (sword or wand, or tracks in the mud). */
 track(c){
  return [
   opening(c,{you:M.idle,them:M.pointAt,ms:1000}),
   beat(1700,{you:M.kneel,them:M.point,fx:[{kind:'dust',t:KD,on:at('you',[300,966])}],sfx:[['sfx-cloth',KD-80]],cam:{shot:'insert',on:at('you',[380,900]),zoom:1.55,at:200,dur:1000,ease:'decel'}}),
   beat(1150,{you:M.rise,them:M.nod,cam:{shot:'two',dur:0,zoom:1.12}}),
   hero(M.pointAt,{them:M.applaud,ms:1150,tilt:-1.5}),
  ];
 },
 /** An arm-wrestle at the mess table: the challenge, you both roll your shoulders and sit down to it (the cut, with the
  * thump of the arm going down), then you're up with your fist in the air and the loser buys the drink. */
 strength(c){
  return [
   opening(c,{you:M.hips,them:M.explain,ms:1050}),
   beat(1000,{you:M.armsOut,them:{move:M.pointAt,at:150},cam:{shot:'them',dur:0,zoom:1.45,tilt:1.6},fade:{t:520,ms:700}}),
   beat(1150,{you:M.cheer,them:{move:M.facepalm,at:200},sfx:[['sfx-wood',0],...(c.crowd?[['sfx-cheer',120]]:[])],hit:{t:0,shake:.55,punch:.06,haptic:'heavy'},
    fx:[{kind:'dust',t:0,on:at('you',[300,966])}],cam:{shot:'hero',dur:600,ease:'standard',tilt:-2.4}}),
   toast({ms:1700}),
  ];
 },
 /** A snowball fight: you throw, it bursts on them, one comes back, you both laugh. */
 snowball(c){
  const head=at('them',BODY.face),mine=at('you',BODY.face),REL=570;
  return [
   opening(c,{you:M.lookAround,them:M.hips,ms:950}),
   beat(1150,{you:M.throw,them:{move:M.headHit,at:REL+240-120},fx:[{kind:'throw',t:REL-40,from:at('you',[470,250]),to:head,ms:260},{kind:'snow',t:REL+240,on:head}],
    sfx:[['sfx-cloth',REL],['sfx-punch',REL+240]],hit:{t:REL+240,shake:.3},cam:{shot:'contact',on:head,zoom:1.45,at:REL-100,dur:380,ease:'decel'}}),
   beat(1150,{them:M.throw,you:{move:M.headHit,at:REL+240-120},fx:[{kind:'throw',t:REL-40,from:at('them',[470,250]),to:mine,ms:260},{kind:'snow',t:REL+240,on:mine}],
    sfx:[['sfx-cloth',REL],['sfx-punch',REL+240]],hit:{t:REL+240,shake:.35},cam:{shot:'reverse',dur:0,zoom:1.5,tilt:2}}),
   beat(1200,{you:M.laugh,them:{move:M.laugh,at:150},fx:[{kind:'flakes',t:0,on:{sky:true}}],cam:{shot:'two',dur:0,zoom:1.12}}),
  ];
 },
 /** At sea: your sea legs go, they point at the horizon, spray, and you take the wind with your arms out. */
 sail(c){
  return [
   opening(c,{you:M.wobble,them:M.pointAt,ms:1100,cam:{tilt:-1.5,drift:.04}}),
   beat(1300,{you:M.wobble,them:M.laugh,fx:[{kind:'spray',t:250,on:at('you',[420,900])}],sfx:[['sfx-splash',200]],cam:{shot:'you',dur:0,zoom:1.4,tilt:2.6}}),
   beat(1400,{you:M.armsOut,them:{move:M.nod,at:300},fx:[{kind:'spray',t:100,on:at('them',[420,900])}],cam:{shot:'hero',dur:1000,ease:'standard',tilt:-2.4}}),
  ];
 },
 /** A race, a climb, an obstacle course: your partner waits at the top; you arrive spent, then you win. */
 race(c){
  return [
   opening(c,{you:M.wobble,them:M.fold,ms:1000,cam:{tilt:-1.5}}),
   beat(1300,{you:M.brace,them:{move:M.cheer,at:300},fx:[{kind:'dust',t:150,on:at('you',[300,966])},{kind:'dust',t:600,on:at('you',[360,966])}],
    sfx:[['sfx-cheer',350]],hit:{t:150,shake:.2},cam:{shot:'you',dur:0,zoom:1.45,tilt:-2.6}}),
   hero(M.cheer,{them:M.applaud,themAt:150,sfx:[['sfx-applause',150]]}),
  ];
 },
 /** Hard ground (Mount Doom, the ash road): heat, embers, a stagger, and a stand. */
 ordeal(c){
  return [
   opening(c,{you:M.brace,them:M.lookAround,ms:1050,cam:{drift:.06}}),
   beat(1400,{you:M.sad,them:{move:M.pointAt,at:400},fx:[{kind:'embers',t:0,on:at('you',[300,700])},{kind:'embers',t:600,on:at('them',[300,700])}],
    hit:{t:200,shake:.25},cam:{shot:'you',dur:0,zoom:1.4,tilt:-2.4}}),
   hero(c.climax??M.chest,{them:M.nod,fx:[{kind:'embers',t:200,on:at('you',[300,500])}]}),
  ];
 },
 /** The horn and the charge: blades up together, a cheer, dust. */
 charge(c){
  return [
   opening(c,{you:{move:M.guard,sword:true},them:{move:M.guard,sword:true,at:120},ms:1150,sfx:[['sfx-unsheathe',40],['sfx-unsheathe',280]],cam:{drift:.07,tilt:-1}}),
   beat(1700,{you:{move:M.raise},them:{move:M.raise,at:150},fx:[{kind:'gleam',t:R,on:on('you',M.raise,'raised','sword')},{kind:'gleam',t:R+150,on:on('them',M.raise,'raised','sword')},
     {kind:'dust',t:300,on:at('you',[300,966])},{kind:'dust',t:420,on:at('them',[300,966])}],sfx:[['sfx-cheer',R]],hit:{t:R,shake:.3,punch:.04},
    cam:{shot:'two',zoom:1.3,at:0,dur:R,ease:'accel',tilt:-2,low:true}}),
   beat(1200,{you:M.cheer,them:{move:M.cheer,at:120},fx:[{kind:'dust',t:0,on:mid(at('you',[300,966]),at('them',[300,966]))}],cam:{shot:'hero',dur:700,ease:'standard',tilt:-2.4}}),
  ];
 },
 /** A parade or a stand at the final: waving to the crowd, petals, cheering. */
 parade(c){
  return [
   opening(c,{you:M.armsOut,them:{move:M.nod,at:200},ms:1050,cam:{drift:.06}}),
   beat(1400,{you:M.overheadWave,them:{move:M.applaud,at:200},fx:[{kind:'petals',t:0,on:{sky:true}}],sfx:[['sfx-cheer',100]],cam:{shot:'you',dur:0,zoom:1.4,tilt:-2}}),
   hero(M.cheer,{them:M.cheer,themAt:150,fx:[{kind:'petals',t:0,on:{sky:true,dx:-200}}],sfx:[['sfx-applause',100]]}),
  ];
 },
 /** Close and quiet (a candle in the Sept, the falls, a walk): a lean in, a laugh, a shy look. */
 tender(c){
  return [
   opening(c,{you:M.idle,them:M.idle,ms:1050,cam:{drift:.07}}),
   ...(c.give==='candle'?[handover('you',M.giveCandle,M.getCandle,{fx:'candle'})]:[]),
   beat(1400,{gap:GAP.talk-60,you:M.whisper,them:{move:M.laugh,at:500},fx:c.mist?[{kind:'spray',t:200,on:{sky:true}}]:[{kind:'motes',t:0,on:mid(at('you',BODY.head),at('them',BODY.head))}],
    cam:{shot:'two',zoom:1.3,at:0,dur:1300,ease:'standard'}}),
   beat(1300,{them:M.shy,you:{move:M.nod,at:300},fx:c.petals?[{kind:'petals',t:100,on:{sky:true}}]:[],cam:{shot:'them',dur:0,zoom:1.5}}),
  ];
 },
 /** A scare in the dark: both look round, something bangs, both jump, then laugh at yourselves. */
 scare(c){
  return [
   opening(c,{you:M.lookAround,them:M.lookAround,ms:1200,cam:{drift:.08,tilt:2}}),
   beat(900,{you:M.brace,them:M.brace,fx:[{kind:'dust',t:0,on:{sky:true}}],sfx:[['sfx-wood',0]],hit:{t:0,shake:.55,punch:.06,flash:.12,haptic:'heavy'},cam:{shot:'two',dur:0,zoom:1.35,tilt:-3}}),
   beat(1300,{you:M.laugh,them:{move:M.laugh,at:150},cam:{shot:'two',dur:700,ease:'standard',zoom:1.12}}),
  ];
 },
 /** A crown or a ribbon for someone: you kneel, they blush, the crowd throws petals. */
 crown(c){
  return [
   opening(c,{you:M.idle,them:M.shy,ms:1000}),
   beat(1650,{you:M.kneel,them:M.shy,fx:[{kind:'dust',t:KD,on:at('you',[260,966])}],cam:{shot:'them',zoom:1.35,at:150,dur:1100,ease:'standard',low:true}}),
   beat(1300,{you:M.rise,them:{move:M.applaud,at:200},fx:[{kind:'petals',t:0,on:{sky:true}}],sfx:[['sfx-cheer',100]],cam:{shot:'two',dur:0,zoom:1.15}}),
  ];
 },
 /** A creature just out of sight (Buckbeak in the paddock): they show you where, hand you its food, you go in (the dip to
  * black) and come back out laughing. */
 creature(c){
  return [
   opening(c,{you:M.idle,them:M.pointAt,ms:1000}),
   handover('them',M.giveBread,M.getBread),
   beat(1250,{you:M.lookAround,them:{move:M.hips,at:200},cam:{shot:'you',zoom:1.4,at:0,dur:900,ease:'standard'},fade:{t:850,ms:700}}),
   hero(M.laugh,{them:M.applaud,themAt:0,fx:[{kind:'motes',t:0,on:at('you',BODY.chest)}]}),
  ];
 },
 /** A fitting: you pay, they work on it, you turn this way and that in it. */
 fitting(c){
  return [
   opening(c,{you:M.idle,them:M.nod,ms:950}),
   ...(c.coin==='give'?[purse('you',{ms:1500})]:[]),
   beat(1500,{them:M.quill,you:M.chest,sfx:[['sfx-cloth',200],['sfx-cloth',900]],cam:{shot:'them',zoom:1.4,at:0,dur:700,ease:'decel'}}),
   hero(M.poses,{them:M.applaud,themAt:500,fx:[{kind:'glint',t:500,on:at('you',BODY.chest)},{kind:'glint',t:900,on:at('you',BODY.shoulder)}]}),
  ];
 },
 /** A beacon: they hand you the flame, you hold it up, the sky catches. */
 beacon(c){
  return [
   opening(c,{you:M.idle,them:M.pointAt,ms:950,cam:{drift:.07}}),
   handover('them',M.giveCandle,M.getCandle,{fx:'candle'}),
   beat(1500,{you:M.praise,them:{move:M.cheer,at:250},fx:[{kind:'embers',t:100,on:{sky:true}},{kind:'fireworks',t:450,on:{sky:true,dx:-240},warm:true}],
    sfx:[['sfx-cheer',400]],hit:{t:450,flash:.14,shake:.2},cam:{shot:'sky',zoom:1.2,at:0,dur:900,ease:'decel'}}),
  ];
 },
 /** Archery: your teacher watches from behind, you draw to the cheek and loose, the camera follows the arrow out. */
 archery(c){
  const LO=T(M.longbow,'loose'),DR=T(M.longbow,'draw'),tip=on('you',M.longbow,'draw','prop');
  // The butt: a straw pell six hundred rig units downrange (close enough that the room's picture holds the archer, the
  // flight and the target in one shot), its sack at chest height, where the arrow ends up.
  const sack=[E(M.longbow,'draw').prop[0]+620,404],butt={prop:'dummy',who:'you',at:sack},hitAt=at('you',[sack[0]-40,sack[1]-12]);
  return [
   {...opening(c,{you:M.idle,them:M.fold,ms:950}),set:[butt]},
   beat(LO,{you:M.longbow,sfx:[['sfx-cloth',120]],cam:{shot:'insert',on:tip,zoom:1.75,at:150,dur:DR,ease:'decel',drift:.04}}),
   // Wide for the flight, so the arrow crosses the frame from the bow to the straw...
   beat(320,{fx:[{kind:'arrow',t:0,from:tip,to:hitAt,ms:300}],sfx:[['sfx-swing',0]],cam:{shot:'insert',on:mid(tip,hitAt),zoom:1.1,dur:240,ease:'decel',drift:0}}),
   // ...then in on the hit.
   beat(1000,{fx:[{kind:'chips',t:0,on:hitAt}],sfx:[['sfx-wood',0]],hit:{t:0,shake:.15,punch:.03},cam:{shot:'insert',on:hitAt,zoom:1.6,dur:320,ease:'decel'}}),
   beat(1300,{you:M.nod,them:M.applaud,cam:{shot:'two',dur:0,zoom:1.15}}),
  ];
 },
 /** A table game: both think, you play your card, they put a hand over their face. */
 game(c){
  // The Gwent table between you, its top at the height of your hands.
  const table={prop:'table',who:'you',at:[240+GAP.talk/2,575]};
  return [
   {...opening(c,{you:M.think,them:M.think,ms:1000}),set:[table]},
   beat(1300,{you:M.pointAt,them:{move:M.think,at:0},sfx:[['sfx-cloth',300]],fx:[{kind:'glint',t:350,on:at('you',[240+GAP.talk/2,560])}],cam:{shot:'insert',on:mid(at('you',[460,520]),at('them',[460,520])),zoom:1.6,at:0,dur:600,ease:'decel'}}),
   beat(1200,{them:M.facepalm,you:{move:M.laugh,at:300},cam:{shot:'them',dur:0,zoom:1.45}}),
  ];
 },
};
/** Every template takes the casting entry and returns its beats. */
export function exchange(atk,cam){
 const def=other(atk);
 return beat(1150,{gap:GAP.duel,[atk]:M.slash,[def]:{move:M.parry,at:S-B},
  fx:[{kind:'trail',t:S-60,who:atk},{kind:'sparks',t:S,on:clash(atk,M.slash,'strike',M.parry,'block')},{kind:'ring',t:S,on:clash(atk,M.slash,'strike',M.parry,'block')}],
  sfx:[['sfx-swing',S-170],['sfx-clank',S]],hit:{t:S,shake:.5,flash:.18,punch:.06,haptic:'medium'},
  cam:{on:clash(atk,M.slash,'strike',M.parry,'block'),ease:'decel',...cam}});
}
