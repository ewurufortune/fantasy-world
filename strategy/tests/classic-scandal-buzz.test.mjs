// Scandals that get people talking raise Celebrity and cost Fame or Star Quality instead; genuinely harmful trouble
// still only hurts, and no scandal ever comes out ahead in XP.
import test from 'node:test';
import {popstarCity} from './popstar-city.mjs';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as D from '../classic-drama.js';
import * as St from '../classic-stories.js';
import * as K from '../classic-drama-cards.js';
import {DRAMA} from '../classic-data/drama.js';

// Poppywood's trouble: lawsuits and all. Vice City's own is in classic-vice-trouble.test.mjs.
const game=(seed=7,xp=1500)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=5e6;popstarCity(s);S.ensureStar(s);s.star.xp={fame:xp,celebrity:xp,starQuality:xp};D.ensureDrama(s);St.ensureStories(s);return s;};
const snap=s=>({...s.star.xp});
const diff=(a,b)=>({fame:b.fame-a.fame,celebrity:b.celebrity-a.celebrity,starQuality:b.starQuality-a.starQuality});
const net=d=>d.fame+d.celebrity+d.starQuality;
const last=s=>D.notices(s).at(-1);
const small=(s,n)=>K.noticeCard(s,n).deal.small||'';

test('buzz: Celebrity goes up, the cost lands elsewhere, and the gain never beats the cost',()=>{
 const s=game(),a=snap(s);
 const b=D.buzz(s,.8,[{stat:'starQuality',amount:1.5}]),d=diff(a,snap(s));
 assert.ok(d.celebrity>0&&d.starQuality<0&&d.fame===0);
 assert.ok(net(d)<=0,'never ahead');
 assert.deepEqual(b.got,[{stat:'celebrity',amount:d.celebrity}]);
 // With nothing to lose in that stat, there is nothing to gain either.
 const z=game();z.star.xp.starQuality=0;const c0=z.star.xp.celebrity;
 assert.deepEqual(D.buzz(z,2,[{stat:'starQuality',amount:1}]).got,[]);assert.equal(z.star.xp.celebrity,c0);
 // A huge gain multiplier is still capped at what was taken.
 const h=game(),ha=snap(h);D.buzz(h,50,[{stat:'fame',amount:.3}]);const hd=diff(ha,snap(h));
 assert.equal(hd.celebrity,-hd.fame);
});

test('a scandal raises Celebrity: messy trouble costs Star Quality, letting people down costs Fame',()=>{
 for(const [trigger,stat] of [['messy','starQuality'],['cheating','starQuality'],['partying','starQuality'],['missed','fame'],['stood-up','fame']]){
  const s=game(),a=snap(s);D.consequence(s,'scandal',{trigger,why:'of it'});const d=diff(a,snap(s)),n=last(s);
  assert.equal(n.kind,'scandal');
  assert.ok(d.celebrity>0,`${trigger}: Patronage up`);assert.ok(d[stat]<0,`${trigger}: ${stat} down`);assert.ok(net(d)<0);
  assert.match(small(s,n),/^\+\d+ Patronage XP · −\d+ (Renown|Gracefulness) XP/);
 }
});

test('arrests, fights, charges and juicy lawsuits get you talked about; debt suits and fines do not',()=>{
 for(const [id,stat] of [['arrest','starQuality'],['fight','starQuality'],['charges','fame'],['lawsuit','fame']]){
  const s=game(),a=snap(s);D.consequence(s,id,{trigger:'messy',why:'of it'});const d=diff(a,snap(s));
  assert.ok(d.celebrity>0&&d[stat]<0&&net(d)<0,id);
  assert.match(small(s,last(s)),/\+\d+ Patronage XP/,`${id} card shows it`);
 }
 const song=game(),sa=snap(song);D.consequence(song,'lawsuit',{trigger:'song',why:'it sounds like theirs'});assert.ok(diff(sa,snap(song)).starQuality<0,'a stolen song costs Gracefulness');
 for(const [id,trigger] of [['lawsuit','debt'],['fine','partying'],['ban','messy'],['fameLoss','missed']]){
  const s=game(),a=snap(s);D.consequence(s,id,{trigger,why:'of it'});const d=diff(a,snap(s));
  assert.ok(d.celebrity<=0,`${id} (${trigger}) never raises Patronage`);
 }
});

test('random events: headline gossip flips, harm and money stay harmful',()=>{
 const run=id=>{const s=game();s.player.properties=[{type:'Real Estate',price:1e6}];const a=snap(s),n=D.fireEvent(s,id,{place:'club',pay:1000});return {d:diff(a,snap(s)),n,s};};
 for(const id of Object.keys(D.EVENT_BUZZ)){
  const {d,n,s}=run(id);
  assert.ok(d.celebrity>0,`${id}: Patronage up`);assert.ok(d[D.EVENT_BUZZ[id].stat]<0,`${id}: cost on ${D.EVENT_BUZZ[id].stat}`);assert.ok(net(d)<0,`${id}: never ahead`);
  assert.match(small(s,n),/\+\d+ Patronage XP/);
 }
 for(const id of ['old-tweets','leaked-song','glam-disaster','attacked','theft','tax-audit','brand-pullout']){
  const {d}=run(id);assert.ok(d.celebrity<=0,`${id} stays a loss`);
 }
});

test('a rival\'s public shots get you talked about; blackballs, bans and pulled bookings still only hurt',()=>{
 for(const m of DRAMA.npcMoves){
  const talk=D.MOVE_BUZZ[m.id];
  if(talk){const hit=D.shiftHits(m.hit,talk.stat);assert.ok(!hit.some(h=>h.stat==='celebrity'),`${m.id} no longer costs Patronage`);}
  else assert.ok(m.blackball||m.ban||m.cancel?.length||!m.hit.some(h=>h.stat==='celebrity'),`${m.id}: only harmful moves keep their Patronage cost`);
 }
 // Play rival weeks until one of the talked-about moves lands.
 let seen=false;
 for(let seed=1;seed<30&&!seen;seed++){
  const s=game(seed),c=S.STAR.celebrities.find(x=>x.grade==='B'&&x.roles?.includes('rapper'))||S.STAR.celebrities.find(x=>x.grade==='B');
  D.startFeud(s,{id:c.id,name:c.name});s.star.drama.feuds[0].next=s.week;const a=snap(s);D.settleFeuds(s);
  const n=D.notices(s).find(x=>x.kind==='feud-hit');if(!n||!D.MOVE_BUZZ[n.move])continue;
  const d=diff(a,snap(s));assert.ok(d.celebrity>0&&net(d)<0,n.move);assert.match(small(s,n),/\+\d+ Patronage XP/);seen=true;
 }
 assert.ok(seen,'a talked-about rival move landed');
});

test('losing a feud: everyone watched (Celebrity up), and it costs Star Quality',()=>{
 const s=game(),c=S.STAR.celebrities.find(x=>x.grade==='C');D.startFeud(s,{id:c.id,name:c.name});
 const f=s.star.drama.feuds[0];f.score=-99;f.pending={move:'roast',until:s.week};const a=snap(s);D.settleFeuds(s);
 const end=D.notices(s).find(n=>n.kind==='feud-end');assert.ok(end&&!end.won);
 assert.ok(end.got?.[0]?.amount>0);assert.ok(diff(a,snap(s)).starQuality<0);
 assert.match(small(s,end),/\+\d+ Patronage XP · −\d+ Gracefulness XP/);
});

test('trouble the contacts soften still gives back what it cost',()=>{
 const s=game();s.star.circle.x={name:'X',tie:'friends',bond:99};
 const n=D.consequence(s,'scandal',{trigger:'messy'});
 assert.ok(D.fixes('bestFriend',n),'a scandal that cost XP can still be softened');
});
