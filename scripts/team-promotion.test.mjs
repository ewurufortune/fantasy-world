import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {createRecord,releaseRecord} from '../src/music/catalog.mjs';
import {promotionForecast,promoteMusic,promotionBoost} from '../strategy/music.js';
function setup(){const s=E.createGame(418),r=createRecord(s,{kind:'track',name:'First release'});r.productionState='ready';releaseRecord(s,r.id);s.groups.forEach(g=>g.side='neutral');s.characters.forEach(c=>c.status='busy');s.funds=0;return {s,r};}
test('team posts work without allied groups, spare crew, coordinator or money',()=>{const {s,r}=setup(),people=structuredClone(s.characters);assert.equal(promotionForecast(s,r.id,'player-team','').error,null);promoteMusic(s,r.id,'player-team','');assert.equal(s.funds,0);assert.deepEqual(s.characters,people);assert.equal(s.music.pending.length,0);assert.equal(promotionBoost(s,r),.08);const restored=E.importGame(JSON.stringify(s));assert.equal(promotionBoost(restored,r),.08);});
test('team posts expire after seven days and cannot stack through repeat clicks',()=>{const {s,r}=setup(),start=s.day;promoteMusic(s,r.id,'player-team','');assert.throws(()=>promoteMusic(s,r.id,'player-team',''),/Ready in/);assert.equal(promotionBoost(s,r,start+6),.08);assert.equal(promotionBoost(s,r,start+7),0);s.day=start+7;promoteMusic(s,r.id,'player-team','');assert.equal(promotionBoost(s,r),.08);});
test('team posts cannot promote unreleased music',()=>{const {s,r}=setup();r.releasedDay=null;assert.throws(()=>promoteMusic(s,r.id,'player-team',''),/Release this music first/);});
