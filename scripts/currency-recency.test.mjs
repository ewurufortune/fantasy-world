import test from 'node:test';
import assert from 'node:assert/strict';
import {formatFunds,fundsText} from '../src/strategy/currency.mjs';
import {tacticActivityFirst} from '../src/strategy/recent-targets.mjs';
test('funds are dollars in thousands without changing simulation values',()=>{
 assert.equal(formatFunds(104),'$104K');assert.equal(formatFunds(12.5),'$12.5K');
 assert.equal(formatFunds(1000),'$1,000K');assert.equal(formatFunds(-4),'−$4K');
 assert.equal(formatFunds(.04),'$40');assert.equal(formatFunds(8,{signed:true}),'+$8K');
 assert.equal(fundsText('Supporters contribute 66 funds. +2.5 funds; −4 funds.'),'Supporters contribute $66K. +$2.5K; −$4K.');
 assert.equal(fundsText('Financial support 70; tickets $25; 50 people.'),'Financial support 70; tickets $25; 50 people.');
});
test('recent activity orders every tab, includes failures and member groups, and persists through saves',()=>{
 const groups=['a','b','c','d'].map(id=>({id}));
 const state={groups,characters:[{id:'person',group:'b',groups:['b','c']}],recentTacticTargets:['d'],log:[
  {id:1,day:1,type:'planned',action:{tactic:'fraternize',target:'a'}},
  {id:2,day:1,type:'movement',success:false,action:{tactic:'recruit',target:'person'}},
 ]};
 const original=JSON.stringify(state);
 assert.deepEqual(tacticActivityFirst(state,groups).map(x=>x.id),['b','c','a','d']);
 assert.deepEqual(tacticActivityFirst(state,groups.filter(x=>['a','c'].includes(x.id))).map(x=>x.id),['c','a']);
 assert.equal(JSON.stringify(state),original);
 assert.deepEqual(tacticActivityFirst(JSON.parse(original),groups),tacticActivityFirst(state,groups));
 state.log.push({id:3,day:2,type:'regime',opponentAction:{tactic:'threaten',target:'d'}});
 assert.deepEqual(tacticActivityFirst(state,groups).map(x=>x.id),['d','b','c','a']);
 assert.deepEqual(tacticActivityFirst(state,[{id:'other'},{id:'person'}]).map(x=>x.id),['person','other']);
 assert.deepEqual(tacticActivityFirst({},groups),groups);
});
