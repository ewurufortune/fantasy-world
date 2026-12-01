import test from 'node:test';import assert from 'node:assert/strict';
import {runtime as native} from '../src/strategy/engine-runtime.js';
process.env.CIVIC_ANNUAL='1';process.env.CIVIC_SCENARIO='lovelace';
const original=await import('../strategy/engine.js');
test('native bundle uses annual Popstar scenario without browser globals',()=>{assert.equal(native.SCENARIO.annual,true);assert.equal(native.SCENARIO.id,'lovelace');assert.equal(native.OBJECTIVES.length,217);const s=native.createGame();assert.equal(native.metrics(s).public,native.audienceGroups(s).reduce((n,g)=>n+g.movement.legitimacy,0)/5);});
test('native simulation matches source through dispatch, turns and save restore',()=>{const a=native.createGame(418),b=original.createGame(418);const r={tactic:'community',coordinator:'ivan',target:'factory',objective:'crew'};assert.deepEqual(native.queueAction(a,r),original.queueAction(b,r));native.advance(a,21);original.advance(b,21);assert.deepEqual(a,b);assert.deepEqual(native.importGame(JSON.stringify(a)),original.importGame(JSON.stringify(b)));});
test('persuasion uses a direct ideology score and never creates policies',()=>{
 const s=native.createGame(),target=native.group(s,'court'),r={tactic:'fraternize',coordinator:'ivan',target:'court',objective:'crew',policy:'corruption'};
 target.movement.ideology=10;const low=native.forecast(s,r).chance;target.movement.ideology=70;assert.ok(native.forecast(s,r).chance>low);
 assert.ok(!native.forecast(s,{...r,target:'public'}).factors.some(([label])=>label==='Ideological agreement'));
 const before=target.movement.ideology,q=native.queueAction(s,r);assert.equal(q.action.policy,undefined);q.action.chance=100;delete q.action.unpenalizedChanceScore;q.action.end=1;native.advance(s,1);assert.equal(target.movement.ideology,before+1);
 native.updateIdeology(s);assert.equal(target.movement.ideology,before+1);assert.equal(target.preferences,undefined);assert.equal(s.statusQuo,undefined);
});
test('petition builds support without creating policy demands',()=>{
 const s=native.createGame(),pub=native.group(s,'public'),before=pub.movement.legitimacy;
 const q=native.queueAction(s,{tactic:'petition',coordinator:'ivan',target:'public',objective:'crew'});assert.ok(q.action);q.action.chance=100;delete q.action.unpenalizedChanceScore;q.action.end=1;native.advance(s,1);assert.equal(pub.movement.legitimacy,before+10);assert.equal(s.policyRequests,undefined);
});

test('manager recommendations are read-only, valid and specific to each annual goal',async()=>{
 const {recommendMoves}=await import('../src/strategy/advice.mjs');const s=native.createGame(),before=JSON.stringify(s);
 for(const goal of native.OBJECTIVES){const advice=recommendMoves(native,s,goal.id);assert.equal(advice.goal.id,goal.id);assert.ok(advice.moves.length||advice.needsProject);for(const move of advice.moves){assert.equal(native.validateAction(s,move.request),null);const reachable=(o,id)=>o.id===id||(o.careerWins||[]).some(r=>r.ids.some(next=>reachable(native.OBJECTIVES.find(x=>x.id===next),id)));assert.ok(reachable(goal,move.request.objective));assert.ok(move.forecast.chance>=0&&move.forecast.chance<=100);}}
 assert.equal(JSON.stringify(s),before);
 // Milestones with music or live requirements point to Music before suggesting group moves.
 const crew=recommendMoves(native,s,'crew');assert.ok(crew.needsProject);assert.equal(crew.moves.length,0);assert.match(crew.message,/Open Music/);
 assert.ok(recommendMoves(native,s,'honor-106').needsProject);
 s.musicCatalog=[...(s.musicCatalog||[]),...[1,2].map(i=>({id:'hit'+i,name:'Hit '+i,kind:'track',releasedDay:0,quality:1,reviewScore:8}))];for(const i of [1,2])s.music.stats['hit'+i]={total:{streams:30000}};
 const media=recommendMoves(native,s,'honor-106');assert.ok(!media.needsProject);assert.ok(media.moves.some(m=>m.target==='trendFollowers'&&m.effects.includes('trust')));const legacy=recommendMoves(native,s,'award-007');assert.equal(legacy.prerequisite,'coalition');assert.ok(legacy.moves.every(m=>m.request.objective==='coalition'));
});
test('manager respects unavailable coordinators and yearly results; focus survives save restore without locking goals',async()=>{
 const {recommendMoves}=await import('../src/strategy/advice.mjs');const s=native.createGame();s.guidance={goalId:'voice',year:1};const restored=native.importGame(JSON.stringify(s));assert.deepEqual(restored.guidance,s.guidance);assert.equal(native.OBJECTIVES.length,217);
 s.characters.filter(c=>c.side==='movement').forEach(c=>c.status='removed');assert.equal(recommendMoves(native,s,'crew').moves.length,0);
 s.annualResults.push({year:1,id:'crew',awarded:false});assert.match(recommendMoves(native,s,'crew').message,/didn’t manage to headline Coachella.*next year/);
});

test('practical guidance validates each suggestion and distinguishes cash from financial support',async()=>{
 const {PRACTICAL_GOALS,practicalTargets,recommendPractical}=await import('../src/strategy/advice.mjs');const s=native.createGame(),before=JSON.stringify(s);
 for(const aim of PRACTICAL_GOALS){let total=0;for(const target of practicalTargets(native,s,aim.id)){const advice=recommendPractical(native,s,aim.id,target.id,'crew');for(const m of advice.moves){assert.equal(native.validateAction(s,m.request),null);assert.equal(m.request.target,target.id);total++;}}assert.ok(total>0,aim.id);}
 const ally=s.groups.find(g=>g.side==='movement');const money=recommendPractical(native,s,'money',ally.id,'crew');assert.equal(money.moves[0].tactic,'fundraise');assert.match(money.moves[0].effects,/\+66 funds/);
 s.repeats['fundraise:'+ally.id]=2;assert.match(recommendPractical(native,s,'money',ally.id,'crew').moves[0].effects,/\+50 funds/);delete s.repeats['fundraise:'+ally.id];
 const economic=practicalTargets(native,s,'economy');assert.ok(economic.every(x=>x.side==='regime'));const cut=economic.flatMap(t=>recommendPractical(native,s,'economy',t.id,'crew').moves);assert.ok(cut.length);assert.ok(cut.every(m=>m.effects.includes('not cash balances')));
 assert.ok(!practicalTargets(native,s,'beliefs').some(x=>x.id==='public'));assert.equal(JSON.stringify(s),before);
});

test('annual balance uses 35 base, 15 per competency, 10% costs and trainable negotiation',()=>{
 const s=native.createGame();assert.equal(native.metrics(s).people,72);assert.equal(native.metrics(s).income,18);
 assert.ok(s.characters.filter(c=>c.skills.length<=1).length>s.characters.length*.75);
 for(const tactic of native.TACTICS){const target=native.targets(s,tactic.id).find(x=>x.id!=='ivan');if(!target)continue;
 const r={tactic:tactic.id,target:target.id,coordinator:'ivan',objective:'crew'};const f=native.forecast(s,r);assert.equal(f.cost,Math.ceil(tactic.cost*1.1));assert.equal(f.factors.find(([name])=>name==='Base chance')[1],35);
 }
 const ivan=native.character(s,'ivan'),r={tactic:'meet',target:'irena',coordinator:'ivan',objective:'crew'};const before=native.forecast(s,r).chance;
 let roll=0;native.awardTrainingCompetencies(s,'students',false,()=>roll++%2===0?0:.999);assert.ok(ivan.skills.includes('Negotiation'));assert.equal(native.forecast(s,r).chance,before+15);
});
test('existing campaigns receive balance once, retain earned skills and honor outstanding personnel reservations',async()=>{
 const {applyAnnualBalance}=await import('../strategy/balance.js');const s=native.createGame();delete s.annualSkillBalance;delete s.annualPersonnelBalance;
 const ivan=native.character(s,'ivan');ivan.skills=['Organization','Writing','Negotiation'];ivan.learnedCompetencies=[{competency:'Negotiation',day:7}];s.groups.find(g=>g.id==='students').people=60;s.groups.find(g=>g.id==='web').people=25;
 s.actions=[{people:80}];applyAnnualBalance(s,native.GROUPS,native.CHARACTERS);assert.equal(native.metrics(s).people,85);assert.ok(ivan.skills.includes('Negotiation'));assert.ok(!ivan.skills.includes('Organization'));
 s.actions=[];applyAnnualBalance(s,native.GROUPS,native.CHARACTERS);assert.equal(native.metrics(s).people,72);const copy=JSON.stringify(s);applyAnnualBalance(s,native.GROUPS,native.CHARACTERS);assert.equal(JSON.stringify(s),copy);
});
test('regime can schedule a third assignment within its personnel and cash budget',()=>{
 const s=native.createGame();native.group(s,'council').people+=60;const total=s.groups.filter(g=>g.side==='regime').reduce((n,g)=>n+g.people,0),funds=s.regimeFunds;
 let calls=0;native.planRegime(s,()=>[0,.4,.9][calls++%3]);assert.equal(s.regimeActions.length,3);
 assert.ok(s.regimeActions.reduce((n,a)=>n+a.people,0)<=Math.floor(total*.25));assert.equal(s.regimeFunds,funds-s.regimeActions.reduce((n,a)=>n+a.cost,0));
 const assigned=s.regimeActions.length;native.planRegime(s,()=>0);assert.equal(s.regimeActions.length,assigned);
});

 test('matching competencies stack by 15, unrelated skills do not and forecast cap remains',()=>{
 const s=native.createGame(),c=native.character(s,'ivan'),r={tactic:'fraternize',target:'factory',coordinator:'ivan',objective:'crew'};
 c.skills=[];c.qualities=[];const base=native.forecast(s,r);
 c.skills=['Public Speaking'];assert.equal(native.forecast(s,r).chance,base.chance+15);
 c.qualities=['Empathy'];assert.equal(native.forecast(s,r).chance,base.chance+30);
 c.skills.push('Weapons');assert.equal(native.forecast(s,r).chance,base.chance+30);
 const maxExtra=native.preparationRules(native.tactic(r.tactic)).maxExtra;assert.equal(native.forecast(s,{...r,extraPreparation:30}).chance,native.forecast(s,{...r,extraPreparation:maxExtra}).chance);const influence=c.influence;c.influence=500;assert.equal(native.forecast(s,r).chance,96);c.influence=influence;
 const queued=native.queueAction(s,r);assert.equal(queued.action.chance,base.chance+30);
 });

const removedTactics=['literature','newspaper','website','letter','overload','blockade','occupy','lockout','message','communications','reorganize','infiltrate','accuse'];
function checkSimplified(s){
 for(const key of ['facilities','foreign','statusQuo','importantPolicies','policyRequests','elections','censorshipUntil','inflation'])assert.equal(s[key],undefined,key);
 for(const e of [...s.groups,...s.characters,...s.districts])for(const key of ['preferences','keyPolicies','health','wellbeing','unemployment','will','ambition','civicDuty','domesticSensitivity','tags','attitudes','violenceUnwillingness','violenceIntolerance','wealth'])assert.equal(e[key],undefined,key);
 assert.ok(!s.regimeActions.some(a=>['propaganda','contracts','repair','protect','raid','election','infiltrate'].includes(a.tactic)));
 assert.equal(s.message,0);assert.equal(s.alliances.movement.security,3);assert.equal(s.alliances.movement.efficiency,3);assert.equal(s.alliances.movement.style,'Majority Rule');assert.deepEqual(s.intelligence,{});
 for(const g of s.groups){assert.equal(g.disruption,0);assert.ok(Object.values(g.training).every(x=>x===0));assert.equal(g.repressionTraining,0);}
 const walk=x=>{if(typeof x==='number')assert.ok(Number.isFinite(x));else if(x&&typeof x==='object')Object.values(x).forEach(walk);};walk(s);
}
test('removed tactics cannot be dispatched and deleted systems stay absent over a year',()=>{
 const s=native.createGame();for(const id of removedTactics){assert.ok(!native.TACTICS.some(t=>t.id===id));assert.match(native.validateAction(s,{tactic:id,coordinator:'ivan',target:'factory',objective:'crew'}),/not available/);}
 native.advance(s,370);checkSimplified(s);checkSimplified(native.importGame(JSON.stringify(s)));assert.ok(!native.exportReport(s).includes('unemployment'));
});
test('all remaining tactics can complete without removed systems',()=>{
 for(const t of native.TACTICS){const s=native.createGame();s.funds=10000;native.group(s,'students').people=1000;s.casualties=1;const c=native.character(s,'ivan');if(t.id==='hunger')c.status='detained';
 const target=native.targets(s,t.id).find(x=>x.id!==c.id&&(t.id!=='socialEvent'||x.side==='movement'||x.id===c.group));const r={tactic:t.id,target:target.id,coordinator:c.id,objective:'crew',trainingType:'Support & Logistics',communication:'security',style:'Majority Rule'};
 const q=native.queueAction(s,r);assert.ok(q.action,t.id+': '+q.error);q.action.chance=100;delete q.action.unpenalizedChanceScore;q.action.end=1;native.advance(s,1);checkSimplified(s);assert.ok(s.log.some(e=>e.action?.tactic===t.id&&e.success),t.id);
 }
});
test('loading an older save cancels removed assignments, refunds once and deletes systems',()=>{
 const s=native.createGame();s.facilities=[{id:'factory',condition:25}];s.foreign=[{support:100,aid:50,sanctions:true}];s.statusQuo={corruption:1};s.importantPolicies=['corruption'];s.policyRequests=[];s.groups[0].health=80;s.groups[0].preferences={corruption:8};
 s.actions.push({id:99,tactic:'website',coordinator:'ivan',cost:30,people:8,end:10});native.character(s,'ivan').status='busy';const funds=s.funds;
 const loaded=native.importGame(JSON.stringify(s));assert.equal(loaded.funds,funds+30);assert.equal(loaded.actions.length,0);assert.equal(native.character(loaded,'ivan').status,'available');checkSimplified(loaded);assert.equal(native.importGame(JSON.stringify(loaded)).funds,loaded.funds);
});
test('failed public action can lose trust without facilities or overseas effects',()=>{
 const s=native.createGame(),c=native.character(s,'ivan'),g=native.group(s,'factory'),before=native.group(s,'public').movement.legitimacy;
 native.resolveViolence(s,c,g,native.tactic('strike'),false,()=>0);assert.ok(native.group(s,'public').movement.legitimacy<before);checkSimplified(s);
});

test('old hidden upgrades reset to baseline and deleted character stats are not reintroduced',()=>{
 const s=native.createGame();s.message=3;s.alliances.movement.security=9;s.alliances.movement.efficiency=9;s.alliances.movement.style='Consensus';s.intelligence={court:999};s.inflation=20;
 const c=native.character(s,'ivan');Object.assign(c,{will:10,ambition:10,civicDuty:10,domesticSensitivity:10,wealth:999,violenceUnwillingness:9,violenceIntolerance:9,tags:['management'],attitudes:{management:2}});
 const g=native.group(s,'students');g.training.Political=3;g.disruption=15;
 const loaded=native.importGame(JSON.stringify(s));checkSimplified(loaded);native.advance(loaded,60);checkSimplified(loaded);
 assert.ok(!native.forecast(loaded,{tactic:'meet',target:'irena',coordinator:'ivan',objective:'crew'}).factors.some(([label])=>/Cultural|Civic|training|Communications|message|Will/i.test(label)));
});
