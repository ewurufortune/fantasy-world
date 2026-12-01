import {useState} from 'react';
import {View} from 'react-native';
import {C,clone} from './ui';
import * as Stream from '../../strategy/classic-stream.js';
import * as Star from '../../strategy/classic-star.js';
import {StarSceneView} from './CityScreens';
import {useViceFonts} from './vice/theme';
import {generateRandomCharacter} from '../random-character.mjs';

// Development on the web only (App.tsx): a real place action whose stream gets an awkward moment
// (strategy/stream-moments.js), played through the real scene.
//  ?moment=mom-walks-in&move=vc.home.game-night   the moment to force, and the action (default: walk Bayfront Park)
//  &followers=40000                                how big you are (default 6,000)
const SR:any=Stream,ST:any=Star;
function sample(id:string,move:string,followers:number){
 const s=(C as any).createClassicGame({name:'Sky Morales',seed:7,startDate:'2026-02-02T12:00:00Z'});
 ST.ensureStar(s);SR.ensureStream(s);s.stream.followers.twitch=followers;s.stream.followers.youtube=Math.round(followers/4);
 s.stream.streams=6;s.stream.peak=999999;s.stream.forceMoment=id;s.energy.current=s.energy.max;s.player.money=50000;
 const place=move.startsWith('vc.home')?'home':move.split('.')[0];
 const r=ST.doMove(s,move,place);
 return {s,r,place};
}
export default function MomentPreview({id}:{id:string}){
 useViceFonts();
 const q=typeof location!=='undefined'?new URLSearchParams(location.search):new URLSearchParams();
 const [{s,r,place}]=useState(()=>sample(id,q.get('move')||'bayfront.irl-walk',+(q.get('followers')||6000)));
 const [game,setGame]=useState(s);
 const [look]=useState(()=>{let v=11;return generateRandomCharacter(()=>(v=v*16807%2147483647)/2147483647) as any;});
 const act=(change:(g:any)=>any)=>{const g=clone(game);const out=change(g);setGame(g);(window as any).__moment={followers:g.stream.followers,money:g.player.money,heat:g.stream.heat};return out??true;};
 return <View style={{flex:1}}>
  <StarSceneView game={game} act={act as any} name="Sky Morales" appearance={look} state={{result:r,place}} onClose={()=>{}}/>
 </View>;
}
