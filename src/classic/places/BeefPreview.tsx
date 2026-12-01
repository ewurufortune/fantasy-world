import {useState} from 'react';
import {View} from 'react-native';
import {generateRandomCharacter} from '../../random-character.mjs';
import {PoseRenderer} from '../../PortraitCache';
import {PlayerFaceProvider} from '../ep1/kit';
import {C} from '../ui';
import * as Star from '../../../strategy/classic-star.js';
import * as Drama from '../../../strategy/classic-drama.js';
import {PlaceScreen} from './screens';
import {BeefSheet,beefs} from './beef';
import {themeFor} from './theme';

// Development on the web only (App.tsx ?beef=…): the beef strip and its sheet, while feuding with a celebrity.
//  ?beef=backlot          the place screen with the strip near the top
//  ?beef=sheet:backlot    the sheet the strip opens
//  ?beef=scene:<clap id>  the scene a hit-back plays (backlot.radio, backlot.talk-show…)
const ST:any=Star,D:any=Drama;
const seeded=(seed:number)=>()=>((seed=Math.imul(seed^seed>>>15,2246822507)+1|0)>>>0)/4294967296;
const LOOK=generateRandomCharacter(seeded(7)) as any;
function feudGame(){
 const s=C.createClassicGame({name:'Nova',seed:5});ST.ensureStar(s);
 const c=ST.celebrityNamed('Drake')||ST.celebrityNamed('Bad Bunny');
 D.startFeud(s,{id:c.id,name:c.name});
 const f=s.star.drama.feuds[0];f.pending={move:'diss-track',until:s.week+1};f.score=-12;
 s.playerIdentity={profile:{name:'Nova'},appearance:{...LOOK}};// the glam room at ?beef=home edits this look
 s.star.drama.notices=[];s.energy={...(s.energy||{}),current:100,max:100};
 return s;
}
export default function BeefPreview({state}:{state:string}){
 const [mode,arg]=state.includes(':')?state.split(':'):['place',state];
 const [game,setGame]=useState(feudGame);
 const act=(change:(g:any)=>any)=>{const g=JSON.parse(JSON.stringify(game));const r=change(g);setGame(g);return r;};
 let body;
 if(mode==='scene'){
  const {StarSceneView}=require('../CityScreens');
  const c=D.clapback(arg),f=game.star.drama.feuds[0];
  const result={kind:'clapback',id:c.id,place:c.place,title:c.name,landed:true,energy:10,who:f.name,score:20};
  body=<StarSceneView game={game} act={act} name="Nova" appearance={LOOK} state={{result,place:c.place}} onClose={()=>{}}/>;
 } else if(mode==='sheet'){
  body=<BeefSheet visible theme={themeFor(ST.place(arg))} game={game} feuds={beefs(game)} pl={arg} onClose={()=>{}} onHit={()=>{}} onRally={()=>{}}/>;
 } else {
  body=<PlaceScreen game={game} act={act as any} setToast={t=>console.log('toast:',t)} pl={arg} run={()=>{}} onClose={()=>{}} onFly={()=>{}} onMake={()=>{}} onGo={()=>{}}/>;
 }
 return <PlayerFaceProvider name="Nova" appearance={LOOK}><View style={{flex:1}}>{body}</View><PoseRenderer/></PlayerFaceProvider>;
}
