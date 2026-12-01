import {useMemo,useState,type ReactNode} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View,useWindowDimensions,type NativeScrollEvent,type NativeSyntheticEvent} from 'react-native';
import {Ionicons,MaterialCommunityIcons} from '@expo/vector-icons';
import {LinearGradient} from 'expo-linear-gradient';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../../CampaignText';
import TextInput from '../../LocalizedTextInput';
import {tapHaptic} from '../../haptics';
import {A,Art,Avatar,IMG,pickSeed,pkgById,seed} from './kit';
import type {P} from '../ui';

// Music, drawn like the iOS Music app: five tabs, large titles, a floating mini player,
// and artist, album and playlist pages, all filled from the Classic career's own releases and charts.
const RED='#fa2d48',GREY='#8e8e93',CARD='#1c1c1e',LINE='#2c2c2e';
type Tab='home'|'new'|'radio'|'library'|'search';
type Page={kind:'tab'}|{kind:'artist';id:string}|{kind:'album';id:string}|{kind:'playlist';id:string};
type Now={id:string;queue:string[];playing:boolean}|null;
const COUNTRIES=[{name:'Global',code:'global'},{name:'USA',code:'us'},{name:'UK',code:'uk'},{name:'Nigeria',code:'ng'},{name:'Brazil',code:'br'},{name:'Canada',code:'ca'},{name:'France',code:'fr'},{name:'South Africa',code:'za'},{name:'Australia',code:'au'},{name:'Italy',code:'it'},{name:'Puerto Rico',code:'pr'}];

// ---------- data helpers ----------
const songsOf=(game:any)=>[...game.packages.released,...game.npcPackages.released].filter((p:any)=>p.type==='Studio Recording');
const albumsOf=(game:any)=>[...game.packages.released,...game.npcPackages.released].filter((p:any)=>p.type==='Album');
const lastWeek=(p:any)=>(p?.weeklySales||[]).at(-1)||0;
const artOf=(p:any)=>p?{id:p.id,name:p.name,kind:(p.type==='Album'?'album':'track') as 'album'|'track',cover:p.cover}:{id:'none',name:'',kind:'track' as const};
const leadId=(p:any)=>p?.isPlayerPackage?'player':String(p?.collaborators?.find((c:any)=>c.role==='Artiste')?.id??p?.collaborators?.[0]?.id??'');
function artistsLine(game:any,p:any){return [...(p?.isPlayerPackage?[game.player.name]:[]),...(p?.collaborators||[]).filter((c:any)=>c.role==='Artiste').map((c:any)=>c.name)].join(' & ')||'Unknown Artist';}
function leadName(game:any,p:any){return p?.isPlayerPackage?game.player.name:(p?.collaborators?.find((c:any)=>c.role==='Artiste')?.name||p?.collaborators?.[0]?.name||'Unknown Artist');}
function released(game:any,p:any){if(p?.releaseDate)return new Date(p.releaseDate);return new Date(new Date(game.date).getTime()-(p?.weeksOut||0)*7*86400000);}
const year=(game:any,p:any)=>released(game,p).getFullYear();
const explicit=(p:any)=>seed(`e${p?.id}`)<(['Rap','Hip-Hop','R&B','Afrobeats','Drill','Trap'].includes(p?.genre)?.55:.18);
const seconds=(id:string)=>150+Math.floor(seed(`d${id}`)*110);
const albumFor=(game:any,songId:string)=>albumsOf(game).find((a:any)=>(a.childPackageIds||[]).includes(songId))||null;
// A song that came out the same day as its album is an album track, not a single.
const isSingle=(game:any,p:any)=>{if(p.type!=='Studio Recording')return false;const al=albumFor(game,p.id);return !al||released(game,p).getTime()<released(game,al).getTime()-86400000;};
const releaseList=(game:any)=>[...albumsOf(game),...songsOf(game).filter((p:any)=>isSingle(game,p))];
function tracksOf(game:any,p:any){if(!p)return [];if(p.type!=='Album')return [p];return (p.childPackageIds||[]).map((id:string)=>pkgById(game,id)).filter(Boolean);}
const titleOf=(p:any,tracks:number)=>p.type==='Album'?(tracks<=6?`${p.name} - EP`:p.name):`${p.name} - Single`;
const hue=(key:string)=>Math.floor(seed(key)*360);
const hsl=(h:number,s:number,l:number,a=1)=>`hsla(${h},${s}%,${l}%,${a})`;
const initials=(name:string)=>{const p=String(name||'?').trim().split(/\s+/);return (p[0][0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase();};
const artistPhoto=(game:any,id:string)=>id==='player'?(game.x?.cover?{uri:game.x.cover}:IMG.aesthetics[0]):pickSeed(`banner${id}`,IMG.aesthetics);

// Playlists the app can open: charts, genre playlists, stations and your library.
function playlist(game:any,id:string){
 const [kind,arg='']=id.split(':'),y=new Date(game.date).getFullYear(),byId=(rows:any[])=>rows.map((r:any)=>pkgById(game,r.id)).filter(Boolean);
 const genre=game.genre?.last||'Pop';
 switch(kind){
  case 'chart':{const c=COUNTRIES.find(x=>x.code===arg)||COUNTRIES[0];return {title:`Top 100: ${c.name}`,curator:'Music',blurb:`The 100 most-played songs in ${c.name==='Global'?'the world':c.name} this week, updated every week.`,songs:byId(arg==='global'?A.globalChart(game,'amusic'):A.countryChart(game,arg,'amusic')),h:arg==='global'?350:hue(`c${arg}`),big:'100'};}
  case 'genre':return {title:`${arg} Hits`,curator:`Music ${arg}`,blurb:`The biggest ${arg} songs right now, all in one place.`,songs:byId(A.genrePlaylist(game,arg)),h:hue(`g${arg}`),big:arg.toUpperCase()};
  case 'best':return {title:`${arg} Now: Best of ${y}`,curator:`Music ${arg}`,blurb:`The ${arg} songs that defined ${y}, from the anthems everyone knew to the cuts that grew all year.`,songs:byId(A.genrePlaylist(game,arg)),h:hue(`b${arg}`),big:String(y)};
  case 'hits':return {title:`Today's Hits: Best of ${y}`,curator:'Music Hits',blurb:`The year's biggest songs, ranked by how much the world played them.`,songs:byId(A.globalChart(game,'amusic').slice(0,50)),h:40,big:String(y)};
  case 'station':{
   const mine=songsOf(game).filter((p:any)=>p.isPlayerPackage),pool=songsOf(game).filter((p:any)=>!p.isPlayerPackage);
   const pick=(list:any[],key:string,n:number)=>list.map(p=>({p,k:seed(`${key}${p.id}${game.week}`)})).sort((a,b)=>a.k-b.k).slice(0,n).map(x=>x.p);
   if(arg==='me')return {title:`${game.player.name}'s Station`,curator:'Music',blurb:'Music picked from what you play, and the songs that sit next to them.',songs:[...pick(mine,'me',8),...pick(pool.filter((p:any)=>p.genre===genre),'mg',17)],h:345,big:''};
   return {title:'Discovery Station',curator:'Music',blurb:'Songs you have not heard yet, picked for you.',songs:pick(pool,'disc',25),h:255,big:''};
  }
  case 'radio':{const n=game.npcs.find((x:any)=>String(x.id)===arg);return {title:`${n?.name||'Artist'} Radio`,curator:'Music',blurb:`${n?.name||'This artist'} and the artists who sound like them.`,songs:byId(A.artistRadio(game,n?.id)),h:hue(`r${arg}`),big:''};}
  case 'library':return {title:'Songs',curator:game.player.name,blurb:'Every song you have released.',songs:[...game.packages.released].reverse().filter((p:any)=>p.type==='Studio Recording'),h:0,big:''};
  default:return {title:'Playlist',curator:'Music',blurb:'',songs:[],h:0,big:''};
 }
}

// ---------- shared pieces ----------
function Tap({onPress,children,style,label}:{onPress?:()=>void;children:ReactNode;style?:any;label?:string}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress?()=>{tapHaptic();onPress();}:undefined} style={({pressed})=>[style,pressed&&{opacity:.6}]}>{children}</Pressable>;
}
const Explicit=()=><View style={st.explicit}><Text translate={false} style={st.explicitText}>E</Text></View>;
function LargeTitle({title,game}:{title:string;game:any}){
 return <View style={st.largeTitleRow}><Text style={st.largeTitle}>{title}</Text>
  <LinearGradient colors={['#a5a5ab','#6e6e74']} style={st.me}>{game.player.avatarUri?<Image source={{uri:game.player.avatarUri}} style={{width:36,height:36}}/>:<Text translate={false} style={st.meText}>{initials(game.player.name)}</Text>}</LinearGradient>
 </View>;
}
function SectionHead({title,more,onPress,sub}:{title:string;more?:boolean;onPress?:()=>void;sub?:string}){
 return <View style={st.sectionHead}><Tap onPress={onPress} style={{flexDirection:'row',alignItems:'center'}}><Text style={st.sectionTitle}>{title}</Text>{more?<Ionicons name="chevron-forward" size={22} color={GREY} style={{marginLeft:2,marginTop:2}}/>:null}</Tap>{sub?<Text style={st.sectionSub}>{sub}</Text>:null}</View>;
}
function Shelf({children}:{children:ReactNode}){return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:20,gap:12}}>{children}</ScrollView>;}
function Tile({size,title,sub,onPress,children,badge}:{size:number;title:string;sub?:string;onPress?:()=>void;children:ReactNode;badge?:boolean}){
 return <Tap onPress={onPress} style={{width:size}} label={title}>
  <View style={{width:size,height:size,borderRadius:8,overflow:'hidden',backgroundColor:CARD}}>{children}</View>
  <View style={{flexDirection:'row',alignItems:'center',marginTop:6}}><Text numberOfLines={1} style={[st.tileTitle,{flexShrink:1}]}>{title}</Text>{badge?<Explicit/>:null}</View>
  {sub?<Text numberOfLines={1} style={st.tileSub}>{sub}</Text>:null}
 </Tap>;
}
// Typographic playlist art: a coloured gradient, the Music mark and a big word.
function PlaylistArt({size,h,title,big,photo}:{size:number;h:number;title:string;big?:string;photo?:any}){
 return <LinearGradient colors={[hsl(h,85,58),hsl((h+25)%360,80,46)]} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:size,height:size}}>
  {photo?<Image source={photo} style={[StyleSheet.absoluteFill,{opacity:.85}]} resizeMode="cover"/>:null}
  {photo?<LinearGradient colors={['transparent',hsl(h,80,45)]} style={[StyleSheet.absoluteFill,{top:'45%'}]}/>:null}
  <Text translate={false} style={[st.mark,{fontSize:Math.max(9,size*.05)}]}>Music</Text>
  <Text numberOfLines={2} style={[st.artTitle,{fontSize:size*.1,top:size*.07,left:size*.05,right:size*.3}]}>{title}</Text>
  {big?<Text numberOfLines={1} adjustsFontSizeToFit style={[st.artBig,{fontSize:size*.24,left:size*.04,right:size*.04,bottom:size*.04}]}>{big}</Text>:null}
 </LinearGradient>;
}
// Station art: layered chevrons over a gradient, like the radio station tiles.
function StationArt({size,h,height}:{size:number;h:number;height?:number}){
 return <LinearGradient colors={[hsl((h+20)%360,95,60),hsl(h,90,55),hsl((h+330)%360,85,62)]} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:size,height:height??size,overflow:'hidden'}}>
  {[0,1,2,3].map(i=><View key={i} style={{position:'absolute',left:-size*.55+i*size*.16,top:size*.5-size*.45,width:size*.9,height:size*.9,transform:[{rotate:'45deg'}],backgroundColor:hsl((h+i*14)%360,95,62+i*4),opacity:.55}}/>)}
  <Text translate={false} style={[st.mark,{fontSize:Math.max(9,size*.05)}]}>Music</Text>
 </LinearGradient>;
}
function CircleButton({icon,onPress,label,tint='#fff',bg='rgba(0,0,0,.35)'}:{icon:any;onPress?:()=>void;label:string;tint?:string;bg?:string}){
 return <Tap onPress={onPress} label={label} style={[st.circle,{backgroundColor:bg}]}><Ionicons name={icon} size={22} color={tint}/></Tap>;
}
function useCompact(threshold:number){
 const [compact,setCompact]=useState(false);
 const onScroll=(e:NativeSyntheticEvent<NativeScrollEvent>)=>{const c=e.nativeEvent.contentOffset.y>threshold;if(c!==compact)setCompact(c);};
 return {compact,onScroll};
}
function CompactBar({title,left,right}:{title:string;left?:ReactNode;right?:ReactNode}){
 return <View style={st.compactBar}><View style={{width:96,flexDirection:'row'}}>{left}</View><Text numberOfLines={1} style={st.compactTitle}>{title}</Text><View style={{width:96,flexDirection:'row',justifyContent:'flex-end'}}>{right}</View></View>;
}

// ---------- the app ----------
export function AMusicApp({game,back,start}:P&{start?:Page}){
 const {width:screen}=useWindowDimensions(),W=Math.min(screen,760),insets=useSafeAreaInsets();
 const [tab,setTab]=useState<Tab>('home'),[pages,setPages]=useState<Page[]>(start?[start]:[{kind:'tab'}]);
 const fallback=useMemo(()=>{const mine=[...game.packages.released].reverse().find((p:any)=>p.type==='Studio Recording');return mine||pkgById(game,A.globalChart(game,'amusic')[0]?.id||'');},[game]);
 const [now,setNow]=useState<Now>(null);
 const page=pages[pages.length-1];
 const open=(p:Page)=>setPages(s=>[...s,p]);
 const close=()=>{if(pages.length>1)setPages(s=>s.slice(0,-1));else back();};
 const play=(songs:any[],from=0,shuffle=false)=>{if(!songs.length)return;let ids=songs.map((p:any)=>p.id);if(shuffle)ids=ids.map((id,i)=>({id,k:seed(`${id}${i}${Date.now()}`)})).sort((a,b)=>a.k-b.k).map(x=>x.id);setNow({id:ids[shuffle?0:from],queue:ids,playing:true});};
 const current=now?pkgById(game,now.id):fallback;
 const skip=()=>{if(!now){if(fallback)setNow({id:fallback.id,queue:[fallback.id],playing:true});return;}const i=now.queue.indexOf(now.id),next=now.queue[(i+1)%now.queue.length];setNow({...now,id:next,playing:true});};
 const toggle=()=>{if(!now){if(fallback)setNow({id:fallback.id,queue:[fallback.id],playing:true});return;}setNow({...now,playing:!now.playing});};
 const ctx:Ctx={game,W,open,close,play,nowId:now?.id||null,rootBack:back,canClose:pages.length>1||!!start};
 const chooseTab=(t:Tab)=>{setTab(t);setPages([{kind:'tab'}]);};
 const body=page.kind==='artist'?<ArtistPage ctx={ctx} id={page.id}/>:page.kind==='album'?<AlbumPage ctx={ctx} id={page.id}/>:page.kind==='playlist'?<PlaylistPage ctx={ctx} id={page.id}/>:
  tab==='home'?<HomeTab ctx={ctx}/>:tab==='new'?<NewTab ctx={ctx}/>:tab==='radio'?<RadioTab ctx={ctx}/>:tab==='library'?<LibraryTab ctx={ctx}/>:<SearchTab ctx={ctx}/>;
 const bottom=Math.max(insets.bottom,8);
 return <View style={{flex:1,backgroundColor:'#000'}}>
  <View key={`${tab}-${pages.length}-${page.kind}-${(page as any).id||''}`} style={{flex:1}}>{body}</View>
  <View pointerEvents="box-none" style={st.dock}>
   {current?<View style={st.mini}>
    <Art item={artOf(current)} width={44} radius={6}/>
    <Text numberOfLines={1} style={st.miniTitle}>{current.name}</Text>
    <Tap onPress={toggle} label={now?.playing?'Pause':'Play'} style={st.miniButton}><Ionicons name={now?.playing?'pause':'play'} size={28} color="#fff"/></Tap>
    <Tap onPress={skip} label="Next song" style={st.miniButton}><Ionicons name="play-forward" size={30} color="#fff"/></Tap>
   </View>:null}
   <LinearGradient colors={['rgba(0,0,0,0)','rgba(18,18,20,.97)','#121214']} locations={[0,.25,1]} style={[st.tabBar,{paddingBottom:bottom}]}>
    {([['home','Home','home'],['new','New','grid'],['radio','Radio','radio'],['library','Library','library'],['search','Search','search']] as const).map(([id,label,icon])=>{const on=tab===id;
     return <Pressable key={id} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected:on}} onPress={()=>{tapHaptic('selection');chooseTab(id);}} style={st.tabItem}>
      {id==='radio'?<MaterialCommunityIcons name="access-point" size={30} color={on?RED:GREY}/>:id==='library'?<MaterialCommunityIcons name="music-box-multiple" size={26} color={on?RED:GREY}/>:<Ionicons name={icon as any} size={26} color={on?RED:GREY}/>}
      <Text style={[st.tabLabel,{color:on?RED:GREY}]}>{label}</Text>
     </Pressable>;})}
   </LinearGradient>
  </View>
 </View>;
}
type Ctx={game:any;W:number;open:(p:Page)=>void;close:()=>void;play:(songs:any[],from?:number,shuffle?:boolean)=>void;nowId:string|null;rootBack:()=>void;canClose:boolean};
const DOCK=150;

// A root tab's back chevron returns to the Apps grid.
function TabScroll({ctx,title,children}:{ctx:Ctx;title:string;children:ReactNode}){
 const {compact,onScroll}=useCompact(60);
 return <View style={{flex:1}}>
  <ScrollView onScroll={onScroll} scrollEventThrottle={32} contentContainerStyle={{paddingBottom:DOCK}}>
   <Tap onPress={ctx.rootBack} label="Close Music" style={st.closeApps}><Ionicons name="chevron-back" size={22} color={RED}/><Text style={{color:RED,fontSize:16}}>Apps</Text></Tap>
   <LargeTitle title={title} game={ctx.game}/>
   {children}
  </ScrollView>
  {compact?<CompactBar title={title}/>:null}
 </View>;
}

// ---------- Home ----------
function HomeTab({ctx}:{ctx:Ctx}){
 const {game,W,open}=ctx,y=new Date(game.date).getFullYear(),chart=A.globalChart(game,'amusic'),top=pkgById(game,chart[0]?.id||'');
 const cardW=Math.round(W*.62),cardH=Math.round(cardW*1.36),tile=Math.round(W*.4);
 const mine=[...game.packages.released].reverse().filter((p:any)=>p.type==='Album'||isSingle(game,p));
 const recent=[...mine,...chart.slice(0,8).map((r:any)=>pkgById(game,r.id))].filter(Boolean).map((p:any)=>p.type==='Studio Recording'&&!isSingle(game,p)?albumFor(game,p.id):p).filter(Boolean).filter((p:any,i:number,a:any[])=>a.findIndex(x=>x.id===p.id)===i).slice(0,10);
 const genre=game.genre?.last||'Pop',genres=(A.SPOTIFY_GENRES as string[]);
 const decade=Math.floor(y/10)*10-10;
 const hitsH=hue(`hits${top?.id}`);
 return <TabScroll ctx={ctx} title="Home">
  <View style={[st.sectionHead,{marginTop:8}]}><Text style={st.sectionTitle}>Top Picks for You</Text></View>
  <View style={{flexDirection:'row',paddingHorizontal:20,marginBottom:6}}><Text style={[st.sectionSub,{width:cardW+12}]}>We Recommend</Text><Text style={st.sectionSub}>Made for You</Text></View>
  <Shelf>
   <Tap onPress={()=>open({kind:'playlist',id:'hits'})} label={`Today's Hits: Best of ${y}`} style={[st.pick,{width:cardW,height:cardH}]}>
    {top?<Art item={artOf(top)} width={cardW} height={cardH}/>:<PlaylistArt size={cardH} h={40} title="" />}
    <LinearGradient colors={[hsl(hitsH,45,25,0),hsl(hitsH,45,22,.92)]} locations={[.35,.8]} style={StyleSheet.absoluteFill}/>
    <LinearGradient colors={['rgba(0,0,0,.45)','transparent']} locations={[0,.35]} style={StyleSheet.absoluteFill}/>
    <View style={{position:'absolute',top:18,left:16,right:16}}><Text style={st.pickTitle}>Today's Hits: Best of {y}</Text><Text style={st.pickCurator}>Music Hits</Text></View>
    <Text style={st.pickBlurb}>{top?`This year, it was “${top.name}” with ${leadName(game,top)}.`:'The biggest songs of the year, all in one place.'}</Text>
   </Tap>
   <Tap onPress={()=>open({kind:'playlist',id:'station:me'})} label={`${game.player.name}'s Station`} style={[st.pick,{width:cardW,height:cardH,backgroundColor:'#c2273f'}]}>
    <View style={{position:'absolute',top:0}}><StationArt size={cardW} h={345} height={cardH*.72}/></View>
    <Text style={[st.pickBlurb,{fontWeight:'700',fontSize:17}]}>{game.player.name}'s Station</Text>
   </Tap>
   <Tap onPress={()=>open({kind:'playlist',id:`genre:${genre}`})} label={`${genre} Hits`} style={[st.pick,{width:cardW,height:cardH,backgroundColor:hsl(hue(`g${genre}`),60,30)}]}>
    <View style={{position:'absolute',top:0}}><PlaylistArt size={cardW} h={hue(`g${genre}`)} title={`${genre} Hits`} big={genre.toUpperCase()}/></View>
    <Text style={st.pickBlurb}>The songs everyone in {genre} is playing this week.</Text>
   </Tap>
  </Shelf>
  <SectionHead title="Recently Played" more/>
  {recent.length?<Shelf>{recent.map((p:any)=><Tile key={p.id} size={tile} title={p.name} sub={leadName(game,p)} badge={explicit(p)} onPress={()=>open({kind:'album',id:p.id})}><Art item={artOf(p)} width={tile}/></Tile>)}</Shelf>:<Text style={st.empty}>Songs you release will show up here.</Text>}
  <SectionHead title="Stations for You"/>
  <Shelf>
   <Tile size={tile} title={`${game.player.name}'s Station`} onPress={()=>open({kind:'playlist',id:'station:me'})}><StationArt size={tile} h={345}/></Tile>
   <Tile size={tile} title="Discovery Station" onPress={()=>open({kind:'playlist',id:'station:discovery'})}><StationArt size={tile} h={255}/></Tile>
   {(A.radioArtists(game) as any[]).slice(0,4).map(n=><Tile key={n.id} size={tile} title={`${n.name} Radio`} onPress={()=>open({kind:'playlist',id:`radio:${n.id}`})}><PlaylistArt size={tile} h={hue(`r${n.id}`)} title="" photo={artistPhoto(game,String(n.id))}/></Tile>)}
  </Shelf>
  <SectionHead title={`${decade}s`}/>
  <Shelf>{genres.map(g=><Tile key={g} size={tile} title={`${g} Deep Cuts`} sub="Music" onPress={()=>open({kind:'playlist',id:`genre:${g}`})}><PlaylistArt size={tile} h={hue(`d${g}`)} title="Deep Cuts" big={`${decade}s`}/></Tile>)}</Shelf>
 </TabScroll>;
}

// ---------- New ----------
function NewTab({ctx}:{ctx:Ctx}){
 const {game,W,open}=ctx,y=new Date(game.date).getFullYear(),wide=W-60,tile=Math.round(W*.4);
 const ranking=(A.topArtists(game,'amusic') as any[]).slice(0,4);
 const fresh=releaseList(game).sort((a:any,b:any)=>released(game,b).getTime()-released(game,a).getTime()).slice(0,12);
 const genres=(A.SPOTIFY_GENRES as string[]);
 const eyebrows=['ARTIST OF THE WEEK','ON THE RISE','THE ONE TO WATCH','STILL CLIMBING'];
 return <TabScroll ctx={ctx} title="New">
  <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={wide+12} decelerationRate="fast" contentContainerStyle={{paddingHorizontal:20,gap:12,paddingTop:8}}>
   {ranking.map((a:any,i:number)=>{const profile=A.artistProfile(game,a.id,'amusic'),g=profile?.genre||'Pop';
    return <Tap key={String(a.id)} onPress={()=>open({kind:'artist',id:String(a.id)})} label={a.name} style={{width:wide}}>
     <Text style={st.eyebrow}>{eyebrows[i]}</Text>
     <Text numberOfLines={2} style={st.headline}>{i===0?`This week, ${a.name} was the sound of ${g}.`:`${a.name} keeps ${g} moving.`}</Text>
     <View style={{width:wide,height:wide*.66,borderRadius:10,overflow:'hidden',marginTop:10}}>
      <Image source={artistPhoto(game,String(a.id))} style={{width:wide,height:wide*.66}} resizeMode="cover"/>
      <Text translate={false} style={st.featureMark}>Music</Text>
      <Text style={st.featureTitle}>{i===0?'Artist of the Week':'Up Next'}</Text>
     </View>
    </Tap>;})}
  </ScrollView>
  <SectionHead title={`Best of ${y}`} more/>
  <Shelf>{genres.map(g=><Tile key={g} size={tile} title={`${g} Now: Best of ${y}`} sub={`Music ${g}`} onPress={()=>open({kind:'playlist',id:`best:${g}`})}><PlaylistArt size={tile} h={hue(`b${g}`)} title={`${g} Now`} big={String(y)}/></Tile>)}</Shelf>
  <SectionHead title="New Releases" more/>
  {fresh.length?<Shelf>{fresh.map((p:any)=><Tile key={p.id} size={tile} title={p.type==='Album'?p.name:`${p.name} - Single`} sub={leadName(game,p)} badge={explicit(p)} onPress={()=>open({kind:'album',id:p.id})}><Art item={artOf(p)} width={tile}/></Tile>)}</Shelf>:<Text style={st.empty}>No new releases this week.</Text>}
  <SectionHead title="Top Charts" more/>
  <Shelf>{COUNTRIES.map(c=><Tile key={c.code} size={tile} title={`Top 100: ${c.name}`} sub="Music" onPress={()=>open({kind:'playlist',id:`chart:${c.code}`})}><PlaylistArt size={tile} h={c.code==='global'?350:hue(`c${c.code}`)} title={`Top 100 ${c.name}`} big="100"/></Tile>)}</Shelf>
 </TabScroll>;
}

// ---------- Radio ----------
function RadioTab({ctx}:{ctx:Ctx}){
 const {game,W,open}=ctx,tile=Math.round(W*.4),top=pkgById(game,A.globalChart(game,'amusic')[0]?.id||'');
 return <TabScroll ctx={ctx} title="Radio">
  <View style={{paddingHorizontal:20,marginTop:8}}>
   <Text style={st.eyebrow}>LIVE · A MUSIC 1</Text>
   <Text numberOfLines={2} style={st.headline}>{top?`On air now: “${top.name}” by ${leadName(game,top)}.`:'The world is listening.'}</Text>
   <Tap onPress={()=>open({kind:'playlist',id:'hits'})} label="Listen live" style={{borderRadius:10,overflow:'hidden',marginTop:10}}>
    <LinearGradient colors={['#ff2d55','#a3123a','#2a0610']} start={{x:0,y:0}} end={{x:1,y:1}} style={{height:(W-40)*.56,justifyContent:'flex-end',padding:16}}>
     <View style={st.live}><Text style={st.liveText}>LIVE</Text></View>
     <Text style={{color:'#fff',fontSize:34,fontWeight:'900',letterSpacing:-1}}>Music 1</Text>
     <Text style={{color:'rgba(255,255,255,.8)',fontSize:15}}>Today's Hits, around the clock</Text>
    </LinearGradient>
   </Tap>
  </View>
  <SectionHead title="Stations for You"/>
  <Shelf>
   <Tile size={tile} title={`${game.player.name}'s Station`} onPress={()=>open({kind:'playlist',id:'station:me'})}><StationArt size={tile} h={345}/></Tile>
   <Tile size={tile} title="Discovery Station" onPress={()=>open({kind:'playlist',id:'station:discovery'})}><StationArt size={tile} h={255}/></Tile>
  </Shelf>
  <SectionHead title="Artist Radio"/>
  <Shelf>{(A.radioArtists(game) as any[]).slice(0,12).map(n=><Tile key={n.id} size={tile} title={`${n.name} Radio`} sub={n.genre} onPress={()=>open({kind:'playlist',id:`radio:${n.id}`})}><PlaylistArt size={tile} h={hue(`r${n.id}`)} title="" photo={artistPhoto(game,String(n.id))}/></Tile>)}</Shelf>
 </TabScroll>;
}

// ---------- Library ----------
function LibraryTab({ctx}:{ctx:Ctx}){
 const {game,W,open}=ctx,half=Math.floor((W-52)/2);
 const mine=[...game.packages.released].reverse().filter((p:any)=>p.type==='Album'||isSingle(game,p));
 const rows:[string,any,()=>void][]=[['Playlists','list',()=>open({kind:'playlist',id:'hits'})],['Artists','mic-outline',()=>open({kind:'artist',id:'player'})],['Albums','albums-outline',()=>open({kind:'playlist',id:'library'})],['Songs','musical-note-outline',()=>open({kind:'playlist',id:'library'})],['Made for You','person-outline',()=>open({kind:'playlist',id:'station:me'})]];
 return <TabScroll ctx={ctx} title="Library">
  <View style={{marginTop:6}}>{rows.map(([label,icon,go])=><Tap key={label} onPress={go} label={label} style={st.libRow}><Ionicons name={icon} size={24} color={RED} style={{width:34}}/><Text style={st.libLabel}>{label}</Text><Ionicons name="chevron-forward" size={18} color="#48484a"/></Tap>)}</View>
  <SectionHead title="Recently Added"/>
  {mine.length?<View style={{flexDirection:'row',flexWrap:'wrap',paddingHorizontal:20,gap:12}}>{mine.map((p:any)=><Tile key={p.id} size={half} title={p.name} sub={leadName(game,p)} badge={explicit(p)} onPress={()=>open({kind:'album',id:p.id})}><Art item={artOf(p)} width={half}/></Tile>)}</View>:<Text style={st.empty}>Release a song and it will be added to your library.</Text>}
 </TabScroll>;
}

// ---------- Search ----------
function SearchTab({ctx}:{ctx:Ctx}){
 const {game,W,open,play}=ctx,[q,setQ]=useState(''),half=Math.floor((W-52)/2);
 const term=q.trim().toLowerCase();
 const artists=term?[{id:'player',name:game.player.name},...game.npcs.filter((n:any)=>n.role==='Artiste')].filter((a:any)=>a.name.toLowerCase().includes(term)).slice(0,6):[];
 const songs=term?[...songsOf(game),...albumsOf(game)].filter((p:any)=>p.name.toLowerCase().includes(term)||artistsLine(game,p).toLowerCase().includes(term)).slice(0,20):[];
 const genres=(A.SPOTIFY_GENRES as string[]);
 return <TabScroll ctx={ctx} title="Search">
  <View style={st.searchBox}><Ionicons name="search" size={18} color={GREY}/><TextInput accessibilityLabel="Search" value={q} onChangeText={setQ} placeholder="Artists, Songs, Lyrics and More" placeholderTextColor={GREY} style={st.searchInput}/>{q?<Tap onPress={()=>setQ('')} label="Clear"><Ionicons name="close-circle" size={18} color={GREY}/></Tap>:null}</View>
  {term?<View style={{paddingHorizontal:20}}>
   {artists.map((a:any)=><Tap key={String(a.id)} onPress={()=>open({kind:'artist',id:String(a.id)})} label={a.name} style={st.resultRow}><Image source={artistPhoto(game,String(a.id))} style={{width:48,height:48,borderRadius:24}}/><View style={st.rowText}><Text style={st.rowTitle}>{a.name}</Text><Text style={st.rowSub}>Artist</Text></View><Ionicons name="chevron-forward" size={18} color="#48484a"/></Tap>)}
   {songs.map((p:any)=><Tap key={p.id} onPress={()=>p.type==='Album'?open({kind:'album',id:p.id}):play([p])} label={p.name} style={st.resultRow}><Art item={artOf(p)} width={48} radius={4}/><View style={st.rowText}><View style={{flexDirection:'row',alignItems:'center'}}><Text numberOfLines={1} style={[st.rowTitle,{flexShrink:1}]}>{p.name}</Text>{explicit(p)?<Explicit/>:null}</View><Text numberOfLines={1} style={st.rowSub}>{p.type==='Album'?'Album':'Song'} · {artistsLine(game,p)}</Text></View></Tap>)}
   {!artists.length&&!songs.length?<Text style={[st.empty,{paddingHorizontal:0}]}>No results for “{q.trim()}”.</Text>:null}
  </View>:<>
   <SectionHead title="Browse Categories"/>
   <View style={{flexDirection:'row',flexWrap:'wrap',paddingHorizontal:20,gap:12}}>
    {[...genres.map(g=>({id:`genre:${g}`,label:g,h:hue(`g${g}`)})),{id:'hits',label:'Hits',h:40},{id:'chart:global',label:'Charts',h:350},{id:'station:discovery',label:'Discovery',h:255}].map(c=><Tap key={c.id} onPress={()=>open({kind:'playlist',id:c.id})} label={c.label} style={{width:half,height:half*.62,borderRadius:10,overflow:'hidden'}}>
     <LinearGradient colors={[hsl(c.h,70,50),hsl((c.h+30)%360,70,36)]} start={{x:0,y:0}} end={{x:1,y:1}} style={{flex:1,justifyContent:'flex-end',padding:12}}><Text style={{color:'#fff',fontSize:18,fontWeight:'700'}}>{c.label}</Text></LinearGradient>
    </Tap>)}
   </View>
  </>}
 </TabScroll>;
}

// ---------- Song rows ----------
function SongRow({ctx,p,onPress,sub,first}:{ctx:Ctx;p:any;onPress:()=>void;sub:string;first?:boolean}){
 const on=ctx.nowId===p.id;
 return <Tap onPress={onPress} label={p.name} style={[st.songRow,on&&{backgroundColor:'#3a0f16'}]}>
  <Art item={artOf(p)} width={48} radius={4}/>
  <View style={[st.songText,!first&&{borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:LINE}]}>
   <View style={{flex:1}}><View style={{flexDirection:'row',alignItems:'center'}}><Text numberOfLines={1} style={[st.rowTitle,{flexShrink:1},on&&{color:RED}]}>{p.name}</Text>{explicit(p)?<Explicit/>:null}</View><Text numberOfLines={1} style={st.rowSub}>{sub}</Text></View>
   <Ionicons name="ellipsis-horizontal" size={20} color="#fff" style={{paddingHorizontal:12}}/>
  </View>
 </Tap>;
}
function PlayShuffle({onPlay,onShuffle,bg,tint}:{onPlay:()=>void;onShuffle:()=>void;bg:string;tint:string}){
 return <View style={{flexDirection:'row',gap:16,paddingHorizontal:20,marginTop:18}}>
  <Tap onPress={onPlay} label="Play" style={[st.bigButton,{backgroundColor:bg}]}><Ionicons name="play" size={20} color={tint}/><Text style={[st.bigButtonText,{color:tint}]}>Play</Text></Tap>
  <Tap onPress={onShuffle} label="Shuffle" style={[st.bigButton,{backgroundColor:bg}]}><Ionicons name="shuffle" size={22} color={tint}/><Text style={[st.bigButtonText,{color:tint}]}>Shuffle</Text></Tap>
 </View>;
}

// ---------- Artist ----------
function ArtistPage({ctx,id}:{ctx:Ctx;id:string}){
 const {game,W,open,play,close}=ctx,a=A.artistProfile(game,id==='player'?'player':Number(id),'amusic');
 const [starred,setStarred]=useState(false),{compact,onScroll}=useCompact(W*1.0-90);
 if(!a)return <View style={{flex:1}}><CompactBar title="" left={<CircleButton icon="chevron-back" label="Back" onPress={close}/>}/></View>;
 const all=releaseList(game).filter((p:any)=>id==='player'?p.isPlayerPackage:(p.collaborators||[]).some((c:any)=>String(c.id)===id)).sort((x:any,y:any)=>released(game,y).getTime()-released(game,x).getTime());
 const latest=all[0],top=a.topSongs.map((r:any)=>pkgById(game,r.id)).filter(Boolean),albums=all.filter((p:any)=>p.type==='Album'),singles=all.filter((p:any)=>p.type==='Studio Recording');
 const heroH=Math.round(W*1.0),colW=W-60,tile=Math.round(W*.4);
 const columns:any[][]=[];top.forEach((p:any,i:number)=>{if(i%3===0)columns.push([]);columns[columns.length-1].push(p);});
 const sub=(p:any)=>{const al=albumFor(game,p.id);return `${al?al.name:`${p.name} - Single`} · ${year(game,p)}`;};
 const similar=game.npcs.filter((n:any)=>n.role==='Artiste'&&n.genre===a.genre&&String(n.id)!==id).slice(0,8);
 return <View style={{flex:1}}>
  <ScrollView onScroll={onScroll} scrollEventThrottle={32} contentContainerStyle={{paddingBottom:DOCK}}>
   <View style={{width:W,height:heroH}}>
    <Image source={artistPhoto(game,id)} style={{width:W,height:heroH}} resizeMode="cover"/>
    <LinearGradient colors={['rgba(0,0,0,.35)','transparent','transparent','rgba(0,0,0,.65)']} locations={[0,.2,.6,1]} style={StyleSheet.absoluteFill}/>
    <View style={st.heroName}><Text numberOfLines={2} style={st.artistName}>{a.name}</Text><Tap onPress={()=>play(top)} label={`Play ${a.name}`} style={st.redPlay}><Ionicons name="play" size={22} color="#fff" style={{marginLeft:3}}/></Tap></View>
   </View>
   {latest?<Tap onPress={()=>open({kind:'album',id:latest.id})} label={latest.name} style={st.latest}>
    <Art item={artOf(latest)} width={W*.28} radius={8}/>
    <View style={{flex:1,marginLeft:16,justifyContent:'center'}}>
     <Text style={st.latestDate}>{released(game,latest).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}).toUpperCase()}</Text>
     <Text numberOfLines={2} style={st.latestTitle}>{titleOf(latest,tracksOf(game,latest).length)}</Text>
     <Text style={st.rowSub}>{tracksOf(game,latest).length} song{tracksOf(game,latest).length===1?'':'s'}</Text>
     <View style={st.addPill}><Ionicons name="add" size={20} color={RED}/><Text style={{color:RED,fontSize:16,fontWeight:'600'}}>Add</Text></View>
    </View>
   </Tap>:null}
   <SectionHead title="Top Songs" more/>
   {columns.length?<ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={colW+12} decelerationRate="fast" contentContainerStyle={{paddingLeft:20,paddingRight:20,gap:12}}>
    {columns.map((col,ci)=><View key={ci} style={{width:colW}}>{col.map((p:any,i:number)=><SongRow key={p.id} ctx={ctx} p={p} first={i===0} sub={sub(p)} onPress={()=>play(top,ci*3+i)}/>)}</View>)}
   </ScrollView>:<Text style={st.empty}>No songs yet.</Text>}
   {albums.length?<><SectionHead title="Albums" more/><Shelf>{albums.map((p:any)=><Tile key={p.id} size={tile} title={p.name} sub={String(year(game,p))} badge={explicit(p)} onPress={()=>open({kind:'album',id:p.id})}><Art item={artOf(p)} width={tile}/></Tile>)}</Shelf></>:null}
   {singles.length?<><SectionHead title="Singles & EPs" more/><Shelf>{singles.map((p:any)=><Tile key={p.id} size={tile} title={`${p.name} - Single`} sub={String(year(game,p))} badge={explicit(p)} onPress={()=>open({kind:'album',id:p.id})}><Art item={artOf(p)} width={tile}/></Tile>)}</Shelf></>:null}
   {id!=='player'?<><SectionHead title={`${a.name} Radio`}/><Shelf><Tile size={tile} title={`${a.name} Radio`} sub="Music" onPress={()=>open({kind:'playlist',id:`radio:${id}`})}><PlaylistArt size={tile} h={hue(`r${id}`)} title="" photo={artistPhoto(game,id)}/></Tile></Shelf></>:null}
   {similar.length?<><SectionHead title="Similar Artists" more/><Shelf>{similar.map((n:any)=><Tap key={n.id} onPress={()=>open({kind:'artist',id:String(n.id)})} label={n.name} style={{width:tile,alignItems:'center'}}><Image source={artistPhoto(game,String(n.id))} style={{width:tile,height:tile,borderRadius:tile/2}}/><Text numberOfLines={1} style={[st.tileTitle,{marginTop:8}]}>{n.name}</Text></Tap>)}</Shelf></>:null}
   <SectionHead title={`About ${a.name}`}/>
   <View style={[st.about,{marginHorizontal:20}]}><Text style={{color:'#fff',fontSize:15,lineHeight:21}} numberOfLines={4}>{a.name} makes {a.genre} that sounds like it was written at 3 a.m. and finished at sunrise. {a.isPlayer?'Your':'Their'} songs have reached {Math.round(a.listeners).toLocaleString('en-US')} monthly listeners.</Text>
    <Text style={st.aboutLabel}>FROM</Text><Text style={{color:'#fff',fontSize:15}}>{a.country||'—'}</Text>
    <Text style={st.aboutLabel}>GENRE</Text><Text style={{color:'#fff',fontSize:15}}>{a.genre}</Text>
   </View>
  </ScrollView>
  {compact?<CompactBar title={a.name} left={<CircleButton icon="chevron-back" label="Back" onPress={close} tint={RED} bg={LINE}/>} right={<><CircleButton icon={starred?'star':'star-outline'} label="Favourite" onPress={()=>setStarred(!starred)} tint={RED} bg={LINE}/><CircleButton icon="ellipsis-horizontal" label="More" tint={RED} bg={LINE}/></>}/>:
   <View style={st.floatButtons}><CircleButton icon="chevron-back" label="Back" onPress={close}/><View style={{flexDirection:'row',gap:12}}><CircleButton icon={starred?'star':'star-outline'} label="Favourite" onPress={()=>setStarred(!starred)}/><CircleButton icon="ellipsis-horizontal" label="More"/></View></View>}
 </View>;
}

// ---------- Album / single ----------
function AlbumPage({ctx,id}:{ctx:Ctx;id:string}){
 const {game,W,open,play,close}=ctx,p=pkgById(game,id),{compact,onScroll}=useCompact(W*.75);
 const [added,setAdded]=useState(false);
 if(!p)return <View style={{flex:1}}><CompactBar title="" left={<CircleButton icon="chevron-back" label="Back" onPress={close} tint={RED} bg="transparent"/>}/></View>;
 const tracks=tracksOf(game,p),title=titleOf(p,tracks.length),artist=leadName(game,p),aid=leadId(p),art=Math.round(Math.min(W*.66,340));
 const minutes=Math.max(1,Math.round(tracks.reduce((t:number,x:any)=>t+seconds(x.id),0)/60)),d=released(game,p),y=d.getFullYear();
 const label=p.isPlayerPackage?null:`${artist} Music Group`;
 const more=releaseList(game).filter((x:any)=>x.id!==p.id&&leadId(x)===aid).sort((a:any,b:any)=>released(game,b).getTime()-released(game,a).getTime()).slice(0,10);
 const like=releaseList(game).filter((x:any)=>x.genre===p.genre&&leadId(x)!==aid).sort((a:any,b:any)=>lastWeek(b)-lastWeek(a)).slice(0,10),tile=Math.round(W*.4);
 const h=hue(`a${p.id}`);
 const buttons=<><CircleButton icon={added?'checkmark':'add'} label="Add to library" onPress={()=>setAdded(!added)} tint={RED} bg={LINE}/><CircleButton icon="ellipsis-horizontal" label="More" tint={RED} bg={LINE}/></>;
 return <View style={{flex:1}}>
  <ScrollView onScroll={onScroll} scrollEventThrottle={32} contentContainerStyle={{paddingBottom:DOCK}}>
   <View style={{height:64}}/>
   <View style={{alignItems:'center'}}>
    <View style={{shadowColor:hsl(h,90,55),shadowOpacity:.55,shadowRadius:30,shadowOffset:{width:0,height:8},elevation:12,borderRadius:10}}><Art item={artOf(p)} width={art} radius={10}/></View>
    <Text numberOfLines={2} style={st.albumTitle}>{title}</Text>
    <Tap onPress={()=>aid&&open({kind:'artist',id:aid})} label={artist}><Text style={st.albumArtist}>{artist}</Text></Tap>
    <View style={{flexDirection:'row',alignItems:'center',marginTop:4}}><Text style={st.albumMeta}>{p.genre} · {y} · </Text><MaterialCommunityIcons name="waveform" size={14} color={GREY}/><Text style={st.albumMeta}> Lossless</Text></View>
   </View>
   <PlayShuffle bg={LINE} tint={RED} onPlay={()=>play(tracks)} onShuffle={()=>play(tracks,0,true)}/>
   <View style={{marginTop:22,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:LINE}}>
    {tracks.map((t:any,i:number)=>{const on=ctx.nowId===t.id;return <Tap key={t.id} onPress={()=>play(tracks,i)} label={t.name} style={[st.trackRow,on&&{backgroundColor:'#3a0f16'}]}>
     <View style={{width:20,alignItems:'center'}}>{on?<View style={st.nowDot}/>:null}</View>
     <Text style={[st.trackNo,on&&{color:RED}]}>{i+1}</Text>
     <View style={[st.trackText,i>0&&{borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:LINE}]}>
      <View style={{flex:1,flexDirection:'row',alignItems:'center'}}><Text numberOfLines={1} style={[st.trackName,{flexShrink:1},on&&{color:RED}]}>{t.name}</Text>{explicit(t)?<Explicit/>:null}</View>
      <Ionicons name="ellipsis-horizontal" size={20} color="#fff" style={{paddingHorizontal:20}}/>
     </View>
    </Tap>;})}
   </View>
   <View style={{paddingHorizontal:20,paddingTop:22,paddingBottom:28,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:LINE,marginLeft:20,paddingLeft:0}}>
    <Text style={st.footer}>{d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}</Text>
    <Text style={st.footer}>{tracks.length} song{tracks.length===1?'':'s'}, {minutes} minute{minutes===1?'':'s'}</Text>
    <Text style={st.footer}>℗ {y} {artist}{label?`, under exclusive license to ${label}`:''}</Text>
   </View>
   <View style={{backgroundColor:CARD,paddingBottom:24}}>
    {more.length?<><SectionHead title={`More by ${artist}`} more onPress={()=>aid&&open({kind:'artist',id:aid})}/><Shelf>{more.map((x:any)=><Tile key={x.id} size={tile} title={x.type==='Album'?x.name:`${x.name} - Single`} sub={String(year(game,x))} badge={explicit(x)} onPress={()=>open({kind:'album',id:x.id})}><Art item={artOf(x)} width={tile}/></Tile>)}</Shelf></>:null}
    {like.length?<><SectionHead title="You Might Also Like" more/><Shelf>{like.map((x:any)=><Tile key={x.id} size={tile} title={x.type==='Album'?x.name:`${x.name} - Single`} sub={leadName(game,x)} badge={explicit(x)} onPress={()=>open({kind:'album',id:x.id})}><Art item={artOf(x)} width={tile}/></Tile>)}</Shelf></>:null}
   </View>
  </ScrollView>
  {compact?<CompactBar title={title} left={<Tap onPress={close} label="Back" style={{padding:6}}><Ionicons name="chevron-back" size={30} color={RED}/></Tap>} right={buttons}/>:
   <View style={st.floatButtons}><Tap onPress={close} label="Back" style={{padding:4}}><Ionicons name="chevron-back" size={30} color={RED}/></Tap><View style={{flexDirection:'row',gap:12}}>{buttons}</View></View>}
 </View>;
}

// ---------- Playlist ----------
function PlaylistPage({ctx,id}:{ctx:Ctx;id:string}){
 const {game,W,play,close}=ctx,pl=useMemo(()=>playlist(game,id),[game,id]),{compact,onScroll}=useCompact(W*.9);
 const [more,setMore]=useState(false),[added,setAdded]=useState(false);
 const top=pl.songs[0],h=pl.h,heroH=Math.round(W*.86),dark=hsl(h,55,28),light=hsl(h,80,72);
 const station=id.startsWith('station')||id.startsWith('radio');
 return <View style={{flex:1}}>
  <ScrollView onScroll={onScroll} scrollEventThrottle={32} contentContainerStyle={{paddingBottom:DOCK}}>
   <LinearGradient colors={[hsl(h,75,52),hsl((h+12)%360,80,64),light]} locations={[0,.55,1]}>
    <View style={{width:W,height:heroH,alignItems:'center',justifyContent:'flex-end'}}>
     {station?<View style={{position:'absolute',top:70,width:W*.62,height:W*.62,borderRadius:12,overflow:'hidden'}}><StationArt size={W*.62} h={h}/></View>:<>
      {top?<View style={{position:'absolute',top:W*.18,width:W*.6,height:W*.6,borderRadius:W*.3,overflow:'hidden',opacity:.95}}><Art item={artOf(top)} width={W*.6}/></View>:null}
      {pl.big?<Text numberOfLines={1} adjustsFontSizeToFit style={[st.heroBig,{top:W*.2,fontSize:W*.27,width:W-40}]}>{pl.big}</Text>:null}
      <LinearGradient colors={['transparent',light]} style={[StyleSheet.absoluteFill,{top:'55%'}]}/>
     </>}
    </View>
    <View style={{alignItems:'center',paddingHorizontal:20}}>
     <Text numberOfLines={2} style={[st.plTitle,{color:'#111'}]}>{pl.title}</Text>
     <Text style={{color:'#111',fontSize:20,marginTop:2}}>{pl.curator}</Text>
     <Text style={{color:dark,fontSize:13,fontWeight:'600',marginTop:6}}>Updated {1+Math.floor(seed(`${id}${game.week}`)*6)}d ago</Text>
    </View>
    <PlayShuffle bg={hsl(h,55,58)} tint="#111" onPlay={()=>play(pl.songs)} onShuffle={()=>play(pl.songs,0,true)}/>
    <Tap onPress={()=>setMore(!more)} label="Description" style={{paddingHorizontal:20,paddingTop:16,paddingBottom:18}}>
     <View style={{flexDirection:'row',alignItems:'flex-end'}}><Text numberOfLines={more?undefined:2} style={{flex:1,color:dark,fontSize:16,lineHeight:22}}>{pl.blurb}</Text>{!more?<Text style={{fontWeight:'800',color:'#111',fontSize:15,marginLeft:8}}>MORE</Text>:null}</View>
    </Tap>
   </LinearGradient>
   {pl.songs.length?pl.songs.map((p:any,i:number)=><SongRow key={`${p.id}-${i}`} ctx={ctx} p={p} first={i===0} sub={artistsLine(game,p)} onPress={()=>play(pl.songs,i)}/>):<Text style={[st.empty,{marginTop:20}]}>No songs in this playlist yet.</Text>}
   {pl.songs.length?<Text style={[st.footer,{paddingHorizontal:20,marginTop:18}]}>{pl.songs.length} songs, {Math.round(pl.songs.reduce((t:number,x:any)=>t+seconds(x.id),0)/60)} minutes</Text>:null}
  </ScrollView>
  {compact?<CompactBar title={pl.title} left={<CircleButton icon="chevron-back" label="Back" onPress={close} tint={RED} bg={LINE}/>} right={<><CircleButton icon={added?'checkmark':'add'} label="Add to library" onPress={()=>setAdded(!added)} tint={RED} bg={LINE}/><CircleButton icon="ellipsis-horizontal" label="More" tint={RED} bg={LINE}/></>}/>:
   <View style={st.floatButtons}><CircleButton icon="chevron-back" label="Back" onPress={close}/><View style={{flexDirection:'row',gap:12}}><CircleButton icon={added?'checkmark':'add'} label="Add to library" onPress={()=>setAdded(!added)}/><CircleButton icon="ellipsis-horizontal" label="More"/></View></View>}
 </View>;
}

// Routes the rest of Classic can still open: a chart playlist or an artist page inside Music.
export function AMusicChart(props:P&{id:string}){return <AMusicApp {...props} start={{kind:'playlist',id:`chart:${props.id}`}}/>;}
export function AMusicArtist(props:P&{id:string}){return <AMusicApp {...props} start={{kind:'artist',id:props.id}}/>;}

const st=StyleSheet.create({
 closeApps:{flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingTop:6,alignSelf:'flex-start'},
 largeTitleRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:20,paddingTop:4,paddingBottom:6},
 largeTitle:{color:'#fff',fontSize:34,fontWeight:'800',letterSpacing:.2},
 me:{width:36,height:36,borderRadius:18,overflow:'hidden',alignItems:'center',justifyContent:'center'},meText:{color:'#fff',fontSize:15,fontWeight:'600'},
 sectionHead:{paddingHorizontal:20,marginTop:28,marginBottom:10},
 sectionTitle:{color:'#fff',fontSize:22,fontWeight:'700'},sectionSub:{color:GREY,fontSize:15,marginTop:2},
 tileTitle:{color:'#fff',fontSize:13,fontWeight:'500'},tileSub:{color:GREY,fontSize:13,marginTop:1},
 explicit:{backgroundColor:'#8e8e93',borderRadius:2,width:13,height:13,alignItems:'center',justifyContent:'center',marginLeft:6},explicitText:{color:'#000',fontSize:9,fontWeight:'800'},
 mark:{position:'absolute',top:6,right:8,color:'#fff',fontWeight:'800',letterSpacing:-.3},
 artTitle:{position:'absolute',color:'#fff',fontWeight:'800',letterSpacing:-.5},
 artBig:{position:'absolute',color:'#fff',fontWeight:'900',letterSpacing:-2,textAlign:'center'},
 pick:{borderRadius:14,overflow:'hidden',justifyContent:'flex-end'},
 pickTitle:{color:'#fff',fontSize:17,fontWeight:'700'},pickCurator:{color:'rgba(255,255,255,.92)',fontSize:17},
 pickBlurb:{color:'#fff',fontSize:15,textAlign:'center',paddingHorizontal:16,paddingBottom:18,lineHeight:21,position:'absolute',left:0,right:0,bottom:0},
 eyebrow:{color:GREY,fontSize:12,fontWeight:'600',letterSpacing:.4},
 headline:{color:'#fff',fontSize:20,lineHeight:26,marginTop:2},
 featureMark:{position:'absolute',top:12,alignSelf:'center',color:'#fff',fontWeight:'800',fontSize:14,textShadowColor:'rgba(0,0,0,.5)',textShadowRadius:6},
 featureTitle:{position:'absolute',top:30,alignSelf:'center',color:'#fff',fontWeight:'900',fontSize:30,letterSpacing:-.5,textShadowColor:'rgba(0,0,0,.5)',textShadowRadius:8},
 empty:{color:GREY,fontSize:15,paddingHorizontal:20},
 live:{position:'absolute',top:14,left:14,backgroundColor:'#fff',borderRadius:4,paddingHorizontal:6,paddingVertical:2},liveText:{color:RED,fontWeight:'800',fontSize:11},
 libRow:{flexDirection:'row',alignItems:'center',paddingHorizontal:20,height:50,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:LINE,marginLeft:0},
 libLabel:{flex:1,color:RED,fontSize:20},
 searchBox:{flexDirection:'row',alignItems:'center',backgroundColor:CARD,borderRadius:10,marginHorizontal:20,marginTop:6,paddingHorizontal:10,height:38,gap:6},
 searchInput:{flex:1,color:'#fff',fontSize:17,paddingVertical:0},
 resultRow:{flexDirection:'row',alignItems:'center',paddingVertical:8,gap:12},
 rowText:{flex:1},rowTitle:{color:'#fff',fontSize:17},rowSub:{color:GREY,fontSize:15,marginTop:2},
 songRow:{flexDirection:'row',alignItems:'center',paddingLeft:20,height:64},
 songText:{flex:1,flexDirection:'row',alignItems:'center',alignSelf:'stretch',marginLeft:14},
 bigButton:{flex:1,height:50,borderRadius:12,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
 bigButtonText:{fontSize:18,fontWeight:'600'},
 circle:{width:34,height:34,borderRadius:17,alignItems:'center',justifyContent:'center'},
 floatButtons:{position:'absolute',top:8,left:12,right:12,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 compactBar:{position:'absolute',top:0,left:0,right:0,height:54,paddingHorizontal:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:'rgba(28,28,30,.96)',borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:'#38383a',gap:6},
 compactTitle:{flex:1,color:'#fff',fontSize:17,fontWeight:'600',textAlign:'center'},
 heroName:{position:'absolute',left:20,right:20,bottom:16,flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between'},
 artistName:{flex:1,color:'#fff',fontSize:38,fontWeight:'800',letterSpacing:-.5,textShadowColor:'rgba(0,0,0,.4)',textShadowRadius:10},
 redPlay:{width:46,height:46,borderRadius:23,backgroundColor:RED,alignItems:'center',justifyContent:'center',marginLeft:12,marginBottom:4},
 latest:{flexDirection:'row',paddingHorizontal:20,marginTop:28},
 latestDate:{color:GREY,fontSize:12,fontWeight:'600',letterSpacing:.3},latestTitle:{color:'#fff',fontSize:17,marginTop:4},
 addPill:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',backgroundColor:LINE,borderRadius:18,paddingHorizontal:14,height:34,marginTop:8,gap:2},
 about:{backgroundColor:CARD,borderRadius:12,padding:16},aboutLabel:{color:GREY,fontSize:12,fontWeight:'600',marginTop:14,marginBottom:2},
 albumTitle:{color:'#fff',fontSize:20,fontWeight:'700',marginTop:22,textAlign:'center',paddingHorizontal:30},
 albumArtist:{color:RED,fontSize:20,marginTop:2,textAlign:'center'},
 albumMeta:{color:GREY,fontSize:13,fontWeight:'600'},
 trackRow:{flexDirection:'row',alignItems:'center',height:52},
 nowDot:{width:6,height:6,borderRadius:3,backgroundColor:GREY},
 trackNo:{width:30,color:GREY,fontSize:17,textAlign:'center'},
 trackText:{flex:1,flexDirection:'row',alignItems:'center',alignSelf:'stretch',marginLeft:10},
 trackName:{color:'#fff',fontSize:17},
 footer:{color:GREY,fontSize:15,lineHeight:22},
 heroBig:{position:'absolute',color:'#111',fontWeight:'900',textAlign:'center',letterSpacing:-3},
 plTitle:{fontSize:22,fontWeight:'700',textAlign:'center'},
 dock:{position:'absolute',left:0,right:0,bottom:0},
 mini:{flexDirection:'row',alignItems:'center',marginHorizontal:12,marginBottom:4,height:62,borderRadius:16,backgroundColor:'rgba(44,44,46,.97)',paddingLeft:9,paddingRight:6,shadowColor:'#000',shadowOpacity:.5,shadowRadius:12,shadowOffset:{width:0,height:4},elevation:10},
 miniTitle:{flex:1,color:'#fff',fontSize:16,marginLeft:12},
 miniButton:{width:48,height:48,alignItems:'center',justifyContent:'center'},
 tabBar:{flexDirection:'row',paddingTop:8},
 tabItem:{flex:1,alignItems:'center',gap:2},
 tabLabel:{fontSize:11,fontWeight:'500'},
});
