import {useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../CampaignText';
import {sound} from '../audio';
import {tapHaptic} from '../haptics';
import * as Lifestyle from '../../strategy/classic-lifestyle.js';
import {isPlane,rideOf,ridesOf,setPrimaryRide} from '../../strategy/classic-arrival.js';
import {CITIES,cityOf} from '../../strategy/classic-star.js';
import {isVice} from '../../strategy/classic-vice.js';
import * as Travel from '../../strategy/classic-travel.js';
import {fantasyLook,fantasyCategory,type FantasyLook} from './luxury-look';
import {usd,type P} from './ui';
import {F,V} from './vice/theme';
import {RoundButton} from './vice/kit';
import {Crest} from './vice/heraldry';

// Fantasy World's Market: the Street of Steel in King's Landing, where a hero spends what the deeds brought in.
// Mounts from the stables at the Mud Gate, ships from Círdan's shipwrights at the Grey Havens, halls deeded by the Red
// Keep's clerks, and finery from the smiths, tailors and goldsmiths of the street. Parchment pages and leather cards
// (vice/theme.ts), a plain header with ‹ and ✕, no browser bar. Departments and items come from STORE_LAYOUT and the
// luxury data in classic-lifestyle.js; whatever the data holds is drawn as a painted place or a heraldic crest
// (luxury-look.ts fantasyLook), never a car, jet, yacht, house or handbag.
const L:any=Lifestyle,T:any=Travel;
const HOUSE='The Street of Steel';
// The world's cities you can own a hall in (the template's other cities stay hidden).
const REALM_CITIES=(CITIES as any[]).filter(c=>isVice(c.id));
const cityName=(id:string)=>REALM_CITIES.find(c=>c.id===id)?.name||'The Realms';
const DEPTS:Record<string,{name:string;eyebrow:string;line:string;maker:string}>={
 cars:{name:'Stable',eyebrow:'THE STABLE',line:'A mount of your own, so you ride in where others walk.',maker:'Tamsin’s stables at the Mud Gate'},
 sky:{name:'Eyrie',eyebrow:'THE EYRIE',line:'For the few who would rather fly over the mountains than ride around them.',maker:'The eyrie-keepers above the Bloody Gate'},
 yachts:{name:'Harbour',eyebrow:'THE GREY HAVENS',line:'A swan-prowed ship at Círdan’s harbour, waiting for you.',maker:'Círdan’s shipwrights at the Grey Havens'},
 homes:{name:'Halls',eyebrow:'HALLS AND KEEPS',line:'Inns, manors and keeps. A door with your own bar across it.',maker:'Deeded by the clerks of the Red Keep'},
 fashion:{name:'Finery',eyebrow:'FINERY AND CURIOS',line:'Tailored garb, jewels, tapestries and the retainers who keep a household running.',maker:'Hal’s forge and the silk-sellers of the street'},
};
const deptOf=(id:string,fallback='')=>DEPTS[id]||{name:fallback,eyebrow:fallback.toUpperCase(),line:'',maker:''};
const LIKELY=(c:number)=>c>=.95?'A buyer is all but certain':c>=.7?'A buyer is likely':c>=.45?'It could go either way':c>=.25?'A buyer is unlikely':'A long shot';
const ASKING=(v:number)=>v<1?`${Math.round((1-v)*100)}% below what you paid`:v>1?`${Math.round((v-1)*100)}% above what you paid`:'What you paid';
const isMount=(t:string)=>t==='Cars'||t==='Mounts'||t==='Aircrafts';

type View_={name:'department';id:string}|{name:'item';item:any;from:string}|{name:'collection'};

export function LuxuryStore({game,act,setToast,onClose,start}:P&{onClose:()=>void;start?:'collection'}){
 const departments:any[]=L.STORE_DEPARTMENTS;
 const [history,setHistory]=useState<View_[]>(start==='collection'?[{name:'department',id:departments[0]?.id},{name:'collection'}]:[{name:'department',id:departments[0]?.id}]);
 const scroll=useRef<any>(null);
 const view=history[history.length-1];
 const open=(v:View_,replace=false)=>{tapHaptic('selection');setHistory(h=>replace?[v]:[...h,v].slice(-12));scroll.current?.scrollTo({y:0,animated:false});};
 const back=()=>{tapHaptic('selection');setHistory(h=>h.length>1?h.slice(0,-1):h);scroll.current?.scrollTo({y:0,animated:false});};
 const owned:any[]=game.player.properties;
 const active=view.name==='department'?view.id:view.name==='item'?view.from:'';
 return <View style={st.window}>
  <View style={st.bar}>
   {history.length>1?<RoundButton onPress={back}/>:<View style={{width:36}}/>}
   <View style={{flex:1,alignItems:'center'}}>
    <Text style={st.barKicker}>KING’S LANDING</Text>
    <Text numberOfLines={1} style={st.barTitle}>{HOUSE}</Text>
   </View>
   <RoundButton glyph="✕" label="Leave the Market" onPress={onClose}/>
  </View>
  <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={{paddingBottom:28}} showsVerticalScrollIndicator={false}>
   <View style={st.masthead}>
    <Text style={st.tagline}>THE MARKET · CARTED TO YOUR DOOR</Text>
    <Pressable accessibilityRole="link" onPress={()=>open({name:'collection'})} style={[st.bag,view.name==='collection'&&{borderColor:V.cyan}]}><Text style={[st.bagText,view.name==='collection'&&{color:V.cyan}]}>WHAT YOU OWN · {owned.length}</Text></Pressable>
   </View>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.navBar} contentContainerStyle={st.nav}>
    {departments.map(d=><Pressable key={d.id} accessibilityRole="tab" accessibilityState={{selected:active===d.id}} onPress={()=>open({name:'department',id:d.id},true)} style={[st.navItem,active===d.id&&st.navOn]}>
     <Text style={[st.navText,active===d.id&&{color:V.onArt}]}>{deptOf(d.id,d.name).name}</Text>
    </Pressable>)}
   </ScrollView>
   {view.name==='department'?<Department game={game} id={view.id} onItem={item=>open({name:'item',item,from:view.id})}/>
    :view.name==='item'?<ItemPage key={view.item.name} game={game} act={act} item={view.item} from={view.from} onBack={back}/>
    :<Collection game={game} act={act} setToast={setToast} onShop={()=>open({name:'department',id:departments[0].id},true)}/>}
   <View style={st.footer}><Text style={st.footWord}>{HOUSE}</Text><Text style={st.footText}>Carted anywhere in the Realms · Upkeep paid each week</Text></View>
  </ScrollView>
 </View>;
}

// ---------- pictures ----------
function Picture({look,height}:{look:FantasyLook;height:number}){
 return look.kind==='image'?<Image accessible={false} source={look.source} resizeMode="cover" style={{width:'100%',height}}/>
  :<View style={{width:'100%',height,alignItems:'center',justifyContent:'center'}}><Crest glyph={look.glyph} field={look.field} size={Math.min(height*.62,110)}/></View>;
}

// ---------- a department ----------
function Department({game,id,onItem}:{game:any;id:string;onItem:(item:any)=>void}){
 const dept=L.STORE_DEPARTMENTS.find((d:any)=>d.id===id),hero=deptOf(id,dept.name);
 const items:any[]=useMemo(()=>dept.categories.flatMap((c:string)=>L.luxuryItems(c)),[id]);
 const feature=items[items.length-1];
 const gridded=id!=='fashion';
 return <View>
  <View style={st.hero}>
   <Text style={st.heroEyebrow}>{hero.eyebrow}</Text>
   <Text style={st.heroLine}>{hero.line}</Text>
   {hero.maker?<Text style={st.maker}>{hero.maker}</Text>:null}
   {gridded&&feature?<Pressable accessibilityRole="button" accessibilityLabel={`View the ${feature.name}`} onPress={()=>onItem(feature)} style={st.heroArt}>
    <Picture look={fantasyLook(feature)} height={150}/>
    <View style={st.heroCaption}><Text numberOfLines={1} style={st.heroName}>{feature.name}</Text><Text style={st.heroLink}>SEE IT  ›</Text></View>
   </Pressable>:null}
  </View>
  <View style={st.intro}>
   <Text style={st.introCount}>{items.length} {items.length===1?'PIECE':'PIECES'} · FROM {usd(items[0]?.price||0).toUpperCase()}</Text>
   <View style={st.rule}/>
  </View>
  {dept.categories.map((c:string)=>{const list=L.luxuryItems(c);return gridded?<View key={c} style={{paddingHorizontal:14,gap:12}}>
   {dept.categories.length>1?<Text style={st.sectionTitle}>{fantasyCategory(c)}</Text>:null}
   <View style={st.grid}>{list.map((item:any)=><Tile key={item.name} game={game} item={item} onPress={()=>onItem(item)}/>)}</View>
  </View>
  :<View key={c} style={st.atelierSection}>
   <View style={st.atelierHead}><Text style={st.sectionTitle}>{fantasyCategory(c)}</Text><Text style={st.introCount}>{list.length}</Text></View>
   {list.map((item:any)=>{const n=ownedCount(game,item),look=fantasyLook(item);return <Pressable key={item.name} accessibilityRole="button" onPress={()=>onItem(item)} style={({pressed})=>[st.atelierRow,pressed&&{backgroundColor:V.plush}]}>
    {look.kind==='crest'?<Crest glyph={look.glyph} field={look.field} size={30}/>:<View style={st.thumb}><Picture look={look} height={36}/></View>}
    <View style={{flex:1}}><Text style={st.atelierName}>{item.name}</Text>{n?<Text style={st.ownedTag}>YOURS</Text>:null}</View>
    <Text style={st.atelierPrice}>{usd(item.price)}</Text>
   </Pressable>;})}
  </View>;})}
 </View>;
}
const ownedCount=(game:any,item:any)=>game.player.properties.filter((p:any)=>p.name===item.name).length;
function Tile({game,item,onPress}:{game:any;item:any;onPress:()=>void}){
 const n=ownedCount(game,item);
 return <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${usd(item.price)}`} onPress={onPress} style={({pressed})=>[st.tile,{transform:[{scale:pressed?.98:1}]}]}>
  <View style={st.tileStage}><Picture look={fantasyLook(item)} height={96}/></View>
  <View style={st.tileText}>
   <Text numberOfLines={2} style={st.tileName}>{item.name}</Text>
   <Text style={st.tilePrice}>{usd(item.price)}</Text>
   {n?<Text style={st.ownedTag}>{n>1?`YOU OWN ${n}`:'YOURS'}</Text>:null}
  </View>
 </Pressable>;
}

// ---------- an item's page ----------
function ItemPage({game,act,item,from,onBack}:{game:any;act:P['act'];item:any;from:string;onBack:()=>void}){
 const look=fantasyLook(item),dept=L.STORE_DEPARTMENTS.find((d:any)=>d.id===from);
 const [done,setDone]=useState<string|null>(null);
 const caption=useRef(new Animated.Value(0)).current;
 const n=ownedCount(game,item),money=game.player.money,short=item.price-money;
 const fee=L.upkeep(game,{...item,year:new Date(game.date).getUTCFullYear()});
 const ride=rideOf(game);
 // A hall is bought in a part of the Realms you pick; you can sleep there whenever you're there (classic-travel residences).
 const isHall=item.type==='Real Estate',here=(cityOf as any)(game).id as string;
 const [city,setCity]=useState<string>(here),[bought,setBought]=useState<any>(null);
 const livesIn=bought&&T.residenceOf(game).propertyId===bought.id;
 useEffect(()=>{if(!done)return;caption.setValue(0);Animated.timing(caption,{toValue:1,duration:400,useNativeDriver:true}).start();},[done]);
 function buy(){
  const r=act(g=>L.buyLuxury(g,item.name,isHall?city:undefined));if(!r)return;
  sound('reward');tapHaptic('action');
  if(isHall)setBought(r);
  setDone(isMount(item.type)?`The ${item.name} is saddled and waiting for you.`:item.type==='Ships'?`The ${item.name} is moored at the Grey Havens.`:isHall?`The deed to the ${item.name} is yours.`:`The ${item.name} is yours.`);
 }
 const rows:[string,string][]=[
  ['Upkeep',`About ${usd(fee)} a week`],
  ...(ride&&ride.name===item.name?[['Your mount','You ride it wherever you go'] as [string,string]]:[]),
  ...(isHall?[['Sleeping there','No more rent at The Prancing Pony'] as [string,string]]:[]),
  ...(n?[['You own',n>1?`${n} of these`:'One already'] as [string,string]]:[]),
 ];
 return <View>
  <Pressable accessibilityRole="link" onPress={onBack} style={st.crumb}><Text style={st.crumbText}>‹  {deptOf(from,dept?.name||'').name.toUpperCase()}</Text></Pressable>
  <View style={st.stage}>
   <Picture look={look} height={210}/>
   {done?<Animated.View style={[st.arrival,{opacity:caption}]}><Text style={st.arrivalText}>{done}</Text></Animated.View>:null}
  </View>
  <View style={st.itemBody}>
   <Text style={st.heroEyebrow}>{fantasyCategory(item.type).toUpperCase()}</Text>
   <Text style={st.itemName}>{item.name}</Text>
   <Text style={st.itemPrice}>{usd(item.price)}</Text>
   {item.description?<Text style={st.itemCopy}>{item.description}</Text>:null}
   <View style={st.rule}/>
   {isHall&&REALM_CITIES.length>1?<View style={{gap:8,paddingTop:4}}>
    <Text style={st.specKey}>WHERE</Text>
    <View style={st.asks}>{REALM_CITIES.map(c=><Pressable key={c.id} accessibilityRole="radio" accessibilityState={{selected:city===c.id}} onPress={()=>{tapHaptic('selection');setCity(c.id);}} style={[st.ask,city===c.id&&st.askOn]}><Text style={[st.askText,city===c.id&&{color:V.onArt}]}>{c.name}{c.id===here?' ·  here':''}</Text></Pressable>)}</View>
   </View>:null}
   {rows.map(([k,v])=><View key={k} style={st.specRow}><Text style={st.specKey}>{k.toUpperCase()}</Text><Text style={st.specValue}>{v}</Text></View>)}
   {bought&&bought.city===here&&!livesIn?<Pressable accessibilityRole="button" onPress={()=>{const r=act(g=>T.moveHome(g,`owned:${bought.id}`));if(r){tapHaptic('action');setDone(`Welcome home. You sleep at the ${bought.name} now.`);}}} style={({pressed})=>[st.buy,{backgroundColor:V.amber,transform:[{scale:pressed?.98:1}]}]}><Text style={st.buyText}>Move in now · no more rent</Text></Pressable>:null}
   {bought&&bought.city!==here?<Text style={st.fine}>It's waiting for you in {cityName(bought.city)}. Next time you travel there, choose it as where you sleep.</Text>:null}
   <Pressable accessibilityRole="button" accessibilityState={{disabled:short>0}} disabled={short>0} onPress={buy} style={({pressed})=>[st.buy,short>0&&st.buyOff,{transform:[{scale:pressed?.98:1}]}]}>
    <Text style={[st.buyText,short>0&&{color:V.mute}]}>{short>0?`You need ${usd(short)} more`:n?`Buy another · ${usd(item.price)}`:`Buy · ${usd(item.price)}`}</Text>
   </Pressable>
   <Text style={st.fine}>Carted to you today. Upkeep is paid each week, and grows a little every year you keep it.</Text>
  </View>
 </View>;
}

// ---------- what you own ----------
function Collection({game,act,setToast,onShop}:{game:any;act:P['act'];setToast:(t:string)=>void;onShop:()=>void}){
 const owned:any[]=game.player.properties,[selling,setSelling]=useState<string|null>(null),[price,setPrice]=useState(1);
 // The mount you ride is the one every arrival is yours; any mount of yours can be it.
 const ride=rideOf(game),canRide=new Set(ridesOf(game).map((r:any)=>r.id));
 const livingIn=T.residenceOf(game).propertyId,here=(cityOf as any)(game).id as string;
 const groups=L.LUXURY_CATEGORIES.map((c:string)=>({c,list:owned.filter(p=>p.type===c)})).filter((g:any)=>g.list.length);
 const total=owned.reduce((t,p)=>t+p.price,0);
 return <View style={{paddingHorizontal:14,gap:14,paddingTop:16}}>
  <View style={{alignItems:'center',gap:6}}>
   <Text style={st.heroEyebrow}>WHAT YOU OWN</Text>
   <Text style={[st.itemName,{textAlign:'center'}]}>{owned.length?`${owned.length} ${owned.length===1?'holding':'holdings'}`:'Nothing yet'}</Text>
   {owned.length?<Text style={[st.fine,{textAlign:'center'}]}>Worth {usd(total)} when bought · upkeep {usd(L.weeklyUpkeep(game))} a week</Text>:null}
  </View>
  {!owned.length?<Pressable accessibilityRole="button" onPress={onShop} style={st.buy}><Text style={st.buyText}>Walk the Street of Steel</Text></Pressable>:null}
  {owned.length?<Text style={[st.fine,{textAlign:'center'}]}>{ride?`You ride the ${ride.name} wherever you go.${canRide.size>1?' Choose another mount below.':''}`:'No mount yet, so you go everywhere on foot.'}</Text>:null}
  {groups.map(({c,list}:any)=><View key={c} style={{gap:8}}>
   <Text style={st.sectionTitle}>{fantasyCategory(c)}</Text>
   {list.map((p:any)=>{const look=fantasyLook(p),rideKey=p.id??`name:${p.name}`,badge=ride?.id===rideKey?'★  YOUR MOUNT':livingIn===p.id?'WHERE YOU SLEEP':isPlane(p)?'KEPT AT THE EYRIE':'';const canPick=canRide.has(rideKey)&&ride?.id!==rideKey;const canMove=p.type==='Real Estate'&&T.homeCity(p)===here&&livingIn!==p.id;const open=selling===p.id;
    const options=L.sellOptions(p.tier);
    return <View key={p.id} style={st.ownedCard}>
     <Pressable accessibilityRole="button" accessibilityLabel={`${p.name}. Sell`} onPress={()=>{tapHaptic();if(open){setSelling(null);return;}setPrice(options.find((o:any)=>o.value>=1)?.value??options[options.length-1].value);setSelling(p.id);}} style={st.ownedRow}>
      <View style={st.thumb}><Picture look={look} height={48}/></View>
      <View style={{flex:1,gap:2}}>
       <Text numberOfLines={1} style={st.ownedName}>{p.name}</Text>
       <Text style={st.fine}>{p.type==='Real Estate'&&REALM_CITIES.length>1?`${cityName(T.homeCity(p))} · `:''}Bought {p.year} for {usd(p.price)} · {usd(L.upkeep(game,p))} a week</Text>
       {badge?<Text style={st.ownedTag}>{badge}</Text>:null}
      </View>
      <Text style={st.sellLink}>{open?'CLOSE':'SELL'}</Text>
     </Pressable>
     {canPick?<Pressable accessibilityRole="button" accessibilityLabel={`Ride the ${p.name} from now on`} onPress={()=>{const r=act(g=>setPrimaryRide(g,rideKey));if(r){tapHaptic('action');setToast(`You'll ride the ${p.name} from now on.`);}}} style={st.moveIn}><Text style={st.sellLink}>RIDE THIS ONE</Text></Pressable>:null}
     {canMove?<Pressable accessibilityRole="button" accessibilityLabel={`Move into the ${p.name}`} onPress={()=>{const r=act(g=>T.moveHome(g,`owned:${p.id}`));if(r){tapHaptic('action');setToast(T.moveSummary(r));}}} style={st.moveIn}><Text style={st.sellLink}>MOVE IN · NO RENT</Text></Pressable>:null}
     {open?<View style={st.sell}>
      <Text style={st.specKey}>ASKING PRICE</Text>
      <View style={st.asks}>{options.map((o:any)=><Pressable key={o.label} accessibilityRole="radio" accessibilityState={{selected:price===o.value}} onPress={()=>{tapHaptic('selection');setPrice(o.value);}} style={[st.ask,price===o.value&&st.askOn]}><Text style={[st.askText,price===o.value&&{color:V.onArt}]}>{usd(p.price*o.value)}</Text></Pressable>)}</View>
      <Text style={st.fine}>{ASKING(price)} · {LIKELY(L.sellChance(p.tier,price))}. Showing it to buyers takes {L.SELL_ENERGY} energy, sale or not.</Text>
      <Pressable accessibilityRole="button" onPress={()=>{const r=act(g=>L.sellLuxury(g,p.id,price));if(r){setSelling(null);setToast(r.sold?`Sold the ${r.name} for ${usd(r.amount)}.${r.movedOut?' You have moved out: choose where to sleep from your room pin on the map.':''}`:`Nobody would pay that for the ${r.name}.`);}}} style={st.buy}><Text style={st.buyText}>Offer it for {usd(p.price*price)}</Text></Pressable>
     </View>:null}
    </View>;})}
  </View>)}
 </View>;
}

const label={fontFamily:F.caps,letterSpacing:1.3} as const;
const st=StyleSheet.create({
 window:{flex:1,backgroundColor:V.midnight},
 bar:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,paddingVertical:8,borderBottomWidth:1,borderColor:V.hair,backgroundColor:V.water},
 barKicker:{...label,fontSize:9.5,color:V.mute},
 barTitle:{fontFamily:F.display,fontSize:20,lineHeight:26,color:V.moon},
 masthead:{alignItems:'center',paddingTop:14,paddingBottom:12,gap:8},
 tagline:{...label,fontSize:10,color:V.amber},
 bag:{paddingVertical:5,paddingHorizontal:12,borderRadius:999,borderWidth:1,borderColor:V.hair,backgroundColor:V.velvet},bagText:{...label,fontSize:10,color:V.chrome},
 navBar:{flexGrow:0},nav:{paddingHorizontal:12,gap:6,minWidth:'100%',justifyContent:'center'},
 navItem:{paddingHorizontal:14,paddingVertical:8,borderRadius:999,borderWidth:1,borderColor:V.hair,backgroundColor:V.velvet},
 navOn:{backgroundColor:V.cyan,borderColor:V.cyan},
 navText:{fontFamily:F.caps,fontSize:14,color:V.chrome},
 hero:{margin:14,marginBottom:0,borderRadius:18,padding:18,paddingBottom:14,gap:8,borderWidth:1,borderColor:V.hair,backgroundColor:V.velvet},
 heroEyebrow:{...label,fontSize:10,color:V.amber},
 heroLine:{fontFamily:F.display,fontSize:20,lineHeight:27,color:V.moon},
 maker:{fontFamily:F.body,fontSize:13,color:V.chrome,fontStyle:'italic'},
 heroArt:{borderRadius:12,overflow:'hidden',backgroundColor:V.water,marginTop:4},
 heroCaption:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,padding:10,backgroundColor:V.plush},
 heroName:{flex:1,fontFamily:F.caps,fontSize:15,color:V.moon},heroLink:{fontFamily:F.caps,fontSize:12,color:V.cyan},
 intro:{alignItems:'center',paddingTop:16,paddingBottom:6,gap:10,paddingHorizontal:14},introCount:{...label,fontSize:10,color:V.mute},
 rule:{height:1,backgroundColor:V.hair,alignSelf:'stretch'},
 sectionTitle:{fontFamily:F.display,fontSize:18,lineHeight:24,color:V.moon,marginTop:6},
 grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:12,marginBottom:10},
 tile:{width:'48.5%',backgroundColor:V.velvet,borderRadius:14,borderWidth:1,borderColor:V.hair,overflow:'hidden'},
 tileStage:{backgroundColor:V.water},tileText:{padding:10,paddingTop:8,gap:4},
 tileName:{fontFamily:F.caps,fontSize:14,lineHeight:18,color:V.moon},tilePrice:{fontFamily:F.semi,fontSize:12,color:V.amber},
 ownedTag:{...label,fontSize:9,color:V.cyan},
 atelierSection:{paddingHorizontal:14,marginBottom:6},atelierHead:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',borderBottomWidth:1,borderColor:V.hair,paddingBottom:6,marginBottom:2},
 atelierRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:9,paddingHorizontal:4,borderBottomWidth:1,borderColor:V.hair},
 atelierName:{fontFamily:F.semi,fontSize:14,color:V.moon},atelierPrice:{fontFamily:F.semi,fontSize:12,color:V.amber},
 crumb:{paddingHorizontal:16,paddingTop:12},crumbText:{fontFamily:F.caps,fontSize:13,color:V.chrome},
 stage:{margin:14,marginTop:10,borderRadius:18,overflow:'hidden',borderWidth:1,borderColor:V.hair,backgroundColor:V.water},
 arrival:{position:'absolute',top:12,left:12,right:12,alignItems:'center'},
 arrivalText:{backgroundColor:'rgba(36,24,15,.88)',color:V.onArt,fontFamily:F.caps,fontSize:12,paddingVertical:7,paddingHorizontal:14,borderRadius:999,overflow:'hidden',textAlign:'center'},
 itemBody:{paddingHorizontal:18,gap:9},
 itemName:{fontFamily:F.display,fontSize:26,lineHeight:34,color:V.moon},itemPrice:{fontFamily:F.heavy,fontSize:16,color:V.amber},
 itemCopy:{fontFamily:F.body,fontSize:14,lineHeight:21,color:V.chrome},
 specRow:{flexDirection:'row',justifyContent:'space-between',gap:12,paddingVertical:9,borderBottomWidth:1,borderColor:V.hair},
 specKey:{...label,fontSize:9.5,color:V.mute,paddingTop:2},specValue:{fontFamily:F.semi,fontSize:13,color:V.moon,flexShrink:1,textAlign:'right'},
 buy:{marginTop:8,backgroundColor:V.cyan,paddingVertical:15,alignItems:'center',borderRadius:12,borderBottomWidth:3,borderColor:V.accentDeep},buyOff:{backgroundColor:V.dim,borderColor:V.lip},
 buyText:{color:V.onArt,fontFamily:F.caps,fontSize:15},
 fine:{fontFamily:F.body,fontSize:12,lineHeight:17,color:V.mute},
 ownedCard:{backgroundColor:V.velvet,borderRadius:14,borderWidth:1,borderColor:V.hair,overflow:'hidden'},
 ownedRow:{flexDirection:'row',alignItems:'center',gap:10,padding:10},
 thumb:{width:74,height:48,borderRadius:8,overflow:'hidden',alignItems:'center',justifyContent:'center',backgroundColor:V.water},
 ownedName:{fontFamily:F.caps,fontSize:14,color:V.moon},sellLink:{fontFamily:F.caps,fontSize:12,color:V.cyan},
 moveIn:{paddingHorizontal:10,paddingVertical:9,borderTopWidth:1,borderColor:V.hair,alignItems:'flex-end'},
 sell:{padding:12,paddingTop:4,gap:9,borderTopWidth:1,borderColor:V.hair},
 asks:{flexDirection:'row',flexWrap:'wrap',gap:6},ask:{paddingVertical:7,paddingHorizontal:10,borderWidth:1,borderColor:V.hair,borderRadius:8,backgroundColor:V.velvet},askOn:{backgroundColor:V.cyan,borderColor:V.cyan},
 askText:{fontFamily:F.semi,fontSize:12,color:V.moon},
 footer:{alignItems:'center',gap:4,marginTop:22,paddingTop:16,borderTopWidth:1,borderColor:V.hair,marginHorizontal:14},
 footWord:{fontFamily:F.display,fontSize:17,color:V.moon},footText:{fontFamily:F.body,fontSize:11,color:V.mute,textAlign:'center'},
});
