import {useEffect,useRef,useState} from 'react';
import {Pressable,ScrollView,StyleSheet,View,useWindowDimensions,type ScrollViewInstance} from 'react-native';
import {Modal} from '../NoticeModal';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {F,V} from '../vice/theme';
import {PAPER,SenderMark,parchment} from './parchment';
import {usd} from '../ui';
import {tapHaptic} from '../../haptics';
import {sound} from '../../audio';
import {Ionicons} from './kit';
import * as Msg from '../../../strategy/classic-messages.js';
import type {P} from '../ui';

// Ravens: short notes carried by raven from the people in your life (your mother at the West Gate, Barliman Butterbur,
// the heroes you ride with). Notes on scraps of parchment, day and hour marks, and purse requests you pay in gold or
// refuse. Favours get two answers above the perch. What each answer did shows as a faded line in the thread. The rules
// are in strategy/classic-messages.js.

const LAPIS=V.cyan,INK=PAPER.ink,GREY=PAPER.faded,LINE=PAPER.rule,RED=V.pink,OFF=V.dim;
const M:any=Msg;
const money=usd;

type Req={scene?:string;story?:number;cash:boolean;amount:number;status:'pending'|'paid'|'declined'|'ignored';due:number;note?:string;yes?:string|null;no?:string};
type TMsg={id:string;from:'them'|'me'|'system';text:string;date:string;week:number;request?:Req;payment?:{amount:number};result?:string[]};
type Thread={id:string;key:string;name:string;tag:string;kind:string;celebId?:string|null;msgs:TMsg[];unread:number};

// ---- time marks: this day at the hour, yesterday, the weekday, then the date ----
// No clocks in the Realms: the hour reads as the part of the day.
const clock=(d:Date)=>{const h=d.getHours();return h<5?'deep in the night':h<8?'at dawn':h<12?'in the morning':h<14?'at midday':h<18?'in the afternoon':h<21?'at dusk':'by candlelight';};
function dayWord(game:any,iso:string){
 const now=new Date(game.date),d=new Date(iso),days=Math.floor((new Date(now.toDateString()).getTime()-new Date(d.toDateString()).getTime())/86400000);
 if(days<=0)return 'This day';if(days===1)return 'Yesterday';
 if(days<7)return d.toLocaleDateString('en-US',{weekday:'long'});
 return d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
}
const listStamp=(game:any,iso:string)=>{const w=dayWord(game,iso);return w==='This day'?'This day':w==='Yesterday'||!/\d/.test(w)?w:new Date(iso).toLocaleDateString('en-GB',{day:'numeric',month:'short'});};
function preview(m?:TMsg){
 if(!m)return '';
 if(m.payment)return `Purse: ${money(m.payment.amount)} sent`;
 if(m.request?.cash)return m.text||`Asks for ${money(m.request.amount)}`;
 if(m.from==='system')return m.result?.[0]||'';
 return m.text;
}
const lastReal=(t:Thread)=>[...t.msgs].reverse().find(m=>m.from!=='system');

// A known face in a gold ring, or the sender's wax seal.
function Face({t,size}:{t:{name:string;celebId?:string|null;kind?:string};size:number}){
 return <SenderMark name={t.name} celebId={t.kind==='npc'?t.celebId:null} size={size}/>;
}

// ---- the purse note: coin they ask for, or coin you sent ----
function CashCard({amount,label,note,status,mine}:{amount:number;label:string;note?:string;status?:string;mine?:boolean}){
 return <LinearGradient colors={mine?['#F3E3B8','#E4CB8A']:['#FBF0D2','#EBD7A2']} start={{x:0,y:0}} end={{x:1,y:1}} style={c.card}>
  <View style={c.cardTop}>
   <View style={c.cashMark}><MaterialCommunityIcons name="sack" size={12} color="#FBF0D2"/></View>
   <Text style={c.cashWord}>Purse</Text>
   <Text style={c.cardLabel}>{label}</Text>
  </View>
  <Text style={c.amount}>{money(amount)}</Text>
  {note?<Text numberOfLines={2} style={c.note}>{note}</Text>:null}
  {status?<View style={c.statusRow}><View style={[c.statusDot,{backgroundColor:status==='Paid'||status==='Sent'?V.dayTeal:status==='Waiting'?V.amber:OFF}]}/><Text style={c.status}>{status}</Text></View>:null}
 </LinearGradient>;
}
const STATUS={pending:'Waiting',paid:'Paid',declined:'Refused',ignored:'Lapsed'};

// A note on a torn scrap of parchment: theirs on vellum, yours on a lapis-edged leaf.
function Bubble({m,first,last,mine}:{m:TMsg;first:boolean;last:boolean;mine:boolean}){
 return <View style={[b.row,mine?{justifyContent:'flex-end'}:null,{marginTop:first?8:2}]}>
  <View style={[b.bubble,mine?b.me:b.them]}>
   <Text style={b.text}>{m.text}</Text>
  </View>
 </View>;
}

function Conversation({game,act,thread,onBack,unreadElsewhere}:{game:any;act:P['act'];thread:Thread;onBack:()=>void;unreadElsewhere:number}){
 const scroll=useRef<ScrollViewInstance>(null),[paying,setPaying]=useState<TMsg|null>(null);
 const msgs=thread.msgs;
 useEffect(()=>{const t=setTimeout(()=>scroll.current?.scrollToEnd({animated:false}),30);return()=>clearTimeout(t);},[thread.id,msgs.length]);
 const open=msgs.find(m=>m.request?.status==='pending');
 const lastMine=[...msgs].reverse().find(m=>m.from==='me');
 const answer=(m:TMsg,yes:boolean)=>{tapHaptic();const ok=act(g=>yes?M.payRequest(g,thread.id,m.id):M.declineRequest(g,thread.id,m.id));if(ok)sound(yes?'confirm':'ui-click');setPaying(null);};
 const items:any[]=[];
 msgs.forEach((m,i)=>{
  const prev=msgs[i-1];
  if(!prev||new Date(m.date).getTime()-new Date(prev.date).getTime()>3600000)items.push(<Text key={`t${m.id}`} style={b.stamp}><Text style={{fontFamily:F.caps,color:GREY}}>{dayWord(game,m.date)}</Text>{' '+clock(new Date(m.date))}</Text>);
  if(m.from==='system'){items.push(<View key={m.id} style={b.result}>{(m.result||[]).map((line,j)=><Text key={j} style={[b.resultText,j===0&&{fontFamily:F.caps,color:INK}]}>{line}</Text>)}</View>);return;}
  const mine=m.from==='me',next=msgs[i+1],same=(x?:TMsg)=>!!x&&x.from===m.from&&x.from!=='system'&&!x.request&&!x.payment;
  if(m.payment){items.push(<View key={m.id} style={[b.row,{justifyContent:'flex-end',marginTop:8}]}><CashCard mine amount={m.payment.amount} label="Sent" status="Sent"/></View>);}
  else if(m.request?.cash){
   const r=m.request;
   if(m.text)items.push(<Bubble key={`${m.id}b`} m={m} first={!same(prev)} last mine={false}/>);
   items.push(<View key={m.id} style={[b.row,{marginTop:6}]}><View>
    <CashCard amount={r.amount} label="Asks for" note={r.note} status={STATUS[r.status]}/>
    {r.status==='pending'?<>
     <View style={c.buttons}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Refuse the ${money(r.amount)} request`} onPress={()=>answer(m,false)} style={({pressed})=>[c.btn,c.btnGrey,pressed&&{opacity:.6}]}><Text style={c.btnGreyText}>Refuse</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Pay ${money(r.amount)}`} onPress={()=>{tapHaptic();setPaying(m);}} style={({pressed})=>[c.btn,c.btnBlue,pressed&&{opacity:.7}]}><Text style={c.btnBlueText}>Pay in gold</Text></Pressable>
     </View>
     <Text style={c.due}>{dueText(M.weeksLeft(game,r))}</Text>
    </>:null}
   </View></View>);
  }else items.push(<Bubble key={m.id} m={m} first={!same(prev)} last={!same(next)||!!next?.request} mine={mine}/>);
  if(m===lastMine&&!msgs.slice(i+1).some(x=>x.from==='them'))items.push(<Text key="delivered" style={b.delivered}>{msgs.slice(i+1).length?'Read':'Sent by raven'}</Text>);
 });
 const favour=open&&!open.request?.cash?open:null;
 return <View style={{flex:1}}>
  <View style={b.top}>
   <Pressable accessibilityRole="button" accessibilityLabel="Back to conversations" onPress={onBack} hitSlop={10} style={b.back}>
    <Ionicons name="chevron-back" size={26} color={LAPIS}/>
    {unreadElsewhere>0?<View style={b.backBadge}><Text style={b.backBadgeText}>{unreadElsewhere}</Text></View>:null}
   </Pressable>
   <View style={{alignItems:'center',flex:1}}>
    <Face t={thread as any} size={46}/>
    <View style={{flexDirection:'row',alignItems:'center',marginTop:4}}><Text translate={false} numberOfLines={1} style={b.topName}>{thread.name}</Text></View>
    {thread.tag?<Text numberOfLines={1} style={b.topTag}>{thread.tag}</Text>:null}
   </View>
   <View style={{width:44}}/>
  </View>
  <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={{paddingHorizontal:12,paddingBottom:14,paddingTop:4}}>
   <Text style={b.service}>Carried by raven</Text>
   {items}
  </ScrollView>
  {favour?<View style={b.replies}>
   <Pressable accessibilityRole="button" onPress={()=>answer(favour,true)} style={({pressed})=>[b.reply,pressed&&{opacity:.6}]}><Text numberOfLines={2} style={b.replyText}>{favour.request!.yes}</Text></Pressable>
   <Pressable accessibilityRole="button" onPress={()=>answer(favour,false)} style={({pressed})=>[b.reply,pressed&&{opacity:.6}]}><Text numberOfLines={2} style={b.replyText}>{favour.request!.no}</Text></Pressable>
   <Text style={[c.due,{width:'100%',textAlign:'center',marginTop:2}]}>{dueText(M.weeksLeft(game,favour.request))}</Text>
  </View>:null}
  <View style={b.compose}>
   <MaterialCommunityIcons name="bird" size={18} color={GREY}/>
   <Text style={b.fieldText}>{open?'Choose your answer above and the raven takes it':'Your raven is resting on the sill'}</Text>
  </View>
  {paying?.request?<PaySheet game={game} name={thread.name} req={paying.request} onCancel={()=>setPaying(null)} onPay={()=>answer(paying,true)}/>:null}
 </View>;
}
const dueText=(w:number)=>w<=0?'Counts as a no when the week ends':`Counts as a no if you don't answer in ${w} week${w===1?'':'s'}`;

// The confirm card that slides up before gold leaves your purse: how much, who it goes to, your purse, one big Pay button.
function PaySheet({game,name,req,onCancel,onPay}:{game:any;name:string;req:Req;onCancel:()=>void;onPay:()=>void}){
 const insets=useSafeAreaInsets(),short=game.player.money<req.amount;
 return <View style={p.shade}>
  <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="Cancel payment"/>
  <View style={[p.card,{paddingBottom:Math.max(18,insets.bottom+8)}]}>
   <View style={p.head}>
    <View style={[c.cashMark,{width:24,height:24,borderRadius:12}]}><MaterialCommunityIcons name="sack" size={14} color="#FBF0D2"/></View>
    <Text style={p.headText}>Send gold</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={onCancel} hitSlop={10} style={p.x}><Ionicons name="close" size={18} color={INK}/></Pressable>
   </View>
   <View style={p.rowLine}><Text style={p.rowLabel}>To</Text><Text translate={false} style={p.rowValue}>{name}</Text></View>
   <View style={p.rowLine}><Text style={p.rowLabel}>From</Text><Text style={p.rowValue}>Your purse · {money(game.player.money)}</Text></View>
   {req.note?<View style={p.rowLine}><Text style={p.rowLabel}>For</Text><Text numberOfLines={1} style={p.rowValue}>{req.note}</Text></View>:null}
   <Text style={p.amount}>{money(req.amount)}</Text>
   <Pressable accessibilityRole="button" accessibilityLabel={short?'Not enough gold':`Pay ${money(req.amount)}`} disabled={short} onPress={onPay} style={({pressed})=>[p.pay,short&&{backgroundColor:OFF,borderBottomColor:OFF},pressed&&{opacity:.8}]}>
    <Text style={p.payText}>{short?'Not enough gold':`Pay ${money(req.amount)}`}</Text>
   </Pressable>
  </View>
 </View>;
}

function Row({game,t,last,onPress}:{game:any;t:Thread;last:boolean;onPress:()=>void}){
 const m=lastReal(t),waiting=t.msgs.some(x=>x.request?.status==='pending');
 return <Pressable accessibilityRole="button" accessibilityLabel={`${t.unread?'New raven. ':''}${t.name}. ${preview(m)}`} onPress={onPress} style={({pressed})=>[l.row,pressed&&{backgroundColor:V.water}]}>
  <View style={l.dotCol}>{t.unread?<View style={l.dot}/>:null}</View>
  <Face t={t as any} size={50}/>
  <View style={[l.body,!last&&l.line]}>
   <View style={{flexDirection:'row',alignItems:'center'}}>
    <Text translate={false} numberOfLines={1} style={l.name}>{t.name}</Text>
    <Text style={l.stamp}>{m?listStamp(game,m.date):''}</Text>
    <Ionicons name="chevron-forward" size={14} color={OFF} style={{marginLeft:4}}/>
   </View>
   <Text numberOfLines={2} style={l.preview}>{waiting?<Text style={{color:LAPIS,fontFamily:F.caps}}>Waiting on you · </Text>:null}{preview(m)}</Text>
  </View>
 </Pressable>;
}

export function MessagesSheet({game,act,visible,onClose,start}:{game:any;act:P['act'];visible:boolean;onClose:()=>void;start?:string|null}){
 const [open,setOpen]=useState<string|null>(null);
 const {height}=useWindowDimensions(),insets=useSafeAreaInsets();
 const list:Thread[]=M.threads(game),thread=list.find(t=>t.id===open);
 useEffect(()=>{if(!visible)setOpen(null);else if(start)show(start);},[visible,start]);
 // Opening a conversation marks it read.
 useEffect(()=>{if(thread?.unread)act(g=>M.readThread(g,thread.id));},[thread?.id,thread?.unread]);
 function show(id:string){setOpen(id);}
 const unread=list.reduce((n,t)=>n+(t.id===open?0:t.unread||0),0);
 return <Modal visible={visible} animationType="slide" transparent onRequestClose={()=>{if(open)setOpen(null);else onClose();}}>
  <View style={[parchment.overlay,{paddingTop:insets.top+10}]}>
   <View style={[parchment.sheet,{maxHeight:height*.94,paddingBottom:insets.bottom}]}>
    <View style={parchment.grabber}/>
    {thread?<Conversation game={game} act={act} thread={thread} onBack={()=>setOpen(null)} unreadElsewhere={unread}/>
    :<View style={{flex:1}}>
     <View style={l.topBar}>
      <View/>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={8} style={parchment.close}><Ionicons name="close" size={18} color={INK}/></Pressable>
     </View>
     <View style={{paddingHorizontal:16,paddingBottom:8}}>
      <Text style={parchment.kicker}>Short notes, by raven</Text>
      <Text style={parchment.title}>Ravens</Text>
     </View>
     <ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:24,flexGrow:1}} showsVerticalScrollIndicator={false}>
      {list.length?list.map((t,i)=><Row key={t.id} game={game} t={t} last={i===list.length-1} onPress={()=>{tapHaptic();show(t.id);}}/>)
      :<View style={l.empty}>
       <View style={l.emptyIcon}><MaterialCommunityIcons name="bird" size={42} color={V.moon}/></View>
       <Text style={l.emptyTitle}>No ravens yet</Text>
       <Text style={l.emptySub}>Once your name travels, ravens find your window at The Prancing Pony. Some carry kind words. Some want a share of your gold.</Text>
      </View>}
     </ScrollView>
    </View>}
   </View>
  </View>
 </Modal>;
}

/** A raven landing with the week's notes: a parchment slip that drops in from the top. Tapping opens the thread. */
export function MessageBanner({banner,onOpen,onClose}:{banner:{thread:string;name:string;text:string;count:number}|null;onOpen:(thread:string)=>void;onClose:()=>void}){
 const insets=useSafeAreaInsets();
 useEffect(()=>{if(!banner)return;sound('phone-notification');const t=setTimeout(onClose,6000);return()=>clearTimeout(t);},[banner]);
 if(!banner)return null;
 return <View pointerEvents="box-none" style={[n.wrap,{top:Math.max(8,insets.top+4)}]}>
  <Pressable accessibilityRole="button" accessibilityLabel={`A raven from ${banner.name}: ${banner.text}`} onPress={()=>{tapHaptic();onOpen(banner.thread);}} style={({pressed})=>[n.card,pressed&&{transform:[{scale:.98}]}]}>
   <View style={n.icon}><MaterialCommunityIcons name="bird" size={22} color="#F6E3C4"/></View>
   <View style={{flex:1}}>
    <View style={{flexDirection:'row',alignItems:'center'}}><Text translate={false} numberOfLines={1} style={n.name}>{banner.name}</Text><Text style={n.when}>just landed</Text></View>
    <Text numberOfLines={2} style={n.text}>{banner.text}</Text>
    {banner.count>1?<Text style={n.more}>{banner.count-1} more note{banner.count>2?'s':''}</Text>:null}
   </View>
  </Pressable>
 </View>;
}

const l=StyleSheet.create({
 topBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingTop:8,height:44},
 row:{flexDirection:'row',alignItems:'flex-start',paddingLeft:2,paddingTop:12,marginHorizontal:12,marginBottom:8,borderRadius:14,backgroundColor:V.velvet,borderWidth:1,borderColor:V.paperEdge,borderBottomWidth:3,borderBottomColor:V.lip},
 dotCol:{width:16,alignItems:'center',paddingTop:21},
 dot:{width:8,height:8,borderRadius:4,backgroundColor:PAPER.wax},
 body:{flex:1,marginLeft:10,paddingRight:14,paddingBottom:12,minHeight:58},
 line:{},
 name:{flex:1,fontFamily:F.caps,fontSize:16.5,color:INK,marginRight:8},
 stamp:{fontFamily:F.semi,fontSize:13,color:GREY},
 preview:{fontFamily:F.body,fontStyle:'italic',fontSize:14.5,color:GREY,lineHeight:20,marginTop:2},
 empty:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:40,paddingBottom:40},
 emptyIcon:{width:84,height:84,borderRadius:42,alignItems:'center',justifyContent:'center',marginBottom:18,backgroundColor:V.velvet,borderWidth:1.5,borderColor:'#C9A14A'},
 emptyTitle:{fontFamily:F.display,fontSize:22,color:INK},
 emptySub:{fontFamily:F.body,fontSize:15,color:GREY,textAlign:'center',lineHeight:21,marginTop:6},
});
const b=StyleSheet.create({
 top:{flexDirection:'row',alignItems:'flex-start',paddingHorizontal:6,paddingTop:6,paddingBottom:10,borderBottomWidth:1,borderBottomColor:LINE,backgroundColor:V.water},
 back:{width:44,flexDirection:'row',alignItems:'center',paddingTop:8},
 backBadge:{minWidth:20,height:20,borderRadius:10,backgroundColor:PAPER.wax,alignItems:'center',justifyContent:'center',paddingHorizontal:5,marginLeft:-4},
 backBadgeText:{fontFamily:F.caps,color:'#fff',fontSize:12},
 topName:{fontFamily:F.display,fontSize:15,color:INK,maxWidth:240},
 topTag:{fontFamily:F.body,fontStyle:'italic',fontSize:12,color:GREY,marginTop:1,maxWidth:260,textAlign:'center'},
 service:{alignSelf:'center',fontFamily:F.caps,fontSize:10.5,letterSpacing:1.6,textTransform:'uppercase',color:GREY,marginTop:8,marginBottom:2},
 stamp:{alignSelf:'center',textAlign:'center',fontFamily:F.semi,fontSize:11.5,color:GREY,marginTop:14,marginBottom:4},
 row:{flexDirection:'row'},
 bubble:{maxWidth:'80%',borderRadius:4,paddingHorizontal:14,paddingVertical:10,borderWidth:1,shadowColor:'#3C2610',shadowOpacity:.12,shadowRadius:5,shadowOffset:{width:0,height:2},elevation:1},
 them:{backgroundColor:V.plush,borderColor:V.paperEdge,transform:[{rotate:'-0.4deg'}]},
 me:{backgroundColor:'#E7ECF6',borderColor:'#B9C6E0',borderLeftWidth:3,borderLeftColor:LAPIS,transform:[{rotate:'0.4deg'}]},
 text:{fontFamily:F.body,fontSize:16.5,lineHeight:22,color:INK},
 delivered:{alignSelf:'flex-end',fontFamily:F.semi,fontSize:11,color:GREY,marginTop:4,marginRight:4},
 result:{alignSelf:'center',maxWidth:'88%',alignItems:'center',marginTop:10,marginBottom:2,paddingHorizontal:12,paddingVertical:7,borderTopWidth:1,borderBottomWidth:1,borderColor:LINE},
 resultText:{fontFamily:F.body,fontStyle:'italic',fontSize:12.5,color:GREY,textAlign:'center',lineHeight:17},
 replies:{flexDirection:'row',flexWrap:'wrap',gap:8,paddingHorizontal:12,paddingTop:10,paddingBottom:4,borderTopWidth:1,borderTopColor:LINE,backgroundColor:V.water},
 reply:{flex:1,minHeight:44,borderRadius:12,backgroundColor:V.velvet,borderWidth:1,borderColor:V.paperEdge,borderBottomWidth:3,borderBottomColor:V.lip,alignItems:'center',justifyContent:'center',paddingHorizontal:10,paddingVertical:6},
 replyText:{fontFamily:F.caps,fontSize:14.5,color:LAPIS,textAlign:'center'},
 compose:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingHorizontal:10,paddingVertical:10,backgroundColor:V.water},
 fieldText:{fontFamily:F.body,fontStyle:'italic',fontSize:14,color:GREY},
});
const c=StyleSheet.create({
 card:{width:236,borderRadius:10,padding:14,paddingBottom:12,borderWidth:1,borderColor:'#C9A14A'},
 cardTop:{flexDirection:'row',alignItems:'center'},
 cashMark:{width:20,height:20,borderRadius:10,backgroundColor:V.amberDeep,alignItems:'center',justifyContent:'center'},
 cashWord:{fontFamily:F.display,color:INK,fontSize:15,marginLeft:6},
 cardLabel:{fontFamily:F.semi,color:GREY,fontSize:13,marginLeft:'auto'},
 amount:{fontFamily:F.heavy,color:V.amberDeep,fontSize:32,marginTop:10},
 note:{fontFamily:F.body,fontStyle:'italic',color:GREY,fontSize:13,marginTop:4},
 statusRow:{flexDirection:'row',alignItems:'center',marginTop:10},
 statusDot:{width:7,height:7,borderRadius:4,marginRight:6},
 status:{fontFamily:F.caps,color:INK,fontSize:13},
 buttons:{flexDirection:'row',gap:8,marginTop:8,width:236},
 btn:{flex:1,height:40,borderRadius:12,alignItems:'center',justifyContent:'center',borderBottomWidth:3},
 btnGrey:{backgroundColor:V.velvet,borderWidth:1,borderColor:V.paperEdge,borderBottomColor:V.lip},btnGreyText:{fontFamily:F.caps,fontSize:15,color:INK},
 btnBlue:{backgroundColor:LAPIS,borderBottomColor:V.accentDeep},btnBlueText:{fontFamily:F.caps,fontSize:15,color:'#fff'},
 due:{fontFamily:F.semi,fontSize:11,color:GREY,marginTop:5,marginLeft:4},
});
const p=StyleSheet.create({
 shade:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(20,12,6,.45)',justifyContent:'flex-end'},
 card:{backgroundColor:V.velvet,borderTopLeftRadius:22,borderTopRightRadius:22,paddingHorizontal:20,paddingTop:16,borderTopWidth:2,borderColor:'#C9A14A'},
 head:{flexDirection:'row',alignItems:'center',marginBottom:12},
 headText:{fontFamily:F.display,color:INK,fontSize:20,marginLeft:8},
 x:{marginLeft:'auto',width:30,height:30,borderRadius:15,backgroundColor:V.water,alignItems:'center',justifyContent:'center'},
 rowLine:{flexDirection:'row',alignItems:'center',paddingVertical:10,borderTopWidth:1,borderTopColor:LINE},
 rowLabel:{width:56,fontFamily:F.caps,color:GREY,fontSize:14},
 rowValue:{flex:1,fontFamily:F.semi,color:INK,fontSize:15},
 amount:{fontFamily:F.heavy,color:V.amberDeep,fontSize:44,textAlign:'center',marginVertical:14},
 pay:{height:52,borderRadius:14,backgroundColor:LAPIS,alignItems:'center',justifyContent:'center',borderBottomWidth:4,borderBottomColor:V.accentDeep},
 payText:{fontFamily:F.caps,color:'#fff',fontSize:17},
});
const n=StyleSheet.create({
 wrap:{position:'absolute',left:10,right:10,zIndex:100,alignItems:'center'},
 card:{flexDirection:'row',alignItems:'center',gap:10,width:'100%',maxWidth:520,backgroundColor:V.plush,borderRadius:14,borderWidth:1.5,borderColor:'#C9A14A',paddingHorizontal:12,paddingVertical:11,shadowColor:'#3C2610',shadowOpacity:.25,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:10},
 icon:{width:40,height:40,borderRadius:20,backgroundColor:V.ink,alignItems:'center',justifyContent:'center'},
 name:{flex:1,fontFamily:F.caps,fontSize:15,color:INK},
 when:{fontFamily:F.semi,fontSize:12,color:GREY,marginLeft:6},
 text:{fontFamily:F.body,fontSize:15,color:INK,lineHeight:19,marginTop:1},
 more:{fontFamily:F.semi,fontSize:12,color:GREY,marginTop:2},
});
