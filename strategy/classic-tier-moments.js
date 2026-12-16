// Classic mode: the moment you become an E-list, D-list, C-list, B-list, A-list or S-list celebrity.
//
// Your tier is the average of your three star levels (classic-star.js), so it can move after anything that gives or
// takes XP: a city action, an opportunity, a release, a chart week, a quiet week of fading. Rather than each screen
// checking, the app runs observe() after every change and shows whatever is queued when nothing else is on screen.
//
// State lives in s.tierMoments:
//   best:  the highest tier rank ever reached (0 Unknown, 1 E, 2 D … 6 S). Only beating it is celebrated.
//   now:   the tier rank seen after the last change.
//   queue: moments not yet shown, oldest first: {kind:'up'|'down', rank, from, best, week}.
//   ladder: 2 once ranks count the E-list (saves from before it counted 0 Unknown, 1 D … 5 S).
// A save that predates this starts at its current tier, so nobody is congratulated for a tier they already had.
import {isVice} from './classic-vice.js';
import {artistGrade,GRADES,TIER_NAMES} from './classic-star.js';
import {tweet} from './classic-social.js';

/** What each tier means, by rank (0 Unknown, 1 E … 6 S). The unlocks follow classic-star (who talks to you and who dates
 * you: stars up to two grades above you, dates up to one) and how many fans and photographers know your face. */
export const TIER_INFO=[
 {grade:'—',name:'Unknown',emoji:'🌱',title:'Nobody knows your face yet',unlocks:[]},
 {grade:'E',name:'E-list',emoji:'✨',title:'A few people know your face',
  unlocks:['A few fans now recognise you in the street','Your name is starting to come up around the city']},
 {grade:'D',name:'D-list',emoji:'🗣️',title:'People are starting to know your name',
  unlocks:['The first photographers start taking your picture','Bigger stars start to notice you around the city']},
 {grade:'C',name:'C-list',emoji:'📸',title:'You\'re a name people drop',
  unlocks:['A-list stars will now talk to you without an introduction','B-list stars will now go on dates with you','More fans and paparazzi know your face']},
 {grade:'B',name:'B-list',emoji:'🌟',title:'You\'re a real celebrity now',
  unlocks:['Even S-list legends will talk to you now','A-list stars will now go on dates with you','Bigger names call with bigger offers']},
 {grade:'A',name:'A-list',emoji:'👑',title:'You\'re one of the biggest stars around',
  unlocks:['S-list legends will now go on dates with you','The paparazzi follow you everywhere','The biggest stars call you as an equal']},
 {grade:'S',name:'S-list',emoji:'💎',title:'You\'re a legend',
  unlocks:['Nobody is out of your reach any more','The biggest crowds and the most press of anyone','Every room you walk into is yours']},
];
export const MAX_RANK=TIER_INFO.length-1;

/** Your tier as a rank: 0 Unknown, 1 E-list, 2 D-list … 6 S-list. */
export function tierRank(s){if(!s?.star?.xp)return 0;return Math.max(0,GRADES.indexOf(artistGrade(s)));}
export const LADDER=2;
/** "You are now a B-list celebrity". */
// Whole sentences (not a stray 'n'), so each article form has its own translation.
export const headline=rank=>rank>0?(/^[AES]/.test(TIER_INFO[rank].name)?`You are now an ${TIER_INFO[rank].name} celebrity`:`You are now a ${TIER_INFO[rank].name} celebrity`):'You are back to Unknown';

const NEWS=[null,
 ['Local Buzz','{name} is officially an E-list celebrity. Keep an eye on this one.'],
 ['Local Buzz','{name} is officially a D-list celebrity. Remember where you heard it first.'],
 ['Star Watch','{name} has made the C-list. Industry insiders say the calls are getting bigger.'],
 ['Page Six','{name} is officially B-list. Every party in town wants them on the guest list.'],
 ['Pop Crave','{name} is now an A-list celebrity. One of the biggest stars in the world right now.'],
 ['Pop Base','{name} has reached S-list status. A true legend of this era.'],
];
// In the Realms the word goes round by town criers, the Daily Prophet and the Citadel's ravens, not the pop accounts.
const VICE_NEWS=[null,
 ['The Bree Town Crier','{name} is officially an E-list name in Bree. Barliman Butterbur says remember where you heard it first.'],
 ['The Bree Town Crier','{name} is officially D-list. The tales are reaching Archet and Staddle now.'],
 ['The Novigrad Town Crier','{name} has made the C-list. The noble houses are sending letters.'],
 ['Rita Skeeter, The Daily Prophet','{name} is officially B-list. Every lord with a hall wants them at the high table.'],
 ['Ravens from the Citadel','{name} is now A-list. The maesters say no sword in this age has been sung about more.'],
 ['Ravens from the Citadel','{name} has reached S-list. Every bard from Winterfell to Cair Paravel sings the name.'],
];
function announce(s,rank){
 const news=isVice(s.star?.city||'vicecity')?VICE_NEWS:NEWS;
 if(!s.social?.tweets||!news[rank])return;
 const [author,line]=news[rank];
 tweet(s,author,line.replace('{name}',s.player?.name||'You'),{verified:true,fans:1000000*rank});
}

function stateOf(s){
 const rank=tierRank(s);
 const tm=s.tierMoments;
 if(!tm||typeof tm.best!=='number'){s.tierMoments={best:rank,now:rank,queue:[],ladder:LADDER};return null;}
 if(tm.ladder!==LADDER){
  // Saved before the E-list: every rank above Unknown moves up one, since a D-list save is still D-list.
  const up=r=>typeof r==='number'&&r>0?r+1:r;
  tm.best=up(tm.best);tm.now=up(tm.now);
  for(const m of Array.isArray(tm.queue)?tm.queue:[]){m.rank=up(m.rank);m.from=up(m.from);m.best=up(m.best);}
  tm.ladder=LADDER;
 }
 tm.queue=Array.isArray(tm.queue)?tm.queue:[];
 if(typeof tm.now!=='number')tm.now=tm.best;
 return tm;
}

/** Call after every change to the game. Queues a moment when the tier moves and returns it, else null.
 * A new best is celebrated once; falling back is a small note; climbing back to a tier you've had before is quiet. */
export function observe(s){
 const tm=stateOf(s);if(!tm)return null;
 const rank=tierRank(s),from=tm.now;let moment=null;
 if(rank>tm.best){
  // Jumping two tiers at once is one moment, for the higher tier. An unseen fall note no longer applies.
  const earlier=tm.queue.find(m=>m.kind==='up');
  tm.queue=tm.queue.filter(m=>m.kind!=='up'&&m.kind!=='down');
  moment={kind:'up',rank,from:earlier?earlier.from:Math.min(from,tm.best),best:rank,week:s.week??0};
  tm.queue.push(moment);tm.best=rank;announce(s,rank);
 }else if(rank<from){
  const earlier=tm.queue.find(m=>m.kind==='down');
  tm.queue=tm.queue.filter(m=>m.kind!=='down');
  moment={kind:'down',rank,from:earlier?earlier.from:from,best:tm.best,week:s.week??0};
  tm.queue.push(moment);
 }else if(rank>from){
  // Back up to a tier you've held before: drop the fall note if it hasn't been shown yet, but don't celebrate again.
  const down=tm.queue.find(m=>m.kind==='down');
  if(down){if(rank>=down.from)tm.queue=tm.queue.filter(m=>m!==down);else down.rank=rank;}
 }
 tm.now=rank;
 return moment;
}

/** The next moment to show, with its words, or null. */
export function pending(s){
 const m=s?.tierMoments?.queue?.[0];if(!m)return null;
 const info=TIER_INFO[m.rank]||TIER_INFO[0];
 return {...m,...info,headline:headline(m.rank),fromName:(TIER_INFO[m.from]||TIER_INFO[0]).name,bestName:(TIER_INFO[m.best]||TIER_INFO[0]).name,
  skipped:m.kind==='up'?Math.max(0,m.rank-m.from-1):0};
}
/** Marks the moment at the front of the queue as shown. */
export function dismiss(s){const q=s?.tierMoments?.queue;if(q?.length)q.shift();return s;}
export {TIER_NAMES};
