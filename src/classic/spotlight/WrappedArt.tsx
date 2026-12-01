import {useEffect,useRef} from 'react';
import {Animated,Easing,StyleSheet,View} from 'react-native';
import {LinearGradient} from '../../RoundedLinearGradient';

// Looping motion art behind each Wrapped card. Everything runs on the native driver (transform and opacity only).
function useLoop(ms:number,mode:'linear'|'wave'='linear',delay=0){
 const v=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  const a=mode==='linear'
   ?Animated.loop(Animated.timing(v,{toValue:1,duration:ms,easing:Easing.linear,useNativeDriver:true}))
   :Animated.loop(Animated.sequence([Animated.timing(v,{toValue:1,duration:ms/2,easing:Easing.inOut(Easing.sin),useNativeDriver:true}),Animated.timing(v,{toValue:0,duration:ms/2,easing:Easing.inOut(Easing.sin),useNativeDriver:true})]));
  const id=setTimeout(()=>a.start(),delay);
  return()=>{clearTimeout(id);a.stop();};
 },[]);
 return v;
}
const spin=(v:Animated.Value,turns=1)=>v.interpolate({inputRange:[0,1],outputRange:['0deg',`${360*turns}deg`]});
const abs=(left:number,top:number,size:number)=>({position:'absolute' as const,left:left-size/2,top:top-size/2,width:size,height:size});

// Intro: rings orbiting the year, each with a bead riding it.
function Orbits({W,H,c}:{W:number;H:number;c:string}){
 const a=useLoop(18000),b=useLoop(26000),d=useLoop(12000);
 return <>{[[W*1.1,a,1,.5],[W*.8,b,-1,.35],[W*.5,d,1,.6]].map(([size,v,dir,o]:any,i)=><Animated.View key={i} style={[abs(W*.7,H*.28,size),{transform:[{rotate:spin(v,dir)}]}]}>
  <View style={{flex:1,borderRadius:size/2,borderWidth:1.5,borderColor:c,opacity:o,borderStyle:i===1?'dashed':'solid'}}/>
  <View style={{position:'absolute',left:size/2-7,top:-7,width:14,height:14,borderRadius:7,backgroundColor:c}}/>
 </Animated.View>)}</>;
}
// Streams: a wall of equalizer bars breathing at different speeds.
function Equalizer({W,H,c}:{W:number;H:number;c:string}){
 const n=14,bw=W/n;
 return <View style={{position:'absolute',left:0,right:0,bottom:0,height:H*.26,flexDirection:'row',alignItems:'flex-end',opacity:.45}}>{Array.from({length:n},(_,i)=><Bar key={i} w={bw} h={H*.26} c={c} ms={700+((i*37)%9)*120} lo={.15+((i*13)%5)*.05}/>)}</View>;
}
function Bar({w,h,c,ms,lo}:{w:number;h:number;c:string;ms:number;lo:number}){
 const v=useLoop(ms,'wave');
 return <Animated.View style={{width:w-4,marginHorizontal:2,height:h,transform:[{translateY:h/2},{scaleY:v.interpolate({inputRange:[0,1],outputRange:[lo,1]})},{translateY:-h/2}]}}><LinearGradient colors={[c,c+'00']} style={{flex:1,borderTopLeftRadius:6,borderTopRightRadius:6}}/></Animated.View>;
}
// Top song: a spinning record with grooves and a glint.
function Vinyl({W,H,c}:{W:number;H:number;c:string}){
 const v=useLoop(6000),size=W*1.05;
 return <Animated.View style={[abs(W*.95,H*.2,size),{transform:[{rotate:spin(v)}],opacity:.5}]}>
  <View style={{flex:1,borderRadius:size/2,backgroundColor:'#0a0008'}}/>
  {[.9,.78,.66,.54,.44].map((k,i)=><View key={i} style={[abs(size/2,size/2,size*k),{borderRadius:size,borderWidth:1,borderColor:'#ffffff22'}]}/>)}
  <View style={[abs(size/2,size/2,size*.3),{borderRadius:size,backgroundColor:c}]}/>
  <View style={{position:'absolute',left:size*.18,top:size*.1,width:size*.12,height:size*.5,borderRadius:size,backgroundColor:'#ffffff14',transform:[{rotate:'35deg'}]}}/>
 </Animated.View>;
}
// Cities: sonar ripples spreading from a few points.
function Ripples({W,H,c}:{W:number;H:number;c:string}){
 return <>{[[.78,.16,0],[.2,.78,900],[.86,.7,1800],[.35,.12,2600]].map(([x,y,d],i)=><Ripple key={i} x={W*x} y={H*y} c={c} delay={d} size={W*.9}/>)}</>;
}
function Ripple({x,y,c,delay,size}:{x:number;y:number;c:string;delay:number;size:number}){
 const v=useLoop(3600,'linear',delay);
 return <>{[0,1].map(k=><Animated.View key={k} style={[abs(x,y,size),{borderRadius:size/2,borderWidth:2,borderColor:c,opacity:v.interpolate({inputRange:[0,.15,1],outputRange:[0,.7,0]}),transform:[{scale:v.interpolate({inputRange:[0,1],outputRange:[.05+k*.2,1+k*.2]})}]}]}/>)}<View style={[abs(x,y,8),{borderRadius:4,backgroundColor:c}]}/></>;
}
// Chart peak: confetti strips tumbling down.
function Confetti({W,H,c}:{W:number;H:number;c:string}){
 return <>{Array.from({length:18},(_,i)=><Strip key={i} x={((i*53)%100)/100*W} H={H} c={[c,'#ff5fa2','#fff','#3fd0ff'][i%4]} ms={4200+((i*71)%7)*500} delay={(i*370)%3000}/>)}</>;
}
function Strip({x,H,c,ms,delay}:{x:number;H:number;c:string;ms:number;delay:number}){
 const v=useLoop(ms,'linear',delay);
 return <Animated.View style={{position:'absolute',left:x,top:-30,width:8,height:16,borderRadius:2,backgroundColor:c,opacity:.8,transform:[{translateY:v.interpolate({inputRange:[0,1],outputRange:[0,H+60]})},{translateX:v.interpolate({inputRange:[0,.5,1],outputRange:[0,24,-10]})},{rotate:spin(v,3)}]}}/>;
}
// Live: stage spotlights sweeping from the floor.
function Spotlights({W,H,c}:{W:number;H:number;c:string}){
 return <>{[[.15,-25,15,5200],[.5,-12,12,4300],[.85,25,-15,5600]].map(([x,a,b,ms],i)=><Beam key={i} x={W*x} H={H} c={i===1?'#ffffff':c} from={a} to={b} ms={ms}/>)}</>;
}
function Beam({x,H,c,from,to,ms}:{x:number;H:number;c:string;from:number;to:number;ms:number}){
 const v=useLoop(ms,'wave'),len=H*1.1;
 return <Animated.View style={{position:'absolute',left:x-60,top:H-len,width:120,height:len*2,transform:[{rotate:v.interpolate({inputRange:[0,1],outputRange:[`${from}deg`,`${to}deg`]})}]}}><LinearGradient colors={[c+'00',c+'40']} style={{width:120,height:len,borderTopLeftRadius:60,borderTopRightRadius:60}}/></Animated.View>;
}
// Era: rounded squares turning against each other, like a slow kaleidoscope.
function Kaleidoscope({W,H,c}:{W:number;H:number;c:string}){
 const a=useLoop(20000),b=useLoop(14000),p=useLoop(5000,'wave');
 return <>{[[W*1.1,a,1,.25],[W*.85,b,-1,.3],[W*.6,a,-1.5,.35],[W*.38,b,2,.45]].map(([size,v,dir,o]:any,i)=><Animated.View key={i} style={[abs(W/2,H*.44,size),{borderRadius:size*.28,borderWidth:2,borderColor:c,opacity:o,transform:[{rotate:spin(v,dir)},{scale:p.interpolate({inputRange:[0,1],outputRange:[1,1.06+i*.02]})}]}]}/>)}</>;
}
// Summary: soft colour blobs slowly circling behind the card.
function Aurora({W,H,c}:{W:number;H:number;c:string}){
 const a=useLoop(16000),b=useLoop(22000);
 return <>{[[a,'#8f3dff',0],[b,c,W*.4],[a,'#3fd0ff',-W*.3]].map(([v,col,off]:any,i)=><Animated.View key={i} style={[abs(W/2+off*.3,H*.5,W*.9),{transform:[{rotate:spin(v,i%2?-1:1)},{translateX:W*.25}]}]}><View style={{flex:1,borderRadius:W,backgroundColor:col,opacity:.22}}/></Animated.View>)}</>;
}

export function WrappedArt({id,color,W,H}:{id:string;color:string;W:number;H:number}){
 const p={W,H,c:color};
 const art=id==='intro'?<Orbits {...p}/>:id==='streams'?<Equalizer {...p}/>:id==='songs'?<Vinyl {...p}/>:id==='cities'?<Ripples {...p}/>:id==='charts'?<Confetti {...p}/>:id==='live'?<Spotlights {...p}/>:id==='era'?<Kaleidoscope {...p}/>:<Aurora {...p}/>;
 return <View key={id} pointerEvents="none" style={[StyleSheet.absoluteFill,{overflow:'hidden'}]}>{art}</View>;
}
