// Offline composition of the game's authored seats, assets and real Rive actors.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
import {questSceneLayout,questSceneAssets} from '../../src/story-mode/scene-layout.mjs';
import {standingSceneDrawOrder} from '../../src/studio-movement.mjs';
process.chdir(path.resolve(import.meta.dirname,'../..'));
const load=async(file)=>import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(fs.readFileSync(file,'utf8').replace(/require\("\.\.\/(.*?)"\)/g,(_,p)=>JSON.stringify(p)),{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
const {locationAssets}=await load('src/location-assets.ts'),{locationLayouts}=await load('src/location-layouts.ts');
const looks=JSON.parse(fs.readFileSync('strategy/assets/circle-appearances.json'));
const you=JSON.parse(fs.readFileSync('scripts/video/trailer-looks.json')).you;
const make=await characterFactory();
const actors=[make(you),make(looks.circle_social_jordynwoods),make(looks.circle_social_normani)];
const out=path.resolve('output/story-mode/next-three-staging');fs.mkdirSync(out,{recursive:true});
for(const location of ['cafe','rehearsal','street']){
 const setup=location==='cafe'?undefined:'quest-standing';
 const layout=questSceneLayout(locationLayouts[location],setup,3),assets=questSceneAssets(locationAssets[location],location,setup,3);
 const images=new Map(await Promise.all(assets.map(async a=>[a.name,await loadImage(a.source)])));
 const order=standingSceneDrawOrder(layout.order,assets,layout.seats);
 const cv=createCanvas(1920,1080),ctx=cv.getContext('2d');
 for(let frame=0;frame<24;frame++){
  ctx.clearRect(0,0,1920,1080);
  for(const name of ['Wall','Floor',...order]){
   const i=layout.seats.findIndex(s=>'@'+s.cast===name);
   if(i>=0)actors[i].draw(ctx,{...layout.seats[i],action:i===2?11:1,talking:i===2,eyebrows:i===2?3:1});
   else{const a=assets.find(a=>a.name===name);if(a)ctx.drawImage(images.get(name),a.x,a.y,a.width,a.height);}
  }
 }
 fs.writeFileSync(path.join(out,location+'.png'),cv.toBuffer('image/png'));
}
console.log(out);
