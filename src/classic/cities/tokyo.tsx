// Tokyo's animation over the map art: Yamanote trains running round their viaduct loop, boats on the bay, a jet
// leaving the bay airport, and at night a glow over the arena and searchlights over the club on the scramble crossing.
import {useMemo} from 'react';
import {Animated} from 'react-native';
import tokyoMeta from '../../../assets/city/tokyo/map.json';
import {Boat,Glow,Plane,Searchlight,useLoop} from './motion';
import type {CityExtrasProps} from './index';

const META=tokyoMeta as any;
// A short green-striped train running along the rail loop (map units, already projected onto the viaduct).
function Train({k,loop,ms,phase,reverse,night}:{k:number;loop:number[][];ms:number;phase:number;reverse?:boolean;night:boolean}){
 const t=useLoop(ms,phase);
 const path=useMemo(()=>{const p=reverse?[...loop].reverse():loop;const cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const L=cum.at(-1)!;
  const ang:number[]=[];for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];let d=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(ang.length){const prev=ang.at(-1)!;while(d-prev>180)d-=360;while(d-prev<-180)d+=360;}ang.push(d);}
  return {p,ts:cum.map(c=>c/L),L,ang};},[loop,reverse]);
 const cars=[0,1,2,3,4];
 return <>{cars.map(c=>{const off=c*15/path.L;// each car trails the one in front
  const u=Animated.modulo(Animated.add(t,1-off),1) as any;
  const x=u.interpolate({inputRange:path.ts,outputRange:path.p.map(q=>q[0]*k)}),y=u.interpolate({inputRange:path.ts,outputRange:path.p.map(q=>q[1]*k)}),rot=u.interpolate({inputRange:path.ts,outputRange:path.ang.map(a=>`${a}deg`)});
  const w=Math.max(6,13*k),h=Math.max(3,5*k);
  return <Animated.View key={c} style={{position:'absolute',left:-w/2,top:-h/2,width:w,height:h,borderRadius:h*.4,backgroundColor:night?'#fff6dc':'#eef1f3',borderBottomWidth:Math.max(1,1.6*k),borderBottomColor:'#2fa152',
   shadowColor:night?'#fff2c8':'#000',shadowOpacity:night?.9:.25,shadowRadius:night?4:1,transform:[{translateX:x},{translateY:y},{rotate:rot}]}}/>;})}</>;
}
export function TokyoExtras({k,night}:CityExtrasProps){
 const loop=META.rail as number[][];
 return <>
  {loop?<><Train k={k} loop={loop} ms={90000} phase={0} night={night}/><Train k={k} loop={loop} ms={90000} phase={.5} night={night}/><Train k={k} loop={loop} ms={96000} phase={.25} reverse night={night}/></>:null}
  <Boat k={k} from={[880,1170]} to={[1120,1120]} ms={64000} phase={.2}/>
  <Boat k={k} from={[1700,940]} to={[1950,915]} ms={56000} phase={.6}/>
  <Boat k={k} from={[1542,870]} to={[1600,640]} ms={70000} phase={.4}/>
  {META.runway?<Plane k={k} night={night} runway={META.runway}/>:null}
  {night?<>
   <Glow k={k} x={1120} y={190} rx={110} ry={70} color="#ff6fd0"/>
   <Glow k={k} x={900} y={770} rx={40} ry={70} color="#ff8a3a"/>
   <Searchlight k={k} x={370} y={720} phase={0}/><Searchlight k={k} x={400} y={720} phase={.45}/>
  </>:null}
 </>;
}
