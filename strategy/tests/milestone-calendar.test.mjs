import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveAnnual,upcomingMilestones} from '../annual.js';
import {milestoneBooking} from '../milestone-calendar.js';
const goals=[{id:'show',title:'Coachella Headline Set',deadline:10},{id:'award',title:'Grammy Awards — Album of the Year',deadline:20}];
const state=()=>({day:1,milestoneYear:1,annualResults:[],objectives:{},characters:[],groups:[],log:[],ready:true});
const checks=s=>[{met:s.ready,label:'Required backing'}];
const log=(s,type,title,detail,extra)=>s.log.push({id:s.log.length,day:s.day,type,title,detail,...extra});
test('readiness announces once, survives save, stays visible at risk, then resolves on date',()=>{
 let s=state();resolveAnnual(s,goals,checks,log);
 assert.equal(s.log.filter(e=>e.type==='milestone-ready').length,2);
 assert.match(s.log[0].booking.line,/booked to perform.*Coachella/);
 assert.equal(upcomingMilestones(s,goals,checks)[0].daysLeft,9);
 s=JSON.parse(JSON.stringify(s));s.day=2;resolveAnnual(s,goals,checks,log);assert.equal(s.log.length,2);
 s.ready=false;assert.equal(upcomingMilestones(s,goals,checks)[0].ready,false);
 s.ready=true;s.day=3;resolveAnnual(s,goals,checks,log);assert.equal(s.log.length,2);
 s.day=10;resolveAnnual(s,goals,checks,log);assert.equal(s.annualResults[0].awarded,true);
 assert.deepEqual(upcomingMilestones(s,goals,checks).map(x=>x.id),['award']);
});
test('readiness is not an early award and lost backing fails the deadline',()=>{
 const s=state();resolveAnnual(s,goals,checks,log);assert.equal(s.annualResults.length,0);
 s.ready=false;s.day=10;resolveAnnual(s,goals,checks,log);assert.equal(s.annualResults[0].awarded,false);
});
test('new year can announce recurring bookings, but earned one-time honors stay completed',()=>{
 const s=state();const once={...goals[1],once:true};s.annualResults=[{id:'award',year:1,awarded:true}];s.day=366;
 resolveAnnual(s,[goals[0],once],checks,log);
 const entries=upcomingMilestones(s,[goals[0],once],checks);assert.equal(entries.length,1);assert.equal(entries[0].due,375);assert.equal(entries[0].year,2);
});
test('dialogue distinguishes performance, editorial, commission and award readiness',()=>{
 assert.match(milestoneBooking({title:'Vogue Cover'}).line,/cover is booked/);
 assert.match(milestoneBooking({title:'James Bond Theme Song Commission'}).line,/commission/);
 assert.match(milestoneBooking(goals[1]).line,/award is still ahead/);
});
test('booking produces an advance manager scene and interrupts a week skip',async()=>{
 const {buildUpdateScenes,urgentUpdate}=await import('../../src/strategy/update-scenes.mjs');
 const s=state();s.characters=[];s.groups=[];resolveAnnual(s,goals,checks,log);
 const event=s.log[0];const cards=buildUpdateScenes(s,[event],null);
 assert.equal(cards.length,1);assert.equal(cards[0].category,'Calendar');
 assert.match(cards[0].line,/Coachella Headline Set/);assert.match(cards[0].followup,/In 9 days/);
 assert.equal(cards[0].achievement,undefined);assert.equal(urgentUpdate(event),true);
});
