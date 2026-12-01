import {memo,useEffect,useMemo,useState} from 'react';
import {Image,StyleSheet,View} from 'react-native';
import {defaultAppearance} from '../../character.mjs';
import {cachedPose,requestPose} from '../../PortraitCache';
import {usePlayerAppearance} from '../ep1/kit';
import crowdSheet from '../arrival-crowd.json';
import {carStills} from '../luxury-look';
import {EntranceSigns,type FrontWords} from './entrance-signs';
import {STREAM_FRONT_ART} from '../cities/stream';
import {ART_H,ART_W,CROWD_STANDING,CROWD_SCALE,DOOR_X,DOOR_Y,LANE,carBox,heightAt,playerBox,type EntrancePlan} from './entrance-plan';

// The still at the top of a place's screen: the street front, you arriving (your own look, in a pose from the hidden
// PoseRenderer), your ride (your primary car or the helicopter; nothing when you're on foot), and whoever is waiting outside as black silhouettes. The signs' words (the place's name,
// this week's show) are written over the art by ./entrance-signs.tsx. Nothing moves; ./entrance-plan.ts
// picks the shot for each visit.

const FRONTS:Record<string,any>={
 label:require('../../../assets/arrivals/label.webp'),arena:require('../../../assets/arrivals/arena.webp'),studio:require('../../../assets/arrivals/studio.webp'),
 club:require('../../../assets/arrivals/club.webp'),events:require('../../../assets/arrivals/events.webp'),backlot:require('../../../assets/arrivals/backlot.webp'),
 yacht:require('../../../assets/arrivals/yacht.webp'),jet:require('../../../assets/arrivals/jet.webp'),police:require('../../../assets/arrivals/police.webp'),
 court:require('../../../assets/arrivals/court.webp'),home:require('../../../assets/arrivals/home.webp'),mansion:require('../../../assets/arrivals/mansion.webp'),
 island:require('../../../assets/arrivals/island.webp'),
 'poppywood/club':require('../../../assets/arrivals/poppywood/club.webp'),'poppywood/studio':require('../../../assets/arrivals/poppywood/studio.webp'),'poppywood/jet':require('../../../assets/arrivals/poppywood/jet.webp'),
 'seoul/club':require('../../../assets/arrivals/seoul/club.webp'),'seoul/studio':require('../../../assets/arrivals/seoul/studio.webp'),'seoul/jet':require('../../../assets/arrivals/seoul/jet.webp'),
 'london/club':require('../../../assets/arrivals/london/club.webp'),'london/studio':require('../../../assets/arrivals/london/studio.webp'),'london/jet':require('../../../assets/arrivals/london/jet.webp'),
 'atlanta/club':require('../../../assets/arrivals/atlanta/club.webp'),'atlanta/studio':require('../../../assets/arrivals/atlanta/studio.webp'),'atlanta/jet':require('../../../assets/arrivals/atlanta/jet.webp'),
 'tokyo/club':require('../../../assets/arrivals/tokyo/club.webp'),'tokyo/studio':require('../../../assets/arrivals/tokyo/studio.webp'),'tokyo/jet':require('../../../assets/arrivals/tokyo/jet.webp'),
 'paris/club':require('../../../assets/arrivals/paris/club.webp'),'paris/studio':require('../../../assets/arrivals/paris/studio.webp'),'paris/jet':require('../../../assets/arrivals/paris/jet.webp'),
 'lagos/club':require('../../../assets/arrivals/lagos/club.webp'),'lagos/studio':require('../../../assets/arrivals/lagos/studio.webp'),'lagos/jet':require('../../../assets/arrivals/lagos/jet.webp'),
 'rio/club':require('../../../assets/arrivals/rio/club.webp'),'rio/studio':require('../../../assets/arrivals/rio/studio.webp'),'rio/jet':require('../../../assets/arrivals/rio/jet.webp'),
 'newyork/club':require('../../../assets/arrivals/newyork/club.webp'),'newyork/studio':require('../../../assets/arrivals/newyork/studio.webp'),'newyork/jet':require('../../../assets/arrivals/newyork/jet.webp'),
 // streamer-fronts:start
 'vicecity/bayfront':require('../../../assets/arrivals/vicecity/bayfront.webp'),
 'vicecity/birdbowl':require('../../../assets/arrivals/vicecity/birdbowl.webp'),
 'vicecity/club':require('../../../assets/arrivals/vicecity/club.webp'),
 'vicecity/court':require('../../../assets/arrivals/vicecity/court.webp'),
 'vicecity/crandon':require('../../../assets/arrivals/vicecity/crandon.webp'),
 'vicecity/designdistrict':require('../../../assets/arrivals/vicecity/designdistrict.webp'),
 'vicecity/edgewater':require('../../../assets/arrivals/vicecity/edgewater.webp'),
 'vicecity/events':require('../../../assets/arrivals/vicecity/events.webp'),
 'vicecity/frost':require('../../../assets/arrivals/vicecity/frost.webp'),
 'vicecity/grovehouse':require('../../../assets/arrivals/vicecity/grovehouse.webp'),
 'vicecity/gym':require('../../../assets/arrivals/vicecity/gym.webp'),
 'vicecity/home':require('../../../assets/arrivals/vicecity/home.webp'),
 'vicecity/island':require('../../../assets/arrivals/vicecity/island.webp'),
 'vicecity/jungleisland':require('../../../assets/arrivals/vicecity/jungleisland.webp'),
 'vicecity/knightcenter':require('../../../assets/arrivals/vicecity/knightcenter.webp'),
 'vicecity/loandepot':require('../../../assets/arrivals/vicecity/loandepot.webp'),
 'vicecity/mansion':require('../../../assets/arrivals/vicecity/mansion.webp'),
 'vicecity/metromover':require('../../../assets/arrivals/vicecity/metromover.webp'),
 'vicecity/mia':require('../../../assets/arrivals/vicecity/mia.webp'),
 'vicecity/police':require('../../../assets/arrivals/vicecity/police.webp'),
 'vicecity/speedway':require('../../../assets/arrivals/vicecity/speedway.webp'),
 'vicecity/umiami':require('../../../assets/arrivals/vicecity/umiami.webp'),
 'vicecity/venetianpool':require('../../../assets/arrivals/vicecity/venetianpool.webp'),
 'vicecity/versailles':require('../../../assets/arrivals/vicecity/versailles.webp'),
 'vicecity/vizcaya':require('../../../assets/arrivals/vicecity/vizcaya.webp'),
 'vicecity/worldcenter':require('../../../assets/arrivals/vicecity/worldcenter.webp'),
 'vicecity/yacht':require('../../../assets/arrivals/vicecity/yacht.webp'),
 // streamer-fronts:end
};
const ATLAS=require('../../../assets/arrivals/crowd.png'),SOFT=require('../../../assets/arrivals/soft.webp');
const LOOKS:Record<string,string[]>={fan:['cheer','cheer','clap','film','stand','dance'],camera:['film'],guard:['stand'],door:['stand'],queue:['stand','stand','film']};
const byPose:Record<string,typeof crowdSheet.people>={};
for(const p of crowdSheet.people)(byPose[p.pose]||=[]).push(p);

/** Your pose picture, fading in once it's been taken (it's cached on disk after the first time). */
function You({plan,X,Y,s}:{plan:EntrancePlan;X:(x:number)=>number;Y:(y:number)=>number;s:number}){
 const appearance=usePlayerAppearance()||(defaultAppearance as any),pose=plan.player.pose,key=JSON.stringify(pose);
 const [uri,setUri]=useState<string|null>(()=>cachedPose(appearance,pose));
 useEffect(()=>{
  let live=true;const ready=cachedPose(appearance,pose);setUri(ready);
  if(!ready)requestPose(appearance,pose).then(u=>{if(live)setUri(u);}).catch(()=>{});
  return()=>{live=false;};
 },[appearance,key]);
 if(!uri)return null;
 const b=playerBox(plan.player);
 return <Image source={{uri}} fadeDuration={250} style={{position:'absolute',left:X(b.left),top:Y(b.top),width:b.width*s,height:b.height*s,transform:[{scaleX:plan.player.flip?-1:1}]}}/>;
}

export const EntranceStill=memo(function EntranceStill({plan,words}:{plan:EntrancePlan;words?:FrontWords}){
 const {s,ox,oy}=plan,X=(x:number)=>ox+x*s,Y=(y:number)=>oy+y*s;
 const layers=useMemo(()=>{
  const list:{y:number;node:React.ReactNode}[]=[];
  plan.people.forEach((p,i)=>{
   const looks=LOOKS[p.kind],pose=looks[Math.floor(p.pick*looks.length)],pool=byPose[pose]||crowdSheet.people,q=pool[Math.floor((p.pick*997)%1*pool.length)];
   const h=heightAt(p.y)*CROWD_SCALE*p.scale,f=h/CROWD_STANDING;
   list.push({y:p.y,node:<View key={'p'+i}>
    <Image source={SOFT} tintColor="#0a0614" style={{position:'absolute',opacity:.3,left:X(p.x-h*.16),top:Y(p.y-h*.05),width:h*.32*s,height:h*.1*s}}/>
    <View style={{position:'absolute',overflow:'hidden',left:X(p.x)-(p.flip?q.w-q.footX:q.footX)*f*s,top:Y(p.y)-q.footY*f*s,width:q.w*f*s,height:q.h*f*s,transform:[{scaleX:p.flip?-1:1}]}}>
     <Image source={ATLAS} style={{position:'absolute',left:-q.x*f*s,top:-q.y*f*s,width:crowdSheet.width*f*s,height:crowdSheet.height*f*s}}/>
    </View>
    {p.flash?<Image source={SOFT} style={{position:'absolute',opacity:.95,left:X(p.x+(p.flip?-1:1)*h*.2-h*.4),top:Y(p.y-h*.82-h*.4),width:h*.8*s,height:h*.8*s}}/>:null}
   </View>});
  });
  if(plan.car){const b=carBox(plan.car);list.push({y:plan.car.ground??LANE,node:<Image key="car" source={carStills[plan.car.vehicle]} style={{position:'absolute',left:X(b.left),top:Y(b.top),width:b.width*s,height:b.height*s}}/>});}
  return list;
 },[plan]);
 const all=[...layers,{y:plan.player.y,node:<You key="you" plan={plan} X={X} Y={Y} s={s}/>}].sort((a,b)=>a.y-b.y);
 return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:plan.sky,overflow:'hidden'}]}>
  <Image source={FRONTS[plan.art]||STREAM_FRONT_ART[plan.art]||FRONTS.label} resizeMode="stretch" style={{position:'absolute',left:ox,top:oy,width:ART_W*s,height:ART_H*s}}/>
  {words?<EntranceSigns art={plan.art} words={words} X={X} Y={Y} s={s}/>:null}
  <Image source={SOFT} tintColor="#fff0d2" style={{position:'absolute',opacity:.5,left:X(DOOR_X-130),top:Y(DOOR_Y-220),width:260*s,height:260*s}}/>
  {all.map(l=>l.node)}
 </View>;
});
