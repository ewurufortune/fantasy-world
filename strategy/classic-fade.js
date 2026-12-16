// Classic mode: fading when you go quiet, ported from Essential Popstar 2.5 (server/stats/fade.js, PoppyFade.cs).
// A star who stops making moves slowly drops out of the conversation. A big move is anything that earns Renown or
// Patronage XP, a release, or a show on tour. After one quiet week your manager warns you; from the second quiet week
// in a row, every quiet week takes XP off: more at the top. Renown fades fastest, Patronage slower, Gracefulness barely
// at all. A stat never drops more than one tier below the best tier it reached.
// 2.5 counted idle days (a week of grace, the warning two days before); Classic counts weeks, so each quiet week
// takes seven of 2.5's daily losses.
// Mystique: a star can choose to keep a low profile (setLowProfile). Then saying no to the press, an interview, a
// cover, a talk show, a red carpet, counts as a move: people read the silence as a choice, not as a career going cold.
import {STAT_IDS,levelFor,tierAt,xpForLevel} from './classic-star.js';
import {mail} from './classic-career.js';
import {logPath,featureOn} from './classic-path-log.js';

featureOn('mystique');
/** The asks a low-profile star turns down on purpose: interviews, covers, talk shows, cameras and red carpets. */
export const PRESS_OFFERS=['radio-interview','magazine-cover','cover-story','tv-appearance','interview-special','guest-appearance','panel','reality-offer','documentary-offer','paid-exclusive','red-carpet-invite','late-show'];
const pressPasses=s=>PRESS_OFFERS.reduce((t,id)=>t+(s.star?.done?.[`pass:${id}`]||0),0);
/** Is the star keeping a low profile? */
export const lowProfile=s=>!!s.star?.fade?.lowProfile;
/** Turns the low profile on or off. Turning it on is the Mysterious recluse's choice (mystique.on). Returns {on,text}. */
export function setLowProfile(s,on){
 if(!s.star)return {on:false,text:''};
 const f=ensureFade(s),was=!!f.lowProfile;f.lowProfile=!!on;
 if(on&&!was){f.press=pressPasses(s);logPath(s,'mystique.on');}
 return {on:!!on,text:on?'🕶️ You\'re keeping a low profile. When you turn down an interview, a cover or a talk show, people see a choice, not a career going quiet.':'📸 You\'re back in public. Quiet weeks count against you again.'};
}

export const GRACE_WEEKS=1;
export const DAYS_PER_WEEK=7;
const DAILY_LOSS_BY_TIER=[4,12,25,45,70];
const RATE={fame:1,celebrity:.6,starQuality:.15};
const ACTIVE=['fame','celebrity'];
// The first level of each world tier (D, which includes Unknown and E-list, then C, B, A, S).
// Worked out on first use: classic-star.js may still be loading when this module runs (classic -> fade -> career -> classic).
let TIER_START=null;
const tierStart=()=>TIER_START||(TIER_START=[0,1,2,3,4].map(t=>{let l=1;while(l<10&&tierAt(l)<t)l++;return l;}));
export const STAT_NAMES={fame:'Renown',celebrity:'Patronage',starQuality:'Gracefulness'};

/** The least XP a stat can fade to: the start of the tier below the best tier it reached. */
export const floorFor=peakLevel=>xpForLevel(tierStart()[Math.max(0,tierAt(peakLevel)-1)]);
/** XP a stat loses in one quiet week at this much XP. */
export const weeklyLoss=(stat,xp)=>Math.round(DAILY_LOSS_BY_TIER[tierAt(levelFor(xp))]*(RATE[stat]??0)*DAYS_PER_WEEK);

function ensureFade(s){
 const st=s.star;
 if(!st.fade){
  st.fade={quiet:0,warned:false,xp:{},peak:{}};
  for(const id of ACTIVE)st.fade.xp[id]=st.xp[id]||0;
 }
 for(const id of STAT_IDS)st.fade.peak[id]=Math.max(st.fade.peak[id]||1,levelFor(st.xp[id]||0));
 return st.fade;
}
/** The stats that would lose XP in a quiet week now. */
function losing(s){const f=s.star.fade;return STAT_IDS.filter(id=>{const xp=s.star.xp[id]||0,peak=Math.max(f.peak?.[id]||1,levelFor(xp));return xp>floorFor(peak)&&weeklyLoss(id,xp)>0;});}

/** Was last week a big move? XP gained since the last check, something released, or a show played. */
function busyWeek(s,result,f){
 const week=s.week-1;
 if(ACTIVE.some(id=>(s.star.xp[id]||0)>(f.xp[id]||0)))return true;
 if(f.lowProfile&&pressPasses(s)>(f.press||0))return true;
 if((s.packages?.released||[]).some(p=>p.releaseWeek===week))return true;
 return !!result?.shows?.length;
}

/** Next Week: count the quiet weeks and take off whatever fading is due. */
export function fadeWeek(s,result={}){
 if(!s.star)return result;
 const st=s.star,f=ensureFade(s);
 if(busyWeek(s,result,f)){f.quiet=0;f.warned=false;}
 else f.quiet++;
 const fading=[];
 if(f.quiet>GRACE_WEEKS){
  const lost=[],drops=[];
  for(const id of STAT_IDS){
   const xp=st.xp[id]||0,floor=Math.min(xp,floorFor(f.peak[id]||1)),after=Math.max(floor,xp-weeklyLoss(id,xp));
   if(after<xp){lost.push({stat:id,amount:xp-after});if(levelFor(after)<levelFor(xp))drops.push({stat:id,level:levelFor(after)});st.xp[id]=after;}
  }
  if(lost.length){
   result.fade={quiet:f.quiet,lost,drops};
   if(drops.length)mail(s,'Your manager','People are forgetting you',`It's been ${f.quiet} quiet weeks. ${drops.map(d=>`${STAT_NAMES[d.stat]} slipped to level ${d.level}`).join(', ')}. ${f.lowProfile?'Mystique only works if people can see you saying no. Turn down an interview or a cover, or put something out.':'Get out there: do something, release something, play a show.'}`);
  }
 }else if(f.quiet===GRACE_WEEKS&&!f.warned&&losing(s).length){
  f.warned=true;result.fade={quiet:f.quiet,warning:true,lost:[],drops:[]};
  if(f.lowProfile)mail(s,'Your manager',"Quiet, or gone?",'I know the low profile is the plan, and I like it. But nobody saw you turn anything down this week, so it looks like nobody asked. Say no to an interview or a cover, out loud, so people know the silence is yours. One more week like this and your Renown starts to slip.');
  else mail(s,'Your manager',"It's gone quiet",'Nobody has seen you do anything this week. One more quiet week and people start to forget you, and your Renown starts to slip. Get out there and do something.');
 }
 for(const id of ACTIVE)f.xp[id]=st.xp[id]||0;
 f.press=pressPasses(s);
 return result;
}

/** For the star screen: quiet weeks so far, whether fading has started, and the stats losing XP. Reads the save without changing it. */
export function fadeStatus(s){
 const f=s.star?.fade,low=!!f?.lowProfile;
 // A big move this week already resets the count, and so does turning down the press while you keep a low profile.
 if(!f||ACTIVE.some(id=>(s.star.xp[id]||0)>(f.xp?.[id]||0))||(low&&pressPasses(s)>(f.press||0)))return {quiet:0,warn:false,fading:false,weeksLeft:GRACE_WEEKS+1,stats:[],lowProfile:low};
 return {quiet:f.quiet,warn:f.quiet>=GRACE_WEEKS,fading:f.quiet>GRACE_WEEKS,weeksLeft:Math.max(0,GRACE_WEEKS+1-f.quiet),stats:f.quiet>=GRACE_WEEKS?losing(s):[],lowProfile:low};
}
