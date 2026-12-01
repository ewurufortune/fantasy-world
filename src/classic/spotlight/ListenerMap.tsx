import {useMemo,useState} from 'react';
import {Animated,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import * as SP from '../../../strategy/classic-spotlight.js';
import {DeparturesBoard} from './objects';
import {DotMap,GOLD,Odometer,Screen,WeekPills,compact,easeInOut,num,sh,useAutoStep,useContentWidth,usePulse,useTimeline} from './shared';

const S:any=SP;
const WEEK_MS=1300;
const FLAG:Record<string,string>={US:'🇺🇸',CA:'🇨🇦',MX:'🇲🇽',BR:'🇧🇷',AR:'🇦🇷',CL:'🇨🇱',CO:'🇨🇴',PE:'🇵🇪',PR:'🇵🇷',GB:'🇬🇧',FR:'🇫🇷',DE:'🇩🇪',NL:'🇳🇱',ES:'🇪🇸',SE:'🇸🇪',IT:'🇮🇹',PL:'🇵🇱',TR:'🇹🇷',NG:'🇳🇬',ZA:'🇿🇦',KE:'🇰🇪',GH:'🇬🇭',EG:'🇪🇬',AE:'🇦🇪',SA:'🇸🇦',IN:'🇮🇳',ID:'🇮🇩',PH:'🇵🇭',TH:'🇹🇭',SG:'🇸🇬',MY:'🇲🇾',KR:'🇰🇷',JP:'🇯🇵',TW:'🇹🇼',VN:'🇻🇳',AU:'🇦🇺',NZ:'🇳🇿'};
const HEAT=['#4f6bff','#8a5cff','#d64bff','#ff5fa2','#ffd36e'];

// Where people listen: city glows grow week by week as your audience spreads.
export default function ListenerMap({map,artist,onClose,frozen}:{map:any;artist:string;onClose?:()=>void;frozen?:{week:number;t:number}}){
 const [replay,setReplay]=useState(0),width=useContentWidth(12);
 const weeks=map.weeks;
 const [week,setWeek]=useAutoStep(weeks.length,WEEK_MS,replay,frozen?.week);
 const t=easeInOut(useTimeline(WEEK_MS*.85,`${replay}-${week}`,frozen?.t));
 const w=weeks[week],prev=weeks[Math.max(0,week-1)];
 const at=(wk:any)=>{const m=new Map<number,number>();for(const c of wk.cities)m.set(c.i,c.listeners);return m;};
 const now=useMemo(()=>at(w),[w]),then=useMemo(()=>at(prev),[prev]);
 const cities=S.WORLD_CITIES.map((c:any,i:number)=>({...c,i,listeners:(then.get(i)||0)+((now.get(i)||0)-(then.get(i)||0))*t})).filter((c:any)=>c.listeners>0);
 const max=Math.max(1,...weeks[weeks.length-1].cities.map((c:any)=>c.listeners));
 const ranked=[...cities].sort((a,b)=>b.listeners-a.listeners),top=ranked.slice(0,5);
 const monthly=prev.monthly+(w.monthly-prev.monthly)*t;
 const countries=new Set(cities.filter((c:any)=>c.listeners>max*.02).map((c:any)=>c.country)).size;
 const mapW=width,mapH=mapW/S.WORLD_MAP_ASPECT;
 return <Screen eyebrow="WHERE PEOPLE LISTEN" onClose={onClose} onReplay={()=>setReplay(r=>r+1)} colors={['#060912','#0b1226','#05070e']} eyebrowColor="#9fb4ff">
  <ScrollView contentContainerStyle={{paddingBottom:28,gap:14}}>
   <View style={{paddingHorizontal:20,gap:4}}>
    <Text translate={false} style={sh.title}>{artist}</Text>
    <View style={{flexDirection:'row',alignItems:'flex-end',gap:10}}><Odometer value={monthly} size={30}/><Text style={[sh.statLabel,{paddingBottom:6}]}>MONTHLY LISTENERS</Text></View>
    <Text style={sh.sub}>{countries} {countries===1?'country':'countries'} · week of {w.label}</Text>
   </View>
   <DotMap kind="world" width={mapW} aspect={S.WORLD_MAP_ASPECT} tint="#1f2a52">
    {cities.map((c:any)=>{const k=Math.sqrt(c.listeners/max),r=2.5+k*12,color=HEAT[Math.min(4,Math.floor(k*5))];
     return <City key={c.i} x={c.x*mapW} y={c.y*mapH} r={r} color={color} label={top[0]?.i===c.i||(top[1]?.i===c.i&&Math.abs(top[1].x-top[0].x)*mapW>70)?c.city:undefined}/>;})}
   </DotMap>
   <WeekPills labels={weeks.map((x:any)=>x.label)} active={week} onPick={setWeek} color="#9fb4ff" pad={20}/>
   <View style={{marginHorizontal:20,gap:8}}>
    <DeparturesBoard rows={top.map((c:any,i:number)=>({rank:i+1,city:c.city,code:c.country,value:num(c.listeners),share:c.listeners/top[0].listeners}))}/>
    <Text style={st.foot}>About {compact(ranked.reduce((a,c)=>a+c.listeners,0))} of your listeners live in these {ranked.length} cities.</Text>
   </View>
  </ScrollView>
 </Screen>;
}

function City({x,y,r,color,label}:{x:number;y:number;r:number;color:string;label?:string}){
 const pulse=usePulse(2400+((x*11+y*5)%1000));
 return <View pointerEvents="none" style={{position:'absolute',left:x-r*1.6,top:y-r*1.6,width:r*3.2,height:r*3.2,alignItems:'center',justifyContent:'center'}}>
  <Animated.View style={{position:'absolute',width:r*3.2,height:r*3.2,borderRadius:r*1.6,backgroundColor:color,opacity:pulse.interpolate({inputRange:[0,1],outputRange:[.22,0]}),transform:[{scale:pulse.interpolate({inputRange:[0,1],outputRange:[.4,1]})}]}}/>
  <View style={{position:'absolute',width:r*2,height:r*2,borderRadius:r,backgroundColor:color,opacity:.28}}/>
  <View style={{width:Math.max(3,r*.75),height:Math.max(3,r*.75),borderRadius:r,backgroundColor:'#fff',opacity:.95,shadowColor:color,shadowOpacity:1,shadowRadius:6}}/>
  {label?<View style={{position:'absolute',top:r*1.6+r*.9,width:140,alignItems:'center'}}><Text translate={false} numberOfLines={1} style={st.label}>{label}</Text></View>:null}
 </View>;
}

const st=StyleSheet.create({
 cardTitle:{fontSize:13,fontWeight:'900',color:'#e9e3ff',letterSpacing:.4},
 row:{flexDirection:'row',alignItems:'center',gap:10},rank:{width:18,fontSize:17,fontWeight:'900',color:'#9fb4ff',textAlign:'center'},
 city:{fontSize:14,fontWeight:'800',color:'#fff'},count:{fontSize:13,fontWeight:'800',color:'#c9c2e6',fontVariant:['tabular-nums']},
 track:{height:6,borderRadius:3,backgroundColor:'#ffffff12',overflow:'hidden'},fill:{height:6,borderRadius:3},
 foot:{fontSize:12,color:'#8f87ad'},
 label:{position:'absolute',paddingHorizontal:6,paddingVertical:2,borderRadius:8,overflow:'hidden',backgroundColor:'#05070ecc',fontSize:10,fontWeight:'900',color:'#fff'},
});
