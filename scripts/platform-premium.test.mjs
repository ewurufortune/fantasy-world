import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
async function compile(path,prefix='') {
 const source=fs.readFileSync(new URL(path,import.meta.url),'utf8').replace(/^import .*;$/gm,'');
 const code=ts.transpileModule(prefix+source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
 return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}
const catalog=await compile('../src/purchases/catalog.ts');
test('both stores sell four cash packs and the Premium and God Mode monthly and yearly plans',()=>{
 for(const platform of ['ios','android']){
 const items=catalog.productsForPlatform(platform);
 assert.equal(items.filter(p=>p.kind==='cash').length,4);
 assert.deepEqual(items.filter(catalog.isSubscription).map(p=>p.id),['fw_premium_monthly','fw_premium_yearly','fw_godmode_monthly','fw_godmode_yearly']);
 }
 assert.deepEqual(catalog.PRODUCTS.filter(catalog.isSubscription).map(p=>[p.id,p.usd]),[['fw_premium_monthly',2.99],['fw_premium_yearly',12],['fw_godmode_monthly',8.99],['fw_godmode_yearly',30]]);
 assert.equal(catalog.tierOf(catalog.PRODUCTS.find(p=>p.id==='fw_godmode_yearly')),'god');
 assert.equal(catalog.tierOf(catalog.PRODUCTS.find(p=>p.id==='fw_cash_30k')),null);
});
const files=new Map();globalThis.__membershipHarness={FS:{documentDirectory:'test/',getInfoAsync:async p=>({exists:files.has(p)}),readAsStringAsync:async p=>files.get(p),writeAsStringAsync:async(p,s)=>files.set(p,s)},Platform:{OS:'android'},PREMIUM_ENTITLEMENT:catalog.PREMIUM_ENTITLEMENT,GOD_MODE_ENTITLEMENT:catalog.GOD_MODE_ENTITLEMENT};
const member=await compile('../src/purchases/membership.ts','const {FS,Platform,PREMIUM_ENTITLEMENT,GOD_MODE_ENTITLEMENT}=globalThis.__membershipHarness;\n');
const info=e=>({entitlements:{active:e?{[catalog.PREMIUM_ENTITLEMENT]:e}:{}}});
test('lifetime entitlement survives JSON cache and revoked entitlement clears it',async()=>{
 await member.cacheMembership(info({isActive:true,expirationDate:null}));
 assert.equal((await member.readMembership()).expiresAt,Number.MAX_SAFE_INTEGER);
 await member.cacheMembership(info(null));assert.equal(await member.readMembership(),null);
});
test('subscriptions retain expiry and malformed dates never grant Premium',async()=>{
 const future=Date.now()+3600000;
 await member.cacheMembership(info({isActive:true,expirationDate:new Date(future).toISOString()}));assert.equal((await member.readMembership()).expiresAt,future);
 for(const expirationDate of [new Date(0).toISOString(),'invalid',undefined]){
 await member.cacheMembership(info({isActive:true,expirationDate}));assert.equal(await member.readMembership(),null);
 }
});
test('God Mode is cached with Premium and clears when its entitlement goes',async()=>{
 const future=new Date(Date.now()+3600000).toISOString();
 const e={isActive:true,expirationDate:future};
 await member.cacheMembership({entitlements:{active:{[catalog.PREMIUM_ENTITLEMENT]:e,[catalog.GOD_MODE_ENTITLEMENT]:e}}});
 assert.equal((await member.readMembership()).god,true);
 await member.cacheMembership(info(e));assert.equal((await member.readMembership()).god,false);
});
