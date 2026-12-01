// Sydney's art for Streamer Life (strategy/stream-cities/sl_sydney.js): the harbour map, the Travel card, a street front
// for each of its places and the rooms its actions play in. Day only.
// Over the map: green and gold ferries running from Circular Quay to Manly, Taronga and Darling Harbour (their routes
// come from the renderer, scripts/city-map/sl_sydney.js), yachts tacking on the harbour and jets leaving over Botany Bay.
import {Animated,View} from 'react-native';
import sydneyMeta from '../../../assets/city/sl_sydney/map.json';
import {Boat,Plane,useLoop} from './motion';
import type {CityExtrasProps} from './index';
import type {StreamCityUI} from './stream';
import {SYDNEY_ROOMS,SYDNEY_LAYOUTS} from './sl_sydney-rooms';
import * as SYDNEY_PEOPLE from './sl_sydney-people';
// The box round each front's built-in name (scripts/blender/sydney_entrances.py), so nobody stands over it.
import SIGNS from '../../../assets/arrivals/sl_sydney/sign-boxes.json';

const META=sydneyMeta as any;
const FERRIES:number[][][]=META.ferries||[];

// A Sydney ferry along one of its routes and back: green hull, cream deckhouse, a wake behind it.
function Ferry({k,route,ms,phase}:{k:number;route:number[][];ms:number;phase:number}){
 const t=useLoop(ms,phase);
 // the route's length so the ferry keeps an even speed, out and then back the same way
 const d=[0];for(let i=1;i<route.length;i++)d.push(d[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
 const L=d[d.length-1],out=d.map(v=>v/L*.46),back=[...d].reverse().map(v=>.54+(1-v/L)*.46);
 const pts=[...route,...[...route].reverse()],inR=[...out,...back];
 const x=t.interpolate({inputRange:inR,outputRange:pts.map(p=>p[0]*k)}),y=t.interpolate({inputRange:inR,outputRange:pts.map(p=>p[1]*k)});
 // heading: each leg's angle, held while on that leg (two stops per node so it turns at the corners)
 const ang=(a:number[],b:number[])=>Math.atan2(b[1]-a[1],b[0]-a[0]);
 const hIn:number[]=[],hOut:string[]=[];
 const legs=(ps:number[][],ts:number[])=>{for(let i=0;i<ps.length-1;i++){const a=ang(ps[i],ps[i+1]);hIn.push(ts[i]+(i?1e-4:0),ts[i+1]);hOut.push(`${a}rad`,`${a}rad`);}};
 legs(route,out);legs([...route].reverse(),back);
 const rot=t.interpolate({inputRange:hIn,outputRange:hOut});
 const w=Math.max(10,22*k),h=Math.max(4,7*k);
 return <Animated.View style={{position:'absolute',left:-w/2,top:-h/2,width:w,height:h,transform:[{translateX:x},{translateY:y},{rotate:rot}]}}>
  <View style={{position:'absolute',left:-w*.85,top:h*.18,width:w*1.1,height:h*.64,borderRadius:h,backgroundColor:'#ffffff66'}}/>
  <View style={{width:w,height:h,borderRadius:h/2,backgroundColor:'#1f6b3f',borderWidth:.5,borderColor:'#0004',alignItems:'center',justifyContent:'center'}}>
   <View style={{width:w*.7,height:h*.62,borderRadius:h*.25,backgroundColor:'#efe5c6'}}/>
  </View>
 </Animated.View>;
}

function SydneyExtras({k,night}:CityExtrasProps){
 return <>
  {FERRIES.map((r,i)=><Ferry key={i} k={k} route={r} ms={70000+i*14000} phase={(i*.37)%1}/>)}
  <Boat k={k} from={[1100,300]} to={[1330,262]} ms={52000} phase={.2}/>
  <Boat k={k} from={[1300,360]} to={[1520,330]} ms={60000} phase={.55}/>
  <Boat k={k} from={[600,370]} to={[760,352]} ms={46000} phase={.8}/>
  <Boat k={k} from={[1860,560]} to={[1990,700]} ms={64000} phase={.4}/>
  {META.runway?<Plane k={k} night={night} runway={META.runway}/>:null}
 </>;
}

// Each place's pin floats over the roof of its landmark (map units).
const PIN_AT:Record<string,[number,number]>={'sy-opera':[990,262],'sy-bridge':[786,232],'sy-quay':[905,392],'sy-rocks':[792,426],'sy-botanic':[1112,372],
 'sy-luna':[692,176],'sy-taronga':[1258,180],'sy-manly':[1646,130],'sy-icc':[620,568],'sy-fishmarket':[446,478],'sy-newtown':[460,852],'sy-studio':[842,806],
 'sy-scg':[1160,826],'sy-bondi':[1670,736],'sy-icebergs':[1742,832],'sy-ivy':[842,512],'sy-theatre':[934,602],'sy-rosebay':[1436,396],'sy-airport':[1046,1040],
 court:[750,668],police:[1002,746],home:[1250,490]};

type Box=[number,number,number,number];
const F=(place:string,img:any)=>({img,sign:((SIGNS as Record<string,number[]|null>)[place] as Box|undefined)||null,sky:'#2468C4'});
export const SYDNEY_UI:StreamCityUI={
 art:{day:require('../../../assets/city/sl_sydney/day.webp'),night:require('../../../assets/city/sl_sydney/day.webp'),meta:META,
  cars:{day:require('../../../assets/city/sl_sydney/cars-day.webp'),night:require('../../../assets/city/sl_sydney/cars-day.webp')},
  pinAt:PIN_AT,ground:{day:'#2f8fbf',night:'#2f8fbf'},Extras:SydneyExtras,maxCars:70},
 card:require('../../../assets/travel/sl_sydney.webp'),
 fronts:{
  'sy-opera':F('sy-opera',require('../../../assets/arrivals/sl_sydney/sy-opera.webp')),
  'sy-bridge':F('sy-bridge',require('../../../assets/arrivals/sl_sydney/sy-bridge.webp')),
  'sy-quay':F('sy-quay',require('../../../assets/arrivals/sl_sydney/sy-quay.webp')),
  'sy-rocks':F('sy-rocks',require('../../../assets/arrivals/sl_sydney/sy-rocks.webp')),
  'sy-botanic':F('sy-botanic',require('../../../assets/arrivals/sl_sydney/sy-botanic.webp')),
  'sy-luna':F('sy-luna',require('../../../assets/arrivals/sl_sydney/sy-luna.webp')),
  'sy-taronga':F('sy-taronga',require('../../../assets/arrivals/sl_sydney/sy-taronga.webp')),
  'sy-manly':F('sy-manly',require('../../../assets/arrivals/sl_sydney/sy-manly.webp')),
  'sy-icc':F('sy-icc',require('../../../assets/arrivals/sl_sydney/sy-icc.webp')),
  'sy-fishmarket':F('sy-fishmarket',require('../../../assets/arrivals/sl_sydney/sy-fishmarket.webp')),
  'sy-newtown':F('sy-newtown',require('../../../assets/arrivals/sl_sydney/sy-newtown.webp')),
  'sy-studio':F('sy-studio',require('../../../assets/arrivals/sl_sydney/sy-studio.webp')),
  'sy-scg':F('sy-scg',require('../../../assets/arrivals/sl_sydney/sy-scg.webp')),
  'sy-bondi':F('sy-bondi',require('../../../assets/arrivals/sl_sydney/sy-bondi.webp')),
  'sy-icebergs':F('sy-icebergs',require('../../../assets/arrivals/sl_sydney/sy-icebergs.webp')),
  'sy-ivy':F('sy-ivy',require('../../../assets/arrivals/sl_sydney/sy-ivy.webp')),
  'sy-theatre':F('sy-theatre',require('../../../assets/arrivals/sl_sydney/sy-theatre.webp')),
  'sy-rosebay':F('sy-rosebay',require('../../../assets/arrivals/sl_sydney/sy-rosebay.webp')),
  'sy-airport':F('sy-airport',require('../../../assets/arrivals/sl_sydney/sy-airport.webp')),
 },
 rooms:SYDNEY_ROOMS,layouts:SYDNEY_LAYOUTS,
 people:{FACES:SYDNEY_PEOPLE.FACES,POSES:SYDNEY_PEOPLE.POSES},
};
