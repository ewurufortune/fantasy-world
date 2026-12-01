import test from 'node:test';
import assert from 'node:assert/strict';
import {firstReleaseQuest} from '../src/quests.mjs';
test('quest tracks a home visit, completed recording and completed release separately',()=>{
 const career={music:[]};
 assert.equal(firstReleaseQuest(career).completed,0);
 assert.equal(firstReleaseQuest({...career,questVisits:['recording']}).completed,0);
 const home={...career,questVisits:['bedroom']};
 assert.equal(firstReleaseQuest(home).next.id,'record-song');
 // Opening/cancelling a recording does not add a song, so it cannot complete this step.
 assert.equal(firstReleaseQuest(home).completed,1);
 const recorded={...home,music:[{kind:'song',released:false}]};
 assert.equal(firstReleaseQuest(recorded).completed,2);
 assert.equal(firstReleaseQuest(recorded).next.id,'release-song');
 const released={...recorded,music:[{kind:'song',released:true}]};
 assert.equal(firstReleaseQuest(released).completed,3);
 assert.equal(firstReleaseQuest(released).next,undefined);
});
test('existing music is recognized without requiring players to redo the introduction',()=>{
 assert.equal(firstReleaseQuest({music:[{kind:'song',released:true}]}).completed,3);
 assert.equal(firstReleaseQuest({music:[{kind:'album',released:true}]}).completed,0);
});
