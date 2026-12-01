import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {simpleAllegiance} from '../strategy/play-mode.js';
test('simple support is one opposing balance and all three kinds of action affect it',()=>{
 const s=E.createGame(418,{playMode:'simple'}),g=s.groups.find(g=>!E.isAudience(g));
 g.movement={legitimacy:50,ideology:50,financial:50};g.regime={...g.movement};
 assert.equal(E.support(g,'movement'),50);
 for(const key of ['legitimacy','ideology','financial']){const before=E.support(g,'movement');g.movement[key]+=12;assert.equal(E.support(g,'movement'),before+2);assert.equal(E.support(g,'movement')+E.support(g,'regime'),100);}
 assert.equal(simpleAllegiance({...g,fear:0,enthusiasm:100},50),'neutral');
 assert.equal(simpleAllegiance({...g,fear:0,enthusiasm:100},60),'movement');
 assert.equal(simpleAllegiance({...g,fear:0,enthusiasm:100},40),'regime');
});
test('switching retains exact scores, progress and assignments; complex uses original strongest score',()=>{
 const s=E.createGame(418,{playMode:'complex'}),g=s.groups.find(g=>!E.isAudience(g));
 g.movement={legitimacy:20,ideology:80,financial:30};assert.equal(E.support(g,'movement'),80);
 const snapshot=JSON.stringify({groups:s.groups.map(g=>[g.movement,g.regime]),actions:s.actions,objectives:s.objectives});
 E.setPlayMode(s,'simple');const restored=E.importGame(JSON.stringify(s));assert.equal(restored.playMode,'simple');assert.equal(E.support(restored.groups[0],'movement'),E.support(s.groups[0],'movement'));
 E.setPlayMode(s,'complex');assert.equal(E.support(g,'movement'),80);
 assert.equal(JSON.stringify({groups:s.groups.map(g=>[g.movement,g.regime]),actions:s.actions,objectives:s.objectives}),snapshot);
});
test('simple restricts new complex tactics but does not cancel scheduled work',()=>{
 const s=E.createGame(418,{playMode:'complex'});
 const q=E.queueAction(s,{tactic:'petition',coordinator:'ivan',target:'public',objective:'crew'});assert.ok(q.action);
 E.setPlayMode(s,'simple');assert.ok(!E.availableTactics(s).some(t=>t.id==='petition'));assert.match(E.validateAction(s,{tactic:'petition'}),/not available/);
 q.action.chance=100;delete q.action.unpenalizedChanceScore;q.action.end=s.day+1;
 E.advance(s,1);assert.ok(s.log.some(e=>e.action?.id===q.action.id&&e.type==='movement'));
 E.setPlayMode(s,'complex');assert.deepEqual(E.availableTactics(s),E.TACTICS);
});
test('simple conversation forecast uses support; audiences keep their existing public trust',()=>{
 const s=E.createGame(418,{playMode:'simple'}),r={tactic:'fraternize',coordinator:'ivan',target:'court',objective:'crew'};
 assert.ok(E.forecast(s,r).factors.some(([label])=>label==='Support'));
 assert.ok(!E.forecast(s,r).factors.some(([label])=>label==='Ideological agreement'));
 const audience=s.groups.find(E.isAudience);assert.equal(E.support(audience,'movement'),audience.movement.legitimacy);
});
test('simple group allegiance follows the balance when time advances',()=>{
 const s=E.createGame(418,{playMode:'simple'}),g=E.group(s,'factory');
 g.fear=0;g.enthusiasm=100;g.movement={legitimacy:80,ideology:80,financial:80};g.regime={legitimacy:20,ideology:20,financial:20};
 E.advance(s,1);assert.equal(g.side,'movement');
 g.movement={legitimacy:20,ideology:20,financial:20};g.regime={legitimacy:80,ideology:80,financial:80};
 E.advance(s,1);assert.equal(g.side,'regime');
 g.movement={legitimacy:50,ideology:50,financial:50};g.regime={...g.movement};
 E.advance(s,1);assert.equal(g.side,'neutral');
});
test('simple manager suggestions only offer available tactics without hidden support axes',async()=>{
 const {recommendPractical,practicalTargets,PRACTICAL_GOALS}=await import('../src/strategy/advice.mjs');
 const s=E.createGame(418,{playMode:'simple'}),before=JSON.stringify(s);
 for(const goal of PRACTICAL_GOALS)for(const target of practicalTargets(E,s,goal.id)){
  for(const m of recommendPractical(E,s,goal.id,target.id,'crew').moves){
   assert.equal(E.validateAction(s,m.request),null);
   assert.ok(E.availableTactics(s).some(t=>t.id===m.tactic));
   assert.doesNotMatch(m.effects,/ideology|legitimacy|business ties|shared interests/i);
  }
 }
 assert.equal(JSON.stringify(s),before);
});
