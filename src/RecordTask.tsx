import Text from './CampaignText';
import {sound} from './audio';
import {useEffect,useRef,useState} from 'react';
import {InsetView} from './SafeInsets';
import {Animated,Modal,Pressable,ScrollView,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {GameButton} from './GameUI';
import {applyCareer,qualityFromMental,type Career} from './career';
export default function RecordTask({career,setCareer,nearby,onBegin,onBusyChange}:{career:Career;setCareer:(update:(s:Career)=>Career)=>void;nearby:boolean;onBegin:(instrument:number)=>void;onBusyChange:(busy:boolean)=>void}){
 const [open,setOpen]=useState(false),[running,setRunning]=useState(false),[songId,setSongId]=useState(''),[attempted,setAttempted]=useState(false);
 const [instrument,setInstrument]=useState(1);
 const fill=useRef(new Animated.Value(0)).current;const active=useRef(false);
 useEffect(()=>()=>{active.current=false;fill.stopAnimation();},[fill]);
 const previousRecordings=useRef(career.music.length);
 useEffect(()=>{if(career.music.length>previousRecordings.current)sound('confirm');previousRecordings.current=career.music.length;},[career.music.length]);
 const written=career.writtenSongs.filter(s=>!s.recordedId);
 function cancel(){sound('ui-back');active.current=false;fill.stopAnimation();fill.setValue(0);setRunning(false);setOpen(false);onBusyChange(false);}
 function start(){
  if(active.current||!nearby||!written.some(s=>s.id===songId)||career.energy<15||career.cash<100)return;
  sound('confirm');active.current=true;setOpen(false);setRunning(true);setAttempted(false);fill.setValue(0);onBegin(instrument);onBusyChange(true);
  Animated.timing(fill,{toValue:1,duration:5000,delay:350,useNativeDriver:false}).start(({finished})=>{
   if(!finished||!active.current)return;active.current=false;
   setCareer(s=>{try{return applyCareer(s,{type:'record',writtenId:songId});}catch(e){return {...s,notice:e instanceof Error?e.message:String(e)};}});
   setRunning(false);setAttempted(true);onBusyChange(false);fill.setValue(0);
  });
 }
 return <>
  <View style={{paddingTop:running?16:0,paddingRight:running?10:0}}>
  <View style={{borderRadius:26,borderWidth:2,borderColor:nearby?'#e4c36d':'#72627e',backgroundColor:'#fff',padding:5,opacity:nearby||running?1:.55,shadowColor:'#e29aff',shadowOpacity:nearby?.8:0,shadowRadius:9}}>
   <Pressable accessibilityRole="button" accessibilityLabel={nearby?'Record, 15 energy':'Move closer to the recording chair'} accessibilityState={{disabled:!nearby||running}} disabled={!nearby||running} onPress={()=>{sound('menu-open');setSongId(written[0]?.id??'');setOpen(true);setAttempted(false);onBusyChange(true);}} style={{flexDirection:'row',alignItems:'center',gap:5}}>
    <View style={{flex:1,paddingVertical:9,paddingHorizontal:10,borderRadius:20,backgroundColor:'#35213f',overflow:'hidden'}}>
     <Animated.View style={{position:'absolute',top:0,bottom:0,left:0,width:fill.interpolate({inputRange:[0,1],outputRange:['0%','100%']})}}><LinearGradient colors={['#ffc4ff','#c344cc','#8b239e']} style={{flex:1}}/></Animated.View>
     <Text numberOfLines={1} style={{color:'#fff',fontWeight:'900',fontSize:12}}>{running?'Recording…':'Record'}</Text>
    </View><Text style={{fontWeight:'900',color:'#51375e',fontSize:12,paddingRight:4}}>ϟ 15</Text>
   </Pressable>
  </View>
  {running&&<CloseButton onPress={cancel}/>}
  </View>
  <View pointerEvents="none" style={{alignSelf:'center',borderLeftWidth:7,borderRightWidth:7,borderTopWidth:10,borderLeftColor:'transparent',borderRightColor:'transparent',borderTopColor:'#fff'}}/>
  {attempted&&<Text accessibilityRole="alert" style={{backgroundColor:'#fffffff0',padding:8,borderRadius:10,fontSize:11,color:'#563b66'}}>{career.notice}</Text>}
  <Modal visible={open} transparent animationType="fade" onRequestClose={cancel}><InsetView style={{flex:1}}>
   <View style={{flex:1,backgroundColor:'#1c102caa',justifyContent:'center',padding:22}}>
    <View style={{maxHeight:'90%',flexShrink:1,paddingTop:15,paddingRight:8}}>
    <LinearGradient colors={['#fff','#f4e7ff','#dfc8ed']} style={{borderRadius:22,borderWidth:2,borderColor:'#6b487b',padding:16,gap:12,flexShrink:1}}>
     <Text style={{fontSize:23,color:'#58376e',fontWeight:'900',paddingRight:20}}>Choose a written song</Text>
     <Text style={{fontSize:13,color:'#6c5778'}}>15 energy · $100 · {qualityFromMental(career.mental).toFixed(1)} / 5 star quality</Text>
     <ScrollView style={{flexGrow:0,flexShrink:1}} contentContainerStyle={{gap:10,paddingBottom:8}}>
     {written.map(song=><GameButton key={song.id} label={song.title} selected={song.id===songId} onPress={()=>setSongId(song.id)}/>)}
     {!written.length&&<Text style={{color:'#6c5778'}}>All your written songs have been recorded.</Text>}
     <Text style={{fontSize:15,fontWeight:'800',color:'#58376e'}}>Instrument</Text>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{[{id:1,label:'Microphone'},{id:6,label:'Electric guitar'},{id:7,label:'Acoustic guitar'},{id:8,label:'Keyboard'},{id:5,label:'Drums'},{id:4,label:'DJ booth'}].map(i=><GameButton compact key={i.id} label={i.label} selected={instrument===i.id} onPress={()=>setInstrument(i.id)}/>)}</View>
     </ScrollView>
     {(career.energy<15||career.cash<100)&&<Text style={{color:'#9d3467'}}>You need 15 energy and $100 to record.</Text>}
     <GameButton label="Confirm & start recording" disabled={!songId||career.energy<15||career.cash<100||!nearby} onPress={start}/>
    </LinearGradient>
    <CloseButton onPress={cancel}/>
    </View>
   </View>
  </InsetView></Modal>
 </>;
}
function CloseButton({onPress}:{onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel="Cancel recording" onPress={onPress} hitSlop={6} style={{position:'absolute',top:0,right:0,zIndex:5,width:32,height:32,borderRadius:16,borderWidth:2,borderColor:'#705184',backgroundColor:'#fbf2ff',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:24,lineHeight:25,fontWeight:'800',color:'#765083'}}>×</Text></Pressable>;
}
