import {useSyncExternalStore} from 'react';
import {AccessibilityInfo} from 'react-native';

// Player settings for the scene effects (Settings screen, saved with the rest in settings-store.ts):
// - flashing: strobes and camera flashes. Off, they become a steady glow. Reduce Motion also turns them off.
// - sceneSounds: ambience loops and the scenes' one-shot sounds. The menu sounds keep the sound-effects volume.
let state={flashing:true,sceneSounds:true,reduceMotion:false};
const listeners=new Set<()=>void>();
const emit=()=>listeners.forEach(fn=>fn());
export function setSceneFxSettings(next:{flashing?:boolean;sceneSounds?:boolean}){
 state={...state,...next};emit();
}
export const sceneFxSettings=()=>state;
function subscribe(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};}
export function useSceneFxSettings(){return useSyncExternalStore(subscribe,sceneFxSettings,sceneFxSettings);}
export function subscribeSceneFx(fn:()=>void){return subscribe(fn);}
// Reduce Motion: no strobes, flashes or drifting particles.
AccessibilityInfo.isReduceMotionEnabled?.().then(v=>{state={...state,reduceMotion:!!v};emit();}).catch(()=>{});
AccessibilityInfo.addEventListener?.('reduceMotionChanged',(v:boolean)=>{state={...state,reduceMotion:!!v};emit();});
