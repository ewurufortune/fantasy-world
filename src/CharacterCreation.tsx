import Text from './CampaignText';
import TextInput from './LocalizedTextInput';
import {useEffect,useRef,useState,type ComponentRef,type Ref} from 'react';
import {Pressable,ScrollView,StyleSheet,View,useWindowDimensions,TextInput as NativeTextInput} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {StatusBar} from 'expo-status-bar';
import Character from './Character';
import {generateRandomCharacter} from './random-character.mjs';
import {F} from './classic/vice/theme';
import {C,CandyButton,CreatorBackdrop,StreamStage,press} from './CreatorStage';
import type {Appearance} from './character-types';
import type {PlayerProfile} from './character-types';

// Going Live's creator, in daylight: your streamer stands in a Miami-sunset stream preview with a ring
// light while chat reacts, then three bright cards: look, who you are, and one big button to go live.
const genders=[{name:'Woman',mark:'♀︎'},{name:'Man',mark:'♂︎'},{name:'Nonbinary',mark:'⚧︎'}];
const builds=[{label:'Feminine',bodyType:1,icon:'woman'},{label:'Masculine',bodyType:0,icon:'man'}] as const;

// A new player lands with a name and how they go by already picked to match the look on screen, so the big button
// starts the career on the first tap (App Review, Dec 2026). Both stay editable. Names fit a sellsword fresh on the road.
const STARTER_NAMES={Woman:['Elowen Ashby','Isolde Thorne','Maren Vale','Sabine Holloway','Rowena Crane','Liesel Marsh','Wren Hallow','Tamsin Reed'],Man:['Corin Ashby','Aldric Thorne','Garrett Vale','Tobias Crane','Edric Holloway','Rowan Marsh','Silas Reed','Bram Hallow']};
export function starterProfile<P extends PlayerProfile>(profile:P,bodyType:number,random=Math.random):P{
 const gender=profile.gender||(bodyType===1?'Woman':'Man');const pool=STARTER_NAMES[gender==='Man'?'Man':'Woman'];
 return {...profile,gender,name:profile.name.trim()?profile.name:pool[Math.floor(random()*pool.length)]};
}

// The character file draws on a square artboard: the person is ~73% of its height, stands 80% down, a little right of centre.
const ART={height:.733,feet:.8,lean:.075};

function Segment({text,icon,mark,on,onPress,color}:{text:string;icon?:keyof typeof Ionicons.glyphMap;mark?:string;on:boolean;onPress:()=>void;color:string}){
 return <Pressable accessibilityRole="radio" accessibilityLabel={text} accessibilityState={{selected:on,checked:on}} {...press(onPress)} style={({pressed})=>({flex:1,borderRadius:14,transform:[{scale:pressed?.96:1}]})}>
  <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,height:44,borderRadius:14,backgroundColor:on?color:'transparent'}}>
   {icon?<Ionicons name={icon} size={16} color={on?'#fff':C.soft}/>:null}
   {mark?<Text accessible={false} style={{fontSize:15,lineHeight:18,color:on?'#fff':C.soft}}>{mark}</Text>:null}
   <Text numberOfLines={1} style={{fontFamily:F.caps,fontSize:14,color:on?'#fff':C.ink}}>{text}</Text>
  </View>
 </Pressable>;
}

function Badge({icon,color}:{icon:keyof typeof Ionicons.glyphMap;color:string}){
 return <View style={{width:30,height:30,borderRadius:10,backgroundColor:color+'22',alignItems:'center',justifyContent:'center'}}><Ionicons name={icon} size={16} color={color}/></View>;
}

function Field({title,icon,color,value,placeholder,prefix,onChange,words,inputRef,alert}:{title:string;icon:keyof typeof Ionicons.glyphMap;color:string;value:string;placeholder:string;prefix?:string;onChange:(v:string)=>void;words?:boolean;inputRef?:Ref<ComponentRef<typeof NativeTextInput>>;alert?:boolean}){
 const done=!!value.trim();
 return <View style={{gap:7}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Badge icon={icon} color={color}/><Text style={s.label}>{title}</Text>{done?<Ionicons name="checkmark-circle" size={17} color={C.lime} style={{marginLeft:'auto'}}/>:null}</View>
  <View style={{flexDirection:'row',alignItems:'center',height:50,paddingHorizontal:14,borderRadius:15,backgroundColor:'#F6F3FF',borderWidth:2,borderColor:done?color:alert?C.live:'transparent'}}>
   {prefix?<Text style={{fontFamily:F.heavy,fontSize:17,color,marginRight:2}}>{prefix}</Text>:null}
   <TextInput ref={inputRef} returnKeyType="done" accessibilityLabel={title} value={value} maxLength={32} autoCapitalize={words?'words':'none'} autoCorrect={false} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.faint} style={{flex:1,height:46,color:C.ink,fontSize:17,fontFamily:F.semi}}/>
  </View>
 </View>;
}

export default function CharacterCreation({profile,setProfile,appearance,setAppearance,onCustomize,onContinue,continueLabel="Choose a chapter"}:{profile:PlayerProfile;setProfile:(p:PlayerProfile)=>void;appearance:Appearance;setAppearance:(a:Appearance)=>void;onCustomize:()=>void;onContinue:()=>void;continueLabel?:string}){
 const {height,width}=useWindowDimensions();
 const insets=useSafeAreaInsets();
 const pageW=Math.min(width,560),panelW=pageW-32;
 const safeTop=Math.max(insets.top,20),bottom=Math.max(insets.bottom,12),head=Math.max(safeTop+64,100);
 const panelH=Math.round(Math.max(270,Math.min(440,height-head-470-bottom)));
 const floor=panelH*.9,art=(panelH*.86)/ART.height;
 const [beat,setBeat]=useState(0);
 const reroll=(bodyType:0|1)=>{setAppearance(generateRandomCharacter(Math.random,{bodyType}));setBeat(b=>b+1);};
 const named=!!profile.name.trim(),ready=named&&!!profile.gender;
 // The button is never a silent dead end: tapping it with something missing says what to do and points at it.
 const [tried,setTried]=useState(false),nameField=useRef<ComponentRef<typeof NativeTextInput>>(null);
 useEffect(()=>{if(!profile.name.trim()||!profile.gender)setProfile(starterProfile(profile,appearance.bodyType));},[]);// eslint-disable-line react-hooks/exhaustive-deps
 function proceed(){if(!ready){setTried(true);if(!named)nameField.current?.focus();return;}setTried(false);onContinue();}
 const handle=profile.stageName.trim();
 return <CreatorBackdrop style={StyleSheet.absoluteFill}><StatusBar style="dark"/>
  <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode="on-drag" contentContainerStyle={{flexGrow:1,alignItems:'center',paddingBottom:bottom+14}}>
   <View style={{width:pageW,paddingHorizontal:16}}>
    {/* title sits beside the home button */}
    <View style={{height:head,justifyContent:'flex-end',alignItems:'flex-end',paddingBottom:10}}>
     <Text style={s.eyebrow}>GOING LIVE · MIAMI</Text>
     <Text style={s.title}>Create your streamer</Text>
    </View>
    {/* the character, live on stream */}
    <StreamStage beat={beat} height={panelH} topLeft={<View style={s.handlePill}><View style={s.liveDot}/><Text numberOfLines={1} style={s.handleText}>{handle?`@${handle}`:named?profile.name.trim():'LIVE'}</Text></View>}>
     <Character appearance={appearance} action={{id:1,sequence:0}} style={{position:'absolute',width:art,height:art,left:(panelW-6-art)/2-art*ART.lean,top:floor-art*ART.feet}}/>
    </StreamStage>
    {/* 1. look */}
    <View style={[s.card,{marginTop:14}]}>
     <View accessibilityRole="radiogroup" accessibilityLabel="Body type" style={s.segment}>
      {builds.map(b=><Segment key={b.label} text={b.label} icon={b.icon} color={C.grape} on={appearance.bodyType===b.bodyType} onPress={()=>reroll(b.bodyType)}/>)}
     </View>
     <View style={{flexDirection:'row',gap:10}}>
      <CandyButton small tone="sky" icon="dice" label="Shuffle look" onPress={()=>reroll(appearance.bodyType as 0|1)} style={{flex:1}}/>
      <CandyButton small tone="grape" icon="color-palette" label="Style me" onPress={onCustomize} style={{flex:1}}/>
     </View>
    </View>
    {/* 2. who you are */}
    <View style={[s.card,{marginTop:12,gap:16}]}>
     <Field title="Your name" icon="person" color={C.hot} value={profile.name} placeholder="Type your name" words inputRef={nameField} alert={tried&&!named} onChange={name=>{setProfile({...profile,name});}}/>
     <Field title="Channel handle (optional)" icon="at" color={C.sky} value={profile.stageName} placeholder="yourchannel" prefix="@" onChange={v=>setProfile({...profile,stageName:v.replace(/^@+/,'')})}/>
     <View style={{gap:7}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Badge icon="sparkles" color={C.sun}/><Text style={s.label}>Goes by</Text>{profile.gender?<Ionicons name="checkmark-circle" size={17} color={C.lime} style={{marginLeft:'auto'}}/>:null}</View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Goes by" style={[s.segment,tried&&!profile.gender&&{borderWidth:2,borderColor:C.live}]}>
       {genders.map(g=><Segment key={g.name} text={g.name} mark={g.mark} color={C.hot} on={profile.gender===g.name} onPress={()=>setProfile({...profile,gender:g.name})}/>)}
      </View>
     </View>
    </View>
    {/* 3. go */}
    <View style={{marginTop:18,gap:8}}>
     <CandyButton icon="radio" label={continueLabel} onPress={proceed}/>
     {!ready?<Text accessibilityRole={tried?'alert':undefined} accessibilityLiveRegion="polite" style={{fontFamily:F.semi,fontSize:13,color:tried?C.live:C.soft,textAlign:'center'}}>{named?'Pick how you go by to continue':'Type your name to continue'}</Text>:null}
    </View>
   </View>
  </ScrollView>
 </CreatorBackdrop>;
}

const s=StyleSheet.create({
 eyebrow:{fontFamily:F.mono,fontSize:11,letterSpacing:2.4,color:C.live},
 title:{fontFamily:F.heavy,fontSize:27,color:C.ink,letterSpacing:-.4},
 card:{backgroundColor:C.card,borderRadius:24,padding:14,gap:12,borderWidth:1,borderColor:C.cardEdge,shadowColor:'#7C5CFF',shadowOpacity:.1,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:2},
 segment:{flexDirection:'row',padding:4,gap:4,borderRadius:18,backgroundColor:'#F3EFFC'},
 label:{fontFamily:F.caps,fontSize:14,color:C.ink},
 handlePill:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:C.live,paddingHorizontal:10,height:26,borderRadius:9,maxWidth:190},
 liveDot:{width:7,height:7,borderRadius:4,backgroundColor:'#fff'},
 handleText:{fontFamily:F.mono,fontSize:12,color:'#fff',letterSpacing:.6},
});
