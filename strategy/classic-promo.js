// Classic mode: scheduled releases, and promoting them in the city.
//
// A finished single, album or video can come out now, or be scheduled 1 to 6 weeks ahead. It comes out by itself
// at the start of that week (releaseScheduled, called from nextWeek), so you have the whole release week to promote it.
// "What you're promoting" (promoFocus) is the project in its release week, else the soonest one scheduled, else the
// newest one out in the last two weeks. You can pin a different one from its page.
//
// Some place actions are promo (PROMO_MOVES). Before release (and in the release week) they add launch push: the
// same `p.hype` that lifts release-week sales (classic-market.js). After the release week a single gets buzz streams
// instead, the way a live TV performance does, because push no longer matters once week 1 is counted. Each action
// counts once per project at full size, a repeat at half, then nothing.
import {internals as I,findPackage,releaseTrack,releaseAlbum,releaseVideo,weeksLeft,tvPerformanceStreams} from './classic.js';
import {addBuzz,pushEffect,launchLift} from './classic-market.js';
import {weekLabel} from './classic-dates.js';
import {PROMO_MOVES,NEW_PROMO_MOVES} from './classic-promo-moves.js';

export const SCHEDULE={min:1,max:6,announceWeeks:3,announceBonus:20};
export const PROMO_SIZE={small:15,medium:30,big:60};
const BUZZ_SHARE={small:.25,medium:.5,big:1};
const REPEAT=[1,.5,0];
/** Weeks after its release week that a project can still be promoted. */
export const PROMO_WINDOW=2;
const KINDS=['Studio Recording','Album','Video Shoots'];
const KIND_WORD={'Studio Recording':'single','Album':'album','Video Shoots':'video'};

export {PROMO_MOVES,NEW_PROMO_MOVES};
export const isPromoMove=id=>!!PROMO_MOVES[id];
/** A promo-only action shows on its place only while it can do something for a release (or already did). */
export const promoHidden=(s,m,songId)=>!!PROMO_MOVES[m.id]?.only&&!promoFor(s,m.id,songId);

// ---- scheduling ----
const isScheduled=p=>Number.isInteger(p?.releaseOn);
/** Your scheduled projects, soonest first. */
export const scheduledReleases=s=>s.packages.unreleased.filter(isScheduled).sort((a,b)=>a.releaseOn-b.releaseOn);
/** When a scheduled project comes out, in the game's own words ("the 3rd week of March"). */
export const releaseLabel=(s,p)=>isScheduled(p)?weekLabel(s,p.releaseOn):null;
/** The weeks you can schedule a project for, with what each is called. */
export function scheduleWeeks(s){
 const out=[];for(let w=SCHEDULE.min;w<=SCHEDULE.max;w++)out.push({weeks:w,week:s.week+w,label:weekLabel(s,s.week+w),announce:w>=SCHEDULE.announceWeeks});
 return out;
}
/** Why a project can't be scheduled `weeks` from now, or null. */
export function scheduleBlock(s,p,weeks){
 if(!p||p.isReleased)return 'It\'s already out.';
 if(!KINDS.includes(p.type))return 'Only singles, albums and videos can be scheduled.';
 if(!Number.isInteger(weeks)||weeks<SCHEDULE.min||weeks>SCHEDULE.max)return `Pick a week ${SCHEDULE.min} to ${SCHEDULE.max} weeks from now.`;
 const left=weeksLeft(s,p);
 if(left>weeks)return `“${p.name}” is still ${p.type==='Video Shoots'?'being shot':'in the studio'}. Pick a week at least ${left} weeks out.`;
 if(p.type==='Album'){
  const kids=(p.childPackageIds||[]).map(id=>findPackage(s,id)).filter(Boolean);
  if(!kids.length)return 'Add songs to this album first.';
  const slow=kids.find(c=>!c.isReleased&&weeksLeft(s,c)>weeks);
  if(slow)return `“${slow.name}” is still in the studio. Pick a week at least ${weeksLeft(s,slow)} weeks out.`;
  if(p.rollout==='singles'&&!kids.some(c=>c.isReleased||(isScheduled(c)&&c.releaseOn<s.week+weeks)))return 'Singles first: release or schedule a single from this album to come out before it.';
 }
 return null;
}
/** Puts a project on the calendar. Scheduling it 3 or more weeks ahead counts as announcing it: a little push. */
export function scheduleRelease(s,id,weeks){
 I.active(s);const p=I.getPackage(s,id),block=scheduleBlock(s,p,weeks);if(block)I.fail(block);
 p.releaseOn=s.week+weeks;
 let announced=0;
 if(weeks>=SCHEDULE.announceWeeks&&!p.announced){p.announced=true;announced=SCHEDULE.announceBonus;addPush(s,p,announced);}
 const label=releaseLabel(s,p);
 return {week:p.releaseOn,label,announced,text:`“${p.name}” comes out ${label}.${announced?' You announced it early, so fans are already counting down.':''}`};
}
/** Takes a project off the calendar. Push it already has stays. */
export function unscheduleRelease(s,id){
 I.active(s);const p=I.getPackage(s,id);if(!isScheduled(p))I.fail('It isn\'t scheduled.');
 delete p.releaseOn;if(s.promo?.focus===id)s.promo.focus=null;
 return {text:`“${p.name}” is off the calendar. Release it whenever you're ready.`};
}
const ORDER={'Studio Recording':0,'Album':1,'Video Shoots':2};
/** At Next Week: everything scheduled for the new week comes out. Songs first, so an album's single can lead it. */
export function releaseScheduled(s,result){
 const due=scheduledReleases(s).filter(p=>p.releaseOn<=s.week).sort((a,b)=>ORDER[a.type]-ORDER[b.type]),out=[];
 for(const p of due){
  if(p.isReleased||!s.packages.unreleased.includes(p))continue;
  try{(p.type==='Album'?releaseAlbum:p.type==='Video Shoots'?releaseVideo:releaseTrack)(s,p.id);out.push({id:p.id,name:p.name,type:p.type});}
  catch(e){delete p.releaseOn;I.note(s,`“${p.name}” couldn't come out as planned. ${e.message}`);}
 }
 if(result)result.scheduledReleases=out;
 return out;
}

// ---- what you're promoting ----
const recent=s=>s.packages.released.filter(p=>KINDS.includes(p.type)&&s.week-(p.releaseWeek??-99)<=PROMO_WINDOW).sort((a,b)=>(b.releaseWeek??0)-(a.releaseWeek??0));
/** Every project you could be promoting right now. */
export function promoCandidates(s){return [...s.packages.released.filter(p=>KINDS.includes(p.type)&&(p.weeksOut||0)===0&&p.releaseWeek===s.week),...scheduledReleases(s),...recent(s).filter(p=>p.releaseWeek!==s.week)];}
/** The project your promo points at, or null. */
export function promoFocus(s){
 const list=promoCandidates(s);if(!list.length)return null;
 return (s.promo?.focus&&list.find(p=>p.id===s.promo.focus))||list[0];
}
/** Pin a project as the one you're promoting. */
export function setPromoFocus(s,id){
 if(!promoCandidates(s).some(p=>p.id===id))I.fail('Schedule it first, then you can promote it.');
 s.promo={...(s.promo||{}),focus:id};
 return {text:`You're promoting “${findPackage(s,id).name}” now.`};
}
/** Where a project is in its release: pre, release (its release week), post (just after), or null. */
export function phaseOf(s,p){
 if(!p)return null;
 if(!p.isReleased)return 'pre';
 if((p.weeksOut||0)===0)return 'release';
 return s.week-(p.releaseWeek??-99)<=PROMO_WINDOW?'post':null;
}

// ---- a promo action ----
function addPush(s,p,amount){
 p.hype=(p.hype||0)+amount;
 if(p.type==='Album')for(const id of p.childPackageIds||[]){const c=findPackage(s,id);if(c&&!c.isReleased)c.hype=(c.hype||0)+Math.floor(amount*.5);}
 // Pushing a lead single gets its scheduled album talked about too.
 if(p.type==='Studio Recording')for(const a of s.packages.unreleased)if(a.type==='Album'&&isScheduled(a)&&a.childPackageIds.includes(p.id))a.hype=(a.hype||0)+Math.floor(amount*.25);
}
/** What a place action would do for a release right now, or null if it does nothing for one. */
export function promoFor(s,moveId,songId){
 const tag=PROMO_MOVES[moveId];if(!tag)return null;
 const p=tag.song?(songId?findPackage(s,songId):null):promoFocus(s);
 if(!p||!p.isPlayerPackage||(tag.types&&!tag.types.includes(p.type)))return null;
 const phase=phaseOf(s,p);if(!phase)return null;
 if(tag.lead&&!(phase==='pre'&&isScheduled(p)&&p.releaseOn-s.week>=tag.lead))return null;
 const w=tag.when,song=p.type==='Studio Recording';
 const kind=phase==='pre'?(w.includes('pre')?'push':null)
  :phase==='release'?(w.includes('release')||w.includes('pre')?'push':w.includes('post')&&song?'buzz':null)
  :(w.includes('post')&&song?'buzz':null);
 if(!kind)return null;
 const times=p.promoDone?.[moveId]||0,factor=REPEAT[Math.min(times,REPEAT.length-1)];
 const base={id:p.id,name:p.name,type:p.type,word:KIND_WORD[p.type],kind,size:tag.size};
 if(!factor)return {...base,spent:true,effect:`Already done for “${p.name}”`};
 if(kind==='push'){const amount=Math.round(PROMO_SIZE[tag.size]*factor);return {...base,amount,effect:pushEffect(p,amount)};}
 const streams=Math.round(tvPerformanceStreams(s,p)*BUZZ_SHARE[tag.size]*factor);
 return {...base,streams,effect:`about ${streams.toLocaleString('en-US')} extra streams`};
}
/** After a promo action: it lands on the release. Returns what it did (for the result screen), or null. */
export function applyPromo(s,moveId,songId){
 const r=promoFor(s,moveId,songId);if(!r||r.spent)return null;
 const p=findPackage(s,r.id);
 p.promoDone={...(p.promoDone||{}),[moveId]:(p.promoDone?.[moveId]||0)+1};
 if(r.kind==='push')addPush(s,p,r.amount);
 else addBuzz(s,p,'tv',r.streams,'People heard you talk about it');
 return {...r,total:r.kind==='push'?launchLift(p):null};
}
/** One line on a promo result: what it did for the release. */
export function promoLine(r){
 if(!r)return '';
 // Vice City's pushes carry their own line (classic-op-push.js).
 if(r.line)return r.line;
 return r.kind==='push'?`It gets people talking about “${r.name}”: ${r.effect}.`:`“${r.name}” picks up ${r.effect}.`;
}
