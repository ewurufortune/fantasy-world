// Classic mode: posting on Instagram and TikTok as actions, and the series deals posting leads to.
//
// A post is an action like the ones at places on the city map (classic-star doMove): you pick what kind of post it is
// (an outfit of the day, a storytime, a dance to your song), it costs energy, gives XP in its stat, rests for a week,
// and can bring an opportunity. That opportunity lands in the same app's DMs straight away, sized by your tier, and
// pinned to a city: often the one you're in, sometimes another one (with the trip paid for), and the city you post
// from tilts the odds towards what it's known for (classic-data/social-posts.js CITY_TILT).
//
// Series deals (a podcast of your own, an ambassador contract, a run of sponsored posts, the Creator Fund, TikTok Shop)
// are signed the moment you say yes. They pay every week you hold up your end, a little less (or nothing) in a week you
// don't, and end early after two missed weeks in a row.
import {isVice} from './classic-vice.js';
import {internals as I} from './classic.js';
import * as Star from './classic-star.js';
import * as Apps from './classic-apps.js';
import {CITIES,cityOf,city,uniquePlace} from './classic-cities.js';
import {OFFER_SCALE,nice,standingPay} from './classic-economy.js';
import {cityLocked} from './classic-premium.js';
import {hurt} from './classic-drama.js';
import {tweet} from './classic-social.js';
import {SOCIAL_OPPS,SERIES_OPPS,POST_TYPES,VICE_POST_TYPES,OWE,CITY_TILT,TILT,AWAY_TILT,FIXED_CITY,SOCIAL_AWAY_SHARE} from './classic-data/social-posts.js';

export {POST_TYPES,VICE_POST_TYPES,OWE,CITY_TILT};
export const SOCIAL_OPPORTUNITIES=[...SOCIAL_OPPS,...SERIES_OPPS];
const TYPES=new Map([...POST_TYPES,...VICE_POST_TYPES].map(t=>[t.id,t]));
/** Energy for a post you choose a type for. A TikTok takes classic-apps' TIKTOK_ENERGY. */
export const IG_POST_ENERGY=10;
/** A post's XP is this share of a place action's at the same tier: posts are quicker and cheaper than going out. */
export const POST_XP_SHARE=.6;
/** Places that go wherever you go: an offer there isn't for any one city (classic-star ROAMING). */
const ROAMING=new Set(['home','jet']);
/** A podcast episode's XP, as a share of a place action's. */
const EPISODE_XP_SHARE=.5;
/** Two missed weeks in a row ends a deal, and the brand or the network says so in public. */
export const MISSES_TO_END=2;
export const LAPSE_HIT=.3;
/** What a TikTok live's gifts can come to at each tier (D to S), before your following sets the amount. */
export const GIFT_CAP=[600,5000,30000,120000,350000];
/** The Creator Fund's rate: dollars per view of the TikToks you posted that week (within the deal's floor and ceiling). */
export const FUND_RATE=.004;

export function ensureSocials(s){
 s.socials={deals:[],nextDeal:1,history:[],...(s.socials||{})};
 return s.socials;
}
const app$=app=>app==='tiktok'?'tiktok':'instagram';
const here=s=>cityOf(s).id;
const round5=n=>Math.max(5,Math.round(n/5)*5);

// ---------- the city you post from ----------
/** {oppId: multiplier} for posting on `app` in `cityId`, merged with your backstory's lean. */
export function cityLean(cityId,app,base=null){
 const out={...(base||{})},list=CITY_TILT[cityId]?.[app$(app)]||[];
 for(const id of list)out[id]=(out[id]||1)*TILT;
 return out;
}
/** What a city is known for on each app ("Couture and luxury"), for the composer. */
export const cityFocus=cityId=>CITY_TILT[cityId]?.label||'';
const tiltedFor=(cityId,id)=>[...(CITY_TILT[cityId]?.instagram||[]),...(CITY_TILT[cityId]?.tiktok||[])].includes(id);
/** The city a social offer is for: fixed by the invitation itself, the city you're in, or (SOCIAL_AWAY_SHARE of the
 * time) another city, most often one known for that kind of thing. null for offers that go wherever you are. */
export function socialCity(s,o,tier,roll=I.rng(s),pick=I.rng(s)){
 if(ROAMING.has(o.place))return null;
 const own=uniquePlace(o.place)?.city;if(own)return own;
 const fixed=FIXED_CITY[o.id]?.[tier];if(fixed&&!cityLocked(fixed))return fixed;
 const from=here(s);
 if(roll>=SOCIAL_AWAY_SHARE)return from;
 const list=Star.awayCities(s,from).filter(c=>!cityLocked(c.id)).map(c=>({...c,weight:c.weight*(tiltedFor(c.id,o.id)?AWAY_TILT:1)}));
 if(!list.length)return from;
 let at=pick*list.reduce((t,c)=>t+c.weight,0);
 for(const c of list){if(at<c.weight)return c.id;at-=c.weight;}
 return list[list.length-1].id;
}

// ---------- what you can post ----------
const cooldownLeft=(s,key)=>Math.max(0,(s.star.cooldowns[key]||0)-s.week);
const songsFor=s=>Apps.tiktokSongs(s);
const accountOn=(s,app)=>app==='instagram'?!!s.instagram?.username:!!s.tiktok?.profile?.username&&s.tiktok.profile.username!=='@your_username';
/** Energy one post of this type takes. */
export const postEnergy=t=>t.app==='tiktok'?Apps.TIKTOK_ENERGY:IG_POST_ENERGY;
/** XP a post gives at your level in its stat. */
export const postXp=(s,t)=>round5(Star.STAR.locationXp[Star.tierAt(Star.level(s,t.stat))]*POST_XP_SHARE);
/** A post type as the composer shows it: energy, XP, when it's ready again, what it can bring and which of those the
 * city you're in leans towards. */
export function postInfo(s,t){
 Star.ensureStar(s);
 const wait=cooldownLeft(s,`post:${t.id}`),c=here(s),tilt=CITY_TILT[c]?.[t.app]||[];
 const stat=Star.STAR.stats.find(x=>x.id===t.stat);
 const leads=t.opportunities.map(x=>{const o=Star.opportunity(x.id);return o?{id:x.id,name:shortName(o),series:!!o.series,tilted:tilt.includes(x.id)}:null;}).filter(Boolean);
 const locked=t.song&&!songsFor(s).length?'Record a song in the studio first.':'';
 return {id:t.id,app:t.app,name:t.name,icon:t.icon,blurb:t.blurb,stat:t.stat,statName:stat?.name||t.stat,statIcon:stat?.icon||'',song:!!t.song,gifts:!!t.gifts,caption:t.caption||'',cats:t.cats||null,
  energy:postEnergy(t),xp:postXp(s,t),wait,locked,leads,tilted:leads.some(l=>l.tilted)};
}
/** The kinds of thing you can post on `app`, in the order the composer lists them. */
// The Realms have their own kinds of post (VICE_POST_TYPES): the armour, the horse, the room, the night out. No songs.
const typesHere=s=>isVice(here(s))?VICE_POST_TYPES:POST_TYPES;
export function postTypes(s,app){return typesHere(s).filter(t=>t.app===app$(app)).map(t=>postInfo(s,t));}
export const postType=id=>TYPES.get(id)||null;
/** "Modelling gig", "Fashion week invite": a short name for an opportunity, for chips. */
const SHORT={'modelling-gig':'Modelling gigs','stylist-offer':'Stylists','designer-dress':'Designer looks','fashion-ambassador':'Ambassador offers','ambassador-contract':'Ambassador contracts',
 'campaign-shoot':'Campaign shoots','magazine-cover':'Magazine covers','cover-story':'Cover stories','sponsored-post':'Paid posts','sponsored-package':'Paid post runs','brand-endorsement':'Endorsements',
 'podcast-guest':'Podcast guest spots','lifestyle-brand':'Your own line','brand-trip':'Brand trips','luxury-partnership':'Luxury partners','party-invite':'Party invites','celebrity-event':'VIP invites',
 'fashion-event':'Fashion week','front-row':'Front row seats','collab-offer':'Collabs','playlist-add':'Playlist adds','podcast-deal':'Your own podcast','choreographer':'Choreographers',
 'sync-deal':'Sync deals','creator-collab':'Creator collabs','brand-challenge':'Brand challenges','remix-offer':'Remixes','label-offer':'Label interest','producer-session':'Producers',
 'panel':'Panels','guest-appearance':'TV spots','creator-fund':'Creator Fund','reality-offer':'Reality TV','interview-special':'Interviews','documentary-offer':'Documentaries',
 'brand-haul':'PR boxes','tiktok-shop':'TikTok Shop','radio-interview':'Radio',
 // Fantasy World (Going Live's ids, the Realms' names)
 'vc-intro':'Introductions','vc-hang-out':'Nights at the inn','vc-date':'Courtships','sl-collab':'Riding out together','sl-guest':'Seats at the high table','sl-podcast':'Ballads','sl-brand':'Merchants',
 'sl-contract':'Sworn oaths','sl-meetup':'Gatherings','sl-charity':'Alms and aid','sl-celeb-guest':'Legends at your fire','sl-fight':'Duels','sl-football':'Quidditch matches',
 'sl-trip':'Voyages','sl-showmatch':'Tourney bouts','sl-talkshow':'Tales in the great hall','sl-merch':'Banners and tunics','sl-car':'Horses','sl-house-party':'Feasts','sl-challenge':'Dares',
 'sl-early-access':'First looks','sl-adread':'Paid toasts','sl-raid-train':'Bannermen rides','sl-creator-group':'Fellowships','sl-frontpage':'Heralds’ cries','sl-platform-offer':'Crown gold',
 'sl-speedrun':'Races','sl-rp-server':'Masques','sl-documentary':'Chronicles','sl-reality':'A bard at your side','sl-book':'Books'};
const shortName=o=>SHORT[o.id]||o.id;

// ---------- posting ----------
/**
 * Posts on Instagram or TikTok as the type you picked. `opts`: caption, songId and campaignId (a TikTok with your song),
 * and `deal` (a post you owe a deal: it skips the type's rest and brings no opportunity, since it's paid work).
 * Returns what happened: XP, the post's numbers, gifts from a live, the opportunity in your DMs and the deals it kept.
 */
export function socialPost(s,app,typeId,opts={}){
 I.active(s);Star.ensureStar(s);ensureSocials(s);
 const t=TYPES.get(typeId)||I.fail('Pick what you\'re posting.');
 if(t.app!==app$(app))I.fail(`That isn't a ${app==='tiktok'?'TikTok':'Instagram'} post.`);
 if(!accountOn(s,t.app))I.fail(`Sign up for ${t.app==='tiktok'?'TikTok':'Instagram'} first.`);
 const info=postInfo(s,t);
 if(!opts.deal&&info.wait)I.fail(`You posted one of those this week. Try another kind of post.`);
 if(info.locked)I.fail(info.locked);
 const caption=String(opts.caption||'').trim();
 let post,numbers={};
 if(t.app==='instagram'){
  post=Apps.createPost(s,caption||t.caption||'',[],{energy:IG_POST_ENERGY});
  const r=s.packages.released.find(x=>x.id===post.id);if(r)r.postType=t.id;
 }else if(t.song){
  const song=opts.songId||songsFor(s)[0]?.id||I.fail('Pick a song.');
  numbers=Apps.postTikTok(s,song,opts.campaignId||'organic',{viral:t.viral||1});
  post=s.tiktok.posts.find(x=>x.id===numbers.id);if(post){post.kind=t.id;if(caption)post.caption=caption;}
 }else{
  numbers=Apps.postClip(s,{kind:t.id,caption:caption||t.caption||''});
  post=s.tiktok.posts.find(x=>x.id===numbers.id);
 }
 const xp=info.xp,levelUps=Star.starInternals.addXp(s,{[t.stat]:xp});
 if(!opts.deal)s.star.cooldowns[`post:${t.id}`]=s.week+1;
 s.star.done[`post:${t.id}`]=(s.star.done[`post:${t.id}`]||0)+1;
 // A live pays on the spot: your fans send gifts.
 let gifts=0;
 if(t.gifts){
  const tier=Star.playTier(s,t.stat),fans=Math.max(100,s.tiktok.followers||0);
  gifts=nice(Math.min(GIFT_CAP[tier],Math.max(20,fans*(.0004+I.rng(s)*.0008))));
  s.player.money+=gifts;
 }
 // Paid work keeps its deal; anything you post counts towards the one you owe most.
 const kept=keepDeals(s,t,opts.deal);
 let offer=null;
 if(!opts.deal){
  // Posts are quick, so unlike going out they don't promise anything: only with nothing at all lined up does someone
  // always reach out. An offer you already have waiting, or a deal you're already in, doesn't come twice.
  const st=s.star,dry=!st.offers.some(o=>!o.story)&&!st.pending.length;
  const lean=cityLean(here(s),t.app,Star.leanOf(s)),list=t.opportunities.filter(x=>!hasAlready(s,x.id));
  const o=Star.rollOpportunity(list,I.rng(s),Star.luckOf(s),lean)||(dry?Star.pickOpportunity(list,I.rng(s),lean):null);
  if(o)offer=socialOffer(s,o,t);
 }
 return {kind:'post',app:t.app,type:t.id,title:t.name,icon:t.icon,stat:t.stat,xp,energy:info.energy,levelUps,postId:post?.id||null,caption:post?.caption||post?.name||caption,
  views:numbers.views||0,likes:numbers.likes||0,followers:numbers.followers||0,viral:!!numbers.viral,effect:numbers.effect||'',cost:numbers.cost||0,gifts,
  offer:offer?Star.offerInfo(s,offer):null,kept};
}
/** An offer of this kind is already waiting for an answer, or it's a deal you're already in. */
const hasAlready=(s,id)=>s.star.offers.some(o=>o.id===id&&!o.booked)||ensureSocials(s).deals.some(d=>d.active&&d.opp===id);
/** Makes the opportunity a post brought and puts it in that app's DMs now: dated like a call (a night this week to a
 * few weeks out), except series deals, which you sign from the DM. Another city's offer comes with the trip paid. */
function socialOffer(s,o,t){
 const SI=Star.starInternals,tier=Math.min(Star.playTier(s,t.stat),o.tiers.length-1),from=here(s);
 const where=socialCity(s,o,tier);
 const extra={why:t.why,viaApp:t.app,...(where?{city:where}:{}),...((where&&where!==from)||o.id==='brand-trip'?{travelPaid:true}:{})};
 const made=SI.lucky(s,SI.atOwnXp(s,SI.makeOffer(s,o,tier,`post:${t.id}`,{extra}),o),o);
 if(!o.series){const Cal=Star.calendar,lead=Cal.rollLead(s);if(lead>0)Cal.dateOffer(made,s.week+lead,Cal.rollNight(s));}
 SI.offerNow(s,made);
 made.medium=t.app;made.said=Star.callLines(s,made);
 return made;
}

// ---------- series deals ----------
const scaled=(raw,tier)=>nice((Number(raw)||0)*OFFER_SCALE[Math.max(0,Math.min(OFFER_SCALE.length-1,tier))]);
/** A series offer's weekly pay, length and what each week asks, at the grade you were when it was made. */
export function seriesTerms(offer){
 const o=Star.opportunity(offer?.id);if(!o?.series)return null;
 const i=Math.min(offer.tier||0,o.tiers.length-1),sr=o.series;
 const base=scaled(sr.weekly[i],i),weekly=offer.standing==null?base:standingPay(base,offer.standing,i);
 const weeks=sr.weeks[i],owe=OWE[sr.owe];
 return {weekly,weeks,owe:sr.owe,oweLabel:owe.label,oweShort:owe.short,icon:owe.icon,energy:sr.energy||0,views:!!sr.views,sponsor:!!sr.sponsor,exclusive:!!sr.exclusive,missedPay:sr.missedPay||0,
  line:`${sr.views?'Up to ':''}${I.money(sr.views?weekly*2:weekly)} a week for ${weeks} weeks · ${owe.short}`};
}
export const isSeries=offer=>!!Star.opportunity(offer?.id)?.series;
/** Signs a series offer you said yes to: it leaves your list and starts this week. */
export function signDeal(s,offer){
 ensureSocials(s);const o=Star.opportunity(offer.id),terms=seriesTerms(offer);if(!terms)return null;
 const same=s.socials.deals.find(d=>d.active&&d.opp===offer.id);
 if(same)I.fail(`You're already doing ${same.title.replace(/^./,c=>c.toLowerCase())}. It has ${same.weeksLeft} week${same.weeksLeft===1?'':'s'} to go.`);
 if(terms.exclusive){
  const rival=s.socials.deals.find(d=>d.active&&d.exclusive);
  if(rival)I.fail(`Your ${rival.brand||'ambassador'} contract doesn't allow a second house. It ends ${rival.weeksLeft===1?'next week':`in ${rival.weeksLeft} weeks`}.`);
 }
 const title=Star.offerName(offer);
 const deal={id:`deal${s.socials.nextDeal++}`,opp:offer.id,tier:offer.tier,title,brand:brandOf(title),app:o.app,stat:o.stat,owe:terms.owe,weekly:terms.weekly,weeks:terms.weeks,weeksLeft:terms.weeks,
  energy:terms.energy,views:terms.views,sponsor:terms.sponsor,exclusive:terms.exclusive,missedPay:terms.missedPay,start:s.week,doneWeek:null,missed:0,paid:0,active:true,from:Star.callerOf(offer)?.name||''};
 s.socials.deals.push(deal);
 s.star.offers=s.star.offers.filter(x=>x!==offer);
 return deal;
}
/** The brand or network a deal is with, read from its title ("Coach signs you as an ambassador" → Coach). */
function brandOf(title){
 const m=String(title).match(/^(.+?) signs you|for (.+)$|with (.+)$/);
 return (m?.[1]||m?.[2]||m?.[3]||'').replace(/^(a|an|the) /i,'').trim();
}
const owesNow=(s,d)=>d.active&&d.doneWeek!==s.week;
/** Does this post count for the deal: any Instagram post, any TikTok, or a TikTok haul. */
const counts=(d,t)=>d.owe==='igPost'?t.app==='instagram':d.owe==='ttPost'?t.app==='tiktok':d.owe==='haul'?t.id==='tt.haul':false;
function keepDeals(s,t,dealId){
 const list=ensureSocials(s).deals,kept=[];
 if(dealId){const d=list.find(x=>x.id===dealId);if(d&&owesNow(s,d)){d.doneWeek=s.week;kept.push(d.title);}return kept;}
 // The Creator Fund pays for views, so every TikTok counts for it; anything else, one post keeps one deal (the oldest).
 for(const d of list.filter(d=>owesNow(s,d)&&d.views&&counts(d,t))){d.doneWeek=s.week;kept.push(d.title);}
 const first=list.find(d=>owesNow(s,d)&&!d.views&&counts(d,t));
 if(first){first.doneWeek=s.week;kept.push(first.title);}
 return kept;
}
/** A deal as the deals screen shows it. */
export function dealInfo(s,d){
 const owe=OWE[d.owe],done=d.doneWeek===s.week;
 return {...d,oweLabel:owe.label,oweShort:owe.short,icon:owe.icon,done,
  due:!done,lastChance:d.missed>=MISSES_TO_END-1&&!done,week:d.weeks-d.weeksLeft+1,
  line:`${d.views?'Up to ':''}${I.money(d.views?d.weekly*2:d.weekly)} a week · ${d.weeksLeft} week${d.weeksLeft===1?'':'s'} left`};
}
/** Your deals: active ones first (what's owed this week on top), then the last few that ended. */
export function deals(s){
 ensureSocials(s);
 const live=s.socials.deals.filter(d=>d.active).map(d=>dealInfo(s,d)).sort((a,b)=>Number(a.done)-Number(b.done)||a.weeksLeft-b.weeksLeft);
 return {active:live,past:s.socials.history.slice(0,6),owed:live.filter(d=>!d.done).length,weekly:live.reduce((t,d)=>t+d.weekly,0)};
}
/** Holds up your end of a deal this week: records the episode, or makes the post it asks for. */
export function deliver(s,dealId){
 I.active(s);ensureSocials(s);
 const d=s.socials.deals.find(x=>x.id===dealId&&x.active)||I.fail('That deal has ended.');
 if(d.doneWeek===s.week)I.fail('Done for this week. It pays when the week ends.');
 if(d.owe==='episode'){
  I.spendEnergy(s,d.energy||15,'record an episode');
  const xp=round5(Star.STAR.locationXp[Star.tierAt(Star.level(s,d.stat))]*EPISODE_XP_SHARE),levelUps=Star.starInternals.addXp(s,{[d.stat]:xp});
  d.doneWeek=s.week;d.episodes=(d.episodes||0)+1;
  return {kind:'episode',deal:d.id,title:d.title,episode:d.episodes,xp,stat:d.stat,energy:d.energy||15,levelUps};
 }
 const type=d.owe==='haul'?'tt.haul':d.owe==='ttPost'?'tt.storytime':'ig.product';
 const brand=d.brand?` @${d.brand.toLowerCase().replace(/[^a-z0-9]+/g,'')}`:'';
 const caption=d.owe==='igPost'?`obsessed with this${brand} #ad`:d.owe==='haul'?`trying the new drop${brand} #tiktokshop`:'';
 return socialPost(s,d.app||'instagram',type,{deal:d.id,caption});
}
/** What a week of a deal pays: the full rate when you kept to it; the Creator Fund pays for that week's views; a podcast's
 * sponsor read grows with your Renown. */
function weekPay(s,d,kept,week){
 if(!kept)return nice(d.weekly*(d.missedPay||0));
 if(d.views){const views=(s.tiktok?.posts||[]).filter(p=>p.week===week).reduce((t,p)=>t+(p.views||0),0);return nice(Math.max(d.weekly*.25,Math.min(d.weekly*2,views*FUND_RATE)));}
 if(d.sponsor)return nice(d.weekly*(1+.05*Star.level(s,'fame')));
 return d.weekly;
}
/** Next Week (after the date moves on): each deal pays for the week that just ended, counts down, and ends when it's run
 * its course or after two missed weeks in a row. The week you signed is free: you're not charged a miss for it. */
export function socialsWeek(s,result){
 ensureSocials(s);const week=s.week-1,paid=[],over=[];
 for(const d of s.socials.deals.filter(x=>x.active)){
  const kept=d.doneWeek===week;
  if(!kept&&d.start===week)continue;
  const amount=weekPay(s,d,kept,week);
  if(amount>0){s.player.money+=amount;d.paid+=amount;paid.push({id:d.id,title:d.title,amount,kept});}
  d.missed=kept?0:d.missed+1;d.weeksLeft--;
  if(d.missed>=MISSES_TO_END)finish(s,d,'lapsed',over);
  else if(d.weeksLeft<=0)finish(s,d,'done',over);
 }
 s.socials.deals=s.socials.deals.filter(d=>d.active);
 if(paid.length||over.length)result.deals={paid,ended:over,total:paid.reduce((t,p)=>t+p.amount,0)};
}
function finish(s,d,how,over){
 d.active=false;
 if(how==='lapsed'){
  const lost=hurt(s,[{stat:'celebrity',amount:LAPSE_HIT}]).lost;
  try{tweet(s,`${d.brand||'Industry'}${d.app==='tiktok'?'Creators':'Official'}`.replace(/\s+/g,''),`We've parted ways with ${s.player.name}. We wish them well.`,{fans:250000,verified:true});}catch{}
  I.note(s,`${d.title}: ended early after two missed weeks.`);
  over.push({id:d.id,title:d.title,how,paid:d.paid,lost});
 }else{I.note(s,`${d.title}: all ${d.weeks} weeks done.`);over.push({id:d.id,title:d.title,how,paid:d.paid});}
 s.socials.history.unshift({id:d.id,title:d.title,how,paid:d.paid,weeks:d.weeks-d.weeksLeft,end:s.week});
 s.socials.history.length=Math.min(s.socials.history.length,20);
}

// ---------- travel paid ----------
/** The flight a booked trip pays for, if you have one coming up in `to`: economy at D and C tier, first class at B and
 * A, a chartered jet at S. Good for one flight there. */
export function tripPaid(s,to){
 Star.ensureStar(s);
 const o=s.star.offers.filter(x=>x.travelPaid&&x.booked&&!x.travelUsed&&Star.offerCity(x)===to&&(x.on==null||x.on<=s.week+1)).sort((a,b)=>(a.on??s.week)-(b.on??s.week))[0];
 if(!o)return null;
 const cls=o.tier<=1?'economy':o.tier<=3?'first':'charter';
 return {key:o.key,cls,title:Star.offerName(o),by:brandOf(Star.offerName(o))||'the brand'};
}
/** After you fly on a paid trip: it's used, and the first hotel week is on them too. */
export function useTrip(s,trip,stayRate=0){
 const o=s.star.offers.find(x=>x.key===trip.key);if(o)o.travelUsed=true;
 if(stayRate>0)s.player.money+=stayRate;
 return stayRate;
}
export {CITIES,city};
