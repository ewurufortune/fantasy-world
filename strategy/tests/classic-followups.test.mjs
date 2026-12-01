import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import {FOLLOWUPS} from '../classic-data/followups.js';
import {STAR} from '../classic-data/star.js';
import {CITY_OPPORTUNITIES} from '../classic-cities.js';
import {LOVE} from '../classic-data/love.js';
import {WINDFALL_OPPS} from '../classic-data/windfalls.js';

const game=(seed=7)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=1e7;S.ensureStar(s);return s;};
const booked=(s,extra={})=>({key:900,id:'festival-slot',tier:0,from:'',place:'arena',booked:true,bookedOn:s.week,on:s.week+3,day:5,expires:s.week+4,...extra});

test('every opportunity has its own follow-up words',()=>{
 for(const o of [...STAR.opportunities,...CITY_OPPORTUNITIES,...LOVE.opportunities,...WINDFALL_OPPS]){
  const f=FOLLOWUPS[o.id];assert.ok(f,o.id);
  assert.ok(f.thing&&f.mid&&f.soon,o.id);
 }
});

test('follow-ups start the week after you said yes and come every week until the night',()=>{
 const s=game(),plan=o=>S.followupPlan(o).map(p=>[p.kind,p.week-s.week]);
 assert.deepEqual(S.followupPlan(booked(s,{on:s.week})),[]);
 assert.deepEqual(plan(booked(s,{on:s.week+1})),[['soon',1]]);
 assert.deepEqual(plan(booked(s,{on:s.week+2})),[['thanks',1],['soon',2]]);
 assert.deepEqual(plan(booked(s)),[['thanks',1],['mid',2],['soon',3]]);
 assert.deepEqual(plan(booked(s,{on:s.week+5,expires:s.week+6})),[['thanks',1],['mid',2],['mid2',3],['mid3',4],['soon',5]]);
 assert.deepEqual(S.followupPlan(booked(s,{booked:false})),[]);
 assert.deepEqual(S.followupPlan(booked(s,{story:true})),[]);
 assert.deepEqual(S.followupPlan(booked(s,{bookedOn:undefined})),[]);
});

test('weekly check-ins count down truthfully and keep the opportunity\'s own words',()=>{
 const s=game(),o=booked(s,{on:s.week+4,expires:s.week+5});
 const mid=S.followupLines(s,o,'mid').lines.join(' ');
 assert.ok(mid.includes(FOLLOWUPS['festival-slot'].mid),mid);
 assert.match(S.followupLines(s,o,'mid2').lines[0],/next week|a week/i);
 // Two weeks out: their own line rides on the thank-you, since there's no week between.
 assert.ok(S.followupLines(s,booked(s,{on:s.week+2}),'thanks').lines.join(' ').includes(FOLLOWUPS['festival-slot'].mid));
 assert.ok(!S.followupLines(s,o,'thanks').lines.join(' ').includes(FOLLOWUPS['festival-slot'].mid));
});

test('follow-ups name the real thing, the week and the place, and offer one warm reply',()=>{
 const s=game(),o=booked(s);
 const thanks=S.followupLines(s,o,'thanks'),soon=S.followupLines(s,o,'soon');
 assert.ok(thanks.lines.join(' ').includes('your set'),thanks.lines.join(' '));
 assert.match(soon.lines.join(' '),/this week/);
 for(const f of [thanks,soon,S.followupLines(s,o,'mid')]){
  assert.equal(f.replies.length,1);
  for(const r of f.replies)assert.doesNotMatch(r,/cancel|can't make|back out|no\b/i,r);
 }
 // A friend's date reads like a friend, not a booker.
 const kylie=STAR.celebrities.find(c=>c.name==='Kylie Jenner');
 const date={...o,id:'date-dance',place:'club',who:{id:kylie.id,name:kylie.name}};
 assert.match(S.followupLines(s,date,'soon').lines.join(' '),/^Still on for this week\?/);
});

test('saying yes three weeks ahead brings a thank-you next week, a check-in, and a word the week of, without touching the dice',()=>{
 const s=game(3);
 s.star.offers.push({key:901,id:'magazine-cover',tier:0,from:'',place:'backlot',medium:'call',on:s.week+3,day:4,expires:s.week+4});
 S.book(s,901);
 const o=s.star.offers.find(x=>x.key===901);assert.equal(o.bookedOn,s.week);
 const seen=[];
 for(let i=0;i<3;i++){const r=C.nextWeek(s);for(const n of r.star?.nudges||[])if(n.key===901)seen.push([n.nudge,n.medium]);}
 assert.deepEqual(seen,[['thanks','call'],['mid','call'],['soon','call']]);
 const live=s.star.offers.find(x=>x.key===901);assert.ok(live.booked);
 // Answering warmly or not at all changes nothing but the note that you answered.
 const before=JSON.stringify({...live,nudges:undefined}),rng=s.rng;
 S.answerFollowup(s,901,'soon',"I'll be there.");S.answerFollowup(s,901,'thanks',null);
 assert.equal(JSON.stringify({...live,nudges:undefined}),before);assert.equal(s.rng,rng);
 assert.equal(live.nudges.find(n=>n.kind==='soon').replied,"I'll be there.");
});

test('a DM follow-up lands in the same thread, and shows as unread until opened',()=>{
 const s=game(4);s.instagram={username:'nova'};
 s.star.offers.push({key:902,id:'brand-endorsement',tier:0,from:'',place:'backlot',medium:'instagram',on:s.week+3,day:2,expires:s.week+4,dmRead:true});
 S.book(s,902);
 assert.equal(S.dmThreads(s,'instagram').some(t=>t.key===902),false);
 C.nextWeek(s);
 assert.ok(S.dmThreads(s,'instagram').some(t=>t.key===902));
 assert.equal(S.dmUnread(s,'instagram'),S.dmThreads(s,'instagram').filter(t=>t.booked?t.nudges.some(n=>!n.read):!t.dmRead).length);
 assert.ok(S.dmUnread(s,'instagram')>=1);
});

test('follow-ups only say this week, next week or in N weeks, never a weekday',()=>{
 const DAY=/\b(mon|tues|wednes|thurs|fri|satur|sun)day\b|\b(tonight|tomorrow)\b/i;
 for(const [id,f] of Object.entries(FOLLOWUPS))for(const k of ['thing','mid','soon'])assert.doesNotMatch(f[k],DAY,`${id}.${k}: ${f[k]}`);
 const s=game(11);
 for(const o of [...STAR.opportunities,...CITY_OPPORTUNITIES,...LOVE.opportunities,...WINDFALL_OPPS]){
  for(const day of [0,2,5,6])for(const ahead of [1,2,3,5]){
   const offer=booked(s,{id:o.id,day,on:s.week+ahead,expires:s.week+ahead+1});
   for(const p of S.followupPlan(offer)){
    const f=S.followupLines(s,offer,p.kind);
    for(const t of [...f.lines,...f.replies])assert.doesNotMatch(t,DAY,`${o.id} ${p.kind}: ${t}`);
   }
  }
 }
 // The week-of line and the fallback check-ins say it relative to now.
 const o=booked(s,{id:'not-a-real-opportunity',on:s.week+5,expires:s.week+6});
 assert.match(S.followupLines(s,o,'mid2').lines.join(' '),/in 2 weeks/);
 assert.match(S.followupLines(s,o,'mid3').lines.join(' '),/next week/);
 assert.match(S.followupLines(s,o,'soon').lines.join(' '),/this week/);
});
