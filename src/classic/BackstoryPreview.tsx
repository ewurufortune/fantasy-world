import {useState} from 'react';
import {View} from 'react-native';
import {OriginPicker} from './ClassicOrigin';
import {MessagesSheet} from './ep1/MessagesApp';
import * as C from '../../strategy/classic.js';
import * as S from '../../strategy/classic-star.js';
import * as PT from '../../strategy/classic-paths.js';
import * as M from '../../strategy/classic-messages.js';
import {HOME_SCENES} from '../../strategy/classic-data/hometown.js';

// Development on the web: ?backstory=picker:famous-parent shows the backstory step on that backstory;
// ?backstory=messages:the-block shows a Messages app full of texts from that backstory's people, and
// ?backstory=thread:the-block:ma opens one of their conversations.
export default function BackstoryPreview({state}:{state:string}){
 const [kind,origin='the-block',role]=state.split(':');
 const [game,setGame]=useState(()=>{
  const s:any=(C as any).createClassicGame({name:'Nova Reyes',seed:21,startDate:'2026-01-05T12:00:00Z'});s.player.money=250000;(S as any).ensureStar(s);
  if(kind!=='picker'){
   (PT as any).applyOrigin(s,origin,22);(C as any).nextWeek(s);
   for(const sc of (HOME_SCENES as any[]).filter(x=>x.origin===origin&&!x.on.includes('start')).slice(0,14)){s.week+=1;s.date=new Date(new Date(s.date).getTime()+7*86400000).toISOString();(M as any).sendHome(s,sc.id,{during:true});}
  }
  return s;
 });
 const act=(fn:(g:any)=>any)=>{fn(game);setGame({...game});return true;};
 if(kind==='picker')return <OriginPicker name="Nova Reyes" initial={origin} onBack={()=>{}} onChoose={()=>{}} onPremium={()=>{}}/>;
 const start=role?(M as any).threads(game).find((t:any)=>t.key===`home:${role}`)?.id:null;
 return <View style={{flex:1,backgroundColor:'#222'}}><MessagesSheet game={game} act={act as any} visible start={start} onClose={()=>{}}/></View>;
}
