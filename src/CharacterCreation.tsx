import Text from './CampaignText';
import TextInput from './LocalizedTextInput';
import {useEffect,useRef,useState,type ComponentRef,type Ref} from 'react';
import {Pressable,ScrollView,StyleSheet,View,useWindowDimensions,TextInput as NativeTextInput} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {StatusBar} from 'expo-status-bar';
import {LinearGradient} from 'expo-linear-gradient';
import Character from './Character';
import {generateRandomCharacter} from './random-character.mjs';
import {F} from './classic/vice/theme';
import {C,CandyButton,CreatorBackdrop,StreamStage,press} from './CreatorStage';
import type {Appearance} from './character-types';
import type {PlayerProfile} from './character-types';

// Fantasy World's creator: your hero stands in the castle courtyard while the townsfolk remark on the look, then
// three parchment cards: look, who you are, and one big button to set out.
const genders=[{name:'Woman',mark:'♀︎'},{name:'Man',mark:'♂︎'},{name:'Nonbinary',mark:'⚧︎'}];
const builds=[{label:'Feminine',bodyType:1,icon:'woman'},{label:'Masculine',bodyType:0,icon:'man'}] as const;

// A new player lands with a name and how they go by already picked to match the look on screen, so the big button
// starts the career on the first tap (App Review, Dec 2026). Both stay editable. Names fit a sellsword fresh on the road.
const STARTER_EPITHETS=['the Bold','the Steadfast','Ironhand','the Wanderer','Lightfoot','the Unbowed','Oakheart','the Grey'];
const STARTER_NAMES={Woman:['Elowen Ashby','Isolde Thorne','Maren Vale','Sabine Holloway','Rowena Crane','Liesel Marsh','Wren Hallow','Tamsin Reed'],Man:['Corin Ashby','Aldric Thorne','Garrett Vale','Tobias Crane','Edric Holloway','Rowan Marsh','Silas Reed','Bram Hallow']};
// A brand-new hero also gets an epithet, so every field arrives filled in; a player who cleared it keeps it clear.
export function starterProfile<P extends PlayerProfile>(profile:P,bodyType:number,random=Math.random):P{
 const gender=profile.gender||(bodyType===1?'Woman':'Man');const pool=STARTER_NAMES[gender==='Man'?'Man':'Woman'];
 const fresh=!profile.name.trim(),pick=(list:string[])=>list[Math.floor(random()*list.length)];
 return {...profile,gender,name:fresh?pick(pool):profile.name,stageName:fresh&&!profile.stageName.trim()?pick(STARTER_EPITHETS):profile.stageName};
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
  <View style={{flexDirection:'row',alignItems:'center',height:50,paddingHorizontal:14,borderRadius:15,backgroundColor:'#FFFAEE',borderWidth:2,borderColor:done?color:alert?C.live:'transparent'}}>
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
 // Continue is pinned to the bottom of the screen, outside the scroll, so it is never hidden; the page scrolls clear of it.
 const dock=bottom+86;
 const panelH=Math.round(Math.max(270,Math.min(440,height-head-400-dock)));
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
  <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode="on-drag" contentContainerStyle={{flexGrow:1,alignItems:'center',paddingBottom:dock+14}}>
   <View style={{width:pageW,paddingHorizontal:16}}>
    {/* title sits beside the home button */}
    <View style={{height:head,justifyContent:'flex-end',alignItems:'flex-end',paddingBottom:10}}>
     <Text style={s.eyebrow}>FANTASY WORLD · BREE</Text>
     <Text style={s.title}>Create your hero</Text>
    </View>
    {/* the character, in the castle courtyard */}
    <StreamStage beat={beat} height={panelH} topLeft={<View style={s.handlePill}><Ionicons name="shield" size={12} color="#fff"/><Text numberOfLines={1} style={s.handleText}>{named?`${profile.name.trim()}${handle?` ${handle}`:''}`:'BREE'}</Text></View>}>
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
     <Field title="Epithet (optional)" icon="ribbon" color={C.sky} value={profile.stageName} placeholder="the Bold" onChange={v=>setProfile({...profile,stageName:v.replace(/^@+/,'')})}/>
     <View style={{gap:7}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Badge icon="sparkles" color={C.sun}/><Text style={s.label}>Goes by</Text>{profile.gender?<Ionicons name="checkmark-circle" size={17} color={C.lime} style={{marginLeft:'auto'}}/>:null}</View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Goes by" style={[s.segment,tried&&!profile.gender&&{borderWidth:2,borderColor:C.live}]}>
       {genders.map(g=><Segment key={g.name} text={g.name} mark={g.mark} color={C.hot} on={profile.gender===g.name} onPress={()=>setProfile({...profile,gender:g.name})}/>)}
      </View>
     </View>
    </View>
   </View>
  </ScrollView>
  {/* 3. go: always on screen */}
  <View pointerEvents="box-none" style={[s.dock,{paddingBottom:bottom}]}>
   <LinearGradient pointerEvents="none" colors={['rgba(230,218,191,0)','rgba(230,218,191,.94)','#E6DABF']} locations={[0,.45,1]} style={StyleSheet.absoluteFill}/>
   <View style={{width:pageW,paddingHorizontal:16,gap:6}}>
    {!ready?<Text accessibilityRole={tried?'alert':undefined} accessibilityLiveRegion="polite" style={{fontFamily:F.semi,fontSize:13,color:tried?C.live:C.soft,textAlign:'center'}}>{named?'Pick how you go by to continue':'Type your name to continue'}</Text>:null}
    <CandyButton icon="radio" label={continueLabel} onPress={proceed}/>
   </View>
  </View>
 </CreatorBackdrop>;
}

const s=StyleSheet.create({
 eyebrow:{fontFamily:F.mono,fontSize:11,letterSpacing:2.4,color:C.live},
 title:{fontFamily:F.heavy,fontSize:27,color:C.ink,letterSpacing:-.4},
 card:{backgroundColor:C.card,borderRadius:24,padding:14,gap:12,borderWidth:1,borderColor:C.cardEdge,shadowColor:'#3C2610',shadowOpacity:.1,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:2},
 segment:{flexDirection:'row',padding:4,gap:4,borderRadius:18,backgroundColor:'#EFE5CF'},
 label:{fontFamily:F.caps,fontSize:14,color:C.ink},
 handlePill:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:C.live,paddingHorizontal:10,height:26,borderRadius:9,maxWidth:190},
 dock:{position:'absolute',left:0,right:0,bottom:0,paddingTop:22,alignItems:'center'},
 handleText:{fontFamily:F.mono,fontSize:12,color:'#fff',letterSpacing:.6},
});
