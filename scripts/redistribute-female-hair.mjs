import fs from 'node:fs';
import {validateAppearance} from '../src/character.mjs';
const path='strategy/assets/circle-appearances.json',looks=JSON.parse(fs.readFileSync(path));
const protectedKeys=new Set(['circle_social_normani','circle_social_winnieharlow','crew_felicity']);
let seed=20261001;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const keys=Object.keys(looks).filter(k=>looks[k].bodyType===1&&!protectedKeys.has(k));
for(let i=keys.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[keys[i],keys[j]]=[keys[j],keys[i]];}
const counts={};
for(let i=0;i<keys.length;i++){
 const a=looks[keys[i]],style=1+i%19;
 a.femaleHairStyle=style;a.maleHairStyle=0;a.hairSet=2;a.sideFringe=style>=14?Math.floor(random()*2):0;
 validateAppearance(a);counts[style]=(counts[style]||0)+1;
}
fs.writeFileSync(path,JSON.stringify(looks)+'\n');fs.mkdirSync('output',{recursive:true});fs.writeFileSync('output/hair-redistribution.json',JSON.stringify({keys,counts,protectedKeys:[...protectedKeys]},null,2));console.log(JSON.stringify({updated:keys.length,counts}));
