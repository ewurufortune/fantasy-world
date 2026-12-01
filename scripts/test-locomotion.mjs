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
const draws=[]; let transforms=[];
const RR=r.Renderer.extend('AuditRenderer',{save(){},restore(){},transform(...args){},modulateOpacity(){},_drawPath(){},_clipPath(){},_getMatrix(){},_drawRiveImage(img,blend,alpha){draws.push({name:img.label,alpha});},_drawImageMesh(img,blend,alpha,vertices,count){draws.push({name:img.label,alpha});if(alpha>.01 && /Thigh|Shin|Feet|Leg|Foot/i.test(img.label))transforms.push([img.label,...Array.from(r.HEAPF32.subarray(vertices/4,vertices/4+count)).map(v=>Math.round(v*100)/100)]);}});
const renderer=new RR();
function visible(values){for(const [key,value] of Object.entries(values))vm.number(key).value=value;sm.advanceAndApply(1/60);art.advance(1/60);draws.length=0;art.draw(renderer);return draws.filter(d=>d.alpha>.01);}


for (const [id,name] of [[29,'walking'],[30,'running']]) {
 vm.number('storyAction').value=id;vm.trigger('playStoryAction').trigger();const states=new Set(),signatures=new Set();
 for(let frame=0;frame<120;frame++) {
  sm.advanceAndApply(1/60);art.advance(1/60);
  for(let i=0;i<sm.stateChangedCount();i++)states.add(sm.stateChangedNameByIndex(i));
  transforms=[];art.draw(renderer);if(frame>20)signatures.add(JSON.stringify(transforms));
 }
 assert.ok([...states].some(s=>s.toLowerCase().includes(name)),`${name} must be entered, got ${[...states]}`);
 assert.ok(signatures.size>10,`${name} must visibly change rendered transforms, got ${signatures.size}`);
 console.log(`PASS ${name}: entered state and ${signatures.size} distinct rendered poses`);
}
vm.number('storyAction').value=0;vm.trigger('playStoryAction').trigger();let resetSeen=false;
for(let f=0;f<60;f++){sm.advanceAndApply(1/60);art.advance(1/60);for(let i=0;i<sm.stateChangedCount();i++)if(sm.stateChangedNameByIndex(i).includes('Reset'))resetSeen=true;}
assert.ok(resetSeen,'Reset must exit the running state');console.log('PASS Reset exits running');
