import {memo,useEffect,useMemo,useRef} from 'react';
import {Animated,Easing,Image,View} from 'react-native';

// The deed scenes' particle bursts (templates.mjs fx kinds). Each burst is drawn in the room's own coordinates, so it
// zooms and shakes with the camera, and lands where the blade, the purse or the tankard is (DeedCinema.tsx works the
// point out from deed-anchors.json and the seats). One Animated value drives a whole burst on the native driver; every
// particle's path is a few samples of a throw under gravity, so they arc instead of sliding.
// Sizes are in `u`: a thousandth of a character's box height on screen (one rig unit is 0.533 u). A slash trail is
// placed by the centre of its arc (the sword shoulder), the others by the point they burst from.
const SPR={
 streak:require('../../../assets/fx/deed/streak.webp'),swoosh:require('../../../assets/fx/deed/swoosh.webp'),puff:require('../../../assets/fx/deed/puff.webp'),
 star:require('../../../assets/fx/deed/star.webp'),ring:require('../../../assets/fx/deed/ring.webp'),coin:require('../../../assets/fx/deed/coin.webp'),
 chip:require('../../../assets/fx/deed/chip.webp'),arrow:require('../../../assets/fx/deed/arrow.webp'),flake:require('../../../assets/fx/deed/flake.webp'),petal:require('../../../assets/fx/deed/petal.webp'),
 glow:require('../../../assets/fx/glow.webp'),bubble:require('../../../assets/fx/bubble.webp'),
};
type Sprite=keyof typeof SPR;
export type Burst={key:number;kind:string;x:number;y:number;u:number;dir:1|-1;seed:number;
 /** A second point: where a thrown snowball lands, the far end of a lunge, how far the sky reaches. */
 to?:{x:number;y:number};big?:boolean;rain?:boolean;warm?:boolean;ms?:number};

function rng(seed:number){let v=Math.abs(Math.floor(seed))%2147483647||7;return ()=>(v=v*16807%2147483647)/2147483647;}
/** A particle: a sprite thrown from (0,0) at (vx,vy) px/s with gravity g px/s², spinning, scaling and fading. */
type P={sprite:Sprite;w:number;h:number;vx:number;vy:number;g:number;delay?:number;life?:number;spin?:number;rot?:number;
 scale?:[number,number,number];fade?:[number,number,number];tint?:string;flipX?:boolean;sway?:number;x0?:number;y0?:number;align?:boolean};
const STEPS=[0,.15,.3,.5,.7,.85,1];

function Particle({p,t,life}:{p:P;t:Animated.Value;life:number}){
 // Local time: this particle starts at `delay` and lasts `life` of the burst's whole length.
 const d=(p.delay??0)/life,l=(p.life??life)/life,end=Math.min(1,d+l);
 const input=[0,...STEPS.map(s=>d+(end-d)*s),1].filter((v,i,a)=>i===0||v>a[i-1]+1e-6);
 const local=(v:number)=>Math.max(0,Math.min(1,(v-d)/Math.max(1e-6,end-d)));
 const secs=(v:number)=>local(v)*(p.life??life)/1000;
 const x=input.map(v=>(p.x0??0)+p.vx*secs(v)+(p.sway?Math.sin(secs(v)*5)*p.sway:0)),y=input.map(v=>(p.y0??0)+p.vy*secs(v)+.5*p.g*secs(v)**2);
 const [s0,s1,s2]=p.scale??[1,1,1],[f0,f1,f2]=p.fade??[1,1,0];
 const tri=(a:number,b:number,c:number)=>input.map(v=>{const k=local(v);return v<d?0:k<.3?a+(b-a)*k/.3:b+(c-b)*(k-.3)/.7;});
 const opacity=t.interpolate({inputRange:input,outputRange:input.map((v,i)=>v<d||v>end?0:tri(f0,f1,f2)[i])});
 const angle=p.align?Math.atan2(p.vy,p.vx)*180/Math.PI:(p.rot??0);
 const rotate=t.interpolate({inputRange:input,outputRange:input.map(v=>`${angle+(p.spin??0)*secs(v)}deg`)});
 return <Animated.Image source={SPR[p.sprite]} resizeMode="stretch" style={{position:'absolute',left:-p.w/2,top:-p.h/2,width:p.w,height:p.h,
  ...(p.tint?{tintColor:p.tint}:{}),opacity,transform:[{translateX:t.interpolate({inputRange:input,outputRange:x})},{translateY:t.interpolate({inputRange:input,outputRange:y})},
   {rotate},{scale:t.interpolate({inputRange:input,outputRange:tri(s0,s1,s2)})},...(p.flipX?[{scaleX:-1}]:[])]}}/>;
}

/** The particles of one burst kind. */
function particles(b:Burst):{life:number;list:P[]}{
 const r=rng(b.seed),u=b.u,R=(a:number,c:number)=>a+(c-a)*r(),dir=b.dir;
 const many=(n:number,f:(i:number)=>P)=>Array.from({length:n},(_,i)=>f(i));
 switch(b.kind){
  case 'sparks':{const n=b.big?22:16;return {life:520,list:[
   {sprite:'glow',w:330*u,h:330*u,vx:0,vy:0,g:0,life:200,scale:[.4,1.1,1.3],fade:[1,.9,0],tint:'#FFC060'},
   ...many(n,()=>{const a=R(-Math.PI*.95,Math.PI*.15)+(r()<.3?Math.PI:0),sp=R(300,780)*u;
    return {sprite:'streak' as Sprite,w:R(40,70)*u,h:5*u,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:900*u,life:R(260,480),align:true,scale:[1,1,.4] as [number,number,number],fade:[1,1,0] as [number,number,number],tint:r()<.5?'#FFE6A0':'#FFB040'};}),
  ]};}
  case 'impact':return {life:320,list:[
   {sprite:'ring',w:180*u,h:180*u,vx:0,vy:0,g:0,scale:[.25,.9,1.25],fade:[.9,.6,0]},
   {sprite:'glow',w:220*u,h:220*u,vx:0,vy:0,g:0,life:180,scale:[.5,1,1.1],fade:[.8,.5,0],tint:'#FFFFFF'},
   ...many(7,i=>{const a=i/7*Math.PI*2+R(-.2,.2),sp=R(380,620)*u;return {sprite:'streak' as Sprite,w:44*u,h:4*u,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:0,life:220,align:true,fade:[1,.8,0] as [number,number,number]};}),
  ]};
  case 'ring':return {life:300,list:[{sprite:'ring',w:200*u,h:200*u,vx:0,vy:0,g:0,scale:[.2,.85,1.3],fade:[1,.6,0],tint:'#FFF2D0'}]};
  case 'trail':return {life:240,list:[{sprite:'swoosh',w:445*u,h:278*u,vx:0,vy:0,g:0,x0:dir*64.6*u,y0:-138.6*u,rot:25*dir,flipX:dir<0,scale:[.92,1,1.04],fade:[0,.85,0],tint:'#FFF6E0'}]};
  case 'lunge':return {life:200,list:[{sprite:'streak',w:(b.to?Math.hypot(b.to.x-b.x,b.to.y-b.y):170*u)*1.1,h:10*u,vx:0,vy:0,g:0,
   x0:b.to?(b.to.x-b.x)/2:0,y0:b.to?(b.to.y-b.y)/2:0,rot:b.to?Math.atan2(b.to.y-b.y,b.to.x-b.x)*180/Math.PI:0,fade:[0,.9,0],tint:'#FFF6E0'}]};
  case 'coins':return {life:950,list:[
   ...many(b.rain?12:9,()=>b.rain?{sprite:'coin' as Sprite,w:34*u,h:34*u,vx:R(-120,120)*u,vy:R(0,120)*u,g:1400*u,x0:R(-200,200)*u,y0:R(-60,0)*u,delay:R(0,300),life:R(550,700),spin:R(-500,500),
     scale:[1,1,1] as [number,number,number],fade:[1,1,0] as [number,number,number]}
    :{sprite:'coin' as Sprite,w:30*u,h:30*u,vx:R(-260,260)*u,vy:R(-760,-480)*u,g:2100*u,life:R(620,880),spin:R(-720,720),scale:[.6,1,.9] as [number,number,number],fade:[1,1,0] as [number,number,number]}),
   {sprite:'glow',w:200*u,h:200*u,vx:0,vy:0,g:0,life:260,scale:[.4,1,1.2],fade:[.8,.5,0],tint:'#FFD25A'},
  ]};
  case 'glint':return {life:620,list:many(3,i=>({sprite:'star' as Sprite,w:70*u,h:70*u,vx:0,vy:0,g:0,x0:R(-30,30)*u,y0:R(-30,30)*u,delay:i*120,life:380,spin:90,scale:[0,1,0] as [number,number,number],fade:[1,1,.2] as [number,number,number],tint:i%2?'#FFF3C0':'#FFFFFF'}))};
  case 'gleam':return {life:700,list:[
   {sprite:'glow',w:160*u,h:160*u,vx:0,vy:0,g:0,scale:[.3,1,.4],fade:[0,.9,0],tint:'#FFF2C8'},
   {sprite:'star',w:150*u,h:150*u,vx:0,vy:0,g:0,spin:120,scale:[0,1.2,0],fade:[1,1,.3]}]};
  case 'foam':return {life:700,list:many(12,()=>{const a=R(-Math.PI*.9,-Math.PI*.1),sp=R(160,420)*u;
   return {sprite:(r()<.6?'bubble':'puff') as Sprite,w:R(14,30)*u,h:R(14,30)*u,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:1300*u,life:R(420,650),scale:[.6,1,.8] as [number,number,number],fade:[1,1,0] as [number,number,number],tint:'#FFF8E6'};})};
  case 'embers':return {life:1500,list:many(14,()=>({sprite:'glow' as Sprite,w:R(10,18)*u,h:R(10,18)*u,vx:R(-40,40)*u,vy:R(-260,-140)*u,g:0,x0:R(-90,90)*u,y0:R(-20,40)*u,
   delay:R(0,500),life:R(800,1100),sway:R(4,10)*u,scale:[.6,1,.4] as [number,number,number],fade:[0,1,0] as [number,number,number],tint:r()<.5?'#FF8A2A':'#FFC04A'}))};
  case 'magic':return {life:1000,list:[
   {sprite:'glow',w:260*u,h:260*u,vx:0,vy:0,g:0,life:420,scale:[.3,1,1.2],fade:[.9,.6,0],tint:'#C7B0FF'},
   ...many(16,i=>{const a=i/16*Math.PI*2,sp=R(220,460)*u;return {sprite:'star' as Sprite,w:R(26,44)*u,h:R(26,44)*u,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-120*u,g:220*u,
    delay:R(0,120),life:R(600,850),spin:R(180,360),scale:[0,1,.2] as [number,number,number],fade:[1,1,0] as [number,number,number],tint:i%2?'#B8A6FF':'#FFE08A'};})]};
  case 'fireworks':{const hues=b.warm?['#FF9A3A','#FFD05A','#FF6A2A']:['#FF6A8A','#FFD45A','#7AD8FF','#B98CFF'],c=hues[Math.floor(r()*hues.length)],c2=hues[Math.floor(r()*hues.length)];
   return {life:1300,list:[
    {sprite:'streak',w:70*u,h:6*u,vx:0,vy:-900*u,g:0,y0:340*u,life:330,rot:-90,fade:[1,1,0],tint:'#FFF2D0'},
    {sprite:'glow',w:320*u,h:320*u,vx:0,vy:0,g:0,delay:320,life:300,scale:[.4,1,1.2],fade:[1,.6,0],tint:c},
    ...many(22,i=>{const a=i/22*Math.PI*2+R(-.1,.1),sp=R(380,560)*u;return {sprite:'streak' as Sprite,w:44*u,h:5*u,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:380*u,delay:320,life:R(650,900),align:true,
     scale:[1,1,.5] as [number,number,number],fade:[1,1,0] as [number,number,number],tint:i%2?c:c2};})]};}
  case 'petals':{const span=(b.to?.x??600*u);return {life:2200,list:many(18,()=>({sprite:'petal' as Sprite,w:26*u,h:18*u,vx:R(-60,60)*u,vy:R(160,300)*u,g:0,x0:R(-span,span),y0:R(-120,40)*u,
   delay:R(0,700),life:R(1300,1700),sway:R(14,30)*u,spin:R(-260,260),fade:[0,1,0] as [number,number,number]}))};}
  case 'flakes':{const span=(b.to?.x??600*u);return {life:2200,list:many(18,()=>({sprite:'flake' as Sprite,w:R(14,24)*u,h:R(14,24)*u,vx:R(-40,40)*u,vy:R(120,220)*u,g:0,x0:R(-span,span),y0:R(-120,40)*u,
   delay:R(0,700),life:R(1300,1700),sway:R(10,20)*u,spin:R(-90,90),fade:[0,.9,0] as [number,number,number]}))};}
  case 'dust':return {life:750,list:many(4,i=>({sprite:'puff' as Sprite,w:R(120,170)*u,h:R(70,100)*u,vx:(i%2?1:-1)*R(60,160)*u,vy:R(-60,-20)*u,g:0,x0:R(-20,20)*u,life:R(550,750),
   scale:[.3,1,1.3] as [number,number,number],fade:[.6,.45,0] as [number,number,number],tint:'#CDBB9C'}))};
  case 'chips':return {life:750,list:many(10,()=>{const a=R(-Math.PI*.85,-Math.PI*.15),sp=R(300,640)*u;
   return {sprite:'chip' as Sprite,w:R(26,40)*u,h:R(8,12)*u,vx:Math.cos(a)*sp*(r()<.7?dir:-dir),vy:Math.sin(a)*sp,g:1800*u,life:R(480,720),spin:R(-900,900),fade:[1,1,0] as [number,number,number]};})};
  case 'snow':return {life:800,list:[
   {sprite:'puff',w:200*u,h:170*u,vx:0,vy:0,g:0,life:500,scale:[.3,1,1.25],fade:[.95,.7,0],tint:'#FFFFFF'},
   ...many(10,()=>{const a=R(0,Math.PI*2),sp=R(160,420)*u;return {sprite:'flake' as Sprite,w:R(12,20)*u,h:R(12,20)*u,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:700*u,life:R(450,700),spin:R(-200,200),fade:[1,1,0] as [number,number,number]};})]};
  case 'spray':return {life:900,list:many(14,()=>{const a=R(-Math.PI*.8,-Math.PI*.2),sp=R(260,560)*u;
   return {sprite:(r()<.5?'bubble':'puff') as Sprite,w:R(12,26)*u,h:R(12,26)*u,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:1500*u,life:R(500,800),fade:[.9,.8,0] as [number,number,number],tint:'#E6F4FF'};})};
  case 'steam':return {life:2200,list:many(9,()=>({sprite:'puff' as Sprite,w:R(110,170)*u,h:R(110,170)*u,vx:R(-30,30)*u,vy:R(-150,-90)*u,g:0,x0:R(-90,90)*u,delay:R(0,800),life:R(1200,1500),
   scale:[.4,1.1,1.6] as [number,number,number],fade:[0,.55,0] as [number,number,number],tint:'#FFFFFF'}))};
  case 'motes':return {life:1700,list:many(10,()=>({sprite:'glow' as Sprite,w:R(8,14)*u,h:R(8,14)*u,vx:R(-30,30)*u,vy:R(-90,-40)*u,g:0,x0:R(-120,120)*u,y0:R(-60,60)*u,delay:R(0,500),life:R(900,1200),
   sway:R(6,12)*u,fade:[0,.9,0] as [number,number,number],tint:'#FFE6A8'}))};
  case 'candle':return {life:1400,list:[{sprite:'glow',w:240*u,h:240*u,vx:0,vy:0,g:0,scale:[.6,1.1,1],fade:[0,.75,.45],tint:'#FFB84A'}]};
  case 'throw':{const to=b.to??{x:b.x+400*u*dir,y:b.y},ms=b.ms??260,dx=to.x-b.x,dy=to.y-b.y,s=ms/1000,g=1200*u;
   return {life:ms+40,list:[{sprite:'puff',w:44*u,h:44*u,vx:dx/s,vy:(dy-.5*g*s*s)/s,g,life:ms,fade:[1,1,1],tint:'#FFFFFF'}]};}
  case 'arrow':{
   // The arrow flies from the bow to the butt with a faint blur behind it, then stays in the straw, its head buried.
   const ms=b.ms??300,to=b.to??{x:b.x+1600*u*dir,y:b.y},dx=to.x-b.x,dy=to.y-b.y,s=ms/1000,ang=Math.atan2(dy,dx)*180/Math.PI,stuck=1100;
   const cx=Math.cos(ang*Math.PI/180),cy=Math.sin(ang*Math.PI/180),len=150*u,buried=18*u,half=len/2;
   return {life:ms+stuck,list:[
    {sprite:'streak',w:190*u,h:8*u,vx:dx/s,vy:dy/s,g:0,life:ms,rot:ang,x0:-cx*150*u,y0:-cy*150*u,fade:[.6,.6,.3],tint:'#FFF2D0'},
    {sprite:'arrow',w:len,h:len*16/120,vx:(dx+cx*buried)/s,vy:(dy+cy*buried)/s,g:0,life:ms,rot:ang,x0:-cx*half,y0:-cy*half,fade:[1,1,1]},
    {sprite:'arrow',w:len,h:len*16/120,vx:0,vy:0,g:0,delay:ms,life:stuck,rot:ang,x0:dx-cx*(half-buried),y0:dy-cy*(half-buried),fade:[1,1,1]},
   ]};}
  default:return {life:0,list:[]};
 }
}

const BurstView=memo(function BurstView({b,onDone}:{b:Burst;onDone:(key:number)=>void}){
 const t=useRef(new Animated.Value(0)).current;
 const {life,list}=useMemo(()=>particles(b),[b]);
 useEffect(()=>{
  const anim=Animated.timing(t,{toValue:1,duration:Math.max(1,life),easing:Easing.linear,useNativeDriver:true});
  anim.start(({finished})=>{if(finished)onDone(b.key);});return()=>anim.stop();
 },[t,life,b.key,onDone]);
 return <View pointerEvents="none" style={{position:'absolute',left:b.x,top:b.y,width:0,height:0,overflow:'visible'}}>
  {list.map((p,i)=><Particle key={i} p={p} t={t} life={life}/>)}
 </View>;
});

/** Every live burst, in the room's coordinates. */
export function DeedFX({bursts,onDone}:{bursts:Burst[];onDone:(key:number)=>void}){
 return <>{bursts.map(b=><BurstView key={b.key} b={b} onDone={onDone}/>)}</>;
}
