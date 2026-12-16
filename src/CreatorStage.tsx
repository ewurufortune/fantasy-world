import Text from './CampaignText';
import {useState,type ReactNode} from 'react';
import {Image,Pressable,StyleSheet,View,type StyleProp,type ViewStyle} from 'react-native';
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

/**
 * The courtyard the character stands in while you dress: the castle title art (assets/ui/fantasy-world/title.webp)
 * and a banner with your name or the place. No onlooker count, comment feed or floating reactions: those read as a
 * livestream, and the Realms have no social media. `beat` and `compactChat` are kept so callers don't change.
 * `children` is the character (and anything laid over it).
 */
export function StreamStage({height,children,style,topLeft}:{beat:number;height:number;children:ReactNode;style?:StyleProp<ViewStyle>;topLeft?:ReactNode;compactChat?:boolean}){
 const [w,setW]=useState(0);
 // The art is 1080 x 1920 with the terrace floor at y ~1560: scale it to the stage's width and slide it so that floor
 // sits under the character's feet, near the bottom of the stage.
 const k=w/1080,artH=1920*k,artTop=Math.max(height-artH,Math.min(0,height*.9-1560*k));
 return <View onLayout={e=>setW(e.nativeEvent.layout.width)} style={[st.stage,{height},style]}>
  {w?<Image source={require('../assets/ui/fantasy-world/title.webp')} resizeMode="cover" style={{position:'absolute',left:0,top:artTop,width:w,height:artH}}/>:null}
  <LinearGradient pointerEvents="none" colors={['rgba(20,12,6,.35)','rgba(20,12,6,0)','rgba(20,12,6,0)','rgba(20,12,6,.45)']} locations={[0,.25,.7,1]} style={StyleSheet.absoluteFill}/>
  <View pointerEvents="none" style={[st.shadow,{bottom:height*.06}]}/>
  {children}
  <View pointerEvents="none" style={st.overlayTop}>
   {topLeft??<View style={st.livePill}><Ionicons name="shield" size={12} color="#fff"/><Text style={st.liveText}>BREE</Text></View>}
  </View>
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
 liveText:{fontFamily:F.mono,fontSize:12,color:'#fff',letterSpacing:1.5},
 candyShadow:{shadowColor:'#3C2610',shadowOpacity:.3,shadowRadius:12,shadowOffset:{width:0,height:6},elevation:5},
 gloss:{position:'absolute',top:0,left:0,right:0,height:'48%',backgroundColor:'rgba(255,255,255,.22)'},
});
