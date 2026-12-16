// Classic mode: love life, relationship drama, cliques and house parties from Essential Popstar 2.5 (PoppyLove.cs,
// PoppyCliques.cs and PoppyParty.cs, themselves ports of Poppywood's server/stats life.js, drama.js, cliques.js and
// party.js). The text, costs and chances come from classic-data/love.js (scripts/export-love-data.mjs).
//
// 2.5 runs on a game clock; Classic counts weeks. A game day here is a week: you can propose after two weeks together,
// a baby is due three weeks after you start a family, a clique gets together every three weeks, and anything 2.5 gave
// half a day (a blackmail deadline, a drama scene waiting on your answer) lasts until the next Next Week.
//
// Everyone you're with keeps their own heart (0 to 100, starting at 70) that moves with what happens between you; at 0
// they leave. You can be with several people at once, and have secret flings on top: nobody stops you. The drama is
// in them finding out. Each week, someone you're seeing may find out about someone else you're seeing; a fling can come
// out in the tabloids or get you blackmailed; and an engagement, a wedding or a baby is news everyone sees. Whoever
// finds out confronts you, and if you talk them round, knowing still costs their heart a little every week.
// Everything is kept in s.star.love so the rest of the star system is untouched.
import {isVice} from './classic-vice.js';
import {logPath} from './classic-path-log.js';
import {internals as I} from './classic.js';
import {LOVE} from './classic-data/love.js';
import * as Star from './classic-star.js';
import * as Drama from './classic-drama.js';
// Being caught: the Patronage it gives (at most what it costs) and the Gracefulness it costs, in a move's XP.
export const EXPOSED_GAIN=.8,EXPOSED_COST=1.5;
export {LOVE};

// ---- the numbers (life.js, drama.js, cliques.js, party.js) ----
export const RING_COST=[2_000,10_000,50_000,250_000,1_000_000];
export const GIFT_COST=[150,600,3_000,12_000,50_000];
export const BIRTH_BILL=[1_000,4_000,15_000,50_000,150_000];
export const BLACKMAIL_FLOOR=[500,3_000,20_000,100_000,400_000];
export const LAWSUIT_FLOOR=[500,2_500,15_000,75_000,300_000];
export const PROPOSE_AFTER=2,PROPOSE_HEART=60,DUE_WEEKS=3;
export const FLING_CAUGHT=.12,FOUND_OUT=.15,KNOWN_DRAIN=2,BLACKMAIL_CHANCE=.2,SPURNED_BLACKMAIL=.4,BLACKMAIL_SHARE=[.1,.25],LAWSUIT_SHARE=[.1,.3];
export const DRAMA_EVERY=2,DRAMA_CHANCE=.6,JEALOUS_CHANCE=.2,ANNIVERSARY_WEEKS=7;
export const CAUGHT_HIT=40,GIFT_HEART=15,ENGAGE_HEART=20,WED_HEART=20,BIRTH_HEART=30,DATE_HEART=40,UNANSWERED_HEART=8,DATE_HEART_START=70;
export const HEART_DRAIN={dating:4,engaged:3,married:2};
export const PLAN_EVERY=3,ROMANCE_PLANS=['date-dinner','date-dance','date-premiere'];
export const MAX_CLIQUES=2,GATHER_WEEKS=3,MISSES_TO_KICK=2,COOL_WEEKS=3,RIVAL_SNUB=.35;
export const PARTY_MOVES=['home.party','home.pool-party','home.bonfire','home.dinner-party'];
export const MAX_GUESTS=8,GUEST_XP=10;
export const LOVE_ENERGY={intro:5,gift:5,unfriend:0,engage:10,wed:5,baby:10,fling:10,unfling:0};
const BLACKMAILERS=['A Bree pickpocket','A night porter at The Prancing Pony','A little bird of Varys’s','A squire you let go'];
const BABY_NAMES=['Rowan','Elowen','Bram','Wynn','Tamsin','Edric','Isla','Alaric','Maren','Osric','Briar','Cedric','Linnea','Garrick','Eira','Aldous','Sable','Hollis','Merrin','Torin'];
const TOPICS=["You're never around. The bards see more of you than I do.",'Your quests always come first. Always.',"Your friends treat me like I'm not even there.","I told you something important last week and you weren't even listening.",'Every time we go out, you spend the whole night with your bannermen.','You promised me supper and then turned up two bells late.'];

const SOCIAL=new Map(LOVE.social.map(x=>[x.id,x]));
const SCENES=new Map(LOVE.drama.map(d=>[d.id,d]));
const CLIQUES=new Map(LOVE.cliques.map(q=>[q.id,q]));
export const scene=id=>SCENES.get(id);
export const clique=id=>CLIQUES.get(id);
export const CLIQUE_LIST=LOVE.cliques;
const round50=n=>Math.round(n/50)*50;
const pickOf=(list,roll)=>list[Math.floor(roll*list.length)%list.length];
const fill=(text,e)=>text.replace(/\{about\}/g,e.about||'them').replace(/\{topic\}/g,e.topic||'');

// ---- your love life ----
export function ensureLove(s){
 Star.ensureStar(s);
 const l=s.star.love||(s.star.love={});
 l.stage=l.stage||{};l.heart=l.heart||{};l.kids=l.kids||[];
 // Older saves kept one baby on the way and one fling.
 if(!Array.isArray(l.due))l.due=l.expecting?[l.expecting]:[];delete l.expecting;
 if(!Array.isArray(l.flings))l.flings=l.fling?[l.fling]:[];delete l.fling;
 l.blackmail=l.blackmail||[];l.drama=l.drama||[];l.families=l.families||[];l.anniversary=l.anniversary||{};
 l.news=l.news||[];l.cliques=l.cliques||{};l.nextKey=l.nextKey||1;l.knows=l.knows||{};l.nextDramaOf=l.nextDramaOf||{};l.nextPlanOf=l.nextPlanOf||{};
 if(l.nextDrama==null)l.nextDrama=0;if(l.nextPlan==null)l.nextPlan=0;
 return s;
}
const love=s=>ensureLove(s).star.love;
const news=(s,item)=>{const l=love(s);l.news.unshift({week:s.week,...item});l.news.length=Math.min(l.news.length,30);return item;};
const entry=(s,id)=>s.star.circle[id];
const asPerson=c=>c?{id:c.id,name:c.name,grade:c.grade}:null;
const nameOf=(s,id)=>entry(s,id)?.name||Star.celebrity(id)?.name||'Your partner';
/** Someone you're with (your main partner if you don't say who), with the stage you're at ('dating', 'engaged' or
 * 'married') and who else of yours they know about, or null. */
export function partnerOf(s,id=s.star.partner){
 if(!id||!Star.isPartner(s,id))return null;
 const c=Star.celebrity(id),e=entry(s,id);
 return {id,name:nameOf(s,id),grade:c?.grade||e?.grade||'D',stage:love(s).stage[id]||'dating',heart:heartOf(s,id),since:Star.partnerSince(s,id),knows:knownBy(s,id).map(o=>nameOf(s,o))};
}
/** Everyone you're with, longest first. */
export const partners=s=>Star.partnersOf(s).map(id=>partnerOf(s,id)).filter(Boolean);
export const stageOf=(s,id)=>Star.isPartner(s,id)?love(s).stage[id]||'dating':'';
/** The others you're with that someone you're with knows about. */
export const knownBy=(s,id)=>(love(s).knows[id]||[]).filter(o=>o!==id&&Star.isPartner(s,o));
const knowsAbout=(s,id,other)=>(love(s).knows[id]||[]).includes(other);
const learn=(s,id,other)=>{if(!other||other===id)return;const k=love(s).knows;k[id]=[...new Set([...(k[id]||[]),other])];};
const unlearn=(s,id,other)=>{const k=love(s).knows;if(k[id])k[id]=k[id].filter(o=>o!==other);};
/** Someone you're with finds out about someone else: it hurts, and they want to talk. */
function foundOut(s,p,otherId,otherName){
 learn(s,p.id,otherId);nudgeHeart(s,p.id,-CAUGHT_HIT);
 return dramaFor(s,'caught',p,otherName||nameOf(s,otherId),null,otherId);
}
/** News everyone sees (an engagement, a wedding, a baby): whoever else you're with who didn't know, knows now. */
function goPublic(s,id,what){
 const name=nameOf(s,id);
 for(const p of partners(s).filter(p=>p.id!==id&&!knowsAbout(s,p.id,id))){
  foundOut(s,p,id,name);
  news(s,{kind:'found-out',who:p.name,about:name,text:`${p.name} heard it from the town crier: you ${what} ${name}.`});
 }
}
/** You started seeing someone (classic-star addPartner). */
export function startedDating(s,id){
 const l=love(s);l.flings=l.flings.filter(f=>f.id!==id);
 const others=Star.partnersOf(s).filter(x=>x!==id).map(x=>nameOf(s,x));
 if(others.length)news(s,{kind:'two-timing',text:`You're seeing ${nameOf(s,id)} now too. ${others.join(' and ')} ${others.length>1?"don't":"doesn't"} know… yet.`});
}
/** You stopped seeing someone (classic-star dropPartner): forget what you had. */
export function forgetPartner(s,id){
 const l=love(s);
 delete l.stage[id];delete l.heart[id];delete l.anniversary[id];delete l.knows[id];delete l.nextDramaOf[id];delete l.nextPlanOf[id];
 for(const k of Object.keys(l.knows))unlearn(s,k,id);
 l.drama=l.drama.filter(e=>e.id!==id);
 s.star.offers=s.star.offers.filter(o=>!((o.id==='wedding'&&o.who?.id===id)||o.from===`plan:${id}`));
}
export const heartOf=(s,id)=>{const h=love(s).heart[id];return h==null?DATE_HEART_START:h;};
export function nudgeHeart(s,id,delta){const l=love(s);l.heart[id]=Math.max(0,Math.min(100,heartOf(s,id)+delta));return l.heart[id];}
/** What you are to someone: your partner's stage, 'friends', or '' (acquainted or strangers). */
export function tieOf(s,id){
 if(Star.isPartner(s,id))return stageOf(s,id);
 const t=entry(s,id)?.tie;return t==='friends'?'friends':'';
}
export const kidsWith=(s,id)=>love(s).kids.filter(k=>k.withId===id);
export const hushMoney=(cash,tier,roll)=>Math.max(BLACKMAIL_FLOOR[tier],round50(Math.max(0,cash)*(BLACKMAIL_SHARE[0]+(BLACKMAIL_SHARE[1]-BLACKMAIL_SHARE[0])*roll)));
export const babyName=roll=>pickOf(BABY_NAMES,roll);
const gradeOf=(s,id)=>Star.celebrity(id)?.grade||entry(s,id)?.grade||'D';

/** Being with nobody: your partner leaves (with a spouse or your kids' other parent, it ends in a settlement). */
function splitUp(s,id,why){
 const p=partnerOf(s,id);if(!p)return null;
 const e=entry(s,id);if(e){e.tie='acquainted';e.bond=0;}
 const settled=settlement(s,p);
 Star.dropPartner(s,id);
 if(why)news(s,{kind:'dumped',who:p.name,was:p.stage,why,text:why==='jilted'?`You didn't show up to your own wedding. ${p.name} has called it off.`:why==='stood-up'?`${p.name} is done waiting for you. It's over.`:`${p.name} has had enough. It's over.`});
 return settled;
}
/** Divorce, or child support: they take you to court and settle for a share of your cash (life.js → lawsuit). */
function settlement(s,p){
 const kids=kidsWith(s,p.id);
 if(p.stage!=='married'&&!kids.length)return 0;
 const tier=Star.artistTier(s),share=LAWSUIT_SHARE[0]+(LAWSUIT_SHARE[1]-LAWSUIT_SHARE[0])*I.rng(s);
 const claim=Math.max(LAWSUIT_FLOOR[tier],round50(Math.max(0,s.player.money)*share));
 s.player.money-=claim;
 const names=kids.map(k=>k.name).join(' and ');
 if(p.stage==='married')logPath(s,'love.divorce',{who:p.name});
 const why=p.stage==='married'?`the end of your marriage${kids.length?` and the upkeep of ${names}`:''}`:`the upkeep of ${names}`;
 news(s,{kind:'lawsuit',who:p.name,amount:claim,text:`${p.name} brought ${why} before the Small Council. You settled for ${I.money(claim)}.`});
 return claim;
}
/** Someone wants paying to keep your secret: you have until Next Week. */
function blackmailFor(s,about,by,aboutId=null){
 const l=love(s),amount=hushMoney(s.player.money,Star.artistTier(s),I.rng(s));
 const b={key:l.nextKey++,by:by||pickOf(BLACKMAILERS,I.rng(s)),about,aboutId,amount,due:s.week+1};
 l.blackmail.push(b);
 news(s,{kind:'blackmail',text:`${b.by} knows about you and ${about}. They want ${I.money(amount)} to keep quiet.`});
 return b;
}
/** It all comes out: everyone's talking (Patronage up, Gracefulness down), and everyone you're with who didn't know confronts you. Returns {lost,got}: the Gracefulness XP it cost and the Patronage XP it gave. */
function exposed(s,about,aboutId=null){
 const l=love(s);aboutId=aboutId||l.flings.find(f=>f.name===about)?.id||Star.STAR.celebrities.find(c=>c.name===about)?.id||null;
 const hurt=partners(s).filter(p=>p.id!==aboutId&&!knowsAbout(s,p.id,aboutId));
 const b=Drama.buzz(s,EXPOSED_GAIN,[{stat:'starQuality',amount:EXPOSED_COST}]),lost=b.lost[0]?.amount||0,got=b.got[0]?.amount||0;
 const me=s.player.name||'You',headline=pickOf(LOVE.headlines.cheating,I.rng(s)).replace('{me}',me).replace('{who}',hurt[0]?.name||partnerOf(s)?.name||about);
 const fling=l.flings.some(f=>aboutId?f.id===aboutId:f.name===about);
 l.flings=l.flings.filter(f=>aboutId?f.id!==aboutId:f.name!==about);
 news(s,{kind:'scandal',headline,lost,got,text:`${headline}. ${fling?'Your secret fling':'What you have'} with ${about} is the talk of every tavern (${[got?`+${got} Patronage XP`:'',lost?`−${lost} Gracefulness XP`:''].filter(Boolean).join(', ')||'it blows over'}).`});
 for(const p of hurt)foundOut(s,p,aboutId,about);
 return {lost,got};
}
/** A scene with someone you're with, waiting for your answer until Next Week. */
function dramaFor(s,kind,p,about=null,topic=null,aboutId=null){
 const l=love(s);
 l.drama=l.drama.filter(e=>!(e.id===p.id&&e.kind===kind));
 const e={key:l.nextKey++,kind,id:p.id,name:p.name,until:s.week+1,about,aboutId,topic,gift:GIFT_COST[Star.gradeIndex(gradeOf(s,p.id))]};
 l.drama.push(e);return e;
}
/** Which scene comes up for a partner with this heart: fights more as it gets low; meeting the family once. */
export function pickDrama(heart,metFamily,roll){const fight=heart<40?.55:.3;if(roll<fight)return 'fight';if(!metFamily&&roll<fight+.3)return 'family';return 'rumour';}

// ---- the social actions (engine.js socialAction) ----
const NEEDS_TEXT={engage:'dating',wed:'engaged',unfriend:'friends',intro:'friends yet',gift:'friends yet',baby:'together',fling:'friends yet',unfling:'seeing each other'};
const flingWith=(s,id)=>love(s).flings.find(f=>f.id===id)||null;
const cooldownKey=(act,id)=>act.perPerson?`love:${act.id}:${id}`:`love:${act.id}`;
const waitOf=(s,key)=>Math.max(0,(s.star.cooldowns[key]||0)-s.week);
const costOf=(kind,grade)=>kind==='engage'?RING_COST[Star.gradeIndex(grade)]:kind==='gift'?GIFT_COST[Star.gradeIndex(grade)]:0;
/** Fantasy World: the Realms' heroes (Jon Snow, Aragorn, Hermione...) are never romance options. Only the made-up
 * locals (Wren at the Prancing Pony, Hal on the Street of Steel...) can be dated, courted in secret or gossiped about
 * as your lover. Outside the Realms anyone can. */
export const canRomance=c=>!!c&&(!c.vice||c.crowd==='locals');
const HEART_SWORN=c=>`${c.name} is sworn to the road ahead, not to romance. Keep them as a friend.`;
/** Why you can't do something with someone right now, or ''. */
function blocked(s,kind,id){
 const act=SOCIAL.get(kind),c=Star.celebrity(id),tie=tieOf(s,id),l=love(s);
 if(!act||!c)return 'That action does not exist.';
 if(kind==='unfling'){if(!flingWith(s,id))return `You and ${c.name} aren't seeing each other.`;return '';}
 if(kind==='fling'&&!canRomance(c))return HEART_SWORN(c);
 if(act.needs.length&&!act.needs.includes(tie))return tie?`You're already ${tie==='friends'?'friends with':tie==='married'?'married to':tie==='engaged'?'engaged to':'dating'} ${c.name}.`:`You and ${c.name} aren't ${NEEDS_TEXT[kind]||'like that'}.`;
 if(kind==='unfriend'&&Star.isPartner(s,id))return `${c.name} is your partner. Break up instead.`;
 // A fling is a secret from someone: single, you'd just ask them out.
 if(kind==='fling'&&!Star.partnersOf(s).length)return `You're single. Just ask ${c.name} out.`;
 if(kind==='fling'&&flingWith(s,id))return `You're already seeing ${c.name} in secret.`;
 if(kind==='baby'&&l.due.some(b=>b.id===id))return `You're already expecting a baby with ${c.name}.`;
 if(kind==='wed'&&s.star.offers.some(o=>o.id==='wedding'&&o.who?.id===id))return `Your wedding with ${c.name} is already set.`;
 return '';
}
/** The love-life actions you could do with someone, each with what it costs and why it's off (`locked`). */
export function loveOptions(s,id){
 ensureLove(s);const c=Star.celebrity(id);if(!c)return [];
 const tie=tieOf(s,id);
 return LOVE.social.filter(x=>x.id==='unfling'?!!flingWith(s,id):x.id==='fling'?x.needs.includes(tie)&&!flingWith(s,id):x.needs.includes(tie)).map(x=>{
  const wait=waitOf(s,cooldownKey(x,id)),cost=costOf(x.id,c.grade),why=blocked(s,x.id,id);
  return {id:x.id,icon:x.icon,name:x.name,energy:LOVE_ENERGY[x.id],xp:Math.round(x.xp*Star.gradeXp(c.grade)),cost,wait,locked:why};
 });
}
/** Does a love-life action with someone in your circle (they don't need to be in the room: you call them). */
export function loveAction(s,kind,id){
 I.active(s);ensureLove(s);
 const act=SOCIAL.get(kind)||I.fail('That action does not exist.'),c=Star.celebrity(id)||I.fail('Nobody by that name.');
 const why=blocked(s,kind,id);if(why)I.fail(why);
 const key=cooldownKey(act,id),wait=waitOf(s,key);
 if(wait)I.fail(`You can do that again ${wait===1?'next week':`in ${wait} weeks`}.`);
 const cost=costOf(kind,c.grade),l=love(s),p=partnerOf(s,id),tierBefore=Star.artistTier(s);
 if(s.player.money<cost)I.fail(`You need ${I.money(cost)}.`);
 I.spendEnergy(s,LOVE_ENERGY[kind],'do that');
 s.star.cooldowns[key]=s.week+Star.restWeeks(act.restHours);
 const r={kind:'love',social:kind,who:c.name,whoId:c.id,energy:LOVE_ENERGY[kind],xp:0,levelUps:{},cost:0};
 // A partner who isn't ready says no to a ring: too soon, or not feeling it.
 if(kind==='engage'&&(s.week-(p.since??s.week)<PROPOSE_AFTER||p.heart<PROPOSE_HEART)){nudgeHeart(s,id,-5);r.rejected='too-soon';r.text=`${c.name} says it's too soon. They want to be sure first.`;return r;}
 s.player.money-=cost;r.cost=cost;
 r.xp=Math.round(act.xp*Star.gradeXp(c.grade));r.levelUps=Star.starInternals.addXp(s,{celebrity:r.xp});
 const e=entry(s,id);
 if(kind==='intro'){r.offer=introCall(s,c);r.text=`${c.name} says they know just the person. Expect a letter.`;}
 if(kind==='gift'){if(p)nudgeHeart(s,id,GIFT_HEART);else Star.starInternals.meet(s,c,1);r.text=`You bring ${c.name} a gift from the Bree market. They love it.`;}
 if(kind==='unfriend'){if(e){e.tie='acquainted';e.bond=0;}r.text=`You and ${c.name} drift apart.`;}
 if(kind==='engage'){l.stage[id]='engaged';nudgeHeart(s,id,ENGAGE_HEART);r.text=`You get down on one knee. ${c.name} says yes! 💍`;goPublic(s,id,'got engaged to');}
 if(kind==='wed'){r.offer=bookWedding(s,c);r.text=`The wedding is booked at ${Star.place('events')?.name||'the Tourney Grounds'}. Show up before the end of next week.`;}
 if(kind==='baby'){l.due.push({id,name:c.name,due:s.week+DUE_WEEKS});r.text=`You and ${c.name} are starting a family. The baby is due in ${DUE_WEEKS} weeks.`;}
 if(kind==='fling'){l.flings.push({id,name:c.name,since:s.week});seenWith(s,id);r.text=`You and ${c.name} start seeing each other in secret.`;}
 if(kind==='unfling'){l.flings=l.flings.filter(f=>f.id!==id);r.text=`You end things with ${c.name}.`;if(I.rng(s)<SPURNED_BLACKMAIL){blackmailFor(s,c.name,c.name,id);r.text+=` They don't take it well: they want paying to keep quiet.`;}}
 if(!r.offer){const o=Star.rollOpportunity(act.opportunities,I.rng(s),Star.luckOf(s),Star.leanOf(s));if(o)r.offer=Star.starInternals.offerNow(s,Star.starInternals.makeOffer(s,o,Math.min(Star.gradeIndex(c.grade),tierBefore+1),`social:${kind}`,{face:c}));}
 r.offer=r.offer?Star.offerInfo(s,r.offer):null;
 return r;
}
/** Puts the wedding on the calendar at the events hall, paid for when you show up. You asked for it, so it's booked. */
function bookWedding(s,c){
 const o=Star.opportunity('wedding');
 return Star.starInternals.offerNow(s,Star.starInternals.makeOffer(s,o,Star.gradeIndex(c.grade),'social:wed',{extra:{who:asPerson(c),booked:true}}));
}
/** A friend puts you in touch with someone up to two grades above you, sharing one of their circles if anyone does. */
function introCall(s,friend){
 const tier=Star.artistTier(s),mine=LOVE.groups[friend.id]||[];
 const above=Star.worldCelebs().filter(c=>c.id!==friend.id&&Star.gradeIndex(c.grade)>tier&&Star.gradeIndex(c.grade)<=tier+2&&!entry(s,c.id));
 const theirs=above.filter(c=>(LOVE.groups[c.id]||[]).some(g=>mine.includes(g)));
 const pool=theirs.length?theirs:above;
 if(!pool.length)I.fail(`${friend.name} says you already know everyone they do.`);
 const who2=pool[Math.floor(I.rng(s)*pool.length)];
 return Star.starInternals.offerNow(s,Star.starInternals.makeOffer(s,Star.opportunity(isVice(Star.cityOf(s).id)?'vc-intro':'intro-call'),Math.min(4,Star.gradeIndex(friend.grade)),'social:intro',{extra:{who:asPerson(friend),who2:asPerson(who2)}}));
}
/** Seen with someone else while you're with someone: each of them may get jealous. */
export function seenWith(s,id){
 const l=love(s),c=Star.celebrity(id);if(!c)return null;
 let made=null;
 for(const p of partners(s).filter(p=>p.id!==id)){
  if(l.drama.some(e=>e.id===p.id)||I.rng(s)>=JEALOUS_CHANCE)continue;
  made=dramaFor(s,'jealous',p,c.name,null,id);
 }
 return made;
}
/** You broke up with your partner (classic-star social 'breakup'): a spouse or your kids' other parent settles in court. */
export function brokeUp(s,id,stage){
 const l=love(s),c=Star.celebrity(id),kids=kidsWith(s,id),was=stage||l.stage[id]||'dating';
 const claim=settlement(s,{id,name:c?.name||'Your ex',stage:was});
 if(!Star.dropPartner(s,id))forgetPartner(s,id);
 return {claim,kids:kids.length};
}

// ---- answering what's waiting on you ----
/** Answers a drama scene with one of its choices. Returns their reply. */
export function answerDrama(s,key,pick){
 I.active(s);const l=love(s);
 const e=l.drama.find(x=>x.key===key)||I.fail("That's in the past now.");
 const c=scene(e.kind).choices.find(x=>x.id===pick)||I.fail('That answer does not exist.');
 const spent=c.gift?e.gift:0;
 if(s.player.money<spent)I.fail(`You need ${I.money(spent)}.`);
 l.drama=l.drama.filter(x=>x!==e);
 if(!Star.isPartner(s,e.id))return {lines:[],heart:0,ended:true,spent:0};
 s.player.money-=spent;
 const won=c.hasOdds&&I.rng(s)<c.odds,heart=won?c.winBond:c.bond,lines=(won?c.winReply:c.reply).map(t=>fill(t,e));
 nudgeHeart(s,e.id,heart);
 // Talk them out of it, and as far as they're concerned it never happened.
 if(e.kind==='caught'&&won&&e.aboutId)unlearn(s,e.id,e.aboutId);
 const levelUps=c.fame>0?Star.starInternals.addXp(s,{fame:c.fame}):{};
 // Argue it out and they come back with a make-up date before long.
 if(c.makeup)l.nextPlanOf[e.id]=s.week+1;
 const ended=c.ends||heartOf(s,e.id)<=0;
 if(ended)splitUp(s,e.id,c.ends?null:'drama');
 return {who:e.name,lines,heart,ended,spent,fame:c.fame,levelUps,won};
}
/** Pays a blackmail demand to keep it buried, or refuses and it comes out now. */
export function answerBlackmail(s,key,pay){
 I.active(s);const l=love(s);
 const b=l.blackmail.find(x=>x.key===key)||I.fail("That's been dealt with.");
 if(pay&&s.player.money<b.amount)I.fail(`You need ${I.money(b.amount)}.`);
 l.blackmail=l.blackmail.filter(x=>x!==b);
 if(pay){s.player.money-=b.amount;news(s,{kind:'paid',text:`You paid ${b.by.toLowerCase().startsWith('a ')?b.by.replace(/^A /,'the '):b.by} ${I.money(b.amount)}. It stays buried.`});return {paid:b.amount};}
 news(s,{kind:'leaked',text:`You told ${b.by} to do their worst. They did.`});
 const x=exposed(s,b.about,b.aboutId);return {paid:0,lost:x.lost,got:x.got};
}
/** Everything waiting on an answer: drama scenes, blackmail and clique invitations. */
export function waiting(s){
 const l=love(s);
 return {drama:l.drama.map(e=>{const d=scene(e.kind);return {...e,head:d.head,title:fill(d.title,e),lines:d.lines.map(t=>fill(t,e)),choices:d.choices.map(c=>({id:c.id,label:c.label,cost:c.gift?e.gift:0}))};}),
  blackmail:l.blackmail.map(b=>({...b})),invites:CLIQUE_LIST.filter(q=>standing(s,q.id).invited!=null&&standing(s,q.id).joined==null).map(q=>cliqueInfo(s,q))};
}
export const waitingCount=s=>{const w=waiting(s);return w.drama.length+w.blackmail.length+w.invites.length;};
/** Your love life at a glance, for the Love screen. */
export function loveStatus(s){
 const l=love(s),due=l.due.map(b=>({...b,weeks:Math.max(0,b.due-s.week)}));
 return {partner:partnerOf(s),partners:partners(s),kids:l.kids.map(k=>({...k})),expecting:due[0]||null,due,fling:l.flings[0]?{...l.flings[0]}:null,flings:l.flings.map(f=>({...f})),news:l.news.slice(0,12)};
}

// ---- cliques (cliques.js) ----
const standing=(s,id)=>love(s).cliques[id]||{};
const setStanding=(s,id,st)=>{const l=love(s);if(st)l.cliques[id]=st;else delete l.cliques[id];};
export const isMember=(s,id)=>standing(s,id).joined!=null;
export const memberships=s=>CLIQUE_LIST.filter(q=>isMember(s,q.id));
const isFriend=(s,id)=>Star.isPartner(s,id)||entry(s,id)?.tie==='friends';
/** How close you are to being asked in: friends with half of them, and you know the leader. */
export function progressIn(s,q){
 return {friends:q.members.filter(m=>isFriend(s,m.id)).length,need:Math.ceil(q.members.length/2),leader:!!entry(s,q.leader.id)};
}
/** Why you can't be in a clique right now, or ''. */
export function blockedFrom(s,q){
 if(isMember(s,q.id))return 'member';
 if(isMember(s,q.rival))return 'rival';
 if(memberships(s).length>=MAX_CLIQUES)return 'full';
 const st=standing(s,q.id);if((st.declined||0)>s.week||(st.left||0)>s.week)return 'cooling';
 return '';
}
const invitable=(s,q)=>{if(blockedFrom(s,q)||standing(s,q.id).invited!=null)return false;const p=progressIn(s,q);return p.leader&&p.friends>=p.need;};
export function cliqueInfo(s,q){
 const st=standing(s,q.id),p=progressIn(s,q),rival=clique(q.rival);
 return {...q,rivalName:rival?.name||'',member:st.joined!=null,invited:st.invited!=null&&st.joined==null,misses:st.misses||0,nextGather:st.nextGather??null,progress:p,blocked:blockedFrom(s,q),
  members:q.members.map(m=>({...m,tie:tieOf(s,m.id)||(entry(s,m.id)?'acquainted':''),leader:m.id===q.leader.id}))};
}
export const cliques=s=>{ensureLove(s);return CLIQUE_LIST.map(q=>cliqueInfo(s,q));};
/** The clique you're in whose rival `id` belongs to, or null. */
export function rivalOf(s,id){
 for(const q of memberships(s)){const r=clique(q.rival);if(r&&r.members.some(m=>m.id===id))return {mine:q,theirs:r};}
 return null;
}
/** Talking to someone from your clique's rival: a third of the time, they won't give you the time of day. */
export function snubbedBy(s,id){const r=rivalOf(s,id);return r&&I.rng(s)<RIVAL_SNUB?r.mine.name:null;}
const coolAll=(s,q)=>{for(const m of q.members){const e=entry(s,m.id);if(e)e.bond=Math.max(0,(e.bond||0)-1);}};
/** Answers a clique invite ('join' or 'decline'), or leaves a clique you're in ('leave'). */
export function cliqueAction(s,id,what){
 I.active(s);ensureLove(s);
 const q=clique(id)||I.fail("That clique doesn't exist."),st=standing(s,id);
 if(what==='leave'){
  if(st.joined==null)I.fail(`You're not in ${q.name}.`);
  coolAll(s,q);setStanding(s,id,{left:s.week+COOL_WEEKS});
  s.star.offers=s.star.offers.filter(o=>o.clique!==id);
  return {left:q.name};
 }
 if(st.invited==null)I.fail(`${q.name} hasn't asked you in.`);
 if(what==='decline'){setStanding(s,id,{declined:s.week+COOL_WEEKS});return {declined:q.name};}
 if(what!=='join')I.fail('That answer does not exist.');
 const why=blockedFrom(s,q);
 if(why==='rival')I.fail(`You're in ${clique(q.rival).name}. They'd never forgive you.`);
 if(why==='full')I.fail(`You can only keep up with ${MAX_CLIQUES} cliques. Leave one first.`);
 // You're introduced to everyone, and the rival clique's members cool on you.
 for(const m of q.members){const e=Star.starInternals.meet(s,m,0);e.introduced=true;}
 const rival=clique(q.rival);
 if(rival)coolAll(s,{members:rival.members.filter(m=>!q.members.some(x=>x.id===m.id))});
 setStanding(s,id,{joined:s.week,invited:st.invited,misses:0,nextGather:s.week+1});
 return {joined:q.name};
}
/** You came to a gathering: everyone there gets to know you better, and the misses reset. */
function gathered(s,id){
 const q=clique(id);if(!q||!isMember(s,id))return;
 for(const m of q.members)Star.starInternals.meet(s,m,1);
 standing(s,id).misses=0;
}
/** You missed a gathering: miss two in a row and you're out. */
function missed(s,id){
 const q=clique(id),st=standing(s,id);if(!q||st.joined==null)return;
 st.misses=(st.misses||0)+1;
 if(st.misses<MISSES_TO_KICK)return;
 coolAll(s,q);setStanding(s,id,{left:s.week+COOL_WEEKS});
 news(s,{kind:'kicked',clique:id,text:`${q.leader.name} has had enough of you not showing up. You're out of ${q.name}.`});
}

// ---- house parties (party.js) ----
export const isParty=id=>PARTY_MOVES.includes(id);
const BY_STEP=[.28,.5,.78,.9];
const HOME_PULL={home:.02,penthouse:.05,mansion:.08,beach:.1,island:.12};
/** Stranger (0), acquainted (1), friends (2) or close friends (3): six good moments with a friend make them close. */
const stepOf=(s,id)=>{const e=entry(s,id);if(!e)return 0;if(e.tie==='friends'||e.tie==='dating'||Star.isPartner(s,id))return (e.bond||0)>=Star.FRIENDS_AT*2?3:2;return 1;};
export function guestFacts(s,id){
 const c=Star.celebrity(id),mine=CLIQUE_LIST.filter(q=>q.members.some(m=>m.id===id));
 return {step:stepOf(s,id),gap:Star.gradeIndex(c.grade)-Star.artistTier(s),tie:tieOf(s,id),heart:Star.isPartner(s,id)?heartOf(s,id):null,
  clique:mine.some(q=>isMember(s,q.id))?'mate':mine.some(q=>isMember(s,q.rival))?'rival':null};
}
/** The chance a guest says yes, and the main reason they'd say no. */
export function guestChance(g,celebrity,home){
 if(g.tie==='feud')return {chance:.02,why:'feud'};
 // Far above you and never introduced: their team says no for them.
 if(g.step===0&&g.gap>=2)return {chance:.03,why:'team'};
 let chance=['dating','engaged','married'].includes(g.tie)?.96:BY_STEP[Math.max(0,Math.min(3,g.step))],why=g.step===0?'stranger':'busy';
 // A grade or two below you is flattered to be asked; above you, it takes more.
 if(g.gap<0)chance+=Math.min(2,-g.gap)*.1;else chance-=g.gap*(g.step>=2?.06:.14);
 if(g.gap>0&&g.step<2)why='above';
 chance+=Math.max(0,celebrity-1)*.025+(HOME_PULL[home]||0);
 if(g.clique==='mate')chance+=.12;
 if(g.clique==='rival'){chance-=.3;why='rival';}
 if(g.heart!=null&&g.heart<25){chance-=.2;why='distant';}
 return {chance:Math.max(.03,Math.min(.97,chance)),why};
}
export const oddsLabel=c=>c>=.99?'Already with you':c>=.85?'Sure thing':c>=.6?'Likely':c>=.35?'Maybe':c>=.12?'Long shot':'No chance';
export function standingLabel(g){return g.tie==='feud'?'Feuding':g.tie==='dating'?'Dating':g.tie==='engaged'?'Engaged':g.tie==='married'?'Married':['Stranger','Acquainted','Friends','Close friends'][g.step];}
const YES=["I'm there! Shall I bring a cask? 🍺",'Say no more. I’ll ride over 🐎',"Wouldn't miss it! 💃",'Clearing my whole evening for this.',"Ooh, {name}'s feast? Count me in.",'Be there by sundown. Save me a cup 🍷'];
const NO={feud:["After everything? I don't think so.",'Funny. No.'],team:['My steward keeps my days. Sorry 🙏',"Their steward sends word: they're not receiving guests."],
 stranger:['Do I… know you? 😅',"Sorry, I don't go to strangers' feasts."],above:["Sweet of you, but my evening is spoken for.","Can't make it. Maybe next time? 🙏"],
 rival:["Not with the company you keep. You know what you did 😒",'And be seen with your crew? Pass.'],distant:["Honestly? You've been kind of distant lately.",'Now you remember me? I\'ll pass.'],
 busy:["Ugh, I'm at the forge all night 😩",'Already have plans, sorry! Next one for sure.',"I ride out at dusk. Have fun for me!",'Too worn out tonight. Another time? 💤']};
/** Everyone you could invite: the people you know first, best bets first (the guest list sheet). */
export function guestList(s,query=''){
 ensureLove(s);
 const celebrity=Star.level(s,'celebrity'),home=Star.homeOf(s).id,q=query.trim().toLowerCase();
 const rate=c=>{const f=guestFacts(s,c.id),{chance}=guestChance(f,celebrity,home);return {id:c.id,name:c.name,grade:c.grade,standing:standingLabel(f),clique:f.clique,chance,odds:oddsLabel(chance)};};
 const ids=q.length>=2?Star.worldCelebs().filter(c=>c.name.toLowerCase().includes(q)).slice(0,30).map(c=>c.id):Object.keys(s.star.circle);
 return ids.map(id=>Star.celebrity(id)).filter(Boolean).map(rate).sort((a,b)=>q?a.name.localeCompare(b.name):(b.chance-a.chance)||a.name.localeCompare(b.name));
}
/** Everyone on a guest list answers. */
export function rsvps(s,ids){
 const celebrity=Star.level(s,'celebrity'),home=Star.homeOf(s).id,host=s.player.name||'your';
 return [...new Set(ids)].map(id=>Star.celebrity(id)).filter(Boolean).slice(0,MAX_GUESTS).map(c=>{
  const {chance,why}=guestChance(guestFacts(s,c.id),celebrity,home),r=I.rng(s),yes=r<chance;
  const line=pickOf(yes?YES:NO[why]||NO.busy,I.rng(s)).replace('{name}',host);
  return {id:c.id,name:c.name,grade:c.grade,yes,line};
 });
}
/** Throws a party at home with a guest list: whoever says yes comes over (XP for each, double for anyone above you,
 * and it counts as a good moment with them). */
export function throwParty(s,moveId,guests=[]){
 if(!isParty(moveId))I.fail('That is not a party.');
 const r=Star.doMove(s,moveId,'home');
 if(!guests.length)return r;
 const party=rsvps(s,guests);
 const bonus=party.filter(g=>g.yes).reduce((t,g)=>t+GUEST_XP*(Star.gradeIndex(g.grade)>Star.artistTier(s)?2:1),0);
 for(const g of party.filter(x=>x.yes))Star.starInternals.meet(s,Star.celebrity(g.id),1);
 if(bonus){
  const ups=Star.starInternals.addXp(s,{celebrity:bonus});
  r.gains={...(r.gains||{[r.stat]:r.xp})};r.gains.celebrity=(r.gains.celebrity||0)+bonus;r.levelUps={...r.levelUps,...ups};
 }
 return {...r,party,partyXp:bonus};
}

// ---- showing up (classic-star showUp) ----
/** What showing up means for your love life: a clique night, your wedding, a date your partner planned. */
export function shownUp(s,offer){
 if(!s.star.love)return;
 if(offer.clique)gathered(s,offer.clique);
 if(offer.id==='wedding'&&offer.who&&Star.isPartner(s,offer.who.id)){love(s).stage[offer.who.id]='married';nudgeHeart(s,offer.who.id,WED_HEART);news(s,{kind:'wedding',text:`You married ${offer.who.name}! 💒`});goPublic(s,offer.who.id,'married');}
 if(ROMANCE_PLANS.includes(offer.id)&&offer.who&&Star.isPartner(s,offer.who.id))nudgeHeart(s,offer.who.id,DATE_HEART);
}

// ---- Next Week (settleLife, settleDrama, settleCircle, cliques settle) ----
/** Runs before the star system's week: calls it makes go out with this week's calls. */
export function loveWeek(s,result){
 ensureLove(s);const l=love(s),week=s.week,start=l.news.length?l.news[0]:null;
 // Calls you said yes to and never showed up for: a clique night counts as missed, an empty altar ends it, a date
 // you stood them up on stings. A call you never answered just runs out: nothing is owed on what you didn't accept.
 for(const o of s.star.offers.filter(o=>o.expires<=week&&o.booked)){
  if(o.clique)missed(s,o.clique);
  else if(o.id==='wedding'&&o.who&&Star.isPartner(s,o.who.id))splitUp(s,o.who.id,'jilted');
  else if(ROMANCE_PLANS.includes(o.id)&&o.who&&Star.isPartner(s,o.who.id))nudgeHeart(s,o.who.id,-UNANSWERED_HEART);
 }
 // Babies that are due arrive (each with a hospital bill), and it's news.
 for(const e of l.due.filter(b=>b.due<=week)){
  const name=babyName(I.rng(s)),bill=BIRTH_BILL[Star.artistTier(s)];
  Star.starInternals.addXp(s,{celebrity:150,fame:100});
  l.due=l.due.filter(b=>b!==e);l.kids.push({name,withId:e.id,withName:e.name,born:week});
  s.player.money-=bill;
  if(Star.isPartner(s,e.id))nudgeHeart(s,e.id,BIRTH_HEART);
  news(s,{kind:'birth',text:`You and ${e.name} welcomed ${name}! 👶 The midwife’s fee was ${I.money(bill)}.`});
  goPublic(s,e.id,'had a baby with');
 }
 // A fling only lasts while you're with someone; each week there's a chance you're caught, or someone wants paying.
 if(!Star.partnersOf(s).length)l.flings=[];
 for(const f of l.flings.slice()){
  if(!l.flings.includes(f))continue;
  if(I.rng(s)<FLING_CAUGHT)exposed(s,f.name,f.id);
  else if(!l.blackmail.length&&I.rng(s)<BLACKMAIL_CHANCE)blackmailFor(s,f.name,null,f.id);
 }
 // Seeing more than one person: each of them may find out about one of the others this week.
 for(const p of partners(s)){
  const other=Star.partnersOf(s).find(o=>o!==p.id&&!knowsAbout(s,p.id,o)&&I.rng(s)<FOUND_OUT);
  if(!other)continue;
  foundOut(s,p,other);
  news(s,{kind:'found-out',who:p.name,about:nameOf(s,other),text:`${p.name} found out you're seeing ${nameOf(s,other)} too.`});
 }
 // Nobody paid: it's everywhere.
 for(const b of l.blackmail.filter(b=>b.due<=week)){l.blackmail=l.blackmail.filter(x=>x!==b);news(s,{kind:'leaked',text:`Nobody paid ${b.by.replace(/^A /,'the ')}. The story about you and ${b.about} is out.`});exposed(s,b.about,b.aboutId);}
 // Scenes you left unanswered count against you.
 for(const e of l.drama.filter(e=>e.until<=week)){
  l.drama=l.drama.filter(x=>x!==e);
  if(!Star.isPartner(s,e.id))continue;
  nudgeHeart(s,e.id,scene(e.kind).ignored);
  news(s,{kind:'ignored',text:`${e.name}: “${LOVE.dramaIgnored.join(' ')}”`});
  if(heartOf(s,e.id)<=0)splitUp(s,e.id,'drama');
 }
 // Being together takes keeping up: each heart cools a little each week, more for someone who knows they're sharing you.
 for(const p of partners(s)){
  nudgeHeart(s,p.id,-((HEART_DRAIN[p.stage]||0)+KNOWN_DRAIN*knownBy(s,p.id).length));
  if(heartOf(s,p.id)<=0)splitUp(s,p.id,'neglect');
 }
 for(const q of partners(s)){
  const busy=l.drama.some(e=>e.id===q.id),together=week-q.since,anniversary=Math.floor(together/ANNIVERSARY_WEEKS);
  if(anniversary>=1&&(l.anniversary[q.id]||0)<anniversary&&!busy){l.anniversary[q.id]=anniversary;dramaFor(s,'anniversary',q);}
  else if(!busy&&week>=(l.nextDramaOf[q.id]??l.nextDrama)){
   l.nextDramaOf[q.id]=week+DRAMA_EVERY;
   const r=I.rng(s);
   if(r<DRAMA_CHANCE){
    const rr=r/DRAMA_CHANCE,kind=pickDrama(q.heart,l.families.includes(q.id),rr);
    let about=null,topic=null;
    if(kind==='fight')topic=pickOf(TOPICS,I.rng(s));
    if(kind==='rumour'){const others=Star.worldCelebs().filter(c=>c.id!==q.id&&canRomance(c));about=others[Math.floor(I.rng(s)*others.length)].name;}
    if(kind==='family')l.families.push(q.id);
    dramaFor(s,kind,q,about,topic);
   }
  }
  // Every few weeks each of them makes plans with you.
  const c=Star.celebrity(q.id);
  if(c&&week>=(l.nextPlanOf[q.id]??l.nextPlan)&&!s.star.offers.concat(s.star.pending).some(o=>o.from===`plan:${q.id}`)){
   l.nextPlanOf[q.id]=week+PLAN_EVERY;
   const id=pickOf(ROMANCE_PLANS,I.rng(s));
   Star.starInternals.callLater(s,Star.starInternals.makeOffer(s,Star.opportunity(id),Star.gradeIndex(c.grade),`plan:${q.id}`,{extra:{who:asPerson(c)}}));
  }
 }
 // Cliques: leaders of cliques you've earned a place in ask you in, and the ones you're in get together.
 for(const cq of CLIQUE_LIST){
  if(!invitable(s,cq))continue;
  setStanding(s,cq.id,{...standing(s,cq.id),invited:week});
  news(s,{kind:'clique-invite',clique:cq.id,text:`${cq.leader.name} wants you in ${cq.name}. ${cq.blurb}`});
 }
 for(const cq of memberships(s)){
  const st=standing(s,cq.id),leader=Star.celebrity(cq.leader.id);
  if(st.nextGather==null||st.nextGather>week||!leader)continue;
  if(s.star.offers.concat(s.star.pending).some(o=>o.clique===cq.id)){st.nextGather=week+1;continue;}
  const id=cq.venue==='club'?'clique-club':cq.venue==='studio'?'clique-studio':'clique-yacht';
  Star.starInternals.callLater(s,Star.starInternals.makeOffer(s,Star.opportunity(id),Star.gradeIndex(cq.grade),`clique:${cq.id}`,{extra:{who:asPerson(leader),clique:cq.id,cliqueName:cq.name}}));
  st.nextGather=week+GATHER_WEEKS;
 }
 const fresh=[];for(const n of l.news){if(n===start)break;fresh.push(n);}
 result.love={news:fresh.reverse().map(n=>n.text),waiting:waitingCount(s)};
 return result.love;
}
