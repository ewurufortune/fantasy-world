import {useEffect,useState} from 'react';
import {Animated,Image,Platform,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {LinearGradient} from 'expo-linear-gradient';
import Text from '../CampaignText';
import Character from '../Character';
import {tapHaptic} from '../haptics';
import type {Appearance} from '../character-types';
import * as Paths from '../../strategy/classic-paths.js';
import {originLocked,premiumAccess} from '../../strategy/classic-premium.js';
import {usePremium} from '../purchases/premium-access';
const CROWN=require('../../assets/ui/social/crown.png');

// The step after the character customizer for a new Classic game (docs/career-paths.md): where you came from and how
// old you are when the career starts. Old saves open the same picker once from Career Paths, without the age.
// Each backstory stands your character in front of the place it starts from (the Realms' rendered place fronts,
// assets/arrivals/vicecity): Bree, the Lantern Waste, King's Landing, Hogwarts, Hobbiton, Castle Black, Kaer Morhen, Novigrad.
const PT:any=Paths;
const SCENES:Record<string,any>={
 'small-town':require('../../assets/scene/origins/fantasy/small-town.webp'),
 'child-actor':require('../../assets/scene/origins/fantasy/child-actor.webp'),
 'famous-parent':require('../../assets/scene/origins/fantasy/famous-parent.webp'),
 'bedroom-producer':require('../../assets/scene/origins/fantasy/bedroom-producer.webp'),
 'the-block':require('../../assets/scene/origins/fantasy/the-block.webp'),
 'quiet-loner':require('../../assets/scene/origins/fantasy/quiet-loner.webp'),
 'garage-band':require('../../assets/scene/origins/fantasy/garage-band.webp'),
 'always-online':require('../../assets/scene/origins/fantasy/always-online.webp'),
};
const THUMBS:Record<string,any>={
 'small-town':require('../../assets/scene/origins/fantasy/thumbs/small-town.webp'),
 'child-actor':require('../../assets/scene/origins/fantasy/thumbs/child-actor.webp'),
 'famous-parent':require('../../assets/scene/origins/fantasy/thumbs/famous-parent.webp'),
 'bedroom-producer':require('../../assets/scene/origins/fantasy/thumbs/bedroom-producer.webp'),
 'the-block':require('../../assets/scene/origins/fantasy/thumbs/the-block.webp'),
 'quiet-loner':require('../../assets/scene/origins/fantasy/thumbs/quiet-loner.webp'),
 'garage-band':require('../../assets/scene/origins/fantasy/thumbs/garage-band.webp'),
 'always-online':require('../../assets/scene/origins/fantasy/thumbs/always-online.webp'),
};
const AGE_NOTE:[number,string][]=[
 [19,'Barely old enough to swear an oath. Nobody in Bree knows your name yet, and every road is still open.'],
 [23,'The age most sellswords take their first contract. Old enough to be trusted with a blade, young enough to be underestimated.'],
 [27,'A few hard winters behind you, and a much clearer idea of which songs you want sung about you.'],
 [31,'Later than most. The young squires will call you old, right up until you pass them in the Hall of Heroes.'],
 [35,'Setting out when others hang up their swords. You know exactly who you are, and so will the bards.'],
];
const ageNote=(a:number)=>(AGE_NOTE.find(([max])=>a<=max)||AGE_NOTE[AGE_NOTE.length-1])[1];
const SERIF=Platform.select({ios:'Georgia',android:'serif',default:'Georgia, "Times New Roman", serif'});
const INK='#110c15',GOLD='#e8c37b';
/** "Starts with +100 Fame and +75 Star quality XP. Opens the Nepo baby path" → the parts, without "Starts with". */
const perkParts=(perk:string)=>perk.replace(/^Starts with\s+/i,'').split(/\.\s+/).map(x=>x.trim()).filter(Boolean);

/** The scene behind the character: the new one fades in over the last one. */
function Scene({id}:{id:string}){
 const [layers,setLayers]=useState<{id:string;fade:Animated.Value}[]>([{id,fade:new Animated.Value(1)}]);
 useEffect(()=>{
  setLayers(prev=>{
   if(prev[prev.length-1]?.id===id)return prev;
   const fade=new Animated.Value(0);
   Animated.timing(fade,{toValue:1,duration:320,useNativeDriver:Platform.OS!=='web'}).start(()=>setLayers(l=>l.filter(x=>x.fade===fade)));
   return [...prev.slice(-1),{id,fade}];
  });
 },[id]);
 return <>{layers.map(l=><Animated.Image key={l.id} source={SCENES[l.id]} resizeMode="cover" style={[StyleSheet.absoluteFill,{opacity:l.fade,width:'100%',height:'100%'}]}/>)}</>;
}

// Family name (id famous-parent) is Premium (strategy/classic-premium.js): it stays on the shelf for everyone, only lightly dimmed with a
// crown, and its button opens the Premium store instead of starting the career.
export function OriginPicker({name,appearance,existing=false,initial,onBack,onChoose,onPremium}:{name?:string;appearance?:Appearance;existing?:boolean;initial?:string;onBack:()=>void;onChoose:(id:string,age?:number)=>void;onPremium?:()=>void}){
 const insets=useSafeAreaInsets(),{width,height}=useWindowDimensions();
 const origins:any[]=PT.ORIGINS,ages:number[]=PT.AGES;
 // Start on the first backstory so the screen opens on a scene, not an empty frame; "Hit the streets" still needs a tap.
 const [picked,setPicked]=useState<string>(initial&&PT.originById(initial)?initial:origins[0].id),[age,setAge]=useState(20);
 const [member]=usePremium(),locked=(id:string)=>originLocked(id,member||premiumAccess());
 const lockedNow=locked(picked);
 const o=PT.originById(picked);
 const pick=(id:string)=>{if(id!==picked)tapHaptic('selection');setPicked(id);};
 const step=(d:number)=>{const n=Math.min(ages[ages.length-1],Math.max(ages[0],age+d));if(n!==age){tapHaptic('selection');setAge(n);}};
 const frame=Math.min(width,600);
 const thumbW=frame<380?62:70,thumbH=Math.round(thumbW*1.32);
 // The character fills most of the scene's height, feet on the floor just above the sheet.
 const [heroH,setHeroH]=useState(Math.max(300,height*.55));
 // The Rive artboard has room around the figure: the body runs from about 24% to 72% of its height.
 const figure=Math.min(heroH*.56,420),charH=figure/.48,charW=charH*.63,feet=heroH-26-Math.max(14,heroH*.06);
 const parts=perkParts(o.perk);
 return <View style={s.root}>
  <View style={s.hero} onLayout={e=>setHeroH(e.nativeEvent.layout.height)}>
   <Scene id={picked}/>
   <LinearGradient pointerEvents="none" colors={['rgba(10,6,14,.85)','rgba(10,6,14,.55)','rgba(10,6,14,0)']} locations={[0,.55,1]} style={[s.scrimTop,{height:insets.top+150}]}/>
   {appearance?<View pointerEvents="none" style={{position:'absolute',left:(width-charW)/2,top:feet-charH*.72,width:charW,height:charH}}><Character appearance={appearance} action={{id:1,sequence:0}} style={{flex:1}}/></View>:null}
   <LinearGradient pointerEvents="none" colors={['rgba(17,12,21,0)','rgba(17,12,21,.55)',INK]} locations={[0,.55,1]} style={s.scrimBottom}/>
   <View style={[s.topBar,{paddingTop:Math.max(insets.top,14)}]}>
    <Pressable accessibilityRole="button" accessibilityLabel={existing?'Not now':'Back'} onPress={()=>{tapHaptic();onBack();}} hitSlop={10} style={({pressed})=>[s.back,pressed&&{opacity:.7}]}><Text style={s.backText}>‹</Text></Pressable>
    <View style={s.titleBlock}>
     <Text style={s.kicker} numberOfLines={1}>{existing?'YOUR BACKSTORY':'BEFORE THE FIRST DEED'}</Text>
     <Text style={s.name} numberOfLines={1} adjustsFontSizeToFit>{name||'You'}</Text>
    </View>
    {!existing?<View style={s.age} accessible accessibilityRole="adjustable" accessibilityLabel={`Starting age ${age}`} accessibilityHint={ageNote(age)} accessibilityActions={[{name:'increment'},{name:'decrement'}]} onAccessibilityAction={e=>step(e.nativeEvent.actionName==='increment'?1:-1)}>
     <Pressable accessibilityLabel="Younger" disabled={age<=ages[0]} hitSlop={6} onPress={()=>step(-1)} style={({pressed})=>[s.ageBtn,age<=ages[0]&&{opacity:.3},pressed&&{backgroundColor:'rgba(255,255,255,.16)'}]}><Text style={s.ageBtnText}>−</Text></Pressable>
     <View style={s.ageMid}><Text style={s.ageNum}>{age}</Text><Text style={s.ageUnit}>AGE</Text></View>
     <Pressable accessibilityLabel="Older" disabled={age>=ages[ages.length-1]} hitSlop={6} onPress={()=>step(1)} style={({pressed})=>[s.ageBtn,age>=ages[ages.length-1]&&{opacity:.3},pressed&&{backgroundColor:'rgba(255,255,255,.16)'}]}><Text style={s.ageBtnText}>+</Text></Pressable>
    </View>:<View style={{width:40}}/>}
   </View>
   {!existing?<Text style={[s.ageNote,{top:Math.max(insets.top,14)+52}]} numberOfLines={2}>{ageNote(age)}</Text>:null}
  </View>

  <View style={[s.sheet,{paddingBottom:Math.max(insets.bottom,14)}]}>
   <View style={s.frame}>
    <Text style={s.who}>WHERE YOU CAME FROM</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginHorizontal:-20,flexGrow:0}} contentContainerStyle={{gap:10,paddingHorizontal:20,paddingVertical:4}}>
     {origins.map(x=>{const on=x.id===picked;return <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{checked:on}} accessibilityLabel={`${x.name}${locked(x.id)?', Premium':''}. ${x.line} ${x.perk}.`} onPress={()=>pick(x.id)} style={({pressed})=>[{width:thumbW,alignItems:'center',gap:6},pressed&&{transform:[{scale:.96}]}]}>
      <View style={[s.thumb,{width:thumbW,height:thumbH},on&&s.thumbOn]}>
       <Image source={THUMBS[x.id]} style={{width:'100%',height:'100%'}} resizeMode="cover"/>
       {!on?<View style={s.thumbDim}/>:locked(x.id)?<View style={s.thumbDimLight}/>:null}
       {locked(x.id)?<View style={s.crownBadge}><Image source={CROWN} accessible={false} style={{width:13,height:13}}/></View>:null}
      </View>
      <Text style={[s.thumbLabel,on&&{color:'#fff'}]} numberOfLines={2}>{x.name}</Text>
     </Pressable>;})}
    </ScrollView>

    <View style={{gap:6,minHeight:96}}>
     <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
      <Text style={s.story}>{o.name}</Text>
      {lockedNow?<View style={s.premiumPill}><Image source={CROWN} accessible={false} style={{width:11,height:11}}/><Text style={s.premiumPillText}>PREMIUM</Text></View>:null}
     </View>
     <Text style={s.line} numberOfLines={3}>{o.line}</Text>
     <View style={s.perks}>{parts.map((p,i)=><View key={i} style={s.perkRow}><View style={s.perkDot}/><Text style={s.perk}>{p}</Text></View>)}</View>
    </View>

    {lockedNow?<Pressable accessibilityRole="button" accessibilityLabel={`${o.name} is a Premium backstory. Unlock with Premium`} onPress={()=>{tapHaptic();onPremium?.();}} style={({pressed})=>[s.cta,s.ctaPremium,pressed&&{transform:[{scale:.98}],opacity:.92}]}>
     <LinearGradient colors={['#8f5fa6','#6a3c85','#4a2660']} start={{x:0,y:0}} end={{x:1,y:1}} style={[s.ctaFill,{flexDirection:'row',justifyContent:'center',gap:8}]}>
      <Image source={CROWN} accessible={false} style={{width:18,height:18}}/>
      <Text style={[s.ctaText,{color:'#fff'}]}>Unlock with Premium</Text>
     </LinearGradient>
    </Pressable>:<Pressable accessibilityRole="button" onPress={()=>{tapHaptic();onChoose(o.id,existing?undefined:age);}} style={({pressed})=>[s.cta,pressed&&{transform:[{scale:.98}],opacity:.92}]}>
     <LinearGradient colors={['#f6dd9f','#e1b765','#c8973f']} start={{x:0,y:0}} end={{x:1,y:1}} style={s.ctaFill}>
      <Text style={s.ctaText}>{existing?'Set my backstory':'Set out'}</Text>
     </LinearGradient>
    </Pressable>}
   </View>
  </View>
 </View>;
}

const s=StyleSheet.create({
 root:{flex:1,backgroundColor:INK},
 hero:{flex:1,width:'100%',overflow:'hidden',backgroundColor:'#000'},
 scrimTop:{position:'absolute',left:0,right:0,top:0},
 scrimBottom:{position:'absolute',left:0,right:0,bottom:0,height:'22%'},
 topBar:{position:'absolute',left:0,right:0,top:0,flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16},
 titleBlock:{flex:1,minWidth:0,alignItems:'center'},
 back:{width:40,height:40,borderRadius:20,backgroundColor:'rgba(255,255,255,.14)',borderWidth:1,borderColor:'rgba(255,255,255,.22)',alignItems:'center',justifyContent:'center'},
 backText:{color:'#fff',fontSize:28,lineHeight:30,fontWeight:'300',marginTop:-3},
 kicker:{color:GOLD,fontSize:10,fontWeight:'800',letterSpacing:2.2},
 sheet:{marginTop:-26,backgroundColor:INK,borderTopLeftRadius:26,borderTopRightRadius:26,paddingHorizontal:20,paddingTop:18},
 frame:{gap:10,maxWidth:600,width:'100%',alignSelf:'center'},
 who:{color:'rgba(232,195,123,.8)',fontSize:10.5,fontWeight:'800',letterSpacing:2},
 name:{color:'#fff',fontFamily:SERIF,fontSize:22,lineHeight:27,marginTop:1,textShadowColor:'rgba(0,0,0,.5)',textShadowRadius:8},
 age:{flexDirection:'row',alignItems:'center',borderRadius:22,borderWidth:1,borderColor:'rgba(255,255,255,.22)',backgroundColor:'rgba(20,12,24,.45)',padding:2},
 ageBtn:{width:30,height:36,borderRadius:16,alignItems:'center',justifyContent:'center'},
 ageBtnText:{color:'#fff',fontSize:20,lineHeight:22,fontWeight:'400'},
 ageMid:{alignItems:'center',minWidth:34},
 ageNum:{color:'#fff',fontFamily:SERIF,fontSize:22,lineHeight:24},
 ageUnit:{color:'rgba(255,255,255,.5)',fontSize:8.5,fontWeight:'800',letterSpacing:1.4},
 ageNote:{position:'absolute',left:28,right:28,color:'rgba(255,255,255,.8)',fontSize:12,lineHeight:16,fontStyle:'italic',textAlign:'center',textShadowColor:'rgba(0,0,0,.6)',textShadowRadius:6},
 rule:{height:StyleSheet.hairlineWidth,backgroundColor:'rgba(255,255,255,.14)',marginVertical:2},
 thumb:{borderRadius:14,overflow:'hidden',borderWidth:1.5,borderColor:'rgba(255,255,255,.1)',backgroundColor:'#222'},
 thumbOn:{borderColor:GOLD,borderWidth:2,shadowColor:GOLD,shadowOpacity:.5,shadowRadius:10,shadowOffset:{width:0,height:0}},
 thumbDim:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:'rgba(17,12,21,.38)'},
 thumbDimLight:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:'rgba(17,12,21,.18)'},
 crownBadge:{position:'absolute',top:4,right:4,width:20,height:20,borderRadius:10,backgroundColor:'#5b3270',borderWidth:1,borderColor:GOLD,alignItems:'center',justifyContent:'center'},
 premiumPill:{flexDirection:'row',alignItems:'center',gap:4,marginTop:6,paddingHorizontal:8,paddingVertical:3,borderRadius:10,backgroundColor:'#5b3270',borderWidth:1,borderColor:GOLD},
 premiumPillText:{color:GOLD,fontSize:10,fontWeight:'900',letterSpacing:1.2},
 ctaPremium:{borderWidth:1.5,borderColor:GOLD},
 thumbLabel:{color:'rgba(255,255,255,.55)',fontSize:10.5,lineHeight:13,fontWeight:'700',textAlign:'center'},
 story:{color:'#fff',fontFamily:SERIF,fontSize:24,lineHeight:28,marginTop:4},
 line:{color:'rgba(255,255,255,.7)',fontSize:13.5,lineHeight:19,fontStyle:'italic',minHeight:57},
 perks:{gap:3,marginTop:2},
 perkRow:{flexDirection:'row',alignItems:'center',gap:8},
 perkDot:{width:5,height:5,borderRadius:3,backgroundColor:GOLD},
 perk:{color:GOLD,fontSize:13,fontWeight:'700',flexShrink:1},
 fits:{color:'rgba(255,255,255,.45)',fontSize:12,fontWeight:'600'},
 cta:{borderRadius:18,overflow:'hidden',marginTop:4},
 ctaFill:{paddingVertical:15,alignItems:'center',borderRadius:18},
 ctaText:{color:'#2a1a05',fontSize:15.5,fontWeight:'900'},
});
