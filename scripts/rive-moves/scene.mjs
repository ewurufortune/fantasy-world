// The third batch of generated story moves: scene actions for Streamer Life places (story actions 55 to 63,
// docs/rive-scene-animations.md). Each move is a function of the frame (60 fps) returning a pose; scene-kit.mjs
// solves its IK targets (planted feet, hands on the mouth or a controller) and apply-scene.mjs keys it.
// Angles are radians (positive turns clockwise on screen), positions are artboard units. The player faces right;
// arm A is the near (front) arm, arm B the far one; leg A is the near leg.
import {FRONT,TAU,curve,wave,shake,smooth,clamp,lerp} from './scene-kit.mjs';

// Props held in the front hand (bone 4046), hidden unless a move shows them. A prop is a Node with shapes; each shape
// is rectangles [x,y,w,h,r] and ellipses {e:[x,y,w,h]} with a fill and an optional outline. Ids are counted here.
const C=hex=>(0xFF000000|parseInt(hex,16))>>>0;
// Placement 1 against the front hand's picture draws the prop under the hand, so the fingers close over its handle.
const HAND_IMAGE=4155;
export const SCENE_PROPS=[];export const SCENE_CH={};export const SCENE_HIDDEN=[];
function prop(channel,name,[x,y,rot,scale],shapes){
  const at=SCENE_PROPS.length,ref=i=>'@'+i,push=o=>{SCENE_PROPS.push(o);return SCENE_PROPS.length-1;};
  push({type:'Node',props:[[4,name],[5,4046],[13,x],[14,y],[15,rot],[16,scale],[17,scale],[18,0]]});
  // Draw the prop over the front hand's picture, not under it.
  const rules=push({type:'DrawRules',props:[[5,ref(at)],[121,ref(SCENE_PROPS.length+1)]]});push({type:'DrawTarget',props:[[5,ref(rules)],[119,HAND_IMAGE],[120,1]]});
  // Rive paints earlier siblings on top, so the shapes go in reverse: the first one listed is painted first.
  for(const sh of [...shapes].reverse()){const s=push({type:'Shape',props:[[4,name+' '+sh.name],[5,ref(at)]]});
    for(const g of sh.parts)push(g.e?{type:'Ellipse',props:[[5,ref(s)],[13,g.e[0]],[14,g.e[1]],[20,g.e[2]],[21,g.e[3]]]}
      :{type:'Rectangle',props:[[5,ref(s)],[13,g[0]],[14,g[1]],[20,g[2]],[21,g[3]],[31,g[4]??0]]});
    const fl=push({type:'Fill',props:[[5,ref(s)]]});push({type:'SolidColor',props:[[5,ref(fl)],[37,C(sh.fill)]]});
    if(sh.line){const st=push({type:'Stroke',props:[[5,ref(s)],[47,sh.line[1]]]});push({type:'SolidColor',props:[[5,ref(st)],[37,C(sh.line[0])]]});}}
  SCENE_CH[channel]=[ref(at),18];SCENE_HIDDEN.push([at,18,0]);}
// A burger, level when the hand points -0.85 rad.
prop('snack','Snack',[84,-8,0.85,1.4],[
  {name:'bun',parts:[[0,9,44,11,5],[0,-8,44,17,8]],fill:'E3A04A',line:['8A4B1C',1.5]},
  {name:'filling',parts:[[0,3,48,7,3.5]],fill:'5B3320'},
  {name:'greens',parts:[[0,-1,50,4,2]],fill:'6DBE45'}]);
// A game controller, level when the hand points -0.3 rad, centred between the hands.
prop('controller','Game controller',[54,9,0.3,1.15],[
  {name:'body',parts:[[0,0,64,24,11],{e:[-22,8,22,24]},{e:[22,8,22,24]}],fill:'343843'},
  {name:'dpad',parts:[[-19,-1,12,4],[-19,-1,4,12]],fill:'C3C9D3'},
  {name:'buttons',parts:[{e:[16,-4,6,6]},{e:[23,1,6,6]},{e:[16,5,6,6]}],fill:'3DDC97'}]);
// A paintbrush along the hand, its tip loaded with red paint.
prop('brush','Paintbrush',[30,-4,-0.35,1.3],[
  {name:'handle',parts:[[4,0,64,6,3]],fill:'B97A3E'},
  {name:'ferrule',parts:[[41,0,10,7,1]],fill:'C9CED6'},
  {name:'tip',parts:[[52,0,14,7,3.5]],fill:'FF4B3A'}]);

// Rest values (Story - Reset), so poses read as offsets from standing.
const R0={pelvis:-1.592,torso:-0.018,neck:0.046,head:-0.029,aU:-2.821,aF:-0.246,aH:-0.187,bU:3.026,bF:-0.070,bH:0.209};
const loopKeys=(dur,keys)=>curve(keys,dur);
const step=(f,list)=>{let v=list[0][1];for(const [k,x] of list)if(f>=k)v=x;return v;};

// 55 Eat: bite and chew (loop 2 s). Lift the snack, lean in for the bite, pull away, chew twice.
const EAT=120;
const eatWx=loopKeys(EAT,[[0,280],[10,276],[28,310],[34,313],[40,306],[60,278],[90,280]]);
const eatWy=loopKeys(EAT,[[0,414],[10,422],[28,322],[34,318],[40,330],[60,416],[76,410],[96,416]]);
const eatH=loopKeys(EAT,[[0,-0.62],[10,-0.56],[28,-0.98],[34,-1.02],[40,-0.9],[60,-0.62]]);
const eatNeck=loopKeys(EAT,[[0,0.04],[12,0.0],[28,0.12],[34,0.17],[42,0.06],[60,0.03],[66,0.07],[72,0.03],[80,0.07],[88,0.03]]);
const eatHead=loopKeys(EAT,[[0,-0.03],[12,-0.07],[28,0.06],[34,0.1],[42,-0.02],[60,-0.03],[66,0.02],[72,-0.03],[80,0.02],[88,-0.03]]);
const eatTorso=loopKeys(EAT,[[0,-0.018],[12,-0.03],[30,0.03],[36,0.045],[50,0.0],[90,-0.01]]);
function eat(f){
  return {snack:1,aDraw:FRONT,wristA:[eatWx(f),eatWy(f)],handA:eatH(f),bendA:-1,
    neck:eatNeck(f),head:eatHead(f),torso:eatTorso(f)+0.006*wave(f,EAT,1),
    bU:R0.bU-0.05+0.025*wave(f,EAT,1,0.1),bF:0.22+0.04*wave(f,EAT,1,0.25),bH:0.25,
    drop:2+1.5*wave(f,EAT,1,0.3),hipX:-2*wave(f,EAT,1,0.05),face:'neutral',
    mouth:step(f,[[0,'closed'],[20,'small'],[26,'wide'],[34,'closed'],[54,'chew'],[63,'closed'],[70,'chew'],[79,'closed'],[86,'chew'],[95,'closed']])};
}

// 56 Vlog walk (loop 1.2 s, one step cycle): Walking's legs, the phone held out at shoulder height, head toward it.
const VLOG=72;
function vlog(f,ctx){
  const w=ch=>ctx.from('walking',ch)(f);
  const bob=wave(f,VLOG,2,0.15);
  return {tA:w('tA'),sA:w('sA'),fA:w('fA'),tB:w('tB'),sB:w('sB'),fB:w('fB'),pelY:w('pelY'),torso:w('torso')-0.02,
    bU:w('bU'),bF:w('bF')+0.1,bH:R0.bH,
    phone1:1,phone2:1,aDraw:FRONT,
    wristA:[452+3*bob,272+4*wave(f,VLOG,2,0.3)],handA:-0.55+0.04*wave(f,VLOG,2,0.4),bendA:-1,
    neck:-0.06+0.015*bob,head:-0.06+0.02*wave(f,VLOG,2,0.35),mouth:'closed'};
}

// 57 Kick / throw (plays once, 1.4 s): wind up, kick with the near leg while the far arm throws, follow through,
// settle back to standing.
const KICK=84;
const k=keys=>curve(keys);
const kT=k([[0,1.549],[8,1.62],[22,1.9],[30,1.2],[34,0.62],[42,0.42],[54,1.05],[64,1.5],[72,1.57],[84,1.549]]);
const kS=k([[0,0.098],[8,0.25],[22,1.05],[30,0.85],[34,0.2],[42,0.06],[54,0.5],[64,0.28],[72,0.06],[84,0.098]]);
const kF=k([[0,-0.835],[22,-0.45],[34,-0.3],[42,-0.35],[60,-0.75],[84,-0.835]]);
const kDrop=k([[0,0],[10,7],[22,9],[30,2],[36,-5],[46,-2],[58,6],[70,1],[84,0]]);
const kPel=k([[0,-1.592],[22,-1.68],[34,-1.55],[42,-1.5],[58,-1.6],[72,-1.585],[84,-1.592]]);
const kTorso=k([[0,-0.018],[22,-0.07],[34,0.08],[44,0.12],[60,0.0],[84,-0.018]]);
const kBU=k([[0,3.026],[8,2.6],[22,-0.55],[28,-0.35],[34,0.95],[42,1.95],[56,2.75],[70,3.08],[84,3.026]]);
const kBF=k([[0,-0.07],[10,-0.4],[22,-1.25],[28,-1.15],[34,-0.1],[42,0.15],[56,0.35],[70,0.0],[84,-0.07]]);
const kBH=k([[0,0.209],[22,0.6],[32,-0.2],[44,0.1],[84,0.209]]);
const kAU=k([[0,-2.821],[10,-3.1],[22,-3.6],[32,-2.6],[42,-2.15],[58,-2.6],[72,-2.86],[84,-2.821]]);
const kAF=k([[0,-0.246],[22,-1.0],[34,-0.5],[44,-0.3],[84,-0.246]]);
const kNeck=k([[0,0.046],[22,-0.06],[34,0.14],[46,0.1],[66,0.04],[84,0.046]]);
function kick(f){
  return {tA:kT(f),sA:kS(f),fA:kF(f),drop:kDrop(f),pelvis:kPel(f),torso:kTorso(f),neck:kNeck(f),head:R0.head,
    bU:kBU(f),bF:kBF(f),bH:kBH(f),aU:kAU(f),aF:kAF(f),aH:R0.aH,aDraw:0,
    face:'neutral',mouth:step(f,[[0,'closed'],[30,'grin'],[48,'closed']])};
}

// 58 Cheer: fist pump (loop 1 s). Both fists up, two pumps, knees bouncing, shouting.
const CHEER=60;
function cheer(f){
  const p=(f%30)/30;
  const punch=p<0.22?smooth(p/0.22):1-smooth((p-0.22)/0.78);// quick punch up, slower pull back
  const bounce=Math.sin(TAU*(p-0.08))*0.5+0.5;
  return {aU:-0.74-0.2*punch,aF:1.15-0.9*punch,aH:-0.1+0.15*punch,
    bU:0.91+0.2*punch,bF:-1.15+0.9*punch,bH:0.15-0.15*punch,aDraw:0,
    drop:4+9*(1-bounce),torso:-0.05-0.03*punch,pelvis:R0.pelvis-0.02*punch,
    neck:-0.08-0.05*punch,head:-0.1-0.05*punch,
    face:'happy',mouth:punch>0.45?'wide':'grin'};
}

// 59 Scream / brace (loop 1.5 s): knees bent, gripping a bar in front, shaking, mouth open.
const SCREAM=90;
function scream(f){
  const s=n=>shake(f,SCREAM,n);
  const sway=wave(f,SCREAM,1);
  return {drop:22+2.5*s(1)+3*wave(f,SCREAM,2,0.1),hipX:4*sway+1.5*s(2),
    pelvis:R0.pelvis-0.05+0.025*sway+0.012*s(3),torso:-0.07+0.02*s(4),neck:-0.06+0.04*s(5)-0.03*sway,head:-0.12+0.05*s(6),
    wristA:[408+3*s(7),388+3*s(8)],handA:0.15+0.08*s(9),bendA:-1,aDraw:FRONT,
    wristB:[430+3*s(10),382+3*s(11)],handB:0.1+0.08*s(12),bendB:1,
    face:'intense',mouth:step(f,[[0,'wide'],[38,'open'],[44,'wide'],[80,'open'],[86,'wide']])};
}

// 60 Play a game: controller (loop 1 s). Hands together at chest height, thumbs and shoulders twitching, lean in and back.
const GAME=60;
const gLean=loopKeys(GAME,[[0,0.0],[18,0.08],[34,0.06],[48,-0.03]]);
function game(f){
  const lean=gLean(f),s=n=>shake(f,GAME,n);
  const jerk=Math.max(0,wave(f,GAME,3,0.1))**4;// three sharp button mashes a second
  return {controller:1,aDraw:FRONT,
    wristA:[318+10*lean,404-4*jerk+1.5*s(1)],handA:-0.3+0.06*s(2)+0.05*jerk,bendA:-1,
    wristB:[446+10*lean,400-4*jerk+1.5*s(3)],handB:-2.95+0.06*s(4)-0.05*jerk,bendB:1,
    torso:R0.torso+lean,pelvis:R0.pelvis+0.4*lean,neck:0.08+0.6*lean+0.015*s(5),head:0.04+0.02*s(6),
    drop:3+2*Math.abs(lean)*10,mouth:lean>0.07?'small':'closed'};
}

// 61 Balance wobble (loop 2 s): feet apart, knees bent, arms out, tipping one way then the other.
const BAL=120;
function balance(f){
  const tip=0.11*wave(f,BAL,1)+0.03*wave(f,BAL,3,0.2);// the body's tilt
  const lag=0.11*wave(f,BAL,1,-0.08)+0.03*wave(f,BAL,3,0.12);// arms catch up a beat later
  return {feet:{a:[-38,0],b:[38,0]},drop:28+8*Math.abs(wave(f,BAL,1)),hipX:-60*tip,
    pelvis:R0.pelvis+tip,torso:R0.torso+0.4*tip,neck:-0.9*tip,head:-0.3*tip,
    aU:-1.5+2.2*lag,aF:-0.35+0.2*wave(f,BAL,2,0.3),aH:-0.1+0.25*wave(f,BAL,2,0.35),
    bU:1.5+2.2*lag,bF:0.3+0.2*wave(f,BAL,2,0.8),bH:0.1+0.25*wave(f,BAL,2,0.85),aDraw:0,
    mouth:Math.abs(tip)>0.1?'small':'closed'};
}

// 62 Swim: front crawl (loop 1.6 s). Torso tipped forward, arms circling half a turn apart, breath on one side.
const SWIM=96;
function swim(f){
  const ph=f/SWIM;// one full stroke each arm
  const tw=R0.pelvis+0.42+R0.torso+0.3;// torso world angle
  const recov=x=>{const a=((x%1)+1)%1;return a>0.5?Math.sin(Math.PI*(a-0.5)/0.5):0;};// arm above the water
  const breath=smooth(clamp((f-34)/10))*(1-smooth(clamp((f-56)/10)));
  return {pelvis:R0.pelvis+0.42+0.03*wave(f,SWIM,2),torso:R0.torso+0.3,neck:-0.45-0.25*breath,head:-0.1-0.2*breath,
    aU:0.1-tw+TAU*ph-TAU,aF:-0.25-0.75*recov(ph),aH:-0.2-0.3*recov(ph),
    bU:0.1+Math.PI-tw+TAU*ph-TAU,bF:-0.25-0.75*recov(ph+0.5),bH:0.1-0.3*recov(ph+0.5),aDraw:FRONT,
    tA:1.549+0.45+0.12*wave(f,SWIM,4),sA:0.25+0.1*wave(f,SWIM,4,0.15),fA:-0.4,
    tB:1.553+0.45-0.12*wave(f,SWIM,4),sB:0.25-0.1*wave(f,SWIM,4,0.15),fB:-0.5,
    drop:0,mouth:breath>0.5?'open':'closed'};
}

// 63 Paint / craft (loop 1.6 s): short brush strokes in front of the body, head following the hand.
const PAINT=96;
const spots=[[0,0],[8,-16],[-5,12],[5,-6]];
function paint(f){
  const i=Math.floor(f/24)%4,p=(f%24)/24,[ox,oy]=spots[i],[nx,ny]=spots[(i+1)%4];
  const down=p<0.36?smooth(p/0.36):1-smooth((p-0.36)/0.64);// quick stroke, slower return
  const travel=smooth(clamp((p-0.5)/0.5));// drift to the next spot while returning
  const x=lerp(ox,nx,travel),y=lerp(oy,ny,travel);
  const wx=424+x-10*(1-down)+4*down,wy=352+y+50*down;
  return {brush:1,aDraw:FRONT,wristA:[wx,wy],handA:-0.25+0.3*down,bendA:-1,
    wristB:[352,468+2*wave(f,PAINT,1)],handB:-0.4,bendB:1,
    neck:0.06+0.0016*(wy-370),head:0.02+0.0012*(wy-370),torso:0.02+0.012*down,
    drop:3,hipX:3*wave(f,PAINT,1,0.2),mouth:'closed'};
}

export const SCENE_MOVES=[
  {id:55,name:'Eat',dur:EAT,loop:true,pose:eat},
  {id:56,name:'Vlog walk',dur:VLOG,loop:true,pose:vlog},
  {id:57,name:'Kick throw',dur:KICK,loop:false,pose:kick},
  {id:58,name:'Cheer',dur:CHEER,loop:true,pose:cheer},
  {id:59,name:'Scream brace',dur:SCREAM,loop:true,pose:scream},
  {id:60,name:'Play game',dur:GAME,loop:true,pose:game},
  {id:61,name:'Balance wobble',dur:BAL,loop:true,pose:balance},
  {id:62,name:'Swim',dur:SWIM,loop:true,pose:swim},
  {id:63,name:'Paint',dur:PAINT,loop:true,pose:paint},
];
// Seconds into each move where its pose reads best, for photo frames that freeze on it.
export const SCENE_HOLDS={55:[0.55],56:[0.3],57:[0.57],58:[0.2],59:[0.4],60:[0.3],61:[0.5],62:[0.3],63:[0.15]};
