import {defaultAppearance} from '../character.mjs';
import controls from '../controls.json' with {type:'json'};

// A Popstar 2 celebrity's look on top of the default, keeping only options this game's character supports.
const OPTIONS=new Map(controls.map(c=>[c.name,new Set(c.options.map(o=>o.value))]));
/** @param {Record<string,number>|undefined} look */
export function celebLook(look){
 const out={...defaultAppearance};
 for(const [k,v] of Object.entries(look||{}))if(OPTIONS.get(k)?.has(v))out[k]=v;
 return out;
}
