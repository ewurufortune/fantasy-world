import {test} from 'node:test';
import assert from 'node:assert/strict';
import controls from '../src/controls.json' with {type:'json'};
import {defaultAppearance, validateAppearance, playAction, actions, toRiveAppearance} from '../src/character.mjs';
import {medievalLook} from '../src/medieval-look.mjs';
test('all appearance defaults are selectable',()=>{assert.equal(controls.length,68);validateAppearance(defaultAppearance);});
test('rejects legacy and invalid controls',()=>{assert.throws(()=>validateAppearance({Hair:1}));assert.throws(()=>validateAppearance({bodyType:99}));});
test('all actions select before firing, including repeated actions',()=>{const calls=[];const adapter={setNumber:(...args)=>calls.push(args),fireTrigger:name=>calls.push([name])};for(let i=0;i<actions.length;i++){playAction(adapter,i);assert.deepEqual(calls.splice(0),[['storyAction',i],['playStoryAction']]);}playAction(adapter,2);playAction(adapter,2);assert.equal(calls.length,4);assert.throws(()=>playAction(adapter,actions.length));});

import {editorControls,changeAppearance} from '../src/editor-controls.mjs';
test('hair selection activates the chosen set and hides the other',()=>{
 let a=changeAppearance(defaultAppearance,'femaleHairStyle',3);
 assert.equal(a.hairSet,2);assert.equal(a.maleHairStyle,0);
 a=changeAppearance(a,'maleHairStyle',4);assert.equal(a.hairSet,1);assert.equal(a.femaleHairStyle,0);
 a=changeAppearance(a,'maleHairStyle',0);assert.equal(a.hairSet,0);
 assert.ok(!editorControls(a,'Hair & details').some(c=>c.name==='hairSet'));
});
test('one shoe selector changes both feet and includes canvas',()=>{
 const a=changeAppearance(defaultAppearance,'shoes',2);validateAppearance(a);
 assert.equal(a.frontShoe,2);assert.equal(a.backShoe,2);
 assert.equal(editorControls(a,'Legs & shoes').filter(c=>/shoe/i.test(c.name)).length,1);
});
test('only the selected shoulder, arm, thigh and shin textures are exposed',()=>{
 const a={...defaultAppearance,frontSleeveStyle:2,frontFullSleeveVariant:1,frontThighStyle:2,frontShinStyle:2};
 assert.deepEqual(editorControls(a,'Sleeves').map(c=>c.name),['frontSleeveStyle','frontShortSleeveVariant','frontArmStyle','frontFullSleeveVariant']);
 const legs=editorControls(a,'Legs & shoes').map(c=>c.name);
 assert.ok(legs.includes('frontThighShortsVariant'));assert.ok(!legs.includes('frontThighPantsVariant'));
 assert.ok(legs.includes('frontShinPants2Variant'));assert.ok(!legs.includes('frontShinPantsVariant'));
});

test('pelvis has its own section and does not change thigh selections',()=>{
 const a=changeAppearance(defaultAppearance,'waistClothingVariant',3);
 assert.deepEqual(editorControls(a,'Pelvis').map(c=>c.name),['waistClothingVariant']);
 assert.equal(a.frontThighStyle,defaultAppearance.frontThighStyle);
 assert.equal(a.backThighStyle,defaultAppearance.backThighStyle);
 assert.ok(!editorControls(a,'Legs & shoes').some(c=>c.name==='waistClothingVariant'));
});

import {copyLimbToOther} from '../src/editor-controls.mjs';
test('copy each limb in either direction without changing other selections',()=>{
 for(const side of ['front','back']) for(const kind of ['SleeveStyle','ArmStyle','ThighStyle','ShinStyle']) {
  const other=side==='front'?'back':'front';
  const a={...defaultAppearance,[side+'SleeveStyle']:3,[side+'ShoulderSleeveVariant']:5,[side+'ShortSleeveVariant']:6,[side+'ExtendedSleeveVariant']:7,[side+'FullSleeveVariant']:8,[side+'ThighStyle']:2,[side+'ThighPantsVariant']:9,[side+'ThighShortsVariant']:10,[side+'ShinStyle']:2,[side+'ShinPantsVariant']:11,[side+'ShinPants2Variant']:12};
  const snapshot={...a};const result=copyLimbToOther(a,side+kind);validateAppearance(result);
  const visible=editorControls(a,kind.includes('Sleeve')||kind==='ArmStyle'?'Sleeves':'Legs & shoes',side);
  const prefix=kind==='SleeveStyle'?'Shoulder':kind.replace('Style','');
  for(const control of visible.filter(c=>c.label.startsWith(prefix))) {
   const target=control.name.replace(side,other).replace('ArmStyle','FullSleeveVariant');
   const source=control.name.replace('ArmStyle','FullSleeveVariant');
   assert.equal(result[target],a[source]);
  }
  for(const [key,value] of Object.entries(a)) if(!key.startsWith(other)) assert.equal(result[key],value);
  assert.deepEqual(a,snapshot);
 }
});

import {bodyParts,bodyPartLayout} from '../src/body-parts.mjs';
test('body part shortcuts target available controls on the correct limb side',()=>{
 for(const part of bodyParts){
  assert.ok(editorControls(defaultAppearance,part.tab,part.side??'front').some(c=>c.name===part.control),part.id);
  if(part.side && part.control!=='shoes') assert.ok(part.control.startsWith(part.side),part.id);
 }
 assert.equal(bodyParts.find(p=>p.id==='pelvis').tab,'Pelvis');
});
test('body part regions use the same contain-fit and letterboxing as the Rive preview',()=>{
 assert.deepEqual(bodyPartLayout(1200,1250,[600,250,100,200]),{left:600,top:250,width:100,height:200});
 assert.deepEqual(bodyPartLayout(600,1000,[600,250,100,200]),{left:300,top:312.5,width:50,height:100});
 assert.deepEqual(bodyPartLayout(1000,625,[600,250,100,200]),{left:500,top:125,width:50,height:100});
});

import {canPlayAction} from "../src/character.mjs";
test("handheld and headset allow locomotion while fixed equipment stays in place",()=>{for(const mode of [0,1,3]) for(const id of [29,30,31,35]) assert.ok(canPlayAction({musicMode:mode},id));for(const mode of [2,4,5,6,7,8]) {assert.ok(canPlayAction({musicMode:mode},0));for(const id of [29,30,31,35]) assert.equal(canPlayAction({musicMode:mode},id),false);}});


test('long sleeve pairs compose with reversal while both short cuts retain their matching', async()=>{
 const {toRiveAppearance,defaultAppearance}=await import('../src/character.mjs');
 for(let n=0;n<=14;n++){
  const input={...defaultAppearance};
  for(const side of ['front','back'])for(const cut of ['Shoulder','Short','Extended','Full'])input[side+cut+'SleeveVariant']=n;
  const before={...input};const output=toRiveAppearance(input);
  const pairs={14:13,12:2,11:7,10:5,9:1,8:9,7:10,6:3,5:6,4:11,3:4,2:8};
  for(const side of ['front','back']){
   for(const cut of ['Short','Extended'])assert.equal(output[side+cut+'SleeveVariant'],n?15-n:0);
   assert.equal(output[side+'ShoulderSleeveVariant'],n?15-(pairs[n]??n):0);
   // Fantasy World takes the full sleeves off with the rest of the modern clothes (src/medieval-look.mjs).
   assert.equal(output[side+'FullSleeveVariant'],0);
  }
  const medieval=medievalLook(input);
  for(const name of Object.keys(input).filter(name=>!name.endsWith('SleeveVariant')))assert.equal(output[name],medieval[name]);
  assert.deepEqual(input,before);
 }
});

 test('ski mask hides both hairstyles and prevents hair selection while worn',()=>{
 const masked=changeAppearance({...defaultAppearance,hairSet:1,maleHairStyle:6},'headwear',19);
 for(const a of [masked,changeAppearance(masked,'maleHairStyle',3),changeAppearance(masked,'femaleHairStyle',5)]){
 assert.equal(a.hairSet,0);assert.equal(a.maleHairStyle,0);assert.equal(a.femaleHairStyle,0);
 }
 });

 test('side fringe is selectable only for matching styles and legacy looks reset it',()=>{
 for(let style=14;style<=19;style++){
  const a=changeAppearance(defaultAppearance,'femaleHairStyle',style);
  assert.ok(editorControls(a,'Hair & details').some(c=>c.name==='sideFringe'));
  validateAppearance(changeAppearance(a,'sideFringe',1));
 }
 for(const a of [defaultAppearance,changeAppearance(defaultAppearance,'femaleHairStyle',6),changeAppearance(defaultAppearance,'maleHairStyle',3)])
  assert.ok(!editorControls(a,'Hair & details').some(c=>c.name==='sideFringe'));
 assert.equal(toRiveAppearance({femaleHairStyle:14}).sideFringe,0);
 assert.equal(toRiveAppearance({femaleHairStyle:14,sideFringe:1}).sideFringe,1);
 });

test('every look is drawn in medieval garb: modern clothes off, a steady garment and boots, armour over all',()=>{
 const modern={...defaultAppearance,shirtStyle:6,shirtVariant:9,vestStyle:4,frontShoe:3,backShoe:3,headwear:17,glasses:2,necklace:5,wristAccessory:1,frontThighStyle:2,frontThighShortsVariant:12};
 const out=toRiveAppearance(modern);
 for(const k of ['shirtStyle','femaleShirtStyle','vestStyle','frontShoe','backShoe','headwear','glasses','wristAccessory'])assert.equal(out[k],0,k);
 assert.ok(out.garb>=1&&out.garb<=20);assert.ok(out.garbBoots>=1&&out.garbBoots<=3);assert.equal(out.necklace,1);
 assert.equal(out.frontThighStyle,1);assert.ok([1,2,3,4,5].includes(out.frontThighPantsVariant));
 assert.deepEqual(toRiveAppearance(modern),out);
 assert.equal(toRiveAppearance({...modern,garb:4,garbBoots:2}).garb,4);
 // The rig's old plate is retired for the knight's harnesses: plate becomes the Milanese harness, plate and surcoat the Acre Templar, in steel sabatons with no hose under the leg armour.
 const knight=toRiveAppearance({...modern,armourStyle:2,armourHelmet:1});assert.equal(knight.garb,24);assert.equal(knight.garbBoots,4);assert.equal(knight.armourStyle,0);assert.equal(knight.armourHelmet,0);assert.equal(knight.frontThighStyle,0);assert.equal(toRiveAppearance({...modern,armourStyle:1}).garb,21);
});
