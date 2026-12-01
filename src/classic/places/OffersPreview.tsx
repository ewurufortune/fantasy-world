import {useState} from 'react';
import {View} from 'react-native';
import {generateRandomCharacter} from '../../random-character.mjs';
import {PoseRenderer} from '../../PortraitCache';
import {PlayerFaceProvider} from '../ep1/kit';
import {C} from '../ui';
import * as Star from '../../../strategy/classic-star.js';
import {PlaceScreen} from './screens';

// Development on the web only (App.tsx ?offers=…): a place's "Waiting for you here" tickets, filled with Streamer
// Life opportunities so their titles and callers can be read in the real card.
//  ?offers=vicecity:worldcenter:2          Miami's Worldcenter with B-tier offers
//  ?offers=sl_london:ld-studio:0:Chunkz    London, D-tier, and one collab brought in person by Chunkz
// The fourth part (optional) is a streamer who walks up with the first offer, so {caller|…} titles name them.
const ST:any=Star;
const IDS=['sl-collab','sl-guest','sl-podcast','sl-brand','sl-celeb-guest','sl-fight','sl-talkshow','sl-meetup','sl-raid-train','sl-creator-group','sl-adread','sl-house-party'];
const seeded=(seed:number)=>()=>((seed=Math.imul(seed^seed>>>15,2246822507)+1|0)>>>0)/4294967296;
const LOOK=generateRandomCharacter(seeded(7)) as any;
function offersGame(city:string,pl:string,tier:number,face:string){
 const s=C.createClassicGame({name:'Nova',seed:5});ST.ensureStar(s);
 if(city!=='vicecity'){ST.flyTo(s,city);ST.ensureStar(s);}
 s.star.offers=[];
 IDS.forEach((id,i)=>{
  const o=ST.opportunity(id);if(!o)return;
  const who=i===0&&face?ST.celebrityNamed(face):null;
  const made=ST.starInternals.makeOffer(s,o,tier,'preview',who?{face:who}:{});
  made.place=pl;made.city=city;made.expires=s.week+3;
  s.star.offers.push(made);
 });
 s.playerIdentity={profile:{name:'Nova'},appearance:{...LOOK}};
 s.energy={...(s.energy||{}),current:100,max:100};
 return s;
}
export default function OffersPreview({state}:{state:string}){
 const [city='vicecity',pl='worldcenter',tier='1',face='']=state.split(':');
 const [game,setGame]=useState(()=>offersGame(city,pl,Number(tier)||0,face));
 const act=(change:(g:any)=>any)=>{const g=JSON.parse(JSON.stringify(game));const r=change(g);setGame(g);return r;};
 return <PlayerFaceProvider name="Nova" appearance={LOOK}><View style={{flex:1}}>
  <PlaceScreen game={game} act={act as any} setToast={t=>console.log('toast:',t)} pl={pl} run={()=>{}} onClose={()=>{}} onFly={()=>{}} onMake={()=>{}} onGo={()=>{}}/>
 </View><PoseRenderer/></PlayerFaceProvider>;
}
