import {useEffect,useMemo,useState} from 'react';
import {AccessibilityInfo,StyleSheet,View,useWindowDimensions} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import Text from './CampaignText';
import TapToContinue from './TapToContinue';
import {sound} from './audio';
import {presaleHeadline} from './strategy/ticket-presale.mjs';
const GOLD='#ffd36e',PINK='#ff7eb6',SEAT='#2fc9d6';
type Seat={x:number;y:number;section:number;rank:number};
const noise=(n:number)=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x);};
// Seats closest to the stage sell first, with a little noise so the room fills unevenly.
function rankSeats(seats:Omit<Seat,'rank'>[],stage:{x:number;y:number}){
 const out:Seat[]=[];
 for(let section=0;section<3;section++){
  const group=seats.filter(p=>p.section===section);
  const order=group.map((p,i)=>({p,d:Math.hypot(p.x-stage.x,(p.y-stage.y)*1.3)+noise(i+section*999)*16})).sort((a,b)=>a.d-b.d);
  order.forEach(({p},i)=>out.push({...p,rank:(i+.5)/order.length}));
 }
 return out;
}
function arcRows(cx:number,cy:number,r0:number,rows:number,gap:number,span:number,section:number,aisles:number[]){
 const seats:Omit<Seat,'rank'>[]=[];
 for(let row=0;row<rows;row++){const r=r0+row*gap,count=Math.floor(r*span*2/gap);
  for(let i=0;i<=count;i++){const a=-span+i*(span*2/count);if(aisles.some(x=>Math.abs(a-x)<gap*.7/r))continue;seats.push({x:cx+Math.sin(a)*r,y:cy+Math.cos(a)*r,section});}}
 return seats;
}
// Oval rows around the floor, flattened for a tilted view, open at the top for the stage.
function ringRows(cx:number,cy:number,rx:number,ry:number,rows:number,gap:number,section:number,stageGap:number){
 const seats:Omit<Seat,'rank'>[]=[];
 for(let row=0;row<rows;row++){const a=rx+row*gap,b=ry+row*gap*.72,count=Math.floor(Math.PI*(a+b)/gap);
  for(let i=0;i<count;i++){const t=i/count*Math.PI*2;if(Math.abs(Math.atan2(Math.sin(t),Math.cos(t)))<stageGap)continue;if(i%Math.max(8,Math.floor(count/10))===0)continue;seats.push({x:cx+Math.sin(t)*a,y:cy-Math.cos(t)*b,section});}}
 return seats;
}
function grid(x0:number,y0:number,w:number,h:number,gap:number,section:number,taper=0){
 const seats:Omit<Seat,'rank'>[]=[];
 for(let y=0;y<=h;y+=gap){const inset=taper*(1-y/h),cols=Math.floor((w-inset*2)/gap);for(let i=0;i<=cols;i++)seats.push({x:x0+inset+(w-inset*2-cols*gap)/2+i*gap,y:y0+y,section});}
 return seats;
}
export function seatMap(layout:string,w:number,h:number){
 const cx=w/2,g=Math.max(7,w/40);
 if(layout==='club'){
  const stage={x:cx,y:h*.12};
  return {stage,stageSize:{w:w*.42,h:h*.1},seats:rankSeats([...grid(w*.14,h*.25,w*.72,h*.42,g,0,w*.08),...arcRows(cx,-h*.55,h*1.33,4,g,.42,1,[0])],stage)};
 }
 if(layout==='theatre'){
  const stage={x:cx,y:h*.1};
  return {stage,stageSize:{w:w*.36,h:h*.09},seats:rankSeats([...arcRows(cx,-h*.08,h*.32,5,g,.62,0,[-.22,.22]),...arcRows(cx,-h*.08,h*.32+6*g,7,g,.68,1,[-.22,.22]),...arcRows(cx,-h*.08,h*.32+14*g,5,g,.72,2,[-.25,.25])],stage)};
 }
 const stadium=layout==='stadium',fg=stadium?g*.8:g,cy=h*.53;
 const floorW=w*(stadium?.3:.26),floorH=h*(stadium?.3:.24),stage={x:cx,y:cy-floorH/2-fg*1.6};
 const seats=[...grid(cx-floorW/2,cy-floorH/2,floorW,floorH,fg,0),
  ...ringRows(cx,cy,floorW/2+fg*2.4,floorH/2+fg*2.4,stadium?5:4,fg,1,.62),
  ...ringRows(cx,cy,floorW/2+fg*(stadium?8.2:7.2),floorH/2+fg*(stadium?6.6:5.9),stadium?5:4,fg,2,.5)];
 return {stage,stageSize:{w:floorW*.9,h:fg*2.2},seats:rankSeats(seats.filter(p=>p.x>2&&p.x<w-2&&p.y>2&&p.y<h-2),stage)};
}
const ease=(t:number)=>1-Math.pow(1-t,3);
const percent=(v:number)=>`${Math.floor(v*100+1e-9)}%`;
const dayText=(days:number)=>days<=1?'Show is tomorrow night':`Show night in ${days} days`;
// Full-screen beat between weeks while tickets for the next show are on sale.
export default function TicketPresale({presale:p,artist,onContinue}:{presale:any;artist:string;onContinue:()=>void}){
 const {width}=useWindowDimensions(),mapW=Math.min(width-40,380),mapH=mapW*(['arena','stadium'].includes(p.layout)?.72:.62);
 const map=useMemo(()=>seatMap(p.layout,mapW,mapH),[p.layout,mapW,mapH]);
 const [k,setK]=useState(0);
 useEffect(()=>{
  let live=true,frame=0,last=0;
  AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(live&&value)setK(1);}).catch(()=>{});
  AccessibilityInfo.announceForAccessibility(`${percent(p.to)} of tickets sold for ${p.venue}.`);
  if(p.to>=1)sound('new-release');
  const start=Date.now(),tick=()=>{if(!live)return;const t=Math.min(1,(Date.now()-start-400)/1800);if(t>0&&(t===1||Date.now()-last>40)){last=Date.now();setK(c=>c===1?1:t);}if(t<1)frame=requestAnimationFrame(tick);};
  frame=requestAnimationFrame(tick);
  return()=>{live=false;cancelAnimationFrame(frame);};
 },[]);
 const e=ease(k),overall=p.from+(p.to-p.from)*e,soldNow=Math.round(p.before+(p.sold-p.before)*e);
 const fills=p.sections.map((x:any,i:number)=>p.fromSections[i].fill+(x.fill-p.fromSections[i].fill)*e);
 const soldOut=p.to>=1&&k>=1,headline=presaleHeadline(p);
 return <TapToContinue sceneKey={`presale-${p.id}`} onContinue={onContinue} style={{flex:1}}><StatusBar hidden/>
  <LinearGradient colors={['#121219','#1b1b27','#101016']} style={StyleSheet.absoluteFill}/>
  <SafeAreaView style={s.page}>
   <View style={s.header}>
    <Text style={s.eyebrow}>TICKET SALES</Text>
    <Text translate={false} numberOfLines={2} style={s.venue}>{p.venue}</Text>
    <Text style={s.meta}><Text translate={false} style={s.meta}>{artist}</Text> · {p.tourName}{p.stops>1?` · Show ${p.stop} of ${p.stops}`:''}</Text>
    <Text style={s.when}>{dayText(p.daysLeft)}</Text>
   </View>
   <View style={s.bigRow}>
    {soldOut?<Text numberOfLines={1} adjustsFontSizeToFit style={[s.big,{flex:1,color:GOLD,textShadowColor:'#ffd36e88'}]}>SOLD OUT</Text>:<><Text translate={false} style={s.big}>{percent(overall)}</Text>
    <View style={s.pill}><Text style={s.pillText}>{headline}</Text></View></>}
   </View>
   <View style={s.bar}><LinearGradient colors={[PINK,GOLD]} start={{x:0,y:0}} end={{x:1,y:0}} style={[s.barFill,{width:`${Math.min(100,overall*100)}%`}]}/></View>
   <View style={s.stats}>
    <View style={s.stat}><Text translate={false} style={s.statValue}>{soldNow.toLocaleString('en-US')}<Text translate={false} style={s.statDim}> / {p.capacity.toLocaleString('en-US')}</Text></Text><Text style={s.statLabel}>SOLD</Text></View>
    <View style={s.divider}/>
    <View style={s.stat}><Text translate={false} style={s.statValue}>+{Math.round(p.weekSales*e).toLocaleString('en-US')}</Text><Text style={s.statLabel}>THIS WEEK</Text></View>
   </View>
   <View style={{width:mapW,height:mapH,alignSelf:'center'}} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <View style={[s.stage,{left:map.stage.x-map.stageSize.w/2,top:map.stage.y-map.stageSize.h/2,width:map.stageSize.w,height:map.stageSize.h}]}><Text style={s.stageText}>STAGE</Text></View>
    {map.seats.map((seat,i)=>{const before=seat.rank<p.fromSections[seat.section].fill,sold=seat.rank<fills[seat.section];
     return <View key={i} style={[s.seat,{left:seat.x-2.5,top:seat.y-2.5,backgroundColor:before?PINK:sold?GOLD:SEAT}]}/>;})}
   </View>
   <View style={s.sections}>
    {p.sections.map((x:any,i:number)=>{const full=fills[i]>=.999;return <View key={x.name} style={s.sectionRow}>
     <View style={[s.dot,{backgroundColor:full?GOLD:'#e9dcf766'}]}/><Text style={s.sectionName}>{x.name}</Text>
     {full?<Text style={s.soldOut}>SOLD OUT</Text>:<Text translate={false} style={s.sectionPct}>{percent(fills[i])}</Text>}
    </View>;})}
    <View style={s.legend}><View style={[s.dot,{backgroundColor:PINK}]}/><Text style={s.legendText}>Sold before</Text><View style={[s.dot,{backgroundColor:GOLD,marginLeft:12}]}/><Text style={s.legendText}>Sold this week</Text><View style={[s.dot,{backgroundColor:SEAT,marginLeft:12}]}/><Text style={s.legendText}>Available</Text></View>
   </View>
   <Text style={s.hint}>Tap to continue</Text>
  </SafeAreaView>
 </TapToContinue>;
}
const s=StyleSheet.create({page:{flex:1,paddingHorizontal:20,paddingTop:28,gap:14},header:{gap:3},eyebrow:{fontSize:13,fontWeight:'900',letterSpacing:3,color:GOLD},venue:{fontSize:28,fontWeight:'900',color:'#fff'},meta:{fontSize:14,color:'#d9c8ec'},when:{fontSize:14,fontWeight:'800',color:PINK},
 bigRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:4},big:{fontSize:64,fontWeight:'900',color:'#fff',textShadowColor:'#ff7eb6aa',textShadowRadius:20,fontVariant:['tabular-nums']},pill:{paddingHorizontal:12,paddingVertical:6,borderRadius:14,backgroundColor:'#ff7eb633',borderWidth:1,borderColor:'#ff7eb688'},pillText:{fontSize:13,fontWeight:'900',color:'#fff'},
 bar:{height:10,borderRadius:5,backgroundColor:'#ffffff1a',overflow:'hidden'},barFill:{height:10,borderRadius:5},
 stats:{flexDirection:'row',padding:14,borderRadius:16,backgroundColor:'#ffffff10',borderWidth:1,borderColor:'#ffffff1c'},stat:{flex:1,gap:2},statValue:{fontSize:22,fontWeight:'900',color:'#fff',fontVariant:['tabular-nums']},statDim:{fontSize:15,color:'#a993c4'},statLabel:{fontSize:11,fontWeight:'800',letterSpacing:1.5,color:'#a993c4'},divider:{width:1,backgroundColor:'#ffffff1c',marginHorizontal:14},
 stage:{position:'absolute',borderRadius:8,backgroundColor:'#ffffff22',alignItems:'center',justifyContent:'center'},stageText:{fontSize:10,fontWeight:'900',letterSpacing:2,color:'#e9dcf7'},seat:{position:'absolute',width:5,height:5,borderRadius:2.5},
 sections:{gap:9,paddingHorizontal:4},sectionRow:{flexDirection:'row',alignItems:'center',gap:10},dot:{width:8,height:8,borderRadius:4},sectionName:{flex:1,fontSize:15,color:'#efe4fa'},sectionPct:{fontSize:15,fontWeight:'800',color:'#d9c8ec',fontVariant:['tabular-nums']},soldOut:{fontSize:12,fontWeight:'900',letterSpacing:1,color:GOLD},
 legend:{flexDirection:'row',alignItems:'center',gap:6,marginTop:2},legendText:{fontSize:12,color:'#a993c4'},hint:{position:'absolute',bottom:34,alignSelf:'center',fontSize:13,color:'#bba8d4'}});
