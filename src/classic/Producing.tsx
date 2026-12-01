import {useEffect,useState,type ReactNode} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {useFonts} from 'expo-font';
import Text from '../CampaignText';
import TextInput from '../LocalizedTextInput';
import {LinearGradient} from '../RoundedLinearGradient';
import MusicCover from '../MusicCover';
import {Avatar} from './ep1/kit';
import {tapHaptic} from '../haptics';
import {sound} from '../audio';
import * as Producing from '../../strategy/classic-producing.js';
import {usd,short,type P} from './ui';

// Producing and writing for other artists, opened from the studio. Artists ask for a beat or a song; you take the
// session, they pay on delivery and put it out under their name, and you keep a few points of what it earns.
// The look is a late-night control room: a painted desk and booth (scripts/producing-art), ivory session sheets
// with gold rules, and the same type as the own-label screens.
const PR:any=Producing;
const ROOM=require('../../assets/producing/control-room.webp');
// Three painted desks for each kind of request, picked by the request so neighbouring cards don't match.
const DESKS:Record<string,any[]>={
 beat:[require('../../assets/producing/beat-1.webp'),require('../../assets/producing/beat-2.webp'),require('../../assets/producing/beat-3.webp')],
 write:[require('../../assets/producing/song-1.webp'),require('../../assets/producing/song-2.webp'),require('../../assets/producing/song-3.webp')],
};
const PAPER='#f8f1e4',SHEET='#fffaf0',INK='#2a1c24',MUTED='#8a6f62',GOLD='#b8913a',RULE='#dfc9a2',ALERT='#9a2f2a';
const KIND:Record<string,{ink:string;tag:string}>={beat:{ink:'#24456b',tag:'Wants a beat'},write:{ink:'#86325a',tag:'Wants a song'}};
const ROMAN=['I','II','III'];

type Fonts={display:any;serif:any;italic:any;bold:any;num:any};
function useStudioFonts():Fonts{
 const [ok]=useFonts({ImprintDisplay:require('../../assets/fonts/branding/Italiana-Regular.ttf'),ImprintSerif:require('../../assets/fonts/forbes/SourceSerif4-Regular.ttf'),
  ImprintSerifBold:require('../../assets/fonts/forbes/SourceSerif4-Bold.ttf'),ImprintHead:require('../../assets/fonts/forbes/PlayfairDisplay-Bold.ttf')});
 return ok?{display:{fontFamily:'ImprintDisplay'},serif:{fontFamily:'ImprintSerif'},italic:{fontFamily:'ImprintSerif',fontStyle:'italic'},bold:{fontFamily:'ImprintSerifBold'},num:{fontFamily:'ImprintHead'}}
  :{display:{fontFamily:'Georgia'},serif:{fontFamily:'Georgia'},italic:{fontFamily:'Georgia',fontStyle:'italic'},bold:{fontFamily:'Georgia',fontWeight:'700'},num:{fontFamily:'Georgia',fontWeight:'700'}};
}

// ---------- small pieces ----------
function Kicker({children,color=GOLD,style}:{children:string;color?:string;style?:any}){return <Text style={[x.kicker,{color},style]}>{children.toUpperCase()}</Text>;}
function Title({f,n,children,right}:{f:Fonts;n:number;children:string;right?:ReactNode}){
 return <View style={x.titleRow} accessibilityRole="header">
  <View style={{flex:1,flexDirection:'row',alignItems:'baseline',gap:10}}>
   <Text style={[f.display,x.numeral]}>{ROMAN[n-1]}.</Text>
   <Text style={[f.display,x.title]}>{children}</Text>
  </View>
  {right}
 </View>;
}
function Ledger({f,label,value}:{f:Fonts;label:string;value:string}){
 return <View style={x.ledgerRow} accessible accessibilityLabel={`${label} ${value}`}>
  <Text style={[f.italic,x.ledgerLabel]}>{label}</Text>
  <View style={x.leader}/>
  <Text style={[f.bold,x.ledgerValue]}>{value}</Text>
 </View>;
}
/** The studio's own buttons: a quiet outline, and an ink pill with gold lettering for the main action. */
function Btn({label,onPress,main,disabled,f}:{label:string;onPress:()=>void;main?:boolean;disabled?:boolean;f:Fonts}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled:!!disabled}} disabled={disabled} onPressIn={()=>sound('ui-click')} onPress={()=>{tapHaptic();onPress();}}
  style={({pressed})=>[x.btn,main?x.btnMain:x.btnQuiet,{opacity:disabled?.4:1,transform:[{scale:pressed?.97:1}]}]}>
  <Text style={[f.bold,x.btnText,{color:main?'#f3d995':INK}]}>{label}</Text>
 </Pressable>;
}
/** One choice in a session: a gold radio, its words, and what it costs on the right. */
function Choice({f,title,detail,side,selected,disabled,onPress}:{f:Fonts;title:string;detail:string;side?:string;selected:boolean;disabled?:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="radio" accessibilityState={{checked:selected,disabled:!!disabled}} accessibilityLabel={`${title}. ${detail}`} disabled={disabled} onPress={()=>{tapHaptic();onPress();}}
  style={[x.choice,selected&&x.choiceOn,disabled&&{opacity:.45}]}>
  <View style={[x.radio,selected&&x.radioOn]}>{selected?<View style={x.radioDot}/>:null}</View>
  <View style={{flex:1,gap:2}}><Text style={[f.bold,x.choiceTitle]}>{title}</Text><Text style={[f.serif,x.choiceDetail]}>{detail}</Text></View>
  {side?<Text style={[f.italic,x.choiceSide]}>{side}</Text>:null}
 </Pressable>;
}

// ---------- the hero ----------
function Hero({f,st}:{f:Fonts;st:any}){
 const stats=[[String(st.credits),'Credits'],[String(st.charted),'Hot 100'],[st.best?`#${st.best}`:'—','Best peak'],[st.earned>=1e4?`$${short(st.earned)}`:usd(st.earned),'From points']];
 return <View style={x.heroFrame}>
  <Image source={ROOM} style={x.heroArt} resizeMode="cover" accessible={false}/>
  <LinearGradient colors={['#0e0a1200','#0e0a12e6','#0e0a12']} locations={[0,.42,1]} style={x.heroShade}>
   <Kicker color="#e7c77e">Behind the board</Kicker>
   <Text style={[f.display,x.heroTitle]}>{st.name}</Text>
   <Text style={[f.serif,x.heroSub]}>{st.about}</Text>
   <View style={x.heroStats}>
    {stats.map(([v,l],i)=><View key={l} style={[x.heroStat,i>0&&x.heroStatRule]} accessible accessibilityLabel={`${l} ${v}`}>
     <Text style={[f.num,x.heroStatValue]} numberOfLines={1} adjustsFontSizeToFit>{v}</Text><Text style={x.heroStatLabel}>{l.toUpperCase()}</Text>
    </View>)}
   </View>
  </LinearGradient>
 </View>;
}
/** Where you stand among the five ranks, with what opens the next one. */
function Ladder({f,st}:{f:Fonts;st:any}){
 const ranks=PR.STANDINGS as any[];
 return <View style={x.ladder}>
  <View style={x.ladderTrack} accessible accessibilityLabel={`Rank ${st.rank+1} of ${ranks.length}: ${st.name}`}>
   <View style={x.ladderLine}/>
   <View style={[x.ladderLine,x.ladderLineOn,{width:`${st.rank/(ranks.length-1)*100}%`}]}/>
   {ranks.map((r,i)=><View key={r.name} style={[x.step,{left:`${i/(ranks.length-1)*100}%`},i<=st.rank&&x.stepDone,i===st.rank&&x.stepNow]}>{i===st.rank?<View style={x.stepCore}/>:null}</View>)}
  </View>
  <View style={x.ladderEnds}><Text style={[f.italic,x.ladderEnd]}>{ranks[0].name}</Text><Text style={[f.italic,x.ladderEnd]}>{ranks[ranks.length-1].name}</Text></View>
  {st.next?<Text style={[f.serif,x.next]}><Text style={[f.bold,{color:INK}]}>Next, {ranks[st.rank+1].name}. </Text>{st.next}</Text>
   :<Text style={[f.serif,x.next]}>You’re at the top. Anyone in the business will work with you.</Text>}
 </View>;
}

// ---------- a request ----------
function Brief({f,game,act,setToast,b,startOpen}:Pick<P,'game'|'act'|'setToast'>&{f:Fonts;b:any;startOpen?:boolean}){
 const [open,setOpen]=useState(!!startOpen),[effort,setEffort]=useState('day'),[approach,setApproach]=useState<string|null>(null);
 const npc=game.npcs.find((n:any)=>n.id===b.npcId)||{pronoun:'they',name:b.artist};
 const kinds=PR.APPROACHES[b.kind],fc=open?PR.sessionForecast(game,b.id,effort,approach):null;
 const k=KIND[b.kind]||KIND.beat,urgent=b.weeksLeft<=1;
 return <View style={x.sheet}>
  <View style={x.strip}>
   <Image source={(DESKS[b.kind]||DESKS.beat)[Math.abs(b.id|0)%3]} style={[StyleSheet.absoluteFill,{width:'100%',height:'100%'}]} resizeMode="cover" accessible={false}/>
   <LinearGradient colors={['#00000000','#0000004d']} style={StyleSheet.absoluteFill}/>
   <View style={[x.tag,{backgroundColor:k.ink}]}><Text style={x.tagText}>{k.tag.toUpperCase()}</Text></View>
  </View>
  <View style={x.sheetBody}>
   <View style={x.who}>
    <View style={x.avatarRing}><Avatar name={b.artist} celebId={b.celebId} size={64}/></View>
    <View style={{flex:1,gap:1,paddingTop:38}}>
     <Text style={[f.display,x.name]} numberOfLines={1} adjustsFontSizeToFit>{b.artist}</Text>
     <Kicker color={MUTED} style={{letterSpacing:1.4}}>{`${b.grade}-list · ${b.genre} · ${short(npc.fans||0)} fans`}</Kicker>
    </View>
   </View>
   <View style={x.quoteRow}>
    <Text style={[f.num,x.quoteMark,{color:k.ink}]} accessible={false}>“</Text>
    <Text style={[f.italic,x.quote]}>{b.line}</Text>
   </View>
   <View style={x.ledger}>
    <Ledger f={f} label="Pays on delivery" value={open?usd(PR.sessionFee(b,PR.EFFORTS[effort])):`Up to ${usd(PR.sessionFee(b,PR.EFFORTS.week))}`}/>
    <Ledger f={f} label={b.kind==='beat'?'Your producer points':'Your writer’s share'} value={`${b.points}% of what it earns`}/>
   </View>
   {!open?<>
    <View style={x.dueRow}>
     <View style={[x.due,urgent&&x.dueUrgent]}><Text style={[x.dueText,urgent&&{color:ALERT}]}>{urgent?'ANSWER THIS WEEK':`ANSWER WITHIN ${b.weeksLeft} WEEKS`}</Text></View>
    </View>
    <Text style={[f.serif,x.fine]}>The {b.points}% keeps paying every week the song is streamed, bought or played on the radio.</Text>
    <View style={x.actions}>
     <Btn f={f} label="Pass" onPress={()=>{const r=act(g=>PR.declineBrief(g,b.id));if(r)setToast(r.text);}}/>
     <Btn f={f} main label="Take the session" onPress={()=>setOpen(true)}/>
    </View>
   </>:<View style={{gap:14}}>
    <View style={x.rule}/>
    <View style={{gap:8}}>
     <Kicker>How long will you give it?</Kicker>
     {Object.entries(PR.EFFORTS).map(([id,e]:any)=><Choice key={id} f={f} title={e.name} detail={e.about} side={`${e.energy} energy · ${usd(PR.sessionFee(b,e))}`} selected={effort===id} disabled={game.energy.current<e.energy} onPress={()=>setEffort(id)}/>)}
    </View>
    <View style={{gap:8}}>
     <Kicker>{b.kind==='beat'?'What kind of beat?':'What kind of song?'}</Kicker>
     {Object.entries(kinds).map(([id,a]:any)=><Choice key={id} f={f} title={PR.say(a.name,npc)} detail={PR.say(a.about,npc)} selected={approach===id} onPress={()=>setApproach(id)}/>)}
    </View>
    {fc?.odds?<View style={x.forecast}><Text style={[f.display,x.forecastTitle]}>{fc.odds}</Text><Text style={[f.serif,x.fine]}>Based on {b.artist}’s audience and the record you’ll make. Every session you take makes your next one better.</Text></View>:null}
    {fc?.error&&approach?<Text accessibilityRole="alert" style={[f.serif,x.alert]}>{fc.error}</Text>:null}
    <View style={x.actions}>
     <Btn f={f} label="Not now" onPress={()=>{setOpen(false);setApproach(null);}}/>
     <Btn f={f} main disabled={!approach||!!fc?.error} label={PR.KINDS[b.kind].done} onPress={()=>{const r=act(g=>PR.produce(g,b.id,effort,approach));if(r)setToast(r.text);}}/>
    </View>
   </View>}
  </View>
 </View>;
}

// ---------- your tag ----------
function Tag({f,game,act,setToast,tag}:Pick<P,'game'|'act'|'setToast'>&{f:Fonts;tag:string}){
 const [v,setV]=useState(tag),dirty=v.trim()!==tag;
 return <View style={{gap:12}}>
  <Text style={[f.serif,x.note]}>A few words that play in the first seconds of every beat you make, so people know it’s yours before the first verse.</Text>
  <View style={x.tape}>
   <TextInput value={v} onChangeText={setV} maxLength={40} placeholder="Say it the way you’d say it in the booth" placeholderTextColor="#9a8468" style={[f.italic,x.input]} accessibilityLabel="Producer tag"/>
  </View>
  <View style={x.suggestions}>
   {PR.tagSuggestions(game).map((t:string)=><Pressable key={t} accessibilityRole="button" accessibilityLabel={`Use ${t}`} onPress={()=>{tapHaptic();setV(t);}} hitSlop={6}><Text style={[f.italic,x.suggestion]}>“{t}”</Text></Pressable>)}
  </View>
  {dirty?<View style={x.actions}><Btn f={f} main label={v.trim()?'Save tag':'Remove tag'} onPress={()=>{const r=act(g=>PR.setProducerTag(g,v));if(r!==undefined)setToast(v.trim()?`Your beats now open with “${v.trim()}”.`:'Your beats no longer open with a tag.');}}/></View>:null}
 </View>;
}

// ---------- your credits ----------
function Credit({f,c,last}:{f:Fonts;c:any;last:boolean}){
 const role=c.kind==='beat'?'Produced for':'Written for';
 return <View style={[x.credit,!last&&x.creditRule]}>
  <View style={x.coverWrap}><MusicCover item={{id:c.packageId,name:c.song,kind:'track'}} size={56}/></View>
  <View style={{flex:1,gap:2}}>
   <Text style={[f.bold,x.creditSong]} numberOfLines={1}>{c.song}</Text>
   <Text style={[f.italic,x.creditRole]} numberOfLines={1}>{role} {c.artist}{c.imprint?' · your label':''}</Text>
   <Text style={[x.creditStatus,c.position&&{color:'#24456b'}]} numberOfLines={1}>{c.status}</Text>
  </View>
  <View style={{alignItems:'flex-end',gap:1}}>
   {c.peak?<View style={x.peak}><Text style={[f.num,x.peakText]}>#{c.peak}</Text></View>:null}
   <Text style={[f.bold,x.earned]}>{c.earned?usd(c.earned):c.released?'$0':'—'}</Text>
   <Text style={x.earnedLabel}>{c.points}% POINTS</Text>
  </View>
 </View>;
}

export function ProducingScreen(props:P&{openFirst?:boolean}){
 const {game,act,setToast}=props,v=PR.producingView(game),st=v.standing,f=useStudioFonts();
 // The first visit after the update puts the first requests on the table.
 useEffect(()=>{if(v.needsBriefs)act(g=>{PR.refreshBriefs(g,{sure:true});});},[v.needsBriefs]);// eslint-disable-line react-hooks/exhaustive-deps
 return <ScrollView style={{backgroundColor:PAPER}} contentContainerStyle={{padding:16,paddingBottom:40,gap:26}}>
  <View style={{gap:16}}>
   <Hero f={f} st={st}/>
   <Ladder f={f} st={st}/>
  </View>
  <View style={{gap:14}}>
   <Title f={f} n={1} right={v.briefs.length?<Text style={[f.italic,x.count]}>{v.briefs.length===1?'1 call':`${v.briefs.length} calls`}</Text>:null}>Who’s asking</Title>
   {v.briefs.length?v.briefs.map((b:any,i:number)=><Brief key={b.id} f={f} game={game} act={act} setToast={setToast} b={b} startOpen={props.openFirst&&i===0}/>)
    :<View style={x.quiet}><Text style={[f.display,x.quietTitle]}>The phone is quiet</Text><Text style={[f.serif,x.fine,{textAlign:'center'}]}>Not every week brings a call. Bigger names call as your credits chart, but nobody more than one grade above your own fame. You can take one session a week.</Text></View>}
  </View>
  <View style={{gap:14}}>
   <Title f={f} n={2}>Your producer tag</Title>
   <Tag f={f} game={game} act={act} setToast={setToast} tag={v.tag}/>
  </View>
  <View style={{gap:6}}>
   <Title f={f} n={3} right={v.credits.length?<Text style={[f.italic,x.count]}>{v.credits.length===1?'1 song':`${v.credits.length} songs`}</Text>:null}>Your credits</Title>
   {v.credits.length?<View>{v.credits.slice(0,30).map((c:any,i:number,all:any[])=><Credit key={c.id} f={f} c={c} last={i===all.length-1}/>)}</View>
    :<Text style={[f.serif,x.note,{paddingTop:6}]}>Songs you make for other artists show up here, with where they are on the Hot 100 and what your points have paid.</Text>}
  </View>
 </ScrollView>;
}

const x=StyleSheet.create({
 kicker:{fontSize:10.5,fontWeight:'800',letterSpacing:2.2},
 titleRow:{flexDirection:'row',alignItems:'baseline',gap:8,borderBottomWidth:1,borderBottomColor:RULE,paddingBottom:8},
 numeral:{fontSize:22,color:GOLD},
 title:{fontSize:28,color:INK,flexShrink:1},
 count:{fontSize:14,color:MUTED},
 note:{fontSize:13.5,lineHeight:19,color:MUTED},
 fine:{fontSize:13,lineHeight:18,color:MUTED},
 alert:{fontSize:14,lineHeight:20,color:ALERT},
 rule:{height:1,backgroundColor:RULE},
 // hero
 heroFrame:{borderRadius:22,overflow:'hidden',backgroundColor:'#0e0a12',aspectRatio:.92,borderWidth:1,borderColor:'#c9a55a'},
 heroArt:{position:'absolute',left:0,right:0,top:0,width:'100%',height:'68%'},
 heroShade:{position:'absolute',left:0,right:0,bottom:0,top:'28%',justifyContent:'flex-end',padding:20,paddingBottom:16,gap:6},
 heroTitle:{fontSize:40,lineHeight:44,color:'#fff8e8'},
 heroSub:{fontSize:15,lineHeight:21,color:'#eedfc6'},
 heroStats:{flexDirection:'row',marginTop:12,borderTopWidth:StyleSheet.hairlineWidth*2,borderTopColor:'#f0d69266',paddingTop:12},
 heroStat:{flex:1,alignItems:'center',gap:3,paddingHorizontal:4},
 heroStatRule:{borderLeftWidth:StyleSheet.hairlineWidth*2,borderLeftColor:'#f0d69266'},
 heroStatValue:{fontSize:20,color:'#fff8e8'},
 heroStatLabel:{fontSize:9,fontWeight:'800',letterSpacing:1.3,color:'#f0d692cc',textAlign:'center'},
 // ladder
 ladder:{gap:8,paddingHorizontal:6},
 ladderTrack:{height:20,justifyContent:'center',marginHorizontal:8},
 ladderLine:{position:'absolute',left:0,right:0,height:2,backgroundColor:RULE},
 ladderLineOn:{right:undefined,backgroundColor:GOLD},
 step:{position:'absolute',width:14,height:14,marginLeft:-7,borderRadius:7,borderWidth:1.5,borderColor:RULE,backgroundColor:PAPER,alignItems:'center',justifyContent:'center'},
 stepDone:{borderColor:GOLD,backgroundColor:'#ecd9a6'},
 stepNow:{width:20,height:20,marginLeft:-10,borderRadius:10,borderWidth:2,backgroundColor:PAPER},
 stepCore:{width:10,height:10,borderRadius:5,backgroundColor:GOLD},
 ladderEnds:{flexDirection:'row',justifyContent:'space-between'},
 ladderEnd:{fontSize:11.5,color:MUTED},
 next:{fontSize:14,lineHeight:20,color:MUTED,marginTop:2},
 // a request
 sheet:{borderRadius:18,overflow:'hidden',backgroundColor:SHEET,borderWidth:1,borderColor:RULE,shadowColor:'#3a2418',shadowOpacity:.12,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:2},
 strip:{height:118,backgroundColor:'#1a1420',overflow:'hidden'},
 tag:{position:'absolute',right:12,top:12,paddingHorizontal:9,paddingVertical:4,borderRadius:3,borderWidth:1,borderColor:'#f0d69299'},
 tagText:{fontSize:10,fontWeight:'900',letterSpacing:1.6,color:'#fff8e8'},
 sheetBody:{paddingHorizontal:16,paddingBottom:16,gap:14},
 who:{flexDirection:'row',gap:12,marginTop:-34},
 avatarRing:{borderRadius:40,padding:3,backgroundColor:SHEET,borderWidth:1.5,borderColor:GOLD,alignSelf:'flex-start'},
 name:{fontSize:28,lineHeight:32,color:INK},
 quoteRow:{flexDirection:'row',gap:6},
 quoteMark:{fontSize:46,lineHeight:50,marginTop:-6},
 quote:{flex:1,fontSize:17,lineHeight:24,color:INK},
 ledger:{gap:9},
 ledgerRow:{flexDirection:'row',alignItems:'flex-end',gap:6},
 ledgerLabel:{fontSize:14.5,color:INK},
 leader:{flex:1,borderBottomWidth:1.5,borderStyle:'dotted',borderBottomColor:'#c8b08a',marginBottom:5},
 ledgerValue:{fontSize:14.5,color:INK},
 dueRow:{flexDirection:'row'},
 due:{paddingHorizontal:8,paddingVertical:3,borderRadius:3,borderWidth:1,borderColor:'#c8b08a'},
 dueUrgent:{borderColor:'#c98a80',backgroundColor:'#f7e4dc'},
 dueText:{fontSize:10,fontWeight:'900',letterSpacing:1.4,color:MUTED},
 actions:{flexDirection:'row',gap:10,justifyContent:'flex-end'},
 btn:{paddingHorizontal:18,paddingVertical:11,borderRadius:999,alignItems:'center',justifyContent:'center'},
 btnQuiet:{borderWidth:1.2,borderColor:'#bfa684'},
 btnMain:{backgroundColor:INK,borderWidth:1.2,borderColor:'#c9a55a',flexGrow:1,maxWidth:240},
 btnText:{fontSize:14.5,letterSpacing:.3},
 choice:{flexDirection:'row',alignItems:'center',gap:11,padding:12,borderRadius:12,borderWidth:1,borderColor:RULE,backgroundColor:'#fffdf7'},
 choiceOn:{borderColor:GOLD,backgroundColor:'#f8eccd'},
 radio:{width:20,height:20,borderRadius:10,borderWidth:1.5,borderColor:'#c8b08a',alignItems:'center',justifyContent:'center'},
 radioOn:{borderColor:GOLD},
 radioDot:{width:10,height:10,borderRadius:5,backgroundColor:GOLD},
 choiceTitle:{fontSize:14.5,color:INK},
 choiceDetail:{fontSize:12.5,lineHeight:17,color:MUTED},
 choiceSide:{fontSize:12,color:'#8a6a2a'},
 forecast:{padding:14,borderRadius:12,backgroundColor:'#eef1e4',borderWidth:1,borderColor:'#cdd6b4',gap:4},
 forecastTitle:{fontSize:20,color:'#3d5a2a'},
 quiet:{alignItems:'center',gap:8,paddingVertical:22,paddingHorizontal:18,borderRadius:18,borderWidth:1,borderStyle:'dashed',borderColor:RULE},
 quietTitle:{fontSize:24,color:INK},
 // your tag
 tape:{backgroundColor:'#efe2bb',paddingHorizontal:16,paddingVertical:4,transform:[{rotate:'-1deg'}],shadowColor:'#3a2418',shadowOpacity:.15,shadowRadius:3,shadowOffset:{width:0,height:2},elevation:1,marginHorizontal:6},
 input:{fontSize:17,color:INK,paddingVertical:10,textAlign:'center'},
 suggestions:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',columnGap:16,rowGap:4},
 suggestion:{fontSize:15,lineHeight:24,color:'#7a5a40'},
 // your credits
 credit:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12},
 creditRule:{borderBottomWidth:StyleSheet.hairlineWidth*2,borderBottomColor:RULE},
 coverWrap:{borderRadius:4,overflow:'hidden',borderWidth:1,borderColor:'#c9a55a'},
 creditSong:{fontSize:16,color:INK},
 creditRole:{fontSize:13,color:MUTED},
 creditStatus:{fontSize:11.5,fontWeight:'800',color:MUTED},
 peak:{paddingHorizontal:7,paddingVertical:1,borderRadius:3,backgroundColor:'#f3e4bd',borderWidth:1,borderColor:'#d9bd7a'},
 peakText:{fontSize:13,color:'#7a5520'},
 earned:{fontSize:15,color:'#3d5a2a'},
 earnedLabel:{fontSize:9,fontWeight:'800',letterSpacing:1,color:'#a08a76'},
});
