import test from 'node:test';
import {popstarCity} from './popstar-city.mjs';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as D from '../classic-drama.js';
import * as St from '../classic-stories.js';
import * as Cal from '../classic-calendar.js';
import {weekLabel} from '../classic-dates.js';

const game=(seed=7,xp=1500)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=5e6;S.ensureStar(s);s.star.xp={fame:xp,celebrity:xp,starQuality:xp};D.ensureDrama(s);St.ensureStories(s);return s;};
// Popstar's storylines (a showmance, the trailer, the royal wedding) play where they still live: Poppywood.
const popGame=(...a)=>{const s=game(...a);popstarCity(s);S.ensureStar(s);return s;};
const week=s=>{s.energy.current=s.energy.max;return C.nextWeek(s);};
const offer=(s,id,extra={})=>{const o={key:s.star.nextOffer++,id,tier:0,from:'test',place:S.opportunity(id).place,expires:s.week+2,...extra};s.star.offers.push(o);return o;};
const dated=(s,id,on,day,extra={})=>Cal.dateOffer(offer(s,id,extra),on,day);
const clearStories=s=>{s.star.stories.next=1e9;};

test('a showmance books all three dates up front, each in a later week than the one before',()=>{
 let checked=0;
 for(let seed=1;seed<40&&checked<5;seed++){
  const s=popGame(seed);clearStories(s);
  if(!St.startStory(s,'pr'))continue;
  const st=St.activeStories(s).find(x=>x.id==='pr');
  St.answer(s,st.key,'yes');
  const dates=s.star.offers.filter(o=>o.story===st.key).sort((a,b)=>a.on-b.on);
  assert.equal(dates.length,St.PR_DATES,'every date is on the list at once');
  assert.ok(dates[0].on>=s.week+1&&dates[0].on<=s.week+3,'the first is one to three weeks out');
  for(let i=1;i<dates.length;i++)assert.ok(dates[i].on>dates[i-1].on,'never two in the same week');
  for(const d of dates){assert.equal(d.expires,d.on+1);assert.throws(()=>S.showUp(s,d.key,d.place),/Come back that week/);}
  assert.ok(dates.at(-1).on-s.week>=3,'three dates take at least three weeks');
  checked++;
 }
 assert.ok(checked>=3,'enough seeds start a showmance');
});

test('the showmance plays out across the weeks: each date only in its own week',()=>{
 let finished=0;
 for(let seed=1;seed<60&&!finished;seed++){
  const s=popGame(seed);clearStories(s);
  if(!St.startStory(s,'pr'))continue;
  const st=St.activeStories(s).find(x=>x.id==='pr');St.answer(s,st.key,'yes');
  const weeks=[];let ok=true;
  for(let i=0;i<St.PR_DATES;i++){
   const next=s.star.offers.filter(o=>o.story===st.key).sort((a,b)=>a.on-b.on)[0];
   if(!next){ok=false;break;}// exposed by the gossip pages, or a clash ended it
   while(s.week<next.on)week(s);
   if(!s.star.offers.includes(next)){ok=false;break;}
   s.star.drama.bans={};s.star.drama.jail=null;
   S.showUp(s,next.key,next.place);weeks.push(s.week);
  }
  if(!ok)continue;
  assert.equal(new Set(weeks).size,St.PR_DATES,'three dates, three different weeks');
  assert.ok(!St.activeStories(s).some(x=>x.key===st.key),'the showmance is over');
  finished++;
 }
 assert.ok(finished,'a showmance gets played to the end');
});

test('re-record and leak sessions are spread out too',()=>{
 const s=game(3,6000);clearStories(s);
 const st={key:s.star.nextOffer++,id:'masters',stage:'asked',until:s.week+1,songs:['A','B','C'],buyer:{name:'Someone'},price:1};
 s.star.stories.list.push(st);
 St.answer(s,st.key,'rerecord','Mine');
 const sessions=s.star.offers.filter(o=>o.story===st.key).sort((a,b)=>a.on-b.on);
 assert.equal(sessions.length,St.RERECORD_SESSIONS);
 assert.equal(new Set(sessions.map(o=>o.on)).size,St.RERECORD_SESSIONS,'one session a week at most');
 assert.ok(sessions[0].on>s.week);
});

test('calls come in for a set night, from this week to three weeks out',()=>{
 const s=game(11);clearStories(s);const leads=new Map();
 for(let i=0;i<60;i++){
  s.star.offers=[];
  S.starInternals.callLater(s,S.starInternals.makeOffer(s,S.opportunity('festival-slot'),0,'test'));
  week(s);
  const o=s.star.offers.find(x=>x.from==='test');assert.ok(o,'the call came in');
  const lead=Cal.isDated(o)?o.on-s.week:0;leads.set(lead,(leads.get(lead)||0)+1);
  if(Cal.isDated(o)){assert.equal(o.expires,o.on+1);assert.ok(o.day>=0&&o.day<7);}
  else assert.equal(o.expires,s.week+2,'an open call lasts this week and next');
 }
 for(const lead of leads.keys())assert.ok(lead>=0&&lead<=3,`lead ${lead}`);
 assert.ok(leads.get(0)>0&&leads.get(0)<30,'some are for this week, most are not');
 for(const lead of [1,2,3])assert.ok(leads.get(lead)>0,`some are ${lead} weeks out`);
});

test('an upcoming booking shows its week and stays off the place until then',()=>{
 const s=game();
 const o=dated(s,'festival-slot',s.week+2,5);
 const info=S.allOffers(s).find(x=>x.key===o.key);
 assert.equal(info.upcoming,true);assert.equal(info.weeksAway,2);
 assert.equal(info.when,`Sat, ${weekLabel(s,s.week+2)}`);
 assert.match(info.whenText,/^Saturday, (1st|2nd|3rd|4th|last) week of [A-Z][a-z]+( \d{4})?, in 2 weeks$/);
 assert.ok(!S.offersAt(s,o.place).some(x=>x.key===o.key));
 // Not on the schedule until you say yes: until then it's waiting for an answer.
 assert.ok(!S.schedule(s).some(w=>w.offers.some(x=>x.key===o.key)));
 assert.ok(S.awaitingAnswer(s).some(x=>x.key===o.key));
 S.book(s,o.key);
 assert.ok(!S.awaitingAnswer(s).some(x=>x.key===o.key));
 const sched=S.schedule(s);assert.equal(sched.at(-1).week,s.week+2);assert.ok(sched.at(-1).offers.some(x=>x.key===o.key));
 assert.match(S.callLines(s,o).at(-1),/Saturday, (1st|2nd|3rd|4th|last) week of [A-Z][a-z]+( \d{4})?, in 2 weeks\. Are you in\?$/);
});

test('two bookings on the same night: with the energy, you can show up to both',()=>{
 const s=game();clearStories(s);
 const a=dated(s,'festival-slot',s.week,5),b=dated(s,'tv-appearance',s.week,5,{booked:true});
 s.player.energy=s.player.maxEnergy||100;
 const r=S.showUp(s,a.key,a.place);
 assert.equal(r.clashed.length,0,'nothing is lost');
 assert.ok(!b.clashed,'the other booking is still on');
 assert.ok(S.offerInfo(s,b).clashed===null);
 s.player.energy=s.player.maxEnergy||100;
 assert.doesNotThrow(()=>S.showUp(s,b.key,b.place));
});

test('a save with a booking lost to an old clash gets it back',()=>{
 const s=game();clearStories(s);
 const b=dated(s,'tv-appearance',s.week,5,{booked:true});b.clashed='Something else';
 S.ensureStar(s);
 assert.ok(!b.clashed);
});

test('a booking on a tour night clashes with the show: move it or let it go',()=>{
 const s=game();
 s.packages.released.push({id:'tour-x',name:'Night Drive Tour',type:'Promotional Tours',isFinished:false,sales:{shows:[{venue:'The Forum',week:s.week,status:'on sale'}]}});
 assert.deepEqual(Cal.tourNights(s,s.week).map(n=>n.day),[5],'one show a week is Saturday');
 const o=dated(s,'festival-slot',s.week,5,{booked:true});
 assert.equal(S.offerInfo(s,o).clashes[0].kind,'tour');
 assert.throws(()=>S.showUp(s,o.key,o.place),/on stage with Night Drive Tour/);
 const r=S.moveOffer(s,o.key);
 assert.equal(o.moved,true);
 if(r.moved){assert.ok(o.on>s.week);assert.equal(o.expires,o.on+1);}
 else assert.equal(o.on,s.week,'they said no, so it stays put');
 assert.throws(()=>S.moveOffer(s,o.key),/already/);
 s.packages.released=s.packages.released.filter(p=>p.id!=='tour-x');
});

test('a storyline date always moves, for a little Celebrity; court dates never move',()=>{
 const s=game();
 const st={key:s.star.nextOffer++,id:'pr',stage:'on',co:{id:null,name:'Someone'},payer:'label',fee:1,dates:3,done:0,total:1,order:['pr-club']};
 s.star.stories.list.push(st);
 const date=dated(s,'pr-club',s.week+1,5,{story:st.key,booked:true});
 const xp=s.star.xp.celebrity,r=S.moveOffer(s,date.key);
 assert.equal(r.moved,true);assert.ok(date.on>=s.week+2);assert.ok(s.star.xp.celebrity<xp);
 const court=dated(s,'dna-test',s.week+1,2,{story:st.key,booked:true});
 assert.throws(()=>S.moveOffer(s,court.key),/court/);
});

test('cancelling something you said yes to costs a little; passing on an offer costs nothing',()=>{
 const s=game(),kylie=S.STAR.celebrities.find(c=>c.grade==='D');
 s.star.circle[kylie.id]={name:kylie.name,grade:kylie.grade,bond:3,tie:'friends'};
 const xp=s.star.xp.celebrity;
 S.pass(s,offer(s,'festival-slot').key);
 assert.equal(s.star.xp.celebrity,xp);
 const r=S.pass(s,offer(s,'festival-slot',{booked:true,caller:{id:kylie.id,name:kylie.name}}).key);
 assert.ok(s.star.xp.celebrity<xp);assert.equal(s.star.circle[kylie.id].bond,2);assert.match(r.text,/cancelled/);
});

test('nights out pile up at the end of the week, so a busy week clashes',()=>{
 const s=game();const count=[0,0,0,0,0,0,0];
 for(let i=0;i<2000;i++)count[Cal.rollNight(s)]++;
 assert.ok(count[4]+count[5]>count[0]+count[1]+count[2]+count[6],'Friday and Saturday are the busy nights');
 assert.ok(count.every(n=>n>0),'any night can happen');
 const avoid=new Set([4,5]);for(let i=0;i<200;i++)assert.ok(!avoid.has(Cal.rollNight(s,avoid)));
});

test('opportunities lean toward the sooner weeks',()=>{
 const odds=list=>Object.fromEntries(list.map(([w,p])=>[w,Math.round(p*100)]));
 assert.deepEqual(odds(Cal.CALL_LEADS),{0:20,1:40,2:28,3:12});
 assert.deepEqual(odds(Cal.STORY_LEADS),{1:55,2:35,3:10});
 assert.deepEqual(odds(Cal.STEP_GAPS),{1:50,2:40,3:10});
 assert.deepEqual(odds(S.IN_PERSON_LEADS),{1:48,2:34,3:18});
 for(const list of [Cal.CALL_LEADS,Cal.STORY_LEADS,Cal.STEP_GAPS,S.IN_PERSON_LEADS])assert.ok(Math.abs(list.reduce((a,[,p])=>a+p,0)-1)<1e-9);
});
