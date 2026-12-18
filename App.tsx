import './src/realm-rooms';
import {preloadCharacter} from './src/Character';
import {setMusicVolume,setEffectsVolume} from './src/audio';
import {setSceneFxSettings} from './src/scene-fx/settings';
import CareerSlotPicker from './src/purchases/CareerSlotPicker';
import {startCareerInSlot} from './src/purchases/career-slots';
import {readMembership} from './src/purchases/membership';
import {usePremium} from './src/purchases/premium-access';
import FirstLanguage from './src/FirstLanguage';
import {OFFERED_LANGUAGES} from './src/localization/index.mjs';
import {setLanguage} from './src/localization/index.mjs';
import StoryMode from './src/StoryMode';
import ClassicMode from './src/ClassicMode';
import ClassicSlotPicker from './src/classic/ClassicSlotPicker';
import {loadClassic,listClassicSlots} from './src/classic/classic-store';
import {preloadCityMap} from './src/classic/cities/preload';
import GameLanding from './src/GameLanding';
import MenuHelp from './src/MenuHelp';
import StoreScreen from './src/purchases/StoreScreen';
import {DEFAULT_SETTINGS,loadSettings,saveSettings} from './src/strategy/settings-store';
import Text from './src/CampaignText';
import {attachPlayerIdentity,newPlayerProfile,playerName,savedPlayerIdentity} from './src/strategy/player-identity.mjs';
import BackgroundChoice from './src/BackgroundChoice';
import {loadCampaign,saveCampaign} from './src/strategy/campaign-store';
import {runtime} from './src/strategy/engine-runtime';
import AudioHost from './src/AudioHost';
import {GameButton,HomeButton} from './src/GameUI';
import {ViceBackdrop} from './src/ViceMenu';
import {useEffect,useState} from 'react';
import {useGoingLiveFonts} from './src/classic/vice/theme';
import {SafeAreaView,SafeAreaProvider,initialWindowMetrics} from 'react-native-safe-area-context';
import {InsetView} from './src/SafeInsets';
import {ActivityIndicator,Modal,Platform,StyleSheet,View} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import CharacterCreation from './src/CharacterCreation';
import {OriginPicker} from './src/classic/ClassicOrigin';
import PlayerCustomization from './src/PlayerCustomization';
import StrategyCampaign from './src/StrategyCampaign';
import {generateRandomCharacter} from './src/random-character.mjs';
import type {Appearance} from './src/character-types';
import type {PlayerProfile} from './src/character-types';
import {loadProfile,saveProfile} from './src/strategy/profile-store';
import {markInteractive,wrapObserveRoot} from './src/observe';
// Development on the web: ?tiles=<place> shows every action tile at a place (src/classic/places/TileGallery).
const tileGallery=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('tiles'):null;
// ?instagram=home|reels|messages|search|profile|npc|post|thread previews the Instagram app (src/classic/ep1/InstagramPreview).
const instagramPreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('instagram'):null;
const tiktokGallery=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('tiktoks'):null;
// ?phonecall=ring|talk|deal previews the phone-call split screen (src/classic/PhoneCallPreview).
const phonePreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('phonecall'):null;
// ?scene=drake|collab|date|surprise|yacht|dance|photo previews an action scene with the celebrity you're with.
const scenePreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('scene'):null;
// ?beef=backlot | sheet:backlot | scene:backlot.radio previews the beef strip (src/classic/places/BeefPreview).
// ?offers=vicecity:worldcenter:2 | sl_london:ld-studio:0:Chunkz previews a place's opportunity tickets (src/classic/places/OffersPreview).
const offersPreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('offers'):null;
// ?conquest=winterfell | winterfell:held | winterfell:new previews a place's ruler card and attack scene (src/classic/places/ConquestPreview).
const conquestPreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('conquest'):null;
const beefPreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('beef'):null;
// ?backstory=picker:famous-parent | messages:the-block | thread:the-block:ma previews the backstory step and the texts
// from your backstory's people (src/classic/BackstoryPreview).
// ?operations=1|new previews the operations screen (src/classic/OperationsPreview).
const operationsPreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('operations'):null;
// ?streamresult=peak|plain|big|banned previews the after-stream card (src/classic/StreamResultPreview).
// ?moment=<id>[&move=<action id>&followers=N] plays a real action with that awkward moment (src/classic/MomentPreview).
const momentPreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('moment'):null;
const streamResultPreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('streamresult'):null;
const vicePreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('vice'):null;
// ?producing=1|new|session previews the producer screen (src/classic/ProducingPreview).
const producingPreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('producing'):null;
// ?social=ig-compose|ig-posted|ig-dm|ig-deal|ig-profile|tt-types|tt-compose|tt-posted|tt-profile|deals-ig|deals-tt|deals-empty|flight
// previews posting on Instagram and TikTok as actions, and the deals it brings (src/classic/ep1/SocialPreview).
const socialPreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('social'):null;
// ?streamframe=<action id>&angle=live|clip|local|story|vlog|x|news|pap|plain&followers=N plays a Streamer Life place action the
// way it went out: a clipper's TikTok, a local page's post, your own stream (src/classic/StreamFramePreview).
const streamFramePreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('streamframe'):null;
// ?deeds[=<deed id>] lists every deed scene to click through and replay (src/classic/deed-cinema/DeedBrowser).
const deedBrowser=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('deeds'):null;
// ?showcase=premiere|irl24|charity|subathon|fightcard|festival|milestone|milestone100k|twitchcon|callout|raid|rivalwin|heat|unban
// opens the real Streamer Life career on a save whose next week brings that weekly showcase moment (src/classic/ShowcasePreview).
const showcasePreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('showcase'):null;
const backstoryPreview=__DEV__&&Platform.OS==='web'&&typeof location!=='undefined'?new URLSearchParams(location.search).get('backstory'):null;
function App(){if(socialPreview){const SocialPreview=require('./src/classic/ep1/SocialPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><SocialPreview state={socialPreview}/></SafeAreaProvider>;}
 if(vicePreview){const {ViceShellPreview}=require('./src/classic/OperationsPreview');const ClassicMode=require('./src/ClassicMode').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><ViceShellPreview render={()=><ClassicMode slot={4} name="Rico Vale" onBack={()=>{}}/>}/></SafeAreaProvider>;}
 if(showcasePreview){const ShowcasePreview=require('./src/classic/ShowcasePreview').default;const ClassicMode=require('./src/ClassicMode').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><ShowcasePreview state={showcasePreview} render={()=><ClassicMode slot={4} name="Nova" onBack={()=>{}}/>}/></SafeAreaProvider>;}
 if(momentPreview){const MomentPreview=require('./src/classic/MomentPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><MomentPreview id={momentPreview}/></SafeAreaProvider>;}
 if(streamResultPreview){const StreamResultPreview=require('./src/classic/StreamResultPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><StreamResultPreview state={streamResultPreview}/></SafeAreaProvider>;}
 if(operationsPreview){const OperationsPreview=require('./src/classic/OperationsPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><OperationsPreview state={operationsPreview}/></SafeAreaProvider>;}
 if(producingPreview){const ProducingPreview=require('./src/classic/ProducingPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><ProducingPreview state={producingPreview}/></SafeAreaProvider>;}
 if(backstoryPreview){const BackstoryPreview=require('./src/classic/BackstoryPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><BackstoryPreview state={backstoryPreview}/></SafeAreaProvider>;}
 if(deedBrowser!==null){const DeedBrowser=require('./src/classic/deed-cinema/DeedBrowser').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><DeedBrowser start={deedBrowser}/></SafeAreaProvider>;}
 if(streamFramePreview){const StreamFramePreview=require('./src/classic/StreamFramePreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><StreamFramePreview id={streamFramePreview}/></SafeAreaProvider>;}
 if(offersPreview){const OffersPreview=require('./src/classic/places/OffersPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><OffersPreview state={offersPreview}/></SafeAreaProvider>;}
 if(conquestPreview){const ConquestPreview=require('./src/classic/places/ConquestPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><ConquestPreview state={conquestPreview}/></SafeAreaProvider>;}
 if(beefPreview){const BeefPreview=require('./src/classic/places/BeefPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><BeefPreview state={beefPreview}/></SafeAreaProvider>;}
 if(scenePreview){const ScenePartnerPreview=require('./src/classic/ScenePartnerPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><ScenePartnerPreview state={scenePreview}/></SafeAreaProvider>;}
 if(phonePreview){const PhoneCallPreview=require('./src/classic/PhoneCallPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><PhoneCallPreview state={phonePreview}/></SafeAreaProvider>;}
 if(instagramPreview){const InstagramPreview=require('./src/classic/ep1/InstagramPreview').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><InstagramPreview state={instagramPreview}/></SafeAreaProvider>;}
 if(tiktokGallery){const TikTokGallery=require('./src/classic/ep1/TikTokGallery').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><TikTokGallery which={tiktokGallery}/></SafeAreaProvider>;}
 if(tileGallery){const TileGallery=require('./src/classic/places/TileGallery').default;return <SafeAreaProvider initialMetrics={initialWindowMetrics}><TileGallery place={tileGallery}/></SafeAreaProvider>;}
 return <SafeAreaProvider initialMetrics={initialWindowMetrics}><View style={{flex:1}}><AudioHost/><AppContent/></View></SafeAreaProvider>;}
export default wrapObserveRoot(App);
function AppContent(){
 useGoingLiveFonts();
 useEffect(()=>{void preloadCharacter().catch(()=>{});},[]);
 // Fetch the last-played Classic save's city map at launch, so opening that save shows the map at once.
 useEffect(()=>{listClassicSlots().then(slots=>{const last=slots.find(x=>x.last)||slots.find(x=>x.occupied);if(last)void preloadCityMap((last as any).city||'vicecity');}).catch(()=>{});},[]);
 const [screen,setScreen]=useState<'home'|'create'|'customize'|'background'|'campaign'|'settings'|'help'|'story'|'classic'|'classicOrigin'|'store'>('home');
 const [profile,setProfile]=useState<PlayerProfile>({name:'',stageName:'',gender:'',created:false});
 const [appearance,setAppearance]=useState<Appearance>(()=>generateRandomCharacter());
 const [settings,setSettings]=useState(DEFAULT_SETTINGS),[savingSettings,setSavingSettings]=useState(false);
 const [settingsReady,setSettingsReady]=useState(false),[settingsError,setSettingsError]=useState('');
 async function readSettings(){setSettingsError('');try{const value=await loadSettings();setSettings(value);setLanguage(value.language);setSettingsReady(true);}catch{setSettingsError('Could not load settings. Please try again.');}}
 useEffect(()=>{void readSettings();},[]);
 async function toggleTutorial(value:boolean){setSavingSettings(true);setError('');try{const next={...settings,tutorial:value};await saveSettings(next);setSettings(next);}catch{setError('Could not save settings. Please try again.');}finally{setSavingSettings(false);}}
 useEffect(()=>setMusicVolume(settings.musicVolume),[settings.musicVolume]);
 useEffect(()=>setEffectsVolume(settings.effectsVolume),[settings.effectsVolume]);
 useEffect(()=>setSceneFxSettings({flashing:settings.flashingLights,sceneSounds:settings.sceneSounds}),[settings.flashingLights,settings.sceneSounds]);
 async function changeSceneFx(change:{flashingLights?:boolean;sceneSounds?:boolean}){if(savingSettings)return;setSavingSettings(true);try{const next={...settings,...change};await saveSettings(next);setSettings(next);}catch{setError('Could not save settings. Please try again.');}finally{setSavingSettings(false);}}
 async function changeEffectsVolume(effectsVolume:number){if(savingSettings)return;setSavingSettings(true);try{const next={...settings,effectsVolume};await saveSettings(next);setSettings(next);}catch{setError('Could not save settings. Please try again.');}finally{setSavingSettings(false);}}
 async function changeMusicVolume(musicVolume:number){if(savingSettings)return;setSavingSettings(true);try{const next={...settings,musicVolume};await saveSettings(next);setSettings(next);}catch{setError('Could not save settings. Please try again.');}finally{setSavingSettings(false);}}
 async function changePlayMode(playMode:'simple'|'complex'){if(savingSettings)return;setSavingSettings(true);setError('');try{const next={...settings,playMode};await saveSettings(next);setSettings(next);}catch{setError('Could not save settings. Please try again.');}finally{setSavingSettings(false);}}
 async function changeBillboardStyle(billboardStyle:'classic'|'modern'){setSavingSettings(true);setError('');try{const next={...settings,billboardStyle};await saveSettings(next);setSettings(next);}catch{setError('Could not save settings. Please try again.');}finally{setSavingSettings(false);}}
 async function changeLanguage(language:string){if(savingSettings)return;setSavingSettings(true);setError('');try{const next={...settings,language,languageChosen:true};await saveSettings(next);setSettings(next);setLanguage(language);}catch{setError('Could not save settings. Please try again.');}finally{setSavingSettings(false);}}
 const [destination,setDestination]=useState<'campaign'|'story'|'classic'>('campaign');
 // A new Classic game picks a backstory and starting age after the customizer; a save being continued never does.
 const [classicNew,setClassicNew]=useState(false),[classicOrigin,setClassicOrigin]=useState<{id:string;age:number}|null>(null),[originPick,setOriginPick]=useState<string|undefined>();
 const [starting,setStarting]=useState(false),[hasCampaign,setHasCampaign]=useState(false);
 const [newSlot,setNewSlot]=useState(0),[storeFrom,setStoreFrom]=useState<'home'|'background'|'classicOrigin'>('home');
 const [newPrompt,setNewPrompt]=useState(false),[fresh,setFresh]=useState(false);
 const [classicSlot,setClassicSlot]=useState(0),[classicPrompt,setClassicPrompt]=useState(false);
 // Continuing a Classic save brings back the star it was played with; a new game starts from a fresh character.
 async function continueClassic(n:number){setError('');try{const save=await loadClassic(n),id=save?.playerIdentity;void preloadCityMap(save?.star?.city||'vicecity');const known=!!(id?.profile&&id?.appearance);if(known){setProfile({...id.profile,created:true});setAppearance(id.appearance);}setClassicSlot(n);setClassicNew(false);setClassicOrigin(null);setDestination('classic');setClassicPrompt(false);setScreen(known||profile.created?'classic':'create');}catch{setError('Could not open that Career Mode save. Please retry.');}}
 function newClassic(n:number){setClassicSlot(n);setClassicNew(true);setClassicOrigin(null);setDestination('classic');setProfile(newPlayerProfile(profile));setClassicPrompt(false);setScreen('create');}
 const [ready,setReady]=useState(false),[error,setError]=useState('');
 // Strategy Mode and Story Mode are Premium. The home menu shows Strategy Mode only once Premium is active.
 const [premium,recheckPremium]=usePremium();
 useEffect(()=>{if(ready&&settingsReady)markInteractive();},[ready,settingsReady]);
 useEffect(()=>{Promise.all([loadProfile(),loadCampaign()]).then(([profileSave,campaign])=>{setHasCampaign(!!campaign);const saved=savedPlayerIdentity(campaign,profileSave);if(saved?.profile&&saved?.appearance){setProfile(saved.profile);setAppearance(saved.appearance);}}).catch(()=>setError('Your character could not be loaded. Please retry.')).finally(()=>setReady(true));},[]);
 async function begin(){if(destination==='story'||destination==='classic'){try{const next={...profile,created:true};await saveProfile({profile:next,appearance});setProfile(next);setScreen(destination==='classic'&&classicNew?'classicOrigin':destination);}catch{setError('Could not save your character. Please retry.');}return;}if(fresh||!profile.created){setError('');setScreen('background');return;}await finish();}
 async function finish(background?:string,groups:string[]=[],boosts:string[]=[]){if(starting)return;setStarting(true);setError('');const next={...profile,created:true};try{const s=background?runtime.createGame(Math.floor(Math.random()*100000)+1,{background,groups,boosts,playMode:settings.playMode,membership:await readMembership(),name:playerName(profile)}):await loadCampaign();if(s){attachPlayerIdentity(s,next,appearance);if(background)await startCareerInSlot(newSlot,s);else await saveCampaign(s);setHasCampaign(true);}if(background)setFresh(false);await saveProfile({profile:next,appearance});setProfile(next);setScreen('campaign');}catch{setError('Could not save your character and Strategy Mode game. Please retry.');}finally{setStarting(false);}}
 if(!settingsReady)return <SafeAreaView style={{flex:1,backgroundColor:'#fff2ff',justifyContent:'center',alignItems:'center',gap:16}}>{settingsError?<><Text accessibilityRole="alert">{settingsError}</Text><GameButton label="Retry" onPress={()=>void readSettings()}/></>:<ActivityIndicator color="#785397"/>}</SafeAreaView>;
 // One language on offer (src/localization OFFERED_LANGUAGES): no picker.
 if(!settings.languageChosen&&OFFERED_LANGUAGES.length>1)return <FirstLanguage busy={savingSettings} error={error} onChoose={value=>void changeLanguage(value)}/>;
 if(screen==='store')return <StoreScreen page="premium" onBack={()=>{if(storeFrom==='background'){setStoreFrom('home');setScreen('background');return;}if(storeFrom==='classicOrigin'){setStoreFrom('home');setScreen('classicOrigin');return;}void recheckPremium();void Promise.all([loadProfile(),loadCampaign()]).then(([p,c])=>{setHasCampaign(!!c);const saved=savedPlayerIdentity(c,p);if(saved?.profile&&saved?.appearance){setProfile(saved.profile);setAppearance(saved.appearance);}setScreen('home');}).catch(()=>setError('Could not load the saved career. Please retry.'));}}/>;
 if(screen==='settings'||screen==='help')return <><MenuHelp flashingLights={settings.flashingLights} onFlashingLights={value=>void changeSceneFx({flashingLights:value})} sceneSounds={settings.sceneSounds} onSceneSounds={value=>void changeSceneFx({sceneSounds:value})} effectsVolume={settings.effectsVolume} onEffectsVolume={value=>void changeEffectsVolume(value)} musicVolume={settings.musicVolume} onMusicVolume={value=>void changeMusicVolume(value)} playMode={settings.playMode} onPlayMode={value=>void changePlayMode(value)} billboardStyle={settings.billboardStyle} onBillboardStyle={value=>void changeBillboardStyle(value)} language={settings.language} onLanguage={value=>void changeLanguage(value)} page={screen} tutorial={settings.tutorial} busy={savingSettings} onToggle={value=>void toggleTutorial(value)} onBack={()=>setScreen('home')}/>{error?<Text accessibilityRole="alert">{error}</Text>:null}</>;
 if(screen==='background')return <BackgroundChoice name={playerName(profile)} onBack={()=>setScreen('create')} onChoose={(id,groups,boosts)=>void finish(id,groups,boosts)} busy={starting} error={error}/>;
 if(screen==='story')return <StoryMode name={playerName(profile)} appearance={appearance} gender={profile.gender} onBack={()=>setScreen('home')}/>;
 if(screen==='classicOrigin')return <OriginPicker name={playerName(profile)} appearance={appearance} initial={originPick} onPremium={()=>{setOriginPick('famous-parent');setStoreFrom('classicOrigin');setScreen('store');}} onBack={()=>setScreen('create')} onChoose={(id,age)=>{setClassicOrigin({id,age:age??20});setClassicNew(false);setScreen('classic');}}/>;
 if(screen==='classic')return <ClassicMode key={classicSlot} slot={classicSlot} name={playerName(profile)} profile={profile} appearance={appearance} origin={classicOrigin} onBack={()=>{setClassicOrigin(null);setScreen('home');}}/>;
 if(screen==='campaign')return <StrategyCampaign playMode={settings.playMode} tutorialEnabled={settings.tutorial} appearance={appearance} name={playerName(profile)} onBack={()=>setScreen('home')}/>;
 if(screen==='customize')return <PlayerCustomization appearance={appearance} onSave={v=>{setAppearance(v);setScreen('create');}} onCancel={()=>setScreen('create')}/>;
 return <ViceBackdrop style={styles.root}><StatusBar style="light"/>{screen==='create'?<><View style={styles.back}><HomeButton compact onPress={()=>{void Promise.all([loadProfile(),loadCampaign()]).then(([p,c])=>{const saved=savedPlayerIdentity(c,p);if(saved){setProfile(saved.profile);setAppearance(saved.appearance);}setFresh(false);setScreen('home');}).catch(()=>setError('Could not restore your saved character.'));}}/></View><CharacterCreation profile={profile} setProfile={setProfile} appearance={appearance} setAppearance={setAppearance} onCustomize={()=>setScreen('customize')} onContinue={begin} continueLabel={destination==='story'?'Enter Story Mode':destination==='classic'?'Continue':fresh||!profile.created?'Choose background':'Enter Strategy Mode'}/></>:<GameLanding appearance={appearance} ready={ready} created={!!profile.created} hasCampaign={hasCampaign} premium={premium}
 onCampaign={()=>{if(!premium){setScreen('store');return;}setDestination('campaign');if(hasCampaign&&!profile.created){setScreen('create');return;}setNewPrompt(true);}}
 onStory={()=>{if(!premium){setScreen('store');return;}setDestination('story');setScreen(profile.created?'story':'create');}}
 onClassic={()=>setClassicPrompt(true)}
 onStore={()=>setScreen('store')} onHelp={()=>setScreen('help')} onSettings={()=>setScreen('settings')} onNew={()=>setClassicPrompt(true)}
 onEdit={()=>{setDestination('campaign');setScreen('create');}}/>}<Modal visible={newPrompt} transparent animationType="fade" onRequestClose={()=>setNewPrompt(false)}><InsetView style={{flex:1}}><View style={{flex:1,backgroundColor:'#000000a6',justifyContent:'center',padding:28}}><CareerSlotPicker onClose={()=>setNewPrompt(false)} onPremium={()=>{setNewPrompt(false);setScreen('store');}} onNew={n=>{setNewSlot(n);setDestination('campaign');setFresh(true);setProfile(newPlayerProfile(profile));setNewPrompt(false);setScreen('create');}} onLoad={()=>{void Promise.all([loadProfile(),loadCampaign()]).then(([p,c])=>{const saved=savedPlayerIdentity(c,p);if(saved){setProfile(saved.profile);setAppearance(saved.appearance);}setHasCampaign(!!c);setFresh(false);setNewPrompt(false);setScreen('campaign');}).catch(()=>setError('Could not load your career.'));}}/></View></InsetView></Modal><Modal visible={classicPrompt} transparent animationType="fade" onRequestClose={()=>setClassicPrompt(false)}><InsetView style={{flex:1}}><View style={{flex:1,backgroundColor:'#000000a6',justifyContent:'center',padding:28}}><ClassicSlotPicker onClose={()=>setClassicPrompt(false)} onContinue={n=>void continueClassic(n)} onNew={newClassic} onPremium={()=>{setClassicPrompt(false);setScreen('store');}}/></View></InsetView></Modal>{error?<Text style={{color:'#FF8A7E',padding:16}}>{error}</Text>:null}</ViceBackdrop>;
}
const styles=StyleSheet.create({root:{flex:1},back:{position:'absolute',top:0,left:0,zIndex:10,padding:16,paddingTop:48}});
