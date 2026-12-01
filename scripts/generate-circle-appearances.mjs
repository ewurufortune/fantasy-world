import fs from 'node:fs';
import {industryCharacters} from '../strategy/industry-roster.js';
import {generateRandomCharacter} from '../src/random-character.mjs';
import {validateAppearance} from '../src/character.mjs';
const appearances={};
for(const c of industryCharacters.filter(c=>c.portraitKey.startsWith('circle_'))){
 let seed=[...c.id].reduce((n,ch)=>Math.imul(n,31)+ch.charCodeAt(0),98173)>>>0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 // Same generator and exclusions as the creator. Body type is the creator's
 // selected presentation; skin tone is supplied BEFORE compatibility checks.
 const a=generateRandomCharacter(random,{bodyType:c.bodyType,skinTone:c.skinTone});
 validateAppearance(a);
 appearances[c.portraitKey]=a;
}
fs.writeFileSync(new URL('../strategy/assets/circle-appearances.json',import.meta.url),JSON.stringify(appearances));
console.log('Generated '+Object.keys(appearances).length+' explicit circle appearances. All campaign portraits use creator exclusions.');
