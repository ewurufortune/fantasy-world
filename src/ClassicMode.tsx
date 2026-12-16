import {useCallback,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {ActivityIndicator,Animated,Easing,FlatList,Image,Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Modal,publishNotice} from './classic/NoticeModal';
import {StatusBar} from 'expo-status-bar';
import {LinearGradient} from './RoundedLinearGradient';
import Text from './CampaignText';
import TextInput from './LocalizedTextInput';
import {GameButton} from './GameUI';
import {GlossyIcon,type GlossyIconName} from './GlossyIcon';
import {InsetView} from './SafeInsets';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Character from './Character';
import Cover,{setCustomCovers} from './MusicCover';
import {Hot100} from './MusicBusiness';
import {sound} from './audio';
import {tapHaptic} from './haptics';
import type {Appearance} from './character-types';
import {Achievements,DeluxeAlbum,Mail,AwardCeremony} from './classic/CareerScreens';
import {syncAwardStage} from '../strategy/classic-award-shows.js';
import {RecordLabel} from './classic/RecordLabel';
import {ProducingScreen} from './classic/Producing';
import {ImprintScreen} from './classic/Imprint';
import * as Career from '../strategy/classic-career.js';
import {BrowserApp,MetacriticHome,MetacriticList,MetacriticDetail} from './classic/ep1/BrowserApps';
import {PitchforkHome,PitchforkReview,PitchforkList} from './classic/ep1/PitchforkSite';
import {ForbesApp,ForbesProfile} from './classic/ep1/ForbesApp';
import {TravelApp} from './classic/ep1/TravelApp';
import {LuxuryStore,BrandsSite,TourSponsors,TourDocumentary} from './classic/LifestyleScreens';
import {ImdbHome,ImdbTitle,ImdbName} from './classic/ep1/ImdbApp';
import {loadClassic,saveClassic,clearClassic} from './classic/classic-store';
import {cityMapReady} from './classic/cities/preload';
import {CityHome} from './classic/CityScreens';
import {StarScreen} from './classic/StarScreens';
import {AppsHub} from './classic/ep1/AppsTab';
import {MessagesSheet,MessageBanner} from './classic/ep1/MessagesApp';
import * as Texts from '../strategy/classic-messages.js';
import {LifestyleDashboard} from './classic/LifestyleDashboard';
import {PlayerFaceProvider} from './classic/ep1/kit';
import {XApp} from './classic/ep1/XApp';
import {requestReviewOnce} from './store-review';
import {TikTokApp} from './classic/ep1/TikTokApp';
import {SpotifyApp,ArtistPage,SpotifyChart,PlaylistPage,RadioPage} from './classic/ep1/SpotifyApp';
import {AMusicApp,AMusicChart,AMusicArtist} from './classic/ep1/AMusicApp';
import {YouTubeApp,VideoPage,ChannelPage} from './classic/ep1/VideoTourApps';
import {TicketMasterApp,TicketEvent,TicketSeats,MyTickets,TicketArtist} from './classic/ep1/TicketMasterApp';
import {InstagramApp,InstagramProfile,InstagramPost} from './classic/ep1/InstagramApp';
import * as Star from '../strategy/classic-star.js';
import * as PR from '../strategy/classic-promo.js';
import {SpotlightHub,SpotlightModal,queueSpotlight} from './classic/spotlight';
import * as Moments from '../strategy/classic-chart-moments.js';
import {ChartReveal} from './classic/charts/ChartReveal';
import {ChartRunCard,ChartRunScreen} from './classic/charts/ChartRun';
import {FirstWeekCard,FirstWeekScreen} from './classic/charts/FirstWeek';
import {PlaqueCeremony} from './classic/charts/Plaques';
import {PitchScenes} from './classic/PitchScenes';
import {OfferDMs} from './classic/ep1/OfferDMs';
import {SocialDeals} from './classic/ep1/SocialPosting';
import {DmBanner,dmBannerFor} from './classic/DmBanner';
import {TierMoment} from './classic/TierMoment';
import {useMomentsHeld} from './classic/moment-gate';
import * as Tiers from '../strategy/classic-tier-moments.js';
import * as Paths from '../strategy/classic-paths.js';
import {CareerPathsScreen,CareerPathScreen,PathMoment} from './classic/CareerPaths';
import TourBooking from './classic/TourBooking';
import {SongBooking,AlbumBooking,VideoBooking} from './classic/StudioBooking';
import {OperationBooking} from './classic/OperationBooking';
import {ProjectTopBar,ProjectHero,Credits,PrimaryAction,ReleasePlanner,ActionTiles,QuietRow,QuietGroup,SectionTitle,musicFacts,kindLabel,type Tile,type Fact} from './classic/ProjectDetail';
import {Ionicons} from '@expo/vector-icons';
import {BackArrow,C,clone,num,usd,short,dateLabel,idle,s,Stat,Chip,Chips,Section,Card,Field,Stepper,Empty,Missing,PackageRow,detailRoute,SegmentedTabs,type Route,type Act,type P} from './classic/ui';
import {weekLabel,WeekLabel} from '../strategy/classic-dates.js';
import StoreScreen from './purchases/StoreScreen';
import type {DeliveryTarget} from './purchases/fulfillment';
import {usePremium} from './purchases/premium-access';
import {slotLocked} from '../strategy/classic-premium.js';
import {useViceFonts,V,F} from './classic/vice/theme';
import MorningInvoice,{hasInvoice} from './classic/vice/MorningInvoice';
import {isVice} from '../strategy/classic-vice.js';
import {PlatformApp} from './classic/vice/PlatformApp';
import {StreamHub} from './classic/vice/StreamHub';
import StreetStanding from './classic/vice/StreetStanding';
import {WeeklyShowcase} from './classic/WeeklyShowcase';
import {defaultAppearance} from './character.mjs';
import {pickShowcase} from '../strategy/classic-stream-showcase.js';
import * as OpsModule from '../strategy/classic-operations.js';
const Ops:any=OpsModule;


// Classic mode: Essential Popstar 1's screens and rules (strategy/classic.js) drawn with Popstar 2's UI.

/** Puts the player's own photo on a release (or takes it off, back to the game's cover). */
const coverSetter=(act:Act,id:string)=>(cover:string|null)=>act(g=>{const x=C.findPackage(g,id);if(!x)return;if(cover)x.cover=cover;else delete x.cover;},cover?'Cover updated.':'Back to the default cover.');
/** Every cover the player picked, by release id, for screens that draw a cover from just an id. */
function syncCustomCovers(game:any){const m=new Map<string,string>();for(const p of [...(game.packages?.released||[]),...(game.packages?.unreleased||[])])if(p?.cover&&p.isPlayerPackage!==false)m.set(String(p.id),p.cover);setCustomCovers(m);}

// A tier check never stops the change it follows.
function observeTier(s:any){try{Tiers.observe(s);}catch{/* the moment is skipped, the game goes on */}}
export default function ClassicMode({slot=0,name,profile,appearance:startLook,origin,onBack}:{slot?:number;name:string;profile?:any;appearance?:Appearance;origin?:{id:string;age:number}|null;onBack:()=>void}){
 const insets=useSafeAreaInsets();
 useViceFonts();
 const [game,setGame]=useState<any>(null),[error,setError]=useState(''),[toast,setToastText]=useState(''),[noticeTick,setNoticeTick]=useState(0);
 const [stack,setStack]=useState<Route[]>([{name:'home'}]),[report,setReport]=useState<any>(null),[moment,setMoment]=useState<'reveal'|'plaques'|'spotlight'|'showcase'|'standing'|'invoice'|null>(null),[spot,setSpot]=useState(0),[show,setShow]=useState(0),[busy,setBusy]=useState(false),[pitches,setPitches]=useState<any[]|null>(null),[confirmRestart,setConfirmRestart]=useState(false);
 const writes=useRef(Promise.resolve());
 // Premium (one membership for every mode) opens the cities abroad; the Classic store sells cash for this career.
 const [premium,recheckPremium]=usePremium(),[storeOpen,setStoreOpen]=useState(false);
 const gameRef=useRef<any>(null);gameRef.current=game;
 // The look the career pictures you with: the save's own once the glam room has changed it, else the one you came in with.
 // Every action clones the save, so the look is keyed by its contents to keep one object while it stays the same.
 const savedLook=game?.playerIdentity?.appearance,lookKey=savedLook?JSON.stringify(savedLook):'';
 const appearance:Appearance|undefined=useMemo(()=>savedLook||startLook,[lookKey,startLook]);// eslint-disable-line react-hooks/exhaustive-deps
 // Covers the first frames after the save opens, until the map has painted (capped, so it can never hang).
 const [mapShown,setMapShown]=useState(false),showMap=useCallback(()=>setMapShown(true),[]);
 useEffect(()=>{if(!game||mapShown)return;const t=setTimeout(showMap,2500);return()=>clearTimeout(t);},[!!game,mapShown]);
 // Ask for a store rating as soon as the map first shows; requestReviewOnce only ever asks once per install.
 useEffect(()=>{if(game&&mapShown)requestReviewOnce();},[!!game,mapShown]);
 // Every new notice restarts the clock, even when it repeats the text already showing.
 const setToast=(t:string)=>{setToastText(t);if(t)setNoticeTick(n=>n+1);};
 const dismissNotice=useCallback(()=>{setError('');setToastText('');},[]);
 // Results and errors above the map clear themselves after a few seconds (longer text gets a little longer to read); tapping still clears at once.
 // The awards stage's big screen names this week's show (location-signs reads it while drawing scenes).
 if(game)syncAwardStage(game);
 if(game)syncCustomCovers(game);
 useEffect(()=>()=>setCustomCovers(new Map()),[]);
 const notice=error||toast,ready=!!game;
 // Sheets drawn as Modals (a place's tray, the opportunities list, the phone apps) cover the notice below, so they draw it again on top.
 useEffect(()=>{publishNotice({error,toast,dismiss:dismissNotice});},[error,toast]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>()=>publishNotice({error:'',toast:'',dismiss:()=>{}}),[]);
 useEffect(()=>{if(!notice||!ready)return;const ms=/^Welcome to /.test(notice)?3000:Math.min(7000,3500+Math.max(0,notice.length-60)*40);const t=setTimeout(()=>{if(error)setError(c=>c===notice?'':c);else setToastText(c=>c===notice?'':c);},ms);return()=>clearTimeout(t);},[notice,noticeTick,ready]);
 useEffect(()=>{let alive=true;loadClassic(slot).then(raw=>{let s;try{s=raw?C.normalizeClassic(raw):null;}catch{s=null;}const created=!s;if(!s)s=C.createClassicGame({name});C.setClassicName(s,name);
  // A new game takes the backstory and age picked after the customizer. A save opened for the first time since Career Paths
  // arrived catches up quietly: goals already earned tick and pay, without a stack of chapter moments on the first screen.
  if(created&&origin){try{PT.applyOrigin(s,origin.id,origin.age);}catch{}}
  const firstLook=!s.paths;PT.observePaths(s);if(firstLook&&!created)s.paths.queue=s.paths.queue.filter((m:any)=>m.kind==='path');
  if(profile&&startLook)s.playerIdentity=JSON.parse(JSON.stringify({profile:{...profile,created:true},appearance:(s.restyle?.looks&&s.playerIdentity?.appearance)||startLook}));observeTier(s);void saveClassic(slot,s);
  // The loading screen stays up until the city map's art is fetched, so the map appears finished, not half drawn.
  const game=s;void cityMapReady((Star as any).cityOf(game).id).then(()=>{if(alive)setGame(game);});}).catch(()=>{if(alive)setError('Could not load your Career Mode save. Return home and retry.');});return()=>{alive=false;};},[name,slot]);
 // Saves are 1-2 MB of JSON, so each change is serialised once and handed to the file as is. Changes made while a write
 // is still waiting share that write: it saves the newest state, and the in-between ones (already replaced) are skipped.
 const pending=useRef<{s:any;raw:string}|null>(null);
 function persist(s:any){const waiting=!!pending.current;pending.current={s,raw:JSON.stringify(s)};if(waiting)return;
  writes.current=writes.current.then(()=>{const next=pending.current;pending.current=null;if(next)return saveClassic(slot,next.s,next.raw);}).catch(()=>setError('Could not save. Keep the app open and try again.'));}
 // Cash bought in the Classic store goes into this career, in dollars (a $30K pack is $30,000).
 const cashTarget=useMemo<DeliveryTarget>(()=>({load:async()=>gameRef.current?clone(gameRef.current):null,save:async(s:any)=>{gameRef.current=s;setGame(s);persist(s);await writes.current;},credit:(g:any,thousands:number)=>{g.player.money=(Number(g.player.money)||0)+thousands*1000;}}),[]);// eslint-disable-line react-hooks/exhaustive-deps
 const openStore=()=>{tapHaptic();setStoreOpen(true);};
 const closeStore=()=>{setStoreOpen(false);void recheckPremium();};
 // Every change runs on a copy, so a rejected action never leaves half-applied state.
 const act:Act=(change,ok)=>{if(!game)return;const s=clone(game);try{const result=change(s);observeTier(s);const ticked=PT.observePaths(s);setError('');setGame(s);persist(s);const line=ticked.length&&!viceSave(s)?tickedLine(ticked):'';if(ok)setToast(typeof ok==='string'?(line?`${ok}\n${line}`:ok):line);else if(line)setToast(line);return result??true;}catch(e:any){setError(String(e?.message||e));setToast('');setNoticeTick(n=>n+1);sound('ui-click');return undefined;}};
 const route=stack[stack.length-1],go=(r:Route)=>{setError('');setToast('');setStack([...stack,r]);},back=()=>{setError('');setToast('');setStack(stack.length>1?stack.slice(0,-1):stack);},tab=(name:string)=>{setError('');setToast('');setStack([{name}]);};
 // Tabs: matte line icons on graphite. The open tab turns warm white with a red tally dot under it (vice/theme.ts).
 // One tab in the floating dock. The chosen one gets a soft blue box; the rest are grey icons with labels.
 const tabButton=(t:{id:string;label:string;icon:any})=>{const on=route.name===t.id;const unread=t.id==='apps'&&game?(Texts as any).unread(game):0;return <Pressable key={t.id} accessibilityRole="tab" accessibilityState={{selected:on}} accessibilityLabel={unread>0?`${t.label}, ${unread} unread`:t.label} onPress={()=>{if(!on)sound('ui-click');tapHaptic('selection');tab(t.id);}} style={({pressed})=>[vs.tab,on&&vs.tabOn,pressed&&!on&&{backgroundColor:V.water}]}><View><Image source={DOCK[t.id]} accessible={false} style={[vs.tabImg,!on&&vs.tabImgOff]}/>{unread>0?<View style={vs.badge}><Text style={vs.badgeText}>{unread}</Text></View>:null}</View><Text numberOfLines={1} style={[vs.tabText,on&&{color:V.cyan}]}>{t.label}</Text></Pressable>;};
 // After the week: the chart reveal, then any new plaques, then each spotlight moment (release day, radio, a sell-out,
 // Wrapped …) full screen, one after another. The weekly summary tray waits underneath and opens when the last one closes.
 function nextWeek(){if(busy)return;setBusy(true);setTimeout(()=>{const r=act(s=>{const out=C.nextWeek(s);Moments.recordWeek(s,out);const spotlight=queueSpotlight(s,out);const showcase=viceSave(s)?pickShowcase(s,out):null;return {...out,spotlight,showcase};});setBusy(false);if(r){setReport(r);setSpot(0);setShow(0);setMoment(firstMoment(r,'reveal'));}},30);}
 // The next full-screen moment from `from` on, or null (the tray) when there are none left.
 // Vice City ends the sequence with where your operations stand against the city (rank, movement, rivals), then the
 // morning after: what they paid, as a day-side invoice.
 // Streamer Life's weekly showcase (the week's big moments as scenes) plays after any spotlight, before the report.
 function firstMoment(r:any,from:'reveal'|'plaques'|'spotlight'|'showcase'|'standing'|'invoice'){const m=r?.moments,order=['reveal','plaques','spotlight','showcase','standing','invoice'] as const;
  for(const k of order.slice(order.indexOf(from))){if(k==='reveal'&&m?.reveal)return k;if(k==='plaques'&&m?.plaques?.length)return k;if(k==='spotlight'&&r?.spotlight?.length)return k;if(k==='showcase'&&r?.showcase?.scenes?.length)return k;// Going Live has no Street Ledger week: the Twitch and YouTube rankings live in the Live tab.
   if(k==='invoice'&&hasInvoice(r,gameRef.current))return k;}
  sound('menu-open');return null;}
 function afterReveal(){setMoment(firstMoment(report,'plaques'));}
 function afterPlaques(wall=false){const keys=(report?.moments?.plaques||[]).map((x:any)=>x.key);act(s=>Moments.markPlaquesSeen(s,keys));if(wall){setMoment(null);setReport(null);go({name:'achievements'});}else setMoment(firstMoment(report,'spotlight'));}
 function afterInvoice(grow=false){setMoment(null);sound('menu-open');if(grow){setReport(null);tab('live');}}
 function afterSpotlight(){const next=spot+1;if(next<(report?.spotlight?.length||0))setSpot(next);else setMoment(firstMoment(report,'showcase'));}
 function afterShowcase(){const next=show+1;if(next<(report?.showcase?.scenes?.length||0))setShow(next);else setMoment(firstMoment(report,'standing'));}
 function afterStanding(ledger=false){if(ledger){setMoment(null);setReport(null);go({name:mainApp(game)});}else setMoment(firstMoment(report,'invoice'));}
 async function restart(){setConfirmRestart(false);if(slotLocked(slot,premium)){setError('Starting a new career in this save slot needs Premium. Slot 1 is free.');return;}await writes.current;await clearClassic(slot);const s=C.createClassicGame({name});observeTier(s);PT.observePaths(s);setGame(s);persist(s);setReport(null);setStack([{name:'home'}]);}
 // Reaching a new tier (E-list, D-list, C-list …) can happen after anything, so every change is checked here and the moment is
 // queued in the save. It shows once nothing else is on screen: the week's reveal, report and calls, a scene, a frame
 // or a level-up all go first. The short wait lets a moment that opens straight after an action claim the screen.
 const held=useMomentsHeld(),tier=game?Tiers.pending(game):null,[tierOpen,setTierOpen]=useState(false);
 const tierClear=!!tier&&mapShown&&!busy&&!report&&!moment&&!pitches&&!confirmRestart&&!held;
 useEffect(()=>{if(!tierClear||tierOpen)return;const t=setTimeout(()=>setTierOpen(true),650);return()=>clearTimeout(t);},[tierClear,tierOpen]);
 // Texts that came in with the week drop down as a phone notification once the week's screens are done.
 const [bannerSeen,setBannerSeen]=useState(-1),[textsOpen,setTextsOpen]=useState<string|null>(null);
 const banner=game?.messages?.banner&&game.messages.banner.week===game.week&&bannerSeen!==game.week&&mapShown&&!busy&&!report&&!moment&&!pitches&&!tierOpen&&!held?game.messages.banner:null;
 // Offers that came in as a DM drop down as that app's notification once the week's screens and calls are done.
 const [dmWeek,setDmWeek]=useState(-1),[dmLast,setDmLast]=useState<any>(null);
 useEffect(()=>{if(report?.star)setDmLast({week:game?.week,calls:[...(report.star.calls||[]),...(report.star.nudges||[])]});},[report]);// eslint-disable-line react-hooks/exhaustive-deps
 // Fantasy World has no Instagram or TikTok, so no DM notification ever drops down in the Realms.
 const dmBanner=game&&!viceSave(game)&&dmLast&&dmLast.week===game.week&&dmWeek!==game.week&&mapShown&&!busy&&!report&&!moment&&!pitches&&!tierOpen&&!held&&!banner?dmBannerFor(dmLast.calls):null;
 const bannerLayer=<>
  <DmBanner banner={dmBanner} onClose={()=>setDmWeek(game?.week??-1)} onOpen={(app,key)=>{setDmWeek(game.week);go({name:'dms',id:`${app}:${key}`});}}/>
  <MessageBanner banner={banner} onClose={()=>setBannerSeen(game?.week??-1)} onOpen={id=>{setBannerSeen(game.week);setTextsOpen(id);}}/>
  {game?<MessagesSheet game={game} act={act} visible={!!textsOpen} start={textsOpen} onClose={()=>setTextsOpen(null)}/>:null}
 </>;
 // Finishing a path chapter, or a whole path, waits its turn the same way, after any tier moment.
 const pathMoment=game&&!viceSave(game)?PT.pendingMoment(game):null,[pathOpen,setPathOpen]=useState(false);
 const pathClear=!!pathMoment&&mapShown&&!busy&&!report&&!moment&&!pitches&&!confirmRestart&&!held&&!tier&&!tierOpen;
 useEffect(()=>{if(!pathClear||pathOpen)return;const t=setTimeout(()=>setPathOpen(true),700);return()=>clearTimeout(t);},[pathClear,pathOpen]);
 const storeLayer=<Modal notices={false} visible={storeOpen} animationType="slide" onRequestClose={closeStore}>{storeOpen?<StoreScreen page="classic" target={cashTarget} saveName={game?.player?.name} onBack={closeStore}/>:null}</Modal>;
 const tierLayer=<>
  {tierOpen&&tier?<TierMoment key={`${tier.kind}${tier.rank}${tier.week}`} moment={tier as any} onClose={()=>{setTierOpen(false);act(s=>Tiers.dismiss(s));}}/>:null}
  {pathOpen&&pathMoment?<PathMoment key={`${pathMoment.path}${pathMoment.chapter}${pathMoment.week}`} game={game} moment={pathMoment} onClose={()=>{setPathOpen(false);act(s=>PT.dismissMoment(s));}}/>:null}
 </>;
 if(!game)return <LinearGradient colors={[V.midnight,V.water]} style={s.loading}><ActivityIndicator color={V.pink}/><Text style={[s.body,{color:V.chrome,fontFamily:F.body}]}>{error||'Opening your channel…'}</Text><GameButton compact label="Home" onPress={onBack}/></LinearGradient>;
 const st=C.classicStatus(game),root=stack.length===1,star=(Star as any).starStatus(game);
 // Fantasy World has no social media or phone apps: an old save or a stray link to one of them opens the Realms map.
 const shut=viceSave(game)&&SOCIAL_ROUTES.has(route.name);
 const page=(()=>{const p={game,act,go,back,setToast};switch(shut?'home':route.name){
  case 'home':return <CityHome {...p} onPremium={openStore} hold={busy||!!report||!!moment||!!pitches||tierOpen||!mapShown} onMapShown={showMap} appearance={appearance} name={st.name} extra={<HomeExtras game={game} act={act} setToast={setToast}/>}/>;
  case 'star':return <StarScreen {...p} appearance={appearance} name={st.name}/>;
  case 'apps':return <AppsHub {...p}/>;
  case 'lifestyle':return <LifestyleDashboard {...p} onStore={openStore}/>;
  case 'career':return <CareerHub game={game} go={go}/>;
  case 'operations':case 'live':return <StreamHub {...p}/>;
  case 'createTrack':return <SongBooking {...p}/>;
  case 'track':return <TrackActions {...p} id={route.id!}/>;
  case 'collaborators':return <Collaborators {...p} id={route.id!}/>;
  case 'marketing':case 'promote':return <Promote {...p} id={route.id!}/>;
  case 'createAlbum':return <AlbumBooking {...p}/>;
  case 'album':return <AlbumActions {...p} id={route.id!}/>;
  case 'createVideo':return <VideoBooking {...p}/>;
  case 'video':return <VideoActions {...p} id={route.id!}/>;
  case 'createTour':return <TourBooking {...p}/>;
  case 'tour':return <TourActions {...p} id={route.id!}/>;
  case 'releases':return <Releases {...p}/>;
  case 'billboard':return <Billboard game={game} back={back}/>;
  // The old Rankings app: its boards live in the platform apps now, so it opens the one you go live on.
  case 'ledger':return <PlatformApp key={game.stream?.platform} {...p} id={game.stream?.platform||'twitch'}/>;
  case 'twitch':case 'kick':case 'ytchannel':return <PlatformApp key={route.name} {...p} id={route.name==='ytchannel'?'youtube':route.name as any}/>;
  case 'achievements':return <Achievements {...p}/>;
  case 'paths':return <CareerPathsScreen {...p}/>;
  case 'path':return <CareerPathScreen {...p} id={route.id!}/>;
  case 'deluxe':return <DeluxeAlbum {...p}/>;
  case 'label':return <RecordLabel {...p}/>;
  case 'produce':return <ProducingScreen {...p}/>;
  case 'imprint':return <ImprintScreen {...p} onPremium={openStore}/>;
  case 'mail':return <Mail {...p}/>;
  case 'x':return <XApp {...p}/>;
  case 'tiktok':return <TikTokApp {...p}/>;
  case 'instagram':return <InstagramApp {...p}/>;
  case 'dms':return <OfferDMs {...p} id={route.id!}/>;
  case 'socialDeals':return <SocialDeals {...p} id={route.id||'instagram'}/>;
  case 'igProfile':return <InstagramProfile {...p} id={route.id!}/>;
  case 'igPost':return <InstagramPost {...p} id={route.id!}/>;
  case 'spotify':return <SpotifyApp {...p}/>;
  case 'artist':return <ArtistPage {...p} id={route.id!}/>;
  case 'chart':return <SpotifyChart {...p} id={route.id!}/>;
  case 'amchart':return <AMusicChart {...p} id={route.id!}/>;
  case 'amartist':return <AMusicArtist {...p} id={route.id!}/>;
  case 'playlist':return <PlaylistPage {...p} id={route.id!}/>;
  case 'radio':return <RadioPage {...p} id={route.id!}/>;
  case 'amusic':return <AMusicApp {...p}/>;
  case 'youtube':return <YouTubeApp {...p}/>;
  case 'videoPage':return <VideoPage {...p} id={route.id!}/>;
  case 'channel':return <ChannelPage {...p}/>;
  case 'ticketmaster':return <TicketMasterApp {...p}/>;
  case 'tmEvent':return <TicketEvent {...p} id={route.id!}/>;
  case 'tmSeats':return <TicketSeats {...p} id={route.id!}/>;
  case 'tmTickets':return <MyTickets {...p}/>;
  case 'tmArtist':return <TicketArtist {...p} id={route.id!}/>;
  case 'browser':return <BrowserApp {...p}/>;
  case 'forbes':return <ForbesApp {...p}/>;
  case 'travel':return <TravelApp {...p} onPremium={openStore} onLanded={()=>tab('home')}/>;
  case 'forbesProfile':return <ForbesProfile {...p} id={route.id!}/>;
  case 'pitchfork':return <PitchforkHome {...p}/>;
  case 'pfReview':return <PitchforkReview {...p} id={route.id!}/>;
  case 'pfList':return <PitchforkList {...p} id={route.id!}/>;
  case 'metacritic':return <MetacriticHome {...p}/>;
  case 'mcList':return <MetacriticList {...p} id={route.id!}/>;
  case 'release':return <MetacriticDetail {...p} id={route.id!}/>;
  case 'brands':case 'brand':return <BrandsSite {...p} onClose={back}/>;
  case 'luxury':return <LuxuryStore {...p} start={route.id==='collection'?'collection':undefined} onClose={back}/>;
  case 'imdb':return <ImdbHome {...p}/>;
  case 'imdbTitle':return <ImdbTitle {...p} id={route.id!}/>;
  case 'imdbName':return <ImdbName {...p} id={route.id!}/>;
  case 'spotlight':return <SpotlightHub game={game} back={back}/>;
  case 'chartRun':return <ChartRunScreen game={game} id={route.id!} back={back}/>;
  case 'firstWeek':return <FirstWeekScreen game={game} id={route.id!} back={back}/>;
  default:return null;}})();
 // The phone apps draw you with your photo or, without one, a snapshot of your character next to the celebrities' faces.
 const screen=<PlayerFaceProvider name={game.player?.name||st.name} appearance={appearance}>{page}</PlayerFaceProvider>;
 // Popstar 1's apps fill the phone with their own chrome, as they did there.
 // TikTok's DMs stay white; Instagram's are dark like the app.
 const bleed=route.name==='dms'&&String(route.id||'').startsWith('tiktok')?{bg:'#fff',light:true}:route.name==='socialDeals'&&route.id==='tiktok'?{bg:'#fff',light:true,edge:true}:FULL_BLEED[route.name];
 if(bleed)return <View style={{flex:1,backgroundColor:bleed.bg}}>
  <StatusBar style={bleed.light?'dark':'light'}/>
  {/* An edge-to-edge app (TikTok) runs its feed under the status bar and pads its own screens. */}
  <InsetView edges={bleed.edge?['left','right']:['top','left','right']} style={{flex:1}}>
   <View style={[s.frame,{maxWidth:bleed.wide?undefined:760}]}>{screen}</View>
   {error||toast?<Pressable onPress={()=>{setError('');setToast('');}} style={[error?s.error:s.result,{position:'absolute',top:56,left:0,right:0,zIndex:50}]}><Text accessibilityRole={error?'alert':undefined} style={error?s.errorText:s.resultBody}>{error||toast}</Text></Pressable>:null}
  </InsetView>
  {tierLayer}
  {storeLayer}
 </View>;
 const full=FULL_SCREEN.has(route.name),notices=<>
   {error?<Pressable onPress={()=>setError('')} style={s.error}><Text accessibilityRole="alert" style={s.errorText}>{error}</Text></Pressable>:null}
   {toast&&!error?<Pressable onPress={()=>setToast('')} style={s.result}><Text style={s.resultBody}>{toast}</Text></Pressable>:null}
  </>;
 // Screens that never spend money or energy fill the screen without the header; each one closes from its own top bar.
 // Brands is a dark studio site; Shopping (Aurelle) keeps its ivory pages.
 const studio=route.name==='brands'||route.name==='brand';
 if(full)return <View style={{flex:1,backgroundColor:studio?'#121110':'#fbf8f4'}}>
  <StatusBar style={studio?'light':'dark'}/>
  <View style={{height:Platform.OS==='web'?0:insets.top,backgroundColor:studio?'#0b0b0a':'#efe8f1'}}/>
  <View style={{flex:1,paddingLeft:insets.left,paddingRight:insets.right,paddingBottom:Platform.OS==='web'?0:insets.bottom}}>
   <View style={[s.frame,{maxWidth:900}]}>{screen}</View>
   <View pointerEvents="box-none" style={{position:'absolute',left:0,right:0,bottom:Math.max(8,insets.bottom)}}>{notices}</View>
  </View>
  {tierLayer}
  {storeLayer}
 </View>;
 return <View style={[s.root,{backgroundColor:V.midnight},Platform.OS!=='web'&&{paddingTop:Math.max(48,insets.top+6),paddingBottom:Math.max(20,insets.bottom)}]}>
  <StatusBar style="dark"/>
  <View style={s.frame}>
   {/* Home: the map fills the screen and the header card and dock float over it. Other tabs: the card sits on top, the dock still floats. */}
   {/* The name card shows on Home (over the map) and on screens opened from a tab; the other tabs start straight with their page. */}
   {VIEW_ONLY.has(route.name)||(root&&route.name!=='home')?null:<View style={[vs.card,route.name==='home'&&vs.cardFloat]}>
    <Pressable accessibilityRole="button" accessibilityLabel={root?'Main menu':'Back'} hitSlop={8} onPress={()=>{tapHaptic();(root?onBack:back)();}} style={({pressed})=>[vs.round,pressed&&{opacity:.6}]}>{root?<Ionicons name="grid-outline" size={16} color={V.moon}/>:<Ionicons name="chevron-back" size={18} color={V.moon}/>}</Pressable>
    <View style={{flex:1}}><Text numberOfLines={1} style={vs.brand}>{`${st.name}, ${st.age}`}</Text><Text numberOfLines={1} style={vs.date}>{weekLabel(game,game.week)}</Text></View>
    <Pressable accessibilityRole="button" accessibilityLabel={`${st.money<0?`In debt by ${usd(-st.money)}`:`Money ${usd(st.money)}`}. Open the store`} onPress={openStore} style={({pressed})=>[vs.chip,{backgroundColor:st.money<0?'#F3D9CF':'#F1E3BC'},pressed&&{opacity:.7}]}><Text style={[vs.chipText,{color:st.money<0?V.pink:V.amber}]}>{st.money<0?`-${short(-st.money)} gold`:`${short(st.money)} gold`}</Text></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`Tier ${star.tierName}. Open your star stats`} onPress={()=>{tapHaptic();if(route.name!=='star')go({name:'star'});}} style={({pressed})=>[vs.chip,pressed&&{opacity:.7}]}><Text style={vs.chipText}>★ {star.boosted?star.playGrade:star.grade}</Text>{star.boosted?<Text accessibilityLabel={`Boosted for ${star.boostWeeks} more week${star.boostWeeks>1?'s':''}`} style={[vs.chipText,{fontSize:10}]}>{star.boostWeeks}w</Text>:null}</Pressable>
    <View style={vs.chip} accessible accessibilityLabel={`Energy ${st.energy} of ${st.maxEnergy}`}><Ionicons name="flash" size={10} color={V.cyan}/><Text style={vs.chipText}>{st.energy}</Text></View>
   </View>}
   {notices}
   <View style={[s.content,route.name==='home'?vs.homeContent:root&&{paddingBottom:86}]}>{screen}</View>
   {/* The dock: four tabs in a white floating bar, and Next Week as its own raised holographic button beside it. */}
   {root?<View pointerEvents="box-none" style={vs.dockRow}>
    <View accessibilityRole="tablist" style={vs.dock}>{TABS.map(tabButton)}</View>
    <Pressable accessibilityRole="button" accessibilityLabel={busy?'Working':`Next week, ${weekLabel(game,game.week+1,{short:true})}`} disabled={busy} onPress={()=>{tapHaptic();nextWeek();}} style={({pressed})=>[vs.next,pressed&&vs.nextPressed,busy&&{opacity:.7}]}>
     <LinearGradient pointerEvents="none" colors={NEXT_HOLO} locations={[0,.35,.65,1]} start={{x:0,y:0}} end={{x:1,y:1}} style={vs.nextHolo}/>
     <Image source={DOCK.next} accessible={false} style={vs.nextImg}/>
     <OutlinedText text={busy?'…':'Next\nweek'} style={vs.nextText}/>
    </Pressable>
   </View>:null}
  </View>
  <Modal notices={false} visible={moment==='reveal'&&!!report?.moments?.reveal} animationType="fade" onRequestClose={afterReveal}>
   <InsetView style={{flex:1,backgroundColor:'#080808'}}>{report?.moments?.reveal?<ChartReveal reveal={report.moments.reveal} onDone={afterReveal}/>:null}</InsetView>
  </Modal>
  <Modal notices={false} visible={moment==='plaques'&&!!report?.moments?.plaques?.length} animationType="fade" onRequestClose={()=>afterPlaques()}>
   <InsetView style={{flex:1,backgroundColor:'#07040c'}}>{report?.moments?.plaques?.length?<PlaqueCeremony plaques={report.moments.plaques.slice(0,3)} onDone={()=>afterPlaques()} onWall={()=>afterPlaques(true)}/>:null}</InsetView>
  </Modal>
  <SpotlightModal game={game} view={moment==='spotlight'?report?.spotlight?.[spot]??null:null} onClose={afterSpotlight}/>
  <Modal notices={false} visible={moment==='showcase'&&!!report?.showcase?.scenes?.[show]} animationType="fade" presentationStyle="fullScreen" statusBarTranslucent onRequestClose={afterShowcase}>
   {moment==='showcase'&&report?.showcase?.scenes?.[show]?<PlayerFaceProvider name={game.player?.name||st.name} appearance={appearance}><View style={{flex:1,backgroundColor:'#07020f'}}><WeeklyShowcase key={`${report.showcase.scenes[show].key}`} game={game} moment={report.showcase.scenes[show]} name={st.name} appearance={(appearance||defaultAppearance) as Appearance} onDone={afterShowcase} act={act as any}/></View></PlayerFaceProvider>:null}
  </Modal>
  <Modal visible={!!report&&!moment} transparent animationType="fade" onRequestClose={()=>setReport(null)}>
   <InsetView style={s.modalShade}><View style={[s.sheet,{maxHeight:'88%',backgroundColor:V.velvet,borderWidth:1.5,borderColor:'#C9A14A'}]}>{report?<FinancialReport report={report} game={game}/>:null}<GameButton selected label={heard(report).length?'Hear them out':'Continue'} onPress={()=>{const h=heard(report);if(h.length)setPitches(h);setDmWeek(-1);setReport(null);}}/></View></InsetView>
  </Modal>
  <Modal visible={!!pitches} animationType="fade" onRequestClose={()=>setPitches(null)}>
   {pitches?<PitchScenes game={game} act={act} calls={pitches} name={st.name} appearance={appearance} onDone={()=>setPitches(null)}/>:null}
  </Modal>
  <Modal visible={confirmRestart} transparent animationType="fade" onRequestClose={()=>setConfirmRestart(false)}>
   <InsetView style={s.modalShade}><View style={s.sheet}><Text style={s.heading}>Start a new Classic career?</Text><Text style={s.body}>Your current Classic career will be replaced. Your campaign and Story Mode are not affected.</Text><View style={[s.row,{justifyContent:'center'}]}><GameButton compact label="Cancel" onPress={()=>setConfirmRestart(false)}/><GameButton compact selected label="Start over" onPress={()=>void restart()}/></View></View></InsetView>
  </Modal>
  {bannerLayer}
  {storeLayer}
  {route.name==='home'&&!mapShown?<LinearGradient colors={[V.midnight,V.water]} style={[StyleSheet.absoluteFill,s.loading]}><ActivityIndicator color={V.pink}/><Text style={[s.body,{color:V.chrome,fontFamily:F.body}]}>Riding into the Realms…</Text></LinearGradient>:null}
  <Modal notices={false} visible={moment==='standing'} animationType="fade" onRequestClose={()=>afterStanding()}>
   <InsetView style={{flex:1,backgroundColor:V.midnight}}>{moment==='standing'&&report?.standing?<StreetStanding view={report.standing} week={report.standing.week} game={game} onPush={(id:string)=>!!act(g=>Ops.pushOperation(g,id),'Pushed for the week.')} onDone={()=>afterStanding()} onLedger={()=>afterStanding(true)}/>:null}</InsetView>
  </Modal>
  <Modal notices={false} visible={moment==='invoice'} animationType="fade" onRequestClose={()=>afterInvoice()}>
   <InsetView style={{flex:1,backgroundColor:V.paper}}>{moment==='invoice'&&report?<MorningInvoice report={report} game={game} onBank={()=>afterInvoice()} onGrow={()=>afterInvoice(true)}/>:null}</InsetView>
  </Modal>
  {tierLayer}
 </View>;
}
const PT:any=Paths;
// The challenges are music-career stories (Pop diva, Trap legend…): Vice City keeps them quiet, with no ticks and no chapter moments.
const viceSave=(s:any)=>isVice(s?.star?.city||'vicecity');
/** The template's social and phone apps. None of them exist in the Realms (Fantasy World). */
const SOCIAL_ROUTES=new Set(['x','tiktok','instagram','dms','socialDeals','igProfile','igPost','travel','browser','youtube','videoPage','channel']);
/** Streamer Life's app for the platform you go live on (src/classic/vice/PlatformApp.tsx). */
const mainApp=(s:any)=>{const p=s?.stream?.platform||'twitch';return p==='youtube'?'ytchannel':p;};
const plusStyle={width:15,height:15,borderRadius:8,backgroundColor:'#8f5fa6',alignItems:'center' as const,justifyContent:'center' as const,marginLeft:1};
// "✓ Pop diva: Land a top 10 single", or a count when several goals tick at once.
const tickedLine=(t:any[])=>t.length===1?`✓ ${t[0].pathName}: ${t[0].name}`:`✓ ${t.length} challenge goals: ${t.slice(0,2).map((x:any)=>x.name).join(', ')}${t.length>2?' and more':''}`;
const FULL_SCREEN=new Set(['brands','brand','luxury']);
// How each new offer reached you, in the week's summary. DMs wait in their app; calls and in-person asks play now.
// Follow-ups on what you already said yes to come with them, from the same person, the same way.
const heard=(report:any):any[]=>[...(report?.star?.calls||[]),...(report?.star?.nudges||[])].filter((o:any)=>o.medium!=='instagram'&&o.medium!=='tiktok');
// Screens you only look at have no header row: each draws a small back arrow in its own first row.
// Song, album, video and tour screens draw their own top bar (back arrow, money and energy) above the hero.
const VIEW_ONLY=new Set(['mail','achievements','paths','path','releases','spotlight','chartRun','firstWeek','track','album','video','tour']);
// Fantasy World's four tabs: Home (the Realms map), Deeds (your bannermen, realm and great events), Scrolls (letters,
// ravens and the realm halls; the route id stays 'apps') and Life.
// Glossy jelly tab pictures rendered in Blender (scripts/blender-live/dock_icons.py).
// Next Week: a gilded seal, burnished gold into deep lapis.
const NEXT_HOLO=['#F2D27A','#C9962E','#8A5A12','#2D4F94'] as const;
// React Native has no text stroke, so the outline is the same words in black drawn behind, nudged in eight
// directions: a solid edge on web, iOS and Android alike.
const OUTLINE=1.5,OUTLINE_AT=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]].map(([x,y])=>({x:x*OUTLINE,y:y*OUTLINE}));
function OutlinedText({text,style}:{text:string;style:any}){
 return <View accessible={false} pointerEvents="none">
  {OUTLINE_AT.map(({x,y},i)=><Text key={i} style={[style,vs.nextOutline,{transform:[{translateX:x},{translateY:y}]}]}>{text}</Text>)}
  <Text style={style}>{text}</Text>
 </View>;
}
const DOCK:Record<string,any>={home:require('../assets/live/dock/home.webp'),live:require('../assets/live/dock/live.webp'),apps:require('../assets/live/dock/apps.webp'),lifestyle:require('../assets/live/dock/life.webp'),next:require('../assets/live/dock/next.webp')};
const TABS:{id:string;label:string;icon:string}[]=[{id:'home',label:'Home',icon:'home-outline'},{id:'live',label:'Deeds',icon:'shield-outline'},{id:'apps',label:'Scrolls',icon:'mail-outline'},{id:'lifestyle',label:'Life',icon:'diamond-outline'}];
const vs=StyleSheet.create({
 card:{flexDirection:'row',alignItems:'center',gap:6,marginHorizontal:10,marginTop:4,marginBottom:8,paddingVertical:9,paddingLeft:10,paddingRight:10,borderRadius:18,backgroundColor:V.velvet,
  shadowColor:'#101828',shadowOpacity:.12,shadowRadius:12,shadowOffset:{width:0,height:4},elevation:4,zIndex:5},
 cardFloat:{position:'absolute',top:4,left:0,right:0,marginTop:0},
 homeContent:{paddingHorizontal:0,marginTop:0},
 round:{width:34,height:34,borderRadius:11,backgroundColor:V.water,alignItems:'center',justifyContent:'center'},
 brand:{fontFamily:F.heavy,fontSize:15,letterSpacing:-.2,color:V.moon},
 date:{fontFamily:F.semi,fontSize:11,color:V.mute,marginTop:1},
 chip:{flexDirection:'row',alignItems:'center',gap:3,height:28,borderRadius:9,paddingHorizontal:7,backgroundColor:V.well},
 chipText:{fontFamily:F.mono,fontSize:11.5,letterSpacing:0,color:V.accentDeep},
 dockRow:{position:'absolute',left:10,right:10,bottom:8,flexDirection:'row',gap:8,alignItems:'stretch',zIndex:5},
 dock:{flex:1,flexDirection:'row',padding:6,borderRadius:22,backgroundColor:V.velvet,
  shadowColor:'#101828',shadowOpacity:.16,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:8},
 tab:{flex:1,alignItems:'center',justifyContent:'center',gap:0,paddingVertical:4,borderRadius:15},
 tabOn:{backgroundColor:V.well},
 tabText:{fontFamily:F.caps,fontSize:10.5,color:V.mute},
 tabImg:{width:38,height:38,marginBottom:-3},
 tabImgOff:{opacity:.72,transform:[{scale:.9}]},
 nextImg:{width:38,height:38,marginBottom:-4},
 badge:{position:'absolute',top:-4,right:-10,minWidth:16,height:16,borderRadius:8,paddingHorizontal:4,backgroundColor:V.pink,alignItems:'center',justifyContent:'center'},
 badgeText:{fontFamily:F.caps,fontSize:9.5,color:'#FFFFFF'},
 next:{width:72,borderRadius:22,alignItems:'center',justifyContent:'center',gap:3,paddingBottom:10,backgroundColor:'#FF8A1F',borderBottomWidth:4,borderBottomColor:'#A0215F',
  shadowColor:'#FF783C',shadowOpacity:.8,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:8},
 nextHolo:{position:'absolute',top:0,left:0,right:0,bottom:0,borderTopLeftRadius:22,borderTopRightRadius:22,borderBottomLeftRadius:18,borderBottomRightRadius:18,borderTopWidth:2,borderColor:'rgba(255,255,255,.7)'},
 nextPressed:{transform:[{translateY:3}],borderBottomWidth:1,shadowOpacity:.15},
 nextText:{fontFamily:F.heavy,fontSize:11.5,lineHeight:13,color:'#FFFFFF',textAlign:'center'},
 nextOutline:{position:'absolute',top:0,left:0,right:0,color:'#000000'},
});
// Background and status bar for each Popstar 1 app screen drawn full-screen.
const FULL_BLEED:Record<string,{bg:string;light?:boolean;wide?:boolean;edge?:boolean}>={billboard:{bg:'#080808'},x:{bg:'#000'},tiktok:{bg:'#000',edge:true},instagram:{bg:'#0C1014',edge:true},igProfile:{bg:'#0C1014',edge:true},igPost:{bg:'#0C1014',edge:true},dms:{bg:'#0C1014'},socialDeals:{bg:'#0C1014',edge:true},spotify:{bg:'#121212'},artist:{bg:'#121212'},chart:{bg:'#121212'},playlist:{bg:'#121212'},radio:{bg:'#121212'},amusic:{bg:'#000'},amchart:{bg:'#000'},amartist:{bg:'#000'},youtube:{bg:'#000'},videoPage:{bg:'#000'},channel:{bg:'#000'},ticketmaster:{bg:'#0A1020'},tmEvent:{bg:'#0A1020'},tmSeats:{bg:'#0A1020'},tmTickets:{bg:'#0A1020'},tmArtist:{bg:'#0A1020'},browser:{bg:'#fff',light:true},forbes:{bg:'#fff',light:true},forbesProfile:{bg:'#fff',light:true},travel:{bg:'#fff',light:true},pitchfork:{bg:'#fff',light:true},pfReview:{bg:'#fff',light:true},pfList:{bg:'#fff',light:true},metacritic:{bg:'#000'},mcList:{bg:'#000'},release:{bg:'#000'},imdb:{bg:'#121212'},imdbTitle:{bg:'#121212'},imdbName:{bg:'#121212'},jobs:{bg:'#101113'},createTour:{bg:'#f4f7fc',light:true},createTrack:{bg:'#f4f7fc',light:true},createAlbum:{bg:'#f4f7fc',light:true},createVideo:{bg:'#f4f7fc',light:true}};

// ---------- Home: the city map (classic/CityScreens) with the Grammy night on top when it's on ----------
function HomeExtras({game,act,setToast}:{game:any;act:Act;setToast:(t:string)=>void}){
 const [open,setOpen]=useState<string|null>(null);
 // Vice City has one ceremony, the Pelican Awards; the Grammys and Popstar's shows run in the other cities.
 const ready:string[]=Career.readyCeremonies(game),id=ready[0];
 if(!id&&!open)return null;
 const show=id?Career.ceremonyView(game,id):null;
 return <>
  {show?<View pointerEvents="box-none" style={{alignSelf:'stretch',flexDirection:'row',justifyContent:'center'}}><GameButton selected label={`🏆 Watch the ${show.year} ${show.name}`} onPress={()=>setOpen(id)}/></View>:null}
  <Modal visible={!!open} transparent animationType="fade" onRequestClose={()=>setOpen(null)}><InsetView style={s.modalShade}><View style={[s.sheet,{maxHeight:'88%'}]}>{open?<AwardCeremony key={open} id={open} game={game} act={act} setToast={setToast} onClose={()=>setOpen(null)}/>:null}</View></InsetView></Modal>
 </>;
}
function AppTile({name,icon,onPress}:{name:string;icon:GlossyIconName;onPress:()=>void}){return <Pressable accessibilityRole="button" accessibilityLabel={name} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>[s.app,{transform:[{scale:pressed?.95:1}]}]}><GlossyIcon name={icon} size={38}/><Text style={s.appName} numberOfLines={1}>{name}</Text></Pressable>;}

// ---------- Career hub (EP1 ChartMenu) ----------
const WORKSPACES=[
 {name:'Operations',tagline:'Pick a crew, or go it alone, and put a job in motion',route:'operations',icon:'cash'},
 {name:'Create Song',tagline:'Record a new track',route:'createTrack',icon:'music'},
 {name:'Create Album',tagline:'Compile your songs into an album',route:'createAlbum',icon:'catalog'},
 {name:'Create a Music Video',tagline:'Shoot a video for your track',route:'createVideo',icon:'artist'},
 {name:'Tour',tagline:'Plan and schedule a concert tour',route:'createTour',icon:'reach'},
 {name:'Releases',tagline:'View your music catalog',route:'releases',icon:'catalog'},
 {name:'Achievements',tagline:'Your plaque wall, records and awards',route:'achievements',icon:'artist'},
 {name:'Challenges',tagline:'Seventeen career stories, with goals that tick as you play',route:'paths',icon:'reach'},
 {name:'Release Deluxe',tagline:'Create deluxe versions of your albums',route:'deluxe',icon:'catalog'},
 {name:'Record Label',tagline:'Your contract, offers and past deals',route:'label',icon:'cash'},
 {name:'Spotlight',tagline:'Radio map, ticket drops, release day, Wrapped and more',route:'spotlight',icon:'reach'},
] as const;
// A pulsing red "live" dot beside a card's chevron: something is waiting for you in there.
function LiveDot(){
 const pulse=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const loop=Animated.loop(Animated.timing(pulse,{toValue:1,duration:1300,easing:Easing.out(Easing.ease),useNativeDriver:true}));loop.start();return()=>loop.stop();},[pulse]);
 return <View style={hub.liveWrap}>
  <Animated.View style={[hub.liveRing,{opacity:pulse.interpolate({inputRange:[0,1],outputRange:[.55,0]}),transform:[{scale:pulse.interpolate({inputRange:[0,1],outputRange:[1,2.4]})}]}]}/>
  <View style={hub.liveDot}/>
 </View>;
}
const hub=StyleSheet.create({liveWrap:{width:12,height:12,alignItems:'center',justifyContent:'center'},liveRing:{position:'absolute',width:10,height:10,borderRadius:5,backgroundColor:'#ff3b5c'},liveDot:{width:10,height:10,borderRadius:5,backgroundColor:'#ff3b5c',borderWidth:1.5,borderColor:'#fff'}});
function CareerHub({game,go}:{game:any;go:(r:Route)=>void}){
 const labelOffers=game.recordLabel?.offers?.length||0;
 return <ScrollView contentContainerStyle={s.list}><Text style={s.caption}>Choose your next move</Text>{WORKSPACES.map(w=>{
  const live=w.route==='label'&&labelOffers>0;
  return <Card key={w.route} title={w.name} detail={w.tagline} meta={live?`${labelOffers} offer${labelOffers===1?'':'s'} waiting`:undefined} left={<GlossyIcon name={w.icon as GlossyIconName} size={34}/>} right={live?<View style={{flexDirection:'row',alignItems:'center',gap:8}}><LiveDot/><Text style={s.chevron}>›</Text></View>:undefined} onPress={()=>go({name:w.route})}/>;
 })}</ScrollView>;
}

// ---------- Create Song + track actions ----------
// Rename and delete live in a quiet group at the bottom of each project screen; delete asks first.
function Rename({p,act}:{p:any;act:Act}){const [v,setV]=useState(p.name),[open,setOpen]=useState(false);return open?<View style={s.place}><Field label="New title" value={v} onChange={setV}/><View style={s.row}><GameButton compact label="Cancel" onPress={()=>setOpen(false)}/><GameButton compact selected label="Save" onPress={()=>{if(act(g=>C.renamePackage(g,p.id,v),'Title changed.'))setOpen(false);}}/></View></View>:<QuietRow icon="create-outline" label="Change title" onPress={()=>{setV(p.name);setOpen(true);}}/>;}
function Delete({p,act,back}:{p:any;act:Act;back:()=>void}){const [sure,setSure]=useState(false);return sure?<View style={[s.place,{borderColor:'#e3a7b5',backgroundColor:'#fff4f6'}]}><Text style={[s.body,{fontWeight:'800',color:'#923d52'}]}>Delete “{p.name}”?</Text><Text style={s.caption}>This can't be undone.{p.type==='Promotional Tours'?' Venue rent is not refunded.':''}</Text><View style={s.row}><GameButton compact label="Keep" onPress={()=>setSure(false)}/><GameButton compact selected label="Delete" onPress={()=>{if(act(g=>C.deletePackage(g,p.id)))back();}}/></View></View>:<QuietRow icon="trash-outline" danger label={`Delete ${kindLabel(p).toLowerCase()}`} onPress={()=>setSure(true)}/>;}
// First-week tracker while a release is in its first week, then its chart run.
function ReleaseMoments({game,p,go}:{game:any;p:any;go:(r:Route)=>void}){
 const tracker=useMemo(()=>p.isReleased&&!(p.weeklySales||[]).length?Moments.firstWeek(game,p.id):null,[game,p.id]);
 if(!p.isReleased||(p.type!=='Studio Recording'&&p.type!=='Album'))return null;
 if(tracker)return <FirstWeekCard tracker={tracker} onPress={()=>go({name:'firstWeek',id:p.id})}/>;
 const run=Moments.chartRun(game,p.id);
 return run&&run.points.length?<ChartRunCard run={run} onPress={()=>go({name:'chartRun',id:p.id})}/>:null;
}
function TrackActions({game,act,go,back,id}:P&{id:string}){
 const p=C.findPackage(game,id),[albumPick,setAlbumPick]=useState(false),[genrePick,setGenrePick]=useState(false);
 if(!p)return <Missing back={back} text="This track no longer exists."/>;
 const inAlbum=game.packages.unreleased.filter((a:any)=>a.type==='Album'&&a.childPackageIds.includes(p.id)),albums=p.isReleased?[]:C.albumsForTrack(game,p.id);
 const tiles:Tile[]=[
  {key:'promote',title:'Promote',detail:p.isReleased?'Where to keep it in people\'s ears':'Where to build its release week',icon:'megaphone-outline',onPress:()=>go({name:'promote',id:p.id})},
  ...(!p.isReleased?[{key:'album',title:'Add to album',detail:inAlbum.length?`On ${inAlbum.map((a:any)=>`“${a.name}”`).join(', ')}`:'Put it on an unreleased album',icon:'albums-outline' as const,active:albumPick,onPress:()=>{setAlbumPick(!albumPick);setGenrePick(false);}}]:[]),
  {key:'genre',title:'Genre',detail:`Currently ${p.genre}`,icon:'musical-notes-outline',active:genrePick,onPress:()=>{setGenrePick(!genrePick);setAlbumPick(false);}},
 ];
 return <ScrollView contentContainerStyle={[s.list,{gap:14,paddingBottom:28}]}>
  <ProjectTopBar p={p} game={game} back={back}/>
  <ProjectHero p={p} game={game} onCover={coverSetter(act,p.id)} subtitle={`${p.isReleased?'Single':'Song'} · ${p.genre}${inAlbum.length?` · on ${inAlbum.map((a:any)=>`“${a.name}”`).join(', ')}`:''}`} facts={musicFacts(game,p)}/>
  <ReleasePlanner game={game} act={act} p={p} label="Release as a single now" detail="Out now. Streams, sales and its first chart week land at Next Week." block={C.weeksLeft(game,p)?`Still in the studio: ready in ${C.weeksLeft(game,p)} week${C.weeksLeft(game,p)===1?'':'s'}. You can schedule it now.`:null} onRelease={()=>act(g=>C.releaseTrack(g,p.id),`“${p.name}” is out now!`)}/>
  <ReleaseMoments game={game} p={p} go={go}/>
  <Credits p={p} act={act} canRemove addDetail={`Producers, writers, features · ${C.ENERGY.trackCollaborator} energy each`} onAdd={()=>go({name:'collaborators',id:p.id})}/>
  <View style={{gap:8}}>
   <SectionTitle title="Manage"/>
   <ActionTiles tiles={tiles}/>
   {albumPick?<View style={s.place}><Text style={s.cardTitle}>Add to which album?</Text>{albums.map((a:any)=><Card key={a.id} title={a.name} onPress={()=>{if(act(g=>C.addToAlbum(g,p.id,a.id),`Added to “${a.name}”.`))setAlbumPick(false);}}/>)}{!albums.length?<Empty text="Create an album first."/>:null}</View>:null}
   {genrePick?<View style={s.place}><Text style={s.cardTitle}>Pick a genre</Text><Chips items={C.GENRES.map((g:string)=>({id:g,label:game.genre.unlocked.includes(g)?g:`🔒 ${g} ${game.genre.counts[g]||0}/3`}))} value={p.genre} onChange={g=>{if(act(x=>C.setGenre(x,p.id,g),`Genre changed to ${g}.`))setGenrePick(false);}}/></View>:null}
  </View>
  <QuietGroup><Rename p={p} act={act}/>{!p.isReleased?<Delete p={p} act={act} back={back}/>:null}</QuietGroup>
 </ScrollView>;
}

// ---------- collaborator selection (EP1 CollaboratorSelectionScreen) ----------
function Collaborators({game,act,back,id}:P&{id:string}){
 const p=C.findPackage(game,id),[role,setRole]=useState('All'),[query,setQuery]=useState(''),[picked,setPicked]=useState<Record<number,number>>({});
 const list=useMemo(()=>p?C.collaboratorChoices(game,id,role==='All'?null:role,query):[],[game,id,role,query]);
 if(!p)return <Empty text="This project no longer exists."/>;
 const ids=Object.keys(picked).map(Number),total=ids.reduce((t,n)=>{const pr=C.collaboratorPrice(game,id,n,picked[n]);return t+(pr.isEnergy?0:pr.cost);},0);
 const per=({'Studio Recording':C.ENERGY.trackCollaborator,'Video Shoots':C.ENERGY.videoCollaborator,'Promotional Tours':C.ENERGY.tourCollaborator} as any)[p.type]||0;
 const share=p.playerPercentage-ids.reduce((t,n)=>t+picked[n],0);
 return <View style={{flex:1,gap:8}}>
  <Chips items={['All',...C.COLLABORATOR_ROLES].map(r=>({id:r,label:r}))} value={role} onChange={setRole}/>
  <TextInput accessibilityLabel="Search" placeholder="Search by name" placeholderTextColor="#9a83a4" value={query} onChangeText={setQuery} style={s.input}/>
  <FlatList data={list} keyExtractor={(n:any)=>String(n.id)} initialNumToRender={14} contentContainerStyle={{gap:6,paddingBottom:8}} renderItem={({item:n}:any)=>{
   const on=picked[n.id]!==undefined,royalty=on?picked[n.id]:C.DEFAULT_ROYALTY,price=C.collaboratorPrice(game,id,n.id,royalty);
   return <View style={[s.listCard,{flexDirection:'column',alignItems:'stretch'},on&&{borderColor:'#d7b06e',backgroundColor:'#fff6dd'}]}>
    <Pressable accessibilityRole="checkbox" accessibilityState={{checked:on}} accessibilityLabel={`${n.name}, ${n.role}, ${price.isEnergy?`${price.cost} energy`:usd(price.cost)}`} onPress={()=>{const next={...picked};if(on)delete next[n.id];else next[n.id]=C.DEFAULT_ROYALTY;setPicked(next);}} style={s.row}>
     <Text style={{fontSize:18}}>{on?'☑':'☐'}</Text>
     <View style={{flex:1}}><Text style={s.cardTitle}>{n.name}</Text><Text style={s.caption}>{n.role} · {n.genre} · {short(n.fans)} fans</Text></View>
     <Text style={[s.statValue,{fontSize:12}]}>{price.isEnergy?`${price.cost} ⚡`:usd(price.cost)}</Text>
    </Pressable>
    {on?<Stepper label={`Royalty ${royalty}%`} value={royalty} min={1} max={50} step={1} onChange={v=>setPicked({...picked,[n.id]:v})} format={v=>`${v}%`}/>:null}
   </View>;}}/>
  <View style={s.place}><Text style={s.caption}>{ids.length} selected · {usd(total)} · {per*ids.length} energy · you keep {share}%</Text><GameButton selected label="Add collaborators" disabled={!ids.length} onPress={()=>{if(act(g=>C.addCollaborators(g,id,ids.map(n=>({npcId:n,royalty:picked[n]}))),`Added ${ids.length} collaborator${ids.length===1?'':'s'}. You keep ${share}%.`))back();}}/></View>
 </View>;
}

// ---------- promote: where in the city to talk up a release (classic-promo.js) ----------
// EP1's Marketing screen is gone: releases are promoted by doing things around the city. This lists what you can do
// in the city you're in for the release you're promoting, and what each does.
function Promote({game,act,id}:P&{id:string}){
 const p=C.findPackage(game,id);
 if(!p)return <Empty text="This project no longer exists."/>;
 const focus=PR.promoFocus(game),mine=focus?.id===p.id,phase=PR.phaseOf(game,p),when=PR.releaseLabel(game,p),lift=C.launchLift(p);
 const can=PR.promoCandidates(game).some((x:any)=>x.id===p.id);
 const list=mine?Star.promoGuide(game).sort((a:any,b:any)=>Number(!!a.promo.spent||!!a.wait||!!a.locked)-Number(!!b.promo.spent||!!b.wait||!!b.locked)):[];
 const intro=!can?(p.isReleased?'Its release window has passed. Promo now goes to whatever you schedule next.':'Schedule it first: pick a week on its page, then everything below builds its release week.')
  :phase==='pre'?`Comes out ${when}. Each of these adds to its release week${lift>0?` (+${lift}% so far)`:''}. The first time counts in full, a repeat counts half.`
  :phase==='release'?'It\'s out this week. Everything you do now still counts toward its first week.'
  :p.type==='Studio Recording'?'It\'s out. Talking it up now brings it extra streams for the next two weeks.':'Its release week is over, so promo won\'t move it now.';
 return <ScrollView contentContainerStyle={[s.list,{gap:8,paddingBottom:24}]}>
  <View style={s.place}>
   <Text style={s.cardTitle}>{p.name}</Text>
   <Text style={s.caption}>{intro}</Text>
   {can&&!mine?<View style={s.row}><GameButton compact selected label="Promote this one" onPress={()=>act(g=>PR.setPromoFocus(g,p.id),`You're promoting “${p.name}” now.`)}/></View>:null}
  </View>
  {mine&&!list.length?<Empty text="Nothing here can help it right now. Try another city, or come back next week."/>:null}
  {list.map((x:any)=><Card key={x.id} title={x.title} detail={`${x.placeName} · ${x.promo.effect}`} meta={x.locked||(x.wait?`Again ${x.wait===1?'next week':`in ${x.wait} weeks`}`:`${x.energy} energy${x.cost?` · ${usd(x.cost)}`:''}`)} disabled={!!(x.promo.spent||x.wait||x.locked)}/>)}
  {mine?<Text style={s.caption}>Go to the place on the map to do it. Posts on X and TikToks push it too.</Text>:null}
 </ScrollView>;
}

// ---------- albums ----------
function AlbumActions({game,act,go,back,id}:P&{id:string}){
 const p=C.findPackage(game,id),[adding,setAdding]=useState(false);
 if(!p)return <Missing back={back} text="This album no longer exists."/>;
 const songs=p.childPackageIds.map((c:string)=>C.findPackage(game,c)).filter(Boolean),extra=C.albumCandidates(game).filter((t:any)=>!p.childPackageIds.includes(t.id));
 const genre=p.genre||songs[0]?.genre,facts=musicFacts(game,p),block=C.albumReleaseBlock(game,p);
 if(p.rollout)facts.unshift({label:'Rollout',value:`${p.rollout==='singles'?'Singles first':p.rollout==='surprise'?'Surprise drop':'Standard'}${p.albumBonus?` · score ${p.albumBonus>0?'+':''}${p.albumBonus}`:''}`,icon:'🗓'});
 const tiles:Tile[]=[
  ...(!p.isReleased?[{key:'add',title:'Add songs',detail:extra.length?`${extra.length} unreleased track${extra.length===1?'':'s'} to pick from`:'No other unreleased tracks',icon:'add-circle-outline' as const,active:adding,onPress:()=>setAdding(!adding)}]:[]),
  {key:'promote',title:'Promote',detail:p.isReleased?'Where to talk it up':'Where to build its release week. Songs get half.',icon:'megaphone-outline',onPress:()=>go({name:'promote',id:p.id})},
 ];
 return <ScrollView contentContainerStyle={[s.list,{gap:14,paddingBottom:28}]}>
  <ProjectTopBar p={p} game={game} back={back}/>
  <ProjectHero p={p} game={game} onCover={coverSetter(act,p.id)} subtitle={`Album · ${songs.length} song${songs.length===1?'':'s'}${genre?` · ${genre}`:''}`} facts={facts}/>
  <ReleasePlanner game={game} act={act} p={p} label="Release album now" block={block} detail="Out now, with any unreleased songs on it. Its first chart week lands at Next Week." onRelease={()=>act(g=>C.releaseAlbum(g,p.id),`“${p.name}” is out now!`)}/>
  <ReleaseMoments game={game} p={p} go={go}/>
  <View style={{gap:8}}>
   <SectionTitle title="Tracklist" note={`${songs.length} song${songs.length===1?'':'s'}`}/>
   <View style={styles.tracklist}>{songs.map((t:any,i:number)=><Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`${i+1}. ${t.name}. ${t.isReleased?'Released single':'Unreleased'}`} onPress={()=>{tapHaptic();go({name:'track',id:t.id});}} style={({pressed})=>[styles.trackRow,i===songs.length-1&&{borderBottomWidth:0},{opacity:pressed?.6:1}]}>
    <Text style={styles.trackNo}>{i+1}</Text>
    <Cover item={{id:t.id,name:t.name,kind:'track'}} size={38}/>
    <View style={{flex:1}}><Text numberOfLines={1} style={s.cardTitle}>{t.name}</Text><Text style={s.caption}>{t.isReleased?'Released single':C.weeksLeft(game,t)?`Recording · ${C.weeksLeft(game,t)} wk left`:'Unreleased'}</Text></View>
    <Text style={s.chevron}>›</Text>
   </Pressable>)}{!songs.length?<Empty text="No songs on this album yet."/>:null}</View>
  </View>
  {(p.collaborators||[]).length?<Credits p={p} act={act}/>:null}
  <View style={{gap:8}}>
   <SectionTitle title="Manage"/>
   <ActionTiles tiles={tiles}/>
   {adding?<View style={s.place}><Text style={s.cardTitle}>Add which song?</Text>{extra.map((t:any)=><Card key={t.id} title={t.name} onPress={()=>act(g=>C.addToAlbum(g,t.id,p.id),`Added “${t.name}”.`)}/>)}{!extra.length?<Empty text="No other unreleased tracks."/>:null}</View>:null}
  </View>
  <QuietGroup><Rename p={p} act={act}/>{!p.isReleased?<Delete p={p} act={act} back={back}/>:null}</QuietGroup>
 </ScrollView>;
}

// ---------- videos ----------
function VideoActions({game,act,go,back,id}:P&{id:string}){
 const p=C.findPackage(game,id);if(!p)return <Missing back={back} text="This video no longer exists."/>;
 const song=p.childPackageIds?.[0]?C.findPackage(game,p.childPackageIds[0]):null,facts:Fact[]=[];
 if(p.director)facts.push({label:'Director',value:p.director,icon:'🎬'});
 if(p.location)facts.push({label:'Shot in',value:p.location,icon:'📍'});
 if(p.costar)facts.push({label:'Co-star',value:p.costar,icon:'🌟'});
 if(p.viral)facts.push({label:'Status',value:'🔥 Went viral',icon:'📱'});
 facts.push(...musicFacts(game,p));
 const concept=p.concept?`${p.concept[0].toUpperCase()+p.concept.slice(1)} video`:'Music video';
 return <ScrollView contentContainerStyle={[s.list,{gap:14,paddingBottom:28}]}>
  <ProjectTopBar p={p} game={game} back={back}/>
  <ProjectHero p={p} game={game} onCover={coverSetter(act,p.id)} subtitle={`${concept}${song?` · for “${song.name}”`:''}${p.genre?` · ${p.genre}`:''}`} facts={facts} art={<View><Cover item={{id:song?.id||p.id,name:song?.name||p.name,kind:'track'}} size={118}/><View style={styles.play}><Ionicons name="play" size={22} color="#fff"/></View></View>}/>
  <ReleasePlanner game={game} act={act} p={p} icon="play" label="Premiere video now" block={C.weeksLeft(game,p)?`Still being shot: ready in ${C.weeksLeft(game,p)} week${C.weeksLeft(game,p)===1?'':'s'}. You can schedule it now.`:null} detail={p.viralChance?'Views count from Next Week. It may go viral, more likely when your Momentum is hot.':'Views count from Next Week and add to the song\'s YouTube plays.'} onRelease={()=>act(g=>C.releaseVideo(g,p.id),`“${p.name}” premiered!`)}/>
  <Credits p={p} act={act} canRemove addDetail={`Director and co-stars · ${C.ENERGY.videoCollaborator} energy each`} onAdd={()=>go({name:'collaborators',id:p.id})}/>
  {song||!p.isReleased?<QuietGroup>{song?<QuietRow icon="musical-note-outline" label={`Open “${song.name}”`} detail="The song" onPress={()=>go({name:'track',id:song.id})}/>:null}{!p.isReleased?<Delete p={p} act={act} back={back}/>:null}</QuietGroup>:null}
 </ScrollView>;
}

// ---------- tours (booked in classic/TourBooking.tsx, then tourActions) ----------
function TourActions({game,act,go,back,setToast,id}:P&{id:string}){
 const p=C.findPackage(game,id),[setlist,setSetlist]=useState<string[]|null>(null);
 if(!p)return <Missing back={back} text="This tour no longer exists."/>;
 const songs=C.setListChoices(game),played=p.venues.filter((v:any)=>v.hasHappened).length;
 const facts:Fact[]=[
  {label:'Venues',value:`${p.venues.length}${p.isReleased?` · ${played} played`:''}`,icon:'🏟'},
  {label:'Schedule',value:`${p.tourIntensity} show${p.tourIntensity>1?'s':''} a week`,icon:'🗓'},
  {label:'Tickets',value:p.pricing?`${C.TOUR_PRICES[p.pricing]?.name} · avg $${p.ticketPrice}`:`$${p.ticketPrice}`,icon:'🎟'},
  ...(p.pricing?[{label:'Stage & merch',value:`${p.stage?.name||'Custom stage'} · ${C.TOUR_MERCH[p.merch]?.name||'No merch'}`,icon:'🎤'}]:[]),
  ...(!p.isReleased&&p.pricing?[{label:'First show',value:`${p.leadWeeks||1} week${(p.leadWeeks||1)>1?'s':''} after launch`,icon:'⏱'}]:[]),
  {label:'Paid upfront',value:usd(p.upfrontCost),icon:'💸'},
  ...(p.isReleased?[{label:'Gross',value:usd(p.totalSales),icon:'💰'}]:[]),
  {label:'Your share',value:`${p.playerPercentage}%`,icon:'🤝'},
 ];
 const tiles:Tile[]=[
  ...(!p.isFinished?[{key:'setlist',title:'Setlist',detail:`${p.setList.length}/12 songs · they stream 12% more`,icon:'list-outline' as const,active:!!setlist,onPress:()=>setSetlist(setlist?null:[...p.setList])}]:[]),
 ];
 return <ScrollView contentContainerStyle={[s.list,{gap:14,paddingBottom:28}]}>
  <ProjectTopBar p={p} game={game} back={back}/>
  <ProjectHero p={p} game={game} onCover={coverSetter(act,p.id)} subtitle={`Tour · ${p.venues.length} date${p.venues.length===1?'':'s'}`} facts={facts} art={<LinearGradient colors={['#ffe9a8','#f0a64a']} style={styles.tourArt}><GlossyIcon name="reach" size={64}/></LinearGradient>}/>
  {!p.isReleased?<PrimaryAction icon="ticket" label="Launch tour" detail={`Tickets go on sale now and sponsors pay. First show ${p.leadWeeks||1} week${(p.leadWeeks||1)>1?'s':''} later.`} onPress={()=>{const t=act(g=>C.launchTour(g,p.id));if(t)setToast(`${p.name} launched!${t.sponsorIncome?` ${usd(t.sponsorIncome)} from sponsors.`:''}${t.documentaryProductionCost?` Documentary cost ${usd(t.documentaryProductionCost)}.`:''}`);}}/>:null}
  <View style={{gap:8}}>
   <SectionTitle title="Dates" note={p.isReleased?`${played}/${p.venues.length} played`:undefined}/>
   <View style={styles.tracklist}>{p.venues.map((v:any,i:number)=><View key={v.id+i} style={[styles.trackRow,i===p.venues.length-1&&{borderBottomWidth:0}]}>
    <Ionicons name={v.hasHappened?'checkmark-circle':'ellipse-outline'} size={18} color={v.hasHappened?'#2f8a52':'#b395c4'}/>
    <View style={{flex:1}}><Text numberOfLines={1} style={s.cardTitle}>{v.name}</Text><Text style={s.caption}>{v.region}{v.hasHappened?` · ${num(v.attendance)}/${num(v.capacity)} · ${usd(v.gross)}`:''}</Text></View>
   </View>)}</View>
  </View>
  <View style={{gap:8}}>
   <SectionTitle title="Setlist" note={`${p.setList.length}/12`}/>
   {p.setList.length?<View style={styles.setlist}>{p.setList.map((sid:string)=><View key={sid} style={styles.song}><Text numberOfLines={1} style={styles.songText}>♪ {C.findPackage(game,sid)?.name}</Text></View>)}</View>:<Text style={s.caption}>Songs on the setlist stream 12% more while the tour is on.</Text>}
  </View>
  <Credits p={p} act={act} canRemove addDetail={`${C.ENERGY.tourCollaborator} energy each`} onAdd={()=>go({name:'collaborators',id:p.id})}/>
  {tiles.length?<View style={{gap:8}}><SectionTitle title="Manage"/><ActionTiles tiles={tiles}/></View>:null}
  {setlist?<View style={s.place}><Text style={s.cardTitle}>Pick up to 12 released songs</Text>{songs.map((t:any)=>{const on=setlist.includes(t.id);return <Pressable key={t.id} accessibilityRole="checkbox" accessibilityState={{checked:on}} onPress={()=>setSetlist(on?setlist.filter(x=>x!==t.id):setlist.length<12?[...setlist,t.id]:setlist)} style={s.row}><Text style={{fontSize:18}}>{on?'☑':'☐'}</Text><Text style={s.cardTitle}>{t.name}</Text></Pressable>;})}{!songs.length?<Empty text="Release songs to add them."/>:null}<GameButton selected label="Save setlist" onPress={()=>{if(act(g=>C.setSetList(g,p.id,setlist),'Setlist saved.'))setSetlist(null);}}/></View>:null}
  <TourSponsors game={game} act={act} go={go} back={back} setToast={setToast} tour={p}/>
  <TourDocumentary game={game} act={act} go={go} back={back} setToast={setToast} tour={p}/>
  {!p.isReleased?<QuietGroup><Delete p={p} act={act} back={back}/></QuietGroup>:null}
 </ScrollView>;
}
const styles=StyleSheet.create({
 tracklist:{borderRadius:16,backgroundColor:'#fffaff',borderWidth:1,borderColor:'#dbc4e5',overflow:'hidden'},
 trackRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:9,paddingHorizontal:12,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:'#e2d0ea'},
 trackNo:{width:18,textAlign:'center',fontSize:13,fontWeight:'900',color:'#9a83a4'},
 play:{position:'absolute',left:39,top:39,width:40,height:40,borderRadius:20,backgroundColor:'rgba(0,0,0,0.55)',alignItems:'center',justifyContent:'center',paddingLeft:3},
 tourArt:{width:118,height:118,borderRadius:14,alignItems:'center',justifyContent:'center'},
 setlist:{flexDirection:'row',flexWrap:'wrap',gap:6},
 song:{paddingHorizontal:10,paddingVertical:6,borderRadius:12,backgroundColor:'#fffaff',borderWidth:1,borderColor:'#dbc4e5',maxWidth:'100%'},
 songText:{fontSize:12,fontWeight:'800',color:'#6a4b80'},
});

// ---------- releases (packageList) ----------
function Releases({game,go,back}:P){
 const [sort,setSort]=useState('date'),g=C.releaseGroups(game,sort);
 const sum=(list:any[])=>list.reduce((t,p)=>t+(p.totalSales||0),0),all=[...g.singles,...g.albums.flatMap((a:any)=>a.items),...g.videos];
 return <ScrollView contentContainerStyle={s.list}>
  <View style={[s.row,{flexWrap:'wrap'}]}><BackArrow onPress={back}/><Stat icon="music" label="SALES" value={short(sum(all))}/><Stat icon="cash" label="STREAMING" value={usd(Math.round(sum(all)*.003))}/></View>
  <Chips items={[{id:'date',label:'By date'},{id:'sales',label:'By sales'}]} value={sort} onChange={setSort}/>
  {g.albums.map((a:any)=><Section key={a.album.id} title={a.title}><PackageRow game={game} p={a.album} onPress={()=>go(detailRoute(a.album))}/>{a.items.map((p:any)=><PackageRow key={p.id} game={game} p={p} onPress={()=>go(detailRoute(p))}/>)}</Section>)}
  <Section title="Singles">{g.singles.length?g.singles.map((p:any)=><PackageRow key={p.id} game={game} p={p} onPress={()=>go(detailRoute(p))}/>):<Empty text="No singles released yet."/>}</Section>
  {g.videos.length?<Section title="Videos">{g.videos.map((p:any)=><PackageRow key={p.id} game={game} p={p} onPress={()=>go(detailRoute(p))}/>)}</Section>:null}
  {g.tours.length?<Section title="Tours">{g.tours.map((p:any)=><PackageRow key={p.id} game={game} p={p} onPress={()=>go(detailRoute(p))}/>)}</Section>:null}
 </ScrollView>;
}


// ---------- Billboard app (BillboardMenu) ----------
// Full screen like the real site: the back arrow and the Hot 100 / Billboard 200 tabs share the "billboard" masthead row.
function Billboard({game,back}:{game:any;back:()=>void}){
 const [albums,setAlbums]=useState(false);
 return <Hot100 key={albums?'albums':'songs'} game={game} albums={albums} onBack={()=>{tapHaptic();back();}} onAlbums={setAlbums}/>;
}

// ---------- financial report (FinancialReportOverlay) ----------
// Streamer Life has no releases: the report shows the week's subs, your followers, milestones, the bills and the net
// change, instead of streams and listeners. (Tips land the moment you stream.)
function opsMomentum(standing:any){
 const ranked=(standing?.ops||[]).filter((o:any)=>o.verdict!=='opening');if(!ranked.length)return null;
 const up=ranked.filter((o:any)=>o.verdict==='rising'||o.verdict==='top').length,down=ranked.filter((o:any)=>o.verdict==='slipping'||o.verdict==='failing'||o.verdict==='busted').length;
 return up>down?'▲ Climbing':down>up?'▼ Slipping':'– Holding';
}
function FinancialReport({report:r,game}:{report:any;game?:any}){
 const line=(label:string,value:string)=><View style={[rf.row,{justifyContent:'space-between'}]}><Text style={rf.body}>{label}</Text><Text style={rf.value}>{value}</Text></View>;
 const vice=isVice(game?.star?.city||'vicecity'),paid=(r.operations||[]).filter((e:any)=>e.event==='paid'&&e.amount>0),momentum=vice?opsMomentum(r.standing):null;
 return <ScrollView contentContainerStyle={{gap:8}}>
  <Text style={rf.kicker}>{game?WeekLabel(game,r.week-1):'This week'}</Text>
  <Text style={rf.heading}>{vice?'The Steward’s Ledger':'Financial report'}</Text>
  <View style={rf.rule}/>
  {vice?<>{line('Tithes this week',usd(r.stream?.subPay||0))}{r.stream?line('Bannermen',num(r.stream.total)):null}{r.stream?<Text style={[rf.caption,{marginTop:-6}]}>{`Westeros ${num(r.stream.followers.twitch)} · Middle-earth ${num(r.stream.followers.youtube)} · The Continent ${num(r.stream.followers.kick||0)}`}</Text>:null}</>:line('Music & tour revenue',usd(r.income))}
  {/* Streamer Life: the week's big moments (your Big Stream's night, milestones, events opening, rivals) play as the
     weekly showcase before this report (WeeklyShowcase.tsx), so the report keeps to the money and the lines left over. */}
  {vice&&r.stream?.big&&!r.showcase?.big?<Text style={rf.caption}>{`⚔️ ${r.stream.big.name}: ${num(r.stream.big.viewers)} onlookers, +${num(r.stream.big.followers)} bannermen.`}</Text>:null}
  {vice&&r.stream?.milestones?.length&&!r.showcase?.milestones?<Text style={rf.caption}>{`You passed ${r.stream.milestones.map((m:number)=>num(m)).join(', ')} bannermen. New deeds are open on the map.`}</Text>:null}
  {vice?(r.stream?.news||[]).filter((n:string)=>!r.showcase?.lines?.includes(n)).map((n:string,i:number)=><Text key={i} style={rf.caption}>{n}</Text>):null}
  {!vice&&r.recouped?line('Paid back to your label (advance)',usd(r.recouped)):null}
  {!vice&&r.label?.shelved?<Text style={rf.errorText}>Your label has shelved you. Release something soon or they’ll drop you.</Text>:null}
  {!vice&&r.label?.ended?<Text style={rf.caption}>{r.label.ended==='completed'?'Your label deal is complete.':'Your label dropped you.'} See the Record Label page in Career.</Text>:null}
  {r.payroll?line('Staff payroll',`-${usd(r.payroll)}`):null}
  {r.merch?line('Merch store',usd(r.merch)):null}
  {r.brand?line('Your brands',usd(r.brand)):null}
  {r.maintenance?line('Property upkeep',`-${usd(r.maintenance)}`):null}
  {r.hotel?line(`Hotel: ${r.hotel.hotel}, ${r.hotel.city}`,`-${usd(r.hotel.rate)}`):null}
  {r.rent?.paid?line(r.rent.back?`Rent: ${r.rent.name}, ${r.rent.city} (with ${usd(r.rent.back)} back rent)`:`Rent: ${r.rent.name}, ${r.rent.city}`,`-${usd(r.rent.paid)}`):null}
  {r.debt>0?<View style={rf.result}><Text style={[rf.resultTitle,{color:'#a14c4c'}]}>{r.rent?'🏚️ Rent put you in debt':'💸 You\'re in debt'}</Text><Text style={rf.resultBody}>{r.rent?`Rent of ${usd(r.rent.paid)} was taken and you're now ${usd(r.debt)} in debt.`:`You spent more than you had and you're now ${usd(r.debt)} in debt.`} You can't buy anything until you're back above zero. Stay in debt for two weeks and your creditors take you to court.</Text></View>:null}
  {r.fade?<View style={rf.result}><Text style={rf.resultTitle}>{r.fade.warning?(vice?'🕯️ It went quiet this week':'🤫 It went quiet this week'):`📉 Fading: ${r.fade.quiet} quiet weeks`}</Text><Text style={rf.resultBody}>{r.fade.warning?(vice?'One more quiet week and the Realms start to forget you. Do something somewhere on the map.':'One more quiet week and people start to forget you. Do something, release something or play a show.'):r.fade.lost.map((x:any)=>`-${num(x.amount)} ${({fame:'Fame',celebrity:'Celebrity',starQuality:'Star quality'} as any)[x.stat]} XP`).join(' · ')+(r.fade.drops.length?` · ${r.fade.drops.map((d:any)=>`${({fame:'Fame',celebrity:'Celebrity',starQuality:'Star quality'} as any)[d.stat]} down to level ${d.level}`).join(', ')}`:'')}</Text></View>:null}
  {r.crisisFans?<Text style={rf.errorText}>Unresolved crises are cooling your momentum.</Text>:null}
  {line(vice?'Purse, this week':'Money',`${r.moneyChange>=0?'+':''}${usd(r.moneyChange)}`)}
  {!vice&&r.streams!=null?line('Streams',num(r.streams)):null}
  {!vice&&r.radioAudience?line('Radio audience',num(r.radioAudience)):null}
  {!vice&&r.monthlyListeners!=null?line('Monthly listeners',num(r.monthlyListeners)):null}
  
  {!vice&&r.momentum?line('Momentum',`${r.momentum.icon} ${r.momentum.label}`):null}
  {!vice&&r.why?.length?<View style={rf.result}>{r.why.map((w:string,i:number)=><Text key={i} style={rf.resultBody}>{w}</Text>)}</View>:null}
  {!vice&&r.certifications?.length?<View style={rf.result}>{r.certifications.map((c:any)=><Text key={c.id} style={rf.resultTitle}>💿 “{c.name}” is certified {c.times>1?`${c.times}× `:''}{c.level}</Text>)}</View>:null}
  {r.star?.expired?.length?<Text style={rf.caption}>Ran out: {r.star.expired.join(', ')}</Text>:null}
  {r.star?.idleEvent?<View style={rf.result}><Text style={rf.resultTitle}>🎟️ You showed up to {r.star.idleEvent.name} and did nothing</Text><Text style={rf.resultBody}>Nobody paid you, and people noticed.{r.star.idleEvent.lost?.length?` −${r.star.idleEvent.lost[0].amount} Celebrity XP.`:''}</Text></View>:null}
  {vice?(r.mail||[]).filter((m:string)=>!r.showcase?.subjects?.includes(m)).map((m:string,i:number)=><Text key={i} style={rf.caption}>✉️ {m}</Text>)
   :r.mail?.length?<View style={rf.result}>{r.mail.map((m:string,i:number)=><Text key={i} style={rf.resultBody}>📬 {m}</Text>)}</View>:null}
  {!vice&&r.chartEntries?.length?<View style={rf.result}>{r.chartEntries.map((c:any)=><Text key={`${c.chart}:${c.id}`} style={rf.resultTitle}>#{c.rank} on the {c.chart}: “{c.name}”</Text>)}</View>:null}
  {!vice&&r.chartMisses?.length?<View style={rf.result}>{r.chartMisses.map((c:any)=><Text key={c.id} style={rf.resultBody}>“{c.name}” didn't chart. It had {num(c.had)} {c.unit}; the {c.chart} starts at about {num(c.need)} a week.</Text>)}</View>:null}
  {!vice&&r.releases?.filter((x:any)=>x.type!=='Promotional Tours').map((x:any)=><Text key={x.id} style={rf.caption}>{x.name} · {num(x.sales)} {x.type==='Album'?'units':x.type==='Video Shoots'?'views':'chart points'} · {usd(x.revenue)}</Text>)}
  {!vice&&r.shows?.map((x:any,i:number)=><Text key={i} style={rf.caption}>🎤 {x.venue}: {num(x.crowd)}/{num(x.capacity)} · {usd(x.revenue)}</Text>)}
 </ScrollView>;
}
// The week's ledger, drawn on parchment: a steward's page of tithes, rent and the week's changes.
const rf=StyleSheet.create({
 kicker:{fontFamily:F.caps,fontSize:11,letterSpacing:2,color:V.chrome,textTransform:'uppercase'},
 heading:{fontFamily:F.display,fontSize:24,lineHeight:30,color:V.moon,marginTop:-4},
 rule:{height:1,backgroundColor:'rgba(60,38,16,.2)',marginVertical:2},
 row:{flexDirection:'row',alignItems:'flex-start',gap:12},
 body:{flex:1,fontFamily:F.semi,fontSize:15,lineHeight:21,color:V.chrome},
 value:{fontFamily:F.heavy,fontSize:15,lineHeight:21,color:V.moon,textAlign:'right',flexShrink:1,maxWidth:'62%'},
 caption:{fontFamily:F.body,fontStyle:'italic',fontSize:14,lineHeight:20,color:V.chrome},
 result:{borderLeftWidth:3,borderLeftColor:V.amber,paddingLeft:12,paddingVertical:4,gap:2},
 resultTitle:{fontFamily:F.caps,fontSize:14.5,color:V.moon},
 resultBody:{fontFamily:F.body,fontSize:14,lineHeight:20,color:V.chrome},
 errorText:{fontFamily:F.semi,fontSize:14,color:V.pink},
});

