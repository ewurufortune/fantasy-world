import test from 'node:test';
import assert from 'node:assert/strict';
import {connectionIncome,CONNECTION_REASONS} from '../strategy/connection-income.js';
import {runtime as E} from '../src/strategy/engine-runtime.js';
test('receipts match the real rounded payout and include only allied earning groups',()=>{
 const s=E.createGame(418);for(const g of s.groups){if(!g.audience){g.side='movement';g.income=3;g.disruption=4;}}
 const before=JSON.stringify(s),rows=connectionIncome(s);assert.equal(JSON.stringify(s),before);
 assert.equal(rows.reduce((n,r)=>n+r.amount,0),Math.round(E.metrics(s).income));assert.ok(rows.every(r=>r.detail.includes('cut this week’s income in half')));
 assert.deepEqual(rows,connectionIncome(JSON.parse(before)));
 s.groups[0].side='regime';assert.ok(!connectionIncome(s).some(r=>r.groupId===s.groups[0].id));
});
test('each connection type has at least three variants, rotates weekly, and uses named contacts',()=>{
 assert.ok(Object.values(CONNECTION_REASONS).every(a=>a.length>=3));const s=E.createGame(418),seen=new Map();
 for(const day of [7,14,21]){s.day=day;for(const r of connectionIncome(s)){assert.ok(r.contact);assert.ok(r.detail.includes(r.contact));const variants=seen.get(r.groupId)||new Set();variants.add(r.variant);seen.set(r.groupId,variants);}}
 assert.ok(seen.size);assert.ok([...seen.values()].every(v=>v.size===3));
});
test('weekly receipts survive reload and match total income without extra payments',()=>{
 const s=E.createGame(418),daily=structuredClone(s);E.advance(s,7);for(let i=0;i<7;i++)E.advance(daily,1);assert.deepEqual(s,daily);
 const report=s.weeklySummaries.at(-1);assert.equal(report.incomeSources.reduce((n,r)=>n+r.amount,0),report.income);
 assert.deepEqual(E.importGame(JSON.stringify(s)).weeklySummaries,s.weeklySummaries);
 assert.ok(s.log.some(e=>e.title==='Income from connections'));
});

test('every income category uses its expanded gig pool and avoids consecutive repeats',()=>{
 assert.ok(Object.values(CONNECTION_REASONS).every(rows=>rows.length>=4));
 const s=E.createGame(91);for(const g of s.groups)if(!g.audience){g.side='movement';g.income=1;}
 const last=new Map();for(let week=0;week<20;week++){s.day=week*7;for(const receipt of connectionIncome(s)){assert.notEqual(receipt.detail,last.get(receipt.groupId));last.set(receipt.groupId,receipt.detail);}}
 assert.ok(CONNECTION_REASONS.private.some(line=>line('Alex').includes('yacht')));
});
