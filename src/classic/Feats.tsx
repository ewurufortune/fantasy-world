import {Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Text from '../CampaignText';
import {tapHaptic} from '../haptics';
import {PlaceArt} from './PlaceArt';
import type {P} from './ui';
import {F,V} from './vice/theme';

// The Feats tab (Fortune, December 2026): the three big things you plan weeks ahead, each a painted card that opens its
// own step-by-step planner. A tournament, a pilgrimage and a grand feast, on Essential Popstar 2's release engine.
export const FEAT_CARDS=[
 {id:'tourney',kicker:'Enter a Tournament',name:'The Maidenday Tourney',line:'The lists outside the Mud Gate of King’s Landing',room:'fw-kingslanding',focus:.5},
 {id:'pilgrimage',kicker:'Go on a Pilgrimage',name:'The Road of Shrines',line:'From the heart tree of Winterfell to the Stone Table',room:'fw-minastirith',focus:.5},
 {id:'feast',kicker:'Host a Grand Feast',name:'Your Grand Feast',line:'Your hall, your table, your guest list',room:'fw-winterfell',focus:.3},
] as const;

export function FeatsHub({onOpen}:Partial<P>&{onOpen?:(id:string)=>void}){
 const {width}=useWindowDimensions(),w=Math.min(width,560)-28,h=Math.round(w*.52);
 return <ScrollView contentContainerStyle={st.page} showsVerticalScrollIndicator={false}>
  <Text accessibilityRole="header" style={st.title}>Feats</Text>
  {FEAT_CARDS.map(c=><FeatCard key={c.id} card={c} width={w} height={h} onPress={onOpen?()=>onOpen(c.id):undefined}/>)}
 </ScrollView>;
}

function FeatCard({card,width,height,onPress}:{card:typeof FEAT_CARDS[number];width:number;height:number;onPress?:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled:!onPress}} accessibilityLabel={`${card.kicker}. ${card.name}. ${card.line}`}
  disabled={!onPress} onPress={()=>{tapHaptic();onPress?.();}} style={({pressed})=>[st.card,{width,height,transform:[{scale:pressed?.985:1}]}]}>
  <PlaceArt room={card.room} width={width} height={height} focus={card.focus}/>
  <LinearGradient colors={['transparent','rgba(20,12,6,.35)','rgba(20,12,6,.88)']} locations={[0,.45,1]} style={StyleSheet.absoluteFill}/>
  <View style={st.cardText}>
   <Text style={st.kicker}>{card.kicker.toUpperCase()}</Text>
   <Text style={st.name} numberOfLines={1} adjustsFontSizeToFit>{card.name}</Text>
   <Text style={st.line} numberOfLines={1}>{card.line}</Text>
  </View>
 </Pressable>;
}

const st=StyleSheet.create({
 page:{paddingHorizontal:14,paddingTop:12,paddingBottom:96,gap:14,alignItems:'center'},
 title:{alignSelf:'flex-start',fontFamily:F.display,fontSize:32,lineHeight:40,color:V.moon},
 card:{borderRadius:18,overflow:'hidden',borderWidth:2,borderColor:'#9c7d52',backgroundColor:'#2a1d12',shadowColor:'#3a2614',shadowOpacity:.28,shadowRadius:10,shadowOffset:{width:0,height:5},elevation:5},
 cardText:{position:'absolute',left:16,right:16,bottom:14,gap:2},
 kicker:{fontFamily:F.caps,fontSize:11,letterSpacing:1.6,color:'#F2D27A'},
 name:{fontFamily:F.display,fontSize:24,lineHeight:30,color:V.onArt},
 line:{fontFamily:F.body,fontSize:14,color:V.onArtSoft},
});
