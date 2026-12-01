import Text from './CampaignText';
import {useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,Animated,StyleSheet,View} from 'react-native';
export type ChoiceReward={kind:string;amount?:number;title?:string};
export default function RewardBurst({reward}:{reward:ChoiceReward}){
 const progress=useRef(new Animated.Value(0)).current;
 const [reduced,setReduced]=useState(true);
 const heart=reward.kind==='relationship';
 const icon=heart?'♥':reward.kind==='song'?'♪':reward.kind==='booking'?'★':'✦';
 const title=heart?'Connection grew!':reward.kind==='song'?'New song unlocked!':reward.kind==='booking'?'You’re on the list!':'Your audience is growing!';
 const detail=heart?`+${reward.amount??0} relationship`:reward.kind==='song'?reward.title:reward.kind==='booking'?'Booking pass earned':`+${reward.amount??0} reach`;
 useEffect(()=>{
  let active=true;
  AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(active)setReduced(value);}).catch(()=>{});
  AccessibilityInfo.announceForAccessibility(`${title} ${detail??''}`);
  const animation=Animated.timing(progress,{toValue:1,duration:2100,useNativeDriver:true});animation.start();
  return()=>{active=false;animation.stop();};
 },[progress]);
 const opacity=progress.interpolate({inputRange:[0,.08,.78,1],outputRange:[0,1,1,0]});
 return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{zIndex:80,alignItems:'center',justifyContent:'center'}]}>
  {!reduced&&Array.from({length:14},(_,i)=>{
   const angle=i*Math.PI*2/14;const radius=85+(i%3)*28;
   return <Animated.Text key={i} style={{position:'absolute',left:'50%',top:'43%',fontSize:i%3===0?28:20,color:heart?'#ff83bd':'#ffe08b',textShadowColor:'#713469',textShadowRadius:5,opacity,transform:[{translateX:progress.interpolate({inputRange:[0,1],outputRange:[0,Math.cos(angle)*radius]})},{translateY:progress.interpolate({inputRange:[0,1],outputRange:[0,Math.sin(angle)*radius-65]})},{scale:progress.interpolate({inputRange:[0,.15,1],outputRange:[.3,1.2,.65]})}]}}>{i%3===0?icon:'✧'}</Animated.Text>;
  })}
  <Animated.View style={{marginBottom:80,maxWidth:'86%',alignItems:'center',paddingHorizontal:26,paddingVertical:18,borderRadius:24,borderWidth:2,borderColor:heart?'#ffb2d9':'#ffe5a1',backgroundColor:'#402650f5',opacity,transform:reduced?[]:[{scale:progress.interpolate({inputRange:[0,.12,.22,1],outputRange:[.65,1.08,1,1]})},{translateY:progress.interpolate({inputRange:[0,1],outputRange:[12,-20]})}]}}>
   <Text style={{fontSize:34,color:heart?'#ff9ecb':'#ffdb79'}}>{icon}</Text>
   <Text style={{color:'#fff5fc',fontSize:19,fontWeight:'900',textAlign:'center'}}>{title}</Text>
   <Text style={{color:'#ffe1a5',fontSize:17,fontWeight:'800',marginTop:5,textAlign:'center'}}>{detail}</Text>
  </Animated.View>
 </View>;
}
