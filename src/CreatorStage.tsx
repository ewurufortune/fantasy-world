import Text from './CampaignText';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Animated,Easing,Pressable,StyleSheet,View,type StyleProp,type ViewStyle} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {LinearGradient} from './RoundedLinearGradient';
import {F} from './classic/vice/theme';
import {sound} from './audio';
import {tapHaptic} from './haptics';

// Going Live's creator in daylight: a Miami-sunset stream preview with a ring light, a LIVE tally,
// a viewer count and real streamers reacting in chat while you dress. Shared by "Create your streamer",
// "Make it yours" and the glam room.
export const C={
 ink:'#22163F',soft:'#6E6590',faint:'#A79FC2',card:'#FFFFFF',cardEdge:'rgba(120,92,190,.14)',
 live:'#FF4B3A',hot:'#FF5FA2',sun:'#FFB648',lime:'#3DDC97',sky:'#3D8BFF',grape:'#7C5CFF',
 wash:['#FFF4E6','#FFE1EC','#E4E6FF'] as const,
};
export const press=(fn:()=>void,feel=true)=>({onPressIn:()=>sound('ui-click'),onPress:()=>{if(feel)tapHaptic();fn();}});

/** The bright page behind every creator screen. */
export function CreatorBackdrop({children,style}:{children?:ReactNode;style?:StyleProp<ViewStyle>}){
 return <LinearGradient colors={C.wash} start={{x:0,y:0}} end={{x:.4,y:1}} style={[{flex:1},style]}>
  <View pointerEvents="none" style={[st.blob,{top:-80,right:-60,backgroundColor:'rgba(255,182,72,.28)'}]}/>
  <View pointerEvents="none" style={[st.blob,{top:220,left:-110,backgroundColor:'rgba(124,92,255,.14)'}]}/>
  <View pointerEvents="none" style={[st.blob,{bottom:-90,right:-80,backgroundColor:'rgba(255,95,162,.16)'}]}/>
  {children}
 </LinearGradient>;
}

// Real streamers in the chat. Each change of look brings the next line in.
const CHAT=[
 ['KaiCenat','fit is CRAZY 🔥'],['Valkyrae','the hair ate 💅'],['xQc','W drip'],['IShowSpeed','SEWEYYY 🐐'],
 ['Pokimane','love the colors!'],['Jynxzi','he’s cooking fr'],['Sketch','what’s up brother'],['Ludwig','10/10 fit'],
 ['Fanum','that’s tuff'],['Duke Dennis','Miami ready'],['HasanAbi','ok I see you'],['Adin Ross','W fit 📈'],
] as const;
const CHAT_COLOR=['#FF4B3A','#7C5CFF','#16A36B','#FF8A00','#E0408A','#3D8BFF'];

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
 * The stream preview the character stands in. `beat` changes whenever the look changes, so chat reacts
 * and the viewer count ticks up. `children` is the character (and anything laid over it).
 */
export function StreamStage({beat,height,children,style,topLeft,compactChat=false}:{beat:number;height:number;children:ReactNode;style?:StyleProp<ViewStyle>;topLeft?:ReactNode;compactChat?:boolean}){
 const [lines,setLines]=useState<{key:number;i:number}[]>([{key:0,i:0},{key:1,i:1}]);
 const viewers=1204+beat*37;
 useEffect(()=>{if(!beat)return;setLines(l=>[...l.slice(-1),{key:beat+1,i:(beat+1)%CHAT.length}]);},[beat]);
 const ring=Math.min(height*.78,300);
 return <View style={[st.stage,{height},style]}>
  <LinearGradient colors={['#8FD3FF','#FFD0B5','#FF9EC4']} locations={[0,.58,1]} style={StyleSheet.absoluteFill}/>
  {/* sun and sunbeams */}
  <View pointerEvents="none" style={[st.sun,{width:ring*1.25,height:ring*1.25,borderRadius:ring,top:height*.06,marginLeft:-ring*.625}]}/>
  {/* skyline along the horizon */}
  <View pointerEvents="none" style={[st.skyline,{bottom:height*.19}]}>
   {[38,62,44,90,56,120,70,48,100,64,40,84,52].map((h,i)=><View key={i} style={{width:i%3?18:26,height:h*height/420,backgroundColor:'rgba(255,255,255,.42)',borderTopLeftRadius:3,borderTopRightRadius:3}}/>)}
  </View>
  {/* floor: a pastel studio deck */}
  <LinearGradient pointerEvents="none" colors={['#FFE9F2','#FFD6E6']} style={[st.floor,{height:height*.21}]}/>
  {/* ring light */}
  <View pointerEvents="none" style={[st.ring,{width:ring,height:ring,borderRadius:ring/2,top:height*.08,marginLeft:-ring/2}]}/>
  <View pointerEvents="none" style={[st.ringGlow,{width:ring+30,height:ring+30,borderRadius:(ring+30)/2,top:height*.08-15,marginLeft:-(ring+30)/2}]}/>
  <View pointerEvents="none" style={[st.shadow,{bottom:height*.06}]}/>
  {children}
  {/* stream overlay */}
  <View pointerEvents="none" style={st.overlayTop}>
   {topLeft??<View style={st.livePill}><View style={st.liveDot}/><Text style={st.liveText}>LIVE</Text></View>}
   <View style={st.viewerPill}><Ionicons name="eye" size={13} color={C.ink}/><Text style={st.viewerText}>{viewers.toLocaleString('en-US')}</Text></View>
  </View>
  <View pointerEvents="none" style={[st.chat,compactChat&&{bottom:30}]}>{lines.map(l=>{const [who,line]=CHAT[l.i];return <ChatBubble key={l.key} who={who} line={line} color={CHAT_COLOR[l.i%CHAT_COLOR.length]} delay={l.key<2?l.key*220:0}/>;})}</View>
  <Heart x={18} delay={0} icon="heart" color={C.live}/><Heart x={34} delay={900} icon="star" color={C.sun}/><Heart x={14} delay={1700} icon="heart" color={C.hot}/>
 </View>;
}

/** A big glossy candy button. `tone` picks the gradient. */
export function CandyButton({label,icon,onPress,disabled,tone='live',small,style}:{label:string;icon?:keyof typeof Ionicons.glyphMap;onPress:()=>void;disabled?:boolean;tone?:'live'|'sky'|'grape'|'sun';small?:boolean;style?:StyleProp<ViewStyle>}){
 const g={live:[C.sun,C.live,C.hot],sky:['#6FD3FF',C.sky,'#5B6CFF'],grape:['#B48CFF',C.grape,'#5B3FD9'],sun:['#FFE27A',C.sun,'#FF8A3D']}[tone] as unknown as readonly [string,string,string];
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled:!!disabled}} disabled={disabled} {...press(onPress)} style={({pressed})=>[{borderRadius:small?16:22,transform:[{scale:pressed?.96:1}]},!disabled&&st.candyShadow,style]}>
  <LinearGradient colors={disabled?['#ECE8F5','#E2DDEE','#DAD4E8']:g} start={{x:0,y:0}} end={{x:1,y:1}} style={{height:small?46:58,borderRadius:small?16:22,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingHorizontal:16}}>
   <View pointerEvents="none" style={[st.gloss,{borderTopLeftRadius:small?16:22,borderTopRightRadius:small?16:22}]}/>
   {icon?<Ionicons name={icon} size={small?17:20} color={disabled?C.faint:'#fff'}/>:null}
   <Text numberOfLines={1} style={{fontFamily:F.heavy,fontSize:small?15:19,color:disabled?C.faint:'#fff',textShadowColor:disabled?'transparent':'rgba(120,20,40,.25)',textShadowRadius:4,textShadowOffset:{width:0,height:1}}}>{label}</Text>
  </LinearGradient>
 </Pressable>;
}

const st=StyleSheet.create({
 blob:{position:'absolute',width:280,height:280,borderRadius:140},
 stage:{borderRadius:28,overflow:'hidden',borderWidth:3,borderColor:'#fff',shadowColor:'#7C5CFF',shadowOpacity:.22,shadowRadius:18,shadowOffset:{width:0,height:8},elevation:6,backgroundColor:'#FFD0B5'},
 sun:{position:'absolute',left:'50%',backgroundColor:'rgba(255,240,180,.55)'},
 skyline:{position:'absolute',left:0,right:0,flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',paddingHorizontal:6},
 floor:{position:'absolute',left:0,right:0,bottom:0,borderTopWidth:2,borderColor:'rgba(255,255,255,.8)'},
 ring:{position:'absolute',left:'50%',borderWidth:7,borderColor:'#FFFFFF'},
 ringGlow:{position:'absolute',left:'50%',borderWidth:14,borderColor:'rgba(255,255,255,.35)'},
 shadow:{position:'absolute',alignSelf:'center',width:150,height:22,borderRadius:80,backgroundColor:'rgba(150,60,110,.22)'},
 overlayTop:{position:'absolute',top:12,left:12,right:12,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 livePill:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:C.live,paddingHorizontal:10,height:26,borderRadius:9},
 liveDot:{width:7,height:7,borderRadius:4,backgroundColor:'#fff'},
 liveText:{fontFamily:F.mono,fontSize:12,color:'#fff',letterSpacing:1.5},
 viewerPill:{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'rgba(255,255,255,.88)',paddingHorizontal:10,height:26,borderRadius:9},
 viewerText:{fontFamily:F.mono,fontSize:12,color:C.ink},
 chat:{position:'absolute',left:10,bottom:12,gap:5,maxWidth:'44%'},
 bubble:{alignSelf:'flex-start',backgroundColor:'rgba(255,255,255,.92)',borderRadius:12,paddingHorizontal:9,paddingVertical:5,shadowColor:'#5B3FD9',shadowOpacity:.12,shadowRadius:6,shadowOffset:{width:0,height:2}},
 bubbleText:{fontFamily:F.semi,fontSize:11,color:C.ink},
 candyShadow:{shadowColor:'#FF4B3A',shadowOpacity:.3,shadowRadius:12,shadowOffset:{width:0,height:6},elevation:5},
 gloss:{position:'absolute',top:0,left:0,right:0,height:'48%',backgroundColor:'rgba(255,255,255,.22)'},
});
