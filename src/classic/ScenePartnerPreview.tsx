import {useState} from 'react';
import {View} from 'react-native';
import {generateRandomCharacter} from '../random-character.mjs';
import type {Appearance} from '../character-types';
import {FramePlayer} from './frames/FramePlayer';
import {framePlan} from './frames/plans';
import {C} from './ui';
import * as Star from '../../strategy/classic-star.js';
import {VICE_MOVES,VICE_OPPORTUNITIES} from '../../strategy/classic-data/vice-city.js';

// Development on the web only (App.tsx ?scene=…): an action scene with the celebrity you're with beside you.
//  drake | collab | date | surprise | yacht | dance | photo | cctv | burner (Vice City)
//  vc:<id> plays any Vice City action (vc.club.bribe-bouncer) or opportunity (vc-con) with its first contact.
const ST:any=Star;
function seeded(text:string){let v=0;for(const ch of text)v=(v*31+ch.charCodeAt(0))%2147483647;v=v||7;return ()=>(v=v*16807%2147483647)/2147483647;}
const who=(name:string)=>{const c=ST.celebrityNamed(name);return {id:c.id,name:c.name};};
const RESULTS:Record<string,()=>any>={
 cctv:()=>({kind:'offer',id:'vc-rival-crew',title:'A rival crew wants a word',place:'corner',gains:{fame:40},cash:8000,cost:0,energy:10,levelUps:{}}),
 burner:()=>({kind:'offer',id:'vc-money-wash',title:'Wash some money at the bank',place:'bank',gains:{fame:30},cash:20000,cost:0,energy:10,levelUps:{}}),
 drake:()=>({kind:'offer',id:'party-invite',title:"An invite to Drake's birthday party",place:'club',who:who('Drake'),gains:{celebrity:40},cash:0,cost:0,energy:10,levelUps:{}}),
 collab:()=>({kind:'offer',id:'collab-offer',title:'Bad Bunny wants you on a remix',place:'studio',who:who('Bad Bunny'),gains:{fame:40},cash:5000,cost:0,energy:10,levelUps:{}}),
 date:()=>({kind:'offer',id:'date-call',title:'Drake slides into your DMs and asks you out',place:'club',who:who('Drake'),gains:{celebrity:30},cash:0,cost:0,energy:10,levelUps:{}}),
 surprise:()=>({kind:'move',id:'arena.surprise-guest',place:'arena',title:'Bring out Pharrell Williams as your surprise guest',with:'Pharrell Williams',withId:who('Pharrell Williams').id,xp:30,stat:'fame',energy:10,levelUps:{}}),
 yacht:()=>({kind:'move',id:'yacht.partner',place:'yacht',title:'Take Dua Lipa out on the water',with:'Dua Lipa',withId:who('Dua Lipa').id,xp:30,stat:'celebrity',energy:10,levelUps:{}}),
 dance:()=>({kind:'move',id:'club.dance-celeb',place:'club',title:'Dance with Drake on the floor',with:'Drake',withId:who('Drake').id,xp:30,stat:'celebrity',energy:10,levelUps:{}}),
 photo:()=>({kind:'move',id:'events.photo-celeb',place:'events',title:'Take photos with Bad Bunny on the carpet',with:'Bad Bunny',withId:who('Bad Bunny').id,xp:30,stat:'celebrity',energy:10,levelUps:{}}),
};
/** A Vice City action or opportunity by id, as the game would hand it to the frame. */
function viceResult(id:string){
 const base={gains:{fame:40},cash:8000,cost:0,energy:10,levelUps:{},xp:30,stat:'fame'};
 const m=(VICE_MOVES as any[]).find(x=>x.id===id);
 if(m){const friend=ST.celebrityNamed('Manny Riviera');return {...base,kind:'move',id,place:m.place,kit:m.kit,title:m.name.replace('{with}',friend.name),with:/\{with\}/.test(m.name)?friend.name:undefined,withId:/\{with\}/.test(m.name)?friend.id:undefined};}
 const o=(VICE_OPPORTUNITIES as any[]).find(x=>x.id===id);
 const c=o?.contacts?.[0]&&ST.celebrityNamed(o.contacts[0]);
 return {...base,kind:'offer',id,kit:o?.kit,title:o?.tiers?.[1]?.name||id,place:o?.place||'corner',who:c?{id:c.id,name:c.name}:null};
}
export default function ScenePartnerPreview({state}:{state:string}){
 const [game]=useState(()=>{const s=(C as any).createClassicGame({name:'Nova',seed:5});ST.ensureStar(s);return s;});
 const [result]=useState(()=>state.startsWith('vc:')?viceResult(state.slice(3)):(RESULTS[state]||RESULTS.drake)());
 const [plan]=useState(()=>framePlan(result,result.place,'starter'));
 const you=generateRandomCharacter(seeded('player-3')) as Appearance;
 if(!plan)return <View/>;
 return <View style={{flex:1}}><FramePlayer game={game} plan={plan} result={result} name="Nova" appearance={you} withName={result.with} onDone={()=>{}}/></View>;
}
