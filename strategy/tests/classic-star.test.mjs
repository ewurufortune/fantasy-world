import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as T from '../classic-travel.js';
import {firstNameFor} from '../classic-contact-names.js';
import {popstarCity} from './popstar-city.mjs';

const game=(seed=7)=>{const s=popstarCity(C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'}));s.player.money=1e7;return s;};

test('XP levels and tiers: level 1 is Unknown, level 2 E-list, and every tier takes more XP than 2.5',()=>{
 assert.equal(S.xpForLevel(2),200);assert.equal(S.xpForLevel(3),600);assert.equal(S.xpForLevel(10),9000);
 assert.equal(S.levelFor(199),1);assert.equal(S.levelFor(200),2);assert.equal(S.levelFor(1e9),10);
 assert.deepEqual([1,2,3,4,5,6,7,8,9,10].map(S.gradeAt),['—','E','D','C','C','B','B','A','A','S']);
 assert.deepEqual([1,2,3,4,5,6,7,8,9,10].map(S.tierAt),[0,0,0,1,1,2,2,3,3,4]);
 assert.equal(S.TIER_NAMES.E,'E-list');assert.equal(S.gradeWord('fame',2),'Noticed');assert.equal(S.gradeWord('fame',3),'Local');
 const s=game();assert.equal(S.artistGrade(s),'—');
 s.star.xp={fame:9000,celebrity:9000,starQuality:9000};assert.equal(S.artistGrade(s),'S');
 s.star.xp={fame:200,celebrity:200,starQuality:600};assert.equal(S.artistGrade(s),'E');
 s.star.xp={fame:600,celebrity:600,starQuality:1200};assert.equal(S.artistGrade(s),'D');
});

test('saves from before the E-list keep each stat\'s grade on the new curve',()=>{
 assert.equal(S.migrateXp(0),0);assert.equal(S.migrateXp(100),600);assert.equal(S.migrateXp(300),1200);
 assert.equal(S.migrateXp(1000),3000);assert.equal(S.migrateXp(3600),9000);assert.equal(S.migrateXp(4500),9000+1800);
 for(let xp=0;xp<=4600;xp+=25)assert.ok(S.migrateXp(xp+25)>=S.migrateXp(xp),`monotone at ${xp}`);
 const s=game();delete s.star.xpCurve;s.star.xp={fame:100,celebrity:100,starQuality:50};s.star.fade={xp:{fame:100},peak:{fame:2,celebrity:2,starQuality:1}};
 // Old levels 2, 2 and 1: D-list. On the new curve that averages 2.67 → still D-list, never lower.
 S.ensureStar(s);
 assert.equal(s.star.xpCurve,S.XP_CURVE);assert.equal(S.artistGrade(s),'D');assert.equal(s.star.xp.fame,600);
 assert.equal(s.star.fade.xp.fame,600);assert.equal(s.star.fade.peak.fame,3);
 const before=s.star.xp.fame;S.ensureStar(s);assert.equal(s.star.xp.fame,before);
 // Old (1, 2, 2) rounds to D on the old ladder; the move lifts a stat so it stays D.
 const t=game();delete t.star.xpCurve;t.star.xp={fame:0,celebrity:100,starQuality:100};S.ensureStar(t);assert.equal(S.artistGrade(t),'D');
});

test('the data covers the home city and every place has actions',()=>{
 assert.equal(S.PLACES.length,11);
 for(const p of S.PLACES)assert.ok(S.STAR.moves.some(m=>m.place===p.id),p.id);
 for(const m of S.STAR.moves)for(const o of m.opportunities)assert.ok(S.opportunity(o.id),`${m.id} → ${o.id}`);
 for(const o of S.STAR.opportunities)for(const l of o.leadsTo)assert.ok(S.opportunity(l.id),`${o.id} → ${l.id}`);
 assert.equal(S.energyFor(15),5);assert.equal(S.energyFor(60),10);assert.equal(S.energyFor(150),25);
 assert.equal(S.restWeeks(10),1);assert.equal(S.restWeeks(720),4);
});

test('an action costs energy, gives XP at your tier and rests until next week',()=>{
 const s=game(),m=S.move('studio.one-take');
 const r=S.doMove(s,m.id,'studio');
 assert.equal(r.xp,S.STAR.locationXp[0]);assert.equal(s.star.xp.starQuality,15);
 assert.equal(s.energy.current,100-S.energyFor(m.minutes));
 assert.throws(()=>S.doMove(s,m.id,'studio'),/next week/);
 assert.throws(()=>S.doMove(s,'studio.write','arena'),/be there/);
 C.nextWeek(s);
 assert.doesNotThrow(()=>S.doMove(s,m.id,'studio'));
});

test('with nothing lined up, someone always notices: in person now, or a call at Next Week',()=>{
 for(let seed=1;seed<30;seed++){
  const s=game(seed);
  const r=S.doMove(s,'studio.write','studio');
  assert.ok(r.offer||r.called,`seed ${seed}`);
  if(r.offer){assert.equal(r.offer.inPerson,true);assert.equal(s.star.offers.length>=1,true);}
  if(r.called){assert.equal(s.star.pending.length,1);const w=C.nextWeek(s);assert.ok(w.star.calls.length>=1);assert.equal(s.star.pending.length,0);}
 }
});

test('showing up pays and gives XP at the place, and offers run out after the next week',()=>{
 const s=game(),o=S.opportunity('opening-slot');
 s.star.offers.push({key:99,id:o.id,tier:0,from:'test',place:o.place,expires:s.week+2});
 assert.throws(()=>S.showUp(s,99,'club'),/Poppywood Bowl/);
 const money=s.player.money,r=S.showUp(s,99,'arena');
 assert.equal(s.player.money,money+o.tiers[0].cash);assert.equal(s.star.xp.fame,40);
 assert.equal(r.energy,S.energyFor(o.showMinutes));
 s.star.offers.push({key:100,id:o.id,tier:0,from:'test',place:o.place,expires:s.week+2});
 C.nextWeek(s);assert.ok(s.star.offers.some(x=>x.key===100));
 C.nextWeek(s);assert.ok(!s.star.offers.some(x=>x.key===100));
});

test('talking builds friendships, friends unlock moves, and a date makes a couple',()=>{
 const s=game();
 const near=S.PLACES.flatMap(p=>S.presentAt(s,p.id).map(c=>({c,p:p.id}))).find(x=>S.gradeIndex(x.c.grade)<=2);
 assert.ok(near);
 assert.ok(S.moveInfo(s,S.move('studio.famous-friend')).locked);
 for(let w=0;w<S.FRIENDS_AT;w++){
  const at=S.PLACES.find(p=>S.presentAt(s,p.id).some(c=>c.id===near.c.id))?.id||near.p;
  s.star.cast[at]=[...new Set([near.c.id,...(s.star.cast[at]||[])])];
  S.social(s,'chat',near.c.id,at);
  assert.throws(()=>S.social(s,'chat',near.c.id,at),/this week/);
  C.nextWeek(s);
 }
 assert.equal(s.star.circle[near.c.id].tie,'friends');
 assert.equal(S.moveInfo(s,S.move('studio.famous-friend')).locked,'');
 assert.match(S.moveInfo(s,S.move('studio.famous-friend')).title,new RegExp(near.c.name));
});

test('home moves need the right home from the Shopping app',()=>{
 const s=game();s.star.city='vicecity';S.ensureStar(s);// homes and moving in work the same in Vice City
 assert.equal(S.homeOf(s).id,'starter');
 assert.match(S.moveInfo(s,S.move('home.pool-party')).locked,/mansion/i);
 s.player.properties.push({name:"Marble Mansion in King's Landing",type:'Real Estate',price:45000000,tier:'S',year:2026,id:'x',city:'vicecity'});
 assert.equal(S.homeOf(s).id,'starter','you have to move in first');
 T.moveHome(s,'owned:x');
 assert.equal(S.homeOf(s).id,'mansion');
 assert.equal(S.moveInfo(s,S.move('home.pool-party')).locked,'');
});

test('career actions open by level and their calls arrive at Next Week',()=>{
 const s=game();
 assert.match(S.actionInfo(s,S.careerAction('fame.screen')).locked,/level 4/);
 const r=S.doAction(s,'fame.collab');assert.equal(r.xp,20);assert.equal(s.energy.current,100-S.ACTION_ENERGY);
 assert.throws(()=>S.doAction(s,'fame.collab'),/next week/);
 assert.equal(s.star.offers.length,0);
});

test('saves keep the star system through normalize',()=>{
 const s=game();S.doMove(s,'home.practice','home');
 const back=C.normalizeClassic(JSON.parse(JSON.stringify(s)));
 assert.equal(back.star.xp.starQuality,15);assert.ok(Object.keys(back.star.cast).length>=10);
});

test('about half of the offers from place actions come in person, from someone in the room, dated a week or more out',()=>{
 let offers=0,inPerson=0,star=0,contact=0;
 for(let seed=1;seed<=120;seed++){
  const s=game(seed);s.star.xp={fame:3000,celebrity:3000,starQuality:3000};
  for(const pl of ['studio','club','arena','events','backlot','yacht']){
   for(const m of S.placeMoves(s,pl)){
    if(m.locked||m.wait)continue;
    let r;try{r=S.doMove(s,m.id,pl);}catch{continue;}
    if(!r.offer&&!r.called)continue;
    offers++;
    if(!r.offer)continue;
    inPerson++;
    const o=S.opportunity(r.offer.id),who=S.callerOf(r.offer);
    assert.equal(r.offer.inPerson,true);
    assert.ok(r.offer.on>=s.week+1&&r.offer.on<=s.week+3,`dated 1-3 weeks out: ${r.offer.on} vs ${s.week}`);
    assert.ok(s.star.offers.includes(r.offer),'on the board now');
    if(who.star){
     star++;
     // A star who makes it in person was in the room and does that kind of thing.
     const c=S.celebrity(who.id);assert.ok(S.presentAt(s,pl).includes(c),`${who.name} was at ${pl}`);assert.ok(c.offers.includes(o.id));
    }else{
     contact++;
     assert.ok(!o.call,'a date or an introduction needs a star in the room');
     assert.match(S.offerFrom(r.offer),/came over in person\.$/);
     assert.match(S.callLines(s,r.offer)[0],/I'm (from )?\S|\bI (came for|just watched) /);
     assert.doesNotMatch(S.callLines(s,r.offer).join(' '),/I'm their |called/);
    }
   }
  }
 }
 const share=inPerson/offers;
 assert.ok(offers>400,`enough offers to measure (${offers})`);
 assert.ok(share>.42&&share<.58,`about half in person: ${share.toFixed(3)}`);
 assert.ok(star>40&&contact>40,`both stars (${star}) and contacts (${contact}) come over`);
});

test('who comes over: a star in the room who fits, else the opportunity\'s own contact, else it stays a call',()=>{
 const s=game();S.ensureStar(s);
 const o=S.opportunity('residency'),fan=S.STAR.celebrities.find(c=>c.offers.includes('residency')),other=S.STAR.celebrities.find(c=>!c.offers.includes('residency'));
 const always=fn=>{let out=[];for(let i=0;i<40;i++)out.push(fn());return out.filter(x=>x.inPerson);};
 const withFan=always(()=>S.approach(s,o,[other,fan]));
 assert.ok(withFan.length>10&&withFan.every(x=>x.face===fan),'the star who fits is the one who comes over');
 const noFan=always(()=>S.approach(s,o,[other]));
 assert.ok(noFan.length>10&&noFan.every(x=>x.face===null),'with no star who fits, the venue\'s booker comes over');
 const date=S.opportunity('date-call');
 assert.equal(always(()=>S.approach(s,date,[other])).length,0,'nobody in the room asks you out for someone else');
 // The contact's job, as they'd say it: "their manager" names whose.
 assert.equal(S.contactRole({key:1,id:'collab-offer',tier:0,artist:{name:'Latto'}}),"Latto's manager");
 assert.equal(S.contactRole({key:1,id:'residency',tier:0}),"the venue's booker");
 const manager=S.callerOf({key:1,id:'collab-offer',tier:0,inPerson:true,artist:{name:'Latto'}});
 assert.equal(manager.name,`${manager.first} (Latto's manager)`);
});

test('someone known only by their job gets a first name, the same one on every call, DM and follow-up',()=>{
 const s=game();S.ensureStar(s);
 const curator=S.STAR.opportunities.find(o=>o.caller==='the playlist curator');
 const offer=(key,extra={})=>({key,id:curator.id,tier:0,from:'',place:curator.place,expires:s.week+2,...extra});
 const who=S.callerOf(offer(1));
 assert.match(who.name,/^[A-Z][\w' -]+ \(Playlist curator\)$/);
 assert.equal(who.role,'the playlist curator','the bare job still decides how they talk');
 // Same person in person, on the phone, in a DM and in a later offer of the same kind.
 for(const o of [offer(2,{inPerson:true}),offer(3,{medium:'instagram'}),offer(40)])assert.equal(S.callerOf(o).first,who.first);
 // No phones in the Realms: word comes by messenger.
 assert.match(S.offerFrom(offer(5)),new RegExp(`^${who.first}, the playlist curator, sent word by messenger\\.$`));
 // Your own team keeps one name whatever they call about.
 for(const about of ['residency','collab-offer','drama'])assert.equal(firstNameFor('your manager',about),'Garrick');
 assert.equal(firstNameFor('your agent','residency'),firstNameFor('your agent','drama'));
});

test('a celebrity speaks their offer in their own words (2.5 call lines), graded on 2.5’s scale',()=>{
 const s=game();S.ensureStar(s);
 const kylie=S.STAR.celebrities.find(c=>c.name==='Kylie Jenner');
 // A call where she says who she is (half of them skip it: the nameplate already shows her name).
 const key=[1,2,3,4,5,6,7,8].find(k=>!S.introSkipped({key:k,id:'hang-out'}));
 const hang={key,id:'hang-out',tier:0,from:'loc:studio.one-take',place:'club',inPerson:true,who:{id:kylie.id,name:kylie.name},expires:s.week+2};
 const lines=S.callLines(s,hang);
 assert.match(lines[0],/I'm Kylie Jenner\./);
 assert.match(lines[1],/^I just watched you .+\. (Honestly\? I was impressed|I had to say something|That was something)\. Come hang out with me\.$/);
 assert.match(lines[2],/^It's at .+\. Come by before the end of next week\. Are you in\?$/);
 // At an event: past tense, since the player may have just performed at it or be there for something else.
 const atEvent=S.callLines(s,{...hang,during:'the open mic night'})[1];
 assert.match(atEvent,/^I came for the open mic night and I just watched you .+\./);
 assert.ok(!/here for/i.test(atEvent));
 assert.match(S.callLines(s,{...hang,expires:s.week+1})[2],/^It's at .+, this week only\. Are you in\?$/);
 for(const w of [1,2])assert.ok(!/this week or next/.test(S.callLines(s,{...hang,expires:s.week+w}).join(' ')));
 // No third-person title, game terms or stat names in what anyone says.
 for(const o of S.STAR.opportunities)for(let tier=0;tier<5;tier++){
  const offer={key:2,id:o.id,tier,from:'social:photo:x',place:o.place,inPerson:true,who:{id:kylie.id,name:kylie.name},who2:{name:'Rihanna'},expires:s.week+1};
  const said=S.callLines(s,offer).join(' ');
  assert.ok(!said.includes(S.offerName(offer)),`${o.id}: ${said}`);
  assert.ok(!/\b(XP|Patronage|Renown|Gracefulness|tier)\b/.test(said),`${o.id}: ${said}`);
 }
 assert.equal(S.callerOf(hang).grade,'S');
 assert.equal(S.speakerGrade({name:'Anna Wintour'}),'A');
 assert.equal(S.speakerGrade({name:'Someone New'}),'D');
 assert.equal(S.offerDeal({...hang,tier:4}).head,'S tier · Legendary · '+S.STAR.stats.find(x=>x.id==='celebrity').icon+' Patronage');
 for(const c of S.STAR.celebrities)assert.ok(S.TIERS.includes(c.grade),c.name);
});

test('call intros vary, and the same caller back to back says "me again" instead of re-introducing',()=>{
 const s=game();S.ensureStar(s);
 const paris={id:'paris-hilton',name:'Paris Hilton'},monte={id:'monte',name:'Monte Lipman'};
 const call=(key,who,extra={})=>({key,id:'party-invite',tier:1,from:'offer:festival-slot',place:'club',caller:who,expires:s.week+2,...extra});
 const hellos=new Set([1,2,3,4,5,6].map(k=>S.callLines(s,call(k,paris))[0]));
 assert.ok(hellos.size>=3,[...hellos].join(' | '));
 const first=call(1,paris),second=call(2,paris),other=call(3,monte);
 assert.ok(S.sameCaller(second,first));assert.ok(!S.sameCaller(other,second));
 const again=S.callLines(s,second,first);
 assert.ok(S.AGAIN.includes(again[0]),again[0]);
 assert.ok(!again.join(' ').includes('Paris Hilton'));
 // Same reason as the call before: they don't say it twice.
 assert.ok(!again.join(' ').includes(S.callLines(s,first)[1]));
 assert.ok(!S.AGAIN.includes(S.callLines(s,other,second)[0]));
 // Two different jobs with the same title aren't the same person.
 const prod=id=>({key:4,id,tier:0,from:'',place:S.opportunity(id).place,expires:s.week+2});
 assert.ok(!S.sameCaller(prod('reality-offer'),prod('interview-special')));
});

test('a follow-up call names what you did, not "your last booking"',()=>{
 const s=game();S.ensureStar(s);
 assert.equal(S.afterLine({id:'opening-slot',tier:1}),'you opened for Tate McRae');
 assert.equal(S.afterLine({id:'festival-slot',tier:0}),'you played SXSW');
 assert.equal(S.afterLine({id:'collab-offer',tier:0,artist:{name:'Latto'}}),'you got on that track with Latto');
 assert.equal(S.afterLine({id:'hang-out',tier:0,who:{name:'Kylie Jenner'}}),'you hung out with Kylie Jenner');
 assert.ok(S.afterLine({id:'eiffel-show',tier:1}).endsWith('in Paris'));
 const said=S.callLines(s,{key:3,id:'tv-appearance',tier:1,from:'offer:festival-slot',after:'you played SXSW',place:'events',expires:s.week+2}).join(' ');
 assert.ok(said.includes('you played SXSW'),said);
 assert.ok(!/last booking/.test(said));
 // Every opportunity that leads somewhere has a clean "after" line.
 for(const o of S.STAR.opportunities)for(let tier=0;tier<5;tier++){
  const line=S.afterLine({id:o.id,tier,who:{name:'Kylie Jenner'},who2:{name:'Rihanna'}});
  assert.ok(!/^(A|An|The|Your) [a-z]/.test(line)&&!/[{}]|, ,|  /.test(line),`${o.id}: ${line}`);
 }
});

test('showing up stores what you did on the follow-up call',()=>{
 const s=game();S.ensureStar(s);
 for(let i=0;i<60;i++){
  const offer={key:900+i,id:'festival-slot',tier:0,from:'',place:'events',expires:s.week+2};
  s.star.offers.push(offer);s.energy.current=100;
  try{S.showUp(s,offer.key,offer.place);}catch{continue;}
  const f=s.star.pending.find(p=>p.from==='offer:festival-slot');
  if(f){assert.equal(f.after,'you played SXSW');return;}
 }
 assert.fail('no follow-up rolled');
});
