import {StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {F,V} from '../vice/theme';
import {Avatar,celebFace} from './kit';

// Shared pieces for Letters (MailApp) and Ravens (MessagesApp): a wax seal with the sender's initial, and the
// parchment colours both sheets are drawn in.

export const PAPER={
 sheet:V.midnight,leaf:V.velvet,leafEdge:V.paperEdge,ink:V.ink,faded:V.inkSoft,rule:'rgba(60,38,16,.18)',
 wax:'#8E1F17',waxDeep:'#5C110B',waxHi:'#B8392C',lapis:V.cyan,gold:V.amber,
};

const initial=(name:string)=>{const w=String(name||'?').replace(/^(The|Your|Aunt|Uncle|Lord|Lady|Ser|Mrs?\.|Master|Mistress)\s+/i,'').trim();return (w[0]||'?').toUpperCase();};

/** A wax seal stamped with the sender's initial. Broken (paler, cracked) once the letter is read. */
export function WaxSeal({name,size=44,broken=false,tint}:{name:string;size?:number;broken?:boolean;tint?:[string,string]}){
 const colors:[string,string]=tint||[PAPER.waxHi,PAPER.waxDeep];
 return <View accessible accessibilityLabel={name} style={{width:size,height:size,alignItems:'center',justifyContent:'center',opacity:broken?.62:1}}>
  <LinearGradient colors={colors} start={{x:.2,y:0}} end={{x:.8,y:1}} style={{width:size,height:size,borderRadius:size/2,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'rgba(0,0,0,.18)'}}>
   <View style={{position:'absolute',top:size*.12,left:size*.12,right:size*.12,bottom:size*.12,borderRadius:size,borderWidth:1.2,borderColor:'rgba(255,230,200,.35)'}}/>
   <Text translate={false} style={{fontFamily:F.display,fontSize:size*.42,lineHeight:size*.5,color:'#F6E3C4',textShadowColor:'rgba(0,0,0,.35)',textShadowRadius:2,textShadowOffset:{width:0,height:1}}}>{initial(name)}</Text>
   {broken?<View style={{position:'absolute',width:2,height:size*.9,backgroundColor:'rgba(40,10,6,.55)',transform:[{rotate:'28deg'}]}}/>:null}
  </LinearGradient>
 </View>;
}

/** A known face (a franchise character with a portrait) inside a gold ring, or the wax seal for anyone else. */
export function SenderMark({name,celebId,size=44,broken}:{name:string;celebId?:string|null;size?:number;broken?:boolean}){
 if(celebFace(name,celebId))return <View style={{width:size,height:size,borderRadius:size/2,borderWidth:2,borderColor:'#C9A14A',overflow:'hidden'}}><Avatar name={name} celebId={celebId} size={size-4}/></View>;
 return <WaxSeal name={name} size={size} broken={broken}/>;
}

export const parchment=StyleSheet.create({
 overlay:{flex:1,backgroundColor:'rgba(20,12,6,.55)',justifyContent:'flex-end'},
 sheet:{flex:1,backgroundColor:PAPER.sheet,borderTopLeftRadius:18,borderTopRightRadius:18,overflow:'hidden',borderTopWidth:2,borderLeftWidth:1,borderRightWidth:1,borderColor:'#C9A14A'},
 grabber:{alignSelf:'center',width:40,height:5,borderRadius:3,backgroundColor:V.dim,marginTop:7,marginBottom:2},
 close:{width:32,height:32,borderRadius:16,backgroundColor:V.velvet,borderWidth:1,borderColor:V.paperEdge,borderBottomWidth:2.5,borderBottomColor:V.lip,alignItems:'center',justifyContent:'center'},
 kicker:{fontFamily:F.caps,fontSize:11,letterSpacing:2,color:V.chrome,textTransform:'uppercase'},
 title:{fontFamily:F.display,fontSize:32,lineHeight:40,color:V.moon},
 link:{fontFamily:F.caps,fontSize:14,letterSpacing:.6,color:V.cyan},
});
