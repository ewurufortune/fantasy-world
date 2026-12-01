import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Animated,Easing,Image,Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Modal} from '../NoticeModal';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import Text from '../../CampaignText';
import TextInput from '../../LocalizedTextInput';
import {InsetView} from '../../SafeInsets';
import {LinearGradient} from '../../RoundedLinearGradient';
import {A,Art,Avatar,IMG,Ionicons,MaterialIcons,handleOf,pickSeed,pickPhoto,pkgById,seed,songArt} from './kit';
import type {P} from '../ui';
import {PoseRenderer} from '../../PortraitCache';
import {STAR} from '../../../strategy/classic-data/star.js';
import {celebLook} from '../celeb-look.mjs';
import {TikTokPicture,creatorLook} from './TikTokPicture';
import {TIKTOK_SHOT,pickTemplate,templatesFor,tierFor,type TikTokShot} from './tiktok-shots';
import {unreadDms} from './OfferDMs';
import * as Star from '../../../strategy/classic-star.js';
import * as Socials from '../../../strategy/classic-socials.js';
import {DealsRow,DmBanner,PostTypeDetail,PostTypeGrid,PostedCard,postTypesFor,type PostTypeInfo} from './SocialPosting';
import {POST_SHOTS,VICE_SHOTS,postShots} from './post-shots';
import type {TikTokCat} from './tiktok-shots';
import * as VS from '../../../strategy/classic-vice-social.js';
const SO:any=Socials;
// The pictures each kind of post shows (tiktok-shots.ts categories).
const TYPE_CATS:Record<string,TikTokCat[]>={'tt.dance':['dance','lipsync'],'tt.challenge':['challenge'],'tt.snippet':['snippet','studio'],'tt.duet':['duet'],'tt.live':['live','fans','vlog','bts'],'tt.storytime':['storytime','skit'],'tt.haul':['grwm','flex','ad'],
 'tt.vc-drive':['vlog','flex'],'tt.vc-crib':['flex','vlog'],'tt.vc-live':['live','vlog'],'tt.vc-story':['storytime','skit'],'tt.vc-haul':['ad','flex']};

// The TikTok app, laid out like the real one: a full-screen For You feed, Friends, Inbox and an artist profile
// (sounds, videos and reposts), with the + in the bottom bar to post. The + asks what kind of TikTok it is first (a dance
// to your song, a live, a haul...): each is an action that can bring an opportunity (strategy/classic-socials.js).

const RED='#FE2C55',CYAN='#25F4EE',INK='#161823',MUTED='rgba(22,24,35,.5)',GREY='#F1F1F2',LINE='rgba(22,24,35,.12)',BLUE='#20D5EC';
const ICONS:Record<string,string>={organic:'🎵',ugc:'👥',spark_ads:'📢',in_feed_ads:'🎯',influencer:'🤝',trending:'🚀',branded_effects:'🎨',influencer_packages:'🧩',branded_hashtag_challenge:'💃'};
const DEFAULT={username:'@your_username',displayName:'Your Name',following:50,bio:'Your bio here',profileImage:''};
const compact=(n:number)=>{const v=Math.round(n||0);return v>=1e9?(v/1e9).toFixed(1).replace(/\.0$/,'')+'B':v>=1e6?(v/1e6).toFixed(1).replace(/\.0$/,'')+'M':v>=1e3?(v/1e3).toFixed(1).replace(/\.0$/,'')+'K':String(v);};
// A video's picture: your own photo if you picked one, else an illustrated template (tiktok-shots.ts) drawn with
// whoever posted it. `look` null means you (the screen's PlayerFaceProvider).
type Pic={pic:true;template:TikTokShot;look:any;partner?:any;song:string;name:string};
const CELEBS=new Map<string,any>((STAR as any).celebrities.map((c:any)=>[c.id,c]));
/** An artist's own look, from their Popstar 2 celebrity; anyone else gets a look of their own, fixed by id. */
export function npcLook(game:any,id:any){
 // Vice City's people post under their own celebrity id (strategy/classic-vice-social.js).
 const n=(game.npcs||[]).find((x:any)=>String(x.id)===String(id)),c=n?.celebId?CELEBS.get(n.celebId):CELEBS.get(String(id))||null;
 return c?.look&&Object.keys(c.look).length?celebLook(c.look):creatorLook(`npc${id}`);
}
function myPic(game:any,p:any,song:string,name:string,pkg?:any):Pic{
 const template=TIKTOK_SHOT.get(p.template)||pickTemplate(p.id,{campaign:p.campaign,unreleased:!!pkg&&!pkg.isReleased,tier:tierFor(game.tiktok.followers)});
 return {pic:true,template,look:null,partner:p.partner!=null?npcLook(game,p.partner):undefined,song,name};
}
const postImage=(game:any,p:any,name:string)=>p.imageUrl?{uri:p.imageUrl}:myPic(game,p,songOf(game,p.packageId)?.name||p.packageName,name,songOf(game,p.packageId));
const isPic=(x:any):x is Pic=>!!x?.pic;
/** Draws a video's picture to fill its box. `small` for grid tiles. */
function ClipImage({image,small,style}:{image:any;small?:boolean;style?:any}){
 if(isPic(image))return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{overflow:'hidden',backgroundColor:'#000'},style]}><TikTokPicture template={image.template} look={image.look} partner={image.partner} song={image.song} name={image.name} small={small}/></View>;
 return <Image source={image} resizeMode="cover" style={[StyleSheet.absoluteFill,{width:'100%',height:'100%'},style]}/>;
}
/** A sound's clip length, fixed by its id: 0:11 to 1:00, like TikTok's. */
const clipLength=(id:string)=>{const s=11+Math.floor(seed(`${id}len`)*50);return `${s>=60?'01':'00'}:${String(s%60).padStart(2,'0')}`;};
const NATIVE=Platform.OS!=='web';

const MY_CAPTIONS=['{song} is out now 🎧 tell me your favourite line','pov: {song} finally comes on in the car','do the {song} dance. tag me, i\'m watching all of them 👀','this one is personal. {song} 🖤','you asked, so here it is ✨','recorded this at 3am and i still can\'t stop playing it','if {song} lands on your fyp you know what to do','the way this song makes me feel >>>'];
const TEASE_CAPTIONS=['a little snippet of something new 👀 should i drop it?','unreleased. tell me if you want the full thing','{song}… coming soon 🤫'];
const NPC_CAPTIONS=['{song} out now 🎶','be honest, is this my best one yet?','the {song} trend has me in tears 😭','studio day turned into this','pov: you hear {song} for the first time','tag someone who needs to hear {song}','had to hop on my own trend','one take. no edits. {song}'];
const HASHTAGS=['fyp','newmusic','foryou','viral','singer','dance','popstar','music'];
const fill=(t:string,song:string)=>t.replace(/\{song\}/g,song);

type Creator={id:string;name:string;face:string;isPlayer:boolean;verified:boolean;avatar?:string|null};
type Clip={key:string;creator:Creator;song:{id:string;name:string;artist:string;item:any};caption:string;tag:string;image:any;views:number;likes:number;comments:number;saves:number;shares:number;post?:any};

function myCreator(game:any,profile:any):Creator{return {id:'player',name:profile.displayName,face:game.player.name,isPlayer:true,verified:game.tiktok.followers>=1e5,avatar:profile.profileImage||null};}
function songOf(game:any,id:string){return pkgById(game,id)||game.packages.unreleased.find((p:any)=>p.id===id)||null;}
function myClip(game:any,profile:any,p:any):Clip{
 const pkg=songOf(game,p.packageId),name=pkg?.name||p.packageName;
 const caption=p.caption||fill(pickSeed(p.id,pkg&&!pkg.isReleased?TEASE_CAPTIONS:MY_CAPTIONS),name);
 return {key:p.id,creator:myCreator(game,profile),song:{id:p.packageId,name,artist:profile.displayName,item:pkg?songArt(pkg):{id:p.packageId,name}},caption,tag:pickSeed(`${p.id}tag`,VS.inVice(game)?VICE_HASHTAGS:HASHTAGS),image:postImage(game,p,profile.displayName),
  views:p.views,likes:p.likes,comments:Math.round(p.likes*(.006+seed(`${p.id}c`)*.012)),saves:Math.round(p.likes*(.04+seed(`${p.id}s`)*.05)),shares:p.shares,post:p};
}
function artistOf(game:any,pkg:any){const c=pkg?.collaborators?.find((x:any)=>x.role==='Artiste')||pkg?.collaborators?.[0];return c?{id:c.id,name:c.name,fans:c.fans||0}:null;}
/** Other artists' TikToks: the songs leading the chart, posted by the people who made them. */
// Vice City's For You page: its own people's nights out, cars and boats (strategy/classic-vice-social.js), with no songs.
export const VICE_HASHTAGS=['fyp','lumenbay','streamer','irl','foryou','clips','subathon','live'];
function viceClips(game:any):Clip[]{
 return (VS.vicePosts(game) as any[]).slice(0,16).map((p:any)=>{
  const who=VS.vicePoster(p);if(!who)return null;
  const k=seed(`${p.id}tt`),views=Math.round(who.fans*(.15+k*.6)+2e4),likes=Math.round(views*(.07+k*.08));
  return {key:`vice-${p.id}`,creator:{id:who.id,name:who.name,face:who.name,isPlayer:false,verified:who.fans>=5e5},song:{id:`sound-${p.id}`,name:'original sound',artist:who.name,item:{id:`sound-${p.id}`,name:who.name}},
   caption:p.name,tag:p.tag||pickSeed(`${p.id}tag`,VICE_HASHTAGS),image:{pic:true,template:VICE_SHOTS[Math.floor(seed(`${p.id}shot`)*VICE_SHOTS.length)%VICE_SHOTS.length],look:npcLook(game,who.id),song:'',name:who.name} as Pic,views,likes,
   comments:Math.round(likes*(.005+k*.01)),saves:Math.round(likes*(.05+k*.04)),shares:Math.round(likes*(.02+k*.03))} as Clip;
 }).filter(Boolean) as Clip[];
}
function npcClips(game:any):Clip[]{
 if(VS.inVice(game))return viceClips(game);
 let rows:any[]=[];try{rows=A.globalChart(game).filter((r:any)=>!r.isPlayer).slice(0,14);}catch{rows=[];}
 return rows.map((r:any)=>{
  const pkg=pkgById(game,r.id),who=artistOf(game,pkg);if(!pkg||!who)return null;
  const k=seed(`${r.id}tt`),views=Math.max(4e4,Math.round((r.streams||0)*(.25+k*.9)+who.fans*.08)),likes=Math.round(views*(.07+k*.08));
  return {key:`npc-${r.id}`,creator:{id:who.id,name:who.name,face:who.name,isPlayer:false,verified:who.fans>=5e5},song:{id:pkg.id,name:pkg.name,artist:who.name,item:songArt(pkg)},
   caption:fill(pickSeed(r.id,NPC_CAPTIONS),pkg.name),tag:pickSeed(`${r.id}tag`,HASHTAGS),image:{pic:true,template:pickTemplate(r.id,{npc:true,tier:tierFor(who.fans/10)}),look:npcLook(game,who.id),song:pkg.name,name:who.name} as Pic,views,likes,
   comments:Math.round(likes*(.005+k*.01)),saves:Math.round(likes*(.05+k*.04)),shares:Math.round(likes*(.02+k*.03))} as Clip;
 }).filter(Boolean) as Clip[];
}
/** Your newest post leads the feed the week you make it; the rest of yours are mixed in among everyone else's. */
function forYou(mine:Clip[],others:Clip[],week:number){
 const out:Clip[]=[],fresh=mine.filter(c=>c.post?.week===week).slice(0,1),rest=mine.filter(c=>!fresh.includes(c));
 out.push(...fresh);let m=0;
 others.forEach((c,i)=>{out.push(c);if(i%2===1&&m<rest.length)out.push(rest[m++]);});
 out.push(...rest.slice(m));return out;
}

// ---------- the app ----------
/** `start` opens a step of posting straight away, for the dev preview (App.tsx ?social=tt-types|tt-compose). */
export function TikTokApp({game,act,go,back,start}:P&{start?:{types?:boolean;compose?:string;profile?:boolean;banner?:any}}){
 const insets=useSafeAreaInsets();
 const profile={...DEFAULT,...(game.tiktok.profile||{})};
 const posts:any[]=game.tiktok.posts;
 const followingIds:string[]=game.tiktok.followingIds||[];
 const [tab,setTab]=useState<'home'|'friends'|'inbox'|'profile'>(start?.profile?'profile':'home');
 const [feedTab,setFeedTab]=useState<'following'|'foryou'>('foryou');
 const [alert,setAlert]=useState<{title:string;message:string;ok?:()=>void}|null>(null);
 const [menu,setMenu]=useState<string|null>(null),[general,setGeneral]=useState(false);
 const [songs,setSongs]=useState(false),[q,setQ]=useState(''),[filter,setFilter]=useState<'all'|'released'|'unreleased'>('all');
 const [song,setSong]=useState<any>(null),[image,setImage]=useState<string|null>(null),[cover,setCover]=useState<TikTokShot|null>(null),[composer,setComposer]=useState(!!start?.compose);
 const [banner,setBanner]=useState<any>(start?.banner||null);
 // A message the post brought drops in as a notification a moment after the card closes.
 const donePosted=()=>{const o=result?.offer;setResult(null);if(o)setTimeout(()=>setBanner(o),Platform.OS==='ios'?700:350);};
 const [result,setResult]=useState<any>(null),[edit,setEdit]=useState<any>(null),[sound,setSound]=useState<string|null>(null);
 const [typeSheet,setTypeSheet]=useState(!!start?.types),[postType,setPostType]=useState<string>(start?.compose||'tt.dance');
 const types=useMemo(()=>postTypesFor(game,'tiktok'),[game.week,game.energy.current,typeSheet,posts.length]);
 const activeType=types.find(x=>x.id===postType);
 const [artist,setArtist]=useState<string|null>(null),[viewer,setViewer]=useState<{clips:Clip[];start:number}|null>(null),[comments,setComments]=useState<Clip|null>(null);
 const [signUp,setSignUp]=useState({displayName:'',username:'',bio:'',profileImage:''});
 const needsSignUp=profile.username==='@your_username';
 const allSongs=A.tiktokSongs(game);
 const money=game.player.money;

 const mine=useMemo(()=>posts.map(p=>myClip(game,profile,p)),[posts,profile.displayName,profile.profileImage,game.tiktok.followers]);
 const others=useMemo(()=>npcClips(game),[game.week,game.npcPackages?.released?.length]);
 const feed=feedTab==='foryou'?forYou(mine,others,game.week):[...mine,...others.filter(c=>followingIds.includes(c.creator.id))];
 const newThisWeek=posts.filter(p=>p.week===game.week).length;

 function startPost(pkg?:any){
  if(game.energy.current<A.TIKTOK_ENERGY){setAlert({title:'Not enough energy',message:`Posting a TikTok takes ${A.TIKTOK_ENERGY} energy. You have ${game.energy.current}.`});return;}
  // From a sound's Use button it's a dance to that song; from the + you pick what kind of TikTok it is first.
  if(pkg){const dance=types.find(x=>x.id==='tt.dance');if(dance?.wait){setAlert({title:'Posted one this week',message:'You already posted a dance this week. Pick another kind of TikTok from the + button.'});return;}setPostType('tt.dance');chooseImage(pkg);}
  else setTypeSheet(true);
 }
 function pickType(x:PostTypeInfo){
  setPostType(x.id);
  if(x.song)closeThen(()=>setTypeSheet(false),()=>setSongs(true));
  else closeThen(()=>setTypeSheet(false),()=>{setSong(null);setImage(null);setCover(null);setComposer(true);});
 }
 // iOS can't present the photo picker or another Modal while a Modal is still sliding away: the new one
 // is attached to the closing one and vanishes with it, leaving an invisible layer that swallows every tap.
 // So close the open sheet first and run the next step only once it has fully gone (onDismiss, with a timer as backup).
 const afterClose=useRef<(()=>void)|null>(null);
 const flushClose=()=>{const fn=afterClose.current;afterClose.current=null;fn?.();};
 function closeThen(close:()=>void,next:()=>void){
  afterClose.current=next;close();
  setTimeout(()=>{if(afterClose.current===next)flushClose();},Platform.OS==='ios'?650:60);
 }
 function chooseImage(pkg:any){
  // The post screen opens with an illustrated cover already picked; your own photo is an option there.
  setSong(pkg);setImage(null);setCover(null);
  const open=()=>setComposer(true);
  if(songs||sound)closeThen(()=>{setSongs(false);setSound(null);},open);else open();
  if(!activeType?.song)setPostType('tt.dance');
 }
 function post(c:any,caption:string){
  const r=act(g=>{const out=SO.socialPost(g,'tiktok',postType,{songId:song?.id,campaignId:c?.id,caption});const p=g.tiktok.posts.find((x:any)=>x.id===out.postId);if(p&&image)p.imageUrl=image;if(p&&!image&&cover)p.template=cover.id;if(p&&c&&String(c.id).startsWith('celebrity_'))p.partner=String(c.id).slice(10);if(p&&caption.trim())p.caption=caption.trim();return out;});
  if(r&&typeof r==='object'){const res=r as any;closeThen(()=>{setComposer(false);setImage(null);},()=>setResult({...res,campaignName:c?.title||activeType?.name||'',image,cover:image?null:cover,songName:song?.name||'original sound',partner:c&&String(c.id).startsWith('celebrity_')?npcLook(game,String(c.id).slice(10)):undefined}));}
 }
 function toggleFollow(id:string){act(g=>{const list:string[]=g.tiktok.followingIds||[];g.tiktok.followingIds=list.includes(id)?list.filter(x=>x!==id):[...list,id];});}
 async function profilePhoto(onPick:(uri:string)=>void){try{const uri=await pickPhoto([1,1],300);if(uri)onPick(uri);}catch(e:any){setAlert({title:'Permission required',message:String(e?.message||'')});}}
 const openProfile=(c:Creator)=>{if(c.isPlayer){setViewer(null);setArtist(null);setTab('profile');}else setArtist(c.id);};
 // A Vice City clip's "original sound" has no song page behind it.
 const openSound=(c:Clip)=>{if(!c.song.id.startsWith('sound-'))setSound(c.song.id);};

 const dark=tab==='home'&&!artist;
 const body=tab==='home'?<Feed clips={feed} tab={feedTab} setTab={setFeedTab} top={insets.top} onBack={back} onProfile={openProfile} onSound={openSound} onComments={setComments} following={followingIds}
   empty={feedTab==='following'?'Follow artists from Friends and their videos show up here.':'Nothing on your For You page yet.'}/>
  :tab==='friends'?<Friends game={game} top={insets.top} onBack={back} following={followingIds} onFollow={toggleFollow} onOpen={setArtist}/>
  :tab==='inbox'?<Inbox game={game} posts={posts} top={insets.top} onBack={back} onMessages={()=>go({name:'dms',id:'tiktok'})} onOpen={(p:any)=>setViewer({clips:mine,start:Math.max(0,posts.indexOf(p))})}/>
  :<View style={{flex:1,paddingTop:insets.top,backgroundColor:'#fff'}}><ProfileView kind={VS.inVice(game)?'':'Artist'}
    onBack={back} name={profile.displayName} handle={profile.username} verified={game.tiktok.followers>=1e5}
    avatar={<Pressable accessibilityLabel="Change profile photo" onPress={()=>profilePhoto(uri=>act(g=>{g.tiktok.profile={...profile,profileImage:uri};}))}>
     <Avatar name={game.player.name} uri={profile.profileImage||null} size={96}/>
     <View style={t.avatarPlus}><Ionicons name="add" size={16} color="#fff"/></View>
    </Pressable>}
    stats={[[profile.following+followingIds.length,'Following'],[game.tiktok.followers,'Followers'],[game.tiktok.likes,'Likes']]}
    buttons={<>
     <Pressable accessibilityRole="button" style={[t.primary,{flex:1}]} onPress={()=>startPost()}><Ionicons name="add" size={18} color="#fff"/><Text style={t.primaryText}>Post</Text></Pressable>
     <Pressable accessibilityRole="button" style={[t.secondary,{flex:1}]} onPress={()=>setEdit({displayName:profile.displayName,username:profile.username,bio:profile.bio})}><Text style={t.secondaryText}>Edit profile</Text></Pressable>
     <Pressable accessibilityRole="button" accessibilityLabel="More" style={t.square} onPress={()=>setGeneral(true)}><Ionicons name="ellipsis-horizontal" size={20} color={INK}/></Pressable>
    </>}
    bio={profile.bio} link={`essential-app.com/${profile.username.replace(/^@/,'')}`}
    tools={<DealsRow game={game} app="tiktok" onPress={()=>go({name:'socialDeals',id:'tiktok'})}/>}
    sounds={allSongs.map((p:any)=>{const uses=posts.filter(x=>x.packageId===p.id).reduce((t,x)=>t+(x.sounds||0),0)+Math.floor((p.weeklySales||[]).reduce((t:number,x:number)=>t+x,0)*.0004);return {id:p.id,name:p.name,item:songArt(p),uses,unreleased:!p.isReleased};})}
    pinnedFirst={allSongs.length>0&&posts.some(x=>x.packageId===allSongs[0].id)}
    onSound={(id:string)=>setSound(id)} onUse={(id:string)=>startPost(allSongs.find((p:any)=>p.id===id))}
    videos={mine.map((c,i)=>({key:c.key,image:c.image,views:c.views,viral:!!c.post?.viral,onPress:()=>setViewer({clips:mine,start:i}),onMenu:()=>setMenu(c.key)}))}
    emptyVideos={<View style={t.emptyBox}><Ionicons name="videocam-outline" size={44} color={MUTED}/><Text style={t.emptyTitle}>Share a fun video you've recorded</Text><Text style={t.emptyText}>Tap + to post a TikTok with one of your songs.</Text><Pressable style={[t.primary,{paddingHorizontal:28,marginTop:14}]} onPress={()=>startPost()}><Text style={t.primaryText}>Upload</Text></Pressable></View>}
   /></View>;

 return <View style={{flex:1,backgroundColor:dark?'#000':'#fff'}}>
  <StatusBar style={dark?'light':'dark'}/>
  {/* Takes the pictures of you and the artists posing for the videos' illustrated covers (cached on disk after the first time). */}
  <PoseRenderer/>
  <View style={{flex:1}}>{body}</View>
  <BottomNav tab={tab} dark={dark} inset={insets.bottom} friends={followingIds.length?0:1} inbox={newThisWeek+unreadDms(game,'tiktok')} onTab={k=>{setArtist(null);setTab(k);}} onPlus={()=>startPost()} low={game.energy.current<A.TIKTOK_ENERGY}/>

  {artist?<View style={[StyleSheet.absoluteFill,{backgroundColor:'#fff',paddingTop:insets.top,paddingBottom:insets.bottom}]}><NpcProfile game={game} id={artist} following={followingIds.includes(artist)} onFollow={()=>toggleFollow(artist)} onBack={()=>setArtist(null)} onView={(clips,start)=>setViewer({clips,start})} onSound={setSound}/></View>:null}

  <Modal visible={!!viewer} animationType="slide" onRequestClose={()=>setViewer(null)} onDismiss={flushClose}>
   {viewer?<Viewer clips={viewer.clips} start={viewer.start} onBack={()=>setViewer(null)} onProfile={openProfile} onSound={c=>closeThen(()=>setViewer(null),()=>openSound(c))} following={followingIds}/>:null}
  </Modal>

  <Sheet visible={!!comments} onClose={()=>setComments(null)} tall>
   {comments?<Comments game={game} clip={comments}/>:null}
  </Sheet>

  <TikTokAlert alert={needsSignUp?null:alert} onClose={()=>setAlert(null)}/>

  <Sheet visible={!!menu} onClose={()=>setMenu(null)} onDismiss={flushClose}>
   <SheetRow icon="trash-outline" danger label="Delete video" onPress={()=>{const id=menu;act(g=>A.deleteTikTok(g,id));closeThen(()=>setMenu(null),()=>setAlert({title:'Video deleted',message:'The video and its photo have been removed.'}));}}/>
   <SheetRow icon="close-outline" label="Cancel" onPress={()=>setMenu(null)}/>
  </Sheet>

  <Sheet visible={general} onClose={()=>setGeneral(false)} onDismiss={flushClose}>
   <SheetRow icon="trash-bin-outline" danger label="Clear all videos" onPress={()=>{const n=posts.length;closeThen(()=>setGeneral(false),()=>{if(!n)setAlert({title:'No videos',message:'You have no videos to delete.'});else setAlert({title:'Clear all videos?',message:`Delete all ${n} videos? This frees up storage but can't be undone.`,ok:()=>act(g=>{g.tiktok.posts=[];})});});}}/>
   <SheetRow icon="close-outline" label="Cancel" onPress={()=>setGeneral(false)}/>
  </Sheet>

  <Sheet visible={songs} onClose={()=>setSongs(false)} onDismiss={flushClose} tall>
   <Text style={t.sheetTitle}>Add sound</Text>
   <View style={t.searchBox}><Ionicons name="search" size={18} color={MUTED}/><TextInput accessibilityLabel="Search songs" style={t.searchInput} placeholder="Search your songs" placeholderTextColor={MUTED} value={q} onChangeText={setQ}/></View>
   <View style={t.chipRow}>{([['all','For you'],['released','Released'],['unreleased','Unreleased']] as const).map(([k,l])=><Pressable key={k} onPress={()=>setFilter(k)} style={[t.chip,filter===k&&t.chipOn]}><Text style={[t.chipText,filter===k&&{color:'#fff'}]}>{l}</Text></Pressable>)}</View>
   <ScrollView style={{flexGrow:0}} contentContainerStyle={{paddingBottom:12}}>
    {(()=>{
     const list=allSongs.filter((p:any)=>(!q.trim()||p.name.toLowerCase().includes(q.trim().toLowerCase()))&&(filter==='all'||(filter==='released')===!!p.isReleased));
     if(!allSongs.length)return <Text style={t.noSongs}>No songs yet. Record a song in the studio first.</Text>;
     if(!list.length)return <Text style={t.noSongs}>No songs match your search.</Text>;
     return list.map((p:any)=><Pressable key={p.id} style={t.soundPick} onPress={()=>chooseImage(p)}>
      <View><Art item={songArt(p)} width={56} radius={4}/><View style={t.playDot}><Ionicons name="play" size={14} color="#fff"/></View></View>
      <View style={{flex:1}}><Text numberOfLines={1} style={t.soundTitle}>{p.name}</Text><Text numberOfLines={1} style={t.soundMeta}>{game.player.name} · {clipLength(p.id)}</Text>{!p.isReleased?<Text style={t.unreleasedTag}>Unreleased</Text>:null}</View>
      <View style={t.useBtn}><Text style={t.useText}>Use</Text></View>
     </Pressable>);
    })()}
   </ScrollView>
  </Sheet>

  <Modal visible={composer} animationType="slide" onRequestClose={()=>{setComposer(false);setImage(null);}}>
   {composer&&(song||!activeType?.song)?<Composer game={game} song={song} type={activeType} image={image} setImage={setImage} cover={cover} setCover={setCover} name={profile.displayName} money={money} onCancel={()=>{setComposer(false);setImage(null);}} onPost={post}/>:null}
  </Modal>

  <Modal visible={!!result} transparent animationType="fade" onRequestClose={()=>setResult(null)}>
   <View style={t.shade}>
    {result?<PostedCard result={result} app="tiktok" onDone={donePosted} picture={result.image?<Image source={{uri:result.image}} resizeMode="cover" style={StyleSheet.absoluteFill}/>:result.cover?<TikTokPicture template={result.cover} look={null} partner={result.partner} song={result.songName||''} name={profile.displayName} stickers={false} small/>:null}>
     <View style={t.resultGrid}>
      {[[compact(result.views),'Views','play'],[compact(result.likes),'Likes','heart'],[`+${compact(result.followers)}`,'Followers','person-add'],
        ...(result.effect?[[result.effect.split(' ')[0],result.effect.split(' ').slice(1).join(' ').replace(/^./,(x:string)=>x.toUpperCase()),'trending-up']]:[])].map(([n,l,i])=><View key={l} style={t.resultItem}>
       <Ionicons name={i as any} size={16} color={RED}/><Text style={t.resultNumber}>{n}</Text><Text style={t.resultLabel}>{l}</Text>
      </View>)}
     </View>
     {result.viral?<Text style={t.viral}>{result.effect?.includes('release-week')?'A big lift for its release week.':'The sound is trending, and its streams can snowball for weeks.'}</Text>:null}
     {result.cost>0?<Text style={t.resultSub}>{result.campaignName} · ${result.cost.toLocaleString()}</Text>:null}
    </PostedCard>:null}
   </View>
  </Modal>
  {banner?<DmBanner hold={banner===start?.banner} offer={banner} app="tiktok" onClose={()=>setBanner(null)} onOpen={key=>{setBanner(null);go({name:'dms',id:`tiktok:${key}`});}}/>:null}

  <Modal visible={typeSheet} animationType="slide" onRequestClose={()=>setTypeSheet(false)} onDismiss={flushClose}>
   <InsetView style={{flex:1,backgroundColor:'#fff'}}>
    <StatusBar style="dark"/>
    <View style={t.navBar}><Pressable accessibilityLabel="Close" onPress={()=>setTypeSheet(false)} hitSlop={10}><Ionicons name="close" size={28} color={INK}/></Pressable><Text style={t.navTitle}>New post</Text><View style={{width:28}}/></View>
    <ScrollView contentContainerStyle={{paddingBottom:24}}>
     <Text style={t.typeTitle}>What are you posting?</Text>
     <Text style={t.typeHint}>⚡ {game.energy.current} energy</Text>
     <PostTypeGrid game={game} types={types} onPick={pickType} app="tiktok" name={profile.displayName}/>
    </ScrollView>
   </InsetView>
  </Modal>

  <Modal visible={!!edit} animationType="slide" onRequestClose={()=>setEdit(null)} onDismiss={flushClose}>
   <InsetView style={{flex:1,backgroundColor:'#fff'}}>
    <View style={t.navBar}><Pressable accessibilityLabel="Cancel" onPress={()=>setEdit(null)} hitSlop={10}><Text style={{fontSize:16,color:INK}}>Cancel</Text></Pressable><Text style={t.navTitle}>Edit profile</Text>
     <Pressable accessibilityLabel="Save" hitSlop={10} onPress={()=>{const e=edit;act(g=>{g.tiktok.profile={...profile,...e,username:e.username.startsWith('@')?e.username:`@${e.username}`};});closeThen(()=>setEdit(null),()=>setAlert({title:'Saved',message:'Your profile is updated.'}));}}><Text style={{fontSize:16,fontWeight:'700',color:RED}}>Save</Text></Pressable></View>
    {edit?<ScrollView contentContainerStyle={{paddingBottom:40}} keyboardShouldPersistTaps="handled">
     <View style={{alignItems:'center',paddingVertical:20}}>
      <Pressable accessibilityLabel="Change photo" onPress={()=>profilePhoto(uri=>act(g=>{g.tiktok.profile={...profile,profileImage:uri};}))}><Avatar name={game.player.name} uri={profile.profileImage||null} size={96}/><View style={t.camBadge}><Ionicons name="camera-outline" size={20} color="#fff"/></View></Pressable>
      <Text style={{marginTop:10,fontSize:14,color:INK}}>Change photo</Text>
     </View>
     <Text style={t.fieldGroup}>About you</Text>
     {([['displayName','Name'],['username','Username'],['bio','Bio']] as const).map(([k,l])=><View key={k} style={t.field}><Text style={t.fieldLabel}>{l}</Text><TextInput accessibilityLabel={l} style={t.fieldInput} placeholder={`Add ${l.toLowerCase()}`} placeholderTextColor={MUTED} value={edit[k]} onChangeText={v=>setEdit({...edit,[k]:v})}/></View>)}
    </ScrollView>:null}
   </InsetView>
  </Modal>

  <Modal visible={needsSignUp} animationType="slide" onRequestClose={back} onDismiss={flushClose}>
   <InsetView style={{flex:1,backgroundColor:'#fff'}}>
    <View style={t.navBar}><Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={back} hitSlop={10}><Ionicons name="close" size={26} color={INK}/></Pressable><View/><Ionicons name="help-circle-outline" size={24} color={INK}/></View>
    <ScrollView contentContainerStyle={{padding:24,alignItems:'center'}} keyboardShouldPersistTaps="handled">
     <Text style={t.signUpTitle}>Sign up for TikTok</Text>
     <Text style={t.signUpSub}>Create a profile, follow other accounts, make your own videos, and more.</Text>
     <Pressable accessibilityLabel="Add a profile photo" style={t.photoPicker} onPress={()=>profilePhoto(uri=>setSignUp({...signUp,profileImage:uri}))}>
      {signUp.profileImage?<Image source={{uri:signUp.profileImage}} style={{width:'100%',height:'100%'}}/>:<View style={{alignItems:'center'}}><Ionicons name="camera-outline" size={32} color={MUTED}/><Text style={{color:MUTED,marginTop:6,fontSize:12,textAlign:'center'}}>Add photo</Text></View>}
     </Pressable>
     <TextInput accessibilityLabel="Display Name" style={t.signUpInput} placeholder="Name" placeholderTextColor={MUTED} value={signUp.displayName} onChangeText={v=>setSignUp({...signUp,displayName:v})}/>
     <TextInput accessibilityLabel="Username" style={t.signUpInput} placeholder="Username" placeholderTextColor={MUTED} autoCapitalize="none" value={signUp.username} onChangeText={v=>setSignUp({...signUp,username:v})}/>
     <TextInput accessibilityLabel="Bio" style={[t.signUpInput,{height:84,textAlignVertical:'top'}]} placeholder="Bio (optional)" placeholderTextColor={MUTED} multiline numberOfLines={3} value={signUp.bio} onChangeText={v=>setSignUp({...signUp,bio:v})}/>
     <Pressable accessibilityRole="button" style={[t.primary,{alignSelf:'stretch',marginTop:12,height:48}]} onPress={()=>{
      if(!signUp.displayName.trim()||!signUp.username.trim()){setAlert({title:'Name and username needed',message:'Enter a name and a username to sign up.'});return;}
      const u=signUp.username.trim();
      closeThen(()=>act(g=>{g.tiktok.profile={...DEFAULT,displayName:signUp.displayName.trim(),username:u.startsWith('@')?u:`@${u}`,bio:signUp.bio.trim()||'Hey, I\'m new to TikTok!',profileImage:signUp.profileImage};}),()=>setAlert({title:'Welcome to TikTok!',message:'Your profile is ready.'}));
     }}><Text style={t.primaryText}>Sign up</Text></Pressable>
     <Text style={t.terms}>By continuing, you agree to TikTok's Terms of Service and confirm that you have read TikTok's Privacy Policy.</Text>
    </ScrollView>
   </InsetView>
   {alert?<View style={StyleSheet.absoluteFill}><TikTokAlert inline alert={alert} onClose={()=>setAlert(null)}/></View>:null}
  </Modal>

  <Modal visible={!!sound} animationType="slide" onRequestClose={()=>setSound(null)} onDismiss={flushClose}>
   {sound?<SoundPage game={game} id={sound} mine={mine} onBack={()=>setSound(null)} onUse={allSongs.some((p:any)=>p.id===sound)?()=>startPost(allSongs.find((p:any)=>p.id===sound)):undefined}/>:null}
  </Modal>
 </View>;
}

// ---------- For You feed ----------
function Feed({clips,tab,setTab,top,onBack,onProfile,onSound,onComments,following,empty}:{clips:Clip[];tab:'following'|'foryou';setTab:(t:'following'|'foryou')=>void;top:number;onBack:()=>void;onProfile:(c:Creator)=>void;onSound:(c:Clip)=>void;onComments:(c:Clip)=>void;following:string[];empty:string}){
 const [h,setH]=useState(0),[page,setPage]=useState(0);
 return <View style={{flex:1,backgroundColor:'#000'}} onLayout={e=>setH(Math.round(e.nativeEvent.layout.height))}>
  {h&&clips.length?<ScrollView key={tab} pagingEnabled showsVerticalScrollIndicator={false} decelerationRate="fast" snapToInterval={h} snapToAlignment="start"
    onMomentumScrollEnd={e=>setPage(Math.round(e.nativeEvent.contentOffset.y/h))} onScroll={e=>{if(!NATIVE)setPage(Math.round(e.nativeEvent.contentOffset.y/h));}} scrollEventThrottle={64}>
   {clips.map((c,i)=><ClipPage key={c.key} clip={c} height={h} active={i===page} onProfile={onProfile} onSound={onSound} onComments={onComments} followed={c.creator.isPlayer||following.includes(c.creator.id)}/>)}
  </ScrollView>:null}
  {!clips.length?<View style={t.feedEmpty}><Ionicons name="people-outline" size={52} color="#fff9"/><Text style={t.feedEmptyText}>{empty}</Text></View>:null}
  <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,.45)','transparent']} style={[t.topShade,{height:top+80}]}/>
  <View pointerEvents="box-none" style={[t.feedTop,{top:top+6}]}>
   <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={10} style={t.feedSide}><Ionicons name="chevron-back" size={28} color="#fff"/></Pressable>
   <View style={t.feedTabs}>
    <Text style={t.feedTabDim}>Explore</Text>
    {(['following','foryou'] as const).map(k=><Pressable key={k} accessibilityRole="tab" accessibilityState={{selected:tab===k}} onPress={()=>setTab(k)} style={{alignItems:'center'}}>
     <Text style={tab===k?t.feedTab:t.feedTabDim}>{k==='foryou'?'For You':'Following'}</Text>
     <View style={[t.feedUnderline,{opacity:tab===k?1:0}]}/>
    </Pressable>)}
   </View>
   <View style={t.feedSide}><Ionicons name="search" size={26} color="#fff"/></View>
  </View>
 </View>;
}

function Disc({item,spin}:{item:any;spin:boolean}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(!spin){a.stopAnimation();return;}const loop=Animated.loop(Animated.timing(a,{toValue:1,duration:5000,easing:Easing.linear,useNativeDriver:NATIVE}));a.setValue(0);loop.start();return()=>loop.stop();},[spin]);
 return <Animated.View style={[t.disc,{transform:[{rotate:a.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']})}]}]}><Art item={item} width={28} radius={14}/></Animated.View>;
}
function RailStat({icon,count,color='#fff',onPress,label}:{icon:any;count:number;color?:string;onPress?:()=>void;label:string}){
 return <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${compact(count)}`} onPress={onPress} style={t.railStat}><Ionicons name={icon} size={36} color={color} style={t.iconShadow}/><Text style={t.railCount}>{compact(count)}</Text></Pressable>;
}
function ClipPage({clip,height,active,onProfile,onSound,onComments,followed}:{clip:Clip;height:number;active:boolean;onProfile:(c:Creator)=>void;onSound:(c:Clip)=>void;onComments:(c:Clip)=>void;followed:boolean}){
 const [liked,setLiked]=useState(false),[saved,setSaved]=useState(false);
 return <View style={{height,width:'100%',backgroundColor:'#000',overflow:'hidden'}}>
  <ClipImage image={clip.image}/>
  <Pressable style={StyleSheet.absoluteFill} onPress={()=>{}} onLongPress={()=>setLiked(true)} delayLongPress={250}/>
  <LinearGradient pointerEvents="none" colors={['transparent','rgba(0,0,0,.55)']} style={t.bottomShade}/>
  <View style={t.rail}>
   <Pressable accessibilityRole="button" accessibilityLabel={`${clip.creator.name} profile`} onPress={()=>onProfile(clip.creator)} style={{alignItems:'center',marginBottom:14}}>
    <View style={t.railAvatar}><Avatar name={clip.creator.face} uri={clip.creator.avatar||null} size={46}/></View>
    {!followed?<View style={t.railPlus}><Ionicons name="add" size={14} color="#fff"/></View>:null}
   </Pressable>
   <RailStat label="Likes" icon="heart" color={liked?RED:'#fff'} count={clip.likes+(liked?1:0)} onPress={()=>setLiked(!liked)}/>
   <RailStat label="Comments" icon="chatbubble-ellipses" count={clip.comments} onPress={()=>onComments(clip)}/>
   <RailStat label="Saves" icon="bookmark" color={saved?'#FACE15':'#fff'} count={clip.saves+(saved?1:0)} onPress={()=>setSaved(!saved)}/>
   <RailStat label="Shares" icon="arrow-redo" count={clip.shares}/>
   <Pressable accessibilityRole="button" accessibilityLabel={`Sound: ${clip.song.name}`} onPress={()=>onSound(clip)} style={{marginTop:6}}><Disc item={clip.song.item} spin={active}/></Pressable>
  </View>
  <View style={t.caption}>
   <Pressable onPress={()=>onProfile(clip.creator)} style={{flexDirection:'row',alignItems:'center',alignSelf:'flex-start'}}><Text translate={false} style={t.capName}>{clip.creator.name}</Text>{clip.creator.verified?<Verified size={15}/>:null}</Pressable>
   <Text style={t.capText} numberOfLines={2}>{clip.caption} <Text style={{fontWeight:'700'}}>#{clip.tag}</Text></Text>
   <Pressable onPress={()=>onSound(clip)} style={t.capSound}><Ionicons name="musical-notes" size={13} color="#fff"/><Text translate={false} numberOfLines={1} style={t.capSoundText}>{clip.song.name} · {clip.song.artist}</Text></Pressable>
  </View>
  <View style={t.searchBar}><Ionicons name="search" size={17} color="#fff"/><Text numberOfLines={1} style={t.searchBarText}>Search · <Text style={{fontWeight:'700'}}>{clip.song.name} {clip.creator.isPlayer?'dance':'tiktok trend'}</Text></Text><Ionicons name="chevron-forward" size={18} color="#fff"/></View>
 </View>;
}
const Verified=({size=14}:{size?:number})=><MaterialIcons name="verified" size={size} color={BLUE} style={{marginLeft:4}}/>;

function Viewer({clips,start,onBack,onProfile,onSound,following}:{clips:Clip[];start:number;onBack:()=>void;onProfile:(c:Creator)=>void;onSound:(c:Clip)=>void;following:string[]}){
 const insets=useSafeAreaInsets();
 const [h,setH]=useState(0),[page,setPage]=useState(start);
 return <View style={{flex:1,backgroundColor:'#000',paddingBottom:insets.bottom}} onLayout={e=>setH(Math.round(e.nativeEvent.layout.height-insets.bottom))}>
  <StatusBar style="light"/>
  {h?<ScrollView pagingEnabled showsVerticalScrollIndicator={false} snapToInterval={h} decelerationRate="fast" contentOffset={{x:0,y:start*h}}
    onMomentumScrollEnd={e=>setPage(Math.round(e.nativeEvent.contentOffset.y/h))}>
   {clips.map((c,i)=><ClipPage key={c.key} clip={c} height={h} active={i===page} onProfile={onProfile} onSound={onSound} onComments={()=>{}} followed={c.creator.isPlayer||following.includes(c.creator.id)}/>)}
  </ScrollView>:null}
  <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={12} style={[t.viewerBack,{top:insets.top+8}]}><Ionicons name="chevron-back" size={30} color="#fff" style={t.iconShadow}/></Pressable>
 </View>;
}

function Comments({game,clip}:{game:any;clip:Clip}){
 const list:any[]=A.fanComments(game,`tt-${clip.key}`,clip.likes);
 return <>
  <Text style={t.sheetTitle}>{compact(Math.max(clip.comments,list.length))} comments</Text>
  <ScrollView style={{flexGrow:0}} contentContainerStyle={{paddingBottom:12}}>
   {list.map((c:any)=><View key={c.id} style={t.comment}>
    <Avatar name={c.name} size={36}/>
    <View style={{flex:1}}><Text translate={false} style={t.commentName}>{c.name}</Text><Text style={t.commentText}>{c.content}</Text><Text style={t.commentMeta}>{1+Math.floor(seed(c.id)*23)}h  ·  Reply</Text></View>
    <View style={{alignItems:'center'}}><Ionicons name="heart-outline" size={18} color={MUTED}/><Text style={t.commentMeta}>{compact(c.likes)}</Text></View>
   </View>)}
  </ScrollView>
  <View style={t.commentInput}><Text style={{color:MUTED,fontSize:15}}>Add comment...</Text><Text style={{fontSize:18}}>😀  @</Text></View>
 </>;
}

// ---------- bottom bar ----------
function BottomNav({tab,dark,inset,friends,inbox,onTab,onPlus,low}:{tab:string;dark:boolean;inset:number;friends:number;inbox:number;onTab:(t:'home'|'friends'|'inbox'|'profile')=>void;onPlus:()=>void;low:boolean}){
 const fg=dark?'#fff':INK,dim=dark?'rgba(255,255,255,.75)':MUTED;
 const item=(k:'home'|'friends'|'inbox'|'profile',label:string,on:any,off:any,badge=0)=><Pressable key={k} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected:tab===k}} onPress={()=>onTab(k)} style={t.navItem}>
  <View><Ionicons name={tab===k?on:off} size={26} color={tab===k?fg:dim}/>{badge?<View style={t.navBadge}><Text style={t.navBadgeText}>{badge>9?'9+':badge}</Text></View>:null}</View>
  <Text style={[t.navLabel,{color:tab===k?fg:dim,fontWeight:tab===k?'700':'500'}]}>{label}</Text>
 </Pressable>;
 return <View style={[t.nav,{paddingBottom:Math.max(6,inset),backgroundColor:dark?'#000':'#fff',borderTopColor:dark?'#000':LINE}]}>
  {item('home','Home','home','home-outline')}
  {item('friends','Friends','people','people-outline',friends)}
  <Pressable accessibilityRole="button" accessibilityLabel="New post" onPress={onPlus} style={[t.navItem,low&&{opacity:.5}]}>
   <View style={t.plusWrap}><View style={[t.plusEdge,{left:0,backgroundColor:CYAN}]}/><View style={[t.plusEdge,{right:0,backgroundColor:RED}]}/><View style={[t.plusCore,{backgroundColor:dark?'#fff':INK}]}><Ionicons name="add" size={22} color={dark?'#000':'#fff'}/></View></View>
  </Pressable>
  {item('inbox','Inbox','chatbox-ellipses','chatbox-ellipses-outline',inbox)}
  {item('profile','Profile','person','person-outline')}
 </View>;
}

// ---------- profile ----------
type SoundRow={id:string;name:string;item:any;uses:number;unreleased?:boolean};
type Video={key:string;image:any;views:number;viral?:boolean;onPress:()=>void;onMenu?:()=>void};
function ProfileView({kind='Artist',onBack,name,handle,verified,avatar,stats,buttons,bio,link,sounds,pinnedFirst,onSound,onUse,videos,emptyVideos,right,tools}:{kind?:string;onBack:()=>void;name:string;handle:string;verified:boolean;avatar:ReactNode;stats:[number,string][];buttons:ReactNode;bio?:string;link?:string;sounds:SoundRow[];pinnedFirst?:boolean;onSound:(id:string)=>void;onUse?:(id:string)=>void;videos:Video[];emptyVideos?:ReactNode;right?:ReactNode;tools?:ReactNode}){
 const [tab,setTab]=useState<'sounds'|'videos'|'reposts'>('videos'),[open,setOpen]=useState<string|null>(null);
 return <View style={{flex:1,backgroundColor:'#fff'}}>
  <View style={t.profTop}>
   <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={10}><Ionicons name="chevron-back" size={28} color={INK}/></Pressable>
   <View style={{flexDirection:'row',gap:22}}>{right||<><Ionicons name="notifications-outline" size={25} color={INK}/><Ionicons name="arrow-redo-outline" size={25} color={INK}/></>}</View>
  </View>
  <ScrollView style={{flex:1}} stickyHeaderIndices={[1]}>
   <View style={{paddingHorizontal:16}}>
    <View style={{flexDirection:'row',alignItems:'center'}}>
     <View style={{flex:1,paddingRight:12}}>
      <Text translate={false} numberOfLines={2} adjustsFontSizeToFit style={t.profName}>{name}</Text>
      <View style={{flexDirection:'row',alignItems:'center',marginTop:2}}><Text translate={false} numberOfLines={1} style={t.profHandle}>{handle}</Text>{verified?<Verified size={15}/>:null}{kind?<Text style={t.profHandle}> · {kind}</Text>:null}</View>
      <View style={t.profStats}>{stats.map(([n,l])=><View key={l}><Text style={t.profStatN}>{compact(n)}</Text><Text style={t.profStatL}>{l}</Text></View>)}</View>
     </View>
     {avatar}
    </View>
    <View style={t.profButtons}>{buttons}</View>
    {bio?<Text style={t.profBio}>{bio}</Text>:null}
    {link?<Text style={t.profLink}>{link}</Text>:null}
    {tools?<View style={{marginHorizontal:-16,marginBottom:12}}>{tools}</View>:null}
   </View>
   <View style={t.profTabs}>
    {([['sounds','musical-note'],['videos','grid'],['reposts','repeat']] as const).map(([k,icon])=><Pressable key={k} accessibilityRole="tab" accessibilityLabel={k} accessibilityState={{selected:tab===k}} onPress={()=>setTab(k)} style={t.profTab}>
     <View style={{flexDirection:'row',alignItems:'center'}}>{k==='videos'?<View style={t.barsIcon}>{[0,1,2].map(i=><View key={i} style={[t.bar,{backgroundColor:tab===k?INK:MUTED}]}/>)}</View>:<Ionicons name={icon as any} size={24} color={tab===k?INK:MUTED}/>}{k==='videos'?<Ionicons name="caret-down" size={11} color={tab===k?INK:MUTED} style={{marginLeft:3}}/>:null}</View>
     <View style={[t.profTabLine,{opacity:tab===k?1:0}]}/>
    </Pressable>)}
   </View>
   {tab==='videos'?(videos.length?<View style={t.grid}>{videos.map(v=><Pressable key={v.key} accessibilityLabel={`${compact(v.views)} views`} onPress={v.onPress} style={t.gridItem}>
     <ClipImage small image={v.image}/>
     <LinearGradient pointerEvents="none" colors={['transparent','rgba(0,0,0,.45)']} style={t.gridShade}/>
     {v.viral?<View style={t.pinTag}><Text style={t.pinTagText}>Trending</Text></View>:null}
     <View style={t.gridViews}><Ionicons name="play-outline" size={15} color="#fff"/><Text style={t.gridViewsText}>{compact(v.views)}</Text></View>
     {v.onMenu?<Pressable accessibilityLabel="Video options" hitSlop={8} style={t.gridMenu} onPress={v.onMenu}><Ionicons name="ellipsis-horizontal" size={16} color="#fff"/></Pressable>:null}
    </Pressable>)}</View>:emptyVideos||<View style={t.emptyBox}><Text style={t.emptyText}>No videos yet.</Text></View>)
   :tab==='sounds'?(sounds.length?<View style={{paddingTop:8}}>{sounds.map((s,i)=><View key={s.id} style={t.soundRow}>
     <View style={{flexDirection:'row'}}>
      <Pressable accessibilityLabel={`Open ${s.name}`} onPress={()=>onSound(s.id)}><Art item={s.item} width={72} radius={4}/><View style={t.playBig}><Ionicons name="play" size={28} color="#fff"/></View></Pressable>
      <Pressable style={{flex:1,paddingLeft:12}} onPress={()=>onUse?onUse(s.id):onSound(s.id)}>
       <Text translate={false} numberOfLines={1} style={t.soundName}>{s.name}</Text>
       <Text style={t.soundUses}>Used by {compact(s.uses)} videos</Text>
       <View style={{flexDirection:'row',alignItems:'center',marginTop:8,gap:8}}><Text style={t.soundUses}>{clipLength(s.id)}</Text>{i===0&&pinnedFirst?<View style={t.pinned}><Text style={t.pinnedText}>Pinned</Text></View>:null}{s.unreleased?<View style={[t.pinned,{borderColor:LINE}]}><Text style={[t.pinnedText,{color:MUTED}]}>Unreleased</Text></View>:null}</View>
      </Pressable>
      <View style={{flexDirection:'row',gap:18,paddingTop:2}}><Ionicons name="bookmark-outline" size={22} color={INK}/><Pressable accessibilityLabel="Sound page" onPress={()=>onSound(s.id)}><Ionicons name="list" size={24} color={INK}/></Pressable></View>
     </View>
     <Pressable onPress={()=>setOpen(open===s.id?null:s.id)} style={{flexDirection:'row',alignItems:'center',marginTop:10}}><Text style={t.similar}>{1+Math.floor(seed(`${s.id}sim`)*5)} similar sound{seed(`${s.id}sim`)<.2?'':'s'}</Text><Ionicons name={open===s.id?'chevron-up':'chevron-down'} size={15} color={MUTED} style={{marginLeft:4}}/></Pressable>
     {open===s.id?<Text style={[t.soundUses,{marginTop:6}]}>{s.name} (sped up) · {s.name} (slowed + reverb)</Text>:null}
    </View>)}</View>:<View style={t.emptyBox}><Ionicons name="musical-notes-outline" size={44} color={MUTED}/><Text style={t.emptyText}>No sounds yet.</Text></View>)
   :<View style={t.emptyBox}><Ionicons name="repeat" size={44} color={MUTED}/><Text style={t.emptyTitle}>No reposts yet</Text><Text style={t.emptyText}>Reposted videos will appear here.</Text></View>}
   <View style={{height:40}}/>
  </ScrollView>
 </View>;
}

function NpcProfile({game,id,following,onFollow,onBack,onView,onSound}:{game:any;id:string;following:boolean;onFollow:()=>void;onBack:()=>void;onView:(clips:Clip[],start:number)=>void;onSound:(id:string)=>void}){
 const a=useMemo(()=>A.artistProfile(game,id),[game.week,id]);
 if(!a)return <View style={{flex:1}}><View style={t.profTop}><Pressable onPress={onBack}><Ionicons name="chevron-back" size={28} color={INK}/></Pressable></View><Text style={t.emptyText}>This account isn't available.</Text></View>;
 const followers=Math.round(a.fans*(.35+seed(`${id}f`)*.3))+(following?1:0),likes=Math.round(followers*(4+seed(`${id}l`)*5));
 const creator:Creator={id,name:a.name,face:a.name,isPlayer:false,verified:a.fans>=5e5};
 const top=a.topSongs.map((r:any)=>pkgById(game,r.id)).filter(Boolean);
 const count=6+Math.floor(seed(`${id}n`)*10);
 const clips:Clip[]=Array.from({length:count},(_,i)=>{
  const pkg=top.length?top[i%top.length]:null,k=seed(`${id}v${i}`),views=Math.round(Math.max(2e4,a.fans*.05)*(.3+k*2.5)),l=Math.round(views*(.08+k*.06));
  return {key:`${id}-v${i}`,creator,song:pkg?{id:pkg.id,name:pkg.name,artist:a.name,item:songArt(pkg)}:{id:`${id}-orig`,name:`original sound - ${a.name}`,artist:a.name,item:{id,name:a.name}},
   caption:fill(pickSeed(`${id}${i}`,NPC_CAPTIONS),pkg?.name||'this'),tag:pickSeed(`${id}t${i}`,HASHTAGS),image:{pic:true,template:pickTemplate(`${id}img${i}`,{npc:true,tier:tierFor(a.fans/10)}),look:npcLook(game,id),song:pkg?.name||'original sound',name:a.name} as Pic,views,likes:l,comments:Math.round(l*.01),saves:Math.round(l*.06),shares:Math.round(l*.03)};
 });
 return <ProfileView kind={VS.inVice(game)?'':'Artist'} onBack={onBack} name={a.name} handle={handleOf(a.name)} verified={creator.verified}
  avatar={<Avatar name={a.name} size={96}/>}
  stats={[[40+Math.floor(seed(`${id}g`)*600),'Following'],[followers,'Followers'],[likes,'Likes']]}
  buttons={<>
   <Pressable accessibilityRole="button" style={[following?t.secondary:t.primary,{flex:1}]} onPress={onFollow}><Text style={following?t.secondaryText:t.primaryText}>{following?'Following':'Follow'}</Text></Pressable>
   <View style={[t.secondary,{flex:1}]}><Text style={t.secondaryText}>Message</Text></View>
   <View style={t.square}><Ionicons name="person-add" size={18} color={INK}/></View>
  </>}
  link={`pear.us/${handleOf(a.name).slice(1)}`}
  sounds={a.topSongs.map((r:any)=>{const pkg=pkgById(game,r.id);return {id:r.id,name:r.name,item:pkg?songArt(pkg):{id:r.id,name:r.name},uses:Math.max(12,Math.round((r.lastWeek||0)*.01*(.4+seed(`${r.id}u`))+a.fans*.002))};})}
  pinnedFirst={a.topSongs.length>0}
  onSound={onSound}
  videos={clips.map((c,i)=>({key:c.key,image:c.image,views:c.views,onPress:()=>onView(clips,i)}))}
 />;
}

// ---------- Friends and Inbox ----------
function TabHeader({title,top,onBack,right}:{title:string;top:number;onBack:()=>void;right?:ReactNode}){
 return <View style={[t.tabHeader,{paddingTop:top+8}]}>
  <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={10} style={{width:60}}><Ionicons name="chevron-back" size={28} color={INK}/></Pressable>
  <Text style={t.navTitle}>{title}</Text>
  <View style={{width:60,alignItems:'flex-end'}}>{right||<Ionicons name="search" size={24} color={INK}/>}</View>
 </View>;
}
function Friends({game,top,onBack,following,onFollow,onOpen}:{game:any;top:number;onBack:()=>void;following:string[];onFollow:(id:string)=>void;onOpen:(id:string)=>void}){
 const list=useMemo(()=>{try{return A.topArtists(game).filter((a:any)=>!a.isPlayer).slice(0,30);}catch{return [];}},[game.week]);
 const fans=(id:string)=>game.npcs.find((n:any)=>n.id===id)?.fans||0;
 return <View style={{flex:1,backgroundColor:'#fff'}}>
  <TabHeader title="Friends" top={top} onBack={onBack} right={<Ionicons name="person-add-outline" size={24} color={INK}/>}/>
  <ScrollView>
   <View style={t.findCard}><View style={[t.inboxIcon,{backgroundColor:CYAN}]}><Ionicons name="people" size={22} color="#fff"/></View><View style={{flex:1}}><Text style={t.rowTitle}>Find friends</Text><Text style={t.rowSub}>Follow artists to fill your Following feed</Text></View></View>
   <Text style={t.sectionLabel}>Suggested accounts</Text>
   {list.map((a:any)=>{const on=following.includes(a.id),f=fans(a.id);return <Pressable key={a.id} onPress={()=>onOpen(a.id)} style={t.personRow}>
    <Avatar name={a.name} size={52}/>
    <View style={{flex:1}}><View style={{flexDirection:'row',alignItems:'center'}}><Text translate={false} numberOfLines={1} style={t.rowTitle}>{a.name}</Text>{f>=5e5?<Verified/>:null}</View><Text style={t.rowSub}>{handleOf(a.name)} · {compact(Math.round(f*.5))} followers</Text></View>
    <Pressable accessibilityRole="button" onPress={()=>onFollow(a.id)} style={[on?t.secondary:t.primary,t.smallBtn]}><Text style={[on?t.secondaryText:t.primaryText,{fontSize:14}]}>{on?'Following':'Follow'}</Text></Pressable>
   </Pressable>;})}
  </ScrollView>
 </View>;
}
function Inbox({game,posts,top,onBack,onOpen,onMessages}:{game:any;posts:any[];top:number;onBack:()=>void;onOpen:(p:any)=>void;onMessages:()=>void}){
 const dms=(Star as any).dmOffers(game,'tiktok') as any[],unread=dms.filter(o=>!o.dmRead).length;
 const fans:any[]=game.npcs.filter((n:any)=>n.role==='Artiste');
 const fan=(k:string)=>fans.length?pickSeed(k,fans).name:'A fan';
 return <View style={{flex:1,backgroundColor:'#fff'}}>
  <TabHeader title="Inbox" top={top} onBack={onBack}/>
  <ScrollView>
   <Pressable accessibilityRole="button" accessibilityLabel={unread?`Messages, ${unread} unread`:'Messages'} onPress={onMessages} style={t.inboxRow}>
    <View style={[t.inboxIcon,{backgroundColor:BLUE}]}><Ionicons name="paper-plane" size={20} color="#fff"/></View>
    <View style={{flex:1}}><Text style={t.rowTitle}>Messages</Text><Text numberOfLines={1} style={t.rowSub}>{dms.length?`${dms.length} offer${dms.length===1?'':'s'} waiting for an answer`:'Offers sent to you show up here'}</Text></View>
    {unread?<View style={[t.navBadge,{position:'relative',top:0,right:0}]}><Text style={t.navBadgeText}>{unread>9?'9+':unread}</Text></View>:<Ionicons name="chevron-forward" size={18} color={MUTED}/>}
   </Pressable>
   {[['New followers',`${compact(game.tiktok.followers)} people follow you`,'person-add',CYAN],['Activity',posts.length?`${posts.length} video${posts.length===1?'':'s'} posted`:'Likes and comments show up here','notifications',RED],['System notifications','TikTok: Account updates','logo-tiktok',INK]].map(([title,sub,icon,bg])=><View key={title} style={t.inboxRow}>
    <View style={[t.inboxIcon,{backgroundColor:bg}]}><Ionicons name={icon as any} size={22} color="#fff"/></View>
    <View style={{flex:1}}><Text style={t.rowTitle}>{title}</Text><Text numberOfLines={1} style={t.rowSub}>{sub}</Text></View>
    <Ionicons name="chevron-forward" size={18} color={MUTED}/>
   </View>)}
   {posts.length?<Text style={t.sectionLabel}>Recent activity</Text>:<View style={t.emptyBox}><Ionicons name="chatbox-ellipses-outline" size={44} color={MUTED}/><Text style={t.emptyTitle}>No new activity</Text><Text style={t.emptyText}>Post a TikTok and the likes start rolling in.</Text></View>}
   {posts.slice(0,25).map((p:any)=>{const who=fan(p.id);const weeks=Math.max(0,game.week-(p.week??game.week));return <Pressable key={p.id} onPress={()=>onOpen(p)} style={t.inboxRow}>
    <Avatar name={who} size={46}/>
    <View style={{flex:1}}>
     <Text numberOfLines={2} style={t.rowText}><Text translate={false} style={{fontWeight:'700'}}>{who}</Text>{p.viral?` and ${compact(p.likes)} others made your video trend 🔥`:` and ${compact(Math.max(0,p.likes-1))} others liked your video.`}</Text>
     <Text style={t.rowSub}>{weeks===0?'This week':weeks===1?'Last week':`${weeks}w ago`}</Text>
    </View>
    <View style={[t.inboxThumb,{overflow:'hidden'}]}><ClipImage small image={postImage(game,p,game.tiktok.profile?.displayName||game.player.name)}/></View>
   </Pressable>;})}
  </ScrollView>
 </View>;
}

// ---------- sound page ----------
function SoundPage({game,id,mine,onBack,onUse}:{game:any;id:string;mine:Clip[];onBack:()=>void;onUse?:()=>void}){
 const pkg=songOf(game,id),uses=mine.filter(c=>c.song.id===id);
 const who=pkg?.isPlayerPackage?game.player.name:(artistOf(game,pkg)?.name||game.player.name);
 const total=uses.reduce((t,c)=>t+(c.post?.sounds||0),0)+Math.floor((pkg?.weeklySales||[]).reduce((t:number,x:number)=>t+x,0)*.0006);
 const tiles=[...uses.map(c=>({key:c.key,image:c.image,views:c.views,original:true})),...Array.from({length:Math.max(0,9-uses.length)},(_,i)=>({key:`${id}f${i}`,image:{pic:true,template:pickTemplate(`${id}fill${i}`,{fan:true,tier:0}),look:creatorLook(`${id}fan${i}`),song:pkg?.name||'',name:'fan'} as Pic,views:Math.round(2e3+seed(`${id}fv${i}`)*Math.max(1e4,total*40)),original:false}))];
 return <InsetView style={{flex:1,backgroundColor:'#fff'}}>
  <StatusBar style="dark"/>
  <View style={t.navBar}><Pressable accessibilityLabel="Back" onPress={onBack} hitSlop={10}><Ionicons name="chevron-back" size={28} color={INK}/></Pressable><View/><Ionicons name="arrow-redo-outline" size={24} color={INK}/></View>
  <ScrollView contentContainerStyle={{paddingBottom:100}}>
   {pkg?<>
    <View style={t.soundHead}>
     <View><Art item={songArt(pkg)} width={112} radius={6}/><View style={t.playBig}><Ionicons name="play" size={36} color="#fff"/></View></View>
     <View style={{flex:1,paddingLeft:16}}>
      <Text translate={false} numberOfLines={2} style={t.soundPageTitle}>{pkg.name}</Text>
      <Text translate={false} style={t.soundPageArtist}>{who}</Text>
      <Text style={t.soundUses}>{compact(total)} videos</Text>
      <View style={[t.secondary,{marginTop:12,alignSelf:'flex-start',paddingHorizontal:14,height:36,flexDirection:'row',gap:6}]}><Ionicons name="bookmark-outline" size={17} color={INK}/><Text style={[t.secondaryText,{fontSize:14}]}>Add to Favorites</Text></View>
     </View>
    </View>
    <View style={[t.profTabs,{marginTop:4}]}>{['Top','Recent'].map((l,i)=><View key={l} style={t.profTab}><Text style={{fontSize:15,fontWeight:i===0?'700':'500',color:i===0?INK:MUTED}}>{l}</Text><View style={[t.profTabLine,{opacity:i===0?1:0,width:40}]}/></View>)}</View>
    <View style={t.grid}>{tiles.map((v,i)=><View key={v.key} style={t.gridItem}>
     <ClipImage small image={v.image}/>
     {i===0&&v.original?<View style={t.origTag}><Text style={t.origTagText}>Original</Text></View>:null}
     <View style={t.gridViews}><Ionicons name="play-outline" size={15} color="#fff"/><Text style={t.gridViewsText}>{compact(v.views)}</Text></View>
    </View>)}</View>
   </>:<Text style={[t.emptyText,{marginTop:30}]}>This sound isn't available.</Text>}
  </ScrollView>
  {onUse?<View style={t.useBar}><Pressable accessibilityRole="button" style={[t.primary,{flex:1,height:48,flexDirection:'row',gap:8}]} onPress={onUse}><Ionicons name="videocam" size={20} color="#fff"/><Text style={t.primaryText}>Use sound</Text></Pressable></View>:null}
 </InsetView>;
}

// ---------- post screen ----------
function Composer({game,song,type,image,setImage,cover,setCover,name,money,onCancel,onPost}:{game:any;song:any;type?:PostTypeInfo;image:string|null;setImage:(u:string|null)=>void;cover:TikTokShot|null;setCover:(c:TikTokShot)=>void;name:string;money:number;onCancel:()=>void;onPost:(c:any,caption:string)=>void}){
 // A TikTok with your song can be promoted with a campaign; a live, a storytime or a haul is organic.
 const list=song?A.tiktokCampaigns(game,song.id):[];
 const [pick,setPick]=useState<string>(list[0]?.id||'organic'),[caption,setCaption]=useState(''),[photoError,setPhotoError]=useState('');
 // Cover choices that fit the kind of post, the song and the campaign: six of them, a fresh six each time.
 const [draft]=useState(()=>`draft${Date.now()}`);
 // The pictures made for this kind of post (post-shots.ts): you mid-dance, on a live, telling the story.
 const fits=()=>type&&POST_SHOTS[type.id]?postShots(type.id,tierFor(game.tiktok.followers)):templatesFor({campaign:pick,unreleased:!!song&&!song.isReleased,tier:tierFor(game.tiktok.followers),cats:type?TYPE_CATS[type.id]:undefined});
 const options=useMemo(()=>type&&POST_SHOTS[type.id]?fits():fits().map(x=>({x,k:seed(draft+x.id)})).sort((a,b)=>a.k-b.k).slice(0,6).map(o=>o.x),[pick,song?.id,type?.id,draft]);
 useEffect(()=>{if(!cover||!fits().includes(cover))setCover(options[0]);},[options]);
 const partner=String(pick).startsWith('celebrity_')?npcLook(game,String(pick).slice(10)):undefined;
 const songName=song?.name||'original sound';
 const picOf=(x:TikTokShot):Pic=>({pic:true,template:x,look:null,partner,song:songName,name});
 async function photo(){setPhotoError('');try{const uri=await pickPhoto([9,16],360);if(uri)setImage(uri);}catch(e:any){setPhotoError(String(e?.message||'You need to grant permission to access your photos'));}}
 const chosen=list.find((c:any)=>c.id===pick),off=song?(!chosen||chosen.cost>money):false;
 return <InsetView style={{flex:1,backgroundColor:'#fff'}}>
  <StatusBar style="dark"/>
  <View style={t.navBar}><Pressable accessibilityLabel="Back" onPress={onCancel} hitSlop={10}><Ionicons name="chevron-back" size={28} color={INK}/></Pressable><Text style={t.navTitle}>{type?.name||'Post'}</Text><View style={{width:28}}/></View>
  <ScrollView contentContainerStyle={{paddingBottom:24}} keyboardShouldPersistTaps="handled">
   <View style={t.compTop}>
    <TextInput accessibilityLabel="Description" style={t.compCaption} placeholder="Add description..." placeholderTextColor={MUTED} multiline value={caption} onChangeText={setCaption}/>
    <View>{image?<Image source={{uri:image}} style={t.compThumb}/>:cover?<View style={[t.compThumb,{overflow:'hidden'}]}><ClipImage small image={picOf(cover)}/></View>:<View style={[t.compThumb,{backgroundColor:'#000'}]}/>}<View style={t.coverTag}><Text style={t.coverTagText}>Cover</Text></View></View>
   </View>
   <Text style={t.sectionLabel}>Pick your shot</Text>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:12}} contentContainerStyle={{paddingHorizontal:16,gap:8}}>
    {options.map(x=>{const on=!image&&cover===x;return <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{checked:on}} accessibilityLabel={`Cover: ${x.cat}`} onPress={()=>{setImage(null);setCover(x);}} style={[t.coverPick,on&&t.coverPickOn]}>
     <ClipImage small image={picOf(x)}/>
    </Pressable>;})}
    <Pressable accessibilityRole="button" accessibilityLabel="Use your own photo" onPress={photo} style={[t.coverPick,t.coverPhoto,!!image&&t.coverPickOn]}>
     {image?<Image source={{uri:image}} style={StyleSheet.absoluteFill}/>:<><Ionicons name="image-outline" size={24} color={MUTED}/><Text style={{fontSize:11,color:MUTED,marginTop:4,textAlign:'center'}}>Your photo</Text></>}
    </Pressable>
   </ScrollView>
   {photoError?<Text style={[t.unreleasedNote,{color:RED}]}>{photoError}</Text>:null}
   <View style={t.chipRow2}>{['# Hashtags','@ Mention'].map(l=><Pressable key={l} onPress={()=>setCaption(c=>`${c}${c&&!c.endsWith(' ')?' ':''}${l[0]}`)} style={t.tagChip}><Text style={t.tagChipText}>{l}</Text></Pressable>)}</View>
   {song?<View style={t.compRow}><Ionicons name="musical-notes-outline" size={20} color={INK}/><Text translate={false} numberOfLines={1} style={t.compRowText}>{song.name}</Text><Text style={t.rowSub}>{clipLength(song.id)}</Text></View>:null}
   {song&&!song.isReleased?<Text style={t.unreleasedNote}>This song isn't out yet. Posting now lifts its release-week sales.</Text>:null}
   <View style={t.compRow}><Ionicons name="earth-outline" size={20} color={INK}/><Text style={t.compRowText}>Everyone can view this post</Text><Ionicons name="chevron-forward" size={18} color={MUTED}/></View>
   {type?<View style={{paddingHorizontal:16,marginTop:4}}><PostTypeDetail game={game} type={type} app="tiktok"/></View>:null}
   {list.length?<Text style={t.sectionLabel}>Promote</Text>:null}
   {list.map((c:any)=>{const cant=c.cost>money,on=pick===c.id;return <Pressable key={c.id} disabled={cant} accessibilityRole="radio" accessibilityState={{checked:on,disabled:cant}} onPress={()=>setPick(c.id)} style={[t.campaign,on&&t.campaignOn,cant&&{opacity:.45}]}>
    <Text style={{fontSize:22,marginRight:12}}>{ICONS[c.id]||'⭐'}</Text>
    <View style={{flex:1}}>
     <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={t.campaignTitle} numberOfLines={1}>{c.title}</Text><Text style={[t.campaignCost,c.cost===0&&{color:'#00A86B'}]}>{c.cost===0?'Free':`$${c.cost.toLocaleString()}`}</Text></View>
     <Text style={t.campaignTagline}>{c.tagline}</Text>
     <Text style={t.campaignStat}>{+c.reach.toFixed(1)}x views · {+c.hype.toFixed(1)}x sales lift · {Math.round(c.viral*100)}% viral chance</Text>
    </View>
    <View style={[t.radio,on&&{borderColor:RED}]}>{on?<View style={t.radioDot}/>:null}</View>
   </Pressable>;})}
  </ScrollView>
  <View style={t.compFoot}>
   <Pressable accessibilityRole="button" style={[t.secondary,{flex:1,height:48,flexDirection:'row',gap:6}]} onPress={onCancel}><Ionicons name="close" size={18} color={INK}/><Text style={t.secondaryText}>Discard</Text></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Post video" disabled={off} style={[t.primary,{flex:1,height:48,flexDirection:'row',gap:6},off&&{opacity:.5}]} onPress={()=>(chosen||!song)&&onPost(chosen||null,caption)}><Ionicons name="arrow-up-circle-outline" size={20} color="#fff"/><Text style={t.primaryText}>Post</Text></Pressable>
  </View>
 </InsetView>;
}

// ---------- sheets and alerts ----------
function Sheet({visible,onClose,onDismiss,tall,children}:{visible:boolean;onClose:()=>void;onDismiss?:()=>void;tall?:boolean;children:ReactNode}){
 const insets=useSafeAreaInsets();
 return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} onDismiss={onDismiss}>
  <View style={{flex:1,justifyContent:'flex-end'}}>
   <Pressable accessibilityLabel="Close" style={[StyleSheet.absoluteFill,{backgroundColor:'rgba(0,0,0,.45)'}]} onPress={onClose}/>
   <View style={[t.sheet,{paddingBottom:Math.max(12,insets.bottom)},tall&&{maxHeight:'78%'}]}>
    <View style={t.grabber}/>
    {children}
   </View>
  </View>
 </Modal>;
}
function SheetRow({icon,label,onPress,danger}:{icon:any;label:string;onPress:()=>void;danger?:boolean}){
 return <Pressable accessibilityRole="button" onPress={onPress} style={t.sheetRow}><Ionicons name={icon} size={22} color={danger?RED:INK}/><Text style={[t.sheetRowText,danger&&{color:RED,fontWeight:'600'}]}>{label}</Text></Pressable>;
}
function TikTokAlert({alert,onClose,inline}:{alert:{title:string;message:string;ok?:()=>void}|null;onClose:()=>void;inline?:boolean}){
 const card=alert?<View style={t.shade}><View style={t.alertCard}>
  <View style={{padding:22,alignItems:'center'}}><Text style={t.alertTitle}>{alert.title}</Text><Text style={t.alertText}>{alert.message}</Text></View>
  {alert.ok?<View style={t.alertRow}>
   <Pressable style={t.alertBtn} onPress={onClose}><Text style={t.alertCancel}>Cancel</Text></Pressable>
   <View style={{width:StyleSheet.hairlineWidth,backgroundColor:LINE}}/>
   <Pressable style={t.alertBtn} onPress={()=>{const ok=alert.ok;onClose();ok?.();}}><Text style={t.alertOk}>Delete</Text></Pressable>
  </View>:<View style={t.alertRow}><Pressable style={t.alertBtn} onPress={onClose}><Text style={t.alertOk}>OK</Text></Pressable></View>}
 </View></View>:null;
 if(inline)return card;
 return <Modal visible={!!alert} transparent animationType="fade" onRequestClose={onClose}>{card}</Modal>;
}

const shadow={textShadowColor:'rgba(0,0,0,.45)',textShadowOffset:{width:0,height:1},textShadowRadius:3};
const t=StyleSheet.create({
 // feed
 feedTop:{position:'absolute',left:0,right:0,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:10},
 feedSide:{width:40,alignItems:'center'},
 feedTabs:{flexDirection:'row',alignItems:'flex-start',gap:18},
 feedTab:{fontSize:17,fontWeight:'700',color:'#fff',...shadow},feedTabDim:{fontSize:17,fontWeight:'600',color:'rgba(255,255,255,.7)',...shadow},
 feedUnderline:{width:28,height:3,borderRadius:2,backgroundColor:'#fff',marginTop:6},
 topShade:{position:'absolute',top:0,left:0,right:0},
 bottomShade:{position:'absolute',left:0,right:0,bottom:0,height:'42%'},
 feedEmpty:{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center',padding:40,gap:12},feedEmptyText:{color:'#fff',fontSize:16,textAlign:'center',lineHeight:22},
 rail:{position:'absolute',right:8,bottom:56,alignItems:'center',width:60},
 railAvatar:{width:50,height:50,borderRadius:25,borderWidth:2,borderColor:'#fff',overflow:'hidden',alignItems:'center',justifyContent:'center',backgroundColor:'#333'},
 railPlus:{position:'absolute',bottom:-10,width:22,height:22,borderRadius:11,backgroundColor:RED,alignItems:'center',justifyContent:'center'},
 railStat:{alignItems:'center',marginBottom:14},railCount:{color:'#fff',fontSize:13,fontWeight:'600',marginTop:2,...shadow},
 iconShadow:{...shadow} as any,
 disc:{width:48,height:48,borderRadius:24,backgroundColor:'#222',borderWidth:8,borderColor:'#161616',alignItems:'center',justifyContent:'center',overflow:'hidden'},
 caption:{position:'absolute',left:14,right:84,bottom:58},
 capName:{color:'#fff',fontSize:17,fontWeight:'700',...shadow},
 capText:{color:'#fff',fontSize:15,lineHeight:20,marginTop:6,...shadow},
 capSound:{flexDirection:'row',alignItems:'center',gap:6,marginTop:8},capSoundText:{color:'#fff',fontSize:14,flexShrink:1,...shadow},
 searchBar:{position:'absolute',left:0,right:0,bottom:0,height:44,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:14,backgroundColor:'rgba(40,40,40,.72)'},
 searchBarText:{flex:1,color:'#fff',fontSize:15},
 viewerBack:{position:'absolute',left:10},
 // bottom bar
 nav:{flexDirection:'row',alignItems:'center',paddingTop:6,borderTopWidth:StyleSheet.hairlineWidth},
 navItem:{flex:1,alignItems:'center',justifyContent:'center',minHeight:46},
 navLabel:{fontSize:11,marginTop:2},
 navBadge:{position:'absolute',top:-6,right:-12,minWidth:18,height:18,borderRadius:9,backgroundColor:RED,alignItems:'center',justifyContent:'center',paddingHorizontal:4,borderWidth:1.5,borderColor:'#fff'},navBadgeText:{color:'#fff',fontSize:10,fontWeight:'800'},
 plusWrap:{width:48,height:32},plusEdge:{position:'absolute',top:0,width:38,height:32,borderRadius:9},
 plusCore:{position:'absolute',left:5,top:0,width:38,height:32,borderRadius:9,alignItems:'center',justifyContent:'center'},
 // buttons
 primary:{height:44,borderRadius:8,backgroundColor:RED,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:4},primaryText:{color:'#fff',fontSize:16,fontWeight:'600'},
 secondary:{height:44,borderRadius:8,backgroundColor:GREY,alignItems:'center',justifyContent:'center'},secondaryText:{color:INK,fontSize:16,fontWeight:'600'},
 square:{width:44,height:44,borderRadius:22,backgroundColor:GREY,alignItems:'center',justifyContent:'center'},
 smallBtn:{height:34,paddingHorizontal:16,borderRadius:6},
 // profile
 profTop:{height:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12},
 profName:{fontSize:32,fontWeight:'800',color:INK,letterSpacing:-.5},
 profHandle:{fontSize:16,color:MUTED,flexShrink:1},
 profStats:{flexDirection:'row',gap:26,marginTop:14},profStatN:{fontSize:19,fontWeight:'700',color:INK},profStatL:{fontSize:14,color:MUTED,marginTop:1},
 profButtons:{flexDirection:'row',gap:8,marginTop:18},
 profBio:{fontSize:15,color:INK,marginTop:14,lineHeight:20},profLink:{fontSize:15,fontWeight:'600',color:INK,marginTop:8},
 avatarPlus:{position:'absolute',right:2,bottom:2,width:26,height:26,borderRadius:13,backgroundColor:BLUE,borderWidth:2,borderColor:'#fff',alignItems:'center',justifyContent:'center'},
 profTabs:{flexDirection:'row',borderBottomWidth:StyleSheet.hairlineWidth,borderColor:LINE,backgroundColor:'#fff',marginTop:16},
 profTab:{flex:1,alignItems:'center',paddingTop:12},profTabLine:{height:2,width:56,backgroundColor:INK,marginTop:10},
 barsIcon:{flexDirection:'row',gap:4,height:22,alignItems:'center'},bar:{width:2.5,height:20,borderRadius:1},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:1.5},
 gridItem:{width:'33%',flexGrow:1,maxWidth:'33.33%',aspectRatio:3/4,backgroundColor:'#ddd',overflow:'hidden'},
 gridShade:{position:'absolute',left:0,right:0,bottom:0,height:'35%'},
 gridViews:{position:'absolute',left:6,bottom:5,flexDirection:'row',alignItems:'center',gap:3},gridViewsText:{color:'#fff',fontSize:14,fontWeight:'600',...shadow},
 gridMenu:{position:'absolute',top:4,right:4,padding:3,borderRadius:10,backgroundColor:'rgba(0,0,0,.35)'},
 pinTag:{position:'absolute',top:6,left:6,backgroundColor:RED,borderRadius:3,paddingHorizontal:5,paddingVertical:2},pinTagText:{color:'#fff',fontSize:11,fontWeight:'700'},
 origTag:{position:'absolute',top:6,left:6,backgroundColor:RED,borderRadius:3,paddingHorizontal:5,paddingVertical:2},origTagText:{color:'#fff',fontSize:11,fontWeight:'700'},
 soundRow:{paddingHorizontal:16,paddingVertical:14},
 playBig:{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center'},
 soundName:{fontSize:17,fontWeight:'600',color:INK},soundUses:{fontSize:15,color:MUTED,marginTop:4},
 pinned:{borderWidth:1,borderColor:'rgba(254,44,85,.35)',borderRadius:3,paddingHorizontal:5,paddingVertical:1},pinnedText:{color:RED,fontSize:14,fontWeight:'600'},
 similar:{fontSize:15,color:MUTED},
 emptyBox:{alignItems:'center',paddingVertical:48,paddingHorizontal:30,gap:6},
 emptyTitle:{fontSize:17,fontWeight:'700',color:INK,textAlign:'center',marginTop:8},emptyText:{fontSize:14,color:MUTED,textAlign:'center',lineHeight:20},
 // friends / inbox
 tabHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12,paddingBottom:10,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:LINE},
 navBar:{height:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:14,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:LINE},
 navTitle:{fontSize:17,fontWeight:'700',color:INK},
 findCard:{flexDirection:'row',alignItems:'center',gap:12,margin:16,padding:14,borderRadius:10,backgroundColor:'#F8F8F8'},
 sectionLabel:{fontSize:14,fontWeight:'600',color:MUTED,paddingHorizontal:16,paddingTop:16,paddingBottom:6},
 personRow:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingVertical:10},
 rowTitle:{fontSize:16,fontWeight:'600',color:INK,flexShrink:1},rowSub:{fontSize:13,color:MUTED,marginTop:2},rowText:{fontSize:15,color:INK,lineHeight:20},
 inboxRow:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingVertical:10},
 inboxIcon:{width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center'},
 inboxThumb:{width:44,height:58,borderRadius:3,backgroundColor:'#ddd'},
 // sound page
 soundHead:{flexDirection:'row',padding:16},
 soundPageTitle:{fontSize:22,fontWeight:'700',color:INK},soundPageArtist:{fontSize:15,color:INK,marginTop:4},
 useBar:{position:'absolute',left:0,right:0,bottom:0,padding:16,paddingBottom:24,backgroundColor:'#fff',flexDirection:'row'},
 // sheets
 sheet:{backgroundColor:'#fff',borderTopLeftRadius:14,borderTopRightRadius:14,paddingHorizontal:16},
 grabber:{alignSelf:'center',width:36,height:4,borderRadius:2,backgroundColor:'#D0D0D3',marginTop:8,marginBottom:10},
 typeTitle:{fontSize:22,fontWeight:'800',color:INK,paddingHorizontal:16,marginTop:14},typeHint:{fontSize:13,lineHeight:18,color:MUTED,paddingHorizontal:16,marginTop:4,marginBottom:14},
 typeRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10},typeIcon:{width:44,height:44,borderRadius:22,backgroundColor:GREY,alignItems:'center',justifyContent:'center'},
 typeName:{fontSize:15,fontWeight:'700',color:INK},typeBlurb:{fontSize:13,color:MUTED,marginTop:1},typeLeads:{fontSize:12,color:RED,marginTop:2,fontWeight:'600'},typeXp:{fontSize:12,fontWeight:'700',color:MUTED},
 sheetTitle:{fontSize:15,fontWeight:'700',color:INK,textAlign:'center',marginBottom:12},
 sheetRow:{flexDirection:'row',alignItems:'center',gap:14,paddingVertical:16,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:LINE},sheetRowText:{fontSize:16,color:INK},
 searchBox:{flexDirection:'row',alignItems:'center',gap:8,backgroundColor:GREY,borderRadius:8,paddingHorizontal:12,height:40},
 searchInput:{flex:1,fontSize:15,color:INK,height:40},
 chipRow:{flexDirection:'row',gap:8,marginVertical:12},chip:{paddingHorizontal:14,height:32,borderRadius:16,backgroundColor:GREY,justifyContent:'center'},chipOn:{backgroundColor:INK},chipText:{fontSize:14,fontWeight:'600',color:INK},
 soundPick:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:8},
 playDot:{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center'},
 soundTitle:{fontSize:16,fontWeight:'600',color:INK},soundMeta:{fontSize:13,color:MUTED,marginTop:2},
 unreleasedTag:{fontSize:12,color:RED,fontWeight:'600',marginTop:3},
 useBtn:{backgroundColor:RED,borderRadius:4,paddingHorizontal:14,height:30,justifyContent:'center'},useText:{color:'#fff',fontWeight:'700',fontSize:14},
 noSongs:{fontSize:15,color:MUTED,textAlign:'center',marginVertical:24},
 comment:{flexDirection:'row',gap:10,paddingVertical:10},commentName:{fontSize:13,color:MUTED,fontWeight:'600'},commentText:{fontSize:15,color:INK,marginTop:2,lineHeight:20},commentMeta:{fontSize:12,color:MUTED,marginTop:4},
 commentInput:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',backgroundColor:GREY,borderRadius:20,paddingHorizontal:16,height:42,marginTop:6},
 // composer
 compTop:{flexDirection:'row',padding:16,gap:12},
 compCaption:{flex:1,minHeight:120,fontSize:16,color:INK,textAlignVertical:'top'},
 compThumb:{width:96,height:128,borderRadius:6},
 coverPick:{width:72,height:128,borderRadius:6,overflow:'hidden',backgroundColor:GREY,borderWidth:2,borderColor:'transparent'},coverPickOn:{borderColor:RED},coverPhoto:{alignItems:'center',justifyContent:'center'},
 coverTag:{position:'absolute',left:0,right:0,bottom:0,backgroundColor:'rgba(0,0,0,.5)',paddingVertical:4,borderBottomLeftRadius:6,borderBottomRightRadius:6},coverTagText:{color:'#fff',fontSize:12,textAlign:'center',fontWeight:'600'},
 chipRow2:{flexDirection:'row',gap:8,paddingHorizontal:16,marginBottom:6},tagChip:{backgroundColor:GREY,borderRadius:4,paddingHorizontal:10,height:30,justifyContent:'center'},tagChipText:{fontSize:14,fontWeight:'600',color:INK},
 compRow:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingVertical:14,borderTopWidth:StyleSheet.hairlineWidth,borderColor:LINE},compRowText:{flex:1,fontSize:16,color:INK},
 unreleasedNote:{fontSize:13,color:RED,paddingHorizontal:16,paddingBottom:10},
 campaign:{flexDirection:'row',alignItems:'center',marginHorizontal:16,marginBottom:8,padding:12,borderRadius:10,borderWidth:1,borderColor:LINE},
 campaignOn:{borderColor:RED,backgroundColor:'rgba(254,44,85,.04)'},
 campaignTitle:{fontSize:16,fontWeight:'700',color:INK,flex:1,marginRight:8},campaignCost:{fontSize:14,fontWeight:'700',color:INK},
 campaignTagline:{fontSize:13,color:MUTED,marginTop:3,lineHeight:18},campaignStat:{fontSize:12,color:MUTED,marginTop:4},
 radio:{width:22,height:22,borderRadius:11,borderWidth:2,borderColor:'#C8C8CC',marginLeft:10,alignItems:'center',justifyContent:'center'},radioDot:{width:11,height:11,borderRadius:6,backgroundColor:RED},
 compFoot:{flexDirection:'row',gap:10,padding:16,borderTopWidth:StyleSheet.hairlineWidth,borderColor:LINE},
 // result / alert
 shade:{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:'rgba(0,0,0,.5)',padding:24},
 resultCard:{width:'100%',maxWidth:380,backgroundColor:'#fff',borderRadius:14,padding:20,alignItems:'center'},
 resultThumb:{width:84,height:112,borderRadius:6,marginBottom:12},
 resultTitle:{fontSize:20,fontWeight:'800',color:INK,textAlign:'center'},resultSub:{fontSize:13,color:MUTED,marginTop:4,textAlign:'center'},
 resultGrid:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:16,marginBottom:10,width:'100%'},
 resultItem:{width:'48%',flexGrow:1,backgroundColor:'#F8F8F8',borderRadius:10,padding:12,alignItems:'center'},resultNumber:{fontSize:22,fontWeight:'800',color:INK,marginTop:4},resultLabel:{fontSize:12,color:MUTED,marginTop:2,textAlign:'center'},
 viral:{fontSize:14,color:RED,fontWeight:'600',textAlign:'center',marginBottom:8},
 alertCard:{width:'86%',maxWidth:320,backgroundColor:'#fff',borderRadius:12,overflow:'hidden'},
 alertTitle:{fontSize:17,fontWeight:'700',color:INK,textAlign:'center'},alertText:{fontSize:15,color:MUTED,textAlign:'center',marginTop:8,lineHeight:20},
 alertRow:{flexDirection:'row',borderTopWidth:StyleSheet.hairlineWidth,borderColor:LINE},alertBtn:{flex:1,height:48,alignItems:'center',justifyContent:'center'},
 alertCancel:{fontSize:16,color:INK},alertOk:{fontSize:16,color:RED,fontWeight:'700'},
 // edit / sign up
 camBadge:{position:'absolute',top:0,left:0,right:0,bottom:0,borderRadius:48,backgroundColor:'rgba(0,0,0,.3)',alignItems:'center',justifyContent:'center'},
 fieldGroup:{fontSize:13,color:MUTED,fontWeight:'600',paddingHorizontal:16,paddingBottom:4},
 field:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,minHeight:52,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:LINE},
 fieldLabel:{width:100,fontSize:16,color:INK},fieldInput:{flex:1,fontSize:16,color:INK,paddingVertical:12},
 signUpTitle:{fontSize:26,fontWeight:'800',color:INK,textAlign:'center',marginTop:16},
 signUpSub:{fontSize:15,color:MUTED,textAlign:'center',marginTop:10,marginBottom:24,lineHeight:21,paddingHorizontal:10},
 photoPicker:{width:104,height:104,borderRadius:52,backgroundColor:GREY,justifyContent:'center',alignItems:'center',marginBottom:24,overflow:'hidden'},
 signUpInput:{alignSelf:'stretch',backgroundColor:GREY,borderRadius:6,paddingHorizontal:14,paddingVertical:13,marginBottom:12,fontSize:16,color:INK},
 terms:{fontSize:12,color:MUTED,textAlign:'center',marginTop:18,lineHeight:17},
});
