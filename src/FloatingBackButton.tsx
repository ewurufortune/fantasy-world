import {sound} from './audio';
import {tapHaptic} from './haptics';
import {Pressable,StyleSheet,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {t} from './localization/index.mjs';
import {useLanguage} from './localization/useLanguage';

export default function FloatingBackButton({onPress,label='Go back'}:{onPress:()=>void;label?:string}){
 useLanguage();
 return <Pressable accessibilityRole="button" accessibilityLabel={t(label)} onPress={()=>{sound('ui-click');tapHaptic('selection');onPress();}} hitSlop={8} style={({pressed})=>[s.button,pressed&&s.pressed]}>
  <LinearGradient pointerEvents="none" colors={['rgba(255,250,255,0.88)','rgba(232,207,244,0.72)']} style={s.surface}>
   <View style={s.rim}/>
   <View style={[s.stroke,s.upper]}/><View style={[s.stroke,s.lower]}/>
  </LinearGradient>
 </Pressable>;
}
const s=StyleSheet.create({
 button:{position:'absolute',right:12,bottom:14,width:60,height:60,borderRadius:30,shadowColor:'#4e2d64',shadowOffset:{width:0,height:4},shadowOpacity:.22,shadowRadius:9,elevation:6,zIndex:10},
 pressed:{transform:[{scale:.94}],opacity:.85},
 surface:{flex:1,borderRadius:30,borderWidth:1,borderColor:'rgba(255,255,255,0.9)',alignItems:'center',justifyContent:'center'},
 rim:{position:'absolute',top:3,left:3,right:3,bottom:3,borderRadius:27,borderWidth:1,borderColor:'rgba(255,255,255,0.35)'},
 stroke:{position:'absolute',width:20,height:4,borderRadius:2,backgroundColor:'#654079',left:19},
 upper:{top:22,transform:[{rotate:'-45deg'}]},lower:{top:34,transform:[{rotate:'45deg'}]},
});
