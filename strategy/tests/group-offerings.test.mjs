import test from 'node:test';
import assert from 'node:assert/strict';
import {circles} from '../industry-circles.js';
import {GROUP_OFFERINGS,groupOffers} from '../group-offerings.js';
import {runtime as E} from '../../src/strategy/engine-runtime.js';
import {promotionType,tickMusic} from '../music.js';
import {tickBrands} from '../brands.js';
import {tickPerformances} from '../performances.js';
import {finishProductions} from '../production.js';
const setup=()=>{const s=E.createGame(418);s.funds=1000;s.musicCatalog=[{id:'song',name:'Release',kind:'track',releasedDay:0,quality:1},{id:'draft',name:'Draft',kind:'track',releasedDay:null,productionState:'draft'}];for(const g of s.groups)if(GROUP_OFFERINGS[g.id])g.side='movement';return s;};
test('every current circle has an explicit, distinct offering profile with bounded effects',()=>{
 assert.deepEqual(Object.keys(GROUP_OFFERINGS).sort(),circles.map(g=>g.id).sort());
 const names=new Set(),descriptions=new Set(),bonuses={sales:new Set(),reviews:new Set()};
 for(const g of circles){const p=GROUP_OFFERINGS[g.id];let count=0;assert.ok(['Stans','Youth Audience','International Audience','Alternative Audience','Critics'].includes(p.audience));for(const kind of ['music','live','brand']){const offers=groupOffers(g.id,kind);assert.equal(new Set(offers.map(o=>o.effect)).size,offers.length,`${g.id}: ambiguous ${kind} selection`);for(const o of offers){count++;assert.ok(!names.has(o.name),`Repeated offer: ${o.name}`);names.add(o.name);descriptions.add(o.description);assert.ok(o.description.length>35);assert.ok(['sales','reviews'].includes(o.effect));bonuses[o.effect].add(o.bonus);assert.ok(o.bonus>0&&o.bonus<1);assert.ok(o.cost>=10&&o.cost<=16);assert.ok(o.people>=2&&o.people<=3);if(o.types){assert.equal(kind,'brand');assert.ok(o.types.every(t=>E.BRAND_TYPES.includes(t)));}}}assert.ok(count>=2,`${g.id} has no useful profile`);}
 assert.equal(names.size,256);assert.equal(descriptions.size,256);assert.equal(bonuses.sales.size,3);assert.equal(bonuses.reviews.size,3);
 assert.deepEqual(groupOffers('unknown','music'),[]);
});
test('specialties restrict offers by project and product type, including engine validation',()=>{
 const s=setup();assert.equal(E.backingOptions(s,'music').some(o=>o.group==='fashion'&&o.effect==='reviews'),false);assert.equal(E.backingOptions(s,'live').some(o=>o.group==='factory'&&o.effect==='reviews'),true);assert.equal(E.backingOptions(s,'brand','Makeup').some(o=>o.group==='fashion'),false);assert.equal(E.backingOptions(s,'brand','Clothing').some(o=>o.group==='fashion'),true);assert.equal(E.backingOptions(s,'brand','Clothing').some(o=>o.group==='beauty'),false);
 const b=E.createBrand(s,'Test','Makeup'),r={name:'Drop',batch:'small',pricing:'standard',coordinator:'ivan',backing:{group:'fashion',effect:'reviews'}};
 assert.match(E.collectionForecast(s,b.id,r).error,/does not offer/);assert.throws(()=>E.launchCollection(s,b.id,r));
 assert.equal(E.backingOptions(s,'brand','Other').some(o=>o.group==='gaming'),true);
 for(const kind of ['music','live','brand'])assert.ok(E.backingOptions(s,kind).every(o=>o.group!=='playerTeam'&&!E.isAudience(s.groups.find(g=>g.id===o.group))));
});
test('music promotions retain authored names and audience, including alternate and specialist circles',()=>{
 const s=setup();assert.equal(promotionType(s.groups.find(g=>g.id==='indie')).audience,'Alternative Audience');assert.equal(promotionType(s.groups.find(g=>g.id==='factory')),null);
 const options=E.promotionOptions(s,'song');assert.equal(new Set(options.map(o=>o.name)).size,options.length);assert.ok(options.every(o=>o.description));
 const expected=options.find(o=>o.group==='gaming'),a=E.promoteMusic(s,'song','gaming','ivan','lean');assert.equal(a.name,expected.name);assert.equal(a.description,expected.description);assert.notEqual(a.name,'Lean');s.day=a.end;tickMusic(s);assert.equal(s.music.promotions[0].name,expected.name);assert.equal(E.promotionBoost(s,s.musicCatalog[0]),expected.boost);
});
test('specialist review backing charges the authored fee and applies the authored bonus',()=>{
 const s=setup(),support={group:'factory',effect:'reviews',bonus:99,cost:0},f=E.productionForecast(s,'draft','ivan','standard',[],support),base=E.productionForecast(s,'draft','ivan','standard');assert.equal(f.cost-base.cost,16);assert.equal(f.people-base.people,3);assert.equal(f.backing.bonus,.8);E.startProduction(s,'draft','ivan','standard',[],support);s.day=s.music.productions[0].end;finishProductions(s);assert.equal(s.musicCatalog[1].reviewBonus,.8);assert.equal(s.musicCatalog[1].projectBacking.name,'Vocal workshop');
});
test('tour fee stays exact across seven stops and specialist review is actually applied',()=>{
 const s=setup(),r={name:'Tour',coordinator:'ivan',startDay:s.day+7,spacing:3,venues:E.TOUR_VENUES.slice(0,7).map(v=>v.id),setlist:['song'],production:'basic',pricing:'standard',merch:'none'},base=E.tourForecast(s,r),f=E.tourForecast(s,{...r,backing:{group:'factory',effect:'reviews'}});assert.equal(f.cost-base.cost,16);assert.equal(f.people-base.people,3);assert.equal(Math.round((f.stops[0].rating-base.stops[0].rating)*10),8);const t=E.bookTour(s,{...r,backing:{group:'factory',effect:'reviews'}});s.day=t.end;tickPerformances(s);assert.equal(t.results.reduce((n,r)=>n+r.cost,0),t.cost);assert.ok(t.results.every(r=>Number.isInteger(r.cost)&&r.backingApplied));assert.equal(JSON.parse(JSON.stringify(t)).backing.name,'Stagecraft rehearsal');
});
test('brand forecast and actual launch use specialty bonus rather than a fixed value',()=>{
 const s=setup(),b=E.createBrand(s,'Threads','Clothing'),r={name:'Capsule',batch:'small',pricing:'standard',coordinator:'ivan',backing:{group:'fashion',effect:'reviews'}},f=E.collectionForecast(s,b.id,r),base=E.collectionForecast(s,b.id,{...r,backing:null});assert.equal(f.cost-base.cost,16);assert.equal(Math.round((f.rating-base.rating)*10),8);const c=E.launchCollection(s,b.id,r);s.day=c.end;tickBrands(s);assert.equal(c.rating,Math.round(f.rating*10)/10);assert.equal(c.backing.name,'Collection design review');
 const salesState=setup(),makeup=E.createBrand(salesState,'Color','Makeup'),sales={...r,batch:'large',backing:{group:'beauty',effect:'sales'}};const sf=E.collectionForecast(salesState,makeup.id,sales);assert.equal(sf.backing.bonus,.3);assert.equal(sf.productionCost,Math.round(120*sf.designPricing.costMultiplier*100)/100);assert.equal(sf.cost,sf.productionCost+16);
});
test('authored offers still enforce alliance, disruption, active jobs and shared cooldown',()=>{
 const s=setup(),g=s.groups.find(g=>g.id==='gaming');g.side='regime';assert.match(E.backingForecast(s,{group:g.id,effect:'sales'},'music').error,/circle/);g.side='movement';g.disruption=2;assert.match(E.backingForecast(s,{group:g.id,effect:'sales'},'live').error,/disrupted/);g.disruption=0;E.startProduction(s,'draft','ivan','lean',[],{group:g.id,effect:'sales'});assert.match(E.backingForecast(s,{group:g.id,effect:'sales'},'brand','Makeup').error,/assigned/);s.day=s.music.productions[0].end;finishProductions(s);assert.match(E.promotionOptions(s,'song').find(o=>o.group===g.id).reason,/Ready/);
});
