// Classic mode: a port of Essential Popstar 1's career loop.
// Rules, numbers and formulas follow the EP1 source (popstarsim): packageManager.tsx,
// npcSlice.tsx, packageSlice.tsx, CollaboratorSelectionScreen.tsx, contractUtils.tsx,
// MarketingForPackage.tsx, createTour/venueSelectionModal.tsx and jobSlice.tsx.
// Money is in dollars, as in EP1.
import {FIRST_NAMES,LAST_NAMES} from './classic-data/musicians.js';
import {ROSTER_NPCS,rosterNPC,isPopstar1Artist,regenreRoster} from './classic-roster.js';
import {MARKETING_CAMPAIGNS} from './classic-data/campaigns.js';
import {VENUES_BY_REGION} from './classic-data/venues.js';
import {generateSongName,generateTourName,setNameRandom} from './classic-data/names.js';
import {ensureCareer,careerWeek} from './classic-career.js';
import {labelOnRelease,labelShare,labelWeek} from './classic-label.js';
import {ensureSocial,socialWeek} from './classic-social.js';
import {ensureApps,appsWeek} from './classic-apps.js';
import {ensureLifestyle,lifestyleWeek,launchExtras} from './classic-lifestyle.js';
import {ensureStar,starWeek,level as starLevel} from './classic-star.js';
import {weekEnds,wellnessWeek} from './classic-wellness.js';
import {publishScores,craftOf,hashOf as mcHash,seeded as mcSeeded} from './classic-metacritic.js';
import {scheduleReviews} from './classic-review-dates.js';
import {loveWeek} from './classic-love.js';
import {travelWeek,ensureTravel} from './classic-travel.js';
import {energyMax} from './classic-premium.js';
import {fadeWeek} from './classic-fade.js';
import {legacyWeek} from './classic-legacy.js';
import {messagesWeek} from './classic-messages.js';
import {ensureMarket,seedMarket,marketWeek,onRelease,rankMarket,audience,boostAudience,marketStatus,hasMarket,postLikes,showDemand,pushEffect,addBuzz,quality as marketQuality} from './classic-market.js';
import {stageProduction} from './performances.js';
import {CHART_FLOOR} from './classic-sales.js';
import {releaseScheduled} from './classic-promo.js';
import {talentWeek} from './classic-talent.js';
import {operationsWeek} from './classic-operations.js';
import {streamWeek,BANNERMEN} from './classic-stream.js';
import {bigStreamWeek} from './classic-stream-big.js';
import {rivalWeek} from './classic-stream-rivals.js';
import {ledgerWeek} from './classic-ledger.js';
import {standingWeek} from './classic-standing.js';
import {socialsWeek,ensureSocials} from './classic-socials.js';
import {featsWeek} from './classic-feats.js';
import {conquestWeek} from './classic-conquest.js';

export const CLASSIC_VERSION=2;
export {MARKETING_CAMPAIGNS};
export {launchBoost,launchLift,pushEffect} from './classic-market.js';
export const GENRES=['Pop','Rap','R&B','Country','Latin','Rock','Alternative'];
export const COLLABORATOR_ROLES=['Artiste','Writer','Music Producer','Tour Manager','Actor'];
export const RECRUIT_ROLES=['Artiste','Actor','Label Exec','Writer','Goon','Legal and Financial Advisor','Marketing and PR Manager','Creative and Artistic Director','Music Producer','Tour Manager','Media Relations Specialist','Brand Manager','Distribution Manager','Personal Health and Wellness Coach','Technical Director'];
export const CONTRACT_OPTIONS=[{name:'Security',multiplier:.3},{name:'Legal Associate',multiplier:.3},{name:'Public Rep',multiplier:.3}];
export const ENERGY={createTrack:25,createAlbum:25,createVideo:15,createTour:30,trackCollaborator:20,videoCollaborator:10,tourCollaborator:15,removeCollaborator:5,tourShow:30,contractCollaborator:35};
// Tour venue reach bands (packageManager VENUE_TYPE_REACH_REQUIREMENTS).
export const VENUE_REACH={club:{min:100000,optimal:500000,absoluteMinAttendance:.10},theater:{min:500000,optimal:2000000,absoluteMinAttendance:.05},hall:{min:2000000,optimal:10000000,absoluteMinAttendance:.02},arena:{min:10000000,optimal:25000000},stadium:{min:25000000,optimal:50000000}};
const REGION_NAMES={northAmerica:'North America',uk:'UK',europe:'Europe',asia:'Asia',southAmerica:'South America',australia:'Australia',africa:'Africa',middleEast:'Middle East'};
// Club rooms rent cheaply: at EP1's $20 a seat a sold-out club could not cover rent with its $15-$30 tickets.
export const CLUB_RENT_PER_SEAT=8;
// Stage builds and merch setup shrink with the room: a club rig is a fraction of an arena production.
export const VENUE_SCALE={club:.25,theater:.5,hall:.75,arena:1,stadium:1};
const venueScale=v=>VENUE_SCALE[v.type]??1;
export const stageCostAt=(stage,v)=>Math.round((stage?.cost||0)*venueScale(v));
export const merchSetupAt=(goods,v)=>Math.round((goods?.setup||0)*venueScale(v));
export const VENUES=Object.entries(VENUES_BY_REGION).flatMap(([region,list])=>list.map((v,i)=>{
 const capacity=v.capacity,type=capacity>=50000?'stadium':capacity>=15000?'arena':capacity>=5000?'hall':capacity>=1000?'theater':'club';
 const minimumTicketPrice={stadium:50,arena:40,hall:30,theater:25,club:15}[type],maximumTicketPrice={stadium:500,arena:300,hall:150,theater:75,club:40}[type];
 return {id:v.id||`${region}_${i}`,name:v.name,region:REGION_NAMES[region]||region,regionKey:region,type,capacity,rentCost:type==='club'?capacity*CLUB_RENT_PER_SEAT:(v.baseCost||capacity*20),minimumTicketPrice,maximumTicketPrice};
}));

const NPC_PRODUCTION_CHANCE=.41,NPC_PRODUCTION_CAP=12,NPC_RELEASE_CAP=12,NPC_RELEASE_CHANCE=.31,NPC_HISTORY=4,NPC_PRODUCED_CAP=300;
const NPC_PACKAGE_TYPES=['Studio Recording','Studio Recording','Studio Recording','Studio Recording','Studio Recording','Studio Recording','Studio Recording','Album','Album','Video Shoots'];
const COMPANIES={
 'Creative and Artistic Director':['Sony Music Publishing','Universal Music Publishing Group','Bloc Talent Agency','Clear Talent Group','VocalizeU','Roc Nation','Republic Records'],
 'Music Producer':['Abbey Road Studios','Henson Recording Studios','Atlantic Records','Def Jam Recordings','Avid Pro Tools','Ableton Live','Logic Pro X','Shure','Neumann'],
 'Tour Manager':['Live Nation','AEG Presents','TAIT Towers','Solotech','PRG (Production Resource Group)','Backline Techs','BandWagon','Rock-It Cargo'],
 'Marketing and PR Manager':['ID Public Relations','The Lede Company','Maverick Management','The Oriel Co.','Hootsuite','Sprout Social','Patreon','Superfans'],
 'Media Relations Specialist':['Sunshine Sachs','Chart Data','PMK BNC','Getty Images','Rolling Stone Magazine','Partizan Entertainment','Iconoclast','Netflix','HBO','Edelman','PRNewswire'],
 'Brand Manager':['Bravado','Merchbar','William Ivey Long Studio','The Wall Group','MAC Cosmetics','Mane Addicts','CAA (Creative Artists Agency)','UTA (United Talent Agency)','Fangage'],
 'Legal and Financial Advisor':['Grubman Shire Meiselas & Sacks','King, Holmes, Paterno & Soriano, LLP','Gelfand, Rennert & Feldman','Provident Financial Management','Harry Fox Agency','Kobalt Music Group',"Lloyd's of London",'Anthem Blue Cross','UnitedHealthcare'],
 'Distribution Manager':['Spotify','Apple Music','Amazon Music','BMI','ASCAP','SESAC','MerchNow','Bandwear','Music Reports','Songtradr'],
 'Personal Health and Wellness Coach':['Equinox','SoulCycle','LifeSquire','TaskRabbit','Gavin de Becker & Associates','World Protection Group','Anthem Blue Cross','UnitedHealthcare'],
 'Technical Director':['Yamaha','Sennheiser','Auralex Acoustics','GIK Acoustics','Iron Mountain Entertainment Services','Voices.com','Bodalgo'],
 'Label Exec':['Allied Music Group','Sonny Music Entertainment','United Music Group','Interscrope Records','Atlanta Records','Columbo Records','Rock Nation','Deaf Jam Recordings'],
 Artiste:['Atlanta Records','Capitol Records','Columbo Records','Deaf Jam Recordings','Epic Records','Intrascope Records','Island Records','Mootown Records','Warnher Records','RIA Records'],
};

// ---- random numbers: seeded so saves and tests replay the same way ----
function rng(s){let t=(s.rng=(s.rng+0x6D2B79F5)>>>0);t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;}
const pick=(s,list)=>list[Math.floor(rng(s)*list.length)];
const withNames=(s,f)=>{setNameRandom(()=>rng(s));try{return f();}finally{setNameRandom(null);}};
const shuffle=(s,items)=>{for(let i=items.length-1;i>0;i--){const j=Math.floor(rng(s)*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;};
const fail=m=>{throw new Error(m);};
/** The save's own random stream, for modules built on top of this one. */
export const roll=s=>rng(s);
/** Weeks until a studio session or video shoot booked in classic-studio.js is finished (0 when ready). */
export const weeksLeft=(s,p)=>Math.max(0,(p?.readyWeek||0)-s.week);
function ready(s,p,what){const w=weeksLeft(s,p);if(w)fail(`“${p.name}” is still ${p.type==='Video Shoots'?'being shot':'in the studio'}. ${what} in ${w} week${w>1?'s':''}.`);}
const last=a=>a&&a.length?Number(a[a.length-1])||0:0;
const money=n=>`${Math.round(n).toLocaleString('en-US')} gold`;

// ---- setup ----
function blankPackage(s,type,name){
 return {id:`p${s.nextId++}`,type,name,isPlayerPackage:true,isReleased:false,salesMultiplier:1,priceMultiplier:.02,totalFutureSales:0,collaborators:[],royalties:{},hype:0,hypeIds:[],isSingle:false,playerPercentage:100,currentPosition:500,lastPosition:null,peakPosition:500,weeksAtPeak:0,weeksOnChart:0,movement:'new',possibleWeeklySales:0,weeklySales:[],totalSales:0,weeksOut:0,childPackageIds:[],genre:s.genre.last,releaseDate:null,setList:[],venues:[],isFinished:false};
}
const snap=npc=>({id:npc.id,name:npc.name,role:npc.role,fans:npc.fans,quality:npc.quality,genre:npc.genre});
function makeNPCs(s){
 const npcs=[];let id=1;
 // The celebrities are Popstar 2's roster: its singers, rappers and DJs as artists, plus its actors, producers and writers.
 for(const {c,role} of ROSTER_NPCS)npcs.push(rosterNPC(c,role,id++,()=>rng(s),COMPANIES[role]?pick(s,COMPANIES[role]):''));
 // Behind them, the industry staff nobody's heard of: execs, managers, advisors, coaches and goons.
 const others=['Writer','Goon','Legal and Financial Advisor','Creative and Artistic Director','Tour Manager','Media Relations Specialist','Brand Manager','Distribution Manager','Personal Health and Wellness Coach','Technical Director'];
 for(let i=0;i<100;i++){
  const r=rng(s),role=r<.2?'Label Exec':r<.3?'Music Producer':r<.4?'Marketing and PR Manager':pick(s,others);
  let fans=Math.floor(rng(s)*50000000)+500;
  if(role==='Writer')fans=Math.floor(rng(s)*3000000);else if(role==='Music Producer')fans=Math.floor(rng(s)*5000000);
  npcs.push({id:id++,name:`${pick(s,FIRST_NAMES)} ${pick(s,LAST_NAMES)}`,role,age:Math.floor(rng(s)*43)+18,pronoun:'they',genre:'Country',country:'United States',company:COMPANIES[role]?pick(s,COMPANIES[role]):'',awards:Math.floor(rng(s)*5),nominations:Math.floor(rng(s)*20),fans,quality:Math.floor(rng(s)*2)+1,relationship:[]});
 }
 return npcs;
}
// NPCPackageInitializer: 105 albums, 105 songs and 20 tours already on the market.
function initialNPCPackages(s){
 const artists=s.npcs.filter(n=>n.role==='Artiste'),out=[];
 const make=type=>{
  const pool=[...artists],collaborators=[];
  for(let i=0,n=Math.floor(rng(s)*3)+1;i<n&&pool.length;i++)collaborators.push(snap(pool.splice(Math.floor(rng(s)*pool.length),1)[0]));
  const weeksOut=Math.floor(rng(s)*2),weeklySales=Array.from({length:weeksOut},()=>Math.floor(rng(s)*15000000));
  return {id:`n${s.nextId++}`,type,name:withNames(s,()=>type==='Promotional Tours'?generateTourName():generateSongName()),isPlayerPackage:false,isReleased:true,salesMultiplier:1+(rng(s)*.5+.5),priceMultiplier:1+(rng(s)*.5+.15),collaborators,weeksOut,weeklySales,totalSales:weeklySales.reduce((a,b)=>a+b,0),childPackageIds:type==='Album'?Array.from({length:Math.floor(rng(s)*5)+3},()=>`ghost${s.nextId++}`):[],genre:collaborators[0].genre,currentPosition:Math.floor(rng(s)*100)+1,lastPosition:Math.floor(rng(s)*500)+1,peakPosition:Math.floor(rng(s)*500)+1,weeksAtPeak:0,weeksOnChart:0,movement:'same',possibleWeeklySales:Math.floor(rng(s)*5000),hype:0};
 };
 for(let i=0;i<105;i++)out.push(make('Album'));
 for(let i=0;i<105;i++)out.push(make('Studio Recording'));
 for(let i=0;i<20;i++)out.push(make('Promotional Tours'));
 return out;
}
// Careers started before Classic used Popstar 2's roster still carry Popstar 1's artists (and made-up actors). Swap
// them for roster celebrities in place, keeping ids so contracts, follows, chats and chart history still line up.
// The ones the player has dealt with are kept first; any left over leave the industry, and their records are credited
// to a roster artist instead.
function adoptRoster(s){
 const touched=n=>(n.relationship||[]).length+(n.isLoveInterest?50:0)+(s.contracts.some(c=>c.npcId===n.id)?100:0)+(s.x?.following?.includes(n.id)?20:0)+((s.x?.messages||[]).some(m=>m.npcId===n.id)?20:0);
 const byFans=(a,b)=>b.fans-a.fans,changed=new Map(),gone=new Map();
 for(const [role,old] of [['Artiste',s.npcs.filter(isPopstar1Artist)],['Actor',s.npcs.filter(n=>n.role==='Actor'&&!n.celebId)]]){
  if(!old.length)continue;
  const taken=new Set(s.npcs.map(n=>n.celebId).filter(Boolean));
  const fresh=ROSTER_NPCS.filter(x=>x.role===role&&!taken.has(x.c.id)).map(({c})=>rosterNPC(c,role,0,()=>rng(s),'')).sort(byFans);
  const keep=[...old].sort((a,b)=>touched(b)-touched(a)||byFans(a,b)).slice(0,fresh.length).sort(byFans);
  keep.forEach((n,i)=>{const f=fresh[i];Object.assign(n,{celebId:f.celebId,name:f.name,grade:f.grade,age:f.age,pronoun:f.pronoun,genre:f.genre,country:f.country,fans:f.fans,awards:f.awards,nominations:f.nominations});changed.set(n.id,n);});
  const kept=new Set(keep.map(n=>n.id));
  old.filter(n=>!kept.has(n.id)).sort(byFans).forEach((n,i)=>{if(keep.length)gone.set(n.id,keep[i%keep.length]);});
  s.npcs=s.npcs.filter(n=>n.role!==role||kept.has(n.id)||!old.includes(n));
 }
 if(!changed.size)return;
 s.contracts=s.contracts.filter(c=>!gone.has(c.npcId));
 for(const p of [...s.packages.unreleased,...s.packages.released,...s.npcPackages.produced,...s.npcPackages.released])
  p.collaborators=(p.collaborators||[]).map(c=>changed.has(c.id)?{...c,...snap(changed.get(c.id))}:gone.has(c.id)?snap(gone.get(c.id)):c);
 if(s.music)delete s.music.artistChart;
}
export function createClassicGame({name='Player',seed=Date.now(),startDate,genre='Pop'}={}){
 const s={mode:'classic',version:CLASSIC_VERSION,status:'active',rng:seed>>>0,nextId:1,week:0,day:0,
  date:(startDate?new Date(startDate):new Date()).toISOString(),
  player:{name:String(name||'Player').trim()||'Player',age:20,money:10000,quality:2,genre},
  energy:{current:100,max:100},genre:{last:genre,unlocked:[genre],counts:{Rap:0,'R&B':0,Country:0,Latin:0,'K-Pop':0}},
  packages:{unreleased:[],released:[]},npcPackages:{produced:[],released:[]},
  contracts:[],
  artistBoard:[],reports:[],lastReport:null,feed:[]};
 s.npcs=makeNPCs(s);
 s.npcPackages.released=initialNPCPackages(s);
 reviewCatalog(s);
 ensureCareer(s);
 ensureSocial(s);
 ensureApps(s);
 ensureLifestyle(s);
 ensureStar(s);
 ensureSocials(s);
 ensureTravel(s);
 ensureMarket(s);
 seedMarket(s);
 rankMarket(s,s.week);
 buildCharts(s,false);
 return s;
}
export function normalizeClassic(raw){
 if(!raw||raw.mode!=='classic')fail('This is not a Classic career.');
 if(raw.version!==CLASSIC_VERSION||!raw.player||!raw.packages)fail('This Classic save is from an older version.');
 const s=raw;
 delete s.promotion; // Old saves: the Promotions (TV and radio shows) screen was removed.
 delete s.job; // jobs.com was removed; drop the old job from earlier saves.
 s.contracts=s.contracts||[];s.reports=s.reports||[];s.feed=s.feed||[];s.artistBoard=s.artistBoard||[];
 ensureCareer(s);
 ensureSocial(s);
 ensureApps(s);
 ensureLifestyle(s);
 ensureStar(s);
 ensureSocials(s);
 ensureTravel(s);
 ensureMarket(s);
 adoptRoster(s);
 regenreRoster(s);
 reviewCatalog(s);
 if(!s.music?.artistChart)buildCharts(s,false);
 return s;
}
export function setClassicName(s,name){const n=String(name||'').trim();if(n)s.player.name=n;}

// ---- helpers ----
const active=s=>{if(s.status!=='active')fail('This career has ended.');};
function spendEnergy(s,amount,what){if(s.energy.current<amount)fail(`Not enough energy${what?` to ${what}`:''}. You need ${amount}.`);s.energy.current=Math.max(0,s.energy.current-amount);}
function spendMoney(s,amount){if(amount>0&&s.player.money<amount)fail(s.player.money<0?`You're ${money(-s.player.money)} in debt. You need ${money(amount)} on top of that.`:`You need ${money(amount)}.`);s.player.money-=amount;}
const allPlayer=s=>[...s.packages.unreleased,...s.packages.released];
export const findPackage=(s,id)=>allPlayer(s).find(p=>p.id===id);
const getPackage=(s,id)=>findPackage(s,id)||fail('That project no longer exists.');
const unreleased=(s,id)=>{const p=getPackage(s,id);if(p.isReleased)fail('It has already been released.');return p;};
export const findNPC=(s,id)=>s.npcs.find(n=>n.id===Number(id));
export const relationshipScore=npc=>(npc.relationship||[]).reduce((t,r)=>t+(r.change==='positive'?10:r.change==='negative'?-10:0),0);
function note(s,text){s.feed.unshift({week:s.week,text});s.feed.length=Math.min(s.feed.length,30);}
export function classicStatus(s){return {name:s.player.name,age:s.player.age,money:s.player.money,...marketStatus(s),energy:s.energy.current,maxEnergy:energyMax(s),date:s.date,week:s.week};}

// ---- Create Song (createTrack.tsx) ----
export function createTrack(s,name,genre=s.genre.last){
 active(s);const title=String(name||'').trim();if(!title)fail('Please name your track.');
 if(!s.genre.unlocked.includes(genre))fail(`${genre} is locked.`);
 spendEnergy(s,ENERGY.createTrack,'record a track');
 const p=blankPackage(s,'Studio Recording',title);
 Object.assign(p,{salesMultiplier:1.2,priceMultiplier:.02,totalFutureSales:Math.floor(rng(s)*10000),genre});
 s.genre.last=genre;s.packages.unreleased.push(p);
 return p;
}
export const suggestSongName=s=>withNames(s,()=>generateSongName());
export const suggestTourName=s=>withNames(s,()=>generateTourName());

// ---- collaborators (CollaboratorSelectionScreen.tsx) ----
const hasMatchingContract=(s,npc,p)=>{const c=s.contracts.find(x=>x.npcId===npc.id);return !!c&&c.options.some(o=>o.name.toLowerCase().includes(p.type.toLowerCase()));};
// A collaborator's fee is about a cent per fan: a verse from an S-list star (60–120M fans) runs about $1M, an A-lister
// $200K–$600K, a B-lister $60K–$200K and a D-lister a few thousand, close to what real features cost. (EP1 charged
// 18% of their fans, so S-list verses ran $10M–$27M.) With no project yet (a studio booking), `type` stands in for it.
export const FEE_PER_FAN=.01,FEE_CAP=2000000;
/** The royalty a new collaborator asks for by default, in percent (EP1 started at 20%). */
export const DEFAULT_ROYALTY=5;
export function collaboratorPrice(s,pkgId,npcId,royalty=DEFAULT_ROYALTY,type){
 const p=pkgId?getPackage(s,pkgId):{type},npc=findNPC(s,npcId)||fail('Unknown collaborator.');
 if(hasMatchingContract(s,npc,p))return {cost:ENERGY.contractCollaborator,isEnergy:true};
 let base=Math.min(npc.fans*FEE_PER_FAN,FEE_CAP);
 const ratio=npc.fans/Math.max(audience(s),1);
 base*=1+(ratio>1.5?.35:ratio>1?.2:ratio<.5?-.15:0);
 const score=Math.max(-99,Math.min(99,relationshipScore(npc)));
 base*=1+Math.max(-.25,Math.min(.15,-.25*(score/99)));
 base*=1-(royalty/100)*.35;
 return {cost:Math.round(base),isEnergy:false};
}
export function collaboratorChoices(s,pkgId,role=null,query=''){
 const p=getPackage(s,pkgId),q=String(query).toLowerCase();
 return s.npcs.filter(n=>!p.collaborators.some(c=>c.id===n.id)&&(!role||n.role===role)&&n.name.toLowerCase().includes(q))
  .sort((a,b)=>relationshipScore(b)-relationshipScore(a)||b.fans-a.fans);
}
const PER_COLLABORATOR={'Studio Recording':ENERGY.trackCollaborator,'Video Shoots':ENERGY.videoCollaborator,'Promotional Tours':ENERGY.tourCollaborator,Album:0};
// picks: [{npcId, royalty}] with royalty 1–50%.
export function addCollaborators(s,pkgId,picks,{energyEach}={}){
 active(s);const p=getPackage(s,pkgId);
 if(p.type==='Album')fail('Albums take their collaborators from their songs.');
 const fresh=picks.map(x=>({npc:findNPC(s,x.npcId),royalty:Math.max(1,Math.min(50,Math.round(Number(x.royalty)||DEFAULT_ROYALTY)))})).filter(x=>x.npc&&!p.collaborators.some(c=>c.id===x.npc.id));
 if(!fresh.length)fail('No new collaborators selected.');
 let cash=0,contractEnergy=0;
 for(const x of fresh){const price=collaboratorPrice(s,pkgId,x.npc.id,x.royalty);if(price.isEnergy)contractEnergy+=price.cost;else cash+=price.cost;}
 const energy=contractEnergy+(energyEach??PER_COLLABORATOR[p.type]??0)*fresh.length;
 const share=p.playerPercentage-fresh.reduce((t,x)=>t+x.royalty,0);
 if(share<0)fail('Total royalties would exceed 100%.');
 if(s.energy.current<energy)fail(`Not enough energy. You need ${energy}.`);
 if(s.player.money<cash)fail(`You need ${money(cash)}.`);
 s.player.money-=cash;s.energy.current-=energy;
 for(const x of fresh){p.collaborators.push(snap(x.npc));p.royalties[x.npc.id]=x.royalty;
  const g=x.npc.genre;if(g&&g!=='Pop'&&!s.genre.unlocked.includes(g)&&(g in s.genre.counts||GENRES.includes(g))){s.genre.counts[g]=(s.genre.counts[g]||0)+1;if(s.genre.counts[g]>=3){s.genre.unlocked.push(g);note(s,`${g} unlocked after three collaborations.`);}}}
 p.playerPercentage=share;
 return {cost:cash,energy,playerPercentage:share};
}
export function removeCollaborator(s,pkgId,npcId){
 active(s);const p=getPackage(s,pkgId);
 p.collaborators=p.collaborators.filter(c=>c.id!==Number(npcId));
 if(p.royalties[npcId]){p.playerPercentage+=p.royalties[npcId];delete p.royalties[npcId];}
 s.energy.current=Math.max(0,s.energy.current-ENERGY.removeCollaborator);
}

// ---- track actions (trackActions/[id].tsx) ----
// The recipe rolls (base, crew, bonus, Gracefulness) are EP1's and they set the record's real quality (`craft`), which
// drives sales. What critics publish about it comes from classic-metacritic.js, on Metacritic's realistic scale.
export function metacriticScores(s,collaborators,bonus=0,key=`w${s.week}:${s.rng}`){
 const crew=collaborators.filter(c=>c.role!=='Artiste').length;
 const a=Math.floor(rng(s)*18)+45,c=Math.floor(rng(s)*18)+45;
 const ab=crew*(Math.floor(rng(s)*8)+8),cb=crew*(Math.floor(rng(s)*8)+8);
 const sq=s.star?(starLevel(s,'starQuality')-1)*2:0;
 const ra=a+ab+bonus+sq,rc=c+cb+bonus+sq;
 return playerReception(s,'Studio Recording',(ra+rc)/2,(Math.min(100,ra)+Math.min(100,rc))/2,key);
}
/** Reviews for one of your releases: `raw` sets what critics hear, `craft` (capped as EP1 capped it) what sells. */
function playerReception(s,kind,raw,craft,key){
 let fans=0;try{fans=audience(s)||0;}catch{}
 return {...publishScores(raw,{kind,fans,key}),craft:Math.round(craft*10)/10};
}
/** Reviews for every song and album that came out before Metacritic followed real scoring: the launch catalogue
 * (which had no scores) and releases in older saves (which used EP1's inflated ones). Sales don't move: each keeps
 * the quality it sold on. Uses its own seeded rolls, never the game's. */
export function reviewCatalog(s){
 const all=[...s.packages.unreleased,...s.packages.released,...s.npcPackages.produced,...s.npcPackages.released];
 for(const p of all){
  if(p.metaV===2||(p.type!=='Album'&&p.type!=='Studio Recording'))continue;
  const legacy=p.criticScore!=null||p.audienceScore!=null;
  if(!legacy&&!p.isReleased)continue;
  const lead=p.collaborators?.[0],fans=p.isPlayerPackage?(()=>{try{return audience(s)||0;}catch{return 0;}})():lead?.fans||0;
  let heard,craft;
  if(legacy){craft=craftOf(p);heard=craft;}
  else{
   // The launch catalogue sold as an average record (quality() reads a missing score as 55), so it keeps that;
   // critics hear EP1's NPC roll for the act, as if it had come out in-game.
   const r=mcSeeded(mcHash(`cat:${p.id}`)),scale=Math.min(fans/1e8,1),b1=60+scale*20,b2=40+scale*40;
   heard=(b1+Math.min(20,100-b1)*r()*(.5+scale*.5)+b2+Math.min(20,100-b2)*r()*(.5+scale*.5))/2;craft=55;
  }
  Object.assign(p,publishScores(heard,{kind:p.type,fans,key:p.id}),{craft});
 }
}
function releasePackage(s,p){
 s.packages.unreleased=s.packages.unreleased.filter(x=>x.id!==p.id);
 Object.assign(p,{isReleased:true,weeksOut:0,weeklySales:[],possibleWeeklySales:0,releaseDate:s.date,releaseWeek:s.week,currentPosition:500});delete p.releaseOn;
 labelOnRelease(s,p);
 s.packages.released.push(p);
 onRelease(s,p);
}
export function releaseTrack(s,id){
 active(s);const p=unreleased(s,id);if(p.type!=='Studio Recording')fail('Not a track.');ready(s,p,'You can release it');
 Object.assign(p,{hype:(p.hype||0)+50,isSingle:true},metacriticScores(s,p.collaborators,p.metacriticBonus||0,p.id));
 releasePackage(s,p);note(s,`“${p.name}” is out now.`);return p;
}
export function renamePackage(s,id,name){const t=String(name||'').trim();if(!t)fail('Enter a title.');getPackage(s,id).name=t;}
export function setGenre(s,id,genre){if(!s.genre.unlocked.includes(genre))fail(`${genre} is locked.`);const p=getPackage(s,id);p.genre=genre;s.genre.last=genre;}
// EP1 does not refund tour rent when a tour is deleted.
export function deletePackage(s,id){
 unreleased(s,id);
 s.packages.unreleased=s.packages.unreleased.filter(x=>x.id!==id);
 for(const x of s.packages.unreleased)if(x.type==='Album')x.childPackageIds=x.childPackageIds.filter(c=>c!==id);
}
export const albumsForTrack=(s,trackId)=>s.packages.unreleased.filter(p=>p.type==='Album'&&!p.childPackageIds.includes(trackId));
export function addToAlbum(s,trackId,albumId){
 const t=getPackage(s,trackId),a=unreleased(s,albumId);if(t.type!=='Studio Recording'||a.type!=='Album')fail('Pick a track and an album.');
 if(!a.childPackageIds.includes(t.id))a.childPackageIds.push(t.id);
 for(const c of t.collaborators)if(!a.collaborators.some(x=>x.id===c.id))a.collaborators.push(c);
}

// ---- marketing campaigns (MarketingForPackage.tsx) ----
// Classic's own campaign: performing a released song on TV gives it word of mouth (buzz), sized by your audience and the
// song's quality. It replaced the old Promotions screen's "Perform a release".
export const TV_PERFORMANCE={id:17,name:'Live TV Performance',description:'Perform the song on a TV show. Viewers spread the word: guaranteed extra streams that can snowball, and your Momentum rises.',energyCost:30,hypeBump:0,moneyCost:20000,releaseType:['post-release'],for:['Studio Recording'],buzz:true,
 reporterExplainers:['{playerName} performed it live on TV and the clip is everywhere.','A live TV performance from {playerName} has viewers searching for the song.','{playerName} won the room over on live TV.']};
const CAMPAIGNS=[...MARKETING_CAMPAIGNS,TV_PERFORMANCE];
export const tvPerformanceStreams=(s,p)=>p?.sales?Math.round(Math.max(20000,audience(s)*.15)*(.5+marketQuality(p))):0;
const campaignEffect=(s,p,c)=>c.buzz?`About ${Math.round(tvPerformanceStreams(s,p)).toLocaleString('en-US')} extra streams · Momentum up`:pushEffect(p,c.hypeBump);
export function campaigns(s,pkgId,tab='all'){
 const p=getPackage(s,pkgId);
 return CAMPAIGNS.filter(c=>(!c.for||c.for.includes(p.type))&&(tab==='all'||c.releaseType.includes(tab))).map(c=>({...c,done:(p.hypeIds||[]).includes(c.id),effect:campaignEffect(s,p,c)}));
}
export function runCampaign(s,pkgId,campaignId){
 active(s);const p=getPackage(s,pkgId),c=CAMPAIGNS.find(x=>x.id===Number(campaignId))||fail('Unknown campaign.');
 if(s.energy.current<c.energyCost)fail("You don't have enough energy to launch this campaign.");
 if(s.player.money<c.moneyCost)fail("You don't have enough money to launch this campaign.");
 if((p.hypeIds||[]).includes(c.id))fail("You've already run this campaign for this release.");
 if(p.isReleased&&!c.releaseType.includes('post-release'))fail(`${c.name} only works before release.`);
 if(!p.isReleased&&!c.releaseType.includes('pre-release'))fail(`${c.name} only works after release.`);
 if(c.for&&!c.for.includes(p.type))fail(`${c.name} isn't available for this release.`);
 const effect=campaignEffect(s,p,c);
 // addBuzz also counts a viral moment, which lifts Momentum at the end of the week.
 const streams=c.buzz?tvPerformanceStreams(s,p):0;if(streams)addBuzz(s,p,'tv',streams,'You performed it live on TV');
 p.hype=(p.hype||0)+c.hypeBump;p.hypeIds=[...(p.hypeIds||[]),c.id];
 for(const childId of p.childPackageIds||[]){const child=findPackage(s,childId);if(child){child.hype=(child.hype||0)+Math.floor(c.hypeBump*.5);child.hypeIds=[...(child.hypeIds||[]),c.id];}}
 s.energy.current-=c.energyCost;s.player.money-=c.moneyCost;
 const line=pick(s,c.reporterExplainers?.length?c.reporterExplainers:[`${s.player.name} launched ${c.name}.`]).replace(/\{playerName\}/g,s.player.name);
 note(s,line);return {hype:p.hype,line,effect,streams};
}

// ---- Create Album (createAlbum.tsx / albumActions) ----
export const albumCandidates=s=>s.packages.unreleased.filter(p=>p.type==='Studio Recording');
// Rollouts (classic-studio.js): a surprise drop lands all at once; singles first builds on songs fans already know.
export function albumRolloutHype(s,a,children){
 const out=children.filter(c=>c.isReleased).length,lead=findPackage(s,a.leadSingleId);
 return (a.rollout==='surprise'?120:a.rollout==='singles'?40*Math.min(4,out):40)+(lead?.isReleased?50:0);
}
export function createAlbum(s,name,trackIds,{allowReleased=false}={}){
 active(s);const title=String(name||'').trim();if(!title)fail('Please name your album.');
 const pool=allowReleased?allPlayer(s):s.packages.unreleased;
 const tracks=trackIds.map(id=>pool.find(p=>p.id===id&&p.type==='Studio Recording')).filter(Boolean);
 if(tracks.length<2)fail(allowReleased?'Select at least 2 songs.':'Select at least 2 unreleased tracks.');
 spendEnergy(s,ENERGY.createAlbum,'create an album');
 const p=blankPackage(s,'Album',title);
 const collaborators=[];for(const t of tracks)for(const c of t.collaborators)if(!collaborators.some(x=>x.id===c.id))collaborators.push(c);
 Object.assign(p,{salesMultiplier:.8,priceMultiplier:.3,totalFutureSales:Math.floor(rng(s)*50000),childPackageIds:tracks.map(t=>t.id),collaborators});
 s.packages.unreleased.push(p);return p;
}
/** Why an unreleased album can't come out yet, or null. The album page shows it and greys out Release,
 * so a booking is never refused for something the player can still fix (a single, a song still recording). */
export function albumReleaseBlock(s,a){
 if(!a||a.type!=='Album'||a.isReleased)return null;
 const children=a.childPackageIds.map(c=>findPackage(s,c)).filter(Boolean);
 if(!children.length)return 'Add songs to this album first.';
 const wait=children.filter(c=>!c.isReleased&&weeksLeft(s,c)).sort((x,y)=>weeksLeft(s,y)-weeksLeft(s,x))[0];
 if(wait){const w=weeksLeft(s,wait);return `“${wait.name}” is still in the studio. The album can come out in ${w} week${w>1?'s':''}.`;}
 if(a.rollout==='singles'&&!children.some(c=>c.isReleased))return 'Singles first: release a single from this album before the album itself.';
 return null;
}
export function releaseAlbum(s,id){
 active(s);const a=unreleased(s,id);if(a.type!=='Album')fail('Not an album.');
 const children=a.childPackageIds.map(c=>findPackage(s,c)).filter(Boolean);
 const block=albumReleaseBlock(s,a);if(block)fail(block);
 // A song already out keeps its reviews; one coming out with the album is reviewed now. The album's quality is its
 // songs' average plus how well it holds together (EP1's 0 to 24 roll and the album shape from classic-studio.js).
 const scores=children.map(c=>c.isReleased?{craft:craftOf(c)}:metacriticScores(s,c.collaborators,0,c.id));
 const avg=scores.reduce((t,x)=>t+x.craft,0)/scores.length,bonus=Math.max(0,Math.floor(rng(s)*25)+(a.albumBonus||0));
 // Critics hear the album mostly through its songs: the cohesion roll moves sales fully but the Metascore less, so
 // an album of weak songs can't review far above them.
 Object.assign(a,playerReception(s,'Album',avg+bonus*.4,Math.min(100,avg+bonus),a.id));
 // A rollout booked in classic-studio.js adds its hype on release day.
 if(a.rollout)a.hype=(a.hype||0)+albumRolloutHype(s,a,children);
 releasePackage(s,a);
 // Critics publish over the next weeks: Pitchfork about a week out, the Metascore once enough reviews are in.
 scheduleReviews(s,a);
 children.forEach((c,i)=>{if(!c.isReleased){Object.assign(c,scores[i]);releasePackage(s,c);}});
 note(s,`The album “${a.name}” is out now.`);return a;
}

// ---- music videos (VideoCreation.tsx / videoActions) ----
export const videoCandidates=s=>allPlayer(s).filter(p=>p.type==='Studio Recording');
export function createVideo(s,trackId){
 active(s);const t=getPackage(s,trackId);if(t.type!=='Studio Recording')fail('Pick a track.');ready(s,t,'You can shoot a video');
 spendEnergy(s,ENERGY.createVideo,'shoot a video');
 const p=blankPackage(s,'Video Shoots',`${t.name} (Official Video)`);
 Object.assign(p,{salesMultiplier:1.3,priceMultiplier:.02,totalFutureSales:Math.floor(rng(s)*5000)+1000,hype:Math.floor(rng(s)*10)+5,collaborators:[...t.collaborators],royalties:{...t.royalties},childPackageIds:[t.id],playerPercentage:t.playerPercentage,genre:t.genre});
 s.packages.unreleased.push(p);return p;
}
export function releaseVideo(s,id){
 active(s);const p=unreleased(s,id);if(p.type!=='Video Shoots')fail('Not a video.');ready(s,p,'It can premiere');
 p.hype=(p.hype||0)+30;
 // A booked video (classic-studio.js) can go viral: more likely when your Momentum is hot.
 if(p.viralChance&&rng(s)<p.viralChance*Math.max(.5,marketStatus(s).momentum?.value??1)){p.viral=true;p.hype+=250;p.videoQuality=(p.videoQuality||1)*1.6;}
 releasePackage(s,p);note(s,p.viral?`“${p.name}” is going viral!`:`“${p.name}” premiered.`);return p;
}

// ---- tours (createTour.tsx / venueSelectionModal / tourActions) ----
export function venueFit(s,v){
 const r=VENUE_REACH[v.type],reach=audience(s);
 return reach>=r.optimal?'Perfect':reach>=r.min?'Good':reach>=r.min*.5?'Challenging':'Risky';
}
// Popstar 2 campaign booking (Performances.tsx): up to 8 stops, a designed stage, ticket and merch tiers, a setlist and an opening date.
export const TOUR_MAX_STOPS=8;
// Tours were the money farm: several at once, back to back, to crowds that never tired, and the whole gross was yours.
/** Weeks off after a tour before the next one can be booked, by your artist tier (D, C, B, A, S). */
export const TOUR_REST_WEEKS=[0,0,0,4,8];
/** A region you toured in the last `weeks` weeks buys this share of the tickets it would otherwise. */
export const TOUR_FATIGUE={weeks:12,demand:.5};
/** Your share of tickets and merch once the promoter and crew are paid. Big rooms take the biggest cut. */
export const TOUR_TAKE={club:1,theater:1,hall:1,arena:.35,stadium:.27};
export const tourTake=v=>TOUR_TAKE[v?.type]??1;
/** Why you can't book a tour right now, or null: one tour at a time, and a rest after the last one. */
export function tourBlock(s){
 const tours=allPlayer(s).filter(p=>p.type==='Promotional Tours');
 const live=tours.find(p=>!p.isFinished);
 if(live)return `You're already ${live.isReleased?'on tour':'planning a tour'} with ${live.name}. Finish it before you book another.`;
 const rest=Math.max(0,...tours.map(p=>(p.finishedWeek??-1e9)+(p.restWeeks||0)));
 const left=rest-s.week;
 return left>0?`You need a break after your last tour. You can book the next one ${left===1?'next week':`in ${left} weeks`}.`:null;
}
export const TOUR_LEAD_WEEKS=[1,2,4,8];
// Tier prices sit inside each venue's own range, so a club and a stadium charge differently for the same tier.
export const TOUR_PRICES={accessible:{name:'Accessible',share:0,demand:1.2},standard:{name:'Standard',share:.25,demand:1},premium:{name:'Premium',share:.6,demand:.65}};
export const TOUR_MERCH={none:{name:'No merch',setup:0,price:0,unitCost:0,rate:0},essentials:{name:'Tees & posters',setup:3000,price:25,unitCost:10,rate:.45},deluxe:{name:'Hoodies & bundles',setup:7000,price:55,unitCost:27,rate:.3}};
export const tierPrice=(v,tier)=>Math.round(v.minimumTicketPrice+(v.maximumTicketPrice-v.minimumTicketPrice)*(TOUR_PRICES[tier]?.share??0));
// Stage pieces are priced in thousands of dollars per show, as in the campaign's StagePlanner.
export function tourStage(design){const p=stageProduction(design||{});return {name:p.name,cost:p.cost*1000,people:p.people,quality:p.quality};}
const setlistBoost=n=>1+Math.min(3,n||0)*.05;
function tourPlan(s,{name,venueIds,ticketPrice,intensity=2,pricing,merch,stageDesign,setList,leadWeeks}){
 const title=String(name||'').trim(),ids=Array.isArray(venueIds)?venueIds:[];
 const venues=ids.map(id=>VENUES.find(v=>v.id===id)).filter(Boolean);
 const booking=pricing!==undefined||merch!==undefined||stageDesign!==undefined;
 const stage=booking?tourStage(stageDesign):null,goods=booking?TOUR_MERCH[merch||'none']:null,songs=(setList||[]).filter(id=>s.packages.released.some(p=>p.id===id&&p.type==='Studio Recording'));
 const block=tourBlock(s);
 const error=block?block:!title?'Please name your tour.':!venues.length||venues.length!==ids.length?'Select at least one venue.':new Set(ids).size!==ids.length?'Pick each venue once.':booking&&venues.length>TOUR_MAX_STOPS?`A tour holds up to ${TOUR_MAX_STOPS} stops.`:![1,2,3].includes(Number(intensity))?'Pick 1 to 3 shows a week.':booking&&!TOUR_PRICES[pricing]?'Choose a ticket tier.':booking&&!goods?'Choose your merch.':booking&&leadWeeks!==undefined&&!TOUR_LEAD_WEEKS.includes(Number(leadWeeks))?'Choose when the first show is.':(setList||[]).length>12?'A setlist holds up to 12 songs.':null;
 const rent=venues.reduce((t,v)=>t+v.rentCost,0),production=stage?venues.reduce((t,v)=>t+stageCostAt(stage,v),0):0,merchSetup=goods?venues.reduce((t,v)=>t+merchSetupAt(goods,v),0):0;
 const prices=venues.map(v=>booking?tierPrice(v,pricing):Math.max(1,Math.round(Number(ticketPrice)||venues[0].minimumTicketPrice)));
 return {error,title,venues,booking,stage,goods,songs,prices,rent,production,merchSetup,upfront:rent+production+merchSetup};
}
/** What the booking screen shows before you pay: costs and a per-stop estimate at today's demand with launch hype. */
export function tourForecast(s,draft){
 const plan=tourPlan(s,draft),demand=(TOUR_PRICES[draft.pricing]?.demand??1)*(plan.stage?.quality??1)*setlistBoost(plan.songs.length);
 const stops=plan.venues.map((v,i)=>{const price=plan.prices[i],want=showDemand(s,{venues:plan.venues,hype:100,demandBoost:demand,sales:{shows:plan.venues}},{...v,price});
  const crowd=Math.min(v.capacity,want),units=plan.goods?Math.round(crowd*plan.goods.rate):0,take=tourTake(v),merchNet=Math.round((plan.goods?units*(plan.goods.price-plan.goods.unitCost):0)*take),gross=Math.round(crowd*price*take),cost=v.rentCost+stageCostAt(plan.stage,v)+merchSetupAt(plan.goods,v);
  return {id:v.id,name:v.name,region:v.region,type:v.type,capacity:v.capacity,price,attendance:crowd,gross,take,merch:merchNet,cost,profit:gross+merchNet-cost,fit:venueFit(s,v)};});
 const error=plan.error||(s.player.money<plan.upfront?'Not enough money for the rent and production.':s.energy.current<ENERGY.createTour?`Not enough energy. You need ${ENERGY.createTour}.`:null);
 return {error,cost:plan.upfront,rent:plan.rent,production:plan.production,merchSetup:plan.merchSetup,crew:plan.stage?.people||0,stops,profit:stops.reduce((t,x)=>t+x.profit,0)};
}
export function createTour(s,draft){
 active(s);const plan=tourPlan(s,draft);if(plan.error)fail(plan.error);
 if(s.energy.current<ENERGY.createTour)fail(`Not enough energy. You need ${ENERGY.createTour}.`);
 spendMoney(s,plan.upfront);s.energy.current-=ENERGY.createTour;
 const p=blankPackage(s,'Promotional Tours',plan.title),avg=Math.round(plan.prices.reduce((a,b)=>a+b,0)/plan.prices.length);
 Object.assign(p,{salesMultiplier:1.1,priceMultiplier:.3,totalFutureSales:Math.floor(rng(s)*5000)+1000,ticketPrice:avg,tourIntensity:Number(draft.intensity??2),upfrontCost:plan.upfront,venues:plan.venues.map((v,i)=>({...v,ticketPrice:plan.prices[i],hasHappened:false,revenue:[]}))});
 if(plan.booking)Object.assign(p,{pricing:draft.pricing,merch:draft.merch||'none',merchPlan:{...plan.goods},stageDesign:{...(draft.stageDesign||{})},stage:plan.stage,leadWeeks:Number(draft.leadWeeks??1),rentCost:plan.rent,productionCost:plan.production,merchSetupCost:plan.merchSetup,demandBoost:(TOUR_PRICES[draft.pricing].demand)*plan.stage.quality});
 if(plan.songs.length)p.setList=[...plan.songs];
 s.packages.unreleased.push(p);return p;
}
export const setListChoices=s=>s.packages.released.filter(p=>p.type==='Studio Recording');
export function setSetList(s,tourId,songIds){const t=getPackage(s,tourId);if(t.type!=='Promotional Tours')fail('Not a tour.');if(songIds.length>12)fail('A setlist holds up to 12 songs.');t.setList=songIds.filter(id=>findPackage(s,id));}
export function launchTour(s,id){active(s);const p=unreleased(s,id);if(p.type!=='Promotional Tours')fail('Not a tour.');launchExtras(s,p);releasePackage(s,p);note(s,`${p.name} has launched.`);return p;}

// ---- recruit (hireNPCs.tsx / ContractModal / contractUtils) ----
export const npcWorth=(fans,options)=>fans*.2*options.reduce((t,o)=>t*o.multiplier,1);
export function royaltyValue(royalty,npcFans,playerFans){const total=playerFans+npcFans||1;return royalty/100*npcFans*.2*(playerFans/total+npcFans/total);}
export function contractTerms(s,npcId,{royalty=0,advance=0,weeks=1,options=[CONTRACT_OPTIONS[0].name]}={}){
 const npc=findNPC(s,npcId)||fail('Unknown person.'),chosen=CONTRACT_OPTIONS.filter(o=>options.includes(o.name));
 const worth=npcWorth(npc.fans,chosen),r=royaltyValue(royalty,npc.fans,audience(s)),weekly=(r+Number(advance||0))/Math.max(1,weeks);
 return {worth,royaltyValue:r,weekly,total:weekly*weeks,acceptable:weekly>=worth*.8};
}
export function signContract(s,npcId,terms){
 active(s);const npc=findNPC(s,npcId)||fail('Unknown person.');
 if(s.contracts.some(c=>c.npcId===npc.id))fail(`${npc.name} is already under contract.`);
 if(relationshipScore(npc)< -50)fail(`${npc.name} refuses to work with you.`);
 const royalty=Math.min(100,Math.max(0,Number(terms.royalty)||0)),advance=Math.max(0,Math.round(Number(terms.advance)||0)),weeks=Math.max(1,Math.round(Number(terms.weeks)||1));
 const t=contractTerms(s,npcId,{royalty,advance,weeks,options:terms.options||[]});
 if(s.player.money<advance)fail('You dont have enough money to pay the advance.');
 if(!t.acceptable){const gap=t.worth-t.weekly;fail(gap>.5*t.worth?`This offer is insulting! I'm worth ${money(t.worth)} a week- your offer doesn't reflect my value.`:gap>0?`I know my worth. Your offer needs to be closer to ${money(t.worth)} a week to interest me.`:"Almost there! Let's adjust these terms a bit more to make this work.");}
 s.player.money-=advance;
 s.contracts.push({npcId:npc.id,royalty,advance,durationWeeks:weeks,options:CONTRACT_OPTIONS.filter(o=>(terms.options||[]).includes(o.name)),signedWeek:s.week});
 note(s,`Signed ${npc.name}: ${royalty}% royalty, ${money(advance)} advance, ${weeks} weeks.`);
}
/** Reach is retired: it is your audience now (Renown floor × Momentum). Kept for older callers. */
export const calculateReach=s=>audience(s);

// ---- NPC market (npcSlice) ----
function npcMetacritic(s,npc,kind,key){
 const scale=Math.min(npc.fans/1e8,1),b1=60+scale*20,b2=40+scale*40;
 const v1=Math.min(20,100-b1)*(rng(s)*(.5+scale*.5)),v2=Math.min(20,100-b2)*(rng(s)*(.5+scale*.5));
 // EP1's two rolls still set the record's quality for sales; critics review that quality realistically.
 const craft=(Math.round(b1+v1)+Math.round(b2+v2))/2;
 return publishScores(craft,{kind,fans:npc.fans,key});
}
function produceNPCPackage(s,npc){
 const type=pick(s,NPC_PACKAGE_TYPES),pool=[...s.npcPackages.produced,...s.npcPackages.released];
 let name;
 if(type==='Video Shoots'){const songs=pool.filter(p=>p.type==='Studio Recording');const song=songs.length?pick(s,songs):null;name=song?`${song.name} (Official Music Video)`:withNames(s,()=>generateSongName())+' (Official Music Video)';}
 else name=withNames(s,()=>generateSongName());
 const p={id:`n${s.nextId++}`,type,name,isPlayerPackage:false,isReleased:false,salesMultiplier:1+(rng(s)*.5+.15),priceMultiplier:1+(rng(s)*.5+.15),collaborators:[snap(npc)],weeksOut:0,genre:npc.genre,weeklySales:[],totalSales:0,hype:0,currentPosition:500,lastPosition:null,peakPosition:500,weeksAtPeak:0,weeksOnChart:0,movement:'new',possibleWeeklySales:0,childPackageIds:[],...(type==='Album'||type==='Studio Recording'?npcMetacritic(s,npc,type,`n${s.nextId-1}`):{})};
 let candidates=s.npcs.filter(o=>o.id!==npc.id&&o.fans>=npc.fans*.7&&o.fans<=npc.fans*1.3);
 const count=Math.floor(rng(s)*3);
 if(rng(s)<.5)candidates=candidates.filter(c=>c.role!=='Artiste');
 for(let i=0;i<count&&candidates.length;i++)p.collaborators.push(snap(candidates.splice(Math.floor(rng(s)*candidates.length),1)[0]));
 if(type==='Album'){const songs=pool.filter(x=>x.type==='Studio Recording');for(let i=0,n=Math.max(3,Math.floor(rng(s)*5)+3);i<n&&songs.length;i++)p.childPackageIds.push(songs.splice(Math.floor(rng(s)*songs.length),1)[0].id);}
 s.npcPackages.produced.push(p);
}
function releaseNPCPackage(s,id){
 const i=s.npcPackages.produced.findIndex(p=>p.id===id);if(i<0)return;
 const p=s.npcPackages.produced.splice(i,1)[0];Object.assign(p,{isReleased:true,weeksOut:0,releaseWeek:s.week});
 if(p.type==='Album')for(const childId of p.childPackageIds){const j=s.npcPackages.produced.findIndex(x=>x.id===childId);if(j>=0){const c=s.npcPackages.produced.splice(j,1)[0];Object.assign(c,{isReleased:true,weeksOut:0,releaseWeek:s.week});s.npcPackages.released.push(c);}}
 scheduleReviews(s,p);
 s.npcPackages.released.push(p);
}
const contribution=(s,e)=>{let best=0;for(let i=0;i<(e.quality||1);i++)best=Math.max(best,Math.floor(rng(s)*(e.fans||0)));return best;};
function npcWeeklySales(s){
 // Songs, albums and videos run through the sales engine (classic-market.js); the rest keep EP1's roll.
 const byId=new Map(s.npcPackages.released.map(p=>[p.id,p]));
 for(const p of s.npcPackages.released){
  if(hasMarket(p))continue;
  p.weeksOut=(p.weeksOut||0)+1;
  let rolls=[];
  if(p.type==='Album'){for(const id of p.childPackageIds||[]){const c=byId.get(id);if(c)for(const x of c.collaborators)rolls.push(contribution(s,x));}}
  else rolls=p.collaborators.map(x=>contribution(s,x));
  p.possibleWeeklySales=Math.max(0,...rolls);
  const base=Math.floor(p.possibleWeeklySales*Math.max(0,1-p.weeksOut*.015)+Math.floor(rng(s)*(p.possibleWeeklySales*.3)));
  const sales=Math.floor(Math.min(Math.floor(base*(p.salesMultiplier||1)),p.possibleWeeklySales*Math.pow(.8,p.weeksOut)));
  p.weeklySales=[...p.weeklySales,sales].slice(-NPC_HISTORY);p.totalSales=(p.totalSales||0)+sales;
 }
}
function pruneNPCPackages(s){
 if(s.npcPackages.produced.length>NPC_PRODUCED_CAP)s.npcPackages.produced=s.npcPackages.produced.slice(-NPC_PRODUCED_CAP);
 const byType={};for(const p of s.npcPackages.released)(byType[p.type]||(byType[p.type]=[])).push(p);
 const remove=new Set();
 for(const [type,list] of Object.entries(byType)){
  const target=type==='Album'||type==='Studio Recording'?(list.length>300?300:list.length):(list.length>40?15:list.length);
  if(target<list.length)[...list].sort((a,b)=>last(a.weeklySales)-last(b.weeklySales)).slice(0,list.length-target).forEach(p=>remove.add(p.id));
 }
 if(remove.size)s.npcPackages.released=s.npcPackages.released.filter(p=>!remove.has(p.id));
}

// ---- player weekly sales ----
// Everything you release runs on the sales engine; Instagram posts use its postLikes.
function playerWeeklySales(s,result){
 const setList=new Set();for(const p of allPlayer(s))if(p.type==='Promotional Tours'&&!p.isFinished)for(const id of p.setList||[])setList.add(id);
 const legacy=new Map();
 for(const p of s.packages.released){
  if(hasMarket(p))continue;
  p.weeksOut+=1;
  // Instagram posts: likes from your audience and Patronage (classic-market.js postLikes).
  const sales=postLikes(s,p);
  p.weeklySales=[...p.weeklySales,sales];p.totalSales=(p.totalSales||0)+sales;
  legacy.set(p.id,sales*p.priceMultiplier);
  if(p.weeksOut===1&&p.hype>0)p.hype=Math.floor(p.hype*.25);
 }
 const market=marketWeek(s,result,{setlist:setList,showEnergy:ENERGY.tourShow});
 let income=0;
 for(const p of s.packages.released){
  const revenue=hasMarket(p)?market.get(p.id)||0:legacy.get(p.id)||0,sales=last(p.weeklySales)||0;
  // A record label deal takes its cut, and recoups its advance from yours (classic-label).
  const share=labelShare(s,p,Math.floor(revenue*(p.playerPercentage/100)),result);
  income+=share;
  result.releases.push({id:p.id,name:p.name,type:p.type,sales,revenue:share,position:p.sales?.chart?.position??null});
 }
 return income;
}

// ---- charts (packageSlice.progressAllPackages) ----
// Ranking happens in classic-market.js (rankMarket) once the week's numbers are in.
const artistLine=(s,p)=>{const lead=p.isPlayerPackage?s.player.name:p.collaborators[0]?.name||'Unknown';const feat=p.collaborators.filter((c,i)=>c.role==='Artiste'&&(p.isPlayerPackage||i>0)).map(c=>c.name);return feat.length?`${lead} ft. ${feat.slice(0,2).join(' & ')}`:lead;};
function chartRows(s,type,limit=100){
 return [...s.packages.released,...s.npcPackages.released].filter(p=>p.type===type&&p.currentPosition<=limit&&p.weeklySales.length).sort((a,b)=>a.currentPosition-b.currentPosition).map(p=>{
  const weekly=last(p.weeklySales),w=p.sales?.weeks?.at(-1)||{};
  const numbers=type==='Album'?{streams:w.streams?.total||0,sales:w.pure||0,units:w.units??weekly,pure:w.pure||0,streamUnits:w.streamUnits||0,trackUnits:w.trackUnits||0}
   :{streams:w.streams?.total??weekly,sales:w.downloads||0,downloads:w.downloads||0,radio:w.radio?.audience||0,points:w.points??weekly,units:w.points??weekly};
  return {id:p.id,rank:p.currentPosition,name:p.name,artist:artistLine(s,p),last:p.lastPosition&&p.lastPosition<=limit&&p.movement!=='new'?p.lastPosition:null,peak:p.peakPosition,weeks:p.weeksOnChart||1,movement:p.movement,owned:!!p.isPlayerPackage,...numbers,certification:p.sales?.certification||null,weeksAtOne:p.currentPosition===1?p.weeksAtPeak:undefined};
 });
}
// topArtistsChart.tsx: lifetime sales by lead artist, top 50.
function rankArtists(s){
 const prev=new Map((s.artistBoard||[]).map(a=>[a.name,a])),totals=new Map();
 for(const p of [...s.packages.released,...s.npcPackages.released]){const lead=p.isPlayerPackage?s.player.name:p.collaborators[0]?.name;if(!lead)continue;totals.set(lead,(totals.get(lead)||0)+(p.totalSales||0));}
 for(const a of prev.values())if(!totals.has(a.name))totals.set(a.name,0);
 s.artistBoard=[...totals.entries()].sort((a,b)=>b[1]-a[1]).map(([name,total],i)=>{
  const old=prev.get(name),pos=i+1;let movement,weeks=old?.weeksOnChart||0;
  if(!old||(!old.position&&!weeks)){movement='new';weeks=1;}else if(old.position>50&&weeks>0){movement='reentry';weeks++;}else{weeks++;movement=pos<old.position?'up':pos>old.position?'down':'same';}
  return {name,total,position:pos,last:old?.position||null,peak:Math.min(old?.peak||Infinity,pos),weeksOnChart:weeks,movement};
 });
 return s.artistBoard.slice(0,50).map(a=>({id:`artist:${a.name}`,rank:a.position,name:a.name,artist:a.name,last:a.last,peak:a.peak,weeks:a.weeksOnChart,movement:a.movement,owned:a.name===s.player.name,points:a.total}));
}
export function buildCharts(s,progress=true){
 const artistChart=progress||!s.music?.artistChart?rankArtists(s):s.music.artistChart;
 s.music={chart:chartRows(s,'Studio Recording'),albumChart:chartRows(s,'Album',200),artistChart,chartDay:progress?s.day:s.music?.chartDay||0};
 s.musicCatalog=allPlayer(s).filter(p=>p.type==='Studio Recording'||p.type==='Album').map(p=>({id:p.id,name:p.name,kind:p.type==='Album'?'album':'track'}));
}

// ---- Next Week (packageManager.handleNextWeek) ----
export function nextWeek(s){
 active(s);
 const result={week:s.week+1,shows:[],releases:[],sales:0,income:0,startMoney:s.player.money,startAudience:audience(s)};
 // Burnout reads the week that just ended (an empty tank, tour dates, a week off) before your energy refills.
 weekEnds(s);
 s.energy.current=energyMax(s);
 if(s.week%4===0)pruneNPCPackages(s);
 // Job pay (getPaid).
 // NPC production, release and sales.
 const makers=s.npcs.filter(n=>n.role==='Artiste'&&rng(s)<NPC_PRODUCTION_CHANCE).map(n=>n.id);
 for(const id of shuffle(s,makers).slice(0,NPC_PRODUCTION_CAP))produceNPCPackage(s,findNPC(s,id));
 const ready=s.npcPackages.produced.filter(()=>rng(s)<NPC_RELEASE_CHANCE).map(p=>p.id);
 for(const id of shuffle(s,ready).slice(0,NPC_RELEASE_CAP))releaseNPCPackage(s,id);
 npcWeeklySales(s);
 // Player sales and tour dates.
 const income=playerWeeklySales(s,result);
 s.player.money+=income;result.income=income;result.sales=result.releases.reduce((t,r)=>t+(r.type==='Promotional Tours'?0:r.sales),0);
 buildCharts(s,true);
 // Contracts count down.
 s.contracts=s.contracts.filter(c=>{if(c.durationWeeks>1){c.durationWeeks--;return true;}note(s,`${findNPC(s,c.npcId)?.name||'A'} contract has ended.`);return false;});
 // Advance the date; birthdays fall in the first week of September.
 const start=new Date(s.date);if(start.getMonth()===8&&start.getDate()<=7)s.player.age++;
 start.setDate(start.getDate()+7);s.date=start.toISOString();s.week++;s.day=s.week*7;s.music.chartDay=s.day;
 // Releases you scheduled for this week come out now, so the whole week is their release week (classic-promo.js).
 releaseScheduled(s,result);
 careerWeek(s);
 socialWeek(s,result);
 appsWeek(s,result);
 socialsWeek(s,result);
 lifestyleWeek(s,result);
 loveWeek(s,result);
 labelWeek(s,result);
 legacyWeek(s,result);
 starWeek(s,result);
 // Fantasy World's Feats: a tournament day, a pilgrimage stop or a feast night, and the Talk of the ones before.
 featsWeek(s,result);
 operationsWeek(s,result);
 // Fantasy World: the places you hold pay their tithes (classic-conquest.js).
 conquestWeek(s,result);
 // Streamer Life: your Big Stream's night and your rivals come first, so the report's stream lines carry them. Off since
 // Fortune removed bannermen (classic-stream.js BANNERMEN).
 if(BANNERMEN){bigStreamWeek(s,result);rivalWeek(s,result);streamWeek(s,result);}
 ledgerWeek(s,result);
 standingWeek(s,result);
 wellnessWeek(s,result);
 talentWeek(s,result);
 travelWeek(s,result);
 fadeWeek(s,result);
 messagesWeek(s,result);
 result.mail=s.mail.filter(m=>m.week===s.week).map(m=>m.subject);
 result.chartEntries=[...s.music.chart.filter(r=>r.owned).map(r=>({...r,chart:'Hot 100'})),...s.music.albumChart.filter(r=>r.owned).map(r=>({...r,chart:'Billboard 200'})),
  ...s.packages.released.filter(p=>p.type==='Studio Recording'&&p.sales?.chart?.bubbling).map(p=>({id:p.id,rank:p.sales.chart.bubbling,name:p.name,chart:'Bubbling Under Hot 100',points:last(p.weeklySales)||0}))];
 // New releases that missed every chart: say how far off they were, in the chart's own numbers.
 result.chartMisses=s.packages.released.filter(p=>(p.type==='Studio Recording'||p.type==='Album')&&p.weeksOut===1&&!p.sales?.chart?.position&&!p.sales?.chart?.bubbling).map(p=>{
  const album=p.type==='Album',need=album?CHART_FLOOR.billboard200:CHART_FLOOR.bubbling;
  return {id:p.id,name:p.name,chart:album?'Billboard 200':'Bubbling Under Hot 100',had:last(p.weeklySales)||0,need,unit:album?'units':'chart points'};
 });
 result.audience=audience(s);result.audienceChange=result.audience-result.startAudience;result.moneyChange=s.player.money-result.startMoney;result.debt=Math.max(0,-s.player.money);
 s.lastReport=result;s.reports=[{week:result.week,income:result.income,sales:result.sales,streams:result.streams||0,audience:result.audienceChange,momentum:s.sales.momentum.value},...s.reports].slice(0,26);
 return result;
}

// Shared with the other Classic modules.
export const internals={rng,pick,shuffle,withNames,fail,note,money,last,active,spendEnergy,spendMoney,getPackage,unreleased,releasePackage,metacriticScores,snap,relationshipScore,allPlayer,tourTake,TOUR_FATIGUE,TOUR_REST_WEEKS};

// ---- Releases (packageList.tsx) ----
export function releaseGroups(s,sort='date'){
 const released=[...s.packages.released],key=sort==='sales'?(a,b)=>(b.totalSales||0)-(a.totalSales||0):(a,b)=>(b.releaseWeek??0)-(a.releaseWeek??0);
 const albums=released.filter(p=>p.type==='Album').sort(key).map(a=>({title:a.name,album:a,items:a.childPackageIds.map(id=>findPackage(s,id)).filter(Boolean)}));
 const inAlbum=new Set(albums.flatMap(g=>g.items.map(i=>i.id)));
 return {albums,singles:released.filter(p=>p.type==='Studio Recording'&&!inAlbum.has(p.id)).sort(key),videos:released.filter(p=>p.type==='Video Shoots').sort(key),tours:released.filter(p=>p.type==='Promotional Tours').sort(key)};
}
export function salesSummary(p){
 const total=p.totalSales||0,T=p.sales?.totals;
 if(p.sales?.kind==='song')return {total,streaming:T.streams.total,pure:T.downloads,radio:T.radioAudience,certification:p.sales.certification};
 if(p.sales?.kind==='album')return {total,streaming:T.streamUnits,pure:T.pure,physical:T.physical,certification:p.sales.certification};
 return {total,streaming:Math.round(total*.003),pure:Math.round(total*.2)};
}
export const unreleasedOf=(s,type)=>s.packages.unreleased.filter(p=>p.type===type);
