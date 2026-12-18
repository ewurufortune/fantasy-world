import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Image,Pressable,StyleSheet,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Text from '../../CampaignText';
import type {SceneStage,ScriptedScene} from '../../LocationScene';
import type {Appearance} from '../../character-types';
import {sceneSound} from '../../audio';
import {impactHaptic} from '../../haptics';
import {useSceneFxSettings} from '../../scene-fx/settings';
import {cachedPose,requestPose,type Pose} from '../../PortraitCache';
import {DeedFX,type Burst} from './DeedFX';
import type {CastId} from '../../location-layouts';

// Plays a deed's scene (cinema.mjs) on the LocationScene the action already loaded: the cues for you and your partner,
// the director's camera on top of the room's two-shot, the particles, the sounds, the hits, the letterbox and the cards.
// Timing follows the research in docs/deed-cinema.md: moves on the camera ease out (Material's emphasized decelerate)
// so they land softly, cuts happen on the action, impacts get a short punch-in and a shake that falls off with the
// square of its strength, and nothing flashes more than twice a second. Reduce Motion keeps the moves and the sounds and
// cuts instead of moving the camera, with no shake, flashes or particles.
export type SetPiece={prop:'anvil'|'dummy'|'table';who:'you'|'them';at:[number,number]};
export type DeedScene={id:string;template:string;room:string;set:SetPiece[];front:'you'|'them';layout:string;facing:Record<string,'left'|'right'>;swap:boolean;gap:number;spacing:number;ms:number;
 where:string;says:string;extras:string[];crowd:boolean;partner:any;timeline:any[]};
type Who='you'|'them';
const CAST:Record<Who,CastId>={you:'maya',them:'jordan'};
const EASE:Record<string,(v:number)=>number>={decel:Easing.bezier(.05,.7,.1,1),accel:Easing.bezier(.3,0,.8,.15),standard:Easing.bezier(.2,0,0,1),linear:Easing.linear};
// Rig points used by the camera (artboard units; the rig faces right).
const HEAD:[number,number]=[322,230],CHEST:[number,number]=[310,330];

/** A point on a character, in world units. */
function worldOf(stage:SceneStage,who:Who,p:[number,number],slide:number){
 const seat=stage.seats.find(s=>s.cast===CAST[who])!;
 let bx=(p[0]+360)*.66;if(seat.flip)bx=792-bx;
 return {x:seat.x+bx*seat.size+(who==='them'?slide:0),y:seat.y+(206.5+p[1]*.66)*seat.size,size:seat.size,dir:(seat.flip?-1:1) as 1|-1};
}
function resolve(stage:SceneStage,spec:any,slide:number):{x:number;y:number}{
 if(!spec)return {x:960,y:540};
 if(spec.sky){const a=worldOf(stage,'you',HEAD,slide),b=worldOf(stage,'them',HEAD,slide);return {x:(a.x+b.x)/2+(spec.dx??0)*.66*a.size,y:Math.min(a.y,b.y)-300*.66*a.size};}
 if(spec.mid){const a=resolve(stage,spec.mid[0],slide),b=resolve(stage,spec.mid[1],slide),size=stage.seats[0]?.size??.6;return {x:(a.x+b.x)/2,y:(a.y+b.y)/2+(spec.dy??0)*.66*size};}
 if(spec.contact){const c=spec.contact,h=worldOf(stage,c.atk,c.hand,slide),t=worldOf(stage,c.atk,c.tip,slide),d=worldOf(stage,c.def,c.at,slide);
  const vx=t.x-h.x,vy=t.y-h.y,k=Math.max(0,Math.min(1,((d.x-h.x)*vx+(d.y-h.y)*vy)/(vx*vx+vy*vy||1)));return {x:h.x+vx*k,y:h.y+vy*k};}
 const w=worldOf(stage,spec.who,spec.p,slide);return {x:w.x+(spec.dx??0)*.66*w.size*w.dir,y:w.y};
}
/** Where a world point is on screen under the room's own camera. */
function onScreen(stage:SceneStage,p:{x:number;y:number}){
 const {scale,framing:{x,y,factor}}=stage,cx=960*scale,cy=540*scale;
 return {x:cx+x+factor*(p.x*scale-cx),y:cy+y+factor*(p.y*scale-cy)};
}
/** The director's framing for a shot: scale, translation and tilt over the room's two-shot, kept inside the picture. */
function framingFor(stage:SceneStage,e:any,slide:number){
 const W=stage.width,H=stage.height,C={x:W/2,y:H/2};
 const pt=(who:Who,p:[number,number])=>onScreen(stage,worldOf(stage,who,p,slide));
 const lerp=(a:any,b:any,k:number)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});
 let s=1,P:any=null,Q={x:.5*W,y:.46*H};
 switch(e.shot){
  case 'two':s=e.zoom??1.12;P=lerp(pt('you',CHEST),pt('them',CHEST),.5);break;
  case 'you':case 'them':s=e.zoom??1.5;P=pt(e.shot,CHEST);Q={x:.5*W,y:.44*H};break;
  case 'insert':case 'contact':s=e.zoom??1.8;P=onScreen(stage,resolve(stage,e.on,slide));Q={x:.5*W,y:.47*H};break;
  // The hero shot leaves room above the head for a raised blade or arms.
  case 'hero':s=e.zoom??1.2;P=pt(e.who??'you',HEAD);Q={x:.5*W,y:.38*H};break;
  case 'ots':s=e.zoom??1.5;P=lerp(pt('you',HEAD),pt('them',HEAD),.62);Q={x:.56*W,y:.38*H};break;
  case 'reverse':s=e.zoom??1.5;P=lerp(pt('them',HEAD),pt('you',HEAD),.62);Q={x:.44*W,y:.38*H};break;
  case 'sky':s=e.zoom??1.2;P=onScreen(stage,resolve(stage,{sky:true},slide));Q={x:.5*W,y:.32*H};break;
  default:s=e.zoom??1;
 }
 if(e.low)Q={x:Q.x,y:Q.y-.05*H};
 const rot=e.tilt??0,th=rot*Math.PI/180;
 s=Math.max(s,Math.cos(Math.abs(th))+Math.sin(Math.abs(th))*Math.max(H/W,W/H)+.01);
 let t=P?{x:Q.x-C.x-s*(P.x-C.x),y:Q.y-C.y-s*(P.y-C.y)}:{x:0,y:0};
 // The room's picture on screen: the camera may not show past it.
 const {scale,framing}=stage,a=onScreen(stage,{x:0,y:0}),b=onScreen(stage,{x:1920,y:1080});
 const box={l:Math.min(0,a.x),r:Math.max(W,b.x),t:Math.min(0,a.y),b:Math.max(H,b.y)};void scale;void framing;
 const fits=(t:{x:number;y:number})=>[[0,0],[W,0],[0,H],[W,H]].every(([vx,vy])=>{
  const dx=(vx-C.x-t.x)/s,dy=(vy-C.y-t.y)/s,ix=C.x+Math.cos(-th)*dx-Math.sin(-th)*dy,iy=C.y+Math.sin(-th)*dx+Math.cos(-th)*dy;
  return ix>=box.l-1&&ix<=box.r+1&&iy>=box.t-1&&iy<=box.b+1;});
 // Slide each axis only as far as the picture allows (a shot near the room's edge stops at the edge instead of
 // falling back toward the middle), then ease off a little more if the tilt still shows a corner.
 const span=(lo:number,hi:number,c:number,v:number)=>{const a=v-c-s*(hi-c),b=-c-s*(lo-c);return a<=b?[a,b]:[(a+b)/2,(a+b)/2];};
 const [xa,xb]=span(box.l,box.r,C.x,W),[ya,yb]=span(box.t,box.b,C.y,H);
 t={x:Math.max(xa,Math.min(xb,t.x)),y:Math.max(ya,Math.min(yb,t.y))};
 for(let i=0;i<12&&!fits(t);i++)t={x:t.x*.9,y:t.y*.9};
 if(!fits(t))t={x:0,y:0};
 return {s,x:t.x,y:t.y,rot};
}

/** Runs one deed scene. `ready` is when the room and both characters have loaded. */
export function useDeedCinema(scene:DeedScene|null,{ready}:{ready:boolean}){
 const fxSettings=useSceneFxSettings();
 const still=fxSettings.reduceMotion,flashing=fxSettings.flashing&&!still;
 const [status,setStatus]=useState<'waiting'|'playing'|'done'>(scene?'waiting':'done');
 const [cues,setCues]=useState<Record<CastId,{id:number;sequence:number}>>({maya:{id:1,sequence:1},jordan:{id:1,sequence:1}} as any);
 const [armed,setArmed]=useState<Partial<Record<CastId,boolean>>>({});
 // Who is drawn in front: you, unless your arm reaches toward them this beat (cinema.mjs WIDE).
 const [front,setFront]=useState<CastId>(CAST[scene?.front??'you']);
 const [talk,setTalk]=useState<string|null>(null);
 const [bursts,setBursts]=useState<Burst[]>([]);
 const [card,setCard]=useState<{title:boolean;strip:boolean}>({title:false,strip:false});
 const stage=useRef<SceneStage|null>(null),[staged,setStaged]=useState(false);
 const onStage=useCallback((s:SceneStage)=>{stage.current=s;setStaged(true);},[]);
 const A=useRef({tx:new Animated.Value(0),ty:new Animated.Value(0),s:new Animated.Value(1),rot:new Animated.Value(0),
  sx:new Animated.Value(0),sy:new Animated.Value(0),srot:new Animated.Value(0),punch:new Animated.Value(1),
  slide:new Animated.Value(0),bars:new Animated.Value(0),flash:new Animated.Value(0),fade:new Animated.Value(0),title:new Animated.Value(0),strip:new Animated.Value(0)}).current;
 const slide=useRef(0),seq=useRef(10),burstKey=useRef(0),lastFlash=useRef(-1e9),timers=useRef<ReturnType<typeof setTimeout>[]>([]),camAnim=useRef<Animated.CompositeAnimation|null>(null);
 const director=useMemo(()=>[{translateX:Animated.add(A.tx,A.sx)},{translateY:Animated.add(A.ty,A.sy)},{scale:Animated.multiply(A.s,A.punch)},
  {rotate:Animated.add(A.rot,A.srot).interpolate({inputRange:[-180,180],outputRange:['-180deg','180deg']})}],[A]);
 const offsets=useMemo(()=>({jordan:A.slide}),[A]);

 const camera=useCallback((e:any)=>{
  const st=stage.current;if(!st)return;
  const f=framingFor(st,still?{...e,tilt:0}:e,slide.current);
  camAnim.current?.stop();
  const to=(v:Animated.Value,x:number,ms:number,ease:(v:number)=>number)=>Animated.timing(v,{toValue:x,duration:ms,easing:ease,useNativeDriver:true});
  if(still||!e.dur){A.tx.setValue(f.x);A.ty.setValue(f.y);A.s.setValue(f.s);A.rot.setValue(f.rot);}
  const move=still||!e.dur?null:Animated.parallel([to(A.tx,f.x,e.dur,EASE[e.ease]??EASE.decel),to(A.ty,f.y,e.dur,EASE[e.ease]??EASE.decel),to(A.s,f.s,e.dur,EASE[e.ease]??EASE.decel),to(A.rot,f.rot,e.dur,EASE[e.ease]??EASE.decel)]);
  // A slow drift after the move keeps a held shot alive (Ken Burns): a few percent over the rest of the beat.
  const drift=!still&&e.drift&&e.rest>200?Animated.parallel([to(A.s,f.s*(1+e.drift),e.rest,EASE.linear),to(A.tx,f.x*(1+e.drift),e.rest,EASE.linear),to(A.ty,f.y*(1+e.drift),e.rest,EASE.linear)]):null;
  const all=[move,drift].filter(Boolean) as Animated.CompositeAnimation[];
  if(all.length){camAnim.current=Animated.sequence(all);camAnim.current.start();}
 },[A,still]);
 const hit=useCallback((e:any)=>{
  if(e.haptic)impactHaptic(e.haptic);
  if(still)return;
  if(e.shake){
   // Trauma squared: a light hit barely moves the picture, a heavy one rattles it; it dies away in about 0.3 s.
   const amp=16*e.shake*e.shake,rotAmp=1.1*e.shake*e.shake;let r=e.t*7+13;const rand=()=>((r=(r*16807)%2147483647)/2147483647)*2-1;
   const steps=[1,.75,.55,.38,.24,.12,0];
   const go=(v:Animated.Value,k:number)=>Animated.sequence(steps.map(d=>Animated.timing(v,{toValue:d?rand()*k*d:0,duration:42,easing:Easing.linear,useNativeDriver:true})));
   Animated.parallel([go(A.sx,amp),go(A.sy,amp),go(A.srot,rotAmp)]).start();
  }
  if(e.punch)Animated.sequence([Animated.timing(A.punch,{toValue:1+e.punch,duration:55,easing:Easing.out(Easing.quad),useNativeDriver:true}),
   Animated.timing(A.punch,{toValue:1,duration:280,easing:EASE.decel,useNativeDriver:true})]).start();
  const now=Date.now();
  if(e.flash&&flashing&&now-lastFlash.current>=500){lastFlash.current=now;A.flash.setValue(e.flash);Animated.timing(A.flash,{toValue:0,duration:150,easing:Easing.out(Easing.quad),useNativeDriver:true}).start();}
 },[A,still,flashing]);
 const burst=useCallback((e:any)=>{
  const st=stage.current;if(!st||still)return;
  const me=st.seats.find(s=>s.cast==='maya')!,u=1238*me.size*st.scale/1000,sl=slide.current;
  let p:{x:number;y:number},dir:1|-1=1,to:any;
  if(e.kind==='trail'){const w=worldOf(st,e.who,[290,330],sl);p=w;dir=w.dir;}
  else if(e.kind==='lunge'){const h=worldOf(st,e.who,[579.7,424],sl),t=worldOf(st,e.who,[780.7,403.8],sl);p=h;dir=h.dir;to={x:t.x*st.scale,y:t.y*st.scale};}
  else if(e.kind==='throw'){p=resolve(st,e.from,sl);const q=resolve(st,e.to,sl);to={x:q.x*st.scale,y:q.y*st.scale};}
  else if(e.kind==='arrow'){p=resolve(st,e.from,sl);dir=worldOf(st,'you',HEAD,sl).dir;if(e.to){const q=resolve(st,e.to,sl);to={x:q.x*st.scale,y:q.y*st.scale};}}
  else{p=resolve(st,e.on,sl);if(e.on?.who)dir=worldOf(st,e.on.who,HEAD,sl).dir;}
  const key=++burstKey.current;
  setBursts(list=>[...list,{key,kind:e.kind,x:p.x*st.scale,y:p.y*st.scale,u,dir,seed:key*977+e.t,big:e.big,rain:e.rain,warm:e.warm,ms:e.ms,
   ...(to?{to}:e.on?.sky?{to:{x:W(st)*.4,y:0}}:{})}]);
 },[still]);
 const doneBurst=useCallback((key:number)=>setBursts(list=>list.filter(b=>b.key!==key)),[]);

 const finish=useCallback((skipped:boolean)=>{
  timers.current.forEach(clearTimeout);timers.current=[];
  setTalk(null);setCard({title:false,strip:false});A.title.setValue(0);A.strip.setValue(0);A.fade.setValue(0);
  if(skipped)setBursts([]);
  Animated.timing(A.bars,{toValue:0,duration:450,easing:EASE.standard,useNativeDriver:true}).start();
  // Back to an easy two-shot for what they say to you.
  const st=stage.current;
  if(st){const f=framingFor(st,{shot:'two',zoom:1.06,tilt:0},slide.current);camAnim.current?.stop();
   Animated.parallel([A.tx,A.ty,A.s,A.rot].map((v,i)=>Animated.timing(v,{toValue:[f.x,f.y,f.s,0][i],duration:still?0:750,easing:EASE.standard,useNativeDriver:true}))).start();}
  setStatus('done');
 },[A,still]);

 // Roll: every event on its own timer from the moment the room and both characters are ready. It starts once; the timers
 // are cleared when the scene is skipped or the screen closes, never by the status change that starting it makes.
 const rolled=useRef(false);
 useEffect(()=>{
  if(!scene||rolled.current||!ready||!staged)return;
  rolled.current=true;
  setStatus('playing');
  const st=stage.current!;
  slide.current=0;A.slide.setValue(0);
  Animated.timing(A.bars,{toValue:1,duration:still?0:500,easing:EASE.decel,useNativeDriver:true}).start();
  const at=(ms:number,fn:()=>void)=>timers.current.push(setTimeout(fn,ms));
  const meSize=st.seats.find(s=>s.cast==='jordan')?.size??.6;
  for(const e of scene.timeline)at(e.t,()=>{
   switch(e.type){
    case 'cue':{const id=CAST[e.who as Who];setCues(c=>({...c,[id]:{id:e.move,sequence:++seq.current}}));if(e.sword!==undefined)setArmed(a=>({...a,[id]:e.sword}));break;}
    case 'front':setFront(CAST[e.who as Who]);break;
    case 'talk':setTalk(e.who);break;
    case 'cam':camera(e);break;
    case 'fx':burst(e);break;
    case 'sfx':sceneSound(e.name);break;
    case 'hit':hit(e);break;
    case 'gap':{const dx=(e.gap-scene.gap)*.66*meSize*(scene.swap?-1:1);slide.current=dx;Animated.timing(A.slide,{toValue:dx,duration:still?0:e.ms,easing:EASE.standard,useNativeDriver:true}).start();break;}
    case 'fade':Animated.sequence([Animated.timing(A.fade,{toValue:1,duration:e.ms*.4,easing:EASE.accel,useNativeDriver:true}),Animated.delay(e.ms*.2),
     Animated.timing(A.fade,{toValue:0,duration:e.ms*.4,easing:EASE.decel,useNativeDriver:true})]).start();break;
    case 'title':setCard(c=>({...c,title:true}));Animated.sequence([Animated.timing(A.title,{toValue:1,duration:450,easing:EASE.decel,useNativeDriver:true}),Animated.delay(1500),
     Animated.timing(A.title,{toValue:0,duration:400,easing:EASE.accel,useNativeDriver:true})]).start();break;
    case 'strip':setCard(c=>({...c,strip:true}));Animated.sequence([Animated.timing(A.strip,{toValue:1,duration:420,easing:EASE.decel,useNativeDriver:true}),Animated.delay(1700),
     Animated.timing(A.strip,{toValue:0,duration:380,easing:EASE.accel,useNativeDriver:true})]).start();break;
    case 'end':finish(false);break;
   }
  });
 },[scene,ready,staged]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>()=>{timers.current.forEach(clearTimeout);camAnim.current?.stop();},[]);

 const playing=status==='playing'||status==='waiting';
 const scripted:Partial<ScriptedScene>|null=scene?{front,cues:cues as any,armed,facing:scene.facing as any,spacing:scene.spacing,swap:scene.swap,offsets:offsets as any,director,onStage,
  camera:{shot:'two'},overlay:(stage:SceneStage)=><>{scene.set.length?<SetPieces stage={stage} set={scene.set} front/>:null}<DeedFX bursts={bursts} onDone={doneBurst}/></>}:null;
 return {playing:!!scene&&playing,done:!scene||status==='done',talk,scripted,skip:()=>{if(status==='playing')finish(true);},A,card};
}
const W=(st:SceneStage)=>st.width/st.scale;

/** The letterbox, the place card, the partner's name, the flash and the dip to black, over the scene. */
export function DeedChrome({cine,scene,place,partner,role,insets}:{cine:ReturnType<typeof useDeedCinema>;scene:DeedScene;place:string;partner:string;role:string|null;insets:{top:number;bottom:number}}){
 const {A,card}=cine;
 const bar=(top:boolean)=>({position:'absolute' as const,left:0,right:0,[top?'top':'bottom']:0,height:top?Math.max(54,insets.top+34):Math.max(54,insets.bottom+40),backgroundColor:'#000',
  transform:[{translateY:A.bars.interpolate({inputRange:[0,1],outputRange:[top?-120:120,0]})}]});
 return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
  <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#000',opacity:A.fade}]}/>
  <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#FFF6E0',opacity:A.flash}]}/>
  <Animated.View pointerEvents="none" style={bar(true)}/>
  <Animated.View pointerEvents="none" style={bar(false)}/>
  {card.title?<Animated.View pointerEvents="none" style={[k.title,{top:Math.max(70,insets.top+48),opacity:A.title,transform:[{translateY:A.title.interpolate({inputRange:[0,1],outputRange:[-10,0]})}]}]}>
   <Text translate={false} style={k.kicker}>{place.toUpperCase()}</Text>
   <Text style={k.where}>{scene.where}</Text>
   <View style={k.rule}/>
  </Animated.View>:null}
  {card.strip?<Animated.View pointerEvents="none" style={[k.strip,{bottom:Math.max(70,insets.bottom+56),opacity:A.strip,transform:[{translateX:A.strip.interpolate({inputRange:[0,1],outputRange:[-40,0]})}]}]}>
   <LinearGradient colors={['rgba(20,12,6,.88)','rgba(20,12,6,.55)','rgba(20,12,6,0)']} start={{x:0,y:0}} end={{x:1,y:0}} style={k.stripBg}>
    <View style={k.stripBar}/>
    <View><Text translate={false} style={k.name}>{partner}</Text>{role?<Text style={k.role}>{role}</Text>:null}</View>
   </LinearGradient>
  </Animated.View>:null}
  {cine.playing?<Pressable accessibilityRole="button" accessibilityLabel="Skip the scene" onPress={cine.skip} style={StyleSheet.absoluteFill}>
   <Text style={[k.skip,{bottom:Math.max(16,insets.bottom+10)}]}>Skip ›</Text>
  </Pressable>:null}
 </View>;
}

/** Onlookers: still cutouts of named people from the rig (PortraitCache poses), a step behind you, in the room. */
export function Onlookers({stage,looks,cheer}:{stage:SceneStage;looks:Appearance[];cheer:boolean}){
 const me=stage.seats.find(s=>s.cast==='maya'),them=stage.seats.find(s=>s.cast==='jordan');
 if(!me||!them)return null;
 // A step behind, in the space between the two of you, where the two-shot frames them (the edges of a phone-wide frame
 // are cut by every closer shot). Each faces you.
 const mine=me.x+396*me.size,theirs=them.x+396*them.size,mid=(mine+theirs)/2,d=Math.abs(theirs-mine);
 const spots=looks.length>1?[mid+d*.22,mid-d*.22]:[mid];
 return <>{looks.slice(0,2).map((look,i)=><Onlooker key={i} look={look} x={spots[i]} seat={i===0?them:me} scale={stage.scale} pose={cheer?CHEER:STAND[i%2]} flip={spots[i]>mine}/>)}</>;
}
/** Props cut from the Realms' rooms (scripts/build-deed-set.py), each with the pixel that goes on its anchor (the anvil's
 * face, the pell's sack, the table top), the pixel row of its foot, and how much narrower it's drawn. */
const SET={
 // The anvil stands in front of the smith, who works behind it, and the Gwent table in front of the two players, who
 // stand at it; the pell stands behind you, where the blade and the arrow land.
 anvil:{src:require('../../../assets/fx/deed/set-anvil.webp'),w:260,h:290,ax:115,ay:40,floor:283,squash:.78,front:true},
 dummy:{src:require('../../../assets/fx/deed/set-dummy.webp'),w:300,h:505,ax:147,ay:173,floor:500,squash:1,front:false},
 table:{src:require('../../../assets/fx/deed/set-table.webp'),w:440,h:305,ax:217,ay:60,floor:295,squash:.85,front:true},
};
/** The rig's floor line: where the soles meet the ground, in artboard units. */
const FLOOR=972;
/** The scene's set pieces, standing on the floor with their anchor where the hammer, the blade or the arrow lands. */
export function SetPieces({stage,set,front=false}:{stage:SceneStage;set:SetPiece[];front?:boolean}){
 return <>{set.filter(piece=>SET[piece.prop].front===front).map((piece,i)=>{
  const def=SET[piece.prop],a=worldOf(stage,piece.who,piece.at,0),f=worldOf(stage,piece.who,[piece.at[0],FLOOR],0);
  const k=(f.y-a.y)/(def.floor-def.ay),kx=k*def.squash,s=stage.scale;
  return <Image key={i} source={def.src} resizeMode="stretch" style={{position:'absolute',left:(a.x-def.ax*kx)*s,top:(a.y-def.ay*k)*s,width:def.w*kx*s,height:def.h*k*s}}/>;
 })}</>;
}
const STAND:Pose[]=[{action:40,at:.6},{action:39,at:.5}],CHEER:Pose={action:16,at:.8};
function Onlooker({look,x,seat,scale,pose,flip}:{look:Appearance;x:number;seat:{y:number;size:number};scale:number;pose:Pose;flip:boolean}){
 const [uri,setUri]=useState<string|null>(()=>cachedPose(look,pose)||cachedPose(look,STAND[0]));
 useEffect(()=>{let live=true;const ready=cachedPose(look,pose);if(ready){setUri(ready);return;}
  requestPose(look,pose).then(u=>{if(live)setUri(u);}).catch(()=>{});return()=>{live=false;};},[look,pose]);
 const fade=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(uri)Animated.timing(fade,{toValue:1,duration:400,useNativeDriver:true}).start();},[uri,fade]);
 if(!uri)return null;
 // A step further back than the two of you: smaller, standing higher, darker.
 const k=.76,h=1238*seat.size*k*scale,w=h*484/770,bottom=(seat.y+1238*seat.size-38*seat.size-1238*seat.size*.07)*scale;
 return <Animated.View pointerEvents="none" style={{position:'absolute',left:x*scale-w/2,top:bottom-h,width:w,height:h,opacity:fade,transform:[{scaleX:flip?-1:1}]}}>
  <Image source={{uri}} resizeMode="contain" style={{width:w,height:h}}/>
  <Image source={{uri}} resizeMode="contain" style={{position:'absolute',width:w,height:h,tintColor:'#1A120B',opacity:.36}}/>
 </Animated.View>;
}

const k=StyleSheet.create({
 title:{position:'absolute',left:24,right:24,alignItems:'center'},
 kicker:{color:'#E9C46A',fontFamily:'GLSansBold',fontSize:12,letterSpacing:4,textShadowColor:'#000',textShadowRadius:6,textShadowOffset:{width:0,height:1}},
 where:{color:'#FFF8EA',fontFamily:'FWDisplay',fontSize:28,textAlign:'center',marginTop:4,textShadowColor:'#000',textShadowRadius:10,textShadowOffset:{width:0,height:2}},
 rule:{marginTop:8,width:64,height:2,backgroundColor:'#E9C46A',opacity:.85},
 strip:{position:'absolute',left:0},
 stripBg:{flexDirection:'row',alignItems:'center',paddingVertical:10,paddingLeft:18,paddingRight:64,gap:12},
 stripBar:{width:4,height:38,backgroundColor:'#E9C46A',borderRadius:2},
 name:{color:'#FFF8EA',fontFamily:'FWDisplay',fontSize:22},
 role:{color:'#E8DCC4',fontFamily:'GLSans',fontSize:13,marginTop:1},
 skip:{position:'absolute',right:18,color:'rgba(255,248,234,.75)',fontFamily:'GLSansBold',fontSize:13,letterSpacing:1},
});
