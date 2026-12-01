// London's animation over the map art: tour boats on the Thames, a jet leaving the airfield by the Royal Docks, and at
// night the glow over Wembley and the London Eye and searchlights over Velour in Camden.
import londonMeta from '../../../assets/city/london/map.json';
import {Boat,Glow,Plane,Searchlight} from './motion';
import type {CityExtrasProps} from './index';

export function LondonExtras({k,night}:CityExtrasProps){
 return <>
  <Boat k={k} from={[300,712]} to={[500,752]} ms={58000} phase={.3}/>
  <Boat k={k} from={[930,646]} to={[1180,672]} ms={64000} phase={.7}/>
  <Boat k={k} from={[1665,966]} to={[1820,960]} ms={50000} phase={.1}/>
  <Plane k={k} night={night} runway={(londonMeta as any).runway}/>
  {night?<>
   <Glow k={k} x={232} y={150} rx={140} ry={80} color="#ff4fb0"/>
   <Glow k={k} x={858} y={620} rx={80} ry={60} color="#6ab8ff"/>
   <Searchlight k={k} x={990} y={180} phase={0}/><Searchlight k={k} x={1040} y={180} phase={.45}/>
  </>:null}
 </>;
}
