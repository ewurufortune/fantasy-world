import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {useFonts} from 'expo-font';
import {LinearGradient} from '../RoundedLinearGradient';
import Text from '../CampaignText';
import {tapHaptic} from '../haptics';
import {ProductPreview} from '../ProductDesigner';
import * as Lifestyle from '../../strategy/classic-lifestyle.js';
import * as Forbes from '../../strategy/classic-forbes.js';
import * as Travel from '../../strategy/classic-travel.js';
import {CITIES} from '../../strategy/classic-star.js';
import {lookOf,carStills,categoryName,type Look} from './luxury-look';
import {rideOf} from '../../strategy/classic-arrival.js';
import {Avatar,IMG,playerAvatar} from './ep1/kit';
import {usd,type P} from './ui';
import {F as Type,V} from './vice/theme';
import {isVice} from '../../strategy/classic-vice.js';
import {ViceLifestyle} from './vice/ViceLifestyle';

// The Lifestyle tab: an at-a-glance look at the life your money has bought. Net worth, your Forbes standing, the
// garage, your homes and your brands, each a tile that opens the app it comes from (Shopping, Forbes, Your Brands).
// It only reads the save; buying, selling and designing stay in those apps.
const L:any=Lifestyle,F:any=Forbes,T:any=Travel;
const INK='#2a1f2e',GOLD='#b8893a',PALE_GOLD='#e9cf98',MUTED='#857788',IVORY='#fbf8f4',RULE='#e6dcd2';
const RIDES=['Cars','Aircrafts','Ships'];
const SHARE:{key:'cash'|'property'|'vehicles'|'other'|'brand';label:string;color:string}[]=[
 {key:'cash',label:'Cash',color:'#e3b860'},{key:'property',label:'Homes',color:'#d98ca0'},{key:'vehicles',label:'Rides',color:'#a891d8'},
 {key:'other',label:'Luxuries',color:'#8fc1d4'},{key:'brand',label:'Brands',color:'#7fc8a2'},
];

export function LifestyleDashboard({game,go,onStore}:P&{onStore?:()=>void}){
 const [fonts]=useFonts({
  ForbesDisplay:require('../../assets/fonts/forbes/PlayfairDisplay-Black.ttf'),
 });
 // Vice City has its own night layout; this one is Popstar's.
 if(isVice(game.star?.city||'vicecity'))return <ViceLifestyle game={game} go={go} onStore={onStore}/>;
 // Headings and names use the app's one solid family (vice/theme.ts); only the Forbes masthead keeps its own face.
 const serif={fontFamily:Type.caps};
 const forbesMark=fonts?{fontFamily:'ForbesDisplay'}:{fontFamily:'Georgia',fontWeight:'900' as const};
 const owned:any[]=game.player.properties||[];
 const rides=owned.filter(p=>RIDES.includes(p.type)).sort((a,b)=>b.price-a.price);
 const homes=owned.filter(p=>p.type==='Real Estate').sort((a,b)=>b.price-a.price);
 const list=F.forbesList(game),worth=list.worth;
 const open=(name:string,id?:string)=>{tapHaptic();go(id?{name,id}:{name});};
 const night=isVice(game.star?.city||'vicecity');
 return <ScrollView contentContainerStyle={d.scroll} showsVerticalScrollIndicator={false}>
  <View style={d.headRow}>
   <Text style={[d.header,night&&{color:V.moon}]}>Lifestyle</Text>
   {onStore?<Pressable accessibilityRole="button" accessibilityLabel="Open the Career Mode store" onPress={()=>{tapHaptic();onStore();}} style={({pressed})=>[d.storeButton,pressed&&{opacity:.7}]}><Text style={d.storeIcon}>✦</Text><Text style={d.storeText}>STORE</Text></Pressable>:null}
  </View>
  <WorthHero game={game} worth={worth} top={rides.find(r=>r.type==='Cars')||rides[0]} serif={serif} onPress={()=>open('luxury','collection')}/>
  <ForbesTile game={game} list={list} mark={forbesMark} serif={serif} onPress={()=>open('forbesProfile','you')} onList={()=>open('forbes')}/>
  <Shelf title="The Garage" serif={serif} night={night} count={rides.length} noun={['ride','rides']} onAll={()=>open('luxury','collection')}>
   {rides.length?rides.map(p=><Piece key={p.id} item={p} serif={serif} badge={(p.id??`name:${p.name}`)===rideOf(game)?.id?'PRIMARY RIDE':''} onPress={()=>open('luxury','collection')}/>)
    :<Wish serif={serif} look={{kind:'rive',vehicle:0,still:carStills[0]}} line="Your first car is waiting at Aurelle." cta="BROWSE CARS" onPress={()=>open('luxury')}/>}
  </Shelf>
  <Shelf title="Homes" serif={serif} night={night} count={homes.length} noun={['home','homes']} onAll={()=>open('luxury','collection')}>
   {homes.length?homes.map(p=><Piece key={p.id} item={p} serif={serif} badge={T.residenceOf(game).propertyId===p.id?'LIVING HERE':''} sub={(CITIES as any[]).find(c=>c.id===T.homeCity(p))?.name} onPress={()=>open('luxury','collection')}/>)
    :<Wish serif={serif} look={lookOf({name:'Starter home',type:'Real Estate',price:1e6})} line="Somewhere of your own, no more rent." cta="VIEW HOMES" onPress={()=>open('luxury')}/>}
  </Shelf>
  <BrandsTile game={game} serif={serif} onPress={()=>open('brands')}/>
  <View style={d.apps}>
   {[{name:'Shopping',route:'luxury',icon:IMG.apps.shopping},{name:'Your Brands',route:'brands',icon:IMG.apps.brands},{name:'Forbes',route:'forbes',icon:IMG.apps.forbes},{name:'IMDb',route:'imdb',icon:IMG.apps.imdb}].map(app=>
    <Pressable key={app.route} accessibilityRole="button" accessibilityLabel={`Open ${app.name}`} onPress={()=>open(app.route)} style={({pressed})=>[d.app,pressed&&{opacity:.6}]}>
     <View style={d.appIcon}><Image source={app.icon} style={{width:'100%',height:'100%'}} resizeMode="cover"/></View>
     <Text numberOfLines={1} style={d.appName}>{app.name}</Text>
    </Pressable>)}
  </View>
 </ScrollView>;
}

// ---------- net worth ----------
function WorthHero({game,worth,top,serif,onPress}:{game:any;worth:any;top?:any;serif:any;onPress:()=>void}){
 const parts=SHARE.map(x=>({...x,value:Math.max(0,worth[x.key]||0)})).filter(x=>x.value>0);
 const sum=parts.reduce((t,x)=>t+x.value,0),fees=L.weeklyUpkeep(game);
 const look:Look|null=top?lookOf(top):null;
 return <Pressable accessibilityRole="button" accessibilityLabel={`Net worth ${F.worthText(worth.total)}. Open your collection`} onPress={onPress} style={({pressed})=>[{transform:[{scale:pressed?.99:1}]}]}>
  <LinearGradient colors={['#24152b','#3f2948','#644470']} style={d.hero}>
   <Text style={d.eyebrow}>NET WORTH</Text>
   <Text adjustsFontSizeToFit numberOfLines={1} style={[d.worth,{fontFamily:Type.heavy}]}>{F.worthText(worth.total)}</Text>
   <Text style={d.heroFine}>{fees?`Running costs ${usd(fees)} a week`:'Everything you own, at what you paid'}</Text>
   <View style={d.stage}>
    {look&&look.kind!=='monogram'?<Image accessible={false} source={look.kind==='rive'?look.still:look.source} resizeMode="contain" style={d.heroPicture}/>
     :<Image accessible={false} source={carStills[3]} resizeMode="contain" style={[d.heroPicture,{opacity:.28}]}/>}
    <View style={d.floor}/>
   </View>
   {top?<Text numberOfLines={1} style={[d.heroCaption,serif]}>{top.name}</Text>:<Text style={[d.heroCaption,serif,{opacity:.75}]}>The good life starts with one purchase.</Text>}
   {sum>0?<View style={{gap:8,marginTop:12}}>
    <View style={d.bar}>{parts.map(x=><View key={x.key} style={{flex:x.value/sum,backgroundColor:x.color}}/>)}</View>
    <View style={d.legend}>{parts.map(x=><View key={x.key} style={d.legendItem}><View style={[d.dot,{backgroundColor:x.color}]}/><Text style={d.legendText}>{x.label} <Text style={{color:'#fff'}}>{F.worthText(x.value)}</Text></Text></View>)}</View>
   </View>:null}
  </LinearGradient>
 </Pressable>;
}

// ---------- Forbes ----------
function ForbesTile({game,list,mark,serif,onPress,onList}:{game:any;list:any;mark:any;serif:any;onPress:()=>void;onList:()=>void}){
 // Unranked (worth no more than the last person on the list) shows a dash; next up is that last person to pass.
 const above=list.above;
 const toGo=!list.ranked||list.onList?(above?Math.max(0,above.worth-list.worth.total)+1:0):Math.max(0,list.cutoff-list.worth.total);
 const progress=!list.ranked?Math.min(1,Math.max(.03,list.worth.total/list.last.worth)):list.onList?1:Math.min(1,Math.max(.03,list.worth.total/list.cutoff));
 const me=game.player?.name||'You';
 return <Pressable accessibilityRole="button" accessibilityLabel={`${list.ranked?`Forbes rank ${list.rank}`:'Not ranked on Forbes yet'}. Open your Forbes profile`} onPress={onPress} style={({pressed})=>[d.card,d.forbes,pressed&&{backgroundColor:'#fffaf0'}]}>
  <View style={d.forbesHead}>
   <Text translate={false} style={[mark,d.forbesMark]}>Forbes</Text>
   <Pressable accessibilityRole="link" hitSlop={8} onPress={onList}><Text style={d.link}>THE LIST ›</Text></Pressable>
  </View>
  <View style={d.forbesRow}>
   <Avatar name={me} uri={playerAvatar(game)} size={58} style={{borderWidth:2,borderColor:'#d4a017',backgroundColor:'#efece6'}}/>
   <View style={{flex:1}}>
    <Text style={d.kicker}>{list.onList?'WORLD’S RICHEST CELEBRITIES':'NOT ON THE LIST YET'}</Text>
    <Text style={[d.rank,mark]}>{list.ranked?`#${list.rank.toLocaleString('en-US')}`:'—'}</Text>
   </View>
   {above?<View style={{alignItems:'center',gap:3,maxWidth:76}}>
    <Avatar name={above.name} size={38} style={{borderWidth:StyleSheet.hairlineWidth,borderColor:RULE,backgroundColor:'#efece6'}}/>
    <Text numberOfLines={1} style={d.nextUp}>NEXT UP</Text>
    <Text numberOfLines={1} translate={false} style={d.nextName}>{above.name}</Text>
   </View>:<Text style={{fontSize:30}}>👑</Text>}
  </View>
  <View style={d.track}><View style={[d.trackFill,{width:`${progress*100}%`}]}/></View>
  <Text style={d.forbesLine}>{!list.ranked?`${F.worthText(toGo)} more to pass ${above.name} and make the list.`:list.rank===1?'The richest star in the world.':list.onList?`${F.worthText(toGo)} more to pass ${above.name}.`:`${F.worthText(toGo)} to crack the top ${F.LIST_SIZE}.`}</Text>
 </Pressable>;
}

// ---------- garage and homes ----------
function Shelf({title,serif,night,count,noun,onAll,children}:{title:string;serif:any;night?:boolean;count:number;noun:[string,string];onAll:()=>void;children:any}){
 return <View style={{gap:10}}>
  <View style={d.shelfHead}>
   <Text style={[d.shelfTitle,serif,night&&{color:V.moon}]}>{title}</Text>
   {count?<Pressable accessibilityRole="link" hitSlop={8} onPress={()=>{tapHaptic('selection');onAll();}}><Text style={d.link}>{count} {count===1?noun[0]:noun[1]} ›</Text></Pressable>:null}
  </View>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10,paddingRight:4}}>{children}</ScrollView>
 </View>;
}
function Piece({item,serif,badge,sub,onPress}:{item:any;serif:any;badge?:string;sub?:string;onPress:()=>void}){
 const look=lookOf(item);
 return <Pressable accessibilityRole="button" accessibilityLabel={item.name} onPress={onPress} style={({pressed})=>[d.piece,{transform:[{scale:pressed?.97:1}]}]}>
  <LinearGradient colors={['#efe7dd','#fdfbf8']} style={d.pieceStage}>
   {look.kind==='monogram'?<Text style={[serif,{fontSize:40,color:GOLD}]}>{look.letter}</Text>
    :<Image accessible={false} source={look.kind==='rive'?look.still:look.source} resizeMode="contain" style={{width:'92%',height:'88%'}}/>}
   {badge?<View style={d.badge}><Text style={d.badgeText}>{badge}</Text></View>:null}
  </LinearGradient>
  <View style={d.pieceText}>
   <Text numberOfLines={1} style={[d.pieceName,serif]}>{item.name}</Text>
   <Text numberOfLines={1} style={d.pieceMeta}>{sub?`${sub} · `:''}{item.type==='Real Estate'?'':`${categoryName(item.type).replace(/s$/,'')} · `}{usd(item.price)}</Text>
  </View>
 </Pressable>;
}
function Wish({serif,look,line,cta,onPress}:{serif:any;look:Look;line:string;cta:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={cta} onPress={onPress} style={({pressed})=>[d.wish,{transform:[{scale:pressed?.98:1}]}]}>
  {look.kind!=='monogram'?<Image accessible={false} source={look.kind==='rive'?look.still:look.source} resizeMode="contain" style={{width:120,height:70,opacity:.45}}/>:null}
  <View style={{flex:1,gap:6}}>
   <Text style={[d.wishLine,serif]}>{line}</Text>
   <Text style={d.link}>{cta} ›</Text>
  </View>
 </Pressable>;
}

// ---------- brands ----------
function BrandsTile({game,serif,onPress}:{game:any;serif:any;onPress:()=>void}){
 const labels:any[]=game.lifestyle?.labels||[],original=game.lifestyle?.brand,live=L.liveCollections(game);
 const sales=labels.reduce((t,b)=>t+(b.totalRevenue||0),0);
 const count=labels.length+(original?1:0);
 return <Pressable accessibilityRole="button" accessibilityLabel="Open Your Brands" onPress={onPress} style={({pressed})=>[d.card,{padding:0,overflow:'hidden'},pressed&&{opacity:.92}]}>
  <View style={d.brandsHead}>
   <View style={{flex:1}}>
    <Text style={d.kickerDark}>YOUR BRANDS</Text>
    <Text style={[d.shelfTitle,serif]}>{count?`${count} ${count===1?'label':'labels'} in your name`:'Put your name on something'}</Text>
   </View>
   <Image source={IMG.apps.brands} style={d.brandsIcon}/>
  </View>
  {labels.length?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10,paddingHorizontal:14}}>
   {labels.map(b=>{const last=b.collections[b.collections.length-1];return <View key={b.id} style={d.label}>
    <LinearGradient colors={['#f6f0e9','#fdfbf8']} style={d.labelStage}><ProductPreview type={b.type} name={b.name} design={last?.design} displayHeight={96}/></LinearGradient>
    <Text numberOfLines={1} style={[d.pieceName,serif,{textAlign:'center'}]}>{b.name}</Text>
    <Text style={[d.pieceMeta,{textAlign:'center'}]}>{b.type}</Text>
   </View>;})}
  </ScrollView>:original?null:<Text style={[d.forbesLine,{paddingHorizontal:14}]}>Fragrance, makeup, skincare or clothing, designed by you and sold under your name.</Text>}
  <View style={d.brandStats}>
   <Stat label="IN THE SHOPS" value={`${live}/${L.MAX_LIVE_COLLECTIONS}`}/>
   <Stat label="SALES" value={F.worthText(sales)}/>
   <Stat label={original?original.name.toUpperCase():'VALUATION'} value={F.worthText(original?L.brandValuation(game):0)}/>
  </View>
 </Pressable>;
}
const Stat=({label,value}:{label:string;value:string})=><View style={{flex:1,alignItems:'center',gap:2}}><Text style={d.statValue}>{value}</Text><Text numberOfLines={1} style={d.statLabel}>{label}</Text></View>;

const d=StyleSheet.create({
 scroll:{paddingHorizontal:4,paddingTop:12,paddingBottom:52,gap:18},
 headRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},storeButton:{flexDirection:'row',alignItems:'center',gap:6,paddingVertical:8,paddingHorizontal:14,borderRadius:18,backgroundColor:'#2a1f2e',borderWidth:1,borderColor:'#b8893a'},storeIcon:{fontSize:14,color:'#e9cf98'},storeText:{fontSize:13,fontWeight:'900',letterSpacing:1.5,color:'#fbf8f4'},
 header:{fontFamily:Type.heavy,fontSize:34,paddingLeft:4,letterSpacing:-.8,color:'#22333B',marginBottom:-4},
 hero:{borderRadius:22,padding:18,paddingBottom:16,overflow:'hidden',shadowColor:'#2a1631',shadowOpacity:.3,shadowRadius:12,shadowOffset:{width:0,height:6},elevation:6},
 eyebrow:{fontSize:10,letterSpacing:3.5,color:PALE_GOLD,fontWeight:'800'},
 worth:{fontSize:50,color:'#fff8ea',marginTop:4,letterSpacing:-1},
 heroFine:{fontSize:12,color:'#d9c8df',marginTop:2},
 stage:{height:120,marginTop:6,alignItems:'center',justifyContent:'flex-end'},
 heroPicture:{width:'88%',height:112},
 floor:{position:'absolute',bottom:4,width:'52%',height:6,borderRadius:6,backgroundColor:'rgba(0,0,0,.22)',zIndex:-1},
 heroCaption:{fontSize:17,color:'#fff4e0',textAlign:'center',marginTop:4},
 bar:{height:8,borderRadius:4,flexDirection:'row',overflow:'hidden',backgroundColor:'rgba(255,255,255,.12)',gap:2},
 legend:{flexDirection:'row',flexWrap:'wrap',columnGap:12,rowGap:4},
 legendItem:{flexDirection:'row',alignItems:'center',gap:5},
 dot:{width:7,height:7,borderRadius:4},
 legendText:{fontSize:11,color:'#cdb9d4',fontWeight:'600'},
 card:{backgroundColor:IVORY,borderRadius:18,padding:16,borderWidth:1,borderColor:RULE,shadowColor:'#3b1f48',shadowOpacity:.08,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:2},
 forbes:{backgroundColor:'#fff',gap:12},
 forbesHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#181716',paddingBottom:8},
 forbesMark:{fontSize:26,color:'#181716'},
 forbesRow:{flexDirection:'row',alignItems:'center',gap:12},
 kicker:{fontSize:9,letterSpacing:1.6,color:'#1f5fc4',fontWeight:'800'},
 kickerDark:{fontSize:9,letterSpacing:2.5,color:GOLD,fontWeight:'800'},
 rank:{fontSize:40,color:'#181716',lineHeight:48},
 nextUp:{fontSize:8,letterSpacing:1.2,color:'#6b6b6b',fontWeight:'800'},
 nextName:{fontSize:11,color:'#181716',fontWeight:'700'},
 track:{height:6,borderRadius:3,backgroundColor:'#f1ead6',overflow:'hidden'},
 trackFill:{height:'100%',borderRadius:3,backgroundColor:'#d4a017'},
 forbesLine:{fontSize:13,color:'#4a4248',lineHeight:18},
 link:{fontSize:10,letterSpacing:1.8,color:GOLD,fontWeight:'800'},
 shelfHead:{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',paddingHorizontal:2},
 shelfTitle:{fontSize:21,letterSpacing:-.3,color:INK},
 piece:{width:168,backgroundColor:IVORY,borderRadius:16,overflow:'hidden',borderWidth:1,borderColor:RULE},
 pieceStage:{height:104,alignItems:'center',justifyContent:'center'},
 pieceText:{paddingHorizontal:12,paddingVertical:10,gap:2},
 pieceName:{fontSize:15,color:INK},
 pieceMeta:{fontSize:10.5,color:MUTED,fontWeight:'600'},
 badge:{position:'absolute',top:8,left:8,backgroundColor:'#3f2948',borderRadius:8,paddingHorizontal:7,paddingVertical:3},
 badgeText:{fontSize:8,letterSpacing:1.4,color:PALE_GOLD,fontWeight:'800'},
 wish:{width:300,flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:16,borderWidth:1,borderStyle:'dashed',borderColor:'#c9a76a',backgroundColor:'rgba(251,248,244,.75)'},
 wishLine:{fontSize:15,color:INK,lineHeight:21},
 brandsHead:{flexDirection:'row',alignItems:'center',gap:12,padding:16,paddingBottom:12},
 brandsIcon:{width:44,height:44,borderRadius:10},
 label:{width:120,gap:2},
 labelStage:{height:112,borderRadius:12,alignItems:'center',justifyContent:'center',overflow:'hidden',borderWidth:1,borderColor:RULE},
 brandStats:{flexDirection:'row',marginTop:14,paddingVertical:12,borderTopWidth:1,borderTopColor:RULE,backgroundColor:'#f6f0e9'},
 statValue:{fontSize:16,fontWeight:'800',color:INK},
 statLabel:{fontSize:8,letterSpacing:1.4,color:MUTED,fontWeight:'800',maxWidth:100},
 apps:{flexDirection:'row',justifyContent:'space-around',paddingTop:2},
 app:{alignItems:'center',width:72,gap:6},
 appIcon:{width:52,height:52,borderRadius:12,overflow:'hidden',backgroundColor:'#fff',shadowColor:'#000',shadowOpacity:.1,shadowRadius:4,shadowOffset:{width:0,height:2},elevation:3},
 appName:{fontSize:11,fontWeight:'600',color:'#22333B'},
});
