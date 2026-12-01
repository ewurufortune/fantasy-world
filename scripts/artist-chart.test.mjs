import test from 'node:test';
import assert from 'node:assert/strict';
import {artistMomentum,closeArtistWeek,ARTIST_BOOSTS} from '../strategy/artist-chart.js';
import {recognitionMilestones} from '../strategy/recognition.js';
const milestone=recognitionMilestones.find(m=>m.tier==='legacy');
const award=(day=7)=>({id:milestone.id,title:milestone.title,year:1,day,awarded:true});
const state=()=>({day:7,seed:418,characters:[{id:'ivan',name:'Fortune'}],annualResults:[],music:{week:{streams:0,sales:0}}});
test('earned milestone attention stacks, fades, expires and ignores unsuccessful or future results',()=>{
 const s=state();s.annualResults=[award(),award(),{...award(),year:2,awarded:false},{...award(99),year:3}];
 assert.equal(artistMomentum(s).points,ARTIST_BOOSTS.legacy.points);
 s.day=42;assert.equal(artistMomentum(s).points,1500);
 s.day=77;assert.equal(artistMomentum(s).points,0);
 s.day=7;const other=recognitionMilestones.find(m=>m.tier==='breakthrough');s.annualResults.push({...award(),id:other.id});assert.equal(artistMomentum(s).points,3300);
});
test('weekly artist ranking supports entry, decline, exit, reentry and retained history',()=>{
 const s=state();s.annualResults=[award()];closeArtistWeek(s);
 assert.equal(s.music.artistChart.length,100);assert.equal(s.music.artistChart[0].name,'Fortune');
 const snapshot=structuredClone(s);closeArtistWeek(s);assert.deepEqual(s,snapshot);
 s.day=56;closeArtistWeek(s);const row=s.music.artistChart.find(r=>r.owned);assert.ok(row.rank>1);assert.equal(row.movement,'down');assert.equal(row.peak,1);
 s.day=77;closeArtistWeek(s);assert.ok(!s.music.artistChart.some(r=>r.owned));
 s.day=84;s.music.week.streams=40000000;closeArtistWeek(s);const back=s.music.artistChart.find(r=>r.owned);assert.equal(back.movement,'reentry');assert.equal(back.peak,1);assert.equal(back.weeks,3);
});
test('uses weekly totals once, not duplicated track and album rollups or lifetime fame',()=>{
 const s=state();s.music.week={streams:1000000,sales:1000};s.music.stats={track:{week:s.music.week},album:{week:s.music.week}};
 assert.equal(artistMomentum(s).musicPoints,200);s.publicProfile=100000;assert.equal(artistMomentum(s).points,200);
 const clone=JSON.parse(JSON.stringify(s));closeArtistWeek(s);closeArtistWeek(clone);assert.deepEqual(s,clone);
});
