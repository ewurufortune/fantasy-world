import {useState} from 'react';
import {View} from 'react-native';
import {generateRandomCharacter} from '../../random-character.mjs';
import {PoseRenderer} from '../../PortraitCache';
import {PlayerFaceProvider} from '../ep1/kit';
import {C} from '../ui';
import * as Star from '../../../strategy/classic-star.js';
import * as Conquest from '../../../strategy/classic-conquest.js';
import {PlaceScreen} from './screens';

// Development on the web only (App.tsx ?conquest=…): a Realms place with its ruler's card and the Attack button.
//  ?conquest=winterfell        the place screen, as a strong player who could take it
//  ?conquest=winterfell:held   the same place once you hold it (the card offers to sack it)
//  ?conquest=winterfell:new    as a new player (Capture is locked)
//  ?conquest=winterfell:war    already at war with its ruler
const ST:any=Star,Q:any=Conquest;
const seeded=(seed:number)=>()=>((seed=Math.imul(seed^seed>>>15,2246822507)+1|0)>>>0)/4294967296;
const LOOK=generateRandomCharacter(seeded(7)) as any;
function conquestGame(pl:string,mode:string){
 const s=C.createClassicGame({name:'Nova',seed:5});ST.ensureStar(s);
 if(mode!=='new'){s.star.xp.fame=40000;s.star.xp.celebrity=40000;s.star.xp.starQuality=40000;s.player.money=500000;}
 if(mode==='war')Q.ensureConquest(s).war[pl]=s.week;
 if(mode==='held')Q.ensureConquest(s).held[pl]={since:s.week,ruler:Q.REALM_HOLDS[pl]?.ruler.name};
 s.playerIdentity={profile:{name:'Nova'},appearance:{...LOOK}};
 s.energy={...(s.energy||{}),current:100,max:100};
 return s;
}
export default function ConquestPreview({state}:{state:string}){
 const [pl='winterfell',mode='']=state.split(':');
 const [game,setGame]=useState(()=>conquestGame(pl,mode));
 const act=(change:(g:any)=>any)=>{const g=JSON.parse(JSON.stringify(game));const r=change(g);setGame(g);return r;};
 return <PlayerFaceProvider name="Nova" appearance={LOOK}><View style={{flex:1}}>
  <PlaceScreen game={game} act={act as any} setToast={t=>console.log('toast:',t)} pl={pl} run={()=>{}} onClose={()=>{}} onFly={()=>{}} onMake={()=>{}} onGo={()=>{}}/>
 </View><PoseRenderer/></PlayerFaceProvider>;
}
