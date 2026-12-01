import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {VICE_PEOPLE} from '../../strategy/classic-data/vice-city.js';
import {celebLook} from '../../src/classic/celeb-look.mjs';
import {toRiveAppearance} from '../../src/character.mjs';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const root=path.resolve('.');const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const ids=['nova-reyes','dash-delgado','gigi-park','coco-lux','jay-styles','ari-moon','priya-dev','noah-blake','clip-king','vera-quinn','milo-hart'];
const looks={};for(const id of ids){const p=VICE_PEOPLE.find(p=>p.id==='vc_'+id);if(p)looks[id]=toRiveAppearance(celebLook(p.look));}
const jobs=JSON.parse(process.argv[3]);// [[id,action,hold]]
const S=3;
const feet=fs.readFileSync('src/footwear-visibility.mjs','utf8').replace('export function','function');
const files={'/rive.js':['application/javascript',fs.readFileSync('assets/rive-runtime/rive-runtime.txt')],'/rive.wasm':['application/wasm',fs.readFileSync('assets/rive-runtime/rive.wasm')],'/episodes.riv':['application/octet-stream',fs.readFileSync('assets/character/episodes.riv')],'/feet.js':['application/javascript',Buffer.from(feet)],'/looks.json':['application/json',Buffer.from(JSON.stringify(looks))],
'/index.html':['text/html',Buffer.from(`<!doctype html><html><body style="margin:0;background:transparent"><canvas id="rive" width="${1200*S}" height="${1250*S}"></canvas><script src="/rive.js"></script><script src="/feet.js"></script></body></html>`)]};
const browser=await chromium.launch();const page=await browser.newPage();
await page.route('http://faces.local/**',r=>{const f=files[new URL(r.request().url()).pathname];return f?r.fulfill({status:200,contentType:f[0],body:f[1]}):r.fulfill({status:404});});
page.on('console',m=>{if(m.type()==='error')console.error('page:',m.text());});
await page.goto('http://faces.local/index.html');
await page.evaluate(async()=>{const [wasm,buffer]=await Promise.all([fetch('/rive.wasm').then(r=>r.arrayBuffer()),fetch('/episodes.riv').then(r=>r.arrayBuffer())]);
 rive.RuntimeLoader.setWasmBinary(wasm);rive.RuntimeLoader.setWasmFallbackUrl(null);window.feet=createFootwearVisibility(rive.decodeImage);
 const canvas=document.querySelector('canvas');
 await new Promise((res,rej)=>{window.anim=new rive.Rive({buffer,canvas,artboard:'Main',stateMachines:'State Machine 1',autoplay:true,assetLoader:feet.load,layout:new rive.Layout({fit:rive.Fit.Contain}),onLoad:res,onLoadError:rej});});
 await feet.ready();const vm=anim.defaultViewModel();window.inst=vm.defaultInstance();anim.bindViewModelInstance(inst);anim.resizeDrawingSurfaceToCanvas(1);
 window.looks=await fetch('/looks.json').then(r=>r.json());
 window.snap=async(id,action,hold,extra)=>{const look=looks[id],set=(k,v)=>{const p=inst.number(k);if(p)p.value=v;};
  feet.update(look);for(const [k,v] of Object.entries({...look,...extra}))set(k,v);
  set('storyAction',0);inst.trigger('playStoryAction')?.trigger();await new Promise(r=>setTimeout(r,300));
  for(const [k,v] of Object.entries({postureMode:0,storyAction:action,talkMode:0,musicMode:0,...extra}))set(k,v);
  inst.trigger('playStoryAction')?.trigger();await new Promise(r=>setTimeout(r,hold));
  set('lipColor',look.lipColor);set('lips',look.lips);set('eyes',1);
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  return document.querySelector('canvas').toDataURL('image/png').split(',')[1];};});
for(const [id,a,h,extra,name] of jobs){const png=await page.evaluate(([id,a,h,e])=>snap(id,a,h,e||{}),[id,a,h,extra]);fs.writeFileSync(path.join(out,(name||`${id}-${a}`)+'.png'),Buffer.from(png,'base64'));}
await browser.close();console.log('ok',Object.keys(looks));
