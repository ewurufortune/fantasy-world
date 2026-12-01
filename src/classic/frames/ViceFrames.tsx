import {useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {Pop,type FrameProps} from './Chrome';

// Vice City's own frame: security camera footage. People in Vice City don't post their jobs. What gets seen is what
// a camera in the corner caught: grainy, tinted, a timestamp running in the corner and a red REC light. When it
// ends, the tape is logged (lines[0]) the way an evidence clerk or the person who pulled the tape would write it.

const seeded=(text:string)=>{let v=0;for(const ch of text)v=(v*31+ch.charCodeAt(0))%9973;return ()=>(v=(v*16807+11)%9973)/9973;};
const two=(n:number)=>String(Math.floor(n)).padStart(2,'0');

export function CctvChrome({title,sub,lines,reacting,started,progress,clip,children}:FrameProps){
 // A night-time clock that starts somewhere between 1 and 4 AM and runs with the clip.
 const start=useMemo(()=>{const r=seeded(title+sub);return 3600+Math.floor(r()*3*3600)+Math.floor(r()*3600);},[title,sub]);
 const t=start+progress*Math.max(1,clip),date=useMemo(()=>{const d=new Date();return `${two(d.getMonth()+1)}-${two(d.getDate())}-${d.getFullYear()}`;},[]);
 const [on,setOn]=useState(true);
 useEffect(()=>{if(!started||reacting)return;const id=setInterval(()=>setOn(v=>!v),600);return()=>clearInterval(id);},[started,reacting]);
 const roll=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(!started)return;const l=Animated.loop(Animated.timing(roll,{toValue:1,duration:2600,easing:Easing.linear,useNativeDriver:false}));l.start();return()=>l.stop();},[started]);
 return <View style={c.box}>
  <View style={StyleSheet.absoluteFill}>{children}</View>
  {/* The tape: a green-grey tint, scanlines and a slow rolling band. */}
  <View pointerEvents="none" style={[StyleSheet.absoluteFill,c.tint]}/>
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>{Array.from({length:40},(_,i)=><View key={i} style={[c.scan,{top:`${i*2.5}%`}]}/>)}</View>
  <Animated.View pointerEvents="none" style={[c.band,{top:roll.interpolate({inputRange:[0,1],outputRange:['-12%','108%']})}]}/>
  <View pointerEvents="none" style={c.vignette}/>
  <View pointerEvents="none" style={c.top}>
   <Text style={c.cam} numberOfLines={1}>{title}</Text>
   <View style={{flexDirection:'row',alignItems:'center',gap:5}}><View style={[c.dot,{opacity:on?1:.15}]}/><Text style={c.cam}>REC</Text></View>
  </View>
  <View pointerEvents="none" style={c.bottom}>
   <Text style={c.stamp}>{date}</Text>
   <Text style={c.stamp}>{two(t/3600%24)}:{two(t/60%60)}:{two(t%60)}</Text>
  </View>
  {sub?<View pointerEvents="none" style={c.where}><Text style={c.whereText} numberOfLines={1}>{sub}</Text></View>:null}
  {reacting&&lines[0]?<Pop style={c.log}><Text style={c.logHead}>TAPE LOGGED</Text><Text style={c.logText}>{lines[0]}</Text></Pop>:null}
 </View>;
}

const MONO='Courier';
const c=StyleSheet.create({
 box:{flex:1,backgroundColor:'#0d1410',borderRadius:6,overflow:'hidden',borderWidth:3,borderColor:'#1b221d'},
 tint:{backgroundColor:'rgba(70,110,85,.32)'},
 scan:{position:'absolute',left:0,right:0,height:1,backgroundColor:'rgba(0,0,0,.22)'},
 band:{position:'absolute',left:0,right:0,height:'9%',backgroundColor:'rgba(220,255,230,.07)'},
 vignette:{position:'absolute',left:0,right:0,top:0,bottom:0,borderWidth:22,borderColor:'rgba(0,0,0,.28)',borderRadius:6},
 top:{position:'absolute',top:10,left:12,right:12,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 bottom:{position:'absolute',bottom:10,left:12,right:12,flexDirection:'row',justifyContent:'space-between'},
 cam:{fontFamily:MONO,fontSize:13,fontWeight:'700',color:'#e8f5ea',letterSpacing:1},
 stamp:{fontFamily:MONO,fontSize:13,fontWeight:'700',color:'#e8f5ea',letterSpacing:1},
 dot:{width:9,height:9,borderRadius:5,backgroundColor:'#ff3b3b'},
 where:{position:'absolute',top:32,left:12},
 whereText:{fontFamily:MONO,fontSize:11,color:'rgba(232,245,234,.75)',letterSpacing:1},
 log:{position:'absolute',left:12,right:12,bottom:36,backgroundColor:'rgba(242,239,230,.95)',borderRadius:4,padding:10,gap:3},
 logHead:{fontFamily:MONO,fontSize:10,fontWeight:'700',letterSpacing:2,color:'#7a2b2b'},
 logText:{fontFamily:MONO,fontSize:13,color:'#1d1a14'},
});
