import {View} from 'react-native';
import Text from './CampaignText';
import {supportBalance} from '../strategy/play-mode.js';
export default function SupportBalance({entity}:{entity:any}){
 const value=supportBalance(entity);
 return <View accessibilityLabel={`Support: ${Math.round(value)} out of 100 toward you`} style={{flex:1,gap:10,paddingVertical:8}}><View style={{flexDirection:'row',justifyContent:'space-between',gap:12}}><Text style={{color:'#9b3653',fontWeight:'800',fontSize:13}}>The Establishment</Text><Text style={{color:'#32684e',fontWeight:'800',fontSize:13}}>You</Text></View><View style={{height:14,borderRadius:7,backgroundColor:'#c5697b',overflow:'visible'}}><View style={{position:'absolute',right:0,width:'50%',height:14,borderTopRightRadius:7,borderBottomRightRadius:7,backgroundColor:'#5c9979'}}/><View style={{position:'absolute',left:`${Math.max(2,Math.min(98,value))}%`,marginLeft:-5,top:-4,width:10,height:22,borderRadius:5,backgroundColor:'#fff',borderWidth:2,borderColor:'#543261'}}/></View><Text style={{textAlign:'center',fontSize:14,fontWeight:'800',color:'#543261'}}>{Math.round(value)} / 100</Text></View>;
}
