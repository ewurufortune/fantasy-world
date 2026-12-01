import {useEffect,useMemo,useRef,useState} from 'react';
import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {tapHaptic} from '../../haptics';
import {Avatar,Ionicons,handleOf} from './kit';
import * as Star from '../../../strategy/classic-star.js';
import * as Word from '../../../strategy/classic-word.js';
import type {P} from '../ui';

// Offers that came in as a DM on Instagram or TikTok (strategy/classic-word.js mediumFor). Each one is a thread from
// whoever is offering: their message, the deal, and two quick replies that do exactly what Yes and No do in the
// in-person scene (book it, or pass). Leaving a DM unanswered is like "Later": it stays until it runs out.
const ST:any=Star;
const DEAL_LEADS:string[]=Object.values(Word.DEAL_LEAD);
export type DmApp='instagram'|'tiktok';
// Instagram is in dark mode, like the app around it (InstagramApp.tsx).
const LOOK:Record<DmApp,{title:string;mine:[string,string];theirs:string;accent:string;ink:string;muted:string;line:string;bg:string;press:string;card:string}>={
 instagram:{title:'Messages',mine:['#A033FF','#3797F0'],theirs:'#262A2F',accent:'#0095F6',ink:'#F5F5F5',muted:'#A8A8A8',line:'#262626',bg:'#0C1014',press:'#15191e',card:'#1A1E23'},
 tiktok:{title:'Messages',mine:['#FE2C55','#FE2C55'],theirs:'#F1F1F2',accent:'#FE2C55',ink:'#161823',muted:'rgba(22,24,35,.5)',line:'rgba(22,24,35,.12)',bg:'#fff',press:'#f6f6f6',card:'#fff'},
};
/** Unread offer DMs on one app, for badges. */
export const unreadDms=(game:any,app:DmApp)=>ST.dmUnread(game,app) as number;

type Nudge={kind:string;lines:string[];replies:string[];replied:string|null;read:boolean};
type Row={key:number;name:string;handle:string;celebId:string|null;sub:string;lines:string[];deal:any;unread:boolean;booked:boolean;nudges:Nudge[];preview:string};
/** The offer threads in one app's inbox, newest first (the Instagram app draws its own inbox from these). */
export function dmRows(game:any,app:DmApp):Row[]{
 return (ST.dmThreads(game,app) as any[]).map(info=>{
  const offer=game.star.offers.find((o:any)=>o.key===info.key)||info,who=ST.callerOf(offer);
  // A deal with no venue (a contract, a fund) comes from a person, not a place: name them by their job, not "Your home".
  const home=offer.place==='home',place=home?'':ST.place(offer.place)?.name||'';
  return {key:info.key,name:home&&!who.star&&who.first?who.first:who.name,handle:handleOf(who.star?who.name:place||who.first||who.name),celebId:who.id||null,sub:who.star?place:home?(who.label||''):place,
   lines:(offer.said||ST.callLines(game,offer)) as string[],deal:{...ST.offerDeal(offer),when:ST.offerWhen(game,offer)},booked:!!offer.booked,
   nudges:(offer.nudges||[]).map((n:any)=>({...(n.lines?{lines:n.lines,replies:n.replies}:ST.followupLines(game,offer,n.kind)),kind:n.kind,replied:n.replied,read:n.read})),
   unread:offer.booked?(offer.nudges||[]).some((n:any)=>!n.read):!offer.dmRead,preview:''} as Row;
 }).map(r=>({...r,preview:r.nudges.length?r.nudges[r.nudges.length-1].lines.at(-1)||'':r.lines[0]}));
}

export function OfferDMs({game,act,back,id}:P&{id:string}){
 const [app,startKey]=String(id||'instagram').split(':') as [DmApp,string?];
 const L=LOOK[app]||LOOK.instagram;
 const [open,setOpen]=useState<number|null>(startKey?Number(startKey):null);
 const scroller=useRef<any>(null);
 // What you answered this visit: the thread keeps your reply showing after the offer leaves the inbox.
 const [answered,setAnswered]=useState<Record<number,{row:Row;yes:boolean;note:string}>>({});
 const rows=useMemo(()=>dmRows(game,app),[game,app]);
 const read=(key:number)=>{const o=game.star.offers.find((x:any)=>x.key===key);if(o&&(!o.dmRead||(o.nudges||[]).some((n:any)=>!n.read)))act(g=>{const x=g.star.offers.find((y:any)=>y.key===key);if(x){x.dmRead=true;for(const n of x.nudges||[])n.read=true;}});};
 const openThread=(key:number)=>{tapHaptic('selection');read(key);setOpen(key);};
 const thread=open!=null?(rows.find(r=>r.key===open)||answered[open]?.row||null):null;
 // Open on the newest message, like a real chat.
 const depth=(thread?.nudges.length||0)+(thread?.nudges.filter(n=>n.replied).length||0)+(open!=null&&answered[open]?1:0);
 useEffect(()=>{if(open==null)return;const t=setTimeout(()=>scroller.current?.scrollToEnd?.({animated:false}),60);return ()=>clearTimeout(t);},[open,depth]);
 if(open!=null&&thread){
  const done=answered[open];
  const reply=(yes:boolean)=>{const r=act(g=>{if(yes){ST.book(g,thread.key);return true;}ST.pass(g,thread.key);return true;});if(!r)return;
   setAnswered(a=>({...a,[thread.key]:{row:thread,yes,note:!yes?'You passed on this one':thread.deal.series?`Signed. It starts this week: find it in ${app==='tiktok'?'Creator deals':'Partnerships'} on your profile`:`Added to your schedule${thread.deal.when?` · ${thread.deal.when}`:''}`}}));};
  const at=thread.lines.findIndex(l=>DEAL_LEADS.includes(l)),before=at>0?thread.lines.slice(0,at):thread.lines.slice(0,-1),after=at>0?thread.lines.slice(at).join(' '):thread.lines.at(-1)||'';
  return <View style={{flex:1,backgroundColor:L.bg}}>
   <View style={[d.threadHead,{borderBottomColor:L.line}]}>
    <Pressable accessibilityLabel="Back" hitSlop={10} onPress={()=>{if(startKey){back();return;}setOpen(null);}}><Ionicons name={app==='tiktok'?'chevron-back':'arrow-back'} size={26} color={L.ink}/></Pressable>
    <Avatar name={thread.name} celebId={thread.celebId} size={34}/>
    <View style={{flex:1}}><Text translate={false} numberOfLines={1} style={[d.headName,{color:L.ink}]}>{thread.name}</Text><Text numberOfLines={1} style={[d.headSub,{color:L.muted}]}>{thread.handle}</Text></View>
    <Ionicons name={app==='tiktok'?'flag-outline':'information-circle-outline'} size={24} color={L.ink}/>
   </View>
   <ScrollView ref={scroller} onContentSizeChange={()=>scroller.current?.scrollToEnd?.({animated:false})} contentContainerStyle={{padding:12,paddingBottom:28,gap:6}}>
    <View style={{alignItems:'center',marginVertical:14}}>
     <Avatar name={thread.name} celebId={thread.celebId} size={72}/>
     <Text translate={false} style={[d.bigName,{color:L.ink}]}>{thread.name}</Text>
     <Text style={{color:L.muted,fontSize:13}}>{thread.handle}{thread.sub&&thread.sub!==thread.handle?` · ${thread.sub}`:''}</Text>
    </View>
    <Text style={[d.stamp,{color:L.muted}]}>{thread.nudges.length?'Earlier':'This week'}</Text>
    {before.map((t,i)=><Bubble key={i} text={t} color={L.theirs} ink={L.ink}/>)}
    <View style={[d.deal,{borderColor:L.line,backgroundColor:L.card}]}>
     <Text style={[d.dealHead,{color:L.accent}]}>{String(thread.deal.head).toUpperCase()}</Text>
     <Text style={[d.dealTitle,{color:L.ink}]}>{thread.deal.title}</Text>
     {thread.deal.small?<Text style={d.dealSmall}>{thread.deal.small}</Text>:null}
     {thread.deal.when?<Text style={d.dealWhen}>{thread.deal.series?'🔁':'🗓'} {thread.deal.travelPaid?thread.deal.when.replace(' · travel paid',''):thread.deal.when}</Text>:null}
     {thread.deal.travelPaid&&/travel paid/.test(thread.deal.when||'')?<Text style={[d.dealWhen,{color:L.accent,fontWeight:'700'}]}>✈️ Flight and first hotel week paid</Text>:null}
    </View>
    <Bubble text={after} color={L.theirs} ink={L.ink}/>
    {thread.booked&&!done?<Bubble mine text={"I'm in! See you there 🙌"} gradient={L.mine}/>:null}
    {thread.nudges.map((n,i)=><View key={n.kind} style={{gap:6}}>
     <Text style={[d.stamp,{color:L.muted}]}>{i===thread.nudges.length-1?'This week':'Earlier'}</Text>
     {n.lines.map((t,j)=><Bubble key={j} text={t} color={L.theirs} ink={L.ink}/>)}
     {n.replied?<Bubble mine text={n.replied} gradient={L.mine}/>:null}
    </View>)}
    {done?<>
     <Bubble mine text={done.yes?(thread.deal.series?"Let's do it. Send the contract over 🤝":"I'm in! See you there 🙌"):"Thanks for thinking of me, but I'll pass this time."} gradient={L.mine}/>
     <Text style={[d.note,{color:L.muted}]}>{done.note}</Text>
    </>:null}
   </ScrollView>
   {thread.booked?(()=>{const n=thread.nudges[thread.nudges.length-1];if(!n||n.replied)return null;
    // One warm reply: there's no backing out here.
    return <View style={[d.quick,{borderTopColor:L.line}]}>{n.replies.slice(0,1).map(r=><Pressable key={r} accessibilityRole="button" onPress={()=>{tapHaptic('selection');act(g=>ST.answerFollowup(g,thread.key,n.kind,r));}} style={({pressed})=>[d.chip,{backgroundColor:L.bg,borderColor:L.line,opacity:pressed?.7:1}]}><Text style={[d.chipText,{color:L.ink}]}>{r}</Text></Pressable>)}</View>;})()
   :!done?<View style={[d.replies,{borderTopColor:L.line}]}>
    <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();reply(true);}} style={({pressed})=>[d.reply,{backgroundColor:L.accent,opacity:pressed?.8:1}]}><Text style={d.replyYes}>{thread.deal.series?'Sign the deal':"Yes, I'm in"}</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();reply(false);}} style={({pressed})=>[d.reply,{backgroundColor:L.bg,borderWidth:1,borderColor:L.line,opacity:pressed?.8:1}]}><Text style={[d.replyNo,{color:L.ink}]}>No thanks</Text></Pressable>
   </View>:null}
  </View>;
 }
 const handled=Object.values(answered).filter(a=>!rows.some(r=>r.key===a.row.key));
 return <View style={{flex:1,backgroundColor:L.bg}}>
  <View style={[d.listHead,{borderBottomColor:L.line}]}>
   <Pressable accessibilityLabel="Back" hitSlop={10} onPress={back}><Ionicons name={app==='tiktok'?'chevron-back':'arrow-back'} size={26} color={L.ink}/></Pressable>
   <Text style={[d.listTitle,{color:L.ink}]}>{app==='tiktok'?'Messages':(game.instagram?.username||'Messages')}</Text>
   <Ionicons name="create-outline" size={24} color={L.ink}/>
  </View>
  <ScrollView>
   {app==='instagram'?<Text style={[d.section,{color:L.ink}]}>Messages <Text style={{color:L.accent,fontWeight:'600'}}>Requests</Text></Text>:null}
   {rows.length||handled.length?null:<View style={{alignItems:'center',padding:40,gap:8}}><Ionicons name="paper-plane-outline" size={44} color={L.muted}/><Text style={[d.headName,{color:L.ink}]}>No messages yet</Text><Text style={{color:L.muted,textAlign:'center'}}>When someone in the industry slides into your DMs with an offer, it shows up here.</Text></View>}
   {rows.map(r=><Pressable key={r.key} onPress={()=>openThread(r.key)} style={({pressed})=>[d.row,pressed&&{backgroundColor:L.press}]}>
    <Avatar name={r.name} celebId={r.celebId} size={56}/>
    <View style={{flex:1}}>
     <Text translate={false} numberOfLines={1} style={[d.rowName,{color:L.ink,fontWeight:r.unread?'700':'500'}]}>{r.name}</Text>
     <Text numberOfLines={1} style={{color:r.unread?L.ink:L.muted,fontWeight:r.unread?'600':'400',fontSize:14}}>{r.preview} · now</Text>
    </View>
    {r.unread?<View style={[d.dot,{backgroundColor:L.accent}]}/>:<Ionicons name="camera-outline" size={24} color={L.muted}/>}
   </Pressable>)}
   {handled.map(a=><Pressable key={a.row.key} onPress={()=>setOpen(a.row.key)} style={d.row}>
    <Avatar name={a.row.name} celebId={a.row.celebId} size={56}/>
    <View style={{flex:1}}><Text translate={false} numberOfLines={1} style={[d.rowName,{color:L.ink}]}>{a.row.name}</Text><Text numberOfLines={1} style={{color:L.muted,fontSize:14}}>You: {a.yes?"I'm in!":"I'll pass this time."}</Text></View>
   </Pressable>)}
  </ScrollView>
 </View>;
}

function Bubble({text,mine,color,ink,gradient}:{text:string;mine?:boolean;color?:string;ink?:string;gradient?:[string,string]}){
 if(mine)return <LinearGradient colors={gradient||['#3797F0','#3797F0']} start={{x:0,y:0}} end={{x:1,y:0}} style={[d.bubble,{alignSelf:'flex-end',borderBottomRightRadius:6}]}><Text style={{color:'#fff',fontSize:15,lineHeight:20}}>{text}</Text></LinearGradient>;
 return <View style={[d.bubble,{alignSelf:'flex-start',backgroundColor:color,borderBottomLeftRadius:6}]}><Text style={{color:ink,fontSize:15,lineHeight:20}}>{text}</Text></View>;
}

const d=StyleSheet.create({
 listHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:14,height:52,borderBottomWidth:StyleSheet.hairlineWidth},
 listTitle:{fontSize:20,fontWeight:'700'},
 section:{fontSize:16,fontWeight:'700',paddingHorizontal:16,paddingTop:14,paddingBottom:6},
 row:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingVertical:9},
 rowName:{fontSize:15},
 dot:{width:9,height:9,borderRadius:5},
 threadHead:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:12,height:56,borderBottomWidth:StyleSheet.hairlineWidth},
 headName:{fontSize:16,fontWeight:'700'},headSub:{fontSize:12},
 bigName:{fontSize:18,fontWeight:'700',marginTop:8},
 stamp:{alignSelf:'center',fontSize:12,marginVertical:6},
 bubble:{maxWidth:'80%',paddingHorizontal:14,paddingVertical:9,borderRadius:20},
 deal:{alignSelf:'flex-start',maxWidth:'86%',borderWidth:1,borderRadius:16,padding:12,backgroundColor:'#fff'},
 dealHead:{fontSize:11,fontWeight:'800',letterSpacing:.5},
 dealTitle:{fontSize:15,fontWeight:'800',marginTop:3},
 dealSmall:{fontSize:12,fontWeight:'700',color:'#3c8a4f',marginTop:3},
 dealWhen:{fontSize:12,fontWeight:'700',color:'#4b6aa8',marginTop:2},
 note:{alignSelf:'center',fontSize:12,marginTop:6},
 replies:{flexDirection:'row',gap:10,padding:12,paddingBottom:18,borderTopWidth:StyleSheet.hairlineWidth},
 quick:{flexDirection:'row',flexWrap:'wrap',justifyContent:'flex-end',gap:8,padding:12,paddingBottom:18,borderTopWidth:StyleSheet.hairlineWidth},
 chip:{borderWidth:1,borderRadius:18,paddingHorizontal:14,paddingVertical:8,backgroundColor:'#fff'},chipText:{fontSize:14,fontWeight:'600'},
 reply:{flex:1,height:44,borderRadius:22,alignItems:'center',justifyContent:'center'},
 replyYes:{color:'#fff',fontSize:15,fontWeight:'700'},replyNo:{fontSize:15,fontWeight:'700'},
});
