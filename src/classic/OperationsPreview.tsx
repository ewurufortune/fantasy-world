import {useEffect,useState} from 'react';
import {View} from 'react-native';
import {OperationBooking} from './OperationBooking';
import {C,clone} from './ui';
import * as Ops from '../../strategy/classic-operations.js';
import * as Star from '../../strategy/classic-star.js';
import * as Cal from '../../strategy/classic-calendar.js';
import MorningInvoice from './vice/MorningInvoice';
import StreetStanding from './vice/StreetStanding';
import {saveClassic} from './classic-store';
import {useViceFonts} from './vice/theme';

// Development on the web only (App.tsx):
//  ?operations=1      the operations screen with a few operations on the go and some finished
//  ?operations=new    nothing running yet
//  ?operations=invoice  the morning-after invoice from a week that paid
//  ?operations=standing where your operations stand against the city after a few weeks running
//  ?vice=1            the whole Classic shell (header, tabs, map, Ops tab) on the same sample save, in save slot 5
//  ?vice=1&city=<id>  the same, starting in that city (e.g. sl_saopaulo)
//  &setup=night       two fan meetups booked for the same night (energy is the only limit: you can do both)
const O:any=Ops;
/** A few weeks in: a serious car outfit climbing, a club door, a small gambling house sinking and another setting up. */
function standingGame(){
 const s=(C as any).createClassicGame({name:'Rico Vale',seed:9});s.star.xp.celebrity=1500;s.star.xp.fame=1500;s.player.money=5e6;
 const week=()=>{s.energy.current=s.energy.max;(C as any).nextWeek(s);};
 const run=(d:any)=>{s.energy.current=s.energy.max;try{const o=O.startOperation(s,d);o.odds=100;return o;}catch(e){console.warn(e);}};
 run({name:'Velvet Rope',kind:'gambling',scale:'corner'});
 run({name:'Marina Run',kind:'cars',scale:'serious',wheelsId:'tito-reyes'});
 week();week();
 const club=run({name:'Neon Tide',kind:'club',scale:'serious',muscleId:'big-junior'});
 week();week();
 run({name:'Ocean Avenue',kind:'gambling',scale:'serious'});
 s.energy.current=s.energy.max;if(club)O.pushOperation(s,club.id);// pushed into this week: watch it climb
 s.energy.current=s.energy.max;return s;
}
export function sampleGame(state:string){
 if(state==='standing')return standingGame();
 const s=(C as any).createClassicGame({name:'Rico Vale',seed:11});s.player.money=48200;s.energy.current=s.energy.max;
 if(state!=='new'){
  s.star.xp.celebrity=1500;s.star.xp.fame=1500;s.player.money=5e5;
  const run=(d:any)=>{s.energy.current=s.energy.max;try{return O.startOperation(s,d);}catch(e){console.warn(e);}};
  const a=run({name:'Marina Run',kind:'cars',scale:'corner',wheelsId:'tito-reyes'});if(a)a.odds=100;
  const b=run({name:'River Night',kind:'heist',scale:'corner',fixerId:'rosie-bell'});if(b)b.odds=0;
  for(let w=0;w<3;w++)(C as any).nextWeek(s);
  run({name:'Velvet Rope',kind:'gambling',scale:'corner'});
  s.energy.current=80;s.player.money=48200;
 }
 return s;
}
export default function OperationsPreview({state}:{state:string}){
 useViceFonts();
 const [game,setGame]=useState(()=>sampleGame(state));
 const [report]=useState(()=>{if(state!=='invoice')return null;const g=clone(game);const r=(C as any).nextWeek(g);return {r,g};});
 const act=(change:(g:any)=>any)=>{const g=clone(game);try{const r=change(g);setGame(g);return r??true;}catch(e){console.warn(e);return undefined;}};
 const [standing]=useState(()=>{if(state!=='standing')return null;const g=clone(game);const v=(C as any).nextWeek(g).standing;return {v,g};});
 const [standingGame,setStandingGame]=useState<any>(()=>standing?.g);
 if(standing)return <View style={{flex:1}}><StreetStanding view={standing.v} week={standing.v.week} game={standingGame} onPush={id=>{const g=clone(standingGame);try{O.pushOperation(g,id);setStandingGame(g);return true;}catch(e){console.warn(e);return false;}}} onDone={()=>{}} onLedger={()=>{}}/></View>;
 if(report)return <View style={{flex:1}}><MorningInvoice report={report.r} game={report.g} onBank={()=>{}} onGrow={()=>{}}/></View>;
 return <View style={{flex:1,backgroundColor:'#101113'}}><OperationBooking game={game} act={act as any} go={()=>{}} back={()=>{}} setToast={()=>{}}/></View>;
}
function previewSetup(s:any,setup:string|null){
 if(!setup)return;
 const S:any=Star,Ca:any=Cal;S.ensureStar(s);s.energy.current=s.energy.max;
 const has=(k:string)=>setup.split(',').includes(k);
 // ?setup=tourney (entered, 3 weeks out) · tourney-day (the day is next week, set to win) · tourney-done (in the Telling window)
 if(has('tourney')||has('tourney-day')||has('tourney-done')){
  const team={squire:'vc_podrick',master:'vc_brienne',armourer:'vc_hal',herald:'vc_dandelion'};
  s.feats={plan:{kind:'tourney',key:`tourney-preview-${s.week}`,name:'The Maidenday Tourney',patron:'stark',team,week:s.week+(has('tourney')?3:1),entered:s.week,readiness:has('tourney')?50:240,drills:4,did:{'vc.events.tilt':1},fee:100,force:has('tourney')?undefined:'champion'},done:[],choice:null};
  if(has('tourney-done')){C.nextWeek(s);s.feats.choice=null;C.nextWeek(s);}
 }
 // ?setup=pilgrim (set out in 2 weeks) · pilgrim-road (the first stop is next week) · pilgrim-done (home, in the Telling window)
 if(has('pilgrim')||has('pilgrim-road')||has('pilgrim-done')){
  const team={guide:'vc_aragorn',provisioner:'vc_samwise',chronicler:'vc_bilbo'};
  s.feats={plan:{kind:'pilgrimage',key:`pilgrimage-preview-${s.week}`,name:'The Road of Shrines',patron:'rivendell',team,week:s.week+(has('pilgrim')?2:1),entered:s.week,readiness:has('pilgrim')?20:150,drills:2,did:{},fee:60,
   stops:['heart-tree','narsil','white-tree'],at:0,visits:[]},done:[],choice:null,shrines:[]};
  if(has('pilgrim-done')){for(let i=0;i<3;i++){C.nextWeek(s);s.feats.choice=null;}C.nextWeek(s);}
 }
 // ?setup=feast (invitations out, 3 weeks to go) · feast-night (the feast is next week, everyone comes) · feast-done (after it)
 if(has('feast')||has('feast-night')||has('feast-done')){
  const team={cook:'vc_hot-pie',steward:'vc_varys',minstrel:'vc_dandelion'};
  s.feats={plan:{kind:'feast',key:`feast-preview-${s.week}`,name:'The Feast in the Great Hall of Winterfell',patron:null,team,week:s.week+(has('feast')?3:1),entered:s.week,readiness:has('feast')?20:180,drills:2,did:{},fee:150,
   hall:'great-hall',guests:['vc_sansa','vc_tyrion','vc_arya','vc_brienne','vc_samwell','vc_davos'],honour:'vc_sansa',force:has('feast')?undefined:'all'},done:[],choice:null,shrines:[]};
  if(has('feast-done')){C.nextWeek(s);s.feats.choice=null;C.nextWeek(s);}
 }
 if(has('night'))for(let i=0;i<2;i++){const id='sl-meetup',o={key:s.star.nextOffer++,id,tier:i,from:'preview',place:S.opportunity(id).place,expires:s.week+1,booked:true};Ca.dateOffer(o,s.week,5);s.star.offers.push(o);}
}
/** Seeds save slot 5 with the sample, then hands over to the real Classic screen. */
export function ViceShellPreview({render}:{render:()=>any}){
 const [ready,setReady]=useState(false);
 useEffect(()=>{const s=sampleGame('1');const q=new URLSearchParams(typeof location!=='undefined'?location.search:'');const city=q.get('city');if(city){s.star.city=city;}previewSetup(s,q.get('setup'));void saveClassic(4,s).then(()=>setReady(true));},[]);
 return ready?render():null;
}
