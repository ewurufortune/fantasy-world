// Fantasy World's Feats (strategy/classic-feats.js): entering a tourney, preparing on the map, the day, the decision,
// the Telling window and the weeks of Talk after it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../strategy/classic.js';
import * as Star from '../strategy/classic-star.js';
import * as Feats from '../strategy/classic-feats.js';

function game(seed=5){
 const s=C.createClassicGame({name:'Nova',seed});Star.ensureStar(s);
 s.player.money=50000;return s;
}
/** Whoever says yes this week in each role. */
function team(s,kind='tourney'){
 const out={};for(const r of Feats.FEATS[kind].roles){const id=r.choices.find(x=>Feats.saysYes(s,x));if(id)out[r.id]=id;}return out;
}

test('entering takes the fee (half paid by the patron), and three weeks out starts on +20 Readiness',()=>{
 const s=game(),money=s.player.money,fee=Feats.feeFor(s,'tourney');
 const p=Feats.enter(s,'tourney',{patron:'stark',team:team(s),weeks:3});
 assert.equal(s.player.money,money-(fee-Math.round(fee/2)));
 assert.equal(p.readiness,20);assert.equal(p.week,s.week+3);
 assert.throws(()=>Feats.enter(s,'tourney',{weeks:2}),/One at a time/);
});

test('preparation deeds show their Edge on the map and count once, then half, then nothing',()=>{
 const s=game();Feats.enter(s,'tourney',{team:team(s),weeks:2});
 const tilt=Star.placeMoves(s,'events').find(m=>m.id==='vc.events.tilt');
 assert.equal(tilt.promo.kind,'feat');assert.match(tilt.promo.effect,/Edge/);
 const p=Feats.planOf(s);
 Feats.applyPrep(s,'vc.events.tilt','starQuality');assert.equal(p.readiness,30);
 Feats.applyPrep(s,'vc.events.tilt','starQuality');assert.equal(p.readiness,45);
 assert.equal(Feats.applyPrep(s,'vc.events.tilt','starQuality'),null);
 // The tourney's own deeds only show while you prepare.
 const t=game();
 assert.ok(!Star.placeMoves(t,'castleblack').some(m=>m.id==='castleblack.quintain'));
 assert.ok(Star.placeMoves(s,'castleblack').some(m=>m.id==='castleblack.quintain'));
});

test('a real deed on the map prepares for the tourney',()=>{
 const s=game();Feats.enter(s,'tourney',{team:team(s),weeks:2});
 const r=Star.doMove(s,'vc.events.tilt','events');
 assert.equal(r.promo?.kind,'feat');assert.ok(Feats.planOf(s).readiness>0);
});

test('the day comes at Next Week: a placing, a purse, a Rating in half stars and a scene',()=>{
 let champion=null;
 for(let seed=1;seed<40;seed++){
  const s=game(seed);Feats.enter(s,'tourney',{patron:'lannister',team:team(s),weeks:1});
  Feats.planOf(s).readiness=300;
  const r=C.nextWeek(s);
  const d=Feats.lastOf(s,'tourney');
  assert.ok(d,'the tourney ran');assert.equal(Feats.planOf(s),null);
  assert.ok(d.rating>=.5&&d.rating<=10&&d.rating*2===Math.round(d.rating*2));
  assert.equal(r.feats.scenes.length,1);assert.equal(r.feats.scenes[0].type,'feat');
  assert.equal(d.talk.length,1,'the week of the day already has Talk');
  if(d.placing==='champion'){champion=s;break;}
 }
 assert.ok(champion,'a well-prepared hero wins sometimes');
 const c=champion.feats.choice;assert.equal(c.options.length,2);
 const out=Feats.answerFeat(champion,'common');
 assert.match(out.text,/Wren/);assert.equal(champion.feats.choice,null);
});

test('Talk keeps counting after the day and fades; the Telling window takes deeds as Talk',()=>{
 const s=game();Feats.enter(s,'tourney',{team:team(s),weeks:1});C.nextWeek(s);
 const d=Feats.lastOf(s);
 const tale=Star.placeMoves(s,'bree').find(m=>m.id==='bree.tell-tale');
 assert.ok(tale?.promo?.telling,'telling deed shows in the window');
 Feats.applyPrep(s,'bree.tell-tale','fame');assert.ok(d.buzz>0);
 for(let i=0;i<4;i++)C.nextWeek(s);
 assert.ok(d.talk.length>=4);assert.ok(d.talk[3]<d.talk[0]);
 assert.ok(!Star.placeMoves(s,'bree').some(m=>m.id==='bree.tell-tale'),'the window has closed');
});

test('stars read as halves',()=>{
 assert.equal(Feats.starsLabel(7.5),'7½ stars');assert.equal(Feats.starsLabel(1),'1 star');
 assert.equal(Feats.starsLabel(.5),'½ star');
});

// ---- the pilgrimage ----
test('a pilgrimage takes 2 to 5 open stops; the Sammath Naur waits for the top tier',()=>{
 const s=game();
 assert.throws(()=>Feats.enter(s,'pilgrimage',{stops:['heart-tree'],weeks:1}),/2 to 5 stops/);
 assert.throws(()=>Feats.enter(s,'pilgrimage',{stops:['heart-tree','sammath-naur'],weeks:1}),/isn’t open/);
 const p=Feats.enter(s,'pilgrimage',{patron:'rivendell',team:team(s,'pilgrimage'),stops:['heart-tree','narsil','stone-table'],weeks:2});
 assert.deepEqual(p.stops,['heart-tree','narsil','stone-table']);assert.equal(p.at,0);
 assert.ok(Star.placeMoves(s,'cairparavel').some(m=>m.id==='cairparavel.maps'),'the road’s own deeds show while you prepare');
});

test('on the road each Next Week plays one stop, the first holds the fork, and home rates the whole road',()=>{
 const s=game(7);Feats.enter(s,'pilgrimage',{team:team(s,'pilgrimage'),stops:['heart-tree','great-sept','white-tree'],weeks:1});
 const money=s.player.money;
 let r=C.nextWeek(s);
 assert.equal(r.feats.scenes.length,1);assert.equal(r.feats.scenes[0].stopId,'heart-tree');
 assert.ok(s.player.money>money-1000,'offerings come in');
 assert.equal(Feats.featView(s,'pilgrimage').state,'road');
 assert.throws(()=>Feats.withdraw(s),/on the road/);
 assert.equal(s.feats.choice.options.length,2);
 const a=Feats.answerFeat(s,'forest');assert.match(a.text,/Old Forest/);assert.equal(Feats.planOf(s).road,'forest');
 r=C.nextWeek(s);assert.equal(r.feats.scenes[0].stopId,'great-sept');assert.equal(Feats.lastOf(s,'pilgrimage'),null);
 r=C.nextWeek(s);const sc=r.feats.scenes[0];assert.equal(sc.stopId,'white-tree');assert.ok(sc.home);
 const d=Feats.lastOf(s,'pilgrimage');assert.ok(d&&d.rating>=.5&&d.rating<=10);assert.equal(d.road,'forest');
 assert.equal(Feats.planOf(s),null);assert.ok(sc.talk>0,'the road is talked about from the week you’re home');
 assert.deepEqual([...s.feats.shrines].sort(),['great-sept','heart-tree','white-tree']);
});

// ---- the feast ----
test('a feast needs a hall and guests; the hall pulls its own crowd, a steward adds 5%',()=>{
 const s=game();
 assert.throws(()=>Feats.enter(s,'feast',{guests:['vc_sansa'],weeks:1}),/Pick a hall/);
 assert.throws(()=>Feats.enter(s,'feast',{hall:'great-hall',weeks:1}),/at least one guest/);
 const a=Feats.guestOdds(s,'vc_sansa',{hall:'three-broomsticks'}),b=Feats.guestOdds(s,'vc_sansa',{hall:'great-hall'});
 assert.ok(b>a,'Winterfell pulls Westeros');
 assert.ok(Feats.guestOdds(s,'vc_sansa',{hall:'great-hall',team:{steward:'vc_varys'}})>b);
 const pool=Feats.guestPool(s,'great-hall');assert.ok(pool.length>20&&pool.every(id=>id.startsWith('vc_')));
 const fee=Feats.feeFor(s,'feast',{hall:'great-hall',team:{cook:'vc_hot-pie'}});
 assert.ok(fee>Feats.feeFor(s,'feast',{hall:'great-hall'}),'the household is paid');
});

test('the feast night: guests come or not, each who came gives Patronage, then the seating decision',()=>{
 const s=game(3);
 const p=Feats.enter(s,'feast',{hall:'great-hall',guests:['vc_sansa','vc_arya','vc_tyrion'],honour:'vc_sansa',weeks:1});
 assert.equal(p.name,'The Feast in the Great Hall of Winterfell');assert.equal(p.honour,'vc_sansa');
 p.force='all';
 const r=C.nextWeek(s),d=Feats.lastOf(s,'feast');
 assert.equal(d.guests.filter(g=>g.came).length,3);assert.ok(d.gains.celebrity>0);assert.ok(d.honourCame);
 assert.equal(r.feats.scenes[0].kind,'feast');assert.equal(s.feats.choice.options.length,2);
 assert.match(Feats.answerFeat(s,'sansa').text,/Sansa takes the seat/);
 assert.ok(d.talk[0]>0);
});

test('a feat that can’t start says why before the first step',()=>{
 const s=game();
 assert.equal(Feats.startBlock(s,'pilgrimage'),'');
 Feats.enter(s,'tourney',{weeks:3});
 assert.match(Feats.startBlock(s,'pilgrimage'),/already preparing for The Maidenday Tourney/);
 assert.equal(Feats.startBlock(s,'tourney'),'');
 const poor=game();poor.player.money=0;
 assert.match(Feats.startBlock(poor,'feast'),/You need at least/);
 const tired=game();tired.energy.current=0;
 assert.match(Feats.startBlock(tired,'tourney'),/energy/);
});
