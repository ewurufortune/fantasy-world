import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as P from '../classic-producing.js';
import * as M from '../classic-imprint.js';
import * as ST from '../classic-star.js';
import {pathCount,pathItems,featureLive} from '../classic-path-log.js';
import {setPremiumAccess} from '../classic-premium.js';

// Founding your own label is Premium; these tests are about running one.
setPremiumAccess(true);

const game=()=>{const s=C.createClassicGame({name:'Nova Reyes',seed:9,startDate:'2026-01-05T12:00:00Z'});ST.ensureStar(s);return s;};
const full=s=>{s.energy.current=100;};

test('producing and own-label switch their Career Path goals on',()=>{
 assert.ok(featureLive('producing'));assert.ok(featureLive('own-label'));
});

test('a new producer is asked by D-list artists, with a specific brief, a fee and points',()=>{
 const s=game();P.refreshBriefs(s,{sure:true});
 const v=P.producingView(s);
 assert.ok(v.briefs.length>=1&&v.briefs.length<=P.BRIEFS_MAX);
 for(const b of v.briefs){
  assert.equal(b.grade,'D');
  assert.ok(b.line.startsWith(b.artist),'the brief names the artist');
  assert.doesNotMatch(b.line,/\{|\}/,'every placeholder is filled');
  assert.equal(b.points,P.POINTS[b.kind]);
  const fee=P.FEES.D*(b.kind==='write'?P.WRITE_FEE:1);assert.ok(b.fee>=fee*.89&&b.fee<=fee*1.11);
 }
 assert.equal(v.standing.name,'Unknown producer');
});

test('taking a session pays the fee, logs the credit, and the artist releases it under their name',()=>{
 const s=game();P.refreshBriefs(s,{sure:true});
 const b=P.producingView(s).briefs[0],money=s.player.money;full(s);
 const r=P.produce(s,b.id,'day',b.kind==='beat'?'pocket':'life');
 assert.equal(s.player.money,money+b.fee);
 assert.equal(s.energy.current,100-P.EFFORTS.day.energy);
 assert.equal(pathCount(s,'producer.beat'),1);
 assert.match(r.text,new RegExp(b.artist));
 const c=s.producing.credits[0];
 assert.ok(!P.producingView(s).briefs.some(x=>x.id===b.id),'the request is answered');
 assert.equal(P.findNpcPackage(s,c.packageId),null,'not out yet');
 for(let i=0;i<4;i++)C.nextWeek(s);
 const p=P.findNpcPackage(s,c.packageId);
 assert.ok(p,'out within three weeks');
 assert.equal(p.isPlayerPackage,false);
 assert.equal(p.collaborators[0].id,b.npcId,'it is the artist’s single');
 assert.ok(s.mail.some(m=>m.subject===`“${c.song}” is out`));
 assert.ok(c.earned>0,'points pay every week it plays');
});

const fameAt=(s,lv)=>{for(const k of ST.STAT_IDS)s.star.xp[k]=ST.xpForLevel(lv);};

test('a charting credit is logged once with its best peak, and opens bigger artists',()=>{
 const s=game();fameAt(s,5);// C-list: B-list artists are one grade above
 for(let w=0;w<80&&pathCount(s,'producer.credit-chart')<3;w++){
  if(!P.producingView(s).briefs.length)P.refreshBriefs(s,{sure:true});
  const b=P.producingView(s).briefs[0];full(s);P.produce(s,b.id,'week',b.kind==='beat'?'pocket':'life');
  C.nextWeek(s);
 }
 const items=pathItems(s,'producer.credit-chart');
 assert.ok(items.length>=3,'lock-in sessions chart for D-list artists');
 assert.equal(new Set(items.map(i=>i.packageId)).size,items.length,'one log entry per song');
 for(const i of items){const c=s.producing.credits.find(x=>x.packageId===i.packageId);assert.equal(i.peak,c.peak);}
 assert.ok(P.standing(s).rank>=2);
 assert.ok(P.gradesFor(s).includes('B'));
});

test('one paid session a week',()=>{
 const s=game();P.refreshBriefs(s,{sure:true});P.refreshBriefs(s,{sure:true});
 const [a,b]=P.producingView(s).briefs;full(s);
 P.produce(s,a.id,'night',a.kind==='beat'?'pocket':'life');
 assert.equal(P.sessionsLeft(s),0);
 assert.throws(()=>P.produce(s,b.id,'night',b.kind==='beat'?'pocket':'life'),/already took a session this week/);
 C.nextWeek(s);full(s);
 assert.equal(P.sessionsLeft(s),1);
 if(P.producingView(s).briefs.some(x=>x.id===b.id))P.produce(s,b.id,'night',b.kind==='beat'?'pocket':'life');
});

test('the fee scales with the time you give it',()=>{
 const s=game();P.refreshBriefs(s,{sure:true});
 const b=P.producingView(s).briefs[0],ap=b.kind==='beat'?'pocket':'life';full(s);
 assert.equal(P.sessionForecast(s,b.id,'night',ap).fee,Math.round(b.fee*.5/100)*100);
 assert.equal(P.sessionForecast(s,b.id,'day',ap).fee,b.fee);
 assert.equal(P.sessionForecast(s,b.id,'week',ap).fee,Math.round(b.fee*1.2/100)*100);
 const money=s.player.money;P.produce(s,b.id,'night',ap);
 assert.equal(s.player.money,money+Math.round(b.fee*.5/100)*100);
 assert.equal(s.producing.credits[0].fee,Math.round(b.fee*.5/100)*100);
});

test('a hitmaker who is only D-list famous is called by C-list artists at most',()=>{
 const s=game();const pr=P.ensureProducing(s);
 pr.credits=[1,2,3].map(i=>({id:i,peak:1,npcId:-i}));
 assert.equal(P.standing(s).rank,4);
 assert.deepEqual(P.gradesFor(s),['C']);
 fameAt(s,9);// A-list fame opens S
 assert.ok(P.gradesFor(s).includes('S'));
});

test('a new artist calls on roughly a third of weeks, not every week',()=>{
 const s=game();let calls=0;const W=200;
 for(let w=0;w<W;w++){const pr=P.ensureProducing(s);pr.briefs=[];calls+=P.refreshBriefs(s);s.week++;}
 assert.ok(calls>W*.25&&calls<W*.45,`${calls} calls in ${W} weeks`);
});

test('sessions roll on their own stream: an unused feature never changes a seeded game',()=>{
 const a=game(),b=game();P.refreshBriefs(b,{sure:true});P.producingView(b);
 for(let i=0;i<3;i++){C.nextWeek(a);C.nextWeek(b);}
 assert.deepEqual(a.music.chart.slice(0,10).map(r=>r.name),b.music.chart.slice(0,10).map(r=>r.name));
});

test('founding a label needs Fame level 4 and $100,000',()=>{
 const s=game();
 assert.match(M.foundBlock(s),/Renown level 4/);
 s.star.xp.fame=5000;s.player.money=50000;
 assert.match(M.foundBlock(s),/100,000 gold/);
 s.player.money=500000;
 assert.throws(()=>M.foundImprint(s,{name:' '}),/name/);
 const r=M.foundImprint(s,{name:'Night Shift Records',ink:'teal'});
 assert.match(r.text,/Night Shift Records/);
 assert.equal(s.player.money,400000);
 assert.equal(pathCount(s,'label.started'),1);
 const v=M.imprintView(s);
 assert.equal(v.name,'Night Shift Records');assert.equal(v.ink,'#1f9fb0');
 assert.equal(v.prospects.length,M.SCOUT.size);
 for(const p of v.prospects){assert.equal(p.grade,'D');assert.doesNotMatch(p.note+p.read,/\{|\}/);}
 assert.ok(s.mail.some(m=>m.from==='Universal Records'));
});

test('signing an artist pays the advance, a no rules out that split, and their singles count for the label',()=>{
 const s=game();s.star.xp.fame=5000;s.player.money=2e6;M.foundImprint(s,{name:'Night Shift Records'});
 let signed=0;
 for(const p of M.imprintView(s).prospects){
  for(const sp of ['tough','standard','friendly']){
   const before=s.player.money,r=M.signArtist(s,p.id,sp);
   if(r.signed){signed++;assert.equal(s.player.money,before-p.ask);break;}
   assert.equal(M.signOdds(s,p.id,sp),0,'they won’t take the same split twice');
   assert.equal(M.signOdds(s,p.id,'tough'),0,'or anything tougher');
  }
 }
 assert.equal(pathCount(s,'label.signed'),signed);
 const a=M.imprintView(s).artists[0];
 assert.ok(a,'someone signed');
 assert.equal(s.npcs.find(n=>n.id===a.npcId).company,'Night Shift Records');
 full(s);
 const r=M.fundSingle(s,a.npcId,'radio',{produce:true});
 assert.match(r.text,/comes out next week/);
 assert.throws(()=>M.fundSingle(s,a.npcId,'street'),/already has a single/);
 C.nextWeek(s);
 const rel=s.imprint.releases.find(x=>x.npcId===a.npcId);
 assert.ok(rel,'the funded single is a label release');
 assert.equal(rel.funded,'radio');
 const p=P.findNpcPackage(s,rel.packageId);
 assert.ok(p.sales.radio.impactWeek!=null,'a radio push services the song to radio');
 assert.ok(s.producing.credits.some(c=>c.packageId===rel.packageId&&c.imprint),'producing it yourself is your credit too');
 for(let i=0;i<3;i++)C.nextWeek(s);
 assert.ok(rel.earned>0,'you get your split');
 assert.ok(s.imprint.spent>=M.FOUND.cost+a.advance+M.PUSHES.radio.cost+M.UPKEEP);
});

test('a chart entry by your artist is logged once as label.artist-chart',()=>{
 const s=game();s.star.xp.fame=5000;s.player.money=1e8;M.foundImprint(s,{name:'Night Shift Records'});
 for(const p of M.imprintView(s).prospects)M.signArtist(s,p.id,'friendly');
 for(let w=0;w<40&&!pathCount(s,'label.artist-chart');w++){
  for(const a of M.imprintView(s).artists)if(!a.pending&&!a.wait){full(s);M.fundSingle(s,a.npcId,'full',{produce:true});}
  C.nextWeek(s);
 }
 const items=pathItems(s,'label.artist-chart');
 assert.ok(items.length>=1,'a funded artist charts within a few months');
 assert.ok(items.every(i=>i.peak>=1&&i.peak<=200&&i.artist&&i.song));
 assert.equal(new Set(items.map(i=>i.packageId)).size,items.length);
});

test('letting an artist go keeps your share of what is already out',()=>{
 const s=game();s.star.xp.fame=5000;s.player.money=1e7;M.foundImprint(s,{name:'Night Shift Records'});
 const p=M.imprintView(s).prospects[0];M.signArtist(s,p.id,'friendly');
 const a=M.imprintView(s).artists[0];if(!a)return;
 M.fundSingle(s,a.npcId,'street');C.nextWeek(s);
 const r=M.dropArtist(s,a.npcId);
 assert.match(r.text,/keep your share/);
 assert.equal(M.imprintView(s).artists.length,0);
 assert.equal(s.imprint.past[0].name,a.name);
 C.nextWeek(s);
 assert.ok(s.imprint.releases.length>=1);
});
