import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as SR from '../classic-stream.js';
import {VICE_OPPORTUNITIES} from '../classic-data/vice-city.js';
import {REALM_HAPPENINGS} from '../classic-data/realm-happenings.js';
import {CITIES} from '../classic-cities.js';

const game=(seed=5)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});S.ensureStar(s);return s;};
const realm=CITIES.find(c=>c.id==='vicecity');
const PLACES=new Set([...Object.keys(realm.places),...realm.unique.map(u=>u.id)]);

test('every rung of every Realms opportunity is taken at a real place, and many leave the default',()=>{
 let moved=0;
 for(const o of VICE_OPPORTUNITIES)o.tiers.forEach((t,i)=>{
  const p=S.placeOfTier(o,i);
  assert.ok(PLACES.has(p),`${o.id} ${t.grade} is at ${p}`);
  if(p!==o.place)moved++;
 });
 assert.ok(moved>=40,`only ${moved} rungs send you somewhere else`);
});

test('the bottom rung is in Bree and the top rung is somewhere grander for the media ladders',()=>{
 const bards=VICE_OPPORTUNITIES.find(o=>o.id==='sl-podcast');
 assert.equal(S.placeOfTier(bards,0),'bree');
 assert.equal(S.placeOfTier(bards,4),'rivendell');
 assert.match(bards.tiers[4].name,/Hall of Fire/);
});

test('every Realms place has a what’s-on line at each tier, steady all week',()=>{
 const s=game();
 for(const [pl,lists] of Object.entries(REALM_HAPPENINGS)){
  assert.equal(lists.length,5,pl);
  for(let t=0;t<5;t++){
   const a=SR.whatsOnAt(s,pl,t);
   assert.ok(lists[t].includes(a),`${pl} tier ${t}`);
   assert.equal(SR.whatsOnAt(s,pl,t),a);
  }
 }
 assert.ok(REALM_HAPPENINGS.club[0].includes(S.happeningAt(s,'club')),'a new hero sees the D line at The Chameleon');
});
