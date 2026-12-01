import test from 'node:test';
import assert from 'node:assert/strict';
import {CAREER_QUESTS} from '../src/story-mode/quests.mjs';
import {createStory,prepareStoryProgress,STORY_QUESTS,startQuest,storyLine} from '../src/story-mode/engine.mjs';
import {defaultAppearance} from '../src/character.mjs';
import {runtime as E} from '../src/strategy/engine-runtime.js';
test('the chapter count and chronology reflect the replacement story',()=>{assert.equal(CAREER_QUESTS.length,15);assert.equal(STORY_QUESTS.length,16);assert.equal(CAREER_QUESTS[0].chapter,1);assert.equal(CAREER_QUESTS[0].requires.length,0);});
test('the manager introduces the player with the appropriate family term',()=>{
 for(const [gender,word] of [['Woman','niece'],['Man','nephew'],['Nonbinary','relative']]){const s=prepareStoryProgress(createStory('Alex',defaultAppearance,E.createGame(941,{name:'Alex',background:'scratch'}),'music'));s.playerGender=gender;const q=CAREER_QUESTS[0];startQuest(s,q.id);const index=q.blocks.findIndex(b=>b.lines.some(l=>l.text.includes('{relative}')));s.progress[q.id].block=index;s.progress[q.id].line=q.blocks[index].lines.findIndex(l=>l.text.includes('{relative}'));assert.ok(storyLine(s,q.id).text.includes(word));}
});
