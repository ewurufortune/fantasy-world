import {useEffect,useRef,useState} from 'react';
import {SafeAreaView,useSafeAreaInsets} from 'react-native-safe-area-context';
import {AccessibilityInfo,ActivityIndicator,Animated,Image,ImageBackground,Pressable,ScrollView,StyleSheet,useWindowDimensions,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import Text from './CampaignText';
import Character from './Character';
import type {Appearance} from './character-types';
import {sound} from './audio';
import landingLooks from './landing-looks.json';

type Props={appearance:Appearance;ready:boolean;created:boolean;hasCampaign:boolean;premium:boolean;onStory:()=>void;onCampaign:()=>void;onClassic:()=>void;onStore:()=>void;onHelp:()=>void;onSettings:()=>void;onNew:()=>void;onEdit:()=>void};
// Reset returns the rig to its natural idle; action 1 is the talking/listening gesture.
const idle={id:0,sequence:0};

// Title-screen models are art-directed, independent of the saved player.
// Each stands in front of the ring light in the castle title art (assets/ui/fantasy-world/title.webp, 1080 x 1920; scripts/blender-fantasy-world/brand.py): x and feet are art pixels.
const cast=[
 {appearance:landingLooks.male,flip:-1,x:468,feet:1560,action:idle},
 {appearance:landingLooks.female,flip:1,x:626,feet:1540,action:idle},
];
// Title art geometry: the camera's eye line sits at y 1000 and the camera at 1.7 m, so a 1.8 m person standing with their feet
// at y is about 1.06 * (y - 1150) art pixels tall. The rig fills ~51% of its box, feet at 71% from the top,
// and stands 4% of the box height right of centre (mirrored when flipped).
const ART={w:1080,h:1920,horizon:1000,person:1.06},RIG={height:.513,feet:.71,aspect:.7,offset:.04};

function MenuButton({label,primary=false,compact=false,locked=false,onPress}:{label:string;primary?:boolean;compact?:boolean;locked?:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="button" onPressIn={()=>sound('menu-open')} onPress={onPress} style={({pressed})=>[s.button,primary?s.primary:s.secondary,{transform:[{scale:pressed?.97:1}]}]}>
  <View style={[s.buttonFill,compact&&{minHeight:48,paddingVertical:9}]}>
   {primary?<View style={s.buttonDot}/>:null}<Text style={[s.buttonText,primary&&s.primaryText]}>{label}</Text>{locked?<Text style={s.lockTag}>🔒 PREMIUM</Text>:null}
  </View>
 </Pressable>;
}

/** The stream overlay on the title: a running LIVE timecode, a viewer count, and viewfinder corners (the app icon's frame). */
function Overlay({top}:{top:number}){
 const [t,setT]=useState(0);
 useEffect(()=>{const id=setInterval(()=>setT(x=>x+1),1000);return()=>clearInterval(id);},[]);
 const pad=(n:number)=>String(n).padStart(2,'0'),code=`${pad(Math.floor(t/3600))}:${pad(Math.floor(t/60)%60)}:${pad(t%60)}`;
 const watching=Math.floor(1204+t*7+Math.sin(t/3)*11);
 return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
  {(['tl','tr','bl','br'] as const).map(c=><View key={c} style={[s.corner,{[c[0]==='t'?'top':'bottom']:c[0]==='t'?top+6:14,[c[1]==='l'?'left':'right']:14,[c[0]==='t'?'borderTopWidth':'borderBottomWidth']:2,[c[1]==='l'?'borderLeftWidth':'borderRightWidth']:2}]}/>)}
  <View style={[s.hud,{top:top+18}]}>
   <View style={s.livePill}><View style={s.liveDot}/><Text translate={false} style={s.liveText}>LIVE</Text></View>
   <Text translate={false} style={s.hudText}>{code}</Text>
   <View style={{flex:1}}/>
   <Text translate={false} style={s.hudText}>{watching.toLocaleString('en-US')} watching</Text>
  </View>
 </View>;
}

export default function GameLanding(p:Props){
 const {width,height,fontScale}=useWindowDimensions(),insets=useSafeAreaInsets();
 const [attempt,setAttempt]=useState(0);
 const [models,setModels]=useState<('loading'|'ready'|'error')[]>(['loading','loading']);
 const [loadError,setLoadError]=useState('');
 const [backgroundReady,setBackgroundReady]=useState(false),[backgroundError,setBackgroundError]=useState(false);
 // The title figures and stage art are decoration: they never keep the player out of the game. The menu opens once the
 // save check is done and the art has loaded, failed, or had 8 seconds (a stalled renderer on a reviewer's iPad must not
 // leave an endless spinner or a Retry wall). A figure that fails is simply left off the stage.
 const [waited,setWaited]=useState(false);
 useEffect(()=>{setWaited(false);const t=setTimeout(()=>setWaited(true),8000);return()=>clearTimeout(t);},[attempt]);
 const complete=p.ready&&(waited||((backgroundReady||backgroundError)&&models.every(state=>state!=='loading')));
 function retry(){setLoadError('');setModels(['loading','loading']);setBackgroundReady(false);setBackgroundError(false);setAttempt(value=>value+1);}
 function modelLoaded(index:number,state:'loading'|'ready'|'error',detail?:string){if(state==='error')setLoadError(`Character ${index+1}: ${detail||'Could not initialize the character renderer.'}`);setModels(previous=>previous[index]===state?previous:previous.map((value,i)=>i===index?state:value));}

 const wide=width>760&&width>height,artWidth=wide?width*.64:width;
 // Android windows include the status and navigation bars, so size from the safe area.
 const usable=height-insets.top-insets.bottom;
 const small=usable<720,tight=!wide&&usable<640;
 // Logo, the menu buttons (two, or three once Premium shows Strategy Mode), the utility links and padding; whatever remains goes to the stage.
 const text=Math.min(fontScale,1.6),button=Math.max(tight?48:56,26+24*text)+6,links=Math.max(44,18*text),buttons=1;
 const chrome=wide?260:44+(small?106:118)+8+button*buttons+24+links+(small?40:20);
 const characterHeight=Math.max(wide?190:120,Math.min(450,usable-chrome));
 const [reduced,setReduced]=useState(true);
 useEffect(()=>{let active=true;AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(active)setReduced(v);});const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduced);return()=>{active=false;sub.remove();};},[]);
 return <View style={s.root}>
  <Image key={'stage-'+attempt} onLoad={()=>setBackgroundReady(true)} onError={event=>{setBackgroundError(true);setLoadError('Background: '+event.nativeEvent.error);}} source={require('../assets/ui/fantasy-world/title.webp')} resizeMode="cover" style={{position:'absolute',top:0,left:0,width:artWidth,height}}/>
  <LinearGradient pointerEvents="none" colors={['rgba(14,14,15,.55)','rgba(14,14,15,0)','rgba(14,14,15,0)','rgba(14,14,15,.82)','#0E0E0F']} locations={[0,.22,.6,.84,1]} style={StyleSheet.absoluteFill}/>
  <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
   {cast.map((person,i)=>{
    // Map art pixels onto the cover-scaled background, then size the rig box so the figure stands at that spot.
    const k=Math.max(artWidth/ART.w,height/ART.h),ox=(artWidth-ART.w*k)/2,oy=(height-ART.h*k)/2;
    const boxH=ART.person*(person.feet-ART.horizon)*k/RIG.height,x=ox+person.x*k,feet=oy+person.feet*k;
    return models[i]==='error'?null:[<View key={'shadow-'+i} style={{position:'absolute',left:x-boxH*.1,top:feet-boxH*.018,width:boxH*.2,height:boxH*.035,borderRadius:boxH,backgroundColor:'rgba(0,0,0,.45)'}}/>,<Character key={`${attempt}-${i}`} onLoadState={(state,detail)=>modelLoaded(i,state,detail)} appearance={person.appearance} action={person.action} paused={complete&&reduced} style={{position:'absolute',left:x-boxH*RIG.aspect/2-person.flip*boxH*RIG.offset,top:feet-boxH*RIG.feet,height:boxH,width:boxH*RIG.aspect,transform:[{scaleX:person.flip}]}}/>];
   })}
  </View>
  <Overlay top={insets.top}/>
  <SafeAreaView style={s.safe} pointerEvents={complete?'auto':'none'} accessibilityElementsHidden={!complete} importantForAccessibility={complete?'auto':'no-hide-descendants'}>
   <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={[s.layout,wide&&s.wide]}>
    <View style={[s.hero,wide&&s.heroWide]}>
     <View accessibilityRole="header" accessibilityLabel="Going Live" style={s.logo}>
      <Text translate={false} style={[s.popstar,small&&{fontSize:52,lineHeight:56}]}>Going Live</Text>
      <Text accessible={false} translate={false} style={s.essential}>A STREAMER LIFE SIM</Text>
     </View>
     <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.performer,{minHeight:wide?260:Math.min(small?190:260,characterHeight)}]}>

     </View>
    </View>
    <View style={[s.menu,wide&&s.menuWide]}>
     {!p.ready?<ActivityIndicator color="#FF4B3A" accessibilityLabel="Loading your game"/>:<>
      {/* Going Live is one game: Play opens your saves. Strategy and Story Mode are Essential Popstar's and stay off this menu. */}
      <MenuButton primary compact={tight} label="Play" onPress={p.onClassic}/>
      <View style={s.utilities}>
       {[{label:'How to Play',onPress:p.onHelp},{label:'Settings',onPress:p.onSettings},{label:'New Game',onPress:p.onNew}].map(item=><Pressable key={item.label} accessibilityRole="button" onPress={item.onPress} style={({pressed})=>[s.utility,{opacity:pressed?.6:1}]}><Text style={s.utilityText}>{item.label}</Text></Pressable>)}
      </View>
     </>}
    </View>
   </ScrollView>
  </SafeAreaView>
  {!complete&&<ImageBackground source={require('../assets/ui/fantasy-world/menu-backdrop.webp')} resizeMode="cover" style={[StyleSheet.absoluteFill,{zIndex:100,justifyContent:'center',alignItems:'center',gap:22,padding:28,backgroundColor:'#0E0E0F'}]} accessibilityViewIsModal>
   <View style={{alignItems:'center'}}><Text translate={false} style={s.popstar}>Going Live</Text><Text translate={false} style={s.essential}>A STREAMER LIFE SIM</Text></View>
   {<ActivityIndicator color="#FF4B3A" size="large" accessibilityLabel="Loading your game"/>}
  </ImageBackground>}
 </View>;
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:'#0E0E0F'},safe:{flex:1},layout:{flexGrow:1,paddingHorizontal:26,paddingTop:44,paddingBottom:24,alignItems:'center'},wide:{flexDirection:'row',justifyContent:'center',gap:36,paddingHorizontal:40},
 hero:{flex:1,width:'100%',maxWidth:520,alignItems:'center'},heroWide:{maxWidth:500},logo:{alignItems:'center',paddingTop:14,zIndex:2},
 popstar:{fontFamily:'GLSansHeavy',fontSize:60,lineHeight:64,letterSpacing:-2.2,color:'#F3F1EC',textAlign:'center'},
 essential:{fontFamily:'GLMono',fontSize:11.5,letterSpacing:3,color:'#A9A6A0',marginTop:6},
 performer:{flex:1,width:'100%',minHeight:260,maxHeight:510,alignItems:'center',justifyContent:'flex-end'},
 menu:{width:'100%',maxWidth:390,gap:10,paddingTop:8,transform:[{translateY:-6}]},menuWide:{maxWidth:340},
 button:{borderRadius:14,shadowColor:'#000',shadowOpacity:.45,shadowOffset:{width:0,height:6},shadowRadius:12,elevation:5},primary:{backgroundColor:'#FF4B3A'},secondary:{backgroundColor:'rgba(25,26,29,.94)',borderWidth:1,borderColor:'rgba(243,241,236,.14)'},
 buttonFill:{minHeight:56,borderRadius:14,flexDirection:'row',gap:10,alignItems:'center',justifyContent:'center',paddingHorizontal:36,paddingVertical:13},
 buttonDot:{width:9,height:9,borderRadius:4.5,backgroundColor:'#FFFFFF'},
 buttonText:{fontFamily:'GLSansBold',fontSize:19,letterSpacing:-.2,color:'#F3F1EC'},primaryText:{color:'#FFFFFF'},
 lockTag:{fontFamily:'GLMono',fontSize:10,letterSpacing:1.2,color:'#3DDC97'},
 utilities:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',columnGap:14,rowGap:0},utility:{minHeight:44,maxWidth:'100%',flexShrink:1,justifyContent:'center',paddingHorizontal:5},
 utilityText:{fontFamily:'GLSansSemi',fontSize:13.5,color:'#C9C6BF'},
 corner:{position:'absolute',width:22,height:22,borderColor:'rgba(243,241,236,.38)'},
 hud:{position:'absolute',left:28,right:28,flexDirection:'row',alignItems:'center',gap:10},
 livePill:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'#FF4B3A',borderRadius:5,paddingHorizontal:7,paddingVertical:3},
 liveDot:{width:6,height:6,borderRadius:3,backgroundColor:'#FFFFFF'},liveText:{fontFamily:'GLMono',fontSize:11,letterSpacing:1.2,color:'#FFFFFF'},
 hudText:{fontFamily:'GLMono',fontSize:11,letterSpacing:.4,color:'rgba(243,241,236,.75)'},
});
