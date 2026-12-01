// Bakes the people of one of Streamer Life's other cities (strategy/stream-cities/<id>.js) from the game's own Rive
// rig, the same way scripts/build-celebrity-faces.mjs and build-vice-faces.mjs bake Miami's: a 200×200 face for the
// phone apps and two standing poses (hip, hips) for the Blender rooms' cut-outs.
//
//   node scripts/build-stream-people.mjs sl_lagos [--only=peller,taaooma]
//
// Writes assets/city/<id>/people/<key>-face.png, <key>-hip.png, <key>-hips.png (128 colours, via Pillow) and
// src/classic/cities/<id>-people.ts ({faces by celebrity id, poses by key}), which the city's UI entry passes to
// src/classic/cities/stream.ts.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {STREAM_PEOPLE} from '../strategy/classic-data/vice-city.js';
import {celebLook} from '../src/classic/celeb-look.mjs';
import {toRiveAppearance} from '../src/character.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const CITY=process.argv[2];
if(!CITY||!/^sl_[a-z]+$/.test(CITY))throw new Error('Usage: node scripts/build-stream-people.mjs sl_<city>');
const only=(process.argv.find(a=>a.startsWith('--only='))||'').slice(7).split(',').filter(Boolean);
const SIZE=200,CROP={x:528,y:34,w:290,h:290};
const BODY={x:420,y:60,w:480,h:940},BW=240,BH=470;
const POSES={hips:{action:39,hold:420},hip:{action:38,hold:420}};
const keyOf=p=>p.id.slice(CITY.length+1);
const subjects=STREAM_PEOPLE.filter(p=>p.city===CITY&&(!only.length||only.includes(keyOf(p)))).map(p=>({id:keyOf(p),celeb:p.id,look:p.look}));
if(!subjects.length)throw new Error(`No people for ${CITY}`);
const looks=Object.fromEntries(subjects.map(s=>[s.id,toRiveAppearance(celebLook(s.look))]));
const dir=path.join(root,'assets/city',CITY,'people');
fs.mkdirSync(dir,{recursive:true});

const feet=fs.readFileSync(path.join(root,'src/footwear-visibility.mjs'),'utf8').replace('export function','function');
const files={
 '/rive.js':['application/javascript',fs.readFileSync(path.join(root,'assets/rive-runtime/rive-runtime.txt'))],
 '/rive.wasm':['application/wasm',fs.readFileSync(path.join(root,'assets/rive-runtime/rive.wasm'))],
 '/episodes.riv':['application/octet-stream',fs.readFileSync(path.join(root,'assets/character/episodes.riv'))],
 '/feet.js':['application/javascript',Buffer.from(feet)],
 '/looks.json':['application/json',Buffer.from(JSON.stringify(looks))],
 '/index.html':['text/html',Buffer.from(`<!doctype html><html><body style="margin:0;background:transparent"><canvas id="rive" width="1200" height="1250"></canvas><script src="/rive.js"></script><script src="/feet.js"></script></body></html>`)],
};
const browser=await chromium.launch();
const page=await browser.newPage();
await page.route('http://faces.local/**',route=>{const f=files[new URL(route.request().url()).pathname];return f?route.fulfill({status:200,contentType:f[0],body:f[1]}):route.fulfill({status:404});});
page.on('console',m=>{if(m.type()==='error')console.error('page:',m.text());});
await page.goto('http://faces.local/index.html');
await page.evaluate(async()=>{
 const [wasm,buffer]=await Promise.all([fetch('/rive.wasm').then(r=>r.arrayBuffer()),fetch('/episodes.riv').then(r=>r.arrayBuffer())]);
 rive.RuntimeLoader.setWasmBinary(wasm);rive.RuntimeLoader.setWasmFallbackUrl(null);
 window.feet=createFootwearVisibility(rive.decodeImage);
 const canvas=document.querySelector('canvas');
 await new Promise((resolve,reject)=>{window.anim=new rive.Rive({buffer,canvas,artboard:'Main',stateMachines:'State Machine 1',autoplay:true,assetLoader:feet.load,layout:new rive.Layout({fit:rive.Fit.Contain}),onLoad:resolve,onLoadError:reject});});
 await feet.ready();
 const vm=anim.defaultViewModel();window.inst=vm.defaultInstance();anim.bindViewModelInstance(inst);anim.resizeDrawingSurfaceToCanvas(1);
 window.looks=await fetch('/looks.json').then(r=>r.json());
 window.snap=async(id,action,hold,crop,w,h)=>{
  const look=looks[id],set=(k,v)=>{const p=inst.number(k);if(p)p.value=v;};
  feet.update(look);for(const [k,v] of Object.entries(look))set(k,v);
  set('storyAction',0);inst.trigger('playStoryAction')?.trigger();await new Promise(r=>setTimeout(r,300));
  for(const [k,v] of Object.entries({postureMode:0,storyAction:action,talkMode:0,musicMode:0}))set(k,v);
  inst.trigger('playStoryAction')?.trigger();
  await new Promise(r=>setTimeout(r,hold));
  set('lipColor',look.lipColor);set('lips',look.lips);set('eyes',1);
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const ctx=cv.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.drawImage(document.querySelector('canvas'),crop.x,crop.y,crop.w,crop.h,0,0,w,h);
  return cv.toDataURL('image/png').split(',')[1];
 };
});
const written=[];
for(const s of subjects){
 const face=await page.evaluate(([id,crop,size])=>snap(id,1,450,crop,size,size),[s.id,CROP,SIZE]);
 const ff=path.join(dir,`${s.id}-face.png`);fs.writeFileSync(ff,Buffer.from(face,'base64'));written.push(ff);
 for(const [name,pose] of Object.entries(POSES)){
  const png=await page.evaluate(([id,a,h,crop,w,hh])=>snap(id,a,h,crop,w,hh),[s.id,pose.action,pose.hold,BODY,BW,BH]);
  const pf=path.join(dir,`${s.id}-${name}.png`);fs.writeFileSync(pf,Buffer.from(png,'base64'));written.push(pf);
 }
}
await browser.close();
const shrink=`import sys
from PIL import Image
for f in sys.argv[1:]:
    Image.open(f).convert('RGBA').quantize(128,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.FLOYDSTEINBERG).save(f,'PNG',optimize=True)`;
execFileSync(process.env.PYTHON||'python3',['-I','-c',shrink,...written],{stdio:'inherit'});

// the map of every baked person in the folder, not just this run's
const all=STREAM_PEOPLE.filter(p=>p.city===CITY).map(p=>({key:keyOf(p),celeb:p.id})).filter(p=>fs.existsSync(path.join(dir,`${p.key}-face.png`)));
const rel=f=>`require('../../../assets/city/${CITY}/people/${f}.png')`;
fs.writeFileSync(path.join(root,`src/classic/cities/${CITY}-people.ts`),
 `// Generated by scripts/build-stream-people.mjs ${CITY}: each person's face (by celebrity id) and standing poses (by key).\n`+
 'export const FACES:Record<string,number>={\n'+all.map(p=>` ${JSON.stringify(p.celeb)}:${rel(p.key+'-face')},`).join('\n')+'\n};\n'+
 'export const POSES:Record<string,{hip:number;hips:number}>={\n'+all.map(p=>` ${JSON.stringify(p.key)}:{hip:${rel(p.key+'-hip')},hips:${rel(p.key+'-hips')}},`).join('\n')+'\n};\n');
console.log(`Baked ${subjects.length} people for ${CITY}.`);
