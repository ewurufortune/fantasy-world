import {useEffect} from 'react';
import {AccessibilityInfo,Image,ScrollView,StyleSheet,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import Text from './CampaignText';
import CampaignPortrait,{usePlayerSnapshot} from './CampaignPortrait';
import TapToContinue from './TapToContinue';
import {PaparazziShot} from './CareerSocial';
import {locationAssets} from './location-assets';
import {sound} from './audio';
const THEMES={glam:{paper:['#ff4f9a','#ff8fb8','#ffd1e1'] as const,ink:'#2a0a1c',accent:'#ffe14d',badge:'#1f8bff'},scandal:{paper:['#d4142a','#7a0b18','#1a0508'] as const,ink:'#ffffff',accent:'#ffe14d',badge:'#000000'}};
// Weekly gossip cover. The player's cached portrait is the cover photo; no live character renders here.
export default function TabloidCover({cover,character,onContinue}:{cover:any;character:any;onContinue:()=>void}){
 const t=THEMES[cover.tone as keyof typeof THEMES]||THEMES.glam,snapshot=usePlayerSnapshot();
 useEffect(()=>{sound('phone-notification');AccessibilityInfo.announceForAccessibility(`${cover.masthead}: ${cover.headline}`);},[]);
 return <TapToContinue sceneKey={`tabloid-${cover.day}`} onContinue={onContinue} style={{flex:1,backgroundColor:'#120812'}}><StatusBar hidden/>
  <SafeAreaView style={{flex:1}}><ScrollView contentContainerStyle={s.scroll}>
   <View style={s.cover}>
    <LinearGradient colors={t.paper} style={StyleSheet.absoluteFill}/>
    <View style={s.mastRow}><Text translate={false} style={[s.masthead,{color:t.accent}]}>{cover.masthead}</Text><Text style={[s.issue,{color:t.ink}]}>{`Issue ${cover.issue}\nDay ${cover.day}`}</Text></View>
    <View style={s.photo}>{snapshot?<Image source={{uri:snapshot}} resizeMode="contain" style={s.portrait}/>:character?<CampaignPortrait character={character} style={s.portrait}/>:null}</View>
    <View style={[s.badge,{backgroundColor:t.badge}]}><Text style={s.badgeText}>{cover.badge}</Text></View>
    {cover.paparazzi&&(locationAssets as any)[cover.paparazzi.location]?<View style={s.paparazzi}><PaparazziShot assets={(locationAssets as any)[cover.paparazzi.location]} snapshot={snapshot} caption={cover.paparazzi.caption}/></View>:null}
    {cover.sides?.length?<View style={s.sides}>{cover.sides.map((line:string)=><View key={line} style={[s.side,{backgroundColor:t.accent}]}><Text style={s.sideText}>{line}</Text></View>)}</View>:null}
    <View style={s.bottom}><LinearGradient colors={['transparent','#000000cc']} style={StyleSheet.absoluteFill}/><Text style={s.headline}>{cover.headline}</Text><Text style={s.story}>{cover.story}</Text></View>
   </View>
   <Text style={s.hint}>Tap to continue</Text>
  </ScrollView></SafeAreaView>
 </TapToContinue>;
}
const s=StyleSheet.create({scroll:{flexGrow:1,alignItems:'center',justifyContent:'center',padding:16,gap:12},cover:{width:'100%',maxWidth:460,aspectRatio:.72,borderRadius:6,overflow:'hidden',shadowColor:'#000',shadowOpacity:.6,shadowRadius:20},mastRow:{flexDirection:'row',alignItems:'flex-start',justifyContent:'space-between',paddingHorizontal:16,paddingTop:12,zIndex:2},masthead:{fontFamily:'Georgia',fontSize:44,fontWeight:'900',fontStyle:'italic',letterSpacing:-1,textShadowColor:'#00000066',textShadowRadius:6,textShadowOffset:{width:2,height:2}},issue:{fontSize:11,fontWeight:'800',textAlign:'right',marginTop:10},photo:{position:'absolute',left:'4%',right:'-40%',top:'2%',bottom:'-38%'},portrait:{width:'100%',height:'100%'},badge:{position:'absolute',top:'12%',left:14,width:84,height:84,borderRadius:42,alignItems:'center',justifyContent:'center',transform:[{rotate:'-12deg'}],borderWidth:3,borderColor:'#fff',zIndex:3},badgeText:{color:'#fff',fontSize:12,fontWeight:'900',textAlign:'center',paddingHorizontal:6},sides:{position:'absolute',left:12,top:'32%',width:'46%',gap:8,zIndex:3},side:{paddingHorizontal:8,paddingVertical:6,transform:[{rotate:'-2deg'}]},sideText:{fontSize:13,lineHeight:16,fontWeight:'900',color:'#1a1a1a'},bottom:{position:'absolute',left:0,right:0,bottom:0,paddingHorizontal:16,paddingTop:44,paddingBottom:16,gap:6,zIndex:4},headline:{fontSize:30,lineHeight:33,fontWeight:'900',color:'#fff',textTransform:'uppercase',textShadowColor:'#000',textShadowRadius:8},story:{fontSize:15,lineHeight:20,color:'#f3e9ef',fontWeight:'600'},hint:{fontSize:13,color:'#bba8d4'},paparazzi:{position:'absolute',right:10,top:'15%',zIndex:3}});
