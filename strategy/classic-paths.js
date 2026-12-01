// Career Paths: seventeen career stories a Classic player can live (docs/career-paths.md). Each path has chapters and
// goals that tick by themselves from what the save remembers; scars are the bad moves, optional, ticked when they happen.
// Data: strategy/classic-data/career-paths.js. Screen: src/classic/CareerPaths.tsx. Nothing here rolls dice.
import {PATHS,ORIGINS,AGES} from './classic-data/career-paths.js';
import {pathCount,pathItems,featureLive,logPath} from './classic-path-log.js';
import {netWorth} from './classic-forbes.js';
import {score as pitchforkScore} from './classic-pitchfork.js';
import {homeKind,ensureStar,artistTier,level as statLevel} from './classic-star.js';
import {memberships} from './classic-love.js';
import {cityText,DEFAULT_CITY} from './classic-cities.js';

export {PATHS,ORIGINS,AGES};
export const pathById=id=>PATHS.find(p=>p.id===id)||null;
export const originById=id=>ORIGINS.find(o=>o.id===id)||null;

const SONG='Studio Recording',ALBUM='Album',VIDEO='Video Shoots',TOUR='Promotional Tours';
const CERT_RANK={Gold:1,Platinum:2,Diamond:3};
/** Raw XP, added straight to the stat (rewards here are fixed amounts, not scaled by tier). */
function addXp(s,stat,n){s.star.xp[stat]=(s.star.xp[stat]||0)+n;}

/** The read-only helpers goal checks use. Built once per check pass. */
export function helpers(s){
 ensureStar(s);
 const released=(s.packages?.released||[]).filter(p=>p.isPlayerPackage!==false);
 const songs=released.filter(p=>p.type===SONG),albums=released.filter(p=>p.type===ALBUM&&!p.deluxeOf);
 const done=k=>s.star.done?.[k]||0;
 const tiered=(prefix,id,min)=>{let n=0;for(let t=min;t<5;t++)n+=done(`${prefix}${id}:${t}`);return n;};
 const love=s.star.love||{},stage=love.stage||{};
 const props=s.player?.properties||[];
 const label=s.recordLabel||{},history=label.history||[];
 const signedDeals=[...(label.contract?[label.contract]:[]),...history.filter(h=>h.outcome!=='declined')];
 const awards=s.player?.awards||[];
 const q={
  s,released,songs,albums,
  singles:songs.filter(p=>p.isSingle),
  videos:released.filter(p=>p.type===VIDEO),
  tours:released.filter(p=>p.type===TOUR),
  week:s.week,years:Math.floor((s.week||0)/52),money:s.player?.money||0,
  // Money the backstory handed you (a famous parent's $250,000), so saving goals count only what you earned.
  headStart:ORIGINS.find(o=>o.id===s.paths?.origin)?.money||0,
  // Charts: peakPosition is 500 until a release charts.
  peak:p=>p?.peakPosition??500,
  charted:(p,limit=100)=>(p?.peakPosition??500)<=limit,
  certified:(p,level='Gold')=>(CERT_RANK[p?.sales?.certification?.level]||0)>=CERT_RANK[level],
  certCount:(level,type)=>released.filter(p=>(!type||p.type===type)&&(CERT_RANK[p?.sales?.certification?.level]||0)>=CERT_RANK[level]).length,
  metascore:p=>p?.criticScore||0,
  pitchfork:p=>{try{return pitchforkScore(p)||0;}catch{return 0;}},
  collabs:p=>(p?.collaborators||[]).length,
  genres:list=>new Set(list.map(p=>p.genre).filter(Boolean)),
  // What you've done: place moves, offers you showed up for, career actions, offers you turned down.
  done,
  move:id=>done(`loc:${id}`),
  offer:(id,min=0)=>tiered('',id,min),
  action:(id,min=0)=>tiered('do:',id,min),
  passed:id=>done(`pass:${id}`),
  log:e=>pathCount(s,e),
  items:e=>pathItems(s,e),
  story:scene=>pathCount(s,`story:${scene}`),
  notice:kind=>pathCount(s,`notice:${kind}`),
  event:id=>pathCount(s,`event:${id}`),
  handout:scene=>pathCount(s,`handout:${scene}`),
  drama:k=>s.star.drama?.counts?.[k]||0,
  // Awards: Grammys, every award show, nominations.
  awards,
  grammys:(re=/./)=>awards.filter(a=>/Grammy Award/.test(a)&&re.test(a)).length,
  nominations:s.player?.nominations||0,
  nominated:re=>pathItems(s,'grammy.nominated').some(x=>re.test(x.category||''))||awards.some(a=>/Grammy Award/.test(a)&&re.test(a)),
  // Things you own.
  owns:(type,re)=>props.filter(p=>p.type===type&&(!re||re.test(p.name))).length,
  ownsHome:kind=>props.some(p=>p.type==='Real Estate'&&homeKind(p.name)>=kind),
  homeCities:()=>new Set(props.filter(p=>p.type==='Real Estate').map(p=>p.city||DEFAULT_CITY)).size,
  ownsAwayHome:()=>props.some(p=>p.type==='Real Estate'&&(p.city||DEFAULT_CITY)!==DEFAULT_CITY),
  carsOver:price=>props.filter(p=>p.type==='Cars'&&p.price>=price).length,
  ownsJet:()=>props.some(p=>p.type==='Aircrafts'&&p.price>=5e6),
  residence:()=>s.travel?.residence||null,
  livingAway:()=>(s.travel?.residence?.city||DEFAULT_CITY)!==DEFAULT_CITY,
  // Love life.
  dating:()=>(s.star.partners||[]).length>0||!!s.star.partner,
  partnerIds:()=>[...new Set([...(s.star.partners||[]),...(s.star.partner?[s.star.partner]:[])])],
  married:()=>Object.values(stage).includes('married'),
  kids:()=>(love.kids||[]).length+(s.star.kids||[]).length,
  exes:()=>s.star.stories?.exes||[],
  cliques:()=>{try{return memberships(s).length;}catch{return 0;}},
  friends:()=>Object.values(s.star.circle||{}).filter(c=>c.tie==='friends'||c.tie==='dating').length,
  // Labels.
  contract:()=>label.contract||null,
  signed:type=>signedDeals.some(d=>!type||d.type===type),
  declinedLabel:type=>history.some(h=>h.outcome==='declined'&&(!type||h.type===type)),
  boughtOut:()=>history.some(h=>/buy/i.test(h.outcome||'')),
  openLabelOffers:()=>(label.offers||[]).length,
  // Apps, brands, money.
  viralPosts:()=>(s.tiktok?.posts||[]).filter(p=>p.viral),
  tiktokPosts:()=>(s.tiktok?.posts||[]).length,
  featuredPosts:()=>(s.tiktok?.posts||[]).filter(p=>/^Feature with/.test(p.campaign||'')).length,
  brand:category=>{const b=s.lifestyle?.brand;return !!b&&(!category||b.category===category);},
  worth:()=>{try{return netWorth(s);}catch{return 0;}},
  level:stat=>statLevel(s,stat),
  tier:()=>artistTier(s),
  feudsWon:()=>s.star.drama?.counts?.['feud:won']||0,
  courtWins:()=>s.star.drama?.counts?.['court:won']||0,
  origin:()=>s.paths?.origin||null,
 };
 return q;
}

/** Is this goal (or scar) part of the game yet? Goals that need an unbuilt mechanic are left out until it lands. */
export const goalLive=g=>featureLive(g.needs);
/** A goal's progress: {n, of} for counted goals, else {n:0|1, of:1}. */
export function goalProgress(g,q){
 if(g.count){const n=Math.max(0,Math.floor(g.count(q)||0));return {n:Math.min(n,g.of),of:g.of};}
 let ok=false;try{ok=!!g.check(q);}catch{ok=false;}
 return {n:ok?1:0,of:1};
}

export function ensurePaths(s){
 const p=s.paths||(s.paths={});
 p.done=p.done||{};p.scars=p.scars||{};p.chapters=p.chapters||{};p.finished=p.finished||{};
 p.queue=p.queue||[];p.focus=p.focus??null;p.titleOf=p.titleOf??null;p.version=1;
 return p;
}
const key=(path,goal)=>`${path}/${goal}`;
/** Whether a path is open to this career: Nepo baby needs a famous parent. */
export function pathOpen(s,path){return !path.requires||ensurePaths(s).origin===path.requires;}

/**
 * Ticks every goal and scar that's now true, pays chapter rewards and queues chapter and path moments. Call after
 * every change (like the tier check). Returns the goals ticked this time: [{path, goal, name}].
 */
export function observePaths(s){
 if(s?.mode!=='classic')return [];
 const P=ensurePaths(s),q=helpers(s),ticked=[];
 autoFocus(s);
 for(const path of PATHS){
  if(!pathOpen(s,path))continue;
  for(const ch of path.chapters)for(const g of ch.goals){
   const k=key(path.id,g.id);if(P.done[k]!=null||!goalLive(g))continue;
   const pr=goalProgress(g,q);
   if(pr.n>=pr.of){P.done[k]=s.week;ticked.push({path:path.id,goal:g.id,name:g.name,pathName:path.name});}
  }
  for(const sc of path.scars){
   const k=key(path.id,sc.id);if(P.scars[k]!=null||!goalLive(sc))continue;
   let ok=false;try{ok=!!sc.check(q);}catch{ok=false;}
   if(ok)P.scars[k]=s.week;
  }
  settleChapters(s,path);
 }
 if(ticked.length){P.recent=ticked.slice(-3).map(t=>({...t,week:s.week}));}
 return ticked;
}
function settleChapters(s,path){
 const P=ensurePaths(s);
 path.chapters.forEach((ch,i)=>{
  const k=key(path.id,ch.id);if(P.chapters[k]!=null)return;
  const live=ch.goals.filter(goalLive);
  if(!live.length||!live.every(g=>P.done[key(path.id,g.id)]!=null))return;
  // Chapters open in order: a later chapter's goals tick early, but its reward waits for the chapter before it.
  if(i>0&&P.chapters[key(path.id,path.chapters[i-1].id)]==null)return;
  P.chapters[k]=s.week;
  const reward=chapterReward(s,path,i);
  if(reward.xp)addXp(s,path.stat,reward.xp);
  s.player.money+=reward.cash;
  const last=i===path.chapters.length-1;
  if(last){P.finished[path.id]=s.week;if(!P.titleOf)P.titleOf=path.id;logPath(s,'paths.finished',{path:path.id});}
  P.queue.push({kind:last?'path':'chapter',path:path.id,chapter:ch.id,index:i,week:s.week,...reward});
 });
 // A finished chapter may have been waiting on the one before it.
 if(path.chapters.some((ch,i)=>i>0&&P.chapters[key(path.id,ch.id)]==null&&P.chapters[key(path.id,path.chapters[i-1].id)]!=null&&ch.goals.filter(goalLive).every(g=>P.done[key(path.id,g.id)]!=null)))settleChapters(s,path);
}
/** What finishing chapter i of a path pays: XP in the path's stat and cash, both growing chapter by chapter. */
export const CHAPTER_XP=[60,110,180,260,360],CHAPTER_CASH=[2000,8000,30000,90000,250000];
export function chapterReward(s,path,i){return {xp:CHAPTER_XP[Math.min(i,4)],cash:CHAPTER_CASH[Math.min(i,4)],stat:path.stat};}

/** The next chapter or path moment waiting to be shown, or null. */
export const pendingMoment=s=>ensurePaths(s).queue[0]||null;
export function dismissMoment(s){ensurePaths(s).queue.shift();}

export function setFocus(s,id){
 const P=ensurePaths(s);
 if(id&&!pathById(id))throw new Error('That challenge does not exist.');
 if(id&&!pathOpen(s,pathById(id)))throw new Error(pathById(id).locked);
 P.focus=id||null;P.focusPicked=true;
}
/** The challenge your backstory points at: the first open, unfinished path it suits. */
export function originFocus(s){
 const P=ensurePaths(s),o=originById(P.origin);if(!o)return null;
 return o.paths.find(id=>{const p=pathById(id);return p&&pathOpen(s,p)&&P.finished[id]==null;})||null;
}
/** Until the player picks a focus themselves, it follows their backstory, so nobody has to set it by hand. */
export function autoFocus(s){
 const P=ensurePaths(s);if(P.focus||P.focusPicked)return P.focus;
 P.focus=originFocus(s);return P.focus;
}
/** Wears the title of a finished path under your name. */
export function wearTitle(s,id){
 const P=ensurePaths(s);
 if(id&&P.finished[id]==null)throw new Error('Finish that path to earn its title.');
 P.titleOf=id||null;
}
export const titleOf=s=>{const id=s.paths?.titleOf;return id&&s.paths?.finished?.[id]!=null?pathById(id).title:null;};

/** One path for the screen: chapters with goals and progress, scars, how far along it is. */
export function pathView(s,id){
 const path=pathById(id);if(!path)return null;
 const P=ensurePaths(s),q=helpers(s),open=pathOpen(s,path);
 // The text names Poppywood's places (Peach Records, the Grand Hall …); each city reads them as its own.
 const T=t=>cityText(s.star?.city,t);
 let current=-1;
 const chapters=path.chapters.map((ch,i)=>{
  const goals=ch.goals.filter(goalLive).map(g=>{const k=key(path.id,g.id),done=P.done[k]!=null,pr=done?{n:g.of||1,of:g.of||1}:goalProgress(g,q);return {id:g.id,name:T(g.name),how:T(g.how),done,week:P.done[k]??null,n:pr.n,of:pr.of};});
  const finished=P.chapters[key(path.id,ch.id)]!=null;
  if(!finished&&current<0)current=i;
  return {id:ch.id,name:T(ch.name),line:T(ch.line),goals,finished,doneCount:goals.filter(g=>g.done).length,reward:chapterReward(s,path,i)};
 });
 const goals=chapters.flatMap(c=>c.goals),doneCount=goals.filter(g=>g.done).length;
 const scars=path.scars.filter(goalLive).map(sc=>({id:sc.id,name:T(sc.name),line:T(sc.line),got:P.scars[key(path.id,sc.id)]!=null}));
 return {id:path.id,name:path.name,title:path.title,tagline:T(path.tagline),story:T(path.story),stat:path.stat,look:path.look,icon:path.icon,
  open,locked:open?'':path.locked,origin:P.origin===path.origin||ORIGINS.find(o=>o.id===P.origin)?.paths.includes(path.id),
  chapters,current:current<0?chapters.length-1:current,goals:goals.length,done:doneCount,pct:goals.length?doneCount/goals.length:0,
  finished:P.finished[path.id]!=null,finishedWeek:P.finished[path.id]??null,focus:P.focus===path.id,wearing:P.titleOf===path.id,
  scars,scarCount:scars.filter(x=>x.got).length};
}
/** Every path, for the list: focus first, then by how far along. */
export function pathList(s){
 const P=ensurePaths(s);
 return PATHS.map(p=>pathView(s,p.id)).sort((a,b)=>Number(b.focus)-Number(a.focus)||Number(a.finished)-Number(b.finished)||Number(b.open)-Number(a.open)||b.pct-a.pct);
}
/** The focus path's next goals, for the Star screen. */
export function focusNext(s,max=3){
 const P=ensurePaths(s);if(!P.focus)return null;
 const v=pathView(s,P.focus);if(!v)return null;
 const next=v.chapters.flatMap(c=>c.goals.filter(g=>!g.done).map(g=>({...g,chapter:c.name}))).slice(0,max);
 return {...v,next};
}
/** The paths you've come furthest on without picking a focus: "You're 40% of the way to Hip-hop mogul". */
export function closestPaths(s,max=2){return pathList(s).filter(p=>p.open&&!p.finished&&p.done>0).sort((a,b)=>b.pct-a.pct).slice(0,max);}

// ---- Where you came from: the backstory and starting age picked after the character creator ----
/**
 * Applies a backstory and starting age to a brand-new Classic career. Each backstory gives a head start in the stat
 * it built; a famous parent also brings money and a name everyone already knows.
 */
export function applyOrigin(s,originId,age){
 const o=originById(originId);if(!o)throw new Error('Pick where you came from.');
 const P=ensurePaths(s);if(P.origin)throw new Error('Your backstory is already set.');
 const a=age==null?null:Math.round(Number(age));
 if(a!=null&&!AGES.includes(a))throw new Error(`Starting age must be ${AGES[0]} to ${AGES[AGES.length-1]}.`);
 P.origin=o.id;P.originWeek=s.week;
 if(a!=null)s.player.age=a;
 for(const g of o.xp||[])addXp(s,g.stat,g.amount);
 if(o.money)s.player.money+=o.money;
 // The famous parent is a legend of their own, not one of the city's celebrities, so they never turn up as a date.
 if(o.parents){const i=Math.abs(Math.floor((s.rng||1)%o.parents.length));P.parent={...o.parents[i]};}
 logPath(s,'origin',{origin:o.id});
 autoFocus(s);
 return o;
}
