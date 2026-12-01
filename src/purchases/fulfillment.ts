import type {CustomerInfo} from 'react-native-purchases';
import {createDeliveryQueue} from './delivery.mjs';
import {readLedger,writeLedger} from './local-store';
import {loadCampaign,saveCampaign} from '../strategy/campaign-store';
/** Where bought cash goes: a save to load, credit (in thousands of dollars) and save again. */
export type DeliveryTarget={load:()=>Promise<any>;save:(game:any)=>Promise<void>;credit:(game:any,thousands:number)=>void};
// Only entered outside the running campaign, avoiding stale in-memory saves. Classic passes its open career as the target.
const deliver=createDeliveryQueue({readLedger,writeLedger,loadCampaign,saveCampaign});
export function deliverPurchases(info:CustomerInfo,target?:DeliveryTarget):Promise<number>{return (deliver as any)(info,target);}
