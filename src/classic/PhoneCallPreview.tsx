import {useState} from 'react';
import {View} from 'react-native';
import {generateRandomCharacter} from '../random-character.mjs';
import type {Appearance} from '../character-types';
import {PhoneCall} from './PhoneCall';
import {PitchScenes} from './PitchScenes';
import {OfferDMs} from './ep1/OfferDMs';
import {DmBanner,dmBannerFor} from './DmBanner';
import {PlayerFaceProvider} from './ep1/kit';
import {C,clone} from './ui';
import * as Star from '../../strategy/classic-star.js';

// Development on the web only (App.tsx ?phonecall=…): the new ways an offer reaches you, with a real Classic save.
//  ring | talk | deal          the phone-call split screen with sample people
//  pitch                       Next Week's calls, the first one forced to come by phone
//  dms-instagram | dms-tiktok  the DM inbox; thread-instagram | thread-tiktok opens the first thread; banner
const ST:any=Star;
function seeded(text:string){let v=0;for(const ch of text)v=(v*31+ch.charCodeAt(0))%2147483647;v=v||7;return ()=>(v=v*16807%2147483647)/2147483647;}
function sampleGame(){
 const s=(C as any).createClassicGame({name:'Nova',seed:5});s.player.money=1e8;ST.ensureStar(s);
 s.instagram={username:'nova.official',name:'Nova'};s.tiktok.profile={username:'@nova'};
 const moves=ST.STAR.moves;
 for(let w=0;w<10&&s.star.offers.length<6;w++){s.energy.current=999;for(let i=0;i<6;i++){const m=moves[(w*7+i*13)%moves.length];try{ST.doMove(s,m.id,m.place);}catch{}}(C as any).nextWeek(s);}
 return s;
}
export default function PhoneCallPreview({state}:{state:string}){
 const [game,setGame]=useState(()=>{
  const s=sampleGame(),open=s.star.offers.filter((o:any)=>!o.booked&&!o.story&&(state==='pitch'||!o.inPerson));
  // Spread the waiting offers over the mediums so every screen has something in it.
  open.forEach((o:any,i:number)=>{o.medium=state==='pitch'?(i===0?'call':'scene'):['instagram','tiktok','instagram','tiktok','call','scene'][i%6];});
  // Follow-ups: say yes to one offer per medium three weeks ahead, then let the weeks pass until they check in.
  if(state.startsWith('followup')){
   const want=state==='followup-call'?'call':'instagram';
   const o=open.find((x:any)=>x.medium===want)||open[0];o.medium=want;o.dmRead=true;o.on=s.week+3;o.day=5;o.expires=s.week+4;
   if(want==='instagram')o.said=ST.callLines(s,o);
   ST.book(s,o.key);
   for(let w=0;w<(state==='followup-call-soon'?3:1);w++)(C as any).nextWeek(s);
   if(want==='instagram'){const n=o&&s.star.offers.find((x:any)=>x.key===o.key);if(n?.nudges?.[0])n.nudges[0].replied=null;}
   (s as any).__followKey=o.key;
  }
  return s;
 });
 const act=(change:(g:any)=>any)=>{const g=clone(game);try{const r=change(g);setGame(g);return r??true;}catch(e){console.warn(e);return undefined;}};
 const go=()=>{},back=()=>{};
 const caller=generateRandomCharacter(seeded('label-exec-7')) as Appearance,you=generateRandomCharacter(seeded('player-3')) as Appearance;
 if(state==='ring'||state==='talk'||state==='deal'){
  const beats=["Word's been going round our floor all week. Two of my interns played your single in the elevator, and now the whole building's humming it.","So here's what I've got for you: a meeting upstairs with the label. It's at Universal Records, this week only. Are you in?"];
  return <View style={{flex:1}}>
   <PhoneCall start={{answered:state!=='ring',beat:state==='deal'?1:0}} caller={{name:'Label A&R',role:'Universal Records',look:caller,room:'office'}} you={{name:'You',look:you,room:'bedroom'}} tier="B" beats={beats}
    deal={{head:'B tier · National · 🎤 Music',title:'A meeting with Universal Records',small:'a term sheet to sign or turn down',when:'Fri, 3rd week of March'}}
    onYes={()=>{}} onNo={()=>{}} onDecline={()=>{}} onLater={()=>{}}/>
  </View>;
 }
 const p={game,act,go,back,setToast:()=>{}} as any;
 const dmApp=state.endsWith('tiktok')?'tiktok':'instagram';
 const first=(ST.dmOffers(game,dmApp) as any[])[0];
 return <PlayerFaceProvider name="Nova" appearance={you}><View style={{flex:1,backgroundColor:'#fff'}}>
  {state.startsWith('followup-call')?<PitchScenes game={game} act={act} calls={(game.star.offers.filter((o:any)=>o.key===game.__followKey&&o.nudges?.length)).map((o:any)=>({...ST.offerInfo(game,o),nudge:o.nudges[o.nudges.length-1].kind}))} name="Nova" appearance={you} onDone={()=>{}}/>
  :state==='followup-dm'?<OfferDMs {...p} id={`instagram:${game.__followKey}`}/>
  :state==='pitch'?<PitchScenes game={game} act={act} calls={game.star.offers.filter((o:any)=>!o.booked&&!o.story).slice(0,3).map((o:any)=>ST.offerInfo(game,o))} name="Nova" appearance={you} onDone={()=>{}}/>
  :state==='banner'?<View style={{flex:1,backgroundColor:'#d6c4ed'}}><DmBanner banner={dmBannerFor(game.star.offers.map((o:any)=>ST.offerInfo(game,o)))} onOpen={()=>{}} onClose={()=>{}}/></View>
  :<OfferDMs {...p} id={state.startsWith('thread')&&first?`${dmApp}:${first.key}`:dmApp}/>}
 </View></PlayerFaceProvider>;
}
