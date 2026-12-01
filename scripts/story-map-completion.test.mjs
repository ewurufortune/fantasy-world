import test from 'node:test';
import assert from 'node:assert/strict';
import {mapQuests,allStoriesComplete} from '../src/story-mode/map-availability.mjs';
import {STORY_QUESTS} from '../src/story-mode/engine.mjs';
test('completed stories clear map and produce the ending state',()=>{
 const game={progress:Object.fromEntries(STORY_QUESTS.map(q=>[q.id,{status:'completed',completions:1}]))};
 assert.equal(allStoriesComplete(game),true);assert.deepEqual(mapQuests(game),[]);
 assert.equal(mapQuests(game,true).length,STORY_QUESTS.length);
 game.progress[STORY_QUESTS[0].id]={status:'active',completions:0};
 assert.equal(allStoriesComplete(game),false);assert.deepEqual(mapQuests(game).map(q=>q.id),[STORY_QUESTS[0].id]);
});
test('an unfinished developer replay does not return a finished chapter to the normal map',()=>{
 const game={progress:Object.fromEntries(STORY_QUESTS.map(q=>[q.id,{status:'completed',completions:1}]))};
 game.progress[STORY_QUESTS[0].id].status='active';assert.deepEqual(mapQuests(game),[]);
});
