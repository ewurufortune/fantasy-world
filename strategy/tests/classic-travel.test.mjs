import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as T from '../classic-travel.js';
import {setPremiumAccess} from '../classic-premium.js';
setPremiumAccess(true);
import * as F from '../classic-fade.js';
import * as B from '../classic-forbes.js';

const game=(money=50000,seed=7)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=money;return s;};
const busy=s=>{s.star.xp.fame+=1;}; // stands in for any move that earns Renown XP

test('every pair of cities has a flight, and first class and charters cost more than economy',()=>{
 for(const a of S.CITIES)for(const b of S.CITIES){
  if(a.id===b.id)continue;
  const f=T.routeFares(a.id,b.id);
  assert.ok(f.hours>=1&&f.hours<=24,`${a.id}-${b.id}`);
  assert.deepEqual(f,T.routeFares(b.id,a.id));
  assert.ok(f.economy<f.first&&f.first<f.charter);
 }
});

test('economy is cheap but costs energy; first class and the jet land you rested',()=>{
 const s=game(),o=Object.fromEntries(T.flightOptions(s,'tokyo').map(x=>[x.id,x]));
 assert.ok(o.economy.energy>0);assert.equal(o.first.energy,0);assert.equal(o.charter.energy,0);
 assert.ok(o.charter.hours<o.economy.hours);assert.equal(o.jet,undefined);
 const before=s.player.money,energy=s.energy.current,r=T.fly(s,'tokyo','economy');
 assert.equal(S.cityOf(s).id,'tokyo');
 assert.equal(s.energy.current,energy-o.economy.energy);
 assert.equal(s.player.money,before-o.economy.price-r.stay.rate);
 assert.match(T.flightSummary(r),/The mail coach to Tokyo/);
});

test('owning a jet makes flying free, and a helicopter does not count',()=>{
 const s=game();
 s.player.properties.push({name:'Helicopter',type:'Aircrafts',price:1800000});
 assert.equal(T.ownJet(s),null);
 s.player.properties.push({name:'Gulfstream G650',type:'Aircrafts',price:65000000});
 const jet=T.flightOptions(s,'london').find(o=>o.id==='jet');
 assert.equal(jet.price,0);assert.equal(jet.name,'Gulfstream G650');
 assert.ok(!T.flightOptions(s,'london').some(o=>o.id==='charter'));
});

test('you cannot fly in a class you cannot afford, but economy home is always open',()=>{
 const s=game(100000);T.fly(s,'paris','first');
 s.player.money=0;
 assert.throws(()=>T.fly(s,'london','economy'),/You need/);
 const home=T.flightOptions(s,'vicecity').find(o=>o.id==='economy');
 assert.equal(home.blocked,'');assert.equal(home.credit,true);
 const r=T.fly(s,'vicecity','economy');
 assert.ok(s.player.money<0);assert.equal(r.stay,null);assert.equal(r.checkedOut.hotel,'Hôtel Montaigne');
});

test('the hotel bills you every week you stay away, by your tier, and stops when you fly home',()=>{
 const s=game();T.fly(s,'london','first');
 const rate=T.hotelStay(s).rate;assert.equal(rate,420*7);
 const before=s.player.money,week=C.nextWeek(s);
 assert.equal(week.hotel.rate,rate);assert.equal(week.hotel.weeks,2);
 T.fly(s,'vicecity','first');
 assert.equal(T.hotelStay(s),null);assert.equal(C.nextWeek(s).hotel,undefined);
 assert.ok(before>s.player.money);
 s.star.xp={fame:9000,celebrity:9000,starQuality:9000};
 assert.equal(T.hotelRoom(s,'london').room,'Penthouse suite');
 assert.equal(T.hotelRoom(s,'poppywood').hotel,'The Sunset Marquee');
});

test('fame fades only after a quiet week, with a warning first, and never below the tier under your best',()=>{
 const s=game();s.star.xp={fame:3000,celebrity:0,starQuality:0};
 C.nextWeek(s); // sets the baseline
 const warned=C.nextWeek(s);
 assert.ok(warned.fade?.warning||s.star.fade.quiet>=1);
 let w;for(let i=0;i<40;i++)w=C.nextWeek(s);
 const peak=S.levelFor(3000);
 assert.equal(s.star.xp.fame,F.floorFor(peak));
 assert.ok(S.levelFor(s.star.xp.fame)<peak);
 assert.ok(s.mail.some(m=>m.subject==='People are forgetting you'));
});

test('a big move each week keeps fame from fading',()=>{
 const s=game(50000,8);s.star.xp={fame:3000,celebrity:0,starQuality:0};
 for(let i=0;i<6;i++){busy(s);C.nextWeek(s);}
 assert.equal(s.star.xp.fame,3006);
 assert.equal(F.fadeStatus(s).fading,false);
});

test('a new career with no XP gets no fading warnings',()=>{
 const s=game();for(let i=0;i<4;i++)assert.equal(C.nextWeek(s).fade,undefined);
});

test('the Forbes list slots you in by net worth: cash, what you own and your brand',()=>{
 const s=game(10000);
 let list=B.forbesList(s);
 assert.equal(list.onList,false);assert.equal(list.ranked,false);assert.equal(list.rank,null);
 assert.ok(!list.rows.some(r=>r.you)&&!list.near.some(r=>r.you),'unranked, you are left off the list');
 assert.equal(list.near.at(-1).rank,B.RICH_LIST.length);assert.equal(list.above,B.RICH_LIST.at(-1));
 const last=B.RICH_LIST.at(-1).worth;
 s.player.money=last;assert.equal(B.forbesList(s).ranked,false,'tying the last person is not passing them');
 s.player.money=last+1;list=B.forbesList(s);assert.equal(list.rank,B.RICH_LIST.length);assert.ok(list.near.some(r=>r.you&&r.rank===B.RICH_LIST.length));
 s.player.money=10000;
 assert.equal(list.rows.length,100);
 s.player.properties.push({name:'Gulfstream G650',type:'Aircrafts',price:65000000});
 list=B.forbesList(s);
 assert.equal(list.worth.vehicles,65000000);assert.ok(list.onList);
 const me=list.rows.find(r=>r.you);assert.equal(me.rank,list.rank);assert.equal(me.name,'Nova');
 assert.ok(list.rows[me.rank-2].worth>=me.worth);
 s.player.money=5e9;assert.equal(B.forbesList(s).rank,1);
 assert.equal(B.worthText(1600000000),'1.6B gold');assert.equal(B.worthText(45000000),'45M gold');assert.equal(B.worthText(120000),'120K gold');assert.equal(B.worthText(800),'800 gold');
});

test('every Forbes profile ranks its person and compares them with you',()=>{
 const s=game(10000);
 const oprah=B.forbesProfile(s,'Tywin Lannister');
 assert.equal(oprah.person.rank,1);assert.equal(oprah.above,undefined);assert.equal(oprah.below.rank,2);
 assert.equal(oprah.vsYou,3000000000-10000);assert.equal(oprah.richerThan,100);assert.equal(oprah.nearby.length,2);
 const you=B.forbesProfile(s,'you');
 assert.ok(you.person.you);assert.equal(you.person.rank,null);assert.equal(you.ranked,false);assert.equal(you.onList,false);assert.equal(you.worth.total,10000);
 assert.equal(you.above.rank,B.RICH_LIST.length);assert.ok(!you.nearby.some(n=>n.you));
 assert.ok(!B.forbesProfile(s,B.RICH_LIST.at(-1).name).nearby.some(n=>n.you));
 s.player.money=1e6;const ranked=B.forbesProfile(s,'you');assert.equal(ranked.person.rank,B.forbesList(s).rank);assert.ok(ranked.ranked);s.player.money=10000;
 assert.equal(B.forbesProfile(s,'Nobody Real'),null);
 assert.equal(B.industryOf('Casterly Rock gold mines'),'Mines & Treasure');assert.equal(B.industryOf('Toussaint vineyards'),'Inns, Food & Drink');assert.equal(B.industryOf('Ferry on the Brandywine'),'Trade & Shipping');
 assert.match(oprah.about,/^Tywin Lannister is #1 in the Ledger of the Realm's Richest/);assert.ok(!B.RICH_LIST.some(c=>/Oprah|Kardashian|MrBeast/.test(c.name)));
 for(const c of B.RICH_LIST)assert.ok(B.industryOf(c.source));
});
