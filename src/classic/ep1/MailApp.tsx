import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Animated,PanResponder,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Modal} from '../NoticeModal';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../../CampaignText';
import {tapHaptic} from '../../haptics';
import {Ionicons} from './kit';
import {F,V} from '../vice/theme';
import {PAPER,SenderMark,WaxSeal,parchment} from './parchment';
import type {P} from '../ui';

// Letters: sealed parchment from named senders (the great houses, the Tourney heralds, the bards, your household).
// A wax seal on each one (broken once read), letters grouped by week, swipe left to burn one (with undo), a filter
// for unopened letters, and a full reading view with newer/older arrows. Same data as before: game.mail.

type Mail={id:string;from:string;subject:string;body:string;date:string;read:boolean};
type Kind={icon:keyof typeof Ionicons.glyphMap;label:string};

const INK=PAPER.ink,GREY=PAPER.faded,RED=V.pink,LAPIS=V.cyan,OFF=V.dim;

// Who sent it decides the little label under the seal ("Sealed by the Small Council").
function kindOf(from:string):Kind|null{
 const f=String(from||'').toLowerCase();
 if(f.includes('attorney')||f.includes('maester'))return {icon:'document-text',label:'the maesters'};
 if(f.includes('court')||f.includes('clerk')||f.includes('council'))return {icon:'hammer',label:'the Small Council'};
 if(f.includes('manager')||f.includes('steward'))return {icon:'key',label:'your steward'};
 if(f.includes('academy')||f.includes('committee')||f.includes('award')||f.includes('tourney'))return {icon:'trophy',label:'the Tourney heralds'};
 if(f.includes('hall of heroes'))return {icon:'trophy',label:'the Hall of Heroes'};
 if(f.includes('bard'))return {icon:'musical-notes',label:'the bards'};
 if(f.includes('bank'))return {icon:'cash',label:'the Iron Bank'};
 if(f.includes('lannister'))return {icon:'shield',label:'House Lannister'};
 return null;
}

// Template senders still in older saves, as they read in the Realms.
const ALIAS:Record<string,string>={'Your manager':'Your steward','Recording Academy':'The Tourney heralds','Documentary Distribution Team':'The Novigrad players'};
const who=(from:string)=>ALIAS[from]||from;

function SenderPicture({from,size,broken}:{from:string;size:number;broken?:boolean}){
 return <SenderMark name={who(from)} size={size} broken={broken}/>;
}

const daysBetween=(game:any,iso:string)=>Math.max(0,Math.floor((new Date(game.date).getTime()-new Date(iso).getTime())/86400000));
function stamp(game:any,iso:string){
 const d=daysBetween(game,iso),when=new Date(iso),now=new Date(game.date);
 if(d<1)return 'This day';
 if(d<7)return when.toLocaleDateString('en-GB',{weekday:'long'});
 return when.toLocaleDateString('en-GB',when.getFullYear()===now.getFullYear()?{day:'numeric',month:'short'}:{day:'numeric',month:'short',year:'numeric'});
}
const fullStamp=(iso:string)=>`Written ${new Date(iso).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}`;
function section(game:any,iso:string){const d=daysBetween(game,iso);return d<7?'This week':d<14?'Last week':d<31?'Earlier this moon':'Older letters';}

// A row that slides left to show Delete. A long swipe deletes straight away, like the real thing.
function SwipeRow({onPress,onDelete,label,children}:{onPress:()=>void;onDelete:()=>void;label:string;children:ReactNode}){
 const {width}=useWindowDimensions();
 const x=useRef(new Animated.Value(0)).current,open=useRef(false),W=84;
 const snap=(to:number,done?:()=>void)=>{open.current=to!==0;Animated.spring(x,{toValue:to,useNativeDriver:true,bounciness:0,speed:18}).start(done);};
 const pan=useMemo(()=>PanResponder.create({
  onMoveShouldSetPanResponder:(_,g)=>Math.abs(g.dx)>10&&Math.abs(g.dx)>Math.abs(g.dy)*1.5,
  onPanResponderTerminationRequest:()=>false,
  onPanResponderMove:(_,g)=>x.setValue(Math.min(0,(open.current?-W:0)+g.dx)),
  onPanResponderRelease:(_,g)=>{
   const pos=(open.current?-W:0)+g.dx;
   if(pos<-width*.5){tapHaptic();Animated.timing(x,{toValue:-width,duration:160,useNativeDriver:true}).start(()=>onDelete());}
   else snap(pos<-W/2?-W:0);
  },
  onPanResponderTerminate:()=>snap(open.current?-W:0),
 }),[width,onDelete]);
 return <View style={r.swipe}>
  <Pressable accessibilityRole="button" accessibilityLabel="Delete" onPress={()=>{tapHaptic();onDelete();}} style={r.swipeDelete}>
   <Ionicons name="flame" size={20} color="#fff"/><Text style={r.swipeDeleteText}>Burn</Text>
  </Pressable>
  <Animated.View {...pan.panHandlers} style={{transform:[{translateX:x}],backgroundColor:V.midnight}}>
   <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityActions={[{name:'delete',label:'Delete'}]} onAccessibilityAction={e=>{if(e.nativeEvent.actionName==='delete')onDelete();}}
    onPress={()=>{if(open.current)snap(0);else onPress();}} style={({pressed})=>pressed&&{backgroundColor:V.water}}>
    {children}
   </Pressable>
  </Animated.View>
 </View>;
}

function Row({game,mail,last}:{game:any;mail:Mail;last:boolean}){
 return <View style={r.row}>
  <View style={r.dotCol}>{!mail.read?<View style={r.dot}/>:null}</View>
  <SenderPicture from={mail.from} size={44} broken={mail.read}/>
  <View style={[r.rowBody,!last&&r.rowLine]}>
   <View style={r.rowTop}>
    <Text translate={false} numberOfLines={1} style={[r.from,!mail.read&&r.fromUnread]}>{who(mail.from)}</Text>
    <Text style={[r.stamp,!mail.read&&{color:LAPIS}]}>{stamp(game,mail.date)}</Text>
    <Ionicons name="chevron-forward" size={14} color={OFF} style={{marginLeft:4}}/>
   </View>
   <Text numberOfLines={1} style={[r.subject,!mail.read&&{fontFamily:F.caps}]}>{mail.subject}</Text>
   <Text numberOfLines={2} style={r.preview}>{mail.body}</Text>
  </View>
 </View>;
}

function Reader({game,mail,onBack,onDelete,onUnread,onStep,canNewer,canOlder}:{game:any;mail:Mail;onBack:()=>void;onDelete:()=>void;onUnread:()=>void;onStep:(dir:-1|1)=>void;canNewer:boolean;canOlder:boolean}){
 const k=kindOf(mail.from);
 return <View style={{flex:1}}>
  <View style={r.readerBar}>
   <Pressable accessibilityRole="button" accessibilityLabel="Back to your letters" onPress={onBack} hitSlop={8} style={r.back}><Ionicons name="chevron-back" size={24} color={LAPIS}/><Text style={r.backText}>Letters</Text></Pressable>
   <View style={{flexDirection:'row',alignItems:'center'}}>
    <Pressable accessibilityRole="button" accessibilityLabel="Newer letter" disabled={!canNewer} onPress={()=>onStep(-1)} hitSlop={6} style={r.barIcon}><Ionicons name="chevron-up" size={24} color={canNewer?LAPIS:OFF}/></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Older letter" disabled={!canOlder} onPress={()=>onStep(1)} hitSlop={6} style={r.barIcon}><Ionicons name="chevron-down" size={24} color={canOlder?LAPIS:OFF}/></Pressable>
   </View>
  </View>
  <ScrollView style={{flex:1}} contentContainerStyle={{paddingHorizontal:16,paddingTop:6,paddingBottom:32}}>
   <View style={r.leaf}>
    <View style={r.readSender}>
     <SenderPicture from={mail.from} size={52}/>
     <View style={{flex:1,marginLeft:12}}>
      <Text translate={false} numberOfLines={2} style={r.readFrom}>{who(mail.from)}</Text>
      <Text style={r.readAddress}>{k?`Sealed by ${k.label}`:'Sealed by their own hand'}</Text>
     </View>
    </View>
    <Text style={r.readDate}>{fullStamp(mail.date)}</Text>
    <View style={r.readRule}/>
    <Text style={r.readSubject}>{mail.subject}</Text>
    <Text style={r.readBody}>{mail.body}</Text>
    <Text translate={false} style={r.readSign}>{`· ${who(mail.from)} ·`}</Text>
   </View>
  </ScrollView>
  <View style={r.toolbar}>
   <Pressable accessibilityRole="button" accessibilityLabel="Reseal, mark as unopened" onPress={onUnread} hitSlop={8} style={r.toolButton}><Ionicons name="mail-unread-outline" size={24} color={LAPIS}/><Text style={r.toolLabel}>Reseal</Text></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Burn this letter" onPress={onDelete} hitSlop={8} style={r.toolButton}><Ionicons name="flame-outline" size={24} color={LAPIS}/><Text style={r.toolLabel}>Burn</Text></Pressable>
  </View>
 </View>;
}

export function MailSheet({game,act,visible,onClose}:{game:any;act:P['act'];visible:boolean;onClose:()=>void}){
 const [open,setOpen]=useState<string|null>(null),[confirm,setConfirm]=useState(false),[unreadOnly,setUnreadOnly]=useState(false);
 const [undo,setUndo]=useState<{mail:Mail;index:number}|null>(null),undoTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const {height}=useWindowDimensions(),insets=useSafeAreaInsets();
 const emails:Mail[]=game.mail||[],unread=emails.filter(m=>!m.read).length;
 const shown=unreadOnly?emails.filter(m=>!m.read||m.id===open):emails;
 const email=emails.find(m=>m.id===open),at=email?emails.indexOf(email):-1;
 useEffect(()=>()=>{if(undoTimer.current)clearTimeout(undoTimer.current);},[]);
 useEffect(()=>{if(!visible){setOpen(null);setConfirm(false);}},[visible]);

 const read=(id:string)=>{act(g=>{const e=g.mail.find((m:any)=>m.id===id);if(e)e.read=true;});setOpen(id);};
 const remove=(id:string)=>{
  const index=emails.findIndex(m=>m.id===id);if(index<0)return;
  setUndo({mail:{...emails[index]},index});
  if(undoTimer.current)clearTimeout(undoTimer.current);
  undoTimer.current=setTimeout(()=>setUndo(null),4000);
  act(g=>{g.mail=g.mail.filter((m:any)=>m.id!==id);});
  if(open===id)setOpen(null);
 };
 const restore=()=>{if(!undo)return;const {mail,index}=undo;act(g=>{if(!g.mail.some((m:any)=>m.id===mail.id))g.mail.splice(Math.min(index,g.mail.length),0,mail);});setUndo(null);};
 const clearAll=()=>{act(g=>{g.mail=[];});setOpen(null);setConfirm(false);setUndo(null);};

 // Group the visible list under week headings, keeping the newest-first order.
 const groups:{title:string;items:Mail[]}[]=[];
 for(const m of shown){const t=section(game,m.date);const last=groups[groups.length-1];if(last&&last.title===t)last.items.push(m);else groups.push({title:t,items:[m]});}

 return <Modal visible={visible} animationType="slide" transparent onRequestClose={()=>{if(confirm)setConfirm(false);else if(open)setOpen(null);else onClose();}}>
  <View style={[parchment.overlay,{paddingTop:insets.top+10}]}>
   <View style={[parchment.sheet,{maxHeight:height*.94,paddingBottom:insets.bottom}]}>
    <View style={parchment.grabber}/>
    {email?<Reader game={game} mail={email} onBack={()=>setOpen(null)} onDelete={()=>remove(email.id)}
     onUnread={()=>{act(g=>{const e=g.mail.find((m:any)=>m.id===email.id);if(e)e.read=false;});setOpen(null);}}
     onStep={dir=>{const next=emails[at+dir];if(next)read(next.id);}} canNewer={at>0} canOlder={at>=0&&at<emails.length-1}/>
    :<View style={{flex:1}}>
     <View style={r.topBar}>
      <Pressable accessibilityRole="button" accessibilityLabel="Open every letter" disabled={!unread} onPress={()=>{tapHaptic();act(g=>{g.mail.forEach((x:any)=>{x.read=true;});});}} hitSlop={8}>
       <Text style={[parchment.link,!unread&&{color:OFF}]}>Open all</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={8} style={parchment.close}><Ionicons name="close" size={18} color={INK}/></Pressable>
     </View>
     <View style={r.titleRow}>
      <Text style={parchment.kicker}>Sealed and sent to you</Text>
      <Text style={parchment.title}>Letters</Text>
      <Text style={r.subtitle}>{emails.length?unread?`${unread} still sealed`:'Every seal broken':''}</Text>
     </View>
     <ScrollView style={{flex:1}} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:16,flexGrow:1}}>
      {shown.length===0?<View style={r.empty}>
       <WaxSeal name={unreadOnly&&emails.length?'Opened':'Letters'} size={84} broken={!!(unreadOnly&&emails.length)}/>
       <Text style={r.emptyTitle}>{unreadOnly&&emails.length?'Every seal is broken':'No letters yet'}</Text>
       <Text style={r.emptySub}>{unreadOnly&&emails.length?'You have read every letter that came.':'Word from the great houses, the Tourney heralds at King’s Landing and the bards of the Hall of Heroes comes here, sealed in wax.'}</Text>
       {unreadOnly&&emails.length?<Pressable accessibilityRole="button" onPress={()=>setUnreadOnly(false)} style={r.emptyButton}><Text style={r.emptyButtonText}>Show every letter</Text></Pressable>:null}
      </View>:groups.map(g=><View key={g.title}>
       <Text style={r.section}>{g.title}</Text>
       {g.items.map((m,i)=><SwipeRow key={m.id} label={`${m.read?'':'Sealed. '}${who(m.from)}. ${m.subject}`} onPress={()=>read(m.id)} onDelete={()=>remove(m.id)}>
        <Row game={game} mail={m} last={i===g.items.length-1}/>
       </SwipeRow>)}
      </View>)}
     </ScrollView>
     <View style={r.toolbar}>
      <Pressable accessibilityRole="button" accessibilityLabel={unreadOnly?'Show every letter':'Show sealed letters only'} accessibilityState={{selected:unreadOnly}} onPress={()=>{tapHaptic();setUnreadOnly(v=>!v);}} hitSlop={8} style={r.toolIcon}>
       <Ionicons name={unreadOnly?'filter-circle':'filter-circle-outline'} size={26} color={LAPIS}/>
      </Pressable>
      <View style={{flex:1,alignItems:'center'}}>
       <Text style={r.status}>{emails.length?`${emails.length} letter${emails.length===1?'':'s'}`:'Nothing came this week'}</Text>
       {unreadOnly?<Text style={r.statusFilter}>Showing sealed letters</Text>:null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Burn every letter" disabled={!emails.length} onPress={()=>setConfirm(true)} hitSlop={8} style={r.toolIcon}>
       <Ionicons name="flame-outline" size={24} color={emails.length?LAPIS:OFF}/>
      </Pressable>
     </View>
    </View>}
    {undo?<View pointerEvents="box-none" style={[r.toastWrap,{bottom:insets.bottom+64}]}><View style={r.toast}>
     <Text style={r.toastText}>Letter burned</Text>
     <Pressable accessibilityRole="button" onPress={restore} hitSlop={8}><Text style={r.toastUndo}>Undo</Text></Pressable>
    </View></View>:null}
   </View>
   {confirm?<View style={r.alertShade}><View style={r.alert}>
    <Text style={r.alertTitle}>Burn every letter?</Text>
    <Text style={r.alertBody}>{`All ${emails.length} letter${emails.length===1?'':'s'} go into the fire. There is no getting them back.`}</Text>
    <View style={r.alertRow}>
     <Pressable accessibilityRole="button" onPress={()=>setConfirm(false)} style={r.alertButton}><Text style={r.alertCancel}>Keep them</Text></Pressable>
     <View style={{width:1,backgroundColor:PAPER.rule}}/>
     <Pressable accessibilityRole="button" onPress={clearAll} style={r.alertButton}><Text style={r.alertDelete}>Burn them</Text></Pressable>
    </View>
   </View></View>:null}
  </View>
 </Modal>;
}

const r=StyleSheet.create({
 topBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingTop:8,height:44},
 titleRow:{paddingHorizontal:16,paddingBottom:6},
 subtitle:{fontFamily:F.semi,fontSize:14,color:GREY,marginTop:0,minHeight:18},
 section:{fontFamily:F.caps,fontSize:11.5,letterSpacing:1.8,color:V.chrome,textTransform:'uppercase',paddingHorizontal:16,paddingTop:18,paddingBottom:6},
 swipe:{backgroundColor:RED,overflow:'hidden',marginHorizontal:12,marginBottom:8,borderRadius:14},
 swipeDelete:{position:'absolute',right:0,top:0,bottom:0,width:84,alignItems:'center',justifyContent:'center'},
 swipeDeleteText:{fontFamily:F.caps,color:'#fff',fontSize:13,marginTop:2},
 row:{flexDirection:'row',alignItems:'flex-start',paddingLeft:4,paddingTop:12,backgroundColor:V.velvet,borderRadius:14,borderWidth:1,borderColor:V.paperEdge,borderBottomWidth:3,borderBottomColor:V.lip},
 dotCol:{width:14,alignItems:'center',paddingTop:20},
 dot:{width:8,height:8,borderRadius:4,backgroundColor:PAPER.wax},
 rowBody:{flex:1,marginLeft:10,paddingRight:14,paddingBottom:12},
 rowLine:{},
 rowTop:{flexDirection:'row',alignItems:'center'},
 from:{flex:1,fontFamily:F.semi,fontSize:16,color:INK,marginRight:8},
 fromUnread:{fontFamily:F.caps},
 stamp:{fontFamily:F.semi,fontSize:13,color:GREY},
 subject:{fontFamily:F.semi,fontSize:15,color:INK,marginTop:2},
 preview:{fontFamily:F.body,fontStyle:'italic',fontSize:14.5,color:GREY,lineHeight:20,marginTop:2},
 toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingVertical:8,minHeight:52,borderTopWidth:1,borderTopColor:PAPER.rule,backgroundColor:V.water},
 toolIcon:{width:40,alignItems:'center'},
 toolButton:{alignItems:'center',minWidth:64},
 toolLabel:{fontFamily:F.caps,fontSize:11,color:LAPIS,marginTop:2},
 status:{fontFamily:F.caps,fontSize:12,color:INK},
 statusFilter:{fontFamily:F.semi,fontSize:11,color:LAPIS,marginTop:1},
 empty:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:40,paddingBottom:40},
 emptyTitle:{fontFamily:F.display,fontSize:22,color:INK,marginTop:18,textAlign:'center'},
 emptySub:{fontFamily:F.body,fontSize:15,color:GREY,textAlign:'center',lineHeight:21,marginTop:6},
 emptyButton:{marginTop:18,paddingHorizontal:18,paddingVertical:9,borderRadius:18,backgroundColor:V.velvet,borderWidth:1,borderColor:V.paperEdge,borderBottomWidth:3,borderBottomColor:V.lip},
 emptyButtonText:{fontFamily:F.caps,fontSize:15,color:LAPIS},
 readerBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:8,height:48},
 back:{flexDirection:'row',alignItems:'center'},
 backText:{fontFamily:F.caps,fontSize:16,color:LAPIS,marginLeft:-2},
 barIcon:{paddingHorizontal:8},
 leaf:{backgroundColor:V.plush,borderRadius:6,borderWidth:1,borderColor:V.paperEdge,padding:20,paddingTop:22,shadowColor:'#3C2610',shadowOpacity:.16,shadowRadius:12,shadowOffset:{width:0,height:5},elevation:3},
 readSubject:{fontFamily:F.display,fontSize:21,color:INK,lineHeight:28,marginBottom:12},
 readSender:{flexDirection:'row',alignItems:'center'},
 readFrom:{fontFamily:F.caps,fontSize:17,color:INK},
 readAddress:{fontFamily:F.body,fontStyle:'italic',fontSize:14,color:GREY,marginTop:2},
 readDate:{fontFamily:F.semi,fontSize:13,color:GREY,marginTop:14},
 readRule:{height:1,backgroundColor:PAPER.rule,marginVertical:16},
 readBody:{fontFamily:F.body,fontSize:17,color:INK,lineHeight:26},
 readSign:{fontFamily:F.display,fontSize:14,color:GREY,textAlign:'right',marginTop:22},
 toastWrap:{position:'absolute',left:16,right:16,alignItems:'center'},
 toast:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',alignSelf:'stretch',backgroundColor:V.ink,borderRadius:12,paddingHorizontal:16,paddingVertical:12,shadowColor:'#000',shadowOpacity:.2,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:6},
 toastText:{fontFamily:F.semi,color:V.paper,fontSize:15},
 toastUndo:{fontFamily:F.caps,color:'#E8C46A',fontSize:15},
 alertShade:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(20,12,6,.5)',alignItems:'center',justifyContent:'center',padding:40},
 alert:{width:'100%',maxWidth:290,backgroundColor:V.velvet,borderRadius:14,overflow:'hidden',borderWidth:1.5,borderColor:'#C9A14A'},
 alertTitle:{fontFamily:F.display,fontSize:18,textAlign:'center',paddingTop:18,paddingHorizontal:16,color:INK},
 alertBody:{fontFamily:F.body,fontSize:14,textAlign:'center',paddingHorizontal:16,paddingTop:6,paddingBottom:18,color:GREY,lineHeight:19},
 alertRow:{flexDirection:'row',borderTopWidth:1,borderTopColor:PAPER.rule},
 alertButton:{flex:1,paddingVertical:12,alignItems:'center'},
 alertCancel:{fontFamily:F.caps,fontSize:16,color:LAPIS},alertDelete:{fontFamily:F.caps,fontSize:16,color:RED},
});
