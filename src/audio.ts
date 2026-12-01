import {outcomeHaptic} from './haptics';
import type {audioAssets} from './audio-assets';
import {sceneFxSettings,subscribeSceneFx} from './scene-fx/settings';
export type AudioName=keyof typeof audioAssets;
type Command={type:string;name?:string|null;value?:boolean;duck?:boolean;volume?:number};
let receiver:((c:Command)=>void)|undefined;
let current:Command={type:'music',name:'track-chill-wave'},muted=false,suspended=false,musicVolume=.3,effectsVolume=1;
const listeners=new Set<()=>void>();
export function connectAudio(fn:(c:Command)=>void){receiver=fn;fn({type:'mute',value:muted});fn({type:'suspend',value:suspended});fn({type:'volume',volume:musicVolume});fn({type:'effects-volume',volume:effectsVolume});fn(current);fn({type:'ambience',name:playingAmbience()});return()=>{if(receiver===fn)receiver=undefined;};}
// Outcome sounds also buzz, even when audio is muted.
const outcomes:Partial<Record<AudioName,'success'|'warning'|'error'>>={reward:'success','quest-complete':'success','new-release':'success','locked-or-error':'error'};
export function sound(name:AudioName){receiver?.({type:'effect',name});const outcome=outcomes[name];if(outcome)outcomeHaptic(outcome);}
export function unlockAudio(){receiver?.({type:'unlock'});}
export function suspendAudio(value:boolean){suspended=value;receiver?.({type:'suspend',value});}
export function toggleAudio(){muted=!muted;receiver?.({type:'mute',value:muted});listeners.forEach(fn=>fn());}
export const audioMuted=()=>muted;
export const audioTrack=()=>current.name??null;
export function subscribeAudio(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};}
// Scene hooks remain compatible; music belongs to the app, not individual scenes.
export function useMusic(_name:string|null,_duck=false){}
export function useAmbience(_name:string|null){}
export function locationAmbience(_id:string){return null;}
export function locationMusic(_id:string):AudioName{return 'track-chill-wave';}
export function setMusicVolume(value:number){musicVolume=Math.max(0,Math.min(1,value));receiver?.({type:'volume',volume:musicVolume});}

export function setEffectsVolume(value:number){effectsVolume=Math.max(0,Math.min(1,value));receiver?.({type:'effects-volume',volume:effectsVolume});}

// Scene sound (src/scene-fx): the room's ambience loop and the action's one-shots. The "Scene sounds" setting turns
// both off; the sound-effects volume and the mute button apply as they do to every other sound.
let ambience:AudioName|null=null;
const playingAmbience=()=>sceneFxSettings().sceneSounds?ambience:null;
export function sceneAmbience(name:AudioName|string|null){ambience=(name as AudioName)||null;receiver?.({type:'ambience',name:playingAmbience()});}
export function sceneSound(name:AudioName|string){if(sceneFxSettings().sceneSounds)receiver?.({type:'effect',name});}
subscribeSceneFx(()=>receiver?.({type:'ambience',name:playingAmbience()}));
