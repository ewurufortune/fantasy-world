import {useEffect,useMemo,useRef,useState} from 'react';
import {BackArrow} from '../ui';
import {Animated,Easing,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {LinearGradient} from '../../RoundedLinearGradient';
import Text from '../../CampaignText';
import Cover from '../../MusicCover';
import {tapHaptic} from '../../haptics';
import {CountUp,Rise,useReducedMotion} from './fx';
import * as M from '../../../strategy/classic-chart-moments.js';
import {b} from './billboard';

// Chart run graph: weekly positions as a line (#1 at the top), the peak starred,
// weeks at #1 shaded gold and weekly units as faint bars underneath.

type Point={week:number;position:number|null;units:number;when?:string;whenShort?:string};
export type Run={id:string;name:string;type:string;chart:string;limit:number;points:Point[];peak:number|null;debut:number|null;weeksOnChart:number;weeksAtPeak:number;weeksAtOne:number;current:number|null;totalUnits:number;bestWeek:number};

const SCALES=[10,20,40,60,100,150,200];
const LEFT=30,TOP=26,BOTTOM=24,RIGHT=14;
export function ChartRunGraph({run,height=220,animate=true,selected,onSelect}:{run:Run;height?:number;animate?:boolean;selected?:number|null;onSelect?:(i:number)=>void}){
 const [w,setW]=useState(0),reduced=useReducedMotion();
 const pts=run.points,n=pts.length;
 const worst=Math.max(1,...pts.map(p=>p.position||0));
 const yMax=SCALES.find(v=>v>=worst)||run.limit;
 const plotW=Math.max(1,w-LEFT-RIGHT),plotH=height-TOP-BOTTOM;
 const step=n>1?plotW/(n-1):0;
 const x=(i:number)=>LEFT+(n>1?i*step:plotW/2);
 const y=(pos:number)=>TOP+(pos-1)/(yMax-1)*plotH;
 const ticks=yMax<=10?[1,5,10]:[1,...[.25,.5,.75,1].map(f=>Math.round(yMax*f))];
 const maxUnits=Math.max(1,...pts.map(p=>p.units||0));
 const draw=useRef(new Animated.Value(animate&&!reduced?0:1)).current;
 useEffect(()=>{if(!w)return;if(!animate||reduced){draw.setValue(1);return;}draw.setValue(0);Animated.timing(draw,{toValue:1,duration:Math.min(2200,500+n*110),easing:Easing.inOut(Easing.cubic),useNativeDriver:true}).start();},[w,run.id,n,reduced]);
 const peakIndex=run.peak?pts.findIndex(p=>p.position===run.peak):-1;
 // Contiguous runs at #1 get a gold band and a label.
 const bands=useMemo(()=>{const out:{from:number;to:number}[]=[];pts.forEach((p,i)=>{if(p.position===1){const lastBand=out[out.length-1];if(lastBand&&lastBand.to===i-1)lastBand.to=i;else out.push({from:i,to:i});}});return out;},[pts]);
 const at=(i:number)=>n>1?i/(n-1):1;
 const labelEvery=Math.max(1,Math.ceil(n/7));
 return <View onLayout={e=>setW(e.nativeEvent.layout.width)} style={{height}} accessible accessibilityLabel={`${run.chart} chart run for ${run.name}. Debuted at ${run.debut?`number ${run.debut}`:'off chart'}, peaked at ${run.peak?`number ${run.peak}`:'off chart'}, ${run.weeksOnChart} weeks on chart${run.weeksAtOne?`, ${run.weeksAtOne} weeks at number 1`:''}.`}>
  {w?<>
   {ticks.map(t=><View key={t} style={[g.grid,{top:y(t)}]}><Text style={g.tick}>#{t}</Text></View>)}
   {/* weekly units, faint */}
   {pts.map((p,i)=>{const h=(p.units||0)/maxUnits*plotH*.42;return <Animated.View key={`u${i}`} style={[g.unitBar,{left:x(i)-Math.max(2,Math.min(10,step*.28)),width:Math.max(4,Math.min(20,step*.56)),height:h,top:TOP+plotH-h,opacity:draw.interpolate({inputRange:[0,Math.min(.99,at(i)*.9+.05),1],outputRange:[0,.9,.9]})}]}/>;})}
   {bands.map((b,i)=>{const left=x(b.from)-(n>1?step/2:14),right=x(b.to)+(n>1?step/2:14),width=right-left,weeks=b.to-b.from+1;
    return <Animated.View key={`b${i}`} style={[g.band,{left:Math.max(LEFT-6,left),width:Math.min(width,w-RIGHT-Math.max(LEFT-6,left)+6),opacity:draw.interpolate({inputRange:[0,Math.min(.99,at(b.from)),1],outputRange:[0,1,1]})}]}>
     <Text numberOfLines={1} style={g.bandText}>{weeks>1||width>48?`${weeks} WK${weeks>1?'S':''} AT #1`:'#1'}</Text>
    </Animated.View>;})}
   {/* line segments */}
   {pts.slice(1).map((p,i)=>{const a=pts[i];if(!a.position||!p.position)return null;
    const x1=x(i),y1=y(a.position),x2=x(i+1),y2=y(p.position),len=Math.hypot(x2-x1,y2-y1),ang=Math.atan2(y2-y1,x2-x1);
    const s0=at(i),s1=at(i+1);
    return <Animated.View key={`s${i}`} style={[g.seg,{left:x1,top:y1-1.75,width:len,transformOrigin:'0% 50%',transform:[{rotate:`${ang}rad`},{scaleX:draw.interpolate({inputRange:[0,s0,Math.max(s0+.0001,s1),1],outputRange:[0.0001,0.0001,1,1],extrapolate:'clamp'})}]}]}/>;})}
   {/* off-chart weeks */}
   {pts.map((p,i)=>!p.position?<View key={`o${i}`} style={[g.off,{left:x(i)-4,top:TOP+plotH+4}]}/>:null)}
   {/* dots */}
   {pts.map((p,i)=>{if(!p.position)return null;const isPeak=i===peakIndex,isLast=i===n-1,sel=selected===i,size=isPeak?14:sel?12:8;
    return <Animated.View key={`d${i}`} style={{position:'absolute',left:x(i)-size/2,top:y(p.position)-size/2,width:size,height:size,borderRadius:size/2,backgroundColor:isPeak||p.position===1?'#00ed9b':sel?'#fff':isLast?'#4f7bff':'#ffffff',borderWidth:isPeak||sel?2:0,borderColor:'#080808',transform:[{scale:draw.interpolate({inputRange:[0,Math.min(.98,at(i)),Math.min(.99,at(i)+.02),1],outputRange:[0,0,1,1],extrapolate:'clamp'})}]}}/>;})}
   {peakIndex>=0?<Animated.View pointerEvents="none" style={[g.peak,{left:Math.min(Math.max(4,x(peakIndex)-36),w-76),top:Math.max(0,y(run.peak!)-30),opacity:draw.interpolate({inputRange:[0,Math.min(.99,at(peakIndex)),1],outputRange:[0,1,1]})}]}><Text style={g.peakText}>★ PEAK #{run.peak}</Text></Animated.View>:null}
   {pts.map((p,i)=>i%labelEvery===0||i===n-1?<Text key={`x${i}`} style={[g.xLabel,{left:x(i)-14,top:height-16}]}>W{i+1}</Text>:null)}
   {onSelect?pts.map((p,i)=><Pressable key={`t${i}`} accessibilityRole="button" accessibilityLabel={`${p.when||`Week ${i+1}`}: ${p.position?`number ${p.position}`:'off chart'}, ${M.compact(p.units)}`} onPress={()=>{tapHaptic('selection');onSelect(i);}} style={{position:'absolute',left:x(i)-Math.max(10,step/2),width:Math.max(20,step),top:0,bottom:0}}/>):null}
  </>:null}
 </View>;
}

// Compact card for a release screen.
export function ChartRunCard({run,onPress}:{run:Run;onPress?:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={`Open the ${run.chart} chart run`} disabled={!onPress} onPress={()=>{tapHaptic();onPress?.();}} style={({pressed})=>({transform:[{scale:pressed?.985:1}]})}>
  <LinearGradient colors={['#080808','#161616']} style={g.card}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
    <View style={{flexDirection:'row',alignItems:'baseline',gap:8}}><Text style={[b.brand,{fontSize:18}]}>billboard</Text><Text style={g.cardKicker}>{run.chart.toUpperCase()} CHART RUN</Text></View>
    {onPress?<Text style={g.more}>Details ›</Text>:null}
   </View>
   <ChartRunGraph run={run} height={150}/>
   <View style={g.stats}>
    <Big label="DEBUT" value={run.debut?`#${run.debut}`:'—'}/><Big label="PEAK" value={run.peak?`#${run.peak}`:'—'} gold/><Big label="WEEKS" value={String(run.weeksOnChart)}/><Big label="AT #1" value={String(run.weeksAtOne)} gold={run.weeksAtOne>0}/>
   </View>
  </LinearGradient>
 </Pressable>;
}
const Big=({label,value,gold}:{label:string;value:string;gold?:boolean})=><View style={{flex:1,alignItems:'center'}}><Text numberOfLines={1} adjustsFontSizeToFit style={[g.bigValue,gold&&{color:'#00ed9b'}]}>{value}</Text><Text style={g.bigLabel}>{label}</Text></View>;

// Full screen: the graph, tap a week for its numbers, then the week-by-week run.
export function ChartRunScreen({game,id,back}:{game:any;id:string;back?:()=>void}){
 const run:Run|null=M.chartRun(game,id);
 const [sel,setSel]=useState<number|null>(null);
 if(!run)return <View style={{padding:12,flexDirection:'row',alignItems:'center',gap:6}}><BackArrow onPress={back}/><Text style={{flex:1,color:'#555555'}}>This release has no chart run.</Text></View>;
 if(!run.points.length)return <View style={{padding:24,alignItems:'center',gap:8}}><View style={{alignSelf:'stretch'}}><BackArrow onPress={back}/></View><Text style={{fontSize:40}}>⏳</Text><Text style={{fontWeight:'900',color:'#080808',fontSize:16}}>Your chart run starts next week</Text><Text style={{color:'#555555',textAlign:'center'}}>The {run.chart} is published at the end of each tracking week.</Text></View>;
 const i=sel??run.points.length-1,p=run.points[i],prev=run.points[i-1];
 const kind=run.type==='Album'?'album':'track',unit=run.type==='Album'?'units':'chart points';
 return <ScrollView contentContainerStyle={{padding:12,gap:12,paddingBottom:30}}>
  <LinearGradient colors={['#080808','#121212','#1c1c1c']} style={[g.card,{padding:16,gap:14}]}>
   <View style={{flexDirection:'row',gap:12,alignItems:'center'}}>
    <BackArrow onPress={back} color="#fff"/>
    <Cover item={{id:run.id,name:run.name,kind}} size={64}/>
    <View style={{flex:1}}><Text style={[b.brand,{fontSize:20}]}>billboard</Text><Text style={g.cardKicker}>{run.chart.toUpperCase()} CHART RUN</Text><Text numberOfLines={2} style={g.title}>{run.name}</Text>
     <Text style={g.sub}>{run.current?`#${run.current} this week`:'Off the chart this week'} · {run.weeksOnChart} week{run.weeksOnChart===1?'':'s'} on chart</Text></View>
   </View>
   <ChartRunGraph run={run} height={250} selected={i} onSelect={setSel}/>
   <Rise key={i} distance={6}><View style={g.weekBox}>
    <View style={{flex:1}}><Text style={g.weekLabel}>{(p.when||`Week ${i+1}`).toUpperCase()} · WEEK {i+1} ON CHART</Text><Text style={g.weekPos}>{p.position?`#${p.position}`:'Off chart'}</Text></View>
    <View style={{alignItems:'flex-end'}}><Text style={g.weekUnits}>{M.compact(p.units)}</Text><Text style={g.weekLabel}>{unit}{prev&&prev.units?` · ${p.units>=prev.units?'+':''}${Math.round((p.units/prev.units-1)*100)}%`:''}</Text></View>
   </View></Rise>
   <View style={g.stats}>
    <Big label="DEBUT" value={run.debut?`#${run.debut}`:'—'}/><Big label="PEAK" value={run.peak?`#${run.peak}`:'—'} gold/><Big label="WKS AT PEAK" value={String(run.weeksAtPeak)}/><Big label="AT #1" value={String(run.weeksAtOne)} gold={run.weeksAtOne>0}/>
   </View>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline'}}>
    <Text style={g.sub}>Total</Text><CountUp value={run.totalUnits} format={n=>`${M.compact(n)} ${unit}`} style={[g.weekUnits,{fontSize:20}]}/>
   </View>
  </LinearGradient>
  <View style={g.table}>
   <View style={[g.tr,{borderTopWidth:0,backgroundColor:'#101010'}]}><Text style={[g.th,{width:96}]}>WEEK</Text><Text style={[g.th,{flex:1}]}>POSITION</Text><Text style={[g.th,{width:90,textAlign:'right'}]}>{unit.toUpperCase()}</Text></View>
   {run.points.map((q,k)=>{const before=run.points[k-1]?.position,mv=!q.position?'OFF':!before?(k===0?'NEW':'RE'):q.position<before?`▲${before-q.position}`:q.position>before?`▼${q.position-before}`:'—';
    return <Pressable key={k} onPress={()=>{tapHaptic('selection');setSel(k);}} style={[g.tr,k===i&&{backgroundColor:'#eff7ff'},q.position===1&&{backgroundColor:k===i?'#d6f9ec':'#effdf7'}]}>
     <Text numberOfLines={1} style={[g.td,{width:96}]}>{q.whenShort||`W${k+1}`}</Text>
     <View style={{flex:1,flexDirection:'row',gap:8,alignItems:'center'}}><Text numberOfLines={1} style={[g.td,{fontWeight:'900',color:'#080808',minWidth:44}]}>{q.position?`#${q.position}`:'—'}</Text><Text style={[g.mv,{color:mv.startsWith('▲')?'#00bd78':mv.startsWith('▼')?'#ef414a':mv==='NEW'||mv==='RE'?'#164bee':'#999999'}]}>{mv}</Text>{q.position===run.peak?<Text style={g.peakTag}>PEAK</Text>:null}</View>
     <Text style={[g.td,{width:90,textAlign:'right'}]}>{M.compact(q.units)}</Text>
    </Pressable>;})}
  </View>
 </ScrollView>;
}

const g=StyleSheet.create({
 grid:{position:'absolute',left:LEFT,right:RIGHT,height:1,backgroundColor:'#ffffff14'},
 tick:{position:'absolute',left:-LEFT,width:LEFT-5,top:-7,textAlign:'right',fontSize:9,fontWeight:'800',color:'#8a8a8a'},
 unitBar:{position:'absolute',borderTopLeftRadius:3,borderTopRightRadius:3,backgroundColor:'#ffffff26'},
 band:{position:'absolute',top:4,bottom:BOTTOM-4,backgroundColor:'#00ed9b1f',borderRadius:8,borderWidth:1,borderColor:'#00ed9b55',alignItems:'center',paddingTop:3},
 bandText:{fontSize:8,fontWeight:'900',color:'#00ed9b',letterSpacing:.8},
 seg:{position:'absolute',height:3.5,borderRadius:2,backgroundColor:'#ffffff'},
 off:{position:'absolute',width:8,height:2,borderRadius:1,backgroundColor:'#ef414a'},
 peak:{position:'absolute',width:72,alignItems:'center',paddingVertical:3,borderRadius:8,backgroundColor:'#00ed9b'},
 peakText:{fontSize:9,fontWeight:'900',color:'#081b13',letterSpacing:.4},
 xLabel:{position:'absolute',width:28,textAlign:'center',fontSize:9,fontWeight:'700',color:'#8a8a8a'},
 card:{borderRadius:4,padding:12,gap:8,overflow:'hidden'},
 cardKicker:{color:'#bdbdbd',fontSize:9,fontWeight:'900',letterSpacing:1.8},more:{color:'#00ed9b',fontSize:12,fontWeight:'800'},
 title:{color:'#fff',fontSize:20,fontWeight:'900'},sub:{color:'#a8a8a8',fontSize:12,fontWeight:'600'},
 stats:{flexDirection:'row',borderTopWidth:1,borderColor:'#ffffff1a',paddingTop:8},
 bigValue:{color:'#fff',fontSize:18,fontWeight:'900'},bigLabel:{color:'#8a8a8a',fontSize:8,fontWeight:'900',letterSpacing:1,marginTop:1},
 weekBox:{flexDirection:'row',alignItems:'center',padding:12,borderRadius:14,backgroundColor:'#ffffff12',borderWidth:1,borderColor:'#ffffff1f'},
 weekLabel:{color:'#a8a8a8',fontSize:10,fontWeight:'800',letterSpacing:1},weekPos:{color:'#fff',fontSize:26,fontWeight:'900'},weekUnits:{color:'#fff',fontSize:22,fontWeight:'900'},
 table:{borderRadius:4,backgroundColor:'#ffffff',borderWidth:1,borderColor:'#dddddd',overflow:'hidden'},
 tr:{flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingVertical:9,borderTopWidth:1,borderColor:'#eeeeee'},
 th:{fontSize:9,fontWeight:'900',letterSpacing:1,color:'#ffffff'},td:{fontSize:13,color:'#111111'},mv:{fontSize:11,fontWeight:'900'},
 peakTag:{fontSize:8,fontWeight:'900',color:'#081b13',backgroundColor:'#00ed9b',paddingHorizontal:5,paddingVertical:2,borderRadius:4,overflow:'hidden'},
});
