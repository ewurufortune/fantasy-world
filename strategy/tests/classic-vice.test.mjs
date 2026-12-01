import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import {VICE_OPPORTUNITIES} from '../classic-data/vice-city.js';
import {POPSTAR_PLACES} from '../classic-vice.js';
import {CITIES} from '../classic-cities.js';

// Vice City is its own game: none of Essential Popstar's places, actions or opportunities reach a Vice City career.
const game=(seed=4)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=1e7;S.ensureStar(s);return s;};
const VICE_IDS=new Set(VICE_OPPORTUNITIES.map(o=>o.id));
// The Realms' own places (Winterfell, Rivendell, Hogwarts, Novigrad...): their deeds are named `<place>.<deed>`.
const REALM_PLACES=CITIES.find(c=>c.id==='vicecity').unique.map(p=>p.id);

test('the Realms have no label, arena, studio, film lot or airport, and their places are all on the map',()=>{
 const s=game(),ids=S.placesHere(s).map(p=>p.id);
 for(const id of POPSTAR_PLACES)assert.ok(!ids.includes(id),`${id} is off the map`);
 assert.equal(REALM_PLACES.length,14);
 for(const id of [...REALM_PLACES,'club'])assert.ok(ids.includes(id),`${id} is open from day one`);
 for(const p of S.placesHere(s))for(const m of S.placeMoves(s,p.id))assert.ok(!m.locked||!/Opens when/.test(m.locked),`${m.id} is not locked by standing`);
});

test('only the Realms’ deeds show, and no Popstar career actions',()=>{
 const s=game(),realm=new RegExp(`^(${REALM_PLACES.join('|')})\\.`);
 for(const p of S.placesHere(s))for(const m of S.placeMoves(s,p.id))assert.ok(m.id.startsWith('vc.')||realm.test(m.id),`${m.id} is the Realms'`);
 assert.equal(S.careerActions(s).length,0);
});

test('a season of Vice City brings only Vice City opportunities',()=>{
 for(const seed of [1,2,3]){
  const s=game(seed);
  for(let w=0;w<12;w++){
   s.energy.current=100;
   for(const p of S.placesHere(s))for(const m of S.placeMoves(s,p.id)){if(m.locked||m.wait)continue;try{S.doMove(s,m.id,p.id);}catch{}}
   C.nextWeek(s);
  }
  assert.ok(s.star.offers.length,'something came up');
  for(const o of s.star.offers)assert.ok(VICE_IDS.has(o.id),`${o.id} is a Vice City opportunity`);
 }
});
