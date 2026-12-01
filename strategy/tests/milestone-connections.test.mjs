import test from 'node:test';
import assert from 'node:assert/strict';
import {recognitionMilestones} from '../recognition.js';
import {milestoneConnections} from '../milestone-connections.js';
import {circles} from '../industry-circles.js';
const groupsFor=title=>recognitionMilestones.find(m=>m.title===title).groups;
test('every recognition has an explicit current-roster connection without duplicates',()=>{
 assert.equal(Object.keys(milestoneConnections).length,recognitionMilestones.length);
 for(const m of recognitionMilestones){
  assert.ok(Object.hasOwn(milestoneConnections,m.id),m.title);
  assert.equal(new Set(m.groups).size,m.groups.length,m.title);
  assert.equal(m.groups.length,m.tier==='breakthrough'?1:2,m.title);
  for(const id of m.groups)assert.ok(circles.some(c=>c.id===id),`${m.title}: ${id}`);
 }
});
test('awards, genre honors and bookings no longer inherit unrelated replacement groups',()=>{
 assert.deepEqual(groupsFor('Grammy Awards — Album of the Year'),['council','producers']);
 assert.deepEqual(groupsFor('Grammy Awards — Best Rap Album'),['web','producers']);
 assert.deepEqual(groupsFor('Grammy Awards — Best Rock Album'),['rock','producers']);
 assert.deepEqual(groupsFor('Coachella Headline Set'),['agency','aeg']);
 assert.deepEqual(groupsFor('Apple Music Super Bowl Halftime Show'),['agency','legacy']);
 assert.deepEqual(groupsFor('Vogue Cover'),['fashion','models']);
 assert.deepEqual(groupsFor('Saturday Night Live Host and Musical Guest'),['alumni','comedy']);
 assert.deepEqual(groupsFor('Latin Grammy Awards — Best Alternative Music Album'),['latin','indie']);
 assert.deepEqual(groupsFor('Grammy Awards — Best Music Video'),['artWorld','producers']);
});
