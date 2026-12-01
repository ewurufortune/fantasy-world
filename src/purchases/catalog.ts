// Store amounts are USD base prices; in-game funds are stored in thousands. Cash pack sizes and prices are placeholders
// until they are decided; change them here and in App Store Connect / Play Console together.
// Premium and God Mode are two tiers of one subscription group. God Mode includes everything Premium gives, so every
// God Mode product also unlocks the Premium entitlement in RevenueCat.
export const PREMIUM_ENTITLEMENT='premium';
export const GOD_MODE_ENTITLEMENT='god_mode';
export const PRODUCTS=[
 {id:'sl_cash_30k',name:'Ring light money',funds:30,usd:0.99,kind:'cash'},
 {id:'sl_cash_100k',name:'New mic money',funds:100,usd:2.99,kind:'cash'},
 {id:'sl_cash_250k',name:'Studio upgrade',funds:250,usd:5.99,kind:'cash'},
 {id:'sl_cash_600k',name:'Brand deal bundle',funds:600,usd:9.99,kind:'cash'},
 {id:'sl_premium_monthly',name:'Premium monthly',usd:2.99,kind:'monthly',tier:'premium'},
 {id:'sl_premium_yearly',name:'Premium yearly',usd:12,kind:'yearly',tier:'premium'},
 {id:'sl_godmode_monthly',name:'God Mode monthly',usd:8.99,kind:'monthly',tier:'god'},
 {id:'sl_godmode_yearly',name:'God Mode yearly',usd:30,kind:'yearly',tier:'god'},
] as const;
export type Product=typeof PRODUCTS[number];
// Both stores sell the same items: four cash packs and the two subscription tiers.
export function productsForPlatform(_platform:string){return PRODUCTS.slice();}
export function isSubscription(product:Product){return product.kind==='monthly'||product.kind==='yearly';}
export const tierOf=(product:Product)=>'tier' in product?product.tier:null;
// Sales are open in store builds.
export const SALES_ENABLED=true;

// Separate TestFlight build; production remains closed until purchase testing passes.
export const PURCHASE_TESTING=process.env.EXPO_PUBLIC_PURCHASE_TESTING==='true';
export const PURCHASES_ENABLED=SALES_ENABLED||PURCHASE_TESTING;
