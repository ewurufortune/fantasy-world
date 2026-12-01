import test from 'node:test';
import assert from 'node:assert/strict';
import {updateRivalry,rivalryPressure} from '../strategy/rivalry.js';
import {rivalryScenes} from '../src/strategy/rivalry-scenes.mjs';
import {plan} from '../strategy/campaign-systems.js';
const person=(id,extra={})=>({id,name:id,side:'regime',status:'available',influence:70,profile:50,skills:[],category:'Business',group:'exec',movement:{},regime:{legitimacy:90,ideology:90,financial:90},...extra});
const setup=()=>({day:20,nextId:1,log:[],guidance:{goalId:'goal'},characters:[person('boss'),person('artist',{recordingArtist:true}),person('playerCrew0',{side:'movement'})],groups:[{id:'fans',name:'Friends',side:'movement',people:20,base:10,enthusiasm:60},{id:'exec',side:'regime',people:300}],alliances:{regime:{leader:'boss'}},annualResults:[],regimeActions:[],regimeFunds:200,lastRegimePlan:-7,intelligence:{}});
const objectives=[{id:'goal',title:'Live Lounge',deadline:100,groups:['fans'],wording:{goalPhrase:'perform in the Live Lounge'}}];
const log=(s,type,title,detail,extra)=>s.log.push({id:s.nextId++,day:s.day,type,title,detail,...extra});
const checks=n=>()=>Array.from({length:4},(_,i)=>({met:i<n}));
test('half progress introduces a persistent cast once, then escalates with cooldown',()=>{const s=setup();updateRivalry(s,objectives,checks(1),log);assert.equal(s.log.length,0);updateRivalry(s,objectives,checks(2),log);assert.equal(s.log.length,1);assert.equal(s.rivalry.broker,'boss');updateRivalry(s,objectives,checks(4),log);assert.equal(s.log.length,1);s.day+=14;updateRivalry(s,objectives,checks(4),log);assert.equal(s.log[1].rivalry.phase,'pressure');s.day+=14;updateRivalry(s,objectives,checks(4),log);assert.equal(s.log.length,2);});
test('pressure requires a real ally and respects cooldown, expiry and changed allegiance',()=>{const s=setup();updateRivalry(s,objectives,checks(2),log);assert.equal(rivalryPressure(s),null);s.day+=7;assert.equal(rivalryPressure(s).target.id,'fans');s.rivalry.entries['1:goal'].lastAttack=s.day;assert.equal(rivalryPressure(s),null);s.day+=21;assert.ok(rivalryPressure(s));s.characters[0].side='movement';assert.equal(rivalryPressure(s),null);});
test('actual result pays off once; missed goal does not invent a rival winner',()=>{const s=setup();updateRivalry(s,objectives,checks(2),log);s.day=100;s.annualResults.push({id:'goal',year:1,title:'Live Lounge',awarded:false});updateRivalry(s,objectives,checks(2),log);assert.equal(s.log.at(-1).rivalry.phase,'missed');const cards=rivalryScenes(s,s.log.at(-1));assert.match(cards[0].line,/doesn’t mean artist won/);updateRivalry(s,objectives,checks(2),log);assert.equal(s.log.length,2);});
test('targeted AI pays for a real action; no funds means no threat announcement',()=>{const s=setup();updateRivalry(s,objectives,checks(2),log);s.day+=7;const tactics={intimidate:{name:'Intimidate',cost:10,people:5,days:4},assembly:{cost:10,people:5,days:4},trainRegime:{cost:10,people:5,days:4}};s.regimeFunds=0;plan(s,()=>.4,tactics);assert.equal(s.regimeActions.length,0);assert.equal(s.log.length,1);s.day+=7;s.regimeFunds=100;plan(s,()=>.4,tactics);assert.ok(s.regimeActions.some(a=>a.rivalry&&a.target==='fans'));assert.ok(s.regimeFunds<100);assert.equal(s.log.filter(e=>e.rivalry?.phase==='threat').length,1);});
test('scenes have identified speakers and responses with distinct answers',()=>{const s=setup();updateRivalry(s,objectives,checks(2),log);const cards=rivalryScenes(s,s.log[0]);assert.equal(cards.length,2);assert.equal(cards[0].sceneKey,cards[1].sceneKey);for(const card of cards){assert.ok(s.characters.some(c=>c.id===card.speaker));assert.equal(card.reactions.length,card.reactionReplies.length);}});
test('win reaction is durable, and annual contests reopen only in the next year',()=>{const s=setup();updateRivalry(s,objectives,checks(2),log);s.day=100;s.annualResults.push({id:'goal',year:1,title:'Live Lounge',awarded:true});updateRivalry(s,objectives,checks(4),log);assert.equal(s.log.at(-1).rivalry.phase,'won');assert.match(rivalryScenes(s,s.log.at(-1))[0].line,/Congratulations/);const loaded=JSON.parse(JSON.stringify(s));updateRivalry(loaded,objectives,checks(4),log);assert.equal(loaded.log.length,2);loaded.day=380;updateRivalry(loaded,objectives,checks(2),log);assert.equal(loaded.log.at(-1).rivalry.year,2);assert.ok(loaded.rivalry.entries['2:goal']);});

test('an available milestone rival personally coordinates the pressure',()=>{
 const s=setup();updateRivalry(s,objectives,checks(2),log);s.day+=7;
 plan(s,()=>.4,{intimidate:{name:'Intimidate',cost:10,people:5,days:4},assembly:{cost:10,people:5,days:4},trainRegime:{cost:10,people:5,days:4}});
 const action=s.regimeActions.find(a=>a.rivalry);assert.equal(action.coordinator,'artist');assert.equal(action.rivalry.goal,'goal');assert.equal(typeof action.pressureVariant,'number');
 const warning=s.log.find(e=>e.rivalry?.phase==='threat');assert.equal(warning.rivalry.pressureVariant,action.pressureVariant);
});
test('ordinary establishment assignments rotate across eligible people without extra assignments',()=>{
 const s=setup();s.characters.push(...['third','fourth','fifth'].map(id=>person(id)));const used=new Set();
 for(let week=0;week<8;week++){
  s.day+=7;s.regimeFunds=1000;plan(s,()=>.1,{intimidate:{name:'Intimidate',cost:10,people:5,days:4},assembly:{cost:10,people:5,days:4},trainRegime:{cost:10,people:5,days:4}});
  assert.ok(s.regimeActions.length<=2);
  for(const a of s.regimeActions){used.add(a.coordinator);s.log.push({day:s.day,opponentAction:a});s.characters.find(c=>c.id===a.coordinator).status='available';}
  s.regimeActions=[];
 }
 assert.ok(used.size>=5,`Only ${used.size} different actors`);
});
