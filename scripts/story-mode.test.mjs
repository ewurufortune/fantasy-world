import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {defaultAppearance,validateAppearance} from '../src/character.mjs';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {createStory,prepareStoryCast,prepareStoryProgress,STORY_QUESTS,startQuest,advanceStory,storyLine,playerPronouns,groupMembers,resolveStoryCharacter} from '../src/story-mode/engine.mjs';
import {questSceneLayout} from '../src/story-mode/scene-layout.mjs';
import {dialogueEyebrows} from '../src/dialogue-performance.mjs';
const fresh=()=>prepareStoryProgress(createStory('Fatima',defaultAppearance,E.createGame(941,{background:'scratch',name:'Fatima'}),'music'));
const quest=STORY_QUESTS[0];
const looks=JSON.parse(fs.readFileSync(new URL('../strategy/assets/circle-appearances.json',import.meta.url)));
const source=fs.readFileSync(new URL('../src/location-layouts.ts',import.meta.url),'utf8');
const {locationLayouts}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
function paths(index=0,answers=[],seen=new Set()){assert.ok(!seen.has(index));const b=quest.blocks[index];if(b.end)return [answers];const visited=new Set([...seen,index]);return b.choices?b.choices.flatMap(c=>paths(c.next,[...answers,c.id],visited)):paths(b.next,answers,visited);}
function play(s,answers){startQuest(s,quest.id);let choice=0,steps=0;while(s.progress[quest.id].status==='active'){
 assert.ok(++steps<120);const p=s.progress[quest.id],b=quest.blocks[p.block],line=storyLine(s,quest.id);assert.ok(!/[{}]/.test(line.text));assert.ok(line.text.length<=320);
 if(line.speaker==='narrator')assert.equal(line.character,undefined);else {assert.ok(line.character);assert.ok(['player',...b.cast].map(key=>resolveStoryCharacter(s,p,key)?.id).includes(line.character.id));validateAppearance(line.character.appearance||looks[line.character.portraitKey]);}
 const decision=p.line===b.lines.length-1&&b.choices?answers[choice++]:undefined;advanceStory(s,quest.id,1000,decision);s=JSON.parse(JSON.stringify(s));prepareStoryProgress(s);
 }assert.equal(choice,4);return s;}
test('the replacement chapters are playable and all opening response paths survive reloads',()=>{
 assert.deepEqual(STORY_QUESTS.map(q=>q.id),['unwanted-favorite-01','unwanted-favorite-02','celebrity-01','star-quality-01','unwanted-favorite-03','celebrity-02','star-quality-02','unwanted-favorite-04','celebrity-03','star-quality-03','fame-05','fame-06','fame-07','fame-08','fame-09','romance-01']);assert.equal(paths().length,16);
 for(const path of paths()){const s=play(fresh(),path);assert.equal(s.coins,600);assert.equal(s.xp,40);assert.match(s.progress[quest.id].outcome,/sing alone/);assert.deepEqual(s.career.completed,[quest.id]);}
});
test('replay preserves the first decisions and pays rewards only once',()=>{
 let s=play(fresh(),paths()[0]);const career=structuredClone(s.career);s=play(s,paths().at(-1));assert.equal(s.coins,600);assert.equal(s.xp,40);assert.deepEqual(s.career,career);assert.equal(s.progress[quest.id].completions,2);
});
test('old chapter progress is cleared while player, groups, cash and portraits survive',()=>{
 const s=fresh(),before=structuredClone({groups:s.groups,player:s.roster.find(c=>c.id==='player')});delete s.storyEdition;s.progress={'career-02':{status:'active',block:10},'bodak-deal':{status:'completed',completions:1}};s.career={points:{fame:600},completed:['career-01'],history:[],choices:{}};s.coins=800;s.recruitment={id:'models'};
 prepareStoryProgress(s);assert.deepEqual(s.progress,{});assert.deepEqual(s.career.completed,[]);assert.equal(s.career.points.fame,0);assert.equal(s.coins,800);assert.equal(s.recruitment,undefined);assert.deepEqual(s.groups,before.groups);assert.deepEqual(s.roster.find(c=>c.id==='player').appearance,before.player.appearance);
 startQuest(s,quest.id);advanceStory(s,quest.id);prepareStoryProgress(s);assert.equal(s.progress[quest.id].line,1);
});
test('rival circle and existing singer are present without recruitment or duplicate identities',()=>{
 const s=fresh();const count=s.roster.length;prepareStoryCast(s);prepareStoryCast(s);assert.equal(s.roster.length,count);assert.equal(s.rivalGroupId,'closeFriends');assert.equal(groupMembers(s,s.rivalGroupId).length,4);assert.ok(groupMembers(s,'bardiFriends').some(c=>c.id==='story-bodak'));assert.equal(s.recruitedGroups,undefined);assert.equal(quest.slots.length,0);assert.equal(s.roster.find(c=>c.id===s.mentorId).name,'Martin Vale');
});
test('every scene has seats, visible speakers and furniture drawn in front of legs',()=>{
 const map=JSON.parse(fs.readFileSync(new URL('../src/story-mode/map-places.json',import.meta.url)));assert.ok(map[quest.id]);
 for(const b of quest.blocks){const layout=questSceneLayout(locationLayouts[b.location],b.setup,b.cast.length+1);assert.ok(layout.seats.length>=b.cast.length+1);for(const seat of layout.seats.slice(0,b.cast.length+1)){assert.ok(layout.order.includes('@'+seat.cast));if(b.location==='livingroom'||b.location==='rooftop'){assert.ok(seat.seated);assert.ok(layout.order.indexOf('Coffee table')>layout.order.indexOf('@'+seat.cast));assert.ok(layout.order.indexOf(b.location==='livingroom'?'Sofa':'Lounge sofa')<layout.order.indexOf('@'+seat.cast));}}if(b.location==='livingroom')assert.equal(b.roomTier,2);}
});
test('context uses narration and explicit emphasis, while emotions drive eyebrows',()=>{
 const lines=quest.blocks.flatMap(b=>b.lines);assert.ok(lines.some(l=>l.speaker==='narrator'));assert.ok(lines.some(l=>/\*\*.*\*\*/.test(l.text)));assert.ok(lines.some(l=>l.emotion==='angry'));assert.ok(lines.some(l=>l.emotion==='hurt'));assert.equal(dialogueEyebrows(1,true,undefined,1,'angry'),3);assert.equal(dialogueEyebrows(1,true,undefined,1,'hurt'),2);
});

test('chapter gestures remain available while seated and quiet listeners do not restart each line',async()=>{
 const {scriptedActorAction}=await import('../src/dialogue-performance.mjs');
 const {postureAction}=await import('../src/seated-actions.mjs');
 const {actions}=await import('../src/character.mjs');
 for(const b of quest.blocks)for(const line of b.lines){
  for(const action of [line.action,...Object.values(line.reactions||{})]){assert.ok(actions[action]);assert.equal(postureAction(action,'seated'),action);}
  for(const key of Object.keys(line.reactions||{}))assert.ok(['player',...b.cast].includes(key));
 }
 const script={talking:true,action:11,sequence:100};
 assert.deepEqual(scriptedActorAction('maya','maya',script),{id:11,sequence:100});
 assert.deepEqual(scriptedActorAction('report-0','maya',script),{id:1,sequence:0});
 assert.deepEqual(scriptedActorAction('report-0','maya',{...script,sequence:101}),{id:1,sequence:0});
 assert.deepEqual(scriptedActorAction('maya','maya',{...script,talking:false}),{id:1,sequence:0});
 assert.deepEqual(scriptedActorAction('report-0','maya',{...script,talking:false,reactions:{'report-0':10}}),{id:10,sequence:100});
});


test('opening references the chosen player gender and retains the stronger reactions',()=>{
 for(const [gender,object,subject,possessive,owned,contracted] of [
  ['Woman','her','she','her','hers','She’s'],['Man','him','he','his','his','He’s'],['Non-binary','them','they','their','theirs','They’ve'],
 ]){
  const s=fresh();s.playerGender=gender;startQuest(s,quest.id);
  assert.equal(playerPronouns(s).playerSubject,subject);
  assert.equal(playerPronouns(s).playerPossessive,possessive);
  assert.equal(playerPronouns(s).playerPossessivePronoun,owned);
  for(const [block,b] of quest.blocks.entries())for(const [line,l] of b.lines.entries())if(l.text.includes('Don’t scare')){
   Object.assign(s.progress[quest.id],{block,line});
   assert.equal(storyLine(s,quest.id).text,`Don’t scare ${object} off, **Normani**. ${contracted} only just arrived.`);
  }
 }
 const lines=quest.blocks.flatMap(b=>b.lines);
 assert.ok(lines.some(l=>l.text.startsWith('What?! I was supposed to sing with her tonight!')&&l.action===11));
 assert.ok(lines.some(l=>l.text==='Hell no, I’m not turning her down to make you happy!'));
});
