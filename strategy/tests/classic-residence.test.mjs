import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as T from '../classic-travel.js';
import {setPremiumAccess} from '../classic-premium.js';
setPremiumAccess(true);
import * as L from '../classic-lifestyle.js';

const game=(money=50000)=>{const s=C.createClassicGame({name:'Nova',seed:7,startDate:'2026-01-05T12:00:00Z'});s.player.money=money;return s;};
const keys=(s,city)=>T.stayOptions(s,city).map(o=>o.key);

test('a new career starts in a rented room in the Realms, and rent is taken at Next Week',()=>{
 const s=game(),r=T.residenceOf(s);
 assert.equal(r.city,'vicecity');assert.equal(r.key,'rent:starter');assert.equal(r.rate,T.rentRate('vicecity','starter'));
 assert.equal(S.homeOf(s).id,'starter');
 const before=s.player.money,week=C.nextWeek(s);
 assert.equal(week.rent.paid,r.rate);assert.equal(week.rent.city,'The Realms');
 assert.ok(s.player.money<=before-r.rate+week.income+(week.merch||0)+(week.brand||0)+(week.stream?.subPay||0));
});

test('rent depends on the city and the place: Lagos is cheaper than London, a penthouse dearer than a flat',()=>{
 assert.ok(T.rentRate('lagos','starter')<T.rentRate('london','starter'));
 for(const c of S.CITIES){
  assert.ok(T.rentRate(c.id,'starter')<T.rentRate(c.id,'home')&&T.rentRate(c.id,'home')<T.rentRate(c.id,'penthouse'),c.id);
  assert.ok(T.HOTELS[c.id],`${c.id} has a hotel`);
 }
});

test('flying asks where you stay: rent, the hotel or a home you own there',()=>{
 const s=game(200000);
 assert.deepEqual(keys(s,'london'),['rent:starter','rent:home','rent:penthouse','hotel']);
 const r=T.fly(s,'london','economy','rent:home');
 assert.equal(r.residence.key,'rent:home');assert.equal(r.stay,null);assert.equal(T.hotelStay(s),null);
 assert.equal(r.paid,T.rentRate('london','home'),'a week up front');
 assert.equal(S.homeOf(s).id,'home');
 assert.match(T.flightSummary(r),/Renting a thatched cottage/);
 assert.equal(C.nextWeek(s).rent.paid,T.rentRate('london','home'));
 // The hotel instead: billed by the week, no rent.
 const h=T.fly(s,'paris','first','hotel');
 assert.equal(h.residence.kind,'hotel');assert.equal(T.hotelStay(s).hotel,'Hôtel Montaigne');
 const w=C.nextWeek(s);assert.equal(w.rent,undefined);assert.equal(w.hotel.hotel,'Hôtel Montaigne');
});

test('you pick the city a home is in, and owning one there lets you stay rent-free',()=>{
 const s=game(60e6);
 const p=L.buyLuxury(s,'Belfalas Beach Hall','tokyo');
 assert.equal(p.city,'tokyo');
 assert.equal(L.buyLuxury(s,'Smial in Hobbiton').city,'vicecity','the city you are in by default');
 assert.equal(L.buyLuxury(s,'Dwarf-made gold signet ring from Erebor').city,undefined,'only homes have a city');
 assert.throws(()=>L.buyLuxury(s,'Smial in Hobbiton','atlantis'),/not on the map/);
 const tokyo=T.stayOptions(s,'tokyo');
 assert.equal(tokyo[0].key,`owned:${p.id}`);assert.equal(tokyo[0].rate,0);assert.ok(tokyo[0].upkeep>0);
 assert.ok(!T.stayOptions(s,'london').some(o=>o.kind==='owned'));
 const r=T.fly(s,'tokyo','first');
 assert.equal(r.residence.kind,'owned','a home you own is the default');
 assert.equal(S.homeOf(s).id,'beach');
 assert.match(T.flightSummary(r),/Home to your Belfalas Beach Hall/);
 const w=C.nextWeek(s);assert.equal(w.rent,undefined);assert.equal(w.hotel,undefined);assert.ok(w.maintenance>0);
});

test('you can move without flying, but not into somewhere you cannot afford',()=>{
 const s=game(2000);
 assert.throws(()=>T.moveHome(s,'rent:starter'),/already live/);
 assert.throws(()=>T.moveHome(s,'rent:penthouse'),/You need/);
 const r=T.moveHome(s,'rent:home');
 assert.equal(T.residenceOf(s).key,'rent:home');assert.equal(s.player.money,2000-T.rentRate('vicecity','home'));
 assert.match(T.moveSummary(r),/Rented a thatched cottage/);
 s.player.money=1e6;T.moveHome(s,'hotel');
 assert.equal(T.hotelStay(s).hotel,'The Prancing Pony');
 T.moveHome(s,'rent:starter');
 assert.equal(T.hotelStay(s),null,'moving out checks you out of the hotel');
});

test('rent is always taken: without the money you go into debt, and there is no energy cost',()=>{
 const s=game(0),rate=T.rentRate('vicecity','starter');
 const w1=C.nextWeek(s);
 assert.equal(w1.rent.paid,rate);
 assert.ok(s.player.money<0,'the balance goes negative');
 assert.equal(w1.debt,-s.player.money);assert.ok(w1.rent.debt>0);
 assert.equal(s.energy.current,C.classicStatus(s).maxEnergy,'missing rent does not touch energy');
 assert.equal(s.travel.owed,0);assert.equal('missed' in s.travel,false);
 for(const k of ['warning','owed','missed','energyLost'])assert.equal(k in w1.rent,false,k);
 const before=s.player.money;s.player.money=before;
 const w2=C.nextWeek(s);
 assert.equal(w2.rent.paid,rate,'only this week, nothing carried over');
 assert.ok(s.player.money<before,'debt grows');
 s.player.money=10000;
 const w3=C.nextWeek(s);
 assert.equal(w3.rent.paid,rate);assert.equal(w3.rent.debt,0);assert.equal(w3.debt,0);
});

test('in debt you cannot buy anything',()=>{
 const s=game(-500);
 assert.throws(()=>T.moveHome(s,'rent:home'),/You need/);
 assert.throws(()=>L.buyLuxury(s,'Thatched Cottage in Bree'),/need|afford|money/i);
 assert.ok(T.flightOptions(s,'london').every(o=>o.blocked),'no flights out while in debt');
});

test('moving into the studio flat broke puts the week on your balance as debt',()=>{
 const s=game(10000);T.moveHome(s,'rent:home');s.player.money=0;
 const r=T.moveHome(s,'rent:starter');
 assert.equal(s.player.money,-T.rentRate('vicecity','starter'));
 assert.match(T.moveSummary(r),/in debt/);
});

test('back rent from an old save is taken at the next Next Week, into debt if need be',()=>{
 const s=game(0);s.travel.owed=700;s.travel.missed=1;
 s.player.properties.push({name:'Smial in Hobbiton',type:'Real Estate',price:2e6,tier:'F',year:2026,id:'h1',city:'vicecity'});
 T.moveHome(s,'owned:h1');
 s.player.money=0;const w=C.nextWeek(s);
 assert.equal(w.rent.back,700);assert.equal(w.rent.paid,700);
 assert.equal(s.travel.owed,0);assert.ok(s.player.money<0);
});

test('selling the home you live in moves you out',()=>{
 const s=game(10e6);
 const p=L.buyLuxury(s,'Thatched Cottage in Bree');T.moveHome(s,`owned:${p.id}`);
 assert.equal(T.residenceOf(s).kind,'owned');
 let r;for(let i=0;i<50&&!(r?.sold);i++){s.energy.current=100;r=L.sellLuxury(s,p.id,.1);}
 assert.equal(r.movedOut,true);
 assert.equal(T.residenceOf(s).key,'rent:starter');assert.equal(S.homeOf(s).id,'starter');
 C.nextWeek(s);assert.equal(s.travel.residence.key,'rent:starter');
});

test('a save from before residences settles in: homes go to Vice City and an abroad hotel stay carries on',()=>{
 const s=game(1e6);
 s.player.properties.push({name:"Marble Mansion in King's Landing",type:'Real Estate',price:45e6,tier:'S',year:2026,id:'old'});
 delete s.travel;
 assert.equal(T.residenceOf(s).kind,'owned');assert.equal(S.homeOf(s).id,'mansion');
 C.normalizeClassic(s);
 assert.equal(s.player.properties.find(p=>p.id==='old').city,'vicecity');
 assert.equal(s.travel.residence.key,'owned:old');
 // Abroad in a hotel.
 const t=game(1e6);T.fly(t,'seoul','first','hotel');delete t.travel.residence;
 assert.equal(T.residenceOf(t).kind,'hotel');
 assert.equal(C.nextWeek(t).hotel.hotel,'The Han River Hotel');
});
