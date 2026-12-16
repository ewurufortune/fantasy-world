import {useState} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {tapHaptic} from '../../haptics';
import {IMG} from './kit';
import {MailSheet} from './MailApp';
import {MessagesSheet} from './MessagesApp';
import {unreadDms} from './OfferDMs';
import * as Msg from '../../../strategy/classic-messages.js';
import type {P} from '../ui';
import {POPSTAR_APPS,VICE_APPS,isVice} from '../../../strategy/classic-vice.js';
import {F as Type,V} from '../vice/theme';

// EP1 app/(tabs)/Apps.tsx: a three-column grid of real app icons, with Mail opening as a sheet.
// IMDb, Shopping and Your Brands moved here from the old Lifestyle tab. Forbes is a site in the Browser; Travel books flights like the airport. Messages (texts and Cash requests) opens as a sheet too.
const APPS=[
 {name:'Music',route:'amusic',icon:IMG.apps.amusic},
 {name:'Billboard.com',route:'billboard',icon:IMG.apps.billboard},
 {name:'Browser',route:'browser',icon:IMG.apps.browser},
 {name:'IMDb',route:'imdb',icon:IMG.apps.imdb},
 {name:'Instagram',route:'instagram',icon:IMG.apps.instagram},
 {name:'The Continent',route:'kick',icon:IMG.apps.kick},
 {name:'Mail',route:'mail',icon:IMG.apps.mail},
 {name:'Messages',route:'messages',icon:IMG.apps.messages},
 {name:'Shopping',route:'luxury',icon:IMG.apps.shopping},
 {name:'Spotify',route:'spotify',icon:IMG.apps.spotify},
 {name:'Ticket Master',route:'ticketmaster',icon:IMG.apps.ticketmaster},
 {name:'Travel',route:'travel',icon:IMG.apps.travel},
 {name:'TikTok',route:'tiktok',icon:IMG.apps.tiktok},
 {name:'Westeros',route:'twitch',icon:IMG.apps.twitch},
 {name:'X',route:'x',icon:IMG.apps.x},
 {name:'YouTube',route:'youtube',icon:IMG.apps.youtube},
 {name:'Middle-earth',route:'ytchannel',icon:IMG.apps.youtube},
 {name:'Your Brands',route:'brands',icon:IMG.apps.brands},
];
// Fantasy World: no phone. The Scrolls tab is your letters and ravens, the Hall of Heroes of each realm, and the
// market and your sigil wares, as banners on the wall. No browser, Forbes, Instagram, TikTok, X or travel app.
const SCROLLS:{title:string;rows:{name:string;sub:string;route:string;icon:any}[]}[]=[
 {title:'Sealed for you',rows:[
  {name:'Letters',sub:'From the great houses',route:'mail',icon:require('../../../assets/apps/fantasy-world/letters.webp')},
  {name:'Ravens',sub:'Short notes, flown in',route:'messages',icon:require('../../../assets/apps/fantasy-world/ravens.webp')},
 ]},
 {title:'The Hall of Heroes',rows:[
  {name:'Westeros',sub:'The Iron Throne’s top 50',route:'twitch',icon:IMG.apps.twitch},
  {name:'Middle-earth',sub:'Gondor’s roll of honour',route:'ytchannel',icon:IMG.apps.youtube},
  {name:'The Continent',sub:'Novigrad’s notice wall',route:'kick',icon:IMG.apps.kick},
 ]},
 {title:'Coin and trade',rows:[
  {name:'The Market',sub:'The Street of Steel',route:'luxury',icon:require('../../../assets/apps/fantasy-world/market.webp')},
  {name:'Sigil Wares',sub:'Goods under your sigil',route:'brands',icon:require('../../../assets/apps/fantasy-world/wares.webp')},
 ]},
];
function RealmScrolls({game,act,go}:P){
 const [mail,setMail]=useState(false),[texts,setTexts]=useState(false),unread=game.mail.filter((m:any)=>!m.read).length,texted=(Msg as any).unread(game),
 badge=(route:string)=>route==='mail'?unread:route==='messages'?texted:0;
 return <View style={{flex:1}}>
  <ScrollView contentContainerStyle={a.scroll} showsVerticalScrollIndicator={false}>
   <Text style={r.kicker}>Hung on your wall</Text>
   <Text style={r.header}>Scrolls</Text>
   {SCROLLS.map(sec=><View key={sec.title} style={r.section}>
    <Text style={r.sectionTitle}>{sec.title}</Text>
    <View style={r.row}>
     {sec.rows.map(app=><Pressable key={app.route} accessibilityRole="button" accessibilityLabel={badge(app.route)?`${app.name}, ${badge(app.route)} unread`:app.name}
      onPress={()=>{tapHaptic();if(app.route==='mail')setMail(true);else if(app.route==='messages')setTexts(true);else go({name:app.route});}}
      style={({pressed})=>[r.card,sec.rows.length===2&&r.cardHalf,pressed&&r.cardPressed]}>
      <View>
       <Image source={app.icon} style={r.banner} resizeMode="cover"/>
       {badge(app.route)>0?<View style={r.seal}><Text style={r.sealText}>{badge(app.route)}</Text></View>:null}
      </View>
      <Text numberOfLines={2} adjustsFontSizeToFit style={[r.name,sec.rows.length>2&&{fontSize:12}]}>{app.name}</Text>
      <Text numberOfLines={2} style={r.sub}>{app.sub}</Text>
     </Pressable>)}
    </View>
   </View>)}
  </ScrollView>
  <MailSheet game={game} act={act} visible={mail} onClose={()=>setMail(false)}/>
  <MessagesSheet game={game} act={act} visible={texts} onClose={()=>setTexts(false)}/>
 </View>;
}
export function AppsHub(props:P){
 if(isVice(props.game.star?.city||'vicecity'))return <RealmScrolls {...props}/>;
 return <PhoneApps {...props}/>;
}
function PhoneApps({game,act,go}:P){
 const [mail,setMail]=useState(false),[texts,setTexts]=useState(false),unread=game.mail.filter((m:any)=>!m.read).length,texted=(Msg as any).unread(game),
 vice=isVice(game.star?.city||'vicecity'),badge=(route:string)=>route==='mail'?unread:route==='messages'?texted:route==='instagram'||route==='tiktok'?unreadDms(game,route):0;
 return <View style={{flex:1}}>
  <ScrollView contentContainerStyle={a.scroll} showsVerticalScrollIndicator={false}>
   <Text style={[a.header,vice&&{color:V.moon}]}>{vice?'Scrolls':'Apps'}</Text>
   <View style={a.grid}>
    {APPS.filter(app=>vice?!POPSTAR_APPS.has(app.route):!VICE_APPS.has(app.route)).map(app=><View key={app.route} style={a.gridItem}>
     <Pressable accessibilityRole="button" accessibilityLabel={badge(app.route)?`${app.name}, ${badge(app.route)} unread`:app.name} onPress={()=>{tapHaptic();if(app.route==='mail')setMail(true);else if(app.route==='messages')setTexts(true);else go({name:app.route});}} style={({pressed})=>[a.touchable,pressed&&{opacity:.6}]}>
      <View>
       <View style={a.iconContainer}><Image source={app.icon} style={a.appIcon} resizeMode="cover"/></View>
       {badge(app.route)>0?<View style={[a.badge,(app.route==='messages'||app.route==='instagram'||app.route==='tiktok')&&{backgroundColor:'#FF3B30'}]}><Text style={a.badgeText}>{badge(app.route)}</Text></View>:null}
      </View>
      <Text style={[a.appName,vice&&{color:V.chrome}]}>{app.name}</Text>
     </Pressable>
    </View>)}
   </View>
  </ScrollView>
  <MailSheet game={game} act={act} visible={mail} onClose={()=>setMail(false)}/>
  <MessagesSheet game={game} act={act} visible={texts} onClose={()=>setTexts(false)}/>
 </View>;
}
const r=StyleSheet.create({
 kicker:{fontFamily:Type.caps,fontSize:11,letterSpacing:1.6,textTransform:'uppercase',color:V.mute,paddingLeft:4},
 header:{fontFamily:Type.display,fontSize:34,color:V.moon,paddingLeft:4,marginBottom:6},
 section:{marginTop:14},
 sectionTitle:{fontFamily:Type.caps,fontSize:12,letterSpacing:1.2,textTransform:'uppercase',color:V.chrome,paddingLeft:4,marginBottom:8},
 row:{flexDirection:'row',gap:10},
 card:{flex:1,alignItems:'center',paddingTop:10,paddingBottom:12,paddingHorizontal:6,borderRadius:16,backgroundColor:V.velvet,borderWidth:1,borderColor:V.paperEdge,
  borderBottomWidth:4,borderBottomColor:V.lip,shadowColor:'#3C2610',shadowOpacity:.16,shadowRadius:8,shadowOffset:{width:0,height:4},elevation:3},
 cardHalf:{paddingTop:12},
 cardPressed:{transform:[{translateY:2}],borderBottomWidth:2},
 banner:{width:74,height:74,borderRadius:14,borderWidth:1.5,borderColor:'#B8892E'},
 seal:{position:'absolute',top:-6,right:-8,minWidth:24,height:24,borderRadius:12,paddingHorizontal:5,alignItems:'center',justifyContent:'center',backgroundColor:V.pink,borderWidth:2,borderColor:V.pinkCore},
 sealText:{fontFamily:Type.heavy,fontSize:12,color:'#FBEBD0'},
 name:{fontFamily:Type.display,fontSize:14,color:V.moon,marginTop:8,textAlign:'center'},
 sub:{fontFamily:Type.semi,fontSize:11,color:V.mute,textAlign:'center',marginTop:2},
});
const a=StyleSheet.create({
 scroll:{paddingHorizontal:16,paddingTop:12,paddingBottom:20},
 header:{fontFamily:Type.heavy,fontSize:34,marginBottom:18,paddingLeft:4,letterSpacing:-.8,color:'#22333B'},
 grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'},
 gridItem:{width:'30%',marginBottom:24,alignItems:'center'},
 touchable:{alignItems:'center',width:'100%'},
 iconContainer:{width:60,height:60,borderRadius:12,overflow:'hidden',marginBottom:8,backgroundColor:'#fff',shadowColor:'#000',shadowOffset:{width:0,height:2},shadowOpacity:.1,shadowRadius:4,elevation:3},
 appIcon:{width:'100%',height:'100%',borderRadius:12},
 appName:{fontFamily:Type.semi,fontSize:12,textAlign:'center',marginTop:4,color:'#22333B'},
 badge:{position:'absolute',top:-5,right:-5,borderRadius:10,minWidth:20,height:20,paddingHorizontal:4,justifyContent:'center',alignItems:'center',zIndex:1,backgroundColor:'#C6AC8E'},
 badgeText:{fontSize:12,fontWeight:'bold',color:'#fff'},
});
