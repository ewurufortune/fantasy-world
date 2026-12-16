import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as D from '../classic-drama.js';
import * as St from '../classic-stories.js';
import * as Msg from '../classic-messages.js';
import {SCENES} from '../classic-data/handouts.js';

const game=(seed=7,money=200000)=>{const s=C.createClassicGame({name:'Nova Reyes',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=money;S.ensureStar(s);s.star.xp={fame:5000,celebrity:5000,starQuality:5000};D.ensureDrama(s);St.ensureStories(s);Msg.ensureMessages(s);return s;};
const pending=th=>th.msgs.find(m=>m.request?.status==='pending');
const lastResult=th=>[...th.msgs].reverse().find(m=>m.from==='system')?.result||[];
// Puts a celebrity in your circle with a tie.
function know(s,tie){const pick=[...new Set(Object.values(s.star.cast).flat())].find(x=>!s.star.circle[x]);s.star.circle[pick]={name:S.celebrity(pick).name,grade:S.celebrity(pick).grade,bond:tie==='friends'?3:1,tie};if(tie==='feud')D.startFeud(s,{id:pick,name:S.celebrity(pick).name});return pick;}

test('there are 32 handout scenes and none uses made-up mechanics',()=>{
 assert.equal(SCENES.length,32);
 assert.equal(new Set(SCENES.map(x=>x.id)).size,32);
 const text=JSON.stringify(SCENES.map(x=>String(x.ask)+String(x.yes?.reply)+String(x.no?.reply)+String(x.no?.fx)+String(x.yes?.fx)));
 assert.doesNotMatch(text,/Lovelace|toward your side|their trust/i);
 for(const sc of SCENES){assert.ok(sc.on.length,sc.id);assert.ok(sc.no.say||sc.no.label,sc.id);if(!sc.size)assert.ok(sc.yes.label,`${sc.id} favour has a yes label`);}
});

test('a money request pays real money; declining and ignoring run the consequence and the sender reacts',()=>{
 const s=game();C.nextWeek(s);
 const ask=Msg.sendHandout(s,'driver');assert.ok(ask.request.cash);
 assert.equal(ask.request.amount,Math.round(s.player.money*.05/1000)*1000);
 const th=Msg.threads(s)[0],before=s.player.money;
 const r=Msg.payRequest(s,th.id,ask.id);
 assert.equal(s.player.money,before-ask.request.amount);
 assert.match(r.lines[0],/sent to/);
 assert.ok(th.msgs.some(m=>m.payment?.amount===ask.request.amount),'a Cash payment bubble');
 assert.equal(ask.request.status,'paid');
 assert.throws(()=>Msg.payRequest(s,th.id,ask.id),/already answered/);
 // Decline: the refusal line goes out and they post about you.
 const s2=game(8);C.nextWeek(s2);const a2=Msg.sendHandout(s2,'rolling'),t2=Msg.threads(s2)[0],tweets=s2.social.tweets.length,m2=s2.player.money;
 Msg.declineRequest(s2,t2.id,a2.id);
 assert.equal(s2.player.money,m2);assert.ok(s2.social.tweets.length>tweets,'they post and it makes the gossip pages');
 assert.ok(t2.msgs.some(m=>m.from==='me'&&m.text==="I'm not a moneylender."));
 // Ignore: after IGNORE_WEEKS it counts as a no, with a nudge on the way.
 const s3=game(9);C.nextWeek(s3);const a3=Msg.sendHandout(s3,'cousin'),t3=Msg.threads(s3)[0];
 for(let w=0;w<Msg.IGNORE_WEEKS;w++)C.nextWeek(s3);
 assert.equal(a3.request.status,'ignored');
 assert.ok(t3.msgs.some(m=>m.text==='Cousin? The rent is due at the end of the week.'),'a nudge');
 assert.match(lastResult(t3)[0],/counts as a no/);
 assert.ok(t3.msgs.some(m=>m.from==='them'&&/Your father's side won't forget this/.test(m.text)),'an angry follow-up');
});

test('you cannot pay what you do not have',()=>{
 const s=game();C.nextWeek(s);const a=Msg.sendHandout(s,'hospital'),th=Msg.threads(s)[0];
 s.player.money=10;
 assert.throws(()=>Msg.payRequest(s,th.id,a.id),/don't have/);
 assert.equal(a.request.status,'pending');
});

test('scams come back later on the gossip pages',()=>{
 const s=game();C.nextWeek(s);const a=Msg.sendHandout(s,'restaurant'),th=Msg.threads(s)[0];
 Msg.payRequest(s,th.id,a.id);
 const tweets=s.social.tweets.length;
 for(let w=0;w<4;w++)C.nextWeek(s);
 assert.ok(s.social.tweets.slice(0,s.social.tweets.length-tweets+5).some(t=>/inn at Staddle closes/.test(t.content)));
 assert.ok(th.msgs.some(m=>/had to close it/.test(m.text)));
});

test('strangers write once; people you know can ask again and their bond moves',()=>{
 const s=game();C.nextWeek(s);
 Msg.sendHandout(s,'rolling');
 assert.ok(Msg.ensureMessages(s).used.includes('rolling'));
 const id=know(s,'friends');
 const a=Msg.sendHandout(s,'friend-rent'),th=Msg.threads(s).find(t=>t.celebId===id);
 assert.ok(th,'the friend texts');
 Msg.declineRequest(s,th.id,a.id);
 assert.equal(s.star.circle[id].bond,1);assert.equal(s.star.circle[id].tie,'acquainted');
 assert.ok(lastResult(th).some(l=>/aren't friends anymore/.test(l)));
 const b=Msg.sendHandout(s,'friend-rent');assert.equal(b,null,'not a friend anymore, so no rent ask');
 const c=Msg.sendHandout(s,'broke-star'),th2=Msg.threads(s).find(t=>t.celebId===id);
 Msg.payRequest(s,th2.id,c.id);
 assert.equal(s.star.circle[id].tie,'friends');
});

test('a favour has two replies, and a rival can be won over',()=>{
 const s=game();C.nextWeek(s);const id=know(s,'feud');
 assert.ok(D.feudWith(s,id));
 const a=Msg.sendHandout(s,'rival-feature'),th=Msg.threads(s).find(t=>t.celebId===id);
 assert.equal(a.request.cash,false);assert.ok(a.request.yes&&a.request.no);
 Msg.payRequest(s,th.id,a.id);
 assert.equal(D.feudWith(s,id),null);
});

test('big moments set people off through the week, one ask at a time',()=>{
 const s=game(11,500000);let asks=0;
 for(let w=0;w<30;w++){
  s.player.awards.push(`Award ${w}`);// something big every week
  const r=C.nextWeek(s);asks+=r.messages.filter(m=>/./.test(m.text)).length?1:0;
  for(const m of r.messages)assert.ok(Msg.threads(s).some(t=>t.id===m.thread));
 }
 assert.ok(asks>3,`${asks} weeks brought texts`);
 const waiting=Msg.threads(s).reduce((n,t)=>n+t.msgs.filter(m=>m.request?.status==='pending').length,0);
 assert.ok(waiting<=Msg.MAX_WAITING);
 assert.ok(Msg.ensureMessages(s).banner);
});

test('someone from your past asking for hush money texts you instead of a card',()=>{
 for(const choice of ['pay','deny','ignore']){
  const s=game(3,5e6);
  assert.ok(St.storyCan(s,'old')&&St.startStory(s,'old'));
  assert.ok(!D.notices(s).some(n=>n.scene==='old-ask'),'no card');
  const th=Msg.threads(s).find(t=>t.key.startsWith('story:')),m=pending(th);
  assert.ok(m.request.cash&&m.request.amount>0);
  if(choice==='pay'){const before=s.player.money;Msg.payRequest(s,th.id,m.id);assert.equal(s.player.money,before-m.request.amount);}
  if(choice==='deny')Msg.declineRequest(s,th.id,m.id);
  for(let w=0;w<Msg.IGNORE_WEEKS+1;w++)C.nextWeek(s);
  assert.equal(m.request.status,{pay:'paid',deny:'declined',ignore:'ignored'}[choice]);
  // Saying no (or nothing) starts a feud. Feuds end after three weeks, so it may already be over by now.
  const feuds=s.star.drama.counts['feud:started']||0;
  assert.equal(feuds,choice==='pay'?0:1,choice);
 }
});
