import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as P from '../classic-pitch.js';
import {popstarCity} from './popstar-city.mjs';

const game=(seed=7)=>{const s=popstarCity(C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'}));s.player.money=1e7;return s;};

test('pitches play grouped by room, in the order rooms first came up',()=>{
 const calls=[{key:1,place:'backlot'},{key:2,place:'club'},{key:3,place:'backlot'},{key:4,place:'label'},{key:5,place:'club'}];
 assert.deepEqual(P.pitchOrder(calls).map(c=>c.key),[1,3,2,5,4]);
 for(const p of S.PLACES)assert.ok(P.PITCH_ROOM[p.id],p.id);
});

test('every opportunity pitches in first person, with no title, game terms or stat names in the speech',()=>{
 const s=game(),kylie=S.STAR.celebrities.find(c=>c.name==='Kylie Jenner');
 for(const o of S.STAR.opportunities)for(let tier=0;tier<5;tier++)for(const star of [true,false]){
  const offer={key:9,id:o.id,tier,from:'loc:studio.one-take',place:o.place,expires:s.week+2,...(o.call||star?{who:{id:kylie.id,name:kylie.name},who2:{name:'Rihanna'}}:{})};
  const beats=P.pitchBeats(s,offer),said=beats.join(' ');
  assert.equal(beats.length,2);
  assert.ok(!said.includes(S.offerName(offer)),`${o.id}: ${said}`);
  assert.ok(!/\b(XP|Patronage|Renown|Gracefulness|tier|opportunity)\b/.test(said),`${o.id}: ${said}`);
  assert.ok(!/this is/i.test(beats[0]),`phone hello in person: ${beats[0]}`);
  // Half of them skip the intro: the nameplate already says who's talking.
  if(!o.call&&!star&&!S.introSkipped(offer))assert.match(beats[0],/I('m [A-Z][\w' -]*?(, | from )(the|a|an|with) | could be your next)/,`${o.id}: ${beats[0]}`);
  assert.match(beats[1],/Are you in\?$/);
 }
});

test('industry callers introduce themselves as one person, by first name with their job in brackets',()=>{
 const offer=id=>({key:1,id,tier:0,from:'',place:S.opportunity(id).place});
 const fashion=P.pitchCaller(offer('fashion-ambassador'));
 assert.equal(fashion.said,`${fashion.first}, with the fashion house`);
 assert.match(P.pitchCaller(offer('opening-slot')).name,/^[A-Z][\w' -]+ \(Tour manager\)$/);
 const booker=P.pitchCaller(offer('festival-slot'));
 assert.equal(booker.name,`${booker.first} (Festival booker)`);
});

test('showing up narrates what you did, not the title read out',()=>{
 for(const o of S.STAR.opportunities)assert.ok(P.SHOWN_UP_IDS.includes(o.id),o.id);
 const line=P.shownUpLine({id:'hang-out',title:'Kylie Jenner wants to hang out at the club tonight',who:{name:'Kylie Jenner'}});
 assert.equal(line,'You and Kylie Jenner take over the club for the night.');
 assert.ok(!line.includes('wants to'));
 assert.equal(P.shownUpLine({id:'opening-slot',title:'Open for Tate McRae'}),'You open for Tate McRae. The crowd came early just to see you.');
});

test('Next Week calls can be pitched end to end',()=>{
 const s=game();
 for(let i=0;i<12&&!s.star.pending.length;i++){s.energy.current=100;S.doMove(s,'studio.one-take','studio');s.week+=1;}
 assert.ok(s.star.pending.length,'a call is lined up');
 const result={};S.starWeek(s,result);
 for(const c of P.pitchOrder(result.star.calls)){const live=s.star.offers.find(o=>o.key===c.key);assert.ok(live);assert.equal(P.pitchBeats(s,live).length,2);}
});

test('back-to-back pitches from the same person don\'t introduce themselves twice',()=>{
 const s=game(),paris={id:'p',name:'Paris Hilton'};
 const a={key:1,id:'party-invite',tier:1,from:'offer:festival-slot',place:'club',caller:paris,expires:s.week+2};
 const b={...a,key:2,id:'celebrity-event'};
 const beats=P.pitchBeats(s,b,a);
 assert.equal(beats.length,2);
 assert.ok(!beats[0].includes('Paris Hilton'),beats[0]);
 assert.ok(S.AGAIN.some(x=>beats[0].startsWith(x)),beats[0]);
});
