import {useState} from 'react';
import {Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {Modal} from '../NoticeModal';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {tapHaptic} from '../../haptics';
import {sound} from '../../audio';
import {Avatar} from '../ep1/kit';
import {PlaceArt} from '../PlaceArt';
import {F} from '../vice/theme';
import * as ConquestRules from '../../../strategy/classic-conquest.js';
import type {PlaceProps} from './kit';
import type {PlaceTheme} from './theme';
import {FamilyTree} from '../FamilyTree';

// Attacking a place (strategy/classic-conquest.js). The place screen shows who rules it, their champion and their army.
// Attack opens a scene at the gates with exactly two opposite choices: raid it
// or capture it. Once it's yours the same card offers to sack it, again a scene with two choices: sack it or spare it.
const Q:any=ConquestRules;
const fmt=(n:number)=>n>=1e6?`${+(n/1e6).toFixed(1)}M`:n>=1e4?`${Math.round(n/1e3)}K`:n>=1e3?`${+(n/1e3).toFixed(1)}K`:String(Math.round(n));
const gold=(n:number)=>`${Math.round(n).toLocaleString('en-US')} gold`;
const pct=(p:number)=>`${Math.round(p*100)}%`;
const press=()=>{tapHaptic();sound('ui-click');};

/** The ruler's card on a place screen. Renders nothing at places nobody rules (your room, the Chameleon...). */
export function Conquest({theme,game,pl,act,setToast}:{theme:PlaceTheme;game:any;pl:string;act:PlaceProps['act'];setToast:(t:string)=>void}){
 const [scene,setScene]=useState<null|'attack'|'sack'>(null),[tree,setTree]=useState(false);
 const v=Q.holdView(game,pl);
 if(!v)return null;
 const t=theme;
 return <View style={[c.card,{backgroundColor:t.card,borderColor:t.cardEdge}]}>
  <Pressable accessibilityRole="button" accessibilityLabel={`${v.ruler.name}, ${v.title}. See their family.`} onPress={()=>{press();setTree(true);}} style={c.rulerRow}>
   <Avatar name={v.ruler.name} size={54}/>
   <View style={{flex:1,gap:2}}>
    <Text style={[c.kicker,{color:t.soft}]}>{v.yours?'YOU RULE HERE':v.title.toUpperCase()}</Text>
    <Text style={[c.ruler,{color:t.ink}]}>{v.ruler.name}</Text>
   </View>
  </Pressable>
  <View style={c.stats}>
   <Stat t={t} label="Champion" value={v.champion.name}/>
   <Stat t={t} label="Army" value={`${fmt(v.army)} men`}/>
   <Stat t={t} label={v.yours?'Pays you':'Treasury'} value={v.yours?`${gold(v.tithe)} a week`:gold(v.treasury)}/>
  </View>
  <Pressable accessibilityRole="button" onPress={()=>{press();setScene(v.yours?'sack':'attack');}} style={({pressed})=>[c.attack,{opacity:pressed?.85:1}]}>
   <Text style={c.attackText}>{v.yours?`⚔  Sack ${v.place}`:`⚔  Attack ${v.place}`}</Text>
  </Pressable>
  <FamilyTree visible={tree} name={(v.deposed||v.ruler).name} title={v.deposed?`${v.deposed.role}, in exile`:v.ruler.role} onClose={()=>setTree(false)}/>
  <GateScene visible={!!scene} kind={scene||'attack'} v={v} you={game.player?.name||'You'} youPhoto={game.player?.avatarUri||null} room={`fw-${pl}`}
   onChoose={(how:string)=>act((g:any)=>how==='raid'?Q.raid(g,pl):how==='capture'?Q.capture(g,pl):Q.sack(g,pl,how==='spare'))}
   onClose={()=>setScene(null)} setToast={setToast}/>
 </View>;
}

function Stat({t,label,value}:{t:PlaceTheme;label:string;value:string}){
 return <View style={c.stat}><Text style={[c.statLabel,{color:t.soft}]}>{label.toUpperCase()}</Text><Text numberOfLines={2} style={[c.statValue,{color:t.ink}]}>{value}</Text></View>;
}

/** The scene at the gates: the place behind, your army against theirs, and two opposite choices. Then what happened. */
function GateScene({visible,kind,v,you,youPhoto,room,onChoose,onClose,setToast}:{visible:boolean;kind:'attack'|'sack';v:any;you:string;youPhoto:string|null;room:string;onChoose:(how:string)=>any;onClose:()=>void;setToast:(t:string)=>void}){
 const insets=useSafeAreaInsets(),{width,height}=useWindowDimensions(),[result,setResult]=useState<any>(null);
 const close=()=>{setResult(null);onClose();};
 const choose=(how:string)=>{press();const r=onChoose(how);if(r&&typeof r==='object')setResult(r);};
 const choices=kind==='attack'?[
  {how:'raid',title:'Raid it',line:`Strike at dawn, take what you can carry from ${v.ruler.name}’s treasury, and ride off before ${v.champion.name} reaches the gate.`,
   facts:[`${pct(v.raid.odds)} to get away with it`,`About ${gold(v.raid.loot)}`,`${v.raid.energy} energy`],locked:v.raid.locked},
  {how:'capture',title:'Capture it',line:`Lay siege to ${v.place}, beat ${v.champion.name} at the gate and raise your own banner. It pays you every week after.`,
   facts:[`${pct(v.capture.odds)} to take it`,`Siege costs ${gold(v.capture.cost)}`,`${v.capture.energy} energy`],locked:v.capture.locked},
 ]:[
  {how:'sack',title:'Sack it',line:`Empty the treasury and the storehouses, then leave ${v.place} to ${v.deposed?.name||'its old ruler'}. Nothing worth taking for half a year.`,
   facts:[`About ${gold(v.sack.loot)} now`,`You lose ${v.place}`,`${v.sack.energy} energy`],locked:v.sack.locked},
  {how:'spare',title:'Spare it',line:`Tell your men to put the torches down. ${v.place} cheers your name and keeps paying you every week.`,
   facts:[`${gold(v.tithe)} a week`,'Patronage rises','No energy'],locked:''},
 ];
 return <Modal visible={visible} animationType="fade" onRequestClose={close}>
  <View style={{flex:1,backgroundColor:'#120b06'}}>
   <PlaceArt room={room} width={width} height={height} style={StyleSheet.absoluteFill as any}/>
   <LinearGradient colors={['#120b06cc','#120b0640','#120b06ee','#120b06']} locations={[0,.3,.6,1]} style={StyleSheet.absoluteFill}/>
   <ScrollView contentContainerStyle={{paddingTop:insets.top+18,paddingHorizontal:18,paddingBottom:120+insets.bottom,gap:14}}>
    <View style={{flexDirection:'row',justifyContent:'flex-end'}}>
     <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={close} style={c.close}><Ionicons name="close" size={20} color="#fff"/></Pressable>
    </View>
    <Text style={c.sceneKicker}>{kind==='attack'?'AT THE GATES OF':'YOUR BANNER FLIES OVER'}</Text>
    <Text style={c.sceneTitle}>{v.place}</Text>
    {!result?<>
     <View style={c.versus}>
      <Side name={you} sub={`${fmt(v.mine)} men`} face uri={youPhoto} me/>
      <Text style={c.vs}>VS</Text>
      <Side name={kind==='attack'?v.champion.name:v.deposed?.name||v.ruler.name} sub={kind==='attack'?`${fmt(v.army)} men`:'in exile'} face/>
     </View>
     <Text style={c.sceneLine}>{kind==='attack'
      ?`${v.ruler.name} holds ${v.place}. ${v.champion.name}, ${v.champion.role}, will meet whoever comes to the gate.`
      :`${v.place} has paid you since you took it. Your men are asking what comes next.`}</Text>
     {choices.map(x=><Pressable key={x.how} accessibilityRole="button" accessibilityState={{disabled:!!x.locked}} disabled={!!x.locked} onPress={()=>choose(x.how)}
      style={({pressed})=>[c.choice,x.how==='raid'||x.how==='sack'?c.choiceHot:c.choiceCold,{opacity:x.locked?.55:pressed?.85:1}]}>
      <Text style={c.choiceTitle}>{x.title}</Text>
      <Text style={c.choiceLine}>{x.line}</Text>
      {x.locked?<Text style={c.lockText}>🔒 {x.locked}</Text>:<Text style={c.facts}>{x.facts.join('  ·  ')}</Text>}
     </Pressable>)}
    </>:<View style={c.result}>
     <Text style={[c.resultHead,{color:result.won?'#ffd36b':'#ffb3a6'}]}>{result.headline}</Text>
     <Text style={c.sceneLine}>{result.line}</Text>
     {result.loot?<Text style={c.loot}>+{gold(result.loot)}</Text>:null}
    </View>}
   </ScrollView>
   {result?<View style={[c.footer,{paddingBottom:insets.bottom+14}]}>
    <Pressable accessibilityRole="button" onPress={()=>{press();setToast(result.headline);close();}} style={({pressed})=>[c.cont,{opacity:pressed?.85:1}]}><Text style={c.contText}>Continue</Text></Pressable>
   </View>:null}
  </View>
 </Modal>;
}

function Side({name,sub,face,uri,me}:{name:string;sub:string;face?:boolean;uri?:string|null;me?:boolean}){
 // Your side always shows your own character (your photo, or a snapshot of your rig), never initials: while the
 // snapshot renders, an empty gold ring holds its place.
 return <View style={{alignItems:'center',gap:6,flex:1}}>
  {face?<Avatar name={name} uri={uri} size={64} fallback={me?<View style={c.youBadge}/>:undefined}/>:<View style={c.youBadge}/>}
  <Text numberOfLines={1} style={c.sideName}>{name}</Text>
  <Text style={c.sideSub}>{sub}</Text>
 </View>;
}

const c=StyleSheet.create({
 card:{borderRadius:20,borderWidth:1.5,padding:14,gap:12},
 rulerRow:{flexDirection:'row',alignItems:'center',gap:12},
 kicker:{fontSize:10,fontFamily:F.caps,letterSpacing:1},
 ruler:{fontSize:20,fontFamily:F.display},
 small:{fontSize:12,fontFamily:F.body,textDecorationLine:'underline'},
 stats:{flexDirection:'row',gap:8},
 stat:{flex:1,gap:2},
 statLabel:{fontSize:9,fontFamily:F.caps,letterSpacing:.8},
 statValue:{fontSize:13,fontFamily:F.semi},
 attack:{borderRadius:14,paddingVertical:13,alignItems:'center',backgroundColor:'#A8261C',borderBottomWidth:3,borderBottomColor:'#6E140D'},
 attackText:{fontSize:15,fontFamily:F.caps,color:'#fff',letterSpacing:.6},
 close:{width:34,height:34,borderRadius:17,backgroundColor:'#ffffff26',alignItems:'center',justifyContent:'center'},
 sceneKicker:{fontSize:12,fontFamily:F.caps,letterSpacing:2,color:'#ffd9a8',textAlign:'center',marginTop:40},
 sceneTitle:{fontSize:38,lineHeight:44,fontFamily:F.display,color:'#fff',textAlign:'center',textShadowColor:'#000',textShadowRadius:12},
 versus:{flexDirection:'row',alignItems:'center',marginTop:40},
 vs:{fontSize:22,fontFamily:F.display,color:'#ffd36b'},
 youBadge:{width:64,height:64,borderRadius:32,backgroundColor:'#ffffff14',alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'#ffd36b'},
 sideName:{fontSize:15,fontFamily:F.caps,color:'#fff'},
 sideSub:{fontSize:12,fontFamily:F.semi,color:'#ffd9a8'},
 sceneLine:{fontSize:15,lineHeight:22,fontFamily:F.body,color:'#fff',textAlign:'center'},
 choice:{borderRadius:18,padding:16,gap:6,borderWidth:1.5},
 choiceHot:{backgroundColor:'#6E140Dee',borderColor:'#ff8a5c'},
 choiceCold:{backgroundColor:'#1E3770ee',borderColor:'#8fb0ff'},
 choiceTitle:{fontSize:20,fontFamily:F.display,color:'#fff'},
 choiceLine:{fontSize:13,lineHeight:19,fontFamily:F.body,color:'#ffffffe6'},
 facts:{fontSize:12,fontFamily:F.semi,color:'#ffd36b'},
 lockText:{fontSize:12,fontFamily:F.semi,color:'#ffd9c2'},
 result:{gap:14,marginTop:60},
 resultHead:{fontSize:28,lineHeight:34,fontFamily:F.display,textAlign:'center'},
 loot:{fontSize:22,fontFamily:F.caps,color:'#ffd36b',textAlign:'center'},
 footer:{position:'absolute',left:0,right:0,bottom:0,paddingHorizontal:18,paddingTop:12,backgroundColor:'#120b06'},
 cont:{borderRadius:14,paddingVertical:15,alignItems:'center',backgroundColor:'#2D4F94',borderBottomWidth:3,borderBottomColor:'#1E3770'},
 contText:{fontSize:16,fontFamily:F.caps,color:'#fff'},
});
