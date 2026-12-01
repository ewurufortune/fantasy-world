import {useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,Animated,Easing,StyleSheet,View,type TextStyle,type StyleProp} from 'react-native';
import Text from '../../CampaignText';

// Shared motion pieces for the chart moments: reduced-motion check, confetti, rolling numbers.

export function useReducedMotion(){
 const [reduced,setReduced]=useState(false);
 useEffect(()=>{let alive=true;AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(alive)setReduced(v);}).catch(()=>{});
  const sub=AccessibilityInfo.addEventListener?.('reduceMotionChanged',v=>setReduced(v));return()=>{alive=false;sub?.remove?.();};},[]);
 return reduced;
}

const CONFETTI=['#ffd36b','#ff7ab6','#7ee0ff','#b994ff','#ffffff','#5ef0a8','#ff9d5c'];
// Paper confetti that bursts up from a point, then flutters down. `fire` restarts it.
export function Confetti({fire,count=46,origin={x:.5,y:.35},duration=2600}:{fire:number;count?:number;origin?:{x:number;y:number};duration?:number}){
 const reduced=useReducedMotion(),[size,setSize]=useState({w:0,h:0});
 const pieces=useRef(Array.from({length:count},(_,i)=>({t:new Animated.Value(0),angle:-Math.PI/2+(Math.random()-.5)*Math.PI*1.25,power:.45+Math.random()*.6,spin:(Math.random()-.5)*1440,drift:(Math.random()-.5)*.5,color:CONFETTI[i%CONFETTI.length],w:6+Math.random()*6,h:9+Math.random()*9,round:i%5===0,delay:Math.random()*160}))).current;
 useEffect(()=>{
  if(!fire||reduced)return;
  pieces.forEach(p=>p.t.setValue(0));
  const anim=Animated.parallel(pieces.map(p=>Animated.timing(p.t,{toValue:1,duration:duration*(.75+p.power*.35),delay:p.delay,easing:Easing.linear,useNativeDriver:true})));
  anim.start();return()=>anim.stop();
 },[fire,reduced]);
 if(!fire||reduced)return null;
 return <View pointerEvents="none" onLayout={e=>setSize({w:e.nativeEvent.layout.width,h:e.nativeEvent.layout.height})} style={[StyleSheet.absoluteFill,{zIndex:60,overflow:'hidden'}]}>
  {size.w?pieces.map((p,i)=>{
   const reach=Math.min(size.w,size.h)*.62*p.power,dx=Math.cos(p.angle)*reach,dy=Math.sin(p.angle)*reach;
   // Ballistic burst then gravity: up fast, ease to apex, fall past the bottom edge.
   const x=p.t.interpolate({inputRange:[0,.25,1],outputRange:[0,dx,dx+p.drift*size.w*.6]});
   const y=p.t.interpolate({inputRange:[0,.25,.4,1],outputRange:[0,dy,dy+reach*.12,size.h*(1-origin.y)+40]});
   return <Animated.View key={i} style={{position:'absolute',left:size.w*origin.x,top:size.h*origin.y,width:p.w,height:p.round?p.w:p.h,borderRadius:p.round?p.w/2:1.5,backgroundColor:p.color,
    opacity:p.t.interpolate({inputRange:[0,.05,.85,1],outputRange:[0,1,1,0]}),
    transform:[{translateX:x},{translateY:y},{rotate:p.t.interpolate({inputRange:[0,1],outputRange:['0deg',`${p.spin}deg`]})},{rotateX:p.t.interpolate({inputRange:[0,.5,1],outputRange:['0deg','180deg','360deg']})}]}}/>;
  }):null}
 </View>;
}

// A number that rolls up to its value, the way live counters do.
export function CountUp({value,format,duration=1200,delay=0,style}:{value:number;format:(n:number)=>string;duration?:number;delay?:number;style?:StyleProp<TextStyle>}){
 const reduced=useReducedMotion(),[shown,setShown]=useState(reduced?value:0),anim=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  if(reduced){setShown(value);return;}
  anim.setValue(0);const id=anim.addListener(({value:v})=>setShown(value*v));
  const a=Animated.timing(anim,{toValue:1,duration,delay,easing:Easing.out(Easing.cubic),useNativeDriver:false});a.start(()=>setShown(value));
  return()=>{a.stop();anim.removeListener(id);};
 },[value,reduced]);
 return <Text style={style}>{format(shown)}</Text>;
}

// Fades and lifts a block in after a delay.
export function Rise({delay=0,children,distance=14,style}:{delay?:number;children:React.ReactNode;distance?:number;style?:any}){
 const t=useRef(new Animated.Value(0)).current,reduced=useReducedMotion();
 useEffect(()=>{if(reduced){t.setValue(1);return;}const a=Animated.spring(t,{toValue:1,delay,friction:8,tension:70,useNativeDriver:true});a.start();return()=>a.stop();},[reduced]);
 return <Animated.View style={[style,{opacity:t,transform:[{translateY:t.interpolate({inputRange:[0,1],outputRange:[distance,0]})}]}]}>{children}</Animated.View>;
}

// Stacked share bar: pure / stream / track (albums) or streaming / radio / downloads (songs).
export const SPLIT_COLORS:Record<string,string>={pure:'#ffcf5a',stream:'#7c6cff',track:'#3fd0c9',radio:'#ff7aa8',download:'#3fd0c9'};
export function SplitBar({split,height=14,animate=true,delay=0}:{split:{key:string;share:number}[];height?:number;animate?:boolean;delay?:number}){
 const t=useRef(new Animated.Value(animate?0:1)).current,reduced=useReducedMotion();
 useEffect(()=>{if(!animate||reduced){t.setValue(1);return;}t.setValue(0);const a=Animated.timing(t,{toValue:1,duration:900,delay,easing:Easing.out(Easing.cubic),useNativeDriver:false});a.start();return()=>a.stop();},[split.map(x=>x.share.toFixed(3)).join(),reduced]);
 return <View style={{height,borderRadius:height/2,overflow:'hidden',backgroundColor:'#ffffff22'}}>
  <Animated.View style={{height:'100%',flexDirection:'row',width:t.interpolate({inputRange:[0,1],outputRange:['0%','100%']})}}>
   {split.map((x,i)=><View key={x.key} style={{height:'100%',backgroundColor:SPLIT_COLORS[x.key]||'#999',flex:Math.max(.001,x.share),borderRightWidth:i<split.length-1?2:0,borderColor:'#00000040'}}/>)}
  </Animated.View>
 </View>;
}
