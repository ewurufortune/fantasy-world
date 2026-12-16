import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as SR from '../classic-stream.js';

// The bannermen mechanic is off in the game (classic-stream.js BANNERMEN); these tests keep its engine honest.
SR.setBannermen(true);
import * as Big from '../classic-stream-big.js';
import {pickShowcase,MAX_SCENES} from '../classic-stream-showcase.js';

// These tests play on Westeros (realm id 'twitch'); the default realm is Middle-earth ('youtube').
const game=(seed=5,date='2026-01-05T12:00:00Z')=>{const s=C.createClassicGame({name:'Nova',seed,startDate:date});S.ensureStar(s);SR.ensureStream(s).platform='twitch';s.player.money=1e6;return s;};

test('a Big Stream night, a milestone and an event opening play as the week’s showcase, most notable first',()=>{
 const s=game();
 s.stream.followers.twitch=990;
 Big.planBigStream(s,{format:'premiere',sponsor:'drink'});
 const w=C.nextWeek(s);
 const sc=pickShowcase(s,w);
 assert.ok(w.stream.big,'the premiere went live');
 assert.ok(sc.scenes.length>=1&&sc.scenes.length<=MAX_SCENES);
 assert.equal(sc.scenes[0].type,'big');
 assert.ok(sc.big);
 // The night's mail is left out of the report.
 assert.ok(w.mail.some(m=>sc.subjects.includes(m)),`${JSON.stringify(w.mail)} vs ${JSON.stringify(sc.subjects)}`);
});

test('a milestone and the event it opens: both covered, nothing repeats the next week',()=>{
 const s=game();
 s.stream.followers.twitch=1200;s.stream.milestones=[100];
 const w=C.nextWeek(s),sc=pickShowcase(s,w);
 assert.deepEqual(sc.scenes.map(x=>x.type),['milestone','event']);
 assert.equal(sc.scenes[1].name,'Bilbo’s Birthday Party');
 assert.ok(w.mail.includes('Bilbo’s Birthday Party is on')&&sc.subjects.includes('Bilbo’s Birthday Party is on'));
 const again=pickShowcase(s,w);
 assert.equal(again.scenes.length,0,'the same moments never play twice');
});

test('the scandal blowing over plays once, then stays a report line while it cools down',()=>{
 const s=game();
 s.stream.heat=1;
 let w=C.nextWeek(s),sc=pickShowcase(s,w);
 assert.ok(sc.scenes.some(x=>x.type==='heat-cleared'));
 assert.ok(sc.lines.includes('The scandal blew over. The taverns found something else to talk about.'));
 s.stream.heat=1;
 w=C.nextWeek(s);sc=pickShowcase(s,w);
 assert.ok(!sc.scenes.some(x=>x.type==='heat-cleared'),'not again two weeks running');
 assert.ok(w.stream.news.includes('The scandal blew over. The taverns found something else to talk about.'));
});

test('an ally’s raid and a rival’s callout carry who and how much for their scenes',()=>{
 let raid=null,callout=null;
 for(let r=1;r<400&&!(raid&&callout);r++){
  const s=game();s.stream.followers.twitch=30000;s.stream.milestones=SR.MILESTONES.filter(m=>m<=1e6);
  for(const e of SR.STREAM_EVENTS)if(!e.awards)s.stream.events[e.id]={from:0,to:1,year:2026,edition:1};
  s.stream.allies=['vc_jon-snow'];s.rng=r;
  const w=C.nextWeek(s),sc=pickShowcase(s,w);
  raid=raid||sc.scenes.find(x=>x.type==='raid');callout=callout||sc.scenes.find(x=>x.type==='callout');
 }
 assert.ok(raid&&raid.name==='Jon Snow'&&raid.gained>0&&raid.viewers>0,JSON.stringify(raid));
 assert.ok(callout&&callout.name&&/called you out/.test(callout.subject)&&callout.said,JSON.stringify(callout));
});
