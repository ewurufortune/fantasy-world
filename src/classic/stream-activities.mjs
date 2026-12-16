// Fantasy World: what the player is visibly doing during each deed, instead of standing in the listening idle.
// Each activity is a short loop of existing character moves (src/character.mjs `actions`) that the action's scene cycles
// through while its lines are on screen (StarSceneView in src/classic/CityScreens.tsx), plus the move its picture on the
// place screen freezes on (`still`, default the first move). Fantasy World: the lists hold the Realms' deeds (the unique
// places' `<place>.<deed>` and the shared places' `vc.<place>.<deed>`); activities with an empty list are kept for later. `rive` names a Rive animation still to be made for a
// stand-in combo (docs/rive-scene-animations.md); the scene moves 55 to 63 already replaced theirs. Actions not listed here keep their kit's pose (src/classic/star-scenes.ts KIT).

import {OFFCAM_ACTIVITY} from '../../strategy/stream-offcam.js';

/** @typedef {{combo:number[];still?:number;musicMode?:number;talking?:boolean;water?:boolean;rive?:string;moves:string[]}} Activity */
// `water`: the player is in the water for the whole scene (LocationScene draws it in front of them, src/SceneWater.tsx).

// Character move numbers, by name, so the combos read.
const IDLE=1,NOD=2,SHRUG=4,POINT=6,POINT_AT=7,FIDGET=9,LAUGH=10,WIPE_TEARS=13,WAVE=14,APPLAUSE=16,FACEPALM=17,
 SHY=18,POSE=19,PLEAD=21,LOOK_AROUND=23,PHONE=24,HOLD=25,SHOW=26,WALK=29,RUN=30,GROOVE=31,STEP_TOUCH=32,BODY_ROLL=33,
 OVERHEAD_WAVE=34,SHUFFLE=35,HAND_ON_HIP=38,ARMS_FOLDED=40,THINK=41,ARMS_OUT=42,LOOK_AT_ME=43,PRAISE_ME=44,BOW=45,
 // No phones in the Realms: PHONE, SELFIE, VLOG and GAME are kept by number only and no activity plays them.
 SELFIE=46,TOAST=47,FASHION=48,JAB=49,OVERHAND=50,TAKE_BODY_HIT=52,
 // Scene moves made for these activities (scripts/rive-moves/scene.mjs).
 EAT=55,VLOG=56,KICK=57,CHEER=58,SCREAM=59,GAME=60,BALANCE=61,SWIM=62,PAINT=63;

/** @type {Record<string,Activity>} */
export const ACTIVITIES={
 boxing:{combo:[JAB,OVERHAND,JAB,TAKE_BODY_HIT,OVERHAND],rive:'Train — bag work',moves:[
  'winterfell.yard','kaermorhen.spar','novigrad.fistfight','novigrad.notice-board','bree.notice-board','castleblack.range','castleblack.mess-hall','kingslanding.street-of-steel','vc.events.melee']},
 dancing:{combo:[GROOVE,BODY_ROLL,SHUFFLE],moves:[
  'hobbiton.green-dragon','hobbiton.party-with','vc.club.dance','vc.club.dance-with','vc.cairparavel.faun-dance']},
 clubbing:{combo:[STEP_TOUCH,TOAST,OVERHEAD_WAVE],moves:[]},
 vlogWalk:{combo:[WALK,POINT_AT,WALK,WAVE],still:POINT_AT,talking:true,moves:[]},
 tour:{combo:[LOOK_AROUND,POINT_AT,THINK,POINT_AT],still:POINT_AT,talking:true,moves:[]},
 running:{combo:[RUN],moves:[
  'minastirith.climb','kaermorhen.gauntlet']},
 hiking:{combo:[WALK,POINT_AT,WALK],still:WALK,moves:[
  'mountdoom.ash-road','lanternwaste.stone-table','novigrad.square-with']},
 haul:{combo:[HOLD,SHOW,NOD,SHOW],still:SHOW,talking:true,moves:[
  'vc.home.gifts','hogsmeade.wheezes','hogsmeade.wand','rivendell.reforge']},
 outfit:{combo:[HOLD,FASHION,HAND_ON_HIP],still:FASHION,moves:[]},
 // No talking over the food: the bite and chew is the mouth's job.
 eating:{combo:[EAT,NOD,EAT,LAUGH],still:EAT,moves:[
  'vc.hobbiton.feast','vc.home.cook','hogwarts.great-hall','kingslanding.flea-bottom']},
 spicy:{combo:[EAT,FIDGET,EAT,FACEPALM],still:EAT,moves:[]},
 toast:{combo:[TOAST,LAUGH,TOAST],talking:true,moves:[
  'winterfell.feast-with','bree.taproom','hogsmeade.broomsticks','kaermorhen.winter-with','vc.home.tales-with','vc.club.cabaret','vc.club.balcony','vc.events.host-feast','vc.events.victory-feast','vc.yacht.sail-out']},
 fan:{combo:[CHEER,APPLAUSE,CHEER,PRAISE_ME],still:CHEER,moves:[
  'vc.hogwarts.final-stands','vc.club.wolven-storm']},
 ballSport:{combo:[RUN,KICK,PRAISE_ME,KICK],still:KICK,moves:[
  'lanternwaste.snowball']},
 gaming:{combo:[THINK,FIDGET,THINK,PRAISE_ME],still:THINK,talking:true,moves:[]},
 thrill:{combo:[SCREAM,LOOK_AROUND,SCREAM,PRAISE_ME],still:SCREAM,moves:[
  'hogwarts.broom','castleblack.ride-cage','vc.yacht.dolphins','vc.hobbiton.fireworks','vc.hogwarts.pitch-invasion','vc.minastirith.light-beacon']},
 spooky:{combo:[LOOK_AROUND,FIDGET,LOOK_AROUND,SHY],still:LOOK_AROUND,moves:[
  'hogsmeade.shack-with','mountdoom.sammath-naur']},
 balance:{combo:[BALANCE,PRAISE_ME,BALANCE,SHY],still:BALANCE,moves:[
  'cairparavel.sail','rivendell.lessons','cairparavel.archery']},
 swimming:{combo:[SWIM,LAUGH,SWIM],still:SWIM,water:true,moves:[]},
 stage:{combo:[WAVE,POINT,LAUGH,BOW],still:BOW,musicMode:1,talking:true,moves:[
  'vc.club.stage']},
 karaoke:{combo:[IDLE],musicMode:1,talking:true,moves:[
  'rivendell.hall-of-fire','vc.club.duet']},
 busking:{combo:[IDLE],musicMode:7,talking:true,moves:[]},
 drumming:{combo:[IDLE],musicMode:5,moves:[]},
 djing:{combo:[IDLE],musicMode:4,moves:[]},
 meetup:{combo:[WAVE,LOOK_AT_ME,OVERHEAD_WAVE,PRAISE_ME],still:LOOK_AT_ME,moves:[
  'lanternwaste.lamp-post','vc.home.vigil','vc.home.window','vc.events.procession']},
 moveIn:{combo:[ARMS_OUT,LOOK_AT_ME,PRAISE_ME],moves:[
  'kingslanding.throne-room','vc.cairparavel.knighted','vc.rivendell.volunteer','vc.events.crown-of-beauty','minastirith.pelennor','vc.minastirith.ride-west']},
 photoshoot:{combo:[FASHION,LOOK_AT_ME,POSE],still:FASHION,moves:[
  'hobbiton.pumpkin']},
 crafting:{combo:[PAINT,THINK,PAINT,SHOW],still:PAINT,moves:[
  'vc.home.sharpen']},
 animals:{combo:[HOLD,LAUGH,SHOW],still:HOLD,moves:[
  'hogwarts.hagrid','winterfell.direwolf']},
 koala:{combo:[HOLD,WIPE_TEARS,HOLD],still:HOLD,moves:[]},
 planeSpot:{combo:[POINT_AT,LOOK_AROUND,POINT_AT],still:POINT_AT,moves:[]},
 sunset:{combo:[LOOK_AROUND,ARMS_FOLDED],still:ARMS_FOLDED,moves:[]},
 subathon:{combo:[PRAISE_ME,OVERHEAD_WAVE,APPLAUSE],still:PRAISE_ME,moves:[]},
 puzzle:{combo:[THINK,SHRUG,PRAISE_ME],still:THINK,talking:true,moves:[
  'vc.club.gwent','vc.home.maps']},
 hustle:{combo:[WAVE,POINT,OVERHEAD_WAVE],still:POINT,talking:true,moves:[]},
 powerCut:{combo:[FACEPALM,FIDGET,SHRUG],still:FACEPALM,talking:true,moves:[]},
 lifting:{combo:[PRAISE_ME,HAND_ON_HIP,PRAISE_ME],still:PRAISE_ME,rive:'Lift weights',moves:[]},
 // Fantasy World's own: standing a watch, swapping tales, holding a hall's attention and riding at the lists.
 watch:{combo:[ARMS_FOLDED,LOOK_AROUND,NOD,ARMS_FOLDED],still:ARMS_FOLDED,moves:[
  'minastirith.guard','rivendell.falls-with','kingslanding.sept-with','vc.court.petition']},
 tales:{combo:[LAUGH,NOD,POINT,LAUGH],still:LAUGH,talking:true,moves:[
  'novigrad.harbour','hobbiton.bag-end','minastirith.houses-of-healing','bree.ranger','vc.police.explain','vc.police.bail']},
 speech:{combo:[WAVE,POINT,LAUGH,BOW],still:POINT,talking:true,moves:[
  'winterfell.great-hall','hogwarts.guest-lecture','cairparavel.court','vc.court.steps','vc.rivendell.council-seat','vc.hogwarts.commentary']},
 joust:{combo:[POINT,TAKE_BODY_HIT,PRAISE_ME],still:POINT,moves:[
  'vc.events.tilt','vc.events.charity-joust','vc.events.joust-final']},
};

// Off camera (strategy/stream-offcam.js): the same kind of loops, with the phone put away. No selfies, no vlogging.
/** @type {Record<string,Activity>} */
export const OFFCAM={
 quietWalk:{combo:[WALK,LOOK_AROUND,WALK,ARMS_FOLDED],still:WALK,moves:[]},
 unwind:{combo:[ARMS_FOLDED,NOD,THINK,ARMS_FOLDED],still:ARMS_FOLDED,moves:[]},
 catchUp:{combo:[LAUGH,NOD,SHRUG,LAUGH],still:LAUGH,talking:true,moves:[]},
 plan:{combo:[THINK,POINT,NOD,THINK],still:THINK,moves:[]},
 editing:{combo:[THINK,FIDGET,NOD,THINK],still:THINK,moves:[]},
 quietEat:{combo:[EAT,NOD,EAT,THINK],still:EAT,moves:[]},
 callHome:{combo:[HOLD,LAUGH,NOD,HOLD],still:HOLD,talking:true,moves:[]},
 stageQuiet:{combo:[THINK,POINT,BOW],still:POINT,talking:true,moves:[]},
};

/** @type {Record<string,Activity>} */
const BY_MOVE={};
/** @type {Record<string,string>} */
const NAME_BY_MOVE={};
for(const [name,a] of Object.entries(ACTIVITIES))for(const id of a.moves){BY_MOVE[id]??=a;NAME_BY_MOVE[id]??=name;}
for(const [id,name] of Object.entries(OFFCAM_ACTIVITY)){const a=OFFCAM[name]||ACTIVITIES[name];if(!a)throw new Error(`stream-activities: off-camera action ${id} plays ${name}, which isn't an activity`);BY_MOVE[id]??=a;NAME_BY_MOVE[id]??=name;}
/** The name of the activity an action plays (dancing, boxing ...), for its lighting and sounds (src/scene-fx). */
/** @param {string|null|undefined} id @returns {string|null} */
export function activityName(id){return id?NAME_BY_MOVE[id]??null:null;}
/** The activity an action's scene plays, if it has one. */
/** @param {string|null|undefined} id @returns {Activity|null} */
export function activityFor(id){return id?BY_MOVE[id]??null:null;}
