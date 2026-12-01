import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {defaultAppearance,validateAppearance} from '../src/character.mjs';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {createStory,prepareStoryCast,prepareStoryProgress,startQuest,advanceStory,storyLine,questById,resolveStoryCharacter,castingError} from '../src/story-mode/engine.mjs';
import {ROMANTIC_INTERESTS,romanceCandidates,selectRomanticInterest} from '../src/story-mode/romance.mjs';
import {questSceneLayout} from '../src/story-mode/scene-layout.mjs';
const fresh=()=>prepareStoryProgress(createStory('Fatima',defaultAppearance,E.createGame(941,{background:'scratch',name:'Fatima'}),'music'));
const q=questById('romance-01');
const looks=JSON.parse(fs.readFileSync(new URL('../strategy/assets/circle-appearances.json',import.meta.url)));
const src=fs.readFileSync(new URL('../src/location-layouts.ts',import.meta.url),'utf8');
const {locationLayouts}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
function paths(i=0,route=[],seen=new Set()){
 assert.ok(!seen.has(i));const b=q.blocks[i],visited=new Set([...seen,i]);
 return b.end?[route]:b.choices?b.choices.flatMap(c=>paths(c.next,[...route,c.id],visited)):paths(b.next,route,visited);
}
function play(s,route){startQuest(s,q.id);let steps=0,decision=0,awards=0,text=[];
 while(s.progress[q.id].status==='active'){
  assert.ok(++steps<150);const p=s.progress[q.id],b=q.blocks[p.block],line=storyLine(s,q.id);text.push(line.text);
  assert.ok(!/[{}]/.test(line.text),line.text);assert.ok(line.text.length<360,line.text);
  if(line.speaker!=='narrator'){
   assert.ok(line.character);assert.ok(['player',...b.cast].map(key=>resolveStoryCharacter(s,p,key)?.id).includes(line.character.id));
   validateAppearance(line.character.appearance||looks[line.character.portraitKey]);
  }
  const choice=p.line===b.lines.length-1&&b.choices?route[decision++]:undefined;
  advanceStory(s,q.id,1000,choice);
  if(s.progress[q.id].lastRomanceGain){assert.ok(choice);awards++;}
  s=JSON.parse(JSON.stringify(s));prepareStoryCast(s);prepareStoryProgress(s);
 }
 assert.equal(decision,4);return {s,awards,text:text.join('\n')};
}
test('all sixteen first-date routes work for every partner through saves and scene changes',()=>{
 assert.equal(paths().length,16);
 for(const interest of ROMANTIC_INTERESTS)for(const route of paths()){
  const initial=fresh();selectRomanticInterest(initial,interest.id);
  const {s,awards,text}=play(initial,route);
  assert.equal(s.progress[q.id].cast.interest,interest.id);assert.ok(text.includes(interest.intro));
  for(const key of ['Greeting','Plan','Threat'])assert.ok(text.includes(interest.voice[key]),`${interest.id}: ${key}`);
  assert.equal(s.romance.scores[interest.id]||0,awards*5);assert.equal(s.coins,500);assert.equal(s.xp,0);
  assert.match(text,/Martin\*\* calls/);assert.match(text,/Someone outside has just photographed/);
  assert.match(text,route.includes('date-leave-together')?/side door onto a busy street/:/move you away from the window/);
  assert.match(text,route.some(id=>id.endsWith('-friends'))?/but as friends/:/another date/);
  assert.deepEqual(s.career.completed,[]);
 }
});
test('one partner cannot farm connection by replaying or switching the escape route',()=>{
 let s=fresh();selectRomanticInterest(s,ROMANTIC_INTERESTS[0].id);
 const romantic=paths().filter(path=>!path.some(id=>/-gentle$|-steady$|-friends$/.test(id)));
 s=play(s,romantic[0]).s;assert.equal(s.romance.scores[ROMANTIC_INTERESTS[0].id],15);
 const replay=play(s,romantic[1]);assert.equal(replay.awards,0);assert.equal(replay.s.romance.scores[ROMANTIC_INTERESTS[0].id],15);
 selectRomanticInterest(replay.s,ROMANTIC_INTERESTS[1].id);s=play(replay.s,romantic[0]).s;
 assert.equal(s.romance.scores[ROMANTIC_INTERESTS[1].id],15);assert.equal(s.romance.scores[ROMANTIC_INTERESTS[0].id],15);
});
test('selection is explicit, excludes family, binds a date, and resets an unfinished date on switching',()=>{
 const s=fresh();assert.match(castingError(s,q.id),/Choose someone/);assert.throws(()=>selectRomanticInterest(s,s.mentorId));assert.throws(()=>selectRomanticInterest(s,'player'));
 selectRomanticInterest(s,ROMANTIC_INTERESTS[0].id);startQuest(s,q.id);advanceStory(s,q.id);
 selectRomanticInterest(s,ROMANTIC_INTERESTS[1].id);assert.equal(s.progress[q.id],undefined);
 startQuest(s,q.id);assert.equal(s.progress[q.id].cast.interest,ROMANTIC_INTERESTS[1].id);assert.equal(s.progress[q.id].line,0);
});
test('old saves gain stable adult local identities without changing existing chapters or portraits',()=>{
 const s=fresh();delete s.romance;s.roster=s.roster.filter(c=>!c.id.startsWith('romance-'));startQuest(s,'unwanted-favorite-01');advanceStory(s,'unwanted-favorite-01');const previous=structuredClone(s.progress);
 prepareStoryCast(s);prepareStoryProgress(s);prepareStoryCast(s);assert.deepEqual(s.progress,previous);assert.equal(romanceCandidates(s).length,3);
 for(const c of romanceCandidates(s)){assert.ok(c.age>=18);assert.equal(c.celebrityTier,'E');assert.ok(looks[c.portraitKey]);assert.equal(s.roster.filter(r=>r.id===c.id).length,1);}
});
test('choices hide rewards and every scene has the existing seated or standing arrangement',()=>{
 for(const b of q.blocks){
  for(const c of b.choices||[])assert.ok(!/\+\s*\d|\bXP\b|romance|connection/i.test(c.label),c.label);
  const layout=questSceneLayout(locationLayouts[b.location],b.setup,b.cast.length+1);assert.ok(layout.seats.length>=2);
  if(b.location==='cafe')assert.ok(layout.seats.slice(0,2).every(s=>s.seated));
  if(b.location==='street'){assert.equal(b.setup,'quest-standing');assert.ok(layout.seats.every(s=>!s.seated));}
 }
});


test('revised dialogue restarts an unfinished scene while retaining earned progress',()=>{
 const s=fresh();selectRomanticInterest(s,ROMANTIC_INTERESTS[0].id);
 startQuest(s,q.id);advanceStory(s,q.id);
 s.progress[q.id].revision=6;s.progress[q.id].decisions=['old-choice'];
 s.coins=725;s.xp=85;s.romance.scores[ROMANTIC_INTERESTS[0].id]=10;
 s.career.completed=['unwanted-favorite-01'];
 prepareStoryProgress(s);
 assert.equal(s.progress[q.id].block,0);assert.equal(s.progress[q.id].line,0);
 assert.equal(s.progress[q.id].revision,q.revision);assert.deepEqual(s.progress[q.id].decisions,[]);
 assert.equal(s.coins,725);assert.equal(s.xp,85);assert.equal(s.romance.scores[ROMANTIC_INTERESTS[0].id],10);
 assert.deepEqual(s.career.completed,['unwanted-favorite-01']);
});
