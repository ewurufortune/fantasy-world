import Text from './CampaignText';
import {useEffect,useRef,useState} from 'react';
import {Animated,Pressable,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {applyCareer,careerActions,type Career} from './career';
export const locationActivities:Record<string,string[]>={cafe:['unwind','work'],rooftop:['unwind'],street:['work'],podcast:['radio'],club:['show'],concert:['show']};
export default function LocationActivities({location,career,setCareer}:{location:string;career:Career;setCareer:(update:(s:Career)=>Career)=>void}){
 const [attempted,setAttempted]=useState(false);
 const activities=careerActions.filter(a=>locationActivities[location]?.includes(a.id));
 if(!activities.length)return null;
 return <View pointerEvents="box-none" style={{position:'absolute',bottom:32,left:24,right:24,zIndex:20,alignItems:'center',gap:8}}>
  {attempted&&!!career.notice&&<Text accessibilityRole="alert" style={{backgroundColor:'#ffffffed',color:'#51415e',borderRadius:12,padding:10,fontSize:12}}>{career.notice}</Text>}
  {activities.map(a=><ActionPill key={a.id} label={a.label} energy={a.energy} cash={a.cash} disabled={career.energy<a.energy||career.cash<a.cash} onPress={()=>{
   setCareer(s=>{try{return applyCareer(s,{type:'activity',id:a.id});}catch(error){return {...s,notice:error instanceof Error?error.message:String(error)};}});
   setAttempted(true);
  }}/>) }
 </View>;
}
export function ActionPill({label,energy,cash,disabled,onPress}:{label:string;energy:number;cash:number;disabled:boolean;onPress:()=>void}){
 const fill=useRef(new Animated.Value(0)).current;const busy=useRef(false);const [running,setRunning]=useState(false);
 useEffect(()=>()=>{fill.stopAnimation();},[fill]);
 return <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${energy} energy${cash?`, $${cash}`:''}`} accessibilityState={{disabled:disabled||running}} disabled={disabled||running} onPress={()=>{if(busy.current)return;busy.current=true;setRunning(true);fill.setValue(0);Animated.timing(fill,{toValue:1,duration:650,useNativeDriver:false}).start(({finished})=>{if(finished){onPress();fill.setValue(0);busy.current=false;setRunning(false);}});}} style={{width:'100%',maxWidth:320,borderRadius:28,borderWidth:2,borderColor:'#302535',padding:5,opacity:disabled?.5:1}}>
  <LinearGradient colors={['#fff','#fff','#d2e7f1','#fff']} locations={[0,.49,.54,1]} style={{position:'absolute',top:0,bottom:0,left:0,right:0,borderRadius:26}}/>
  <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
   <View style={{flex:1,borderRadius:22,overflow:'hidden',backgroundColor:'#191020',paddingVertical:10,paddingHorizontal:13}}>
    <Animated.View style={{position:'absolute',top:0,bottom:0,left:0,width:fill.interpolate({inputRange:[0,1],outputRange:['0%','100%']})}}><LinearGradient colors={['#f4aaff','#d030c8','#8a1596']} style={{flex:1}}/></Animated.View>
    <Text style={{color:'#fff',fontSize:13,fontWeight:'900'}}>{label}</Text>
   </View>
   <Text style={{color:'#33283d',fontSize:14,fontWeight:'900',paddingRight:7}}>ϟ {energy}{cash?` · $${cash}`:''}</Text>
  </View>
 </Pressable>;
}
