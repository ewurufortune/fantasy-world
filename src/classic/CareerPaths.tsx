import {useEffect,useRef,useState} from 'react';
import {Animated,Easing,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Modal} from './NoticeModal';
import {LinearGradient} from 'expo-linear-gradient';
import Text from '../CampaignText';
import {celebrateHaptic,tapHaptic} from '../haptics';
import {sound} from '../audio';
import {Confetti,useReducedMotion} from './charts/fx';
import * as Paths from '../../strategy/classic-paths.js';
import {weekLabel} from '../../strategy/classic-dates.js';
import {BackArrow,usd,num,type P,type Route} from './ui';
import {F,V} from './vice/theme';
import {OriginPicker} from './ClassicOrigin';
import StoreScreen from '../purchases/StoreScreen';
import {checkPremium} from '../purchases/premium-access';

// Challenges, called Career Paths in code and docs (docs/career-paths.md): seventeen career stories with chapters of goals that tick by themselves.
// The list, one path's page, the focus card on the Star screen, and the chapter and path moments.
const PT:any=Paths;
const STAT_NAME:Record<string,string>={fame:'Renown',celebrity:'Patronage',starQuality:'Gracefulness'};
const STAT_ICON:Record<string,string>={fame:'📜',celebrity:'👑',starQuality:'⚔️'};
const plural=(n:number,w:string)=>`${n} ${w}${n===1?'':'s'}`;
const rewardText=(r:any)=>`+${num(r.xp)} ${STAT_NAME[r.stat]} XP · ${usd(r.cash)}`;

function Bar({pct,color,track=V.velvet,height=8}:{pct:number;color:string;track?:string;height?:number}){
 return <View style={{height,borderRadius:height/2,backgroundColor:track,overflow:'hidden'}}><View style={{height,borderRadius:height/2,width:`${Math.round(Math.min(1,Math.max(0,pct))*100)}%`,backgroundColor:color}}/></View>;
}
function Badge({text,bg,fg}:{text:string;bg:string;fg:string}){return <View style={[c.badge,{backgroundColor:bg}]}><Text style={[c.badgeText,{color:fg}]}>{text}</Text></View>;}

// ---------- Achievements: each finished path hangs as a trophy, and the rest wait as outlines ----------
export function PathTrophies({game,go}:{game:any;go:(r:Route)=>void}){
 const list=PT.pathList(game),done=list.filter((p:any)=>p.finished).sort((a:any,b:any)=>a.finishedWeek-b.finishedWeek),left=list.filter((p:any)=>!p.finished);
 return <View style={{gap:12}}>
  <View style={c.trophyHead}><Text style={c.trophyHeadNum} numberOfLines={1}>{done.length}<Text style={c.trophyHeadOf}> / {list.length}</Text></Text><Text style={[c.caption,{flex:1}]}>{done.length?'Challenges finished. Each one earned a title you can wear.':'Finish every chapter of a challenge to hang its trophy here.'}</Text></View>
  {done.length?<View style={c.trophyGrid}>{done.map((p:any)=><Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.name}, finished. Title: ${p.title}`} onPress={()=>{tapHaptic();go({name:'path',id:p.id});}} style={({pressed})=>[c.trophy,pressed&&{opacity:.85}]}>
   <LinearGradient colors={p.look.bg} style={c.trophyInner}>
    <View style={[c.trophyDisc,{borderColor:p.look.accent}]}><Text style={c.trophyIcon}>{p.icon}</Text></View>
    <Text style={[c.trophyTitle,{color:p.look.accent}]} numberOfLines={2}>{p.title}</Text>
    <Text style={c.trophyPath} numberOfLines={1}>{p.name}</Text>
    <Text style={c.trophyWeek}>{weekLabel(game,p.finishedWeek,{year:true})}{p.wearing?' · worn':''}</Text>
   </LinearGradient>
  </Pressable>)}</View>:null}
  {left.length?<View style={c.trophyGrid}>{left.map((p:any)=><Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.name}, ${Math.round(p.pct*100)} percent`} onPress={()=>{tapHaptic();go({name:'path',id:p.id});}} style={({pressed})=>[c.trophy,c.trophyEmpty,pressed&&{opacity:.85}]}>
   <View style={c.trophyInner}>
    <View style={[c.trophyDisc,{borderColor:'#dccbe5',borderStyle:'dashed'}]}><Text style={[c.trophyIcon,{opacity:.35}]}>{p.open?p.icon:'🔒'}</Text></View>
    <Text style={[c.trophyTitle,{color:V.chrome}]} numberOfLines={2}>{p.name}</Text>
    <Text style={[c.trophyWeek,{color:V.chrome}]}>{p.open?`${Math.round(p.pct*100)}% there`:'Locked'}</Text>
   </View>
  </Pressable>)}</View>:null}
 </View>;
}

// ---------- The list ----------
export function CareerPathsScreen({game,act,go,back}:P){
 const list=PT.pathList(game),focus=list.find((p:any)=>p.focus),closest=PT.closestPaths(game),title=PT.titleOf(game);
 const origin=PT.originById(game.paths?.origin),[picking,setPicking]=useState(false),[originStore,setOriginStore]=useState(false),[originStoreFrom,setOriginStoreFrom]=useState<string|undefined>();
 const finished=list.filter((p:any)=>p.finished).length,[showAll,setShowAll]=useState(false),others=focus?list.filter((p:any)=>!p.focus):list;
 return <ScrollView contentContainerStyle={c.page}>
  <View style={c.topRow}><BackArrow onPress={back}/><View style={{flex:1}}><Text style={c.pageTitle}>Challenges</Text><Text style={c.pageSub}>Seventeen ways a career can go. Goals tick themselves as you play.</Text></View></View>
  <View style={c.summary}>
   <View style={c.summaryCell}><Text style={c.summaryNum}>{finished}</Text><Text style={c.summaryLabel}>finished</Text></View>
   <View style={c.summaryRule}/>
   <View style={c.summaryCell}><Text style={c.summaryNum}>{list.reduce((t:number,p:any)=>t+p.done,0)}</Text><Text style={c.summaryLabel}>goals ticked</Text></View>
   <View style={c.summaryRule}/>
   <View style={[c.summaryCell,{flex:1.6}]}><Text style={c.summaryTitle} numberOfLines={1}>{title||'No title yet'}</Text><Text style={c.summaryLabel}>{title?'your title':'finish a challenge to earn one'}</Text></View>
  </View>
  {origin?<View style={c.origin}><Text style={c.originIcon}>{origin.icon}</Text><View style={{flex:1,gap:1}}><Text style={c.originKicker}>WHERE YOU CAME FROM</Text><Text style={c.originName}>{origin.name}{game.paths?.parent?` · child of ${game.paths.parent.name}`:''}</Text></View></View>
   :<Pressable accessibilityRole="button" onPress={()=>{tapHaptic();setPicking(true);}} style={({pressed})=>[c.origin,c.originAsk,pressed&&{opacity:.85}]}><Text style={c.originIcon}>🧭</Text><View style={{flex:1,gap:1}}><Text style={c.originKicker}>ONE CHOICE LEFT</Text><Text style={c.originName}>Where did you come from?</Text><Text style={c.caption}>Pick a backstory for a head start. A famous parent opens the Nepo baby challenge.</Text></View><Text style={c.chev}>›</Text></Pressable>}
  {focus?<FocusPanel game={game} go={go}/>:closest.length?<View style={c.hint}><Text style={c.hintText}>{closest.map((p:any)=>`${Math.round(p.pct*100)}% of the way to ${p.name}`).join(' · ')}. Open a challenge and make it your focus to see its next goals on your Star screen.</Text></View>:<View style={c.hint}><Text style={c.hintText}>Open a challenge and make it your focus. Its next goals will sit on your Star screen.</Text></View>}
  {focus?<Pressable accessibilityRole="button" accessibilityState={{expanded:showAll}} accessibilityLabel={showAll?'Hide the other challenges':`Change focus. Show ${plural(others.length,'other challenge')}`} onPress={()=>{tapHaptic('selection');setShowAll(!showAll);}} style={({pressed})=>[c.toggle,pressed&&{opacity:.7}]}><Text style={c.toggleText}>{showAll?'Hide other challenges':`Change focus · ${plural(others.length,'other challenge')}`}</Text><Text style={c.toggleChev}>{showAll?'▴':'▾'}</Text></Pressable>:null}
  {!focus||showAll?<View style={{gap:10}}>{others.map((p:any)=><PathCard key={p.id} p={p} onPress={()=>go({name:'path',id:p.id})}/>)}</View>:null}
  <Modal visible={picking} animationType="slide" onRequestClose={()=>{if(originStore){setOriginStore(false);void checkPremium();}else setPicking(false);}}>
   {originStore?<StoreScreen page="premium" onBack={()=>{setOriginStore(false);void checkPremium();}}/>
    :<OriginPicker name={game.player?.name} existing initial={originStoreFrom} onPremium={()=>{setOriginStoreFrom('famous-parent');setOriginStore(true);}} onBack={()=>setPicking(false)} onChoose={(id:string)=>{act(g=>PT.applyOrigin(g,id,null),`You came from somewhere: ${PT.originById(id).name}.`);setPicking(false);}}/>}
  </Modal>
 </ScrollView>;
}

function PathCard({p,onPress}:{p:any;onPress:()=>void}){
 const ch=p.chapters[p.current],L=p.look;
 return <Pressable accessibilityRole="button" accessibilityLabel={`${p.name}. ${p.done} of ${p.goals} goals`} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>[c.card,!p.open&&{opacity:.62},pressed&&{transform:[{scale:.985}]}]}>
  <LinearGradient colors={L.card} start={{x:0,y:0}} end={{x:1,y:1}} style={c.cardIconWrap}><Text style={c.cardIcon}>{p.open?p.icon:'🔒'}</Text></LinearGradient>
  <View style={{flex:1,gap:4}}>
   <View style={c.cardHead}><Text style={c.cardName} numberOfLines={1}>{p.name}</Text>
    {p.finished?<Badge text="FINISHED" bg={L.accent} fg={L.ink}/>:p.focus?<Badge text="FOCUS" bg="#553765" fg="#fff4d2"/>:p.origin?<Badge text="YOUR STORY" bg="#f3e6c2" fg="#6b4a12"/>:null}
   </View>
   <Text style={c.cardTag} numberOfLines={2}>{p.open?p.tagline:p.locked}</Text>
   {p.open?<>
    <Bar pct={p.pct} color={L.bg[0]}/>
    <Text style={c.cardMeta}>{p.finished?`Known as ${p.title}`:`${p.done} of ${p.goals} goals · Chapter ${p.current+1} of ${p.chapters.length}: ${ch.name}`}{p.scarCount?` · ${plural(p.scarCount,'scar')}`:''}</Text>
   </>:null}
  </View>
  <Text style={c.chev}>›</Text>
 </Pressable>;
}

/** The focus path's next goals: on the list and on the Star screen. */
const REALMS_HIDE_FOCUS=true;
export function FocusPanel({game,go,compact}:{game:any;go:(r:Route)=>void;compact?:boolean}){
 // Fantasy World: the challenge goals still check Popstar's music numbers, so the panel stays hidden until they're
 // rewritten against the Realms' deeds (the challenges keep their fantasy text).
 if(REALMS_HIDE_FOCUS)return null;
 const f=PT.focusNext(game,compact?2:3);if(!f)return null;
 const L=f.look;
 return <Pressable accessibilityRole="button" accessibilityLabel={`Focus: ${f.name}. Open the challenge`} onPress={()=>{tapHaptic();go({name:'path',id:f.id});}} style={({pressed})=>[c.focus,pressed&&{opacity:.92}]}>
  <LinearGradient colors={L.bg} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
  <View style={c.focusHead}>
   <Text style={c.focusIcon}>{f.icon}</Text>
   <View style={{flex:1}}><Text style={[c.focusKicker,{color:L.accent}]}>YOUR FOCUS · CHAPTER {f.current+1} OF {f.chapters.length}</Text><Text style={c.focusName}>{f.name}: {f.chapters[f.current].name}</Text></View>
   <Text style={[c.focusPct,{color:L.accent}]}>{Math.round(f.pct*100)}%</Text>
  </View>
  <Bar pct={f.pct} color={L.accent} track="rgba(255,255,255,.16)" height={6}/>
  {f.finished?<Text style={c.focusGoalHow}>Finished. You're known as {f.title}.</Text>:f.next.map((g:any)=><View key={g.id} style={c.focusGoal}>
   <View style={[c.focusDot,{borderColor:L.accent}]}/>
   <View style={{flex:1}}><Text style={c.focusGoalName}>{g.name}{g.of>1?<Text style={{color:L.accent}}>  {g.n}/{g.of}</Text>:null}</Text>{compact?null:<Text style={c.focusGoalHow}>{g.how}</Text>}</View>
  </View>)}
 </Pressable>;
}

// ---------- One path ----------
export function CareerPathScreen({game,act,back,id,setToast}:P&{id:string}){
 const p=PT.pathView(game,id);
 if(!p)return null;
 const L=p.look;
 return <ScrollView contentContainerStyle={[c.page,{gap:16}]}>
  <View style={c.hero}>
   <LinearGradient colors={L.bg} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
   <View style={c.heroTop}><BackArrow onPress={back} color="#fff"/><View style={{flex:1}}/>{p.finished?<Badge text={`KNOWN AS ${p.title.toUpperCase()}`} bg={L.accent} fg={L.ink}/>:null}</View>
   <Text style={c.heroIcon}>{p.open?p.icon:'🔒'}</Text>
   <Text style={c.heroName}>{p.name}</Text>
   <Text style={[c.heroTag,{color:L.accent}]}>{p.tagline}</Text>
   <Text style={c.heroStory}>{p.story}</Text>
   <View style={c.heroStats}>
    <View style={c.heroStat}><Text style={c.heroStatNum}>{p.done}/{p.goals}</Text><Text style={c.heroStatLabel}>goals</Text></View>
    <View style={c.heroStat}><Text style={c.heroStatNum}>{p.chapters.filter((x:any)=>x.finished).length}/{p.chapters.length}</Text><Text style={c.heroStatLabel}>chapters</Text></View>
    <View style={c.heroStat}><Text style={c.heroStatNum}>{STAT_ICON[p.stat]}</Text><Text style={c.heroStatLabel}>{STAT_NAME[p.stat]}</Text></View>
   </View>
   <Bar pct={p.pct} color={L.accent} track="rgba(255,255,255,.16)" height={7}/>
  </View>
  {!p.open?<View style={c.locked}><Text style={c.lockedText}>{p.locked}</Text></View>:<View style={c.actions}>
   <Pressable accessibilityRole="button" accessibilityState={{selected:p.focus}} onPress={()=>{tapHaptic('selection');act(g=>PT.setFocus(g,p.focus?null:p.id),p.focus?`${p.name} is no longer your focus.`:`${p.name} is your focus. Its next goals are on your Star screen.`);}} style={({pressed})=>[c.action,p.focus&&{backgroundColor:V.moon,borderColor:V.moon},pressed&&{opacity:.85}]}>
    <Text style={[c.actionText,p.focus&&{color:'#fff4d2'}]}>{p.focus?'★ Your focus':'☆ Make this my focus'}</Text>
   </Pressable>
   {p.finished?<Pressable accessibilityRole="button" accessibilityState={{selected:p.wearing}} onPress={()=>{tapHaptic('selection');act(g=>PT.wearTitle(g,p.wearing?null:p.id),p.wearing?'Title taken off.':`You're known as ${p.title}.`);}} style={({pressed})=>[c.action,p.wearing&&{backgroundColor:L.accent,borderColor:L.accent},pressed&&{opacity:.85}]}>
    <Text style={[c.actionText,p.wearing&&{color:L.ink}]}>{p.wearing?`Wearing “${p.title}”`:`Wear “${p.title}”`}</Text>
   </Pressable>:null}
  </View>}
  <View style={{gap:0}}>{p.chapters.map((ch:any,i:number)=><Chapter key={ch.id} game={game} ch={ch} i={i} last={i===p.chapters.length-1} current={i===p.current&&!p.finished} look={L} open={p.open} title={p.title}/>)}</View>
  {p.scars.length?<View style={c.scars}>
   <Text style={c.scarsTitle}>Scars</Text>
   <Text style={c.caption}>The bad moves from this story. You never need them; they're marked here when they happen to you.</Text>
   {p.scars.map((x:any)=><View key={x.id} style={[c.scar,!x.got&&{opacity:.5}]}>
    <Text style={c.scarIcon}>{x.got?'🩹':'·'}</Text>
    <View style={{flex:1}}><Text style={c.scarName}>{x.name}</Text><Text style={c.scarLine}>{x.line}</Text></View>
   </View>)}
  </View>:null}
 </ScrollView>;
}

function Chapter({game,ch,i,last,current,look,open,title}:{game:any;ch:any;i:number;last:boolean;current:boolean;look:any;open:boolean;title:string}){
 const dot=ch.finished?look.bg[0]:current?'#fff':'#e9deef';
 return <View style={c.chapter}>
  <View style={c.rail}>
   <View style={[c.railDot,{backgroundColor:dot,borderColor:ch.finished||current?look.bg[0]:'#d8c8e2'}]}><Text style={[c.railNum,{color:ch.finished?'#fff':current?look.bg[0]:'#a993b6'}]}>{ch.finished?'✓':i+1}</Text></View>
   {last?null:<View style={[c.railLine,{backgroundColor:ch.finished?look.bg[0]:'#e3d6ea'}]}/>}
  </View>
  <View style={[c.chapterBody,current&&{borderColor:look.bg[0],borderWidth:1.5}]}>
   <View style={c.chapterHead}><Text style={c.chapterName}>{ch.name}</Text><Text style={c.chapterCount}>{ch.doneCount}/{ch.goals.length}</Text></View>
   <Text style={c.chapterLine}>{ch.line}</Text>
   <View style={{gap:8,marginTop:4}}>{ch.goals.map((g:any)=><View key={g.id} style={c.goal}>
    <View style={[c.check,g.done&&{backgroundColor:look.bg[0],borderColor:look.bg[0]}]}>{g.done?<Text style={c.checkMark}>✓</Text>:null}</View>
    <View style={{flex:1,gap:1}}>
     <Text style={[c.goalName,g.done&&{color:'#7b6788'}]}>{g.name}{!g.done&&g.of>1?<Text style={{color:look.bg[0]}}>  {g.n}/{g.of}</Text>:null}</Text>
     <Text style={c.goalHow}>{g.done&&g.week!=null?`Ticked ${weekLabel(game,g.week,{year:true})}.`:g.how}</Text>
    </View>
   </View>)}</View>
   {open?<Text style={[c.reward,ch.finished&&{color:'#3f8a5c'}]}>{ch.finished?'Reward collected: ':'Finish this chapter: '}{rewardText(ch.reward)}{last?` · and you're known as ${title}`:''}</Text>:null}
  </View>
 </View>;
}

// ---------- Chapter and path moments ----------
/** A finished chapter is a card; a finished path takes the whole screen. */
export function PathMoment({game,moment,onClose}:{game:any;moment:any;onClose:()=>void}){
 // The path as this save reads it: its text names the city's own places.
 const path=PT.pathView(game,moment.path);if(!path)return null;
 return moment.kind==='path'?<PathFinished path={path} moment={moment} onClose={onClose}/>:<ChapterDone path={path} moment={moment} onClose={onClose}/>;
}
function ChapterDone({path,moment,onClose}:{path:any;moment:any;onClose:()=>void}){
 const rise=useRef(new Animated.Value(0)).current,L=path.look,ch=path.chapters[moment.index],next=path.chapters[moment.index+1];
 useEffect(()=>{Animated.spring(rise,{toValue:1,friction:7,useNativeDriver:true}).start();sound('menu-open');celebrateHaptic();},[]);
 return <Modal visible transparent animationType="fade" onRequestClose={()=>{tapHaptic();onClose();}}>
  <View style={c.shade}>
   <Animated.View style={[c.momentCard,{opacity:rise,transform:[{translateY:rise.interpolate({inputRange:[0,1],outputRange:[30,0]})}]}]}>
    <LinearGradient colors={L.bg} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
    <Text style={[c.momentKicker,{color:L.accent}]}>CHAPTER {moment.index+1} OF {path.chapters.length} COMPLETE</Text>
    <Text style={c.momentIcon}>{path.icon}</Text>
    <Text style={c.momentPath}>{path.name}</Text>
    <Text style={c.momentChapter}>{ch.name}</Text>
    <Text style={c.momentLine}>{ch.line}</Text>
    <View style={c.momentReward}><Text style={[c.momentRewardText,{color:L.accent}]}>{rewardText(moment)}</Text></View>
    {next?<Text style={c.momentNext}>Next: {next.name}. {next.line}</Text>:null}
    <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();onClose();}} style={({pressed})=>[c.momentButton,{backgroundColor:L.accent},pressed&&{transform:[{scale:.97}]}]}><Text style={[c.momentButtonText,{color:L.ink}]}>Continue</Text></Pressable>
   </Animated.View>
  </View>
 </Modal>;
}
function PathFinished({path,moment,onClose}:{path:any;moment:any;onClose:()=>void}){
 const L=path.look,{height:H}=useWindowDimensions(),reduced=useReducedMotion();
 const shade=useRef(new Animated.Value(0)).current,badge=useRef(new Animated.Value(0)).current,words=useRef(new Animated.Value(0)).current,button=useRef(new Animated.Value(0)).current;
 const [burst,setBurst]=useState(0),opened=useRef(Date.now());
 useEffect(()=>{
  Animated.parallel([
   Animated.timing(shade,{toValue:1,duration:240,useNativeDriver:true}),
   Animated.spring(badge,{toValue:1,delay:220,friction:5,tension:70,useNativeDriver:true}),
   Animated.timing(words,{toValue:1,delay:620,duration:420,easing:Easing.out(Easing.quad),useNativeDriver:true}),
   Animated.timing(button,{toValue:1,delay:1200,duration:300,useNativeDriver:true}),
  ]).start();
  sound('menu-open');const t=setTimeout(()=>{celebrateHaptic();setBurst(1);},280);return()=>clearTimeout(t);
 },[]);
 const close=()=>{if(Date.now()-opened.current<1000)return;tapHaptic();Animated.timing(shade,{toValue:0,duration:180,useNativeDriver:true}).start(()=>onClose());};
 return <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={close}>
  <Animated.View style={[StyleSheet.absoluteFill,{opacity:shade}]}>
   <LinearGradient colors={L.bg} style={StyleSheet.absoluteFill}/>
   <View style={[c.finishWrap,{paddingTop:Math.max(70,H*.1)}]}>
    <View style={[c.finishKicker,{borderColor:L.accent}]}><Text style={[c.finishKickerText,{color:L.accent}]}>CHALLENGE COMPLETE</Text></View>
    <Animated.View style={{transform:[{scale:badge}]}}>
     <LinearGradient colors={[L.card[0],L.card[1],L.accent]} start={{x:.2,y:0}} end={{x:.8,y:1}} style={[c.finishBadge,{shadowColor:L.accent}]}><Text style={c.finishBadgeIcon}>{path.icon}</Text></LinearGradient>
    </Animated.View>
    <Animated.View style={{alignItems:'center',gap:6,opacity:words,transform:[{translateY:words.interpolate({inputRange:[0,1],outputRange:[16,0]})}]}}>
     <Text style={c.finishPath}>You lived the {path.name.toLowerCase()} story</Text>
     <Text style={c.finishKnown}>You're known as</Text>
     <Text style={[c.finishTitle,{color:L.accent,textShadowColor:L.accent}]}>{path.title}</Text>
     <Text style={c.finishStory}>{path.story}</Text>
     <View style={c.finishReward}><Text style={c.finishRewardText}>Last chapter: {rewardText(moment)}</Text><Text style={c.finishRewardSub}>Your title shows on your Star screen. Change it on any finished challenge.</Text></View>
    </Animated.View>
   </View>
   <Confetti fire={burst} origin={{x:.5,y:.28}} count={reduced?0:100} duration={2800}/>
   <Animated.View style={[c.finishFooter,{bottom:Math.max(40,H*.06),opacity:button}]}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Known as ${path.title}. Continue`} onPress={close} style={({pressed})=>[c.finishButton,{backgroundColor:L.accent},pressed&&{transform:[{scale:.97}]}]}><Text style={[c.finishButtonText,{color:L.ink}]}>Continue</Text></Pressable>
   </Animated.View>
  </Animated.View>
 </Modal>;
}

const c=StyleSheet.create({
 page:{padding:14,paddingBottom:36,gap:14},
 topRow:{flexDirection:'row',alignItems:'center',gap:8},
 pageTitle:{fontSize:26,fontFamily:F.heavy,color:V.moon},
 pageSub:{fontSize:13,lineHeight:18,fontFamily:F.semi,color:V.chrome},
 caption:{fontSize:12.5,lineHeight:17,fontFamily:F.semi,color:V.chrome},
 summary:{flexDirection:'row',alignItems:'center',padding:12,borderRadius:18,backgroundColor:'#fff',borderWidth:1,borderColor:V.velvet},
 summaryCell:{flex:1,alignItems:'center',gap:1},summaryRule:{width:1,alignSelf:'stretch',backgroundColor:V.velvet},
 summaryNum:{fontSize:22,fontFamily:F.heavy,color:V.moon},summaryTitle:{fontSize:16,fontFamily:F.heavy,color:V.moon},
 summaryLabel:{fontSize:11,fontFamily:F.caps,color:V.chrome},
 origin:{flexDirection:'row',alignItems:'center',gap:10,padding:12,borderRadius:16,backgroundColor:'#fbf6ec',borderWidth:1,borderColor:'#eadcc0'},
 originAsk:{backgroundColor:'#fff8e8',borderColor:'#e9c97a',borderWidth:1.5},
 originIcon:{fontSize:26},originKicker:{fontSize:10.5,fontFamily:F.heavy,letterSpacing:1.2,color:'#9a7a3a'},
 originName:{fontSize:15,fontFamily:F.heavy,color:'#4a3412'},
 toggle:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,alignSelf:'center',paddingVertical:8,paddingHorizontal:14,borderRadius:14,borderWidth:1,borderColor:'#e2d0ec',backgroundColor:'#fff'},
 toggleText:{fontSize:13,fontFamily:F.caps,color:V.chrome},toggleChev:{fontSize:12,fontFamily:F.heavy,color:'#9a80aa'},
 hint:{padding:12,borderRadius:14,backgroundColor:'#f7effa'},hintText:{fontSize:13,lineHeight:18,fontFamily:F.semi,color:V.chrome},
 card:{flexDirection:'row',alignItems:'center',gap:12,padding:12,borderRadius:20,backgroundColor:'#fff',borderWidth:1,borderColor:V.velvet},
 cardIconWrap:{width:54,height:54,borderRadius:16,alignItems:'center',justifyContent:'center'},cardIcon:{fontSize:28},
 cardHead:{flexDirection:'row',alignItems:'center',gap:6},cardName:{flexShrink:1,fontSize:16.5,fontFamily:F.heavy,color:V.moon},
 cardTag:{fontSize:12.5,lineHeight:17,fontFamily:F.semi,color:V.chrome},cardMeta:{fontSize:11.5,fontFamily:F.caps,color:V.chrome},
 chev:{fontSize:26,fontWeight:'300',color:'#b9a2c6'},
 badge:{paddingHorizontal:7,paddingVertical:3,borderRadius:7},badgeText:{fontSize:9.5,fontFamily:F.heavy,letterSpacing:.8},
 focus:{borderRadius:20,overflow:'hidden',padding:14,gap:10},
 focusHead:{flexDirection:'row',alignItems:'center',gap:10},focusIcon:{fontSize:30},
 focusKicker:{fontSize:10.5,fontFamily:F.heavy,letterSpacing:1.2},focusName:{fontSize:16.5,fontFamily:F.heavy,color:'#fff'},
 focusPct:{fontSize:20,fontFamily:F.heavy},
 focusGoal:{flexDirection:'row',gap:10,alignItems:'flex-start'},focusDot:{width:14,height:14,borderRadius:7,borderWidth:2,marginTop:2},
 focusGoalName:{fontSize:14,fontFamily:F.caps,color:'#fff'},focusGoalHow:{fontSize:12.5,lineHeight:17,fontFamily:F.semi,color:'rgba(255,255,255,.75)'},
 hero:{borderRadius:24,overflow:'hidden',padding:16,gap:6},
 heroTop:{flexDirection:'row',alignItems:'center',marginBottom:2},
 heroIcon:{fontSize:46,lineHeight:54},heroName:{fontSize:28,lineHeight:32,fontFamily:F.heavy,color:'#fff'},
 heroTag:{fontSize:14.5,lineHeight:19,fontFamily:F.caps},heroStory:{fontSize:13.5,lineHeight:19,fontFamily:F.semi,color:'rgba(255,255,255,.82)'},
 heroStats:{flexDirection:'row',gap:8,marginTop:6,marginBottom:4},
 heroStat:{flex:1,paddingVertical:8,borderRadius:12,backgroundColor:'rgba(255,255,255,.1)',alignItems:'center'},
 heroStatNum:{fontSize:17,fontFamily:F.heavy,color:'#fff'},heroStatLabel:{fontSize:10.5,fontFamily:F.caps,color:'rgba(255,255,255,.7)'},
 locked:{padding:12,borderRadius:14,backgroundColor:'#f4eef6',borderWidth:1,borderColor:'#e2d4ea'},lockedText:{fontSize:13.5,fontFamily:F.caps,color:V.chrome},
 actions:{flexDirection:'row',flexWrap:'wrap',gap:8},
 action:{flexGrow:1,paddingVertical:11,paddingHorizontal:12,borderRadius:14,borderWidth:1.5,borderColor:'#d9c4e4',backgroundColor:'#fff',alignItems:'center'},
 actionText:{fontSize:14,fontFamily:F.heavy,color:V.moon},
 chapter:{flexDirection:'row',gap:10},
 rail:{width:30,alignItems:'center'},railDot:{width:30,height:30,borderRadius:15,borderWidth:2,alignItems:'center',justifyContent:'center'},
 railNum:{fontSize:13,fontFamily:F.heavy},railLine:{flex:1,width:3,borderRadius:2,marginVertical:3},
 chapterBody:{flex:1,marginBottom:12,padding:12,borderRadius:18,backgroundColor:'#fff',borderWidth:1,borderColor:V.velvet,gap:3},
 chapterHead:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between'},
 chapterName:{fontSize:17,fontFamily:F.heavy,color:V.moon},chapterCount:{fontSize:12,fontFamily:F.heavy,color:V.chrome},
 chapterLine:{fontSize:13,lineHeight:18,fontFamily:F.semi,fontStyle:'italic',color:V.chrome},
 goal:{flexDirection:'row',gap:10,alignItems:'flex-start'},
 check:{width:22,height:22,borderRadius:11,borderWidth:2,borderColor:'#d4c0df',alignItems:'center',justifyContent:'center',marginTop:1},
 checkMark:{fontSize:12,fontFamily:F.heavy,color:'#fff'},
 goalName:{fontSize:14.5,fontFamily:F.caps,color:V.moon},goalHow:{fontSize:12.5,lineHeight:17,fontFamily:F.semi,color:V.chrome},
 reward:{marginTop:8,fontSize:12,fontFamily:F.caps,color:'#9a7a3a'},
 scars:{padding:14,borderRadius:20,backgroundColor:'#f6f2f4',borderWidth:1,borderColor:'#e6dbe0',gap:8},
 scarsTitle:{fontSize:17,fontFamily:F.heavy,color:V.moon},
 scar:{flexDirection:'row',gap:10,alignItems:'flex-start'},scarIcon:{width:22,textAlign:'center',fontSize:16},
 scarName:{fontSize:14,fontFamily:F.caps,color:V.moon},scarLine:{fontSize:12.5,lineHeight:17,fontFamily:F.semi,color:'#7d6873'},
 shade:{flex:1,backgroundColor:'rgba(12,6,24,.62)',alignItems:'center',justifyContent:'center',padding:24},
 momentCard:{width:'100%',maxWidth:390,borderRadius:26,overflow:'hidden',padding:22,gap:8,alignItems:'center'},
 momentKicker:{fontSize:11,fontFamily:F.heavy,letterSpacing:2},momentIcon:{fontSize:52,lineHeight:60},
 momentPath:{fontSize:14,fontFamily:F.caps,color:'rgba(255,255,255,.75)'},momentChapter:{fontSize:28,fontFamily:F.heavy,color:'#fff',textAlign:'center'},
 momentLine:{fontSize:14,lineHeight:20,fontFamily:F.semi,fontStyle:'italic',color:'rgba(255,255,255,.82)',textAlign:'center'},
 momentReward:{marginTop:4,paddingHorizontal:14,paddingVertical:8,borderRadius:14,backgroundColor:'rgba(255,255,255,.1)'},
 momentRewardText:{fontSize:15,fontFamily:F.heavy},
 momentNext:{fontSize:13,lineHeight:18,fontFamily:F.semi,color:'rgba(255,255,255,.7)',textAlign:'center'},
 momentButton:{marginTop:8,alignSelf:'stretch',borderRadius:18,paddingVertical:13,alignItems:'center'},momentButtonText:{fontSize:17,fontFamily:F.heavy},
 finishWrap:{flex:1,alignItems:'center',gap:18,paddingHorizontal:26},
 finishKicker:{borderWidth:2,borderRadius:16,paddingHorizontal:14,paddingVertical:5,backgroundColor:'rgba(0,0,0,.25)'},
 finishKickerText:{fontSize:12,fontFamily:F.heavy,letterSpacing:3},
 finishBadge:{width:150,height:150,borderRadius:75,alignItems:'center',justifyContent:'center',borderWidth:4,borderColor:'rgba(255,255,255,.85)',shadowOpacity:.9,shadowRadius:28,shadowOffset:{width:0,height:0},elevation:14},
 finishBadgeIcon:{fontSize:72,lineHeight:84},
 finishPath:{fontSize:15,fontFamily:F.caps,color:'rgba(255,255,255,.78)',textAlign:'center'},
 finishKnown:{fontSize:20,fontFamily:F.caps,color:'#fff',textAlign:'center'},
 finishTitle:{fontSize:44,lineHeight:50,fontFamily:F.heavy,textAlign:'center',textShadowRadius:18,textShadowOffset:{width:0,height:0}},
 finishStory:{fontSize:14,lineHeight:20,fontFamily:F.semi,color:'rgba(255,255,255,.8)',textAlign:'center',maxWidth:420},
 finishReward:{marginTop:6,padding:12,borderRadius:16,backgroundColor:'rgba(255,255,255,.08)',borderWidth:1,borderColor:'rgba(255,255,255,.16)',alignItems:'center',gap:3,maxWidth:420},
 finishRewardText:{fontSize:15,fontFamily:F.heavy,color:'#fff'},finishRewardSub:{fontSize:12.5,fontFamily:F.semi,color:'rgba(255,255,255,.7)',textAlign:'center'},
 finishFooter:{position:'absolute',left:24,right:24,alignItems:'center'},
 finishButton:{alignSelf:'stretch',maxWidth:420,width:'100%',borderRadius:22,paddingVertical:15,alignItems:'center',borderWidth:2,borderColor:'rgba(255,255,255,.75)'},
 finishButtonText:{fontSize:19,fontFamily:F.heavy},
 trophyHead:{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:18,backgroundColor:'#fffaf0',borderWidth:1,borderColor:'#e2c27f'},
 trophyHeadNum:{flexShrink:0,fontSize:30,fontFamily:F.heavy,color:'#7a5320'},trophyHeadOf:{fontSize:16,fontFamily:F.caps,color:'#b59a6a'},
 trophyGrid:{flexDirection:'row',flexWrap:'wrap',gap:10},
 trophy:{width:'31%',flexGrow:1,minWidth:100,maxWidth:180,borderRadius:18,overflow:'hidden'},
 trophyEmpty:{backgroundColor:V.velvet,borderWidth:1,borderColor:'#eadcf1'},
 trophyInner:{padding:12,alignItems:'center',gap:5,minHeight:150},
 trophyDisc:{width:62,height:62,borderRadius:31,borderWidth:2.5,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(255,255,255,.08)'},
 trophyIcon:{fontSize:30},
 trophyTitle:{fontSize:13.5,lineHeight:17,fontFamily:F.heavy,textAlign:'center'},
 trophyPath:{fontSize:11,fontFamily:F.semi,color:'rgba(255,255,255,.75)',textAlign:'center'},
 trophyWeek:{fontSize:10,fontFamily:F.caps,color:'rgba(255,255,255,.6)',textAlign:'center'},
});
