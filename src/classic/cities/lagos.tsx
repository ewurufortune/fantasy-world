// Lagos's animation over the map art: canoes and ferries on the lagoon, ships off the coast, a jet leaving the
// airfield, and at night the stadium's glow, the Link Bridge's lights and searchlights over Velour.
import lagosMeta from '../../../assets/city/lagos/map.json';
import {Boat,Glow,Plane,Searchlight} from './motion';
import type {CityExtrasProps} from './index';

const META=lagosMeta as any;
// boat routes in map units: across the lagoon, through the harbour and along the coast
const BOATS=[[[1180,300],[1700,420]],[[1450,180],[1950,260]],[[1560,520],[1900,480]],[[420,760],[560,960]],[[150,1150],[700,1180]],[[1300,1110],[1900,1090]]];
const mid=(id:string)=>{const p=META.pins[id];return {x:(p.x0+p.x1)/2,y:(p.top+p.y1)/2,top:p.top,w:p.x1-p.x0,h:p.y1-p.top};};

export function LagosExtras({k,night}:CityExtrasProps){
 const arena=mid('arena'),club=mid('club');
 return <>
  {BOATS.map(([from,to],i)=><Boat key={i} k={k} from={from} to={to} ms={46000+i*7000} phase={(i*.29)%1}/>)}
  <Plane k={k} night={night} runway={META.runway}/>
  {night?<>
   <Glow k={k} x={arena.x} y={arena.y} rx={arena.w*.5} ry={arena.h*.42} color="#2fe08a"/>
   <Glow k={k} x={1400} y={628} rx={44} ry={38} color="#b06bff"/>
   <Searchlight k={k} x={club.x-22} y={club.top+20} phase={0}/><Searchlight k={k} x={club.x+22} y={club.top+20} phase={.5}/>
  </>:null}
 </>;
}
