import {useEffect,useRef,useState,type ReactNode} from 'react';
import {AccessibilityInfo,Animated,Easing,Image,Pressable,ScrollView,StyleSheet,View,useWindowDimensions,type ViewStyle} from 'react-native';
import {InsetView} from '../../SafeInsets';
import {StatusBar} from 'expo-status-bar';
import {LinearGradient} from '../../RoundedLinearGradient';
import Text from '../../CampaignText';
import {tapHaptic} from '../../haptics';

// Shared pieces for the Classic spotlight screens: the dark full-screen shell, timelines, rolling numbers and dotted maps.
export const GOLD='#ffd36e',PINK='#ff7eb6',SEAT='#2fc9d6',INK='#0d0b16';
export const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
export const easeOut=(t:number)=>1-Math.pow(1-clamp(t),3);
export const easeInOut=(t:number)=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;};
// The part of a timeline between two points, as 0 to 1.
export const span=(t:number,from:number,to:number)=>clamp((t-from)/(to-from));
export const num=(n:number)=>Math.round(n||0).toLocaleString('en-US');
export const compact=(n:number)=>{const a=Math.abs(n||0);return a>=1e9?`${+(n/1e9).toFixed(a>=1e10?0:1)}B`:a>=1e6?`${+(n/1e6).toFixed(a>=1e7?0:1)}M`:a>=1e3?`${+(n/1e3).toFixed(a>=1e4?0:1)}K`:num(n);};

let reduceMotion=false;
AccessibilityInfo.isReduceMotionEnabled?.().then(v=>{reduceMotion=!!v;}).catch(()=>{});

/** A 0-to-1 clock that runs once per `key`. `at` freezes it, for previews and tests; reduced motion jumps to the end. */
export function useTimeline(duration:number,key:unknown,at?:number,delay=0){
 const [t,setT]=useState(at??(reduceMotion?1:0));
 useEffect(()=>{
  if(at!=null){setT(at);return;}
  if(reduceMotion){setT(1);return;}
  let live=true,frame=0,lastSet=0;const start=Date.now();setT(0);
  const tick=()=>{if(!live)return;const v=clamp((Date.now()-start-delay)/duration);if(v===1||Date.now()-lastSet>30){lastSet=Date.now();setT(v);}if(v<1)frame=requestAnimationFrame(tick);};
  frame=requestAnimationFrame(tick);
  return()=>{live=false;cancelAnimationFrame(frame);};
 },[key,at,duration]);
 return at??t;
}

/** Steps through `count` items, holding each for `ms` (or `ms[i]` for item i), stopping on the last. */
export function useAutoStep(count:number,ms:number|number[],key:unknown,frozen?:number){
 const [i,setI]=useState(frozen??0);
 const holds=useRef(ms);holds.current=ms;
 useEffect(()=>{if(frozen!=null){setI(frozen);return;}if(reduceMotion){setI(count-1);return;}setI(0);},[key,count,frozen]);
 useEffect(()=>{
  if(frozen!=null||reduceMotion||i>=count-1)return;
  const h=holds.current,wait=typeof h==='number'?h:h[i]??h[h.length-1];
  const id=setTimeout(()=>setI(v=>Math.min(v+1,count-1)),wait);
  return()=>clearTimeout(id);
 },[i,key,count,frozen]);
 return [Math.min(i,count-1),setI] as const;
}

/**
 * How long to hold each of `count` steps so a long run races through its early steps and eases back to `base` at the end.
 * Up to 5 steps keep the flat `base` beat; longer runs fit a total that grows slowly and tops out at `cap`.
 */
export function paceSteps(count:number,base:number,cap=11000,min=120){
 if(count<=5)return Array(count).fill(base);
 const curve=Array.from({length:count},(_,i)=>Math.pow(i/(count-1),Math.max(4,(count-1)/2.5))),bend=curve.reduce((a,b)=>a+b,0);
 const budget=Math.min(count*base,5*base+(count-5)*250,cap);
 const fast=clamp((budget-base*bend)/(count-bend),min,base);
 return curve.map(c=>Math.round(fast+(base-fast)*c));
}

/** A looping pulse (0 to 1) on the native driver, for glows and rings. */
export function usePulse(ms=1600){
 const v=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const a=Animated.loop(Animated.timing(v,{toValue:1,duration:ms,easing:Easing.out(Easing.quad),useNativeDriver:true}));a.start();return()=>a.stop();},[]);
 return v;
}

// ---- odometer: each digit is a strip of 0-9 that rolls ----
export function Odometer({value,size=44,color='#fff',dim='#ffffff55',minDigits=1}:{value:number;size?:number;color?:string;dim?:string;minDigits?:number}){
 const v=Math.max(0,value),whole=Math.floor(v),digits=Math.max(minDigits,String(whole).length),h=size*1.18,w=size*.62;
 const cells:ReactNode[]=[];
 for(let k=digits-1;k>=0;k--){
  const p=Math.pow(10,k),below=v%p,base=Math.floor(v/p)%10;
  // The lowest digit spins smoothly; each other digit turns over while everything below it goes from 9s to 0s.
  const roll=k===0?v%10:base+clamp(below-(p-1));
  const lead=whole<p&&k>0;
  cells.push(<View key={k} style={{width:w,height:h,overflow:'hidden'}}>
   <View style={{transform:[{translateY:-roll*h}]}}>{[0,1,2,3,4,5,6,7,8,9,0].map((d,i)=><Text key={i} translate={false} style={{height:h,lineHeight:h,fontSize:size,fontWeight:'900',color:lead?dim:color,textAlign:'center',fontVariant:['tabular-nums']}}>{d}</Text>)}</View>
  </View>);
  if(k%3===0&&k>0)cells.push(<Text key={`c${k}`} translate={false} style={{height:h,lineHeight:h,fontSize:size*.8,fontWeight:'900',color:whole>=p?color:dim,marginHorizontal:-size*.04}}>,</Text>);
 }
 return <View accessible accessibilityLabel={num(whole)} style={{flexDirection:'row',alignItems:'center'}}>{cells}</View>;
}

// ---- full-screen shell ----
export function Screen({children,colors=['#0d0b16','#171428','#0b0a12'],onClose,onReplay,eyebrow,eyebrowColor=GOLD,light}:{children:ReactNode;colors?:string[];onClose?:()=>void;onReplay?:()=>void;eyebrow?:string;eyebrowColor?:string;light?:boolean}){
 // `light` is for a pale screen (Pitchfork's paper): the round buttons switch to dark ink.
 const round=light?[sh.round,{backgroundColor:'#0000000d',borderColor:'#00000022'}]:sh.round,roundText=light?[sh.roundText,{color:'#111'}]:sh.roundText;
 return <View style={{flex:1,backgroundColor:colors[0]}}>
  <StatusBar hidden/>
  <LinearGradient colors={colors as any} style={StyleSheet.absoluteFill}/>
  <InsetView style={{flex:1}}>
   <View style={sh.top}>
    {eyebrow?<Text style={[sh.eyebrow,{color:eyebrowColor}]}>{eyebrow}</Text>:<View/>}
    <View style={{flexDirection:'row',gap:8}}>
     {onReplay?<Pressable accessibilityRole="button" accessibilityLabel="Replay" hitSlop={10} onPress={()=>{tapHaptic('selection');onReplay();}} style={round}><Text style={roundText}>↻</Text></Pressable>:null}
     {onClose?<Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} onPress={()=>{tapHaptic();onClose();}} style={round}><Text style={roundText}>✕</Text></Pressable>:null}
    </View>
   </View>
   <View style={{flex:1,width:'100%',maxWidth:460,alignSelf:'center'}}>{children}</View>
  </InsetView>
 </View>;
}

/** Width available to a spotlight screen's content. */
export function useContentWidth(pad=20){const {width}=useWindowDimensions();return Math.min(width,460)-pad*2;}

// ---- dotted maps: one tinted image of land, with absolutely placed children on top ----
const MAPS={us:require('../../../assets/spotlight/us-dots.webp'),world:require('../../../assets/spotlight/world-dots.webp')};
export function DotMap({kind,width,aspect,tint='#3a3f6e',children,style}:{kind:'us'|'world';width:number;aspect:number;tint?:string;children?:ReactNode;style?:ViewStyle}){
 const height=width/aspect;
 return <View style={[{width,height,alignSelf:'center'},style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
  <Image source={MAPS[kind]} resizeMode="stretch" style={{position:'absolute',left:0,top:0,width,height,tintColor:tint}}/>
  {children}
 </View>;
}

export function Pill({label,active,onPress,color=GOLD}:{label:string;active?:boolean;onPress?:()=>void;color?:string}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:!!active}} disabled={!onPress} onPress={()=>{tapHaptic('selection');onPress?.();}} style={[sh.pill,active&&{backgroundColor:color+'33',borderColor:color}]}><Text translate={false} style={[sh.pillText,active&&{color:'#fff'}]}>{label}</Text></Pressable>;
}

/** A row of week pills that keeps the playing week in view. */
export function WeekPills({labels,active,onPick,color,pad=0}:{labels:string[];active:number;onPick:(i:number)=>void;color:string;pad?:number}){
 const ref=useRef<any>(null),xs=useRef<number[]>([]);
 useEffect(()=>{const x=xs.current[active];if(x!=null)ref.current?.scrollTo({x:Math.max(0,x-pad-60),animated:true});},[active]);
 return <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:6,paddingHorizontal:pad}}>
  {labels.map((label,i)=><View key={i} onLayout={e=>{xs.current[i]=e.nativeEvent.layout.x;}}><Pill label={label} active={i===active} color={color} onPress={()=>onPick(i)}/></View>)}
 </ScrollView>;
}

export const sh=StyleSheet.create({
 top:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:20,paddingTop:10,paddingBottom:4,minHeight:44},
 eyebrow:{fontSize:12,fontWeight:'900',letterSpacing:3},
 round:{width:34,height:34,borderRadius:17,backgroundColor:'#ffffff14',borderWidth:1,borderColor:'#ffffff26',alignItems:'center',justifyContent:'center'},roundText:{color:'#f1e8ff',fontSize:15,fontWeight:'900'},
 title:{fontSize:26,fontWeight:'900',color:'#fff'},sub:{fontSize:13,color:'#bfb1d8'},
 card:{paddingTop:14,borderTopWidth:1,borderTopColor:'#ffffff1f'},
 statValue:{fontSize:22,fontWeight:'900',color:'#fff',fontVariant:['tabular-nums']},statLabel:{fontSize:10,fontWeight:'800',letterSpacing:1.4,color:'#a993c4'},
 pill:{paddingHorizontal:11,paddingVertical:6,borderRadius:14,borderWidth:1,borderColor:'#ffffff26',backgroundColor:'#ffffff0a'},pillText:{fontSize:12,fontWeight:'800',color:'#bfb1d8'},
});
