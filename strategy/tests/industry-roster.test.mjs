import test from 'node:test';
import assert from 'node:assert/strict';
process.env.CIVIC_ANNUAL='1';process.env.CIVIC_SCENARIO='lovelace';
const E=await import('../engine.js'),D=await import('../data.js');
const {resolveAnnual}=await import('../annual.js');
const {recommendMoves,practicalTargets}=await import('../../src/strategy/advice.mjs');
const API={...E,...D,campaignYear:day=>Math.floor(Math.max(0,day-1)/365)+1};
test('industry roster contains 75 entertainment circles and five independent audiences',()=>{
 const s=E.createGame(),audiences=E.audienceGroups(s);assert.equal(s.groups.length,80);assert.equal(audiences.length,5);
 assert.equal(new Set(s.groups.map(g=>g.powerBase)).size,10);
 assert.equal(new Set(s.groups.map(g=>g.id)).size,s.groups.length);assert.equal(new Set(s.characters.map(c=>c.id)).size,s.characters.length);
 for(const g of s.groups){assert.ok(s.characters.filter(c=>E.memberOf(c,g.id)).length>=3);if(g.leader)assert.ok(E.memberOf(E.character(s,g.leader),g.id));}
 for(const g of audiences){assert.equal(g.side,'neutral');assert.equal(g.people,0);assert.equal(g.income,0);g.movement.ideology=100;g.movement.financial=100;assert.equal(E.support(g,'movement'),g.movement.legitimacy);}
 assert.ok(!practicalTargets(API,s,'beliefs').some(E.isAudience));
 assert.ok(E.targets(s,'boycott').every(g=>!E.isAudience(g)));
 assert.deepEqual(E.importGame(JSON.stringify(s)),s);
});
function success(s,tactic,target){const q=E.queueAction(s,{tactic,target,coordinator:'ivan',objective:'crew'});assert.ok(q.action,q.error);q.action.chance=100;q.action.end=s.day+1;E.advance(s,1);}
test('targeted audience trust is separate; publicity reaches all audiences',()=>{
 const s=E.createGame(),before=E.audienceGroups(s).map(g=>g.movement.legitimacy);
 success(s,'community','coreFans');assert.deepEqual(E.audienceGroups(s).map(g=>g.movement.legitimacy),before.map((n,i)=>n+(i===1?14:0)));
 const next=E.audienceGroups(s).map(g=>g.movement.legitimacy);success(s,'press','enthusiasts');assert.deepEqual(E.audienceGroups(s).map(g=>g.movement.legitimacy),next.map((n,i)=>n+(i===2?17:7)));
 for(const g of E.audienceGroups(s)){g.movement.legitimacy=100;g.enthusiasm=100;g.fear=0;}
 E.advance(s,30);assert.ok(E.audienceGroups(s).every(g=>g.side==='neutral'));
});
test('each combined milestone needs every named group and its own audiences at the deadline',()=>{
 for(const o of D.OBJECTIVES.filter(o=>!o.careerWins?.length&&!o.minYears&&!o.projects?.length)){const s=E.createGame();
  for(const id of o.groups)E.group(s,id).side='movement';
  for(const [id,value]of Object.entries(o.audiences))E.group(s,id).movement.legitimacy=value;
  s.characters.filter(c=>c.side!=='movement').slice(0,o.recruits).forEach(c=>c.side='movement');
  assert.ok(E.objectiveRequirements(s,o).every(c=>c.met),o.title);
  const [audience,threshold]=Object.entries(o.audiences)[0];E.group(s,audience).movement.legitimacy=threshold-1;
  assert.ok(E.objectiveRequirements(s,o).some(c=>!c.met),o.title+' audience');E.group(s,audience).movement.legitimacy=threshold;
  for(const id of o.groups){E.group(s,id).side='neutral';assert.ok(E.objectiveRequirements(s,o).some(c=>!c.met),o.title+' group '+id);E.group(s,id).side='movement';}
  s.day=o.deadline;resolveAnnual(s,D.OBJECTIVES,E.objectiveRequirements,()=>{});assert.equal(s.annualResults.find(r=>r.id===o.id).awarded,true);
 }
});
test('manager targets the missing audience and legacy roster saves cannot enter the new campaign',()=>{
 const s=E.createGame(),o=D.OBJECTIVES.find(o=>o.id==='honor-106');for(const id of o.groups)E.group(s,id).side='movement';
 E.group(s,'public').movement.legitimacy=100;E.group(s,'trendFollowers').movement.legitimacy=20;
 s.musicCatalog=[...(s.musicCatalog||[]),...[1,2].map(i=>({id:'hit'+i,name:'Hit '+i,kind:'track',releasedDay:0,quality:1,reviewScore:8}))];for(const i of [1,2])s.music.stats['hit'+i]={total:{streams:30000}};
 const advice=recommendMoves(API,s,o.id);assert.ok(advice.moves.some(m=>m.target==='trendFollowers'));assert.ok(!advice.moves.some(m=>m.target==='public'));
 delete s.rosterVersion;assert.throws(()=>E.importGame(s),/previous group roster/);
});

test('audience ideological support stays unchanged, while backlash reaches all five segments',async()=>{
 const s=E.createGame(),target=E.group(s,'coreFans'),ideology=target.movement.ideology;
 success(s,'fraternize','coreFans');assert.equal(target.movement.ideology,ideology);
 const before=E.audienceGroups(s).map(g=>g.movement.legitimacy);
 const {resolveViolence}=await import('../simulation.js');
 resolveViolence(s,E.character(s,'ivan'),E.group(s,'factory'),E.tactic('protest'),false,()=>0);
 assert.deepEqual(E.audienceGroups(s).map(g=>g.movement.legitimacy),before.map(n=>Math.max(0,n-11)));
});

test('circle members have explicit matching Rive appearance settings and audience definitions stay unchanged',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {industryCharacters,industryGroups}=await import('../industry-roster.js');
 const {audienceRoster}=await import('../industry-audiences.js');
 const appearances=JSON.parse(await readFile(new URL('../assets/circle-appearances.json',import.meta.url),'utf8'));
 const cast=industryCharacters.filter(c=>!E.isAudience(industryGroups.find(g=>g.id===c.group)));
 assert.equal(cast.length,292);assert.equal(new Set(cast.map(c=>c.name)).size,292);
 for(const c of cast){const a=appearances[c.portraitKey];assert.ok(a,c.name);assert.equal(a.bodyType,c.bodyType,c.name);assert.equal(a.skinTone,c.skinTone,c.name);}
 assert.deepEqual(industryGroups.filter(E.isAudience),audienceRoster.groups);
 assert.deepEqual(industryCharacters.filter(c=>E.isAudience(industryGroups.find(g=>g.id===c.group))),audienceRoster.characters);
 const names=cast.map(c=>c.name);assert.ok(names.includes('Taylor Swift'));assert.ok(names.includes('Kendrick Lamar'));
});

test('every new circle member has their own rendered portrait asset',async()=>{
 const {readFile}=await import('node:fs/promises');const {createHash}=await import('node:crypto');
 const {industryCharacters}=await import('../industry-roster.js');const hashes=new Set();
 for(const c of industryCharacters.filter(c=>c.portraitKey.startsWith('circle_'))){
  const png=await readFile(new URL('../assets/portraits/'+c.portraitKey+'.webp',import.meta.url));
  const webpSize=b=>{const c=b.toString('latin1',12,16);if(c==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(c==='VP8L'){const n=b.readUInt32LE(21);return [1+(n&16383),1+((n>>14)&16383)];}return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];};
  assert.equal(png.toString('latin1',8,12),'WEBP',c.name);assert.deepEqual(webpSize(png),[340,420],c.name);
  assert.ok(png.length>3000,c.name);hashes.add(createHash('sha256').update(png).digest('hex'));
 }
 assert.equal(hashes.size,307,'No duplicate portraits or fallback images');
});

test('the five requested audiences replace old labels in new and saved campaigns without losing progress',()=>{
 const s=E.createGame();assert.deepEqual(E.audienceGroups(s).map(g=>g.name),['International Audience','Stans','Critics','Youth Audience','Alternative Audience']);
 const g=E.group(s,'public');g.name='Casual Listeners';g.short='Casual';g.description='Old description';g.movement.legitimacy=81;s.day=42;
 const loaded=E.importGame(JSON.stringify(s));assert.equal(E.group(loaded,'public').name,'International Audience');assert.equal(E.group(loaded,'public').movement.legitimacy,81);assert.equal(loaded.day,42);
 const goal=D.OBJECTIVES.find(o=>o.id==='backing');assert.ok(E.objectiveRequirements(loaded,goal).some(c=>c.label.startsWith('International Audience trust')));
});

test('all campaign portraits use creator exclusion rules and varied random features',async()=>{
 const {readFile}=await import('node:fs/promises');const {storyOptionAllowed}=await import('../../src/story-appearance.mjs');
 const appearances=JSON.parse(await readFile(new URL('../assets/circle-appearances.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(appearances).length,310);
 for(const [id,a]of Object.entries(appearances))for(const [key,value]of Object.entries(a))assert.ok(storyOptionAllowed(a,key,value),id+' '+key);
 assert.ok(Object.values(appearances).some(a=>a.glasses>0));assert.ok(Object.values(appearances).some(a=>a.headwear>0));
 assert.ok(new Set(Object.values(appearances).map(a=>a.hairColor)).size>2);
});

test('portrait renderer uses the same Rive texture adapter as Edit Character',async()=>{
 const {readFile}=await import('node:fs/promises');
 const renderer=await readFile(new URL('../circle-portraits.html',import.meta.url),'utf8');
 assert.match(renderer,/import \{toRiveAppearance\} from '\/portrait-runtime\/character\.mjs'/);
 assert.match(renderer,/Object\.entries\(toRiveAppearance\(appearances\[c\.portraitKey\]\)\)/);
});
