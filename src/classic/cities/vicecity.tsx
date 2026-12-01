// Fantasy World's map, The Realms, over its art (the internal city id stays vicecity): ships on the sea lanes, riders and
// covered wagons on the roads (the traffic sprite sheet), a dragon crossing the sky with its shadow on the land, and at
// night torches and window light at the Prancing Pony, the Chameleon and the tourney grounds while the Wall glows pale.
// The art, the pin boxes, the lanes and the flight path come from scripts/city-map/vicecity.js.
import {useMemo} from 'react';
import {Animated,Image,View} from 'react-native';
import viceMeta from '../../../assets/city/vicecity/map.json';
import {Glow,useLoop} from './motion';
import type {CityExtrasProps} from './index';

const META=viceMeta as any;
const BOATS:number[][][]=META.boats||[];
const WALL:number[][]=META.wall||[];
const DRAGON=require('../../../assets/city/vicecity/dragon.webp');
const mid=(id:string)=>{const p=META.pins[id];return {x:(p.x0+p.x1)/2,y:(p.top+p.y1)/2,top:p.top,w:p.x1-p.x0,h:p.y1-p.top};};
/** Where each place's pin floats: its `at` spot in docs/world.md (map units, 2000x1200), over its landmark in the art. */
export const PIN_AT_REALMS:Record<string,[number,number]>={
 winterfell:[950,280],castleblack:[900,90],kingslanding:[1300,560],minastirith:[960,860],rivendell:[730,520],hobbiton:[250,640],
 bree:[470,620],hogwarts:[300,170],hogsmeade:[470,250],novigrad:[1720,420],kaermorhen:[1780,180],cairparavel:[420,1040],
 lanternwaste:[200,900],mountdoom:[1260,1000],club:[1820,520],events:[1420,480],home:[520,700],court:[1240,470],police:[1360,650],
 yacht:[80,560],
};
// A sailing ship going out along its lane and back, turning round at each end.
function Ship({k,from,to,ms,phase}:{k:number;from:number[];to:number[];ms:number;phase:number}){
 const t=useLoop(ms,phase),go=t.interpolate({inputRange:[0,.5,1],outputRange:[0,1,0]});
 const right=to[0]>=from[0],w=Math.max(9,16*k),h=Math.max(8,15*k);
 const flip=t.interpolate({inputRange:[0,.499,.5,1],outputRange:right?[1,1,-1,-1]:[-1,-1,1,1]});
 return <Animated.View style={{position:'absolute',left:-w/2,top:-h,width:w,height:h,transform:[{translateX:go.interpolate({inputRange:[0,1],outputRange:[from[0]*k,to[0]*k]})},{translateY:go.interpolate({inputRange:[0,1],outputRange:[from[1]*k,to[1]*k]})},{scaleX:flip}]}}>
  <View style={{position:'absolute',left:-w*.8,bottom:-h*.06,width:w*1.1,height:h*.16,borderRadius:h,backgroundColor:'#ffffff44'}}/>
  <View style={{position:'absolute',left:w*.42,bottom:h*.2,width:Math.max(1,w*.06),height:h*.8,backgroundColor:'#4a3626'}}/>
  <View style={{position:'absolute',left:w*.18,bottom:h*.34,width:w*.52,height:h*.56,borderTopRightRadius:w*.3,backgroundColor:'#f4efe2',borderWidth:.5,borderColor:'#0002'}}/>
  <View style={{position:'absolute',left:0,bottom:0,width:w,height:h*.26,borderBottomLeftRadius:h*.3,borderBottomRightRadius:h*.14,backgroundColor:'#6a4a32'}}/>
 </Animated.View>;
}
// The dragon: once round the loop it crosses the sky along META.flight, flapping, its shadow sliding over the land below.
function Dragon({k,path,night}:{k:number;path:number[][];night:boolean}){
 const t=useLoop(70000,.15),flap=useLoop(900,0);
 const a=useMemo(()=>{const cum=[0];for(let i=1;i<path.length;i++)cum.push(cum[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));const L=cum.at(-1)!;
  const ts=cum.map(c=>c/L*.45);// crosses in the first 45% of the loop, then the sky is empty
  const ang=path.map((_,i)=>{const p=path[Math.max(0,i-1)],q=path[Math.min(path.length-1,i+1)];return Math.atan2(q[1]-p[1],q[0]-p[0]);});
  return {ts:[...ts,1],xs:[...path.map(p=>p[0]),path.at(-1)![0]],ys:[...path.map(p=>p[1]),path.at(-1)![1]],ang:[...ang,ang.at(-1)!]};},[path]);
 const x=t.interpolate({inputRange:a.ts,outputRange:a.xs.map(v=>v*k)}),y=t.interpolate({inputRange:a.ts,outputRange:a.ys.map(v=>v*k)});
 const rot=t.interpolate({inputRange:a.ts,outputRange:a.ang.map(v=>`${v}rad`)});
 const op=t.interpolate({inputRange:[0,.02,.43,.45,1],outputRange:[0,1,1,0,0]});
 const wing=flap.interpolate({inputRange:[0,.5,1],outputRange:[1,.62,1]});
 const s=Math.max(28,90*k);
 return <>
  <Animated.View style={{position:'absolute',left:-s/2,top:-s/2,width:s,height:s,opacity:Animated.multiply(op,night?.12:.25) as any,transform:[{translateX:x},{translateY:y},{translateY:120*k},{rotate:rot},{scaleY:wing}]}}><Image source={DRAGON} style={{width:s,height:s,tintColor:'#000'}}/></Animated.View>
  <Animated.View style={{position:'absolute',left:-s/2,top:-s/2,width:s,height:s,opacity:op,transform:[{translateX:x},{translateY:y},{rotate:rot},{scaleY:wing}]}}><Image source={DRAGON} style={{width:s,height:s}}/></Animated.View>
 </>;
}
export function ViceCityExtras({k,night}:CityExtrasProps){
 const club=mid('club'),events=mid('events'),home=mid('home'),pony=PIN_AT_REALMS.home;
 return <>
  {BOATS.map(([from,to],i)=><Ship key={i} k={k} from={from} to={to} ms={52000+i*6000} phase={(i*.29)%1}/>)}
  {night?<>
   {WALL.map(([x,y],i)=><Glow key={i} k={k} x={x} y={y} rx={70} ry={26} color="#cfeaff"/>)}
   <Glow k={k} x={home.x} y={home.y} rx={home.w*.45} ry={home.h*.35} color="#ffb860"/>
   <Glow k={k} x={pony[0]} y={pony[1]+14} rx={18} ry={10} color="#ffd27a"/>
   <Glow k={k} x={club.x} y={club.y} rx={club.w*.45} ry={club.h*.38} color="#7cf0a0"/>
   <Glow k={k} x={events.x} y={events.y} rx={events.w*.42} ry={events.h*.32} color="#ffa040"/>
  </>:null}
  {META.flight?<Dragon k={k} path={META.flight} night={night}/>:null}
 </>;
}
