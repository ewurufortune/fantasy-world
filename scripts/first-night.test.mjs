import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {defaultAppearance,validateAppearance,actions} from '../src/character.mjs';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {createStory,prepareStoryProgress,STORY_QUESTS,startQuest,advanceStory,storyLine,resolveStoryCharacter} from '../src/story-mode/engine.mjs';
import {questSceneLayout} from '../src/story-mode/scene-layout.mjs';
const q=STORY_QUESTS.find(q=>q.id==='unwanted-favorite-02');
const fresh=()=>prepareStoryProgress(createStory('Alex',defaultAppearance,E.createGame(941,{background:'scratch',name:'Alex'}),'music'));
const looks=JSON.parse(fs.readFileSync(new URL('../strategy/assets/circle-appearances.json',import.meta.url)));
function paths(at=0,choices=[],seen=new Set()){assert.ok(!seen.has(at));const b=q.blocks[at];if(b.end)return [choices];const nextSeen=new Set([...seen,at]);return b.choices?b.choices.flatMap(c=>paths(c.next,[...choices,c.id],nextSeen)):paths(b.next,choices,nextSeen);}
function play(s,path){startQuest(s,q.id);let choice=0,steps=0;const spoken=[];while(s.progress[q.id].status==='active'){
 assert.ok(++steps<110);const p=s.progress[q.id],b=q.blocks[p.block],line=storyLine(s,q.id);spoken.push(line.text);assert.ok(line.text.length<=320,line.text);assert.ok(!/[{}]/.test(line.text));assert.ok(actions[line.action]);
 if(line.speaker!=='narrator'){assert.ok(line.character);assert.ok(['player',...b.cast].some(key=>resolveStoryCharacter(s,p,key)?.id===line.character.id));validateAppearance(line.character.appearance||looks[line.character.portraitKey]);}
 for(const key of Object.keys(line.performers||{})){assert.ok(['player',...b.cast].includes(key));assert.equal(line.performers[key],1);}
 advanceStory(s,q.id,1000,p.line===b.lines.length-1&&b.choices?path[choice++]:undefined);s=JSON.parse(JSON.stringify(s));prepareStoryProgress(s);
 }assert.equal(choice,3);return {s,spoken};}
test('all eight performance paths play with different aftermaths and one shared scandal',()=>{
 assert.equal(paths().length,8);for(const path of paths()){const {s,spoken}=play(fresh(),path);assert.equal(s.coins,650);assert.equal(s.xp,50);assert.match(s.progress[q.id].outcome,/Normani/);const text=spoken.join('\n');if(path.includes('lantern-help')){assert.match(text,/You caught the verse/);assert.doesNotMatch(text,/I did hear you/);}else{assert.match(text,/I did hear you/);assert.doesNotMatch(text,/You caught the verse/);}assert.match(text,/Imagine inviting someone onstage/);assert.match(text,/doesn’t type/);}
});
test('replaying the opposite performance route shows its outcome without rewriting career or paying again',()=>{
 let {s}=play(fresh(),paths()[0]);const first=structuredClone(s.career);const replay=play(s,paths().at(-1));s=replay.s;assert.equal(s.coins,650);assert.equal(s.xp,50);assert.deepEqual(s.career,first);assert.match(replay.spoken.join('\n'),/I did hear you/);
});
test('adding chapter two keeps the current story save and allows switching away from chapter one',()=>{
 const s=fresh();startQuest(s,'unwanted-favorite-01');advanceStory(s,'unwanted-favorite-01');prepareStoryProgress(s);assert.equal(s.progress['unwanted-favorite-01'].line,1);startQuest(s,q.id);assert.equal(s.progress['unwanted-favorite-01'],undefined);assert.equal(s.progress[q.id].line,0);assert.equal(s.coins,500);
});
test('stage singing stops at the mistake and both routes use the small Lantern stage',async()=>{
 const source=fs.readFileSync(new URL('../src/location-layouts.ts',import.meta.url),'utf8');const {locationLayouts}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
 for(const b of q.blocks){const layout=questSceneLayout(locationLayouts[b.location],b.setup,b.cast.length+1);assert.ok(layout.seats.length>=b.cast.length+1);if(b.location==='club'){assert.equal(b.scenery,'open-mic');assert.equal(b.seated,false);assert.ok(layout.seats.every(s=>!s.seated));}}
 const lines=q.blocks.flatMap(b=>b.lines);assert.ok(lines.some(l=>l.performers?.singer===1));assert.ok(lines.some(l=>l.performers?.player===1));const mistake=lines.find(l=>l.text==='What comes next?');assert.equal(mistake.performers,undefined);assert.equal(mistake.speaker,'singer');
 const map=JSON.parse(fs.readFileSync(new URL('../src/story-mode/map-places.json',import.meta.url)));assert.equal(map[q.id].name,'The Lantern');
});

test('stage entrance revision restarts only the affected unfinished chapter',()=>{
 const s=fresh();startQuest(s,q.id);
 Object.assign(s.progress[q.id],{revision:7,block:1,line:7});
 const other=STORY_QUESTS.find(q=>q.id==='unwanted-favorite-01');
 s.progress[other.id]={status:'active',revision:other.revision,block:0,line:2,cast:{},decisions:[]};
 const before=structuredClone(s.progress[other.id]);const money=s.coins;
 prepareStoryProgress(s);
 assert.equal(s.progress[q.id].revision,8);assert.equal(s.progress[q.id].block,0);assert.equal(s.progress[q.id].line,0);
 assert.deepEqual(s.progress[other.id],before);assert.equal(s.coins,money);
});
