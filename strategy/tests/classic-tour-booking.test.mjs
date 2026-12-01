import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../classic-market.js';
import * as C from '../classic.js';
import * as ST from '../classic-star.js';

const game=(seed=7)=>C.createClassicGame({name:'Nova',seed,startDate:'2026-01-02T12:00:00Z'});
const weeks=(s,n)=>{for(let i=0;i<n;i++){s.energy.current=100;C.nextWeek(s);}};
const arenas=n=>C.VENUES.filter(v=>v.type==='arena'&&v.region==='North America').slice(0,n).map(v=>v.id);
const booking=(extra={})=>({name:'Glow Tour',venueIds:arenas(2),intensity:1,leadWeeks:2,pricing:'standard',merch:'essentials',stageDesign:{setIndex:1,platforms:1},setList:[],...extra});

test('booking charges rent, stage and merch setup up front and prices each venue by tier',()=>{
 const s=game();M.setAudience(s,2e7);s.player.money=1e8;s.energy.current=100;
 const f=C.tourForecast(s,booking());
 assert.equal(f.error,null);
 const stage=C.tourStage({setIndex:1,platforms:1}).cost;
 assert.equal(f.cost,f.rent+stage*2+C.TOUR_MERCH.essentials.setup*2);
 const before=s.player.money,t=C.createTour(s,booking());
 assert.equal(before-s.player.money,f.cost);
 assert.equal(t.upfrontCost,f.cost);
 for(const v of t.venues)assert.equal(v.ticketPrice,C.tierPrice(v,'standard'));
 assert.ok(t.venues[0].ticketPrice>t.venues[0].minimumTicketPrice&&t.venues[0].ticketPrice<t.venues[0].maximumTicketPrice);
});

test('premium tickets cost more and sell fewer than accessible ones',()=>{
 const s=game();M.setAudience(s,2e7);s.player.money=1e8;s.energy.current=100;
 const cheap=C.tourForecast(s,booking({pricing:'accessible',venueIds:arenas(1)})).stops[0];
 const dear=C.tourForecast(s,booking({pricing:'premium',venueIds:arenas(1)})).stops[0];
 assert.ok(dear.price>cheap.price);
 assert.ok(dear.attendance<=cheap.attendance);
});

test('booking rules: up to 8 stops, a valid tier and an opening week',()=>{
 const s=game();s.player.money=1e9;s.energy.current=100;
 const nine=C.VENUES.slice(0,9).map(v=>v.id);
 assert.match(C.tourForecast(s,booking({venueIds:nine})).error,/up to 8/);
 assert.match(C.tourForecast(s,booking({pricing:'vip'})).error,/ticket tier/);
 assert.match(C.tourForecast(s,booking({leadWeeks:3})).error,/first show/);
 assert.throws(()=>C.createTour(s,booking({name:' '})),/name your tour/);
});

test('the first show waits for the chosen lead time and booked merch pays its margin',()=>{
 const s=game();M.setAudience(s,2e7);s.player.money=1e8;s.energy.current=100;
 const t=C.createTour(s,booking({venueIds:arenas(1),leadWeeks:4}));
 C.launchTour(s,t.id);
 assert.equal(t.sales.shows[0].week,s.week+4);
 weeks(s,3);
 assert.equal(t.sales.shows[0].status==='played',false);
 weeks(s,1);
 const show=t.sales.shows[0];
 assert.equal(show.status,'played');
 const M2=C.TOUR_MERCH.essentials;
 assert.equal(t.sales.totals.merch,Math.round(Math.round(show.sold*M2.rate)*(M2.price-M2.unitCost)*C.TOUR_TAKE.arena),'your share after the promoter');
});

test('one tour at a time, then a rest by your tier before the next',()=>{
 const s=game();M.setAudience(s,2e7);s.player.money=1e9;s.energy.current=100;
 for(const k of ST.STAT_IDS)s.star.xp[k]=ST.xpForLevel(10);// S-list
 const t=C.createTour(s,booking({venueIds:arenas(1),leadWeeks:1}));
 assert.match(C.tourForecast(s,booking({venueIds:arenas(1)})).error,/already planning a tour/);
 C.launchTour(s,t.id);
 assert.match(C.tourForecast(s,booking({venueIds:arenas(1)})).error,/already on tour/);
 for(let i=0;i<4&&!t.isFinished;i++)weeks(s,1);
 assert.ok(t.isFinished);
 assert.equal(t.restWeeks,C.TOUR_REST_WEEKS[4]);
 assert.match(C.tourForecast(s,booking({venueIds:arenas(1)})).error,/break after your last tour/);
 weeks(s,C.TOUR_REST_WEEKS[4]);
 assert.equal(C.tourForecast(s,booking({venueIds:arenas(1)})).error,null);
});

test('a region you just toured buys fewer tickets, and big rooms pay you a share',()=>{
 const s=game();M.setAudience(s,2e7);s.player.money=1e9;s.energy.current=100;
 const fresh=C.tourForecast(s,booking({venueIds:arenas(1)})).stops[0];
 assert.equal(fresh.gross,Math.round(fresh.attendance*fresh.price*C.TOUR_TAKE.arena));
 const t=C.createTour(s,booking({venueIds:arenas(1),leadWeeks:1}));C.launchTour(s,t.id);
 for(let i=0;i<4&&!t.isFinished;i++)weeks(s,1);
 assert.equal(M.regionFatigue(s,{},'North America'),C.TOUR_FATIGUE.demand);
 assert.equal(M.regionFatigue(s,t,'North America'),1,'a tour does not tire its own crowds');
 weeks(s,C.TOUR_FATIGUE.weeks);
 assert.equal(M.regionFatigue(s,{},'North America'),1);
});

test('small rooms pay a scaled stage and merch setup, so a full club can turn a profit',()=>{
 const s=game();M.setAudience(s,2e8);s.player.money=1e8;s.energy.current=100;
 const club=C.VENUES.find(v=>v.type==='club'&&v.capacity===400);
 assert.equal(club.rentCost,400*C.CLUB_RENT_PER_SEAT);
 const f=C.tourForecast(s,booking({venueIds:[club.id],stageDesign:{}}));
 assert.equal(f.production,C.tourStage({}).cost*C.VENUE_SCALE.club);
 assert.equal(f.merchSetup,C.TOUR_MERCH.essentials.setup*C.VENUE_SCALE.club);
 assert.equal(f.cost,club.rentCost+f.production+f.merchSetup);
 const stop=f.stops[0];
 assert.equal(stop.attendance,club.capacity);
 assert.ok(stop.profit>0,`sold-out club should profit, got ${stop.profit}`);
});
