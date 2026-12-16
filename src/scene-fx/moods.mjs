// Scene lighting, colour grading, particles, background watchers and ambience for the action scenes
// (StarSceneView in src/classic/CityScreens.tsx and the frames' Stage). Pure data so it can be tested in Node:
// SceneFX.tsx draws a mood, Watchers.tsx draws the people watching, and audio.ts plays the mood's ambience.
//
// Photosensitivity: anything that flashes (strobes, camera flashes) stays under 3 flashes a second
// (WCAG 2.3.1), covers a small part of the screen or is low contrast, and is turned off by the
// "Flashing lights" setting or the system's Reduce Motion.

/** @typedef {'club'|'stage'|'carpet'|'gym'|'beach'|'pool'|'home'|'studio'|'cafe'|'street'|'night'|'cold'|'casino'|'luxe'|'daylight'|'torch'|'frost'} MoodId */
/** @typedef {'haze'|'sparkle'|'motes'|'chalk'|'spray'|'bubbles'|'steam'|'rain'|'fireflies'|'pollen'|'confetti'} ParticleKind */
/**
 * @typedef {{
 *  grade:{color:string;opacity:number;blend:string};
 *  wash?:{top:string;bottom:string};
 *  vignette:number;
 *  beams?:{colors:string[];count:number;sweep:number;opacity:number};
 *  glows?:{colors:string[];count:number;pulse:number;opacity:number};
 *  strobe?:boolean;flashes?:boolean;sun?:string;caustics?:boolean;
 *  particles:{kind:ParticleKind;count:number;colors:string[]}[];
 *  ambience:string|null;
 *  watchers:boolean;
 * }} Mood
 */

/** @type {Record<MoodId,Mood>} */
export const MOODS={
 // Nightclub floor: magenta and violet grade, sweeping moving-head beams, beat-pulsing glows, haze and a gentle strobe.
 club:{grade:{color:'#6a1bff',opacity:.2,blend:'soft-light'},wash:{top:'#2a0a4acc',bottom:'#ff2fa222'},vignette:.75,
  beams:{colors:['#ff3cc8','#3cd2ff','#a35cff','#ff3cc8'],count:4,sweep:28,opacity:.38},
  glows:{colors:['#ff2fa2','#2fd0ff','#8a4bff'],count:3,pulse:.5,opacity:.32},strobe:true,
  particles:[{kind:'haze',count:5,colors:['#c27bff','#ff7ad1']},{kind:'sparkle',count:14,colors:['#ffffff','#ffd6f5','#bdf3ff']}],
  ambience:'amb-club',watchers:true},
 // A stage or soundstage: warm spotlights from above, haze, no strobe.
 stage:{grade:{color:'#ff9a3c',opacity:.12,blend:'soft-light'},wash:{top:'#00000099',bottom:'#ffb35a18'},vignette:.7,
  beams:{colors:['#fff1c9','#ffd28a','#fff1c9'],count:3,sweep:10,opacity:.3},
  glows:{colors:['#ffb85c','#ff6f9e'],count:2,pulse:1.6,opacity:.22},
  particles:[{kind:'haze',count:4,colors:['#ffe2b0']},{kind:'motes',count:16,colors:['#fff4d6']}],
  ambience:'amb-crowd',watchers:true},
 // Red carpets and award shows: cool gold grade, sparkles, small paparazzi flashes at the edges.
 carpet:{grade:{color:'#ffcf6b',opacity:.12,blend:'soft-light'},wash:{top:'#1a0f2a88',bottom:'#ffcf6b14'},vignette:.6,
  glows:{colors:['#ffe7a8','#ffffff'],count:2,pulse:2.4,opacity:.2},flashes:true,
  particles:[{kind:'sparkle',count:16,colors:['#fff6d8','#ffe08a','#ffffff']}],
  ambience:'amb-crowd',watchers:true},
 // The gym: cool fluorescent teal, hard light, chalk dust in the air.
 gym:{grade:{color:'#2fb7c9',opacity:.14,blend:'soft-light'},wash:{top:'#e9fbff22',bottom:'#0b1d2a44'},vignette:.55,
  glows:{colors:['#dff9ff'],count:2,pulse:3,opacity:.16},
  particles:[{kind:'chalk',count:18,colors:['#ffffff','#e6f7ff']}],
  ambience:'amb-gym',watchers:true},
 // Beach and water: warm sun, light leak from the top corner, sea spray glints.
 beach:{grade:{color:'#ffb347',opacity:.15,blend:'soft-light'},wash:{top:'#ffd27a33',bottom:'#3cc8ff1a'},vignette:.35,sun:'#ffd27a',
  particles:[{kind:'spray',count:16,colors:['#ffffff','#e8fbff']},{kind:'pollen',count:6,colors:['#fff1c2']}],
  ambience:'amb-waves',watchers:true},
 // Pools and hot tubs: turquoise grade, rippling caustic light along the bottom and rising bubbles.
 pool:{grade:{color:'#19c6e6',opacity:.14,blend:'soft-light'},wash:{top:'#ffe8a822',bottom:'#19c6e622'},vignette:.35,sun:'#fff0b8',caustics:true,
  particles:[{kind:'bubbles',count:12,colors:['#e8fdff']},{kind:'spray',count:8,colors:['#ffffff']}],
  ambience:'amb-waves',watchers:true},
 // Home: warm lamp light, soft vignette, dust drifting in the light.
 home:{grade:{color:'#ff9e57',opacity:.14,blend:'soft-light'},wash:{top:'#ffcf8f1c',bottom:'#2a140a33'},vignette:.55,
  glows:{colors:['#ffc078'],count:1,pulse:6,opacity:.2},
  particles:[{kind:'motes',count:14,colors:['#fff1d6']}],
  ambience:null,watchers:false},
 // Studios, podcasts, radio: moody LED glow (violet and teal), dust in the light.
 studio:{grade:{color:'#5a4bff',opacity:.14,blend:'soft-light'},wash:{top:'#120a2a66',bottom:'#2fd0ff14'},vignette:.65,
  glows:{colors:['#7a5cff','#2fd0ff'],count:2,pulse:5,opacity:.22},
  particles:[{kind:'motes',count:12,colors:['#e6e0ff']}],
  ambience:null,watchers:false},
 // Cafés, restaurants, markets: warm and golden, a little steam.
 cafe:{grade:{color:'#ffab5c',opacity:.13,blend:'soft-light'},wash:{top:'#ffd9a01a',bottom:'#3a1a0a33'},vignette:.5,
  glows:{colors:['#ffc68a'],count:2,pulse:5,opacity:.16},
  particles:[{kind:'steam',count:6,colors:['#ffffff']},{kind:'motes',count:8,colors:['#fff0d8']}],
  ambience:'amb-cafe',watchers:true},
 // City streets by day: punchy contrast, a light leak, the odd glint.
 street:{grade:{color:'#ff8a3c',opacity:.1,blend:'soft-light'},wash:{top:'#ffd59a22',bottom:'#1a1a2a33'},vignette:.5,sun:'#ffcf8a',
  particles:[{kind:'motes',count:8,colors:['#fff3dc']}],
  ambience:'amb-city',watchers:true},
 // Night outside (rooftops, club doors): deep blue, neon glows, fireflies of city light.
 night:{grade:{color:'#2b3cff',opacity:.22,blend:'soft-light'},wash:{top:'#05082acc',bottom:'#ff2fa218'},vignette:.75,
  glows:{colors:['#ff3cc8','#3cd2ff'],count:2,pulse:4,opacity:.22},
  particles:[{kind:'fireflies',count:12,colors:['#ffe08a','#bdf3ff']}],
  ambience:'amb-night',watchers:true},
 // Police stations and courts: cold, desaturated blue, flat light.
 cold:{grade:{color:'#5d7a99',opacity:.2,blend:'color'},wash:{top:'#0a142244',bottom:'#0a142255'},vignette:.7,
  particles:[{kind:'motes',count:6,colors:['#dfe8f2']}],
  ambience:null,watchers:false},
 // Casinos: gold and red, sparkles.
 casino:{grade:{color:'#ffb42e',opacity:.16,blend:'soft-light'},wash:{top:'#3a0a0a55',bottom:'#ffb42e18'},vignette:.65,
  glows:{colors:['#ffcf5c','#ff4f5e'],count:2,pulse:3,opacity:.22},
  particles:[{kind:'sparkle',count:14,colors:['#ffe08a','#ffffff']}],
  ambience:'amb-crowd-chatter',watchers:true},
 // Yachts, jets, label offices: clean, cool and expensive.
 luxe:{grade:{color:'#7fb8ff',opacity:.1,blend:'soft-light'},wash:{top:'#ffffff14',bottom:'#0a1a3a2a'},vignette:.45,
  glows:{colors:['#dff0ff'],count:1,pulse:6,opacity:.14},
  particles:[{kind:'sparkle',count:6,colors:['#ffffff']}],
  ambience:null,watchers:false},
 // Fantasy World: taverns, halls and torch-lit streets. Amber firelight, a slow flicker, embers and haze.
 torch:{grade:{color:'#ff9a3c',opacity:.16,blend:'soft-light'},wash:{top:'#1a0d0566',bottom:'#ff8a2a1c'},vignette:.65,
  glows:{colors:['#ffb45c','#ff8a2a'],count:2,pulse:2.2,opacity:.22},
  particles:[{kind:'motes',count:14,colors:['#ffd08a','#ffb45c']},{kind:'haze',count:3,colors:['#ffcf9a']}],
  ambience:'amb-crowd',watchers:true},
 // Fantasy World: the North and the snowy wood. Cold blue-white light, drifting snow.
 frost:{grade:{color:'#9fc4e8',opacity:.16,blend:'soft-light'},wash:{top:'#dfefff22',bottom:'#0a142244'},vignette:.55,
  particles:[{kind:'motes',count:22,colors:['#ffffff','#e8f3ff']}],
  ambience:'amb-wind',watchers:true},
 // Parks, campuses, landmarks by day: fresh and sunny, pollen in the air.
 daylight:{grade:{color:'#ffc24d',opacity:.11,blend:'soft-light'},wash:{top:'#fff1c422',bottom:'#1a2a1a22'},vignette:.4,sun:'#ffe2a0',
  particles:[{kind:'pollen',count:12,colors:['#fff6c8','#ffffff']}],
  ambience:'amb-wind',watchers:true},
};

// Which mood a room plays in: the first pattern that matches its LocationId (src/location-assets.ts).
/** @type {[RegExp,MoodId][]} */
const ROOMS=[
 [/dressing|backstage/,'home'],
 [/club-door|courthouse-steps|rooftop|vc-motel|vc-corner/,'night'],
 [/(^|-)club|velour|afterparty|karaoke|baile|lantern|sl-club/,'club'],
 [/gym|wellness-courtyard/,'gym'],
 [/pool|hottub|venetian/,'pool'],
 [/beach|yacht-(deck|bow|sundeck)|sl-yacht|pier|crandon|bayfront|seaside/,'beach'],
 [/redcarpet|awards|events-(arrival|press)|backlot-photo|label-press|gl-awards/,'carpet'],
 [/arena|concert|musicshow|apollo|stagedoor|opera|soundstage|musicvideo|rehearsal|loandepot|arsht|gl-ring|gl-setup|convention|talent/,'stage'],
 [/recording|studio|podcast|radio|talkshow/,'studio'],
 [/casino/,'casino'],
 [/police|court|cell|interview|briefing|witness/,'cold'],
 [/cafe|versailles|market|kiosk|events-table|craft|sandwich|kitchen|birdbowl/,'cafe'],
 [/bedroom|livingroom|home-|hotel|tourbus|grovehouse|trailer|closet|therapy|wellness-suite|dressing/,'home'],
 [/yacht|jet|label|office|boardroom|lobby/,'luxe'],
 [/street|calleocho|wynwood|timessquare|vc-|metromover|speedway|bodyshop|garage|warehouse|designdistrict|edgewater|worldcenter|mia/,'street'],
];

// Activities (src/classic/stream-activities.mjs) that change the mood wherever they happen.
const ACTIVITY_MOOD={dancing:'club',clubbing:'club',djing:'club',karaoke:'club',boxing:'gym',lifting:'gym',swimming:'pool',stage:'stage',drumming:'stage',busking:'stage'};

/**
 * The mood a scene plays in. Outdoor rooms go dark after 7 pm on the player's clock, like the city map.
 * @param {string} location @param {string|null} [activity] @param {boolean} [night] @returns {MoodId}
 */
export function moodFor(location,activity,night=false){
 // Fantasy World's rooms (fw-*): firelight, northern frost or a bright day, never a nightclub or neon night.
 if(/^fw-/.test(location||'')){
  if(/castleblack|winterfell|lanternwaste/.test(location))return 'frost';
  if(!night&&/hobbiton|rivendell|cairparavel|minastirith/.test(location)&&ACTIVITY_MOOD[activity||'']!=='club')return 'daylight';
  return 'torch';
 }
 const a=activity&&ACTIVITY_MOOD[activity];
 // A dance at home is still a dance; a workout or a swim keeps the room's own look unless the room has none.
 if(a==='club')return 'club';
 const room=ROOMS.find(([re])=>re.test(location||''))?.[1]||'daylight';
 if(night&&(room==='daylight'||room==='street'||room==='beach'))return 'night';
 if(a&&(room==='daylight'||room==='street'))return a;
 return room;
}

/** How big a moment an activity is, 0 (quiet) to 3 (a crowd forms). @param {string|null|undefined} activity @param {boolean} [audience] */
export function spectacleOf(activity,audience){
 if(audience)return 3;
 if(['dancing','clubbing','djing','karaoke','stage','busking','drumming','boxing','meetup','subathon','ballSport','photoshoot','moveIn'].includes(activity||''))return 2;
 if(['vlogWalk','tour','haul','outfit','eating','spicy','toast','fan','gaming','thrill','lifting','swimming','balance','hustle','crafting','animals'].includes(activity||''))return 1;
 return 0;
}

/**
 * How many people stop to watch: a couple when nobody knows you, a crowd when you're famous or making a scene.
 * @param {{rank:number;spectacle:number;mood:MoodId;offCamera?:boolean}} o rank 0 (Unknown) to 6 (S)
 */
export function watcherCount({rank,spectacle,mood,offCamera}){
 if(!MOODS[mood]?.watchers)return 0;
 const fame=[1,2,3,4,5,6,7][Math.max(0,Math.min(6,Math.round(rank||0)))];
 const n=fame+Math.max(0,Math.min(3,spectacle||0))*(offCamera?0:1)-(offCamera?1:0);
 return Math.max(0,Math.min(9,n));
}

/** Which silhouette each watcher is: phones out when you're unknown, cheering and clapping when you're a star. */
export function watcherPoses(count,rank,spectacle,seed=1){
 let v=seed||1;const rnd=()=>(v=v*16807%2147483647)/2147483647;
 const hype=(rank||0)/6*.6+(spectacle||0)/3*.4;
 return Array.from({length:count},()=>{
  const r=rnd();
  if(r<.32)return 'film-'+(rnd()<.5?0:1);
  if(r<.32+hype*.45)return (rnd()<.5?'cheer-':'clap-')+(rnd()<.5?0:1);
  return 'stand-'+Math.floor(rnd()*5);
 });
}

/**
 * Where the strobe fires, in ms from the start of a 4 s cycle: short bursts on the beat, never more than two flashes a
 * second (under the 3 per second limit) with dark gaps between bursts.
 */
export const STROBE_CYCLE_MS=4000;
export const STROBE_FLASHES=[0,500,2000,2500,3000];
export const STROBE_FLASH_MS=110;
/** The brightest the strobe gets over the picture (a soft white veil, not a full-screen white-out). */
export const STROBE_PEAK=.2;

/** Largest number of flashes inside any one-second window of a repeating cycle. */
export function maxFlashesPerSecond(times=STROBE_FLASHES,cycle=STROBE_CYCLE_MS){
 const all=[...times,...times.map(t=>t+cycle)];let most=0;
 for(const start of all){const n=all.filter(t=>t>=start&&t<start+1000).length;most=Math.max(most,n);}
 return most;
}

// Short one-shot sounds the scene plays over the action, by activity.
const ACTIVITY_SFX={boxing:'sfx-punch',lifting:'sfx-clank',swimming:'sfx-splash',photoshoot:'sfx-camera',meetup:'sfx-cheer',stage:'sfx-applause',busking:'sfx-applause',drumming:'sfx-cheer',dancing:'sfx-cheer',clubbing:'sfx-cheer',djing:'sfx-cheer',karaoke:'sfx-applause',fan:'sfx-cheer',ballSport:'sfx-cheer'};
/** The one-shot an activity's moves trigger, if any. @param {string|null|undefined} activity @param {MoodId} mood */
export function activitySfx(activity,mood){
 return ACTIVITY_SFX[activity||'']||(mood==='carpet'?'sfx-camera':null);
}

// Actions without a Streamer Life activity still say what they are through their kit (strategy data: 'dance', 'party' ...).
const KIT_ACTIVITY={dance:'dancing',party:'clubbing',dj:'djing',mix:'djing',sing:'karaoke',openmic:'karaoke',busk:'busking',hype:'meetup',entrance:'photoshoot'};
/** The activity a scene's lights and sounds follow: the action's own, else its kit's. @param {string|null|undefined} activity @param {string|null|undefined} kit */
export function sceneActivity(activity,kit){return activity||KIT_ACTIVITY[kit||'']||null;}
