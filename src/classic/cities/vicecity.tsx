// Streamer Life's Miami over the map art: Metromover cars running round their downtown loop, boats on the bay, a jet
// leaving Miami International, and at night the Club Space terrace, the ballpark lights and searchlights over the
// Arsht Center's awards carpet.
import {useMemo} from 'react';
import {Animated} from 'react-native';
import viceMeta from '../../../assets/city/vicecity/map.json';
import {Boat,Glow,Plane,Searchlight,useLoop} from './motion';
import type {CityExtrasProps} from './index';

const META=viceMeta as any;
const BOATS:number[][][]=META.boats||[];
const mid=(id:string)=>{const p=META.pins[id];return {x:(p.x0+p.x1)/2,y:(p.top+p.y1)/2,top:p.top,w:p.x1-p.x0,h:p.y1-p.top};};
// A two-car Metromover train on the loop (map units, already projected onto the guideway).
function Mover({k,loop,ms,phase,reverse,night}:{k:number;loop:number[][];ms:number;phase:number;reverse?:boolean;night:boolean}){
 const t=useLoop(ms,phase);
 const path=useMemo(()=>{const p=reverse?[...loop].reverse():loop;const cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const L=cum.at(-1)!;
  const ang:number[]=[];for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];let d=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(ang.length){const prev=ang.at(-1)!;while(d-prev>180)d-=360;while(d-prev<-180)d+=360;}ang.push(d);}
  return {p,ts:cum.map(c=>c/L),L,ang};},[loop,reverse]);
 return <>{[0,1].map(c=>{const off=c*13/path.L;
  const u=Animated.modulo(Animated.add(t,1-off),1) as any;
  const x=u.interpolate({inputRange:path.ts,outputRange:path.p.map(q=>q[0]*k)}),y=u.interpolate({inputRange:path.ts,outputRange:path.p.map(q=>q[1]*k)}),rot=u.interpolate({inputRange:path.ts,outputRange:path.ang.map(a=>`${a}deg`)});
  const w=Math.max(6,12*k),h=Math.max(3,5*k);
  return <Animated.View key={c} style={{position:'absolute',left:-w/2,top:-h/2,width:w,height:h,borderRadius:h*.45,backgroundColor:night?'#f2fffd':'#f4f6f7',borderBottomWidth:Math.max(1,1.6*k),borderBottomColor:'#2fd0c4',
   shadowColor:night?'#9ff5ec':'#000',shadowOpacity:night?.9:.25,shadowRadius:night?4:1,transform:[{translateX:x},{translateY:y},{rotate:rot}]}}/>;})}</>;
}
export function ViceCityExtras({k,night}:CityExtrasProps){
 const loop=META.rail as number[][]|undefined;
 const club=mid('club'),events=mid('events'),park=mid('loandepot');
 return <>
  {loop?<><Mover k={k} loop={loop} ms={52000} phase={0} night={night}/><Mover k={k} loop={loop} ms={52000} phase={.5} night={night}/></>:null}
  {BOATS.map(([from,to],i)=><Boat key={i} k={k} from={from} to={to} ms={42000+i*7000} phase={(i*.29)%1}/>)}
  {META.runway?<Plane k={k} night={night} runway={META.runway}/>:null}
  {night?<>
   <Glow k={k} x={club.x} y={club.y-10} rx={club.w*.4} ry={club.h*.35} color="#ff4fb0"/>
   <Glow k={k} x={park.x} y={park.y} rx={park.w*.45} ry={park.h*.35} color="#fff3c4"/>
   <Searchlight k={k} x={events.x-40} y={events.top+40} phase={0}/><Searchlight k={k} x={events.x+40} y={events.top+40} phase={.5}/>
  </>:null}
 </>;
}
