import {useState,type ReactNode} from 'react';
import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import TextInput from '../LocalizedTextInput';
import Text from '../CampaignText';
import {tapHaptic} from '../haptics';
import * as Ops from '../../strategy/classic-operations.js';
import * as Star from '../../strategy/classic-star.js';
import {KIND_NOUN} from '../../strategy/classic-standing.js';
import {usd,type P} from './ui';
import {F,V} from './vice/theme';
import {AmberButton,ArtSlot,Face,GhostButton,Kicker,Ledger,Money,RoundButton,Sign,Title,Velvet,Windows} from './vice/kit';

// Vice City's operations, in the night design (vice/theme.ts). The landing is "the book": what's running, with its sign
// lit, and every kind of operation you could run, its sign dark until you switch it on. Booking is three short steps:
// how big, who comes with you, then name it and switch it on. Cards stay clean (a name and one line); the numbers
// live on the summary, a day-side receipt you open by tapping any operation.
const O:any=Ops;
const ROLES=['wheels','muscle','fixer'] as const;
const ROLE_KEY:Record<string,string>={wheels:'wheelsId',muscle:'muscleId',fixer:'fixerId'};
/** One line per kind for the cards. The longer blurbs in classic-operations.js stay for the summary. */
const LINE:Record<string,string>={drugs:'Bring it in by boat, sell it on every corner.',club:'Run a club. The perfect front.',racket:'Every shop on the block pays you.',cars:'Stolen cars, stripped or shipped.',gambling:'Cards, dice and a book on every game.',heist:'One night. One big score.',laundering:'Make the dirty money clean.'};
const weeks=(n:number)=>`${n} week${n===1?'':'s'}`;

export function OperationBooking({game,act,go}:P){
 const [draft,setDraft]=useState<any>(null),[step,setStep]=useState(0),[detail,setDetail]=useState<string|null>(null),[lit,setLit]=useState(false);
 const patch=(x:any)=>setDraft({...draft,...x});
 const view=O.operationsView(game),lowEnergy=game.energy.current<O.OPERATION_ENERGY;
 const start=(kind:string)=>{setDraft({name:'',kind,scale:'corner',wheelsId:null,muscleId:null,fixerId:null});setStep(0);setLit(false);};

 if(detail){const op=[...view.active,...view.past].find((o:any)=>o.id===detail);
  if(op)return <OperationSummary op={op} push={op.status==='running'?O.pushForecast(game,op.id):null} around={(Star as any).promoGuide(game).filter((x:any)=>x.promo?.opId===op.id)} onPush={()=>act(g=>O.pushOperation(g,op.id),`You pushed ${op.name} for the week.`)} onBack={()=>setDetail(null)} onShut={()=>{if(act(g=>O.shutDown(g,op.id),`You shut ${op.name} down.`))setDetail(null);}}/>;}

 if(!draft){
  const running=view.active.filter((o:any)=>o.status==='running'),busyKinds=new Set(view.active.map((o:any)=>o.kind));
  const dark=Object.keys(O.OPERATION_KINDS).filter(k=>!busyKinds.has(k));
  let signUsed=false;// one lit sign per screen: the first running operation's
  return <ScrollView contentContainerStyle={st.page} showsVerticalScrollIndicator={false}>
   <Kicker>The book · {running.length} running · {dark.length} dark</Kicker>
   <Title size={44} style={{marginTop:2}}>Operations</Title>
   {[...view.active].sort((a:any,b:any)=>(b.status==='running'?1:0)-(a.status==='running'?1:0)).map((op:any)=>{const isLive=op.status==='running',signed=isLive&&!signUsed;if(signed)signUsed=true;
    return <Velvet key={op.id} on={isLive} onPress={()=>setDetail(op.id)} label={`${op.name}. ${op.statusLabel}`} style={{gap:10}}>
     <View style={st.between}>
      <Kicker color={isLive?V.cyan:V.chrome}>{isLive?'●  Running':'Setting up'}</Kicker>
      <Kicker>{isLive?`Week ${op.weeksRun+1} of ${op.runWeeks}`:op.weeksToReady?`Opens in ${weeks(op.weeksToReady)}`:'Opens next week'}</Kicker>
     </View>
     {signed?<Sign size={28}>{op.name}</Sign>:<Sign size={28} lit={false}>{op.name}</Sign>}
     {isLive?<View style={[st.between,{alignItems:'flex-end'}]}>
      <View><Money size={36}>{usd(op.earned)}</Money><Kicker style={{fontSize:9,marginTop:2}}>Taken so far</Kicker></View>
      <Windows filled={op.weeksRun} total={op.runWeeks}/>
     </View>:null}
     {isLive&&op.ranks?.length?<StandingLine op={op}/>:null}
    </Velvet>;})}
   <Kicker style={{marginTop:14}}>Dark · ready to switch on</Kicker>
   {lowEnergy?<Text style={st.note}>Switching one on takes {O.OPERATION_ENERGY} energy. Rest up, or wait for next week.</Text>:null}
   {dark.map(id=>{const k=O.OPERATION_KINDS[id],locked=null,off=lowEnergy;
    return <Velvet key={id} dim={off} onPress={off?undefined:()=>start(id)} label={`${k.name}. ${locked||LINE[id]||''}`} style={st.kindRow}>
     <View style={{flex:1,gap:6}}><Sign size={19} lit={false}>{k.name}</Sign><Text style={st.line}>{locked||LINE[id]||k.blurb}</Text>{O.STYLE_LABEL[k.style]?<Text style={[st.line,{color:V.chrome,fontSize:12}]}>{O.STYLE_LABEL[k.style]}</Text>:null}</View>
     {off?null:<Text style={st.chev}>›</Text>}
    </Velvet>;})}
   {view.past.length?<>
    <Kicker style={{marginTop:14}}>The morning after</Kicker>
    {view.past.map((op:any)=><Pressable key={op.id} accessibilityRole="button" accessibilityLabel={`${op.name}. ${op.statusLabel}`} onPress={()=>{tapHaptic();setDetail(op.id);}} style={({pressed})=>[st.pastRow,pressed&&{opacity:.6}]}>
     <View style={{flex:1}}><Text style={st.pastName}>{op.name}</Text><Text style={st.pastMeta}>{op.statusLabel}</Text></View>
     {op.earned?<Money size={20}>{usd(op.earned)}</Money>:null}
    </Pressable>)}
   </>:null}
  </ScrollView>;
 }

 const kind=O.OPERATION_KINDS[draft.kind],f=O.operationForecast(game,{...draft,name:draft.name||'x'});
 const back=()=>{if(lit)return;if(step)setStep(step-1);else setDraft(null);};
 const steps=3,frame=(body:ReactNode,footer:ReactNode)=><View style={{flex:1}}>
  <View style={st.topBar}><RoundButton onPress={back}/><View style={st.dots}>{Array.from({length:steps},(_,i)=><View key={i} style={[st.dot,i<=step&&{backgroundColor:V.cyan}]}/>)}</View><View style={{width:38}}/></View>
  <ScrollView key={step} contentContainerStyle={st.page} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{body}</ScrollView>
  <View style={st.footer}>{footer}</View>
 </View>;

 if(step===0)return frame(<>
  <Kicker>Operation · {kind.name}</Kicker>
  <Title size={38}>How big?</Title>
  {Object.entries(O.OPERATION_SCALES).map(([id,r]:any)=>{const locked=O.scaleLocked(game,id),on=draft.scale===id;
   return <Velvet key={id} on={on} dim={!!locked} onPress={locked?undefined:()=>patch({scale:id})} label={r.name} style={st.kindRow}>
    <View style={{flex:1,gap:5}}><Text style={st.cardName}>{r.name}</Text><Text style={st.line}>{locked?locked:`${usd(r.cost)} · opens in ${weeks(r.weeks)}`}</Text></View>
    <View style={[st.radio,on&&{borderColor:V.cyan}]}>{on?<View style={st.radioDot}/>:null}</View>
   </Velvet>;})}
 </>,<AmberButton label="Continue" disabled={!!O.scaleLocked(game,draft.scale)} onPress={()=>setStep(1)}/>);

 if(step===1)return frame(<>
  <Kicker>Operation · {kind.name}</Kicker>
  <Title size={36}>Who’s coming <Text style={{fontFamily:F.serifItalic}}>with</Text> you?</Title>
  <Text style={st.line}>More hands, better odds. Everyone takes a cut.</Text>
  {ROLES.map(role=>{const key=ROLE_KEY[role],need=kind.favors===role,people=O.crewChoices(game,role);
   // A whole job your standing hasn't opened yet shows as one line, not a wall of dimmed faces.
   const shut=people.length&&people.every((c:any)=>c.reason&&c.reason===people[0].reason&&!/another operation|pick up/.test(c.reason))?people[0].reason:null;
   return <View key={role} style={{gap:10,marginTop:8}}>
    <Kicker color={need&&!shut?V.amber:V.chrome}>{O.CREW_ROLES[role].name}{need&&!shut?' · this job needs one':''}</Kicker>
    {shut?<Text style={st.note}>{shut}</Text>:<View style={st.grid}>{people.map((c:any)=>{const on=draft[key]===c.id;
     return <Velvet key={c.id} on={on} dim={!!c.reason} onPress={c.reason?undefined:()=>patch({[key]:on?null:c.id})} label={`${c.name}${c.reason?`. ${c.reason}`:''}`} style={st.tile}>
      <Face id={c.id} name={c.name} size={40} on={on}/>
      <Text numberOfLines={2} style={st.tileName}>{c.name}</Text>
      <Text style={[st.tileMeta,on&&{color:V.cyan}]}>{c.reason?(c.reason.startsWith('On another')?'Busy':'Not yet'):`Cut ${c.cut}%`}</Text>
      {on?<Text style={st.inTag}>In</Text>:null}
     </Velvet>;})}</View>}
   </View>;})}
 </>,<>
  <View style={st.between}><Text style={st.mono}>You keep · {f.keep}%</Text><Text style={st.mono}>{f.crew.length?`${f.crew.length} with you`:'Just you'}</Text></View>
  <AmberButton label="Continue" onPress={()=>setStep(2)}/>
 </>);

 const real=O.operationForecast(game,draft),error=lit?null:real.error;
 return frame(<>
  <View style={{alignItems:'center',gap:10,paddingTop:10}}>
   <View style={st.nameRow}>
    <TextInput accessibilityLabel="Name the operation" placeholder="NAME IT" placeholderTextColor={V.dim} maxLength={22} editable={!lit} value={draft.name} onChangeText={(name:string)=>patch({name})} style={[st.nameInput,{opacity:lit?0:1}]}/>
    {lit?<View style={StyleSheet.absoluteFill}><Sign size={30} flicker style={{textAlign:'center'}}>{draft.name}</Sign></View>:null}
   </View>
   <Kicker style={{textAlign:'center'}}>{lit?'It’s on':'The sign switches on when you start'}</Kicker>
   {!lit?<Pressable accessibilityRole="button" accessibilityLabel="Suggest a name" onPress={()=>{const n=act(g=>O.suggestName(g));if(typeof n==='string')patch({name:n});}} style={({pressed})=>[st.suggest,pressed&&{opacity:.6}]}><Text style={st.suggestText}>Suggest a name</Text></Pressable>:null}
  </View>
  <ArtSlot optional name={`op.${draft.kind}`} style={{height:150,marginTop:8}}/>
  <Velvet style={{marginTop:4}}>
   <Ledger rows={[['Odds',`${real.odds}%`],['You keep',`${real.keep}%`],['Opens in',weeks(real.setupWeeks)]]}/>
  </Velvet>
  {error&&draft.name.trim()?<Text accessibilityRole="alert" style={[st.note,{color:V.pink}]}>{error}</Text>:null}
 </>,<AmberButton label={lit?'Switched on':`Switch it on · ${usd(real.cost)}`} disabled={!!real.error&&!lit} onPress={()=>{
  if(lit)return;
  const op=act(g=>O.startOperation(g,draft));
  if(!op)return;
  setLit(true);setTimeout(()=>{setDraft(null);setLit(false);},1300);
 }}/>);
}

/** Where a running operation sits against the city's others of its kind, from last Next Week (classic-standing.js). */
function StandingLine({op}:{op:any}){
 const r=op.ranks,now=r[r.length-1],prev=r.length>1&&r[r.length-2].week===now.week-1?r[r.length-2]:null,move=prev?prev.rank-now.rank:0;
 const noun=(KIND_NOUN as any)[op.kind]?.[1]||'operations';
 return <View style={st.between}>
  <Text style={st.standing}>#{now.rank} of {now.of} {noun} in the city</Text>
  <Text style={[st.standing,{color:move>0?V.cyan:move<0?V.pink:V.mute}]}>{move>0?`▲ ${move}`:move<0?`▼ ${-move}`:prev?'– Same':'New'}</Text>
 </View>;
}

/** The day side: a receipt for one operation, with every number the cards leave out. */
function OperationSummary({op,push,around,onPush,onBack,onShut}:{op:any;push:any;around:any[];onPush:()=>void;onBack:()=>void;onShut:()=>void}){
 const [sure,setSure]=useState(false);
 const kind=O.OPERATION_KINDS[op.kind];
 const live=op.status==='setup'||op.status==='running';
 const tail:Record<string,string>={done:'came in clean.',running:'is running.',setup:'is being set up.',busted:'never opened.',closed:'is closed.'};
 const net=op.earned-op.cost;
 const rows:[string,string][]=[['Put in',usd(op.cost)],['Taken',usd(op.earned)],['Net',`${net<0?'−':''}${usd(Math.abs(net))}`],
  ['Weeks run',`${op.weeksRun} of ${op.runWeeks}`],[op.status==='setup'?'Odds':'Odds were',`${op.odds}%`],['You keep',`${op.keep}%`],
  ...(op.pushes?[['Pushed',`${op.pushes}×${op.boost?` · +${op.boost}% take`:''}${op.extraWeeks?` · +${op.extraWeeks} wk`:''}`] as [string,string]]:[]),
  ...op.crew.map((c:any)=>[`${c.name.replace(/ “.*”/,'')} · ${O.CREW_ROLES[c.role]?.name||''}`,`${c.cut}%`] as [string,string])];
 return <ScrollView style={{flex:1,backgroundColor:V.paper,borderRadius:16}} contentContainerStyle={[st.page,{paddingTop:14}]}>
  <RoundButton paper onPress={onBack}/>
  <Kicker color={V.roof} style={{marginTop:10}}>{op.statusLabel} · {kind?.name}</Kicker>
  <Title size={36} color={V.ink}>{op.name} <Text style={{fontFamily:F.serifItalic}}>{tail[op.status]||''}</Text></Title>
  <Text style={[st.line,{color:V.inkSoft}]}>{kind?.blurb}</Text>
  <View style={st.receipt}><Ledger paper rows={rows}/></View>
  {push&&!O.OPERATION_KINDS[op.kind]?.score?(push.pushed?<Text style={[st.line,{color:V.ink}]}>Pushed for this week. Next week’s take gets +{Math.round(O.PUSH.lift*100)}%.</Text>:<>
   <AmberButton label={`Push it this week · ${usd(push.cost)}`} disabled={!!push.error} onPress={onPush}/>
   <Text style={[st.line,{color:V.inkSoft,textAlign:'center'}]}>{push.error||`${push.energy} energy. About ${usd(push.gain)} more next week, to climb past the rival above you.`}</Text>
  </>):null}
  {live&&around.length?<View style={{gap:8,marginTop:6}}>
   <Kicker color={V.roof}>Push it around the city</Kicker>
   <Text style={[st.line,{color:V.inkSoft}]}>{op.status==='setup'?'Get people talking before it opens and the odds go up.':'Keep people talking and the take goes up.'} The first time counts in full, a repeat counts half.</Text>
   {around.map((x:any)=><View key={x.id} style={[st.pushRow,(x.promo.spent||x.wait||x.locked)&&{opacity:.45}]}>
    <View style={{flex:1}}><Text style={st.pushName}>{x.title}</Text><Text style={st.pushMeta}>{x.placeName} · {x.locked||(x.wait?`Again ${x.wait===1?'next week':`in ${x.wait} weeks`}`:x.promo.effect)}</Text></View>
   </View>)}
   <Text style={[st.line,{color:V.inkSoft}]}>Go to the place on the map to do it.</Text>
  </View>:null}
  {live?<GhostButton paper label={sure?'Tap again to shut it down':'Shut it down'} onPress={()=>{if(sure)onShut();else setSure(true);}} style={{marginTop:6}}/>:null}
  {live&&sure?<Text style={[st.line,{color:V.inkSoft,textAlign:'center'}]}>Nothing you put in comes back.</Text>:null}
 </ScrollView>;
}

const st=StyleSheet.create({
 page:{padding:16,paddingBottom:44,gap:12},
 between:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 kindRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:18},
 line:{fontFamily:F.body,fontSize:14,lineHeight:20,color:V.chrome},
 note:{fontFamily:F.body,fontSize:13,lineHeight:19,color:V.mute},
 chev:{color:V.mute,fontSize:24,lineHeight:26},
 cardName:{fontFamily:F.serif,fontSize:21,color:V.moon},
 pastRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12,borderBottomWidth:1,borderColor:V.hair},
 pastName:{fontFamily:F.serif,fontSize:18,color:V.moon},
 pastMeta:{fontFamily:F.mono,fontSize:11.5,color:V.mute,marginTop:3,textTransform:'uppercase'},
 quiet:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:18,paddingVertical:12,borderTopWidth:1,borderColor:V.hair},
 quietText:{fontFamily:F.caps,fontSize:11,letterSpacing:1.3,color:V.mute,textTransform:'uppercase'},
 topBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingTop:6},
 dots:{flexDirection:'row',gap:6},dot:{width:22,height:3,borderRadius:2,backgroundColor:V.plush},
 footer:{paddingHorizontal:16,paddingTop:10,paddingBottom:14,gap:10,borderTopWidth:1,borderColor:V.hair},
 mono:{fontFamily:F.mono,fontSize:12,color:V.amber,textTransform:'uppercase',letterSpacing:.5},
 radio:{width:22,height:22,borderRadius:11,borderWidth:1.5,borderColor:V.dim,alignItems:'center',justifyContent:'center'},
 radioDot:{width:10,height:10,borderRadius:5,backgroundColor:V.cyan},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:10},
 tile:{width:'47.5%' as any,flexGrow:1,gap:8,padding:14,minHeight:132},
 tileName:{fontFamily:F.serifSemi,fontSize:15.5,lineHeight:19,color:V.moon},
 tileMeta:{fontFamily:F.mono,fontSize:11,color:V.amber,textTransform:'uppercase',marginTop:'auto' as any},
 inTag:{position:'absolute',top:10,right:12,fontFamily:F.caps,fontSize:9.5,letterSpacing:1.1,color:V.cyan,textTransform:'uppercase'},
 nameRow:{alignSelf:'stretch',minHeight:46,justifyContent:'center'},
 nameInput:{fontFamily:F.tube,fontSize:30,letterSpacing:2,color:V.dim,textAlign:'center',textTransform:'uppercase',paddingVertical:4},
 suggest:{paddingHorizontal:14,paddingVertical:7,borderRadius:16,borderWidth:1,borderColor:V.hair},
 suggestText:{fontFamily:F.caps,fontSize:10,letterSpacing:1.2,color:V.chrome,textTransform:'uppercase'},
 pushRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:10,borderBottomWidth:1,borderColor:V.paperEdge},
 pushName:{fontFamily:F.serif,fontSize:16,color:V.ink},
 pushMeta:{fontFamily:F.mono,fontSize:11,color:V.inkSoft,marginTop:3,textTransform:'uppercase'},
 standing:{fontFamily:F.caps,fontSize:11,letterSpacing:1,color:V.chrome,textTransform:'uppercase'},
 receipt:{backgroundColor:'#FFFDF8',borderRadius:6,padding:18,borderWidth:1,borderColor:V.paperEdge,marginTop:6},
});
