import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime as E} from '../../src/strategy/engine-runtime.js';
import {tickPerformances} from '../performances.js';
function setup(){const s=E.createGame(418);s.funds=1000;s.musicCatalog=[{id:'song',name:'Test',kind:'track',releasedDay:0,quality:1}];return s;}
function request(s){return {name:'First Tour',coordinator:'ivan',venues:[E.TOUR_VENUES[0].id,E.TOUR_VENUES[1].id],setlist:['song'],startDay:s.day+7,spacing:3,production:'basic',pricing:'standard',merch:'essentials'};}
test('tour booking spends upfront, reserves crew and artist, and prevents double booking',()=>{const s=setup(),r=request(s),f=E.tourForecast(s,r),before=E.metrics(s).committed;assert.equal(f.error,null);const t=E.bookTour(s,r);assert.equal(s.funds,1000-f.cost);assert.equal(E.metrics(s).committed,before+f.people);assert.equal(E.character(s,'ivan').status,'busy');assert.ok(E.tourForecast(s,r).error);assert.equal(t.end,10);assert.deepEqual(E.importGame(s).performances,s.performances);});
test('scheduled shows pay tickets and net merch exactly once, then release crew',()=>{const s=setup(),t=E.bookTour(s,request(s));const prepaid=s.funds;s.day=6;tickPerformances(s);assert.equal(t.results.length,0);s.day=7;tickPerformances(s);assert.equal(t.results.length,1);const a=t.results[0];assert.equal(s.funds,prepaid+a.tickets+a.merchGross-a.merchCost);tickPerformances(s);assert.equal(t.results.length,1);s.day=10;tickPerformances(s);assert.equal(t.status,'completed');assert.equal(E.character(s,'ivan').status,'available');assert.equal(E.activeTours(s).length,0);assert.equal(E.metrics(s).committed,0);for(const r of t.results){assert.ok(r.attendance<=r.capacity);assert.equal(r.profit,r.tickets+r.merchGross-r.merchCost-r.cost);}});
test('cancellation keeps prepaid costs and restores availability; defection stops remaining shows',()=>{const s=setup(),t=E.bookTour(s,request(s)),funds=s.funds;E.cancelTour(s,t.id);assert.equal(s.funds,funds);assert.equal(E.character(s,'ivan').status,'available');s.day=20;tickPerformances(s);assert.equal(t.results.length,0);const s2=setup(),t2=E.bookTour(s2,request(s2));E.character(s2,'ivan').side='regime';s2.day=7;tickPerformances(s2);assert.equal(t2.status,'cancelled');assert.equal(t2.results.length,0);});
test('invalid dates, venues, unreleased music and missing funds cannot book',()=>{for(const change of [{venues:['missing']},{venues:[E.TOUR_VENUES[0].id,E.TOUR_VENUES[0].id]},{startDay:1},{setlist:['missing']},{spacing:0}]){const s=setup();assert.ok(E.tourForecast(s,{...request(s),...change}).error);}const s=setup();s.funds=0;assert.ok(E.tourForecast(s,request(s)).error);});
test('tour crew is unavailable for recording and promotion; engine turns complete shows',()=>{const s=setup(),r=request(s);s.groups.filter(g=>g.side==='movement').forEach(g=>g.people=0);s.groups.find(g=>g.side==='movement').people=3;const c=s.characters.find(c=>c.id!=='ivan'&&c.side==='movement'&&c.status==='available');E.bookTour(s,r);s.musicCatalog.push({id:'draft',name:'Draft',kind:'track',releasedDay:null,productionState:'draft'});assert.match(E.productionForecast(s,'draft',c.id,'lean').error,/people/);const g=E.promotionOptions(s,'song').find(o=>!o.reason&&o.group!=='player-team');if(g)assert.match(E.promotionForecast(s,'song',g.group,c.id,'lean').error,/crew/);E.advance(s,10);assert.equal(s.performances[0].results.length,2);assert.equal(s.performances[0].status,'completed');assert.equal(s.weeklySummaries[0].performances.length,1);});
test('stage design survives saves and follows each show without duplicate payouts',()=>{const s=setup(),design={color:'#ec4545',platforms:2,centers:3,sides:1,rigs:1,setIndex:0,dancers:2};const t=E.bookTour(s,{...request(s),stageDesign:design});const restored=E.importGame(JSON.parse(JSON.stringify(s)));assert.deepEqual(restored.performances[0].stageDesign,design);restored.day=10;tickPerformances(restored);const events=restored.log.filter(e=>e.show);assert.equal(events.length,2);assert.deepEqual(events[0].show.stageDesign,design);assert.equal(events[0].show.tourId,t.id);assert.equal(events[1].show.index,1);const funds=restored.funds;tickPerformances(restored);assert.equal(restored.funds,funds);assert.equal(restored.log.filter(e=>e.show).length,2);});
test('stage choices determine production budget, crew and quality without a separate package',()=>{
 const s=setup(),r=request(s);delete r.production;
 r.stageDesign={platforms:0,sides:0,centers:0,rigs:0,setIndex:0,dancers:0};
 const lean=E.tourForecast(s,r),base=E.stageProduction(r.stageDesign);
 assert.equal(lean.error,null);assert.equal(base.cost,4);assert.equal(base.people,3);
 const full={platforms:2,sides:5,centers:6,rigs:2,setIndex:5,dancers:2};
 const bigger=E.tourForecast(s,{...r,stageDesign:full});
 assert.ok(bigger.cost>lean.cost);assert.ok(bigger.people>lean.people);
 assert.equal(bigger.cost-lean.cost,(E.stageProduction(full).cost-base.cost)*r.venues.length);
 assert.deepEqual(E.stageProduction({...full,color:'#ff0000',headwear:7}),E.stageProduction(full));
});
test('booked stage setup is a snapshot and drives show expenses after save/load',()=>{
 const s=setup(),r={...request(s),stageDesign:{platforms:2,dancers:2}},f=E.tourForecast(s,r),t=E.bookTour(s,r);
 r.stageDesign.platforms=0;
 assert.equal(t.stageDesign.platforms,2);
 const restored=E.importGame(JSON.parse(JSON.stringify(s)));restored.day=10;tickPerformances(restored);
 assert.equal(restored.performances[0].results.reduce((n,x)=>n+x.cost,0),f.cost);
 assert.equal(restored.performances[0].productionSetup.cost,E.stageProduction(t.stageDesign).cost);
});
