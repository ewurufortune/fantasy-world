// Streamer Life's off-camera actions (strategy/stream-offcam.js): no stream, less burnout, more XP, a bigger next stream.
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

test('every place in the streamer world has something to do off camera, and each one plays an activity', ()=>{
 for(const p of places){
  const off=p.moves.filter(m=>m.offStream);
  assert.ok(off.length>=1&&off.length<=2,`${p.city} ${p.id}: ${off.length} off-camera actions`);
  assert.ok(p.moves.some(m=>!m.offStream),`${p.id}: nothing to stream`);
  for(const m of off){
   assert.equal(m.city,p.city);assert.ok(activityFor(m.id),`${m.id}: no activity`);
   assert.ok(!/\b(he|him|his|she|her)\b/i.test(m.name),`${m.id}: ${m.name}`);
  }
 }
 assert.ok(HOME_OFFCAM.length>=3);
 assert.equal(Object.keys(OFFCAM_ACTIVITY).length,places.length+HOME_OFFCAM.length);
});

test('an off-camera action shows on its own place, gives more XP than a stream there, and never goes live', ()=>{
 const s=career();
 const moves=ST.placeMoves(s,'gym'),off=moves.find(m=>m.id==='gym.offcam-train'),live=moves.find(m=>m.id==='gym.train');
 assert.ok(off&&live,'both on the gym screen');
 assert.ok(off.xp>live.xp,`off ${off.xp} vs live ${live.xp}`);
 const before=Stream.ensureStream(s).streams;
 Wellness.ensureWellness(s).burnout=60;
 const r=ST.doMove(s,'gym.offcam-train','gym');
 assert.equal(r.stream,null);assert.equal(r.offer,null);assert.equal(r.called,false);
 assert.equal(Stream.ensureStream(s).streams,before,'no stream recorded');
 assert.ok(Wellness.burnout(s)<60,'burnout eased');
 assert.ok(r.offcam?.lines?.length>=2&&/less burnt out/.test(r.offcam.lines.join(' ')),JSON.stringify(r.offcam));
});

test('the next stream after time off camera draws more viewers, once', ()=>{
 const viewers=(withOff)=>{
  const s=career();
  // Same actions both times so the dice match; only one keeps what it came back with.
  ST.doMove(s,'vc.home.offcam-whiteboard','home');ST.doMove(s,'frost.offcam-tank','frost');
  if(!withOff)delete s.stream.fresh;
  const first=ST.doMove(s,'bayfront.irl-walk','bayfront').stream;
  return {first,fresh:s.stream.fresh};
 };
 const plain=viewers(false),boosted=viewers(true);
 assert.ok(boosted.first.viewers>plain.first.viewers,`${boosted.first.viewers} vs ${plain.first.viewers}`);
 assert.ok(boosted.first.notes.some(t=>/more viewers/.test(t)),boosted.first.notes.join(' | '));
 assert.equal(boosted.fresh,undefined,'used up by the stream');
 const s=career();for(const id of ['vc.home.offcam-whiteboard','vc.home.offcam-sleep','vc.home.offcam-call','vc.home.offcam-cook'])ST.doMove(s,id,'home');
 assert.ok(s.stream.fresh.boost<=MAX_BOOST);
});

test('off-camera actions follow you: Tokyo has its own, and home has yours in any city', ()=>{
 const s=career('sl_tokyo');
 assert.ok(ST.placeMoves(s,'tk-konbini').some(m=>m.offStream));
 assert.ok(ST.placeMoves(s,'home').some(m=>m.id==='vc.home.offcam-sleep'));
 const r=ST.doMove(s,'tk-konbini.offcam-onigiri','tk-konbini');assert.equal(r.stream,null);
});

test('off camera mostly plays plainly; otherwise a group chat or a Close Friends story, never a clip', async ()=>{
 const {offcamSpec,OFFCAM_FRAMED}=await import('../src/classic/frames/offcam-plans.ts');
 let seed=7;const rng=()=>((seed=Math.imul(seed^seed>>>15,2246822507)+1|0)>>>0)/4294967296;
 const kinds={};let plain=0;
 for(let i=0;i<400;i++){
  const kind=['rest','practice','people','treat','scout'][i%5];
  const sp=offcamSpec({kind:'move',id:'frost.offcam-tank',place:'frost',offcam:{kind,lines:[]}},rng);
  if(!sp){plain++;continue;}
  kinds[sp.kind]=(kinds[sp.kind]||0)+1;
  assert.ok(['texts','igStory'].includes(sp.kind),sp.kind);
  if(sp.kind==='igStory'){assert.equal(sp.variant,'close');assert.ok(!/\{place\}/.test(sp.caption));assert.ok(kind!=='practice'&&kind!=='scout');}
  if(sp.kind==='texts')assert.ok(sp.lines.some(l=>l.startsWith('me:')));
 }
 assert.ok(Math.abs(plain/400-(1-OFFCAM_FRAMED))<.1,`plain ${plain}`);
 assert.ok(kinds.texts>0&&kinds.igStory>0,JSON.stringify(kinds));
 assert.equal(offcamSpec({kind:'move',id:'gym.train',stream:{viewers:9}},()=>0),null);
});
