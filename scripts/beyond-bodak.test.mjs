import {storyWardrobe} from '../src/story-mode/career/wardrobe.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {defaultAppearance,validateAppearance,actions} from '../src/character.mjs';
import {createStory,prepareStoryCast,prepareStoryProgress,startQuest,advanceStory,storyLine,questById,questUnlocked,resolveStoryCharacter} from '../src/story-mode/engine.mjs';
import {journeyStatus} from '../src/story-mode/career/journey.mjs';
import {questSceneLayout} from '../src/story-mode/scene-layout.mjs';
const fresh=()=>prepareStoryProgress(createStory('Fatima',defaultAppearance,E.createGame(941,{background:'scratch',name:'Fatima'}),'music'));
const ids=['fame-05','fame-06','fame-07','fame-08','fame-09'];
const looks=JSON.parse(fs.readFileSync(new URL('../strategy/assets/circle-appearances.json',import.meta.url)));
const map=JSON.parse(fs.readFileSync(new URL('../src/story-mode/map-places.json',import.meta.url)));
const source=fs.readFileSync(new URL('../src/location-layouts.ts',import.meta.url),'utf8');
const {locationLayouts}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
function paths(q,i=0,route=[],seen=new Set()){
 assert.ok(!seen.has(i),'No cycles');assert.ok(Number.isInteger(i));const b=q.blocks[i];assert.ok(b);const visited=new Set([...seen,i]);
 return b.end?[route]:b.choices?b.choices.flatMap(c=>paths(q,c.next,[...route,c.id],visited)):paths(q,b.next,route,visited);
}
function play(s,id,route){const q=questById(id);startQuest(s,id);let steps=0,decision=0,text=[];
 while(s.progress[id].status==='active'){
  assert.ok(++steps<150);const progress=s.progress[id],block=q.blocks[progress.block],line=storyLine(s,id);text.push(line.text);
  assert.ok(line.text.length<=340,line.text);assert.ok(!/[{}]/.test(line.text));assert.ok(actions[line.action]);
  const cast=['player',...block.cast];
  if(line.speaker!=='narrator'){assert.ok(cast.includes(line.speaker),line.speaker);assert.ok(line.character);validateAppearance(line.character.appearance||looks[line.character.portraitKey]);}
  for(const key of [...Object.keys(line.performers||{}),...(line.camera?.target?[line.camera.target]:[])])assert.ok(cast.includes(key));
  if(line.condition)assert.ok(questById(line.condition.quest).blocks.some(b=>b.choices?.some(c=>c.id===line.condition.choice)));
  for(const key of cast)assert.ok(resolveStoryCharacter(s,progress,key),key);
  const choice=progress.line===block.lines.length-1&&block.choices?route[decision++]:undefined;
  advanceStory(s,id,1000,choice);s=JSON.parse(JSON.stringify(s));prepareStoryCast(s);prepareStoryProgress(s);
 }
 assert.equal(decision,route.length);return {s,text:text.join('\n')};
}
test('five new Fame chapters gate correctly and all forty-eight routes survive reload and replay without duplicate rewards',()=>{
 let ready=fresh();assert.equal(questUnlocked(ready,questById(ids[0])),false);assert.throws(()=>startQuest(ready,ids[0]),/earlier/);
 ready.progress['unwanted-favorite-04']={status:'completed',completions:1};
 for(const id of ids){const q=questById(id),routes=paths(q);assert.equal(routes.length,id==='fame-06'?16:8,id);assert.equal(questUnlocked(ready,q),true);
  for(const route of routes){const before=ready.coins,{s,text}=play(structuredClone(ready),id,route);assert.equal(s.coins,before+q.coins);assert.ok(s.progress[id].outcome);assert.ok(s.career.completed.includes(id));
   if(id==='fame-05')assert.match(text,route.includes('velvet-refuse')?/she is unwell/:/introduces you, then moves aside/);
   if(id==='fame-06')assert.match(text,route.includes('deal-expose')?/permission you don’t have/:/They’re not paying to watch me sit on a bench/);
   if(id==='fame-07')assert.match(text,route.includes('comments-confront')?/I’m not giving them my seat/:/You know I like that bit/);
   if(id==='fame-08')assert.match(text,route.includes('launch-keep')?/I’m keeping it/:/ten minutes with the photographer/);
   if(id==='fame-09')assert.match(text,route.includes('booking-public')?/You made the mistake public/:/I appreciate that you didn’t turn it/);
   const money=s.coins,xp=s.xp,career=structuredClone(s.career),replay=play(s,id,routes.at(-1)).s;assert.equal(replay.coins,money);assert.equal(replay.xp,xp);assert.deepEqual(replay.career,career);
  }
  ready=play(ready,id,routes[0]).s;
 }
 assert.equal(journeyStatus(ready,'fame').title,'Your first paid booking');
 assert.equal(ready.roster.find(c=>c.id==='player').celebrityTier,'E'); // This new run alone never makes a household name.
});
test('new scenes have valid cast, seats and map destinations without changing saved appearances',()=>{
 const s=fresh(),before=structuredClone(s.roster);prepareStoryCast(s);assert.deepEqual(s.roster,before);
 for(const id of ids){const q=questById(id);assert.equal(q.thread,'fame');assert.ok(map[id]);assert.ok(map[id].x>0&&map[id].x<960&&map[id].y>0&&map[id].y<600);
  for(const b of q.blocks){const layout=questSceneLayout(locationLayouts[b.location],b.setup,b.cast.length+1);assert.ok(layout.seats.length>=b.cast.length+1,`${id}: ${b.location}`);
   for(const seat of layout.seats.slice(0,b.cast.length+1))assert.ok(layout.order.includes('@'+seat.cast));
   if(b.location==='rooftop'){assert.equal(b.setup,'rooftop-meeting');assert.ok(layout.seats.every(s=>s.seated));assert.ok(layout.order.indexOf('Coffee table')>layout.order.indexOf('@guest'));}
  }
 }
});
test('Bodak hears the explanation for the actual dinner route and journey labels never jump ahead',()=>{
 for(const exposed of [true,false]){const s=fresh();s.progress['fame-06']={status:'completed',completions:1};s.career.choices['fame-06']=[exposed?'deal-expose':'deal-reverse'];
  const {text}=play(s,'fame-07',paths(questById('fame-07'))[0]);assert.match(text,exposed?/I asked him why he was still promising it/:/I asked why he couldn’t make a show about himself/);
 }
 const s=fresh();assert.equal(journeyStatus(s,'fame').title,'New in town');s.career.points.fame=600;assert.equal(journeyStatus(s,'fame').title,'New in town');
 s.progress['unwanted-favorite-02']={status:'completed',completions:1};assert.equal(journeyStatus(s,'fame').title,'Your first audience');
 assert.equal(journeyStatus(s,'celebrity').title,'Outside the circle');assert.equal(journeyStatus(s,'craft').title,'Finding your feet');
 s.progress['celebrity-03']={status:'active',completions:1};assert.equal(journeyStatus(s,'celebrity').title,'People in the circle are watching');
 s.progress['star-quality-03']={status:'completed',completions:1};assert.equal(journeyStatus(s,'craft').title,'You recovered under pressure');
});


test('the launch clothing bargain changes matching fabric without changing identity or the saved look',()=>{
 const s=fresh(),original=structuredClone(s.roster.find(c=>c.id==='player').appearance);
 const q=questById('fame-08'),p={decisions:[{id:'launch-trade'}]};
 assert.deepEqual(storyWardrobe(s,q,p,{id:'trade'}),original);
 const changed=storyWardrobe(s,q,p,{id:'normani'});validateAppearance(changed);assert.notDeepEqual(changed,original);
 for(const key of ['headStyle','skinTone','bodyType','femaleHairStyle','maleHairStyle','hairColor','lips','lipColor'])assert.equal(changed[key],original[key]);
 assert.equal(changed.frontShortSleeveVariant,changed.shirtVariant);assert.equal(changed.backFullSleeveVariant,changed.shirtVariant);
 s.career.choices['fame-08']=['launch-trade'];assert.deepEqual(storyWardrobe(s,questById('fame-09'),{},{}),changed);
 assert.deepEqual(s.roster.find(c=>c.id==='player').appearance,original);
 assert.deepEqual(storyWardrobe(s,questById('fame-05'),{},{}),original);
});
