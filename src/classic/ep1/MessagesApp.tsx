import {useEffect,useRef,useState} from 'react';
import {Pressable,ScrollView,StyleSheet,View,useWindowDimensions,type ScrollViewInstance} from 'react-native';
import {Modal} from '../NoticeModal';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {tapHaptic} from '../../haptics';
import {sound} from '../../audio';
import {Image} from 'react-native';
import {Avatar,IMG,Ionicons,money} from './kit';
import * as Msg from '../../../strategy/classic-messages.js';
import type {P} from '../ui';

// The Messages sheet, styled after a phone's own texting app: a conversation list with unread dots, blue and grey
// bubbles with tails, day and time stamps, "Delivered" under your last text, and Cash request bubbles you pay or decline
// (paying opens a small confirm card). Favours get two quick replies above the text field. What each answer did shows
// as a small grey note in the thread. The rules are in strategy/classic-messages.js.

const BLUE='#0A84FF',GREY_BUBBLE='#E9E9EB',INK='#000',GREY='#8E8E93',LINE='#C6C6C8',RED='#FF3B30';
const M:any=Msg;

type Req={scene?:string;story?:number;cash:boolean;amount:number;status:'pending'|'paid'|'declined'|'ignored';due:number;note?:string;yes?:string|null;no?:string};
type TMsg={id:string;from:'them'|'me'|'system';text:string;date:string;week:number;request?:Req;payment?:{amount:number};result?:string[]};
type Thread={id:string;key:string;name:string;tag:string;kind:string;celebId?:string|null;msgs:TMsg[];unread:number};

// ---- time stamps, like the phone's: Today 9:41 PM, Yesterday, Tuesday, then the date ----
const clock=(d:Date)=>d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
function dayWord(game:any,iso:string){
 const now=new Date(game.date),d=new Date(iso),days=Math.floor((new Date(now.toDateString()).getTime()-new Date(d.toDateString()).getTime())/86400000);
 if(days<=0)return 'Today';if(days===1)return 'Yesterday';
 if(days<7)return d.toLocaleDateString('en-US',{weekday:'long'});
 return d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
}
const listStamp=(game:any,iso:string)=>{const w=dayWord(game,iso);return w==='Today'?clock(new Date(iso)):w==='Yesterday'||!/,/.test(w)?w:new Date(iso).toLocaleDateString('en-US',{month:'numeric',day:'numeric',year:'2-digit'});};
const threadStamp=(game:any,iso:string)=>`${dayWord(game,iso)} ${clock(new Date(iso))}`;
function preview(m?:TMsg){
 if(!m)return '';
 if(m.payment)return `Cash: ${money(m.payment.amount)} sent`;
 if(m.request?.cash)return m.text||`Cash request: ${money(m.request.amount)}`;
 if(m.from==='system')return m.result?.[0]||'';
 return m.text;
}
const lastReal=(t:Thread)=>[...t.msgs].reverse().find(m=>m.from!=='system');

// People without a photo get the phone's grey initials circle.
function Face({t,size}:{t:{name:string;celebId?:string|null;kind?:string};size:number}){
 const parts=String(t.name||'?').replace(/^(Aunt|Uncle)\s+/,'').trim().split(/\s+/);
 const letters=parts.length>1?parts[0][0]+parts[parts.length-1][0]:parts[0].slice(0,1);
 return <Avatar name={t.name} celebId={t.kind==='npc'?t.celebId:null} size={size} fallback={<LinearGradient colors={['#A9AFBA','#868B95']} style={{width:size,height:size,borderRadius:size/2,alignItems:'center',justifyContent:'center'}}>
  <Text style={{color:'#fff',fontSize:size*.4,fontWeight:'600',letterSpacing:.5}}>{letters.toUpperCase()}</Text>
 </LinearGradient>}/>;
}

// ---- the Cash card: a request from them, or money you sent ----
function CashCard({amount,label,note,status,mine}:{amount:number;label:string;note?:string;status?:string;mine?:boolean}){
 return <LinearGradient colors={mine?['#2b2b2e','#0b0b0c']:['#1f1f22','#050506']} start={{x:0,y:0}} end={{x:1,y:1}} style={c.card}>
  <View style={c.cardTop}>
   <View style={c.cashMark}><Ionicons name="logo-usd" size={12} color="#0b0b0c"/></View>
   <Text style={c.cashWord}>Cash</Text>
   <Text style={c.cardLabel}>{label}</Text>
  </View>
  <Text style={c.amount}>{money(amount)}</Text>
  {note?<Text numberOfLines={2} style={c.note}>{note}</Text>:null}
  {status?<View style={c.statusRow}><View style={[c.statusDot,{backgroundColor:status==='Paid'||status==='Sent'?'#30D158':status==='Waiting'?'#FFD60A':'#8E8E93'}]}/><Text style={c.status}>{status}</Text></View>:null}
 </LinearGradient>;
}
const STATUS={pending:'Waiting',paid:'Paid',declined:'Declined',ignored:'Expired'};

// The tail is the usual two-piece trick: a bubble-coloured corner, then a sheet-coloured scoop cut out of it.
function Bubble({m,first,last,mine}:{m:TMsg;first:boolean;last:boolean;mine:boolean}){
 return <View style={[b.row,mine?{justifyContent:'flex-end'}:null,{marginTop:first?8:2}]}>
  {last?<><View style={[b.tail,mine?b.tailMe:b.tailThem]}/><View style={[b.scoop,mine?b.scoopMe:b.scoopThem]}/></>:null}
  <View style={[b.bubble,mine?b.me:b.them]}>
   <Text style={[b.text,mine&&{color:'#fff'}]}>{m.text}</Text>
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
  if(!prev||new Date(m.date).getTime()-new Date(prev.date).getTime()>3600000)items.push(<Text key={`t${m.id}`} style={b.stamp}><Text style={{fontWeight:'600',color:GREY}}>{threadStamp(game,m.date).split(' ')[0]}</Text>{' '+threadStamp(game,m.date).split(' ').slice(1).join(' ')}</Text>);
  if(m.from==='system'){items.push(<View key={m.id} style={b.result}>{(m.result||[]).map((line,j)=><Text key={j} style={[b.resultText,j===0&&{fontWeight:'600',color:'#3A3A3C'}]}>{line}</Text>)}</View>);return;}
  const mine=m.from==='me',next=msgs[i+1],same=(x?:TMsg)=>!!x&&x.from===m.from&&x.from!=='system'&&!x.request&&!x.payment;
  if(m.payment){items.push(<View key={m.id} style={[b.row,{justifyContent:'flex-end',marginTop:8}]}><CashCard mine amount={m.payment.amount} label="Payment" status="Sent"/></View>);}
  else if(m.request?.cash){
   const r=m.request;
   if(m.text)items.push(<Bubble key={`${m.id}b`} m={m} first={!same(prev)} last mine={false}/>);
   items.push(<View key={m.id} style={[b.row,{marginTop:6}]}><View>
    <CashCard amount={r.amount} label="Request" note={r.note} status={STATUS[r.status]}/>
    {r.status==='pending'?<>
     <View style={c.buttons}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Decline ${money(r.amount)} request`} onPress={()=>answer(m,false)} style={({pressed})=>[c.btn,c.btnGrey,pressed&&{opacity:.6}]}><Text style={c.btnGreyText}>Decline</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Pay ${money(r.amount)}`} onPress={()=>{tapHaptic();setPaying(m);}} style={({pressed})=>[c.btn,c.btnBlue,pressed&&{opacity:.7}]}><Text style={c.btnBlueText}>Pay</Text></Pressable>
     </View>
     <Text style={c.due}>{dueText(M.weeksLeft(game,r))}</Text>
    </>:null}
   </View></View>);
  }else items.push(<Bubble key={m.id} m={m} first={!same(prev)} last={!same(next)||!!next?.request} mine={mine}/>);
  if(m===lastMine&&!msgs.slice(i+1).some(x=>x.from==='them'))items.push(<Text key="delivered" style={b.delivered}>{msgs.slice(i+1).length?'Read':'Delivered'}</Text>);
 });
 const favour=open&&!open.request?.cash?open:null;
 return <View style={{flex:1}}>
  <View style={b.top}>
   <Pressable accessibilityRole="button" accessibilityLabel="Back to conversations" onPress={onBack} hitSlop={10} style={b.back}>
    <Ionicons name="chevron-back" size={28} color={BLUE}/>
    {unreadElsewhere>0?<View style={b.backBadge}><Text style={b.backBadgeText}>{unreadElsewhere}</Text></View>:null}
   </Pressable>
   <View style={{alignItems:'center',flex:1}}>
    <Face t={thread as any} size={46}/>
    <View style={{flexDirection:'row',alignItems:'center',marginTop:4}}><Text translate={false} numberOfLines={1} style={b.topName}>{thread.name}</Text><Ionicons name="chevron-forward" size={11} color={GREY} style={{marginLeft:2}}/></View>
    {thread.tag?<Text numberOfLines={1} style={b.topTag}>{thread.tag}</Text>:null}
   </View>
   <View style={{width:44}}/>
  </View>
  <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={{paddingHorizontal:12,paddingBottom:14,paddingTop:4}}>
   <Text style={b.service}>Text Message</Text>
   {items}
  </ScrollView>
  {favour?<View style={b.replies}>
   <Pressable accessibilityRole="button" onPress={()=>answer(favour,true)} style={({pressed})=>[b.reply,pressed&&{opacity:.6}]}><Text numberOfLines={2} style={b.replyText}>{favour.request!.yes}</Text></Pressable>
   <Pressable accessibilityRole="button" onPress={()=>answer(favour,false)} style={({pressed})=>[b.reply,pressed&&{opacity:.6}]}><Text numberOfLines={2} style={b.replyText}>{favour.request!.no}</Text></Pressable>
   <Text style={[c.due,{width:'100%',textAlign:'center',marginTop:2}]}>{dueText(M.weeksLeft(game,favour.request))}</Text>
  </View>:null}
  <View style={b.compose}>
   <View style={b.plus}><Ionicons name="add" size={22} color="#8E8E93"/></View>
   <View style={b.field}><Text style={b.fieldText}>{open?'Answer with the buttons above':'Text Message'}</Text><Ionicons name="mic-outline" size={18} color="#8E8E93"/></View>
  </View>
  {paying?.request?<PaySheet game={game} name={thread.name} req={paying.request} onCancel={()=>setPaying(null)} onPay={()=>answer(paying,true)}/>:null}
 </View>;
}
const dueText=(w:number)=>w<=0?'Counts as a no when the week ends':`Counts as a no if you don't answer in ${w} week${w===1?'':'s'}`;

// The confirm card that slides up before money leaves: amount, who it goes to, your balance, one big Pay button.
function PaySheet({game,name,req,onCancel,onPay}:{game:any;name:string;req:Req;onCancel:()=>void;onPay:()=>void}){
 const insets=useSafeAreaInsets(),short=game.player.money<req.amount;
 return <View style={p.shade}>
  <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="Cancel payment"/>
  <View style={[p.card,{paddingBottom:Math.max(18,insets.bottom+8)}]}>
   <View style={p.head}>
    <View style={[c.cashMark,{width:22,height:22,borderRadius:11,backgroundColor:'#fff'}]}><Ionicons name="logo-usd" size={14} color="#000"/></View>
    <Text style={p.headText}>Cash</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={onCancel} hitSlop={10} style={p.x}><Ionicons name="close" size={18} color="#EBEBF5"/></Pressable>
   </View>
   <View style={p.rowLine}><Text style={p.rowLabel}>To</Text><Text translate={false} style={p.rowValue}>{name}</Text></View>
   <View style={p.rowLine}><Text style={p.rowLabel}>From</Text><Text style={p.rowValue}>Cash balance · {money(game.player.money)}</Text></View>
   {req.note?<View style={p.rowLine}><Text style={p.rowLabel}>For</Text><Text numberOfLines={1} style={p.rowValue}>{req.note}</Text></View>:null}
   <Text style={p.amount}>{money(req.amount)}</Text>
   <Pressable accessibilityRole="button" accessibilityLabel={short?'Not enough cash':`Pay ${money(req.amount)}`} disabled={short} onPress={onPay} style={({pressed})=>[p.pay,short&&{backgroundColor:'#3A3A3C'},pressed&&{opacity:.8}]}>
    <Text style={p.payText}>{short?'Not enough cash':`Pay ${money(req.amount)}`}</Text>
   </Pressable>
  </View>
 </View>;
}

function Row({game,t,last,onPress}:{game:any;t:Thread;last:boolean;onPress:()=>void}){
 const m=lastReal(t),waiting=t.msgs.some(x=>x.request?.status==='pending');
 return <Pressable accessibilityRole="button" accessibilityLabel={`${t.unread?'Unread. ':''}${t.name}. ${preview(m)}`} onPress={onPress} style={({pressed})=>[l.row,pressed&&{backgroundColor:'#E5E5EA'}]}>
  <View style={l.dotCol}>{t.unread?<View style={l.dot}/>:null}</View>
  <Face t={t as any} size={50}/>
  <View style={[l.body,!last&&l.line]}>
   <View style={{flexDirection:'row',alignItems:'center'}}>
    <Text translate={false} numberOfLines={1} style={l.name}>{t.name}</Text>
    <Text style={l.stamp}>{m?listStamp(game,m.date):''}</Text>
    <Ionicons name="chevron-forward" size={14} color="#C7C7CC" style={{marginLeft:4}}/>
   </View>
   <Text numberOfLines={2} style={l.preview}>{waiting?<Text style={{color:BLUE,fontWeight:'600'}}>Waiting for you · </Text>:null}{preview(m)}</Text>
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
  <View style={[l.overlay,{paddingTop:insets.top+10}]}>
   <View style={[l.sheet,{maxHeight:height*.94,paddingBottom:insets.bottom}]}>
    <View style={l.grabber}/>
    {thread?<Conversation game={game} act={act} thread={thread} onBack={()=>setOpen(null)} unreadElsewhere={unread}/>
    :<View style={{flex:1}}>
     <View style={l.topBar}>
      <Text style={[l.topAction,{color:list.length?BLUE:'#C7C7CC'}]}>Edit</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={8} style={l.close}><Ionicons name="close" size={18} color="#3C3C43"/></Pressable>
     </View>
     <Text style={l.title}>Messages</Text>
     <View style={l.search}><Ionicons name="search" size={16} color={GREY}/><Text style={l.searchText}>Search</Text></View>
     <ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:24,flexGrow:1}} showsVerticalScrollIndicator={false}>
      {list.length?list.map((t,i)=><Row key={t.id} game={game} t={t} last={i===list.length-1} onPress={()=>{tapHaptic();show(t.id);}}/>)
      :<View style={l.empty}>
       <LinearGradient colors={['#E4FBE7','#C9F4D0']} style={l.emptyIcon}><Ionicons name="chatbubble-ellipses" size={38} color="#30C04F"/></LinearGradient>
       <Text style={l.emptyTitle}>No Messages</Text>
       <Text style={l.emptySub}>When something big happens in your career, people start texting. Some of them will want a piece of it.</Text>
      </View>}
     </ScrollView>
    </View>}
   </View>
  </View>
 </Modal>;
}

/** The phone's drop-down notification for texts that came in with the week. Tapping opens the conversation. */
export function MessageBanner({banner,onOpen,onClose}:{banner:{thread:string;name:string;text:string;count:number}|null;onOpen:(thread:string)=>void;onClose:()=>void}){
 const insets=useSafeAreaInsets();
 useEffect(()=>{if(!banner)return;sound('phone-notification');const t=setTimeout(onClose,6000);return()=>clearTimeout(t);},[banner]);
 if(!banner)return null;
 return <View pointerEvents="box-none" style={[n.wrap,{top:Math.max(8,insets.top+4)}]}>
  <Pressable accessibilityRole="button" accessibilityLabel={`New message from ${banner.name}: ${banner.text}`} onPress={()=>{tapHaptic();onOpen(banner.thread);}} style={({pressed})=>[n.card,pressed&&{transform:[{scale:.98}]}]}>
   <Image source={IMG.apps.messages} style={n.icon}/>
   <View style={{flex:1}}>
    <View style={{flexDirection:'row',alignItems:'center'}}><Text translate={false} numberOfLines={1} style={n.name}>{banner.name}</Text><Text style={n.when}>now</Text></View>
    <Text numberOfLines={2} style={n.text}>{banner.text}</Text>
    {banner.count>1?<Text style={n.more}>{banner.count-1} more message{banner.count>2?'s':''}</Text>:null}
   </View>
  </Pressable>
 </View>;
}

const l=StyleSheet.create({
 overlay:{flex:1,backgroundColor:'rgba(0,0,0,.4)',justifyContent:'flex-end'},
 sheet:{flex:1,backgroundColor:'#fff',borderTopLeftRadius:14,borderTopRightRadius:14,overflow:'hidden'},
 grabber:{alignSelf:'center',width:36,height:5,borderRadius:3,backgroundColor:'#D1D1D6',marginTop:6,marginBottom:2},
 topBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingTop:8,height:44},
 topAction:{fontSize:17},
 close:{width:30,height:30,borderRadius:15,backgroundColor:'#EFEFF4',alignItems:'center',justifyContent:'center'},
 title:{fontSize:34,fontWeight:'700',color:INK,paddingHorizontal:16,letterSpacing:.2},
 search:{flexDirection:'row',alignItems:'center',gap:6,marginHorizontal:16,marginTop:8,marginBottom:6,height:36,borderRadius:10,backgroundColor:'#EEEEF0',paddingHorizontal:8},
 searchText:{fontSize:17,color:GREY},
 row:{flexDirection:'row',alignItems:'flex-start',paddingLeft:2,paddingTop:10,backgroundColor:'#fff'},
 dotCol:{width:18,alignItems:'center',paddingTop:21},
 dot:{width:10,height:10,borderRadius:5,backgroundColor:BLUE},
 body:{flex:1,marginLeft:10,paddingRight:14,paddingBottom:11,minHeight:62},
 line:{borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:LINE},
 name:{flex:1,fontSize:17,fontWeight:'600',color:INK,marginRight:8},
 stamp:{fontSize:15,color:GREY},
 preview:{fontSize:15,color:GREY,lineHeight:20,marginTop:1},
 empty:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:40,paddingBottom:40},
 emptyIcon:{width:84,height:84,borderRadius:42,alignItems:'center',justifyContent:'center',marginBottom:18},
 emptyTitle:{fontSize:22,fontWeight:'700',color:INK},
 emptySub:{fontSize:15,color:GREY,textAlign:'center',lineHeight:21,marginTop:6},
});
const b=StyleSheet.create({
 top:{flexDirection:'row',alignItems:'flex-start',paddingHorizontal:6,paddingTop:6,paddingBottom:8,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:LINE,backgroundColor:'#F7F7F9'},
 back:{width:44,flexDirection:'row',alignItems:'center',paddingTop:8},
 backBadge:{minWidth:20,height:20,borderRadius:10,backgroundColor:BLUE,alignItems:'center',justifyContent:'center',paddingHorizontal:5,marginLeft:-4},
 backBadgeText:{color:'#fff',fontSize:12,fontWeight:'700'},
 topName:{fontSize:12,color:INK,maxWidth:220},
 topTag:{fontSize:11,color:GREY,marginTop:1,maxWidth:240},
 service:{alignSelf:'center',fontSize:11,color:GREY,marginTop:8,marginBottom:2},
 stamp:{alignSelf:'center',textAlign:'center',fontSize:11,color:GREY,marginTop:14,marginBottom:4},
 row:{flexDirection:'row'},
 bubble:{maxWidth:'76%',borderRadius:18,paddingHorizontal:13,paddingVertical:8},
 them:{backgroundColor:GREY_BUBBLE},
 me:{backgroundColor:BLUE},
 text:{fontSize:16.5,lineHeight:21,color:INK},
 tail:{position:'absolute',bottom:0,width:20,height:18},
 tailThem:{left:-7,backgroundColor:GREY_BUBBLE,borderBottomRightRadius:16},
 tailMe:{right:-7,backgroundColor:BLUE,borderBottomLeftRadius:16},
 scoop:{position:'absolute',bottom:0,width:10,height:20,backgroundColor:'#fff'},
 scoopThem:{left:-10,borderBottomRightRadius:10},
 scoopMe:{right:-10,borderBottomLeftRadius:10},
 delivered:{alignSelf:'flex-end',fontSize:11,color:GREY,marginTop:3,marginRight:4},
 result:{alignSelf:'center',maxWidth:'88%',alignItems:'center',marginTop:10,marginBottom:2,paddingHorizontal:12,paddingVertical:7,borderRadius:12,backgroundColor:'#F2F2F7'},
 resultText:{fontSize:12,color:'#6C6C70',textAlign:'center',lineHeight:16},
 replies:{flexDirection:'row',flexWrap:'wrap',gap:8,paddingHorizontal:12,paddingTop:8,paddingBottom:4,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:LINE,backgroundColor:'#fff'},
 reply:{flex:1,minHeight:40,borderRadius:20,borderWidth:1.5,borderColor:BLUE,alignItems:'center',justifyContent:'center',paddingHorizontal:10,paddingVertical:6},
 replyText:{fontSize:14.5,color:BLUE,fontWeight:'600',textAlign:'center'},
 compose:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:10,paddingVertical:8,backgroundColor:'#fff'},
 plus:{width:34,height:34,borderRadius:17,backgroundColor:'#EEEEF0',alignItems:'center',justifyContent:'center'},
 field:{flex:1,height:36,borderRadius:18,borderWidth:1,borderColor:'#D1D1D6',flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12},
 fieldText:{fontSize:16,color:'#C7C7CC'},
});
const c=StyleSheet.create({
 card:{width:236,borderRadius:18,padding:14,paddingBottom:12},
 cardTop:{flexDirection:'row',alignItems:'center'},
 cashMark:{width:18,height:18,borderRadius:9,backgroundColor:'#fff',alignItems:'center',justifyContent:'center'},
 cashWord:{color:'#fff',fontSize:15,fontWeight:'700',marginLeft:5,letterSpacing:-.2},
 cardLabel:{color:'#AEAEB2',fontSize:13,marginLeft:'auto'},
 amount:{color:'#fff',fontSize:40,fontWeight:'700',marginTop:14,letterSpacing:-.5},
 note:{color:'#D1D1D6',fontSize:13,marginTop:4},
 statusRow:{flexDirection:'row',alignItems:'center',marginTop:10},
 statusDot:{width:7,height:7,borderRadius:4,marginRight:6},
 status:{color:'#EBEBF5',fontSize:13,fontWeight:'600'},
 buttons:{flexDirection:'row',gap:8,marginTop:8,width:236},
 btn:{flex:1,height:38,borderRadius:19,alignItems:'center',justifyContent:'center'},
 btnGrey:{backgroundColor:'#E9E9EB'},btnGreyText:{fontSize:16,fontWeight:'600',color:INK},
 btnBlue:{backgroundColor:BLUE},btnBlueText:{fontSize:16,fontWeight:'700',color:'#fff'},
 due:{fontSize:11,color:GREY,marginTop:5,marginLeft:4},
});
const p=StyleSheet.create({
 shade:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(0,0,0,.35)',justifyContent:'flex-end'},
 card:{backgroundColor:'#1C1C1E',borderTopLeftRadius:22,borderTopRightRadius:22,paddingHorizontal:20,paddingTop:16},
 head:{flexDirection:'row',alignItems:'center',marginBottom:12},
 headText:{color:'#fff',fontSize:20,fontWeight:'700',marginLeft:8},
 x:{marginLeft:'auto',width:30,height:30,borderRadius:15,backgroundColor:'#3A3A3C',alignItems:'center',justifyContent:'center'},
 rowLine:{flexDirection:'row',alignItems:'center',paddingVertical:10,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:'#38383A'},
 rowLabel:{width:56,color:'#8E8E93',fontSize:15},
 rowValue:{flex:1,color:'#fff',fontSize:15},
 amount:{color:'#fff',fontSize:48,fontWeight:'700',textAlign:'center',marginVertical:14,letterSpacing:-.5},
 pay:{height:52,borderRadius:14,backgroundColor:BLUE,alignItems:'center',justifyContent:'center'},
 payText:{color:'#fff',fontSize:18,fontWeight:'700'},
});
const n=StyleSheet.create({
 wrap:{position:'absolute',left:10,right:10,zIndex:100,alignItems:'center'},
 card:{flexDirection:'row',alignItems:'center',gap:10,width:'100%',maxWidth:520,backgroundColor:'rgba(245,245,247,.97)',borderRadius:20,paddingHorizontal:12,paddingVertical:11,shadowColor:'#000',shadowOpacity:.18,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:10},
 icon:{width:38,height:38,borderRadius:9},
 name:{flex:1,fontSize:15,fontWeight:'600',color:INK},
 when:{fontSize:13,color:GREY,marginLeft:6},
 text:{fontSize:15,color:'#1C1C1E',lineHeight:19,marginTop:1},
 more:{fontSize:12,color:GREY,marginTop:2},
});
