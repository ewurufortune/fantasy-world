import Text from './CampaignText';
import {useEffect,useRef} from 'react';
import {Animated,Easing,ImageBackground,StyleSheet,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {ViceButton,VM} from './ViceMenu';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

// Going Live's loading screen: the dimmed studio wall (art: scripts/going-live-brand-art.cjs) with the wordmark at the top
// and a thin progress line, like an upload bar, at the bottom.
export default function SceneLoading({error,onBack,readyCount=0,total=1}:{error:boolean;onBack:()=>void;readyCount?:number;total?:number}){
 const insets=useSafeAreaInsets();
 const shimmer=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const loop=Animated.loop(Animated.timing(shimmer,{toValue:1,duration:1800,easing:Easing.linear,useNativeDriver:true}));if(!error)loop.start();return()=>loop.stop();},[error,shimmer]);
 const pct=Math.max(0,Math.min(100,readyCount/Math.max(1,total)*100));
 return <ImageBackground accessibilityViewIsModal source={require('../assets/ui/fantasy-world/menu-backdrop.webp')} resizeMode="cover" style={[StyleSheet.absoluteFill,{zIndex:100,backgroundColor:VM.dusk}]}>
  <View accessibilityRole="header" accessibilityLabel="Going Live" style={{position:'absolute',top:insets.top+56,left:0,right:0,alignItems:'center'}}>
   <Text accessible={false} translate={false} style={s.vice}>Going Live</Text>
   <Text accessible={false} translate={false} style={s.city}>A STREAMER LIFE SIM</Text>
  </View>
  <View style={{position:'absolute',left:28,right:28,bottom:insets.bottom+30,alignItems:'center',gap:14}}>
   <Text accessibilityRole="alert" style={s.note}>{error?'The scene couldn’t load. Please go back and try again.':'Loading…'}</Text>
   {!error&&<View accessibilityRole="progressbar" accessibilityValue={{min:0,max:total,now:readyCount}} style={s.track}>
    <View style={{height:'100%',width:`${pct}%`,borderRadius:3,backgroundColor:VM.pink}}/>
    <Animated.View style={{position:'absolute',top:0,bottom:0,width:80,transform:[{translateX:shimmer.interpolate({inputRange:[0,1],outputRange:[-80,300]})}]}}><LinearGradient colors={['#ffffff00','#ffffff55','#ffffff00']} start={{x:0,y:0}} end={{x:1,y:0}} style={{flex:1}}/></Animated.View>
   </View>}
   <ViceButton compact label={error?'Go back':'Back'} onPress={onBack}/>
  </View>
 </ImageBackground>;
}
const s=StyleSheet.create({
 vice:{fontFamily:'GLSansHeavy',fontSize:52,lineHeight:58,letterSpacing:-2,color:VM.moon},
 city:{fontFamily:'GLMono',fontSize:11.5,letterSpacing:3,color:VM.mute,marginTop:4},
 note:{color:VM.moon,fontFamily:'GLMono',fontSize:12.5,textAlign:'center',lineHeight:20,letterSpacing:.6},
 track:{width:'100%',maxWidth:290,height:6,borderRadius:3,backgroundColor:'rgba(243,241,236,.14)',overflow:'hidden'},
});
