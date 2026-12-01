import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {POSES,TEMPLATES,templateFor,figuresOf} from '../src/classic/poster-templates.mjs';
import {STAR} from '../strategy/classic-data/star.js';

test('every template slot uses a baked pose and fits its cast size',()=>{
 for(const [name,t] of Object.entries(TEMPLATES)){
  assert.ok(t.slots.length>0,name);
  for(const s of t.slots){assert.ok(POSES[s.pose],`${name} pose ${s.pose}`);assert.ok(s.who<t.cast,`${name} slot for cast ${s.who}`);}
 }
});
test('templates are stable per title and never need more people than can be drawn',()=>{
 const titles=['a','b','c','d','e','f','g'].map((id,i)=>({id,genre:['Action','Romance','Horror','Comedy','Drama','Crime','Sci-Fi'][i]}));
 for(const t of titles)for(const n of [1,2,3]){
  const name=templateFor(t,n);assert.equal(name,templateFor(t,n));assert.ok(TEMPLATES[name].cast<=n,`${t.genre} ${n}: ${name}`);
 }
 assert.equal(templateFor({id:'x',genre:'Action'},0),null);
 assert.equal(figuresOf('trio').length,3);
});
test('your documentaries always get a template that features you',()=>{
 for(let i=0;i<30;i++)assert.ok(['tour','spotlight','hero','portrait'].includes(templateFor({id:`doc${i}`,genre:'Documentary',mine:true},1)));
});
test('the pose bank has every pose for every roster actor',()=>{
 const src=fs.readFileSync(new URL('../src/classic/cast-poses.ts',import.meta.url),'utf8');
 for(const c of STAR.celebrities.filter(c=>c.roles[0]==='actor'))for(const p of Object.keys(POSES)){
  assert.ok(src.includes(`cast-poses/${c.id}-${p}.png`),`${c.id} ${p}`);
  assert.ok(fs.existsSync(new URL(`../assets/cast-poses/${c.id}-${p}.png`,import.meta.url)),`${c.id}-${p}.png`);
 }
});
