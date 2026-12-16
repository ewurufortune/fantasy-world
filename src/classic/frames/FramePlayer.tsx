import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Animated,Easing,Pressable,StyleSheet,View} from 'react-native';
import {useFonts} from 'expo-font';
import Text from '../../CampaignText';
import {GameButton} from '../../GameUI';
import {InsetView} from '../../SafeInsets';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useReducedMotion} from '../charts/fx';
import {RewardPanel} from '../Rewards';
import {useHoldMoments} from '../moment-gate';
import * as Star from '../../../strategy/classic-star.js';
import type {Appearance} from '../../character-types';
import {useShow} from '../places/show-context';
import {fill,type FrameKind,type FramePlan} from './plans';
import {LOOPING,beatSeconds,clipSeconds,poseHolds} from './timing';
// The next move is cued 0.15 s before the last one ends: the character drops a cue that lands just as a move finishes.
import {Stage,type Shot} from './Stage';
import {scenePartner,partnerBeats} from './partner';
import {poseAt} from '../places/snap';
import {cachedPose,requestPose,PoseRenderer} from '../../PortraitCache';
import {type ChromeProps,type FrameProps} from './Chrome';
import {BoardFrame,CrowdFrame,HeraldFrame,LetterFrame} from './RealmFrames';
import {F} from '../vice/theme';

const ST:any=Star;

// Plays an action inside its frame, in five beats:
// 1. the frame arrives, 2. your character performs inside it, 3. the frame reacts (counters climb, comments pop in,
// the cover lines land), 4. the reward card slides in on its own once the performance is over, 5. you tap to carry on.
// Skip jumps straight to the reward. With Reduce Motion on, the frame shows its finished still.
type Phase='loading'|'intro'|'perform'|'react'|'reward';
const REACT_MS=1700,INTRO_MS=380,LOAD_TIMEOUT_MS=6000,PARTNER_TIMEOUT_MS=9000;

/** How each frame is laid out: the camera's shot, the frame's shape (width ÷ height) and what shows while it loads. */
type Look={shot:Shot;aspect?:number;max?:number;loading:string;chrome:(p:FrameProps)=>React.ReactNode};
// Fantasy World: every kind plays in one of the Realms' own frames (RealmFrames.tsx). The template's phone-screen
// chromes (Chrome.tsx, VideoFrames.tsx, PhotoFrames.tsx) stay in the tree but nothing routes to them.
const crowd=(aspect=9/16,shot:Shot='waist'):Look=>({shot,aspect,loading:'The crowd gathers…',chrome:p=><CrowdFrame {...p}/>});
const board=(shot:Shot='knees'):Look=>({shot,loading:'Nailing it to the Bards’ Board…',chrome:p=><BoardFrame {...p}/>});
const herald=(aspect=.7,shot:Shot='knees'):Look=>({shot,aspect,loading:'The herald clears his throat…',chrome:p=><HeraldFrame {...p}/>});
const LOOKS:Record<FrameKind,Look>={
<<<<<<< HEAD
 tiktok:{shot:'knees',aspect:9/16,loading:'Rolling…',chrome:p=><TikTokChrome {...p}/>},
 igStory:{shot:'knees',aspect:9/16,loading:'Rolling…',chrome:p=><StoryChrome {...p}/>},
 igPost:{shot:'full',loading:'Taking the shot…',chrome:p=><PostChrome {...p}/>},
 x:{shot:'knees',loading:'Posting…',chrome:p=><XChrome {...p}/>},
 youtube:{shot:'waist',aspect:.72,loading:'Loading video…',chrome:p=><YouTubeChrome {...p}/>},
 live:{shot:'waist',aspect:9/16,loading:'The bards gather…',chrome:p=><LiveChrome {...p}/>},
 fancam:{shot:'crowd',aspect:9/16,loading:'Phones up…',chrome:p=><FanCamChrome {...p}/>},
 studio:{shot:'waist',aspect:.95,loading:'Recording…',chrome:p=><StudioChrome {...p}/>},
 tv:{shot:'waist',aspect:.92,loading:'On air in 3, 2, 1…',chrome:p=><TVChrome {...p}/>},
 podcast:{shot:'waist',aspect:.9,loading:'On air…',chrome:p=><PodcastChrome {...p}/>},
 filmset:{shot:'knees',aspect:.95,loading:'Quiet on set…',chrome:p=><FilmSetChrome {...p}/>},
 commercial:{shot:'knees',aspect:1.36,max:520,loading:'Rolling…',chrome:p=><CommercialChrome {...p}/>},
 carpet:{shot:'full',aspect:.72,loading:'Arriving…',chrome:p=><CarpetChrome {...p}/>},
 magazine:{shot:'knees',aspect:.74,loading:'Lights up…',chrome:p=><MagazineChrome {...p}/>},
 paparazzi:{shot:'knees',aspect:.72,loading:'Click…',chrome:p=><PaparazziChrome {...p}/>},
 news:{shot:'waist',aspect:.78,loading:'Breaking…',chrome:p=><NewsChrome {...p}/>},
 texts:{shot:'waist',aspect:9/16,loading:'',chrome:p=><TextsChrome {...p}/>},
 mugshot:{shot:'chest',aspect:.72,loading:'Booking…',chrome:p=><MugshotChrome {...p}/>},
 sketch:{shot:'knees',aspect:1.05,max:520,loading:'Sketching…',chrome:p=><SketchChrome {...p}/>},
 billboard:{shot:'knees',aspect:.7,loading:'Going up…',chrome:p=><BillboardChrome {...p}/>},
 cctv:{shot:'full',aspect:.8,loading:'Pulling the tape…',chrome:p=><CctvChrome {...p}/>},
=======
 tiktok:board(),igStory:crowd(9/16,'knees'),igPost:board('full'),x:board(),
 youtube:herald(.66,'waist'),live:crowd(),fancam:crowd(9/16,'crowd'),studio:herald(.7,'waist'),tv:herald(.66,'waist'),
 podcast:herald(.7,'waist'),filmset:herald(),commercial:herald(),carpet:herald(.66,'full'),magazine:herald(),
 paparazzi:herald(),news:herald(.66,'waist'),texts:{shot:'waist',aspect:9/16,loading:'',chrome:p=><LetterFrame {...p}/>},
 mugshot:herald(.7,'chest'),sketch:herald(),billboard:herald(),cctv:herald(.7,'full'),
>>>>>>> fw-deeds
};
const handleOf=(name:string)=>'@'+name.toLowerCase().replace(/[^a-z0-9_.]/g,'');
function latestSong(game:any){
 const songs=(game?.packages?.released||[]).filter((p:any)=>p.type==='Studio Recording');
 return songs.sort((a:any,b:any)=>(b.releaseWeek||0)-(a.releaseWeek||0))[0]?.name||null;
}
/** How many people see it: grows with your levels and how big a moment it is. */
function reach(game:any,heat:number,seed:string){
 const stats=ST.starStatus(game).stats as {level:number}[],avg=stats.reduce((n,x)=>n+x.level,0)/Math.max(1,stats.length);
 let v=0;for(const ch of seed)v=(v*31+ch.charCodeAt(0))%9973;
 const views=Math.round(900*Math.pow(2.6,avg-1)*heat*(.8+(v%50)/100));
 return {views,likes:Math.round(views*.11),replies:Math.round(views*.002),shares:Math.round(views*.004)};
}
/** The celebrity with you in this frame and their picture: drawn at once if it's cached, else taken once by the hidden
 * PoseRenderer (the frame plays meanwhile and they fade in when it's ready). A partner with moves of their own (a Vice
 * City frame's cast) has a picture for each beat, and shows the beat's picture once it's ready. */
function usePartner(result:any,plan:FramePlan,beat:number){
 const partner=useMemo(()=>scenePartner(result,plan),[result,plan]);
 const poses=useMemo(()=>partnerBeats(plan).map(b=>({action:b.action,musicMode:b.musicMode,talking:b.talking,at:poseAt(b.action)})),[plan]);
 const [uris,setUris]=useState<(string|null)[]>(()=>partner?poses.map(p=>cachedPose(partner.look,p)):[]);
 useEffect(()=>{
  if(!partner)return;
  let live=true;
  setUris(poses.map(p=>cachedPose(partner.look,p)));
  poses.forEach((p,i)=>{if(!cachedPose(partner.look,p))requestPose(partner.look,p).then(u=>{if(live)setUris(v=>{const n=v.slice();n[i]=u;return n;});}).catch(()=>{});});
  return ()=>{live=false;};
 },[partner,poses]);
 const at=Math.max(0,Math.min(beat,poses.length-1));
 // Until this beat's picture is ready, hold the last one that is.
 const uri=uris[at]??uris.slice(0,at).reverse().find(Boolean)??uris.find(Boolean)??null;
 return partner?{name:partner.name,uri}:null;
}
const whoOf=(r:any)=>r?.with||(typeof r?.who==='string'?r.who:r?.who?.name)||null;

// `outcome` replaces the reward card (the weekly showcase shows the night's numbers instead of XP).
// `ownButton`: the outcome carries its own way on (a decision), so there's no Continue under it.
export function FramePlayer({game,plan,result,name,appearance,withName,onDone,outcome,ownButton}:{game:any;plan:FramePlan;result:any;name:string;appearance:Appearance;withName?:string|null;onDone:()=>void;outcome?:ReactNode;ownButton?:boolean}){
 useHoldMoments(true);
 const reducedNow=useReducedMotion(),reducedRef=useRef(reducedNow);reducedRef.current=reducedNow;
 useFonts({BrandBold:require('../../../assets/fonts/branding/BebasNeue-Regular.ttf'),BrandSignature:require('../../../assets/fonts/branding/Allura-Regular.ttf')});
 const [phase,setPhase]=useState<Phase>('loading'),[beat,setBeat]=useState(-1),[progress,setProgress]=useState(0);
 const partner=usePartner(result,plan,beat);
 const [size,setSize]=useState({w:0,h:0}),insets=useSafeAreaInsets();
 const look=LOOKS[plan.kind],onCamera=plan.kind!=='texts';
 const show=useShow();
 const words=useMemo(()=>({name,with:withName||partner?.name||whoOf(result),song:result?.song||latestSong(game),venue:show.venue,event:show.event}),[name,withName,partner?.name,result,game,show]);
 const said=useMemo(()=>({caption:fill(plan.caption,words),tag:plan.tag?fill(plan.tag,words):undefined,title:fill(plan.title,words),sub:fill(plan.sub,words),from:fill(plan.from,words),
  lines:plan.lines.map(t=>fill(t,words)),comments:plan.comments.map(t=>fill(t,words))}),[plan,words]);
 // A deed before the crowd knows its own onlookers; everything else reaches as far as your stats carry it.
 const counts=useMemo(()=>{const c=reach(game,plan.heat,(result?.id||'')+game.week);return plan.views?{...c,views:plan.views}:c;},[]);
 const timers=useRef<ReturnType<typeof setTimeout>[]>([]);
 const later=(ms:number,fn:()=>void)=>{timers.current.push(setTimeout(fn,ms));};
 useEffect(()=>()=>timers.current.forEach(clearTimeout),[]);

 // When the performance ends. A photo freezes on the last pose's flash instead of waiting for the move to settle.
 const {starts,end}=useMemo(()=>{
  let at=0;const starts:number[]=[];
  plan.beats.forEach((b,i)=>{starts.push(at);if(i<plan.beats.length-1)at+=Math.max(.3,beatSeconds(b)-(b.seconds==null&&!LOOPING.has(b.action)?.15:0));});
  const last=plan.beats[plan.beats.length-1],holds=poseHolds(last.action);
  const tail=plan.photo&&onCamera?(holds.length?holds[holds.length-1]+.15:beatSeconds(last)*.8):beatSeconds(last);
  return {starts,end:at+tail};
 },[plan]);
 const clip=end||clipSeconds(plan.beats);

 // 1. Wait for the character (or give up waiting after a few seconds), then bring the frame in.
 // Someone in the scene with you is waited for too, so they're there from the first beat rather than fading in halfway.
 const ready=useRef(false),[shown,setShown]=useState(false);
 const start=()=>{if(ready.current)return;ready.current=true;setPhase('intro');later(INTRO_MS,()=>reducedRef.current?finish():perform());};
 useEffect(()=>{if(!onCamera){start();return;}const t=setTimeout(start,partner?PARTNER_TIMEOUT_MS:LOAD_TIMEOUT_MS);return()=>clearTimeout(t);},[]);
 useEffect(()=>{if(shown&&(!partner||partner.uri))start();},[shown,partner?.uri]);
 // 2. Each move in turn, timed from its length; a flash for each pose struck in a photo.
 function perform(){
  setPhase('perform');
  plan.beats.forEach((b,i)=>{later(starts[i]*1000,()=>setBeat(i));if(plan.photo)poseHolds(b.action).forEach(h=>{if(starts[i]+h<=end)later((starts[i]+h)*1000,pop);});});
  later(end*1000,finish);
  const t0=Date.now(),id=setInterval(()=>{const k=Math.min(1,(Date.now()-t0)/1000/clip);setProgress(k);if(k>=1)clearInterval(id);},100);
  timers.current.push(id as any);
 }
 // 3 and 4. The frame reacts, then the reward card comes in by itself.
 // A notice whose replies open, or the crowd's shouts, stays up long enough to read them.
 function finish(){setProgress(1);setPhase(p=>p==='reward'?p:'react');later(reducedRef.current?300:plan.sheet?REACT_MS+2800:plan.variant==='stream'?REACT_MS+1500:REACT_MS,()=>setPhase('reward'));}
 function skip(){timers.current.forEach(clearTimeout);timers.current=[];setProgress(1);setPhase('reward');}

 const b=beat>=0?plan.beats[beat]:plan.beats[0];
 const dressed=useMemo(()=>({...appearance,musicMode:beat>=0?b?.musicMode??0:0,talkMode:beat>=0&&b?.talking?1:0}),[appearance,beat,b?.musicMode,b?.talking]);
 const still=plan.photo&&(phase==='react'||phase==='reward');
 const action={id:beat>=0?b.action:1,sequence:beat+1};

 const enter=useRef(new Animated.Value(0)).current,flash=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(phase==='intro')Animated.timing(enter,{toValue:1,duration:INTRO_MS,easing:Easing.out(Easing.back(1.2)),useNativeDriver:false}).start();},[phase]);
 // A flash of light for each pose struck, and one as the moment is caught.
 function pop(){if(reducedRef.current)return;flash.setValue(.85);Animated.timing(flash,{toValue:0,duration:450,useNativeDriver:false}).start();}
 useEffect(()=>{if(phase==='react'&&plan.photo&&onCamera)pop();},[phase]);

 const stage=onCamera?<Stage fx backdrop={plan.backdrop} appearance={dressed} action={action} shot={look.shot} paused={still} seated={plan.seated} blur={plan.blur} seed={plan.title+plan.caption} onReady={()=>setShown(true)} partner={partner?{uri:partner.uri}:undefined} crowd={plan.crowd}/>:null;
 const picture=<View style={{flex:1}}>{stage}<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#fff',opacity:flash}]}/></View>;
 const reacting=phase==='react'||phase==='reward',started=phase==='perform'||reacting;
 // A bard's or a herald's notice shows their name; yours shows yours.
 const props:ChromeProps&FrameProps={name:plan.poster?.name||name,handle:plan.poster?.handle||handleOf(name),sheet:plan.sheet,commenters:plan.commenters,source:plan.source?{...plan.source,from:handleOf(name)}:undefined,...said,...counts,progress,reacting,children:picture,variant:plan.variant,phase,started,clip};
 const maxW=Math.max(0,size.w-32),maxH=Math.max(0,size.h-16);
 const box=look.aspect?(()=>{const w=Math.min(maxW,look.max??(look.aspect>=1?560:440),maxH*look.aspect);return {width:w,height:w/look.aspect};})():{width:Math.min(maxW,420)};
 const gains=result?.gains||(result?.xp?{[result.stat||'celebrity']:result.xp}:{});
 return <View style={f.screen}>
  {/* The frame sits below the Skip button and inside the safe area. */}
  <View style={[f.stageArea,{paddingTop:insets.top+56,paddingBottom:insets.bottom+16,paddingLeft:insets.left,paddingRight:insets.right}]}>
   <View style={f.center} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize({w:width,h:height});}}>
    {size.w?<Animated.View style={[box,{opacity:phase==='loading'?0:enter,transform:[{translateY:enter.interpolate({inputRange:[0,1],outputRange:[60,0]})},{scale:enter.interpolate({inputRange:[0,1],outputRange:[.94,1]})}]}]}>{look.chrome(props)}</Animated.View>:null}
    {phase==='loading'&&look.loading?<View pointerEvents="none" style={f.loading}><Text style={f.loadingText}>{look.loading}</Text></View>:null}
   </View>
  </View>
  {partner?<PoseRenderer/>:null}
  {phase!=='reward'?<InsetView edges={['top','right']} pointerEvents="box-none" style={f.skipWrap}><Pressable accessibilityRole="button" accessibilityLabel="Skip" onPress={skip} style={({pressed})=>[f.skip,{opacity:pressed?.7:1}]}><Text style={f.skipText}>Skip ›</Text></Pressable></InsetView>:null}
  {phase==='reward'?<InsetView edges={['bottom','left','right']} style={f.rewardWrap}>
   <View style={f.rewardShade}/>
   <View style={f.rewardBox}>
    {outcome??<RewardPanel game={game} gains={gains} cash={(result?.pay||result?.cash||0)-(result?.cost||0)} energy={result?.energy} levelUps={result?.levelUps}/>}
    {ownButton?null:<GameButton label="Continue" onPress={onDone}/>}
   </View>
  </InsetView>:null}
 </View>;
}

const f=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#1A120C'},
 stageArea:{flex:1},
 center:{flex:1,alignItems:'center',justifyContent:'center'},
 loading:{position:'absolute',alignSelf:'center'},
 loadingText:{color:'rgba(246,231,193,.85)',fontFamily:F.caps},
 skipWrap:{position:'absolute',top:0,right:0,padding:12},
 skip:{backgroundColor:'rgba(26,18,12,.7)',borderRadius:6,borderWidth:1,borderColor:'#C9A24A',paddingVertical:8,paddingHorizontal:12},
 skipText:{color:'#F6E7C1',fontFamily:F.caps,fontSize:13},
 rewardWrap:{position:'absolute',left:0,right:0,top:0,bottom:0,justifyContent:'flex-end'},
 rewardShade:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:'rgba(26,18,12,.45)'},
 rewardBox:{padding:16,gap:12},
});
