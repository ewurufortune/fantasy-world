import TapToContinue from './TapToContinue';
import {Image,ScrollView,StyleSheet,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {LinearGradient} from './RoundedLinearGradient';
import {StatusBar} from 'expo-status-bar';
import Text from './CampaignText';
import CampaignPortrait from './CampaignPortrait';
import MusicCover from './MusicCover';
import {SocialActions,SocialIcon,socialColors as C} from './SocialChrome';
import {sound} from './audio';
import {tapHaptic} from './haptics';
import CampaignSocialFeed from './CampaignSocialFeed';
const backgrounds=[require('../assets/ui/social/0.webp'),require('../assets/ui/social/1.webp'),require('../assets/ui/social/2.webp'),require('../assets/ui/social/3.webp'),require('../assets/ui/social/4.webp'),require('../assets/ui/social/5.webp')];
export default function CampaignSocialScreen({social:p,onContinue,onBack}:{social:any;onContinue:()=>void;onBack:()=>void}){
 if(p.feed)return <CampaignSocialFeed social={p} onContinue={onContinue} onBack={onBack}/>;
 const vertical=['story','tiktok'].includes(p.platform),review=p.platform==='review',twitter=p.platform==='twitter';
 const theme=Math.abs(p.theme||0)%backgrounds.length;
 const avatar=(size=42)=><View style={{width:size,height:size,borderRadius:size/2,overflow:'hidden',backgroundColor:'#393345',alignItems:'center',justifyContent:'center'}}>{p.author?<CampaignPortrait character={p.author} style={{width:size,height:size}}/>:<Text style={{fontWeight:'900',color:'#fff'}}>{p.name.slice(0,1)}</Text>}</View>;
 const author=<View style={s.author}>{avatar()}<View style={{flex:1,gap:3}}><Text translate={false} numberOfLines={1} style={s.name}>{p.name}</Text><Text style={s.meta}>{vertical?`Day ${p.day}`:twitter?p.handle:p.record?`♪ ${p.record.name}`:`Day ${p.day}`}</Text></View></View>;
 const visual=<View style={[s.visual,vertical&&s.verticalVisual,twitter&&{aspectRatio:1.5}]}>
  <Image source={backgrounds[theme]} style={StyleSheet.absoluteFill} resizeMode="cover"/>
  <LinearGradient colors={['#08081322','transparent','#080813bd']} style={StyleSheet.absoluteFill}/>
  {(p.author||!p.record)&&<View style={{position:'absolute',bottom:0,left:vertical?'-15%':p.layout===1?'0%':'-8%',width:vertical?'140%':'115%',aspectRatio:1}}><CampaignPortrait character={p.author||p.player} style={{width:'100%',height:'100%'}}/></View>}
  {p.record?<View style={[s.cover,vertical&&{bottom:'36%'}]}><MusicCover item={p.record} size={vertical?138:145}/></View>:null}
  {Number.isFinite(p.score)?<View style={s.score}><Text style={{fontSize:29,fontWeight:'900',color:'#131313'}}>{p.score.toFixed(1)} / 10</Text><Text style={{fontSize:11,color:'#555'}}>REVIEW</Text></View>:null}
  {vertical?<><View style={s.storyTop}><View style={s.progress}>{[0,1,2].map(i=><View key={i} style={[s.segment,{backgroundColor:i<=p.layout?'#f7f7f7':'#ffffff55'}]}/>)}</View>{author}</View><ScrollView style={s.overlay} contentContainerStyle={{padding:16}}><Text style={s.overlayText}>{p.text}</Text>{p.platform==='tiktok'?<Text style={s.music}>♪ {p.record?.name||'Original post'} · {p.name}</Text>:null}</ScrollView></>:null}
 </View>;
 const advance=()=>{sound('ui-click');tapHaptic();onContinue();};
 return <TapToContinue sceneKey={p.id} onContinue={advance} style={s.screen}><StatusBar hidden/><SafeAreaView style={s.page}>
  {vertical?<><View style={{flex:1,minHeight:180}}>{visual}</View></>:<><ScrollView key={p.id} contentContainerStyle={{paddingBottom:16}}>
   {author}{twitter?<Text style={s.tweet}>{p.text}</Text>:null}
   {(!twitter||p.record)?visual:null}
   {!twitter&&!review?<SocialActions/>:null}
   {!twitter?<Text style={[s.caption,review&&{fontFamily:'Georgia',fontSize:21,lineHeight:29}]}>{!review?<Text translate={false} style={{fontWeight:'800'}}>{p.name} </Text>:null}{p.text}</Text>:null}
   <Text style={s.date}>Day {p.day}</Text>
   {twitter?<SocialActions twitter/>:null}
   {(p.comments||[]).map((c:any,i:number)=><View key={i} style={s.comment}><View style={s.initial}><Text style={{color:'#fff',fontWeight:'800',fontSize:17}}>{c.name[0]}</Text></View><View style={{flex:1,gap:5}}><Text translate={false} style={s.name}>{c.name}</Text><Text style={s.commentText}>{c.text}</Text>{twitter?<View style={s.replyActions}><SocialIcon name="comment" size={17} color={C.muted}/><SocialIcon name="repost" size={17} color={C.muted}/><SocialIcon name="heart" size={17} color={C.muted}/></View>:null}</View></View>)}
  </ScrollView></>}
 </SafeAreaView></TapToContinue>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:C.bg},page:{flex:1,width:'100%',alignSelf:'center'},author:{flexDirection:'row',gap:11,paddingHorizontal:14,paddingVertical:16,alignItems:'center'},hit:{width:44,height:44,alignItems:'center',justifyContent:'center'},name:{fontSize:16,fontWeight:'700',color:C.text},meta:{fontSize:13,color:C.muted},visual:{width:'100%',aspectRatio:4/5,overflow:'hidden',backgroundColor:'#24212a'},verticalVisual:{flex:1,aspectRatio:undefined,borderRadius:0},cover:{position:'absolute',right:18,bottom:28,shadowColor:'#000',shadowOpacity:.5,shadowRadius:12},score:{position:'absolute',top:20,right:20,padding:12,borderRadius:8,backgroundColor:'#fff'},storyTop:{position:'absolute',top:0,left:0,right:0,backgroundColor:'#00000035'},progress:{flexDirection:'row',gap:4,paddingHorizontal:9,paddingTop:9},segment:{height:3,flex:1,borderRadius:2},overlay:{position:'absolute',left:18,right:18,bottom:24,maxHeight:'43%',backgroundColor:'#111111b8',borderRadius:8,transform:[{rotate:'-1deg'}]},overlayText:{color:'#fff',fontSize:22,lineHeight:29,fontWeight:'800',textAlign:'center'},music:{color:'#eee',fontSize:13,marginTop:12},tweet:{fontSize:22,lineHeight:31,padding:16,paddingTop:8,color:C.text},caption:{fontSize:16,lineHeight:23,paddingHorizontal:14,paddingBottom:14,paddingTop:5,color:C.text},date:{fontSize:13,color:C.muted,paddingHorizontal:14,paddingBottom:16,paddingTop:10},comment:{flexDirection:'row',gap:11,borderTopWidth:StyleSheet.hairlineWidth,borderColor:C.line,padding:15},commentText:{fontSize:16,lineHeight:23,color:'#e0e3e5'},initial:{width:38,height:38,borderRadius:19,backgroundColor:'#463b51',alignItems:'center',justifyContent:'center'},replyActions:{flexDirection:'row',justifyContent:'space-between',paddingTop:10,paddingRight:24}});
