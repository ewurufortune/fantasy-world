import {useEffect,useRef,useState} from 'react';
import {Animated,Easing,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {worthText} from '../../../strategy/classic-forbes.js';
import {Avatar} from '../ep1/kit';
import {usd} from '../ui';
import * as Ops from '../../../strategy/classic-operations.js';
import {F,V} from './theme';
import {AmberButton,GhostButton,Kicker,Money,Sign,Title,Velvet,Windows} from './kit';

// The week's standing, after Next Week and before the morning invoice: where you are on the Street Ledger and Top
// Crews, and where each of your operations sits against the city's rival operations of its kind. Up or down, by how
// much, who you passed, who passed you, what's driving it and what it would take to climb (strategy/classic-standing.js).
// Night design: one lit sign (the screen's title), cyan for rising, pink for falling, amber for money.
const SIGNAL:Record<string,string>={good:V.cyan,bad:V.pink,hold:V.amber,wait:V.chrome};
const VERDICT:Record<string,string>={top:'Top of the Realms',rising:'Climbing',holding:'Holding',slipping:'Slipping',failing:'Failing',opening:'Setting up',busted:'Busted'};

/** A rank that counts from last week's place to this week's, so a climb feels like one. */
function RankTicker({rank,last,size,color}:{rank:number;last:number|null;size:number;color:string}){
 const [shown,setShown]=useState(last??rank);
 const pop=useRef(new Animated.Value(last&&last!==rank?.6:1)).current;
 useEffect(()=>{
  if(!last||last===rank){setShown(rank);return;}
  const steps=Math.min(14,Math.abs(last-rank)),dir=rank<last?-1:1;let i=0;
  const t=setInterval(()=>{i++;setShown(i>=steps?rank:last+dir*Math.round(i*Math.abs(last-rank)/steps));if(i>=steps){clearInterval(t);Animated.spring(pop,{toValue:1,friction:4,tension:120,useNativeDriver:true}).start();}},70);
  return ()=>clearInterval(t);
 },[rank,last]);// eslint-disable-line react-hooks/exhaustive-deps
 return <Animated.View style={{transform:[{scale:pop.interpolate({inputRange:[.6,1],outputRange:[.92,1]})}]}}>
  <Text style={{fontFamily:F.heavy,fontSize:size,lineHeight:size*1.05,letterSpacing:-size*.04,color,fontVariant:['tabular-nums']}}>#{shown}</Text>
 </Animated.View>;
}
function Move({move,isNew}:{move:number|null;isNew?:boolean}){
 if(isNew||move==null)return <Text style={[st.move,{color:V.amber}]}>NEW</Text>;
 if(!move)return <Text style={[st.move,{color:V.mute}]}>– Same</Text>;
 return <Text style={[st.move,{color:move>0?V.cyan:V.pink}]}>{move>0?'▲':'▼'} {Math.abs(move)}</Text>;
}
/** Cards slide up one after another. */
function Rise({i,children}:{i:number;children:any}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.timing(a,{toValue:1,duration:420,delay:180+i*160,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start();},[]);// eslint-disable-line react-hooks/exhaustive-deps
 return <Animated.View style={{opacity:a,transform:[{translateY:a.interpolate({inputRange:[0,1],outputRange:[18,0]})}]}}>{children}</Animated.View>;
}

function Boards({v}:{v:any}){
 const L=v.ledger,Cw=v.crews;
 const progress=L.rank?1:Math.max(.04,Math.min(1,L.moved/(L.cutoff||1)));
 return <Velvet on={!!L.rank} style={{gap:14}}>
  <View style={st.between}>
   <View style={{flex:1}}>
    <Kicker color={L.rank?V.cyan:V.chrome}>The Bards’ Board</Kicker>
    {L.rank?<View style={st.rankRow}><RankTicker rank={L.rank} last={L.last} size={56} color={V.moon}/><Move move={L.move} isNew={!L.last}/></View>
     :<Title size={24} style={{marginTop:6}}>Not on the board yet</Title>}
   </View>
   <View style={{alignItems:'flex-end'}}>
    <Kicker>Top Companies</Kicker>
    {Cw.rank?<View style={[st.rankRow,{justifyContent:'flex-end'}]}><RankTicker rank={Cw.rank} last={Cw.last} size={34} color={V.chrome}/><Move move={Cw.move} isNew={!Cw.last}/></View>
     :<Text style={[st.small,{marginTop:8}]}>Not yet</Text>}
   </View>
  </View>
  {L.rank?<Text style={st.body}>{L.rank===1?'Nobody in the Realms moved more than you this month.':L.move>0?`Up ${L.move} this week. The taverns are starting to say your name.`:L.move<0?`Down ${-L.move} this week. Somebody else is moving more.`:L.last?'Holding your place on the board.':'You made the board. Bards are asking who you are.'}</Text>:null}
  {!L.rank?<View style={{gap:8}}>
   <View style={st.bar}><View style={[st.barFill,{width:`${progress*100}%` as any}]}/></View>
   <Text style={st.body}>{worthText(L.moved)} moved in four weeks. <Text style={{color:V.amber,fontFamily:F.caps}}>{worthText(L.gap)} more</Text> makes #50.</Text>
  </View>:L.push?<Text style={st.push}>◎ {worthText(L.push.gap)} more over four weeks passes {L.push.name} for #{L.rank-1}.</Text>:null}
 </Velvet>;
}

function Board({rows,signal}:{rows:any[];signal:string}){
 const top=Math.max(1,...rows.map(r=>r.take));
 let prev=0;
 return <View style={{gap:6}}>
  {rows.map(r=>{const gap=r.rank-prev>1;prev=r.rank;
   return <View key={r.id}>
    {gap?<Text style={st.gapDots}>⋮</Text>:null}
    <View style={[st.bRow,r.you&&{backgroundColor:V.plush,borderColor:SIGNAL[signal]||V.cyan}]}>
     <Text style={[st.bRank,r.you&&{color:V.moon}]}>{r.rank}</Text>
     <Avatar name={r.owner} celebId={r.you?null:r.id} size={26}/>
     <View style={{flex:1,minWidth:0,gap:4}}>
      <Text numberOfLines={1} style={[st.bName,r.you&&{color:V.moon}]}>{r.you?'You':r.name}</Text>
      <View style={st.bTrack}><View style={[st.bFill,{width:`${Math.max(3,r.take/top*100)}%` as any,backgroundColor:r.you?SIGNAL[signal]||V.cyan:V.dim}]}/></View>
     </View>
     <Text style={[st.bTake,r.you&&{color:V.amber}]}>{usd(r.take)}</Text>
    </View>
   </View>;})}
 </View>;
}

function Spark({history,signal}:{history:any[];signal:string}){
 if(history.length<2)return null;
 const top=Math.max(...history.map(h=>h.take));
 return <View style={{gap:6}}>
  <Kicker style={{fontSize:9}}>Take, week by week</Kicker>
  <View style={st.spark}>{history.map((h,i)=><View key={h.week} style={{flex:1,alignItems:'center',gap:4}}>
   <View style={{width:'70%',height:Math.max(4,h.take/top*44),borderRadius:2,backgroundColor:i===history.length-1?SIGNAL[signal]||V.cyan:V.plush}}/>
   {h.rank?<Text style={st.sparkRank}>#{h.rank}</Text>:null}
  </View>)}</View>
 </View>;
}

const O:any=Ops;
/** Push it: pay now, a bigger take next week. The button lives on the card it would move. */
function PushButton({game,o,onPush}:{game:any;o:any;onPush:(id:string)=>boolean}){
 const f=O.pushForecast(game,o.id);
 if(f.pushed)return <Text style={[st.push,{color:V.cyan}]}>✓ Pushed. Next week’s take gets +{Math.round(O.PUSH.lift*100)}%, about {usd(f.gain)} more.</Text>;
 return <View style={{gap:6}}>
  <AmberButton label={`Push it · ${usd(f.cost)}`} disabled={!!f.error} onPress={()=>onPush(o.id)}/>
  <Text style={st.small}>{f.error||`${f.energy} energy. About ${usd(f.gain)} more next week.`}</Text>
 </View>;
}

function OpCard({o,game,onPush}:{o:any;game?:any;onPush?:(id:string)=>boolean}){
 const color=SIGNAL[o.signal]||V.chrome;
 return <Velvet style={[{gap:14,borderColor:color+'88'},o.signal==='good'&&{borderWidth:1.5}]}>
  <View style={st.between}>
   <View style={[st.chip,{borderColor:color}]}><Text style={[st.chipText,{color}]}>{VERDICT[o.verdict]||o.verdict}</Text></View>
   {o.status==='running'&&!o.score?<Windows filled={o.weeksRun} total={o.runWeeks}/>:<Kicker>{o.kindName}</Kicker>}
  </View>
  <View style={[st.between,{alignItems:'flex-end'}]}>
   <View style={{flex:1,paddingRight:10}}>
    <Title size={26}>{o.name}</Title>
    <Text style={st.small}>{o.kindName}{o.of?` · ${o.of} in the Realms`:''}</Text>
   </View>
   {o.rank?<View style={{alignItems:'flex-end'}}><RankTicker rank={o.rank} last={o.last} size={46} color={color}/><Move move={o.move} isNew={o.last==null}/></View>
    :o.projected?<View style={{alignItems:'flex-end'}}><Text style={[st.small,{textAlign:'right'}]}>Would open at</Text><Text style={[st.projected]}>#{o.projected}</Text></View>:null}
  </View>
  <Text style={[st.headline,{color:o.signal==='bad'?V.pink:V.moon}]}>{o.headline}</Text>
  <Text style={st.body}>{o.line}</Text>
  {o.take?<View style={st.between}>
   <View><Money size={28}>{usd(o.take)}</Money><Kicker style={{fontSize:9,marginTop:2}}>This week</Kicker></View>
   {o.change!=null?<Text style={[st.change,{color:o.change>=0?V.cyan:V.pink}]}>{o.change>=0?'+':'−'}{Math.abs(o.change)}% on last week</Text>:null}
  </View>:null}
  {o.board?.length?<Board rows={o.board} signal={o.signal}/>:null}
  {o.history?<Spark history={o.history} signal={o.signal}/>:null}
  {o.drivers?.length?<View style={{gap:6}}>
   <Kicker style={{fontSize:9}}>What’s driving it</Kicker>
   {o.drivers.map((d:any)=><Text key={d.text} style={st.driver}><Text style={{color:d.up?V.cyan:V.pink}}>{d.up?'▲ ':'▼ '}</Text>{d.text}</Text>)}
  </View>:null}
  {o.push?<Text style={st.push}>◎ {o.push.text}</Text>:null}
  {o.threat?<Text style={[st.push,{color:V.pink}]}>⚠ {o.threat.text}</Text>:null}
  {o.pushable&&game&&onPush?<PushButton game={game} o={o} onPush={onPush}/>:null}
 </Velvet>;
}

export default function StreetStanding({view,week,game,onPush,onDone,onLedger,next}:{view:any;week:number;game?:any;onPush?:(id:string)=>boolean;onDone:()=>void;onLedger?:()=>void;next?:string}){
 const up=view.ops.filter((o:any)=>o.signal==='good').length,down=view.ops.filter((o:any)=>o.signal==='bad').length;
 const mood=up&&!down?'Your name is moving up.':down&&!up?'The Realms are moving past you.':up&&down?'Some of it is climbing. Some of it is slipping.':'Nobody moved much this week. Push, and that changes.';
 return <View style={{flex:1,backgroundColor:V.midnight}}>
  <ScrollView contentContainerStyle={st.page} showsVerticalScrollIndicator={false}>
   <Kicker>Week {week} · the word in the taverns</Kicker>
   <Sign size={30} flicker>Where you stand</Sign>
   <Text style={st.mood}>{mood}</Text>
   <Rise i={0}><Boards v={view}/></Rise>
   {view.ops.map((o:any,i:number)=><Rise key={o.id} i={i+1}><OpCard o={o} game={game} onPush={onPush}/></Rise>)}
  </ScrollView>
  <View style={st.footer}>
   {onLedger?<GhostButton label="Bards’ Board" onPress={onLedger} style={{flex:1}}/>:null}
   <AmberButton label={next||'Continue'} onPress={onDone} style={{flex:1.3}}/>
  </View>
 </View>;
}

const st=StyleSheet.create({
 page:{padding:16,paddingTop:22,paddingBottom:30,gap:14,maxWidth:560,width:'100%',alignSelf:'center'},
 between:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 rankRow:{flexDirection:'row',alignItems:'center',gap:10,marginTop:2},
 move:{fontFamily:F.caps,fontSize:13,letterSpacing:.8},
 mood:{fontFamily:F.body,fontSize:15,color:V.chrome,marginTop:-4},
 body:{fontFamily:F.body,fontSize:14,lineHeight:20,color:V.chrome},
 small:{fontFamily:F.semi,fontSize:12,color:V.mute,marginTop:2},
 headline:{fontFamily:F.caps,fontSize:17,lineHeight:22},
 push:{fontFamily:F.caps,fontSize:13.5,lineHeight:19,color:V.amber},
 change:{fontFamily:F.caps,fontSize:13},
 chip:{borderWidth:1.2,borderRadius:12,paddingHorizontal:10,paddingVertical:4},
 chipText:{fontFamily:F.caps,fontSize:10.5,letterSpacing:1.3,textTransform:'uppercase'},
 projected:{fontFamily:F.heavy,fontSize:34,color:V.dim,fontVariant:['tabular-nums']},
 bar:{height:8,borderRadius:4,backgroundColor:V.plush,overflow:'hidden'},
 barFill:{height:8,borderRadius:4,backgroundColor:V.amber},
 bRow:{flexDirection:'row',alignItems:'center',gap:9,paddingVertical:6,paddingHorizontal:8,borderRadius:10,borderWidth:1,borderColor:'transparent'},
 bRank:{width:22,fontFamily:F.heavy,fontSize:15,color:V.mute,textAlign:'right',fontVariant:['tabular-nums']},
 bName:{fontFamily:F.semi,fontSize:13,color:V.chrome},
 bTrack:{height:4,borderRadius:2,backgroundColor:'rgba(74,73,70,.35)'},
 bFill:{height:4,borderRadius:2},
 bTake:{fontFamily:F.caps,fontSize:12.5,color:V.mute,fontVariant:['tabular-nums']},
 gapDots:{color:V.dim,textAlign:'center',fontSize:12,lineHeight:12},
 spark:{flexDirection:'row',alignItems:'flex-end',height:64,gap:4},
 sparkRank:{fontFamily:F.semi,fontSize:9,color:V.mute},
 driver:{fontFamily:F.body,fontSize:13.5,lineHeight:19,color:V.chrome},
 footer:{flexDirection:'row',gap:10,paddingHorizontal:16,paddingTop:10,paddingBottom:14,borderTopWidth:1,borderColor:V.hair,backgroundColor:V.midnight},
});
