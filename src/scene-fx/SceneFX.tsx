import {memo,useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Image,StyleSheet,View,type ViewStyle} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {MOODS,STROBE_CYCLE_MS,STROBE_FLASHES,STROBE_FLASH_MS,STROBE_PEAK,type MoodId,type ParticleKind} from './moods.mjs';
import {useSceneFxSettings} from './settings';

// Lighting, colour grading and particles drawn over an action scene (moods.mjs says what each room gets).
// Everything is screen-space, ignores touches, and animates on the native driver. Strobes and camera flashes respect
// the "Flashing lights" setting and Reduce Motion (which also stills the particles and beams).
const GLOW=require('../../assets/fx/glow.webp'),BEAM=require('../../assets/fx/beam.webp'),SPARK=require('../../assets/fx/spark.webp'),
 BUBBLE=require('../../assets/fx/bubble.webp'),DROP=require('../../assets/fx/drop.png'),VIGNETTE=require('../../assets/fx/vignette.webp');

const blend=(mode:string)=>({mixBlendMode:mode} as unknown as ViewStyle);
function rng(seed:number){let v=Math.abs(Math.floor(seed))%2147483647||7;return ()=>(v=v*16807%2147483647)/2147483647;}

/** A 0 → 1 value that repeats forever (or rests at `rest` when still). */
function useLoop(ms:number,{delay=0,still=false,rest=.5,yoyo=false}:{delay?:number;still?:boolean;rest?:number;yoyo?:boolean}={}){
 const v=useRef(new Animated.Value(still?rest:0)).current;
 useEffect(()=>{
  if(still){v.setValue(rest);return;}
  v.setValue(0);
  const one=yoyo?Animated.sequence([Animated.timing(v,{toValue:1,duration:ms/2,easing:Easing.inOut(Easing.sin),useNativeDriver:true}),Animated.timing(v,{toValue:0,duration:ms/2,easing:Easing.inOut(Easing.sin),useNativeDriver:true})])
   :Animated.timing(v,{toValue:1,duration:ms,easing:Easing.linear,useNativeDriver:true});
  const anim=Animated.sequence([Animated.delay(delay),Animated.loop(one)]);anim.start();return()=>anim.stop();
 },[ms,delay,still,rest,yoyo,v]);
 return v;
}

type Size={w:number;h:number};

function Beam({color,i,count,size,sweep,opacity,still}:{color:string;i:number;count:number;size:Size;sweep:number;opacity:number;still:boolean}){
 const t=useLoop(5200+i*1300,{delay:i*400,still,yoyo:true});
 const w=size.w*.55,h=size.h*1.25,x=size.w*((i+.5)/count)-w/2;
 const dir=i%2?1:-1;
 const rotate=t.interpolate({inputRange:[0,1],outputRange:[`${-sweep*dir}deg`,`${sweep*dir}deg`]});
 return <View style={[{position:'absolute',left:x,top:-size.h*.08,width:w,height:h},blend('screen')]}>
  <Animated.Image source={BEAM} resizeMode="stretch" style={{width:w,height:h,tintColor:color,opacity,transformOrigin:'top',transform:[{rotate}]} as any}/>
 </View>;
}

function Glow({color,i,size,pulse,opacity,still,seed}:{color:string;i:number;size:Size;pulse:number;opacity:number;still:boolean;seed:number}){
 const r=useMemo(()=>rng(seed*13+i*101),[seed,i]);
 const spot=useMemo(()=>({x:r(),y:.1+r()*.5,d:.7+r()*.5}),[r]);
 const t=useLoop(pulse*2000,{delay:i*pulse*600,still,yoyo:true});
 const d=size.w*spot.d;
 const o=t.interpolate({inputRange:[0,1],outputRange:[opacity*.55,opacity]});
 return <View style={[{position:'absolute',left:size.w*spot.x-d/2,top:size.h*spot.y-d/2,width:d,height:d},blend('screen')]}>
  <Animated.Image source={GLOW} resizeMode="stretch" style={{width:d,height:d,tintColor:color,opacity:o}}/>
 </View>;
}

function Sun({color,size,still}:{color:string;size:Size;still:boolean}){
 const t=useLoop(9000,{still,yoyo:true});
 const d=size.w*1.5;
 return <View style={[{position:'absolute',left:size.w*.45,top:-d*.55,width:d,height:d},blend('screen')]}>
  <Animated.Image source={GLOW} resizeMode="stretch" style={{width:d,height:d,tintColor:color,opacity:t.interpolate({inputRange:[0,1],outputRange:[.35,.55]})}}/>
 </View>;
}

function Caustics({size,still}:{size:Size;still:boolean}){
 return <View style={[StyleSheet.absoluteFill,blend('screen')]}>
  {[0,1,2,3,4].map(i=><Caustic key={i} i={i} size={size} still={still}/>)}
 </View>;
}
function Caustic({i,size,still}:{i:number;size:Size;still:boolean}){
 const t=useLoop(3400+i*700,{delay:i*300,still,yoyo:true});
 const w=size.w*.7,h=size.h*.07;
 return <Animated.Image source={GLOW} resizeMode="stretch" style={{position:'absolute',left:size.w*(i/4)-w/2,top:size.h*(.78+(i%3)*.06),width:w,height:h,tintColor:'#aaf6ff',
  opacity:t.interpolate({inputRange:[0,1],outputRange:[.12,.4]}),transform:[{translateX:t.interpolate({inputRange:[0,1],outputRange:[-size.w*.06,size.w*.06]})},{scaleY:t.interpolate({inputRange:[0,1],outputRange:[.7,1.3]})}]}}/>;
}

/** One particle. Each kind moves in its own way across one loop of its timer. */
function Particle({kind,color,i,size,still,seed}:{kind:ParticleKind;color:string;i:number;size:Size;still:boolean;seed:number}){
 const p=useMemo(()=>{const r=rng(seed*7919+i*131+kind.length*17);return {x:r(),y:r(),s:r(),d:r(),w:r()};},[seed,i,kind]);
 const base={haze:18000,sparkle:2200,motes:14000,chalk:8000,spray:1500,bubbles:5200,steam:6000,rain:900,fireflies:7000,pollen:12000,confetti:4000}[kind];
 const t=useLoop(base*(.7+p.d*.6),{delay:p.w*base,still,rest:p.y});
 const {w:W,h:H}=size;
 const twinkle=t.interpolate({inputRange:[0,.25,.5,1],outputRange:[0,1,0,0]});
 const fadeInOut=t.interpolate({inputRange:[0,.15,.85,1],outputRange:[0,1,1,0]});
 let source=GLOW,dim=6,style:any={},o:any=fadeInOut,tint=color,mode='screen';
 switch(kind){
  case 'haze':{dim=W*(.6+p.s*.5);o=t.interpolate({inputRange:[0,.5,1],outputRange:[.06,.16,.06]});
   style={left:W*p.x-dim/2,top:H*(.15+p.y*.5)-dim/2,transform:[{translateX:t.interpolate({inputRange:[0,1],outputRange:[-W*.15,W*.15]})},{scaleY:.55}]};break;}
  case 'sparkle':{source=SPARK;dim=8+p.s*16;o=twinkle;
   style={left:W*p.x,top:H*(.05+p.y*.7),transform:[{scale:t.interpolate({inputRange:[0,.25,.5,1],outputRange:[.3,1,.3,.3]})},{rotate:t.interpolate({inputRange:[0,1],outputRange:['0deg','90deg']})}]};break;}
  case 'motes':{dim=3+p.s*5;o=t.interpolate({inputRange:[0,.2,.8,1],outputRange:[0,.7,.7,0]});
   style={left:W*p.x,top:H*(.2+p.y*.6),transform:[{translateY:t.interpolate({inputRange:[0,1],outputRange:[0,-H*.12]})},{translateX:t.interpolate({inputRange:[0,.5,1],outputRange:[0,W*.03,0]})}]};break;}
  case 'chalk':{dim=3+p.s*7;tint=color;o=t.interpolate({inputRange:[0,.2,.7,1],outputRange:[0,.75,.4,0]});
   style={left:W*p.x,top:H*(.45+p.y*.45),transform:[{translateY:t.interpolate({inputRange:[0,1],outputRange:[0,-H*.3]})},{translateX:t.interpolate({inputRange:[0,1],outputRange:[0,(p.w-.5)*W*.15]})}]};break;}
  case 'spray':{source=SPARK;dim=6+p.s*10;o=twinkle;style={left:W*p.x,top:H*(.55+p.y*.4),transform:[{scale:t.interpolate({inputRange:[0,.25,.5,1],outputRange:[.2,1,.2,.2]})}]};break;}
  case 'bubbles':{source=BUBBLE;dim=7+p.s*12;mode='normal';o=t.interpolate({inputRange:[0,.1,.8,1],outputRange:[0,.75,.6,0]});
   style={left:W*p.x,top:H*.95,transform:[{translateY:t.interpolate({inputRange:[0,1],outputRange:[0,-H*(.3+p.y*.25)]})},{translateX:t.interpolate({inputRange:[0,.25,.5,.75,1],outputRange:[0,6,0,-6,0]})}]};break;}
  case 'steam':{dim=60+p.s*70;mode='normal';o=t.interpolate({inputRange:[0,.3,1],outputRange:[0,.22,0]});
   style={left:W*(.15+p.x*.7)-dim/2,top:H*(.55+p.y*.2),transform:[{translateY:t.interpolate({inputRange:[0,1],outputRange:[0,-H*.22]})},{scale:t.interpolate({inputRange:[0,1],outputRange:[.5,1.6]})}]};break;}
  case 'rain':{source=DROP;dim=26+p.s*18;mode='normal';o=.45;
   style={left:W*p.x,top:-dim,width:2,transform:[{translateY:t.interpolate({inputRange:[0,1],outputRange:[0,H+dim*2]})},{rotate:'12deg'}]};break;}
  case 'fireflies':{dim=5+p.s*6;o=t.interpolate({inputRange:[0,.2,.35,.5,.65,.8,1],outputRange:[0,.9,.3,.9,.2,.8,0]});
   style={left:W*p.x,top:H*(.1+p.y*.75),transform:[{translateX:t.interpolate({inputRange:[0,.5,1],outputRange:[0,(p.w-.5)*W*.2,0]})},{translateY:t.interpolate({inputRange:[0,.5,1],outputRange:[0,-H*.05,0]})}]};break;}
  case 'pollen':{dim=3+p.s*4;o=t.interpolate({inputRange:[0,.2,.8,1],outputRange:[0,.8,.8,0]});
   style={left:W*p.x,top:H*(.1+p.y*.7),transform:[{translateX:t.interpolate({inputRange:[0,1],outputRange:[-W*.08,W*.12]})},{translateY:t.interpolate({inputRange:[0,.5,1],outputRange:[0,H*.04,H*.02]})}]};break;}
  case 'confetti':{source=SPARK;dim=10;break;}
 }
 const width=style.width??dim;
 return <View pointerEvents="none" style={[{position:'absolute',left:style.left,top:style.top,width,height:dim},mode!=='normal'&&blend(mode)]}>
  <Animated.Image source={source} resizeMode="stretch" style={{width,height:dim,tintColor:tint,opacity:still?(typeof o==='number'?o:.5):o,transform:still?undefined:style.transform}}/>
 </View>;
}

/** A soft white veil that pulses in short bursts, never more than two flashes a second (moods.mjs STROBE_*). */
function Strobe(){
 const v=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  const steps:Animated.CompositeAnimation[]=[];let at=0;
  for(const t of STROBE_FLASHES){
   steps.push(Animated.delay(t-at));
   steps.push(Animated.timing(v,{toValue:STROBE_PEAK,duration:30,useNativeDriver:true}));
   steps.push(Animated.timing(v,{toValue:0,duration:STROBE_FLASH_MS-30,easing:Easing.out(Easing.quad),useNativeDriver:true}));
   at=t+STROBE_FLASH_MS;
  }
  steps.push(Animated.delay(STROBE_CYCLE_MS-at));
  const anim=Animated.loop(Animated.sequence(steps));anim.start();return()=>anim.stop();
 },[v]);
 return <Animated.View style={[StyleSheet.absoluteFill,{backgroundColor:'#fff6ff',opacity:v}]}/>;
}

/** Paparazzi flashes: small bursts at the picture's edges, about one a second in all. */
function CameraFlashes({size,seed}:{size:Size;seed:number}){
 const spots=useMemo(()=>{const r=rng(seed+5);return [0,1,2].map(i=>({x:i===1?.88+r()*.08:r()*.12,y:.25+r()*.45,delay:i*1000+r()*300}));},[seed]);
 return <>{spots.map((s,i)=><CameraFlash key={i} {...s} size={size}/>)}</>;
}
function CameraFlash({x,y,delay,size}:{x:number;y:number;delay:number;size:Size}){
 const v=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  const anim=Animated.sequence([Animated.delay(delay),Animated.loop(Animated.sequence([
   Animated.timing(v,{toValue:1,duration:40,useNativeDriver:true}),Animated.timing(v,{toValue:0,duration:220,useNativeDriver:true}),Animated.delay(2740)]))]);
  anim.start();return()=>anim.stop();
 },[v,delay]);
 const d=size.w*.32;
 return <View style={[{position:'absolute',left:size.w*x-d/2,top:size.h*y-d/2,width:d,height:d},blend('screen')]}>
  <Animated.Image source={GLOW} resizeMode="stretch" style={{width:d,height:d,tintColor:'#ffffff',opacity:v.interpolate({inputRange:[0,1],outputRange:[0,.85]})}}/>
 </View>;
}

/**
 * The scene's light and air. `mood` from moodFor(); `energy` 0–1 adds more light and particles for a bigger moment.
 * Put it over the picture and under the words.
 */
export const SceneFX=memo(function SceneFX({mood,energy=.5,seed=1,style}:{mood:MoodId|null|undefined;energy?:number;seed?:number;style?:ViewStyle}){
 const [size,setSize]=useState<Size>({w:0,h:0});
 const settings=useSceneFxSettings();
 const m=mood?MOODS[mood]:null;
 const still=settings.reduceMotion,flashing=settings.flashing&&!settings.reduceMotion;
 const boost=.75+Math.max(0,Math.min(1,energy))*.5;
 return <View pointerEvents="none" style={[StyleSheet.absoluteFill,style]} onLayout={e=>{const {width,height}=e.nativeEvent.layout;if(width!==size.w||height!==size.h)setSize({w:width,h:height});}}>
  {m&&size.w?<>
   <View style={[StyleSheet.absoluteFill,{backgroundColor:m.grade.color,opacity:m.grade.opacity},blend(m.grade.blend)]}/>
   {m.wash?<LinearGradient colors={[m.wash.top,'#00000000','#00000000',m.wash.bottom]} locations={[0,.35,.6,1]} style={StyleSheet.absoluteFill}/>:null}
   {m.sun?<Sun color={m.sun} size={size} still={still}/>:null}
   {m.glows?Array.from({length:m.glows.count},(_,i)=>m.glows!.colors[i%m.glows!.colors.length]).map((c,i)=><Glow key={'g'+i} color={c} i={i} size={size} pulse={m.glows!.pulse} opacity={m.glows!.opacity*boost} still={still} seed={seed}/>):null}
   {m.beams?Array.from({length:m.beams.count},(_,i)=><Beam key={'b'+i} color={m.beams!.colors[i%m.beams!.colors.length]} i={i} count={m.beams!.count} size={size} sweep={m.beams!.sweep} opacity={m.beams!.opacity*boost} still={still}/>):null}
   {m.caustics?<Caustics size={size} still={still}/>:null}
   {m.particles.flatMap(({kind,count,colors})=>Array.from({length:Math.round(count*boost)},(_,i)=><Particle key={kind+i} kind={kind} color={colors[i%colors.length]} i={i} size={size} still={still} seed={seed}/>))}
   {m.strobe&&flashing?<Strobe/>:null}
   {m.flashes&&flashing?<CameraFlashes size={size} seed={seed}/>:null}
   <Image source={VIGNETTE} resizeMode="stretch" style={[StyleSheet.absoluteFill,{width:size.w,height:size.h,opacity:m.vignette}]}/>
  </>:null}
 </View>;
});
