// Classic mode: the year's award shows besides the Grammys (the Grammys live in classic-career.js).
// Each show has its own date. About four weeks before it, nominations go out: the five strongest acts or releases
// of the past year in each category, judged on what the game already tracks (fans, sales and streams, and how good
// the work is). Every show weighs those differently: the AMAs are fan-voted, Billboard counts sales, the BRITs and
// Soul Train lean on the work itself, the VMAs judge videos. On the night the winner is drawn from the nominees,
// strongly favouring the strongest, so a favourite usually wins but an upset can happen.
// A win is a trophy (s.player.awards) and a speech to give at The Grand Hall that week; a loss in the room can
// become the "Snubbed" story (classic-stories.js reads s.awardShows.recent).
// The ceremony is on for its own week only. Skip it and Next Week settles it quietly: the results still stand and
// come by mail, with no speech and no scene, so a night never plays weeks after it happened.
import {internals as I,findNPC} from './classic.js';
import {mail} from './classic-career.js';
import {audience,quality} from './classic-market.js';

const DAY=864e5,NOMINATE_DAYS=28,NIGHT_DAYS=7,SPEECH_WEEKS=3;
const date=s=>new Date(s.date);
const A=(title,genre,gender)=>({title,kind:'artist',genre,gender});
const N=title=>({title,kind:'new'});
const SONG=(title,genre)=>({title,kind:'song',genre});
const ALBUM=(title,genre)=>({title,kind:'album',genre});
const VIDEO=(title,genre)=>({title,kind:'video',genre});
// month is 0-based. lean: what the show rewards most (see score).
export const AWARD_SHOWS=[
 {id:'brits',name:'BRIT Awards',short:'BRITs',month:1,day:24,lean:'quality',
  categories:[A('Artist of the Year'),SONG('Song of the Year'),ALBUM('Album of the Year'),N('Best New Artist'),A('Best Pop Act','Pop'),A('Alternative/Rock Act',['Rock','Alternative']),A('International Artist of the Year')]},
 {id:'iheart',name:'iHeartRadio Music Awards',short:'iHeartRadio',month:2,day:15,lean:'sales',
  categories:[A('Artist of the Year'),SONG('Song of the Year'),N('Best New Artist'),A('Pop Artist of the Year','Pop'),A('Hip-Hop Artist of the Year','Rap'),A('R&B Artist of the Year','R&B'),A('Country Artist of the Year','Country'),A('Latin Artist of the Year','Latin'),A('Rock Artist of the Year','Rock'),A('Alternative Artist of the Year','Alternative')]},
 {id:'billboard',name:'Billboard Music Awards',short:'BBMAs',month:4,day:17,lean:'sales',
  categories:[A('Top Artist'),N('Top New Artist'),SONG('Top Hot 100 Song'),ALBUM('Top Billboard 200 Album'),A('Top Pop Artist','Pop'),A('Top Rap Artist','Rap'),A('Top R&B Artist','R&B'),A('Top Country Artist','Country'),A('Top Latin Artist','Latin'),A('Top Rock Artist','Rock'),ALBUM('Top Rock Album',['Rock','Alternative'])]},
 {id:'bet',name:'BET Awards',short:'BET',month:5,day:25,lean:'fans',
  categories:[ALBUM('Album of the Year',['Rap','R&B']),VIDEO('Video of the Year',['Rap','R&B']),N('Best New Artist'),A('Best Male Hip Hop Artist','Rap','he'),A('Best Female Hip Hop Artist','Rap','she'),A('Best Male R&B/Pop Artist','R&B','he'),A('Best Female R&B/Pop Artist','R&B','she')]},
 {id:'vmas',name:'MTV Video Music Awards',short:'VMAs',month:8,day:12,lean:'video',
  categories:[VIDEO('Video of the Year'),A('Artist of the Year'),SONG('Song of the Year'),N('Best New Artist'),VIDEO('Best Pop','Pop'),VIDEO('Best Hip-Hop','Rap'),VIDEO('Best R&B','R&B'),VIDEO('Best Latin','Latin'),VIDEO('Best Rock','Rock'),VIDEO('Best Alternative','Alternative')]},
 {id:'soultrain',name:'Soul Train Music Awards',short:'Soul Train',month:10,day:8,lean:'quality',
  categories:[SONG('Song of the Year',['R&B','Rap']),ALBUM('Album of the Year',['R&B','Rap']),A('Best R&B/Soul Male Artist','R&B','he'),A('Best R&B/Soul Female Artist','R&B','she'),N('Best New Artist'),VIDEO('Video of the Year',['R&B','Rap'])]},
 {id:'amas',name:'American Music Awards',short:'AMAs',month:10,day:20,lean:'fans',
  categories:[A('Artist of the Year'),N('New Artist of the Year'),SONG('Song of the Year'),ALBUM('Album of the Year'),A('Favorite Pop Artist','Pop'),A('Favorite Hip-Hop Artist','Rap'),A('Favorite R&B Artist','R&B'),A('Favorite Country Artist','Country'),A('Favorite Latin Artist','Latin'),A('Favorite Rock Artist','Rock')]},
];
export const showById=id=>AWARD_SHOWS.find(x=>x.id===id);
const ceremonyDate=(show,year)=>new Date(Date.UTC(year,show.month,show.day,12));

export function ensureAwardShows(s){
 const a=s.awardShows=s.awardShows||{};
 a.shows=a.shows||{};a.speeches=Array.isArray(a.speeches)?a.speeches:[];a.recent=a.recent||null;
 for(const show of AWARD_SHOWS)a.shows[show.id]=a.shows[show.id]||{year:0,generated:false,viewed:false,categories:[],host:null};
 return a;
}

// ---- judging: how strong an act or a release is, on the show's own terms ----
const salesOf=p=>p.sales?.kind==='song'?p.sales.totals.streams.total:p.sales?.kind==='video'?p.sales.totals.views:p.totalSales||0;
const reach=n=>1+Math.log10(1+Math.max(0,n)/1e4);
// [weight of reach (fans or sales), weight of quality]
const LEAN={quality:[1,2.2],sales:[1.8,1],fans:[2,.8],video:[1.4,1.4]};
const blend=(show,size,q)=>{const [a,b]=LEAN[show.lean]||LEAN.quality;return Math.pow(reach(size),a)*Math.pow(.3+q,b);};
const npcQuality=n=>Math.min(1,Math.max(.1,(Number(n?.quality)||1)/5));
const leadOf=(s,p)=>p.isPlayerPackage?null:findNPC(s,p.collaborators?.[0]?.id);
const genreOf=(s,p)=>p.isPlayerPackage?(p.genre||s.genre.last):(p.genre||leadOf(s,p)?.genre);
const fits=(want,g)=>!want||(Array.isArray(want)?want.includes(g):want===g);
const TYPE={song:'Studio Recording',album:'Album',video:'Video Shoots'};
// Out in the year before nominations: released since the last ceremony, or within the last year.
function eligibleRelease(s,p,since){
 if(!p.isReleased&&!p.isPlayerPackage)return false;
 if(p.releaseDate)return new Date(p.releaseDate)>=since;
 return (p.weeksOut??99)<=52;
}
const isNewArtist=(s,mine)=>mine.length>0&&Math.max(0,...s.packages.released.map(p=>p.weeksOut||0))<=52&&audience(s)<=4e6;

export function nominate(s,show,cat,since){
 const mine=s.packages.released.filter(p=>eligibleRelease(s,p,since));
 const theirs=s.npcPackages.released.filter(p=>eligibleRelease(s,p,since));
 let pool=[];
 if(cat.kind==='artist'||cat.kind==='new'){
  // An act is judged on its year: what its releases since the last show sold and streamed, how good they were,
  // and (a little) how many fans it has. No release this year, no nomination.
  const gender=g=>!cat.gender||g===cat.gender;
  const MUSIC=new Set(Object.values(TYPE));
  const year=(list,fans)=>{const l=list.filter(p=>MUSIC.has(p.type));if(!l.length)return null;
   const q=l.reduce((t,p)=>t+(p.isPlayerPackage||p.audienceScore!=null||p.criticScore!=null?quality(p):npcQuality(leadOf(s,p))),0)/l.length;
   return {size:l.reduce((t,p)=>t+salesOf(p),0)+fans*.5,q};};
  const byLead=new Map();for(const p of theirs){const id=p.collaborators?.[0]?.id;if(id==null)continue;if(!byLead.has(id))byLead.set(id,[]);byLead.get(id).push(p);}
  for(const n of s.npcs.filter(n=>n.role==='Artiste'&&fits(cat.genre,n.genre)&&gender(n.pronoun)&&(cat.kind!=='new'||(n.fans||0)<=4e6))){
   const y=year(byLead.get(n.id)||[],n.fans||0);if(!y)continue;
   pool.push({id:`npc-${n.id}`,name:n.name,artist:n.name,isPlayer:false,npcId:n.id,score:blend(show,y.size,y.q)});
  }
  const myGenre=cat.genre?mine.filter(p=>fits(cat.genre,genreOf(s,p))):mine;
  const y=year(myGenre,audience(s));
  if(y&&gender(s.player.pronoun)&&(cat.kind!=='new'||isNewArtist(s,mine)))
   pool.push({id:'player',name:s.player.name,artist:s.player.name,isPlayer:true,score:blend(show,y.size,y.q)});
 }else{
  const type=TYPE[cat.kind],seen=new Set();
  for(const p of [...mine,...theirs].filter(p=>p.type===type&&fits(cat.genre,genreOf(s,p)))){
   const npc=leadOf(s,p);if(!p.isPlayerPackage&&!npc)continue;
   pool.push({id:p.id,name:p.name,artist:p.isPlayerPackage?s.player.name:npc.name,isPlayer:!!p.isPlayerPackage,npcId:npc?.id??null,type:p.type,
    score:blend(show,salesOf(p),p.isPlayerPackage||p.audienceScore!=null||p.criticScore!=null?quality(p):npcQuality(npc))});
  }
  // One release per artist: their strongest.
  pool=pool.sort((a,b)=>b.score-a.score).filter(x=>{const k=x.isPlayer?'player':x.npcId;if(seen.has(k))return false;seen.add(k);return true;});
 }
 return pool.sort((a,b)=>b.score-a.score).slice(0,5);
}
/** The night's winner: drawn from the nominees, strongly favouring the strongest (weight = score⁴). */
export function pickWinner(s,nominees,key=n=>n.score){
 const w=nominees.map(n=>Math.pow(Math.max(.01,key(n)),4)),total=w.reduce((t,x)=>t+x,0);
 let r=I.rng(s)*total;for(let i=0;i<nominees.length;i++){r-=w[i];if(r<=0)return nominees[i];}
 return nominees[nominees.length-1];
}

function generate(s,show,st){
 const cer=ceremonyDate(show,st.year),since=new Date(cer.getTime()-365*DAY);
 const categories=[];
 for(const cat of show.categories){
  const nominees=nominate(s,show,cat,since);
  if(nominees.length<2)continue;
  categories.push({title:cat.title,kind:cat.kind,nominees,winner:pickWinner(s,nominees)});
 }
 const hosts=s.npcs.filter(n=>n.role!=='Artiste');
 Object.assign(st,{generated:true,viewed:false,categories,host:hosts.length?I.pick(s,hosts).name:null});
 const noms=categories.filter(c=>c.nominees.some(n=>n.isPlayer));
 if(noms.length){
  s.player.nominations=(s.player.nominations||0)+noms.length;
  mail(s,`${show.name}`,`${show.short} nominations`,`Congratulations! You are nominated for ${noms.map(c=>c.title).join(', ')} at the ${st.year} ${show.name}. The ceremony is on ${cer.toUTCString().slice(0,11)}.`);
 }
}

/** Weekly: send out nominations about four weeks ahead; settle a ceremony you skipped once its week is over. */
export function awardShowsWeek(s){
 const a=ensureAwardShows(s),now=date(s),year=now.getUTCFullYear();
 a.speeches=a.speeches.filter(x=>x.until>=s.week);
 for(const show of AWARD_SHOWS){
  const st=a.shows[show.id];
  if(st.generated&&!st.viewed&&now-ceremonyDate(show,st.year)>=NIGHT_DAYS*DAY)finishAwardShow(s,show.id,{missed:true});
  const cer=ceremonyDate(show,year);
  if(st.year<year&&now<cer)Object.assign(st,{year,generated:false,viewed:false,categories:[],host:null});
  if(st.year===year&&!st.generated&&cer-now<=NOMINATE_DAYS*DAY&&now<cer)generate(s,show,st);
 }
}

// ---- the night ----
/** On only in the ceremony's own week: the first week whose date reaches the night, never the weeks after. */
export function awardShowReady(s,id){
 const show=showById(id),st=ensureAwardShows(s).shows[id];if(!show||!st.generated||st.viewed)return false;
 const since=date(s)-ceremonyDate(show,st.year);
 return since>=0&&since<NIGHT_DAYS*DAY;
}
/** The ceremonies you can watch now: every show on this week (the Grammys are added in classic-career). */
export const readyAwardShows=s=>AWARD_SHOWS.filter(x=>awardShowReady(s,x.id)).map(x=>x.id);

/** One ceremony as the screen shows it, the same shape for every show. */
export function awardShowView(s,id){
 const show=showById(id),st=ensureAwardShows(s).shows[id];
 return {id,name:show.name,short:show.short,year:st.year,host:st.host,
  categories:st.categories.map(c=>({title:c.title,kind:c.kind,nominees:c.nominees.map(n=>({id:n.id,name:n.name,artist:n.artist,isPlayer:n.isPlayer,type:n.type||null})),winner:c.nominees.findIndex(n=>n.id===c.winner.id)})),
  summary:tally(st.categories)};
}
function tally(categories){
 const t=new Map();
 for(const c of categories){for(const n of c.nominees){const k=n.isPlayer?'player':n.npcId;const x=t.get(k)||{id:k,name:n.artist,wins:0,nominations:0};x.nominations++;t.set(k,x);}
  const w=c.winner,k=w.isPlayer?'player':w.npcId;t.get(k).wins++;}
 return [...t.values()].sort((a,b)=>b.wins-a.wins||b.nominations-a.nominations).slice(0,10);
}
export const trophyName=(show,year,category)=>`${category} - ${show.id==='vmas'?'MTV VMAs':show.name} ${year}`;
/** Hands out the night's trophies. Returns the trophies you won. missed: you skipped the night and Next Week
 * settled it, so the results come by mail instead of a speech or a scene. */
export function finishAwardShow(s,id,{missed=false}={}){
 const show=showById(id)||I.fail('That show does not exist.'),st=ensureAwardShows(s).shows[id];
 if(!st.generated||st.viewed)I.fail('There is no ceremony to watch.');
 const won=[];
 for(const c of st.categories){
  if(c.winner.isPlayer){const a=trophyName(show,st.year,c.title);s.player.awards.push(a);won.push(a);}
  else{const n=findNPC(s,c.winner.npcId);if(n)n.awards=(n.awards||0)+1;}
  for(const n of c.nominees)if(!n.isPlayer){const npc=findNPC(s,n.npcId);if(npc)npc.nominations=(npc.nominations||0)+1;}
 }
 st.viewed=true;
 const lost=st.categories.find(c=>c.nominees.some(n=>n.isPlayer)&&!c.winner.isPlayer);
 afterCeremony(s,{key:`${id}-${st.year}`,id,show:`${st.year} ${show.name}`,short:show.short,
  wins:st.categories.filter(c=>c.winner.isPlayer).map(c=>c.title),
  lost:lost?{trophy:lost.title,winner:lost.winner.artist,title:lost.winner.name}:null,missed});
 if(missed)missedNightMail(s,show.name,`${st.year} ${show.name}`,st.categories.filter(c=>c.winner.isPlayer).map(c=>c.title),st.categories.filter(c=>c.nominees.some(n=>n.isPlayer)).length);
 else if(won.length)I.note(s,`You won ${won.length} award${won.length>1?'s':''} at the ${show.name}! Give your speech at The Grand Hall.`);
 return won;
}

// ---- after a ceremony (every show, the Grammys too) ----
/** Remembers the night for the "Snubbed" story and the stage's screen, and lines up a speech for each win. */
export function afterCeremony(s,night){
 const a=ensureAwardShows(s);
 a.recent={...night,week:s.week};
 if(!night.missed)for(const trophy of night.wins)a.speeches.push({show:night.show,short:night.short,trophy,until:s.week+SPEECH_WEEKS});
}
/** A night you skipped: the results by mail, if you were up for anything. */
export function missedNightMail(s,from,show,wins,nominations){
 if(!nominations)return;
 mail(s,from,`${show} results`,wins.length
  ?`You won ${wins.join(', ')} at the ${show}. You missed the night, so the trophy was sent to you.`
  :`The ${show} went ahead without you. You didn't win this time.`);
}
/** A win you haven't given your speech for yet (the first one), or null. */
export const pendingSpeech=s=>ensureAwardShows(s).speeches.find(x=>x.until>=s.week)||null;
export const SPEECH_MOVES=new Set(['events.speech','events.moving-speech']);
/** Giving a speech uses up the oldest win waiting for one. */
export function giveSpeech(s){const a=ensureAwardShows(s),i=a.speeches.findIndex(x=>x.until>=s.week);if(i<0)return null;const x=a.speeches.splice(i,1)[0];a.lastSpeech={...x,week:s.week};return x;}

// ---- what the awards stage's big screen says (location-signs reads it) ----
const clean=t=>String(t||'').split('|')[0].replace(/^(the|a|an)\s+/i,'').trim();
/** The show on the Grand Hall stage this week: one you won at and owe a speech, one on tonight, one that just
 * happened, or what's on at the Grand Hall. {title, year, sub}. */
export function stageShow(s){
 if(!s?.player)return null;
 const a=ensureAwardShows(s),year=date(s).getUTCFullYear();
 // The speech being given (or just given) keeps the screen on that show and trophy.
 const speech=pendingSpeech(s)||(a.lastSpeech?.week===s.week?a.lastSpeech:null);
 if(speech)return {title:speech.show.replace(/^\d{4}\s+/,''),year:Number(speech.show.slice(0,4))||year,sub:speech.trophy};
 const ready=readyAwardShows(s)[0];
 if(ready)return {title:showById(ready).name,year:a.shows[ready].year,sub:'Live tonight'};
 if(s.grammy?.generated&&!s.grammy.viewed&&date(s).getUTCMonth()===1&&date(s).getUTCDate()>=15&&date(s).getUTCDate()<22)return {title:'Grammy Awards',year:s.grammy.year,sub:'Live tonight'};
 if(a.recent&&s.week-a.recent.week<=1)return {title:a.recent.show.replace(/^\d{4}\s+/,''),year:Number(a.recent.show.slice(0,4))||year,sub:a.recent.lost?.trophy||a.recent.wins[0]||''};
 const on=clean(s.star?.happenings?.events);
 if(on&&/award|grammy|vma|brit|emmy|globe|oscar/i.test(on))return {title:on,year,sub:'Live from The Grand Hall'};
 return null;
}
let STAGE=null;
/** Called with the game whenever it changes, so scenes drawn without the game can read the stage. */
export function syncAwardStage(s){STAGE=stageShow(s);}
export const currentAwardStage=()=>STAGE;
