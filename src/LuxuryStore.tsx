import {luxuryItemBenefits} from '../strategy/luxury-bonuses.js';
import {useState} from 'react';
import {Image,Modal,Pressable,ScrollView,View} from 'react-native';
import Text from './CampaignText';
import {SafeAreaView} from 'react-native-safe-area-context';
import {InsetView} from './SafeInsets';
import {luxuryItems,luxuryCollection,luxuryPrice,LUXURY_FINISHES} from './strategy/luxury-store.mjs';
import {luxuryFinishes} from './luxury-finishes';
import {sound} from './audio';
import {tapHaptic} from './haptics';
function StoreArtwork({id,finish='turquoise'}:{id:string;finish?:string}){
 return <View style={{width:'100%',aspectRatio:1.7,alignItems:'center',justifyContent:'center',backgroundColor:'#fff',overflow:'hidden'}}>
  <View pointerEvents="none" accessible={false} style={{position:'absolute',width:'49%',aspectRatio:1,borderRadius:999,borderWidth:2,borderColor:'#e5ebed'}}/>
  <Image accessible={false} source={luxuryFinishes[id][finish]} resizeMode="contain" style={{width:'100%',height:'100%'}}/>
 </View>;
}
function CollectionCard({copies,onOpen}:{copies:any[];onOpen:(item:any)=>void}){
 const [width,setWidth]=useState(0),[index,setIndex]=useState(0);
 const item=copies[0],current=Math.min(index,copies.length-1);
 return <View style={{borderRadius:24,overflow:'hidden',backgroundColor:'#fff',borderWidth:1,borderColor:'#e5e9ed'}}>
  <View onLayout={e=>{const next=e.nativeEvent.layout.width;if(next!==width){setWidth(next);setIndex(0);}}}>
   {copies.length>1&&width>0?<ScrollView key={width} horizontal pagingEnabled directionalLockEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={e=>setIndex(Math.round(e.nativeEvent.contentOffset.x/width))}>
    {copies.map((copy,i)=><Pressable key={copy.instanceId} accessibilityRole="button" accessibilityLabel={`${copy.name}, ${LUXURY_FINISHES.find(f=>f.id===copy.finish)?.name}, ${i+1} of ${copies.length}`} onPress={()=>onOpen(copy)} style={{width,padding:10}}><StoreArtwork id={copy.id} finish={copy.finish}/></Pressable>)}
   </ScrollView>:<Pressable accessibilityRole="button" accessibilityLabel={item.name} onPress={()=>onOpen(item)} style={{padding:10}}><StoreArtwork id={item.id} finish={item.finish}/></Pressable>}
  </View>
  {copies.length>1?<View style={{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:6,paddingVertical:5}}>{copies.length<=10?copies.map((copy,i)=><View key={copy.instanceId} style={{width:i===current?16:6,height:6,borderRadius:3,backgroundColor:i===current?'#26334a':'#d6dde2'}}/>):null}<Text style={{fontSize:12,color:'#536176',marginLeft:6}}>{current+1} / {copies.length}</Text></View>:null}
  <Pressable accessibilityRole="button" accessibilityLabel={item.name} onPress={()=>onOpen(copies[current])} style={{padding:18,gap:7}}>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8}}><Text style={{fontSize:19,fontWeight:'900',color:'#29324b',flex:1}}>{item.name}</Text><Text style={{fontSize:17,fontWeight:'800',color:item.purchased?'#297969':'#684565'}}>{item.purchased?'Owned':luxuryPrice(item.price)}</Text></View>
   <Text style={{color:'#786c7a',lineHeight:20}}>{item.description}</Text>{luxuryItemBenefits(item.id).map(line=><Text key={line} style={{color:'#297969',fontWeight:'700',lineHeight:20}}>{line}</Text>)}
  </Pressable>
 </View>;
}
export default function LuxuryStore({game,onBuy,onBack}:{game:any;onBuy:(id:string,finish:string)=>Promise<void>;onBack:()=>void}){
 const [category,setCategory]=useState('All'),[owned,setOwned]=useState(false),[selected,setSelected]=useState<any>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [finish,setFinish]=useState('turquoise');
 const items=owned?luxuryCollection(game,category):luxuryItems(category).map(x=>({...x,instanceId:x.id,finish:'turquoise',purchased:false}));
 const groups:any[][]=Object.values(items.reduce((result:Record<string,any[]>,item:any)=>{(result[item.id]??=[]).push(item);return result;},{}));
 async function buy(){if(busy||!selected||selected.purchased)return;setBusy(true);try{await onBuy(selected.id,finish);setMessage(`${selected.name} is yours.`);setSelected(null);sound('reward');tapHaptic('selection');}catch(e){setMessage(e instanceof Error?e.message:'Could not save your purchase. Try again.');}finally{setBusy(false);}}
 return <SafeAreaView style={{flex:1,backgroundColor:'#fff'}}><View style={{padding:20,gap:18,flex:1}}>
 <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Pressable accessibilityRole="button" onPress={onBack} style={{padding:12,borderRadius:24,backgroundColor:'#f0f3f5'}}><Text style={{color:'#26334a',fontSize:17}}>‹ Back</Text></Pressable><View><Text style={{color:'#667386',fontSize:11,textAlign:'right'}}>CASH</Text><Text style={{color:'#26334a',fontSize:24,fontWeight:'800'}}>{luxuryPrice(game.funds)}</Text></View></View>
 <View><Text style={{color:'#907044',fontSize:11,letterSpacing:3,fontWeight:'800'}}>MAKE YOURSELF AT HOME</Text><Text style={{fontSize:34,fontWeight:'900',color:'#26334a',marginTop:6}}>Luxury Life</Text><Text style={{color:'#6b7685',fontSize:14,marginTop:7}}>From your first keys to your own private jet.</Text></View>
 <View accessibilityRole="tablist" style={{flexDirection:'row',gap:8,padding:5,borderRadius:18,backgroundColor:'#edf1f4'}}>{[{label:'Shop',value:false},{label:`My Collection · ${game.luxuryAssets?.length||0}`,value:true}].map(tab=><Pressable key={tab.label} accessibilityRole="tab" accessibilityState={{selected:owned===tab.value}} onPress={()=>{setOwned(tab.value);setCategory('All');}} style={{flex:1,minHeight:52,alignItems:'center',justifyContent:'center',borderRadius:14,backgroundColor:owned===tab.value?'#26334a':'transparent',padding:8}}><Text style={{fontSize:16,fontWeight:'800',color:owned===tab.value?'#fff':'#536176'}}>{tab.label}</Text></Pressable>)}</View>
 <View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8}}>{['All','Cars','Boats','Aircraft','Homes'].map(c=><Pressable key={c} accessibilityRole="tab" accessibilityState={{selected:c===category}} onPress={()=>setCategory(c)} style={{paddingVertical:11,paddingHorizontal:16,borderRadius:20,backgroundColor:c===category?'#26334a':'#f0f3f5'}}><Text style={{color:c===category?'#fff':'#536176',fontWeight:'800'}}>{c}</Text></Pressable>)}</ScrollView></View>
 <Text style={{color:'#6b7685',fontSize:12}}>{owned?'Your purchased items · Price: low to high':'Price: low to high'}</Text>
 {message?<Text accessibilityRole="alert" style={{color:'#297969'}}>{message}</Text>:null}
 <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{gap:18,paddingBottom:24}}>{groups.map(copies=><CollectionCard key={`${owned}-${copies[0].id}`} copies={copies} onOpen={item=>{setMessage('');setFinish(item.finish);setSelected(item);}}/>)}{!items.length&&<Text style={{color:'#6b7685',padding:24,textAlign:'center'}}>Your collection starts with your first purchase.</Text>}</ScrollView>
 </View><Modal visible={!!selected} transparent animationType="fade" onRequestClose={()=>{if(!busy)setSelected(null);}}><InsetView style={{flex:1,backgroundColor:'#0a1024bb',justifyContent:'center',padding:24}}>{selected&&<ScrollView style={{flexGrow:0,backgroundColor:'#fff',borderRadius:26}} contentContainerStyle={{padding:24,gap:16}}><StoreArtwork id={selected.id} finish={finish}/><Text style={{fontSize:25,fontWeight:'900',color:'#25314a'}}>{selected.name}</Text>{!selected.purchased&&<Text style={{fontSize:15,lineHeight:22,color:'#706779'}}>{`Buy for ${luxuryPrice(selected.price)}?`}</Text>}{luxuryItemBenefits(selected.id).map(line=><Text key={line} style={{color:'#297969',fontWeight:'700',lineHeight:20}}>{line}</Text>)}<View style={{gap:10}}>{!selected.purchased&&<Text style={{fontSize:16,fontWeight:'800',color:'#26334a'}}>Color · {LUXURY_FINISHES.find(f=>f.id===finish)?.name}</Text>}{!selected.purchased&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{LUXURY_FINISHES.map(f=><Pressable key={f.id} accessibilityRole="radio" accessibilityLabel={f.name} accessibilityState={{checked:finish===f.id,disabled:busy}} disabled={busy} onPress={()=>{setFinish(f.id);tapHaptic('selection');}} style={{width:44,height:44,borderRadius:22,borderWidth:finish===f.id?3:1,borderColor:finish===f.id?'#25314a':'#c8cdd2',padding:4}}><View style={{flex:1,borderRadius:18,backgroundColor:f.hex,alignItems:'center',justifyContent:'center'}}>{finish===f.id?<Text style={{fontWeight:'900',color:['pearl','gold','rose','turquoise'].includes(f.id)?'#203143':'#fff'}}>✓</Text>:null}</View></Pressable>)}</View>}</View>
{!selected.purchased&&<Pressable disabled={busy||(!selected.purchased&&game.funds<selected.price)} onPress={()=>void buy()} style={{padding:16,borderRadius:16,alignItems:'center',backgroundColor:'#28344e',opacity:!selected.purchased&&game.funds<selected.price ? .5 : 1}}><Text style={{color:'#ffe3ad',fontSize:17,fontWeight:'800'}}>{busy?'Saving…':game.funds<selected.price?`Need ${luxuryPrice(selected.price-game.funds)} more`:'Buy'}</Text></Pressable>}{message&&<Text accessibilityRole="alert" style={{color:'#912e42'}}>{message}</Text>}<Pressable disabled={busy} onPress={()=>setSelected(null)} style={{padding:12,alignItems:'center'}}><Text style={{color:'#694862',fontWeight:'700'}}>Close</Text></Pressable></ScrollView>}</InsetView></Modal></SafeAreaView>;
}
