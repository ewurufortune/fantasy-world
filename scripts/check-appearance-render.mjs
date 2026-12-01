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
const brown=visible({skinTone:1});
for(const side of ['b','f'])for(const part of ['Thigh','Shin','Feet'])assert.ok(brown.some(d=>d.name===`${side}_${part} - Brown` && d.alpha===1),`${side} ${part} must draw`);
for(const shoe of [0,1,2]){const actual=visible({frontShoe:shoe,backShoe:shoe}).filter(d=>/canvas|formal/i.test(d.name));assert.equal(actual.length,shoe===0?0:2);if(shoe)assert.ok(actual.every(d=>d.name.includes(shoe===1?'formal':'canvas') && d.alpha===1));}
const female=visible({bodyType:1,femaleShirtStyle:1,femaleShirtVariant:1});
assert.ok(female.some(d=>d.name==='Torso Female - Brown' && d.alpha===1));
assert.ok(female.some(d=>d.name==='Female Shirt 01 - suit fabric black' && d.alpha===1));
console.log('PASS: six brown leg images, both formal/canvas shoes, female torso and top issue fully opaque draw calls. Placeholder images used; this is not a visual screenshot check.');

const accessories=visible({headwear:2,glasses:1});
const glassesIndex=accessories.findIndex(d=>d.name==='Headwear and Footwear - Variant 01');
const hatIndex=accessories.findIndex(d=>d.name==='Headwear and Footwear - Variant 04');
assert.ok(glassesIndex>=0 && hatIndex>glassesIndex,'glasses and hat must both draw, hat above glasses');
console.log('PASS: independent glasses and hat draw together in the expected order.');

// Check the actual rig's drawn images, not just equal appearance numbers.
const {toRiveAppearance}=await import('../src/character.mjs');
for(const fabric of [2,4,8,10]){
 const a={...defaultAppearance,shirtStyle:1,shirtVariant:fabric,frontSleeveStyle:1,backSleeveStyle:1};
 for(const side of ['front','back'])for(const cut of ['Shoulder','Full'])a[side+cut+'SleeveVariant']=fabric;
 const images=visible(toRiveAppearance(a));
 const suffix='Variant '+String(fabric).padStart(2,'0');
 assert.ok(images.some(d=>d.name==='Shirts - Tucked - '+suffix));
 const sleeves=images.filter(d=>/Sleeves - (Shoulder|Full Arm) Sleeves/.test(d.name));
 assert.equal(sleeves.length,4);
 assert.ok(sleeves.every(d=>d.name.endsWith(suffix)),`Fabric ${fabric} must use matching rendered sleeves`);
}
console.log('PASS: shared appearance adapter selects matching torso and sleeve images in the rig.');
