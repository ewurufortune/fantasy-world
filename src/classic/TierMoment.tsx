import {useEffect,useRef,useState} from 'react';
import {Animated,Easing,Modal,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Text from '../CampaignText';
import {celebrateHaptic,outcomeHaptic,tapHaptic} from '../haptics';
import {sound} from '../audio';
import {Confetti,useReducedMotion} from './charts/fx';
import {F,V} from './vice/theme';

// Each standing has its own heraldic metal, so reaching A-list never feels like a repeat of C-list:
// bronze, emerald, steel, amethyst, gold, then silver and moonlight.
const LOOK:Record<number,{bg:[string,string,string];accent:string;ray:string;badge:[string,string,string];ink:string}>={
 1:{bg:['#3a2a1a','#21170e','#0d0905'],accent:'#f2b37a',ray:'#f2b37a',badge:['#fff3e6','#f5c99c','#b0784a'],ink:'#3a220c'},
 2:{bg:['#123a22','#0b2416','#050f09'],accent:'#8fd19e',ray:'#8fd19e',badge:['#eefbe9','#a9dcae','#3A6B35'],ink:'#0c2e14'},
 3:{bg:['#1c2a44','#111a2c','#070b14'],accent:'#b9cde6',ray:'#b9cde6',badge:['#ffffff','#d6e0ec','#7d8ea6'],ink:'#1b2c45'},
 4:{bg:['#3a1450','#1e0a2c','#0c0414'],accent:'#d3a6e6',ray:'#d3a6e6',badge:['#f8eefc','#d9b6ea','#7a4a96'],ink:'#2e0c3e'},
 5:{bg:['#5a3306','#2a1603','#100801'],accent:'#ffd24d',ray:'#ffc23a',badge:['#fff6cf','#ffd36b','#d08a1c'],ink:'#4a2a02'},
 6:{bg:['#1a1a2e','#0e0e1c','#04040a'],accent:'#F6E7C1',ray:'#F6E7C1',badge:['#ffffff','#efe6cf','#b8a77e'],ink:'#2a2214'},
};

export type TierMomentData={kind:'up'|'down';rank:number;from:number;best:number;grade:string;name:string;emoji:string;title:string;unlocks:string[];headline:string;fromName:string;bestName:string;skipped:number};

/** The tier moment: a full-screen celebration for a new best tier, or a small note when you slip a tier. */
export function TierMoment({moment,onClose}:{moment:TierMomentData;onClose:()=>void}){
 return moment.kind==='up'?<TierUp moment={moment} onClose={onClose}/>:<TierDown moment={moment} onClose={onClose}/>;
}

function TierUp({moment,onClose}:{moment:TierMomentData;onClose:()=>void}){
 const look=LOOK[moment.rank]||LOOK[1],{width:W,height:H}=useWindowDimensions(),reduced=useReducedMotion();
 const shade=useRef(new Animated.Value(0)).current,flash=useRef(new Animated.Value(0)).current,badge=useRef(new Animated.Value(0)).current;
 const kicker=useRef(new Animated.Value(0)).current,head=useRef(new Animated.Value(0)).current,list=useRef(new Animated.Value(0)).current,button=useRef(new Animated.Value(0)).current;
 const spin=useRef(new Animated.Value(0)).current,glow=useRef(new Animated.Value(0)).current,wave=useRef(new Animated.Value(0)).current;
 const [burst,setBurst]=useState(0),[burst2,setBurst2]=useState(0),opened=useRef(Date.now()),closing=useRef(false);
 const big=moment.rank>=5;
 useEffect(()=>{
  const nd=true;
  const loops=[
   Animated.loop(Animated.timing(spin,{toValue:1,duration:big?11000:15000,easing:Easing.linear,useNativeDriver:nd})),
   Animated.loop(Animated.sequence([Animated.timing(glow,{toValue:1,duration:900,easing:Easing.inOut(Easing.quad),useNativeDriver:nd}),Animated.timing(glow,{toValue:0,duration:900,easing:Easing.inOut(Easing.quad),useNativeDriver:nd})])),
  ];
  const intro=Animated.parallel([
   Animated.timing(shade,{toValue:1,duration:220,useNativeDriver:nd}),
   Animated.sequence([Animated.delay(120),Animated.timing(flash,{toValue:1,duration:90,useNativeDriver:nd}),Animated.timing(flash,{toValue:0,duration:500,useNativeDriver:nd})]),
   Animated.timing(kicker,{toValue:1,delay:180,duration:320,easing:Easing.out(Easing.back(2)),useNativeDriver:nd}),
   Animated.spring(badge,{toValue:1,delay:200,friction:5,tension:70,useNativeDriver:nd}),
   Animated.timing(wave,{toValue:1,delay:260,duration:900,easing:Easing.out(Easing.cubic),useNativeDriver:nd}),
   Animated.spring(head,{toValue:1,delay:520,friction:6,tension:120,useNativeDriver:nd}),
   Animated.timing(list,{toValue:1,delay:850,duration:380,easing:Easing.out(Easing.quad),useNativeDriver:nd}),
   Animated.timing(button,{toValue:1,delay:1150,duration:300,useNativeDriver:nd}),
  ]);
  intro.start();if(!reduced)loops.forEach(l=>l.start());
  sound('menu-open');
  const timers=[setTimeout(()=>{celebrateHaptic();setBurst(1);},260)];
  // The higher the tier, the more it goes off: a second burst from A-list up.
  if(big)timers.push(setTimeout(()=>{outcomeHaptic('success');setBurst2(1);},900));
  return()=>{intro.stop();loops.forEach(l=>l.stop());timers.forEach(clearTimeout);};
 },[reduced]);
 const close=()=>{
  if(closing.current||Date.now()-opened.current<900)return;
  closing.current=true;tapHaptic();
  Animated.timing(shade,{toValue:0,duration:180,useNativeDriver:true}).start(()=>onClose());
 };
 const R=Math.hypot(W,H)*.65,RAYS=big?18:12;
 const rainbow=moment.rank===6?['#F6E7C1','#E9C46A','#d6e0ec','#C9A24A']:null;
 return <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={close}>
  <Animated.View style={[StyleSheet.absoluteFill,{opacity:shade}]}>
   <LinearGradient colors={look.bg} style={StyleSheet.absoluteFill}/>
   <View pointerEvents="none" style={[StyleSheet.absoluteFill,t.center]}>
    <Animated.View style={{position:'absolute',width:R*2,height:R*2,transform:[{rotate:spin.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']})}]}}>
     {Array.from({length:RAYS},(_,i)=>{const c=rainbow?rainbow[i%rainbow.length]:look.ray;return <View key={i} style={[StyleSheet.absoluteFill,{alignItems:'center',transform:[{rotate:`${i*360/RAYS}deg`}]}]}>
      <LinearGradient colors={[c+'00',c+(i%2?'30':'55'),'#ffffff'+(i%2?'14':'2c')]} style={{width:i%2?24:44,height:R,borderTopLeftRadius:30,borderTopRightRadius:30}}/>
     </View>;})}
    </Animated.View>
    <Animated.View style={[t.orb,{top:H*.22-60,backgroundColor:look.accent,opacity:glow.interpolate({inputRange:[0,1],outputRange:[.18,.36]}),transform:[{scale:glow.interpolate({inputRange:[0,1],outputRange:[.9,1.1]})}]}]}/>
    <Animated.View style={[t.wave,{top:H*.22,borderColor:look.accent,opacity:wave.interpolate({inputRange:[0,.15,1],outputRange:[0,.9,0]}),transform:[{scale:wave.interpolate({inputRange:[0,1],outputRange:[.4,3.6]})}]}]}/>
   </View>
   <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#fff',opacity:flash.interpolate({inputRange:[0,1],outputRange:[0,.55]})}]}/>
   <View style={[t.content,{paddingTop:Math.max(64,H*.09)}]}>
    <Animated.View style={{opacity:kicker,transform:[{translateY:kicker.interpolate({inputRange:[0,1],outputRange:[-16,0]})}]}}>
     <View style={[t.kicker,{borderColor:look.accent}]}><Text style={[t.kickerText,{color:look.accent}]}>{moment.skipped?`A NEW STANDING · UP ${moment.skipped+1}`:'A NEW STANDING'}</Text></View>
    </Animated.View>
    <Animated.View style={{transform:[{scale:badge},{rotate:badge.interpolate({inputRange:[0,1],outputRange:['-25deg','0deg']})}]}}>
     <LinearGradient colors={look.badge} start={{x:.2,y:0}} end={{x:.8,y:1}} style={[t.badge,{shadowColor:look.accent}]}>
      <View style={[t.badgeInner,{borderColor:look.ink+'33'}]}>
       <Text style={[t.grade,{color:look.ink}]}>{moment.grade}</Text>
       <Text style={[t.gradeSub,{color:look.ink}]}>LIST</Text>
      </View>
     </LinearGradient>
     <Text style={t.badgeEmoji}>{moment.emoji}</Text>
    </Animated.View>
    <Animated.View style={[t.center,{gap:6,opacity:head,transform:[{scale:head.interpolate({inputRange:[0,1],outputRange:[1.8,1]})}]}]}>
     <Text style={t.youAre}>{/^[AES]/.test(moment.name)?'The bards now call you an':'The bards now call you a'}</Text>
     <Text style={[t.tierName,{color:look.accent,textShadowColor:look.accent}]}>{moment.name.toUpperCase()}</Text>
     <Text style={t.celebrity}>hero of the Realms</Text>
    </Animated.View>
    <Animated.View style={[t.unlocks,{opacity:list,transform:[{translateY:list.interpolate({inputRange:[0,1],outputRange:[20,0]})}]}]}>
     <Text style={t.meaning}>{moment.title}</Text>
     {moment.unlocks.map(u=><View key={u} style={t.unlockRow}><Text style={[t.check,{color:look.accent}]}>✦</Text><Text style={t.unlockText}>{u}</Text></View>)}
    </Animated.View>
   </View>
   <Confetti fire={burst} origin={{x:.5,y:.26}} count={reduced?0:big?110:80} duration={2600}/>
   <Confetti fire={burst2} origin={{x:.5,y:.5}} count={reduced?0:90} duration={2800}/>
   <Animated.View style={[t.footer,{bottom:Math.max(40,H*.06),opacity:button,transform:[{translateY:button.interpolate({inputRange:[0,1],outputRange:[16,0]})}]}]}>
    <Text style={t.from}>{moment.fromName} → {moment.name}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${moment.headline}. Continue`} onPress={close} style={({pressed})=>[t.button,{backgroundColor:look.accent,transform:[{scale:pressed?.96:1}]}]}>
     <Text style={[t.buttonText,{color:look.ink}]}>Continue</Text>
    </Pressable>
   </Animated.View>
  </Animated.View>
 </Modal>;
}

/** Falling a tier: a small card, not a celebration. Your best tier is kept, so climbing back isn't celebrated again. */
function TierDown({moment,onClose}:{moment:TierMomentData;onClose:()=>void}){
 const rise=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.spring(rise,{toValue:1,friction:7,useNativeDriver:true}).start();outcomeHaptic('warning');},[]);
 const close=()=>{tapHaptic();onClose();};
 const where=moment.rank>0?(/^[AES]/.test(moment.name)?`an ${moment.name} hero`:`a ${moment.name} hero`):'Unknown';
 return <Modal visible transparent animationType="fade" onRequestClose={close}>
  <View style={t.shade}>
   <Animated.View style={[t.card,{opacity:rise,transform:[{translateY:rise.interpolate({inputRange:[0,1],outputRange:[30,0]})}]}]}>
    <Text style={t.downIcon}>🍂</Text>
    <Text style={t.downTitle}>You slipped to {moment.rank>0?moment.name:'Unknown'}</Text>
    <Text style={t.downBody}>You were {moment.fromName}, and now you're {where}. Your best is still {moment.bestName}. Deeds, great events and anything that earns Renown or Patronage will win it back.</Text>
    <Pressable accessibilityRole="button" onPress={close} style={({pressed})=>[t.downButton,{opacity:pressed?.8:1}]}><Text style={t.downButtonText}>Continue</Text></Pressable>
   </Animated.View>
  </View>
 </Modal>;
}

const t=StyleSheet.create({
 center:{alignItems:'center',justifyContent:'center'},
 orb:{position:'absolute',width:320,height:320,borderRadius:160,alignSelf:'center'},
 wave:{position:'absolute',width:200,height:200,borderRadius:100,borderWidth:6,alignSelf:'center'},
 content:{flex:1,alignItems:'center',gap:18,paddingHorizontal:24},
 kicker:{borderWidth:2,borderRadius:16,paddingHorizontal:14,paddingVertical:5,backgroundColor:'rgba(0,0,0,.25)'},
 kickerText:{fontSize:12,fontFamily:F.caps,letterSpacing:3},
 badge:{width:150,height:150,borderRadius:75,alignItems:'center',justifyContent:'center',borderWidth:4,borderColor:'rgba(255,255,255,.85)',shadowOpacity:.95,shadowRadius:30,shadowOffset:{width:0,height:0},elevation:16},
 badgeInner:{width:118,height:118,borderRadius:59,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(255,255,255,.55)',borderWidth:2},
 grade:{fontSize:66,lineHeight:76,fontFamily:F.display},gradeSub:{fontSize:13,fontFamily:F.caps,letterSpacing:4,marginTop:-6},
 badgeEmoji:{position:'absolute',right:-8,top:-6,fontSize:40,lineHeight:48},
 youAre:{fontSize:20,fontFamily:F.semi,color:'rgba(255,255,255,.85)',textAlign:'center'},
 tierName:{fontSize:50,lineHeight:60,fontFamily:F.display,letterSpacing:2,textAlign:'center',textShadowRadius:20,textShadowOffset:{width:0,height:0}},
 celebrity:{fontSize:24,fontFamily:F.display,color:'#fff',textAlign:'center'},
 unlocks:{alignSelf:'stretch',maxWidth:420,width:'100%',marginHorizontal:'auto',gap:8,padding:16,borderRadius:18,backgroundColor:'rgba(255,255,255,.08)',borderWidth:1,borderColor:'rgba(255,255,255,.16)'},
 meaning:{fontSize:16,fontFamily:F.caps,color:'#fff',textAlign:'center',marginBottom:2},
 unlockRow:{flexDirection:'row',gap:8,alignItems:'flex-start'},check:{fontSize:15,lineHeight:20,fontFamily:F.caps},
 unlockText:{flex:1,fontSize:14.5,lineHeight:20,fontFamily:F.semi,color:'rgba(255,255,255,.9)'},
 footer:{position:'absolute',left:24,right:24,alignItems:'center',gap:10},
 from:{fontSize:13,fontFamily:F.semi,color:'rgba(255,255,255,.65)',letterSpacing:.5},
 button:{alignSelf:'stretch',maxWidth:420,width:'100%',borderRadius:22,paddingVertical:15,alignItems:'center',borderWidth:2,borderColor:'rgba(255,255,255,.75)'},
 buttonText:{fontSize:19,fontFamily:F.caps,letterSpacing:.5},
 shade:{flex:1,backgroundColor:'rgba(26,18,12,.6)',alignItems:'center',justifyContent:'center',padding:24},
 card:{width:'100%',maxWidth:380,backgroundColor:V.paper,borderRadius:14,padding:20,gap:10,alignItems:'center',borderWidth:2,borderColor:'#C9A24A'},
 downIcon:{fontSize:40,lineHeight:48},
 downTitle:{fontSize:20,fontFamily:F.display,color:V.moon,textAlign:'center'},
 downBody:{fontSize:14.5,lineHeight:20,fontFamily:F.body,color:V.chrome,textAlign:'center'},
 downButton:{marginTop:4,alignSelf:'stretch',backgroundColor:V.cyan,borderRadius:16,paddingVertical:12,alignItems:'center'},
 downButtonText:{color:'#fff4d2',fontSize:17,fontFamily:F.caps},
});
