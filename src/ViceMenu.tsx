import type {ReactNode} from 'react';
import {ImageBackground,Pressable,StyleSheet,View,type StyleProp,type ViewStyle} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import Text from './CampaignText';
import {sound} from './audio';
import {tapHaptic} from './haptics';

// Front-of-house screens (language, saves, character, settings, help) share the title's studio:
// the cyclorama backdrop, dimmed, with matte graphite cards on top. Red (the tally light) is the main action, green is "chosen".
export const VM={
 dusk:'#101113',velvet:'rgba(25,26,29,.92)',plush:'#24252A',edge:'rgba(243,241,236,.10)',
 moon:'#F3F1EC',mute:'#A9A6A0',pink:'#FF4B3A',coral:'#FF4B3A',peach:'#FF4B3A',cyan:'#3DDC97',ink:'#141416',
};

export function ViceBackdrop({children,style}:{children?:ReactNode;style?:StyleProp<ViewStyle>}){
 return <ImageBackground source={require('../assets/ui/fantasy-world/menu-backdrop.webp')} resizeMode="cover" style={[{flex:1,backgroundColor:VM.dusk},style]}>
  <LinearGradient pointerEvents="none" colors={['rgba(16,17,19,.15)','rgba(16,17,19,.55)','rgba(16,17,19,.88)']} locations={[0,.45,1]} style={StyleSheet.absoluteFill}/>
  {children}
 </ImageBackground>;
}

export function ViceCard({children,style}:{children?:ReactNode;style?:StyleProp<ViewStyle>}){
 return <View style={[s.card,style]}>{children}</View>;
}

/** Same props as GameButton, drawn in the Going Live look: solid tally red when selected or primary, graphite otherwise. */
export function ViceButton({label,onPress,selected=false,disabled=false,compact=false}:{label:string;onPress:()=>void;selected?:boolean;disabled?:boolean;compact?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected,disabled}} disabled={disabled} onPressIn={()=>sound('ui-click')} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>[s.button,{minWidth:compact?72:90,opacity:disabled?.45:1,transform:[{scale:pressed?.97:1}],borderColor:selected?'#FFD1E4':VM.edge}]}>
  {selected?<View style={[StyleSheet.absoluteFill,{borderRadius:12,backgroundColor:VM.pink}]}/>:null}
  <Text style={[s.label,{fontSize:compact?13:16,paddingVertical:compact?9:13,color:selected?'#FFFFFF':VM.moon,fontFamily:'GLSansBold',fontWeight:undefined}]}>{label}</Text>
 </Pressable>;
}

const s=StyleSheet.create({
 card:{backgroundColor:VM.velvet,borderRadius:14,borderWidth:1,borderColor:VM.edge,padding:16,gap:10},
 button:{borderRadius:13,borderWidth:1.2,backgroundColor:'rgba(36,37,42,.9)',overflow:'hidden',paddingHorizontal:16,alignItems:'center',justifyContent:'center'},
 label:{fontWeight:'800',textAlign:'center',letterSpacing:.3},
});
