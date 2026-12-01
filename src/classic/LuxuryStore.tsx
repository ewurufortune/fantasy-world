import {useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {LinearGradient} from '../RoundedLinearGradient';
import Text from '../CampaignText';
import {sound} from '../audio';
import {tapHaptic} from '../haptics';
import Car from './Car';
import * as Lifestyle from '../../strategy/classic-lifestyle.js';
import {isPlane,rideOf,ridesOf,setPrimaryRide} from '../../strategy/classic-arrival.js';
import {ArrivalPreview} from './places/ArrivalPreview';
import {CITIES,cityOf} from '../../strategy/classic-star.js';
import * as Travel from '../../strategy/classic-travel.js';
import {lookOf,categoryName,type Look} from './luxury-look';
import {usd,type P} from './ui';
import {F} from './vice/theme';

// Going Live's Shopping app: Bayfront, a Miami marketplace for the things streamers flex on stream (cars, jets, yachts,
// houses, fits). Drawn in the studio look: graphite pages, warm white type in DM Sans, DM Mono for prices and labels,
// green for money and what you own, red only for the ✕. Shown full screen: the ✕ in the browser bar closes it and the
// arrow beside it goes back a page. Your own brands live in ./BrandsSite.tsx. Departments come from STORE_LAYOUT in
// classic-lifestyle.js; 2.5's cars are drawn from cars.riv, and a new one pulls up the way it does in 2.5.
const L:any=Lifestyle,T:any=Travel;
const HOUSE='Bayfront';
const HEROES:Record<string,{eyebrow:string;line:string;feature?:string}>={
 cars:{eyebrow:'CARS',line:'Pull up on stream in something chat will clip.',feature:'Red hypercar'},
 sky:{eyebrow:'AIRCRAFT',line:'Fly out for the collab. Land where they are waiting.',feature:'Private jet'},
 yachts:{eyebrow:'YACHTS',line:'The yacht stream is the one everyone remembers.'},
 homes:{eyebrow:'HOMES',line:'A house big enough for the content, and the crew.'},
 fashion:{eyebrow:'FITS AND MORE',line:'Fits for the thumbnail, jewelry, art, and the staff who keep it running.'},
};
const LIKELY=(c:number)=>c>=.95?'A buyer is all but certain':c>=.7?'A buyer is likely':c>=.45?'It could go either way':c>=.25?'A buyer is unlikely':'A long shot';
const ASKING=(v:number)=>v<1?`${Math.round((1-v)*100)}% below what you paid`:v>1?`${Math.round((v-1)*100)}% above what you paid`:'What you paid';

type View_={name:'department';id:string}|{name:'item';item:any;from:string}|{name:'collection'};

export function LuxuryStore({game,act,setToast,onClose,start}:P&{onClose:()=>void;start?:'collection'}){
 const serif={fontFamily:F.heavy};
 const departments:any[]=L.STORE_DEPARTMENTS;
 const [history,setHistory]=useState<View_[]>(start==='collection'?[{name:'department',id:departments[0]?.id},{name:'collection'}]:[{name:'department',id:departments[0]?.id}]);
 const scroll=useRef<any>(null);
 const view=history[history.length-1];
 const open=(v:View_,replace=false)=>{tapHaptic('selection');setHistory(h=>replace?[v]:[...h,v].slice(-12));scroll.current?.scrollTo({y:0,animated:false});};
 const back=()=>{tapHaptic('selection');setHistory(h=>h.length>1?h.slice(0,-1):h);scroll.current?.scrollTo({y:0,animated:false});};
 const owned:any[]=game.player.properties;
 const path=view.name==='collection'?'collection':view.name==='item'?`${view.from}/${view.item.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}`:view.id;
 const active=view.name==='department'?view.id:view.name==='item'?view.from:'';
 return <View style={st.window}>
  <View style={st.browser}>
   <Pressable accessibilityRole="button" accessibilityLabel="Close the store" hitSlop={10} onPress={()=>{tapHaptic();onClose();}} style={({pressed})=>[st.close,pressed&&{transform:[{scale:.92}]}]}><Text style={st.closeX}>✕</Text></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Back" accessibilityState={{disabled:history.length<2}} disabled={history.length<2} hitSlop={8} onPress={back} style={st.navArrow}><Text style={[st.navArrowText,history.length<2&&{opacity:.3}]}>‹</Text></Pressable>
   <View style={st.address}><Text numberOfLines={1} style={st.url}>bayfront.shop/{path}</Text></View>
  </View>
  <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={{paddingBottom:28}} showsVerticalScrollIndicator={false}>
   <View style={st.masthead}>
    <Text style={st.tagline}>MIAMI · DELIVERED TODAY</Text>
    <Text style={[st.wordmark,serif]}>{HOUSE}</Text>
    <Pressable accessibilityRole="link" onPress={()=>open({name:'collection'})} style={st.bag}><Text style={[st.bagText,view.name==='collection'&&{color:GOLD}]}>YOU OWN · {owned.length}</Text></Pressable>
   </View>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.navBar} contentContainerStyle={st.nav}>
    {departments.map(d=><Pressable key={d.id} accessibilityRole="tab" accessibilityState={{selected:active===d.id}} onPress={()=>open({name:'department',id:d.id},true)} style={st.navItem}>
     <Text style={[st.navText,active===d.id&&st.navOn]}>{d.name}</Text>
     <View style={[st.navRule,active===d.id&&{backgroundColor:INK}]}/>
    </Pressable>)}
   </ScrollView>
   {view.name==='department'?<Department game={game} id={view.id} serif={serif} onItem={item=>open({name:'item',item,from:view.id})}/>
    :view.name==='item'?<ItemPage key={view.item.name} game={game} act={act} item={view.item} from={view.from} serif={serif} onBack={back}/>
    :<Collection game={game} act={act} setToast={setToast} serif={serif} onShop={()=>open({name:'department',id:departments[0].id},true)}/>}
   <View style={st.footer}><Text style={[st.footWord,serif]}>{HOUSE}</Text><Text style={st.footText}>Delivered anywhere in Miami · Running costs billed weekly</Text></View>
  </ScrollView>
 </View>;
}

// ---------- pictures ----------
function Picture({look,height,dark,live}:{look:Look;height:number;dark?:boolean;live?:{driving:boolean;lightsOn:boolean}}){
 const lift=look.kind==='image'?height*.03:0;
 return <View style={{height,width:'100%',alignItems:'center',justifyContent:'flex-end'}}>
  {look.kind==='rive'&&live?<Car vehicle={look.vehicle} driving={live.driving} lightsOn={live.lightsOn} style={{width:'100%',height:height*.94,marginBottom:lift}}/>
   :look.kind==='rive'?<Image accessible={false} source={look.still} resizeMode="contain" style={{width:'100%',height:height*.94,marginBottom:lift}}/>
   :look.kind==='image'?<Image accessible={false} source={look.source} resizeMode="contain" style={{width:'94%',height:height*.94,marginBottom:lift*.4}}/>
   :<Monogram letter={look.letter} size={Math.min(height*.62,120)} dark={dark}/>}
 </View>;
}
function Monogram({letter,size,dark}:{letter:string;size:number;dark?:boolean}){
 return <View style={{width:size,height:size,marginBottom:'auto',marginTop:'auto',borderRadius:size/2,borderWidth:1,borderColor:'rgba(243,241,236,.25)',alignItems:'center',justifyContent:'center',backgroundColor:'#2C2D33'}}>
  <Text style={{fontFamily:F.heavy,fontSize:size*.44,color:INK}}>{letter}</Text>
 </View>;
}

// ---------- a department ----------
function Department({game,id,serif,onItem}:{game:any;id:string;serif:any;onItem:(item:any)=>void}){
 const dept=L.STORE_DEPARTMENTS.find((d:any)=>d.id===id),hero=HEROES[id]||{eyebrow:dept.name.toUpperCase(),line:''};
 const items:any[]=useMemo(()=>dept.categories.flatMap((c:string)=>L.luxuryItems(c)),[id]);
 const feature=items.find(i=>i.name===hero.feature)||items[items.length-1];
 const pictured=id!=='fashion';
 // a Fashion category whose every piece has a picture (designer bags) gets the picture grid too
 const gridded=(c:string)=>pictured||L.luxuryItems(c).every((i:any)=>lookOf(i).kind!=='monogram');
 return <View>
  <LinearGradient colors={['#24252A','#1C1D21']} style={st.hero}>
   <Text style={st.heroEyebrow}>{hero.eyebrow}</Text>
   <Text style={[st.heroLine,serif]}>{hero.line}</Text>
   {pictured&&feature?<Pressable accessibilityRole="button" accessibilityLabel={`View the ${feature.name}`} onPress={()=>onItem(feature)}>
    <Picture look={lookOf(feature)} height={150} dark/>
    <View style={st.heroCaption}><Text style={[st.heroName,serif]}>{feature.name}</Text><Text style={st.heroLink}>DISCOVER  ›</Text></View>
   </Pressable>:<View style={{alignItems:'center',paddingVertical:10}}><Monogram letter="B" size={86} dark/></View>}
  </LinearGradient>
  <View style={st.intro}>
   <Text style={st.introCount}>{items.length} {items.length===1?'ITEM':'ITEMS'} · FROM {usd(items[0]?.price||0)}</Text>
   <View style={st.rule}/>
  </View>
  {dept.categories.map((c:string)=>{const list=L.luxuryItems(c);return gridded(c)?<View key={c} style={{paddingHorizontal:14,gap:12,marginBottom:pictured?0:14}}>
   {dept.categories.length>1?<Text style={[st.sectionTitle,serif]}>{categoryName(c)}</Text>:null}
   <View style={st.grid}>{list.map((item:any)=><Tile key={item.name} game={game} item={item} serif={serif} onPress={()=>onItem(item)}/>)}</View>
  </View>
  :<View key={c} style={st.atelierSection}>
   <View style={st.atelierHead}><Text style={[st.sectionTitle,serif]}>{categoryName(c)}</Text><Text style={st.introCount}>{list.length}</Text></View>
   {list.map((item:any)=>{const n=ownedCount(game,item);return <Pressable key={item.name} accessibilityRole="button" onPress={()=>onItem(item)} style={({pressed})=>[st.atelierRow,pressed&&{backgroundColor:'#24252A'}]}>
    <Monogram letter={(lookOf(item) as any).letter||'A'} size={34}/>
    <View style={{flex:1}}><Text style={st.atelierName}>{item.name}</Text>{n?<Text style={st.ownedTag}>YOU OWN THIS</Text>:null}</View>
    <Text style={st.atelierPrice}>{usd(item.price)}</Text>
   </Pressable>;})}
  </View>;})}
 </View>;
}
const ownedCount=(game:any,item:any)=>game.player.properties.filter((p:any)=>p.name===item.name).length;
function Tile({game,item,serif,onPress}:{game:any;item:any;serif:any;onPress:()=>void}){
 const n=ownedCount(game,item);
 return <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${usd(item.price)}`} onPress={onPress} style={({pressed})=>[st.tile,{transform:[{scale:pressed?.98:1}]}]}>
  <LinearGradient colors={['#26272C','#1E1F23']} style={st.tileStage}><Picture look={lookOf(item)} height={92}/></LinearGradient>
  <View style={st.tileText}>
   <Text numberOfLines={2} style={[st.tileName,serif]}>{item.name}</Text>
   <Text style={st.tilePrice}>{usd(item.price)}</Text>
   {n?<Text style={st.ownedTag}>{n>1?`YOU OWN ${n}`:'YOU OWN THIS'}</Text>:null}
  </View>
 </Pressable>;
}

// ---------- an item's page ----------
function ItemPage({game,act,item,from,serif,onBack}:{game:any;act:P['act'];item:any;from:string;serif:any;onBack:()=>void}){
 const look=lookOf(item),dept=L.STORE_DEPARTMENTS.find((d:any)=>d.id===from);
 const [lights,setLights]=useState(true),[engine,setEngine]=useState(false),[arrival,setArrival]=useState<string|null>(null);
 const x=useRef(new Animated.Value(0)).current,caption=useRef(new Animated.Value(0)).current,[stageW,setStageW]=useState(340);
 const n=ownedCount(game,item),money=game.player.money,short=item.price-money;
 const fee=L.upkeep(game,{...item,year:new Date(game.date).getUTCFullYear()});
 const ride=rideOf(game);
 // A home is bought in a city you pick; you can live in it whenever you're there (classic-travel residences).
 const isHome=item.type==='Real Estate',here=(cityOf as any)(game).id as string;
 const [city,setCity]=useState<string>(here),[bought,setBought]=useState<any>(null);
 const cityName=(CITIES as any[]).find(c=>c.id===city)?.name||'';
 const livesIn=bought&&T.residenceOf(game).propertyId===bought.id;
 // A new car drives in from the left, parks and waits with its lights on (2.5's car.js driveIn).
 useEffect(()=>{if(!arrival)return;x.setValue(-stageW*1.1);caption.setValue(0);setEngine(true);setLights(true);
  Animated.sequence([Animated.timing(x,{toValue:0,duration:1500,easing:Easing.out(Easing.cubic),useNativeDriver:true}),Animated.timing(caption,{toValue:1,duration:400,useNativeDriver:true})]).start(()=>setEngine(false));
 },[arrival]);
 function buy(){
  const r=act(g=>L.buyLuxury(g,item.name,isHome?city:undefined));if(!r)return;
  sound('reward');tapHaptic('action');
  if(isHome)setBought(r);
  setArrival(look.kind==='rive'&&item.type==='Cars'?`Your new ${item.name} just pulled up`:isHome?`The ${item.name} in ${cityName} is yours.`:`The ${item.name} is yours.`);
  if(look.kind!=='rive'||item.type!=='Cars'){caption.setValue(0);Animated.timing(caption,{toValue:1,duration:400,useNativeDriver:true}).start();}
 }
 const rows:[string,string][]=[
  ['Running costs',`About ${usd(fee)} a week`],
  ...(ride&&ride.name===item.name?[['Primary ride','You arrive in it everywhere'] as [string,string]]:[]),
  ...(isHome?[['Living there',`Stay rent-free whenever you're in ${cityName}`] as [string,string]]:[]),
  ...(n?[['You own',n>1?`${n} of these`:'One already'] as [string,string]]:[]),
 ];
 return <View>
  <Pressable accessibilityRole="link" onPress={onBack} style={st.crumb}><Text style={st.crumbText}>‹  {dept?.name.toUpperCase()}</Text></Pressable>
  <LinearGradient colors={['#26272C','#1A1B1E']} style={st.stage}>
   <View onLayout={e=>setStageW(e.nativeEvent.layout.width)} style={{overflow:'hidden'}}>
    <Animated.View style={{transform:[{translateX:x}]}}>
     <Picture look={look} height={210} dark={look.kind==='monogram'} live={look.kind==='rive'?{driving:engine,lightsOn:lights}:undefined}/>
    </Animated.View>
   </View>
   {arrival?<Animated.View style={[st.arrival,{opacity:caption}]}><Text style={st.arrivalText}>{arrival}</Text></Animated.View>:null}
   {look.kind==='rive'?<View style={st.controls}>
    <Toggle label="Lights" on={lights} onPress={()=>setLights(!lights)}/>
    <Toggle label="Engine" on={engine} onPress={()=>setEngine(!engine)}/>
   </View>:null}
  </LinearGradient>
  <View style={st.itemBody}>
   <Text style={st.heroEyebrowDark}>{categoryName(item.type).toUpperCase()}</Text>
   <Text style={[st.itemName,serif]}>{item.name}</Text>
   <Text style={st.itemPrice}>{usd(item.price)}</Text>
   {item.description?<Text style={st.itemCopy}>{item.description}</Text>:null}
   <View style={st.rule}/>
   {isHome?<View style={{gap:8,paddingTop:4}}>
    <Text style={st.specKey}>LOCATION</Text>
    <View style={st.asks}>{(CITIES as any[]).map(c=><Pressable key={c.id} accessibilityRole="radio" accessibilityState={{selected:city===c.id}} onPress={()=>{tapHaptic('selection');setCity(c.id);}} style={[st.ask,city===c.id&&st.askOn]}><Text style={[st.askText,city===c.id&&{color:'#101113'}]}>{c.name}{c.id===here?' ·  here':''}</Text></Pressable>)}</View>
   </View>:null}
   {rows.map(([k,v])=><View key={k} style={st.specRow}><Text style={st.specKey}>{k.toUpperCase()}</Text><Text style={st.specValue}>{v}</Text></View>)}
   {bought&&bought.city===here&&!livesIn?<Pressable accessibilityRole="button" onPress={()=>{const r=act(g=>T.moveHome(g,`owned:${bought.id}`));if(r){tapHaptic('action');setArrival(`Welcome home. You live in the ${bought.name} now.`);}}} style={({pressed})=>[st.buy,{backgroundColor:GOLD,transform:[{scale:pressed?.98:1}]}]}><Text style={[st.buyText,{color:'#101113'}]}>Move in now · no more rent</Text></Pressable>:null}
   {bought&&bought.city!==here?<Text style={st.fine}>It's waiting for you in {(CITIES as any[]).find(c=>c.id===bought.city)?.name}. Next time you fly there, pick it as where you stay.</Text>:null}
   <Pressable accessibilityRole="button" accessibilityState={{disabled:short>0}} disabled={short>0} onPress={buy} style={({pressed})=>[st.buy,short>0&&st.buyOff,{transform:[{scale:pressed?.98:1}]}]}>
    <Text style={[st.buyText,short>0&&{color:MUTED}]}>{short>0?`You need ${usd(short)} more`:isHome?`Purchase in ${cityName} · ${usd(item.price)}`:n?`Purchase another · ${usd(item.price)}`:`Purchase · ${usd(item.price)}`}</Text>
   </Pressable>
   <Text style={st.fine}>Delivered today. Running costs are taken each week, and grow a little every year you own it.</Text>
  </View>
 </View>;
}
function Toggle({label,on,onPress}:{label:string;on:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="switch" accessibilityState={{checked:on}} onPress={()=>{tapHaptic('selection');onPress();}} style={[st.toggle,on&&st.toggleOn]}>
  <View style={[st.toggleDot,on&&{backgroundColor:GOLD}]}/><Text style={[st.toggleText,on&&{color:GOLD}]}>{label.toUpperCase()}</Text>
 </Pressable>;
}

// ---------- your collection ----------
function Collection({game,act,setToast,serif,onShop}:{game:any;act:P['act'];setToast:(t:string)=>void;serif:any;onShop:()=>void}){
 const owned:any[]=game.player.properties,[selling,setSelling]=useState<string|null>(null),[price,setPrice]=useState(1);
 // Your primary ride is the one every entrance shows you arriving in; any car of yours, or the helicopter, can be it.
 const ride=rideOf(game),canRide=new Set(ridesOf(game).map((r:any)=>r.id));
 const livingIn=T.residenceOf(game).propertyId,here=(cityOf as any)(game).id as string;
 const cityName=(id:string)=>(CITIES as any[]).find(c=>c.id===id)?.name||'';
 const groups=L.LUXURY_CATEGORIES.map((c:string)=>({c,list:owned.filter(p=>p.type===c)})).filter((g:any)=>g.list.length);
 const total=owned.reduce((t,p)=>t+p.price,0);
 return <View style={{paddingHorizontal:14,gap:14,paddingTop:16}}>
  <View style={{alignItems:'center',gap:6}}>
   <Text style={st.heroEyebrowDark}>WHAT YOU OWN</Text>
   <Text style={[st.itemName,serif,{textAlign:'center'}]}>{owned.length?`${owned.length} ${owned.length===1?'thing':'things'}`:'Nothing yet'}</Text>
   {owned.length?<Text style={st.fine}>Worth {usd(total)} at purchase · running costs {usd(L.weeklyUpkeep(game))} a week</Text>:null}
  </View>
  {!owned.length?<Pressable accessibilityRole="button" onPress={onShop} style={st.buy}><Text style={st.buyText}>Visit the garage</Text></Pressable>:null}
  {owned.length?<View style={{gap:6}}>
   <ArrivalPreview game={game}/>
   <Text style={[st.fine,{textAlign:'center'}]}>{ride?(canRide.size>1?'Your primary ride is how you arrive everywhere. Pick another below.':'Your primary ride is how you arrive everywhere.'):'No car or helicopter yet, so you arrive on foot.'}</Text>
  </View>:null}
  {groups.map(({c,list}:any)=><View key={c} style={{gap:8}}>
   <Text style={[st.sectionTitle,serif]}>{categoryName(c)}</Text>
   {list.map((p:any)=>{const look=lookOf(p),rideKey=p.id??`name:${p.name}`,badge=ride?.id===rideKey?'★  PRIMARY RIDE':livingIn===p.id?'YOUR HOME':isPlane(p)?'✈  YOU STEP OUT OF IT AT THE AIRPORT':'';const canPick=canRide.has(rideKey)&&ride?.id!==rideKey;const canMove=p.type==='Real Estate'&&T.homeCity(p)===here&&livingIn!==p.id;const open=selling===p.id;
    const options=L.sellOptions(p.tier);
    return <View key={p.id} style={st.ownedCard}>
     <Pressable accessibilityRole="button" accessibilityLabel={`${p.name}. Sell`} onPress={()=>{tapHaptic();if(open){setSelling(null);return;}setPrice(options.find((o:any)=>o.value>=1)?.value??options[options.length-1].value);setSelling(p.id);}} style={st.ownedRow}>
      <View style={st.thumb}>{look.kind==='monogram'?<Monogram letter={look.letter} size={34}/>:<Picture look={look} height={44}/>}</View>
      <View style={{flex:1,gap:2}}>
       <Text numberOfLines={1} style={st.ownedName}>{p.name}</Text>
       <Text style={st.fine}>{p.type==='Real Estate'?`${cityName(T.homeCity(p))} · `:''}Bought {p.year} for {usd(p.price)} · {usd(L.upkeep(game,p))} a week</Text>
       {badge?<Text style={st.ownedTag}>{badge}</Text>:null}
      </View>
      <Text style={st.sellLink}>{open?'CLOSE':'SELL'}</Text>
     </Pressable>
     {canPick?<Pressable accessibilityRole="button" accessibilityLabel={`Make the ${p.name} your primary ride`} onPress={()=>{const r=act(g=>setPrimaryRide(g,rideKey));if(r){tapHaptic('action');setToast(`You'll arrive in your ${p.name} from now on.`);}}} style={st.moveIn}><Text style={st.sellLink}>MAKE PRIMARY RIDE</Text></Pressable>:null}
     {canMove?<Pressable accessibilityRole="button" accessibilityLabel={`Move into the ${p.name}`} onPress={()=>{const r=act(g=>T.moveHome(g,`owned:${p.id}`));if(r){tapHaptic('action');setToast(T.moveSummary(r));}}} style={st.moveIn}><Text style={st.sellLink}>MOVE IN · NO RENT</Text></Pressable>:null}
     {open?<View style={st.sell}>
      <Text style={st.specKey}>ASKING PRICE</Text>
      <View style={st.asks}>{options.map((o:any)=><Pressable key={o.label} accessibilityRole="radio" accessibilityState={{selected:price===o.value}} onPress={()=>{tapHaptic('selection');setPrice(o.value);}} style={[st.ask,price===o.value&&st.askOn]}><Text style={[st.askText,price===o.value&&{color:'#101113'}]}>{usd(p.price*o.value)}</Text></Pressable>)}</View>
      <Text style={st.fine}>{ASKING(price)} · {LIKELY(L.sellChance(p.tier,price))}. Showing it to buyers takes {L.SELL_ENERGY} energy, sale or not.</Text>
      <Pressable accessibilityRole="button" onPress={()=>{const r=act(g=>L.sellLuxury(g,p.id,price));if(r){setSelling(null);setToast(r.sold?`Sold ${r.name} for ${usd(r.amount)}.${r.movedOut?` You've moved out: choose where to live from the 🏠 pin on the map.`:''}`:`No buyer for ${r.name} at that price.`);}}} style={st.buy}><Text style={st.buyText}>Offer it for {usd(p.price*price)}</Text></Pressable>
     </View>:null}
    </View>;})}
  </View>)}
 </View>;
}

// Graphite marketplace: INK = warm white text, GOLD = green (money, owned, chosen), MUTED = secondary, RULE = hairlines.
const INK='#F3F1EC',GOLD='#3DDC97',MUTED='#A9A6A0',RULE='rgba(243,241,236,.10)',PAGE='#101113',CARD='#191A1D';
const label={fontFamily:F.mono,letterSpacing:1.2} as const;
const st=StyleSheet.create({
 window:{flex:1,backgroundColor:PAGE},
 browser:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,paddingVertical:8,backgroundColor:'#0B0C0E',borderBottomWidth:1,borderColor:RULE},
 close:{width:28,height:28,borderRadius:14,backgroundColor:'#FF4B3A',alignItems:'center',justifyContent:'center'},
 closeX:{color:'#fff',fontSize:13,fontWeight:'900',lineHeight:15},
 navArrow:{width:24,alignItems:'center'},navArrowText:{fontSize:28,lineHeight:30,color:INK,fontWeight:'300'},
 address:{flex:1,backgroundColor:CARD,paddingVertical:6,paddingHorizontal:10,borderRadius:9},url:{fontFamily:F.mono,fontSize:11,color:MUTED,textAlign:'center'},
 masthead:{alignItems:'center',paddingTop:18,paddingBottom:12,gap:3},
 tagline:{...label,fontSize:10,color:GOLD},
 wordmark:{fontSize:32,color:INK},
 bag:{marginTop:4,paddingVertical:5,paddingHorizontal:10,borderRadius:999,borderWidth:1,borderColor:RULE},bagText:{...label,fontSize:10,color:MUTED},
 navBar:{flexGrow:0,borderTopWidth:1,borderBottomWidth:1,borderColor:RULE},nav:{paddingHorizontal:8,gap:4,minWidth:'100%',justifyContent:'center'},
 navItem:{paddingHorizontal:8,paddingTop:12,alignItems:'center'},navText:{fontFamily:F.caps,fontSize:14,color:MUTED},navOn:{color:INK},
 navRule:{height:2,width:'100%',marginTop:10,borderRadius:1,backgroundColor:'transparent'},
 hero:{margin:14,marginBottom:0,borderRadius:18,padding:18,paddingBottom:14,gap:8,borderWidth:1,borderColor:RULE},
 heroEyebrow:{...label,fontSize:10,color:GOLD},
 heroEyebrowDark:{...label,fontSize:10,color:GOLD},
 heroLine:{fontSize:24,lineHeight:30,color:INK},
 heroCaption:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderTopWidth:1,borderColor:RULE,paddingTop:10},
 heroName:{fontSize:16,color:INK},heroLink:{fontFamily:F.caps,fontSize:13,color:GOLD},
 intro:{alignItems:'center',paddingTop:16,paddingBottom:6,gap:10,paddingHorizontal:14},introCount:{...label,fontSize:10,color:MUTED},
 rule:{height:1,backgroundColor:RULE,alignSelf:'stretch'},
 sectionTitle:{fontSize:19,color:INK,marginTop:6},
 grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:12,marginBottom:10},
 tile:{width:'48.5%',backgroundColor:CARD,borderRadius:14,borderWidth:1,borderColor:RULE,overflow:'hidden'},
 tileStage:{paddingHorizontal:6,paddingTop:10},tileText:{padding:10,paddingTop:8,gap:4},
 tileName:{fontSize:14,lineHeight:18,color:INK},tilePrice:{fontFamily:F.mono,fontSize:12,color:GOLD},
 ownedTag:{...label,fontSize:9,color:GOLD},
 atelierSection:{paddingHorizontal:14,marginBottom:6},atelierHead:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',borderBottomWidth:1,borderColor:RULE,paddingBottom:6,marginBottom:2},
 atelierRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10,paddingHorizontal:4,borderBottomWidth:1,borderColor:RULE},
 atelierName:{fontFamily:F.semi,fontSize:14,color:INK},atelierPrice:{fontFamily:F.mono,fontSize:12,color:GOLD},
 crumb:{paddingHorizontal:16,paddingTop:12},crumbText:{fontFamily:F.caps,fontSize:13,color:MUTED},
 stage:{margin:14,marginTop:10,borderRadius:18,paddingTop:16,paddingBottom:10,borderWidth:1,borderColor:RULE},
 arrival:{position:'absolute',top:12,left:12,right:12,alignItems:'center'},
 arrivalText:{backgroundColor:'rgba(16,17,19,.9)',color:GOLD,fontFamily:F.caps,fontSize:12,paddingVertical:7,paddingHorizontal:14,borderRadius:999,overflow:'hidden'},
 controls:{flexDirection:'row',justifyContent:'center',gap:8,marginTop:6},
 toggle:{flexDirection:'row',alignItems:'center',gap:6,paddingVertical:6,paddingHorizontal:11,borderRadius:999,borderWidth:1,borderColor:RULE,backgroundColor:CARD},
 toggleOn:{backgroundColor:'rgba(61,220,151,.14)',borderColor:GOLD},toggleDot:{width:6,height:6,borderRadius:3,backgroundColor:MUTED},
 toggleText:{...label,fontSize:9.5,color:MUTED},
 itemBody:{paddingHorizontal:18,gap:9},
 itemName:{fontSize:28,lineHeight:34,color:INK},itemPrice:{fontFamily:F.mono,fontSize:15,color:GOLD},
 itemCopy:{fontFamily:F.body,fontSize:14,lineHeight:21,color:MUTED},
 specRow:{flexDirection:'row',justifyContent:'space-between',gap:12,paddingVertical:9,borderBottomWidth:1,borderColor:RULE},
 specKey:{...label,fontSize:9.5,color:MUTED,paddingTop:2},specValue:{fontFamily:F.semi,fontSize:13,color:INK,flexShrink:1,textAlign:'right'},
 buy:{marginTop:8,backgroundColor:INK,paddingVertical:15,alignItems:'center',borderRadius:12},buyOff:{backgroundColor:'#24252A'},
 buyText:{color:'#101113',fontFamily:F.caps,fontSize:15},
 fine:{fontFamily:F.body,fontSize:12,lineHeight:17,color:MUTED},
 ownedCard:{backgroundColor:CARD,borderRadius:14,borderWidth:1,borderColor:RULE,overflow:'hidden'},
 ownedRow:{flexDirection:'row',alignItems:'center',gap:10,padding:10},
 thumb:{width:74,height:48,borderRadius:8,alignItems:'center',justifyContent:'center',backgroundColor:'#24252A'},
 ownedName:{fontFamily:F.caps,fontSize:14,color:INK},sellLink:{fontFamily:F.caps,fontSize:12,color:GOLD},
 moveIn:{paddingHorizontal:10,paddingVertical:9,borderTopWidth:1,borderColor:RULE,alignItems:'flex-end'},
 sell:{padding:12,paddingTop:4,gap:9,borderTopWidth:1,borderColor:RULE},
 asks:{flexDirection:'row',flexWrap:'wrap',gap:6},ask:{paddingVertical:7,paddingHorizontal:10,borderWidth:1,borderColor:RULE,borderRadius:8},askOn:{backgroundColor:GOLD,borderColor:GOLD},
 askText:{fontFamily:F.mono,fontSize:12,color:INK},
 footer:{alignItems:'center',gap:4,marginTop:22,paddingTop:16,borderTopWidth:1,borderColor:RULE,marginHorizontal:14},
 footWord:{fontSize:17,color:INK},footText:{fontFamily:F.body,fontSize:11,color:MUTED,textAlign:'center'},
});
