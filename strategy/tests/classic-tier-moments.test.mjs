import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as T from '../classic-tier-moments.js';

const game=()=>{const s=C.createClassicGame({name:'Nova',seed:7,startDate:'2026-01-05T12:00:00Z'});return s;};
// Average level → grade: 1 Unknown, 2 E, 3 D, 4 C, 6 B, 8 A, 10 S. XP for level n is 100·n·(n−1).
const XP={1:0,2:200,3:600,4:1200,6:3000,8:5600,10:9000};
const at=(s,level)=>{s.star.xp={fame:XP[level],celebrity:XP[level],starQuality:XP[level]};return s;};

test('the first look at a save starts at its tier without celebrating',()=>{
 const s=at(game(),6);
 assert.equal(T.observe(s),null);
 assert.deepEqual(s.tierMoments,{best:4,now:4,queue:[],ladder:2});
 assert.equal(T.pending(s),null);
});

test('reaching a new tier queues one celebration with the words for it',()=>{
 const s=game();T.observe(s);
 at(s,3);const m=T.observe(s);
 assert.equal(m.kind,'up');assert.equal(m.rank,2);
 const p=T.pending(s);
 assert.equal(p.headline,'You are now a D-list celebrity');
 assert.equal(p.name,'D-list');assert.equal(p.fromName,'Unknown');assert.ok(p.unlocks.length);
 assert.equal(T.headline(5),'You are now an A-list celebrity');assert.equal(T.headline(1),'You are now an E-list celebrity');
 T.dismiss(s);assert.equal(T.pending(s),null);
});

test('the same tier is never celebrated twice, even after observing again',()=>{
 const s=game();T.observe(s);at(s,4);T.observe(s);
 assert.equal(T.observe(s),null);assert.equal(T.observe(s),null);
 assert.equal(s.tierMoments.queue.length,1);
});

test('falling back is a small note and climbing back to a tier you had is not celebrated again',()=>{
 const s=game();T.observe(s);at(s,6);T.observe(s);T.dismiss(s);
 at(s,4);const down=T.observe(s);
 assert.equal(down.kind,'down');assert.equal(T.pending(s).bestName,'B-list');assert.equal(T.pending(s).name,'C-list');
 T.dismiss(s);
 at(s,6);assert.equal(T.observe(s),null);assert.equal(T.pending(s),null);
 // Beating your best is celebrated.
 at(s,8);assert.equal(T.observe(s).rank,5);
});

test('an unseen fall note goes away when you climb back before seeing it',()=>{
 const s=game();T.observe(s);at(s,6);T.observe(s);T.dismiss(s);
 at(s,4);T.observe(s);at(s,6);T.observe(s);
 assert.equal(T.pending(s),null);
});

test('jumping several tiers at once is one moment for the highest one',()=>{
 const s=game();T.observe(s);
 at(s,4);T.observe(s);at(s,8);T.observe(s);
 assert.equal(s.tierMoments.queue.length,1);
 const p=T.pending(s);assert.equal(p.name,'A-list');assert.equal(p.fromName,'Unknown');assert.equal(p.skipped,4);
});

test('a new tier is posted on X when the feed exists',()=>{
 const s=game();T.observe(s);const before=s.social.tweets.length;
 at(s,4);T.observe(s);
 assert.equal(s.social.tweets.length,before+1);
 assert.match(s.social.tweets[0].content,/Nova has made the C-list/);
});

test('every tier has its words',()=>{
 for(let r=1;r<=T.MAX_RANK;r++){const i=T.TIER_INFO[r];assert.ok(i.name&&i.title&&i.unlocks.length,`rank ${r}`);}
});

test('reaching E-list is its own moment, before D-list',()=>{
 const s=game();T.observe(s);
 at(s,2);assert.equal(T.observe(s).rank,1);assert.equal(T.pending(s).name,'E-list');
});

test('a save from before the E-list keeps its tier ranks',()=>{
 const s=at(game(),6);s.tierMoments={best:3,now:3,queue:[{kind:'down',rank:2,from:3,best:3,week:1}]};
 assert.equal(T.observe(s),null);
 assert.equal(s.tierMoments.best,4);assert.equal(s.tierMoments.ladder,2);assert.equal(T.pending(s).name,'C-list');
});
