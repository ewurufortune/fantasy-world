// Bakes a portrait for every Vice City crew member (strategy/classic-data/crew.js) into assets/vice/crew/, and two
// standing poses for every NPC (src/classic/vice/npc-looks.mjs) into assets/vice/npc-poses/ for the operation scenes.
// NPC faces come from scripts/build-celebrity-faces.mjs (the NPCs are celebrities vc_<key>, wearing these looks via
// strategy/classic-data/vice-people.js). Same Rive rig the game draws every character with (the pipeline of scripts/build-celebrity-faces.mjs). Each face is
// dressed for the job: drivers in open shirts and gold, muscle in dark knits and blazers, fixers in suits and silk.
// The operation sheet's crew picker shows them (vice/kit.tsx Face, art slot `crew.<id>`).
//
//   node scripts/build-vice-faces.mjs              every crew member
//   node scripts/build-vice-faces.mjs --only=mr-sol,tito-reyes
//
// Writes one 200×200 transparent PNG per id (128 colours, via Pillow) and src/classic/vice/crew-faces.ts.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {CREW} from '../strategy/classic-data/crew.js';
import {VICE_NPCS} from '../src/classic/vice/npc-looks.mjs';
import {celebLook} from '../src/classic/celeb-look.mjs';
import {toRiveAppearance} from '../src/character.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'assets/vice/crew');
const only=(process.argv.find(a=>a.startsWith('--only='))||'').slice(7).split(',').filter(Boolean);
const SIZE=200;
const CROP={x:528,y:34,w:290,h:290};
// Full figure, as scripts/build-cast-poses.mjs crops it.
const BODY={x:420,y:60,w:480,h:940},BW=240,BH=470;
const POSES={hips:{action:39,hold:420},hip:{action:38,hold:420}};

// Rig values (src/controls.json). A man: hairSet 1 + maleHairStyle; a woman: bodyType 1, hairSet 2 + femaleHairStyle
// and femaleShirtStyle/Variant. vestStyle is the outer layer (4–7 the pastel jackets, 9 a blazer).
const man=(o)=>({eyes:1,bodyType:0,hairSet:1,shirtStyle:2,frontSleeveStyle:3,backSleeveStyle:3,...o});
const woman=(o)=>({eyes:1,bodyType:1,hairSet:2,femaleShirtStyle:1,...o});
export const CREW_LOOKS={
 // Wheels: open collars, gold, sunglasses.
 'tito-reyes':man({skinTone:1,maleHairStyle:3,hairColor:1,shirtStyle:2,shirtVariant:7,collar:1,necklace:1,eyebrows:1}),
 'lourdes-vega':woman({skinTone:1,femaleHairStyle:18,hairColor:1,femaleShirtStyle:2,femaleShirtVariant:6,earrings:2,glasses:2,lipColor:5,eyebrows:3}),
 'dante-moreau':man({maleHairStyle:10,hairColor:2,shirtStyle:6,shirtVariant:1,vestStyle:7,outerwearVariant:1,glasses:1}),
 'santo-alvarez':man({skinTone:1,headStyle:11,maleHairStyle:5,hairColor:1,shirtStyle:8,shirtVariant:3,vestStyle:9,necklace:5,eyebrows:3}),
 // Muscle: dark knits, blazers, nothing that catches.
 'big-junior':man({skinTone:1,headStyle:3,hairSet:0,maleHairStyle:0,shirtStyle:6,shirtVariant:1,necklace:6,eyebrows:3}),
 'nadia-cruz':woman({femaleHairStyle:14,hairColor:1,femaleShirtStyle:1,femaleShirtVariant:1,earrings:1,lipColor:5,eyebrows:3}),
 'marcus-hale':man({skinTone:1,headStyle:12,maleHairStyle:1,hairColor:1,shirtStyle:3,shirtVariant:1,vestStyle:9,glasses:3,eyebrows:3}),
 'the-colonel':man({headStyle:11,maleHairStyle:2,hairColor:3,shirtStyle:10,shirtVariant:4,vestStyle:6,eyebrows:3}),
 // Fixers: suits and silk, money you can see.
 'rosie-bell':woman({femaleHairStyle:16,hairColor:4,femaleShirtStyle:14,femaleShirtVariant:10,earrings:3,lipColor:2,eyebrows:1}),
 'ezra-lyle':man({maleHairStyle:7,hairColor:2,shirtStyle:1,shirtVariant:5,collar:1,vestStyle:9,glasses:1,eyebrows:2}),
 'celeste-duval':woman({skinTone:1,femaleHairStyle:19,hairColor:1,femaleShirtStyle:12,femaleShirtVariant:3,necklace:2,earrings:4,lipColor:3,eyebrows:1}),
 'mr-sol':man({skinTone:1,headStyle:6,maleHairStyle:12,hairColor:3,shirtStyle:8,shirtVariant:2,vestStyle:7,necklace:7,glasses:4,eyebrows:1}),
};

// --miami bakes Going Live's Miami cast instead (strategy/classic-data/vice-city.js VICE_PEOPLE: the streamers,
// creators and locals), standing poses only, by key (vc_kai-cenat -> kai-cenat). The Going Live Blender rooms stand
// these cut-outs in their scenes (scripts/blender-going-live/scenes.py cutout()).
const miami=process.argv.includes('--miami');
const {VICE_PEOPLE}=miami?await import('../strategy/classic-data/vice-city.js'):{VICE_PEOPLE:[]};
const subjects=(miami?VICE_PEOPLE.map(p=>({id:p.id.replace(/^vc_/,''),kind:'npc',look:p.look})):[
 ...CREW.filter(c=>CREW_LOOKS[c.id]).map(c=>({id:c.id,kind:'crew',look:CREW_LOOKS[c.id]})),
 ...VICE_NPCS.map(n=>({id:n.id,kind:'npc',look:n.look})),
]).filter(s=>!only.length||only.includes(s.id));
const missing=CREW.filter(c=>!CREW_LOOKS[c.id]).map(c=>c.id);
if(missing.length&&!miami)console.warn('No look for:',missing.join(', '));
const looks=Object.fromEntries(subjects.map(s=>[s.id,toRiveAppearance(celebLook(s.look))]));
const dirs={crew:path.join(root,'assets/vice/crew'),poses:path.join(root,'assets/vice/npc-poses')};
for(const d of Object.values(dirs))fs.mkdirSync(d,{recursive:true});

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
 if(s.kind==='crew'){
  const face=await page.evaluate(([id,crop,size])=>snap(id,1,450,crop,size,size),[s.id,CROP,SIZE]);
  const f=path.join(dirs.crew,s.id+'.png');
  fs.writeFileSync(f,Buffer.from(face,'base64'));written.push(f);
  continue;
 }
 for(const [name,pose] of Object.entries(POSES)){
  const png=await page.evaluate(([id,a,h,crop,w,hh])=>snap(id,a,h,crop,w,hh),[s.id,pose.action,pose.hold,BODY,BW,BH]);
  const pf=path.join(dirs.poses,`${s.id}-${name}.png`);
  fs.writeFileSync(pf,Buffer.from(png,'base64'));written.push(pf);
 }
}
await browser.close();
const shrink=`import sys
from PIL import Image
for f in sys.argv[1:]:
    Image.open(f).convert('RGBA').quantize(128,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.FLOYDSTEINBERG).save(f,'PNG',optimize=True)`;
execFileSync(process.env.PYTHON||'python3',['-I','-c',shrink,...written],{stdio:'inherit'});

const list=d=>fs.readdirSync(d).filter(f=>f.endsWith('.png')).map(f=>f.slice(0,-4)).sort();
const poses={};for(const f of list(dirs.poses)){const m=f.match(/^(.+)-(hips|hip)$/);if(m)(poses[m[1]]??={})[m[2]]=f;}
fs.writeFileSync(path.join(root,'src/classic/vice/crew-faces.ts'),
 '// Generated by scripts/build-vice-faces.mjs: Vice City faces and poses.\n'+
 '// CREW_FACES by crew id; NPC_POSES by npcId(name) from ./npc-looks.mjs (NPC faces are celebrity faces, vc_<key>).\n'+
 'export const CREW_FACES:Record<string,number>={\n'+list(dirs.crew).map(id=>` ${JSON.stringify(id)}:require('../../../assets/vice/crew/${id}.png'),`).join('\n')+'\n};\n'+
 'export const NPC_POSES:Record<string,Record<string,number>>={\n'+Object.entries(poses).map(([id,p])=>` ${JSON.stringify(id)}:{${Object.entries(p).map(([k,f])=>`${k}:require('../../../assets/vice/npc-poses/${f}.png')`).join(',')}},`).join('\n')+'\n};\n');
console.log(`Baked ${subjects.length} subjects.`);
