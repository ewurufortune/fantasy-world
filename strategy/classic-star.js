// Classic mode: the star system from Essential Popstar 2.5 (Poppywood's server/stats engine, ported to C# there as
// PoppyStats.cs, PoppyLove.cs and PoppyPeople.cs). The text, XP, chances, costs and pay come from
// classic-data/star.js, which scripts/export-star-data.mjs copies out of 2.5.
//
// Three stats, Renown, Patronage and Gracefulness, each level 1 to 10 from XP. Your tier is the average level read as
// — (Unknown), E, D, C, B, A or S. Actions happen at places on the city map and cost energy instead of game hours; each
// can bring an opportunity. Someone in the room makes theirs on the spot; everyone else calls, and their calls arrive
// when you press Next Week. Opportunities happen at a place on the map and last until the end of the following week.
import {logPath} from './classic-path-log.js';
import * as Promo from './classic-promo.js';
import {NEW_PROMO_MOVES} from './classic-promo-moves.js';
import {internals as I} from './classic.js';
import {STAR} from './classic-data/star.js';
import {ORIGINS,ORIGIN_LEAN} from './classic-data/career-paths.js';
import {LOVE} from './classic-data/love.js';
import * as Love from './classic-love.js';
import {CITIES,cityOf,city,placeIn,cityText,DEFAULT_CITY,UNIQUE_PLACES,CITY_MOVES,CITY_OPPORTUNITIES,STREAM_OPPORTUNITIES,uniquePlace,baseOf,placeInCity,isPrivate} from './classic-cities.js';
import {DRAMA} from './classic-data/drama.js';
import {namedContact} from './classic-contact-names.js';
import * as Drama from './classic-drama.js';
import * as Stories from './classic-stories.js';
import * as Word from './classic-word.js';
import {FOLLOWUPS,FOLLOWUP_KIT} from './classic-data/followups.js';
import {residenceOf} from './classic-travel.js';
import * as Cal from './classic-calendar.js';
import * as Label from './classic-label.js';
import {weekLabel,WeekLabel} from './classic-dates.js';
import {scaleActions,scaleMoves,scaleOpportunities,moveRestWeeks,standingPay,standingCost} from './classic-economy.js';
import * as Luck from './classic-luck.js';
import {WINDFALL_OPPS} from './classic-data/windfalls.js';
import {LEGACY_OPPS,LEGACY_STORY_OPPS} from './classic-data/legacy-offers.js';
import * as Legacy from './classic-legacy.js';
import * as Ev from './classic-event.js';
import {SPEECH_MOVES,pendingSpeech,giveSpeech} from './classic-award-shows.js';
import * as Wellness from './classic-wellness.js';
import {SOCIAL_OPPS,SERIES_OPPS} from './classic-data/social-posts.js';
import * as Socials from './classic-socials.js';
import * as Features from './classic-features.js';
import {applyFeatureNames} from './classic-data/feature-offers.js';
import {VICE_MOVES,VICE_OPPORTUNITIES,VICE_VENUES,STREAM_CITY_VENUES,STREAM_PEOPLE,VICE_WEEK_CALLS,VICE_OP_LEADS,VICE_PUSH_CALLS,VICE_OP_WHY} from './classic-data/vice-city.js';
import * as Push from './classic-op-push.js';
import * as Feats from './classic-feats.js';
import {VICE,POPSTAR_PLACES,inViceWorld,isVice,streamCity} from './classic-vice.js';
import {recordMoved} from './classic-ledger.js';
import * as Stream from './classic-stream.js';
import * as Deals from './classic-stream-deals.js';
import {pelicansReady} from './classic-pelicans.js';
export {STAR};
export {CITIES,city,cityOf,cityText,flyTo,UNIQUE_PLACES,uniquePlace,baseOf,roomOf} from './classic-cities.js';

export const STAT_IDS=STAR.stats.map(x=>x.id);
// TIERS are the five tiers the world is built on (celebrities, offers, happenings, places): D up to S. Your own grade
// adds two steps below them: — (Unknown) and E-list, a rung before D-list. E counts as D tier for the world.
export const TIERS=STAR.tiers;
export const GRADES=['—','E',...STAR.tiers];
export const TIER_NAMES={'—':'Unknown',E:'E-list',D:'D-list',C:'C-list',B:'B-list',A:'A-list',S:'S-list'};
// The words for each stat's grade, lowest to highest (one per GRADES entry).
export const STAT_WORDS={
 fame:['Unknown','Noticed','Local','Rising','Known','Famous','Household name'],
 celebrity:['Nobody','Plus-one','Scene regular','Socialite','Tabloid fixture','A-lister','Icon'],
 starQuality:['Raw','Green','Developing','Skilled','Polished','Elite','Generational'],
};
export const PLACES=STAR.places;
// Places read in the city the player is in (set whenever the star state is touched, see ensureStar).
let HERE=DEFAULT_CITY;
/** Text read in the city you're in: 2.5's Velour is that city's own club (see cityText). */
export const here=text=>cityText(HERE,text);
// A place by id: one of the eleven, read in the city you're in, or a city's own place (wherever it is).
export const place=id=>uniquePlace(id)||placeIn(HERE,PLACES.find(p=>p.id===id));
/** The places on the map of the city you're in: the eleven under the city's names, then the city's own. */
// Vice City has no record label, arena, studio, film lot or airport (classic-vice.js). Everything else is open from day one.
export function placesHere(s){ensureStar(s);return [...PLACES.map(p=>placeIn(HERE,p)),...UNIQUE_PLACES.filter(p=>p.city===HERE)].filter(p=>!(isVice(HERE)&&POPSTAR_PLACES.has(p.id))&&sharedKept(HERE,p.id));}
/** A streamer city beyond Miami keeps only the shared places it names (and always your home). */
const sharedKept=(cityId,id)=>{const sc=streamCity(cityId);if(!sc||uniquePlace(id))return true;return id==='home'||(!!sc.places[id]&&!sc.hide.includes(id));};
/** Is that place in the city you're in? */
export const isHere=(s,id)=>placeInCity(cityOf(s).id,id);
// Actions and opportunities: 2.5's, plus every city's own.
// The arena's moves happen inside its event this week (classic-event.js); Headline a show is retired, but stays in
// MOVES so calls and storylines from old saves still read.
const ALL_MOVES=[...Ev.markEventMoves(STAR.moves),...Ev.NEW_EVENT_MOVES,...NEW_PROMO_MOVES,...CITY_MOVES,...VICE_MOVES];
const MOVES=new Map(ALL_MOVES.map(m=>[m.id,m]));
const ACTIONS=new Map(STAR.actions.map(a=>[a.id,a]));
// The love-life calls (the wedding, clique nights, your partner's date plans) come from classic-data/love.js.
// Storyline dates (classic-stories) are opportunities too, booked straight onto your list.
const OPPS=new Map([...applyFeatureNames([...STAR.opportunities,...CITY_OPPORTUNITIES,...VICE_OPPORTUNITIES,...STREAM_OPPORTUNITIES]),...SOCIAL_OPPS,...SERIES_OPPS,...LOVE.opportunities,...DRAMA.storyOpportunities,...WINDFALL_OPPS,...LEGACY_OPPS,...LEGACY_STORY_OPPS].map(o=>[o.id,o]));
// Classic's money curve (classic-economy.js): the exported pay and costs, scaled by tier, once.
scaleActions(STAR.actions);scaleMoves(ALL_MOVES);scaleOpportunities([...OPPS.values()]);
/** The city an opportunity has to be taken in, or null when it can be taken in any city. */
export const offerCity=offer=>offer?.city||OPPS.get(offer?.id)?.city||uniquePlace(offer?.place)?.city||null;
/** Places that go wherever you go, so an offer there isn't tied to a city: your jet (the airport's private terminal). */
const ROAMING=new Set(['jet','home']);
/** The place an offer happens at, read in the offer's own city: the backlot is the Nollywood Lot in Lagos and
 * Thameside Studios in London, wherever you are when you look. */
export function offerPlace(offer){const c=offerCity(offer)||HERE;return uniquePlace(offer?.place)||placeIn(c,PLACES.find(p=>p.id===offer?.place))||null;}
/** "Nollywood Lot in Lagos": where an offer is, with its city named unless the place's name already says it. */
export function offerWhere(offer){
 const p=offerPlace(offer),name=p?.name||'the venue',c=offerCity(offer);
 if(!c)return name;const cn=city(c).name;
 return [cn,...(CITY_WORDS[c]||[])].some(w=>name.includes(w))?name:`${name} in ${cn}`;
}
const CELEBS=new Map([...STAR.celebrities,...STREAM_PEOPLE].map(c=>[c.id,c]));
const SOCIAL=new Map(STAR.social.map(x=>[x.id,x]));
export const opportunity=id=>OPPS.get(id);
export const celebrity=id=>CELEBS.get(id);
export const move=id=>MOVES.get(id);
export const careerAction=id=>ACTIONS.get(id);

// ---- energy and weeks instead of game time ----
/** A move's game minutes as energy, in steps of 5: 15–40 min is 5, an hour 10, two hours 20, 2½ hours 25. */
export const energyFor=minutes=>Math.min(40,Math.max(5,Math.round((minutes||0)/30)*5));
export const ACTION_ENERGY=15;
export const SOCIAL_ENERGY={chat:5,photo:5,date:20,breakup:5};
/** Rest hours as whole weeks: anything under a week is ready again next week. */
export const restWeeks=hours=>Math.max(1,Math.round((hours||0)/168));
export const OFFER_WEEKS=2;
/** Room on your list for bookings in later weeks, on top of STAR.maxOffers. */
export const FUTURE_ROOM=4;
/** The chance an offer from a place's action is made on the spot by someone in the room (a star there who fits it, or
 * the opportunity's own contact: the promoter, the booker, the casting director), not as a call at Next Week. A date
 * or an introduction with no star there to make it stays a call, so about half of all offers come in person. */
export const IN_PERSON_SHARE=.54,WATCHED_SHARE=.3;
/** Streamer Life (Miami): what you do on the map is where the work comes from, so it should feel like it. Each
 * action's own odds are scaled up by VICE_ACTION_ODDS, most of what an action brings is said to your face right then
 * (VICE_IN_PERSON_SHARE) instead of a call at Next Week, and anyone in the room who saw it comes over more often
 * (VICE_WATCHED_SHARE). So it never turns into a queue of people at every stop, at most VICE_IN_PERSON_PER_WEEK
 * offers are made in person in a week; after that they call at Next Week instead. An action also leans away from
 * opportunities already on your list, so the next one is something new. */
export const VICE_ACTION_ODDS=2.2,VICE_IN_PERSON_SHARE=.95,VICE_WATCHED_SHARE=.5,VICE_IN_PERSON_PER_WEEK=5;
/** How far ahead a gig offered in person is for: next week to three weeks out (a week or more, like a call's). */
export const IN_PERSON_LEADS=[[1,.48],[2,.34],[3,.18]];
/** The chance an action brings a call from another city, when it brings nothing else. Each city lists the calls it can bring. */
export const INVITE_CHANCE=.03;
/** Every offer is for one place in one city, fixed when it's made: you have to be in that city to take it. Most are
 * where you were when it came up; AWAY_SHARE of the work offers (not dates, hangouts, introductions or plans with
 * your partner, which stay where you are) are for the same kind of place in another city, so an A24 role that came
 * up in Poppywood can shoot at the Nollywood Lot in Lagos. Your hometown and cities you own a home in are likeliest, then cities you've been
 * to (AWAY_WEIGHTS). The roll uses its own dice, so the odds of everything else stay exactly as they were. */
export const AWAY_SHARE=.2;
export const AWAY_WEIGHTS={home:3,visited:2,other:1};

// ---- XP, levels and tiers (engine.js / tier.js) ----
// Going from level n to n + 1 takes n × 200 XP: level 2 at 200 XP, 3 at 600, ... 10 at 9,000. (2.5 and saves made
// before the E-list took n × 100; see migrateXp.)
export const XP_CURVE=2;
export const xpForLevel=level=>100*level*(level-1);
export function levelFor(xp){let level=1;while(level<STAR.maxLevel&&xp>=xpForLevel(level+1))level++;return level;}
// The grade each level reads as: 1 Unknown, 2 E-list, 3 D-list, 4–5 C, 6–7 B, 8–9 A, 10 S.
const GRADE_BY_LEVEL=[null,'—','E','D','C','C','B','B','A','A','S'];
/** The grade shown for a level: level 1 is still Unknown (—), level 2 is E-list. */
export const gradeAt=level=>GRADE_BY_LEVEL[Math.min(10,Math.max(1,Math.round(level)||1))];
/** Where a grade sits on the full ladder: 0 for Unknown, 1 for E, 2 for D, ... 6 for S. */
export const gradeRank=grade=>Math.max(0,GRADES.indexOf(grade));
/** The world tier (0 for D up to 4 for S) of a celebrity's or offer's grade. Unknown and E count as D. */
export const gradeIndex=grade=>Math.max(0,TIERS.indexOf(grade));
/** The world tier (0 for D up to 4 for S) a level is at. Offers and action tiers use this. */
export const tierAt=level=>gradeIndex(gradeAt(level));
/** The word for a stat at a level (Local, Socialite, Polished...). */
export const gradeWord=(stat,level)=>STAT_WORDS[stat]?.[gradeRank(gradeAt(level))]||'';

// Saves from before the E-list used 2.5's curve (n × 100 XP per level) and its grades (2 D, 3–4 C, 5–6 B, 7–8 A,
// 9–10 S). Each stat moves to the level that keeps its grade: old level 2 (D) is now 3, old 3 and 4 (C) are 4 and 5,
// and so on, with progress through the level kept.
const oldXpFor=level=>50*level*(level-1);
const OLD_TO_NEW=[null,1,3,4,5,6,7,8,9,10,10];
export const migrateLevel=old=>OLD_TO_NEW[Math.min(10,Math.max(1,old|0))];
export function migrateXp(xp){
 xp=Math.max(0,Number(xp)||0);
 if(xp>=oldXpFor(9))return xpForLevel(10)+Math.round((xp-oldXpFor(9))*XP_CURVE);
 let lv=1;while(xp>=oldXpFor(lv+1))lv++;
 const f=(xp-oldXpFor(lv))/(oldXpFor(lv+1)-oldXpFor(lv)),L=OLD_TO_NEW[lv]+(OLD_TO_NEW[lv+1]-OLD_TO_NEW[lv])*f,n=Math.floor(L);
 return n>=10?xpForLevel(10):Math.round(xpForLevel(n)+(xpForLevel(n+1)-xpForLevel(n))*(L-n));
}
/** A save's XP for a stat on today's curve, without changing the save (the slot picker reads saves this way). */
export const currentXp=(star,stat)=>star?.xpCurve>=XP_CURVE?Number(star?.xp?.[stat])||0:migrateXp(star?.xp?.[stat]);
const oldGrade=xp=>{const lv=Math.round(STAT_IDS.reduce((t,id)=>{let l=1;while(l<10&&(xp[id]||0)>=oldXpFor(l+1))l++;return t+l;},0)/STAT_IDS.length);return lv<=1?'—':['D','D','C','C','B','B','A','A','S','S'][lv-1];};
function migrateStar(st){
 const was=oldGrade(st.xp);
 for(const id of STAT_IDS)st.xp[id]=migrateXp(st.xp[id]);
 // Never drop a tier in the move: lift the lowest stat to its next level until the old grade is back.
 const avgGrade=()=>gradeAt(STAT_IDS.reduce((t,id)=>t+levelFor(st.xp[id]),0)/STAT_IDS.length);
 for(let i=0;i<30&&gradeRank(avgGrade())<gradeRank(was);i++){
  const low=STAT_IDS.reduce((a,b)=>levelFor(st.xp[b])<levelFor(st.xp[a])?b:a);
  st.xp[low]=xpForLevel(Math.min(STAR.maxLevel,levelFor(st.xp[low])+1));
 }
 const f=st.fade;
 if(f){for(const id of Object.keys(f.xp||{}))f.xp[id]=migrateXp(f.xp[id]);for(const id of Object.keys(f.peak||{}))f.peak[id]=Math.max(migrateLevel(f.peak[id]),levelFor(st.xp[id]||0));}
 st.xpCurve=XP_CURVE;
}

export function ensureStar(s){
 const st=s.star||(s.star={});
 HERE=cityOf(s).id;
 st.xp={fame:0,celebrity:0,starQuality:0,...(st.xp||{})};
 if(!(st.xpCurve>=XP_CURVE))migrateStar(st);
 st.cooldowns=st.cooldowns||{};st.offers=st.offers||[];st.pending=st.pending||[];st.nextOffer=st.nextOffer||1;st.dry=st.dry||0;
 st.circle=st.circle||{};st.partner=st.partner||null;st.cast=st.cast||{};st.lastCast=st.lastCast||[];st.happenings=st.happenings||{};st.done=st.done||{};
 partnersOf(s);pinOldOffers(s);
 // Saves from before energy was the only limit: a booking lost to a same-night clash comes back.
 for(const o of st.offers)if(o.clashed)delete o.clashed;
 Luck.ensureLuck(s);Luck.seeCity(s,HERE);
 // Vice City has its own people: a move to or from it fills the places again.
 if(st.castWeek!==s.week||(st.castVice||false)!==isVice(HERE)||(isVice(HERE)&&(st.castCity||VICE)!==HERE))recast(s);
 return s;
}
// ---- who you're with ----
// You can see more than one person at once, and cheat if you like: the drama comes from them finding out
// (classic-love). s.star.partners lists everyone you're with, longest first; s.star.partner is the first of them, the
// one a move that needs "your partner" takes along.
export function partnersOf(s){
 const st=s.star;let list=Array.isArray(st.partners)?st.partners.filter(Boolean):[];
 if(st.partner&&!list.includes(st.partner))list=[st.partner,...list];
 st.partners=list;st.partner=list[0]||null;st.partnerSinceOf=st.partnerSinceOf||{};
 return list;
}
export const isPartner=(s,id)=>!!id&&partnersOf(s).includes(id);
/** The week you got together with someone you're with. */
export const partnerSince=(s,id)=>s.star.partnerSinceOf?.[id]??(id===s.star.partner?s.star.partnerSince:null)??s.week;
/** Starts seeing someone, on top of anyone you're already with. */
export function addPartner(s,id){
 const list=partnersOf(s);if(list.includes(id))return false;
 list.push(id);s.star.partner=list[0];s.star.partnerSinceOf[id]=s.week;s.star.partnerSince=s.week;
 const e=s.star.circle[id];if(e)e.tie='dating';
 Love.startedDating(s,id);
 return true;
}
/** Stops seeing someone (whoever ended it): what you had with them is forgotten. */
export function dropPartner(s,id){
 const list=partnersOf(s);if(!list.includes(id))return false;
 s.star.partners=list.filter(x=>x!==id);s.star.partner=s.star.partners[0]||null;delete s.star.partnerSinceOf[id];
 if(s.star.love)Love.forgetPartner(s,id);
 return true;
}
export const level=(s,stat)=>levelFor(s.star.xp[stat]||0);
// A temporary boost (classic-luck) lifts the level a stat plays at: which tier of offers, moves and pay you get. It
// never touches XP, levels you keep, your grade or "first time you reached" moments, which all go by level().
export const playLevel=(s,stat)=>Math.min(STAR.maxLevel,level(s,stat)+Luck.boostOf(s,stat));
export const playTier=(s,stat)=>tierAt(playLevel(s,stat));
export const playLevelAvg=s=>STAT_IDS.reduce((t,id)=>t+playLevel(s,id),0)/STAT_IDS.length;
/** Your grade with boosts counted: what the header shows while one is running. */
export const playGrade=s=>gradeAt(Math.round(playLevelAvg(s)));
export const artistLevel=s=>STAT_IDS.reduce((t,id)=>t+level(s,id),0)/STAT_IDS.length;
export const artistTier=s=>tierAt(Math.round(artistLevel(s)));
export const artistGrade=s=>gradeAt(Math.round(artistLevel(s)));
export function statSummary(s,stat){
 const xp=s.star.xp[stat]||0,lv=levelFor(xp),grade=gradeAt(lv),info=STAR.stats.find(x=>x.id===stat);
 const next=lv<STAR.maxLevel?xpForLevel(lv+1):null,from=xpForLevel(lv);
 const boost=Luck.boostOf(s,stat),play=Math.min(STAR.maxLevel,lv+boost);
 return {...info,xp,level:lv,grade,word:STAT_WORDS[stat][gradeRank(grade)],next,progress:next?(xp-from)/(next-from):1,boost,playLevel:play,playGrade:gradeAt(play),boostWeeks:boost?Luck.boostWeeks(s,stat):0};
}
export function starStatus(s){
 ensureStar(s);
 const grade=artistGrade(s);
 const play=playGrade(s),boostWeeks=Math.max(0,...STAT_IDS.map(id=>Luck.boostOf(s,id)?Luck.boostWeeks(s,id):0));
 return {grade,tierName:TIER_NAMES[grade],level:artistLevel(s),stats:STAT_IDS.map(id=>statSummary(s,id)),offers:s.star.offers.length,playGrade:play,playTierName:TIER_NAMES[play],boosted:boostWeeks>0,boostWeeks,boosts:Luck.activeBoosts(s)};
}
function addXp(s,gains){
 const ups={};
 for(const [stat,amount] of Object.entries(gains)){if(!(stat in s.star.xp)||!amount)continue;const before=level(s,stat);s.star.xp[stat]+=amount;const after=level(s,stat);if(after>before)ups[stat]=after;}
 return ups;
}
// Patronage makes things happen to you.
export const luckOf=s=>1+STAR.celebrityLuckPerLevel*(playLevel(s,'celebrity')-1);

// ---- rolling for opportunities ----
// In Vice City only Vice City's own opportunities can come up: none of Popstar's gigs, features, shoots or deals.
const MIAMI_OPP_IDS=new Set(VICE_OPPORTUNITIES.map(o=>o.id));
// The other streamer cities' own opportunities are streamer opportunities too (classic-cities.js adds them to the pool).
const VICE_OPP_IDS=new Set([...MIAMI_OPP_IDS,...STREAM_OPPORTUNITIES.map(o=>o.id)]);
const viceOnly=list=>isVice(HERE)?(list||[]).filter(o=>VICE_OPP_IDS.has(o.id)):(list||[]);
/** At most one opportunity from a list: each is tried in order against its own slice of `roll`, every chance scaled by `luck`. */
export function rollOpportunity(list,roll,luck=1,lean=null){
 let floor=0;
 for(const o of viceOnly(list)){const c=o.chance*luck*(lean?.[o.id]||1);if(roll<floor+c)return OPPS.get(o.id)||null;floor+=c;}
 return null;
}
/** Your backstory's opportunities and how much more often they come ({id: multiplier}), or null (career-paths.js ORIGINS). */
export function leanOf(s){
 const o=ORIGINS.find(x=>x.id===s.paths?.origin);
 return o?.offers?.length?Object.fromEntries(o.offers.map(id=>[id,ORIGIN_LEAN])):null;
}
/** One of `list`'s opportunities for certain, weighted by their chances. */
export function pickOpportunity(list,roll,lean=null){
 list=viceOnly(list);
 if(!list?.length)return null;
 const w=o=>o.chance*(lean?.[o.id]||1);
 let at=roll*list.reduce((t,o)=>t+w(o),0);
 for(const o of list){if(at<w(o))return OPPS.get(o.id)||null;at-=w(o);}
 return OPPS.get(list[list.length-1].id)||null;
}

// ---- who calls ----
/** The celebrities around in the city you're in: in Vice City, its own people plus the rappers and a few pop stars. */
export const worldCelebs=()=>isVice(HERE)?[...STAR.celebrities.filter(c=>inViceWorld(c,STAR.celebrities)),...STREAM_PEOPLE.filter(c=>c.city===HERE)]:STAR.celebrities;
const asPerson=c=>c?{id:c.id,name:c.name,grade:c.grade}:null;
function callers(s,tier){
 const all=worldCelebs(),near=all.filter(c=>gradeIndex(c.grade)<=tier+1),up=all.filter(c=>gradeIndex(c.grade)>tier&&gradeIndex(c.grade)<=tier+2);
 const pool=near.length?near:all,pool2=up.length>=2?up:all;
 const who=I.pick(s,pool);let who2=I.pick(s,pool2);if(who2===who)who2=pool2[(pool2.indexOf(who2)+1)%pool2.length];
 return {who:asPerson(who),who2:asPerson(who2)};
}
// Streamer Life's other cities' people (STREAM_PEOPLE) count too: "Co-stream with AngryGinge" is AngryGinge's call.
const byLength=[...STAR.celebrities,...STREAM_PEOPLE].sort((a,b)=>b.name.length-a.name.length);
// The star an opportunity is about, when its title names one ("Rihanna wants you on her album"): they make the call.
function namedIn(text){
 const edge=(t,i)=>i<0||i>=t.length||!/[\p{L}\p{N}]/u.test(t[i]);
 return byLength.find(c=>{const at=text.indexOf(c.name);return at>=0&&edge(text,at-1)&&edge(text,at+c.name.length);})||null;
}
const celebNamed=name=>STAR.celebrities.find(c=>c.name===name)||STREAM_PEOPLE.find(c=>c.name===name)||null;
/** A celebrity by their name, or null. */
export const celebrityNamed=celebNamed;
export const offerTier=(o,i)=>o.tiers[Math.min(i,o.tiers.length-1)];
/** Where an offer at that tier is taken: the version's own place when it names one (Fantasy World's ladders), else the opportunity's. */
export const placeOfTier=(o,i)=>offerTier(o,i)?.place||o.place;
/** An offer's title, with the people in it filled in. */
/** A streamer city's own title for one of Miami's everyday opportunities, if it has one (stream-cities renames). */
const renamed=(offer,i)=>{const r=streamCity(offerCity(offer))?.renames[offer.id];return r?.names?r.names[Math.min(i,r.names.length-1)]:null;};
// A title can name who it's with as {caller|Kai Cenat}: whoever makes the offer (a streamer who walked up in person)
// takes that place, and Kai Cenat is the one who calls when nobody did. So the title and the face always match.
const CALLER_SLOT=/\{caller\|([^}]+)\}/g;
const withCaller=(text,offer)=>text.replace(CALLER_SLOT,(m,named)=>offer?.caller?.name||named);
export function offerName(offer){
 const o=OPPS.get(offer.id);if(!o)return 'An opportunity';
 return withCaller(cityText(offerCity(offer)||HERE,renamed(offer,offer.tier)||offerTier(o,offer.tier).name),offer).replace('{who2}',offer.who2?.name||'someone').replace('{who}',offer.who?.name||'Someone').replace('{clique}',offer.cliqueName||'the crew').replace('{what}',offer.what||'them').replace(/^\{artist\}/,Features.artistName(offer,{start:true})).replace('{artist}',Features.artistName(offer));
}
/** Who it's from, as a line for the messenger's letter or the person in the room. */
export function offerFrom(offer){
 const o=OPPS.get(offer.id);if(!o)return '';
 if(offer.story&&offer.deal)return `${offer.id==='rerecord-session'||offer.id==='leak-session'?'Session':'Date'} ${offer.step} of ${offer.steps} · part of ${offer.deal}. You said yes to all ${offer.steps} at once. Don't miss it.`;
 if(offer.story&&offer.id==='tax-audit')return 'A summons from the Revenue Office: this one isn\'t up to you. Don\'t miss it.';
 if(offer.story)return 'A storyline: you said yes to this one. Don\'t miss it.';
 const line=offerFromLine(offer,o);return offer.jackpot?`💎 Once in a career. ${line}`:line;
}
function offerFromLine(offer,o){
 if(offer.inPerson&&(offer.caller||offer.who))return `${(offer.caller||offer.who).name} came over in person.`;
 if(offer.inPerson&&o.caller)return `${spoken(callerOf(offer))} came over in person.`;
 if(offer.via&&offer.caller)return `${offer.caller.name} sent word: “${o.contactLine}”`;
 if(offer.caller)return `${offer.caller.name} sent word by messenger.`;
 if(offer.who)return `${offer.who.name} sent word by messenger.`;
 return `${spoken(callerOf(offer))} sent word by messenger.`;
}
// "Marcus, the playlist curator," as the subject of a sentence ("… called."); "Amara from the palace" needs no commas.
const spoken=who=>who.star?who.name:/ from /.test(who.intro)&&!who.intro.includes(',')?who.intro:`${who.intro},`;

// Who might call with an opportunity: Miami's everyday ones (sl-collab, sl-brand...) list Miami's people, so in another
// streamer city the call comes from that city's people whose offers include it (London's AngryGinge, not Miami's KSI).
function contactsFor(o,made){
 const c=made.city||HERE;
 if(c!==o.city&&streamCity(c))return STREAM_PEOPLE.filter(p=>p.city===c&&(p.offers||[]).includes(o.id)).map(p=>p.name);
 return o.contacts||[];
}
/** Makes an offer (not yet added anywhere). `extra` fills in more of it; `face` is a celebrity in the room making it,
 * and `inPerson` with no face has the opportunity's own contact (its `caller`, "the festival booker") come over. */
function makeOffer(s,o,tier,from,{face=null,inPerson=false,extra={}}={}){
 const index=Math.min(tier,o.tiers.length-1);
 const made={key:s.star.nextOffer++,id:o.id,tier:index,standing:gradeRank(artistGrade(s)),from,place:placeOfTier(o,index),...(o.city?{city:o.city}:{}),...extra};
 pinCity(s,made,o);
 if(face||inPerson)made.inPerson=true;
 if(inPerson&&!face&&!o.call)return made;
 if(o.call&&!made.who){const c=callers(s,artistTier(s));made.who=face?asPerson(face):c.who;if(o.call==='intro'){made.who2=c.who2.id===made.who.id?callers(s,artistTier(s)).who2:c.who2;}}
 else if(face)made.caller=asPerson(face);
 else{
  const star=namedIn(withCaller(renamed(made,index)||offerTier(o,index).name,null));
  if(star)made.caller=asPerson(star);
  else{const names=contactsFor(o,made).filter(celebNamed);if(names.length){made.caller=asPerson(celebNamed(I.pick(s,names)));made.via=true;}}
 }
 // A feature names who it's for, from the roster artists that fit the place (classic-features).
 Features.castFeature(s,made,o,face);
 return made;
}
// Its own dice, seeded from the save and the offer's number: rolling for the city never moves the main dice.
const cityRoll=(s,made,salt)=>I.rng({rng:((s.rng>>>0)^Math.imul(made.key+1,0x9e3779b1)^salt)>>>0});
/** The other cities an offer could be in, with how likely each is (AWAY_WEIGHTS): your hometown and any city you own a
 * home in first, then cities you've been to, then the rest. */
export function awayCities(s,from=HERE){
 const homes=new Set([DEFAULT_CITY,...(s.player?.properties||[]).filter(p=>p.type==='Real Estate'&&p.city).map(p=>p.city)]),seen=Luck.ensureLuck(s).cities||{};
 // Streamer Life's other cities are a world of their own (classic-travel.js destinations): a Popstar offer is never held there.
 return CITIES.filter(c=>c.id!==from&&!c.stream).map(c=>({id:c.id,weight:homes.has(c.id)?AWAY_WEIGHTS.home:seen[c.id]!=null?AWAY_WEIGHTS.visited:AWAY_WEIGHTS.other}));
}
/** Fixes the city an offer is in, once, when it's made (see AWAY_SHARE). A city's own opportunity stays in its city. */
function pinCity(s,made,o){
 // Miami's everyday streamer opportunities (a collab, a brand deal) happen in whichever streamer city you're in, at the
 // place that city hosts them (stream-cities `hosts`) when Miami's place isn't there.
 if(streamCity(HERE)&&MIAMI_OPP_IDS.has(made.id)&&!made.story&&(!made.city||made.city===VICE)){
  const sc=streamCity(HERE),own=uniquePlace(made.place)?.city;
  if(own===VICE||(!own&&!sharedKept(HERE,made.place)))made.place=sc.hosts[made.id]||sc.hosts.default||'home';
  made.city=HERE;return made;
 }
 if(made.city||made.story||ROAMING.has(made.place))return made;
 const own=uniquePlace(made.place)?.city;
 if(own){made.city=own;return made;}
 made.city=HERE;
 if(o.call||cityRoll(s,made,0x51ed270b)>=AWAY_SHARE||isVice(HERE))return made;
 const list=awayCities(s);let at=cityRoll(s,made,0x2545f491)*list.reduce((t,c)=>t+c.weight,0);
 for(const c of list){if(at<c.weight){made.city=c.id;break;}at-=c.weight;}
 return made;
}
/** Older saves had offers that could be taken in any city: each is pinned to the city you're in when it loads. */
function pinOldOffers(s){
 for(const o of [...s.star.offers,...s.star.pending]){
  if(o.city||o.story||ROAMING.has(o.place))continue;
  o.city=OPPS.get(o.id)?.city||uniquePlace(o.place)?.city||HERE;
 }
}
/** Puts an offer on the board now: someone asking in person (any time this week or next), or a call set for a night
 * (classic-calendar). The oldest drop off past the limit, ones you haven't said yes to first. */
function offerNow(s,made){
 if(!Cal.isDated(made))made.expires=s.week+OFFER_WEEKS;
 s.star.offers.push(made);
 // A storyline's dates never drop off.
 const loose=()=>s.star.offers.filter(o=>!o.story);
 while(loose().length>STAR.maxOffers+FUTURE_ROOM||loose().filter(o=>!Cal.isUpcoming(s,o)).length>STAR.maxOffers){
  const pool=loose().filter(o=>o!==made),drop=pool.find(o=>!o.booked)||pool[0];if(!drop)break;
  s.star.offers.splice(s.star.offers.indexOf(drop),1);
 }
 return made;
}
/** A call that came in at Next Week gets its night: most are for a set night, this week to three weeks out. */
function dateCall(s,made){
 const lead=Cal.rollLead(s);
 if(lead>0)Cal.dateOffer(made,s.week+lead,Cal.rollNight(s));
 return made;
}
/** A call that comes in when you press Next Week. */
function callLater(s,made){s.star.pending.push(made);return made;}

// ---- lucky breaks (classic-luck) ----
/** Marks an offer made at a boosted tier: its XP stays at the tier your own level gives. */
function atOwnXp(s,made,o){const own=Math.min(tierAt(level(s,o.stat)),o.tiers.length-1);if(own<made.tier)made.xpTier=own;return made;}
/** Maybe the once-in-a-career version: two tiers up, 3 to 5× the fee you'd usually get, XP at your own tier. Only
 * offers that pay can come up a jackpot, and storyline dates never do. */
export function jackpotOdds(s){return Luck.jackpotChance(s,{luck:luckOf(s),friends:friends(s).length,newCity:Luck.inNewCity(s,HERE)});}
function lucky(s,made,o){
 const from=made.tier;
 if(made.story||made.jackpot||Label.isLabelOpp(o.id)||!(offerTier(o,from).cash>0))return made;
 const mult=Luck.rollJackpot(s,jackpotOdds(s));if(!mult)return made;
 made.jackpot={mult,from};made.xpTier=Math.min(made.xpTier??from,from);made.tier=Math.min(from+Luck.JACKPOT_STEPS,o.tiers.length-1);made.place=placeOfTier(o,made.tier);
 return made;
}
const nice=n=>n>=1e4?Math.round(n/1000)*1000:n>=1000?Math.round(n/100)*100:Math.round(n/10)*10;
/** What an offer is worth: its tier (title and grade), the XP (at your own tier when it was made at a boosted or
 * jackpot tier), the cash (a jackpot's is its multiple of your usual fee) and the cost (a jackpot is comped). Cash is
 * paid at the grade you were when the offer was made (classic-economy STANDING_PAY); offers made before that was
 * recorded pay as listed. */
export function offerTerms(offer){
 const o=OPPS.get(offer.id),t=offerTier(o,offer.tier);
 const xpAt=offer.xpTier!=null&&offer.xpTier<offer.tier?offerTier(o,offer.xpTier):t;
 const base=offer.jackpot?offerTier(o,offer.jackpot.from):null;
 const atGrade=(cash,tier)=>offer.standing==null?cash:standingPay(cash,offer.standing,tier);
 const cash=offer.cash!=null?offer.cash:base?nice(atGrade(base.cash,offer.jackpot.from)*offer.jackpot.mult):atGrade(t.cash,offer.tier);
 return {t,grade:t.grade,xp:xpAt.xp,cash,cost:offer.jackpot?0:t.cost};
}
/** Is this the once-in-a-career kind? */
export const isJackpot=offer=>!!offer?.jackpot;

// ---- the people in each place this week (bots.js recast) ----
export function recast(s){
 const st=s.star,away=new Set(st.lastCast),here=new Set(),cast={};
 // Vice City's places draw on its own people (classic-data/vice-people.js), every place its own crowd.
 if(isVice(HERE))return viceCast(s,st,away);
 for(const [pl,ids] of Object.entries(STAR.venues)){
  const pool=ids.filter(id=>!away.has(id)&&!here.has(id)),list=[];
  while(list.length<STAR.castSize&&pool.length){const id=pool.splice(Math.floor(I.rng(s)*pool.length),1)[0];here.add(id);list.push(id);}
  cast[pl]=list;
 }
 st.cast=cast;st.lastCast=[...here];st.castWeek=s.week;st.castVice=false;
 // What's on at each place, at your tier (happenings).
 const grade=TIERS[artistTier(s)];
 st.happenings=Object.fromEntries(Object.entries(STAR.happenings).map(([pl,tiers])=>{const list=tiers[grade]||tiers.D||[];return [pl,list.length?I.pick(s,list):''];}));
 // A city's own places draw from the same crowd as the place they're like, without taking anyone already out this week.
 // They roll on a side stream so adding a city's places never changes the rest of a seeded game.
 const side={rng:(s.rng^0x9e3779b9)>>>0};
 for(const u of UNIQUE_PLACES){
  if(u.private){cast[u.id]=[];continue;}
  const pool=(STAR.venues[u.like]||[]).filter(id=>!away.has(id)&&!here.has(id)),list=[];
  while(list.length<STAR.castSize-1&&pool.length){const id=pool.splice(Math.floor(I.rng(side)*pool.length),1)[0];here.add(id);list.push(id);}
  cast[u.id]=list;
 }
 st.lastCast=[...here];
}
function viceCast(s,st,away){
 const here=new Set(),cast={};
 for(const [pl,ids] of Object.entries(HERE===VICE?VICE_VENUES:STREAM_CITY_VENUES[HERE]||{})){
  const pool=ids.filter(id=>!away.has(id)&&!here.has(id)),list=[];
  while(list.length<STAR.castSize&&pool.length){const id=pool.splice(Math.floor(I.rng(s)*pool.length),1)[0];here.add(id);list.push(id);}
  cast[pl]=list;
 }
 st.cast=cast;st.lastCast=[...here];st.castWeek=s.week;st.castVice=true;st.castCity=HERE;st.happenings={};
}
export const presentAt=(s,pl)=>(s.star.cast[pl]||[]).map(id=>CELEBS.get(id)).filter(Boolean);
/** "the Streamy Awards|MrBeast up for Creator of the Year" → "the Streamy Awards (MrBeast up for Creator of the Year)". */
export function happeningAt(s,pl){if(isVice(HERE))return Stream.happeningAt(s,pl,awardsOn(s))||Stream.whatsOnAt(s,pl,artistTier(s));const h=here(s.star.happenings[pl]);if(!h)return '';const [name,detail]=h.split('|');return detail?`${name} (${detail})`:name;}

// ---- your home ----
const HOME_RANK=['starter','home','penthouse','mansion','beach','island'];
/** Which of the homes above a property counts as, 1 (a house in town) to 5 (an island). */
export const homeKind=n=>/Island/.test(n)?5:/Beach|Oceanfront|Coastal|Waterfront|Lakefront/.test(n)?4:/Mansion|Estate|Villa|Chalet|Retreat|Oasis/.test(n)?3:/Penthouse/.test(n)?2:1;
/** Your home: where you live in the city you're in (classic-travel residences), a rental, a hotel room or a home you own. */
export function homeOf(s){
 const id=residenceOf(s).home;
 return STAR.homes.find(h=>h.id===id)||STAR.homes.find(h=>h.id===HOME_RANK[0]);
}

// ---- your circle (circle.js, simplified) ----
// Talking and photos build a bond; three make you friends. You can ask a friend out, and a date makes you a couple.
export const FRIENDS_AT=3;
const circleOf=(s,id)=>s.star.circle[id];
export function circleList(s){return Object.entries(s.star.circle).map(([id,c])=>({id,...c,partner:isPartner(s,id)})).sort((a,b)=>(b.partner-a.partner)||(b.bond-a.bond));}
function meet(s,c,bond){
 const e=s.star.circle[c.id]||(s.star.circle[c.id]={name:c.name,grade:c.grade,bond:0,tie:'acquainted'});
 e.bond+=bond;if(e.bond>=FRIENDS_AT&&e.tie==='acquainted')e.tie='friends';
 return e;
}
const friends=s=>Object.entries(s.star.circle).filter(([,c])=>c.tie==='friends'||c.tie==='dating').map(([id,c])=>({id,...c}));
/** Who a move needs: your partner, or a friend (your partner counts). Entourage moves take any friend along. */
export function companionFor(s,needs){
 if(!needs)return null;
 if(needs==='partner')return s.star.partner?{id:s.star.partner,...circleOf(s,s.star.partner)}:null;
 const list=friends(s);return list.length?list[list.length-1]:null;
}
const ALONE={partner:'You need a partner for that. Make friends with a celebrity, then ask them out.',friend:'You need a celebrity friend for that. Talk to the people at any place on the map.',entourage:'You need a celebrity friend to bring along. Talk to the people at any place on the map.'};
const VICE_ALONE={partner:'You need someone to bring. Make a friend around the city, then ask them out.',friend:'You need a friend for that. Talk to the people you meet around the city.',entourage:'You need friends along for that. Make a friend around the city first.'};
export const withName=(text,needs,name)=>here(text).replace('{with}',name||(needs==='partner'?'your partner':needs==='entourage'?(isVice(HERE)?'your friends':'a celebrity'):'a friend'));

// ---- a place's actions (star moves) ----
const cooldownLeft=(s,key)=>Math.max(0,(s.star.cooldowns[key]||0)-s.week);
export function moveInfo(s,m){
 const tier=playTier(s,m.stat),own=tierAt(level(s,m.stat)),comp=m.needs?companionFor(s,m.needs):null,home=homeOf(s);
 let locked='';
 if(m.homes&&!m.homes.includes(home.id))locked=`Needs a ${m.homes.map(h=>STAR.homes.find(x=>x.id===h).name.toLowerCase()).join(' or ')}. Buy real estate in the Shopping app.`;
 else if(m.needs&&!comp)locked=(isVice(HERE)?VICE_ALONE:ALONE)[m.needs];
 if(!locked&&isVice(HERE)&&Stream.BANNERMEN)locked=Stream.lockedBy(s,m);
 const song=m.song?Ev.SONG_FOR[m.song](s):null;
 if(!locked&&m.song&&!song)locked=Ev.SONG_LOCK[m.song];
 const wait=cooldownLeft(s,`loc:${m.id}`);
 const speech=SPEECH_MOVES.has(m.id)?pendingSpeech(s):null;
 const title=speech?`${m.id==='events.speech'?'Accept':'Give a moving speech for'} your ${speech.trophy} (${speech.short})`:m.event?eventWords(s,withName(m.name,m.needs,comp?.name),song):withName(m.name,m.needs,comp?.name);
 return {...m,title,song:song?.name||null,songId:song?.id||null,promo:Promo.promoFor(s,m.id,song?.id)||(isVice(HERE)?Push.pushFor(s,m.id):null)||Feats.prepFor(s,m.id),energy:Math.round(energyFor(m.minutes)*Feats.energyCut(s,m.id)),xp:STAR.locationXp[own],cost:standingCost(m.cost[tier],m.pay[tier],gradeRank(artistGrade(s)),tier),pay:standingPay(m.pay[tier],gradeRank(artistGrade(s)),tier),tier,boosted:tier>own,locked,wait};
}
/** The actions on a place's screen. The arena's happen inside its event instead (eventMoves). */
// An acceptance speech needs something to accept: it only shows up in the weeks after you win an award.
const speechOff=(s,id)=>SPEECH_MOVES.has(id)&&!pendingSpeech(s);
// Promo-only actions (classic-promo.js) show only while there's a release they can help.
// Vice City's push actions (classic-op-push.js) show only while an operation is live.
// Feats' own deeds (classic-feats.js) show only while you prepare for, or tell of, a tournament, pilgrimage or feast.
const promoOff=x=>(!!Promo.PROMO_MOVES[x.id]?.only||Push.isPushOnly(x.id)||Feats.isFeatOnly(x.id))&&!x.promo;
// Vice City shows only its own actions; Popstar's (no city of their own) stay in other cities.
// In Miami an event's actions only show while it's on (classic-stream.js).
const awardsOn=s=>{try{return pelicansReady(s);}catch{return false;}};
/** In the streamer world an action belongs to its city; Miami's actions at your home go wherever you live. */
const streamMoveHere=m=>{const c=m.city||uniquePlace(m.place)?.city;return c===HERE||(c===VICE&&m.place==='home'&&!!streamCity(HERE));};
export function placeMoves(s,pl){ensureStar(s);return ALL_MOVES.filter(m=>m.place===pl&&(isVice(HERE)?streamMoveHere(m)&&Stream.eventOn(s,m.ev,awardsOn(s)):(!m.city||m.city===HERE))&&!m.event&&!Ev.RETIRED_MOVES.has(m.id)&&!speechOff(s,m.id)).map(m=>moveInfo(s,m)).filter(x=>!promoOff(x));}

/** Every action in the city you're in that would promote what you're promoting now, with where it is (classic-promo.js). */
export function promoGuide(s){
 ensureStar(s);
 return placesHere(s).flatMap(pl=>[...placeMoves(s,pl.id),...eventMoves(s,pl.id)].filter(x=>x.promo).map(x=>({...x,placeName:pl.name})));
}

// ---- the event on at the arena this week (classic-event.js) ----
const rawHappening=(s,pl)=>String(s.star.happenings?.[pl]||'');
function eventWords(s,text,song){
 const raw=rawHappening(s,'arena');
 return here(text).replace('{headliner}',here(Ev.headlinerOf(raw))).replace('{song}',song?.name||'your new song').replace('{hit}',song?.name||'your biggest song');
}
/** Your attendance this week, if you showed up to the event at `pl`. */
const attending=(s,pl)=>{const e=s.star.event;return e&&e.week===s.week&&e.place===pl?e:null;};
/** This week's event at a place: what it is, what kind, and whether you're there. Null where there's no event. */
export function eventAt(s,pl){
 ensureStar(s);
 if(isVice(HERE))return null;// Miami's events are streams with their own actions (classic-stream.js), not shows you attend.
 if(!Ev.EVENT_PLACES.has(pl))return null;
 const name=happeningAt(s,pl);if(!name)return null;
 const kind=Ev.eventKind(rawHappening(s,pl)),e=attending(s,pl);
 return {place:pl,name,kind,headliner:here(Ev.headlinerOf(rawHappening(s,pl))),blurb:Ev.EVENT_BLURB[kind],attending:!!e,acts:e?.acts||0,paid:!!e?.paid};
}
/** What you can do inside this week's event at a place, split into performing and the stage look. */
export function eventMoves(s,pl){
 const ev=eventAt(s,pl);if(!ev)return [];
 return ALL_MOVES.filter(m=>m.place===pl&&m.event&&m.fits?.includes(ev.kind)).map(m=>moveInfo(s,m));
}
/** The event's fee: what headlining used to pay at your Renown tier and grade, the same money curve. */
export function eventFee(s){return moveInfo(s,MOVES.get(Ev.FEE_MOVE)).pay;}
const feeResting=s=>cooldownLeft(s,`loc:${Ev.FEE_MOVE}`)>0;
/** Showing up to this week's event: no energy, no pay yet. The pay comes with the first thing you do there. */
export function attendEvent(s,at){
 I.active(s);ensureStar(s);
 const ev=eventAt(s,at)||I.fail('Nothing is on here this week.');
 if(!isHere(s,at))I.fail('You have to be there to do that.');
 Drama.barredCheck(s,at);
 if(!ev.attending)s.star.event={place:at,week:s.week,name:ev.name,kind:ev.kind,acts:0,paid:0};
 return eventAt(s,at);
}
/** After something you did inside the event: count it, and pay the fee with the first one. Returns the fee paid. */
function eventDone(s,m,songId){
 const e=attending(s,m.place);e.acts++;
 if(m.song==='debut'&&songId){s.star.liveDebuts=[...(s.star.liveDebuts||[]),songId].slice(-200);}
 if(e.paid||feeResting(s))return 0;
 const info=moveInfo(s,MOVES.get(Ev.FEE_MOVE)),fee=info.pay;
 s.player.money+=fee;e.paid=fee;
 s.star.cooldowns[`loc:${Ev.FEE_MOVE}`]=s.week+moveRestWeeks(restWeeks(MOVES.get(Ev.FEE_MOVE).restHours),info.tier,fee);
 return fee;
}
/** At Next Week: showing up and doing nothing gets around. Returns what it cost, or null. */
function settleEvent(s){
 const e=s.star.event;if(!e||e.week===s.week)return null;
 delete s.star.event;
 if(e.acts>0)return null;
 const lost=Drama.hurt(s,[{stat:'celebrity',amount:Ev.IDLE_HIT}]).lost;
 return {name:e.name,lost};
}

/** A celebrity in the room walks up with something that fits what they do: hanging out most often. */
function walkUp(s,c,from){
 // In Vice City only its own opportunities: a star who stayed from Popstar's roster asks you to hang out or to a party.
 let ids=c.offers.filter(id=>OPPS.has(id)&&OPPS.get(id).call!=='date'&&OPPS.get(id).call!=='intro');
 if(isVice(HERE)){ids=ids.filter(id=>VICE_OPP_IDS.has(id));if(!ids.length)ids=['vc-hang-out','sl-collab','sl-guest','sl-house-party','vc-intro'];}
 if(!ids.length)return null;
 // In Vice City a night out is one choice among many, not the usual thing people walk up with.
 const o=pickOpportunity(ids.map(id=>({id,chance:id==='hang-out'?Math.max(1,ids.length/2):1})),I.rng(s));
 return o?offerNow(s,lucky(s,atOwnXp(s,makeOffer(s,o,playTier(s,o.stat),from,{face:c}),o),o)):null;
}

/** Who brings an offer from a place's action: half the time someone in the room comes over right then (a star there
 * whose line of work it is, or else the opportunity's own contact: the promoter, the booker, the casting director);
 * otherwise it's a call at Next Week. A date or an introduction is personal, so only a star in the room makes it. */
export function approach(s,o,present,share=IN_PERSON_SHARE){
 if(I.rng(s)>=share)return {face:null,inPerson:false};
 const fits=present.filter(c=>c.offers.includes(o.id));
 if(fits.length)return {face:I.pick(s,fits),inPerson:true};
 return o.call||!o.caller?{face:null,inPerson:false}:{face:null,inPerson:true};
}
/** How many offers have been made to your face this week (Streamer Life's weekly cap). */
export function inPersonThisWeek(s){const n=s.star?.inPersonWeek;return n&&n.week===s.week?n.n:0;}
function noteInPerson(s){s.star.inPersonWeek={week:s.week,n:inPersonThisWeek(s)+1};}
/** An action's opportunities minus the ones already on your list (offers and calls still to come), so it brings
 * something new; all of them when every one is already there. */
export function freshOpportunities(s,list){
 const have=new Set([...s.star.offers,...s.star.pending].filter(o=>!o.story).map(o=>o.id));
 const fresh=(list||[]).filter(o=>!have.has(o.id));
 return fresh.length?fresh:(list||[]);
}
/** A gig offered in person is for a set night, next week to three weeks out (classic-calendar). */
function dateInPerson(s,made){return Cal.dateOffer(made,s.week+Cal.rollLead(s,IN_PERSON_LEADS),Cal.rollNight(s));}

/** Does an action at a place. Returns what happened, including an offer made on the spot (`offer`, `watched`). */
export function doMove(s,id,at){
 I.active(s);ensureStar(s);
 const m=MOVES.get(id)||I.fail('That action does not exist.');
 if(at!==m.place)I.fail('You have to be there to do that.');
 if(!isHere(s,at))I.fail(`${place(at).name} is in ${city(uniquePlace(at).city).name}. Fly there from the airport.`);
 Drama.barredCheck(s,at);
 if(Ev.RETIRED_MOVES.has(id))I.fail('That isn\'t something you can do any more.');
 if(speechOff(s,id))I.fail('Win an award first. Then you can give your acceptance speech here.');
 if(m.event){
  const ev=eventAt(s,at);
  if(!ev)I.fail('Nothing is on here this week.');
  if(!ev.attending)I.fail(`Show up to ${ev.name} first.`);
  if(!m.fits?.includes(ev.kind))I.fail(`That doesn't fit ${ev.name}.`);
 }
 const info=moveInfo(s,m);
 if(promoOff(info))I.fail(Feats.isFeatOnly(id)?'That’s for when you’re preparing a feat. Plan one on the Feats tab.':Push.isPushOnly(id)?'Start an operation first. This is how you push it.':'There\'s nothing to promote right now. Schedule a release first.');
 if(info.locked)I.fail(info.locked);
 if(isVice(HERE)&&m.ev&&!Stream.eventOn(s,m.ev,awardsOn(s)))I.fail('That event isn\'t on right now.');
 if(info.wait)I.fail(`You can do that again ${info.wait===1?'next week':`in ${info.wait} weeks`}.`);
 if(s.player.money<info.cost)I.fail(`You need ${I.money(info.cost)}.`);
 I.spendEnergy(s,info.energy,'do that');
 if(SPEECH_MOVES.has(id))giveSpeech(s);
 const fee=m.event?eventDone(s,m,info.songId):0;
 const st=s.star,luck=luckOf(s),wasDry=st.dry>=1||(!st.offers.length&&!st.pending.length);
 const comp=m.needs?companionFor(s,m.needs):null,present=presentAt(s,m.place);
 s.player.money+=info.pay-info.cost;
 recordMoved(s,info.pay,info.title);
 const levelUps=addXp(s,{[m.stat]:info.xp});
 st.cooldowns[`loc:${id}`]=s.week+moveRestWeeks(restWeeks(m.restHours),info.tier,info.pay);st.done[`loc:${id}`]=(st.done[`loc:${id}`]||0)+1;
 // Someone always notices when you have nothing lined up, and never more than one move in a row goes unseen.
 const roll=I.rng(s),unseen=isPrivate(m.place);
 // In Miami the odds are higher, lean away from what's already on your list, and most offers come in person (see VICE_ACTION_ODDS).
 const vice=isVice(HERE),faceRoom=!vice||inPersonThisWeek(s)<VICE_IN_PERSON_PER_WEEK;
 const list=vice?freshOpportunities(s,m.opportunities):m.opportunities,odds=vice?luck*VICE_ACTION_ODDS:luck;
 const lean=leanOf(s),o=rollOpportunity(list,roll,odds,lean)||(wasDry?pickOpportunity(list,I.rng(s),lean):null);
 let offer=null,called=null;
 if(o){
  const {face,inPerson}=approach(s,o,present,vice?(faceRoom?VICE_IN_PERSON_SHARE:0):IN_PERSON_SHARE);
  if(vice&&inPerson)noteInPerson(s);
  const made=lucky(s,atOwnXp(s,makeOffer(s,o,info.tier,`loc:${id}`,{face,inPerson,extra:{seen:m.seen,...(comp?{with:comp.name}:{}),...(happeningAt(s,m.place)?{during:happeningAt(s,m.place)}:{})}}),o),o);
  if(inPerson)offer=offerNow(s,dateInPerson(s,made));else called=callLater(s,made);
 }
 // Word travels: now and then someone in another city hears about you and calls with something only their city has.
 if(!o&&!unseen){const invite=rollOpportunity(cityOf(s).invites?.map(id=>({id,chance:INVITE_CHANCE})),I.rng({rng:(s.rng^0x85ebca6b)>>>0}),luck,lean);if(invite)called=callLater(s,lucky(s,atOwnXp(s,makeOffer(s,invite,playTier(s,invite.stat),`loc:${id}`,{extra:{seen:m.seen}}),invite),invite));}
 if(!unseen)st.dry=o||called?0:st.dry+1;
 // A star in the room who saw it might come over too, with something of their own.
 let watched=null;
 const roomLeft=!vice||inPersonThisWeek(s)<VICE_IN_PERSON_PER_WEEK;
 if(present.length&&!offer&&roomLeft&&I.rng(s)<(vice?VICE_WATCHED_SHARE:WATCHED_SHARE)){watched=walkUp(s,I.pick(s,present),`loc:${id}`);if(vice&&watched)noteInPerson(s);}
 // What can go wrong: messy moves, parties and cheating, random events, and the storylines that follow from what you do.
 Drama.afterMove(s,m,comp?.name);Stories.afterMove(s,id);
 // Burnout, and what the Linden's people (or The Lantern's) say about it (classic-wellness.js).
 const note=Wellness.afterMove(s,m);
 // Promo actions land on what you're promoting (classic-promo.js).
 // In Vice City they push your operation instead (classic-op-push.js).
 // A feat you're preparing for (or telling of) takes it as preparation or Talk (classic-feats.js).
 const promo=Promo.applyPromo(s,id,info.songId)||(isVice(HERE)?Push.applyPush(s,id):null)||Feats.applyPrep(s,id,m.stat);
 // In Miami the action went out live (classic-stream.js): viewers, followers, clips and tips.
 if(isVice(HERE)&&Stream.BANNERMEN)Deals.notePractice(s,id);
 const stream=isVice(HERE)&&Stream.BANNERMEN?Stream.streamMove(s,m,info):null;
 return {kind:'move',promo,stream,id,place:m.place,title:info.title,seen:withName(m.seen,m.needs,comp?.name),kit:m.kit,stat:m.stat,xp:info.xp,energy:info.energy,cost:info.cost,pay:info.pay+fee,fee,event:m.event?happeningAt(s,m.place):null,song:info.song,levelUps,offer,watched,called:!!called,with:comp?.name||null,withId:comp?.id||null,...(note?{note}:{})};
}

// ---- career actions (the stats panel) ----
// 2.5's action tiers open at levels 1, 3, 5, 7 and 9; on the E-list ladder those are levels 1, 4, 6, 8 and 10.
export const actionLevel=x=>migrateLevel(x.level);
export function actionTier(a,lv){let t=-1;a.tiers.forEach((x,i)=>{if(lv>=actionLevel(x))t=i;});return t;}
export function actionInfo(s,a){
 const lv=level(s,a.stat),i=actionTier(a,lv),t=i>=0?a.tiers[i]:a.tiers[0],wait=cooldownLeft(s,`do:${a.id}`);
 const stat=STAR.stats.find(x=>x.id===a.stat);
 return {...a,name:here(a.name),tierIndex:i,title:here(t.name),grade:t.grade,xp:t.xp,cost:standingCost(t.cost,t.pay,gradeRank(artistGrade(s)),i),pay:standingPay(t.pay,gradeRank(artistGrade(s)),i),energy:ACTION_ENERGY,wait,locked:i<0?`Opens at ${stat.name} level ${actionLevel(a.tiers[0])}.`:'',next:a.tiers[i+1]?{...a.tiers[i+1],level:actionLevel(a.tiers[i+1]),name:here(a.tiers[i+1].name)}:null};
}
// Popstar's career actions (open mics, SXSW, DistroKid) aren't part of Vice City.
export function careerActions(s,stat){ensureStar(s);if(isVice(HERE))return [];return STAR.actions.filter(a=>!stat||a.stat===stat).map(a=>actionInfo(s,a));}
/** Does a career action at the highest tier open to you. Any opportunity it brings calls at Next Week. */
export function doAction(s,id){
 I.active(s);ensureStar(s);
 const a=ACTIONS.get(id)||I.fail('That action does not exist.'),info=actionInfo(s,a);
 if(info.locked)I.fail(info.locked);
 if(info.wait)I.fail(`You can do that again ${info.wait===1?'next week':`in ${info.wait} weeks`}.`);
 if(s.player.money<info.cost)I.fail(`You need ${I.money(info.cost)}.`);
 I.spendEnergy(s,info.energy,'do that');
 s.player.money+=info.pay-info.cost;
 const levelUps=addXp(s,{[a.stat]:info.xp});
 s.star.cooldowns[`do:${id}`]=s.week+restWeeks(a.tiers[info.tierIndex].restHours);
 s.star.done[`do:${id}:${info.tierIndex}`]=(s.star.done[`do:${id}:${info.tierIndex}`]||0)+1;
 const o=rollOpportunity(a.opportunities,I.rng(s),luckOf(s),leanOf(s));
 if(o)callLater(s,lucky(s,makeOffer(s,o,info.tierIndex,`do:${id}`),o));
 return {kind:'action',id,tier:info.tierIndex,title:info.title,stat:a.stat,xp:info.xp,energy:info.energy,cost:info.cost,pay:info.pay,levelUps,called:!!o};
}

// ---- celebrity grades (celebrity-tiers.js) ----
/** "B tier · National" (achievements.js tierLabel). */
export const tierLabel=i=>`${TIERS[i]} tier · ${STAR.prestige[i]}`;
/** Anyone's star grade from their name: a celebrity's, a booking host's, or D (personGrade). */
export const personGrade=name=>celebNamed(name)?.grade||STAR.peopleGrades.find(p=>p.name===name)?.grade||'D';
/** The grade of someone talking to you (speakerGrade): a celebrity's own, anyone else's from their name. */
export function speakerGrade(person){
 if(!person)return 'D';
 const c=person.id?CELEBS.get(person.id):null;
 return c?.grade||(person.grade&&person.grade!=='-'?person.grade:personGrade(person.name));
}
/** Who's talking when an offer is made: the celebrity, or someone from the industry (PoppyPhone.CallerOf). Someone
 * known only by their job gets a first name (classic-contact-names): "Marcus (Playlist curator)" on the nameplate, the
 * same Marcus on every call, DM and follow-up for this opportunity. `role` stays the bare job, for how they talk. */
export function callerOf(offer){
 const star=offer.who||offer.caller;
 if(star)return {name:star.name,id:star.id||null,star:true,grade:speakerGrade(star)};
 const o=OPPS.get(offer.id),job0=offer.job||o?.caller,role=(offer.inPerson&&job0?contactRole(offer):job0)||'your agent';
 // Named from the opportunity's own job, so the name holds in person and on the phone.
 // The nameplate names whose they are ("Dre Banks's manager", not "Their manager").
 const job=job0||'your agent',c=namedContact(job,offer.id),said=job0?namedContact(contactRole(offer),offer.id):c;
 return {name:`${c.first} (${said.label})`,first:c.first,label:said.label,intro:`${c.first}${said.intro.slice(said.first.length)}`,role,id:null,star:false,grade:'D'};
}
const costFor=id=>OPPS.get(id)?.costText||STAR.costFor.find(c=>c.id===id)?.text||'on the day';
const usd=n=>n>=1e6?`$${String(+(n/1e6).toFixed(n>=1e7?0:1))}M`:`$${Math.round(n).toLocaleString('en-US')}`;
const lowerFirst=t=>t?t[0].toLowerCase()+t.slice(1):t;

// ---- how callers open (so a run of calls doesn't sound like "Hey, it's X. Hey, it's Y.") ----
/** A steady pick from a list for this offer: the same call always reads the same, and calls in a row differ. */
export function pickFrom(offer,list){
 let h=Number(offer?.key)||0;for(const ch of String(offer?.id||''))h=(h*31+ch.charCodeAt(0))%9973;
 return list[h%list.length];
}
// Friends and stars calling you personally: casual.
const HELLO_FRIEND=[n=>`Hey, it's ${n}!`,n=>`${n} here!`,n=>`Hey you! It's ${n}.`,n=>`Guess who? It's ${n}.`,n=>`Hiii, it's ${n}.`];
// In the Realms these come by messenger as sealed letters, never phone calls: no "pick up", "calling" or "caught you".
const HELLO_DATE=[n=>`Hey, you. It's ${n}.`,n=>`It's ${n}. I was hoping this would find you.`,n=>`${n} here. Been thinking about you.`];
// A big name calling about business: warm, but to the point.
const HELLO_BUSINESS=[n=>`Hi, it's ${n}.`,n=>`${n} here. Read this one twice.`,n=>`${n}, writing to you myself.`,n=>`It's ${n}. Break the seal and hear me out.`,n=>`Hi! ${n} here.`];
// Someone from the industry, by their job: polite and professional.
const HELLO_ROLE=[r=>`Hi, this is ${r}.`,r=>`Hello, this is ${r}.`,r=>`Hi there! This is ${r}.`,r=>`Good, my rider found you. This is ${r}.`,r=>`Forgive the knock at your door. This is ${r}.`];
// Introducing themselves face to face.
const HELLO_FACE=[n=>`Hey! I'm ${n}.`,n=>`Hi! I'm ${n}. I had to come say hi.`,n=>`Sorry to interrupt. I'm ${n}.`,n=>`Hey, you! I'm ${n}.`];
// Someone from the industry who was in the room, by their job ("I'm the festival booker", "I'm from the fashion house").
const HELLO_FACE_ROLE=[r=>`Excuse me! ${r}.`,r=>`Hi, sorry to jump in. ${r}.`,r=>`Hey, got a second? ${r}.`,r=>`Don't go anywhere! ${r}.`];
const FROM_ROLES=/^the (fashion house|distributor|publisher|label|designer's team|brand's team)$/;
/** The contact's job as they'd say it in the room: "their manager" on Dre Banks's offer is "Dre Banks's manager". */
export function contactRole(offer){
 const role=offer.job||OPPS.get(offer.id)?.caller||'';
 if(offer.artist&&/^(their|the [A-Za-z&' ]+?'s) (manager|producer|A&R director)$/.test(role))return role.replace(/^(their|the [A-Za-z&' ]+?'s) /,`${offer.artist.name}'s `);
 if(!/^their /.test(role))return role;
 const t=plain(offerName(offer)),name=subj(t);
 return name!==t&&!/^(A|An|The) /.test(name)?role.replace(/^their /,`${name}'s `):role.replace(/^their /,'the ');
}
/** The same person back to back: no second "Hey, it's…". */
export const AGAIN=['Me again!','Also, one more thing.','Oh, and before I go…','It\'s me again. I\'ve got another one.','Also, while I have you…'];
/** Is this call from the same person as the one just before it? */
export function sameCaller(offer,prev){
 if(!prev||!offer||prev===offer)return false;
 const a=callerOf(offer),b=callerOf(prev);
 if(a.star&&b.star)return !!(a.id&&a.id===b.id)||a.name===b.name;
 // Two "show's producers" aren't the same person; the same job from the same opportunity is.
 return !a.star&&!b.star&&a.role===b.role&&offer.id===prev.id;
}
/** How someone opens a call: by who they are and what they're calling about. */
/** Half the time someone skips saying who they are: the nameplate (or the DM's header) already shows it. The same
 * person back to back never introduces themselves again either way. */
export const introSkipped=(offer,prev=null)=>!sameCaller(offer,prev)&&Word.skipsIntro(offer);
// In a DM: a typed hello, no "calling".
const HELLO_DM=[n=>`Hey! ${n} here.`,n=>`Hi, it's ${n}.`,n=>`Hey you, it's ${n}!`];
const HELLO_DM_ROLE=[r=>`Hi! This is ${r}.`,r=>`Hello, this is ${r}.`];
export function helloFor(offer,who=callerOf(offer)){
 if(Word.isDm(offer))return who.star?pickFrom(offer,HELLO_DM)(who.name):pickFrom(offer,HELLO_DM_ROLE)(who.intro);
 if(offer.inPerson&&!who.star){const r=contactRole(offer);return pickFrom(offer,HELLO_FACE_ROLE)(FROM_ROLES.test(r)?`I'm ${who.first} from ${r}`:`I'm ${who.intro}`);}
 if(offer.inPerson)return pickFrom(offer,HELLO_FACE)(who.name);
 const call=OPPS.get(offer.id)?.call;
 if(who.star)return pickFrom(offer,call==='date'?HELLO_DATE:offer.who?HELLO_FRIEND:offer.via?HELLO_BUSINESS:HELLO_FRIEND)(who.name);
 return pickFrom(offer,HELLO_ROLE)(who.intro);
}

// ---- what you did, for the follow-up call a week later ("After you played SXSW, …") ----
// Lowercases a title's opening word when it isn't a name: "A role…", "The cover of…", but not "The Neon Room".
const lowerA=t=>t?t.replace(/^(A|An|Your|Dinner|Front|Courtside|Two|Musical) |^The (?=[a-z])/,m=>m.toLowerCase()):t;
// Drops a title's asides: "Dre Banks, Poppywood's hottest rapper, wants" → "Dre Banks wants".
const plain=t=>t.replace(/, [^,]+,/g,'').replace(/, [^,]+$/,'').replace(/: /g,', ');
// Who's doing the offering in "X wants / offers / books … ".
const subj=t=>t.replace(/ (wants|offers|makes|asks|books|pays|adds|invites|puts)\b.*$/,'');
// Titles that are an instruction ("Play the sunset slot…"), as something you did.
const PAST=[['Bring out','brought out'],['Sell out','sold out'],['Feature on','featured on'],['Guest on','guested on'],['Co-headline','co-headlined'],['Play','played'],['Headline','headlined'],['Close','closed'],['Film','filmed'],['Sing','sang'],['Open','opened'],['Join','joined'],['Lead','led'],['Win','won'],['Trade','traded'],['Sit','sat'],['Walk','walked'],['Become','became'],['Busk','busked'],['Dance','danced'],['Ride','rode'],['Be','became'],['Host','hosted'],['Launch','launched'],['Sell','started selling'],['Voice','voiced'],['Hosting','hosted']];
const NOW_THEN={makes:'made',tops:'topped',samples:'sampled',goes:'went',is:'was',adds:'added'};
function pastOf(t){
 for(const [now,then] of PAST)if(t.startsWith(now+' '))return `you ${then} ${t.slice(now.length+1)}`;
 const m=t.match(/^(.+?) (makes|tops|samples|goes|is|adds) (.+)$/);
 if(m&&!/ (wants|offers) /.test(t))return `${lowerA(m[1])} ${NOW_THEN[m[2]]} ${m[3]}`;
 return `you landed ${lowerA(t)}`;
}
const AFTER={
 'opening-slot':t=>`you opened for ${t.replace(/^Open for /,'').replace(/ on her stadium tour$/,'')}`,
 'collab-offer':t=>`you got on that track with ${subj(t)}`,
 'label-offer':t=>`you took that meeting with ${subj(t)}`,
 'festival-slot':t=>`you played ${subj(t)}`,
 'tv-appearance':t=>`you went on ${subj(t).replace(/^The NFL$/,'the Super Bowl halftime show')}`,
 'radio-interview':t=>`you went on ${subj(t).replace(/^Zane Lowe$/,"Zane Lowe's show")}`,
 'magazine-cover':t=>`you made ${lowerA(t)}`,
 'brand-endorsement':t=>`you shot that campaign for ${subj(t)}`,
 'acting-role':t=>`you read for ${lowerA(t.replace(/^An audition for /,''))}`,
 'award-invite':t=>`you went to ${t.replace(/^An invite to /,'')}`,
 'celebrity-event':t=>`you went to ${t.replace(/^An invite to /,'')}`,
 'distribution-deal':t=>`you signed with ${subj(t)}`,
 'concert-booking':t=>`you headlined ${subj(t)}`,
 'paid-appearance':t=>`you did that paid gig for ${lowerA(subj(t))}`,
 'business-launch':t=>pastOf(t),
 'party-invite':t=>`you went to ${t.replace(/^(.+?) invites you to a house party$/,"$1's house party").replace(/^An invite to /,'')}`,
 'fashion-event':t=>`you went to ${t.replace(/^An invite to /,'')}`,
 'front-row':t=>`you sat ${lowerA(t)}`,
 'red-carpet-invite':t=>`you walked ${lowerA(t)}`,
 'cover-story':t=>`you did ${lowerA(t)}`,
 'reality-offer':t=>`you filmed for ${subj(t)}`,
 'documentary-offer':t=>`you let ${lowerA(subj(t))} film you`,
 'interview-special':t=>`you did ${lowerA(t)}`,
 'date-call':(t,x)=>`you went out with ${x.who||'them'}`,
 'private-gathering':t=>`you went to ${lowerA(t)}`,
 'fashion-ambassador':t=>`you signed on as ${subj(t)}'s ambassador`,
 'luxury-partnership':t=>`you partnered with ${subj(t)}`,
 'guest-appearance':t=>/^Hosting /.test(t)?pastOf(t):`you did ${lowerA(t)}`,
 'host-ceremony':t=>pastOf(t),
 'panel':t=>`you did ${lowerA(t)}`,
 'paid-exclusive':t=>`you made ${lowerA(t)}`,
 'sports-invite':t=>`you got ${lowerA(t)}`,
 'lifestyle-brand':t=>/^Open /.test(t)?pastOf(t):`you launched ${lowerA(t)}`,
 'brand-trip':t=>`you went on ${lowerA(t)}`,
 'intro-call':(t,x)=>`${x.who||'they'} introduced you to ${x.who2||'someone new'}`,
 'hang-out':(t,x)=>`you hung out with ${x.who||'them'}`,
 'playlist-add':t=>`${subj(t).replace(/^The indie/,'the indie')} picked up your song`,
 'remix-offer':t=>`${subj(t)} remixed your single`,
 'residency':t=>`you started that residency at ${subj(t)}`,
 'songwriting-deal':t=>`you signed with ${subj(t)}`,
 'producer-session':t=>`you got in the studio with ${subj(t)}`,
 'vocal-coach':t=>`you worked with ${lowerA(subj(t))}`,
 'choreographer':t=>`you worked with ${subj(t)}`,
 'stylist-offer':t=>`you let ${lowerA(subj(t))} dress you`,
 'designer-dress':t=>`you wore a look by ${subj(t).replace(/^Poppywood University design student /,'')}`,
 'voice-role':t=>/^Voice /.test(t)?pastOf(t):`you landed ${lowerA(t)}`,
 'music-show-win':t=>/^(Your|A) /.test(t)?`you ${/debut stage/.test(t)?'played':'got'} ${lowerA(t)}`:pastOf(t),
 'westend-lead':t=>/^Your own life story/.test(t)?'your life story hit the West End':pastOf(t),
 'couture-show':t=>/^Front row/.test(t)?`you sat ${lowerA(t)}`:pastOf(t),
 'eiffel-show':t=>pastOf(t).replace(/ sparkles$/,' sparkled'),
 'late-show':t=>/^Host and musical guest/.test(t)?'you hosted and played the season finale':/^Musical guest/.test(t)?`you were ${lowerA(t)}`:pastOf(t).replace(' and play ',' and played '),
};
// A city's own words, so "a five-dome tour of Japan" doesn't get "in Tokyo" tacked on.
const CITY_WORDS={tokyo:['Japan'],rio:['Rio','Brazil'],newyork:['New York']};
/** What you did, as words that fit after "After …": "you opened for Tate McRae in Paris". */
export function afterLine(offer,title=offerName(offer)){
 const t=plain(title),f=AFTER[offer.id]||OPPS.get(offer.id)?.after,who=offer.who?.name||offer.caller?.name,who2=offer.who2?.name;
 let line=f?f(t,{who,who2}):pastOf(t);
 const away=offerCity(offer),where=away&&away!==HERE?city(away).name:null;
 if(where&&![where,...(CITY_WORDS[away]||[])].some(w=>line.includes(w)))line+=` in ${where}`;
 return line;
}

// ---- what an offer's caller says (PoppyPhone.CallLines, Essential Popstar 2.5) ----
// What made them call: the move they saw, the moment they heard about, or the last break that led here. How it's said
// follows the noise around you (classic-word): talked down to when nobody knows you, hurried and deferential when
// everyone does, and backed by what's really going on (a song charting, a TikTok that blew up, a release).
/** How loud things are around you, next to whoever is making this offer: 'low', 'mid' or 'high'. */
export function buzzFor(s,offer,who=callerOf(offer)){
 const mine=gradeRank(artistGrade(s));
 const gap=who.star?gradeRank(who.grade)-mine:offer.jackpot?2:0;
 return Word.buzzLevel(s,{gap,fame:level(s,'fame'),momentum:s.sales?.momentum?.value??1,artistRank:gradeIndex(artistGrade(s))});
}
// A few moves are described the way people heard about them online ("play that studio session on YouTube", "the clip
// is everywhere"). Someone who was in the room and just watched you do it describes what happened in front of them.
const SEEN_HERE={
 'studio.freestyle':'freestyle in the booth','studio.session-video':'film that studio session','studio.meltdown':'lose it in the studio',
 'arena.fan-onstage':'pull that fan up on stage','police.mugshot':'pose for that mugshot','jet.selfie':'take that selfie at 40,000 feet',
 'backlot.vlog':'film your day-in-my-life vlog','backlot.self-tape':'film your self-tape','backlot.ad-lib':'ad-lib that line',
};
export const seenHere=(id,seen)=>SEEN_HERE[id]||seen;
function because(s,offer,who=callerOf(offer)){
 // Some calls carry their own reason: the song a music supervisor can't stop playing, a founder's pitch.
 if(offer.why)return offer.why;
 const [kind,key]=(offer.from||'').split(':');
 const ctx={kind:Word.speakerKind(offer,who.role),level:buzzFor(s,offer,who)};
 if(kind==='loc'){const m=MOVES.get(key);const saw=offer.inPerson?(offer.during?`I came for ${offer.during} and I just watched you`:'I just watched you'):offer.during?`I was at ${offer.during} and saw you`:'I saw you';
  return Word.heardLine(s,offer,{...ctx,seen:`${saw} ${m?withName(offer.inPerson?seenHere(key,m.seen):m.seen,m.needs,offer.with||null):'out there'}`});}
 if(kind==='met')return offer.inPerson?"I've been watching you all night. You've got something.":'We met the other night, remember?';
 if(kind==='social')return ({photo:'I saw the two of you together at The Prancing Pony. Half of Bree did.',date:'I heard about you two. The whole city has.',engage:'Congratulations on the engagement!',wed:'Congratulations on the wedding!',
  breakup:"I heard about the breakup. People can't stop talking about you.",feud:'That feud is all anyone is talking about.',makeup:'Good for you, ending that feud.'})[key]||'People are talking about you.';
 if(kind==='offer'){
  // Calls land a week later, so they name what you did ("after you played SXSW"), not "your last booking".
  if(offer.after)return Word.heardLine(s,offer,{...ctx,after:offer.after});
  return pickFrom(offer,['After that last booking, everyone wants a piece of you.','Ever since that last booking, your name keeps coming up.',"I heard how that last booking went. Word travels fast.","After that last booking? People can't stop talking about you."]);
 }
 if(kind==='plan')return 'I miss you!';
 if(kind==='clique')return "The whole crew's going to be there. Don't leave us hanging.";
 if(kind==='favor')return "I put in a word for you. Don't make me look bad.";
 const a=kind==='do'?ACTIONS.get(key):null;
 if(a)return Word.heardLine(s,offer,{...ctx,seen:`I saw you ${lowerFirst(here(a.name))}`});
 return Word.buzzFacts(s).length?Word.heardLine(s,offer,ctx):'People are talking about you.';
}
// What a series deal asks for each week, as its caller says it.
const OWE_WORDS={episode:'one tale',igPost:'one tale told at The Prancing Pony',ttPost:'one song on Hierarch Square',haul:'one showing of their wares in Bree market'};
// A jackpot offer says so: this one doesn't come around twice.
const JACKPOT_LINES=["I'll be honest, this doesn't come around twice.","This is the big one. Offers like this come once in a career.","I've never made a call like this. Nobody at your level gets this."];
/** The words of an offer, as paragraphs. Classic counts weeks, not hours, so "when" says the week it ends. */
export function callLines(s,offer,prev=null){
 const who=callerOf(offer),o=OPPS.get(offer.id),t=offerTerms(offer);
 // Back to back from the same person: no second introduction, and no second "why I called" if it's the same reason.
 const again=sameCaller(offer,prev),hello=again?pickFrom(offer,AGAIN):introSkipped(offer,prev)?null:helloFor(offer,who);
 const why=again&&prev.from===offer.from?'':because(s,offer,who);
 const lead=text=>why?`${why} ${text}`:text;
 const weeks=Math.max(0,(offer.expires??s.week+OFFER_WEEKS)-s.week);
  // Same deadline the offer card shows: "until the end of next week" while two weeks are left, otherwise "ends this week".
 // Where it is always names the city: it can only be taken there.
 const at=`It's at ${offerWhere(offer)}`;
 const close=Word.closeFor(offer,Word.speakerKind(offer,who.role));
 const when=Cal.isDated(offer)?`${at}, ${Cal.whenText(s,offer)}. ${close}`:weeks>1?`${at}. Come by before the end of next week. ${close}`:`${at}, this week only. ${close}`;
 const series=o.series?Socials.seriesTerms(offer):null;
 if(series)return [...(hello?[hello]:[]),...(why?[why]:[]),Word.dealLead(offer),`It's ${series.views?'up to ':''}${usd(series.views?series.weekly*2:series.weekly)} a week for ${series.weeks} weeks. All we need is ${OWE_WORDS[series.owe]||'you'}, every week. ${close}`];
 if(o.call==='date')return [...(hello?[hello]:[]),lead(again?'Let me take you out again.':'Let me take you out.'),when];
 if(o.call==='hangout')return [...(hello?[hello]:[]),lead(again?'Come hang out with me again.':'Come hang out with me.'),when];
 if(o.call==='intro')return [...(hello?[hello]:[]),lead(`There's someone I want you to meet: ${offer.who2?.name}.`),when];
 // Someone with an in says how they got you this; they say what it pays, or what it'll cost you, out loud.
 const inside=offer.via&&o.contactLine?o.contactLine:null;
 const money=t.cost>0?`It's ${usd(t.cost)} ${costFor(offer.id)}.`:t.cash>0?`It pays ${usd(t.cash)}.`:null;
 const rare=offer.jackpot?[pickFrom(offer,JACKPOT_LINES)]:[];
 const feat=Features.featurePitch(offer,who.star);
 return [...(hello?[hello]:[]),...(why?[why]:[]),...(inside?[inside]:[]),...(feat?[feat]:[]),...rare,Word.dealLead(offer),money?`${money} ${when}`:when];
}
/** The deal on the table while they talk: tier, stat, title and what saying yes is worth (SpeechCard's deal box). */
export function offerDeal(offer){
 const o=OPPS.get(offer.id),t=offerTerms(offer),stat=STAR.stats.find(x=>x.id===o.stat);
 const statName=id=>STAR.stats.find(y=>y.id===id)?.name||id;
 const small=[...(t.xp||[]).map(x=>`+${x.amount} ${statName(x.stat)}`),Label.isLabelOpp(offer.id)?'a term sheet to sign or turn down':t.cash>0?`+${usd(t.cash)}`:null,t.cost>0?`costs ${usd(t.cost)}`:null].filter(Boolean).join(' · ');
 const head=`${offer.jackpot?'💎 Once in a career · ':''}${tierLabel(Math.min(offer.tier,TIERS.length-1))} · ${stat?.icon||''} ${stat?.name||''}`.replace(/\s+/g,' ').trim();
 // A feature names its artist, so the card can show who it's for.
 const artist=offer.artist?{name:offer.artist.name,celebId:offer.artist.celebId||null,grade:offer.artist.grade,genre:offer.artist.genre||''}:null;
 const series=o.series?Socials.seriesTerms(offer):null;
 const pay=series?`${series.views?'Up to ':''}${usd(series.views?series.weekly*2:series.weekly)} a week`:Label.isLabelOpp(offer.id)?'Term sheet':t.cost>0?`Costs ${usd(t.cost)}`:t.cash>0?`Pays ${usd(t.cash)}`:'';
 return {head,title:offerName(offer),small:series?[small,series.line].filter(Boolean).join(' · '):small,series,travelPaid:!!offer.travelPaid,jackpot:!!offer.jackpot,artist,pay,tier:tierLabel(Math.min(offer.tier,TIERS.length-1)),stat:stat?`${stat.icon||''} ${stat.name||''}`.trim():''};
}

// ---- opportunities: showing up and passing ----
export function offerInfo(s,offer){
 const o=OPPS.get(offer.id),t=offerTerms(offer);
 return {...offer,medium:offer.medium||'scene',series:o.series?Socials.seriesTerms(offer):null,title:offerName(offer),blurb:cityText(offerCity(offer)||HERE,streamCity(offerCity(offer))?.renames[offer.id]?.blurb||o.blurb),from:offerFrom(offer),stat:o.stat,grade:t.grade,xp:t.xp,cash:Label.isLabelOpp(offer.id)?0:t.cash,termSheet:Label.isLabelOpp(offer.id),cost:t.cost,jackpot:!!offer.jackpot,jackpotMult:offer.jackpot?.mult||0,energy:energyFor(o.showMinutes),placeName:offerPlace(offer)?.name||o.place,where:offerWhere(offer),city:offerCity(offer),cityName:offerCity(offer)?city(offerCity(offer)).name:null,away:!!offerCity(offer)&&offerCity(offer)!==HERE,weeksLeft:Math.max(0,offer.expires-s.week),kit:o.kit,call:o.call,role:o.caller,contactLine:o.contactLine,
  dated:Cal.isDated(offer),upcoming:Cal.isUpcoming(s,offer),weeksAway:Cal.isDated(offer)?Math.max(0,offer.on-s.week):0,when:Cal.whenLabel(s,offer),whenText:Cal.whenText(s,offer),soon:Cal.relativeWhen(s,offer),
  clashes:Cal.clashesFor(s,offer,offerName),clashed:null,canMove:!Cal.moveBlock(s,offer)};
}
/** When it is, for the deal box: "Sat, 2nd week of March". */
export const offerWhen=(s,offer)=>{const sr=Socials.seriesTerms(offer);if(sr)return `Starts the week you sign · ${sr.weeks} weeks · from anywhere`;return `${Cal.whenLabel(s,offer)} · ${offerWhere(offer)}${offer.travelPaid&&offerCity(offer)&&offerCity(offer)!==HERE?' · travel paid':''}`;};
/** You've said yes to it (or it's a storyline date, which only exists once you've said yes, or a summons). */
export const isBooked=o=>!!(o?.booked||o?.story);
/** Calls and asks you haven't answered yet, soonest first. They aren't on your schedule: say yes and they go on it,
 * say no or let them run out and they're gone, at no cost. */
export function awaitingAnswer(s){
 ensureStar(s);
 return s.star.offers.filter(o=>!isBooked(o)).map(o=>offerInfo(s,o)).sort((a,b)=>(a.dated?a.on:s.week)-(b.dated?b.on:s.week)||(a.day??-1)-(b.day??-1));
}
/** Everything you've said yes to, soonest first, as weeks: [{week,label,offers}]. Unanswered calls are in
 * awaitingAnswer, not here. */
export function schedule(s){
 ensureStar(s);const rows=new Map();
 for(const o of s.star.offers.filter(isBooked)){const w=Cal.isDated(o)?Math.max(s.week,o.on):s.week;if(!rows.has(w))rows.set(w,[]);rows.get(w).push(offerInfo(s,o));}
 for(const w of [...rows.keys()])rows.get(w).sort((a,b)=>(a.day??-1)-(b.day??-1));
 return [...rows.entries()].sort((a,b)=>a[0]-b[0]).map(([week,offers])=>({week,number:Cal.weekNumber(week),label:week===s.week?`This week · ${weekLabel(s,week)}`:week===s.week+1?`Next week · ${weekLabel(s,week)}`:WeekLabel(s,week),offers,tour:Cal.tourNights(s,week).map(n=>({...n,dayName:Cal.SHORT_DAYS[n.day]}))}));
}
/** The opportunities you can take at a place, here in this city, this week. */
export const offersAt=(s,pl)=>s.star.offers.filter(o=>o.place===pl&&!OPPS.get(o.id)?.series&&(!offerCity(o)||offerCity(o)===HERE)&&!Cal.isUpcoming(s,o)).map(o=>offerInfo(s,o));
export const allOffers=s=>{ensureStar(s);return s.star.offers.map(o=>offerInfo(s,o));};
/** Shows up for an opportunity at its place: its XP and cash, the people it brings into your life, and maybe a bigger
 * follow-up one tier higher, which calls at Next Week. */
export function showUp(s,key,at){
 I.active(s);ensureStar(s);
 const offer=s.star.offers.find(o=>o.key===key)||I.fail('That opportunity has passed.');
 if(Cal.isUpcoming(s,offer))I.fail(`That's ${Cal.whenText(s,offer)}. Come back that week.`);
 const stage=Cal.onStage(s,offer);
 if(stage)I.fail(`You're on stage with ${stage.tour} at ${stage.venue} that night.`);
 const where=offerCity(offer);
 if(where&&where!==cityOf(s).id)I.fail(`This happens in ${city(where).name}. Fly there from the airport.`);
 if(at!==offer.place)I.fail(`This happens at ${offerWhere(offer)}.`);
 Drama.barredCheck(s,at);
 const o=OPPS.get(offer.id),t=offerTerms(offer),info=offerInfo(s,offer);
 if(s.player.money<t.cost)I.fail(`You need ${I.money(t.cost)}.`);
 // A label meeting doesn't pay on the spot: it puts a term sheet on the Record Label page (classic-label). While
 // you're signed, other labels are turned away.
 const labelMeeting=Label.isLabelOpp(offer.id);
 if(labelMeeting&&Label.isSigned(s))I.fail(`You're signed to ${s.recordLabel.contract.label}. Your contract doesn't let you take other label meetings.`);
 I.spendEnergy(s,info.energy,'show up');
 const cash=labelMeeting?0:t.cash;
 s.player.money+=cash-t.cost;
 recordMoved(s,cash,offerName(offer));
 const gains=Object.fromEntries(t.xp.map(x=>[x.stat,x.amount])),levelUps=addXp(s,gains);
 const clashed=[];
 s.star.offers=s.star.offers.filter(x=>x!==offer);
 s.star.done[`${offer.id}:${offer.tier}`]=(s.star.done[`${offer.id}:${offer.tier}`]||0)+1;
 // A cover before there's any music to sell (Career Paths: Nepo baby).
 if(offer.id==='magazine-cover'&&!s.packages.released.some(p=>p.isPlayerPackage!==false&&p.type==='Studio Recording'))logPath(s,'cover.before-music',{});
 recordScreenCredit(s,offer,info.title,cash);
 Love.shownUp(s,offer);
 const legacy=Legacy.shownUp(s,offer);
 // Getting to know them: a date makes you a couple, a night out they invited you to counts double, and an
 // introduction gets you acquainted with whoever you were introduced to.
 const who=offer.who&&CELEBS.get(offer.who.id);
 if(who&&o.call==='date'){meet(s,who,FRIENDS_AT);addPartner(s,who.id);}
 if(who&&o.call==='hangout')meet(s,who,2);
 if(who&&o.call==='intro'){meet(s,who,1);const w2=offer.who2&&CELEBS.get(offer.who2.id);if(w2){const e=meet(s,w2,0);e.introduced=true;}}
 const next=rollOpportunity(o.leadsTo,I.rng(s),luckOf(s),leanOf(s));
 // A follow-up is one tier above the offer you'd have had: a jackpot's comes from your own tier, not the jackpot's.
 const nextTier=(offer.jackpot?offer.jackpot.from:offer.tier)+1;
 const followUp=next?callLater(s,lucky(s,makeOffer(s,next,nextTier,`offer:${o.id}`,{extra:{after:afterLine(offer,info.title),...(offer.xpTier!=null?{xpTier:offer.xpTier+1}:{})}}),next)):null;
 // Showing up to the big one leaves a glow: a week of playing a level higher.
 const glow=offer.jackpot?Luck.JACKPOT_GLOW.stats.map(stat=>Luck.addBoost(s,stat,Luck.JACKPOT_GLOW.amount,Luck.JACKPOT_GLOW.weeks,'jackpot')):[];
 // A storyline's date moves its story on; anything can go wrong on the day.
 const story=offer.story?Stories.show(s,offer).text:'';
 // A feature: the song you just recorded comes out under the artist's name with you on it.
 const feature=Features.recordFeature(s,offer);
 const sheet=labelMeeting?Label.termSheet(s,offer.id,offer.tier):null;
 Drama.afterShow(s,offer,cash);if(!offer.story)Stories.afterMove(s,offer.id);Wellness.afterShow(s,offer);
 // Some Vice City opportunities push your operation: a write-up in the Gazette, an investor, a friend on the force.
 const promo=isVice(HERE)?Push.applyPush(s,offer.id,Push.PUSH_OFFERS):null;
 // How it went (a win, a placing, a brand job, a clip that blew up): classic-stream-deals.js.
 const stream=isVice(HERE)&&Stream.BANNERMEN?Stream.streamOffer(s,o,offer.tier,info.title,Deals.offerOutcome(s,offer.id,offer.tier,info.title)):null;
 return {kind:'offer',promo,stream,story:story||legacy||(feature?Features.featureLine(feature):'')||(sheet?`${sheet.label} put a ${Label.TYPES[sheet.type].name.toLowerCase()} offer on the table. It's waiting on the Record Label page in Career.`:''),termSheet:sheet?sheet.id:null,id:offer.id,title:info.title,place:offer.place,kit:o.kit,gains,cash,cost:t.cost,energy:info.energy,levelUps,followUp:!!followUp,jackpot:!!offer.jackpot,boosts:glow.map(b=>({stat:b.stat,amount:b.amount,weeks:b.until-b.from})),clashed,partner:o.call==='date'?who?.name:null,who:offer.who||offer.caller||null,who2:offer.who2||null};
}
/** The opportunities that put you on screen in a part: acting and voice roles, and your cameo in your biopic. */
export const SCREEN_ROLES=new Set(['acting-role','voice-role','biopic-cameo']);
/** Keeps a screen role you showed up for on s.star.credits, with the week it was shot and what it paid, so the IMDb
 * app can list it on your name page. A biopic cameo keeps the studio and the star playing you. Older saves only have
 * the s.star.done counts, which the IMDb app reads for roles from before this log. */
function recordScreenCredit(s,offer,title,cash){
 if(!SCREEN_ROLES.has(offer.id))return;
 const story=offer.story?Stories.activeStories(s).find(x=>x.key===offer.story):null;
 (s.star.credits=s.star.credits||[]).push({id:offer.id,tier:offer.tier,week:s.week,title,cash,
  ...(offer.who?{who:{id:offer.who.id,name:offer.who.name}}:{}),...(story?.studio?{studio:story.studio}:{})});
}
export const CANCEL_HIT=.3;
/** Passing. On something you said yes to, that's cancelling, even when it's lost to a clash: they'll remember, and it
 * gets around. Still lighter than not turning up at all. Returns {text}. */
export function pass(s,key){
 ensureStar(s);const offer=s.star.offers.find(o=>o.key===key)||I.fail('That opportunity has passed.');
 if(offer.story){Stories.passStory(s,offer);return {text:'You let it go.'};}
 s.star.done[`pass:${offer.id}`]=(s.star.done[`pass:${offer.id}`]||0)+1;
 s.star.offers=s.star.offers.filter(o=>o!==offer);
 if(!offer.booked)return {text:'Passed.'};
 const who=offer.who||offer.caller,e=who?.id&&s.star.circle[who.id];
 if(e&&e.tie!=='feud')e.bond=Math.max(0,(e.bond||0)-1);
 const lost=Drama.hurt(s,[{stat:'celebrity',amount:CANCEL_HIT}]).lost;
 return {text:`You cancelled ${offerName(offer)}.${who?.name?` ${who.name} won't forget it.`:''}${lost.length?` −${lost[0].amount} Patronage XP.`:''}`,lost};
}
/** Asks to move a booking with a set night to one a week or two later. Once per booking; court dates don't move.
 * A storyline always moves, for a little Patronage; anyone else may say no. Returns {moved,text}. */
export function moveOffer(s,key){
 I.active(s);ensureStar(s);const offer=s.star.offers.find(o=>o.key===key)||I.fail('That opportunity has passed.');
 const block=Cal.moveBlock(s,offer);if(block)I.fail(block);
 const who=offer.who||offer.caller,e=who?.id&&s.star.circle[who.id],name=offerName(offer);
 offer.moved=true;
 if(!offer.story&&Cal.roll(s)<Cal.MOVE_REFUSE_ODDS)return {moved:false,text:`${who?.name||'They'} won't move ${name}. It's ${Cal.whenText(s,offer)} or not at all.`};
 const n=Cal.laterNight(s,offer);Cal.dateOffer(offer,n.on,n.day);
 if(e&&e.tie!=='feud')e.bond=Math.max(0,(e.bond||0)-1);
 const lost=offer.story?Drama.hurt(s,[{stat:'celebrity',amount:.2}]).lost:[];
 return {moved:true,text:`Moved: ${name} is now ${Cal.whenText(s,offer)}.${lost.length?` −${lost[0].amount} Patronage XP for the hassle.`:''}`,lost};
}
/** Saying yes to an opportunity: not showing up for it now has consequences. */
export const book=(s,key)=>{
 ensureStar(s);const o=s.star.offers.find(x=>x.key===key);
 // A series deal (a podcast, an ambassador contract, the Creator Fund) is signed on the spot and runs from this week (classic-socials).
 if(o&&OPPS.get(o.id)?.series)return Socials.signDeal(s,o);
 Drama.book(s,key);if(o&&o.bookedOn==null)o.bookedOn=s.week;
};

// ---- follow-ups: the person checks in on something you said yes to ahead of time ----
// They start the week after you said yes and come every week until the night: a thank-you first, a word each week in
// between, and a "still on for this week?" the week it happens (a night next week just gets that one). They come from
// the same person, the same way the offer did (a DM, a call or in person). There's one warm reply and no backing out;
// answering changes nothing about the booking, its pay or its odds.
export const FOLLOWUP_MIN_WEEKS=1;
/** The kind of the n-th weekly check-in between the thank-you and the week of: 'mid', 'mid2', 'mid3'... */
const midKind=n=>n<=1?'mid':`mid${n}`;
export const isMidKind=kind=>/^mid\d*$/.test(kind||'');
/** The weeks a booked offer's follow-ups arrive: [{kind,week}], one a week from the week after you said yes. */
export function followupPlan(offer){
 if(!offer?.booked||offer.story||offer.bookedOn==null||!Cal.isDated(offer))return [];
 const ahead=offer.on-offer.bookedOn;if(ahead<FOLLOWUP_MIN_WEEKS)return [];
 const plan=[];
 if(ahead>=2)plan.push({kind:'thanks',week:offer.bookedOn+1});
 for(let w=offer.bookedOn+2,n=1;w<offer.on;w++,n++)plan.push({kind:midKind(n),week:w});
 plan.push({kind:'soon',week:offer.on});
 return plan;
}
// A thank-you, by who's saying it. {thing} is what it is in their words.
const THANKS={
 exec:['Thanks again for saying yes to {thing}. Everyone here is really happy about it.','Just wanted to say thank you for agreeing to {thing}. The whole team is buzzing.'],
 booker:['Thanks for jumping on {thing}. We are all set on our end.','So glad you said yes to {thing}. It is going to be great.'],
 brand:["We're so excited you're doing {thing} with us!",'Thank you for saying yes to {thing}. The whole team was cheering.'],
 media:['Thanks again for agreeing to {thing}. We are really looking forward to it.'],
 creator:['Thank you for saying yes to {thing}! This is going to be so good.'],
 host:["So happy you're coming to {thing}! It won't be the same without you."],
 star:["Really glad you said yes to {thing}. It's going to be fun."],
 friend:["I'm so happy you said yes to {thing}!"],
};
// A weekly check-in, by how many weeks are left.
const MID={
 1:['{thing} is next week!','Only a week to go until {thing}.','Next week is {thing}. Getting close now.'],
 2:['Can you believe {thing} is only a couple of weeks away?','Two weeks until {thing}.','Two weeks to go until {thing}.'],
 more:['Still counting down to {thing}.',"{thing} is {left} weeks away and we're already talking about it.",'Just checking in. {thing} is coming up in {left} weeks.'],
};
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
// The week of, before their own line: checking you're still coming without asking you to confirm anything.
const SOON={business:['Hope your week is going well.','Quick note so you have it.','All set on our end.'],friend:['Hey!','Hiii!']};
const REPLIES={
 thanks:{business:['Thank you! See you there.',"Thanks for having me. Can't wait."],friend:["Can't wait! 😊",'Me too!']},
 mid:{business:['Same here. Counting down.','Love to hear it.'],friend:['Same!! 🥳','Love that.']},
 soon:{business:["I'll be there.",'See you there!'],friend:["Wouldn't miss it.",'See you this week! 😊']},
};
const fill=(t,v)=>t.replace(/\{(\w+)\}/g,(m,k)=>v[k]??m);
const tidy=t=>t.replace(/\bIt is going\b/g,"It's going").replace(/\bWe are\b/g,"We're").replace(/\byou are\b/g,"you're");
/** What they say in a follow-up, and the warm reply you give (one; they answer either way). */
export function followupLines(s,offer,kind){
 const o=OPPS.get(offer.id),who=callerOf(offer),sk=Word.speakerKind(offer,who.role);
 const words=FOLLOWUPS[offer.id]||{thing:FOLLOWUP_KIT[o?.kit]||'it'};
 // Timing is only ever relative ("this week", "next week", "in 2 weeks"), never the weekday.
 const v={thing:words.thing,place:offerWhere(offer),who:offer.who?.name||who.first||who.name};
 const casual=sk==='friend'||sk==='host'||(sk==='star'&&!!offer.who),side=casual?'friend':'business';
 const salt=`${offer.key}:${kind}`,pick=list=>Word.pickBy(offer,salt,list);
 // Their own line for this opportunity goes in the first check-in, or with the thank-you when there's no week between.
 const plan=followupPlan(offer),hasMid=plan.some(p=>isMidKind(p.kind));
 let lines;
 if(kind==='thanks')lines=[pick(THANKS[sk]||THANKS.booker),...(words.mid&&!hasMid?[words.mid]:[])];
 else if(isMidKind(kind)){
  const week=plan.find(p=>p.kind===kind)?.week,left=Math.max(1,offer.on-(week??s.week));
  const opener=cap(fill(pick(MID[left]||MID.more),{...v,left}));
  lines=kind==='mid'&&words.mid?[opener,words.mid]:[opener,left===1?`It's next week, at ${v.place}.`:`It's in ${left} weeks, at ${v.place}.`];
 }
 else lines=words.soon?(/^Still on/.test(words.soon)?[words.soon]:[pick(SOON[side]),words.soon]):[pick(SOON[side]),`Still on for this week? See you at ${v.place}.`];
 lines=lines.map(t=>tidy(fill(t,v)));
 if(Word.isDm(offer))lines[lines.length-1]=Word.withEmoji(offer,lines[lines.length-1],salt);
 const replies=[fill(pick((REPLIES[isMidKind(kind)?'mid':kind]||REPLIES.soon)[side]),v)];
 return {lines,replies,thing:words.thing};
}
/** Follow-ups due this week, added to their offers. Read from the save only: no dice. */
function followupsWeek(s){
 const out=[];
 for(const o of s.star.offers){
  for(const p of followupPlan(o)){
   if(p.week!==s.week||(o.nudges||[]).some(n=>n.kind===p.kind))continue;
   // The words are kept with it, so the message reads the same every time you open it.
   const f=followupLines(s,o,p.kind);
   (o.nudges||(o.nudges=[])).push({kind:p.kind,week:s.week,read:false,replied:null,lines:f.lines,replies:f.replies});
   out.push({key:o.key,kind:p.kind,medium:o.medium||'scene'});
  }
 }
 return out;
}
/** You answered a follow-up (`reply` is what you said; null when you hung up on the call). Nothing else changes. */
export function answerFollowup(s,key,kind,reply=null){
 ensureStar(s);const o=s.star.offers.find(x=>x.key===key);const n=o?.nudges?.find(x=>x.kind===kind);
 if(!n)return {text:''};n.read=true;if(reply)n.replied=reply;return {text:reply||''};
}

// ---- the people in the room (life.js social actions, simplified) ----
export const gradeXp=grade=>(STAR.socialGradeXp.find(g=>g.grade===grade)||{times:.5}).times;
export function socialOptions(s,celebId){
 ensureStar(s);
 const c=CELEBS.get(celebId),e=circleOf(s,celebId),tie=isPartner(s,celebId)?'dating':e?.tie||'';
 if(tie==='feud')return [{id:'makeup',icon:'🕊️',name:'Offer a truce',energy:5,xp:0,wait:0}];
 return [...STAR.social.filter(x=>x.id==='chat'||x.id==='photo'||(x.id==='date'&&tie==='friends'&&Love.canRomance(c))||(x.id==='breakup'&&tie==='dating')).map(x=>({...x,energy:SOCIAL_ENERGY[x.id],xp:Math.round(x.xp*gradeXp(c.grade)),wait:x.id==='chat'||x.id==='photo'?cooldownLeft(s,`social:${x.id}:${celebId}`):0})),
  ...(tie!=='dating'&&e?[{id:'feud',icon:'😤',name:'Start a public feud',energy:5,xp:0,wait:0}]:[])];
}
/** Talk, a photo together, asking them out or breaking up with someone at the place you're at. */
export function social(s,kind,celebId,at){
 I.active(s);ensureStar(s);
 if(at)Drama.barredCheck(s,at);
 // Feuds (classic-drama): start one with someone you know, or offer a rival a truce face to face.
 if(kind==='feud')return Drama.pickFight(s,celebId,at);
 if(kind==='makeup'){const r=Drama.tryTruce(s,celebId,at);return {kind:'social',social:'makeup',who:r.who,whoId:celebId,xp:0,energy:5,levelUps:{},rejected:!r.landed,tie:circleOf(s,celebId)?.tie};}
 const act=SOCIAL.get(kind)||I.fail('That action does not exist.'),c=CELEBS.get(celebId)||I.fail('They are not here.');
 if(Drama.isFeuding(s,celebId))I.fail(`You're feuding with ${c.name}. Offer a truce first.`);
 if(at&&!presentAt(s,at).some(x=>x.id===celebId))I.fail(`${c.name} isn't here this week.`);
 const e=circleOf(s,celebId),tie=isPartner(s,celebId)?'dating':e?.tie||'',gap=gradeIndex(c.grade)-artistTier(s);
 if(act.needs.length&&!act.needs.includes(tie))I.fail(kind==='date'?`You and ${c.name} aren't friends yet.`:`You and ${c.name} aren't together.`);
 // Who's within your reach: nobody more than two grades above you talks to you until you've been introduced.
 if(gap>2&&!e)I.fail(`${c.name}'s people step in: "Not right now." You need someone to introduce you first.`);
 if(kind==='date'&&!Love.canRomance(c))I.fail(`${c.name} is sworn to the road ahead, not to romance. Keep them as a friend.`);
 if(kind==='date'&&gap>1)I.fail(`${c.name} only dates people at their level. Climb a grade first.`);
 const key=`social:${kind}:${celebId}`;
 if((kind==='chat'||kind==='photo')&&cooldownLeft(s,key))I.fail(`You've already done that with ${c.name} this week.`);
 I.spendEnergy(s,SOCIAL_ENERGY[kind],kind==='chat'?'talk':'do that');
 if(kind==='chat'||kind==='photo')s.star.cooldowns[key]=s.week+1;
 // Someone from your clique's rival may not give you the time of day.
 const snub=(kind==='chat'||kind==='photo')?Love.snubbedBy(s,celebId):null;
 if(snub)return {kind:'social',social:kind,who:c.name,whoId:c.id,brushed:true,rival:snub,xp:0,energy:SOCIAL_ENERGY[kind],levelUps:{}};
 // Someone above you can turn you down when you ask them out.
 if(kind==='date'&&gap>=1&&I.rng(s)<.3){if(e)e.bond=Math.max(0,e.bond-1);return {kind:'social',social:kind,who:c.name,rejected:true,xp:0,levelUps:{}};}
 const xp=Math.round(act.xp*gradeXp(c.grade)),levelUps=addXp(s,{celebrity:xp});
 if(kind==='chat'||kind==='photo'){meet(s,c,1);Love.seenWith(s,c.id);}
 if(kind==='date'){meet(s,c,0);addPartner(s,c.id);}
 if(kind==='breakup'){Love.brokeUp(s,c.id);const m=meet(s,c,0);m.tie='acquainted';m.bond=0;Drama.ensureDrama(s);s.star.drama.counts['social:breakup']=(s.star.drama.counts['social:breakup']||0)+1;}
 const o=rollOpportunity(act.opportunities,I.rng(s),luckOf(s),leanOf(s));
 const offer=o?offerNow(s,lucky(s,atOwnXp(s,makeOffer(s,o,playTier(s,o.stat),key,{face:c}),o),o)):null;
 return {kind:'social',social:kind,who:c.name,whoId:c.id,xp,energy:SOCIAL_ENERGY[kind],levelUps,offer,tie:circleOf(s,c.id)?.tie};
}

/** How an offer reaches you: 'scene', 'call', 'instagram' or 'tiktok' (classic-word mediumFor). */
export function deliveryFor(s,offer){
 const o=OPPS.get(offer.id),tt=s.tiktok?.profile?.username;
 // Something a post brought comes back through the same app's DMs.
 const app=offer.viaApp||o?.app;
 // Fantasy World has no Instagram or TikTok: offers come in person or by messenger (the 'call' scene).
 if(isVice(HERE))return Word.mediumFor(offer,{role:o?.caller||'',fame:level(s,'fame'),plan:o?.call==='plan',accounts:{instagram:false,tiktok:false}});
 if(app==='instagram'&&s.instagram?.username)return 'instagram';
 if(app==='tiktok'&&tt&&tt!=='@your_username')return 'tiktok';
 return Word.mediumFor(offer,{role:o?.caller||'',fame:level(s,'fame'),plan:o?.call==='plan',accounts:{instagram:!!s.instagram?.username,tiktok:!!tt&&tt!=='@your_username'}});
}
/** The offers waiting for an answer in your DMs on one app, newest first. */
export function dmOffers(s,app){
 ensureStar(s);
 return s.star.offers.filter(o=>o.medium===app&&!isBooked(o)).map(o=>offerInfo(s,o)).sort((a,b)=>b.key-a.key);
}
/** DM threads on one app: offers waiting for an answer, and booked ones whose sender has checked in since. Newest
 * activity first. */
export function dmThreads(s,app){
 ensureStar(s);
 const lastNudge=o=>Math.max(-1,...(o.nudges||[]).map(n=>n.week));
 const open=s.star.offers.filter(o=>o.medium===app&&!isBooked(o)).sort((a,b)=>b.key-a.key);
 const booked=s.star.offers.filter(o=>o.medium===app&&o.booked&&o.nudges?.length).sort((a,b)=>lastNudge(b)-lastNudge(a)||b.key-a.key);
 return [...open,...booked].map(o=>offerInfo(s,o));
}
/** Unread DMs on one app: offers not opened yet, and follow-ups not read yet. */
export const dmUnread=(s,app)=>dmThreads(s,app).filter(o=>isBooked(o)?(o.nudges||[]).some(n=>!n.read):!o.dmRead).length;

// ---- Next Week ----
/** Calls come in, old offers run out, and new people turn up at each place. */
export function starWeek(s,result){
 ensureStar(s);const st=s.star;
 // Storylines and trouble settle first: what you said yes to and never showed up for, court dates, rivals hitting back.
 Stories.storiesWeek(s,result);Drama.dramaWeek(s,result);
 const idle=settleEvent(s);
 const expired=st.offers.filter(o=>o.expires<=s.week);
 st.offers=st.offers.filter(o=>o.expires>s.week);
 viceWeekCalls(s);
 const calls=st.pending.splice(0).map(o=>offerNow(s,dateCall(s,o)));
 // How each call reaches you: in person, a phone call, or a DM (classic-word). Read from the save only, no dice.
 for(const o of calls){o.medium=deliveryFor(s,o);if(Word.isDm(o))o.said=callLines(s,o);}
 const nudges=followupsWeek(s);
 const woreOff=Luck.boostsWeek(s);
 result.star={calls:calls.map(o=>offerInfo(s,o)),nudges:nudges.map(n=>({...offerInfo(s,s.star.offers.find(o=>o.key===n.key)),nudge:n.kind})),expired:expired.map(o=>offerName(o)),grade:artistGrade(s),woreOff,...(idle?{idleEvent:idle}:{})};
}

// ---- Vice City: the street calls on its own ----
// Popstar's weekly calls came from your songs, your socials and your agent; none of those exist in Vice City, so on
// their own the only opportunities were the ones a map action happened to roll. Now the street calls every week
// (VICE_WEEK_CALLS): from the places you've been since last week, from the city at large and, while an operation is
// live, from the people it attracts, who say they called because of it. Personal ones (hanging out, dates,
// introductions) still only come from people you meet.
const PUSH_CALL_IDS=new Set(VICE_PUSH_CALLS);
export function viceWeekPool(s){
 const st=s.star,live=(s.ops?.list||[]).filter(o=>o.status==='setup'||o.status==='running');
 const w=new Map(),add=(id,n)=>{const o=OPPS.get(id);if(o&&VICE_OPP_IDS.has(id)&&!o.call&&(!PUSH_CALL_IDS.has(id)||live.length))w.set(id,(w.get(id)||0)+n);};
 for(const o of VICE_OPPORTUNITIES)if(!PUSH_CALL_IDS.has(o.id))add(o.id,1);
 // What you did since last week: the opportunities those actions could have brought.
 const before=st.viceSeen||{};
 for(const [k,n] of Object.entries(st.done||{})){if(!k.startsWith('loc:')||n<=(before[k]||0))continue;for(const x of MOVES.get(k.slice(4))?.opportunities||[])add(x.id,3);}
 for(const op of live){for(const id of VICE_OP_LEADS[op.kind]||[])add(id,5);for(const id of VICE_PUSH_CALLS)add(id,3);}
 // Something already on your list doesn't call twice.
 for(const o of [...st.offers,...st.pending])w.delete(o.id);
 return {weights:w,live};
}
// The street rolls its own dice, seeded from the save and the week, so every other roll stays exactly as it was.
function viceWeekCalls(s){
 if(!isVice(HERE))return [];
 const main=s.rng;s.rng=((main>>>0)^0x7f4a7c15^Math.imul(s.week+1,0x9e3779b1))>>>0;
 try{return streetCalls(s);}finally{s.rng=main;}
}
function streetCalls(s){
 const st=s.star,{weights,live}=viceWeekPool(s);
 st.viceSeen=Object.fromEntries(Object.entries(st.done||{}).filter(([k])=>k.startsWith('loc:')));
 const count=VICE_WEEK_CALLS.base+(live.length?VICE_WEEK_CALLS.live:0),made=[];
 for(let i=0;i<count&&weights.size;i++){
  let at=I.rng(s)*[...weights.values()].reduce((t,n)=>t+n,0),id=null;
  for(const [k,n] of weights){if(at<n){id=k;break;}at-=n;}
  id??=[...weights.keys()].pop();weights.delete(id);
  const o=OPPS.get(id),op=live.find(x=>(VICE_OP_LEADS[x.kind]||[]).includes(id))||(PUSH_CALL_IDS.has(id)?live[0]:null);
  const why=op?I.pick(s,VICE_OP_WHY[op.status]||VICE_OP_WHY.running).replace('{op}',op.name):null;
  made.push(callLater(s,lucky(s,atOwnXp(s,makeOffer(s,o,playTier(s,o.stat),'street:week',{extra:why?{why,forOp:op.id}:{}}),o),o)));
 }
 return made;
}

// For classic-love.js: making and placing offers, XP and meeting people.
export const starInternals={makeOffer,offerNow,callLater,addXp,meet,lucky,atOwnXp,pinCity};
export {Cal as calendar};
