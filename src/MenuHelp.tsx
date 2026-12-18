import HelpText from './HelpText';
import {OFFERED_LANGUAGES as LANGUAGES,t} from './localization/index.mjs';
import {Linking,Platform,ScrollView,View,Switch,StyleSheet} from 'react-native';
import type React from 'react';
import {PRIVACY_POLICY_URL,TERMS_URL} from './legal';
import Text from './CampaignText';
import {ImageBackground,Pressable} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {sound} from './audio';
import {tapHaptic} from './haptics';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {F,V} from './classic/vice/theme';

// Settings and How to Play: vellum pages over the castle at dusk, Cinzel titles, raised parchment buttons.
const VM={moon:V.moon,mute:V.chrome,velvet:V.velvet,edge:'#C9A14A'};
function ViceBackdrop({children}:{children?:React.ReactNode}){
 return <ImageBackground source={require('../assets/ui/fantasy-world/menu-backdrop.webp')} resizeMode="cover" style={{flex:1,backgroundColor:'#1E140C'}}>
  <LinearGradient pointerEvents="none" colors={['rgba(30,20,12,.1)','rgba(30,20,12,.45)','rgba(30,20,12,.8)']} locations={[0,.45,1]} style={StyleSheet.absoluteFill}/>
  {children}
 </ImageBackground>;
}
function GameButton({label,onPress,selected=false,disabled=false,compact=false}:{label:string;onPress:()=>void;selected?:boolean;disabled?:boolean;compact?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected,disabled}} disabled={disabled} onPressIn={()=>sound('ui-click')} onPress={()=>{tapHaptic();onPress();}}
  style={({pressed})=>[s.button,{minWidth:compact?64:90,opacity:disabled?.45:1},selected&&s.buttonOn,pressed&&{transform:[{translateY:2}],borderBottomWidth:1}]}>
  <Text style={[s.buttonText,{fontSize:compact?14:16,paddingVertical:compact?8:12,color:selected?'#FFFFFF':V.moon}]}>{label}</Text>
 </Pressable>;
}
export default function MenuHelp({flashingLights=true,onFlashingLights,sceneSounds=true,onSceneSounds,effectsVolume,onEffectsVolume,musicVolume,onMusicVolume,playMode,onPlayMode,page,tutorial,busy,onToggle,onBack,language,onLanguage,billboardStyle,onBillboardStyle}:{flashingLights?:boolean;onFlashingLights?:(value:boolean)=>void;sceneSounds?:boolean;onSceneSounds?:(value:boolean)=>void;effectsVolume:number;onEffectsVolume:(value:number)=>void;musicVolume:number;onMusicVolume:(value:number)=>void;playMode:'simple'|'complex';onPlayMode:(value:'simple'|'complex')=>void;billboardStyle:'classic'|'modern';onBillboardStyle:(value:'classic'|'modern')=>void;language:string;onLanguage:(value:string)=>void;page:'settings'|'help';tutorial:boolean;busy:boolean;onToggle:(value:boolean)=>void;onBack:()=>void}){
 const insets=useSafeAreaInsets();
 return <ViceBackdrop><ScrollView contentContainerStyle={[s.page,{paddingTop:insets.top+72}]}><Text style={s.title}>{page==='settings'?'Settings':'How to Play'}</Text>{page==='settings'?<><View style={s.card}><Text style={s.heading}>Music volume</Text><View style={s.row}><GameButton compact label="−" disabled={busy||musicVolume===0} onPress={()=>onMusicVolume(Math.max(0,Math.round((musicVolume-.1)*10)/10))}/><Text style={s.heading}>{Math.round(musicVolume*100)}%</Text><GameButton compact label="+" disabled={busy||musicVolume===1} onPress={()=>onMusicVolume(Math.min(1,Math.round((musicVolume+.1)*10)/10))}/></View></View><View style={s.card}><Text style={s.heading}>Sound effects volume</Text><View style={s.row}><GameButton compact label="−" disabled={busy||effectsVolume===0} onPress={()=>onEffectsVolume(Math.max(0,Math.round((effectsVolume-.1)*10)/10))}/><Text style={s.heading}>{Math.round(effectsVolume*100)}%</Text><GameButton compact label="+" disabled={busy||effectsVolume===1} onPress={()=>onEffectsVolume(Math.min(1,Math.round((effectsVolume+.1)*10)/10))}/></View></View><View style={s.card}><View style={s.row}><Text style={s.heading}>Scene sounds</Text><Switch trackColor={{false:V.dim,true:V.cyan}} thumbColor={V.plush} {...{activeThumbColor:V.plush} as any} accessibilityLabel={t("Scene sounds")} value={sceneSounds} disabled={busy||!onSceneSounds} onValueChange={v=>onSceneSounds?.(v)}/></View><Text style={s.body}>Background sound in each place (the common room of The Prancing Pony, the training yard at Winterfell, the harbour at Novigrad) and the sounds of what you’re doing.</Text></View><View style={s.card}><View style={s.row}><Text style={s.heading}>Flashing lights</Text><Switch trackColor={{false:V.dim,true:V.cyan}} thumbColor={V.plush} {...{activeThumbColor:V.plush} as any} accessibilityLabel={t("Flashing lights")} value={flashingLights} disabled={busy||!onFlashingLights} onValueChange={v=>onFlashingLights?.(v)}/></View><Text style={s.body}>Lightning, dragonfire, spell flashes and Gandalf’s fireworks. Turn this off if flashing lights bother you. Reduce Motion on your phone also turns them off.</Text></View><View style={s.card}><Text style={s.heading}>Language</Text>{LANGUAGES.map(item=><GameButton key={item.id} label={(language===item.id?'✓ ':'')+item.label} disabled={busy} onPress={()=>onLanguage(item.id)}/>)}</View><View style={s.card}><View style={s.row}><Text style={s.heading}>Guided tutorial</Text><Switch trackColor={{false:V.dim,true:V.cyan}} thumbColor={V.plush} {...{activeThumbColor:V.plush} as any} accessibilityLabel={t("Guided tutorial")} value={tutorial} disabled={busy} onValueChange={onToggle}/></View><Text style={s.body}>Shows tips the first time you open each part of the realms. Turn it off if you already know your way around.</Text></View><View style={s.card}><Text style={s.heading}>Music credits</Text><Text style={s.body}>“Chill Wave”, “Pixelland”, “Local Forecast - Elevator”, “Electrodoodle”, “Hep Cats”, “Funkorama”, “Neon Laser Horizon”, “Werq” and “Cipher” by Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0. Re-encoded for the game; compositions unchanged.</Text><Text style={s.body}>“Funky House” by Of Far Different Nature and “Midnight Drive” by congusbongus (OpenGameArt.org, CC0). Interface sounds by Kenney (kenney.nl, CC0).</Text><GameButton label="Kevin MacLeod's music" onPress={()=>void Linking.openURL('https://incompetech.com/music/royalty-free/').catch(()=>{})}/><GameButton label="CC BY 4.0 license" onPress={()=>void Linking.openURL('https://creativecommons.org/licenses/by/4.0/').catch(()=>{})}/></View><View style={s.card}><Text style={s.heading}>Privacy</Text><Text style={s.body}>Fantasy World has no accounts. Your saves stay on this device. Ads may use your device's advertising identifier only if you allow tracking.</Text><GameButton label="Privacy policy" onPress={()=>void Linking.openURL(PRIVACY_POLICY_URL).catch(()=>{})}/><GameButton label="Terms of use" onPress={()=>void Linking.openURL(TERMS_URL).catch(()=>{})}/>{Platform.OS==='ios'?<GameButton label="Ad tracking settings" onPress={()=>void Linking.openSettings().catch(()=>{})}/>:null}</View></>:<>{[
 ['1. Pick where you came from','Your **backstory** gives you a head start in one stat, and decides which offers find you more often. Your starting **age** is up to you. Everyone starts in Bree, in a room above The Prancing Pony.'],
 ['2. Go somewhere and do a deed','Tap a place on the **map** to ride there: Winterfell, Rivendell, Hogsmeade, Novigrad and more. Everything you do there is a **deed**. Deeds cost **energy**, some pay in gold, and they build your **Renown**, **Patronage** and **Gracefulness**.'],
 ['3. Say yes to opportunities','Heroes, bards, merchants and great houses send word with **opportunities**: a ride together, a seat at a high table, a place in the lists. Show up on the day and it counts as a deed too.'],
 ['4. Press Next Week','When your energy runs low, press **Next Week**. Your energy refills, letters arrive, and new opportunities find you.'],
 ].map(([title,body])=><View style={s.card} key={title}><Text style={s.heading}>{title}</Text><HelpText text={body} style={s.body}/></View>)}<Text style={s.body}>Renown brings bigger offers, Patronage decides which heroes want to ride with you, and Gracefulness makes every deed land harder. Keep busy: a quiet week and the bards start singing about someone else. Mind your conduct too: a reckless deed can start a scandal.</Text></>}</ScrollView>
  {/* Back sits fixed in the top-left corner (Fortune, December 2026), never at the foot of the scroll. */}
  <View style={[s.corner,{top:insets.top+12}]}><GameButton compact label="‹ Main menu" onPress={onBack}/></View>
 </ViceBackdrop>;
}
const s=StyleSheet.create({corner:{position:'absolute',left:16},
 page:{padding:20,paddingTop:60,paddingBottom:40,gap:14,maxWidth:600,width:'100%',alignSelf:'center'},
 title:{fontSize:32,lineHeight:40,fontFamily:F.display,color:'#F6E9CF',textShadowColor:'rgba(0,0,0,.6)',textShadowRadius:10,textShadowOffset:{width:0,height:2}},
 card:{padding:16,borderRadius:14,backgroundColor:V.velvet,borderWidth:1.5,borderColor:VM.edge,borderBottomWidth:4,borderBottomColor:V.lip,gap:8},
 heading:{fontSize:17,fontFamily:F.caps,color:VM.moon,flexShrink:1},body:{fontSize:15,lineHeight:22,fontFamily:F.body,color:VM.mute},
 row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:16},
 button:{borderRadius:12,borderWidth:1,borderColor:V.paperEdge,borderBottomWidth:3,borderBottomColor:V.lip,backgroundColor:V.plush,paddingHorizontal:14,alignItems:'center',justifyContent:'center'},
 buttonOn:{backgroundColor:V.cyan,borderColor:V.accentDeep,borderBottomColor:V.accentDeep},
 buttonText:{fontFamily:F.caps,textAlign:'center',letterSpacing:.3}});
