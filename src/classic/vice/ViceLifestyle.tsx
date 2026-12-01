import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {LinearGradient} from '../../RoundedLinearGradient';
import Text from '../../CampaignText';
import {tapHaptic} from '../../haptics';
import {ProductPreview} from '../../ProductDesigner';
import * as Lifestyle from '../../../strategy/classic-lifestyle.js';
import * as Forbes from '../../../strategy/classic-forbes.js';
import * as Travel from '../../../strategy/classic-travel.js';
import {CITIES} from '../../../strategy/classic-star.js';
import {rideOf} from '../../../strategy/classic-arrival.js';
import {POPSTAR_APPS} from '../../../strategy/classic-vice.js';
import {lookOf,carStills,categoryName,type Look} from '../luxury-look';
import {Avatar,IMG,playerAvatar} from '../ep1/kit';
import {usd} from '../ui';
import {F,V} from './theme';
import {Kicker,Ledger,Money,Sign,Title,Velvet,Windows} from './kit';

// Vice City's Lifestyle tab ("Life"). Same save reads and the same doors as the Popstar dashboard
// (../LifestyleDashboard.tsx), drawn in the night style from theme.ts: matte indigo, velvet cards, one pink neon sign,
// cyan for what's yours and in use, amber for money. Net worth reads as a ledger, the Forbes climb as lit windows,
// rides sit on a lot and homes are pads. Buying, selling and designing stay in Shopping, Your Brands and Forbes.
const L:any=Lifestyle,FB:any=Forbes,T:any=Travel;
const RIDES=['Cars','Aircrafts','Ships'];
const SHARE:{key:'cash'|'property'|'vehicles'|'other'|'brand';label:string}[]=[
 {key:'cash',label:'Cash on hand'},{key:'property',label:'Pads'},{key:'vehicles',label:'Rides'},{key:'other',label:'Luxuries'},{key:'brand',label:'Brands'},
];
const DOORS=[
 {name:'Shopping',sub:'Aurelle · cars, boats, pads',route:'luxury',icon:IMG.apps.shopping},
 {name:'Your Brands',sub:'Labels with your name on them',route:'brands',icon:IMG.apps.brands},
 {name:'Forbes',sub:'Who is richer than you',route:'forbes',icon:IMG.apps.forbes},
 {name:'IMDb',sub:'',route:'imdb',icon:IMG.apps.imdb},
].filter(d=>!POPSTAR_APPS.has(d.route));

export function ViceLifestyle({game,go,onStore}:{game:any;go:(r:any)=>void;onStore?:()=>void}){
 const owned:any[]=game.player.properties||[];
 const rides=owned.filter(p=>RIDES.includes(p.type)).sort((a,b)=>b.price-a.price);
 const homes=owned.filter(p=>p.type==='Real Estate').sort((a,b)=>b.price-a.price);
 const list=FB.forbesList(game),worth=list.worth;
 const open=(name:string,id?:string)=>{tapHaptic();go(id?{name,id}:{name});};
 const primary=rideOf(game)?.id;
 return <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
  <View style={s.headRow}>
   <View style={{flex:1,gap:2}}>
    <Kicker color={V.mute}>What the streams paid for</Kicker>
    <Title size={36}>The Life</Title>
   </View>
   {onStore?<Pressable accessibilityRole="button" accessibilityLabel="Open the Career Mode store" onPress={()=>{tapHaptic();onStore();}} style={({pressed})=>[s.store,pressed&&{opacity:.7}]}>
    <Text style={s.storeText}>✦ STORE</Text>
   </Pressable>:null}
  </View>
  <Stash game={game} worth={worth} top={rides.find(r=>r.type==='Cars')||rides[0]} onPress={()=>open('luxury','collection')}/>
  <RichList game={game} list={list} onPress={()=>open('forbesProfile','you')} onList={()=>open('forbes')}/>
  <Row title="The Lot" count={rides.length} noun={['ride','rides']} onAll={()=>open('luxury','collection')}>
   {rides.length?rides.map(p=><Spot key={p.id} item={p} tag={(p.id??`name:${p.name}`)===primary?'YOUR RIDE':''} onPress={()=>open('luxury','collection')}/>)
    :<Empty sign="Empty spot" look={{kind:'rive',vehicle:0,still:carStills[0]}} line="Nothing parked yet. Aurelle has keys waiting." cta="SEE THE CARS" onPress={()=>open('luxury')}/>}
  </Row>
  <Row title="The Pads" count={homes.length} noun={['pad','pads']} onAll={()=>open('luxury','collection')}>
   {homes.length?homes.map(p=><Spot key={p.id} item={p} tag={T.residenceOf(game).propertyId===p.id?'HOME BASE':''} where={(CITIES as any[]).find(c=>c.id===T.homeCity(p))?.name} onPress={()=>open('luxury','collection')}/>)
    :<Empty sign="For rent" look={lookOf({name:'Starter home',type:'Real Estate',price:1e6})} line="A door with your own lock on it. No more rent." cta="SEE THE PADS" onPress={()=>open('luxury')}/>}
  </Row>
  <Labels game={game} onPress={()=>open('brands')}/>
  <View style={{gap:8}}>
   <Kicker color={V.mute} style={{paddingHorizontal:2}}>Doors</Kicker>
   {DOORS.map(d=><Pressable key={d.route} accessibilityRole="button" accessibilityLabel={`Open ${d.name}`} onPress={()=>open(d.route)} style={({pressed})=>[s.door,pressed&&{backgroundColor:V.plush}]}>
    <Image source={d.icon} style={s.doorIcon} resizeMode="cover"/>
    <View style={{flex:1}}>
     <Text style={s.doorName}>{d.name}</Text>
     {d.sub?<Text numberOfLines={1} style={s.doorSub}>{d.sub}</Text>:null}
    </View>
    <Text style={s.chev}>›</Text>
   </Pressable>)}
  </View>
 </ScrollView>;
}

// ---------- net worth: the stash ----------
function Stash({game,worth,top,onPress}:{game:any;worth:any;top?:any;onPress:()=>void}){
 const rows=SHARE.map(x=>({...x,value:Math.max(0,worth[x.key]||0)})).filter(x=>x.value>0);
 const fees=L.weeklyUpkeep(game);
 const look:Look|null=top?lookOf(top):null;
 const ledger:[string,string][]=rows.map(r=>[r.label,FB.worthText(r.value)]);
 if(fees)ledger.push(['Upkeep a week',`-${usd(fees)}`]);
 return <Pressable accessibilityRole="button" accessibilityLabel={`Net worth ${FB.worthText(worth.total)}. Open your collection`} onPress={onPress} style={({pressed})=>[s.stash,pressed&&{backgroundColor:'#F6F4F1'}]}>
  <View style={{alignItems:'center',gap:4}}>
   <Sign size={20} spacing={5}>Net worth</Sign>
   <Money size={52} style={{textAlign:'center'}}>{FB.worthText(worth.total)}</Money>
   <Kicker color={V.mute}>Everything you own, at what you paid</Kicker>
  </View>
  <View style={s.lot}>
   <LinearGradient colors={['rgba(61,220,151,0)','rgba(61,220,151,.10)']} style={StyleSheet.absoluteFill as any}/>
   <View style={s.lotLines}>{[0,1,2,3].map(i=><View key={i} style={s.lotLine}/>)}</View>
   {look&&look.kind!=='monogram'?<Image accessible={false} source={look.kind==='rive'?look.still:look.source} resizeMode="contain" style={s.lotCar}/>
    :<Image accessible={false} source={carStills[3]} resizeMode="contain" style={[s.lotCar,{opacity:.18,tintColor:V.chrome}]}/>}
   <View style={s.glow}/>
  </View>
  <Text numberOfLines={1} style={[s.caption,!top&&{color:V.mute}]}>{top?top.name:'Nothing on the lot. Yet.'}</Text>
  {ledger.length?<View style={{marginTop:14}}><Ledger rows={ledger}/></View>:null}
 </Pressable>;
}

// ---------- Forbes: the climb ----------
function RichList({game,list,onPress,onList}:{game:any;list:any;onPress:()=>void;onList:()=>void}){
 const above=list.above;
 const toGo=!list.ranked||list.onList?(above?Math.max(0,above.worth-list.worth.total)+1:0):Math.max(0,list.cutoff-list.worth.total);
 const progress=!list.ranked?Math.min(1,Math.max(.03,list.worth.total/list.last.worth)):list.onList?1:Math.min(1,Math.max(.03,list.worth.total/list.cutoff));
 const me=game.player?.name||'You';
 return <Velvet on={list.onList} onPress={onPress} label={`${list.ranked?`Forbes rank ${list.rank}`:'Not ranked on Forbes yet'}. Open your Forbes profile`} style={{gap:14}}>
  <View style={s.rowBetween}>
   <Kicker>Forbes · the rich list</Kicker>
   <Pressable accessibilityRole="link" hitSlop={8} onPress={()=>{tapHaptic('selection');onList();}}><Text style={s.link}>THE LIST ›</Text></Pressable>
  </View>
  <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
   <Avatar name={me} uri={playerAvatar(game)} size={54} style={{borderWidth:1.5,borderColor:V.cyan,backgroundColor:V.cyan}}/>
   <View style={{flex:1}}>
    <Text style={s.rank}>{list.ranked?`#${list.rank.toLocaleString('en-US')}`:'Unlisted'}</Text>
    <Text style={s.small}>{list.onList?'On the list of the richest stars':'Not on the list yet'}</Text>
   </View>
   {above?<View style={{alignItems:'center',gap:3,maxWidth:84}}>
    <Avatar name={above.name} size={36} style={{borderWidth:1,borderColor:V.hair,backgroundColor:V.plush}}/>
    <Text style={[s.small,{fontSize:9,letterSpacing:1.2,fontFamily:F.caps}]}>NEXT UP</Text>
    <Text numberOfLines={1} translate={false} style={s.nextName}>{above.name}</Text>
   </View>:<Text style={{fontSize:28}}>👑</Text>}
  </View>
  <Windows filled={Math.round(progress*12)} total={12} style={{alignSelf:'stretch',justifyContent:'space-between'}}/>
  <Text style={s.body}>{!list.ranked?`${FB.worthText(toGo)} more to pass ${above.name} and get on the list.`:list.rank===1?'Nobody in the world has more.':list.onList?`${FB.worthText(toGo)} more to pass ${above.name}.`:`${FB.worthText(toGo)} to crack the top ${FB.LIST_SIZE}.`}</Text>
 </Velvet>;
}

// ---------- the lot and the pads ----------
function Row({title,count,noun,onAll,children}:{title:string;count:number;noun:[string,string];onAll:()=>void;children:any}){
 return <View style={{gap:10}}>
  <View style={[s.rowBetween,{paddingHorizontal:2,alignItems:'flex-end'}]}>
   <Title size={22}>{title}</Title>
   {count?<Pressable accessibilityRole="link" hitSlop={8} onPress={()=>{tapHaptic('selection');onAll();}}><Text style={s.link}>{count} {count===1?noun[0]:noun[1]} ›</Text></Pressable>:null}
  </View>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10,paddingRight:4}}>{children}</ScrollView>
 </View>;
}
function Spot({item,tag,where,onPress}:{item:any;tag?:string;where?:string;onPress:()=>void}){
 const look=lookOf(item);
 return <Pressable accessibilityRole="button" accessibilityLabel={item.name} onPress={onPress} style={({pressed})=>[s.spot,!!tag&&{borderColor:V.cyan},{transform:[{scale:pressed?.97:1}]}]}>
  <LinearGradient colors={['#F1EEE9','#E4E0DA']} style={s.spotStage}>
   {look.kind==='monogram'?<Text style={{fontFamily:F.heavy,fontSize:40,color:V.amber}}>{look.letter}</Text>
    :<Image accessible={false} source={look.kind==='rive'?look.still:look.source} resizeMode="contain" style={{width:'90%',height:'84%'}}/>}
   <View style={[s.glow,{bottom:6,width:'60%'}]}/>
   {tag?<View style={s.tag}><Text style={s.tagText}>{tag}</Text></View>:null}
  </LinearGradient>
  <View style={{paddingHorizontal:12,paddingVertical:10,gap:3}}>
   <Text numberOfLines={1} style={s.spotName}>{item.name}</Text>
   <Text numberOfLines={1} style={s.small}>{where?`${where} · `:''}{item.type==='Real Estate'?'':`${categoryName(item.type).replace(/s$/,'')} · `}<Text style={{color:V.amber}}>{usd(item.price)}</Text></Text>
  </View>
 </Pressable>;
}
function Empty({sign,look,line,cta,onPress}:{sign:string;look:Look;line:string;cta:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={cta} onPress={onPress} style={({pressed})=>[s.empty,pressed&&{backgroundColor:V.velvet}]}>
  <View style={{width:118,alignItems:'center',gap:4}}>
   {look.kind!=='monogram'?<Image accessible={false} source={look.kind==='rive'?look.still:look.source} resizeMode="contain" style={{width:112,height:58,opacity:.22}}/>:null}
   <Sign lit={false} size={13} spacing={2}>{sign}</Sign>
  </View>
  <View style={{flex:1,gap:8}}>
   <Text style={s.emptyLine}>{line}</Text>
   <Text style={s.link}>{cta} ›</Text>
  </View>
 </Pressable>;
}

// ---------- brands ----------
function Labels({game,onPress}:{game:any;onPress:()=>void}){
 const labels:any[]=game.lifestyle?.labels||[],original=game.lifestyle?.brand,live=L.liveCollections(game);
 const sales=labels.reduce((t,b)=>t+(b.totalRevenue||0),0),count=labels.length+(original?1:0);
 const rows:[string,string][]=[['On the shelves',`${live} of ${L.MAX_LIVE_COLLECTIONS}`],['Sales',FB.worthText(sales)],[original?original.name:'Valuation',FB.worthText(original?L.brandValuation(game):0)]];
 return <Velvet onPress={onPress} label="Open Your Brands" style={{gap:14}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
   <View style={{flex:1,gap:4}}>
    <Kicker>Your name on it</Kicker>
    <Title size={22}>{count?`${count} ${count===1?'label':'labels'} in your name`:'Put your name on a bottle'}</Title>
   </View>
   <Image source={IMG.apps.brands} style={s.doorIcon}/>
  </View>
  {labels.length?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10}}>
   {labels.map(b=>{const last=b.collections[b.collections.length-1];return <View key={b.id} style={{width:116,gap:3}}>
    <LinearGradient colors={['#F1EEE9','#E4E0DA']} style={s.labelStage}><ProductPreview type={b.type} name={b.name} design={last?.design} displayHeight={92}/></LinearGradient>
    <Text numberOfLines={1} style={[s.spotName,{textAlign:'center',fontSize:13}]}>{b.name}</Text>
    <Text style={[s.small,{textAlign:'center'}]}>{b.type}</Text>
   </View>;})}
  </ScrollView>:original?null:<Text style={s.body}>Fragrance, makeup, skincare or clothes. You design it, the shops sell it, the money comes back clean.</Text>}
  <Ledger rows={rows}/>
 </Velvet>;
}

const s=StyleSheet.create({
 scroll:{paddingHorizontal:4,paddingTop:12,paddingBottom:52,gap:20},
 headRow:{flexDirection:'row',alignItems:'flex-end',gap:10,paddingHorizontal:2},
 store:{paddingVertical:9,paddingHorizontal:14,borderRadius:18,borderWidth:1.2,borderColor:V.amberDeep,marginBottom:6},
 storeText:{fontFamily:F.caps,fontSize:12,letterSpacing:1.4,color:V.amber},
 stash:{backgroundColor:V.velvet,borderRadius:18,borderWidth:1,borderColor:V.hair,padding:18,paddingTop:20},
 lot:{height:132,marginTop:14,borderRadius:12,overflow:'hidden',alignItems:'center',justifyContent:'flex-end',backgroundColor:'#EAE6E0'},
 lotLines:{position:'absolute',top:0,left:0,right:0,bottom:0,flexDirection:'row',justifyContent:'space-around',paddingHorizontal:'6%'} as any,
 lotLine:{width:2,height:'100%',backgroundColor:'rgba(23,25,29,.07)',transform:[{skewX:'-18deg'}]},
 lotCar:{width:'82%',height:110,marginBottom:10},
 glow:{position:'absolute',bottom:12,width:'56%',height:3,borderRadius:3,backgroundColor:V.cyan,opacity:.4,shadowColor:V.cyan,shadowOpacity:.9,shadowRadius:10,shadowOffset:{width:0,height:0},zIndex:-1},
 caption:{fontFamily:F.caps,fontSize:15,color:V.moon,textAlign:'center',marginTop:10},
 rowBetween:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 link:{fontFamily:F.caps,fontSize:11,letterSpacing:1.4,color:V.cyan},
 rank:{fontFamily:F.heavy,fontSize:34,lineHeight:40,color:V.moon,letterSpacing:-.6},
 small:{fontFamily:F.semi,fontSize:11,color:V.mute},
 nextName:{fontFamily:F.caps,fontSize:11,color:V.moon},
 body:{fontFamily:F.body,fontSize:13.5,lineHeight:19,color:V.chrome},
 spot:{width:172,backgroundColor:V.velvet,borderRadius:14,overflow:'hidden',borderWidth:1,borderColor:V.hair},
 spotStage:{height:106,alignItems:'center',justifyContent:'center'},
 spotName:{fontFamily:F.caps,fontSize:14.5,color:V.moon},
 tag:{position:'absolute',top:8,left:8,borderRadius:6,paddingHorizontal:7,paddingVertical:3,borderWidth:1,borderColor:V.cyan,backgroundColor:'rgba(16,17,19,.8)'},
 tagText:{fontFamily:F.caps,fontSize:8.5,letterSpacing:1.3,color:V.cyan},
 empty:{width:316,flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:14,borderWidth:1,borderStyle:'dashed',borderColor:V.dim},
 emptyLine:{fontFamily:F.semi,fontSize:14.5,lineHeight:20,color:V.moon},
 labelStage:{height:108,borderRadius:12,alignItems:'center',justifyContent:'center',overflow:'hidden',borderWidth:1,borderColor:V.hair},
 door:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10,paddingHorizontal:12,borderRadius:14,backgroundColor:V.velvet,borderWidth:1,borderColor:V.hair},
 doorIcon:{width:40,height:40,borderRadius:10},
 doorName:{fontFamily:F.caps,fontSize:15,color:V.moon},
 doorSub:{fontFamily:F.body,fontSize:12,color:V.mute,marginTop:1},
 chev:{fontSize:22,color:V.mute},
});
