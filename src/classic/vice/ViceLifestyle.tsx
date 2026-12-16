import {Image,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {LinearGradient} from '../../RoundedLinearGradient';
import Text from '../../CampaignText';
import {tapHaptic} from '../../haptics';
import * as Lifestyle from '../../../strategy/classic-lifestyle.js';
import * as Forbes from '../../../strategy/classic-forbes.js';
import * as Travel from '../../../strategy/classic-travel.js';
import {rideOf} from '../../../strategy/classic-arrival.js';
import {fantasyLook,fantasyCategory,type FantasyLook} from '../luxury-look';
import {FRONTS} from '../cities/vicecity-art';
import {F,V} from './theme';
import {Kicker,Ledger,Velvet} from './kit';
import {Crest,SigilWare,goldShort,wareName} from './heraldry';

// Fantasy World's Life tab: your holdings. The purse (gold in hand and what everything you own cost), your Stable
// (mounts), your ship at the Grey Havens, your Halls (inns, manors and keeps) and your sigil wares, each opening the
// Market (./LuxuryStore.tsx) or Sigil Wares (./BrandsSite.tsx). It only reads the save. There is no rich list here and
// nothing modern: no cars, no websites, no brands.
const L:any=Lifestyle,FB:any=Forbes,T:any=Travel;
const MOUNTS=['Cars','Mounts','Aircrafts'];
const SHARE:{key:'cash'|'property'|'vehicles'|'other'|'brand';label:string}[]=[
 {key:'cash',label:'Gold in hand'},{key:'property',label:'Halls'},{key:'vehicles',label:'Stable and ships'},{key:'other',label:'Finery and curios'},{key:'brand',label:'Sigil wares'},
];
const DOORS=[
 {name:'The Market',sub:'The Street of Steel · mounts, ships, halls, finery',route:'luxury',glyph:'♞',field:'#6E140D'},
 {name:'Sigil Wares',sub:'Mead, oils, cloaks, shields and candles under your sigil',route:'brands',glyph:'✦',field:V.cyan},
];

export function ViceLifestyle({game,go,onStore}:{game:any;go:(r:any)=>void;onStore?:()=>void}){
 const owned:any[]=game.player.properties||[];
 const mounts=owned.filter(p=>MOUNTS.includes(p.type)).sort((a,b)=>b.price-a.price);
 const ships=owned.filter(p=>p.type==='Ships').sort((a,b)=>b.price-a.price);
 const halls=owned.filter(p=>p.type==='Real Estate').sort((a,b)=>b.price-a.price);
 const worth=FB.netWorth(game);
 const open=(name:string,id?:string)=>{tapHaptic();go(id?{name,id}:{name});};
 const ridden=rideOf(game)?.id;
 const home=T.residenceOf(game).propertyId;
 return <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
  <View style={s.headRow}>
   <View style={{flex:1,gap:2}}>
    <Kicker color={V.mute}>What your deeds have earned</Kicker>
    <Text accessibilityRole="header" style={s.title}>Your Holdings</Text>
   </View>
   {onStore?<Pressable accessibilityRole="button" accessibilityLabel="Open the store" onPress={()=>{tapHaptic();onStore();}} style={({pressed})=>[s.store,pressed&&{opacity:.7}]}>
    <Text style={s.storeText}>✦ STORE</Text>
   </Pressable>:null}
  </View>
  <Purse game={game} worth={worth} hall={halls.find(h=>h.id===home)||halls[0]} onPress={()=>open('luxury','collection')}/>
  <Row title="The Stable" count={mounts.length} noun={['mount','mounts']} onAll={()=>open('luxury','collection')}>
   {mounts.length?mounts.map(p=><Spot key={p.id} item={p} tag={(p.id??`name:${p.name}`)===ridden?'YOU RIDE IT':''} onPress={()=>open('luxury','collection')}/>)
    :<Empty look={{kind:'crest',glyph:'♞',field:V.dim}} line="No mount of your own yet. You walk from Bree to everywhere." cta="SEE THE STABLE" onPress={()=>open('luxury')}/>}
  </Row>
  <Row title="Your Ship" count={ships.length} noun={['ship','ships']} onAll={()=>open('luxury','collection')}>
   {ships.length?ships.map(p=><Spot key={p.id} item={p} where="The Grey Havens" onPress={()=>open('luxury','collection')}/>)
    :<Empty look={{kind:'image',source:FRONTS.yacht.img}} line="Your berth at the Grey Havens stands empty. Círdan's shipwrights take commissions." cta="SEE THE SHIPS" onPress={()=>open('luxury')}/>}
  </Row>
  <Row title="Your Halls" count={halls.length} noun={['hall','halls']} onAll={()=>open('luxury','collection')}>
   {halls.length?halls.map(p=><Spot key={p.id} item={p} tag={home===p.id?'WHERE YOU SLEEP':''} onPress={()=>open('luxury','collection')}/>)
    :<Empty look={{kind:'image',source:FRONTS.home.img}} line="You sleep above The Prancing Pony and pay Barliman Butterbur by the week. A hall of your own ends that." cta="SEE THE HALLS" onPress={()=>open('luxury')}/>}
  </Row>
  <Wares game={game} onPress={()=>open('brands')}/>
  <View style={{gap:8}}>
   <Kicker color={V.mute} style={{paddingHorizontal:2}}>Where to go</Kicker>
   {DOORS.map(d=><Pressable key={d.route} accessibilityRole="button" accessibilityLabel={`Open ${d.name}`} onPress={()=>open(d.route)} style={({pressed})=>[s.door,pressed&&{backgroundColor:V.plush}]}>
    <Crest glyph={d.glyph} size={34} field={d.field}/>
    <View style={{flex:1}}>
     <Text style={s.doorName}>{d.name}</Text>
     <Text numberOfLines={1} style={s.doorSub}>{d.sub}</Text>
    </View>
    <Text style={s.chev}>›</Text>
   </Pressable>)}
  </View>
 </ScrollView>;
}

function Picture({look,height,dim}:{look:FantasyLook;height:number;dim?:boolean}){
 return look.kind==='image'?<Image accessible={false} source={look.source} resizeMode="cover" style={{width:'100%',height,opacity:dim?.45:1}}/>
  :<View style={{height,width:'100%',alignItems:'center',justifyContent:'center',opacity:dim?.5:1}}><Crest glyph={look.glyph} field={look.field} size={height*.66}/></View>;
}

// ---------- the purse ----------
function Purse({game,worth,hall,onPress}:{game:any;worth:any;hall?:any;onPress:()=>void}){
 const rows=SHARE.map(x=>({...x,value:Math.max(0,worth[x.key]||0)})).filter(x=>x.value>0);
 const fees=L.weeklyUpkeep(game);
 const ledger:[string,string][]=rows.map(r=>[r.label,goldShort(r.value)]);
 if(fees)ledger.push(['Upkeep a week',`-${goldShort(fees)}`]);
 const art=hall?(fantasyLook(hall) as any).source:FRONTS.home.img;
 // The painting is 3:2; show its middle band (the building's front and sign) across the card.
 const {width}=useWindowDimensions(),artW=Math.min(width,520)-8-38,artH=artW/1.5;
 return <Pressable accessibilityRole="button" accessibilityLabel={`Your purse, ${goldShort(worth.total)}. Open what you own`} onPress={onPress} style={({pressed})=>[s.purse,pressed&&{backgroundColor:V.plush}]}>
  <View style={{alignItems:'center',gap:4}}>
   <Kicker color={V.chrome}>Your purse</Kicker>
   <Text style={s.money}>{goldShort(worth.total)}</Text>
   <Kicker color={V.mute}>Gold in hand and all you own, at what you paid</Kicker>
  </View>
  <View style={[s.hero,{height:Math.round(artH*.78)}]}>
   <Image accessible={false} source={art} resizeMode="cover" style={{position:'absolute',left:0,top:-artH*.08,width:artW,height:artH}}/>
   <LinearGradient colors={['rgba(20,12,6,0)','rgba(20,12,6,.72)']} style={StyleSheet.absoluteFill as any}/>
   <Text numberOfLines={2} style={s.heroCaption}>{hall?`${hall.name} · your hall`:'A room above The Prancing Pony, Bree. Rented by the week.'}</Text>
  </View>
  {ledger.length?<View style={{marginTop:14}}><Ledger rows={ledger}/></View>:null}
 </Pressable>;
}

// ---------- the stable, the ship and the halls ----------
function Row({title,count,noun,onAll,children}:{title:string;count:number;noun:[string,string];onAll:()=>void;children:any}){
 return <View style={{gap:10}}>
  <View style={[s.rowBetween,{paddingHorizontal:2,alignItems:'flex-end'}]}>
   <Text accessibilityRole="header" style={s.rowTitle}>{title}</Text>
   {count?<Pressable accessibilityRole="link" hitSlop={8} onPress={()=>{tapHaptic('selection');onAll();}}><Text style={s.link}>{count} {count===1?noun[0]:noun[1]} ›</Text></Pressable>:null}
  </View>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10,paddingRight:4}}>{children}</ScrollView>
 </View>;
}
function Spot({item,tag,where,onPress}:{item:any;tag?:string;where?:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={item.name} onPress={onPress} style={({pressed})=>[s.spot,!!tag&&{borderColor:V.cyan},{transform:[{scale:pressed?.97:1}]}]}>
  <View style={s.spotStage}>
   <Picture look={fantasyLook(item)} height={106}/>
   {tag?<View style={s.tag}><Text style={s.tagText}>{tag}</Text></View>:null}
  </View>
  <View style={{paddingHorizontal:12,paddingVertical:10,gap:3}}>
   <Text numberOfLines={1} style={s.spotName}>{item.name}</Text>
   <Text numberOfLines={1} style={s.small}>{where?`${where} · `:`${fantasyCategory(item.type).replace(/s$/,'')} · `}<Text style={{color:V.amber}}>{goldShort(item.price)}</Text></Text>
  </View>
 </Pressable>;
}
function Empty({look,line,cta,onPress}:{look:FantasyLook;line:string;cta:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={cta} onPress={onPress} style={({pressed})=>[s.empty,pressed&&{backgroundColor:V.velvet}]}>
  <View style={s.emptyArt}><Picture look={look} height={70} dim/></View>
  <View style={{flex:1,gap:8}}>
   <Text style={s.emptyLine}>{line}</Text>
   <Text style={s.link}>{cta} ›</Text>
  </View>
 </Pressable>;
}

// ---------- sigil wares ----------
function Wares({game,onPress}:{game:any;onPress:()=>void}){
 const labels:any[]=game.lifestyle?.labels||[],original=game.lifestyle?.brand,live=L.liveCollections(game);
 const sales=labels.reduce((t,b)=>t+(b.totalRevenue||0),0),count=labels.length+(original?1:0);
 const rows:[string,string][]=[['In the shops',`${live} of ${L.MAX_LIVE_COLLECTIONS} batches`],['Sold for',goldShort(sales)],[original?original.name:'Worth',goldShort(original?L.brandValuation(game):0)]];
 return <Velvet onPress={onPress} label="Open Sigil Wares" style={{gap:14}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
   <View style={{flex:1,gap:4}}>
    <Kicker>Your sigil on it</Kicker>
    <Text style={s.rowTitle}>{count?`${count} ${count===1?'line':'lines'} under your sigil`:'Put your sigil on a cask'}</Text>
   </View>
   <Crest glyph="✦" size={36}/>
  </View>
  {labels.length?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10}}>
   {labels.map(b=>{const last=b.collections[b.collections.length-1];return <View key={b.id} style={{width:116,gap:3}}>
    <SigilWare type={b.type} name={b.name} design={last?.design} height={100}/>
    <Text numberOfLines={1} style={[s.spotName,{textAlign:'center',fontSize:13}]}>{b.name}</Text>
    <Text style={[s.small,{textAlign:'center'}]}>{wareName(b.type)}</Text>
   </View>;})}
  </ScrollView>:original?null:<Text style={s.body}>Mead, scented oils, cloaks, shields or candles. You choose the make, the shops of Bree, Hogsmeade and King's Landing sell it, and the gold comes back to you.</Text>}
  <Ledger rows={rows}/>
 </Velvet>;
}

const s=StyleSheet.create({
 scroll:{paddingHorizontal:4,paddingTop:12,paddingBottom:52,gap:20},
 headRow:{flexDirection:'row',alignItems:'flex-end',gap:10,paddingHorizontal:2},
 title:{fontFamily:F.display,fontSize:32,lineHeight:40,color:V.moon},
 store:{paddingVertical:9,paddingHorizontal:14,borderRadius:18,borderWidth:1.2,borderColor:V.amberDeep,marginBottom:6},
 storeText:{fontFamily:F.caps,fontSize:12,letterSpacing:1.4,color:V.amber},
 purse:{backgroundColor:V.velvet,borderRadius:18,borderWidth:1,borderColor:V.hair,padding:18,paddingTop:20},
 money:{fontFamily:F.display,fontSize:44,lineHeight:54,color:V.amber,textAlign:'center'},
 hero:{height:184,marginTop:14,borderRadius:12,overflow:'hidden',justifyContent:'flex-end',padding:12,backgroundColor:V.water},
 heroCaption:{fontFamily:F.caps,fontSize:14,color:V.onArt},
 rowBetween:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 rowTitle:{fontFamily:F.display,fontSize:21,lineHeight:28,color:V.moon},
 link:{fontFamily:F.caps,fontSize:11,letterSpacing:1.4,color:V.cyan},
 small:{fontFamily:F.semi,fontSize:11,color:V.mute},
 body:{fontFamily:F.body,fontSize:13.5,lineHeight:19,color:V.chrome},
 spot:{width:172,backgroundColor:V.velvet,borderRadius:14,overflow:'hidden',borderWidth:1,borderColor:V.hair},
 spotStage:{height:106,backgroundColor:V.water,alignItems:'center',justifyContent:'center'},
 spotName:{fontFamily:F.caps,fontSize:14.5,color:V.moon},
 tag:{position:'absolute',top:8,left:8,borderRadius:6,paddingHorizontal:7,paddingVertical:3,backgroundColor:V.cyan},
 tagText:{fontFamily:F.caps,fontSize:8.5,letterSpacing:1.3,color:V.onArt},
 empty:{width:316,flexDirection:'row',alignItems:'center',gap:12,padding:12,borderRadius:14,borderWidth:1,borderStyle:'dashed',borderColor:V.dim},
 emptyArt:{width:104,height:70,borderRadius:10,overflow:'hidden',backgroundColor:V.water},
 emptyLine:{fontFamily:F.semi,fontSize:14,lineHeight:19,color:V.moon},
 door:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10,paddingHorizontal:12,borderRadius:14,backgroundColor:V.velvet,borderWidth:1,borderColor:V.hair},
 doorName:{fontFamily:F.caps,fontSize:15,color:V.moon},
 doorSub:{fontFamily:F.body,fontSize:12,color:V.mute,marginTop:1},
 chev:{fontSize:22,color:V.mute},
});
