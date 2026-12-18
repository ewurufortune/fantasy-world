// The fifth batch of generated story moves: the deed moves for Fantasy World's cinematic action scenes (story actions
// 70 to 90, src/classic/deed-cinema). Each move is a function of the frame (60 fps) returning a pose, solved by
// scene-kit.mjs (IK for the hands and planted feet) and keyed by apply-deeds.mjs. Angles are radians (positive turns
// clockwise on screen), positions artboard units. The rig faces right; arm A is the near (front) arm, the sword arm.
//
// How the motion is written, so it never looks jagged (docs/deed-cinema.md has the references):
//  · Every channel is a Catmull-Rom curve through a few keys (scene-kit `curve`), sampled every 2 frames, so there are
//    no corners in the motion and arcs stay arcs.
//  · Strikes have anticipation (a wind-up that hangs for a few frames), a fast strike (6 to 8 frames), a follow-through
//    that overshoots, and a slow settle. Timing, not distance, sells the weight.
//  · Body parts don't arrive together: the hips lead, the torso follows two frames later, the head last.
//  · Moves that the scenes chain start and end on the same pose (the sword guard, or standing), and the chained ones
//    hold their last frame instead of snapping back to idle, so one beat flows into the next.
import {FRONT,B_FRONT,TAU,curve,wave,smooth,clamp,lerp} from './scene-kit.mjs';

// ---------------------------------------------------------------- props ----------------------------------------------
// Props held in the front hand (bone 4046), drawn under the hand's picture (4155) so the fingers close over them,
// hidden unless a move shows them.
// A prop is a Node with shapes; each shape is rectangles [x,y,w,h,r] and ellipses {e:[x,y,w,h]}, with a fill and an
// optional outline, and an optional transform of its own (at:[x,y,rot]). Ids are counted from the end of the artboard.
const C=hex=>(0xFF000000|parseInt(hex,16))>>>0;
const HAND=4046,HAND_IMAGE=4155,FAR_HAND_IMAGE=7426;
// handFlip mirrors the front hand (its bone's scaleY). Every Story animation keys it, so whatever plays next puts the
// hand back; Applause turns the near palm in to meet the far one (Fortune, December 2026), and the blend into it reads
// as the hand turning over. The sword moves never mirror it: the blade would come out of the fist on the wrong side.
export const DEED_PROPS=[];export const DEED_CH={handFlip:[HAND,17]};
export const DEED_KEY_OTHERS=[{id:HAND,key:17,value:name=>name==='Story - Applause'?-1:1}];export const DEED_HIDDEN=[];
function prop(channel,name,[x,y,rot,scale],shapes,{under=HAND_IMAGE}={}){
  const at=DEED_PROPS.length,ref=i=>'@'+i,push=o=>{DEED_PROPS.push(o);return DEED_PROPS.length-1;};
  push({type:'Node',props:[[4,name],[5,HAND],[13,x],[14,y],[15,rot],[16,scale],[17,scale],[18,0]]});
  const rules=push({type:'DrawRules',props:[[5,ref(at)],[121,ref(DEED_PROPS.length+1)]]});push({type:'DrawTarget',props:[[5,ref(rules)],[119,under],[120,1]]});
  // Rive paints earlier siblings on top, so the shapes go in reverse: the first one listed is painted first.
  for(const sh of [...shapes].reverse()){
    const t=sh.at||[0,0,0];
    const s=push({type:'Shape',props:[[4,name+' '+sh.name],[5,ref(at)],[13,t[0]],[14,t[1]],[15,t[2]]]});
    for(const g of sh.parts)push(g.e?{type:'Ellipse',props:[[5,ref(s)],[13,g.e[0]],[14,g.e[1]],[20,g.e[2]],[21,g.e[3]]]}
      :{type:'Rectangle',props:[[5,ref(s)],[13,g[0]],[14,g[1]],[20,g[2]],[21,g[3]],[31,g[4]??0]]});
    const fl=push({type:'Fill',props:[[5,ref(s)]]});push({type:'SolidColor',props:[[5,ref(fl)],[37,C(sh.fill)]]});
    if(sh.line){const st=push({type:'Stroke',props:[[5,ref(s)],[47,sh.line[1]]]});push({type:'SolidColor',props:[[5,ref(st)],[37,C(sh.line[0])]]});}}
  DEED_CH[channel]=[ref(at),18];DEED_CH[channel+'Rot']=[ref(at),15];DEED_HIDDEN.push([at,18,0]);
  return {node:at,rot};}

// In each prop's own space +y is "down" and the prop is drawn upright when the node's world angle is 0; the node's
// rotation is minus the hand angle the prop is designed to be held at.
// A leather coin purse, cinched at the neck, gold showing at the top. Upright when the hand points 1.7 (into the pouch)
// is not needed: it hangs from the fingers, so it is drawn for the offering hand (-0.15).
export const PURSE=prop('purse','Coin purse',[72,20,0.15,1.15],[
  {name:'bag',parts:[{e:[0,10,46,40]},[0,-6,30,16,7]],fill:'7A4A24',line:['3E2410',2]},
  {name:'tie',parts:[[0,-12,34,6,3]],fill:'C9A24A'},
  {name:'coins',parts:[{e:[-6,-18,12,8]},{e:[5,-19,12,8]}],fill:'F2C94C',line:['9C7414',1.2]},
  {name:'glint',parts:[{e:[-12,6,6,10]}],fill:'A36A38'}]);
// A round loaf of brown bread with two score marks, for Flea Bottom.
export const BREAD=prop('bread','Loaf of bread',[86,4,0.15,1.2],[
  {name:'loaf',parts:[{e:[0,0,58,36]}],fill:'C17A35',line:['6E3E14',2]},
  {name:'crust',parts:[{e:[0,-6,46,18]}],fill:'D8964A'},
  {name:'scores',parts:[[-10,-6,4,14,2],[6,-6,4,14,2]],fill:'8A4E1C'}]);
// A beeswax candle with a lit flame, upright when the hand points -1.2.
export const CANDLE=prop('candle','Candle',[60,-2,1.2,1.15],[
  {name:'holder',parts:[{e:[0,16,40,10]}],fill:'B08A3E',line:['6B5220',1.5]},
  {name:'wax',parts:[[0,-10,16,48,3]],fill:'F3E7C4',line:['B8A57A',1.5]},
  {name:'wick',parts:[[0,-36,2,6]],fill:'2B2118'},
  {name:'flame',parts:[{e:[0,-46,12,22]}],fill:'FFB43C'},
  {name:'core',parts:[{e:[0,-43,5,10]}],fill:'FFF4C2'}]);
// A bounty notice: a torn sheet of parchment with a wax seal, held flat, upright when the hand points -0.6.
export const NOTICE=prop('notice','Bounty notice',[70,-6,0.6,1.1],[
  {name:'sheet',parts:[[0,-10,54,68,2]],fill:'EADBB0',line:['8C7448',1.5]},
  {name:'lines',parts:[[0,-30,36,4],[0,-20,40,3],[0,-12,40,3],[-4,-4,32,3],[0,6,40,3]],fill:'5A4630'},
  {name:'seal',parts:[{e:[14,16,14,14]}],fill:'9E2B1E'}]);
// Ollivanders' wand: dark wood with a carved handle, along the hand (pointing where the fingers point).
export const WAND=prop('wand','Wand',[56,0,0.12,1.2],[
  {name:'shaft',parts:[[34,0,70,5,2.5]],fill:'5B3A22'},
  {name:'handle',parts:[[0,0,26,9,4]],fill:'3A2414',line:['1E120A',1]},
  {name:'tip',parts:[{e:[70,0,6,6]}],fill:'F6E7C1'}]);
// A pewter tankard of ale with a foaming head and a handle, upright when the hand points -1.2.
export const TANKARD=prop('tankard','Tankard',[58,4,1.2,1.18],[
  {name:'handle',parts:[[-22,0,14,30,6]],fill:'6F767C',line:['3D4246',2]},
  {name:'body',parts:[[2,4,38,50,5]],fill:'9AA2A8',line:['4D5459',2]},
  {name:'bands',parts:[[2,-12,38,4],[2,20,38,4]],fill:'6F767C'},
  {name:'foam',parts:[{e:[-8,-22,16,12]},{e:[4,-24,18,14]},{e:[15,-21,14,11]}],fill:'FFF8E6'},
  {name:'ale',parts:[[2,-18,34,6]],fill:'C98A2C'}]);
// A roasted drumstick (no burgers in the Realms), level when the hand points -0.85, like the scene move's snack.
export const DRUMSTICK=prop('drumstick','Drumstick',[80,-6,0.85,1.3],[
  {name:'bone',parts:[[-26,0,26,7,3.5],{e:[-40,-3,10,10]},{e:[-40,4,10,10]}],fill:'F4EAD5',line:['A89A80',1]},
  {name:'meat',parts:[{e:[4,0,46,30]}],fill:'A4561F',line:['5E2C0C',1.5]},
  {name:'skin',parts:[{e:[10,-6,26,10]}],fill:'C8772E'}]);
// An open map of the roads, held level in front with both hands (the far hand holds the other edge).
export const MAP=prop('map','Open map',[96,-30,0.6,1.15],[
  {name:'sheet',parts:[[0,0,118,78,2]],fill:'E8D6A6',line:['8C7448',1.5]},
  {name:'rolls',parts:[[-58,0,8,82,4],[58,0,8,82,4]],fill:'C4A86E',line:['7A6236',1]},
  {name:'land',parts:[{e:[-16,-6,52,34]},{e:[26,14,34,22]}],fill:'B9C48A'},
  {name:'roads',parts:[[-24,2,40,3],[4,-6,3,30],[14,12,36,3]],fill:'7A3A22'},
  {name:'marks',parts:[{e:[-38,4,7,7]},{e:[36,12,7,7]}],fill:'B0281C'}]);
// A goose-feather quill, along the hand, nib down.
export const QUILL=prop('quill','Quill',[44,-2,-0.35,1.25],[
  {name:'vane',parts:[{e:[34,-2,58,13]}],fill:'F6F1E6',line:['B9B0A0',1]},
  {name:'shaft',parts:[[20,0,70,2.5]],fill:'D9CFBF'},
  {name:'nib',parts:[[-14,0,10,3,1.5]],fill:'2A2018'}]);
// A smith's hammer: ash handle along the hand, the iron head across its end.
export const HAMMER=prop('hammer','Smith hammer',[38,0,0,1.2],[
  {name:'handle',parts:[[30,0,74,9,4]],fill:'8A5A2E',line:['4A2E14',1.2]},
  {name:'head',parts:[[66,0,20,40,3]],fill:'4D5257',line:['25282B',1.5]},
  {name:'face',parts:[[66,-18,22,6,1]],fill:'8A9096'}]);
// A hand lantern hanging from the fingers, upright when the hand points -0.55 (held out at shoulder height).
export const LANTERN=prop('lantern','Lantern',[60,6,0.55,1.15],[
  {name:'ring',parts:[{e:[0,-34,14,14]}],fill:'3A3530',line:['1E1A16',2]},
  {name:'cap',parts:[[0,-22,30,10,3]],fill:'4A443D'},
  {name:'glass',parts:[[0,2,26,36,4]],fill:'FFC860',line:['4A443D',3]},
  {name:'flame',parts:[{e:[0,4,9,16]}],fill:'FFF2C2'},
  {name:'base',parts:[[0,24,32,8,3]],fill:'4A443D'}]);

// A longbow for the archery lessons, held in the near hand with the hand pointing at the target (angle 0): the limbs
// curve back toward you, tips at ±195. The string has three pictures (at rest, half drawn and fully drawn with the arrow
// on it), each its own prop, so the move shows the one that matches where the drawing hand is.
const LIMB='7A4E26',LIMB_LINE='3E2410',STRING='EFE6D0',SHAFT='E2BE84',HEAD='C9CED3',FLETCH='D8402E';
const strings=(apex)=>{const dx=apex+40,len=Math.hypot(dx,195),a=Math.atan2(-dx,195);
  return [{name:'string',parts:[[0,0,2.5,len]],fill:STRING,at:[(apex-40)/2,-97.5,a]},{name:'string low',parts:[[0,0,2.5,len]],fill:STRING,at:[(apex-40)/2,97.5,-a]},
   {name:'shaft',parts:[[(apex+48)/2,0,48-apex,5,2]],fill:SHAFT,line:['6E4A22',1]},{name:'head',parts:[[0,0,14,14,1]],fill:HEAD,line:['4D5459',1],at:[52,0,0.785]},
   {name:'fletching',parts:[[apex+18,-6,28,7,3],[apex+18,6,28,7,3]],fill:FLETCH}];};
export const BOW=prop('bow','Longbow',[40,0,0,1.15],[
  {name:'upper limb',parts:[[0,0,9,91,4]],fill:LIMB,line:[LIMB_LINE,1.2],at:[-6,-45,-0.133]},
  {name:'upper tip',parts:[[0,0,8,109,4]],fill:LIMB,line:[LIMB_LINE,1.2],at:[-26,-142,-0.26]},
  {name:'lower limb',parts:[[0,0,9,91,4]],fill:LIMB,line:[LIMB_LINE,1.2],at:[-6,45,0.133]},
  {name:'lower tip',parts:[[0,0,8,109,4]],fill:LIMB,line:[LIMB_LINE,1.2],at:[-26,142,0.26]},
  {name:'nocks',parts:[{e:[-40,-195,9,9]},{e:[-40,195,9,9]}],fill:'2B1A0E'},
  {name:'grip',parts:[[0,0,15,42,4]],fill:'3A2414',line:['1E120A',1]}]);
export const BOW_REST=prop('bowRest','Bowstring',[40,0,0,1.15],[{name:'string',parts:[[-40,0,2.5,390]],fill:STRING}]);
export const BOW_HALF=prop('bowHalf','Bowstring half drawn',[40,0,0,1.15],strings(-120));
export const BOW_FULL=prop('bowFull','Bowstring drawn',[40,0,0,1.15],strings(-200));
// A lute for the songs in the Hall of Fire, the Green Dragon and the Chameleon (Fortune, December 2026: a microphone
// doesn't belong in the Realms). The near hand closes round the neck the way it closes round the sword's grip (the
// bare fist, heldProp 4, src/character.mjs FIST_MOVES), the neck crossing the fist at the sword's angle, and the
// pear-shaped body rests against your belly, where the far hand plucks the strings over the rosette. LUTE_AXIS is the
// world angle from the neck to the body when the hand is at LUTE_HAND; everything is laid out along that axis, with the
// grip at 0, the bent-back pegbox before it and the body after it.
export const LUTE_HAND=-1.318,LUTE_AXIS=0.573;
const LUTE_RIB='7A4A22',LUTE_RIB_LINE='3A2210',LUTE_TOP='E2C287',LUTE_NECK='5A3A1E',LUTE_BOARD='2B1A0E',LUTE_STRING='F4ECD8';
const along=(d,side=0,turn=0)=>[d*Math.cos(LUTE_AXIS)-side*Math.sin(LUTE_AXIS),d*Math.sin(LUTE_AXIS)+side*Math.cos(LUTE_AXIS),LUTE_AXIS+turn];
const LUTE_BODY=172;// from the grip to the middle of the body
export const LUTE=prop('lute','Lute',[41,-2,-LUTE_HAND,1.12],[
  // The pegbox, bent back from the nut, with its pegs.
  {name:'pegbox',parts:[[0,0,58,15,3]],fill:LUTE_NECK,line:[LUTE_RIB_LINE,1.5],at:along(-42,-8,-0.32)},
  {name:'pegs',parts:[[-18,-11,5,9,2],[-4,-11,5,9,2],[10,-11,5,9,2],[-11,11,5,9,2],[3,11,5,9,2],[17,11,5,9,2]],fill:'C9A46A',at:along(-42,-8,-0.32)},
  {name:'nut',parts:[[0,0,5,17,1]],fill:'F1E4C4',at:along(-17)},
  // The neck and its dark fingerboard, running into the body.
  {name:'neck',parts:[[0,0,118,18,4]],fill:LUTE_NECK,line:[LUTE_RIB_LINE,1.5],at:along(42)},
  {name:'fingerboard',parts:[[0,0,112,11,2]],fill:LUTE_BOARD,at:along(42)},
  {name:'frets',parts:[[-36,0,2,11],[-16,0,2,11],[2,0,2,11],[18,0,2,11],[32,0,2,11]],fill:'8C7A5A',at:along(42)},
  // The bowl: the pear of the body, its ribs showing at the edge, the spruce soundboard on top.
  // (Each ellipse of a shape is outlined on its own, so the dark rim is a slightly larger copy of the pear underneath.)
  {name:'rim',parts:[{e:[0,0,182,138]},{e:[-60,0,102,90]}],fill:LUTE_RIB_LINE,at:along(LUTE_BODY)},
  {name:'bowl',parts:[{e:[0,0,176,132]},{e:[-60,0,96,84]}],fill:LUTE_RIB,at:along(LUTE_BODY)},
  {name:'soundboard',parts:[{e:[4,0,160,116]},{e:[-56,0,84,72]}],fill:LUTE_TOP,at:along(LUTE_BODY)},
  {name:'rosette',parts:[{e:[-34,0,36,36]}],fill:'3A2414',line:['A8834C',2.5],at:along(LUTE_BODY)},
  {name:'rosette carving',parts:[{e:[-34,0,18,18]}],fill:'8A6236',at:along(LUTE_BODY)},
  {name:'bridge',parts:[[48,0,9,46,2]],fill:LUTE_BOARD,at:along(LUTE_BODY)},
  // Six courses of gut strings from the nut to the bridge.
  {name:'strings',parts:[[0,-4.5,262,1.6],[0,-1.5,262,1.6],[0,1.5,262,1.6],[0,4.5,262,1.6]],fill:LUTE_STRING,at:along(89)}],{under:FAR_HAND_IMAGE});
// The rig's own longsword (node 4111, shown by heldWeapon 2) draws under the hand too, so the fingers close over its grip.
const SWORD_NODE=4111;
{const rules=DEED_PROPS.length;
  DEED_PROPS.push({type:'DrawRules',props:[[5,SWORD_NODE],[121,'@'+(rules+1)]]},{type:'DrawTarget',props:[[5,'@'+rules],[119,HAND_IMAGE],[120,1]]});}
// And it is held the way a sword is held: the grip runs across the closed fist (src/character.mjs SWORD_FIST), through
// the gap between the thumb and the curled fingers, the blade out past the thumb and the pommel out under the little
// finger. The rig had it lying along the hand, so the blade came straight out of the knuckles (Fortune, December 2026).
// GRIP is the blade's angle to the hand bone, the way the rig's own microphone crosses the same fist; GRIP_AT is where
// the middle of the grip sits in the hand, with the guard just clear of the thumb. The sword never moves in the hand,
// so every move points the blade by turning the wrist (wristABend), never further than a real wrist turns.
export const SWORD_GRIP={angle:-1.25,at:[41,-2]};
export const DEED_SETUP=[{id:SWORD_NODE,props:{13:SWORD_GRIP.at[0],14:SWORD_GRIP.at[1],15:SWORD_GRIP.angle}}];

// ---------------------------------------------------------------- motion ---------------------------------------------
// Rest (Story - Reset) values, so poses read as offsets from standing.
const R0={pelvis:-1.592,torso:-0.018,neck:0.046,head:-0.029,aU:-2.821,aF:-0.246,aH:-0.187,bU:3.026,bF:-0.070,bH:0.209};
// Where the wrists hang at rest (artboard), and the hands' resting world angles.
const WA0=[159.6,586.9],WB0=[442.0,571.4],HA0=1.419,HB0=1.555;
const K=keys=>curve(keys);
const loopK=(dur,keys)=>curve(keys,dur);
// A [frame,[x,y]] key list as two curves.
function path(keys,dur=0){const x=curve(keys.map(([f,p])=>[f,p[0]]),dur),y=curve(keys.map(([f,p])=>[f,p[1]]),dur);return f=>[x(f),y(f)];}
const step=(f,list)=>{let v=list[0][1];for(const [k,x] of list)if(f>=k)v=x;return v;};
// The far hand swings a little while the near one works, so the body never freezes.
const sway=(f,dur,amp=6,phase=0)=>[WB0[0]+amp*wave(f,dur,1,phase),WB0[1]-amp*0.4*wave(f,dur,1,phase+0.25)];

// ---- the sword (the rig's own, heldWeapon 2, set by the scene) ----
// The blade crosses the fist (SWORD_GRIP), so it points the way the forearm does, turned forward by the grip and by the
// wrist. The moves place the wrist and bend it (wristABend: radians from the way the hand hangs at rest, up to about
// 0.75 towards the little finger, which tips the point forward and down), and the blade follows.
// Guard: feet apart, knees soft, the sword hand in front of the belly, the blade up and forward. Every sword move
// starts and ends here.
const GUARD={w:[300,455],bend:0.5,torso:0.02,drop:20,hipX:0,neck:0.0,head:-0.03,feet:{a:[26,0],b:[-26,0]},wb:[462,574],hb:1.45};
function guardPose(extra={}){return {wristA:GUARD.w,wristABend:GUARD.bend,bendA:-1,aDraw:FRONT,torso:GUARD.torso,drop:GUARD.drop,hipX:GUARD.hipX,
  neck:GUARD.neck,head:GUARD.head,feet:GUARD.feet,wristB:GUARD.wb,handB:GUARD.hb,bendB:1,face:'intense',mouth:'closed',...extra};}

// 70 Sword guard (loop 1.6 s): breathing in the stance, the blade's point drawing a small circle.
const GUARD_DUR=96;
function swordGuard(f){
  const b=wave(f,GUARD_DUR,1),c=wave(f,GUARD_DUR,1,0.25);
  return guardPose({wristA:[GUARD.w[0]+4*c,GUARD.w[1]+3*b],wristABend:GUARD.bend+0.05*c,drop:GUARD.drop+3*(b*0.5+0.5),
    torso:GUARD.torso+0.012*b,neck:GUARD.neck+0.01*c,wristB:[GUARD.wb[0]+3*c,GUARD.wb[1]+2*b]});
}
// 71 Sword slash (1.2 s, holds the guard): wind up, the fist by your ear and the blade laid back over your shoulder,
// hang there, then the arm whips over the top and the blade comes down on them on frame 31, overshoot, settle, back to
// guard.
const SLASH_DUR=72;
const slW=path([[0,GUARD.w],[8,[288,438]],[20,[226,206]],[25,[220,192]],[28,[336,232]],[31,[462,506]],[34,[460,544]],[39,[452,554]],[47,[432,536]],[60,[350,480]],[72,GUARD.w]]);
const slBend=K([[0,GUARD.bend],[8,0.35],[20,0.7],[25,0.74],[28,0.75],[31,0.75],[34,0.72],[39,0.66],[47,0.6],[60,0.52],[72,GUARD.bend]]);
const slTorso=K([[0,GUARD.torso],[10,0.0],[22,-0.1],[26,-0.1],[31,0.12],[36,0.18],[48,0.12],[72,GUARD.torso]]);
const slHip=K([[0,0],[18,-12],[26,-12],[30,8],[34,22],[46,18],[72,0]]);
const slDrop=K([[0,GUARD.drop],[20,15],[26,15],[32,28],[38,31],[50,26],[72,GUARD.drop]]);
const slNeck=K([[0,0],[20,-0.06],[27,-0.05],[34,0.08],[44,0.06],[72,0]]);
const slB=path([[0,GUARD.wb],[22,[472,520]],[33,[506,500]],[40,[498,516]],[72,GUARD.wb]]);
function swordSlash(f){
  return guardPose({wristA:slW(f),wristABend:slBend(f),torso:slTorso(f),hipX:slHip(f),drop:slDrop(f),neck:slNeck(f),head:-0.03+0.4*(slNeck(f)),
    wristB:slB(f),handB:1.0,mouth:step(f,[[0,'closed'],[27,'open'],[42,'closed']])});
}
// 72 Sword parry (0.9 s, holds the guard): blade up across the body, the blow lands on frame 10 and knocks you back
// a step's worth, then you come forward into guard.
const PARRY_DUR=54;
const paW=path([[0,GUARD.w],[7,[402,392]],[10,[398,394]],[13,[384,404]],[18,[376,410]],[30,[356,420]],[54,GUARD.w]]);
const paBend=K([[0,GUARD.bend],[7,0.68],[10,0.7],[13,0.66],[20,0.64],[32,0.6],[54,GUARD.bend]]);
const paTorso=K([[0,GUARD.torso],[8,0.0],[12,-0.08],[17,-0.11],[28,-0.04],[54,GUARD.torso]]);
const paHip=K([[0,0],[9,0],[13,-12],[18,-18],[30,-8],[54,0]]);
const paDrop=K([[0,GUARD.drop],[8,24],[14,28],[20,27],[54,GUARD.drop]]);
const paNeck=K([[0,0],[10,-0.02],[14,-0.08],[22,-0.05],[54,0]]);
function swordParry(f){
  return guardPose({wristA:paW(f),wristABend:paBend(f),torso:paTorso(f),hipX:paHip(f),drop:paDrop(f),neck:paNeck(f),head:-0.03+paNeck(f)*0.6,
    wristB:[GUARD.wb[0]-6*smooth(clamp((f-8)/8))*(1-smooth(clamp((f-20)/30))),GUARD.wb[1]-10*smooth(clamp((f-8)/8))*(1-smooth(clamp((f-20)/30)))],
    mouth:step(f,[[0,'closed'],[10,'small'],[20,'closed']])});
}
// 73 Sword thrust (1.1 s, holds the guard): draw the fist back to the hip, the point up at them, then lunge, the front
// foot stepping out, the arm driving forward and down so the point goes in at their chest on frame 22; hold, recover.
const THRUST_DUR=66;
const thW=path([[0,GUARD.w],[12,[244,488]],[15,[238,490]],[22,[498,508]],[30,[508,510]],[42,[440,488]],[66,GUARD.w]]);
const thBend=K([[0,GUARD.bend],[12,0.7],[15,0.72],[22,0.75],[30,0.75],[44,0.64],[66,GUARD.bend]]);
const thHip=K([[0,0],[12,-14],[15,-14],[22,38],[30,40],[46,12],[66,0]]);
const thDrop=K([[0,GUARD.drop],[12,22],[22,34],[30,36],[48,24],[66,GUARD.drop]]);
const thTorso=K([[0,GUARD.torso],[12,-0.06],[16,-0.06],[22,0.14],[30,0.15],[46,0.06],[66,GUARD.torso]]);
const thFoot=K([[0,26],[15,26],[22,90],[32,90],[44,62],[60,26],[66,26]]);
const thFootY=K([[0,0],[15,0],[18,-10],[22,0],[44,0],[52,-6],[60,0],[66,0]]);
function swordThrust(f){
  return guardPose({wristA:thW(f),wristABend:thBend(f),hipX:thHip(f),drop:thDrop(f),torso:thTorso(f),feet:{a:[thFoot(f),thFootY(f)],b:GUARD.feet.b},
    neck:0.04*smooth(clamp((f-15)/8)),wristB:path([[0,GUARD.wb],[14,[470,500]],[22,[520,470]],[34,[512,478]],[66,GUARD.wb]])(f),
    mouth:step(f,[[0,'closed'],[19,'open'],[32,'closed']])});
}
// 74 Raise the sword (1.8 s, ends standing): the blade drops to your side, then the straight arm sweeps out past your
// shoulder and up (never across your face, never at the person in front of you) to hold the sword at the sky, chest
// out, a beat to be seen; the arm sweeps back down the same way and the point comes to rest by your foot. The arm
// stays straight (out of reach) through the whole sweep, so the elbow never pokes out, and the elbow side only switches
// on those straight frames. With the grip across the fist, the arm stands a little in front of straight up (clear of
// your face) and the wrist tips the blade back over your head, so the sword points at the sky.
const RAISE_DUR=108;
const SHOULDER_A=[207,304],ARM_OUT=300;// the near shoulder; past the arm's reach (upper arm 155 + forearm 134)
const raT=K([[6,1.65],[16,5.06],[21,4.97],[26,5.0],[40,5.01],[56,5.0],[64,4.96],[84,1.65]]);// the arm's angle about the shoulder
const raBend=K([[0,GUARD.bend],[6,0.4],[16,0.7],[66,0.7],[84,0.4],[108,0]]);
const onArc=t=>[SHOULDER_A[0]+ARM_OUT*Math.cos(t),SHOULDER_A[1]+ARM_OUT*Math.sin(t)];
function swordRaise(f){
  const up=smooth(clamp((f-6)/16))*(1-smooth(clamp((f-70)/30)));
  const t=raT(clamp(f,6,84)),side=onArc(1.65),drop=smooth(clamp(f/6)),settle=smooth(clamp((f-84)/24));
  const wristA=f<6?[lerp(GUARD.w[0],side[0],drop),lerp(GUARD.w[1],side[1],drop)]:f<=84?onArc(t):[lerp(side[0],WA0[0],settle),lerp(side[1],WA0[1],settle)];
  return {wristA,wristABend:Math.min(0.75,raBend(f)),bendA:f>=6&&f<84?1:-1,aDraw:FRONT,
    torso:lerp(GUARD.torso,-0.07,up)+0.008*wave(f,RAISE_DUR,3)*up,drop:lerp(GUARD.drop,4,smooth(clamp(f/24)))+3*Math.max(0,wave(f,48,1))*up,
    hipX:0,neck:lerp(0,-0.12,up),head:lerp(-0.03,-0.08,up),feet:{a:[lerp(26,0,smooth(clamp((f-60)/40))),0],b:[lerp(-26,0,smooth(clamp((f-60)/40))),0]},
    wristB:path([[0,GUARD.wb],[22,[436,560]],[70,[438,556]],[108,WB0]])(f),handB:lerp(1.2,HB0,smooth(clamp((f-70)/38))),bendB:1,
    face:f<14?'intense':'happy',mouth:step(f,[[0,'closed'],[18,'wide'],[44,'grin'],[80,'closed']])};
}

// ---- hand over / receive (coin purse, bread, a candle, a notice, a wand) ----
// 75–77 Give (1.6 s, ends standing): reach into the belt pouch, bring the thing up and hold it out to the person in
// front of you, let it go on frame 66, step back.
const GIVE_DUR=96;
const gvW=path([[0,WA0],[16,[226,598]],[22,[232,592]],[40,[382,470]],[52,[470,438]],[60,[476,440]],[68,[474,446]],[84,[262,560]],[96,WA0]]);
const gvH=K([[0,HA0],[16,1.75],[22,1.6],[40,0.35],[52,-0.15],[66,-0.12],[72,0.2],[84,1.15],[96,HA0]]);
function giving(channel,heldAngle=0){return function(f){
  const reach=smooth(clamp((f-34)/18))*(1-smooth(clamp((f-70)/20)));
  return {wristA:gvW(f),handA:gvH(f)+heldAngle*reach,bendA:-1,aDraw:FRONT,[channel]:f>=20&&f<66?1:0,
    torso:R0.torso+0.07*reach,hipX:10*reach,drop:2+4*reach,neck:lerp(R0.neck+0.1*smooth(clamp(f/14))*(1-smooth(clamp((f-24)/14))),0.0,reach),
    head:R0.head-0.02*reach,wristB:sway(f,GIVE_DUR,5),handB:HB0,bendB:1,
    face:'happy',mouth:step(f,[[0,'closed'],[50,'small'],[62,'grin'],[80,'closed']])};};}
// 78–80 Receive (1.6 s, holds): reach out, it lands in your hand on frame 28 (the hand dips with its weight), bring
// it to your chest and look at it, weigh it twice, lower it to your side still holding it.
const RECV_DUR=96;
const rcW=path([[0,WA0],[22,[468,450]],[28,[466,460]],[32,[462,452]],[46,[322,430]],[56,[324,438]],[61,[322,428]],[66,[324,436]],[80,[232,560]],[96,[214,572]]]);
const rcH=K([[0,HA0],[22,-0.1],[28,-0.05],[46,-0.62],[66,-0.6],[80,0.9],[96,1.1]]);
function receiving(channel,heldAngle=0){return function(f){
  const reach=smooth(clamp(f/22))*(1-smooth(clamp((f-30)/16))),look=smooth(clamp((f-38)/10))*(1-smooth(clamp((f-70)/14)));
  return {wristA:rcW(f),handA:rcH(f)+heldAngle*look,bendA:-1,aDraw:FRONT,[channel]:f>=28?1:0,
    torso:R0.torso+0.06*reach+0.03*look,hipX:8*reach,drop:2+3*reach,neck:R0.neck+0.12*look,head:R0.head+0.06*look,
    wristB:sway(f,RECV_DUR,4),handB:HB0,bendB:1,face:'happy',mouth:step(f,[[0,'closed'],[46,'grin'],[78,'closed']])};};}

// ---- the inn: a tankard, a drumstick ----
// 81 Tankard toast and drink (2.5 s, holds): raise it high, clink on frame 26, bring it to the mouth and tip it back
// for a long pull, lower it with a laugh, hold it at the belt.
const TOAST_DUR=150;
const tkW=path([[0,[236,520]],[18,[404,300]],[23,[412,294]],[26,[418,298]],[30,[406,304]],[48,[352,262]],[58,[346,250]],[80,[342,246]],[92,[350,300]],[106,[330,420]],[126,[250,516]],[150,[240,520]]]);
const tkH=K([[0,-1.2],[18,-1.25],[26,-1.15],[30,-1.22],[48,-1.4],[58,-2.0],[80,-2.15],[92,-1.5],[106,-1.2],[150,-1.2]]);
const tkNeck=K([[0,R0.neck],[20,-0.04],[30,-0.02],[50,-0.12],[60,-0.2],[80,-0.22],[94,0.0],[110,0.06],[150,R0.neck]]);
const tkTorso=K([[0,R0.torso],[20,0.04],[30,0.02],[56,-0.05],[80,-0.06],[96,0.02],[112,0.05],[118,0.0],[124,0.04],[150,R0.torso]]);
function tankardToast(f){
  return {tankard:1,wristA:tkW(f),handA:tkH(f),bendA:-1,aDraw:FRONT,torso:tkTorso(f),neck:tkNeck(f),head:R0.head+0.5*(tkNeck(f)-R0.neck),
    drop:3+4*Math.max(0,wave(f,30,1))*smooth(clamp((f-100)/6))*(1-smooth(clamp((f-128)/10))),hipX:6*smooth(clamp(f/20))*(1-smooth(clamp((f-40)/30))),
    wristB:sway(f,TOAST_DUR,6,0.3),handB:HB0,bendB:1,face:'happy',
    mouth:step(f,[[0,'grin'],[14,'wide'],[34,'grin'],[52,'small'],[60,'closed'],[84,'grin'],[100,'wide'],[124,'grin']])};
}
// 82 Eat a drumstick (loop 2 s): the scene move's bite and chew, with a roasted leg instead of a burger.
const EAT=120;
const eatWx=loopK(EAT,[[0,280],[10,276],[28,310],[34,313],[40,306],[60,278],[90,280]]);
const eatWy=loopK(EAT,[[0,414],[10,422],[28,322],[34,318],[40,330],[60,416],[76,410],[96,416]]);
const eatH=loopK(EAT,[[0,-0.62],[10,-0.56],[28,-0.98],[34,-1.02],[40,-0.9],[60,-0.62]]);
const eatNeck=loopK(EAT,[[0,0.04],[12,0.0],[28,0.12],[34,0.17],[42,0.06],[60,0.03],[66,0.07],[72,0.03],[80,0.07],[88,0.03]]);
const eatHead=loopK(EAT,[[0,-0.03],[12,-0.07],[28,0.06],[34,0.1],[42,-0.02],[60,-0.03],[66,0.02],[72,-0.03],[80,0.02],[88,-0.03]]);
const eatTorso=loopK(EAT,[[0,-0.018],[12,-0.03],[30,0.03],[36,0.045],[50,0.0],[90,-0.01]]);
function eatDrumstick(f){
  return {drumstick:1,aDraw:FRONT,wristA:[eatWx(f),eatWy(f)],handA:eatH(f),bendA:-1,
    neck:eatNeck(f),head:eatHead(f),torso:eatTorso(f)+0.006*wave(f,EAT,1),
    bU:R0.bU-0.05+0.025*wave(f,EAT,1,0.1),bF:0.22+0.04*wave(f,EAT,1,0.25),bH:0.25,
    drop:2+1.5*wave(f,EAT,1,0.3),hipX:-2*wave(f,EAT,1,0.05),face:'happy',
    mouth:step(f,[[0,'closed'],[20,'small'],[26,'wide'],[34,'closed'],[54,'chew'],[63,'closed'],[70,'chew'],[79,'closed'],[86,'chew'],[95,'closed']])};
}

// ---- lore: a map, a quill ----
// 83 Read a map (loop 2 s): both hands hold it open at the chest, the head follows the roads, a nod at the end.
const READ=120;
function readMap(f){
  const scan=wave(f,READ,1),nod=Math.max(0,wave(f,READ,2,0.6))**3;
  return {map:1,aDraw:FRONT,wristA:[300+3*scan,452+2*wave(f,READ,2)],handA:-0.6+0.02*scan,bendA:-1,
    wristB:[420+3*scan,446+2*wave(f,READ,2)],handB:-0.3,bendB:1,
    neck:0.15+0.03*nod,head:0.08+0.035*scan,torso:0.03,drop:3,hipX:2*scan,face:'neutral',mouth:step(f,[[0,'closed'],[84,'small'],[96,'closed']])};
}
// 84 Write with a quill (loop 1.6 s): short strokes low in front, the head following the hand.
const WRITE=96;
const spots=[[0,0],[10,-4],[22,2],[6,10]];
function writeQuill(f){
  const i=Math.floor(f/24)%4,p=(f%24)/24,[ox,oy]=spots[i],[nx,ny]=spots[(i+1)%4];
  const down=p<0.36?smooth(p/0.36):1-smooth((p-0.36)/0.64);
  const travel=smooth(clamp((p-0.5)/0.5));
  const x=lerp(ox,nx,travel),y=lerp(oy,ny,travel);
  return {quill:1,aDraw:FRONT,wristA:[392+x+10*down,470+y+16*down],handA:0.15+0.2*down,bendA:-1,
    wristB:[440,500+2*wave(f,WRITE,1)],handB:0.2,bendB:1,
    neck:0.2+0.002*y,head:0.09+0.001*x,torso:0.06+0.01*down,drop:6,hipX:4,mouth:'closed',face:'neutral'};
}

// ---- the court and the sept ----
// 85 Kneel (1.7 s, holds): step the near foot forward, sink onto the far knee, bow the head, the near hand on the knee.
const KNEEL_DUR=102;
const kD=K([[0,0],[18,14],[40,150],[54,196],[60,190],[102,190]]);
const kHip=K([[0,0],[18,8],[54,14],[102,14]]);
const kFA=path([[0,[0,0]],[10,[10,-18]],[20,[64,-4]],[24,[70,0]],[102,[70,0]]]);
const kFB=path([[0,[0,0]],[24,[0,0]],[40,[-70,4]],[54,[-160,14]],[102,[-160,14]]]);
const kTorso=K([[0,R0.torso],[30,0.06],[56,0.2],[70,0.26],[102,0.26]]);
const kNeck=K([[0,R0.neck],[50,0.08],[66,0.2],[80,0.24],[102,0.24]]);
function kneelPose(f){
  const kA=kFA(f),kB=kFB(f),d=kD(f);
  // the near hand settles on the near knee, the far arm hangs
  const knee=[271.5+kHip(f)+kA[0]*1.05+40,577.6+d+52];
  return {drop:d,hipX:kHip(f),feet:{a:kA,b:kB},footB:-0.9*smooth(clamp((f-30)/24)),torso:kTorso(f),neck:kNeck(f),head:R0.head+0.6*(kNeck(f)-R0.neck),
    // the arms hang with the body as it sinks, then the near hand comes to rest on the near knee
    wristA:[lerp(WA0[0]+kHip(f),knee[0],smooth(clamp((f-44)/24))),lerp(WA0[1]+d*0.92,knee[1],smooth(clamp((f-44)/24)))],handA:lerp(HA0,0.4,smooth(clamp((f-44)/24))),bendA:-1,aDraw:FRONT,
    wristB:[WB0[0]+kHip(f)+4,WB0[1]+d*0.94],handB:HB0,bendB:1,
    face:'neutral',mouth:'closed'};
}
// 86 Rise (1 s, ends standing): from the kneel back up to standing.
const RISE_DUR=60;
function rise(f){const g=kneelPose(KNEEL_DUR-1);const t=smooth(clamp(f/RISE_DUR));
  const mix=(a,b)=>Array.isArray(a)?[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]:lerp(a,b,t);
  const up=1-smooth(clamp(f/44));
  return {drop:g.drop*up,hipX:g.hipX*up,feet:{a:mix(g.feet.a,[0,0]),b:mix(g.feet.b,[0,0])},footB:g.footB*up,torso:mix(g.torso,R0.torso),neck:mix(g.neck,R0.neck),head:mix(g.head,R0.head),
    wristA:mix(g.wristA,WA0),handA:mix(g.handA,HA0),bendA:-1,aDraw:FRONT,wristB:mix(g.wristB,WB0),handB:HB0,bendB:1,face:'happy',mouth:t>0.6?'grin':'closed'};}

// ---- work ----
// 87 Hammer at the anvil (loop 1 s): raise it over the shoulder, bring it down on frame 30, a small rebound.
const HAM=60;
const hmW=path([[0,[262,300]],[8,[258,292]],[24,[300,330]],[30,[402,520]],[34,[398,506]],[46,[300,380]],[60,[262,300]]],HAM);
const hmH=loopK(HAM,[[0,-2.0],[8,-2.1],[24,-1.2],[30,0.6],[34,0.45],[46,-1.3]]);
function hammer(f){
  return {hammer:1,aDraw:FRONT,wristA:hmW(f),handA:hmH(f),bendA:-1,wristB:[432,560],handB:1.4,bendB:1,
    torso:0.02+0.08*Math.max(0,Math.sin(TAU*(f-18)/HAM)),drop:6+6*Math.max(0,Math.sin(TAU*(f-20)/HAM)),neck:0.1,head:0.05,face:'intense',
    mouth:step(f,[[0,'closed'],[28,'small'],[36,'closed']])};
}
// 88 Wand flourish (1.4 s, holds): raise it, a quick circle, a flick forward on frame 50 (the spell), lower it.
const WAND_DUR=84;
function wandFlourish(f){
  const raise=smooth(clamp(f/14));
  const swirl=clamp((f-16)/28),ang=TAU*smooth(swirl);
  const flick=smooth(clamp((f-44)/6)),back=smooth(clamp((f-60)/24));
  const cx=lerp(WA0[0],376,raise),cy=lerp(WA0[1],396,raise);
  let w=[cx+18*Math.sin(ang)*(f>16&&f<44?1:0),cy-18*(1-Math.cos(ang))*(f>16&&f<44?1:0)];
  w=[lerp(w[0],468,flick),lerp(w[1],372,flick)];w=[lerp(w[0],230,back),lerp(w[1],560,back)];
  const h=lerp(lerp(lerp(HA0,-1.25,raise),-1.25+0.5*Math.sin(ang),f>16&&f<44?1:0),-0.22,flick);
  return {wand:1,aDraw:FRONT,wristA:w,handA:lerp(h,1.0,back),bendA:-1,wristB:sway(f,WAND_DUR,4),handB:HB0,bendB:1,
    torso:R0.torso+0.08*flick*(1-back),hipX:10*flick*(1-back),neck:R0.neck-0.04*raise,face:f>40?'happy':'neutral',mouth:step(f,[[0,'closed'],[46,'grin'],[70,'closed']])};
}

// ---- rest ----
// 89 Yawn and stretch (2 s, ends standing): both arms up, back arched, a big yawn, arms down.
const YAWN_DUR=120;
const ywA=path([[0,WA0],[8,[150,760]],[24,[150,230]],[34,[204,114]],[70,[208,106]],[90,[160,320]],[100,[150,780]],[120,WA0]]);
const ywB=path([[0,WB0],[26,[420,190]],[36,[396,112]],[70,[392,104]],[98,[440,420]],[120,WB0]]);
function yawn(f){const up=smooth(clamp((f-10)/26))*(1-smooth(clamp((f-74)/26)));
  return {wristA:ywA(f),handA:lerp(HA0,-1.7,up),bendA:f>=8&&f<100?1:-1,aDraw:FRONT,wristB:ywB(f),handB:lerp(HB0,-1.45,up),bendB:1,
    torso:R0.torso-0.07*up,neck:R0.neck-0.14*up,head:R0.head-0.1*up,drop:-2*up,face:'neutral',
    mouth:step(f,[[0,'closed'],[30,'small'],[38,'wide'],[72,'small'],[82,'closed'],[104,'grin']])};}

// ---- the road ----
// 90 Lantern walk (loop 1.2 s, one step cycle): Walking's legs, the lantern held out at shoulder height, swinging.
const VLOG=72;
function lanternWalk(f,ctx){
  const w=ch=>ctx.from('walking',ch)(f);
  return {tA:w('tA'),sA:w('sA'),fA:w('fA'),tB:w('tB'),sB:w('sB'),fB:w('fB'),pelY:w('pelY'),torso:w('torso')-0.01,
    bU:w('bU'),bF:w('bF')+0.1,bH:R0.bH,lantern:1,lanternRot:LANTERN.rot+0.12*wave(f,VLOG,2,0.2),aDraw:FRONT,
    wristA:[430+3*wave(f,VLOG,2,0.15),282+4*wave(f,VLOG,2,0.3)],handA:-0.55,bendA:-1,
    neck:-0.02,head:-0.02+0.015*wave(f,VLOG,2,0.35),mouth:'closed'};
}

// ---- the bow ----
// 95 Draw and loose (1.85 s): lift the bow to the target, the far hand takes the string, draws to the cheek in two
// steps (half, full) and holds, looses on frame 58 (the bow arm follows through, the drawing hand flicks back past the
// ear), holds the follow-through, lowers the bow. The near hand points at the target (angle 0) so the bow stands
// upright; the nock comes to the cheek at (280, 262).
const BOW_DUR=110;
const bwA=path([[0,WA0],[8,[330,430]],[16,[468,264]],[56,[470,262]],[60,[484,270]],[70,[476,266]],[82,[470,266]],[96,[300,460]],[110,WA0]]);
const bwAH=K([[0,HA0],[8,0.5],[16,-0.06],[56,-0.06],[60,0.02],[70,-0.02],[84,-0.04],[98,0.9],[110,HA0]]);
const bwB=path([[0,WB0],[12,[470,420]],[20,[462,292]],[30,[372,266]],[38,[284,262]],[56,[280,262]],[60,[236,236]],[66,[226,232]],[82,[232,240]],[98,[420,450]],[110,WB0]]);
const bwBH=K([[0,HB0],[20,2.9],[38,3.0],[56,3.0],[62,2.6],[82,2.6],[100,1.8],[110,HB0]]);
const bwLean=K([[0,0],[16,-0.02],[38,-0.05],[56,-0.05],[62,-0.03],[84,-0.03],[110,0]]);
function drawAndLoose(f){
  const aim=smooth(clamp((f-10)/12))*(1-smooth(clamp((f-84)/16))),tremble=f>=40&&f<56?0.8*Math.sin(f*1.7):0;
  const [bx,by]=bwB(f);
  return {wristA:bwA(f),handA:bwAH(f),bendA:-1,aDraw:FRONT,wristB:[bx+tremble,by],handB:bwBH(f),bendB:-1,
    bow:1,bowRest:f<30||f>=58?1:0,bowHalf:f>=30&&f<38?1:0,bowFull:f>=38&&f<58?1:0,
    torso:R0.torso+bwLean(f),neck:R0.neck+0.05*aim,head:R0.head+0.06*aim,drop:6*aim,feet:{a:[30*aim,0],b:[-24*aim,0]},
    face:'intense',mouth:step(f,[[0,'closed'],[58,'small'],[70,'closed']])};
}


// ---- the lute ----
// 96 Play the lute (loop 1 s, two strums): you sing to the room with the lute against your belly, the near fist round
// its neck (LUTE_HAND) and the far hand plucking over the rosette, the body rocking a little with the beat. The mouth is
// left to the scene's talking, so you sing while you play.
const LUTE_DUR=60;
const LUTE_GRIP=[190,385];// where the fist holds the neck (artboard)
const luteWrist=[LUTE_GRIP[0]-41*Math.cos(LUTE_HAND)-2*Math.sin(LUTE_HAND),LUTE_GRIP[1]-41*Math.sin(LUTE_HAND)+2*Math.cos(LUTE_HAND)];
const pluck=[LUTE_GRIP[0]+(LUTE_BODY-6)*Math.cos(LUTE_AXIS),LUTE_GRIP[1]+(LUTE_BODY-6)*Math.sin(LUTE_AXIS)];
function playLute(f){
  const beat=wave(f,LUTE_DUR,2),rock=wave(f,LUTE_DUR,1,0.1);
  const strum=Math.max(0,wave(f,LUTE_DUR,2,0.05));
  return {lute:1,aDraw:FRONT,wristA:[luteWrist[0]+1.5*rock,luteWrist[1]+1.5*beat],handA:LUTE_HAND,bendA:-1,
    ...B_FRONT,wristB:[pluck[0]+34+5*strum,pluck[1]-22+12*strum],handB:2.25+0.18*strum,bendB:1,
    torso:R0.torso+0.012*rock,neck:R0.neck+0.03+0.015*beat,head:R0.head+0.02,drop:2+2*(beat*0.5+0.5),face:'happy'};
}

export const DEED_MOVES=[
  {id:70,name:'Sword guard',dur:GUARD_DUR,loop:true,pose:swordGuard},
  {id:71,name:'Sword slash',dur:SLASH_DUR,hold:true,pose:swordSlash},
  {id:72,name:'Sword parry',dur:PARRY_DUR,hold:true,pose:swordParry},
  {id:73,name:'Sword thrust',dur:THRUST_DUR,hold:true,pose:swordThrust},
  {id:74,name:'Raise the sword',dur:RAISE_DUR,pose:swordRaise},
  {id:75,name:'Give coin purse',dur:GIVE_DUR,pose:giving('purse')},
  {id:76,name:'Give bread',dur:GIVE_DUR,pose:giving('bread')},
  {id:77,name:'Give candle',dur:GIVE_DUR,pose:giving('candle',-1.0)},
  {id:78,name:'Receive coin purse',dur:RECV_DUR,hold:true,pose:receiving('purse')},
  {id:79,name:'Receive notice',dur:RECV_DUR,hold:true,pose:receiving('notice')},
  {id:80,name:'Receive wand',dur:RECV_DUR,hold:true,pose:receiving('wand')},
  {id:81,name:'Tankard toast',dur:TOAST_DUR,hold:true,pose:tankardToast},
  {id:82,name:'Eat drumstick',dur:EAT,loop:true,pose:eatDrumstick},
  {id:83,name:'Read map',dur:READ,loop:true,pose:readMap},
  {id:84,name:'Write with quill',dur:WRITE,loop:true,pose:writeQuill},
  {id:85,name:'Kneel',dur:KNEEL_DUR,hold:true,pose:kneelPose},
  {id:86,name:'Rise from kneel',dur:RISE_DUR,pose:rise},
  {id:87,name:'Hammer',dur:HAM,loop:true,pose:hammer},
  {id:88,name:'Wand flourish',dur:WAND_DUR,hold:true,pose:wandFlourish},
  {id:89,name:'Yawn and stretch',dur:YAWN_DUR,pose:yawn},
  {id:90,name:'Lantern walk',dur:VLOG,loop:true,pose:lanternWalk},
  // The other side of the handovers: a keeper hands over the bounty notice, Ollivander the wand; the poor of Flea Bottom
  // take the bread, a partner in the Sept takes the candle.
  {id:91,name:'Give notice',dur:GIVE_DUR,pose:giving('notice')},
  {id:92,name:'Give wand',dur:GIVE_DUR,pose:giving('wand')},
  {id:93,name:'Receive bread',dur:RECV_DUR,hold:true,pose:receiving('bread')},
  {id:94,name:'Receive candle',dur:RECV_DUR,hold:true,pose:receiving('candle',-1.0)},
  {id:95,name:'Draw and loose',dur:BOW_DUR,pose:drawAndLoose},
  {id:96,name:'Play the lute',dur:LUTE_DUR,loop:true,pose:playLute},
];
// The frames the scenes time their effects and sounds to (60 fps): where a blade lands, a coin changes hands, a
// tankard clinks. apply-deeds.mjs measures where the hand and the prop are on each one (deed-anchors.json).
export const DEED_EVENTS={71:{strike:31},72:{block:10},73:{strike:22},74:{raised:24},75:{handover:64},76:{handover:64},77:{handover:64},
  78:{catch:28},79:{catch:28},80:{catch:28},91:{handover:64},92:{handover:64},93:{catch:28},94:{catch:28},95:{draw:38,loose:58},81:{clink:26,drink:62},82:{bite:30},83:{show:30},84:{nib:24},87:{strike:30},88:{spell:50},85:{down:56},89:{yawn:40}};
// Seconds into each move where its pose reads best, for photo frames and place pictures that freeze on it.
export const DEED_HOLDS={70:[0.4],71:[0.52],72:[0.17],73:[0.4],74:[0.6],75:[1.0],76:[1.0],77:[1.0],78:[0.9],79:[0.9],80:[0.9],81:[0.45],82:[0.55],83:[0.5],84:[0.3],85:[1.4],86:[0.1],87:[0.5],88:[0.85],89:[0.8],90:[0.3],91:[1.0],92:[1.0],93:[0.9],94:[0.9],95:[0.8],96:[0.25]};
