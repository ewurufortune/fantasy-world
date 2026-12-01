import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as T from '../classic-travel.js';
import {STREAM_CITIES} from '../stream-cities/index.js';
import {POPSTAR_PLACES,POPSTAR_APPS,isVice} from '../classic-vice.js';
import {VICE_OPPORTUNITIES} from '../classic-data/vice-city.js';

// Streamer Life's cities beyond Miami (strategy/stream-cities/): each is part of the streamer world, keeps to its own
// places, and only ever brings streamer opportunities, held in that city.
const game=(seed=4)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=1e7;S.ensureStar(s);return s;};
const STREAMER=new Set([...VICE_OPPORTUNITIES.map(o=>o.id),...STREAM_CITIES.flatMap(c=>c.opportunities.map(o=>o.id))]);
const visit=(id,seed)=>{const s=game(seed);S.flyTo(s,id);S.ensureStar(s);return s;};

test('Travel opens in Miami only once there is another streamer city, and flies only between streamer cities',()=>{
 assert.equal(POPSTAR_APPS.has('travel'),STREAM_CITIES.length===0);
 for(const c of T.destinations('vicecity'))assert.ok(isVice(c.id),`${c.id} is a streamer city`);
 assert.deepEqual(T.destinations('vicecity').map(c=>c.id).sort(),STREAM_CITIES.map(c=>c.id).sort());
 for(const c of T.destinations('poppywood'))assert.ok(!isVice(c.id),`Popstar's cities never fly to ${c.id}`);
});

for(const c of STREAM_CITIES){
 test(`${c.name}: its own places, the shared ones it names, and none of Popstar's`,()=>{
  const s=visit(c.id),ids=S.placesHere(s).map(p=>p.id);
  for(const id of POPSTAR_PLACES)assert.ok(!ids.includes(id)||c.unique.some(p=>p.id===id),`${id} is off the map`);
  for(const p of c.unique)assert.ok(ids.includes(p.id),`${p.id} is on the map`);
  for(const id of ids)assert.ok(c.unique.some(p=>p.id===id)||id==='home'||c.places[id],`${id} belongs in ${c.name}`);
  for(const p of S.placesHere(s))for(const m of S.placeMoves(s,p.id))assert.ok(m.city===c.id||(m.city==='vicecity'&&m.place==='home'),`${m.id} belongs in ${c.name}`);
  assert.equal(S.careerActions(s).length,0);
 });
 test(`${c.name}: a season there brings only streamer opportunities, held in ${c.name}`,()=>{
  for(const seed of [1,2]){
   const s=visit(c.id,seed),here=new Set(S.placesHere(s).map(p=>p.id));
   for(let w=0;w<10;w++){
    s.energy.current=100;
    for(const p of S.placesHere(s))for(const m of S.placeMoves(s,p.id)){if(m.locked||m.wait)continue;try{S.doMove(s,m.id,p.id);}catch{}}
    C.nextWeek(s);
   }
   assert.ok(s.star.offers.length,'something came up');
   for(const o of s.star.offers){
    assert.ok(STREAMER.has(o.id)||o.story,`${o.id} is a streamer opportunity`);
    if(!o.story&&!o.call)assert.ok(!o.city||o.city===c.id?here.has(o.place)||!S.uniquePlace(o.place):true,`${o.id} at ${o.place} is somewhere you can go`);
   }
  }
 });
}

test('A streamer city can give home a room of its own, and only one of its sl- rooms',async()=>{
 const {defineCity}=await import('../stream-cities/kit.js');
 const base={id:'sl_testville',name:'Testville',hotel:{name:'Hotel',icon:'🏨',rooms:[]}};
 assert.equal(defineCity(base).homeRoom,null);
 assert.equal(defineCity({...base,homeRoom:'sl-testville-home'}).homeRoom,'sl-testville-home');
 assert.throws(()=>defineCity({...base,homeRoom:'livingroom'}),/homeRoom/);
});
