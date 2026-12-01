import * as FileSystem from 'expo-file-system/legacy';
import {createClassicSlots} from '../../strategy/classic-slots.js';
// Classic mode keeps its own saves, so it never touches the campaign or Story Mode.
const file=(key:string)=>FileSystem.documentDirectory+(key==='legacy'?'classic-career-v2.json':key==='index'?'classic-slots-v1.json':`classic-career-v2-${key.replace(':','-')}.json`);
const slots=createClassicSlots({
 async read(key:string){const path=file(key),info=await FileSystem.getInfoAsync(path);return info.exists?FileSystem.readAsStringAsync(path):null;},
 async write(key:string,raw:string){const path=file(key);await FileSystem.writeAsStringAsync(path+'.tmp',raw);await FileSystem.moveAsync({from:path+'.tmp',to:path});},
 async remove(key:string){await FileSystem.deleteAsync(file(key),{idempotent:true});},
});
export const listClassicSlots=()=>slots.list();
export const loadClassic=(slot:number)=>slots.load(slot);
export const saveClassic=(slot:number,value:unknown,raw?:string)=>slots.save(slot,value,raw);
export const clearClassic=(slot:number)=>slots.remove(slot);
