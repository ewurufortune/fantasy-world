import test from 'node:test';import assert from 'node:assert/strict';
process.env.CIVIC_ANNUAL='1';process.env.CIVIC_SCENARIO='lovelace';
const {createGame,advance,queueAction,importGame,objectiveRequirements}=await import('../engine.js');
const {OBJECTIVES}=await import('../data.js');
const {resolveAnnual}=await import('../annual.js');
const {careerWinCount,recognitionMilestones}=await import('../recognition.js');
function evaluate(s,objectives=OBJECTIVES){resolveAnnual(s,objectives,objectiveRequirements,()=>{});}
// Milestones also need released music and completed shows; one strong release and show covers the basic rules.
function qualify(s,o){for(const id of o.groups)s.groups.find(g=>g.id===id).side='movement';for(const [id,n] of Object.entries(o.audiences))s.groups.find(g=>g.id===id).movement.legitimacy=n;s.musicCatalog??=[];if(!s.musicCatalog.some(r=>r.id==='qualifying-track'))s.musicCatalog.push({id:'qualifying-track',name:'Qualifying Track',kind:'track',releasedDay:0,quality:1,reviewScore:8});s.performances??=[];const show=`qualifying-show-${Math.floor(Math.max(0,s.day-1)/365)}`;if(!s.performances.some(t=>t.id===show))s.performances.push({id:show,name:'Qualifying Show',status:'completed',venues:['hall'],results:[{day:s.day,venue:'hall',name:'Hall',capacity:1000,attendance:1000,rating:8}]});}
const basic=OBJECTIVES.find(o=>o.id==='honor-094');
test('deadline checks are independent and cannot be awarded early or twice',()=>{const s=createGame();qualify(s,basic);s.day=basic.deadline-1;evaluate(s,[basic]);assert.equal(s.annualResults.length,0);s.day++;evaluate(s,[basic]);evaluate(s,[basic]);assert.equal(s.annualResults.length,1);assert.equal(s.annualResults[0].awarded,true);assert.equal(s.objectives[basic.id],s.day);});
test('missed awards reopen next year while wins and assignments carry forward',()=>{const s=createGame();s.day=basic.deadline;evaluate(s,[basic]);assert.equal(s.annualResults[0].awarded,false);qualify(s,basic);s.day++;evaluate(s,[basic]);assert.equal(s.annualResults[0].awarded,false);s.day=364;assert.ok(queueAction(s,{tactic:'community',coordinator:'ivan',target:'students',objective:'crew'}).action);s.day=366;evaluate(s,[basic]);assert.deepEqual(s.objectives,{});assert.equal(s.actions.length,1);s.day=365+basic.deadline;evaluate(s,[basic]);assert.equal(s.annualResults.at(-1).awarded,false,'last year’s show does not count again');s.annualResults.pop();qualify(s,basic);evaluate(s,[basic]);assert.equal(s.annualResults.at(-1).awarded,true);assert.equal(careerWinCount(s,[basic.id]),1);});
test('legacy needs repeat wins across years, then stays permanently earned',()=>{
 const s=createGame(),o=OBJECTIVES.find(o=>o.title==='Grammy Awards — Lifetime Achievement Award'),prereq=o.careerWins[0].ids[0];qualify(s,o);s.musicCatalog=[1,2,3].map(id=>({id:'album'+id,name:'Album '+id,kind:'album',releasedDay:id*365,reviewScore:9}));s.day=5*365;
 assert.ok(objectiveRequirements(s,o).some(c=>!c.met));
 s.annualResults=[1,2].map(year=>({id:prereq,year,awarded:true}));assert.ok(objectiveRequirements(s,o).some(c=>!c.met));
 s.annualResults.push({id:prereq,year:2,awarded:true});assert.equal(careerWinCount(s,[prereq]),2);
 s.annualResults.push({id:prereq,year:3,awarded:false});assert.ok(objectiveRequirements(s,o).some(c=>!c.met));
 s.annualResults.push({id:prereq,year:3,awarded:true});assert.ok(objectiveRequirements(s,o).every(c=>c.met));
 evaluate(s,[o]);assert.equal(s.annualResults.at(-1).awarded,true);s.day+=365;evaluate(s,[o]);assert.equal(s.annualResults.filter(r=>r.id===o.id).length,1);
 assert.deepEqual(importGame(JSON.stringify(s)).annualResults,s.annualResults);
});
test('recognition catalog is complete and dependency graph is reachable with no cycles',()=>{
 assert.equal(recognitionMilestones.length,217);assert.equal(new Set(recognitionMilestones.map(o=>o.id)).size,217);
 assert.equal(recognitionMilestones.filter(o=>o.source==='Top Prestige').length,109);
 assert.equal(recognitionMilestones.filter(o=>o.source==='Selected Honors').length,108);
 function walk(o,path=[]){assert.ok(!path.includes(o.id),path.join(' -> '));for(const r of o.careerWins)for(const id of r.ids){const prev=OBJECTIVES.find(o=>o.id===id);assert.ok(prev,id);if(r.ids.length===1&&r.count>1)assert.ok(!prev.once,prev.title);walk(prev,[...path,o.id]);}}
 for(const o of OBJECTIVES){assert.ok(o.deadline>=1&&o.deadline<=365);walk(o);}
});
test('advance crosses year boundaries and remains playable',()=>{const s=createGame();s.day=364;advance(s,3);assert.equal(s.day,367);assert.equal(s.status,'active');assert.equal(s.milestoneYear,2);assert.deepEqual(importGame(JSON.stringify(s)).annualResults,s.annualResults);});
test('long careers compact old history without losing awards or alliance changes',async()=>{const {compactSave}=await import('../engine.js');const s=createGame();s.day=900;
 s.log.push({id:9001,day:10,type:'movement',title:'Success: Hang Out',detail:'',before:{},after:{}},{id:9002,day:10,type:'alliance',title:'Rock changes sides',detail:'movement → regime'},{id:9003,day:10,type:'objective',title:'Awarded: X',detail:''},{id:9004,day:10,type:'objective',title:'Missed: Y',detail:''},{id:9005,day:860,type:'movement',title:'Success: Talk',detail:'',before:{},after:{}},{id:9006,day:899,type:'economy',title:'Income',detail:'',incomeSources:[1]});
 s.weeklySummaries=[{day:840,income:5,incomeSources:[1],events:[1]},{day:896,income:5,incomeSources:[1],events:[1]}];s.annualResults=[{id:'a',year:1,awarded:true,checks:[1]},{id:'b',year:3,awarded:false,checks:[1]}];
 compactSave(s);const ids=s.log.map(e=>e.id);assert.ok(!ids.includes(9001)&&!ids.includes(9004));assert.ok([9002,9003,9005,9006].every(id=>ids.includes(id)));
 assert.equal(s.log.find(e=>e.id===9005).before,undefined);assert.deepEqual(s.log.find(e=>e.id===9006).incomeSources,[1]);
 assert.equal(s.weeklySummaries[0].events,undefined);assert.equal(s.weeklySummaries[0].income,5);assert.deepEqual(s.weeklySummaries[1].events,[1]);
 assert.equal(s.annualResults[0].checks,undefined);assert.equal(s.annualResults[0].awarded,true);assert.deepEqual(s.annualResults[1].checks,[1]);});
test('weekly running costs charge crew payroll and luxury upkeep without going negative',async()=>{const {runningCosts,RUNNING_COSTS}=await import('../engine.js');const s=createGame();
 const crew=()=>s.groups.filter(g=>g.side==='movement').reduce((n,g)=>n+g.people,0);s.luxuryAssets=[{id:'private-jet',price:4200}];
 const c=runningCosts(s);assert.equal(c.payroll,Math.round(Math.max(0,crew()-RUNNING_COSTS.startingCrew)/RUNNING_COSTS.crewPerK));assert.equal(c.upkeep,21);
 s.funds=5;s.day=6;advance(s,1);const r=s.weeklySummaries.at(-1);assert.equal(r.costs.total,c.total);assert.ok(s.funds>=0);assert.ok(r.costs.paid<=r.costs.total);
 assert.ok(s.log.some(e=>e.title==='Weekly running costs'));});
