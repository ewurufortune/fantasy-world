import {cacheAudio} from './cache-audio.mjs';
import {useEffect,useRef,useState} from 'react';
import {AppState,View} from 'react-native';
import {WebView} from 'react-native-webview';
import {Asset} from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import {audioAssets} from './audio-assets';
import {audioEngineSource} from './audio-engine-source';
import {connectAudio,suspendAudio} from './audio';
export default function AudioHost(){
 const web=useRef<WebView<{}>>(null);const [doc,setDoc]=useState<{uri:string;root:string}|null>(null);const [ready,setReady]=useState(false);
 useEffect(()=>{let active=true;const prepare=async()=>{
  const root=FileSystem.cacheDirectory+'game-audio-v2/';await FileSystem.makeDirectoryAsync(root,{intermediates:true});
  const sources=Object.fromEntries(await Promise.all(Object.entries(audioAssets).map(async([name,module])=>{
   const a=Asset.fromModule(module);const file=name+'-'+a.hash+'.'+a.type;const to=root+file;
   await cacheAudio(FileSystem,a,to);
   const url=!name.startsWith('track-')?'data:audio/'+(a.type==='wav'?'wav':'mpeg')+';base64,'+await FileSystem.readAsStringAsync(to,{encoding:FileSystem.EncodingType.Base64}):file;return [name,url];
  })));
  const html='<!doctype html><meta name="viewport" content="width=device-width"><script>const engine=('+audioEngineSource+')('+JSON.stringify(sources)+',Audio);window.audioCommand=c=>engine.command(c);engine.ready.then(()=>window.ReactNativeWebView.postMessage("ready"));</script>';
  await FileSystem.writeAsStringAsync(root+'index.html',html);if(active)setDoc({uri:root+'index.html',root});
 };prepare().catch(e=>console.warn('Game audio could not load',e));const sub=AppState.addEventListener('change',s=>suspendAudio(s!=='active'));suspendAudio(AppState.currentState!=='active');return()=>{active=false;sub.remove();};},[]);
 useEffect(()=>{if(ready)return connectAudio(c=>web.current?.injectJavaScript('window.audioCommand('+JSON.stringify(c)+');true;'));},[ready]);
 if(!doc)return null;
 return <View pointerEvents="none" accessible={false} style={{position:'absolute',width:1,height:1,opacity:.01}}><WebView<{}> ref={web} source={{uri:doc.uri}} allowingReadAccessToURL={doc.root} originWhitelist={['file://*']} allowFileAccess allowFileAccessFromFileURLs mediaPlaybackRequiresUserAction={false} allowsInlineMediaPlayback onMessage={e=>{if(e.nativeEvent.data==='ready')setReady(true);}} onContentProcessDidTerminate={()=>{setReady(false);web.current?.reload();}} style={{width:1,height:1}}/></View>;
}
