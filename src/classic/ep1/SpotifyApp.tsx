import {createContext,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Animated,Image,ImageBackground,Platform,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Feather,FontAwesome,MaterialCommunityIcons} from '@expo/vector-icons';
import {LinearGradient} from 'expo-linear-gradient';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../../CampaignText';
import TextInput from '../../LocalizedTextInput';
import {tapHaptic} from '../../haptics';
import {coverDesign} from '../../music-cover-design.mjs';
import {A,Art,Avatar,IMG,Ionicons,MaterialIcons,pickSeed,pickPhoto,seed,fmt,pkgById,songArt} from './kit';
import type {P} from '../ui';

// Classic's Spotify, laid out like the Spotify iPhone app: a Home / Search / Your Library / Create tab bar, a mini
// player tinted from the playing song's artwork, gradient playlist and album pages and the long artist page.
// You are the artist here, so Create opens your Spotify for Artists dashboard: your listeners, streams, top songs,
// where people listen, chart placements, and your profile (photo, bio and home country).
// Everything shown comes from the save: your songs and albums, the AI artists, and the Spotify charts.

const GREEN='#1ed760',BG='#121212',SUB='#b3b3b3';
type Pg={k:'home'|'search'|'library'|'create'|'artist'|'album'|'chart'|'genre'|'radio'|'thisis'|'liked'|'discography';id?:string};
const TABS=['home','search','library','create'] as const;

// ---------- data helpers ----------
const allReleased=(game:any)=>[...game.packages.released,...game.npcPackages.released];
const songsOf=(game:any)=>allReleased(game).filter((p:any)=>p.type==='Studio Recording');
// You're on your own songs and on the ones you're featured on (strategy/classic-features.js).
const madeBy=(p:any,id:string)=>id==='player'&&p.isPlayerPackage||!!p.collaborators?.some((c:any)=>String(c.id)===id);
const leadOf=(p:any)=>p.isPlayerPackage?'player':String(p.collaborators?.[0]?.id??'');
const lastOf=(a:number[]|undefined)=>a?.length?a[a.length-1]||0:0;
const spotifyOf=(w:any)=>w?.spotify?(w.spotify.premium||0)+(w.spotify.free||0):0;
// All-time Spotify plays of a release, from the sales engine (older saves fall back to their sales).
function plays(game:any,id:string){const p=pkgById(game,id);if(!p)return 0;const t=spotifyOf(p.sales?.totals?.streams);return Math.round(t||(p.weeklySales||[]).reduce((s:number,x:number)=>s+x,0));}
const weekPlays=(p:any)=>spotifyOf(p.sales?.weeks?.at(-1)?.streams)||lastOf(p.weeklySales);
const artOf=(game:any,id:string,name='')=>{const p=pkgById(game,id);return p?songArt(p):{id,name,kind:'track' as const};};
const artistsOf=(game:any,p:any)=>[...(p.isPlayerPackage?[game.player.name]:[]),...(p.collaborators||[]).filter((c:any)=>c.role==='Artiste').map((c:any)=>c.name)].join(', ');
const nameOf=(game:any,id:string)=>id==='player'?game.player.name:(game.npcs.find((n:any)=>String(n.id)===id)?.name||'Artist');
const avatarOf=(game:any,id:string)=>id==='player'?game.player.avatarUri||null:null;
const heroOf=(game:any,id:string)=>id==='player'?(game.x?.cover?{uri:game.x.cover}:IMG.aesthetics[0]):pickSeed(`banner${id}`,IMG.aesthetics);
const kindLabel=(p:any)=>p?.type==='Album'?'Album':'Single';
// AI releases carry only the week they came out, so their date is counted back from today's.
let today={date:'',week:0};
const weekOf=(p:any)=>p?.releaseWeek??(today.week-(p?.weeksOut||0));
const dateOf=(p:any)=>p?.releaseDate||(today.date&&p?new Date(new Date(today.date).getTime()-(today.week-weekOf(p))*7*86400000).toISOString():'');
const yearOf=(p:any)=>{const d=dateOf(p);return d?new Date(d).getFullYear():'';};
const longDate=(iso?:string)=>iso?new Date(iso).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
const commas=(n:number)=>Math.round(n||0).toLocaleString('en-US');
const explicit=(game:any,id:string)=>{const g=pkgById(game,id)?.genre;return seed(`explicit${id}`)<(g==='Rap'?.75:g==='R&B'||g==='Afrobeats'||g==='Latin'?.35:.12);};
const minutes=(n:number)=>{const m=Math.round(n*3.4);return m>=60?`${Math.floor(m/60)}h ${m%60}m`:`${m}min`;};
const tracksOf=(game:any,p:any)=>{
 if(!p)return [];
 if(p.type!=='Album')return [p];
 const kids=(p.childPackageIds||[]).map((id:string)=>pkgById(game,id)).filter(Boolean);
 if(kids.length)return kids;
 // AI albums keep no song list: show the artist's songs released up to the album.
 const lead=leadOf(p);return songsOf(game).filter((s:any)=>madeBy(s,lead)&&weekOf(s)<=weekOf(p)).slice(-12);
};
const releasesOf=(game:any,id:string)=>allReleased(game).filter((p:any)=>(p.type==='Album'||p.type==='Studio Recording')&&leadOf(p)===id).sort((a:any,b:any)=>weekOf(b)-weekOf(a));

// Colours. Generated covers carry a two-colour palette; photo covers get a steady hue from their id.
function hslOf(hex:string){const n=parseInt(hex.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;
 if(!d)return {h:0,s:0,l};const s=d/(1-Math.abs(2*l-1));const h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return {h:h*60,s,l};}
function hueOf(game:any,id:string){
 const p=pkgById(game,id);
 if(!p||p.cover)return {h:Math.floor(seed(`hue${id}`)*360),s:.5};
 const cols=coverDesign(songArt(p)).colors.map(hslOf).sort((a:any,b:any)=>b.s*(1-Math.abs(2*b.l-1))-a.s*(1-Math.abs(2*a.l-1)));
 return {h:Math.round(cols[0].h),s:Math.max(.3,Math.min(.65,cols[0].s))};
}
const tone=(t:{h:number;s:number},l:number,s=t.s)=>`hsl(${t.h}, ${Math.round(s*100)}%, ${Math.round(l*100)}%)`;
const artistHue=(id:string)=>({h:Math.floor(seed(`artist${id}`)*360),s:.45});

// ---------- the app shell ----------
type Ctx={game:any;act:P['act'];push:(p:Pg)=>void;pop:()=>void;play:(id:string)=>void;now:string|null;playing:boolean;videos:Set<string>;like:(id:string)=>void;liked:(id:string)=>boolean};
const SpCtx=createContext<Ctx>(null as any);
const useSp=()=>useContext(SpCtx);

function defaultSong(game:any){
 const mine=game.packages.released.filter((p:any)=>p.type==='Studio Recording').sort((a:any,b:any)=>weekOf(b)-weekOf(a))[0];
 return mine?.id||A.globalChart(game)[0]?.id||null;
}
function Spotify({game,act,back,start}:P&{start:Pg}){
 const [stack,setStack]=useState<Pg[]>([start]);
 const [now,setNow]=useState<string|null>(()=>defaultSong(game)),[playing,setPlaying]=useState(false);
 today={date:game.date,week:game.week};
 const page=stack[stack.length-1],tab=(TABS as readonly string[]).includes(stack[0].k)?stack[0].k:'home';
 const videos=useMemo(()=>new Set(allReleased(game).filter((p:any)=>p.type==='Video Shoots').map((p:any)=>p.name)),[game]);
 const likes:string[]=game.player.spotifyLikes||[];
 const ctx:Ctx={game,act,now,playing,videos,
  push:p=>setStack(s=>[...s,p]),
  pop:()=>{if(stack.length>1)setStack(s=>s.slice(0,-1));else back();},
  play:id=>{tapHaptic('selection');if(id===now)setPlaying(v=>!v);else{setNow(id);setPlaying(true);}},
  liked:id=>likes.includes(id),
  like:id=>{tapHaptic('selection');act(g=>{const l=g.player.spotifyLikes||(g.player.spotifyLikes=[]);const i=l.indexOf(id);if(i>=0)l.splice(i,1);else l.unshift(id);});},
 };
 const screen=(()=>{switch(page.k){
  case 'home':return <Home/>;
  case 'search':return <Search/>;
  case 'library':return <Library/>;
  case 'create':return <ForArtists/>;
  case 'artist':return <Artist id={page.id!}/>;
  case 'album':return <Album id={page.id!}/>;
  case 'discography':return <Discography id={page.id!}/>;
  default:return <Playlist pg={page}/>;
 }})();
 return <SpCtx.Provider value={ctx}>
  <View style={{flex:1,backgroundColor:BG}}>
   <View key={stack.length+page.k+(page.id||'')} style={{flex:1}}>{screen}</View>
   <View pointerEvents="box-none" style={st.dock}>
    {now?<MiniPlayer id={now} playing={playing} onToggle={()=>setPlaying(v=>!v)}/>:null}
    <TabBar tab={tab} onTab={t=>{tapHaptic('selection');setStack([{k:t}]);}}/>
   </View>
  </View>
 </SpCtx.Provider>;
}

function TabBar({tab,onTab}:{tab:string;onTab:(t:Pg['k'])=>void}){
 const insets=useSafeAreaInsets();
 const items=[{k:'home',label:'Home',on:'home',off:'home-outline'},{k:'search',label:'Search',on:'search',off:'search-outline'},{k:'library',label:'Your Library',on:'library',off:'library-outline'},{k:'create',label:'Create',on:'add',off:'add'}] as const;
 return <LinearGradient colors={['rgba(0,0,0,0)','rgba(0,0,0,.88)','#000']} locations={[0,.35,1]} style={[st.tabBar,{paddingBottom:Math.max(10,insets.bottom)}]}>
  {items.map(i=>{const on=tab===i.k;return <Pressable key={i.k} accessibilityRole="tab" accessibilityState={{selected:on}} accessibilityLabel={i.label} onPress={()=>onTab(i.k)} style={st.tabItem}>
   <Ionicons name={(on?i.on:i.off) as any} size={i.k==='create'?28:26} style={{height:28}} color={on?'#fff':SUB}/>
   <Text style={[st.tabLabel,{color:on?'#fff':SUB}]}>{i.label}</Text>
  </Pressable>;})}
 </LinearGradient>;
}

// The bar above the tabs: artwork, title, artist, a device button, add and play, and a progress line.
function MiniPlayer({id,playing,onToggle}:{id:string;playing:boolean;onToggle:()=>void}){
 const {game,like,liked,push}=useSp(),p=pkgById(game,id);
 const [t,setT]=useState(()=>seed(`start${id}`)*.4);
 useEffect(()=>{if(!playing)return;const h=setInterval(()=>setT(v=>v>=1?0:v+1/200),1000);return ()=>clearInterval(h);},[playing]);
 useEffect(()=>{setT(0);},[id]);
 if(!p)return null;
 const hue=hueOf(game,id),on=liked(id);
 return <View style={[st.mini,{backgroundColor:tone(hue,.27,Math.min(.45,hue.s))}]}>
  <Pressable accessibilityRole="button" accessibilityLabel={`Now playing ${p.name}. Open`} onPress={()=>{tapHaptic();push({k:'album',id});}} style={{flex:1,flexDirection:'row',alignItems:'center',marginRight:6}}>
   <Art item={songArt(p)} width={40} radius={4}/>
   <View style={{flex:1,marginLeft:10}}>
    <Text translate={false} numberOfLines={1} style={st.miniTitle}>{p.name}</Text>
    <Text translate={false} numberOfLines={1} style={st.miniArtist}>{artistsOf(game,p)}</Text>
   </View>
  </Pressable>
  <MaterialCommunityIcons name="cellphone-sound" size={24} color="#fff" style={{marginHorizontal:8}}/>
  <Pressable accessibilityRole="button" accessibilityLabel={on?'Remove from Liked Songs':'Add to Liked Songs'} hitSlop={8} onPress={()=>like(id)} style={{marginHorizontal:8}}>
   {on?<View style={st.check}><Ionicons name="checkmark" size={16} color="#000"/></View>:<Feather name="plus-circle" size={25} color="#fff"/>}
  </Pressable>
  <Pressable accessibilityRole="button" accessibilityLabel={playing?'Pause':'Play'} hitSlop={8} onPress={onToggle} style={{marginLeft:8,marginRight:4,width:28,alignItems:'center'}}>
   <Ionicons name={playing?'pause':'play'} size={28} color="#fff"/>
  </Pressable>
  <View pointerEvents="none" style={st.miniTrack}><View style={[st.miniFill,{width:`${Math.round(t*100)}%`}]}/></View>
 </View>;
}

// ---------- shared pieces ----------
function Tap({onPress,children,style,label}:{onPress?:()=>void;children:ReactNode;style?:any;label?:string}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={!onPress} onPress={()=>{tapHaptic();onPress?.();}} style={({pressed})=>[style,pressed&&{opacity:.65}]}>{children}</Pressable>;
}
const Explicit=()=><View style={st.e}><Text translate={false} style={st.eText}>E</Text></View>;
const VideoTag=()=><><Feather name="play-circle" size={13} color={SUB} style={{marginRight:3}}/><Text style={st.rowSub}>Video • </Text></>;
const Logo=({size=22}:{size?:number})=><FontAwesome name="spotify" size={size} color={GREEN}/>;
function BigPlay({size=56,id,list}:{size?:number;id?:string;list?:any[]}){
 const {play,now,playing}=useSp(),target=id||list?.[0]?.id,inList=!!now&&(now===id||list?.some((r:any)=>r.id===now)),on=inList&&playing;
 return <Pressable accessibilityRole="button" accessibilityLabel={on?'Pause':'Play'} disabled={!target} onPress={()=>play(inList?now!:target)} style={({pressed})=>[st.bigPlay,{width:size,height:size,borderRadius:size/2,transform:[{scale:pressed?.94:1}],opacity:target?1:.5}]}>
  <Ionicons name={on?'pause':'play'} size={size*.46} color="#000" style={{marginLeft:on?0:3}}/>
 </Pressable>;
}
function Thumb({id}:{id?:string}){const {game}=useSp();if(!id)return null;return <View style={st.thumb}><View style={st.thumbBack}/><Art item={artOf(game,id)} width={30} height={42} radius={3}/></View>;}
function SectionTitle({title,onAll}:{title:string;onAll?:()=>void}){
 return <View style={st.sectionHead}><Text translate={false} style={st.sectionTitle} numberOfLines={1}>{title}</Text>{onAll?<Tap onPress={onAll}><Text style={st.showAll}>Show all</Text></Tap>:null}</View>;
}
function Rail({children}:{children:ReactNode}){return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:16,gap:16}}>{children}</ScrollView>;}
function Pill({label,onPress,style}:{label:string;onPress?:()=>void;style?:any}){return <Tap onPress={onPress} style={[st.pill,style]}><Text style={st.pillText}>{label}</Text></Tap>;}

// A song row: optional rank and artwork, title (green while playing), explicit and video tags, artists or plays.
function TrackRow({r,rank,art=true,sub}:{r:{id:string;name:string;artists?:string;isPlayer?:boolean};rank?:number;art?:boolean;sub?:string}){
 const {game,play,now,playing,videos}=useSp(),p=pkgById(game,r.id),on=now===r.id;
 return <Pressable accessibilityRole="button" accessibilityLabel={`Play ${r.name}`} onPress={()=>play(r.id)} style={({pressed})=>[st.row,pressed&&{backgroundColor:'#1a1a1a'}]}>
  {rank!=null?<Text style={[st.rank,on&&{color:GREEN}]}>{rank}</Text>:null}
  {art?<Art item={artOf(game,r.id,r.name)} width={48} radius={2} style={{marginRight:12}}/>:null}
  <View style={{flex:1,marginRight:8}}>
   <View style={{flexDirection:'row',alignItems:'center'}}>
    {on&&playing?<MaterialCommunityIcons name="equalizer" size={16} color={GREEN} style={{marginRight:4}}/>:null}
    <Text translate={false} numberOfLines={1} style={[st.rowTitle,on&&{color:GREEN},r.isPlayer&&!on&&{color:'#fff'}]}>{r.name}</Text>
   </View>
   <View style={{flexDirection:'row',alignItems:'center',marginTop:3}}>
    {explicit(game,r.id)?<Explicit/>:null}
    {p&&videos.has(p.name)?<VideoTag/>:null}
    <Text translate={false} numberOfLines={1} style={[st.rowSub,{flexShrink:1}]}>{sub??r.artists??''}</Text>
   </View>
  </View>
  <Feather name="more-horizontal" size={20} color={SUB} style={{padding:6}}/>
 </Pressable>;
}

// A page that scrolls under a title bar which fades in once the hero has gone.
function Screen({title,tint,children,fade=260}:{title:string;tint:string;children:ReactNode;fade?:number}){
 const {pop}=useSp(),y=useRef(new Animated.Value(0)).current;
 const op=y.interpolate({inputRange:[fade-90,fade-30],outputRange:[0,1],extrapolate:'clamp'});
 return <View style={{flex:1}}>
  <Animated.ScrollView onScroll={Animated.event([{nativeEvent:{contentOffset:{y}}}],{useNativeDriver:Platform.OS!=='web'})} scrollEventThrottle={16} contentContainerStyle={{paddingBottom:180}} keyboardShouldPersistTaps="handled">{children}</Animated.ScrollView>
  <Animated.View pointerEvents="none" style={[st.topBar,{opacity:op}]}><LinearGradient colors={[tint,'#121212']} start={{x:0,y:0}} end={{x:0,y:2.4}} style={StyleSheet.absoluteFill}/><Text translate={false} numberOfLines={1} style={st.topTitle}>{title}</Text></Animated.View>
  <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={()=>{tapHaptic();pop();}} hitSlop={10} style={st.backBtn}><Ionicons name="chevron-back" size={24} color="#fff" style={{marginLeft:-2}}/></Pressable>
 </View>;
}

// ---------- tab pages ----------
function RootHeader({title,right}:{title?:string;right?:ReactNode}){
 const {game,pop,push}=useSp();
 return <View style={st.rootHead}>
  <Pressable accessibilityRole="button" accessibilityLabel="Close Spotify" hitSlop={8} onPress={()=>{tapHaptic();pop();}} style={{marginRight:6}}><Ionicons name="chevron-back" size={26} color="#fff"/></Pressable>
  <Pressable accessibilityRole="button" accessibilityLabel="Your artist page" onPress={()=>push({k:'artist',id:'player'})}><Avatar name={game.player.name} uri={game.player.avatarUri} size={34}/></Pressable>
  {title?<Text style={st.rootTitle}>{title}</Text>:null}
  <View style={{flex:1}}/>{right}
 </View>;
}

function Home(){
 const {game,push}=useSp(),[chip,setChip]=useState('All');
 const me=game.player.name,radio=A.radioArtists(game).slice(0,8),top=A.topArtists(game).slice(0,12),mine=releasesOf(game,'player');
 const home=A.COUNTRIES.find((c:any)=>c.name===game.player.country);
 const hits=A.globalChart(game).slice(0,10);
 const tiles:{key:string;label:string;left:ReactNode;go:Pg}[]=[
  {key:'liked',label:'Liked Songs',left:<LikedArt size={56}/>,go:{k:'liked'}},
  {key:'me',label:me,left:<Avatar name={me} uri={game.player.avatarUri} size={56} square/>,go:{k:'artist',id:'player'}},
  {key:'global',label:'Top 100: Global',left:<ChartArt code="global" size={56}/>,go:{k:'chart',id:'global'}},
  ...(home?[{key:'home',label:`Top 100: ${home.name}`,left:<ChartArt code={home.code} size={56}/>,go:{k:'chart',id:home.code} as Pg}]:[]),
  ...mine.slice(0,1).map((p:any)=>({key:p.id,label:p.name,left:<Art item={songArt(p)} width={56}/>,go:{k:'album',id:p.id} as Pg})),
  ...radio.map((n:any)=>({key:`r${n.id}`,label:`${n.name} Radio`,left:<RadioArt id={String(n.id)} size={56}/>,go:{k:'radio',id:String(n.id)} as Pg})),
 ].slice(0,8);
 const genres=A.SPOTIFY_GENRES as string[];
 return <ScrollView contentContainerStyle={{paddingBottom:180}}>
  <View style={[st.rootHead,{paddingBottom:6}]}>
   <RootHeaderInline/>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingRight:16}}>
    {['All','Music','Podcasts','Charts'].map(c=><Pressable key={c} accessibilityRole="tab" accessibilityState={{selected:chip===c}} onPress={()=>{tapHaptic('selection');setChip(c);}} style={[st.chip,chip===c&&{backgroundColor:GREEN}]}><Text style={[st.chipText,chip===c&&{color:'#000'}]}>{c}</Text></Pressable>)}
   </ScrollView>
  </View>
  <View style={st.tileGrid}>
   {tiles.map(t=><Tap key={t.key} label={t.label} onPress={()=>push(t.go)} style={st.tile}>{t.left}<Text translate={false} numberOfLines={2} style={st.tileText}>{t.label}</Text></Tap>)}
  </View>
  {chip==='Podcasts'?<Text style={[st.rowSub,{textAlign:'center',padding:40}]}>No podcasts yet. Your music is the show.</Text>:<>
   {chip!=='Charts'&&mine.length?<><SectionTitle title="Your releases"/><Rail>{mine.slice(0,10).map((p:any)=><Card key={p.id} title={p.name} sub={`${kindLabel(p)} • ${yearOf(p)}`} onPress={()=>push({k:'album',id:p.id})}><Art item={songArt(p)} width={150}/></Card>)}</Rail></>:null}
   {chip!=='Charts'?<><SectionTitle title={`Made For ${me}`}/><Rail>{genres.map(g=><Card key={g} title={`${g} Mix`} sub={A.playlistPreview(game,g).slice(0,4).join(', ')||`The best of ${g}`} onPress={()=>push({k:'genre',id:g})}><MixArt label={g} size={150}/></Card>)}</Rail></>:null}
   <SectionTitle title="Top Charts"/>
   <Rail>{[{code:'global',name:'Global'},...A.COUNTRIES].map((c:any)=><Card key={c.code} title={`Top 100: ${c.name}`} sub="Your weekly update of the most played tracks" onPress={()=>push({k:'chart',id:c.code})}><ChartArt code={c.code} size={150} label={c.name}/></Card>)}</Rail>
   {chip!=='Charts'?<><SectionTitle title="Recommended Radio"/><Rail>{radio.map((n:any)=><Card key={n.id} title={`${n.name} Radio`} sub={`With ${A.artistRadio(game,n.id).slice(0,3).map((r:any)=>r.artists.split(', ')[0]).filter((x:string,i:number,a:string[])=>a.indexOf(x)===i).join(', ')}`} onPress={()=>push({k:'radio',id:String(n.id)})}><RadioArt id={String(n.id)} size={150} label/></Card>)}</Rail></>:null}
   <SectionTitle title="Popular right now"/>
   <Rail>{hits.map((r:any)=><Card key={r.id} title={r.name} sub={r.artists} onPress={()=>push({k:'album',id:r.id})}><Art item={artOf(game,r.id,r.name)} width={150}/></Card>)}</Rail>
   {chip!=='Charts'?<><SectionTitle title="Popular artists"/><Rail>{top.map((a:any)=><Tap key={String(a.id)} label={a.name} onPress={()=>push({k:'artist',id:String(a.id)})} style={{width:130,alignItems:'center'}}><Avatar name={a.name} uri={a.isPlayer?game.player.avatarUri:null} size={130}/><Text translate={false} numberOfLines={1} style={[st.cardTitle,{textAlign:'center'}]}>{a.name}</Text><Text style={[st.cardSub,{textAlign:'center'}]}>Artist</Text></Tap>)}</Rail></>:null}
  </>}
 </ScrollView>;
}
// Home puts the profile picture beside its chips, as Spotify does.
function RootHeaderInline(){const {game,pop,push}=useSp();return <>
 <Pressable accessibilityRole="button" accessibilityLabel="Close Spotify" hitSlop={8} onPress={()=>{tapHaptic();pop();}} style={{marginRight:6}}><Ionicons name="chevron-back" size={26} color="#fff"/></Pressable>
 <Pressable accessibilityRole="button" accessibilityLabel="Your artist page" onPress={()=>push({k:'artist',id:'player'})} style={{marginRight:10}}><Avatar name={game.player.name} uri={game.player.avatarUri} size={34}/></Pressable>
</>;}
function Card({title,sub,onPress,children}:{title:string;sub?:string;onPress:()=>void;children:ReactNode}){
 return <Tap label={title} onPress={onPress} style={{width:150}}>{children}<Text translate={false} numberOfLines={1} style={st.cardTitle}>{title}</Text>{sub?<Text translate={false} numberOfLines={2} style={st.cardSub}>{sub}</Text>:null}</Tap>;
}

// Cover art for Spotify-made playlists, drawn from the artists in them.
function LikedArt({size}:{size:number}){return <LinearGradient colors={['#4a1fe0','#8d8bd6']} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}><Ionicons name="heart" size={size*.42} color="#fff"/></LinearGradient>;}
function ChartArt({code,size,label}:{code:string;size:number;label?:string}){
 const hue={h:Math.floor(seed(`chart${code}`)*360),s:.6};
 return <LinearGradient colors={[tone(hue,.55),tone(hue,.3)]} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:size,height:size,padding:size*.08,justifyContent:'space-between'}}>
  <Logo size={size*.13}/>
  <View><Text style={{color:'#fff',fontWeight:'900',fontSize:size*.2,letterSpacing:-.5}}>Top 100</Text>{label&&size>80?<Text translate={false} numberOfLines={1} style={{color:'#fff',fontWeight:'700',fontSize:size*.1}}>{label}</Text>:null}</View>
 </LinearGradient>;
}
function MixArt({label,size}:{label:string;size:number}){
 const hue={h:Math.floor(seed(`mix${label}`)*360),s:.55};
 return <View style={{width:size,height:size,backgroundColor:tone(hue,.5),padding:size*.08,justifyContent:'space-between'}}>
  <Logo size={size*.13}/>
  <Image source={pickSeed(`mixphoto${label}`,IMG.playlists)} style={{position:'absolute',right:0,bottom:0,width:size*.62,height:size*.62,opacity:.85}}/>
  <View style={{backgroundColor:'rgba(0,0,0,.45)',alignSelf:'flex-start',paddingHorizontal:6,paddingVertical:2}}><Text translate={false} style={{color:'#fff',fontWeight:'900',fontSize:size*.13}}>{label} Mix</Text></View>
 </View>;
}
function RadioArt({id,size,label}:{id:string;size:number;label?:boolean}){
 const {game}=useSp(),hue=artistHue(id),rows=A.artistRadio(game,Number(id)) as any[];
 const others=[...new Set(rows.map(r=>r.artists.split(', ')[0]).filter((n:string)=>n&&n!==nameOf(game,id)))].slice(0,2) as string[];
 const big=size*.5,small=size*.36;
 return <View style={{width:size,height:size,backgroundColor:tone(hue,.72,.55),overflow:'hidden'}}>
  {size>80?<View style={{flexDirection:'row',justifyContent:'space-between',padding:size*.06}}><Logo size={size*.1}/><Text style={{color:'#111',fontWeight:'900',fontSize:size*.07,letterSpacing:1.5}}>RADIO</Text></View>:null}
  <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',marginTop:size>80?0:size*.18}}>
   {others[0]?<Avatar name={others[0]} size={small} style={{marginRight:-small*.3}}/>:null}
   <Avatar name={nameOf(game,id)} uri={avatarOf(game,id)} size={big} style={{zIndex:2,borderWidth:2,borderColor:tone(hue,.72,.55)}}/>
   {others[1]?<Avatar name={others[1]} size={small} style={{marginLeft:-small*.3}}/>:null}
  </View>
  {label?<Text translate={false} numberOfLines={1} style={{color:'#111',fontWeight:'900',fontSize:size*.13,marginHorizontal:size*.06,marginTop:size*.04,letterSpacing:-.5}}>{nameOf(game,id)}</Text>:null}
 </View>;
}

function Search(){
 const {game,push}=useSp(),[q,setQ]=useState('');
 const query=q.trim().toLowerCase();
 const artists=query?A.topArtists(game).filter((a:any)=>a.name.toLowerCase().includes(query)).slice(0,6):[];
 const songs=query?songsOf(game).filter((p:any)=>p.name.toLowerCase().includes(query)||artistsOf(game,p).toLowerCase().includes(query)).sort((a:any,b:any)=>plays(game,b.id)-plays(game,a.id)).slice(0,20):[];
 const tiles=[{label:'Charts',go:{k:'chart',id:'global'} as Pg},...(A.SPOTIFY_GENRES as string[]).map(g=>({label:g,go:{k:'genre',id:g} as Pg})),...A.COUNTRIES.map((c:any)=>({label:`${c.flag} ${c.name}`,go:{k:'chart',id:c.code} as Pg}))];
 return <ScrollView contentContainerStyle={{paddingBottom:180}} keyboardShouldPersistTaps="handled" stickyHeaderIndices={[1]}>
  <RootHeader title="Search" right={<Feather name="camera" size={24} color="#fff"/>}/>
  <View style={{backgroundColor:BG,paddingHorizontal:16,paddingBottom:12}}>
   <View style={st.searchBox}><Feather name="search" size={22} color="#121212"/><TextInput accessibilityLabel="Search" value={q} onChangeText={setQ} placeholder="What do you want to listen to?" placeholderTextColor="#535353" style={st.searchInput} autoCorrect={false}/>{q?<Pressable accessibilityLabel="Clear" onPress={()=>setQ('')}><Ionicons name="close" size={22} color="#121212"/></Pressable>:null}</View>
  </View>
  {query?<View>
   {artists.map((a:any)=><Tap key={String(a.id)} label={a.name} onPress={()=>push({k:'artist',id:String(a.id)})} style={st.row}><Avatar name={a.name} uri={a.isPlayer?game.player.avatarUri:null} size={48} style={{marginRight:12}}/><View style={{flex:1}}><Text translate={false} style={st.rowTitle}>{a.name}</Text><Text style={st.rowSub}>Artist</Text></View></Tap>)}
   {songs.map((p:any)=><TrackRow key={p.id} r={{id:p.id,name:p.name,artists:`Song • ${artistsOf(game,p)}`}}/>)}
   {!artists.length&&!songs.length?<Text style={[st.rowSub,{textAlign:'center',padding:40}]}>No results found for “{q}”</Text>:null}
  </View>:<View style={{paddingHorizontal:16}}>
   <Text style={[st.sectionTitle,{fontSize:17,marginBottom:12}]}>Browse all</Text>
   <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:12}}>
    {tiles.map(t=>{const hue={h:Math.floor(seed(`tile${t.label}`)*360),s:.6};return <Tap key={t.label} label={t.label} onPress={()=>push(t.go)} style={[st.browse,{backgroundColor:tone(hue,.42)}]}>
     <Text translate={false} style={st.browseText}>{t.label}</Text>
     <Image source={pickSeed(`browse${t.label}`,IMG.playlists)} style={st.browseArt}/>
    </Tap>;})}
   </View>
  </View>}
 </ScrollView>;
}

function Library(){
 const {game,push}=useSp(),[filter,setFilter]=useState<'all'|'Playlists'|'Artists'|'Albums'>('all');
 const mine=releasesOf(game,'player'),follows:string[]=(game.player.spotifyFollowing||[]).map(String),likes=(game.player.spotifyLikes||[]).length;
 const rows:{key:string;kind:string;title:string;sub:string;left:ReactNode;go:Pg}[]=[
  {key:'liked',kind:'Playlists',title:'Liked Songs',sub:`Playlist • ${likes} song${likes===1?'':'s'}`,left:<LikedArt size={64}/>,go:{k:'liked'}},
  {key:'me',kind:'Artists',title:game.player.name,sub:'Artist • You',left:<Avatar name={game.player.name} uri={game.player.avatarUri} size={64}/>,go:{k:'artist',id:'player'}},
  {key:'thisis',kind:'Playlists',title:`This Is ${game.player.name}`,sub:'Playlist • Spotify',left:<ThisIsArt id="player" size={64}/>,go:{k:'thisis',id:'player'}},
  ...mine.map((p:any)=>({key:p.id,kind:'Albums',title:p.name,sub:`${kindLabel(p)} • ${game.player.name}`,left:<Art item={songArt(p)} width={64}/>,go:{k:'album',id:p.id} as Pg})),
  ...follows.map(id=>({key:`f${id}`,kind:'Artists',title:nameOf(game,id),sub:'Artist',left:<Avatar name={nameOf(game,id)} size={64}/>,go:{k:'artist',id} as Pg})),
 ];
 const shown=filter==='all'?rows:rows.filter(r=>r.kind===filter);
 return <ScrollView contentContainerStyle={{paddingBottom:180}}>
  <RootHeader title="Your Library" right={<View style={{flexDirection:'row',gap:20}}><Feather name="search" size={24} color="#fff"/><Feather name="plus" size={26} color="#fff"/></View>}/>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingHorizontal:16,paddingBottom:14}}>
   {filter!=='all'?<Pressable accessibilityLabel="Clear filter" onPress={()=>setFilter('all')} style={[st.chip,{paddingHorizontal:10}]}><Ionicons name="close" size={16} color="#fff"/></Pressable>:null}
   {(['Playlists','Artists','Albums'] as const).map(c=><Pressable key={c} accessibilityRole="tab" accessibilityState={{selected:filter===c}} onPress={()=>{tapHaptic('selection');setFilter(filter===c?'all':c);}} style={[st.chip,filter===c&&{backgroundColor:GREEN}]}><Text style={[st.chipText,filter===c&&{color:'#000'}]}>{c}</Text></Pressable>)}
  </ScrollView>
  <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:16,marginBottom:6}}><MaterialCommunityIcons name="swap-vertical" size={16} color="#fff"/><Text style={{color:'#fff',fontSize:13,marginLeft:6,flex:1}}>Recents</Text><Feather name="grid" size={16} color="#fff"/></View>
  {shown.map(r=><Tap key={r.key} label={r.title} onPress={()=>push(r.go)} style={[st.row,{paddingVertical:7}]}>
   <View style={{marginRight:12}}>{r.left}</View>
   <View style={{flex:1}}><Text translate={false} numberOfLines={1} style={st.rowTitle}>{r.title}</Text><View style={{flexDirection:'row',alignItems:'center',marginTop:3}}>{r.key==='liked'?<MaterialCommunityIcons name="pin" size={13} color={GREEN} style={{marginRight:4,transform:[{rotate:'45deg'}]}}/>:null}<Text translate={false} numberOfLines={1} style={st.rowSub}>{r.sub}</Text></View></View>
  </Tap>)}
  {!mine.length&&filter==='Albums'?<Text style={[st.rowSub,{textAlign:'center',padding:30}]}>Release a song and it lands here.</Text>:null}
 </ScrollView>;
}

// ---------- Create: Spotify for Artists ----------
function ForArtists(){
 const {game,act,push}=useSp(),{width}=useWindowDimensions();
 const profile=A.artistProfile(game,'player'),S=game.sales;
 const lastWeek=spotifyOf(S?.weekly?.at(-1)?.streams),prevWeek=spotifyOf(S?.weekly?.at(-2)?.streams);
 const share=S?.listeners?.monthly?(S.listeners.byPlatform?.spotify||0)/S.listeners.monthly:1;
 const history=(S?.listeners?.history||[]).slice(-12).map((h:any)=>Math.round(h.monthly*share));
 const peak=Math.max(1,...history);
 const mine=songsOf(game).filter((p:any)=>p.isPlayerPackage).sort((a:any,b:any)=>weekPlays(b)-weekPlays(a)).slice(0,5);
 const cities=(S?.listeners?.byCity||[]).slice(0,5),cityTop=Math.max(1,...cities.map((c:any)=>c.listeners));
 const placements=[{code:'global',name:'Global'},...A.COUNTRIES].map((c:any)=>{const rows=c.code==='global'?A.globalChart(game):A.countryChart(game,c.code,'spotify');const i=rows.findIndex((r:any)=>r.isPlayer);return i<0?null:{...c,pos:i+1,song:rows[i].name};}).filter(Boolean).slice(0,6) as any[];
 const [bio,setBio]=useState(game.player.spotifyBio||''),dirty=bio!==(game.player.spotifyBio||'');
 const change=prevWeek?Math.round((lastWeek-prevWeek)/prevWeek*100):null;
 const stat=(label:string,value:string,note?:string,good?:boolean)=><View style={[st.statCard,{width:(Math.min(width,760)-44)/2}]}><Text style={st.statLabel}>{label}</Text><Text style={st.statValue}>{value}</Text>{note?<Text style={[st.statNote,good!=null&&{color:good?GREEN:'#f15e6c'}]}>{note}</Text>:null}</View>;
 return <ScrollView contentContainerStyle={{paddingBottom:180}} keyboardShouldPersistTaps="handled">
  <RootHeader right={<Tap label="View your artist page" onPress={()=>push({k:'artist',id:'player'})}><Text style={st.showAll}>View profile</Text></Tap>}/>
  <View style={{paddingHorizontal:16,paddingBottom:8}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Logo size={28}/><Text style={{color:'#fff',fontSize:26,fontWeight:'800',letterSpacing:-.5}}>Spotify for Artists</Text></View>
   <Text translate={false} style={[st.rowSub,{marginTop:4}]}>{profile?.name} • {profile?.genre||'Pop'} • #{profile?.rank||'—'} in the world</Text>
  </View>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:12,paddingHorizontal:16,marginTop:8}}>
   {stat('Monthly listeners',commas(profile?.listeners||0),'Last 28 days')}
   {stat('Streams',commas(lastWeek),change==null?'Last 7 days':`${change>=0?'+':''}${change}% on last week`,change==null?undefined:change>=0)}
   {stat('Followers',commas(S?.coreFans??profile?.fans??0),'Your core fans')}
   {stat('World rank',profile?.rank?`#${profile.rank}`:'—','Top Artists on Spotify')}
  </View>
  <SectionTitle title="Listeners"/>
  <View style={st.panel}>
   {history.length?<View style={{flexDirection:'row',alignItems:'flex-end',height:110,gap:4}}>{history.map((v:number,i:number)=><View key={i} style={{flex:1,height:Math.max(3,v/peak*110),borderRadius:3,backgroundColor:i===history.length-1?GREEN:'#2f6f47'}}/>)}</View>:<Text style={st.rowSub}>Your listener chart starts after your first week on Spotify.</Text>}
   {history.length?<Text style={[st.statNote,{marginTop:8}]}>Monthly listeners over the last {history.length} week{history.length===1?'':'s'}</Text>:null}
  </View>
  <SectionTitle title="Top songs • last 7 days"/>
  {mine.length?mine.map((p:any,i:number)=><TrackRow key={p.id} rank={i+1} r={{id:p.id,name:p.name,isPlayer:true}} sub={`${commas(weekPlays(p))} streams • ${commas(plays(game,p.id))} all time`}/>):<Text style={[st.rowSub,{paddingHorizontal:16}]}>Release a song to see its streams here.</Text>}
  {placements.length?<><SectionTitle title="Chart placements"/>{placements.map(c=><Tap key={c.code} label={`Top 100 ${c.name}`} onPress={()=>push({k:'chart',id:c.code})} style={st.row}><ChartArt code={c.code} size={48}/><View style={{flex:1,marginLeft:12}}><Text style={st.rowTitle}>Top 100: {c.name}</Text><Text translate={false} numberOfLines={1} style={st.rowSub}>#{c.pos} • {c.song}</Text></View><Ionicons name="chevron-forward" size={18} color={SUB}/></Tap>)}</>:null}
  {cities.length?<><SectionTitle title="Where people listen"/><View style={st.panel}>{cities.map((c:any,i:number)=><View key={c.city} style={{marginBottom:i<cities.length-1?14:0}}>
   <View style={{flexDirection:'row',justifyContent:'space-between'}}><Text translate={false} style={st.rowTitle}>{i+1}. {c.city}</Text><Text style={st.rowSub}>{commas(c.listeners)}</Text></View>
   <Text translate={false} style={[st.statNote,{marginBottom:6}]}>{c.country}</Text>
   <View style={{height:4,borderRadius:2,backgroundColor:'#333'}}><View style={{height:4,borderRadius:2,backgroundColor:GREEN,width:`${Math.round(c.listeners/cityTop*100)}%`}}/></View>
  </View>)}</View></>:null}
  <SectionTitle title="Profile"/>
  <View style={st.panel}>
   <Pressable accessibilityRole="button" accessibilityLabel="Change artist image" onPress={async()=>{try{const u=await pickPhoto([2,1],720);if(u)act(g=>{g.x.cover=u;});}catch{}}}>
    <ImageBackground source={heroOf(game,'player')} style={{height:120,borderRadius:8,overflow:'hidden',justifyContent:'flex-end',padding:10}} imageStyle={{borderRadius:8}}>
     <View style={st.editTag}><Feather name="camera" size={14} color="#fff"/><Text style={{color:'#fff',fontWeight:'700',fontSize:12,marginLeft:6}}>Change artist image</Text></View>
    </ImageBackground>
   </Pressable>
   <Text style={[st.statLabel,{marginTop:16}]}>Bio</Text>
   <TextInput accessibilityLabel="Bio" value={bio} onChangeText={setBio} placeholder="Tell listeners about yourself" placeholderTextColor="#777" multiline style={st.bioInput}/>
   {dirty?<Pill label="Save bio" style={{alignSelf:'flex-end',marginTop:8,backgroundColor:'#fff'}} onPress={()=>act(g=>{g.player.spotifyBio=bio.trim();},'Bio saved')}/>:null}
   {/* Classic keeps Popstar 2's home-country setting here: songs chart higher at home and nearby. */}
   <Text style={[st.statLabel,{marginTop:16}]}>Home country</Text>
   <Text style={[st.statNote,{marginBottom:8}]}>Your songs chart higher at home and in nearby countries.</Text>
   <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{A.COUNTRIES.map((c:any)=>{const on=game.player.country===c.name;return <Pressable key={c.code} accessibilityRole="button" accessibilityState={{selected:on}} onPress={()=>{tapHaptic('selection');act(g=>A.setCountry(g,c.name));}} style={[st.countryChip,on&&{backgroundColor:GREEN,borderColor:GREEN}]}><Text style={{color:on?'#000':'#fff',fontWeight:'700',fontSize:12}}>{c.flag} {c.name}</Text></Pressable>;})}</View>
  </View>
 </ScrollView>;
}

// ---------- artist page ----------
const BLURBS=['An artist on the rise, known for an eclectic sound and dynamic performances.','Fusing genres with a style all their own, and making waves around the world.','A trailblazer redefining modern music with creativity and passion.','A rising star known for emotionally charged songs and powerful vocals.'];
function Artist({id}:{id:string}){
 const {game,act,push,play}=useSp(),{width}=useWindowDimensions();
 const a=A.artistProfile(game,id==='player'?'player':Number(id));
 const npc=id==='player'?null:game.npcs.find((n:any)=>String(n.id)===id);
 const [tab,setTab]=useState<'music'|'video'>('music'),[more,setMore]=useState(false),[bioOpen,setBioOpen]=useState(false);
 const [editing,setEditing]=useState(false),[bio,setBio]=useState(game.player.spotifyBio||'');const lastTap=useRef(0);
 if(!a)return <Screen title="Artist" tint="#333"><Text style={[st.rowSub,{padding:80,textAlign:'center'}]}>This artist is no longer on Spotify.</Text></Screen>;
 const hue=artistHue(id),tint=tone(hue,.3),heroH=Math.min(420,Math.max(320,width*.9));
 const following=(game.player.spotifyFollowing||[]).map(String).includes(id);
 const follow=()=>{tapHaptic('selection');act(g=>{const f=(g.player.spotifyFollowing||(g.player.spotifyFollowing=[])).map(String);g.player.spotifyFollowing=f.includes(id)?f.filter((x:string)=>x!==id):[...f,id];});};
 const releases=releasesOf(game,id),latest=releases[0],fresh=latest&&(game.week-weekOf(latest))<=8;
 const popular=(a.topSongs as any[]).slice().sort((x,y)=>plays(game,y.id)-plays(game,x.id)),shown=popular.slice(0,more?10:5);
 const popularReleases=releases.slice().sort((x:any,y:any)=>plays(game,y.id)-plays(game,x.id)).slice(0,4).sort((x:any,y:any)=>weekOf(y)-weekOf(x));
 const videos=(A.musicVideos(game,60) as any[]).filter(v=>madeBy(pkgById(game,v.id)||{},id));
 const appears=allReleased(game).filter((p:any)=>(p.type==='Album'||p.type==='Studio Recording')&&leadOf(p)!==id&&madeBy(p,id)).slice(-10).reverse();
 const likedSongs=(game.player.spotifyLikes||[]).filter((sid:string)=>{const p=pkgById(game,sid);return p&&madeBy(p,id);});
 const about=a.isPlayer?(game.player.spotifyBio||'Double tap to write your bio, or edit it in Create.'):`${a.name} is ${npc?.age??25} years old and a prolific ${npc?.role&&npc.role!=='Artiste'?String(npc.role).toLowerCase():'artist'}. ${pickSeed(`bio${id}`,BLURBS)}`;
 const dbl=()=>{if(!a.isPlayer){setBioOpen(v=>!v);return;}const t=Date.now();if(t-lastTap.current<300){setBio(game.player.spotifyBio||'');setEditing(true);}lastTap.current=t;};
 const saveBio=()=>{act(g=>{g.player.spotifyBio=bio.trim();});setEditing(false);};
 const followBtn=(style?:any)=>a.isPlayer?<Pill label="Edit" onPress={()=>push({k:'create'})} style={style}/>:<Pill label={following?'Following':'Follow'} onPress={follow} style={style}/>;
 const pickRelease=latest;
 return <Screen title={a.name} tint={tint} fade={heroH}>
  <ImageBackground source={heroOf(game,id)} style={{height:heroH,justifyContent:'flex-end'}} resizeMode="cover">
   <LinearGradient colors={['rgba(0,0,0,0)','rgba(0,0,0,.15)','rgba(18,18,18,.85)']} locations={[0,.55,1]} style={StyleSheet.absoluteFill}/>
   <View style={{paddingHorizontal:16,paddingBottom:12}}>
    <Text translate={false} numberOfLines={2} adjustsFontSizeToFit style={st.heroName}>{a.name}</Text>
    <View style={{flexDirection:'row',alignItems:'center',marginTop:4}}><MaterialIcons name="verified" size={20} color="#6fd09a"/><Text style={st.verified}>Verified by Spotify</Text></View>
   </View>
  </ImageBackground>
  <View style={{paddingHorizontal:16,paddingTop:10}}>
   <Text style={st.rowSub}>{fmt(a.listeners)} monthly listeners</Text>
   <View style={st.actions}>
    <Thumb id={latest?.id}/>
    {followBtn({marginLeft:latest?18:0})}
    <Feather name="more-horizontal" size={24} color={SUB} style={{marginLeft:22}}/>
    <View style={{flex:1}}/>
    <MaterialCommunityIcons name="shuffle-variant" size={28} color={SUB} style={{marginRight:18}}/>
    <BigPlay list={popular}/>
   </View>
   {fresh?<Tap label="Listen to the new release" onPress={()=>push({k:'album',id:latest.id})} style={st.newTrack}><Art item={songArt(latest)} width={34} radius={2}/><Text style={st.newTrackText}>Listen to the new {latest.type==='Album'?'album':'track'}</Text><Ionicons name="chevron-forward" size={22} color="#fff"/></Tap>:null}
   <View style={st.tabs}>
    {(['music','video'] as const).map(t=><Pressable key={t} accessibilityRole="tab" accessibilityState={{selected:tab===t}} onPress={()=>{tapHaptic('selection');setTab(t);}} style={{marginRight:32}}>
     <Text style={[st.tabText,tab===t&&{color:'#fff',fontWeight:'800'}]}>{t==='music'?'Music':'Video'}</Text>
     <View style={[st.tabLine,{backgroundColor:tab===t?GREEN:'transparent'}]}/>
    </Pressable>)}
   </View>
  </View>
  {tab==='video'?<View style={{paddingTop:8}}>
   {videos.length?videos.map(v=><Tap key={v.id} label={v.name} onPress={()=>play(v.id)} style={{paddingHorizontal:16,marginBottom:20}}>
    <Art item={artOf(game,v.id,v.name)} width={width>760?728:width-32} height={(width>760?728:width-32)*.56} radius={8}/>
    <Text translate={false} style={[st.rowTitle,{marginTop:8}]}>{v.name}</Text><Text style={st.rowSub}>{commas(v.views)} views</Text>
   </Tap>):<Text style={[st.rowSub,{padding:30,textAlign:'center'}]}>No music videos yet.</Text>}
  </View>:<>
   {a.isPlayer?<Tap label="Open Spotify for Artists" onPress={()=>push({k:'create'})} style={st.liked}>
    <View><Avatar name={a.name} uri={avatarOf(game,id)} size={56}/><View style={st.heartBadge}><Logo size={18}/></View></View>
    <View style={{flex:1,marginLeft:14}}><Text style={st.likedTitle}>Spotify for Artists</Text><Text style={st.rowSub}>Your listeners, streams and profile</Text></View>
    <Ionicons name="chevron-forward" size={20} color={SUB}/>
   </Tap>:likedSongs.length?<View style={st.liked}>
    <View><Avatar name={a.name} size={56}/><View style={st.heartBadge}><Ionicons name="heart" size={14} color="#000"/></View></View>
    <View style={{flex:1,marginLeft:14}}><Text style={st.likedTitle}>You liked</Text><Text translate={false} style={st.rowSub}>{likedSongs.length} song{likedSongs.length===1?'':'s'} • {a.name}</Text></View>
   </View>:null}
   <SectionTitle title="Popular"/>
   {shown.length?shown.map((r:any,i:number)=><TrackRow key={r.id} rank={i+1} r={{...r,name:r.artists.split(', ').length>1?`${r.name} (feat. ${r.artists.split(', ').filter((n:string)=>n!==a.name).join(' & ')})`:r.name}} sub={commas(plays(game,r.id))}/>):<Text style={[st.rowSub,{paddingHorizontal:16}]}>No songs on Spotify yet.</Text>}
   {popular.length>5?<Pill label={more?'Show less':'Show more'} onPress={()=>setMore(v=>!v)} style={st.centerPill}/>:null}
   {pickRelease?<><SectionTitle title="Artist pick"/>
    <Tap label={`Artist pick ${pickRelease.name}`} onPress={()=>push({k:'album',id:pickRelease.id})} style={st.pick}>
     <Art item={songArt(pickRelease)} width={88}/>
     <View style={{flex:1,marginLeft:14}}>
      <View style={st.postedBy}><Avatar name={a.name} uri={avatarOf(game,id)} size={22}/><Text translate={false} style={{color:'#fff',fontSize:13,marginLeft:6}} numberOfLines={1}>Posted by {a.name}</Text></View>
      <Text translate={false} numberOfLines={2} style={[st.rowTitle,{fontSize:14,marginTop:6}]}>{pickRelease.name}</Text>
      <Text translate={false} numberOfLines={1} style={st.rowSub}>{artistsOf(game,pickRelease)} • {fresh?'New Release':kindLabel(pickRelease)}</Text>
     </View>
     <Ionicons name="chevron-forward" size={22} color={SUB}/>
    </Tap></>:null}
   {popularReleases.length?<><SectionTitle title="Popular Releases" onAll={()=>push({k:'discography',id})}/>
    {popularReleases.map((p:any,i:number)=><Tap key={p.id} label={p.name} onPress={()=>push({k:'album',id:p.id})} style={st.release}>
     <Art item={songArt(p)} width={88}/>
     <View style={{flex:1,marginLeft:14}}>{i===0&&fresh?<Text style={st.newRelease}>New release</Text>:null}<Text translate={false} numberOfLines={2} style={st.releaseTitle}>{p.name}</Text><Text style={st.rowSub}>{kindLabel(p)} • {yearOf(p)}</Text></View>
    </Tap>)}
    <Pill label="See discography" onPress={()=>push({k:'discography',id})} style={st.centerPill}/>
   </>:null}
   <SectionTitle title={`Featuring ${a.name}`}/>
   <Rail>
    <Card title={`This Is ${a.name}`} sub={`This is ${a.name}. The essential tracks, all in one playlist.`} onPress={()=>push({k:'thisis',id})}><ThisIsArt id={id} size={150}/></Card>
    {!a.isPlayer?<Card title={`${a.name} Radio`} sub={`With ${a.alsoLike.slice(0,3).map((n:any)=>n.name).join(', ')}`} onPress={()=>push({k:'radio',id})}><RadioArt id={id} size={150} label/></Card>:null}
    <Card title={`${a.genre||'Pop'} Mix`} sub={`${a.name}, ${A.playlistPreview(game,a.genre).filter((n:string)=>n!==a.name).slice(0,3).join(', ')}`} onPress={()=>push({k:'genre',id:a.genre||'Pop'})}><MixArt label={a.genre||'Pop'} size={150}/></Card>
   </Rail>
   {videos.length?<><SectionTitle title="Music videos" onAll={()=>setTab('video')}/><Rail>{videos.slice(0,6).map(v=><Tap key={v.id} label={v.name} onPress={()=>play(v.id)} style={{width:260}}><Art item={artOf(game,v.id,v.name)} width={260} height={146} radius={8}/><Text translate={false} numberOfLines={1} style={st.cardTitle}>{v.name}</Text><Text translate={false} numberOfLines={1} style={st.cardSub}>{v.artists} • {fmt(v.views)} views</Text></Tap>)}</Rail></>:null}
   <SectionTitle title="About"/>
   <View style={st.about}>
    <Image source={a.isPlayer&&game.player.avatarUri?{uri:game.player.avatarUri}:pickSeed(`about${id}`,IMG.aesthetics)} style={{width:'100%',height:Math.min(320,width*.7)}} resizeMode="cover"/>
    <View style={{padding:16}}>
     <Text style={{color:'#fff',fontSize:15}}>#{a.rank} in Top Artists</Text>
     <View style={{flexDirection:'row',alignItems:'center',marginTop:4}}>
      <View style={{flex:1,flexDirection:'row',alignItems:'center'}}><Text translate={false} numberOfLines={1} style={{color:'#fff',fontSize:22,fontWeight:'800',flexShrink:1}}>{a.name}</Text><MaterialIcons name="verified" size={18} color="#6fd09a" style={{marginLeft:6}}/></View>
      {followBtn()}
     </View>
     <Text style={[st.rowSub,{marginTop:4}]}>{fmt(a.listeners)} monthly listeners</Text>
     {editing?<TextInput accessibilityLabel="Bio" value={bio} onChangeText={setBio} onBlur={saveBio} onSubmitEditing={saveBio} autoFocus multiline style={[st.bioInput,{marginTop:12}]}/>:
      <Pressable accessibilityRole="button" accessibilityLabel={a.isPlayer?'Double tap to edit your bio':bioOpen?'Show less':'Show more'} onPress={dbl}><Text style={[st.rowSub,{marginTop:12,lineHeight:20}]} numberOfLines={bioOpen?undefined:3}>{about}{!bioOpen&&!a.isPlayer?<Text style={{color:'#fff',fontWeight:'700'}}> show more</Text>:null}</Text></Pressable>}
    </View>
   </View>
   <SectionTitle title="Artist Playlists"/>
   <Rail>
    <Card title={`${a.name} Essentials`} sub={a.name} onPress={()=>push({k:'thisis',id})}><Image source={pickSeed(`pl1${id}`,IMG.playlists)} style={{width:150,height:150}}/></Card>
    <Card title={`Songs That Made ${a.isPlayer?'Me':a.name.split(' ')[0]}`} sub={a.name} onPress={()=>push({k:'genre',id:a.genre||'Pop'})}><Image source={pickSeed(`pl2${id}`,IMG.playlists)} style={{width:150,height:150}}/></Card>
   </Rail>
   {a.alsoLike.length?<><SectionTitle title="Fans Also Like"/><Rail>{a.alsoLike.map((n:any)=><Tap key={n.id} label={n.name} onPress={()=>push({k:'artist',id:String(n.id)})} style={{width:150,alignItems:'center'}}><Avatar name={n.name} size={150}/><Text translate={false} numberOfLines={1} style={[st.cardTitle,{textAlign:'center',fontWeight:'700'}]}>{n.name}</Text></Tap>)}</Rail></>:null}
   {appears.length?<><SectionTitle title="Appears On"/><Rail>{appears.map((p:any)=><Card key={p.id} title={p.name} sub={artistsOf(game,p).split(', ')[0]} onPress={()=>push({k:'album',id:p.id})}><Art item={songArt(p)} width={150}/></Card>)}</Rail></>:null}
  </>}
 </Screen>;
}
function ThisIsArt({id,size}:{id:string;size:number}){
 const {game}=useSp(),name=nameOf(game,id);
 return <View style={{width:size,height:size,backgroundColor:'#fff',overflow:'hidden'}}>
  <View style={{position:'absolute',left:0,right:0,bottom:0,height:size*.48,backgroundColor:tone(artistHue(id),.6,.8)}}/>
  {size>80?<View style={{flexDirection:'row',alignItems:'center',padding:size*.05}}><Logo size={size*.09}/><Text style={{flex:1,textAlign:'center',color:'#000',fontWeight:'900',fontSize:size*.11,marginRight:size*.09}}>THIS IS</Text></View>:null}
  <View style={{alignItems:'center',marginTop:size>80?0:size*.15}}><Avatar name={name} uri={avatarOf(game,id)} size={size*(size>80?.52:.6)} square/></View>
  {size>80?<Text translate={false} numberOfLines={1} adjustsFontSizeToFit style={{color:'#000',fontWeight:'900',fontSize:size*.12,textAlign:'center',marginTop:size*.03,paddingHorizontal:6}}>{name}</Text>:null}
 </View>;
}

function Discography({id}:{id:string}){
 const {game,push}=useSp(),releases=releasesOf(game,id),[kind,setKind]=useState<'all'|'Album'|'Single'>('all');
 const shown=releases.filter((p:any)=>kind==='all'||kindLabel(p)===kind);
 return <Screen title="Discography" tint="#333" fade={90}>
  <View style={{paddingTop:56,paddingHorizontal:16}}><Text style={st.pageTitle}>Discography</Text><Text translate={false} style={st.rowSub}>{nameOf(game,id)}</Text></View>
  <View style={{flexDirection:'row',gap:8,padding:16}}>{(['all','Album','Single'] as const).map(k=><Pressable key={k} accessibilityRole="tab" accessibilityState={{selected:kind===k}} onPress={()=>setKind(k)} style={[st.chip,kind===k&&{backgroundColor:GREEN}]}><Text style={[st.chipText,kind===k&&{color:'#000'}]}>{k==='all'?'All':k==='Album'?'Albums':'Singles'}</Text></Pressable>)}</View>
  {shown.map((p:any)=><Tap key={p.id} label={p.name} onPress={()=>push({k:'album',id:p.id})} style={st.release}><Art item={songArt(p)} width={80}/><View style={{flex:1,marginLeft:14}}><Text translate={false} numberOfLines={2} style={st.releaseTitle}>{p.name}</Text><Text style={st.rowSub}>{yearOf(p)} • {kindLabel(p)}</Text></View></Tap>)}
  {!shown.length?<Text style={[st.rowSub,{textAlign:'center',padding:40}]}>Nothing released yet.</Text>:null}
 </Screen>;
}

// ---------- album page ----------
function Album({id}:{id:string}){
 const {game,push,like,liked}=useSp(),{width}=useWindowDimensions(),p=pkgById(game,id);
 if(!p)return <Screen title="Album" tint="#333"><Text style={[st.rowSub,{padding:80,textAlign:'center'}]}>This release is no longer on Spotify.</Text></Screen>;
 const hue=hueOf(game,id),lead=leadOf(p),tracks=tracksOf(game,p),size=Math.min(260,width*.62),saved=liked(id);
 const more=releasesOf(game,lead).filter((x:any)=>x.id!==id).slice(0,8);
 const rows=tracks.map((t:any)=>({id:t.id,name:t.name,artists:artistsOf(game,t),isPlayer:!!t.isPlayerPackage}));
 return <Screen title={p.name} tint={tone(hue,.32)} fade={size+90}>
  <LinearGradient colors={[tone(hue,.42),tone(hue,.2),BG]} locations={[0,.6,1]} style={{paddingTop:56,paddingHorizontal:16,paddingBottom:4}}>
   <View style={[st.albumArt,{width:size,height:size}]}><Art item={songArt(p)} width={size}/></View>
   <Text translate={false} style={st.albumTitle}>{p.name}</Text>
   <Tap label={nameOf(game,lead)} onPress={()=>push({k:'artist',id:lead})} style={{flexDirection:'row',alignItems:'center',marginTop:8,alignSelf:'flex-start'}}><Avatar name={nameOf(game,lead)} uri={avatarOf(game,lead)} size={26}/><Text translate={false} style={{color:'#fff',fontWeight:'700',fontSize:14,marginLeft:8}}>{artistsOf(game,p)||nameOf(game,lead)}</Text></Tap>
   <Text style={[st.rowSub,{marginTop:8}]}>{kindLabel(p)} • {longDate(dateOf(p))||yearOf(p)}</Text>
   <View style={[st.actions,{marginTop:10}]}>
    <Thumb id={id}/>
    <Pressable accessibilityRole="button" accessibilityLabel={saved?'Remove from Your Library':'Save to Your Library'} onPress={()=>like(id)} style={{marginLeft:20}}>{saved?<View style={[st.check,{width:28,height:28,borderRadius:14}]}><Ionicons name="checkmark" size={20} color="#000"/></View>:<Feather name="plus-circle" size={28} color={SUB}/>}</Pressable>
    <Feather name="arrow-down-circle" size={28} color={SUB} style={{marginLeft:20}}/>
    <Feather name="more-horizontal" size={24} color={SUB} style={{marginLeft:20}}/>
    <View style={{flex:1}}/>
    <MaterialCommunityIcons name="shuffle-variant" size={28} color={SUB} style={{marginRight:18}}/>
    <BigPlay list={rows}/>
   </View>
  </LinearGradient>
  {rows.map((r:any)=><TrackRow key={r.id} r={r} art={false}/>)}
  <Text style={{color:'#fff',fontSize:14,paddingHorizontal:16,marginTop:12}}>{rows.length} song{rows.length===1?'':'s'} • {minutes(rows.length)}</Text>
  <Text style={[st.rowSub,{paddingHorizontal:16,marginTop:4,fontSize:12}]}>{commas(plays(game,id))} plays</Text>
  {more.length?<><SectionTitle title={`More by ${nameOf(game,lead)}`} onAll={()=>push({k:'discography',id:lead})}/><Rail>{more.map((x:any,i:number)=><Card key={x.id} title={x.name} sub={`${i===0&&weekOf(x)>weekOf(p)?'Latest':yearOf(x)} • ${kindLabel(x)}`} onPress={()=>push({k:'album',id:x.id})}><Art item={songArt(x)} width={150}/></Card>)}</Rail></>:null}
 </Screen>;
}

// ---------- playlists: artist radio, This Is, genre mixes, country charts and Liked Songs ----------
function Playlist({pg}:{pg:Pg}){
 const {game,push}=useSp(),{width}=useWindowDimensions(),me=game.player.name;
 let title='',rows:any[]=[],circles:string[]=[],hue={h:0,s:.5},cover:ReactNode=null,about='',chips:string[]=[],ranked=false,empty='No tracks here yet';
 if(pg.k==='radio'){
  const name=nameOf(game,pg.id!);title=`${name} Radio`;rows=A.artistRadio(game,Number(pg.id));hue=artistHue(pg.id!);
  const others=[...new Set(rows.map(r=>r.artists.split(', ')[0]).filter((n:string)=>n&&n!==name))] as string[];
  circles=[others[0]||'',name,others[1]||''];about=`With ${[name,...others.slice(0,2)].join(', ')} and more`;chips=['Video','Make it non-personalised','More discovery tracks'];empty='No tracks for this artist yet';
 }else if(pg.k==='thisis'){
  const name=nameOf(game,pg.id!);title=`This Is ${name}`;hue=artistHue(pg.id!);
  rows=songsOf(game).filter((p:any)=>madeBy(p,pg.id!)).sort((a:any,b:any)=>plays(game,b.id)-plays(game,a.id)).slice(0,30).map((p:any)=>({id:p.id,name:p.name,artists:artistsOf(game,p),isPlayer:!!p.isPlayerPackage}));
  cover=<ThisIsArt id={pg.id!} size={Math.min(240,width*.6)}/>;about=`This is ${name}. The essential tracks, all in one playlist.`;
 }else if(pg.k==='genre'){
  title=`${pg.id} Mix`;rows=A.genrePlaylist(game,pg.id);hue={h:Math.floor(seed(`mix${pg.id}`)*360),s:.55};
  cover=<MixArt label={pg.id!} size={Math.min(240,width*.6)}/>;about=`${A.playlistPreview(game,pg.id).slice(0,3).join(', ')||'The hottest tracks'} and more`;empty='No tracks in this genre yet';
 }else if(pg.k==='chart'){
  const c=A.COUNTRIES.find((x:any)=>x.code===pg.id),name=c?.name||'Global';
  title=`Top 100: ${name}`;rows=pg.id==='global'?A.globalChart(game):A.countryChart(game,pg.id,'spotify');hue={h:Math.floor(seed(`chart${pg.id}`)*360),s:.6};
  cover=<ChartArt code={pg.id!} size={Math.min(240,width*.6)} label={name}/>;about=`Your weekly update of the most played tracks right now - ${name}.`;ranked=true;empty='No tracks on this chart yet';
 }else{
  title='Liked Songs';hue={h:250,s:.7};
  rows=(game.player.spotifyLikes||[]).map((id:string)=>pkgById(game,id)).filter(Boolean).flatMap((p:any)=>tracksOf(game,p)).filter((p:any,i:number,a:any[])=>a.findIndex(x=>x.id===p.id)===i).map((p:any)=>({id:p.id,name:p.name,artists:artistsOf(game,p),isPlayer:!!p.isPlayerPackage}));
  cover=<LikedArt size={Math.min(240,width*.6)}/>;about=`${rows.length} song${rows.length===1?'':'s'}`;empty='Songs you like will appear here. Tap + on the player to save one.';
 }
 const heroH=circles.length?Math.min(420,width*.95):Math.min(240,width*.6)+90;
 const big=Math.min(320,width*.58),side=big*.72;
 return <Screen title={title} tint={tone(hue,.4,.5)} fade={heroH}>
  {circles.length?<LinearGradient colors={[tone(hue,.72,.6),tone(hue,.55,.45)]} style={{height:heroH,justifyContent:'flex-end',overflow:'hidden'}}>
   <View style={{position:'absolute',top:heroH*.12,left:0,right:0,flexDirection:'row',justifyContent:'center',alignItems:'center'}}>
    {circles[0]?<Avatar name={circles[0]} size={side} style={{marginRight:-side*.18}}/>:null}
    <Avatar name={circles[1]} uri={avatarOf(game,pg.id!)} size={big} style={{zIndex:2,borderWidth:4,borderColor:tone(hue,.72,.6)}}/>
    {circles[2]?<Avatar name={circles[2]} size={side} style={{marginLeft:-side*.18}}/>:null}
   </View>
   <LinearGradient colors={['rgba(0,0,0,0)','rgba(0,0,0,.18)']} style={{paddingHorizontal:16,paddingBottom:14,paddingTop:30}}><Text translate={false} numberOfLines={2} adjustsFontSizeToFit style={st.heroName}>{title}</Text></LinearGradient>
  </LinearGradient>:<LinearGradient colors={[tone(hue,.45,.55),tone(hue,.22,.45)]} style={{paddingTop:56,paddingBottom:14,paddingHorizontal:16}}>
   <View style={[st.albumArt,{alignSelf:'center'}]}>{cover}</View>
   <Text translate={false} style={st.albumTitle}>{title}</Text>
  </LinearGradient>}
  <LinearGradient colors={[circles.length?tone(hue,.22,.45):tone(hue,.22,.45),BG]} style={{paddingHorizontal:16,paddingTop:12}}>
   {about?<Text translate={false} style={st.rowSub}>{about}</Text>:null}
   <View style={{flexDirection:'row',alignItems:'center',marginTop:10}}><Logo size={26}/><Text style={[st.rowSub,{marginLeft:8}]}>Made for <Text translate={false} style={{color:'#fff',fontWeight:'700'}}>{me}</Text></Text></View>
   {pg.k==='radio'?<Text style={[st.rowSub,{marginTop:10}]}><Text style={{color:'#fff',fontWeight:'700'}}>About</Text> recommendations and the impact of promotion</Text>:null}
   <Text style={[st.rowSub,{marginTop:8}]}>{ranked?'Updated weekly':minutes(rows.length)}</Text>
   <View style={st.actions}>
    <Thumb id={rows[0]?.id}/>
    <Feather name="plus-circle" size={28} color={SUB} style={{marginLeft:rows.length?20:0}}/>
    <Feather name="arrow-down-circle" size={28} color={SUB} style={{marginLeft:20}}/>
    <Feather name="more-horizontal" size={24} color={SUB} style={{marginLeft:20}}/>
    <View style={{flex:1}}/>
    {pg.k==='radio'?<Feather name="sliders" size={24} color={SUB} style={{marginRight:18,transform:[{rotate:'90deg'}]}}/>:null}
    <MaterialCommunityIcons name="shuffle-variant" size={28} color={SUB} style={{marginRight:18}}/>
    <BigPlay list={rows}/>
   </View>
  </LinearGradient>
  {chips.length?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingHorizontal:16,paddingBottom:8}}>{chips.map((c,i)=><View key={c} style={[st.chip,{flexDirection:'row',alignItems:'center',paddingVertical:9}]}>{i===0?<Feather name="play-circle" size={16} color="#fff" style={{marginRight:6}}/>:null}<Text style={st.chipText}>{c}</Text></View>)}</ScrollView>:null}
  {rows.length?rows.map((r:any,i:number)=><TrackRow key={`${r.id}-${i}`} r={r} rank={ranked?i+1:undefined}/>):<Text style={[st.rowSub,{textAlign:'center',padding:40}]}>{empty}</Text>}
  {rows.length&&pg.k!=='liked'?<View style={{paddingHorizontal:16,marginTop:16}}><Text style={st.sectionTitle}>Recommended artists</Text>
   <Rail>{[...new Set(rows.map((r:any)=>r.artists.split(', ')[0]))].slice(0,6).map((n:any)=>{const npc=game.npcs.find((x:any)=>x.name===n);const aid=n===me?'player':npc?String(npc.id):null;return <Tap key={n} label={n} onPress={aid?()=>push({k:'artist',id:aid}):undefined} style={{width:110,alignItems:'center',marginTop:12}}><Avatar name={n} uri={aid==='player'?game.player.avatarUri:null} size={110}/><Text translate={false} numberOfLines={1} style={[st.cardTitle,{textAlign:'center'}]}>{n}</Text></Tap>;})}</Rail>
  </View>:null}
 </Screen>;
}

// ---------- routes ----------
// ClassicMode routes each Spotify screen here; they all share the shell, so the tabs and player stay put.
export function SpotifyApp(p:P){return <Spotify {...p} start={{k:'home'}}/>;}
export function ArtistPage(p:P&{id:string}){return <Spotify key={p.id} {...p} start={{k:'artist',id:p.id}}/>;}
export function SpotifyChart(p:P&{id:string}){const code=p.id.split('|')[1]||'global';return <Spotify key={code} {...p} start={{k:'chart',id:code}}/>;}
export function PlaylistPage(p:P&{id:string}){return <Spotify key={p.id} {...p} start={{k:'genre',id:p.id}}/>;}
export function RadioPage(p:P&{id:string}){return <Spotify key={p.id} {...p} start={{k:'radio',id:p.id}}/>;}

const st=StyleSheet.create({
 dock:{position:'absolute',left:0,right:0,bottom:0},
 tabBar:{flexDirection:'row',paddingTop:18},
 tabItem:{flex:1,alignItems:'center'},
 tabLabel:{fontSize:10.5,marginTop:3,fontWeight:'500'},
 mini:{flexDirection:'row',alignItems:'center',marginHorizontal:8,borderRadius:8,padding:8,paddingBottom:10,overflow:'hidden',marginBottom:-12,zIndex:2},
 miniTitle:{color:'#fff',fontSize:13,fontWeight:'700'},miniArtist:{color:'#d9d9d9',fontSize:13,marginTop:1},
 miniTrack:{position:'absolute',left:8,right:8,bottom:2,height:2,borderRadius:1,backgroundColor:'rgba(255,255,255,.3)'},
 miniFill:{height:2,borderRadius:1,backgroundColor:'#fff'},
 check:{width:24,height:24,borderRadius:12,backgroundColor:GREEN,alignItems:'center',justifyContent:'center'},
 e:{backgroundColor:SUB,borderRadius:2,width:15,height:15,alignItems:'center',justifyContent:'center',marginRight:5},
 eText:{color:'#121212',fontSize:10,fontWeight:'900'},
 bigPlay:{backgroundColor:GREEN,alignItems:'center',justifyContent:'center'},
 thumb:{width:38,height:46,justifyContent:'center'},
 thumbBack:{position:'absolute',left:6,top:4,width:30,height:38,borderRadius:3,backgroundColor:'#555'},
 sectionHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,marginTop:30,marginBottom:12},
 sectionTitle:{color:'#fff',fontSize:22,fontWeight:'800',letterSpacing:-.4,flexShrink:1},
 showAll:{color:SUB,fontSize:13,fontWeight:'700'},
 pill:{borderWidth:1,borderColor:'#878787',borderRadius:18,paddingHorizontal:16,paddingVertical:7,alignSelf:'flex-start'},
 pillText:{color:'#fff',fontSize:13,fontWeight:'700'},
 centerPill:{alignSelf:'center',marginTop:10},
 row:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingVertical:8},
 rank:{width:22,color:SUB,fontSize:15,marginRight:8},
 rowTitle:{color:'#fff',fontSize:15.5,flexShrink:1},
 rowSub:{color:SUB,fontSize:13.5},
 topBar:{position:'absolute',top:0,left:0,right:0,height:52,alignItems:'center',justifyContent:'center',paddingHorizontal:56,overflow:'hidden'},
 topTitle:{color:'#fff',fontSize:16,fontWeight:'800'},
 backBtn:{position:'absolute',top:8,left:12,width:36,height:36,borderRadius:18,backgroundColor:'rgba(0,0,0,.4)',alignItems:'center',justifyContent:'center',zIndex:5},
 rootHead:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingTop:10,paddingBottom:14},
 rootTitle:{color:'#fff',fontSize:24,fontWeight:'800',marginLeft:12,letterSpacing:-.4},
 chip:{backgroundColor:'#2a2a2a',borderRadius:16,paddingHorizontal:14,paddingVertical:7},
 chipText:{color:'#fff',fontSize:13,fontWeight:'500'},
 tileGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',paddingHorizontal:16,rowGap:8,marginTop:6},
 tile:{width:'48.8%',height:56,backgroundColor:'#2a2a2a',borderRadius:4,overflow:'hidden',flexDirection:'row',alignItems:'center'},
 tileText:{color:'#fff',fontSize:12.5,fontWeight:'700',flex:1,marginHorizontal:8},
 cardTitle:{color:'#fff',fontSize:13.5,fontWeight:'600',marginTop:8},
 cardSub:{color:SUB,fontSize:12.5,marginTop:2,lineHeight:17},
 searchBox:{flexDirection:'row',alignItems:'center',backgroundColor:'#fff',borderRadius:6,paddingHorizontal:12,height:46,gap:10},
 searchInput:{flex:1,color:'#121212',fontSize:15,fontWeight:'600',height:46},
 browse:{width:'48.5%',height:96,borderRadius:6,overflow:'hidden',padding:12},
 browseText:{color:'#fff',fontSize:16,fontWeight:'800',width:'75%'},
 browseArt:{position:'absolute',right:-12,bottom:-6,width:62,height:62,transform:[{rotate:'25deg'}]},
 statCard:{backgroundColor:'#1f1f1f',borderRadius:10,padding:14},
 statLabel:{color:SUB,fontSize:12.5,fontWeight:'700'},
 statValue:{color:'#fff',fontSize:22,fontWeight:'800',marginTop:6,letterSpacing:-.4},
 statNote:{color:SUB,fontSize:12,marginTop:3},
 panel:{backgroundColor:'#1f1f1f',borderRadius:10,padding:16,marginHorizontal:16},
 editTag:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',backgroundColor:'rgba(0,0,0,.6)',borderRadius:14,paddingHorizontal:10,paddingVertical:5},
 bioInput:{color:'#fff',fontSize:14,borderWidth:1,borderColor:'#3a3a3a',borderRadius:8,padding:10,marginTop:6,minHeight:70,textAlignVertical:'top'},
 countryChip:{paddingHorizontal:12,paddingVertical:8,borderRadius:18,borderWidth:1,borderColor:'#535353'},
 heroName:{color:'#fff',fontSize:52,fontWeight:'900',letterSpacing:-2,lineHeight:58},
 verified:{color:'#fff',fontSize:14,fontWeight:'700',marginLeft:6},
 actions:{flexDirection:'row',alignItems:'center',marginTop:12,marginBottom:6},
 newTrack:{flexDirection:'row',alignItems:'center',backgroundColor:'#2a2a2a',borderRadius:4,padding:8,marginTop:14},
 newTrackText:{color:'#fff',fontWeight:'700',fontSize:14,flex:1,marginLeft:12},
 tabs:{flexDirection:'row',marginTop:22},
 tabText:{color:SUB,fontSize:17,fontWeight:'500'},
 tabLine:{height:3,borderRadius:2,marginTop:8},
 liked:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,marginTop:24},
 likedTitle:{color:'#fff',fontSize:16},
 heartBadge:{position:'absolute',right:-4,bottom:-2,width:24,height:24,borderRadius:12,backgroundColor:GREEN,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:BG},
 pick:{flexDirection:'row',alignItems:'center',paddingHorizontal:16},
 postedBy:{flexDirection:'row',alignItems:'center'},
 release:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,marginBottom:14},
 newRelease:{color:SUB,fontSize:12.5,fontWeight:'700',marginBottom:3},
 releaseTitle:{color:'#fff',fontSize:15.5,marginBottom:3},
 about:{backgroundColor:'#282828',borderRadius:10,overflow:'hidden',marginHorizontal:16},
 pageTitle:{color:'#fff',fontSize:28,fontWeight:'800',letterSpacing:-.5},
 albumArt:{alignSelf:'center',shadowColor:'#000',shadowOpacity:.5,shadowRadius:16,shadowOffset:{width:0,height:8},elevation:10},
 albumTitle:{color:'#fff',fontSize:24,fontWeight:'800',marginTop:18,letterSpacing:-.3},
});
