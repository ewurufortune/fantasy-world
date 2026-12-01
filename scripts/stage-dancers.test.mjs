import test from 'node:test';
import assert from 'node:assert/strict';
import {dancerLook,dancerPlacement,dancerCount,leadPlacement} from '../src/stage-dancers.mjs';
test('dancer pairs are symmetric, shrink with depth, and retreat only on the T stage',()=>{
 for(let row=0;row<3;row++){
  const l=dancerPlacement(row*2,0),r=dancerPlacement(row*2+1,0),t=dancerPlacement(row*2,1);
  assert.equal(Math.round(l.left+l.width/2+r.left+r.width/2),1880);
  assert.equal(l.height,r.height);assert.ok(t.top+t.height<l.top+l.height);assert.ok(t.height<l.height);
  assert.deepEqual(dancerPlacement(row*2,2),l);
  if(row)assert.ok(l.height<dancerPlacement((row-1)*2,0).height);
 }
});
test('all six dancers share costume colors and headwear, with both body types',()=>{
 const cast=Array.from({length:6},(_,i)=>dancerLook(i,12));
 for(const c of cast){assert.equal(c.headwear,12);assert.equal(c.frontShinPants2Variant,1);assert.equal(c.frontShoe,4);assert.equal(c.bootShinLength,1);assert.equal(c.frontSleeveStyle,0);assert.equal(c.headwearColor,1);}
 assert.deepEqual(cast.map(c=>c.bodyType),[1,0,1,0,1,0]);
 assert.deepEqual([0,2,4,6].map(dancerCount),[0,2,2,2]);assert.equal(dancerCount(99),0);
});

test("lead is reduced and dancers stand smaller behind the lead on every stage",()=>{const p=leadPlacement();assert.equal(p.width,361.25*.84);for(const stage of [0,1,2])for(const i of [0,1]){const d=dancerPlacement(i,stage);assert.ok(d.height<p.height);assert.ok(d.top+d.height<p.top+p.height-100);}});

test('stage two special retreat is reduced by twenty percent',()=>{
 const normal=dancerPlacement(0,0),t=dancerPlacement(0,1);
 assert.equal(Math.round((normal.top+normal.height)-(t.top+t.height)),64);
 assert.deepEqual(dancerPlacement(0,2),normal);
});
