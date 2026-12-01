import test from 'node:test';
import assert from 'node:assert/strict';
import {withDialogueChoices} from '../src/story-mode/dialogue-choices.mjs';
const line=text=>({speaker:'player',text});
const reply=(id)=>({...line(id),reply:{id,options:[0,1].map(n=>({id:`${id}-${n}`,label:`Answer ${n}`,lines:[line(`${id} answer ${n}`)]}))}});
function follow(q,select){let index=0;const seen=new Set(),text=[],outcomes=[],bonuses=[];while(true){assert.ok(!seen.has(index));seen.add(index);const b=q.blocks[index];text.push(...b.lines.map(l=>l.text));if(b.outcome)outcomes.push(b.outcome);if(b.bonus)bonuses.push(b.bonus);if(b.end)break;index=b.choices?b.choices[select(b)].next:b.next;}return {text,outcomes,bonuses};}
test('conversations branch and rejoin without skipping the original route, performance, or reward',()=>{
 const source={id:'fixture',blocks:[
 {type:'scene',location:'office',cast:['mentor'],lines:[line('opening'),reply('interrupt'),line('pressure')],choices:[{id:'main-a',next:1},{id:'main-b',next:2}]},
 {type:'scene',location:'stage',cast:[],performance:true,lines:[line('perform'),reply('onstage')],next:3,outcome:'A',bonus:{xp:40}},
 {type:'scene',location:'office',cast:['mentor'],lines:[line('walk away')],next:3,outcome:'B'},
 {type:'scene',location:'office',cast:['mentor'],lines:[reply('last word')],end:true},
 ]};
 const original=JSON.stringify(source),q=withDialogueChoices(source);
 for(const initial of [0,1])for(const final of [0,1]){
  const a=follow(q,b=>b.decisionId==='interrupt'?initial:b.decisionId==='last word'?final:0);
  assert.deepEqual(a.text,['opening','interrupt',`interrupt answer ${initial}`,'pressure','perform','onstage','onstage answer 0','last word',`last word answer ${final}`]);
  assert.deepEqual(a.outcomes,['A']);assert.deepEqual(a.bonuses,[{xp:40}]);
 }
 const b=follow(q,()=>1);assert.deepEqual(b.outcomes,['B']);assert.deepEqual(b.bonuses,[]);assert.ok(!b.text.includes('perform'));
 assert.equal(JSON.stringify(source),original);
 for(const b of q.blocks.filter(b=>b.lines.some(l=>l.text==='onstage answer 0')))assert.equal(b.performance,true);
});
test('ambiguous duplicate choices and overlapping decisions are rejected',()=>{
 assert.throws(()=>withDialogueChoices({id:'bad',blocks:[{lines:[reply('x')],choices:[{id:'main',next:0}]}]}),/overlaps/);
 assert.throws(()=>withDialogueChoices({id:'bad',blocks:[{lines:[reply('x'),reply('x')],end:true}]}),/duplicate/);
});
