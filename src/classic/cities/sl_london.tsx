// Streamer Life's London (strategy/stream-cities/sl_london.js): the day map, its travel card, the street fronts and
// rooms rendered in Blender (sl_london-art.ts, written by scripts/blender-streamer/emit_london.py) and the city's own
// people (sl_london-people.ts, baked by scripts/build-stream-people.mjs). src/classic/cities/stream.ts registers it.
// Over the map: river buses on the Thames and a jet leaving London City.
import londonMeta from '../../../assets/city/sl_london/map.json';
import {Boat,Plane} from './motion';
import type {CityExtrasProps} from './index';
import type {StreamCityUI} from './stream';
import {FRONTS,LAYOUTS,ROOMS} from './sl_london-art';
import {FACES,POSES} from './sl_london-people';

const META=londonMeta as any;
// river-bus runs in map units, along the straight reaches of the Thames
const BOATS=[[[140,1028],[500,988]],[[700,1004],[940,1038]],[[980,1040],[1230,1020]],[[1630,1170],[1690,1152]]];

function LondonExtras({k,night}:CityExtrasProps){
 return <>
  {BOATS.map(([from,to],i)=><Boat key={i} k={k} from={from} to={to} ms={52000+i*9000} phase={(i*.37)%1}/>)}
  {META.runway?<Plane k={k} night={night} runway={META.runway}/>:null}
 </>;
}

const day=require('../../../assets/city/sl_london/day.webp'),cars=require('../../../assets/city/sl_london/cars-day.webp');

export const LONDON_UI:StreamCityUI={
 art:{day,night:day,meta:META,cars:{day:cars,night:cars},pinAt:{home:[1250,452]},ground:{day:'#d3cdc0',night:'#d3cdc0'},
  Extras:LondonExtras,maxCars:70},
 card:require('../../../assets/city/sl_london/card.webp'),
 fronts:FRONTS,rooms:ROOMS,layouts:LAYOUTS,people:{FACES,POSES},
};
