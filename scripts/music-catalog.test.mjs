import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,createRecord,updateRecord,releaseRecord} from '../src/music/catalog.mjs';
import {runtime as E} from '../src/strategy/engine-runtime.js';
test('music catalog is optional and creates validated drafts without changing simulation resources',()=>{
 const s=E.createGame(),funds=s.funds,day=s.day;
 assert.deepEqual(catalog(s),[]);
 assert.throws(()=>createRecord(s,{kind:'track',name:'  '}));
 assert.throws(()=>createRecord(s,{kind:'album',name:'Empty'}));
 const t=createRecord(s,{kind:'track',name:'  First Light  ',cover:'data:image/jpeg;base64,test'});
 assert.equal(t.name,'First Light');assert.equal(t.releasedDay,null);
 assert.equal(s.funds,funds);assert.equal(s.day,day);assert.equal(s.actions.length,0);
 updateRecord(s,t.id,{name:'New Light',cover:null});assert.equal(t.name,'New Light');
});
test('album release releases drafts once and preserves existing singles and ordered track list',()=>{
 const s=E.createGame();const a=createRecord(s,{kind:'track',name:'A'}),b=createRecord(s,{kind:'track',name:'B'});
 a.productionState=b.productionState='ready';s.day=3;releaseRecord(s,a.id);s.day=10;
 const album=createRecord(s,{kind:'album',name:'Together',trackIds:[b.id,a.id,b.id]});
 album.productionState='ready';assert.deepEqual(album.trackIds,[b.id,a.id]);releaseRecord(s,album.id);
 assert.equal(a.releasedDay,3);assert.equal(b.releasedDay,10);assert.equal(album.releasedDay,10);
 assert.throws(()=>releaseRecord(s,album.id));assert.throws(()=>updateRecord(s,a.id,{name:'Changed',cover:null}));
 assert.throws(()=>createRecord(s,{kind:'album',name:'Invalid',trackIds:[album.id]}));
});
test('catalog and custom covers survive campaign export, import and advancing time',()=>{
 const s=E.createGame();const a=createRecord(s,{kind:'track',name:'Persist',cover:'data:image/jpeg;base64,test'});
 const album=createRecord(s,{kind:'album',name:'LP',trackIds:[a.id]});a.productionState=album.productionState='ready';releaseRecord(s,album.id);
 const restored=E.importGame(JSON.stringify(s));assert.deepEqual(catalog(restored),catalog(s));
 E.advance(restored,7);assert.deepEqual(catalog(restored),catalog(s));
});
test('production gates release, spends budget, reserves staff and survives reload',()=>{
 const s=E.createGame(),t=createRecord(s,{kind:'track',name:'Work in progress'}),before=s.funds;
 assert.throws(()=>releaseRecord(s,t.id),/production/);
 const forecast=E.productionForecast(s,t.id,'ivan','standard');assert.equal(forecast.error,null);
 E.startProduction(s,t.id,'ivan','standard');assert.equal(s.funds,before-24);assert.equal(E.metrics(s).committed,4);assert.equal(t.productionState,'producing');
 assert.throws(()=>updateRecord(s,t.id,{name:'Changed',cover:null}));
 const restored=E.importGame(JSON.stringify(s));E.advance(restored,forecast.days);const ready=restored.musicCatalog.find(r=>r.id===t.id);assert.equal(ready.productionState,'ready');assert.equal(E.metrics(restored).committed,0);releaseRecord(restored,t.id);
});
test('album needs completed tracks, and recall permits retry without refund',()=>{
 const s=E.createGame(),t=createRecord(s,{kind:'track',name:'Track'}),a=createRecord(s,{kind:'album',name:'Album',trackIds:[t.id]});
 assert.match(E.productionForecast(s,a.id,'ivan','lean').error,/every album track/);
 E.startProduction(s,t.id,'ivan','lean');const funds=s.funds;E.cancelProduction(s,s.music.productions[0].id);assert.equal(s.funds,funds);assert.equal(t.productionState,'draft');assert.equal(E.metrics(s).committed,0);
});
test('weekly summary combines music, funds and completions once per week',()=>{
 const s=E.createGame(),t=createRecord(s,{kind:'track',name:'Weekly'});E.startProduction(s,t.id,'ivan','premium');E.advance(s,7);
 assert.equal(s.weeklySummaries.length,1);const report=s.weeklySummaries[0];assert.equal(report.day,7);assert.equal(report.change,Math.round(s.funds-130));assert.ok(report.events.some(e=>e.title==='Production complete'));
 const b=E.importGame(JSON.stringify(s));E.advance(b,7);assert.equal(b.weeklySummaries.length,2);
});
test('album budgets take weeks even with a skilled producer; tracks retain their timing',()=>{
 const s=E.createGame(),t=createRecord(s,{kind:'track',name:'First'});t.productionState='ready';
 const a=createRecord(s,{kind:'album',name:'Long Player',trackIds:[t.id]}),p=s.characters.find(c=>c.id==='ivan');p.skills=['Writing','Organization','Technology'];
 for(const [budget,days] of [['lean',28],['standard',21],['premium',14]])assert.equal(E.productionForecast(s,a.id,p.id,budget).days,days);
 assert.equal(E.productionForecast(s,t.id,p.id,'premium').days,2);
 E.startProduction(s,a.id,p.id,'premium');const end=s.music.productions.at(-1).end;
 assert.equal(end,s.day+14);const restored=E.importGame(JSON.stringify(s));assert.equal(restored.music.productions.at(-1).end,end);
 E.advance(s,13);assert.equal(a.productionState,'producing');E.advance(s,1);assert.equal(a.productionState,'ready');
});
