import {useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,Animated,Easing,StyleSheet,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import Text from './CampaignText';
import MusicCover from './MusicCover';
import TapToContinue from './TapToContinue';
import {sound} from './audio';
const COLORS=['#ffd36e','#ff7eb6','#8fd3ff','#b98cff','#ffffff'];
// Full-screen beat for a new chart entry or climb. The publicist's report follows with the numbers.
export default function ChartMoment({moment,artist,onContinue}:{moment:any;artist:string;onContinue:()=>void}){
 const from=moment.last||(moment.kind==='album'?200:100),[shown,setShown]=useState(from),[reduced,setReduced]=useState(true);
 const rise=useRef(new Animated.Value(0)).current,confetti=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  let live=true,frame=0;
  AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(!live)return;setReduced(value);if(value){setShown(moment.rank);rise.setValue(1);confetti.setValue(1);}}).catch(()=>{});
  AccessibilityInfo.announceForAccessibility(`${moment.name} is number ${moment.rank} on the ${moment.chart}.`);
  sound('new-release');
  Animated.timing(rise,{toValue:1,duration:650,easing:Easing.out(Easing.back(1.4)),useNativeDriver:true}).start();
  Animated.timing(confetti,{toValue:1,duration:2600,delay:900,easing:Easing.out(Easing.quad),useNativeDriver:true}).start();
  // Count the position down to the new rank over about a second.
  const start=Date.now(),tick=()=>{if(!live)return;const t=Math.min(1,(Date.now()-start-350)/1100);if(t>0)setShown(Math.round(from+(moment.rank-from)*(1-Math.pow(1-t,3))));if(t<1)frame=requestAnimationFrame(tick);};
  frame=requestAnimationFrame(tick);
  return()=>{live=false;cancelAnimationFrame(frame);};
 },[]);
 const scale=rise.interpolate({inputRange:[0,1],outputRange:[.6,1]});
 return <TapToContinue sceneKey={`chart-${moment.id}-${moment.rank}`} onContinue={onContinue} style={{flex:1}}><StatusBar hidden/>
  <LinearGradient colors={['#1b0f2e','#4a1f63','#16122a']} style={StyleSheet.absoluteFill}/>
  <SafeAreaView style={s.page}>
   <Text style={s.eyebrow}>{moment.last?`UP FROM #${moment.last}`:'NEW ENTRY'}</Text>
   <Text style={s.chart}>{moment.chart.toUpperCase()}</Text>
   <Animated.View style={[s.center,{opacity:rise,transform:[{scale}]}]}>
    <Text translate={false} style={s.rank}>#{shown}</Text>
    <View style={s.coverWrap}>{moment.record?<MusicCover item={moment.record} size={190}/>:<View style={s.blank}><Text translate={false} style={{fontSize:72,color:'#ffd36e'}}>♪</Text></View>}</View>
    <Text style={s.title}>“{moment.name}”</Text>
    <Text translate={false} style={s.artist}>{artist}</Text>
   </Animated.View>
   <Text style={s.hint}>Tap to continue</Text>
  </SafeAreaView>
  {!reduced?<View pointerEvents="none" style={StyleSheet.absoluteFill}>{Array.from({length:26},(_,i)=>{const x=(i*37)%100,drift=((i*53)%40)-20,size=6+(i%4)*3;
   return <Animated.View key={i} style={{position:'absolute',left:`${x}%`,top:-20,width:size,height:size*1.6,borderRadius:2,backgroundColor:COLORS[i%COLORS.length],opacity:confetti.interpolate({inputRange:[0,.1,.85,1],outputRange:[0,1,1,0]}),transform:[{translateY:confetti.interpolate({inputRange:[0,1],outputRange:[0,820+(i%5)*40]})},{translateX:confetti.interpolate({inputRange:[0,1],outputRange:[0,drift*4]})},{rotate:confetti.interpolate({inputRange:[0,1],outputRange:['0deg',`${(i%2?1:-1)*(240+i*20)}deg`]})}]}}/>;})}</View>:null}
 </TapToContinue>;
}
const s=StyleSheet.create({page:{flex:1,alignItems:'center',justifyContent:'center',padding:24,gap:6},eyebrow:{fontSize:13,fontWeight:'900',letterSpacing:3,color:'#ffd36e'},chart:{fontSize:28,fontWeight:'900',letterSpacing:2,color:'#fff'},center:{alignItems:'center',gap:12,marginTop:10},rank:{fontSize:96,fontWeight:'900',color:'#fff',textShadowColor:'#ff7eb6aa',textShadowRadius:24,fontVariant:['tabular-nums']},coverWrap:{shadowColor:'#000',shadowOpacity:.6,shadowRadius:22,shadowOffset:{width:0,height:10},borderRadius:12},blank:{width:190,height:190,borderRadius:12,backgroundColor:'#2c1f44',alignItems:'center',justifyContent:'center'},title:{fontSize:26,fontWeight:'900',color:'#fff',textAlign:'center'},artist:{fontSize:17,color:'#d9c8ec'},hint:{position:'absolute',bottom:34,fontSize:13,color:'#bba8d4'}});
