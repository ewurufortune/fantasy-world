import {useMemo,useState} from 'react';
import {Animated,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import Cover from '../../MusicCover';
import {tapHaptic} from '../../haptics';
import * as SP from '../../../strategy/classic-spotlight.js';
import {Ticker,TunerDial} from './objects';
import {DotMap,Odometer,Screen,WeekPills,clamp,compact,easeOut,num,sh,span,useAutoStep,useContentWidth,usePulse,useTimeline,paceSteps} from './shared';

const S:any=SP;
const WEEK_MS=1500;

// Radio takeover: stations light up across the map as they add your song, week by week, split by format.
export default function RadioMap({run,onClose,frozen}:{run:any;onClose?:()=>void;frozen?:{week:number;t:number}}){
 const [replay,setReplay]=useState(0),[skipped,setSkipped]=useState(false),width=useContentWidth(16);
 const weeks=run.weeks.length?run.weeks:[{week:1,label:'This week',stations:0,spins:0,adds:[]}];
 // Long runs race through the early weeks and ease back to the full beat for the last few; short runs keep 1.5s a week.
 const holds=useMemo(()=>paceSteps(weeks.length,WEEK_MS),[weeks.length]);
 const [week,setWeek]=useAutoStep(weeks.length,holds,replay,frozen?.week);
 const t=useTimeline(holds[week]*.9,`${replay}-${week}`,frozen?.t??(skipped?1:undefined));
 const last=weeks.length-1,playing=!frozen&&!skipped&&week<last;
 const skip=()=>{if(!playing)return;tapHaptic('selection');setSkipped(true);setWeek(last);};
 const w=weeks[week],prev=weeks[week-1];
 const color=useMemo(()=>Object.fromEntries(S.RADIO_FORMATS.map((f:any)=>[f.id,f.color])),[]);
 const fresh=useMemo(()=>new Map<string,number>(w.adds.map((id:string,i:number)=>[id,i])),[w]);
 const live=run.stations.filter((st:any)=>st.addedWeek<=w.week);
 const k=easeOut(t),stations=Math.round((prev?.stations||0)+(w.stations-(prev?.stations||0))*k),spins=(prev?.spins||0)+(w.spins-(prev?.spins||0))*k;
 const latest=w.adds.slice(-3).reverse().map((id:string)=>run.stations.find((x:any)=>x.id===id)).filter(Boolean);
 const mapW=width,mapH=mapW/S.US_MAP_ASPECT;
 return <Screen eyebrow="RADIO TAKEOVER" onClose={onClose} onReplay={()=>{setSkipped(false);setReplay(r=>r+1);}} colors={['#070b1d','#0e1433','#070915']} eyebrowColor="#7fd4ff">
  <ScrollView contentContainerStyle={{paddingHorizontal:16,paddingBottom:28,gap:12}}>
   <View style={st.head}>
    <Cover item={{id:run.song.id,name:run.song.name,kind:'track'}} size={54}/>
    <View style={{flex:1}}><Text translate={false} numberOfLines={1} style={sh.title}>{run.song.name}</Text><Text translate={false} style={sh.sub}>{run.song.artist} · {run.song.genre}</Text></View>
   </View>
   <Pressable accessibilityRole="button" accessibilityLabel="Skip to the latest week" disabled={!playing} onPress={skip} style={{gap:12}}>
   <View style={st.stats}>
    <View style={{flex:1,gap:2}}><Odometer value={stations} size={30}/><Text style={sh.statLabel}>STATIONS PLAYING</Text></View>
    <View style={st.divider}/>
    <View style={{flex:1.3,gap:2}}><Odometer value={spins} size={30} color="#7fd4ff"/><Text style={sh.statLabel}>SPINS THIS WEEK</Text></View>
   </View>
   <DotMap kind="us" width={mapW} aspect={S.US_MAP_ASPECT} tint="#2a3266">
    {live.map((x:any)=>{const order=fresh.get(x.id),isNew=order!=null,local=isNew?span(t,order/Math.max(1,w.adds.length)*.55,order/Math.max(1,w.adds.length)*.55+.4):1;
     return <Station key={x.id} x={x.x*mapW} y={x.y*mapH} color={color[x.format]} size={2.6+x.size*.32} local={local} isNew={isNew}/>;})}
   </DotMap>
   {playing?<Text style={st.skip}>Tap to skip</Text>:null}
   </Pressable>
   <WeekPills labels={weeks.map((x:any)=>x.label)} active={week} onPick={setWeek} color="#7fd4ff"/>
   <View style={{gap:12,marginTop:4}}>
    {run.formats.map((f:any)=>{const n=live.filter((x:any)=>x.format===f.id).length;return <TunerDial key={f.id} share={n/f.total} color={f.color} label={f.name} count={`${n} / ${f.total}`}/>;})}
   </View>
   <View style={{marginHorizontal:-16}}><Ticker items={latest.length?run.stations.filter((x:any)=>x.addedWeek===w.week).slice(0,8).map((x:any)=>`${x.name} ${x.city}, ${x.state} adds “${run.song.name}”`):['Program directors are listening. The first adds should come soon.']}/></View>
   {run.peakSpins?<Text style={st.foot}>Peak week: {num(run.peakSpins)} spins, about {compact(run.audience)} listeners reached.</Text>:null}
  </ScrollView>
 </Screen>;
}

function Station({x,y,color,size,local,isNew}:{x:number;y:number;color:string;size:number;local:number;isNew:boolean}){
 // A new station pops in larger, then settles; only this week's adds keep a breathing ring, so a busy map stays light.
 const pop=local<=0?0:local<.6?easeOut(local/.6)*1.7:1.7-(local-.6)/.4*.7,ring=size*3.2;
 return <View pointerEvents="none" style={{position:'absolute',left:x-ring/2,top:y-ring/2,width:ring,height:ring,alignItems:'center',justifyContent:'center',opacity:local>0?1:0}}>
  {isNew?<Ring size={ring} color={color} seed={x*7+y*13}/>:null}
  <View style={{position:'absolute',width:size*2.4,height:size*2.4,borderRadius:size*1.2,backgroundColor:color,opacity:(isNew?.22:.12)*Math.min(1,pop)}}/>
  <View style={{width:size,height:size,borderRadius:size/2,backgroundColor:color,transform:[{scale:pop}]}}/>
 </View>;
}
function Ring({size,color,seed}:{size:number;color:string;seed:number}){
 const pulse=usePulse(2000+seed%900);
 return <Animated.View style={{position:'absolute',width:size,height:size,borderRadius:size/2,borderWidth:1.2,borderColor:color,opacity:pulse.interpolate({inputRange:[0,1],outputRange:[.9,0]}),transform:[{scale:pulse.interpolate({inputRange:[0,1],outputRange:[.25,1]})}]}}/>;
}

const st=StyleSheet.create({
 head:{flexDirection:'row',alignItems:'center',gap:12},
 stats:{flexDirection:'row',paddingVertical:4},divider:{width:1,backgroundColor:'#ffffff1c',marginHorizontal:12},
 cardTitle:{fontSize:13,fontWeight:'900',color:'#e9e3ff',letterSpacing:.4},
 formatRow:{flexDirection:'row',alignItems:'center',gap:8},dot:{width:9,height:9,borderRadius:5},formatName:{flex:1,fontSize:13,color:'#d9d2f0'},
 track:{height:7,borderRadius:4,backgroundColor:'#ffffff14',overflow:'hidden'},fill:{height:7,borderRadius:4},formatCount:{textAlign:'right',fontSize:13,fontWeight:'900',color:'#fff',fontVariant:['tabular-nums']},
 add:{flex:1,fontSize:13,color:'#bfb1d8'},skip:{fontSize:12,fontWeight:'700',letterSpacing:1,color:'#7fd4ff99',textAlign:'center',marginTop:-4},foot:{fontSize:12,color:'#8f87ad',marginTop:2},
});
