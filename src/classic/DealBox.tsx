import {StyleSheet,View} from 'react-native';
import Text from '../CampaignText';
import {Avatar} from './ep1/kit';

// The deal on the table while someone talks (2.5's speech-card deal box): its tier and stat, what it is, who it's for
// when an artist wants you on their record (strategy/classic-features.js), what it pays and when it is.
export type Deal={head:string;title:string;small:string;when?:string;pay?:string;jackpot?:boolean;
 artist?:{name:string;celebId?:string|null;grade?:string;genre?:string}|null};

export function DealBox({deal}:{deal:Deal}){
 const a=deal.artist;
 return <View pointerEvents="none" style={[st.card,deal.jackpot&&st.jackpot]}>
  <View style={st.top}>
   {a?<Avatar name={a.name} celebId={a.celebId} size={46} style={st.face}/>:null}
   <View style={{flex:1}}>
    <Text numberOfLines={1} style={st.head}>{deal.head.replace(/📸/g,'👑').replace(/📣/g,'📜').replace(/✨/g,'⚔️').toUpperCase()}</Text>
    <Text style={st.title}>{deal.title}</Text>
    {a?<Text translate={false} numberOfLines={1} style={st.who}>{[a.name,a.genre,a.grade?`${a.grade}-list`:''].filter(Boolean).join(' · ')}</Text>:null}
   </View>
  </View>
  {deal.small?<Text style={st.small}>{deal.small}</Text>:null}
  {deal.pay||deal.when?<View style={st.chips}>
   {deal.pay?<View style={[st.chip,st.payChip]}><Text style={[st.chipText,{color:'#7A520A'}]}>{deal.pay}</Text></View>:null}
   {deal.when?<View style={[st.chip,st.whenChip]}><Text numberOfLines={1} style={[st.chipText,{color:'#2f4f8f'}]}>{deal.when}</Text></View>:null}
  </View>:null}
 </View>;
}

const st=StyleSheet.create({
 card:{alignSelf:'center',width:'92%',maxWidth:560,marginBottom:-6,paddingHorizontal:14,paddingVertical:12,borderRadius:18,backgroundColor:'#FBF5E6',
  borderWidth:1.5,borderColor:'#B8892E',shadowColor:'#2a1a0a',shadowOpacity:.18,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:6},
 jackpot:{borderColor:'#e2b84a',borderWidth:2},
 top:{flexDirection:'row',alignItems:'center'},
 face:{marginRight:12,borderWidth:2,borderColor:'#E6DABF'},
 head:{fontSize:10.5,fontFamily:'GLSansBold',color:'#857259',letterSpacing:1},
 title:{fontSize:16,fontFamily:'FWDisplay',color:'#24180F',marginTop:3,lineHeight:21},
 who:{fontSize:12.5,fontFamily:'GLSansSemi',color:'#6B5A45',marginTop:2},
 small:{fontSize:12,fontFamily:'GLSansBold',color:'#3F7A3A',marginTop:8},
 chips:{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:10},
 chip:{paddingHorizontal:10,paddingVertical:5,borderRadius:999,maxWidth:'100%'},
 payChip:{backgroundColor:'#F1E3BC'},
 whenChip:{backgroundColor:'#E3E6EE',flexShrink:1},
 chipText:{fontSize:12,fontWeight:'800'},
});
