import test from 'node:test';
import assert from 'node:assert/strict';
import {sceneCamera,conversationScreenX} from '../src/scene-camera.mjs';
test('portrait and landscape cameras fill the viewport without exposing edges',()=>{
 for(const [w,h] of [[393,600],[393,420],[1000,350]])for(const focus of [-200,300,960,1800,2300]){
  const c=sceneCamera(w,h,focus,650);
  assert.ok(c.scale*1920>=w&&c.scale*1080>=h);
  assert.ok(c.x<=0&&c.y<=0);
  assert.ok(c.x+c.scale*1920>=w-1e-8&&c.y+c.scale*1080>=h-1e-8);
 }
});
test('camera pans from left speaker to right speaker',()=>{
 assert.ok(sceneCamera(393,600,450).x>sceneCamera(393,600,1450).x);
});

test('conversation framing leaves space toward the listener on either side',()=>{
 for(const [speaker,listener,expected] of [[700,1300,.25],[1300,700,.75]]){
  const anchor=conversationScreenX(speaker,listener);
  assert.equal(anchor,expected);
  const camera=sceneCamera(393,852,speaker,540,anchor);
  assert.ok(Math.abs((speaker*camera.scale+camera.x)/393-expected)<1e-8);
 }
 assert.equal(conversationScreenX(960,undefined,true),.75);
 assert.equal(conversationScreenX(960,undefined,false),.25);
});

import {stickVector,moveInStudio,nearRecordingChair} from '../src/studio-movement.mjs';
test('analog stick has a deadzone, walks gently and runs at the outer edge',()=>{
 assert.deepEqual(stickVector(2,1),{x:0,y:0,running:false});
 const walk=stickVector(20,0),run=stickVector(42,0);
 assert.equal(walk.running,false);assert.equal(run.running,true);
 const p={x:800,y:970};
 assert.ok(moveInStudio(p,run,1).x>moveInStudio(p,walk,1).x);
 assert.equal(moveInStudio(p,stickVector(-42,0),1).x,540);
 assert.deepEqual(moveInStudio(p,stickVector(0,0),1),p);
 const edge=moveInStudio({x:1799,y:1009},stickVector(100,100),1);
 assert.equal(edge.x,1800);assert.equal(edge.y,1010);
});
test('recording is available only within the chair interaction radius',()=>{
 const chair={x:345,y:970};
 assert.equal(nearRecordingChair({x:735,y:970},chair),false);
 assert.equal(nearRecordingChair({x:545,y:970},chair),true);
 assert.equal(nearRecordingChair({x:546,y:970},chair),false);
 assert.equal(nearRecordingChair(chair,chair),true);
});

import {studioDrawOrder} from '../src/studio-movement.mjs';
test('studio props occlude a player behind them and move behind a player in front',()=>{
 const order=['Bed','Desk chair','@maya','@jordan','Home studio desk'];
 const props=[{name:'Bed',y:565,height:470},{name:'Desk chair',y:580,height:380},{name:'Home studio desk',y:675,height:355}];
 const behind=studioDrawOrder(order,props,1029),front=studioDrawOrder(order,props,1031);
 assert.ok(behind.indexOf('@maya')<behind.indexOf('Home studio desk'));
 assert.ok(front.indexOf('@maya')>front.indexOf('Home studio desk'));
 for(const x of [100,350,960,1600,1800]){
  const c=sceneCamera(393,852,x,540,.5),screen=x*c.scale+c.x;
  assert.ok(screen>0&&screen<393);
 }
});

test('every prop below the player feet draws over the player regardless of prop height',()=>{
 const props=[{name:'Tall cabinet',y:200,height:850},{name:'Low table',y:900,height:130},{name:'Chair',y:580,height:380}];
 const order=['Tall cabinet','@maya','Low table','Chair'];
 for(const feet of [900,970,1020,1040,1060]){
  const sorted=studioDrawOrder(order,props,feet);
  for(const prop of props){
   assert.equal(sorted.indexOf(prop.name)>sorted.indexOf('@maya'),prop.y+prop.height>feet);
  }
 }
});


test('seated engineers remain behind the console and in front of their chairs while the player moves',()=>{
 const order=['@maya','Left chair','@guest','Right chair','@jordan','Console','Speaker'];
 const props=[{name:'Left chair',y:545,height:370},{name:'Right chair',y:555,height:360},{name:'Console',y:675,height:310},{name:'Speaker',y:615,height:110}];
 for(const feet of [880,914,915,970,985,1010]){
  const result=studioDrawOrder(order,props,feet);
  for(const [actor,chair] of [['@guest','Left chair'],['@jordan','Right chair']]){
   assert.ok(result.indexOf(actor)>result.indexOf(chair));
   assert.ok(result.indexOf(actor)<result.indexOf('Console'));
  }
  assert.equal(result.indexOf('Console')>result.indexOf('@maya'),985>feet);
 }
});

import {standingStorySeats} from '../src/studio-movement.mjs';
test('standing story cast retain calibrated backstage height and scale, including guests',()=>{
 const defaults=[{cast:'maya',x:360,y:50,size:1.1,seated:false},{cast:'jordan',x:830,y:50,size:1.1,seated:false}];
 for(const ids of [['maya','jordan'],['maya','jordan','guest']]){
  const actual=standingStorySeats(defaults,ids);
  assert.ok(actual.every(a=>a.y===50&&a.size===1.1&&!a.seated));
  assert.equal(actual[0].flip,false);assert.equal(actual[1].flip,true);
 }
});
test('standing story preserves individual calibrated positions instead of applying a universal y',()=>{
 const defaults=[{cast:'maya',x:230,y:45,size:.85,seated:false},{cast:'jordan',x:1250,y:70,size:.85,seated:false}];
 const actual=standingStorySeats(defaults,['maya','jordan']);
 assert.deepEqual(actual.map(a=>[a.y,a.size]),[[45,.85],[70,.85]]);
});

test('rehearsal conversations group to the left of the drum kit without changing floor height',()=>{
 const seats=[{cast:'maya',x:320,y:80,size:.9,seated:false},{cast:'jordan',x:990,y:80,size:.9,seated:false}];
 for(const ids of [['maya','jordan'],['maya','jordan','guest']]){
  const positions=standingStorySeats(seats,ids,ids.length===3?380:420,ids.length===3?215:undefined);
  assert.ok(positions.every(p=>p.y===80&&p.size===.9));
  assert.ok(positions.every(p=>p.x+396*p.size<765));
 }
});

test('scene zoom-out reduces scale by exactly five percent and centers exposed margins',()=>{
 for(const [w,h] of [[393,852],[1280,720]]){
  const normal=sceneCamera(w,h,960,540);
  const wide=sceneCamera(w,h,960,540,.5,.95);
  assert.ok(Math.abs(wide.scale/normal.scale-.95)<1e-10);
  assert.ok(Math.abs(wide.y-(h-1080*wide.scale)/2)<1e-10);
 }
});

import {standingGroupCamera} from '../src/scene-camera.mjs';
test('backstage groups fit above dialogue on portrait phones without changing floor positions',()=>{
 const calibrated=[{cast:'maya',x:360,y:50,size:1.1,seated:false},{cast:'jordan',x:830,y:50,size:1.1,seated:false}];
 for(const ids of [['maya','jordan'],['maya','jordan','guest']]){
  const seats=standingStorySeats(calibrated,ids);
  for(const [w,h] of [[393,852],[375,667],[1280,720]]){
   const c=standingGroupCamera(w,h,seats);
   for(const s of seats){
    assert.ok((s.x+190*s.size)*c.scale+c.x>=19.99);
    assert.ok((s.x+602*s.size)*c.scale+c.x<=w-19.99);
    assert.ok((s.y+300*s.size)*c.scale+c.y>=(h>w?150:70)-.01);
    assert.ok((s.y+1238*s.size)*c.scale+c.y<=h-(h>w?230:100)+.01);
    assert.equal(s.y,50);assert.equal(s.size,1.1);
   }
  }
 }
});

test('cinematic close-ups center the face, retain the backdrop, and track the speech tail',async()=>{
 const {cinematicFraming,cinematicHeadPosition}=await import('../src/scene-camera.mjs');
 const seats=[{x:365,y:160,size:.7,flip:false},{x:900,y:160,size:.7,flip:true}];
 for(const [w,h] of [[390,844],[844,390],[1280,720]]){
  const base=sceneCamera(w,h,750,500,.5,1.3),scale=base.scale;
  for(const shot of ['close','wide','two']){
   const c=cinematicFraming(w,h,scale,base,seats[0],seats,shot);
   const left=c.x-(c.factor-1)*1920*scale/2,top=c.y-(c.factor-1)*1080*scale/2;
   assert.ok(left<=1e-8&&left+1920*scale*c.factor>=w-1e-8);
   assert.ok(top<=1e-8&&top+1080*scale*c.factor>=h-1e-8);
   if(shot==='close')assert.ok(Math.abs(cinematicHeadPosition(seats[0].x+442*.7,scale,c.x,c.factor,w)-.5)<.01);
  }
  assert.deepEqual(cinematicFraming(w,h,scale,base,seats[0],seats),{...base,factor:1});
 }
});
