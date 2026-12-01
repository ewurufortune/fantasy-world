import {eligibleGrants} from './grants.mjs';

// The journal survives changing careers. The receipt and funds are committed in
// the same save before the journal acknowledges delivery.
// Cash goes to the save whose store it was bought in: the strategy campaign by default, or another `target`
// ({load, save, credit}) such as the open Classic career. Amounts are the product's thousands of dollars.
export function createDeliveryQueue({readLedger,writeLedger,loadCampaign,saveCampaign}) {
 let queue=Promise.resolve(0);
 const campaignTarget={load:loadCampaign,save:saveCampaign,credit:(campaign,amount)=>{campaign.funds+=amount;}};
 return (info,target=campaignTarget)=>{
  const run=queue.catch(()=>0).then(async()=>{
   let ledger=await readLedger();
   if(!ledger){
    const startedAt=Date.parse(info.requestDate);
    if(!Number.isFinite(startedAt))throw new Error('Could not verify purchase date.');
    ledger={startedAt,delivered:{},pending:[]};
   }
   for(const grant of eligibleGrants(info,ledger)){
    if(!ledger.pending.some(p=>p.id===grant.id))ledger.pending.push(grant);
   }
   await writeLedger(ledger);
   const campaign=await target.load();
   if(!campaign)return 0;
   let amount=0;
   campaign.purchaseGrants=campaign.purchaseGrants||{};
   for(const grant of ledger.pending){
    if(!campaign.purchaseGrants[grant.id]){
     target.credit(campaign,grant.amount);
     campaign.purchaseGrants[grant.id]=true;
     amount+=grant.amount;
    }
   }
   if(amount)await target.save(campaign);
   for(const grant of ledger.pending)ledger.delivered[grant.id]=true;
   ledger.pending=[];
   await writeLedger(ledger);
   return amount;
  });
  queue=run;
  return run;
 };
}
