import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../classic-sales.js';

test('album units follow the Billboard ratios',()=>{
 const u=S.albumUnits({pure:1000,trackDownloads:5000,premium:2_000_000,free:2_500_000});
 assert.deepEqual(u,{units:1000+500+2000+1000,pure:1000,trackUnits:500,streamUnits:3000});
});

test('song points weigh streams, radio and downloads',()=>{
 assert.equal(S.songPoints({premium:1000,free:1000,radio:1000,downloads:10}),1000+500+350+1500);
});

test('certifications climb from Gold to multi-Platinum to Diamond',()=>{
 assert.equal(S.certificationFor(499999),null);
 assert.deepEqual(S.certificationFor(500000),{level:'Gold',times:1,units:500000});
 assert.equal(S.certificationName(S.certificationFor(3_200_000)),'3× Platinum');
 assert.equal(S.certificationFor(12_000_000).level,'Diamond');
 assert.equal(S.songCertUnits({streams:150_000,downloads:10}),1010);
 assert.equal(S.albumCertUnits({pure:10,trackDownloads:100,streams:15000}),30);
});

test('tracking weeks run Friday to Thursday with the chart on the Tuesday after',()=>{
 const w=S.trackingWeek('2026-11-10T12:00:00Z');// a Tuesday
 assert.equal(w.start,'2026-11-06');
 assert.equal(w.end,'2026-11-12');
 assert.equal(w.chartDate,'2026-11-17');
 assert.deepEqual(w.days.map(d=>d.day),S.DAYS);
 assert.equal(S.trackingWeek('2026-11-06T01:00:00Z').start,'2026-11-06');
});

test('a week splits into seven days that add back up, front-loaded on release',()=>{
 const d=S.splitDays(1001,true);
 assert.equal(d.length,7);
 assert.equal(d.reduce((a,b)=>a+b,0),1001);
 assert.ok(d[0]>d[6]);
});

test('listeners by city add up and genres tilt them',()=>{
 const pop=S.listenersByCity(1_000_000,'Pop'),latin=S.listenersByCity(1_000_000,'Latin');
 assert.ok(Math.abs(pop.reduce((t,c)=>t+c.listeners,0)-1_000_000)<50);
 assert.equal(latin[0].city,'Mexico City');
});

test('momentum reads as words, not a number',()=>{
 assert.equal(S.momentumLabel(1).label,'Steady');
 assert.equal(S.momentumLabel(2.5).label,'On fire');
 assert.equal(S.momentumLabel(.3).label,'Ice cold');
});

test('empty shapes carry the documented fields',()=>{
 const song=S.emptyPackageSales('song');
 assert.equal(song.chart.name,'hot100');
 assert.ok(song.buzz&&song.radio&&song.totals.streams);
 assert.equal(S.emptyPackageSales('tour').shows.length,0);
 assert.equal(S.emptyPlayerSales().momentum.value,1);
});
