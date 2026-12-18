import * as Stream from '../../strategy/classic-stream.js';
import {memo,useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {F,V} from './vice/theme';
import * as PR from '../../strategy/classic-promo.js';
import {AccessibilityInfo,Animated,Image,Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Modal} from './NoticeModal';
import Text from '../CampaignText';
import {GameButton,GameDialog} from '../GameUI';
import {InsetView} from '../SafeInsets';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LocationScene from '../LocationScene';
import {ShowContext} from './places/show-context';
import {eventTitle} from './places/show';
import ConcertScene from '../ConcertScene';
import {defaultAppearance} from '../character.mjs';
import type {Appearance} from '../character-types';
import {tapHaptic} from '../haptics';
import {sound,sceneAmbience,sceneSound} from '../audio';
import {MOODS,activitySfx,moodFor,sceneActivity,spectacleOf,watcherCount} from '../scene-fx/moods.mjs';
import {activityName} from './stream-activities.mjs';
import * as Star from '../../strategy/classic-star.js';
import * as Pitch from '../../strategy/classic-pitch.js';
import {loveBeats} from './LoveScreens';
import * as Drama from '../../strategy/classic-drama.js';
import {NoticeSheet,nextNotice} from './DramaScreens';
import {NoticeScene} from './NoticeScene';
import * as Cards from '../../strategy/classic-drama-cards.js';
import * as Travel from '../../strategy/classic-travel.js';
import {sceneFor} from './star-scenes';
import {framePlan} from './frames/plans';
import {FramePlayer} from './frames/FramePlayer';
import {moveSeconds,LOOPING} from './frames/timing';
import {useHoldMoments} from './moment-gate';
import {RewardPanel} from './Rewards';
import {generateRandomCharacter} from '../random-character.mjs';
import {usd,s as cs,type P} from './ui';
import {celebLook} from './celeb-look.mjs';
import {artFor,type CityArt} from './cities';
import {useLoop} from './cities/motion';
import {isNight,preloadCityMap} from './cities/preload';
import {PlaceScreen} from './places/screens';
import {StayList} from './places/kit';
import {CLAP_SHOTS} from './places/tile-shots';
import {OpportunityCalendar} from './OpportunityCalendar';
import * as Talent from '../../strategy/classic-talent.js';
import PremiumLock from '../purchases/PremiumLock';
import {cityLocked} from '../../strategy/classic-premium.js';
import {MapEdgeHints,type MapHint} from './MapEdgeHints';
import {deedScene,hasDeedScene} from './deed-cinema/cinema.mjs';
import {useDeedCinema,DeedChrome,Onlookers,SetPieces,type DeedScene} from './deed-cinema/DeedCinema';
import {PoseRenderer} from '../PortraitCache';

// Classic's home: the city map. Pins are the places from Essential Popstar 2.5; tap one for what you can do there.
const ST:any=Star;
export const PLACE_ICON:Record<string,string>={label:'💿',arena:'🏟️',studio:'🎙️',club:'🎻',events:'🏇',backlot:'🎬',yacht:'⛵',jet:'🛩️',police:'🛡️',court:'⚖️',home:'🛏️'};
const PLACE_COLOR:Record<string,string>={label:'#e2558f',arena:'#7a4fd6',studio:'#2f8ce0',club:'#c23fd1',events:'#d8a028',backlot:'#e0722f',yacht:'#1aa6b7',jet:'#5872a8',police:'#3557a8',court:'#8a6a4a',home:'#3fa36b'};
// A city's own places carry their own icon and colour.
const iconOf=(p:any)=>p?.icon||PLACE_ICON[p?.id]||'📍',colorOf=(p:any)=>p?.color||PLACE_COLOR[p?.id]||'#7a6a8a';
export const STAT_ICON:Record<string,string>={fame:'📜',celebrity:'👑',starQuality:'⚔️'};
const STAT_NAME:Record<string,string>={fame:'Renown',celebrity:'Patronage',starQuality:'Gracefulness'};
const W=ST.STAR.map.width,H=ST.STAR.map.height;
export {celebLook};

// ---------- the map art: a pre-rendered 3D city (scripts/build-city-map.mjs) with live traffic on top ----------
// Each city's art, pin positions and animation are in ./cities. Pins float over their landmarks; places keep their map coordinates.
const pinAt=(art:CityArt,p:any):[number,number]=>art.pinAt[p.id]||[p.x,p.y];

// Cars drive closed loops along the street grid (scripts/city-map/city.js writes them with the art): they turn at the corners,
// keep to the right-hand lane and fade out where buildings stand between them and the camera. Each car is one clipped
// cell of a sprite sheet rendered from the map's own camera, so it matches the art; the column follows its heading.
// A sheet has meta.cars.headings columns (4 for a grid: +x,+z,-x,-z; 16 for cities with diagonal and curved roads),
// heading h facing h/headings of a turn from +x toward +z.
const CAR_SPEED=24;// ground units a second
type Route={len:number;pts:number[][];dir:number[][];hide:number[][]};
function steps(keys:number[][],eps:number,value:(v:number)=>number){// [t,v] changes -> a stepwise inputRange/outputRange
 const input=[0],output=[value(keys[0][1])];
 for(const [t0,v] of keys.slice(1)){const t=Math.max(input.at(-1)!,t0);input.push(Math.max(input.at(-1)!,t-eps),t);output.push(output.at(-1)!,value(v));}
 input.push(1);output.push(output.at(-1)!);return {inputRange:input,outputRange:output};
}
function Car({art,route,k,row,phase,night}:{art:CityArt;route:Route;k:number;row:number;phase:number;night:boolean}){
 const t=useLoop(route.len/CAR_SPEED*1000,phase),S=art.meta.cars.span*k,rows=art.meta.cars.colors,heads=art.meta.cars.headings||4;
 const anim=useMemo(()=>{
  const eps=1/route.len,fade=3/route.len,pts=route.pts;
  const x=t.interpolate({inputRange:pts.map(p=>p[0]),outputRange:pts.map(p=>p[1]*k-S/2)});
  const y=t.interpolate({inputRange:pts.map(p=>p[0]),outputRange:pts.map(p=>p[2]*k-S/2)});
  const col=t.interpolate(steps(route.dir,eps,d=>-d*S));
  // hidden stretches closer together than two fades merge into one
  const hide:number[][]=[];for(const [a,b] of route.hide){const last=hide.at(-1);if(last&&a-last[1]<fade*2)last[1]=Math.max(last[1],b);else hide.push([a,b]);}
  const inputRange=[0],outputRange=[hide[0]?.[0]===0?0:1];
  for(const [a,b] of hide){
   if(a>0){inputRange.push(Math.max(inputRange.at(-1)!,a-fade),a);outputRange.push(1,0);}
   if(b<1){inputRange.push(b,Math.max(b,Math.min(1,b+fade)));outputRange.push(0,1);}
  }
  inputRange.push(1);outputRange.push(outputRange.at(-1)!);
  for(let n=1;n<inputRange.length;n++)inputRange[n]=Math.max(inputRange[n],inputRange[n-1]);
  return {x,y,col,opacity:t.interpolate({inputRange,outputRange})};
 },[route,k,t,S]);
 return <Animated.View style={{position:'absolute',left:0,top:0,width:S,height:S,overflow:'hidden',opacity:anim.opacity,transform:[{translateX:anim.x},{translateY:anim.y}]}}>
  <Animated.Image source={night?art.cars.night:art.cars.day} fadeDuration={0} style={{position:'absolute',left:0,top:-row*S,width:S*heads,height:S*rows,transform:[{translateX:anim.col}]}}/>
 </Animated.View>;
}
// Memoised: the map and its dozens of animated cars only change with the city, zoom or time of day, so an action
// elsewhere on the home screen (a new week, a pin's badge) doesn't re-render all of them.
const MapArt=memo(function MapArt({art,k,night,still,onShown}:{art:CityArt;k:number;night:boolean;still:boolean;onShown?:()=>void}){
 // longer loops carry more cars, spaced evenly round the loop so they never bump
 const cars=useMemo(()=>(art.meta.traffic as Route[]).flatMap((r,i)=>{const n=Math.min(3,Math.max(1,Math.round(r.len/800)));
  return Array.from({length:n},(_,o)=>({r,phase:((i*.37)%1+o/n)%1}));}).filter((_,i,all)=>!art.maxCars||all.length<=art.maxCars||Math.floor(i*art.maxCars/all.length)!==Math.floor((i-1)*art.maxCars/all.length)),[art]);
 const Extras=art.Extras;
 return <View pointerEvents="none" style={{position:'absolute',left:0,top:0,width:W*k,height:H*k,backgroundColor:night?art.ground.night:art.ground.day}}>
  <Image source={night?art.night:art.day} style={{width:W*k,height:H*k}} resizeMode="stretch" fadeDuration={0} onLoad={onShown} onError={onShown}/>
  {still?null:<>
   {cars.map((c,i)=><Car key={i} art={art} route={c.r} k={k} row={i%art.meta.cars.colors} phase={c.phase} night={night}/>)}
   {Extras?<Extras k={k} night={night}/>:null}
  </>}
 </View>;
});

// "a pro volleyball match" → "A pro volleyball match": this week's happening at a place, as a line under its name.
const onThisWeek=(game:any,pl:string)=>{const t=eventTitle(ST.happeningAt(game,pl)).replace(/\s+in the (side )?ballroom$/i,'');return t?t[0].toUpperCase()+t.slice(1):'';};
// on: what's on there this week (the place screen's "ON THIS WEEK" ribbon), shown small under the name.
function Pin({p,art,k,offers,on,onPress}:{p:any;art:CityArt;k:number;offers:number;on:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={`${p.name}${offers?(offers===1?', 1 opportunity':`, ${offers} opportunities`):''}`} onPress={()=>{tapHaptic();sound('ui-click');onPress();}} style={({pressed})=>[m.pin,{left:pinAt(art,p)[0]*k-60,top:pinAt(art,p)[1]*k-58,transform:[{scale:pressed?.94:1}]}]}>
  {/* Pins (vice/theme.ts): a white medallion and a white name tag, like a sticker on the map. Cyan rings what's waiting for you there.
      What's on this week stays on the place's own screen, so the map reads clean. */}
  {offers?<View style={[m.halo,{borderColor:V.cyan}]}/>:null}
  <View style={m.marker}><Text style={m.icon}>{iconOf(p)}</Text></View>
  <View style={[m.tail,{borderTopColor:'#FFFFFF'}]}/>
  <View style={[m.label,!!on&&{borderColor:'rgba(61,220,151,.55)'}]}><Text style={m.labelText}>{p.name}</Text></View>
  {offers?<View style={m.badge}><Text style={m.badgeText}>{offers}</Text></View>:null}
 </Pressable>;
}

// ---------- the home screen ----------
type SceneState={result:any;place:string;npc?:any};
// onMapShown: called once the map's art has painted (or failed to), so the save's loading screen can lift.
export function CityHome({game,act,go,setToast,appearance,name,extra,hold,onMapShown,onPremium}:P&{appearance?:Appearance;name:string;extra?:React.ReactNode;hold?:boolean;onMapShown?:()=>void;onPremium?:()=>void}){
 const [flight,setFlightTo]=useState<{to:string;place?:string}|null>(null),[locked,setLocked]=useState<string|null>(null);
 // Atlanta and the cities abroad are Premium (strategy/classic-premium.js): picking one without it shows what Premium adds instead of the flight.
 const setFlight=(f:{to:string;place?:string}|null)=>{if(f&&cityLocked(f.to)){setLocked(f.to);return;}setFlightTo(f);};
 // Takes the flight, then goes straight into the place you were flying to, if any.
 function fly(to:string,cls:string,where:string,pl?:string){const r=act(g=>(Travel as any).fly(g,to,cls,where));if(!r)return;setFlight(null);setSheet(null);setToast((Travel as any).flightSummary(r));if(pl){setHere({place:pl,week:game.week});setSheet(pl);}}
 const [here,setHere]=useState<{place:string;week:number}|null>(null);
 const [size,setSize]=useState({w:0,h:0}),[zoom,setZoom]=useState(1),[sheet,setSheet]=useState<string|null>(null),[offers,setOffers]=useState(false),[scene,setScene]=useState<SceneState|null>(null);
 const scrollX=useRef<any>(null),scrollY=useRef<any>(null),view=useRef({x:0,y:0}),keep=useRef<[number,number]|null>(null);
 const scrolled=useRef(new Set<()=>void>());// listeners told when the map scrolls (the edge hints)
 const fit=size.h?Math.max(size.h/H,size.w/W):0,k=fit*zoom;
 const centered=useRef(false);
 // Fortune: no day/night switch on the map; the art already shows which it is.
 const [night]=useState(isNight),[still,setStill]=useState(false);
 useEffect(()=>{let alive=true;AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(alive)setStill(!!v);}).catch(()=>{});return()=>{alive=false;};},[]);
 const center=useCallback((kk:number)=>{if(!size.w)return;const x=Math.max(0,1000*kk-size.w/2);view.current.x=x;scrollX.current?.scrollTo({x,animated:false});scrolled.current.forEach(fn=>fn());},[size.w]);
 // Zooming keeps the middle of the screen where it was.
 function zoomTo(z:number){const nz=Math.min(2.5,Math.max(1,z));if(nz===zoom||!k)return;keep.current=[(view.current.x+size.w/2)/k,(view.current.y+size.h/2)/k];setZoom(nz);}
 useEffect(()=>{const c=keep.current;if(!c||!k)return;keep.current=null;const x=Math.max(0,c[0]*k-size.w/2),y=Math.max(0,c[1]*k-size.h/2);view.current={x,y};const id=requestAnimationFrame(()=>{scrollX.current?.scrollTo({x,animated:false});scrollY.current?.scrollTo({y,animated:false});scrolled.current.forEach(fn=>fn());});return()=>cancelAnimationFrame(id);},[k]);
 const list=ST.allOffers(game);
 // The Golden Mic counts as one more thing waiting in its week: on its venue's pin, or on the airport's if it's in another city.
 const show=(Talent as any).talentDate(game),showHere=(pl:string)=>show?.live&&(show.away?pl==='jet':show.place===pl)?1:0;
 const cityId=ST.cityOf(game).id,art=artFor(cityId);
 // What's waiting at each place: its pin's badge, and an edge hint when the pin is scrolled off screen (./MapEdgeHints).
 const waitingAt=(pl:string)=>list.filter((o:any)=>pl==='jet'?(o.away||o.place==='jet')&&!o.upcoming:o.place===pl&&!o.away&&!o.upcoming).length+showHere(pl);
 const places=ST.placesHere(game);
 const hints:MapHint[]=places.map((p:any)=>({p,count:waitingAt(p.id)})).filter((x:any)=>x.count>0)
  .map(({p,count}:any)=>{const [x,y]=pinAt(art,p);return {id:p.id,name:p.name,icon:iconOf(p),count,x,y:y-40/(k||1)};});
 const hintKey=hints.map(h=>`${h.id}${h.count}`).join(',')+k;
 const stableHints=useMemo(()=>hints,[hintKey]);// eslint-disable-line react-hooks/exhaustive-deps
 // The map's scroll, passed to the edge hints without re-rendering the whole home screen.
 const moved=useCallback(()=>{scrolled.current.forEach(fn=>fn());},[]);
 const subscribe=useCallback((fn:()=>void)=>{scrolled.current.add(fn);return()=>{scrolled.current.delete(fn);};},[]);
 // Tapping a hint glides the map until the place sits in the middle of the screen.
 function goTo(h:MapHint){
  if(!k)return;
  const x=Math.min(Math.max(0,W*k-size.w),Math.max(0,h.x*k-size.w/2)),y=Math.min(Math.max(0,H*k-size.h),Math.max(0,h.y*k-size.h/2));
  scrollX.current?.scrollTo({x,animated:true});scrollY.current?.scrollTo({y,animated:true});
 }
 // A new city starts centred, with nobody already "here".
 const lastCity=useRef(cityId);useEffect(()=>{if(lastCity.current===cityId)return;lastCity.current=cityId;setHere(null);center(k);scrollY.current?.scrollTo({y:0,animated:false});view.current.y=0;scrolled.current.forEach(fn=>fn());},[cityId]);
 // Picking a destination starts fetching that city's map, so it is ready when the flight lands.
 useEffect(()=>{if(flight?.to)void preloadCityMap(flight.to);},[flight?.to]);
 // Tapping a place opens its sheet straight away, with no arrival scene.
 // A ban or a cell keeps you out, and a warrant gets you picked up on the way (classic-drama).
 function enter(pl:string){
  if(here?.place===pl&&here.week===game.week){setSheet(pl);return;}
  const r=act(g=>(Drama as any).arrive(g,pl));if(!r)return;
  if(r.arrested){setHere(null);return;}
  setHere({place:pl,week:game.week});setSheet(pl);
 }
 // A rival's hit, a lawsuit or a storyline asking you something pops up once nothing else is on screen.
 // One with a person behind it plays as a scene (NoticeScene); news stays a card. The scene holds on to its notice,
 // because answering a storyline takes the notice off the list before the reaction and the outcome have played.
 const notice=hold?null:nextNotice(game),free=!scene&&!flight&&!offers;
 const [playing,setPlaying]=useState<any>(null);
 const scened=useMemo(()=>!!notice&&!!(Cards as any).noticeScene(game,notice),[notice?.key]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(free&&!playing&&notice&&scened)setPlaying(notice);},[free,playing,notice?.key,scened]);// eslint-disable-line react-hooks/exhaustive-deps
 const noticeOpen=!!notice&&free&&!scened&&!playing;
 // While a full-screen place, scene or story covers the map, its cars and animations stop (they start again on return).
 // They stop only once the screen has finished sliding over the map, so nothing visibly vanishes.
 const coverOpen=(!!sheet&&!noticeOpen)||!!playing||!!scene,[covered,setCovered]=useState(false);
 useEffect(()=>{if(!coverOpen){setCovered(false);return;}const t=setTimeout(()=>setCovered(true),700);return()=>clearTimeout(t);},[coverOpen]);
 useHoldMoments(!!scene||noticeOpen||!!playing);
 // Runs an action, then plays its scene. The sheet reopens on the same place afterwards.
 function run(change:(g:any)=>any,pl:string,npc?:any){
  const result=act(change);
  if(result&&typeof result==='object'){setSheet(null);setScene({result,place:pl,npc});}
 }
 return <View style={{flex:1}} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize({w:width,h:height});}}>
  {k?<ScrollView ref={scrollY} style={{flex:1}} contentContainerStyle={{height:H*k}} showsVerticalScrollIndicator={false} bounces={false} scrollEventThrottle={32} onScroll={e=>{view.current.y=e.nativeEvent.contentOffset.y;moved();}}>
   <ScrollView ref={scrollX} horizontal showsHorizontalScrollIndicator={false} bounces={false} scrollEventThrottle={32} onScroll={e=>{view.current.x=e.nativeEvent.contentOffset.x;moved();}} onContentSizeChange={()=>{if(!centered.current){centered.current=true;center(k);}}} contentContainerStyle={{width:W*k,height:H*k}}>
    <View style={{width:W*k,height:H*k,overflow:'hidden'}}>
     <MapArt art={art} k={k} night={night} still={still||covered} onShown={onMapShown}/>
     {places.map((p:any)=><Pin key={p.id} p={p} art={art} k={k} on={Talent.talentPin(game,p.id)||onThisWeek(game,p.id)} offers={waitingAt(p.id)} onPress={()=>enter(p.id)}/>)}
    </View>
   </ScrollView>
  </ScrollView>:null}
  {k?<MapEdgeHints hints={stableHints} k={k} w={size.w} h={size.h} view={view} subscribe={subscribe} still={still} onGo={goTo}/>:null}
  <View pointerEvents="box-none" style={m.overlayTop}>{extra}</View>
  <View pointerEvents="box-none" style={m.overlayBottom}>
   <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();setOffers(true);}} style={({pressed})=>[m.fab,list.length||show?.live?m.fabHot:null,{opacity:pressed?.85:1}]}><Text style={m.fabText}>📜  Opportunities{list.length+(show?.live?1:0)?`  ·  ${list.length+(show?.live?1:0)}`:''}</Text></Pressable>
  </View>
  <View pointerEvents="box-none" style={m.zoomColumn}>
    <Pressable accessibilityRole="button" accessibilityLabel="Zoom out" disabled={zoom<=1} onPress={()=>zoomTo(zoom-.5)} style={[m.zoom,zoom<=1&&{opacity:.45}]}><Text style={m.zoomText}>−</Text></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Zoom in" disabled={zoom>=2.5} onPress={()=>zoomTo(zoom+.5)} style={[m.zoom,zoom>=2.5&&{opacity:.45}]}><Text style={m.zoomText}>+</Text></Pressable>
  </View>
  {/* Each place has its own full screen (./places): who's here, its actions as tiles, and whatever only happens there. */}
  <Modal visible={!!sheet&&!noticeOpen&&!playing} animationType="slide" onRequestClose={()=>setSheet(null)}>
   {sheet?<PlaceScreen game={game} act={act} setToast={setToast} pl={sheet} run={run} onMake={route=>{setSheet(null);go({name:route});}} onClose={()=>setSheet(null)} onFly={(id,pl)=>{setSheet(null);setFlight({to:id,place:pl});}} onGo={pl=>{setSheet(null);enter(pl);}}/>:null}
  </Modal>
  <Modal visible={offers} transparent animationType="slide" onRequestClose={()=>setOffers(false)}>
   <InsetView style={cs.modalShade}>{offers?<OpportunityCalendar game={game} act={act} setToast={setToast} onClose={()=>setOffers(false)} onGo={(o:any)=>{setOffers(false);if(!o.away)enter(o.place);else setFlight({to:o.city,place:o.place});}}/>:null}</InsetView>
  </Modal>
  <Modal visible={!!flight} transparent animationType="slide" onRequestClose={()=>setFlight(null)}>
   <InsetView style={cs.modalShade}>{flight?<FlightSheet game={game} to={flight.to} onPick={(cls,where)=>fly(flight.to,cls,where,flight.place)} onClose={()=>setFlight(null)}/>:null}</InsetView>
  </Modal>
  <Modal visible={!!locked} transparent animationType="fade" onRequestClose={()=>setLocked(null)}>
   <InsetView style={[cs.modalShade,{justifyContent:'center',padding:22}]}>{locked?<CityLock id={locked} onPremium={()=>{setLocked(null);onPremium?.();}} onClose={()=>setLocked(null)}/>:null}</InsetView>
  </Modal>
  <Modal visible={noticeOpen} transparent animationType="fade" onRequestClose={()=>{}}>
   <InsetView style={cs.modalShade}>{noticeOpen?<NoticeSheet game={game} act={act} n={notice} setToast={setToast}/>:null}</InsetView>
  </Modal>
  <Modal visible={!!playing} animationType="fade" onRequestClose={()=>{}}>
   {playing?<NoticeScene key={playing.key} game={game} act={act} n={playing} name={name} appearance={appearance} onDone={()=>setPlaying(null)}/>:null}
  </Modal>
  <Modal visible={!!scene} animationType="fade" onRequestClose={()=>setScene(null)}>
   {scene?<StarSceneView game={game} act={act} name={name} appearance={appearance} state={scene} onClose={()=>{const pl=scene.place;setScene(null);setSheet(pl);}}/>:null}
  </Modal>
 </View>;
}

/** What a Premium city shows instead of the flight (the airport's board and the Travel app both use it). */
export function CityLock({id,onPremium,onClose}:{id:string;onPremium:()=>void;onClose:()=>void}){
 return <PremiumLock title={`${ST.city(id).name} is a Premium city`} body="The Realms are free. Premium adds more lands to ride to, heroes to meet and great events to join."
  perks={['+50 energy every week (150 instead of 100)','All 5 Career Mode save slots','The Highborn backstory','God Mode: 300 energy a week']} onPremium={onPremium} onClose={onClose}/>;
}

// Choosing how to fly (2.5's flight classes): the fare and the energy a long economy flight takes. Then where you'll
// stay when you land: a rental, the hotel or a home you own there (classic-travel residences).
export function FlightSheet({game,to,onPick,onClose}:{game:any;to:string;onPick:(cls:string,where:string)=>void;onClose:()=>void}){
 const T:any=Travel,options=T.flightOptions(game,to),dest=ST.city(to).name;
 const [cls,setCls]=useState<any>(null);
 if(cls)return <View style={[m.sheet,{maxHeight:'86%'}]}>
  <View style={[cs.row,{justifyContent:'space-between'}]}><Text style={[cs.heading,{flex:1}]}>🧳 Where will you stay in {dest}?</Text><GameButton compact label="Back" onPress={()=>setCls(null)}/></View>
  <Text style={cs.caption}>{cls.icon} {cls.name}{cls.price?` · ${usd(cls.price)}`:''}. Wherever you pick becomes where you live in {dest}. You can move later from the 🏠 pin on the map.</Text>
  <ScrollView><StayList game={game} cityId={to} spend={cls.price} label="Stay here" onPick={key=>onPick(cls.id,key)}/></ScrollView>
 </View>;
 return <View style={[m.sheet,{maxHeight:'82%'}]}>
  <View style={[cs.row,{justifyContent:'space-between'}]}><Text style={[cs.heading,{flex:1}]}>✈️ Fly to {dest}</Text><GameButton compact label="Close" onPress={onClose}/></View>
  <ScrollView contentContainerStyle={{gap:8,paddingBottom:8}}>
   {options.map((o:any)=><Pressable key={o.id} accessibilityRole="button" accessibilityState={{disabled:!!o.blocked}} disabled={!!o.blocked} onPress={()=>{tapHaptic();setCls(o);}} style={({pressed})=>[cs.listCard,{opacity:o.blocked?.5:1,transform:[{scale:pressed?.98:1}]}]}>
    <Text style={{fontSize:24}}>{o.icon}</Text>
    <View style={{flex:1,gap:2}}>
     <Text style={cs.cardTitle}>{o.name}</Text>
     <Text style={cs.caption}>{o.blurb}</Text>
     {o.comped?<Text style={[cs.caption,{fontWeight:'800',color:'#1f8a5b'}]}>✈️ Paid trip</Text>:null}
     <Text style={[cs.caption,{fontWeight:'800',color:'#7b5a8e'}]}>{[o.comped?'Free for you':o.price?usd(o.price):'Free',`${o.hours} h`,o.energy?`⚡${o.energy}`:'Land rested',o.credit?'On credit':''].filter(Boolean).join(' · ')}</Text>
     {o.blocked?<Text style={[cs.caption,{color:'#b0303f'}]}>{o.blocked}</Text>:null}
    </View>
   </Pressable>)}
   <Text style={cs.caption}>Next you'll choose where to stay: rent a place, take a room at the hotel, or live in a home you own there.</Text>
  </ScrollView>
 </View>;
}

// ---------- the close-up scene an action plays in ----------
function gainsLine(r:any){
 const gains:Record<string,number>=r.gains||(r.xp?{[r.stat||'celebrity']:r.xp}:{});
 const parts=Object.entries(gains).filter(([,v])=>v).map(([k,v])=>`+${v} ${STAT_NAME[k]} XP`);
 const cash=(r.pay||r.cash||0)-(r.cost||0);if(cash)parts.push(`${cash>0?'+':'−'}${usd(Math.abs(cash))}`);
 if(r.energy)parts.push(`−${r.energy} energy`);
 const ups=Object.entries(r.levelUps||{}).map(([k,v])=>`${STAT_NAME[k]} reached level ${v}!`);
 return [parts.join(' · '),...ups].filter(Boolean).join('\n');
}
type Beat={speaker:string;text:string;stream?:any;moment?:any;npc?:boolean;offer?:any;reward?:boolean;talk?:number;grade?:string};
// The deal box lives in DealBox.tsx; kept here for the screens that import it from this file.
import {DealBox} from './DealBox';
import {StreamResult} from './StreamResult';
import {StreamMoment} from './StreamMoment';
export {DealBox};
// How the player reacts on screen to an awkward moment and to their answer (strategy/stream-moments.js poses).
const MOMENT_POSE:Record<string,number>={facepalm:17,look:23,shy:18,think:41,laugh:10,arms:40,point:6,plead:21,wave:14,applause:16,praise:44,shrug:4,pose:19,bow:45,run:42,dance:31};
const gainsOf=(r:any):Record<string,number>=>r.gains||(r.xp?{[r.stat||'celebrity']:r.xp}:{});
const cap=(t:string)=>t?t[0].toUpperCase()+t.slice(1):t;
function seededRandom(text:string){let v=0;for(const ch of text)v=(v*31+ch.charCodeAt(0))%2147483647;v=v||7;return ()=>(v=v*16807%2147483647)/2147483647;}
/** Whoever makes an offer: the celebrity, or someone from their side (a manager, an A&R) with a look of their own. */
function offerer(o:any){
 const person=o.caller||o.who,celeb=person?.id?ST.celebrity(person.id):null;
 if(celeb)return {name:celeb.name,look:celeb.look&&Object.keys(celeb.look).length?celebLook(celeb.look):null,celeb:true};
 const name=person?.name||cap(o.role||'someone from the industry');
 return {name,look:generateRandomCharacter(seededRandom(name+o.key)) as Appearance,celeb:false};
}
/** How long an activity holds each move: one play of a move, or whole cycles of a looping one (a dance, a jog) for
 * at least three seconds, so a loop like a bite and chew isn't cut off mid-cycle. */
const comboSeconds=(id:number)=>{const s=moveSeconds(id);return LOOPING.has(id)?Math.ceil(3/s-1e-6)*s:s;};
/** Who does a deed with you (deed-cinema/casting.mjs): one of the Realms' people in their own look, or a named local
 * with a fixed look from the outfit generator. */
function deedPartner(scene:DeedScene,withName:string|null){
 const p=scene.partner;
 if(p.local)return {name:p.local.name as string,role:p.role as string|null,look:generateRandomCharacter(seededRandom(`${p.local.name}:${p.local.seed}`),{bodyType:p.local.female?1:0}) as Appearance};
 const c=ST.celebrity(p.celeb);
 // A name card shows the name alone: "Hal", not "Hal (Smith on the Street of Steel)"; the role line says the rest.
 return {name:String(c?.name||withName||'').replace(/\s*\([^)]*\)\s*$/,''),role:p.role as string|null,look:(c?.look&&Object.keys(c.look).length?celebLook(c.look):generateRandomCharacter(seededRandom(p.celeb))) as Appearance};
}
export function StarSceneView({game,act,name,appearance,state,onClose}:{game:any;act:P['act'];name:string;appearance?:Appearance;state:SceneState;onClose:()=>void}){
 const insets=useSafeAreaInsets();
 const r=state.result,[ready,setReady]=useState(false),[step,setStep]=useState(0),[side,setSide]=useState(.25);
 const loaded=useCallback((v:boolean)=>setReady(v),[]);
 const look=appearance||defaultAppearance;
 const home=ST.homeOf(game).id;
 // A hit-back at a rival plays in the room of the action it borrows (the radio hour, the talk-show couch), in its own pose.
 const clap=r.kind==='clapback'?(Drama as any).clapback(r.id):null,clapPose=clap?CLAP_SHOTS[clap.id]?.pose:null;
 const kit=clap?ST.move(clap.host)?.kit:r.kind==='love'?(r.social==='engage'||r.social==='fling'?'flirt':'interview'):r.kind==='social'?(r.social==='photo'?'pose':r.social==='date'?'flirt':'interview'):r.kit;
 // A Realms deed plays as its own short scene instead (src/classic/deed-cinema): you and a named partner, two or three
 // moves each with props, a camera that cuts and moves with them, particles, sounds and the place and name cards; then
 // the partner says what they made of it.
 const deed=useMemo(()=>r.kind==='move'&&hasDeedScene(r.id)?deedScene(r.id,{withId:r.withId}) as DeedScene:null,[r]);
 const partner=useMemo(()=>deed?deedPartner(deed,r.with):null,[deed]);// eslint-disable-line react-hooks/exhaustive-deps
 const extras=useMemo(()=>deed?deed.extras.map(id=>ST.celebrity(id)).filter((c:any)=>c?.look&&Object.keys(c.look).length).map((c:any)=>celebLook(c.look) as Appearance):[],[deed]);
 const sc=useMemo(()=>{
  const base=sceneFor(state.place,kit,home,clap?clap.host:r.id,game.star?.city);
  // A deed plays in the room its scene is set in (the yard for sword practice, the ship for sailing), with no water drawn.
  if(deed)return {...base,location:deed.room as typeof base.location,water:false,concert:false,combo:undefined};
  return clapPose?{...base,action:base.seated&&clapPose.action>=29?5:clapPose.action,musicMode:base.seated?0:clapPose.musicMode??base.musicMode,talking:!!clapPose.talking}:base;
 },[state.place,kit,home,r.id,deed]);// eslint-disable-line react-hooks/exhaustive-deps
 const talkScene=useMemo(()=>({...sceneFor(state.place,'deal',home,undefined,game.star?.city),concert:false}),[state.place,home]);// eslint-disable-line react-hooks/exhaustive-deps
 // Actions with a frame (a TikTok, a story, a post) play inside it first; the scene carries on after it only for
 // what's left: new friends, a partner, people with offers.
 const plan=useMemo(()=>deed?null:framePlan(r,state.place,home,game),[r,state.place,home,deed]),[framed,setFramed]=useState(false);
 const whoId=state.npc?.id||r.whoId;
 const npcCeleb=whoId?ST.celebrity(whoId):null;
 const npcLook=useMemo(()=>npcCeleb?.look&&Object.keys(npcCeleb.look).length?celebLook(npcCeleb.look):look,[npcCeleb,look]);
 // Offers made on the spot: each one cuts to its own scene, you and whoever is making it, talking it through.
 const talks=useMemo(()=>[r.offer,r.watched].filter(Boolean).map((o:any,i:number,all:any[])=>{const info={...(ST.offerInfo(game,o)||o),caller:ST.callerOf(o)};return {info,who:offerer(info),lines:ST.callLines(game,o,all[i-1]||null) as string[],deal:{...ST.offerDeal(o),small:''}};}),[r]);
 const beats=useMemo<Beat[]>(()=>{
  const b:Beat[]=[];
  if(r.kind==='move'&&deed&&partner)b.push({speaker:partner.name,npc:true,text:deed.says});
  else if(r.kind==='move'&&!plan)b.push({speaker:'',text:`You ${r.seen}.`});
  // What the Linden's people (or The Lantern's regulars) made of it (classic-wellness.js).
  if(r.kind==='move'&&r.note)b.push({speaker:'',text:r.note});
  // Streamer Life off camera (strategy/stream-offcam.js): how it felt, and what it did for your next stream.
  if(r.kind==='move'&&r.offcam)for(const text of r.offcam.lines as string[])b.push({speaker:'',text});
  // Streamer Life: every action and every opportunity you show up to goes out live (strategy/classic-stream.js).
  if((r.kind==='move'||r.kind==='offer')&&r.stream){
   // An awkward moment comes up live before the numbers: you answer it, and the result card shows how that went.
   if(r.stream.moment)b.push({speaker:'',text:r.stream.moment.setup,moment:r.stream.moment});
   b.push({speaker:'',text:Stream.streamLine(r.stream),stream:r.stream});for(const text of (Stream as any).streamNotes(r.stream))b.push({speaker:'',text});}
  if(r.kind==='clapback')b.push(...(Cards as any).clapLines(r.id,r.who,r.landed).map((text:string)=>({speaker:'',text})));
  // A promo action says what it did for the release you're promoting (classic-promo.js).
  if(r.kind==='move'&&r.promo)b.push({speaker:'',text:PR.promoLine(r.promo)});
  else if(r.kind==='offer'&&!plan)b.push({speaker:'',text:Pitch.shownUpLine(r)});
  // In Vice City some opportunities push your operation too (classic-op-push.js): say what they did for it.
  if(r.kind==='offer'&&r.promo)b.push({speaker:'',text:PR.promoLine(r.promo)});
  // A storyline's date says how that part of the story went.
  if(r.kind==='offer'&&r.story)b.push({speaker:'',text:r.story});
  else if((r.kind==='love'||r.brushed)&&!plan)b.push(...loveBeats(r));
  else if(r.kind==='social'&&!plan)b.push(r.social==='feud'?{speaker:'',text:`You call ${r.who} out in public. It's on.`}:r.social==='makeup'?{speaker:'',text:r.rejected?`You offer ${r.who} a truce. They're not ready to let it go.`:`You and ${r.who} call a truce. It's over.`}:r.rejected?{speaker:'',text:`${r.who} says they just want to be friends for now.`}:{speaker:'',text:r.social==='chat'?`You and ${r.who} talk for a while.`:r.social==='photo'?`You and ${r.who} sit for Ambrose the portrait painter in Bree market. He sells copies by supper.`:r.social==='date'?`You ask ${r.who} out. They say yes.`:`You and ${r.who} split up, in public.`});
  if(r.party)b.push(...loveBeats(r));
  if(!plan&&(Object.values(gainsOf(r)).some(Boolean)||r.pay||r.cash||r.cost))b.push({speaker:'',text:Object.keys(r.levelUps||{}).length?'You levelled up!':'Here\'s what that got you.',reward:true});
  if(r.kind==='offer'&&r.partner)b.push({speaker:'',text:`You and ${r.partner} are dating now.`});
  if(r.kind==='social'&&r.tie==='friends'&&r.social!=='breakup')b.push({speaker:'',text:`You and ${r.who} are friends now!`});
  // Their words are Essential Popstar 2.5's (PoppyPhone.CallLines): hello and why they came over, then when and where.
  talks.forEach(({info,lines},t)=>{
   const who=info.caller,pitch=lines.indexOf("So here's what I've got for you:"),cut=pitch>0?pitch:lines.length-1;
   b.push({speaker:who.name,npc:true,talk:t,grade:who.grade,text:lines.slice(0,cut).join(' ')});
   b.push({speaker:who.name,npc:true,talk:t,grade:who.grade,text:lines.slice(cut).join(' '),offer:info});
  });
  return b;
 },[r,talks,plan,deed,partner]);
 const beat=beats[Math.min(step,beats.length-1)];
 const [picked,setPicked]=useState<number|null>(null);
 const moment=r.stream?.moment||null,momentPose=beat?.moment?MOMENT_POSE[(picked!=null?moment.options[picked].pose:moment.pose)]??1:null;
 const last=step>=beats.length-1;
 const next=()=>{if(last)onClose();else setStep(step+1);};
 const talk=beat?.talk!=null?talks[beat.talk]:null;
 const live=talk?talkScene:sc;
 // Streamer Life activities (stream-activities.mjs): while the lines are about the action itself, the player keeps doing
 // it, cycling the activity's moves (jab, overhand, jab ...) until the reward card or someone else's offer comes up.
 const combo=deed?undefined:sc.combo,moving=!!combo&&!talk&&!beat?.npc&&!beat?.reward&&!beat?.moment,[comboStep,setComboStep]=useState(0);
 const playerMove=momentPose!=null?momentPose:combo?(moving?combo[comboStep%combo.length]:1):step===0?sc.action:16;
 useEffect(()=>{
  if(!combo||!moving||!ready)return;
  const t=setTimeout(()=>setComboStep(v=>v+1),comboSeconds(combo[comboStep%combo.length])*1000);
  return()=>clearTimeout(t);
 },[combo,moving,ready,comboStep]);
 // Lights, grading, particles, the people watching and the room's sound (src/scene-fx): more watchers the more famous
 // you are and the bigger the moment.
 const [night]=useState(isNight);
 const activity=useMemo(()=>sceneActivity(activityName(clap?clap.host:r.id),kit),[r.id,kit]);// eslint-disable-line react-hooks/exhaustive-deps
 const fx=useMemo(()=>{
  const rank=ST.gradeRank(ST.artistGrade(game))||0,spectacle=spectacleOf(activity,sc.audience);
  const mood=moodFor(live.location,talk?null:activity,night) as any;
  let seed=7;for(const ch of String(r.id||live.location))seed=(seed*31+ch.charCodeAt(0))%9973;
  return {mood,rank,spectacle,watchers:watcherCount({rank,spectacle,mood,offCamera:!!r.offcam}),energy:Math.min(1,rank/6*.5+spectacle/3*.5),seed};
 },[live.location,activity,!!talk,night]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{sceneAmbience(MOODS[fx.mood as keyof typeof MOODS]?.ambience??null);},[fx.mood]);
 useEffect(()=>()=>sceneAmbience(null),[]);
 // The action's own sound on each move (a punch on the bag, a splash, a cheer from the people watching).
 const hit=activitySfx(activity,fx.mood as any);
 useEffect(()=>{
  if(!ready||!hit||talk||deed)return;
  if(combo&&moving){const id=combo[comboStep%combo.length];if(hit==='sfx-punch'?[49,50,52,57].includes(id):comboStep%combo.length===0)sceneSound(hit as any);}
  else if(!combo&&step===0)sceneSound(hit as any);
 },[ready,comboStep,step,hit,!!talk]);// eslint-disable-line react-hooks/exhaustive-deps
 // A crowd that's watching cheers when the reward comes in.
 useEffect(()=>{if(ready&&beat?.reward&&fx.watchers>=4)sceneSound(fx.spectacle>=2?'sfx-cheer':'sfx-applause');},[ready,!!beat?.reward]);// eslint-disable-line react-hooks/exhaustive-deps
 // The deed's scene: the cinema drives both of you until it's done, then your partner has their say.
 const cine=useDeedCinema(deed,{ready:ready&&!talk});
 const deedTalk=deed&&!cine.done?cine.talk:beat?.npc?'them':null;
 // No water drawn in: a deed plays in a room that fits it (casting.mjs `room`), never over one that doesn't.
 const scripted=deed&&partner&&!talk?{fx:deed.crowd?fx:{...fx,watchers:0},npc:partner.look,remote:false,seated:false,musicMode:0,
   focus:deedTalk==='them'?'jordan' as const:'maya' as const,focusTarget:deedTalk==='them'?'maya' as const:'jordan' as const,
   speaker:deedTalk==='them'?'npc' as const:'player' as const,target:deedTalk==='them'?'player' as const:'npc' as const,
   talking:ready&&!!deedTalk,action:1,sequence:step,...cine.scripted,
   backdrop:extras.length||deed.set.length?(stage:any)=><>{deed.set.length?<SetPieces stage={stage} set={deed.set}/>:null}{extras.length?<Onlookers stage={stage} looks={extras} cheer={!!deed.crowd&&cine.done}/>:null}</>:undefined,
   onReady:loaded,onSpeakerPosition:setSide}
  :talk?{fx,npc:talk.who.look||look,remote:false,focus:beat?.npc?'jordan' as const:'maya' as const,focusTarget:beat?.npc?'maya' as const:'jordan' as const,speaker:beat?.npc?'npc' as const:'player' as const,target:beat?.npc?'player' as const:'npc' as const,seated:live.seated,talking:ready,musicMode:0,action:beat?.npc?5:1,sequence:step,onReady:loaded,onSpeakerPosition:setSide}
  :{fx,npc:npcLook,remote:!npcCeleb,focus:'maya' as const,focusTarget:npcCeleb?'jordan' as const:undefined,speaker:beat?.npc?'npc' as const:'player' as const,target:beat?.npc?'player' as const:npcCeleb?'npc' as const:undefined,seated:sc.seated,water:sc.water,musicMode:beat?.npc?0:sc.musicMode,audience:sc.audience,action:beat?.npc?5:playerMove,sequence:momentPose!=null?2000+step*10+(picked??9):combo&&moving?1000+comboStep:step,talking:momentPose!=null?ready:ready&&(beat?.npc||(step===0&&sc.talking)),
   // The player's move plays whether or not they're talking (the listening idle is only for when nothing is happening).
   ...(beat?.npc||!(momentPose!=null||(combo?moving:step===0))?{}:{reactions:{maya:playerMove}}),onReady:loaded,onSpeakerPosition:setSide};
 const sceneKey=talk?`talk-${beat!.talk}-${live.location}`:sc.location;
 // A new scene loads before its first line shows.
 const lastKey=useRef(sceneKey);useEffect(()=>{if(lastKey.current!==sceneKey){lastKey.current=sceneKey;setReady(false);}},[sceneKey]);
 // The reward card waits for the move to finish, then comes in by itself (a tap still skips ahead).
 useEffect(()=>{
  if(plan||deed||!ready||step!==0||!beats[1]?.reward)return;
  const t=setTimeout(()=>setStep(v=>v===0?1:v),(sc.concert?4:Math.max(1.2,sc.combo?sc.combo.reduce((n,id)=>n+comboSeconds(id),0):moveSeconds(sc.action)))*1000+300);
  return()=>clearTimeout(t);
 },[plan,deed,ready,step,beats,sc]);
 // The show the frame and the rooms are dressed for: the opportunity's own (a carpet at the Oscars), else what's on here.
 const show=useMemo(()=>{
  const venue=ST.place(state.place)?.name||null,own=r.kind==='offer'&&plan?.kind==='carpet'&&plan.title&&!plan.title.includes('{')?plan.title:null;
  return {event:own||ST.happeningAt(game,state.place)||null,venue};
 },[r,plan,state.place]);
 if(plan&&!framed)return <ShowContext.Provider value={show}><FramePlayer game={game} plan={plan} result={r} name={name} appearance={look} withName={r.with} onDone={()=>{if(beats.length)setFramed(true);else onClose();}}/></ShowContext.Provider>;
 return <ShowContext.Provider value={show}><View style={{flex:1,backgroundColor:'#1A120B'}}>
  {!talk&&sc.concert&&!deed?<ConcertScene playerAppearance={look} performing hidePerformanceControls onBack={onClose} onReady={loaded} sceneActions={<></>}/>:<LocationScene key={sceneKey} initialLocation={live.location} storyMode sceneActions={<></>} cameraZoom={1.3} onBack={onClose} player={{name,appearance:look}} scripted={scripted as any}/>}
  {deed&&partner&&!talk?<DeedChrome cine={cine} scene={deed} place={ST.place(state.place)?.name??''} partner={partner.name} role={partner.role} insets={insets}/>:null}
  {extras.length?<PoseRenderer/>:null}
  {!ready?<View style={m.loading}><Text style={{color:'#fff'}}>{talk?`${talk.who.name} wants a word…`:`Heading to ${ST.place(state.place)?.name}…`}</Text><GameButton compact label="Skip" onPress={()=>setReady(true)}/></View>:null}
  {ready&&beat&&cine.done?<InsetView edges={['bottom']} pointerEvents="box-none" style={{position:'absolute',left:0,right:0,bottom:0}}>
   {beat.offer&&talk?<DealBox deal={talk.deal}/>:null}
   {beat.moment?<StreamMoment moment={beat.moment} name={name} picked={picked} baseViewers={r.stream.viewers} label={last?'Back to the map':'Continue'}
     onPick={i=>{if(picked!=null)return;act(g=>(Stream as any).chooseMoment(g,beat.moment.key,i));setPicked(i);}} onContinue={next}/>:
   beat.stream?<StreamResult key={step} rec={moment&&picked!=null&&beat.stream===r.stream?{...r.stream,...moment.options[picked].rec}:beat.stream} label={last?'Back to the map':'Continue'} onContinue={next}/>:
   <GameDialog narration={!beat.speaker} side={beat.npc&&!deed?.75:side} speaker={beat.speaker} character={beat.grade?{celebrityTier:beat.grade}:undefined} message={beat.text} label={last?'Back to the map':'Continue'} onContinue={next}
    options={beat.offer?[{id:'yes',label:"Yes, I'm in",onPress:()=>{act(g=>ST.book(g,beat.offer.key));next();}},{id:'no',label:'No thanks',onPress:()=>{act(g=>ST.pass(g,beat.offer.key));next();}}]:undefined}/>}
  </InsetView>:null}
  {ready&&beat?.reward?<View pointerEvents="box-none" style={[m.rewardWrap,{paddingTop:Math.max(70,insets.top+12)}]}><RewardPanel game={game} gains={gainsOf(r)} cash={(r.pay||r.cash||0)-(r.cost||0)} energy={r.energy} levelUps={r.levelUps}/></View>:null}
 </View></ShowContext.Provider>;
}

const m=StyleSheet.create({
 pin:{position:'absolute',width:120,alignItems:'center'},
 halo:{position:'absolute',top:-5,width:46,height:46,borderRadius:23,borderWidth:1.5,opacity:.9},
 marker:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center',borderWidth:1.5,borderColor:'rgba(23,25,29,.12)',backgroundColor:'#FFFFFF',shadowColor:'#000',shadowOpacity:.25,shadowRadius:4,shadowOffset:{width:0,height:2},elevation:4},
 icon:{fontSize:16},
 tail:{width:0,height:0,borderLeftWidth:4,borderRightWidth:4,borderTopWidth:6,borderLeftColor:'transparent',borderRightColor:'transparent',marginTop:-2},
 label:{marginTop:3,paddingHorizontal:7,paddingVertical:4,borderRadius:6,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'rgba(23,25,29,.10)',shadowColor:'#000',shadowOpacity:.18,shadowRadius:3,shadowOffset:{width:0,height:1},elevation:2,alignItems:'center',maxWidth:120},
 labelText:{fontFamily:F.caps,fontSize:8.5,lineHeight:11,letterSpacing:0.8,textTransform:'uppercase',color:V.moon,textAlign:'center'},
 on:{marginTop:2,paddingHorizontal:6,paddingVertical:1.5,borderRadius:7,maxWidth:120,borderWidth:1,borderColor:'#ffffffcc',shadowColor:'#000',shadowOpacity:.15,shadowRadius:2,shadowOffset:{width:0,height:1}},
 onText:{fontSize:8,lineHeight:10,fontWeight:'800',color:'#fff',textAlign:'center'},
 badge:{position:'absolute',top:-6,right:36,minWidth:18,height:18,borderRadius:9,backgroundColor:V.cyan,alignItems:'center',justifyContent:'center',paddingHorizontal:4},
 badgeText:{fontFamily:F.caps,fontSize:10,color:'#FFFFFF'},
 zoomColumn:{position:'absolute',right:10,bottom:150,gap:6,flexDirection:'column-reverse'},
 overlayTop:{position:'absolute',top:8,left:8,right:8,alignItems:'center',gap:6},
 overlayBottom:{position:'absolute',bottom:96,left:10,right:10,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 fab:{paddingHorizontal:16,height:40,justifyContent:'center',borderRadius:13,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'rgba(23,25,29,.10)',borderBottomWidth:3,borderBottomColor:V.lip,shadowColor:'#000',shadowOpacity:.18,shadowRadius:6,shadowOffset:{width:0,height:3},elevation:4},fabHot:{borderColor:V.cyan},fabText:{fontFamily:F.caps,fontSize:13,color:V.moon},
 zoom:{width:40,height:40,borderRadius:13,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'rgba(23,25,29,.10)',borderBottomWidth:3,borderBottomColor:V.lip,shadowColor:'#000',shadowOpacity:.18,shadowRadius:6,shadowOffset:{width:0,height:3},elevation:4,alignItems:'center',justifyContent:'center'},zoomText:{fontSize:20,color:V.moon},
 sheet:{margin:10,padding:14,gap:10,borderRadius:22,backgroundColor:'#fffaff',borderWidth:1.5,borderColor:'#c5a4d4'},
 person:{flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:10,paddingVertical:7,borderRadius:16,backgroundColor:'#f7eefb',borderWidth:1,borderColor:'#cbb0db'},
 grade:{fontSize:10,fontWeight:'900',color:'#fff',backgroundColor:'#8a5aa8',borderRadius:6,paddingHorizontal:5,overflow:'hidden'},
 rewardWrap:{position:'absolute',top:0,left:0,right:0,bottom:0,paddingTop:70,paddingHorizontal:16},
 loading:{position:'absolute',top:'42%',alignSelf:'center',alignItems:'center',gap:10,...(Platform.OS==='web'?{}:{})},
});
