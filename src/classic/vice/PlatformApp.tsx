import {useState} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {Ionicons} from '@expo/vector-icons';
import {tapHaptic} from '../../haptics';
import * as Stream from '../../../strategy/classic-stream.js';
import * as Big from '../../../strategy/classic-stream-big.js';
import {pelicansReady} from '../../../strategy/classic-pelicans.js';
import {Avatar} from '../ep1/kit';
import type {P} from '../ui';
import {F} from './theme';

// Streamer Life's platform apps (Apps tab): Twitch, YouTube and Kick, each in its own look. Each one is your channel
// on that platform: followers, subs and what a sub pays you there, whether it's the one you stream on (you move only by
// taking the other one's offer), then that platform's top 50, last week's biggest streams on it, your partner deal and brand jobs, and the
// city's events. These used to be tiles and a Rankings button on the Live tab (Fortune, 2026-11-30: "move a bunch of
// these like rankings ... to that").
const SR:any=Stream,BG:any=Big;
const fmt=(n:number)=>SR.fmt(n);
const usd=(n:number)=>`$${Number(Math.round(n)).toLocaleString('en-US')}`;
type Id='twitch'|'youtube'|'kick';
type Tab='rankings'|'top'|'partners'|'events';

/** Each platform's own colours: the page, cards, text and its accent. */
const LOOK:Record<Id,{bg:string;card:string;line:string;text:string;soft:string;accent:string;onAccent:string;icon:any;tagline:string}>={
 twitch:{bg:'#0E0E10',card:'#18181B',line:'#2F2F35',text:'#EFEFF1',soft:'#ADADB8',accent:'#9146FF',onAccent:'#FFFFFF',icon:require('../../../assets/apps/twitch.webp'),tagline:'Creator Dashboard'},
 youtube:{bg:'#FFFFFF',card:'#F2F2F2',line:'#E5E5E5',text:'#0F0F0F',soft:'#606060',accent:'#FF0000',onAccent:'#FFFFFF',icon:require('../../../assets/apps/youtube.png'),tagline:'YouTube Studio'},
 kick:{bg:'#0B0E0F',card:'#191B1F',line:'#24272C',text:'#FFFFFF',soft:'#9AA0A6',accent:'#53FC18',onAccent:'#0B0E0F',icon:require('../../../assets/apps/kick.webp'),tagline:'Creator Dashboard'},
};
/** What each platform says about itself on your channel page. */
const PITCH:Record<Id,string>={
 twitch:'The home of live streaming. The biggest crowd for going live, and Twitch keeps half of every sub.',
 youtube:'Where your clips land. Every Twitch and Kick stream you do gets clipped here, and YouTube keeps 30% of a membership.',
 kick:'Kick keeps only 5% of a sub, so each one pays you almost double what Twitch does. Its crowd is smaller, and Kick pays big signing bonuses to pull streamers over from Twitch.',
};

export function PlatformApp({game,id}:P&{id:Id}){
 const L=LOOK[id],plat=SR.PLATFORMS[id];
 const [tab,setTab]=useState<Tab>('rankings');
 const st=SR.ensureStream(game),main=st.platform===id,banned=main&&SR.banned(game);
 const followers=st.followers[id]||0,board=SR.rankingsView(game,id),you=board.you;
 const contract=SR.activeContract(game);
 const subs=main?st.subs:Math.round(followers*.02),subPay=Math.round(subs*plat.subPay*(contract&&contract.platform===id?contract.subMult:1));
 const unit=plat.unit;
 // You stream on one platform at a time. You move only by taking the other one's offer, which plays as a weekly scene
 // (classic-stream.js SWITCH_TIERS), so there's no switch button here.
 const mainName=SR.PLATFORMS[st.platform].name;
 const status=main?(contract&&contract.platform===id&&contract.exclusive?`You stream here exclusively: ${contract.until-game.week+1} weeks left on your deal.`:'You stream here exclusively.')
  :id==='youtube'?`Clips of your ${mainName} streams land here.`
  :followers?`You stream on ${mainName} now. ${fmt(followers)} followers stayed behind here.`
  :`You stream on ${mainName}. If ${plat.name} wants you, they’ll make you an offer.`;
 const t=(c:any)=>({color:c});
 return <ScrollView style={{flex:1,backgroundColor:L.bg}} contentContainerStyle={a.page} showsVerticalScrollIndicator={false}>
  <View style={a.brand}>
   <Image source={L.icon} style={a.brandIcon}/>
   <View style={{flex:1}}><Text style={[a.brandName,t(L.text)]}>{plat.name}</Text><Text style={[a.brandTag,t(L.soft)]}>{L.tagline}</Text></View>
   {main?<View style={[a.livePill,{backgroundColor:banned?'#555':'#EB0400'}]}><Text style={a.livePillText}>{banned?'SUSPENDED':'● YOU GO LIVE HERE'}</Text></View>:null}
  </View>

  <View style={[a.channel,{backgroundColor:L.card,borderColor:main?L.accent:L.line}]}>
   <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
    <Avatar name={game.player?.name||'You'} size={56}/>
    <View style={{flex:1,minWidth:0}}>
     <Text style={[a.chName,t(L.text)]} numberOfLines={1}>{game.player?.name||'You'}</Text>
     <Text style={[a.chSub,t(L.soft)]}>{`#${you.rank} in Miami on ${plat.name}`}</Text>
    </View>
   </View>
   <View style={a.statRow}>
    <Stat L={L} value={fmt(followers)} label={unit}/>
    <Stat L={L} value={fmt(subs)} label={id==='youtube'?'members':'subs'}/>
    <Stat L={L} value={usd(subPay)} label="subs pay / wk"/>
   </View>
   <Text style={[a.pitch,t(L.soft)]}>{PITCH[id]}</Text>
   {banned?<Text style={[a.pitch,{color:'#FF6B6B'}]}>{`${plat.name} suspended you until next week. Your streams go out on ${SR.PLATFORMS[SR.backupOf(game)].name} until then.`}</Text>:null}
   <View style={[a.status,{borderColor:main?L.accent:L.line}]}>
    <Ionicons name={main?'radio':id==='youtube'?'film':'lock-closed'} size={16} color={main?L.accent:L.soft}/>
    <Text style={[a.statusText,t(main?L.text:L.soft)]}>{status}</Text>
   </View>
  </View>

  <View style={[a.tabs,{borderColor:L.line}]}>
   {([['rankings','Top 50'],['top','Top streams'],['partners','Partners'],['events','Events']] as [Tab,string][]).map(([k,label])=>
    <Pressable key={k} accessibilityRole="tab" accessibilityState={{selected:tab===k}} onPress={()=>{tapHaptic();setTab(k);}} style={[a.tab,tab===k&&{borderBottomColor:L.accent}]}>
     <Text style={[a.tabText,t(tab===k?L.text:L.soft)]}>{label}</Text>
    </Pressable>)}
  </View>

  {tab==='rankings'?<Rankings L={L} game={game} board={board} unit={unit}/>:null}
  {tab==='top'?<TopStreams L={L} game={game} id={id}/>:null}
  {tab==='partners'?<Partners L={L} game={game} id={id}/>:null}
  {tab==='events'?<Events L={L} game={game}/>:null}
 </ScrollView>;
}

type Look=typeof LOOK['twitch'];
function Stat({L,value,label}:{L:Look;value:string;label:string}){
 return <View style={[a.stat,{backgroundColor:L.bg,borderColor:L.line}]}><Text style={[a.statValue,{color:L.text}]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text><Text style={[a.statLabel,{color:L.soft}]}>{label}</Text></View>;
}
const MOVE:Record<string,{glyph:string;up?:boolean;down?:boolean}>={up:{glyph:'▲',up:true},down:{glyph:'▼',down:true},same:{glyph:'–'},new:{glyph:'NEW'}};
function Rankings({L,game,board,unit}:{L:Look;game:any;board:any;unit:string}){
 const you=board.you,moveOf=(r:any)=>!r.last?'new':r.last===r.rank?'same':r.last>r.rank?'up':'down';
 const row=(r:any)=>{const mv=MOVE[moveOf(r)];return <View key={r.id} style={[a.row,{borderColor:L.line},r.you&&{backgroundColor:L.accent+'22',borderRadius:12,paddingHorizontal:8,borderBottomWidth:0}]}>
  <Text style={[a.rank,{color:L.text}]}>{r.rank}</Text>
  <Text style={[a.move,{color:mv.up?'#2BD36B':mv.down?'#FF5C5C':L.soft}]}>{mv.glyph}</Text>
  <Avatar name={r.you?game.player?.name||r.name:r.name} celebId={r.you?null:r.id} size={36}/>
  <Text style={[a.name,{color:L.text}]} numberOfLines={1}>{r.name}</Text>
  <Text style={[a.num,{color:L.soft}]}>{fmt(r.followers)}</Text>
 </View>;};
 return <View>
  <Text style={[a.note,{color:L.soft}]}>{`Miami’s top ${SR.RANK_SIZE} by ${unit}. Updated every Next Week.${you.rank>SR.RANK_SIZE?` You need ${fmt(Math.max(0,board.cutoff-you.followers))} more to make it.`:''}`}</Text>
  {board.rows.map(row)}
  {you.rank>SR.RANK_SIZE?row(you):null}
 </View>;
}
function TopStreams({L,game,id}:{L:Look;game:any;id:Id}){
 const c=BG.watchChart(game,game.week-1,id);
 const row=(r:any)=><View key={r.id} style={[a.row,{borderColor:L.line},r.you&&{backgroundColor:L.accent+'22',borderRadius:12,paddingHorizontal:8,borderBottomWidth:0}]}>
  <Text style={[a.rank,{color:L.text}]}>{r.rank}</Text>
  <Avatar name={r.you?game.player?.name||r.name:r.name} celebId={r.you?null:r.id} size={40}/>
  <View style={{flex:1,minWidth:0}}><Text style={[a.name,{color:L.text,flex:0}]} numberOfLines={1}>{r.you?'You':r.name}</Text><Text style={[a.what,{color:L.soft}]} numberOfLines={1}>{r.what}</Text></View>
  <View style={{alignItems:'flex-end'}}><Text style={[a.num,{color:L.text}]}>{fmt(r.viewers)}</Text><Text style={[a.what,{color:L.soft}]}>watching</Text></View>
 </View>;
 return <View>
  <Text style={[a.note,{color:L.soft}]}>Last week’s biggest single streams in Miami on this platform, by peak viewers.</Text>
  {c.top.map(row)}
  {c.you&&c.you.rank>10?row(c.you):null}
 </View>;
}
function Partners({L,game,id}:{L:Look;game:any;id:Id}){
 const st=SR.ensureStream(game),week=game.week,contract=SR.activeContract(game);
 const duties=(st.duties||[]).filter((d:any)=>d.done<d.need&&week<=d.until),group=st.group&&week<=st.group.until?st.group:null;
 const mine=contract&&contract.platform===id;
 const card=(title:string,value:string,sub:string,progress?:number)=><View key={title+sub} style={[a.deal,{backgroundColor:L.card,borderColor:L.line}]}>
  <View style={{flexDirection:'row',alignItems:'center',gap:10}}><Text style={[a.dealTitle,{color:L.text}]} numberOfLines={1}>{title}</Text><Text style={[a.num,{color:L.accent===LOOK.kick.accent?L.accent:L.text}]}>{value}</Text></View>
  <Text style={[a.what,{color:L.soft}]}>{sub}</Text>
  {progress!=null?<View style={[a.bar,{backgroundColor:L.line}]}><View style={{height:4,borderRadius:2,width:`${Math.round(progress*100)}%`,backgroundColor:L.accent}}/></View>:null}
 </View>;
 return <View style={{gap:10}}>
  {mine?card(`${SR.PLATFORMS[id].name} ${contract.exclusive?'exclusive':'partner'}`,`${contract.until-week+1} wk left`,`Subs pay ${Math.round((contract.subMult-1)*100)}% more${contract.exclusive?'. You can’t stream anywhere else until it ends.':'.'}`)
   :<Text style={[a.note,{color:L.soft}]}>{contract?`Your partner deal is with ${SR.PLATFORMS[contract.platform].name}.`:`No ${SR.PLATFORMS[id].name} deal yet. Dana Cross signs them: she turns up at the World Center and the Knight Center once you’re worth signing.`}</Text>}
  {duties.length?<Text style={[a.section,{color:L.soft}]}>BRAND JOBS</Text>:null}
  {duties.map((d:any)=>card(d.brand,`${d.done}/${d.need}`,`${cap(SR.DUTY_NAMES[d.cat])} streams · ${usd(d.bonus)} when done · ${d.until-week+1} wk left`,d.done/d.need))}
  {group?<>{<Text style={[a.section,{color:L.soft}]}>CREATOR GROUP</Text>}{card(cap(group.name),`${group.until-week+1} wk`,'+10% followers on every stream')}</>:null}
 </View>;
}
function Events({L,game}:{L:Look;game:any}){
 let awards=false;try{awards=pelicansReady(game);}catch{}
 const ev=SR.eventsView(game,awards);
 const row=(key:string,label:string,value:string,sub:string,live?:boolean)=><View key={key} style={[a.row,{borderColor:L.line}]}>
  {live?<View style={a.dot}/>:null}
  <View style={{flex:1,minWidth:0}}><Text style={[a.name,{color:L.text,flex:0}]}>{label}</Text><Text style={[a.what,{color:L.soft}]}>{sub}</Text></View>
  <Text style={[a.num,{color:L.text}]}>{value}</Text>
 </View>;
 return <View>
  {ev.on.map((e:any)=>row(e.id,e.name,e.weeksLeft?`${e.weeksLeft} wk left`:'Now',e.edition>1?`Year ${e.edition} · on now`:'On now',true))}
  {ev.next?row('next',ev.next.name,`${fmt(ev.next.at)}`,'Opens when you reach'):null}
  {ev.yearly?.length?<Text style={[a.section,{color:L.soft,marginTop:16}]}>EVERY YEAR</Text>:null}
  {(ev.yearly||[]).map((e:any)=>row(e.id,e.name,e.month,`Back for year ${e.edition}`))}
  {!ev.on.length&&!ev.next&&!ev.yearly?.length?<Text style={[a.note,{color:L.soft}]}>Nothing on right now.</Text>:null}
 </View>;
}
const cap=(x:string)=>x?x[0].toUpperCase()+x.slice(1):x;

const a=StyleSheet.create({
 page:{padding:16,paddingBottom:48,gap:14},
 brand:{flexDirection:'row',alignItems:'center',gap:12},
 brandIcon:{width:44,height:44,borderRadius:10},
 brandName:{fontFamily:F.heavy,fontSize:26,letterSpacing:-.6},
 brandTag:{fontFamily:F.mono,fontSize:11,letterSpacing:1,textTransform:'uppercase'},
 livePill:{borderRadius:8,paddingHorizontal:8,paddingVertical:5},
 livePillText:{fontFamily:F.mono,fontSize:10,letterSpacing:.8,color:'#fff'},
 channel:{borderRadius:18,borderWidth:1.5,padding:14,gap:12},
 chName:{fontFamily:F.heavy,fontSize:20},
 chSub:{fontFamily:F.mono,fontSize:12,marginTop:2},
 statRow:{flexDirection:'row',gap:8},
 stat:{flex:1,borderRadius:12,borderWidth:1,paddingVertical:10,paddingHorizontal:10},
 statValue:{fontFamily:F.heavy,fontSize:20},
 statLabel:{fontFamily:F.mono,fontSize:10.5,marginTop:2},
 pitch:{fontFamily:F.body,fontSize:13,lineHeight:19},
 status:{flexDirection:'row',alignItems:'center',gap:10,borderRadius:12,borderWidth:1,paddingVertical:10,paddingHorizontal:12},
 statusText:{flex:1,fontFamily:F.semi,fontSize:13.5,lineHeight:19},
 tabs:{flexDirection:'row',borderBottomWidth:1},
 tab:{flex:1,alignItems:'center',paddingVertical:10,borderBottomWidth:2.5,borderBottomColor:'transparent'},
 tabText:{fontFamily:F.caps,fontSize:12.5},
 note:{fontFamily:F.body,fontSize:13,lineHeight:19,marginBottom:6},
 section:{fontFamily:F.mono,fontSize:11,letterSpacing:1.2,marginTop:6},
 row:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:9,borderBottomWidth:1},
 rank:{width:26,fontFamily:F.heavy,fontSize:17,textAlign:'right'},
 move:{width:28,fontFamily:F.caps,fontSize:9.5,textAlign:'center'},
 name:{flex:1,fontFamily:F.semi,fontSize:15},
 num:{fontFamily:F.mono,fontSize:13.5},
 what:{fontFamily:F.body,fontSize:12,marginTop:2},
 deal:{borderRadius:14,borderWidth:1,padding:12,gap:4},
 dealTitle:{flex:1,fontFamily:F.caps,fontSize:15},
 bar:{height:4,borderRadius:2,marginTop:6,overflow:'hidden'},
 dot:{width:8,height:8,borderRadius:4,backgroundColor:'#EB0400'},
});
