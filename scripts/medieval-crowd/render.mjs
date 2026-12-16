// Renders Fantasy World's crowd from the game's own Rive character (assets/character/episodes.riv), every figure a
// look from the cast (strategy/assets/circle-appearances.json) dressed by medievalLook, in a story action's pose. The
// colour renders go to scripts/medieval-crowd/.cache with figures.json; pack.py turns them into black silhouettes.
//
//   npm i --prefix /tmp/rv @rive-app/canvas-advanced@2.42.0   (newer runtimes draw this file as a blank placeholder)
//   RIVE_ADVANCED=/tmp/rv/node_modules/@rive-app/canvas-advanced node scripts/medieval-crowd/render.mjs
//   python3 scripts/medieval-crowd/pack.py
import {createRequire} from 'node:module';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {toRiveAppearance,defaultAppearance} from '../../src/character.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),repo=path.resolve(here,'../..');
const require=createRequire(path.join(repo,'package.json'));const {chromium}=require('playwright');
const RV=process.env.RIVE_ADVANCED||path.join(repo,'node_modules/@rive-app/canvas-advanced');
const CACHE=path.join(here,'.cache');fs.mkdirSync(CACHE,{recursive:true});
const cast=Object.values(JSON.parse(fs.readFileSync(path.join(repo,'strategy/assets/circle-appearances.json'))));

let seed=20261216;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;const pick=a=>a[Math.floor(rnd()*a.length)];
// Garb values (src/controls.json): 1-17 cloth, coats, cloaks and robes; 18-20 armour garments.
const COMMON=[1,1,4,4,5,6,7,7,8,10,12,13,15,16,16,17],GOWNS=[3,9,9,10,11,14],FINE=[2,3,10,13,14,15],ARMOUR=[18,19,20,16,6];
// Poses: [story action, seconds in]. 'raise' is the sheet's 'film' pose: a hand held up or pointing (some with a banner or torch).
const POSES={
 stand:[[0,.5],[1,1],[39,.5],[40,.6],[0,.5],[38,.5]],
 clap:[[16,.3],[16,.6]],
 cheer:[[58,.2],[58,.5],[44,.6],[34,.5]],
 film:[[14,.8],[7,.8],[14,.5],[6,.8]],
 dance:[[34,.3],[34,.8],[14,.5],[44,.4],[33,.5],[35,.5]],
};
// How many of each go on the arrival sheet, and the room silhouettes (props.ts) by name.
const COUNTS={stand:28,clap:10,cheer:24,film:14,dance:20};
const ROOM={'stand-0':['stand',0],'stand-1':['stand',1],'stand-2':['stand',3],'stand-3':['stand',2],'stand-4':['stand',1],
 'clap-0':['clap',0],'clap-1':['clap',1],'film-0':['film',1],'film-1':['film',0],'cheer-0':['cheer',0],'cheer-1':['cheer',2]};

function look(pose,i,room){
 const a={...pick(cast)};const female=a.bodyType===1;
 const role=room?'plain':pose==='stand'&&rnd()<.4?'guard':rnd()<.14?'knight':'plain';
 let garb=female&&rnd()<.6?pick(GOWNS):rnd()<.25?pick(FINE):pick(COMMON);
 const raw={bodyWidth:Math.round(84+rnd()*40)};
 if(role==='guard'){garb=pick(ARMOUR);raw.bodyWidth=Math.round(100+rnd()*25);}
 Object.assign(a,{garb,garbBoots:1+Math.floor(rnd()*3),armourStyle:0,armourHelmet:0});
 if(role==='knight'||(role==='guard'&&rnd()<.45)){a.armourStyle=1+Math.floor(rnd()*2);a.armourHelmet=rnd()<.7?1:0;}
 // A hood up (pack.py draws it over the head) on some cloaked or plain folk who aren't helmeted.
 const hood=!a.armourHelmet&&['stand','clap','film'].includes(pose)&&rnd()<.3;
 // What they hold: guards a spear (or the rig's sword), raised hands a banner or torch, some cheering fists a banner.
 let prop=null;
 if(!room){
  if(role==='guard')prop=rnd()<.75?'spear':'sword';
  else if(pose==='film')prop=pick(['banner','banner','torch',null]);
  else if(pose==='cheer'&&rnd()<.4)prop=pick(['banner','torch']);
  else if(pose==='stand'&&rnd()<.12)prop='staff';
 }
 if(prop==='sword')raw.heldWeapon=2;
 return {a,raw,prop,hood,height:+(0.92+rnd()*.14).toFixed(3),female};
}
const figures=[];
for(const [pose,n] of Object.entries(COUNTS))for(let i=0;i<n;i++){
 const [action,time]=POSES[pose][i%POSES[pose].length];const l=look(pose,i,false);
 // Props that sit at the hand: guards stand still, raised-hand props go on the actions with a hand up.
 if(['spear','staff','sword'].includes(l.prop)){figures.push({pose,action:0,time:.5,...l});continue;}
 if(l.prop&&pose==='cheer'&&action!==58)l.prop=null;
 if(l.prop&&pose==='film'&&action!==14)l.prop=null;
 figures.push({pose,action,time,...l});
}
for(const [name,[pose,k]] of Object.entries(ROOM)){const [action,time]=POSES[pose][k];figures.push({room:name,pose,action,time,...look(pose,0,true),hood:false});}
// One probe per pose with bare hands, to find where the hands are.
const probes=[...new Set(figures.map(f=>f.action+':'+f.time))].map(k=>{const [action,time]=k.split(':').map(Number);return {probe:true,action,time,a:{...defaultAppearance,garb:1,garbBoots:1},raw:{bodyWidth:100}};});

const files={'/page.html':path.join(here,'page.html'),'/canvas_advanced.mjs':path.join(RV,'canvas_advanced.mjs'),'/adv.wasm':path.join(RV,'rive.wasm'),'/episodes.riv':path.join(repo,'assets/character/episodes.riv')};
const srv=http.createServer((q,s)=>{const f=files[q.url.split('?')[0]];if(!f){s.statusCode=404;return s.end();}
 s.setHeader('Content-Type',{'.html':'text/html','.mjs':'text/javascript','.wasm':'application/wasm'}[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(s);});
await new Promise(r=>srv.listen(0,r));
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1300,height:1300}});
p.on('pageerror',e=>console.error('page error:',e.message));
await p.goto(`http://localhost:${srv.address().port}/page.html`);await p.waitForFunction('window.ready',null,{timeout:120000});
const all=[...probes,...figures];
for(const [i,f] of all.entries()){
 f.file=f.probe?`probe-${f.action}-${f.time}.png`:`fig-${i}.png`;
 const appearance={...toRiveAppearance({...defaultAppearance,...f.a}),...f.raw};
 await p.evaluate(x=>window.figure(x),{appearance,action:f.action,time:f.time,w:1200,h:1248});await p.waitForTimeout(30);
 fs.writeFileSync(path.join(CACHE,f.file),await p.locator('#fig').screenshot({omitBackground:true}));
 delete f.a;
}
fs.writeFileSync(path.join(CACHE,'figures.json'),JSON.stringify(all,null,1));
await b.close();srv.close();console.log('rendered',all.length);
