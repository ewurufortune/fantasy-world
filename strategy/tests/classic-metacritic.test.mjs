import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as A from '../classic-apps.js';
import * as MC from '../classic-metacritic.js';
import * as M from '../classic-market.js';

const game=()=>C.createClassicGame({name:'Nova',seed:7,startDate:'2026-01-05T12:00:00Z'});
const share=(xs,f)=>xs.filter(f).length/xs.length;

test('NPC albums spread like real Metacritic: mostly 60 to 85, 90+ and under 40 both rare',()=>{
 const s=game();for(let i=0;i<40;i++){s.energy.current=100;C.nextWeek(s);}
 const scores=s.npcPackages.released.filter(p=>p.type==='Album').map(p=>p.criticScore);
 assert.ok(scores.length>150&&scores.every(x=>x>0),'every album, launch catalogue included, has a Metascore');
 assert.ok(share(scores,x=>x>=60&&x<=85)>.75,'most land between 60 and 85');
 assert.ok(share(scores,x=>x>=90)<.03,'90+ is rare');
 assert.ok(share(scores,x=>x<40)<.03,'under 40 is rare');
});

test('review counts follow fame: a newcomer gets a handful, a star 30+',()=>{
 const small=MC.publishScores(70,{kind:'Album',fans:3000,key:'a'}),big=MC.publishScores(70,{kind:'Album',fans:2e8,key:'b'});
 assert.ok(small.criticCount>=4&&small.criticCount<=9,`newcomer: ${small.criticCount}`);
 assert.ok(big.criticCount>=30,`star: ${big.criticCount}`);
 assert.ok(big.userRatings>small.userRatings*50);
});

test('even a maxed-out album rarely tops 90, and the descriptors match Metacritic',()=>{
 const xs=Array.from({length:2000},(_,i)=>MC.publishScores(110,{kind:'Album',fans:5e7,key:`m${i}`}).criticScore);
 assert.ok(share(xs,x=>x>=90)<.25&&share(xs,x=>x>=80)>.6);
 assert.equal(MC.verdict(81).label,'Universal acclaim');assert.equal(MC.verdict(61).label,'Generally favorable');
 assert.equal(MC.verdict(60).label,'Mixed or average');assert.equal(MC.verdict(39).label,'Generally unfavorable');
});

test('published scores never move sales: quality reads craft',()=>{
 const s=game();s.energy.current=100;const t=C.createTrack(s,'Same Song');C.releaseTrack(s,t.id);
 const before=M.quality(t);t.criticScore=12;t.audienceScore=12;
 assert.equal(M.quality(t),before);
});

test('the site lists albums with their review panel; songs stay off the charts',()=>{
 const s=game();const m=A.metacritic(s);
 assert.ok(m.newReleases.length&&m.newReleases.every(r=>r.type==='Album'));
 assert.ok(m.bestOfYear.every(r=>r.criticCount>=7));
 const d=A.releaseDetail(s,m.newReleases[0].id);
 assert.ok(d.reviews.length>=4&&d.reviews.length<=8&&d.reviews.every(r=>r.outlet&&r.quote&&r.score>0));
 assert.equal(d.split.total,d.criticCount);
});

test('an old save keeps its sales and gets realistic reviews',()=>{
 const s=game();s.energy.current=100;const t=C.createTrack(s,'Old');C.releaseTrack(s,t.id);
 for(const k of ['craft','criticCount','userRatings','metaV'])delete t[k];
 t.criticScore=100;t.audienceScore=96;
 C.normalizeClassic(s);
 assert.equal(t.craft,98);assert.equal(t.metaV,2);assert.ok(t.criticScore<100);
});
