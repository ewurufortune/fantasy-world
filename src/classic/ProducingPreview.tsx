import {useState} from 'react';
import {ScrollView,View} from 'react-native';
import {ProducingScreen} from './Producing';
import {C,clone} from './ui';
import * as Producing from '../../strategy/classic-producing.js';

// Development on the web only (App.tsx ?producing=…): the producer screen on a sample save.
//  1        a working producer with artists asking and a few credits
//  new      nobody has heard your work yet
//  session  the first request opened, with its choices
const PR:any=Producing;
function sampleGame(state:string){
 const s=(C as any).createClassicGame({name:'Nova',seed:11});s.player.money=1e6;s.energy.current=s.energy.max;
 PR.refreshBriefs(s,{sure:true});
 if(state!=='new'){
  for(let i=0;i<3;i++){
   const b=PR.ensureProducing(s).briefs[0];if(!b)break;
   const first=Object.keys(PR.APPROACHES[b.kind])[0];
   s.energy.current=s.energy.max;try{PR.produce(s,b.id,'day',first);}catch(e){console.warn(e);}
   for(let w=0;w<2;w++)(C as any).nextWeek(s);
  }
  for(let w=0;w<2;w++)(C as any).nextWeek(s);
  const pr=PR.ensureProducing(s);
  while(pr.briefs.length<3&&PR.refreshBriefs(s,{sure:true}));
  if(pr.credits[1]&&!pr.credits[1].peak)pr.credits[1].peak=38;
  s.energy.current=s.energy.max;
 }
 return s;
}
export default function ProducingPreview({state}:{state:string}){
 const [game,setGame]=useState(()=>sampleGame(state));
 const act=(change:(g:any)=>any)=>{const g=clone(game);try{const r=change(g);setGame(g);return r??true;}catch(e){console.warn(e);return undefined;}};
 return <View style={{flex:1}}><ProducingScreen game={game} act={act as any} go={()=>{}} back={()=>{}} setToast={()=>{}} openFirst={state==='session'}/></View>;
}
