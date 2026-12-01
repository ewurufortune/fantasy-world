import {Image,Pressable,StyleSheet,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import Text from './CampaignText';
import {tacticSceneArt} from './tactic-scene-art';
export type ScheduledNotice={tactic:string;title:string;message:string;status?:string;again?:string|null;colors?:[string,string]};
export default function ScheduledTacticNotice({notice,onDismiss}:{notice:ScheduledNotice;onDismiss:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={`${notice.title}. ${notice.status||'Scheduled!'} ${notice.again?notice.again+' ':''}${notice.message} Tap to dismiss.`} onPress={onDismiss} style={s.overlay}>
  <View pointerEvents="none" style={s.card}>
   <LinearGradient colors={['#fffaff','#ebddf5']} style={s.surface}>
    {tacticSceneArt[notice.tactic]?<View><Image source={tacticSceneArt[notice.tactic]} style={s.image}/>{notice.colors?<LinearGradient colors={[notice.colors[0]+'00',notice.colors[1]+'aa']} style={StyleSheet.absoluteFill}/>:null}</View>:null}
    <View style={s.copy}><View style={s.check}><Text style={s.tick}>✓</Text></View><Text style={s.status}>{notice.status||'Scheduled!'}</Text><Text style={s.title}>{notice.title}</Text>{notice.again?<Text style={s.again}>{notice.again}</Text>:null}<Text style={s.message}>{notice.message}</Text><Text style={s.hint}>Tap anywhere to dismiss</Text></View>
   </LinearGradient>
  </View>
 </Pressable>;
}
const s=StyleSheet.create({again:{fontSize:13,fontWeight:'800',color:'#8a3fa6',textAlign:'center'},overlay:{flex:1,backgroundColor:'rgba(30,16,40,.48)',justifyContent:'center',alignItems:'center',padding:24},card:{width:'100%',maxWidth:360,borderRadius:25,overflow:'hidden',borderWidth:1.5,borderColor:'#f8edff',shadowColor:'#22112e',shadowOffset:{width:0,height:8},shadowOpacity:.25,shadowRadius:20,elevation:8},surface:{borderRadius:24},image:{width:'100%',height:145,resizeMode:'cover'},copy:{padding:22,paddingTop:0,alignItems:'center',gap:8},check:{marginTop:-22,width:46,height:46,borderRadius:23,backgroundColor:'#e1f0e5',borderWidth:3,borderColor:'#fff7ff',alignItems:'center',justifyContent:'center'},tick:{fontSize:25,color:'#477858',fontWeight:'900'},status:{fontSize:23,fontWeight:'900',color:'#634276'},title:{fontSize:14,fontWeight:'800',color:'#81688e'},message:{fontSize:16,lineHeight:24,color:'#594563',textAlign:'center',marginTop:3},hint:{fontSize:11,color:'#927e9b',marginTop:12}});
