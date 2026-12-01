import {useEffect,useRef,useState} from 'react';
import {Animated,Easing,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Modal} from '../NoticeModal';
import {LinearGradient} from '../../RoundedLinearGradient';
import Text from '../../CampaignText';
import Cover from '../../MusicCover';
import {sound} from '../../audio';
import {tapHaptic} from '../../haptics';
import {InsetView} from '../../SafeInsets';
import {Confetti,Rise,useReducedMotion} from './fx';
import * as M from '../../../strategy/classic-chart-moments.js';

// Certification plaques: framed gold, platinum and diamond records. They drop in with a
// ceremony when earned and hang on a wall you can browse.

export type Plaque={key:string;id:string;name:string;type:string;kind:string;level:'Gold'|'Platinum'|'Diamond';times:number;artist:string;week:number;when?:string;date?:string};

const METAL={
 Gold:{disc:['#fff4c7','#f0c75a','#b07a1c','#f7d97c','#c89231'],label:'#f3cd6d',text:'#3a2406',glow:'#ffcf5a'},
 Platinum:{disc:['#ffffff','#dfe5ee','#8f9aab','#f4f7fb','#b4bfcc'],label:'#e4e9f0',text:'#26303d',glow:'#d6e4ff'},
 Diamond:{disc:['#f2fdff','#a9ecff','#4fb3e8','#d9f7ff','#7cc9f0'],label:'#bfefff',text:'#0d3048',glow:'#8fe3ff'},
} as const;
const THRESHOLD={Gold:500000,Platinum:1000000,Diamond:10000000};
const plateUnits=(p:Plaque)=>(THRESHOLD[p.level]*(p.level==='Diamond'?1:p.times)).toLocaleString('en-US');

function Disc({p,size,shine}:{p:Plaque;size:number;shine?:Animated.Value}){
 const m=METAL[p.level];
 return <View style={{width:size,height:size,borderRadius:size/2,overflow:'hidden',shadowColor:'#000',shadowOpacity:.5,shadowRadius:8,shadowOffset:{width:0,height:4}}}>
  <LinearGradient colors={m.disc as any} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
  {[.94,.86,.78,.7,.62,.54].map(k=><View key={k} style={{position:'absolute',left:size*(1-k)/2,top:size*(1-k)/2,width:size*k,height:size*k,borderRadius:size*k/2,borderWidth:1,borderColor:'#00000018'}}/>)}
  {shine?<Animated.View pointerEvents="none" style={{position:'absolute',top:-size*.2,width:size*.28,height:size*1.4,backgroundColor:'#ffffff8c',transform:[{rotate:'25deg'},{translateX:shine.interpolate({inputRange:[0,1],outputRange:[-size*.9,size*1.4]})}]}}/>:null}
  <View style={{position:'absolute',left:size*.31,top:size*.31,width:size*.38,height:size*.38,borderRadius:size*.19,overflow:'hidden',borderWidth:2,borderColor:m.label,alignItems:'center',justifyContent:'center',backgroundColor:'#111'}}>
   <Cover item={{id:p.id,name:p.name,kind:p.kind}} size={size*.38}/>
   <View style={{position:'absolute',width:size*.05,height:size*.05,borderRadius:size*.025,backgroundColor:'#0b0b0d',borderWidth:1,borderColor:m.label}}/>
  </View>
 </View>;
}

export function PlaqueFrame({p,width,shine}:{p:Plaque;width:number;shine?:Animated.Value}){
 const m=METAL[p.level],pad=width*.07,inner=width-pad*2;
 return <View style={{width,borderRadius:6,padding:pad*.5,backgroundColor:'#121215',shadowColor:'#000',shadowOpacity:.55,shadowRadius:14,shadowOffset:{width:0,height:8}}}>
  <LinearGradient colors={['#2c2c33','#0e0e11','#26262c']} style={[StyleSheet.absoluteFill,{borderRadius:6}]}/>
  <View style={{borderWidth:1.5,borderColor:m.label,padding:pad*.5,backgroundColor:'#0d0d10'}}>
   <LinearGradient colors={['#1d1426','#0f0b16']} style={{alignItems:'center',paddingVertical:inner*.08,gap:inner*.06}}>
    <Text style={{color:m.label,fontSize:Math.max(7,width*.038),fontWeight:'900',letterSpacing:width*.012}}>{M.plaqueTitle(p).toUpperCase()}</Text>
    <Disc p={p} size={inner*.72} shine={shine}/>
    <LinearGradient colors={[m.label,'#fff8e0',m.label]} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:inner*.82,paddingVertical:inner*.035,paddingHorizontal:inner*.04,borderRadius:2,alignItems:'center',gap:1}}>
     <Text numberOfLines={1} style={{fontSize:Math.max(5,width*.028),fontWeight:'800',color:m.text,letterSpacing:.6}}>PRESENTED TO {p.artist.toUpperCase()}</Text>
     {width>150?<Text numberOfLines={2} style={{fontSize:Math.max(5,width*.024),color:m.text,textAlign:'center'}}>to commemorate more than {plateUnits(p)} units of the {p.type==='Album'?'album':'single'}</Text>:null}
     <Text numberOfLines={1} style={{fontSize:Math.max(6,width*.04),fontWeight:'900',color:m.text}}>“{p.name}”</Text>
    </LinearGradient>
   </LinearGradient>
  </View>
 </View>;
}

// The ceremony: dark room, spotlight, the plaque drops and swings into place.
export function PlaqueCeremony({plaques,onDone,onWall}:{plaques:Plaque[];onDone:()=>void;onWall?:()=>void}){
 const [index,setIndex]=useState(0),p=plaques[index],reduced=useReducedMotion();
 const drop=useRef(new Animated.Value(0)).current,swing=useRef(new Animated.Value(0)).current,shine=useRef(new Animated.Value(0)).current,light=useRef(new Animated.Value(0)).current;
 const [burst,setBurst]=useState(0);
 useEffect(()=>{
  if(!p)return;
  drop.setValue(reduced?1:0);swing.setValue(0);shine.setValue(0);light.setValue(reduced?1:0);
  if(reduced){sound('reward');return;}
  const a=Animated.sequence([
   Animated.timing(light,{toValue:1,duration:500,useNativeDriver:true}),
   Animated.parallel([
    Animated.spring(drop,{toValue:1,friction:5,tension:42,useNativeDriver:true}),
    Animated.sequence([Animated.delay(260),Animated.timing(swing,{toValue:1,duration:1600,easing:Easing.linear,useNativeDriver:true})]),
   ]),
   Animated.timing(shine,{toValue:1,duration:900,easing:Easing.inOut(Easing.quad),useNativeDriver:true}),
  ]);
  const t=setTimeout(()=>{sound('reward');setBurst(b=>b+1);},900);
  a.start();return()=>{a.stop();clearTimeout(t);};
 },[index,reduced]);
 if(!p)return null;
 const m=METAL[p.level];
 // Damped pendulum: the frame swings on its hook and settles.
 const rotate=swing.interpolate({inputRange:[0,.15,.32,.5,.68,.84,1],outputRange:['9deg','-6deg','4deg','-2.4deg','1.2deg','-.5deg','0deg']});
 return <LinearGradient colors={['#07040c','#160b22','#1d0f2e']} style={{flex:1,overflow:'hidden'}}>
  {/* Spotlight: soft layered pools of light behind the frame. */}
  {[560,440,330,230].map((d,i)=><Animated.View key={d} pointerEvents="none" style={[c.spot,{width:d,height:d,marginLeft:-d/2,top:330-d/2,borderRadius:d/2,backgroundColor:m.glow,opacity:light.interpolate({inputRange:[0,1],outputRange:[0,.035+i*.03]})}]}/>)}
  <View style={{alignItems:'center',paddingTop:26,gap:2}}>
   <Text style={c.kicker}>{index+1>1||plaques.length>1?`PLAQUE ${index+1} OF ${plaques.length} · `:''}CERTIFIED</Text>
   <Rise key={`t${index}`} delay={700}><Text style={[c.level,{color:m.label,textShadowColor:m.glow}]}>{M.plaqueTitle(p).toUpperCase()}</Text></Rise>
  </View>
  <View style={{flex:1,alignItems:'center',justifyContent:'center'}}>
   <Animated.View style={{alignItems:'center',transformOrigin:'50% 0%',transform:[{translateY:drop.interpolate({inputRange:[0,1],outputRange:[-700,0]})},{rotate}]}}>
    <View style={c.wire}/><View style={c.hook}/>
    <PlaqueFrame p={p} width={250} shine={shine}/>
   </Animated.View>
  </View>
  <Rise key={`b${index}`} delay={1300}><View style={{paddingHorizontal:24,gap:4,alignItems:'center'}}>
   <Text style={c.title}>“{p.name}” is certified {M.plaqueTitle(p)}</Text>
   <Text style={c.body}>More than {plateUnits(p)} units. It now hangs on your plaque wall.</Text>
  </View></Rise>
  <Confetti fire={burst} origin={{x:.5,y:.4}} count={54}/>
  <View style={{flexDirection:'row',gap:10,padding:16,paddingBottom:24}}>
   {onWall?<Btn label="View wall" onPress={onWall}/>:null}
   <Btn primary label={index<plaques.length-1?'Next plaque ›':'Hang it up'} onPress={()=>{if(index<plaques.length-1){sound('confirm');setIndex(index+1);}else onDone();}}/>
  </View>
 </LinearGradient>;
}

function Btn({label,onPress,primary}:{label:string;onPress:()=>void;primary?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>[{flex:1,transform:[{scale:pressed?.96:1}]}]}>
  {primary?<LinearGradient colors={['#ffe39a','#f3b648','#d48a1f']} style={c.btn}><Text style={[c.btnText,{color:'#4a2608'}]}>{label}</Text></LinearGradient>:<View style={[c.btn,c.btnGhost]}><Text style={c.btnText}>{label}</Text></View>}
 </Pressable>;
}

// The wall: rows of framed plaques under picture lights. Tap one for a closer look.
export function PlaqueWall({game}:{game:any}){
 const list:Plaque[]=M.plaqueWall(game);
 const [open,setOpen]=useState<Plaque|null>(null);
 const counts=(['Diamond','Platinum','Gold'] as const).map(l=>({l,n:list.filter(p=>p.level===l).reduce((t,p)=>t+(l==='Gold'?1:p.times),0)})).filter(x=>x.n);
 return <View style={{flex:1}}>
  <LinearGradient colors={['#2a1a14','#3a241a','#2a1a14']} style={StyleSheet.absoluteFill}/>
  {Array.from({length:9},(_,i)=><View key={i} pointerEvents="none" style={[c.panel,{left:`${i*12}%`}]}/>)}
  <ScrollView contentContainerStyle={{padding:14,gap:16,paddingBottom:40}}>
   <View style={c.wallHead}>
    <Text style={c.wallTitle}>Plaque Wall</Text>
    <Text style={c.wallSub}>{list.length?counts.map(x=>`${x.n}× ${x.l}`).join(' · '):'No certifications yet'}</Text>
   </View>
   {list.length?<View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:26}}>
    {list.map((p,i)=><Rise key={p.key} delay={i*90} style={{width:'47%',alignItems:'center'}}>
     <View style={c.lamp}/>{[150,110,74].map((d,k)=><View key={d} pointerEvents="none" style={[c.lampGlow,{width:d*1.3,height:d,top:8,borderRadius:d,backgroundColor:METAL[p.level].glow,opacity:.05+k*.03}]}/>)}
     <Pressable accessibilityRole="button" accessibilityLabel={`${M.plaqueTitle(p)} plaque for ${p.name}`} onPress={()=>{tapHaptic();sound('menu-open');setOpen(p);}} style={({pressed})=>({transform:[{scale:pressed?.97:1}]})}>
      <PlaqueFrame p={p} width={150}/>
     </Pressable>
     <View style={c.tag}><Text numberOfLines={1} style={c.tagText}>{p.name}</Text></View>
    </Rise>)}
    {/* Empty hooks waiting for the next plaques. */}
    {Array.from({length:Math.max(4,list.length+(list.length%2?1:2))-list.length},(_,i)=><View key={`g${i}`} style={{width:'47%',alignItems:'center'}}><View style={[c.lamp,{opacity:.35}]}/><View style={[c.ghost,{width:150}]}><Text style={c.ghostText}>{i===0?'Next plaque':''}</Text></View></View>)}
   </View>:<View style={{flexDirection:'row',justifyContent:'space-between'}}>
    {[0,1].map(i=><View key={i} style={c.ghost}><Text style={c.ghostText}>{i===0?'Your first plaque\nhangs here':'Gold at 500K units\nPlatinum at 1M'}</Text></View>)}
   </View>}
  </ScrollView>
  <Modal visible={!!open} transparent animationType="fade" onRequestClose={()=>setOpen(null)}>
   <InsetView style={{flex:1,backgroundColor:'#000000d9',alignItems:'center',justifyContent:'center',padding:20,gap:18}}>
    {open?<PlaqueDetail p={open}/>:null}
    <Btn label="Close" onPress={()=>setOpen(null)}/>
   </InsetView>
  </Modal>
 </View>;
}
function PlaqueDetail({p}:{p:Plaque}){
 const shine=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.loop(Animated.sequence([Animated.timing(shine,{toValue:1,duration:1400,useNativeDriver:true}),Animated.delay(1600),Animated.timing(shine,{toValue:0,duration:0,useNativeDriver:true})])).start();},[]);
 return <Rise><View style={{alignItems:'center',gap:14}}>
  <PlaqueFrame p={p} width={270} shine={shine}/>
  <Text style={c.title}>{M.plaqueTitle(p)} · “{p.name}”</Text>
  <Text style={c.body}>{p.type==='Album'?'Album':'Single'} · certified {p.when?`in the ${p.when}`:`in week ${p.week}`}</Text>
 </View></Rise>;
}

const c=StyleSheet.create({
 spot:{position:'absolute',left:'50%'},
 kicker:{color:'#c9b2ff',fontSize:10,fontWeight:'900',letterSpacing:2.4},
 level:{fontSize:34,fontWeight:'900',letterSpacing:1,textShadowRadius:18},
 wire:{width:2,height:40,backgroundColor:'#8a7a6a'},hook:{width:12,height:12,borderRadius:6,borderWidth:2,borderColor:'#c8b28a',marginTop:-4,marginBottom:-4,zIndex:2},
 title:{color:'#fff',fontSize:17,fontWeight:'900',textAlign:'center'},body:{color:'#cdbfe4',fontSize:13,textAlign:'center'},
 btn:{height:48,borderRadius:24,alignItems:'center',justifyContent:'center',minWidth:120},btnGhost:{borderWidth:1.5,borderColor:'#ffffff40',backgroundColor:'#ffffff10'},btnText:{color:'#fff',fontWeight:'900',fontSize:15},
 panel:{position:'absolute',top:0,bottom:0,width:1,backgroundColor:'#00000040'},
 wallHead:{alignItems:'center',paddingVertical:8,gap:2},wallTitle:{color:'#f6e3c4',fontSize:26,fontWeight:'900',letterSpacing:.5},wallSub:{color:'#d8b98a',fontSize:12,fontWeight:'800',letterSpacing:1},
 lamp:{width:70,height:8,borderRadius:4,backgroundColor:'#c8a86a',marginBottom:6},
 lampGlow:{position:'absolute'},
 tag:{marginTop:10,paddingHorizontal:10,paddingVertical:3,borderRadius:3,backgroundColor:'#c8a86a',maxWidth:150},tagText:{fontSize:10,fontWeight:'900',color:'#3a2406'},
 ghost:{width:'47%',aspectRatio:.78,borderRadius:6,borderWidth:2,borderStyle:'dashed',borderColor:'#d8b98a66',alignItems:'center',justifyContent:'center',padding:10},ghostText:{color:'#d8b98aaa',fontSize:12,fontWeight:'800',textAlign:'center'},
});
