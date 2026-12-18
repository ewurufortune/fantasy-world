import type {LocationId} from '../../location-assets';
import type {Shot,Spot} from '../frames/Stage';
import type {Person,PropRef} from './props';
import {CITIES} from '../../../strategy/classic-cities.js';
import {VICE_MOVES} from '../../../strategy/classic-data/vice-city.js';
import {isVice} from '../../../strategy/classic-vice.js';
import {activityFor} from '../stream-activities.mjs';
// Every streamer city's own places: Miami's and the cities in strategy/stream-cities/.
const LUMEN_PLACES:any[]=CITIES.filter((c:any)=>isVice(c.id)).flatMap((c:any)=>c.unique||[]);

// The picture on every place action's tile, by move id: which room (or which corner of it), where you stand, what
// you're doing, how close the camera is, and any props. No two tiles at a place may share a picture
// (scripts/place-tiles.test.mjs checks): change the room, the spot, the pose or the framing.
//
// room   'concert' (the arena stage from the crowd), '@home' (wherever you live), or a LocationId: one of the painted/rendered rooms in location-assets.ts. A venue's extra rooms are named
//        <venue>-<spot> (label-lobby, club-bar, studio-live) and rendered by scripts/blender/place_rooms.py.
// pose   a character move (src/character.mjs actions; 38+ are the story poses) with what you hold
//        (musicMode: 1 handheld mic, 2 studio mic, 4 DJ decks, 7 guitar, 8 keys) and whether you're talking.
//        `at` is the second into the move the picture is taken (defaults to when the pose is struck).
// seated sit in the room's guest seat (location-layouts.ts) instead of standing.
// spot   where you stand: x = your centre in world pixels (0 to 1920, the middle is 960), feet = your feet's
//        line (1010 is the front of the floor; higher numbers are closer), scale = size (1 is normal), flip.
// frame  how much of you fills the tile: chest, waist, knees, full. frameX pans the camera (0 to 1).
// hide   room layers to leave out; front: room layers drawn over you (stand behind a desk).
// props  extra layers: ids from props.ts, or furniture borrowed from another room.
// people black silhouettes in the background: [stand-0..4 | clap-0/1 | film-0/1 | cheer-0/1, x px, depth m, flip],
//        or a Vice City NPC in colour: 'npc:<id>:hip|hips' (src/classic/vice/crew-faces.ts NPC_POSES).
//        Keep them behind you (depth 5.5-9) and off your outline; one to three, only where the room would have people.
export type TileShot={room:LocationId|'concert'|'@home';pose:{action:number;musicMode?:number;talking?:boolean;at?:number};seated?:boolean;
 spot?:Spot;frame?:Shot;frameX?:number;hide?:string[];front?:string[];props?:PropRef[];people?:Person[]};

/** A standing spot `d` metres from the camera (4.52 is the default front-of-floor spot), `x` px across. */
const at=(x:number,d=4.52,flip?:boolean):Spot=>({x,feet:Math.round(500+2304/d),scale:+(4.52/d).toFixed(3),...(flip?{flip}:{})});
const sing=(musicMode=1)=>({action:1,musicMode,talking:true});
/** Play the lute (src/character.mjs action 96). */
const LUTE=96;
const talk=(action=1)=>({action,talking:true});
const OFFICE_CHAIRS=['Visitor chair 1','Visitor chair 2'];

const T=(t:TileShot)=>t;
export const TILE_SHOTS:Record<string,TileShot>={
 // ---- Peach Records: the A&R's office, the lobby, the boardroom, the press room
 'label.pitch':T({room:'office',pose:talk(26),spot:at(1060),hide:OFFICE_CHAIRS,frame:'knees',people:[['stand-2',820,6.4]]}),
 'label.boss':T({room:'office',pose:{action:42,talking:true},spot:at(1480,6.1),hide:[...OFFICE_CHAIRS,'Executive chair'],front:['Executive desk — right'],frame:'full'}),
 'label.campaign':T({room:'label-boardroom',pose:talk(7),spot:at(420,4.9),frame:'full',people:[['stand-1',170,6.9],['stand-3',660,6.9,true]]}),
 'label.writing-camp':T({room:'label-boardroom',pose:{action:41,musicMode:7},spot:at(1500,4.9,true),frame:'knees'}),
 'label.vinyl':T({room:'label-lobby',pose:{action:25},spot:at(380,5.6),front:['Signing table'],frame:'full',people:[['stand-0',130,6.4],['film-0',590,6.8],['stand-4',260,7.2]]}),
 'label.superstar':T({room:'label-lobby',pose:{action:14},spot:at(820,4.6),frame:'full',people:[['film-1',570,6.5],['stand-2',1060,7,true]]}),
 'label.contract-drama':T({room:'label-lobby',pose:{action:24},spot:at(1490,4.8,true),frame:'waist'}),
 'label.media-training':T({room:'label-press',pose:talk(),spot:at(960,4.65),front:['Press podium','Press camera'],frame:'waist',people:[['film-0',710,5.9],['film-1',1200,5.9,true]]}),
 'label.radio-run':T({room:'office',pose:talk(4),spot:at(700),hide:OFFICE_CHAIRS,frame:'waist'}),
 'label.lyric-drops':T({room:'label-lobby',pose:{action:46},spot:at(1100,5),frame:'knees'}),

 // ---- Starlight Studios: the booth, the live room, the lounge
 'studio.one-take':T({room:'recording',pose:sing(2),spot:{x:600,feet:772,scale:.53},hide:['Booth microphone'],front:['Booth partition — transparent square opening'],frame:'waist'}),
 'studio.meltdown':T({room:'recording',pose:{action:17},spot:at(880),frame:'waist',people:[['stand-1',640,6]]}),
 'studio.write':T({room:'studio-live',pose:sing(8),spot:at(470,4.7),frame:'knees'}),
 'studio.freestyle':T({room:'studio-live',pose:{action:43,talking:true},spot:at(1430,5.1),front:['Live room mic'],frame:'waist'}),
 'studio.session-video':T({room:'studio-live',pose:sing(7),spot:at(1000,4.6),frame:'full'}),
 'studio.famous-friend':T({room:'studio-lounge',pose:{action:10},spot:at(1180,4.8,true),frame:'knees',people:[['stand-3',940,6.4]]}),
 'studio.listening-party':T({room:'studio-lounge',pose:{action:31},spot:at(520,4.6),frame:'full',people:[['clap-0',270,6.2],['cheer-0',760,6.6,true]]}),
 'studio.early-listen':T({room:'recording',pose:{action:31},spot:at(1200,4.8),frame:'full',people:[['clap-1',980,6.4]]}),

 // ---- Velour: the main floor, the VIP, the bar, the stage, the door
 'club.dance-celeb':T({room:'velour-floor',pose:{action:33},frame:'full'}),
 'club.dance-off':T({room:'velour-floor',pose:{action:35},spot:at(1350,4.52,true),frame:'full'}),
 'club.dj-single':T({room:'velour-floor',pose:{action:34},spot:at(700),frame:'knees'}),
 'club.dj-set':T({room:'velour-floor',pose:{action:1,musicMode:4},spot:at(1080),frame:'waist'}),
 'club.bottle-parade':T({room:'velour-vip',pose:{action:47},spot:at(780),frame:'knees',people:[['cheer-1',530,7],['clap-1',1020,7.5]]}),
 'club.release-party':T({room:'club-bar',pose:{action:42},spot:at(960,4.7),frame:'full',people:[['stand-0',710,6.8],['cheer-0',1200,6.8,true]]}),
 'club.surprise-set':T({room:'club',pose:sing(1),spot:{x:410,feet:830,scale:.647},hide:['Stage microphone'],frame:'waist'}),
 'club.outfit':T({room:'club-door',pose:{action:48},spot:at(1250,5.4),frame:'full',people:[['film-0',1000,6.9],['film-1',1490,6.9,true]]}),
 'club.test-drop':T({room:'club',pose:{action:32},spot:at(1300,5),frame:'full',people:[['cheer-0',1050,6.8]]}),

 // ---- The Grand Hall: the arrivals, the red carpet, the press room, the gala dinner, the ceremony, the after-party
 'events.carpet':T({room:'redcarpet',pose:{action:43},frame:'full'}),
 'events.step-repeat':T({room:'events-press',pose:{action:48},spot:at(960,5.4),frame:'full'}),
 'events.carpet-interview':T({room:'events-arrival',pose:{action:1,musicMode:1,talking:true},spot:at(1300,4.9,true),frame:'waist'}),
 'events.photo-celeb':T({room:'redcarpet',pose:{action:19},spot:at(1260),frame:'knees',people:[['film-0',1010,7],['film-1',1500,7.5,true]]}),
 'events.couture':T({room:'events-arrival',pose:{action:39},spot:at(1180,5.2),frame:'full'}),
 'events.speech':T({room:'awards',pose:talk(),spot:at(1435,5.9),front:['Awards lectern'],frame:'knees'}),
 'events.moving-speech':T({room:'awards',pose:{action:13},spot:at(1435,5.4),front:['Awards lectern'],frame:'full'}),
 'events.auction':T({room:'events-table',pose:{action:14},spot:at(1000,4.7),frame:'knees'}),
 'events.premiere-video':T({room:'events-afterparty',pose:{action:16},spot:at(560,5),frame:'full'}),
 'events.tribute':T({room:'awards',pose:sing(1),spot:at(700,5.2),frame:'knees'}),
 'events.fyc':T({room:'events-table',pose:{action:47},spot:at(1250,5,true),frame:'waist'}),
 'events.trailer':T({room:'events-afterparty',pose:{action:14},spot:at(1300,5),frame:'knees'}),

 // ---- Concert Arena: the stage from the crowd (each tile gets its own stage set), the crowd from the stage, the wings,
 //      the dressing room and the afternoon soundcheck
 'arena.surprise-guest':T({room:'arena-wing',pose:{action:6,talking:true},spot:at(1180,5.2,true),frame:'full'}),
 'arena.new-song':T({room:'arena-soundcheck',pose:sing(1),spot:at(960,4.8),frame:'full'}),
 'arena.big-note':T({room:'concert',pose:{action:42,talking:true},frame:'waist'}),
 'arena.routine':T({room:'concert',pose:{action:33},frame:'knees'}),
 'arena.acoustic':T({room:'concert',pose:sing(7),frame:'full'}),
 'arena.partner-onstage':T({room:'concert',pose:{action:10},frame:'waist'}),
 'arena.fan-onstage':T({room:'arena-crowd',pose:{action:42},spot:at(960,4.6),frame:'knees'}),
 'arena.stage-outfit':T({room:'arena-dressing',pose:{action:48},spot:at(1000,5),frame:'full'}),
 // Inside the event (classic-event.js): the stage, the crowd floor, the wings and the soundcheck desk, each its own shot.
 'arena.live-debut':T({room:'concert',pose:sing(1),frame:'crowd'}),
 'arena.hit':T({room:'concert',pose:{action:44,talking:true},frame:'knees'}),
 'arena.opener':T({room:'arena-wing',pose:{action:14},spot:at(700,4.8),frame:'knees'}),
 'arena.encore-guest':T({room:'concert',pose:{action:34},frame:'full'}),
 'arena.b-stage':T({room:'arena-crowd',pose:sing(8),spot:at(960,5),frame:'knees'}),
 'arena.dj-booth':T({room:'arena-soundcheck',pose:{action:1,musicMode:4},spot:at(300,5.2),frame:'waist'}),
 'arena.anthem':T({room:'arena-crowd',pose:{action:1,talking:true},spot:at(620,4.8),frame:'waist'}),
 'arena.halftime':T({room:'concert',pose:{action:31},frame:'full'}),
 'arena.timeout-dance':T({room:'arena-crowd',pose:{action:35},spot:at(1300,4.8,true),frame:'full'}),
 'arena.ring-walk':T({room:'arena-wing',pose:{action:29},spot:at(960,5),frame:'full'}),
 'arena.singalong':T({room:'concert',pose:{action:16},frame:'full'}),
 'arena.character-dance':T({room:'arena-soundcheck',pose:{action:32},spot:at(1250,4.9),frame:'full'}),

 // ---- The Backlot: every set on the lot, the sound stage, the photo studio, the trailers and craft services
 'backlot.screen-test':T({room:'backlot-soundstage',pose:{action:21},spot:at(760,4.7),frame:'waist'}),
 'backlot.photoshoot':T({room:'backlot-photo',pose:{action:48},spot:at(1330,5.6),frame:'full'}),
 'backlot.jingle':T({room:'musicvideo',pose:talk(26),spot:at(960),frame:'chest'}),
 'backlot.storm-off':T({room:'backlot-trailer',pose:{action:11,talking:true},spot:at(1150,4.6,true),frame:'full'}),
 'backlot.ad-lib':T({room:'backlot-soundstage',pose:{action:10},spot:at(1100,5.2,true),frame:'full',people:[['clap-0',820,6.8],['stand-2',600,7.2]]}),
 'backlot.director-fight':T({room:'backlot-soundstage',pose:talk(6),spot:at(310,5,true),frame:'waist'}),
 'backlot.stunt':T({room:'street',pose:{action:30},frame:'full'}),
 'backlot.crying-scene':T({room:'street',pose:{action:12},seated:true,frame:'full'}),
 'backlot.cameo':T({room:'cafe',pose:talk(6),spot:at(1250,5.2,true),frame:'knees'}),
 'backlot.chemistry-read':T({room:'cafe',pose:{action:22},seated:true,frame:'full'}),
 'backlot.flirt-costar':T({room:'backlot-craft',pose:{action:19},spot:at(1000,5.4),frame:'knees',people:[['stand-3',1300,6.6,true]]}),
 'backlot.vlog':T({room:'backlot-trailer',pose:{action:46},spot:at(760,5),frame:'waist'}),
 'backlot.acting-class':T({room:'rehearsal',pose:{action:13},spot:at(1100),frame:'full'}),
 'backlot.self-tape':T({room:'bedroom',pose:{action:21,talking:true},spot:at(1000),frame:'waist'}),
 'backlot.podcast':T({room:'podcast',pose:talk(),seated:true,frame:'full'}),
 'backlot.radio-hour':T({room:'podcast',pose:talk(2),seated:true,frame:'full'}),
 'backlot.talk-show':T({room:'talkshow',pose:talk(),seated:true,frame:'full'}),
 'backlot.sit-down':T({room:'talkshow',pose:talk(4),seated:true,frame:'full'}),
 'backlot.guest-host':T({room:'talkshow',pose:{action:14,talking:true},spot:at(1200),frame:'full'}),
 'backlot.tiktok-dance':T({room:'backlot-photo',pose:{action:33},spot:at(800,5),frame:'full'}),

 // ---- The yacht: the deck, the salon, the bow, the hot tub on the aft deck, the sun deck
 'yacht.sunset':T({room:'yacht-deck',pose:{action:38},spot:at(700),frame:'full'}),
 'yacht.swimwear':T({room:'yacht-bow',pose:{action:48},spot:at(980,5),frame:'full'}),
 'yacht.partner':T({room:'yacht-deck',pose:{action:19},spot:at(1250,4.52,true),frame:'knees'}),
 'yacht.hot-tub':T({room:'yacht-hottub',pose:{action:47},spot:at(1000,6.6),front:['Hot tub'],frame:'knees',people:[['cheer-1',640,8.2],['stand-0',1330,8.4,true]]}),
 'yacht.dance':T({room:'yacht-sundeck',pose:{action:32},spot:at(960,4.8),frame:'full'}),
 'yacht.toast':T({room:'yacht-salon',pose:{action:47},spot:at(1000),frame:'full',people:[['cheer-0',750,7],['stand-3',1240,7.2,true]]}),
 'yacht.pitch':T({room:'yacht-sundeck',pose:talk(26),spot:at(1430,5.3,true),frame:'waist',people:[['stand-1',1720,7.4,true]]}),
 'yacht.acoustic':T({room:'yacht-salon',pose:sing(7),spot:at(1150),frame:'knees'}),

 // ---- The jet: the cabin, the rear lounge, the galley, the airstair on the tarmac
 'jet.selfie':T({room:'jet-cabin',pose:{action:46},spot:at(960),frame:'chest'}),
 'jet.partner':T({room:'jet-stairs',pose:{action:19},spot:at(820,5),frame:'full'}),
 'jet.crew':T({room:'jet-galley',pose:{action:47},spot:at(760,4.9),frame:'knees',people:[['stand-2',1000,6.8]]}),
 'jet.tour':T({room:'jet-lounge',pose:{action:37,talking:true},spot:at(640,4.9),frame:'knees'}),
 'jet.livestream':T({room:'jet-cabin',pose:{action:14,talking:true},spot:at(760),frame:'waist'}),
 'jet.write':T({room:'jet-cabin',pose:{action:41},spot:at(1150,5),frame:'waist'}),
 'jet.rehearse':T({room:'jet-lounge',pose:sing(1),spot:at(1000,5.3),frame:'full'}),

 // ---- The precinct: the booking room, the front desk, the briefing room, the interview room, the cell
 'police.mugshot':T({room:'police',pose:{action:40},spot:at(960),frame:'chest'}),
 'police.bail':T({room:'police-desk',pose:{action:21,talking:true},spot:at(1250,4.8),frame:'waist',people:[['stand-0',1500,6.9,true]]}),
 'police.autographs':T({room:'police-desk',pose:{action:25},spot:at(520,4.9),frame:'knees',people:[['stand-3',1250,7.2]]}),
 'police.psa':T({room:'police-briefing',pose:talk(2),spot:at(1380,5.6),front:['Briefing podium'],frame:'waist',people:[['film-0',700,6.6]]}),
 'police.detective':T({room:'police-interview',pose:{action:23},spot:at(620,4.9),frame:'full'}),
 'police.cell-song':T({room:'police-cell',pose:{action:1,talking:true},spot:at(960),frame:'full'}),

 // ---- The courthouse: the steps, the hallway, the courtroom, the witness stand
 'court.steps':T({room:'courthouse-steps',pose:talk(),spot:at(960),frame:'waist'}),
 'court.outfit':T({room:'court-hallway',pose:{action:48},spot:at(960,5.2),frame:'full',people:[['film-0',560,7.4],['film-1',1380,7.4,true]]}),
 'court.witness':T({room:'court-witness',pose:talk(5),spot:at(1480,6),front:['Witness box'],frame:'waist'}),
 'court.sue':T({room:'court-hallway',pose:{action:11,talking:true},spot:at(620,4.8),frame:'waist'}),
 'court.copyright':T({room:'courtroom',pose:talk(7),spot:at(800),frame:'full'}),
 'court.gallery':T({room:'courtroom',pose:{action:18},spot:at(560),frame:'knees',people:[['stand-2',320,7]]}),
 'court.closing':T({room:'courtroom',pose:{action:42,talking:true},spot:at(1300),frame:'full',people:[['stand-1',1050,7.5],['stand-3',1540,7.8]]}),

 // ---- Home (the starter flat's bedroom, or your living room), its kitchen, closet and studio corner, and where you take the party
 'home.tour':T({room:'@home',pose:{action:46,talking:true},spot:at(960),frame:'waist'}),
 'home.party':T({room:'home-kitchen',pose:{action:32},spot:at(960,4.7),frame:'full',people:[['cheer-0',560,7.2],['clap-1',1380,7.4,true]]}),
 'home.personal':T({room:'@home',pose:{action:24},seated:true,frame:'full'}),
 'home.live':T({room:'home-studio',pose:sing(8),spot:at(1050,4.8),frame:'knees'}),
 'home.practice':T({room:'@home',pose:{action:35},spot:at(640),frame:'full'}),
 'home.looks':T({room:'home-closet',pose:{action:48},spot:at(1000,5),frame:'full'}),
 'home.demo':T({room:'bedroom',pose:{action:1,talking:true},seated:true,frame:'full'}),
 'home.studio-session':T({room:'home-studio',pose:sing(2),spot:at(560,5.4),hide:['Home mic'],frame:'waist'}),
 'home.pool-party':T({room:'home-pool',pose:{action:47},spot:at(960,4.8),frame:'full',people:[['cheer-1',620,7.6],['stand-4',1340,7.8,true]]}),
 'home.sunrise-set':T({room:'home-beach',pose:sing(7),spot:at(960,5),hide:['Bonfire'],frame:'knees'}),
 'home.bonfire':T({room:'home-beach',pose:{action:10},spot:at(600,5.2),frame:'full'}),
 'home.festival':T({room:'concert',pose:sing(1),frame:'crowd'}),
 'home.retreat':T({room:'hotel',pose:{action:41},seated:true,frame:'full'}),
 'home.wipe':T({room:'bedroom',pose:{action:46},seated:true,frame:'full'}),

 // ---- Each city's own landmarks (two actions each): every landmark has its own room (landmark-<spot>)
 // ---- The Linden Wellness Centre: Dr. Hale's room, the courtyard round the linden, a room in the residential wing
 'wellness.therapy':T({room:'landmark-therapy',pose:{action:4,talking:true},seated:true,frame:'full'}),
 'wellness.trainer':T({room:'landmark-wellness-courtyard',pose:{action:30},spot:at(420,5.1),frame:'full'}),
 'wellness.chef':T({room:'landmark-wellness-courtyard',pose:{action:25},spot:at(1500,6.7),front:['Kitchen counter'],frame:'waist'}),
 'wellness.vocal-rest':T({room:'landmark-wellness-suite',pose:{action:22},spot:at(620,5.3),frame:'waist'}),
 'wellness.sleep':T({room:'landmark-wellness-suite',pose:{action:2},spot:at(1240,5.6,true),frame:'knees'}),
 'wellness.rehab':T({room:'landmark-wellness-suite',pose:{action:25},spot:at(1100,5),frame:'full'}),
 // ---- The Lantern: the stage under the paper lantern, the floor in front of it, the demo table by the door
 'lantern.open-mic':T({room:'landmark-lantern',pose:sing(7),spot:{x:1060,feet:772,scale:.53},front:['Open mic stand'],frame:'full',people:[['clap-0',470,7.6],['stand-3',1420,7.8,true]]}),
 'lantern.acoustic':T({room:'landmark-lantern',pose:sing(7),seated:true,frame:'knees'}),
 'lantern.tips':T({room:'landmark-lantern',pose:{action:45,musicMode:7},spot:at(1250,5),frame:'knees',people:[['cheer-1',900,7.2]]}),
 'lantern.demos':T({room:'landmark-lantern',pose:{action:26,talking:true},spot:at(210,5.7),front:['Demo table'],frame:'waist',people:[['stand-1',560,7]]}),
 'pier.busk':T({room:'landmark-pier',pose:sing(7),spot:at(960,4.9),frame:'full',people:[['clap-0',640,7.2],['stand-1',1300,7.5,true]]}),
 'pier.ferris':T({room:'landmark-pier',pose:{action:46},spot:at(1250,5),frame:'waist'}),
 'musicshow.prerecord':T({room:'landmark-musicshow',pose:sing(1),spot:at(960,5.6),hide:['Fansign table'],frame:'full'}),
 'musicshow.fansign':T({room:'landmark-musicshow',pose:{action:25},spot:at(960,5.5),front:['Fansign table'],hide:['Stage cameras'],frame:'waist'}),
 'musicshow.comeback':T({room:'landmark-musicshow',pose:{action:35},spot:at(960,5.6),hide:['Fansign table'],frame:'full'}),
 'academy.drill':T({room:'landmark-academy',pose:{action:33},spot:at(820,5),frame:'full'}),
 'academy.evaluation':T({room:'rehearsal',pose:sing(1),spot:at(750,4.7),hide:['Microphone'],frame:'knees'}),
 'westend.understudy':T({room:'concert',pose:{action:21,talking:true},frame:'full'}),
 'westend.stagedoor':T({room:'landmark-stagedoor',pose:{action:25},spot:at(760,5.4),frame:'knees',people:[['stand-0',420,7],['film-0',1180,7.1,true]]}),
 'radio.livelounge':T({room:'landmark-radio',pose:sing(7),spot:at(380,5.4),frame:'knees'}),
 'radio.breakfast':T({room:'landmark-radio',pose:talk(),spot:at(1100,6.8),front:['Radio desk'],frame:'waist'}),
 'radio.premiere':T({room:'landmark-radio',pose:talk(4),spot:at(700,6),frame:'knees'}),
 'piedmont.blockparty':T({room:'landmark-park',pose:{action:34},spot:at(1455,6.6),front:['Park DJ table'],frame:'waist',people:[['cheer-0',700,7.6]]}),
 'piedmont.run':T({room:'landmark-park',pose:{action:30},spot:at(640,4.8),frame:'full'}),
 'ponce.popup':T({room:'landmark-market',pose:talk(26),spot:at(1586,6.5),front:['Market counter'],frame:'waist',people:[['stand-2',1100,7.4]]}),
 'ponce.listening':T({room:'rooftop',pose:{action:10},seated:true,frame:'full'}),
 'karaoke.allnight':T({room:'landmark-karaoke',pose:sing(1),spot:at(960,5),frame:'waist'}),
 'karaoke.openmic':T({room:'club',pose:{action:43,musicMode:1,talking:true},spot:at(950),frame:'full'}),
 'anime.voice':T({room:'recording',pose:sing(2),spot:{x:600,feet:772,scale:.53},hide:['Booth microphone'],front:['Booth partition — transparent square opening'],frame:'chest'}),
 'anime.convention':T({room:'landmark-convention',pose:{action:25},spot:at(960,6.1),front:['Signing table'],frame:'waist',people:[['film-0',420,7.4]]}),
 'opera.gala':T({room:'redcarpet',pose:{action:48},frame:'full'}),
 'opera.aria':T({room:'landmark-opera',pose:{action:42,talking:true},spot:at(960,5),frame:'full'}),
 'eiffel.dinner':T({room:'landmark-eiffel',pose:{action:22},spot:at(700,5.3),frame:'waist'}),
 'eiffel.cover':T({room:'landmark-eiffel',pose:{action:48},spot:at(1150,4.8),hide:['Bistro table'],frame:'full'}),
 'shrine.jam':T({room:'landmark-shrine',pose:sing(1),spot:at(1000,5.6),frame:'knees'}),
 'shrine.horns':T({room:'landmark-shrine',pose:{action:41},spot:at(1480,5.4),frame:'waist'}),
 'beach.party':T({room:'landmark-beach',pose:{action:32},spot:at(960,4.8),frame:'full',people:[['cheer-0',620,7.4],['cheer-1',1300,7.8,true]]}),
 'beach.video':T({room:'landmark-beach',pose:{action:33},spot:at(660,5),frame:'knees'}),
 'copacabana.kiosk':T({room:'landmark-kiosk',pose:sing(7),spot:at(820,5),frame:'knees'}),
 'copacabana.volley':T({room:'landmark-kiosk',pose:{action:42},spot:at(1350,6),frame:'full'}),
 'baile.mic':T({room:'landmark-baile',pose:sing(1),spot:at(960,5.6),frame:'waist'}),
 'baile.passinho':T({room:'landmark-baile',pose:{action:35},spot:at(1300,4.8),frame:'full',people:[['cheer-0',700,7.2]]}),
 'broadway.audition':T({room:'rehearsal',pose:{action:21,talking:true},spot:at(1000),frame:'full'}),
 'broadway.matinee':T({room:'landmark-timessquare',pose:{action:25},spot:at(1000,5),frame:'waist',people:[['stand-0',640,7.6],['stand-3',1350,7.8,true]]}),
 'broadway.billboard':T({room:'landmark-timessquare',pose:{action:16},spot:at(1000,5.4),frame:'full'}),
 'apollo.amateur':T({room:'concert',pose:sing(1),frame:'crowd'}),
 'apollo.legends':T({room:'landmark-apollo',pose:{action:45},spot:at(960,5.8),hide:['Vintage mic'],frame:'full'}),
 // ---- Vice City street level (scripts/blender-vice/street.py): Benny's body shop (and the back-alley garage behind it), the corner, the Palm Court, Calle Ocho, Wynwood, the river warehouse
 'bodyshop.bays':T({room:'vc-bodyshop',pose:{action:22},spot:at(700,5.0),frame:'full',people:[['npc:memphis-raynes:hips',1080,6.2,true],['stand-3',1500,7.6,true]]}),
 'bodyshop.strip':T({room:'vc-garage',pose:talk(2),spot:at(1250,4.8,true),frame:'knees',people:[['stand-2',1550,6.8,true]]}),
 'bodyshop.paint-job':T({room:'vc-bodyshop',pose:{action:19},spot:at(1100,5.2),frame:'full',people:[['npc:letty-ortega:hip',760,6.4],['film-0',1480,7.4,true]]}),
 'bodyshop.office-game':T({room:'vc-bodyshop',pose:talk(4),spot:at(960),frame:'waist',people:[['stand-1',1320,6.6,true]]}),
 'corner.shift':T({room:'vc-corner',pose:{action:1},spot:at(1150,5.2),frame:'full',people:[['npc:avon-barkley:hips',780,6.4],['stand-1',1500,7.8,true]]}),
 'corner.lookout':T({room:'vc-corner',pose:{action:1},spot:at(560,4.8),frame:'knees',people:[['stand-0',900,7.6,true],['stand-4',1060,8.4,true]]}),
 'corner.regulars':T({room:'vc-corner',pose:talk(5),spot:at(1300,4.9,true),frame:'waist',people:[['stand-0',1620,6.8,true]]}),
 'corner.run-off':T({room:'vc-corner',pose:talk(11),spot:at(800),frame:'knees',people:[['stand-3',1200,6.4,true]]}),
 'corner.dice':T({room:'vc-corner',pose:talk(4),spot:at(1000,4.6),frame:'waist',people:[['npc:dushawn:hip',700,6.2],['cheer-1',1300,7,true]]}),
 'motel.lay-low':T({room:'vc-motel',pose:{action:22},spot:at(820,5.4),frame:'full',people:[['stand-2',1250,8,true]]}),
 'motel.hold-room':T({room:'vc-motel',pose:talk(4),spot:at(1200,4.8,true),frame:'knees',people:[['stand-2',880,6.6]]}),
 'motel.room-12':T({room:'vc-motel',pose:talk(5),spot:at(560,5.0),frame:'knees',people:[['npc:tuco-salamandra:hips',880,6.4,true]]}),
 'motel.pool-party':T({room:'vc-motel',pose:{action:32},spot:at(960,4.9),frame:'waist',people:[['cheer-0',620,6.8],['cheer-1',1350,7.0,true]]}),
 'calleocho.dominoes':T({room:'vc-calleocho',pose:{action:22},spot:at(760,5.0),frame:'knees',people:[['stand-1',420,6.4]]}),
 'calleocho.cafecito':T({room:'vc-calleocho',pose:talk(5),spot:at(1000),frame:'waist',people:[['npc:graciela-blanca:hip',1300,6.2,true],['stand-0',720,7.6]]}),
 'calleocho.bodega-round':T({room:'vc-calleocho',pose:{action:32},spot:at(1300,4.9,true),frame:'knees',people:[['stand-3',1620,6.8,true]]}),
 'calleocho.new-suit':T({room:'vc-calleocho',pose:{action:19},spot:at(600,5.2),frame:'full',people:[['clap-0',960,7,true],['film-1',1250,7.8,true]]}),
 'wynwood.empty-warehouse':T({room:'vc-wynwood',pose:talk(2),spot:at(560,5.0),frame:'knees',people:[['npc:stringer-belle:hips',880,6.4,true]]}),
 'wynwood.mural':T({room:'vc-wynwood',pose:{action:19},spot:at(760,5.2),frame:'full',people:[['film-0',1300,6.6,true]]}),
 'wynwood.truckload':T({room:'vc-wynwood',pose:talk(2),spot:at(1350,4.9,true),frame:'waist',people:[['stand-4',1620,6.8,true]]}),
 'wynwood.after-hours':T({room:'vc-wynwood',pose:{action:32},spot:at(1000,4.8),frame:'full',people:[['cheer-0',700,6.6],['cheer-1',1350,6.9,true]]}),
 'warehouse.unload':T({room:'vc-warehouse',pose:{action:30},spot:at(700,5.0),frame:'full',people:[['stand-1',1100,6.8,true],['stand-3',1400,7.6,true]]}),
 'warehouse.inventory':T({room:'vc-warehouse',pose:{action:25},spot:at(1200,5.3),frame:'full',people:[['npc:frank-sobota:hips',820,6.4],['stand-4',1560,7.8,true]]}),
 'warehouse.hire':T({room:'vc-warehouse',pose:talk(26),spot:at(900),frame:'knees',people:[['stand-0',600,6.6],['stand-3',1320,6.8,true]]}),
 'warehouse.night-watch':T({room:'vc-warehouse',pose:{action:22},spot:at(1000,4.7),frame:'waist',people:[['npc:yuri-orloff:hip',1300,6.2,true]]}),
};

// Streamer Life: each of Miami's own places has its own room (scripts/blender-streamer/rooms.py). Any action there
// without a hand-placed shot gets one here: the place's room, the pose its kit plays, and a different spot and framing for each action at the place.
// Hand-placed shots (above) can replace these one by one as Streamer Life art comes in.
const STREAM_POSE:Record<string,{action:number;talking?:boolean}>={pose:{action:19},party:{action:32},dance:{action:31},deal:talk(2),entrance:{action:14},interview:talk(5),
 flirt:{action:19},present:talk(26),hype:{action:16},stormoff:talk(11),extra:{action:1},sitdown:talk(4),rest:{action:22}};
const STREAM_SPOTS:[number,number,Shot][]=[[700,4.8,'full'],[1250,5,'knees'],[960,4.6,'waist'],[480,5.2,'full'],[1450,4.9,'knees']];
// Standing poses to fall back on when a place already shows its kit's pose twice.
const STREAM_SPARE=[{action:48},{action:43},{action:38},{action:39},{action:44},{action:46},{action:24},{action:37}];
for(const p of LUMEN_PLACES){
 const used:Record<number,number>={};
 p.moves.forEach((m:any,i:number)=>{
  if(TILE_SHOTS[m.id])return;
  const [x,d,frame]=STREAM_SPOTS[i%STREAM_SPOTS.length];
  // An action with an activity (stream-activities.mjs) shows you mid-activity: throwing a jab at the boxing gym.
  // A place still shows no pose more than twice, so a third such action freezes on another move of its combo.
  const act=activityFor(m.id);
  const own=act?[act.still??act.combo[0],...act.combo].map(action=>({action,...(act.musicMode?{musicMode:act.musicMode}:{}),...(act.talking?{talking:true}:{})})):[];
  const pose=[...own,STREAM_POSE[m.kit]||{action:1},...STREAM_SPARE].find(q=>(used[q.action]||0)<2)!;
  used[pose.action]=(used[pose.action]||0)+1;
  TILE_SHOTS[m.id]=T({room:p.room as LocationId,pose,spot:at(x,d,i%2===1),frame,people:[[i%2?'stand-1':'stand-3',x>960?x-420:x+420,7.2,i%2===0]]});
 });
}

// Going Live's own rooms (scripts/blender-going-live/scenes.py): every stream from home is at your setup, and each
// event's actions are in that event's venue: TwitchCon's show floor at the Knight Center, the Misfits ring at loanDepot
// park, the charity match pitch at Crandon Park and the Streamer Awards stage at the Arsht Center.
// Fantasy World: the Chameleon's charity night stays in The Chameleon, and the Tourney of the Hand's honours are on the royal stand.
const EVENT_ROOMS:Record<string,LocationId>={twitchcon:'gl-convention',fightnight:'gl-ring',charitymatch:'sl-club',awards:'fw-royalbox'};
// The Realms' rooms for the places every city has (scripts/blender-fantasy-world/rooms.py, keeping Going Live's ids):
// The Chameleon's cabaret stage, the Tourney Grounds, the Small Council chamber, the Gold Cloaks' barracks and your
// swan-prowed ship at the Grey Havens; home is your room at The Prancing Pony (gl-setup).
const SHARED_ROOMS:Record<string,LocationId>={club:'sl-club',events:'sl-arsht',court:'sl-court',police:'sl-police',yacht:'sl-yacht'};
const goingLive:Record<string,number>={},goingLivePoses:Record<string,Record<number,number>>={};
for(const m of VICE_MOVES as any[]){
 const room=m.ev?EVENT_ROOMS[m.ev]:m.place==='home'?'gl-setup' as LocationId:SHARED_ROOMS[m.place];
 if(!room||TILE_SHOTS[m.id])continue;
 const i=goingLive[room]=(goingLive[room]??-1)+1;
 const [x,d,frame]=STREAM_SPOTS[i%STREAM_SPOTS.length];
 const used=goingLivePoses[m.place]??={};
 // The songs you sing show you playing the lute (stream-activities.mjs LUTE): no microphones in the Realms.
 const lute=activityFor(m.id)?.combo[0]===LUTE?[{action:LUTE,talking:true}]:[];
 const pose=[...lute,STREAM_POSE[m.kit]||{action:1},...STREAM_SPARE].find(q=>(used[q.action]||0)<2)!;
 used[pose.action]=(used[pose.action]||0)+1;
 TILE_SHOTS[m.id]=T({room,pose,spot:at(x,d,i%2===1),frame,
  ...(room==='gl-setup'?{}:{people:[[i%2?'cheer-0':'film-0',x>960?x-420:x+420,7.2,i%2===0]] as Person[]})});
}

// The picture on each 🔥 hit-back tile (strategy/classic-data/drama.js clapbacks), by clapback id: you mid-shot at your
// rival, in the room it happens in. Each one differs from every action tile at its place (scripts/place-tiles.test.mjs).
export const CLAP_SHOTS:Record<string,TileShot>={
 'studio.diss':T({room:'recording',pose:{action:11,musicMode:2,talking:true},spot:at(1080),frame:'waist'}),
 'home.diss':T({room:'home-studio',pose:{action:6,musicMode:2,talking:true},spot:at(1250,5.2,true),frame:'chest'}),
 'arena.callout':T({room:'concert',pose:{action:6,musicMode:1,talking:true},frame:'knees'}),
 'club.mic':T({room:'club',pose:{action:11,musicMode:1,talking:true},spot:{x:520,feet:830,scale:.647},hide:['Stage microphone'],frame:'knees',people:[['cheer-0',1050,6.8]]}),
 'backlot.radio':T({room:'landmark-radio',pose:{action:10,talking:true},spot:at(960,5),frame:'waist'}),
 'backlot.podcast':T({room:'podcast',pose:{action:22,talking:true},seated:true,frame:'full'}),
 'backlot.talk-show':T({room:'talkshow',pose:{action:6,talking:true},spot:at(700),frame:'full'}),
 'backlot.parody':T({room:'backlot-soundstage',pose:{action:43},spot:at(760,5),frame:'full',people:[['film-0',1150,6.8,true],['clap-1',480,7.2]]}),
 'events.shade':T({room:'events-arrival',pose:{action:8,musicMode:1,talking:true},spot:at(760,4.9),frame:'waist',people:[['film-1',1200,7,true]]}),
 'label.statement':T({room:'label-press',pose:{action:11,talking:true},spot:at(960,4.65),front:['Press podium'],frame:'waist',people:[['film-0',710,5.9],['film-1',1200,5.9,true]]}),
 'yacht.flex':T({room:'yacht-bow',pose:{action:46},spot:at(760,4.9),frame:'knees'}),
 'jet.subtweet':T({room:'jet-lounge',pose:{action:46,talking:true},spot:at(1100,4.9,true),frame:'waist'}),
 'court.defamation':T({room:'courthouse-steps',pose:{action:7,talking:true},spot:at(700,4.9),frame:'knees',people:[['film-0',1150,7]]}),
 'police.report':T({room:'police-desk',pose:{action:26,talking:true},spot:at(900,4.8),frame:'waist',people:[['stand-0',1350,6.9,true]]}),
 'home.clapback':T({room:'@home',pose:{action:46,talking:true},seated:true,frame:'waist'}),
 'home.receipts':T({room:'home-kitchen',pose:{action:26,talking:true},spot:at(1000,4.8),frame:'waist'}),
 'home.highroad':T({room:'home-pool',pose:{action:24},spot:at(960,4.9),frame:'knees'}),
 'home.rally':T({room:'@home',pose:{action:24,talking:true},spot:at(1200,4.9,true),frame:'waist'}),
};
