import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as D from '../classic-drama.js';
import * as St from '../classic-stories.js';
import * as K from '../classic-drama-cards.js';
import * as X from '../classic-reaction-tweets.js';
import {DRAMA} from '../classic-data/drama.js';

// A Vice City game (the default city), well known, rich and with every storyline's pieces in reach.
const vice=(seed=3)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=5e7;S.ensureStar(s);s.star.xp={fame:6000,celebrity:6000,starQuality:6000};D.ensureDrama(s);St.ensureStories(s);return s;};
const MUSIC=/popstar|singer|song|album|chart|record label|on stage|concert|catalogue/i;

test('Vice City plays only its own storylines and windfalls',()=>{
 for(const id of St.STORYLINES){
  const s=vice(),ok=St.startStory(s,id);
  if(!St.VICE_STORIES.has(id))assert.equal(ok,false,`${id} stays in Popstar's cities`);
 }
 for(const id of St.WINDFALLS)if(!St.VICE_WINDFALLS.has(id))assert.equal(St.startWindfall(vice(),id),false,id);
 assert.ok(St.startWindfall(vice(),'viral'));
});

test('someone from before says you owe them for the street, not for a song',()=>{
 const s=vice();assert.ok(St.startStory(s,'old'));
 const st=St.activeStories(s).find(x=>x.id==='old');
 assert.equal(st.vice,true);
 assert.ok(St.VICE_CLAIMS[st.claim]);
 const said=s.messages.threads.flatMap(t=>t.msgs||[]).map(m=>m.text||'').join(' ');
 assert.match(said,/owe me/);
 assert.doesNotMatch(said,MUSIC);
});

test('Vice City gossip comes from Vice City Confidential, and no card talks about music',()=>{
 for(const e of DRAMA.events.filter(e=>!e.on)){
  const s=vice();D.fireEvent(s,e.id,{});
  for(const n of s.star.drama.notices){
   const c=K.noticeCard(s,n);
   const text=[c.who?.name,c.who?.tag,...c.lines,c.deal?.head,c.deal?.title,c.deal?.small].join(' ');
   assert.doesNotMatch(text,MUSIC,`${e.id}: ${text}`);
  }
 }
});

test('the press on X in Vice City is the city\'s own',()=>{
 const s=vice();
 const feed=X.reactionFeed(s,{key:1,kind:'fameLoss',who:null});
 const text=feed.posts.map(p=>`${p.author} ${p.handle} ${p.content}`).join(' ');
 assert.doesNotMatch(text,/popstar|chart spy|streaming|catalogue|the music/i);
});

test('posting in Vice City: the fit, the car, the boat and the night out, never a song, and Vice City people answer',async()=>{
 const SO=await import('../classic-socials.js');
 const s=vice(4);
 s.instagram={...(s.instagram||{}),username:'nova'};s.tiktok.profile={...(s.tiktok.profile||{}),username:'@nova'};
 const types=[...SO.postTypes(s,'instagram'),...SO.postTypes(s,'tiktok')];
 assert.ok(types.length>=8);
 for(const t of types){
  assert.equal(t.song,false,`${t.id} needs no song`);assert.equal(t.locked,'',`${t.id} is open`);
  assert.doesNotMatch(`${t.name} ${t.blurb} ${t.caption}`,MUSIC,t.id);
  for(const l of t.leads)assert.ok(/^(vc|sl)-/.test(l.id)&&!l.name.startsWith('vc-'),`${t.id}: ${l.id} is a named Vice City opportunity`);
 }
 let offers=0;
 for(let i=0;i<40;i++){s.star.cooldowns={};s.energy.current=999;const t=types[i%types.length];const r=SO.socialPost(s,t.app,t.id,{});if(r.offer){offers++;assert.match(r.offer.id,/^(vc|sl)-/);}}
 assert.ok(offers>0,'posts bring Vice City offers');
 // Popstar's cities keep their own kinds of post.
 const pop=vice(4);pop.star.city='poppywood';S.ensureStar(pop);
 assert.ok(SO.postTypes(pop,'tiktok').some(t=>t.id==='tt.dance'));
});
