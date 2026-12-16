import {Pressable,ScrollView,View} from 'react-native';
import Text from '../CampaignText';
import {GlossyIcon,type GlossyIconName} from '../GlossyIcon';
import {tapHaptic} from '../haptics';
import * as Star from '../../strategy/classic-star.js';
import * as Fade from '../../strategy/classic-fade.js';
import {type P} from './ui';
import {s} from './parchment-ui';
import {F,V} from './vice/theme';
import {LoveSections} from './LoveScreens';
import {FocusPanel} from './CareerPaths';
import * as Paths from '../../strategy/classic-paths.js';
import {DramaSections} from './DramaScreens';
import type {Appearance} from '../character-types';

const ST:any=Star;
// The stats' marks in the Realms: a tale for Renown, a crown for Patronage, a sword for Gracefulness (no cameras).
const ICON:Record<string,string>={fame:'📜',celebrity:'👑',starQuality:'⚔️'};

// The star tier: your three stats and your circle (2.5's stats panel).
export function StarScreen({game,act,go,setToast}:P&{appearance?:Appearance;name?:string}){
 const st=ST.starStatus(game);
 return <ScrollView contentContainerStyle={s.list}>
  <View style={[s.profile,{justifyContent:'center'}]}>
   <View style={{width:74,height:74,borderRadius:37,backgroundColor:V.moon,alignItems:'center',justifyContent:'center',borderWidth:3,borderColor:'#f3cd6d'}}><Text style={{fontSize:30,fontFamily:F.display,color:'#fff4d2'}}>{st.grade}</Text></View>
   <View style={{flex:1,gap:3}}><Text style={s.heading}>{st.tierName}</Text>{(Paths as any).titleOf(game)?<Text style={{fontSize:13,fontFamily:F.heavy,letterSpacing:.4,color:'#a0722a'}}>“{(Paths as any).titleOf(game)}”</Text>:null}<Text style={s.caption}>Your tier is the average of your three levels. Renown is how far your name has travelled, Patronage is your place at the high tables, and Gracefulness is your skill and bearing.</Text></View>
  </View>
  <FocusPanel game={game} go={go} compact/>
  {(()=>{const f=(Fade as any).fadeStatus(game);if(!f.warn)return null;const names=f.stats.map((id:string)=>(Fade as any).STAT_NAMES[id]).join(', ');return <View style={[s.listCard,{flexDirection:'column',alignItems:'stretch',gap:3,backgroundColor:f.fading?'#fde8ea':'#fff4d6'}]}>
   <Text style={s.cardTitle}>{f.fading?`📉 Fading: ${f.quiet} quiet weeks`:'🤫 It went quiet last week'}</Text>
   <Text style={s.caption}>{f.fading?`${names||'Nothing'} ${f.stats.length===1?'is':'are'} losing XP every quiet week, down to one tier below your best.`:`One more quiet week and ${names||'your stats'} start${f.stats.length===1?'s':''} to slip.`} Any deed that earns Renown or Patronage stops it.</Text>
  </View>;})()}
  {(()=>{const low=!!(Fade as any).fadeStatus(game).lowProfile;return <View style={[s.listCard,{flexDirection:'column',alignItems:'stretch',gap:6}]}>
   <Text style={s.cardTitle}>{low?'🌑 Keeping to the shadows':'🌑 Mystique'}</Text>
   <Text style={s.caption}>{low?'You are keeping out of sight on purpose. Turning down a herald’s summons, a bard who wants your tale or a seat at a lord’s feast counts as a busy week, so your stats hold. A week with nothing to turn down still counts as quiet.':'Some heroes grow by being seen less. Keep to the shadows, and turning away the heralds and the bards counts as a busy week instead of a quiet one.'}</Text>
   <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();const r=act(g=>(Fade as any).setLowProfile(g,!low));if(r?.text)setToast?.(r.text);}} style={({pressed})=>({alignSelf:'flex-start',paddingHorizontal:14,paddingVertical:8,borderRadius:999,backgroundColor:low?V.velvet:V.moon,transform:[{scale:pressed?.97:1}]})}>
    <Text style={{fontFamily:F.caps,color:low?V.moon:'#fff4d2'}}>{low?'Step back into the light':'Keep to the shadows'}</Text>
   </Pressable>
  </View>;})()}
  {st.stats.map((x:any)=><View key={x.id} style={[s.listCard,{flexDirection:'column',alignItems:'stretch',gap:5}]}>
   <View style={[s.row,{justifyContent:'space-between'}]}><Text style={s.cardTitle}>{ICON[x.id]||x.icon} {x.name} · {x.word}</Text><Text style={s.statValue}>{x.boost?`${x.playGrade} · Lv ${x.playLevel}`:`${x.grade} · Lv ${x.level}`}{x.boost?<Text style={{color:'#b07a12'}}>{` ⏳${x.boostWeeks}w`}</Text>:null}</Text></View>
   <View style={s.bar}><View style={[s.barFill,{width:`${Math.round(x.progress*100)}%`}]}/></View>
   <Text style={s.caption}>{x.next?`${x.xp} / ${x.next} XP to level ${x.level+1}`:`${x.xp} XP · top level`} · {x.blurb}</Text>
   {x.boost?<Text style={[s.caption,{fontFamily:F.caps,color:'#b07a12'}]}>⏳ Playing {x.boost} level{x.boost>1?'s':''} higher for {x.boostWeeks===1?'this week':`${x.boostWeeks} weeks`}. Your own level is {x.level}; the boost doesn't add XP.</Text>:null}
  </View>)}
  <DramaSections game={game}/>
  <LoveSections game={game} act={act} setToast={setToast}/>
 </ScrollView>;
}

