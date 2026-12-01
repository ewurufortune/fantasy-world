// Poppywood's animation over the map art: boats in the bay, a jet leaving the airfield, and at night a glow over
// the arena and searchlights sweeping over the club and the Grand Hall.
import poppywoodMeta from '../../../assets/city/city-map.json';
import {Boat,Glow,Plane,Searchlight} from './motion';
import type {CityExtrasProps} from './index';

export function PoppywoodExtras({k,night}:CityExtrasProps){
 return <>
  <Boat k={k} from={[250,1150]} to={[480,1125]} ms={60000} phase={.2}/>
  <Boat k={k} from={[1300,1130]} to={[1050,1100]} ms={52000} phase={.6}/>
  <Plane k={k} night={night} runway={(poppywoodMeta as any).runway}/>
  {night?<>
   <Glow k={k} x={1000} y={170} rx={150} ry={95} color="#ff4fb0"/>
   <Searchlight k={k} x={650} y={690} phase={0}/><Searchlight k={k} x={700} y={690} phase={.45}/>
   <Searchlight k={k} x={1260} y={330} phase={.2}/><Searchlight k={k} x={1340} y={330} phase={.7}/>
  </>:null}
 </>;
}
