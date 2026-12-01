import fs from 'node:fs/promises';
import {generateRandomCharacter} from './popstar-outfits/random-character.mjs';
// Keep identities stable. Generate only upper-body wardrobe with Popstar's real rules.
const original=JSON.parse(await fs.readFile(new URL('../assets/appearances-before-wardrobe-refresh.json',import.meta.url),'utf8'));
const fields=['shirtStyle','femaleShirtStyle','shirtVariant','femaleShirtVariant','vestStyle','outerwearVariant','collar','shirtFastener','frontChestPocket','backChestPocket'];
for(const side of ['front','back'])for(const suffix of ['SleeveStyle','ShoulderSleeveVariant','ShortSleeveVariant','ExtendedSleeveVariant','FullSleeveVariant'])fields.push(side+suffix);
const next=original.map((a,i)=>{let seed=91743+i*7919;const random=()=>{let n=seed+=0x6D2B79F5;n=Math.imul(n^(n>>>15),n|1);n^=n+Math.imul(n^(n>>>7),n|61);return ((n^(n>>>14))>>>0)/4294967296;};const generated=generateRandomCharacter(random,{bodyType:a.bodyType});return {...a,...Object.fromEntries(fields.map(key=>[key,generated[key]]))};});
await fs.writeFile(new URL('../assets/appearances.json',import.meta.url),JSON.stringify(next));
const summarize=key=>Object.fromEntries([...new Set(next.map(a=>a[key]))].sort().map(v=>[v,next.filter(a=>a[key]===v).length]));
console.log(JSON.stringify({characters:next.length,sleeveCuts:summarize('frontSleeveStyle'),longSleeves:next.filter(a=>a.frontFullSleeveVariant>0).length,sleeveFabrics:summarize('frontShoulderSleeveVariant'),identitiesPreserved:next.every((a,i)=>['bodyType','headStyle','skinTone','hairColor','maleHairStyle','femaleHairStyle'].every(k=>a[k]===original[i][k]))},null,2));
