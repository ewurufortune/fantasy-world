import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {tapHaptic} from '../../haptics';
import {F,V} from './theme';

// Fantasy World's Life tab: Your Holdings. Empty for now: just the title and the store button (Fortune, December 2026).
// The purse, Stable, ships, Halls, the Market and Sigil Wares were removed; Fortune will spec what goes here and where.
export function ViceLifestyle({onStore}:{game?:any;go?:(r:any)=>void;onStore?:()=>void}){
 return <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
  <View style={s.headRow}>
   <View style={{flex:1}}>
    <Text accessibilityRole="header" style={s.title}>Your Holdings</Text>
   </View>
   {onStore?<Pressable accessibilityRole="button" accessibilityLabel="Open the store" onPress={()=>{tapHaptic();onStore();}} style={({pressed})=>[s.store,pressed&&{opacity:.7}]}>
    <Text style={s.storeText}>✦ STORE</Text>
   </Pressable>:null}
  </View>
 </ScrollView>;
}

const s=StyleSheet.create({
 scroll:{paddingHorizontal:4,paddingTop:12,paddingBottom:52,gap:20},
 headRow:{flexDirection:'row',alignItems:'flex-end',gap:10,paddingHorizontal:2},
 title:{fontFamily:F.display,fontSize:32,lineHeight:40,color:V.moon},
 store:{paddingVertical:9,paddingHorizontal:14,borderRadius:18,borderWidth:1.2,borderColor:V.amberDeep,marginBottom:6},
 storeText:{fontFamily:F.caps,fontSize:12,letterSpacing:1.4,color:V.amber},
});
