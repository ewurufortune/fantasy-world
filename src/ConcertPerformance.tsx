import Text from './CampaignText';
import {useEffect,useState} from 'react';
import {InsetView} from './SafeInsets';
import {AppState,Modal,ScrollView,View} from 'react-native';
import {GameButton,GameDialog} from './GameUI';
import ConcertScene from './ConcertScene';
import {sound} from './audio';
import {applyCareer,concertVenues,performanceDurationMs,type Career,type CareerAction} from './career';
import type {Appearance} from './character-types';
export default function ConcertPerformance({career,setCareer,appearance,onBack}:{career:Career;setCareer:(update:(s:Career)=>Career)=>void;appearance:Appearance;onBack:()=>void}){
 const [ready,setReady]=useState(false),[clock,setClock]=useState(Date.now()),[picker,setPicker]=useState(false),[song,setSong]=useState<string|null>(null),[error,setError]=useState('');
 const booking=career.concerts?.find(c=>c.status==='scheduled');
 const last=career.concerts?.at(-1),venue=concertVenues.find(v=>v.id===booking?.venueId),active=booking?.active;
 const remaining=active?Math.max(0,Math.ceil((performanceDurationMs-(clock-active.startedAt))/1000)):0;
 const tutorial=!career.concertTutorialSeen;
 function dispatch(a:CareerAction){setError('');setCareer(s=>{try{return applyCareer(s,a);}catch(e){return {...s,notice:e instanceof Error?e.message:String(e)};}});}
 useEffect(()=>{if(!active)return;setSong(null);const timer=setInterval(()=>setClock(Date.now()),200);return()=>clearInterval(timer);},[active?.startedAt]);
 useEffect(()=>{if(!booking||!active||remaining>0||!ready||AppState.currentState==='background')return;
  setCareer(s=>{const current=s.concerts?.find(c=>c.id===booking.id);if(!current?.active||current.active.startedAt!==active.startedAt)return s;try{return applyCareer(s,{type:'complete-performance',concertId:booking.id});}catch{return s;}});sound('reward');
 },[remaining,ready,booking?.id,active?.startedAt,setCareer]);
 const density=(booking?.attendance??last?.attendance??0)/(venue?.capacity??concertVenues.find(v=>v.id===last?.venueId)?.capacity??80);
 const songs=career.writtenSongs.filter(w=>!booking?.played.includes(w.id));
 return <>
 <ConcertScene onBack={onBack} playerAppearance={appearance} performing={!!active} performanceDensity={density>.7?'Full':density>.4?'Medium':'Sparse'} onReady={setReady} sceneActions={tutorial?<GameDialog overlay speaker="Your first live show" message="Use a booking pass to reserve a slot. Select a song, then press Play. Move with the stick while you perform. Choose another song or finish your set—you’ll be paid at the end. Performing also builds release reach for those songs." label="Got it" disabled={!ready} onContinue={()=>setCareer(s=>({...s,concertTutorialSeen:true}))}/>:<View pointerEvents="box-none" style={{position:'absolute',bottom:28,left:active?155:18,right:18,zIndex:25}}>
  {active?<View style={{padding:12,borderRadius:18,backgroundColor:'#fff8fff0',gap:8}}><Text style={{color:'#493552',fontWeight:'800'}}>{career.writtenSongs.find(w=>w.id===active.writtenId)?.title}</Text><View accessibilityRole="progressbar" accessibilityValue={{min:0,max:15,now:15-remaining}} style={{height:8,borderRadius:4,backgroundColor:'#ddc9e6',overflow:'hidden'}}><View style={{height:'100%',width:`${(15-remaining)/15*100}%`,backgroundColor:'#a447b0'}}/></View></View>:<View style={{gap:8}}>
   {!!error&&<Text accessibilityRole="alert" style={{backgroundColor:'#fff',padding:8,color:'#843c69'}}>{error}</Text>}
   {booking?<><GameButton label={songs.find(w=>w.id===song)?.title??'Select song'} disabled={!ready||!songs.length} onPress={()=>setPicker(true)}/><GameButton selected label="Play song" disabled={!ready||!song} onPress={()=>{if(career.energy<5){setError('You need 5 energy.');return;}setClock(Date.now());dispatch({type:'start-performance',concertId:booking.id,writtenId:song!});}}/>{!!booking.played.length&&<GameButton compact label="Finish set" onPress={()=>dispatch({type:'finish-concert',concertId:booking.id})}/>}</>:<>
    {last?.status==='finished'&&<Text style={{alignSelf:'center',backgroundColor:'#fff8ed',padding:12,borderRadius:14,color:'#6f4c1a',fontWeight:'900'}}>Set complete · +${last.earnedCash}</Text>}
    {career.bookingPasses?.filter(p=>!p.used).map(p=><GameButton key={p.id} disabled={!ready} label={`Book ${concertVenues.find(v=>v.id===p.venueId)?.name??p.venueId}`} onPress={()=>dispatch({type:'schedule-concert',passId:p.id})}/>)}
    {!career.bookingPasses?.some(p=>!p.used)&&<GameButton label="Back to city" onPress={onBack}/>}
   </>}
  </View>}
 </View>}/>
 <Modal visible={picker} transparent animationType="slide" onRequestClose={()=>setPicker(false)}><View style={{flex:1,justifyContent:'flex-end',backgroundColor:'#20102577'}}><InsetView style={{maxHeight:'65%',backgroundColor:'#fff5ff',borderTopLeftRadius:24,borderTopRightRadius:24,padding:18}}><ScrollView contentContainerStyle={{padding:16,gap:10}}><Text style={{fontSize:21,fontWeight:'900',color:'#573565'}}>Select song</Text>{songs.map(w=><GameButton key={w.id} label={w.title} onPress={()=>{setSong(w.id);setPicker(false);}}/>)}<GameButton compact label="Cancel" onPress={()=>setPicker(false)}/></ScrollView></InsetView></View></Modal>
 </>;
}
