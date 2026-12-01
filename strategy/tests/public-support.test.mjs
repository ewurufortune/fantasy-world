import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,support,metrics,forecast,validateAction,objectiveRequirements} from '../engine.js';
import {OBJECTIVES} from '../data.js';
import {completeExtra} from '../tactics-extra.js';
import {updateIdeology,electionEstimate} from '../simulation.js';
test('public legitimacy governs metrics, objectives, forecasts, elections and blockade access',()=>{
 const s=createGame(),p=s.groups.find(g=>g.id==='public');
 p.movement={ideology:100,financial:100,legitimacy:15};p.regime={ideology:100,financial:100,legitimacy:25};
 assert.equal(metrics(s).public,15);assert.equal(support(p,'regime'),25);
 const r={tactic:'press',coordinator:'ivan',target:'public',objective:OBJECTIVES[0].id};
 const chance=forecast(s,r).chance,votes=electionEstimate(s);
 assert.match(validateAction(s,{...r,tactic:'blockade'}),/60 public support/);
 const publicCheck=objectiveRequirements(s,OBJECTIVES[0]).find(c=>c.label.startsWith('Public support'));assert.equal(publicCheck.met,false);
 p.movement.ideology=0;p.movement.financial=0;p.regime.ideology=0;p.regime.financial=0;
 assert.equal(forecast(s,r).chance,chance);assert.deepEqual(electionEstimate(s),votes);
 completeExtra(s,{tactic:'website'},s.characters[0],p);
 assert.equal(metrics(s).public,21);updateIdeology(s);assert.equal(metrics(s).public,21);
 p.movement.legitimacy=60;assert.equal(validateAction(s,{...r,tactic:'blockade'}),null);
});
test('organized groups and audience-member characters still use all three components',()=>{
 const s=createGame();for(const e of [s.groups.find(g=>g.id==='court'),s.characters.find(c=>c.group==='public')]){e.movement={ideology:75,legitimacy:15,financial:59};assert.equal(support(e,'movement'),75);}
});
