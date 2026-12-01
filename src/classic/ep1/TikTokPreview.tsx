import {useState} from 'react';
import {View} from 'react-native';
import * as C from '../../../strategy/classic.js';
import {generateRandomCharacter} from '../../random-character.mjs';
import {PlayerFaceProvider} from './kit';
import {TikTokApp} from './TikTokApp';

// Development only (web): the TikTok app on a made-up save with a few posts, to check the illustrated covers.
// Open the web build with ?tiktoks=app.
const seeded=(seed:number)=>()=>((seed=Math.imul(seed^seed>>>15,2246822507)+1|0)>>>0)/4294967296;
const LOOK=generateRandomCharacter(seeded(7)) as any;
function sample(){
 const s:any=(C as any).createClassicGame({name:'Nova',seed:42});
 s.tiktok.profile={username:'@nova',displayName:'Nova',following:50,bio:'new music friday',profileImage:''};
 s.tiktok.followers=240000;
 const camps=['Organic Post','UGC Campaign','Spark Ads','Branded Effects','Branded Hashtag Challenge','Trending Boost','Organic Post','Influencer Boost','Organic Post'];
 s.tiktok.posts=camps.map((c,i)=>({id:`tt-demo${i}`,packageId:`demo${i%3}`,packageName:['Midnight Drive','Gold Rush','Neon Hearts'][i%3],views:2e5*(i+1),likes:3e4*(i+1),shares:900*(i+1),sounds:40,campaign:c,viral:i===2,week:s.week-i}));
 try{(C as any).createTrack(s,'Paper Planes');s.energy.current=s.energy.max;s.player.money=1e6;}catch(e){console.warn(e);}
 return s;
}
export default function TikTokPreview(){
 const [game,setGame]=useState(sample);
 const act=(fn:(g:any)=>any)=>{const g=JSON.parse(JSON.stringify(game));try{const r=fn(g);setGame(g);return r;}catch(e){console.warn(e);return null;}};
 return <PlayerFaceProvider name="Nova" appearance={LOOK}><View style={{flex:1}}><TikTokApp game={game} act={act as any} go={()=>{}} back={()=>{}} setToast={()=>{}}/></View></PlayerFaceProvider>;
}
