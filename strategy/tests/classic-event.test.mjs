import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as Ev from '../classic-event.js';
import {popstarCity} from './popstar-city.mjs';

const game=(seed=7)=>{const s=popstarCity(C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'}));s.player.money=1e7;S.ensureStar(s);return s;};
/** Puts a set happening on at the arena this week. */
const on=(s,name)=>{s.star.happenings.arena=name;return s;};
const song=(s,id,name,{released=false,peak,week=0}={})=>{const p={id,name,type:'Studio Recording',isPlayerPackage:true,isReleased:released,releaseWeek:released?week:null,...(peak?{peakPosition:peak}:{})};(released?s.packages.released:s.packages.unreleased).push(p);return p;};

test('Headline a show is gone from the arena, but old calls about it still read',()=>{
 const s=game();
 assert.ok(!S.placeMoves(s,'arena').some(m=>m.id==='arena.headline'));
 assert.ok(!S.eventMoves(on(s,"Taylor Swift's Eras Tour"),'arena').some(m=>m.id==='arena.headline'));
 assert.throws(()=>S.doMove(s,'arena.headline','arena'),/any more/);
 assert.ok(S.move('arena.headline'),'kept for old saves');
 // An old save's cooldown on headlining carries over to the event fee.
 s.star.cooldowns['loc:arena.headline']=s.week+3;
 S.attendEvent(on(s,"Taylor Swift's Eras Tour"),'arena');
 const r=S.doMove(s,'arena.stage-outfit','arena');
 assert.equal(r.fee,0);
});

test('the arena\'s actions all happen inside this week\'s event, not on its screen',()=>{
 const s=on(game(),"Taylor Swift's Eras Tour");
 assert.deepEqual(S.placeMoves(s,'arena'),[]);
 const ev=S.eventAt(s,'arena');
 assert.equal(ev.kind,'concert');assert.equal(ev.headliner,'Taylor Swift');assert.equal(ev.attending,false);
 assert.throws(()=>S.doMove(s,'arena.big-note','arena'),/Show up to/);
 assert.equal(S.eventAt(s,'studio'),null);
});

test('showing up costs no energy and pays nothing until you do something there',()=>{
 const s=on(game(),"Taylor Swift's Eras Tour"),energy=s.energy.current,money=s.player.money;
 const ev=S.attendEvent(s,'arena');
 assert.equal(ev.attending,true);assert.equal(s.energy.current,energy);assert.equal(s.player.money,money);
 // Showing up twice changes nothing.
 S.attendEvent(s,'arena');assert.equal(s.energy.current,energy);assert.equal(s.player.money,money);
});

test('the event fee is paid with the first action there, once, and it is headlining\'s old pay',()=>{
 const s=on(game(),"Taylor Swift's Eras Tour"),fee=S.eventFee(s);
 assert.ok(fee>0);
 assert.equal(fee,S.moveInfo(s,S.move('arena.headline')).pay);
 S.attendEvent(s,'arena');
 const money=s.player.money,energy=s.energy.current,m=S.move('arena.big-note');
 const r=S.doMove(s,m.id,'arena');
 assert.equal(r.fee,fee);assert.equal(r.pay,fee);
 assert.equal(s.player.money,money+fee);
 assert.equal(s.energy.current,energy-S.energyFor(m.minutes),'the action costs its own energy');
 const r2=S.doMove(s,'arena.stage-outfit','arena');
 assert.equal(r2.fee,0);assert.equal(s.player.money,money+fee,'paid once a week');
});

test('the fee rests at the top tiers like headlining did, so the money curve holds',()=>{
 const s=on(game(),"Taylor Swift's Eras Tour");
 s.star.xp={fame:9000,celebrity:9000,starQuality:9000};
 S.attendEvent(s,'arena');assert.ok(S.doMove(s,'arena.big-note','arena').fee>0);
 C.nextWeek(s);on(s,"Beyoncé's Cowboy Carter Tour");s.energy.current=100;
 S.attendEvent(s,'arena');assert.equal(S.doMove(s,'arena.big-note','arena').fee,0,'S tier rests three weeks');
});

test('show up and do nothing: no pay, and it costs a little Celebrity at Next Week',()=>{
 const s=on(game(),"Taylor Swift's Eras Tour");
 s.star.xp.celebrity=1000;const money=s.player.money;
 S.attendEvent(s,'arena');
 const w=C.nextWeek(s);
 assert.equal(w.star.idleEvent.name,"Taylor Swift's Eras Tour");
 assert.ok(w.star.idleEvent.lost[0].amount>0);assert.ok(s.star.xp.celebrity<1000);
 assert.equal(s.star.event,undefined);
 assert.ok(s.player.money<=money);
});

test('doing something there means no hit at Next Week',()=>{
 const s=on(game(),"Taylor Swift's Eras Tour");
 S.attendEvent(s,'arena');S.doMove(s,'arena.stage-outfit','arena');
 const w=C.nextWeek(s);
 assert.equal(w.star.idleEvent,undefined);assert.equal(s.star.event,undefined);
});

test('last week\'s attendance doesn\'t carry into this week',()=>{
 const s=on(game(),"Taylor Swift's Eras Tour");
 S.attendEvent(s,'arena');S.doMove(s,'arena.stage-outfit','arena');C.nextWeek(s);on(s,"SZA's SOS Tour");
 assert.equal(S.eventAt(s,'arena').attending,false);
 assert.throws(()=>S.doMove(s,'arena.acoustic','arena'),/Show up to/);
});

test('each kind of event has its own specific actions, plus the stage outfit everywhere',()=>{
 const ids=(name)=>{const s=on(game(),name);return S.eventMoves(s,'arena').map(m=>m.id);};
 assert.equal(Ev.eventKind('NBA Finals Game 7'),'game');assert.equal(Ev.eventKind('WrestleMania'),'fight');
 assert.equal(Ev.eventKind('Disney on Ice'),'family');assert.equal(Ev.eventKind("SZA's SOS Tour"),'concert');
 const concert=ids("SZA's SOS Tour"),gameNight=ids('Lakers vs. Warriors|LeBron James'),fight=ids('WrestleMania'),kids=ids('Disney on Ice');
 for(const list of [concert,gameNight,fight,kids]){assert.ok(list.includes('arena.stage-outfit'));assert.ok(list.includes('arena.hit'));assert.ok(list.includes('arena.new-song'));}
 assert.ok(concert.includes('arena.opener')&&concert.includes('arena.encore-guest')&&!concert.includes('arena.anthem'));
 assert.ok(gameNight.includes('arena.anthem')&&gameNight.includes('arena.halftime')&&!gameNight.includes('arena.opener'));
 assert.ok(fight.includes('arena.ring-walk')&&fight.includes('arena.anthem'));
 assert.ok(kids.includes('arena.singalong')&&kids.includes('arena.character-dance'));
 const s=on(game(),"Taylor Swift's Eras Tour");S.attendEvent(s,'arena');
 assert.throws(()=>S.doMove(s,'arena.anthem','arena'),/doesn't fit/);
 const opener=S.eventMoves(s,'arena').find(m=>m.id==='arena.opener');
 assert.equal(opener.title,'Open for Taylor Swift with a three-song set');
 assert.equal(S.eventMoves(s,'arena').find(m=>m.id==='arena.stage-outfit').group,'look');
});

test('the song actions name your songs, and lock until you have one',()=>{
 const s=on(game(),"SZA's SOS Tour");
 const get=id=>S.eventMoves(s,'arena').find(m=>m.id===id);
 assert.match(get('arena.new-song').locked,/Record/);assert.match(get('arena.hit').locked,/Release/);assert.match(get('arena.live-debut').locked,/Release/);
 song(s,'a','Paper Skies');song(s,'b','Velvet Era',{released:true,peak:3,week:1});song(s,'c','Neon Diaries',{released:true,peak:40,week:5});
 assert.equal(get('arena.new-song').title,'Debut "Paper Skies" live before it\'s out');
 assert.equal(get('arena.hit').song,'Velvet Era');
 assert.equal(get('arena.live-debut').song,'Neon Diaries');
 S.attendEvent(s,'arena');const r=S.doMove(s,'arena.live-debut','arena');
 assert.equal(r.song,'Neon Diaries');
 C.nextWeek(s);on(s,"SZA's SOS Tour");
 assert.equal(get('arena.live-debut').song,'Velvet Era','a song only debuts live once');
});
