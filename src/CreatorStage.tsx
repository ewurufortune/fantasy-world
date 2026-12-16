import Text from './CampaignText';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Animated,Easing,Image,Pressable,StyleSheet,View,type StyleProp,type ViewStyle} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {LinearGradient} from './RoundedLinearGradient';
import {F} from './classic/vice/theme';
import {sound} from './audio';
import {tapHaptic} from './haptics';

// Fantasy World's creator, on parchment: you stand in the castle courtyard while the folk of Bree and travellers
// passing through The Prancing Pony remark on your look. Shared by "Create your hero", "Make it yours" and the dressing room.
export const C={
 ink:'#24180F',soft:'#6B5A45',faint:'#A8977A',card:'#FBF5E6',cardEdge:'rgba(60,38,16,.16)',
 live:'#A8261C',hot:'#B5473A',sun:'#C8921E',lime:'#3F7A3A',sky:'#2D4F94',grape:'#6B3F8F',
 wash:['#F4ECD8','#EFE5CF','#E6DABF'] as const,
};
export const press=(fn:()=>void,feel=true)=>({onPressIn:()=>sound('ui-click'),onPress:()=>{if(feel)tapHaptic();fn();}});

/** The bright page behind every creator screen. */
export function CreatorBackdrop({children,style}:{children?:ReactNode;style?:StyleProp<ViewStyle>}){
 return <LinearGradient colors={C.wash} start={{x:0,y:0}} end={{x:.4,y:1}} style={[{flex:1},style]}>
  <View pointerEvents="none" style={[st.blob,{top:-80,right:-60,backgroundColor:'rgba(200,146,30,.16)'}]}/>
  <View pointerEvents="none" style={[st.blob,{top:220,left:-110,backgroundColor:'rgba(45,79,148,.08)'}]}/>
  <View pointerEvents="none" style={[st.blob,{bottom:-90,right:-80,backgroundColor:'rgba(255,95,162,.16)'}]}/>
  {children}
 </LinearGradient>;
}

// Folk in the courtyard. Each change of look brings the next remark in.
const CHAT=[
 ['Barliman Butterbur','fit for the high table, that'],['Wren','turn round, let us see'],['Hal the smith','good leather. who stitched it?'],
 ['Dandelion','I feel a ballad coming on'],['Pippin Took','very dashing. second breakfast?'],['Madam Rosmerta','Hogsmeade would stare'],
 ['Corin','they’d wave you through Minas Tirith'],['Zoltan Chivay','ha! proper road gear'],['Hot Pie','you look like a real knight'],
 ['Maera','take a flower for your collar'],['Bronn','fancy. can you swing a sword in it?'],['Mr. Tumnus','splendid, quite splendid'],
] as const;
const CHAT_COLOR=['#A8261C','#6B3F8F','#3F7A3A','#9A6A12','#7A3B2E','#2D4F94'];

function ChatBubble({who,line,color,delay}:{who:string;line:string;color:string;delay:number}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.spring(a,{toValue:1,delay,useNativeDriver:true,friction:6,tension:90}).start();},[]);
 return <Animated.View style={[st.bubble,{opacity:a,transform:[{translateX:a.interpolate({inputRange:[0,1],outputRange:[-18,0]})},{scale:a.interpolate({inputRange:[0,1],outputRange:[.85,1]})}]}]}>
  <Text numberOfLines={1} style={st.bubbleText}><Text style={{fontFamily:F.heavy,color}}>{who} </Text>{line}</Text>
 </Animated.View>;
}

function Heart({x,delay,icon,color}:{x:number;delay:number;icon:keyof typeof Ionicons.glyphMap;color:string}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const loop=Animated.loop(Animated.sequence([Animated.delay(delay),Animated.timing(a,{toValue:1,duration:2600,easing:Easing.out(Easing.quad),useNativeDriver:true}),Animated.timing(a,{toValue:0,duration:0,useNativeDriver:true})]));loop.start();return()=>loop.stop();},[]);
 return <Animated.View pointerEvents="none" style={{position:'absolute',right:x,bottom:46,opacity:a.interpolate({inputRange:[0,.15,.8,1],outputRange:[0,1,.9,0]}),transform:[{translateY:a.interpolate({inputRange:[0,1],outputRange:[0,-120]})},{translateX:a.interpolate({inputRange:[0,.5,1],outputRange:[0,-8,4]})},{scale:a.interpolate({inputRange:[0,.2,1],outputRange:[.5,1.1,.9]})}]}}>
  <Ionicons name={icon} size={20} color={color}/>
 </Animated.View>;
}

/**
 * The courtyard the character stands in while you dress: the castle title art (assets/ui/fantasy-world/title.webp),
 * a place tag, a count of townsfolk gathered round, and their remarks. `beat` changes whenever the look changes, so
 * the crowd reacts and grows. `children` is the character (and anything laid over it).
 */
export function StreamStage({beat,height,children,style,topLeft,compactChat=false}:{beat:number;height:number;children:ReactNode;style?:StyleProp<ViewStyle>;topLeft?:ReactNode;compactChat?:boolean}){
 const [lines,setLines]=useState<{key:number;i:number}[]>([{key:0,i:0},{key:1,i:1}]);
 const gathered=12+beat*3,[w,setW]=useState(0);
 // The art is 1080 x 1920 with the terrace floor at y ~1560: scale it to the stage's width and slide it so that floor
 // sits under the character's feet, near the bottom of the stage.
 const k=w/1080,artH=1920*k,artTop=Math.max(height-artH,Math.min(0,height*.9-1560*k));
 useEffect(()=>{if(!beat)return;setLines(l=>[...l.slice(-1),{key:beat+1,i:(beat+1)%CHAT.length}]);},[beat]);
 return <View onLayout={e=>setW(e.nativeEvent.layout.width)} style={[st.stage,{height},style]}>
  {w?<Image source={require('../assets/ui/fantasy-world/title.webp')} resizeMode="cover" style={{position:'absolute',left:0,top:artTop,width:w,height:artH}}/>:null}
  <LinearGradient pointerEvents="none" colors={['rgba(20,12,6,.35)','rgba(20,12,6,0)','rgba(20,12,6,0)','rgba(20,12,6,.45)']} locations={[0,.25,.7,1]} style={StyleSheet.absoluteFill}/>
  <View pointerEvents="none" style={[st.shadow,{bottom:height*.06}]}/>
  {children}
  <View pointerEvents="none" style={st.overlayTop}>
   {topLeft??<View style={st.livePill}><Ionicons name="shield" size={12} color="#fff"/><Text style={st.liveText}>BREE</Text></View>}
   <View style={st.viewerPill}><Ionicons name="people" size={13} color={C.ink}/><Text style={st.viewerText}>{gathered} watching</Text></View>
  </View>
  <View pointerEvents="none" style={[st.chat,compactChat&&{bottom:30}]}>{lines.map(l=>{const [who,line]=CHAT[l.i];return <ChatBubble key={l.key} who={who} line={line} color={CHAT_COLOR[l.i%CHAT_COLOR.length]} delay={l.key<2?l.key*220:0}/>;})}</View>
  <Heart x={18} delay={0} icon="star" color={C.sun}/><Heart x={34} delay={900} icon="flower" color={C.hot}/><Heart x={14} delay={1700} icon="star" color={C.sun}/>
 </View>;
}

/** A big glossy candy button. `tone` picks the gradient. */
export function CandyButton({label,icon,onPress,disabled,tone='live',small,style}:{label:string;icon?:keyof typeof Ionicons.glyphMap;onPress:()=>void;disabled?:boolean;tone?:'live'|'sky'|'grape'|'sun';small?:boolean;style?:StyleProp<ViewStyle>}){
 const g={live:['#C4473A',C.live,'#6E140D'],sky:['#4A6CB0',C.sky,'#1E3770'],grape:['#8A5CAE',C.grape,'#4A2866'],sun:['#E0B24A',C.sun,'#8F6410']}[tone] as unknown as readonly [string,string,string];
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled:!!disabled}} disabled={disabled} {...press(onPress)} style={({pressed})=>[{borderRadius:small?16:22,transform:[{scale:pressed?.96:1}]},!disabled&&st.candyShadow,style]}>
  <LinearGradient colors={disabled?['#EDE4D0','#E4D9C1','#DACDB2']:g} start={{x:0,y:0}} end={{x:1,y:1}} style={{height:small?46:58,borderRadius:small?16:22,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingHorizontal:16}}>
   <View pointerEvents="none" style={[st.gloss,{borderTopLeftRadius:small?16:22,borderTopRightRadius:small?16:22}]}/>
   {icon?<Ionicons name={icon} size={small?17:20} color={disabled?C.faint:'#fff'}/>:null}
   <Text numberOfLines={1} style={{fontFamily:F.heavy,fontSize:small?15:19,color:disabled?C.faint:'#fff',textShadowColor:disabled?'transparent':'rgba(40,20,8,.3)',textShadowRadius:4,textShadowOffset:{width:0,height:1}}}>{label}</Text>
  </LinearGradient>
 </Pressable>;
}

const st=StyleSheet.create({
 blob:{position:'absolute',width:280,height:280,borderRadius:140},
 stage:{borderRadius:28,overflow:'hidden',borderWidth:3,borderColor:'#DCCDAA',shadowColor:'#3C2610',shadowOpacity:.22,shadowRadius:18,shadowOffset:{width:0,height:8},elevation:6,backgroundColor:'#2A2236'},
 shadow:{position:'absolute',alignSelf:'center',width:150,height:22,borderRadius:80,backgroundColor:'rgba(0,0,0,.35)'},
 overlayTop:{position:'absolute',top:12,left:12,right:12,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 livePill:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:C.live,paddingHorizontal:10,height:26,borderRadius:9},
 liveDot:{width:7,height:7,borderRadius:4,backgroundColor:'#fff'},
 liveText:{fontFamily:F.mono,fontSize:12,color:'#fff',letterSpacing:1.5},
 viewerPill:{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'rgba(251,245,230,.92)',paddingHorizontal:10,height:26,borderRadius:9},
 viewerText:{fontFamily:F.mono,fontSize:12,color:C.ink},
 chat:{position:'absolute',left:10,bottom:12,gap:5,maxWidth:'44%'},
 bubble:{alignSelf:'flex-start',backgroundColor:'rgba(251,245,230,.94)',borderRadius:12,paddingHorizontal:9,paddingVertical:5,shadowColor:'#3C2610',shadowOpacity:.12,shadowRadius:6,shadowOffset:{width:0,height:2}},
 bubbleText:{fontFamily:F.semi,fontSize:11,color:C.ink},
 candyShadow:{shadowColor:'#3C2610',shadowOpacity:.3,shadowRadius:12,shadowOffset:{width:0,height:6},elevation:5},
 gloss:{position:'absolute',top:0,left:0,right:0,height:'48%',backgroundColor:'rgba(255,255,255,.22)'},
});
