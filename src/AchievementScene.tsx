import {useCallback,useState} from 'react';
import {Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {LinearGradient} from './RoundedLinearGradient';
import Text from './CampaignText';
import Character from './Character';
import LocationScene from './LocationScene';
import ConcertScene from './ConcertScene';
import SceneLoading from './SceneLoading';
import {GameButton,GameDialog} from './GameUI';
import {defaultAppearance} from './character.mjs';
import type {Appearance} from './character-types';
export default function AchievementScene({honor,name,character,appearance,onContinue,onClose}:{honor:any;name:string;character?:{profile?:number;celebrityTier?:string};appearance?:Appearance;onContinue:()=>void;onClose:()=>void}){
 const insets=useSafeAreaInsets();
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[speech,setSpeech]=useState(''),[side,setSide]=useState(.5);
 const loaded=useCallback((value:boolean)=>setReady(value),[]);
 const characterLoaded=useCallback((state:'loading'|'ready'|'error')=>{setReady(state==='ready');setFailed(state==='error');},[]);
 const look=appearance||defaultAppearance,work=honor.works.find((w:any)=>w.kind==='album'||w.kind==='track'),parts=honor.title.split(' — '),shortTitle=parts.length>1?parts.slice(1).join(' — '):honor.title;
 const speechOptions=[
  {id:'thanks',label:'Thank your people',text:`Thank you to everyone who stood by me.${work?` “${work.name}” means so much to me.`:''} I’m proud to share this moment with you.`},
  {id:'confident',label:'Own the moment',text:`I worked for this, and I’m proud of it. ${shortTitle}. That’s going to look good beside my name.`},
  {id:'brief',label:'Keep it short',text:'Thank you. I’ll let the work speak for itself. See you at the next one.'},
 ];
 return <View style={s.root}>
 {honor.kind==='award'?<LocationScene initialLocation="awards" storyMode sceneActions={<></>} cameraZoom={1.15} onBack={onClose} player={{name,appearance:look}} scripted={{npc:look,remote:true,focus:'maya',speaker:'player',seated:false,talking:ready&&!!speech,action:speech?5:14,sequence:speech?1:0,onSpeakerPosition:setSide,onReady:loaded}}/>:honor.kind==='performance'?<ConcertScene playerAppearance={look} performing hidePerformanceControls onBack={onClose} onReady={loaded} sceneActions={<></>}/>:<LinearGradient colors={['#f3ccbd','#bd8cae','#57466c']} style={StyleSheet.absoluteFill}>
 <View style={s.magazineFrame}>
 <View pointerEvents="none" style={s.circle}/>
 <View style={s.masthead}><Text style={s.issue}>ESSENTIAL POPSTAR 2 · CAREER EDITION · YEAR {honor.year}</Text><Text style={s.magazine}>SPOTLIGHT</Text><View style={s.rule}/></View>
 <View style={s.model}><Character appearance={{...look,talkMode:0,musicMode:0}} action={{id:19,sequence:0}} posture="standing" onLoadState={characterLoaded} style={{flex:1}}/></View>
 <View pointerEvents="none" style={s.nameBlock}><Text style={s.coverKicker}>THE ARTIST. THE MOMENT.</Text><Text style={s.coverName}>{name}</Text></View>
 <LinearGradient colors={['#27163300','#271633ed','#271633']} style={s.coverBottom}><Text style={s.coverKicker}>A NEW CAREER MILESTONE</Text><Text style={s.coverHonor}>{honor.title}</Text>{work?<Text style={s.coverWork}>“{work.name}”</Text>:null}<Text style={s.coverDate}>YEAR {honor.year} · DAY {honor.day===0?0:(honor.day-1)%365+1}</Text></LinearGradient>
 </View>
 </LinearGradient>}
 {honor.kind!=='spread'&&ready?<View pointerEvents="none" style={s.banner}><Text style={s.kicker}>{honor.kind==='award'?'AND THE HONOR GOES TO…':'TONIGHT, ON STAGE'}</Text><Text style={s.bannerName}>{name}</Text><Text style={s.bannerTitle}>{honor.title}</Text>{work?<Text style={s.bannerWork}>“{work.name}”</Text>:null}</View>:null}
 <View style={[s.top,Platform.OS!=='web'&&{top:Math.max(52,insets.top+8),right:14+insets.right}]}>{ready&&honor.profileGain>0?<View style={[s.skip,{backgroundColor:'#fff1ccee'}]}><Text style={{color:'#684619',fontWeight:'800'}}>Public profile +{honor.profileGain} · {honor.profile}/100</Text></View>:null}<Pressable accessibilityRole="button" accessibilityLabel="Skip achievement scene" onPress={onClose} style={s.skip}><Text style={s.skipText}>Skip updates</Text></Pressable></View>
 {ready?<View style={[s.bottom,Platform.OS!=='web'&&{bottom:Math.max(25,insets.bottom+8)}]}>{honor.kind==='award'?<ScrollView style={{maxHeight:340}} contentContainerStyle={{paddingBottom:12}}><GameDialog character={character} speaker={name} side={side} message={speech||'Your name has been called. The microphone is yours.'} hideContinue={!speech} onContinue={onContinue} label="Continue" options={!speech?speechOptions.map(o=>({id:o.id,label:o.label,onPress:()=>setSpeech(o.text)})):undefined}/></ScrollView>:<View style={s.continue}><GameButton selected label={honor.kind==='performance'?'Take a bow · Continue':'Keep this moment · Continue'} onPress={onContinue}/><Text style={s.saved}>Saved in My Achievements</Text></View>}</View>:null}
 {honor.kind==='spread'&&!ready?<SceneLoading onBack={onClose} error={failed} readyCount={0} total={1}/>:null}
 </View>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#251a31'},top:{position:'absolute',top:Platform.OS==='web'?14:52,right:14},skip:{paddingHorizontal:12,paddingVertical:8,borderRadius:20,backgroundColor:'#22192dc9',borderWidth:1,borderColor:'#b096a6'},skipText:{fontSize:11,color:'#fff4e6'},banner:{position:'absolute',top:Platform.OS==='web'?62:98,left:18,right:18,alignItems:'center',gap:5,padding:13,borderRadius:18,backgroundColor:'#241628c9'},kicker:{fontSize:9,letterSpacing:2,fontWeight:'800',color:'#eed090'},bannerName:{fontSize:24,fontWeight:'900',color:'#fff2dc'},bannerTitle:{fontSize:16,lineHeight:21,fontWeight:'700',textAlign:'center',color:'#fff1df'},bannerWork:{fontSize:13,color:'#e6c8df',fontStyle:'italic'},bottom:{position:'absolute',bottom:Platform.OS==='web'?8:25,left:0,right:0},continue:{paddingHorizontal:22,gap:8,width:'100%',maxWidth:520,alignSelf:'center'},saved:{fontSize:10,letterSpacing:1,color:'#f7e4ee',textAlign:'center',textShadowColor:'#000',textShadowRadius:4},magazineFrame:{flex:1,width:'100%',maxWidth:680,alignSelf:'center',overflow:'hidden',borderLeftWidth:1,borderRightWidth:1,borderColor:'#fff5e94d'},masthead:{position:'absolute',top:Platform.OS==='web'?60:95,left:20,right:20,zIndex:2},issue:{fontSize:8,letterSpacing:1.1,fontWeight:'800',color:'#392439',textAlign:'center'},magazine:{fontSize:49,letterSpacing:-2,fontWeight:'900',color:'#fff5df',textAlign:'center',textShadowColor:'#795066',textShadowRadius:1,textShadowOffset:{width:0,height:2}},rule:{height:1,backgroundColor:'#fff5df',marginTop:5},circle:{position:'absolute',width:600,height:600,borderRadius:300,backgroundColor:'#fcead859',top:'15%',left:'-5%'},model:{position:'absolute',top:'19%',bottom:'10%',left:'12%',right:'-5%'},nameBlock:{position:'absolute',top:'32%',left:20,right:'38%',zIndex:3},coverKicker:{fontSize:9,letterSpacing:1.5,color:'#fff2d7',fontWeight:'800'},coverName:{fontSize:38,lineHeight:41,fontWeight:'900',color:'#fff8ed',textShadowColor:'#614454',textShadowRadius:4},coverBottom:{position:'absolute',bottom:0,left:0,right:0,padding:22,paddingTop:70,paddingBottom:130,gap:8},coverHonor:{fontSize:25,lineHeight:30,fontWeight:'800',color:'#fff1dc'},coverWork:{fontSize:14,fontStyle:'italic',color:'#e9c9db'},coverDate:{fontSize:10,letterSpacing:1.5,color:'#cdaabf',marginTop:6}});
