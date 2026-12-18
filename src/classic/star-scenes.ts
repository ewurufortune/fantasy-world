import type {LocationId} from '../location-assets';
import {baseOf,roomOf} from '../../strategy/classic-cities.js';
import {homeRoomOf} from '../../strategy/classic-vice.js';
import {activityFor} from './stream-activities.mjs';

// Which close-up scene an action at a place on the city map plays in, and what the player does there.
// `kit` is the action's kind from Essential Popstar 2.5 (sing, record, pose, party, deal ...).
// `combo`: Streamer Life actions with an activity (stream-activities.mjs) cycle these moves while the scene's lines show.
export type StarScene={location:LocationId;concert?:boolean;seated:boolean;action:number;musicMode:number;talking:boolean;audience?:boolean;combo?:number[];water?:boolean};

// Fantasy World: the Realms' shared places play in their own rooms (scripts/blender-fantasy-world/rooms.py), so practising
// jousting at the Tourney Grounds is on the lists, not on a red carpet. Any other room asked for below is swapped for its
// medieval match when it's drawn (src/realm-rooms.mjs).
const PLACE_SCENE:Record<string,LocationId>={label:'office',arena:'backstage',studio:'recording',club:'sl-club',events:'sl-arsht',backlot:'musicvideo',yacht:'sl-yacht',jet:'jet-cabin',police:'sl-police',court:'sl-court',home:'gl-setup'};
// Actions and offers that happen in another room at the same place, keyed by place and move or opportunity id.
const ACTION_SCENE:Record<string,LocationId>={
 'police:police.cell-song':'police-cell',
 'court:court.steps':'courthouse-steps','court:court.outfit':'courthouse-steps',
 // The Linden's other rooms: its own room is Dr. Hale's.
 'wellness:wellness.trainer':'landmark-wellness-courtyard','wellness:wellness.chef':'landmark-wellness-courtyard',
 'wellness:wellness.vocal-rest':'landmark-wellness-suite','wellness:wellness.sleep':'landmark-wellness-suite','wellness:wellness.rehab':'landmark-wellness-suite',
 // The Flamingo Room casino: the high-roller table is upstairs in the card room.
 'casino:casino.high-roller':'casino-cardroom',
 // Vice City: Benny's after-hours work (stripping a car, making a hot car disappear) happens in the back-alley garage.
 'bodyshop:bodyshop.strip':'vc-garage','bodyshop:vc-hot-car':'vc-garage',
 // London's Hyde Park room is Winter Wonderland, with no water in it: a swim in the Serpentine plays on Primrose Hill's
 // parkland instead, with the swimming scene's water drawn in front (src/SceneWater.tsx).
 'ld-hydepark:ld-hydepark.serpentine':'sl-london-primrose' as LocationId,'ld-hydepark:ld-hydepark.offcam-serpentine':'sl-london-primrose' as LocationId,
 'yacht:yacht.toast':'yacht-salon','yacht:yacht.acoustic':'yacht-salon','yacht:yacht.pitch':'yacht-salon','yacht:private-gathering':'yacht-salon',
};
const KIT:Record<string,{action:number;musicMode?:number;talking?:boolean}>={
 pose:{action:19},party:{action:32},sing:{action:1,musicMode:1,talking:true},record:{action:5,talking:true},session:{action:5,talking:true},
 post:{action:24},dance:{action:31},deal:{action:2,talking:true},busk:{action:1,musicMode:7,talking:true},dj:{action:1,musicMode:4},mix:{action:1,musicMode:4},
 entrance:{action:14},interview:{action:5,talking:true},acting:{action:13},flirt:{action:19},present:{action:26,talking:true},hype:{action:16},
 posters:{action:25},stormoff:{action:11,talking:true},podcast:{action:5,talking:true},extra:{action:1},talkshow:{action:5,talking:true},hosting:{action:14,talking:true},sitdown:{action:4,talking:true},
 therapy:{action:4,talking:true},rest:{action:22},train:{action:30},chef:{action:25},sleep:{action:2},checkin:{action:25},
 openmic:{action:1,musicMode:7,talking:true},demos:{action:26,talking:true},acoustic:{action:1,musicMode:7,talking:true},
};
// Sitting down for these: on Dr. Hale's sofa, and on the Lantern's stool for the Sunday acoustic night.
const SEATED_MOVES=new Set(['wellness.therapy','lantern.acoustic']);
/** `city` is the city you're in: a streamer city with its own home room plays home there. */
export function sceneFor(at:string,kit:string|undefined,home:string,id?:string,city?:string):StarScene{
 const activity=activityFor(id);
 const k=activity?{action:activity.still??activity.combo[0],musicMode:activity.musicMode,talking:activity.talking}:KIT[kit||'']||{action:4,talking:true};
 // A city's own place plays in the scenes of the place it's like, or its own room.
 const place=baseOf(at),room=roomOf(at) as LocationId|null;
 let location:LocationId=PLACE_SCENE[place]||'street';
 const ownHome=place==='home'&&city?homeRoomOf(city) as LocationId|null:null;
 if(ownHome)location=ownHome;
 if(place==='backlot'&&['talkshow','sitdown','interview','hosting'].includes(kit||''))location='talkshow';
 if(place==='backlot'&&kit==='podcast')location='podcast';
 if(place==='events'&&['present','hype','hosting'].includes(kit||''))location='awards';
 // The club: parties, deals and talking happen up in the VIP booth; dancing, DJing and the mic on the main floor.
 if(id&&ACTION_SCENE[`${place}:${id}`])location=ACTION_SCENE[`${place}:${id}`];
 if(room)location=room;
 // A place with rooms of its own can still send an action to one of its other rooms.
 if(room&&id&&ACTION_SCENE[`${at}:${id}`])location=ACTION_SCENE[`${at}:${id}`];
 const concert=!room&&place==='arena'&&(kit==='sing'||kit==='dance');
 const seated=!!id&&SEATED_MOVES.has(id);
 const musicMode=seated?0:k.musicMode??0;
 const combo=activity&&!seated&&!concert?activity.combo:undefined;
 return {location,concert,seated,action:seated&&k.action>=29?5:k.action,musicMode,talking:!!k.talking,...(combo?{combo}:{}),...(combo&&activity?.water?{water:true}:{}),audience:(location==='sl-club'||location==='club'||location==='velour-floor'||location==='landmark-lantern')&&(kit==='sing'||kit==='dj'||kit==='mix'||kit==='hype'||kit==='openmic'||kit==='busk')};
}
