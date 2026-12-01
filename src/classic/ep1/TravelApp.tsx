import {useState} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Modal} from '../NoticeModal';
import Text from '../../CampaignText';
import {InsetView} from '../../SafeInsets';
import {tapHaptic} from '../../haptics';
import {Ionicons} from './kit';
import {ST,TR} from '../places/kit';
import {CityLock,FlightSheet} from '../CityScreens';
import {preloadCityMap} from '../cities/preload';
import {cityLocked} from '../../../strategy/classic-premium.js';
import {usd,s as cs,type P} from '../ui';
import {STREAM_CARDS} from '../cities/stream';

// The Travel app: the airport's departures board on your phone. Same flights, fares, classes and Premium cities as the
// airport (strategy/classic-travel.js), so booking here is exactly a flight from the airport, just without going there.
// Each destination shows its own map art (assets/travel, cropped from the city maps by hand).
const ART:Record<string,any>={
 vicecity:require('../../../assets/travel/vicecity.webp'),poppywood:require('../../../assets/travel/poppywood.jpg'),newyork:require('../../../assets/travel/newyork.jpg'),atlanta:require('../../../assets/travel/atlanta.jpg'),
 london:require('../../../assets/travel/london.jpg'),paris:require('../../../assets/travel/paris.jpg'),rio:require('../../../assets/travel/rio.jpg'),
 seoul:require('../../../assets/travel/seoul.jpg'),tokyo:require('../../../assets/travel/tokyo.jpg'),lagos:require('../../../assets/travel/lagos.jpg'),
};
const REGION:Record<string,string>={vicecity:'Florida',poppywood:'California',newyork:'New York',atlanta:'Georgia',london:'United Kingdom',paris:'France',rio:'Brazil',seoul:'South Korea',tokyo:'Japan',lagos:'Nigeria'};
/** "Rent a studio flat" → "Studio flat": where you're living, as a label. */
const stayName=(r:any)=>{const n=String(r?.name||'').replace(/^Rent (a|an) /,'');return n?n[0].toUpperCase()+n.slice(1):'Somewhere to sleep';};
const INK='#0f1b2d',SOFT='#5d6b80',LINE='#e4e9f0',BLUE='#1570c9',GOLD='#b8862f';

export function TravelApp({game,act,back,setToast,onPremium,onLanded}:P&{onPremium:()=>void;onLanded:()=>void}){
 const [to,setTo]=useState<string|null>(null),[locked,setLocked]=useState<string|null>(null);
 const here=ST.cityOf(game),home=TR.residenceOf(game),calls=ST.allOffers(game),t=game.travel||{};
 const pick=(id:string)=>{tapHaptic();if(cityLocked(id)){setLocked(id);return;}void preloadCityMap(id);setTo(id);};
 function fly(cls:string,where:string){
  const dest=to;if(!dest)return;
  const r=act(g=>(TR as any).fly(g,dest,cls,where));if(!r)return;
  setTo(null);onLanded();setToast(TR.flightSummary(r));
 }
 const places=(TR as any).destinations(here.id).map((c:any)=>({...c,fare:TR.routeFares(here.id,c.id),lock:cityLocked(c.id),calls:calls.filter((o:any)=>o.city===c.id).length}))
  .sort((a:any,b:any)=>a.fare.hours-b.fare.hours);
 return <View style={{flex:1,backgroundColor:'#f4f6fa'}}>
  <View style={tv.nav}>
   <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={()=>{tapHaptic();back();}} style={tv.navSide}><Ionicons name="chevron-back" size={26} color={INK}/></Pressable>
   <View style={tv.brand}><Ionicons name="airplane" size={17} color={BLUE}/><Text style={tv.brandText}>Travel</Text></View>
   <View style={tv.navSide}/>
  </View>
  <ScrollView contentContainerStyle={tv.scroll} showsVerticalScrollIndicator={false}>
   <View style={tv.hero}>
    <Image source={ART[here.id]||STREAM_CARDS[here.id]?.card} accessible={false} style={StyleSheet.absoluteFill} resizeMode="cover"/>
    <View style={tv.heroShade}/>
    <Text style={tv.heroEyebrow}>YOU'RE IN</Text>
    <Text style={tv.heroCity}>{here.name}</Text>
    <View style={tv.heroRow}>
     <Ionicons name="bed-outline" size={15} color="#dfe9f7"/>
     <Text numberOfLines={1} style={tv.heroSmall}>{stayName(home)}{home?.rate?` · ${usd(home.rate)} a week`:''}</Text>
    </View>
    {t.flights?<Text style={tv.heroSmall}>{t.flights} flight{t.flights===1?'':'s'} taken so far</Text>:null}
   </View>
   <Text accessibilityRole="header" style={tv.h1}>Where to?</Text>
   <Text style={tv.sub}>Every city is a flight away. Economy fares shown; first class and private jets land you rested.</Text>
   {places.map((c:any)=>{const own=(c.unique||[]).map((u:any)=>u.name).filter(Boolean).join(', ');
    return <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`${c.lock?'Premium city. ':''}${c.name}, ${c.fare.hours} hours, from ${usd(c.fare.economy)}${c.calls?`, ${c.calls} ${c.calls===1?'call':'calls'} waiting`:''}`}
     onPress={()=>pick(c.id)} style={({pressed})=>[tv.card,{transform:[{scale:pressed?.985:1}]}]}>
     <View style={tv.art}>
      <Image source={ART[c.id]||STREAM_CARDS[c.id]?.card} accessible={false} style={[tv.artImg,c.lock&&{opacity:.55}]} resizeMode="cover"/>
      {c.lock?<View style={tv.lockVeil}/>:null}
      <View style={tv.chips}>
       {c.lock?<View style={[tv.chip,{backgroundColor:'#2b1d38e6'}]}><Text style={[tv.chipText,{color:'#ffd77a'}]}>👑 Premium</Text></View>:null}
       {c.calls?<View style={[tv.chip,{backgroundColor:'#ffffffee'}]}><Text style={[tv.chipText,{color:INK}]}>📞 {c.calls} {c.calls===1?'call':'calls'}</Text></View>:null}
      </View>
     </View>
     <View style={tv.body}>
      <View style={{flex:1,gap:2}}>
       <Text style={tv.city}>{c.name}</Text>
       <Text style={tv.region}>{REGION[c.id]||c.region||''}</Text>
       {own?<Text numberOfLines={1} style={tv.only}>Only here: {own}</Text>:null}
      </View>
      <View style={{alignItems:'flex-end',gap:2}}>
       <Text style={tv.fromLabel}>{c.fare.hours}h · from</Text>
       <Text style={[tv.price,c.lock&&{color:GOLD}]}>{usd(c.fare.economy)}</Text>
      </View>
     </View>
    </Pressable>;})}
  </ScrollView>
  <Modal visible={!!to} transparent animationType="slide" onRequestClose={()=>setTo(null)}>
   <InsetView style={cs.modalShade}>{to?<FlightSheet game={game} to={to} onPick={fly} onClose={()=>setTo(null)}/>:null}</InsetView>
  </Modal>
  <Modal visible={!!locked} transparent animationType="fade" onRequestClose={()=>setLocked(null)}>
   <InsetView style={[cs.modalShade,{justifyContent:'center',padding:22}]}>{locked?<CityLock id={locked} onPremium={()=>{setLocked(null);onPremium();}} onClose={()=>setLocked(null)}/>:null}</InsetView>
  </Modal>
 </View>;
}

const tv=StyleSheet.create({
 nav:{flexDirection:'row',alignItems:'center',height:52,paddingHorizontal:8,backgroundColor:'#fff',borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:LINE},
 navSide:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 brand:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
 brandText:{fontSize:19,fontWeight:'800',color:INK,letterSpacing:-.3},
 scroll:{padding:16,paddingBottom:40,gap:14,width:'100%',maxWidth:620,alignSelf:'center'},
 hero:{height:150,borderRadius:20,overflow:'hidden',padding:16,justifyContent:'flex-end',gap:3,backgroundColor:'#16304f'},
 heroShade:{position:'absolute',left:0,top:0,right:0,bottom:0,backgroundColor:'#0b1a2e',opacity:.58},
 heroEyebrow:{fontSize:11,fontWeight:'800',letterSpacing:1.6,color:'#9fc3ec'},
 heroCity:{fontSize:30,fontWeight:'900',color:'#fff',letterSpacing:-.5},
 heroRow:{flexDirection:'row',alignItems:'center',gap:6},
 heroSmall:{fontSize:13,color:'#dfe9f7',fontWeight:'600',flexShrink:1},
 h1:{fontSize:24,fontWeight:'900',color:INK,letterSpacing:-.4,marginTop:6},
 sub:{fontSize:14,lineHeight:19,color:SOFT,marginTop:-8},
 card:{backgroundColor:'#fff',borderRadius:18,overflow:'hidden',borderWidth:StyleSheet.hairlineWidth,borderColor:LINE,shadowColor:'#0f1b2d',shadowOpacity:.08,shadowRadius:10,shadowOffset:{width:0,height:3},elevation:2},
 art:{height:120,overflow:'hidden',backgroundColor:'#dfe6ef'},
 artImg:{width:'100%',height:'100%'},
 lockVeil:{position:'absolute',left:0,top:0,right:0,bottom:0,backgroundColor:'#2b1d38',opacity:.18},
 chips:{position:'absolute',top:10,left:10,right:10,flexDirection:'row',gap:6},
 chip:{paddingHorizontal:10,paddingVertical:5,borderRadius:999},
 chipText:{fontSize:12,fontWeight:'800'},
 body:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:14,paddingVertical:12},
 city:{fontSize:18,fontWeight:'900',color:INK,letterSpacing:-.2},
 region:{fontSize:13,color:SOFT,fontWeight:'600'},
 only:{fontSize:12,color:SOFT,marginTop:2},
 fromLabel:{fontSize:12,color:SOFT,fontWeight:'600'},
 price:{fontSize:20,fontWeight:'900',color:BLUE},
});
