// Atlanta's animation over the map art: a jet leaving the airfield, boats on the lake, and at night the stadium's
// halo glowing, searchlights over the lounges on Edgewood and over the stadium.
import atlantaMeta from '../../../assets/city/atlanta/map.json';
import {Boat,Glow,Plane,Searchlight} from './motion';
import type {CityExtrasProps} from './index';

export function AtlantaExtras({k,night}:CityExtrasProps){
 return <>
  <Boat k={k} from={[40,1120]} to={[260,1080]} ms={56000} phase={.3}/>
  <Boat k={k} from={[300,1180]} to={[90,1010]} ms={64000} phase={.7}/>
  <Plane k={k} night={night} runway={(atlantaMeta as any).runway}/>
  {night?<>
   <Glow k={k} x={745} y={640} rx={130} ry={80} color="#7fdcff"/>
   <Glow k={k} x={1330} y={690} rx={90} ry={50} color="#ff4fb0"/>
   <Searchlight k={k} x={1300} y={690} phase={0}/><Searchlight k={k} x={1360} y={690} phase={.45}/>
   <Searchlight k={k} x={700} y={700} phase={.2}/><Searchlight k={k} x={790} y={700} phase={.7}/>
  </>:null}
 </>;
}
