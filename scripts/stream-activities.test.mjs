// Streamer Life's place actions that show the player doing something (src/classic/stream-activities.mjs).
// Run: node --experimental-strip-types --test scripts/stream-activities.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {ACTIVITIES,activityFor} from '../src/classic/stream-activities.mjs';
import {actions,stationaryPerformance} from '../src/character.mjs';
import {CITIES} from '../strategy/classic-cities.js';
import {STREAM_CITIES} from '../strategy/stream-cities/index.js';
import {VICE_MOVES} from '../strategy/classic-data/vice-city.js';

// Every deed in the Realms: the unique places' own and the shared places' (`vc.club.dance`, event deeds and so on).
const deeds=[...CITIES.find(c=>c.id==='vicecity').unique,...STREAM_CITIES.flatMap(c=>c.unique)].flatMap(p=>p.moves||[]).concat(VICE_MOVES);
const ids=new Set(deeds.map(m=>m.id));

test('every activity names real Streamer Life actions, each in one activity only', ()=>{
 const seen=new Map();
 for(const [name,a] of Object.entries(ACTIVITIES))for(const id of a.moves){
  assert.ok(ids.has(id),`${name}: no action ${id}`);
  assert.ok(!seen.has(id),`${id} is in ${seen.get(id)} and ${name}`);seen.set(id,name);
 }
});

test('combos only use moves the Rive file animates, and instruments only with moves they allow', ()=>{
 for(const [name,a] of Object.entries(ACTIVITIES)){
  assert.ok(a.combo.length>0,`${name}: empty combo`);
  for(const id of [...a.combo,a.still??a.combo[0]]){
   assert.ok(Number.isInteger(id)&&id>0&&id<actions.length,`${name}: no move ${id}`);
   assert.ok(![3,15,20,53,54].includes(id),`${name}: move ${id} (${actions[id]}) has no animation or doesn't fit a stream`);
   if(a.musicMode&&stationaryPerformance(a.musicMode))assert.ok(id<29,`${name}: ${actions[id]} can't play behind instrument ${a.musicMode}`);
  }
 }
});

test('every deed you do on camera plays an activity', ()=>{
 const none=deeds.filter(m=>!m.offStream&&!activityFor(m.id)).map(m=>m.id);
 assert.deepEqual(none,[]);
});

test('the Winterfell training yard boxes', ()=>{
 assert.deepEqual(activityFor('winterfell.yard')?.combo.map(id=>actions[id]).slice(0,2),['Jab','Overhand punch']);
 assert.equal(activityFor('no.such-action'),null);
});
