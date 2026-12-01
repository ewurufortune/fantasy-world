import fs from 'node:fs';import assert from 'node:assert/strict';
import {Path2D,DOMMatrix} from '@napi-rs/canvas';import Rive from '@rive-app/canvas-advanced';import {defaultAppearance,playAction} from '../src/character.mjs';
globalThis.Path2D=Path2D;globalThis.DOMMatrix=DOMMatrix;globalThis.document={createElement:()=>({getContext:()=>null})};globalThis.requestAnimationFrame=()=>0;
const r=await Rive({wasmBinary:fs.readFileSync(new URL('../node_modules/@rive-app/canvas-advanced/rive.wasm',import.meta.url))});
const RI=r.RenderImage.extend('SeatImage',{__construct:function(name){this.__parent.__construct.call(this);this.label=name;this.size(100,100)},decode(){}});const loader=new r.CustomFileAssetLoader({loadContents(asset){if(asset.isImage)asset.setRenderImage(new RI(asset.name));return true;}});
const file=await r.load(fs.readFileSync(new URL('../assets/character/episodes.riv',import.meta.url)),loader,false);const art=file.defaultArtboard(),vm=file.defaultArtboardViewModel(art).defaultInstance();const sm=new r.StateMachineInstance(art.stateMachineByIndex(0),art);sm.bindViewModelInstance(vm);for(const[k,v]of Object.entries(defaultAppearance))vm.number(k).value=v;
let lower=[],upper=[];
const RR=r.Renderer.extend('SeatRenderer',{save(){},restore(){},transform(){},modulateOpacity(){},_drawPath(){},_clipPath(){},_getMatrix(){},_drawRiveImage(){},_drawImageMesh(img,blend,alpha,vertices,count){if(alpha<.01)return;const data=[img.label,...Array.from(r.HEAPF32.subarray(vertices/4,vertices/4+count)).map(v=>Math.round(v*10)/10)];if(/Thigh|Shin|Feet|Foot|Pelvis/i.test(img.label))lower.push(data);if(/Arm|Hand|Shoulder|Torso|Head/i.test(img.label))upper.push(data);}});const renderer=new RR();
function step(n){for(let i=0;i<n;i++){sm.advanceAndApply(1/60);art.advance(1/60)}}
function draw(){lower=[];upper=[];art.draw(renderer);return [JSON.stringify(lower),JSON.stringify(upper)]}
function act(id){playAction({setNumber:(k,v)=>vm.number(k).value=v,fireTrigger:k=>vm.trigger(k).trigger()},id)}
vm.number('postureMode').value=1;act(1);step(120);const baseline=draw()[0];assert(lower.length>2,'lower body renders');
for(const id of [1,2,4,5,6,7,8,9,10,11,12,13,14,16,17,18,19,21,22,23,24,25,26,40,41,42,43,44,46,47]){
 act(id);step(30);const poses=new Set();for(let f=0;f<90;f++){step(1);const[l,u]=draw();assert.equal(l,baseline,`lower body stays seated during gesture ${id}`);poses.add(u)}
 if(![1,2,19,25,26].includes(id))assert(poses.size>1,`upper body moves during ${id}`);
}
vm.number('talkMode').value=1;step(120);assert.equal(draw()[0],baseline,'talking preserves seat');vm.number('postureMode').value=0;act(29);step(45);const a=draw()[0];step(15);assert.notEqual(draw()[0],a,'walking moves legs after releasing seated posture');
console.log('PASS: 30 seated gestures keep lower body fixed; upper-body motion, independent talking and standing locomotion work');
