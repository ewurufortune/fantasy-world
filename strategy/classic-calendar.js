// Classic mode: when things happen. Most calls are for a set night in a set week, from this week to three weeks out,
// and a deal with several steps (a showmance's dates, re-record sessions) books every step up front, a week or more
// apart. A booking can only be taken in its week. Two bookings on the same night don't block each other: if you have
// the energy you can do both, one after the other. Only a night you're on stage with a tour rules a booking out. You
// can ask to move a booking once, which costs a little goodwill, and not everyone says yes.
import {internals as I} from './classic.js';
import {weekLabel,nightLabel} from './classic-dates.js';

export const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const SHORT_DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
// Nights out, gigs and dates pile up at the end of the week, so that's where busy nights happen.
export const NIGHT_WEIGHTS=[.06,.07,.09,.16,.24,.28,.10];
/** How far ahead a call is for (weeks from the week it comes in, with its chance). 0 is this week, any time. */
export const CALL_LEADS=[[0,.2],[1,.4],[2,.28],[3,.12]];
/** How far ahead a storyline's first booking is, once you say yes. */
export const STORY_LEADS=[[1,.55],[2,.35],[3,.1]];
/** The gap between one step of a deal and the next. */
export const STEP_GAPS=[[1,.5],[2,.4],[3,.1]];
/** Tour shows are the last nights of the week: one show is Saturday, two are Friday and Saturday, three add Thursday. */
const TOUR_NIGHTS=[[5],[4,5],[3,4,5]];
// Bookings run by the court or the city don't move.
const FIXED=new Set(['tellall-hearing','biopic-hearing','dna-test','tax-audit','honours-ceremony']);
export const MOVE_REFUSE_ODDS=.4;

/** The week's count from the start (the first week is 1). Not for the player: show weekLabel from classic-dates.js. */
export const weekNumber=w=>w+1;
// Rolls on a side stream, so dating offers never changes the rest of a seeded game.
function side(s){const st=s.star;if(!st.cal||!Number.isFinite(st.cal.rng))st.cal={rng:((s.rng??1)^0x51ed270b)>>>0};return st.cal;}
export const roll=s=>I.rng(side(s));
function weighted(s,list){let r=roll(s)*list.reduce((t,x)=>t+x[1],0);for(const [v,w] of list){r-=w;if(r<0)return v;}return list[list.length-1][0];}
export const rollLead=(s,list=CALL_LEADS)=>weighted(s,list);
/** A night in the week, avoiding `avoid` (a set of day indexes) when it can. */
export function rollNight(s,avoid=new Set()){
 const open=NIGHT_WEIGHTS.map((w,d)=>[d,avoid.has(d)?0:w]).filter(x=>x[1]>0);
 return weighted(s,open.length?open:NIGHT_WEIGHTS.map((w,d)=>[d,w]));
}
/** Sets an offer for a night: it can only be taken that week, and runs out when the week does. */
export function dateOffer(o,on,day){o.on=on;o.day=day;o.expires=on+1;return o;}
export const isDated=o=>o?.on!=null&&o?.day!=null;
/** Still ahead: it's for a later week than this one. */
export const isUpcoming=(s,o)=>isDated(o)&&o.on>s.week;

/** "this Saturday", "next Friday (2nd week of March)", "Saturday, 3rd week of March, in 3 weeks", or for an open one,
 * "this week or next". Week names come from classic-dates.js. */
export function whenText(s,o){
 if(!isDated(o)){const left=Math.max(0,(o?.expires??s.week+2)-s.week);return left>1?'this week or next':'this week only';}
 const day=DAYS[o.day],gap=o.on-s.week;
 if(gap<=0)return `this ${day}`;
 if(gap===1)return `next ${day} (${weekLabel(s,o.on)})`;
 return `${day}, ${weekLabel(s,o.on)}, in ${gap} weeks`;
}
/** Short label for a card: "This week · Sat", "Sat, 2nd week of March", "This week or next". */
export function whenLabel(s,o){
 if(!isDated(o))return Math.max(0,(o?.expires??s.week+2)-s.week)>1?'This week or next':'This week only';
 return o.on<=s.week?`This week · ${SHORT_DAYS[o.day]}`:nightLabel(s,o.on,o.day);
}

/** How far off it is, in plain words for a glance: "This week", "In 1 week", "In 3 weeks". An open one reads
 * "This week or next". No dates: the calendar's grid shows the night. */
export function relativeWhen(s,o){
 if(!isDated(o))return Math.max(0,(o?.expires??s.week+2)-s.week)>1?'This week or next':'This week';
 const gap=o.on-s.week;
 return gap<=0?'This week':`In ${gap} week${gap>1?'s':''}`;
}

// ---- tour nights ----
function showsOf(s,p){
 if(p.sales?.shows?.length)return p.sales.shows;
 const per=Math.max(1,p.tourIntensity||1),start=(p.releaseWeek??s.week)+Math.max(1,p.leadWeeks||1);
 return (p.venues||[]).map((v,i)=>({venue:v.name,week:start+Math.floor(i/per),status:v.hasHappened?'played':'on sale'}));
}
/** The nights you're on stage in a week: [{day,tour,venue}]. */
export function tourNights(s,week){
 const out=[];
 for(const p of s.packages?.released||[]){
  if(p.type!=='Promotional Tours'||p.isFinished)continue;
  const shows=showsOf(s,p).filter(x=>x.week===week&&x.status!=='played');
  const nights=TOUR_NIGHTS[Math.min(2,Math.max(0,shows.length-1))]||[];
  shows.slice(0,3).forEach((x,i)=>out.push({day:nights[i],tour:p.name,venue:x.venue}));
 }
 return out;
}

// ---- clashes ----
/** What else is on the same night as `o`: other bookings and tour shows. [{kind,key?,title,booked?}] */
export function clashesFor(s,o,titleOf=x=>x.id){
 if(!isDated(o))return [];
 const offers=s.star.offers.filter(x=>x!==o&&x.key!==o.key&&!x.clashed&&isDated(x)&&x.on===o.on&&x.day===o.day).map(x=>({kind:'offer',key:x.key,title:titleOf(x),booked:!!(x.booked||x.story)}));
 const shows=tourNights(s,o.on).filter(n=>n.day===o.day).map(n=>({kind:'tour',title:`${n.tour} at ${n.venue}`}));
 return [...shows,...offers];
}
/** You're on stage that night: showing up anywhere else is out. */
export const onStage=(s,o)=>isDated(o)?tourNights(s,o.on).find(n=>n.day===o.day)||null:null;
/** Streamer Life has no same-night lockout: if you have the energy, you can show up to every booking that night,
 * one after another. Your energy is the only limit. Kept so older callers still get a list (always empty). */
export function settleNight(){return [];}

/** Can it move? Court dates and ceremonies can't, nor anything moved once. */
export function moveBlock(s,o){
 if(!isDated(o))return 'There\'s no set night to move.';
 if(o.moved)return 'It\'s already been moved once.';
 if(FIXED.has(o.id))return 'The court sets that date. It doesn\'t move.';
 return null;
}
/** A night one to two weeks later than the booking, clear of anything else you've got if possible. */
export function laterNight(s,o){
 const on=Math.max(s.week,o.on)+1+(roll(s)<.5?0:1);
 const taken=new Set([...s.star.offers.filter(x=>x!==o&&isDated(x)&&x.on===on).map(x=>x.day),...tourNights(s,on).map(n=>n.day)]);
 return {on,day:rollNight(s,taken)};
}
