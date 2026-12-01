import {useEffect,useRef,useState} from 'react';
import {View} from 'react-native';
import {Asset} from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import {WebView} from 'react-native-webview';
import {cacheCharacterAsset} from '../cache-character-asset.mjs';
import {characterDocument} from '../native-character-document';
import type {CarProps} from './car-types';

// Essential Popstar 2.5's cars (cars.riv) on a phone: the same bundled Rive runtime the character uses, in its own
// WebView. The "Car" artboard, fitted to the bottom centre, with the view model's `vehicle`, `driving` and `lightsOn`.
// The character page's WebGL fixes for older Android GPUs apply here too, so they're copied from it.
const compat=(()=>{const a=characterDocument.indexOf('<script data-role="webgl-compat">'),b=characterDocument.indexOf('</script>',a);return a<0?'':characterDocument.slice(a,b+9);})();
const carDocument=String.raw`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body{margin:0;width:100%;height:100%;background:transparent;overflow:hidden}canvas{width:100%;height:100%;display:block}</style></head><body><canvas id="car"></canvas>${compat}<script src="rive.js"></script><script>
(function(){
 const report=(type,message)=>window.ReactNativeWebView.postMessage(JSON.stringify({type,message}));
 window.onerror=m=>report('error',String(m));
 let animation=null,instance=null,state={vehicle:0,driving:true,lightsOn:true};
 function apply(){if(!instance)return;const v=instance.number('vehicle');if(v)v.value=state.vehicle;const d=instance.boolean('driving');if(d)d.value=state.driving;const l=instance.boolean('lightsOn');if(l)l.value=state.lightsOn;}
 window.updateCar=s=>{state=s;apply();};
 window.disposeCar=()=>{if(animation)animation.cleanup();animation=null;instance=null;};
 function read(name){return new Promise((resolve,reject)=>{const xhr=new XMLHttpRequest();xhr.open('GET',name);xhr.responseType='arraybuffer';xhr.onload=()=>xhr.response?resolve(xhr.response):reject(new Error('Cannot load '+name));xhr.onerror=()=>reject(new Error('Cannot read bundled '+name));xhr.send();});}
 async function wasm(){const a=await read('rive.wasm');if(WebAssembly.validate(a))return a;return read('rive_fallback.wasm');}
 Promise.all([wasm(),read('cars.riv')]).then(([binary,buffer])=>{
  rive.RuntimeLoader.setWasmUrl('rive.wasm');rive.RuntimeLoader.setWasmBinary(binary);rive.RuntimeLoader.setWasmFallbackUrl(null);
  animation=new rive.Rive({buffer,canvas:document.getElementById('car'),artboard:'Car',stateMachines:'Car Controls',autoplay:true,layout:new rive.Layout({fit:rive.Fit.Contain,alignment:rive.Alignment.BottomCenter}),onLoad:()=>{
   const model=animation.defaultViewModel();instance=model&&model.defaultInstance();if(instance)animation.bindViewModelInstance(instance);
   apply();animation.resizeDrawingSurfaceToCanvas(Math.min(window.devicePixelRatio||1,2));report('ready');
  },onLoadError:e=>report('error',String(e&&e.message||e))});
 }).catch(e=>report('error',String(e&&e.message||e)));
})();</script></body></html>`;

let prepared:Promise<{uri:string;root:string}>|undefined;
export function preloadCar(){
 if(!prepared)prepared=(async()=>{
  const assets=[
   Asset.fromModule(require('../../assets/cars/cars.riv')),
   Asset.fromModule(require('../../assets/rive-runtime/rive-runtime.txt')),
   Asset.fromModule(require('../../assets/rive-runtime/rive.wasm')),
   Asset.fromModule(require('../../assets/rive-runtime/rive_fallback.wasm')),
  ];
  const root=FileSystem.cacheDirectory+'car-v1-'+assets.map(a=>a.hash??a.name).join('-')+'/';
  await FileSystem.makeDirectoryAsync(root,{intermediates:true});
  await Promise.all(assets.map((a,i)=>cacheCharacterAsset(FileSystem,a,root+['cars.riv','rive.js','rive.wasm','rive_fallback.wasm'][i])));
  await FileSystem.writeAsStringAsync(root+'index.html',carDocument);
  return {uri:root+'index.html',root};
 })().catch(e=>{prepared=undefined;throw e;});
 return prepared;
}

export default function Car({vehicle,driving,lightsOn=true,style}:CarProps){
 const web=useRef<WebView<{}>>(null),[source,setSource]=useState<{uri:string;root:string}|null>(null),[ready,setReady]=useState(false);
 useEffect(()=>{let on=true;preloadCar().then(v=>{if(on)setSource(v);}).catch(e=>console.warn('Car:',e));return()=>{on=false;};},[]);
 useEffect(()=>{const w=web.current;return()=>{w?.injectJavaScript('window.disposeCar?.();true;');};},[source]);
 useEffect(()=>{if(ready)web.current?.injectJavaScript(`window.updateCar(${JSON.stringify({vehicle,driving,lightsOn})});true;`);},[ready,vehicle,driving,lightsOn]);
 return <View style={style} pointerEvents="none">{source&&<WebView<{}> ref={web} source={{uri:source.uri}} originWhitelist={['file://*']} allowingReadAccessToURL={source.root} allowFileAccess allowFileAccessFromFileURLs javaScriptEnabled scrollEnabled={false} bounces={false} style={{flex:1,backgroundColor:'transparent'}} onMessage={e=>{try{const m=JSON.parse(e.nativeEvent.data);if(m.type==='ready')setReady(true);if(m.type==='error')console.warn('Car renderer:',m.message);}catch{}}}/>}</View>;
}
