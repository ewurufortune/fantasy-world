// Los Angeles in Streamer Life (strategy/stream-cities/sl_losangeles.js): the day map (scripts/city-map/sl_losangeles.js),
// the Travel card, each place's room and street front (scripts/sl_losangeles/places.py, collected by emit.mjs into
// ./sl_losangeles-art.ts), the people baked from the Rive rig (./sl_losangeles-people.ts), and the boats and planes
// that move over the map.
import meta from '../../../assets/city/sl_losangeles/map.json';
import {Boat,Plane} from './motion';
import type {CityExtrasProps} from './index';
import type {StreamCityUI} from './stream';
import type {LocationLayout} from '../../location-layouts';
import {LA_FRONTS,LA_ROOMS} from './sl_losangeles-art';
import * as PEOPLE from './sl_losangeles-people';

const META=meta as any;
const BOATS:number[][][]=META.boats||[];

/** Sailboats out of Marina del Rey and along the coast, and a jet off LAX's south runway. */
export function LosAngelesExtras({k,night}:CityExtrasProps){
 return <>
  {BOATS.map(([from,to],i)=><Boat key={i} k={k} from={from} to={to} ms={52000+i*8000} phase={(i*.37)%1}/>)}
  <Plane k={k} night={night} runway={META.runway}/>
 </>;
}

// Each pin floats a little below the top of its landmark's box.
const pinAt:Record<string,[number,number]>={};
for(const [id,p] of Object.entries(META.pins as Record<string,{top:number;x0:number;x1:number;y1:number}>))
 pinAt[id]=[Math.round((p.x0+p.x1)/2),Math.round(p.top+(p.y1-p.top)*.25)];

const day=require('../../../assets/city/sl_losangeles/day.webp');
const cars=require('../../../assets/city/sl_losangeles/cars-day.webp');

// Every LA room is a street scene: you stand front and centre, a local stands beside you, and the room's props
// are behind you both.
const scene=(room:string,label:string,local:string,lines:[string,string,string]):LocationLayout=>({label,seats:[
 {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
 {cast:'jordan',label:local,x:796,y:71,size:.98,flip:true,seated:false},
],order:[...(LA_ROOMS[room]||[]).map(l=>l.name).filter(n=>n!=='Floor'&&n!=='Wall'),'@maya','@jordan'],lines});

const LAYOUTS:Record<string,LocationLayout>={
 'sl-losangeles-pier':scene('sl-losangeles-pier','Santa Monica Pier','Busker',['The wheel lights up at sunset, and every creator in town wants that shot.','Can I stream from the end of the pier?','Go ahead. Put me in the background and tell chat to tip the busker.']),
 'sl-losangeles-venice':scene('sl-losangeles-venice','Venice Beach','Skater',['The boardwalk is packed today, so you will have an audience whether you want one or not.','Do people mind being on stream here?','Not in Venice. Half of them are filming something of their own.']),
 'sl-losangeles-erewhon':scene('sl-losangeles-erewhon','Erewhon','Barista',['That smoothie costs more than lunch, and people still line up around the block for it.','Is it actually good?','It is very good. Film the cup first, because that is what chat really wants to see.']),
 'sl-losangeles-creatorhouse':scene('sl-losangeles-creatorhouse','The Mulholland House','Housemate',['Everyone in this house posts every day, so the pool is booked from sunrise.','Where can I set up?','Take the deck by the slats. The light there is perfect until about four.']),
 'sl-losangeles-trail':scene('sl-losangeles-trail','Runyon Canyon','Hiker',['You made it to the top. On a clear day you can see all the way to Downtown.','Is it always this crowded?','At sunset it is. Everyone comes up here to film the view.']),
 'sl-losangeles-sign':scene('sl-losangeles-sign','Hollywood Sign','Ranger',['This is as close as you can get to the letters, so this is where everyone films.','Can I go any closer?','No, the ridge is closed. Take your shot from the wall like everyone else.']),
 'sl-losangeles-observatory':scene('sl-losangeles-observatory','Griffith Observatory','Docent',['The lawn is free, the telescope is free, and the view of the city is the best in town.','When is the best time to stream from here?','Come just before sunset. The whole basin turns gold and then the lights come on.']),
 'sl-losangeles-comedy':scene('sl-losangeles-comedy','The Comedy Store','Doorman',['The late show is sold out, but the comics always come out here to smoke between sets.','Can I film out front?','You can film the sign. Inside, the phones go in a pouch, and nobody gets an exception.']),
 'sl-losangeles-rodeo':scene('sl-losangeles-rodeo','Rodeo Drive','Doorman',['Every shop on this street has a doorman, and every doorman has seen a hundred creators.','Will they let me film inside?','If you call ahead and buy something, they will open the doors for you.']),
 'sl-losangeles-walk':scene('sl-losangeles-walk','Hollywood Walk of Fame','Street vendor',['Tourists step over the stars all day, but they still stop for anybody holding a camera.','Whose star is this one?','Look it up on stream. Chat will tell you before I can.']),
 'sl-losangeles-pinks':scene('sl-losangeles-pinks',"Pink's Hot Dogs",'Counter guy',['We have been serving chili dogs on this corner since 1939, and the line still goes out the door.','What should I order?','Get the chili cheese dog. Every creator who comes here tries something bigger and regrets it.']),
 'sl-losangeles-melrose':scene('sl-losangeles-melrose','Melrose Avenue','Shop owner',['That pink wall gets more photos than anything else on Melrose.','Should I take mine now?','Wait for the line to clear, then shoot quickly. Somebody always wants to be next.']),
 'sl-losangeles-stage':scene('sl-losangeles-stage','Paramount Studios','Producer',['Stage eighteen is ours until Friday, and every minute in there costs money.','What do you need from me?','Hit your mark, say the line and keep the phone in your pocket until we wrap.']),
 'sl-losangeles-grove':scene('sl-losangeles-grove','The Grove','Shopper',['The trolley comes past every ten minutes, and everyone waves at it like it is a parade.','Is that the best spot for a meetup?','Stand by the clock tower. Your fans will find you there.']),
 'sl-losangeles-ktown':scene('sl-losangeles-ktown','Koreatown','Karaoke host',['The rooms upstairs are open until four in the morning, and every one of them is booked tonight.','Can I still get a room?','I can hold one for an hour if you sing the first song on stream.']),
 'sl-losangeles-courtside':scene('sl-losangeles-courtside','Crypto.com Arena','Usher',['Doors open in an hour, and the plaza is already full of people in jerseys.','Where are the good seats?','Courtside, if somebody likes you. Everyone else watches from the upper bowl.']),
 'sl-losangeles-loft':scene('sl-losangeles-loft','Arts District Loft','Photographer',['The light on this street turns gold around five, and every brand shoot in town knows it.','Can we film here today?','The loft is yours until dark. Keep the cables off the sidewalk and nobody will complain.']),
 'sl-losangeles-stadium':scene('sl-losangeles-stadium','SoFi Stadium','Staff',['Seventy thousand people come through this plaza on game day.','Where is the best place to stream from?','Stand under the canopy by the lake. The shade is good and the noise is unbelievable.']),
 'sl-losangeles-lax':scene('sl-losangeles-lax','LAX','Driver',['You have landed at the busiest curb in the country, so stay close to the car.','Are the fans already here?','A few of them. Somebody posted your flight number an hour ago.']),
};

export const LOSANGELES_UI:StreamCityUI={
 art:{day,night:day,meta:META,cars:{day:cars,night:cars},pinAt,ground:{day:'#e3d8c2',night:'#e3d8c2'},Extras:LosAngelesExtras,maxCars:70},
 card:require('../../../assets/city/sl_losangeles/card.webp'),
 fronts:LA_FRONTS,
 rooms:LA_ROOMS,
 layouts:LAYOUTS,
 people:{FACES:PEOPLE.FACES,POSES:PEOPLE.POSES},
};
