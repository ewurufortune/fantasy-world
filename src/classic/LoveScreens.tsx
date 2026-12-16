import {useMemo,useState} from 'react';
import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Modal} from './NoticeModal';
import Text from '../CampaignText';
import TextInput from '../LocalizedTextInput';
import {GameButton} from '../GameUI';
import {InsetView} from '../SafeInsets';
import {tapHaptic} from '../haptics';
import * as Love from '../../strategy/classic-love.js';
import * as Star from '../../strategy/classic-star.js';
import {usd,type P} from './ui';
import {s,Section} from './parchment-ui';
import {F,V} from './vice/theme';

// Love life, drama, cliques and the house-party guest list (Essential Popstar 2.5's PoppyLove, PoppyCliques and
// PoppyParty), on the Star screen and at home.
const LV:any=Love,ST:any=Star;
const STAGE:Record<string,string>={dating:'Dating',engaged:'Engaged 💍',married:'Married 💒'};
const ODDS_COLOR:Record<string,string>={'Already with you':'#2f8a4a','Sure thing':'#2f8a4a',Likely:'#5c8a2f',Maybe:'#b07a12','Long shot':'#c0552f','No chance':'#9a3030'};

function Heart({value}:{value:number}){
 return <View style={l.heartTrack}><View style={[l.heartFill,{width:`${Math.round(value)}%`,backgroundColor:value<25?'#d9534f':value<60?'#e8a33c':V.pink}]}/></View>;
}

/** What's waiting on your answer: drama with the people you're with, blackmail, clique invitations. */
function Waiting({game,act,setToast}:Pick<P,'game'|'act'|'setToast'>){
 const w=LV.waiting(game);
 const [reply,setReply]=useState<any>(null);
 if(!w.drama.length&&!w.blackmail.length&&!w.invites.length&&!reply)return null;
 return <Section title="📜 Waiting on you">
  {reply?<View style={[l.card,{backgroundColor:V.velvet}]}><Text style={s.cardTitle}>{reply.who}</Text>{reply.lines.map((t:string,i:number)=><Text key={i} style={s.caption}>“{t}”</Text>)}<Text style={[s.caption,{fontFamily:F.caps}]}>{reply.ended?'It\'s over.':`Heart ${reply.heart>=0?'+':''}${reply.heart}`}</Text><GameButton compact label="OK" onPress={()=>setReply(null)}/></View>:null}
  {w.drama.map((e:any)=><View key={e.key} style={l.card}>
   <Text style={l.head}>{e.head} · {e.name}</Text>
   <Text style={s.cardTitle}>{e.title}</Text>
   {e.lines.map((t:string,i:number)=><Text key={i} style={s.caption}>“{t}”</Text>)}
   <View style={[s.row,{flexWrap:'wrap',gap:6}]}>{e.choices.map((c:any)=><GameButton key={c.id} compact label={c.cost?`${c.label} (${usd(c.cost)})`:c.label} onPress={()=>{const r=act(g=>LV.answerDrama(g,e.key,c.id));if(r)setReply(r);}}/>)}</View>
   <Text style={s.caption}>Answer before Next Week, or they'll take the silence as an answer.</Text>
  </View>)}
  {w.blackmail.map((b:any)=><View key={b.key} style={[l.card,{backgroundColor:'#fff1ec',borderColor:'#e7b19c'}]}>
   <Text style={l.head}>🤫 BLACKMAIL</Text>
   <Text style={s.cardTitle}>{b.by} knows about you and {b.about}</Text>
   <Text style={s.caption}>They want {usd(b.amount)} to keep it quiet, by Next Week. If nobody pays, it's everywhere.</Text>
   <View style={s.row}><GameButton compact selected label={`Pay ${usd(b.amount)}`} onPress={()=>act(g=>LV.answerBlackmail(g,b.key,true),'Paid. It stays buried.')}/><GameButton compact label="Do your worst" onPress={()=>{const r=act(g=>LV.answerBlackmail(g,b.key,false));if(r)setToast(`It's out. Everyone's talking: ${[r.got?`+${r.got} Patronage XP`:'',r.lost?`−${r.lost} Gracefulness XP`:''].filter(Boolean).join(', ')||'it blows over'}.`);}}/></View>
  </View>)}
  {w.invites.map((q:any)=><View key={q.id} style={[l.card,{backgroundColor:'#eef7ff',borderColor:'#a9c9ea'}]}>
   <Text style={l.head}>⚜️ FELLOWSHIP INVITE</Text>
   <Text style={s.cardTitle}>{q.leader.name} wants you in {q.name}</Text>
   <Text style={s.caption}>{q.blurb} Rivals: {q.rivalName}.</Text>
   <View style={s.row}><GameButton compact selected label="Join" onPress={()=>act(g=>LV.cliqueAction(g,q.id,'join'),`You're in ${q.name}!`)}/><GameButton compact label="Not for me" onPress={()=>act(g=>LV.cliqueAction(g,q.id,'decline'),'Declined.')}/></View>
  </View>)}
 </Section>;
}

/** Everyone you're with, kids, babies on the way and anything you're hiding. */
function LoveLife({game}:{game:any}){
 const st=LV.loveStatus(game),list=st.partners||[];
 return <Section title="💘 Love life">
  {list.length?list.map((p:any)=><View key={p.id} style={l.card}>
   <View style={[s.row,{justifyContent:'space-between'}]}><Text style={s.cardTitle}>{p.name}</Text><Text style={s.statValue}>{STAGE[p.stage]}</Text></View>
   <Heart value={p.heart}/>
   <Text style={s.caption}>Heart {Math.round(p.heart)}/100 · together {Math.max(0,game.week-p.since)} week{game.week-p.since===1?'':'s'}{list.length>1?(p.knows.length?` · knows about ${p.knows.join(' and ')}`:" · doesn't know about the others"):''}</Text>
  </View>):<Text style={s.caption}>Unwed and unpromised. Befriend someone in the Realms, then ask them to walk out with you.</Text>}
  {list.length===1?<Text style={s.caption}>A heart cools a little every week: spoil them, show up to the dates they plan, and answer when they need you.</Text>:null}
  {list.length>1?<Text style={[s.caption,{color:'#a2305a',fontFamily:F.caps}]}>You're seeing {list.length} people. Every week, one of them might find out about another. Anyone who knows and stays still feels it every week.</Text>:null}
  {(st.due||[]).map((b:any)=><Text key={b.id} style={s.caption}>👶 A baby with {b.name} is due {b.weeks<=1?'next week':`in ${b.weeks} weeks`}.</Text>)}
  {st.kids.length?<Text style={s.caption}>👨‍👩‍👧 Your kids: {st.kids.map((k:any)=>`${k.name} (with ${k.withName})`).join(', ')}</Text>:null}
  {(st.flings||[]).length?<Text style={[s.caption,{color:'#a2305a',fontFamily:F.caps}]}>💋 You're secretly seeing {st.flings.map((f:any)=>f.name).join(' and ')}. Every week, someone might find out.</Text>:null}
  {st.news.length?<View style={{gap:3}}>{st.news.slice(0,6).map((n:any,i:number)=><Text key={i} style={s.caption}>· {n.text}</Text>)}</View>:null}
 </Section>;
}

/** Everyone you know, and what you can do with them. */
function Circle({game,act,setToast}:Pick<P,'game'|'act'|'setToast'>){
 const circle=ST.circleList(game),[open,setOpen]=useState<string|null>(null);
 return <Section title="Your circle">
  {circle.length?circle.map((c:any)=>{const stage=LV.stageOf(game,c.id),opts=open===c.id?LV.loveOptions(game,c.id):[];
   return <View key={c.id}>
    <Pressable accessibilityRole="button" onPress={()=>{tapHaptic('selection');setOpen(open===c.id?null:c.id);}} style={s.listCard}>
     <Text style={{fontSize:18}}>{c.partner?'💘':c.tie==='friends'?'🤝':'👋'}</Text>
     <View style={{flex:1}}><Text style={s.cardTitle}>{c.name}</Text><Text style={s.caption}>{c.grade}-list · {c.partner?STAGE[stage]||'Your partner':c.tie==='friends'?'Friends':`Acquainted · ${Math.max(0,ST.FRIENDS_AT-c.bond)} more to be friends`}</Text></View>
     <Text style={s.chevron}>{open===c.id?'⌄':'›'}</Text>
    </Pressable>
    {open===c.id?<View style={[s.row,{flexWrap:'wrap',gap:6,paddingVertical:6}]}>{opts.length?opts.map((x:any)=><GameButton key={x.id} compact disabled={!!x.wait||!!x.locked} label={`${x.icon} ${x.name}${x.cost?` ${usd(x.cost)}`:''}${x.energy?` ⚡${x.energy}`:''}`} onPress={()=>{const r=act(g=>LV.loveAction(g,x.id,c.id));if(r)setToast(r.text||'Done.');}}/>):<Text style={s.caption}>Get to know them better first: talk to them when you see them around the Realms.</Text>}
     {opts.filter((x:any)=>x.wait||x.locked).map((x:any)=><Text key={x.id} style={[s.caption,{width:'100%'}]}>{x.icon} {x.locked||`Again ${x.wait===1?'next week':`in ${x.wait} weeks`}`}</Text>)}
    </View>:null}
   </View>;}):<Text style={s.caption}>Talk to the heroes and locals you meet across the Realms. Three good moments and you're friends.</Text>}
 </Section>;
}

/** The city's twelve cliques: who's in them, how close you are to being asked in, and their rivals. */
function Cliques({game,act}:Pick<P,'game'|'act'>){
 const list=LV.cliques(game),[open,setOpen]=useState<string|null>(null);
 return <Section title="⚜️ Fellowships">
  <Text style={s.caption}>Be friends with half of a fellowship and know its leader, and the leader asks you in. Members get together every {LV.GATHER_WEEKS} weeks; miss two in a row and you're out. Every fellowship has a rival that won't have you, and you can keep up with {LV.MAX_CLIQUES} at most.</Text>
  {list.map((q:any)=><View key={q.id}>
   <Pressable accessibilityRole="button" onPress={()=>{tapHaptic('selection');setOpen(open===q.id?null:q.id);}} style={[s.listCard,q.member&&{borderColor:'#e3c27e',backgroundColor:'#fff8e6'}]}>
    <Text style={{fontSize:18}}>{q.venue==='club'?'🍺':q.venue==='studio'?'🔥':'⛵'}</Text>
    <View style={{flex:1}}>
     <Text style={s.cardTitle}>{q.name} <Text style={s.caption}>{q.grade}-list</Text></Text>
     <Text style={s.caption}>{q.member?`You're in${q.misses?` · missed ${q.misses}`:''}`:q.invited?'They want you in!':q.blocked==='rival'?`Rivals of your fellowship`:q.blocked==='cooling'?'Not right now':`${q.progress.friends}/${q.progress.need} friends · ${q.progress.leader?'you know':'meet'} ${q.leader.name}`}</Text>
    </View>
    <Text style={s.chevron}>{open===q.id?'⌄':'›'}</Text>
   </Pressable>
   {open===q.id?<View style={{gap:4,padding:8}}>
    <Text style={s.caption}>{q.blurb} Rival: {q.rivalName}.</Text>
    {q.members.map((m:any)=><Text key={m.id} style={s.caption}>{m.leader?'👑':'·'} {m.name} ({m.grade}) {m.tie?`· ${m.tie==='acquainted'?'acquainted':m.tie}`:''}</Text>)}
    {q.member?<GameButton compact label={`Leave ${q.name}`} onPress={()=>act(g=>LV.cliqueAction(g,q.id,'leave'),`You left ${q.name}.`)}/>:null}
   </View>:null}
  </View>)}
 </Section>;
}

/** The Star screen's love-life block. */
export function LoveSections(props:Pick<P,'game'|'act'|'setToast'>){
 return <>
  <Waiting {...props}/>
  <LoveLife game={props.game}/>
  <Circle {...props}/>
  <Cliques game={props.game} act={props.act}/>
 </>;
}

/** The guest list for a house party: up to eight celebrities, each with the odds they'll say yes. */
export function GuestList({game,title,onSend,onClose}:{game:any;title:string;onSend:(ids:string[])=>void;onClose:()=>void}){
 const [picked,setPicked]=useState<string[]>([]),[query,setQuery]=useState('');
 const shown=useMemo(()=>LV.guestList(game,query),[game,query]);
 const all=useMemo(()=>new Map(LV.guestList(game,'').concat(shown).map((g:any)=>[g.id,g])),[game,shown]);
 const chosen=picked.filter(id=>!shown.some((g:any)=>g.id===id)).map(id=>all.get(id)||LV.guestList(game,ST.celebrity(id)?.name||'')[0]).filter(Boolean);
 const toggle=(id:string)=>setPicked(p=>p.includes(id)?p.filter(x=>x!==id):p.length>=LV.MAX_GUESTS?p:[...p,id]);
 const Row=({g}:{g:any})=>{const on=picked.includes(g.id),full=!on&&picked.length>=LV.MAX_GUESTS;
  return <Pressable accessibilityRole="checkbox" accessibilityState={{checked:on,disabled:full}} disabled={full} onPress={()=>{tapHaptic('selection');toggle(g.id);}} style={[s.listCard,{opacity:full?.5:1},on&&{borderColor:V.pink,backgroundColor:V.velvet}]}>
   <View style={[l.check,on&&{backgroundColor:V.pink}]}><Text style={{color:'#fff',fontFamily:F.heavy}}>{on?'✓':''}</Text></View>
   <View style={{flex:1}}><Text style={s.cardTitle}>{g.name}</Text><Text style={s.caption}>{g.grade} tier · {g.standing}{g.clique==='mate'?' · Your fellowship':g.clique==='rival'?' · Rival fellowship':''}</Text></View>
   <Text style={{fontSize:12,fontFamily:F.heavy,color:ODDS_COLOR[g.odds]||'#555'}}>{g.odds}</Text>
  </Pressable>;};
 return <InsetView style={l.shade}><View style={l.sheet}>
  <View style={[s.row,{justifyContent:'space-between'}]}><Text style={s.heading}>🍷 {title}</Text><GameButton compact label="Cancel" onPress={onClose}/></View>
  <Text style={s.caption}>Send word to up to {LV.MAX_GUESTS} guests. Not everyone will come: it comes down to how well you know them, how far above you they stand, how far your name has travelled and how fine your hall is.</Text>
  <TextInput accessibilityLabel="Look for anyone in the Realms" value={query} onChangeText={setQuery} placeholder="Look for anyone in the Realms…" style={l.search}/>
  <ScrollView contentContainerStyle={{gap:6,paddingBottom:8}}>
   {chosen.length?<><Text style={l.head}>ON THE LIST</Text>{chosen.map((g:any)=><Row key={g.id} g={g}/>)}</>:null}
   <Text style={l.head}>{query.trim().length>=2?'RESULTS':'PEOPLE YOU KNOW'}</Text>
   {shown.length?shown.map((g:any)=><Row key={g.id} g={g}/>):<Text style={s.caption}>{query.trim().length>=2?'Nobody by that name.':"You don't know anyone yet. Look for a hero and take your chances, or go meet people across the Realms first."}</Text>}
  </ScrollView>
  <View style={[s.row,{justifyContent:'space-between'}]}><Text style={s.caption}>{picked.length} / {LV.MAX_GUESTS} invited</Text><GameButton compact selected label={picked.length?`Send ${picked.length} invitation${picked.length===1?'':'s'} & hold the feast`:'Hold it without a guest list'} onPress={()=>onSend(picked)}/></View>
 </View></InsetView>;
}

/** Wraps a guest list in its own modal. */
export function GuestListModal({game,move,onSend,onClose}:{game:any;move:any;onSend:(ids:string[])=>void;onClose:()=>void}){
 return <Modal visible={!!move} transparent animationType="slide" onRequestClose={onClose}>{move?<GuestList game={game} title={move.title} onSend={onSend} onClose={onClose}/>:null}</Modal>;
}

/** The lines the close-up scene shows for love actions and parties. */
export function loveBeats(r:any):{speaker:string;text:string}[]{
 const b:{speaker:string;text:string}[]=[];
 if(r.kind==='love')b.push({speaker:'',text:r.text||`You and ${r.who} spend some time together.`});
 if(r.kind==='social'&&r.brushed)b.push({speaker:'',text:`${r.who} barely looks at you. Word is, they don't hang with anyone from ${r.rival}.`});
 if(r.party){
  const yes=r.party.filter((g:any)=>g.yes),no=r.party.filter((g:any)=>!g.yes);
  b.push({speaker:'',text:yes.length?`${yes.length} of ${r.party.length} said yes. They're on their way over.`:'Nobody could make it. The party goes on anyway.'});
  for(const g of yes.slice(0,4))b.push({speaker:g.name,text:g.line});
  if(no.length)b.push({speaker:'',text:`Can't make it: ${no.map((g:any)=>`${g.name} (“${g.line}”)`).join(' · ')}`});
 }
 return b;
}

const l=StyleSheet.create({
 card:{padding:12,gap:5,borderRadius:16,backgroundColor:V.velvet,borderWidth:1.5,borderColor:V.paperEdge},
 head:{fontSize:11,fontFamily:F.heavy,color:V.chrome,letterSpacing:.6},
 heartTrack:{height:10,borderRadius:5,backgroundColor:V.water,overflow:'hidden'},
 heartFill:{height:10,borderRadius:5},
 check:{width:24,height:24,borderRadius:7,borderWidth:2,borderColor:V.pink,alignItems:'center',justifyContent:'center'},
 search:{borderWidth:1.5,borderColor:V.paperEdge,borderRadius:12,paddingHorizontal:12,paddingVertical:8,backgroundColor:V.plush,fontSize:15,fontFamily:F.body,color:V.moon},
 shade:{flex:1,backgroundColor:'rgba(20,12,6,.55)',justifyContent:'flex-end'},
 sheet:{margin:10,padding:14,gap:10,borderRadius:22,backgroundColor:V.velvet,borderWidth:1.5,borderColor:V.paperEdge,maxHeight:'88%'},
});
