import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as K from '../classic-career.js';
import * as A from '../classic-apps.js';
import * as PF from '../classic-pitchfork.js';
import * as RD from '../classic-review-dates.js';
import * as RV from '../classic-review-reveals.js';
import {takeUnseen} from '../classic-spotlight.js';

const game=()=>C.createClassicGame({name:'Nova',seed:11,startDate:'2026-01-05T12:00:00Z'});
const album=(s,name='Debut',n=3)=>{const ids=[];for(let i=0;i<n;i++){s.energy.current=100;ids.push(C.createTrack(s,`${name} ${i}`).id);}s.energy.current=100;const a=C.createAlbum(s,name,ids);C.releaseAlbum(s,a.id);return a;};
const week=s=>{s.energy.current=100;return C.nextWeek(s);};

test('Pitchfork runs a week or two after release; the Metascore lands within one to three weeks',()=>{
 const pf={},mc={};
 for(let i=0;i<400;i++){
  const d=RD.reviewDelays({id:`p${i}`,criticCount:i%2?30:6});
  pf[d.pitchfork]=(pf[d.pitchfork]||0)+1;mc[d.metacritic]=(mc[d.metacritic]||0)+1;
  assert.ok(d.pitchfork>=1&&d.pitchfork<=2);assert.ok(d.metacritic>=1&&d.metacritic<=3);
 }
 assert.ok(pf[1]>pf[2],'most Pitchfork reviews run a week after release');
 assert.ok(pf[2]>0&&mc[1]>0&&mc[2]>0&&mc[3]>0,'there is some randomness');
 // A big panel reaches Metacritic's minimum sooner than a handful of critics.
 const avg=count=>Array.from({length:300},(_,i)=>RD.reviewDelays({id:`q${i}`,criticCount:count}).metacritic).reduce((a,b)=>a+b,0)/300;
 assert.ok(avg(35)<avg(5));
 // The same album always gets the same dates, and a deluxe gets no new Metascore.
 assert.deepEqual(RD.reviewDelays({id:'x',criticCount:9}),RD.reviewDelays({id:'x',criticCount:9}));
 assert.equal(RD.reviewDelays({id:'x',deluxeOf:'p1'}).metacritic,null);
});

test('an album shows as awaiting reviews on both sites until its dates pass',()=>{
 const s=game(),a=album(s),due=a.reviewsDue;
 assert.ok(due&&due.pitchfork>s.week&&due.metacritic>s.week,'nothing is out on release day');
 assert.ok(a.criticScore>0,'the score is decided on release day, just not published');
 const mine=()=>A.metacritic(s).myAlbums.find(r=>r.id===a.id);
 assert.equal(mine().critic,0);assert.equal(mine().pending,true);assert.equal(mine().verdict,'Awaiting reviews');
 assert.equal(A.releaseDetail(s,a.id).reviews.length,0);
 assert.equal(PF.reviewOf(s,a.id),null);
 assert.equal(PF.home(s).awaiting.length,1);
 assert.equal(RV.dueReviewReveals(s).length,0);
 assert.equal(RV.metacriticReveal(s,a.id),null);assert.equal(RV.pitchforkReveal(s,a.id),null);
 while(s.week<Math.max(due.pitchfork,due.metacritic)){
  week(s);
  assert.equal(!!PF.reviewOf(s,a.id),s.week>=due.pitchfork);
  assert.equal(mine().critic>0,s.week>=due.metacritic);
 }
 assert.equal(mine().critic,a.criticScore);
 assert.ok(A.releaseDetail(s,a.id).reviews.length>0);
 assert.equal(PF.home(s).awaiting.length,0);
});

test('singles keep their track reviews on release day; older releases with no dates count as reviewed',()=>{
 const s=game(),t=C.createTrack(s,'Single');C.releaseTrack(s,t.id);
 assert.equal(t.reviewsDue,undefined);assert.ok(RD.reviewOut(s,t,'metacritic'));
 assert.ok(A.metacritic(s).mySongs.find(r=>r.id===t.id).critic>0);
 assert.ok(RD.reviewOut(s,{type:'Album'},'pitchfork'));
});

test('a deluxe edition is reviewed by Pitchfork as a reissue and keeps the album Metascore',()=>{
 const s=game(),a=album(s);
 for(let i=0;i<4;i++)week(s);
 const extra=(s.energy.current=100,C.createTrack(s,'Bonus'));
 const d=K.releaseDeluxe(s,a.id,{trackIds:[extra.id]});
 assert.equal(d.reviewsDue.metacritic,null);assert.ok(d.reviewsDue.pitchfork>s.week);
 assert.ok(RD.reviewOut(s,d,'metacritic'));
 while(s.week<d.reviewsDue.pitchfork)week(s);
 const due=RV.dueReviewReveals(s).filter(r=>r.id===d.id);
 assert.deepEqual(due.map(r=>r.site),['pitchfork']);
 const r=RV.pitchforkReveal(s,d.id);
 assert.equal(r.reissue,true);assert.equal(r.bnm,false);
});

test('reveals that land in the same week stack in order and each plays once',()=>{
 const s=game(),a=album(s);
 // Force everything into one week: release day, Pitchfork and the Metascore all land on the first Next Week.
 a.reviewsDue={pitchfork:s.week+1,metacritic:s.week+1};
 week(s);
 const moments=()=>[{key:`release-${a.id}`,view:{kind:'releaseDay',id:a.id}},...RV.dueReviewReveals(s).map(r=>({key:r.key,view:{kind:r.site,id:r.id}}))];
 const data=v=>v.kind==='metacritic'?RV.metacriticReveal(s,v.id):v.kind==='pitchfork'?RV.pitchforkReveal(s,v.id):true;
 const first=takeUnseen(s,moments(),data);
 assert.deepEqual(first.map(v=>v.kind),['releaseDay','pitchfork','metacritic']);
 // The reveal data is complete.
 const mc=RV.metacriticReveal(s,a.id),pf=RV.pitchforkReveal(s,a.id);
 assert.equal(mc.score,a.criticScore);assert.ok(mc.quotes.length>=1&&mc.quotes.every(q=>q.quote&&q.outlet));
 assert.equal(new Set(mc.quotes.map(q=>q.outlet)).size,mc.quotes.length);
 assert.equal(pf.score,PF.score(a));assert.ok(pf.dek&&pf.pull);
 assert.equal(mc.first,true);
 // Played once: the next weeks don't replay them, even though the reviews stay out.
 assert.deepEqual(takeUnseen(s,moments(),data),[]);
 week(s);
 assert.deepEqual(takeUnseen(s,moments(),data),[]);
 // A duplicate key in one week's list plays once too.
 assert.equal(takeUnseen(s,[{key:'k',view:{kind:'x'}},{key:'k',view:{kind:'x'}}]).length,1);
});

test('reveals for two albums landing together play Pitchfork first, then the Metascores',()=>{
 const s=game(),a=album(s,'One'),b=album(s,'Two');
 a.reviewsDue=b.reviewsDue={pitchfork:s.week+1,metacritic:s.week+1};b.reviewsDue={...b.reviewsDue};
 week(s);
 assert.deepEqual(RV.dueReviewReveals(s).map(r=>r.site),['pitchfork','pitchfork','metacritic','metacritic']);
});
