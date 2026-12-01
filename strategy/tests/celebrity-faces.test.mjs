import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {STAR} from '../classic-data/star.js';
import {RICH_LIST} from '../classic-data/rich-list.js';

// The phone apps show these instead of initials; a celebrity added to the roster needs `node scripts/build-celebrity-faces.mjs`.
test('every Popstar 2 celebrity has a baked face in the require map',async()=>{
 const map=await readFile(new URL('../../src/classic/celebrity-faces.ts',import.meta.url),'utf8');
 const ids=new Set([...map.matchAll(/^ "([^"]+)":require/gm)].map(m=>m[1]));
 for(const c of STAR.celebrities){
  assert.ok(ids.has(c.id),`${c.name} (${c.id}) has no face`);
  const file=await stat(new URL(`../../assets/celebrity-faces/${c.id}.webp`,import.meta.url)).catch(()=>stat(new URL(`../../assets/celebrity-faces/${c.id}.png`,import.meta.url)));
  assert.ok(file.size>1000&&file.size<20000,`${c.id} face is ${file.size} bytes`);
 }
});
test('everyone on the Forbes list is a celebrity with a face',()=>{
 const names=new Set(STAR.celebrities.map(c=>c.name));
 assert.deepEqual(RICH_LIST.filter(r=>!names.has(r.name)).map(r=>r.name),[]);
});
