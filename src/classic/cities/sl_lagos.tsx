// Streamer Life's Lagos (strategy/stream-cities/sl_lagos.js): its day map, street fronts, rooms and people, handed to
// stream.ts. The map is rendered by scripts/city-map/sl_lagos.js; the fronts and rooms by scripts/blender-lagos/.
// Day only: the night map is the day one.
import meta from '../../../assets/city/sl_lagos/map.json';
import {Boat} from './motion';
import type {CityExtrasProps} from './index';
import type {StreamCityUI} from './stream';
import {ROOMS,LAYOUTS} from './sl_lagos-rooms';
import {FRONTS} from './sl_lagos-fronts';
import {FACES,POSES} from './sl_lagos-people';

const META=meta as any;
// Each pin sits on its landmark, a third of the way down from the roof, so it clears the name on the building.
const PIN_AT:Record<string,[number,number]>=Object.fromEntries(Object.entries(META.pins as Record<string,{top:number;x0:number;x1:number;y1:number}>)
 .map(([id,p])=>[id,[Math.round((p.x0+p.x1)/2),Math.round(p.top+(p.y1-p.top)*.3)]]));
// Ferries and canoes across the lagoon and the harbour, a ship off the beach (routes from the map's own render).
const BOATS:number[][][]=META.boats||[];

function LagosBoats({k}:CityExtrasProps){
 return <>{BOATS.map(([from,to],i)=><Boat key={i} k={k} from={from} to={to} ms={44000+i*6500} phase={(i*.31)%1}/>)}</>;
}

const DAY=require('../../../assets/city/sl_lagos/day.webp'),CARS=require('../../../assets/city/sl_lagos/cars-day.webp');

export const SL_LAGOS_UI:StreamCityUI={
 art:{day:DAY,night:DAY,meta:META,cars:{day:CARS,night:CARS},pinAt:PIN_AT,ground:{day:'#55c0bf',night:'#55c0bf'},Extras:LagosBoats,maxCars:70},
 card:require('../../../assets/city/sl_lagos/card.webp'),
 fronts:FRONTS,
 rooms:ROOMS,
 layouts:LAYOUTS,
 people:{FACES,POSES},
};
