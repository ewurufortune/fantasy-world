export const CASH_AMOUNTS={fw_cash_30k:30,fw_cash_100k:100,fw_cash_250k:250,fw_cash_600k:600};
export const ENTITLEMENT='premium';
// Call with freshly fetched CustomerInfo. Subscriptions pay nothing here: what they give is applied in the game itself.
export function eligibleGrants(info,ledger){
 const grants=[];const now=Date.parse(info.requestDate);if(!Number.isFinite(now))return grants;
 for(const tx of info.nonSubscriptionTransactions||[]){const amount=CASH_AMOUNTS[tx.productIdentifier];if(amount&&tx.transactionIdentifier&&Date.parse(tx.purchaseDate)>=ledger.startedAt)grants.push({id:`cash:${tx.transactionIdentifier}`,amount});}
 return grants.filter(g=>!ledger.delivered[g.id]);
}
