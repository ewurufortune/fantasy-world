// Warms Classic's city map before it is shown, so opening a save (or landing in a new city) shows the finished map
// straight away instead of the map's ground colour while a 2-3 MB picture loads.
import {Image} from 'react-native';
import {Asset} from 'expo-asset';
import {artFor} from './index';
import {JET} from './motion';

/** The map shows its night art from 7 pm to 6 am, by the phone's clock. */
export const isNight=(d=new Date())=>{const h=d.getHours();return h>=19||h<6;};

const jobs=new Map<string,Promise<boolean>>();
/** The pictures the map paints first: the city's day or night art, its car sprites and the jet. */
export function cityMapSources(cityId:string,night=isNight()):string[]{
 const art=artFor(cityId);
 const uris=[night?art.night:art.day,night?art.cars.night:art.cars.day,JET].map(source=>{try{return Asset.fromModule(source).uri;}catch{return null;}});
 return [...new Set(uris.filter((uri):uri is string=>!!uri))];
}
/** Fetches the map's pictures once per app session (the same URLs the map's Image uses). Never rejects: resolves false
 * when something failed, and a failed load is tried again on the next call. */
export function preloadCityMap(cityId:string,night=isNight()):Promise<boolean>{
 const sources=cityMapSources(cityId,night),key=sources.join('|');
 const previous=jobs.get(key);if(previous)return previous;
 const job=Promise.all(sources.map(uri=>Image.prefetch(uri).catch(()=>false))).then(all=>{
  const ok=all.every(Boolean);if(!ok)jobs.delete(key);return ok;
 },()=>{jobs.delete(key);return false;});
 jobs.set(key,job);return job;
}
/** preloadCityMap, but never waits longer than ms: a slow or failed download must not keep the player out of their save. */
export function cityMapReady(cityId:string,ms=6000):Promise<boolean>{
 let timer:any;
 return Promise.race([preloadCityMap(cityId),new Promise<boolean>(resolve=>{timer=setTimeout(()=>resolve(false),ms);})]).finally(()=>clearTimeout(timer));
}
