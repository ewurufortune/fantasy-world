import {useMemo,useRef,useState,type ReactNode} from 'react';
import {VICE_PEOPLE} from '../../../strategy/classic-data/vice-city.js';
import {fansOf,inVice} from '../../../strategy/classic-vice-social.js';
import {FlatList,Image,Platform,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Modal} from '../NoticeModal';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useFonts} from 'expo-font';
import Text from '../../CampaignText';
import TextInput from '../../LocalizedTextInput';
import {LinearGradient} from '../../RoundedLinearGradient';
import {PoseRenderer} from '../../PortraitCache';
import {tapHaptic} from '../../haptics';
import {A,Avatar,IMG,Ionicons,fmt,pickPhoto,seed} from './kit';
import type {P} from '../ui';
import {dmRows,unreadDms} from './OfferDMs';
import {TikTokPicture} from './TikTokPicture';
import {TIKTOK_SHOT,templatesFor,tierFor,type TikTokShot} from './tiktok-shots';
import {npcLook} from './TikTokApp';
import {DealsRow,DmBanner,PostTypeDetail,PostTypeGrid,PostedCard,ShotStrip,postTypesFor} from './SocialPosting';
import {VICE_SHOTS,postShots} from './post-shots';
import * as Socials from '../../../strategy/classic-socials.js';
const SO:any=Socials;

// The Instagram app, laid out like the real one in dark mode: a home feed with the stories row and Sponsored posts,
// Reels, the DM inbox (where offers arrive), Explore, and your profile with its dashboard and post grid.
// You're signed in from the start (classic-apps.js ensureApps); Edit profile changes the name, username, bio and photo.
// Posting still runs A.createPost; pictures are your photo or an illustrated shot of whoever posted (tiktok-shots.ts).

export const IG={bg:'#0C1014',ink:'#F5F5F5',muted:'#A8A8A8',line:'#262626',card:'#25292E',field:'#25292E',blue:'#0095F6',link:'#A6C8FF',red:'#FF3040'};
const RING=['#FEDA75','#FA7E1E','#D62976','#962FBF'] as [string,string,string,string];

const ig=(game:any)=>game.instagram||{};
const likesOf=(p:any)=>(p.weeklySales||[]).reduce((t:number,x:number)=>t+x,0);
// A post from this week has no sales yet: its early likes come from the poster's following.
const counts=(p:any,fans=0)=>{const l=likesOf(p)||Math.round(fans*(.004+seed(`${p.id}l`)*.012))+Math.floor(seed(`${p.id}m`)*40);return {likes:l,comments:Math.floor(l*.045),reposts:Math.floor(l*.018),shares:Math.floor(l*.012)};};
const ago=(game:any,p:any)=>{const w=Math.max(0,(game.week||0)-(p.releaseWeek??game.week));return w===0?`${Math.floor(seed(p.id)*20)+2} hours ago`:w===1?'1 week ago':`${w} weeks ago`;};
const short=(game:any,p:any)=>{const w=Math.max(0,(game.week||0)-(p.releaseWeek??game.week));return w===0?`${Math.floor(seed(p.id)*20)+2}h`:`${w}w`;};
export const igHandle=(name:string)=>String(name||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9._]/g,'');

// Whose post it is: you, or the artist who posted it.
type Who={id:string;name:string;handle:string;isPlayer:boolean;verified:boolean;celebId?:string|null;fans:number};
function whoOf(game:any,p:any):Who{
 if(p.isPlayerPackage)return {id:'player',name:ig(game).name||game.player.name,handle:ig(game).username||igHandle(game.player.name),isPlayer:true,verified:A.instagramFollowers(game)>=1e6,fans:A.instagramFollowers(game)};
 const c=A.postCreator(game,p)||{},n=(game.npcs||[]).find((x:any)=>String(x.id)===String(c.id));
 return {id:String(c.id),name:c.name||'Unknown',handle:igHandle(c.name||'artist'),isPlayer:false,verified:(n?.fans||c.fans||0)>=5e5,celebId:n?.celebId||c.celebId||null,fans:Math.floor(n?.fans||c.fans||0)};
}
function npcWho(game:any,id:string):Who{
 const n=(game.npcs||[]).find((x:any)=>String(x.id)===String(id))||(VICE_PEOPLE as any[]).filter((c:any)=>c.id===id).map((c:any)=>({name:c.name,fans:fansOf(c),celebId:c.id}))[0];
 return {id:String(id),name:n?.name||'Unknown',handle:igHandle(n?.name||'artist'),isPlayer:false,verified:(n?.fans||0)>=5e5,celebId:n?.celebId||null,fans:Math.floor(n?.fans||0)};
}

// ---------- pictures ----------
// Instagram's kind of posts: the photo-dump rooms rather than TikTok's dance trends.
const IG_CATS=['grwm','flex','glam','vlog','food','studio','bts','fans','live','lipsync'];
/** Pictures for one of your posts: Instagram's kind, narrowed to the post type's own kinds (`cats`) when there are some. */
export function igTemplates(tier:number,cats?:string[]|null){const all=templatesFor({tier}).filter(s=>!s.overlay||s.overlay.kind==='text'||s.overlay.kind==='pov');const fit=all.filter(s=>IG_CATS.includes(s.cat));const typed=cats?.length?all.filter(s=>cats.includes(s.cat)):[];return typed.length?typed:fit.length?fit:all.length?all:templatesFor({tier});}
const pick=<T,>(key:string,list:T[])=>list[Math.floor(seed(key)*list.length)%list.length];
function templateOf(game:any,p:any,w:Who):TikTokShot{
 if(p.template&&TIKTOK_SHOT.get(p.template))return TIKTOK_SHOT.get(p.template)!;
 if(w.isPlayer)return pick(`ig${p.id}`,igTemplates(tierFor(A.instagramFollowers(game)/4)));
 // Vice City's people post its own streets, cars, boats and clubs (post-shots.ts VICE_SHOTS), never studio days or concerts.
 if(p.vice)return pick(`ig${p.id}`,VICE_SHOTS);
 const list=templatesFor({tier:tierFor(w.fans/10),npc:true}).filter(s=>IG_CATS.includes(s.cat));
 return pick(`ig${p.id}`,list.length?list:templatesFor({tier:tierFor(w.fans/10),npc:true}));
}
/** A post's picture filling its box: the photo you picked, an old save's stock photo, else an illustrated shot. */
function PostPicture({game,p,small}:{game:any;p:any;small?:boolean}){
 if(p.cover)return <Image source={{uri:p.cover}} resizeMode="cover" style={StyleSheet.absoluteFill}/>;
 if(p.coverIndex!=null)return <Image source={IMG.aesthetics[p.coverIndex%IMG.aesthetics.length]} resizeMode="cover" style={StyleSheet.absoluteFill}/>;
 const w=whoOf(game,p);
 return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{overflow:'hidden',backgroundColor:'#000'}]}>
  <TikTokPicture template={templateOf(game,p,w)} look={w.isPlayer?null:npcLook(game,w.id)} song={p.name||''} name={w.name} stickers={false} small={small}/>
 </View>;
}

// ---------- avatars ----------
function Face({game,who,size}:{game:any;who:Who;size:number}){
 if(who.isPlayer)return <Avatar name={game.player.name} uri={ig(game).picture||null} size={size}/>;
 return <Avatar name={who.name} celebId={who.celebId} size={size}/>;
}
function Ring({size,seen,children}:{size:number;seen?:boolean;children:ReactNode}){
 const inner=size-6;
 return <LinearGradient colors={seen?['#3a3a3a','#3a3a3a']:RING} start={{x:0,y:1}} end={{x:1,y:0}} style={{width:size,height:size,borderRadius:size/2,alignItems:'center',justifyContent:'center'}}>
  <View style={{width:inner,height:inner,borderRadius:inner/2,backgroundColor:IG.bg,alignItems:'center',justifyContent:'center'}}>{children}</View>
 </LinearGradient>;
}
function Verified({size=14}:{size?:number}){return <Ionicons name="checkmark-circle" size={size} color={IG.blue} style={{marginLeft:3}}/>;}
function ReelsIcon({size=26,color=IG.ink,on}:{size?:number;color?:string;on?:boolean}){
 return <View style={{width:size-2,height:size-2,borderRadius:7,borderWidth:2,borderColor:color,alignItems:'center',justifyContent:'center',backgroundColor:on?color:'transparent'}}><Ionicons name="play" size={size*.42} color={on?IG.bg:color} style={{marginLeft:2}}/></View>;
}
function Wordmark(){
 const [ready]=useFonts({IgScript:require('../../../assets/fonts/branding/Allura-Regular.ttf')});
 return <Text translate={false} style={[s.wordmark,ready?{fontFamily:'IgScript'}:{fontStyle:'italic',fontWeight:'700',fontSize:26}]}>Instagram</Text>;
}

// The app remembers its tab while you step into a profile, a post or a DM thread and come back.
let lastTab:'home'|'reels'|'messages'|'search'|'profile'='home';

// ---------- the app ----------
/** `startCompose` opens the post composer straight away (the dev preview, App.tsx ?social=ig-compose). */
export function InstagramApp({game,act,go,back,startCompose,startType,startBanner}:P&{startCompose?:boolean;startType?:string;startBanner?:any}){
 const insets=useSafeAreaInsets();
 const [tab,setTabState]=useState(lastTab);
 const setTab=(t:typeof tab)=>{lastTab=t;setTabState(t);};
 const [compose,setCompose]=useState(!!startCompose),[story,setStory]=useState<number|null>(null),[seen,setSeen]=useState<Record<string,boolean>>({});
 const [posted,setPosted]=useState<any>(null),[banner,setBanner]=useState<any>(startBanner||null);
 // A message the post brought drops in as a notification a moment after the card closes.
 const donePosted=()=>{const o=posted?.offer;setPosted(null);if(o)setTimeout(()=>setBanner(o),Platform.OS==='ios'?700:350);};
 // The post card opens once the composer has slid away (iOS drops a modal presented over one that's closing).
 const onPosted=(r:any)=>setTimeout(()=>setPosted(r),Platform.OS==='ios'?650:60);
 const feed=A.instagramFeed(game) as any[];
 const dms=unreadDms(game,'instagram');
 const following:string[]=ig(game).followingIds||[];
 const follow=(id:string)=>act(g=>{const list:string[]=g.instagram.followingIds||[];g.instagram.followingIds=list.includes(id)?list.filter(x=>x!==id):[...list,id];});
 // Stories: artists who posted in the last two weeks, the ones you follow first.
 const stories=useMemo(()=>{
  const out:{who:Who;post:any}[]=[],had=new Set<string>();
  for(const p of feed){if(p.isPlayerPackage||(p.weeksOut||0)>2)continue;const w=whoOf(game,p);if(had.has(w.id))continue;had.add(w.id);out.push({who:w,post:p});}
  return out.sort((a,b)=>Number(following.includes(b.who.id))-Number(following.includes(a.who.id))).slice(0,12);
 },[feed.length,game.week,following.length]);
 const openProfile=(id:string)=>id==='player'?setTab('profile'):go({name:'igProfile',id});
 const openPost=(p:any)=>go({name:'igPost',id:p.id});

 const body=tab==='home'?<HomeFeed game={game} feed={feed} stories={stories} seen={seen} onStory={i=>setStory(i)} onCompose={()=>setCompose(true)} onBack={back} onProfile={openProfile} onPost={openPost} following={following} onFollow={follow} onShop={()=>go({name:'luxury'})}/>
  :tab==='reels'?<Reels game={game} feed={feed} onBack={()=>setTab('home')} onProfile={openProfile} onPost={openPost} following={following} onFollow={follow} top={insets.top}/>
  :tab==='messages'?<Inbox game={game} onBack={back} onThread={key=>go({name:'dms',id:`instagram:${key}`})} onProfile={openProfile} following={following}/>
  :tab==='search'?<Explore game={game} feed={feed} onBack={back} onPost={openPost} onProfile={openProfile}/>
  :<ProfileScreen game={game} act={act} id="player" onBack={back} onPost={openPost} onCompose={()=>setCompose(true)} following={following} onFollow={follow} onMessage={()=>setTab('messages')} onDeals={()=>go({name:'socialDeals',id:'instagram'})}/>;

 return <View style={{flex:1,backgroundColor:IG.bg}}>
  <PoseRenderer/>
  <View style={{flex:1,paddingTop:tab==='reels'?0:insets.top}}>{body}</View>
  <TabBar game={game} tab={tab} inset={insets.bottom} dms={dms} onTab={setTab} dark={tab==='reels'}/>
  <Composer game={game} act={act} visible={compose} startType={startType} onClose={()=>setCompose(false)} onPosted={onPosted}/>
  <Modal visible={!!posted} transparent animationType="fade" onRequestClose={()=>setPosted(null)}>
   <View style={s.shade}>{posted?<PostedCard result={posted} app="instagram" onDone={donePosted} picture={posted.photo?<Image source={{uri:posted.photo}} resizeMode="cover" style={StyleSheet.absoluteFill}/>:posted.shot&&TIKTOK_SHOT.get(posted.shot)?<TikTokPicture template={TIKTOK_SHOT.get(posted.shot)!} look={null} song="" name={ig(game).name||game.player.name} stickers={false} small/>:null}/>:null}</View>
  </Modal>
  {banner?<DmBanner hold={banner===startBanner} offer={banner} app="instagram" onClose={()=>setBanner(null)} onOpen={key=>{setBanner(null);go({name:'dms',id:`instagram:${key}`});}}/>:null}
  <StoryViewer game={game} list={stories} start={story} onClose={()=>setStory(null)} onSeen={id=>setSeen(x=>({...x,[id]:true}))} onProfile={id=>{setStory(null);openProfile(id);}}/>
 </View>;
}

function TabBar({game,tab,inset,dms,onTab,dark}:{game:any;tab:string;inset:number;dms:number;onTab:(t:any)=>void;dark?:boolean}){
 const item=(k:string,label:string,icon:ReactNode,badge=false)=><Pressable key={k} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected:tab===k}} onPress={()=>{tapHaptic('selection');onTab(k);}} style={s.tab}>
  <View>{icon}{badge?<View style={s.tabDot}/>:null}</View>
 </Pressable>;
 return <View style={[s.tabBar,{paddingBottom:Math.max(8,inset),backgroundColor:dark?'#000':IG.bg}]}>
  {item('home','Home',<Ionicons name={tab==='home'?'home':'home-outline'} size={26} color={IG.ink}/>)}
  {item('reels','Reels',<ReelsIcon on={tab==='reels'}/>)}
  {item('messages',dms?`Messages, ${dms} unread`:'Messages',<Ionicons name={tab==='messages'?'paper-plane':'paper-plane-outline'} size={26} color={IG.ink}/>,dms>0)}
  {item('search','Search',<Ionicons name="search" size={27} color={IG.ink} style={tab==='search'?{fontWeight:'900'}:null}/>)}
  {item('profile','Profile',<View style={[{borderRadius:16,padding:1.5},tab==='profile'&&{borderWidth:2,borderColor:IG.ink,padding:0}]}><Face game={game} who={whoOf(game,{isPlayerPackage:true})} size={27}/></View>)}
 </View>;
}

// ---------- home ----------
type Story={who:Who;post:any};
type Ad={ad:true;id:string;n:number};
function HomeFeed({game,feed,stories,seen,onStory,onCompose,onBack,onProfile,onPost,following,onFollow,onShop}:{game:any;feed:any[];stories:Story[];seen:Record<string,boolean>;onStory:(i:number)=>void;onCompose:()=>void;onBack:()=>void;onProfile:(id:string)=>void;onPost:(p:any)=>void;following:string[];onFollow:(id:string)=>void;onShop:()=>void}){
 // A Sponsored post every few posts, like the real feed: Aurelle, the in-game luxury store.
 const rows=useMemo(()=>{const out:any[]=[];feed.forEach((p,i)=>{out.push(p);if(i%4===2)out.push({ad:true,id:`ad${i}`,n:i} as Ad);});if(feed.length<3)out.push({ad:true,id:'ad0',n:0});return out;},[feed]);
 const me=whoOf(game,{isPlayerPackage:true});
 return <View style={{flex:1}}>
  <View style={s.homeHead}>
   <View style={{flexDirection:'row',alignItems:'center',gap:6,width:70}}><Pressable accessibilityLabel="Close Instagram" hitSlop={10} onPress={onBack}><Ionicons name="chevron-back" size={28} color={IG.ink}/></Pressable><Pressable accessibilityLabel="New post" hitSlop={10} onPress={onCompose}><Ionicons name="add" size={32} color={IG.ink}/></Pressable></View>
   <Wordmark/>
   <View style={{width:70,alignItems:'flex-end'}}><Ionicons name="heart-outline" size={28} color={IG.ink}/>{feed.some(p=>p.isPlayerPackage&&(p.weeksOut||0)<1)?<View style={[s.tabDot,{top:0,right:0,bottom:undefined,left:undefined}]}/>:null}</View>
  </View>
  <FlatList data={rows} keyExtractor={(p:any)=>p.id} showsVerticalScrollIndicator={false} initialNumToRender={3} windowSize={5}
   ListHeaderComponent={<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.stories}>
    <Pressable accessibilityLabel="Your story" onPress={onCompose} style={s.story}>
     <View style={{width:86,height:86,alignItems:'center',justifyContent:'center'}}><Face game={game} who={me} size={78}/><View style={s.storyPlus}><Ionicons name="add" size={18} color="#000"/></View></View>
     <Text numberOfLines={1} style={s.storyName}>Your story</Text>
    </Pressable>
    {stories.map((x,i)=><Pressable key={x.who.id} accessibilityLabel={`${x.who.name}'s story`} onPress={()=>onStory(i)} style={s.story}>
     <Ring size={86} seen={seen[x.who.id]}><Face game={game} who={x.who} size={76}/></Ring>
     <Text translate={false} numberOfLines={1} style={s.storyName}>{x.who.handle}</Text>
    </Pressable>)}
   </ScrollView>}
   ListEmptyComponent={<Text style={s.empty}>Nothing in your feed yet.</Text>}
   renderItem={({item})=>(item as Ad).ad?<AdPost n={(item as Ad).n} onShop={onShop}/>:<FeedPost game={game} p={item} onProfile={onProfile} onPost={onPost} following={following} onFollow={onFollow}/>}/>
 </View>;
}

function PostHead({game,who,sub,right,onProfile,ring}:{game:any;who:Who;sub?:string;right?:ReactNode;onProfile:()=>void;ring?:boolean}){
 return <View style={s.postHead}>
  <Pressable onPress={onProfile} style={{flexDirection:'row',alignItems:'center',flex:1,gap:10}}>
   {ring?<Ring size={40}><Face game={game} who={who} size={34}/></Ring>:<Face game={game} who={who} size={36}/>}
   <View style={{flex:1}}>
    <View style={{flexDirection:'row',alignItems:'center'}}><Text translate={false} numberOfLines={1} style={s.postName}>{who.handle}</Text>{who.verified?<Verified/>:null}</View>
    {sub?<Text numberOfLines={1} style={s.postSub}>{sub}</Text>:null}
   </View>
  </Pressable>
  {right}
 </View>;
}
function Actions({c,liked,onLike,saved,onSave,onComments}:{c:ReturnType<typeof counts>;liked:boolean;onLike:()=>void;saved:boolean;onSave:()=>void;onComments:()=>void}){
 return <View style={s.actions}>
  <Pressable accessibilityLabel="Like" onPress={()=>{tapHaptic('selection');onLike();}} style={s.action}><Ionicons name={liked?'heart':'heart-outline'} size={27} color={liked?IG.red:IG.ink}/><Text style={s.count}>{fmt(c.likes+(liked?1:0))}</Text></Pressable>
  <Pressable accessibilityLabel="Comments" onPress={onComments} style={s.action}><Ionicons name="chatbubble-outline" size={25} color={IG.ink} style={{transform:[{scaleX:-1}]}}/><Text style={s.count}>{fmt(c.comments)}</Text></Pressable>
  <View style={s.action}><Ionicons name="repeat" size={27} color={IG.ink}/><Text style={s.count}>{fmt(c.reposts)}</Text></View>
  <View style={s.action}><Ionicons name="paper-plane-outline" size={25} color={IG.ink}/><Text style={s.count}>{fmt(c.shares)}</Text></View>
  <View style={{flex:1}}/>
  <Pressable accessibilityLabel={saved?'Saved':'Save'} onPress={onSave}><Ionicons name={saved?'bookmark':'bookmark-outline'} size={26} color={IG.ink}/></Pressable>
 </View>;
}
function FeedPost({game,p,onProfile,onPost,following,onFollow}:{game:any;p:any;onProfile:(id:string)=>void;onPost:(p:any)=>void;following:string[];onFollow:(id:string)=>void}){
 const {width}=useWindowDimensions();
 const [liked,setLiked]=useState(false),[saved,setSaved]=useState(false),[more,setMore]=useState(false);
 const who=whoOf(game,p),side=Math.min(width,760),c=counts(p,who.fans);
 const suggested=!who.isPlayer&&!following.includes(who.id)&&seed(`${p.id}sg`)<.35;
 return <View style={{marginBottom:14}}>
  <PostHead game={game} who={who} ring={!who.isPlayer&&(p.weeksOut||0)<1} sub={suggested?'Suggested for you':p.collaborators?.length>1?`with ${p.collaborators[1].name}`:undefined} onProfile={()=>onProfile(who.id)}
   right={<View style={{flexDirection:'row',alignItems:'center',gap:14}}>
    {suggested?<Pressable accessibilityRole="button" onPress={()=>onFollow(who.id)} style={s.followOutline}><Text style={s.followOutlineText}>Follow</Text></Pressable>:null}
    <Pressable accessibilityLabel="More" hitSlop={10} onPress={()=>onPost(p)}><Ionicons name="reorder-two-outline" size={26} color={IG.ink}/></Pressable>
   </View>}/>
  <Pressable onPress={()=>onPost(p)} onLongPress={()=>setLiked(true)} style={{width:side,height:side*1.25,overflow:'hidden'}}><PostPicture game={game} p={p}/></Pressable>
  <Actions c={c} liked={liked} onLike={()=>setLiked(!liked)} saved={saved} onSave={()=>setSaved(!saved)} onComments={()=>onPost(p)}/>
  <Pressable onPress={()=>setMore(!more)} style={{paddingHorizontal:14}}>
   <Text numberOfLines={more?undefined:2} style={s.caption}><Text translate={false} style={s.postName}>{who.handle} </Text>{p.name}</Text>
  </Pressable>
  {c.comments>0?<Pressable onPress={()=>onPost(p)}><Text style={[s.postSub,{paddingHorizontal:14,marginTop:4}]}>View all {fmt(c.comments)} comments</Text></Pressable>:null}
  <Text style={[s.postSub,{paddingHorizontal:14,marginTop:4,fontSize:12}]}>{ago(game,p)}</Text>
 </View>;
}
const ADS=[
 {line:'New season. Same you, just louder. ✨',cta:'Shop now'},
 {line:'The pieces every headliner packs for tour.',cta:'Shop now'},
 {line:'Red carpet ready in one tap. Free delivery this week.',cta:'Shop now'},
 {line:'Rings, watches and the chain from that video. 💎',cta:'Learn more'},
];
function AdPost({n,onShop}:{n:number;onShop:()=>void}){
 const {width}=useWindowDimensions();
 const side=Math.min(width,760),ad=ADS[n%ADS.length],img=IMG.products[(n*3)%IMG.products.length];
 const brand:Who={id:'aurelle',name:'Aurelle',handle:'aurelle',isPlayer:false,verified:true,fans:0};
 return <View style={{marginBottom:14}}>
  <View style={s.postHead}>
   <View style={[s.adLogo]}><Text style={s.adLogoText}>A</Text></View>
   <View style={{flex:1,marginLeft:10}}><View style={{flexDirection:'row',alignItems:'center'}}><Text style={s.postName}>{brand.handle}</Text><Verified/></View><Text style={s.postSub}>Ad</Text></View>
   <Ionicons name="reorder-two-outline" size={26} color={IG.ink}/>
  </View>
  <Pressable onPress={onShop}><Image source={img} resizeMode="cover" style={{width:side,height:side}}/></Pressable>
  <Pressable onPress={onShop} style={s.adCta}><Text style={s.adCtaText}>{ad.cta}</Text><Ionicons name="chevron-forward" size={18} color={IG.ink}/></Pressable>
  <Actions c={{likes:2400+Math.floor(seed(`ad${n}`)*9e4),comments:30+Math.floor(seed(`adc${n}`)*400),reposts:12+Math.floor(seed(`adr${n}`)*200),shares:40+Math.floor(seed(`ads${n}`)*900)}} liked={false} onLike={()=>{}} saved={false} onSave={()=>{}} onComments={onShop}/>
  <Text style={[s.caption,{paddingHorizontal:14}]}><Text style={s.postName}>aurelle </Text>{ad.line}</Text>
 </View>;
}

// ---------- stories ----------
function StoryViewer({game,list,start,onClose,onSeen,onProfile}:{game:any;list:Story[];start:number|null;onClose:()=>void;onSeen:(id:string)=>void;onProfile:(id:string)=>void}){
 const insets=useSafeAreaInsets();
 const [i,setI]=useState(0),[opened,setOpened]=useState<number|null>(null);
 if(start!==opened){setOpened(start);if(start!=null)setI(start);}
 const x=start!=null?list[i]:null;
 const next=()=>{if(x)onSeen(x.who.id);if(i+1<list.length)setI(i+1);else onClose();};
 return <Modal visible={start!=null&&!!x} animationType="fade" onRequestClose={onClose}>
  {x?<View style={{flex:1,backgroundColor:'#000',paddingTop:insets.top,paddingBottom:insets.bottom}}>
   <Pressable accessibilityLabel="Next story" onPress={next} style={{flex:1,borderRadius:10,overflow:'hidden'}}>
    <PostPicture game={game} p={x.post}/>
    <LinearGradient colors={['rgba(0,0,0,.55)','transparent']} style={{position:'absolute',left:0,right:0,top:0,height:120}}/>
    <View style={s.storyBars}>{list.map((_,k)=><View key={k} style={[s.storyBar,{backgroundColor:k<=i?'#fff':'rgba(255,255,255,.35)'}]}/>)}</View>
    <View style={s.storyTop}>
     <Pressable onPress={()=>onProfile(x.who.id)} style={{flexDirection:'row',alignItems:'center',gap:8,flex:1}}><Face game={game} who={x.who} size={32}/><Text translate={false} style={[s.postName,{color:'#fff'}]}>{x.who.handle}</Text><Text style={{color:'rgba(255,255,255,.75)',fontSize:13}}>{short(game,x.post)}</Text></Pressable>
     <Pressable accessibilityLabel="Close" hitSlop={12} onPress={onClose}><Ionicons name="close" size={30} color="#fff"/></Pressable>
    </View>
    <View style={s.storyCaption}><Text style={s.storyCaptionText}>{x.post.name}</Text></View>
   </Pressable>
   <View style={s.storyReply}><View style={s.storyInput}><Text style={{color:'rgba(255,255,255,.8)'}}>Send message</Text></View><Ionicons name="heart-outline" size={28} color="#fff"/><Ionicons name="paper-plane-outline" size={26} color="#fff"/></View>
  </View>:null}
 </Modal>;
}

// ---------- reels ----------
function Reels({game,feed,onBack,onProfile,onPost,following,onFollow,top}:{game:any;feed:any[];onBack:()=>void;onProfile:(id:string)=>void;onPost:(p:any)=>void;following:string[];onFollow:(id:string)=>void;top:number}){
 const [h,setH]=useState(0);
 const list=useMemo(()=>[...feed].sort((a,b)=>seed(`${a.id}reel`)-seed(`${b.id}reel`)),[feed.length]);
 return <View style={{flex:1,backgroundColor:'#000'}} onLayout={e=>setH(e.nativeEvent.layout.height)}>
  {h?<FlatList data={list} keyExtractor={(p:any)=>p.id} pagingEnabled snapToInterval={h} decelerationRate="fast" showsVerticalScrollIndicator={false} windowSize={3} initialNumToRender={1}
   ListEmptyComponent={<View style={{height:h,alignItems:'center',justifyContent:'center'}}><Text style={s.empty}>No reels yet.</Text></View>}
   renderItem={({item:p})=>{const who=whoOf(game,p),c=counts(p,who.fans),follows=who.isPlayer||following.includes(who.id);return <View style={{height:h,overflow:'hidden'}}>
    <Pressable onPress={()=>onPost(p)} style={StyleSheet.absoluteFill}><PostPicture game={game} p={p}/></Pressable>
    <LinearGradient pointerEvents="none" colors={['transparent','rgba(0,0,0,.65)']} style={{position:'absolute',left:0,right:0,bottom:0,height:240}}/>
    <View style={[s.reelHead,{top:top+8}]}><Pressable accessibilityLabel="Back to home" hitSlop={10} onPress={onBack}><Ionicons name="chevron-back" size={28} color="#fff"/></Pressable><Text style={s.reelTitle}>Reels</Text><Ionicons name="chevron-down" size={18} color="#fff"/><View style={{flex:1}}/><Ionicons name="camera-outline" size={28} color="#fff"/></View>
    <View style={s.rail}>
     {([['heart-outline',c.likes],['chatbubble-outline',c.comments],['repeat',c.reposts],['paper-plane-outline',c.shares]] as const).map(([icon,n])=><Pressable key={icon} onPress={icon==='chatbubble-outline'?()=>onPost(p):undefined} style={s.railItem}><Ionicons name={icon} size={30} color="#fff"/><Text style={s.railText}>{fmt(n)}</Text></Pressable>)}
     <Ionicons name="ellipsis-horizontal" size={24} color="#fff"/>
    </View>
    <View style={s.reelFoot}>
     <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
      <Pressable onPress={()=>onProfile(who.id)} style={{flexDirection:'row',alignItems:'center',gap:8}}><Ring size={38}><Face game={game} who={who} size={32}/></Ring><View><View style={{flexDirection:'row',alignItems:'center'}}><Text translate={false} style={[s.postName,{color:'#fff'}]}>{who.handle}</Text>{who.verified?<Verified/>:null}</View>{follows?null:<Text style={{color:'rgba(255,255,255,.8)',fontSize:13}}>Suggested for you</Text>}</View></Pressable>
      {follows?null:<Pressable accessibilityRole="button" onPress={()=>onFollow(who.id)} style={s.reelFollow}><Text style={s.reelFollowText}>Follow</Text></Pressable>}
     </View>
     <Text numberOfLines={2} style={[s.caption,{color:'#fff',marginTop:8}]}>{p.name}</Text>
     <View style={s.audio}><Ionicons name="musical-notes" size={13} color="#fff"/><Text numberOfLines={1} style={{color:'#fff',fontSize:13}}>{who.handle} · Original audio</Text></View>
    </View>
   </View>;}}/>:null}
 </View>;
}

// ---------- messages ----------
function Inbox({game,onBack,onThread,onProfile,following}:{game:any;onBack:()=>void;onThread:(key:number)=>void;onProfile:(id:string)=>void;following:string[]}){
 const rows=dmRows(game,'instagram');
 const me=whoOf(game,{isPlayerPackage:true});
 const [q,setQ]=useState('');
 const taken=new Set(rows.map(r=>r.name));
 const artists=(game.npcs||[]).filter((n:any)=>n.role==='Artiste');
 const suggestions=[...artists.filter((n:any)=>following.includes(String(n.id))),...artists.filter((n:any)=>!following.includes(String(n.id))).sort((a:any,b:any)=>(b.fans||0)-(a.fans||0))]
  .filter((n:any)=>!taken.has(n.name)&&(!q.trim()||n.name.toLowerCase().includes(q.trim().toLowerCase()))).slice(0,q.trim()?20:6);
 const shown=q.trim()?rows.filter(r=>r.name.toLowerCase().includes(q.trim().toLowerCase())):rows;
 return <View style={{flex:1}}>
  <View style={s.inboxHead}>
   <Pressable accessibilityLabel="Close Instagram" hitSlop={10} onPress={onBack} style={{position:'absolute',left:14}}><Ionicons name="chevron-back" size={28} color={IG.ink}/></Pressable>
   <Text translate={false} style={s.userTitle}>{me.handle}</Text><Ionicons name="chevron-down" size={18} color={IG.ink}/>
   <Ionicons name="create-outline" size={28} color={IG.ink} style={{position:'absolute',right:16}}/>
  </View>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom:20}}>
   <View style={s.searchBar}><Ionicons name="search" size={20} color={IG.muted}/><TextInput accessibilityLabel="Search messages" value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={IG.muted} style={s.searchInput}/></View>
   <View style={{paddingHorizontal:16,paddingTop:28,width:170,alignItems:'center'}}>
    <View style={s.noteBubble}><Text style={s.noteText}>Your thoughts go here...</Text></View>
    <Face game={game} who={me} size={88}/>
    <Text style={[s.postSub,{marginTop:6}]}>Your note</Text>
   </View>
   <View style={s.sectionRow}><View style={{flexDirection:'row',alignItems:'center',gap:6}}><Text style={s.section}>Messages</Text><Ionicons name="notifications-off-outline" size={18} color={IG.ink}/></View><Text style={s.requests}>Requests</Text></View>
   {shown.length?null:<Text style={[s.postSub,{paddingHorizontal:16,paddingVertical:10}]}>{q.trim()?'No messages match.':'No messages yet. When someone in the industry slides into your DMs with an offer, it shows up here.'}</Text>}
   {shown.map(r=><Pressable key={r.key} onPress={()=>{tapHaptic('selection');onThread(r.key);}} style={({pressed})=>[s.dmRow,pressed&&{backgroundColor:'#15191e'}]}>
    <Avatar name={r.name} celebId={r.celebId} size={58}/>
    <View style={{flex:1}}>
     <Text translate={false} numberOfLines={1} style={[s.dmName,r.unread&&{fontWeight:'700'}]}>{r.name}</Text>
     <Text numberOfLines={1} style={[s.dmPreview,r.unread&&{color:IG.ink,fontWeight:'600'}]}>{r.booked&&!r.unread?'Sent':r.preview}<Text style={{color:IG.muted,fontWeight:'400'}}> · {r.unread?'now':'1w'}</Text></Text>
    </View>
    {r.unread?<View style={s.blueDot}/>:<Ionicons name="camera-outline" size={26} color={IG.muted}/>}
   </Pressable>)}
   {suggestions.length?<Text style={[s.section,{paddingHorizontal:16,paddingTop:22,paddingBottom:8}]}>Suggestions</Text>:null}
   {suggestions.map((n:any)=><Pressable key={n.id} onPress={()=>onProfile(String(n.id))} style={({pressed})=>[s.dmRow,pressed&&{backgroundColor:'#15191e'}]}>
    <Avatar name={n.name} celebId={n.celebId} size={58}/>
    <View style={{flex:1}}><Text translate={false} numberOfLines={1} style={s.dmName}>{igHandle(n.name)}</Text><Text style={s.dmPreview}>Tap to chat</Text></View>
   </Pressable>)}
  </ScrollView>
 </View>;
}

// ---------- explore ----------
function Explore({game,feed,onBack,onPost,onProfile}:{game:any;feed:any[];onBack:()=>void;onPost:(p:any)=>void;onProfile:(id:string)=>void}){
 const {width}=useWindowDimensions();
 const [q,setQ]=useState('');
 const side=Math.min(width,760),tile=(side-4)/3;
 const people=q.trim()?[{id:'player',name:ig(game).name||game.player.name,celebId:null,fans:A.instagramFollowers(game),handle:ig(game).username},...(game.npcs||[]).map((n:any)=>({id:String(n.id),name:n.name,celebId:n.celebId,fans:n.fans||0,handle:igHandle(n.name)}))]
  .filter((n:any)=>n.name.toLowerCase().includes(q.trim().toLowerCase())||String(n.handle).includes(q.trim().toLowerCase())).slice(0,30):[];
 const posts=useMemo(()=>[...feed].sort((a,b)=>likesOf(b)-likesOf(a)),[feed.length]);
 return <View style={{flex:1}}>
  <View style={{flexDirection:'row',alignItems:'center',paddingLeft:10,marginTop:6}}><Pressable accessibilityLabel="Close Instagram" hitSlop={10} onPress={onBack}><Ionicons name="chevron-back" size={28} color={IG.ink}/></Pressable><View style={[s.searchBar,{flex:1,marginLeft:6}]}><Ionicons name="search" size={20} color={IG.muted}/><TextInput accessibilityLabel="Search" value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={IG.muted} style={s.searchInput}/>{q?<Pressable onPress={()=>setQ('')}><Ionicons name="close-circle" size={18} color={IG.muted}/></Pressable>:null}</View></View>
  {q.trim()?<ScrollView keyboardShouldPersistTaps="handled">{people.map((n:any)=><Pressable key={n.id} onPress={()=>onProfile(n.id)} style={s.dmRow}>
    {n.id==='player'?<Face game={game} who={whoOf(game,{isPlayerPackage:true})} size={50}/>:<Avatar name={n.name} celebId={n.celebId} size={50}/>}
    <View style={{flex:1}}><Text translate={false} style={s.dmName}>{n.handle}</Text><Text style={s.dmPreview}>{n.name} · {fmt(n.fans)} followers</Text></View>
   </Pressable>)}{people.length?null:<Text style={s.empty}>No results.</Text>}</ScrollView>
  :<FlatList data={posts} numColumns={3} keyExtractor={(p:any)=>p.id} contentContainerStyle={{gap:2,paddingTop:8}} columnWrapperStyle={{gap:2}} windowSize={5}
    ListEmptyComponent={<Text style={s.empty}>Nothing to explore yet.</Text>}
    renderItem={({item:p,index})=><Pressable onPress={()=>onPost(p)} style={{width:tile,height:tile*1.33,overflow:'hidden',backgroundColor:'#111'}}><PostPicture game={game} p={p} small/>{index%3===1?<View style={s.tileIcon}><ReelsIcon size={18} color="#fff"/></View>:null}</Pressable>}/>}
 </View>;
}

// ---------- profile (yours and other artists') ----------
function ProfileScreen({game,act,id,onBack,onPost,onCompose,following,onFollow,onMessage,showBack,onDeals}:{game:any;act:P['act'];id:string;onBack:()=>void;onPost:(p:any)=>void;onCompose?:()=>void;following:string[];onFollow:(id:string)=>void;onMessage:()=>void;showBack?:boolean;onDeals?:()=>void}){
 const {width}=useWindowDimensions();
 const isPlayer=id==='player',who=isPlayer?whoOf(game,{isPlayerPackage:true}):npcWho(game,id);
 const npc=isPlayer?null:(game.npcs||[]).find((n:any)=>String(n.id)===id);
 const posts=(A.instagramFeed(game) as any[]).filter(p=>isPlayer?p.isPlayerPackage:p.collaborators.some((c:any)=>String(c.id)===id));
 const followers=isPlayer?A.instagramFollowers(game):Math.floor(npc?.fans||0);
 const followingCount=isPlayer?following.length:80+Math.floor(seed(`${id}fg`)*900);
 const bio=isPlayer?(ig(game).bio??defaultBio(game)):inVice(game)&&!npc?'Miami 🎥':`${npc?.genre||'Pop'} ${npc?.role==='Artiste'||!npc?.role?'artist':String(npc.role).toLowerCase()} 🎤`;
 const [tab,setTab]=useState<'grid'|'reels'|'reposts'|'tagged'>('grid'),[edit,setEdit]=useState(false),[menu,setMenu]=useState(false),[confirm,setConfirm]=useState(false);
 const side=Math.min(width,760),tile=(side-4)/3;
 const views=posts.reduce((t,p)=>t+(p.weeklySales||[]).slice(-4).reduce((a:number,x:number)=>a+x,0),0)*2+Math.round(followers*.06);
 const shown=tab==='grid'?posts:tab==='reels'?posts.filter((_,i)=>i%2===0):[];
 const header=<View>
  <View style={s.profTop}>
   {isPlayer&&!showBack?<View style={{flexDirection:'row',alignItems:'center',gap:6}}><Pressable accessibilityLabel="Close Instagram" hitSlop={10} onPress={onBack}><Ionicons name="chevron-back" size={28} color={IG.ink}/></Pressable><Pressable accessibilityLabel="New post" hitSlop={10} onPress={onCompose}><Ionicons name="add" size={32} color={IG.ink}/></Pressable></View>:<Pressable accessibilityLabel="Back" hitSlop={10} onPress={onBack}><Ionicons name="chevron-back" size={30} color={IG.ink}/></Pressable>}
   <View style={{flexDirection:'row',alignItems:'center',gap:4}}><Text translate={false} numberOfLines={1} style={s.userTitle}>{who.handle}</Text>{who.verified?<Verified size={16}/>:null}{isPlayer?<Ionicons name="chevron-down" size={18} color={IG.ink}/>:null}</View>
   {isPlayer?<View style={{flexDirection:'row',gap:20}}><Ionicons name="at-outline" size={28} color={IG.ink}/><Pressable accessibilityLabel="Menu" hitSlop={10} onPress={()=>setMenu(true)}><Ionicons name="menu-outline" size={30} color={IG.ink}/></Pressable></View>
    :<View style={{flexDirection:'row',gap:20}}><Ionicons name="notifications-outline" size={26} color={IG.ink}/><Ionicons name="ellipsis-horizontal" size={26} color={IG.ink}/></View>}
  </View>
  <View style={s.profRow}>
   <Pressable disabled={!isPlayer} accessibilityLabel="Change profile photo" onPress={()=>setEdit(true)}>
    {isPlayer?<View style={s.noteSmall}><Text style={s.noteText}>Note...</Text></View>:null}
    <Face game={game} who={who} size={92}/>
    {isPlayer?<View style={s.avatarPlus}><Ionicons name="add" size={18} color="#000"/></View>:null}
   </Pressable>
   <View style={{flex:1,marginLeft:20}}>
    <Text translate={false} style={s.displayName}>{who.name}</Text>
    <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:6,paddingRight:8}}>
     {[[posts.length,'posts'],[followers,'followers'],[followingCount,'following']].map(([n,l])=><View key={String(l)}><Text style={s.statNum}>{fmt(Number(n))}</Text><Text style={s.statLabel}>{l}</Text></View>)}
    </View>
   </View>
  </View>
  <View style={{paddingHorizontal:16,gap:4}}>
   {bio?<Text style={s.bio}>{bio}</Text>:null}
   <View style={{flexDirection:'row',alignItems:'center',gap:6}}><Ionicons name="link" size={16} color={IG.link} style={{transform:[{rotate:'-45deg'}]}}/><Text translate={false} style={s.link}>essential.fm/{who.handle}</Text></View>
  </View>
  {isPlayer?<>
   <Pressable onPress={onCompose} style={s.banners}><Ionicons name="add" size={18} color={IG.ink}/><Text style={s.bannersText}>Add banners</Text></Pressable>
   <View style={s.dashboard}><Text style={s.dashTitle}>Your dashboard</Text><View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:3}}><Ionicons name="trending-up" size={16} color="#4CD964"/><Text style={s.dashSub}>{fmt(views)} views in the last 30 days.</Text></View></View>
   {onDeals?<DealsRow game={game} app="instagram" onPress={onDeals}/>:null}
   <View style={s.profButtons}>
    <Pressable accessibilityRole="button" onPress={()=>setEdit(true)} style={[s.grey,{flex:1}]}><Text style={s.greyText}>Edit profile</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={onCompose} style={[s.grey,{flex:1}]}><Text style={s.greyText}>Share profile</Text></Pressable>
    <View style={[s.grey,{width:44}]}><Ionicons name="person-add-outline" size={18} color={IG.ink}/></View>
   </View>
  </>:<View style={[s.profButtons,{marginTop:14}]}>
   {following.includes(id)?<Pressable accessibilityRole="button" onPress={()=>onFollow(id)} style={[s.grey,{flex:1,flexDirection:'row',gap:4}]}><Text style={s.greyText}>Following</Text><Ionicons name="chevron-down" size={14} color={IG.ink}/></Pressable>
    :<Pressable accessibilityRole="button" onPress={()=>onFollow(id)} style={[s.grey,{flex:1,backgroundColor:IG.blue}]}><Text style={[s.greyText,{color:'#fff'}]}>Follow</Text></Pressable>}
   <Pressable accessibilityRole="button" onPress={onMessage} style={[s.grey,{flex:1}]}><Text style={s.greyText}>Message</Text></Pressable>
   <View style={[s.grey,{width:44}]}><Ionicons name="person-add-outline" size={18} color={IG.ink}/></View>
  </View>}
  <View style={s.profTabs}>
   {([['grid','apps'],['reels',null],['reposts','repeat'],['tagged','person-circle-outline']] as const).map(([k,icon])=><Pressable key={k} accessibilityRole="tab" accessibilityLabel={k} onPress={()=>setTab(k)} style={[s.profTab,tab===k&&s.profTabOn]}>
    {icon?<Ionicons name={icon as any} size={k==='grid'?26:27} color={tab===k?IG.ink:IG.muted}/>:<ReelsIcon size={27} color={tab===k?IG.ink:IG.muted}/>}
   </Pressable>)}
  </View>
 </View>;
 return <View style={{flex:1}}>
  <FlatList data={shown} key={tab} numColumns={3} keyExtractor={(p:any)=>p.id} ListHeaderComponent={header} columnWrapperStyle={{gap:2}} contentContainerStyle={{gap:2,paddingBottom:20}} windowSize={5}
   ListEmptyComponent={<View style={{alignItems:'center',padding:40,gap:8}}>
    <Ionicons name={tab==='tagged'?'person-circle-outline':tab==='reposts'?'repeat':'camera-outline'} size={48} color={IG.muted}/>
    <Text style={s.emptyTitle}>{tab==='tagged'?'Photos and videos of you':tab==='reposts'?'No reposts yet':isPlayer?'Share your first post':'No posts yet'}</Text>
    {isPlayer&&tab==='grid'?<Pressable onPress={onCompose}><Text style={{color:IG.blue,fontWeight:'600'}}>Create a post</Text></Pressable>:null}
   </View>}
   renderItem={({item:p})=><Pressable onPress={()=>onPost(p)} style={{width:tile,height:tile*1.33,overflow:'hidden',backgroundColor:'#111'}}><PostPicture game={game} p={p} small/>{tab==='reels'||seed(`${p.id}v`)<.4?<View style={s.tileIcon}><ReelsIcon size={18} color="#fff"/></View>:null}</Pressable>}/>
  {isPlayer?<EditProfile game={game} act={act} visible={edit} onClose={()=>setEdit(false)}/>:null}
  <Sheet visible={menu} onClose={()=>{setMenu(false);setConfirm(false);}}>
   {confirm?<>
    <Text style={s.sheetTitle}>Delete all your posts?</Text>
    <Text style={[s.postSub,{textAlign:'center',paddingHorizontal:24,marginBottom:12}]}>This can't be undone.</Text>
    <SheetRow label="Delete all" danger onPress={()=>{act(g=>{for(const p of (A.instagramFeed(g) as any[]).filter(x=>x.isPlayerPackage))A.deletePost(g,p.id);});setConfirm(false);setMenu(false);}}/>
    <SheetRow label="Cancel" onPress={()=>setConfirm(false)}/>
   </>:<>
    <SheetRow icon="create-outline" label="Edit profile" onPress={()=>{setMenu(false);setTimeout(()=>setEdit(true),Platform.OS==='ios'?500:0);}}/>
    {posts.length?<SheetRow icon="trash-outline" danger label="Clear all posts" onPress={()=>setConfirm(true)}/>:null}
    <SheetRow icon="close-outline" label="Cancel" onPress={()=>setMenu(false)}/>
   </>}
  </Sheet>
 </View>;
}
export const defaultBio=(game:any)=>inVice(game)?'Miami 🎥 Live most nights':`${game.player?.genre||'Pop'} artist 🎤 New music on the way`;

function EditProfile({game,act,visible,onClose}:{game:any;act:P['act'];visible:boolean;onClose:()=>void}){
 const insets=useSafeAreaInsets();
 const cur=ig(game);
 const [form,setForm]=useState({name:'',username:'',bio:'',picture:null as string|null}),[open,setOpen]=useState(false),[err,setErr]=useState('');
 if(visible!==open){setOpen(visible);if(visible){setForm({name:cur.name||game.player.name,username:cur.username||igHandle(game.player.name),bio:cur.bio??defaultBio(game),picture:cur.picture||null});setErr('');}}
 const save=()=>{const username=igHandle(form.username);if(!username){setErr('Pick a username.');return;}if(!form.name.trim()){setErr('Add your name.');return;}
  if(act(g=>{g.instagram={...(g.instagram||{}),name:form.name.trim(),username,bio:form.bio.trim(),picture:form.picture};}))onClose();};
 const field=(label:string,key:'name'|'username'|'bio',extra:any={})=><View style={s.editField}><Text style={s.editLabel}>{label}</Text><TextInput accessibilityLabel={label} value={form[key]} onChangeText={(v:string)=>setForm(f=>({...f,[key]:key==='username'?v.toLowerCase().replace(/\s+/g,''):v}))} placeholderTextColor={IG.muted} style={s.editInput} {...extra}/></View>;
 return <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
  <View style={{flex:1,backgroundColor:IG.bg,paddingTop:insets.top,paddingBottom:insets.bottom}}>
   <View style={s.editHead}><Pressable hitSlop={10} onPress={onClose}><Text style={{color:IG.ink,fontSize:16}}>Cancel</Text></Pressable><Text style={s.userTitle}>Edit profile</Text><Pressable hitSlop={10} onPress={save}><Text style={{color:IG.blue,fontSize:16,fontWeight:'700'}}>Done</Text></Pressable></View>
   <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:14}}>
    <View style={{alignItems:'center',gap:10,marginBottom:6}}>
     <Avatar name={game.player.name} uri={form.picture} size={96}/>
     <View style={{flexDirection:'row',gap:18}}>
      <Pressable onPress={async()=>{try{const u=await pickPhoto([1,1],300);if(u)setForm(f=>({...f,picture:u}));}catch(e:any){setErr(String(e?.message||e));}}}><Text style={{color:IG.blue,fontWeight:'600'}}>Edit picture</Text></Pressable>
      {form.picture?<Pressable onPress={()=>setForm(f=>({...f,picture:null}))}><Text style={{color:IG.muted,fontWeight:'600'}}>Use my character</Text></Pressable>:null}
     </View>
    </View>
    {field('Name','name')}
    {field('Username','username',{autoCapitalize:'none',autoCorrect:false})}
    {field('Bio','bio',{multiline:true})}
    {err?<Text style={{color:IG.red}}>{err}</Text>:null}
   </ScrollView>
  </View>
 </Modal>;
}

// ---------- new post ----------
// Two steps, like choosing an action on the map: first what you're posting (each kind an illustration of you doing it),
// then which of its pictures to share (illustrations made for that kind of post, or your own photo) and the caption.
function Composer({game,act,visible,startType,onClose,onPosted}:{game:any;act:P['act'];visible:boolean;startType?:string;onClose:()=>void;onPosted:(r:any)=>void}){
 const insets=useSafeAreaInsets();
 const {width}=useWindowDimensions();
 const types=useMemo(()=>postTypesFor(game,'instagram'),[visible,game.week,game.energy.current]);
 const tier=tierFor(A.instagramFollowers(game)/4),me=ig(game).name||game.player.name;
 const [typeId,setTypeId]=useState(''),[shot,setShot]=useState<string|null>(null);
 const [photo,setPhoto]=useState<string|null>(null),[caption,setCaption]=useState(''),[open,setOpen]=useState(false),[err,setErr]=useState('');
 const type=types.find(t=>t.id===typeId);
 const choose=(id:string)=>{setTypeId(id);setShot(postShots(id,tier)[0]?.id||null);setPhoto(null);setCaption('');setErr('');};
 if(visible!==open){setOpen(visible);if(visible){if(startType)choose(startType);else setTypeId('');}}
 const template=shot?TIKTOK_SHOT.get(shot):undefined;
 const side=Math.min(width,520)-32;
 const share=()=>{
  if(!type)return;
  if(game.energy.current<type.energy){setErr(`This post takes ${type.energy} energy. You have ${game.energy.current}.`);return;}
  const pic=photo,tpl=template?.id;
  const r=act(g=>{const out=SO.socialPost(g,'instagram',type.id,{caption});const rel=g.packages.released.find((x:any)=>x.id===out.postId);if(rel&&pic)rel.cover=pic;else if(rel&&tpl)rel.template=tpl;return out;});
  if(r&&typeof r==='object'){onClose();onPosted({...(r as any),photo:pic,shot:tpl});}
 };
 const off=!type||!!type.wait||!!type.locked||game.energy.current<(type?.energy||0);
 return <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
  <View style={{flex:1,backgroundColor:IG.bg,paddingTop:insets.top,paddingBottom:insets.bottom}}>
   {!type?<>
    <View style={s.editHead}><Pressable accessibilityLabel="Close" hitSlop={10} onPress={onClose}><Ionicons name="close" size={30} color={IG.ink}/></Pressable><Text style={s.userTitle}>New post</Text><View style={{width:30}}/></View>
    <ScrollView contentContainerStyle={{paddingBottom:24}}>
     <Text style={s.composeTitle}>What are you posting?</Text>
     <Text style={s.composeHint}>⚡ {game.energy.current} energy</Text>
     <PostTypeGrid game={game} types={types} onPick={t=>choose(t.id)} app="instagram" name={me}/>
    </ScrollView>
   </>:<>
    <View style={s.editHead}><Pressable accessibilityLabel="Back" hitSlop={10} onPress={()=>startType?onClose():setTypeId('')}><Ionicons name="chevron-back" size={30} color={IG.ink}/></Pressable><Text style={s.userTitle}>{type.name}</Text><Pressable accessibilityRole="button" accessibilityState={{disabled:off}} hitSlop={10} onPress={share}><Text style={{color:off?IG.muted:IG.blue,fontSize:16,fontWeight:'700'}}>Share</Text></Pressable></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingVertical:16,gap:14}}>
     <View style={{alignItems:'center'}}>
      <View style={{width:side,height:side*1.25,borderRadius:6,overflow:'hidden',backgroundColor:'#000'}}>
       {photo?<Image source={{uri:photo}} resizeMode="cover" style={StyleSheet.absoluteFill}/>:template?<TikTokPicture template={template} look={null} song="" name={me} stickers={false}/>:null}
      </View>
     </View>
     <ShotStrip type={type.id} tier={tier} value={shot} photo={photo} app="instagram" name={me} onPick={x=>{setPhoto(null);setShot(x.id);}}
      onPhoto={async()=>{try{const u=await pickPhoto([4,5],480);if(u)setPhoto(u);}catch(e:any){setErr(String(e?.message||e));}}}/>
     <View style={{paddingHorizontal:16,gap:14}}>
      <TextInput accessibilityLabel="Caption" value={caption} onChangeText={setCaption} placeholder={type.caption||'Add a caption...'} placeholderTextColor={IG.muted} multiline style={[s.editInput,{minHeight:72,textAlignVertical:'top'}]}/>
      <Pressable onPress={()=>{try{setCaption(A.suggestCaption(game));}catch{}}} style={{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:6}}><Ionicons name="sparkles-outline" size={16} color={IG.blue}/><Text style={{color:IG.blue,fontWeight:'600'}}>Suggest a caption</Text></Pressable>
      <PostTypeDetail game={game} type={type} app="instagram"/>
      {err?<Text style={{color:IG.red}}>{err}</Text>:null}
     </View>
    </ScrollView>
   </>}
  </View>
 </Modal>;
}

// ---------- sheets ----------
function Sheet({visible,onClose,children}:{visible:boolean;onClose:()=>void;children:ReactNode}){
 const insets=useSafeAreaInsets();
 return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
  <View style={{flex:1,justifyContent:'flex-end'}}>
   <Pressable accessibilityLabel="Close" style={[StyleSheet.absoluteFill,{backgroundColor:'rgba(0,0,0,.55)'}]} onPress={onClose}/>
   <View style={[s.sheet,{paddingBottom:Math.max(12,insets.bottom)}]}><View style={s.grabber}/>{children}</View>
  </View>
 </Modal>;
}
function SheetRow({icon,label,onPress,danger}:{icon?:any;label:string;onPress:()=>void;danger?:boolean}){
 return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>[s.sheetRow,pressed&&{backgroundColor:'#2f3338'}]}>
  {icon?<Ionicons name={icon} size={24} color={danger?IG.red:IG.ink}/>:null}<Text style={{color:danger?IG.red:IG.ink,fontSize:16,fontWeight:danger?'600':'400'}}>{label}</Text>
 </Pressable>;
}

// ---------- routes: another artist's profile, and a single post with its comments ----------
export function InstagramProfile({game,act,go,back,id}:P&{id:string}){
 const insets=useSafeAreaInsets();
 const following:string[]=ig(game).followingIds||[];
 const follow=(x:string)=>act(g=>{const list:string[]=g.instagram.followingIds||[];g.instagram.followingIds=list.includes(x)?list.filter(y=>y!==x):[...list,x];});
 return <View style={{flex:1,backgroundColor:IG.bg,paddingTop:insets.top}}>
  <ProfileScreen game={game} act={act} id={id} showBack onBack={back} onPost={p=>go({name:'igPost',id:p.id})} following={following} onFollow={follow} onMessage={()=>{lastTab='messages';back();}}/>
 </View>;
}

const AGO=['1m','5m','12m','34m','1h','2h','3h','5h','8h','12h','1d','2d'];
export function InstagramPost({game,act,go,back,id}:P&{id:string}){
 const insets=useSafeAreaInsets();
 const {width}=useWindowDimensions();
 const p=(A.instagramFeed(game) as any[]).find(x=>x.id===id);
 const [mine,setMine]=useState<any[]>([]),[text,setText]=useState(''),[liked,setLiked]=useState(false),[saved,setSaved]=useState(false),[menu,setMenu]=useState(false),[confirm,setConfirm]=useState(false);
 const scroller=useRef<any>(null);
 if(!p)return <View style={{flex:1,backgroundColor:IG.bg,paddingTop:insets.top}}><View style={s.editHead}><Pressable accessibilityLabel="Back" onPress={back}><Ionicons name="chevron-back" size={30} color={IG.ink}/></Pressable><Text style={s.userTitle}>Post</Text><View style={{width:30}}/></View><Text style={s.empty}>Post not found</Text></View>;
 const who=whoOf(game,p),c=counts(p,who.fans),side=Math.min(width,760);
 const comments=(A.fanComments(game,p.id,c.likes) as any[]).map((x:any,i:number)=>({...x,time:AGO[Math.floor(seed(x.id)*AGO.length)],replies:seed(`${x.id}r`)>.7?Math.floor(seed(`${x.id}n`)*20)+1:0,key:i}));
 const me=whoOf(game,{isPlayerPackage:true});
 return <View style={{flex:1,backgroundColor:IG.bg,paddingTop:insets.top,paddingBottom:insets.bottom}}>
  <View style={s.editHead}><Pressable accessibilityLabel="Back" hitSlop={10} onPress={back}><Ionicons name="chevron-back" size={30} color={IG.ink}/></Pressable><Text style={s.userTitle}>Posts</Text><View style={{width:30}}/></View>
  <ScrollView ref={scroller} keyboardShouldPersistTaps="handled">
   <PostHead game={game} who={who} onProfile={()=>who.isPlayer?(lastTab='profile',back()):go({name:'igProfile',id:who.id})}
    right={<Pressable accessibilityLabel="Post options" hitSlop={10} onPress={()=>setMenu(true)}><Ionicons name="ellipsis-horizontal" size={22} color={IG.ink}/></Pressable>}/>
   <Pressable onLongPress={()=>setLiked(true)} style={{width:side,height:side*1.25,overflow:'hidden'}}><PostPicture game={game} p={p}/></Pressable>
   <Actions c={c} liked={liked} onLike={()=>setLiked(!liked)} saved={saved} onSave={()=>setSaved(!saved)} onComments={()=>scroller.current?.scrollToEnd?.()}/>
   <Text style={[s.caption,{paddingHorizontal:14}]}><Text translate={false} style={s.postName}>{who.handle} </Text>{p.name||'Untitled post'}</Text>
   {p.collaborators?.length?<Text style={[s.postSub,{paddingHorizontal:14,marginTop:4}]}>with {p.collaborators.map((x:any)=>x.name).join(', ')}</Text>:null}
   <Text style={[s.postSub,{paddingHorizontal:14,marginTop:4,fontSize:12}]}>{ago(game,p)}</Text>
   <View style={{height:StyleSheet.hairlineWidth,backgroundColor:IG.line,marginVertical:12}}/>
   <Text style={[s.section,{paddingHorizontal:14,marginBottom:8,textAlign:'center'}]}>Comments</Text>
   {[...mine,...comments].map((x:any)=><View key={x.id} style={s.comment}>
    <Avatar name={x.name} size={34}/>
    <View style={{flex:1}}>
     <Text style={{color:IG.ink,fontSize:13}}><Text style={{fontWeight:'700'}}>{x.name} </Text><Text style={{color:IG.muted}}>{x.time}</Text></Text>
     <Text style={{color:IG.ink,fontSize:14,marginTop:2}}>{x.content}</Text>
     <Text style={{color:IG.muted,fontSize:12,marginTop:4,fontWeight:'600'}}>Reply{x.replies?`   ·   View ${x.replies} more replies`:''}</Text>
    </View>
    <View style={{alignItems:'center'}}><Ionicons name="heart-outline" size={16} color={IG.muted}/><Text style={{color:IG.muted,fontSize:11}}>{fmt(x.likes)}</Text></View>
   </View>)}
  </ScrollView>
  <View style={s.addComment}>
   <Face game={game} who={me} size={34}/>
   <TextInput accessibilityLabel="Add a comment" style={[s.searchInput,{flex:1}]} placeholder={`Add a comment for ${who.handle}...`} placeholderTextColor={IG.muted} value={text} onChangeText={setText}/>
   <Pressable accessibilityRole="button" onPress={()=>{if(!text.trim())return;setMine([...mine,{id:`mine-${mine.length}`,name:me.handle,content:text.trim(),likes:0,time:'now',replies:0}]);setText('');}}><Text style={{color:text.trim()?IG.blue:'#2b5a85',fontWeight:'700'}}>Post</Text></Pressable>
  </View>
  <Sheet visible={menu} onClose={()=>{setMenu(false);setConfirm(false);}}>
   {confirm?<>
    <Text style={s.sheetTitle}>Delete post?</Text>
    <SheetRow label="Delete" danger onPress={()=>{setMenu(false);if(act(g=>A.deletePost(g,p.id)))back();}}/>
    <SheetRow label="Cancel" onPress={()=>setConfirm(false)}/>
   </>:<>
    {p.isPlayerPackage?<SheetRow icon="trash-outline" danger label="Delete" onPress={()=>setConfirm(true)}/>:<SheetRow icon="person-outline" label="About this account" onPress={()=>{setMenu(false);go({name:'igProfile',id:who.id});}}/>}
    <SheetRow icon="close-outline" label="Cancel" onPress={()=>setMenu(false)}/>
   </>}
  </Sheet>
 </View>;
}

const s=StyleSheet.create({
 composeTitle:{color:IG.ink,fontSize:22,fontWeight:'800',paddingHorizontal:16,marginTop:14},
 composeHint:{color:IG.muted,fontSize:13,lineHeight:18,paddingHorizontal:16,marginTop:4,marginBottom:14},
 shade:{flex:1,backgroundColor:'rgba(0,0,0,.6)',alignItems:'center',justifyContent:'center',padding:20},
 composeLabel:{color:IG.ink,fontSize:15,fontWeight:'700'},
 wordmark:{color:IG.ink,fontSize:38,lineHeight:46,marginTop:4},
 homeHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:14,height:54},
 stories:{paddingHorizontal:8,paddingTop:4,paddingBottom:12,gap:6},
 story:{width:92,alignItems:'center',gap:5},
 storyName:{color:IG.ink,fontSize:12,maxWidth:88},
 storyPlus:{position:'absolute',right:-2,bottom:-2,width:28,height:28,borderRadius:14,backgroundColor:'#fff',borderWidth:3,borderColor:IG.bg,alignItems:'center',justifyContent:'center'},
 postHead:{flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingVertical:10},
 postName:{color:IG.ink,fontSize:14,fontWeight:'700'},
 postSub:{color:IG.muted,fontSize:13},
 followOutline:{borderWidth:1,borderColor:'#5a5a5a',borderRadius:9,paddingHorizontal:14,paddingVertical:6},
 followOutlineText:{color:IG.ink,fontWeight:'700',fontSize:14},
 actions:{flexDirection:'row',alignItems:'center',paddingHorizontal:14,paddingTop:10,paddingBottom:6,gap:16},
 action:{flexDirection:'row',alignItems:'center',gap:5},
 count:{color:IG.ink,fontSize:14,fontWeight:'600'},
 caption:{color:IG.ink,fontSize:14,lineHeight:19},
 adLogo:{width:36,height:36,borderRadius:18,backgroundColor:'#b9894e',alignItems:'center',justifyContent:'center'},
 adLogoText:{color:'#fff',fontWeight:'800',fontSize:17,fontStyle:'italic'},
 adCta:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:14,paddingVertical:12,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:IG.line},
 adCtaText:{color:IG.ink,fontWeight:'700',fontSize:14},
 empty:{color:IG.muted,textAlign:'center',padding:40},
 tabBar:{flexDirection:'row',borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:IG.line,paddingTop:10},
 tab:{flex:1,alignItems:'center',justifyContent:'center',height:34},
 tabDot:{position:'absolute',right:-3,bottom:-1,width:8,height:8,borderRadius:4,backgroundColor:IG.red},
 storyBars:{position:'absolute',top:8,left:8,right:8,flexDirection:'row',gap:3},
 storyBar:{flex:1,height:2.5,borderRadius:2},
 storyTop:{position:'absolute',top:20,left:12,right:12,flexDirection:'row',alignItems:'center'},
 storyCaption:{position:'absolute',left:24,right:24,top:'62%',alignItems:'center'},
 storyCaptionText:{backgroundColor:'rgba(0,0,0,.55)',color:'#fff',fontWeight:'700',fontSize:16,paddingHorizontal:10,paddingVertical:6,borderRadius:8,overflow:'hidden',textAlign:'center'},
 storyReply:{flexDirection:'row',alignItems:'center',gap:16,paddingHorizontal:12,paddingVertical:10},
 storyInput:{flex:1,height:44,borderRadius:22,borderWidth:1,borderColor:'rgba(255,255,255,.6)',justifyContent:'center',paddingHorizontal:16},
 reelHead:{position:'absolute',left:16,right:16,flexDirection:'row',alignItems:'center',gap:4},
 reelTitle:{color:'#fff',fontSize:22,fontWeight:'800'},
 rail:{position:'absolute',right:10,bottom:30,alignItems:'center',gap:20},
 railItem:{alignItems:'center',gap:3},
 railText:{color:'#fff',fontSize:13,fontWeight:'600'},
 reelFoot:{position:'absolute',left:14,right:70,bottom:22},
 reelFollow:{borderWidth:1,borderColor:'rgba(255,255,255,.75)',borderRadius:9,paddingHorizontal:14,paddingVertical:5},
 reelFollowText:{color:'#fff',fontWeight:'700'},
 audio:{flexDirection:'row',alignItems:'center',gap:6,marginTop:8,backgroundColor:'rgba(255,255,255,.18)',alignSelf:'flex-start',paddingHorizontal:10,paddingVertical:5,borderRadius:14,maxWidth:'100%'},
 inboxHead:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:4,height:54},
 userTitle:{color:IG.ink,fontSize:22,fontWeight:'800',maxWidth:240},
 searchBar:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:IG.field,borderRadius:24,marginHorizontal:14,paddingHorizontal:16,height:46},
 searchInput:{flex:1,color:IG.ink,fontSize:16,paddingVertical:8},
 noteBubble:{backgroundColor:'#33373c',borderRadius:16,paddingHorizontal:12,paddingVertical:7,marginBottom:-10,zIndex:2,alignSelf:'flex-start'},
 noteSmall:{position:'absolute',top:-14,left:-6,zIndex:2,backgroundColor:'#33373c',borderRadius:14,paddingHorizontal:12,paddingVertical:6},
 noteText:{color:'#cfcfcf',fontSize:13,textAlign:'center'},
 sectionRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingTop:22,paddingBottom:8},
 section:{color:IG.ink,fontSize:17,fontWeight:'700'},
 requests:{color:IG.muted,fontSize:15,fontWeight:'600'},
 dmRow:{flexDirection:'row',alignItems:'center',gap:14,paddingHorizontal:16,paddingVertical:9},
 dmName:{color:IG.ink,fontSize:16},
 dmPreview:{color:IG.muted,fontSize:15,marginTop:2},
 blueDot:{width:10,height:10,borderRadius:5,backgroundColor:'#5865F2'},
 tileIcon:{position:'absolute',top:6,right:6},
 profTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:14,height:54},
 profRow:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingTop:18,paddingBottom:12},
 avatarPlus:{position:'absolute',right:-2,bottom:-2,width:28,height:28,borderRadius:14,backgroundColor:'#fff',borderWidth:3,borderColor:IG.bg,alignItems:'center',justifyContent:'center'},
 displayName:{color:IG.ink,fontSize:15,fontWeight:'700'},
 statNum:{color:IG.ink,fontSize:18,fontWeight:'700'},
 statLabel:{color:IG.ink,fontSize:15},
 bio:{color:IG.ink,fontSize:15,lineHeight:20},
 link:{color:IG.link,fontSize:15},
 banners:{flexDirection:'row',alignItems:'center',gap:4,alignSelf:'flex-start',marginLeft:16,marginTop:12,borderWidth:1,borderColor:'#3a3a3a',borderRadius:18,paddingHorizontal:12,paddingVertical:6},
 bannersText:{color:IG.ink,fontSize:14,fontWeight:'500'},
 dashboard:{backgroundColor:IG.card,borderRadius:12,marginHorizontal:16,marginTop:12,paddingHorizontal:16,paddingVertical:12},
 dashTitle:{color:IG.ink,fontSize:16,fontWeight:'700'},
 dashSub:{color:'#c8c8c8',fontSize:14},
 profButtons:{flexDirection:'row',gap:8,paddingHorizontal:16,marginTop:10},
 grey:{height:36,borderRadius:9,backgroundColor:IG.card,alignItems:'center',justifyContent:'center'},
 greyText:{color:IG.ink,fontSize:14,fontWeight:'700'},
 profTabs:{flexDirection:'row',marginTop:16},
 profTab:{flex:1,alignItems:'center',paddingVertical:10,borderBottomWidth:1.5,borderBottomColor:'transparent'},
 profTabOn:{borderBottomColor:IG.ink},
 emptyTitle:{color:IG.ink,fontSize:18,fontWeight:'700'},
 editHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:14,height:54,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:IG.line},
 editField:{gap:6},
 editLabel:{color:IG.muted,fontSize:13},
 editInput:{color:IG.ink,fontSize:16,borderWidth:1,borderColor:'#3a3a3a',borderRadius:12,paddingHorizontal:14,paddingVertical:10},
 sheet:{backgroundColor:'#262a2f',borderTopLeftRadius:18,borderTopRightRadius:18,paddingTop:8},
 grabber:{alignSelf:'center',width:40,height:4,borderRadius:2,backgroundColor:'#5a5a5a',marginBottom:8},
 sheetTitle:{color:IG.ink,fontSize:17,fontWeight:'700',textAlign:'center',marginVertical:10},
 sheetRow:{flexDirection:'row',alignItems:'center',gap:14,paddingHorizontal:20,paddingVertical:15},
 comment:{flexDirection:'row',alignItems:'flex-start',gap:10,paddingHorizontal:14,paddingVertical:8},
 addComment:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:14,paddingVertical:10,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:IG.line},
});
/** Which tab the app opens on next (the dev preview, App.tsx ?instagram=…). */
export function openInstagramOn(t:typeof lastTab){lastTab=t;}
