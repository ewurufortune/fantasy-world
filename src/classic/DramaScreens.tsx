import {useState} from 'react';
import {ScrollView,StyleSheet,View} from 'react-native';
import Text from '../CampaignText';
import TextInput from '../LocalizedTextInput';
import {GameButton} from '../GameUI';
import {tapHaptic} from '../haptics';
import * as Drama from '../../strategy/classic-drama.js';
import * as Stories from '../../strategy/classic-stories.js';
import * as Cards from '../../strategy/classic-drama-cards.js';
import {usd,type Act} from './ui';
import {s,Section} from './parchment-ui';
import {F,V} from './vice/theme';

// Classic mode: feuds, trouble and storylines on screen (Essential Popstar 2.5's notice cards, 🔥 pins, the courthouse
// and the police station). classic-drama and classic-stories decide what happens; classic-drama-cards says it.
const D:any=Drama,ST:any=Stories,K:any=Cards;

/** The next notice to show (a rival's hit, a lawsuit, a storyline asking you something), or null. */
export const nextNotice=(game:any)=>game?.star?.drama?.notices?.[0]||null;

/** One notice as a card: who's talking, what they say, the deal box, then OK, a storyline's choices, or a contact to call. */
export function NoticeCard({game,act,n,setToast}:{game:any;act:Act;n:any;setToast:(t:string)=>void}){
 const [reply,setReply]=useState<string|null>(null),[asking,setAsking]=useState<any>(null),[title,setTitle]=useState('');
 const c=K.noticeCard(game,n),waits=D.waitsForAnswer(game,n);
 const seen=()=>act(g=>D.seeNotice(g,n.key));
 function pick(ch:any,named?:string){
  if(ch.prompt&&named==null){setAsking(ch);setTitle('');return;}
  const r=act(g=>ST.answer(g,n.story,ch.pick,named));
  if(r){setAsking(null);if(r.text)setReply(r.text);else seen();}
 }
 if(reply)return <View style={d.card}>
  <Text style={d.head}>{c.deal.head.toUpperCase()}</Text>
  <Text style={s.caption}>{reply}</Text>
  <GameButton selected label="OK" onPress={()=>{setReply(null);if(game.star.drama.notices.some((x:any)=>x.key===n.key)&&!D.waitsForAnswer(game,n))seen();}}/>
 </View>;
 return <View style={d.card}>
  <View style={[s.row,{gap:8}]}>
   <Text style={d.grade}>{c.who.grade}</Text>
   <View style={{flex:1}}><Text style={s.cardTitle}>{c.who.name}</Text>{c.who.tag?<Text style={s.caption}>{c.who.tag}</Text>:null}</View>
  </View>
  {c.lines.map((t:string,i:number)=><Text key={i} style={s.caption}>“{t}”</Text>)}
  <View style={d.deal}>
   <Text style={d.head}>{c.deal.head.toUpperCase()}</Text>
   <Text style={d.dealTitle}>{c.deal.title}</Text>
   {c.deal.small?<Text style={d.dealSmall}>{c.deal.small}</Text>:null}
  </View>
  {asking?<View style={{gap:6}}>
   <Text style={s.cardTitle}>{asking.prompt.title}</Text>
   <Text style={s.caption}>{asking.prompt.text}</Text>
   <TextInput accessibilityLabel={asking.prompt.title} placeholder={asking.prompt.placeholder} placeholderTextColor="#9a83a4" value={title} maxLength={40} onChangeText={setTitle} style={s.input}/>
   <View style={s.row}><GameButton compact selected label="Go" onPress={()=>pick(asking,title.trim()||asking.prompt.placeholder)}/><GameButton compact label="Back" onPress={()=>setAsking(null)}/></View>
  </View>
  :waits&&c.choices.length?<View style={{gap:6}}>{c.choices.map((ch:any)=><GameButton key={ch.pick} compact selected={ch.kind!=='no'} label={ch.label} onPress={()=>{tapHaptic();pick(ch);}}/>)}</View>
  :<View style={{gap:6}}>
   {c.fixers.map((f:any)=><GameButton key={f.id} compact label={f.label} onPress={()=>{const r=act(g=>D.callContact(g,f.id,n.key));if(r)setReply(`${r.name}: “${r.line}”`);}}/>)}
   <GameButton selected label={c.ok||'OK'} onPress={seen}/>
  </View>}
  {waits?<Text style={s.caption}>Answer before Next Week, or the choice gets made for you.</Text>:null}
 </View>;
}

/** The Star screen's block: what's hanging over you (court, a cell, a warrant, bans) and your feuds. */
export function DramaSections({game}:{game:any}){
 const t=D.troubleStatus(game);
 if(!t.lines.length&&!t.feuds.length)return null;
 return <Section title={`😤 Trouble & feuds${t.chip?` · ${t.chip}`:''}`}>
  {t.lines.map((x:string,i:number)=><Text key={i} style={s.caption}>• {x}</Text>)}
  {t.feuds.map((f:any)=><View key={f.id} style={d.card}>
   <Text style={s.cardTitle}>😤 {f.name}</Text>
   <Text style={s.caption}>{f.say} · Heat {Math.round(f.heat)}</Text>
   <View style={d.bar}><View style={[d.fill,{width:`${Math.max(4,Math.min(100,50+f.score/2))}%`}]}/></View>
   <Text style={s.caption}>Hit back from the 🔥 beef strip ({K.hitBackPlaces().join(', ')}), call friends from home, or offer a truce when you see them.</Text>
  </View>)}
 </Section>;
}

/** Inside a place's sheet: why you can't be here, and the courthouse or police station's own business. Hitting back
 * at a rival is on the beef strip (places/beef.tsx). */
export function PlaceDrama({game,act,pl,setToast}:{game:any;act:Act;pl:string;setToast:(t:string)=>void}){
 const barred=D.barredFrom(game,pl);
 const cases=pl==='court'?D.cases(game):[],dr=game.star?.drama||{};
 return <>
  {barred?<Text style={d.barred}>🚫 {barred}</Text>:null}
  {pl==='court'?<View style={{gap:6}}>
   <Text style={d.section}>⚖️ Your cases</Text>
   {cases.length?cases.map((c:any)=><View key={c.key} style={d.card}>
    <Text style={s.cardTitle}>{c.kind==='civil'?`${c.plaintiff} v. you`:`The Crown v. you`}</Text>
    <Text style={s.caption}>{c.kind==='civil'?`Claim ${usd(c.claim)}`:c.charge} · {c.live?'in session this week':'court next week'}{c.lawyer?` · your advocate is on it`:''}</Text>
    <View style={[s.row,{flexWrap:'wrap',gap:6}]}>
     <GameButton compact selected disabled={!c.live||!!barred} label="Face the judge ⚡15" onPress={()=>act(g=>D.hearing(g,c.key,'court'))}/>
     {!c.lawyer?<GameButton compact label={`Hire an advocate (${usd(c.lawyerFee)})`} onPress={()=>act(g=>D.hireLawyer(g,c.key,'court'),'Your lawyer is on the case.')}/>:null}
     {c.kind==='civil'?<GameButton compact label={`Settle (${usd(c.settle)})`} onPress={()=>act(g=>D.settleCase(g,c.key,'court'))}/>:null}
    </View>
   </View>):<Text style={s.caption}>No charges before the Small Council. Keep it that way.</Text>}
  </View>:null}
  {pl==='police'&&(dr.jail||dr.service)?<View style={{gap:6}}>
   <Text style={d.section}>🛡️ The Gold Cloaks' Barracks</Text>
   {dr.jail?<View style={d.card}>
    <Text style={s.cardTitle}>🔒 You're in the Gold Cloaks’ cells</Text>
    <Text style={s.caption}>Pay the Gold Cloaks your bail, or sit it out: that takes the rest of the week's energy.</Text>
    <View style={s.row}><GameButton compact selected label={`Post bail (${usd(dr.jail.bail)})`} onPress={()=>act(g=>D.postBail(g,'police'),'You walk out. Bail posted.')}/><GameButton compact label="Serve your time" onPress={()=>act(g=>D.serveTime(g,'police'),'Time served. You\'re out.')}/></View>
   </View>:null}
   {dr.service?<View style={d.card}>
    <Text style={s.cardTitle}>🧹 Penance labour</Text>
    <Text style={s.caption}>{dr.service.hours-dr.service.done} of {dr.service.hours} hours left.</Text>
    <GameButton compact selected disabled={!!dr.jail} label="Do a 4-hour shift ⚡20" onPress={()=>{const r=act(g=>D.doService(g,'police'));if(r&&r.left)setToast(`${r.hours} hours done. ${r.left} to go.`);}}/>
   </View>:null}
  </View>:null}
 </>;
}

const d=StyleSheet.create({
 card:{padding:12,gap:6,borderRadius:16,backgroundColor:V.velvet,borderWidth:1.5,borderColor:V.paperEdge},
 head:{fontSize:11,fontFamily:F.heavy,color:V.chrome,letterSpacing:.6},
 grade:{fontSize:11,fontFamily:F.heavy,color:'#fff',backgroundColor:V.chrome,borderRadius:6,paddingHorizontal:6,paddingVertical:2,overflow:'hidden'},
 deal:{padding:10,borderRadius:12,borderWidth:2,borderStyle:'dashed',borderColor:V.paperEdge,backgroundColor:V.plush},
 dealTitle:{fontSize:15,fontFamily:F.heavy,color:V.moon,marginTop:2},
 dealSmall:{fontSize:12,fontFamily:F.caps,color:'#4f8a5a',marginTop:2},
 section:{fontSize:13,fontFamily:F.heavy,color:V.moon,letterSpacing:.3},
 barred:{padding:10,borderRadius:12,backgroundColor:'#fdecea',color:'#8a2a1e',fontFamily:F.caps},
 bar:{height:8,borderRadius:4,backgroundColor:V.water,overflow:'hidden'},
 fill:{height:8,borderRadius:4,backgroundColor:V.pink},
});

/** The notice card's own scroll area, for long storyline scenes. */
export function NoticeSheet(props:{game:any;act:Act;n:any;setToast:(t:string)=>void}){
 return <View style={{margin:10,padding:12,borderRadius:22,backgroundColor:V.velvet,borderWidth:1.5,borderColor:V.paperEdge,maxHeight:'86%'}}>
  <ScrollView contentContainerStyle={{gap:8}}><NoticeCard key={props.n.key} {...props}/></ScrollView>
 </View>;
}
