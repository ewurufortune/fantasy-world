import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../classic-market.js';
import * as C from '../classic.js';
import * as S from '../classic-social.js';

// The council has no screen since the Social tab was removed; these tests keep its rules working for a restore.
S.SCENE.council=true;

const game=(startDate='2026-01-05T12:00:00Z')=>{const s=C.createClassicGame({name:'Nova',seed:11,startDate});s.player.money=10000000;return s;};

test('clubs charge at the door below 10M reach and pay you above it',()=>{
 const s=game(),before=s.player.money;
 S.enterClub(s,'neon');
 assert.equal(s.player.money,before-1000);
 assert.equal(s.social.venue.npcIds.length,4);
 for(const id of s.social.venue.npcIds)assert.ok(['E','F'].includes(S.npcTier(s,C.findNPC(s,id))));
 M.setAudience(s,2e7);const m=s.player.money;
 S.enterClub(s,'elite');
 assert.equal(s.player.money,m+100000);
 assert.ok(s.social.venue.npcIds.every(id=>['A','B'].includes(S.npcTier(s,C.findNPC(s,id)))));
 C.nextWeek(s);
 assert.equal(s.social.venue,null);
});

test('interactions cost EP1 energy and change the relationship',()=>{
 const s=game(),npc=s.npcs[0],energy=s.energy.current;
 const r=S.interact(s,npc.id,'perform');
 assert.equal(s.energy.current,energy-40);
 assert.equal(r.score,10);
 assert.ok(s.social.tweets.length>0);
 // No properties yet, so a compliment falls flat.
 S.interact(s,npc.id,'complement');
 assert.equal(S.score(npc),0);
 s.energy.current=100;
 assert.throws(()=>S.interact(s,npc.id,'dance'),/Unknown/);
});

test('a party under the minimum budget gets no guests; a real one costs money and energy',()=>{
 const s=game();
 assert.deepEqual(S.throwParty(s,10000),[]);
 const m=s.player.money,e=s.energy.current;
 const guests=S.throwParty(s,300000);
 assert.ok(guests.length>0&&guests.length<=5);
 assert.equal(s.player.money,m-300000);
 assert.equal(s.energy.current,e-S.PARTY_ENERGY);
 s.energy.current=0;
 assert.throws(()=>S.throwParty(s,300000),/energy/);
});

test('dates need a love interest and cost the sum of the plan',()=>{
 const s=game(),npc=s.npcs[3];
 const plan={vehicles:'Limousine',meals:'Dinner',activities:'Movie',afterDate:'Walk in the Park'};
 assert.throws(()=>S.goOnDate(s,npc.id,plan),/Ask/);
 S.askOnDate(s,npc.id);
 assert.ok(S.relationshipLists(s).connections.includes(npc));
 const m=s.player.money;
 assert.equal(S.goOnDate(s,npc.id,plan),15000+8200+150);
 assert.equal(s.player.money,m-23350);
 S.breakUp(s,npc.id);
 assert.equal(npc.isLoveInterest,false);
});

test('staff are hired for one salary, need four in the bank, and are paid every four weeks',()=>{
 const s=game();s.player.money=15000;
 assert.throws(()=>S.hireStaff(s,'Manager'),/need/);
 s.player.money=1000000;
 const e=S.hireStaff(s,'Manager');
 assert.equal(s.player.money,1000000-5000);
 assert.throws(()=>S.hireStaff(s,'Manager'),/already/);
 assert.equal(S.levelUpStaff(s,e.id),10000);
 assert.equal(e.level,2);assert.equal(e.salary,6000);
 let paid=0;for(let i=0;i<5;i++){const r=C.nextWeek(s);paid+=r.payroll||0;}
 assert.equal(paid,6000);
});

test('a finished scheduling task books events you can attend for fans and money',()=>{
 const s=game(),e=S.hireStaff(s,'Manager');
 S.assignTask(s,e.id,'Manager-2');
 C.nextWeek(s);C.nextWeek(s);
 assert.ok(s.council.events.length>0);
 assert.equal(e.assignedTaskId,null);
 const ev=s.council.events[0];
 assert.throws(()=>S.attendEvent(s,ev.id,{answer:'humble'}),/is on/);
 s.date=ev.date;M.setAudience(s,1e6);
 const m=s.sales.momentum.value,r=S.attendEvent(s,ev.id,{answer:'humble'});
 assert.equal(r.impression,1);
 assert.equal(r.fans,Math.round(1e6*.05*(.5+1/5*1.5)));
 assert.ok(s.sales.momentum.value>m);
 assert.ok(S.BRAND_TRAITS.humble.includes(r.trait));
 assert.throws(()=>S.attendEvent(s,ev.id,{answer:'humble'}),/already/);
});

test('a fan campaign grows the fanbase when it finishes',()=>{
 const s=game(),e=S.hireStaff(s,'Manager');M.setAudience(s,1000000);
 S.assignTask(s,e.id,'Manager-0');
 for(let i=0;i<4;i++)C.nextWeek(s);
 assert.ok(s.feed.some(f=>/Fan Engagement Campaign won you/.test(f.text)));
});

test('crises arrive early in the month and responses apply their cost',()=>{
 const s=game('2026-01-26T12:00:00Z');
 // Each month opens with a 35% roll per role, so give it half a year: the realm’s random stream shifted with the reskin.
 for(let i=0;i<26&&!s.council.crises.length;i++)C.nextWeek(s);
 assert.ok(s.council.crises.length>0);
 const c=s.council.crises[0];
 assert.ok(c.pendingDecision.options.length>=4);
 M.setAudience(s,1000000);s.energy.current=100;
 const money=s.player.money,res=S.resolveCrisis(s,c.id,'money');
 assert.equal(c.pendingDecision,null);
 assert.ok(s.player.money<money);
 assert.match(res,/paid/);
});

test('hiring the missing role ends that crisis',()=>{
 const s=game('2026-01-26T12:00:00Z');
 // Each month opens with a 35% roll per role, so give it half a year: the realm’s random stream shifted with the reskin.
 for(let i=0;i<26&&!s.council.crises.length;i++)C.nextWeek(s);
 const c=s.council.crises[0];
 S.hireStaff(s,c.roleAffected);
 assert.ok(!s.council.crises.includes(c));
 assert.match(s.council.history[0].resolutionText,/hired/);
});

test('award shows nominate by genre and record wins',()=>{
 const s=game(),t=C.createTrack(s,'Hit');C.releaseTrack(s,t.id);
 const ev={id:'evx',title:'Billboard Music Awards',description:'',date:s.date,eventType:'award',npcIds:[],effects:{},isCompleted:false};
 s.council.events.push(ev);
 const noms=S.awardNominations(s,ev.title);
 const pop=noms.find(c=>c.category==='Top Pop Artist');
 assert.ok(pop.playerNominated);
 ev.nominations=noms;
 const r=S.attendEvent(s,ev.id,{answer:'proud'});
 assert.equal(r.show.categories.length,noms.length);
 assert.equal(s.player.awards.length,r.show.won.length);
});

test('people show 2.5 grades (S to D), never E or F',()=>{
 const s=C.createClassicGame({name:'Nova',seed:3,startDate:'2026-01-05T12:00:00Z'});
 const grades=new Set(s.npcs.map(n=>S.npcGrade(s,n)));
 for(const g of grades)assert.ok(['S','A','B','C','D'].includes(g),g);
 assert.ok(grades.has('S')&&grades.has('D'));
});

test('with the Social tab removed, the council stays quiet: no crises, salaries or fan losses',()=>{
 S.SCENE.council=false;
 try{
  const s=game('2026-01-26T12:00:00Z');s.player.money=1000000;
  const e=S.hireStaff(s,'Manager');
  s.council.crises.push({id:'c1',roleAffected:'Agent',title:'x',prompts:['p'],duration:3,weeksElapsed:0,severity:1,pendingDecision:{prompt:'p',options:[]}});
  let lost=0,paid=0;for(let i=0;i<10;i++){const r=C.nextWeek(s);lost+=r.crisisFans||0;paid+=r.payroll||0;}
  assert.equal(lost,0);assert.equal(paid,0);
  assert.equal(s.council.crises.length,1);
  assert.ok(s.council.employees.includes(e));
 }finally{S.SCENE.council=true;}
});
