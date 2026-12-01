import {useEffect} from 'react';
import {Asset} from 'expo-asset';
import {audioAssets} from './audio-assets';
import {createAudioEngine} from './audio-engine.mjs';
import {connectAudio,suspendAudio,unlockAudio} from './audio';
export default function AudioHost(){useEffect(()=>{
 const sources=Object.fromEntries(Object.entries(audioAssets).map(([k,v])=>[k,Asset.fromModule(v).uri]));
 const engine=createAudioEngine(sources,Audio);const disconnect=connectAudio(c=>engine.command(c));
 const visible=()=>suspendAudio(document.hidden);visible();
 document.addEventListener('visibilitychange',visible);document.addEventListener('pointerdown',unlockAudio);document.addEventListener('keydown',unlockAudio);
 return()=>{disconnect();engine.dispose();document.removeEventListener('visibilitychange',visible);document.removeEventListener('pointerdown',unlockAudio);document.removeEventListener('keydown',unlockAudio);};
 },[]);return null;}
