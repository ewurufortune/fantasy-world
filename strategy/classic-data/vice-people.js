// Miami's people: the streamers, creators, gamers, athletes and industry people who fill Streamer Life's city.
// The big names are real streamers and creators (Fortune's call, 2026-11-26: real people, places and events). Their
// characters are built from the game's own rig, not drawn to look like them, and they never come up as dates: the
// romance opportunities (vc-date) only go to the made-up people. Managers, agents and locals are made up.
// They take the place of Essential Popstar 2's entertainment-industry celebrities in Miami. A few of that roster's
// stars stay around as celebrity guests (KEEP_POP in classic-vice.js, plus the rappers).
// Each person can be in the room at the places their crowd hangs out (VICE_VENUES), walks up with the opportunities in
// `offers`, and is one of the people who call with those opportunities (classic-data/vice-city.js reads `offers`).
// Streamers also have a platform, which puts them on that platform's rankings (classic-stream.js).
//
// Row: [key, name, grade, sex (m/f), skin (0 light, 1 dark), platform ('twitch' | 'youtube' | 'kick' | ''), who they are, offers]
// The Kick crowd is last on purpose: everyone above keeps the borrowed look they had before it was added.
const CROWDS={
 streamers:{name:'The big streamers',rows:[
  ['kai-cenat','Kai Cenat','S','m',1,'twitch','Holds the Twitch subathon record. Streams from his couch for a month at a time and the whole internet tunes in',['sl-collab','sl-guest','sl-house-party']],
  ['ishowspeed','IShowSpeed','S','m',1,'youtube','Pure chaos on a camera. Barks, backflips in airports and sprints everywhere on his IRL tours',['sl-collab','sl-trip','sl-football']],
  ['mrbeast','MrBeast','S','m',0,'youtube','Challenge videos with a hundred million views each, and giveaways bigger than most TV shows',['sl-challenge','sl-charity','sl-collab']],
  ['pokimane','Pokimane','A','f',0,'twitch','Just Chatting veteran with a chat that never sleeps',['sl-collab','sl-charity','sl-guest']],
  ['shroud','Shroud','A','m',0,'twitch','Former pro with the cleanest aim on the internet. Plays every new shooter first',['sl-showmatch','sl-collab']],
  ['xqc','xQc','A','m',0,'kick','Reacts to everything, talks faster than chat can read and never logs off. Signed with Kick and took his chat with him',['sl-guest','sl-podcast']],
  ['cleetus-mcfarland','Cleetus McFarland','B','m',0,'youtube','Florida car YouTuber. Burnouts, drag races and his own racetrack',['sl-car','sl-collab']],
  ['valkyrae','Valkyrae','B','f',0,'youtube','YouTube’s biggest gaming streamer and a talk-show regular',['sl-podcast','sl-guest','vc-intro']],
  ['duke-dennis','Duke Dennis','B','m',1,'twitch','AMP member. Started with basketball game videos, now one of the funniest streamers alive',['sl-house-party','sl-collab','vc-hang-out']],
  ['qtcinderella','QTCinderella','B','f',0,'twitch','Bakes on stream and created the Streamer Awards',['sl-challenge','sl-charity']],
  ['chrismd','ChrisMD','B','m',0,'youtube','Football challenges and a charity-match regular',['sl-football','sl-challenge']],
  ['ludwig','Ludwig','B','m',0,'youtube','Former subathon record holder. Runs chess boxing, speedrun races and every odd event you can think of',['sl-showmatch','sl-guest']],
  ['caseoh','CaseOh','B','m',0,'twitch','Horror games, rage and the best reactions on the internet',['sl-collab','sl-guest']],
  ['emiru','Emiru','C','f',0,'twitch','Cosplay, cozy games and art streams. Raids everyone she likes',['sl-guest','vc-hang-out']],
  ['penguinz0','penguinz0','C','m',0,'youtube','Commentary in a perfect monotone. Says what everyone is thinking',['sl-podcast','sl-guest']],
  ['noah-blake','Noah Blake','D','m',0,'twitch','Fifty viewers on a good night. Thinks this is his year',['sl-collab','vc-hang-out']],
  ['priya-dev','Priya Dev','D','f',0,'youtube','Day-in-the-life vlogs, one upload a week',['sl-collab','vc-intro']],
 ]},
 irl:{name:'IRL and the chaos crew',rows:[
  ['fanum','Fanum','B','m',1,'twitch','AMP member and IRL eater. Gets kicked out of somewhere every week',['sl-challenge','sl-meetup']],
  ['ryan-trahan','Ryan Trahan','C','m',0,'youtube','Penny challenges and walking across the country for charity',['sl-challenge','sl-charity']],
  ['tiny-tee','Tiny Tee','C','f',1,'twitch','Hands out free stuff to strangers in Bayfront Park and films the reactions',['sl-meetup','sl-charity']],
  ['clip-king','Clip King','D','m',0,'','Cuts every stream in the city into ten-second clips. Knows everyone',['sl-guest','vc-intro']],
  ['moe-cam','Moe the Cameraman','D','m',1,'','Holds the camera for whoever pays. Has seen everything',['sl-trip','vc-hang-out']],
  ['dash-delgado','Dash Delgado','C','m',0,'twitch','Bikes the MacArthur Causeway at 3 AM for an audience',['sl-challenge','sl-collab']],
  ['gigi-park','Gigi Park','D','f',0,'youtube','Asks strangers awkward questions on Lincoln Road',['sl-collab','vc-date']],
 ]},
 gamers:{name:'Gamers and esports',rows:[
  ['tfue','Tfue','A','m',0,'twitch','Florida’s Fortnite champion. Only streams to win',['sl-showmatch','sl-guest']],
  ['aphmau','Aphmau','B','f',0,'youtube','Builds whole worlds in a block game and tells stories in them',['sl-collab','sl-showmatch']],
  ['coach-ozzy','Coach Ozzy','C','m',1,'','Runs the Friday brackets at Bird Bowl and scouts streamers for tournaments',['sl-showmatch','vc-intro']],
  ['jynxzi','Jynxzi','C','m',0,'twitch','Tactical-shooter screamer with the loudest chat on Twitch',['sl-collab','sl-showmatch']],
  ['nova-reyes','Nova Reyes','C','f',0,'youtube','Game reviews with no sponsors and no mercy',['sl-podcast','sl-guest']],
 ]},
 creators:{name:'Creators and influencers',rows:[
  ['alix-earle','Alix Earle','A','f',0,'','Miami lifestyle creator with get-ready-with-me videos and a podcast',['sl-merch','sl-podcast']],
  ['jay-styles','Jay Styles','B','m',1,'youtube','Fashion hauls and sneaker drops',['sl-merch','sl-brand']],
  ['coco-lux','Coco Lux','B','f',1,'','Model and influencer. Always at the right party',['sl-house-party','vc-date','vc-hang-out']],
  ['keith-lee','Keith Lee','B','m',1,'','Food reviewer. Has eaten at every ventanita from Versailles to Bird Road',['sl-collab','vc-hang-out']],
  ['ari-moon','Ari Moon','C','f',0,'twitch','Design District mural artist who paints live',['sl-collab','vc-intro']],
 ]},
 athletes:{name:'Athletes and fighters',rows:[
  ['jake-paul','Jake Paul','A','m',0,'','YouTuber turned boxer who fights creators and old champions',['sl-fight','sl-talkshow']],
  ['raf-montes','Rafa Montes','A','m',0,'','Ex-pro striker. Plays charity matches and loves a viral goal',['sl-football','sl-celeb-guest']],
  ['noah-lyles','Noah Lyles','B','m',1,'','Olympic sprinter. Races streamers who think they’re fast',['sl-challenge','sl-celeb-guest']],
  ['ksi','KSI','A','m',1,'youtube','Sidemen founder and Misfits Boxing co-owner. Books the creator fight cards',['sl-fight','sl-brand']],
 ]},
 industry:{name:'Managers, agents and brands',rows:[
  ['vera-quinn','Vera Quinn','A','f',0,'','Talent manager. Built three of the city’s biggest streamers',['sl-contract','sl-talkshow','vc-intro']],
  ['milo-hart','Milo Hart','B','m',0,'','Brand partnerships at a big energy-drink company',['sl-brand','sl-merch']],
  ['dana-cross','Dana Cross','B','f',1,'','Platform partnerships. Signs exclusive contracts',['sl-contract','sl-brand']],
  ['otis-reed','Otis Reed','C','m',1,'','Books guests for every podcast and talk show in town',['sl-podcast','sl-talkshow']],
  ['ellie-fox','Ellie Fox','C','f',0,'','Runs the city’s fan meetups and mall tours',['sl-meetup','sl-charity']],
  ['sam-ortega','Sam Ortega','D','m',0,'','Junior agent who will sign anyone with a webcam',['sl-brand','sl-collab']],
 ]},
 locals:{name:'Locals',rows:[
  ['night-cashier','Rudy Ferrer (Bird Bowl)','C','m',0,'','Works the late counter at Bird Bowl. Has banned three streamers and loves the attention',['sl-challenge','vc-hang-out']],
  ['cafecito-lady','Yoli (Versailles Ventanita)','C','f',0,'','Runs the coffee window at Versailles. Your chat adores her',['sl-meetup','vc-hang-out']],
  ['officer-diaz','Officer Diaz','C','m',0,'','Bayfront Park beat cop. Has had enough of cameras',['sl-charity']],
  ['shop-owner','Hector Vidal (Speed Shop)','D','m',1,'','Runs a speed shop by the Homestead track. Builds the cars, never goes on camera',['sl-car','vc-hang-out']],
 ]},
 kick:{name:'Kick streamers',rows:[
  ['adin-ross','Adin Ross','A','m',0,'kick','Kick’s biggest signing. A celebrity on his couch every other week and a chat that never calms down',['sl-guest','sl-podcast','sl-collab']],
  ['trainwreckstv','Trainwreckstv','B','m',0,'kick','Helped start Kick. Talk streams that run from midnight until the sun comes up over the bay',['sl-podcast','sl-guest']],
  ['hikaru','Hikaru','B','m',0,'kick','Chess grandmaster. Speedruns blitz on Kick and roasts every move, his own included',['sl-showmatch','sl-guest']],
  ['lexi-vega','Lexi Vega','D','f',0,'kick','Streams IRL from Ocean Drive on Kick. Three hundred viewers and a mod for every one of them',['sl-collab','vc-hang-out']],
 ]},
};

import {KEEP_POP} from '../classic-vice.js';
import {lookForNpc} from '../../src/classic/vice/npc-looks.mjs';
import {generateRandomCharacter} from '../../src/random-character.mjs';
/** Ids of Popstar celebrities still around in Vice City: every rapper, plus a few pop stars. */
export function keepIds(celebs){return new Set([...celebs.filter(c=>(c.roles||[]).includes('rapper')).map(c=>c.id),...KEEP_POP]);}

// Where each crowd hangs out. A place's crowd is everyone whose crowd lists it.
const HANGOUTS={
 streamers:['club','events','grovehouse','gym','knightcenter','bayfront','edgewater','worldcenter','loandepot'],
 irl:['metromover','bayfront','versailles','vizcaya','crandon','jungleisland','umiami','venetianpool','frost'],
 gamers:['birdbowl','edgewater','knightcenter','versailles','frost','umiami'],
 creators:['designdistrict','club','events','crandon','yacht','grovehouse','speedway'],
 athletes:['gym','crandon','speedway'],
 industry:['worldcenter','knightcenter','events','club','court'],
 locals:['metromover','versailles','police','court','jungleisland','venetianpool','mia'],
 kick:['club','grovehouse','edgewater','knightcenter','yacht'],
 stars:['club','events','crandon','grovehouse','bayfront','yacht','gym'],
};
export const VICE_CROWDS=Object.fromEntries(Object.entries(CROWDS).map(([id,c])=>[id,c.name]));

// A look for each new person, borrowed from a Popstar celebrity who isn't around in Vice City (same build and skin),
// with a different shirt, colours and hair so two people never look alike.
const hash=t=>{let h=2166136261;for(const ch of t)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h;};
const isFemale=l=>l.bodyType===1||l.femaleHairStyle!=null;
function lookFor(key,sex,skin,donors,used){
 const pool=donors.filter(c=>(isFemale(c.look)?'f':'m')===sex&&(c.look.skinTone??0)===skin);
 const h=hash(key);let i=h%pool.length;
 for(let n=0;n<pool.length&&used.has(pool[i].id);n++)i=(i+1)%pool.length;
 used.add(pool[i].id);
 const look={...pool[i].look};
 const v=(h>>>8)%10;
 // Colour variants run 0-9; 10 means none (bare arms, no pants layer), so those stay as they are.
 for(const k of Object.keys(look))if(/Variant$/.test(k)&&look[k]<10)look[k]=(look[k]+v)%10;
 return look;
}

/** Vice City's people as celebrities: {id, name, grade, roles, offers, look, vice, crowd, parody, blurb}.
 * Anyone with a hand-dressed look in src/classic/vice/npc-looks.mjs wears it (so their face, their pose cut-outs in the
 * operation scenes and their body in the city all match); everyone else borrows one. lookFor still runs for everyone,
 * so the borrowed looks don't shuffle when a hand-dressed look is added. The row's skin column wins over the look's. */
export function vicePeople(celebs){
 const keep=keepIds(celebs),donors=celebs.filter(c=>!keep.has(c.id)),used=new Set();
 return Object.entries(CROWDS).flatMap(([crowd,c])=>c.rows.map(([key,name,grade,sex,skin,platform,blurb,offers])=>{
  const borrowed=lookFor(key,sex,skin,donors,used),own=lookForNpc(name)||lookForNpc(key);
  return {id:`vc_${key}`,name,grade,roles:['vice',crowd],offers,look:own?{...own,skinTone:skin}:borrowed,vice:true,crowd,platform,blurb};
 }));
}

/** Who can be in the room at each Vice City place: the crowds that hang out there, plus the stars who stayed. */
export function viceVenues(people,celebs){
 const keep=[...keepIds(celebs)],out={};
 for(const p of people)for(const pl of HANGOUTS[p.crowd]||[])(out[pl]||(out[pl]=[])).push(p.id);
 for(const pl of HANGOUTS.stars)(out[pl]||(out[pl]=[])).push(...keep);
 return out;
}

/** A streamer city's own people (stream-cities/), built the same way as Miami's: rows by crowd, a hand-dressed look
 * when there is one, otherwise a borrowed look. Ids are `<city>_<key>`, crowds `<city>:<crowd>`, so they never land in
 * Miami's rooms; they're in the room only at the places their crowd hangs out in their own city (streamCityVenues). */
export function streamCityPeople(city,celebs){
 return Object.entries(city.people||{}).flatMap(([crowd,c])=>c.rows.map(([key,name,grade,sex,skin,platform,blurb,offers])=>{
  const set=city.looks?.[key],own=typeof set==='object'&&set?set:lookForNpc(name)||lookForNpc(key);
  return {id:`${city.id}_${key}`,name,grade,roles:['vice',crowd],offers,look:own?{...own,skinTone:skin}:everydayLook(`${city.id}:${key}`,sex,skin,typeof set==='number'?set:0,city.hair,city.dress),vice:true,city:city.id,crowd:`${city.id}:${crowd}`,platform,blurb};
 }));
}
// The rig's sequin and chrome fabrics (10 to 13) are stage wear: nobody wears them to the market or the office.
const STAGE_FABRICS=new Set([10,11,12,13]);
/** A look from Popstar's outfit generator (src/random-character.mjs), seeded by the person so it never changes, rolled
 * again until it's in everyday fabrics (and, if the city lists them, one of its hair colours). A city's `looks` can
 * hand-dress someone ({key: rig look}) or skip to a later roll ({key: n}) when a roll doesn't suit them. */
function everydayLook(key,sex,skin,from=0,hair=null,dress=null){
 for(let n=from;;n++){
  let seed=hash(`${key}#${n}`);const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const look=generateRandomCharacter(rng,{bodyType:sex==='f'?1:0,skinTone:skin});
  const ok=!Object.entries(look).some(([k,v])=>/Variant$/.test(k)&&STAGE_FABRICS.has(v))&&(!hair||hair.includes(look.hairColor))&&(!dress||dress(look));
  if(ok||n>from+60)return look;
 }
}
/** Who can be in the room at each of a streamer city's places: its crowds by `hangouts`, plus `hangouts.visitors`
 * ({place: [celebrity ids]}) for people from elsewhere who turn up there. */
export function streamCityVenues(city,people){
 const out={},add=(pl,id)=>{(out[pl]||(out[pl]=[])).includes(id)||out[pl].push(id);};
 for(const p of people)if(p.city===city.id)for(const pl of city.hangouts[p.crowd.slice(city.id.length+1)]||[])add(pl,p.id);
 for(const [pl,ids] of Object.entries(city.hangouts.visitors||{}))for(const id of ids)add(pl,id);
 return out;
}
