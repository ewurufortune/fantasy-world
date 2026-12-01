import {useState,type ReactNode} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import Text from '../../CampaignText';
import TextInput from '../../LocalizedTextInput';
import {A,Art,Avatar,IMG,Ionicons,MaterialIcons,Tap,fmt,handleOf,pickSeed,seed,pkgById,playerAvatar} from './kit';
import type {P} from '../ui';

// YouTube, drawn like the dark iOS app: logo row, feed chips, a featured video, the Shorts shelf and a
// bottom tab bar; your channel page; and a YouTube Studio style Analytics page. Every view, play and
// subscriber comes from the sales engine (classic-apps youTubeChannel / youTubeAnalytics).
// Ticket Master (EP1's Ticket King) lives in TicketMasterApp.tsx.
const BG='#0f0f0f',INK='#f1f1f1',SUB='#aaaaaa',CHIP='#272727',LINE='#3f3f3f',RED='#ff0033',NAVY='#0b1a2a',BLUE='#3ea6ff';
const all=(game:any)=>[...game.packages.released,...game.npcPackages.released];
const creatorOf=(game:any,p:any)=>p.isPlayerPackage?{id:'player',name:game.player.name,isPlayer:true}:(game.npcs.find((n:any)=>n.id===p.collaborators[0]?.id)||p.collaborators[0]||{name:'Unknown'});
const thumb=(p:any,width:number,height:number,radius=0,style?:any)=><Art item={{id:p.id,name:p.name,kind:'track',cover:p.cover}} width={width} height={height} radius={radius} style={style}/>;
const ago=(w:number=0)=>w<1?'Just now':w<5?`${w}w ago`:w<52?`${Math.max(1,Math.round(w/4.35))}mo ago`:`${Math.floor(w/52)}y ago`;
const agoLong=(w:number=0)=>w<1?'This week':w<5?`${w} week${w===1?'':'s'} ago`:w<52?`${Math.max(1,Math.round(w/4.35))} months ago`:`${Math.floor(w/52)} years ago`;
// Music videos run two and a half to five minutes; a song's Short is under a minute.
const duration=(id:string)=>{const t=150+Math.floor(seed(`${id}len`)*150);return `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;};
const shortDate=(iso:string)=>new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric'});

type Tab='home'|'shorts'|'you'|'analytics';

export function YouTubeApp(props:P&{start?:Tab}){
 const {game,go,back,start='home'}=props;
 const [tab,setTab]=useState<Tab>(start),[shortId,setShortId]=useState<string|undefined>();
 // A chevron leaves the app from the page it was opened on, and otherwise steps back inside it.
 const leave=(from:Tab)=>()=>{if(from===start)back();else setTab(from==='analytics'?'you':'home');};
 return <View style={{flex:1,backgroundColor:BG}}>
  <View style={{flex:1}}>
   {tab==='home'?<Home {...props} onBack={leave('home')} openChannel={()=>setTab('you')} openShort={(id:string)=>{setShortId(id);setTab('shorts');}}/>:
    tab==='shorts'?<Shorts game={game} startId={shortId} onBack={leave('shorts')}/>:
    tab==='you'?<Channel {...props} onBack={leave('you')} openAnalytics={()=>setTab('analytics')}/>:
    <Analytics game={game} go={go} onBack={leave('analytics')}/>}
  </View>
  <View style={yt.tabBar}>
   <TabButton label="Home" on={tab==='home'} onPress={()=>setTab('home')}><Ionicons name={tab==='home'?'home':'home-outline'} size={25} color={INK}/></TabButton>
   <TabButton label="Shorts" on={tab==='shorts'} onPress={()=>{setShortId(undefined);setTab('shorts');}}><ShortsMark size={24} filled={tab==='shorts'}/></TabButton>
   <TabButton label="Create" onPress={()=>go({name:'createVideo'})}><Ionicons name="add-circle-outline" size={32} color={INK}/></TabButton>
   <TabButton label="You" on={tab==='you'||tab==='analytics'} onPress={()=>setTab('you')}><View style={[yt.tabAvatar,(tab==='you'||tab==='analytics')&&{borderColor:INK}]}><Avatar name={game.player.name} uri={playerAvatar(game)} size={26}/></View></TabButton>
  </View>
 </View>;
}
function TabButton({label,on,onPress,children}:{label:string;on?:boolean;onPress:()=>void;children:ReactNode}){
 return <Tap label={label} onPress={onPress} style={yt.tab}><View accessibilityState={{selected:!!on}}>{children}</View></Tap>;
}

// The red Shorts mark: a tilted rounded tile with a play cut-out.
function ShortsMark({size=26,filled=true}:{size?:number;filled?:boolean}){
 return <View style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
  <View style={{position:'absolute',width:size*.62,height:size*.9,borderRadius:size*.3,transform:[{rotate:'28deg'}],backgroundColor:filled?RED:'transparent',borderWidth:filled?0:2,borderColor:INK}}/>
  <Ionicons name="play" size={size*.36} color={filled?'#fff':INK} style={{marginLeft:size*.05}}/>
 </View>;
}
function Logo(){
 return <View style={{flexDirection:'row',alignItems:'center'}} accessible accessibilityRole="header" accessibilityLabel="YouTube">
  <View style={yt.logoBadge}><Ionicons name="play" size={15} color="#fff" style={{marginLeft:2}}/></View>
  <Text translate={false} style={yt.logoText}>YouTube</Text>
 </View>;
}
function IconButton({name,label,onPress,badge}:{name:any;label:string;onPress?:()=>void;badge?:string}){
 return <Tap label={label} onPress={onPress} style={yt.iconButton}>
  <Ionicons name={name} size={24} color={INK}/>
  {badge?<View style={yt.badge}><Text style={yt.badgeText}>{badge}</Text></View>:null}
 </Tap>;
}
const Back=({onPress}:{onPress:()=>void})=><Tap label="Back" onPress={onPress} style={yt.iconButton}><Ionicons name="chevron-back" size={28} color={INK}/></Tap>;
function DurationTag({text,style}:{text:string;style?:any}){return <View style={[yt.duration,style]}><Text style={yt.durationText}>{text}</Text></View>;}

// ---------- Home ----------
const CHIPS=['Home','Subs','Music','Live','More'] as const;
function Home({game,go,onBack,openChannel,openShort}:P&{onBack:()=>void;openChannel:()=>void;openShort:(id:string)=>void}){
 const {width}=useWindowDimensions(),W=Math.min(width,760);
 const [chip,setChip]=useState<typeof CHIPS[number]>('Home');
 const videos=all(game).filter((p:any)=>p.type==='Video Shoots');
 const subs=new Set<string>(game.packages.released.flatMap((p:any)=>(p.collaborators||[]).map((c:any)=>c.id)));
 const feed=chip==='Live'||chip==='More'?[]:
  chip==='Music'?[...videos].sort((a:any,b:any)=>A.videoViewsOf(b)-A.videoViewsOf(a)).slice(0,12):
  chip==='Subs'?videos.filter((p:any)=>p.isPlayerPackage||(p.collaborators||[]).some((c:any)=>subs.has(c.id))).sort((a:any,b:any)=>(a.weeksOut||0)-(b.weeksOut||0)).slice(0,12):
  [...videos].sort((a:any,b:any)=>(b.weeklySales?.at(-1)||0)-(a.weeklySales?.at(-1)||0)).slice(0,12);
 const fresh=videos.filter((p:any)=>(p.weeksOut||0)<=1).length;
 // The Shorts shelf: this week's most-played songs on YouTube, cut as vertical clips.
 const shorts=all(game).filter((p:any)=>p.type==='Studio Recording').map((p:any)=>({p,plays:A.songYouTubePlays(p)})).filter((x:any)=>x.plays>0).sort((a:any,b:any)=>(b.p.sales?.weeks?.at(-1)?.streams?.youtube||0)-(a.p.sales?.weeks?.at(-1)?.streams?.youtube||0)).slice(0,8);
 const shortW=(W-44)/2;
 return <ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:20}}>
  <View style={yt.topRow}>
   <Back onPress={onBack}/>
   <Logo/>
   <View style={{flex:1}}/>
   <IconButton name="tv-outline" label="Cast"/>
   <IconButton name="notifications-outline" label={`Notifications, ${fresh} new`} badge={fresh?fresh>9?'9+':String(fresh):undefined}/>
   <IconButton name="search-outline" label="Search"/>
  </View>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:8}} style={{borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:'#222'}}>
   {CHIPS.map(c=><Tap key={c} label={c} onPress={()=>setChip(c)} style={yt.chip}><Text style={[yt.chipText,chip===c&&{color:INK}]}>{c}</Text>{chip===c?<View style={yt.chipLine}/>:null}</Tap>)}
  </ScrollView>
  {chip==='Live'?<Empty icon="radio-outline" text="Nobody is live right now. Tours and festivals show here while they're on."/>:
   chip==='More'?<Empty icon="apps-outline" text="Gaming, News, Sports and Learning are coming soon."/>:
   !feed.length?<Empty icon="videocam-outline" text="No music videos yet. Shoot one from Create a Music Video, or tap + below."/>:<>
   <VideoCard game={game} go={go} p={feed[0]} W={W} featured openChannel={openChannel}/>
   {chip==='Home'&&shorts.length?<View style={{paddingTop:22,paddingBottom:8}}>
    <View style={yt.shelfHead}><ShortsMark size={34}/><Text style={yt.shelfTitle}>Shorts</Text><View style={{flex:1}}/><Ionicons name="ellipsis-horizontal" size={20} color={INK}/></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:12,gap:10}}>
     {shorts.map(({p}:any)=><Tap key={p.id} label={p.name} onPress={()=>openShort(p.id)} style={{width:shortW,height:shortW*1.5,borderRadius:10,overflow:'hidden',backgroundColor:CHIP}}>
      {thumb(p,shortW,shortW*1.5)}
      <View style={yt.shortShade}/>
      {(p.weeksOut||0)<=1?<View style={yt.newTag}><Text style={{color:'#000',fontWeight:'700',fontSize:12}}>New</Text></View>:null}
      <Ionicons name="ellipsis-vertical" size={16} color="#fff" style={{position:'absolute',top:10,right:6,transform:[{rotate:'90deg'}]}}/>
      <Text numberOfLines={2} style={yt.shortTitle}>{p.name}</Text>
     </Tap>)}
    </ScrollView>
   </View>:null}
   {feed.slice(1).map((p:any)=><VideoCard key={p.id} game={game} go={go} p={p} W={W} openChannel={openChannel}/>)}
  </>}
 </ScrollView>;
}
function Empty({icon,text}:{icon:any;text:string}){return <View style={{alignItems:'center',padding:40,gap:12}}><Ionicons name={icon} size={40} color={SUB}/><Text style={[yt.sub,{textAlign:'center'}]}>{text}</Text></View>;}

function VideoCard({game,go,p,W,featured,openChannel}:{game:any;go:P['go'];p:any;W:number;featured?:boolean;openChannel:()=>void}){
 const c=creatorOf(game,p),h=W*9/16,watched=featured?Math.max(.02,Math.min(.4,seed(`${p.id}w`)*.4)):0;
 return <View style={featured?{backgroundColor:NAVY,borderBottomLeftRadius:16,borderBottomRightRadius:16,overflow:'hidden'}:{marginTop:14}}>
  <Tap label={`Play ${p.name}`} onPress={()=>go({name:'videoPage',id:p.id})}>
   {thumb(p,W,h)}
   {featured?<View style={{position:'absolute',top:12,right:12,gap:10}}>
    <View style={yt.overlayButton}><Ionicons name="volume-mute" size={20} color="#fff"/></View>
    <View style={yt.overlayButton}><MaterialIcons name="closed-caption" size={20} color="#fff"/></View>
   </View>:null}
   <DurationTag text={duration(p.id)} style={{position:'absolute',right:10,bottom:featured?10:8}}/>
   {featured?<View style={yt.progressTrack}><View style={[yt.progressFill,{width:`${watched*100}%`}]}/><View style={[yt.progressDot,{left:`${watched*100}%`}]}/></View>:null}
  </Tap>
  <View style={{flexDirection:'row',paddingHorizontal:12,paddingTop:12,paddingBottom:featured?20:6,gap:12}}>
   <Tap label={c.name} onPress={c.isPlayer?openChannel:undefined}><Avatar name={c.name} uri={c.isPlayer?playerAvatar(game):null} size={38}/></Tap>
   <Pressable style={{flex:1}} onPress={()=>go({name:'videoPage',id:p.id})}>
    <Text numberOfLines={2} style={yt.title}>{p.name}</Text>
    <Text numberOfLines={2} style={[yt.sub,{marginTop:4}]}>{c.name}   ▷{fmt(A.videoViewsOf(p))}   {ago(p.weeksOut)}</Text>
   </Pressable>
   <Ionicons name="ellipsis-horizontal" size={20} color={INK} style={{marginTop:4}}/>
  </View>
 </View>;
}

// ---------- Shorts: your songs and the week's biggest, one per screen ----------
function Shorts({game,onBack,startId}:{game:any;onBack:()=>void;startId?:string}){
 const [height,setHeight]=useState(0);const {width}=useWindowDimensions(),W=Math.min(width,760);
 const list=all(game).filter((p:any)=>p.type==='Studio Recording').map((p:any)=>({p,plays:A.songYouTubePlays(p)})).filter((x:any)=>x.plays>0).sort((a:any,b:any)=>b.plays-a.plays).slice(0,20);
 return <View style={{flex:1,backgroundColor:'#000'}} onLayout={e=>setHeight(e.nativeEvent.layout.height)}>
  {height?<ScrollView pagingEnabled showsVerticalScrollIndicator={false} snapToInterval={height} decelerationRate="fast" contentOffset={{x:0,y:Math.max(0,list.findIndex((x:any)=>x.p.id===startId))*height}}>
   {list.length?list.map(({p,plays}:any)=>{const c=creatorOf(game,p),e=A.youTubeEngagement(p.id,plays);return <View key={p.id} style={{height,width:W,justifyContent:'flex-end'}}>
    <View style={StyleSheet.absoluteFill}>{thumb(p,W,height)}</View>
    <View style={yt.shortsShade}/>
    <View style={{position:'absolute',right:10,bottom:90,alignItems:'center',gap:18}}>
     {([['thumbs-up',fmt(e.likes)],['thumbs-down','Dislike'],['chatbubble-ellipses',fmt(e.comments)],['arrow-redo',fmt(e.shares)]] as const).map(([i,l])=><View key={i} style={{alignItems:'center'}}><View style={yt.shortsAction}><Ionicons name={i} size={24} color="#fff"/></View><Text style={yt.shortsActionText}>{l}</Text></View>)}
    </View>
    <View style={{padding:16,paddingRight:80,paddingBottom:24,gap:8}}>
     <View style={{flexDirection:'row',alignItems:'center',gap:10}}><Avatar name={c.name} uri={c.isPlayer?playerAvatar(game):null} size={32}/><Text style={{color:'#fff',fontWeight:'700'}}>{handleOf(c.name)}</Text>{c.isPlayer?null:<View style={yt.subscribePill}><Text style={{color:'#000',fontWeight:'700',fontSize:13}}>Subscribe</Text></View>}</View>
     <Text numberOfLines={2} style={{color:'#fff',fontSize:15}}>{p.name}</Text>
     <Text style={{color:'#ddd',fontSize:13}}>♫ {c.name} · {fmt(plays)} views</Text>
    </View>
   </View>;}):<View style={{height,alignItems:'center',justifyContent:'center'}}><Empty icon="musical-notes-outline" text="Release a song and its clips show up here."/></View>}
  </ScrollView>:null}
  <View style={{position:'absolute',top:0,left:0,right:0,flexDirection:'row',alignItems:'center',paddingHorizontal:4,paddingTop:4,backgroundColor:'rgba(0,0,0,.45)'}}>
   <Back onPress={onBack}/><Text style={{color:'#fff',fontSize:20,fontWeight:'700'}}>Shorts</Text><View style={{flex:1}}/><IconButton name="search-outline" label="Search"/>
  </View>
 </View>;
}

// ---------- Your channel ----------
const CHANNEL_TABS=['Home','Videos','Shorts','Playlists','Posts'] as const;
function Channel({game,act,go,onBack,openAnalytics}:P&{onBack:()=>void;openAnalytics:()=>void}){
 const {width}=useWindowDimensions(),W=Math.min(width,760);
 const [tab,setTab]=useState<typeof CHANNEL_TABS[number]>('Videos'),[order,setOrder]=useState<'Latest'|'Popular'|'Oldest'>('Latest');
 const [editMode,setEditMode]=useState(false),[editing,setEditing]=useState<string|null>(null),[name,setName]=useState(''),[more,setMore]=useState(false);
 const mine=game.packages.released.filter((p:any)=>p.type==='Video Shoots');
 const channel=A.youTubeChannel(game,'player'),subs=A.youTubeSubscribers(channel.total);
 const byNew=(a:any,b:any)=>(b.releaseWeek??0)-(a.releaseWeek??0);
 const videos=order==='Popular'?[...mine].sort((a:any,b:any)=>A.videoViewsOf(b)-A.videoViewsOf(a)):order==='Oldest'?[...mine].sort(byNew).reverse():[...mine].sort(byNew);
 const albums=game.packages.released.filter((p:any)=>p.type==='Album');
 const posts=(game.social?.tweets||[]).filter((t:any)=>t.isPlayer&&!t.retweetedBy).slice(0,20);
 const fans=game.npcs.filter((n:any)=>n.role==='Artiste').slice(0,3);
 const handle=game.x?.handle?`@${String(game.x.handle).replace(/^@/,'')}`:handleOf(game.player.name);
 const about=game.x?.bio||`${game.player.name} makes ${game.genre?.last||'pop'} music. ${mine.length} music video${mine.length===1?'':'s'} and ${channel.songs.length} song${channel.songs.length===1?'':'s'} on YouTube, ${fmt(channel.total)} views in all: ${fmt(channel.videoViews)} from music videos and ${fmt(channel.songPlays)} from songs.`;
 const save=(id:string)=>{const n=name.trim();if(n)act(g=>{const p=g.packages.released.find((x:any)=>x.id===id);if(p)p.name=n;});setEditing(null);};
 const row=(v:any)=>{const views=A.videoViewsOf(v),e=A.youTubeEngagement(v.id,views);
  if(editing===v.id)return <View key={v.id} style={yt.editBlock}>
   <Text style={[yt.sub,{fontSize:12,marginBottom:6}]}>Rename “{v.name}”</Text>
   <TextInput accessibilityLabel="New title" style={yt.editInput} value={name} onChangeText={setName} placeholder="Enter new title" placeholderTextColor="#777" autoFocus onSubmitEditing={()=>save(v.id)}/>
   <View style={{flexDirection:'row',gap:10,marginTop:10}}>
    <Tap label="Save" onPress={()=>save(v.id)} style={[yt.pill,{backgroundColor:INK}]}><Text style={{color:'#000',fontWeight:'700'}}>Save</Text></Tap>
    <Tap label="Cancel" onPress={()=>setEditing(null)} style={yt.pill}><Text style={{color:INK,fontWeight:'700'}}>Cancel</Text></Tap>
   </View>
  </View>;
  return <Tap key={v.id} label={v.name} onPress={()=>go({name:'videoPage',id:v.id})} style={yt.listRow}>
   <View>{thumb(v,W*.42,W*.42*9/16,10)}<DurationTag text={duration(v.id)} style={{position:'absolute',right:6,bottom:6}}/></View>
   <View style={{flex:1}}>
    <Text numberOfLines={2} style={[yt.title,{fontWeight:'500'}]}>{v.name}</Text>
    <Text style={[yt.sub,{marginTop:3}]}>{fmt(views)} · {ago(v.weeksOut)}</Text>
    <View style={{flexDirection:'row',alignItems:'center',gap:12,marginTop:6}}>
     <Ionicons name="link-outline" size={18} color={INK}/>
     <View style={yt.stat}><Ionicons name="thumbs-up-outline" size={17} color={INK}/><Text style={yt.statText}>{fmt(e.likes)}</Text></View>
     <View style={yt.stat}><MaterialIcons name="chat-bubble-outline" size={16} color={INK}/><Text style={yt.statText}>{fmt(e.comments)}</Text></View>
    </View>
   </View>
   {editMode?<Tap label={`Rename ${v.name}`} onPress={()=>{setName(v.name);setEditing(v.id);}} style={yt.renameButton}><Ionicons name="pencil" size={16} color={INK}/></Tap>:<Ionicons name="ellipsis-vertical" size={18} color={INK}/>}
  </Tap>;};
 const tileW=(W-32-8)/3;
 return <ScrollView style={{flex:1}} keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom:24}}>
  <View style={yt.topRow}><Back onPress={onBack}/><View style={{flex:1}}/><IconButton name="tv-outline" label="Cast"/><IconButton name="search-outline" label="Search"/><IconButton name="ellipsis-vertical" label="More"/></View>
  <View style={{paddingHorizontal:16}}>
   <Image source={game.x?.cover?{uri:game.x.cover}:IMG.aesthetics[0]} resizeMode="cover" style={{width:'100%',height:(W-32)*.27,borderRadius:12,backgroundColor:CHIP}}/>
   <View style={{flexDirection:'row',alignItems:'center',marginTop:16,gap:16}}>
    <Avatar name={game.player.name} uri={playerAvatar(game)} size={84}/>
    <View style={{flex:1}}>
     <Text numberOfLines={1} style={{color:INK,fontSize:26,fontWeight:'700'}}>{game.player.name}</Text>
     <Text style={{color:INK,fontSize:14,fontWeight:'500',marginTop:4}}>{handle}</Text>
     <View style={{flexDirection:'row',alignItems:'center',marginTop:6}}>
      {fans.map((n:any,i:number)=><Avatar key={n.id} name={n.name} size={20} style={{marginLeft:i?-6:0,borderWidth:1,borderColor:BG}}/>)}
      <Text style={[yt.sub,{marginLeft:fans.length?8:0}]}>{fmt(subs)} subscribers ›</Text>
     </View>
    </View>
   </View>
   <Pressable onPress={()=>setMore(!more)}><Text numberOfLines={more?undefined:2} style={[yt.sub,{marginTop:14,lineHeight:20}]}>{about}</Text>{more?null:<Text style={{position:'absolute',right:0,bottom:0,color:INK,fontWeight:'600',lineHeight:20,backgroundColor:BG,paddingLeft:6}}>...more</Text>}</Pressable>
   <View style={{flexDirection:'row',gap:10,marginTop:16}}>
    <Tap label="Analytics" onPress={openAnalytics} style={yt.bigButton}><Ionicons name="stats-chart-outline" size={20} color={INK}/><Text style={yt.bigButtonText}>Analytics</Text></Tap>
    <Tap label={editMode?'Done editing':'Edit channel'} onPress={()=>{setEditMode(!editMode);setEditing(null);if(!editMode)setTab('Videos');}} style={[yt.bigButton,editMode&&{backgroundColor:INK}]}><Ionicons name={editMode?'checkmark':'pencil-outline'} size={20} color={editMode?'#000':INK}/><Text style={[yt.bigButtonText,editMode&&{color:'#000'}]}>{editMode?'Done':'Edit channel'}</Text></Tap>
   </View>
  </View>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop:18,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:LINE}} contentContainerStyle={{paddingHorizontal:8}}>
   {CHANNEL_TABS.map(t=><Tap key={t} label={t} onPress={()=>setTab(t)} style={yt.channelTab}><Text style={[yt.channelTabText,tab===t&&{color:INK}]}>{t}</Text>{tab===t?<View style={yt.channelTabLine}/>:null}</Tap>)}
  </ScrollView>
  {tab==='Videos'?<>
   <View style={{flexDirection:'row',gap:10,padding:16}}>{(['Latest','Popular','Oldest'] as const).map(o=><Tap key={o} label={o} onPress={()=>setOrder(o)} style={[yt.sortChip,order===o&&{backgroundColor:INK}]}><Text style={{color:order===o?'#000':INK,fontWeight:'600',fontSize:15}}>{o}</Text></Tap>)}</View>
   {editMode?<Text style={[yt.sub,{paddingHorizontal:16,marginBottom:8}]}>Tap the pencil on a video to rename it.</Text>:null}
   {videos.length?videos.map(row):<Empty icon="videocam-outline" text="No music videos yet. Shoot one from Create a Music Video in the Workspace Hub."/>}
  </>:tab==='Home'?<View style={{paddingTop:16}}>
   {videos.length?<><Text style={yt.section}>Latest</Text><VideoCard game={game} go={go} p={[...mine].sort(byNew)[0]} W={W} openChannel={()=>{}}/>
    <Text style={[yt.section,{marginTop:20}]}>Popular</Text>{[...mine].sort((a:any,b:any)=>A.videoViewsOf(b)-A.videoViewsOf(a)).slice(0,5).map(row)}</>:<Empty icon="videocam-outline" text="Your channel is empty for now."/>}
   <Text style={[yt.sub,{padding:16}]}>Total views: {fmt(channel.total)} · {fmt(channel.videoViews)} from music videos · {fmt(channel.songPlays)} from your songs</Text>
  </View>:tab==='Shorts'?<View style={{flexDirection:'row',flexWrap:'wrap',gap:4,padding:16}}>
   {channel.songs.length?channel.songs.map((x:any)=>{const p=pkgById(game,x.id)||{id:x.id,name:x.name};return <Tap key={x.id} label={x.name} onPress={()=>go({name:'track',id:x.id})} style={{width:tileW,height:tileW*1.7,borderRadius:6,overflow:'hidden'}}>
    {thumb(p,tileW,tileW*1.7)}<View style={yt.shortShade}/><Text numberOfLines={2} style={[yt.shortTitle,{fontSize:13,left:6,right:6,bottom:24}]}>{x.name}</Text><Text style={{position:'absolute',left:6,bottom:6,color:'#fff',fontSize:12,fontWeight:'600'}}>{fmt(x.plays)} views</Text>
   </Tap>;}):<Empty icon="musical-notes-outline" text="Your songs' YouTube plays show here once they're out."/>}
  </View>:tab==='Playlists'?<View style={{paddingTop:12}}>
   {albums.length?albums.map((p:any)=><Tap key={p.id} label={p.name} onPress={()=>go({name:'album',id:p.id})} style={yt.listRow}>
    <View>{thumb(p,W*.42,W*.42*9/16,10)}<View style={yt.playlistTag}><MaterialIcons name="playlist-play" size={18} color="#fff"/><Text style={yt.durationText}>{(p.childPackageIds||[]).length}</Text></View></View>
    <View style={{flex:1}}><Text numberOfLines={2} style={[yt.title,{fontWeight:'500'}]}>{p.name}</Text><Text style={[yt.sub,{marginTop:3}]}>Album · Playlist</Text></View>
   </Tap>):<Empty icon="list-outline" text="Release an album and it becomes a playlist here."/>}
  </View>:<View style={{padding:16,gap:12}}>
   {posts.length?posts.map((t:any)=><View key={t.id} style={yt.post}>
    <View style={{flexDirection:'row',alignItems:'center',gap:10,marginBottom:8}}><Avatar name={game.player.name} uri={playerAvatar(game)} size={32}/><Text style={{color:INK,fontWeight:'600'}}>{game.player.name}</Text></View>
    <Text style={{color:INK,fontSize:15,lineHeight:21}}>{t.content}</Text>
    <View style={{flexDirection:'row',gap:16,marginTop:10}}><View style={yt.stat}><Ionicons name="thumbs-up-outline" size={17} color={INK}/><Text style={yt.statText}>{fmt(t.likes||0)}</Text></View><View style={yt.stat}><MaterialIcons name="chat-bubble-outline" size={16} color={INK}/><Text style={yt.statText}>{fmt((t.comments||[]).length||0)}</Text></View></View>
   </View>):<Empty icon="create-outline" text="Your posts on X show here too."/>}
  </View>}
 </ScrollView>;
}

// ---------- YouTube Studio Analytics ----------
function Analytics({game,go,onBack}:{game:any;go:P['go'];onBack:()=>void}){
 const {width}=useWindowDimensions(),W=Math.min(width,760);
 const a=A.youTubeAnalytics(game),latest=a.latest?pkgById(game,a.latest.id):null;
 const max=Math.max(1,...a.recent.map((r:any)=>r.views)),chartW=Math.min(170,W*.42),barW=chartW/7-4;
 const stats:[any,string,number][]=[['eye-outline','Views',a.views],['thumbs-up-outline','Likes',a.likes],['chatbox-ellipses-outline','Comments',a.comments],['arrow-redo-outline','Shares',a.shares]];
 const cardW=W*.27;
 return <ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:24}}>
  <View style={yt.topRow}><Back onPress={onBack}/><View style={{flex:1}}/><IconButton name="ellipsis-vertical" label="More"/></View>
  <View style={{paddingHorizontal:16}}>
   <Text accessibilityRole="header" style={{color:INK,fontSize:34,fontWeight:'700'}}>Analytics</Text>
   <Text style={yt.sub}>All time</Text>
   <View style={{flexDirection:'row',alignItems:'center',gap:14,marginTop:22}}>
    <Avatar name={game.player.name} uri={playerAvatar(game)} size={64}/>
    <View><Text style={{color:INK,fontSize:30,fontWeight:'700'}}>{fmt(a.subscribers)}</Text><Text style={[yt.sub,{fontSize:16}]}>Subscribers</Text></View>
   </View>
   <View style={{flexDirection:'row',marginTop:18}}>
    {stats.map(([icon,label,n],i)=><View key={label} accessible accessibilityLabel={`${fmt(n)} ${label}`} style={[{flex:1,paddingVertical:4,paddingLeft:i?12:0},i<3&&{borderRightWidth:StyleSheet.hairlineWidth,borderRightColor:LINE}]}>
     <Ionicons name={icon} size={24} color={INK}/>
     <Text style={{color:INK,fontSize:19,fontWeight:'600',marginTop:10}}>{fmt(n)}</Text>
     <Text style={[yt.sub,{marginTop:2}]}>{label}</Text>
    </View>)}
   </View>
   <Text style={[yt.studioSection,{marginTop:32}]}>Recent views</Text>
   <View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',marginTop:10}}>
    <View><Text style={{color:INK,fontSize:20,fontWeight:'600'}}>{fmt(a.recentTotal)}</Text><Text style={yt.sub}>Last 7 weeks</Text></View>
    <View accessible accessibilityLabel={`Weekly views: ${a.recent.map((r:any)=>fmt(r.views)).join(', ')}`}>
     <View style={{flexDirection:'row',alignItems:'flex-end',height:66,width:chartW,gap:4}}>
      {a.recent.map((r:any,i:number)=><View key={r.week} style={{width:barW,height:r.views?Math.max(6,r.views/max*64):2,backgroundColor:r.views?(i===6?BLUE:'#2b7bd0'):'#555',borderTopLeftRadius:r.views?3:0,borderTopRightRadius:r.views?3:0}}/>)}
     </View>
     <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:6}}><Text style={yt.axis}>{shortDate(a.recent[0].date)}</Text><Text style={yt.axis}>{shortDate(a.recent[6].date)}</Text></View>
    </View>
   </View>
   <Text style={[yt.studioSection,{marginTop:32}]}>Latest creation</Text>
   {latest?<Tap label={latest.name} onPress={()=>go({name:'videoPage',id:latest.id})} style={yt.latestCard}>
    {thumb(latest,W*.38,W*.38*1.3,10)}
    <View style={{flex:1,justifyContent:'center',gap:6}}>
     <Text numberOfLines={2} style={[yt.title,{fontSize:17}]}>{latest.name}</Text>
     <Text style={yt.sub}>{agoLong(a.latest.weeksOut)}</Text>
     <View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:10}}><Ionicons name="eye-outline" size={20} color={INK}/><Text style={{color:INK,fontSize:16}}>{fmt(a.latest.views)}</Text></View>
    </View>
   </Tap>:<View style={[yt.latestCard,{justifyContent:'center'}]}><Text style={yt.sub}>Shoot a music video and it shows here.</Text></View>}
   <Text style={[yt.studioSection,{marginTop:32}]}>Top Shorts</Text>
  </View>
  {a.topSongs.length?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:16,gap:10,paddingTop:12}}>
   {a.topSongs.map((x:any)=>{const p=pkgById(game,x.id)||{id:x.id,name:x.name};return <Tap key={x.id} label={x.name} onPress={()=>go({name:'track',id:x.id})} style={{width:cardW}}>
    <View style={{width:cardW,height:cardW*1.6,borderRadius:10,overflow:'hidden'}}>{thumb(p,cardW,cardW*1.6)}<View style={yt.shortShade}/><View style={{position:'absolute',left:6,bottom:6,flexDirection:'row',alignItems:'center',gap:4}}><Ionicons name="eye-outline" size={14} color="#fff"/><Text style={{color:'#fff',fontSize:12,fontWeight:'600'}}>{fmt(x.plays)}</Text></View></View>
    <Text numberOfLines={2} style={{color:INK,fontSize:13,marginTop:6}}>{x.name}</Text>
   </Tap>;})}
  </ScrollView>:<Text style={[yt.sub,{paddingHorizontal:16,paddingTop:8}]}>Your songs' YouTube plays show here once they're out.</Text>}
 </ScrollView>;
}

// Opening your channel straight from elsewhere lands on the channel page inside the app.
export function ChannelPage(props:P){return <YouTubeApp {...props} start="you"/>;}

// ---------- Watch page ----------
export function VideoPage({game,back,go,id}:P&{id:string}){
 const v=pkgById(game,id),[mine,setMine]=useState<any[]>([]),[text,setText]=useState(''),[liked,setLiked]=useState(false);
 const {width}=useWindowDimensions(),W=Math.min(width,760);
 if(!v)return <View style={{flex:1,backgroundColor:BG}}><View style={yt.topRow}><Back onPress={back}/></View><Empty icon="alert-circle-outline" text="This video isn't available any more."/></View>;
 const c=creatorOf(game,v),views=A.videoViewsOf(v),e=A.youTubeEngagement(v.id,views);
 // The channel counts its music videos and its songs' YouTube plays only, not chart points or tour money.
 const channelViews=A.youTubeChannel(game,v.isPlayerPackage?'player':c.id).total;
 const authors=game.npcs.filter((n:any)=>n.fans<3e6);
 const LINES=['This is a great video!','On repeat all week.','The visuals on this one 🔥','Who else is here after the chart news?','Underrated.','The ending got me.'];
 const comments=Array.from({length:5},(_,i)=>({id:`${id}-${i}`,author:pickSeed<any>(`${id}a${i}`,authors.length?authors:game.npcs)?.name||'Anonymous',content:pickSeed(`${id}c${i}`,LINES),likes:Math.floor(seed(`${id}l${i}`)*100),time:`${Math.floor(seed(`${id}t${i}`)*7)+1} days ago`}));
 return <ScrollView style={{flex:1,backgroundColor:BG}} keyboardShouldPersistTaps="handled">
  <View style={{width:W,height:W*9/16}}>
   {thumb(v,W,W*9/16)}
   <View style={{position:'absolute',top:4,left:4}}><Tap label="Back" onPress={back} style={yt.overlayBack}><Ionicons name="chevron-down" size={24} color="#fff"/></Tap></View>
   <View style={{position:'absolute',top:'50%',left:'50%',marginLeft:-28,marginTop:-28,width:56,height:56,borderRadius:28,backgroundColor:'rgba(0,0,0,.5)',alignItems:'center',justifyContent:'center'}}><Ionicons name="play" size={30} color="#fff" style={{marginLeft:3}}/></View>
   <View style={yt.progressTrack}><View style={[yt.progressFill,{width:'0%'}]}/></View>
  </View>
  <View style={{padding:12}}>
   <Text style={{fontSize:19,fontWeight:'700',color:INK}}>{v.name||'Untitled Video'}</Text>
   <Text style={[yt.sub,{marginTop:6}]}>{fmt(views)} views  {ago(v.weeksOut)}  ...more</Text>
  </View>
  <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:12,gap:10}}>
   <Avatar name={c.name} uri={c.isPlayer?playerAvatar(game):null} size={36}/>
   <Text numberOfLines={1} style={{color:INK,fontWeight:'700',fontSize:15,flexShrink:1}}>{c.name}</Text>
   <Text style={yt.sub}>{fmt(A.youTubeSubscribers(channelViews))}</Text>
   <View style={{flex:1}}/>
   {c.isPlayer?<Tap label="View channel" onPress={()=>go({name:'channel'})} style={[yt.pill,{backgroundColor:CHIP}]}><Text style={{color:INK,fontWeight:'700'}}>View channel</Text></Tap>:<View style={[yt.pill,{backgroundColor:INK}]}><Text style={{color:'#000',fontWeight:'700'}}>Subscribe</Text></View>}
  </View>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,padding:12}}>
   <Tap label="Like" onPress={()=>setLiked(!liked)} style={yt.actionPill}><Ionicons name={liked?'thumbs-up':'thumbs-up-outline'} size={18} color={INK}/><Text style={yt.actionText}>{fmt(e.likes+(liked?1:0))}</Text><View style={{width:1,height:18,backgroundColor:LINE,marginHorizontal:6}}/><Ionicons name="thumbs-down-outline" size={18} color={INK}/></Tap>
   {([['arrow-redo-outline','Share'],['download-outline','Download'],['bookmark-outline','Save']] as const).map(([i,l])=><View key={l} style={yt.actionPill}><Ionicons name={i} size={18} color={INK}/><Text style={yt.actionText}>{l}</Text></View>)}
  </ScrollView>
  <View style={{margin:12,marginTop:0,padding:12,borderRadius:12,backgroundColor:CHIP}}>
   <Text style={{fontWeight:'700',color:INK,marginBottom:12}}>Comments  <Text style={yt.sub}>{fmt(e.comments+mine.length)}</Text></Text>
   <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
    <Avatar name={game.player.name} uri={playerAvatar(game)} size={28}/>
    <TextInput accessibilityLabel="Add a comment" style={yt.commentInput} placeholder="Add a comment..." placeholderTextColor="#888" value={text} onChangeText={setText}/>
    <Tap label="Send" onPress={()=>{if(!text.trim())return;setMine([{id:`m${mine.length}`,author:game.player.name,content:text.trim(),likes:0,time:'Just now',player:true},...mine]);setText('');}}><Ionicons name="send" size={22} color={BLUE}/></Tap>
   </View>
  </View>
  <View style={{paddingHorizontal:12,paddingBottom:30}}>
   {[...mine,...comments].map((m:any)=><View key={m.id} style={{flexDirection:'row',marginBottom:18,gap:12}}>
    <Avatar name={m.author} uri={m.player?playerAvatar(game):null} size={32}/>
    <View style={{flex:1}}>
     <Text style={[yt.sub,{fontSize:12,marginBottom:3}]}>{handleOf(m.author)} · {m.time}</Text>
     <Text style={{fontSize:14,color:INK,lineHeight:20}}>{m.content}</Text>
     <View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:8}}><Ionicons name="thumbs-up-outline" size={15} color={INK}/><Text style={yt.statText}>{m.likes}</Text><Ionicons name="thumbs-down-outline" size={15} color={INK} style={{marginLeft:12}}/><Ionicons name="chatbubble-outline" size={15} color={INK} style={{marginLeft:12}}/></View>
    </View>
   </View>)}
  </View>
 </ScrollView>;
}

const yt=StyleSheet.create({
 topRow:{flexDirection:'row',alignItems:'center',paddingHorizontal:4,height:52},
 iconButton:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 logoBadge:{width:30,height:21,borderRadius:6,backgroundColor:RED,alignItems:'center',justifyContent:'center',marginRight:4},
 logoText:{color:INK,fontSize:21,fontWeight:'700',letterSpacing:-.8},
 badge:{position:'absolute',top:5,right:2,minWidth:18,height:16,borderRadius:8,backgroundColor:'#e00',paddingHorizontal:4,alignItems:'center',justifyContent:'center'},
 badgeText:{color:'#fff',fontSize:10,fontWeight:'700'},
 chip:{paddingHorizontal:12,paddingTop:8,paddingBottom:10,alignItems:'center'},
 chipText:{color:SUB,fontSize:17,fontWeight:'500'},
 chipLine:{position:'absolute',left:12,right:12,bottom:0,height:3,borderRadius:2,backgroundColor:RED},
 title:{color:INK,fontSize:16,fontWeight:'600',lineHeight:21},
 sub:{color:SUB,fontSize:13.5},
 duration:{backgroundColor:'rgba(0,0,0,.75)',borderRadius:8,paddingHorizontal:7,paddingVertical:2},
 durationText:{color:'#fff',fontSize:12.5,fontWeight:'600'},
 overlayButton:{width:40,height:40,borderRadius:20,backgroundColor:'rgba(40,40,40,.75)',alignItems:'center',justifyContent:'center'},
 overlayBack:{width:40,height:40,borderRadius:20,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(0,0,0,.35)'},
 progressTrack:{position:'absolute',left:0,right:0,bottom:0,height:3,backgroundColor:'rgba(255,255,255,.3)'},
 progressFill:{height:3,backgroundColor:RED},
 progressDot:{position:'absolute',top:-4,marginLeft:-5,width:11,height:11,borderRadius:6,backgroundColor:RED},
 shelfHead:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,marginBottom:12},
 shelfTitle:{color:INK,fontSize:20,fontWeight:'700'},
 shortShade:{position:'absolute',left:0,right:0,bottom:0,height:'45%',backgroundColor:'rgba(0,0,0,.35)'},
 shortTitle:{position:'absolute',left:10,right:10,bottom:10,color:'#fff',fontSize:15,fontWeight:'600',textShadowColor:'rgba(0,0,0,.7)',textShadowRadius:4},
 newTag:{position:'absolute',top:10,left:10,backgroundColor:'#fff',borderRadius:4,paddingHorizontal:6,paddingVertical:2},
 shortsShade:{position:'absolute',left:0,right:0,bottom:0,height:'40%',backgroundColor:'rgba(0,0,0,.45)'},
 shortsAction:{width:46,height:46,borderRadius:23,backgroundColor:'rgba(255,255,255,.14)',alignItems:'center',justifyContent:'center'},
 shortsActionText:{color:'#fff',fontSize:12,fontWeight:'600',marginTop:4},
 subscribePill:{backgroundColor:'#fff',borderRadius:16,paddingHorizontal:12,paddingVertical:5},
 tabBar:{flexDirection:'row',height:54,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:'#333',backgroundColor:'#121212'},
 tab:{flex:1,alignItems:'center',justifyContent:'center'},
 tabAvatar:{borderRadius:16,borderWidth:2,borderColor:'transparent',padding:1},
 bigButton:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,height:44,borderRadius:22,backgroundColor:CHIP},
 bigButtonText:{color:INK,fontSize:16,fontWeight:'600'},
 channelTab:{paddingHorizontal:12,paddingTop:10,paddingBottom:12},
 channelTabText:{color:SUB,fontSize:17,fontWeight:'500'},
 channelTabLine:{position:'absolute',left:12,right:12,bottom:0,height:2.5,backgroundColor:INK,borderRadius:2},
 sortChip:{paddingHorizontal:14,height:36,borderRadius:8,backgroundColor:CHIP,justifyContent:'center'},
 listRow:{flexDirection:'row',gap:14,paddingHorizontal:16,marginBottom:16,alignItems:'flex-start'},
 stat:{flexDirection:'row',alignItems:'center',gap:4},
 statText:{color:INK,fontSize:13},
 renameButton:{width:32,height:32,borderRadius:16,backgroundColor:CHIP,alignItems:'center',justifyContent:'center'},
 editBlock:{marginHorizontal:16,marginBottom:16,padding:12,borderRadius:12,backgroundColor:CHIP},
 editInput:{borderWidth:1,borderColor:LINE,borderRadius:8,paddingHorizontal:10,paddingVertical:8,fontSize:15,color:INK,backgroundColor:BG},
 pill:{paddingHorizontal:16,height:36,borderRadius:18,alignItems:'center',justifyContent:'center',backgroundColor:LINE},
 playlistTag:{position:'absolute',right:6,bottom:6,flexDirection:'row',alignItems:'center',gap:2,backgroundColor:'rgba(0,0,0,.75)',borderRadius:6,paddingHorizontal:5,paddingVertical:1},
 post:{padding:14,borderRadius:12,borderWidth:StyleSheet.hairlineWidth,borderColor:LINE},
 section:{color:INK,fontSize:18,fontWeight:'700',paddingHorizontal:16,marginBottom:10},
 studioSection:{color:INK,fontSize:20,fontWeight:'700'},
 axis:{color:SUB,fontSize:12},
 latestCard:{flexDirection:'row',gap:16,padding:10,marginTop:12,borderRadius:14,backgroundColor:'#212121',minHeight:120},
 actionPill:{flexDirection:'row',alignItems:'center',gap:6,height:36,paddingHorizontal:14,borderRadius:18,backgroundColor:CHIP},
 actionText:{color:INK,fontSize:14,fontWeight:'600'},
 commentInput:{flex:1,borderBottomWidth:1,borderBottomColor:LINE,paddingVertical:4,color:INK},
});
