import {useEffect,useMemo,useState,type ReactNode} from 'react';
import {FlatList,Image,ImageBackground,KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Modal} from '../NoticeModal';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../../CampaignText';
import TextInput from '../../LocalizedTextInput';
import {InsetView} from '../../SafeInsets';
import {tapHaptic} from '../../haptics';
import {A,Avatar,Ionicons,IMG,fmt,handleOf,playerAvatar,pickSeed,pickPhoto,seed} from './kit';
import {TemplateAvatar,kindOf} from './ProfileTemplate';
import {PoseRenderer} from '../../PortraitCache';
import type {P} from '../ui';
import {WeekLabel} from '../../../strategy/classic-dates.js';

// X, drawn like the real app in dark mode: Home (For you / Following), Explore, Connect (who to follow),
// Notifications and Chat, with your profile behind your avatar. Every post, repost, quote, reply, like, follow
// and message still goes through classic-apps.js, so posts keep pushing what you're promoting.
type Tab='home'|'explore'|'connect'|'notifications'|'chat';
export const C={bg:'#000',text:'#E7E9EA',muted:'#71767B',line:'#2F3336',blue:'#1D9BF0',pink:'#F91880',green:'#00BA7C',gold:'#E2B719',raised:'#16181C',field:'#202327'};
const LOGO=require('../../../assets/apps/x-logo.png');
const ago=(game:any,week:number)=>{const d=Math.max(0,(game.week??0)-(week??0));return d===0?'now':d<52?`${d}w`:`${Math.floor(d/52)}y`;};
const views=(t:any)=>Math.round((t.likes||0)*(14+seed(t.id)*30)+(t.retweets||0)*40+50);
const myHandle=(game:any)=>game.x.handle?`@${game.x.handle}`:handleOf(game.player.name);
const bookmarked=(game:any,id:string)=>(game.x.bookmarks||[]).includes(id);
const toggleBookmark=(g:any,id:string)=>{const b=g.x.bookmarks||[];g.x.bookmarks=b.includes(id)?b.filter((x:string)=>x!==id):[id,...b];};

// @mentions and #hashtags in blue, as on X.
function Rich({text,style,lines}:{text:string;style?:any;lines?:number}){
 const parts=String(text||'').split(/(\s+)/);
 return <Text translate={false} numberOfLines={lines} style={style}>{parts.map((w,i)=>/^[@#][A-Za-z_]/.test(w)?<Text translate={false} key={i} style={{color:C.blue}}>{w}</Text>:w)}</Text>;
}
function Badge({t,size=16}:{t:any;size?:number}){
 if(!t.verified)return null;
 return <Ionicons name="checkmark-circle" size={size} color={t.npcId==null&&!t.isPlayer?C.gold:C.blue} style={{marginLeft:3,marginRight:1}}/>;
}
function Tap({onPress,label,children,style,hit=6}:{onPress?:()=>void;label?:string;children:ReactNode;style?:any;hit?:number}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={hit} onPress={onPress?()=>{tapHaptic();onPress();}:undefined} style={({pressed})=>[style,pressed&&{opacity:.6}]}>{children}</Pressable>;
}
function Who({game,t,size=40}:{game:any;t:any;size?:number}){
 if(t.isPlayer&&!t.retweetedBy)return <Avatar name={game.player.name} uri={playerAvatar(game)} size={size}/>;
 const n=t.npcId!=null?game.npcs.find((x:any)=>x.id===t.npcId):null;
 if(n)return <Avatar name={n.name} size={size}/>;
 // Anyone else gets a picture made from parts (ProfileTemplate), never a stock photo.
 return <Avatar name={t.author} size={size} fallback={<TemplateAvatar name={t.author} handle={t.handle||t.id} kind={kindOf(t)} idol={t.idol} size={size}/>}/>;
}
// Someone who isn't a celebrity or you: a picture made from parts, by name.
function Face({name,size}:{name:string;size:number}){return <Avatar name={name} size={size} fallback={<TemplateAvatar name={name} kind={kindOf({author:name})} size={size}/>}/>;}
export function TopTabs({tabs,value,onChange,scroll}:{tabs:[string,string][];value:string;onChange:(v:any)=>void;scroll?:boolean}){
 const items=tabs.map(([id,label])=>{const on=id===value;return <Pressable key={id} accessibilityRole="tab" accessibilityState={{selected:on}} onPress={()=>onChange(id)} style={[x.topTab,!scroll&&{flex:1}]}>
  <Text style={[x.topTabText,on&&{color:C.text,fontWeight:'800'}]}>{label}</Text>
  <View style={[x.topTabBar,on&&{backgroundColor:C.blue}]}/>
 </Pressable>;});
 return <View style={x.topTabs}>{scroll?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:8}}>{items}</ScrollView>:items}</View>;
}

export function XApp({game,act,back,setToast}:P){
 const insets=useSafeAreaInsets();
 const [tab,setTab]=useState<Tab>('home'),[feed,setFeed]=useState<'foryou'|'following'>('foryou');
 const [profile,setProfile]=useState(false),[compose,setCompose]=useState<{quote?:any}|null>(null);
 const [repost,setRepost]=useState<any>(null),[menu,setMenu]=useState<any>(null);
 const [detail,setDetail]=useState<string|null>(null),[chat,setChat]=useState<number|null>(null),[newChat,setNewChat]=useState(false);
 const tweets=game.social.tweets;
 const unread=game.x.messages.filter((m:any)=>!m.read).length;
 const following=feed==='following'?tweets.filter((t:any)=>t.isPlayer||t.retweetedBy||(t.npcId!=null&&game.x.following.includes(t.npcId))):tweets;
 const open={detail:setDetail,repost:setRepost,menu:setMenu};
 const me=<Tap label="Your profile" onPress={()=>setProfile(true)}><Avatar name={game.player.name} uri={playerAvatar(game)} size={32}/></Tap>;
 const lead=<View style={x.lead}><Tap label="Back to apps" onPress={back} style={{paddingRight:6}}><Ionicons name="chevron-back" size={24} color={C.text}/></Tap>{me}</View>;
 const fab=tab==='chat'?<Tap label="New chat" onPress={()=>setNewChat(true)} style={[x.fab,{bottom:62+insets.bottom}]}><Ionicons name="chatbubble-ellipses-outline" size={24} color="#fff"/></Tap>
  :tab!=='connect'?<Tap label="New post" onPress={()=>setCompose({})} style={[x.fab,{bottom:62+insets.bottom}]}><Ionicons name="add" size={32} color="#fff"/></Tap>:null;
 const nav:[Tab,any,any,string][]=[['home','home-outline','home','Home'],['explore','search-outline','search','Explore'],['connect','people-outline','people','Connect'],['notifications','notifications-outline','notifications','Notifications'],['chat','mail-outline','mail','Chat']];
 return <View style={x.main}>
  {/* Takes the pictures for people's illustrated profile pictures (cached on disk after the first time). */}
  <PoseRenderer/>
  {profile?<Profile game={game} act={act} open={open} onBack={()=>setProfile(false)}/>
  :tab==='home'?<View style={{flex:1}}>
   <View style={x.header}>{lead}<Image source={LOGO} style={x.logo} accessibilityLabel="X"/><View style={x.lead}/></View>
   <TopTabs tabs={[['foryou','For you'],['following','Following']]} value={feed} onChange={setFeed}/>
   <FlatList data={following} keyExtractor={(t:any)=>t.id} renderItem={({item})=><Post game={game} act={act} t={item} open={open}/>} contentContainerStyle={{paddingBottom:140}}
    ListEmptyComponent={<Empty title={feed==='following'?'Follow some artists':'Welcome to X'} body={feed==='following'?'Posts from the artists you follow show up here. Find them in Connect.':'Post something to get your followers talking.'}/>}/>
  </View>
  :tab==='explore'?<Explore game={game} act={act} lead={lead} open={open}/>
  :tab==='connect'?<Connect game={game} act={act} lead={lead}/>
  :tab==='notifications'?<Notifications game={game} act={act} lead={lead} open={open}/>
  :<Chats game={game} lead={lead} onOpen={setChat}/>}
  {profile?null:fab}
  <View style={[x.nav,{paddingBottom:Math.max(6,insets.bottom)}]}>
   {nav.map(([id,icon,on,label])=>{const sel=!profile&&tab===id;return <Pressable key={id} accessibilityRole="tab" accessibilityLabel={id==='chat'&&unread?`${label}, ${unread} unread`:label} accessibilityState={{selected:sel}} onPress={()=>{tapHaptic();setProfile(false);setTab(id);}} style={x.navItem}>
    <Ionicons name={sel?on:icon} size={26} color={C.text}/>
    {id==='chat'&&unread>0?<View style={x.navBadge}><Text style={x.navBadgeText}>{unread>20?'20+':unread}</Text></View>:null}
   </Pressable>;})}
  </View>

  <Modal visible={!!compose} animationType="slide" onRequestClose={()=>setCompose(null)}>
   {compose?<Compose game={game} act={act} quote={compose.quote} setToast={setToast} onClose={()=>setCompose(null)}/>:null}
  </Modal>
  <Sheet visible={!!repost} onClose={()=>setRepost(null)}>
   {repost?<>
    <SheetRow icon="repeat" label={repost.retweeted?'Already reposted':'Repost'} dim={repost.retweeted} onPress={()=>{if(repost.retweeted)return;if(act(g=>A.retweet(g,repost.id))!==undefined)setRepost(null);}}/>
    <SheetRow icon="create-outline" label="Quote" onPress={()=>{const t=repost;setRepost(null);setCompose({quote:t});}}/>
   </>:null}
  </Sheet>
  <Sheet visible={!!menu} onClose={()=>setMenu(null)}>
   {menu?(()=>{const f=game.x.following.includes(menu.npcId);return <>
    <SheetRow icon={f?'person-remove-outline':'person-add-outline'} label={`${f?'Unfollow':'Follow'} ${menu.handle}`} onPress={()=>{act(g=>f?A.unfollow(g,menu.npcId):A.follow(g,menu.npcId));setMenu(null);}}/>
    <SheetRow icon="mail-outline" label={`Message ${menu.author}`} onPress={()=>{setMenu(null);setChat(menu.npcId);}}/>
   </>;})():null}
  </Sheet>
  <Modal visible={!!detail} animationType="slide" onRequestClose={()=>setDetail(null)}>
   {detail?<Detail game={game} act={act} id={detail} open={{...open,detail:setDetail}} onClose={()=>setDetail(null)}/>:null}
  </Modal>
  <Modal visible={chat!=null} animationType="slide" onRequestClose={()=>setChat(null)}>
   {chat!=null?<Chat game={game} act={act} npcId={chat} onClose={()=>setChat(null)}/>:null}
  </Modal>
  <Modal visible={newChat} animationType="slide" onRequestClose={()=>setNewChat(false)}>
   {newChat?<NewChat game={game} onClose={()=>setNewChat(false)} onPick={id=>{setNewChat(false);setChat(id);}}/>:null}
  </Modal>
 </View>;
}

type Open={detail:(id:string)=>void;repost:(t:any)=>void;menu:(t:any)=>void};
function Empty({title,body}:{title:string;body:string}){return <View style={{padding:32}}><Text style={{color:C.text,fontSize:28,fontWeight:'800',marginBottom:8}}>{title}</Text><Text style={{color:C.muted,fontSize:15,lineHeight:20}}>{body}</Text></View>;}

function Actions({game,act,t,open,big=false}:{game:any;act:P['act'];t:any;open:Open;big?:boolean}){
 const size=big?22:18,saved=bookmarked(game,t.id);
 const act1=[x.action,big&&{flex:1,justifyContent:'center' as const}];
 const count=(n:number,color=C.muted)=>big?null:<Text style={[x.count,{color}]}>{n?fmt(n):''}</Text>;
 return <View style={[x.actions,big&&{paddingVertical:12,marginTop:0,borderTopWidth:StyleSheet.hairlineWidth,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:C.line}]}>
  <Tap label={`Reply, ${t.replies||0} replies`} onPress={()=>open.detail(t.id)} style={act1}><Ionicons name="chatbubble-outline" size={size} color={C.muted}/>{count(t.replies)}</Tap>
  <Tap label={t.retweeted?'Reposted':`Repost, ${t.retweets||0} reposts`} onPress={()=>open.repost(t)} style={act1}><Ionicons name="repeat" size={size+2} color={t.retweeted?C.green:C.muted}/>{count(t.retweets,t.retweeted?C.green:C.muted)}</Tap>
  <Tap label={t.liked?'Liked':`Like, ${t.likes||0} likes`} onPress={()=>act(g=>A.likeTweet(g,t.id))} style={act1}><Ionicons name={t.liked?'heart':'heart-outline'} size={size} color={t.liked?C.pink:C.muted}/>{count(t.likes,t.liked?C.pink:C.muted)}</Tap>
  {big?null:<View accessible accessibilityLabel={`${views(t)} views`} style={act1}><Ionicons name="stats-chart" size={size-3} color={C.muted}/>{count(views(t))}</View>}
  <View style={{flexDirection:'row',gap:big?0:14,flex:big?2:undefined,justifyContent:big?'space-around':undefined}}>
   <Tap label={saved?'Remove bookmark':'Bookmark'} onPress={()=>act(g=>toggleBookmark(g,t.id))}><Ionicons name={saved?'bookmark':'bookmark-outline'} size={size} color={saved?C.blue:C.muted}/></Tap>
   <Tap label="Share" onPress={()=>open.repost(t)}><Ionicons name="share-outline" size={size} color={C.muted}/></Tap>
  </View>
 </View>;
}

function Quoted({t}:{t:any}){
 return <View style={x.quoted}>
  <View style={x.nameRow}><Face name={t.author} size={20}/><Text translate={false} numberOfLines={1} style={[x.name,{marginLeft:6,flexShrink:1}]}>{t.author}</Text><Text translate={false} numberOfLines={1} style={[x.handle,{flexShrink:1,marginLeft:4}]}>{t.handle}</Text></View>
  <Rich text={t.content} lines={4} style={[x.body,{fontSize:15}]}/>
 </View>;
}

export function Post({game,act,t,open,pinned}:{game:any;act:P['act'];t:any;open:Open;pinned?:boolean}){
 const canFollow=t.npcId!=null&&game.npcs.some((n:any)=>n.id===t.npcId);
 const replier=!t.isPlayer&&(t.replies||0)>0&&seed(`${t.id}r`)<.28?A.fanComments(game,t.id,t.likes)[0]:null;
 return <Pressable onPress={()=>open.detail(t.id)} style={({pressed})=>[x.post,pressed&&{backgroundColor:'#080808'}]}>
  {t.retweetedBy||pinned?<View style={x.social}><Ionicons name={pinned?'pin':'repeat'} size={14} color={C.muted} style={{width:40,textAlign:'right',marginRight:10}}/><Text style={x.socialText}>{pinned?'Pinned':t.retweetedBy==='You'?'You reposted':`${t.retweetedBy} reposted`}</Text></View>:null}
  <View style={{flexDirection:'row'}}>
   <View style={{width:40,marginRight:10,alignItems:'center'}}><Who game={game} t={t}/>{replier?<View style={x.thread}/>:null}</View>
   <View style={{flex:1}}>
    <View style={x.nameRow}>
     <Text translate={false} numberOfLines={1} style={[x.name,{flexShrink:1}]}>{t.author}</Text><Badge t={t}/>
     <Text translate={false} numberOfLines={1} style={[x.handle,{flexShrink:1,marginLeft:4}]}>{t.handle} · {ago(game,t.week)}</Text>
     <View style={{flex:1}}/>
     {canFollow?<Tap label={`More options for ${t.author}`} onPress={()=>open.menu(t)}><Ionicons name="ellipsis-horizontal" size={16} color={C.muted}/></Tap>:null}
    </View>
    <Rich text={t.content} style={x.body}/>
    {t.quoted?<Quoted t={t.quoted}/>:null}
    <Actions game={game} act={act} t={t} open={open}/>
   </View>
  </View>
  {replier?<Pressable onPress={()=>open.detail(t.id)} style={x.replied}><View style={{width:40,marginRight:10,alignItems:'center'}}><Face name={replier.name} size={26}/></View><Text translate={false} style={[x.socialText,{flex:1,fontSize:15}]}>{replier.name} replied</Text><Ionicons name="chevron-forward" size={16} color={C.muted}/></Pressable>:null}
 </Pressable>;
}

function Sheet({visible,onClose,children}:{visible:boolean;onClose:()=>void;children:ReactNode}){
 return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
  <Pressable style={x.shade} onPress={onClose}>
   <InsetView edges={['bottom']} style={x.sheet}>
    <View style={x.grabber}/>
    {children}
    <Tap onPress={onClose} style={x.cancel}><Text style={{color:C.text,fontSize:17,fontWeight:'700'}}>Cancel</Text></Tap>
   </InsetView>
  </Pressable>
 </Modal>;
}
function SheetRow({icon,label,onPress,dim}:{icon:any;label:string;onPress:()=>void;dim?:boolean}){
 return <Tap onPress={onPress} style={[x.sheetRow,dim&&{opacity:.45}]}><Ionicons name={icon} size={22} color={C.text}/><Text translate={false} style={x.sheetText}>{label}</Text></Tap>;
}

function Compose({game,act,quote,setToast,onClose}:{game:any;act:P['act'];quote?:any;setToast:(t:string)=>void;onClose:()=>void}){
 const [draft,setDraft]=useState(''),ok=quote?!!draft.trim():!!draft.trim()&&draft.length<=280;
 const post=()=>{
  if(!ok)return;
  if(quote){if(act(g=>A.retweet(g,quote.id,draft))!==undefined)onClose();return;}
  const r=act(g=>A.postTweet(g,draft));
  if(r){onClose();setToast(`Posted.${r.followers?` +${fmt(r.followers)} followers.`:''}${r.hypeFor?` Hyped ${r.hypeFor}.`:''}`);}
 };
 const left=280-draft.length;
 return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,backgroundColor:C.bg}}>
  <InsetView style={{flex:1}}>
   <View style={x.composeTop}>
    <Tap onPress={onClose}><Text style={{color:C.text,fontSize:16}}>Cancel</Text></Tap>
    <Tap label="Post" onPress={post} style={[x.postBtn,!ok&&{opacity:.5}]}><Text style={{color:'#fff',fontWeight:'800',fontSize:15}}>Post</Text></Tap>
   </View>
   <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexDirection:'row',padding:16}}>
    <Avatar name={game.player.name} uri={playerAvatar(game)} size={40}/>
    <View style={{flex:1,marginLeft:12}}>
     <TextInput accessibilityLabel={quote?'Add a comment':'Post text'} style={x.composeInput} placeholder={quote?'Add a comment':"What's happening?"} placeholderTextColor={C.muted} multiline maxLength={quote?280:undefined} value={draft} onChangeText={setDraft} autoFocus/>
     {quote?<Quoted t={quote}/>:null}
    </View>
   </ScrollView>
   <View style={x.composeBottom}>
    <Ionicons name="earth" size={16} color={C.blue}/><Text style={{color:C.blue,fontWeight:'700',marginLeft:6,flex:1}}>Everyone can reply</Text>
    <Text style={{color:left<0?C.pink:left<20?C.gold:C.muted,fontWeight:'600'}}>{left}</Text>
   </View>
  </InsetView>
 </KeyboardAvoidingView>;
}

export function Detail({game,act,id,open,onClose}:{game:any;act:P['act'];id:string;open:Open;onClose:()=>void}){
 const t=game.social.tweets.find((w:any)=>w.id===id),[text,setText]=useState(''),[replyTo,setReplyTo]=useState<any>(null);
 const header=<View style={x.bar}><Tap label="Back" onPress={onClose} style={{width:40}}><Ionicons name="arrow-back" size={24} color={C.text}/></Tap><Text style={x.barTitle}>Post</Text><View style={{width:40}}/></View>;
 if(!t)return <InsetView style={{flex:1,backgroundColor:C.bg}}>{header}<Empty title="This post is gone" body="It may have been deleted."/></InsetView>;
 const list=[...(game.x.comments[t.id]||[]),...A.fanComments(game,t.id,t.likes)];
 const send=()=>{const body=replyTo?`${replyTo.handle} ${text}`:text;if(act(g=>A.commentOnTweet(g,t.id,body))!==undefined){setText('');setReplyTo(null);}};
 return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,backgroundColor:C.bg}}>
  <InsetView style={{flex:1}}>
   {header}
   <FlatList style={{flex:1}} data={list} keyExtractor={(c:any)=>c.id} ListHeaderComponent={<View style={{padding:16,paddingBottom:0}}>
    {t.retweetedBy?<Text style={[x.socialText,{marginBottom:8}]}>{t.retweetedBy==='You'?'You reposted':`${t.retweetedBy} reposted`}</Text>:null}
    <View style={{flexDirection:'row',alignItems:'center'}}><Who game={game} t={t}/><View style={{marginLeft:10,flex:1}}><View style={x.nameRow}><Text translate={false} numberOfLines={1} style={[x.name,{flexShrink:1}]}>{t.author}</Text><Badge t={t}/></View><Text translate={false} style={x.handle}>{t.handle}</Text></View></View>
    <Rich text={t.content} style={[x.body,{fontSize:18,lineHeight:24,marginTop:12}]}/>
    {t.quoted?<Quoted t={t.quoted}/>:null}
    <Text style={[x.handle,{marginVertical:14}]}>{WeekLabel(game,t.week??0)} · <Text style={{color:C.text,fontWeight:'700'}}>{fmt(views(t))}</Text> Views</Text>
    <View style={x.stats}><Text style={x.statsText}><Text style={x.statsNum}>{fmt(t.retweets||0)}</Text> Reposts</Text><Text style={x.statsText}><Text style={x.statsNum}>{fmt(t.replies||0)}</Text> Replies</Text><Text style={x.statsText}><Text style={x.statsNum}>{fmt(t.likes||0)}</Text> Likes</Text></View>
    <Actions game={game} act={act} t={t} open={{...open,detail:()=>{}}} big/>
   </View>} renderItem={({item:c}:{item:any})=><View style={x.post}><View style={{flexDirection:'row'}}>
    <View style={{marginRight:10}}>{c.isPlayer?<Avatar name={game.player.name} uri={playerAvatar(game)} size={40}/>:<Face name={c.name} size={40}/>}</View>
    <View style={{flex:1}}>
     <View style={x.nameRow}><Text translate={false} numberOfLines={1} style={[x.name,{flexShrink:1}]}>{c.name}</Text><Text translate={false} numberOfLines={1} style={[x.handle,{flexShrink:1,marginLeft:4}]}>{c.handle}</Text></View>
     <Text style={x.handle}>Replying to <Text translate={false} style={{color:C.blue}}>{t.handle}</Text></Text>
     <Rich text={c.content} style={x.body}/>
     <View style={[x.actions,{justifyContent:'flex-start',gap:44}]}>
      <Tap label={`Reply to ${c.name}`} onPress={()=>setReplyTo(c)} style={x.action}><Ionicons name="chatbubble-outline" size={17} color={C.muted}/></Tap>
      <View style={x.action}><Ionicons name="repeat" size={19} color={C.muted}/></View>
      <View style={x.action}><Ionicons name="heart-outline" size={17} color={C.muted}/><Text style={x.count}>{c.likes?fmt(c.likes):''}</Text></View>
     </View>
    </View>
   </View></View>}/>
   <View style={x.replyBar}>
    {replyTo?<View style={{flexDirection:'row',alignItems:'center',marginBottom:6}}><Text style={[x.handle,{flex:1}]}>Replying to <Text translate={false} style={{color:C.blue}}>{replyTo.handle}</Text></Text><Tap label="Cancel reply" onPress={()=>setReplyTo(null)}><Ionicons name="close" size={18} color={C.muted}/></Tap></View>:null}
    <View style={{flexDirection:'row',alignItems:'flex-end',gap:10}}>
     <TextInput accessibilityLabel="Post your reply" style={x.replyInput} placeholder="Post your reply" placeholderTextColor={C.muted} multiline value={text} onChangeText={setText}/>
     <Tap label="Reply" onPress={text.trim()?send:undefined} style={[x.postBtn,!text.trim()&&{opacity:.5}]}><Text style={{color:'#fff',fontWeight:'800'}}>Reply</Text></Tap>
    </View>
   </View>
  </InsetView>
 </KeyboardAvoidingView>;
}

function Search({value,onChange,placeholder='Search'}:{value:string;onChange:(v:string)=>void;placeholder?:string}){
 return <View style={x.search}><Ionicons name="search" size={16} color={C.muted}/><TextInput accessibilityLabel={placeholder} style={x.searchInput} placeholder={placeholder} placeholderTextColor={C.muted} value={value} onChangeText={onChange}/>{value?<Tap label="Clear search" onPress={()=>onChange('')}><Ionicons name="close-circle" size={18} color={C.muted}/></Tap>:null}</View>;
}

// Explore: Today's News from the gossip and media accounts, and what's trending this week.
function Explore({game,act,lead,open}:{game:any;act:P['act'];lead:ReactNode;open:Open}){
 const [q,setQ]=useState(''),[tab,setTab]=useState<'explore'|'trending'|'news'|'entertainment'>('explore');
 const tweets=game.social.tweets;
 const media=tweets.filter((t:any)=>!t.isPlayer&&t.npcId==null&&!t.retweetedBy);
 const artists=tweets.filter((t:any)=>t.npcId!=null);
 const news=[...media].sort((a:any,b:any)=>(b.week-a.week)||(b.likes-a.likes)).slice(0,3);
 const trends=useMemo(()=>{
  const tags=new Map<string,number>();
  for(const t of tweets)for(const m of String(t.content||'').match(/#[A-Za-z_]\w*/g)||[])tags.set(m,(tags.get(m)||0)+(t.retweets||1));
  const out:{topic:string;where:string;posts:number}[]=[];
  const promo=(game.packages?.released||[]).slice().sort((a:any,b:any)=>(b.releaseWeek||0)-(a.releaseWeek||0))[0];
  if(promo&&(promo.hype||0)>0)out.push({topic:promo.name,where:'Trending in Music',posts:Math.round((promo.hype||0)*120)});
  for(const b of (game.x.beefs||[]).slice(-2)){const a=game.npcs.find((n:any)=>n.id===b.a),c=game.npcs.find((n:any)=>n.id===b.b);if(a&&c)out.push({topic:`${a.name} vs ${c.name}`,where:'Music · Trending',posts:Math.round((a.fans+c.fans)*.0004)});}
  [...tags.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4).forEach(([topic,n])=>out.push({topic,where:'Trending',posts:n*3}));
  const hot=new Map<number,number>();for(const t of artists)hot.set(t.npcId,(hot.get(t.npcId)||0)+(t.likes||0));
  [...hot.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6).forEach(([id,n])=>{const a=game.npcs.find((p:any)=>p.id===id);if(a)out.push({topic:a.name,where:'Trending in Entertainment',posts:Math.round(n*.05)});});
  return out;
 },[tweets,game.week]);
 const needle=q.trim().toLowerCase();
 const trendList=trends.map((tr,i)=><Tap key={`${tr.topic}${i}`} onPress={()=>setQ(tr.topic)} style={x.trend}><View style={{flex:1}}><Text style={x.trendWhere}>{tr.where}</Text><Text translate={false} style={x.trendTopic}>{tr.topic}</Text>{tr.posts?<Text style={x.trendWhere}>{fmt(tr.posts)} posts</Text>:null}</View><Ionicons name="ellipsis-horizontal" size={16} color={C.muted}/></Tap>);
 let body:ReactNode;
 if(needle){
  const people=game.npcs.filter((n:any)=>n.name.toLowerCase().includes(needle)).sort((a:any,b:any)=>b.fans-a.fans).slice(0,5);
  const posts=tweets.filter((t:any)=>`${t.author} ${t.handle} ${t.content}`.toLowerCase().includes(needle)).slice(0,40);
  body=<>
   {people.length?<Text style={x.section}>People</Text>:null}
   {people.map((n:any)=><PersonRow key={n.id} game={game} act={act} n={n}/>)}
   {posts.length?<Text style={x.section}>Posts</Text>:null}
   {posts.map((t:any)=><Post key={t.id} game={game} act={act} t={t} open={open}/>)}
   {!people.length&&!posts.length?<Empty title={`No results for "${q.trim()}"`} body="Try searching for something else."/>:null}
  </>;
 }else if(tab==='explore')body=<>
  {news.length?<Text style={[x.section,{fontSize:17}]}>Today's News</Text>:null}
  {news.map((t:any)=>{const stack=A.fanComments(game,t.id,t.likes).slice(0,3);return <Tap key={t.id} onPress={()=>open.detail(t.id)} style={x.news}>
   <View style={{flex:1,paddingRight:12}}>
    <Text translate={false} numberOfLines={3} style={x.newsTitle}>{t.content}</Text>
    <View style={{flexDirection:'row',alignItems:'center',marginTop:8}}>
     <View style={{flexDirection:'row',marginRight:8}}>{[t.author,...stack.map((c:any)=>c.name)].slice(0,3).map((nm:string,i:number)=><View key={i} style={{marginLeft:i?-8:0,borderRadius:12,borderWidth:2,borderColor:C.bg}}><Face name={nm} size={20}/></View>)}</View>
     <Text numberOfLines={1} style={[x.trendWhere,{flex:1}]}>{t.week===game.week?'Trending now':`${ago(game,t.week)} ago`} · Entertainment · {fmt(t.retweets||0)} posts</Text>
    </View>
   </View>
   <Image source={pickSeed(t.id,IMG.aesthetics)} style={x.newsImage}/>
  </Tap>;})}
  {trendList}
 </>;
 else if(tab==='trending')body=trendList;
 else{const list=tab==='news'?media:artists;body=list.length?list.slice(0,40).map((t:any)=><Post key={t.id} game={game} act={act} t={t} open={open}/>):<Empty title="Nothing yet" body="Check back next week."/>;}
 return <View style={{flex:1}}>
  <View style={x.header}>{lead}<View style={{flex:1,marginLeft:12}}><Search value={q} onChange={setQ}/></View></View>
  {needle?null:<TopTabs scroll tabs={[['explore','Explore'],['trending','Trending'],['news','News'],['entertainment','Entertainment']]} value={tab} onChange={setTab}/>}
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom:140}}>{body}</ScrollView>
 </View>;
}

function PersonRow({game,act,n}:{game:any;act:P['act'];n:any}){
 const f=game.x.following.includes(n.id);
 return <View style={x.person}>
  <Face name={n.name} size={44}/>
  <View style={{flex:1,marginLeft:12}}>
   <View style={x.nameRow}><Text translate={false} numberOfLines={1} style={[x.name,{flexShrink:1}]}>{n.name}</Text>{n.fans>1e6?<Ionicons name="checkmark-circle" size={16} color={C.blue} style={{marginLeft:2}}/>:null}</View>
   <Text translate={false} style={x.handle}>{handleOf(n.name)}</Text>
   <Text style={[x.handle,{fontSize:13}]}>{n.role} · {fmt(n.fans)} fans</Text>
  </View>
  <Tap label={`${f?'Unfollow':'Follow'} ${n.name}`} onPress={()=>act(g=>f?A.unfollow(g,n.id):A.follow(g,n.id))} style={[x.follow,f&&x.followingBtn]}><Text style={[x.followText,f&&{color:C.text}]}>{f?'Following':'Follow'}</Text></Tap>
 </View>;
}

// Who to follow: the artists you follow, and a search for more (their posts fill your Following feed).
function Connect({game,act,lead}:{game:any;act:P['act'];lead:ReactNode}){
 const [q,setQ]=useState(''),needle=q.trim().toLowerCase();
 const followed=game.npcs.filter((n:any)=>game.x.following.includes(n.id));
 const found=game.npcs.filter((n:any)=>n.role==='Artiste'&&(needle?n.name.toLowerCase().includes(needle):!game.x.following.includes(n.id))).sort((a:any,b:any)=>b.fans-a.fans).slice(0,needle?40:15);
 return <View style={{flex:1}}>
  <View style={x.header}>{lead}<Text style={x.headerTitle}>Connect</Text><View style={x.lead}/></View>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom:140}}>
   <View style={{padding:16,paddingBottom:4}}><Search value={q} onChange={setQ} placeholder="Search artists"/></View>
   {followed.length&&!needle?<><Text style={x.section}>Following</Text>{followed.map((n:any)=><PersonRow key={n.id} game={game} act={act} n={n}/>)}</>:null}
   <Text style={x.section}>{needle?'Results':'Who to follow'}</Text>
   <Text style={[x.handle,{paddingHorizontal:16,marginBottom:4}]}>Follow artists to see their posts and build a relationship with them.</Text>
   {found.map((n:any)=><PersonRow key={n.id} game={game} act={act} n={n}/>)}
  </ScrollView>
 </View>;
}

// Notifications come from what already happened to your posts: likes, fan replies and accounts posting about you.
function Notifications({game,act,lead,open}:{game:any;act:P['act'];lead:ReactNode;open:Open}){
 const [tab,setTab]=useState<'all'|'priority'|'mentions'>('all');
 const tweets=game.social.tweets,name=game.player.name.toLowerCase(),handle=myHandle(game).toLowerCase();
 const mine=tweets.filter((t:any)=>t.isPlayer&&!t.retweetedBy);
 const mentions=tweets.filter((t:any)=>!t.isPlayer&&!t.retweetedBy&&(String(t.content).toLowerCase().includes(name)||String(t.content).toLowerCase().includes(handle)));
 type Row={key:string;week:number;el:ReactNode};
 const rows:Row[]=[];
 if(tab!=='mentions')for(const t of mine.slice(0,30)){
  const fans=A.fanComments(game,t.id,t.likes);
  if(tab==='all'&&t.likes>0)rows.push({key:`l${t.id}`,week:t.week,el:<Tap onPress={()=>open.detail(t.id)} style={x.note}>
   <Ionicons name="heart" size={26} color={C.pink} style={{width:40,textAlign:'right',marginRight:10}}/>
   <View style={{flex:1}}>
    <View style={{flexDirection:'row',marginBottom:8}}>{fans.slice(0,5).map((c:any,i:number)=><View key={i} style={{marginRight:4}}><Face name={c.name} size={30}/></View>)}</View>
    <Text style={x.body}><Text translate={false} style={{fontWeight:'800'}}>{fans[0]?.name||'Someone'}</Text>{t.likes>1?` and ${fmt(t.likes-1)} others`:''} liked your post <Text style={{color:C.muted}}>· {ago(game,t.week)}</Text></Text>
    <Rich text={t.content} lines={2} style={[x.body,{color:C.muted,marginTop:4}]}/>
   </View>
  </Tap>});
  for(const c of fans.slice(0,tab==='priority'?1:2))rows.push({key:`r${c.id}`,week:t.week,el:<Tap onPress={()=>open.detail(t.id)} style={x.post}><View style={{flexDirection:'row'}}>
   <View style={{marginRight:10}}><Face name={c.name} size={40}/></View>
   <View style={{flex:1}}>
    <View style={x.nameRow}><Text translate={false} numberOfLines={1} style={[x.name,{flexShrink:1}]}>{c.name}</Text><Text translate={false} numberOfLines={1} style={[x.handle,{flexShrink:1,marginLeft:4}]}>{c.handle} · {ago(game,t.week)}</Text></View>
    <Text style={x.handle}>Replying to <Text translate={false} style={{color:C.blue}}>{myHandle(game)}</Text></Text>
    <Rich text={c.content} style={x.body}/>
    <View style={[x.actions,{justifyContent:'flex-start',gap:44}]}><Ionicons name="chatbubble-outline" size={17} color={C.muted}/><Ionicons name="repeat" size={19} color={C.muted}/><View style={x.action}><Ionicons name="heart-outline" size={17} color={C.muted}/><Text style={x.count}>{c.likes?fmt(c.likes):''}</Text></View></View>
   </View>
  </View></Tap>});
 }
 for(const t of mentions.slice(0,30))if(tab!=='priority'||t.verified)rows.push({key:`m${t.id}`,week:t.week,el:<Post game={game} act={act} t={t} open={open}/>});
 rows.sort((a,b)=>(b.week??0)-(a.week??0));
 return <View style={{flex:1}}>
  <View style={x.header}>{lead}<Text style={x.headerTitle}>Notifications</Text><View style={x.lead}/></View>
  <TopTabs tabs={[['all','All'],['priority','Priority'],['mentions','Mentions']]} value={tab} onChange={setTab}/>
  <FlatList data={rows} keyExtractor={r=>r.key} renderItem={({item})=><>{item.el}</>} contentContainerStyle={{paddingBottom:140}}
   ListEmptyComponent={<Empty title={tab==='mentions'?'Nothing to see here, yet':'Join the conversation'} body={tab==='mentions'?'When someone posts about you, you’ll find it here.':'Likes and replies on your posts show up here.'}/>}/>
 </View>;
}

function Chats({game,lead,onOpen}:{game:any;lead:ReactNode;onOpen:(id:number)=>void}){
 const [q,setQ]=useState(''),[filter,setFilter]=useState<'all'|'unread'>('all'),needle=q.trim().toLowerCase();
 const list=A.chats(game).filter((c:any)=>(filter==='all'||c.unread>0)&&(!needle||c.npc.name.toLowerCase().includes(needle)||String(c.last.content).toLowerCase().includes(needle)));
 return <View style={{flex:1}}>
  <View style={x.header}>{lead}<Text style={x.headerTitle}>Chat</Text>
   <Tap label={filter==='all'?'Showing all chats':'Showing unread chats'} onPress={()=>setFilter(filter==='all'?'unread':'all')} style={[x.lead,{justifyContent:'flex-end'}]}><Text style={{color:C.text,fontSize:16}}>{filter==='all'?'All':'Unread'}</Text><Ionicons name="chevron-down" size={16} color={C.text} style={{marginLeft:4}}/></Tap>
  </View>
  <View style={{paddingHorizontal:16,paddingVertical:8}}><Search value={q} onChange={setQ}/></View>
  <FlatList data={list} keyExtractor={(c:any)=>String(c.npcId)} contentContainerStyle={{paddingBottom:140}}
   ListEmptyComponent={<Empty title="Welcome to your inbox!" body="Drop a line to the artists you know. Tap the button below to start a chat."/>}
   renderItem={({item:c}:{item:any})=><Tap onPress={()=>onOpen(c.npcId)} style={x.chatRow}>
    <Face name={c.npc.name} size={52}/>
    <View style={{flex:1,marginLeft:14}}>
     <View style={{flexDirection:'row',alignItems:'center'}}><Text translate={false} numberOfLines={1} style={[x.name,{fontSize:16,flexShrink:1,fontWeight:c.unread?'800':'600'}]}>{c.npc.name}</Text>{c.npc.fans>1e6?<Ionicons name="checkmark-circle" size={16} color={C.blue} style={{marginLeft:2}}/>:null}<View style={{flex:1}}/><Text style={[x.handle,c.unread&&{color:C.text,fontWeight:'700'}]}>{ago(game,c.last.week??0)}</Text></View>
     <View style={{flexDirection:'row',alignItems:'center',marginTop:2}}><Text translate={false} numberOfLines={1} style={[x.body,{flex:1,marginTop:0,color:c.unread?C.text:C.muted,fontWeight:c.unread?'600':'400'}]}>{c.last.from==='player'?'You: ':''}{c.last.content}</Text>{c.unread?<View style={x.dot}/>:null}</View>
    </View>
   </Tap>}/>
 </View>;
}

function NewChat({game,onClose,onPick}:{game:any;onClose:()=>void;onPick:(id:number)=>void}){
 const [q,setQ]=useState(''),needle=q.trim().toLowerCase();
 const known=new Set<number>([...game.x.following,...game.x.messages.map((m:any)=>m.npcId)]);
 const people=game.npcs.filter((n:any)=>known.has(n.id)&&(!needle||n.name.toLowerCase().includes(needle)));
 return <InsetView style={{flex:1,backgroundColor:C.bg}}>
  <View style={x.bar}><Tap label="Close" onPress={onClose} style={{width:40}}><Ionicons name="close" size={24} color={C.text}/></Tap><Text style={x.barTitle}>New chat</Text><View style={{width:40}}/></View>
  <View style={{padding:16}}><Search value={q} onChange={setQ} placeholder="Search people you follow"/></View>
  <FlatList data={people} keyExtractor={(n:any)=>String(n.id)} ListEmptyComponent={<Empty title="No one to message yet" body="Follow artists in Connect, then come back to message them."/>}
   renderItem={({item:n}:{item:any})=><Tap onPress={()=>onPick(n.id)} style={x.chatRow}><Face name={n.name} size={44}/><View style={{marginLeft:12,flex:1}}><Text translate={false} style={x.name}>{n.name}</Text><Text translate={false} style={x.handle}>{handleOf(n.name)}</Text></View></Tap>}/>
 </InsetView>;
}

function Chat({game,act,npcId,onClose}:{game:any;act:P['act'];npcId:number;onClose:()=>void}){
 const npc=game.npcs.find((n:any)=>n.id===npcId),[text,setText]=useState('');
 const msgs=game.x.messages.filter((m:any)=>m.npcId===npcId),unread=msgs.some((m:any)=>!m.read);
 useEffect(()=>{if(unread)act(g=>A.readChat(g,npcId));},[unread]);
 const send=()=>{if(!text.trim())return;if(act(g=>A.sendMessage(g,npcId,text))!==undefined)setText('');};
 return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,backgroundColor:C.bg}}>
  <InsetView style={{flex:1}}>
   <View style={x.bar}><Tap label="Back" onPress={onClose} style={{width:40}}><Ionicons name="arrow-back" size={24} color={C.text}/></Tap>
    <View style={{flex:1,alignItems:'center'}}>{npc?<Face name={npc.name} size={28}/>:null}<Text translate={false} numberOfLines={1} style={[x.name,{marginTop:2}]}>{npc?.name||'Chat'}</Text></View><View style={{width:40}}/></View>
   <FlatList style={{flex:1}} contentContainerStyle={{padding:16}} data={msgs} keyExtractor={(m:any)=>m.id}
    ListHeaderComponent={npc?<View style={{alignItems:'center',paddingVertical:20}}><Face name={npc.name} size={64}/><Text translate={false} style={[x.name,{fontSize:18,marginTop:8}]}>{npc.name}</Text><Text translate={false} style={x.handle}>{handleOf(npc.name)}</Text><Text style={[x.handle,{marginTop:4}]}>{npc.role} · {fmt(npc.fans)} fans</Text></View>:undefined}
    renderItem={({item:m}:{item:any})=>{const sent=m.from==='player';return <View style={{alignItems:sent?'flex-end':'flex-start',marginBottom:10}}>
     <View style={[x.bubble,sent?{backgroundColor:C.blue,borderBottomRightRadius:4}:{backgroundColor:C.line,borderBottomLeftRadius:4}]}><Text translate={false} style={{color:'#fff',fontSize:16}}>{m.content}</Text></View>
     <Text style={[x.handle,{fontSize:12,marginTop:3}]}>{WeekLabel(game,m.week??0)}</Text>
    </View>;}}/>
   <View style={x.chatBar}>
    <TextInput accessibilityLabel="Message" style={x.chatInput} placeholder="Start a message" placeholderTextColor={C.muted} value={text} onChangeText={setText} onSubmitEditing={send}/>
    <Tap label="Send" onPress={send}><Ionicons name="send" size={22} color={text.trim()?C.blue:C.muted}/></Tap>
   </View>
  </InsetView>
 </KeyboardAvoidingView>;
}

// Your profile: header photo, bio and counts, with Posts, Replies and Likes tabs.
function Profile({game,act,open,onBack}:{game:any;act:P['act'];open:Open;onBack:()=>void}){
 const [tab,setTab]=useState<'posts'|'replies'|'likes'>('posts'),[edit,setEdit]=useState(false);
 const tweets=game.social.tweets,handle=myHandle(game);
 const posts=tweets.filter((t:any)=>t.isPlayer||t.retweetedBy);
 const own=posts.filter((t:any)=>!t.retweetedBy);
 const pinned=own.length>2?[...own].sort((a:any,b:any)=>b.likes-a.likes)[0]:null;
 const replies:{t:any;c:any}[]=[];
 for(const [id,list] of Object.entries(game.x.comments||{}))for(const c of list as any[])if(c.isPlayer){const t=tweets.find((w:any)=>w.id===id);if(t)replies.push({t,c});}
 const liked=tweets.filter((t:any)=>t.liked);
 const verified=own[0]?.verified;
 const top=<View>
  <ImageBackground source={game.x.cover?{uri:game.x.cover}:IMG.aesthetics[0]} style={x.banner}>
   <Tap label="Back" onPress={onBack} style={x.round}><Ionicons name="arrow-back" size={20} color="#fff"/></Tap>
  </ImageBackground>
  <View style={{paddingHorizontal:16}}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end',marginTop:-36}}>
    <View style={{borderWidth:4,borderColor:C.bg,borderRadius:48}}><Avatar name={game.player.name} uri={playerAvatar(game)} size={80}/></View>
    <Tap onPress={()=>setEdit(true)} style={[x.follow,x.followingBtn,{marginBottom:4}]}><Text style={[x.followText,{color:C.text}]}>Edit profile</Text></Tap>
   </View>
   <View style={[x.nameRow,{marginTop:10}]}><Text translate={false} style={{color:C.text,fontSize:24,fontWeight:'800'}}>{game.player.name}</Text>{verified?<Ionicons name="checkmark-circle" size={22} color={C.blue} style={{marginLeft:4}}/>:null}</View>
   <Text translate={false} style={[x.handle,{fontSize:16}]}>{handle}</Text>
   {game.x.bio?<Rich text={game.x.bio} style={[x.body,{marginTop:12}]}/>:<Text style={[x.handle,{marginTop:12}]}>Add a bio from Edit profile.</Text>}
   <View style={{flexDirection:'row',alignItems:'center',marginTop:12}}><Ionicons name="calendar-outline" size={16} color={C.muted}/><Text style={[x.handle,{marginLeft:6}]}>Joined {WeekLabel(game,0,{year:true})}</Text></View>
   <View style={{flexDirection:'row',gap:20,marginTop:12,marginBottom:14}}>
    <Text style={x.handle}><Text style={{color:C.text,fontWeight:'700'}}>{fmt(game.x.following.length)}</Text> Following</Text>
    <Text style={x.handle}><Text style={{color:C.text,fontWeight:'700'}}>{fmt(game.x.followers)}</Text> Followers</Text>
   </View>
  </View>
  <TopTabs tabs={[['posts','Posts'],['replies','Replies'],['likes','Likes']]} value={tab} onChange={setTab}/>
 </View>;
 const data:any[]=tab==='posts'?(pinned?[{pin:pinned},...posts.filter((t:any)=>t.id!==pinned.id)]:posts):tab==='replies'?replies:liked;
 return <View style={{flex:1}}>
  <FlatList data={data} keyExtractor={(d:any,i)=>tab==='replies'?`${d.c.id}`:d.pin?`pin${d.pin.id}`:d.id} ListHeaderComponent={top} contentContainerStyle={{paddingBottom:140}}
   ListEmptyComponent={<Empty title={tab==='likes'?'No likes yet':tab==='replies'?'No replies yet':'No posts yet'} body={tab==='likes'?'Tap the heart on any post to show it some love.':tab==='replies'?'When you reply to a post, it shows up here.':'When you post, it shows up here.'}/>}
   renderItem={({item})=>tab==='replies'?<Tap onPress={()=>open.detail(item.t.id)} style={x.post}><View style={{flexDirection:'row'}}>
    <View style={{marginRight:10}}><Avatar name={game.player.name} uri={playerAvatar(game)} size={40}/></View>
    <View style={{flex:1}}><View style={x.nameRow}><Text translate={false} numberOfLines={1} style={[x.name,{flexShrink:1}]}>{game.player.name}</Text><Text translate={false} numberOfLines={1} style={[x.handle,{flexShrink:1,marginLeft:4}]}>{handle}</Text></View>
     <Text style={x.handle}>Replying to <Text translate={false} style={{color:C.blue}}>{item.t.handle}</Text></Text><Rich text={item.c.content} style={x.body}/></View>
   </View></Tap>:item.pin?<Post game={game} act={act} t={item.pin} open={open} pinned/>:<Post game={game} act={act} t={item} open={open}/>}/>
  <Modal visible={edit} animationType="slide" onRequestClose={()=>setEdit(false)}>{edit?<EditProfile game={game} act={act} onClose={()=>setEdit(false)}/>:null}</Modal>
 </View>;
}

function EditProfile({game,act,onClose}:{game:any;act:P['act'];onClose:()=>void}){
 const [handle,setHandle]=useState(myHandle(game).slice(1)),[bio,setBio]=useState(game.x.bio??''),[cover,setCover]=useState<string|null>(game.x.cover||null),[err,setErr]=useState('');
 const save=()=>{const h=handle.replace(/^@/,'').trim();act(g=>{if(h)g.x.handle=h;g.x.bio=bio;if(cover)g.x.cover=cover;});onClose();};
 const pick=async()=>{try{const uri=await pickPhoto([3,1],600);if(uri)setCover(uri);}catch(e:any){setErr(String(e?.message||'Could not open your photos.'));}};
 return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,backgroundColor:C.bg}}>
  <InsetView style={{flex:1}}>
   <View style={x.bar}><Tap onPress={onClose} style={{width:60}}><Text style={{color:C.text,fontSize:16}}>Cancel</Text></Tap><Text style={x.barTitle}>Edit profile</Text><Tap onPress={save} style={{width:60,alignItems:'flex-end'}}><Text style={{color:C.text,fontSize:16,fontWeight:'800'}}>Save</Text></Tap></View>
   <ScrollView keyboardShouldPersistTaps="handled">
    <Tap label="Change header photo" onPress={pick}><ImageBackground source={cover?{uri:cover}:IMG.aesthetics[0]} style={[x.banner,{alignItems:'center',justifyContent:'center'}]}><View style={x.round}><Ionicons name="camera-outline" size={20} color="#fff"/></View></ImageBackground></Tap>
    {err?<Text style={{color:C.pink,padding:16}}>{err}</Text>:null}
    <View style={{padding:16,gap:18}}>
     <View><Text style={x.label}>Name</Text><Text translate={false} style={[x.body,{marginTop:4}]}>{game.player.name}</Text></View>
     <View><Text style={x.label}>Username</Text><TextInput accessibilityLabel="Username" value={handle} onChangeText={setHandle} autoCapitalize="none" style={x.field}/></View>
     <View><Text style={x.label}>Bio</Text><TextInput accessibilityLabel="Bio" value={bio} onChangeText={setBio} multiline maxLength={160} style={[x.field,{minHeight:70}]}/></View>
    </View>
   </ScrollView>
  </InsetView>
 </KeyboardAvoidingView>;
}

const hair=StyleSheet.hairlineWidth;
const x=StyleSheet.create({
 main:{flex:1,backgroundColor:C.bg},
 header:{height:52,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12},
 lead:{width:72,flexDirection:'row',alignItems:'center'},
 logo:{width:26,height:26},
 headerTitle:{color:C.text,fontSize:18,fontWeight:'800'},
 topTabs:{flexDirection:'row',borderBottomWidth:hair,borderBottomColor:C.line},
 topTab:{alignItems:'center',paddingHorizontal:12,paddingTop:12},
 topTabText:{color:C.muted,fontSize:15,fontWeight:'600',paddingBottom:12},
 topTabBar:{height:4,borderRadius:2,minWidth:56,alignSelf:'stretch',marginHorizontal:8,backgroundColor:'transparent'},
 post:{paddingHorizontal:16,paddingTop:12,paddingBottom:4,borderBottomWidth:hair,borderBottomColor:C.line},
 social:{flexDirection:'row',alignItems:'center',marginBottom:4},
 socialText:{color:C.muted,fontSize:13,fontWeight:'700'},
 thread:{flex:1,width:2,backgroundColor:C.line,marginTop:4},
 replied:{flexDirection:'row',alignItems:'center',paddingVertical:10},
 nameRow:{flexDirection:'row',alignItems:'center'},
 name:{color:C.text,fontWeight:'700',fontSize:15},
 handle:{color:C.muted,fontSize:15},
 body:{color:C.text,fontSize:15,lineHeight:20,marginTop:2},
 quoted:{marginTop:10,padding:12,borderRadius:16,borderWidth:1,borderColor:C.line},
 actions:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:10,marginBottom:8,paddingRight:4},
 action:{flexDirection:'row',alignItems:'center',minWidth:44},
 count:{color:C.muted,fontSize:13,marginLeft:4},
 fab:{position:'absolute',right:16,width:56,height:56,borderRadius:28,backgroundColor:C.blue,alignItems:'center',justifyContent:'center',shadowColor:'#1D9BF0',shadowOpacity:.35,shadowRadius:8,shadowOffset:{width:0,height:2},elevation:6,zIndex:5},
 nav:{flexDirection:'row',borderTopWidth:hair,borderTopColor:C.line,backgroundColor:C.bg,paddingTop:8},
 navItem:{flex:1,alignItems:'center',justifyContent:'center',height:40},
 navBadge:{position:'absolute',top:-2,left:'52%',backgroundColor:C.blue,borderRadius:10,minWidth:20,height:20,paddingHorizontal:5,alignItems:'center',justifyContent:'center',borderWidth:1.5,borderColor:C.bg},
 navBadgeText:{color:'#fff',fontSize:11,fontWeight:'800'},
 shade:{flex:1,backgroundColor:'rgba(91,112,131,.4)',justifyContent:'flex-end'},
 sheet:{backgroundColor:C.bg,borderTopLeftRadius:18,borderTopRightRadius:18,paddingHorizontal:16,paddingTop:8},
 grabber:{alignSelf:'center',width:36,height:4,borderRadius:2,backgroundColor:'#3E4144',marginBottom:12},
 sheetRow:{flexDirection:'row',alignItems:'center',gap:14,paddingVertical:14},
 sheetText:{color:C.text,fontSize:17,fontWeight:'700'},
 cancel:{alignItems:'center',paddingVertical:13,borderRadius:24,borderWidth:1,borderColor:'#536471',marginTop:10,marginBottom:12},
 composeTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingHorizontal:16,height:52},
 postBtn:{backgroundColor:C.blue,borderRadius:20,paddingHorizontal:18,paddingVertical:8},
 composeInput:{color:C.text,fontSize:18,minHeight:120,textAlignVertical:'top',paddingTop:8},
 composeBottom:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingVertical:12,borderTopWidth:hair,borderTopColor:C.line},
 bar:{height:52,flexDirection:'row',alignItems:'center',paddingHorizontal:12,borderBottomWidth:hair,borderBottomColor:C.line},
 barTitle:{flex:1,textAlign:'center',color:C.text,fontSize:17,fontWeight:'800'},
 stats:{flexDirection:'row',gap:18,paddingVertical:12,borderTopWidth:hair,borderTopColor:C.line},
 statsText:{color:C.muted,fontSize:14},statsNum:{color:C.text,fontWeight:'700'},
 replyBar:{borderTopWidth:hair,borderTopColor:C.line,padding:10},
 replyInput:{flex:1,color:C.text,fontSize:16,maxHeight:100,minHeight:38,paddingHorizontal:14,paddingTop:9,paddingBottom:9,backgroundColor:C.field,borderRadius:20},
 search:{flexDirection:'row',alignItems:'center',backgroundColor:C.field,borderRadius:20,paddingHorizontal:14,height:38,gap:8},
 searchInput:{flex:1,color:C.text,fontSize:15,paddingVertical:0},
 section:{color:C.text,fontSize:20,fontWeight:'800',paddingHorizontal:16,paddingTop:16,paddingBottom:8},
 news:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingVertical:14,borderBottomWidth:hair,borderBottomColor:C.line},
 newsTitle:{color:C.text,fontSize:16,fontWeight:'800',lineHeight:21},
 newsImage:{width:76,height:76,borderRadius:12},
 trend:{flexDirection:'row',alignItems:'flex-start',paddingHorizontal:16,paddingVertical:12,borderBottomWidth:hair,borderBottomColor:C.line},
 trendWhere:{color:C.muted,fontSize:13},trendTopic:{color:C.text,fontSize:16,fontWeight:'800',marginVertical:2},
 person:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingVertical:12},
 follow:{backgroundColor:C.text,borderRadius:20,paddingHorizontal:16,paddingVertical:7},
 followingBtn:{backgroundColor:'transparent',borderWidth:1,borderColor:'#536471'},
 followText:{color:'#0F1419',fontWeight:'800',fontSize:14},
 note:{flexDirection:'row',paddingHorizontal:16,paddingVertical:12,borderBottomWidth:hair,borderBottomColor:C.line},
 chatRow:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingVertical:12},
 dot:{width:10,height:10,borderRadius:5,backgroundColor:C.blue,marginLeft:8},
 bubble:{maxWidth:'80%',paddingHorizontal:14,paddingVertical:10,borderRadius:22},
 chatBar:{flexDirection:'row',alignItems:'center',gap:10,margin:10,paddingHorizontal:14,backgroundColor:C.field,borderRadius:22,height:44},
 chatInput:{flex:1,color:C.text,fontSize:16,paddingVertical:0},
 banner:{height:130,backgroundColor:'#333'},
 round:{margin:12,width:34,height:34,borderRadius:17,backgroundColor:'rgba(0,0,0,.55)',alignItems:'center',justifyContent:'center'},
 label:{color:C.muted,fontSize:14},
 field:{color:C.text,fontSize:16,borderBottomWidth:1,borderBottomColor:C.line,paddingVertical:8},
});
