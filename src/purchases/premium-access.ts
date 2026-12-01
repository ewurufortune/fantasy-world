import {useCallback,useEffect,useState} from 'react';
import {readMembership} from './membership';
import {refreshMembership} from './revenuecat';
import {setPremiumAccess} from '../../strategy/classic-premium.js';
// Premium is one membership for every mode. This reads the cached membership (refreshed from the store when it can be)
// and tells the Classic engine, which keeps the cities abroad and the extra save slots locked without it.
export async function checkPremium(refresh=true){
 if(refresh)await refreshMembership().catch(()=>{});
 const membership=await readMembership().catch(()=>null),on=!!membership;
 setPremiumAccess(on,!!membership?.god);
 return on;
}
/** [premium, recheck]: call recheck after the store closes. */
export function usePremium(){
 const [on,setOn]=useState(false);
 const recheck=useCallback(async()=>{const v=await checkPremium();setOn(v);return v;},[]);
 // Show the cached membership at once, then confirm it with the store.
 useEffect(()=>{let live=true;void checkPremium(false).then(v=>{if(live)setOn(v);}).then(recheck);return()=>{live=false;};},[recheck]);
 return [on,recheck] as const;
}
