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



for (const [mode,id,name] of [[0,31,'Groove'],[0,32,'Step Touch'],[0,33,'Hip Sway'],[0,34,'Arm Wave'],[0,35,'Two Step'],[0,36,'Twerk'],[1,29,'Walking'],[1,30,'Running'],[2,0,'Stand Singing'],[4,0,'DJ Mixing'],[5,0,'Drumming'],[6,0,'Electric Guitar'],[7,0,'Acoustic Guitar'],[8,0,'Keyboard Playing']]) {
 vm.number('musicMode').value=mode;vm.number('storyAction').value=id;vm.trigger('playStoryAction').trigger();const states=new Set(),signatures=new Set();
 for(let frame=0;frame<180;frame++) {sm.advanceAndApply(1/60);art.advance(1/60);for(let i=0;i<sm.stateChangedCount();i++)states.add(sm.stateChangedNameByIndex(i));transforms=[];art.draw(renderer);if(frame>30)signatures.add(JSON.stringify(transforms));}
 assert.ok([...states].some(s=>s.toLowerCase().includes(name.toLowerCase())),`${name} entered: ${[...states]}`);
 if(id>=29)assert.ok(signatures.size>10,`${name}: ${signatures.size} moving leg poses`);
 if(mode===1&&id===29)assert.ok([...states].some(s=>s.includes('Handheld')),`handheld singing active alongside walking: ${[...states]}`);
 console.log(`PASS musicMode=${mode}, action=${id}: ${[...states]}, ${signatures.size} leg poses`);
}
vm.number('talkMode').value=1;vm.number('musicMode').value=1;vm.number('storyAction').value=29;vm.trigger('playStoryAction').trigger();const mouths=new Set();
for(let f=0;f<150;f++){sm.advanceAndApply(1/60);art.advance(1/60);draws.length=0;art.draw(renderer);if(f>30){const names=draws.filter(d=>d.alpha>.99&&/^(m\d|l\d|lip|mouth)/i.test(d.name)).map(d=>d.name);mouths.add(JSON.stringify(names));}}
assert.ok(mouths.size>=5,`singing must change visible mouth/lips: ${[...mouths]}`);console.log('PASS singing cycles',mouths.size,'visible mouth/lip combinations');for (const signature of mouths) { const names=JSON.parse(signature); assert.equal(names.length,2); assert.equal(names[0].slice(1),names[1].slice(1),'lip and mouth numbers match'); }
vm.number('talkMode').value=0;
for(const [mode,expected] of [[1,['Handheld Microphone - Silhouette','Handheld Microphone - Details']],[2,['Standing Microphone']],[3,['Headset Microphone']],[4,['DJ Booth']],[5,['Drum Kit','Drumstick']],[6,['Electric Guitar']],[7,['Acoustic Guitar']],[8,['Keyboard']]]) {
 vm.number('musicMode').value=mode;for(let f=0;f<60;f++){sm.advanceAndApply(1/60);art.advance(1/60);}draws.length=0;art.draw(renderer);const names=draws.filter(d=>d.alpha>.99).map(d=>d.name);for(const name of expected)assert.ok(names.some(n=>n.includes(name)),`mode ${mode} renders ${name}; visible: ${names.join(", ")}`);
 const music=names.filter(n=>n.startsWith('Music -'));assert.equal(music.length,mode===1?2:mode===5?3:1,`only selected music prop renders: ${music}`);
 console.log('PASS attached props',mode,music);
}
vm.number('musicMode').value=0;vm.number('frontShoe').value=4;vm.number('backShoe').value=4;
for(let color=1;color<=8;color++)for(const length of [0,1]){
 vm.number('shoeColor').value=color;vm.number('bootShinLength').value=length;for(let f=0;f<30;f++){sm.advanceAndApply(1/60);art.advance(1/60);}draws.length=0;art.draw(renderer);const shins=draws.filter(d=>d.alpha>.99&&/Boots.*Shin/.test(d.name));assert.equal(shins.length,2,`exactly two boot shins, color=${color}, length=${length}: ${JSON.stringify(shins)}`);assert.ok(shins.every(d=>d.name.includes(length?'Short Shin':'Shin Extension')));
}console.log('PASS both boot heights in all eight colors');
