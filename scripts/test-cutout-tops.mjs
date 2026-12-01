import fs from 'node:fs';
import {Path2D,DOMMatrix} from '@napi-rs/canvas';
globalThis.Path2D=Path2D;globalThis.DOMMatrix=DOMMatrix;
import assert from 'node:assert/strict';
import Rive from '@rive-app/canvas-advanced';
import {defaultAppearance} from '../src/character.mjs';
globalThis.document={createElement:()=>({getContext:()=>null})};globalThis.requestAnimationFrame=()=>0;
const r=await Rive({wasmBinary:fs.readFileSync(new URL('../node_modules/@rive-app/canvas-advanced/rive.wasm',import.meta.url))});
const RI=r.RenderImage.extend('AuditImage',{__construct:function(name){this.__parent.__construct.call(this);this.label=name;this.size(100,100)},decode(){}});
const loader=new r.CustomFileAssetLoader({loadContents(asset){if(asset.isImage)asset.setRenderImage(new RI(asset.name));return true;}});
const file=await r.load(fs.readFileSync(new URL('../assets/character/episodes.riv',import.meta.url)),loader,false);
const art=file.defaultArtboard(),vm=file.defaultArtboardViewModel(art).defaultInstance();
const sm=new r.StateMachineInstance(art.stateMachineByIndex(0),art);sm.bindViewModelInstance(vm);
for(const [key,value] of Object.entries(defaultAppearance))vm.number(key).value=value;
const draws=[];
const RR=r.Renderer.extend('AuditRenderer',{save(){},restore(){},transform(){},modulateOpacity(){},_drawPath(){},_clipPath(){},_getMatrix(){},_drawRiveImage(img,blend,alpha){draws.push({name:img.label,alpha});},_drawImageMesh(img,blend,alpha){draws.push({name:img.label,alpha});}});
const renderer=new RR();
function visible(values){for(const [key,value] of Object.entries(values))vm.number(key).value=value;sm.advanceAndApply(1/60);art.advance(1/60);draws.length=0;art.draw(renderer);return draws.filter(d=>d.alpha>.01);}

const styles=['Cowl','Strapless','Surplice','Square','Spaghetti Strap','Sweetheart'];
const textures=['suit fabric black','suit fabric blue','suit fabric deep plum','suit fabric beige','suit fabric grey','Black Leather','red leather','Blue Velvet','red velvet','Copy of Background Merged','Background Merged','chrome 2','chrome 1','jeans'];
for(let i=0;i<6;i++)for(let variant=1;variant<=14;variant++){
 const actual=visible({bodyType:1,shirtStyle:0,vestStyle:0,femaleShirtStyle:16+i,femaleShirtVariant:variant}).filter(d=>d.name.includes('Cutout'));
 assert.equal(actual.length,1,`Style ${16+i}, texture ${variant}: exactly one cutout must draw`);
 assert.equal(actual[0].name,`Baked ${styles[i]} Cutout - ${textures[variant-1]}`);assert.equal(actual[0].alpha,1);
}
for(let style=1;style<=15;style++)assert.equal(visible({femaleShirtStyle:style}).filter(d=>d.name.includes('Cutout')).length,0);
assert.equal(visible({bodyType:0,femaleShirtStyle:16}).filter(d=>d.name.includes('Cutout')).length,0);
console.log('PASS: all 84 cutout combinations draw the correct asset at full opacity; cutouts stay hidden for old styles and male bodies. Placeholder render images used.');
sm.delete();art.delete();file.delete();
