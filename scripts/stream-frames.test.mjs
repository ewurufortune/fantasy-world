// Place deeds and their frames (src/classic/frames/stream-plans.ts). Fantasy World plays every deed plainly (you, the place
// and how it went): the streamer frames (live chat, clips, local pages' posts, X, the news) don't belong in the Realms.
// Run: node --experimental-strip-types --test scripts/stream-frames.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {streamSpec} from '../src/classic/frames/stream-plans.ts';
import {CITIES} from '../strategy/classic-cities.js';
import {STREAM_CITIES} from '../strategy/stream-cities/index.js';
import {VICE_MOVES} from '../strategy/classic-data/vice-city.js';

const unique=[...CITIES.find(c=>c.id==='vicecity').unique,...STREAM_CITIES.flatMap(c=>c.unique)].flatMap(p=>(p.moves||[]).map(m=>({...m,place:p.id})));
const moves=[...unique,...VICE_MOVES].filter(m=>!m.offStream);
const game=(followers,week=3)=>({week,star:{city:'vicecity'},stream:{streams:week*4,followers:{twitch:followers,youtube:0}}});
const result=(m,platform='twitch')=>({kind:'move',id:m.id,kit:m.kit,seen:m.seen,place:m.place,stream:{viewers:500,platform}});

test('every deed in the Realms plays plainly, small or famous, week after week', ()=>{
 assert.ok(moves.length>60,`${moves.length} deeds`);
 const framed=[];
 for(const f of [0,2000,300000,5e6])for(let week=0;week<6;week++)for(const m of moves){
  for(const p of ['twitch','youtube','kick'])if(streamSpec(result(m,p),game(f,week)))framed.push(`${m.id} at ${f}`);
 }
 assert.deepEqual(framed,[]);
});

test('a non-deed is left alone', ()=>{
 assert.equal(streamSpec({kind:'move',id:'winterfell.yard',seen:'spar'},game(1000)),null);
 assert.equal(streamSpec({kind:'offer',id:'x',stream:{viewers:1}},game(1000)),null);
});
