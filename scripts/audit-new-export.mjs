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

for (const [label,values] of Object.entries({cowl:{bodyType:1,femaleShirtStyle:10,femaleShirtVariant:1},blazer:{bodyType:0,shirtStyle:9,shirtVariant:14},vest:{vestStyle:1},hair:{hairSet:1,maleHairStyle:1,hairColor:2},head:{headStyle:7},closed:{eyes:2}})) {
 const shown=visible(values); console.log(label,JSON.stringify(shown.map(x=>x.name)));
}
visible({eyes:1});
let openFrames=0,closedFrames=0;
for(let i=0;i<360;i++){
 const names=visible({}).map(d=>d.name);
 if(names.includes('Eyes Closed')) {closedFrames++;assert.ok(!names.includes('Eyes')&&!names.includes('eyeball'),'blink must hide open eyes and iris');}
 else if(names.includes('Eyes'))openFrames++;
}
assert.ok(openFrames>0&&closedFrames>0,'automatic blinking must alternate eye images');
for(const id of [11,18,0]){
 vm.number('storyAction').value=id;vm.trigger('playStoryAction').trigger();
 for(let i=0;i<35;i++)visible({});
 const brows=visible({}).filter(d=>/Brows/i.test(d.name));
 assert.equal(brows.length,1,'one brow image should be visible');
 console.log('Action',id,'brows',brows[0].name);
}
console.log('PASS: automatic blinking alternates open/closed eyes with iris hidden; gesture and reset brow selection stays exclusive.');
