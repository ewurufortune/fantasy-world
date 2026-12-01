import test from 'node:test';import assert from 'node:assert/strict';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {buildUpdateScenes} from '../src/strategy/update-scenes.mjs';
import {tabloidCover} from '../src/strategy/tabloid.mjs';
const game=()=>{const s=E.createGame(418,{background:'scratch',name:'Nova'});s.day=14;return s;};
const report=(extra={})=>({day:14,funds:130,change:0,music:{entries:[]},performances:[],releases:[],...extra});
test('quiet weeks get no tabloid cover',()=>{const s=game();s.log=[];s.funds=130;assert.equal(tabloidCover(s,report()),null);});
test('tabloid leads with the biggest real event and names the player',()=>{
 const s=game();s.log=[{id:1,day:12,type:'objective',title:'Awarded: Grammy Nomination'}];
 const cover=tabloidCover(s,report({releases:['Midnight'],music:{entries:[{id:'r',name:'Midnight',kind:'track',rank:41,last:null}]}}));
 assert.match(cover.headline,/Nova finally gets Grammy Nomination/);assert.match(cover.story,/Nova/);
 assert.deepEqual(cover.sides,['“Midnight” crashes the Hot 100 at #41','Nova drops “Midnight”']);
 assert.ok(['STARWATCH','THE GLOSS','HOT GOSSIP'].includes(cover.masthead));
});
test('tabloid only describes events from the reported week',()=>{const s=game();s.log=[{id:1,day:2,type:'objective',title:'Awarded: Old News'}];assert.equal(tabloidCover(s,report()),null);});
test('new entries and climbs get a chart moment before the publicist report; drops do not',()=>{
 const s=game(),r=report({music:{entries:[{id:'a',name:'Up',kind:'track',rank:10,last:20},{id:'b',name:'New',kind:'album',rank:150,last:null},{id:'c',name:'Down',kind:'track',rank:60,last:30}]}});
 const cards=buildUpdateScenes(s,[],r),moments=cards.filter(c=>c.chartMoment);
 assert.deepEqual(moments.map(c=>[c.chartMoment.name,c.chartMoment.chart,c.chartMoment.last]),[['Up','Hot 100',20],['New','Billboard 200',null]]);
 assert.ok(cards.findIndex(c=>c.chartMoment)<cards.findIndex(c=>String(c.id).startsWith('chart-14-')));
 assert.ok(cards.some(c=>c.tabloid));
});
