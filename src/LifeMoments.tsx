import {useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,Animated,Easing,Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import Text from './CampaignText';
import CampaignPortrait from './CampaignPortrait';
import MusicCover from './MusicCover';
import TapToContinue from './TapToContinue';
import {ProductPreview} from './ProductDesigner';
import {sound} from './audio';
import {outcomeHaptic,tapHaptic} from './haptics';
// Full-screen beats in the weekly recap. None of them render a live character; portraits come from the cache.
const frame=(colors:readonly [string,string,...string[]],children:React.ReactNode)=><><StatusBar hidden/><LinearGradient colors={colors} style={StyleSheet.absoluteFill}/><SafeAreaView style={s.page}>{children}</SafeAreaView></>;
function Choice({label,onPress,disabled}:{label:string;onPress:()=>void;disabled?:boolean}){return <Pressable accessibilityRole="button" disabled={disabled} onPress={()=>{sound('ui-click');tapHaptic();onPress();}} style={({pressed})=>[s.choice,{opacity:disabled?.45:pressed?.7:1}]}><Text style={s.choiceText}>{label}</Text></Pressable>;}

export function VoiceNote({note,character,onContinue}:{note:any;character:any;onContinue:()=>void}){
 const [played,setPlayed]=useState(false),progress=useRef(new Animated.Value(0)).current;
 useEffect(()=>{sound('phone-notification');outcomeHaptic('warning');},[]);
 function play(){setPlayed(true);Animated.timing(progress,{toValue:1,duration:2200,easing:Easing.linear,useNativeDriver:false}).start();}
 const bars=Array.from({length:34},(_,i)=>6+((i*37+note.seconds*11)%26));
 return <TapToContinue sceneKey={`voice-${note.fromId}-${note.seconds}`} disabled={!played} onContinue={onContinue} style={{flex:1}}>{frame(['#0d1a14','#123326','#0a1410'],<>
  <Text style={s.eyebrow}>NEW VOICE NOTE</Text>
  <View style={s.bubble}>
   <View style={s.row}><View style={s.avatar}>{character?<CampaignPortrait character={character} style={{width:52,height:52}}/>:null}</View><View style={{flex:1}}><Text translate={false} style={s.from}>{note.from}</Text><Text style={s.muted}>Your manager</Text></View></View>
   <Pressable accessibilityRole="button" accessibilityLabel="Play voice note" onPress={play} style={s.player}><Text style={s.play}>{played?'❚❚':'▶'}</Text><View style={s.wave}>{bars.map((h,i)=><Animated.View key={i} style={[s.bar,{height:h,backgroundColor:progress.interpolate({inputRange:[Math.max(0,i/bars.length-.001),i/bars.length+.001,1],outputRange:['#5f7d6f','#7cf0b4','#7cf0b4'],extrapolate:'clamp'})}]}/>)}</View><Text style={s.muted}>0:{String(note.seconds).padStart(2,'0')}</Text></Pressable>
   {played?<Text style={s.transcript}>“{note.text}”</Text>:<Text style={s.muted}>Tap play to listen.</Text>}
  </View>
  {played?<Text style={s.hint}>Tap to continue</Text>:null}
 </>)}</TapToContinue>;
}

export function AwardCeremony({ceremony,onQuote,onContinue}:{ceremony:any;onQuote:(text:string)=>void;onContinue:()=>void}){
 const [stage,setStage]=useState<'nominees'|'drumroll'|'winner'>('nominees'),[said,setSaid]=useState('');
 useEffect(()=>{if(stage!=='drumroll')return;const t=setTimeout(()=>{setStage('winner');sound('reward');AccessibilityInfo.announceForAccessibility(`The winner is you.`);},1800);return()=>clearTimeout(t);},[stage]);
 const winner=ceremony.nominees.find((n:any)=>n.id===ceremony.winner);
 const lines=['Thank you to everyone who believed in me before anyone else did.','I told you all I’d be standing up here one day.','This one is for everyone who said I couldn’t do it.'];
 return frame(['#1a1206','#3d2a0b','#120c04'],<ScrollView contentContainerStyle={{gap:16,alignItems:'center',paddingVertical:20}}>
  <Text style={[s.eyebrow,{color:'#f3cf6b'}]}>AWARD NIGHT</Text><Text style={s.title}>{ceremony.honor}</Text>
  <View style={s.nominees}>{ceremony.nominees.map((n:any)=>{const lit=stage==='winner'&&n.id===ceremony.winner,dim=stage==='winner'&&!lit;return <View key={n.id} style={[s.nominee,lit&&s.winner,{opacity:dim?.35:1}]}><View style={s.nomPhoto}><CampaignPortrait character={n.character} style={{width:'100%',height:'100%'}}/></View><Text translate={false} numberOfLines={1} style={s.nomName}>{n.name}</Text></View>;})}</View>
  {stage==='nominees'?<Choice label="Open the envelope" onPress={()=>{setStage('drumroll');sound('menu-open');}}/>:null}
  {stage==='drumroll'?<Text style={s.drum}>And the winner is…</Text>:null}
  {stage==='winner'?<><Text style={s.winnerName}>{winner?.name}!</Text>{said?<><Text style={s.transcript}>“{said}”</Text><Choice label="Continue" onPress={onContinue}/></>:<><Text style={s.muted}>What do you say into the microphone?</Text>{lines.map(line=><Choice key={line} label={line} onPress={()=>{setSaid(line);onQuote(line);}}/>)}</>}</>:null}
 </ScrollView>);
}

export function DressingRoom({room,speaker,onQuote,onContinue}:{room:any;speaker:any;onQuote:(text:string)=>void;onContinue:()=>void}){
 const [picked,setPicked]=useState<number|null>(null);
 return frame(['#1d0f24','#3b1f47','#120a17'],<ScrollView contentContainerStyle={{gap:16,paddingVertical:20}}>
  <Text style={s.eyebrow}>{room.returning?'BACK AT ':'BACKSTAGE · '}{String(room.venue).toUpperCase()}</Text>
  <View style={s.mirror}><View style={s.bulbs}>{Array.from({length:7},(_,i)=><View key={i} style={s.bulb}/>)}</View><View style={[s.row,{padding:16}]}><View style={s.avatar}>{speaker?<CampaignPortrait character={speaker} style={{width:52,height:52}}/>:null}</View><Text style={[s.transcript,{flex:1,textAlign:'left'}]}><Text translate={false} style={s.from}>{room.speaker}: </Text>{room.line}</Text></View></View>
  {picked===null?room.choices.map((c:any,i:number)=><Choice key={c.label} label={c.label} onPress={()=>{setPicked(i);onQuote(c.label);}}/>):<><Text style={s.transcript}>“{room.choices[picked].label}”</Text><Text style={[s.muted,{textAlign:'center'}]}><Text translate={false} style={s.from}>{room.speaker}: </Text>{room.choices[picked].reply}</Text><Choice label="Walk out on stage" onPress={onContinue}/></>}
 </ScrollView>);
}

export function CollabRequest({offer,artist,onAnswer,onContinue}:{offer:any;artist:any;onAnswer:(accept:boolean)=>void;onContinue:()=>void}){
 const answered=offer.answer,handle=String(offer.artistName).toLowerCase().replace(/[^a-z0-9_.]/g,'');
 useEffect(()=>{sound('phone-notification');},[]);
 const avatar=(size:number)=><View style={{width:size,height:size,borderRadius:size/2,overflow:'hidden',backgroundColor:'#302d36'}}>{artist?<CampaignPortrait character={artist} style={{width:size,height:size}}/>:null}</View>;
 const reply=(label:string,accept:boolean)=><Pressable accessibilityRole="button" onPress={()=>{sound('ui-click');tapHaptic();onAnswer(accept);}} style={{borderRadius:22,borderWidth:1,borderColor:'#7662fb',paddingHorizontal:16,paddingVertical:13}}><Text style={{color:'#ddd6ff',fontSize:15}}>{label}</Text></Pressable>;
 return <SafeAreaView style={{flex:1,backgroundColor:'#0b1014'}}><StatusBar style="light"/>
 <View style={{flexDirection:'row',alignItems:'center',gap:12,padding:16,borderBottomWidth:1,borderColor:'#262a2e'}}>{answered?<Pressable accessibilityRole="button" accessibilityLabel="Continue" hitSlop={12} onPress={onContinue}><Text style={{color:'white',fontSize:32}}>‹</Text></Pressable>:null}{avatar(42)}<View><Text translate={false} style={{color:'#f5f5f5',fontSize:18,fontWeight:'700'}}>{offer.artistName}</Text><Text translate={false} style={{color:'#9ca4af',fontSize:14}}>{handle}</Text></View></View>
 <ScrollView contentContainerStyle={{flexGrow:1,padding:18,gap:14}}><View style={{alignItems:'center',gap:10,paddingTop:18,paddingBottom:30}}>{avatar(88)}<Text translate={false} style={{color:'white',fontSize:24,fontWeight:'700'}}>{offer.artistName}</Text><Text translate={false} style={{color:'#9ca4af',fontSize:16}}>{handle}</Text></View><View style={{flex:1}}/>
 <Text style={{color:'#89919b',fontSize:12,textAlign:'center'}}>Day {offer.day}</Text>
 <View style={{alignSelf:'flex-start',maxWidth:'88%',padding:16,borderRadius:22,backgroundColor:'#26282d'}}><Text style={{color:'#f5f5f5',fontSize:17,lineHeight:25}}>I’m finishing “{offer.song}” and I want you on it. There’s a verse waiting for you. ${offer.fee}K. Are you in?</Text></View>
 {answered?<><View style={{alignSelf:'flex-end',maxWidth:'88%',padding:16,borderRadius:22,backgroundColor:'#6546f6'}}><Text style={{color:'white',fontSize:17}}>{answered==='accepted'?'I’m in. Send me the track.':'Not this time.'}</Text></View><View style={{alignSelf:'flex-start',padding:16,borderRadius:22,backgroundColor:'#26282d'}}><Text style={{color:'white',fontSize:17}}>{answered==='accepted'?'Yes! Sending it over now.':'Oh. Okay, I’ll ask someone else.'}</Text></View><Pressable accessibilityRole="button" onPress={onContinue} style={{alignSelf:'flex-end',padding:12}}><Text style={{color:'#aa9bff',fontSize:16}}>Continue ›</Text></Pressable></>:<View style={{gap:9,alignItems:'flex-end'}}>{reply('I’m in. Send me the track.',true)}{reply('Not this time.',false)}</View>}
 </ScrollView></SafeAreaView>;
}

export function MerchDrop({drop,onContinue}:{drop:any;onContinue:()=>void}){
 useEffect(()=>{if(drop.soldOut){sound('reward');}else sound('menu-open');},[]);
 return <TapToContinue sceneKey={`merch-${drop.name}`} onContinue={onContinue} style={{flex:1}}>{frame(drop.soldOut?['#16061d','#4b1257','#0e0412']:['#14141a','#2b2b36','#0d0d11'],<>
  <Text style={s.eyebrow}>{drop.brand.toUpperCase()} · MERCH DROP</Text>
  <View style={[s.product,{width:240}]}><ProductPreview type={drop.type} name={drop.name} design={drop.design||undefined} displayHeight={260}/></View>
  <Text style={s.title}>“{drop.name}”</Text>
  {drop.soldOut?<Text style={s.stamp}>SOLD OUT IN {drop.days} DAY{drop.days===1?'':'S'}</Text>:<Text style={[s.stamp,{color:'#d7d0e0',borderColor:'#d7d0e0'}]}>{drop.sold} OF {drop.stock} SOLD</Text>}
  <Text style={s.muted}>{drop.soldOut?`Every one of the ${drop.stock} pieces is gone.`:'The rest are still on the shelves.'} Profit: {drop.profit>=0?'+':'−'}${Math.abs(Math.round(drop.profit))}K</Text>
  <Text style={s.hint}>Tap to continue</Text>
 </>)}</TapToContinue>;
}

export function PlaqueMoment({plaque,artist,onContinue}:{plaque:any;artist:string;onContinue:()=>void}){
 useEffect(()=>{sound('reward');},[]);
 const tone=PLAQUE_TONES[plaque.level as keyof typeof PLAQUE_TONES];
 return <TapToContinue sceneKey={`plaque-${plaque.recordId}-${plaque.level}`} onContinue={onContinue} style={{flex:1}}>{frame(['#0d0b12','#221b30','#0a0810'],<>
  <Text style={[s.eyebrow,{color:tone.metal}]}>{plaque.levelName.toUpperCase()} PLAQUE</Text>
  <Plaque record={plaque.record} level={plaque.level} size={250}/>
  <Text style={s.title}>“{plaque.name}”</Text><Text translate={false} style={s.muted}>{artist}</Text>
  <Text style={s.muted}>{(plaque.threshold/1000000).toLocaleString()} million streams. It goes on your wall.</Text>
  <Text style={s.hint}>Tap to continue</Text>
 </>)}</TapToContinue>;
}
export const PLAQUE_TONES={gold:{metal:'#e8c35a',frame:'#3a2c0c'},platinum:{metal:'#d9dde6',frame:'#2a2d36'},diamond:{metal:'#9fe8ff',frame:'#10313d'}};
export function Plaque({record,level,size}:{record:any;level:string;size:number}){
 const tone=PLAQUE_TONES[level as keyof typeof PLAQUE_TONES]||PLAQUE_TONES.gold;
 return <View style={{width:size,height:size*1.25,padding:size*.07,borderRadius:6,backgroundColor:tone.frame,borderWidth:3,borderColor:tone.metal,alignItems:'center',gap:size*.05}}>
  <View style={{width:size*.72,height:size*.72,borderRadius:size*.36,backgroundColor:tone.metal,alignItems:'center',justifyContent:'center'}}><View style={{width:size*.38,height:size*.38,borderRadius:size*.19,overflow:'hidden',borderWidth:2,borderColor:tone.frame}}><MusicCover item={record} size={size*.38}/></View></View>
  <Text numberOfLines={2} style={{color:tone.metal,fontSize:size*.06,fontWeight:'900',textAlign:'center'}}>{record.name}</Text>
 </View>;
}

const s=StyleSheet.create({page:{flex:1,alignItems:'center',justifyContent:'center',padding:22,gap:14},row:{flexDirection:'row',alignItems:'center',gap:12},eyebrow:{fontSize:13,fontWeight:'900',letterSpacing:3,color:'#bfe9d2',textAlign:'center'},title:{fontSize:26,fontWeight:'900',color:'#fff',textAlign:'center'},muted:{fontSize:14,lineHeight:20,color:'#c9c2d4',textAlign:'center'},hint:{position:'absolute',bottom:30,fontSize:13,color:'#bba8d4'},transcript:{fontSize:18,lineHeight:26,color:'#fff',textAlign:'center',fontWeight:'600'},from:{fontSize:16,fontWeight:'800',color:'#fff'},
 bubble:{width:'100%',maxWidth:440,padding:16,gap:14,borderRadius:22,backgroundColor:'#1d3a2d',borderWidth:1,borderColor:'#2f5a46'},avatar:{width:52,height:52,borderRadius:26,overflow:'hidden',backgroundColor:'#2b4a3c'},player:{flexDirection:'row',alignItems:'center',gap:10,padding:10,borderRadius:16,backgroundColor:'#0f241b'},play:{fontSize:20,color:'#7cf0b4',width:24,textAlign:'center'},wave:{flex:1,flexDirection:'row',alignItems:'center',gap:2,height:34},bar:{flex:1,borderRadius:2},
 choice:{width:'100%',maxWidth:440,alignSelf:'center',paddingVertical:14,paddingHorizontal:18,borderRadius:16,backgroundColor:'#ffffff16',borderWidth:1,borderColor:'#ffffff30'},choiceText:{fontSize:16,fontWeight:'700',color:'#fff',textAlign:'center'},
 nominees:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:12},nominee:{width:132,alignItems:'center',gap:6,padding:8,borderRadius:14,borderWidth:2,borderColor:'transparent'},winner:{borderColor:'#f3cf6b',backgroundColor:'#f3cf6b22'},nomPhoto:{width:110,height:130,borderRadius:10,overflow:'hidden',backgroundColor:'#2c210c'},nomName:{fontSize:14,fontWeight:'800',color:'#fff'},drum:{fontSize:24,fontWeight:'900',color:'#f3cf6b'},winnerName:{fontSize:34,fontWeight:'900',color:'#f3cf6b',textAlign:'center'},
 mirror:{width:'100%',maxWidth:460,alignSelf:'center',borderRadius:18,borderWidth:3,borderColor:'#e7c27a',backgroundColor:'#2a1733',overflow:'hidden'},bulbs:{flexDirection:'row',justifyContent:'space-around',paddingVertical:8,backgroundColor:'#3b2244'},bulb:{width:16,height:16,borderRadius:8,backgroundColor:'#fff3c4',shadowColor:'#ffe08a',shadowOpacity:1,shadowRadius:8},
 bigPhoto:{width:180,height:210,borderRadius:18,overflow:'hidden',backgroundColor:'#22324d'},product:{alignItems:'center',justifyContent:'center',minHeight:230},stamp:{fontSize:22,fontWeight:'900',color:'#ff7eb6',borderWidth:3,borderColor:'#ff7eb6',paddingHorizontal:14,paddingVertical:6,transform:[{rotate:'-4deg'}]}});
