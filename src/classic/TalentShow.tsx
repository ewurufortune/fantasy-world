import {useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Modal} from './NoticeModal';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import Text from '../CampaignText';
import {LinearGradient} from '../RoundedLinearGradient';
import {GameButton,GameDialog} from '../GameUI';
import LocationScene from '../LocationScene';
import ConcertScene from '../ConcertScene';
import {defaultAppearance} from '../character.mjs';
import type {Appearance} from '../character-types';
import {generateRandomCharacter} from '../random-character.mjs';
import {PortraitRenderer,requestPortrait} from '../PortraitCache';
import {celebrateHaptic,outcomeHaptic,tapHaptic} from '../haptics';
import {sound} from '../audio';
import * as Talent from '../../strategy/classic-talent.js';
import {usePlayerAppearance} from './ep1/kit';
import {RewardPanel} from './Rewards';
import {Confetti,Rise,useReducedMotion} from './charts/fx';
import {Snap,poseAt,type Shotlist} from './places/snap';
import type {PlaceTheme} from './places/theme';
import type {P} from './ui';

// The Golden Mic (strategy/classic-talent.js): the card on the Backlot (and on the Arena in the final's week), and the
// show itself, played as one episode: the briefing, what happens backstage, picking a song, the performance on the
// studio stage (the arena's, for the final), the three judges, the results and what it got you.
const TL:any=Talent;
const GOLD='#f2c14e',GOLD_SOFT='#ffe3a1',NIGHT:[string,string,string]=['#1d1233','#0d0a1c','#050309'];
const STAT_ICON:Record<string,keyof typeof Ionicons.glyphMap>={fame:'megaphone',starQuality:'sparkles',celebrity:'camera'};
const RISK=['Safe','Risky','Very risky'];
const RISK_COLOR=['#7ff0ac','#ffd166','#ff8a8a'];

// ---------- the judges' faces: their own characters, drawn once and cached like everyone else's portrait ----------
const seeded=(seed:number)=>()=>((seed=Math.imul(seed^seed>>>15,2246822507)+1|0)>>>0)/4294967296;
const LOOKS:Record<string,Appearance>=Object.fromEntries(TL.JUDGES.map((j:any)=>[j.id,generateRandomCharacter(seeded(j.look.seed),{bodyType:j.look.bodyType}) as Appearance]));
// The snapshot is 484×770 of the 1200×1250 Rive viewport; the face crop is (528,34,290,290) there (as ep1/kit's Avatar).
const SNAP=484/1200,CROP={x:528*SNAP,y:(770-1250*SNAP)/2+34*SNAP,w:290*SNAP};
function JudgeFace({id,size,lit=true}:{id:string;size:number;lit?:boolean}){
 const [uri,setUri]=useState<string|null>(null);
 useEffect(()=>{let live=true;requestPortrait(LOOKS[id]).then(u=>{if(live)setUri(u);}).catch(()=>{});return()=>{live=false;};},[id]);
 const k=size/CROP.w,j=TL.judge(id);
 return <View style={{width:size,height:size,borderRadius:size/2,overflow:'hidden',backgroundColor:'#2a2140',alignItems:'center',justifyContent:'center',opacity:lit?1:.55}}>
  {uri?<Animated.Image source={{uri}} resizeMode="stretch" style={{position:'absolute',width:484*k,height:770*k,left:-CROP.x*k,top:-CROP.y*k}}/>
   :<Text style={{color:GOLD_SOFT,fontWeight:'900',fontSize:size*.34}}>{j.name.split(' ').map((w:string)=>w[0]).join('')}</Text>}
 </View>;
}

// ---------- the card on the place screen ----------
const CARD_SHOT:Shotlist={backdrop:'landmark-musicshow',seated:false,pose:{action:1,musicMode:1,talking:true,at:poseAt(1)},frame:'knees'};
/** The Golden Mic's card for a place screen, and the show it opens. Nothing when the show has nothing for you here. */
// onGo/onFly: a show that's on somewhere else this week (the final at the arena, or another city) sends you there.
export function TalentCard({game,act,pl,theme,setToast,onGo,onFly}:{game:any;act:P['act'];pl:string;theme:PlaceTheme;setToast:(t:string)=>void;onGo?:(pl:string)=>void;onFly?:(city:string,pl?:string)=>void}){
 const [open,setOpen]=useState(false);
 const card=TL.talentAt(game,pl);
 if(!card&&!open)return null;
 const past=TL.talentHistory(game)[0];
 const go=card?.go,send=go?(go.away?onFly&&(()=>onFly(go.city,go.place)):onGo&&(()=>onGo(go.place))):null;
 const ready=!!card?.cta&&(!go||!!send),short=ready&&!go&&(game.energy?.current??0)<(card.energy||0);
 return <View style={{gap:9}}>
  <Text style={[c.section,{color:theme.ink}]}>ON TV THIS SEASON</Text>
  {card?<Pressable accessibilityRole="button" accessibilityState={{disabled:!ready}} accessibilityLabel={`${card.title}. ${card.head}. ${card.line}`} disabled={!ready}
   onPress={()=>{tapHaptic();sound('ui-click');if(send){send();return;}if(short){setToast(`You need ${card.energy} energy to sing tonight. Rest until Next Week.`);return;}setOpen(true);}}
   style={({pressed})=>[c.card,{transform:[{scale:pressed?.98:1}]}]}>
   <LinearGradient colors={NIGHT} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
   <View style={c.art}><Snap shot={CARD_SHOT} frame="knees" frameX={.5}/></View>
   <LinearGradient pointerEvents="none" colors={[NIGHT[1],NIGHT[1]+'ee',NIGHT[1]+'00']} locations={[0,.5,1]} start={{x:0,y:.5}} end={{x:1,y:.5}} style={StyleSheet.absoluteFill}/>
   <View style={c.words}>
    <View style={c.kicker}><View style={[c.dot,{backgroundColor:card.state==='due'||card.state==='open'||go?'#ff4d5e':'#8a7fa8'}]}/><Text style={c.kickerText} numberOfLines={1}>{card.head}</Text></View>
    <Wordmark size={20}/>
    <Text style={c.season}>SEASON {card.season}</Text>
    <Text style={c.line}>{card.line}</Text>
    {ready?<View style={c.ctaRow}>
     <View style={[c.cta,short&&{opacity:.55}]}><Text style={c.ctaText}>{card.cta}</Text><Ionicons name="chevron-forward" size={13} color="#2a1a00"/></View>
     {go?null:<View style={c.energy}><Ionicons name="flash" size={11} color={GOLD_SOFT}/><Text style={c.energyText}>{card.energy}</Text></View>}
    </View>:null}
    {past&&card.state==='open'?<Text style={c.past}>Season {past.season}: {past.label}</Text>:null}
   </View>
  </Pressable>:null}
  <Modal visible={open} animationType="fade" onRequestClose={()=>{}}>
   {open?<TalentShow game={game} act={act} onClose={()=>setOpen(false)}/>:null}
  </Modal>
 </View>;
}

function Wordmark({size=28}:{size?:number}){
 return <View style={{flexDirection:'row',alignItems:'center',gap:size*.3}}>
  <View style={{width:size*1.15,height:size*1.15,borderRadius:size*.6,backgroundColor:GOLD,alignItems:'center',justifyContent:'center'}}><Ionicons name="mic" size={size*.72} color="#2a1a00"/></View>
  <View>
   <Text style={{color:GOLD_SOFT,fontSize:size*.42,fontWeight:'900',letterSpacing:size*.16,lineHeight:size*.5}}>THE</Text>
   <Text style={{color:GOLD,fontSize:size,fontWeight:'900',letterSpacing:size*.06,lineHeight:size*1.08}}>GOLDEN MIC</Text>
  </View>
 </View>;
}

// ---------- the show ----------
type Line={speaker:string;text:string};
type Phase='open'|'brief'|'backstage'|'then'|'pick'|'perform'|'judges'|'results'|'crown'|'wrap';
/** One episode, from the briefing to the rewards. Closing it goes back to the place screen. */
export function TalentShow({game,act,onClose}:{game:any;act:P['act'];onClose:()=>void}){
 const insets=useSafeAreaInsets();
 const view=useMemo(()=>TL.stageView(game),[]);// eslint-disable-line react-hooks/exhaustive-deps
 const [phase,setPhase]=useState<Phase>('open'),[i,setI]=useState(0);
 const [choice,setChoice]=useState<any>(null),[ep,setEp]=useState<any>(null);
 const go=(p:Phase)=>{setPhase(p);setI(0);};
 const step=(lines:any[],after:()=>void)=>{if(i<lines.length-1)setI(i+1);else after();};
 function sing(id:string){
  const r=act(g=>TL.perform(g,id,choice?.id));
  if(!r)return;
  setEp(r);go('perform');
 }
 const top=<ShowBug view={view} ep={ep} insetTop={insets.top}/>;
 let body;
 if(phase==='open')body=<TitleCard view={view} onGo={()=>go('brief')} onClose={onClose}/>;
 else if(phase==='brief'){
  const l:Line=view.brief[i];
  body=<Studio>{top}<Speaker line={l} label={i<view.brief.length-1||view.backstage?'Continue':'Pick your song'} onNext={()=>step(view.brief,()=>go(view.backstage?'backstage':'pick'))}/></Studio>;
 }else if(phase==='backstage'){
  const b=view.backstage,lines=b.lines,last=i>=lines.length-1;
  body=<Studio>{top}<Speaker line={{speaker:b.who,text:lines[i]}} role={b.role} options={last?b.choices.map((o:any)=>({id:o.id,label:o.label,onPress:()=>{setChoice(o);go('then');}})):undefined} onNext={()=>setI(i+1)}/></Studio>;
 }else if(phase==='then')body=<Studio>{top}<Speaker line={{speaker:'',text:choice.then}} label="Pick your song" onNext={()=>go('pick')}/></Studio>;
 else if(phase==='pick')body=<SongPick view={view} game={game} onPick={sing} insetTop={insets.top}/>;
 else if(phase==='perform')body=<Performance ep={ep} game={game} onDone={()=>go('judges')} bug={<ShowBug view={view} ep={ep} insetTop={Math.max(52,insets.top)} offset={62}/>}/>;
 else if(phase==='judges')body=<JudgesDesk ep={ep} i={i} onNext={()=>step(ep.judges,()=>go('results'))} bug={top}/>;
 else if(phase==='results')body=<Results ep={ep} game={game} onDone={()=>go(ep.result.kind==='win'?'crown':'wrap')} bug={top}/>;
 else if(phase==='crown')body=<Crown ep={ep} game={game} onDone={()=>go('wrap')}/>;
 else body=<Wrap ep={ep} game={game} onClose={onClose}/>;
 return <View style={{flex:1,backgroundColor:NIGHT[2]}}>{body}<PortraitRenderer/></View>;
}

// The studio behind the dialogue: dark, with stage light falling from above.
function Studio({children}:{children:React.ReactNode}){
 const reduced=useReducedMotion(),sway=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(reduced)return;const a=Animated.loop(Animated.sequence([Animated.timing(sway,{toValue:1,duration:5200,easing:Easing.inOut(Easing.sin),useNativeDriver:true}),Animated.timing(sway,{toValue:0,duration:5200,easing:Easing.inOut(Easing.sin),useNativeDriver:true})]));a.start();return()=>a.stop();},[reduced]);
 const rot=(a:number,b:number)=>sway.interpolate({inputRange:[0,1],outputRange:[`${a}deg`,`${b}deg`]});
 return <View style={{flex:1}}>
  <LinearGradient colors={NIGHT} style={StyleSheet.absoluteFill}/>
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
   {[[-28,-14,'18%'],[10,22,'58%'],[-8,6,'82%']].map(([a,b,left],k)=><Animated.View key={k} style={[st.beam,{left:left as any,transform:[{rotate:rot(a as number,b as number)}]}]}>
    <LinearGradient colors={['#fff2c855','#fff2c812','#fff2c800']} style={StyleSheet.absoluteFill}/>
   </Animated.View>)}
   <LinearGradient colors={['#00000000','#000000aa']} style={[StyleSheet.absoluteFill,{top:'55%'}]}/>
  </View>
  {children}
 </View>;
}

// The broadcast's corner: LIVE, the show and tonight's stage.
function ShowBug({view,ep,insetTop,offset=0}:{view:any;ep:any;insetTop:number;offset?:number}){
 const live=view.key!=='audition';
 return <View pointerEvents="none" style={[st.bug,{top:Math.max(12,insetTop+8),left:14+offset}]}>
  <View style={[st.livePill,{backgroundColor:live?'#e8283c':'#3b2f55'}]}><View style={st.liveDot}/><Text style={st.liveText}>{live?'LIVE':'TAPED'}</Text></View>
  <View style={st.bugWords}><Text style={st.bugShow}>THE GOLDEN MIC · S{view.season}</Text><Text style={st.bugStage} numberOfLines={1}>{(ep?.title||view.title).toUpperCase()}{view.theme&&view.key!=='final'?` · ${view.theme.toUpperCase()}`:''}</Text></View>
 </View>;
}

function TitleCard({view,onGo,onClose}:{view:any;onGo:()=>void;onClose:()=>void}){
 const insets=useSafeAreaInsets(),reduced=useReducedMotion();
 const t=useRef(new Animated.Value(reduced?1:0)).current;
 useEffect(()=>{sound('menu-open');Animated.timing(t,{toValue:1,duration:900,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start();},[]);
 const acts=view.acts as any[]|null;
 return <Studio>
  <ScrollView contentContainerStyle={[st.titleWrap,{paddingTop:insets.top+54,paddingBottom:insets.bottom+28}]}>
   <Animated.View style={{alignItems:'center',gap:10,opacity:t,transform:[{scale:t.interpolate({inputRange:[0,1],outputRange:[1.15,1]})}]}}>
    <Wordmark size={36}/>
    <Text style={st.titleSeason}>SEASON {view.season}</Text>
   </Animated.View>
   <Rise delay={500} style={{alignItems:'center',gap:4}}>
    <Text style={st.titleStage}>{view.title}</Text>
    {view.theme?<Text style={st.titleTheme}>{view.theme}</Text>:null}
    <Text style={st.titleVenue}>{view.venue}</Text>
   </Rise>
   {acts?<Rise delay={800} style={st.field}>
    <Text style={st.fieldHead}>{acts.length} ACTS TONIGHT{view.out?` · ${view.out} GO HOME`:' · ONE WINNER'}</Text>
    <View style={st.fieldGrid}>{acts.map(a=><View key={a.name} style={[st.act,a.you&&st.actYou]}><Text numberOfLines={1} style={[st.actName,a.you&&{color:'#2a1a00'}]}>{a.you?`${a.name} (you)`:a.name}</Text></View>)}</View>
   </Rise>:<Rise delay={800} style={st.field}>
    <Text style={st.fieldHead}>THE JUDGES</Text>
    {view.judges.map((j:any)=><View key={j.id} style={st.judgeRow}><JudgeFace id={j.id} size={44}/><View style={{flex:1}}><Text style={st.judgeName}>{j.name}</Text><Text style={st.judgeRole}>{j.role} · listens for {TL.STAT_NAME[j.stat]}</Text></View></View>)}
   </Rise>}
   <Rise delay={1100} style={{alignSelf:'stretch',gap:10}}>
    <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();onGo();}} style={({pressed})=>[st.goldButton,{transform:[{scale:pressed?.97:1}]}]}><Text style={st.goldButtonText}>{view.key==='audition'?'Join the queue':'Head backstage'}</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();onClose();}} style={st.ghost}><Text style={st.ghostText}>Not tonight</Text></Pressable>
   </Rise>
  </ScrollView>
 </Studio>;
}

const JUDGE_IDS=new Set(['Vivian Cross','Dante Reyes','Kiki Monroe']);
const idOfJudge=(name:string)=>TL.JUDGES.find((j:any)=>j.name===name)?.id;
/** A line of dialogue at the bottom of the screen, with the speaker's face above it when they're a judge. */
function Speaker({line,role,label='Continue',options,onNext}:{line:Line;role?:string;label?:string;options?:{id:string;label:string;onPress:()=>void}[];onNext:()=>void}){
 const judgeId=JUDGE_IDS.has(line.speaker)?idOfJudge(line.speaker):null;
 const who=line.speaker===TL.SHOW.host?'Host':line.speaker===TL.SHOW.producer?'Segment producer':judgeId?TL.judge(judgeId).role:role;
 return <View style={{flex:1,justifyContent:'flex-end'}}>
  {line.speaker?<Rise key={line.speaker} style={st.nameplate}>
   {judgeId?<JudgeFace id={judgeId} size={54}/>:<View style={st.initials}><Text style={st.initialsText}>{line.speaker.split(' ').map(w=>w[0]).slice(0,2).join('')}</Text></View>}
   {who?<Text style={st.nameplateRole}>{who}</Text>:null}
  </Rise>:null}
  <View style={{paddingBottom:18}}>
   <GameDialog narration={!line.speaker} speaker={line.speaker} character={{celebrityTier:judgeId?'A':line.speaker===TL.SHOW.host?'B':'D'}} message={line.text} label={label} onContinue={onNext} options={options}/>
  </View>
 </View>;
}

function SongPick({view,game,onPick,insetTop}:{view:any;game:any;onPick:(id:string)=>void;insetTop:number}){
 const insets=useSafeAreaInsets(),energy=game.energy?.current??0,short=energy<view.energy;
 return <Studio>
  <ScrollView contentContainerStyle={{paddingTop:insetTop+70,paddingHorizontal:16,paddingBottom:insets.bottom+28,gap:12}}>
   <Text style={st.pickHead}>What are you singing?</Text>
   <Text style={st.pickSub}>Each song shows off one thing, and each judge listens for one thing. Riskier songs go better when they go well, and worse when they don't.</Text>
   {view.songs.map((x:any,k:number)=><Rise key={x.id} delay={k*90}>
    <Pressable accessibilityRole="button" accessibilityState={{disabled:short}} disabled={short} accessibilityLabel={`${x.title}. ${x.detail} Shows off ${x.statName}. ${RISK[x.risk]}.`} onPress={()=>{tapHaptic();onPick(x.id);}}
     style={({pressed})=>[st.song,{opacity:short?.5:1,transform:[{scale:pressed?.98:1}]}]}>
     <View style={st.songTags}>
      <View style={st.tag}><Ionicons name={STAT_ICON[x.stat]} size={11} color={GOLD_SOFT}/><Text style={st.tagText}>{x.statName}</Text></View>
      <View style={[st.tag,{borderColor:RISK_COLOR[x.risk]+'66'}]}><Text style={[st.tagText,{color:RISK_COLOR[x.risk]}]}>{RISK[x.risk]}</Text></View>
      <View style={{flex:1}}/>
      <JudgeFace id={TL.JUDGES.find((j:any)=>j.stat===x.stat).id} size={26}/>
     </View>
     <Text style={st.songTitle}>{x.title}</Text>
     <Text style={st.songDetail}>{x.detail}</Text>
    </Pressable>
   </Rise>)}
   <View style={st.energyNote}><Ionicons name="flash" size={12} color={short?'#ff8a8a':GOLD_SOFT}/><Text style={[st.energyNoteText,short&&{color:'#ff8a8a'}]}>{short?`You need ${view.energy} energy to sing and you have ${energy}. Rest until Next Week.`:`Singing tonight takes ${view.energy} energy. You have ${energy}.`}</Text></View>
  </ScrollView>
 </Studio>;
}

// The performance itself: you on the studio stage (the arena's, in the final), with the lower third a broadcast shows.
function Performance({ep,game,onDone,bug}:{ep:any;game:any;onDone:()=>void;bug:React.ReactNode}){
 const insets=useSafeAreaInsets();
 const look=usePlayerAppearance()||(defaultAppearance as Appearance),name=game.player?.name||'You';
 const [ready,setReady]=useState(false),[k,setK]=useState(0);
 const beats:string[]=[ep.duet,ep.song.line].filter(Boolean);
 const final=ep.stage==='final';
 const scripted=useMemo(()=>({npc:look,remote:true,focus:'maya' as const,speaker:'player' as const,seated:false,talking:ready,musicMode:1,action:1,sequence:k,onReady:setReady}),[look,ready,k]);
 useEffect(()=>{outcomeHaptic(ep.song.hit?'success':'warning');},[]);
 const songName=ep.song.name;
 return <View style={{flex:1,backgroundColor:'#000'}}>
  {final?<ConcertScene playerAppearance={look} performing hidePerformanceControls onBack={onDone} onReady={setReady} sceneActions={<></>}/>
   :<LocationScene initialLocation="landmark-musicshow" storyMode sceneActions={<></>} cameraZoom={1.3} onBack={onDone} player={{name,appearance:look}} scripted={scripted}/>}
  {bug}
  {ready?<View pointerEvents="none" style={[st.lowerThird,{top:Math.max(60,insets.top+8)+62}]}>
   <View style={st.lowerBar}/><View style={{flex:1}}>
    <Text style={st.lowerName}>{name.toUpperCase()}</Text>
    <Text style={st.lowerSong} numberOfLines={1}>{songName?`"${songName}"`:ep.song.title}</Text>
   </View>
  </View>:null}
  {!ready?<View style={st.loading}><Text style={st.loadingText}>{final?'The arena lights go down…':'The floor manager counts you in…'}</Text><GameButton compact label="Skip" onPress={()=>setReady(true)}/></View>
   :<View style={{position:'absolute',left:0,right:0,bottom:18}}>
    <GameDialog narration speaker="" message={beats[k]} label={k<beats.length-1?'Continue':'Hear the judges'} onContinue={()=>{if(k<beats.length-1)setK(k+1);else onDone();}}/>
   </View>}
 </View>;
}

// The judges' desk: three seats, one speaking at a time, and at the audition a YES or NO stamped on each.
function JudgesDesk({ep,i,onNext,bug}:{ep:any;i:number;onNext:()=>void;bug:React.ReactNode}){
 const audition=ep.stage==='audition',j=ep.judges[i],stamp=useRef(new Animated.Value(0)).current;
 useEffect(()=>{stamp.setValue(0);Animated.spring(stamp,{toValue:1,friction:5,tension:120,useNativeDriver:true}).start();
  const good=j.verdict==='yes'||j.verdict==='good';sound(good?'reward':'ui-click');tapHaptic();},[i]);
 return <Studio>{bug}
  <View style={st.desk}>
   {ep.judges.map((x:any,k:number)=>{const on=k===i,said=k<=i,good=x.verdict==='yes'||x.verdict==='good';
    return <View key={x.id} style={[st.seat,on&&st.seatOn]}>
     <JudgeFace id={x.id} size={on?78:62} lit={on||said}/>
     <Text style={[st.seatName,on&&{color:GOLD}]} numberOfLines={1}>{x.name.split(' ')[0]}</Text>
     {said&&audition?<Animated.View style={[st.stamp,{borderColor:good?'#55e08f':'#ff6b6b',transform:[{scale:k===i?stamp.interpolate({inputRange:[0,1],outputRange:[2.2,1]}):1},{rotate:'-8deg'}],opacity:k===i?stamp:1}]}>
      <Text style={[st.stampText,{color:good?'#55e08f':'#ff6b6b'}]}>{good?'YES':'NO'}</Text></Animated.View>
     :said?<Ionicons name={good?'thumbs-up':'thumbs-down'} size={16} color={good?'#55e08f':'#ff9a9a'}/>:null}
    </View>;})}
  </View>
  <Speaker line={{speaker:j.name,text:j.line}} label={i<ep.judges.length-1?'Next judge':audition?'Hear the result':'The results'} onNext={onNext}/>
 </Studio>;
}

// The results: who's safe, the sing-off when you're in the bottom two, and the host's verdict.
function Results({ep,game,onDone,bug}:{ep:any;game:any;onDone:()=>void;bug:React.ReactNode}){
 const r=ep.result,name=game.player?.name||'You';
 const beats=useMemo(()=>{
  const b:{line:Line;show?:'board';votes?:number}[]=[];
  if(ep.stage==='final'){
   for(const a of r.board.filter((x:any)=>!x.you))b.push({line:{speaker:'',text:`Earlier tonight, ${a.line.replace(/\.$/,'')}.`}});
   b.push({line:{speaker:TL.SHOW.host,text:'The phone lines are closed, and the votes have been counted. Will all three finalists come to the front of the stage, please.'}});
   r.lines.forEach((l:Line)=>b.push({line:l}));
  }else if(ep.stage!=='audition'){
   b.push({line:{speaker:TL.SHOW.host,text:'The phone lines are closed and the votes are in. These are the acts the public has sent through.'},show:'board'});
   if(r.bottom){
    b.push({line:{speaker:TL.SHOW.host,text:`${name} and ${r.bottom.other}, you're in the bottom two. You'll both sing again, and then the judges decide who stays.`},show:'board'});
    r.bottom.votes.forEach((v:any,k:number)=>b.push({line:{speaker:v.name,text:v.line},show:'board',votes:k+1}));
   }
   r.lines.forEach((l:Line)=>b.push({line:l,show:'board',votes:r.bottom?3:0}));
  }else r.lines.forEach((l:Line)=>b.push({line:l}));
  return b;
 },[ep]);// eslint-disable-line react-hooks/exhaustive-deps
 const [k,setK]=useState(0),beat=beats[k];
 useEffect(()=>{if(k===beats.length-1){const good=['through','safe','saved','win'].includes(r.kind);outcomeHaptic(good?'success':'error');}},[k]);
 return <Studio>{bug}
  {beat.show==='board'?<Board ep={ep} name={name} votes={beat.votes||0} reveal={k>=beats.length-r.lines.length}/>:null}
  {ep.stage==='final'&&k>=beats.length-r.lines.length?<Finalists ep={ep} reveal={k-(beats.length-r.lines.length)}/>:null}
  <Speaker line={beat.line} label={k<beats.length-1?'Continue':'See how it went'} onNext={()=>{if(k<beats.length-1)setK(k+1);else onDone();}}/>
 </Studio>;
}
function Board({ep,name,votes,reveal}:{ep:any;name:string;votes:number;reveal:boolean}){
 const r=ep.result,insets=useSafeAreaInsets();
 // The bottom two stay undecided until the host reads the judges' verdict.
 const label=(p:string)=>p==='safe'?'SAFE':p==='out'?'OUT':!reveal?'BOTTOM TWO':p==='saved'?'SAVED':'OUT';
 return <View style={[st.board,{marginTop:insets.top+64}]}>
  {r.board.map((a:any,k:number)=>{const l=label(a.place);
   const color=l==='SAFE'||l==='SAVED'?'#55e08f':l==='OUT'?'#ff7b7b':'#ffd166';
   return <Rise key={a.name} delay={k*70} style={[st.boardRow,a.you&&st.boardYou]}>
    <Text style={st.boardRank}>{k+1}</Text>
    <Text style={[st.boardName,a.you&&{color:GOLD}]} numberOfLines={1}>{a.you?`${a.name} (you)`:a.name}</Text>
    <Text style={[st.boardTag,{color,borderColor:color+'88'}]}>{l}</Text>
   </Rise>;})}
  {r.bottom&&votes?<View style={st.votes}>{r.bottom.votes.slice(0,votes).map((v:any)=><View key={v.id} style={st.vote}><JudgeFace id={v.id} size={30}/><Text style={st.voteText} numberOfLines={1}>{v.you?name:r.bottom.other}</Text></View>)}</View>:null}
 </View>;
}
function Finalists({ep,reveal}:{ep:any;reveal:number}){
 const r=ep.result,insets=useSafeAreaInsets();
 return <View style={[st.board,{marginTop:insets.top+64}]}>
  <Text style={st.fieldHead}>THE FINAL · PUBLIC VOTE</Text>
  {/* In name order, so the list doesn't give the result away before the host reads it. */}
  {r.board.map((a:any,k:number)=>({a,k})).sort((x:any,y:any)=>x.a.name.localeCompare(y.a.name)).map(({a,k}:any)=>{const shown=k===2?reveal>=0:reveal>=1;const win=k===0&&reveal>=1;
   return <View key={a.name} style={[st.boardRow,a.you&&st.boardYou,win&&{borderColor:GOLD}]}>
    <Ionicons name={win?'trophy':'person'} size={15} color={win?GOLD:'#8a7fa8'}/>
    <Text style={[st.boardName,a.you&&{color:GOLD}]} numberOfLines={1}>{a.you?`${a.name} (you)`:a.name}</Text>
    <Text style={[st.boardTag,{color:shown?(win?GOLD:'#cfc6e6'):'#8a7fa8',borderColor:'#ffffff22'}]}>{shown?(k===0?'WINNER':k===1?'2ND':'3RD')+` · ${a.share}%`:'…'}</Text>
   </View>;})}
 </View>;
}

// Winning: the golden mic, confetti and the season on the trophy.
function Crown({ep,game,onDone}:{ep:any;game:any;onDone:()=>void}){
 const reduced=useReducedMotion(),t=useRef(new Animated.Value(0)).current,[burst,setBurst]=useState(0),insets=useSafeAreaInsets();
 useEffect(()=>{Animated.spring(t,{toValue:1,friction:5,tension:60,useNativeDriver:true}).start();const a=setTimeout(()=>{celebrateHaptic();setBurst(1);sound('menu-open');},250);return()=>clearTimeout(a);},[]);
 return <View style={{flex:1}}>
  <LinearGradient colors={['#4a3205','#1d1233','#050309']} style={StyleSheet.absoluteFill}/>
  <View style={[st.crown,{paddingTop:insets.top+60,paddingBottom:insets.bottom+30}]}>
   <Animated.View style={{transform:[{scale:t},{rotate:t.interpolate({inputRange:[0,1],outputRange:['-20deg','0deg']})}]}}>
    <View style={st.trophy}><Ionicons name="mic" size={92} color="#2a1a00"/></View>
   </Animated.View>
   <Rise delay={500} style={{alignItems:'center',gap:6}}>
    <Text style={st.crownKicker}>WINNER · SEASON {ep.season}</Text>
    <Text style={st.crownName}>{game.player?.name}</Text>
    <Text style={st.crownLine}>You beat {ep.stage==='final'?'four hundred hopefuls and eleven live acts':'everyone'} to win The Golden Mic, live from {ep.venue}.</Text>
   </Rise>
   <Rise delay={900} style={st.prize}>
    <PrizeRow icon="cash" text={`${usdShort(ep.result.prize)} prize money`}/>
    <PrizeRow icon="document-text" text={`A recording contract with ${ep.result.label}`}/>
    <PrizeRow icon="tv" text="A TV profile, calling you next week"/>
   </Rise>
   <View style={{flex:1}}/>
   <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();onDone();}} style={({pressed})=>[st.goldButton,{alignSelf:'stretch',transform:[{scale:pressed?.97:1}]}]}><Text style={st.goldButtonText}>Continue</Text></Pressable>
  </View>
  <Confetti fire={burst} origin={{x:.5,y:.28}} count={reduced?0:120} duration={3000}/>
 </View>;
}
const usdShort=(n:number)=>`$${Math.round(n).toLocaleString('en-US')}`;
function PrizeRow({icon,text}:{icon:keyof typeof Ionicons.glyphMap;text:string}){
 return <View style={st.prizeRow}><Ionicons name={icon} size={16} color={GOLD}/><Text style={st.prizeText}>{text}</Text></View>;
}

function Wrap({ep,game,onClose}:{ep:any;game:any;onClose:()=>void}){
 const insets=useSafeAreaInsets(),r=ep.rewards;
 const head:Record<string,string>={through:'Through to the live shows',cut:'Not this time',safe:'Safe for another week',saved:'Saved by the judges',out:'Voted off',sent:'Sent home in the sing-off',win:'Season winner',second:'Runner-up',third:'Third place'};
 return <Studio>
  <ScrollView style={{flex:1}} contentContainerStyle={{paddingTop:insets.top+40,paddingHorizontal:16,paddingBottom:20,gap:14}}>
   <Wordmark size={24}/>
   <Text style={st.wrapHead}>{head[ep.result.kind]}</Text>
   <Text style={st.wrapViewers}>{ep.viewers} million people watched {ep.title}{ep.theme&&ep.stage!=='final'?`: ${ep.theme}`:''}. About {r.fans.toLocaleString('en-US')} of them are new fans.</Text>
   <RewardPanel game={game} gains={r.gains} cash={r.cash} energy={r.energy} levelUps={r.levelUps}/>
   <View style={st.nextCard}><Ionicons name={ep.result.kind==='win'?'trophy':['through','safe','saved'].includes(ep.result.kind)?'calendar':'refresh'} size={18} color={GOLD}/><Text style={st.nextText}>{ep.next}</Text></View>
  </ScrollView>
  <View style={{paddingHorizontal:16,paddingTop:10,paddingBottom:insets.bottom+16}}>
   <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();onClose();}} style={({pressed})=>[st.goldButton,{transform:[{scale:pressed?.97:1}]}]}><Text style={st.goldButtonText}>Leave the studio</Text></Pressable>
  </View>
 </Studio>;
}

const c=StyleSheet.create({
 section:{fontSize:12,fontWeight:'900',letterSpacing:1.1,opacity:.9},
 card:{minHeight:196,borderRadius:22,overflow:'hidden',borderWidth:1.5,borderColor:GOLD+'88'},
 art:{position:'absolute',top:0,bottom:0,right:0,width:'52%'},
 words:{padding:16,paddingRight:'34%',gap:6},
 kicker:{flexDirection:'row',alignItems:'center',gap:6},
 dot:{width:7,height:7,borderRadius:4},
 kickerText:{color:'#e9dcff',fontSize:10,fontWeight:'900',letterSpacing:1.2,flexShrink:1},
 season:{color:GOLD_SOFT,fontSize:10,fontWeight:'900',letterSpacing:2.4,marginTop:-2},
 line:{color:'#ffffffd9',fontSize:12.5,lineHeight:17,fontWeight:'700'},
 ctaRow:{flexDirection:'row',alignItems:'center',gap:8,marginTop:4},
 cta:{flexDirection:'row',alignItems:'center',gap:2,paddingLeft:12,paddingRight:8,paddingVertical:7,borderRadius:13,backgroundColor:GOLD},
 ctaText:{color:'#2a1a00',fontSize:13,fontWeight:'900'},
 energy:{flexDirection:'row',alignItems:'center',gap:3},
 energyText:{color:GOLD_SOFT,fontSize:12,fontWeight:'900'},
 past:{color:'#b9acd9',fontSize:11,fontWeight:'800',marginTop:2},
});
const st=StyleSheet.create({
 beam:{position:'absolute',top:-80,width:150,height:'95%',marginLeft:-75,borderBottomLeftRadius:80,borderBottomRightRadius:80,opacity:.9},
 bug:{position:'absolute',left:14,right:14,flexDirection:'row',alignItems:'center',gap:8,zIndex:30},
 livePill:{flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:8,paddingVertical:4,borderRadius:6},
 liveDot:{width:6,height:6,borderRadius:3,backgroundColor:'#fff'},
 liveText:{color:'#fff',fontSize:10,fontWeight:'900',letterSpacing:1},
 bugWords:{paddingHorizontal:9,paddingVertical:3,borderRadius:6,backgroundColor:'#00000088',borderLeftWidth:3,borderLeftColor:GOLD,flexShrink:1},
 bugShow:{color:GOLD,fontSize:9,fontWeight:'900',letterSpacing:1.4},
 bugStage:{color:'#fff',fontSize:11,fontWeight:'900',letterSpacing:.6},
 titleWrap:{flexGrow:1,alignItems:'center',gap:22,paddingHorizontal:20},
 titleSeason:{color:GOLD_SOFT,fontSize:12,fontWeight:'900',letterSpacing:4},
 titleStage:{color:'#fff',fontSize:30,fontWeight:'900',textAlign:'center'},
 titleTheme:{color:GOLD,fontSize:17,fontWeight:'900',letterSpacing:1,textAlign:'center'},
 titleVenue:{color:'#b9acd9',fontSize:13,fontWeight:'800',textAlign:'center'},
 field:{alignSelf:'stretch',maxWidth:460,width:'100%',gap:10,padding:14,borderRadius:18,backgroundColor:'#ffffff0d',borderWidth:1,borderColor:'#ffffff1f'},
 fieldHead:{color:GOLD_SOFT,fontSize:11,fontWeight:'900',letterSpacing:1.6,textAlign:'center'},
 fieldGrid:{flexDirection:'row',flexWrap:'wrap',gap:6,justifyContent:'center'},
 act:{paddingHorizontal:10,paddingVertical:5,borderRadius:10,backgroundColor:'#ffffff12',maxWidth:'100%'},
 actYou:{backgroundColor:GOLD},
 actName:{color:'#efe8ff',fontSize:12,fontWeight:'800'},
 judgeRow:{flexDirection:'row',alignItems:'center',gap:12},
 judgeName:{color:'#fff',fontSize:15,fontWeight:'900'},
 judgeRole:{color:'#b9acd9',fontSize:12,fontWeight:'700'},
 goldButton:{borderRadius:20,paddingVertical:15,alignItems:'center',backgroundColor:GOLD,borderWidth:2,borderColor:'#fff3c4'},
 goldButtonText:{color:'#2a1a00',fontSize:17,fontWeight:'900',letterSpacing:.4},
 ghost:{paddingVertical:10,alignItems:'center'},
 ghostText:{color:'#b9acd9',fontSize:14,fontWeight:'800'},
 nameplate:{flexDirection:'row',alignItems:'center',gap:10,marginLeft:18,marginBottom:-6,alignSelf:'flex-start',paddingRight:16,paddingLeft:4,paddingVertical:4,borderRadius:40,backgroundColor:'#000000a0',borderWidth:1,borderColor:GOLD+'55'},
 nameplateName:{color:'#fff',fontSize:14,fontWeight:'900'},
 nameplateRole:{color:GOLD_SOFT,fontSize:12,fontWeight:'900'},
 initials:{width:54,height:54,borderRadius:27,backgroundColor:'#3b2f55',alignItems:'center',justifyContent:'center'},
 initialsText:{color:GOLD_SOFT,fontSize:18,fontWeight:'900'},
 pickHead:{color:'#fff',fontSize:26,fontWeight:'900'},
 pickSub:{color:'#c9bfe3',fontSize:13,lineHeight:18,fontWeight:'700'},
 song:{padding:14,gap:7,borderRadius:18,backgroundColor:'#ffffff10',borderWidth:1.5,borderColor:'#ffffff26'},
 songTags:{flexDirection:'row',alignItems:'center',gap:6},
 tag:{flexDirection:'row',alignItems:'center',gap:4,paddingHorizontal:8,paddingVertical:3,borderRadius:8,borderWidth:1,borderColor:GOLD+'55'},
 tagText:{color:GOLD_SOFT,fontSize:10.5,fontWeight:'900'},
 songTitle:{color:'#fff',fontSize:16,lineHeight:21,fontWeight:'900'},
 songDetail:{color:'#c9bfe3',fontSize:12.5,lineHeight:17,fontWeight:'700'},
 energyNote:{flexDirection:'row',alignItems:'center',gap:6,justifyContent:'center',paddingTop:4},
 energyNoteText:{color:'#c9bfe3',fontSize:12,fontWeight:'800'},
 lowerThird:{position:'absolute',left:16,right:16,flexDirection:'row',alignItems:'stretch',gap:10,padding:10,borderRadius:8,backgroundColor:'#0b0818d9'},
 lowerBar:{width:4,borderRadius:2,backgroundColor:GOLD},
 lowerName:{color:'#fff',fontSize:16,fontWeight:'900',letterSpacing:1},
 lowerSong:{color:GOLD_SOFT,fontSize:13,fontWeight:'800'},
 loading:{position:'absolute',top:'42%',alignSelf:'center',alignItems:'center',gap:10},
 loadingText:{color:'#fff',fontSize:15,fontWeight:'800'},
 desk:{position:'absolute',left:12,right:12,top:'22%',flexDirection:'row',justifyContent:'space-around',alignItems:'flex-end'},
 seat:{alignItems:'center',gap:6,paddingVertical:10,paddingHorizontal:8,borderRadius:18,width:'31%'},
 seatOn:{backgroundColor:'#ffffff12',borderWidth:1,borderColor:GOLD+'66'},
 seatName:{color:'#cfc6e6',fontSize:13,fontWeight:'900'},
 stamp:{position:'absolute',top:6,right:2,borderWidth:3,borderRadius:8,paddingHorizontal:6,paddingVertical:1,backgroundColor:'#0b0818cc'},
 stampText:{fontSize:16,fontWeight:'900',letterSpacing:1.5},
 board:{marginHorizontal:16,gap:6,padding:12,borderRadius:18,backgroundColor:'#0b0818cc',borderWidth:1,borderColor:'#ffffff1f'},
 boardRow:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:10,paddingVertical:7,borderRadius:10,backgroundColor:'#ffffff0a',borderWidth:1,borderColor:'transparent'},
 boardYou:{borderColor:GOLD+'99',backgroundColor:'#f2c14e14'},
 boardRank:{color:'#8a7fa8',fontSize:12,fontWeight:'900',width:16,textAlign:'right'},
 boardName:{flex:1,color:'#efe8ff',fontSize:13.5,fontWeight:'800'},
 boardTag:{fontSize:10,fontWeight:'900',letterSpacing:1,borderWidth:1,borderRadius:6,paddingHorizontal:6,paddingVertical:2,overflow:'hidden'},
 votes:{flexDirection:'row',gap:8,justifyContent:'center',paddingTop:6},
 vote:{flexDirection:'row',alignItems:'center',gap:6,paddingRight:10,paddingLeft:3,paddingVertical:3,borderRadius:20,backgroundColor:'#ffffff12',maxWidth:'33%'},
 voteText:{color:'#fff',fontSize:11,fontWeight:'800',flexShrink:1},
 crown:{flex:1,alignItems:'center',gap:20,paddingHorizontal:22},
 trophy:{width:150,height:150,borderRadius:75,backgroundColor:GOLD,alignItems:'center',justifyContent:'center',borderWidth:5,borderColor:'#fff3c4',shadowColor:GOLD,shadowOpacity:.9,shadowRadius:30,shadowOffset:{width:0,height:0},elevation:12},
 crownKicker:{color:GOLD,fontSize:13,fontWeight:'900',letterSpacing:3},
 crownName:{color:'#fff',fontSize:38,fontWeight:'900',textAlign:'center'},
 crownLine:{color:'#e6dcff',fontSize:14.5,lineHeight:20,fontWeight:'700',textAlign:'center',maxWidth:420},
 prize:{alignSelf:'stretch',maxWidth:420,width:'100%',gap:10,padding:16,borderRadius:18,backgroundColor:'#ffffff10',borderWidth:1,borderColor:GOLD+'44'},
 prizeRow:{flexDirection:'row',alignItems:'center',gap:10},
 prizeText:{color:'#fff',fontSize:14,fontWeight:'800',flex:1},
 wrapHead:{color:'#fff',fontSize:28,fontWeight:'900'},
 wrapViewers:{color:'#c9bfe3',fontSize:13.5,lineHeight:19,fontWeight:'700'},
 nextCard:{flexDirection:'row',gap:10,alignItems:'flex-start',padding:14,borderRadius:16,backgroundColor:'#ffffff10',borderWidth:1,borderColor:GOLD+'44'},
 nextText:{flex:1,color:'#fff',fontSize:14,lineHeight:20,fontWeight:'800'},
});
