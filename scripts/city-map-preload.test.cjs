const test=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const vm=require('node:vm');
const fs=require('node:fs');
function load(prefetch){
 const output=ts.transpileModule(fs.readFileSync('src/classic/cities/preload.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const exports={};
 vm.runInNewContext(output,{exports,setTimeout,clearTimeout,Promise,require(name){
  if(name==='react-native')return {Image:{prefetch}};
  if(name==='expo-asset')return {Asset:{fromModule:source=>({uri:source})}};
  if(name==='./motion')return {JET:'jet'};
  return {artFor:id=>({day:id+'-day',night:id+'-night',cars:{day:'cars-day',night:'cars-night'}})};
 }});
 return exports;
}
test('city map preload fetches the art for the time of day once, and retries failures',async()=>{
 const calls=[];let fail=true;
 const m=load(async uri=>{calls.push(uri);return !(fail&&uri==='paris-night');});
 assert.equal(await m.preloadCityMap('paris',true),false);
 fail=false;
 assert.equal(await m.preloadCityMap('paris',true),true);
 assert.equal(await m.preloadCityMap('paris',true),true);
 assert.deepEqual(calls,['paris-night','cars-night','jet','paris-night','cars-night','jet']);
 await m.preloadCityMap('paris',false);
 assert.deepEqual(calls.slice(6),['paris-day','cars-day','jet']);
});
test('waiting for the city map never takes longer than the cap',async()=>{
 const m=load(()=>new Promise(()=>{}));
 const start=Date.now();assert.equal(await m.cityMapReady('tokyo',30),false);assert.ok(Date.now()-start<1000);
});
test('night runs from 7 pm to 6 am',()=>{
 const m=load(async()=>true);
 assert.equal(m.isNight(new Date(2026,0,1,19)),true);assert.equal(m.isNight(new Date(2026,0,1,5)),true);
 assert.equal(m.isNight(new Date(2026,0,1,6)),false);assert.equal(m.isNight(new Date(2026,0,1,18)),false);
});
