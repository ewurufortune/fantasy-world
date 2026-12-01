import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as SR from '../classic-stream.js';
import {MOMENTS,RECENT,CHANCE,POSE_KEYS,eligible} from '../stream-moments.js';

const game=(seed=5)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});S.ensureStar(s);SR.ensureStream(s);return s;};
const WALK={id:'bayfront.irl-walk',place:'bayfront',kit:'pose'};
const HOME={id:'vc.home.game-night',place:'home',kit:'sitdown'};

test('there are at least 40 awkward moments, each with exactly two complete choices',()=>{
 assert.ok(MOMENTS.length>=40,`${MOMENTS.length} moments`);
 assert.equal(new Set(MOMENTS.map(m=>m.id)).size,MOMENTS.length,'ids are unique');
 for(const m of MOMENTS){
  assert.ok(m.setup.length>40,m.id);
  assert.ok(POSE_KEYS.has(m.pose),`${m.id} pose`);
  for(const o of [m.a,m.b]){
   assert.ok(o.label&&o.label.length<=34,`${m.id}: "${o.label}" fits a button`);
   assert.ok(o.lines.length>=2&&o.chat.length>=3,`${m.id}: a reaction and chat`);
   assert.ok(POSE_KEYS.has(o.pose),`${m.id} ${o.label} pose`);
   assert.ok(o.fx&&typeof o.fx==='object');
  }
  const text=JSON.stringify(m);
  assert.ok(!/—/.test(text),`${m.id} has no em-dashes`);
  assert.ok(!/\bf+u+c+k/i.test(text),`${m.id} stays clean`);
 }
});

test('the two choices pull in opposite directions: no safe middle',()=>{
 for(const m of MOMENTS){
  const a=m.a.fx,b=m.b.fx,f=x=>x.f??1,v=x=>x.v??1,t=x=>x.t??1;
  // One side wins on something the other loses on.
  const better=(x,y)=>f(x)-f(y)>=.2||v(x)-v(y)>=.2||t(x)-t(y)>=.4||(x.cash||0)-(y.cash||0)>=50||(y.heat||0)-(x.heat||0)>=1||(y.burn||0)-(x.burn||0)>=4;
  assert.ok(better(a,b)&&better(b,a),`${m.id}: each choice has an upside the other doesn't`);
 }
});

test('moments come up on some streams, never two in a row, and not again too soon',()=>{
 const s=game(11);let hits=0,last=-9,ids=[];
 for(let i=0;i<400;i++){
  s.week=1+Math.floor(i/6);
  const r=SR.streamMove(s,WALK,{tier:0});
  if(r.moment){
   hits++;const n=s.stream.streams;
   assert.ok(n-last>=2,'never two streams in a row');last=n;
   assert.ok(!ids.slice(-RECENT).includes(r.moment.id),`${r.moment.id} came back too soon`);ids.push(r.moment.id);
   assert.equal(r.moment.options.length,2);
   SR.chooseMoment(s,r.moment.key,i%2);
  }
 }
 const share=hits/400;
 assert.ok(share>CHANCE*.5&&share<CHANCE*1.2,`${Math.round(share*100)}% of streams had a moment`);
 assert.ok(new Set(ids).size>=15,'plenty of variety');
});

test('only moments that fit the place and your size come up',()=>{
 const st={momentLog:[]};
 const park=eligible(st,WALK,0).map(m=>m.id),home=eligible(st,HOME,0).map(m=>m.id),big=eligible(st,WALK,4).map(m=>m.id);
 assert.ok(!park.includes('mom-walks-in')&&home.includes('mom-walks-in'),'mom walks in at home, not in the park');
 assert.ok(park.includes('stranger-no-film')&&!home.includes('stranger-no-film'));
 assert.ok(!park.includes('fan-cries')&&big.includes('fan-cries'),'nobody cries over a 40-follower streamer');
 assert.ok(eligible(st,{id:'vc.yacht.dolphins',place:'yacht',kit:'rest'},2).some(m=>m.id==='bumped-flight'));
});

test('picking a choice changes the stream: followers, tips, money and controversy',()=>{
 for(const pick of [0,1]){
  const s=game(3);for(let i=0;i<4;i++)SR.streamMove(s,WALK,{tier:0});
  s.stream.forceMoment='rent-tip';
  const r=SR.streamMove(s,WALK,{tier:1});
  assert.equal(r.moment?.id,'rent-tip');
  const st=s.stream,on=r.platform==='Twitch'?'twitch':r.platform,before={f:st.followers[on],money:s.player.money,heat:st.heat||0};
  const o=r.moment.options[pick];
  const d=SR.chooseMoment(s,r.moment.key,pick);
  assert.ok(d);
  assert.equal(st.followers[on],Math.max(0,before.f+o.fx.followers));
  assert.equal(s.player.money,before.money+o.fx.tips+o.fx.cash);
  assert.equal(st.heat,Math.min(3,before.heat+o.fx.heat));
  assert.equal(o.rec.followers,r.followers+o.fx.followers,'the result card shows the numbers after the choice');
  assert.equal(SR.chooseMoment(s,r.moment.key,pick),null,'picking twice does nothing');
 }
 // Refunding the rent takes the night's tips to nothing; keeping it triples them and starts a controversy.
 const s=game(4);for(let i=0;i<4;i++)SR.streamMove(s,WALK,{tier:0});
 s.stream.forceMoment='rent-tip';const r=SR.streamMove(s,WALK,{tier:1});
 assert.equal(r.moment.options[0].rec.tips,0);
 assert.equal(r.moment.options[1].fx.heat,1);
});

test('a lost-follower choice can take followers away, never below zero',()=>{
 const s=game(6);for(let i=0;i<4;i++)SR.streamMove(s,WALK,{tier:0});
 s.stream.forceMoment='fan-cries';
 const r=SR.streamMove(s,WALK,{tier:1});
 const mean=r.moment.options[1];
 assert.ok(mean.rec.followers<r.followers,'turning it into a bit costs followers');
 SR.chooseMoment(s,r.moment.key,1);
 assert.ok(Object.values(s.stream.followers).every(n=>n>=0));
});
