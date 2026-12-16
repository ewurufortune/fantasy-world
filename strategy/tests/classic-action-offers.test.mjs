import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';

// Streamer Life: how often doing something on the map brings an opportunity right then (in person or a walk-up),
// without turning every stop into a queue of people.
const game=seed=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});S.ensureStar(s);return s;};
const open=s=>S.placesHere(s).flatMap(p=>S.placeMoves(s,p.id).map(m=>({...m,at:p.id})));
const usable=s=>open(s).filter(x=>!x.locked&&!x.wait&&!x.needs&&s.player.money>=(x.cost||0));

function play(seeds=60,weeks=10){
 let n=0,now=0,perWeekMax=0;const ids=new Set();
 for(let seed=1;seed<=seeds;seed++){
  const s=game(seed);
  for(let w=0;w<weeks;w++){
   let week=0;
   for(let i=0;i<5;i++){
    const list=usable(s);if(!list.length)break;
    const m=list[(seed*7+w*3+i)%list.length];
    s.energy.current=999;
    const r=S.doMove(s,m.id,m.at);n++;
    const got=[r.offer,r.watched].filter(Boolean);
    if(got.length){now++;week+=got.length;got.forEach(o=>ids.add(o.id));}
   }
   perWeekMax=Math.max(perWeekMax,week);
   s.energy.current=999;C.nextWeek(s);
  }
 }
 return {rate:now/n,perWeekMax,kinds:ids.size};
}

test('more than half of Miami actions bring someone with an opportunity right then, within the weekly cap',()=>{
 const {rate,perWeekMax,kinds}=play();
 assert.ok(rate>=.45,`immediate opportunities after ${Math.round(rate*100)}% of actions`);
 // With bannermen gone every deed is open from the start, which nudges the rate up a little (71% on this seed).
 assert.ok(rate<=.75,`not every stop: ${Math.round(rate*100)}%`);
 assert.ok(perWeekMax<=S.VICE_IN_PERSON_PER_WEEK,`at most ${S.VICE_IN_PERSON_PER_WEEK} in person a week, saw ${perWeekMax}`);
 assert.ok(kinds>=12,`a spread of opportunities, saw ${kinds} kinds`);
});

test('past the weekly cap, an action\'s opportunity calls at Next Week instead of coming over',()=>{
 const s=game(3);s.star.inPersonWeek={week:s.week,n:S.VICE_IN_PERSON_PER_WEEK};
 let faces=0,calls=0;
 for(let i=0;i<40;i++){
  const list=usable(s);if(!list.length){s.energy.current=999;C.nextWeek(s);s.star.inPersonWeek={week:s.week,n:S.VICE_IN_PERSON_PER_WEEK};continue;}
  s.energy.current=999;
  const r=S.doMove(s,list[i%list.length].id,list[i%list.length].at);
  if(r.offer||r.watched)faces++;if(r.called)calls++;
 }
 assert.equal(faces,0,'nobody comes over once the week is full');
 assert.ok(calls>0,'the work still comes, as calls');
});

test('an action leans away from opportunities already on your list',()=>{
 const s=game(4);
 const list=[{id:'sl-collab',chance:.1},{id:'sl-brand',chance:.1}];
 s.star.offers.push({key:999,id:'sl-collab',tier:0,expires:s.week+2});
 assert.deepEqual(S.freshOpportunities(s,list).map(o=>o.id),['sl-brand']);
 s.star.pending.push({key:1000,id:'sl-brand',tier:0});
 assert.deepEqual(S.freshOpportunities(s,list).map(o=>o.id),['sl-collab','sl-brand'],'all of them when every one is already there');
});

test('most opportunities in Miami come in person right after an action, not as calls or DMs',()=>{
 let face=0,later=0;
 for(let seed=1;seed<=40;seed++){
  const s=game(seed),seen=new Set();
  const count=()=>{for(const o of [...s.star.offers,...s.star.pending]){if(o.story||seen.has(o.key))continue;seen.add(o.key);if(o.inPerson&&String(o.from).startsWith('loc:'))face++;else later++;}};
  for(let w=0;w<10;w++){
   for(let i=0;i<4;i++){const list=usable(s);if(!list.length)break;const m=list[(seed*5+w*3+i)%list.length];s.energy.current=999;S.doMove(s,m.id,m.at);count();}
   s.energy.current=999;C.nextWeek(s);count();
  }
 }
 const share=face/(face+later);
 assert.ok(share>=.55,`${Math.round(share*100)}% in person after an action`);
});
