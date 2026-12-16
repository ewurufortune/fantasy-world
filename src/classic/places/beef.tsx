import {useEffect,useRef,useState} from 'react';
import {Animated,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Modal} from '../NoticeModal';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {tapHaptic} from '../../haptics';
import {sound} from '../../audio';
import * as Drama from '../../../strategy/classic-drama.js';
import * as Cards from '../../../strategy/classic-drama-cards.js';
import * as Star from '../../../strategy/classic-star.js';
import {Avatar} from '../ep1/kit';
import {usd} from '../ui';
import {ActionTile,k as kit,type PlaceProps} from './kit';
import {clapShot} from './snap';
import type {PlaceTheme} from './theme';

// The feud: while you're feuding, a strip near the top of every place's list says who with and how it's going.
// Tap it for the ways to hit back at this place, each a picture tile like the place's own actions. Hitting back
// plays its scene (you on the radio, on the couch, on set), then your rival answers in theirs.
const D:any=Drama,K:any=Cards,ST:any=Star;

/** Your feuds as the strip shows them: heat now, and how it's going in a few words. Empty when there are none. */
export function beefs(game:any):any[]{return game?.star?.drama?.feuds?.length?D.troubleStatus(game).feuds:[];}

/** The strip and its sheet. Renders nothing unless you're feuding with someone. */
export function Beef({theme,game,pl,run,act,setToast}:{theme:PlaceTheme;game:any;pl:string;run:PlaceProps['run'];act:PlaceProps['act'];setToast:(t:string)=>void}){
 const [open,setOpen]=useState(false),feuds=beefs(game);
 if(!feuds.length)return null;
 const pins=D.clapbacksAt(game,pl).filter((c:any)=>!c.locked&&!c.wait).length+(pl==='home'?1:0);
 return <>
  <BeefBanner feuds={feuds} ways={pins} onPress={()=>{tapHaptic();sound('ui-click');setOpen(true);}}/>
  <BeefSheet visible={open} theme={theme} game={game} feuds={feuds} pl={pl} onClose={()=>setOpen(false)}
   onHit={(c,rival)=>{setOpen(false);run(g=>D.fireBack(g,c.id,pl,rival),pl);}}
   onRally={rival=>{const r=act(g=>D.rally(g,rival,'home'));if(r){setOpen(false);setToast(r.answers.map((a:any)=>`${a.name}: “${a.line}”`).join('\n')||'Nobody came.');}}}/>
 </>;
}

/** The strip itself: their faces, "You vs. them", how it's going, and how many ways to hit back here. */
export function BeefBanner({feuds,ways,onPress}:{feuds:any[];ways:number;onPress:()=>void}){
 const lead=feuds.find(f=>f.pending)||feuds[0],owed=feuds.some(f=>f.pending),more=feuds.length-1;
 const glow=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  if(!owed)return;
  const loop=Animated.loop(Animated.sequence([Animated.timing(glow,{toValue:1,duration:700,useNativeDriver:true}),Animated.timing(glow,{toValue:0,duration:700,useNativeDriver:true})]));
  loop.start();return()=>loop.stop();
 },[owed]);
 const hit=lead.pending?D.npcMove(lead.pending.move):null;
 const line=owed?`${hit?.head?`${hit.head} · `:''}answer by Next Week`:`${String(lead.say).replace(/^./,(c:string)=>c.toUpperCase())}`;
 return <Pressable accessibilityRole="button" accessibilityLabel={`Feud with ${feuds.map(f=>f.name).join(', ')}. ${line} ${ways?`${ways} ways to hit back here.`:'Tap to see where to hit back.'}`} onPress={onPress}
  style={({pressed})=>[b.banner,{transform:[{scale:pressed?.98:1}]}]}>
  <LinearGradient colors={['#2b0a12','#6E140D','#A8261C']} start={{x:0,y:.5}} end={{x:1,y:.5}} style={StyleSheet.absoluteFill}/>
  <Text style={b.bgFlame}>🔥</Text>
  <View style={b.faces}>
   {feuds.slice(0,2).map((f,i)=><View key={f.id} style={[b.face,{marginLeft:i?-16:0,zIndex:5-i}]}><Avatar name={f.name} celebId={D.isMadeUp(f.id)?null:f.id} size={44}/></View>)}
   <Animated.View style={[b.flame,owed&&{opacity:glow.interpolate({inputRange:[0,1],outputRange:[.75,1]}),transform:[{scale:glow.interpolate({inputRange:[0,1],outputRange:[1,1.18]})}]}]}><Text style={{fontSize:13}}>🔥</Text></Animated.View>
  </View>
  <View style={{flex:1,gap:2}}>
   <View style={[b.row,{gap:6}]}>
    <View style={[b.tag,owed&&b.tagHot]}><Text style={[b.tagText,owed&&{color:'#3a0a0a'}]}>{owed?'YOUR MOVE':'BEEF'}</Text></View>
    {ways?<Text style={b.ways}>{ways} {ways===1?'way':'ways'} to hit back here</Text>:null}
   </View>
   <Text numberOfLines={1} style={b.vs}>You vs. {lead.name}{more>0?` + ${more}`:''}</Text>
   <Text numberOfLines={1} style={b.line}>{line}</Text>
  </View>
  <Ionicons name="chevron-forward" size={20} color="#ffffffcc"/>
 </Pressable>;
}

/** The sheet the strip opens: the tug of war with each rival, then this place's hit-backs as picture tiles. */
export function BeefSheet({visible,theme,game,feuds,pl,onClose,onHit,onRally}:{visible:boolean;theme:PlaceTheme;game:any;feuds:any[];pl:string;onClose:()=>void;onHit:(c:any,rival:string)=>void;onRally?:(rival:string)=>void}){
 const insets=useSafeAreaInsets(),[picked,setPicked]=useState<string|null>(null);
 const f=feuds.find(x=>x.id===picked)||feuds.find(x=>x.pending)||feuds[0];
 const pins=game?D.clapbacksAt(game,pl):[],barred=game?D.barredFrom(game,pl):'';
 const home=game?ST.homeOf(game).id:'starter',city=game?ST.cityOf(game).id:undefined;
 const elsewhere=K.hitBackPlaces().filter((n:string)=>n!==ST.place?.(pl)?.name);
 const hit=f?.pending?D.npcMove(f.pending.move):null;
 const t=theme;
 return <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
  {f?<View style={{flex:1,backgroundColor:'#1a0b10'}}>
   <LinearGradient colors={['#5a1020','#1a0b10']} style={[b.head,{paddingTop:16}]}>
    <View style={[b.row,{justifyContent:'space-between'}]}>
     <Text style={b.title}>⚔ The feud</Text>
     <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={12} style={b.close}><Ionicons name="close" size={20} color="#fff"/></Pressable>
    </View>
    {feuds.length>1?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8}}>
     {feuds.map(x=><Pressable key={x.id} accessibilityRole="button" accessibilityState={{selected:x.id===f.id}} onPress={()=>{tapHaptic();setPicked(x.id);}} style={[b.chip,x.id===f.id&&b.chipOn]}>
      <Avatar name={x.name} celebId={D.isMadeUp(x.id)?null:x.id} size={24}/><Text style={[b.chipText,x.id===f.id&&{color:'#3a0a0a'}]}>{x.name}{x.pending?' · 🔥':''}</Text>
     </Pressable>)}
    </ScrollView>:null}
    <View style={[b.row,{gap:12,marginTop:4}]}>
     <View style={{alignItems:'center',gap:4}}><Avatar name={game?.player?.name||'You'} uri={game?.player?.avatarUri||null} size={52}/><Text style={b.side}>You</Text></View>
     <View style={{flex:1,gap:6}}>
      <View style={b.tug}><View style={[b.tugFill,{width:`${Math.max(4,Math.min(96,50+f.score/2))}%`}]}/><View style={b.tugMid}/></View>
      <Text style={b.say}>{String(f.say).replace(/^./,(c:string)=>c.toUpperCase())}</Text>
      <Text style={b.heat}>Heat {Math.round(f.heat)} · Round {f.rounds+1}</Text>
     </View>
     <View style={{alignItems:'center',gap:4}}><Avatar name={f.name} celebId={D.isMadeUp(f.id)?null:f.id} size={52}/><Text numberOfLines={1} style={[b.side,{maxWidth:70}]}>{f.name}</Text></View>
    </View>
    {f.pending?<View style={b.owed}><Text style={b.owedText}>{hit?.head?`${hit.head}: `:''}{f.name} came at you. Hit back before Next Week, or the round is theirs.</Text></View>:null}
   </LinearGradient>
   <ScrollView contentContainerStyle={{padding:14,gap:12,paddingBottom:insets.bottom+24}}>
    {barred?<Text style={b.barred}>🚫 {barred}</Text>:null}
    {pins.length?<>
     <Text style={b.section}>HIT BACK HERE</Text>
     <View style={kit.grid}>
      {pins.map((c:any)=>{const odds=Math.round((c.odds[f.id]??0)*100),x={...c,title:c.name,note:`🎯 ${odds}% to land`,cost:c.fee||0,locked:c.locked||(barred?'You can\'t do anything here right now.':''),
       a11y:`${c.name}. ${odds}% to land, ${c.energy} energy${c.fee?`, costs ${usd(c.fee)}`:''}`};
       return <ActionTile key={c.id} theme={t} x={x} shot={clapShot(c,pl,home,city)} onPress={()=>{tapHaptic();onHit(c,f.id);}}/>;})}
     </View>
    </>:null}
    {pl==='home'&&onRally?<Pressable accessibilityRole="button" onPress={()=>{tapHaptic();onRally(f.id);}} style={({pressed})=>[b.rally,{opacity:pressed?.85:1}]}>
     <Text style={{fontSize:24}}>📞</Text>
     <View style={{flex:1}}><Text style={b.rallyTitle}>Send for friends to back you</Text><Text style={b.rallySmall}>Up to {D.RALLY_MAX} friends speak up for you</Text></View>
     <Ionicons name="chevron-forward" size={18} color="#ffffffaa"/>
    </Pressable>:null}
    {!pins.length?<Text style={b.note}>There's no way to hit back at {f.name} here.</Text>:null}
    <Text style={b.note}>{pins.length?'More ways to hit back':'Hit back'} at {elsewhere.join(', ')}{pl==='home'?'':', or send for friends from your room'}.</Text>
   </ScrollView>
  </View>:null}
 </Modal>;
}

const b=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center'},
 banner:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:14,paddingVertical:12,borderRadius:20,overflow:'hidden',borderWidth:1.5,borderColor:'#ff8a5c66'},
 bgFlame:{position:'absolute',right:34,top:-14,fontSize:86,opacity:.16},
 faces:{flexDirection:'row',alignItems:'center'},
 face:{borderRadius:24,borderWidth:2,borderColor:'#ffb38a'},
 flame:{position:'absolute',right:-6,bottom:-4,width:22,height:22,borderRadius:11,backgroundColor:'#2b0a12',alignItems:'center',justifyContent:'center',borderWidth:1.5,borderColor:'#ffb38a'},
 tag:{paddingHorizontal:7,paddingVertical:2,borderRadius:6,backgroundColor:'#ffffff26'},
 tagHot:{backgroundColor:'#ffd36b'},
 tagText:{fontSize:10,fontWeight:'900',letterSpacing:.8,color:'#fff'},
 ways:{fontSize:11,fontWeight:'800',color:'#ffd9c2'},
 vs:{fontSize:17,fontWeight:'900',color:'#fff'},
 line:{fontSize:12,fontWeight:'700',color:'#ffe3d4'},
 head:{paddingHorizontal:16,paddingBottom:16,gap:12},
 title:{fontSize:22,fontWeight:'900',color:'#fff'},
 close:{width:34,height:34,borderRadius:17,backgroundColor:'#ffffff1f',alignItems:'center',justifyContent:'center'},
 chip:{flexDirection:'row',alignItems:'center',gap:6,paddingLeft:4,paddingRight:10,paddingVertical:4,borderRadius:16,backgroundColor:'#ffffff1a'},
 chipOn:{backgroundColor:'#ffd36b'},
 chipText:{fontSize:13,fontWeight:'800',color:'#fff'},
 side:{fontSize:11,fontWeight:'900',color:'#ffd9c2'},
 tug:{height:12,borderRadius:6,backgroundColor:'#ff5a4f',overflow:'hidden'},
 tugFill:{height:12,backgroundColor:'#ffd36b'},
 tugMid:{position:'absolute',left:'50%',top:0,bottom:0,width:2,marginLeft:-1,backgroundColor:'#1a0b10aa'},
 say:{fontSize:14,fontWeight:'900',color:'#fff',textAlign:'center'},
 heat:{fontSize:11,fontWeight:'700',color:'#ffbfa6',textAlign:'center'},
 owed:{padding:10,borderRadius:12,backgroundColor:'#ffd36b'},
 owedText:{fontSize:13,fontWeight:'800',color:'#3a0a0a'},
 section:{fontSize:12,fontWeight:'900',letterSpacing:1.2,color:'#ffbfa6'},
 barred:{padding:10,borderRadius:12,backgroundColor:'#fdecea',color:'#8a2a1e',fontWeight:'800'},
 rally:{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:18,backgroundColor:'#ffffff14',borderWidth:1,borderColor:'#ffffff26'},
 rallyTitle:{fontSize:15,fontWeight:'900',color:'#fff'},
 rallySmall:{fontSize:12,color:'#ffd9c2'},
 note:{fontSize:13,lineHeight:18,color:'#ffd9c2'},
});
