import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {defaultAppearance} from '../src/character.mjs';
import {createStory,prepareStoryProgress,STORY_QUESTS} from '../src/story-mode/engine.mjs';
import {resolveStorySocial} from '../src/story-mode/social.mjs';
const state=()=>prepareStoryProgress(createStory('Fatima',defaultAppearance,E.createGame(941,{background:'scratch',name:'Fatima'}),'music'));
test('authored social inserts survive compilation and resolve real story participants',()=>{
 const s=state(),ids=new Set();
 for(const q of STORY_QUESTS)for(const block of q.blocks)for(const line of block.lines||[]){
  if(!line.social)continue;ids.add(line.social.id);
  assert.equal(line.speaker,'narrator');assert.ok(!line.reply);
  const p={cast:{player:'player',...q.cast,interest:'romance-riley'}};
  const data=resolveStorySocial(s,p,JSON.parse(JSON.stringify(line.social)));
  assert.ok(['twitter','instagram','messages'].includes(data.platform));
  for(const post of data.posts){assert.ok(post.name);assert.ok(post.handle.startsWith('@'));assert.ok(!/[{}]/.test(post.text));
   if(post.photo){assert.equal(post.photo.people.length,2);assert.ok(post.photo.people.some(c=>c.id==='player'));}
  }
 }
 assert.deepEqual([...ids].sort(),['birthday-small-circle','date-edited-post','jordyn-selfie','lantern-backlash','launch-fan-chat','lori-live','velvet-first-fan']);
});
test('the private selfie remains a draft and dating photos follow the selected partner',()=>{
 const s=state();let selfie,date;
 for(const q of STORY_QUESTS)for(const b of q.blocks)for(const l of b.lines){if(l.social?.id==='jordyn-selfie')selfie=l.social;if(l.social?.id==='date-edited-post')date=l.social;}
 assert.equal(selfie.draft,true);assert.equal(selfie.posts[0].likes,undefined);assert.equal(selfie.posts[0].comments.length,0);
 for(const id of ['romance-riley','romance-cam','romance-morgan']){const result=resolveStorySocial(s,{cast:{player:'player',interest:id}},date);assert.deepEqual(result.posts[0].photo.people.map(c=>c.id),['player',id]);assert.match(result.posts[0].text,/Fatima/);}
 assert.equal(resolveStorySocial(s,{},undefined),null);
});
