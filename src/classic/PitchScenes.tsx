import {useCallback,useMemo,useState} from 'react';
import {Platform,Pressable,StyleSheet,View} from 'react-native';
import Text from '../CampaignText';
import {GameButton,GameDialog} from '../GameUI';
import {InsetView} from '../SafeInsets';
import LocationScene from '../LocationScene';
import {defaultAppearance} from '../character.mjs';
import type {Appearance} from '../character-types';
import {generateRandomCharacter} from '../random-character.mjs';
import * as Star from '../../strategy/classic-star.js';
import * as Pitch from '../../strategy/classic-pitch.js';
import {sceneFor} from './star-scenes';
import {celebLook,DealBox} from './CityScreens';
import type {P} from './ui';
import {PhoneCall} from './PhoneCall';
import {F} from './vice/theme';

// The offers that came in at Next Week, played one after another as someone at the place asking you in person.
// Pitches in the same room share one scene: the background stays and only the person talking changes.
// One that came from far away (offer.medium 'call') arrives by messenger with a sealed letter instead (PhoneCall).
const ST:any=Star;
function seededRandom(text:string){let v=0;for(const ch of text)v=(v*31+ch.charCodeAt(0))%2147483647;v=v||7;return ()=>(v=v*16807%2147483647)/2147483647;}
type Pitched={offer:any;who:any;look:Appearance;beats:string[];deal:{head:string;title:string;small:string;when?:string};location:any;seated:boolean;call:boolean;
 /** A follow-up on something you already said yes to: its kind, and the warm replies you can give. */nudge?:{kind:string;replies:string[]}};

export function PitchScenes({game,act,calls,name,appearance,onDone}:{game:any;act:P['act'];calls:any[];name:string;appearance?:Appearance;onDone:()=>void}){
 const look=appearance||defaultAppearance,home=ST.homeOf(game).id;
 // Fixed when the scenes open, so passing on one doesn't reshuffle the rest.
 // Each pitch knows the one before it, so the same person back to back doesn't introduce themselves twice.
 const list=useMemo<Pitched[]>(()=>{let prev:any=null;return (Pitch.pitchOrder(calls) as any[]).map(c=>{
  const offer=game.star.offers.find((o:any)=>o.key===c.key);if(!offer)return null;
  const before=prev;prev=offer;
  const who=Pitch.pitchCaller(offer),celeb=who.id?ST.celebrity(who.id):null;
  const face=celeb?.look&&Object.keys(celeb.look).length?celebLook(celeb.look):generateRandomCharacter(seededRandom(`${offer.id}:${offer.key}`)) as Appearance;
  const sc=sceneFor(offer.place,'deal',home,offer.id,game.star?.city);
  // A follow-up: what they said when it came in this week, and the deal as a reminder of what it is.
  const n=c.nudge?(offer.nudges||[]).find((x:any)=>x.kind===c.nudge):null,f=n?(n.lines?n:ST.followupLines(game,offer,c.nudge)):null;
  const deal={...ST.offerDeal(offer),small:'',when:ST.offerWhen(game,offer)};
  return {offer,who,look:face,beats:f?[f.lines.join(' ')]:Pitch.pitchBeats(game,offer,before),deal:f?{...deal,head:'On your schedule'}:deal,location:sc.location,seated:sc.seated,call:offer.medium==='call',nudge:f?{kind:c.nudge,replies:f.replies}:undefined};
 }).filter(Boolean) as Pitched[];},[]);// eslint-disable-line react-hooks/exhaustive-deps
 const [at,setAt]=useState(0),[beat,setBeat]=useState(0),[ready,setReady]=useState(false),[side,setSide]=useState(.75);
 const loaded=useCallback((v:boolean)=>setReady(v),[]);
 const p=list[at];
 if(!p){if(list.length===0)setTimeout(onDone,0);return <View style={{flex:1,backgroundColor:'#21182e'}}/>;}
 const lastBeat=beat>=p.beats.length-1;
 // A follow-up has no Yes / No and no way out: one warm reply, and they answer either way.
 const nudgeReplies=(q:Pitched)=>q.nudge?q.nudge.replies.slice(0,1).map(r=>({id:'warm',label:r,onPress:()=>{act(g=>ST.answerFollowup(g,q.offer.key,q.nudge!.kind,r));next();}})):undefined;
 const next=()=>{if(at>=list.length-1){onDone();return;}const moving=list[at+1].location!==p.location||list[at+1].call||p.call;if(moving)setReady(false);setAt(at+1);setBeat(0);};
 if(p.call){
  // By messenger: they're in the room the offer is at, you're at home. Sending it away leaves it on your list, like Later.
  const you=sceneFor('home','deal',home,undefined,game.star?.city);
  return <PhoneCall key={p.offer.key} caller={{name:p.who.name,role:p.who.star?undefined:ST.place(p.offer.place)?.name,look:p.look,room:p.location,seated:false}} you={{name,look,room:you.location,seated:false}}
   tier={p.who.grade} beats={p.beats} deal={p.deal} count={list.length>1?`${at+1} of ${list.length}`:undefined}
   onYes={()=>{act(g=>ST.book(g,p.offer.key));next();}} onNo={()=>{act(g=>ST.pass(g,p.offer.key));next();}} onDecline={()=>{if(p.nudge)act(g=>ST.answerFollowup(g,p.offer.key,p.nudge!.kind,null));next();}} onLater={onDone}
   replies={nudgeReplies(p)}/>;
 }
 const advance=()=>{if(!lastBeat){setBeat(beat+1);return;}next();};
 const scripted={npc:p.look,remote:false,focus:'jordan' as const,focusTarget:'maya' as const,speaker:'npc' as const,target:'player' as const,seated:p.seated,talking:ready,musicMode:0,action:5,sequence:at*10+beat,keepScene:true,onReady:loaded,onSpeakerPosition:setSide};
 return <View style={{flex:1,backgroundColor:'#1A120C'}}>
  <LocationScene key={p.location} initialLocation={p.location} storyMode sceneActions={<></>} cameraZoom={1.3} onBack={onDone} player={{name,appearance:look}} scripted={scripted}/>
  <InsetView edges={['top']} pointerEvents="box-none" style={st.top}>
   <View style={st.pill}><Text style={st.pillText}>⚑ {list.length>1?`${at+1} of ${list.length} · `:''}{ST.place(p.offer.place)?.name}</Text></View>
   <Pressable accessibilityRole="button" onPress={onDone} style={({pressed})=>[st.pill,{opacity:pressed?.8:1}]}><Text style={st.pillText}>Later ›</Text></Pressable>
  </InsetView>
  {!ready?<View style={st.loading}><Text style={{color:'#F6E7C1',fontFamily:F.caps}}>{p.who.name} wants a word…</Text><GameButton compact label="Skip" onPress={()=>setReady(true)}/></View>:null}
  {ready?<InsetView edges={['bottom']} pointerEvents="box-none" style={{position:'absolute',left:0,right:0,bottom:0}}>
   {lastBeat?<DealBox deal={p.deal}/>:null}
   <GameDialog side={side} speaker={p.who.name} character={{celebrityTier:p.who.grade}} message={p.beats[beat]} label="Continue" onContinue={advance}
    options={lastBeat?nudgeReplies(p)||[{id:'yes',label:"Yes, I'm in",onPress:()=>{act(g=>ST.book(g,p.offer.key));advance();}},{id:'no',label:'No thanks',onPress:()=>{act(g=>ST.pass(g,p.offer.key));advance();}}]:undefined}/>
  </InsetView>:null}
 </View>;
}

const st=StyleSheet.create({
 top:{position:'absolute',top:0,left:0,right:0,flexDirection:'row',justifyContent:'space-between',paddingHorizontal:12,paddingTop:10},
 pill:{marginTop:8,paddingHorizontal:12,paddingVertical:7,borderRadius:6,backgroundColor:'#1A120Ccc',borderWidth:1,borderColor:'#C9A24A'},
 pillText:{color:'#F6E7C1',fontSize:12,fontFamily:F.caps},
 loading:{position:'absolute',top:'42%',alignSelf:'center',alignItems:'center',gap:10,...(Platform.OS==='web'?{}:{})},
});
