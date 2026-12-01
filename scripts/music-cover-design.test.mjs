import test from 'node:test';
import assert from 'node:assert/strict';
import {coverDesign} from '../src/music-cover-design.mjs';
test('cover identity survives chart movement and catalog lookup',()=>{
 const item={id:'track-81',kind:'track',name:'After Midnight'};
 assert.deepEqual(coverDesign(item),coverDesign({...item,rank:1,weeks:5,streams:1000000,artist:'You'}));
 assert.deepEqual(coverDesign(item),coverDesign({...item,name:'Renamed'}));
});
test('releases receive varied repeatable combinations',()=>{
 const designs=Array.from({length:3000},(_,i)=>coverDesign({id:'rival-'+i,kind:'album'}));
 assert.equal(new Set(designs.map(x=>x.family)).size,60);
 assert.equal(new Set(designs.map(x=>x.colors.join())).size,8);
 assert.ok(new Set(designs.map(x=>JSON.stringify(x))).size>70);
 assert.deepEqual(designs[0],coverDesign({id:'rival-0',kind:'album'}));
});
test('legacy or unnamed entries still have artwork',()=>{
 assert.ok(coverDesign({}).family);
 assert.ok(coverDesign({name:'Old release'}).colors.length===2);
});

test('every generated release selects an existing asset',()=>{for(let i=0;i<1000;i++){const d=coverDesign({id:String(i)});assert.ok(d.index>=0&&d.index<480);assert.equal(d.layout,d.index<96?d.index%12:d.index<160?12+(d.index-96)%8:20+(d.index-160)%40);}});

test('typography varies deterministically without exceeding the original size',()=>{const designs=Array.from({length:3000},(_,i)=>coverDesign({id:'font-'+i}));assert.equal(new Set(designs.map(d=>d.font)).size,3);assert.equal(new Set(designs.map(d=>d.fontScale)).size,5);for(const d of designs)assert.ok(d.fontScale>0&&d.fontScale<=1);});

import fs from 'node:fs';
test('all 480 bundled cover assets exist and all 60 layouts are selectable',()=>{for(let i=0;i<480;i++)assert.ok(fs.existsSync(new URL('../assets/ui/music-covers/catalog/'+String(i).padStart(2,'0')+'.webp',import.meta.url)));const registry=fs.readFileSync(new URL('../src/music-cover-assets.ts',import.meta.url),'utf8');assert.equal((registry.match(/require\(/g)||[]).length,480);});
