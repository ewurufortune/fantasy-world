import {useMemo} from 'react';
import {StyleSheet,View,useWindowDimensions} from 'react-native';
import Text from '../../CampaignText';
import {PoseRenderer} from '../../PortraitCache';
import * as Star from '../../../strategy/classic-star.js';
import {rideOf} from '../../../strategy/classic-arrival.js';
import {EntranceStill} from './entrance';
import {planEntrance,type EntrancePlan} from './entrance-plan';

// The garage's preview of how you arrive: the still from this city's nightclub entrance with you pulling up in your
// primary ride (or walking up when you have none), the same picture the places draw (./entrance-plan.ts).
const ST:any=Star;

export function ArrivalPreview({game,inset=28}:{game:any;inset?:number}){
 const {width:screen}=useWindowDimensions(),width=screen-inset;
 const ride=rideOf(game),city=ST.cityOf(game),venue=city.places?.club?.name||'The club';
 const plan=useMemo<EntrancePlan>(()=>{
  const input={place:'club',base:'club',city:city.id,home:'home',rank:ST.gradeRank(ST.artistGrade(game)),ride,plane:false,width,top:0};
  // The first visit that shows the ride (or, on foot, you walking up), so the preview always reads.
  for(let seed=1;seed<400;seed++){
   const p=planEntrance({...input,seed});
   if(ride?p.car&&p.setup!=='entourage':p.setup==='walk')return p;
  }
  return planEntrance({...input,seed:1});
 },[ride?.id,ride?.vehicle,city.id,width]);
 // The bottom of the still: the street, the door and you.
 const H=Math.round(plan.height*.66);
 return <View style={[a.frame,{height:H}]}>
  <View style={{position:'absolute',left:0,width,top:H-plan.height,height:plan.height}}><EntranceStill plan={plan} words={{venue}}/></View>
  <View style={a.pill}><Text numberOfLines={1} style={a.pillText}>{ride?`ARRIVING IN  ·  ${ride.name.toUpperCase()}`:'ARRIVING ON FOOT'}</Text></View>
  <PoseRenderer/>
 </View>;
}

const a=StyleSheet.create({
 frame:{overflow:'hidden',borderRadius:14,backgroundColor:'#130e22'},
 pill:{position:'absolute',top:10,right:10,maxWidth:'80%',backgroundColor:'rgba(18,13,30,.86)',borderRadius:13,paddingHorizontal:11,paddingVertical:6},
 pillText:{fontSize:9.5,letterSpacing:1.6,color:'#f5d58a',fontWeight:'800'},
});
