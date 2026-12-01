import test from 'node:test';
import assert from 'node:assert/strict';
import {createAudioEngine} from '../src/audio-engine.mjs';
function setup(){const clips=[];let clock=100;class Clip{constructor(src){this.src=src;this.plays=0;this.pauses=0;this.currentTime=0;clips.push(this);}play(){this.plays++;return Promise.resolve();}pause(){this.pauses++;}}return {clips,engine:createAudioEngine({city:'city.mp3',story:'story.mp3',click:'click.wav'},Clip,()=>clock),advance:()=>clock+=100};}
test('playlist alternates without restarting at scene changes and applies music volume',()=>{
 const clips=[];class Clip{constructor(src){this.src=src;clips.push(this);}play(){return Promise.resolve();}pause(){}}
 const e=createAudioEngine({'track-coffee':'coffee.mp3','click':'click.wav','track-lounge':'lounge.mp3'},Clip);
 e.command({type:'music',name:'track-coffee'});e.command({type:'music',name:'different-scene',duck:true});assert.equal(clips.length,1);
 e.command({type:'volume',volume:.7});assert.equal(clips[0].volume,.7*.7*.5);
 clips[0].onended();assert.equal(clips[1].src,'lounge.mp3');assert.equal(clips[1].volume,.7*.7*.5);
 clips[1].onended();assert.equal(clips[2].src,'coffee.mp3');
 e.command({type:'volume',volume:.1});assert.ok(Math.abs(clips[2].volume-.005)<1e-9);
 e.command({type:'volume',volume:0});assert.equal(clips[2].volume,0);e.dispose();assert.equal(clips[2].onended,null);
});
test('mute and background stop sounds; resume respects mute',()=>{const {engine,clips}=setup();engine.command({type:'music',name:'city'});engine.command({type:'mute',value:true});engine.command({type:'suspend',value:true});engine.command({type:'suspend',value:false});engine.command({type:'effect',name:'click'});assert.equal(clips.length,1);assert.equal(clips[0].plays,1);engine.command({type:'mute',value:false});assert.equal(clips[0].plays,2);});
test('rapid duplicate clicks are throttled and effect players are reused',()=>{const {engine,clips,advance}=setup();engine.command({type:'effect',name:'click'});engine.command({type:'effect',name:'click'});assert.equal(clips[0].plays,1);advance();engine.command({type:'effect',name:'click'});assert.equal(clips.length,1);assert.equal(clips[0].plays,2);engine.dispose();engine.command({type:'effect',name:'click'});assert.equal(clips[0].plays,2);});
test('blocked autoplay can retry on interaction without an unhandled rejection',async()=>{class Blocked{play(){return Promise.reject(new Error('autoplay'));}pause(){}}const engine=createAudioEngine({city:'city.mp3'},Blocked);engine.command({type:'music',name:'city'});engine.command({type:'unlock'});await Promise.resolve();engine.dispose();});

import fs from 'node:fs';
test('native embedded audio engine matches tested source without relying on Hermes toString',()=>{const code=fs.readFileSync(new URL('../src/audio-engine.mjs',import.meta.url),'utf8');const expected=code.slice(code.indexOf('export function')).replace('export function','function').trim();const native=fs.readFileSync(new URL('../src/audio-engine-source.ts',import.meta.url),'utf8');const literal=native.slice(native.indexOf('audioEngineSource=')+'audioEngineSource='.length).trim().replace(/;$/, '');assert.equal(JSON.parse(literal),expected);});

import {cacheAudio} from '../src/cache-audio.mjs';
function fakeFiles(status=200){const files=new Map();const calls=[];return {files,calls,FileSystemSessionType:{FOREGROUND:1},getInfoAsync:async p=>({exists:files.has(p),size:files.get(p)??0}),downloadAsync:async(url,path,options)=>{calls.push({url,options});files.set(path,24);return {status};},copyAsync:async({to})=>{files.set(to,24);calls.push('copy');},moveAsync:async({from,to})=>{files.set(to,files.get(from));files.delete(from);},deleteAsync:async p=>{files.delete(p);}};}
test('native remote audio uses foreground downloads and publishes only complete files',async()=>{const fs=fakeFiles();await cacheAudio(fs,{uri:'http://metro/song.mp3'},'cached');assert.equal(fs.calls[0].options.sessionType,1);assert.equal(fs.files.get('cached'),24);assert.equal(fs.files.has('cached.partial'),false);await cacheAudio(fs,{uri:'http://metro/song.mp3'},'cached');assert.equal(fs.calls.length,1);});
test('bundled audio copies locally without network',async()=>{const fs=fakeFiles();await cacheAudio(fs,{localUri:'file:///bundle/song.mp3'},'cached');assert.deepEqual(fs.calls,['copy']);});
test('failed HTTP response never becomes a cached audio file',async()=>{const fs=fakeFiles(404);await assert.rejects(cacheAudio(fs,{uri:'http://metro/missing.mp3'},'cached'),/404/);assert.equal(fs.files.size,0);});
test('decoded effects start synchronously without constructing media players or fetching on tap',async()=>{
 let fetched=0,decoded=0,started=0,media=0;
 class Context{constructor(){this.state='running';this.destination={};}decodeAudioData(){decoded++;return Promise.resolve({});}createBufferSource(){return {connect(){},disconnect(){},start(){started++;},stop(){}};}createGain(){return {gain:{value:0},connect(){},disconnect(){}};}close(){return Promise.resolve();}suspend(){return Promise.resolve();}}
 const platform={AudioContext:Context,fetch:async()=>{fetched++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)};}};
 const engine=createAudioEngine({click:'click.wav'},class{constructor(){media++;}},Date.now,platform);
 await engine.ready;assert.equal(decoded,1);engine.command({type:'effect',name:'click'});assert.equal(started,1);assert.equal(fetched,1);assert.equal(media,0);engine.dispose();
});
test('effects pressed before decoding finishes are not queued for delayed playback',async()=>{
 let resolve,started=0;class Context{constructor(){this.state='running';}decodeAudioData(){return new Promise(r=>resolve=r);}close(){return Promise.resolve();}createBufferSource(){started++;}}
 const engine=createAudioEngine({click:'click.wav'},class{},Date.now,{AudioContext:Context,fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)})});
 engine.command({type:'effect',name:'click'});await Promise.resolve();await Promise.resolve();resolve({});await engine.ready;assert.equal(started,0);engine.dispose();
});

test('iOS web audio session mixes with other apps instead of interrupting them',()=>{const platform={navigator:{audioSession:{type:'auto'}}};const engine=createAudioEngine({},class{},Date.now,platform);assert.equal(platform.navigator.audioSession.type,'ambient');engine.dispose();assert.doesNotThrow(()=>createAudioEngine({},class{},Date.now,{}).dispose());});
test('music at zero volume is paused, not played silently',()=>{const {engine,clips}=setup();engine.command({type:'music',name:'city'});assert.equal(clips[0].plays,1);engine.command({type:'volume',volume:0});assert.equal(clips[0].pauses>0,true);const plays=clips[0].plays;engine.command({type:'unlock'});assert.equal(clips[0].plays,plays);engine.command({type:'volume',volume:.5});assert.equal(clips[0].plays,plays+1);engine.dispose();});
