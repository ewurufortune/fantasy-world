import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime as E} from '../src/strategy/engine-runtime.js';
test('tour entry blocks busy artists before any venues or production choices',()=>{const s=E.createGame(22,{background:'scratch',name:'Nova'});const p=s.characters.find(c=>c.id==='ivan');assert.equal(E.tourBookingBlocker(s),null);p.status='busy';p.until=s.day+12;assert.match(E.tourBookingBlocker(s),/12 more days/);p.status='available';assert.equal(E.tourBookingBlocker(s),null);});
test('restricted artists and existing tours have early explanations',()=>{const s=E.createGame();s.characters.find(c=>c.id==='ivan').status='detained';assert.match(E.tourBookingBlocker(s),/unavailable/);s.performances=[{status:'scheduled'}];assert.match(E.tourBookingBlocker(s),/current tour/);});
