import {useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Modal,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Text from '../CampaignText';
import {celebrateHaptic,tapHaptic} from '../haptics';
import {Confetti,useReducedMotion} from './charts/fx';
import * as Star from '../../strategy/classic-star.js';
import {usd} from './ui';
import {useHoldMoments} from './moment-gate';
import {F,V} from './vice/theme';

const ST:any=Star;
const STATS:Record<string,{name:string;icon:string;color:string}>={fame:{name:'Renown',icon:'📜',color:'#B5532A'},celebrity:{name:'Patronage',icon:'👑',color:'#A87A1C'},starQuality:{name:'Gracefulness',icon:'⚔️',color:'#2D4F94'}};
const native=false;
/** Where an XP total sits: its level and how far through that level (0–1). */
function progressAt(xp:number){
 const level=ST.levelFor(xp),top=level>=ST.STAR.maxLevel,from=ST.xpForLevel(level),to=top?from:ST.xpForLevel(level+1);
 return {level,progress:top?1:(xp-from)/(to-from),need:top?0:to-xp};
}

/** One stat's bar filling from where it was to where it is now, rolling over at each level reached. */
function StatGain({stat,before,gain,delay,onLevel}:{stat:string;before:number;gain:number;delay:number;onLevel:(level:number)=>void}){
 const after=before+gain,a=progressAt(before),b=progressAt(after),info=STATS[stat];
 const fill=useRef(new Animated.Value(a.progress)).current,pop=useRef(new Animated.Value(0)).current;
 const [shownLevel,setShownLevel]=useState(a.level),[count,setCount]=useState(0);
 useEffect(()=>{
  const steps:Animated.CompositeAnimation[]=[];
  for(let l=a.level;l<b.level;l++){steps.push(Animated.timing(fill,{toValue:1,duration:520,easing:Easing.out(Easing.quad),useNativeDriver:native}));steps.push(Animated.timing(fill,{toValue:0,duration:0,useNativeDriver:native}));}
  steps.push(Animated.timing(fill,{toValue:b.progress,duration:700,easing:Easing.out(Easing.cubic),useNativeDriver:native}));
  let level=a.level;const id=fill.addListener(({value})=>{if(value===0&&level<b.level){level++;setShownLevel(level);onLevel(level);Animated.sequence([Animated.timing(pop,{toValue:1,duration:160,useNativeDriver:native}),Animated.timing(pop,{toValue:0,duration:260,useNativeDriver:native})]).start();}});
  const t0=Date.now()+delay;let frame=0;const tick=()=>{const k=Math.min(1,Math.max(0,(Date.now()-t0)/900));setCount(Math.round(gain*k));if(k<1)frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);
  const anim=Animated.sequence([Animated.delay(delay),...steps]);anim.start();
  return()=>{anim.stop();fill.removeListener(id);cancelAnimationFrame(frame);};
 },[]);
 return <View style={r.stat}>
  <View style={r.statHead}>
   <Text style={r.statName}>{info.icon} {info.name}</Text>
   <Animated.View style={[r.level,{backgroundColor:info.color,transform:[{scale:pop.interpolate({inputRange:[0,1],outputRange:[1,1.35]})}]}]}><Text style={r.levelText}>Lv {shownLevel}</Text></Animated.View>
   <Text style={[r.plus,{color:info.color}]}>+{count} XP</Text>
  </View>
  <View style={r.track}><Animated.View style={[r.fill,{backgroundColor:info.color,width:fill.interpolate({inputRange:[0,1],outputRange:['0%','100%']})}]}><View style={r.shine}/></Animated.View></View>
  <Text style={r.caption}>{b.need?`${b.need} XP to level ${b.level+1}`:'Top level'}</Text>
 </View>;
}

/** The rewards from an action: animated bars for each stat that grew, money and energy, then a level-up badge. */
export function RewardPanel({game,gains,cash=0,energy=0,levelUps,onDone}:{game:any;gains:Record<string,number>;cash?:number;energy?:number;levelUps?:Record<string,number>;onDone?:()=>void}){
 const entries=Object.entries(gains).filter(([,v])=>v>0);
 const before=useMemo(()=>Object.fromEntries(entries.map(([k,v])=>[k,Math.max(0,(game.star.xp[k]||0)-v)])),[]);
 const [badge,setBadge]=useState<{stat:string;level:number}|null>(null);
 const ups=Object.keys(levelUps||{}).length;
 const rise=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.spring(rise,{toValue:1,useNativeDriver:native,friction:7}).start();},[]);
 return <>
  <Animated.View style={[r.panel,{opacity:rise,transform:[{translateY:rise.interpolate({inputRange:[0,1],outputRange:[30,0]})}]}]}>
   <Text style={r.title}>{ups?'⭐ Your renown grows!':'Well done'}</Text>
   {entries.map(([k,v],i)=><StatGain key={k} stat={k} before={before[k]} gain={v} delay={250+i*350} onLevel={level=>setTimeout(()=>setBadge({stat:k,level}),350)}/>)}
   {cash||energy?<View style={r.chips}>
    {cash?<View style={[r.chip,{backgroundColor:cash>0?'#F1E4BE':'#F3DCD3'}]}><Text style={[r.chipText,{color:cash>0?V.amberDeep:V.pink}]}>{cash>0?'+':'−'}{usd(Math.abs(cash))}</Text></View>:null}
    {energy?<View style={[r.chip,{backgroundColor:V.well}]}><Text style={[r.chipText,{color:V.accentDeep}]}>⚡ −{energy}</Text></View>:null}
   </View>:null}
  </Animated.View>
  {badge?<LevelBadge stat={badge.stat} level={badge.level} onClose={()=>{setBadge(null);onDone?.();}}/>:null}
 </>;
}

/** The full-screen moment when a stat reaches a new level: light rays, a slammed title, the medallion and confetti. */
export function LevelBadge({stat,level,onClose}:{stat:string;level:number;onClose:()=>void}){
 const info=STATS[stat]||STATS.fame,{width:W,height:H}=useWindowDimensions(),reduced=useReducedMotion();
 const wordAt=(l:number)=>ST.gradeWord(stat,l);
 useHoldMoments(true);
 const word=wordAt(level),newTier=!!word&&level>1&&word!==wordAt(level-1);
 const shade=useRef(new Animated.Value(0)).current,medal=useRef(new Animated.Value(0)).current,title=useRef(new Animated.Value(0)).current;
 const wave=useRef(new Animated.Value(0)).current,spin=useRef(new Animated.Value(0)).current,glow=useRef(new Animated.Value(0)).current,details=useRef(new Animated.Value(0)).current,hint=useRef(new Animated.Value(0)).current;
 const [burst,setBurst]=useState(0),opened=useRef(Date.now()),closing=useRef(false);
 useEffect(()=>{
  const nd=true,loops=[
   Animated.loop(Animated.timing(spin,{toValue:1,duration:16000,easing:Easing.linear,useNativeDriver:nd})),
   Animated.loop(Animated.sequence([Animated.timing(glow,{toValue:1,duration:850,easing:Easing.inOut(Easing.quad),useNativeDriver:nd}),Animated.timing(glow,{toValue:0,duration:850,easing:Easing.inOut(Easing.quad),useNativeDriver:nd})])),
  ];
  const intro=Animated.parallel([
   Animated.timing(shade,{toValue:1,duration:180,useNativeDriver:nd}),
   Animated.spring(medal,{toValue:1,delay:60,friction:5,tension:80,useNativeDriver:nd}),
   Animated.timing(wave,{toValue:1,delay:200,duration:750,easing:Easing.out(Easing.cubic),useNativeDriver:nd}),
   Animated.spring(title,{toValue:1,delay:220,friction:6,tension:140,useNativeDriver:nd}),
   Animated.timing(details,{toValue:1,delay:480,duration:280,easing:Easing.out(Easing.quad),useNativeDriver:nd}),
   Animated.timing(hint,{toValue:1,delay:850,duration:300,useNativeDriver:nd}),
  ]);
  intro.start();if(!reduced)loops.forEach(l=>l.start());
  const t=setTimeout(()=>{celebrateHaptic();setBurst(1);},230);
  return()=>{intro.stop();loops.forEach(l=>l.stop());clearTimeout(t);};
 },[reduced]);
 // Ignore a stray tap that arrives with the badge, then fade out quickly.
 const close=()=>{
  if(closing.current||Date.now()-opened.current<450)return;
  closing.current=true;tapHaptic();
  Animated.timing(shade,{toValue:0,duration:160,useNativeDriver:true}).start(()=>onClose());
 };
 const R=Math.hypot(W,H)*.62,RAYS=14;
 return <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={close}>
  <Animated.View style={[StyleSheet.absoluteFill,{opacity:shade}]}>
   <Pressable accessibilityRole="button" accessibilityLabel={`Level up. ${info.name} level ${level}. Tap to continue`} onPress={close} style={r.stage}>
    <View pointerEvents="none" style={[StyleSheet.absoluteFill,r.center]}>
     {/* Light rays turning slowly behind everything. */}
     <Animated.View style={{position:'absolute',width:R*2,height:R*2,transform:[{rotate:spin.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']})}]}}>
      {Array.from({length:RAYS},(_,i)=><View key={i} style={[StyleSheet.absoluteFill,{alignItems:'center',transform:[{rotate:`${i*360/RAYS}deg`}]}]}>
       <LinearGradient colors={[info.color+'00',info.color+(i%2?'38':'60'),'#ffffff'+(i%2?'20':'38')]} style={{width:i%2?26:46,height:R,borderTopLeftRadius:30,borderTopRightRadius:30}}/>
      </View>)}
     </Animated.View>
     <Animated.View style={[r.orb,{backgroundColor:info.color,opacity:glow.interpolate({inputRange:[0,1],outputRange:[.28,.5]}),transform:[{scale:glow.interpolate({inputRange:[0,1],outputRange:[.92,1.08]})}]}]}/>
     <Animated.View style={[r.wave,{borderColor:info.color,opacity:wave.interpolate({inputRange:[0,.15,1],outputRange:[0,.95,0]}),transform:[{scale:wave.interpolate({inputRange:[0,1],outputRange:[.4,3.2]})}]}]}/>
     <Animated.View style={[r.wave,{borderColor:'#ffe6a3',borderWidth:3,opacity:wave.interpolate({inputRange:[0,.25,1],outputRange:[0,.7,0]}),transform:[{scale:wave.interpolate({inputRange:[0,1],outputRange:[.3,2.2]})}]}]}/>
    </View>
    <View pointerEvents="none" style={r.content}>
     <Animated.View style={{opacity:title,transform:[{scale:title.interpolate({inputRange:[0,1],outputRange:[2.4,1]})},{translateY:title.interpolate({inputRange:[0,1],outputRange:[-20,0]})}]}}>
      <Text style={r.bigTitle}>LEVEL UP!</Text>
     </Animated.View>
     <Animated.View style={{transform:[{scale:medal},{rotate:medal.interpolate({inputRange:[0,1],outputRange:['-200deg','0deg']})}]}}>
      <LinearGradient colors={['#fff4c9','#ffd36b','#e09a2c']} start={{x:.2,y:0}} end={{x:.8,y:1}} style={[r.medal,{borderColor:info.color}]}>
       <View style={r.medalInner}><Text style={r.medalIcon}>{info.icon}</Text></View>
      </LinearGradient>
      <Sparkles color={info.color} reduced={reduced}/>
     </Animated.View>
     <Animated.View style={[r.center,{gap:10,opacity:details,transform:[{translateY:details.interpolate({inputRange:[0,1],outputRange:[18,0]})}]}]}>
      <View style={r.levelRow}>
       <Text style={r.levelOld}>Lv {Math.max(1,level-1)}</Text>
       <Text style={r.levelArrow}>›</Text>
       <View style={[r.levelPill,{backgroundColor:info.color}]}><Text style={r.levelPillText}>Lv {level}</Text></View>
      </View>
      <Text style={r.statLine}>{info.name}</Text>
      {word?<View style={[r.ribbon,newTier&&r.ribbonNew]}>{newTier?<Text style={r.ribbonKicker}>NEW TIER</Text>:null}<Text style={[r.ribbonWord,newTier&&{color:V.ink}]}>{word}</Text></View>:null}
     </Animated.View>
    </View>
    <Confetti fire={burst} origin={{x:.5,y:.42}} count={reduced?0:80} duration={2400}/>
    <Animated.Text style={[r.tapHint,{bottom:Math.max(48,H*.08),opacity:hint}]}>Tap anywhere to continue</Animated.Text>
   </Pressable>
  </Animated.View>
 </Modal>;
}

/** Little stars twinkling round the medallion. */
function Sparkles({color,reduced}:{color:string;reduced:boolean}){
 const spots=useMemo(()=>Array.from({length:8},(_,i)=>{const a=i/8*Math.PI*2+.3,d=92+(i%3)*14;return {x:Math.cos(a)*d,y:Math.sin(a)*d,size:i%2?16:24,t:new Animated.Value(0),delay:i*110};}),[]);
 useEffect(()=>{if(reduced)return;const a=Animated.loop(Animated.stagger(110,spots.map(p=>Animated.sequence([Animated.timing(p.t,{toValue:1,duration:320,useNativeDriver:true}),Animated.timing(p.t,{toValue:0,duration:420,useNativeDriver:true})]))));a.start();return()=>a.stop();},[reduced]);
 return <View pointerEvents="none" style={r.sparkles}>{spots.map((p,i)=><Animated.Text key={i} style={{position:'absolute',left:p.x-p.size/2,top:p.y-p.size/2,fontSize:p.size,lineHeight:p.size*1.1,color:i%3?'#F6E3C4':color,opacity:reduced?.8:p.t,transform:[{scale:reduced?1:p.t.interpolate({inputRange:[0,1],outputRange:[.3,1.2]})}]}}>✦</Animated.Text>)}</View>;
}

const r=StyleSheet.create({
 panel:{backgroundColor:V.velvet,borderRadius:18,padding:16,gap:12,borderWidth:2,borderColor:'#C9A14A',shadowColor:'#000',shadowOpacity:.3,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:8},
 title:{fontFamily:F.display,fontSize:21,color:V.moon,textAlign:'center'},
 stat:{gap:5},statHead:{flexDirection:'row',alignItems:'center',gap:8},
 statName:{fontFamily:F.caps,fontSize:15,color:V.moon,flex:1},
 level:{borderRadius:10,paddingHorizontal:8,paddingVertical:2},levelText:{fontFamily:F.caps,color:'#fff',fontSize:12},
 plus:{fontFamily:F.heavy,fontSize:15,minWidth:70,textAlign:'right'},
 track:{height:16,borderRadius:8,backgroundColor:V.water,overflow:'hidden',borderWidth:1,borderColor:V.paperEdge},
 fill:{height:'100%',borderRadius:8,overflow:'hidden'},shine:{position:'absolute',left:0,right:0,top:2,height:4,borderRadius:2,backgroundColor:'rgba(255,255,255,.45)'},
 caption:{fontFamily:F.semi,fontSize:11.5,color:V.chrome},
 chips:{flexDirection:'row',gap:8,justifyContent:'center'},chip:{borderRadius:12,paddingHorizontal:12,paddingVertical:5},chipText:{fontFamily:F.heavy,fontSize:14},
 stage:{flex:1,backgroundColor:'rgba(20,12,6,.92)',alignItems:'center',justifyContent:'center',overflow:'hidden'},
 center:{alignItems:'center',justifyContent:'center'},
 orb:{position:'absolute',width:300,height:300,borderRadius:150},
 wave:{position:'absolute',width:180,height:180,borderRadius:90,borderWidth:6},
 content:{alignItems:'center',gap:18,paddingHorizontal:24},
 bigTitle:{fontFamily:F.display,fontSize:46,lineHeight:56,letterSpacing:2,color:'#F3D27A',textAlign:'center',textShadowColor:'rgba(255,170,40,.85)',textShadowRadius:18,textShadowOffset:{width:0,height:0}},
 medal:{width:150,height:150,borderRadius:75,borderWidth:6,alignItems:'center',justifyContent:'center',shadowColor:'#ffcf5a',shadowOpacity:.9,shadowRadius:28,shadowOffset:{width:0,height:0},elevation:16},
 medalInner:{width:112,height:112,borderRadius:56,backgroundColor:'rgba(255,250,235,.92)',alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'rgba(184,137,43,.5)'},
 medalIcon:{fontSize:62,lineHeight:74},
 sparkles:{position:'absolute',left:75,top:75,width:0,height:0},
 levelRow:{flexDirection:'row',alignItems:'center',gap:12},
 levelOld:{fontFamily:F.caps,fontSize:20,color:'rgba(255,255,255,.55)'},levelArrow:{fontSize:30,lineHeight:32,fontWeight:'900',color:'#F3D27A'},
 levelPill:{borderRadius:18,paddingHorizontal:16,paddingVertical:6,borderWidth:2,borderColor:'rgba(255,255,255,.7)'},levelPillText:{fontFamily:F.heavy,fontSize:24,color:'#fff'},
 statLine:{fontFamily:F.display,fontSize:26,color:'#F6E9CF',textAlign:'center'},
 ribbon:{borderRadius:14,paddingHorizontal:18,paddingVertical:7,backgroundColor:'rgba(255,255,255,.12)',borderWidth:1,borderColor:'rgba(255,255,255,.25)',alignItems:'center'},
 ribbonNew:{backgroundColor:'#E8C46A',borderColor:'#F6E3C4',borderWidth:2},
 ribbonKicker:{fontFamily:F.caps,fontSize:11,letterSpacing:3,color:'#8a5a12'},ribbonWord:{fontFamily:F.display,fontSize:18,color:'#F6E3C4'},
 tapHint:{position:'absolute',fontFamily:F.caps,fontSize:15,color:'rgba(255,255,255,.8)',letterSpacing:.5},
});
