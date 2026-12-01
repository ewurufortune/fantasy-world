// Nothing goes on your schedule until you say yes. Calls wait for an answer, cost nothing if they run out, and a deal
// with several dates says how many it books and labels each one as part of the deal.
import test from 'node:test';
import {popstarCity} from './popstar-city.mjs';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as D from '../classic-drama.js';
import * as St from '../classic-stories.js';
import * as L from '../classic-love.js';

const game=(seed=7,xp=6000)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=5e8;S.ensureStar(s);s.star.xp={fame:xp,celebrity:xp,starQuality:xp};D.ensureDrama(s);St.ensureStories(s);return s;};
// Popstar's storylines (a showmance, the trailer, the royal wedding) play where they still live: Poppywood.
const popGame=(...a)=>{const s=game(...a);popstarCity(s);S.ensureStar(s);return s;};
const week=s=>{s.energy.current=s.energy.max;return C.nextWeek(s);};
const askOf=s=>D.notices(s).find(n=>n.kind==='story'&&D.waitsForAnswer(s,n));
const celeb=grade=>S.STAR.celebrities.find(c=>c.grade===grade);

test('a call that comes in waits for an answer and is not on the schedule until you say yes',()=>{
 const s=game();
 const made=S.starInternals.callLater(s,S.starInternals.makeOffer(s,S.opportunity('festival-slot'),0,'test'));
 week(s);
 const call=s.star.offers.find(o=>o.key===made.key);
 assert.ok(call,'the call came in');
 assert.equal(call.booked,undefined,'calls arrive unbooked');
 assert.ok(S.awaitingAnswer(s).some(x=>x.key===call.key));
 assert.ok(!S.schedule(s).some(w=>w.offers.some(x=>x.key===call.key)));
 S.book(s,call.key);
 assert.ok(S.schedule(s).some(w=>w.offers.some(x=>x.key===call.key)));
 assert.ok(!S.awaitingAnswer(s).some(x=>x.key===call.key));
});

test('a partner\'s date plan you never answered runs out without hurting the relationship',()=>{
 const run=(offer,yes)=>{
  const s=game(),c=celeb('D');
  s.star.circle[c.id]={name:c.name,grade:c.grade,bond:3,tie:'dating'};s.star.partner=c.id;s.star.partnerSince=s.week;L.ensureLove(s);
  if(offer){const o=S.starInternals.offerNow(s,S.starInternals.makeOffer(s,S.opportunity('date-dinner'),0,`plan:${c.id}`,{extra:{who:{id:c.id,name:c.name,grade:c.grade}}}));o.expires=s.week+1;if(yes)S.book(s,o.key);}
  // Just the love-life week, so nothing else that happens in a week moves the heart.
  s.week++;L.loveWeek(s,{});return L.heartOf(s,c.id);
 };
 const none=run(false),ignored=run(true,false),stood=run(true,true);
 assert.equal(ignored,none,'no heart lost for a call you never said yes to');
 assert.ok(stood<none,'a date you said yes to and skipped still stings');
});

test('the key to the city asks first, and declining books nothing',()=>{
 for(const pick of ['decline','accept']){
  const s=game(3,1e7);St.ensureStories(s);s.star.stories.seenTier=3;
  week(s);
  const ask=askOf(s);
  assert.ok(ask&&ask.scene==='honours-ask','the mayor asks');
  assert.ok(!s.star.offers.some(o=>o.id==='honours-ceremony'),'nothing booked before you answer');
  St.answer(s,ask.story,pick);
  assert.equal(s.star.offers.some(o=>o.id==='honours-ceremony'),pick==='accept');
 }
});

test('a showmance says how many dates it books, and each date is labelled as part of it',()=>{
 let s=null;
 for(let seed=1;seed<=8&&!s;seed++){const g=popGame(seed);g.star.partner=null;if(St.storyCan(g,'pr')&&St.startStory(g,'pr'))s=g;}
 assert.ok(s,'a showmance starts');
 const ask=askOf(s),yes=St.choices(ask).find(c=>c.pick==='yes');
 assert.match(yes.label,/books 3 dates/);
 assert.ok(!s.star.offers.some(o=>o.story===ask.story),'nothing booked before yes');
 St.answer(s,ask.story,'yes');
 const dates=s.star.offers.filter(o=>o.story===ask.story).sort((a,b)=>a.step-b.step);
 assert.equal(dates.length,3);
 dates.forEach((o,i)=>{assert.equal(o.step,i+1);assert.equal(o.steps,3);assert.match(S.offerFrom(o),new RegExp(`Date ${i+1} of 3 · part of your showmance with`));});
});

test('re-record and leak answers say how many sessions they book',()=>{
 assert.match(St.choices({scene:'masters-ask',facts:{sessions:4,price:1,count:3}}).find(c=>c.pick==='rerecord').label,/books 4 sessions/);
 assert.match(St.choices({scene:'leak-ask',facts:{sessions:2}}).find(c=>c.pick==='rush').label,/books 2 sessions/);
});

test('the tax audit is the one summons that books itself, and says so',()=>{
 let s=null;
 for(let seed=1;seed<=8&&!s;seed++){const g=game(seed);if(St.storyCan(g,'tax')&&St.startStory(g,'tax'))s=g;}
 assert.ok(s,'an audit starts');
 const o=s.star.offers.find(x=>x.id==='tax-audit');
 assert.ok(o);
 assert.match(S.offerFrom(o),/summons/);
});
