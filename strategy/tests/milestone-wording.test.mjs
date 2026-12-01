import test from 'node:test';
import assert from 'node:assert/strict';
import {recognitionMilestones} from '../recognition.js';
import {milestoneWording} from '../milestone-wording.js';
import {goalDialogue} from '../../src/strategy/dialogue-wording.mjs';
import {milestoneBooking,upcomingMilestones} from '../milestone-calendar.js';
test('every milestone supplies complete contextual wording, without title-quote fallbacks',()=>{
 assert.equal(Object.keys(milestoneWording).length,recognitionMilestones.length);
 for(const o of recognitionMilestones){
  for(const key of ['goalPhrase','managerGoalPhrase','calendarLabel','readyLine','achievementLine','missedLine','kind'])assert.ok(o.wording[key]?.trim(),`${o.id}: ${key}`);
  const dialogue=goalDialogue(o);
  assert.equal(dialogue.choose,`My goal is to ${o.wording.goalPhrase}.`);
  assert.ok(!/[“”]/.test(dialogue.choose));
  assert.ok(!/\bmy\b/.test(o.wording.managerGoalPhrase));
  assert.equal(milestoneBooking(o).line,o.wording.readyLine);
  assert.ok(!/Gramyour|Acadeyour/.test(JSON.stringify(o.wording)));
  assert.ok(!/\bmy\b/.test(o.wording.readyLine));
 }
});
test('fashion-show phrasing fits goal, booking and calendar contexts',()=>{
 const o=recognitionMilestones.find(o=>o.id==='honor-098');
 assert.equal(goalDialogue(o).choose,'My goal is to perform at the Victoria’s Secret Fashion Show.');
 assert.equal(goalDialogue(o).help,'Help me perform at the Victoria’s Secret Fashion Show.');
 assert.equal(o.wording.calendarLabel,'Performance at the Victoria’s Secret Fashion Show');
 assert.match(milestoneBooking(o).line,/booked to perform at the Victoria’s Secret Fashion Show/);
 const s={day:0,annualResults:[]};assert.equal(upcomingMilestones(s,[o],()=>[{met:true}])[0].calendarLabel,o.wording.calendarLabel);
});
test('covers, inductions and honors use their own verbs',()=>{
 const byId=id=>recognitionMilestones.find(o=>o.id===id);
 assert.equal(goalDialogue(byId('honor-019')).choose,'My goal is to appear on the cover of Vogue.');
 assert.equal(goalDialogue(byId('award-008')).choose,'My goal is to be inducted into the Rock & Roll Hall of Fame.');
 assert.equal(byId('honor-097').wording.managerGoalPhrase,'have a city or state name a day in your honor');
 assert.equal(byId('coalition').wording.achievementLine,'You won the Grammy for Album of the Year.');
});
