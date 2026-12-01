import test from 'node:test';
import {popstarCity} from './popstar-city.mjs';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as L from '../classic-luck.js';
import * as D from '../classic-drama.js';
import * as St from '../classic-stories.js';
import * as K from '../classic-drama-cards.js';
import {standingPay} from '../classic-economy.js';

const game=(seed=7,xp=1500)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=5e6;S.ensureStar(s);s.star.xp={fame:xp,celebrity:xp,starQuality:xp};D.ensureDrama(s);St.ensureStories(s);return s;};
// Popstar's storylines (a showmance, the trailer, the royal wedding) play where they still live: Poppywood.
const popGame=(...a)=>{const s=game(...a);popstarCity(s);S.ensureStar(s);return s;};
const week=s=>{s.energy.current=s.energy.max;return C.nextWeek(s);};
const cardsOk=s=>{for(const n of D.notices(s)){const c=K.noticeCard(s,n);assert.ok(c.who.name&&c.lines.length&&c.deal.title,`${n.kind} card`);for(const l of [...c.lines,c.deal.title,c.deal.small||''])assert.doesNotMatch(l,/undefined|NaN|\{[a-z]+\}/i,`${n.scene||n.kind}: ${l}`);}};
const paid=S.opportunity('paid-appearance');
/** Sets luck's dice so the next roll comes up under `chance`. */
function rig(s,chance){
 const l=L.ensureLuck(s);
 for(let r=1;r<1e6;r++){const t={rng:r};if(C.internals.rng(t)<chance){l.rng=r;return;}}
 throw new Error('no seed');
}
const friend=(s,n)=>{for(const c of S.STAR.celebrities.slice(0,n))s.star.circle[c.id]={name:c.name,grade:c.grade,bond:5,tie:'friends'};};

test('jackpot odds: about 1%, more with Celebrity and friends, doubled in a new city, capped at 4%, zero on cooldown',()=>{
 const s=game(1,0);
 assert.equal(S.jackpotOdds(s),L.JACKPOT_CHANCE);
 s.star.xp.celebrity=9000;const famous=S.jackpotOdds(s);assert.ok(famous>.01&&famous<.02,`${famous}`);
 friend(s,10);const connected=S.jackpotOdds(s);assert.ok(connected>famous);
 // First week in a city you've never been to.
 s.star.city='tokyo';S.ensureStar(s);assert.ok(L.inNewCity(s,'tokyo'));
 assert.equal(S.jackpotOdds(s),Math.min(L.JACKPOT_MAX,connected*2));
 assert.ok(S.jackpotOdds(s)<=L.JACKPOT_MAX);
 s.week++;S.ensureStar(s);assert.ok(!L.inNewCity(s,'tokyo'),'only the first week counts');
 // The city you start in, and the one an old save already lives in, are never "new".
 const t=game(2,0);assert.ok(!L.inNewCity(t,S.cityOf(t).id));
 L.ensureLuck(s).jackpotWeek=s.week;assert.equal(S.jackpotOdds(s),0);
 s.week+=L.JACKPOT_COOLDOWN-1;assert.equal(S.jackpotOdds(s),0);
 s.week++;assert.ok(S.jackpotOdds(s)>0);
});

test('a jackpot offer is two tiers up, pays 3 to 5x your usual fee, keeps XP at your tier and is flagged',()=>{
 const s=game(3,0);
 rig(s,S.jackpotOdds(s));
 const {makeOffer,lucky,offerNow}=S.starInternals;
 const made=offerNow(s,lucky(s,makeOffer(s,paid,0,'loc:test'),paid));
 assert.ok(made.jackpot,'came up a jackpot');
 assert.equal(made.tier,2);assert.equal(made.jackpot.from,0);
 assert.ok(made.jackpot.mult>=3&&made.jackpot.mult<=5);
 const info=S.offerInfo(s,made);
 assert.equal(info.jackpot,true);assert.equal(info.grade,'B');
 assert.equal(info.cash,Math.round(paid.tiers[0].cash*made.jackpot.mult/10)*10);
 assert.ok(info.cash<paid.tiers[2].cash,'pays a multiple of your own fee, not the B-tier fee');
 assert.deepEqual(info.xp,paid.tiers[0].xp,'XP at your own tier');
 assert.match(info.from,/^💎 Once in a career\./);
 assert.match(S.offerDeal(made).head,/Once in a career/);
 assert.ok(S.callLines(s,made).some(l=>/once in a career|come around twice|Nobody at your level/i.test(l)));
 // The cooldown is on: the next roll can't be a jackpot however the dice fall.
 rig(s,.99);assert.ok(!lucky(s,makeOffer(s,paid,0,'loc:test'),paid).jackpot);
 // Showing up: the cash, your-tier XP and a week's glow on Fame and Celebrity. No permanent extras.
 const money=s.player.money,xp={...s.star.xp};s.energy.current=100;
 const r=S.showUp(s,made.key,made.place);
 assert.equal(s.player.money-money,info.cash+(r.stream?.tips||0));
 for(const x of paid.tiers[0].xp)assert.equal(s.star.xp[x.stat]-xp[x.stat],x.amount);
 assert.equal(r.jackpot,true);assert.equal(r.boosts.length,2);
 assert.equal(L.boostOf(s,'fame'),1);assert.equal(L.boostOf(s,'celebrity'),1);
 week(s);assert.equal(L.boostOf(s,'fame'),0,'the glow lasts a week');
});

test('offers that cost money, and storyline dates, never come up a jackpot',()=>{
 const s=game(4,0),{makeOffer,lucky}=S.starInternals,gather=S.opportunity('private-gathering');
 rig(s,.001);assert.ok(!lucky(s,makeOffer(s,gather,0,'loc:test'),gather).jackpot);
 rig(s,.001);assert.ok(!lucky(s,makeOffer(s,paid,0,'loc:test',{extra:{story:1}}),paid).jackpot);
});

test('a temporary boost lifts the level a stat plays at, steps +2 down to +1, wears off and never adds XP',()=>{
 const s=game(5,600);// level 3 everywhere: D tier
 const xp={...s.star.xp},grade=S.artistGrade(s);
 L.addBoost(s,'fame',2,2,'test');
 assert.equal(S.level(s,'fame'),3);assert.equal(S.playLevel(s,'fame'),5);
 const st=S.starStatus(s),fame=st.stats.find(x=>x.id==='fame');
 assert.equal(fame.boost,2);assert.equal(fame.playLevel,5);assert.equal(fame.boostWeeks,2);
 assert.equal(st.boosted,true);assert.equal(st.boostWeeks,2);assert.equal(st.grade,grade,'your grade is your own');
 // Never more than +2 a stat.
 const t2=game(5,600);L.addBoost(t2,'fame',2,2);L.addBoost(t2,'fame',2,2);assert.equal(L.boostOf(t2,'fame'),2);
 // Moves pay at the boosted tier (at your grade, classic-economy), but their XP stays at yours.
 const m=S.STAR.moves.find(x=>x.stat==='fame'&&x.pay[1]>x.pay[0]);
 if(m){const i=S.moveInfo(s,m);assert.equal(i.tier,1);assert.equal(i.pay,standingPay(m.pay[1],S.gradeRank(S.artistGrade(s)),1));assert.equal(i.xp,S.STAR.locationXp[0]);assert.equal(i.boosted,true);}
 // An offer made at the boosted tier keeps your own tier's XP.
 const {makeOffer,atOwnXp}=S.starInternals,o=S.opportunity('magazine-cover')||paid;
 const made=atOwnXp(s,makeOffer(s,o,S.playTier(s,o.stat),'loc:test'),o);
 if(S.playTier(s,o.stat)>S.tierAt(S.level(s,o.stat))){assert.equal(made.xpTier,0);assert.deepEqual(S.offerInfo(s,made).xp,o.tiers[0].xp);}
 week(s);assert.equal(L.boostOf(s,'fame'),1,'+2 steps down to +1 halfway');
 week(s);assert.equal(L.boostOf(s,'fame'),0);assert.equal(S.playLevel(s,'fame'),S.level(s,'fame'));
 assert.equal(L.activeBoosts(s).length,0);
 assert.ok(s.star.xp.fame<=xp.fame+2000,'nothing permanent beyond normal play');
});

test('windfalls: yacht party, royal wedding, viral clip and trailer each play out with cash and a boost',()=>{
 // Yacht party: books a date paying 4x a paid appearance, and leaves Celebrity boosted.
 let s=popGame(6,1500);
 assert.ok(St.startWindfall(s,'yacht'));cardsOk(s);
 let st=St.activeStories(s).find(x=>x.id==='yacht');
 assert.equal(st.fee,St.usualFee(s)*St.YACHT_FEE);
 St.answer(s,st.key,'yes');
 let o=S.allOffers(s).find(x=>x.id==='yacht-party');assert.ok(o,'booked');assert.equal(o.cash,st.fee);
 s.week=o.on;s.energy.current=100;let money=s.player.money;
 S.showUp(s,o.key,o.place);
 assert.equal(s.player.money-money,st.fee);assert.equal(L.boostOf(s,'celebrity'),1);cardsOk(s);
 // Royal wedding: B-list and up only.
 s=popGame(7,600);assert.ok(!St.startWindfall(s,'royal'),'not at D-list');
 s=popGame(7,4000);assert.ok(St.startWindfall(s,'royal'));cardsOk(s);
 st=St.activeStories(s).find(x=>x.id==='royal');St.answer(s,st.key,'yes');
 o=S.allOffers(s).find(x=>x.id==='royal-wedding');s.week=o.on;s.energy.current=100;
 S.showUp(s,o.key,o.place);assert.equal(L.boostOf(s,'celebrity'),2);cardsOk(s);
 // Viral clip: leaning in boosts Fame by two; licensing pays.
 s=popGame(8,1500);assert.ok(St.startWindfall(s,'viral'));cardsOk(s);
 st=St.activeStories(s).find(x=>x.id==='viral');St.answer(s,st.key,'ride');assert.equal(L.boostOf(s,'fame'),2);cardsOk(s);
 s=popGame(8,1500);St.startWindfall(s,'viral');st=St.activeStories(s).find(x=>x.id==='viral');money=s.player.money;
 St.answer(s,st.key,'license');assert.equal(s.player.money-money,st.fee);assert.equal(L.boostOf(s,'fame'),1);
});

test('the trailer: take the fee now, or hold out for double and maybe lose it',()=>{
 const withSong=seed=>{const s=popGame(seed,1500);s.packages.released.push({id:9999,type:'Studio Recording',name:'Glass Skies',collaborators:[]});return s;};
 let s=withSong(9);assert.ok(St.startWindfall(s,'trailer'));cardsOk(s);
 let st=St.activeStories(s).find(x=>x.id==='trailer'),money=s.player.money;
 St.answer(s,st.key,'take');assert.equal(s.player.money-money,st.fee);assert.equal(L.boostOf(s,'fame'),1);
 let won=0,lost=0;
 for(let seed=1;seed<=24;seed++){
  s=withSong(seed);St.startWindfall(s,'trailer');st=St.activeStories(s).find(x=>x.id==='trailer');
  St.answer(s,st.key,'hold');money=s.player.money;week(s);cardsOk(s);
  const scenes=D.notices(s).map(n=>n.scene);
  if(scenes.includes('trailer-double')){won++;assert.equal(D.notices(s).find(n=>n.scene==='trailer-double').facts.fee,st.fee*St.HOLD_OUT);assert.ok(L.boostOf(s,'fame')>=1);}
  else if(scenes.includes('trailer-passed'))lost++;
 }
 assert.ok(won>0&&lost>0,`${won} won, ${lost} lost`);
});

test('windfalls and jackpots stay rare over a long career',()=>{
 for(const seed of [1,2,3]){
  const s=game(seed,1500);let windfalls=0,last=-99;
  for(let i=0;i<120;i++){
   const r=week(s);
   if(St.WINDFALLS.includes(r.story?.started)){windfalls++;assert.ok(s.week-last>=St.WINDFALL_GAP,'windfalls spaced out');last=s.week;}
   for(const n of D.notices(s))if(!D.waitsForAnswer(s,n))D.seeNotice(s,n.key);
   for(const n of D.notices(s).filter(n=>D.waitsForAnswer(s,n))){const c=St.choices(n);St.answer(s,n.story,c[c.length-1].pick,c[c.length-1].prompt?'Mine':undefined);}
  }
  assert.ok(windfalls<=120/St.WINDFALL_GAP+1,`${windfalls} windfalls in 120 weeks`);
 }
});
