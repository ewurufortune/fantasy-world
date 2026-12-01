import {useEffect,useRef,useState} from 'react';
import {InsetView} from './SafeInsets';
import {AccessibilityInfo,Animated,Easing,Image,Modal,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from './CampaignText';
import {GameButton} from './GameUI';
import {LinearGradient} from './RoundedLinearGradient';
import {mapQuests,allStoriesComplete} from './story-mode/map-availability.mjs';
import places from './story-mode/map-places.json';
const PLACES:Record<string,{x:number;y:number;name:string;icon:string;type:string}>=places;
function QuestBubble({quest,count=1,game,scale,index,onPress}:{count?:number;quest:any;game:any;scale:number;index:number;onPress:()=>void}){
 const p=PLACES[quest.id],active=game.progress[quest.id]?.status==='active';
 const status=active?'In progress':quest.rewardOnce&&game.progress[quest.id]?.completions?'Replay available':'Available';
 const offset=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  let live=true,loop:Animated.CompositeAnimation|undefined;
  const update=(reduce:boolean)=>{loop?.stop();offset.setValue(0);if(!live||reduce)return;
   loop=Animated.loop(Animated.sequence([
    Animated.timing(offset,{toValue:-5,duration:1400+index*80,easing:Easing.inOut(Easing.sin),useNativeDriver:true,isInteraction:false}),
    Animated.timing(offset,{toValue:0,duration:1400+index*80,easing:Easing.inOut(Easing.sin),useNativeDriver:true,isInteraction:false}),
   ]));loop.start();
  };
  AccessibilityInfo.isReduceMotionEnabled().then(update).catch(()=>update(false));
  const subscription=AccessibilityInfo.addEventListener('reduceMotionChanged',update);
  return()=>{live=false;loop?.stop();subscription.remove();};
 },[offset,index]);
 return <Animated.View pointerEvents="box-none" style={[s.marker,{left:p.x*scale,top:Math.max(8,p.y*scale-83),transform:[{translateY:offset}]}]}>
  <View pointerEvents="none" style={s.tailOutline}/><View pointerEvents="none" style={s.tail}/>
  <Pressable accessibilityRole="button" accessibilityLabel={`${count>1?count+' stories at '+p.name:quest.title}, ${status.toLowerCase()}`} onPress={onPress} style={({pressed})=>[s.bubble,pressed&&{transform:[{scale:.94}]}]}>
   <LinearGradient colors={['#ffffff','#e8dcff','#74559d','#b495ef','#eee1ff']} locations={[0,.45,.49,.78,1]} style={s.rim}>
    <LinearGradient colors={['#ffffff','#f9f3ff','#d0b6ee','#eee1ff']} locations={[0,.44,.51,1]} style={s.face}>
     <View pointerEvents="none" style={s.shine}/><Text style={s.icon}>{active?'▶':p.icon}</Text>
    </LinearGradient>
   </LinearGradient>{count>1?<Text style={{position:'absolute',right:0,top:-3,backgroundColor:'#59346d',color:'#fff',borderRadius:9,paddingHorizontal:5,fontSize:11}}>{count}</Text>:null}
  </Pressable>
 </Animated.View>;
}
export default function StoryQuestMap({game,onQuest}:{game:any;onQuest:(quest:any)=>void}){
 const [replays,setReplays]=useState(false),[locationQuests,setLocationQuests]=useState<any[]>([]);
 const [bounds,setBounds]=useState({width:0,height:0});
 // Keep the original 400 × 600 neighborhood at its phone scale.
 // Extra map width adds terrain; it never spreads out the existing quests.
 const scale=Math.max(0,Math.min((bounds.width-24)/400,(bounds.height-12)/600));
 const mapWidth=1000*scale,mapHeight=600*scale;
 const available=mapQuests(game,__DEV__&&replays);
 const clusters=Object.values(available.reduce((acc:Record<string,any[]>,q:any)=>{const p=PLACES[q.id];if(p)(acc[`${p.x},${p.y}`]??=[]).push(q);return acc;},{}));
 return <View style={s.root}><View style={s.headingRow}><View><Text style={s.eyebrow}>WESTHAVEN</Text><Text style={s.heading}>The city is yours.</Text></View><View style={s.count}><Text style={s.countText}>{available.length} {replays?'replays':'open'}</Text></View></View>
 {__DEV__&&<View style={{flexDirection:'row',gap:8,paddingHorizontal:22,paddingBottom:8}}><GameButton compact selected={!replays} label="Available" onPress={()=>setReplays(false)}/><GameButton compact selected={replays} label="Replay" onPress={()=>setReplays(true)}/></View>}
 <View style={s.mapViewport} onLayout={e=>setBounds(e.nativeEvent.layout)}><ScrollView horizontal directionalLockEnabled alwaysBounceVertical={false} showsHorizontalScrollIndicator showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>{bounds.height>0&&<View style={[s.atlas,{width:mapWidth,height:mapHeight}]}><Image source={require('../assets/ui/story-city.webp')} style={s.background} resizeMode="contain"/>{clusters.map((quests:any[],index:number)=><QuestBubble key={quests[0].id} quest={quests[0]} count={quests.length} game={game} scale={scale} index={index} onPress={()=>quests.length===1?onQuest(quests[0]):setLocationQuests(quests)}/>)}</View>}</ScrollView></View>
 <Modal visible={locationQuests.length>0} transparent animationType="fade" onRequestClose={()=>setLocationQuests([])}><InsetView style={{flex:1,backgroundColor:'#25152f80',justifyContent:'flex-end',padding:16}}><View style={{backgroundColor:'#f7eafb',borderRadius:22,padding:18,maxHeight:'80%',gap:12}}><GameButton compact label="Close" onPress={()=>setLocationQuests([])}/><ScrollView>{locationQuests.map(q=><Pressable key={q.id} accessibilityRole="button" onPress={()=>{setLocationQuests([]);onQuest(q);}} style={{paddingVertical:13,borderBottomWidth:1,borderColor:'#d7bddf'}}><Text style={{fontWeight:'800',color:'#553663'}}>{q.chapter?`${q.chapter}. `:''}{q.title}</Text><Text style={{fontSize:11,color:'#846b90',marginTop:4}}>{q.arc==='career'?q.careerTime:'Side story'} ›</Text></Pressable>)}</ScrollView></View></InsetView></Modal>
 {allStoriesComplete(game)&&!replays?<View style={{padding:18,alignItems:'center',gap:5}}><Text style={s.heading}>To be continued…</Text><Text style={s.hint}>You’re all caught up. A new chapter is on the way, so check back soon.</Text></View>:<Text style={s.hint}>Swipe to explore · tap a floating bubble for its quest.</Text>}</View>;
}
const s=StyleSheet.create({root:{flex:1},headingRow:{paddingHorizontal:22,paddingTop:8,paddingBottom:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:2,color:'#897192'},heading:{fontSize:24,fontWeight:'800',color:'#50355d',marginTop:5},count:{backgroundColor:'#edf1e4',borderRadius:20,paddingHorizontal:12,paddingVertical:7},countText:{color:'#517361',fontSize:12,fontWeight:'700'},mapViewport:{flex:1,minHeight:0,overflow:'hidden'},scroll:{paddingHorizontal:12},atlas:{borderRadius:24,overflow:'hidden',backgroundColor:'#eef0e5',borderWidth:1,borderColor:'#c8d1bc'},background:{position:'absolute',width:'100%',height:'100%'},marker:{position:'absolute',width:58,height:70,marginLeft:-29,alignItems:'center'},bubble:{width:58,height:58,borderRadius:29,shadowColor:'#4e315f',shadowOpacity:.3,shadowRadius:4,shadowOffset:{width:0,height:3},elevation:4},rim:{width:58,height:58,borderRadius:29,borderWidth:1.5,borderColor:'#4d3b60',padding:4},face:{flex:1,borderRadius:24,borderWidth:1,borderColor:'#9983af',alignItems:'center',justifyContent:'center',overflow:'hidden'},shine:{position:'absolute',top:2,left:7,right:7,height:17,borderRadius:14,backgroundColor:'#ffffff80'},icon:{fontSize:24,lineHeight:32,color:'#553471',fontWeight:'800',textShadowColor:'#fff',textShadowRadius:1,textShadowOffset:{width:0,height:1}},tailOutline:{position:'absolute',top:53,borderLeftWidth:10,borderRightWidth:10,borderTopWidth:15,borderLeftColor:'transparent',borderRightColor:'transparent',borderTopColor:'#4d3b60'},tail:{position:'absolute',top:52,borderLeftWidth:8,borderRightWidth:8,borderTopWidth:13,borderLeftColor:'transparent',borderRightColor:'transparent',borderTopColor:'#d9c3f1'},hint:{fontSize:11,color:'#826e8b',textAlign:'center',paddingTop:7,paddingBottom:14}});
