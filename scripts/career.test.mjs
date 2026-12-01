import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const source=ts.transpileModule(fs.readFileSync(new URL('../src/career.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {initialCareer,applyCareer,qualityFromMental,releasePreview,careerChart}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('recording uses resources and mental determines fixed song quality',()=>{
 const s=initialCareer();const n=applyCareer(s,{type:'record',writtenId:'written-1'});
 assert.equal(n.cash,2400);assert.equal(n.energy,85);assert.equal(n.music[0].quality,4);
 assert.equal(qualityFromMental(0),1);assert.equal(qualityFromMental(100),5);
 assert.throws(()=>applyCareer({...s,energy:0},{type:'record',writtenId:'written-1'}));
 assert.equal(s.music.length,0);
});
test('only selected boosts consume one use, even if submitted twice',()=>{
 const s=applyCareer(initialCareer(),{type:'record',writtenId:'written-1'});
 const ids=['radio-starter','radio-starter'];const p=releasePreview(s,s.music[0],ids);
 assert.equal(p.audience,1510);
 const released=applyCareer(s,{type:'release',id:s.music[0].id,boostIds:ids});
 assert.equal(released.boosts[0].uses,1);assert.equal(released.boosts[1].uses,1);
 assert.equal(released.music[0].streams,p.streams);
 assert.throws(()=>applyCareer(released,{type:'release',id:s.music[0].id,boostIds:ids}));
});
test('base-only releases do not consume boosts; exhausted boosts cannot contribute',()=>{
 let s=applyCareer(initialCareer(),{type:'record',writtenId:'written-1'});
 s={...s,boosts:s.boosts.map(b=>({...b,uses:0}))};
 assert.equal(releasePreview(s,s.music[0],['radio-starter']).audience,10);
 const fresh=applyCareer(initialCareer(),{type:'record',writtenId:'written-1'});
 const released=applyCareer(fresh,{type:'release',id:fresh.music[0].id,boostIds:[]});
 assert.deepEqual(released.boosts,fresh.boosts);
});
test('albums require two distinct songs and use track quality; single releases remain unchanged',()=>{
 let s=applyCareer(initialCareer(),{type:'record',writtenId:'written-1'});
 assert.throws(()=>applyCareer(s,{type:'album',title:'Album',tracks:['1','1']}));
 s=applyCareer({...s,mental:100},{type:'record',writtenId:'written-2'});
 s=applyCareer(s,{type:'release',id:'1',boostIds:[]});const single=s.music[0];
 s=applyCareer(s,{type:'album',title:'Album',tracks:['1','2']});
 assert.equal(s.music[2].quality,4.5);
 s=applyCareer(s,{type:'release',id:s.music[2].id,boostIds:['radio-starter']});
 assert.deepEqual(s.music[0],single);assert.equal(s.boosts[0].uses,1);
 assert.equal(careerChart(s,'song','Artist').length,100);assert.equal(careerChart(s,'album','Artist').length,200);
 assert.ok(careerChart(s,'album','Artist').some(x=>x.player));
});
test('actions restore stats within limits, charge resources and grant usable boosts',()=>{
 let s=initialCareer();s=applyCareer(s,{type:'activity',id:'radio'});assert.equal(s.energy,85);assert.equal(s.boosts.at(-1).uses,2);
 assert.throws(()=>applyCareer(s,{type:'activity',id:'rest'}));
 s=applyCareer(s,{type:'activity',id:'unwind'});assert.equal(s.energy,80);assert.equal(s.mental,95);
 s=applyCareer(s,{type:'post',text:'New song soon!'});assert.equal(s.energy,75);assert.equal(s.boosts.at(-1).people,250);
 assert.throws(()=>applyCareer({...s,cash:0},{type:'activity',id:'unwind'}));
});

test('recordings require written songs and cannot consume a written song twice',()=>{
 const s=initialCareer();assert.equal(s.writtenSongs.length,3);
 assert.throws(()=>applyCareer(s,{type:'record',writtenId:'not-written'}));
 const recorded=applyCareer(s,{type:'record',writtenId:'written-1'});
 assert.equal(recorded.writtenSongs[0].recordedId,recorded.music[0].id);
 assert.equal(recorded.music[0].title,s.writtenSongs[0].title);
 assert.throws(()=>applyCareer(recorded,{type:'record',writtenId:'written-1'}));
 assert.equal(s.writtenSongs[0].recordedId,undefined);
});

test('booking passes are single use and a show cannot be double booked',()=>{
 const s={...initialCareer(),bookingPasses:[{id:'pass',venueId:'first-stage',reason:'Story reward',used:false}]};
 const booked=applyCareer(s,{type:'schedule-concert',passId:'pass'});
 assert.equal(booked.bookingPasses[0].used,true);assert.equal(booked.concerts[0].attendance,20);
 assert.equal(s.bookingPasses[0].used,false);
 assert.throws(()=>applyCareer(booked,{type:'schedule-concert',passId:'pass'}));
 assert.throws(()=>applyCareer(s,{type:'schedule-concert',passId:'missing'}));
});
test('performances charge once, require elapsed time, award once and restrict song choices',()=>{
 let s=applyCareer({...initialCareer(),bookingPasses:[{id:'p',venueId:'first-stage',used:false}]},{type:'schedule-concert',passId:'p'});
 const concertId=s.concerts[0].id;
 assert.throws(()=>applyCareer(s,{type:'start-performance',concertId,writtenId:'missing'},1000));
 s=applyCareer(s,{type:'start-performance',concertId,writtenId:'written-1'},1000);
 assert.equal(s.energy,95);
 assert.throws(()=>applyCareer(s,{type:'start-performance',concertId,writtenId:'written-2'},2000));
 assert.throws(()=>applyCareer(s,{type:'complete-performance',concertId},15999));
 assert.throws(()=>applyCareer(s,{type:'finish-concert',concertId}));
 s=applyCareer(s,{type:'complete-performance',concertId},16000);
 assert.equal(s.cash,2500);assert.equal(s.boosts.at(-1).people,30);assert.equal(s.boosts.at(-1).writtenSongId,'written-1');
 assert.throws(()=>applyCareer(s,{type:'complete-performance',concertId},17000));
 assert.throws(()=>applyCareer(s,{type:'start-performance',concertId,writtenId:'written-1'},18000));
 s=applyCareer(s,{type:'finish-concert',concertId});assert.equal(s.concerts[0].status,'finished');assert.equal(s.cash,2563);
 assert.throws(()=>applyCareer(s,{type:'finish-concert',concertId}));
 assert.throws(()=>applyCareer(s,{type:'start-performance',concertId,writtenId:'written-2'}));
});
test('song-specific live reach cannot leak into other singles or all album tracks',()=>{
 let s=applyCareer(initialCareer(),{type:'record',writtenId:'written-1'});
 s=applyCareer(s,{type:'record',writtenId:'written-2'});
 s=applyCareer(s,{type:'album',title:'Debut',tracks:['1','2']});
 s={...s,boosts:[{id:'live',reason:'First Light live',people:1000,uses:1,writtenSongId:'written-1'}]};
 assert.equal(releasePreview(s,s.music[1],['live']).audience,10);
 assert.equal(releasePreview(s,s.music[0],['live']).audience,1010);
 assert.equal(releasePreview(s,s.music[2],['live']).streams,Math.round((20+1000)*1.68));
 const other=applyCareer(s,{type:'release',id:'2',boostIds:['live']});assert.equal(other.boosts[0].uses,1);
 const matching=applyCareer(other,{type:'release',id:'1',boostIds:['live']});assert.equal(matching.boosts[0].uses,0);
});
test('larger audiences increase live rewards and the set ends at its song limit',()=>{
 let s=applyCareer({...initialCareer(),baseReach:10000,bookingPasses:[{id:'p',venueId:'first-stage',used:false}]},{type:'schedule-concert',passId:'p'});
 const concertId=s.concerts[0].id;assert.equal(s.concerts[0].attendance,80);
 for(const w of s.writtenSongs){s=applyCareer(s,{type:'start-performance',concertId,writtenId:w.id},0);s=applyCareer(s,{type:'complete-performance',concertId},15000);}
 assert.equal(s.concerts[0].status,'finished');assert.equal(s.concerts[0].earnedCash,306);assert.equal(s.concerts[0].earnedReach,360);assert.equal(s.cash,2806);
 assert.throws(()=>applyCareer(s,{type:'finish-concert',concertId}));
});
