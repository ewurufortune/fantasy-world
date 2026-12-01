// Tokyo (Streamer Life): the map, its moving extras and its places' art. The city itself is strategy/stream-cities/sl_tokyo.js;
// the map is rendered by scripts/city-map/sl_tokyo.js (day only).
// Rooms, layouts and street fronts are generated into ./sl_tokyo-rooms (scripts/blender-tokyo/emit.py).
// Extras: Yamanote trains running round their viaduct loop, river buses on the Sumida, boats on the bay and a jet out of Haneda.
import {useMemo} from 'react';
import {Animated} from 'react-native';
import meta from '../../../assets/city/sl_tokyo/map.json';
import {Boat,Plane,useLoop} from './motion';
import type {CityExtrasProps} from './index';
import type {StreamCityUI} from './stream';
import * as PEOPLE from './sl_tokyo-people';
import {FRONTS,LAYOUTS,ROOMS} from './sl_tokyo-rooms';

const META=meta as any;
// A short green-striped Yamanote train along the rail loop (map units, already projected onto the viaduct).
function Train({k,loop,ms,phase,reverse}:{k:number;loop:number[][];ms:number;phase:number;reverse?:boolean}){
 const t=useLoop(ms,phase);
 const path=useMemo(()=>{const p=reverse?[...loop].reverse():loop;const cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const L=cum.at(-1)!;
  const ang:number[]=[];for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];let d=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(ang.length){const prev=ang.at(-1)!;while(d-prev>180)d-=360;while(d-prev<-180)d+=360;}ang.push(d);}
  return {p,ts:cum.map(c=>c/L),L,ang};},[loop,reverse]);
 return <>{[0,1,2,3,4].map(c=>{const off=c*15/path.L;// each car trails the one in front
  const u=Animated.modulo(Animated.add(t,1-off),1) as any;
  const x=u.interpolate({inputRange:path.ts,outputRange:path.p.map(q=>q[0]*k)}),y=u.interpolate({inputRange:path.ts,outputRange:path.p.map(q=>q[1]*k)}),rot=u.interpolate({inputRange:path.ts,outputRange:path.ang.map(a=>`${a}deg`)});
  const w=Math.max(6,13*k),h=Math.max(3,5*k);
  return <Animated.View key={c} style={{position:'absolute',left:-w/2,top:-h/2,width:w,height:h,borderRadius:h*.4,backgroundColor:'#eef1f3',borderBottomWidth:Math.max(1,1.6*k),borderBottomColor:'#7fbf3f',
   shadowColor:'#000',shadowOpacity:.25,shadowRadius:1,transform:[{translateX:x},{translateY:y},{rotate:rot}]}}/>;})}</>;
}
export function SlTokyoExtras({k,night}:CityExtrasProps){
 const loop=META.rail as number[][];
 return <>
  {loop?<><Train k={k} loop={loop} ms={90000} phase={0}/><Train k={k} loop={loop} ms={90000} phase={.5}/><Train k={k} loop={loop} ms={96000} phase={.25} reverse/></>:null}
  <Boat k={k} from={[1526,800]} to={[1506,620]} ms={60000} phase={.3}/>
  <Boat k={k} from={[1250,1150]} to={[1430,1190]} ms={64000} phase={.2}/>
  <Boat k={k} from={[1950,930]} to={[1960,1080]} ms={56000} phase={.6}/>
  <Boat k={k} from={[1400,960]} to={[1600,880]} ms={70000} phase={.45}/>
  {META.runway?<Plane k={k} night={night} runway={META.runway}/>:null}
 </>;
}

export const SL_TOKYO_UI:StreamCityUI={
 art:{day:require('../../../assets/city/sl_tokyo/day.webp'),night:require('../../../assets/city/sl_tokyo/day.webp'),meta:META,
  cars:{day:require('../../../assets/city/sl_tokyo/cars-day.webp'),night:require('../../../assets/city/sl_tokyo/cars-day.webp')},
  // over each landmark's roof, from the pins the renderer wrote (map.json)
  pinAt:{'tk-scramble':[480,626],'tk-shibuyasky':[690,524],'tk-donki':[425,794],'tk-konbini':[718,835],home:[285,925],'tk-takeshita':[548,461],'tk-yoyogi':[340,543],
   'tk-goldengai':[523,200],'tk-akiba':[1120,112],'tk-arcade':[1305,193],'tk-sensoji':[1402,70],'tk-tsukiji':[1329,716],'tk-seaside':[1507,1026],'tk-bigsight':[1790,979]},
  ground:{day:'#d3d0c9',night:'#d3d0c9'},Extras:SlTokyoExtras,maxCars:60},
 card:require('../../../assets/travel/sl_tokyo.webp'),
 fronts:FRONTS,
 rooms:ROOMS,
 layouts:LAYOUTS,
 people:PEOPLE,
};
