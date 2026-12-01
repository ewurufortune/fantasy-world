import {l} from '../quest-authoring.mjs';
const gestures={kind:2,happy:10,worried:9,shy:18,sad:12,hurt:12,angry:11,resentful:8,soft:4,pleading:21};
export const say=(speaker,text,emotion='neutral',action=gestures[emotion]??1)=>l(speaker,text,emotion,action);
export const n=text=>l('narrator',text);
export const ask=(line,id,options)=>({...line,reply:{id,options:options.map(([suffix,label,...lines])=>({id:`${id}-${suffix}`,label,lines}))}});
