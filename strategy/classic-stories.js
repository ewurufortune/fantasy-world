// Classic mode: storylines from Essential Popstar 2.5 (PoppyStories.cs, ported there from Poppywood's stories.js and
// stories-more.js). The bigger things that happen to the famous, each played out with the game's own pieces: a card
// asks you something; saying yes puts dates on your opportunities list like any booking; the people in it feud with you
// (classic-drama); and what goes wrong goes to court. 2.5 counts hours; Classic counts weeks, so an answer is due by
// the next Next Week. Saying yes books a set night a week or more out (classic-calendar), and a deal with several steps
// books them all at once, a week or more apart, so they land on top of whatever else you've got. The yes button says
// how many dates it books, and each one is labelled as a step of that deal. Nothing goes on your list until you say
// yes, except the tax audit: the Revenue Office summons you, and that date is theirs.
import {internals as I} from './classic.js';
import {ensureStar,partnersOf,artistTier,celebrity,place,TIERS,OFFER_WEEKS} from './classic-star.js';
import {ensureDrama,addNotice,help,hurt,buzz,fallTier,startFeud,isFeuding,consequence,releaseSong,pushLatest,MADE_UP,R,viceNow} from './classic-drama.js';
import {STAR} from './classic-data/star.js';
import {capShareLoss} from './classic-economy.js';
import {DRAMA} from './classic-data/drama.js';
import * as Cal from './classic-calendar.js';
import {nightLabel} from './classic-dates.js';
import * as Luck from './classic-luck.js';
import {WINDFALL_OPPS} from './classic-data/windfalls.js';
import {LEGACY_STORY_OPPS} from './classic-data/legacy-offers.js';
import {LEGACY_STORIES} from './classic-legacy.js';
import * as Msg from './classic-messages.js';
import * as Wellness from './classic-wellness.js';
import {STRANGER_FIRST,STRANGER_LAST} from './classic-data/handouts.js';

// ---- pacing (in weeks) ----
export const CHANCE=.35,FIRST_WEEK=2,THROWN_CHANCE=.05,LEAK_CHANCE=.08,SNUB_CHANCE=.5;
const AGAIN_WEEKS=id=>id==='honours'?1e6:['pr','old','regime','vote','thrown','masters','crypto','leak','feat','posts','snub','tellall','hoax','paternity','tax','rehab','benefit','biopic'].includes(id)?8:1;
// ---- numbers, by artist tier (D to S) ----
export const PR_FEE=[1000,10000,60000,300000,1200000],PR_COST=[1500,15000,90000,450000,1800000],HUSH=[1500,8000,40000,200000,800000],BUYBACK=[500000,2000000,6000000,15000000,60000000],CRYPTO_FEE=[800,8000,60000,400000,2000000];
export const PATERNITY_SETTLE=[3000,20000,120000,600000,2500000],LEGAL_BILL=[2000,15000,80000,400000,1500000],TAX_MIN=[Infinity,Infinity,250000,2000000,10000000],TAX_SHARE=[.12,.07,.035,.01];
export const PR_DATES=3,RERECORD_SESSIONS=4,RERECORD_MAX=8,LEAK_SESSIONS=2,PARTY_LIMIT=3,KEEP_EXES=6;
const PR_CLAWBACK=1.5,EXPOSE=.12,CRYPTO_MOON=4,CRYPTO_MOON_ODDS=.35,CRYPTO_RUG_ODDS=.5,CRYPTO_FIZZLE=.3,BACK_ODDS=.5,DENY_ODDS=.35,PATERNITY_ODDS=.5,TAX_CHARGE_ODDS=.3,MELTDOWN_ODDS=.6,SUE_ODDS=.45;

// ---- the words that change from story to story (made up, so nobody real is cancelled or sued) ----
// Bree-land, Shire, Northern and Novigrad names, the same pool as the strangers who write to you (handouts.js).
const FIRST=STRANGER_FIRST;
const LAST=STRANGER_LAST;
const OLD_ROLES=[['rapper','Rapper, still on the mixtape circuit'],['singer','Singer, back home'],['producer','Producer, makes beats in a basement'],['creator','YouTuber with a grudge'],['comedian','Stand-up comic']];
export const CLAIMS=['I wrote the hook on your first song. You never put my name on it','I paid for your first studio session. Four hundred dollars I never saw again','I was your hype man when nobody came to your shows','We started this together in my mom\'s garage, and you left me there','I filmed and posted your first video. That\'s the one that blew up','I gave you my couch for a whole year while you "found your sound"'];
const HOMETOWNS=['Archet','Staddle','Combe','Bywater','Wintertown','Mole\'s Town','White Orchard','Beaversdam'];
const RULER_TITLES=['General','President-for-Life','Supreme Leader','Field Marshal','His Excellency','Chairman','Grand Protector'],RULER_NAMES=['Valdor Kresh','Amadou Beye','Ruslan Tarkov','Teodoro Mbanza','Ilhan Vastrov','Augusto Pinero','Kazimir Dragan','Osei Mbeki-Lund','Bakhyt Orlov'];
const COUNTRIES=['Ostravia','Zemboria','Karvonia','the Republic of Valdenia','Nazurstan','East Morravia','the Kalvar Islands','Duronia'];
const OCCASIONS=['70th birthday','son\'s wedding','daughter\'s wedding','thirtieth year in power','new palace opening','victory gala after an election he "won" with 99% of the vote','national day celebrations','grandson\'s christening'];
const REGIME_VENUES=[['regime-palm','the Palm Royale ballroom in Dubai'],['regime-mayfair','the Mayfair Grand in London'],['regime-desert','a private desert camp outside Dubai'],['regime-cliffs','a clifftop villa on Mykonos']];
const REPUTATIONS=['jails journalists who criticise him','banned every opposition party','is accused of rigging six elections in a row','had protesters arrested by the thousand','renamed the capital after himself','is under sanctions in forty countries'],AGENTS=['Viktor Saal','Celeste Amari','Dmitri Volk','Anouk Brandt','Rafael Sorel'],VICE_AGENTS=['Master Oswy Pell','Mistress Anwen Dray','Steward Halric Moss','Mistress Ide Farrow'];
// The vote: the people of King's Landing elect a Lord Mayor, and the rally is at the Tourney Grounds outside the walls.
const PARTIES=[
 {side:'left',party:'the Flea Bottom League',colour:'🟩',candidates:['Old Nob Thistledown','Widow Marta Hayward','Master Wilmot Fernbrake'],pledges:['free bread in Flea Bottom every morning','mending the Mud Gate before the autumn rains','a fountain in every square of the city','a tourney every month instead of once a year','turning the old pig market into a garden','clean water piped from the Blackwater to every street']},
 {side:'right',party:'the Old Gate Party',colour:'🟥',candidates:['Captain Bram Hollowell','Master Godric Stonewall','Gatewarden Will Tuckaway'],pledges:['a toll on every cart that comes through the King\'s Gate','a curfew bell at sundown, rung twice to be sure','a Gold Cloak on every corner of the city','closing the Kingsroad to anyone without a city badge','a second wall round Flea Bottom','banning pigs from the Street of Steel']}];
const SPOKES=['Lotte Briarwood','Ham Cobbler','Sim Waterlow','Bertie Mudwort','Ada Thornbury'];
const THROWN=[['phone',true],['water bottle',true],['drink',false],['shoe',true],['bouquet of roses',false],['bra',false],['teddy bear',false],['handful of glitter',false]];
export const STAGE_MOVES=new Set(['arena.headline','arena.new-song','arena.live-debut','arena.hit','arena.opener','arena.encore-guest','arena.b-stage','arena.halftime','arena.ring-walk','arena.singalong','arena.big-note','arena.surprise-guest','arena.partner-onstage','arena.acoustic','arena.fan-onstage','club.surprise-set','concert-booking','festival-slot','opening-slot','residency']);
const COINS=['$MOONPUP','$LAMBO','$STARDUST','$YOLO','$HODLR','$POPCOIN','$DIAMONDHANDZ','$ROCKETFUEL','$GLITTER','$BIGBAG'],FOUNDERS=['Brayden Kessler','Chad Okonkwo','Tristan Vale','Jaxon Pryce','Skylar Monroe','Devin Strauss'];
const CANCELLED_FOR=['old messages that just leaked','a video from an after-party','a lawsuit from their former assistant','a rant on a livestream','years of ugly posts'],BOOKS=['Behind the Velvet Rope','What the Cameras Missed','Love, Lies and Encores','Second Billing','The Real Story','Sleeping With a Star'];
const POSTS=['some very bad jokes','a rant about your hometown','mean comments about other artists','a feud with a teenager','an old blog nobody was meant to find'],STUDIOS=['Northlight Pictures','Paramax','Silver Reel Studios','Bright Lane Films'];
const DISASTERS=[['an earthquake','benefit-desert','the desert relief fund'],['a typhoon','benefit-dome','the Tokyo relief concert'],['a hurricane','benefit-paradise','the island relief fund'],['floods','benefit-desert','the flood relief fund'],['wildfires','benefit-paradise','the wildfire relief fund']];
export const PARTY_MOVES=new Set(['yacht.hot-tub','club.bottle-parade','home.party','club.release-party','studio.listening-party','home.pool-party','home.bonfire','club.surprise-set']);
const BABY_NAMES=['Elin','Tamsin','Robin','Teo','Briar','Ash','Lark','Fenna','Willa','Odo','Nessa','Cade'];
const isStudio=id=>!!id&&(id.startsWith('studio.')||id==='rerecord-session'||id==='leak-session');
// ---- The Realms (internal city id 'vicecity') ----
// The Realms play only the storylines that fit them: someone from before who says you owe them, the King's Landing
// election, a claim that a child is yours, a dispute over the crown's levy, the key to King's Landing and your companions begging
// you to rest after too many feasts. The music-industry
// ones (a showmance, sold masters, a cancelled feature, a death hoax that sends your songs up the charts, a leaked
// album, a dictator's private concert, a benefit gig, a biopic, award-night snubs, a crypto radio spot, a tell-all
// answered with a diss track) stay in Popstar's cities. Of the windfalls, a billionaire's yacht and a viral clip stay.
export const VICE_STORIES=new Set(['old','vote','paternity','tax','honours','rehab']),VICE_WINDFALLS=new Set(['yacht','viral']);
const offVice=(s,id)=>viceNow(s)&&!VICE_STORIES.has(id);
const VICE_OLD_ROLES=[['mod','Kept your door at The Prancing Pony in the early days'],['editor','Told the bards your first deeds, for free'],['duo','Your old sword-brother on the Bree road'],['roommate','Shared your room at The Prancing Pony when you started out'],['cameraman','Carried your shield on your first quests']];
export const VICE_CLAIMS=['I kept your door at The Prancing Pony for two years for nothing, and you never even said thanks','I told the bards about your first great deed. You never once said my name','I gave you the idea for the dare at the Pony that made your name','We set out on the Bree road together, and you left me behind at Weathertop','I lent you the gold for your first sword. Forty crowns I never saw again','I gave you my floor for a whole winter when you first came to Bree']
const VICE_CLIPS=['you laughing so hard you fell off your bench in the common room of The Prancing Pony','you splitting a thrown apple in two with one arrow at the Bree harvest fair','you dancing on a table at the Green Dragon in Bywater','you pulling a goat kid out of the West Gate ditch in Bree','you catching Barliman Butterbur\'s falling tray of ale mugs without spilling a drop'];
const STARTERS=[['pr',3],['old',2],['regime',2],['vote',2],['masters',2],['feat',2],['posts',3],['tellall',2],['hoax',1],['paternity',2],['tax',1],['benefit',1],['biopic',1]];
/** Every storyline Classic can play: the fourteen that start on their own, and five that follow from what you do. */
export const STORYLINES=[...STARTERS.map(([id])=>id),'snub','honours','rehab','leak','thrown'];

// ---- windfalls (classic-luck): rare lucky breaks, rolled on luck's own dice so they never shift the rest ----
// A billionaire's yacht party, a royal wedding, a clip of you going viral, and your song in a blockbuster trailer. Each
// pays in money and a temporary boost (a stat playing a level or two higher for a week or two), never in XP you keep
// beyond what the booking itself gives. Fees are multiples of what a paid appearance pays at your tier.
export const WINDFALLS=['yacht','royal','viral','trailer'];
export const WINDFALL_CHANCE=.04,WINDFALL_GAP=10,WINDFALL_AGAIN=26,WINDFALL_FIRST=4;
export const YACHT_FEE=4,ROYAL_FEE=5,VIRAL_FEE=1,TRAILER_FEE=2,HOLD_OUT=2,HOLD_OUT_ODDS=.5;
const BILLIONAIRES=['Lord Ormund Goldwater of Pelargir','Lady Ysane Marrow of Lannisport','Master Faramund Hale, the richest merchant in Novigrad','Lady Celandine Brightwater of Dol Amroth','Lord Harrance Vell of Oldtown','Lady Merewyn Saltby of Gulltown'];
const YACHTS=['the Silver Swan','the Pride of Pelargir','the Gilded Gull','the Sea Lantern','the Morning Star of Dol Amroth'];
const ROYALS=['Prince Alexios and Lady Clara','Princess Sofia and Mateo Lind','Prince Leopold and Amara Osei','Crown Princess Ines and Theo Hart'];
const FILMS=['Starfall','Iron Tide','The Last Horizon','Neon Kingdom','Wildfire Protocol','Echoes of Titan'];
const CLIPS=['you laughing so hard you fell off a stool mid-interview','you singing along to your own song in a drive-thru','you dancing in the rain outside the studio','you rescuing a kitten from under a car before a show','you catching a fan\'s phone mid-air and taking a selfie'];
/** What a paid appearance pays at your tier: the yardstick windfall fees are measured in. */
export function usualFee(s){const o=STAR.opportunities.find(x=>x.id==='paid-appearance');return o?o.tiers[Math.min(artistTier(s),o.tiers.length-1)].cash:0;}
const fee=(s,times)=>{const n=usualFee(s)*times;return n>=1e4?Math.round(n/1000)*1000:Math.round(n/50)*50;};
const boostText=b=>b?`+${b.amount} ${(STAR.stats.find(x=>x.id===b.stat)||{name:b.stat}).name} for ${b.until-b.from} week${b.until-b.from>1?'s':''}`:'';
const boost=(s,stat,amount,weeks)=>{const b=Luck.addBoost(s,stat,amount,weeks,'windfall');return {stat,amount:b.amount,weeks:b.until-b.from,text:boostText(b)};};
function canWindfall(s,id){
 if(viceNow(s)&&!VICE_WINDFALLS.has(id))return false;
 const tier=artistTier(s);
 switch(id){
  case 'yacht':return tier>=1;
  case 'royal':return tier>=2;
  case 'viral':return true;
  case 'trailer':return tracks(s).length>0;
 }
 return false;
}
function beginWindfall(s,id){
 switch(id){
  case 'yacht':{const host=pick(s,BILLIONAIRES);return ask(s,id,'yacht-ask',{host,yacht:pick(s,YACHTS),fee:fee(s,YACHT_FEE),who:{name:pick(s,viceNow(s)?VICE_AGENTS:AGENTS),tag:viceNow(s)?'Steward of the household':'Private events agent'},...(viceNow(s)?{vice:true}:{})});}
  case 'royal':return ask(s,id,'royal-ask',{couple:pick(s,ROYALS),fee:fee(s,ROYAL_FEE),who:{name:'Lady Harriet Vane',tag:'Private secretary to the palace'}});
  case 'viral':return ask(s,id,'viral-ask',{clip:pick(s,viceNow(s)?VICE_CLIPS:CLIPS),fee:fee(s,VIRAL_FEE)});
  case 'trailer':{const p=pick(s,tracks(s));return ask(s,id,'trailer-ask',{track:p.id,trackTitle:p.name,film:pick(s,FILMS),studio:pick(s,STUDIOS),fee:fee(s,TRAILER_FEE)});}
 }
 return false;
}
const windfallRest=(s,id)=>T(s).last[id]!=null&&s.week-T(s).last[id]<WINDFALL_AGAIN;
/** Maybe a windfall this week: rare, at least WINDFALL_GAP weeks apart, and each kind at most twice a year. */
function maybeWindfall(s){
 const t=T(s);
 if(s.week<WINDFALL_FIRST||s.week-(t.windfall??-99)<WINDFALL_GAP)return null;
 if(Luck.luckRoll(s)>=WINDFALL_CHANCE)return null;
 const list=WINDFALLS.filter(id=>!active(s,id)&&!windfallRest(s,id)&&canWindfall(s,id));
 if(!list.length)return null;
 const id=list[Math.floor(Luck.luckRoll(s)*list.length)];
 if(!beginWindfall(s,id))return null;
 mark(s,id);t.windfall=s.week;return id;
}
/** Starts a windfall now, whatever the pacing says (for tests). False when it can't start. */
export function startWindfall(s,id){ensureStories(s);if(!canWindfall(s,id)||!beginWindfall(s,id))return false;mark(s,id);T(s).windfall=s.week;return true;}

// ---- state ----
export function ensureStories(s){
 ensureDrama(s);
 const t=s.star.stories||(s.star.stories={});
 t.list=t.list||[];t.last=t.last||{};t.exes=t.exes||[];t.parties=t.parties||[];t.next=t.next??s.week+FIRST_WEEK;
 if(!Array.isArray(t.seenPartners))t.seenPartners=t.seenPartner===undefined?partnersOf(s).slice():t.seenPartner?[t.seenPartner]:[];delete t.seenPartner;t.seenTier=t.seenTier??artistTier(s);t.seenRose=t.seenRose??-99;t.seenGrammy=t.seenGrammy??null;
 s.star.kids=s.star.kids||[];
 return s;
}
const T=s=>ensureStories(s).star.stories;
const of=(s,key)=>T(s).list.find(x=>x.key===key);
const put=(s,st)=>{const t=T(s);t.list=t.list.filter(x=>x.key!==st.key);t.list.push(st);};
const drop=(s,key)=>{const t=T(s);t.list=t.list.filter(x=>x.key!==key);};
const active=(s,id)=>T(s).list.some(x=>x.id===id);
const resting=(s,id)=>T(s).last[id]!=null&&s.week-T(s).last[id]<AGAIN_WEEKS(id);
const mark=(s,id)=>{T(s).last[id]=s.week;};
const busy=s=>T(s).list.some(x=>x.stage==='asked')||Object.values(T(s).last).some(w=>w===s.week);
const dropDates=(s,key)=>{s.star.offers=s.star.offers.filter(o=>o.story!==key);};
const fail=m=>I.fail(m);
const badPick=()=>fail('Unknown answer.');
const pick=(s,list)=>R.pick(s,list);
const M=n=>I.money(n);

// Storylines that live in other modules (classic-legacy: the catalogue sale, the Hall of Fame, the exhibit, an
// investment's buyer). Each brings its own choices, answers, dates, what comes due and what happens if nobody answers.
const EXTRA=id=>LEGACY_STORIES[id];
/** A storyline's card: a notice with its key (`story`) and which card (`scene`). */
function card(s,st,scene,facts={}){return addNotice(s,{kind:'story',story:st.key,scene,facts:{...facts,id:st.id}});}
// Someone from your past asking for money texts you (classic-messages) instead of showing a card, and has the same
// weeks to wait for an answer as any other text.
function ask(s,id,scene,st){st.key=s.star.nextOffer++;st.id=id;st.stage='asked';st.until=s.week+1;put(s,st);
 if(scene==='old-ask'){st.until=s.week+Msg.IGNORE_WEEKS;Msg.storyAsk(s,st);return true;}
 card(s,st,scene,st);return true;}
const whoOf=c=>c?{id:c.id,name:c.name,grade:c.grade,body:c.look?.bodyType===1?1:0}:null;
const whoNamed=name=>{const c=(STARS()).find(x=>x.name===name);return c?whoOf(c):{name,grade:'C',body:0};};
const STARS=()=>STAR.celebrities;
const gradeAt=c=>Math.max(0,TIERS.indexOf(c.grade));
const tracks=s=>s.packages.released.filter(p=>p.type==='Studio Recording');
const hasPartner=s=>!!s.star.partner;
const male=s=>s.player.pronoun==='he'||s.player.body===0;
/** Books a storyline's date: on your opportunities list, at the place its opportunity happens, on a set night one to
 * three weeks out (or the week `on`, when given). */
function book(s,st,id,what,who,on){
 const week=on??s.week+Cal.rollLead(s,Cal.STORY_LEADS);
 const o={key:s.star.nextOffer++,id,tier:artistTier(s),from:`story:${st.id}`,place:STORY_OPPS().get(id).place,story:st.key,booked:true,expires:s.week+OFFER_WEEKS,...(what?{what}:{}),...(who?.id?{who:{id:who.id,name:who.name,grade:who.grade}}:{})};
 Cal.dateOffer(o,week,Cal.rollNight(s));
 s.star.offers.push(o);return o;
}
/** Books every step of a deal at once: the first `first` weeks out (rolled when not given), each next one to three
 * weeks after the one before. `step(i)` gives each booking's [id,what]. */
function bookSteps(s,st,total,step,who,first){
 const out=[];let on=s.week+(first??Cal.rollLead(s,Cal.STORY_LEADS));
 for(let i=0;i<total;i++){if(i)on+=Cal.rollLead(s,Cal.STEP_GAPS);const [id,what]=step(i);out.push(stepOf(s,st,book(s,st,id,what,who,on),i));}
 return out;
}
/** What a storyline with several dates is called on each of its bookings: "your showmance with Kai". */
export function dealName(st){
 switch(st?.id){
  case 'pr':return `your showmance with ${st.co?.name||'your co-star'}`;
  case 'masters':return `your re-record (${st.suffix||'My Version'})`;
  case 'leak':return `rushing out "${st.title||'the leaked songs'}"`;
 }
 return null;
}
/** Marks a booking as step `i` of its deal, so the list can say "Date 2 of 3 · part of your showmance with Kai". */
function stepOf(s,st,o,i){const deal=dealName(st);if(deal&&st.total>1){o.step=i+1;o.steps=st.total;o.deal=deal;}return o;}
const when=(s,o)=>Cal.whenText(s,o);
/** The dates still to come for a storyline, soonest first. */
const datesOf=(s,key)=>s.star.offers.filter(o=>o.story===key).sort((a,b)=>(a.on??0)-(b.on??0)||(a.day??0)-(b.day??0));
const spread=(s,dates)=>dates.map(o=>nightLabel(s,o.on,o.day)).join('; ');
const STORY_MAP=new Map([...DRAMA.storyOpportunities,...WINDFALL_OPPS,...LEGACY_STORY_OPPS].map(o=>[o.id,o])),STORY_OPPS=()=>STORY_MAP;
const where=o=>place(o.place)?.name||'the Realms';

// ---- who's in them ----
function costars(s){const tier=artistTier(s),works=['singer','actor','rapper','model','athlete','creator','dancer'];return STARS().filter(c=>Math.abs(gradeAt(c)-tier)<=1&&!s.star.circle[c.id]&&c.roles.some(r=>works.includes(r))).map(whoOf);}
function buyerFor(s){
 const feuding=Object.entries(s.star.circle).filter(([id,c])=>c.tie==='feud'&&celebrity(id)).map(([id])=>({...whoOf(celebrity(id)),feud:true}));
 if(feuding.length)return pick(s,feuding);
 const moguls=STARS().filter(c=>c.roles.some(r=>r==='exec'||r==='agent')&&!s.star.circle[c.id]);
 return moguls.length?whoOf(pick(s,moguls)):null;
}
const actors=s=>{const t=artistTier(s);return STARS().filter(c=>c.roles.includes('actor')&&Math.abs(gradeAt(c)-t)<=1&&!isFeuding(s,c.id)).map(whoOf);};
const featured=s=>tracks(s).filter(p=>p.collaborators?.some(c=>c.role==='Artiste'));
function befriend(s,who,bond){
 if(!who?.id||!celebrity(who.id))return;
 const e=s.star.circle[who.id]||(s.star.circle[who.id]={name:who.name,grade:who.grade,bond:0,tie:'acquainted'});
 if(e.tie==='feud')return;e.bond=(e.bond||0)+bond;if(e.tie==='acquainted'&&e.bond>=3)e.tie='friends';
}
function nudge(s,id,by){const e=id&&s.star.circle[id];if(e&&e.tie!=='feud')e.bond=Math.max(0,(e.bond||0)+by);}

// ---- starting one ----
function can(s,id){
 if(offVice(s,id))return false;
 const tier=artistTier(s),t=T(s);
 switch(id){
  case 'pr':return !hasPartner(s)&&costars(s).length>0;
  case 'old':return tier>=1&&!Object.keys(s.star.circle).some(k=>k.startsWith(MADE_UP));
  case 'regime':case 'vote':case 'crypto':case 'benefit':return tier>=1;
  case 'masters':return tier>=3&&tracks(s).length>=3;
  case 'feat':return featured(s).length>0;
  case 'posts':return tier>=1&&s.week-t.seenRose<=1;
  case 'tellall':return t.exes.some(x=>s.week-x.week>=1);
  case 'hoax':return tier>=2&&tracks(s).length>0;
  case 'paternity':return male(s)&&t.exes.some(x=>whoNamed(x.name).body===1);
  case 'tax':return s.player.money>=TAX_MIN[tier];
  case 'biopic':return tier>=3&&actors(s).length>0;
 }
 return false;
}
function begin(s,id){
 const tier=artistTier(s);
 switch(id){
  case 'pr':{
   const co=pick(s,costars(s)),theirs=Math.max(0,TIERS.indexOf(co.grade));
   // A bigger star lends you their spotlight and you pay their team; someone newer needs yours, and the label pays you.
   const up=theirs>tier||(theirs===tier&&R.rng(s)<.5);
   return ask(s,id,'pr-ask',{co,payer:up?'you':'label',fee:up?PR_COST[tier]:PR_FEE[tier],dates:PR_DATES,done:0});
  }
  case 'old':{
   const vice=viceNow(s),body=R.rng(s)<.5?0:1,[role,tag]=pick(s,vice?VICE_OLD_ROLES:OLD_ROLES),name=`${pick(s,FIRST[body])} ${pick(s,LAST)}`;
   const npc={id:`${MADE_UP}${s.star.nextOffer}`,name,body,role,tag,grade:TIERS[Math.max(0,tier-1)]};
   return ask(s,id,'old-ask',{npc,who:npc,claim:Math.floor(R.rng(s)*(vice?VICE_CLAIMS:CLAIMS).length),town:pick(s,HOMETOWNS),demand:HUSH[tier],...(vice?{vice:true}:{})});
  }
  case 'regime':{
   const [gig,at]=pick(s,REGIME_VENUES),ruler=`${pick(s,RULER_TITLES)} ${pick(s,RULER_NAMES)}`,o=STORY_OPPS().get(gig),agent=pick(s,AGENTS);
   return ask(s,id,'regime-ask',{ruler,country:pick(s,COUNTRIES),occasion:pick(s,OCCASIONS),where:at,gig,rep:pick(s,REPUTATIONS),pay:o.tiers[Math.min(tier,o.tiers.length-1)].cash,agent,who:{name:agent,tag:'Private events agent'}});
  }
  case 'vote':{
   const sides=PARTIES.map(p=>({side:p.side,party:p.party,colour:p.colour,name:pick(s,p.candidates),spoke:pick(s,SPOKES),pledges:R.shuffle(s,[...p.pledges]).slice(0,2)}));
   if(sides[0].spoke===sides[1].spoke)sides[1].spoke=SPOKES[(SPOKES.indexOf(sides[1].spoke)+1)%SPOKES.length];
   const st={key:s.star.nextOffer++,id,stage:'asked',until:s.week+1,sides,side:-1,passed:[]};put(s,st);
   sides.forEach((side,i)=>card(s,st,'vote-ask',{call:i,who:{name:side.spoke,tag:`Herald for ${side.party}`},side,until:st.until}));
   return true;
  }
  case 'masters':{
   const buyer=buyerFor(s);if(!buyer)return false;
   const songs=tracks(s).filter(p=>!/\(.+\)$/.test(p.name)).slice(0,RERECORD_MAX).map(p=>p.name);if(!songs.length)return false;
   return ask(s,id,'masters-ask',{buyer,price:BUYBACK[tier],songs,count:songs.length,sessions:RERECORD_SESSIONS,done:0});
  }
  case 'crypto':{const coin=pick(s,COINS),founder=pick(s,FOUNDERS);return ask(s,id,'crypto-ask',{coin,founder,fee:CRYPTO_FEE[tier],who:{name:founder,tag:`Founder, ${coin}`}});}
  case 'feat':{const p=pick(s,featured(s)),c=p.collaborators.find(x=>x.role==='Artiste');return ask(s,id,'feat-ask',{track:p.id,trackTitle:p.name,who:{name:c.name,npc:c.id},why:pick(s,CANCELLED_FOR)});}
  case 'posts':return ask(s,id,'posts-ask',{what:pick(s,POSTS),year:new Date(s.date).getUTCFullYear()-8+Math.floor(R.rng(s)*6),gradeName:TIERS[tier]});
  case 'tellall':{const ex=pick(s,T(s).exes.filter(x=>s.week-x.week>=1)),who={...whoNamed(ex.name),id:ex.id};return ask(s,id,'tellall-ask',{who,book:pick(s,BOOKS),was:ex.was});}
  case 'hoax':return ask(s,id,'hoax-ask',{});
  case 'paternity':{const ex=pick(s,T(s).exes.filter(x=>whoNamed(x.name).body===1)),who={...whoNamed(ex.name),id:ex.id};return ask(s,id,'paternity-ask',{who,was:ex.was,price:PATERNITY_SETTLE[tier]});}
  case 'tax':{const st={key:s.star.nextOffer++,id,stage:'on'};put(s,st);const b=book(s,st,'tax-audit');card(s,st,'tax-ask',{place:b.place,when:when(s,b)});return true;}
  case 'benefit':{const [disaster,gig,fund]=pick(s,DISASTERS);return ask(s,id,'benefit-ask',{disaster,gig,fund});}
  case 'biopic':return ask(s,id,'biopic-ask',{actor:pick(s,actors(s)),studio:pick(s,STUDIOS)});
 }
 return false;
}
function maybeStart(s){
 const list=STARTERS.filter(([id])=>!active(s,id)&&!resting(s,id)&&can(s,id));
 let at=R.rng(s)*list.reduce((t,[,w])=>t+w,0);
 for(const [id,w] of list){if(at<w){if(begin(s,id))mark(s,id);return id;}at-=w;}
 return null;
}
/** Starts a storyline now, whatever the pacing says (for tests). False when it can't start. */
export function startStory(s,id){
 ensureStories(s);
 if(id==='thrown'){afterStage(s,'arena.hit',0);return active(s,'thrown');}
 if(!can(s,id)||!begin(s,id))return false;
 mark(s,id);return true;
}
export const storyCan=(s,id)=>{ensureStories(s);return can(s,id);};

// ---- what's been going on in your life: exes, your tier, award nights ----
function observe(s){
 const t=T(s);
 const now=partnersOf(s);
 for(const id of t.seenPartners.filter(x=>!now.includes(x))){const c=s.star.circle[id];t.exes.push({id,name:c?.name||celebrity(id)?.name||'Your ex',was:'dating',week:s.week});}
 t.seenPartners=now.slice();
 if(t.exes.length>KEEP_EXES)t.exes.splice(0,t.exes.length-KEEP_EXES);
 const tier=artistTier(s);
 if(tier>t.seenTier)t.seenRose=s.week;
 const reachedS=t.seenTier<4&&tier===4;t.seenTier=tier;
 awardNight(s);
 if(reachedS&&T(s).last.honours==null){mark(s,'honours');ask(s,'honours','honours-ask',{});}
}
// An award night you lost in the room: a category you were up for that someone else won. Every show records its
// night in s.awardShows.recent (classic-award-shows.js), the Grammys too. The host reads the winner's name live, so
// it only plays for a night you watched, the moment you watch it: never for a night settled without you, and
// never weeks later. Each night is looked at once.
function awardNight(s){
 const t=T(s),night=s.awardShows?.recent;
 if(!night||t.seenAward===night.key)return;
 t.seenAward=night.key;
 if(night.missed||!night.lost||night.week!==s.week)return;
 const lost={show:night.show,...night.lost};
 if(!offVice(s,'snub')&&!active(s,'snub')&&!resting(s,'snub')&&R.rng(s)<SNUB_CHANCE){mark(s,'snub');ask(s,'snub','snub-ask',{show:lost.show,trophy:lost.trophy,winner:whoNamed(lost.winner),title:lost.title});}
}
/** Right after you watch a ceremony (classic-career finishCeremony). */
export function ceremonyWatched(s){ensureStories(s);awardNight(s);}
/** After a move or a booking you showed up for: an intervention after a run of parties, a leak after studio time, or something thrown after a show. */
export function afterMove(s,id){
 ensureStories(s);const t=T(s);
 // Checking yourself into the Linden answers your team's intervention, if they had asked.
 if(id==='wellness.rehab'){const st=T(s).list.find(x=>x.id==='rehab'&&x.stage==='asked');if(st){drop(s,st.key);s.star.drama.notices=s.star.drama.notices.filter(n=>!(n.kind==='story'&&n.story===st.key));}return;}
 if(PARTY_MOVES.has(id)){
  t.parties=t.parties.filter(w=>s.week-w<=1);t.parties.push(s.week);
  if(t.parties.length>=PARTY_LIMIT-Wellness.partyLimitDrop(s)&&!active(s,'rehab')&&!resting(s,'rehab')&&!Wellness.inRehab(s)){const n=t.parties.length;t.parties=[];mark(s,'rehab');ask(s,'rehab','rehab-ask',{parties:n});return;}
 }
 if(isStudio(id)&&!offVice(s,'leak')&&artistTier(s)>=1&&tracks(s).length&&!active(s,'leak')&&!resting(s,'leak')&&R.rng(s)<LEAK_CHANCE){
  mark(s,'leak');ask(s,'leak','leak-ask',{title:`${pick(s,['Midnight','Gold','Velvet','Neon','Paper','Glass','Wild'])} ${pick(s,['Hearts','Season','Era','Tapes','Diaries','Skies'])}`,sessions:LEAK_SESSIONS,done:0});return;
 }
 afterStage(s,id,R.rng(s));
}
function afterStage(s,id,roll){
 if(!STAGE_MOVES.has(id)||offVice(s,'thrown')||busy(s)||resting(s,'thrown')||roll>=THROWN_CHANCE)return;
 const [thing,hard]=pick(s,THROWN);mark(s,'thrown');
 ask(s,'thrown','thrown-ask',{thing,hard,atMove:id});
}

// ---- answering a card ----
/** The choices on a storyline's card. Empty for a card that only tells you something. */
export function choices(n){
 const f=n.facts||{},C=(pick,label,kind='yes',prompt)=>({pick,label,kind,...(prompt?{prompt}:{})});
 switch(n.scene){
  case 'pr-ask':return [C('yes',f.payer==='you'?`Pay for it (${M(f.fee)}) · books ${f.dates} dates`:`Play along (+${M(f.fee)}) · books ${f.dates} dates`),C('no','No thanks','no')];
  case 'old-ask':return [C('pay',`Pay them (${M(f.demand)})`),C('deny','Never heard of you','no')];
  case 'regime-ask':return [C('yes',`Take the money (${M(f.pay)})`),C('no','Turn it down','no')];
  case 'vote-ask':return [C(`back${f.call}`,`Back ${f.side.name}`),C(`pass${f.call}`,'Not my quarrel','no')];
  case 'thrown-ask':return [C('back','🎯 Throw it back'),C('curse','🤬 Curse them out'),C('sing','🎤 Keep singing')];
  case 'masters-ask':return [C('rerecord',`🎙️ Re-record everything · books ${f.sessions} sessions`,'yes',{title:'Name your new versions',text:'Every re-recorded song comes out with this after its title.',placeholder:"Taylor's Version"}),C('buy',`Buy them back (${M(f.price)})`),C('let','Let it go','no')];
  case 'crypto-ask':return [C('cash',`Cash fee (${M(f.fee)})`),C('coin',`Paid in ${f.coin}`),C('pass','Pass','no')];
  case 'leak-ask':return [C('rush',`🎛️ Rush it out · books ${f.sessions} sessions`),C('gift','🎁 "A gift to the fans"'),C('scrap','🗑️ Scrap it','no')];
  case 'feat-ask':return [C('pull','🚫 Pull the song'),C('stand',`🤝 Stand by ${f.who.name}`),C('quiet','Say nothing','no')];
  case 'posts-ask':return [C('apologise','🎥 Film an apology'),C('deny','🙅 "That wasn\'t me"'),C('delete','🗑️ Delete your account','no')];
  case 'snub-ask':return [C('storm','🎤 Storm the stage'),C('clap','👏 Clap for them'),C('walk','🚪 Walk out','no')];
  case 'tellall-ask':return [C('sue','⚖️ Sue'),C('diss','🎤 Answer with a diss track'),C('quiet','Stay quiet','no')];
  case 'hoax-ask':return [C('live','📱 Go live: "I\'m alive"'),C('cryptic','🕯️ Post something cryptic')];
  case 'paternity-ask':return [C('test','📜 Let the maesters judge it'),C('settle',`Settle quietly (${M(f.price)})`,'no')];
  case 'rehab-ask':return [C('checkin','🌿 Rest a week in Rivendell'),C('refuse','🙅 "I\'m fine"','no')];
  case 'benefit-ask':return [C('pledge','🙏 Pledge to play (unpaid)'),C('no','Not this time','no')];
  case 'biopic-ask':return [C('cameo','🎬 Shoot a cameo'),C('sue','⚖️ Sue to stop it'),C('trash',`🔥 Trash ${f.actor.name}`,'no')];
  case 'honours-ask':return [C('accept','🔑 Accept the key to the city'),C('decline','Decline politely','no')];
  case 'yacht-ask':return [C('yes',`⛵ Go aboard (${M(f.fee)})`),C('no','Not my crowd','no')];
  case 'royal-ask':return [C('yes',`👑 Accept (${M(f.fee)})`),C('no','Decline graciously','no')];
  case 'viral-ask':return [C('ride','🎶 Tell it everywhere'),C('license',`💰 Sell the tale to the bards (${M(f.fee)})`),C('ignore','Let it be','no')];
  case 'trailer-ask':return [C('take',`🎬 Take the fee (${M(f.fee)})`),C('hold',`🎲 Hold out for double (${M(f.fee*HOLD_OUT)})`),C('no','Keep it off the big screen','no')];
 }
 return EXTRA(f.id)?.choices?.(n)||[];
}
const listed=(o,s)=>`It's on your opportunities list at ${where(o)}, ${when(s,o)}.`;
/** Answers a storyline's card with `pick`. `title` is a name you typed (the re-record). Returns {text}. */
export function answer(s,key,pickId,title){
 I.active(s);ensureStories(s);
 const st=of(s,key);
 if(!st||st.stage!=='asked')fail('That\'s in the past now.');
 const tier=artistTier(s),d={text:''};
 const done=()=>{if(of(s,key)?.stage==='asked')return;s.star.drama.notices=s.star.drama.notices.filter(n=>!(n.kind==='story'&&n.story===key&&choices(n).length));};
 const out=(()=>{switch(st.id){
  case 'pr':{
   if(pickId==='no'){drop(s,key);d.text=`You passed on the showmance with ${st.co.name}.`;return d;}
   if(pickId!=='yes')badPick();
   const paying=st.payer==='you';
   if(paying&&s.player.money<st.fee)fail(`${st.co.name}'s team wants ${M(st.fee)} up front, and you don't have it.`);
   st.stage='on';st.order=R.shuffle(s,['pr-club','pr-dinner','pr-carpet']).slice(0,PR_DATES);st.total=st.order.length;
   const all=bookSteps(s,st,st.total,i=>[st.order[i],null],st.co),b=all[0];
   const dates=`${st.total} dates with ${st.co.name}, spread over the next few weeks: ${spread(s,all)}. The first is at ${where(b)}, ${when(s,b)}. Make every one.`;
   if(paying){s.player.money-=st.fee;d.text=`💞 Paid: −${M(st.fee)} to ${st.co.name}'s team. ${dates}`;}
   else{s.player.money+=st.fee;d.text=`💞 It's a deal: +${M(st.fee)} from the label. ${dates}`;}
   return d;
  }
  case 'old':{
   if(pickId==='pay'){if(s.player.money<st.demand)fail(`You don't have ${M(st.demand)}.`);drop(s,key);s.player.money-=st.demand;d.text=`🤐 You paid ${st.npc.name} ${M(st.demand)}. They've gone quiet. For now.`;return d;}
   if(pickId!=='deny')badPick();
   drop(s,key);startFeud(s,st.npc,{grade:st.npc.grade,role:st.npc.role,tag:st.npc.tag});d.text=`😤 ${st.npc.name} is telling every tavern their side. It's a feud now: find them by the 🔥 on the map and beat them.`;return d;
  }
  case 'regime':{
   if(pickId==='no'){drop(s,key);const g=help(s,[{stat:'celebrity',amount:.6}]);d.text=`🕊️ You turned down ${M(st.pay)} from ${st.ruler}. Word got out, and people respect it: +${g[0]?.amount||0} Patronage XP.`;return d;}
   if(pickId!=='yes')badPick();
   st.stage='on';const b=book(s,st,st.gig,`${st.ruler}'s ${st.occasion}`);
   d.text=`💰 Booked: ${st.ruler}'s ${st.occasion} at ${st.where}. ${M(st.pay)} when you play. Your flight leaves from ${where(b)}, ${when(s,b)}. It's on your opportunities list.`;return d;
  }
  case 'vote':{
   const what=pickId.replace(/\d$/,''),i=/\d$/.test(pickId)?Number(pickId.at(-1)):-1;
   if(i<0||i>=st.sides.length||(what!=='back'&&what!=='pass'))badPick();
   if(what==='pass'){
    if(!st.passed.includes(i))st.passed.push(i);
    s.star.drama.notices=s.star.drama.notices.filter(n=>!(n.story===key&&n.facts?.call===i));
    if(st.passed.length>=st.sides.length){drop(s,key);d.text='You stayed out of the King\'s Landing election. Your bannermen on both sides are relieved.';return d;}
    d.text=`You told ${st.sides[i].party} no.`;return d;
   }
   const side=st.sides[i];st.stage='on';st.side=i;
   const b=book(s,st,'campaign-rally',side.name);done();
   d.text=`${side.colour} You're backing ${side.name}. Their rally is at ${where(b)}, ${when(s,b)}. Don't leave them up on the speaking stone alone.`;return d;
  }
  case 'thrown':{
   if(!['back','curse','sing'].includes(pickId))badPick();
   drop(s,key);const o={pick:pickId,thing:st.thing};
   if(pickId==='back'){
    if(R.rng(s)<BACK_ODDS){o.ok=true;o.got=help(s,[{stat:'celebrity',amount:1.5}]);}
    else{o.ok=false;const b=buzz(s,.4,[{stat:'starQuality',amount:.8}]);o.got=b.got;o.lost=b.lost;card(s,st,'thrown-result',o);consequence(s,'charges',{why:`you threw a ${st.thing} back at a fan`,trigger:'assault',charge:'assault'});return d;}
   }else if(pickId==='curse'){o.ok=true;o.got=help(s,[{stat:'celebrity',amount:.8}]);o.lost=hurt(s,[{stat:'fame',amount:.4}]).lost;}
   else{o.ok=true;o.got=help(s,[{stat:'starQuality',amount:1}]);if(st.hard){const took=Math.min(5,s.energy.current);s.energy.current-=took;o.energy=took;}}
   card(s,st,'thrown-result',o);return d;
  }
  case 'masters':{
   if(pickId==='let'){letMastersGo(s,st,false,d);return d;}
   if(pickId==='buy'){if(s.player.money<st.price)fail(`Buying them back takes ${M(st.price)}.`);drop(s,key);const g=help(s,[{stat:'celebrity',amount:1}]);s.player.money-=st.price;d.text=`🗝️ They're yours again: −${M(st.price)}. Every song you ever made belongs to you. +${g[0]?.amount||0} Patronage XP.`;return d;}
   if(pickId!=='rerecord')badPick();
   st.suffix=String(title||'').trim().slice(0,30)||'My Version';st.stage='on';st.total=RERECORD_SESSIONS;st.done=0;
   const all=bookSteps(s,st,RERECORD_SESSIONS,i=>['rerecord-session',`${i+1} of ${RERECORD_SESSIONS} (${st.suffix})`]),b=all[0];
   d.text=`🎙️ ${RERECORD_SESSIONS} sessions at ${where(b)}: ${spread(s,all)}. Make every one and "(${st.suffix})" comes out on ${st.songs.length} songs.`;return d;
  }
  case 'crypto':{
   if(pickId==='pass'){drop(s,key);d.text=`You passed on ${st.coin}.`;return d;}
   if(pickId!=='cash'&&pickId!=='coin')badPick();
   st.stage='on';st.paid=pickId;const b=book(s,st,'crypto-promo',st.coin);
   d.text=`🪙 Booked: promote ${st.coin} on the radio. ${listed(b,s)} ${pickId==='cash'?`${M(st.fee)} when you do it.`:`You're paid in ${st.coin}: ${M(st.fee)} worth, for now.`}`;return d;
  }
  case 'leak':{
   if(pickId==='rush'){st.stage='on';st.total=LEAK_SESSIONS;st.done=0;const all=bookSteps(s,st,LEAK_SESSIONS,i=>['leak-session',`${i+1} of ${LEAK_SESSIONS}`],null,1);const b=all[0];d.text=`🎛️ ${LEAK_SESSIONS} sessions at ${where(b)}: ${spread(s,all)}. Finish "${st.title}" before the leak is all anyone remembers.`;return d;}
   if(pickId==='scrap'){drop(s,key);card(s,st,'leak-scrapped',{title:st.title,lost:hurt(s,[{stat:'starQuality',amount:.8}]).lost});return d;}
   if(pickId!=='gift')badPick();
   drop(s,key);releaseSong(s,`${st.title} (The Leaks)`,30);
   card(s,st,'leak-gift',{title:st.title,got:help(s,[{stat:'celebrity',amount:1.2},{stat:'fame',amount:.5}])});return d;
  }
  case 'feat':{
   const who=st.who;
   if(pickId==='pull'){
    drop(s,key);const p=s.packages.released.find(x=>x.id===st.track);if(p){p.hype=0;p.pulled=true;p.salesMultiplier=0;}
    card(s,st,'feat-pulled',{who,trackTitle:st.trackTitle,got:help(s,[{stat:'celebrity',amount:.6}])});return d;
   }
   if(pickId==='stand'){drop(s,key);const b=buzz(s,.6,[{stat:'fame',amount:1.5}]);card(s,st,'feat-stood',{who,trackTitle:st.trackTitle,got:b.got,lost:b.lost});return d;}
   if(pickId!=='quiet')badPick();
   drop(s,key);card(s,st,'feat-quiet',{who,trackTitle:st.trackTitle,lost:hurt(s,[{stat:'celebrity',amount:.5}]).lost});return d;
  }
  case 'posts':{
   if(pickId==='apologise'){st.stage='on';const b=book(s,st,'apology-video');d.text=`🎥 The crew is set up. ${listed(b,s)} Say sorry like you mean it.`;return d;}
   if(pickId==='deny'){
    drop(s,key);
    if(R.rng(s)<DENY_ODDS)card(s,st,'posts-denied',{what:st.what,got:help(s,[{stat:'celebrity',amount:.3}])});
    else card(s,st,'posts-receipts',{what:st.what,lost:hurt(s,[{stat:'celebrity',amount:2},{stat:'fame',amount:.5}]).lost});
    return d;
   }
   if(pickId!=='delete')badPick();
   drop(s,key);card(s,st,'posts-deleted',{lost:hurt(s,[{stat:'fame',amount:1.2}]).lost});return d;
  }
  case 'snub':{
   if(!['storm','clap','walk'].includes(pickId))badPick();
   drop(s,key);
   if(pickId==='clap'){card(s,st,'snub-clap',{winner:st.winner,show:st.show,got:help(s,[{stat:'celebrity',amount:.8}])});return d;}
   // Crashing someone's big moment, or walking out on it, is all anyone talks about: Patronage up, Gracefulness down.
   const storm=pickId==='storm',b=buzz(s,storm?1.5:.6,[{stat:'starQuality',amount:storm?2:.8}]),got=b.got,lost=b.lost;
   const feud=!!st.winner?.id&&!!startFeud(s,st.winner);
   if(storm)consequence(s,'ban',{place:'events',trigger:'partying',why:`you stormed the stage at the ${st.show}`});
   card(s,st,storm?'snub-storm':'snub-walk',{winner:st.winner,show:st.show,got,lost,feud});return d;
  }
  case 'tellall':{
   if(pickId==='sue'){st.stage='on';const b=book(s,st,'tellall-hearing',st.who.name);d.text=`⚖️ Your hearing against ${st.who.name} is at ${where(b)}, ${when(s,b)}.`;return d;}
   if(pickId==='diss'){
    drop(s,key);releaseSong(s,`${st.book} (Chapter 2)`,40);
    const feud=!!startFeud(s,st.who),b=buzz(s,.3,[{stat:'starQuality',amount:.5}]),got=[...help(s,[{stat:'fame',amount:1}]),...b.got],lost=b.lost;
    card(s,st,'tellall-diss',{who:st.who,book:st.book,got,lost,feud});return d;
   }
   if(pickId!=='quiet')badPick();
   st.stage='waiting';st.due=s.week+1;d.text=`🤐 You said nothing. ${st.book} is in every airport this week.`;return d;
  }
  case 'hoax':{
   if(pickId==='live'){drop(s,key);pushLatest(s,40);card(s,st,'hoax-live',{got:help(s,[{stat:'fame',amount:.5}])});return d;}
   if(pickId!=='cryptic')badPick();
   drop(s,key);pushLatest(s,80);
   const b=buzz(s,.6,[{stat:'starQuality',amount:1.2}]);card(s,st,'hoax-cryptic',{got:[...help(s,[{stat:'fame',amount:1}]),...b.got],lost:b.lost});return d;
  }
  case 'paternity':{
   if(pickId==='settle'){if(s.player.money<st.price)fail(`You need ${M(st.price)} to settle.`);drop(s,key);s.player.money-=st.price;card(s,st,'paternity-settled',{who:st.who,price:st.price});return d;}
   if(pickId!=='test')badPick();
   st.stage='on';const b=book(s,st,'dna-test',st.who.name);d.text=`📜 The maesters hear the claim at ${where(b)}, ${when(s,b)}. Miss it and the Small Council decides without you.`;return d;
  }
  case 'rehab':{
   if(pickId==='checkin'){
    // Checking in means the Linden's residential wing (classic-wellness): the stay finishes at the next Next Week.
    const cleared=Wellness.checkIn(s,'intervention');drop(s,key);
    card(s,st,'rehab-in',{cleared,got:help(s,[{stat:'celebrity',amount:1}])});return d;
   }
   if(pickId!=='refuse')badPick();
   st.stage='waiting';st.due=s.week+1+Math.round(R.rng(s));d.text='🙅 You told your companions you\'re fine. They don\'t look convinced.';return d;
  }
  case 'benefit':{
   if(pickId==='no'){drop(s,key);d.text=`You passed on ${st.fund}.`;return d;}
   if(pickId!=='pledge')badPick();
   st.stage='on';const b=book(s,st,st.gig,st.fund);
   d.text=`🙏 You pledged to play ${st.fund}. It's unpaid, and it's at ${where(b)}, ${when(s,b)}. The world is watching who shows up.`;return d;
  }
  case 'honours':{
   if(pickId==='decline'){drop(s,key);d.text='You thanked the Lord Mayor of King\'s Landing and turned the key to the city down. Nothing is booked.';return d;}
   if(pickId!=='accept')badPick();
   st.stage='on';const b=book(s,st,'honours-ceremony');d.text=`🔑 The ceremony is at ${where(b)}, ${when(s,b)}. The whole of King\'s Landing will be watching.`;return d;
  }
  case 'biopic':{
   if(pickId==='cameo'){st.stage='on';const b=book(s,st,'biopic-cameo',st.actor.name,st.actor);d.text=`🎬 Your cameo is at ${where(b)}, with ${st.actor.name} playing you, ${when(s,b)}.`;return d;}
   if(pickId==='sue'){st.stage='on';st.sued=true;const b=book(s,st,'biopic-hearing',st.studio);d.text=`⚖️ Your hearing against ${st.studio} is at ${where(b)}, ${when(s,b)}.`;return d;}
   if(pickId!=='trash')badPick();
   drop(s,key);startFeud(s,st.actor);card(s,st,'biopic-trash',{actor:st.actor,got:help(s,[{stat:'fame',amount:.6}])});return d;
  }
  case 'yacht':{
   if(pickId==='no'){drop(s,key);d.text=`You passed on ${st.host}'s feast aboard ${st.yacht}.`;return d;}
   if(pickId!=='yes')badPick();
   st.stage='on';const b=book(s,st,'yacht-party',st.host);b.cash=st.fee;
   d.text=`⛵ You're going aboard ${st.yacht}: ${M(st.fee)} to be the guest of honour at ${st.host}'s feast. Their boat collects you from ${where(b).replace(/^Your /,'your ')}, ${when(s,b)}.`;return d;
  }
  case 'royal':{
   if(pickId==='no'){drop(s,key);d.text='You sent your regrets to the palace, on very good paper.';return d;}
   if(pickId!=='yes')badPick();
   st.stage='on';const b=book(s,st,'royal-wedding',st.couple);b.cash=st.fee;
   d.text=`👑 You're singing the first dance for ${st.couple}: ${M(st.fee)}, flying out from ${where(b)}, ${when(s,b)}.`;return d;
  }
  case 'viral':{
   drop(s,key);
   if(pickId==='ride'){card(s,st,'viral-ride',{clip:st.clip,boost:boost(s,'fame',2,2)});return d;}
   if(pickId==='license'){s.player.money+=st.fee;card(s,st,'viral-license',{clip:st.clip,fee:st.fee,boost:boost(s,'fame',1,1)});return d;}
   if(pickId!=='ignore')badPick();
   card(s,st,'viral-quiet',{clip:st.clip,boost:boost(s,'fame',1,1)});return d;
  }
  case 'trailer':{
   if(pickId==='no'){drop(s,key);d.text=`You kept "${st.trackTitle}" out of ${st.film}.`;return d;}
   if(pickId==='take'){drop(s,key);s.player.money+=st.fee;card(s,st,'trailer-took',{trackTitle:st.trackTitle,film:st.film,fee:st.fee,boost:boost(s,'fame',1,1)});return d;}
   if(pickId!=='hold')badPick();
   st.stage='waiting';st.due=s.week+1;d.text=`🎲 You told ${st.studio} it's ${M(st.fee*HOLD_OUT)} or nothing. They'll get back to you next week.`;return d;
  }
 }
 if(EXTRA(st.id)?.answer)return EXTRA(st.id).answer(s,st,pickId,d);
 fail('That\'s in the past now.');})();
 done();
 return out;
}
function letMastersGo(s,st,ignored,d){
 drop(s,st.key);const lost=hurt(s,[{stat:'fame',amount:1.5},{stat:'celebrity',amount:.5}]).lost;
 for(const p of s.packages.released)if(p.type==='Studio Recording'&&st.songs.includes(p.name))p.salesMultiplier=(p.salesMultiplier||1)*.5;
 if(ignored)card(s,st,'masters-let',{buyer:st.buyer,lost});
 d.text=`🏳️ ${st.buyer.name} owns your songs now. Every time one plays, they get paid.`;
}
const lawyerUp=s=>SUE_ODDS*(1+((s.star.drama.counts.lawyer||0)>0?.3:0));

// ---- showing up for a storyline's date ----
// The next step is already booked; a save from before every step was booked up front books it now, a week or more out.
function nextStep(s,st,make){const left=datesOf(s,st.key);return left[0]||make();}
/** You showed up for a storyline's booking (`offer`). Returns {text}. */
export function show(s,offer){
 ensureStories(s);const st=of(s,offer.story),d={text:''};if(!st)return d;
 switch(st.id){
  case 'pr':{
   const done=(st.done||0)+1;
   // The paparazzi were tipped off. Sometimes somebody tips off the gossip pages too.
   if(R.rng(s)<EXPOSE){drop(s,st.key);dropDates(s,st.key);const b=buzz(s,1,[{stat:'starQuality',amount:2},{stat:'fame',amount:1}]);card(s,st,'pr-exposed',{co:st.co,got:b.got,lost:b.lost,done});return d;}
   if(done<st.total){st.done=done;const next=nextStep(s,st,()=>stepOf(s,st,book(s,st,st.order[done],null,st.co),done));d.text=`📸 Date ${done} of ${st.total} with ${st.co.name}: the photos are everywhere. ${st.total-done} to go. The next is ${when(s,next)}.`;return d;}
   drop(s,st.key);const k=st.payer==='you'?4.5:3,got=help(s,[{stat:'fame',amount:k},{stat:'celebrity',amount:k}]);
   pushLatest(s,60);befriend(s,st.co,3);
   card(s,st,'pr-done',{co:st.co,payer:st.payer,got});return d;
  }
  case 'regime':{
   drop(s,st.key);const lost=hurt(s,[{stat:'celebrity',amount:2},{stat:'fame',amount:.8}]).lost,fell=fallTier(s,lost);
   const booked=s.star.offers.filter(o=>o.booked&&!o.story);let pulled=false;
   if(booked.length&&R.rng(s)<.4){s.star.offers=s.star.offers.filter(o=>o!==booked[0]);pulled=true;}
   card(s,st,'regime-backlash',{ruler:st.ruler,country:st.country,occasion:st.occasion,rep:st.rep,pay:st.pay,lost,fellTo:fell,pulled});return d;
  }
  case 'vote':{
   const side=st.sides[st.side],got=help(s,[{stat:'fame',amount:2},{stat:'celebrity',amount:1}]),lost=hurt(s,[{stat:'celebrity',amount:.8}]).lost;
   st.stage='waiting';st.due=s.week+1;card(s,st,'vote-rally',{side,got,lost});return d;
  }
  case 'masters':{
   const done=(st.done||0)+1;
   if(done<st.total){st.done=done;const next=nextStep(s,st,()=>stepOf(s,st,book(s,st,'rerecord-session',`${done+1} of ${st.total} (${st.suffix})`),done));d.text=`🎙️ Session ${done} of ${st.total} done. ${st.total-done} to go. The next is ${when(s,next)}.`;return d;}
   drop(s,st.key);
   for(const p of s.packages.released)if(p.type==='Studio Recording'&&st.songs.includes(p.name))p.salesMultiplier=(p.salesMultiplier||1)*.5;
   for(const name of st.songs)releaseSong(s,`${name} (${st.suffix})`,30);
   card(s,st,'masters-done',{suffix:st.suffix,count:st.songs.length,buyer:st.buyer,got:help(s,[{stat:'fame',amount:3},{stat:'celebrity',amount:1.5}]),songNames:st.songs.slice(0,3)});return d;
  }
  case 'crypto':{
   const paid=st.paid==='cash'?st.fee:0;st.stage='waiting';st.due=s.week+1;s.player.money+=paid;
   d.text=paid?`🪙 You talked up ${st.coin}: +${M(paid)}. Let's hope it holds.`:`🪙 You talked up ${st.coin}. Your ${M(st.fee)} in coins is riding on it now.`;return d;
  }
  case 'leak':{
   const done=(st.done||0)+1;
   if(done<st.total){st.done=done;const next=nextStep(s,st,()=>stepOf(s,st,book(s,st,'leak-session',`${done+1} of ${st.total}`),done));d.text=`🎛️ Session ${done} of ${st.total} on "${st.title}". One more, ${when(s,next)}.`;return d;}
   drop(s,st.key);releaseSong(s,st.title,90);
   card(s,st,'leak-out',{title:st.title,got:help(s,[{stat:'fame',amount:1.5},{stat:'starQuality',amount:1}])});return d;
  }
  case 'posts':drop(s,st.key);card(s,st,'posts-forgiven',{what:st.what,got:help(s,[{stat:'celebrity',amount:.6}])});return d;
  case 'tellall':{
   drop(s,st.key);
   if(R.rng(s)<lawyerUp(s)){card(s,st,'tellall-won',{who:st.who,book:st.book,got:help(s,[{stat:'celebrity',amount:1.2}])});return d;}
   const cost=LEGAL_BILL[artistTier(s)];s.player.money-=cost;const b=buzz(s,.5,[{stat:'fame',amount:1}]);card(s,st,'tellall-lost',{who:st.who,book:st.book,cost,got:b.got,lost:b.lost});return d;
  }
  case 'paternity':{
   if(R.rng(s)>=PATERNITY_ODDS){drop(s,st.key);card(s,st,'paternity-cleared',{who:st.who,got:help(s,[{stat:'celebrity',amount:.5}])});return d;}
   yours(s,st,false);return d;
  }
  case 'tax':{
   const owed=capShareLoss(Math.round(Math.max(0,s.player.money)*TAX_SHARE[0]*.6/50)*50,artistTier(s));let charged=false;drop(s,st.key);
   if(R.rng(s)<TAX_CHARGE_ODDS){consequence(s,'charges',{trigger:'tax',why:'the crown\'s tallymen found gold you never declared',charge:'cheating the crown\'s levy'});charged=true;}
   s.player.money-=owed;card(s,st,'tax-done',{owed,charged});return d;
  }
  case 'benefit':drop(s,st.key);card(s,st,'benefit-played',{fund:st.fund,disaster:st.disaster,got:help(s,[{stat:'celebrity',amount:2.5},{stat:'fame',amount:1}])});return d;
  case 'biopic':{
   drop(s,st.key);
   if(st.sued){
    if(R.rng(s)<lawyerUp(s)){card(s,st,'biopic-won',{studio:st.studio,actor:st.actor,got:help(s,[{stat:'celebrity',amount:.8}])});return d;}
    const cost=LEGAL_BILL[artistTier(s)];s.player.money-=cost;const b=buzz(s,.3,[{stat:'fame',amount:.6}]);card(s,st,'biopic-lost',{studio:st.studio,actor:st.actor,cost,got:b.got,lost:b.lost});return d;
   }
   befriend(s,st.actor,2);card(s,st,'biopic-cameo',{studio:st.studio,actor:st.actor,got:help(s,[{stat:'fame',amount:1.5},{stat:'starQuality',amount:.8}])});return d;
  }
  case 'yacht':drop(s,st.key);card(s,st,'yacht-done',{host:st.host,yacht:st.yacht,fee:st.fee,boost:boost(s,'celebrity',1,2)});return d;
  case 'royal':drop(s,st.key);card(s,st,'royal-done',{couple:st.couple,fee:st.fee,boost:boost(s,'celebrity',2,2)});return d;
  case 'honours':drop(s,st.key);card(s,st,'honours-done',{got:help(s,[{stat:'celebrity',amount:3},{stat:'fame',amount:2},{stat:'starQuality',amount:1}])});return d;
 }
 return EXTRA(st.id)?.show?.(s,st,offer,d)||d;
}
// The baby is yours: a child in your life, and the other parent sues for support.
function yours(s,st,skipped){
 const name=pick(s,BABY_NAMES);s.star.kids.push({name,withId:st.who.id||null,withName:st.who.name,week:s.week});drop(s,st.key);
 const b=buzz(s,.5,[{stat:'starQuality',amount:skipped?1.5:.8}]);card(s,st,'paternity-yours',{who:st.who,babyName:name,skipped,got:b.got,lost:b.lost});
 consequence(s,'lawsuit',{who:{id:st.who.id,name:st.who.name},trigger:'divorce',why:`of gold for ${name}'s keep`});
}

// ---- over time ----
// A date you never turned up to.
function miss(s,st){
 switch(st.id){
  case 'pr':{
   const back=st.payer==='you'?0:Math.round(st.fee*PR_CLAWBACK/50)*50;drop(s,st.key);dropDates(s,st.key);s.player.money-=back;
   const lost=hurt(s,[{stat:'celebrity',amount:1.5}]).lost;nudge(s,st.co.id,-2);
   card(s,st,'pr-missed',{co:st.co,payer:st.payer,fee:st.fee,back,lost});return;
  }
  case 'regime':{
   drop(s,st.key);const lost=hurt(s,[{stat:'celebrity',amount:1}]).lost,fell=fallTier(s,lost);
   card(s,st,'regime-missed',{ruler:st.ruler,occasion:st.occasion,rep:st.rep,lost,fellTo:fell});
   consequence(s,'lawsuit',{plaintiff:`The office of ${st.ruler}`,why:`you took ${st.ruler}'s deposit and never turned up to the ${st.occasion}`,trigger:'regime'});return;
  }
  case 'vote':{const side=st.sides[st.side];drop(s,st.key);const lost=hurt(s,[{stat:'celebrity',amount:1.5}]).lost,fell=fallTier(s,lost);card(s,st,'vote-missed',{side,lost,fellTo:fell});return;}
  case 'masters':drop(s,st.key);dropDates(s,st.key);card(s,st,'masters-missed',{buyer:st.buyer,suffix:st.suffix,done:st.done||0,total:st.total,lost:hurt(s,[{stat:'fame',amount:1.5}]).lost});return;
  case 'crypto':drop(s,st.key);card(s,st,'crypto-missed',{coin:st.coin,founder:st.founder,lost:hurt(s,[{stat:'fame',amount:.5}]).lost});return;
  case 'leak':drop(s,st.key);dropDates(s,st.key);card(s,st,'leak-missed',{title:st.title,lost:hurt(s,[{stat:'starQuality',amount:1}]).lost});return;
  case 'posts':drop(s,st.key);card(s,st,'posts-noshow',{what:st.what,lost:hurt(s,[{stat:'celebrity',amount:2}]).lost});return;
  case 'tellall':return missHearing(s,st,st.who,st.book);
  case 'paternity':return yours(s,st,true);
  case 'tax':{
   const owed=capShareLoss(Math.round(Math.max(0,s.player.money)*TAX_SHARE[0]/50)*50,artistTier(s));drop(s,st.key);
   consequence(s,'charges',{trigger:'tax',why:'you never turned up when the crown\'s tallymen came to count your coffers',charge:'cheating the crown\'s levy'});
   s.player.money-=owed;card(s,st,'tax-skipped',{owed});return;
  }
  case 'benefit':drop(s,st.key);card(s,st,'benefit-noshow',{fund:st.fund,disaster:st.disaster,lost:hurt(s,[{stat:'celebrity',amount:3},{stat:'fame',amount:1}]).lost});return;
  case 'biopic':
   if(st.sued)return missHearing(s,st,{name:st.studio},st.studio);
   drop(s,st.key);card(s,st,'biopic-cut',{actor:st.actor,lost:hurt(s,[{stat:'celebrity',amount:.5}]).lost});return;
  case 'honours':drop(s,st.key);card(s,st,'honours-noshow',{lost:hurt(s,[{stat:'celebrity',amount:3}]).lost});return;
  case 'yacht':drop(s,st.key);card(s,st,'yacht-missed',{host:st.host,yacht:st.yacht,lost:hurt(s,[{stat:'celebrity',amount:.8}]).lost});return;
  case 'royal':drop(s,st.key);card(s,st,'royal-missed',{couple:st.couple,lost:hurt(s,[{stat:'celebrity',amount:1.5}]).lost});return;
 }
 if(EXTRA(st.id)?.miss)return EXTRA(st.id).miss(s,st);
 drop(s,st.key);
}
function missHearing(s,st,who,book){
 const cost=LEGAL_BILL[artistTier(s)];drop(s,st.key);s.player.money-=cost;
 card(s,st,'tellall-lost',{who,book,cost,lost:hurt(s,[{stat:'celebrity',amount:1}]).lost,skipped:true});
}
// Something that comes due later.
function due(s,st){
 switch(st.id){
  case 'vote':{
   const side=st.sides[st.side],won=R.rng(s)<.5;drop(s,st.key);
   if(won)card(s,st,'vote-result',{side,won:true,got:help(s,[{stat:'celebrity',amount:2},{stat:'fame',amount:1}])});
   else{const lost=hurt(s,[{stat:'celebrity',amount:1.2}]).lost,fell=fallTier(s,lost);card(s,st,'vote-result',{side,won:false,lost,fellTo:fell});}
   return;
  }
  case 'crypto':{
   const r=R.rng(s),coin=st.paid==='coin';drop(s,st.key);
   if(r<CRYPTO_MOON_ODDS){const worth=coin?st.fee*CRYPTO_MOON:0;s.player.money+=worth;card(s,st,'crypto-moon',{coin:st.coin,paid:st.paid,worth,got:help(s,[{stat:'fame',amount:coin?1:.5}])});return;}
   if(r<CRYPTO_MOON_ODDS+CRYPTO_RUG_ODDS){
    const b=buzz(s,.6,[{stat:'fame',amount:1.5}]);card(s,st,'crypto-rug',{coin:st.coin,founder:st.founder,paid:st.paid,got:b.got,lost:b.lost});
    consequence(s,'lawsuit',{plaintiff:'Your fans, in a class action',why:`you told them to buy ${st.coin}, and it went to zero`,trigger:'crypto'});return;
   }
   const left=coin?Math.round(st.fee*CRYPTO_FIZZLE/50)*50:0;s.player.money+=left;card(s,st,'crypto-fizzle',{coin:st.coin,paid:st.paid,worth:left});return;
  }
  case 'trailer':{
   drop(s,st.key);
   if(R.rng(s)<HOLD_OUT_ODDS){const paid=st.fee*HOLD_OUT;s.player.money+=paid;card(s,st,'trailer-double',{trackTitle:st.trackTitle,film:st.film,studio:st.studio,fee:paid,boost:boost(s,'fame',2,2)});return;}
   card(s,st,'trailer-passed',{trackTitle:st.trackTitle,film:st.film,studio:st.studio});return;
  }
  case 'tellall':drop(s,st.key);{const b=buzz(s,.3,[{stat:'starQuality',amount:.6}]);card(s,st,'tellall-faded',{who:st.who,book:st.book,got:b.got,lost:b.lost});}return;
  case 'rehab':{
   drop(s,st.key);
   if(R.rng(s)>=Math.min(.9,MELTDOWN_ODDS+Wellness.meltdownBoost(s))){card(s,st,'rehab-dodged',{});return;}
   consequence(s,'scandal',{trigger:'partying',why:'the scene you made in the common room of The Prancing Pony',what:'a shouting, table-kicking scene in front of half of Bree'});
   card(s,st,'rehab-meltdown',{lost:hurt(s,[{stat:'fame',amount:1}]).lost});return;
  }
 }
 if(EXTRA(st.id)?.due)return EXTRA(st.id).due(s,st);
 drop(s,st.key);
}
// A card nobody answered. Most just pass.
function ignore(s,st){
 s.star.drama.notices=s.star.drama.notices.filter(n=>!(n.kind==='story'&&n.story===st.key&&choices(n).length));
 switch(st.id){
  case 'old':drop(s,st.key);startFeud(s,st.npc,{grade:st.npc.grade,role:st.npc.role,tag:st.npc.tag});card(s,st,'old-public',{who:st.npc});return;
  case 'masters':return letMastersGo(s,st,true,{});
  case 'thrown':drop(s,st.key);card(s,st,'thrown-result',{pick:'froze',thing:st.thing,ok:false,lost:hurt(s,[{stat:'celebrity',amount:.3}]).lost});return;
  case 'hoax':drop(s,st.key);const b=buzz(s,.2,[{stat:'starQuality',amount:.3}]);card(s,st,'hoax-memes',{got:[...help(s,[{stat:'fame',amount:.3}]),...b.got],lost:b.lost});return;
  case 'paternity':return yours(s,st,true);
  case 'viral':drop(s,st.key);card(s,st,'viral-quiet',{clip:st.clip,boost:boost(s,'fame',1,1)});return;
  case 'snub':drop(s,st.key);card(s,st,'snub-clap',{winner:st.winner,show:st.show,got:help(s,[{stat:'celebrity',amount:.3}])});return;
 }
 if(EXTRA(st.id)?.ignore)return EXTRA(st.id).ignore(s,st);
 drop(s,st.key);
}

/** Each week: dates you missed, cards nobody answered, what's come due, and maybe a new storyline. Runs before calls come in. */
export function storiesWeek(s,result){
 ensureStories(s);const t=T(s);
 observe(s);
 for(const o of s.star.offers.filter(o=>o.story&&o.booked&&o.expires<=s.week)){s.star.offers=s.star.offers.filter(x=>x!==o);const st=of(s,o.story);if(st&&st.stage==='on')miss(s,st);}
 for(const st of t.list.filter(x=>x.stage==='asked'&&x.until<=s.week))ignore(s,st);
 for(const st of t.list.filter(x=>x.due!=null&&x.due<=s.week))due(s,st);
 // A storyline whose dates are gone some other way is over too.
 for(const st of t.list.filter(x=>x.stage==='on'&&!s.star.offers.some(o=>o.story===x.key)))drop(s,st.key);
 let started=null;
 if(s.week>=t.next&&!busy(s)&&!s.star.drama.jail){t.next=s.week+1;if(R.rng(s)<CHANCE)started=maybeStart(s);}
 // A windfall never lands on top of another storyline's card.
 if(!started&&!busy(s)&&!s.star.drama.jail)started=maybeWindfall(s)||null;
 if(result)result.story={started};
}
export const activeStories=s=>T(s).list.slice();
/** What other modules need to run a storyline of their own the same way (classic-legacy). */
export const storyKit={
 ask:(s,id,scene,st)=>{ensureStories(s);return ask(s,id,scene,st);},card:(s,st,scene,facts)=>card(s,st,scene,facts),
 drop:(s,key)=>drop(s,key),book:(s,st,id,what,who,on)=>book(s,st,id,what,who,on),busy:s=>{ensureStories(s);return busy(s);},
 where:o=>where(o),when:(s,o)=>when(s,o),
};
/** Passing on a storyline's date is the same as not turning up. */
export function passStory(s,offer){ensureStories(s);s.star.offers=s.star.offers.filter(o=>o!==offer);const st=of(s,offer.story);if(st&&st.stage==='on')miss(s,st);}
