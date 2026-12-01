// Bakes the IMDb poster pose bank: every roster actor (the people IMDb casts are drawn from) standing in each of a
// few poses, using the same Rive rig and celebrity looks the city scenes draw them with. Poster templates
// (src/classic/poster-templates.mjs) place these cut-outs in their slots, so one template works for any cast.
//
//   node scripts/build-cast-poses.mjs                 render every actor
//   node scripts/build-cast-poses.mjs --only=comedy_0,social_nicolekidman
//
// Each cut-out is a 160×313 transparent PNG shrunk to 128 colours (about 15 KB) in assets/cast-poses/, and
// src/classic/cast-poses.ts is the require() map. Images only decode when a poster that uses them is on screen.
// Needs Python with Pillow. Uses the bundled Rive runtime, so no npm install is required.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {STAR} from '../strategy/classic-data/star.js';
import {celebLook} from '../src/classic/celeb-look.mjs';
import {toRiveAppearance} from '../src/character.mjs';
import {POSES} from '../src/classic/poster-templates.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'assets/cast-poses');
const only=(process.argv.find(a=>a.startsWith('--only='))||'').slice(7).split(',').filter(Boolean);
// The figure in the Rive viewport (1200×1250, Fit.Contain): head to shoes, wide enough for hands on hips.
const CROP={x:420,y:60,w:480,h:940},W=160,H=313;

// IMDb casts are roster actors: celebrities whose first role is actor (strategy/classic-roster.js roleOf).
const actors=STAR.celebrities.filter(c=>c.roles[0]==='actor'&&(!only.length||only.includes(c.id)));
const looks=Object.fromEntries(actors.map(c=>[c.id,toRiveAppearance(celebLook(c.look))]));
fs.mkdirSync(out,{recursive:true});

const feet=fs.readFileSync(path.join(root,'src/footwear-visibility.mjs'),'utf8').replace('export function','function');
const files={
 '/rive.js':['application/javascript',fs.readFileSync(path.join(root,'assets/rive-runtime/rive-runtime.txt'))],
 '/rive.wasm':['application/wasm',fs.readFileSync(path.join(root,'assets/rive-runtime/rive.wasm'))],
 '/episodes.riv':['application/octet-stream',fs.readFileSync(path.join(root,'assets/character/episodes.riv'))],
 '/feet.js':['application/javascript',Buffer.from(feet)],
 '/index.html':['text/html',Buffer.from(`<!doctype html><html><body style="margin:0;background:transparent"><canvas id="rive" width="1200" height="1250"></canvas><script src="/rive.js"></script><script src="/feet.js"></script></body></html>`)],
};
const browser=await chromium.launch();
const page=await browser.newPage();
await page.route('http://poses.local/**',route=>{const f=files[new URL(route.request().url()).pathname];return f?route.fulfill({status:200,contentType:f[0],body:f[1]}):route.fulfill({status:404});});
page.on('console',m=>{if(m.type()==='error')console.error('page:',m.text());});
await page.goto('http://poses.local/index.html');
await page.evaluate(async()=>{
 const [wasm,buffer]=await Promise.all([fetch('/rive.wasm').then(r=>r.arrayBuffer()),fetch('/episodes.riv').then(r=>r.arrayBuffer())]);
 rive.RuntimeLoader.setWasmBinary(wasm);rive.RuntimeLoader.setWasmFallbackUrl(null);
 window.feet=createFootwearVisibility(rive.decodeImage);
 const canvas=document.querySelector('canvas');
 await new Promise((resolve,reject)=>{window.anim=new rive.Rive({buffer,canvas,artboard:'Main',stateMachines:'State Machine 1',autoplay:true,assetLoader:feet.load,layout:new rive.Layout({fit:rive.Fit.Contain}),onLoad:resolve,onLoadError:reject});});
 await feet.ready();
 const vm=anim.defaultViewModel();window.inst=vm.defaultInstance();anim.bindViewModelInstance(inst);anim.resizeDrawingSurfaceToCanvas(1);
});
let n=0;
for(const c of actors)for(const [name,pose] of Object.entries(POSES)){
 const png=await page.evaluate(async({look,pose,crop,w,h})=>{
  const set=(k,v)=>{const p=inst.number(k);if(p)p.value=v;};
  feet.update(look);for(const [k,v] of Object.entries(look))set(k,v);
  // Back to rest first, so every pose starts from the same frame.
  set('storyAction',0);inst.trigger('playStoryAction')?.trigger();await new Promise(r=>setTimeout(r,350));
  for(const [k,v] of Object.entries({postureMode:0,storyAction:pose.action,talkMode:0,musicMode:0}))set(k,v);
  inst.trigger('playStoryAction')?.trigger();
  await new Promise(r=>setTimeout(r,pose.hold));
  // The rig resets lips mid-animation; Character re-applies them every frame, so do the same before the snapshot.
  set('lipColor',look.lipColor);set('lips',look.lips);
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const ctx=cv.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.drawImage(document.querySelector('canvas'),crop.x,crop.y,crop.w,crop.h,0,0,w,h);
  return cv.toDataURL('image/png').split(',')[1];
 },{look:looks[c.id],pose,crop:CROP,w:W,h:H});
 fs.writeFileSync(path.join(out,`${c.id}-${name}.png`),Buffer.from(png,'base64'));
 if(++n%40===0)console.log(`${n}/${actors.length*Object.keys(POSES).length}`);
}
await browser.close();
const shrink=`import sys
from PIL import Image
for f in sys.argv[1:]:
    Image.open(f).convert('RGBA').quantize(128,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.FLOYDSTEINBERG).save(f,'PNG',optimize=True)`;
execFileSync('python3',['-I','-c',shrink,...actors.flatMap(c=>Object.keys(POSES).map(p=>path.join(out,`${c.id}-${p}.png`)))],{stdio:'inherit'});

const byId={};
for(const f of fs.readdirSync(out).filter(f=>f.endsWith('.png')).sort()){const m=f.match(/^(.+)-([a-z]+)\.png$/);if(m&&POSES[m[2]])(byId[m[1]]??={})[m[2]]=f;}
fs.writeFileSync(path.join(root,'src/classic/cast-poses.ts'),
 `// Generated by scripts/build-cast-poses.mjs: each roster actor in each poster pose, by celebrity id then pose.\n`+
 `export const CAST_POSES:Record<string,Record<string,number>>={\n`+
 Object.entries(byId).map(([id,p])=>` ${JSON.stringify(id)}:{${Object.entries(p).map(([k,f])=>`${k}:require('../../assets/cast-poses/${f}')`).join(',')}},`).join('\n')+
 `\n};\n`);
console.log(`Baked ${n} poses for ${actors.length} actors.`);
