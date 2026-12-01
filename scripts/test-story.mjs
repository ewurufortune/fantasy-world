import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Path2D, DOMMatrix} from '@napi-rs/canvas';
import Rive from '@rive-app/canvas-advanced';
import {generateStoryCast} from '../src/story-cast.mjs';
import {chapterOneLines} from '../src/story.ts';
import {playAction} from '../src/character.mjs';
globalThis.Path2D=Path2D; globalThis.DOMMatrix=DOMMatrix;
globalThis.document={createElement:()=>({getContext:()=>null})};
globalThis.requestAnimationFrame=()=>0;
const r=await Rive({wasmBinary:fs.readFileSync(new URL('../node_modules/@rive-app/canvas-advanced/rive.wasm',import.meta.url))});
const bytes=fs.readFileSync(process.env.RIVE_FILE || new URL('../assets/character/episodes.riv',import.meta.url));
const Image=r.RenderImage.extend('StoryTestImage',{__construct:function(name){this.__parent.__construct.call(this);this.label=name;this.size(100,100)},decode(){}});
const loader=new r.CustomFileAssetLoader({loadContents(asset){if(asset.isImage)asset.setRenderImage(new Image(asset.name));return true;}});
let seed=1024;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const cast=generateStoryCast(random);
async function actor(appearance) {
  const file=await r.load(bytes,loader,false), art=file.defaultArtboard();
  const vm=file.defaultArtboardViewModel(art).defaultInstance();
  const sm=new r.StateMachineInstance(art.stateMachineByIndex(0),art);sm.bindViewModelInstance(vm);
  for(const [name,value] of Object.entries(appearance))vm.number(name).value=value;
  const visible=[];
  const Renderer=r.Renderer.extend('StoryRenderer'+appearance.bodyType,{save(){},restore(){},transform(){},modulateOpacity(){},_drawPath(){},_clipPath(){},_getMatrix(){},_drawRiveImage(image,blend,alpha){if(alpha>.01)visible.push(image.label);},_drawImageMesh(image,blend,alpha){if(alpha>.01)visible.push(image.label);}});
  return {file,art,vm,sm,appearance,visible,renderer:new Renderer(),current:''};
}
const actors={left:await actor(cast.maya),right:await actor(cast.jordan)};
const expected={1:'Listening Idle',4:'Small Shrug',5:'Large Shrug',6:'Point at Person',7:'Point toward Object',8:'Dismissive Wave',10:'Laugh Chuckle',22:'Whisper Lean',23:'Suspicious Look Around'};
for(const [index,line] of chapterOneLines.entries()) {
  assert.ok(expected[line.action],`line ${index+1} uses a supported gesture`);
  for(const [side,a] of Object.entries(actors))playAction({setNumber:(n,v)=>{a.vm.number(n).value=v},fireTrigger:n=>a.vm.trigger(n).trigger()},side===line.focus?line.action:1);
  for(let frame=0;frame<120;frame++)for(const a of Object.values(actors)) {
    a.sm.advanceAndApply(1/60);a.art.advance(1/60);
    for(let n=0;n<a.sm.stateChangedCount();n++){const name=a.sm.stateChangedNameByIndex(n);if(name.startsWith('Story - '))a.current=name;}
  }
  for(const [side,a] of Object.entries(actors)) {
    assert.ok(a.current.includes(expected[side===line.focus?line.action:1]),`line ${index+1}: ${side} entered ${a.current}`);
    for(const [name,value] of Object.entries(a.appearance))assert.equal(a.vm.number(name).value,value,`${name} remains consistent through dialogue`);
    a.visible.length=0;a.art.draw(a.renderer);assert.ok(a.visible.length>10,'actor renders its body and outfit');
  }
}
assert.equal(actors.left.vm.number('bodyType').value,1);assert.equal(actors.right.vm.number('bodyType').value,0);
console.log(`PASS ${chapterOneLines.length} story lines: generated cast renders, speaking/listening states play, appearances remain stable`);
