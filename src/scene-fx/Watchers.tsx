import {memo,useEffect,useMemo,useRef} from 'react';
import {Animated,Easing,View} from 'react-native';
import {peopleLayers} from '../classic/places/props';
import {watcherPoses} from './moods.mjs';

// People stopping to watch you: the black medieval silhouettes in classic/places/props.ts (scripts/medieval-crowd),
// standing a little behind you in the room's 1920 × 1080 world pixels: in front of its furniture (as in the frames' Stage)
// and behind you.
// How many is watcherCount() in moods.mjs. Cheering and clapping ones bounce a little; the rest stand and film.

function rng(seed:number){let v=Math.abs(Math.floor(seed))%2147483647||7;return ()=>(v=v*16807%2147483647)/2147483647;}

function Bob({children,i,lively,still}:{children:React.ReactNode;i:number;lively:boolean;still:boolean}){
 const v=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  if(still)return;
  const ms=lively?520+(i%3)*90:2600+(i%4)*400,amp=1;
  const anim=Animated.sequence([Animated.delay((i*173)%700),Animated.loop(Animated.sequence([
   Animated.timing(v,{toValue:amp,duration:ms/2,easing:Easing.inOut(Easing.sin),useNativeDriver:true}),
   Animated.timing(v,{toValue:0,duration:ms/2,easing:Easing.inOut(Easing.sin),useNativeDriver:true})]))]);
  anim.start();return()=>anim.stop();
 },[v,i,lively,still]);
 const translateY=v.interpolate({inputRange:[0,1],outputRange:[0,lively?-7:-2]});
 return <Animated.View style={{position:'absolute',left:0,top:0,right:0,bottom:0,transform:[{translateY}]}}>{children}</Animated.View>;
}

/**
 * @param count how many watch (0 draws nothing)
 * @param centerX where you stand across the room, world px, so they gather around you
 * @param depth how far you stand from the camera, metres (a 1.75 m figure's size in the rooms' 32 mm camera)
 * @param scale world px → screen px
 */
export const Watchers=memo(function Watchers({count,rank,spectacle,centerX=960,depth=5.7,scale,seed=1,still=false,zIndex=0}:{count:number;rank:number;spectacle:number;centerX?:number;depth?:number;scale:number;seed?:number;still?:boolean;zIndex?:number}){
 const people=useMemo(()=>{
  if(!count)return [];
  const r=rng(seed*31+count),poses=watcherPoses(count,rank,spectacle,seed);
  const list=poses.map((who,i)=>{
   // Alternate sides, spreading out as the crowd grows; nearer ones stand further from you so they don't crowd the shot.
   const side=i%2?1:-1,spread=Math.floor(i/2);
   // A fifth again to nearly twice as far from the camera as you are, so they read as people at the back. The camera frames
   // you left of centre with room on your right, so most of them gather on that side.
   const d=depth*(1.2+r()*.6);
   const x=centerX+(side>0?1:-.55)*(130+spread*120+r()*80);
   return {who,x,d,flip:side>0};
  });
  // Furthest first, so nearer people stand in front of them.
  return peopleLayers(list.sort((a,b)=>b.d-a.d).map(p=>[p.who,p.x,p.d,p.flip])).map((layer,i)=>({layer,lively:/cheer|clap/.test(layer.name)}));
 },[count,rank,spectacle,centerX,depth,seed]);
 if(!people.length||!scale)return null;
 return <View pointerEvents="none" style={{position:'absolute',left:0,top:0,width:1920*scale,height:1080*scale,zIndex}}>
  {people.map(({layer,lively},i)=><View key={layer.name} style={{position:'absolute',left:layer.x*scale,top:layer.y*scale,width:layer.width*scale,height:layer.height*scale,transform:layer.flip?[{scaleX:-1}]:undefined}}>
   <Bob i={i} lively={lively} still={still}><Animated.Image source={layer.source} resizeMode="stretch" style={{width:'100%',height:'100%'}}/></Bob>
  </View>)}
 </View>;
});
