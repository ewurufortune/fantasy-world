import {useState} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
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
import * as CourtRules from '../../../strategy/classic-court.js';
import crowdSheet from '../arrival-crowd.json';
import type {PlaceProps} from './kit';
import type {PlaceTheme} from './theme';
import {FamilyTree} from '../FamilyTree';

// The court (strategy/classic-court.js) and war (strategy/classic-conquest.js). A place's screen shows who rules it and a
// way into their court. At court the ruler sits on the throne and this week's people stand around them: rig characters
// for the cast, our own rig silhouettes as cutouts for everyone else. Tap anyone to act on them: declare war on the
// ruler and then march (a scene at the gates with two opposite choices, raid or capture), duel anyone, steal what
// they carry, or bribe or lean on whoever speaks for a house or order. Once a place is yours you sit on its throne and
// decide its fate: sack it or spare it, again two choices in one scene.
const Q:any=ConquestRules,K:any=CourtRules;
const ATLAS=require('../../../assets/arrivals/crowd.png');
const STANDING=crowdSheet.people.filter(p=>p.pose==='stand');
const hash=(text:string)=>{let h=2166136261;for(const ch of text){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};
const fmt=(n:number)=>n>=1e6?`${+(n/1e6).toFixed(1)}M`:n>=1e4?`${Math.round(n/1e3)}K`:n>=1e3?`${+(n/1e3).toFixed(1)}K`:String(Math.round(n));
const gold=(n:number)=>`${Math.round(n).toLocaleString('en-US')} gold`;
const pct=(p:number)=>`${Math.round(p*100)}%`;
const press=()=>{tapHaptic();sound('ui-click');};

/** The place's court on its screen: who rules here, and a way in. Renders nothing at places nobody rules. */
export function Conquest({theme,game,pl,act,setToast}:{theme:PlaceTheme;game:any;pl:string;act:PlaceProps['act'];setToast:(t:string)=>void}){
 const [open,setOpen]=useState(false);
 const v=Q.holdView(game,pl),court=K.courtOf(game,pl);
 if(!v||!court)return null;
 const t=theme;
 return <View style={[c.card,{backgroundColor:t.card,borderColor:t.cardEdge}]}>
  <View style={c.rulerRow}>
   <Avatar name={v.ruler.name} uri={v.yours?game.player?.avatarUri||null:null} size={54}/>
   <View style={{flex:1,gap:2}}>
    <Text style={[c.kicker,{color:t.soft}]}>{v.yours?'YOU RULE HERE':v.title.toUpperCase()}</Text>
    <Text style={[c.ruler,{color:t.ink}]}>{v.ruler.name}</Text>
    <Text style={[c.hallSmall,{color:v.atWar?'#A8261C':t.soft}]}>{v.atWar?'⚔ You are at war':court.hall}</Text>
   </View>
  </View>
  <Pressable accessibilityRole="button" onPress={()=>{press();setOpen(true);}} style={({pressed})=>[c.visit,{opacity:pressed?.85:1}]}>
   <Text style={c.attackText}>Visit court</Text>
  </Pressable>
  <CourtScreen visible={open} game={game} pl={pl} act={act} setToast={setToast} onClose={()=>setOpen(false)}/>
 </View>;
}

/** A cutout: one of our own rig silhouettes, for the people at court who aren't drawn in colour. */
function Cutout({name,size}:{name:string;size:number}){
 const q=STANDING[Math.floor(hash(name)*STANDING.length)],k=size*.92/q.h;
 return <View style={{width:size,height:size,borderRadius:size/2,overflow:'hidden',backgroundColor:'#E6DABF',alignItems:'center',justifyContent:'flex-end'}}>
  <View style={{width:q.w*k,height:q.h*k,overflow:'hidden'}}>
   <Image source={ATLAS} tintColor="#120b06" style={{position:'absolute',left:-q.x*k,top:-q.y*k,width:crowdSheet.width*k,height:crowdSheet.height*k}}/>
  </View>
 </View>;
}

/** The court: the hall behind, the ruler on the throne, and this week's people. Tap anyone to act on them. */
function CourtScreen({visible,game,pl,act,setToast,onClose}:{visible:boolean;game:any;pl:string;act:PlaceProps['act'];setToast:(t:string)=>void;onClose:()=>void}){
 const insets=useSafeAreaInsets(),{width,height}=useWindowDimensions();
 const [picked,setPicked]=useState<string|null>(null),[result,setResult]=useState<any>(null),[gate,setGate]=useState<null|'attack'|'sack'>(null),[tree,setTree]=useState<string|null>(null);
 const court=visible?K.courtOf(game,pl):null,v=visible?Q.holdView(game,pl):null;
 if(!court||!v)return <Modal visible={false} onRequestClose={onClose}><View/></Modal>;
 const sheet=picked?(()=>{try{return K.personOptions(game,pl,picked);}catch{return null;}})():null;
 const run=(id:string)=>{
  press();
  if(id==='march'){setPicked(null);setGate('attack');return;}
  const fn:any={war:(g:any)=>K.declareWar(g,pl),duel:(g:any)=>K.duel(g,pl,picked),steal:(g:any)=>K.steal(g,pl,picked),bribe:(g:any)=>K.bribe(g,pl,picked),blackmail:(g:any)=>K.blackmail(g,pl,picked)}[id];
  const r=act(fn);if(r&&typeof r==='object'){setPicked(null);setResult(r);}
 };
 const ruler=court.people.find((p:any)=>p.ruler),rest=court.people.filter((p:any)=>!p.ruler);
 return <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
  <View style={{flex:1,backgroundColor:'#120b06'}}>
   <PlaceArt room={`fw-${pl}`} width={width} height={height} style={StyleSheet.absoluteFill as any}/>
   <LinearGradient colors={['#120b06dd','#120b0699','#120b06f2','#120b06']} locations={[0,.25,.55,1]} style={StyleSheet.absoluteFill}/>
   <ScrollView contentContainerStyle={{paddingTop:insets.top+14,paddingHorizontal:16,paddingBottom:insets.bottom+40,gap:16}}>
    <View style={{flexDirection:'row',alignItems:'center'}}>
     <View style={{flex:1}}><Text style={c.sceneKicker2}>THE COURT OF {v.place.toUpperCase()}</Text><Text style={c.hall}>{court.hall}</Text></View>
     <Pressable accessibilityRole="button" accessibilityLabel="Leave court" hitSlop={12} onPress={()=>{press();onClose();}} style={c.close}><Ionicons name="close" size={20} color="#fff"/></Pressable>
    </View>
    {court.barred?<Text style={c.barred}>{court.barred}</Text>:null}
    {court.atWar?<Text style={c.war}>⚔ At war with {v.ruler.name}. {v.beaten?`${v.champion.name} is beaten. `:''}{fmt(v.defenders)} men on the walls{v.defenders<v.army?` (of ${fmt(v.army)})`:''}.</Text>:null}
    {court.yours?<View style={c.throne}>
     <Avatar name={game.player?.name||'You'} uri={game.player?.avatarUri||null} size={84}/>
     <Text style={c.throneName}>{game.player?.name||'You'}</Text><Text style={c.throneRole}>{v.title}, on the throne</Text>
     <Pressable accessibilityRole="button" onPress={()=>{press();setGate('sack');}} style={({pressed})=>[c.attack,{alignSelf:'stretch',opacity:pressed?.85:1}]}><Text style={c.attackText}>Decide {v.place}’s fate</Text></Pressable>
    </View>:ruler?<Pressable accessibilityRole="button" accessibilityLabel={`${ruler.name}, ${ruler.role}`} onPress={()=>{press();setPicked(ruler.name);}} style={c.throne}>
     <Text style={c.throneKicker}>ON THE THRONE</Text>
     <Avatar name={ruler.name} size={84} fallback={<Cutout name={ruler.name} size={84}/>}/>
     <Text style={c.throneName}>{ruler.name}</Text><Text style={c.throneRole}>{ruler.role}</Text>
    </Pressable>:null}
    <Text style={c.section}>AT COURT THIS WEEK</Text>
    <View style={c.grid}>
     {rest.map((p:any)=><Pressable key={p.name} accessibilityRole="button" accessibilityLabel={`${p.name}, ${p.role}`} onPress={()=>{press();setPicked(p.name);}} style={({pressed})=>[c.member,{opacity:pressed?.85:1}]}>
      {p.cutout?<Cutout name={p.name} size={60}/>:<Avatar name={p.name} size={60}/>}
      <Text numberOfLines={2} style={c.memberName}>{p.name}</Text>
      <Text numberOfLines={2} style={c.memberRole}>{p.champion?'Champion':p.role}</Text>
      {p.carries?<Text numberOfLines={1} style={c.memberTag}>carries {p.carries}</Text>:p.org&&p.swayed?<Text numberOfLines={1} style={[c.memberTag,{color:'#9fe0a0'}]}>{p.org.name} is with you</Text>:null}
     </Pressable>)}
    </View>
   </ScrollView>
   {sheet?<View style={[c.sheetShade]}>
    <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close" onPress={()=>setPicked(null)}/>
    <View style={[c.sheet,{paddingBottom:insets.bottom+16}]}>
     <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
      {sheet.person.cutout?<Cutout name={sheet.person.name} size={56}/>:<Avatar name={sheet.person.name} size={52}/>}
      <View style={{flex:1}}><Text style={c.sheetName}>{sheet.person.name}</Text><Text style={c.sheetRole}>{sheet.person.role}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${sheet.person.name}'s family tree`} onPress={()=>{press();setTree(sheet.person.name);}} style={c.famBtn}><Ionicons name="git-network-outline" size={18} color="#24180F"/><Text style={c.famText}>Family</Text></Pressable>
     </View>
     {sheet.options.map((o:any)=><Pressable key={o.id} accessibilityRole="button" accessibilityState={{disabled:!!o.locked}} disabled={!!o.locked} onPress={()=>run(o.id)}
      style={({pressed})=>[c.opt,o.id==='war'||o.id==='march'?c.optWar:null,{opacity:o.locked?.5:pressed?.85:1}]}>
      <View style={{flex:1}}>
       <Text style={[c.optName,(o.id==='war'||o.id==='march')&&{color:'#fff'}]}>{o.name}</Text>
       <Text style={[c.optFacts,(o.id==='war'||o.id==='march')&&{color:'#ffd9c2'}]}>{o.locked||[o.odds!=null&&o.odds<1?`${pct(o.odds)} chance`:'',o.cost?gold(o.cost):'',o.energy?`${o.energy} energy`:''].filter(Boolean).join('  ·  ')||'Opens the march'}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={o.id==='war'||o.id==='march'?'#fff':'#6B5A45'}/>
     </Pressable>)}
    </View>
   </View>:null}
   {result?<View style={[StyleSheet.absoluteFill,c.resultShade,{paddingTop:insets.top+80,paddingBottom:insets.bottom+14}]}>
    <View style={{flex:1,gap:14,paddingHorizontal:20}}>
     <Text style={[c.resultHead,{color:result.won?'#ffd36b':'#ffb3a6'}]}>{result.headline}</Text>
     <Text style={c.sceneLine}>{result.line}</Text>
    </View>
    <Pressable accessibilityRole="button" onPress={()=>{press();setToast(result.headline);setResult(null);if(result.kind==='steal'&&!result.won)onClose();}} style={({pressed})=>[c.cont,{marginHorizontal:18,opacity:pressed?.85:1}]}><Text style={c.contText}>Continue</Text></Pressable>
   </View>:null}
   <FamilyTree visible={!!tree} name={tree||''} onClose={()=>setTree(null)}/>
   <GateScene visible={!!gate} kind={gate||'attack'} v={v} you={game.player?.name||'You'} youPhoto={game.player?.avatarUri||null} room={`fw-${pl}`}
    onChoose={(how:string)=>act((g:any)=>how==='raid'?Q.raid(g,pl):how==='capture'?Q.capture(g,pl):Q.sack(g,pl,how==='spare'))}
    onClose={()=>setGate(null)} setToast={setToast}/>
  </View>
 </Modal>;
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
      <Side name={kind==='attack'?v.champion.name:v.deposed?.name||v.ruler.name} sub={kind==='attack'?`${fmt(v.defenders)} men`:'in exile'} face/>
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
 sceneKicker2:{fontSize:11,fontFamily:F.caps,letterSpacing:1.6,color:'#ffd9a8'},
 hall:{fontSize:26,lineHeight:32,fontFamily:F.display,color:'#fff'},
 barred:{padding:10,borderRadius:12,backgroundColor:'#fdecea',color:'#8a2a1e',fontFamily:F.semi},
 war:{padding:10,borderRadius:12,backgroundColor:'#6E140Dcc',color:'#fff',fontFamily:F.semi,fontSize:13},
 throne:{alignItems:'center',gap:6,padding:16,borderRadius:22,backgroundColor:'#ffffff12',borderWidth:1.5,borderColor:'#C9A24A88'},
 throneKicker:{fontSize:10,fontFamily:F.caps,letterSpacing:1.6,color:'#ffd36b'},
 throneName:{fontSize:22,fontFamily:F.display,color:'#fff'},
 throneRole:{fontSize:13,fontFamily:F.body,color:'#ffd9a8',textAlign:'center'},
 section:{fontSize:11,fontFamily:F.caps,letterSpacing:1.6,color:'#ffd9a8'},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:10},
 member:{width:'31%',alignItems:'center',gap:3,paddingVertical:10,paddingHorizontal:6,borderRadius:16,backgroundColor:'#ffffff10',borderWidth:1,borderColor:'#ffffff22'},
 memberName:{fontSize:13,fontFamily:F.caps,color:'#fff',textAlign:'center'},
 memberRole:{fontSize:10,lineHeight:13,fontFamily:F.body,color:'#ffd9a8',textAlign:'center'},
 memberTag:{fontSize:10,fontFamily:F.semi,color:'#ffd36b',textAlign:'center'},
 sheetShade:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:'#0008',justifyContent:'flex-end'},
 sheet:{backgroundColor:'#EFE5CF',borderTopLeftRadius:24,borderTopRightRadius:24,padding:16,gap:10},
 sheetName:{fontSize:20,fontFamily:F.display,color:'#24180F'},
 sheetRole:{fontSize:12,fontFamily:F.body,color:'#6B5A45'},
 famBtn:{alignItems:'center',gap:2,paddingHorizontal:8,paddingVertical:6,borderRadius:12,borderWidth:1,borderColor:'#DCCDAA'},
 famText:{fontSize:11,fontFamily:F.caps,color:'#24180F'},
 opt:{flexDirection:'row',alignItems:'center',gap:10,padding:14,borderRadius:16,backgroundColor:'#FBF5E6',borderWidth:1,borderColor:'#DCCDAA'},
 optWar:{backgroundColor:'#A8261C',borderColor:'#6E140D'},
 optName:{fontSize:15,fontFamily:F.caps,color:'#24180F'},
 optFacts:{fontSize:12,fontFamily:F.semi,color:'#6B5A45',marginTop:2},
 resultShade:{backgroundColor:'#120b06f5'},
 card:{borderRadius:20,borderWidth:1.5,padding:14,gap:12},
 rulerRow:{flexDirection:'row',alignItems:'center',gap:12},
 kicker:{fontSize:10,fontFamily:F.caps,letterSpacing:1},
 ruler:{fontSize:20,fontFamily:F.display},
 hallSmall:{fontSize:12,fontFamily:F.body},
 small:{fontSize:12,fontFamily:F.body,textDecorationLine:'underline'},
 stats:{flexDirection:'row',gap:8},
 stat:{flex:1,gap:2},
 statLabel:{fontSize:9,fontFamily:F.caps,letterSpacing:.8},
 statValue:{fontSize:13,fontFamily:F.semi},
 visit:{borderRadius:14,paddingVertical:13,alignItems:'center',backgroundColor:'#2D4F94',borderBottomWidth:3,borderBottomColor:'#1E3770'},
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
