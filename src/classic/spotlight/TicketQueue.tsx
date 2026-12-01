import {useEffect,useMemo,useState} from 'react';
import {StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {seatMap} from '../../TicketPresale';
import {sound} from '../../audio';
import {TicketStub} from './objects';
import {GOLD,PINK,SEAT,Screen,clamp,compact,easeInOut,easeOut,num,sh,span,useContentWidth,useTimeline} from './shared';

const DURATION=11000;
// Timeline marks, as parts of the whole scene.
const QUEUE_END=.3,TURN_END=.37,SALE_END=.8;

// On-sale day: you wait in the queue, the seats vanish, and the SOLD OUT stamp lands.
export default function TicketQueue({drop:d,onClose,at}:{drop:any;onClose?:()=>void;at?:number}){
 const [replay,setReplay]=useState(0),width=useContentWidth(20);
 const t=useTimeline(DURATION,replay,at);
 const mapW=width,mapH=mapW*(['arena','stadium'].includes(d.layout)?.72:.62);
 const map=useMemo(()=>seatMap(d.layout,mapW,mapH),[d.layout,mapW,mapH]);
 // Front sections go first, with each seat's rank deciding the order inside a section.
 const order=useMemo(()=>map.seats.map((seat:any)=>clamp(seat.rank*.78+seat.section*.11)),[map]);
 const landed=t>=SALE_END+.03;
 useEffect(()=>{if(landed&&at==null)sound(d.soldOut?'new-release':'reward');},[landed]);

 const q=easeInOut(span(t,0,QUEUE_END)),place=Math.max(1,Math.round(d.yourPlace*(1-q)));
 const sale=easeInOut(span(t,TURN_END,SALE_END)),fill=d.soldPct*sale,sold=Math.round(d.sold*sale);
 const seconds=Math.round((d.minutes||24)*60*sale),clock=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
 const stamp=span(t,SALE_END,SALE_END+.05),settle=span(t,SALE_END+.05,SALE_END+.1);
 const shake=stamp>=1&&settle<1?Math.sin(settle*40)*7*(1-settle):0;
 const phase=t<QUEUE_END?'queue':t<TURN_END?'turn':'sale';

 return <Screen eyebrow="TICKET KING · ON SALE NOW" onClose={onClose} onReplay={()=>setReplay(r=>r+1)} colors={['#120d1c','#1c1530','#0e0b15']}>
  <View style={{flex:1,paddingHorizontal:20,gap:14,transform:[{translateX:shake}]}}>
   <View style={{gap:3}}>
    <Text translate={false} numberOfLines={2} style={sh.title}>{d.venue}</Text>
    <Text style={sh.sub}><Text translate={false} style={sh.sub}>{d.artist}</Text> · <Text translate={false} style={sh.sub}>{d.tour.name}</Text>{d.stops>1?` · Show ${d.stop} of ${d.stops}`:''}</Text>
   </View>
   {phase==='queue'?<View style={{gap:16,flex:1}}>
    <View style={[sh.card,{alignItems:'center',paddingVertical:22,gap:6}]}>
     <Text style={st.queueLabel}>YOU ARE</Text>
     <Text translate={false} style={st.queueNumber}>#{num(place)}</Text>
     <Text style={st.queueLabel}>IN LINE</Text>
     <View style={[st.bar,{alignSelf:'stretch',marginTop:12}]}><LinearGradient colors={[PINK,GOLD]} start={{x:0,y:0}} end={{x:1,y:0}} style={[st.barFill,{width:`${q*100}%`}]}/></View>
     <Text style={st.queueNote}>{num(d.queue)} fans are trying for {num(d.capacity)} seats. Don't refresh this page.</Text>
    </View>
    <Crowd t={t} ahead={1-q}/>
    <Room map={map} w={mapW*.72} h={mapH*.72} scale={.72}/>
    <Text style={st.queueNote}>{num(d.capacity)} seats waiting · ${num(d.price)} each</Text>
   </View>:null}
   {phase==='turn'?<View style={{flex:1,alignItems:'center',justifyContent:'center',gap:8,opacity:easeOut(span(t,QUEUE_END,QUEUE_END+.02))}}>
    <Text style={[st.queueNumber,{fontSize:44,color:GOLD}]}>It's your turn</Text>
    <Text style={st.queueNote}>You have 10:00 to choose your seats.</Text>
   </View>:null}
   {phase==='sale'?<View style={{gap:14}}>
    <View style={st.stats}>
     <View style={{flex:1,gap:2}}><Text translate={false} style={sh.statValue}>{num(d.capacity-sold)}</Text><Text style={sh.statLabel}>SEATS LEFT</Text></View>
     <View style={st.divider}/>
     <View style={{flex:1,gap:2}}><Text translate={false} style={sh.statValue}>{clock}</Text><Text style={sh.statLabel}>ON SALE FOR</Text></View>
     <View style={st.divider}/>
     <View style={{flex:1,gap:2}}><Text translate={false} style={sh.statValue}>{Math.floor(fill*100)}%</Text><Text style={sh.statLabel}>SOLD</Text></View>
    </View>
    <View style={{width:mapW,height:mapH,alignSelf:'center'}} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
     <View style={[st.stage,{left:map.stage.x-map.stageSize.w/2,top:map.stage.y-map.stageSize.h/2,width:map.stageSize.w,height:map.stageSize.h}]}><Text style={st.stageText}>STAGE</Text></View>
     {map.seats.map((seat:any,i:number)=>{const gone=order[i]<fill,recent=gone&&sale<1&&order[i]>fill-.06;
      return <View key={i} style={[st.seat,{left:seat.x-2.5,top:seat.y-2.5,backgroundColor:gone?(recent?GOLD:PINK):SEAT,opacity:gone&&!recent?.32:1,transform:[{scale:recent?1.5:1}]}]}/>;})}
     {stamp>0?<View pointerEvents="none" style={[StyleSheet.absoluteFill,{alignItems:'center',justifyContent:'center'}]}>
      <View style={[st.stamp,!d.soldOut&&{borderColor:'#7fd4ff'},{opacity:stamp,transform:[{rotate:'-13deg'},{scale:2.6-1.6*easeOut(stamp)}]}]}>
       <Text style={[st.stampText,!d.soldOut&&{color:'#7fd4ff',fontSize:30}]}>{d.soldOut?'SOLD OUT':`${Math.floor(d.soldPct*100)}% SOLD`}</Text>
      </View>
     </View>:null}
    </View>
    <View style={st.legend}><View style={[st.dot,{backgroundColor:SEAT}]}/><Text style={st.legendText}>Available</Text><View style={[st.dot,{backgroundColor:GOLD,marginLeft:12}]}/><Text style={st.legendText}>Selling now</Text><View style={[st.dot,{backgroundColor:PINK,opacity:.5,marginLeft:12}]}/><Text style={st.legendText}>Sold</Text></View>
    {landed?<View style={{gap:12,opacity:settle,transform:[{translateY:40*(1-easeOut(settle))}]}}>
     <TicketStub bg="#16111f" title={`${d.artist} · ${d.tour.name}`} stamp={d.soldOut?'SOLD OUT':`${Math.floor(d.soldPct*100)}% SOLD`} serial={`TK-${d.tour.id.toUpperCase()}-${String(d.stop).padStart(2,'0')}-${d.capacity}`}
      rows={[['Venue',d.venue],['Seats',num(d.capacity)],[d.soldOut?'Gone in':'Sold',d.soldOut?`${d.minutes} minutes`:num(d.sold)],['Price',`$${num(d.price)}`],['Gross',`$${compact(d.gross)}`],['Still in line',d.soldOut?num(d.queue-d.capacity):'0']]}/>
     <View style={{flexDirection:'row',gap:6,alignItems:'flex-end'}}>{d.presale.map((p:any)=><View key={p.label} style={{flex:1,gap:4,alignItems:'center'}}>
      <View style={st.mini}><View style={[st.miniFill,{height:`${p.fill*100}%`,backgroundColor:p.fill>=.985?GOLD:PINK}]}/></View>
      <Text style={st.miniLabel}>{p.label}</Text><Text translate={false} style={[st.miniLabel,{color:'#fff'}]}>{p.fill>=.985?'Sold out':`${Math.floor(p.fill*100)}%`}</Text>
     </View>)}</View>
    </View>:null}
   </View>:null}
  </View>
 </Screen>;
}

// The room waiting for you: every seat still blue.
function Room({map,w,h,scale}:{map:any;w:number;h:number;scale:number}){
 return <View style={{width:w,height:h,alignSelf:'center',opacity:.85}} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
  <View style={[st.stage,{left:(map.stage.x-map.stageSize.w/2)*scale,top:(map.stage.y-map.stageSize.h/2)*scale,width:map.stageSize.w*scale,height:map.stageSize.h*scale}]}><Text style={[st.stageText,{fontSize:8}]}>STAGE</Text></View>
  {map.seats.map((seat:any,i:number)=><View key={i} style={[st.seat,{left:seat.x*scale-2,top:seat.y*scale-2,width:4,height:4,backgroundColor:SEAT}]}/>)}
 </View>;
}

// The line itself: rows of people shuffling toward the doors as the queue moves.
function Crowd({t,ahead}:{t:number;ahead:number}){
 const width=useContentWidth(20),cols=Math.floor(width/14),rows=6,total=cols*rows,you=Math.floor(total*.62),shift=(t*600)%14;
 return <View style={{gap:7,alignItems:'center'}}>
  <View style={{width,height:rows*14,overflow:'hidden'}}>
   {Array.from({length:total},(_,i)=>{const r=Math.floor(i/cols),c=i%cols,isYou=i===you,gone=i/total>ahead*.62+.38&&!isYou;
    return <View key={i} style={{position:'absolute',left:c*14+(r%2?7:0)-shift*(isYou?0:1),top:r*14,width:8,height:8,borderRadius:4,backgroundColor:isYou?GOLD:gone?'#ffffff10':'#ffffff40',transform:[{scale:isYou?1.6:1}]}}/>;})}
  </View>
  <Text style={st.queueNote}>The gold dot is you.</Text>
 </View>;
}

const st=StyleSheet.create({
 queueLabel:{fontSize:13,fontWeight:'900',letterSpacing:4,color:'#bfb1d8'},queueNumber:{fontSize:58,fontWeight:'900',color:'#fff',fontVariant:['tabular-nums'],textShadowColor:'#ff7eb688',textShadowRadius:18},
 queueNote:{fontSize:13,color:'#bfb1d8',textAlign:'center',lineHeight:18},
 bar:{height:8,borderRadius:4,backgroundColor:'#ffffff1a',overflow:'hidden'},barFill:{height:8,borderRadius:4},
 stats:{flexDirection:'row',paddingVertical:4},divider:{width:1,backgroundColor:'#ffffff1c',marginHorizontal:10},
 stage:{position:'absolute',borderRadius:8,backgroundColor:'#ffffff22',alignItems:'center',justifyContent:'center'},stageText:{fontSize:10,fontWeight:'900',letterSpacing:2,color:'#e9dcf7'},
 seat:{position:'absolute',width:5,height:5,borderRadius:2.5},
 stamp:{paddingHorizontal:18,paddingVertical:8,borderWidth:5,borderColor:GOLD,borderRadius:12,backgroundColor:'#120d1ccc'},
 stampText:{fontSize:40,fontWeight:'900',letterSpacing:3,color:GOLD,textShadowColor:'#ffd36e99',textShadowRadius:16},
 legend:{flexDirection:'row',alignItems:'center',gap:6,justifyContent:'center'},dot:{width:8,height:8,borderRadius:4},legendText:{fontSize:12,color:'#a993c4'},
 result:{fontSize:20,fontWeight:'900',color:GOLD},
 mini:{width:'100%',height:40,borderBottomWidth:1,borderBottomColor:'#ffffff30',justifyContent:'flex-end'},miniFill:{marginHorizontal:'28%'},miniLabel:{fontSize:10,fontWeight:'800',color:'#a993c4',textAlign:'center'},
});
