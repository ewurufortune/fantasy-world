import test from 'node:test';
import assert from 'node:assert/strict';
import {weekLabel,WeekLabel,nightLabel,dateWeekLabel,monthWeek} from '../classic-dates.js';

const at=(date,week=0)=>({date:new Date(date).toISOString(),week});

test('a game week reads as a week of a month',()=>{
 assert.equal(dateWeekLabel('2027-01-03T12:00:00Z'),'1st week of January');
 assert.equal(dateWeekLabel('2027-01-10T12:00:00Z'),'2nd week of January');
 assert.equal(dateWeekLabel('2027-01-17T12:00:00Z'),'3rd week of January');
 assert.equal(dateWeekLabel('2027-01-24T12:00:00Z'),'4th week of January');
 assert.equal(dateWeekLabel('2027-01-31T12:00:00Z'),'last week of January');
 assert.equal(dateWeekLabel('2027-02-07T12:00:00Z'),'1st week of February');
});

test('weeks count from the save date, a week of months at a time, and never repeat',()=>{
 const s=at('2027-01-05T12:00:00Z',3);
 assert.equal(weekLabel(s),'1st week of January');
 assert.equal(weekLabel(s,4),'2nd week of January');
 assert.equal(weekLabel(s,6),'4th week of January');
 assert.equal(weekLabel(s,7),'1st week of February');
 assert.equal(weekLabel(s,2),'last week of December 2026','another year shows the year');
 const seen=new Set();for(let w=0;w<120;w++){const t=weekLabel(s,w,{year:true});assert.ok(!seen.has(t),t);seen.add(t);}
 assert.deepEqual(monthWeek(s,4),{month:0,nth:2,year:2027});
});

test('short, capitalised and night forms',()=>{
 const s=at('2027-03-09T12:00:00Z',10);
 assert.equal(weekLabel(s,10,{short:true}),'2nd wk Mar');
 assert.equal(weekLabel(s,10,{year:true}),'2nd week of March 2027');
 assert.equal(WeekLabel(s,13),'Last week of March');
 assert.equal(nightLabel(s,11,5),'Sat, 3rd week of March');
});

test('an old save with no date still gets a label',()=>{
 assert.equal(weekLabel({week:4},6),'Week 7');
});
