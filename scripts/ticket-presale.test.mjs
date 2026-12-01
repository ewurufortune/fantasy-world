import test from 'node:test';import assert from 'node:assert/strict';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {buildUpdateScenes} from '../src/strategy/update-scenes.mjs';
import {ticketPresale,sectionFill,salesCurve,venueLayout} from '../src/strategy/ticket-presale.mjs';
const tour=venue=>({id:12,name:'Midnight Mirror Tour',status:'scheduled',createdDay:10,startDay:52,spacing:7,venues:[venue,'na_1'],results:[]});
const game=(day,venue='uk_11')=>{const s=E.createGame(41,{background:'scratch',name:'Nova'});s.day=day;s.performances=[tour(venue)];return s;};
test('ticket sales build week by week toward show night without changing the game',()=>{
 let last=0;
 for(const day of [17,24,31,38,45,51]){
  const s=game(day),before=JSON.stringify(s),p=ticketPresale(s,{venues:E.TOUR_VENUES,forecast:E.tourForecast});
  assert.equal(JSON.stringify(s),before);
  assert.equal(p.venue,'Royal Albert Hall');assert.equal(p.daysLeft,52-day);assert.equal(p.layout,'theatre');
  assert.ok(p.sold>=p.before&&p.sold<=p.capacity);assert.ok(p.sold>last);assert.equal(p.weekSales,p.sold-p.before);last=p.sold;
 }
});
test('no presale once every show has been played or the tour is over',()=>{
 const s=game(55);assert.equal(ticketPresale(s,{venues:E.TOUR_VENUES}).venue,'Madison Square Garden');
 s.performances[0].status='completed';assert.equal(ticketPresale(s,{venues:E.TOUR_VENUES}),null);
});
test('front sections sell out first and sections add up to the overall figure',()=>{
 for(const layout of ['club','theatre','arena','stadium'])for(const overall of [0,.2,.55,.9,1]){
  const parts=sectionFill(layout,overall);
  assert.ok(Math.abs(parts.reduce((n,p)=>n+p.share*p.fill,0)-overall)<.002,`${layout} ${overall}`);
  for(let i=1;i<parts.length;i++)assert.ok(parts[i-1].fill>=parts[i].fill);
 }
 assert.equal(salesCurve(0),0);assert.equal(salesCurve(1),1);
 assert.deepEqual([400,5272,20789,90000].map(venueLayout),['club','theatre','arena','stadium']);
});
test('the weekly recap includes a ticket sales card for an upcoming show',()=>{
 const s=game(24),report={day:24,funds:95,change:0,income:0,pending:1,music:{payout:0,entries:[]}};
 const card=buildUpdateScenes(s,[],report).find(c=>c.presale);
 assert.ok(card);assert.equal(card.category,'Ticket sales');assert.equal(card.presale.daysLeft,28);
 assert.equal(buildUpdateScenes(game(24),[],null).some(c=>c.presale),false);
});
