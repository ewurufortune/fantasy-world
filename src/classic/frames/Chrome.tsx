import {useEffect,useRef,useState} from 'react';
import {Animated,Easing,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {Ionicons,MaterialIcons} from '@expo/vector-icons';
import {SocialIcon} from '../../SocialChrome';

// The look of each frame around the picture: a TikTok, an Instagram story, an Instagram post and an X post.
// They take the picture (a Stage) as children and show the counters, the caption and the comments.

export const compact=(n:number)=>n>=1e9?`${+(n/1e9).toFixed(1)}B`:n>=1e6?`${+(n/1e6).toFixed(1)}M`:n>=1e4?`${Math.round(n/1e3)}K`:n>=1e3?`${+(n/1e3).toFixed(1)}K`:String(Math.round(n));

/** A number that climbs from `from` to `to` once `go` turns on. */
export function Count({from,to,go,duration=1300,style}:{from:number;to:number;go:boolean;duration?:number;style?:any}){
 const [n,setN]=useState(from);
 useEffect(()=>{
  if(!go){setN(from);return;}
  let frame=0;const start=Date.now();
  const tick=()=>{const k=Math.min(1,(Date.now()-start)/duration),e=1-Math.pow(1-k,3);setN(from+(to-from)*e);if(k<1)frame=requestAnimationFrame(tick);};
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[go,from,to,duration]);
 return <Text style={style}>{compact(n)}</Text>;
}

/** Comments that pop in one after another once `go` turns on. */
export function useStagger(count:number,go:boolean,every=380){
 const [shown,setShown]=useState(0);
 useEffect(()=>{
  if(!go){setShown(0);return;}
  let i=0;setShown(0);const id=setInterval(()=>{i++;setShown(i);if(i>=count)clearInterval(id);},every);
  return()=>clearInterval(id);
 },[go,count,every]);
 return shown;
}
/** Text that types itself out once `go` turns on. */
export function useTyped(text:string,go:boolean,cps=55){
 const [n,setN]=useState(0);
 useEffect(()=>{
  if(!go){setN(0);return;}
  let i=0;const id=setInterval(()=>{i+=2;setN(Math.min(text.length,i));if(i>=text.length)clearInterval(id);},1000/cps*2);
  return()=>clearInterval(id);
 },[go,text]);
 return text.slice(0,n);
}
export function Pop({children,style}:{children:React.ReactNode;style?:any}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.spring(a,{toValue:1,friction:6,tension:120,useNativeDriver:false}).start();},[]);
 return <Animated.View style={[style,{opacity:a,transform:[{translateY:a.interpolate({inputRange:[0,1],outputRange:[14,0]})},{scale:a.interpolate({inputRange:[0,1],outputRange:[.9,1]})}]}]}>{children}</Animated.View>;
}
/** Instagram's double-tap heart: it pops over the photo, then fades away so it doesn't sit on top of you. */
function LikeHeart(){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const anim=Animated.sequence([Animated.spring(a,{toValue:1,friction:5,tension:140,useNativeDriver:false}),Animated.delay(450),Animated.timing(a,{toValue:2,duration:350,useNativeDriver:false})]);anim.start();return()=>anim.stop();},[]);
 return <Animated.View pointerEvents="none" style={[c.igBigHeart,{opacity:a.interpolate({inputRange:[0,.3,1,2],outputRange:[0,1,1,0]}),transform:[{scale:a.interpolate({inputRange:[0,1,2],outputRange:[.4,1,1.15]})}]}]}><Text style={{fontSize:84}}>🤍</Text></Animated.View>;
}
export const Avatar=({name,size=34,ring=false}:{name:string;size?:number;ring?:boolean})=><View style={[c.avatar,{width:size,height:size,borderRadius:size/2},ring&&c.ring]}><Text style={[c.avatarText,{fontSize:size*.42}]}>{(name.trim()[0]||'?').toUpperCase()}</Text></View>;

/** A shared clip's origin as the chrome shows it: the platform, the streamer's handle and the timestamp in the VOD. */
export type ClipSource={platform:'twitch'|'youtube';from:string;at:string};
export type ChromeProps={name:string;handle:string;caption:string;tag?:string;comments:string[];views:number;likes:number;replies:number;shares:number;
 /** Cut from someone's stream (Streamer Life's clippers and local pages): stamped on the video and said under the caption. */
 source?:ClipSource;
 /** Open the comments under the post once it lands, written by `commenters` (Streamer Life's clips and local pages). */
 sheet?:boolean;commenters?:string[];
 /** 0 → 1 through the performance (drives progress bars). */
 progress:number;
 /** The performance is over: counters climb, comments pop in. */
 reacting:boolean;children:React.ReactNode};
/** What the newer frames also get: their own words and where the performance is. */
export type FrameProps=ChromeProps&{title:string;sub:string;lines:string[];from:string;variant?:string;
 /** 'intro' | 'perform' | 'react' | 'reward'. */
 phase:string;
 /** The performance has started (the frame is in and the character is moving). */
 started:boolean;
 /** How long the performance runs, in seconds. */
 clip:number};

// ---------- TikTok: full-screen vertical video, laid out like the real For You page ----------
const TK_RED='#FE2C55';
const TK_FANS=['vibecheck','lunaa.x','its_marcus','popdaily','nightowl','user8812'];
function TkDisc({spin}:{spin:boolean}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(!spin)return;const loop=Animated.loop(Animated.timing(a,{toValue:1,duration:5000,easing:Easing.linear,useNativeDriver:false}));loop.start();return()=>loop.stop();},[spin]);
 return <Animated.View style={[c.tkDisc,{transform:[{rotate:a.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']})}]}]}><Ionicons name="musical-note" size={13} color="#fff"/></Animated.View>;
}
/** The post's comments, opened: a sheet slides up over the lower part of the post and the comments arrive one by one,
 * each with who wrote it, when, and its likes (the first ones the most liked, the way the apps sort them). */
const PLATFORM_LOOK={twitch:{name:'Twitch',bg:'#9146FF',glyph:'tv'},youtube:{name:'YouTube',bg:'#FF0000',glyph:'logo-youtube'}} as const;
/** Burned into a shared clip, like a clipper's watermark: the platform, whose stream, and how far into the VOD. */
export function ClipStamp({source,style}:{source:ClipSource;style?:any}){
 const p=PLATFORM_LOOK[source.platform]||PLATFORM_LOOK.twitch;
 return <View pointerEvents="none" style={[c.stamp,style]}>
  <View style={[c.stampLogo,{backgroundColor:p.bg}]}><Ionicons name={p.glyph as any} size={11} color="#fff"/><Text style={c.stampLogoText}>{p.name}</Text></View>
  <Text style={c.stampText}>{source.from}</Text>
  <View style={c.stampDot}/><Text style={c.stampText}>{source.at}</Text>
 </View>;
}
/** The line under a shared post's caption that says where it came from. */
export function ClipLine({source,dark=true}:{source:ClipSource;dark?:boolean}){
 const p=PLATFORM_LOOK[source.platform]||PLATFORM_LOOK.twitch;
 return <View style={c.clipLine}><Ionicons name="repeat" size={12} color={dark?'#fff':'#555'}/><Text style={[c.clipLineText,{color:dark?'#fff':'#555'}]} numberOfLines={1}>Clipped from {source.from}’s live on {p.name}</Text></View>;
}
function CommentSheet({comments,commenters,replies,likes,dark=false,poster,caption,source}:{comments:string[];commenters?:string[];replies:number;likes:number;dark?:boolean;poster?:string;caption?:string;source?:ClipSource}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.timing(a,{toValue:1,duration:320,easing:Easing.out(Easing.cubic),useNativeDriver:false}).start();},[]);
 const shown=useStagger(Math.min(6,comments.length),true,420);
 const who=commenters?.length?commenters:['lunaa.x','its_marcus','nightowl','vibecheck','user8812','kaylaa'];
 const ink=dark?'#fff':'#161616',dim=dark?'rgba(255,255,255,.55)':'#8a8a8a';
 return <Animated.View pointerEvents="none" style={[c.sheet,dark&&{backgroundColor:'#1f1f1f'},{transform:[{translateY:a.interpolate({inputRange:[0,1],outputRange:[260,0]})}]}]}>
  <View style={c.sheetGrab}/>
  <Text style={[c.sheetHead,{color:ink}]}>{compact(Math.max(replies,comments.length))} comments</Text>
  {/* The poster's caption stays pinned at the top, so you can still read who shared it and why. */}
  {poster&&caption?<View style={[c.sheetRow,c.sheetPinned]}>
   <Avatar name={poster} size={26}/>
   <View style={{flex:1,gap:2}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:5}}><Text style={[c.sheetName,{color:ink,fontWeight:'800'}]}>{poster}</Text><View style={c.creatorChip}><Text style={c.creatorChipText}>Creator</Text></View></View>
    <Text style={[c.sheetText,{color:ink}]}>{caption}</Text>
    {source?<ClipLine source={source} dark={dark}/>:null}
   </View>
  </View>:null}
  {comments.slice(0,shown).map((t,i)=><Pop key={i} style={c.sheetRow}>
   <Avatar name={who[i%who.length]} size={26}/>
   <View style={{flex:1}}>
    <Text style={[c.sheetName,{color:dim}]}>{who[i%who.length]}</Text>
    <Text style={[c.sheetText,{color:ink}]}>{t}</Text>
    <Text style={[c.sheetMeta,{color:dim}]}>{['1m','3m','4m','9m','12m','20m'][i%6]}   Reply</Text>
   </View>
   <View style={{alignItems:'center'}}><Ionicons name="heart-outline" size={14} color={dim}/><Text style={[c.sheetMeta,{color:dim}]}>{compact(Math.max(2,Math.round(likes*[.06,.035,.02,.012,.007,.004][i%6])))}</Text></View>
  </Pop>)}
 </Animated.View>;
}

export function TikTokChrome({name,handle,caption,tag,comments,likes,replies,shares,progress,reacting,children,sheet,commenters,source}:ChromeProps){
 const shown=useStagger(sheet?0:Math.min(3,comments.length),reacting);
 return <View style={c.phone}>
  {children}
  <View pointerEvents="none" style={c.tkShade}/>
  {source?<ClipStamp source={source} style={{top:44,left:10}}/>:null}
  <View pointerEvents="none" style={c.tkTop}>
   <Text style={c.tkTabDim}>Explore</Text><Text style={c.tkTabDim}>Following</Text>
   <View style={{alignItems:'center'}}><Text style={c.tkTab}>For You</Text><View style={c.tkUnderline}/></View>
   <Ionicons name="search" size={18} color="#fff" style={c.tkSearchIcon}/>
  </View>
  <View pointerEvents="none" style={c.tkRail}>
   <View style={{alignItems:'center',marginBottom:6}}><Avatar name={name} size={40}/><View style={c.tkPlus}><Ionicons name="add" size={11} color="#fff"/></View></View>
   <View style={c.tkStat}><Ionicons name="heart" size={28} color={reacting?TK_RED:'#fff'}/><Count from={likes*.06} to={likes} go={reacting} style={c.tkCount}/></View>
   <View style={c.tkStat}><Ionicons name="chatbubble-ellipses" size={26} color="#fff"/><Count from={replies*.06} to={replies} go={reacting} style={c.tkCount}/></View>
   <View style={c.tkStat}><Ionicons name="bookmark" size={24} color="#fff"/><Count from={likes*.004} to={likes*.08} go={reacting} style={c.tkCount}/></View>
   <View style={c.tkStat}><Ionicons name="arrow-redo" size={26} color="#fff"/><Count from={shares*.06} to={shares} go={reacting} style={c.tkCount}/></View>
   <TkDisc spin={progress>0&&progress<1}/>
  </View>
  <View pointerEvents="none" style={c.tkBottom}>
   {comments.slice(0,shown).map((t,i)=><Pop key={i} style={c.tkBubble}><Text style={c.tkBubbleName}>@{TK_FANS[i%TK_FANS.length]}</Text><Text style={c.tkBubbleText}>{t}</Text></Pop>)}
   <View style={{flexDirection:'row',alignItems:'center'}}><Text style={c.tkName}>{name}</Text><MaterialIcons name="verified" size={13} color="#20D5EC" style={{marginLeft:3}}/></View>
   <Text style={c.tkCaption} numberOfLines={2}>{caption}</Text>
   {source?<ClipLine source={source}/>:null}
   {tag?<View style={{flexDirection:'row',alignItems:'center',gap:4}}><Ionicons name="musical-notes" size={11} color="#fff"/><Text style={c.tkSound} numberOfLines={1}>{tag}</Text></View>:null}
  </View>
  <View pointerEvents="none" style={c.tkFoot}>
   <View style={c.tkBar}><View style={[c.tkBarFill,{width:`${Math.round(progress*100)}%`}]}/></View>
   <View style={c.tkSearch}><Ionicons name="search" size={12} color="#fff"/><Text numberOfLines={1} style={c.tkSearchText}>Search · <Text style={{fontWeight:'800'}}>{handle.replace(/^@/,'')} tiktok</Text></Text></View>
   <View style={c.tkNav}>
    {([['home','Home'],['people-outline','Friends'],['','',],['chatbox-ellipses-outline','Inbox'],['person-outline','Profile']] as const).map(([icon,label],i)=>i===2
     ?<View key={i} style={c.tkPlusBtn}><View style={{width:34,height:22}}><View style={[c.tkPlusEdge,{left:0,backgroundColor:'#25F4EE'}]}/><View style={[c.tkPlusEdge,{right:0,backgroundColor:TK_RED}]}/><View style={c.tkPlusCore}><Ionicons name="add" size={15} color="#000"/></View></View></View>
     :<View key={i} style={c.tkNavItem}><Ionicons name={icon as any} size={17} color={i===0?'#fff':'rgba(255,255,255,.8)'}/><Text style={[c.tkNavText,i===0&&{color:'#fff',fontWeight:'800'}]}>{label}</Text></View>)}
   </View>
  </View>
  {sheet&&reacting?<CommentSheet comments={comments} commenters={commenters} replies={replies} likes={likes} poster={handle.replace(/^@/,'')} caption={caption} source={source}/>:null}
 </View>;
}

// ---------- Instagram story: vertical, segmented bars on top ----------
export function StoryChrome({name,handle,caption,tag,comments,progress,reacting,children,variant}:ChromeProps&{variant?:string}){
 // A Close Friends story (Streamer Life off camera, offcam-plans.ts): the green ring and star, and replies from your people.
 const close=variant==='close';
 const shown=useStagger(Math.min(3,comments.length),reacting,450);
 return <View style={c.phone}>
  {children}
  <View pointerEvents="none" style={c.stShadeTop}/>
  <View pointerEvents="none" style={c.stBars}>{[0,1,2].map(i=><View key={i} style={c.stBar}><View style={[c.stBarFill,{width:`${Math.round(Math.min(1,Math.max(0,progress*3-i))*100)}%`}]}/></View>)}</View>
  <View pointerEvents="none" style={c.stHead}>{close?<View style={c.cfRing}><Avatar name={name} size={28}/></View>:<Avatar name={name} size={30} ring/>}<Text style={c.stName}>{handle.replace(/^@/,'')}</Text><Text style={c.stTime}>2m</Text>
   {close?<View style={c.cfBadge}><Text style={c.cfBadgeText}>★ Close Friends</Text></View>:null}</View>
  {tag?<View pointerEvents="none" style={c.stTag}><Text style={[c.stTagText,close&&{color:'#1a9e3f'}]}>📍 {tag.toUpperCase()}</Text></View>:null}
  <View pointerEvents="none" style={c.stCaption}><Text style={c.stCaptionText}>{caption}</Text></View>
  <View pointerEvents="none" style={c.stReplies}>{comments.slice(0,shown).map((t,i)=><Pop key={i} style={[c.stReply,close&&c.cfReply]}><Text style={c.stReplyText}>{(close?['💚','🥹','😂']:['❤️','🔥','😍'])[i%3]} {t}</Text></Pop>)}</View>
  <View pointerEvents="none" style={c.stFoot}><View style={c.stInput}><Text style={c.stInputText}>Send message</Text></View><SocialIcon name="heart" size={26} color={reacting?'#ff3b5c':'#fff'}/><SocialIcon name="send" size={24}/></View>
 </View>;
}

// ---------- Instagram post: a card with a square photo ----------
export function PostChrome({name,handle,caption,comments,likes,replies,reacting,children,sheet,commenters,source}:ChromeProps){
 const shown=useStagger(sheet?0:Math.min(2,comments.length),reacting,500);
 return <View style={c.card}>
  <View style={c.igHead}><Avatar name={name} size={32} ring/><Text style={c.igName}>{handle.replace(/^@/,'')}</Text><SocialIcon name="more" size={20} color="#262626"/></View>
  <View style={c.square}>{children}{source?<ClipStamp source={source} style={{top:8,left:8}}/>:null}{reacting?<LikeHeart/>:null}</View>
  <View style={c.igActions}><SocialIcon name="heart" size={25} color={reacting?'#ed4956':'#262626'}/><SocialIcon name="comment" size={24} color="#262626"/><SocialIcon name="send" size={23} color="#262626"/><View style={{flex:1}}/><SocialIcon name="bookmark" size={23} color="#262626"/></View>
  <View style={c.igBody}>
   <View style={{flexDirection:'row',gap:4}}><Count from={0} to={likes} go={reacting} style={c.igLikes}/><Text style={c.igLikes}>likes</Text></View>
   <Text style={c.igCaption}><Text style={c.igLikes}>{handle.replace(/^@/,'')} </Text>{caption}</Text>
   {source?<ClipLine source={source} dark={false}/>:null}
   {comments.slice(0,shown).map((t,i)=><Pop key={i}><Text style={c.igCaption}><Text style={c.igLikes}>{['saraah','its.jaylen','popculture'][i%3]} </Text>{t}</Text></Pop>)}
   {sheet?<Text style={c.igMore}>View all {compact(Math.max(replies,comments.length))} comments</Text>:null}
  </View>
  {sheet&&reacting?<CommentSheet comments={comments} commenters={commenters} replies={replies} likes={likes} poster={handle.replace(/^@/,'')} caption={caption} source={source}/>:null}
 </View>;
}

// ---------- X: a text-first post with an attached photo ----------
export function XChrome({name,handle,caption,comments,likes,replies,shares,views,reacting,started,children,commenters,source}:ChromeProps&{started:boolean}){
 const typed=useTyped(caption,started),shown=useStagger(Math.min(2,comments.length),reacting,520);
 return <View style={c.xCard}>
  <View style={c.xHead}><Avatar name={name} size={40}/><View style={{flex:1}}><Text style={c.xName}>{name}</Text><Text style={c.xHandle}>{handle} · now</Text></View><Text style={c.xLogo}>𝕏</Text></View>
  <Text style={c.xText}>{typed||' '}</Text>
  <View style={c.xPhoto}>{children}{source?<ClipStamp source={source} style={{top:8,left:8}}/>:null}</View>
  {source?<View style={{marginTop:-4}}><ClipLine source={source}/></View>:null}
  <View style={c.xStats}>
   <View style={c.xStat}><SocialIcon name="comment" size={18} color="#71767b"/><Count from={0} to={replies} go={reacting} style={c.xCount}/></View>
   <View style={c.xStat}><SocialIcon name="repost" size={18} color={reacting?'#00ba7c':'#71767b'}/><Count from={0} to={shares} go={reacting} style={c.xCount}/></View>
   <View style={c.xStat}><SocialIcon name="heart" size={18} color={reacting?'#f91880':'#71767b'}/><Count from={0} to={likes} go={reacting} style={c.xCount}/></View>
   <View style={c.xStat}><Text style={c.xCount}>📊</Text><Count from={0} to={views} go={reacting} style={c.xCount}/></View>
  </View>
  {comments.slice(0,shown).map((t,i)=>{const who=commenters?.[i];return <Pop key={i} style={c.xReply}><Text style={c.xReplyName}>{who||['Pop Base','chart data stan','Lena'][i%3]} <Text style={c.xHandle}>@{who||['popbase','chartstan','lenaa'][i%3]}</Text></Text><Text style={c.xReplyText}>{t}</Text></Pop>;})}
 </View>;
}

const shadow={shadowColor:'#000',shadowOpacity:.45,shadowRadius:18,shadowOffset:{width:0,height:10},elevation:12};
const c=StyleSheet.create({
 phone:{flex:1,borderRadius:28,overflow:'hidden',backgroundColor:'#000',borderWidth:6,borderColor:'#141414',...shadow},
 sheet:{position:'absolute',left:0,right:0,bottom:0,height:'60%',backgroundColor:'#fff',borderTopLeftRadius:16,borderTopRightRadius:16,paddingHorizontal:12,paddingTop:6,gap:9,overflow:'hidden'},
 stamp:{position:'absolute',flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'rgba(0,0,0,.6)',borderRadius:7,paddingRight:8,overflow:'hidden'},
 stampLogo:{flexDirection:'row',alignItems:'center',gap:3,paddingHorizontal:6,paddingVertical:4},
 stampLogoText:{color:'#fff',fontWeight:'900',fontSize:10.5},
 stampText:{color:'#fff',fontWeight:'800',fontSize:10.5},
 stampDot:{width:5,height:5,borderRadius:3,backgroundColor:'#ff3b3b'},
 clipLine:{flexDirection:'row',alignItems:'center',gap:4,marginTop:2},
 clipLineText:{fontSize:11.5,fontWeight:'800'},
 sheetPinned:{paddingBottom:8,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:'#d8d8d8'},
 creatorChip:{backgroundColor:'#fe2c55',borderRadius:3,paddingHorizontal:4,paddingVertical:1},
 creatorChipText:{color:'#fff',fontSize:9,fontWeight:'900'},
 sheetGrab:{alignSelf:'center',width:34,height:4,borderRadius:2,backgroundColor:'#d4d4d4'},
 sheetHead:{alignSelf:'center',fontSize:12,fontWeight:'800',marginBottom:2},
 sheetRow:{flexDirection:'row',gap:8,alignItems:'flex-start'},
 sheetName:{fontSize:10.5,fontWeight:'700'},
 sheetText:{fontSize:12.5,lineHeight:16},
 sheetMeta:{fontSize:9.5,marginTop:1},
 avatar:{backgroundColor:'#8a5aa8',alignItems:'center',justifyContent:'center',borderWidth:1.5,borderColor:'#fff'},
 ring:{borderWidth:2.5,borderColor:'#ff3d7f'},
 avatarText:{color:'#fff',fontWeight:'900'},
 tkShade:{position:'absolute',left:0,right:0,bottom:0,height:'50%',backgroundColor:'rgba(0,0,0,.22)'},
 tkTop:{position:'absolute',top:12,left:0,right:0,flexDirection:'row',justifyContent:'center',alignItems:'flex-start',gap:12,paddingHorizontal:30},
 tkTab:{color:'#fff',fontWeight:'800',fontSize:13.5,textShadowColor:'rgba(0,0,0,.5)',textShadowRadius:3},
 tkTabDim:{color:'rgba(255,255,255,.72)',fontWeight:'700',fontSize:13.5,textShadowColor:'rgba(0,0,0,.5)',textShadowRadius:3},
 tkUnderline:{width:20,height:2.5,borderRadius:2,backgroundColor:'#fff',marginTop:4},
 tkSearchIcon:{position:'absolute',right:10,top:0},
 tkRail:{position:'absolute',right:6,bottom:102,alignItems:'center',gap:10},
 tkPlus:{position:'absolute',bottom:-8,width:16,height:16,borderRadius:8,backgroundColor:TK_RED,alignItems:'center',justifyContent:'center'},
 tkStat:{alignItems:'center',gap:1},
 tkCount:{color:'#fff',fontWeight:'700',fontSize:11,textShadowColor:'rgba(0,0,0,.6)',textShadowRadius:3},
 tkDisc:{width:34,height:34,borderRadius:17,backgroundColor:'#2a2a2a',borderWidth:6,borderColor:'#141414',alignItems:'center',justifyContent:'center',marginTop:2},
 tkBottom:{position:'absolute',left:12,right:62,bottom:100,gap:4},
 tkName:{color:'#fff',fontWeight:'800',fontSize:14.5,textShadowColor:'rgba(0,0,0,.5)',textShadowRadius:3},
 tkCaption:{color:'#fff',fontSize:13,lineHeight:17,textShadowColor:'rgba(0,0,0,.5)',textShadowRadius:3},
 tkSound:{color:'#fff',fontSize:12,opacity:.95,flexShrink:1},
 tkBubble:{alignSelf:'flex-start',backgroundColor:'rgba(255,255,255,.92)',borderRadius:12,paddingHorizontal:10,paddingVertical:6,maxWidth:'100%',marginBottom:2},
 tkBubbleName:{color:'#888',fontSize:10,fontWeight:'800'},
 tkBubbleText:{color:'#161616',fontSize:12.5},
 tkFoot:{position:'absolute',left:0,right:0,bottom:0},
 tkBar:{height:2,backgroundColor:'rgba(255,255,255,.25)'},
 tkBarFill:{height:2,backgroundColor:'#fff'},
 tkSearch:{height:28,flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:12,backgroundColor:'rgba(40,40,40,.75)'},
 tkSearchText:{color:'#fff',fontSize:11.5,flex:1},
 tkNav:{height:46,flexDirection:'row',alignItems:'center',backgroundColor:'#000'},
 tkNavItem:{flex:1,alignItems:'center',gap:1},tkNavText:{color:'rgba(255,255,255,.8)',fontSize:9,fontWeight:'600'},
 tkPlusBtn:{flex:1,alignItems:'center',justifyContent:'center',height:24},
 tkPlusEdge:{position:'absolute',top:0,width:28,height:22,borderRadius:7},
 tkPlusCore:{position:'absolute',left:3,top:0,width:28,height:22,borderRadius:7,backgroundColor:'#fff',alignItems:'center',justifyContent:'center'},
 stShadeTop:{position:'absolute',left:0,right:0,top:0,height:90,backgroundColor:'rgba(0,0,0,.25)'},
 stBars:{position:'absolute',top:10,left:10,right:10,flexDirection:'row',gap:4},
 stBar:{flex:1,height:2.5,borderRadius:2,backgroundColor:'rgba(255,255,255,.35)',overflow:'hidden'},
 stBarFill:{height:2.5,backgroundColor:'#fff'},
 stHead:{position:'absolute',top:22,left:12,flexDirection:'row',alignItems:'center',gap:8},
 stName:{color:'#fff',fontWeight:'800',fontSize:13.5},
 stTime:{color:'rgba(255,255,255,.75)',fontSize:12.5},
 cfRing:{padding:2,borderRadius:18,borderWidth:2.5,borderColor:'#2fd25a'},
 cfBadge:{backgroundColor:'#1fbf4c',borderRadius:10,paddingHorizontal:8,paddingVertical:3,marginLeft:2},
 cfBadgeText:{color:'#fff',fontWeight:'900',fontSize:11},
 cfReply:{backgroundColor:'rgba(31,191,76,.45)'},
 stTag:{position:'absolute',top:'68%',left:16,backgroundColor:'#fff',borderRadius:8,paddingHorizontal:10,paddingVertical:5,transform:[{rotate:'-4deg'}]},
 stTagText:{color:'#c13584',fontWeight:'900',fontSize:13,letterSpacing:.5},
 stCaption:{position:'absolute',top:'57%',alignSelf:'center',maxWidth:'86%',backgroundColor:'rgba(0,0,0,.55)',borderRadius:8,paddingHorizontal:10,paddingVertical:5},
 stCaptionText:{color:'#fff',fontWeight:'800',fontSize:15,textAlign:'center'},
 stReplies:{position:'absolute',left:12,right:12,bottom:66,gap:5},
 stReply:{alignSelf:'flex-start',backgroundColor:'rgba(255,255,255,.18)',borderRadius:16,paddingHorizontal:11,paddingVertical:6},
 stReplyText:{color:'#fff',fontSize:12.5},
 stFoot:{position:'absolute',left:12,right:12,bottom:14,flexDirection:'row',alignItems:'center',gap:12},
 stInput:{flex:1,borderWidth:1,borderColor:'rgba(255,255,255,.7)',borderRadius:22,paddingHorizontal:14,paddingVertical:9},
 stInputText:{color:'#fff',fontSize:13},
 card:{backgroundColor:'#fff',borderRadius:18,overflow:'hidden',...shadow},
 igHead:{flexDirection:'row',alignItems:'center',gap:9,paddingHorizontal:12,paddingVertical:9},
 igName:{flex:1,color:'#262626',fontWeight:'800',fontSize:13.5},
 square:{width:'100%',aspectRatio:1,backgroundColor:'#111'},
 igBigHeart:{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center'},
 igActions:{flexDirection:'row',alignItems:'center',gap:15,paddingHorizontal:12,paddingTop:10},
 igBody:{paddingHorizontal:12,paddingTop:6,paddingBottom:12,gap:3},
 igLikes:{color:'#262626',fontWeight:'800',fontSize:13.5},
 igCaption:{color:'#262626',fontSize:13.5,lineHeight:18},
 igMore:{color:'#8e8e8e',fontSize:12.5,marginTop:2},
 xCard:{backgroundColor:'#000',borderRadius:18,padding:14,gap:10,borderWidth:1,borderColor:'#2f3336',...shadow},
 xHead:{flexDirection:'row',alignItems:'center',gap:10},
 xName:{color:'#e7e9ea',fontWeight:'900',fontSize:15},
 xHandle:{color:'#71767b',fontSize:13.5,fontWeight:'400'},
 xLogo:{color:'#e7e9ea',fontSize:22,fontWeight:'900'},
 xText:{color:'#e7e9ea',fontSize:16,lineHeight:22,minHeight:44},
 xPhoto:{width:'100%',aspectRatio:4/3,borderRadius:16,overflow:'hidden',borderWidth:1,borderColor:'#2f3336'},
 xStats:{flexDirection:'row',justifyContent:'space-between',paddingHorizontal:4},
 xStat:{flexDirection:'row',alignItems:'center',gap:5},
 xCount:{color:'#71767b',fontSize:13},
 xReply:{borderTopWidth:1,borderTopColor:'#2f3336',paddingTop:8,gap:2},
 xReplyName:{color:'#e7e9ea',fontWeight:'800',fontSize:13.5},
 xReplyText:{color:'#e7e9ea',fontSize:14},
});
