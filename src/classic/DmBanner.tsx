import {useEffect} from 'react';
import {Image,Pressable,StyleSheet,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../CampaignText';
import {tapHaptic} from '../haptics';
import {sound} from '../audio';
import {IMG} from './ep1/kit';
import * as Star from '../../strategy/classic-star.js';

// The phone notification for offers that came in as an Instagram or TikTok DM at Next Week, shaped like the Messages
// banner. Tapping it opens that DM thread in the app.
export type DmBannerData={app:'instagram'|'tiktok';key:number;name:string;text:string;count:number};
const APP_NAME={instagram:'Instagram',tiktok:'TikTok'};

/** The banner for this week's new DMs: the first one, and how many more came with it. */
export function dmBannerFor(calls:any[]):DmBannerData|null{
 const dms=(calls||[]).filter(c=>c.medium==='instagram'||c.medium==='tiktok');
 if(!dms.length)return null;
 const first=dms[0],who=first.caller?.name||first.who?.name||(Star as any).callerOf(first).name||'Someone';
 return {app:first.medium,key:first.key,name:who,text:first.nudge?'sent you a message':first.medium==='tiktok'?'sent you a message 💬':'sent you a message request',count:dms.length};
}

export function DmBanner({banner,onOpen,onClose}:{banner:DmBannerData|null;onOpen:(app:'instagram'|'tiktok',key:number)=>void;onClose:()=>void}){
 const insets=useSafeAreaInsets();
 useEffect(()=>{if(!banner)return;sound('phone-notification');const t=setTimeout(onClose,6000);return()=>clearTimeout(t);},[banner?.key]);// eslint-disable-line react-hooks/exhaustive-deps
 if(!banner)return null;
 return <View pointerEvents="box-none" style={[n.wrap,{top:Math.max(8,insets.top+4)}]}>
  <Pressable accessibilityRole="button" accessibilityLabel={`${APP_NAME[banner.app]}: ${banner.name} ${banner.text}`} onPress={()=>{tapHaptic();onOpen(banner.app,banner.key);}} style={({pressed})=>[n.card,pressed&&{transform:[{scale:.98}]}]}>
   <Image source={IMG.apps[banner.app]} style={n.icon}/>
   <View style={{flex:1}}>
    <View style={{flexDirection:'row',alignItems:'center'}}><Text style={n.app}>{APP_NAME[banner.app].toUpperCase()}</Text><Text style={n.when}>now</Text></View>
    <Text numberOfLines={2} style={n.text}><Text translate={false} style={{fontWeight:'700'}}>{banner.name}</Text> {banner.text}</Text>
    {banner.count>1?<Text style={n.more}>{banner.count-1} more message{banner.count>2?'s':''} in your DMs</Text>:null}
   </View>
  </Pressable>
 </View>;
}

const n=StyleSheet.create({
 wrap:{position:'absolute',left:10,right:10,zIndex:100,alignItems:'center'},
 card:{flexDirection:'row',alignItems:'center',gap:10,width:'100%',maxWidth:520,backgroundColor:'rgba(245,245,247,.97)',borderRadius:20,paddingHorizontal:12,paddingVertical:11,shadowColor:'#000',shadowOpacity:.18,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:10},
 icon:{width:38,height:38,borderRadius:9},
 app:{flex:1,fontSize:12,fontWeight:'600',color:'#8E8E93',letterSpacing:.4},
 when:{fontSize:13,color:'#8E8E93',marginLeft:6},
 text:{fontSize:15,color:'#1C1C1E',lineHeight:19,marginTop:1},
 more:{fontSize:12,color:'#8E8E93',marginTop:2},
});
