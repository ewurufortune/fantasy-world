import {useEffect,useMemo,useRef} from 'react';
import {Animated,Easing,Pressable,StyleSheet,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import Text from '../CampaignText';
import {F,V} from './vice/theme';
import {tapHaptic} from '../haptics';
import {sound} from '../audio';
import {useReducedMotion} from './charts/fx';
import {usd} from './ui';

// An awkward moment mid-deed (strategy/stream-moments.js), before the deed's result card. Same vellum card as
// StreamResult: the predicament, then two choices side by side with nothing in between. Once you pick, the card turns
// into the reaction: what happened, what the crowd shouted, and what it did to the deed.
// A scandal opens on the word going round: a sealed letter, a broadsheet or a crier's proclamation.

type Fx={followers:number;clips:number;tips:number;cash:number;heat:number;burn:number;viewers:number};
type Option={label:string;pose:string;lines:string[];chat:string[];rec:{viewers:number;followers:number;platform:string};fx:Fx};
export type Moment={key:string;id:string;kind?:'moment'|'controversy';post?:{who:string;handle:string;text:string}|null;setup:string;pose:string;options:Option[]};

// The onlookers who shout loudest: Bree's regulars and the folk who follow a hero from town to town.
const HANDLES=['Nob of the Pony','Bob the stable lad','Wren the barmaid','Hal the smith','Maera of Novigrad','Corin of the Guard','Mat Heathertoes','Rose of Staddle','Tom Pickthorn','Old Willa','Harry Goatleaf','Lotho the carter','Bill Ferny','Daisy of Combe'];
const HANDLE_COLORS=['#8a2b1d','#3A6B35','#2D4F94','#9A6A12','#6E140D','#4a3420','#5a3a7a'];
const seed=(t:string)=>{let h=7;for(const c of t)h=(h*31+c.charCodeAt(0))>>>0;return h;};
const fill=(t:string,name:string)=>t.replace(/\{name\}/g,name);
const fmt=(n:number)=>Math.abs(Math.round(n)).toLocaleString('en-US');

/** What a choice did, as small chips: up in cobalt, down in red. */
function chips(o:Option,baseViewers:number){
 const out:{icon:any;text:string;up:boolean}[]=[];
 const dv=baseViewers?(o.fx.viewers-baseViewers)/baseViewers:0;
 if(Math.abs(dv)>=.05)out.push({icon:'people',text:`${dv>0?'+':'−'}${Math.round(Math.abs(dv)*100)}% onlookers`,up:dv>0});
 const unit='bannermen',df=o.fx.followers+o.fx.clips;
 if(df)out.push({icon:'person-add',text:`${fmt(df)} ${df>0?'more':'fewer'} ${unit}`,up:df>0});
 if(o.fx.tips)out.push({icon:'wallet',text:`${usd(Math.abs(o.fx.tips))} ${o.fx.tips>0?'more':'less'} in tribute`,up:o.fx.tips>0});
 if(o.fx.cash)out.push({icon:'wallet',text:`${o.fx.cash>0?'+':'−'}${usd(Math.abs(o.fx.cash))}`,up:o.fx.cash>0});
 if(o.fx.heat>0)out.push({icon:'flame',text:'Scandal',up:false});
 if(o.fx.heat<0)out.push({icon:'leaf',text:'Cooled down',up:true});
 if(o.fx.burn>0)out.push({icon:'battery-dead',text:'Draining',up:false});
 if(o.fx.burn<0)out.push({icon:'battery-charging',text:'Recharged',up:true});
 return out;
}

/** One shout from the crowd sliding in. */
function ChatLine({who,color,text,delay,skip}:{who:string;color:string;text:string;delay:number;skip:boolean}){
 const t=useRef(new Animated.Value(skip?1:0)).current;
 useEffect(()=>{if(skip){t.setValue(1);return;}const a=Animated.timing(t,{toValue:1,delay,duration:260,easing:Easing.out(Easing.cubic),useNativeDriver:true});a.start();return()=>a.stop();},[skip]);// eslint-disable-line react-hooks/exhaustive-deps
 return <Animated.View style={[s.chatLine,{opacity:t,transform:[{translateY:t.interpolate({inputRange:[0,1],outputRange:[10,0]})}]}]}>
  <Text style={s.chatText} numberOfLines={2}><Text style={[s.chatWho,{color}]}>{who}</Text>  {text}</Text>
 </Animated.View>;
}

export function StreamMoment({moment,name,picked,baseViewers,onPick,onContinue,label='Continue'}:{moment:Moment;name:string;picked:number|null;baseViewers:number;onPick:(i:number)=>void;onContinue:()=>void;label?:string}){
 const reduced=useReducedMotion();
 const enter=useRef(new Animated.Value(reduced?1:0)).current,flip=useRef(new Animated.Value(picked==null?0:1)).current;
 useEffect(()=>{if(reduced)return;sound('phone-notification');const a=Animated.spring(enter,{toValue:1,friction:8,tension:70,useNativeDriver:true});a.start();return()=>a.stop();},[]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(picked==null)return;if(reduced){flip.setValue(1);return;}flip.setValue(0);Animated.timing(flip,{toValue:1,duration:280,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start();},[picked]);// eslint-disable-line react-hooks/exhaustive-deps
 const o=picked!=null?moment.options[picked]:null;
 const chat=useMemo(()=>o?o.chat.map((t,i)=>{const h=seed(moment.key+i);return {who:HANDLES[h%HANDLES.length],color:HANDLE_COLORS[(h>>3)%HANDLE_COLORS.length],text:fill(t,name)};}):[],[o,moment.key,name]);
 const fx=o?chips(o,baseViewers):[];
 return <Animated.View style={[s.card,{opacity:enter,transform:[{translateY:enter.interpolate({inputRange:[0,1],outputRange:[40,0]})}]}]}>
  <View style={s.head}>
   <View style={s.live}><Text style={s.liveText}>⚔</Text></View>
   <Text style={s.kicker}>{o?'How it went':moment.kind==='controversy'?'Scandal':'A moment'}</Text>
  </View>
  {!o?<>
   {moment.post?<View style={s.post}>
    <View style={s.postHead}>
     <View style={s.postAvatar}><Text style={s.postAvatarText}>{moment.post.who[0]}</Text></View>
     <View style={{flex:1,minWidth:0}}><Text style={s.postWho} numberOfLines={1}>{moment.post.who}</Text><Text style={s.postHandle} numberOfLines={1}>{moment.post.handle}</Text></View>
     <Text style={s.postSeal}>✉</Text>
    </View>
    <Text style={s.postText}>{moment.post.text}</Text>
   </View>:null}
   <Text style={s.setup}>{moment.setup}</Text>
   <Text style={s.ask}>{moment.kind==='controversy'?'The whole Realm is talking. What do you do?':'The whole crowd is watching. What do you do?'}</Text>
   <View style={s.choices}>
    {moment.options.map((c,i)=><Pressable key={i} accessibilityRole="button" accessibilityLabel={c.label} onPressIn={()=>sound('dialogue-next')}
     onPress={()=>{tapHaptic('selection');onPick(i);}} style={({pressed})=>[s.choice,i===0?s.choiceA:s.choiceB,pressed&&{transform:[{translateY:2}],borderBottomWidth:1}]}>
     <Text style={[s.choiceText,{color:i===0?V.pinkCore:V.accentDeep}]} numberOfLines={3}>{c.label}</Text>
    </Pressable>)}
    <View pointerEvents="none" style={s.or}><Text style={s.orText}>OR</Text></View>
   </View>
  </>:<Animated.View style={{gap:10,opacity:flip,transform:[{translateY:flip.interpolate({inputRange:[0,1],outputRange:[12,0]})}]}}>
   <View style={[s.picked,picked===0?{backgroundColor:V.pink+'14',borderColor:V.pink+'55'}:{backgroundColor:V.cyan+'12',borderColor:V.cyan+'55'}]}>
    <Ionicons name="checkmark-circle" size={13} color={picked===0?V.pink:V.cyan}/>
    <Text style={[s.pickedText,{color:picked===0?V.pinkCore:V.accentDeep}]} numberOfLines={1}>{o.label}</Text>
   </View>
   {o.lines.map((t,i)=><Text key={i} style={s.line}>{fill(t,name)}</Text>)}
   <View style={s.chat}>
    {chat.length?<Text style={s.crowdHead}>FROM THE CROWD</Text>:null}
    {chat.map((c,i)=><ChatLine key={i} {...c} delay={350+i*450} skip={reduced}/>)}
   </View>
   <View style={s.chips}>
    {fx.map((c,i)=><View key={i} style={[s.chip,{backgroundColor:(c.up?V.cyan:V.pink)+'14'}]}>
     <Ionicons name={c.icon} size={12} color={c.up?V.cyan:V.pink}/>
     <Text style={[s.chipText,{color:c.up?V.accentDeep:V.pinkCore}]}>{c.text}</Text>
    </View>)}
   </View>
   <Pressable accessibilityRole="button" accessibilityLabel={label} onPressIn={()=>sound('dialogue-next')} onPress={()=>{tapHaptic('selection');onContinue();}} style={({pressed})=>[s.cta,pressed&&{transform:[{translateY:2}],borderBottomWidth:1}]}>
    <Text style={s.ctaText}>{label}</Text><Ionicons name="chevron-forward" size={16} color="#fff"/>
   </Pressable>
  </Animated.View>}
 </Animated.View>;
}

const s=StyleSheet.create({
 card:{marginHorizontal:12,marginBottom:10,padding:16,paddingTop:14,borderRadius:24,backgroundColor:V.velvet,borderWidth:1,borderColor:V.hair,
  shadowColor:'#101828',shadowOpacity:.22,shadowRadius:18,shadowOffset:{width:0,height:8},elevation:10,gap:12},
 head:{flexDirection:'row',alignItems:'center',gap:8},
 live:{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:V.moon,borderRadius:4,borderWidth:1,borderColor:'#C9A24A',paddingHorizontal:8,height:22},
 liveDot:{width:7,height:7,borderRadius:4,backgroundColor:'#fff'},
 liveText:{fontFamily:F.mono,fontSize:11,letterSpacing:1.2,color:'#E9C46A'},
 kicker:{fontFamily:F.mono,fontSize:11,letterSpacing:1.2,textTransform:'uppercase',color:V.pink},
 post:{backgroundColor:'#F4ECD8',borderRadius:6,padding:14,gap:10,borderWidth:1,borderColor:'#CDBB95',borderLeftWidth:4,borderLeftColor:'#8a2b1d'},
 postHead:{flexDirection:'row',alignItems:'center',gap:10},
 postAvatar:{width:34,height:34,borderRadius:17,backgroundColor:'#8a2b1d',borderWidth:2,borderColor:'#C9A24A',alignItems:'center',justifyContent:'center'},
 postAvatarText:{fontFamily:F.display,fontSize:15,color:'#F6E7C1'},
 postSeal:{fontSize:16,color:'#8a2b1d'},
 postWho:{fontFamily:F.caps,fontSize:14,color:V.ink},
 postHandle:{fontFamily:F.body,fontSize:11.5,fontStyle:'italic',color:V.inkSoft},
 postText:{fontFamily:F.display,fontSize:16,lineHeight:23,color:V.ink},
 setup:{fontFamily:F.semi,fontSize:16,lineHeight:23,color:V.moon},
 ask:{fontFamily:F.semi,fontSize:12.5,color:V.chrome,marginTop:-4},
 choices:{flexDirection:'row',gap:10},
 choice:{flex:1,minHeight:86,padding:12,borderRadius:16,backgroundColor:V.plush,borderWidth:1.5,borderBottomWidth:4,gap:6,justifyContent:'center'},
 choiceA:{borderColor:V.pink+'66',borderBottomColor:V.pink},
 choiceB:{borderColor:V.cyan+'66',borderBottomColor:V.cyan},
 choiceText:{fontFamily:F.heavy,fontSize:15,lineHeight:19},
 or:{position:'absolute',left:'50%',top:'50%',marginLeft:-15,marginTop:-15,width:30,height:30,borderRadius:15,backgroundColor:V.moon,alignItems:'center',justifyContent:'center',borderWidth:3,borderColor:V.velvet},
 orText:{fontFamily:F.mono,fontSize:9.5,color:'#fff',letterSpacing:.5},
 picked:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:5,borderRadius:10,borderWidth:1,paddingHorizontal:9,paddingVertical:4,maxWidth:'100%'},
 pickedText:{fontFamily:F.caps,fontSize:12.5,flexShrink:1},
 line:{fontFamily:F.body,fontSize:14.5,lineHeight:21,color:V.moon},
 chat:{backgroundColor:V.midnight,borderRadius:14,padding:10,gap:6,borderWidth:1,borderColor:V.hair},
 chatLine:{},
 crowdHead:{fontFamily:F.mono,fontSize:10,letterSpacing:1.2,color:V.mute},
 chatText:{fontFamily:F.body,fontSize:13,lineHeight:18,color:V.moon},
 chatWho:{fontFamily:F.caps,fontSize:13},
 chips:{flexDirection:'row',flexWrap:'wrap',gap:6},
 chip:{flexDirection:'row',alignItems:'center',gap:4,borderRadius:9,paddingHorizontal:8,paddingVertical:4},
 chipText:{fontFamily:F.caps,fontSize:11.5},
 cta:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:4,height:50,borderRadius:16,backgroundColor:V.cyan,borderBottomWidth:3,borderBottomColor:V.accentDeep,marginTop:2},
 ctaText:{fontFamily:F.caps,fontSize:16,color:'#fff'},
});
