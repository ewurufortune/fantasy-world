import test from 'node:test';import assert from 'node:assert/strict';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {createRecord as createDraft,releaseRecord} from '../src/music/catalog.mjs';
import {tickMusic,rankMusic,promoteMusic,promotionOptions,promotionBoost,promotionForecast,cancelPromotion,rivalCredit,initializeMusic} from '../strategy/music.js';
// Market fixtures represent recordings already produced; production has separate tests.
function createRecord(s,options){const r=createDraft(s,options);r.productionState='ready';return r;}
function setup(){const s=E.createGame(418);const t=createRecord(s,{kind:'track',name:'One'});t.id='test-track';releaseRecord(s,t.id);return {s,t};}
test('one week and seven daily turns produce identical music, chart and funds',()=>{
 const {s}=setup(),b=structuredClone(s);E.advance(s,7);for(let i=0;i<7;i++)E.advance(b,1);assert.deepEqual(s,b);
 assert.equal(s.music.chart.length,100);assert.equal(s.music.reports.length,1);assert.ok(s.music.totals.streams>0);assert.ok(s.music.reports[0].payout>0);
 const snapshot=structuredClone(s);tickMusic(s);assert.deepEqual(s,snapshot);
 const reloaded=E.importGame(JSON.stringify(s));assert.deepEqual(reloaded.music,s.music);
 E.advance(s,7);E.advance(reloaded,7);assert.deepEqual(s.music,reloaded.music);
});
test('drafts earn nothing; album streaming rollups never double-count streams',()=>{
 const {s,t}=setup();createRecord(s,{kind:'track',name:'Draft'});const a=createRecord(s,{kind:'album',name:'Album',trackIds:[t.id]});releaseRecord(s,a.id);s.day++;tickMusic(s);
 assert.equal(s.music.totals.streams,s.music.stats[t.id].today.streams);assert.equal(s.music.stats[a.id].today.streams,s.music.stats[t.id].today.streams);
 assert.equal(s.music.totals.sales,s.music.stats[t.id].today.sales+s.music.stats[a.id].today.sales);
 assert.equal(Object.keys(s.music.stats).length,2);
});
test('promotions require alliance, released music and funds; enforce cooldown and diminishing returns',()=>{
 const {s,t}=setup();assert.throws(()=>promoteMusic(s,t.id,'gaming','ivan','lean'));s.groups.find(g=>g.id==='gaming').side='movement';
 const before=s.funds,first=promotionOptions(s,t.id).find(p=>p.group==='gaming').boost;promoteMusic(s,t.id,'gaming','ivan','lean');assert.equal(s.funds,before-12);assert.throws(()=>promoteMusic(s,t.id,'gaming','ivan','lean'));
 assert.equal(promotionBoost(s,t,1),0);s.day=8;tickMusic(s);assert.equal(promotionBoost(s,t,8),first);assert.equal(promotionBoost(s,t,14),first);assert.equal(promotionBoost(s,t,15),0);
 s.groups.find(g=>g.id==='gaming').side='regime';assert.equal(promotionBoost(s,t,1),0);s.groups.find(g=>g.id==='gaming').side='movement';s.day=14;
 assert.ok(promotionOptions(s,t.id).find(p=>p.group==='gaming').boost<first);s.funds=0;assert.throws(()=>promoteMusic(s,t.id,'gaming','ivan','lean'));
});
test('promotion increases streams without touching legitimacy and aggregate overlap is capped',()=>{
 const {s,t}=setup(),base=structuredClone(s);s.groups.find(g=>g.id==='gaming').side='movement';promoteMusic(s,t.id,'gaming','ivan','lean');const legit=s.groups.map(g=>g.movement.legitimacy);
 s.day=8;base.day=8;tickMusic(s);tickMusic(base);assert.ok(s.music.totals.streams>base.music.totals.streams);assert.deepEqual(s.groups.map(g=>g.movement.legitimacy),legit);
 s.music.promotions.push(...Array.from({length:10},()=>({...s.music.promotions[0]})));assert.equal(promotionBoost(s,t),1.5);
});
test('rank history handles new entries, moves, exits and reentries without resetting peaks',()=>{
 const m={chart:[],chartHistory:{}},a={id:'a',name:'a',streams:2000,sales:0},b={id:'b',name:'b',streams:1000,sales:0};
 rankMusic(m,[a,b]);assert.equal(m.chart[0].movement,'new');rankMusic(m,[{...b,streams:3000},a]);assert.equal(m.chart[0].movement,'up');assert.equal(m.chart[1].peak,1);assert.equal(m.chart[1].weeks,2);
 rankMusic(m,[b]);rankMusic(m,[a,b]);assert.equal(m.chart[0].movement,'reentry');assert.equal(m.chart[0].last,null);assert.equal(m.chart[0].weeks,3);
});
test('existing saves start tracking on import day without retroactive earnings',()=>{
 const {s}=setup();delete s.music;s.day=20;const imported=E.importGame(JSON.stringify(s));assert.equal(imported.music.lastDay,20);assert.equal(imported.music.totals.streams,0);E.advance(imported,1);assert.equal(imported.music.reports[0].start,21);assert.equal(imported.music.reports[0].day,21);
});
test('album promotion reaches its tracks but not unrelated singles',()=>{
 const {s,t}=setup(),other=createRecord(s,{kind:'track',name:'Other'}),album=createRecord(s,{kind:'album',name:'LP',trackIds:[t.id]});releaseRecord(s,album.id);releaseRecord(s,other.id);promoteMusic(s,album.id,'students','ivan','lean');
 s.day=8;tickMusic(s);assert.ok(promotionBoost(s,t,8)>0);assert.equal(promotionBoost(s,other,8),0);
});
test('mass releases share attention; year changes preserve catalog and chart history',()=>{
 const {s}=setup(),many=structuredClone(s);
 for(let i=0;i<20;i++){const t=createRecord(many,{kind:'track',name:'Track '+i});releaseRecord(many,t.id);}
 s.day=1;many.day=1;tickMusic(s);tickMusic(many);assert.ok(many.music.totals.streams<s.music.totals.streams*1.25);
 E.advance(many,365);assert.equal(many.music.chart.length,100);assert.equal(new Set(many.music.chart.map(r=>r.id)).size,100);assert.equal(many.music.reports.length,52);assert.equal(many.musicCatalog.length,21);assert.ok(Number.isFinite(many.music.totals.revenue));
});

test('assignments reserve staff, faster resources cost more, cancel releases them',()=>{
 const {s,t}=setup(),before=E.metrics(s).committed;
 const lean=promotionForecast(s,t.id,'students','ivan','lean'),fast=promotionForecast(s,t.id,'students','ivan','intensive');assert.ok(fast.days<lean.days);assert.ok(fast.cost>lean.cost);
 const a=promoteMusic(s,t.id,'students','ivan','lean');assert.equal(E.metrics(s).committed,before+6);assert.equal(s.characters.find(c=>c.id==='ivan').status,'busy');
 assert.throws(()=>promoteMusic(s,t.id,'web','ivan','lean'));cancelPromotion(s,a.id);assert.equal(E.metrics(s).committed,before);assert.equal(s.characters.find(c=>c.id==='ivan').status,'available');
});
test('cooldowns double per group across releases and reset with the campaign year',()=>{
 const {s,t}=setup();promoteMusic(s,t.id,'students','ivan','lean');s.day=8;tickMusic(s);s.day=22;initializeMusic(s);
 assert.equal(promotionOptions(s,t.id).find(o=>o.group==='students').cooldown,28);
 promoteMusic(s,t.id,'students','ivan','lean');s.day=30;tickMusic(s);s.day=58;
 assert.equal(promotionOptions(s,t.id).find(o=>o.group==='students').cooldown,56);
 s.day=366;tickMusic(s);const option=promotionOptions(s,t.id).find(o=>o.group==='students');assert.equal(option.cooldown,14);assert.equal(option.remaining,0);
});
test('real artist credits include features and migrate existing charts without resetting ranks',()=>{
 const s=E.createGame();E.advance(s,7);const ranks=s.music.chart.map(r=>r.rank);for(const r of s.music.rivals)r.artist='Old Fictional';
 initializeMusic(s);assert.deepEqual(s.music.chart.map(r=>r.rank),ranks);assert.ok(s.music.rivals.some(r=>r.featuredArtists.length));assert.ok(s.music.rivals.every(r=>!r.featuredArtists.includes(r.leadArtist)));
 assert.deepEqual(rivalCredit('rival-0-1'),rivalCredit('rival-0-1'));
});
test('pending promotion survives reload and releases reservations on completion',()=>{
 const {s,t}=setup();const a=promoteMusic(s,t.id,'students','ivan','intensive');const restored=E.importGame(JSON.stringify(s));
 assert.equal(E.metrics(restored).committed,a.people);E.advance(restored,a.end);assert.equal(restored.music.pending.length,0);assert.equal(restored.characters.find(c=>c.id==='ivan').status,'available');assert.equal(E.metrics(restored).committed,0);assert.ok(restored.music.promotions.length);
});
test('charts draw on a broad artist roster and preserve natural titles across saves',async()=>{
 const {chartArtists}=await import('../strategy/music-releases.js');assert.ok(chartArtists.length>140);
 const s=E.createGame();E.advance(s,7);assert.equal(s.music.chart.length,100);
 assert.ok(new Set(s.music.chart.map(r=>r.leadArtist)).size>=70);
 const counts={};for(const r of s.music.chart)counts[r.leadArtist]=(counts[r.leadArtist]||0)+1;
 assert.ok(Object.values(counts).every(n=>n<=2));assert.ok(s.music.chart.some(r=>r.featuredArtists.length));
 assert.equal(new Set(s.music.rivals.map(r=>r.name)).size,s.music.rivals.length);
 assert.ok(s.music.rivals.every(r=>!/^Crystal |^Neon |^Velvet | \d+$/.test(r.name)));
 const names=new Map(s.music.rivals.map(r=>[r.id,r.name]));E.advance(s,14);for(const r of s.music.rivals)if(names.has(r.id))assert.equal(r.name,names.get(r.id));
 assert.deepEqual(E.importGame(JSON.stringify(s)).music,s.music);
});
test('Billboard 200 ranks albums separately with 200 entries and saved history',()=>{
 const {s,t}=setup();const a=createRecord(s,{kind:'album',name:'The Album',trackIds:[t.id]});releaseRecord(s,a.id);E.advance(s,7);
 assert.equal(s.music.albumChart.length,200);assert.ok(!s.music.albumChart.some(r=>r.id===t.id));assert.ok(!s.music.chart.some(r=>r.id===a.id));
 assert.equal(s.music.albumChartDay,7);assert.ok(s.music.albumChart.every(r=>Number.isFinite(r.units)));
 const before=s.music.albumChart.map(r=>r.id);E.advance(s,7);assert.ok(s.music.albumChart.some(r=>before.includes(r.id)&&r.weeks===2));
 assert.deepEqual(E.importGame(JSON.stringify(s)).music,s.music);
});
test('album chart includes strong player albums and reports their correct rank',()=>{
 const {s,t}=setup();const a=createRecord(s,{kind:'album',name:'Top Album',trackIds:[t.id]});releaseRecord(s,a.id);
 s.music.stats[a.id]={total:{streams:0,sales:0,revenue:0},today:{streams:0,sales:0,revenue:0},week:{streams:300000000,sales:1000000,revenue:0}};
 E.advance(s,7);assert.equal(s.music.albumChart[0].id,a.id);assert.equal(s.music.reports[0].entries.find(r=>r.id===a.id).rank,1);
});
test('shared songs split album streams without duplicating global streams',()=>{
 const {s,t}=setup();for(const name of ['A','B']){const a=createRecord(s,{kind:'album',name,trackIds:[t.id]});releaseRecord(s,a.id);}
 E.advance(s,1);const albums=s.musicCatalog.filter(r=>r.kind==='album');const sum=albums.reduce((n,a)=>n+s.music.stats[a.id].today.streams,0);
 assert.ok(sum<=s.music.stats[t.id].today.streams);assert.ok(s.music.stats[t.id].today.streams-sum<=1);
});
