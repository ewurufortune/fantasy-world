// Vice City is its own game now, not Essential Popstar with palm trees. This file lists what of Popstar's stays switched
// off in Vice City: the music places, the music apps and every Popstar action, career action and opportunity. The
// Popstar code stays in the repo (other cities and old tests still read it), but none of it reaches a Vice City career.
// New Vice City actions, opportunities and characters come from classic-data/vice-city.js and classic-cities.js.

import {STREAM_CITIES} from './stream-cities/index.js';

export const VICE='vicecity';
/** Popstar places that don't exist in Vice City: the record label, the arena, the recording studio, the film lot and
 * the private airport (its flights only went to Popstar's other cities). */
export const POPSTAR_PLACES=new Set(['label','arena','studio','backlot','jet']);
/** Phone apps that only make sense for a pop star: streaming, charts, ticketing, music videos, film credits and flights. */
// Travel stays off until the streamer world has a second city to fly to (stream-cities/).
export const POPSTAR_APPS=new Set(['amusic','billboard','spotify','ticketmaster','youtube','imdb',...(STREAM_CITIES.length?[]:['travel'])]);
/** Vice City's own apps, in place of the music ones: the Street Ledger (rankings, classic-ledger.js). */
// Streamer Life's platform apps (src/classic/vice/PlatformApp.tsx). Their boards replaced the Rankings app's icon.
export const VICE_APPS=new Set(['ledger','twitch','kick','ytchannel']);
/** Every city in the streamer world: Miami plus the cities in stream-cities/. */
export const STREAM_CITY_IDS=new Set([VICE,...STREAM_CITIES.map(c=>c.id)]);
/** Is this city part of the streamer world? (Named for Vice City, the world this seam was first built for.) */
export const isVice=cityId=>STREAM_CITY_IDS.has(cityId);
/** A streamer city's definition from stream-cities/, or null (Miami's lives in classic-cities.js). */
export const streamCity=id=>STREAM_CITIES.find(c=>c.id===id)||null;
/** The room a streamer city's home plays in, when it has its own (defineCity's homeRoom). */
export const homeRoomOf=id=>streamCity(id)?.homeRoom||null;
/** Who is around in Vice City: its own people (classic-data/vice-people.js), every rapper and a few pop stars. The rest
 * of Popstar's entertainment-industry roster never turns up there. */
let keep=null;
export function inViceWorld(c,all){
 if(!c)return false;if(c.vice)return true;
 if(!keep){const roles=new Set(['rapper']);keep=new Set([...all.filter(x=>(x.roles||[]).some(r=>roles.has(r))).map(x=>x.id),...KEEP_POP]);}
 return keep.has(c.id);
}
export const KEEP_POP=['latin_2','latin_1','social_camilacabello','social_rosala','social_beyonc','slobodan','social_parishilton'];
