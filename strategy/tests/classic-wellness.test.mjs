// The Linden Wellness Centre, burnout and The Lantern (strategy/classic-wellness.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as Wl from '../classic-wellness.js';
import {pathCount,pathItems,featureLive} from '../classic-path-log.js';
import {STAR} from '../classic-data/star.js';
import {CITY_MOVES,isPrivate} from '../classic-cities.js';
import {PARTY_MOVES} from '../classic-stories.js';

// These are Poppywood's own places and events, so the career starts there instead of in Vice City.
const inPoppywood=s=>{S.ensureStar(s);s.star.city='poppywood';S.ensureStar(s);return s;};
const game=()=>{const s=C.createClassicGame({name:'Nova',seed:11,startDate:'2026-01-05T12:00:00Z'});s.player.money=1e7;return inPoppywood(s);};
// A rested player in a later week, so a place's actions are ready to do again.
const fresh=s=>{s.energy.current=s.energy.max;s.week+=4;return s;};

test('both places are on the Poppywood map and their features are live',()=>{
 const s=game();
 const ids=S.placesHere(s).map(p=>p.id);
 assert.ok(ids.includes('wellness')&&ids.includes('lantern'));
 assert.equal(featureLive('wellness'),true);assert.equal(featureLive('lantern'),true);
 assert.equal(isPrivate('wellness'),true);assert.equal(isPrivate('lantern'),false);
 const linden=CITY_MOVES.filter(m=>m.place==='wellness').map(m=>m.id).sort();
 assert.deepEqual(linden,['wellness.chef','wellness.rehab','wellness.sleep','wellness.therapy','wellness.trainer','wellness.vocal-rest']);
 assert.equal(CITY_MOVES.filter(m=>m.place==='lantern').length,4);
});

test('nobody spots you at the Linden: no photos, no invitations, nobody hanging around',()=>{
 const s=fresh(game());
 for(let i=0;i<5;i++){fresh(s);const r=S.doMove(s,'wellness.trainer','wellness');assert.ok(!r.call,'a call came in at the Linden');}
 assert.deepEqual(S.presentAt(s,'wellness'),[],'someone is hanging around the Linden');
});

test('a session at the Linden eases burnout, and Dr. Hale reads how tired you were',()=>{
 const s=fresh(game());
 Wl.ensureWellness(s).burnout=75;
 const r=S.doMove(s,'wellness.therapy','wellness');
 assert.equal(Wl.burnout(s),75-Wl.EASES['wellness.therapy']);
 assert.match(r.note,/running on empty/);
 Wl.ensureWellness(s).burnout=0;fresh(s);
 const calm=S.doMove(s,'wellness.therapy','wellness');
 assert.match(calm.note,/nothing is on fire/);
});

test('partying wears you down, and Leo says so once when it gets high',()=>{
 const s=fresh(game());
 const party=[...PARTY_MOVES][0];
 Wl.afterMove(s,{id:party,place:'club'});
 assert.equal(Wl.burnout(s),Wl.PARTY);
 const warnings=()=>(s.star.drama?.notices||[]).filter(n=>n.kind==='wellness'&&n.scene==='warning').length;
 Wl.ensureWellness(s).burnout=Wl.HIGH-2;
 Wl.afterMove(s,{id:party,place:'club'});
 assert.equal(warnings(),1);
 Wl.afterMove(s,{id:party,place:'club'});
 assert.equal(warnings(),1,'Leo said it twice');
});

test('checking in clears your bookings, empties your energy and finishes at Next Week',()=>{
 const s=fresh(game());
 s.star.offers.push({key:'b1',id:'paid-appearance',tier:0,place:'club',booked:true});
 s.star.offers.push({key:'b2',id:'magazine-cover',tier:0,place:'backlot'});
 Wl.ensureWellness(s).burnout=80;
 const r=S.doMove(s,'wellness.rehab','wellness');
 assert.match(r.note,/Ruth Calloway takes your phone/);
 assert.match(r.note,/1 booking is cancelled/);
 assert.equal(s.energy.current,0);
 assert.equal(Wl.inRehab(s),true);
 assert.ok(!s.star.offers.some(o=>o.key==='b1'));assert.ok(s.star.offers.some(o=>o.key==='b2'));
 const result=C.nextWeek(s);
 assert.equal(pathCount(s,'rehab.complete'),1);
 assert.equal(Wl.burnout(s),0);assert.equal(Wl.inRehab(s),false);
 assert.equal(result.wellness?.rehab,true);
 assert.ok((s.star.drama?.notices||[]).some(n=>n.kind==='wellness'&&n.scene==='rehab-out'));
});

test('a full week off is logged and takes a lot off',()=>{
 const s=fresh(game());
 Wl.ensureWellness(s).burnout=50;
 C.nextWeek(s);
 assert.equal(pathCount(s,'burnout.week-off'),1);
 assert.equal(Wl.burnout(s),50-Wl.WEEK_OFF-Wl.DECAY);
 assert.ok((s.star.drama?.notices||[]).some(n=>n.kind==='wellness'&&n.scene==='week-off'));
});

test('ending weeks on an empty tank builds up',()=>{
 const s=game();
 s.energy.current=0;Wl.weekEnds(s);
 assert.equal(Wl.burnout(s),Wl.EMPTY_WEEK-Wl.DECAY);
});

test('a burnt-out voice can cancel this week\'s booked singing show, and vocal rest protects it',()=>{
 const sing=STAR.opportunities.find(o=>o.kit==='sing');assert.ok(sing,'no singing offer to book');
 let gave=0,safe=0;
 for(let seed=1;seed<=40;seed++){
  const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});S.ensureStar(s);
  Wl.ensureWellness(s).burnout=95;
  s.star.offers.push({key:'show',id:sing.id,tier:0,place:'arena',booked:true});
  Wl.wellnessWeek(s,{});
  if(!s.star.offers.some(o=>o.key==='show')){gave++;assert.equal(pathItems(s,'burnout.voice-out').length,1);assert.ok(pathItems(s,'burnout.voice-out')[0].show);}
  const t=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});S.ensureStar(t);
  const w=Wl.ensureWellness(t);w.burnout=95;w.voiceSafe=t.week+2;
  t.star.offers.push({key:'show',id:sing.id,tier:0,place:'arena',booked:true});
  Wl.wellnessWeek(t,{});
  if(t.star.offers.some(o=>o.key==='show'))safe++;
 }
 assert.ok(gave>0,'the voice never gave out at burnout 95');
 assert.equal(safe,40);
});

test('the Lantern\'s nights rotate through their own lines',()=>{
 const s=fresh(game());
 const seen=new Set();
 for(let i=0;i<3;i++){fresh(s);seen.add(S.doMove(s,'lantern.acoustic','lantern').note);}
 assert.equal(seen.size,3);
 for(const n of seen)assert.ok(typeof n==='string'&&n.length>40);
});

test('every wellness notice has a card with someone to say it',()=>{
 const s=game();
 for(const scene of ['warning','week-off','voice-out','rehab-out']){
  const c=Wl.wellnessCard(s,{kind:'wellness',scene,show:'Live at the Arena',how:'self',got:[]},'Nova');
  assert.ok(c.who?.name,`${scene}: nobody speaks`);
  assert.ok(c.lines.length>=3,`${scene}: too short`);
  assert.ok(c.room,`${scene}: no room`);
  for(const l of c.lines)assert.equal(typeof l,'string');
 }
});
