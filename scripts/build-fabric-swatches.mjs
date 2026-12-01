// Bakes one round swatch per fabric from the real character rig, so the creator's fabric picker shows
// the actual leather, velvet, sequin, holographic and denim instead of numbers.
//
//   node scripts/build-fabric-swatches.mjs           write assets/ui/fabrics/*.png
//   node scripts/build-fabric-swatches.mjs --debug   also write full-body renders to $DEBUG_DIR
//
// Needs Python with Pillow to shrink the PNGs. Writes src/fabric-swatches.ts, the require() map.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {defaultAppearance,toRiveAppearance} from '../src/character.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'assets/ui/fabrics');
const debug=process.argv.includes('--debug')?process.env.DEBUG_DIR:null;
const SIZE=96;
// Each kind: the outfit that shows the fabric and the patch of the 1200×1250 viewport to sample.
const plain={headwear:0,glasses:0,necklace:0,vestStyle:0,frontFullSleeveVariant:0,backFullSleeveVariant:0};
const KINDS={
 top:{n:14,look:f=>({...plain,bodyType:0,shirtStyle:6,shirtVariant:f,frontSleeveStyle:1,backSleeveStyle:1,frontShoulderSleeveVariant:f,backShoulderSleeveVariant:f}),crop:null},
 ftop:{n:15,look:f=>({...plain,bodyType:1,femaleShirtStyle:1,femaleShirtVariant:f,frontSleeveStyle:0,backSleeveStyle:0}),crop:null},
 pants:{n:14,look:f=>({...plain,frontThighStyle:1,backThighStyle:1,frontThighPantsVariant:f,backThighPantsVariant:f,waistClothingVariant:f}),crop:null},
};
const CROPS={top:{x:610,y:330,w:110,h:110},ftop:{x:645,y:420,w:70,h:70},pants:{x:615,y:545,w:85,h:85}};
const jobs=[];
for(const [kind,k] of Object.entries(KINDS))for(let f=1;f<=k.n;f++)jobs.push({id:`${kind}-${f}`,kind,look:toRiveAppearance({...defaultAppearance,...k.look(f)})});
fs.mkdirSync(out,{recursive:true});
const files={
 '/rive.js':['application/javascript',fs.readFileSync(path.join(root,'node_modules/@rive-app/canvas/rive.js'))],
 '/rive.wasm':['application/wasm',fs.readFileSync(path.join(root,'node_modules/@rive-app/canvas/rive.wasm'))],
 '/episodes.riv':['application/octet-stream',fs.readFileSync(path.join(root,'assets/character/episodes.riv'))],
 '/index.html':['text/html',Buffer.from(`<!doctype html><html><body style="margin:0;background:transparent"><canvas id="rive" width="1200" height="1250"></canvas><script src="/rive.js"></script></body></html>`)],
};
const browser=await chromium.launch();
const page=await browser.newPage();
await page.route('http://fabrics.local/**',route=>{const f=files[new URL(route.request().url()).pathname];return f?route.fulfill({status:200,contentType:f[0],body:f[1]}):route.fulfill({status:404});});
page.on('console',m=>{if(m.type()==='error')console.error('page:',m.text());});
await page.goto('http://fabrics.local/index.html');
await page.evaluate(async()=>{
 const [wasm,buffer]=await Promise.all([fetch('/rive.wasm').then(r=>r.arrayBuffer()),fetch('/episodes.riv').then(r=>r.arrayBuffer())]);
 rive.RuntimeLoader.setWasmBinary(wasm);rive.RuntimeLoader.setWasmFallbackUrl(null);
 const canvas=document.querySelector('canvas');
 await new Promise((resolve,reject)=>{window.anim=new rive.Rive({buffer,canvas,artboard:'Main',stateMachines:'State Machine 1',autoplay:true,layout:new rive.Layout({fit:rive.Fit.Contain}),onLoad:resolve,onLoadError:reject});});
 const vm=anim.defaultViewModel();window.inst=vm.defaultInstance();anim.bindViewModelInstance(inst);anim.resizeDrawingSurfaceToCanvas(1);
});
for(const job of jobs){
 const crop=CROPS[job.kind]||{x:0,y:0,w:1200,h:1250};
 const shot=await page.evaluate(async({look,crop,size,full})=>{
  const set=(k,v)=>{const p=inst.number(k);if(p)p.value=v;};
  for(const [k,v] of Object.entries(look))set(k,v);
  for(const [k,v] of Object.entries({postureMode:0,storyAction:0,talkMode:0,musicMode:0}))set(k,v);
  await new Promise(r=>setTimeout(r,250));
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const src=document.querySelector('canvas');
  const cv=document.createElement('canvas');cv.width=size;cv.height=size;
  const ctx=cv.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.beginPath();ctx.arc(size/2,size/2,size/2,0,Math.PI*2);ctx.clip();
  ctx.drawImage(src,crop.x,crop.y,crop.w,crop.h,0,0,size,size);
  return {swatch:cv.toDataURL('image/png').split(',')[1],full:full?src.toDataURL('image/png').split(',')[1]:null};
 },{look:job.look,crop,size:SIZE,full:!!debug});
 fs.writeFileSync(path.join(out,job.id+'.png'),Buffer.from(shot.swatch,'base64'));
 if(debug)fs.writeFileSync(path.join(debug,job.id+'-full.png'),Buffer.from(shot.full,'base64'));
}
await browser.close();
const shrink=`import sys
from PIL import Image
for f in sys.argv[1:]:
    Image.open(f).convert('RGBA').quantize(96,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.FLOYDSTEINBERG).save(f,'PNG',optimize=True)`;
execFileSync('python3',['-I','-c',shrink,...jobs.map(j=>path.join(out,j.id+'.png'))],{stdio:'inherit'});
fs.writeFileSync(path.join(root,'src/fabric-swatches.ts'),
 '// Generated by scripts/build-fabric-swatches.mjs: a round swatch of each fabric, cut from the real rig.\n'+
 'export const FABRIC_SWATCHES:Record<string,number>={\n'+jobs.map(j=>` ${JSON.stringify(j.id)}:require('../assets/ui/fabrics/${j.id}.png'),`).join('\n')+'\n};\n');
console.log(`Baked ${jobs.length} fabric swatches.`);
