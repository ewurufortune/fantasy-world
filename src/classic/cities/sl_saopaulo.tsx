// São Paulo for Streamer Life (strategy/stream-cities/sl_saopaulo.js): the day map, its places' street fronts, the rooms
// their actions play in, and the city's people. Over the map: jets leaving Guarulhos, sailboats on the Guarapiranga
// and the city's famous helicopters hopping between the towers of Faria Lima and Paulista.
import {Animated,View} from 'react-native';
import spMeta from '../../../assets/city/sl_saopaulo/map.json';
import {Boat,Plane,useLoop} from './motion';
import type {CityExtrasProps} from './index';
import type {StreamCityUI} from './stream';
import {FRONTS,ROOMS} from './sl_saopaulo-art';
import * as PEOPLE from './sl_saopaulo-people';

const META=spMeta as any;
// Each pin floats over the upper third of its landmark (map units).
const PIN_AT:Record<string,[number,number]>=Object.fromEntries(Object.entries(META.pins as Record<string,{top:number;x0:number;x1:number;y1:number}>)
 .map(([id,p])=>[id,[Math.round((p.x0+p.x1)/2),Math.round(p.top+(p.y1-p.top)*.35)]]));

// A helicopter crossing between two rooftops: it lifts, cruises over the city with its shadow on the streets, and lands.
function Heli({k,from,to,ms,phase}:{k:number;from:number[];to:number[];ms:number;phase:number}){
 const t=useLoop(ms,phase),ii=[0,.08,.42,.5,.58,.92,1];
 const go=t.interpolate({inputRange:ii,outputRange:[0,0,1,1,1,0,0]});
 const up=t.interpolate({inputRange:ii,outputRange:[0,-26*k,-26*k,0,-26*k,-26*k,0]});
 const x=go.interpolate({inputRange:[0,1],outputRange:[from[0]*k,to[0]*k]}),y=go.interpolate({inputRange:[0,1],outputRange:[from[1]*k,to[1]*k]});
 const w=Math.max(8,14*k),h=Math.max(4,6*k),r=Math.max(12,22*k);
 return <>
  <Animated.View style={{position:'absolute',left:-w/2,top:-h/2,width:w,height:h,borderRadius:h,backgroundColor:'#0003',transform:[{translateX:x},{translateY:y}]}}/>
  <Animated.View style={{position:'absolute',left:-w/2,top:-h/2,transform:[{translateX:x},{translateY:y},{translateY:up}]}}>
   <View style={{position:'absolute',left:w*.85,top:h*.3,width:w*.7,height:Math.max(1.5,2*k),backgroundColor:'#2b2f36'}}/>
   <View style={{width:w,height:h,borderRadius:h/2,backgroundColor:'#1d2a3a',borderWidth:.5,borderColor:'#0006'}}/>
   <View style={{position:'absolute',left:w/2-r/2,top:h/2-r/2,width:r,height:r,borderRadius:r/2,backgroundColor:'#ffffff2a',borderWidth:.5,borderColor:'#ffffff55'}}/>
  </Animated.View>
 </>;
}

function SaoPauloExtras({k,night}:CityExtrasProps){
 return <>
  {META.runway?<Plane k={k} night={night} runway={META.runway}/>:null}
  <Boat k={k} from={[70,1075]} to={[300,1010]} ms={64000} phase={.1}/>
  <Boat k={k} from={[40,1160]} to={[250,1120]} ms={52000} phase={.55}/>
  <Boat k={k} from={[200,1180]} to={[330,1090]} ms={58000} phase={.3}/>
  <Heli k={k} from={[730,760]} to={[1300,640]} ms={30000} phase={0}/>
  <Heli k={k} from={[480,560]} to={[1160,320]} ms={38000} phase={.45}/>
 </>;
}

const DAY=require('../../../assets/city/sl_saopaulo/day.webp');
export const SAOPAULO_UI:StreamCityUI={
 art:{day:DAY,night:DAY,meta:META,
  cars:{day:require('../../../assets/city/sl_saopaulo/cars-day.webp'),night:require('../../../assets/city/sl_saopaulo/cars-day.webp')},
  pinAt:PIN_AT,ground:{day:'#d7d1c6',night:'#d7d1c6'},Extras:SaoPauloExtras,maxCars:60},
 card:require('../../../assets/travel/sl_saopaulo.webp'),
 fronts:FRONTS,rooms:ROOMS,people:PEOPLE as any,
};
