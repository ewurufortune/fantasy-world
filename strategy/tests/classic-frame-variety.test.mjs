import test from 'node:test';
import assert from 'node:assert/strict';
import {varyFrame} from '../classic-frame-variety.js';

let seed=1;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const party={kind:'igStory',beats:[{action:47}],caption:'what a night',tag:'Velour',comments:['invite me next time 😩','omg where is this','the vibes are immaculate']};
const run=(spec,ctxs)=>{const history=[],out=[];for(const ctx of ctxs){const v=varyFrame(spec,ctx,history,rng);history.push(v.record);out.push(v);}return out;};

test('the same opportunity twice in a row never plays the same frame',()=>{
 for(let i=0;i<40;i++){
  const [a,b]=run(party,[{family:'offer:party',swap:'party',place:'club',placeName:'Velour'},{family:'offer:party',swap:'party',place:'studio',placeName:'Starlight Studios'}]);
  assert.notDeepEqual([b.spec.kind,b.spec.caption,b.spec.title],[a.spec.kind,a.spec.caption,a.spec.title]);
  assert.deepEqual(b.spec.beats,party.beats,'the character still does the same thing');
  assert.notEqual(b.spec.comments[1],a.spec.comments[0]);
  assert.equal(b.again,'kind');
 }
});

test('words that used to repeat rotate and never show the same pick back to back',()=>{
 const tv={kind:'tv',beats:[],title:'Tonight',sub:'special guest',lines:['coming up after the break','the interview everyone\'s talking about'],comments:['a','b','c']};
 const plays=run(tv,Array.from({length:12},()=>({family:'offer:tv'})));
 for(let i=1;i<plays.length;i++){
  assert.notEqual(plays[i].record.picks.title,plays[i-1].record.picks.title);
  assert.notEqual(plays[i].record.picks.lines,plays[i-1].record.picks.lines);
 }
 assert.ok(new Set(plays.map(p=>p.spec.title)).size>2);
 const shows=run({kind:'fancam',beats:[],caption:'{name} live. SXSW',lines:['THEY\'RE ON','THE VOCALS','THE BOW 😭'],comments:['x']},[{family:'a'},{family:'a'},{family:'a'}]);
 assert.ok(shows.every(p=>p.spec.caption.includes('SXSW')),'the venue survives a new caption');
});

test('the same place or the same person straight after is acknowledged',()=>{
 const post={kind:'igPost',beats:[],caption:'fit check',comments:['a','b','c']};
 const [,again]=run(post,[{family:'one',place:'club',placeName:'Velour'},{family:'two',place:'club',placeName:'Velour'}]);
 assert.equal(again.again,'place');assert.match(again.spec.caption,/Velour/);assert.match(again.spec.comments[0],/Velour/);
 const pap={kind:'paparazzi',beats:[],title:'{name} And {with}: It\'s Official?',sub:'Spotted on a date and looking very cosy',lines:[],comments:[]};
 const [,date]=run(pap,[{family:'offer:date',with:'Tate'},{family:'social:photo',with:'Tate'}]);
 assert.equal(date.again,'with');assert.match(date.spec.title,/\{with\}/);assert.match(date.spec.comments[0],/\{with\}|them two/);
 const [first]=run(pap,[{family:'offer:date',with:'Tate'}]);
 assert.equal(first.again,null);
});

test('frames without stock words keep them',()=>{
 const unique={kind:'studio',beats:[],title:'booth freestyle',sub:'no lyrics, no notes, one go',comments:['did you write that just now??']};
 const [v]=run(unique,[{family:'move:studio.freestyle'}]);
 assert.equal(v.spec.title,unique.title);assert.equal(v.spec.sub,unique.sub);assert.ok(v.spec.comments.includes('did you write that just now??'));
});
