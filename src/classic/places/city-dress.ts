import type {LocationId} from '../../location-assets';
import type {Prop} from '../frames/Stage';
import {SEOUL} from './city-dress/seoul';
import {TOKYO} from './city-dress/tokyo';
import {LAGOS} from './city-dress/lagos';
import {LONDON} from './city-dress/london';
import {PARIS} from './city-dress/paris';
import {RIO} from './city-dress/rio';
import {POPPYWOOD} from './city-dress/poppywood';
import {NEWYORK} from './city-dress/newyork';
import {ATLANTA} from './city-dress/atlanta';

// Per-city dressing for the shared rooms: every city's club, studio, label… plays in the same rendered rooms, and a
// city can lay its own PNGs over them (a window or skyline view, a street outside, local decor) or swap a layer out.
// A room with no entry for the city is shown as rendered. Signs with the venue's name are handled separately
// (src/location-signs.tsx) and already read the city you're in.
//
// Files: assets/scene/city/<city>/<room>-<thing>.png, e.g. assets/scene/city/seoul/label-boardroom-window.png.
//   <city> is a CITIES id (strategy/classic-cities.js): poppywood seoul london atlanta tokyo paris lagos rio newyork.
//   <room> is a LocationId (src/location-assets.ts).
// Coordinates are the room's 1920 × 1080 world pixels, like the room's own layers.
//   swap   replaces a room layer by name with a PNG of the same box (e.g. the boardroom's 'Wall' with the city's
//          skyline painted into its window), so it keeps its place in the draw order.
//   props  extra layers: under = drawn just over the wall and floor (behind furniture and people); otherwise drawn
//          behind you over the furniture; front = drawn over you.
export type CityDress={swap?:Record<string,any>;props?:Prop[]};
export const CITY_DRESS:Partial<Record<string,Partial<Record<LocationId,CityDress>>>>={
 seoul:SEOUL,
 tokyo:TOKYO,
 lagos:LAGOS,
 london:LONDON,
 paris:PARIS,
 rio:RIO,
 poppywood:POPPYWOOD,
 newyork:NEWYORK,
 atlanta:ATLANTA,
 // seoul:{'label-boardroom':{swap:{Wall:require('../../../assets/scene/city/seoul/label-boardroom-wall.png')}}},
};
/** The dressing for a room in a city, if it has any. */
export const cityDress=(city:string|undefined,room:string|null|undefined):CityDress|undefined=>city&&room?CITY_DRESS[city]?.[room as LocationId]:undefined;
