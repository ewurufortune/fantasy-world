import {memo,useEffect,useMemo,useState} from 'react';
import {StyleSheet,View} from 'react-native';
import {defaultAppearance} from '../../character.mjs';
import {cachedPose,requestPose,type Pose} from '../../PortraitCache';
import {usePlayerAppearance} from '../ep1/kit';
import {Stage,type Backdrop,type Extra,type Prop,type Shot,type Spot} from '../frames/Stage';
import {moveLook} from '../frames/plans';
import {LOOPING,moveSeconds,poseHolds,type Beat} from '../frames/timing';
import {sceneFor} from '../star-scenes';
import {CLAP_SHOTS,TILE_SHOTS,type TileShot} from './tile-shots';
import {peopleLayers,propLayers} from './props';
import {cityDress} from './city-dress';

// Pictures for the place screens: you, in your own look, caught mid-move in the room where the action happens.
// Each pose is rendered once by the hidden PoseRenderer, cached on disk, and drawn as an image over the painted room.

export type Shotlist={backdrop:Backdrop;pose:Pose;seated:boolean;
 /** How close the picture is, when the room calls for it (the concert stage is seen from the crowd). */
 frame?:Shot;
 /** Where across the picture you stand, 0 to 1 (the camera pans; the room never shows past its edges). */
 frameX?:number;
 spot?:Spot;hide?:string[];front?:string[];props?:Prop[];swap?:Record<string,any>;
 /** People around you, placed across the picture (Stage's Extra). */
 crowd?:Extra[];
 /** Picks the concert stage's set and colours, so stage tiles at one place don't all look alike. */
 seed?:string};
// Rooms whose furniture layers fill the back wall (a sponsor board, the ceremony set): people stand in front of it.
const OPEN_FRONT=new Set(['redcarpet','awards','courtroom','police','jet-cabin','yacht-salon']);
/** A tile-shot table entry as the Stage draws it. */
export function fromTile(t:TileShot,home='starter',seed?:string):Shotlist{
 const action=t.pose.action,seated=!!t.seated;
 // '@home' is wherever you live: the starter flat's bedroom, or the living room of a place you've bought.
 const backdrop:Backdrop=t.room==='@home'?(home==='starter'?'bedroom':'livingroom'):t.room;
 return {backdrop,seed,seated,frame:t.frame,frameX:t.frameX,spot:t.spot,hide:t.hide,front:t.front,props:[...peopleLayers(t.people).map(p=>OPEN_FRONT.has(String(backdrop))?{...p,under:false}:p),...(propLayers(t.props)||[])],
  // Sitting down takes a moment: a seated picture waits until you're in the chair.
  pose:{action,musicMode:t.pose.musicMode||0,talking:!!t.pose.talking,seated,at:t.pose.at??(seated?Math.max(1.8,poseAt(action)):poseAt(action))}};
}

/** When in a move to take the picture: the moment a pose is struck, or partway into a move or loop. */
export function poseAt(action:number){
 const holds=poseHolds(action);
 const t=holds.length?holds[0]+.05:LOOPING.has(action)?Math.min(moveSeconds(action)*.3,1.2):moveSeconds(action)*.55;
 return Math.max(.35,Math.min(3,Math.round(t*20)/20));
}
const WALK=29;
/** The beat that says the most about an action: a fashion pose, something held (a mic, a guitar), else its first move. */
function bestBeat(beats:Beat[]):Beat|null{
 const moving=beats.filter(b=>b.action!==WALK&&b.action!==0);
 return moving.find(b=>b.action===48)||moving.find(b=>(b.musicMode||0)>0)||moving[0]||null;
}

/** The picture for a place action: its room (or the concert stage), and the pose its scene opens with. */
export function actionShot(x:{id:string;kit?:string},place:string,home:string,city?:string):Shotlist{
 return dressed(ownShot(x,place,home),city);
}
/** The picture for a 🔥 hit-back tile: its own shot, else the action it borrows its room from. */
export function clapShot(c:{id:string;host:string},place:string,home:string,city?:string):Shotlist{
 const own=CLAP_SHOTS[c.id];
 return dressed(own?fromTile(own,home,c.id):ownShot({id:c.host},place,home),city);
}
/** Adds the city's own dressing for the room (city-dress.ts), if it has any. */
export function dressed(shot:Shotlist,city?:string):Shotlist{
 const d=cityDress(city,shot.backdrop);
 return d?{...shot,swap:{...shot.swap,...d.swap},props:[...(d.props||[]),...(shot.props||[])]}:shot;
}
function ownShot(x:{id:string;kit?:string},place:string,home:string):Shotlist{
 // Every action has its own picture in the tile-shot table: its own room, spot, pose, framing and props.
 const own=TILE_SHOTS[x.id];
 if(own)return fromTile(own,home,x.id);
 const look=moveLook(x.id),sc=sceneFor(place,x.kit,home,x.id);
 const beat=bestBeat(look?.beats||[]);
 const action=beat?.action??sc.action,musicMode=beat?beat.musicMode||0:sc.musicMode,talking=beat?!!beat.talking:sc.talking;
 // Frames that paint their own backdrop (a magazine, a mugshot) still get the room here.
 const backdrop:Backdrop=look?.backdrop||(sc.concert||(look?.kind==='fancam'&&!['yacht','home'].includes(place))?'concert':sc.location);
 const seated=!!(look?.seated??sc.seated);
 return {backdrop,seated,pose:{action,musicMode,talking,seated,at:poseAt(action)},frame:backdrop==='concert'?'crowd':undefined,crowd:look?.crowd};
}
/** The place's own picture for the top of its screen: you in its main room, a hand on your hip. */
// The label's header is its lobby (the record wall), not the A&R's office.
const HERO:Record<string,Backdrop>={label:'label-lobby'};
export function placeShot(place:string,home:string,city?:string):Shotlist{
 const sc=sceneFor(place,undefined,home,undefined,city);
 return dressed({backdrop:HERO[place]||sc.location,seated:false,pose:{action:38,at:poseAt(38)}},city);
}

/** A painted room with your character posed in it. The room shows at once; you fade in when your picture is ready. */
export const Snap=memo(function Snap({shot,frame='full',frameX,blur}:{shot:Shotlist;frame?:Shot;frameX?:number;blur?:number}){
 const appearance=usePlayerAppearance()||(defaultAppearance as any);
 const key=JSON.stringify(shot.pose);
 const [uri,setUri]=useState<string|null>(()=>cachedPose(appearance,shot.pose));
 useEffect(()=>{
  let live=true;const ready=cachedPose(appearance,shot.pose);
  setUri(ready);
  if(!ready)requestPose(appearance,shot.pose).then(u=>{if(live)setUri(u);}).catch(()=>{});
  return()=>{live=false;};
 },[appearance,key]);
 const action=useMemo(()=>({id:shot.pose.action,sequence:0}),[shot.pose.action]);
 return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
  <Stage backdrop={shot.backdrop} appearance={appearance} action={action} shot={frame} seated={shot.seated} frameX={frameX??shot.frameX??.5} blur={blur} paused still={uri} spot={shot.spot} hide={shot.hide} front={shot.front} props={shot.props} seed={shot.seed} swap={shot.swap} crowd={shot.crowd}/>
 </View>;
});
