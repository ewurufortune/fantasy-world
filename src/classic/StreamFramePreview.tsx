import {useMemo,useState} from 'react';
import {View} from 'react-native';
import {generateRandomCharacter} from '../random-character.mjs';
import {PoseRenderer} from '../PortraitCache';
import {PlayerFaceProvider} from './ep1/kit';
import {C} from './ui';
import * as Star from '../../strategy/classic-star.js';
import * as Stream from '../../strategy/classic-stream.js';
import {pinAngle} from './frames/stream-plans';
import {pinOffcam} from './frames/offcam-plans';
import {CASTING} from './deed-cinema/casting.mjs';

// Development on the web only (App.tsx ?streamframe=…): a Streamer Life place action played the way it went out.
//  ?streamframe=gym.train                     whichever way it comes out this time
//  &angle=live|clip|local|story|vlog|x|news|pap|plain   pins how it plays
//  &angle=texts|close|plain                   an off-camera action: the group chat, a Close Friends story, or plainly
//  &followers=2000000                         your follower count (who posts it follows it)
//  &xp=50000                                  every stat's XP (a bigger grade: more people stop to watch)
//  &after=frost.offcam-tank                   an off-camera action done first (its boost lands on this stream)
const ST:any=Star,SR:any=Stream;
const seeded=(seed:number)=>()=>((seed=Math.imul(seed^seed>>>15,2246822507)+1|0)>>>0)/4294967296;
const LOOK=generateRandomCharacter(seeded(7)) as any;
function sample(id:string,followers:number){
 const s=(C as any).createClassicGame({name:'Nova',seed:5});ST.ensureStar(s);SR.ensureStream(s);
 s.stream.followers.twitch=followers;s.player.money=1e6;
 const m=ST.move(id);if(m?.city)s.star.city=m.city;
 s.playerIdentity={profile:{name:'Nova'},appearance:{...LOOK}};s.energy={...(s.energy||{}),current:100,max:100};
 const xp=typeof location!=='undefined'?new URLSearchParams(location.search).get('xp'):null;
 if(xp)for(const k of ST.STAT_IDS)s.star.xp[k]=+xp;
 // A deed done with a friend or your partner needs one: bring the one its scene casts (Sansa to the Winterfell feast).
 if(m?.needs){const c:any=(CASTING as any)[id],who=c?.alt||c?.who||'vc_sansa',name=String(ST.celebrity?.(who)?.name??'Sansa Stark');
  s.star.circle[who]={name,grade:'B',bond:100,tie:m.needs==='partner'?'dating':'friends'};
  if(m.needs==='partner'){s.star.partner=who;s.star.partners=[who];}}
 let result:any;
 // &after=<off-camera action>: do that first, so this stream carries what you came back with.
 const after=typeof location!=='undefined'?new URLSearchParams(location.search).get('after'):null;
 if(after)try{const a=ST.move(after);ST.doMove(s,after,a.place);}catch(e){console.warn(e);}
 // If the deed still can't be done here, play its scene without any result card. Bannermen are gone from the game
 // (classic-stream.js BANNERMEN), so a preview never invents a crowd-and-tales card the real game can't show.
 try{result=ST.doMove(s,id,m.place);}catch(e){console.warn(e);result={kind:'move',id,place:m?.place,kit:m?.kit,seen:m?.seen,title:m?.name};}
 return {s,result};
}
export default function StreamFramePreview({id}:{id:string}){
 const q=typeof location!=='undefined'?new URLSearchParams(location.search):new URLSearchParams();
 const [{s,result}]=useState(()=>{pinAngle((q.get('angle') as any)||null);pinOffcam(q.get('angle'));return sample(id,+(q.get('followers')||'20000'));});
 const [game,setGame]=useState(s);
 const act=(change:(g:any)=>any)=>{const g=JSON.parse(JSON.stringify(game));const r=change(g);setGame(g);return r;};
 const {StarSceneView}=require('./CityScreens');
 const state=useMemo(()=>({result,place:result.place}),[result]);
 return <PlayerFaceProvider name="Nova" appearance={LOOK}><View style={{flex:1}}><StarSceneView game={game} act={act} name="Nova" appearance={LOOK} state={state} onClose={()=>{}}/></View><PoseRenderer/></PlayerFaceProvider>;
}
