const test=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const vm=require('node:vm');
const fs=require('node:fs');
test('scene preload deduplicates, limits concurrent downloads and retries failures',async()=>{
 let inFlight=0,max=0,calls=0,fail=true;
 const output=ts.transpileModule(fs.readFileSync('src/preload-location.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const exports={};
 vm.runInNewContext(output,{exports,require(name){
  if(name==='react-native')return {Image:{prefetch:async()=>{calls++;max=Math.max(max,++inFlight);await new Promise(r=>setImmediate(r));inFlight--;return !fail;}}};
  if(name==='expo-asset')return {Asset:{fromModule:source=>({uri:source})}};
  return {locationAssets:{office:['a','b','c','a'].map(source=>({source}))}};
 }});
 const first=exports.preloadLocation('office');assert.equal(exports.preloadLocation('office'),first);await first;
 fail=false;await exports.preloadLocation('office');assert.equal(calls,5);assert.equal(max,2);
 await exports.preloadLocation('office');assert.equal(calls,5);
});

test('custom scenery has its own preload cache and never suppresses a different backdrop',async()=>{
 const calls=[];
 const output=ts.transpileModule(fs.readFileSync('src/preload-location.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const exports={};vm.runInNewContext(output,{exports,require(name){
  if(name==='react-native')return {Image:{prefetch:async uri=>{calls.push(uri);return true;}}};
  if(name==='expo-asset')return {Asset:{fromModule:source=>({uri:source})}};
  return {locationAssets:{office:[{source:'standard-wall'}]}};
 }});
 await exports.preloadLocation('office');
 await exports.preloadLocation('office',[{source:'press-wall'},{source:'desk'}]);
 await exports.preloadLocation('office',[{source:'press-wall'},{source:'desk'}]);
 assert.deepEqual(calls,['standard-wall','press-wall','desk']);
});
