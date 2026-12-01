import test from 'node:test';
import assert from 'node:assert/strict';
import {createDeliveryQueue} from '../src/purchases/delivery.mjs';
const info={requestDate:'2026-10-04T12:00:00Z',nonSubscriptionTransactions:[{transactionIdentifier:'paid-1',productIdentifier:'fw_cash_100k',purchaseDate:'2026-10-04T12:01:00Z'}]};
function storage(){
 const state={ledger:null,campaign:{funds:20},failSave:false,failAck:false};
 const copy=x=>structuredClone(x);
 const deps={readLedger:async()=>copy(state.ledger),loadCampaign:async()=>copy(state.campaign),writeLedger:async v=>{if(state.failAck&&v.pending.length===0)throw new Error('interrupted acknowledgment');state.ledger=copy(v);},saveCampaign:async v=>{if(state.failSave)throw new Error('interrupted campaign write');state.campaign=copy(v);}};
 return {state,deps};
}
test('parallel refreshes credit one paid receipt only once',async()=>{const {state,deps}=storage();const deliver=createDeliveryQueue(deps);assert.deepEqual(await Promise.all([deliver(info),deliver(info)]),[100,0]);assert.equal(state.campaign.funds,120);});
test('retry after campaign save failure retains the purchased cash',async()=>{const {state,deps}=storage();state.failSave=true;await assert.rejects(createDeliveryQueue(deps)(info));assert.equal(state.campaign.funds,20);state.failSave=false;await createDeliveryQueue(deps)(info);assert.equal(state.campaign.funds,120);assert.equal(state.ledger.pending.length,0);});
test('restart after cash commit before acknowledgment does not double credit',async()=>{const {state,deps}=storage();state.failAck=true;await assert.rejects(createDeliveryQueue(deps)(info));assert.equal(state.campaign.funds,120);state.failAck=false;assert.equal(await createDeliveryQueue(deps)(info),0);assert.equal(state.campaign.funds,120);});
test('cash waits for a career and cannot replay into a new career',async()=>{const {state,deps}=storage();state.campaign=null;await createDeliveryQueue(deps)(info);assert.equal(state.ledger.pending.length,1);state.campaign={funds:10};await createDeliveryQueue(deps)(info);assert.equal(state.campaign.funds,110);state.campaign={funds:10};await createDeliveryQueue(deps)(info);assert.equal(state.campaign.funds,10);});
test('cash bought in a Classic career goes to that career in dollars, once',async()=>{const {state,deps}=storage();const deliver=createDeliveryQueue(deps);let classic={player:{money:5000}};const target={load:async()=>structuredClone(classic),save:async v=>{classic=structuredClone(v);},credit:(g,k)=>{g.player.money+=k*1000;}};assert.equal(await deliver(info,target),100);assert.equal(classic.player.money,105000);assert.equal(state.campaign.funds,20,'the campaign is untouched');assert.equal(await deliver(info),0,'the campaign cannot claim it again');assert.equal(await deliver(info,target),0);assert.equal(classic.player.money,105000);});
