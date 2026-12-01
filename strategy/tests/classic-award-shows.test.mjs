import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as K from '../classic-career.js';
import * as A from '../classic-award-shows.js';
import * as St from '../classic-star.js';
import * as M from '../classic-market.js';
import {popstarCity} from './popstar-city.mjs';

// A rising pop star: a song out every four weeks from early January.
function career(weeks,{fans=2e6,genre='Pop',seed=7}={}){
 const s=popstarCity(C.createClassicGame({name:'Nova',seed,startDate:'2025-01-06T12:00:00Z',genre}));s.player.pronoun='she';s.player.money=5e7;
 for(let w=0;w<weeks;w++){
  if(w%4===0)C.createTrack(s,'Song '+w);
  for(const p of [...s.packages.unreleased]){try{C.releaseTrack(s,p.id);}catch{}}
  M.setAudience(s,fans);C.nextWeek(s);
 }
 return s;
}

test('every show sends nominations about four weeks ahead and opens on its own night',()=>{
 const s=career(18);// mid-May, Billboard (May 17) is a few weeks out
 const st=s.awardShows.shows.billboard;
 assert.equal(st.generated,true);assert.equal(st.year,2025);
 assert.ok(st.categories.length>=5);
 for(const c of st.categories){assert.ok(c.nominees.length>=2&&c.nominees.length<=5);assert.ok(c.nominees.some(n=>n.id===c.winner.id));}
 // the BRITs and iHeartRadio already happened earlier in the year
 assert.ok(['brits','iheart'].every(id=>s.awardShows.shows[id].generated));
 while(!A.awardShowReady(s,'billboard'))C.nextWeek(s);
 assert.ok(K.readyCeremonies(s).includes('billboard'));
 const v=K.ceremonyView(s,'billboard');
 assert.equal(v.name,'Billboard Music Awards');
 assert.ok(v.categories.every(c=>c.winner>=0&&c.winner<c.nominees.length));
});

test('nominees are the year\'s strongest acts, and acts with no release this year are left out',()=>{
 const s=career(18);
 for(const c of s.awardShows.shows.billboard.categories){
  for(let i=1;i<c.nominees.length;i++)assert.ok(c.nominees[i-1].score>=c.nominees[i].score);
  for(const n of c.nominees.filter(n=>!n.isPlayer&&c.kind==='artist'))
   assert.ok(s.npcPackages.released.some(p=>p.collaborators?.[0]?.id===n.npcId),`${n.name} released something this year`);
 }
});

test('winning hands out a trophy and a speech at The Grand Hall; the speech is used up once given',()=>{
 const s=career(18);
 while(!A.awardShowReady(s,'billboard'))C.nextWeek(s);
 const st=s.awardShows.shows.billboard,c=st.categories[0];
 const me={id:'player',name:'Nova',artist:'Nova',isPlayer:true,score:99};
 c.nominees[0]=me;c.winner=me;
 assert.equal(St.placeMoves(s,'events').some(m=>A.SPEECH_MOVES.has(m.id)),false,'no speech before a win');
 const won=K.finishCeremony(s,'billboard');
 assert.deepEqual(won,[`${c.title} - Billboard Music Awards 2025`]);
 assert.ok(s.player.awards.includes(won[0]));
 const speech=St.placeMoves(s,'events').find(m=>m.id==='events.speech');
 assert.ok(speech,'the speech shows up after the win');
 assert.match(speech.title,new RegExp(c.title.replace(/[()]/g,'.')));
 assert.equal(A.stageShow(s).title,'Billboard Music Awards');
 St.doMove(s,'events.speech','events');
 assert.equal(A.pendingSpeech(s),null);
 assert.throws(()=>St.doMove(s,'events.moving-speech','events'),/Win an award first/);
});

test('a loss in the room is remembered for the Snubbed story, Grammys included',()=>{
 const s=career(18);
 while(!A.awardShowReady(s,'billboard'))C.nextWeek(s);
 const c=s.awardShows.shows.billboard.categories[0],other=c.nominees.find(n=>!n.isPlayer);
 c.nominees[c.nominees.length-1]={id:'player',name:'Nova',artist:'Nova',isPlayer:true,score:1};c.winner=other;
 K.finishCeremony(s,'billboard');
 assert.equal(s.awardShows.recent.lost.trophy,c.title);
 assert.equal(s.awardShows.recent.lost.winner,other.artist);
});

test('an unwatched ceremony is settled once its week is over and a new year starts fresh',()=>{
 const s=career(30);// past the BRITs, iHeartRadio, Billboard and BET without watching
 for(const id of ['brits','iheart','billboard','bet'])assert.equal(s.awardShows.shows[id].viewed,true,id);
 assert.deepEqual(K.readyCeremonies(s).filter(id=>['brits','iheart','billboard'].includes(id)),[]);
});

test('the stage screen names a show that is on, or nothing outside award weeks',()=>{
 const s=career(2);
 s.star.happenings.events='the BET Awards|Megan Thee Stallion, SZA';
 assert.deepEqual(A.stageShow(s),{title:'BET Awards',year:2025,sub:'Live from The Grand Hall'});
 s.star.happenings.events='a bridal fair';
 assert.equal(A.stageShow(s),null);
});

// ---- a night is on for its own week only, and never plays late ----
const snubCards=s=>(s.star.drama?.notices||[]).filter(n=>n.scene==='snub-ask');
const loseIn=(s,id)=>{const c=s.awardShows.shows[id].categories[0],other=c.nominees.find(n=>!n.isPlayer);
 c.nominees[c.nominees.length-1]={id:'player',name:'Nova',artist:'Nova',isPlayer:true,score:1};c.winner=other;return c;};

test('every show is on for exactly one week, then settles quietly by mail with no speech and no Snubbed scene',()=>{
 for(const show of A.AWARD_SHOWS){
  const s=career(1);
  while(!A.awardShowReady(s,show.id))C.nextWeek(s);
  const week=s.week,c=loseIn(s,show.id),me={id:'player',name:'Nova',artist:'Nova',isPlayer:true,score:99};
  // also win the second category, so there is a trophy to mail
  const c2=s.awardShows.shows[show.id].categories[1];if(c2){c2.nominees[0]=me;c2.winner=me;}
  assert.ok(K.readyCeremonies(s).includes(show.id),`${show.id} on in its week`);
  C.nextWeek(s);
  assert.equal(s.week,week+1);
  assert.equal(A.awardShowReady(s,show.id),false,`${show.id} is off the week after`);
  assert.equal(s.awardShows.shows[show.id].viewed,true,`${show.id} settled`);
  assert.equal(s.awardShows.recent.missed,true);
  assert.equal(A.pendingSpeech(s),null,'no speech for a night you skipped');
  assert.ok(s.mail.some(m=>m.subject===`${s.awardShows.shows[show.id].year} ${show.name} results`),`${show.id} results by mail`);
  if(c2)assert.ok(s.player.awards.includes(A.trophyName(show,s.awardShows.shows[show.id].year,c2.title)),'the trophy still counts');
  for(let i=0;i<6;i++){assert.equal(snubCards(s).length,0,`no late ${show.id} snub`);C.nextWeek(s);}
  assert.throws(()=>K.finishCeremony(s,show.id),/not on this week/);
 }
});

test('a night left over from an older save is not watchable weeks late and never plays its scene',()=>{
 const s=career(1);
 while(!A.awardShowReady(s,'iheart'))C.nextWeek(s);
 loseIn(s,'iheart');
 // the old rules kept the night open for three weeks: jump the date as if it had been left that long
 const d=new Date(s.date);d.setUTCDate(d.getUTCDate()+14);s.date=d.toISOString();
 assert.equal(A.awardShowReady(s,'iheart'),false);
 assert.deepEqual(K.readyCeremonies(s),[]);
 assert.equal(A.stageShow(s)?.sub==='Live tonight',false);
 C.nextWeek(s);
 assert.equal(s.awardShows.shows.iheart.viewed,true);
 for(let i=0;i<4;i++){assert.equal(snubCards(s).length,0);C.nextWeek(s);}
});

test('watching a loss plays the Snubbed scene that same week, once, and the night cannot be watched twice',()=>{
 let fired=0;
 for(let seed=1;seed<=12;seed++){
  const s=career(1,{seed});
  while(!A.awardShowReady(s,'iheart'))C.nextWeek(s);
  const week=s.week,c=loseIn(s,'iheart');
  K.finishCeremony(s,'iheart');
  assert.throws(()=>K.finishCeremony(s,'iheart'),/not on this week|no ceremony/);
  const now=snubCards(s);
  assert.ok(now.length<=1);
  if(now.length){fired++;assert.equal(now[0].week,week);assert.equal(now[0].facts.trophy,c.title);}
  // nothing more turns up for this night in the weeks after
  const keys=new Set(now.map(n=>n.key));
  for(let i=0;i<6;i++){C.nextWeek(s);assert.ok(snubCards(s).every(n=>keys.has(n.key)),`seed ${seed}: no late snub`);}
 }
 assert.ok(fired>0,'the scene plays for some nights');
});

test('the Grammys are on for their own week only and settle by mail once it is over',()=>{
 const s=popstarCity(C.createClassicGame({name:'Nova',seed:3,startDate:'2026-12-28T12:00:00Z',genre:'Pop'}));
 for(let i=0;i<12&&!K.grammyCeremonyReady(s);i++)C.nextWeek(s);
 assert.ok(K.grammyCeremonyReady(s));
 const d=new Date(s.date);assert.equal(d.getUTCMonth(),1);assert.ok(d.getUTCDate()>=15&&d.getUTCDate()<22);
 C.nextWeek(s);
 assert.equal(K.grammyCeremonyReady(s),false);
 assert.equal(s.grammy.viewed,true);
 assert.equal(s.awardShows.recent.missed,true);
 assert.equal(A.pendingSpeech(s),null);
 assert.throws(()=>K.finishCeremony(s,'grammys'),/not on this week/);
});
