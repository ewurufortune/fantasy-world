import {useEffect,useState,type ReactNode} from 'react';
import {Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {InsetView} from '../../SafeInsets';
import {StatusBar} from 'expo-status-bar';
import Text from '../../CampaignText';
import Cover from '../../MusicCover';
import {LinearGradient} from '../../RoundedLinearGradient';
import {tapHaptic} from '../../haptics';
import {WrappedArt} from './WrappedArt';
import {GOLD,Odometer,clamp,compact,easeOut,num,span,useTimeline} from './shared';

const PAGE_MS=5600;
type Page={id:string;colors:string[];blob:string;render:(k:number)=>ReactNode};

// Year-end Wrapped: a story of tap-through cards about your year.
export default function Wrapped({data:w,onClose,frozen}:{data:any;onClose?:()=>void;frozen?:{page:number;t:number}}){
 const {width,height}=useWindowDimensions(),W=Math.min(width,460);
 const pages=buildPages(w,W);
 const [i,setI]=useState(frozen?.page??0),k=useTimeline(PAGE_MS,i,frozen?.t);
 useEffect(()=>{if(frozen)return;if(k>=1&&i<pages.length-1)setI(i+1);},[k>=1]);
 const page=pages[Math.min(i,pages.length-1)];
 const go=(d:number)=>{tapHaptic('selection');setI(v=>clamp(v+d,0,pages.length-1));};
 return <View style={{flex:1,backgroundColor:page.colors[0]}}>
  <StatusBar hidden/>
  <LinearGradient colors={page.colors as any} style={StyleSheet.absoluteFill}/>
  <WrappedArt id={page.id} color={page.blob} W={W} H={height}/>
  <InsetView style={{flex:1}}>
   <View style={{flex:1,width:'100%',maxWidth:460,alignSelf:'center'}}>
    <View style={st.bars}>{pages.map((p,j)=><View key={p.id} style={st.barBg}><View style={[st.barFill,{width:`${j<i?100:j===i?k*100:0}%`}]}/></View>)}</View>
    <View style={st.top}>
     <Text translate={false} style={st.brand}>{w.year} WRAPPED</Text>
     {onClose?<Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={()=>{tapHaptic();onClose();}}><Text style={st.close}>✕</Text></Pressable>:null}
    </View>
    <View style={{flex:1}}>
     <View style={{flex:1,paddingHorizontal:24,justifyContent:'center'}}>{page.render(k)}</View>
     <View style={[StyleSheet.absoluteFill,{flexDirection:'row'}]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous" style={{flex:1}} onPress={()=>go(-1)}/>
      <Pressable accessibilityRole="button" accessibilityLabel={i===pages.length-1?'Close':'Next'} style={{flex:2}} onPress={()=>{if(i===pages.length-1){onClose?.();}else go(1);}}/>
     </View>
    </View>
   </View>
  </InsetView>
 </View>;
}

const rise=(k:number,from:number,to=from+.18)=>{const v=easeOut(span(k,from,to));return {opacity:v,transform:[{translateY:24*(1-v)}]};};

function buildPages(w:any,W:number):Page[]{
 const pages:Page[]=[];
 pages.push({id:'intro',colors:['#1b0a3a','#4a1a8c','#ff5fa2'],blob:'#ffd36e',render:k=><View style={{gap:14}}>
  <Text style={[st.kicker,rise(k,0)]}>YOUR YEAR IN MUSIC</Text>
  <Text translate={false} style={[st.giant,{fontSize:W*.3},rise(k,.06)]}>{w.year}</Text>
  <Text style={[st.big,rise(k,.16)]}>was the year of</Text>
  <Text translate={false} style={[st.big,{color:GOLD,fontSize:40},rise(k,.24)]}>{w.artist}</Text>
  <Text style={[st.body,rise(k,.4)]}>Tap to see how it went.</Text>
 </View>});
 pages.push({id:'streams',colors:['#04130f','#0d5c46','#1ed760'],blob:'#b6ff6e',render:k=><View style={{gap:14}}>
  <Text style={[st.kicker,rise(k,0)]}>THIS YEAR YOUR MUSIC WAS STREAMED</Text>
  <View style={rise(k,.05)}><Odometer value={w.totalStreams*easeOut(span(k,.08,.62))} size={Math.min(46,(W-60)/(String(Math.round(w.totalStreams)).length*.85))} minDigits={String(Math.round(w.totalStreams)).length}/></View>
  <Text style={[st.big,rise(k,.1)]}>times</Text>
  <Text style={[st.body,rise(k,.62)]}>That's <Text translate={false} style={st.em}>{compact(w.minutes)} minutes</Text> of people listening to you. Back to back, it would play for <Text translate={false} style={st.em}>{num(w.minutes/525600)} years</Text>.</Text>
 </View>});
 if(w.topSongs.length)pages.push({id:'songs',colors:['#200016','#7a0f4f','#ff7a59'],blob:'#ffb3d1',render:k=>{const [first,...rest]=w.topSongs;return <View style={{gap:16}}>
  <Text style={[st.kicker,rise(k,0)]}>YOUR TOP SONG</Text>
  <View style={[{flexDirection:'row',gap:14,alignItems:'center'},rise(k,.05)]}>
   <View style={{transform:[{rotate:`${-6+easeOut(span(k,.05,.3))*6}deg`}]}}><Cover item={{id:first.id,name:first.name,kind:'track'}} size={W*.3}/></View>
   <View style={{flex:1,gap:4}}><Text translate={false} style={[st.big,{fontSize:28}]}>{first.name}</Text><Text translate={false} style={st.body}>{compact(first.streams)} streams</Text></View>
  </View>
  <View style={{gap:9}}>{rest.map((x:any,j:number)=><View key={x.id} style={[st.listRow,rise(k,.32+j*.08)]}>
   <Text translate={false} style={st.listRank}>{j+2}</Text><Text translate={false} numberOfLines={1} style={st.listName}>{x.name}</Text><Text translate={false} style={st.listValue}>{compact(x.streams)}</Text>
  </View>)}</View>
 </View>;}});
 if(w.topCities.length)pages.push({id:'cities',colors:['#030a24','#1b3a8c','#3fd0ff'],blob:'#9fb4ff',render:k=><View style={{gap:14}}>
  <Text style={[st.kicker,rise(k,0)]}>YOUR BIGGEST CITY</Text>
  <Text translate={false} style={[st.giant,{fontSize:Math.min(64,W*.6/Math.max(4,w.topCities[0].city.length)*1.6)},rise(k,.05)]}>{w.topCities[0].city}</Text>
  <Text translate={false} style={[st.body,rise(k,.14)]}>{num(w.topCities[0].listeners)} listeners a month</Text>
  <View style={{gap:9,marginTop:8}}>{w.topCities.slice(1).map((c:any,j:number)=><View key={c.city} style={[st.listRow,rise(k,.28+j*.08)]}>
   <Text translate={false} style={st.listRank}>{j+2}</Text><Text translate={false} style={st.listName}>{c.city}</Text><Text translate={false} style={st.listValue}>{compact(c.listeners)}</Text>
  </View>)}</View>
  <Text style={[st.body,rise(k,.62)]}>People in <Text translate={false} style={st.em}>{w.countries} countries</Text> had you on repeat.</Text>
 </View>});
 if(w.peak)pages.push({id:'charts',colors:['#1a1200','#6b4a00','#ffd36e'],blob:'#fff1a8',render:k=><View style={{gap:10}}>
  <Text style={[st.kicker,rise(k,0)]}>YOUR HIGHEST CHART PEAK</Text>
  <Text translate={false} style={[st.giant,{fontSize:W*.42,color:'#fff8e1'},rise(k,.05,.3)]}>#{w.peak.rank}</Text>
  <Text style={[st.big,rise(k,.2)]}>on the {w.peak.chart}</Text>
  <Text translate={false} style={[st.body,rise(k,.3)]}>with “{w.peak.name}”</Text>
  {w.numberOnes?<Text style={[st.body,rise(k,.5)]}>{w.numberOnes===1?'One number one this year.':`${w.numberOnes} number ones this year.`}</Text>:null}
 </View>});
 if(w.shows||w.festivals.length)pages.push({id:'live',colors:['#14001f','#5a0f8c','#ff5fa2'],blob:'#ffd36e',render:k=><View style={{gap:16}}>
  <Text style={[st.kicker,rise(k,0)]}>ON THE ROAD</Text>
  <View style={rise(k,.05)}><Odometer value={w.tickets*easeOut(span(k,.08,.5))} size={44} minDigits={String(w.tickets).length}/></View>
  <Text style={[st.big,rise(k,.1)]}>tickets sold</Text>
  <View style={{flexDirection:'row',gap:10}}>
   <Tile k={k} at={.4} value={num(w.shows)} label="shows"/>
   <Tile k={k} at={.48} value={num(w.soldOuts)} label="sold out"/>
   <Tile k={k} at={.56} value={num(w.festivals.length)} label="festivals"/>
  </View>
  {w.festivals[0]?<Text translate={false} style={[st.body,rise(k,.66)]}>Including {w.festivals[0].name} ({w.festivals[0].position.replace('-',' ')}).</Text>:null}
 </View>});
 pages.push({id:'era',colors:['#0a0016','#2b0a5c','#a66bff'],blob:'#ff7eb6',render:k=><View style={{gap:14,alignItems:'center'}}>
  <Text style={[st.kicker,rise(k,0)]}>YOUR ARTIST ERA</Text>
  <View style={{alignItems:'center',transform:[{scale:1.25-.25*easeOut(span(k,.05,.35))}],opacity:span(k,.05,.2)}}>
   {String(w.persona).toUpperCase().split(' ').map((word:string,i:number)=><Text key={i} translate={false} style={[st.eraWord,{fontSize:Math.min(64,(W-48)/Math.max(4,word.length*.72)),opacity:i===0&&word.length<=3?.8:1}]}>{word}</Text>)}
   <View style={{flexDirection:'row',alignItems:'center',gap:10,marginTop:6}}><View style={st.eraRule}/><Text style={st.eraTag}>ERA</Text><View style={st.eraRule}/></View>
  </View>
  <Text style={[st.body,{textAlign:'center'},rise(k,.38)]}>A {w.genre.toLowerCase()} year with {w.releases} {w.releases===1?'release':'releases'} and {compact(w.fans)} fans along for it.</Text>
 </View>});
 pages.push({id:'summary',colors:['#120720','#25103f','#120720'],blob:'#ff5fa2',render:k=><View style={[st.summary,rise(k,0,.2)]}>
  <LinearGradient colors={['#ff5fa2','#8f3dff','#3fd0ff']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
  <Text translate={false} style={st.sumTitle}>{w.artist}</Text>
  <Text translate={false} style={st.sumYear}>{w.year} WRAPPED</Text>
  <View style={st.sumGrid}>
   <Cell label="Streams" value={compact(w.totalStreams)}/>
   <Cell label="Listeners" value={compact(w.listeners)}/>
   <Cell label="Top song" value={w.topSongs[0]?.name||'—'}/>
   <Cell label="Top city" value={w.topCities[0]?.city||'—'}/>
   <Cell label="Chart peak" value={w.peak?`#${w.peak.rank}`:'—'}/>
   <Cell label="Tickets" value={compact(w.tickets)}/>
  </View>
  <Text style={st.sumFoot}>Screenshot it. You earned this one.</Text>
 </View>});
 return pages;
}
function Tile({k,at,value,label}:{k:number;at:number;value:string;label:string}){return <View style={[st.tile,rise(k,at)]}><Text translate={false} style={st.tileValue}>{value}</Text><Text style={st.tileLabel}>{label}</Text></View>;}
function Cell({label,value}:{label:string;value:string}){return <View style={st.cell}><Text style={st.cellLabel}>{label.toUpperCase()}</Text><Text translate={false} numberOfLines={2} adjustsFontSizeToFit style={st.cellValue}>{value}</Text></View>;}

const st=StyleSheet.create({
 bars:{flexDirection:'row',gap:4,paddingHorizontal:12,paddingTop:10},barBg:{flex:1,height:3,borderRadius:2,backgroundColor:'#ffffff40',overflow:'hidden'},barFill:{height:3,backgroundColor:'#fff'},
 top:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingHorizontal:16,paddingVertical:10},brand:{fontSize:12,fontWeight:'900',letterSpacing:3,color:'#fff'},close:{fontSize:20,fontWeight:'900',color:'#fff'},
 kicker:{fontSize:13,fontWeight:'900',letterSpacing:2.5,color:'#ffffffcc'},
 giant:{fontWeight:'900',color:'#fff',letterSpacing:-2},big:{fontSize:30,fontWeight:'900',color:'#fff',lineHeight:36},
 body:{fontSize:17,lineHeight:24,color:'#ffffffdd',fontWeight:'600'},em:{fontWeight:'900',color:'#fff'},
 listRow:{flexDirection:'row',alignItems:'center',gap:12},listRank:{width:20,fontSize:18,fontWeight:'900',color:'#ffffff99'},listName:{flex:1,fontSize:17,fontWeight:'800',color:'#fff'},listValue:{fontSize:14,fontWeight:'800',color:'#ffffffbb'},
 tile:{flex:1,paddingLeft:10,borderLeftWidth:2,borderLeftColor:'#ffffff66',gap:2},tileValue:{fontSize:26,fontWeight:'900',color:'#fff'},tileLabel:{fontSize:12,fontWeight:'800',color:'#ffffffbb'},
 eraWord:{fontWeight:'900',color:'#fff',letterSpacing:1,textAlign:'center',textShadowColor:'#ff7eb6',textShadowRadius:24},eraRule:{width:40,height:1,backgroundColor:'#ffd36e'},eraTag:{fontSize:12,fontWeight:'900',letterSpacing:6,color:'#ffd36e'},
 summary:{borderRadius:24,overflow:'hidden',padding:20,gap:6},sumTitle:{fontSize:30,fontWeight:'900',color:'#fff'},sumYear:{fontSize:12,fontWeight:'900',letterSpacing:3,color:'#ffffffcc'},
 sumGrid:{flexDirection:'row',flexWrap:'wrap',marginTop:12,rowGap:14},cell:{width:'50%',paddingRight:8,gap:2},cellLabel:{fontSize:10,fontWeight:'900',letterSpacing:1.5,color:'#ffffffaa'},cellValue:{fontSize:20,fontWeight:'900',color:'#fff'},
 sumFoot:{marginTop:14,fontSize:12,fontWeight:'700',color:'#ffffffcc'},
});
