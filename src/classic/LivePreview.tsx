import {useState} from 'react';
import {View} from 'react-native';
import Text from '../CampaignText';
import {C,clone} from './ui';
import * as Stream from '../../strategy/classic-stream.js';
import * as Big from '../../strategy/classic-stream-big.js';
import * as Rivals from '../../strategy/classic-stream-rivals.js';
import * as Deals from '../../strategy/classic-stream-deals.js';
import {StreamHub} from './vice/StreamHub';
import {PlatformApp} from './vice/PlatformApp';
import {V,useViceFonts} from './vice/theme';

// Development on the web only (App.tsx): the Live tab on a sample save.
//  ?live=1      a few weeks in at 40K followers: a Big Stream building hype, a rival, a brand job and a contract
//  ?live=plan   the same save with the Big Stream planner open and nothing booked
//  ?live=heat   in trouble: a controversy and a suspension
//  ?live=calm   the same save with no rival
//  ?live=switched   after taking Kick's offer (the app previews use this save too)
//  ?live=app:twitch|app:youtube|app:kick   that platform's app on the ?live=1 save (&tab=Top streams|Partners|Events)
const SR:any=Stream,BG:any=Big,RV:any=Rivals,DL:any=Deals;
function sampleGame(state:string){
 const s=(C as any).createClassicGame({name:'Sky Morales',seed:7,startDate:'2026-02-02T12:00:00Z'});
 s.player.money=250000;SR.ensureStream(s);s.stream.followers.twitch=40000;s.stream.followers.youtube=9000;
 for(let w=0;w<3;w++){s.energy.current=s.energy.max;(C as any).nextWeek(s);}
 s.energy.current=s.energy.max;
 SR.record(s,{viewers:2400,gained:300,clips:60,tips:300},'Stream your night out at the club');
 if(state!=='plan'){
  BG.planBigStream(s,{format:'subathon',sponsor:'drink',guest:BG.guestOptions(s).find((g:any)=>g.reach)?.id||null});
  s.stream.big.hype=7;
  if(state!=='calm')RV.startRival(s,'callout');
  DL.offerOutcome(s,'sl-brand',1);
  DL.offerOutcome(s,'sl-contract',1);
 }
 // After taking Kick's 25K offer: most of your Twitch audience came with you, the rest stayed behind.
 if(state==='switched'||state==='app:kick'||state==='app:twitch'){const t=SR.SWITCH_TIERS[1];s.stream.switchOffer={tier:1,from:'kick',...t,who:t.kick.who,role:t.kick.role,pitch:t.kick.pitch,week:s.week,until:s.week+1};s.stream.contract=null;SR.answerSwitch(s,'accept');}
 if(state==='calm'){s.stream.rival=null;s.stream.rivalCool=s.week+10;}
 if(state==='heat'){s.stream.heat=2;s.stream.banUntil=s.week;}
 return s;
}
export default function LivePreview({state}:{state:string}){
 useViceFonts();
 const [game,setGame]=useState(()=>sampleGame(state));
 const [toast,setToast]=useState('');
 const [route,setRoute]=useState<string|null>(state.startsWith('app:')?state.slice(4):null);
 const act=(change:(g:any)=>any)=>{const g=clone(game);try{const r=change(g);setGame(g);return r??true;}catch(e:any){setToast(String(e?.message||e));return undefined;}};
 return <View style={{flex:1,backgroundColor:V.midnight}}>
  {route?<PlatformApp game={game} act={act as any} go={()=>{}} back={()=>setRoute(null)} setToast={setToast} id={(route==='ytchannel'?'youtube':route) as any}/>
   :<StreamHub game={game} act={act as any} go={(r:any)=>setRoute(r.name)} back={()=>{}} setToast={setToast}/>}
  {toast?<Text style={{position:'absolute',left:16,right:16,bottom:16,padding:12,borderRadius:12,backgroundColor:'#24252A',color:'#F3F1EC'}}>{toast}</Text>:null}
 </View>;
}
