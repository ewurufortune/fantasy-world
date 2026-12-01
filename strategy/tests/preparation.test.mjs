import test from 'node:test';
import assert from 'node:assert/strict';
import {preparationRules,recruitmentRepeatPenalty} from '../preparation.js';
import {runtime as E} from '../../src/strategy/engine-runtime.js';
const attempt=(day,target='target',extra={})=>({day,type:'movement',title:'Setback: Recruit',success:false,action:{tactic:'recruit',target},...extra});
test('verified caps are total days and recruitment cannot buy a forecast bonus',()=>{
 const s=E.createGame(),coordinator=s.characters.find(c=>c.side==='movement'&&c.status==='available').id;
 const target=E.targets(s,'recruit').find(c=>c.id!==coordinator).id;
 const r={tactic:'recruit',coordinator,target,objective:E.OBJECTIVES[0].id};s.funds=10000;
 const f=E.forecast(s,r),invalid=E.forecast(s,{...r,extraPreparation:26});
 assert.equal(f.prepare,0);assert.equal(invalid.prepare,0);assert.equal(invalid.chance,f.chance);assert.equal(invalid.cost,f.cost);
 assert.match(E.validateAction(s,{...r,extraPreparation:26}),/does not allow preparation/);
 const t=E.tactic('fraternize'),rules=preparationRules(t),group=E.targets(s,t.id)[0].id;
 const legal={...r,tactic:t.id,target:group,extraPreparation:rules.maxExtra};
 assert.equal(E.forecast(s,legal).prepare,10);
 assert.match(E.validateAction(s,{...legal,extraPreparation:rules.maxExtra+1}),/total maximum/);
});
test('recruitment repeat penalty spans coordinators and years, expires after seven days, excludes cancellations',()=>{
 const s={log:[attempt(364)],actions:[]};
 assert.equal(recruitmentRepeatPenalty(s,'target',364),70);
 assert.equal(recruitmentRepeatPenalty(s,'target',365),60);
 assert.equal(recruitmentRepeatPenalty(s,'target',370),10);
 assert.equal(recruitmentRepeatPenalty(s,'target',371),0);
 assert.equal(recruitmentRepeatPenalty(s,'other',365),0);
 s.log=[attempt(364,'target',{title:'Canceled: Recruit'})];assert.equal(recruitmentRepeatPenalty(s,'target',365),0);
});
test('forecast uses completion date and overlapping recruitment is checked at resolution',()=>{
 const s=E.createGame(418,{background:'scratch',name:'Nova'});s.funds=10000;
 const coords=s.characters.filter(c=>c.side==='movement'&&c.status==='available').slice(0,2);
 assert.equal(coords.length,2);
 const target=E.targets(s,'recruit')[0];target.fear=100;
 const r={tactic:'recruit',coordinator:coords[0].id,target:target.id,objective:E.OBJECTIVES[0].id};
 const f=E.forecast(s,r);s.log.push(attempt(s.day,target.id));
 const delayed=E.forecast(s,{...r,startAfter:7});assert.equal(delayed.repeatPenalty,0);
 s.log=s.log.filter(e=>!e.action);
 for(const c of coords){const q=E.queueAction(s,{...r,coordinator:c.id});assert.ok(q.action,q.error);q.action.end=1;q.action.days=1;q.action.unpenalizedChanceScore=80;c.until=1;}
 E.advance(s,1);
 const results=s.log.filter(e=>e.type==='movement'&&e.action?.tactic==='recruit');
 assert.equal(results.length,2);assert.equal(results[0].chance,80);assert.equal(results[1].action.repeatPenalty,70);assert.equal(results[1].chance,18);
});
