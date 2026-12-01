// Paris's animation over the map art: bateaux-mouches on the Seine, a jet leaving the airfield, and at night the
// Eiffel Tower's sparkle and beacon and a pink glow over the arena.
import {Animated,View} from 'react-native';
import parisMeta from '../../../assets/city/paris/map.json';
import {Boat,Glow,Plane,useLoop} from './motion';
import type {CityExtrasProps} from './index';

// The tower in the art: its beacon, and how far down and how wide its sparkle spreads (map units).
const TOP=[360,765],H=165;
// Fixed spots so the sparkle is the same every render: [share of the way down, share of the half-width either side].
const SPARKS=Array.from({length:28},(_,i)=>{const f=((i*37)%28)/28*.92+.04,s=(((i*53)%28)/28)*2-1;return [f,s,(i*0.137)%1];});

function Spark({k,f,s,phase}:{k:number;f:number;s:number;phase:number}){
 const t=useLoop(900+Math.round(phase*700),phase);
 const half=6+58*Math.pow(f,1.6),x=TOP[0]+s*half,y=TOP[1]+f*H,r=Math.max(1.5,2.6*k);
 return <Animated.View style={{position:'absolute',left:x*k-r,top:y*k-r,width:r*2,height:r*2,borderRadius:r,backgroundColor:'#fffbea',
  opacity:t.interpolate({inputRange:[0,.15,.3,1],outputRange:[0,1,0,0]})}}/>;
}

export function ParisExtras({k,night}:CityExtrasProps){
 return <>
  <Boat k={k} from={[700,645]} to={[900,590]} ms={60000} phase={.2}/>
  <Boat k={k} from={[1960,882]} to={[1710,735]} ms={58000} phase={.6}/>
  <Boat k={k} from={[150,907]} to={[420,783]} ms={52000} phase={.4}/>
  <Plane k={k} night={night} runway={(parisMeta as any).runway}/>
  {night?<>
   <Glow k={k} x={1822} y={650} rx={150} ry={85} color="#ff4fb0"/>
   <Glow k={k} x={TOP[0]} y={TOP[1]} rx={26} ry={26} color="#ffe7a0"/>
   <View pointerEvents="none" style={{position:'absolute',left:0,top:0}}>{SPARKS.map(([f,s,p],i)=><Spark key={i} k={k} f={f} s={s} phase={p}/>)}</View>
  </>:null}
 </>;
}
