import Text from './CampaignText';
import {careerSceneAssets,type CareerScenery} from './career-scenery';
import {questSceneLayout,questSceneAssets} from './story-mode/scene-layout.mjs';
import SceneAssetGate,{SceneImage} from './SceneAssetGate';
import {useMusic,locationMusic,useAmbience,locationAmbience} from './audio';
import {scriptedActorAction,dialogueFacing,dialogueEyebrows} from './dialogue-performance.mjs';
import {Crowd} from './ConcertExtras';
import {SceneWater,WATER_LINE} from './SceneWater';
import AnalogStick,{type StickInput} from './AnalogStick';
import RecordTask from './RecordTask';
import type {Career} from './career';
import {moveInStudio,nearRecordingChair,studioDrawOrder,standingSceneDrawOrder,standingStorySeats} from './studio-movement.mjs';
import {recordingLocations} from './recording-locations';
import SceneLoading from './SceneLoading';
import {GameButton,GameDialog,HomeButton} from './GameUI';
import type {Appearance} from './character-types';
import ConcertScene from './ConcertScene';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useState,useEffect,useRef,useMemo} from 'react';
import {AccessibilityInfo,Animated,Image,Pressable,StyleSheet,View,ScrollView} from 'react-native';
import Character from './Character';
import {cinematicFraming,cinematicHeadPosition,sceneCamera,conversationScreenX,standingGroupCamera} from './scene-camera.mjs';
import {locationAssets,type LocationId,type SceneAsset} from './location-assets';
import {realmRoom} from './realm-rooms';
import {LocationSigns} from './location-signs';
import {EventWalls} from './classic/frames/event-walls';
import {locationLayouts,type CastId} from './location-layouts';
import {generateStoryCast} from './story-cast.mjs';
import {generateRandomCharacter} from './random-character.mjs';
import {actions} from './character.mjs';
import {seatedActions} from './seated-actions.mjs';
import {SceneFX} from './scene-fx/SceneFX';
import {Watchers} from './scene-fx/Watchers';
import type {MoodId} from './scene-fx/moods.mjs';
const makeCast=()=>({...generateStoryCast(),guest:generateRandomCharacter()});
const logos=['GOLDROOM','NIGHTWAVE'];
const colors=['Original','Plum','Amber','Teal'];
const tints=['transparent','#813a89','#bc812e','#267b87'];
const tiers=['Independent','Corporate','Original'];
const roomTiers=['Rundown','Average','Luxury'];
const standingActions=actions.map((_:string,i:number)=>i).filter((i:number)=>![3,15,20].includes(i));
/** Scene lighting, grading, particles and the people watching (src/scene-fx). */
export type SceneFx={mood:MoodId|null;watchers:number;rank:number;spectacle:number;energy:number;seed:number};
/** Where the deed scenes (src/classic/deed-cinema) can see the stage: the seats, the world scale and the camera. */
export type SceneStage={seats:{cast:CastId;x:number;y:number;size:number;flip?:boolean}[];scale:number;framing:{x:number;y:number;factor:number};width:number;height:number};
export type ScriptedScene={fx?:SceneFx;
 /** Deed scenes: each actor's own move request (instead of the shared reactions), the rig's sword in their hand, which way
  * they face, how far apart they stand (1 is the usual), the player on the right instead of the left, a slide of each
  * actor (world units, animated), the director's camera on top of the room's (an Animated transform), things drawn in
  * the world in front of the actors and behind them, and a report of where everything is. */
 cues?:Partial<Record<CastId,{id:number;sequence:number}>>;armed?:Partial<Record<CastId,boolean>>;facing?:Partial<Record<CastId,'left'|'right'>>;
 spacing?:number;swap?:boolean;offsets?:Partial<Record<CastId,Animated.Value>>;director?:any[];front?:CastId;
 overlay?:(stage:SceneStage)=>React.ReactNode;backdrop?:(stage:SceneStage)=>React.ReactNode;onStage?:(stage:SceneStage)=>void;keepScene?:boolean;camera?:{shot:'close'|'wide'|'two';target?:CastId};performers?:Partial<Record<CastId,number>>;reactions?:Partial<Record<CastId,number>>;scenery?:CareerScenery;roomTier?:0|1|2;emotion?:string;setup?:'rooftop-meeting'|'quest-standing';onSpeakerPosition?:(position:number)=>void;participants?:{id:CastId;appearance:Appearance}[];focus?:CastId;focusTarget?:CastId;npc:Appearance;guest?:Appearance;musicMode?:number;audience?:boolean;water?:boolean;eyebrows?:number;target?:'player'|'npc'|'guest';speaker: 'player'|'npc'|'guest';seated:boolean;remote?:boolean;talking:boolean;action:number;sequence:number;onReady:(ready:boolean)=>void};
export default function LocationScene({onBack,initialLocation='office',player,storyMode=false,sceneActions,sceneOverlay,career,setCareer,scripted,active=true,cameraZoom=1.69}:{cameraZoom?:number;active?:boolean;scripted?:ScriptedScene;sceneOverlay?:React.ReactNode;career?:Career;setCareer?:(update:(s:Career)=>Career)=>void;sceneActions?:React.ReactNode;onBack:()=>void;initialLocation?:LocationId;player?:{name:string;appearance:Appearance};storyMode?:boolean}) {
 const insets=useSafeAreaInsets();
 const [requestedSceneMode,setSceneMode]=useState<'walk'|'dialogue'>(storyMode&&career?'walk':'dialogue');
 const [performance,setPerformance]=useState(0);
 const [imagesReady,setImagesReady]=useState(false);
 const [loadStates,setLoadStates]=useState<Record<string,{key:string;state:string}>>({});
 const [concert,setConcert]=useState(false);
 const [editorRoom,setRoom]=useState({wall:0,floor:0,sofa:0,table:0});
 const room=scripted?.roomTier!==undefined?{wall:scripted.roomTier,floor:scripted.roomTier,sofa:scripted.roomTier,table:scripted.roomTier}:editorRoom;
 const [board,setBoard]=useState(0);
 const [decor,setDecor]=useState({paintings:true,busts:false,chandelier:false});
 const [cast,setCast]=useState<Record<string,Appearance>>(()=>({...makeCast(),...Object.fromEntries((scripted?.participants||[]).map(p=>[p.id,p.appearance])),...(player?{maya:player.appearance}:{}),...(scripted?{jordan:scripted.npc,...(scripted.guest?{guest:scripted.guest}:{})}:{})}));
 const [editorLocation,setLocation]=useState<LocationId>(initialLocation);
 // Fantasy World: whatever room a scene asks for, it plays in that room's medieval match (src/realm-rooms.mjs).
 const location=realmRoom(storyMode?initialLocation:editorLocation);
 const sceneAssets=useMemo<SceneAsset[]>(()=>questSceneAssets(careerSceneAssets(location,scripted?.scenery),location,scripted?.setup,(scripted?.participants?.length??(scripted?.guest?2:1))+1),[location,scripted?.scenery,scripted?.setup,scripted?.participants?.length,!!scripted?.guest]);
 useEffect(()=>{if(!storyMode)return;setCast(old=>({...old,...Object.fromEntries((scripted?.participants||[]).map(p=>[p.id,p.appearance])),...(player?{maya:player.appearance}:{}),...(scripted?{jordan:scripted.npc,...(scripted.guest?{guest:scripted.guest}:{})}:{})}));},[storyMode,player?.appearance,scripted?.npc,scripted?.guest,scripted?.participants]);
 useMusic(storyMode?null:locationMusic(location),true);
 useAmbience(locationAmbience(location));
 const sceneMode=location==='recording'?'dialogue':requestedSceneMode;
 const [line,setLine]=useState(0),[logo,setLogo]=useState(0),[color,setColor]=useState(0),[tier,setTier]=useState(0);
 const [selected,setSelected]=useState<CastId>(scripted?.focus??(scripted?.remote||scripted?.speaker==='player'||career?'maya':scripted?.speaker==='guest'?'guest':'jordan'));
 const [talking,setTalking]=useState(!sceneActions);
 const [requests,setRequests]=useState<Record<CastId,{id:number;sequence:number}>>({maya:{id:1,sequence:0},jordan:{id:1,sequence:0},guest:{id:1,sequence:0}});
 const [bounds,setBounds]=useState({width:0,height:0});

 const recording=!scripted&&sceneMode==='walk'&&storyMode&&career&&setCareer&&(location==='bedroom')?recordingLocations[location]:null;
 const [position,setPosition]=useState(()=>{const r=initialLocation==='bedroom'||initialLocation==='recording'?recordingLocations[initialLocation]:null;return {x:r?r.player.x+396*r.player.size:960,y:970};});
 const [seated,setSeated]=useState(false),[busy,setBusy]=useState(false);
 const input=useRef<StickInput>({x:0,y:0,running:false});
 const [walking,setWalking]=useState({id:1,sequence:0});
 const [facingLeft,setFacingLeft]=useState(true);
 useEffect(()=>{
  if(!storyMode)return;
  setLine(0);setSelected(scripted?.focus??(scripted?.remote||scripted?.speaker==='player'||career?'maya':scripted?.speaker==='guest'?'guest':'jordan'));
  setSceneMode(career&&!scripted?'walk':'dialogue');setPerformance(0);setSeated(false);setBusy(false);
  input.current={x:0,y:0,running:false};setWalking(old=>({id:1,sequence:old.sequence+1}));
  const r=location==='bedroom'?recordingLocations.bedroom:null;
  setPosition({x:r?r.player.x+396*r.player.size:960,y:970});
 },[location,!!scripted,storyMode]);
 const enabled=active&&!!recording&&!busy;
 useEffect(()=>{
  if(!enabled){input.current={x:0,y:0,running:false};return;}
  let frame=0,last=0;
  function step(now:number){
   if(!last)last=now;const elapsed=now-last;
   if(elapsed>=32){last=now;const v=input.current;if(v.x||v.y)setPosition(p=>moveInStudio(p,v,Math.min(elapsed/1000,.06)));}
   frame=requestAnimationFrame(step);
  }
  frame=requestAnimationFrame(step);return()=>cancelAnimationFrame(frame);
 },[enabled]);
 function steer(v:StickInput){
  input.current=v;
  const moving=!!(v.x||v.y);
  if(moving){setSeated(false);if(Math.abs(v.x)>.1)setFacingLeft(v.x<0);}
  const id=moving?(v.running?30:29):1;
  setWalking(old=>old.id===id?old:{id,sequence:old.sequence+1});
 }
 const movingPlayer=recording?(seated?recording.seat:{...recording.player,x:position.x-396*recording.player.size,y:position.y-1238*recording.player.size,flip:facingLeft}):null;
 const standardLayout=questSceneLayout(locationLayouts[location],scripted?.setup,(scripted?.participants?.length??1)+1) as typeof locationLayouts.office;
 const storyIds=scripted?.participants?['maya',...scripted.participants.map(p=>p.id)] as CastId[]:(['maya','jordan',...(scripted?.guest?['guest']:[])] as CastId[]).filter(id=>!scripted?.remote||id==='maya');
 if(scripted?.swap&&!scripted.participants)storyIds.reverse();
 const storyCenter=location==='rehearsal'?(scripted?.guest?380:420):1037;
 const storySeats=scripted?.participants?((scripted.seated||scripted.setup==='quest-standing')?storyIds.map((id,i)=>{const seat=standardLayout.seats[i];return seat?{...seat,cast:id}:{cast:id,label:'Team member',x:150+(i-3)*300,y:180,size:.6,seated:false};}):standingStorySeats(standardLayout.seats,storyIds,storyCenter,240)):scripted?(scripted.seated?standardLayout.seats.filter(s=>storyIds.includes(s.cast)):standingStorySeats(standardLayout.seats,storyIds,storyCenter,location==='rehearsal'&&scripted?.guest?215:undefined,scripted?.spacing)):standardLayout.seats;
 const storyOrder=standardLayout.order.filter(n=>n!=='@guest'&&(!scripted?.remote||n!=='@jordan'));
 if(scripted?.participants){storyOrder.splice(0,storyOrder.length,...standardLayout.order.flatMap(name=>{if(!name.startsWith('@'))return [name];const i=standardLayout.seats.findIndex(seat=>'@'+seat.cast===name);return storyIds[i]?['@'+storyIds[i]]:[];}));for(const id of storyIds)if(!storyOrder.includes('@'+id))storyOrder.push('@'+id);}
 if(scripted?.guest)storyOrder.splice(storyOrder.indexOf('@jordan')+1,0,'@guest');
 const [guestWarmed,setGuestWarmed]=useState(!!scripted?.guest);
 useEffect(()=>{if(storySeats.some(s=>s.cast==='guest'))setGuestWarmed(true);},[storySeats.some(s=>s.cast==='guest')]);
 const faced=(seats:typeof storySeats)=>scripted?.facing?seats.map(s=>scripted.facing?.[s.cast]?{...s,flip:scripted.facing[s.cast]==='left'}:s):seats;
 const authoredLayout=scripted?{...standardLayout,seats:faced(dialogueFacing(storySeats,scripted.focus??(scripted.speaker==='player'?'maya':scripted.speaker==='guest'?'guest':'jordan'),scripted.focusTarget??(scripted.target==='guest'?'guest':scripted.target==='npc'?'jordan':'maya'))),order:storyOrder}:standardLayout;
 const drawOrder=scripted?standingSceneDrawOrder(authoredLayout.order,sceneAssets,authoredLayout.seats):authoredLayout.order;
 // A deed scene draws its hero in front of the other actor, so the hand that holds the tankard or the purse stays in view.
 if(scripted?.front){const me=drawOrder.indexOf('@'+scripted.front),other=drawOrder.findIndex((n,i)=>n.startsWith('@')&&i>me);if(me>=0&&other>me){drawOrder.splice(other+1,0,drawOrder[me]);drawOrder.splice(me,1);}}
 const baseLayout=scripted?{...authoredLayout,order:drawOrder}:authoredLayout;
 useEffect(()=>{if(scripted){setSelected(scripted.focus??(scripted.remote||scripted.speaker==='player'?'maya':scripted.speaker==='guest'?'guest':'jordan'));}},[scripted?.speaker,scripted?.remote,scripted?.focus]);
 const layout=recording?{...baseLayout,seats:baseLayout.seats.map(s=>s.cast==='maya'?{...s,...movingPlayer}:s),order:studioDrawOrder([...baseLayout.order,...(location==='recording'?['Recording chair']:[])],[...sceneAssets,{name:'Recording chair',y:590,height:330}],position.y)}:baseLayout;
 const seat=layout.seats.find(s=>s.cast===selected)??layout.seats[0];
 const speakerX=seat.x+396*seat.size;
 const listener=layout.seats.find(s=>s.cast===(selected==='maya'?(scripted?.focusTarget??scripted?.participants?.[0]?.id??'jordan'):'maya'));
 const screenX=conversationScreenX(speakerX,listener?listener.x+396*listener.size:undefined,!!seat.flip);
 const standingConversation=!!scripted&&!scripted.seated;
 // Keep the established standing-scene scale, but follow the speaker instead of the group center.
 const coverScale=Math.max(bounds.width/1920,bounds.height/1080);
 const zoom=standingConversation&&coverScale>0?standingGroupCamera(bounds.width,bounds.height,layout.seats,cameraZoom).scale/coverScale:.95*cameraZoom;
 const baseCamera=sceneCamera(bounds.width,bounds.height,recording?position.x:speakerX,recording?540:seat.y+620*seat.size,recording?.5:screenX,zoom);
 // Raising the aim moves the character lower on screen; retain the opening framing.
 const camera={...baseCamera,y:Math.min(0,baseCamera.y+(cameraZoom===1?0:bounds.height*.12))};
 const scale=storyMode?camera.scale:Math.min(bounds.width/1920,bounds.height/1080);
 const shotSeat=layout.seats.find(s=>s.cast===scripted?.camera?.target)??seat;
 const framing=cinematicFraming(bounds.width,bounds.height,scale,camera,shotSeat,layout.seats,scripted?.camera?.shot);
 const cameraPosition=useRef(new Animated.ValueXY()).current;
 const cameraMagnification=useRef(new Animated.Value(1)).current;
 const [reduceMotion,setReduceMotion]=useState(true);
 useEffect(()=>{let live=true;AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(live)setReduceMotion(value);}).catch(()=>{});const subscription=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduceMotion);return()=>{live=false;subscription.remove();};},[]);
 const previousViewport=useRef('');
 useEffect(()=>{
  const viewport=`${bounds.width}:${bounds.height}:${location}:${storyMode}`;
  const target=storyMode?{x:framing.x,y:framing.y}:{x:0,y:0};
  const factor=storyMode?framing.factor:1;
  if(recording||reduceMotion||previousViewport.current!==viewport){cameraMagnification.setValue(factor);cameraPosition.setValue(target);previousViewport.current=viewport;return;}
  const motion=Animated.parallel([Animated.timing(cameraPosition,{toValue:target,duration:650,useNativeDriver:true}),Animated.timing(cameraMagnification,{toValue:factor,duration:650,useNativeDriver:true})]);motion.start();return()=>motion.stop();
 },[framing.x,framing.y,framing.factor,reduceMotion,bounds.width,bounds.height,location,storyMode,cameraPosition,cameraMagnification]);
 useEffect(()=>{
  if(!scripted?.onSpeakerPosition||!bounds.width)return;
  const headX=seat.x+(seat.flip?350:442)*seat.size;
  let currentX=framing.x,currentFactor=framing.factor;
  const report=()=>scripted.onSpeakerPosition?.(cinematicHeadPosition(headX,scale,currentX,currentFactor,bounds.width));
  report();
  const listener=cameraPosition.addListener(value=>{currentX=value.x;report();});
  const zoomListener=cameraMagnification.addListener(value=>{currentFactor=value.value;report();});
  return()=>{cameraPosition.removeListener(listener);cameraMagnification.removeListener(zoomListener);};
 },[scripted?.onSpeakerPosition,speakerX,seat.flip,seat.size,scale,bounds.width,cameraPosition,cameraMagnification,framing.x,framing.factor]);
 const choices=seat.seated?seatedActions:standingActions;
 const current=choices.includes(requests[selected]?.id)?requests[selected].id:1;
 function replay(id:number){setRequests(v=>({...v,[selected]:{id,sequence:v[selected].sequence+1}}));}
 function switchLocation(id:LocationId){setLocation(id);setLine(0);setSelected('jordan');setRequests(v=>Object.fromEntries(Object.entries(v).map(([k,r])=>[k,{id:1,sequence:r.sequence+1}])) as typeof v);}
 function paint(name:string){
  const zIndex=layout.order.indexOf(name)+1;
  if(name==='Recording chair')return <SceneImage key={name} source={require('../assets/scene/locations/recording/layer-4.webp')} resizeMode="stretch" style={{position:'absolute',zIndex,left:640*scale,top:590*scale,width:260*scale,height:330*scale}}/>;
  if(location==='redcarpet'&&name==='Sponsor board')name=board===0?'White sponsor board':'Black sponsor board';
  if(location==='livingroom'){
   if(name==='Painting'&&!decor.paintings)return null;
   if(name.startsWith('Bust')&&!decor.busts)return null;
   if(name==='Chandelier'&&!decor.chandelier)return null;
  }
  if(location==='livingroom'&&name==='Sofa')name=roomTiers[room.sofa]+' sofa';
  if(location==='livingroom'&&name==='Coffee table')name=roomTiers[room.table]+' table';
  const a=sceneAssets.find(a=>a.name===(location==='office'&&name==='Visitor chair 2'?'Visitor chair 1':name));
  if(!a)return null;
  const depth=location==='office'&&name==='Visitor chair 2'?.85:1;
  let x=location==='office'&&name==='Visitor chair 1'?580:location==='office'&&name==='Visitor chair 2'?900:a.x;
  const occupant=layout.seats.find(seat=>seat.seated&&seat.chair===name);
  const originalSeat=standardLayout.seats.find(seat=>seat.chair===name);
  const chairFlipped=!!occupant&&!!originalSeat&&!!occupant.flip!==!!originalSeat.flip;
  // Mirror furniture around the same pivot as its occupant so the seat stays under them.
  if(chairFlipped)x=2*(occupant.x+396*occupant.size)-x-a.width*depth;
  const y=location==='office'&&name==='Visitor chair 2'?650:a.y;
  // Extend only the room backdrop into the small margin exposed by zooming out.
  const backdrop=storyMode&&(name===wall||name===floor);
  const left=backdrop?Math.min(x*scale,-camera.x):x*scale;
  const top=storyMode&&name===wall?Math.min(y*scale,-camera.y):y*scale;
  const right=backdrop?Math.max((x+a.width*depth)*scale,bounds.width-camera.x):(x+a.width*depth)*scale;
  const bottom=storyMode&&name===floor?Math.max((y+a.height*depth)*scale,bounds.height-camera.y):(y+a.height*depth)*scale;
  const image=<SceneImage key={name} source={a.source} resizeMode="stretch" style={{position:'absolute',zIndex,left,top,width:right-left,height:bottom-top,transform:[{scaleX:chairFlipped||(location==='office'&&name==='Executive desk — right')?-1:1}]}}/>;
  // The club's, police station's and courthouse's signs carry the city's own name.
  const signs=<LocationSigns key={name+'-signs'} location={location} layer={a.name} rect={{left,top,width:right-left,height:bottom-top}} native={{width:a.width*depth,height:a.height*depth}} zIndex={zIndex}/>;
  // The event rooms' walls carry the show that's on (classic/frames/event-walls).
  const wallRect={left:x*scale,top:y*scale,width:a.width*depth*scale,height:a.height*depth*scale};
  const walls=<EventWalls key={name+'-walls'} location={location} layer={a.name} rect={wallRect} native={{width:a.width,height:a.height}} zIndex={zIndex}/>;
  return [image,signs,walls];
 }
 const actorAppearance=useMemo(()=>Object.fromEntries(Object.entries({...cast,...Object.fromEntries((scripted?.participants??[]).map(p=>[p.id,p.appearance]))}).map(([id,value])=>[id,{...value,...(scripted?.armed?.[id as CastId]?{heldWeapon:2}:{}),eyebrows:dialogueEyebrows(value.eyebrows,!!scripted?.talking&&selected===id,scripted?.eyebrows,scripted?.action,scripted?.emotion),musicMode:scripted?.performers?.[id as CastId]??(scripted&&id==='maya'?(scripted.musicMode??0):recording&&id==='maya'?performance:0),talkMode:scripted?.performers?.[id as CastId]?1:scripted?(scripted.talking&&!scripted.remote&&selected===id?1:scripted.talking&&scripted.remote&&scripted.speaker==='player'&&id==='maya'?1:0):sceneMode==='dialogue'&&talking&&selected===id?1:0}])),[cast,scripted?.participants,talking,selected,performance,sceneMode,scripted?.performers,!!recording,scripted?.talking,scripted?.speaker,scripted?.remote,scripted?.musicMode,scripted?.eyebrows,scripted?.action,scripted?.emotion,scripted?.armed]);
 const renderKeys=Object.fromEntries(Object.keys(actorAppearance).map(id=>[id,JSON.stringify([location,scripted?.scenery,scripted?.setup,scripted?.roomTier,cast[id]])]));
 const actorReady=(id:CastId)=>loadStates[id]?.key===renderKeys[id]&&loadStates[id]?.state==='ready';
 const actorError=(id:CastId)=>loadStates[id]?.key===renderKeys[id]&&loadStates[id]?.state==='error';
 const renderedActors=(scripted?.participants?storyIds:['maya','jordan','guest'] as CastId[]).filter(id=>id!=='guest'||guestWarmed);
 function actor(id:CastId){
  const present=layout.seats.some(s=>s.cast===id);
  const s=layout.seats.find(s=>s.cast===id)??{cast:id,x:0,y:0,size:.7,seated:false,flip:false};
  const clip=location==='recording'&&id==='maya'&&!recording;
  const body=<View key={'actor-'+id} pointerEvents="none" style={{position:'absolute',left:(s.x-(clip?300:0))*scale,top:(s.y-(clip?175:0))*scale,width:792*s.size*scale,height:1238*s.size*scale,transform:[{scaleX:s.flip?-1:1}]}}>
   
   <Character renderKey={renderKeys[id]} paused={!active||!present} onLoadState={state=>setLoadStates(v=>v[id]?.state===state&&v[id]?.key===renderKeys[id]?v:{...v,[id]:{state,key:renderKeys[id]}})} appearance={actorAppearance[id]} posture={s.seated?'seated':'standing'} action={scripted?scriptedActorAction(id,selected,scripted):recording&&id==='maya'?(seated?{id:1,sequence:walking.sequence}:walking):requests[id]} style={{flex:1}}/>
  </View>;
  const slide=scripted?.offsets?.[id];
  return <Animated.View key={'actor-container-'+id} pointerEvents="none" collapsable={false} style={{opacity:present?1:0,position:'absolute',zIndex:layout.order.indexOf('@'+id)+1,left:clip?300*scale:0,top:clip?175*scale:0,width:(clip?435:1920)*scale,height:(clip?440:1080)*scale,overflow:clip?'hidden':'visible',...(slide?{transform:[{translateX:Animated.multiply(slide,scale)}]}:{})}}>{body}</Animated.View>;
 }
 const stage=useMemo(()=>({seats:layout.seats.map(({cast,x,y,size,flip})=>({cast,x,y,size,flip})),scale,framing:{x:framing.x,y:framing.y,factor:framing.factor},width:bounds.width,height:bounds.height}),[JSON.stringify(layout.seats),scale,framing.x,framing.y,framing.factor,bounds.width,bounds.height]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(scale>0)scripted?.onStage?.(stage);},[stage,scripted?.onStage]);// eslint-disable-line react-hooks/exhaustive-deps
 const actorLayer=Math.min(...renderedActors.map(id=>layout.order.indexOf('@'+id)+1).filter(z=>z>0),99);
 useEffect(()=>{scripted?.onReady(imagesReady&&layout.seats.every(s=>actorReady(s.cast)));},[imagesReady,loadStates,location,JSON.stringify(renderKeys),scripted?.onReady]);
 const wall=location==='livingroom'?(roomTiers[room.wall]+' wall'):location==='recording'?(tier===2?'Back wall — acoustic panels and lights':tiers[tier]+' wall'):'Wall';
 const floor=location==='livingroom'?(roomTiers[room.floor]+' floor'):location==='recording'&&tier!==2?tiers[tier]+' floor':'Floor';
 if(concert)return <ConcertScene onBack={()=>setConcert(false)}/>;
 return <SceneAssetGate retainContent={!!scripted?.keepScene} onBack={onBack} onReady={setImagesReady} contentReady={!storyMode||layout.seats.every(s=>actorReady(s.cast))} contentError={storyMode&&layout.seats.some(s=>actorError(s.cast))}><View style={[s.screen,{paddingTop:storyMode?0:Math.max(32,insets.top)}]}>
  <View pointerEvents="box-none" style={[s.header,storyMode&&{position:'absolute',left:insets.left,right:insets.right,top:Math.max(60,insets.top+8),zIndex:20}]}><HomeButton onPress={onBack}/>{storyMode&&career&&(location==='bedroom')&&<View style={{marginLeft:'auto'}}><GameButton compact disabled={busy} label={sceneMode==='walk'?'Dialogue mode':'Walk mode'} onPress={()=>{input.current={x:0,y:0,running:false};setWalking(old=>({id:1,sequence:old.sequence+1}));setPerformance(0);setTalking(sceneMode==='walk');setSceneMode(sceneMode==='walk'?'dialogue':'walk');}}/></View>}</View>
  {!storyMode&&<ScrollView horizontal style={s.strip} contentContainerStyle={s.tools}>
   <Control text="Concert" onPress={()=>setConcert(true)}/>
   {(Object.keys(locationLayouts) as LocationId[]).map(id=><Control key={id} text={locationLayouts[id].label} selected={id===location} onPress={()=>switchLocation(id)}/>)}
  </ScrollView>}
  {!storyMode&&<ScrollView horizontal style={s.strip} contentContainerStyle={s.tools}>
   {layout.logos&&<Control text={`Logo: ${logos[logo]}`} onPress={()=>setLogo((logo+1)%logos.length)}/>}
   {layout.logos&&<Control text={`Color: ${colors[color]}`} onPress={()=>setColor((color+1)%4)}/>}
   {location==='redcarpet'&&<Control text={`Sponsor board: ${board===0?'White':'Black'}`} onPress={()=>setBoard(v=>1-v)}/>}
   {location==='recording'&&<Control text={`Studio: ${tiers[tier]}`} onPress={()=>setTier((tier+1)%3)}/>}
   {location==='livingroom'&&<>
    {roomTiers.map((tier,i)=><Control key={tier} text={`${tier} room`} onPress={()=>{setRoom({wall:i,floor:i,sofa:i,table:i});setDecor({paintings:i>0,busts:i===2,chandelier:i===2});}}/>)}
    {(['wall','floor','sofa','table'] as const).map(k=><Control key={k} text={`${k[0].toUpperCase()+k.slice(1)}: ${roomTiers[room[k]]}`} onPress={()=>setRoom(v=>({...v,[k]:(v[k]+1)%3}))}/>)}
    {(['paintings','busts','chandelier'] as const).map(k=><Control key={k} text={`${k[0].toUpperCase()+k.slice(1)}: ${decor[k]?'On':'Off'}`} onPress={()=>setDecor(v=>({...v,[k]:!v[k]}))}/>)}
   </>}
   <Control text="New cast" onPress={()=>setCast(makeCast())}/>
  </ScrollView>}
  <View testID="location-stage" style={[s.stage,storyMode&&StyleSheet.absoluteFill]} onLayout={e=>setBounds(e.nativeEvent.layout)}>
   {scale>0&&<Animated.View pointerEvents="box-none" style={scripted?.director?[StyleSheet.absoluteFill,{transform:scripted.director}]:StyleSheet.absoluteFill}><Animated.View style={{width:1920*scale,height:1080*scale,overflow:storyMode?'visible':'hidden',...(storyMode?{position:'absolute' as const,left:0,top:0}:{}),transform:[...cameraPosition.getTranslateTransform(),{scale:cameraMagnification}]}}>
    {paint(wall)}
    {layout.logos&&color>0&&<View pointerEvents="none" style={{position:'absolute',width:1920*scale,height:760*scale,backgroundColor:tints[color],opacity:.2}}/>}
    {paint(floor)}
    {/* The crowd stands behind the player; in a deed scene, behind both of you, whoever of you is drawn in front this beat. */}
    {scripted?.fx?.watchers?<Watchers count={scripted.fx.watchers} rank={scripted.fx.rank} spectacle={scripted.fx.spectacle} seed={scripted.fx.seed} scale={scale} still={reduceMotion} zIndex={scripted?.front?actorLayer:Math.max(0,layout.order.indexOf('@maya')+1)} centerX={(()=>{const me=layout.seats.find(x=>x.cast==='maya');return me?me.x+396*me.size:960;})()} depth={(()=>{const me=layout.seats.find(x=>x.cast==='maya');return me&&!me.seated?1.75*1707/(1238*me.size*.43):5.7;})()}/>:null}
    {layout.logos&&paint('Logo mounting panel')}{layout.logos&&paint(logos[logo])}

    {layout.order.filter(n=>!n.startsWith('@')).map(paint)}
    {/* Same layer as the nearest actor and drawn before it, so it's just behind them (a fractional zIndex is ignored on the web). */}
    {scripted?.backdrop?<View pointerEvents="none" style={[StyleSheet.absoluteFill,{zIndex:actorLayer}]}>{scripted.backdrop(stage)}</View>:null}
    {renderedActors.map(actor)}
    {scripted?.overlay?<View pointerEvents="none" style={[StyleSheet.absoluteFill,{zIndex:layout.order.length+3}]}>{scripted.overlay(stage)}</View>:null}
    {/* A swimming scene: everyone in it is in the water up to the chest (SceneWater). */}
    {scripted?.water&&(()=>{const you=layout.seats.find(s=>s.cast==='maya')??seat;return <SceneWater top={(you.y+WATER_LINE*1238*you.size)*scale} x={you.x+396*you.size} scale={scale} zIndex={layout.order.length+2}/>;})()}
    {scripted?.audience&&<View pointerEvents="none" style={[StyleSheet.absoluteFill,{zIndex:50}]}><Crowd scale={scale} moving={!!scripted.musicMode} phones flashes={false} density="Medium"/></View>}
    {recording&&<View style={{position:'absolute',zIndex:layout.order.length+1,left:recording.taskX*scale-95,top:recording.taskY*scale-52,width:190}}><RecordTask career={career!} setCareer={setCareer!} nearby={nearRecordingChair(position,recording.chair)} onBusyChange={value=>{setBusy(value);if(!value)setPerformance(0);}} onBegin={instrument=>{setSeated(false);setPerformance(instrument);setWalking(old=>({id:1,sequence:old.sequence+1}));}}/></View>}
   </Animated.View></Animated.View>}
   {scripted?.fx?.mood?<SceneFX mood={scripted.fx.mood} energy={scripted.fx.energy} seed={scripted.fx.seed}/>:null}
  </View>
  {!storyMode&&<ScrollView horizontal style={s.strip} contentContainerStyle={s.tools}>
   {layout.seats.map(a=><Control key={a.cast} text={a.label} selected={a.cast===selected} onPress={()=>setSelected(a.cast)}/>)}
  </ScrollView>}
  {!storyMode&&<ScrollView horizontal style={s.strip} contentContainerStyle={s.tools}>
   <Control text="Previous gesture" onPress={()=>replay(choices[(choices.indexOf(current)-1+choices.length)%choices.length])}/>
   <Control text={actions[current]+' · Replay'} onPress={()=>replay(current)}/>
   <Control text="Next gesture" onPress={()=>replay(choices[(choices.indexOf(current)+1)%choices.length])}/>
   <Control text={talking?'Talking: On':'Talking: Off'} onPress={()=>setTalking(!talking)}/>
  </ScrollView>}
  {recording&&<AnalogStick disabled={busy} onChange={steer}/>}
  {(scripted?sceneActions:sceneMode==='walk'?sceneActions:undefined)??<GameDialog reach={selected==='maya'?career?.baseReach:undefined} overlay={storyMode} speaker={selected==='maya'&&player?player.name:seat.label} message={layout.lines[line]} side={screenX} label={line===layout.lines.length-1?(storyMode?'Back to city':'Replay conversation'):'Continue'} onContinue={()=>{if(storyMode&&line===layout.lines.length-1){onBack();return;}const n=(line+1)%layout.lines.length;setLine(n);setSelected(n%2?'maya':'jordan');}}/>}

  {sceneOverlay}

 </View></SceneAssetGate>;
}
function Control({text,onPress,selected=false}:{text:string;onPress:()=>void;selected?:boolean}){return <GameButton label={text} onPress={onPress} selected={selected}/>;}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:'#15141f',paddingTop:32},header:{flexDirection:'row',alignItems:'center',gap:16,paddingHorizontal:16,paddingBottom:8},title:{color:'#fff0f7',fontSize:20,fontWeight:'700'},strip:{flexGrow:0,flexShrink:0},tools:{gap:8,paddingHorizontal:16,paddingBottom:8},button:{paddingHorizontal:14,paddingVertical:9,borderRadius:12,backgroundColor:'#493346'},selected:{backgroundColor:'#884b6a'},buttonText:{color:'#fff3fa',fontWeight:'600'},stage:{flex:1,alignItems:'center',justifyContent:'center',overflow:'hidden',minHeight:120},dialog:{padding:12,gap:6,backgroundColor:'#211b2c'},speaker:{color:'#fa8cb6',fontWeight:'800'},copy:{color:'#fff3fa',fontSize:15,lineHeight:20}});
