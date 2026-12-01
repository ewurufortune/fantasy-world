import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,forecast,queueAction,advance,importGame,objectiveRequirements} from '../engine.js';
import {OBJECTIVES} from '../data.js';
const request={tactic:'press',coordinator:'nikoleta',target:'court',objective:'release'};
test('target training never boosts an opponent-facing tactic; coordinator group training applies only to its leader',()=>{
 const s=createGame(),base=forecast(s,request).chance;
 s.groups.find(g=>g.id==='court').training.Political=3;assert.equal(forecast(s,request).chance,base);
 s.groups.find(g=>g.id==='students').training.Political=3;assert.ok(forecast(s,request).chance>base);
 const member={...request,coordinator:'ivan'},withTraining=forecast(s,member).chance;s.groups.find(g=>g.id==='students').training.Political=0;assert.equal(forecast(s,member).chance,withTraining);
});
test('training improves only the selected group readiness and retains existing competencies',()=>{
 const s=createGame(1),c=s.characters.find(c=>c.id==='ivan'),before=JSON.stringify({skills:c.skills,qualities:c.qualities});
 const q=queueAction(s,{...request,coordinator:'ivan',tactic:'train',target:'students',trainingType:'Political',extraPreparation:10});assert.ok(q.action);advance(s,q.action.days);
 assert.equal(s.groups.find(g=>g.id==='students').training.Political,1);assert.equal(s.groups.find(g=>g.id==='students').training['Nonviolent Intervention'],0);for(const skill of JSON.parse(before).skills)assert.ok(c.skills.includes(skill));for(const quality of JSON.parse(before).qualities)assert.ok(c.qualities.includes(quality));
});
test('competencies and additional preparation affect chance; preparation consumes calendar time',()=>{
 const s=createGame(),base=forecast(s,request);s.characters.find(c=>c.id==='nikoleta').skills.push('Public Speaking');assert.ok(forecast(s,request).chance>base.chance);
 const more=forecast(s,{...request,extraPreparation:4});assert.equal(more.days,base.days+4);assert.ok(more.chance>base.chance);assert.ok(queueAction(s,{...request,extraPreparation:-1}).error);
});
test('objectives depend on backing, never old pressure counters; old generic training is not fabricated into specializations',()=>{
 const s=createGame();assert.equal('pressure' in s,false);s.pressure={release:999999};assert.ok(objectiveRequirements(s,OBJECTIVES[0]).some(c=>!c.met));
 s.groups[0].training=3;s.characters[0].training=3;const restored=importGame(s);assert.equal('pressure' in restored,false);assert.equal('training' in restored.characters[0],false);assert.ok(Object.values(restored.groups[0].training).every(v=>v===0));
});

test('legacy campaigns keep progress while receiving corrected competency assignments and a migration explanation',()=>{const s=createGame();delete s.rulesRevision;s.day=23;s.funds=333;s.characters[0].skills=s.characters[0].skills.filter(x=>x!=='Training');const restored=importGame(s);assert.equal(restored.day,23);assert.equal(restored.funds,333);assert.ok(restored.characters[0].skills.includes('Training'));assert.ok(restored.log.some(e=>e.title==='Rules corrected to the guide'));assert.equal(importGame(restored).log.length,restored.log.length);});
