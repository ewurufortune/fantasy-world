import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chapter,openingProgress,openingMission,openingAccess,availableStoryMissions,advanceOpening,chooseOpening,startStoryChapter,startAvailableStoryMission} from '../src/opening-chapter.mjs';
import network from '../src/story-network.json' with {type:'json'};
import {actions} from '../src/character.mjs';
const base=()=>({energy:100,cash:1200,storyCompleted:[],boosts:[],relationships:{},bookingPasses:[],writtenSongs:[]});
function finish(career,index){
 let c=startStoryChapter(career,index);const mission=chapter.missions[index];let guard=0;
 while(openingMission(c)){
  assert.ok(++guard<30,'mission should finish without an automatic next mission');
  const p=openingProgress(c),b=mission.beats[p.beat];
  if(b.options)c=chooseOpening(c,p,b.options[0].id);
  c=advanceOpening(c,p,b.kind==='action');
 }
 return c;
}
test('twenty concise missions have valid cast, gestures, edges, and three travel stages',()=>{
 assert.equal(chapter.missions.length,20);
 assert.equal(new Set(chapter.missions.map(m=>m.id)).size,20);
 for(const m of chapter.missions){
  assert.ok(m.beats.length<=12,m.id);
  assert.ok(m.edge.length>35);
  assert.equal(m.beats.at(-1).kind,'dialogue');
  const locations=[];let tasks=0;
  for(const b of m.beats){
   const location=b.location??m.location;
   if(locations.at(-1)!==location)locations.push(location);
   assert.ok(network.characters.some(c=>c.id===(b.npc??m.npc)));
   assert.ok(actions[b.action],`${m.id}: missing gesture`);
   if(b.kind==='action'){tasks++;assert.ok(b.outcome.length>35);assert.ok(b.seconds>0);}
   if(b.kind==='dialogue')assert.ok(b.text.length<260,`${m.id}: dialogue too long`);
  }
  assert.equal(tasks,1);
  assert.equal(locations.length,3,m.id);
  assert.equal(locations[0],locations[2]);assert.notEqual(locations[0],locations[1]);
  assert.ok(new Set(m.beats.filter(b=>b.kind==='dialogue').map(b=>b.action)).size>=3);
 }
});
test('introduction unlocks three contacts; completing one path does not advance another',()=>{
 assert.deepEqual(availableStoryMissions(base()).map(m=>m.id),['answers']);
 const c=finish(base(),0);
 assert.equal(openingMission(c),undefined);
 assert.deepEqual(availableStoryMissions(c).map(m=>m.lead),['adrian','gabe','camille']);
 assert.equal(openingAccess(c).office,true);assert.equal(openingAccess(c).backstage,true);assert.equal(openingAccess(c).cafe,true);
 const after=finish(c,1);
 assert.deepEqual(availableStoryMissions(after).map(m=>m.id),['crew-choice','gabe-intro','camille-intro']);
});
test('all six path orders lead to the finale only after three movements succeed',()=>{
 const orders=[['booking','identity','publicity'],['booking','publicity','identity'],['identity','booking','publicity'],['identity','publicity','booking'],['publicity','booking','identity'],['publicity','identity','booking']];
 for(const order of orders){
  let c=finish(base(),0);
  for(const branch of order){
   for(let step=0;step<6;step++){
    assert.ok(!availableStoryMissions(c).some(m=>m.id==='finale'));
    const next=availableStoryMissions(c).find(m=>m.branch===branch);assert.ok(next);
    c=finish(c,next.index);
   }
  }
  assert.equal(c.storyCompleted.length,19);
  assert.deepEqual(availableStoryMissions(c).map(m=>m.id),['finale']);
  c=finish(c,19);
  assert.equal(c.storyCompleted.length,20);assert.equal(c.energy,40);
  assert.deepEqual(availableStoryMissions(c),[]);assert.equal(openingMission(c),undefined);
 }
});
test('every active beat resolves the correct destination and speaker',()=>{
 for(let mi=0;mi<chapter.missions.length;mi++){
  const m=chapter.missions[mi];
  for(let bi=0;bi<m.beats.length;bi++){
   const b=m.beats[bi],c={...base(),opening:{mission:mi,beat:bi,version:chapter.version}};
   const resolved=openingMission(c);
   assert.equal(resolved.location,b.location??m.location);assert.equal(resolved.npc,b.npc??m.npc);
   assert.equal(openingAccess(c)[resolved.location],true);
  }
 }
});
test('actions require completion and energy; duplicate and stale advances do nothing',()=>{
 for(let mi=0;mi<chapter.missions.length;mi++){
  const m=chapter.missions[mi],bi=m.beats.findIndex(b=>b.kind==='action');
  const c={...base(),opening:{mission:mi,beat:bi,version:chapter.version}};
  assert.equal(advanceOpening(c,c.opening),c);
  const empty={...c,energy:0};assert.equal(advanceOpening(empty,empty.opening,true),empty);
  const next=advanceOpening(c,c.opening,true);assert.equal(next.energy,97);
  assert.equal(advanceOpening(next,c.opening,true),next);
  assert.equal(advanceOpening(c,{...c.opening,version:2},true),c);
  assert.equal(next.storyCompleted.length,0,'task is not completion until the player reports back');
 }
});
test('only the report completes a mission; replay cannot duplicate completion or booking passes',()=>{
 const mi=chapter.missions.findIndex(m=>m.id==='the-show');
 let c=finish(base(),mi);assert.deepEqual(c.storyCompleted,['the-show']);assert.equal(c.bookingPasses.length,1);
 c=finish(c,mi);assert.deepEqual(c.storyCompleted,['the-show']);assert.equal(c.bookingPasses.length,1);
});
test('choices cannot be skipped and rewards are granted once across replay',()=>{
 for(let mi=0;mi<chapter.missions.length;mi++)for(let bi=0;bi<chapter.missions[mi].beats.length;bi++){
  const b=chapter.missions[mi].beats[bi];if(!b.options)continue;
  for(const o of b.options){
   const c={...base(),opening:{mission:mi,beat:bi,version:chapter.version}};
   assert.equal(advanceOpening(c,c.opening),c);
   assert.equal(chooseOpening(c,c.opening,'invalid'),c);
   const next=chooseOpening(c,c.opening,o.id);
   assert.equal(chooseOpening(next,c.opening,o.id),next);
   assert.equal(chooseOpening(next,c.opening,b.options.find(v=>v.id!==o.id).id),next);
   if(o.reward.kind==='relationship')assert.equal(next.relationships[o.reward.characterId],10);
   else {assert.equal(next.boosts.length,1);assert.equal(next.boosts[0].people,500);}
   const replay={...startStoryChapter(next,mi),opening:next.opening};
   assert.equal(chooseOpening(replay,replay.opening,o.id),replay);
  }
 }
});
test('normal selection enforces prerequisites; explicit chapter jump preserves career without fake progress',()=>{
 const c=base();assert.equal(startAvailableStoryMission(c,19),c);
 const jump=startStoryChapter(c,19);
 assert.equal(jump.opening.mission,19);assert.equal(jump.cash,c.cash);assert.equal(jump.energy,c.energy);
 assert.equal(jump.storyCompleted,c.storyCompleted);assert.equal(jump.bookingPasses.length,0);
 assert.equal(startStoryChapter(c,-1),c);assert.equal(startStoryChapter(c,20),c);
});
test('old campaign progress migrates to the introduction without erasing career rewards',()=>{
 const c={...base(),opening:{mission:5,beat:20,version:2}};
 assert.equal(openingProgress(c).mission,0);assert.equal(c.cash,1200);
 assert.equal(openingProgress({...c,opening:{mission:1,beat:500,version:3}}).beat,0);
});
test('Camille introduces herself, recalls the sister clearly, and offers a concrete first task',()=>{
 const m=chapter.missions.find(m=>m.id==='camille-intro');
 assert.match(m.beats[0].text,/Camille/);
 assert.match(m.beats[1].text,/sister.*Zaréa/);assert.match(m.beats[1].text,/blackmail/);
 assert.match(m.beats[2].text,/don’t know/);
 assert.match(m.beats.find(b=>b.kind==='action').label,/interview/);
 assert.ok(!JSON.stringify(chapter).includes('approved event record'));
});
import {standingSceneDrawOrder} from '../src/studio-movement.mjs';
import {dialogueFacing,dialogueEyebrows} from '../src/dialogue-performance.mjs';
import {reachRank} from '../src/reach.mjs';
test('standing props and actors retain floor-depth ordering',()=>{
 const order=['@maya','@jordan','rear equipment','front cases'];
 const props=[{name:'rear equipment',y:500,height:250},{name:'front cases',y:900,height:170}];
 const seats=[{cast:'maya',y:160,size:.7,seated:false},{cast:'jordan',y:110,size:.7,seated:false}];
 assert.deepEqual(standingSceneDrawOrder(order,props,seats),['rear equipment','@jordan','@maya','front cases']);
});
test('listeners face speakers and expression overrides stay on the speaker',()=>{
 const seats=[{cast:'maya',x:100,size:1,seated:true},{cast:'jordan',x:400,size:1,seated:true},{cast:'guest',x:700,size:1,seated:true}];
 assert.deepEqual(dialogueFacing(seats,'jordan','guest').map(s=>s.flip),[false,false,true]);
 assert.equal(dialogueEyebrows(2,true,3),3);assert.equal(dialogueEyebrows(2,false,3),2);
});
test('reach ranks distinguish visibility from power',()=>{
 assert.equal(reachRank(150000000),'S');assert.equal(reachRank(10000000),'A');assert.equal(reachRank(1000000),'B');assert.equal(reachRank(50000),'C');assert.equal(reachRank(5000),'D');assert.equal(reachRank(4999),'E');
});
