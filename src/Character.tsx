import Text from './CampaignText';
import {useEffect,useRef,useState} from 'react';
import {ActivityIndicator,View} from 'react-native';
import {Asset} from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import {WebView} from 'react-native-webview';
import {toRiveAppearance} from './character.mjs';
import {postureAction} from './seated-actions.mjs';
import type {CharacterProps} from './character-types';
import {cacheCharacterAsset} from './cache-character-asset.mjs';
import {characterDocument} from './native-character-document';

let prepared:Promise<{uri:string;root:string}>|undefined;
export function preloadCharacter(){
 if(!prepared)prepared=(async()=>{
  const assets=[
   Asset.fromModule(require('../assets/character/episodes.riv')),
   Asset.fromModule(require('../assets/rive-runtime/rive-runtime.txt')),
   Asset.fromModule(require('../assets/rive-runtime/rive.wasm')),
   Asset.fromModule(require('../assets/rive-runtime/rive_fallback.wasm')),
  ];
  const root=FileSystem.cacheDirectory+'character-portrait-v5-compatible-wasm-'+assets.map(a=>a.hash??a.name).join('-')+'/';
  await FileSystem.makeDirectoryAsync(root,{intermediates:true});
  await Promise.all(assets.map(async(a,i)=>{
   const to=root+['episodes.riv','rive.js','rive.wasm','rive_fallback.wasm'][i];
   await cacheCharacterAsset(FileSystem,a,to);
  }));
  await FileSystem.writeAsStringAsync(root+'index.html',characterDocument);
  return {uri:root+'index.html',root};
 })().catch(error=>{prepared=undefined;throw error;});
 return prepared;
}
// Each renderer briefly holds two copies of the 57 MB character file while Rive imports it. Start
// renderers one at a time so scenes with several characters don't stack those peaks on low-memory phones.
let startQueue=Promise.resolve();
function takeStartTurn(){
 let release:()=>void=()=>{};
 const done=new Promise<void>(resolve=>{release=resolve;});
 // A renderer that never reports back still hands over its turn after 30 s.
 const turn=startQueue.then(()=>{setTimeout(release,30000);return release;});
 startQueue=turn.then(()=>done);
 return turn;
}
export default function Character({appearance,action,posture='standing',style,onSnapshot,snapshotDelay=180,snapshotScale=1,onLoadState,onActionFinished,paused=false,renderKey=''}:CharacterProps){
 const snapshotCallback=useRef(onSnapshot);snapshotCallback.current=onSnapshot;
 const finishedCallback=useRef(onActionFinished);finishedCallback.current=onActionFinished;
 const loadCallback=useRef(onLoadState);loadCallback.current=onLoadState;
 const [renderedKey,setRenderedKey]=useState<string|null>(null);
 const rendered=renderedKey===renderKey;
 const requestedKey=useRef(renderKey);requestedKey.current=renderKey;
 const web=useRef<WebView<{}>>(null);const [source,setSource]=useState<{uri:string;root:string}|null>(null);
 const [ready,setReady]=useState(false);const [error,setError]=useState<string|null>(null);
 useEffect(()=>{if(ready)web.current?.injectJavaScript(`window.setCharacterPaused(${paused});true;`);},[ready,paused]);
 useEffect(()=>{const renderer=web.current;return()=>{renderer?.injectJavaScript('window.disposeCharacter?.();true;');};},[source]);
 useEffect(()=>{loadCallback.current?.(error?'error':rendered?'ready':'loading',error??undefined);},[error,rendered,renderKey]);
 const releaseTurn=useRef<()=>void>(()=>{});
 useEffect(()=>{let active=true;Promise.all([preloadCharacter(),takeStartTurn()]).then(([value,release])=>{releaseTurn.current=release;if(active)setSource(value);else release();}).catch(e=>{if(active)setError(String(e));});return()=>{active=false;releaseTurn.current();};},[]);
 useEffect(()=>{if(ready||error)releaseTurn.current();},[ready,error]);
 useEffect(()=>{
  if(!ready)return;
  try{
   const state={appearance:toRiveAppearance(appearance,action.id),action:{id:postureAction(action.id,posture),sequence:action.sequence},posture};
   web.current?.injectJavaScript(`window.updateCharacter(${JSON.stringify(state)});${onSnapshot?`window.capturePortrait(${Number(snapshotDelay)||180},${Number(snapshotScale)||1});`:''}window.afterCharacterImages(()=>window.ReactNativeWebView.postMessage(JSON.stringify({type:"rendered",message:${JSON.stringify(renderKey)}})));true;`);
  }catch(e){setError(String(e));}
 },[appearance,action.id,action.sequence,posture,ready,!!onSnapshot,snapshotDelay,snapshotScale,renderKey]);
 return <View style={style}>{error?<Text style={{color:'#ffadc7',padding:12}}>{error}</Text>:<>
  {source&&<WebView<{}> ref={web} source={{uri:source.uri}} originWhitelist={['file://*']} allowingReadAccessToURL={source.root} allowFileAccess allowFileAccessFromFileURLs javaScriptEnabled scrollEnabled={false} bounces={false} style={{flex:1,backgroundColor:'transparent'}} onMessage={e=>{try{const m=JSON.parse(e.nativeEvent.data);if(m.type==='snapshot')snapshotCallback.current?.(m.message);if(m.type==='actionFinished')finishedCallback.current?.(Number(m.message));if(m.type==='rendered'&&m.message===requestedKey.current){setRenderedKey(m.message);}if(m.type==='ready'){setReady(true);if(__DEV__)console.info('Native Rive renderer ready');}if(m.type==='error'){setError(m.message);console.error('Native Rive renderer:',m.message);}}catch{setError('Invalid character renderer response.');}}} onError={e=>setError(e.nativeEvent.description)} onRenderProcessGone={e=>{setReady(false);setRenderedKey(null);setError(e.nativeEvent.didCrash?'Android character renderer crashed.':'Android stopped the character renderer.');}} onContentProcessDidTerminate={()=>{setReady(false);setRenderedKey(null);web.current?.reload();}}/>}
  {!ready&&<ActivityIndicator color="#fa7dac" style={{position:'absolute',top:'45%',left:'45%'}}/>}
 </>}</View>;
}
