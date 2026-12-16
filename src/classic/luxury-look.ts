import {luxuryFinishes} from '../luxury-finishes';
import {yachtArt} from './yacht-art';
import {vehicleFor} from '../../strategy/classic-arrival.js';
import {homeKind} from '../../strategy/classic-star.js';
import {HOME_ART} from './home-art';
import {bagArt} from './luxury-bags';
import {AIRCRAFT_ART} from './aircraft-art';
import {isVice,VICE} from '../../strategy/classic-vice.js';
import {FRONTS} from './cities/vicecity-art';

// How each Luxury Store item is pictured. 2.5's vehicles are cars.riv (a still in lists, the live Rive car on its own
// page); aircraft (./aircraft-art.ts), yachts (./yacht-art.ts), some homes (./home-art.ts) and designer bags (./luxury-bags.ts) have their own pictures;
// the rest use the Strategy store's paintings in a finish picked from the name, so a row of them doesn't repeat; the
// other Fashion categories have no art yet and get a monogram.
const TEMPLATE_CAR_STILLS:number[]=[
 require('../../assets/cars/stills/v0.png'),require('../../assets/cars/stills/v1.png'),require('../../assets/cars/stills/v2.png'),
 require('../../assets/cars/stills/v3.png'),require('../../assets/cars/stills/v4.png'),require('../../assets/cars/stills/v5.webp'),
 require('../../assets/cars/stills/v6.png'),require('../../assets/cars/stills/v7.png'),require('../../assets/cars/stills/v8.png'),
 require('../../assets/cars/stills/v9.png'),require('../../assets/cars/stills/v10.png'),require('../../assets/cars/stills/v11.png'),
];
// Fantasy World has no cars: every world in this app is the Realms (isVice), so the stills that place entrances draw a
// ride with are blank and you walk up to the door instead (src/classic/places/entrance.tsx reads these).
const FANTASY=isVice(VICE);
const BLANK=require('../../assets/ui/fantasy-world/blank.png');
export const carStills:number[]=FANTASY?TEMPLATE_CAR_STILLS.map(()=>BLANK):TEMPLATE_CAR_STILLS;
export type Look={kind:'rive';vehicle:number;still:number}|{kind:'image';source:number}|{kind:'monogram';letter:string};
const FINISHES=['pearl','graphite','sapphire','gold'],HOME_FINISHES=['pearl','graphite','sapphire'];
const hash=(t:string)=>[...t].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
const painting=(id:string,name:string,fixed?:string,list=FINISHES)=>({kind:'image' as const,source:luxuryFinishes[id][fixed||list[hash(name)%list.length]]});
export function lookOf(item:{name:string;type:string;price:number;rive?:number;art?:string}):Look{
 if(item.rive!=null)return {kind:'rive',vehicle:item.rive,still:carStills[item.rive]};
 if(item.art)return painting(item.art,item.name,'pearl');
 switch(item.type){
  case 'Cars':{const v=vehicleFor(item.name);return {kind:'rive',vehicle:v,still:carStills[v]};}
  case 'Aircrafts':if(AIRCRAFT_ART[item.name])return {kind:'image',source:AIRCRAFT_ART[item.name]};return painting(item.price>=100e6?'flagship-jet':'private-jet',item.name);
  case 'Ships':if(yachtArt[item.name])return {kind:'image',source:yachtArt[item.name]};return painting(item.price<15e6?'speedboat':item.price<45e6?'cabin-cruiser':'superyacht',item.name);
  case 'Real Estate':{if(HOME_ART[item.name])return {kind:'image',source:HOME_ART[item.name]};const k=homeKind(item.name);return painting(k>=3?'waterfront-villa':k===2||item.price>=3e6?'townhouse':'starter-home',item.name,undefined,HOME_FINISHES);}
  case 'Designer Fashion':if(bagArt[item.name])return {kind:'image',source:bagArt[item.name]};
  // falls through
  default:return {kind:'monogram',letter:(item.name.match(/[A-Za-z]/)?.[0]||'A').toUpperCase()};
 }
}
// The store's names for EP1's categories.
export const CATEGORY_NAMES:Record<string,string>={'Aircrafts':'Aircraft','Ships':'Yachts','Real Estate':'Homes','Personal Staff':'Personal staff','Custom Clothing':'Custom clothing','Custom Jewelry':'Custom jewelry','Designer Fashion':'Designer fashion'};
export const categoryName=(c:string)=>CATEGORY_NAMES[c]||c;

