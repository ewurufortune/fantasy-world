import * as FS from 'expo-file-system/legacy';
import {Platform} from 'react-native';
import type {CustomerInfo} from 'react-native-purchases';
import {PREMIUM_ENTITLEMENT,GOD_MODE_ENTITLEMENT} from './catalog';
const key='ep2-membership-v1',path=FS.documentDirectory+key+'.json';
// god: the God Mode tier is active too (it always comes with Premium).
export type Membership={expiresAt:number;god?:boolean};
export async function readMembership():Promise<Membership|null>{
 try{const raw=Platform.OS==='web'?localStorage.getItem(key):(await FS.getInfoAsync(path)).exists?await FS.readAsStringAsync(path):null;const value=raw?JSON.parse(raw):null;return Number.isFinite(value?.expiresAt)&&value.expiresAt>Date.now()?value:null;}catch{return null;}
}
export async function cacheMembership(info:CustomerInfo){
 const entitlement=info.entitlements.active[PREMIUM_ENTITLEMENT];
 const expiresAt=entitlement?.isActive?(entitlement.expirationDate===null?Number.MAX_SAFE_INTEGER:Date.parse(entitlement.expirationDate||'')):0;
 const god=info.entitlements.active[GOD_MODE_ENTITLEMENT];
 const godActive=!!god?.isActive&&(god.expirationDate===null||Date.parse(god.expirationDate||'')>Date.now());
 const raw=JSON.stringify({expiresAt:Number.isFinite(expiresAt)?expiresAt:0,god:godActive});
 if(Platform.OS==='web')localStorage.setItem(key,raw);else await FS.writeAsStringAsync(path,raw);
}
export async function hydrateMembership<T>(value:T):Promise<T>{if(value&&typeof value==='object')Object.assign(value,{membership:await readMembership()});return value;}
