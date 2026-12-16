// Classic mode: lucky breaks (Essential Popstar 2.5's PoppyLuck.cs and StatBoost, ported to Classic's weeks).
//
// Two pieces, both kept out of the main dice so a seeded game plays the same until luck actually strikes:
// - Jackpot offers: now and then an opportunity comes in as the version two tiers above yours, paying 3 to 5× your
//   usual fee. About 1% a roll, a little more with Patronage and friends, doubled your first week in a new city, never
//   more than 4%, and never twice within JACKPOT_COOLDOWN weeks. XP stays at your own tier.
// - Temporary boosts: a stat plays one or two levels higher for a week or two (what offers and moves you get), then
//   wears off. XP is never touched, so nothing you keep comes from a boost. A +2 boost steps down to +1 halfway.
//
// State lives in s.star.luck: {boosts:[{stat,amount,from,until,why}],jackpotWeek,rng,cities:{id:firstWeek}}.
import {internals as I} from './classic.js';
import {DEFAULT_CITY} from './classic-cities.js';

export const JACKPOT_CHANCE=.01,JACKPOT_MAX=.04,JACKPOT_COOLDOWN=4,NEW_CITY_LUCK=2,FRIEND_LUCK=.05,FRIEND_LUCK_CAP=10;
export const JACKPOT_STEPS=2,JACKPOT_MULT=[3,5];
export const BOOST_MAX=2;
/** The glow from showing up to a jackpot: +1 Renown and Patronage for a week. */
export const JACKPOT_GLOW={stats:['fame','celebrity'],amount:1,weeks:1};

export function ensureLuck(s){
 const st=s.star||(s.star={});
 const l=st.luck||(st.luck={});
 l.boosts=Array.isArray(l.boosts)?l.boosts:[];
 l.jackpotWeek=l.jackpotWeek??-99;
 l.rng=l.rng??((s.rng^0x27d4eb2f)>>>0);
 // Cities you've already been in count as seen, so an old save doesn't get a "new city" bonus where it already lives.
 if(!l.cities){l.cities={};l.cities[st.city||DEFAULT_CITY]=-1;}
 return l;
}
/** A roll on luck's own stream (never moves the main dice). */
export function luckRoll(s){const l=ensureLuck(s),side={rng:l.rng},r=I.rng(side);l.rng=side.rng;return r;}

// ---- new cities ----
/** Notes the city you're in (the week you first set foot there). */
export function seeCity(s,cityId){const l=ensureLuck(s);if(l.cities[cityId]==null)l.cities[cityId]=s.week;}
/** Is this your first week ever in that city? */
export const inNewCity=(s,cityId)=>ensureLuck(s).cities[cityId]===s.week;

// ---- jackpots ----
export const jackpotReady=s=>s.week-ensureLuck(s).jackpotWeek>=JACKPOT_COOLDOWN;
/** The chance an offer roll comes up a jackpot. `luck` is the Patronage luck (luckOf), `friends` how many celebrity
 * friends you have. Zero while cooling down. */
export function jackpotChance(s,{luck=1,friends=0,newCity=false}={}){
 if(!jackpotReady(s))return 0;
 const c=JACKPOT_CHANCE*luck*(1+FRIEND_LUCK*Math.min(FRIEND_LUCK_CAP,friends))*(newCity?NEW_CITY_LUCK:1);
 return Math.min(JACKPOT_MAX,c);
}
/** Rolls for a jackpot. On a hit, starts the cooldown and returns the pay multiplier (3 to 5); otherwise 0. */
export function rollJackpot(s,chance){
 if(!(chance>0))return 0;
 if(luckRoll(s)>=chance)return 0;
 ensureLuck(s).jackpotWeek=s.week;
 const [lo,hi]=JACKPOT_MULT;
 return lo+Math.floor(luckRoll(s)*(hi-lo+1));
}

// ---- temporary boosts ----
const live=(s,b)=>b.until>s.week;
/** How much a boost adds this week: a +2 steps down to +1 for the second half of its run. */
export function boostNow(s,b){
 if(!live(s,b))return 0;
 if(b.amount>=2&&b.until-b.from>=2&&s.week>=b.from+Math.ceil((b.until-b.from)/2))return 1;
 return b.amount;
}
/** Lifts a stat by `amount` (1 or 2) for `weeks` weeks, starting now. Returns the boost. */
export function addBoost(s,stat,amount,weeks,why=''){
 const l=ensureLuck(s),b={stat,amount:Math.max(1,Math.min(BOOST_MAX,amount|0)),from:s.week,until:s.week+Math.max(1,weeks|0),why};
 l.boosts.push(b);return b;
}
/** How many levels a stat is boosted by right now (never more than BOOST_MAX). */
export function boostOf(s,stat){
 const l=ensureLuck(s);
 return Math.min(BOOST_MAX,l.boosts.filter(b=>b.stat===stat).reduce((t,b)=>t+boostNow(s,b),0));
}
/** Weeks until a stat's boost has fully worn off (0 when it has none): the ⏳ countdown. */
export function boostWeeks(s,stat){
 const l=ensureLuck(s);
 return l.boosts.filter(b=>b.stat===stat&&live(s,b)).reduce((t,b)=>Math.max(t,b.until-s.week),0);
}
/** Every boost still running, for the stats panel. */
export const activeBoosts=s=>ensureLuck(s).boosts.filter(b=>live(s,b)).map(b=>({...b,now:boostNow(s,b),weeksLeft:b.until-s.week}));
/** At Next Week: boosts that have run out are gone. Returns the stats that wore off. */
export function boostsWeek(s){
 const l=ensureLuck(s),gone=l.boosts.filter(b=>!live(s,b)).map(b=>b.stat);
 l.boosts=l.boosts.filter(b=>live(s,b));
 return [...new Set(gone)].filter(stat=>!boostOf(s,stat));
}
