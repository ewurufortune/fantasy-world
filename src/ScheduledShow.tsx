import Text from './CampaignText';
import {useCallback,useState} from 'react';
import {View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import ConcertScene from './ConcertScene';
import {GameButton} from './GameUI';
import {defaultAppearance} from './character.mjs';
import type {Appearance} from './character-types';
export default function ScheduledShow({show,appearance,onContinue}:{show:any;appearance?:Appearance;onContinue:()=>void}){
 const [ready,setReady]=useState(false),loaded=useCallback((v:boolean)=>setReady(v),[]);
 return <View style={{flex:1}}><ConcertScene playerAppearance={appearance||defaultAppearance} stageDesign={show.stageDesign} performing hidePerformanceControls onBack={onContinue} onReady={loaded} performanceDensity={show.attendance/show.capacity<.35?'Sparse':show.attendance/show.capacity<.7?'Medium':'Full'} sceneActions={<></>}/><SafeAreaView edges={['bottom']} style={{position:'absolute',bottom:0,left:0,right:0,padding:18,gap:10,backgroundColor:'#21172edd'}}><Text style={{color:'#fff',fontSize:22,fontWeight:'800'}}>{show.name}</Text><Text style={{color:'#f1d7ff'}}>{show.venue} · {show.attendance.toLocaleString()} in the crowd</Text><GameButton selected disabled={!ready} label="Finish the show" onPress={onContinue}/></SafeAreaView></View>;
}
