import fs from 'node:fs';
import assert from 'node:assert/strict';
import Rive from '@rive-app/canvas-advanced';
import controls from '../src/controls.json' with {type:'json'};
import {ARTBOARD,STATE_MACHINE,ACTION_FINISHED_EVENT,actions,storyActionSeconds} from '../src/character.mjs';
globalThis.document={createElement:()=>({getContext:()=>null})};
globalThis.requestAnimationFrame=()=>0;
const r=await Rive({wasmBinary:fs.readFileSync(new URL('../node_modules/@rive-app/canvas-advanced/rive.wasm',import.meta.url))});
const loader=new r.CustomFileAssetLoader({loadContents:()=>true});
const file=await r.load(fs.readFileSync(new URL('../assets/character/episodes.riv',import.meta.url)),loader,false);
const artboard=file.defaultArtboard();assert.equal(artboard.name,ARTBOARD);
const model=file.defaultArtboardViewModel(artboard), instance=model.defaultInstance(), other=model.defaultInstance();
// Exports may include internal properties such as postureMode in addition to editor controls.
assert.ok(instance.number('storyAction'));
assert.ok(instance.number('postureMode'));
assert.ok(instance.trigger('playStoryAction'));
const machine=new r.StateMachineInstance(artboard.stateMachineByName(STATE_MACHINE),artboard);machine.bindViewModelInstance(instance);
let combinations=0;
for(const control of controls){const property=instance.number(control.name);assert.ok(property,control.name);for(const option of control.options){property.value=option.value;machine.advanceAndApply(1/60);artboard.advance(1/60);assert.equal(property.value,option.value);combinations++;}property.value=control.default;}
const old=other.number('bodyType').value;instance.number('bodyType').value=old===0?1:0;assert.equal(other.number('bodyType').value,old,'characters must have independent Data');
assert.ok(instance.trigger('playStoryAction'));
for(let id=0;id<actions.length;id++){instance.number('storyAction').value=id;instance.trigger('playStoryAction').trigger();machine.advanceAndApply(1/60);artboard.advance(1/60);}
assert.equal(storyActionSeconds.length,actions.length,'every action has a length');
// Generated moves (scripts/rive-moves) report actionFinished when they play to the end; the looping ones never do.
for(let id=38;id<actions.length;id++){
 for(let i=0;i<20;i++)machine.advanceAndApply(1/60);
 instance.number('storyAction').value=id;instance.trigger('playStoryAction').trigger();
 const loops=storyActionSeconds[id]===null;
 let t=0,finished=null;machine.advanceAndApply(0);
 while(t<(loops?4:storyActionSeconds[id]+1)&&finished===null){machine.advanceAndApply(1/60);t+=1/60;for(let i=0;i<machine.reportedEventCount();i++)if(machine.reportedEventAt(i).name===ACTION_FINISHED_EVENT)finished=t;}
 if(loops)assert.equal(finished,null,`${actions[id]} loops, so it never reports finishing`);
 else assert.ok(finished!==null&&Math.abs(finished-storyActionSeconds[id])<0.1,`${actions[id]} finishes after ${storyActionSeconds[id]} s (got ${finished})`);
}
console.log(`PASS: ${model.getProperties().length} Data properties, ${combinations} selectable values, ${actions.length} action commands, independent character instances. This headless check does not verify image rendering.`);
machine.delete();artboard.delete();file.delete();
