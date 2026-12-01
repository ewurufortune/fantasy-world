import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as T from '../classic-talent.js';
import {pathCount,pathItems,featureLive} from '../classic-path-log.js';

const xpAt=l=>100*l*(l-1);
// These are Poppywood's own places and events, so the career starts there instead of in Vice City.
const inPoppywood=s=>{S.ensureStar(s);s.star.city='poppywood';S.ensureStar(s);return s;};
const game=(seed=11,level=3)=>{
 const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});inPoppywood(s);
 s.star.xp={fame:xpAt(level),celebrity:xpAt(level),starQuality:xpAt(level)};
 return s;
};
// Sings every show it can with the first song and first backstage choice, pressing Next Week between shows.
function playSeason(s,pick=v=>v.songs[0].id){
 const eps=[];
 for(let i=0;i<6;i++){
  s.energy.current=s.energy.max;
  const v=T.stageView(s),ep=T.perform(s,pick(v),v.backstage?.choices[0].id);eps.push(ep);
  if(!s.talent.run)break;
  C.nextWeek(s);
 }
 return eps;
}

test('the talent show is switched on for Career Paths',()=>{assert.equal(featureLive('talent-show'),true);});

test('the backlot offers auditions to unknowns, and not to C-list stars or signed acts',()=>{
 const s=game(11,1);
 const card=T.talentAt(s,'backlot');
 assert.equal(card.state,'open');assert.equal(card.cta,'Audition');assert.match(card.title,/The Golden Mic · Season 9/);
 assert.equal(T.talentAt(s,'arena'),null);
 const star=game(11,5);
 assert.match(T.auditionBlocked(star),/only takes acts nobody has heard of yet, and you're C-list now/);
 assert.equal(T.talentAt(star,'backlot'),null);
});

test('every stage offers three songs, with your own song where you have one',()=>{
 const s=game();
 for(const key of ['audition','r1','r2','r3','final']){
  s.talent={season:9,openFrom:0,run:key==='audition'?null:{season:9,city:'poppywood',stage:key,due:s.week,acts:5,field:[{name:'Nova',you:true,out:false},{name:'Jada Pierce',out:false,talent:4,appeal:0,votes:0}],history:[],single:'Gold in My Hands',guest:'Adele',rival:'Jada Pierce'},history:[]};
  const v=T.stageView(s);
  assert.equal(v.songs.length,3,key);
  for(const x of v.songs){assert.doesNotMatch(x.title+x.detail,/\{\w+\}/,`${key}: ${x.title}`);}
  assert.ok(v.brief.length>=2,key);
  if(v.backstage)for(const c of v.backstage.choices)assert.doesNotMatch(c.label+c.then,/\{\w+\}/);
 }
});

test('an audition logs the moment and either reaches the live shows or ends the run',()=>{
 let through=0,cut=0;
 for(let seed=1;seed<40;seed++){
  const s=game(seed,2);s.energy.current=100;
  const ep=T.perform(s,T.stageView(s).songs[1].id);
  assert.equal(pathCount(s,'talent.audition'),1);
  assert.equal(ep.judges.length,3);
  for(const j of ep.judges){assert.ok(['yes','no'].includes(j.verdict));assert.doesNotMatch(j.line,/\{\w+\}/);}
  const yes=ep.judges.filter(j=>j.verdict==='yes').length;
  if(ep.result.kind==='through'){through++;assert.ok(yes>=2);assert.equal(s.talent.run.stage,'r1');assert.equal(s.talent.run.due,s.week+1);}
  else{cut++;assert.ok(yes<2);assert.equal(s.talent.run,null);assert.equal(pathCount(s,'talent.out'),1);assert.equal(pathItems(s,'talent.out')[0].stage,'audition');}
 }
 assert.ok(through>0&&cut>0);
});

test('a full season logs each round survived, the final, and a win or a loss',()=>{
 let wins=0,finals=0;
 for(let seed=1;seed<60;seed++){
  const s=game(seed,3),eps=playSeason(s);
  const last=eps.at(-1);
  assert.equal(s.talent.run,null);
  if(last.stage==='final'){
   finals++;assert.equal(pathCount(s,'talent.final'),1);assert.equal(pathCount(s,'talent.round'),3);
   assert.equal(last.result.board.length,3);
   if(last.result.kind==='win'){
    wins++;assert.equal(pathCount(s,'talent.win'),1);assert.equal(last.rewards.cash,T.PRIZE);
    assert.ok(s.recordLabel.offers.some(o=>o.label===last.result.label),'the winner gets a term sheet');
   }else assert.equal(pathCount(s,'talent.out'),1);
  }
  assert.equal(s.talent.season,10);
  assert.ok(T.auditionBlocked(s)||S.gradeRank(S.artistGrade(s))>T.MAX_GRADE_RANK);
 }
 assert.ok(finals>0&&wins>0,`finals ${finals}, wins ${wins}`);
});

test('missing a live show gives your place away at Next Week',()=>{
 for(let seed=1;seed<40;seed++){
  const s=game(seed,3);s.energy.current=100;
  const ep=T.perform(s,T.stageView(s).songs[1].id);
  if(ep.result.kind!=='through')continue;
  C.nextWeek(s);assert.equal(T.talentAt(s,'backlot').state,'due');
  C.nextWeek(s);
  assert.equal(s.talent.run,null);
  assert.equal(pathItems(s,'talent.out')[0].stage,'r1');
  assert.ok(s.mail.some(m=>/We gave your place away/.test(m.subject)));
  return;
 }
 assert.fail('no audition got through');
});

test('the live show has to be sung in its own city',()=>{
 for(let seed=1;seed<40;seed++){
  const s=game(seed,3);s.energy.current=100;
  if(T.perform(s,T.stageView(s).songs[0].id).result.kind!=='through')continue;
  C.nextWeek(s);s.star.city='london';S.ensureStar(s);
  assert.equal(T.talentAt(s,'backlot').state,'away');
  s.energy.current=100;
  assert.throws(()=>T.perform(s,T.stageView(s).songs[0].id,'honest'),/live from Studio 4/);
  return;
 }
});

test('the sad edit wins votes now and comes back in the semi-final briefing',()=>{
 const s=game(3,3);
 s.talent={season:9,openFrom:0,history:[],run:{season:9,city:'poppywood',stage:'r3',due:s.week,acts:5,edited:true,
  field:[{name:'Nova',you:true,out:false,votes:0}],history:[],single:'Gold in My Hands',guest:'Adele'}};
 const v=T.stageView(s);
 assert.ok(v.brief.some(b=>/PopTea/.test(b.text)));
 assert.ok(v.brief.some(b=>b.speaker==='Nova'&&/That was your edit, Gwen/.test(b.text)));
});

test('in the final\'s week the Backlot sends you to the arena, and the map and calendar show it',()=>{
 const s=game();
 s.talent={season:9,openFrom:0,history:[],run:{season:9,city:'poppywood',stage:'final',due:s.week+1,acts:3,field:[{name:'Nova',you:true,out:false},{name:'Jada Pierce',out:false,talent:4,appeal:0,votes:0}],history:[],single:'Gold in My Hands',guest:'Adele',rival:'Jada Pierce'}};
 // A week out: on the calendar, not yet on the map, and the Backlot card just says when.
 assert.equal(T.talentDate(s).week,s.week+1);assert.equal(T.talentDate(s).live,false);
 assert.equal(T.talentPin(s,'arena'),'');
 assert.equal(T.talentAt(s,'backlot').cta,null);
 // Its week: the Backlot card is a button to the arena, and the arena pin says the final is on.
 s.talent.run.due=s.week;
 const card=T.talentAt(s,'backlot'),venue=T.venueOf(s.talent.run,'final');
 assert.equal(card.state,'elsewhere');assert.equal(card.cta,`Go to ${venue}`);assert.deepEqual(card.go,{place:'arena',city:'poppywood',away:false});
 assert.match(card.line,/isn't here/);
 assert.equal(T.talentAt(s,'arena').state,'due');
 assert.match(T.talentPin(s,'arena'),/The Golden Mic: The Final tonight/);
 assert.equal(T.talentPin(s,'backlot'),'');
 // In another city, every card offers the flight and the map pin stays off.
 s.star.city='london';S.ensureStar(s);
 assert.equal(T.talentAt(s,'arena').cta,'Fly to Poppywood');assert.equal(T.talentAt(s,'arena').go.away,true);
 assert.equal(T.talentAt(s,'backlot').go.away,true);
 assert.equal(T.talentPin(s,'arena'),'');assert.equal(T.talentDate(s).away,true);
});
