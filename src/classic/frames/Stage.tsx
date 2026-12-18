import {Fragment,useMemo,useRef,useState} from 'react';
import {Animated,Image,View} from 'react-native';
import Character from '../../Character';
import {locationAssets,type LocationId} from '../../location-assets';
import {locationLayouts} from '../../location-layouts';
import {LocationSigns} from '../../location-signs';
import {EventWalls} from './event-walls';
import {realmBackdrop} from '../../realm-rooms';
import {concertAssets,concertSources,type ConcertNode} from '../../concert-assets';
import {StageSet,Crowd} from '../../ConcertExtras';
import {stageSets} from '../../concert-extra-assets';
import {leadPlacement} from '../../stage-dancers.mjs';
import type {ActionRequest,Appearance} from '../../character-types';
import {personLayer} from '../places/props';
import {SceneFX} from '../../scene-fx/SceneFX';
import {moodFor} from '../../scene-fx/moods.mjs';
import {isNight} from '../cities/preload';

// The picture inside a frame: your character in one of three worlds, seen through a camera that can be zoomed in.
// - a painted room (1920 × 1080), standing at the middle of the floor or sitting in the room's guest seat;
// - the concert stage (1920 × 1200), with the crowd's heads in front, for a fan's phone video;
// - nothing (null): a see-through picture the frame paints its own backdrop behind (a magazine sweep, a height chart).
// The Character view is 792 × 1238 with the figure's feet at 69% and the top of the head at 26% of its height
// (measured at rest), standing about 3% right of the middle.
const BOX_W=792,BOX_H=1238,FEET=.69,HEAD=.26,LEAN=.03;
// A 1.75 m person at the front of the floor (4.52 m from the rooms' 32 mm camera: 1707 px per metre at 1 m), the same
// scale as the background people (places/props.ts) and the room scenes' seats (location-layouts.ts).
const FIGURE=661,FEET_Y=1010,CENTER_X=960;
// The painted rooms are furnished right up to the front of the floor, so standing there makes you tower over the
// chairs and sofas. When a picture doesn't say where you stand, stand here instead: further back (a smaller figure,
// the same perspective) and clear of the furniture. Spots were checked against each room's props.
const back=(x:number,feet=908):Spot=>({x,feet,scale:+((feet-500)/510).toFixed(3)});
const ROOM_STAND:Partial<Record<LocationId,Spot&{hide?:string[];front?:string[]}>>={
 office:{...back(960),hide:['Visitor chair 1','Visitor chair 2']},
 // In the vocal booth, seen through its window.
 recording:{x:495,feet:784,scale:.805,hide:['Booth microphone'],front:['Booth partition — transparent square opening']},
 bedroom:back(960),cafe:back(1600),club:back(1240,930),rehearsal:back(1400),street:back(1620),tourbus:back(280,900),
 hotel:back(1000,880),musicvideo:back(960),rooftop:back(1080),talkshow:back(1080,870),podcast:back(1640,900),
 livingroom:back(1580,1040),redcarpet:back(960),awards:back(960),backstage:back(960),
};
// Where two of you stand when it isn't where one of you would: two don't fit in the vocal booth, so a session with
// someone is in the control room, in front of the desk.
const PAIR_STAND:Partial<Record<LocationId,Spot&{hide?:string[];front?:string[]}>>={recording:back(1390,1000)};
// Rooms ship alternative layers (other furniture tiers, other label logos): use one of each.
// The label's sign is GOLDROOM, which sits inside its mounting panel.
const SKIP=/Average|Rundown|Independent|Corporate|NIGHTWAVE|White sponsor/;
// Someone beside you stands this far to your right (in widths of the character's box), and the picture leaves this
// much across for the two of you (the gap, one figure's share of its box with arms out, and a margin).
const PAIR_GAP=.37,PAIR_W=.84;
// Where the painted rooms' floors meet the horizon: a figure's scale grows from 0 there (see back()).
const HORIZON=500;
const CONCERT_COLORS=['#3ccdfa','#f340ac','#ffb53d','#925aff','#44ed97'];

/** A still picture of the character that fades in once it has loaded. */
function FadeIn({uri}:{uri:string}){
 const a=useRef(new Animated.Value(0)).current;
 return <Animated.Image source={{uri}} resizeMode="stretch" onLoad={()=>Animated.timing(a,{toValue:1,duration:280,useNativeDriver:true}).start()} style={{flex:1,opacity:a}}/>;
}
export type Backdrop=LocationId|'concert'|null;
/** Where you stand in a room (world pixels): your feet's centre, how far back (feet line) and how big. */
export type Spot={x?:number;feet?:number;scale?:number;flip?:boolean};
/** A layer added to a room for one picture: a prop PNG, or another room's furniture, in world pixels. */
export type Prop={name:string;source:any;x:number;y:number;width:number;height:number;
 /** Drawn over you (a desk you stand behind) instead of behind you. */
 front?:boolean;
 /** Drawn behind the room's furniture, just over its wall and floor (people at the back of the room). */
 under?:boolean;flip?:boolean};
/** Someone in the background, placed by what the camera sees rather than by world pixels, so they land in the picture
 * whatever its shape: a silhouette (stand-0..4, clap-0/1, film-0/1, cheer-0/1) or a Vice City NPC in colour
 * ('npc:<id>:hip|hips'), `across` the picture from -1 (its left edge) to 1 (its right edge), d metres from the camera
 * (5.5 to 9 reads as behind you), and turned the other way. */
export type Extra=[who:string,across:number,d:number,flip?:boolean];
/** What part of the figure fills the frame, from the top of the head down. */
export type Shot='chest'|'waist'|'knees'|'full'|'crowd';
type Box={left:number;top:number;width:number;height:number};
function span(shot:Shot,head:number,feet:number,worldH:number){
 const F=feet-head;
 switch(shot){
  case 'chest':return {top:head-F*.32,bottom:head+F*.42};
  case 'waist':return {top:head-F*.32,bottom:feet-F*.36};
  case 'knees':return {top:head-F*.3,bottom:feet-F*.18};
  case 'full':return {top:head-F*.3,bottom:feet+F*.06};
  // From a few rows back: the stage above, the crowd's heads along the bottom.
  case 'crowd':return {top:head-F*.5,bottom:Math.min(worldH,feet+F*1.1)};
 }
}
const seeded=(text:string)=>{let v=0;for(const ch of text)v=(v*31+ch.charCodeAt(0))%9973;return v;};

export function Stage({fx,backdrop:backdropIn,appearance,action,shot,paused,seated,blur,frameX=.5,seed='',onReady,still,spot:spotIn,hide:hideIn,front:frontIn,props:propsIn,swap,partner,crowd}:{
 /** Light the room the way it would be (src/scene-fx): grading, lights and particles over the picture. */
 fx?:boolean;backdrop:Backdrop;appearance:Appearance;action:ActionRequest;shot:Shot;paused?:boolean;
 /** People in the background of the picture (see Extra). */
 crowd?:Extra[];
 /** Someone with you (a still picture of them, null while it's being taken): they stand on your right, turned to
  * face you, and the camera pulls back to fit you both. Not for a seated picture. */
 partner?:{uri:string|null};
 /** Stand somewhere other than the middle of the floor. */
 spot?:Spot;
 /** Room layers to leave out (the chairs, when you're standing where they are). */
 hide?:string[];
 /** Room layers drawn over you rather than behind (the desk you stand behind). */
 front?:string[];
 /** Extra layers for this picture. */
 props?:Prop[];
 /** Room layers replaced by name with another PNG of the same box (a city's own view out of the window). */
 swap?:Record<string,any>;
 /** A picture of the character (a cached pose) drawn in place of the live one; null while it's still being taken. */
 still?:string|null;
 /** Sit in the room's guest seat (talk show couch, podcast desk) instead of standing in the middle. */
 seated?:boolean;
 /** Soften the room behind you (a long lens, a confessional). */
 blur?:number;
 /** Where across the picture the figure stands, 0 to 1. */
 frameX?:number;seed?:string;onReady?:()=>void}){
 const [size,setSize]=useState({w:0,h:0});
 // Fantasy World: the picture is taken in the asked-for room's medieval match, and a concert is The Chameleon's stage.
 const backdrop=realmBackdrop(backdropIn);
 const concert=backdrop==='concert';
 const seat=seated&&backdrop&&!concert?locationLayouts[backdrop]?.seats.find(s=>s.cast==='maya'&&s.seated):undefined;
 // A room with no guest seat (the vocal booth) has you standing in it instead.
 const stand=!spotIn&&!seat&&backdrop&&!concert?(partner&&PAIR_STAND[backdrop])||ROOM_STAND[backdrop]:undefined;
 const spot=spotIn??stand,hide=stand?.hide?[...stand.hide,...(hideIn||[])]:hideIn,front=stand?.front?[...stand.front,...(frontIn||[])]:frontIn;
 const worldW=1920,worldH=concert?1200:1080;
 const standAt=(scale:number,feetY:number):Box=>{const h=FIGURE*scale/(FEET-HEAD),w=h*BOX_W/BOX_H;return {left:(spot?.x??CENTER_X)-w*(.5+LEAN),top:feetY-h*FEET,width:w,height:h};};
 let box:Box=concert?(()=>{const l=leadPlacement(940);return {left:l.left,top:l.top,width:l.width,height:l.height};})()
  :seat?{left:seat.x,top:seat.y,width:BOX_W*seat.size,height:BOX_H*seat.size}
  :standAt(spot?.scale??1,spot?.feet??FEET_Y);
 // With someone beside you, they stand on your right, turned to face you, and you step left (the character faces right): about a shoulder's
 // width apart. In a narrow picture (a 9:16 story) the camera can't pull back far enough to fit you both before the
 // room runs out, so you both step further back into the room instead (smaller, with the same perspective: the
 // rooms' floors shrink to nothing at y 500), or on a stage, a little smaller where you stand.
 const pair=!!partner&&!seat,least=size.h?Math.max(size.w/worldW,size.h/worldH):0;
 if(pair&&least){
  const room=size.w/least,want=box.width*PAIR_W;
  if(want>room){
   const k=room/want,feetY=box.top+box.height*FEET;
   if(concert){const w=box.width*k,h=box.height*k;box={left:box.left+(box.width-w)/2,top:feetY-h*FEET,width:w,height:h};}
   else box=standAt((spot?.scale??1)*k,HORIZON+(feetY-HORIZON)*k);
  }
 }
 const gap=pair?box.width*PAIR_GAP:0;
 const you:Box=pair?{...box,left:box.left-gap/2}:box,them:Box|null=pair?{...box,left:box.left+gap/2}:null;
 const flip=seat?!!seat.flip:!!spot?.flip;
 const head=box.top+box.height*HEAD,feet=box.top+box.height*(seat?.62:FEET),cx=box.left+box.width*(flip?.5-LEAN:.5+LEAN);
 const sp=span(shot,head,feet,worldH),fit=size.h?size.h/(sp.bottom-sp.top):0;
 // Pull back until both of you fit across the picture, but never past the edges of the world.
 const s=size.h?Math.max(pair?Math.min(fit,size.w/(box.width*PAIR_W)):fit,least):0;
 // Keep the figure where the frame wants it, but never show past the world's edges.
 const ox=Math.min(0,Math.max(size.w-worldW*s,size.w*frameX-cx*s)),oy=Math.min(0,Math.max(size.h-worldH*s,pair?size.h/2-(sp.top+sp.bottom)/2*s:-sp.top*s));
 // The background people, placed across the part of the room the camera shows.
 const viewL=s?-ox/s:0,viewW=s?size.w/s:0;
 // They stand in front of the room's furniture (it's behind them at the depths they're placed) and behind you.
 const props=crowd?.length&&s&&!concert?[...crowd.map(([who,across,d,flipped],i)=>({...personLayer(who,viewL+viewW*(1+across)/2,d,flipped,i),under:false})),...(propsIn||[])]:propsIn;
 const look=useMemo(()=>{const v=seeded(seed||String(backdrop));return {set:v%stageSets.length,platform:v%3,side:(v>>2)%6,center:(v>>4)%7,rig:(v>>3)%3,color:CONCERT_COLORS[v%CONCERT_COLORS.length],screen:CONCERT_COLORS[(v+2)%CONCERT_COLORS.length]};},[seed,backdrop]);
 const figure=<View key="@figure" style={{position:'absolute',left:you.left*s,top:you.top*s,width:you.width*s,height:you.height*s,transform:[{scaleX:flip?-1:1}]}}>
  {still!==undefined?(still?<FadeIn uri={still}/>:null)
  :<Character appearance={appearance} action={action} paused={paused} posture={seat?'seated':'standing'} renderKey={'frame-'+backdrop+(seat?'-seated':'')} onLoadState={state=>{if(state!=='loading')onReady?.();}} style={{flex:1}}/>}
 </View>;
 const people=them?[<View key="@partner" style={{position:'absolute',left:them.left*s,top:them.top*s,width:them.width*s,height:them.height*s,transform:[{scaleX:flip?1:-1}]}}>
  {partner?.uri?<FadeIn uri={partner.uri}/>:null}
 </View>,figure]:[figure];
 function room(id:LocationId){
  const assets=(locationAssets[id]||locationAssets.street).filter(a=>!SKIP.test(a.name)&&!hide?.includes(a.name)).map(a=>swap?.[a.name]?{...a,source:swap[a.name]}:a);
  // The club's, police station's and courthouse's signs carry the city's own name (location-signs), and the event
  // rooms' walls carry the show that's on (event-walls).
  const img=(a:typeof assets[number])=><Fragment key={a.name}><Image source={a.source} blurRadius={blur} resizeMode="stretch" style={{position:'absolute',left:a.x*s,top:a.y*s,width:a.width*s,height:a.height*s}}/>
   <LocationSigns location={id} layer={a.name} rect={{left:a.x*s,top:a.y*s,width:a.width*s,height:a.height*s}} native={a} blur={blur}/>
   <EventWalls location={id} layer={a.name} rect={{left:a.x*s,top:a.y*s,width:a.width*s,height:a.height*s}} native={a} blur={blur}/></Fragment>;
  const prop=(a:Prop)=><Image key={'prop-'+a.name} source={a.source} blurRadius={blur} resizeMode="stretch" style={{position:'absolute',left:a.x*s,top:a.y*s,width:a.width*s,height:a.height*s,transform:a.flip?[{scaleX:-1}]:undefined}}/>;
  const under=(props||[]).filter(p=>p.under).map(prop),back=(props||[]).filter(p=>!p.front&&!p.under).map(prop),over=(props||[]).filter(p=>p.front).map(prop);
  // Wall and floor first, then people at the back of the room, then the furniture.
  const shell=(a:typeof assets[number])=>/\b(wall|floor)\b/i.test(a.name);
  const withUnder=(list:typeof assets)=>[...list.filter(shell).map(img),...under,...list.filter(a=>!shell(a)).map(img)];
  if(!seat){
   const behind=assets.slice().reverse().filter(a=>!front?.includes(a.name)),ahead=assets.slice().reverse().filter(a=>front?.includes(a.name));
   return [...withUnder(behind),...back,...people,...ahead.map(img),...over];
  }
  // Seated: the room's own draw order puts the chair under you and the desk in front.
  const order=locationLayouts[id].order,named=new Set(order);
  return [...withUnder(assets.slice().reverse().filter(a=>!named.has(a.name))),...back,...order.flatMap(n=>n==='@maya'?[figure]:n.startsWith('@')?[]:assets.filter(a=>a.name===n).map(img)),...over];
 }
 function paint(n:ConcertNode,path:string):React.ReactNode{
  if(n.items)return n.items.map((c,i)=>paint(c,path+'-'+i));
  const tintColor=n.tint==='screen'?look.screen:n.tint==='trim'?look.color:n.tint==='light'?CONCERT_COLORS[(n.lamp??0)%CONCERT_COLORS.length]:undefined;
  return <Image key={path} source={concertSources[n.asset!]} resizeMode="stretch" style={{position:'absolute',left:n.x!*s,top:n.y!*s,width:n.width!*s,height:n.height!*s,tintColor}}/>;
 }
 return <View style={{flex:1,overflow:'hidden',backgroundColor:backdrop?'#120c1c':'transparent'}} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize({w:width,h:height});}}>
  {s?<View pointerEvents="none" style={{position:'absolute',left:ox,top:oy,width:worldW*s,height:worldH*s,backgroundColor:concert?'#000':undefined}}>
   {concert?<>
    {paint(concertAssets.platforms[look.platform],'p')}{paint(concertAssets.sides[look.side],'s')}{paint(concertAssets.centers[look.center],'c')}
    <StageSet index={look.set} scale={s} color={look.color}/>
    {people}
    {paint(concertAssets.rigs[look.rig],'r')}
    <Crowd scale={s} moving={!paused} phones flashes/>
   </>:backdrop?room(backdrop):people}
  </View>:null}
  {fx&&backdrop&&!concert&&!paused?<SceneFX mood={moodFor(backdrop,null,isNight())} energy={.35} seed={seeded(seed||backdrop)}/>:null}
 </View>;
}
