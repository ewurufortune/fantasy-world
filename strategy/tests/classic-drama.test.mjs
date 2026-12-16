import test from 'node:test';
import {popstarCity} from './popstar-city.mjs';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as D from '../classic-drama.js';
import * as St from '../classic-stories.js';
import * as K from '../classic-drama-cards.js';
import {DRAMA} from '../classic-data/drama.js';

// Poppywood's trouble: lawsuits and all. Vice City's own is in classic-vice-trouble.test.mjs.
const game=(seed=7,xp=1500)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=5e6;popstarCity(s);S.ensureStar(s);s.star.xp={fame:xp,celebrity:xp,starQuality:xp};D.ensureDrama(s);St.ensureStories(s);return s;};
const week=s=>{s.energy.current=s.energy.max;return C.nextWeek(s);};
const celeb=grade=>S.STAR.celebrities.find(c=>c.grade===grade);
const kinds=s=>D.notices(s).map(n=>n.kind);
const clear=s=>{for(const n of D.notices(s))if(!D.waitsForAnswer(s,n))D.seeNotice(s,n.key);};
// Every notice has a card with real words on it.
// And one with a person behind it plays as a scene, in a room the scene player has, with a reaction to every answer.
const ROOMS=new Set(['office','recording','talkshow','podcast','backstage','livingroom','redcarpet','bedroom','club','street','musicvideo','awards','velour-floor','velour-vip','police','police-cell','courtroom','courthouse-steps','yacht-deck','yacht-salon','jet-cabin','landmark-wellness-suite']);
const sceneOk=(s,n)=>{const sc=K.noticeScene(s,n);if(!sc)return;const what=`${n.kind}/${n.scene||n.event||''}`;
 assert.ok(ROOMS.has(sc.location),`${what} room ${sc.location}`);assert.ok(sc.who.name&&sc.beats.length,`${what} scene`);
 for(const b of sc.beats)assert.doesNotMatch(b.text,/undefined|\bNaN\b|\{[a-z]+\}/i,`${what}: ${b.text}`);
 const picks=new Set((sc.card.choices||[]).map(c=>c.pick));for(const k of Object.keys(sc.after))assert.ok(picks.has(k),`${what} reacts to ${k}, an answer it has`);};
const cardsOk=s=>{for(const n of D.notices(s)){const c=K.noticeCard(s,n);assert.ok(c.who.name&&c.lines.length&&c.deal.title,`${n.kind} card`);for(const l of c.lines)assert.doesNotMatch(l,/undefined|\bNaN\b|\{[a-z]+\}/i,`${n.kind}: ${l}`);sceneOk(s,n);}};

test('the 2.5 data comes across: rival moves, 🔥 pins, trouble, contacts, events and storyline bookings',()=>{
 assert.equal(DRAMA.npcMoves.length,19);
 assert.equal(DRAMA.clapbacks.length,18);
 assert.equal(DRAMA.triggers.length,8);
 assert.equal(DRAMA.relations.length,10);
 assert.equal(DRAMA.events.length,25);
 assert.equal(DRAMA.storyOpportunities.length,21);
 for(const c of DRAMA.clapbacks)assert.ok(S.place(c.place),`${c.id} is somewhere in Classic`);
 for(const o of DRAMA.storyOpportunities)assert.ok(S.place(o.place),`${o.id} plays at ${o.place}`);
 // The crypto radio spot was removed for App Review (no gambling or speculation), so 18 storylines start.
 assert.equal(St.STORYLINES.length,18);
 assert.ok(!St.STORYLINES.includes('crypto'));
});

test('a rival hits back each week, an unanswered hit goes to them, and a 🔥 pin answers it',()=>{
 const s=game(8),c=celeb('B');
 D.startFeud(s,{id:c.id,name:c.name});
 s.star.drama.feuds[0].started=s.week+10;// This plays out rounds, not the three-week limit (tested below).
 assert.ok(D.isFeuding(s,c.id));
 const total=()=>s.star.xp.celebrity+s.star.xp.fame+s.star.xp.starQuality,before=total();
 week(s);
 assert.ok(kinds(s).includes('feud-hit'),'they hit you');
 assert.ok(total()<before,'and it costs XP overall');
 cardsOk(s);
 // Ignore it, and the round is theirs.
 clear(s);week(s);
 assert.ok(D.notices(s).some(n=>n.kind==='feud-reply'&&n.ignored));
 // Answer the next one from the studio.
 clear(s);
 const f=s.star.drama.feuds[0];if(!f.pending){f.next=s.week;week(s);}
 // A diss track needs a song out first; every other pin works straight away.
 assert.ok(D.clapbacksAt(s,'studio').some(x=>x.kind==='diss'&&x.locked));
 const at=['club','events','backlot','arena','label','home'].find(pl=>D.clapbacksAt(s,pl).some(x=>!x.locked&&!x.wait));
 const pin=D.clapbacksAt(s,at).find(x=>!x.locked&&!x.wait);
 assert.ok(pin,'a 🔥 pin somewhere in town');
 const r=D.fireBack(s,pin.id,at,c.id,'Receipts');
 assert.equal(r.kind,'clapback');
 assert.ok(D.notices(s).some(n=>n.kind==='feud-reply'&&!n.ignored));
 assert.equal(s.star.drama.feuds[0]?.pending??null,null,'their hit is answered');
 cardsOk(s);
});

test('you can start a feud with someone you know, and they stop talking to you until a truce',()=>{
 const s=game(),c=celeb('C');
 s.star.circle[c.id]={name:c.name,grade:c.grade,bond:2,tie:'acquainted'};
 assert.ok(S.socialOptions(s,c.id).some(x=>x.id==='feud'));
 const r=D.pickFight(s,c.id,null);
 assert.equal(r.social,'feud');assert.ok(D.isFeuding(s,c.id));
 assert.deepEqual(S.socialOptions(s,c.id).map(x=>x.id),['makeup']);
 assert.throws(()=>S.social(s,'chat',c.id),/feuding/);
 let landed=false;for(let i=0;i<30&&!landed;i++){s.star.drama.feuds[0].truceWeek=-1;landed=D.tryTruce(s,c.id).landed;}
 assert.ok(landed,'a truce lands sooner or later');
 assert.ok(!D.isFeuding(s,c.id));
});

test('a lawsuit goes to court next week: face the judge, settle, or lose by not turning up',()=>{
 const s=game();
 D.consequence(s,'lawsuit',{why:'you missed their party',plaintiff:'The promoter'});
 let [c]=D.cases(s);assert.equal(c.kind,'civil');assert.ok(c.claim>0);
 assert.throws(()=>D.hearing(s,c.key,'court'),/next week/);
 assert.throws(()=>D.hearing(s,c.key,'club'),/courthouse/i);
 week(s);
 const r=D.hearing(s,c.key,'court');
 assert.ok(['dismissed','liable'].includes(r.verdict));
 assert.equal(D.cases(s).length,0);
 assert.ok(kinds(s).includes('verdict'));cardsOk(s);
 // Settle the next one.
 D.consequence(s,'lawsuit',{why:'a contract dispute'});[c]=D.cases(s);
 const money=s.player.money;D.settleCase(s,c.key,'court');
 assert.equal(s.player.money,money-c.settle);assert.equal(D.cases(s).length,0);
 // Skip the third.
 D.consequence(s,'lawsuit',{why:'unpaid fees'});[c]=D.cases(s);
 const cash=s.player.money;week(s);week(s);
 assert.ok(kinds(s).includes('judgment'));assert.equal(s.player.money<cash,true);
});

test('skip a criminal court date and the police pick you up; bail or time gets you out',()=>{
 const s=game();
 D.consequence(s,'charges',{why:'a brawl',trigger:'messy'});
 week(s);week(s);
 assert.ok(kinds(s).includes('warrant'));
 assert.ok(D.troubleStatus(s).chip.includes('Wanted'));
 const r=D.arrive(s,'club');
 assert.equal(r.arrested,true);
 assert.ok(s.star.drama.jail);
 assert.match(D.barredFrom(s,'club'),/cell/);
 assert.throws(()=>S.doMove(s,S.placeMoves(s,'club')[0].id,'club'),/cell/);
 assert.equal(D.barredFrom(s,'police'),'');
 const money=s.player.money;D.postBail(s,'police');
 assert.equal(s.star.drama.jail,null);assert.ok(s.player.money<money);
 cardsOk(s);
 D.consequence(s,'arrest',{why:'a scene outside the club'});
 D.serveTime(s,'police');assert.equal(s.star.drama.jail,null);assert.equal(s.energy.current,0);
});

test('penance work is done in shifts from the Gold Cloaks\' barracks; leave it and a warrant goes out',()=>{
 const s=game();
 D.consequence(s,'service',{why:'your conviction'});
 // More than one shift's worth, whatever the roll, so there's still service left after the first shift.
 s.star.drama.service.hours=Math.max(8,s.star.drama.service.hours);
 const hours=s.star.drama.service.hours;
 const r=D.doService(s,'police');assert.equal(r.hours,Math.min(4,hours));
 assert.throws(()=>D.doService(s,'club'),/Penance work starts at/);
 week(s);week(s);
 assert.equal(s.star.drama.service,null);assert.ok(s.star.drama.warrant);
});

test('a ban keeps you out of a place for the week',()=>{
 const s=game();
 s.star.drama.bans.club=s.week+1;
 assert.match(D.barredFrom(s,'club'),/banned/i);
 assert.throws(()=>D.arrive(s,'club'),/banned/i);
 week(s);
 assert.equal(D.barredFrom(s,'club'),'');
});

test('saying yes and never showing up gets you in trouble',()=>{
 const s=game(3);
 for(let i=0;i<12&&!S.allOffers(s).some(o=>!o.story);i++){for(const m of S.placeMoves(s,'studio')){try{S.doMove(s,m.id,'studio');}catch{}}week(s);}
 const o=S.allOffers(s).find(x=>!x.story);assert.ok(o,'an offer comes in');
 S.book(s,o.key);clear(s);
 const before=Object.values(s.star.drama.counts).reduce((a,b)=>a+b,0),n=s.star.drama.notices.length;
 // Play on until the night has come and gone (offers can be dated a couple of weeks out).
 for(let i=0;i<8&&(i<2||s.week<=o.expires);i++)week(s);
 assert.ok(!S.allOffers(s).some(x=>x.key===o.key));
 assert.ok(s.star.drama.notices.length>n||Object.values(s.star.drama.counts).reduce((a,b)=>a+b,0)>before,'the no-show has consequences');
});

test('contacts can soften trouble once you know them',()=>{
 const s=game();
 s.star.drama.counts.lawyer=1;
 D.consequence(s,'lawsuit',{why:'a contract dispute'});
 const n=D.notices(s).find(x=>x.kind==='lawsuit');
 const fixers=D.fixersFor(s,n);
 assert.ok(Array.isArray(fixers));
 for(const f of fixers.slice(0,1)){const r=D.callContact(s,f.id,n.key);assert.ok(r.name&&r.line);}
});

test('drama rolls its own dice: the charts and the rest of the week play out the same',()=>{
 const s=game(),r=s.rng;
 for(let i=0;i<20;i++)D.trigger(s,'messy',{why:'testing'});
 assert.equal(s.rng,r);
});

test('random events find you when you are out, and leave a quiet week at home alone',()=>{
 const idle=game(5);
 for(let i=0;i<15;i++){week(idle);clear(idle);}
 assert.equal(idle.star.drama.counts.event??0,0);
 let seen=0;
 for(let seed=1;seed<=6;seed++){
  const s=game(seed);
  for(let i=0;i<15;i++){for(const p of S.placesHere(s))for(const m of S.placeMoves(s,p.id).slice(0,1)){try{S.doMove(s,m.id,p.id);}catch{}}seen+=D.notices(s).filter(n=>n.kind==='event'||n.kind==='scandal').length;cardsOk(s);clear(s);week(s);}
 }
 assert.ok(seen>0,'something happens to a busy star');
});

test('every storyline that can start asks, takes each answer, and settles if ignored',()=>{
 const started=new Set();
 for(const id of St.STORYLINES.filter(x=>!['snub','honours','rehab','leak','thrown'].includes(x))){
  for(let seed=1;seed<=4;seed++){
   const s=game(seed,6000);s.player.pronoun='he';s.player.money=5e8;
   if(!St.storyCan(s,id)||!St.startStory(s,id))continue;
   started.add(id);
   const ask=D.notices(s).find(n=>n.kind==='story'&&D.waitsForAnswer(s,n));
   cardsOk(s);
   if(!ask)break;
   const choices=St.choices(ask);assert.ok(choices.length>=2,`${id} has choices`);
   const pick=choices[seed%choices.length];
   const r=St.answer(s,ask.story,pick.pick,pick.prompt?'Mine':undefined);
   assert.equal(typeof r.text,'string',`${id}/${pick.pick}`);
   cardsOk(s);
   // Play it out: show up to anything it booked, then let the weeks pass.
   for(let w=0;w<4;w++){for(const o of S.allOffers(s).filter(o=>o.story&&!o.away)){try{S.showUp(s,o.key,o.place);}catch{}}clear(s);week(s);cardsOk(s);}
   break;
  }
 }
 for(const id of ['pr','old','regime','vote','benefit','tax'])assert.ok(started.has(id),`${id} starts`);
 assert.ok(!started.has('crypto'),'the crypto storyline never starts');
 // Ignored: the card goes and the choice is made for you.
 const s=game(2,6000);assert.ok(St.startStory(s,'regime'));
 week(s);
 assert.ok(!D.notices(s).some(n=>n.kind==='story'&&D.waitsForAnswer(s,n)));
});

test('a showmance is the other star asking you in person, whichever of you is bigger',()=>{
 let s=null;for(let seed=1;seed<=8&&!s;seed++){const g=game(seed,6000);if(St.storyCan(g,'pr')&&St.startStory(g,'pr'))s=g;}
 assert.ok(s,'a showmance starts');
 const ask=D.notices(s).find(n=>n.kind==='story'&&n.scene==='pr-ask');assert.ok(ask);
 for(const payer of ['you','label']){
  const n={...ask,facts:{...ask.facts,payer}},sc=K.noticeScene(s,n);
  assert.equal(sc.location,'velour-vip');
  assert.equal(sc.who.name,ask.facts.co.name,'the co-star talks, not your team');
  assert.ok(sc.beats.some(b=>b.me)&&sc.beats.some(b=>!b.me),'both of you talk');
  assert.match(sc.beats.map(b=>b.text).join(' '),payer==='you'?/bigger than you/:/biggest name/);
  assert.ok(sc.after.yes&&sc.after.no,'they react to yes and to no');
 }
 // A rally with nobody to call has nobody in the room.
 assert.equal(K.noticeScene(s,{kind:'feud-rally',who:{name:'X'},answers:[],score:0}),null);
});

test('every storyline outcome, event and feud round is told in person: no card-only moments left',()=>{
 const s=game(3),c=celeb('B'),who={id:c.id,name:c.name};
 const side={party:'the Green Party',name:'Ada Stone',spoke:'Ben Ray',colour:'🟢',pledges:['cleaner air','cheaper buses']};
 const f={co:who,who,winner:who,actor:who,buyer:who,dates:3,fee:1000,payer:'you',town:'Lakeview',claim:'x',demand:500,ruler:'General Ozo',country:'Veloria',occasion:'birthday',where:'the palace',pay:9000,rep:'jails critics',side,won:true,thing:'shoe',pick:'back',ok:true,price:500,count:3,sessions:2,songNames:['Glow'],suffix:'Mine',coin:'MOON',founder:'Fred Pike',worth:0,paid:'coin',title:'Glow',trackTitle:'Glow',why:'a fight',gradeName:'B',year:2012,what:'old jokes',show:'Pop Awards',trophy:'Best Single',book:'Burned',cost:500,disaster:'the flood',fund:'the Flood Fund',studio:'Starline',host:'Rex Vale',yacht:'Aurora',couple:'Anna and Luc',clip:'you tripping',film:'Skyfall Rising',babyName:'Mia',parties:3,cleared:1,owed:0,done:1,total:3};
 const ids=new Set();for(const sc of ['pr','old','regime','vote','thrown','masters','crypto','leak','feat','posts','snub','tellall','hoax','paternity','tax','rehab','benefit','biopic','honours','yacht','royal','viral','trailer'])
  for(const end of ['ask','done','exposed','missed','public','backlash','rally','result','let','moon','rug','fizzle','out','gift','scrapped','pulled','stood','quiet','forgiven','noshow','denied','receipts','deleted','storm','clap','walk','diss','won','lost','faded','live','cryptic','memes','yours','cleared','settled','skipped','in','meltdown','dodged','played','cameo','trash','cut','ride','license','took','double','passed'])
   ids.add(`${sc}-${end}`);
 const cards=[];let played=0;
 const check=n=>{const sc=K.noticeScene(s,{key:1,...n});if(!sc){cards.push(`${n.kind}/${n.scene||n.event||''}`);return;}played++;sceneOk(s,{key:1,...n});
  assert.doesNotMatch(sc.who.name,/Popstar Weekly|DeuxMoi|Crypto X|Your phone/,`${n.scene||n.event||n.kind} has a person in the room`);};
 for(const scene of ids){const n={kind:'story',story:1,scene,facts:f};if(K.noticeCard(s,n).lines[0]==='Something happened.')continue;check(n);}
 for(const e of DRAMA.events)check({kind:'event',event:e.id,icon:e.icon,title:e.name,who:{name:e.who.name},whoTag:e.who.tag,lines:e.lines.map(l=>l.replaceAll('{me}','You').replaceAll('{partner}','your partner')),headline:e.headline});
 for(const n of [{kind:'feud-reply',who,clap:'studio.diss',landed:true,track:'Ouch',score:5},{kind:'feud-reply',who,clap:'club.mic',landed:false,score:5},{kind:'feud-reply',who,ignored:true,score:-5},{kind:'feud-reply',who,clap:'truce',landed:false,score:0},
  {kind:'feud-rally',who,answers:[{id:c.id,name:c.name,yes:true,line:'I got you.'},{id:'x',name:'Bo',yes:false,line:'Not my fight.'}],score:3},{kind:'feud-rally',who,answers:[{id:c.id,name:c.name,yes:false,line:'Not my fight.'}],score:0},
  {kind:'feud-end',who,won:true},{kind:'feud-end',who,won:false},{kind:'lawsuit',trigger:'song',why:'it sounds like their hit',case:{plaintiff:'Kay Mills',claim:9000}}])check(n);
 assert.deepEqual(cards,[]);
 assert.ok(played>=110,`${played} moments play as scenes`);
});

test('a feud ends after three weeks, and whoever is ahead wins it',()=>{
 for(const [score,won] of [[30,true],[-30,false]]){
  const s=game(9),c=celeb('B');
  D.startFeud(s,{id:c.id,name:c.name});
  const f=s.star.drama.feuds[0];
  assert.equal(D.troubleStatus(s).feuds[0].left,3);
  for(let i=0;i<D.FEUD_WEEKS;i++){f.score=score;f.pending=null;f.next=s.week+99;clear(s);week(s);}
  assert.ok(!D.isFeuding(s,c.id),'the feud is over');
  const end=D.notices(s).find(n=>n.kind==='feud-end');
  assert.ok(end,'with a notice');assert.equal(end.won,won);assert.equal(end.weeks,D.FEUD_WEEKS);
  cardsOk(s);
 }
});

test('court mail: a reminder the week your case is in session, once, and word the week after if you skip it',()=>{
 const courtMail=s=>(s.mail||[]).filter(m=>/hearing/.test(m.subject));
 // A lawsuit: no mail the week you're served, one reminder in court week, none again if you go out that week.
 const s=game();
 D.consequence(s,'lawsuit',{why:'you missed their party',plaintiff:'The promoter'});
 let [c]=D.cases(s);
 assert.equal(courtMail(s).length,0);
 week(s);
 let m=courtMail(s);
 assert.equal(m.length,1);assert.equal(m[0].subject,'Your hearing before the Small Council is this week');
 assert.match(m[0].from,/clerk of the Small Council/);
 assert.match(m[0].body,/The promoter v\. you/);assert.match(m[0].body,/because you missed their party/);
 assert.match(m[0].body,/settle for [\d,]+ gold/);
 D.arrive(s,'court');assert.equal(courtMail(s).length,1,'no second reminder');
 // Skip it: the judgment lands and the mail says so.
 const cash=s.player.money;week(s);
 m=courtMail(s);
 assert.equal(m[0].subject,'You missed your hearing last week');
 assert.match(m[0].body,/ruled for The promoter/);
 assert.ok(s.player.money<cash);assert.ok(kinds(s).includes('judgment'));
 for(const x of m)assert.doesNotMatch(x.body,/undefined|NaN/);
 week(s);assert.equal(courtMail(s).length,2,'nothing more once the case is closed');
 // Go to court and the case closes: no missed-date mail.
 const t=game(9);
 D.consequence(t,'lawsuit',{why:'a contract dispute'});[c]=D.cases(t);
 week(t);D.hearing(t,c.key,'court');week(t);
 assert.deepEqual(courtMail(t).map(x=>x.subject),['Your hearing before the Small Council is this week']);
});

test('court mail for charges comes from your lawyer if you hired one, and a skipped hearing means a warrant',()=>{
 const s=game();
 D.consequence(s,'charges',{why:'a brawl',trigger:'messy'});
 const [c]=D.cases(s);D.hireLawyer(s,c.key,'court');
 week(s);
 const lawyer=DRAMA.staff.lawyer.name;
 let [m]=(s.mail||[]).filter(x=>/hearing/.test(x.subject));
 assert.equal(m.subject,'Your hearing before the Small Council is this week');assert.match(m.from,new RegExp(`${lawyer}, your advocate`));
 assert.match(m.body,/The Crown v\. you/);assert.match(m.body,new RegExp(c.charge));
 week(s);
 [m]=(s.mail||[]).filter(x=>/hearing/.test(x.subject));
 assert.equal(m.subject,'You missed your hearing last week');assert.match(m.body,/warrant/);
 assert.ok(s.star.drama.warrant);
});

test('a save already in its court week from before court mail still gets the reminder when you go out',()=>{
 const s=game();
 D.consequence(s,'lawsuit',{why:'unpaid fees'});
 s.star.drama.cases[0].at=s.week;// as an older save would be: court week, no reminder sent
 D.arrive(s,'home');
 assert.equal((s.mail||[]).filter(x=>x.subject==='Your hearing before the Small Council is this week').length,1);
});
