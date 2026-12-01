import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime as E} from '../../src/strategy/engine-runtime.js';
import {createTutorialPractice,dispatchTutorial,advanceTutorialWeek,nextTutorialStep,tutorialSteps} from '../../src/strategy/tutorial-practice.mjs';
test('guided practice uses the player team and goal without changing the saved campaign',()=>{
 const game=E.createGame(123,{background:'scratch',name:'Fatima'});game.guidance={goalId:'crew',year:1};
 const before=JSON.stringify(game),p=createTutorialPractice(E,game);
 assert.equal(p.goal.id,'crew');assert.ok(p.team.name.includes('Fatima'));assert.ok(p.crew.length>0&&p.crew.length<=3);
 assert.ok(p.goal.groups.includes(p.target.id));assert.ok(p.rival);assert.ok(E.isAudience(p.audience));
 const queued=dispatchTutorial(p);assert.equal(queued.funds,p.funds-p.cost);assert.equal(queued.people,p.people-p.assigned);
 assert.equal(dispatchTutorial(queued),queued);
 const result=advanceTutorialWeek(queued);assert.equal(result.day,p.startDay+7);assert.equal(result.people,p.people);
 assert.equal(result.trustAfter,Math.min(100,p.trustBefore+12));assert.equal(result.completed,true);
 assert.equal(advanceTutorialWeek(result),result);assert.equal(JSON.stringify(game),before);
});
test('tutorial advances only for the current target, and cannot skip steps',()=>{
 for(let i=0;i<tutorialSteps.length;i++){
  assert.equal(nextTutorialStep(i,i),Math.min(i+1,tutorialSteps.length-1));
  assert.equal(nextTutorialStep(i,(i+1)%tutorialSteps.length),i);
 }
});
