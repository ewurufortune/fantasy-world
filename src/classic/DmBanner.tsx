import {useEffect} from 'react';
import {Pressable,StyleSheet,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../CampaignText';
import {tapHaptic} from '../haptics';
import {sound} from '../audio';
import {F,V} from './vice/theme';
import * as Star from '../../strategy/classic-star.js';

// Offers that came in by letter at Next Week (internally Instagram or TikTok DMs): a raven lands with a sealed letter,
// a strip of parchment at the top of the map. Tapping it opens the letter.
export type DmBannerData={app:'instagram'|'tiktok';key:number;name:string;text:string;count:number};
// Who carried it: a raven for one kind of letter, a rider for the other.
const APP_NAME={instagram:'A raven',tiktok:'A rider'};

/** The banner for this week's new DMs: the first one, and how many more came with it. */
export function dmBannerFor(calls:any[]):DmBannerData|null{
 const dms=(calls||[]).filter(c=>c.medium==='instagram'||c.medium==='tiktok');
 if(!dms.length)return null;
 const first=dms[0],who=first.caller?.name||first.who?.name||(Star as any).callerOf(first).name||'Someone';
 return {app:first.medium,key:first.key,name:who,text:first.nudge?'wrote to you again':first.medium==='tiktok'?'sent a rider with a letter':'sent you a letter by raven',count:dms.length};
}

export function DmBanner({banner,onOpen,onClose}:{banner:DmBannerData|null;onOpen:(app:'instagram'|'tiktok',key:number)=>void;onClose:()=>void}){
 const insets=useSafeAreaInsets();
 useEffect(()=>{if(!banner)return;sound('phone-notification');const t=setTimeout(onClose,6000);return()=>clearTimeout(t);},[banner?.key]);// eslint-disable-line react-hooks/exhaustive-deps
 if(!banner)return null;
 return <View pointerEvents="box-none" style={[n.wrap,{top:Math.max(8,insets.top+4)}]}>
  <Pressable accessibilityRole="button" accessibilityLabel={`${APP_NAME[banner.app]}: ${banner.name} ${banner.text}`} onPress={()=>{tapHaptic();onOpen(banner.app,banner.key);}} style={({pressed})=>[n.card,pressed&&{transform:[{scale:.98}]}]}>
   <View style={n.icon}><Text style={n.iconText}>{banner.app==='tiktok'?'🐎':'🐦‍⬛'}</Text></View>
   <View style={{flex:1}}>
    <View style={{flexDirection:'row',alignItems:'center'}}><Text style={n.app}>{APP_NAME[banner.app].toUpperCase()}</Text><Text style={n.when}>just now</Text></View>
    <Text numberOfLines={2} style={n.text}><Text translate={false} style={{fontFamily:F.caps}}>{banner.name}</Text> {banner.text}</Text>
    {banner.count>1?<Text style={n.more}>{banner.count-1} more letter{banner.count>2?'s':''} waiting for you</Text>:null}
   </View>
  </Pressable>
 </View>;
}

const n=StyleSheet.create({
 wrap:{position:'absolute',left:10,right:10,zIndex:100,alignItems:'center'},
 card:{flexDirection:'row',alignItems:'center',gap:10,width:'100%',maxWidth:520,backgroundColor:V.velvet,borderRadius:10,borderWidth:1.5,borderColor:'#C9A24A',paddingHorizontal:12,paddingVertical:11,shadowColor:'#2A2018',shadowOpacity:.25,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:10},
 icon:{width:40,height:40,borderRadius:20,backgroundColor:'#8a2b1d',borderWidth:2,borderColor:'#C9A24A',alignItems:'center',justifyContent:'center'},
 iconText:{fontSize:20},
 app:{flex:1,fontFamily:F.mono,fontSize:11,color:V.chrome,letterSpacing:1.1},
 when:{fontFamily:F.body,fontSize:12.5,color:V.mute,marginLeft:6},
 text:{fontFamily:F.body,fontSize:15,color:V.moon,lineHeight:19,marginTop:1},
 more:{fontFamily:F.body,fontSize:12,color:V.mute,marginTop:2},
});
