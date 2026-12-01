// Seoul's animation over the map art: tour boats on the Han, a jet leaving Gimpo, and at night a glow over the
// arena in Jamsil, a soft pulse round N Seoul Tower and searchlights over the club in Hongdae.
import seoulMeta from '../../../assets/city/seoul/map.json';
import {Boat,Glow,Plane,Searchlight} from './motion';
import type {CityExtrasProps} from './index';

export function SeoulExtras({k,night}:CityExtrasProps){
 return <>
  <Boat k={k} from={[820,716]} to={[1060,726]} ms={64000} phase={.15}/>
  <Boat k={k} from={[1660,712]} to={[1440,704]} ms={56000} phase={.55}/>
  <Boat k={k} from={[120,738]} to={[330,728]} ms={50000} phase={.35}/>
  <Plane k={k} night={night} runway={(seoulMeta as any).runway}/>
  {night?<>
   <Glow k={k} x={1636} y={930} rx={170} ry={95} color="#ff4fb0"/>
   <Glow k={k} x={1062} y={392} rx={60} ry={60} color="#9f86ff"/>
   <Searchlight k={k} x={430} y={470} phase={0}/><Searchlight k={k} x={480} y={470} phase={.45}/>
  </>:null}
 </>;
}
