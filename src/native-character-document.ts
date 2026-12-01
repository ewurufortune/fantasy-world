import {footwearVisibilitySource} from './footwear-visibility-source.mjs';
// Bundled renderer, WASM and character file: no CDN or network dependency in installed builds.
export const characterDocument=String.raw`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body{margin:0;width:100%;height:100%;background:transparent;overflow:hidden}canvas{width:100%;height:100%;display:block}</style></head><body><canvas id="character"></canvas><script data-role="webgl-compat">
// Rive compiles a small WebGL mesh shader while its runtime starts, and any problem there stops the
// character from loading with a misleading "Could not load Rive WASM file" error. Two Android GPU
// quirks cause it: drivers that log warnings for shaders that compiled fine (hide logs on success),
// and older GPUs without highp float in fragment shaders (fall back to mediump there).
(function(){
 function patch(Context){
  if(!Context)return;const proto=Context.prototype,source=proto.shaderSource,shaderLog=proto.getShaderInfoLog,programLog=proto.getProgramInfoLog;
  proto.shaderSource=function(shader,text){
   if(typeof text==='string'&&/precision\s+highp\s+float/.test(text)&&this.getShaderParameter(shader,this.SHADER_TYPE)===this.FRAGMENT_SHADER){
    const high=this.getShaderPrecisionFormat(this.FRAGMENT_SHADER,this.HIGH_FLOAT);
    if(!high||!high.precision)text=text.replace(/precision\s+highp\s+float/g,'precision mediump float');
   }
   return source.call(this,shader,text);
  };
  proto.getShaderInfoLog=function(shader){const log=shaderLog.call(this,shader);return log&&this.getShaderParameter(shader,this.COMPILE_STATUS)?'':log;};
  proto.getProgramInfoLog=function(program){const log=programLog.call(this,program);return log&&this.getProgramParameter(program,this.LINK_STATUS)?'':log;};
 }
 patch(window.WebGLRenderingContext);patch(window.WebGL2RenderingContext);
})();</script><script src="rive.js"></script><script>
(function(){
 const report=(type,message)=>window.ReactNativeWebView.postMessage(JSON.stringify({type,message}));
 window.onerror=function(message){report('error',String(message));};
 let runtimeFailure='';
 const debug=console.debug;console.debug=function(label,details){if(String(label).startsWith('Rive WASM load error')&&details&&'originalError' in details)runtimeFailure=String(details.originalError?.message||details.originalError);return debug.apply(console,arguments);};
 const describe=e=>{const message=String(e?.data?.message||e?.data||e?.message||e);return runtimeFailure&&!message.includes(runtimeFailure)?message+'\nRuntime error: '+runtimeFailure:message;};
 window.addEventListener('unhandledrejection',event=>report('error',String(event.reason?.message||event.reason))); 
 ${footwearVisibilitySource}
 const feet=createFootwearVisibility(rive.decodeImage,e=>report('error',String(e)));
 let instance=null,animation=null,lastAction='',currentAction=0,desiredLips=0,desiredLipColor=0;
 let paused=false,disposed=false,lipFrame=null;
 function holdLipSelection(){lipFrame=null;if(paused||disposed)return;if(instance){const lips=instance.number('lips');if(lips)lips.value=desiredLips;const color=instance.number('lipColor');if(color)color.value=desiredLipColor;}lipFrame=requestAnimationFrame(holdLipSelection);}
 window.setCharacterPaused=function(value){paused=!!value;if(lipFrame!==null){cancelAnimationFrame(lipFrame);lipFrame=null;}if(!animation||disposed)return;if(paused)animation.stopRendering();else{animation.startRendering();holdLipSelection();}};
 window.disposeCharacter=function(){if(disposed)return;disposed=true;clearTimeout(portraitTimer);if(lipFrame!==null)cancelAnimationFrame(lipFrame);lipFrame=null;feet.dispose();if(animation)animation.cleanup();animation=null;instance=null;};
 window.addEventListener('pagehide',window.disposeCharacter);
 window.updateCharacter=function(state){
  if(!instance)return;
  try{
   feet.update(state.appearance);
   Object.entries(state.appearance).forEach(([key,value])=>{const p=instance.number(key);if(p)p.value=value;});
   desiredLips=state.appearance.lips;
   desiredLipColor=state.appearance.lipColor;
   const posture=instance.number('postureMode');if(posture)posture.value=state.posture==='seated'?1:0;
   const signature=JSON.stringify([state.action,state.posture]);
   if(signature!==lastAction){currentAction=state.action.id;const p=instance.number('storyAction');if(p)p.value=state.action.id;const t=instance.trigger('playStoryAction');if(t)t.trigger();lastAction=signature;}
   if(!unpackArmed){unpackArmed=true;queueRedraw();}
  }catch(e){report('error',String(e));}
 };
 let portraitTimer;
 window.capturePortrait=function(delay,scale){const k=Math.max(1,Math.min(2,Number(scale)||1));clearTimeout(portraitTimer);portraitTimer=setTimeout(()=>window.afterCharacterImages(()=>{
  try{const output=document.createElement('canvas');output.width=484*k;output.height=770*k;output.getContext('2d').drawImage(document.getElementById('character'),0,0,484*k,770*k);report('snapshot',output.toDataURL('image/png'));}catch(e){report('error',String(e));}
 }),delay||180);};
 function read(name){return new Promise((resolve,reject)=>{const xhr=new XMLHttpRequest();xhr.open('GET',name);xhr.responseType='arraybuffer';xhr.onload=()=>xhr.response?resolve(xhr.response):reject(new Error('Cannot load '+name));xhr.onerror=()=>reject(new Error('Cannot read bundled '+name));xhr.send();});}
 async function compatibleWasm(){
  const primary=await read('rive.wasm');
  if(WebAssembly.validate(primary))return primary;
  const fallback=await read('rive_fallback.wasm');
  if(!WebAssembly.validate(fallback))throw new Error('The Android System WebView cannot run the character renderer. Update Android System WebView in Google Play.');
  return fallback;
 }
 // The character file embeds ~1,300 wardrobe images (about 350 MB once unpacked) but an outfit shows
 // only a few dozen. Keep each image compressed until the renderer first draws it, then unpack it and
 // redraw, so low-memory Android phones only hold what is on screen.
 // Until the first appearance is applied the unbound rig draws every variant at once, so nothing is
 // unpacked before then.
 let pendingImages=0,imageWaiters=[],redrawQueued=false,unpackArmed=false;
 function pngSize(bytes){return bytes&&bytes.length>24&&bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47?[(bytes[16]<<24|bytes[17]<<16|bytes[18]<<8|bytes[19])>>>0,(bytes[20]<<24|bytes[21]<<16|bytes[22]<<8|bytes[23])>>>0]:null;}
 // The wardrobe images are stored as WebP (scripts/compress-rive-images.mjs): read their size from the VP8X, VP8L or VP8 header.
 function isWebp(bytes){return bytes&&bytes.length>30&&bytes[0]===0x52&&bytes[1]===0x49&&bytes[2]===0x46&&bytes[3]===0x46&&bytes[8]===0x57&&bytes[9]===0x45&&bytes[10]===0x42&&bytes[11]===0x50;}
 function webpSize(bytes){
  if(!isWebp(bytes))return null;const chunk=String.fromCharCode(bytes[12],bytes[13],bytes[14],bytes[15]);
  if(chunk==='VP8X')return [1+(bytes[24]|bytes[25]<<8|bytes[26]<<16),1+(bytes[27]|bytes[28]<<8|bytes[29]<<16)];
  if(chunk==='VP8L')return [1+(bytes[21]|(bytes[22]&63)<<8),1+(bytes[22]>>6|bytes[23]<<2|(bytes[24]&15)<<10)];
  if(chunk==='VP8 ')return [(bytes[26]|bytes[27]<<8)&16383,(bytes[28]|bytes[29]<<8)&16383];
  return null;
 }
 const imageSize=bytes=>pngSize(bytes)||webpSize(bytes);
 // rive.js labels every image blob image/png; give WebP bytes their own type so WebKit never has to guess.
 const PlainBlob=window.Blob;
 const leadingBytes=part=>ArrayBuffer.isView(part)?new Uint8Array(part.buffer,part.byteOffset,Math.min(32,part.byteLength)):part instanceof ArrayBuffer?new Uint8Array(part,0,Math.min(32,part.byteLength)):null;
 if(PlainBlob)window.Blob=class extends PlainBlob{constructor(parts,options){if(options&&options.type==='image/png'&&parts&&isWebp(leadingBytes(parts[0])))options={...options,type:'image/webp'};super(parts,options);}};
 function imagesSettled(){if(pendingImages)return;const waiters=imageWaiters;imageWaiters=[];waiters.forEach(fn=>fn());}
 window.afterCharacterImages=function(fn){requestAnimationFrame(()=>requestAnimationFrame(()=>{if(pendingImages)imageWaiters.push(fn);else fn();}));};
 function queueRedraw(){if(redrawQueued)return;redrawQueued=true;requestAnimationFrame(()=>{redrawQueued=false;if(!disposed)animation?.drawFrame();requestAnimationFrame(imagesSettled);});}
 // Images point back into the character file instead of copying its image data per character.
 function indexImages(file){
  const bytes=new Uint8Array(file),index=new Map();
  // Length plus bytes sampled through the image: WebP files of the same length can share their last bytes, so the end alone isn't enough.
  const imageKey=v=>{const n=v.length,at=k=>v.subarray(k,k+8).join(',');return n+':'+v.subarray(n-16,n-12).join(',')+':'+at(n>>1)+':'+at(n>>2)+':'+at(3*n>>2);};
  const add=i=>{
   let length=0,shift=0,p=i-1;
   // The varuint length sits just before the image; read it backwards (last byte has no continuation bit).
   const start=p;while(p>start-5&&p>=0&&(p===start||bytes[p]&128))p--;
   for(let q=p+1;q<=start;q++){length+=(bytes[q]&127)*2**shift;shift+=7;}
   if(length>24)index.set(imageKey(bytes.subarray(i,i+length)),i);
  };
  for(let i=bytes.indexOf(0x89);i>=0;i=bytes.indexOf(0x89,i+1))if(bytes[i+1]===0x50&&bytes[i+2]===0x4e&&bytes[i+3]===0x47&&bytes[i+12]===0x49&&bytes[i+13]===0x48)add(i);
  for(let i=bytes.indexOf(0x52);i>=0;i=bytes.indexOf(0x52,i+1))if(bytes[i+1]===0x49&&bytes[i+2]===0x46&&bytes[i+3]===0x46&&bytes[i+8]===0x57&&bytes[i+9]===0x45&&bytes[i+10]===0x42&&bytes[i+11]===0x50)add(i);
  return {find(view){const at=index.get(imageKey(view));return at===undefined?view.slice():bytes.subarray(at,at+view.length);}};
 }
 async function enableLazyImages(file){
  const images=indexImages(file);
  const runtime=await rive.RuntimeLoader.awaitInstance();
  const sample=runtime.renderFactory.makeRenderImage(),proto=Object.getPrototypeOf(sample),decode=proto.decode;sample.delete?.();
  proto.decode=function(bytes){
   const size=imageSize(bytes);if(!size)return decode.call(this,bytes);
   this.lazyBytes=images.find(bytes);this.Eb&&this.Eb(this);this.size(size[0],size[1]);
   // Report the image as loaded after the file import returns, as a real asynchronous decode would.
   const loaded=this.sb;loaded&&queueMicrotask(()=>loaded(this));
  };
  const unpack=image=>{
   if(image.unpacking)return;image.unpacking=true;pendingImages++;
   const bytes=image.lazyBytes;image.Eb=null;
   image.sb=()=>{image.lazyBytes=null;pendingImages--;queueRedraw();};
   decode.call(image,bytes);
  };
  const renderer=runtime.CanvasRenderer.prototype,drawImage=renderer._drawRiveImage,drawMesh=renderer._drawImageMesh;
  // The rig hides unused wardrobe variants with zero opacity, so those are never unpacked.
  // Ka is the renderer's inherited opacity stack (see _drawRiveImage in rive.js).
  const visible=(renderer,opacity)=>opacity*(renderer.Ka?.[renderer.Ka.length-1]??1)>0;
  renderer._drawRiveImage=function(image,blend,opacity){if(image.lazyBytes){if(unpackArmed&&visible(this,opacity))unpack(image);return;}return drawImage.apply(this,arguments);};
  renderer._drawImageMesh=function(image,blend,opacity){if(image.lazyBytes){if(unpackArmed&&visible(this,opacity))unpack(image);return;}return drawMesh.apply(this,arguments);};
 }
 Promise.all([compatibleWasm(),read('episodes.riv')]).then(async([wasm,buffer])=>{
  if(disposed)return;rive.RuntimeLoader.setWasmUrl('rive.wasm');rive.RuntimeLoader.setWasmBinary(wasm);rive.RuntimeLoader.setWasmFallbackUrl(null);
  await enableLazyImages(buffer);if(disposed)return;
  animation=new rive.Rive({buffer,canvas:document.getElementById('character'),artboard:'Main',stateMachines:'State Machine 1',autoplay:true,assetLoader:feet.load,layout:new rive.Layout({fit:rive.Fit.Contain}),onLoad:async()=>{
   await feet.ready();if(disposed)return;
   const model=animation.defaultViewModel();instance=model&&model.defaultInstance();if(!instance){report('error','Character data model missing');return;}
   animation.bindViewModelInstance(instance);animation.on(rive.EventType.RiveEvent,e=>{if(e?.data?.name==='actionFinished')report('actionFinished',String(currentAction));});window.setCharacterPaused(paused);animation.resizeDrawingSurfaceToCanvas(Math.min(window.devicePixelRatio||1,2));report('ready');
  },onLoadError:e=>report('error',describe(e))});
  window.addEventListener('resize',()=>animation?.resizeDrawingSurfaceToCanvas(Math.min(window.devicePixelRatio||1,2)));
 }).catch(e=>report('error',describe(e)));
})();</script></body></html>`;
