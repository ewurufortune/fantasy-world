// Streamer Life: what the player is visibly doing during each place action, instead of standing in the listening idle.
// Each activity is a short loop of existing character moves (src/character.mjs `actions`) that the action's scene cycles
// through while its lines are on screen (StarSceneView in src/classic/CityScreens.tsx), plus the move its picture on the
// place screen freezes on (`still`, default the first move). `rive` names a Rive animation still to be made for a
// stand-in combo (docs/rive-scene-animations.md); the scene moves 55 to 63 already replaced theirs. Actions not listed here keep their kit's pose (src/classic/star-scenes.ts KIT).

import {OFFCAM_ACTIVITY} from '../../strategy/stream-offcam.js';

/** @typedef {{combo:number[];still?:number;musicMode?:number;talking?:boolean;water?:boolean;rive?:string;moves:string[]}} Activity */
// `water`: the player is in the water for the whole scene (LocationScene draws it in front of them, src/SceneWater.tsx).

// Character move numbers, by name, so the combos read.
const IDLE=1,NOD=2,SHRUG=4,POINT=6,POINT_AT=7,FIDGET=9,LAUGH=10,WIPE_TEARS=13,WAVE=14,APPLAUSE=16,FACEPALM=17,
 SHY=18,POSE=19,PLEAD=21,LOOK_AROUND=23,PHONE=24,HOLD=25,SHOW=26,WALK=29,RUN=30,GROOVE=31,STEP_TOUCH=32,BODY_ROLL=33,
 OVERHEAD_WAVE=34,SHUFFLE=35,HAND_ON_HIP=38,ARMS_FOLDED=40,THINK=41,ARMS_OUT=42,LOOK_AT_ME=43,PRAISE_ME=44,BOW=45,
 SELFIE=46,TOAST=47,FASHION=48,JAB=49,OVERHAND=50,TAKE_BODY_HIT=52,
 // Scene moves made for these activities (scripts/rive-moves/scene.mjs).
 EAT=55,VLOG=56,KICK=57,CHEER=58,SCREAM=59,GAME=60,BALANCE=61,SWIM=62,PAINT=63;

/** @type {Record<string,Activity>} */
export const ACTIVITIES={
 boxing:{combo:[JAB,OVERHAND,JAB,TAKE_BODY_HIT,OVERHAND],rive:'Train — bag work',moves:[
  'gym.train','gym.spar','la-cryptoarena.train','sp-allianz.train-boxing','ld-wembley.camp','lg-onikan.train']},
 dancing:{combo:[GROOVE,BODY_ROLL,SHUFFLE],moves:[
  'tk-yoyogi.rockabilly','tk-arcade.rhythm','sp-anhembi.rehearsal','sy-ivy.dance-with','lg-freedom.band-night','lg-quilox.dance',
  'metromover.talent-show','la-creatorhouse.tiktok','lg-banana.skit-day']},
 clubbing:{combo:[STEP_TOUCH,SELFIE,OVERHEAD_WAVE],moves:[
  'sy-ivy.club-irl','sp-dedge.rooftop-sunrise','lg-quilox.table','lg-quilox.crew-night','sp-anhembi.grandstand','edgewater.collab-room',
  'la-artsdistrict.collab','sp-studio.collab-room','sy-studio.collab-room','ld-studio.collab','lg-yaba.collab-room']},
 vlogWalk:{combo:[VLOG,POINT_AT,VLOG,WAVE],still:VLOG,talking:true,moves:[
  'bayfront.irl-walk','umiami.campus-irl','tk-scramble.cross-live','tk-scramble.cross-with','la-venice.boardwalk','la-venice.walk-with',
  'sp-paulista.sunday-walk','sp-paulista.bike-with','sy-bridge.walk-across','sy-manly.corso-walk','sy-bondi.irl-walk','sy-icebergs.coastal-walk',
  'ld-camden.lock-irl','ld-southbank.river-walk','lg-balogun.walk','vizcaya.garden-walk','speedway.car-meet','sy-quay.ferry-stream',
  'lg-atlantic.sea-wall','sy-taronga.zoo-day','la-thegrove.fountain','tk-seaside.beach-walk','la-walkoffame.stars','ld-piccadilly.tourists',
  'lg-cms.danfo','metromover.ride-loop','metromover.ride-with','sy-rosebay.seaplane']},
 tour:{combo:[SELFIE,POINT_AT,THINK,POINT_AT],still:POINT_AT,talking:true,moves:[
  'grovehouse.house-tour','la-creatorhouse.tour','lg-banana.house-tour','ld-highgate.visit','sy-opera.backstage-tour','la-paramount.tour',
  'sp-allianz.stadium-tour','lg-nike.tour','sp-masp.gallery-react','lg-freedom.history','sp-pacaembu.museum','la-griffith.telescope',
  'tk-akiba.figure-tower','lg-eko.convention','ld-excel.con-floor']},
 running:{combo:[RUN],moves:[
  'lg-link.run','ld-primrose.run','sp-ibirapuera.lake-run','sy-botanic.run-club']},
 hiking:{combo:[WALK,POINT_AT,WALK],still:WALK,moves:[
  'la-runyon.hike','la-runyon.spot','la-hollywoodsign.sunrise']},
 haul:{combo:[HOLD,SHOW,NOD,SHOW],still:SHOW,talking:true,moves:[
  'designdistrict.haul','designdistrict.sneaker-drop','tk-donki.haul','la-erewhon.haul','sy-rocks.market-haul','ld-westfield.haul',
  'ld-bricklane.market','tk-akiba.retro-hunt','sy-newtown.crate-dig','ld-southbank.book-stalls','sp-liberdade.card-hunt','ld-camden.pop-up',
  'sp-25marco.merch-run','sp-25marco.haggle','lg-balogun.haggle','sp-masp.antiques-fair','la-smpier.arcade','tk-arcade.crane']},
 outfit:{combo:[HOLD,FASHION,HAND_ON_HIP],still:FASHION,moves:[
  'sp-25marco.ten-reais','lg-balogun.tailor','la-melrose.thrift','ld-camden.vintage','sy-newtown.op-shop','tk-takeshita.fit-check',
  'la-rodeo.spree','tk-sensoji.kimono']},
 // No talking over the food: the bite and chew is the mouth's job.
 eating:{combo:[EAT,NOD,EAT,LAUGH],still:EAT,moves:[
  'versailles.mukbang','tk-takeshita.crepe','tk-sensoji.nakamise','tk-tsukiji.breakfast','tk-konbini.late-dinner','tk-konbini.chicken-test',
  'tk-donki.snack-ranking','la-erewhon.smoothie','la-pinks.menu','la-thegrove.market','la-koreatown.kbbq','sp-mercadao.mortadella',
  'sp-mercadao.fruit-tasting','sp-liberdade.street-fair','sp-estadao.pernil','sy-fishmarket.seafood-review','ld-camden.food-tour',
  'ld-chicken.rate','ld-boxpark.food-wars','ld-bricklane.salt-beef','lg-admiralty.suya','tk-tsukiji.omakase']},
 spicy:{combo:[EAT,FIDGET,EAT,FACEPALM],still:EAT,moves:[
  'ld-chicken.hot-wings','lg-admiralty.pepper']},
 toast:{combo:[TOAST,LAUGH,TOAST],talking:true,moves:[
  'versailles.crew-meal','la-pinks.crew','sp-mercadao.pastel-crew','sp-estadao.crew-meal','sy-rocks.pint-with','sy-icebergs.long-lunch',
  'tk-goldengai.bar-hop','tk-goldengai.late-with','sp-batman.bar-crawl','sy-newtown.late-noodles','sp-italia.meet-the-money',
  'sy-rosebay.yacht-day','sy-quay.water-taxi','lg-landmark.cabana','birdbowl.duo','edgewater.marathon-month']},
 fan:{combo:[CHEER,APPLAUSE,CHEER,PRAISE_ME],still:CHEER,moves:[
  'loandepot.seat-stream','la-cryptoarena.game','la-cryptoarena.kisscam','la-sofi.game','sp-allianz.derby-stream','sy-scg.footy',
  'ld-wembley.ringside','ld-stadium.matchday','ld-boxpark.watch-along','ld-boxpark.crew-night','lg-onikan.stands','sy-icc.esports-final',
  'lg-eko.backstage','sy-scg.test-match']},
 ballSport:{combo:[RUN,KICK,PRAISE_ME,KICK],still:KICK,moves:[
  'crandon.beach-football','tk-yoyogi.football','lg-landmark.football','sp-pacaembu.street-match','sp-pacaembu.penalties-with',
  'sp-pacaembu.freestyle','ld-marshes.sunday','ld-marshes.crossbar','ld-marshes.creator-five','ld-highgate.garden-match',
  'ld-stadium.charity-match','la-sofi.field','la-venice.courts','loandepot.first-pitch','sy-scg.nets','ld-kingscross.fountains']},
 gaming:{combo:[GAME,FIDGET,GAME,PRAISE_ME],still:GAME,talking:true,moves:[
  'birdbowl.arcade','tk-arcade.fighting-floor','tk-arcade.duel-with','la-koreatown.pcbang','sp-expo.free-play','ld-excel.tournament',
  'ld-highgate.fifa-night','knightcenter.expo','tk-bigsight.expo-floor','sy-icc.expo-floor','sp-expo.booth-tour','tk-akiba.pc-build',
  'tk-akiba.manga-cafe']},
 thrill:{combo:[SCREAM,LOOK_AROUND,SCREAM,PRAISE_ME],still:SCREAM,moves:[
  'speedway.hot-laps','sp-interlagos.hot-laps','jungleisland.zipline','venetianpool.cliff-jump','sy-bridge.bridgeclimb','sy-bridge.climb-with',
  'sy-luna.rides','sy-luna.coney-island','ld-hydepark.wonderland','ld-stadium.orbit','lg-lcc.canopy','sp-interlagos.karting',
  'sp-interlagos.track-day','lg-atlantic.supercar']},
 spooky:{combo:[LOOK_AROUND,FIDGET,LOOK_AROUND,SHY],still:LOOK_AROUND,moves:[
  'frost.sleepover','sy-rocks.ghost-tour','umiami.crash-lecture','tk-donki.lost-floor']},
 balance:{combo:[BALANCE,PRAISE_ME,BALANCE,SHY],still:BALANCE,moves:[
  'bayfront.skate','crandon.paddle','la-venice.skate','sp-ibirapuera.marquise-skate','sy-manly.learn-surf','sy-manly.surf-with',
  'ld-southbank.learn','ld-hydepark.skate-date','sy-rosebay.sailing','ld-studio.canal']},
 swimming:{combo:[SWIM,LAUGH,SWIM],still:SWIM,water:true,moves:[
  'venetianpool.grotto','venetianpool.float','sy-bondi.between-flags','sy-bondi.sunrise-dip','sy-icebergs.pool-laps','ld-hydepark.serpentine',
  'grovehouse.pool-challenge','la-creatorhouse.pool']},
 stage:{combo:[WAVE,POINT,LAUGH,BOW],still:BOW,musicMode:1,talking:true,moves:[
  'umiami.guest-talk','sy-theatre.comedy','la-comedystore.open-mic','la-comedystore.roast','la-paramount.audition','lg-freedom.open-mic',
  'sy-theatre.awards']},
 karaoke:{combo:[IDLE],musicMode:1,talking:true,moves:['la-koreatown.karaoke','la-koreatown.duo','sp-paulista.busker-duet']},
 busking:{combo:[IDLE],musicMode:7,talking:true,moves:['la-smpier.busk']},
 drumming:{combo:[IDLE],musicMode:5,moves:['sp-anhembi.bateria']},
 djing:{combo:[IDLE],musicMode:4,moves:['sp-dedge.booth']},
 meetup:{combo:[WAVE,LOOK_AT_ME,SELFIE,PRAISE_ME],still:LOOK_AT_ME,moves:[
  'bayfront.fan-swarm','tk-scramble.hachiko','tk-yoyogi.big-meetup','la-smpier.takeover','sp-paulista.location-drop','sy-quay.fan-swarm',
  'ld-piccadilly.fan-swarm','ld-westfield.meet','sp-gru.arrivals','sy-airport.arrivals','tk-bigsight.fan-booth']},
 moveIn:{combo:[ARMS_OUT,LOOK_AT_ME,PRAISE_ME],moves:[
  'grovehouse.move-in','la-creatorhouse.move-in','ld-highgate.move-in','lg-banana.move-in','ld-wembley.walkout','speedway.buy-first-car']},
 photoshoot:{combo:[FASHION,LOOK_AT_ME,POSE],still:FASHION,moves:[
  'designdistrict.thumbnail','vizcaya.cosplay','tk-bigsight.cosplay','ld-excel.cosplay','sp-batman.thumbnail-shoot','la-melrose.pinkwall',
  'ld-bricklane.murals','lg-link.sunset-shoot','la-hollywoodsign.vlog','tk-takeshita.purikura','tk-shibuyasky.brand-shoot','sy-ivy.rooftop-pool',
  'sy-botanic.sunrise']},
 crafting:{combo:[PAINT,THINK,PAINT,SHOW],still:PAINT,moves:[
  'sp-batman.mural','sy-newtown.mural','lg-nike.adire','tk-tsukiji.tamagoyaki','sy-fishmarket.oysters','la-walkoffame.handprints']},
 animals:{combo:[HOLD,LAUGH,SHOW],still:HOLD,moves:['jungleisland.animal-day','jungleisland.sloth-date']},
 koala:{combo:[HOLD,WIPE_TEARS,HOLD],still:HOLD,moves:['sy-taronga.koala']},
 planeSpot:{combo:[POINT_AT,PHONE,POINT_AT],still:POINT_AT,moves:[
  'mia.plane-spot','la-lax.planes','sp-gru.plane-spot','ld-airport.plane-spot','sy-airport.plane-spotting']},
 sunset:{combo:[SELFIE,ARMS_FOLDED],still:SELFIE,moves:[
  'tk-shibuyasky.sunset','la-griffith.sunset','sp-italia.view','ld-primrose.sunset','crandon.sunrise','tk-seaside.bridge-night',
  'la-smpier.wheel']},
 subathon:{combo:[PRAISE_ME,OVERHEAD_WAVE,APPLAUSE],still:PRAISE_ME,moves:[
  'edgewater.subathon','la-artsdistrict.subathon','sp-studio.subathon','sy-studio.subathon','ld-studio.subathon','lg-yaba.subathon']},
 puzzle:{combo:[THINK,SHRUG,PRAISE_ME],still:THINK,talking:true,moves:['sy-rocks.pub-quiz','tk-sensoji.omikuji','frost.planetarium']},
 hustle:{combo:[WAVE,POINT,OVERHEAD_WAVE],still:POINT,talking:true,moves:['lg-cms.conductor','tk-seaside.fuji-tv']},
 powerCut:{combo:[FACEPALM,FIDGET,SHRUG],still:FACEPALM,talking:true,moves:['lg-yaba.light-off']},
 lifting:{combo:[PRAISE_ME,HAND_ON_HIP,PRAISE_ME],still:PRAISE_ME,rive:'Lift weights',moves:['la-venice.muscle']},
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
 callHome:{combo:[PHONE,LAUGH,NOD,PHONE],still:PHONE,talking:true,moves:[]},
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
