import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {circles} from '../industry-circles.js';
import {industryCharacters,industryGroups} from '../industry-roster.js';
import {memberOf} from '../membership.js';
import {runtime as E} from '../../src/strategy/engine-runtime.js';
import {groupDialogue} from '../../src/strategy/dialogue-wording.mjs';
const source=JSON.parse(fs.readFileSync(new URL('./social-circles-source.json',import.meta.url)));
test('all 41 connected groups and five rap circles retain their exact spreadsheet membership',()=>{
 assert.equal(source.length,46);assert.equal(circles.filter(g=>g.sourceId).length,46);
 for(const row of source){const definition=circles.find(g=>g.sourceId===row.sourceId);assert.ok(definition,row.sourceId);const actual=industryCharacters.filter(c=>memberOf(c,definition.id)).filter(c=>c.id!=='ivan').map(c=>c.name).sort();assert.deepEqual(actual,[...row.members].sort(),row.sourceId);const group=industryGroups.find(g=>g.id===definition.id);assert.ok(memberOf(industryCharacters.find(c=>c.id===group.leader),group.id));}
});
test('overlapping circles share one character, appearance, availability and skills',()=>{
 const s=E.createGame(418,{background:'scratch',name:'Nova'});const shared=s.characters.find(c=>c.name==='Charli xcx');assert.equal(s.characters.filter(c=>c.name===shared.name).length,1);assert.ok(shared.groups.length>=4);shared.status='busy';shared.skills.push('Negotiation');for(const id of shared.groups){const member=s.characters.find(c=>E.memberOf(c,id)&&c.id===shared.id);assert.equal(member,shared);assert.equal(member.status,'busy');assert.ok(member.skills.includes('Negotiation'));}
});
test('Olivia uses the light palette and rap performers remain available for features',()=>{
 const s=E.createGame();const olivia=s.characters.find(c=>c.name==='Olivia Rodrigo');assert.equal(olivia.skinTone,0);assert.equal(olivia.bodyType,1);const drake=s.characters.find(c=>c.name==='Drake');assert.equal(drake.skinTone,1);assert.ok(E.featuredArtistOptions(s).some(c=>c.id===drake.id));
});
test('proper circle names retain their spelling in spoken dialogue and goals still reference live groups',()=>{
 const s=E.createGame();assert.equal(groupDialogue(E.group(s,'aeg')),'After Hours');assert.equal(groupDialogue(E.group(s,'students')),'the Friendship Department');for(const o of E.OBJECTIVES)for(const id of o.groups)assert.ok(E.group(s,id),o.title+' '+id);
});
