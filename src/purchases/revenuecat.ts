import {cacheMembership} from './membership';
import {Platform} from 'react-native';
import Constants from 'expo-constants';
import type {CustomerInfo,PurchasesStoreProduct} from 'react-native-purchases';
import {deliverPurchases,type DeliveryTarget} from './fulfillment';
import {PREMIUM_ENTITLEMENT,productsForPlatform,isSubscription,PURCHASES_ENABLED} from './catalog';
let configured:Promise<typeof import('react-native-purchases').default>|undefined;
async function sdk(){
 if(Platform.OS==='web'||Constants.appOwnership==='expo')throw new Error('Purchases are available in the iPhone and Android builds.');
 if(!configured)configured=(async()=>{
  const key=Platform.OS==='ios'?(process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || 'appl_MZduXcpzItZHEohBKVjYIoplmLU'):(process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || '');
  if(!key)throw new Error('The store is not connected yet.');
  const {default:Purchases}=await import('react-native-purchases');
  Purchases.configure({apiKey:key});return Purchases;
 })().catch(e=>{configured=undefined;throw e;});
 return configured;
}
// Google Play names a subscription product `subscriptionId:basePlanId`; App Store products are just the id.
export const baseId=(identifier:string)=>identifier.split(':')[0];
export function hasPremium(info:CustomerInfo|null){return !!info?.entitlements.active[PREMIUM_ENTITLEMENT]?.isActive;}
// Store calls that can stall on a slow network give up after this long, so the store never stays locked.
const STORE_TIMEOUT_MS=20000;
function withTimeout<T>(work:Promise<T>,message:string):Promise<T>{
 return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error(message)),STORE_TIMEOUT_MS);work.then(v=>{clearTimeout(timer);resolve(v);},e=>{clearTimeout(timer);reject(e);});});
}
const SLOW=(Platform.OS==='ios'?'The App Store':'Google Play')+' is taking too long to respond. Check your connection and tap Refresh store.';
async function fetchProducts(p:Awaited<ReturnType<typeof sdk>>,ids:string[],subscriptions:boolean){
 if(!ids.length)return [];
 return withTimeout(p.getProducts(ids,subscriptions?p.PRODUCT_CATEGORY.SUBSCRIPTION:p.PRODUCT_CATEGORY.NON_SUBSCRIPTION),SLOW);
}
// Loads each part on its own, so one failing request (such as subscriptions) does not hide the other products.
export async function loadStore(target?:DeliveryTarget){
 const p=await withTimeout(sdk(),SLOW);
 const catalog=productsForPlatform(Platform.OS);
 const subscriptions=catalog.filter(isSubscription).map(x=>x.id);
 const oneTime=catalog.filter(x=>!isSubscription(x)).map(x=>x.id);
 const [info,nonSubscriptionProducts,subscriptionProducts]=await Promise.allSettled([
  withTimeout(p.invalidateCustomerInfoCache().then(()=>p.getCustomerInfo()),SLOW),fetchProducts(p,oneTime,false),fetchProducts(p,subscriptions,true),
 ]);
 const products=[nonSubscriptionProducts,subscriptionProducts].flatMap(r=>r.status==='fulfilled'?r.value:[]);
 const failed=[info,nonSubscriptionProducts,subscriptionProducts].find(r=>r.status==='rejected') as PromiseRejectedResult|undefined;
 if(!products.length&&failed)throw failed.reason;
 const customer=info.status==='fulfilled'?info.value:null;
 if(customer){await cacheMembership(customer);await deliverPurchases(customer,target);}
 return {info:customer,products};
}
// Asks the App Store for one product again, for a tap on an item that did not load with the rest.
export async function findProduct(id:string){
 const item=productsForPlatform(Platform.OS).find(x=>x.id===id);if(!item)return null;
 const p=await withTimeout(sdk(),SLOW);
 return (await fetchProducts(p,[id],isSubscription(item))).find(x=>baseId(x.identifier)===id)??null;
}
export async function restoreStore(target?:DeliveryTarget){const info=await (await sdk()).restorePurchases();await cacheMembership(info);await deliverPurchases(info,target);return info;}
// Cash goes to `target` (the save the store was opened from), or the strategy campaign when there is none.
export async function buyProduct(product:PurchasesStoreProduct,target?:DeliveryTarget){
 if(!PURCHASES_ENABLED)throw new Error('Purchases are not available yet.');
 if(!productsForPlatform(Platform.OS).some(item=>item.id===baseId(product.identifier)))throw new Error('This purchase is not available on this device.');
 const p=await sdk();
 // Earlier undelivered cash must not block a new purchase.
 await deliverPurchases(await p.getCustomerInfo(),target).catch(()=>0);
 const result=await p.purchaseStoreProduct(product);await cacheMembership(result.customerInfo);
 const delivered=await deliverPurchases(result.customerInfo,target).catch(()=>0);
 return {...result,delivered};
}
export async function manageSubscription(){return (await sdk()).showManageSubscriptions();}

// Refresh entitlement without writing campaign balances while the game is running.
export async function refreshMembership(){if(Platform.OS==='web'||Constants.appOwnership==='expo')return;try{await cacheMembership(await (await sdk()).getCustomerInfo());}catch{/* Offline: retain only the unexpired cached entitlement. */}}
