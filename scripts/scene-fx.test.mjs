import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MOODS,moodFor,spectacleOf,watcherCount,watcherPoses,maxFlashesPerSecond,STROBE_FLASHES,STROBE_CYCLE_MS,STROBE_PEAK,activitySfx,sceneActivity} from '../src/scene-fx/moods.mjs';
import {createAudioEngine} from '../src/audio-engine.mjs';

const assetsSrc=fs.readFileSync(new URL('../src/audio-assets.ts',import.meta.url),'utf8');

test('rooms get the mood they look like',()=>{
 assert.equal(moodFor('sl-club'),'club');
 assert.equal(moodFor('club'),'club');
 assert.equal(moodFor('velour-floor'),'club');
 assert.equal(moodFor('club-door'),'night');
 assert.equal(moodFor('sl-gym'),'gym');
 assert.equal(moodFor('sl-crandon'),'beach');
 assert.equal(moodFor('sl-venetianpool'),'pool');
 assert.equal(moodFor('bedroom'),'home');
 assert.equal(moodFor('redcarpet'),'carpet');
 assert.equal(moodFor('police'),'cold');
 assert.equal(moodFor('arena-dressing'),'home');
 assert.equal(moodFor('sl-court'),'cold');
});
test('a dance anywhere gets the club lights; outdoor rooms go dark at night',()=>{
 assert.equal(moodFor('bedroom','dancing'),'club');
 assert.equal(moodFor('sl-bayfront',null,true),'night');
 assert.equal(moodFor('sl-crandon',null,true),'night');
 assert.equal(moodFor('sl-gym',null,true),'gym');
 assert.equal(sceneActivity(null,'dance'),'dancing');
 assert.equal(sceneActivity('boxing','dance'),'boxing');
});
test('the strobe never flashes three or more times a second and stays a soft veil',()=>{
 assert.ok(maxFlashesPerSecond()<3,`strobe flashes ${maxFlashesPerSecond()} times in a second`);
 assert.ok(STROBE_FLASHES.every(t=>t>=0&&t<STROBE_CYCLE_MS));
 assert.ok(STROBE_PEAK<=.25);
 // Only the club strobes.
 assert.deepEqual(Object.entries(MOODS).filter(([,m])=>m.strobe).map(([k])=>k),['club']);
});
test('more people watch when you are famous or making a scene, nobody at home',()=>{
 const quiet=watcherCount({rank:0,spectacle:0,mood:'street'}),famous=watcherCount({rank:6,spectacle:0,mood:'street'}),scene=watcherCount({rank:0,spectacle:3,mood:'street'});
 assert.ok(quiet>=1&&quiet<=2);assert.ok(famous>quiet);assert.ok(scene>quiet);
 assert.ok(watcherCount({rank:6,spectacle:3,mood:'club'})<=9);
 assert.equal(watcherCount({rank:6,spectacle:3,mood:'home'}),0);
 assert.ok(watcherCount({rank:2,spectacle:2,mood:'club',offCamera:true})<watcherCount({rank:2,spectacle:2,mood:'club'}));
 assert.equal(spectacleOf('dancing'),2);assert.equal(spectacleOf(null,true),3);assert.equal(spectacleOf(null),0);
 const poses=watcherPoses(8,6,3,4);assert.equal(poses.length,8);assert.ok(poses.every(p=>/^(stand-[0-4]|film-[01]|cheer-[01]|clap-[01])$/.test(p)));
});
test('every sound a mood or activity names is bundled, with a credit',()=>{
 const credits=fs.readFileSync(new URL('../assets/audio/scene/CREDITS.md',import.meta.url),'utf8');
 const names=new Set([...Object.values(MOODS).map(m=>m.ambience).filter(Boolean),...['boxing','lifting','swimming','photoshoot','dancing','stage'].map(a=>activitySfx(a,'street')),'sfx-cheer','sfx-applause',activitySfx(null,'carpet')]);
 for(const n of names){
  assert.ok(assetsSrc.includes(`'${n}':require('../assets/audio/scene/${n}.mp3')`),`${n} is not in audio-assets.ts`);
  assert.ok(fs.existsSync(new URL(`../assets/audio/scene/${n}.mp3`,import.meta.url)),`${n}.mp3 is missing`);
  assert.ok(credits.includes(`| ${n}.mp3 |`),`${n}.mp3 has no credit`);
 }
});
test('ambience loops, crossfades on change and follows mute and the effects volume',async()=>{
 const made=[];
 class Param{constructor(){this.value=1;}setValueAtTime(v){this.value=v;}linearRampToValueAtTime(v){this.value=v;}cancelScheduledValues(){}}
 class Node{connect(){}disconnect(){}}
 class Ctx{constructor(){this.state='running';this.currentTime=0;}
  createBufferSource(){const n=new Node();n.started=0;n.stopped=0;n.start=()=>n.started++;n.stop=()=>n.stopped++;made.push(n);return n;}
  createGain(){const n=new Node();n.gain=new Param();return n;}
  decodeAudioData(b){return Promise.resolve({bytes:b});}suspend(){this.state='suspended';return Promise.resolve();}resume(){this.state='running';return Promise.resolve();}close(){return Promise.resolve();}}
 const platform={AudioContext:Ctx,atob:s=>s,fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)})};
 const e=createAudioEngine({'amb-club':'club.mp3','amb-waves':'waves.mp3',click:'click.wav'},class{},Date.now,platform);
 await e.ready;
 e.command({type:'ambience',name:'amb-club'});await new Promise(r=>setTimeout(r,5));
 assert.equal(made.length,1);assert.equal(made[0].loop,true);assert.equal(made[0].started,1);
 e.command({type:'ambience',name:'amb-club'});await new Promise(r=>setTimeout(r,5));assert.equal(made.length,1,'same ambience keeps playing');
 e.command({type:'ambience',name:'amb-waves'});await new Promise(r=>setTimeout(r,5));
 assert.equal(made[0].stopped,1);assert.equal(made.length,2);
 e.command({type:'effects-volume',volume:0});assert.equal(made[1].stopped,1,'effects volume 0 stops the ambience');
 e.command({type:'ambience',name:null});e.command({type:'effects-volume',volume:1});assert.equal(made.length,2,'nothing restarts without an ambience');
 e.command({type:'ambience',name:'unknown'});assert.equal(made.length,2);
 e.dispose();
});
