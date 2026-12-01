import {useEffect,useRef,useState} from 'react';
import {Animated,Easing,ScrollView,Share,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import Cover from '../../MusicCover';
import {sound} from '../../audio';
import {tapHaptic} from '../../haptics';
import {Confetti,CountUp,Rise,SplitBar,SPLIT_COLORS,useReducedMotion} from './fx';
import {BB,b,Banner,BBButton,IssueBar,Masthead,MOVE_ARROW,moveColor,useBillboardStyle} from './billboard';
import {compact} from '../../../strategy/classic-chart-moments.js';

// Chart reveal day: a countdown, then the chart lands one spot at a time from the bottom up.
// It is drawn as a page of the in-game Billboard app (Hot100 in MusicBusiness.tsx), in the
// player's chosen classic or modern chart style. The player's entry gets its own beat
// (badge, glow, confetti), then becomes a stats-account post.

type Row={id:string;rank:number;name:string;artist:string;last:number|null;peak:number;weeks:number;movement:string;owned:boolean;units:number};
export type Reveal={chart:string;chartType:string;week:number;when?:string;rows:Row[];focus:any;post:any;celebrate:boolean};

const STEP=430,FOCUS_HOLD=1900;
export function ChartReveal({reveal,onDone}:{reveal:Reveal;onDone:()=>void}){
 const reduced=useReducedMotion(),modern=useBillboardStyle()==='modern';
 const order=[...reveal.rows].sort((a,b)=>b.rank-a.rank);
 const [count,setCount]=useState(reduced?0:3),[shown,setShown]=useState(reduced?order.length:0),[phase,setPhase]=useState<'count'|'reveal'|'done'|'post'>(reduced?'done':'count'),[burst,setBurst]=useState(0);
 const timers=useRef<ReturnType<typeof setTimeout>[]>([]);
 const later=(fn:()=>void,ms:number)=>{timers.current.push(setTimeout(fn,ms));};
 useEffect(()=>()=>timers.current.forEach(clearTimeout),[]);
 // Countdown 3, 2, 1.
 useEffect(()=>{
  if(phase!=='count')return;
  if(count===0){setPhase('reveal');return;}
  sound('task-progress-tick');tapHaptic('selection');
  later(()=>setCount(count-1),620);
 },[count,phase]);
 // Reveal one spot at a time; the closer to #1, the longer the wait.
 useEffect(()=>{
  if(phase!=='reveal')return;
  if(shown>=order.length){later(()=>setPhase('done'),500);return;}
  const next=order[shown];
  const wait=shown===0?150:STEP+(next.rank<=3?260:0)+(next.owned?380:0);
  later(()=>{
   setShown(shown+1);
   if(next.owned){sound('reward');if(reveal.celebrate)setBurst(b=>b+1);}else{sound('task-progress-tick');tapHaptic('selection');}
  },wait);
 },[shown,phase]);
 const skip=()=>{timers.current.forEach(clearTimeout);timers.current=[];setCount(0);setShown(order.length);setPhase('done');};
 const focusShown=shown>order.findIndex(r=>r.owned);
 const ranks=reveal.rows.map(r=>r.rank),range=Math.min(...ranks)===1?`TOP ${ranks.length}`:`#${Math.min(...ranks)} – #${Math.max(...ranks)}`;
 const title=reveal.chart.toUpperCase(),album=reveal.chartType==='Album';

 return <View style={r.root}>
  <Masthead modern={modern} right={<Text style={[r.mastLabel,modern&&{color:BB.ink}]}>CHART REVEAL</Text>}/>
  <Banner title={title} small={title.length>8} right={<Text style={r.range}>{range}</Text>}/>
  <IssueBar modern={modern} left={`${(reveal.when||`Week ${reveal.week}`).toUpperCase()} · NEW THIS WEEK`} right={phase==='post'?'THE POST':phase==='done'?'FINAL':'REVEALING…'}/>
  {phase==='post'?<ScrollView style={{flex:1,backgroundColor:'#f2f2f2'}} contentContainerStyle={{padding:14,gap:14}}><ChartPost reveal={reveal}/></ScrollView>:<>
   {!modern?<View style={b.columns}><Text style={[b.colLabel,{flex:1,textAlign:'left'}]}>THIS WEEK</Text><Text style={b.colLabel}>LAST{'\n'}WEEK</Text><Text style={b.colLabel}>PEAK{'\n'}POS.</Text><Text style={b.colLabel}>WKS ON{'\n'}CHART</Text></View>:null}
   <ScrollView style={{flex:1}} contentContainerStyle={{flexGrow:1}}>
    {reveal.rows.map(row=>{const idx=order.findIndex(o=>o.id===row.id);return <Slot key={row.id} row={row} revealed={idx<shown} focus={row.owned} reveal={reveal} modern={modern} album={album}/>;})}
   </ScrollView>
  </>}
  {phase==='count'&&count>0?<CountdownNumber key={count} n={count}/>:null}
  <Confetti fire={burst} origin={{x:.5,y:.45}} count={60}/>
  <View style={r.footer}>
   {phase==='post'?<>
    <BBButton label="Share" onPress={()=>{tapHaptic();void Share.share({message:`${reveal.post.text}\n\n${reveal.post.facts.join(' · ')}`}).catch(()=>{});}}/>
    <BBButton label="Continue" primary onPress={()=>{tapHaptic();onDone();}}/>
   </>:phase==='done'?<>
    <BBButton label="Close" onPress={()=>{tapHaptic();onDone();}}/>
    <BBButton label={focusShown?'See the post ›':'Continue'} primary onPress={()=>{tapHaptic();sound('confirm');setPhase('post');}}/>
   </>:<BBButton label="Skip" onPress={()=>{tapHaptic();skip();}}/>}
  </View>
 </View>;
}

function CountdownNumber({n}:{n:number}){
 const t=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.timing(t,{toValue:1,duration:600,easing:Easing.out(Easing.quad),useNativeDriver:true}).start();},[]);
 return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{alignItems:'center',justifyContent:'center',zIndex:40}]}>
  <Animated.View style={[r.countBox,{opacity:t.interpolate({inputRange:[0,.2,.75,1],outputRange:[0,1,1,0]}),transform:[{scale:t.interpolate({inputRange:[0,.2,1],outputRange:[1.8,1,.85]})}]}]}>
   <Text style={r.count}>{n}</Text>
  </Animated.View>
 </View>;
}

// Rank cell, the same as the Billboard app: rank over its movement arrow, then the cover.
function RankCell({row,modern,album,revealed}:{row:Row;modern:boolean;album:boolean;revealed:boolean}){
 return <View style={[r.rankCell,modern&&r.rankModern]}>
  <View style={{width:modern?36:32,alignItems:'center',justifyContent:'center',gap:3}}>
   <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.6} style={[r.rankText,{fontSize:row.rank>=100?17:21},modern&&{color:BB.ink}]}>{row.rank}</Text>
   {revealed?<Text accessibilityLabel={row.movement==='up'?'Up':row.movement==='down'?'Down':row.movement==='same'?'No change':row.movement==='new'?'New entry':'Re-entry'} style={[r.arrow,{fontSize:['new','reentry'].includes(row.movement)?7:23,color:moveColor(row.movement)}]}>{MOVE_ARROW[row.movement]||'—'}</Text>:null}
  </View>
  {!modern?(revealed?<Cover item={{id:row.id,name:row.name,kind:album?'album':'track'}} size={48}/>:<View style={r.coverMask}/>):null}
 </View>;
}

function Slot({row,revealed,focus,reveal,modern,album}:{row:Row;revealed:boolean;focus:boolean;reveal:Reveal;modern:boolean;album:boolean}){
 const t=useRef(new Animated.Value(revealed?1:0)).current,pulse=useRef(new Animated.Value(0)).current,reduced=useReducedMotion();
 useEffect(()=>{
  if(!revealed)return;
  Animated.spring(t,{toValue:1,friction:focus?6:8,tension:focus?50:80,useNativeDriver:true}).start();
  if(focus&&!reduced)Animated.loop(Animated.sequence([Animated.timing(pulse,{toValue:1,duration:900,useNativeDriver:true}),Animated.timing(pulse,{toValue:0,duration:900,useNativeDriver:true})])).start();
 },[revealed]);
 const badge=reveal.focus.badge,lit=focus&&revealed;
 const slide={opacity:t,transform:[{translateX:t.interpolate({inputRange:[0,1],outputRange:[focus?120:60,0]})},{scale:focus?t.interpolate({inputRange:[0,.6,1],outputRange:[.94,1.03,1]}):1}]};
 return <View accessible accessibilityLabel={revealed?`${row.rank}. ${row.name}, ${row.artist}${focus?', you':''}. Last week ${row.last||'unranked'}, peak ${row.peak}, ${row.weeks} weeks`:`Number ${row.rank}, not revealed yet`} style={[r.row,modern&&r.rowModern,lit&&{backgroundColor:BB.mine}]}>
  {lit?<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,r.focusGlow,{opacity:pulse.interpolate({inputRange:[0,1],outputRange:[.25,.7]})}]}/>:null}
  <RankCell row={row} modern={modern} album={album} revealed={revealed}/>
  {modern?<View style={{justifyContent:'center',marginRight:5}}>{revealed?<Animated.View style={slide}><Cover item={{id:row.id,name:row.name,kind:album?'album':'track'}} size={72}/></Animated.View>:<View style={[r.coverMask,{width:72,height:72}]}/>}</View>:null}
  {!revealed?<View style={r.mask}><View style={[r.maskBar,{width:'70%'}]}/><View style={[r.maskBar,{width:'42%',opacity:.6}]}/></View>:
  <Animated.View style={[r.song,modern&&{gap:8},slide]}>
   <View>
    <Text numberOfLines={2} style={[r.songTitle,modern&&{fontSize:16,fontWeight:'900'}]}>{row.name}</Text>
    <Text numberOfLines={1} style={[r.artist,modern&&{fontSize:13,color:'#151515'}]}>{row.artist}{focus?' · YOU':''}</Text>
   </View>
   {focus?<BadgePop label={badge.label}/>:null}
   {modern?<View style={r.stats}><Text style={r.stat}>LW <Text style={r.statValue}>{row.last||'—'}</Text></Text><Text style={r.stat}>PEAK <Text style={r.statValue}>{row.peak}</Text></Text><Text style={r.stat}>WEEKS <Text style={r.statValue}>{row.weeks}</Text></Text></View>:null}
  </Animated.View>}
  {!modern?<><Text numberOfLines={1} adjustsFontSizeToFit style={r.number}>{revealed?row.last||'—':''}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={r.number}>{revealed?row.peak:''}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={r.number}>{revealed?row.weeks:''}</Text></>:null}
 </View>;
}

function BadgePop({label}:{label:string}){
 const t=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.sequence([Animated.delay(280),Animated.spring(t,{toValue:1,friction:4,tension:90,useNativeDriver:true})]).start();},[]);
 return <Animated.View style={{alignSelf:'flex-start',transform:[{scale:t}]}}>
  <View style={r.badge}><Text style={r.badgeText}>{label}</Text></View>
 </Animated.View>;
}

// The stats-account post the moment turns into, with the chart entry embedded as a Billboard card.
export function ChartPost({reveal}:{reveal:Reveal}){
 const f=reveal.focus,post=reveal.post,unit=reveal.chartType==='Album'?'units':'chart points';
 return <Rise>
  <View style={r.post}>
   <View style={{flexDirection:'row',gap:10,alignItems:'center'}}>
    <View style={r.avatar}><Text style={{fontSize:18}}>📊</Text></View>
    <View style={{flex:1}}>
     <View style={{flexDirection:'row',alignItems:'center',gap:4}}><Text style={r.account}>{post.account}</Text><View style={r.verified}><Text style={{color:'#fff',fontSize:8,fontWeight:'900'}}>✓</Text></View></View>
     <Text style={r.handle}>{post.handle} · {reveal.when||`Week ${reveal.week}`}</Text>
    </View>
   </View>
   <Text style={r.postText}>{post.text}</Text>
   <View style={r.embed}>
    <View style={r.embedHead}><Text style={[b.brand,{fontSize:20}]}>billboard</Text><Text style={r.embedChart}>{reveal.chart.toUpperCase()}</Text></View>
    <View style={{flexDirection:'row',alignItems:'stretch'}}>
     <View style={r.embedRankCell}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.5} style={[r.embedRank,f.rank>=100&&{fontSize:32}]}>{f.rank}</Text><Text style={[r.arrow,{fontSize:['new','reentry'].includes(f.movement)?8:22,color:moveColor(f.movement)}]}>{MOVE_ARROW[f.movement]||'—'}</Text></View>
     <View style={{flex:1,gap:4,padding:10,justifyContent:'center'}}>
      <Text numberOfLines={2} style={r.embedSong}>{f.name}</Text>
      <Text numberOfLines={1} style={r.embedArtist}>{f.artist}</Text>
      <View style={[r.badge,{alignSelf:'flex-start',marginTop:2}]}><Text style={r.badgeText}>{f.badge.label}</Text></View>
     </View>
     <View style={{justifyContent:'center',paddingRight:10}}><Cover item={{id:f.id,name:f.name,kind:reveal.chartType==='Album'?'album':'track'}} size={64}/></View>
    </View>
    <View style={b.columns}><Text style={[b.colLabel,{flex:1,textAlign:'left'}]}>{unit.toUpperCase()} THIS WEEK</Text><Text style={b.colLabel}>LAST{'\n'}WEEK</Text><Text style={b.colLabel}>PEAK{'\n'}POS.</Text><Text style={b.colLabel}>WKS ON{'\n'}CHART</Text>{f.weeksAtOne?<Text style={b.colLabel}>WKS AT{'\n'}NO. 1</Text>:null}</View>
    <View style={{flexDirection:'row',alignItems:'center',paddingLeft:10,paddingVertical:8}}>
     <CountUp value={f.units} format={n=>compact(n)} style={[r.units,{flex:1}]} duration={1400}/>
     <Text numberOfLines={1} adjustsFontSizeToFit style={r.number}>{f.last||'—'}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={r.number}>{Math.min(f.peak||f.rank,f.rank)}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={r.number}>{f.weeks||1}</Text>{f.weeksAtOne?<Text numberOfLines={1} adjustsFontSizeToFit style={r.number}>{f.weeksAtOne}</Text>:null}
    </View>
    <View style={{gap:6,paddingHorizontal:10,paddingBottom:12}}>
     <SplitBar split={f.split} delay={300}/>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
      {f.split.map((x:any)=><View key={x.key} style={{flexDirection:'row',alignItems:'center',gap:5}}><View style={{width:8,height:8,borderRadius:4,backgroundColor:SPLIT_COLORS[x.key]}}/><Text style={r.legend}>{x.label} <Text style={{color:BB.ink,fontWeight:'800'}}>{compact(x.value)}</Text> ({Math.round(x.share*100)}%)</Text></View>)}
     </View>
    </View>
   </View>
   <View style={r.postFoot}><Text style={r.footText}>↻ {compact(post.reposts)}</Text><Text style={r.footText}>♥ {compact(post.likes)}</Text><Text style={r.footText}>↗</Text></View>
  </View>
 </Rise>;
}

const r=StyleSheet.create({
 root:{flex:1,overflow:'hidden',backgroundColor:'#fff'},
 mastLabel:{color:'#fff',fontSize:10,fontWeight:'900',letterSpacing:1.6},
 range:{fontSize:13,fontWeight:'900',color:BB.ink,letterSpacing:.5},
 countBox:{width:150,height:150,borderRadius:4,backgroundColor:BB.ink,alignItems:'center',justifyContent:'center'},
 count:{fontSize:110,lineHeight:120,fontWeight:'900',color:'#fff',letterSpacing:-4},
 row:{flexDirection:'row',alignItems:'stretch',minHeight:72,borderBottomWidth:1,borderColor:BB.line,backgroundColor:'#fff',overflow:'hidden'},
 rowModern:{minHeight:100,borderBottomWidth:8,borderColor:BB.modernLine,alignItems:'center',paddingVertical:8},
 focusGlow:{borderWidth:3,borderColor:BB.blue},
 rankCell:{width:94,backgroundColor:BB.cell,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:3,paddingRight:6},
 rankModern:{width:38,backgroundColor:'transparent',alignSelf:'stretch',paddingRight:0},
 rankText:{fontWeight:'900',color:'white'},
 arrow:{lineHeight:24,fontWeight:'900',textAlign:'center'},
 coverMask:{width:48,height:48,backgroundColor:'#2a2a2a'},
 mask:{flex:1,gap:8,justifyContent:'center',paddingHorizontal:10},maskBar:{height:10,backgroundColor:'#e6e6e6'},
 song:{flex:1,paddingVertical:8,paddingHorizontal:8,justifyContent:'center',gap:5,minWidth:0},
 songTitle:{fontSize:14,fontWeight:'800',color:BB.ink},artist:{fontSize:11,color:BB.muted,marginTop:3},
 number:{width:36,fontSize:12,fontWeight:'600',textAlign:'center',alignSelf:'center',color:'#111'},
 stats:{flexDirection:'row',flexWrap:'wrap',gap:8},stat:{fontSize:10,color:'#888'},statValue:{color:'#111',fontSize:10},
 badge:{backgroundColor:BB.blue,paddingHorizontal:7,paddingVertical:3,borderRadius:2},badgeText:{color:'#fff',fontWeight:'900',fontSize:10,letterSpacing:.6},
 footer:{flexDirection:'row',gap:10,padding:14,paddingBottom:22,borderTopWidth:1,borderColor:BB.line,backgroundColor:'#fff'},
 post:{backgroundColor:'#fff',borderRadius:14,padding:14,gap:10,borderWidth:1,borderColor:'#e3e3e3'},
 avatar:{width:40,height:40,borderRadius:20,alignItems:'center',justifyContent:'center',backgroundColor:BB.ink},
 account:{color:BB.ink,fontWeight:'900',fontSize:14},handle:{color:'#777',fontSize:12},
 verified:{width:14,height:14,borderRadius:7,backgroundColor:BB.blue,alignItems:'center',justifyContent:'center'},
 postText:{color:'#151515',fontSize:15,lineHeight:21},
 embed:{borderWidth:1,borderColor:'#d6d6d6',overflow:'hidden',backgroundColor:'#fff'},
 embedHead:{backgroundColor:BB.ink,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:10,paddingVertical:5},
 embedChart:{color:'#fff',fontSize:10,fontWeight:'900',letterSpacing:1.6},
 embedRankCell:{width:88,paddingHorizontal:6,backgroundColor:BB.cell,alignItems:'center',justifyContent:'center',paddingVertical:8},
 embedRank:{color:'#fff',fontSize:40,fontWeight:'900',letterSpacing:-1.5},
 embedSong:{color:BB.ink,fontSize:17,fontWeight:'900',lineHeight:20},embedArtist:{color:BB.muted,fontSize:12,fontWeight:'600'},
 units:{color:BB.ink,fontSize:24,fontWeight:'900',letterSpacing:-.8},
 legend:{color:BB.muted,fontSize:11},
 postFoot:{flexDirection:'row',justifyContent:'space-around',paddingTop:2},footText:{color:'#777',fontSize:13,fontWeight:'700'},
});
