import test from 'node:test';import assert from 'node:assert/strict';
import {rankMusic,albumUnits} from '../strategy/music.js';
for(const [name,score] of [['songs',undefined],['albums',albumUnits]])test(name+' counts nonconsecutive weeks at number one',()=>{
 const m={chart:[],chartHistory:{}};const row=(id,sales)=>({id,streams:100,sales});
 rankMusic(m,[row('a',100),row('b',10)],100,score);assert.equal(m.chart[0].weeksAtOne,1);
 rankMusic(m,[row('a',100),row('b',10)],100,score);assert.equal(m.chart[0].weeksAtOne,2);
 rankMusic(m,[row('a',10),row('b',100)],100,score);assert.equal(m.chart[0].weeksAtOne,1);
 rankMusic(m,[row('a',100),row('b',10)],100,score);assert.equal(m.chart[0].weeksAtOne,3);
 assert.equal(m.chart[0].weeksAtOneIncomplete,false);
});
test('legacy history is marked as incomplete instead of inventing past number ones',()=>{const m={chart:[{id:'a',rank:1}],chartHistory:{a:{peak:1,weeks:20}}};rankMusic(m,[{id:'a',streams:100,sales:5}]);assert.equal(m.chart[0].weeksAtOne,2);assert.equal(m.chart[0].weeksAtOneIncomplete,true);});
