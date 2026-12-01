import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import {CITIES,placeIn,placeInCity} from '../classic-cities.js';
import {CITY_OPPORTUNITIES} from '../classic-cities.js';
const POPSTAR_CITIES=CITIES.filter(c=>!c.stream);

const game=()=>C.createClassicGame({name:'Nova',seed:3,startDate:'2026-01-05T12:00:00Z'});

test('a career starts in Vice City and every city lists unique ids',()=>{
 const s=game();S.ensureStar(s);
 assert.equal(S.cityOf(s).id,'vicecity');
 assert.equal(new Set(CITIES.map(c=>c.id)).size,CITIES.length);
 for(const c of CITIES)for(const id of Object.keys(c.places))assert.ok(S.PLACES.some(p=>p.id===id),`${c.id} renames unknown place ${id}`);
});

test('flying changes the city, keeps every place, and reads city names',()=>{
 const s=game();S.ensureStar(s);
 assert.throws(()=>S.flyTo(s,'vicecity'),/already/);
 assert.throws(()=>S.flyTo(s,'nowhere'),/not on the map/);
 for(const c of CITIES.filter(c=>c.id!=='vicecity')){
  S.flyTo(s,c.id);S.ensureStar(s);
  assert.equal(S.cityOf(s).id,c.id);
  for(const p of S.PLACES)assert.equal(S.place(p.id).name,placeIn(c.id,p).name);
 }
 const t=game();S.ensureStar(t);assert.equal(S.place('police').name,'The Gold Cloaks’ Barracks');
});

test('every city has places of its own, with working actions and opportunities',()=>{
 const ids=new Set(S.PLACES.map(p=>p.id));
 // Streamer Life's other cities are checked in stream-cities.test.mjs.
 for(const c of POPSTAR_CITIES){
  assert.ok(c.unique?.length,`${c.id} has a place of its own`);
  for(const u of c.unique){
   assert.ok(!ids.has(u.id),`${u.id} is used twice`);ids.add(u.id);
   assert.ok(S.PLACES.some(p=>p.id===u.like),`${u.id} is like a 2.5 place`);
   assert.ok(u.moves.length>=(c.id==='vicecity'?1:2),`${u.id} has things to do`);
   for(const m of u.moves)for(const o of m.opportunities)assert.ok(S.opportunity(o.id),`${m.id} → ${o.id}`);
  }
  for(const id of c.invites||[]){const o=S.opportunity(id);assert.ok(o?.city&&o.city!==c.id,`${c.id} invites ${id} from another city`);}
  // the arena never keeps 2.5's generic name
  assert.notEqual(placeIn(c.id,S.PLACES.find(p=>p.id==='arena')).name,'Concert Arena');
 }
 for(const o of CITY_OPPORTUNITIES){
  assert.equal(o.tiers.length,5);
  for(const l of o.leadsTo)assert.ok(S.opportunity(l.id),`${o.id} → ${l.id}`);
  assert.ok(placeInCity(o.city,o.place),`${o.id} happens in ${o.city}`);
 }
});

test("a city's own places show only on its map, and their actions only work there",()=>{
 const s=game();S.ensureStar(s);
 assert.ok(S.placesHere(s).some(p=>p.id==='winterfell'),'the Realms have Winterfell');
 S.flyTo(s,'poppywood');S.ensureStar(s);
 const here=()=>S.placesHere(s).map(p=>p.id);
 assert.ok(here().includes('pier'));assert.ok(!here().includes('westend'));
 assert.throws(()=>S.doMove(s,'westend.stagedoor','westend'),/London/);
 S.flyTo(s,'london');S.ensureStar(s);
 assert.ok(here().includes('westend')&&here().includes('radio')&&!here().includes('pier'));
 assert.equal(S.place('arena').name,'Wembley Stadium');
 const r=S.doMove(s,'westend.stagedoor','westend');
 assert.equal(r.place,'westend');assert.ok(r.xp>0);
});

test('a city-bound opportunity waits for you to fly there, then pays',()=>{
 const s=game();S.ensureStar(s);
 const made={key:s.star.nextOffer++,id:'broadway-lead',tier:0,from:'',place:'broadway',city:'newyork',expires:s.week+2};
 s.star.offers.push(made);
 const info=S.allOffers(s).find(o=>o.key===made.key);
 assert.equal(info.away,true);assert.equal(info.cityName,'New York');assert.equal(info.placeName,'Broadway');
 assert.ok(S.callLines(s,made).at(-1).includes('in New York'));
 assert.throws(()=>S.showUp(s,made.key,'broadway'),/New York/);
 S.flyTo(s,'newyork');S.ensureStar(s);
 assert.equal(S.offersAt(s,'broadway').length,1);
 const money=s.player.money,r=S.showUp(s,made.key,'broadway');
 assert.ok(r.gains.starQuality>0);assert.ok(s.player.money>money);
});

test('Universal Records is in every city; each city has its own club, studio and airport, in its text too',()=>{
 for(const id of ['club','studio','jet']){
  const names=POPSTAR_CITIES.map(c=>placeIn(c.id,S.PLACES.find(p=>p.id===id)).name);
  assert.equal(new Set(names).size,POPSTAR_CITIES.length,`every city's ${id} has its own name: ${names}`);
  for(const n of names)assert.doesNotMatch(n,/Velour|Starlight|Skylark/);
 }
 for(const c of POPSTAR_CITIES.filter(c=>c.id!=='vicecity'))assert.equal(placeIn(c.id,S.PLACES.find(p=>p.id==='label')).name,'Universal Records');
 const s=game();S.ensureStar(s);S.flyTo(s,'paris');S.ensureStar(s);
 assert.equal(S.place('club').name,'Le Faubourg');assert.equal(S.place('jet').name,'Charles de Gaulle');
 const party=S.careerActions(s).find(a=>a.id==='celebrity.birthday');
 assert.equal(party.title,'Throw a birthday party at Le Faubourg');
 assert.equal(S.here('A&R · Peach Records'),'A&R · Universal Records');
 assert.equal(S.here('tag: Skylark'),'tag: Charles de Gaulle');
});
