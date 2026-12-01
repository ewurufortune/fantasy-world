// Nobody is alone in a Vice City scene (src/classic/frames/vice-plans.ts): every frame with a camera on you has someone
// with you or people around you, and everyone it names exists.
// Run: node --experimental-strip-types --test scripts/vice-scenes.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VICE_MOVE_FRAMES,VICE_OFFER_FRAMES} from '../src/classic/frames/vice-plans.ts';
import {VICE_PEOPLE,VICE_MOVES,VICE_OPPORTUNITIES} from '../strategy/classic-data/vice-city.js';
import {city} from '../strategy/classic-cities.js';

// Streamer Life: only frames for actions and opportunities that still exist in Miami can play.
const LIVE=new Set([...VICE_MOVES.map(m=>m.id),...VICE_OPPORTUNITIES.map(o=>o.id),...city('vicecity').unique.flatMap(p=>p.moves.map(m=>m.id))]);
const frames=Object.entries({...VICE_MOVE_FRAMES,...VICE_OFFER_FRAMES}).filter(([id,f])=>f&&LIVE.has(id));
const npcPoses=readFileSync(new URL('../src/classic/vice/crew-faces.ts',import.meta.url),'utf8');
const SILHOUETTES=/^(stand-[0-4]|clap-[01]|film-[01]|cheer-[01])$/;
// Frames that paint their own backdrop (a magazine sweep, a court sketch) or show a phone, not a room.
const NO_ROOM=new Set(['texts','magazine','sketch']);

test('every Vice City scene on camera has someone in it besides you', ()=>{
 const alone=frames.filter(([,f])=>!NO_ROOM.has(f.kind)&&!f.cast&&!f.crowd?.length).map(([id])=>id);
 assert.deepEqual(alone,[]);
});

test('the people in Vice City scenes exist', ()=>{
 const named=new Map(VICE_PEOPLE.map(p=>[p.name,p]));
 for(const [id,f] of frames){
  if(f.cast&&!['contact','with','met'].includes(f.cast.who))assert.ok(named.get(f.cast.who)?.look,`${id}: nobody called ${f.cast.who}`);
  if(f.cast?.alt)assert.ok(named.get(f.cast.alt)?.look,`${id}: nobody called ${f.cast.alt}`);
  if(f.cast)assert.ok(f.cast.actions.length>0&&f.cast.actions.every(a=>Number.isInteger(a)&&a>=0&&a<=54),`${id}: cast moves`);
  for(const [who,across,d] of f.crowd||[]){
   const m=who.match(/^npc:([a-z0-9-]+):(hips?)$/);
   assert.ok(SILHOUETTES.test(who)||(m&&new RegExp(`"${m[1]}":\\{[^\\n]*\\b${m[2]}:require`).test(npcPoses)),`${id}: unknown person ${who}`);
   assert.ok(across>=-1&&across<=1&&d>=5.5&&d<=9.5,`${id}: ${who} is out of the picture or in front of you`);
  }
 }
});
