import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {LUXURY_FINISHES} from '../src/strategy/luxury-store.mjs';
const require=createRequire(import.meta.url),sharp=require('/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const root=path.resolve('outputs/luxury-store-layered'),out=path.resolve('assets/luxury/finishes');fs.mkdirSync(out,{recursive:true});
const sources=JSON.parse(fs.readFileSync(path.join(root,'collection-sources.json')));
const map=[];
for(const id of Object.keys(sources)){
 const {data,info}=await sharp(path.join(root,id,'body-paint.png')).resize({width:720,height:480,fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const base=await sharp(path.join(root,id,'glass-trim-wheels.png')).resize(info.width,info.height).ensureAlpha().raw().toBuffer();
 const refs=[];
 for(const f of LUXURY_FINISHES){
  if(f.id==='turquoise'){refs.push(`turquoise:require('../assets/luxury/${id}.png')`);continue;}
  const rgb=f.hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255),pixels=Buffer.from(data);
  for(let i=0;i<pixels.length;i+=4){if(!pixels[i+3])continue;const lo=Math.min(data[i],data[i+1],data[i+2])/255,hi=Math.max(data[i],data[i+1],data[i+2])/255;
   for(let c=0;c<3;c++){let value=rgb[c]*(hi-lo)+lo;if(f.id==='pearl')value=(.3+.7*hi)*rgb[c];if(f.id==='graphite')value=rgb[c]*hi+lo*.38;pixels[i+c]=Math.round(Math.min(1,value)*255);}
  }
  // Add complementary alpha partitions; source-over would create transparent seams.
  for(let i=0;i<pixels.length;i+=4){const pa=pixels[i+3]/255,na=base[i+3]/255,total=pa+na;for(let c=0;c<3;c++)pixels[i+c]=total?Math.round((pixels[i+c]*pa+base[i+c]*na)/total):0;pixels[i+3]=Math.round(Math.min(1,total)*255);}
  await sharp(pixels,{raw:info}).png().toFile(path.join(out,`${id}-${f.id}.png`));
  refs.push(`${f.id}:require('../assets/luxury/finishes/${id}-${f.id}.png')`);
 }
 map.push(`'${id}':{${refs.join(',')}}`);console.log(id);
}
fs.writeFileSync('src/luxury-finishes.ts',`// Generated from separate paint and detail layers.\nexport const luxuryFinishes:Record<string,Record<string,number>>={${map.join(',\n')}};\n`);
