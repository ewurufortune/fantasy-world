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

const mapping={11:3,12:6,13:12,10:8,9:5,8:11,5:7,4:4,3:1,2:13,1:14,14:9,7:2,6:10};
for(const [front,old] of Object.entries(mapping)){
 const names=visible({backSleeveStyle:1,backShoulderSleeveVariant:Number(front)}).map(d=>d.name);
 assert.ok(names.includes(`Back Arm - Sleeves - Shoulder Sleeves - Variant ${String(old).padStart(2,'0')}`),`back texture ${front} must use previous asset ${old}`);
}
let names=visible({eyes:1,bodyType:0,shirtStyle:10,vestStyle:9,outerwearVariant:1}).map(d=>d.name);
assert.ok(names.indexOf('eyeball')>names.indexOf('Eyes'),'iris must draw above whites');
assert.ok(names.indexOf('Baked Blazer - suit fabric black')>names.indexOf('Baked Button-down - suit fabric black'),'blazer must draw above shirt');
console.log('PASS: iris above eye whites, blazer above button-down, and all 14 back shoulder selectors match the supplied mapping.');
