import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as P from '../classic-paths.js';
import {logPath,featureOn} from '../classic-path-log.js';

const game=(seed=5)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});S.ensureStar(s);return s;};
// Popstar's own offers and places, where they still live (Vice City switches them off, classic-vice.js).
const popstar=s=>{s.star.city='poppywood';S.ensureStar(s);return s;};
const week=s=>{s.energy.current=s.energy.max;return C.nextWeek(s);};

test('seventeen paths, every goal and scar written out and checkable',()=>{
 assert.equal(P.PATHS.length,17);
 const ids=new Set();
 for(const p of P.PATHS){
  assert.ok(!ids.has(p.id),p.id);ids.add(p.id);
  for(const k of ['name','title','tagline','story','icon','stat','look'])assert.ok(p[k],`${p.id} ${k}`);
  assert.ok(p.chapters.length>=3,`${p.id} chapters`);
  const goals=new Set();
  for(const ch of p.chapters){
   assert.ok(ch.name&&ch.line,`${p.id}/${ch.id}`);
   for(const g of ch.goals){
    assert.ok(!goals.has(g.id),`${p.id}/${g.id} repeats`);goals.add(g.id);
    assert.ok(g.name&&g.how&&g.how.endsWith('.'),`${p.id}/${g.id} wording`);
    assert.ok(typeof g.check==='function'||(typeof g.count==='function'&&g.of>0),`${p.id}/${g.id} check`);
   }
  }
  for(const sc of p.scars)assert.ok(sc.name&&sc.line&&typeof sc.check==='function',`${p.id} scar ${sc.id}`);
  assert.ok(P.ORIGINS.some(o=>o.paths.includes(p.id)),`${p.id} has a backstory`);
 }
});

test('a brand-new career has ticked nothing, and nothing throws while it plays',()=>{
 const s=game();
 assert.deepEqual(P.observePaths(s),[]);
 const q=P.helpers(s);
 for(const p of P.PATHS)for(const ch of p.chapters)for(const g of ch.goals){
  if(g.check)assert.doesNotThrow(()=>g.check(q),`${p.id}/${g.id}`);else assert.doesNotThrow(()=>g.count(q),`${p.id}/${g.id}`);
 }
 for(let i=0;i<6;i++){week(s);P.observePaths(s);}
});

test('goals tick from what the save remembers and stay ticked',()=>{
 const s=game();s.player.money=1e6;
 S.doMove(s,'home.demo','home');
 const ticked=P.observePaths(s).map(t=>`${t.path}/${t.goal}`);
 for(const k of ['soundcloud/closet','recluse/home','producer/bedroom'])assert.ok(ticked.includes(k),k);
 assert.equal(s.paths.done['soundcloud/closet'],s.week);
 delete s.star.done['loc:home.demo'];
 P.observePaths(s);
 assert.equal(s.paths.done['soundcloud/closet'],s.week,'stays ticked');
});

// The talent show (classic-talent.js) switches itself on when classic.js loads it, so its goals show from the start.
test('goals that need a mechanic show once it is switched on',()=>{
 const s=game();
 featureOn('talent-show');
 logPath(s,'talent.audition');
 const after=P.pathView(s,'talent-show').chapters[1].goals.map(g=>g.id);
 assert.ok(after.includes('audition'));
 P.observePaths(s);
 assert.ok(s.paths.done['talent-show/audition']!=null);
});

test('finishing a chapter pays its reward and queues its moment; the last chapter finishes the path',()=>{
 const s=game();s.player.money=0;
 const path=P.pathById('trap');
 // Tick every goal in the path by hand, then let the chapters settle in order.
 P.ensurePaths(s);
 for(const ch of path.chapters)for(const g of ch.goals.filter(P.goalLive))s.paths.done[`trap/${g.id}`]=0;
 const xp=s.star.xp.fame;
 P.observePaths(s);
 assert.equal(s.paths.finished.trap,s.week);
 assert.equal(s.paths.titleOf,'trap');
 assert.equal(P.titleOf(s),'Legend of the Shire');
 assert.equal(s.player.money,P.CHAPTER_CASH.slice(0,path.chapters.length).reduce((t,x)=>t+x,0));
 assert.ok(s.star.xp.fame>xp);
 const kinds=s.paths.queue.map(m=>m.kind);
 assert.deepEqual(kinds,[...Array(path.chapters.length-1).fill('chapter'),'path']);
 P.dismissMoment(s);assert.equal(s.paths.queue.length,path.chapters.length-1);
});

test('scars tick when the bad thing happens, and never block a path',()=>{
 const s=game();
 logPath(s,'notice:arrest');
 P.observePaths(s);
 assert.ok(s.paths.scars['trap/arrest']!=null);
 assert.equal(P.pathView(s,'trap').scarCount,1);
});

test('the backstory sets the starting age and the head start; Nepo baby needs a famous parent',()=>{
 const s=game(),money=s.player.money;
 assert.equal(P.pathView(s,'nepo-baby').open,false);
 assert.throws(()=>P.setFocus(s,'nepo-baby'),/highborn/);
 assert.throws(()=>P.applyOrigin(s,'famous-parent',17),/18 to 35/);
 P.applyOrigin(s,'famous-parent',24);
 assert.equal(s.player.age,24);
 assert.equal(s.player.money,money+250000);
 assert.ok(s.paths.parent?.name);
 assert.equal(P.pathView(s,'nepo-baby').open,true);
 assert.throws(()=>P.applyOrigin(s,'quiet-loner',20),/already/);
 assert.equal(s.paths.focus,'nepo-baby');
 assert.equal(P.focusNext(s).next.length,3);
});

test('the focus follows the backstory until the player picks one themselves',()=>{
 const s=game();
 P.applyOrigin(s,'the-block',20);
 assert.equal(s.paths.focus,'trap');
 P.setFocus(s,null);
 P.observePaths(s);
 assert.equal(s.paths.focus,null);
 P.setFocus(s,'mogul');
 assert.equal(s.paths.focus,'mogul');
 // An older save with a backstory and no focus picks one up on its next look.
 const old=game();P.applyOrigin(old,'garage-band',20);old.paths.focus=null;
 P.observePaths(old);
 assert.equal(old.paths.focus,'rock');
});

test('turned-down press counts towards the recluse; a label counter counts for the TikTok star',()=>{
 const s=game();
 for(let i=0;i<5;i++){s.star.offers.push({key:`k${i}`,id:'magazine-cover',tier:0,place:'backlot'});S.pass(s,`k${i}`);}
 P.observePaths(s);
 assert.ok(s.paths.done['recluse/no-press']!=null);
 assert.ok(s.paths.done['recluse/no-cover']!=null);
});

test('getting through The Golden Mic auditions needs the judges\' yes, not just singing for them',()=>{
 featureOn('talent-show');
 const s=C.createClassicGame({name:'Test'}),through=()=>{P.observePaths(s);return s.paths.done['idol/audition']!=null;};
 logPath(s,'talent.audition',{season:9});logPath(s,'talent.out',{season:9,stage:'audition'});
 assert.equal(through(),false);
 logPath(s,'talent.audition',{season:10});
 assert.equal(through(),true);
});

test('each backstory names real offers, and those offers come in more often',async()=>{
 const {VICE_OPPORTUNITIES}=await import('../classic-data/vice-city.js');
 const ids=new Set(VICE_OPPORTUNITIES.map(o=>o.id));
 for(const o of P.ORIGINS){
  assert.ok(o.offers?.length>=2,`${o.id} offers`);
  for(const id of o.offers)assert.ok(ids.has(id),`${o.id}: ${id} is a Miami opportunity`);
  assert.match(o.perk,/find you more often/,`${o.id} perk says so`);
 }
 const s=popstar(game());
 assert.equal(S.leanOf(s),null,'no backstory, no lean');
 P.applyOrigin(s,'garage-band',22);
 assert.deepEqual(Object.keys(S.leanOf(s)).sort(),['sl-challenge','sl-fight','sl-football']);
 // Same dice, same list: the backstory's offer wins more of the rolls and nothing else loses any.
 const list=[{id:'sl-collab',chance:.2},{id:'sl-fight',chance:.2}],lean=S.leanOf(s),n=1000;
 const count=(l,id)=>Array.from({length:n},(_,i)=>S.rollOpportunity(list,(i+.5)/n,1,l)?.id).filter(x=>x===id).length;
 assert.equal(count(null,'sl-fight'),200);
 assert.equal(count(lean,'sl-fight'),300);
 assert.equal(count(lean,'sl-collab'),200);
 assert.ok(S.pickOpportunity(list,.45,lean).id==='sl-fight','a sure pick leans too');
});
