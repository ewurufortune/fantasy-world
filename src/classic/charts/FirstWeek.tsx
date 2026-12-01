import {useEffect,useRef,useState} from 'react';
import {BackArrow} from '../ui';
import {Animated,Easing,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {LinearGradient} from '../../RoundedLinearGradient';
import Text from '../../CampaignText';
import Cover from '../../MusicCover';
import {tapHaptic} from '../../haptics';
import {CountUp,Rise,SplitBar,SPLIT_COLORS,useReducedMotion} from './fx';
import * as M from '../../../strategy/classic-chart-moments.js';
import {b} from './billboard';

// First-week tracker: daily projections from release day to Thursday's final number,
// a narrowing range chart, and the pure / stream / track split stan accounts post.

type Day={key:string;label:string;title:string;low:number;high:number;mid:number;change:number|null};
export type Tracker={cumulative?:boolean;id:string;name:string;type:string;chart:string;days:Day[];final:Day;split:{key:string;label:string;share:number;value:number}[];position:number|null;headline:string;outlook:string};

function RangeChart({days,height=150,animate=true}:{days:Day[];height?:number;animate?:boolean}){
 const reduced=useReducedMotion(),grow=useRef(days.map(()=>new Animated.Value(animate&&!reduced?0:1))).current;
 useEffect(()=>{if(!animate||reduced)return;Animated.stagger(170,grow.map(v=>Animated.spring(v,{toValue:1,friction:7,tension:60,useNativeDriver:true}))).start();},[]);
 const lo=Math.min(...days.map(d=>d.low))*.94,hi=Math.max(...days.map(d=>d.high))*1.03,span=Math.max(1,hi-lo);
 const y=(v:number)=>(1-(v-lo)/span)*(height-30);
 return <View style={{height,flexDirection:'row',alignItems:'stretch',gap:6}}>
  {days.map((d,i)=>{const top=y(d.high),bottom=y(d.low),final=i===days.length-1;
   return <View key={d.key} style={{flex:1,alignItems:'center'}}>
    <View style={{height:height-30,width:'100%',alignItems:'center'}}>
     <View style={[f.guide,{top:0,bottom:0}]}/>
     <Animated.View style={{position:'absolute',top,height:Math.max(6,bottom-top),width:final?26:20,borderRadius:13,overflow:'hidden',opacity:grow[i],transform:[{scaleY:grow[i]}]}}>
      <LinearGradient colors={final?['#7ff7cb','#00ed9b','#00c582']:['#ffffff','#bdbdbd']} style={{flex:1}}/>
     </Animated.View>
     <Animated.View style={[f.mid,{top:y(d.mid)-4,opacity:grow[i]},final&&{backgroundColor:'#080808',borderColor:'#fff'}]}/>
    </View>
    <Text style={[f.dayLabel,final&&{color:'#00ed9b'}]}>{d.label}</Text>
    <Text style={[f.dayValue,final&&{color:'#fff'}]}>{M.compact(d.mid)}</Text>
   </View>;})}
 </View>;
}

export function FirstWeekCard({tracker,onPress}:{tracker:Tracker;onPress?:()=>void}){
 const t=tracker;
 return <Pressable accessibilityRole="button" accessibilityLabel={`${t.headline}. ${t.outlook}. Open the first-week tracker`} disabled={!onPress} onPress={()=>{tapHaptic();onPress?.();}} style={({pressed})=>({transform:[{scale:pressed?.985:1}]})}>
  <LinearGradient colors={['#080808','#161616']} style={f.card}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:6}}><Text style={[b.brand,{fontSize:18}]}>billboard</Text><View style={f.live}/><Text style={f.kicker}>FIRST-WEEK TRACKER</Text></View>
    {onPress?<Text style={f.more}>Details ›</Text>:null}
   </View>
   <Text style={f.range}>{M.compact(t.final.low)}–{M.compact(t.final.high)}</Text>
   <Text style={f.sub}>{t.type==='Album'?'projected first-week units':'projected first-week chart points'} · {t.outlook}</Text>
   <SplitBar split={t.split} height={10}/>
  </LinearGradient>
 </Pressable>;
}

export function FirstWeekScreen({game,id,back}:{game:any;id:string;back?:()=>void}){
 // The projection runs next week on a copy, so keep it to one run per visit.
 const [tracker]=useState<Tracker|null>(()=>M.firstWeek(game,id));
 if(!tracker)return <View style={{padding:12,flexDirection:'row',alignItems:'center',gap:6}}><BackArrow onPress={back}/><Text style={{flex:1,color:'#555555'}}>Nothing is tracking right now.</Text></View>;
 const t=tracker,kind=t.type==='Album'?'album':'track',unit=t.type==='Album'?'units':'chart points';
 return <ScrollView contentContainerStyle={{padding:12,gap:12,paddingBottom:30}}>
  <LinearGradient colors={['#080808','#121212','#1c1c1c']} style={[f.card,{padding:16,gap:14}]}>
   <View style={{flexDirection:'row',gap:12,alignItems:'center'}}>
    <BackArrow onPress={back} color="#fff"/>
    <Cover item={{id:t.id,name:t.name,kind}} size={64}/>
    <View style={{flex:1}}>
     <Text style={[b.brand,{fontSize:20}]}>billboard</Text>
     <View style={{flexDirection:'row',alignItems:'center',gap:6}}><View style={f.live}/><Text style={f.kicker}>FIRST-WEEK TRACKER · {t.chart.toUpperCase()}</Text></View>
     <Text numberOfLines={2} style={f.title}>{t.name}</Text>
     <Text style={f.sub}>Tracking week: Friday to Thursday</Text>
    </View>
   </View>
   <View style={{alignItems:'center',gap:2}}>
    <Text style={f.kicker}>PROJECTED</Text>
    <View style={{flexDirection:'row',alignItems:'baseline',gap:6}}>
     <CountUp value={t.final.low} format={M.compact} style={f.big} duration={1100}/><Text style={[f.big,{color:'#a8a8a8'}]}>–</Text><CountUp value={t.final.high} format={M.compact} style={f.big} duration={1300}/>
    </View>
    <Text style={f.sub}>{unit} in week one</Text>
    <View style={[f.outlook,t.position===1&&{backgroundColor:'#00ed9b'}]}><Text style={[f.outlookText,t.position===1&&{color:'#081b13'}]}>{t.position===1?'👑 ':''}{t.outlook}</Text></View>
   </View>
   <RangeChart days={t.days}/>
  </LinearGradient>

  <Rise delay={250}><View style={f.panel}>
   <Text style={f.panelTitle}>How the {unit} break down</Text>
   <View style={{backgroundColor:'#141414',borderRadius:12,padding:10,gap:8}}>
    <SplitBar split={t.split} height={16} delay={400}/>
    {t.split.map(x=><View key={x.key} style={{flexDirection:'row',alignItems:'center',gap:8}}>
     <View style={{width:10,height:10,borderRadius:3,backgroundColor:SPLIT_COLORS[x.key]}}/>
     <Text style={{flex:1,color:'#eeeeee',fontSize:13,fontWeight:'700'}}>{x.label}</Text>
     <Text style={{color:'#fff',fontSize:14,fontWeight:'900'}}>{M.compact(x.value)}</Text>
     <Text style={{color:'#8a8a8a',fontSize:12,fontWeight:'800',width:38,textAlign:'right'}}>{Math.round(x.share*100)}%</Text>
    </View>)}
   </View>
   {t.type==='Album'?<Text style={f.note}>Pure sales are copies bought outright. Stream units count about 1,000 paid or 2,500 free plays as one album. Track units count 10 song downloads as one album.</Text>
    :<Text style={f.note}>The Hot 100 blends streams, radio audience and downloads. Radio climbs slowly, so it grows in later weeks.</Text>}
  </View></Rise>

  <Rise delay={450}><View style={f.panel}>
   <Text style={f.panelTitle}>Daily updates</Text>
   {[...t.days].reverse().map((d,i)=>{const up=(d.change??0)>=0;return <View key={d.key} style={[f.update,i===0&&{borderColor:'#164bee',backgroundColor:'#eef2fc'}]}>
    <View style={[f.dayChip,i===0&&{backgroundColor:'#164bee'}]}><Text style={[f.dayChipText,i===0&&{color:'#fff'}]}>{d.label.toUpperCase()}</Text></View>
    <View style={{flex:1}}><Text style={f.updateTitle}>{d.title}</Text><Text style={f.updateBody}>{M.compact(d.low)}–{M.compact(d.high)} {unit}</Text></View>
    {t.cumulative?(()=>{const k=t.days.findIndex(x=>x.key===d.key),prev=t.days[k-1];return <Text style={[f.change,{color:'#00bd78'}]}>+{M.compact(prev?d.mid-prev.mid:d.mid)}</Text>;})()
     :d.change!=null?<Text style={[f.change,{color:up?'#00bd78':'#ef414a'}]}>{up?'▲':'▼'} {Math.abs(Math.round(d.change*100))}%</Text>:<Text style={[f.change,{color:'#999999'}]}>first</Text>}
   </View>;})}
   <Text style={f.note}>Marketing campaigns you run before Next Week move these numbers. The chart is revealed when the week ends.</Text>
  </View></Rise>
 </ScrollView>;
}

const f=StyleSheet.create({
 card:{borderRadius:4,padding:12,gap:6,overflow:'hidden'},
 live:{width:7,height:7,borderRadius:4,backgroundColor:'#ef414a'},
 kicker:{color:'#bdbdbd',fontSize:9,fontWeight:'900',letterSpacing:1.6},more:{color:'#00ed9b',fontSize:12,fontWeight:'800'},
 range:{color:'#fff',fontSize:28,fontWeight:'900',letterSpacing:-.5},
 title:{color:'#fff',fontSize:20,fontWeight:'900'},sub:{color:'#a8a8a8',fontSize:12,fontWeight:'600'},
 big:{color:'#fff',fontSize:40,fontWeight:'900',letterSpacing:-1.5},
 outlook:{marginTop:8,paddingHorizontal:12,paddingVertical:6,borderRadius:14,backgroundColor:'#ffffff1c'},outlookText:{color:'#fff',fontSize:12,fontWeight:'900'},
 guide:{position:'absolute',width:1,backgroundColor:'#ffffff14'},
 mid:{position:'absolute',width:8,height:8,borderRadius:4,backgroundColor:'#fff',borderWidth:1.5,borderColor:'#080808'},
 dayLabel:{color:'#bdbdbd',fontSize:10,fontWeight:'900',marginTop:6,letterSpacing:1},dayValue:{color:'#8a8a8a',fontSize:10,fontWeight:'800'},
 panel:{borderRadius:4,backgroundColor:'#ffffff',borderWidth:1,borderColor:'#dddddd',padding:12,gap:10},
 panelTitle:{fontSize:15,fontWeight:'900',color:'#080808'},
 note:{fontSize:11,lineHeight:16,color:'#555555'},
 update:{flexDirection:'row',alignItems:'center',gap:10,padding:10,borderRadius:12,borderWidth:1,borderColor:'#eeeeee',backgroundColor:'#fff'},
 dayChip:{width:40,paddingVertical:6,borderRadius:8,backgroundColor:'#eeeeee',alignItems:'center'},dayChipText:{fontSize:10,fontWeight:'900',color:'#333333',letterSpacing:.8},
 updateTitle:{fontSize:13,fontWeight:'800',color:'#080808'},updateBody:{fontSize:12,color:'#555555'},change:{fontSize:12,fontWeight:'900'},
});
