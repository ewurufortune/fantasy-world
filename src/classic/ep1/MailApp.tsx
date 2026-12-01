import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Animated,PanResponder,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Modal} from '../NoticeModal';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {tapHaptic} from '../../haptics';
import {Avatar,Ionicons,celebFace} from './kit';
import type {P} from '../ui';

// The Mail sheet, styled after a phone's own mail app: sender pictures, unread dots, mail grouped by week,
// swipe left to delete (with undo), a filter for unread mail, and a full reading view with newer/older arrows.

type Mail={id:string;from:string;subject:string;body:string;date:string;read:boolean};
type Kind={icon:keyof typeof Ionicons.glyphMap;colors:[string,string];label:string;domain:string};

const BLUE='#007AFF',INK='#1C1C1E',GREY='#8E8E93',LINE='#E5E5EA',RED='#FF3B30';

// Who sent it decides the picture and the little label under the name. Anyone else (a sponsor, a celebrity)
// gets their game face or initials from the shared Avatar.
function kindOf(from:string):Kind|null{
 const f=String(from||'').toLowerCase();
 if(f.includes('attorney'))return {icon:'briefcase',colors:['#636366','#3A3A3C'],label:'Legal',domain:'law.com'};
 if(f.includes('court')||f.includes('clerk'))return {icon:'hammer',colors:['#8E8E93','#48484A'],label:'Courts',domain:'courts.gov'};
 if(f.includes('manager'))return {icon:'briefcase',colors:['#7D7AFF','#5856D6'],label:'Management',domain:'mgmt.com'};
 if(f.includes('academy')||f.includes('committee')||f.includes('award'))return {icon:'trophy',colors:['#FFCC4D','#FF9500'],label:'Awards',domain:'awards.org'};
 if(f.includes('documentary')||f.includes('film')||f.includes('studio'))return {icon:'film',colors:['#FF6482','#FF2D55'],label:'Film',domain:'pictures.com'};
 if(f.includes('council')||f.includes('city'))return {icon:'business',colors:['#5AC8FA','#30B0C7'],label:'City Hall',domain:'city.gov'};
 if(f.includes('bank')||f.includes('finance'))return {icon:'card',colors:['#4CD964','#28A745'],label:'Banking',domain:'bank.com'};
 if(f.includes('label')||f.includes('records')||f.includes('music'))return {icon:'disc',colors:['#AF52DE','#8E44AD'],label:'Music',domain:'records.com'};
 if(f.includes('tour')||f.includes('ticket'))return {icon:'ticket',colors:['#FF9F0A','#FF6B00'],label:'Touring',domain:'tickets.com'};
 return null;
}
const slug=(s:string)=>String(s||'mail').toLowerCase().replace(/[^a-z0-9]+/g,'.').replace(/^\.|\.$/g,'');
const address=(from:string)=>{const k=kindOf(from);return k?`${slug(from)}@${k.domain}`:`${slug(from)}@mail.com`;};

function SenderPicture({from,size}:{from:string;size:number}){
 const k=kindOf(from);
 if(k&&!celebFace(from))return <LinearGradient accessible accessibilityLabel={from} colors={k.colors} start={{x:0,y:0}} end={{x:0,y:1}} style={{width:size,height:size,borderRadius:size/2,alignItems:'center',justifyContent:'center'}}>
  <Ionicons name={k.icon} size={size*.46} color="#fff"/>
 </LinearGradient>;
 return <Avatar name={from} size={size}/>;
}

const daysBetween=(game:any,iso:string)=>Math.max(0,Math.floor((new Date(game.date).getTime()-new Date(iso).getTime())/86400000));
function stamp(game:any,iso:string){
 const d=daysBetween(game,iso),when=new Date(iso),now=new Date(game.date);
 if(d<1)return 'Today';
 if(d<7)return when.toLocaleDateString('en-US',{weekday:'long'});
 return when.toLocaleDateString('en-US',when.getFullYear()===now.getFullYear()?{month:'short',day:'numeric'}:{month:'numeric',day:'numeric',year:'2-digit'});
}
const fullStamp=(iso:string)=>new Date(iso).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
function section(game:any,iso:string){const d=daysBetween(game,iso);return d<7?'This Week':d<14?'Last Week':d<31?'Earlier This Month':'Older';}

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
   <Ionicons name="trash" size={20} color="#fff"/><Text style={r.swipeDeleteText}>Delete</Text>
  </Pressable>
  <Animated.View {...pan.panHandlers} style={{transform:[{translateX:x}],backgroundColor:'#fff'}}>
   <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityActions={[{name:'delete',label:'Delete'}]} onAccessibilityAction={e=>{if(e.nativeEvent.actionName==='delete')onDelete();}}
    onPress={()=>{if(open.current)snap(0);else onPress();}} style={({pressed})=>pressed&&{backgroundColor:'#F2F2F7'}}>
    {children}
   </Pressable>
  </Animated.View>
 </View>;
}

function Row({game,mail,last}:{game:any;mail:Mail;last:boolean}){
 return <View style={r.row}>
  <View style={r.dotCol}>{!mail.read?<View style={r.dot}/>:null}</View>
  <SenderPicture from={mail.from} size={44}/>
  <View style={[r.rowBody,!last&&r.rowLine]}>
   <View style={r.rowTop}>
    <Text translate={false} numberOfLines={1} style={[r.from,!mail.read&&r.fromUnread]}>{mail.from}</Text>
    <Text style={[r.stamp,!mail.read&&{color:BLUE}]}>{stamp(game,mail.date)}</Text>
    <Ionicons name="chevron-forward" size={14} color="#C7C7CC" style={{marginLeft:4}}/>
   </View>
   <Text numberOfLines={1} style={[r.subject,!mail.read&&{fontWeight:'600'}]}>{mail.subject}</Text>
   <Text numberOfLines={2} style={r.preview}>{mail.body}</Text>
  </View>
 </View>;
}

function Reader({game,mail,onBack,onDelete,onUnread,onStep,canNewer,canOlder}:{game:any;mail:Mail;onBack:()=>void;onDelete:()=>void;onUnread:()=>void;onStep:(dir:-1|1)=>void;canNewer:boolean;canOlder:boolean}){
 const k=kindOf(mail.from);
 return <View style={{flex:1}}>
  <View style={r.readerBar}>
   <Pressable accessibilityRole="button" accessibilityLabel="Back to inbox" onPress={onBack} hitSlop={8} style={r.back}><Ionicons name="chevron-back" size={26} color={BLUE}/><Text style={r.backText}>Inbox</Text></Pressable>
   <View style={{flexDirection:'row',alignItems:'center'}}>
    <Pressable accessibilityRole="button" accessibilityLabel="Newer message" disabled={!canNewer} onPress={()=>onStep(-1)} hitSlop={6} style={r.barIcon}><Ionicons name="chevron-up" size={24} color={canNewer?BLUE:'#C7C7CC'}/></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Older message" disabled={!canOlder} onPress={()=>onStep(1)} hitSlop={6} style={r.barIcon}><Ionicons name="chevron-down" size={24} color={canOlder?BLUE:'#C7C7CC'}/></Pressable>
   </View>
  </View>
  <ScrollView style={{flex:1}} contentContainerStyle={{paddingHorizontal:20,paddingTop:8,paddingBottom:32}}>
   <Text style={r.readSubject}>{mail.subject}</Text>
   <View style={r.readSender}>
    <SenderPicture from={mail.from} size={44}/>
    <View style={{flex:1,marginLeft:12}}>
     <View style={{flexDirection:'row',alignItems:'center'}}>
      <Text translate={false} numberOfLines={1} style={r.readFrom}>{mail.from}</Text>
      <Text style={r.readStamp}>{stamp(game,mail.date)}</Text>
     </View>
     <Text translate={false} numberOfLines={1} style={r.readAddress}>{address(mail.from)}</Text>
     <Text style={r.readTo}>To: <Text style={{color:INK}}>Me</Text></Text>
    </View>
   </View>
   {k?<View style={r.tagRow}><View style={[r.tag,{backgroundColor:k.colors[1]+'1A'}]}><Ionicons name={k.icon} size={12} color={k.colors[1]}/><Text style={[r.tagText,{color:k.colors[1]}]}>{k.label}</Text></View><Text style={r.readDate}>{fullStamp(mail.date)}</Text></View>:<Text style={[r.readDate,{marginTop:14}]}>{fullStamp(mail.date)}</Text>}
   <View style={r.readRule}/>
   <Text style={r.readBody}>{mail.body}</Text>
  </ScrollView>
  <View style={r.toolbar}>
   <Pressable accessibilityRole="button" accessibilityLabel="Mark as unread" onPress={onUnread} hitSlop={8} style={r.toolButton}><Ionicons name="mail-unread-outline" size={24} color={BLUE}/><Text style={r.toolLabel}>Unread</Text></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Delete email" onPress={onDelete} hitSlop={8} style={r.toolButton}><Ionicons name="trash-outline" size={24} color={BLUE}/><Text style={r.toolLabel}>Delete</Text></Pressable>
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
  <View style={[r.overlay,{paddingTop:insets.top+10}]}>
   <View style={[r.sheet,{maxHeight:height*.94,paddingBottom:insets.bottom}]}>
    <View style={r.grabber}/>
    {email?<Reader game={game} mail={email} onBack={()=>setOpen(null)} onDelete={()=>remove(email.id)}
     onUnread={()=>{act(g=>{const e=g.mail.find((m:any)=>m.id===email.id);if(e)e.read=false;});setOpen(null);}}
     onStep={dir=>{const next=emails[at+dir];if(next)read(next.id);}} canNewer={at>0} canOlder={at>=0&&at<emails.length-1}/>
    :<View style={{flex:1}}>
     <View style={r.topBar}>
      <Pressable accessibilityRole="button" accessibilityLabel="Mark all as read" disabled={!unread} onPress={()=>{tapHaptic();act(g=>{g.mail.forEach((x:any)=>{x.read=true;});});}} hitSlop={8}>
       <Text style={[r.topAction,!unread&&{color:'#C7C7CC'}]}>Read All</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={8} style={r.close}><Ionicons name="close" size={18} color="#3C3C43"/></Pressable>
     </View>
     <View style={r.titleRow}>
      <Text style={r.title}>Inbox</Text>
      <Text style={r.subtitle}>{emails.length?unread?`${unread} Unread`:'All read':''}</Text>
     </View>
     <ScrollView style={{flex:1}} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:16,flexGrow:1}}>
      {shown.length===0?<View style={r.empty}>
       <LinearGradient colors={['#E8F1FF','#D3E4FF']} style={r.emptyIcon}><Ionicons name={unreadOnly&&emails.length?'checkmark-done':'mail-open-outline'} size={40} color={BLUE}/></LinearGradient>
       <Text style={r.emptyTitle}>{unreadOnly&&emails.length?"You're All Caught Up":'No Mail'}</Text>
       <Text style={r.emptySub}>{unreadOnly&&emails.length?'Every message has been read.':'News from your manager, sponsors and award committees will show up here.'}</Text>
       {unreadOnly&&emails.length?<Pressable accessibilityRole="button" onPress={()=>setUnreadOnly(false)} style={r.emptyButton}><Text style={r.emptyButtonText}>Show All Mail</Text></Pressable>:null}
      </View>:groups.map(g=><View key={g.title}>
       <Text style={r.section}>{g.title}</Text>
       {g.items.map((m,i)=><SwipeRow key={m.id} label={`${m.read?'':'Unread. '}${m.from}. ${m.subject}`} onPress={()=>read(m.id)} onDelete={()=>remove(m.id)}>
        <Row game={game} mail={m} last={i===g.items.length-1}/>
       </SwipeRow>)}
      </View>)}
     </ScrollView>
     <View style={r.toolbar}>
      <Pressable accessibilityRole="button" accessibilityLabel={unreadOnly?'Show all mail':'Show unread only'} accessibilityState={{selected:unreadOnly}} onPress={()=>{tapHaptic();setUnreadOnly(v=>!v);}} hitSlop={8} style={r.toolIcon}>
       <Ionicons name={unreadOnly?'filter-circle':'filter-circle-outline'} size={26} color={BLUE}/>
      </Pressable>
      <View style={{flex:1,alignItems:'center'}}>
       <Text style={r.status}>{emails.length?`${emails.length} Message${emails.length===1?'':'s'}`:'Updated This Week'}</Text>
       {unreadOnly?<Text style={r.statusFilter}>Filtered by: Unread</Text>:null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Clear all emails" disabled={!emails.length} onPress={()=>setConfirm(true)} hitSlop={8} style={r.toolIcon}>
       <Ionicons name="trash-outline" size={24} color={emails.length?BLUE:'#C7C7CC'}/>
      </Pressable>
     </View>
    </View>}
    {undo?<View pointerEvents="box-none" style={[r.toastWrap,{bottom:insets.bottom+64}]}><View style={r.toast}>
     <Text style={r.toastText}>Message deleted</Text>
     <Pressable accessibilityRole="button" onPress={restore} hitSlop={8}><Text style={r.toastUndo}>Undo</Text></Pressable>
    </View></View>:null}
   </View>
   {confirm?<View style={r.alertShade}><View style={r.alert}>
    <Text style={r.alertTitle}>Delete All Mail?</Text>
    <Text style={r.alertBody}>{`All ${emails.length} message${emails.length===1?'':'s'} will be removed. This can't be undone.`}</Text>
    <View style={r.alertRow}>
     <Pressable accessibilityRole="button" onPress={()=>setConfirm(false)} style={r.alertButton}><Text style={r.alertCancel}>Cancel</Text></Pressable>
     <View style={{width:StyleSheet.hairlineWidth,backgroundColor:'#BBB'}}/>
     <Pressable accessibilityRole="button" onPress={clearAll} style={r.alertButton}><Text style={r.alertDelete}>Delete All</Text></Pressable>
    </View>
   </View></View>:null}
  </View>
 </Modal>;
}

const r=StyleSheet.create({
 overlay:{flex:1,backgroundColor:'rgba(0,0,0,.4)',justifyContent:'flex-end'},
 sheet:{flex:1,backgroundColor:'#fff',borderTopLeftRadius:14,borderTopRightRadius:14,overflow:'hidden'},
 grabber:{alignSelf:'center',width:36,height:5,borderRadius:3,backgroundColor:'#D1D1D6',marginTop:6,marginBottom:2},
 topBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingTop:8,height:44},
 topAction:{fontSize:17,color:BLUE},
 close:{width:30,height:30,borderRadius:15,backgroundColor:'#EFEFF4',alignItems:'center',justifyContent:'center'},
 titleRow:{paddingHorizontal:16,paddingBottom:6},
 title:{fontSize:34,fontWeight:'700',letterSpacing:.2,color:INK},
 subtitle:{fontSize:15,color:GREY,marginTop:2,minHeight:18},
 section:{fontSize:13,fontWeight:'600',color:GREY,textTransform:'uppercase',letterSpacing:.4,paddingHorizontal:16,paddingTop:18,paddingBottom:6,backgroundColor:'#fff'},
 swipe:{backgroundColor:RED,overflow:'hidden'},
 swipeDelete:{position:'absolute',right:0,top:0,bottom:0,width:84,alignItems:'center',justifyContent:'center'},
 swipeDeleteText:{color:'#fff',fontSize:13,fontWeight:'600',marginTop:2},
 row:{flexDirection:'row',alignItems:'flex-start',paddingLeft:4,paddingTop:10},
 dotCol:{width:16,alignItems:'center',paddingTop:18},
 dot:{width:10,height:10,borderRadius:5,backgroundColor:BLUE},
 rowBody:{flex:1,marginLeft:12,paddingRight:14,paddingBottom:11},
 rowLine:{borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:'#C6C6C8'},
 rowTop:{flexDirection:'row',alignItems:'center'},
 from:{flex:1,fontSize:16,fontWeight:'500',color:INK,marginRight:8},
 fromUnread:{fontWeight:'700'},
 stamp:{fontSize:14,color:GREY},
 subject:{fontSize:15,color:INK,marginTop:2},
 preview:{fontSize:15,color:GREY,lineHeight:20,marginTop:2},
 toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingVertical:8,minHeight:52,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:'#C6C6C8',backgroundColor:'#F9F9F9'},
 toolIcon:{width:40,alignItems:'center'},
 toolButton:{alignItems:'center',minWidth:64},
 toolLabel:{fontSize:11,color:BLUE,marginTop:2},
 status:{fontSize:12,fontWeight:'500',color:INK},
 statusFilter:{fontSize:11,color:BLUE,marginTop:1},
 empty:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:40,paddingBottom:40},
 emptyIcon:{width:84,height:84,borderRadius:42,alignItems:'center',justifyContent:'center',marginBottom:18},
 emptyTitle:{fontSize:22,fontWeight:'700',color:INK},
 emptySub:{fontSize:15,color:GREY,textAlign:'center',lineHeight:21,marginTop:6},
 emptyButton:{marginTop:18,paddingHorizontal:18,paddingVertical:9,borderRadius:18,backgroundColor:'#EAF2FF'},
 emptyButtonText:{fontSize:15,fontWeight:'600',color:BLUE},
 readerBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:8,height:48},
 back:{flexDirection:'row',alignItems:'center'},
 backText:{fontSize:17,color:BLUE,marginLeft:-2},
 barIcon:{paddingHorizontal:8},
 readSubject:{fontSize:24,fontWeight:'700',color:INK,lineHeight:30,marginBottom:16},
 readSender:{flexDirection:'row',alignItems:'center'},
 readFrom:{flex:1,fontSize:16,fontWeight:'600',color:INK,marginRight:8},
 readStamp:{fontSize:14,color:GREY},
 readAddress:{fontSize:14,color:GREY,marginTop:1},
 readTo:{fontSize:14,color:GREY,marginTop:1},
 tagRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:14},
 tag:{flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:9,paddingVertical:4,borderRadius:10},
 tagText:{fontSize:12,fontWeight:'600'},
 readDate:{fontSize:13,color:GREY},
 readRule:{height:StyleSheet.hairlineWidth,backgroundColor:'#C6C6C8',marginVertical:18},
 readBody:{fontSize:17,color:INK,lineHeight:26},
 toastWrap:{position:'absolute',left:16,right:16,alignItems:'center'},
 toast:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',alignSelf:'stretch',backgroundColor:'#2C2C2E',borderRadius:12,paddingHorizontal:16,paddingVertical:12,shadowColor:'#000',shadowOpacity:.2,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:6},
 toastText:{color:'#fff',fontSize:15},
 toastUndo:{color:'#64D2FF',fontSize:15,fontWeight:'700'},
 alertShade:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(0,0,0,.4)',alignItems:'center',justifyContent:'center',padding:40},
 alert:{width:'100%',maxWidth:270,backgroundColor:'#F2F2F2',borderRadius:14,overflow:'hidden'},
 alertTitle:{fontSize:17,fontWeight:'600',textAlign:'center',paddingTop:18,paddingHorizontal:16,color:'#000'},
 alertBody:{fontSize:13,textAlign:'center',paddingHorizontal:16,paddingTop:4,paddingBottom:18,color:'#000',lineHeight:18},
 alertRow:{flexDirection:'row',borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:'#BBB'},
 alertButton:{flex:1,paddingVertical:12,alignItems:'center'},
 alertCancel:{fontSize:17,color:BLUE},alertDelete:{fontSize:17,color:RED,fontWeight:'600'},
});
