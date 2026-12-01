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
const file=await r.load(fs.readFileSync(process.env.RIVE_FILE || new URL('../assets/character/episodes.riv',import.meta.url)),loader,false);
const art=file.defaultArtboard(),vm=file.defaultArtboardViewModel(art).defaultInstance();
const sm=new r.StateMachineInstance(art.stateMachineByIndex(0),art);sm.bindViewModelInstance(vm);
for(const [key,value] of Object.entries(defaultAppearance)){assert.ok(vm.number(key),`Missing control: ${key}`);vm.number(key).value=value;}
const draws=[]; let transforms=[];
const RR=r.Renderer.extend('AuditRenderer',{save(){},restore(){},transform(...args){},modulateOpacity(){},_drawPath(){},_clipPath(){},_getMatrix(){},_drawRiveImage(img,blend,alpha){draws.push({name:img.label,alpha});},_drawImageMesh(img,blend,alpha,vertices,count){draws.push({name:img.label,alpha});if(alpha>.01 && /Thigh|Shin|Feet|Leg|Foot/i.test(img.label))transforms.push([img.label,...Array.from(r.HEAPF32.subarray(vertices/4,vertices/4+count)).map(v=>Math.round(v*100)/100)]);}});
const renderer=new RR();
function visible(values){for(const [key,value] of Object.entries(values))vm.number(key).value=value;sm.advanceAndApply(1/60);art.advance(1/60);draws.length=0;art.draw(renderer);return draws.filter(d=>d.alpha>.01);}




for(const [k,v] of Object.entries({shirtStyle:2,shirtVariant:1,vestStyle:8,outerwearVariant:1,frontSleeveStyle:1,backSleeveStyle:1,frontShoulderSleeveVariant:1,backShoulderSleeveVariant:1,frontFullSleeveVariant:1,backFullSleeveVariant:1}))vm.number(k).value=v;

for(const skin of [0,1])for(const mode of [4,8,6,7]) {
 vm.number('skinTone').value=skin;vm.number('musicMode').value=mode;
 for(let f=0;f<60;f++){sm.advanceAndApply(1/60);art.advance(1/60);}draws.length=0;art.draw(renderer);const names=draws.filter(d=>d.alpha>.99).map(d=>d.name);
 const prop=names.findIndex(n=>n.includes({4:'DJ Booth',8:'Keyboard',6:'Electric Guitar',7:'Acoustic Guitar'}[mode]));assert.ok(prop>=0,'instrument renders');
 const hands=names.map((n,i)=>/^(Hand_[LR]|[fb]_Hand)/i.test(n)?i:-1).filter(i=>i>=0);assert.equal(hands.length,2);assert.ok(hands.every(i=>i>prop),`palms above ${mode}: ${names}`);
 if([4,8].includes(mode)){const arms=names.map((n,i)=>/^(Arm_|Shoulder_|[fb]_(Arm|Shoulder)|(?:Front|Back) Arm - Sleeves)/i.test(n)?i:-1).filter(i=>i>=0);assert.ok(arms.every(i=>i<prop),`only palms above ${mode}: ${names}`);}
 else {const shoulder=names.findIndex(n=>/^(Shoulder_R|b_Shoulder)/i.test(n));const fabrics=names.map((n,i)=>n.startsWith('Back Arm - Sleeves - Shoulder')?i:-1).filter(i=>i>=0);assert.ok(shoulder>=0&&shoulder<prop&&fabrics.every(i=>i<prop),`back shoulder below ${mode}: ${names}`);const forearm=names.findIndex(n=>/^(Arm_R|b_Arm)/i.test(n));assert.ok(forearm>prop,`back forearm above guitar ${mode}: ${names}`);}
 console.log(`PASS skin=${skin} music=${mode}: requested layering`);
}
for(const mode of [1,2,4,8])for(const talk of [0,1,0]){
 vm.number('musicMode').value=mode;vm.number('talkMode').value=talk;const signatures=new Set();
 for(let f=0;f<180;f++){sm.advanceAndApply(1/60);art.advance(1/60);if(f>60){draws.length=0;art.draw(renderer);const face=draws.filter(d=>d.alpha>.99&&/^[ml]\d+$/.test(d.name)).map(d=>d.name).sort();assert.equal(face.length,2);assert.equal(face[0].slice(1),face[1].slice(1));signatures.add(JSON.stringify(face));}}
 assert.ok(talk?signatures.size>4:signatures.size===1,`mode ${mode} talk ${talk}: ${signatures.size} mouth/lip pairs`);console.log(`PASS music=${mode}, independent talk=${talk}`);
}
