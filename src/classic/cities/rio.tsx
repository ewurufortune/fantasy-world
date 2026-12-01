// Rio de Janeiro's animation over the map art: the cable car shuttling up to Sugarloaf, the ferry crossing the bay,
// boats off Copacabana, a jet leaving Santos Dumont over the water, and at night a carnival glow over the Sambadrome
// and the lit statue on Corcovado.
import {Animated,View} from 'react-native';
import rioMeta from '../../../assets/city/rio/map.json';
import {Boat,Glow,Plane,useLoop} from './motion';
import type {CityExtrasProps} from './index';

const META=rioMeta as any;
// A gondola on the cable: up from Praia Vermelha to Urca, across to the top of Sugarloaf, and back down.
function CableCar({k,night,phase}:{k:number;night:boolean;phase:number}){
 const [a,b,c]=META.cable as number[][],t=useLoop(36000,phase);
 // the run back down shares the cable, so return through Urca on the way
 const ii=[0,.2,.25,.45,.5,.7,.75,.95,1];const pts=[a,b,b,c,c,b,b,a,a];
 const x=t.interpolate({inputRange:ii,outputRange:pts.map(p=>p[0]*k)}),y=t.interpolate({inputRange:ii,outputRange:pts.map(p=>p[1]*k)});
 const w=Math.max(5,9*k),h=Math.max(4,7*k);
 return <Animated.View style={{position:'absolute',left:-w/2,top:0,width:w,height:h,transform:[{translateX:x},{translateY:y}]}}>
  <View style={{position:'absolute',left:w/2-.5,top:-h*.5,width:1,height:h*.5,backgroundColor:'#2b2b30'}}/>
  <View style={{width:w,height:h,borderRadius:h*.45,backgroundColor:'#f2c230',borderWidth:.5,borderColor:'#0005',shadowColor:'#ffe9a8',shadowOpacity:night?1:0,shadowRadius:4}}/>
 </Animated.View>;
}
// Where each place's pin floats over its landmark (map units).
export const PIN_AT_RIO:Record<string,[number,number]>={arena:[985,112],court:[1232,150],label:[1440,140],events:[1300,372],club:[1092,470],
 studio:[1375,578],jet:[1735,200],yacht:[1030,1040],police:[770,560],backlot:[575,500],home:[150,452]};
export function RioExtras({k,night}:CityExtrasProps){
 const [rx,ry]=META.redeemer as number[];
 return <>
  <CableCar k={k} night={night} phase={0}/><CableCar k={k} night={night} phase={.5}/>
  <Boat k={k} from={[1700,150]} to={[1960,80]} ms={70000} phase={.1}/>
  <Boat k={k} from={[1180,1110]} to={[1420,1080]} ms={56000} phase={.4}/>
  <Boat k={k} from={[300,1080]} to={[560,1100]} ms={64000} phase={.7}/>
  <Boat k={k} from={[1760,700]} to={[1900,560]} ms={48000} phase={.25}/>
  {META.runway?<Plane k={k} night={night} runway={META.runway}/>:null}
  {night?<>
   <Glow k={k} x={1290} y={395} rx={175} ry={80} color="#ffb13b"/>
   <Glow k={k} x={985} y={165} rx={150} ry={95} color="#3fbf6a"/>
   <Glow k={k} x={rx} y={ry+30} rx={60} ry={70} color="#dfe6ff"/>
  </>:null}
 </>;
}
