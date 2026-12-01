import {createClassicSlots} from '../../strategy/classic-slots.js';
const keyOf=(key:string)=>key==='legacy'?'essential-popstar-classic-v2':key==='index'?'essential-popstar-classic-slots-v1':`essential-popstar-classic-v2-${key.replace(':','-')}`;
const slots=createClassicSlots({
 async read(key:string){return localStorage.getItem(keyOf(key));},
 async write(key:string,raw:string){localStorage.setItem(keyOf(key),raw);},
 async remove(key:string){localStorage.removeItem(keyOf(key));},
});
export const listClassicSlots=()=>slots.list();
export const loadClassic=(slot:number)=>slots.load(slot);
export const saveClassic=(slot:number,value:unknown,raw?:string)=>slots.save(slot,value,raw);
export const clearClassic=(slot:number)=>slots.remove(slot);
