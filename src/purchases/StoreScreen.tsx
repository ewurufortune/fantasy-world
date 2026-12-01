import Text from '../CampaignText';
import {readMembership} from './membership';
import {useEffect,useState} from 'react';
import {ActivityIndicator,Linking,Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {V,F} from '../classic/vice/theme';
import type {PurchasesStoreProduct} from 'react-native-purchases';
import {productsForPlatform,PURCHASES_ENABLED,PREMIUM_ENTITLEMENT,GOD_MODE_ENTITLEMENT,tierOf} from './catalog';
import {PRIVACY_POLICY_URL,TERMS_URL} from '../legal';
import {baseId,buyProduct,findProduct,hasPremium,loadStore,manageSubscription,restoreStore} from './revenuecat';
import type {DeliveryTarget} from './fulfillment';
// Going Live is one game (Career Mode); the Strategy and Story Mode pages are Essential Popstar's leftovers. Each mode has its own store page. Cash is bought for the save the page was opened from: the Classic career that is
// open, or the strategy campaign. Premium is one membership for the whole game: it is not tied to a mode, so every page
// sells the same plans and lists everything they unlock. The "premium" page (opened outside any save, from a locked save
// slot or a locked start) sells Premium only, and keeps any cash still waiting until a save's store is opened.
export type StorePage='classic'|'campaign'|'premium';
type Props={onBack:()=>void;page?:StorePage;target?:DeliveryTarget;saveName?:string};
const NO_SAVE:DeliveryTarget={load:async()=>null,save:async()=>{},credit:()=>{}};
const PREMIUM_GROUPS:{id:StorePage|'story'|'everywhere';title:string;items:string[]}[]=[
 {id:'classic',title:'Cities',items:['Fly to Tokyo (Shibuya Scramble, Akihabara Electric Town), São Paulo (Avenida Paulista), Sydney (the Opera House, Manly Beach), London (Camden Market) and Lagos (Yaba). Miami and Los Angeles stay free.']},
 {id:'everywhere',title:'Your career',items:['+50 energy: Next Week refills you to 150 instead of 100','All 5 save slots, not just slot 1','The Famous parent backstory: $250,000 and a name half of chat already knows']},
];
// God Mode is the top tier of the same subscription: everything above, plus these.
const GOD_PERKS=['Everything in Premium','300 energy every week instead of 100','Double the followers from every stream'];
const STORE_NAME=Platform.OS==='ios'?'App Store':'Google Play';
const ACCOUNT=Platform.OS==='ios'?'Apple ID':'Google Play account';
const UNAVAILABLE='Some items could not be loaded from the App Store. Check your connection and tap Refresh store, then try again.';
export default function StoreScreen({onBack,page='campaign',target,saveName}:Props){
 const catalog=productsForPlatform(Platform.OS);
 const where=page==='premium'?NO_SAVE:target;
 const cashFor=page==='classic'?(saveName?`${saveName}'s career`:'this career'):'your Strategy Mode game';
 const groups=[...PREMIUM_GROUPS].sort((a,b)=>Number(b.id===page)-Number(a.id===page));
 const [currentPlan,setCurrentPlan]=useState(''),[god,setGod]=useState(false);
 const plan=(info:any)=>{setCurrentPlan(info?.entitlements.active[PREMIUM_ENTITLEMENT]?.productIdentifier||'');setGod(!!info?.entitlements.active[GOD_MODE_ENTITLEMENT]?.isActive);};
 const [products,setProducts]=useState<PurchasesStoreProduct[]>([]),[premium,setPremium]=useState(false),[busy,setBusy]=useState(true),[message,setMessage]=useState(''),[pending,setPending]=useState('');
 async function refresh(){setPremium(!!await readMembership());if(Platform.OS==='web'){setBusy(false);return;}setBusy(true);setMessage('');try{const result=await loadStore(where);setProducts(result.products);if(result.info){setPremium(hasPremium(result.info));plan(result.info);}if(!catalog.every(item=>result.products.some(p=>baseId(p.identifier)===item.id)))setMessage(UNAVAILABLE);}catch(e){setMessage(e instanceof Error?e.message:'Could not load the store. Try again.');}finally{setBusy(false);}}
 useEffect(()=>{void refresh();},[]);
 async function restore(){setBusy(true);try{const info=await restoreStore(where);setPremium(hasPremium(info));plan(info);setMessage(info.entitlements.active[GOD_MODE_ENTITLEMENT]?.isActive?'God Mode restored.':hasPremium(info)?'Premium restored.':'No active subscription was found.');}catch(e){setMessage(e instanceof Error?e.message:'Could not restore purchases.');}finally{setBusy(false);}}
 // Every tap answers: a product that did not load is fetched again, and anything that still fails says so.
 async function buy(id:string){
  if(busy)return;
  if(!PURCHASES_ENABLED){setMessage('Purchases are not available yet.');return;}
  setBusy(true);setPending(id);setMessage(`Opening ${STORE_NAME}…`);
  try{
   let p=products.find(x=>baseId(x.identifier)===id)??null;
   if(!p){p=await findProduct(id);if(p)setProducts(list=>[...list.filter(x=>baseId(x.identifier)!==id),p!]);}
   if(!p){setMessage(UNAVAILABLE);return;}
   // If the App Store sheet never appears, say so instead of spinning quietly.
   const slow=setTimeout(()=>setMessage(`Still waiting for ${STORE_NAME}. Finish or cancel its window if one is open. If none appeared, check that you are signed in to ${STORE_NAME}, then try again.`),30000);
   const result=await buyProduct(p,where).finally(()=>clearTimeout(slow));const item=catalog.find(x=>x.id===id);
   const nowPremium=hasPremium(result.customerInfo);setPremium(nowPremium);plan(result.customerInfo);
   setMessage(item?.kind==='cash'?(result.delivered?`Purchase complete. $${result.delivered}K added to ${cashFor}.`:'Purchase complete. Your cash will be added when you next open the store in a save.'):result.customerInfo.entitlements.active[GOD_MODE_ENTITLEMENT]?.isActive?'Purchase complete. God Mode is active.':nowPremium?'Purchase complete. Premium is active.':'Purchase complete.');
  }catch(e:any){setMessage(e?.userCancelled?'Purchase cancelled.':e?.message||'Purchase could not be completed. Try again.');}
  finally{setBusy(false);setPending('');}
 }
 return <View style={{flex:1,backgroundColor:V.midnight}}><SafeAreaView style={{flex:1}}><View style={s.header}><Pressable accessibilityRole="button" disabled={busy} onPress={onBack} style={s.back}><Text style={s.link2}>‹ Back</Text></Pressable><Text style={s.title}>{page==='classic'?'Store':page==='campaign'?'Strategy Mode Store':'Premium'}</Text></View>{message||busy?<View style={s.status}>{busy&&<ActivityIndicator color={V.cyan}/>}{message?<Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[s.message,{flex:1}]}>{message}</Text>:null}{message&&!busy?<Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={()=>setMessage('')} style={{padding:6}}><Text style={s.link2}>✕</Text></Pressable>:null}</View>:null}<ScrollView contentContainerStyle={s.content}>
 <Text style={s.eyebrow}>{page==='campaign'?'STRATEGY MODE':'GOING LIVE'}</Text>
 {!PURCHASES_ENABLED&&<View style={s.notice}><Text style={s.link2}>Store preview · Purchases are not available yet.</Text></View>}
  <View style={s.premium}><Text style={s.eyebrow}>{premium?'✓ PREMIUM ACTIVE':'PREMIUM'}</Text><Text style={s.title}>{premium?'Your Premium benefits':'Get Premium'}</Text>
 <Text style={s.darkBody}>One membership unlocks everything, in every save. God Mode adds even more on top.</Text>
 {groups.map(group=><View key={group.id} style={{gap:6}}><Text style={s.groupTitle}>{group.title}</Text>{group.items.map(benefit=><View key={benefit} style={{flexDirection:'row',gap:10}}><Text style={s.darkBody}>•</Text><Text style={[s.darkBody,{flex:1}]}>{benefit}</Text></View>)}</View>)}
 {(['premium','god'] as const).map(tier=><View key={tier} style={{gap:10}}>
  {tier==='god'?<View style={{gap:6,marginTop:6}}><Text style={s.groupTitle}>{god?'✓ GOD MODE ACTIVE':'GOD MODE'}</Text>{GOD_PERKS.map(perk=><View key={perk} style={{flexDirection:'row',gap:10}}><Text style={s.darkBody}>•</Text><Text style={[s.darkBody,{flex:1}]}>{perk}</Text></View>)}</View>:null}
  {catalog.filter(x=>tierOf(x)===tier).map(item=>{const p=products.find(p=>baseId(p.identifier)===item.id),current=premium&&currentPlan.split(':')[0]===item.id;return <Pressable key={item.id} accessibilityRole="button" disabled={busy||current} onPress={()=>premium?void manageSubscription().catch(e=>setMessage(e.message)):void buy(item.id)} style={({pressed})=>[s.plan,current&&{borderWidth:2,borderColor:V.cyan,backgroundColor:V.well},{opacity:pressed||(busy&&pending!==item.id)?.6:1}]}><View style={{gap:5}}><Text style={s.planName}>{tier==='god'?'God Mode ':'Premium '}{item.kind==='yearly'?'yearly':'monthly'}</Text>{current?<Text style={{fontSize:13,fontFamily:F.caps,color:V.cyan}}>✓ Current plan</Text>:premium?<Text style={{fontSize:13,fontFamily:F.body,color:V.chrome}}>Change plan</Text>:null}</View>{pending===item.id?<ActivityIndicator color={V.cyan}/>:null}<Text style={s.planPrice}>{p?.priceString??`US$${item.usd.toFixed(2)}`}{item.kind==='yearly'?' / year':' / month'}</Text></Pressable>;})}
 </View>)}
 <Text style={[s.darkBody,{fontSize:13,lineHeight:19}]}>{`Premium and God Mode are auto-renewing subscriptions (1 month or 1 year). Payment is charged to your ${ACCOUNT} when you confirm. Each plan renews automatically at the price shown unless you cancel at least 24 hours before the current period ends; your account is charged for renewal within 24 hours before the period ends. Manage or cancel any time in your ${ACCOUNT} subscription settings.`}</Text>
 {premium&&<Pressable disabled={busy} onPress={()=>void manageSubscription().catch(e=>setMessage(e.message))} style={s.link}><Text style={s.link2}>Manage subscription</Text></Pressable>}
 </View>
 {page!=='premium'?<><Text style={s.title}>{page==='classic'?'Cash for this career':'Cash for Strategy Mode'}</Text><Text style={s.body}>{page==='classic'?`Goes straight into ${cashFor}. Your other saves don't get it.`:"Goes into your Strategy Mode funds. Your Career Mode saves don't get it."}</Text><View style={s.grid}>{catalog.filter(x=>x.kind==='cash').map(item=>{const p=products.find(p=>baseId(p.identifier)===item.id);return <Pressable key={item.id} accessibilityRole="button" disabled={busy} onPress={()=>void buy(item.id)} style={({pressed})=>[s.cash,{opacity:pressed||(busy&&pending!==item.id)?.6:1}]}>{pending===item.id?<ActivityIndicator color={V.cyan} style={{position:'absolute',top:18,right:18}}/>:null}<Text style={s.cashIcon}>✦</Text><Text style={s.amount}>${item.funds}K</Text><Text style={s.white}>{item.name}</Text><Text style={s.price}>{p?.priceString??`US$${item.usd.toFixed(2)}`}</Text></Pressable>;})}</View><Text style={s.body}>Cash packs contain game currency, not real money.</Text></>:null}
 <Pressable disabled={busy} onPress={()=>void restore()} style={s.link}><Text style={s.link2}>Restore purchases</Text></Pressable><Pressable disabled={busy} onPress={()=>void refresh()} style={s.link}><Text style={s.link2}>Refresh store</Text></Pressable>
 <View style={s.legal}>{[['Privacy policy',PRIVACY_POLICY_URL],['Terms of use',TERMS_URL]].map(([label,url])=><Pressable key={label} accessibilityRole="link" onPress={()=>void Linking.openURL(url).catch(()=>setMessage('Could not open this page. Please try again.'))} style={s.link}><Text style={s.link2}>{label}</Text></Pressable>)}</View>
 </ScrollView></SafeAreaView></View>;
}
const card={backgroundColor:V.velvet,borderRadius:20,borderWidth:1,borderColor:V.hair,shadowColor:'#101828',shadowOpacity:.06,shadowRadius:12,shadowOffset:{width:0,height:4}};
const s=StyleSheet.create({
 groupTitle:{fontFamily:F.mono,fontSize:11,letterSpacing:1.2,color:V.chrome,marginTop:4,textTransform:'uppercase'},
 legal:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center'},
 header:{padding:18,flexDirection:'row',alignItems:'center',gap:18},
 back:{paddingVertical:9,paddingHorizontal:14,borderRadius:20,backgroundColor:V.velvet,borderWidth:1,borderColor:V.hair,borderBottomWidth:3,borderBottomColor:V.lip},
 content:{padding:22,gap:18,maxWidth:620,width:'100%',alignSelf:'center',paddingBottom:40},
 title:{fontSize:24,fontFamily:F.heavy,color:V.moon},
 hero:{fontSize:36,fontFamily:F.heavy,color:V.moon},
 eyebrow:{fontFamily:F.mono,fontSize:11,letterSpacing:1.6,color:V.pink},
 body:{fontSize:16,lineHeight:23,fontFamily:F.body,color:V.chrome},
 white:{color:V.moon,fontSize:16,fontFamily:F.semi},
 link2:{color:V.cyan,fontSize:16,fontFamily:F.caps},
 notice:{padding:14,borderRadius:14,backgroundColor:V.well},
 message:{color:V.moon,fontSize:15,lineHeight:22,fontFamily:F.body},
 status:{marginHorizontal:18,marginBottom:8,padding:12,borderRadius:14,backgroundColor:V.velvet,borderWidth:1,borderColor:V.hair,flexDirection:'row',alignItems:'center',gap:10},
 premium:{...card,padding:20,gap:15},
 darkBody:{color:V.moon,fontSize:16,lineHeight:23,fontFamily:F.body},
 plan:{padding:17,borderRadius:14,backgroundColor:V.velvet,borderWidth:1,borderColor:V.hair,borderBottomWidth:3,borderBottomColor:V.lip,flexDirection:'row',justifyContent:'space-between',flexWrap:'wrap',gap:8},
 planName:{fontSize:17,fontFamily:F.caps,color:V.moon},
 planPrice:{fontSize:17,fontFamily:F.heavy,color:V.moon},
 fine:{fontSize:13,lineHeight:19,color:V.mute},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:12},
 cash:{...card,width:'47%',flexGrow:1,padding:18,gap:8},
 cashIcon:{fontSize:26,color:V.amber},
 amount:{fontSize:28,fontFamily:F.heavy,color:V.amber},
 price:{fontSize:17,fontFamily:F.mono,color:V.moon},
 link:{padding:13,alignItems:'center'},
});
