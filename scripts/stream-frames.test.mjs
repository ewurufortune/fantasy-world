// Streamer Life place actions play as a clip, a local page's post, your own stream's chat and so on (src/classic/frames/stream-plans.ts).
// Run: node --experimental-strip-types --test scripts/stream-frames.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {streamSpec} from '../src/classic/frames/stream-plans.ts';
import {CITIES} from '../strategy/classic-cities.js';
import {STREAM_CITIES} from '../strategy/stream-cities/index.js';

const moves=[...CITIES.find(c=>c.id==='vicecity').unique,...STREAM_CITIES.flatMap(c=>c.unique)].flatMap(p=>(p.moves||[]).filter(m=>!m.offStream).map(m=>({...m,place:p.id})));
const game=(followers,week=3)=>({week,star:{city:'vicecity'},stream:{streams:week*4,followers:{twitch:followers,youtube:0}}});
const result=m=>({kind:'move',id:m.id,kit:m.kit,seen:m.seen,place:m.place,stream:{viewers:500}});

test('every Streamer Life action can play in a frame, and about one in five plays plainly', ()=>{
 let plain=0,total=0;const missing=new Set(moves.map(m=>m.id));
 for(let week=0;week<12;week++)for(const m of moves){total++;const s=streamSpec(result(m),game(50000,week));if(!s)plain++;else missing.delete(m.id);}
 assert.deepEqual([...missing],[],'never framed');
 assert.ok(plain/total>.12&&plain/total<.3,`plain share ${plain/total}`);
});

test('frames are filled in: no stray {seen} or {city}, chat and comments for each', ()=>{
 for(const m of moves)for(let week=0;week<4;week++){
  const s=streamSpec(result(m),game(300000,week));if(!s)continue;
  const words=JSON.stringify(s);
  assert.ok(!/\{seen\}|\{city\}/.test(words),`${m.id}: ${words.slice(0,200)}`);
  assert.ok((s.comments||[]).length>=3||s.kind==='news'||s.kind==='paparazzi'||s.kind==='youtube',`${m.id} ${s.kind}: too few comments`);
  assert.ok(s.beats?.length,`${m.id}: no beats`);
 }
});

test('who posts it follows your followers: local pages early, the big accounts and the news only once you are big', ()=>{
 const kinds=f=>{const out={};for(const m of moves)for(let w=0;w<6;w++){const s=streamSpec(result(m),game(f,w));if(s)out[s.kind]=(out[s.kind]||0)+1;}return out;};
 const small=kinds(2000),big=kinds(5e6);
 assert.ok(!small.x&&!small.paparazzi,`small: ${JSON.stringify(small)}`);
 assert.ok(big.x>0,`big: ${JSON.stringify(big)}`);
 for(const k of ['live','tiktok','igPost','igStory'])assert.ok(small[k]>0,`small has no ${k}`);
});

test('a non-stream action is left alone', ()=>{
 assert.equal(streamSpec({kind:'move',id:'gym.train',seen:'train'},game(1000)),null);
 assert.equal(streamSpec({kind:'offer',id:'x',stream:{viewers:1}},game(1000)),null);
});

test('a shared clip says where it came from: the platform, a VOD timestamp, and often a reposter\'s lead-in', ()=>{
 let shared=0,led=0;
 for(const m of moves.slice(0,120))for(let w=0;w<4;w++){
  const s=streamSpec({...result(m),stream:{viewers:500,platform:w%2?'youtube':'twitch'}},game(300000,w));
  if(!s||!['tiktok','igPost','x','live'].includes(s.kind))continue;
  assert.ok(s.source&&['twitch','youtube'].includes(s.source.platform),`${m.id} ${s.kind}: no source`);
  assert.match(s.source.at,/^\d:\d\d:\d\d$/);
  if(s.kind!=='live'){shared++;if(/^(did y|nah|this was LIVE|not me|the clip|someone|Did you|Caught|Spotted|In case|This happened|🚨|this clip|did you|I can|the internet)/.test(s.caption))led++;}
 }
 assert.ok(shared>20&&led/shared>.4&&led/shared<.9,`${led}/${shared} led`);
});
