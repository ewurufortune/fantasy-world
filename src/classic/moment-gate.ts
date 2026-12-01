import {useEffect,useState} from 'react';
// Full-screen moments (a scene, a frame, a level-up, the arrival) hold back the tier celebration while they're on
// screen, so it waits its turn instead of landing on top of them. Each mounts useHoldMoments(true) while it shows.
let held=0;const listeners=new Set<(n:number)=>void>();
const emit=()=>listeners.forEach(f=>f(held));
/** Holds the tier celebration back while `active` is true. */
export function useHoldMoments(active:boolean){
 useEffect(()=>{if(!active)return;held++;emit();return()=>{held=Math.max(0,held-1);emit();};},[active]);
}
/** True while any full-screen moment is showing. */
export function useMomentsHeld(){
 const [n,setN]=useState(held);
 useEffect(()=>{listeners.add(setN);setN(held);return()=>{listeners.delete(setN);};},[]);
 return n>0;
}
