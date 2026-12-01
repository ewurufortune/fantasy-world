import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {footwearVisibilitySource} from '../src/footwear-visibility-source.mjs';

// Minimal stand-in for the Rive runtime's canvas image and renderer classes.
function fakeRuntime(){
 const unpacked=[],drawn=[];
 class RenderImage{size(w,h){this.width=w;this.height=h;}decode(bytes){unpacked.push(this);this.Sc={};queueMicrotask(()=>this.sb?.(this));}delete(){}}
 class CanvasRenderer{constructor(){this.Ka=[1];}_drawRiveImage(image){drawn.push(image);}_drawImageMesh(image){drawn.push(image);}}
 return {runtime:{renderFactory:{makeRenderImage:()=>new RenderImage()},CanvasRenderer},RenderImage,CanvasRenderer,unpacked,drawn};
}

test('native renderer binds data, preserves matching mouth/lips and does not restart gestures on clothing updates',async()=>{
 const source=readFileSync(new URL('../src/native-character-document.ts',import.meta.url),'utf8').replace('${footwearVisibilitySource}',footwearVisibilitySource);
 const script=source.split('<script>')[1].split('</script>')[0];
 const numbers=new Map(),messages=[];let triggers=0,pauses=0,resumes=0,cleanups=0,cancellations=0,scheduled=0,queued=[];const frame=()=>{const run=queued;queued=[];run.forEach(fn=>fn());};
 const instance={number(name){if(!numbers.has(name))numbers.set(name,{value:0});return numbers.get(name);},trigger(){return {trigger(){triggers++;}};}};
 const window={ReactNativeWebView:{postMessage(m){messages.push(JSON.parse(m));}},addEventListener(){},devicePixelRatio:2};
 class Request{open(){}send(){this.response=new ArrayBuffer(4);queueMicrotask(()=>this.onload());}}
 const listeners={};class Rive{drawFrame(){}cleanup(){cleanups++;}stopRendering(){pauses++;}startRendering(){resumes++;}on(type,fn){listeners[type]=fn;}constructor(options){queueMicrotask(options.onLoad);}defaultViewModel(){return {defaultInstance:()=>instance};}bindViewModelInstance(v){assert.equal(v,instance);}resizeDrawingSurfaceToCanvas(){}}
 const context=vm.createContext({WebAssembly:{validate:()=>true},atob,Uint8Array,window,document:{getElementById(){return {};}},XMLHttpRequest:Request,clearTimeout,cancelAnimationFrame(){cancellations++;},requestAnimationFrame(fn){scheduled++;queued.push(fn);return 1;}, console,queueMicrotask,rive:{RuntimeLoader:{setWasmUrl(){},setWasmBinary(){},setWasmFallbackUrl(){},awaitInstance:async()=>fakeRuntime().runtime},Rive,EventType:{RiveEvent:'riveevent'},Layout:class {},Fit:{Contain:1}}});
 vm.runInContext(script,context);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(messages[0].type,'ready');
 const beforePause=scheduled;window.setCharacterPaused(true);frame();assert.equal(scheduled,beforePause,'paused characters do not keep scheduling lip frames');assert.ok(cancellations>0);window.setCharacterPaused(false);assert.equal(pauses,1);assert.equal(resumes,2);
 const state={appearance:{mouth:3,lips:3,lipColor:5,shirtVariant:2},action:{id:10,sequence:1},posture:'seated'};
 window.updateCharacter(state);numbers.get('lips').value=14;numbers.get('lipColor').value=1;frame();assert.equal(numbers.get('mouth').value,3);assert.equal(numbers.get('lips').value,3);assert.equal(numbers.get('lipColor').value,5);assert.equal(numbers.get('postureMode').value,1);assert.equal(triggers,1);
 window.updateCharacter({...state,appearance:{...state.appearance,shirtVariant:4}});assert.equal(triggers,1);
 window.updateCharacter({...state,action:{id:10,sequence:2}});assert.equal(triggers,2);
 listeners.riveevent({data:{name:'actionFinished'}});assert.deepEqual(messages.at(-1),{type:'actionFinished',message:'10'},'reports which story action finished');
 window.disposeCharacter();window.disposeCharacter();assert.equal(cleanups,1,'renderer is released exactly once');const beforeDispose=scheduled;frame();window.setCharacterPaused(false);assert.equal(scheduled,beforeDispose,'disposed characters cannot restart their loop');
});

 test('native footwear script is bundled text, not runtime function serialization',()=>{
 const source=readFileSync(new URL('../src/native-character-document.ts',import.meta.url),'utf8');
 assert.ok(!source.includes('.toString()'));
 assert.equal(footwearVisibilitySource,readFileSync(new URL('../src/footwear-visibility.mjs',import.meta.url),'utf8').replace('export function createFootwearVisibility','function createFootwearVisibility'));
 });

for(const supportsPrimary of [true,false])test(`native WASM uses ${supportsPrimary?'primary':'bundled fallback'} without network`,async()=>{
 const source=readFileSync(new URL('../src/native-character-document.ts',import.meta.url),'utf8').replace('${footwearVisibilitySource}',footwearVisibilitySource);
 const script=source.split('<script>')[1].split('</script>')[0];
 const reads=[],messages=[];let selected;
 const primary=new ArrayBuffer(4),fallback=new ArrayBuffer(8);
 class Request{open(method,name){this.name=name;reads.push(name);}send(){this.response=this.name==='rive.wasm'?primary:fallback;queueMicrotask(()=>this.onload());}}
 const window={ReactNativeWebView:{postMessage(m){messages.push(JSON.parse(m));}},addEventListener(){}};
 const context=vm.createContext({atob,Uint8Array,window,console,queueMicrotask,WebAssembly:{validate:b=>b===fallback||supportsPrimary},document:{getElementById(){return {};}},XMLHttpRequest:Request,rive:{RuntimeLoader:{setWasmUrl(url){assert.equal(url,'rive.wasm','bundled WASM name');},setWasmBinary(b){selected=b;},setWasmFallbackUrl(url){assert.equal(url,null,'no CDN fallback');},awaitInstance:async()=>fakeRuntime().runtime},Rive:class {},Layout:class {},Fit:{Contain:1}}});
 vm.runInContext(script,context);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(selected,supportsPrimary?primary:fallback);
 assert.equal(reads.includes('rive_fallback.wasm'),!supportsPrimary);
 assert.ok(reads.every(name=>!name.includes('://')));
 assert.deepEqual(messages,[]);
});

test('Android GPU shader warnings do not fail Rive startup, real shader errors still do',()=>{
 const source=readFileSync(new URL('../src/native-character-document.ts',import.meta.url),'utf8');
 const script=source.split('<script data-role="webgl-compat">')[1].split('</script>')[0];
 class WebGLRenderingContext{constructor(ok){this.ok=ok;this.COMPILE_STATUS=1;this.LINK_STATUS=2;}getShaderInfoLog(){return 'WARNING: 0:2: extension directive ignored\n';}getProgramInfoLog(){return 'WARNING: varying unused';}getShaderParameter(){return this.ok;}getProgramParameter(){return this.ok;}}
 vm.runInContext(script,vm.createContext({window:{WebGLRenderingContext}}));
 const working=new WebGLRenderingContext(true),broken=new WebGLRenderingContext(false);
 assert.equal(working.getShaderInfoLog({}),'');
 assert.equal(working.getProgramInfoLog({}),'');
 assert.match(broken.getShaderInfoLog({}),/WARNING/);
 assert.match(broken.getProgramInfoLog({}),/WARNING/);
});

test('fragment shaders fall back to mediump only on GPUs without highp',()=>{
 const source=readFileSync(new URL('../src/native-character-document.ts',import.meta.url),'utf8');
 const script=source.split('<script data-role="webgl-compat">')[1].split('</script>')[0];
 const shader='precision highp float;\nvoid main(){}';
 class WebGLRenderingContext{constructor(highp){this.highp=highp;this.FRAGMENT_SHADER=1;this.VERTEX_SHADER=2;this.SHADER_TYPE=3;this.HIGH_FLOAT=4;}shaderSource(s,text){s.text=text;}getShaderParameter(s,name){return name===this.SHADER_TYPE?s.type:true;}getShaderPrecisionFormat(){return {precision:this.highp?23:0};}getShaderInfoLog(){return '';}getProgramInfoLog(){return '';}}
 vm.runInContext(script,vm.createContext({window:{WebGLRenderingContext}}));
 const compile=(highp,type)=>{const s={type};new WebGLRenderingContext(highp).shaderSource(s,shader);return s.text;};
 assert.match(compile(false,1),/precision mediump float/);
 assert.equal(compile(true,1),shader);
 assert.equal(compile(false,2),shader,'vertex shaders always support highp');
});

test('wardrobe images stay compressed until the dressed character draws them',async()=>{
 const source=readFileSync(new URL('../src/native-character-document.ts',import.meta.url),'utf8').replace('${footwearVisibilitySource}',footwearVisibilitySource);
 const script=source.split('<script>')[1].split('</script>')[0];
 const fake=fakeRuntime(),instance={number:()=>({value:0}),trigger:()=>({trigger(){}})};let frame=()=>{},drawFrames=0;
 const window={ReactNativeWebView:{postMessage(){}},addEventListener(){},devicePixelRatio:1};
 const png=new Uint8Array(32);png.set([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,13,0x49,0x48,0x44,0x52]);png[19]=40;png[23]=20;png[27]=7;
 const file=new Uint8Array(3+png.length);file.set([0xd4,0x01,png.length]);file.set(png,3);
 class Request{open(){}send(){this.response=file.buffer;queueMicrotask(()=>this.onload());}}
 class Rive{constructor(options){queueMicrotask(options.onLoad);}on(){}defaultViewModel(){return {defaultInstance:()=>instance};}bindViewModelInstance(){}resizeDrawingSurfaceToCanvas(){}startRendering(){}stopRendering(){}drawFrame(){drawFrames++;}}
 const context=vm.createContext({atob,Uint8Array,window,console,queueMicrotask,WebAssembly:{validate:()=>true},document:{getElementById(){return {};}},XMLHttpRequest:Request,clearTimeout,cancelAnimationFrame(){},requestAnimationFrame(fn){frame=fn;return 1;},rive:{RuntimeLoader:{setWasmUrl(){},setWasmBinary(){},setWasmFallbackUrl(){},awaitInstance:async()=>fake.runtime},Rive,EventType:{RiveEvent:"riveevent"},Layout:class {},Fit:{Contain:1}}});
 vm.runInContext(script,context);await new Promise(resolve=>setImmediate(resolve));
 const image=new fake.RenderImage();let loaded=0;image.sb=()=>loaded++;image.decode(png.slice());
 assert.equal(fake.unpacked.length,0,'decode only records the bytes');
 assert.equal(image.lazyBytes.buffer,file.buffer,'packed bytes point into the character file instead of a copy');
 assert.deepEqual([...image.lazyBytes],[...png]);assert.deepEqual([image.width,image.height],[40,20]);
 await Promise.resolve();assert.equal(loaded,1,'Rive still sees the image as loaded');
 const renderer=new fake.CanvasRenderer();
 renderer._drawRiveImage(image,0,1);assert.equal(fake.unpacked.length,0,'the unbound rig draws every variant, so nothing unpacks yet');
 window.updateCharacter({appearance:{lips:0,lipColor:0},action:{id:0,sequence:0},posture:'standing'});
 renderer._drawRiveImage(image,0,0);assert.equal(fake.unpacked.length,0,'hidden images stay packed');
 renderer._drawImageMesh(image,0,1);assert.equal(fake.unpacked.length,1,'a visible image unpacks');
 renderer._drawImageMesh(image,0,1);assert.equal(fake.unpacked.length,1,'and only once');
 await Promise.resolve();frame();assert.ok(drawFrames>0,'the character redraws once the image is ready');
 renderer._drawRiveImage(image,0,1);assert.deepEqual(fake.drawn,[image]);
 const other=new fake.RenderImage();other.decode(new Uint8Array([1,2,3]));assert.equal(fake.unpacked.at(-1),other,'non-PNG images decode immediately');
});

test('bundled WASM binaries are valid and match the installed runtime',()=>{
 for(const name of ['rive.wasm','rive_fallback.wasm']){
  const bytes=readFileSync(new URL('../assets/rive-runtime/'+name,import.meta.url));
  assert.ok(WebAssembly.validate(bytes),name);
  assert.deepEqual(bytes,readFileSync(new URL('../node_modules/@rive-app/canvas/'+name,import.meta.url)));
 }
});

test('WebP wardrobe images stay packed too, and same-length images with matching tails are not mixed up',async()=>{
 const source=readFileSync(new URL('../src/native-character-document.ts',import.meta.url),'utf8').replace('${footwearVisibilitySource}',footwearVisibilitySource);
 const script=source.split('<script>')[1].split('</script>')[0];
 const fake=fakeRuntime(),window={ReactNativeWebView:{postMessage(){}},addEventListener(){},devicePixelRatio:1};
 // Two lossy VP8X WebPs of the same length and the same last bytes: 300x200 and 64x48.
 const webp=(w,h,fill)=>{const b=new Uint8Array(64).fill(fill);b.set([...'RIFF'].map(c=>c.charCodeAt(0)),0);b.set([...'WEBPVP8X'].map(c=>c.charCodeAt(0)),8);
  b.set([(w-1)&255,(w-1)>>8,0,(h-1)&255,(h-1)>>8,0],24);b.fill(0,40);return b;};
 const a=webp(300,200,1),b=webp(64,48,2),file=new Uint8Array(3+a.length+3+b.length);
 file.set([0xd4,0x01,a.length]);file.set(a,3);file.set([0xd4,0x01,b.length],3+a.length);file.set(b,6+a.length);
 class Request{open(){}send(){this.response=file.buffer;queueMicrotask(()=>this.onload());}}
 class Rive{constructor(options){queueMicrotask(options.onLoad);}on(){}defaultViewModel(){return {defaultInstance:()=>({number:()=>({value:0}),trigger:()=>({trigger(){}})})};}bindViewModelInstance(){}resizeDrawingSurfaceToCanvas(){}startRendering(){}stopRendering(){}drawFrame(){}}
 const context=vm.createContext({atob,Uint8Array,window,console,queueMicrotask,WebAssembly:{validate:()=>true},document:{getElementById(){return {};}},XMLHttpRequest:Request,clearTimeout,cancelAnimationFrame(){},requestAnimationFrame(){return 1;},rive:{RuntimeLoader:{setWasmUrl(){},setWasmBinary(){},setWasmFallbackUrl(){},awaitInstance:async()=>fake.runtime},Rive,EventType:{RiveEvent:"riveevent"},Layout:class {},Fit:{Contain:1}}});
 vm.runInContext(script,context);await new Promise(resolve=>setImmediate(resolve));
 for(const [bytes,size] of [[a,[300,200]],[b,[64,48]]]){
  const image=new fake.RenderImage();image.decode(bytes.slice());
  assert.equal(fake.unpacked.length,0,'decode only records the bytes');
  assert.equal(image.lazyBytes.buffer,file.buffer,'packed bytes point into the character file');
  assert.deepEqual([...image.lazyBytes],[...bytes],'each image finds its own bytes');assert.deepEqual([image.width,image.height],size);
 }
});
