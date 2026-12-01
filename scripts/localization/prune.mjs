// Drops catalog entries whose English source no longer appears anywhere in the game, so text removed from the code
// (Going Live's streamer lines) doesn't stay shipped in the translation catalogs.
//   node scripts/localization/extract.cjs && node scripts/localization/prune.mjs && node scripts/localization/build.mjs
import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../../src/localization/',import.meta.url);
const live=new Set(JSON.parse(readFileSync(new URL('source.json',root),'utf8')));
for(const locale of ['pt-BR','fr']){
 const file=new URL(locale+'.json',root),data=JSON.parse(readFileSync(file,'utf8'));
 const kept=Object.fromEntries(Object.entries(data).filter(([k])=>live.has(k)));
 writeFileSync(file,JSON.stringify(kept,null,1)+'\n');
 console.log(locale,Object.keys(data).length,'→',Object.keys(kept).length);
}
