// The app side of Streamer Life's cities beyond Miami (strategy/stream-cities/). Each city registers one entry here, from
// its own file (src/classic/cities/<id>.tsx), and everything it brings is wired in when this file loads:
//  art      the map (CityArt, like src/classic/cities/index.tsx's): day image, map.json, cars, pins, ground colour
//  card     the picture on the city's card in the Travel app
//  fronts   street fronts for its places' headers: {placeId: {img, sign:[x0,x1,y0,y1]|null, sky}} (entrance-plan.ts)
//  rooms    rendered rooms its actions play in: {'sl-<city>-<room>': SceneAsset[]} (ids must start with sl-)
//  layouts  each room's seats and layer order: {'sl-<city>-<room>': LocationLayout}
//  people   the city's baked faces and poses (scripts/build-stream-people.mjs writes src/classic/cities/<id>-people.ts):
//           faces join the phone apps' faces; poses are 'npc:<id>_<key>' people for tile shots
// Day only: Streamer Life has no night map (the night image can be the day one).
import type {CityArt} from './index';
import {locationAssets,type SceneAsset} from '../../location-assets';
import {locationLayouts,type LocationLayout} from '../../location-layouts';
import {FRONTS} from '../places/entrance-plan';
import {CELEBRITY_FACES} from '../celebrity-faces';
import {NPC_POSES} from '../vice/crew-faces';
import {SL_TOKYO_UI} from './sl_tokyo';
import {LOSANGELES_UI} from './sl_losangeles';
import {SAOPAULO_UI} from './sl_saopaulo';
import {SYDNEY_UI} from './sl_sydney';
import {LONDON_UI} from './sl_london';
import {SL_LAGOS_UI} from './sl_lagos';

type Box=[number,number,number,number];
export type StreamCityUI={art:CityArt;card:any;fronts?:Record<string,{img:any;sign:Box|null;sky:string}>;
 rooms?:Record<string,SceneAsset[]>;layouts?:Record<string,LocationLayout>;
 people?:{FACES:Record<string,number>;POSES:Record<string,{hip:number;hips:number}>}};

// One line per city: `sl_<city>: <CITY>_UI,` with the import above.
export const STREAM_UI:Record<string,StreamCityUI>={
 sl_tokyo:SL_TOKYO_UI,
 sl_losangeles:LOSANGELES_UI,
 sl_saopaulo:SAOPAULO_UI,
 sl_sydney:SYDNEY_UI,
 sl_london:LONDON_UI,
 sl_lagos:SL_LAGOS_UI,
};

/** Street-front pictures by front key (`<city>/<place>`), read by places/entrance.tsx. */
export const STREAM_FRONT_ART:Record<string,any>={};
export const STREAM_CARDS:Record<string,{card:any}>={};
for(const [id,ui] of Object.entries(STREAM_UI)){
 STREAM_CARDS[id]={card:ui.card};
 for(const [place,f] of Object.entries(ui.fronts||{})){FRONTS[`${id}/${place}`]={sign:f.sign,sky:f.sky};STREAM_FRONT_ART[`${id}/${place}`]=f.img;}
 for(const [room,layers] of Object.entries(ui.rooms||{})){
  if(!room.startsWith('sl-'))throw new Error(`${id}: room ids start with sl- (${room})`);
  (locationAssets as any)[room]=layers;
 }
 for(const [room,layout] of Object.entries(ui.layouts||{}))(locationLayouts as any)[room]=layout;
 if(ui.people){Object.assign(CELEBRITY_FACES,ui.people.FACES);for(const [key,p] of Object.entries(ui.people.POSES))NPC_POSES[`${id}_${key}`]=p;}
}
