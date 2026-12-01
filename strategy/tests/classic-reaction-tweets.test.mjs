import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as D from '../classic-drama.js';
import * as K from '../classic-drama-cards.js';
import * as X from '../classic-reaction-tweets.js';

const game=()=>{const s=C.createClassicGame({name:'Nova Reyes',seed:3,startDate:'2026-01-05T12:00:00Z'});S.ensureStar(s);D.ensureDrama(s);return s;};
const story=(scene,facts)=>({kind:'story',scene,facts});
const SAMPLES=[
 {kind:'feud-reply',who:{name:'Kira Lane'},clap:'studio.diss',track:'Kira Who?',landed:true,score:20},
 {kind:'feud-reply',who:{name:'Kira Lane'},clap:'home.highroad',landed:false,score:-10},
 {kind:'fameLoss',why:'you missed a booking'},
 story('regime-backlash',{ruler:'General Oduya',occasion:'70th birthday',country:'Valdoria'}),
 ...['back','curse','sing','froze'].map(pick=>story('thrown-result',{thing:'shoe',pick,ok:pick==='back'})),
 story('feat-stood',{who:{name:'Big Tey'},trackTitle:'Run It'}),
 ...['posts-forgiven','posts-noshow','posts-denied','posts-deleted'].map(sc=>story(sc,{what:'some very bad jokes'})),
 ...['hoax-live','hoax-cryptic','hoax-memes','rehab-meltdown'].map(sc=>story(sc,{})),
 ...['viral-ride','viral-quiet','viral-license'].map(sc=>story(sc,{clip:'you laughing so hard you fell off a stool mid-interview'})),
 story('tellall-faded',{book:'Velvet Lies',who:{name:'Dre'}}),
];

test('reactions from the public play as an X feed: press first, both sides, the facts filled in',()=>{
 const s=game();
 for(const raw of SAMPLES){
  const n=D.addNotice(s,{...raw}),f=X.reactionFeed(s,n),what=`${n.kind}/${n.scene||''}`;
  assert.ok(f,`${what} has a feed`);
  assert.ok(f.posts.length>=4&&f.posts.length<=7,`${what}: ${f.posts.length} posts`);
  assert.equal(f.posts[0].role,'press',`${what} opens with the press`);
  assert.ok(f.posts.some(p=>p.side==='good')&&f.posts.some(p=>p.side==='bad'),`${what} has both sides`);
  const main=f.mood==='mixed'?null:f.mood;
  if(main)assert.ok(f.posts.filter(p=>p.side===main).length>f.posts.length/2,`${what} is mostly ${main}`);
  assert.equal(new Set(f.posts.map(p=>p.handle)).size,f.posts.length,`${what}: nobody posts twice`);
  for(const p of [f.topic,...f.posts.map(p=>p.content)])assert.doesNotMatch(p,/undefined|NaN|\{\w+\}/,`${what}: ${p}`);
  assert.deepEqual(X.reactionFeed(s,n),f,`${what} is the same feed every time`);
  assert.ok(K.noticeScene(s,n),`${what} still has a scene to fall back on`);
 }
});

test('a feud round you ignored, a truce, and storylines asking you something stay in person',()=>{
 const s=game();
 assert.equal(X.reactionFeed(s,{kind:'feud-reply',who:{name:'Kira'},ignored:true}),null);
 assert.equal(X.reactionFeed(s,{kind:'feud-reply',who:{name:'Kira'},clap:'truce',landed:true}),null);
 assert.equal(X.reactionFeed(s,story('posts-ask',{})),null);
 assert.equal(X.reactionFeed(s,{kind:'lawsuit'}),null);
});

test('the posts land on your X timeline once',()=>{
 const s=game(),n=D.addNotice(s,{...SAMPLES[0]}),before=s.social.tweets.length;
 const f=X.postReactions(s,n);
 assert.equal(s.social.tweets.length,Math.min(120,before+f.posts.length));
 assert.equal(s.social.tweets[0].id,f.posts[0].id);
 X.postReactions(s,n);
 assert.equal(s.social.tweets.length,Math.min(120,before+f.posts.length),'not twice');
});
