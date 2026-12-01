import {Image,ScrollView,StyleSheet,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import Text from './CampaignText';
import CampaignPortrait,{usePlayerSnapshot} from './CampaignPortrait';
import MusicCover from './MusicCover';
import {SocialContinue,SocialHeader,SocialIcon,socialColors as C} from './SocialChrome';
import {sound} from './audio';
import {tapHaptic} from './haptics';
const compact=(n:number)=>n>=1000?`${(n/1000).toFixed(n>=10000?0:1)}K`:String(n);
// A scrollable timeline; only the explicit button advances so reading never skips the feed.
export default function CampaignSocialFeed({social,onContinue,onBack}:{social:any;onContinue:()=>void;onBack:()=>void}){
 const snapshot=usePlayerSnapshot();
 const avatar=(post:any,size:number)=><View style={[s.avatar,{width:size,height:size,borderRadius:size/2}]}>{post.author?<CampaignPortrait character={post.author} style={{width:size,height:size}}/>:<Text translate={false} style={{fontWeight:'900',color:'#fff',fontSize:size*.42}}>{post.name.slice(0,1)}</Text>}</View>;
 return <View style={s.screen}><StatusBar style="light"/><SafeAreaView style={{flex:1}}>
  <SocialHeader title="Home" onBack={onBack}/>
  <View style={s.tabs}><View style={s.tab}><Text style={s.tabOn}>For you</Text><View style={s.underline}/></View><View style={s.tab}><Text style={s.tabOff}>Following</Text></View></View>
  <ScrollView key={social.id} contentContainerStyle={{paddingBottom:12}}>
   {social.posts.map((post:any)=><View key={post.key} style={s.post}>
    <View style={s.row}>{avatar(post,46)}<View style={{flex:1,gap:4}}>
     <View style={s.meta}><Text translate={false} numberOfLines={1} style={s.name}>{post.name}</Text><Text translate={false} numberOfLines={1} style={s.handle}>{post.handle}</Text><Text style={s.handle}>· Day {post.sourceDay??social.day}</Text></View>
     <Text style={s.text}>{post.text}</Text>
     {post.media?.type==='fanart'&&post.record?<View style={s.fanart}><View style={s.canvas}><View style={{transform:[{rotate:'-3deg'}]}}><MusicCover item={post.record} size={150}/></View><View pointerEvents="none" style={s.pencil}/></View><Text style={s.signature}>— by {post.name}</Text></View>
     :post.media?.type==='meme'?<View style={s.meme}>{snapshot?<Image source={{uri:snapshot}} resizeMode="contain" style={StyleSheet.absoluteFill}/>:null}<Text translate={false} style={[s.memeText,{top:8}]}>{post.media.top}</Text><Text translate={false} style={[s.memeText,{bottom:8}]}>{post.media.bottom}</Text></View>
     :post.record?<View style={s.card}><MusicCover item={post.record} size={64}/><View style={{flex:1,gap:3}}><Text numberOfLines={1} style={s.cardTitle}>{post.record.name}</Text><Text translate={false} numberOfLines={1} style={s.handle}>{social.player?.name}</Text></View>{Number.isFinite(post.score)?<View style={s.score}><Text style={s.scoreText}>{post.score.toFixed(1)}</Text><Text style={s.scoreLabel}>/ 10</Text></View>:null}</View>:null}
     {post.views!=null?<Text style={[s.count,{marginTop:8}]}>{compact(post.views)} Views</Text>:null}<View style={s.actions}>{([['comment',post.replies],['repost',post.reposts],['heart',post.likes]] as const).map(([icon,value])=><View key={icon} style={s.action}><SocialIcon name={icon} size={18} color={C.muted}/><Text style={s.count}>{compact(value)}</Text></View>)}<SocialIcon name="share" size={18} color={C.muted}/></View>
    </View></View>
    {post.reply?<View style={[s.row,s.reply]}><View style={s.thread}/><View style={s.initial}><Text translate={false} style={{color:'#fff',fontWeight:'800'}}>{post.reply.name[0]}</Text></View><View style={{flex:1,gap:3}}><Text translate={false} style={s.name}>{post.reply.name} <Text translate={false} style={s.handle}>@{post.reply.name.toLowerCase()}</Text></Text><Text style={s.replyText}>{post.reply.text}</Text></View></View>:null}
   </View>)}
  </ScrollView>
  <SocialContinue label="Keep going" onPress={()=>{sound('ui-click');tapHaptic();onContinue();}}/>
 </SafeAreaView></View>;
}
const s=StyleSheet.create({fanart:{marginTop:6,padding:12,borderRadius:14,backgroundColor:'#f6f1e7',alignItems:'center',gap:8},canvas:{padding:12,backgroundColor:'#fffdf8',borderWidth:2,borderColor:'#d8cdb8',borderStyle:'dashed'},pencil:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:'#f6e7c855'},signature:{fontSize:13,fontStyle:'italic',color:'#6a5a44'},meme:{marginTop:6,height:260,borderRadius:14,overflow:'hidden',backgroundColor:'#2b2f36'},memeText:{position:'absolute',left:10,right:10,textAlign:'center',fontSize:22,lineHeight:26,fontWeight:'900',color:'#fff',textShadowColor:'#000',textShadowRadius:4,textShadowOffset:{width:2,height:2}},screen:{flex:1,backgroundColor:C.bg},tabs:{flexDirection:'row',borderBottomWidth:StyleSheet.hairlineWidth,borderColor:C.line},tab:{flex:1,alignItems:'center',paddingTop:12},tabOn:{fontSize:15,fontWeight:'800',color:C.text,paddingBottom:10},tabOff:{fontSize:15,fontWeight:'600',color:C.muted,paddingBottom:10},underline:{width:56,height:4,borderRadius:2,backgroundColor:'#1d9bf0'},post:{borderBottomWidth:StyleSheet.hairlineWidth,borderColor:C.line,paddingHorizontal:14,paddingVertical:12,gap:10},row:{flexDirection:'row',gap:11},avatar:{overflow:'hidden',backgroundColor:'#393345',alignItems:'center',justifyContent:'center'},meta:{flexDirection:'row',alignItems:'center',gap:5,flexWrap:'nowrap'},name:{fontSize:15,fontWeight:'800',color:C.text,flexShrink:1},handle:{fontSize:14,color:C.muted,flexShrink:1},text:{fontSize:16,lineHeight:22,color:C.text},card:{flexDirection:'row',alignItems:'center',gap:11,padding:9,marginTop:4,borderRadius:14,borderWidth:StyleSheet.hairlineWidth,borderColor:'#3a4147'},cardTitle:{fontSize:15,fontWeight:'800',color:C.text},score:{alignItems:'center',paddingHorizontal:10,paddingVertical:6,borderRadius:10,backgroundColor:'#f4f5f7'},scoreText:{fontSize:20,fontWeight:'900',color:'#131313'},scoreLabel:{fontSize:10,color:'#555'},actions:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingTop:8,paddingRight:16},action:{flexDirection:'row',alignItems:'center',gap:5},count:{fontSize:13,color:C.muted},reply:{paddingLeft:22},thread:{position:'absolute',left:22,top:-10,height:16,width:2,backgroundColor:C.line},initial:{width:34,height:34,borderRadius:17,backgroundColor:'#463b51',alignItems:'center',justifyContent:'center'},replyText:{fontSize:15,lineHeight:21,color:'#e0e3e5'}});
