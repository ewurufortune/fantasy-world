import TapToContinue from './TapToContinue';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import Text from './CampaignText';
import CampaignPortrait,{CampaignPortraitProvider} from './CampaignPortrait';
import {sound} from './audio';
import {StatusBar} from 'expo-status-bar';
import {SocialActions} from './SocialChrome';
const backgrounds={cafe:require('../assets/scene/locations/cafe/layer-4.webp'),rooftop:require('../assets/scene/locations/rooftop/layer-4.webp'),stage:require('../assets/scene/career/open-mic/preview.webp')};
function Avatar({post}:{post:any}){return <View style={s.avatar}>{post.author?<CampaignPortrait character={{...post.author,id:post.author.id==='player'?'ivan':post.author.id}} style={{width:38,height:38}}/>:<Text style={s.initial}>{post.name?.slice(0,1)}</Text>}</View>;}
function Photo({photo}:{photo:any}){return <View accessible accessibilityLabel={`Photo of ${photo.people.map((p:any)=>p.name).join(' and ')} at ${photo.location||'the café'}`} style={s.photo}>
 <Image source={backgrounds[photo.location as keyof typeof backgrounds]||backgrounds.cafe} style={StyleSheet.absoluteFill} resizeMode="cover"/>
 <LinearGradient colors={['transparent','#32214377']} style={StyleSheet.absoluteFill}/>
 <View style={s.photoPeople}>{photo.people.map((c:any)=><CampaignPortrait key={c.id} character={{...c,id:c.id==='player'?'ivan':c.id}} style={{height:'100%',flex:1}}/>)}</View>
 {photo.label?<View style={s.photoLabel}><Text style={s.photoLabelText}>{photo.label}</Text></View>:null}
 </View>;}
export default function StorySocialScreen({social,appearance,context,busy,label,onContinue,onBack}:{social:any;appearance:any;context:string;busy:boolean;label:string;onContinue:()=>void;onBack:()=>void}){
 const instagram=social.platform==='instagram',messages=social.platform==='messages';
 return <CampaignPortraitProvider appearance={appearance}><TapToContinue sceneKey={social.id} disabled={busy} onContinue={()=>{sound('dialogue-next');onContinue();}} style={s.screen}><SafeAreaView style={{flex:1}}>
  <View style={s.page}>
   <StatusBar hidden/>
   <ScrollView key={social.id} style={{flex:1}} contentContainerStyle={{paddingBottom:22}}>
    <View style={s.context}><Text style={s.contextText}>{social.context||context.replace(/\*\*/g,'')}</Text></View>
    {social.posts.map((post:any,i:number)=><View key={i} style={[s.post,messages&&s.messageThread]}>
     <View style={s.author}><Avatar post={post}/><View style={{flex:1}}><Text style={s.name}>{post.name}</Text><Text style={s.meta}>{messages?(post.time||'Today'):`${post.handle} · ${post.time||'Just now'}`}</Text></View><Text style={s.dots}>•••</Text></View>
     {!instagram&&<Text style={[s.tweet,messages&&s.messageBubble]}>{post.text}</Text>}
     {post.photo&&<Photo photo={post.photo}/>}
     {!social.draft&&!messages&&<SocialActions twitter={!instagram} likes={post.likes||0} replies={post.replies||post.comments.length} reposts={post.reposts||0}/>}
     {instagram&&<Text style={s.caption}><Text style={s.name}>{post.name} </Text>{post.text}</Text>}
     {post.comments.map((c:any,j:number)=><View key={j} style={[s.comment,messages&&s.messageReply]}><Text translate={false} style={s.commentName}>{c.name}</Text><Text style={s.commentText}>{c.text}</Text></View>)}
     {social.draft&&<Text style={s.draft}>Not posted</Text>}
    </View>)}
   </ScrollView>

  </View>
 </SafeAreaView></TapToContinue></CampaignPortraitProvider>;
}
const s=StyleSheet.create({messageThread:{padding:12,margin:12,borderWidth:1,borderColor:'#343b45',borderRadius:20,backgroundColor:'#131920'},messageBubble:{marginHorizontal:10,padding:14,borderRadius:18,backgroundColor:'#262d38',fontSize:16,lineHeight:23},messageReply:{borderTopWidth:0,marginTop:10,marginLeft:34,marginRight:10,padding:12,borderRadius:16,backgroundColor:'#0b1014'},commentIcon:{width:18,height:15,borderWidth:1.5,borderColor:'#627181',borderRadius:5,marginBottom:3},commentTail:{position:'absolute',left:2,bottom:-4,width:5,height:5,borderLeftWidth:1.5,borderBottomWidth:1.5,borderColor:'#627181',backgroundColor:'#0b1014',transform:[{skewY:'-30deg'}]},symbol:{fontSize:24,color:'#627181'},screen:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#0b1014',zIndex:60},page:{flex:1,width:'100%',alignSelf:'center',backgroundColor:'#0b1014'},header:{flexDirection:'row',alignItems:'center',minHeight:58,borderBottomWidth:1,borderColor:'#2a3035',paddingHorizontal:14,gap:12},back:{width:36,height:44,justifyContent:'center'},brand:{flex:1,fontSize:25,fontWeight:'900',color:'#191724'},mode:{fontSize:10,fontWeight:'800',color:'#916185',letterSpacing:1},context:{backgroundColor:'#171d23',padding:14},contextText:{fontSize:12,lineHeight:18,color:'#b9bfc6'},post:{borderBottomWidth:1,borderColor:'#2a3035',paddingBottom:14},author:{flexDirection:'row',alignItems:'center',gap:10,padding:14},avatar:{width:40,height:40,borderRadius:20,overflow:'hidden',backgroundColor:'#e8dbf4',alignItems:'center',justifyContent:'center'},initial:{fontSize:18,fontWeight:'800',color:'#6e487f'},name:{fontSize:16,fontWeight:'700',color:'#f4f5f7'},meta:{fontSize:13,color:'#92999f'},dots:{color:'#92999f'},tweet:{fontSize:21,lineHeight:29,paddingHorizontal:16,paddingBottom:14,color:'#f4f5f7'},photo:{width:'100%',aspectRatio:4/5,overflow:'hidden',backgroundColor:'#ccb5c4'},photoPeople:{position:'absolute',bottom:-15,left:20,right:20,height:'94%',flexDirection:'row',alignItems:'flex-end'},photoLabel:{position:'absolute',left:12,bottom:12,right:12,padding:8,borderRadius:6,backgroundColor:'#20192bcd'},photoLabelText:{fontSize:16,fontWeight:'800',color:'#fff'},reactions:{flexDirection:'row',gap:28,padding:14},reaction:{flexDirection:'row',alignItems:'center',gap:6},caption:{paddingHorizontal:16,paddingVertical:10,color:'#f4f5f7',fontSize:16,lineHeight:23},comment:{paddingHorizontal:16,paddingVertical:8,borderTopWidth:1,borderColor:'#2a3035',gap:3},commentName:{fontSize:12,fontWeight:'800',color:'#f4f5f7'},commentText:{fontSize:14,lineHeight:20,color:'#dce0e4'},draft:{fontSize:12,color:'#936284',paddingHorizontal:16},footer:{borderTopWidth:1,borderColor:'#2a3035',padding:12},continue:{backgroundColor:'#765186',minHeight:46,borderRadius:24,alignItems:'center',justifyContent:'center'},continueText:{fontSize:15,fontWeight:'800',color:'#0b1014'}});
