import {Image} from 'react-native';
import {Asset} from 'expo-asset';
import {locationAssets,type LocationId,type SceneAsset} from './location-assets';
const jobs=new Map<string,Promise<void>>();
/** Warm the same image URLs used by the next scene; never block the current scene. */
export function preloadLocation(location:LocationId,assets:SceneAsset[]=locationAssets[location]):Promise<void>{
 const sources=[...new Set(assets.map(a=>Asset.fromModule(a.source).uri).filter((uri):uri is string=>!!uri))];
 const key=location+':'+sources.join('|');
 const previous=jobs.get(key);if(previous)return previous;
 const job=(async()=>{
  // Limit concurrent work so dialogue/animation retain priority on mobile.
  for(let i=0;i<sources.length;i+=2){
   const results=await Promise.all(sources.slice(i,i+2).map(uri=>Image.prefetch(uri).catch(()=>false)));
   if(results.some(ok=>!ok))throw new Error('Scene preload incomplete');
  }
 })().catch(()=>{jobs.delete(key);});
 jobs.set(key,job);return job;
}
