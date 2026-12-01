// Fantasy World's quiet hours (strategy/stream-offcam.js): no deed sung, less weariness, more XP, more onlookers at the next deed.
// Run: node --experimental-strip-types --test scripts/stream-offcam.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../strategy/classic.js';
import * as ST from '../strategy/classic-star.js';
import * as Stream from '../strategy/classic-stream.js';
import * as Wellness from '../strategy/classic-wellness.js';
import {CITIES} from '../strategy/classic-cities.js';
import {STREAM_CITIES} from '../strategy/stream-cities/index.js';
import {OFFCAM_ACTIVITY,HOME_OFFCAM,MAX_BOOST} from '../strategy/stream-offcam.js';
import {activityFor} from '../src/classic/stream-activities.mjs';

const places=[...CITIES.find(c=>c.id==='vicecity').unique.map(p=>({...p,city:'vicecity'})),...STREAM_CITIES.flatMap(c=>c.unique.map(p=>({...p,city:c.id})))];
function career(city='vicecity'){
 const s=C.createClassicGame({name:'Nova',seed:5});ST.ensureStar(s);Stream.ensureStream(s);
 s.star.city=city;s.player.money=1e6;s.energy.current=999;s.energy.max=999;
 return s;
}

test('every place in the Realms has something to do off camera, and each one plays an activity', ()=>{
 let total=0;
 for(const p of places){
  const off=p.moves.filter(m=>m.offStream);total+=off.length;
  assert.ok(off.length>=1&&off.length<=2,`${p.city} ${p.id}: ${off.length} off-camera actions`);
  assert.ok(p.moves.some(m=>!m.offStream),`${p.id}: nothing to stream`);
  for(const m of off){
   assert.equal(m.city,p.city);assert.ok(activityFor(m.id),`${m.id}: no activity`);
   assert.ok(!/\b(he|him|his|she|her)\b/i.test(m.name),`${m.id}: ${m.name}`);
  }
 }
 assert.ok(HOME_OFFCAM.length>=2);
 for(const m of HOME_OFFCAM)assert.ok(activityFor(m.id),`${m.id}: no activity`);
 assert.equal(Object.keys(OFFCAM_ACTIVITY).length,total+HOME_OFFCAM.length);
});

test('an off-camera action shows on its own place, gives more XP than a deed there, and never goes live', ()=>{
 const s=career();
 const moves=ST.placeMoves(s,'winterfell'),off=moves.find(m=>m.id==='winterfell.offcam-godswood'),live=moves.find(m=>m.id==='winterfell.yard');
 assert.ok(off&&live,'both on the Winterfell screen');
 assert.ok(off.xp>live.xp,`off ${off.xp} vs live ${live.xp}`);
 const before=Stream.ensureStream(s).streams;
 Wellness.ensureWellness(s).burnout=60;
 const r=ST.doMove(s,'winterfell.offcam-godswood','winterfell');
 assert.equal(r.stream,null);assert.equal(r.offer,null);assert.equal(r.called,false);
 assert.equal(Stream.ensureStream(s).streams,before,'no stream recorded');
 assert.ok(Wellness.burnout(s)<60,'burnout eased');
 assert.ok(r.offcam?.lines?.length>=2&&/less weary/.test(r.offcam.lines.join(' ')),JSON.stringify(r.offcam));
});

test('the next deed after time off camera draws more viewers, once', ()=>{
 const viewers=(withOff)=>{
  const s=career();
  // Same actions both times so the dice match; only one keeps what it came back with.
  ST.doMove(s,'vc.home.offcam-letters','home');ST.doMove(s,'rivendell.offcam-library','rivendell');
  if(!withOff)delete s.stream.fresh;
  const first=ST.doMove(s,'minastirith.climb','minastirith').stream;
  return {first,fresh:s.stream.fresh};
 };
 const plain=viewers(false),boosted=viewers(true);
 assert.ok(boosted.first.viewers>plain.first.viewers,`${boosted.first.viewers} vs ${plain.first.viewers}`);
 assert.ok(boosted.first.notes.some(t=>/more onlookers/.test(t)),boosted.first.notes.join(' | '));
 assert.equal(boosted.fresh,undefined,'used up by the stream');
 const s=career();
 for(const [id,place] of [['vc.home.offcam-sleep','home'],['vc.home.offcam-letters','home'],['rivendell.offcam-library','rivendell'],['hogwarts.offcam-lake','hogwarts']])ST.doMove(s,id,place);
 assert.ok(s.stream.fresh.boost<=MAX_BOOST);
});

// Fantasy World has one map (no other cities to fly to), so this checks a place's own quiet hour and home's together.
test('off-camera actions belong to their place, and home has yours', ()=>{
 const s=career();
 assert.ok(ST.placeMoves(s,'novigrad').some(m=>m.offStream));
 assert.ok(ST.placeMoves(s,'home').some(m=>m.id==='vc.home.offcam-sleep'));
 const r=ST.doMove(s,'novigrad.offcam-market','novigrad');assert.equal(r.stream,null);
});

test('off camera plays plainly in the Realms; a preview can still pin a group chat or a Close Friends story', async ()=>{
 const {offcamSpec,pinOffcam}=await import('../src/classic/frames/offcam-plans.ts');
 let seed=7;const rng=()=>((seed=Math.imul(seed^seed>>>15,2246822507)+1|0)>>>0)/4294967296;
 const quiet=(kind)=>({kind:'move',id:'winterfell.offcam-godswood',place:'winterfell',offcam:{kind,lines:[]}});
 const kinds=['rest','practice','people','treat','scout'];
 for(let i=0;i<400;i++)assert.equal(offcamSpec(quiet(kinds[i%5]),rng),null,'plays plainly');
 try{
  pinOffcam('texts');const t=offcamSpec(quiet('rest'),rng);
  assert.equal(t.kind,'texts');assert.ok(t.lines.some(l=>l.startsWith('me:')));
  pinOffcam('close');const c=offcamSpec(quiet('people'),rng);
  assert.equal(c.kind,'igStory');assert.equal(c.variant,'close');assert.ok(!/\{place\}/.test(c.caption));
  pinOffcam('plain');assert.equal(offcamSpec(quiet('rest'),rng),null);
 }finally{pinOffcam(null);}
 assert.equal(offcamSpec({kind:'move',id:'winterfell.yard',stream:{viewers:9}},()=>0),null);
});
