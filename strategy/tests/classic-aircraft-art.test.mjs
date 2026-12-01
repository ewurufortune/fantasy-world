import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {luxuryItems} from '../classic-lifestyle.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const source=fs.readFileSync(path.join(root,'src/classic/aircraft-art.ts'),'utf8');
const finishes=fs.readFileSync(path.join(root,'src/luxury-finishes.ts'),'utf8');
const finishPath=(jet,finish)=>finishes.match(new RegExp(`'${jet}':\\{[^}]*?${finish}:require\\('\\.\\./([^']+)'\\)`))?.[1];
const art=Object.fromEntries([...source.matchAll(/'([^']+)':(?:require\('\.\.\/\.\.\/([^']+)'\)|(pj|fj)\.(\w+))/g)]
 .map(m=>[m[1],m[2]||finishPath(m[3]==='pj'?'private-jet':'flagship-jet',m[4])]));

test('every store aircraft without its own art has a distinct picture on disk, and neighbours differ',()=>{
 const needs=luxuryItems('Aircrafts').filter(a=>a.rive==null&&!a.art);
 assert.ok(needs.length>=20);
 for(const a of needs){assert.ok(art[a.name],`${a.name} has no picture`);assert.ok(fs.existsSync(path.join(root,art[a.name])),`${art[a.name]} is missing`);}
 assert.equal(new Set(Object.values(art)).size,Object.keys(art).length);
 for(const name of Object.keys(art))assert.ok(needs.some(a=>a.name===name),`${name} is not sold in the store`);
 const used=new Set(Object.values(art));
 for(const f of fs.readdirSync(path.join(root,'assets/luxury/aircraft')))assert.ok(used.has(`assets/luxury/aircraft/${f}`),`${f} is bundled but unused`);
});
