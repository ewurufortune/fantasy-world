import {useState} from 'react';
import {View} from 'react-native';
import {generateRandomCharacter} from '../../random-character.mjs';
import type {Appearance} from '../../character-types';
import {PlayerFaceProvider} from './kit';
import {C,clone} from '../ui';
import * as Star from '../../../strategy/classic-star.js';
import * as Apps from '../../../strategy/classic-apps.js';
import {InstagramApp,InstagramPost,InstagramProfile,openInstagramOn} from './InstagramApp';
import {OfferDMs} from './OfferDMs';

// Development on the web only (App.tsx ?instagram=…): the Instagram app on a real Classic save a few weeks in.
//  home | reels | messages | search | profile   that tab;  npc  another artist's profile;  post  a post page;  thread  a DM
const ST:any=Star,AP:any=Apps;
function seeded(text:string){let v=0;for(const ch of text)v=(v*31+ch.charCodeAt(0))%2147483647;v=v||7;return ()=>(v=v*16807%2147483647)/2147483647;}
function sampleGame(){
 const s=(C as any).createClassicGame({name:'Nova',seed:5});s.player.money=1e8;ST.ensureStar(s);
 const moves=ST.STAR.moves;
 for(let w=0;w<8;w++){s.energy.current=999;for(let i=0;i<6;i++){const m=moves[(w*7+i*13)%moves.length];try{ST.doMove(s,m.id,m.place);}catch{}}
  if(w%2===0){try{AP.createPost(s,'');}catch{}}(C as any).nextWeek(s);}
 s.energy.current=80;
 s.star.offers.filter((o:any)=>!o.booked&&!o.story&&!o.inPerson).forEach((o:any,i:number)=>{o.medium='instagram';if(i>0)o.dmRead=true;});
 return s;
}
export default function InstagramPreview({state}:{state:string}){
 const [game,setGame]=useState(sampleGame);
 const act=(change:(g:any)=>any)=>{const g=clone(game);try{const r=change(g);setGame(g);return r??true;}catch(e){console.warn(e);return undefined;}};
 const p={game,act,go:()=>{},back:()=>{},setToast:()=>{}} as any;
 const you=generateRandomCharacter(seeded('player-3')) as Appearance;
 const npcPost=AP.instagramFeed(game).find((x:any)=>!x.isPlayerPackage);
 const first=ST.dmThreads(game,'instagram')[0];
 if(['home','reels','messages','search','profile'].includes(state))openInstagramOn(state as any);
 return <PlayerFaceProvider name="Nova" appearance={you}><View style={{flex:1,backgroundColor:'#0C1014'}}>
  {state==='npc'&&npcPost?<InstagramProfile {...p} id={String(npcPost.collaborators[0].id)}/>
  :state==='post'&&npcPost?<InstagramPost {...p} id={npcPost.id}/>
  :state==='thread'&&first?<OfferDMs {...p} id={`instagram:${first.key}`}/>
  :<InstagramApp {...p}/>}
 </View></PlayerFaceProvider>;
}
