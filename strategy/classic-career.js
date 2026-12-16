// Classic mode, phase 2: achievements, deluxe albums and the Grammys.
// Each section names the Essential Popstar 1 file it follows. Money is in dollars.
import {isVice} from './classic-vice.js';
import {logPath} from './classic-path-log.js';
import {internals as I,findNPC,findPackage} from './classic.js';
import {FESTIVAL_DEFS} from './classic-data/festivals.js';
import {WORLD_RECORDS} from './classic-data/records.js';
import {GRAMMY_LEADERS,GRAMMY_LEADERS_AS_OF} from './classic-data/grammy-leaders.js';
import {audience,quality} from './classic-market.js';
import {awardShowsWeek,afterCeremony,missedNightMail,pickWinner,readyAwardShows,awardShowView,finishAwardShow,ensureAwardShows} from './classic-award-shows.js';
import {ceremonyWatched} from './classic-stories.js';
import {pelicansWeek,pelicansReady,pelicansView,finishPelicans} from './classic-pelicans.js';
import {BANNERMEN} from './classic-stream.js';
// Vice City is the default city; Popstar's ceremonies only run in the others.
const viceNow=s=>isVice(s.star?.city||'vicecity');
import {scheduleReviews} from './classic-review-dates.js';

export {FESTIVAL_DEFS};
const date=s=>new Date(s.date);

// ---- mail (mailSlice): EP1 sends most news as email ----
export function mail(s,from,subject,body){
 s.mail=s.mail||[];
 s.mail.unshift({id:`m${s.nextId++}`,from,subject,body,week:s.week,date:s.date,read:false});
 if(s.mail.length>80)s.mail.length=80;
}

export function ensureCareer(s){
 // Record labels were removed. An older save may still carry a contract: drop it and give back the
 // label's cut on songs recorded under it, so you keep everything not owed to collaborators.
 if(s.player.label){
  const owed=p=>Object.values(p.royalties||{}).reduce((t,x)=>t+(Number(x)||0),0);
  for(const p of [...(s.packages?.unreleased||[]),...(s.packages?.released||[])])if(p.isPlayerPackage&&p.type==='Studio Recording')p.playerPercentage=100-owed(p);
 }
 delete s.player.label;delete s.labels;
 s.player.awards=Array.isArray(s.player.awards)?s.player.awards:[];
 s.player.nominations=s.player.nominations||0;
 s.player.pronoun=s.player.pronoun||'they';
 s.mail=s.mail||[];
 // Festivals now come as opportunities. Older saves keep their festival history for Spotlight and Wrapped.
 s.festival={performances:[],...(s.festival||{})};
 s.grammy=s.grammy||{year:date(s).getUTCFullYear(),generated:false,viewed:false,categories:[],host:null,summary:[]};
 ensureAwardShows(s);
 return s;
}
export function setPronoun(s,pronoun){if(!['he','she','they'].includes(pronoun))I.fail('Pick he, she or they.');s.player.pronoun=pronoun;}

// ---- Festivals (store/festivalSlice.tsx): the festival list Spotlight's poster draws from. Bookings come as festival-slot opportunities. ----
const TIER={underground:{reach:.001,payout:.2},niche:{reach:.01,payout:.5},'mid-size':{reach:.05,payout:1},global:{reach:1,payout:2}};
const DEFAULT_FOCUS={Pop:20,Rap:20,'R&B':20,Country:20,Latin:10,'K-Pop':10,Rock:10,Alternative:10};
// The festivals with real guitar bills lean further into Rock and Alternative than the default.
const GUITAR_FOCUS={glastonbury:{Rock:25,Alternative:25},lollapalooza:{Rock:20,Alternative:25},bonnaroo:{Rock:20,Alternative:20},'summer-sonic':{Rock:15,Alternative:10}};
export const FESTIVALS=FESTIVAL_DEFS.map(f=>{const m=TIER[f.tier];return {...f,genreFocus:{...DEFAULT_FOCUS,...f.genreFocus,...GUITAR_FOCUS[f.id]},
 requiredReach:{opening:Math.floor(500000*m.reach),'side-stage':Math.floor(1500000*m.reach),'main-stage':Math.floor(3000000*m.reach),headliner:Math.floor(90000000*m.reach)},
 basePayout:{opening:Math.floor(5000*m.payout),'side-stage':Math.floor(15000*m.payout),'main-stage':Math.floor(50000*m.payout),headliner:Math.floor(150000*m.payout),'surprise-guest':Math.floor(25000*m.payout)}};});

// ---- Deluxe albums (app/package/DeluxeAlbum.tsx) ----
export function deluxeTypes(s,albumId){
 const a=findPackage(s,albumId)||I.fail('Unknown album.'),types=['Deluxe'];
 const has=t=>s.packages.released.some(p=>p.name===`${a.name} (${t})`);
 if(a.weeksOut>=52&&!has('1 Year Anniversary'))types.push('1 Year Anniversary');
 if(a.weeksOut>=260&&!has('5 Year Anniversary'))types.push('5 Year Anniversary');
 if(a.weeksOut>=520&&!has('10 Year Anniversary'))types.push('10 Year Anniversary');
 return types;
}
export function releaseDeluxe(s,albumId,{type='Deluxe',edition,trackIds=[],suffix=''}){
 I.active(s);const a=findPackage(s,albumId);if(!a||a.type!=='Album')I.fail('Pick an album.');
 if(!deluxeTypes(s,albumId).includes(type))I.fail('That edition is not available yet.');
 const tracks=trackIds.map(id=>s.packages.unreleased.find(p=>p.id===id&&p.type==='Studio Recording')).filter(Boolean);
 if(!tracks.length)I.fail('Pick at least one unreleased track.');
 const name=`${a.name} (${String(edition||'').trim()||type})`;
 const copy=JSON.parse(JSON.stringify(a));
 Object.assign(copy,{id:`p${s.nextId++}`,name,childPackageIds:[...a.childPackageIds,...tracks.map(t=>t.id)],isReleased:true,releaseDate:s.date,releaseWeek:s.week,deluxeOf:a.id});
 scheduleReviews(s,copy);
 s.packages.released.push(copy);
 for(const t of tracks){if(suffix.trim())t.name=`${t.name} ${suffix.trim()}`;I.releasePackage(s,t);}
 I.note(s,`${name} is out now.`);return copy;
}

// ---- Achievements (app/package/achievements.tsx, components/recordsSection.tsx) ----
// Songs count streams and videos views (from the sales engine); albums count units and tours gross.
const sumSales=p=>p.sales?.kind==='song'?p.sales.totals.streams.total:p.sales?.kind==='video'?p.sales.totals.views:p.totalSales||0;
const best=(list,type)=>list.filter(p=>p.type===type).reduce((b,p)=>!b||sumSales(p)>sumSales(b)?p:b,null);
const genreKey=(base,genre,pronoun)=>{let k=base+genre.charAt(0).toUpperCase()+genre.toLowerCase().slice(1);if(pronoun)k+=pronoun==='she'?'Female':'Male';return k;};
export function worldRecords(s){
 const mine=s.packages.released,genre=s.genre.last==='R&B'?'RnB':s.genre.last,pr=s.player.pronoun;
 const rec=k=>WORLD_RECORDS[k]||{value:0,holder:''},holder=r=>r.title?`${r.holder} - ${r.title}`:r.holder;
 const track=best(mine,'Studio Recording'),album=best(mine,'Album'),tour=best(mine,'Promotional Tours'),video=best(mine,'Video Shoots');
 const songs=mine.filter(p=>p.type==='Studio Recording');
 const row=(title,description,r,value,name='',format='streams')=>({title,description,record:r.value,holder:holder(r),value,name,format,broken:value>r.value});
 const gender=pr==='she'?'Female':'Male';
 return [
  row('Most #1 Hits','Total number of releases that reached #1',rec('numberOnes'),songs.filter(p=>p.peakPosition===1).length,'','count'),
  row('Most Weeks at #1','Total weeks with releases at the #1 position',rec('mostWeeksAtNumberOne'),songs.reduce((t,p)=>t+(p.peakPosition===1?p.weeksAtPeak:0),0),'','count'),
  row('Most Weeks at #2 Without Reaching #1','Total weeks at #2 for releases that never reached #1',rec('mostWeeksAtNumberTwoWithoutOne'),songs.filter(p=>p.peakPosition>1).reduce((t,p)=>t+(p.peakPosition===2?p.weeksAtPeak:0),0),'','count'),
  row('Most Career Streams','Total streams across all releases',rec('careerStreams'),mine.reduce((t,p)=>t+sumSales(p),0)),
  row('Most Streamed Track (Overall)','All-time most streamed single track',rec('singleTrack'),sumSales(track||{}),track?.name),
  row(`Most Streamed ${s.genre.last} Track`,`All-time most streamed ${s.genre.last} track`,rec(genreKey('singleTrack',genre)),sumSales(track||{}),track?.name),
  row(`Most Streamed ${s.genre.last} Track (${gender})`,`All-time most streamed ${s.genre.last} track by a ${gender.toLowerCase()} artist`,rec(genreKey('singleTrack',genre,pr)),sumSales(track||{}),track?.name),
  row('Most Streamed Album (Overall)','All-time most streamed album',rec('album'),sumSales(album||{}),album?.name),
  row(`Most Streamed ${s.genre.last} Album`,`All-time most streamed ${s.genre.last} album`,rec(genreKey('album',genre)),sumSales(album||{}),album?.name),
  row(`Most Streamed ${s.genre.last} Album (${gender})`,`All-time most streamed ${s.genre.last} album by a ${gender.toLowerCase()} artist`,rec(genreKey('album',genre,pr)),sumSales(album||{}),album?.name),
  row('Highest Grossing Concert Tours','Highest grossing concert tours',rec('tour'),sumSales(tour||{}),tour?.name,'money'),
  row('Most Viewed Music Video','Most streamed music video',rec('musicVideo'),sumSales(video||{}),video?.name),
 ];
}
export function awardsBoard(s){
 return [{id:'player',name:s.player.name,awards:s.player.awards.length,nominations:s.player.nominations,isPlayer:true},...s.npcs.filter(n=>n.role==='Artiste').map(n=>({id:n.id,name:n.name,awards:n.awards||0,nominations:n.nominations||0,isPlayer:false}))];
}
// RIAA-style plaques from the sales engine: songs count 150 streams or 1 download as a unit; albums 1 sale, 10 track downloads or 1,500 streams.
export function certifications(s){
 return s.packages.released.filter(p=>(p.type==='Album'||p.type==='Studio Recording')&&p.sales?.certification).map(p=>{
  const c=p.sales.certification;
  return {id:p.id,name:p.name,type:p.type,releaseDate:p.releaseDate,sales:c.units,level:c.level,times:c.times};
 }).sort((a,b)=>b.sales-a.sales);
}

// ---- Most Grammy wins: the real-world leaders, plus you ----
// Real career totals (through GRAMMY_LEADERS_AS_OF) plus any Grammys a roster star wins during your career. Stars the
// roster has link to their NPC; the rest are names on the board only. You appear once you've won one, ranked in place.
export const isGrammy=a=>/Grammy Award/.test(String(a));
const normName=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function grammyLeaderboard(s){
 const npcs=new Map(s.npcs.map(n=>[normName(n.name),n]));
 const rows=GRAMMY_LEADERS.map(({name,wins})=>{const n=npcs.get(normName(name));return {name,wins:wins+(n?.grammys||0),npcId:n?String(n.id):null,celebId:n?.celebId||null,isPlayer:false};});
 const mine=s.player.awards.filter(isGrammy).length;
 if(mine)rows.push({name:s.player.name,wins:mine,npcId:null,celebId:null,isPlayer:true});
 rows.sort((a,b)=>b.wins-a.wins||Number(a.isPlayer)-Number(b.isPlayer));
 let rank=0;rows.forEach((r,i)=>{if(i===0||r.wins<rows[i-1].wins)rank=i+1;r.rank=rank;});
 return {asOf:GRAMMY_LEADERS_AS_OF,rows,playerWins:mine};
}

// ---- Grammy Awards (app/package/GrammyAwards.tsx, store/grammySlice.tsx) ----
const GRAMMY_GENRES=['Pop','Rap','R&B','Country','Latin','Rock','Alternative'],GRAMMY_TYPES=['Studio Recording','Album','Video Shoots','Promotional Tours'];
// Alternative's song award is a performance award at the real Grammys: Best Alternative Music Performance.
const GRAMMY_GENRE_NAMES={Alternative:{'Studio Recording':'Best Alternative Music Performance',Album:'Best Alternative Music Album'}};
const categoryName=(type,genre)=>GRAMMY_GENRE_NAMES[genre]?.[type]||({'Studio Recording':genre?`Best ${genre} Song`:'Song of the Year',Album:genre?`Best ${genre} Album`:'Album of the Year','Video Shoots':genre?`Best ${genre} Music Video`:'Best Music Video','Promotional Tours':genre?`Best ${genre} Tour`:'Best Tour'})[type];
const ref=(s,p)=>({id:p.id,name:p.name,type:p.type,isPlayerPackage:!!p.isPlayerPackage,artist:p.isPlayerPackage?s.player.name:p.collaborators[0]?.name||'Unknown',collaboratorIds:p.isPlayerPackage?['player']:p.collaborators.map(c=>c.id)});
function generateGrammys(s){
 const year=date(s).getUTCFullYear(),from=new Date(Date.UTC(year-1,2,1)),to=new Date(Date.UTC(year,1,1));
 const mine=s.packages.released.filter(p=>{const d=new Date(p.releaseDate||s.date);return d>=from&&d<to;});
 const pool=[...mine,...s.npcPackages.released];
 const lead=p=>p.isPlayerPackage?{pronoun:s.player.pronoun,genre:p.genre||s.genre.last}:(()=>{const n=findNPC(s,p.collaborators[0]?.id);return {pronoun:n?.pronoun,genre:n?.genre};})();
 const bySales=list=>[...list].sort((a,b)=>sumSales(b)-sumSales(a));
 const categories=[];
 for(const pronoun of ['he','she'])for(const genre of GRAMMY_GENRES)for(const type of ['Studio Recording','Album']){
  const sorted=bySales(pool.filter(p=>p.type===type&&lead(p).pronoun===pronoun&&lead(p).genre===genre));
  if(!sorted.length)continue;
  const eligible=sorted.filter(p=>p.isPlayerPackage&&p.weeksOut>=6&&p.weeksOut<50);
  const nominees=[...sorted.slice(0,4),I.pick(s,sorted)].slice(0,5);
  if(eligible.length)nominees[Math.floor(I.rng(s)*nominees.length)]=I.pick(s,eligible);
  categories.push({key:`${pronoun}-${genre}-${type}`,title:`${categoryName(type,genre)} (${pronoun==='he'?'Male':'Female'})`,genre,pronoun,type,nominees:nominees.map(p=>ref(s,p)),winner:null});
 }
 for(const type of GRAMMY_TYPES){
  const sorted=bySales(pool.filter(p=>p.type===type)),seen=new Set();
  const unique=sorted.filter(p=>{const id=p.isPlayerPackage?'player':p.collaborators[0]?.id;if(id==null||seen.has(id))return false;seen.add(id);return true;});
  if(!unique.length)continue;
  const nominees=[...unique.slice(0,4),I.pick(s,unique)].slice(0,5);
  const eligible=sorted.filter(p=>p.isPlayerPackage&&p.weeksOut>=1&&p.weeksOut<50);
  if(eligible.length&&I.rng(s)<.2)nominees[Math.floor(I.rng(s)*nominees.length)]=I.pick(s,eligible);
  categories.push({key:`overall-${type}`,title:categoryName(type),type,nominees:nominees.map(p=>ref(s,p)),winner:null});
 }
 // The Recording Academy judges the work first and its reach second (see classic-award-shows for the other shows).
 const byId=new Map(pool.map(p=>[p.id,p]));
 const merit=n=>{const p=byId.get(n.id);if(!p)return 1;const q=p.isPlayerPackage||p.audienceScore!=null||p.criticScore!=null?quality(p):.45;return (1+Math.log10(1+sumSales(p)/1e4))*Math.pow(.3+q,2.2);};
 for(const c of categories){c.winner=pickWinner(s,c.nominees,merit);}
 const hostPool=s.npcs.filter(n=>n.role!=='Artiste');
 const tally=new Map();
 for(const c of categories){for(const n of c.nominees)for(const id of n.collaboratorIds){const t=tally.get(id)||{id,wins:0,nominations:0};t.nominations++;tally.set(id,t);}for(const id of c.winner.collaboratorIds)tally.get(id).wins++;}
 const nameOf=id=>id==='player'?s.player.name:findNPC(s,id)?.name||'Unknown';
 const summary=[...tally.values()].sort((a,b)=>b.wins-a.wins||b.nominations-a.nominations).slice(0,10).map(t=>({...t,name:nameOf(t.id)}));
 Object.assign(s.grammy,{year,generated:true,viewed:false,categories,host:hostPool.length?I.pick(s,hostPool).name:null,summary});
 const playerNoms=categories.filter(c=>c.nominees.some(n=>n.isPlayerPackage));
 s.player.nominations+=playerNoms.length;
 for(const c of playerNoms)logPath(s,'grammy.nominated',{category:c.title});
 if(playerNoms.length)mail(s,'Recording Academy','Grammy nominations',`Congratulations! You are nominated in ${playerNoms.length} categor${playerNoms.length===1?'y':'ies'}: ${playerNoms.map(c=>c.title).join(', ')}. The ceremony is in mid-February.`);
}
// On only in the ceremony's own week (the week whose date falls on Feb 15-21), never the weeks after.
export const grammyCeremonyReady=s=>{const d=date(s);return s.grammy.generated&&!s.grammy.viewed&&d.getUTCMonth()===1&&d.getUTCDate()>=15&&d.getUTCDate()<22;};
// distributeAwards: the ceremony hands out the trophies once you have watched it, or once its week is over
// (missed: the results come by mail, with no speech and no scene).
export function finishGrammys(s,{missed=false}={}){
 if(!s.grammy.generated||s.grammy.viewed)I.fail('There is no ceremony to watch.');
 const won=[];
 for(const c of s.grammy.categories){
  if(c.winner.isPlayerPackage){const award=`${s.grammy.year} Grammy Award - ${categoryName(c.type,c.genre)}: ${c.winner.name}`;s.player.awards.push(award);won.push(award);}
  else for(const id of c.winner.collaboratorIds){const n=findNPC(s,id);if(n){n.awards=(n.awards||0)+1;n.grammys=(n.grammys||0)+1;}}
  for(const n of c.nominees)if(!n.isPlayerPackage)for(const id of n.collaboratorIds){const npc=findNPC(s,id);if(npc)npc.nominations=(npc.nominations||0)+1;}
 }
 s.grammy.viewed=true;
 const lost=s.grammy.categories.find(c=>c.nominees.some(n=>n.isPlayerPackage)&&!c.winner.isPlayerPackage);
 afterCeremony(s,{key:`grammys-${s.grammy.year}`,id:'grammys',show:`${s.grammy.year} Grammy Awards`,short:'Grammys',
  wins:s.grammy.categories.filter(c=>c.winner.isPlayerPackage).map(c=>categoryName(c.type,c.genre)),
  lost:lost?{trophy:lost.title,winner:lost.winner.artist,title:lost.winner.name}:null,missed});
 if(missed)missedNightMail(s,'Recording Academy',`${s.grammy.year} Grammy Awards`,s.grammy.categories.filter(c=>c.winner.isPlayerPackage).map(c=>categoryName(c.type,c.genre)),s.grammy.categories.filter(c=>c.nominees.some(n=>n.isPlayerPackage)).length);
 else if(won.length)I.note(s,`You won ${won.length} Grammy${won.length>1?'s':''}! Give your speech at The Grand Hall.`);
 return won;
}
function grammyWeek(s){
 const d=date(s),year=d.getUTCFullYear();
 if(year>s.grammy.year)Object.assign(s.grammy,{year,generated:false,viewed:false,categories:[],host:null,summary:[]});
 if(d.getUTCMonth()===0&&d.getUTCDate()>=8&&d.getUTCDate()<=14&&!s.grammy.generated)generateGrammys(s);
 // A ceremony you skipped is settled once its week is over.
 if(s.grammy.generated&&!s.grammy.viewed&&(d.getUTCMonth()>=2||(d.getUTCMonth()===1&&d.getUTCDate()>=22)))finishGrammys(s,{missed:true});
}

// ---- weekly hook, called by nextWeek after the date moves ----
export function careerWeek(s){
 ensureCareer(s);
 // Vice City has one ceremony, the Pelican Awards (classic-pelicans.js), instead of the Grammys and the music shows.
 // The Tourney ranks heroes by bannermen, so it's off while that mechanic is (classic-stream.js BANNERMEN).
 if(viceNow(s)){if(BANNERMEN)pelicansWeek(s);return;}
 grammyWeek(s);
 awardShowsWeek(s);
}

// ---- every ceremony, one way in (the map's button and the ceremony screen) ----
/** The ceremonies you can watch now, Grammys first. */
export const readyCeremonies=s=>viceNow(s)?(pelicansReady(s)?['pelicans']:[]):[...(grammyCeremonyReady(s)?['grammys']:[]),...readyAwardShows(s)];
/** A ceremony as the screen shows it: the same shape for the Grammys and every other show. */
export function ceremonyView(s,id){
 if(id==='pelicans')return pelicansView(s);
 if(id!=='grammys')return awardShowView(s,id);
 const g=s.grammy;
 return {id,name:'Grammy Awards',short:'Grammys',year:g.year,host:g.host,
  categories:g.categories.map(c=>({title:c.title,kind:c.type,nominees:c.nominees.map(n=>({id:n.id,name:n.name,artist:n.artist,isPlayer:n.isPlayerPackage,type:n.type})),winner:c.nominees.findIndex(n=>n.id===c.winner.id)})),
  summary:g.summary};
}
/** Watching a ceremony: hands out the night's trophies, and a loss in the room plays the Snubbed scene now. */
export function finishCeremony(s,id){
 if(!readyCeremonies(s).includes(id))I.fail('That ceremony is not on this week.');
 const won=id==='pelicans'?finishPelicans(s):id==='grammys'?finishGrammys(s):finishAwardShow(s,id);
 ceremonyWatched(s);
 return won;
}
