import {useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Pressable,StyleSheet,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import Text from '../CampaignText';
import {F,V} from './vice/theme';
import {celebrateHaptic,tapHaptic} from '../haptics';
import {sound} from '../audio';
import {Confetti,useReducedMotion} from './charts/fx';
import {usd} from './ui';

// How a stream went, as a moment instead of a sentence: the viewer count rolls up beside a little audience
// graph, a NEW PEAK stamp lands when it's your best yet, then a tile each for followers, clips and tips
// counts up and throws a few hearts or coins. Light card, layout A (theme.ts): white, cobalt Continue, red for live.

type StreamRec={platform:string;platformName:string;viewers:number;followers:number;clips:number;clipsOn:string;tips:number;peak:boolean;banned?:string|null};
const BRAND:Record<string,{color:string;icon:any}>={twitch:{color:'#9146FF',icon:'logo-twitch'},youtube:{color:'#FF3B3B',icon:'logo-youtube'}};
const fmt=(n:number)=>Math.round(n).toLocaleString('en-US');
/** Short enough for a tile: 12,840 → 12.8K, 1,250,000 → 1.25M. Full digits below `from`. */
const short=(n:number,from=10000)=>{const v=Math.round(n);if(v<from)return fmt(v);
 if(v>=1e6){const m=v/1e6;return `${m>=100?Math.round(m):m.toFixed(m>=10?1:2).replace(/\.?0+$/,'')}M`;}
 const k=v/1e3;return `${k>=100?Math.round(k):k.toFixed(1).replace(/\.0$/,'')}K`;};
const ease=Easing.out(Easing.cubic);

/** Rolls a number from 0 to `to` after `delay`, then calls `onLand`. Skipping jumps to the end. */
function useRoll(to:number,delay:number,duration:number,skip:boolean,onLand?:()=>void){
 const [n,setN]=useState(skip?to:0),landed=useRef(false);
 useEffect(()=>{
  if(skip){setN(to);landed.current=true;return;}
  let frame=0;const t0=Date.now()+delay;
  const tick=()=>{const k=Math.min(1,Math.max(0,(Date.now()-t0)/duration));setN(to*(1-Math.pow(1-k,3)));
   if(k<1)frame=requestAnimationFrame(tick);else if(!landed.current){landed.current=true;onLand?.();}};
  frame=requestAnimationFrame(tick);
  return()=>cancelAnimationFrame(frame);
 },[skip]);// eslint-disable-line react-hooks/exhaustive-deps
 return n;
}

/** A few hearts (or coins) that float up out of a tile and fade. */
function Pops({fire,icon,color}:{fire:number;icon:any;color:string}){
 const bits=useMemo(()=>Array.from({length:6},(_,i)=>({t:new Animated.Value(0),x:(i-2.5)*9+(Math.random()-.5)*8,rise:46+Math.random()*34,size:11+Math.random()*6,delay:i*55,turn:(Math.random()-.5)*50})),[]);
 useEffect(()=>{
  if(!fire)return;
  bits.forEach(b=>b.t.setValue(0));
  const a=Animated.parallel(bits.map(b=>Animated.timing(b.t,{toValue:1,duration:900,delay:b.delay,easing:Easing.out(Easing.quad),useNativeDriver:true})));
  a.start();return()=>a.stop();
 },[fire]);// eslint-disable-line react-hooks/exhaustive-deps
 if(!fire)return null;
 return <View pointerEvents="none" style={s.pops}>
  {bits.map((b,i)=><Animated.View key={i} style={{position:'absolute',opacity:b.t.interpolate({inputRange:[0,.15,.7,1],outputRange:[0,1,.9,0]}),
   transform:[{translateX:b.x},{translateY:b.t.interpolate({inputRange:[0,1],outputRange:[0,-b.rise]})},{scale:b.t.interpolate({inputRange:[0,.25,1],outputRange:[.4,1.15,.9]})},{rotate:b.t.interpolate({inputRange:[0,1],outputRange:['0deg',`${b.turn}deg`]})}]}}>
   <Ionicons name={icon} size={b.size} color={color}/>
  </Animated.View>)}
 </View>;
}

/** One stat: an icon in a tinted circle, a big rolling number and a one-word label. */
function Tile({value,prefix,label,icon,color,pop,delay,skip}:{value:number;prefix:string;label:string;icon:any;color:string;pop:any;delay:number;skip:boolean}){
 const enter=useRef(new Animated.Value(skip?1:0)).current,bump=useRef(new Animated.Value(0)).current,[fire,setFire]=useState(0);
 const n=useRoll(value,delay+120,650,skip,()=>{
  setFire(1);tapHaptic('selection');sound('task-progress-tick');
  Animated.sequence([Animated.timing(bump,{toValue:1,duration:110,useNativeDriver:true}),Animated.spring(bump,{toValue:0,friction:4,tension:160,useNativeDriver:true})]).start();
 });
 useEffect(()=>{if(skip){enter.setValue(1);return;}const a=Animated.spring(enter,{toValue:1,delay,friction:7,tension:90,useNativeDriver:true});a.start();return()=>a.stop();},[skip]);// eslint-disable-line react-hooks/exhaustive-deps
 return <Animated.View accessibilityLabel={`${prefix}${fmt(value)} ${label}`} style={[s.tile,{opacity:enter,transform:[{translateY:enter.interpolate({inputRange:[0,1],outputRange:[18,0]})},{scale:bump.interpolate({inputRange:[0,1],outputRange:[1,1.08]})}]}]}>
  <View style={[s.tileIcon,{backgroundColor:color+'1A'}]}><Ionicons name={icon} size={17} color={color}/></View>
  <Text style={[s.tileValue,prefix==='$'&&{color:V.amber}]} numberOfLines={1} adjustsFontSizeToFit>{prefix}{short(n,prefix==='$'?1000:10000)}</Text>
  <Text style={s.tileLabel} numberOfLines={1}>{label}</Text>
  <Pops fire={skip?0:fire} icon={pop} color={color}/>
 </Animated.View>;
}

/** The little audience graph: bars rise with the count, the last one is tonight. */
function Crowd({peak,progress,color}:{peak:boolean;progress:Animated.Value;color:string}){
 // Tonight is the tallest bar on a new peak; otherwise an earlier night beat it.
 const bars=useMemo(()=>{const out=Array.from({length:11},(_,i)=>.28+.42*Math.sin(i*.9+1.3)**2*(.55+i/22)+Math.random()*.08);
  const top=Math.max(...out);if(peak)out.push(1);else{out[4+Math.floor(Math.random()*4)]=1;out.push(Math.min(.82,top));}return out;},[peak]);
 return <View style={s.crowd}>
  {bars.map((h,i)=>{const last=i===bars.length-1,at=i/bars.length;
   return <Animated.View key={i} style={[s.bar,{height:`${Math.round(h*100)}%`,backgroundColor:last?color:V.dim,opacity:last?1:.55,
    transform:[{scaleY:progress.interpolate({inputRange:[0,at*.85+.001,Math.min(1,at*.85+.25)],outputRange:[0,0,1],extrapolate:'clamp'})}]}]}/>;
  })}
 </View>;
}

export function StreamResult({rec,label='Continue',onContinue}:{rec:StreamRec;label?:string;onContinue:()=>void}){
 const reduced=useReducedMotion(),[skip,setSkip]=useState(false),[peakIn,setPeakIn]=useState(0);
 const done=skip||reduced;
 const brand=BRAND[rec.platform]||BRAND.twitch,clipBrand=BRAND[rec.platform==='twitch'?'youtube':'twitch'];
 const rise=useRef(new Animated.Value(0)).current,crowd=useRef(new Animated.Value(0)).current,stamp=useRef(new Animated.Value(0)).current,ring=useRef(new Animated.Value(0)).current,cta=useRef(new Animated.Value(0)).current,dot=useRef(new Animated.Value(0)).current;
 const tiles=[
  {value:rec.followers,prefix:'+',label:rec.platform==='youtube'?'subscribers':'followers',icon:'person-add',color:brand.color,pop:'heart'},
  rec.clips?{value:rec.clips,prefix:'+',label:`on ${rec.clipsOn}`,icon:clipBrand.icon,color:clipBrand.color,pop:'play'}:null,
  rec.tips?{value:rec.tips,prefix:'$',label:'tips',icon:'cash',color:V.amber,pop:'logo-usd'}:null,
 ];
 const shown=tiles.filter(Boolean) as NonNullable<typeof tiles[number]>[];
 const HERO=1100,TILES=HERO+380;
 const viewers=useRoll(rec.viewers,250,HERO,done,()=>{
  if(!rec.peak)return;
  setPeakIn(1);sound('reward');celebrateHaptic();
  Animated.parallel([Animated.spring(stamp,{toValue:1,friction:5,tension:120,useNativeDriver:true}),Animated.timing(ring,{toValue:1,duration:700,easing:ease,useNativeDriver:true})]).start();
 });
 useEffect(()=>{
  if(done){[rise,crowd,cta].forEach(v=>v.setValue(1));stamp.setValue(rec.peak?1:0);ring.setValue(1);return;}
  const a=Animated.parallel([
   Animated.spring(rise,{toValue:1,friction:8,tension:70,useNativeDriver:true}),
   Animated.timing(crowd,{toValue:1,delay:250,duration:HERO,easing:ease,useNativeDriver:true}),
   Animated.timing(cta,{toValue:1,delay:TILES+shown.length*380+300,duration:260,useNativeDriver:true}),
  ]);a.start();return()=>a.stop();
 },[done]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(reduced)return;const l=Animated.loop(Animated.sequence([Animated.timing(dot,{toValue:1,duration:600,useNativeDriver:true}),Animated.timing(dot,{toValue:0,duration:600,useNativeDriver:true})]));l.start();return()=>l.stop();},[reduced]);// eslint-disable-line react-hooks/exhaustive-deps
 return <>
  <Animated.View style={[s.card,{opacity:rise,transform:[{translateY:rise.interpolate({inputRange:[0,1],outputRange:[40,0]})}]}]}>
   {/* A tap on the card skips straight to the totals. */}
   <Pressable accessibilityRole="summary" accessibilityLabel={`Live on ${rec.platformName}. ${fmt(rec.viewers)} watching${rec.peak?', a new peak':''}.`} onPress={()=>{if(!done)setSkip(true);}}>
    <View style={s.head}>
     <View style={s.live}><Animated.View style={[s.liveDot,{opacity:dot.interpolate({inputRange:[0,1],outputRange:[1,.35]})}]}/><Text style={s.liveText}>LIVE</Text></View>
     <View style={[s.platform,{backgroundColor:brand.color}]}><Ionicons name={brand.icon} size={12} color="#fff"/><Text style={s.platformText}>{rec.platformName}</Text></View>
     {rec.banned?<Text style={s.banned} numberOfLines={1}>{rec.banned} has you suspended</Text>:null}
    </View>
    <View style={s.hero}>
     <View style={{flex:1}}>
      <View style={s.heroRow}>
       <Ionicons name="eye" size={22} color={V.pink} style={{marginTop:6}}/>
       <Text style={s.heroValue} numberOfLines={1} adjustsFontSizeToFit>{short(viewers)}</Text>
      </View>
      <Text style={s.heroLabel}>watching</Text>
     </View>
     <View style={s.crowdWrap}>
      <Crowd peak={rec.peak} progress={crowd} color={V.pink}/>
      {rec.peak?<>
       <Animated.View pointerEvents="none" style={[s.ring,{opacity:ring.interpolate({inputRange:[0,.2,1],outputRange:[0,.8,0]}),transform:[{scale:ring.interpolate({inputRange:[0,1],outputRange:[.3,2.4]})}]}]}/>
       <Animated.View style={[s.stamp,{opacity:stamp,transform:[{scale:stamp.interpolate({inputRange:[0,1],outputRange:[2.2,1]})},{rotate:stamp.interpolate({inputRange:[0,1],outputRange:['-24deg','-8deg']})}]}]}>
        <Ionicons name="trending-up" size={12} color="#fff"/><Text style={s.stampText}>NEW PEAK</Text>
       </Animated.View>
      </>:null}
     </View>
    </View>
    <View style={s.tiles}>
     {shown.map((t,i)=><Tile key={t.label} {...t} delay={TILES+i*380} skip={done}/>)}
    </View>
   </Pressable>
   <Animated.View style={{opacity:cta.interpolate({inputRange:[0,1],outputRange:[.55,1]})}}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPressIn={()=>sound('dialogue-next')} onPress={()=>{tapHaptic('selection');onContinue();}} style={({pressed})=>[s.cta,pressed&&{transform:[{translateY:2}],borderBottomWidth:1}]}>
     <Text style={s.ctaText}>{label}</Text><Ionicons name="chevron-forward" size={16} color="#fff"/>
    </Pressable>
   </Animated.View>
  </Animated.View>
  <View pointerEvents="none" style={s.confetti}><Confetti fire={done?0:peakIn} origin={{x:.72,y:.5}} count={36} duration={1900}/></View>
 </>;
}

const s=StyleSheet.create({
 card:{marginHorizontal:12,marginBottom:10,padding:16,paddingTop:14,borderRadius:24,backgroundColor:V.velvet,borderWidth:1,borderColor:V.hair,
  shadowColor:'#101828',shadowOpacity:.22,shadowRadius:18,shadowOffset:{width:0,height:8},elevation:10,gap:14},
 head:{flexDirection:'row',alignItems:'center',gap:6},
 live:{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:V.pink,borderRadius:8,paddingHorizontal:8,height:22},
 liveDot:{width:7,height:7,borderRadius:4,backgroundColor:'#fff'},
 liveText:{fontFamily:F.mono,fontSize:11,letterSpacing:1.2,color:'#fff'},
 platform:{flexDirection:'row',alignItems:'center',gap:4,borderRadius:8,paddingHorizontal:8,height:22},
 platformText:{fontFamily:F.caps,fontSize:11.5,color:'#fff'},
 banned:{flex:1,textAlign:'right',fontFamily:F.semi,fontSize:11.5,color:V.mute},
 hero:{flexDirection:'row',alignItems:'flex-end',gap:12,marginBottom:4},
 heroRow:{flexDirection:'row',alignItems:'center',gap:8},
 heroValue:{flexShrink:1,fontFamily:F.mono,fontSize:50,lineHeight:54,letterSpacing:-1.5,color:V.moon},
 heroLabel:{fontFamily:F.semi,fontSize:13,color:V.chrome,marginLeft:30,marginTop:-2},
 crowdWrap:{width:'40%',height:62,justifyContent:'flex-end'},
 crowd:{flexDirection:'row',alignItems:'flex-end',gap:3,height:'100%'},
 bar:{flex:1,borderRadius:3,transformOrigin:'bottom'},
 ring:{position:'absolute',right:-6,bottom:24,width:30,height:30,borderRadius:15,borderWidth:2.5,borderColor:V.pink},
 stamp:{position:'absolute',right:-8,top:-16,flexDirection:'row',alignItems:'center',gap:4,backgroundColor:V.moon,borderRadius:8,paddingHorizontal:8,paddingVertical:4,
  shadowColor:'#000',shadowOpacity:.25,shadowRadius:5,shadowOffset:{width:0,height:2},elevation:5},
 stampText:{fontFamily:F.mono,fontSize:10.5,letterSpacing:1,color:'#fff'},
 tiles:{flexDirection:'row',gap:8},
 tile:{flex:1,alignItems:'flex-start',padding:11,borderRadius:16,backgroundColor:V.midnight,borderWidth:1,borderColor:V.hair,gap:3},
 tileIcon:{width:30,height:30,borderRadius:15,alignItems:'center',justifyContent:'center',marginBottom:3},
 tileValue:{alignSelf:'stretch',fontFamily:F.heavy,fontSize:24,lineHeight:28,color:V.moon},
 tileLabel:{fontFamily:F.semi,fontSize:11.5,color:V.chrome},
 pops:{position:'absolute',left:0,right:0,top:20,alignItems:'center'},
 cta:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:4,height:50,borderRadius:16,backgroundColor:V.cyan,borderBottomWidth:3,borderBottomColor:V.accentDeep},
 ctaText:{fontFamily:F.caps,fontSize:16,color:'#fff'},
 confetti:{position:'absolute',left:0,right:0,bottom:0,height:420},
});
