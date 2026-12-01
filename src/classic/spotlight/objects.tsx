import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Animated,Easing,Platform,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {clamp,num} from './shared';

// Designed objects for the spotlight screens: a split-flap board, tuner dials, ticker tape, a ticket stub and a departures board.
export const MONO=Platform.select({ios:'Menlo',android:'monospace',default:'ui-monospace, Menlo, monospace'});

// ---- split-flap counter ----
// Each digit is a tile with a hinge; as the value passes a digit, its top flap folds down onto the next number.
function Flap({digit,next,f,w,h,color,dim}:{digit:number;next:number;f:number;w:number;h:number;color:string;dim:boolean}){
 const half=h/2,size=h*.78;
 const face=(d:number,bottom:boolean)=><View style={{height:half,overflow:'hidden'}}><Text translate={false} style={{position:'absolute',top:bottom?-half:0,left:0,right:0,height:h,lineHeight:h,textAlign:'center',fontSize:size,fontWeight:'900',color:dim?'#ffffff40':color,fontFamily:MONO,fontVariant:['tabular-nums']}}>{d}</Text></View>;
 const tile=(children:ReactNode,bottom:boolean,style?:object)=><View style={[{height:half,overflow:'hidden',backgroundColor:bottom?'#1d1726':'#262033',borderTopLeftRadius:bottom?0:6,borderTopRightRadius:bottom?0:6,borderBottomLeftRadius:bottom?6:0,borderBottomRightRadius:bottom?6:0},style]}>{children}</View>;
 const topScale=f<.5?1-f*2:0,bottomScale=f>=.5?(f-.5)*2:0;
 return <View style={{width:w,height:h,marginHorizontal:1.5}}>
  {tile(face(next,false),false)}
  {tile(face(digit,true),true,{marginTop:1})}
  {topScale>0?<View style={[StyleSheet.absoluteFill,{height:half}]}>{tile(face(digit,false),false,{transform:[{translateY:half/2},{scaleY:topScale},{translateY:-half/2}]})}</View>:null}
  {bottomScale>0?<View style={{position:'absolute',left:0,right:0,top:half+1,height:half}}>{tile(face(next,true),true,{transform:[{translateY:-half/2},{scaleY:bottomScale},{translateY:half/2}]})}</View>:null}
  <View style={{position:'absolute',left:0,right:0,top:half-.5,height:1.5,backgroundColor:'#0b0810'}}/>
  <View style={{position:'absolute',left:-1.5,top:half-3,width:3,height:6,borderRadius:1,backgroundColor:'#3b3348'}}/>
  <View style={{position:'absolute',right:-1.5,top:half-3,width:3,height:6,borderRadius:1,backgroundColor:'#3b3348'}}/>
 </View>;
}
export function SplitFlap({value,size=44,color='#fff',minDigits=1}:{value:number;size?:number;color?:string;minDigits?:number}){
 const v=Math.max(0,value),whole=Math.floor(v),digits=Math.max(minDigits,String(whole).length),h=size*1.25,w=size*.78;
 const cells:ReactNode[]=[];
 for(let k=digits-1;k>=0;k--){
  const p=Math.pow(10,k),base=Math.floor(v/p)%10,f=k===0?v%1:clamp(v%p-(p-1));
  cells.push(<Flap key={k} digit={base} next={(base+1)%10} f={f} w={w} h={h} color={color} dim={whole<p&&k>0}/>);
  if(k%3===0&&k>0)cells.push(<View key={`g${k}`} style={{width:size*.18}}/>);
 }
 return <View accessible accessibilityLabel={num(whole)} style={{flexDirection:'row',alignItems:'center'}}>{cells}</View>;
}

// ---- tuner dial: a strip of ticks with a glowing needle ----
export function TunerDial({share,color,label,count}:{share:number;color:string;label:string;count:string}){
 const ticks=41,pos=clamp(share);
 return <View style={{gap:4}}>
  <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline'}}>
   <Text style={[ob.dialLabel,{color}]}>{label.toUpperCase()}</Text>
   <Text translate={false} style={ob.dialCount}>{count}</Text>
  </View>
  <View style={ob.dial}>
   <LinearGradient colors={['#0b1028','#141b3d','#0b1028']} style={StyleSheet.absoluteFill}/>
   <View style={[StyleSheet.absoluteFill,{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end',paddingHorizontal:6,paddingBottom:3}]}>
    {Array.from({length:ticks},(_,i)=><View key={i} style={{width:1,height:i%10===0?14:i%5===0?10:6,backgroundColor:i/(ticks-1)<=pos?color:'#ffffff38'}}/>)}
   </View>
   <View style={{position:'absolute',top:2,bottom:2,left:`${6+pos*88}%`,width:2.5,marginLeft:-1.25,borderRadius:2,backgroundColor:color,shadowColor:color,shadowOpacity:1,shadowRadius:8}}/>
   <View style={{position:'absolute',top:-3,left:`${6+pos*88}%`,marginLeft:-5,width:10,height:10,borderRadius:5,backgroundColor:'#fff',borderWidth:2,borderColor:color}}/>
  </View>
 </View>;
}

// ---- ticker tape: text crawling sideways forever ----
export function Ticker({items,color='#7fd4ff'}:{items:string[];color?:string}){
 const [w,setW]=useState(0),x=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(!w)return;x.setValue(0);const a=Animated.loop(Animated.timing(x,{toValue:-w,duration:w*28,easing:Easing.linear,useNativeDriver:true}));a.start();return()=>a.stop();},[w,items.join('|')]);
 const line=items.map(t=>`  ✦  ${t}`).join('');
 return <View style={ob.ticker}>
  <View style={[ob.tickerTag,{backgroundColor:color}]}><Text style={ob.tickerTagText}>ON AIR</Text></View>
  <View style={{flex:1,overflow:'hidden',justifyContent:'center'}}>
   <Animated.View style={{flexDirection:'row',alignSelf:'flex-start',transform:[{translateX:x}]}}>
    <Text translate={false} onLayout={e=>setW(e.nativeEvent.layout.width)} style={ob.tickerText}>{line}</Text>
    <Text translate={false} style={ob.tickerText}>{line}</Text>
   </Animated.View>
  </View>
 </View>;
}

// ---- ticket stub: cream paper, a perforated tear line, notches and a barcode ----
export function TicketStub({rows,title,stamp,serial,bg}:{rows:[string,string][];title:string;stamp:string;serial:string;bg:string}){
 const bars=Array.from({length:44},(_,i)=>1+((i*7919+serial.length*31)%4));
 return <View style={ob.ticket}>
  <View style={{flex:1,padding:14,gap:6}}>
   <Text style={ob.admit}>ADMIT ONE</Text>
   <Text translate={false} numberOfLines={2} style={ob.ticketTitle}>{title}</Text>
   <View style={{flexDirection:'row',flexWrap:'wrap',rowGap:6}}>{rows.map(([k,v])=><View key={k} style={{width:'50%',paddingRight:6}}><Text style={ob.rowKey}>{k.toUpperCase()}</Text><Text translate={false} numberOfLines={1} style={ob.rowValue}>{v}</Text></View>)}</View>
   <View style={{flexDirection:'row',alignItems:'flex-end',gap:1.2,height:26,marginTop:4}}>{bars.map((b,i)=><View key={i} style={{width:b,height:i%9===0?26:22,backgroundColor:'#2a1f14'}}/>)}</View>
   <Text translate={false} style={ob.serial}>{serial}</Text>
  </View>
  <View style={ob.perf}>{Array.from({length:16},(_,i)=><View key={i} style={{width:2,height:5,backgroundColor:'#c9b994',marginVertical:2.5}}/>)}</View>
  <View style={ob.stub}><Text style={ob.stubText}>{stamp}</Text></View>
  <View style={[ob.notch,{top:-9,backgroundColor:bg}]}/><View style={[ob.notch,{bottom:-9,backgroundColor:bg}]}/>
 </View>;
}

// ---- departures board ----
export function DeparturesBoard({rows,title='TOP CITIES'}:{rows:{rank:number;city:string;code:string;value:string;share:number}[];title?:string}){
 return <View style={ob.board}>
  <View style={ob.boardHead}><Text style={ob.boardTitle}>{title}</Text><Text style={ob.boardTitle}>LISTENERS</Text></View>
  {rows.map(r=><View key={r.rank} style={ob.boardRow}>
   <Text translate={false} style={[ob.boardCell,{width:26,color:'#ffb340'}]}>{String(r.rank).padStart(2,'0')}</Text>
   <View style={{flex:1}}>
    <Text translate={false} numberOfLines={1} style={ob.boardCell}>{r.city.toUpperCase()}</Text>
    <View style={{height:2,marginTop:3,backgroundColor:'#ffffff12'}}><View style={{height:2,width:`${r.share*100}%`,backgroundColor:'#ffb340'}}/></View>
   </View>
   <Text translate={false} style={[ob.boardCell,{width:30,textAlign:'center',color:'#8fa0c8'}]}>{r.code}</Text>
   <Text translate={false} style={[ob.boardCell,{width:86,textAlign:'right'}]}>{r.value}</Text>
  </View>)}
 </View>;
}

const ob=StyleSheet.create({
 dialLabel:{fontSize:11,fontWeight:'900',letterSpacing:2},dialCount:{fontSize:12,fontWeight:'800',color:'#d9d2f0',fontFamily:MONO},
 dial:{height:26,borderRadius:4,overflow:'visible',borderWidth:1,borderColor:'#2a3366'},
 ticker:{height:30,flexDirection:'row',alignItems:'stretch',backgroundColor:'#05070f',borderTopWidth:1,borderBottomWidth:1,borderColor:'#1f2a55'},
 tickerTag:{paddingHorizontal:8,justifyContent:'center'},tickerTagText:{fontSize:10,fontWeight:'900',letterSpacing:1.5,color:'#05070f'},
 tickerText:{fontSize:13,fontWeight:'700',color:'#e6eeff',fontFamily:MONO,flexShrink:0,...(Platform.OS==='web'?{whiteSpace:'nowrap'} as any:{})},
 ticket:{flexDirection:'row',backgroundColor:'#fff3d6',borderRadius:10,overflow:'visible'},
 admit:{fontSize:10,fontWeight:'900',letterSpacing:3,color:'#b0412e'},ticketTitle:{fontSize:18,fontWeight:'900',color:'#2a1f14'},
 rowKey:{fontSize:9,fontWeight:'900',letterSpacing:1.2,color:'#8a7656'},rowValue:{fontSize:13,fontWeight:'800',color:'#2a1f14'},
 serial:{fontSize:9,color:'#8a7656',fontFamily:MONO,letterSpacing:2},
 perf:{width:2,alignItems:'center',justifyContent:'center'},
 stub:{width:58,alignItems:'center',justifyContent:'center',backgroundColor:'#ffe7b0',borderTopRightRadius:10,borderBottomRightRadius:10},
 stubText:{width:200,textAlign:'center',transform:[{rotate:'-90deg'}],fontSize:16,fontWeight:'900',letterSpacing:3,color:'#b0412e'},
 notch:{position:'absolute',right:51,width:18,height:18,borderRadius:9},
 board:{backgroundColor:'#06080f',borderRadius:6,borderWidth:1,borderColor:'#1d2440',padding:10,gap:2},
 boardHead:{flexDirection:'row',justifyContent:'space-between',paddingBottom:6,marginBottom:4,borderBottomWidth:1,borderBottomColor:'#1d2440'},
 boardTitle:{fontSize:10,fontWeight:'900',letterSpacing:2.5,color:'#ffb340',fontFamily:MONO},
 boardRow:{flexDirection:'row',alignItems:'center',gap:8,paddingVertical:6,borderBottomWidth:1,borderBottomColor:'#ffffff0a'},
 boardCell:{fontSize:14,fontWeight:'700',color:'#f5f1e6',fontFamily:MONO,letterSpacing:1},
});
