// Bakes a face for every Popstar 2 celebrity (strategy/classic-data/star.js) and every Vice City person (vice-people.js) into assets/celebrity-faces/,
// using the same Rive rig and celebrity looks the Classic city scenes draw them with. The phone apps
// (Forbes, Spotify, Ticket Master, YouTube, Instagram, X) show these instead of coloured initials.
//
//   node scripts/build-celebrity-faces.mjs            render every celebrity
//   node scripts/build-celebrity-faces.mjs --only=comedy_0,pop_1
//
// Needs Python with Pillow to shrink the PNGs to 128 colours (about 7 KB each).
// Writes one 200×200 transparent PNG per celebrity id and src/classic/celebrity-faces.ts, the require() map.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {STAR} from '../strategy/classic-data/star.js';
import '../strategy/classic-data/vice-city.js';// adds Vice City's people to STAR.celebrities
import {celebLook} from '../src/classic/celeb-look.mjs';
import {toRiveAppearance} from '../src/character.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'assets/celebrity-faces');
const only=(process.argv.find(a=>a.startsWith('--only='))||'').slice(7).split(',').filter(Boolean);
const SIZE=200;
// The bust in the Rive viewport (1200×1250, Fit.Contain): head and shoulders, square, for round avatars.
const CROP={x:528,y:34,w:290,h:290};

const celebs=STAR.celebrities.filter(c=>!only.length||only.includes(c.id));
const looks=Object.fromEntries(celebs.map(c=>[c.id,toRiveAppearance(celebLook(c.look))]));
fs.mkdirSync(out,{recursive:true});

const files={
 '/rive.js':['application/javascript',fs.readFileSync(path.join(root,'node_modules/@rive-app/canvas/rive.js'))],
 '/rive.wasm':['application/wasm',fs.readFileSync(path.join(root,'node_modules/@rive-app/canvas/rive.wasm'))],
 '/episodes.riv':['application/octet-stream',fs.readFileSync(path.join(root,'assets/character/episodes.riv'))],
 '/looks.json':['application/json',Buffer.from(JSON.stringify(looks))],
 '/index.html':['text/html',Buffer.from(`<!doctype html><html><body style="margin:0;background:transparent"><canvas id="rive" width="1200" height="1250"></canvas><script src="/rive.js"></script></body></html>`)],
};
const browser=await chromium.launch();
const page=await browser.newPage();
await page.route('http://faces.local/**',route=>{const f=files[new URL(route.request().url()).pathname];return f?route.fulfill({status:200,contentType:f[0],body:f[1]}):route.fulfill({status:404});});
page.on('console',m=>{if(m.type()==='error')console.error('page:',m.text());});
await page.goto('http://faces.local/index.html');
await page.evaluate(async()=>{
 const [wasm,buffer]=await Promise.all([fetch('/rive.wasm').then(r=>r.arrayBuffer()),fetch('/episodes.riv').then(r=>r.arrayBuffer())]);
 rive.RuntimeLoader.setWasmBinary(wasm);rive.RuntimeLoader.setWasmFallbackUrl(null);
 const canvas=document.querySelector('canvas');
 await new Promise((resolve,reject)=>{window.anim=new rive.Rive({buffer,canvas,artboard:'Main',stateMachines:'State Machine 1',autoplay:true,layout:new rive.Layout({fit:rive.Fit.Contain}),onLoad:resolve,onLoadError:reject});});
 const vm=anim.defaultViewModel();window.inst=vm.defaultInstance();anim.bindViewModelInstance(inst);anim.resizeDrawingSurfaceToCanvas(1);
 window.looks=await fetch('/looks.json').then(r=>r.json());
});
let n=0;
for(const c of celebs){
 const png=await page.evaluate(async({id,crop,size})=>{
  const set=(k,v)=>{const p=inst.number(k);if(p)p.value=v;};
  for(const [k,v] of Object.entries(looks[id]))set(k,v);
  for(const [k,v] of Object.entries({postureMode:0,storyAction:1,talkMode:0,musicMode:0}))set(k,v);
  inst.trigger('playStoryAction')?.trigger();
  await new Promise(r=>setTimeout(r,450));
  // The rig resets lips mid-animation; Character re-applies them every frame, so do the same before the snapshot.
  set('lipColor',looks[id].lipColor);set('lips',looks[id].lips);
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const cv=document.createElement('canvas');cv.width=size;cv.height=size;
  const ctx=cv.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.drawImage(document.querySelector('canvas'),crop.x,crop.y,crop.w,crop.h,0,0,size,size);
  return cv.toDataURL('image/png').split(',')[1];
 },{id:c.id,crop:CROP,size:SIZE});
 fs.writeFileSync(path.join(out,c.id+'.png'),Buffer.from(png,'base64'));
 if(++n%25===0)console.log(`${n}/${celebs.length}`);
}
await browser.close();
// 128-colour palette PNGs keep all 271 faces under 2 MB; the flat-shaded art doesn't show the difference.
const shrink=`import sys
from PIL import Image
for f in sys.argv[1:]:
    Image.open(f).convert('RGBA').quantize(128,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.FLOYDSTEINBERG).save(f,'PNG',optimize=True)`;
execFileSync('python3',['-I','-c',shrink,...celebs.map(c=>path.join(out,c.id+'.png'))],{stdio:'inherit'});

const ids=fs.readdirSync(out).filter(f=>f.endsWith('.png')).map(f=>f.slice(0,-4)).sort();
fs.writeFileSync(path.join(root,'src/classic/celebrity-faces.ts'),
 '// Generated by scripts/build-celebrity-faces.mjs: each Popstar 2 celebrity\'s face, by celebrity id.\n'+
 'export const CELEBRITY_FACES:Record<string,number>={\n'+ids.map(id=>` ${JSON.stringify(id)}:require('../../assets/celebrity-faces/${id}.png'),`).join('\n')+'\n};\n');
console.log(`Baked ${n} faces; ${ids.length} in the map.`);
