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




vm.number('musicMode').value=1;
for(const skin of [0,1]) {
 vm.number('skinTone').value=skin;for(let f=0;f<60;f++){sm.advanceAndApply(1/60);art.advance(1/60);}
 draws.length=0;art.draw(renderer);const visible=draws.filter(d=>d.alpha>.99).map(d=>d.name);const mic=visible.findIndex(n=>n.includes('Handheld Microphone - Details'));const hand=visible.findIndex(n=>/Hand_L|f.?hand/i.test(n));
 assert.ok(mic>=0&&hand>mic,`skin ${skin}: microphone must draw before hand: ${visible}`);console.log(`PASS skin ${skin}: microphone ${mic} draws behind hand ${hand}`);
}
