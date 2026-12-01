import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../strategy/classic.js';
import * as M from '../strategy/classic-chart-moments.js';
import {setAudience} from '../strategy/classic-market.js';

function career(people=20e6){
 const s=C.createClassicGame({name:'Nova'});
 setAudience(s,people);s.energy.current=999;s.energy.max=999;
 C.createTrack(s,'Midnight Static');const id=s.packages.unreleased.at(-1).id;
 return {s,id};
}
const last=a=>a[a.length-1];
const week=s=>{const r=C.nextWeek(s);const m=M.recordWeek(s,r);s.energy.current=999;return {r,m};};

test('records one history entry per tracking week and builds a chart run',()=>{
 const {s,id}=career();C.releaseTrack(s,id);
 for(let i=0;i<6;i++)week(s);
 week(s);
 const run=M.chartRun(s,id);
 assert.equal(run.points.length,7);
 assert.deepEqual(run.points.map(p=>p.week),[1,2,3,4,5,6,7]);
 const charted=run.points.filter(p=>p.position);
 assert.equal(run.weeksOnChart,charted.length);
 assert.equal(run.peak,Math.min(...charted.map(p=>p.position)));
 assert.equal(run.weeksAtOne,charted.filter(p=>p.position===1).length);
 // Recording the same week twice does not duplicate it.
 M.recordWeek(s,null);
 assert.equal(M.chartRun(s,id).points.length,7);
});

test('first-week tracker follows the engine projection, day by day',()=>{
 const {s,id}=career();C.releaseTrack(s,id);
 const t=M.firstWeek(s,id);
 assert.ok(t.cumulative,'reads p.sales.firstWeek');
 assert.equal(t.days.length,7);
 for(let i=1;i<t.days.length;i++)assert.ok(t.days[i].mid>=t.days[i-1].mid,'cumulative days rise');
 const fw=C.findPackage(s,id).sales.firstWeek;
 assert.equal(t.final.low,fw.days.at(-1).low);
 assert.ok(t.position===null||t.position>=1);
 // Projections do not change the real game.
 assert.equal(M.trackingReleases(s).length,1);
 week(s);
 assert.equal(M.trackingReleases(s).length,0);
});

test('without engine data the projections narrow and land near the real week',()=>{
 const {s,id}=career();C.releaseTrack(s,id);
 const p=C.findPackage(s,id);p.sales.firstWeek=null;
 const t=M.firstWeek(s,id);
 assert.equal(t.days.length,5);assert.ok(!t.cumulative);
 const spreads=t.days.map(d=>(d.high-d.low)/d.mid);
 for(let i=1;i<spreads.length;i++)assert.ok(spreads[i]<spreads[i-1],'range narrows');
 const {r}=week(s);
 const actual=last(C.findPackage(s,id).weeklySales);
 assert.ok(Math.abs(t.final.mid-actual)/actual<.1,`final projection ${t.final.mid} near actual ${actual}`);
 assert.equal(Math.round(t.split.reduce((a,x)=>a+x.value,0)),Math.round(t.final.mid));
});

test('album splits add up to the units and use pure / stream / track',()=>{
 const split=M.unitSplit({id:'a',type:'Album',hype:100,criticScore:80},123456,3);
 assert.deepEqual(split.map(x=>x.key),['pure','stream','track']);
 assert.equal(split.reduce((a,x)=>a+x.value,0),123456);
 assert.ok(Math.abs(split.reduce((a,x)=>a+x.share,0)-1)<1e-9);
});

test('a debut gets a chart reveal with a window around the entry and a post',()=>{
 const {s,id}=career();C.releaseTrack(s,id);
 const {m}=week(s);
 const p=C.findPackage(s,id);
 if(p.currentPosition>100){assert.equal(m.reveal,null);return;}
 assert.ok(m.reveal);
 assert.equal(m.reveal.focus.id,id);
 assert.ok(['NEW','DEBUTS AT #1'].includes(m.reveal.focus.badge.label));
 assert.ok(m.reveal.rows.some(r=>r.id===id));
 assert.ok(m.reveal.rows.length>=5&&m.reveal.rows.length<=10);
 assert.match(m.reveal.post.text,/debuts at #\d+ on the Hot 100/);
});

test('badges read like chart news',()=>{
 assert.equal(M.badgeFor({rank:1,movement:'new'}).label,'DEBUTS AT #1');
 assert.equal(M.badgeFor({rank:1,last:1,movement:'same'}).label,'STAYS #1');
 assert.equal(M.badgeFor({rank:1,last:4,movement:'up'},2).label,'BACK TO #1');
 assert.equal(M.badgeFor({rank:1,last:4,movement:'up'},1).label,'▲ 3 TO #1');
 assert.equal(M.badgeFor({rank:12,last:30,movement:'up'}).label,'▲ 18');
 assert.equal(M.badgeFor({rank:40,movement:'reentry'}).label,'RE-ENTRY');
});

test('each plaque is presented once',()=>{
 const {s,id}=career(40e6);C.releaseTrack(s,id);
 let found=[];
 for(let i=0;i<16&&!found.length;i++)found=week(s).m.plaques;
 assert.ok(found.length,'a big hit earns a plaque');
 assert.ok(['Gold','Platinum','Diamond'].includes(found[0].level));
 M.markPlaquesSeen(s,found.map(p=>p.key));
 assert.equal(M.newPlaques(s).filter(p=>found.some(f=>f.key===p.key)).length,0);
 assert.ok(M.plaqueList(s).length>=found.length);
});

test('engine contract fields win when present',()=>{
 const {s,id}=career();C.releaseTrack(s,id);
 const p=C.findPackage(s,id);
 const row=(week,position,points)=>({week,weekOut:week,position,days:[],points,streams:{premium:points*.6,free:points*.4,total:points},downloads:10,radio:{audience:1000}});
 p.sales={kind:'song',weeks:[row(1,9,1000),row(2,1,2000)],firstWeek:{metric:'points',projected:{low:900,high:1100},days:['Fri','Sat','Sun','Mon','Tue','Wed','Thu'].map((day,i)=>({day,low:100*(i+1),high:150*(i+1)})),final:null}};
 const run=M.chartRun(s,id);
 assert.equal(run.peak,1);assert.equal(run.debut,9);assert.equal(run.weeksAtOne,1);assert.equal(run.points[1].units,2000);
 const t=M.firstWeek(s,id,()=>({units:0,position:3}));
 assert.equal(t.days.length,7);assert.ok(t.cumulative);assert.equal(t.position,3);
 assert.deepEqual(t.split.map(x=>x.key),['stream','radio','download']);
 s.sales={certifications:[{id:'c1',packageId:id,name:'Midnight Static',kind:'song',level:'Gold',times:1,units:5e5,week:2},{id:'c2',packageId:id,name:'Midnight Static',kind:'song',level:'Platinum',times:1,units:1e6,week:4}]};
 assert.deepEqual(M.newPlaques(s).map(x=>x.key).sort(),['c1','c2']);
 assert.deepEqual(M.plaqueWall(s).map(x=>x.level),['Platinum']);
});

test('compact numbers',()=>{
 assert.equal(M.compact(985),'985');
 assert.equal(M.compact(85200),'85.2K');
 assert.equal(M.compact(100000),'100K');
 assert.equal(M.compact(1250000),'1.25M');
});
