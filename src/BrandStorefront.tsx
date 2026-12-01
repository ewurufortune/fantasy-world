import Text from './CampaignText';
import {useState} from 'react';
import {View,Pressable,ScrollView,StyleSheet} from 'react-native';
import {useFonts} from 'expo-font';
import {ProductPreview} from './ProductDesigner';
import {formatFunds} from './strategy/currency.mjs';
import {runtime} from './strategy/engine-runtime';
const E:any=runtime;
const active=(c:any)=>['preparing','selling'].includes(c.status);
export default function BrandStorefront({brands,brand,collection,day,onBrand,onCollection,onDesign,onCreate,onBack,onClose}:{brands:any[];brand?:any;collection?:any;day:number;onBrand:(b:any)=>void;onCollection:(c:any)=>void;onDesign:()=>void;onCreate:()=>void;onBack?:()=>void;onClose?:()=>void}){
 const [filter,setFilter]=useState('All'),[showStats,setShowStats]=useState(false);
 const [ready]=useFonts({BrandLuxury:require('../assets/fonts/branding/Italiana-Regular.ttf')});
 const count=E.activeCollectionTotal(brands),full=count>=E.MAX_ACTIVE_COLLECTIONS;
 const title=brand?.name||'The Label Edit';
 const status=(c:any)=>c.status==='preparing'?'Coming in '+Math.max(0,c.end-day)+' days':c.status==='selling'?'Available now':c.status==='sold out'?'Sold out':c.status==='cancelled'?'Cancelled':'Past collection';
 const price=(c:any)=>Number.isFinite(c.unitPrice)?formatFunds(c.unitPrice):null;
 const button=(label:string,action:()=>void,disabled=false)=><Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={action} style={[s.button,disabled&&{opacity:.45}]}><Text style={s.buttonText}>{label}</Text></Pressable>;
 return <View style={s.page}>
 <View style={s.browser}>{onBack?<Pressable accessibilityLabel="Back" accessibilityRole="button" onPress={onBack} style={s.icon}><Text style={s.arrow}>‹</Text></Pressable>:null}<View style={s.address}><Text numberOfLines={1} style={s.url}>▣  {brand?brand.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.shop':'the-label-edit.shop'}</Text></View>{onClose?<Pressable accessibilityLabel="Close shop" accessibilityRole="button" onPress={onClose} style={s.icon}><Text style={s.arrow}>×</Text></Pressable>:null}</View>
 <ScrollView contentContainerStyle={s.content}>
 <View style={s.masthead}><Text style={s.eyebrow}>{brand?brand.type.toUpperCase():'YOUR BRAND DIRECTORY'}</Text><Text style={[s.wordmark,{fontFamily:ready?'BrandLuxury':undefined}]}>{title}</Text><Text style={s.subhead}>{brand?'THE OFFICIAL COLLECTIONS':'Independent labels. Created by you.'}</Text></View>
 {collection?<>
 <Pressable accessibilityRole="button" onPress={onBack}><Text style={s.link}>‹ All collections</Text></Pressable>
 <ProductPreview type={brand.type} name={brand.name} design={collection.design} displayHeight={300}/>
 <Text style={s.eyebrow}>{status(collection)}</Text><Text translate={false} style={s.productTitle}>{collection.name}</Text>{price(collection)?<Text style={s.price}>{price(collection)}</Text>:null}
 <View style={s.rule}/><Text style={s.small}>{collection.status==='selling'?Math.max(0,collection.stock-collection.sold).toLocaleString()+' available':collection.stock.toLocaleString()+' piece collection'}</Text>
 {button(showStats?'Hide performance':'View performance',()=>setShowStats(!showStats))}
 {showStats?<View style={s.stats}>{[['Sold',collection.sold.toLocaleString()],['Revenue',formatFunds(collection.revenue)],['Production',formatFunds(collection.cost)],['Profit',formatFunds(collection.revenue-collection.cost)],...(collection.rating?[['Reviews',collection.rating+'/10']]:[])].map(([label,value])=><View key={label} style={s.statRow}><Text style={s.small}>{label}</Text><Text style={s.price}>{value}</Text></View>)}</View>:null}
 </>:brand?<>
 <View style={s.section}><Text style={s.sectionTitle}>Collections</Text><Text style={s.small}>{count}/{E.MAX_ACTIVE_COLLECTIONS} active across your brands</Text></View>
 <View style={s.filters}>{['All','Current','Past'].map(value=><Pressable key={value} accessibilityRole="tab" accessibilityState={{selected:filter===value}} onPress={()=>setFilter(value)} style={[s.filter,filter===value&&s.selected]}><Text style={[s.small,filter===value&&{color:'#fff'}]}>{value}</Text></Pressable>)}</View>
 <View style={s.grid}>{brand.collections.slice().reverse().filter((c:any)=>filter==='All'||(filter==='Current'?active(c):!active(c))).map((c:any)=><Pressable accessibilityRole="button" accessibilityLabel={'View '+c.name} key={c.id} onPress={()=>{setShowStats(false);onCollection(c);}} style={s.tile}><ProductPreview type={brand.type} name={brand.name} design={c.design} displayHeight={165}/><Text style={s.badge}>{status(c)}</Text><Text translate={false} style={s.productName}>{c.name}</Text>{price(c)?<Text style={s.price}>{price(c)}</Text>:null}</Pressable>)}</View>
 {!brand.collections.some((c:any)=>filter==='All'||(filter==='Current'?active(c):!active(c)))?<Text style={s.small}>No collections in this section.</Text>:null}
 <View style={s.rule}/>{button(full?'All collection slots are in use':'Design a new collection',onDesign,full)}{full?<Text style={s.small}>A slot opens when a collection sells out or finishes selling.</Text>:null}
 </>:<>
 <View style={s.section}><Text style={s.sectionTitle}>Your labels</Text><Text style={s.small}>{brands.length} brands</Text></View>
 <View style={s.grid}>{brands.map(b=><Pressable accessibilityRole="button" accessibilityLabel={'Visit '+b.name} key={b.id} onPress={()=>onBrand(b)} style={s.tile}><ProductPreview type={b.type} name={b.name} design={b.collections.at(-1)?.design} displayHeight={165}/><Text style={s.badge}>{b.type.toUpperCase()}</Text><Text style={s.productName}>{b.name}</Text><Text style={s.small}>{b.collections.length?b.collections.length+' collections':'Create your first collection'}  →</Text></Pressable>)}</View>
 {!brands.length?<Text style={s.small}>Your first label starts here.</Text>:null}{button('Create a brand',onCreate)}
 </>}
 <Text style={s.footer}>{brand?brand.name:'The Label Edit'} · Your creative world</Text>
 </ScrollView></View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#fcfaf6'},browser:{flexDirection:'row',alignItems:'center',gap:8,padding:10,backgroundColor:'#ece8e2'},address:{flex:1,backgroundColor:'#faf9f7',padding:9,borderRadius:9},url:{fontSize:11,color:'#736d66',textAlign:'center'},icon:{width:30,alignItems:'center'},arrow:{fontSize:26,color:'#302b27'},content:{padding:16,gap:16,paddingBottom:28},masthead:{alignItems:'center',paddingVertical:18,gap:10,borderBottomWidth:1,borderColor:'#ddd6cd'},eyebrow:{fontSize:10,letterSpacing:2,color:'#7d6c58'},wordmark:{fontSize:34,color:'#28231f',textAlign:'center'},subhead:{fontSize:10,letterSpacing:1,color:'#776f68',textAlign:'center'},section:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},sectionTitle:{fontSize:20,color:'#28231f',fontWeight:'600'},small:{fontSize:12,lineHeight:18,color:'#776f68'},grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:24},tile:{width:'48%',gap:7},badge:{fontSize:9,letterSpacing:.6,color:'#8b6f4e'},productName:{fontSize:15,color:'#302b27',fontWeight:'600'},price:{fontSize:14,fontWeight:'600',color:'#302b27'},productTitle:{fontSize:26,color:'#302b27'},button:{paddingVertical:15,paddingHorizontal:12,alignItems:'center',backgroundColor:'#302b27',borderRadius:4},buttonText:{color:'#fffaf2',fontWeight:'600',fontSize:13},rule:{height:1,backgroundColor:'#ddd6cd'},filters:{flexDirection:'row',gap:8},filter:{paddingVertical:7,paddingHorizontal:16,borderRadius:20,borderWidth:1,borderColor:'#ddd6cd'},selected:{backgroundColor:'#302b27',borderColor:'#302b27'},link:{color:'#776f68',fontSize:12},footer:{fontSize:10,textAlign:'center',color:'#aaa095',marginTop:20},stats:{padding:15,backgroundColor:'#f0ece6',gap:12},statRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}});
