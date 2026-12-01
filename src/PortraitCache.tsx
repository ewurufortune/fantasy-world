import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Platform,View} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import {Asset} from 'expo-asset';
import Character from './Character';
import type {Appearance} from './character-types';

const revision=Asset.fromModule(require('../assets/character/episodes.riv')).hash||'episodes-current-v1';
export function portraitKey(appearance:Appearance){
 const text=revision+JSON.stringify(Object.keys(appearance).sort().map(k=>[k,appearance[k]]));
 let a=2166136261,b=5381;for(let i=0;i<text.length;i++){a=Math.imul(a^text.charCodeAt(i),16777619);b=Math.imul(b,33)^text.charCodeAt(i);}
 return `cast-v3-boots-${a>>>0}-${b>>>0}`;
}
/** A pose to hold for the snapshot: a story action and when (ms after it starts) to capture it. */
export type PortraitPose={action:number;hold:number};
type Job={key:string;appearance:Appearance;pose?:PortraitPose;resolve:(uri:string)=>void;reject:(error:Error)=>void};
const memory=new Map<string,string>();
const pending=new Map<string,Promise<string>>();
const queue:Job[]=[];
const listeners=new Set<()=>void>();
const notify=()=>listeners.forEach(fn=>fn());
const folder=FileSystem.documentDirectory+'cast-portraits/';
let database:Promise<IDBDatabase>|undefined;
function webStore(){
 if(!database)database=new Promise((resolve,reject)=>{
  const open=indexedDB.open('miami-cast-portraits',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('portraits');
  open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error);
 });
 return database;
}
async function webRead(key:string):Promise<string|null>{
 const db=await webStore();return new Promise((resolve,reject)=>{const request=db.transaction('portraits').objectStore('portraits').get(key);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});
}
async function webSave(key:string,uri:string){
 const db=await webStore();await new Promise<void>((resolve,reject)=>{const tx=db.transaction('portraits','readwrite');tx.objectStore('portraits').put(uri,key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
}
async function read(key:string){
 if(Platform.OS==='web'){try{return await webRead(key);}catch{return null;}}
 const path=folder+key+'.png';return (await FileSystem.getInfoAsync(path)).exists?path:null;
}
async function save(key:string,uri:string){
 if(Platform.OS==='web'){try{await webSave(key,uri);}catch{/* In-memory cache remains usable if storage is full. */}return uri;}
 await FileSystem.makeDirectoryAsync(folder,{intermediates:true});
 const path=folder+key+'.png';await FileSystem.writeAsStringAsync(path,uri.split(',')[1],{encoding:FileSystem.EncodingType.Base64});return path;
}
export function requestPortrait(appearance:Appearance,pose?:PortraitPose):Promise<string>{
 // The default snapshot keeps its old key; a posed one is cached beside it.
 const key=portraitKey(appearance)+(pose?`-pose${pose.action}`:'');
 if(memory.has(key))return Promise.resolve(memory.get(key)!);
 if(pending.has(key))return pending.get(key)!;
 const promise=(async()=>{
  const cached=await read(key);if(cached){memory.set(key,cached);return cached;}
  return new Promise<string>((resolve,reject)=>{queue.push({key,appearance,pose,resolve,reject});notify();});
 })();
 pending.set(key,promise);promise.then(()=>pending.delete(key),()=>pending.delete(key));return promise;
}
const restAction={id:1,sequence:0};

// Poses: your character caught mid-move (a toast, the mic, a dance), cached on disk like portraits.
// They have their own queue and renderer, so a screen full of action pictures doesn't hold up faces elsewhere.
export type Pose={action:number;musicMode?:number;talking?:boolean;seated?:boolean;
 /** Seconds into the move when the picture is taken. */
 at:number;
 /** Taken at twice the size, for a picture shown large (a phone call's split screen). */
 sharp?:boolean};
type PoseJob={key:string;appearance:Appearance;pose:Pose;resolve:(uri:string)=>void;reject:(error:Error)=>void};
const poseQueue:PoseJob[]=[];
const poseListeners=new Set<()=>void>();
const poseNotify=()=>poseListeners.forEach(fn=>fn());
export function poseKey(appearance:Appearance,pose:Pose){
 return `${portraitKey(appearance)}-pose-${pose.action}-${pose.musicMode||0}-${pose.talking?1:0}-${pose.seated?1:0}-${Math.round(pose.at*100)}${pose.sharp?'-hd':''}`;
}
/** The cached picture of a pose, if it's ready, so a screen can draw it without waiting a frame. */
export const cachedPose=(appearance:Appearance,pose:Pose)=>memory.get(poseKey(appearance,pose))||null;
export function requestPose(appearance:Appearance,pose:Pose):Promise<string>{
 const key=poseKey(appearance,pose);
 if(memory.has(key))return Promise.resolve(memory.get(key)!);
 if(pending.has(key))return pending.get(key)!;
 const promise=(async()=>{
  const cached=await read(key);if(cached){memory.set(key,cached);return cached;}
  return new Promise<string>((resolve,reject)=>{poseQueue.push({key,appearance,pose,resolve,reject});poseNotify();});
 })();
 pending.set(key,promise);promise.then(()=>pending.delete(key),()=>pending.delete(key));return promise;
}
let poseSequence=0;
// Only one PoseRenderer draws at a time (a call can open over a place screen that has its own), so two hidden
// characters never load at once.
const poseOwners:object[]=[];
/** Renders queued poses one at a time in a hidden character. Mount it on a screen that asks for poses. */
export function PoseRenderer(){
 const [,refresh]=useState(0);
 const me=useRef({}).current;
 useEffect(()=>{const listener=()=>refresh(n=>n+1);poseListeners.add(listener);poseOwners.push(me);poseNotify();return()=>{poseListeners.delete(listener);poseOwners.splice(poseOwners.indexOf(me),1);poseNotify();};},[me]);
 const owner=poseOwners.length===0||poseOwners[0]===me;
 const job=owner?poseQueue[0]:undefined;
 // Each job restarts its move, even when the last job played the same one.
 const [move,setMove]=useState<{job?:PoseJob;action:{id:number;sequence:number}}>({action:{id:0,sequence:0}});
 if(job&&move.job!==job)setMove({job,action:{id:job.pose.action,sequence:++poseSequence}});
 const started=useRef({job:undefined as PoseJob|undefined,at:0});
 if(move.job&&started.current.job!==move.job)started.current={job:move.job,at:Date.now()};
 const look=useMemo(()=>job?{...job.appearance,musicMode:job.pose.musicMode||0,talkMode:job.pose.talking?1:0}:null,[job]);
 useEffect(()=>{
  if(!job)return;
  const timeout=setTimeout(()=>fail(job,new Error('Pose timed out.')),60000);
  return()=>clearTimeout(timeout);
 },[job]);
 function fail(target:PoseJob,error:Error){if(poseQueue[0]!==target)return;poseQueue.shift();target.reject(error);poseNotify();}
 async function captured(uri:string){
  const target=poseQueue[0];
  if(!target||target!==job||move.job!==job)return;
  // A picture that arrives too soon was still on its way from the job before.
  if(started.current.job!==job||Date.now()-started.current.at<job.pose.at*800)return;
  try{const saved=await save(target.key,uri);if(poseQueue[0]!==target)return;memory.set(target.key,saved);poseQueue.shift();target.resolve(saved);poseNotify();}
  catch(error){fail(target,new Error(String(error)));}
 }
 return job&&look&&move.job===job?<View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{position:'absolute',width:484,height:770,opacity:0.001,zIndex:-1}}>
  <Character appearance={look} action={move.action} posture={job.pose.seated?'seated':'standing'} snapshotDelay={job.pose.at*1000} snapshotScale={job.pose.sharp?2:1} onSnapshot={captured} onLoadState={state=>{if(state==='error')fail(job,new Error('Character could not render.'));}} style={{width:484,height:770}}/>
 </View>:null;
}

export function PortraitRenderer(){
 const [,refresh]=useState(0);
 useEffect(()=>{const listener=()=>refresh(n=>n+1);listeners.add(listener);return()=>{listeners.delete(listener);};},[]);
 const job=queue[0];
 const action=useMemo(()=>job?.pose?{id:job.pose.action,sequence:0}:restAction,[job]);
 useEffect(()=>{
  if(!job)return;
  const timeout=setTimeout(()=>fail(job,new Error('Portrait loading timed out. Tap to retry.')),90000);
  return()=>clearTimeout(timeout);
 },[job]);
 function fail(target:Job,error:Error){if(queue[0]!==target)return;queue.shift();target.reject(error);notify();}
 async function captured(uri:string){
  if(!job||queue[0]!==job)return;
  try{const saved=await save(job.key,uri);if(queue[0]!==job)return;memory.set(job.key,saved);queue.shift();job.resolve(saved);notify();}
  catch(error){fail(job,new Error(String(error)));}
 }
 // One renderer handles queued appearances in sequence. Cached cards contain only Images.
 return job?<View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{position:'absolute',width:484,height:770,opacity:0.001,zIndex:-1}}>
  <Character appearance={job.appearance} action={action} snapshotDelay={job.pose?.hold} onSnapshot={captured} onLoadState={state=>{if(state==='error')fail(job,new Error('Character could not render. Tap to retry.'));}} style={{width:484,height:770}}/>
 </View>:null;
}
