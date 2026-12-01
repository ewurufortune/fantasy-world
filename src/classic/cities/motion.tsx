// Shared map animation for Classic's city maps: loops, a departing jet, boats, searchlights and glows.
// Everything is positioned in map units (2000x1200) and scaled by k, the map's current scale.
import {useEffect,useRef} from 'react';
import {Animated,Easing,Image,Platform,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';

export const JET=require('../../../assets/city/jet.webp');
// A 0..1 value that loops forever, starting part-way through so things don't move in lockstep.
export function useLoop(ms:number,phase=0,on=true){
 const v=useRef(new Animated.Value(phase)).current;
 useEffect(()=>{if(!on)return;const loop=Animated.loop(Animated.timing(v,{toValue:1,duration:ms,easing:Easing.linear,useNativeDriver:Platform.OS!=='web'}));
  const first=Animated.timing(v,{toValue:1,duration:ms*(1-phase),easing:Easing.linear,useNativeDriver:Platform.OS!=='web'});
  first.start(({finished})=>{if(finished){v.setValue(0);loop.start();}});return()=>{first.stop();loop.stop();};},[ms,phase,on]);
 return v;
}
export function Plane({k,night,runway}:{k:number;night:boolean;runway:number[][]}){
 const [[sx,sy],[ex,ey]]=runway;// take off from the far end, toward the city
 const t=useLoop(26000,.1),ang=Math.atan2(sy-ey,sx-ex);
 const at=(f:number)=>[ex+(sx-ex)*f,ey+(sy-ey)*f];
 const [ax,ay]=at(0),[bx,by]=at(.75),[cx,cy]=at(1.9);
 const tx=t.interpolate({inputRange:[0,.3,.6,1],outputRange:[ax*k,bx*k,cx*k,cx*k]}),ty=t.interpolate({inputRange:[0,.3,.6,1],outputRange:[ay*k,by*k,cy*k,cy*k]});
 const lift=t.interpolate({inputRange:[0,.3,.6,1],outputRange:[0,0,-150*k,-150*k]}),sc=t.interpolate({inputRange:[0,.3,.6,1],outputRange:[1,1,1.7,1.7]});
 const op=t.interpolate({inputRange:[0,.03,.5,.6,1],outputRange:[0,1,1,0,0]});
 const s=Math.max(18,60*k),rot=`${ang+Math.PI}rad`;// the sprite's nose points left
 return <>
  <Animated.View style={{position:'absolute',left:-s/2,top:-s/2,width:s,height:s,opacity:Animated.multiply(op,.22) as any,transform:[{translateX:tx},{translateY:ty},{rotate:rot}]}}><Image source={JET} style={{width:s,height:s,tintColor:'#000'}}/></Animated.View>
  <Animated.View style={{position:'absolute',left:-s/2,top:-s/2,width:s,height:s,opacity:op,transform:[{translateX:tx},{translateY:ty},{translateY:lift},{scale:sc},{rotate:rot}]}}><Image source={JET} style={{width:s,height:s}}/>
   {night?<View style={{position:'absolute',left:s*.5-2,top:s*.5-2,width:4,height:4,borderRadius:2,backgroundColor:'#ff4b4b'}}/>:null}</Animated.View>
 </>;
}
export function Boat({k,from,to,ms,phase}:{k:number;from:number[];to:number[];ms:number;phase:number}){
 const t=useLoop(ms,phase),go=t.interpolate({inputRange:[0,.5,1],outputRange:[0,1,0]});
 const w=Math.max(8,16*k),h=Math.max(4,6*k);
 return <Animated.View style={{position:'absolute',left:-w/2,top:-h/2,transform:[{translateX:go.interpolate({inputRange:[0,1],outputRange:[from[0]*k,to[0]*k]})},{translateY:go.interpolate({inputRange:[0,1],outputRange:[from[1]*k,to[1]*k]})}]}}>
  <View style={{position:'absolute',left:-w*.9,top:h*.15,width:w*1.2,height:h*.7,borderRadius:h,backgroundColor:'#ffffff55'}}/>
  <View style={{width:w,height:h,borderRadius:h/2,backgroundColor:'#fbfaf6',borderWidth:.5,borderColor:'#0003'}}/>
 </Animated.View>;
}
// Night only: searchlights sweeping over the club and the Grand Hall.
export function Searchlight({k,x,y,phase}:{k:number;x:number;y:number;phase:number}){
 const t=useLoop(7000,phase),w=Math.max(10,22*k),h=320*k;
 return <Animated.View style={{position:'absolute',left:x*k-w/2,top:y*k-h,width:w,height:h,transformOrigin:'bottom',transform:[{rotate:t.interpolate({inputRange:[0,.5,1],outputRange:['-28deg','28deg','-28deg']})}]}}>
  <LinearGradient colors={['#e7dcff00','#e7dcff55']} style={{flex:1,borderTopLeftRadius:w,borderTopRightRadius:w}}/>
 </Animated.View>;
}
export function Glow({k,x,y,rx,ry,color}:{k:number;x:number;y:number;rx:number;ry:number;color:string}){
 const t=useLoop(2600,0);
 return <Animated.View style={{position:'absolute',left:(x-rx)*k,top:(y-ry)*k,width:rx*2*k,height:ry*2*k,borderRadius:rx*k,backgroundColor:color,opacity:t.interpolate({inputRange:[0,.5,1],outputRange:[.08,.22,.08]})}}/>;
}
