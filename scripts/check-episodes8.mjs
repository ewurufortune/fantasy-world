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

function reset(){for(const [key,value] of Object.entries(defaultAppearance))vm.number(key).value=value;}
const textures=['suit fabric black','suit fabric blue','suit fabric deep plum','suit fabric beige','suit fabric grey','Black Leather','red leather','Blue Velvet','red velvet','Copy of Background Merged','Background Merged','chrome 2','chrome 1','jeans'];
for(const [style,value] of [['Varsity',8],['Blazer',9]])for(let texture=1;texture<=14;texture++){
 reset();const names=visible({shirtStyle:10,shirtVariant:1,vestStyle:value,outerwearVariant:texture}).map(d=>d.name);
 assert.ok(names.includes(`Baked ${style} - ${textures[texture-1]}`),`${style} texture ${texture}`);
 assert.ok(names.includes('Baked Button-down - suit fabric black'),'shirt texture must remain independent');
 assert.equal(names.filter(n=>n.startsWith(`Baked ${style} - `)).length,1);
}
for(let texture=1;texture<=14;texture++){
 reset();const names=visible({shirtStyle:10,shirtVariant:texture}).map(d=>d.name);
 assert.ok(names.includes(`Baked Button-down - ${textures[texture-1]}`));
}
for(const [value,name] of [[1,'Police Vest'],[2,'Tactical Vest'],[4,'Jacket Colored - Existing Pink'],[5,'Jacket Colored - Navy'],[6,'Jacket Colored - Olive'],[7,'Jacket Colored - Cream']]){
 reset();assert.ok(visible({vestStyle:value}).some(d=>d.name===name),name);
}
console.log('PASS: all 28 outerwear fabrics, 14 button-down fabrics, both vests and four jacket colors render; shirt and outerwear textures are independent.');
