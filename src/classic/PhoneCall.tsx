import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {ActivityIndicator,Animated,Pressable,StyleSheet,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../CampaignText';
import {GameDialog} from '../GameUI';
import {InsetView} from '../SafeInsets';
import {tapHaptic} from '../haptics';
import {sound} from '../audio';
import {cachedPose,requestPose,PoseRenderer,type Pose} from '../PortraitCache';
import {Stage} from './frames/Stage';
import {poseAt} from './places/snap';
import {DealBox} from './CityScreens';
import {F,V} from './vice/theme';
import type {LocationId} from '../location-assets';
import type {Appearance} from '../character-types';

// A phone call, drawn the way comics draw one: the screen cut by a jagged white slash, the caller above it on the
// left, you below it on the right, turned to face each other. Plain gradients behind you both, no rooms.
// The two people are still pictures (cached poses, PortraitCache), not live characters: a live character is its own
// WebView holding the 57 MB character file, while a picture is one small PNG that's on disk after the first call.
// Fantasy World: there are no phones in the Realms. A "call" is a sending: the caller's likeness shimmering in a
// megascope glass, so you see each other across the miles. No phone poses either (src/character.mjs story actions):
// 23 'Suspicious look around' while the glass shimmers, 22 'Whisper / lean closer' for the caller and 1 'Listening
// idle' for you once you answer.
const CHECKING_PHONE=23,ON_A_CALL=22,LISTENING=1;
// The slash runs from this far down the left edge to this far down the right edge. The caller's panel is the wedge
// above it (tall on the left, where they stand); yours is the wedge below it (tall on the right, where you stand).
const LEFT_Y=.6,RIGHT_Y=.3;
const CALLER_BG=['#7FA7D9','#3A4F8F','#1B1F45'] as const,YOU_BG=['#F0C77A','#B4743A','#4A2814'] as const;

export type CallSide={name:string;look:Appearance;
 /** Where they are (kept for callers; the picture no longer paints the room). */room?:LocationId;seated?:boolean};
export type CallDeal=import('./DealBox').Deal;

/** One wedge of the split screen: everything inside `children` (laid out in screen coordinates) shown only on one
 * side of the slash. A big square turned to the slash's angle cuts it; the content is turned back so it sits straight. */
function Wedge({w,h,above,children}:{w:number;h:number;above:boolean;children:ReactNode}){
 const dy=(RIGHT_Y-LEFT_Y)*h,angle=Math.atan2(dy,w),D=Math.ceil(Math.hypot(w,h)*2.2),mid={x:w/2,y:(LEFT_Y+RIGHT_Y)/2*h};
 return <View pointerEvents="none" style={{position:'absolute',left:mid.x-D/2,top:mid.y-D/2,width:D,height:D,transform:[{rotate:`${angle}rad`}]}}>
  <View style={{position:'absolute',left:0,width:D,top:above?0:D/2,height:D/2,overflow:'hidden'}}>
   <View style={{position:'absolute',left:(D-w)/2,top:(D-h)/2-(above?0:D/2),width:w,height:h,transform:[{rotate:`${-angle}rad`}]}}>{children}</View>
  </View>
 </View>;
}

/** The slash itself: a still, jagged white line with ink edges. The ink is wide enough to cover the straight cut
 * between the two panels underneath it. */
function Slash({w,h}:{w:number;h:number}){
 const dy=(RIGHT_Y-LEFT_Y)*h,angle=Math.atan2(dy,w),len=Math.hypot(w,dy)+60,mid={x:w/2,y:(LEFT_Y+RIGHT_Y)/2*h};
 const SEG=22,RISE=7,n=Math.ceil(len/SEG),tilt=Math.atan2(RISE*2,SEG),run=Math.hypot(SEG,RISE*2);
 const zig=(color:string,thick:number)=>Array.from({length:n},(_,i)=><View key={color+i} style={{position:'absolute',left:i*SEG+SEG/2-run/2-thick/2,top:20-thick/2,width:run+thick,height:thick,borderRadius:thick/2,backgroundColor:color,transform:[{rotate:`${(i%2===0?-1:1)*tilt}rad`}]}}/>);
 return <View pointerEvents="none" style={{position:'absolute',left:mid.x-len/2,top:mid.y-20,width:len,height:40,transform:[{rotate:`${angle}rad`}]}}>
  {zig('#14101c',22)}{zig('#fffdf4',9)}
 </View>;
}

/** Someone's pose as a picture: drawn at once if it's cached, else rendered once by the hidden PoseRenderer. */
function usePose(look:Appearance,pose:Pose){
 const key=JSON.stringify(pose);
 const [uri,setUri]=useState<string|null>(()=>cachedPose(look,pose));
 useEffect(()=>{
  let live=true;const ready=cachedPose(look,pose);setUri(ready);
  if(!ready)requestPose(look,pose).then(u=>{if(live)setUri(u);}).catch(()=>{});
  return ()=>{live=false;};
 },[look,key]);// eslint-disable-line react-hooks/exhaustive-deps
 return uri;
}
const poseFor=(action:number):Pose=>({action,at:poseAt(action),sharp:true});

/** A comic caption box: who's in this panel. */
function Caption({text,sub,style,tone}:{text:string;sub?:string;style:any;tone:'caller'|'you'}){
 return <View pointerEvents="none" style={[cs.caption,tone==='you'?cs.captionYou:null,style]}>
  <Text translate={false} numberOfLines={1} style={cs.captionText}>{text}</Text>
  {sub?<Text numberOfLines={1} style={cs.captionSub}>{sub}</Text>:null}
 </View>;
}

/** "A SENDING!" lettering that shivers while the glass shimmers. */
function Ring({style}:{style:any}){
 const shake=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const loop=Animated.loop(Animated.sequence([...[1,-1,1,-1,0].map(v=>Animated.timing(shake,{toValue:v,duration:60,useNativeDriver:true})),Animated.delay(520)]));loop.start();return ()=>loop.stop();},[shake]);
 return <Animated.View pointerEvents="none" style={[style,{transform:[{rotate:'-12deg'},{translateX:shake.interpolate({inputRange:[-1,1],outputRange:[-4,4]})}]}]}>
  <Text style={cs.ring}>A SENDING!</Text><Text style={[cs.ring,{fontSize:20,marginLeft:26,marginTop:-2}]}>the glass shimmers</Text>
 </Animated.View>;
}

/**
 * The call: it rings (answer or decline), then plays like a pitch scene — the caller's lines one beat at a time, the
 * deal on the last beat with the same Yes / No the in-person pitch has.
 */
export function PhoneCall({caller,you,beats,deal,tier,count,onYes,onNo,onDecline,onLater,start,replies}:{start?:{answered?:boolean;beat?:number};
 /** In place of Yes / No on the last beat (a follow-up call: one warm reply). */replies?:{id:string;label:string;onPress:()=>void}[];caller:CallSide&{role?:string;tier?:string};you:CallSide;beats:string[];deal:CallDeal;tier?:string;
 /** "2 of 3" when calls come in back to back. */count?:string;onYes:()=>void;onNo:()=>void;
 /** Not picking up: the offer stays on your list, unanswered, like walking away from a pitch with "Later". */onDecline:()=>void;onLater?:()=>void}){
 const [size,setSize]=useState({w:0,h:0}),[answered,setAnswered]=useState(!!start?.answered),[beat,setBeat]=useState(start?.beat??0);
 const {w,h}=size,last=beat>=beats.length-1;
 // It rings twice while you decide.
 useEffect(()=>{if(answered)return;sound('phone-notification');const t=setTimeout(()=>sound('phone-notification'),2200);return ()=>clearTimeout(t);},[answered]);
 const insets=useSafeAreaInsets();
 // Ask for all three pictures up front (yours answering comes right after the ring), caller first.
 const callerPose=useMemo(()=>poseFor(ON_A_CALL),[]),ringPose=useMemo(()=>poseFor(CHECKING_PHONE),[]);
 const listenPose=useMemo(()=>poseFor(LISTENING),[]);
 const callerUri=usePose(caller.look,callerPose),ringUri=usePose(you.look,ringPose),talkUri=usePose(you.look,listenPose);
 const youUri=answered?talkUri:ringUri;
 const callerAction={id:ON_A_CALL,sequence:0},youAction={id:answered?LISTENING:CHECKING_PHONE,sequence:0};
 const nameTop=insets.top+64;
 return <View style={{flex:1,backgroundColor:'#14101c'}} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize({w:width,h:height});}}>
  {w?<>
   <Wedge w={w} h={h} above>
    <LinearGradient colors={CALLER_BG} start={{x:0,y:0}} end={{x:.4,y:1}} style={StyleSheet.absoluteFill}/>
    <View style={{position:'absolute',left:0,top:nameTop,width:w,height:LEFT_Y*h-nameTop+8}}>
     <Stage backdrop={null} appearance={caller.look} action={callerAction} still={callerUri} paused shot="waist" frameX={.32}/>
     {!callerUri?<ActivityIndicator color="#ffffffaa" style={{position:'absolute',left:w*.3-10,top:'40%'}}/>:null}
    </View>
   </Wedge>
   <Wedge w={w} h={h} above={false}>
    <LinearGradient colors={YOU_BG} start={{x:1,y:0}} end={{x:.6,y:1}} style={StyleSheet.absoluteFill}/>
    {/* Full length down to the bottom of the screen; the dialog or the answer buttons sit over your legs. */}
    <View style={{position:'absolute',left:0,top:RIGHT_Y*h+72,width:w,height:h-RIGHT_Y*h-72}}>
     <Stage backdrop={null} appearance={you.look} action={youAction} still={youUri} paused shot="full" spot={{flip:true}} frameX={.68}/>
     {!youUri?<ActivityIndicator color="#ffffffaa" style={{position:'absolute',left:w*.68-10,top:'40%'}}/>:null}
    </View>
   </Wedge>
   <Slash w={w} h={h}/>
   <Caption tone="caller" text={caller.name} sub={caller.role} style={{left:12,top:nameTop}}/>
   <Caption tone="you" text={you.name} style={{right:14,top:RIGHT_Y*h+40}}/>
   {!answered?<Ring style={{position:'absolute',left:w*.08,top:LEFT_Y*h+40}}/>:null}
  </>:null}
  <PoseRenderer/>
  <InsetView edges={['top']} pointerEvents="box-none" style={cs.top}>
   <View style={cs.pill}><Text style={cs.pillText}>🔮 {answered?'In the glass':'A sending'}{count?` · ${count}`:''}</Text></View>
   {onLater?<Pressable accessibilityRole="button" onPress={onLater} style={({pressed})=>[cs.pill,{opacity:pressed?.8:1}]}><Text style={cs.pillText}>Later ›</Text></Pressable>:null}
  </InsetView>
  <InsetView edges={['bottom']} pointerEvents="box-none" style={{position:'absolute',left:0,right:0,bottom:0}}>
   {!answered?<View style={cs.ringBar}>
    <CallButton label="Cover the glass" color="#8E1F17" glyph="✕" onPress={onDecline}/>
    <CallButton label="Look in" color="#2D4F94" glyph="🔮" onPress={()=>setAnswered(true)}/>
   </View>:<>
    {last?<DealBox deal={deal}/>:null}
    <GameDialog side={.22} speaker={caller.name} character={{celebrityTier:tier}} message={beats[beat]} label="Continue" onContinue={()=>setBeat(Math.min(beat+1,beats.length-1))}
     options={last?replies||[{id:'yes',label:"Yes, I'm in",onPress:onYes},{id:'no',label:'No thanks',onPress:onNo}]:undefined}/>
   </>}
  </InsetView>
 </View>;
}

function CallButton({label,color,glyph,onPress}:{label:string;color:string;glyph:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>({alignItems:'center',gap:6,transform:[{scale:pressed?.94:1}]})}>
  <View style={[cs.callBtn,{backgroundColor:color}]}><Text style={{fontSize:28,color:'#fff',fontWeight:'900'}}>{glyph}</Text></View>
  <Text style={cs.callLabel}>{label}</Text>
 </Pressable>;
}

const cs=StyleSheet.create({
 top:{position:'absolute',top:0,left:0,right:0,flexDirection:'row',justifyContent:'space-between',paddingHorizontal:12,paddingTop:10},
 pill:{marginTop:8,paddingHorizontal:12,paddingVertical:7,borderRadius:16,backgroundColor:'#1E140Ccc',borderWidth:1,borderColor:'#C9A14A88'},
 pillText:{fontFamily:F.caps,color:'#F6E3C4',fontSize:12.5,letterSpacing:.4},
 caption:{position:'absolute',maxWidth:'62%',paddingHorizontal:10,paddingVertical:5,backgroundColor:V.plush,borderWidth:2,borderColor:'#C9A14A',borderRadius:4,transform:[{rotate:'-2deg'}],shadowColor:'#000',shadowOpacity:.4,shadowRadius:0,shadowOffset:{width:3,height:3}},
 captionYou:{backgroundColor:V.paper,transform:[{rotate:'2deg'}]},
 captionText:{fontFamily:F.display,color:V.ink,fontSize:15,letterSpacing:.5},
 captionSub:{fontFamily:F.semi,color:V.inkSoft,fontSize:11.5,marginTop:1},
 ring:{fontFamily:F.display,color:'#F3D27A',fontSize:30,textShadowColor:'#1E140C',textShadowRadius:0,textShadowOffset:{width:3,height:3}},
 ringBar:{flexDirection:'row',justifyContent:'space-around',paddingHorizontal:30,paddingBottom:28,paddingTop:16},
 callBtn:{width:72,height:72,borderRadius:36,alignItems:'center',justifyContent:'center',borderWidth:3,borderColor:'#C9A14A',shadowColor:'#000',shadowOpacity:.45,shadowRadius:0,shadowOffset:{width:3,height:4}},
 callLabel:{fontFamily:F.caps,color:'#F6E3C4',fontSize:13.5,textShadowColor:'#000',textShadowRadius:3,textShadowOffset:{width:0,height:1}},
});
