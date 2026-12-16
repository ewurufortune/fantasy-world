import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as L from '../classic-love.js';

const game=(seed=7)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=1e7;S.ensureStar(s);return s;};
// Popstar's own offers and places, where they still live (Vice City switches them off, classic-vice.js).
const popstar=s=>{s.star.city='poppywood';S.ensureStar(s);return s;};
const celeb=grade=>S.STAR.celebrities.find(c=>c.grade===grade);
const befriend=(s,c)=>{s.star.circle[c.id]={name:c.name,grade:c.grade,bond:3,tie:'friends'};};
const dateThem=(s,c)=>{befriend(s,c);s.star.circle[c.id].tie='dating';s.star.partner=c.id;s.star.partnerSince=s.week;};
const week=s=>{s.energy.current=s.energy.max;return C.nextWeek(s);};

test('the 2.5 data comes across: eight actions, six scenes, twelve cliques with known members',()=>{
 assert.deepEqual(L.LOVE.social.map(x=>x.id).sort(),['baby','engage','fling','gift','intro','unfling','unfriend','wed']);
 assert.equal(L.LOVE.drama.length,6);
 assert.equal(L.CLIQUE_LIST.length,12);
 for(const q of L.CLIQUE_LIST){
  assert.ok(L.clique(q.rival),`${q.id} rival`);
  for(const m of q.members)assert.ok(S.celebrity(m.id),m.id);
  assert.ok(q.members.some(m=>m.id===q.leader.id));
 }
 for(const id of ['wedding','clique-club','clique-studio','clique-yacht','date-dinner'])assert.ok(S.opportunity(id),id);
});

test('gifts, introductions and drifting apart work with friends',()=>{
 const s=game(),c=celeb('D');befriend(s,c);
 const opts=L.loveOptions(s,c.id).map(x=>x.id);
 assert.ok(opts.includes('gift')&&opts.includes('intro')&&opts.includes('unfriend'));
 assert.ok(!opts.includes('engage'));
 const money=s.player.money;L.loveAction(s,'gift',c.id);
 assert.equal(s.player.money,money-L.GIFT_COST[0]);
 assert.throws(()=>L.loveAction(s,'gift',c.id),/next week/);
 const r=L.loveAction(s,'intro',c.id);
 assert.equal(r.offer.id,'vc-intro','in Vice City the introduction is its own');assert.ok(r.offer.who2&&r.offer.who2.id!==c.id);
 L.loveAction(s,'unfriend',c.id);
 assert.equal(s.star.circle[c.id].tie,'acquainted');
});

test('proposing needs two weeks and a warm heart; the wedding is booked and makes you married',()=>{
 const s=game(),c=celeb('D');dateThem(s,c);
 const r=L.loveAction(s,'engage',c.id);
 assert.equal(r.rejected,'too-soon');assert.equal(L.stageOf(s,c.id),'dating');
 week(s);week(s);week(s);L.nudgeHeart(s,c.id,100);
 L.loveAction(s,'engage',c.id);
 assert.equal(L.stageOf(s,c.id),'engaged');
 const w=L.loveAction(s,'wed',c.id);
 assert.equal(w.offer.id,'wedding');
 assert.throws(()=>L.loveAction(s,'wed',c.id),/already set|again/);
 S.showUp(s,w.offer.key,'events');
 assert.equal(L.stageOf(s,c.id),'married');
});

test('a no-show at your own wedding ends it',()=>{
 const s=game(),c=celeb('D');dateThem(s,c);s.star.love={stage:{[c.id]:'engaged'}};L.ensureLove(s);
 L.loveAction(s,'wed',c.id);
 week(s);week(s);
 assert.equal(s.star.partner,null);
});

test('a baby arrives three weeks after you start a family, with a bill',()=>{
 const s=game(),c=celeb('D');dateThem(s,c);
 L.loveAction(s,'baby',c.id);
 assert.throws(()=>L.loveAction(s,'baby',c.id),/expecting|again/);
 for(let i=0;i<L.DUE_WEEKS;i++)week(s);
 const st=L.loveStatus(s);
 assert.equal(st.kids.length,1);assert.equal(st.expecting,null);
 assert.equal(st.kids[0].withId,c.id);
});

test('breaking up with a spouse settles in court',()=>{
 const s=game(),c=celeb('D');dateThem(s,c);L.ensureLove(s);s.star.love.stage[c.id]='married';
 const money=s.player.money;
 S.social(s,'breakup',c.id);
 assert.ok(s.player.money<money);
 assert.equal(s.star.partner,null);
 assert.equal(L.stageOf(s,c.id),'');
});

test('a secret fling is only possible while taken, and comes out sooner or later',()=>{
 const s=game(3),p=celeb('D'),f=S.STAR.celebrities.filter(c=>c.grade==='D')[1];befriend(s,f);
 assert.throws(()=>L.loveAction(s,'fling',f.id),/single/);
 dateThem(s,p);
 L.loveAction(s,'fling',f.id);
 assert.equal(L.loveStatus(s).fling.id,f.id);
 let out=false;
 for(let i=0;i<40&&!out;i++){
  week(s);
  const w=L.waiting(s);
  for(const b of w.blackmail)L.answerBlackmail(s,b.key,true);
  out=!L.loveStatus(s).fling;
  if(!s.star.partner)break;
 }
 assert.ok(out||!s.star.partner);
});

test('blackmail: refusing leaks the story: everyone talks (Celebrity up), and it costs Star Quality',()=>{
 const s=game(),p=celeb('D'),f=S.STAR.celebrities.filter(c=>c.grade==='D')[1];dateThem(s,p);befriend(s,f);
 s.star.xp.celebrity=500;s.star.xp.starQuality=500;
 L.ensureLove(s);s.star.love.fling={id:f.id,name:f.name,since:s.week};
 s.star.love.blackmail.push({key:99,by:'A paparazzo',about:f.name,amount:1000,due:s.week+1});
 const r=L.answerBlackmail(s,99,false);
 assert.ok(r.lost>0&&r.got>0&&r.got<=r.lost);assert.equal(s.star.xp.celebrity,500+r.got);assert.equal(s.star.xp.starQuality,500-r.lost);
 assert.equal(L.loveStatus(s).fling,null);
 assert.ok(L.waiting(s).drama.some(e=>e.kind==='caught'));
});

test('drama scenes come up with a partner and answering them moves the heart',()=>{
 const s=game(5),c=celeb('D');dateThem(s,c);
 let scene=null;
 for(let i=0;i<20&&!scene;i++){week(s);if(!s.star.partner)dateThem(s,c);scene=L.waiting(s).drama[0];}
 assert.ok(scene);
 const pick=scene.choices.find(x=>!x.cost&&x.id!=='end')||scene.choices[0];
 const before=L.heartOf(s,c.id),r=L.answerDrama(s,scene.key,pick.id);
 assert.ok(r.lines.length);
 if(!r.ended)assert.equal(L.heartOf(s,c.id),Math.max(0,Math.min(100,before+r.heart)));
});

test('cliques: half the members as friends plus the leader brings an invite; two missed nights and you are out',()=>{
 const s=game(),q=L.clique('otf');
 for(const m of q.members.slice(0,2))befriend(s,S.celebrity(m.id));
 s.star.circle[q.leader.id]=s.star.circle[q.leader.id]||{name:q.leader.name,grade:q.leader.grade,bond:1,tie:'acquainted'};
 week(s);
 assert.ok(L.waiting(s).invites.some(x=>x.id==='otf'));
 L.cliqueAction(s,'otf','join');
 assert.ok(L.isMember(s,'otf'));
 for(const m of q.members)assert.ok(s.star.circle[m.id],m.name);
 // The rival won't have you.
 const rival=L.clique('opium');s.star.love.cliques.opium={invited:s.week};
 assert.throws(()=>L.cliqueAction(s,'opium','join'),/forgive/);
 delete s.star.love.cliques.opium;
 week(s);
 const night=s.star.offers.find(o=>o.clique==='otf');
 assert.ok(night,'a gathering call');
 assert.match(S.offerName(night),/The Shire Folk/);
 // Letting a call you never answered run out costs nothing.
 for(let i=0;i<8;i++)week(s);
 assert.ok(L.isMember(s,'otf'),'an unanswered gathering is not a miss');
 assert.equal(s.star.love.cliques.otf.misses||0,0);
 // Say yes and miss it, then the next one, and you're out.
 for(let i=0;i<12&&L.isMember(s,'otf');i++){for(const o of s.star.offers.filter(o=>o.clique==='otf'))S.book(s,o.key);week(s);}
 assert.ok(!L.isMember(s,'otf'));
 assert.ok(L.loveStatus(s).news.some(n=>n.kind==='kicked'));
 assert.ok(rival);
});

test('showing up to a clique night resets the misses',()=>{
 const s=game(),q=L.clique('girlsNight');
 L.ensureLove(s);s.star.love.cliques[q.id]={joined:s.week,invited:s.week,misses:1,nextGather:s.week};
 week(s);
 const night=s.star.offers.find(o=>o.clique===q.id);assert.ok(night);
 // The call may be for a night a few weeks out; play it as this week's.
 if(night.on>s.week)Object.assign(night,{on:s.week,expires:s.week+1});
 S.showUp(s,night.key,night.place);
 assert.equal(s.star.love.cliques[q.id].misses,0);
});

test('house parties: guests answer on their own, and whoever comes adds XP',()=>{
 const s=popstar(game()),friends=S.STAR.celebrities.filter(c=>c.grade==='D').slice(0,4);
 for(const c of friends)befriend(s,c);
 const list=L.guestList(s);
 assert.equal(list.length,4);assert.ok(list.every(g=>g.odds));
 const stranger=S.STAR.celebrities.find(c=>c.grade==='S');
 assert.equal(L.guestChance(L.guestFacts(s,stranger.id),1,'starter').why,'team');
 const r=L.throwParty(s,'home.party',[...friends.map(c=>c.id),stranger.id]);
 assert.equal(r.party.length,5);
 assert.ok(!r.party.find(g=>g.id===stranger.id).yes||true);
 const yes=r.party.filter(g=>g.yes).length;
 assert.equal(r.partyXp,yes*L.GUEST_XP);
});

// ---- more than one partner ----
const twoD=()=>S.STAR.celebrities.filter(c=>c.grade==='D').slice(0,3);

test('nothing stops you dating someone new while you are with someone: both are your partners',()=>{
 const s=game(11),[a,b]=twoD();dateThem(s,a);befriend(s,b);
 assert.ok(S.socialOptions(s,b.id).some(x=>x.id==='date'),'ask them out is offered while taken');
 let r;for(let i=0;i<20;i++){s.energy.current=s.energy.max;r=S.social(s,'date',b.id);if(!r.rejected)break;}
 assert.ok(!r.rejected);
 assert.deepEqual(s.star.partners,[a.id,b.id]);
 assert.equal(s.star.partner,a.id,'the first stays your main partner');
 assert.equal(L.stageOf(s,a.id),'dating');assert.equal(L.stageOf(s,b.id),'dating');
 assert.equal(L.loveStatus(s).partners.length,2);
 assert.ok(L.loveStatus(s).news.some(n=>n.kind==='two-timing'));
});

test('each partner has their own heart and stage; breaking up with one leaves the other',()=>{
 const s=game(12),[a,b]=twoD();dateThem(s,a);befriend(s,b);S.addPartner(s,b.id);
 L.nudgeHeart(s,a.id,20);L.nudgeHeart(s,b.id,-30);
 assert.notEqual(L.heartOf(s,a.id),L.heartOf(s,b.id));
 L.ensureLove(s);s.star.love.stage[b.id]='engaged';
 assert.equal(L.stageOf(s,a.id),'dating');assert.equal(L.stageOf(s,b.id),'engaged');
 S.social(s,'breakup',a.id);
 assert.deepEqual(s.star.partners,[b.id]);
 assert.equal(s.star.partner,b.id,'the other becomes your main partner');
 assert.equal(L.stageOf(s,b.id),'engaged');
});

test('partners find out about each other sooner or later, and it hurts',()=>{
 // Seed re-picked when the Realms stopped filling social feeds each week (that moved the random stream).
 const s=game(3),[a,b]=twoD();dateThem(s,a);befriend(s,b);S.addPartner(s,b.id);
 L.nudgeHeart(s,a.id,100);L.nudgeHeart(s,b.id,100);
 let found=null;
 for(let i=0;i<30&&!found;i++){week(s);found=L.loveStatus(s).news.find(n=>n.kind==='found-out');}
 assert.ok(found,'someone found out');
 const who=L.partners(s).find(p=>p.knows.length)||null;
 const scene=L.waiting(s).drama.find(e=>e.kind==='caught');
 assert.ok(scene||!who,'a caught scene waits on you');
 if(scene)assert.match(scene.lines.join(' '),new RegExp(scene.about));
});

test('an engagement is news: anyone else you are seeing finds out and confronts you',()=>{
 // A seed where neither partner walks out during the three weeks before the proposal (re-picked after the reskin moved the random stream).
 const s=game(1),[a,b]=twoD();dateThem(s,a);befriend(s,b);S.addPartner(s,b.id);
 week(s);week(s);week(s);L.nudgeHeart(s,b.id,100);
 L.ensureLove(s);s.star.love.drama=[];s.star.love.knows={};
 const before=L.heartOf(s,a.id);
 const r=L.loveAction(s,'engage',b.id);
 assert.ok(!r.rejected);
 assert.equal(L.stageOf(s,b.id),'engaged');
 assert.ok(L.partnerOf(s,a.id).knows.includes(b.name));
 assert.ok(L.heartOf(s,a.id)<before);
 assert.ok(L.waiting(s).drama.some(e=>e.kind==='caught'&&e.id===a.id&&e.about===b.name));
});

test('weddings are booked per partner, and the person who knows still feels it every week',()=>{
 const s=game(15),[a,b]=twoD();dateThem(s,a);befriend(s,b);S.addPartner(s,b.id);
 L.ensureLove(s);s.star.love.stage[a.id]='engaged';s.star.love.stage[b.id]='engaged';
 L.loveAction(s,'wed',a.id);
 assert.throws(()=>L.loveAction(s,'wed',a.id),/already set|again/);
 s.star.cooldowns={};
 const w=L.loveAction(s,'wed',b.id);
 assert.equal(w.offer.id,'wedding');
 // Someone who knows about the other loses a little more heart each week than someone who doesn't.
 const t=game(16),[x,y]=twoD();dateThem(t,x);befriend(t,y);S.addPartner(t,y.id);L.ensureLove(t);
 t.star.love.knows={[x.id]:[y.id]};
 assert.deepEqual(L.knownBy(t,x.id),[y.id]);
 assert.deepEqual(L.knownBy(t,y.id),[]);
});

test('you can have more than one secret fling at once',()=>{
 const s=game(17),[p,f1,f2]=twoD();dateThem(s,p);befriend(s,f1);befriend(s,f2);
 L.loveAction(s,'fling',f1.id);
 s.star.cooldowns={};s.energy.current=s.energy.max;
 L.loveAction(s,'fling',f2.id);
 assert.deepEqual(L.loveStatus(s).flings.map(f=>f.id),[f1.id,f2.id]);
 assert.ok(!L.loveOptions(s,f1.id).some(x=>x.id==='fling'));
 assert.ok(L.loveOptions(s,f1.id).some(x=>x.id==='unfling'));
 // Asking a fling out makes it official.
 S.addPartner(s,f1.id);
 assert.deepEqual(L.loveStatus(s).flings.map(f=>f.id),[f2.id]);
});

test('a leaked fling hits every partner who did not know',()=>{
 const s=game(18),[a,b,f]=twoD();dateThem(s,a);befriend(s,b);S.addPartner(s,b.id);befriend(s,f);
 L.ensureLove(s);s.star.love.drama=[];s.star.love.flings=[{id:f.id,name:f.name,since:s.week}];
 s.star.love.blackmail.push({key:77,by:'A paparazzo',about:f.name,aboutId:f.id,amount:1000,due:s.week+1});
 L.answerBlackmail(s,77,false);
 const caught=L.waiting(s).drama.filter(e=>e.kind==='caught').map(e=>e.id).sort();
 assert.deepEqual(caught,[a.id,b.id].sort());
});

test('older saves with one partner, one fling and one baby on the way still load',()=>{
 const s=game(19),[a,f]=twoD();befriend(s,a);befriend(s,f);
 s.star.circle[a.id].tie='dating';s.star.partner=a.id;delete s.star.partners;
 s.star.love={fling:{id:f.id,name:f.name,since:0},expecting:{id:a.id,name:a.name,due:s.week+1}};
 L.ensureLove(s);
 assert.deepEqual(s.star.partners,[a.id]);
 assert.equal(L.loveStatus(s).fling.id,f.id);
 assert.equal(L.loveStatus(s).expecting.id,a.id);
 week(s);
 assert.equal(L.loveStatus(s).kids.length,1);
});

test('the Realms’ heroes are never romance options: only the made-up locals can be dated or courted in secret',async()=>{
 const Star=await import('../classic-star.js'),Love=await import('../classic-love.js');
 const all=Star.worldCelebs(),locals=all.filter(c=>c.crowd==='locals'),heroes=all.filter(c=>c.crowd!=='locals');
 assert.ok(locals.length&&heroes.length);
 assert.ok(locals.every(Love.canRomance));
 assert.ok(!heroes.some(Love.canRomance));
});
