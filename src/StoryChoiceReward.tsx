import Text from './CampaignText';
import {useEffect,useRef} from 'react';
import {AccessibilityInfo,Animated,StyleSheet,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';

/** A non-blocking reward pickup, shown only after a choice saves successfully. */
export default function StoryChoiceReward({reward,onDone}:{reward:{xp?:number;coins?:number;romance?:number;name?:string};onDone:()=>void}){
 const progress=useRef(new Animated.Value(0)).current;
 const lift=useRef(new Animated.Value(0)).current;
 const done=useRef(onDone);done.current=onDone;
 useEffect(()=>{
  let live=true;
  AccessibilityInfo.announceForAccessibility([reward.romance&&`Closer to ${reward.name}, plus ${reward.romance} connection`,reward.xp&&`Bonus: ${reward.xp} XP`,reward.coins&&`${reward.coins} cash`].filter(Boolean).join(', '));
  AccessibilityInfo.isReduceMotionEnabled().then(reduced=>{if(live&&!reduced)Animated.timing(lift,{toValue:1,duration:1600,useNativeDriver:true}).start();}).catch(()=>{});
  const animation=Animated.timing(progress,{toValue:1,duration:1600,useNativeDriver:true});
  animation.start(({finished})=>{if(finished)done.current();});
  return()=>{live=false;animation.stop();lift.stopAnimation();};
 },[progress,lift]);
 const opacity=progress.interpolate({inputRange:[0,.1,.65,1],outputRange:[0,1,1,0]});
 return <View pointerEvents="none" style={styles.overlay}>
  {Array.from({length:8},(_,i)=><Animated.Text key={i} style={[styles.spark,{opacity,transform:[{translateX:lift.interpolate({inputRange:[0,1],outputRange:[0,Math.cos(i*Math.PI/4)*90]})},{translateY:lift.interpolate({inputRange:[0,1],outputRange:[0,Math.sin(i*Math.PI/4)*65-80]})}]}]}>{reward.romance?'♥':'✦'}</Animated.Text>)}
  <Animated.View style={{opacity,transform:[{translateY:lift.interpolate({inputRange:[0,1],outputRange:[0,-110]})},{scale:lift.interpolate({inputRange:[0,.15,.3,1],outputRange:[.75,1.15,1,.9]})}]}}>
   <LinearGradient colors={reward.romance?['#ffe7f2','#f496c2','#c94883']:['#fff4bb','#ffcd54','#cf7918']} style={styles.badge}>
    <Text style={styles.icon}>{reward.romance?'♥':reward.xp?'XP':'$'}</Text>
   </LinearGradient>
   <Text style={styles.amount}>{[reward.romance&&`+${reward.romance} ♥`,reward.xp&&`+${reward.xp} XP`,reward.coins&&`+${reward.coins} cash`].filter(Boolean).join(' · ')}</Text>
  {reward.romance&&<Text style={[styles.amount,{fontSize:14,textAlign:'center'}]}>{reward.name}</Text>}
  </Animated.View>
 </View>;
}
const styles=StyleSheet.create({
 overlay:{position:'absolute',top:0,bottom:0,left:0,right:0,zIndex:200,alignItems:'center',justifyContent:'center'},
 badge:{width:62,height:62,borderRadius:31,borderWidth:3,borderColor:'#fff7cc',alignItems:'center',justifyContent:'center',alignSelf:'center'},
 icon:{fontSize:24,fontWeight:'900',color:'#704109'},
 amount:{marginTop:6,fontSize:23,fontWeight:'900',color:'#fff0a6',textShadowColor:'#42214f',textShadowRadius:4,textShadowOffset:{width:1,height:2}},
 spark:{position:'absolute',color:'#ffe39b',fontSize:21},
});
