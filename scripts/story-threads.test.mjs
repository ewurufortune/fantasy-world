import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {defaultAppearance,actions,validateAppearance} from '../src/character.mjs';
import {createStory,prepareStoryProgress,startQuest,advanceStory,questById,questUnlocked,storyLine,resolveStoryCharacter} from '../src/story-mode/engine.mjs';
import {STORY_THREADS,chapterThread,missingChapters} from '../src/story-mode/career/threads.mjs';
import {questSceneLayout} from '../src/story-mode/scene-layout.mjs';
const looks=JSON.parse(fs.readFileSync(new URL('../strategy/assets/circle-appearances.json',import.meta.url)));
const fresh=()=>prepareStoryProgress(createStory('Alex',defaultAppearance,E.createGame(941,{name:'Alex',background:'scratch'}),'music'));
function paths(q,at=0,path=[],seen=new Set()){
 assert.ok(!seen.has(at),'No graph cycles');const b=q.blocks[at];assert.ok(b);if(b.end)return [path];const visited=new Set([...seen,at]);return b.choices?b.choices.flatMap(c=>paths(q,c.next,[...path,c.id],visited)):paths(q,b.next,path,visited);
}
function finish(s,id,path=paths(questById(id))[0]){
 const q=questById(id);startQuest(s,id);let step=0,choice=0;const text=[];
 while(s.progress[id].status==='active'){
  assert.ok(++step<120);const progress=s.progress[id],block=q.blocks[progress.block],line=storyLine(s,id);text.push(line.text);
  assert.ok(line.text.length<=340,line.text);assert.ok(!/[{}]/.test(line.text));assert.ok(actions[line.action]);
  if(line.speaker!=='narrator'){assert.ok(line.character);assert.ok(['player',...block.cast].some(key=>resolveStoryCharacter(s,progress,key)?.id===line.character.id));validateAppearance(line.character.appearance||looks[line.character.portraitKey]);}
  advanceStory(s,id,1000,progress.line===block.lines.length-1&&block.choices?path[choice++]:undefined);
  s=prepareStoryProgress(JSON.parse(JSON.stringify(s)));
 }return {s,text:text.join('\n')};
}
test('story tabs classify chapters and require all named chapters, including across threads',()=>{
 let s=fresh();assert.deepEqual(STORY_THREADS.map(t=>t.name),['Fame','Celebrity','Star Quality','Romance']);assert.equal(chapterThread(questById('unwanted-favorite-01')),'fame');
 assert.equal(questUnlocked(s,questById('celebrity-01')),false);assert.throws(()=>startQuest(s,'celebrity-01'),/earlier/);
 s=finish(s,'unwanted-favorite-01').s;assert.equal(questUnlocked(s,questById('celebrity-01')),true);
 s=finish(s,'celebrity-01').s;assert.deepEqual(missingChapters(s,questById('star-quality-01')),['unwanted-favorite-02']);assert.throws(()=>startQuest(s,'star-quality-01'),/earlier/);
 s=finish(s,'unwanted-favorite-02').s;assert.equal(questUnlocked(s,questById('star-quality-01')),true);
 // Replaying a prerequisite must not lock its dependents.
 startQuest(s,'celebrity-01');assert.equal(questUnlocked(s,questById('star-quality-01')),true);startQuest(s,'star-quality-01');assert.equal(s.progress['celebrity-01'].status,'completed');
});
test('both new chapters support all eight choice paths, reloads, and once-only rewards',()=>{
 let ready=finish(finish(fresh(),'unwanted-favorite-01').s,'unwanted-favorite-02').s;
 for(const id of ['celebrity-01','star-quality-01']){
  const q=questById(id),routes=paths(q);assert.equal(routes.length,8);
  for(const route of routes){const before=structuredClone(ready),{s,text}=finish(before,id,route);assert.equal(s.coins,ready.coins+q.coins);assert.equal(s.xp,ready.xp+q.xp);assert.equal(s.progress[id].status,'completed');
   if(id==='celebrity-01')assert.match(text,route.includes('jordyn-boundary')?/That’s why I left/:/I’m not going to help you invent/);
   else assert.match(text,route.includes('voice-stay')?/Thank you for waiting/:/You asked him to stop/);
   const replay=finish(s,id,routes.at(-1)).s;assert.equal(replay.coins,s.coins);assert.equal(replay.xp,s.xp);
  }
  ready=finish(ready,id).s;
 }
});
test('Bodak remembers both Lantern outcomes without resolving the video scandal',()=>{
 for(const route of paths(questById('unwanted-favorite-02')).filter((p,i)=>i===0||i===7)){
  let s=finish(fresh(),'unwanted-favorite-01').s;s=finish(s,'unwanted-favorite-02',route).s;s=finish(s,'celebrity-01').s;
  const {text}=finish(s,'star-quality-01');assert.match(text,route.includes('lantern-help')?/You rescued my verse/:/You stole half my song/);assert.match(text,/Not yet. Every time I open it/);
 }
});
test('new scenes have furniture layouts, visible performers, and map destinations',async()=>{
 const source=fs.readFileSync(new URL('../src/location-layouts.ts',import.meta.url),'utf8');const {locationLayouts}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
 const map=JSON.parse(fs.readFileSync(new URL('../src/story-mode/map-places.json',import.meta.url)));
 for(const id of ['celebrity-01','star-quality-01']){assert.ok(map[id]);for(const b of questById(id).blocks){const layout=questSceneLayout(locationLayouts[b.location],b.setup,b.cast.length+1);assert.ok(layout.seats.length>=b.cast.length+1);for(const l of b.lines)for(const key of Object.keys(l.performers||{}))assert.ok(['player',...b.cast].includes(key));}}
});

test('next three chapters keep their prerequisites, support every route and pay once across reloads',()=>{
 let ready=fresh();
 for(const id of ['unwanted-favorite-01','unwanted-favorite-02','celebrity-01','star-quality-01'])ready=finish(ready,id).s;
 assert.equal(questUnlocked(ready,questById('star-quality-02')),false);
 for(const id of ['unwanted-favorite-03','celebrity-02','star-quality-02']){
  const q=questById(id),routes=paths(q);assert.equal(routes.length,8);
  for(const route of routes){
   const {s,text}=finish(structuredClone(ready),id,route);
   assert.equal(s.progress[id].status,'completed');assert.equal(s.coins,ready.coins+q.coins);assert.equal(s.xp,ready.xp+q.xp);
   if(id==='unwanted-favorite-03'){
    assert.match(text,route.includes('clear-name-public')?/call me first/:/And I kept it up/);
    if(route.includes('uncle-apology-correct'))assert.match(text,/phones the venue in front of you/);
   }else if(id==='celebrity-02'){
    assert.match(text,route.includes('birthday-public')?/guests heard you correct/:/they haven’t heard your answer/);
    assert.match(text,/Before our lunch/);
   }else{
    assert.match(text,route.includes('audition-open')?/I’ll tell them they should have you back/:/Remember that before you walk out on Thursday/);
    assert.match(text,/name on the list for a second audition/);
   }
   const money=s.coins,xp=s.xp;const replay=finish(s,id,routes.at(-1)).s;assert.equal(replay.coins,money);assert.equal(replay.xp,xp);
  }
  ready=finish(ready,id).s;
 }
});

test('next chapter stages provide every actor a seat or clear floor position and a map destination',async()=>{
 const source=fs.readFileSync(new URL('../src/location-layouts.ts',import.meta.url),'utf8');
 const {locationLayouts}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
 const {questSceneAssets}=await import('../src/story-mode/scene-layout.mjs');
 const map=JSON.parse(fs.readFileSync(new URL('../src/story-mode/map-places.json',import.meta.url)));
 for(const id of ['unwanted-favorite-03','celebrity-02','star-quality-02']){
  assert.ok(map[id]);const q=questById(id);
  for(const b of q.blocks){const layout=questSceneLayout(locationLayouts[b.location],b.setup,b.cast.length+1);assert.ok(layout.seats.length>=b.cast.length+1);
   for(const l of b.lines)for(const key of Object.keys(l.performers||{}))assert.ok(['player',...b.cast].includes(key));
   if(b.location==='cafe'&&b.cast.length===2){
    assert.equal(layout.seats[2].chair,'Guest chair middle');assert.ok(layout.seats[2].seated);
    assert.ok(layout.order.indexOf('Guest chair middle')<layout.order.indexOf('@guest'));
    assert.ok(layout.order.indexOf('Cafe table')>layout.order.indexOf('@guest'));
    const assets=questSceneAssets([{name:'Guest chair left',x:365,y:605,source:'chair.png'}],'cafe',b.setup,3);
    assert.equal(assets[1].name,'Guest chair middle');assert.equal(assets[1].source,'chair.png');assert.equal(assets[1].x,770);
   }
  }
 }
});

test('crisis chapters unlock independently and every route survives reload and replay without double rewards',()=>{
 let ready=fresh();
 for(const id of ['unwanted-favorite-01','unwanted-favorite-02','celebrity-01','star-quality-01','unwanted-favorite-03','celebrity-02','star-quality-02'])ready=finish(ready,id).s;
 for(const id of ['unwanted-favorite-04','celebrity-03','star-quality-03']){
  const q=questById(id);assert.equal(questUnlocked(fresh(),q),false);assert.equal(questUnlocked(ready,q),true);
  const routes=paths(q);assert.equal(routes.length,id==='celebrity-03'?8:16);
  for(const route of routes){
   const {s,text}=finish(structuredClone(ready),id,route);
   assert.equal(s.progress[id].status,'completed');assert.equal(s.coins,ready.coins+q.coins);assert.equal(s.xp,ready.xp+q.xp);
   if(id==='unwanted-favorite-04'){
    assert.match(text,route.includes('return-share')?/half your time on her song/:/You finish both songs/);
    assert.match(text,/asked if you would do a duet/);
   }else if(id==='celebrity-03'){
    assert.match(text,route.includes('live-end')?/After you left/:/Lori\*\* ends the/);
    assert.match(text,/I’m still upstairs/);
   }else{
    assert.match(text,route.includes('callback-quiet')?/You won’t sing at this show/:/sing at the show/);
    assert.match(text,/He told you before he told me/);
   }
   const money=s.coins,xp=s.xp;const replay=finish(s,id,routes.at(-1)).s;assert.equal(replay.coins,money);assert.equal(replay.xp,xp);
  }
 }
});

test('crisis scenes keep the cast grounded, performers visible and furniture ordered correctly',async()=>{
 const source=fs.readFileSync(new URL('../src/location-layouts.ts',import.meta.url),'utf8');
 const {locationLayouts}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
 const map=JSON.parse(fs.readFileSync(new URL('../src/story-mode/map-places.json',import.meta.url)));
 for(const id of ['unwanted-favorite-04','celebrity-03','star-quality-03']){
  const q=questById(id);assert.ok(map[id]);assert.deepEqual(q.slots,[]);
  for(const b of q.blocks){
   const layout=questSceneLayout(locationLayouts[b.location],b.setup,b.cast.length+1);assert.ok(layout.seats.length>=b.cast.length+1);
   for(const l of b.lines){
    for(const key of [...Object.keys(l.performers||{}),...(l.target?[l.target]:[])])assert.ok(['player',...b.cast].includes(key));
    if(l.condition){assert.ok(questById(l.condition.quest));assert.ok(questById(l.condition.quest).blocks.some(block=>block.choices?.some(c=>c.id===l.condition.choice)));}
   }
   if(b.location==='rooftop'){for(const s of layout.seats){assert.ok(s.seated);assert.ok(layout.order.indexOf('Lounge sofa')<layout.order.indexOf('@'+s.cast));assert.ok(layout.order.indexOf('Coffee table')>layout.order.indexOf('@'+s.cast));}}
   if(b.location==='club')assert.equal(b.scenery,'open-mic');
  }
 }
});
