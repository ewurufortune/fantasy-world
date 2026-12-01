import {Image,Pressable,StyleSheet,View} from 'react-native';
import {V,F} from '../classic/vice/theme';
import Text from '../CampaignText';
import {tapHaptic} from '../haptics';
// The card a locked thing shows: what it is, what Premium adds, and one tap to the store. Never a dead tap.
export default function PremiumLock({title,body,perks,onPremium,onClose}:{title:string;body:string;perks?:string[];onPremium:()=>void;onClose:()=>void}){
 return <View style={s.sheet}>
  <View style={s.badge}><Image source={require('../../assets/ui/social/crown.png')} accessible={false} style={{width:34,height:34}}/></View>
  <Text style={s.eyebrow}>PREMIUM</Text>
  <Text accessibilityRole="header" style={s.title}>{title}</Text>
  <Text style={s.body}>{body}</Text>
  {perks?.length?<View style={s.perks}>{perks.map(p=><View key={p} style={{flexDirection:'row',gap:8}}><Text style={s.tick}>✓</Text><Text style={[s.perk,{flex:1}]}>{p}</Text></View>)}</View>:null}
  <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();onPremium();}} style={({pressed})=>[s.cta,{opacity:pressed?.8:1}]}><Text style={s.ctaText}>See Premium</Text></Pressable>
  <Pressable accessibilityRole="button" onPress={onClose} style={({pressed})=>[s.later,{opacity:pressed?.5:1}]}><Text style={s.laterText}>Not now</Text></Pressable>
 </View>;
}
const s=StyleSheet.create({
 sheet:{backgroundColor:V.velvet,borderRadius:24,padding:22,gap:10,alignItems:'center',width:'100%',maxWidth:440,alignSelf:'center',borderWidth:1,borderColor:V.hair},
 badge:{width:64,height:64,borderRadius:32,alignItems:'center',justifyContent:'center',backgroundColor:V.well},
 eyebrow:{fontFamily:F.mono,fontSize:11,letterSpacing:1.6,color:V.pink},
 title:{fontSize:22,fontFamily:F.heavy,color:V.moon,textAlign:'center'},
 body:{fontSize:15,lineHeight:21,fontFamily:F.body,color:V.chrome,textAlign:'center'},
 perks:{alignSelf:'stretch',gap:6,padding:14,borderRadius:16,backgroundColor:V.midnight},
 tick:{fontSize:15,fontFamily:F.heavy,color:V.cyan},perk:{fontSize:15,lineHeight:20,fontFamily:F.body,color:V.moon},
 cta:{alignSelf:'stretch',paddingVertical:14,borderRadius:18,backgroundColor:V.cyan,borderBottomWidth:3,borderBottomColor:V.accentDeep,alignItems:'center',marginTop:4},
 ctaText:{fontSize:17,fontFamily:F.caps,color:'#fff'},
 later:{paddingVertical:8,paddingHorizontal:20},laterText:{fontSize:15,fontFamily:F.semi,color:V.chrome},
});
