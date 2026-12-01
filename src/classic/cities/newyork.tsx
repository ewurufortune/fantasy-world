// New York's animation over the map art: the ferries on the harbour and both rivers, a jet leaving the Queens airfield,
// and at night searchlights over the Garden and the Met (Times Square's glow is painted into the night art).
import newyorkMeta from '../../../assets/city/newyork/map.json';
import {Boat,Plane,Searchlight} from './motion';
import type {CityExtrasProps} from './index';

const META=newyorkMeta as any;
export function NewYorkExtras({k,night}:CityExtrasProps){
 const boats:number[][][]=META.boats||[];
 return <>
  {boats.map(([from,to],i)=><Boat key={i} k={k} from={from} to={to} ms={[64000,56000,48000][i%3]} phase={[.15,.55,.8][i%3]}/>)}
  <Plane k={k} night={night} runway={META.runway}/>
  {night?<>
   <Searchlight k={k} x={940} y={760} phase={0}/><Searchlight k={k} x={975} y={760} phase={.45}/>
   <Searchlight k={k} x={1400} y={560} phase={.2}/><Searchlight k={k} x={1440} y={560} phase={.7}/>
  </>:null}
 </>;
}
