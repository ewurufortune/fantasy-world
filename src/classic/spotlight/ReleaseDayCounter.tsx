import {useEffect,useRef,useState} from 'react';
import {StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import Cover from '../../MusicCover';
import {LinearGradient} from '../../RoundedLinearGradient';
import {sound} from '../../audio';
import {MONO,SplitFlap} from './objects';
import {GOLD,PINK,Screen,clamp,easeOut,sh,span,useContentWidth,useTimeline} from './shared';

const DURATION=13000;
const hourLabel=(h:number)=>{const hh=Math.floor(h)%24,mm=Math.floor((h%1)*60);return `${hh%12||12}:${String(mm).padStart(2,'0')} ${hh<12?'AM':'PM'}`;};

// Release day: the streams counter rolls from midnight to midnight, with milestone popups as you pass them.
export default function ReleaseDayCounter({day:d,onClose,at}:{day:any;onClose?:()=>void;at?:number}){
 const [replay,setReplay]=useState(0),width=useContentWidth(20);
 const t=useTimeline(DURATION,replay,at),hours=t*24,whole=Math.min(23,Math.floor(hours)),part=hours-whole;
 const before=d.hourly.slice(0,whole).reduce((a:number,b:number)=>a+b,0),value=t>=1?d.total:before+d.hourly[whole]*part;
 const peak=Math.max(...d.hourly),digits=String(d.total).length;
 const shown=d.milestones.filter((m:any)=>m.at<=t),active=t<1?[...shown].reverse().find((m:any)=>t-m.at<.075):undefined;
 const played=useRef(0);
 useEffect(()=>{if(at==null&&shown.length>played.current){played.current=shown.length;sound('reward');}if(shown.length<played.current)played.current=shown.length;},[shown.length]);
 const barW=(width-23*3)/24,chartH=210;
 const flash=active?clamp((t-active.at)/.075):0;
 return <Screen eyebrow="RELEASE DAY" onClose={onClose} onReplay={()=>setReplay(r=>r+1)} colors={['#14061f','#250b39','#0d0614']} eyebrowColor={PINK}>
  <View style={{flex:1,paddingHorizontal:20,paddingBottom:24}}>
   <View style={st.head}>
    <Cover item={{id:d.song.id,name:d.song.name,kind:d.song.kind}} size={58}/>
    <View style={{flex:1}}><Text translate={false} numberOfLines={1} style={sh.title}>{d.song.name}</Text><Text translate={false} style={sh.sub}>{d.song.artist} · Out {d.date}</Text></View>
   </View>
   <View style={{flex:1,alignItems:'center',justifyContent:'center',gap:6}}>
    <View style={st.clock}><View style={[st.liveDot,{opacity:t<1?(Math.floor(t*40)%2?1:.3):0}]}/><Text translate={false} style={st.clockText}>{t>=1?'24 HOURS LATER':hourLabel(hours).toUpperCase()}</Text></View>
    <View style={{opacity:active?1-.85*Math.sin(Math.PI*clamp(flash/.9)):1}}><SplitFlap value={value} size={Math.min(46,(width-10)/(digits*.86+.7))} minDigits={digits}/></View>
    <Text style={st.counterLabel}>STREAMS</Text>
    {t>=1?<Text style={[st.final,{opacity:easeOut(span(t,.98,1))}]}>{d.debut?`Debuted at #${d.debut} on the ${d.chart||'Hot 100'}`:'The first chart week is still being counted'}</Text>:null}
   </View>
   <View style={{height:chartH+28}}>
    <View style={{height:chartH,flexDirection:'row',alignItems:'flex-end',gap:3}}>
     {d.hourly.map((h:number,i:number)=>{const grow=i<whole?1:i===whole?part:t>=1?1:0,current=i===whole&&t<1;
      return <View key={i} style={{width:barW,height:Math.max(2,(h/peak)*(chartH-34)*grow),borderTopLeftRadius:3,borderTopRightRadius:3,overflow:'hidden'}}>
       <LinearGradient colors={current?['#fff6c6',GOLD]:[PINK,'#8f3dff']} style={StyleSheet.absoluteFill}/>
      </View>;})}
    </View>
    {shown.map((m:any)=>{const x=m.at*(width-barW)+barW/2,gold=m.kind!=='streams';
     return <View key={m.title} pointerEvents="none" style={{position:'absolute',left:x-4,top:0,bottom:28,width:8,alignItems:'center'}}>
      <View style={{width:8,height:8,borderRadius:4,backgroundColor:gold?GOLD:'#fff'}}/>
      <View style={{flex:1,width:1,backgroundColor:gold?GOLD+'aa':'#ffffff55'}}/>
     </View>;})}
    <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:8}}>{['12 AM','6 AM','12 PM','6 PM','12 AM'].map((x,i)=><Text key={i} style={st.axis}>{x}</Text>)}</View>
   </View>
   <View style={st.ledger}>{d.milestones.map((m:any)=>{const on=m.at<=t,gold=m.kind!=='streams';
    return <View key={m.title} style={st.ledgerRow}>
     <Text translate={false} style={[st.ledgerTime,{opacity:on?1:.35}]}>{on?hourLabel(m.at*24):'--:--'}</Text>
     <View style={st.leader}/>
     <Text translate={false} style={[st.ledgerValue,{color:on?(gold?GOLD:'#fff'):'#ffffff40'}]}>{m.short}</Text>
    </View>;})}</View>
  </View>
  {active?<Flash key={active.title} m={active} k={flash}/>:null}
 </Screen>;
}

// A milestone flashes across the screen in huge type with a burst of sparks, then fades into its marker on the chart.
function Flash({m,k}:{m:any;k:number}){
 const enter=easeOut(clamp(k/.2)),leave=clamp((k-.75)/.25),gold=m.kind!=='streams';
 const sparks=Array.from({length:18},(_,i)=>{const a=i/18*Math.PI*2,r=30+easeOut(clamp(k/.5))*150;return {x:Math.cos(a)*r,y:Math.sin(a)*r*.55,o:1-clamp(k/.6)};});
 return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{alignItems:'center',justifyContent:'center',paddingBottom:120}]}>
  <View style={{alignItems:'center',opacity:1-leave,transform:[{scale:1.5-.5*enter+.08*leave}]}}>
   {sparks.map((p,i)=><View key={i} style={{position:'absolute',top:40,width:5,height:5,borderRadius:3,backgroundColor:i%2?GOLD:PINK,opacity:p.o,transform:[{translateX:p.x},{translateY:p.y}]}}/>)}
   <Text translate={false} style={[st.flashBig,{color:gold?GOLD:'#fff',textShadowColor:gold?'#ffd36ecc':'#ff5fa2cc'}]}>{m.big}</Text>
   <Text style={st.flashLine}>{m.title.toUpperCase()}</Text>
   <Text style={st.flashDetail}>{m.detail}</Text>
  </View>
 </View>;
}

const st=StyleSheet.create({
 head:{flexDirection:'row',alignItems:'center',gap:12},
 clock:{flexDirection:'row',alignItems:'center',gap:7},liveDot:{width:7,height:7,borderRadius:4,backgroundColor:'#ff4d6d'},
 clockText:{fontSize:13,fontWeight:'900',letterSpacing:2,color:'#f3d9ff',fontVariant:['tabular-nums']},counterLabel:{fontSize:12,fontWeight:'900',letterSpacing:6,color:'#c7a8dc'},
 axis:{fontSize:10,color:'#8f7aa6',fontWeight:'700'},
 ledger:{flexDirection:'row',flexWrap:'wrap',columnGap:18,rowGap:8,marginTop:14},
 ledgerRow:{width:'46%',flexGrow:1,flexDirection:'row',alignItems:'center',gap:6},
 ledgerTime:{fontSize:11,fontWeight:'700',color:'#c9b8e6',fontFamily:MONO},
 leader:{flex:1,height:1,borderBottomWidth:1,borderStyle:'dotted',borderColor:'#ffffff40'},
 ledgerValue:{fontSize:13,fontWeight:'900',fontFamily:MONO},
 final:{marginTop:10,fontSize:16,fontWeight:'900',color:GOLD,textAlign:'center'},
 flashBig:{fontSize:110,lineHeight:118,fontWeight:'900',letterSpacing:-4,textShadowRadius:30},
 flashLine:{fontSize:14,fontWeight:'900',letterSpacing:4,color:'#fff'},flashDetail:{marginTop:4,fontSize:13,fontWeight:'700',color:'#e9d5ff'},
});
