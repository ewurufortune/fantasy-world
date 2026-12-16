import {useState,type ReactNode} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {Ionicons} from '@expo/vector-icons';
import {tapHaptic} from '../../haptics';
import * as Stream from '../../../strategy/classic-stream.js';
import * as Big from '../../../strategy/classic-stream-big.js';
import * as Rivals from '../../../strategy/classic-stream-rivals.js';
import {pelicansReady} from '../../../strategy/classic-pelicans.js';
import type {P} from '../ui';
import {F,V} from './theme';
import {AmberButton,Face,GhostButton,Kicker,RoundButton} from './kit';
import {artFor} from './art';
import {celebFace} from '../ep1/kit';

// The Deeds tab: your hero's record. A picture and a handful of numbers: your Great Quest, your rival (only when
// someone has actually called you out) and the three realms whose banners you can ride under, each opening its Hall of
// Heroes (PlatformApp.tsx), where the rankings, last week's greatest deeds, oaths and great events live.
// No alert strips: a scandal plays as a scene after the deed that caused it (stream-moments.js CONTROVERSIES), a
// rival's call-out is answered inside its weekly scene, and a banishment shows in that realm's hall.
// (Internal ids twitch/youtube/kick are kept so saves and the engine keep working.)
const SR:any=Stream,BG:any=Big,RV:any=Rivals;
const fmt=(n:number)=>SR.fmt(n);
const usd=(n:number)=>`${SR.fmt(n)} gold`;
type Page='home'|'big'|'rival';
const APP_OF:Record<string,string>={twitch:'twitch',youtube:'ytchannel',kick:'kick'};
const ICON:Record<string,any>={twitch:require('../../../assets/apps/twitch.webp'),youtube:require('../../../assets/apps/youtube.png'),kick:require('../../../assets/apps/kick.webp')};

export function StreamHub({game,act,go,setToast}:P){
 const [page,setPage]=useState<Page>('home');
 let awards=false;try{awards=pelicansReady(game);}catch{}
 const v=SR.streamView(game,awards);
 const big=BG.bigView(game),rv=RV.rivalView(game);
 // Runs something that returns a line or {text, stream?} and says how it went.
 const run=(fn:(g:any)=>any)=>{const r=act(fn);if(!r||r===true)return r;
  const lines=[typeof r==='string'?r:r.text];if(r.stream)lines.push(SR.streamLine(r.stream));setToast(lines.filter(Boolean).join('\n'));return r;};
 const open=(p:Page)=>{tapHaptic();setPage(p);};
 const back=()=>setPage('home');

 if(page==='big')return <BigPage game={game} big={big} run={run} back={back} setToast={setToast}/>;
 if(page==='rival'&&rv.rival)return <Sub title="Rival" art="live.rival" back={back}>
  <RivalBody rv={rv} game={game} run={run}/>
  {rv.allies.length?<><Kicker style={{marginTop:24}}>Friends who ride with you</Kicker>
   <View style={st.faces}>{rv.allies.map((a:any)=><View key={a.id} style={st.faceCell}><Avatar id={a.id} name={a.name} size={48}/><Text style={st.faceName} numberOfLines={1}>{a.name}</Text></View>)}</View></>:null}
 </Sub>;

 // ---- the front ----
 const main=v.platforms.find((p:any)=>p.id===v.platform);
 const pct=v.next?Math.min(100,Math.round(v.total/v.next*100)):100;
 const planned=big.planned;
 const banned=SR.banned(game);
 return <View style={{flex:1}}><ScrollView contentContainerStyle={st.page} showsVerticalScrollIndicator={false}>
  <Pressable accessibilityRole="button" accessibilityLabel="The Great Quest" onPress={()=>open('big')} style={({pressed})=>[st.raised,pressed&&st.pressed]}>
   <Hero art={planned?`live.${planned.format}`:'live.subathon'} height={200} go>
    <Kicker color={planned?'#7FE3B4':V.onArt}>{planned?(planned.weeksLeft?`Great Quest · ${planned.weeksLeft} wk`:'Great Quest · this week'):'Great Quest'}</Kicker>
    <Text style={st.cardTitle}>{planned?planned.name:'Choose your Great Quest'}</Text>
    {planned?null:<Text style={st.heroSub}>A quest, a companion and a patron house</Text>}
    {planned?<View style={[st.bar,{marginTop:10}]}><View style={[st.fill,{width:`${Math.round(planned.hype/planned.max*100)}%`}]}/></View>:null}
    {planned?<Text style={st.heroSub}>{`Rumours ${planned.hype}/${planned.max}`}</Text>:null}
   </Hero>
  </Pressable>

  {rv.rival?<Pressable accessibilityRole="button" accessibilityLabel={`Rival: ${rv.rival.name}`} onPress={()=>open('rival')} style={({pressed})=>[st.raised,pressed&&st.pressed]}>
   <Hero art="live.rival" height={120} go>
    <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
     <Avatar id={rv.rival.id} name={rv.rival.name} size={48}/>
     <View style={{flex:1}}>
      <Kicker color="#FF9A8A">{rv.rival.status==='beef'?'Feud':'Called you out'}</Kicker>
      <Text style={[st.cardTitle,{fontSize:20,lineHeight:24}]} numberOfLines={1}>{rv.rival.name}</Text>
     </View>
    </View>
   </Hero>
  </Pressable>:null}

  <Kicker style={{marginTop:6}}>The realms · Hall of Heroes</Kicker>
  <View style={{gap:10}}>
   {v.platforms.map((p:any)=>{const on=p.id===v.platform;return <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.name}: ${fmt(p.followers)} ${p.unit}, rank ${p.rank}${on?', you ride under this banner':''}`}
    onPress={()=>{tapHaptic();go({name:APP_OF[p.id]});}} style={({pressed})=>[st.raised,st.chan,on&&{borderColor:p.color,borderWidth:2,borderBottomWidth:4},pressed&&st.pressed]}>
    <Image source={ICON[p.id]} style={st.chanIcon}/>
    <View style={{flex:1,minWidth:0}}>
     <Text style={st.chanName}>{p.name}</Text>
     <Text style={st.chanMeta} numberOfLines={1}>{`${fmt(p.followers)} ${p.unit} · #${p.rank}`}</Text>
    </View>
    {on?<View style={[st.liveTag,banned&&{backgroundColor:V.dim}]}><Text style={st.liveTagText}>{banned?'BANISHED':'⚑ YOUR BANNER'}</Text></View>:null}
    <Chevron/>
   </Pressable>;})}
  </View>
 </ScrollView>
  {/* Your numbers sit in a bar just above the dock (Fortune: "put them on top of the navigational bar"). */}
  <View style={st.numBar}>
   <View style={{flex:1,minWidth:0}} accessible accessibilityLabel={`${fmt(v.total)} bannermen${v.next?`, ${fmt(v.next-v.total)} more to reach ${fmt(v.next)}`:''}`}>
    <View style={st.liveRow}><Text style={st.sigil}>⚑</Text><Text numberOfLines={1} style={st.numBig}>{fmt(v.total)}<Text style={st.numUnit}> bannermen</Text></Text></View>
    <View style={[st.bar,{marginTop:6}]}><View style={[st.fill,{width:`${pct}%`}]}/></View>
    <Text numberOfLines={1} style={st.numSub}>{v.next?`${fmt(v.next-v.total)} to ${fmt(v.next)}`:'bannermen'}</Text>
   </View>
   <Pressable accessibilityRole="button" accessibilityLabel={`You ride under ${main.name}’s banner. Open the Hall of Heroes`} onPress={()=>{tapHaptic();go({name:APP_OF[main.id]});}} style={({pressed})=>[st.chipP,{borderColor:main.color,backgroundColor:V.velvet},pressed&&{opacity:.7}]}>
    <View style={{flexDirection:'row',alignItems:'center',gap:5}}><View style={[st.pdot,{backgroundColor:main.color}]}/><Text style={[st.pname,{flex:0,fontSize:11.5,color:V.moon}]}>{main.name}</Text></View>
    <Text style={st.pnum}>{fmt(main.followers)} <Text style={st.prank}>{`#${main.rank}`}</Text></Text>
   </Pressable>
  </View>
 </View>;
}

// ---- the Big Stream page ----
function BigPage({game,big,run,back,setToast}:{game:any;big:any;run:(fn:(g:any)=>any)=>any;back:()=>void;setToast:(t:string)=>void}){
 const [format,setFormat]=useState<string>(big.formats.find((f:any)=>!f.locked&&f.id!=='premiere')?.id||'premiere');
 const [guest,setGuest]=useState<string|null>(null);
 const [sponsor,setSponsor]=useState<string>('none');
 const p=big.planned;
 if(p)return <Sub title={p.name} art={`live.${p.format}`} back={back}>
  <Kicker color={V.cyan}>{p.weeksLeft?`Sets out in ${p.weeksLeft} week${p.weeksLeft>1?'s':''}`:'Sets out at Next Week'}</Kicker>
  <Text style={st.bigNum}>{`${p.hype}/${p.max}`}</Text>
  <Text style={st.muted}>Rumours. Every deed spreads them.</Text>
  <View style={[st.bar,{marginTop:12}]}><View style={[st.fill,{width:`${Math.round(p.hype/p.max*100)}%`}]}/></View>
  <View style={{marginTop:24}}>
   {p.guest?<Row label="Companion" value={p.guest.name}/>:null}
   <Row label="Patron" value={p.sponsor==='none'?'None':p.sponsorName.replace(/^An? /,'')}/>
  </View>
  <GhostButton label="Call it off" onPress={()=>run(g=>BG.cancelBigStream(g))} style={{marginTop:24}}/>
 </Sub>;
 const f=big.formats.find((x:any)=>x.id===format)||big.formats[0];
 const g=big.guests.find((x:any)=>x.id===guest)||null;
 const sp=big.sponsors.find((x:any)=>x.id===sponsor)||big.sponsors[0];
 const bill=f.cost+(g?g.fee:0)-sp.amount;
 return <View style={{flex:1}}>
  <ScrollView contentContainerStyle={[st.page,{paddingBottom:120}]} showsVerticalScrollIndicator={false}>
   <View style={st.topBar}><RoundButton onPress={back}/><Text style={st.topTitle}>Great Quest</Text></View>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10,paddingRight:16}} style={{marginHorizontal:-16,paddingLeft:16}}>
    {big.formats.map((x:any)=>{const on=x.id===format;return <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{selected:on}} accessibilityLabel={x.name}
     onPress={()=>{tapHaptic();if(x.locked)setToast(x.locked);else setFormat(x.id);}} style={[st.fmt,on&&st.fmtOn,x.locked&&{opacity:.4}]}>
     <Art name={`live.${x.id}`} style={st.fill100}/>
     <LinearGradient colors={['rgba(16,17,19,0)','rgba(16,17,19,.92)']} style={StyleSheet.absoluteFill}/>
     <View style={st.fmtText}>
      <Text style={st.fmtName}>{x.name}</Text>
      <Text style={st.fmtMeta}>{x.locked?`🔒 ${fmt(x.at)} bannermen`:`${x.prep} wk · ${usd(x.cost)}`}</Text>
     </View>
    </Pressable>;})}
   </ScrollView>

   <Kicker style={{marginTop:24}}>Companion</Kicker>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:16,paddingRight:16}} style={{marginHorizontal:-16,paddingLeft:16,marginTop:12}}>
    <Pressable accessibilityRole="radio" accessibilityState={{selected:!guest}} onPress={()=>{tapHaptic();setGuest(null);}} style={st.faceCell}>
     <View style={[st.noGuest,!guest&&{borderColor:V.cyan}]}><Text style={st.noGuestText}>—</Text></View>
     <Text style={st.faceName}>Alone</Text><Text style={st.faceMeta}>Free</Text>
    </Pressable>
    {big.guests.map((x:any)=><Pressable key={x.id} accessibilityRole="radio" accessibilityState={{selected:x.id===guest}} accessibilityLabel={x.name}
     onPress={()=>{tapHaptic();if(x.reach)setGuest(x.id);else setToast(`${x.name} says you’re not big enough yet.`);}} style={[st.faceCell,!x.reach&&{opacity:.4}]}>
     <Avatar id={x.id} name={x.name} size={56} on={x.id===guest}/>
     <Text style={st.faceName} numberOfLines={1}>{x.name}</Text><Text style={st.faceMeta}>{x.reach?usd(x.fee):'🔒'}</Text>
    </Pressable>)}
   </ScrollView>

   <Kicker style={{marginTop:24}}>Patron</Kicker>
   <View style={{marginTop:8}}>
    {big.sponsors.map((x:any)=>{const on=x.id===sponsor;return <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{selected:on}} onPress={()=>{tapHaptic();setSponsor(x.id);}} style={st.optRow}>
     <View style={[st.radio,on&&st.radioOn]}/>
     <Text style={[st.optName,on&&{color:V.moon}]}>{x.id==='none'?'None':x.name.replace(/^An? /,'').replace(/^./,(c:string)=>c.toUpperCase())}</Text>
     {x.heat?<Text style={st.warn}>angers your bannermen</Text>:null}
     <Text style={st.optVal}>{x.amount?`+${usd(x.amount)}`:''}</Text>
    </Pressable>;})}
   </View>
  </ScrollView>
  <View style={st.dock}>
   <View><Text style={st.dockLabel}>{bill>=0?'Cost':'You make'}</Text><Text style={st.dockVal}>{usd(Math.abs(bill))}</Text></View>
   <AmberButton label="Set out" onPress={()=>run(gm=>BG.planBigStream(gm,{format:f.id,guest,sponsor}))} style={{flex:1}}/>
  </View>
 </View>;
}

function RivalBody({rv,game,run}:{rv:any;game:any;run:(fn:(g:any)=>any)=>any}){
 const r=rv.rival,mine=game.stream.followers[r.platform]||0,top=Math.max(r.followers,mine,1);
 return <>
  <View style={st.rivalHead}><Avatar id={r.id} name={r.name} size={64}/><View style={{flex:1}}>
   <Kicker color={V.pink}>{r.status==='beef'?'Feud':'Called you out'}</Kicker>
   <Text style={st.cardTitle}>{r.name}</Text>
  </View></View>
  <View style={{marginTop:20,gap:12}}>
   <Versus label={r.name} n={r.followers} of={top} color={V.pink}/>
   <Versus label="You" n={mine} of={top} color={V.cyan}/>
  </View>
  <View style={{gap:10,marginTop:24}}>
   {r.status!=='beef'?<AmberButton label="Answer them" onPress={()=>run(g=>RV.answerRival(g,'clapback'))}/>:null}
   <GhostButton label={`Make up · ${Math.round(r.makeUp*100)}%`} onPress={()=>run(g=>RV.answerRival(g,'makeup'))}/>
   <GhostButton label="Let it go" onPress={()=>run(g=>RV.answerRival(g,'ignore'))}/>
  </View>
 </>;
}

// ---- pieces ----
const cap=(t:string)=>t?t[0].toUpperCase()+t.slice(1):t;
function Art({name,style}:{name:string;style?:any}){
 const a=artFor(name);
 return a?.image?<Image source={a.image} resizeMode="cover" style={style}/>:<View style={[style,{backgroundColor:V.plush}]}/>;
}
function Hero({art,height,children,go}:{art:string;height:number;children:ReactNode;go?:boolean}){
 return <View style={[st.hero,{height},go&&{borderRadius:13}]}>
  <Art name={art} style={st.fill100}/>
  <LinearGradient colors={['rgba(16,17,19,0)','rgba(16,17,19,.35)','rgba(16,17,19,.95)']} locations={[0,.45,1]} style={StyleSheet.absoluteFill}/>
  <View style={[st.heroText,go&&{paddingRight:60}]}>{children}</View>
  {go?<Chevron light style={{position:'absolute',right:14,bottom:16}}/>:null}
 </View>;
}
/** The round arrow that marks a card you can open. */
function Chevron({style,light}:{style?:any;light?:boolean}){
 return <View style={[st.chev,light&&{backgroundColor:'rgba(255,255,255,.2)',borderColor:'rgba(255,255,255,.35)'},style]}><Ionicons name="chevron-forward" size={16} color={light?V.onArt:V.moon}/></View>;
}
function Sub({title,art,back,children}:{title:string;art:string;back:()=>void;children:ReactNode}){
 return <ScrollView contentContainerStyle={st.page} showsVerticalScrollIndicator={false}>
  <View style={[st.hero,{height:200}]}>
   <Art name={art} style={st.fill100}/>
   <LinearGradient colors={['rgba(16,17,19,.25)','rgba(16,17,19,0)','rgba(16,17,19,.95)']} locations={[0,.4,1]} style={StyleSheet.absoluteFill}/>
   <View style={{position:'absolute',top:12,left:12}}><RoundButton onPress={back}/></View>
   <View style={st.heroText}><Text style={st.subTitle}>{title}</Text></View>
  </View>
  <View style={{paddingHorizontal:4}}>{children}</View>
 </ScrollView>;
}
function Row({label,value,sub,progress,live}:{label:string;value:string;sub?:string;progress?:number;live?:boolean}){
 return <View style={st.row}>
  <View style={{flex:1}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:8}}>{live?<View style={[st.dot,{width:7,height:7}]}/>:null}<Text style={st.rowLabel}>{label}</Text></View>
   {sub?<Text style={st.muted}>{sub}</Text>:null}
   {progress!=null?<View style={[st.bar,{marginTop:8,height:4}]}><View style={[st.fill,{width:`${Math.round(progress*100)}%`,height:4}]}/></View>:null}
  </View>
  <Text style={st.rowValue}>{value}</Text>
 </View>;
}
function Versus({label,n,of,color}:{label:string;n:number;of:number;color:string}){
 return <View>
  <View style={{flexDirection:'row',justifyContent:'space-between'}}><Text style={st.muted}>{label}</Text><Text style={st.chartNum}>{fmt(n)}</Text></View>
  <View style={[st.bar,{marginTop:6}]}><View style={[st.fill,{width:`${Math.max(2,Math.round(n/of*100))}%`,backgroundColor:color}]}/></View>
 </View>;
}
/** A person's baked face, or their initials. */
function Avatar({id,name,size=40,on}:{id?:string;name:string;size?:number;on?:boolean}){
 const face=id?celebFace(name,id):null;
 if(!face)return <Face id={id} name={name} size={size} on={on}/>;
 return <View style={{width:size,height:size,borderRadius:size/2,overflow:'hidden',borderWidth:1.5,borderColor:on?V.cyan:'rgba(23,25,29,.21)',backgroundColor:V.plush}}>
  <Image source={face} style={{width:'100%',height:'100%'}}/>
 </View>;
}

const st=StyleSheet.create({
 page:{padding:16,paddingBottom:44,gap:14},
 // A picture filling its card. Width and height spelled out: on the web an Image otherwise takes its file's own size.
 fill100:{position:'absolute',top:0,left:0,width:'100%',height:'100%'},
 hero:{borderRadius:16,overflow:'hidden',backgroundColor:V.velvet,justifyContent:'flex-end'},
 heroText:{padding:16},
 summary:{paddingHorizontal:4,paddingTop:4,paddingBottom:6},
 liveRow:{flexDirection:'row',alignItems:'center',gap:8},
 dot:{width:8,height:8,borderRadius:4,backgroundColor:V.pink},
 sigil:{fontFamily:F.caps,fontSize:15,color:V.amberDeep},
 liveText:{fontFamily:F.mono,fontSize:11,letterSpacing:1.4,color:V.moon},
 heroNum:{fontFamily:F.heavy,fontSize:52,lineHeight:58,letterSpacing:-1.5,color:V.moon,marginTop:4,fontVariant:['tabular-nums']},
 heroSub:{fontFamily:F.mono,fontSize:12,color:V.onArtSoft,marginTop:4},
 bar:{height:6,borderRadius:3,backgroundColor:'rgba(23,25,29,.10)',marginTop:12,overflow:'hidden'},
 fill:{height:6,borderRadius:3,backgroundColor:V.cyan},
 platforms:{flexDirection:'row',gap:10},
 numBar:{flexDirection:'row',alignItems:'center',gap:8,marginHorizontal:10,marginBottom:8,padding:10,borderRadius:18,backgroundColor:V.velvet,
  shadowColor:'#101828',shadowOpacity:.12,shadowRadius:12,shadowOffset:{width:0,height:4},elevation:4},
 numBig:{fontFamily:F.heavy,fontSize:20,letterSpacing:-.4,color:V.moon,fontVariant:['tabular-nums']},
 numUnit:{fontFamily:F.semi,fontSize:12,letterSpacing:0,color:V.mute},
 numSub:{fontFamily:F.mono,fontSize:10.5,color:V.mute,marginTop:4},
 chipP:{paddingVertical:7,paddingHorizontal:9,borderRadius:12,borderWidth:1.5,borderColor:V.hair,backgroundColor:V.water,gap:2},
 platform:{flex:1,flexDirection:'row',alignItems:'center',gap:8,borderRadius:12,borderWidth:1.5,borderColor:V.hair,paddingVertical:12,paddingHorizontal:12,backgroundColor:V.velvet},
 platformOn:{backgroundColor:V.velvet,borderWidth:2,marginTop:3},
 pdot:{width:8,height:8,borderRadius:4},
 pname:{fontFamily:F.caps,fontSize:13,color:V.chrome,flex:1},
 pnum:{fontFamily:F.mono,fontSize:14,color:V.moon},
 prank:{fontFamily:F.mono,fontSize:11,color:V.mute},
 alert:{flexDirection:'row',alignItems:'center',gap:10,borderRadius:12,backgroundColor:'#FCE8E4',paddingVertical:10,paddingHorizontal:14},
 alertText:{fontFamily:F.caps,fontSize:14,color:V.pinkCore,flex:1},
 alertBtn:{borderRadius:8,borderWidth:1,borderColor:'rgba(155,42,26,.35)',paddingVertical:6,paddingHorizontal:10},
 alertBtnText:{fontFamily:F.caps,fontSize:12,color:V.pinkCore},
 cardTitle:{fontFamily:F.heavy,fontSize:24,lineHeight:28,letterSpacing:-.5,color:V.onArt,marginTop:4},
 subTitle:{fontFamily:F.heavy,fontSize:30,lineHeight:34,letterSpacing:-.7,color:V.onArt},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:10},
 tile:{flexBasis:'47%',flexGrow:1,borderRadius:14,overflow:'hidden',backgroundColor:V.plush},
 // Anything you can tap stands up off the page: a lit top edge, a dark lip underneath and a shadow. It sinks when pressed.
 raised:{borderRadius:16,borderWidth:1,borderColor:'rgba(23,25,29,.11)',borderBottomWidth:4,borderBottomColor:V.lip,backgroundColor:V.plush,
  shadowColor:'#2A2018',shadowOpacity:.12,shadowRadius:10,shadowOffset:{width:0,height:6},elevation:6},
 pressed:{transform:[{translateY:3}],borderBottomWidth:1,shadowOpacity:.2,marginBottom:3},
 chev:{width:28,height:28,borderRadius:14,backgroundColor:'rgba(23,25,29,.11)',borderWidth:1,borderColor:'rgba(23,25,29,.15)',alignItems:'center',justifyContent:'center'},
 tileArt:{width:'100%',height:86},
 tileText:{padding:12,flexDirection:'row',alignItems:'center',gap:8},
 tileLabel:{fontFamily:F.mono,fontSize:10.5,letterSpacing:1.1,textTransform:'uppercase',color:V.chrome},
 tileValue:{fontFamily:F.caps,fontSize:16,color:V.moon},
 chan:{flexDirection:'row',alignItems:'center',gap:12,padding:12,backgroundColor:V.velvet},
 chanIcon:{width:44,height:44,borderRadius:11},
 chanName:{fontFamily:F.caps,fontSize:16,color:V.moon},
 chanMeta:{fontFamily:F.mono,fontSize:12,color:V.chrome,marginTop:2},
 liveTag:{borderRadius:4,backgroundColor:V.moon,borderWidth:1,borderColor:V.amber,paddingHorizontal:7,paddingVertical:4},
 liveTagText:{fontFamily:F.mono,fontSize:9.5,letterSpacing:.6,color:'#E9C46A'},
 faces:{flexDirection:'row',gap:16,marginTop:12,flexWrap:'wrap'},
 faceCell:{width:72,alignItems:'center',gap:4},
 faceName:{fontFamily:F.semi,fontSize:12,color:V.moon,textAlign:'center'},
 faceMeta:{fontFamily:F.mono,fontSize:11,color:V.mute},
 noGuest:{width:56,height:56,borderRadius:28,borderWidth:1.5,borderColor:'rgba(23,25,29,.21)',alignItems:'center',justifyContent:'center',backgroundColor:V.plush},
 noGuestText:{fontFamily:F.caps,fontSize:18,color:V.chrome},
 row:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:14,borderBottomWidth:1,borderColor:V.hair},
 rowLabel:{fontFamily:F.semi,fontSize:15,color:V.moon},
 rowValue:{fontFamily:F.mono,fontSize:14,color:V.cyan},
 muted:{fontFamily:F.body,fontSize:13,lineHeight:18,color:V.mute,marginTop:2},
 chartRow:{flexDirection:'row',alignItems:'center',gap:12},
 rank:{fontFamily:F.mono,fontSize:14,color:V.chrome,width:24,textAlign:'right'},
 chartNum:{fontFamily:F.mono,fontSize:13,color:V.chrome},
 rivalHead:{flexDirection:'row',alignItems:'center',gap:14,marginTop:4},
 bigNum:{fontFamily:F.heavy,fontSize:44,lineHeight:50,color:V.moon,marginTop:8},
 topBar:{flexDirection:'row',alignItems:'center',gap:12},
 topTitle:{fontFamily:F.heavy,fontSize:24,color:V.moon},
 fmt:{width:200,height:240,borderRadius:16,overflow:'hidden',borderWidth:2,borderColor:'transparent',backgroundColor:V.velvet,justifyContent:'flex-end'},
 fmtOn:{borderColor:V.cyan},
 fmtText:{padding:14,gap:4},
 fmtName:{fontFamily:F.heavy,fontSize:18,lineHeight:22,color:V.onArt},
 fmtMeta:{fontFamily:F.mono,fontSize:11.5,color:V.onArtSoft},
 optRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:13,borderBottomWidth:1,borderColor:V.hair},
 radio:{width:18,height:18,borderRadius:9,borderWidth:1.5,borderColor:V.dim},
 radioOn:{borderColor:V.cyan,backgroundColor:V.cyan},
 optName:{fontFamily:F.semi,fontSize:15,color:V.chrome,flex:1},
 optVal:{fontFamily:F.mono,fontSize:13,color:V.cyan},
 warn:{fontFamily:F.mono,fontSize:10.5,color:V.pink},
 dock:{position:'absolute',left:0,right:0,bottom:0,flexDirection:'row',alignItems:'center',gap:16,padding:16,paddingBottom:24,backgroundColor:V.midnight,borderTopWidth:1,borderColor:V.hair},
 dockLabel:{fontFamily:F.mono,fontSize:10.5,letterSpacing:1.1,textTransform:'uppercase',color:V.chrome},
 dockVal:{fontFamily:F.heavy,fontSize:22,color:V.moon},
});
