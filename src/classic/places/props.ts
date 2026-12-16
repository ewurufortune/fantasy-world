import {locationAssets,type LocationId} from '../../location-assets';
import type {Prop} from '../frames/Stage';
import {NPC_POSES} from '../vice/crew-faces';

// Props for the place tiles: things a pose alone can't say (a stack of signed vinyl, a press camera, a whiteboard).
// Each is a PNG cut out like a room's furniture layer, placed in the room's 1920 × 1080 world pixels.
// A prop is either one of the PNGs below, or a piece of furniture borrowed from another room (`room` + `layer`).
// Props rendered in Blender live in assets/scene/props/<venue>-<thing>.png (scripts/blender/place_rooms.py).
type PropArt={source:any;width:number;height:number;
 /** Where it stands by default, in world pixels (left, top). */
 x:number;y:number;front?:boolean};
export const PROPS:Record<string,PropArt>={
};

// Background people: black silhouettes in medieval garb, rendered from the game's own Rive characters
// (scripts/medieval-crowd), so you're not alone in every room.
// [art, its width and height in px, where its feet are (x, y) in the art]
const PEOPLE:Record<string,[any,number,number,number,number]>={
 'stand-0':[require('../../../assets/scene/props/people/stand-0.webp'),125,303,78.0,302.7],
 'stand-1':[require('../../../assets/scene/props/people/stand-1.webp'),122,312,73.5,311.7],
 'stand-2':[require('../../../assets/scene/props/people/stand-2.webp'),89,306,52.0,305.7],
 'stand-3':[require('../../../assets/scene/props/people/stand-3.webp'),157,312,94.0,311.7],
 'stand-4':[require('../../../assets/scene/props/people/stand-4.webp'),124,298,70.5,297.7],
 'clap-0':[require('../../../assets/scene/props/people/clap-0.webp'),114,314,55.5,313.7],
 'clap-1':[require('../../../assets/scene/props/people/clap-1.webp'),115,309,57.5,308.7],
 'film-0':[require('../../../assets/scene/props/people/film-0.webp'),117,294,40.0,293.7],
 'film-1':[require('../../../assets/scene/props/people/film-1.webp'),87,328,45.5,327.7],
 'cheer-0':[require('../../../assets/scene/props/people/cheer-0.webp'),217,306,128.5,305.7],
 'cheer-1':[require('../../../assets/scene/props/people/cheer-1.webp'),156,325,118.5,324.7],
};
export const PEOPLE_NAMES=Object.keys(PEOPLE);
/** One background person: which silhouette (or a Vice City NPC in colour, 'npc:<id>:hip|hips'), x px across, d metres from the camera (5-9 reads as background), flipped. */
export type Person=[who:string,x:number,d:number,flip?:boolean];
export function peopleLayers(people?:Person[]):Prop[]{
 return (people||[]).map(([who,x,d,flip],i)=>{
  if(who.startsWith('npc:'))return personLayer(who,x,d,flip,i);
  const art=PEOPLE[who];if(!art)throw new Error(`Unknown background person: ${who}`);
  const [source,w,h,fx,fy]=art;
  // 1.75 m tall at d metres: 1707 px per metre at 1 m (the rooms' 32 mm camera), feet on the floor at 500 + 2304 / d.
  const k=1.75*1707/d/fy;
  return {name:`person-${i}-${who}`,source,x:x-(flip?w-fx:fx)*k,y:500+2304/d-fy*k,width:w*k,height:h*k,under:true,flip};
 });
}
// Vice City's people in colour: the standing cut-outs baked for every NPC (scripts/build-vice-faces.mjs, 240 x 470,
// feet at y 466, the top of the head about y 20, standing at x 118). 'npc:<id>:hip' or 'npc:<id>:hips'.
const NPC_ART={w:240,h:470,fx:118,fy:466,head:20};
/** One background person, silhouette or NPC cut-out, with its feet at x px across and d metres from the camera. */
export function personLayer(who:string,x:number,d:number,flip?:boolean,i=0):Prop{
 if(who.startsWith('npc:')){
  const [,id,pose='hip']=who.split(':'),source=NPC_POSES[id]?.[pose];
  if(!source)throw new Error(`Unknown NPC cut-out: ${who}`);
  const {w,h,fx,fy,head}=NPC_ART,k=1.75*1707/d/(fy-head);
  return {name:`person-${i}-${who}`,source,x:x-(flip?w-fx:fx)*k,y:500+2304/d-fy*k,width:w*k,height:h*k,under:true,flip};
 }
 return peopleLayers([[who,x,d,flip]]).map(p=>({...p,name:`person-${i}-${who}`}))[0];
}
/** Use a prop as it's drawn by default, or moved (x, y = its left and top), resized, or drawn over you. */
export type PropRef=string|{id?:string;room?:LocationId;layer?:string;x?:number;y?:number;scale?:number;front?:boolean};

export function propLayers(refs?:PropRef[]):Prop[]|undefined{
 if(!refs?.length)return undefined;
 return refs.map((ref,i)=>{
  const r=typeof ref==='string'?{id:ref}:ref;
  const art:PropArt|undefined=r.id?PROPS[r.id]:(()=>{const a=locationAssets[r.room!]?.find(l=>l.name===r.layer);return a&&{source:a.source,width:a.width,height:a.height,x:a.x,y:a.y};})();
  if(!art)throw new Error(`Unknown tile prop: ${JSON.stringify(ref)}`);
  const k=r.scale??1;
  return {name:`${r.id||r.room+'/'+r.layer}-${i}`,source:art.source,x:r.x??art.x,y:r.y??art.y,width:art.width*k,height:art.height*k,front:r.front??art.front};
 });
}
