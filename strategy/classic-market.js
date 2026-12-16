// Classic mode: the weekly sales and charts simulation. It fills the shapes documented in docs/classic-sales.md
// (constants in classic-sales.js, types in src/classic/sales-types.ts).
//
// The artist side:
//  - Renown floor: people who check out anything you put out. It comes from Renown XP, so it rises and never falls.
//  - Momentum: how hot you are right now (0.25 to 3). Hits and viral moments push it up; flops and gaps cool it.
//  - Audience = Renown floor × Momentum. It replaces the old Reach in every check.
//  - Core fans: the buyers (physical, first week, tickets), a share of the floor set by Gracefulness and Momentum.
// The song side:
//  - streams = audience × quality × freshness + release-week rush + buzz. Buzz is per song and snowballs when a
//    viral trigger lands (Patronage raises the odds). Outperforming your Renown pours Renown XP in.
import {internals as I,findNPC,findPackage} from './classic.js';
import {levelFor,xpForLevel,level as statLevel,luckOf,artistTier} from './classic-star.js';
import * as K from './classic-sales.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const last=a=>a&&a.length?a[a.length-1]:undefined;
// AI releases keep only what the next week needs, so saves stay small: the last weekly row (no daily
// split) and a short chart history. Your releases keep everything.
const NPC_WEEKS=1,NPC_CHART=8,NPC_METRIC=12;
// Streams per audience member in a regular week, and the release-week rush.
const STREAMS_PER_FAN=.55,RUSH=.6;
export const PLAYS_PER_LISTENER=3.5;

// ---- the artist ----
/** Renown level as a smooth number from 1 to 10 (level plus progress to the next). */
export function fameLevel(s){
 const xp=s.star?.xp?.fame||0,lv=levelFor(xp);if(lv>=10)return 10;
 const a=xpForLevel(lv),b=xpForLevel(lv+1);return lv+(xp-a)/(b-a);
}
/** Level 1 is 500 people; level 10 is 50 million. */
export const floorAt=lv=>Math.round(500*Math.pow(10,(clamp(lv,1,10)-1)*5/9));
export function levelForFloor(people){return clamp(1+Math.log10(Math.max(500,people)/500)*9/5,1,10);}
function xpForSmoothLevel(L){const lv=Math.floor(L);if(lv>=10)return xpForLevel(10);const a=xpForLevel(lv),b=xpForLevel(lv+1);return Math.round(a+(b-a)*(L-lv));}
export const fameFloor=s=>floorAt(fameLevel(s));
export const momentumOf=s=>s.sales?.momentum?.value??1;
/** Who is paying attention right now: Renown floor × Momentum. This replaces Reach. */
export const audience=s=>Math.round(fameFloor(s)*momentumOf(s));
export function coreFans(s){
 const sq=s.star?statLevel(s,'starQuality'):1;
 return Math.round(fameFloor(s)*(.03+.012*(sq-1))*(.7+.3*Math.min(2,momentumOf(s))));
}
const npcAudience=npc=>Math.round((npc?.fans||0)*(npc?.momentum||1));

function addFameXp(s,xp,result){
 if(!s.star||!(xp>0))return 0;
 const before=levelFor(s.star.xp.fame||0);s.star.xp.fame=(s.star.xp.fame||0)+Math.round(xp);
 const after=levelFor(s.star.xp.fame);
 if(after>before&&result){result.levelUps={...(result.levelUps||{}),fame:after};}
 return Math.round(xp);
}
function setMomentum(s,v){
 const m=s.sales.momentum;m.value=Math.round(clamp(v,K.MOMENTUM_RANGE.min,K.MOMENTUM_RANGE.max)*1000)/1000;
 Object.assign(m,K.momentumLabel(m.value));
}
/** Likes on one of your Instagram posts this week: your audience (Renown floor × Momentum) engages at a rate set by
 *  Patronage, artists tagged in it bring a slice of their own audience, and posts fade fast after their first week. */
export function postLikes(s,p){
 const celeb=s.star?statLevel(s,'celebrity'):1,w=Math.max(1,p.weeksOut||1);
 const engage=.02+.006*(celeb-1),tagged=(p.collaborators||[]).reduce((t,c)=>t+npcAudience(findNPC(s,c.id)||c)*.01,0);
 const fresh=Math.pow(.35,w-1),floor=w>1?.002:0,noise=.85+I.rng(s)*.3;
 return Math.round((audience(s)*engage+tagged)*Math.max(fresh,floor)*noise);
}
/** Something good happened in public (a festival set, a talk show, a viral post): Momentum rises and a little Renown XP comes in. `people` is how many it reached. */
export function boostAudience(s,people,why){
 ensureMarket(s);const a=Math.max(1,audience(s)),n=Math.max(0,Number(people)||0);if(!n)return 0;
 const lift=Math.min(.35,.25*n/a);setMomentum(s,momentumOf(s)+lift);
 addFameXp(s,Math.min(150,Math.log10(1+n/1000)*8));
 if(why)s.sales.why.push(why);
 return n;
}
/** Something cost you attention: Momentum falls by the share of your audience it lost. */
export function coolAudience(s,people,why){
 ensureMarket(s);const a=Math.max(1,audience(s)),n=Math.max(0,Number(people)||0);if(!n)return 0;
 setMomentum(s,momentumOf(s)*(1-Math.min(.5,n/a)));
 if(why)s.sales.why.push(why);
 return n;
}

// ---- a song ----
/** 0.05 to 1 from the record's real quality, `craft` (Gracefulness raises it at release). Metacritic's published
 * scores are on a different, realistic scale (classic-metacritic.js) and don't feed sales; older releases without
 * `craft` read their old scores. */
export function quality(p){
 const a=p.audienceScore,c=p.criticScore;const meta=p.craft!=null?p.craft:a!=null||c!=null?((a??c)+(c??a))/2:55;
 // A typical release (quality 55 on the recipe scale) is about average (0.45).
 return clamp((meta-30)/55,.05,1);
}
export const hypeMult=h=>1+Math.log10(1+Math.max(0,h||0)/50)*.5;
const viralOdds=h=>1+Math.min(1.5,Math.log10(1+Math.max(0,h||0)/200)*.6);
// `p.hype` is the launch push a project builds before it comes out (city promo, posts, a rollout). It is never
// shown as a number: the screens say what it does in sales terms, through these helpers.
/** How much launch push `h` multiplies an album's release-week sales (or a tour's ticket demand) by, in percent. */
export const launchBoost=h=>Math.round((hypeMult(h)-1)*100);
// The push every release gets on the day it comes out (releaseTrack, releaseVideo). It isn't marketing, so an
// unreleased song's lift is counted on top of it.
const RELEASE_DAY_PUSH={'Studio Recording':50,'Video Shoots':30};
/** A release week per audience member at push `h`: the parts of songWeek, albumWeek and videoViews that push touches. */
function releaseWeekAt(p,h){
 if(p?.type==='Album'||p?.type==='Promotional Tours')return hypeMult(h);
 const q=quality(p||{});
 if(p?.type==='Video Shoots')return .6*(.4+q)+.8*hypeMult(h);
 return STREAMS_PER_FAN*(.3+.9*q)+RUSH*hypeMult(h);
}
/** How much a project's launch push adds to its release week, in percent (unrounded), against a release with none. */
export function launchLiftExact(p,h=p?.hype||0){
 const base=RELEASE_DAY_PUSH[p?.type]||0,now=p?.isReleased?Math.max(base,h):h+base;
 return (releaseWeekAt(p,now)/releaseWeekAt(p,base)-1)*100;
}
/** The same, rounded, for the screens: "+12% release-week sales from promo". */
export const launchLift=(p,h)=>Math.round(launchLiftExact(p,h));
const pct=n=>n<.95?`${Math.max(.1,Math.round(n*10)/10)}`:`${Math.round(n)}`;
/** What adding `add` to a project's launch push does now, in words the player knows. */
export function pushEffect(p,add){
 const h=p?.hype||0,more=launchLiftExact(p,h+add)-launchLiftExact(p,h);
 if(p?.type==='Promotional Tours')return `+${pct(more)}% ticket demand`;
 if(p?.isReleased&&(p.weeksOut||0)>=1){
  if(p.type==='Studio Recording')return `+${Math.max(1,Math.round((viralOdds(h+add)/viralOdds(h)-1)*100))}% chance to catch on`;
  return 'No effect now: its release week is over';
 }
 return `+${pct(more)}% release-week sales`;
}
const kindOf=p=>p.type==='Studio Recording'?'song':p.type==='Album'?'album':p.type==='Video Shoots'?'video':p.type==='Promotional Tours'?'tour':null;
export const hasMarket=p=>!!kindOf(p);

function leadAudience(s,p){
 let a=p.isPlayerPackage?audience(s):npcAudience(findNPC(s,p.collaborators?.[0]?.id));
 const feats=(p.collaborators||[]).filter((c,i)=>c.role==='Artiste'&&(p.isPlayerPackage||i>0));
 for(const c of feats)a+=.15*npcAudience(findNPC(s,c.id)||c);
 return Math.max(50,a);
}
const coreOf=(s,p,A)=>p.isPlayerPackage?coreFans(s):Math.round(A*.025);

/** What a release with average quality would stream in week `w` for an artist with this floor and Steady momentum. */
export function expectedStreams(floor,w){return floor*STREAMS_PER_FAN*.75*Math.pow(.75,w-1)+(w===1?floor*RUSH:w===2?floor*RUSH*.25:0);}

// ---- buzz ----
const TRIGGERS=[
 {kind:'tiktok',text:'A TikTok trend took off with the song'},
 {kind:'celebrity',text:'A celebrity posted the song'},
 {kind:'tv',text:'The song was synced in a hit TV show'},
 {kind:'meme',text:'The song became a meme'},
 {kind:'playlist',text:'Added to a huge editorial playlist'},
];
/** Start or feed a song's buzz: `streams` this week, and how long it trends. */
export function addBuzz(s,p,kind,streams,text){
 if(!p.sales||p.sales.kind!=='song')return;
 const b=p.sales.buzz,n=Math.round(Math.max(0,streams));
 b.value+=n;b.trending=true;b.trendWeeks=Math.max(b.trendWeeks||0,3+Math.floor(I.rng(s)*4));
 b.growth=Math.max(b.growth||0,1.3+.5*quality(p)+I.rng(s)*.3);
 b.triggers.push({week:s.week+1,kind,text:text||TRIGGERS.find(t=>t.kind===kind)?.text||'The song caught on',streams:n});
 if(b.triggers.length>20)b.triggers.splice(0,b.triggers.length-20);
 if(p.isPlayerPackage&&s.sales)s.sales.viral=(s.sales.viral||0)+1;
}
/** The most extra streams a week a song's buzz can reach: a viral hit from nowhere tops out around 40M a week. */
export const buzzCap=A=>4e7+.5*A;
function buzzStep(s,p,A,q,w,luck){
 const b=p.sales.buzz,before=b.value;
 const chance=.012*luck*(.4+q)*viralOdds(p.hype)*(w<=12?1:.25);
 if(I.rng(s)<chance){
  const t=I.pick(s,TRIGGERS),seed=Math.pow(10,4+I.rng(s)*2.3)*(.5+q)+.1*A;
  addBuzz(s,p,t.kind,seed,t.text);
 }else if(b.trending){
  // Word of mouth grows fast while few have heard it, then saturates.
  const cap=buzzCap(A);b.value*=1+((b.growth||1.4)-1)*Math.max(0,1-b.value/cap);b.trendWeeks=(b.trendWeeks||1)-1;
  if(b.trendWeeks<=0){b.trending=false;}
 }else b.value*=.72;
 b.value=Math.min(b.value,buzzCap(A)*1.2);if(b.value<50)b.value=0;
 b.value=Math.round(b.value);
 b.trend=b.value>before*1.05?'up':b.value<before*.95?'down':'flat';
}

// ---- radio ----
function radioStep(s,p,A,q,audio,W){
 const R=p.sales.radio,prev=last(p.sales.weeks)?.radio?.byFormat||{};
 const out={audience:0,spins:0,adds:0,byFormat:{}};
 if(R.impactWeek==null||W<R.impactWeek)return out;
 const since=W-R.impactWeek,peakAt=6+Math.round(q*10);
 // Programmers play names they know, or songs nobody can avoid.
 const gate=Math.max(clamp(Math.log10(Math.max(A,1)/2e4)/3,0,1),clamp(Math.log10(Math.max(audio,1)/2e5)/2.5,0,1)),heat=clamp(.35+Math.log10(1+audio/1e6)*.35,.35,1.3);
 let stations=0;
 R.formats.forEach((f,i)=>{
  const weight=[1,.55,.35][i]??.3,max=K.RADIO_FORMAT_MAX[f]*weight,ceiling=max*Math.pow(q,1.3)*gate*heat;
  // A song already at radio before this save tracked it starts where its run would be.
  const cur=prev[f]?prev[f].audience:since>0?ceiling*(since<=peakAt?1-Math.pow(.76,since):Math.pow(.93,Math.min(30,since-peakAt))):0;
  const next=since<=peakAt?cur+(Math.max(ceiling,cur*.9)-cur)*.24:cur*(since>peakAt+20?.8:.93);
  const aud=Math.round(next<1000?0:next),st=Math.round(K.RADIO_FORMAT_STATIONS[f]*clamp(aud/(max*.6),0,1));
  out.byFormat[f]={audience:aud,spins:Math.round(aud/K.LISTENERS_PER_SPIN),stations:st};
  out.audience+=aud;out.spins+=out.byFormat[f].spins;out.adds+=Math.max(0,st-(prev[f]?.stations||0));stations+=st;
 });
 R.stations=stations;
 if(out.audience>R.peakAudience){R.peakAudience=out.audience;R.peakWeek=W;}
 R.status=since===0?'impacting':since<=peakAt?'climbing':since<=peakAt+6?'peaked':'recurrent';
 return out;
}
/** Service a song to radio: it impacts next week on its genre's formats. */
export function sendToRadio(s,id){
 const p=findPackage(s,id)||I.fail('That project no longer exists.');
 if(p.type!=='Studio Recording')I.fail('Only songs go to radio.');
 if(!p.isReleased)I.fail('Release it first.');
 ensurePackageSales(s,p);const R=p.sales.radio;if(R.impactWeek!=null)I.fail('It is already at radio.');
 Object.assign(R,{formats:K.GENRE_FORMATS[p.genre]||K.GENRE_FORMATS.Pop,impactWeek:s.week+2,status:'not serviced'});
 return R;
}

// ---- shapes on packages ----
export function ensurePackageSales(s,p){
 const kind=kindOf(p);if(!kind)return null;
 if(!p.sales||p.sales.kind!==kind)p.sales=K.emptyPackageSales(kind);
 return p.sales;
}
const splitStreams=(audio,video,youtubeShare)=>{
 const yt=audio*youtubeShare,rest=audio-yt,sp=rest*K.PLATFORM_SHARE.spotify/(K.PLATFORM_SHARE.spotify+K.PLATFORM_SHARE.aMusic),am=rest-sp;
 const spP=Math.round(sp*K.SPOTIFY_PREMIUM_SHARE),spF=Math.round(sp)-spP,amR=Math.round(am),ytR=Math.round(yt+video);
 return {spotify:{premium:spP,free:spF},aMusic:amR,youtube:ytR,premium:spP+amR,free:spF+ytR,total:spP+spF+amR+ytR};
};
const addStreams=(a,b)=>{a.spotify.premium+=b.spotify.premium;a.spotify.free+=b.spotify.free;a.aMusic+=b.aMusic;a.youtube+=b.youtube;a.premium+=b.premium;a.free+=b.free;a.total+=b.total;return a;};
function dayRows(tracking,release,{streams=0,downloads=0,pure=0,units=0,points=0}){
 const sd=K.splitDays(streams,release),dd=K.splitDays(downloads,release),pd=K.splitDays(pure,release),ud=K.splitDays(units,release),xd=K.splitDays(points,release);
 return tracking.days.map((d,i)=>({day:d.day,date:d.date,streams:sd[i],downloads:dd[i],pure:pd[i],units:ud[i],points:xd[i]}));
}
function pushWeek(p,row){if(!p.isPlayerPackage){delete row.days;delete row.tracking;}p.sales.weeks.push(row);if(!p.isPlayerPackage&&p.sales.weeks.length>NPC_WEEKS)p.sales.weeks.splice(0,p.sales.weeks.length-NPC_WEEKS);}
function pushMetric(p,v){p.weeklySales=[...(p.weeklySales||[]),v];if(!p.isPlayerPackage&&p.weeklySales.length>NPC_METRIC)p.weeklySales=p.weeklySales.slice(-NPC_METRIC);p.totalSales=(p.totalSales||0)+v;}

// ---- one week for each kind ----
function songWeek(s,p,ctx){
 const S=p.sales,w=p.weeksOut,q=quality(p),A=leadAudience(s,p),focus=p.isSingle===false?.5:1,hm=hypeMult(p.hype);
 const r=.55+.4*q,noise=.9+I.rng(s)*.2;
 let base=A*STREAMS_PER_FAN*(.3+.9*q)*Math.pow(r,w-1)*focus*noise;
 // Good songs settle into catalog: a steady share of the audience keeps playing them for years.
 base=Math.max(base,A*STREAMS_PER_FAN*(.3+.9*q)*(.04+.1*q)*focus*noise);
 const rush=w===1?A*RUSH*hm*focus:w===2?A*RUSH*.25*hm*focus:0;
 buzzStep(s,p,A,q,w,p.isPlayerPackage?ctx.luck:1);
 const lift=ctx.setlist.has(p.id)?1.12:1,video=ctx.videoViews.get(p.id)||0;
 const audio=Math.round((base+rush)*lift+S.buzz.value);
 const streams=splitStreams(audio,video,video?.12:K.PLATFORM_SHARE.youtube);
 const downloads=Math.round(streams.total*.0012+(w===1?coreOf(s,p,A)*.03*focus:0));
 const radio=radioStep(s,p,A,q,audio,ctx.W);
 const points=K.songPoints({premium:streams.premium,free:streams.free,radio:radio.audience,downloads});
 pushWeek(p,{week:ctx.W,weekOut:w,tracking:ctx.tracking,position:null,streams,downloads,radio,points,buzzStreams:S.buzz.value,videoViews:video,
  days:dayRows(ctx.tracking,w===1,{streams:streams.total,downloads,points})});
 const T=S.totals;addStreams(T.streams,streams);T.downloads+=downloads;T.radioAudience+=radio.audience;T.points+=points;
 T.certUnits=K.songCertUnits({streams:T.streams.total,downloads:T.downloads});
 pushMetric(p,points);
 const audioYt=streams.youtube-video;
 const revenue=streams.spotify.premium*K.PAYOUT.spotifyPremium+streams.spotify.free*K.PAYOUT.spotifyFree+streams.aMusic*K.PAYOUT.aMusic+audioYt*K.PAYOUT.youtube+downloads*K.PAYOUT.download;
 return {revenue,streams,downloads,radio:radio.audience,expected:p.isPlayerPackage?expectedStreams(ctx.floor,w)*focus:0,actual:audio};
}
function albumWeek(s,p,ctx){
 const S=p.sales,w=p.weeksOut,q=quality(p),A=leadAudience(s,p),core=coreOf(s,p,A),hm=hypeMult(p.hype);
 const curve=w===1?1:w===2?.12:.05*Math.pow(.85,w-3);
 const variantMult=1+.12*Math.min(4,S.variants.length);
 const physical=Math.round(core*.15*(.6+q)*variantMult*hm*curve*(.9+I.rng(s)*.2));
 const digital=Math.round(physical*.45);
 const streams=K.emptyStreams();let trackDownloads=0;
 const kids=(p.childPackageIds||[]).map(id=>ctx.byId.get(id)).filter(Boolean);
 for(const c of kids){const row=last(c.sales?.weeks);if(row&&row.week===ctx.W){addStreams(streams,row.streams);trackDownloads+=row.downloads;}}
 if(!kids.length){// AI albums whose songs are not on the market: their own streams
  const audio=A*STREAMS_PER_FAN*1.2*(.3+.9*q)*Math.pow(.55+.4*q,w-1)+(w===1?A*RUSH*hm:0);
  addStreams(streams,splitStreams(audio,0,K.PLATFORM_SHARE.youtube));trackDownloads=Math.round(audio*.001);
 }
 const variants={};
 if(physical){const names=['Standard',...S.variants.map(v=>v.name)],share=physical/names.length;names.forEach((n,i)=>variants[n]=Math.round(i===0?physical-share*(names.length-1):share));}
 const u=K.albumUnits({pure:physical+digital,trackDownloads,premium:streams.premium,free:streams.free});
 pushWeek(p,{week:ctx.W,weekOut:w,tracking:ctx.tracking,position:null,units:u.units,pure:u.pure,physical,digital,trackUnits:u.trackUnits,streamUnits:u.streamUnits,streams,trackDownloads,variants,
  days:dayRows(ctx.tracking,w===1,{streams:streams.total,downloads:trackDownloads,pure:u.pure,units:u.units})});
 const T=S.totals;T.units+=u.units;T.pure+=u.pure;T.physical+=physical;T.digital+=digital;T.trackUnits+=u.trackUnits;T.streamUnits+=u.streamUnits;
 T.certUnits+=K.albumCertUnits({pure:u.pure,trackDownloads,streams:streams.total});
 pushMetric(p,u.units);
 // Album streams pay through its songs; the album itself earns its pure sales.
 return {revenue:physical*K.PAYOUT.physical+digital*K.PAYOUT.albumDownload,pure:u.pure};
}
function videoViews(s,p,byId){
 const w=p.weeksOut,song=byId.get(p.childPackageIds?.[0]),q=quality(song||p),A=leadAudience(s,p);
 const buzz=song?.sales?.buzz?.value||0;
 return Math.round((A*.6*(.4+q)*Math.pow(.7,w-1)+.25*buzz+(w===1?A*.8*hypeMult(p.hype):0))*(p.videoQuality||1));
}
function videoWeek(s,p,ctx,views){
 const S=p.sales,w=p.weeksOut;
 if(w===1)S.views24h=Math.round(views*.38);
 pushWeek(p,{week:ctx.W,weekOut:w,tracking:ctx.tracking,position:null,views,days:dayRows(ctx.tracking,w===1,{streams:views})});
 S.totals.views+=views;pushMetric(p,views);
 return {revenue:views*K.PAYOUT.youtube};
}

// ---- tours: tickets on sale from launch, sold week by week ----
const REGION_WEIGHT={'North America':.4,UK:.12,Europe:.18,Asia:.12,'South America':.08,Australia:.05,Africa:.03,'Middle East':.02};
function tourShows(s,p){
 const per=Math.max(1,p.tourIntensity||1),done=(p.venues||[]).filter(v=>v.hasHappened).length;
 const start=(p.releaseWeek??s.week)+Math.max(1,p.leadWeeks||1);
 return (p.venues||[]).map((v,i)=>({id:v.id,venue:v.name,city:v.city||v.region,region:v.region,type:v.type,capacity:v.capacity,price:Math.round(Math.min(v.ticketPrice||p.ticketPrice||v.minimumTicketPrice,v.maximumTicketPrice*3)),
  week:v.hasHappened?(p.releaseWeek??s.week):start+Math.floor((i-done)/per)+(i<done?0:0),status:v.hasHappened?'played':'on sale',sold:v.hasHappened?(v.attendance||0):0,gross:v.hasHappened?(v.gross||0):0,history:[]}));
}
function priceFactor(price,v){
 if(price>v.maximumTicketPrice){const r=(price-v.maximumTicketPrice)/v.maximumTicketPrice;return r>5?.001:r>2?Math.max(.01,1-r*.95):Math.max(.05,1-r*.75);}
 if(price<v.minimumTicketPrice)return Math.min(1.15,1+(v.minimumTicketPrice-price)/v.minimumTicketPrice*.3);
 return 1;
}
/** Tickets a show would sell in total at today's demand. */
export function showDemand(s,p,show){
 const v=(p.venues||[]).find(x=>x.id===show.id)||show,inRegion=p.sales.shows.filter(x=>x.region===show.region).length||1;
 // Tours booked with the Popstar 2 flow carry their ticket tier and stage quality; a fuller setlist draws a little more.
 const boost=(p.demandBoost||1)*(p.demandBoost?1+Math.min(3,(p.setList||[]).length)*.05:1);
 const base=(coreFans(s)*.35+audience(s)*.004)*(REGION_WEIGHT[show.region]??.1)*hypeMult(p.hype)*boost/Math.sqrt(inRegion);
 return Math.round(base*priceFactor(show.price,v)*regionFatigue(s,p,show.region));
}
/** Crowds that saw you on another tour in the last few weeks don't all come back yet (TOUR_FATIGUE). */
export function regionFatigue(s,p,region){
 const F=I.TOUR_FATIGUE;if(!F)return 1;
 const recent=I.allPlayer(s).some(q=>q.type==='Promotional Tours'&&q!==p&&(!p?.id||q.id!==p.id)&&(q.venues||[]).some(v=>v.region===region&&v.playedWeek!=null&&s.week-v.playedWeek<F.weeks));
 return recent?F.demand:1;
}
function tourWeek(s,p,ctx,result){
 const S=p.sales;if(!S.shows.length)S.shows=tourShows(s,p);
 let sold=0,gross=0,played=0,merch=0,earned=0;
 for(const show of S.shows){
  if(show.status==='played')continue;
  const cap=show.capacity,want=Math.min(cap,showDemand(s,p,show)),onSaleWeeks=show.history.length;
  const step=show.week<=ctx.W?1:onSaleWeeks===0?.55:.25;
  const add=Math.max(0,Math.round((want-show.sold)*step));show.sold=Math.min(cap,show.sold+add);sold+=add;
  show.history.push({week:ctx.W,sold:show.sold});
  show.status=show.sold>=cap?'sold out':'on sale';
  if(show.week<=ctx.W){
   const v=p.venues.find(x=>x.id===show.id);
   show.gross=show.sold*show.price;show.status='played';played++;gross+=show.gross;
   // Booked merch sells a share of the crowd at its own margin; older tours keep EP1's flat take per head.
   const M=p.merchPlan,take=I.tourTake?I.tourTake(v||show):1;
   merch+=Math.round((M?Math.round(show.sold*M.rate)*(M.price-M.unitCost):Math.round(show.sold*Math.min(40,show.price*.25)))*take);earned+=Math.round(show.gross*take);
   s.energy.current=Math.max(0,s.energy.current-ctx.showEnergy);
   if(v){v.hasHappened=true;v.playedWeek=s.week;v.revenue=[...(v.revenue||[]),show.sold];v.attendance=show.sold;v.gross=show.gross;}
   result.shows.push({tour:p.name,venue:show.venue,crowd:show.sold,capacity:cap,revenue:show.gross,price:show.price});
  }
 }
 const T=S.totals,all=S.shows,playedShows=all.filter(x=>x.status==='played');
 T.tickets=all.reduce((t,x)=>t+x.sold,0);T.capacity=all.reduce((t,x)=>t+x.capacity,0);T.shows=all.length;T.played=playedShows.length;
 T.gross+=gross;T.merch+=merch;T.avgPrice=T.tickets?Math.round(all.reduce((t,x)=>t+x.sold*x.price,0)/T.tickets):0;
 T.selloutPct=T.capacity?Math.round(T.tickets/T.capacity*1000)/10:0;
 pushWeek(p,{week:ctx.W,weekOut:p.weeksOut,tracking:ctx.tracking,position:null,ticketsSold:sold,gross,showsPlayed:played,merch,days:dayRows(ctx.tracking,false,{units:sold})});
 if(!all.some(x=>x.status!=='played')&&!p.isFinished){p.isFinished=true;p.finishedWeek=s.week;p.restWeeks=(I.TOUR_REST_WEEKS||[])[artistTier(s)]||0;}
 return {revenue:earned+merch,gross};
}

// ---- release day ----
/** Called when anything is released: sets up its sales record, radio and the first-week projection. */
export function onRelease(s,p){
 const S=ensurePackageSales(s,p);if(!S)return;
 if(S.kind==='song'&&p.isSingle!==false&&S.radio.impactWeek==null)Object.assign(S.radio,{formats:K.GENRE_FORMATS[p.genre]||K.GENRE_FORMATS.Pop,impactWeek:s.week+2});
 if(S.kind==='tour')S.shows=tourShows(s,p);
 if(p.isPlayerPackage&&S.kind!=='tour')S.firstWeek=projectFirstWeek(s,p);
}
export function projectFirstWeek(s,p){
 const S=p.sales,tracking=K.trackingWeek(new Date(new Date(s.date).getTime()+7*864e5)),A=leadAudience(s,p),q=quality(p),hm=hypeMult(p.hype);
 let mid,metric,split;
 if(S.kind==='song'){
  const focus=p.isSingle===false?.5:1,streams=A*STREAMS_PER_FAN*(.3+.9*q)*focus+A*RUSH*hm*focus;
  mid=streams*(.6+.4*.5)+(streams*.0012+coreFans(s)*.03*focus)*K.SONG_POINTS.download;metric='points';
 }else if(S.kind==='album'){
  const kids=(p.childPackageIds||[]).map(id=>findPackage(s,id)).filter(Boolean);
  const pure=coreFans(s)*.15*(.6+q)*(1+.12*Math.min(4,S.variants.length))*hm*1.45;
  const streams=kids.reduce((t,c)=>t+A*STREAMS_PER_FAN*(.3+.9*quality(c))*(c.isSingle===false?.5:1)+A*RUSH*hm*(c.isSingle===false?.5:1),0);
  const streamUnits=streams*.62/1000+streams*.38/2500,trackUnits=streams*.0012/10;
  mid=pure+streamUnits+trackUnits;metric='units';split={pure:Math.round(pure),streamUnits:Math.round(streamUnits),trackUnits:Math.round(trackUnits)};
 }else{mid=A*.6*(.4+q)+A*.8*hm;metric='views';}
 const low=Math.round(mid*.8),high=Math.round(mid*1.2);let acc=0;
 const days=tracking.days.map((d,i)=>{acc+=K.DAY_SHAPE.release[i];return {day:d.day,date:d.date,low:Math.round(low*acc),high:Math.round(high*acc)};});
 return {metric,projected:{low,high},days,final:null,...(split?{split}:{})};
}

// ---- charts ----
const metricOf=p=>last(p.weeklySales)||0;
function recurrentOut(p,prev){return p.type==='Studio Recording'&&((p.weeksOut>K.RECURRENT.weeks&&prev>K.RECURRENT.below)||(p.weeksOut>K.RECURRENT.longWeeks&&prev>K.RECURRENT.longBelow));}
/** Ranks every chart and records positions in each release's chart run. */
export function rankMarket(s,W){
 const all=[...s.packages.released,...s.npcPackages.released],byType={};
 for(const p of all)(byType[p.type]||(byType[p.type]=[])).push(p);
 for(const [type,list] of Object.entries(byType)){
  const size=type==='Album'?K.CHART_SIZE.billboard200:type==='Video Shoots'?K.CHART_SIZE.videos:100;
  const out=p=>recurrentOut(p,p.currentPosition??500);
  // The game only simulates the top of the market, so a thin week must not hand a chart spot to a song with a few
  // hundred streams: below a floor a release ranks past the chart, however few releases are above it.
  const floors=type==='Studio Recording'?[[K.CHART_FLOOR.hot100,100],[K.CHART_FLOOR.bubbling,100+K.CHART_SIZE.bubbling]]:type==='Album'?[[K.CHART_FLOOR.billboard200,size]]:[];
  const past=floors.length?floors[floors.length-1][1]:0;
  list.sort((a,b)=>(out(a)-out(b))||metricOf(b)-metricOf(a)||(a.weeksOut??1e9)-(b.weeksOut??1e9)||String(a.id).localeCompare(String(b.id)));
  let rank=0;
  list.forEach(p=>{
   rank++;const m=metricOf(p);
   if(out(p)||m<=0)rank=Math.max(rank,past+1);
   for(const [min,limit] of floors)if(m<min&&rank<=limit)rank=limit+1;
   const pos=rank,prev=p.currentPosition??500;p.lastPosition=prev;p.currentPosition=pos;
   p.movement=p.weeksOut===1?'new':prev>100&&pos<=100?'new':prev<=100&&pos<=100?(pos<prev?'up':pos>prev?'down':'same'):prev<=100?'down':'same';
   const oldPeak=p.peakPosition||500,oldWeeks=p.weeksAtPeak||0;
   if(pos<=100){p.weeksOnChart=(p.weeksOnChart||0)+1;if(pos<=oldPeak){p.weeksAtPeak=pos===oldPeak?oldWeeks+1:1;p.peakPosition=pos;}}
   const S=p.sales;if(!S?.chart)return;
   const on=pos<=size&&metricOf(p)>0&&!out(p),row=last(S.weeks);
   if(row&&row.week===W)row.position=on?pos:null;
   const C=S.chart;C.position=on?pos:null;
   if(on){C.weeksOn++;if(C.peak==null||pos<C.peak){C.peak=pos;C.weeksAtPeak=1;}else if(pos===C.peak)C.weeksAtPeak++;}
   if(type==='Studio Recording'){
    // Bubbling Under Hot 100: the 25 songs just below it, where most breakthroughs show up first.
    const b=!on&&!out(p)&&pos>100&&pos<=100+K.CHART_SIZE.bubbling&&metricOf(p)>0?pos-100:null;
    C.bubbling=b;if(b&&(C.bubblingPeak==null||b<C.bubblingPeak))C.bubblingPeak=b;
   }
   C.history.push({week:W,position:C.position});
   if(!p.isPlayerPackage&&C.history.length>NPC_CHART)C.history.splice(0,C.history.length-NPC_CHART);
  });
 }
}

// ---- the week ----
function trackingFor(s){return K.trackingWeek(s.date);}
/**
 * Runs one tracking week for every release (yours and the AI's), pays you, ranks the charts and moves
 * Momentum, Renown XP, core fans and listeners. Called from Next Week before the date advances.
 */
export function marketWeek(s,result,{setlist=new Set(),showEnergy=30}={}){
 ensureMarket(s);
 const W=s.week+1,tracking=trackingFor(s),floor=fameFloor(s),luck=s.star?luckOf(s):1;
 s.sales.why=[];
 const all=[...s.packages.released,...s.npcPackages.released],byId=new Map(all.map(p=>[p.id,p]));
 const ctx={W,tracking,floor,luck,setlist,byId,videoViews:new Map(),showEnergy};
 for(const p of all){if(hasMarket(p)){ensurePackageSales(s,p);}}
 // Videos first, so their views feed their song's YouTube streams.
 const videoOut=new Map();
 for(const p of all)if(p.type==='Video Shoots'&&p.isReleased){p.weeksOut=(p.weeksOut||0)+1;const v=videoViews(s,p,byId);videoOut.set(p.id,v);const song=p.childPackageIds?.[0];if(song)ctx.videoViews.set(song,(ctx.videoViews.get(song)||0)+v);}
 const mine={revenue:new Map(),streams:K.emptyStreams(),downloads:0,radio:0,pure:0,perf:[]};
 const pay=(p,r)=>{if(p.isPlayerPackage)mine.revenue.set(p.id,(mine.revenue.get(p.id)||0)+r);};
 for(const p of all)if(p.type==='Studio Recording'){
  p.weeksOut=(p.weeksOut||0)+1;const r=songWeek(s,p,ctx);pay(p,r.revenue);
  if(p.isPlayerPackage){addStreams(mine.streams,r.streams);mine.downloads+=r.downloads;mine.radio+=r.radio;if(p.weeksOut<=10)mine.perf.push({p,expected:r.expected,actual:r.actual});}
  if(p.weeksOut===1&&p.hype>0)p.hype=Math.floor(p.hype*.25);
 }
 for(const p of all)if(p.type==='Album'){p.weeksOut=(p.weeksOut||0)+1;const r=albumWeek(s,p,ctx);pay(p,r.revenue);if(p.isPlayerPackage)mine.pure+=r.pure;if(p.weeksOut===1&&p.hype>0)p.hype=Math.floor(p.hype*.25);}
 for(const p of all)if(p.type==='Video Shoots'&&videoOut.has(p.id)){const r=videoWeek(s,p,ctx,videoOut.get(p.id));pay(p,r.revenue);}
 for(const p of s.packages.released)if(p.type==='Promotional Tours'){
  p.weeksOut=(p.weeksOut||0)+1;
  if(p.isFinished){pushMetric(p,0);continue;}
  const r=tourWeek(s,p,ctx,result);pay(p,r.revenue);pushMetric(p,r.gross);
 }
 rankMarket(s,W);
 for(const p of all)if(p.sales?.firstWeek&&p.weeksOut===1&&p.sales.firstWeek.final==null)p.sales.firstWeek.final=metricOf(p);
 certify(s,result,W);
 npcMomentum(s);
 const fameXp=artistWeek(s,mine,result,W);
 const listeners=updateListeners(s,W,mine.streams);
 const income=[...mine.revenue.values()].reduce((a,b)=>a+b,0);
 s.sales.weekly.push({week:W,tracking,streams:mine.streams,downloads:mine.downloads,radioAudience:mine.radio,pure:mine.pure,income:Math.round(income),momentum:momentumOf(s),fameFloor:fameFloor(s)});
 if(s.sales.weekly.length>104)s.sales.weekly.splice(0,s.sales.weekly.length-104);
 s.sales.trackingWeek=tracking;s.sales.fameFloor=fameFloor(s);s.sales.audience=audience(s);s.sales.coreFans=coreFans(s);
 Object.assign(result,{streams:mine.streams.total,radioAudience:mine.radio,downloads:mine.downloads,pureSales:mine.pure,monthlyListeners:listeners,momentum:{...s.sales.momentum,history:undefined},fameXp,why:[...s.sales.why]});
 return mine.revenue;
}
function certify(s,result,W){
 for(const p of [...s.packages.released,...s.npcPackages.released]){
  const S=p.sales;if(!S||(S.kind!=='song'&&S.kind!=='album'))continue;
  const c=K.certificationFor(S.totals.certUnits);if(!c)continue;
  const old=S.certification,rank=x=>!x?0:x.level==='Gold'?1:x.level==='Platinum'?1+x.times:100+x.times;
  if(rank(c)>rank(old)&&p.isPlayerPackage){
   const ev={id:`cert${s.nextId++}`,packageId:p.id,name:p.name,kind:S.kind,level:c.level,times:c.times,units:c.units,week:W,date:s.date};
   s.sales.certifications.push(ev);(result.certifications||(result.certifications=[])).push(ev);
   addFameXp(s,c.level==='Gold'?40:c.level==='Platinum'?80:200,result);
  }
  S.certification={level:c.level,times:c.times,units:c.units};
 }
}
function artistWeek(s,mine,result,W){
 const M=s.sales.momentum,why=s.sales.why;let xp=0;
 const active=mine.perf.filter(x=>x.expected>0);
 if(active.length){
  // The best-performing recent release sets the tone, as it does in the real world.
  const scores=active.map(x=>({p:x.p,score:Math.log2(Math.max(1,x.actual)/Math.max(1,x.expected))}));
  const best=scores.reduce((b,x)=>x.score>b.score?x:b),worst=scores.reduce((b,x)=>x.score<b.score?x:b);
  const lead=best.score>0?best:worst,perf=clamp(lead.score,-2,3);
  // One weak release cools you; it takes a long run of them (or time away) to go ice cold.
  const target=clamp(1+.3*perf,.5,K.MOMENTUM_RANGE.max);
  setMomentum(s,M.value+(target-M.value)*.3);
  if(perf>.6)why.push(`“${lead.p.name}” is beating expectations`);else if(perf<-.6)why.push(`“${lead.p.name}” is underperforming`);
  xp+=Math.min(400,25*Math.max(0,best.score));
 }else{
  const lastRelease=Math.max(-1e9,...s.packages.released.filter(p=>p.type==='Studio Recording'||p.type==='Album').map(p=>p.releaseWeek??-1e9));
  const gap=lastRelease<-1e8?0:W-lastRelease;
  const target=gap<8?1:Math.max(.45,1-(gap-8)*.02);
  setMomentum(s,M.value+(target-M.value)*.08);
  if(gap>=12&&gap%4===0)why.push(`${gap} weeks without new music`);
 }
 const viral=s.sales.viral||0;if(viral){setMomentum(s,M.value+.12*viral);why.push(viral>1?`${viral} viral moments`:'A viral moment');s.sales.viral=0;}
 // Chart milestones (once per song and threshold).
 for(const p of s.packages.released){
  const pos=p.sales?.chart?.position;if(!pos)continue;const m=p.sales.milestones||(p.sales.milestones={});
  for(const [at,gain,label] of [[40,40,'top 40'],[10,80,'top 10'],[1,150,'#1']])if(pos<=at&&!m[at]){m[at]=W;xp+=gain;why.push(`“${p.name}” reached the ${label}`);}
 }
 M.history.push({week:W,value:M.value});if(M.history.length>52)M.history.splice(0,M.history.length-52);
 M.trend=K.trendOf(M.history);
 return addFameXp(s,xp,result);
}
function npcMomentum(s){
 // AI artists heat up and cool down with how their latest releases chart.
 const heat=new Map();
 for(const p of s.npcPackages.released){if(p.type!=='Studio Recording'||p.weeksOut>8)continue;const id=p.collaborators?.[0]?.id;const pos=p.sales?.chart?.position;heat.set(id,Math.max(heat.get(id)||0,pos?(pos<=10?1.5:pos<=40?1.25:1.05):.85));}
 for(const n of s.npcs){if(n.role!=='Artiste')continue;const t=heat.get(n.id)??.9;n.momentum=Math.round(clamp((n.momentum||1)+(t-(n.momentum||1))*.15,.5,1.6)*1000)/1000;}
}
function updateListeners(s,W,streams){
 const L=s.sales.listeners,recent=[...s.sales.weekly.slice(-3).map(x=>x.streams),streams];
 const sum=k=>recent.reduce((t,x)=>t+(k==='spotify'?x.spotify.premium+x.spotify.free:x[k]),0);
 // Unique listeners over four weeks: most people play a song a few times a month (casual listeners pull the
 // average down to about 3.5 plays), and nobody counts twice beyond your whole audience.
 const per=PLAYS_PER_LISTENER,cap=Math.max(1,audience(s)*1.5);
 L.byPlatform={spotify:Math.round(sum('spotify')/per),aMusic:Math.round(sum('aMusic')/per),youtube:Math.round(sum('youtube')/per)};
 const total=L.byPlatform.spotify+L.byPlatform.aMusic+L.byPlatform.youtube;
 if(total>cap)for(const k of Object.keys(L.byPlatform))L.byPlatform[k]=Math.round(L.byPlatform[k]*cap/total);
 L.monthly=L.byPlatform.spotify+L.byPlatform.aMusic+L.byPlatform.youtube;
 L.byCity=K.listenersByCity(L.monthly,s.genre?.last||s.player.genre);
 L.history.push({week:W,monthly:L.monthly});if(L.history.length>104)L.history.splice(0,L.history.length-104);
 return L.monthly;
}

// ---- setup and old saves ----
/** Adds the sales record, and moves old saves off fans and Reach: their fans become Renown XP. */
export function ensureMarket(s){
 if(!s.sales){
  s.sales=K.emptyPlayerSales();
  const old=Number(s.player?.fans)||0;
  if(s.star&&old>0){const xp=xpForSmoothLevel(levelForFloor(old));s.star.xp.fame=Math.max(s.star.xp.fame||0,xp);}
 }
 const S=s.sales;S.why=S.why||[];S.certifications=S.certifications||[];S.weekly=S.weekly||[];
 S.momentum={...K.emptyPlayerSales().momentum,...(S.momentum||{})};
 S.listeners={...K.emptyPlayerSales().listeners,...(S.listeners||{})};
 if(s.player){delete s.player.fans;delete s.player.reach;}
 for(const p of [...(s.packages?.released||[]),...(s.npcPackages?.released||[])])if(hasMarket(p)&&!p.sales){
  ensurePackageSales(s,p);
  if(p.type==='Promotional Tours'&&!p.isFinished)p.sales.shows=tourShows(s,p);
  if(p.type==='Studio Recording'&&p.isSingle!==false&&p.isReleased)Object.assign(p.sales.radio,{formats:K.GENRE_FORMATS[p.genre]||K.GENRE_FORMATS.Pop,impactWeek:(p.releaseWeek??s.week)+2});
 }
 S.fameFloor=fameFloor(s);S.audience=audience(s);S.coreFans=coreFans(s);
 return s;
}
/** For a new game: the AI's catalogue is already out, so give it a believable current week. */
export function seedMarket(s){
 ensureMarket(s);
 const tracking=trackingFor(s),byId=new Map(s.npcPackages.released.map(p=>[p.id,p]));
 const ctx={W:s.week,tracking,floor:0,luck:1,setlist:new Set(),byId,videoViews:new Map(),showEnergy:0};
 for(const p of s.npcPackages.released){
  if(!hasMarket(p)||p.type==='Promotional Tours')continue;
  p.weeksOut=1+Math.floor(I.rng(s)*20);p.weeklySales=[];p.totalSales=0;
  if(p.type==='Studio Recording'){Object.assign(p.sales.radio,{formats:K.GENRE_FORMATS[p.genre]||K.GENRE_FORMATS.Pop,impactWeek:s.week-p.weeksOut+2});}
 }
 for(const p of s.npcPackages.released)if(p.type==='Studio Recording')songWeek(s,p,ctx);
 for(const p of s.npcPackages.released)if(p.type==='Album')albumWeek(s,p,ctx);
 for(const p of s.npcPackages.released)if(p.type==='Video Shoots')videoWeek(s,p,ctx,videoViews(s,p,byId));
}

/** Add a physical variant (signed copies, alternate cover, deluxe) to an album before release. Each one sells more copies. */
export const VARIANT_COST=5000;
export function addAlbumVariant(s,albumId,name){
 const a=findPackage(s,albumId)||I.fail('That project no longer exists.');
 if(a.type!=='Album')I.fail('Only albums have variants.');if(a.isReleased)I.fail('Add variants before release.');
 const n=String(name||'').trim()||I.fail('Name the variant.');
 a.sales=a.sales||K.emptyPackageSales('album');
 if(a.sales.variants.length>=4)I.fail('An album can have up to 4 variants.');
 if(a.sales.variants.some(v=>v.name===n))I.fail('That variant already exists.');
 I.spendMoney(s,VARIANT_COST);a.sales.variants.push({name:n,price:n.toLowerCase().includes('vinyl')?35:n.toLowerCase().includes('signed')?25:15});
 return a.sales.variants;
}

/** The numbers the player screens show: no fans, no Reach. */
export function marketStatus(s){
 ensureMarket(s);const S=s.sales;
 return {fameFloor:fameFloor(s),audience:audience(s),coreFans:coreFans(s),momentum:{value:S.momentum.value,label:S.momentum.label,icon:S.momentum.icon,trend:S.momentum.trend},monthlyListeners:S.listeners.monthly,certifications:S.certifications.length};
}

/** Set the Renown floor to about `people` with Momentum making up the rest, so audience(s) is exactly `people`. Used by old-save migration tools and tests. */
export function setAudience(s,people){
 ensureMarket(s);const n=Math.max(1,Math.round(people));
 s.star.xp.fame=xpForSmoothLevel(levelForFloor(n));
 const m=s.sales.momentum;m.value=n/fameFloor(s);Object.assign(m,K.momentumLabel(m.value));
 s.sales.audience=audience(s);return s.sales.audience;
}
