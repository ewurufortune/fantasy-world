import test from 'node:test';import assert from 'node:assert/strict';
import {projectRequirements,recordReview} from '../project-requirements.js';
import {recognitionMilestones} from '../recognition.js';
import {resolveAnnual} from '../annual.js';
import {releaseRecord} from '../../src/music/catalog.mjs';
const goal=name=>recognitionMilestones.find(o=>o.title===name);
const album=(id,day,score)=>({id,name:id,kind:'album',releasedDay:day,reviewScore:score});
test('album award requires one released, well-reviewed album from the award year',()=>{
 const o=goal('Grammy Awards — Album of the Year'),s={day:425,musicCatalog:[album('Old',300,9),album('Draft',null,9),album('Weak',410,6),album('Future',426,9)]};
 assert.equal(projectRequirements(s,o)[0].met,false);
 s.musicCatalog.push(album('Current',400,8));const c=projectRequirements(s,o)[0];assert.equal(c.met,true);assert.equal(c.works[0].name,'Current');
 s.day=731;assert.equal(projectRequirements(s,o)[0].met,false);
});
test('all conditions must belong to the same qualifying shows and tracks',()=>{
 const o=goal('Apple Music Super Bowl Halftime Show'),s={day:100,musicCatalog:[1,2,3].map(id=>({id,kind:'track',name:'Track '+id,releasedDay:1})),music:{stats:{1:{total:{streams:3000000}}}},performances:[{id:1,name:'Test',results:[{day:90,venue:'v',name:'Venue',rating:9,capacity:20000,attendance:1000},{day:91,rating:9,capacity:100,attendance:100}]}]};
 const checks=projectRequirements(s,o);assert.equal(checks[0].met,false);assert.equal(checks[1].met,false);
 for(const id of [2,3])s.music.stats[id]={total:{streams:1000000}};
 s.performances[0].results=[1,2,3].map(day=>({day,venue:String(day),name:'Arena',capacity:20000,attendance:17000,rating:8}));assert.ok(projectRequirements(s,o).every(c=>c.met));
});
test('tour gate excludes single shows, unfinished and cancelled tours; uses weighted occupancy',()=>{
 const o={projects:[{type:'tour',stops:3,occupancy:.7,rating:7.5}]},t={id:1,name:'Tour',venues:['a','b','c'],status:'active',results:[{day:10,capacity:100,attendance:100,rating:9},{day:11,capacity:100,attendance:100,rating:9},{day:12,capacity:10000,attendance:100,rating:9}]},s={day:20,performances:[t]};
 assert.equal(projectRequirements(s,o)[0].met,false);t.status='completed';assert.equal(projectRequirements(s,o)[0].met,false);t.results[2].attendance=8000;assert.equal(projectRequirements(s,o)[0].met,true);t.status='cancelled';assert.equal(projectRequirements(s,o)[0].met,false);
});
test('reviews depend on album tracks and freeze at release',()=>{
 const s={day:0,seed:42,musicCatalog:[{id:'track',name:'Song',kind:'track',quality:.85,releasedDay:null,productionState:'ready'},{id:'album',name:'Album',kind:'album',quality:1.15,trackIds:['track'],releasedDay:null,productionState:'ready'}]},a=s.musicCatalog[1];
 const low=recordReview(s,a);s.musicCatalog[0].quality=1.15;assert.ok(recordReview(s,a)>low);
 releaseRecord(s,'album');const score=a.reviewScore;assert.ok(Number.isFinite(s.musicCatalog[0].reviewScore));s.musicCatalog[0].quality=.5;assert.equal(recordReview(s,a),score);assert.equal(recordReview(JSON.parse(JSON.stringify(s)),a),score);
});
test('awards retain the eligible project rather than taking its name from mutable catalog data',()=>{
 const o=goal('Grammy Awards — Album of the Year'),s={day:o.deadline,annualResults:[],milestoneYear:1,objectives:{},characters:[],groups:[],musicCatalog:[album('My Album',1,9)]},events=[];
 resolveAnnual(s,[o],projectRequirements,(_s,type,title,detail,extra)=>events.push(extra));assert.equal(s.annualResults[0].awarded,true);assert.equal(events[0].works[0].name,'My Album');s.musicCatalog[0].name='Changed';assert.equal(s.annualResults[0].works[0].name,'My Album');
});
test('solo recording awards need a released solo track; live shows cannot substitute',()=>{
 const o=goal('Grammy Awards — Best Pop Solo Performance'),s={day:100,musicCatalog:[],performances:[{results:[{day:90,capacity:10000,attendance:9000,rating:9}]}]};
 assert.equal(projectRequirements(s,o)[0].met,false);
 const r={id:'song',name:'Solo',kind:'track',releasedDay:20,reviewScore:8,featuredArtists:[{id:'guest'}]};s.musicCatalog.push(r);assert.equal(projectRequirements(s,o)[0].met,false);
 r.featuredArtists=[];assert.equal(projectRequirements(s,o)[0].met,true);r.releasedDay=null;assert.equal(projectRequirements(s,o)[0].met,false);
});
test('duo recording awards need a featured artist on the eligible recording',()=>{
 const o=goal('Grammy Awards — Best Pop Duo/Group Performance'),r={id:'song',name:'Together',kind:'track',releasedDay:20,reviewScore:8},s={day:100,musicCatalog:[r]};
 assert.equal(projectRequirements(s,o)[0].met,false);r.featuredArtists=[{id:'guest'}];assert.equal(projectRequirements(s,o)[0].met,true);
});
test('all album and recording performance awards have music gates, not concert substitutes',()=>{
 for(const o of recognitionMilestones.filter(o=>o.title.includes('Awards —')&&/Album|Best .*Performance|Best .*Recording|Best .*Song/.test(o.title))){assert.ok(o.projects.some(r=>r.type==='record'),o.title);assert.ok(!o.projects.some(r=>r.type==='show'),o.title);}
});
test('live bookings require actual completed live work and leave unrelated honors alone',()=>{
 for(const title of ['BBC Radio 1 Live Lounge','Victoria\'s Secret Fashion Show Performance','Saturday Night Live Musical Guest','Las Vegas Residency','Wembley Stadium Headline Concert']){const o=goal(title);assert.ok(o.projects.some(r=>['show','tour'].includes(r.type)),title);assert.ok(projectRequirements({day:200,musicCatalog:[],performances:[]},o).some(r=>!r.met),title);}
 for(const title of ['Vogue Cover','Met Gala Invitation','BET Awards — Humanitarian Award'])assert.equal(goal(title).projects.length,0,title);
});
test('stadium headline experience needs suitably sized venues at every tour stop',()=>{
 const o=goal('Wembley Stadium Headline Concert'),rule=o.projects.find(r=>r.type==='tour');assert.equal(rule.capacity,10000);
 const t={id:'tour',name:'Tour',status:'completed',venues:['a','b','c','d','e'],results:Array.from({length:5},(_,i)=>({day:i+1,capacity:500,attendance:500,rating:9}))},s={day:10,performances:[t]};
 assert.equal(projectRequirements(s,{projects:[rule]})[0].met,false);t.results.forEach(r=>{r.capacity=10000;r.attendance=9000;});assert.equal(projectRequirements(s,{projects:[rule]})[0].met,true);
 assert.ok(goal('UEFA Champions League Final Kick Off Show').projects.some(r=>r.type==='show'));
});
test('repeatable awards need this year’s shows and tours; career honors accept any year',()=>{
 const show={projects:[{type:'show',count:1}]},tour={projects:[{type:'tour',stops:3}]},result=day=>({day,venue:'v'+day,name:'Hall',capacity:1000,attendance:1000,rating:8});
 const s={day:400,performances:[{id:1,name:'Old tour',status:'completed',venues:['a','b','c'],results:[result(300),result(303),result(306)]}]};
 for(const o of [show,tour]){assert.equal(projectRequirements(s,o)[0].met,false);assert.equal(projectRequirements(s,{...o,once:true})[0].met,true);}
 assert.match(projectRequirements(s,show)[0].label,/this year/);
 s.performances.push({id:2,name:'New tour',status:'completed',venues:['d','e','f'],results:[result(364),result(367),result(370)]});
 assert.equal(projectRequirements(s,tour)[0].met,true,'a tour ending this year counts');
 assert.equal(projectRequirements(s,show)[0].met,true);
});
