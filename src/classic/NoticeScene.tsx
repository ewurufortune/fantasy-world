import {useCallback,useEffect,useMemo,useState} from 'react';
import {StyleSheet,View} from 'react-native';
import Text from '../CampaignText';
import TextInput from '../LocalizedTextInput';
import {GameButton,GameDialog} from '../GameUI';
import {InsetView} from '../SafeInsets';
import LocationScene from '../LocationScene';
import {defaultAppearance} from '../character.mjs';
import type {Appearance} from '../character-types';
import type {LocationId} from '../location-assets';
import {generateRandomCharacter} from '../random-character.mjs';
import * as Star from '../../strategy/classic-star.js';
import * as Drama from '../../strategy/classic-drama.js';
import * as Stories from '../../strategy/classic-stories.js';
import * as Cards from '../../strategy/classic-drama-cards.js';
import {celebLook} from './celeb-look.mjs';
import {DealBox} from './CityScreens';
import {XReaction} from './ep1/XReaction';
import * as Reactions from '../../strategy/classic-reaction-tweets.js';
import type {Act} from './ui';
import {F,V} from './vice/theme';

// A storyline, a rival's move or some trouble, played as a scene instead of a card: the person behind it stands in a
// fitting room and talks to you line by line, you answer on the last line, they react, and then you see what happened.
// classic-drama-cards decides the room and the words; classic-stories and classic-drama decide what happens.
const FEED_ON_X=false;
const ST:any=Star,D:any=Drama,SS:any=Stories,K:any=Cards,RX:any=Reactions;
function seededRandom(text:string){let v=0;for(const ch of text)v=(v*31+ch.charCodeAt(0))%2147483647;v=v||7;return ()=>(v=v*16807%2147483647)/2147483647;}
// Choice labels lose their leading emoji in a scene: the buttons read as things you say.
const plain=(t:string)=>String(t||'').replace(/^[^\p{L}\p{N}"'(]+/u,'').trim()||t;
type Beat={me?:boolean;text:string;narration?:boolean;speaker?:string};
// The fight's rounds, punch by punch (story actions 49 to 52: jab, overhand, taking a hit to the head, to the body).
const JAB=49,OVERHAND=50,HEAD_HIT=51,BODY_HIT=52,ROUND_MS=1100;
export function fightBeat(r:{by:'me'|'them';ko?:boolean},i:number,won:boolean,them:string){
 const big=!!r.ko||i%3===2,punch=big?OVERHAND:JAB,hit=i%2?BODY_HIT:HEAD_HIT;
 const text=r.ko?(won?`${them} goes down and stays down.`:'You hit the ground. It’s over.')
  :r.by==='me'?(big?`You catch ${them} with an overhand.`:i%2?`You dig one into ${them}’s ribs.`:`You land a jab on ${them}.`)
  :(big?`${them}’s overhand rocks you.`:i%2?`${them} buries one in your ribs.`:`${them} tags you with a jab.`);
 return {text,reactions:r.by==='me'?{maya:punch,jordan:hit}:{maya:hit,jordan:punch}};
}

export function NoticeScene({game,act,n,name,appearance,onDone}:{game:any;act:Act;n:any;name:string;appearance?:Appearance;onDone:()=>void}){
 const look=appearance||defaultAppearance,home=ST.homeOf(game).id;
 // Fixed when the scene opens: answering a storyline takes its notice off the list, and the scene plays on regardless.
 const sc=useMemo(()=>K.noticeScene(game,n),[]);// eslint-disable-line react-hooks/exhaustive-deps
 const choices=useMemo(()=>n.kind==='story'&&D.waitsForAnswer(game,n)?(sc?.card?.choices||[]):[],[]);// eslint-disable-line react-hooks/exhaustive-deps
 const fixers=useMemo(()=>sc?.card?.fixers||[],[]);// eslint-disable-line react-hooks/exhaustive-deps
 // Fantasy World: there's no X feed in the Realms, so how the public took it plays as the scene itself, the person
 // behind it telling you to your face. (The template opened XReaction here.)
 const feed=useMemo(()=>FEED_ON_X&&!!sc&&!choices.length&&!!RX.reactionFeed(game,n),[]);// eslint-disable-line react-hooks/exhaustive-deps
 const face=useMemo<Appearance>(()=>{const c=sc?.who?.id?ST.celebrity(sc.who.id):null;return c?.look&&Object.keys(c.look).length?celebLook(c.look):generateRandomCharacter(seededRandom(`notice:${sc?.who?.name||n.key}`)) as Appearance;},[]);// eslint-disable-line react-hooks/exhaustive-deps
 const [beat,setBeat]=useState(0),[tail,setTail]=useState<Beat[]|null>(null),[asking,setAsking]=useState<any>(null),[title,setTitle]=useState('');
 const [ready,setReady]=useState(false),[side,setSide]=useState(.75);
 const [round,setRound]=useState<number|null>(null),[fought,setFought]=useState(false);
 const rounds:any[]=sc?.fight?.rounds||[];
 useEffect(()=>{if(round===null)return;const t=setTimeout(()=>{if(round<rounds.length-1)setRound(round+1);else{setRound(null);setFought(true);setBeat(b=>b+1);}},ROUND_MS);return()=>clearTimeout(t);},[round]);// eslint-disable-line react-hooks/exhaustive-deps
 const loaded=useCallback((v:boolean)=>setReady(v),[]);
 if(!sc){setTimeout(onDone,0);return <View style={{flex:1,backgroundColor:'#21182e'}}/>;}
 let location=sc.location as LocationId;if(location==='livingroom'&&home==='starter')location='bedroom';
 const seated=location==='office'||location==='recording';
 const beats:Beat[]=tail||sc.beats;
 const b=beats[Math.min(beat,beats.length-1)];
 const asked=!tail&&beat>=sc.beats.length-1;// the last line: the deal box and your answer
 const live=()=>game.star?.drama?.notices?.find((x:any)=>x.key===n.key);
 function finish(){const x=live();if(x&&!D.waitsForAnswer(game,x))act(g=>D.seeNotice(g,n.key));onDone();}
 function then(lines:Beat[]){if(!lines.length){finish();return;}setTail(lines);setBeat(0);}
 function pick(ch:any,named?:string){
  if(ch.prompt&&named==null){setAsking(ch);setTitle('');return;}
  const r=act(g=>SS.answer(g,n.story,ch.pick,named));
  if(!r)return;
  setAsking(null);
  const back=sc.after?.[ch.pick];
  then([...(back?[{text:back}]:[]),...(r.text?[{text:plain(r.text),narration:true}]:[])]);
 }
 function call(f:any){const r=act(g=>D.callContact(g,f.id,n.key));if(r)then([{text:`${r.name}: “${r.line}”`,narration:true}]);}
 if(feed)return <XReaction game={game} act={act} n={n} deal={sc.card.deal?{...sc.card.deal,head:plain(sc.card.deal.head)}:undefined} fixers={fixers} onCall={f=>{const r=act(g=>D.callContact(g,f.id,n.key));return r?`${r.name}: “${r.line}”`:null;}} onDone={finish}/>;
 const advance=()=>{if(sc.fight&&!tail&&!fought&&round===null&&beat+1===sc.fight.at){setRound(0);return;}if(beat<beats.length-1)setBeat(beat+1);else finish();};
 const skipFight=()=>{setRound(null);setFought(true);setBeat(sc.fight.at);};
 const swing=round!==null?fightBeat(rounds[round],round,!!sc.fight.won,sc.who.name):null;
 const speaking=!b.narration&&!!b.me;
 const options=asked&&!asking?(choices.length?choices.map((ch:any)=>({id:ch.pick,label:plain(ch.label),onPress:()=>pick(ch)})):fixers.length?[...fixers.map((f:any)=>({id:f.id,label:plain(f.label),onPress:()=>call(f)})),{id:'ok',label:sc.card.ok||'OK',onPress:finish}]:undefined):undefined;
 const scripted={...(swing?{reactions:swing.reactions}:{}),npc:face,remote:false,focus:(speaking?'maya':'jordan') as 'maya'|'jordan',focusTarget:(speaking?'jordan':'maya') as 'maya'|'jordan',speaker:(speaking?'player':'npc') as 'player'|'npc',target:(speaking?'npc':'player') as 'npc'|'player',seated,talking:ready&&!b.narration,musicMode:0,action:speaking?4:5,sequence:swing?1000+round!:(tail?100:0)+beat,keepScene:true,onReady:loaded,onSpeakerPosition:setSide};
 const tier=ST.TIERS?.[ST.artistTier(game)]||'D';
 return <View style={{flex:1,backgroundColor:'#1A120C'}}>
  <LocationScene key={location} initialLocation={location} storyMode sceneActions={<></>} cameraZoom={1.3} onBack={()=>{}} player={{name,appearance:look}} scripted={scripted}/>
  <InsetView edges={['top']} pointerEvents="box-none" style={st.top}>
   <View style={st.pill}><Text style={st.pillText}>{plain(sc.card.deal?.head||'')}</Text></View>
  </InsetView>
  {!ready?<View style={st.loading}><Text style={{color:'#F6E7C1',fontFamily:F.caps}}>{sc.who.name} wants a word…</Text><GameButton compact label="Skip" onPress={()=>setReady(true)}/></View>:null}
  {ready?<InsetView edges={['bottom']} pointerEvents="box-none" style={{position:'absolute',left:0,right:0,bottom:0}}>
   {asked&&sc.card.deal?<DealBox deal={{...sc.card.deal,head:plain(sc.card.deal.head)}}/>:null}
   {asking?<View style={st.ask}>
    <Text style={st.askTitle}>{asking.prompt.title}</Text>
    <Text style={st.askText}>{asking.prompt.text}</Text>
    <TextInput accessibilityLabel={asking.prompt.title} placeholder={asking.prompt.placeholder} placeholderTextColor="#9a8a70" value={title} maxLength={40} onChangeText={setTitle} style={st.input}/>
    <View style={{flexDirection:'row',gap:8}}><GameButton compact selected label="Go" onPress={()=>pick(asking,title.trim()||asking.prompt.placeholder)}/><GameButton compact label="Back" onPress={()=>setAsking(null)}/></View>
   </View>
   :swing?<GameDialog side={side} narration speaker={sc.who.name} character={{celebrityTier:sc.who.grade}} message={swing.text} label="Skip" onContinue={skipFight}/>
   :<GameDialog side={side} narration={!!b.narration} speaker={speaking?name:sc.who.name} character={{celebrityTier:speaking?tier:sc.who.grade}} message={b.text} label="Continue" onContinue={advance} options={options}/>}
  </InsetView>:null}
 </View>;
}

const st=StyleSheet.create({
 // Centred, so the scene's home button in the top-left corner never covers it.
 top:{position:'absolute',top:0,left:0,right:0,flexDirection:'row',justifyContent:'center',paddingHorizontal:72,paddingTop:10},
 pill:{marginTop:8,paddingHorizontal:12,paddingVertical:7,borderRadius:6,backgroundColor:'#1A120Ccc',borderWidth:1,borderColor:'#C9A24A'},
 pillText:{color:'#F6E7C1',fontSize:12,fontFamily:F.caps},
 loading:{position:'absolute',top:'42%',alignSelf:'center',alignItems:'center',gap:10},
 ask:{margin:16,padding:14,gap:8,borderRadius:12,backgroundColor:V.velvet,borderWidth:2,borderColor:'#C9A24A'},
 askTitle:{fontSize:16,fontFamily:F.display,color:V.moon},
 askText:{fontSize:13,fontFamily:F.body,color:V.chrome},
 input:{borderWidth:1.5,borderColor:'#CDBB95',borderRadius:8,paddingHorizontal:12,paddingVertical:8,fontSize:15,fontFamily:F.body,color:V.moon,backgroundColor:V.plush},
});
