import {useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {useFonts} from 'expo-font';
import Text from '../CampaignText';
import {sound} from '../audio';
import {celebrateHaptic,tapHaptic} from '../haptics';
import {useReducedMotion} from './charts/fx';
import {useHoldMoments} from './moment-gate';
import {FramePlayer} from './frames/FramePlayer';
import {showcaseScene,type ShowcaseCard,type ShowcaseScene} from './frames/showcase-plans';
import type {Appearance} from '../character-types';
import {GameButton} from '../GameUI';
import * as Rivals from '../../strategy/classic-stream-rivals.js';
import * as Stream from '../../strategy/classic-stream.js';

// Streamer Life's weekly showcase: after Next Week, before the report, each of the week's notable moments plays as a
// scene (strategy/classic-stream-showcase.js picks them). A title card first, like a film's: the light sweeps over,
// the bars close in, and it names when and where. Then the moment itself in its frame (your stream's chat, a news
// report, a post) with you in it, the frame reacting, and the night's numbers at the end.
const CARD_MS=2600;

export function WeeklyShowcase({game,moment,name,appearance,onDone,act}:{game:any;moment:any;name:string;appearance:Appearance;onDone:()=>void;act?:(change:(g:any)=>any)=>any}){
 useHoldMoments(true);
 const scene=useMemo(()=>showcaseScene(game,moment,name),[]);// eslint-disable-line react-hooks/exhaustive-deps
 const [phase,setPhase]=useState<'card'|'frame'>('card');
 useEffect(()=>{if(!scene)onDone();},[scene]);// eslint-disable-line react-hooks/exhaustive-deps
 if(!scene)return null;
 if(phase==='card')return <TitleCard card={scene.card} onDone={()=>setPhase('frame')}/>;
 const choosing=!!(scene.choice&&act);
 return <FramePlayer game={game} plan={scene.plan} result={scene.result} name={name} appearance={appearance} withName={scene.result.with} onDone={onDone} ownButton={choosing}
  outcome={choosing?<ChoicePanel scene={scene} act={act!} onDone={onDone}/>:<Outcome scene={scene}/>}/>;
}

/** The title card: searchlights sweeping a dark stage, letterbox bars closing in, the kicker, the title, the line under it. */
function TitleCard({card,onDone}:{card:ShowcaseCard;onDone:()=>void}){
 useFonts({BrandBold:require('../../assets/fonts/branding/BebasNeue-Regular.ttf')});
 const {width:W,height:H}=useWindowDimensions(),reduced=useReducedMotion();
 const bars=useRef(new Animated.Value(0)).current,kick=useRef(new Animated.Value(0)).current,title=useRef(new Animated.Value(0)).current;
 const sub=useRef(new Animated.Value(0)).current,sweep=useRef(new Animated.Value(0)).current,flash=useRef(new Animated.Value(0)).current;
 const done=useRef(false);
 const finish=()=>{if(done.current)return;done.current=true;onDone();};
 useEffect(()=>{
  const nd=true;
  const intro=Animated.parallel([
   Animated.timing(bars,{toValue:1,duration:520,easing:Easing.out(Easing.cubic),useNativeDriver:nd}),
   Animated.sequence([Animated.delay(260),Animated.timing(flash,{toValue:card.big?.7:.35,duration:90,useNativeDriver:nd}),Animated.timing(flash,{toValue:0,duration:520,useNativeDriver:nd})]),
   Animated.timing(kick,{toValue:1,delay:300,duration:380,easing:Easing.out(Easing.quad),useNativeDriver:nd}),
   Animated.spring(title,{toValue:1,delay:420,friction:7,tension:90,useNativeDriver:nd}),
   Animated.timing(sub,{toValue:1,delay:900,duration:420,useNativeDriver:nd}),
  ]);
  const beams=Animated.loop(Animated.sequence([Animated.timing(sweep,{toValue:1,duration:1700,easing:Easing.inOut(Easing.sin),useNativeDriver:nd}),Animated.timing(sweep,{toValue:0,duration:1700,easing:Easing.inOut(Easing.sin),useNativeDriver:nd})]));
  intro.start();if(!reduced)beams.start();
  sound(card.big?'new-release':'phone-notification');
  const t=[setTimeout(()=>{if(card.big)celebrateHaptic();},300),setTimeout(finish,reduced?1800:CARD_MS)];
  return()=>{intro.stop();beams.stop();t.forEach(clearTimeout);};
 },[]);// eslint-disable-line react-hooks/exhaustive-deps
 const barH=Math.round(H*.1),beamW=Math.max(140,W*.38),beamH=H*1.25;
 const beam=(side:-1|1)=>{
  const rotate=sweep.interpolate({inputRange:[0,1],outputRange:side<0?['-26deg','8deg']:['26deg','-8deg']});
  return <Animated.View pointerEvents="none" style={{position:'absolute',bottom:-beamH*.08,left:side<0?W*.12-beamW/2:W*.88-beamW/2,width:beamW,height:beamH,opacity:.85,transform:[{translateY:beamH/2},{rotate},{translateY:-beamH/2}]}}>
   <LinearGradient colors={['transparent',card.accent+'26',card.accent+'66']} start={{x:.5,y:0}} end={{x:.5,y:1}} style={{flex:1,borderTopLeftRadius:beamW,borderTopRightRadius:beamW}}/>
  </Animated.View>;
 };
 return <Pressable accessibilityRole="button" accessibilityLabel={`${card.kicker}. ${card.title}. ${card.sub}. Tap to continue`} onPress={()=>{tapHaptic();finish();}} style={StyleSheet.absoluteFill}>
  <LinearGradient colors={card.colors} style={StyleSheet.absoluteFill}/>
  {beam(-1)}{beam(1)}
  {/* A pool of light on the stage floor where the beams meet. */}
  <View pointerEvents="none" style={[sc.pool,{width:W*.9,left:W*.05,top:H*.6,backgroundColor:card.accent+'22'}]}/>
  <View style={sc.center}>
   {/* A glow behind the title, like a spotlight landing on it. */}
   <Animated.View pointerEvents="none" style={{position:'absolute',alignSelf:'center',width:W*.95,height:W*.95,borderRadius:W,backgroundColor:card.accent,opacity:title.interpolate({inputRange:[0,1],outputRange:[0,.16]}),transform:[{scale:title.interpolate({inputRange:[0,1],outputRange:[.6,1]})}]}}/>
   <Animated.Text style={[sc.kicker,{color:card.accent,opacity:kick,transform:[{translateY:kick.interpolate({inputRange:[0,1],outputRange:[10,0]})}]}]}>{card.kicker.toUpperCase()}</Animated.Text>
   <Animated.Text style={[sc.title,{opacity:title,transform:[{scale:title.interpolate({inputRange:[0,1],outputRange:[1.35,1]})}]}]} adjustsFontSizeToFit numberOfLines={2}>{card.title}</Animated.Text>
   <Animated.View style={[sc.rule,{backgroundColor:card.accent,opacity:sub,transform:[{scaleX:sub}]}]}/>
   <Animated.Text style={[sc.sub,{opacity:sub}]}>{card.sub}</Animated.Text>
  </View>
  <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#fff',opacity:flash}]}/>
  <Animated.View pointerEvents="none" style={[sc.bar,{top:0,height:barH,transform:[{translateY:bars.interpolate({inputRange:[0,1],outputRange:[-barH,0]})}]}]}/>
  <Animated.View pointerEvents="none" style={[sc.bar,{bottom:0,height:barH,transform:[{translateY:bars.interpolate({inputRange:[0,1],outputRange:[barH,0]})}]}]}>
   <Animated.Text style={[sc.hint,{opacity:sub}]}>Tap to continue</Animated.Text>
  </Animated.View>
 </Pressable>;
}

/** After the scene: the moment's numbers, big, and what it means for you. */
function Outcome({scene}:{scene:ShowcaseScene}){
 const rise=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.spring(rise,{toValue:1,friction:7,useNativeDriver:true}).start();},[]);// eslint-disable-line react-hooks/exhaustive-deps
 return <Animated.View style={[sc.panel,{opacity:rise,transform:[{translateY:rise.interpolate({inputRange:[0,1],outputRange:[30,0]})}]}]}>
  <Text style={[sc.panelKicker,{color:scene.card.colors[0]}]}>{scene.card.kicker.toUpperCase()}</Text>
  <Text style={sc.panelTitle}>{scene.card.title}</Text>
  {scene.stats.length?<View style={sc.stats}>{scene.stats.map(s=><View key={s.label} style={sc.stat}><Text style={sc.statValue} numberOfLines={1} adjustsFontSizeToFit>{s.value}</Text><Text style={sc.statLabel}>{s.label}</Text></View>)}</View>:null}
  {scene.note?<Text style={sc.note}>{scene.note}</Text>:null}
 </Animated.View>;
}

/** A scene that ends on a decision: two answers side by side with nothing in between, then what your answer did. */
function ChoicePanel({scene,act,onDone}:{scene:ShowcaseScene;act:(change:(g:any)=>any)=>any;onDone:()=>void}){
 const rise=useRef(new Animated.Value(0)).current;
 const [picked,setPicked]=useState<number|null>(null),[lines,setLines]=useState<string[]>([]);
 useEffect(()=>{Animated.spring(rise,{toValue:1,friction:7,useNativeDriver:true}).start();},[]);// eslint-disable-line react-hooks/exhaustive-deps
 const choice=scene.choice!;
 const pick=(i:number)=>{
  if(picked!=null)return;tapHaptic();sound('dialogue-next');setPicked(i);
  const how=choice.options[i].how;
  const r=act((g:any)=>{try{return choice.call==='switch'?(Stream as any).answerSwitch(g,how):(Rivals as any).answerRival(g,how);}catch(e:any){return {text:String(e?.message||e)};}});
  const out=[r?.text].filter(Boolean) as string[];
  if(r?.stream){out.push(...(r.stream.notes||[]).filter((n:string)=>n!==r.text));out.push((Stream as any).streamLine(r.stream));}
  setLines(out);
 };
 return <Animated.View style={[sc.panel,{opacity:rise,transform:[{translateY:rise.interpolate({inputRange:[0,1],outputRange:[30,0]})}]}]}>
  <Text style={[sc.panelKicker,{color:scene.card.colors[0]}]}>{scene.card.kicker.toUpperCase()}</Text>
  <Text style={sc.panelTitle}>{scene.card.title}</Text>
  {picked==null?<>
   {scene.note?<Text style={sc.note}>{scene.note}</Text>:null}
   {scene.stats.length>1?<View style={sc.stats}>{scene.stats.map(s=><View key={s.label} style={sc.stat}><Text style={sc.statValue} numberOfLines={1} adjustsFontSizeToFit>{s.value}</Text><Text style={sc.statLabel}>{s.label}</Text></View>)}</View>:null}
   <Text style={[sc.note,{fontWeight:'800'}]}>{choice.ask}</Text>
   <View style={sc.choices}>
    {choice.options.map((o,i)=><Pressable key={o.how} accessibilityRole="button" accessibilityLabel={o.label} onPress={()=>pick(i)}
     style={({pressed})=>[sc.choice,o.tone==='hot'?sc.choiceHot:sc.choiceCool,pressed&&{transform:[{translateY:2}],borderBottomWidth:1}]}>
     <Text style={[sc.choiceText,{color:o.tone==='hot'?'#9B2A1A':'#1F3FAE'}]} numberOfLines={3}>{o.label}</Text>
    </Pressable>)}
    <View pointerEvents="none" style={sc.or}><Text style={sc.orText}>OR</Text></View>
   </View>
  </>:<>
   <View style={[sc.picked,{backgroundColor:choice.options[picked].tone==='hot'?'#FCE8E4':'#EEF2FD'}]}><Text style={[sc.pickedText,{color:choice.options[picked].tone==='hot'?'#9B2A1A':'#1F3FAE'}]} numberOfLines={1}>{choice.options[picked].label}</Text></View>
   {lines.map((t,i)=><Text key={i} style={sc.note}>{t}</Text>)}
   <GameButton label="Continue" onPress={onDone}/>
  </>}
 </Animated.View>;
}

const sc=StyleSheet.create({
 choices:{flexDirection:'row',gap:10},
 choice:{flex:1,minHeight:86,padding:12,borderRadius:16,backgroundColor:'#fff',borderWidth:1.5,borderBottomWidth:4,justifyContent:'center'},
 choiceHot:{borderColor:'#E0442F66',borderBottomColor:'#E0442F'},
 choiceCool:{borderColor:'#2F5BEA66',borderBottomColor:'#2F5BEA'},
 choiceText:{fontSize:16,lineHeight:20,fontWeight:'900'},
 or:{position:'absolute',left:'50%',top:'50%',marginLeft:-15,marginTop:-15,width:30,height:30,borderRadius:15,backgroundColor:'#2a1840',alignItems:'center',justifyContent:'center',borderWidth:3,borderColor:'#fff'},
 orText:{fontSize:9.5,fontWeight:'900',color:'#fff',letterSpacing:.5},
 picked:{alignSelf:'flex-start',borderRadius:10,paddingHorizontal:10,paddingVertical:5,maxWidth:'100%'},
 pickedText:{fontSize:13,fontWeight:'900'},
 center:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:28,gap:10},
 kicker:{fontSize:13,fontWeight:'900',letterSpacing:3,textAlign:'center'},
 title:{fontFamily:'BrandBold',fontSize:58,lineHeight:60,color:'#fff',textAlign:'center',textShadowColor:'rgba(0,0,0,.55)',textShadowRadius:18,textShadowOffset:{width:0,height:4}},
 rule:{height:3,width:72,borderRadius:2},
 sub:{fontSize:16,fontWeight:'700',color:'rgba(255,255,255,.86)',textAlign:'center'},
 pool:{position:'absolute',height:120,borderRadius:400,transform:[{scaleY:.35}]},
 bar:{position:'absolute',left:0,right:0,backgroundColor:'#000',alignItems:'center',justifyContent:'center'},
 hint:{color:'rgba(255,255,255,.55)',fontSize:12,fontWeight:'700',letterSpacing:1.5},
 panel:{backgroundColor:'#fffdfb',borderRadius:22,padding:16,gap:10},
 panelKicker:{fontSize:11,fontWeight:'900',letterSpacing:2},
 panelTitle:{fontSize:22,fontWeight:'900',color:'#2a1840',marginTop:-6},
 stats:{flexDirection:'row',flexWrap:'wrap',gap:8},
 stat:{flexGrow:1,flexBasis:'45%',backgroundColor:'#f3eef8',borderRadius:14,paddingVertical:10,paddingHorizontal:12},
 statValue:{fontSize:20,fontWeight:'900',color:'#2a1840'},
 statLabel:{fontSize:12,fontWeight:'700',color:'#6e5b85',marginTop:2},
 note:{fontSize:14,lineHeight:20,color:'#4b3a60'},
});
