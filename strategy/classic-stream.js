// Streamer Life's core loop. There are no releases: going somewhere on the map and doing something there IS the stream.
// Every action you take in Miami goes out live on your main platform (Twitch, YouTube or Kick) and brings back what a
// stream brings: viewers, new followers (with clips spilling over to the other platform), tips and, every Next Week,
// your subs. The usual rewards still come on top: Fame / Celebrity / Star Quality XP, money and opportunities.
//
// Progression is by followers. Crossing a milestone opens new actions on the map (a move's `followers`), and some
// milestones open an event at one place for a few weeks (STREAM_EVENTS): you travel there and get that event's actions.
// The top of it is the Streamer Awards night (classic-pelicans.js) at the Arsht Center, once you're big enough to be
// invited.
//
// The rankings (Twitch, YouTube and Kick top 50) put you among the city's streamers (classic-data/vice-people.js).
// Miami's internal city id is still 'vicecity' (classic-vice.js), so saves, map art and tests keep working.
//
// On top of that: wild streams can go viral or get you suspended or in a controversy (riskRoll), events come back every
// year in their month and get bigger, and record() tracks the week's best stream, Big Stream hype and brand jobs.
// The Big Stream is classic-stream-big.js, opportunity outcomes classic-stream-deals.js, rivals classic-stream-rivals.js.
import {internals as I} from './classic.js';
import {mail} from './classic-career.js';
import {VICE_PEOPLE} from './classic-data/vice-city.js';
import {godModeAccess,GOD_FOLLOWERS} from './classic-premium.js';
import {takeFresh} from './stream-offcam.js';
import * as Moments from './stream-moments.js';

// `subPay` is what one sub pays you a week: Twitch keeps half of a sub, YouTube keeps 30% of a membership and Kick
// keeps 5%, so the same sub is worth the most on Kick. Kick's catch is that its crowd is smaller: a new channel starts
// with nobody and grows only from your own streams there (clips spill onto YouTube, not Kick).
export const PLATFORMS={
 twitch:{id:'twitch',name:'Twitch',color:'#9146FF',unit:'followers',live:'live on Twitch',subPay:2,cut:'50%'},
 youtube:{id:'youtube',name:'YouTube',color:'#FF3B3B',unit:'subscribers',live:'live on YouTube',subPay:2.4,cut:'70%'},
 kick:{id:'kick',name:'Kick',color:'#53FC18',unit:'followers',live:'live on Kick',subPay:3.6,cut:'95%'},
};
export const PLATFORM_IDS=Object.keys(PLATFORMS);
/** Where a stream's clips spill over: clip channels post Twitch and Kick streams to YouTube, and YouTube streams get
 * clipped back onto Twitch. */
export const clipsTo=on=>on==='youtube'?'twitch':'youtube';

/** Follower milestones. Each one says what it opens; the actions and events themselves carry the same numbers. */
/** Roughly everyone who watches streams: nobody gets much past this. The biggest streamer in the city has about 55M. */
export const MARKET=90e6;
export const MILESTONES=[100,1000,5000,10000,25000,50000,100000,250000,500000,1000000,5000000,10000000];

/** Events that open at one place for a few weeks when your followers cross `at`. Their actions carry `ev:<id>`.
 * `awards` events don't run on a timer: they're on during the Streamer Awards weeks every year once you're in. */
export const STREAM_EVENTS=[
 {id:'nightmarket',month:2,name:'Ultra Music Festival',place:'bayfront',at:1000,weeks:2,
  blurb:'Ultra takes over Bayfront Park for a weekend: three stages on the bay, food stalls on the lawn and a hundred thousand people who love a camera.'},
 {id:'twitchcon',month:9,name:'TwitchCon',place:'knightcenter',at:10000,weeks:3,
  blurb:'TwitchCon fills the Knight Center and the hotel above it. Booths, panels, early builds and fans everywhere.'},
 {id:'fightnight',month:7,name:'Misfits Boxing Fight Night',place:'loandepot',at:50000,weeks:2,
  blurb:'Misfits Boxing puts a ring on the infield at loanDepot park for a creator card. Weigh-ins, face-offs and a lot of talking.'},
 {id:'charitymatch',month:5,name:'Sidemen Charity Match',place:'crandon',at:100000,weeks:2,
  blurb:'The Sidemen bring their charity match to a sand pitch on Crandon Park Beach: YouTubers vs. streamers and ex-pros. The whole internet is watching.'},
 {id:'carshow',month:10,name:'Cleetus and Cars',place:'speedway',at:250000,weeks:2,
  blurb:'Cleetus McFarland brings Cleetus and Cars to the Homestead-Miami Speedway: drag passes, burnout pits and every wild build in the South. They want creators behind the wheel.'},
 {id:'worldtour',month:6,name:'The World IRL Tour',place:'mia',at:500000,weeks:3,
  blurb:'Your management booked a run of overseas IRL streams: London, Lagos, Tokyo, Rio. The flight leaves from Miami International.'},
 {id:'awards',name:'The Streamer Awards',place:'events',at:1000000,awards:true,
  blurb:'The biggest night in streaming, at the Arsht Center. Red carpet, the whole industry in one room and you, live.'},
];
const EVENTS=new Map(STREAM_EVENTS.map(e=>[e.id,e]));

export function ensureStream(s){
 const st=s.stream=s.stream||{};
 st.platform=PLATFORMS[st.platform]?st.platform:'twitch';
 st.followers=st.followers||{twitch:40,youtube:15,kick:0};
 for(const p of PLATFORM_IDS)st.followers[p]=Math.max(0,Math.round(st.followers[p]||0));
 st.streams=st.streams||0;st.peak=st.peak||0;st.hours=st.hours||0;
 st.weeks=st.weeks||{};st.years=st.years||{};st.events=st.events||{};st.milestones=st.milestones||[];
 st.ranks=st.ranks||{};st.subs=st.subs||0;
 st.weekBest=st.weekBest||{};st.duties=st.duties||[];st.heat=st.heat||0;st.allies=st.allies||[];
 return st;
}
export const totalFollowers=s=>{const st=ensureStream(s);return PLATFORM_IDS.reduce((t,p)=>t+st.followers[p],0);};
export function setPlatform(s,id){
 I.active(s);if(!PLATFORMS[id])I.fail('Pick Twitch, YouTube or Kick.');
 const c=activeContract(s);
 if(c?.exclusive&&c.platform!==id)I.fail(`You’re signed exclusive to ${PLATFORMS[c.platform].name} for ${c.until-s.week+1} more week${c.until-s.week?'s':''}.`);
 ensureStream(s).platform=id;return id;
}
export function fmt(n){
 n=Math.round(n||0);
 if(n>=1e6)return `${(n/1e6).toFixed(n>=1e7?0:1).replace(/\.0$/,'')}M`;
 if(n>=1e3)return `${(n/1e3).toFixed(n>=1e4?0:1).replace(/\.0$/,'')}K`;
 return String(n);
}

// ---- unlocks ----
/** Why a move isn't open yet, or ''. */
export function lockedBy(s,m){
 if(m.followers&&totalFollowers(s)<m.followers)return `Unlocks at ${fmt(m.followers)} followers.`;
 return '';
}
/** Is a move's event on right now? Moves with no event always are. */
export function eventOn(s,id,awardsOn=false){
 if(!id)return true;
 const e=EVENTS.get(id);if(!e)return false;
 if(e.awards)return awardsOn&&totalFollowers(s)>=e.at;
 const t=ensureStream(s).events[id];
 return !!t&&s.week>=t.from&&s.week<=t.to;
}
/** The events on now, and the next one to open, for the Live tab. */
export function eventsView(s,awardsOn=false){
 const total=totalFollowers(s);
 const st=ensureStream(s);
 const on=STREAM_EVENTS.filter(e=>eventOn(s,e.id,awardsOn)).map(e=>({...e,weeksLeft:e.awards?null:st.events[e.id].to-s.week+1,edition:e.awards?null:st.events[e.id].edition||1}));
 const next=STREAM_EVENTS.find(e=>total<e.at)||null;
 // The ones you've had, which come back every year.
 const yearly=STREAM_EVENTS.filter(e=>!e.awards&&st.events[e.id]&&!eventOn(s,e.id)).map(e=>({id:e.id,name:e.name,month:monthName(e.month),edition:(st.events[e.id].edition||1)+1}));
 return {on,next:next?{...next,need:next.at-total}:null,yearly};
}
/** What's on at a place, for the map's happenings line. */
export function happeningAt(s,pl,awardsOn=false){
 const e=STREAM_EVENTS.find(x=>x.place===pl&&eventOn(s,x.id,awardsOn));
 return e?e.name:'';
}

// ---- a stream ----
const KIT_HYPE={hype:1.35,party:1.25,dance:1.2,entrance:1.2,stormoff:1.3,flirt:1.1,extra:1.1,present:1.15,pose:1.05,deal:1,interview:1,sitdown:.9,rest:.8};
/** A stream's own dice: seeded from the save and the stream count, so they never move the game's other rolls. */
export const liveRoll=(s,tag)=>unit(`${(s.rng>>>0)}:${ensureStream(s).streams}:${s.week}:${tag}`);
/** Your level band from your followers (0-4), for the streams that don't come from a move. */
export const followerTier=s=>Math.max(0,Math.min(4,Math.floor(Math.log10(totalFollowers(s)+1))-2));
/** Is your main platform suspended right now? */
export const banned=s=>{const st=ensureStream(s);return st.banUntil!=null&&s.week<=st.banUntil;};
/** Where you go live while your main platform has you suspended: your biggest other channel. */
export function backupOf(s){const st=ensureStream(s);return PLATFORM_IDS.filter(p=>p!==st.platform).sort((a,b)=>st.followers[b]-st.followers[a])[0];}
/** Where a stream goes out: your main platform, or your biggest other one while your main has you suspended. */
export function liveOn(s){const st=ensureStream(s);return banned(s)?backupOf(s):st.platform;}

/** How a stream goes. `tier` is your level band for the move's stat (0-4), `hype` how wild the action is,
 * `draw` extra viewers someone else brings (a guest, a rival). */
export function rollStream(s,{tier=0,hype=1,draw=0}){
 const st=ensureStream(s),on=liveOn(s),main=st.followers[on];
 const luck=.6+I.rng(s)*.9;
 // Controversy draws a crowd that watches and doesn't follow; a beef does both.
 const heat=st.heat||0,beef=st.beef>0?1.4:1;
 const viewers=Math.max(3,Math.round((15+.1*Math.pow(main,.88)+30*tier*tier+draw)*hype*luck*(1+.15*heat)*beef*(banned(s)?.6:1)));
 // There are only so many people watching streams: the closer you get to the very top, the harder each follower is.
 const room=Math.max(.03,Math.pow(Math.max(0,1-totalFollowers(s)/MARKET),1.6));
 const group=st.group&&s.week<=st.group.until?1.1:1;
 // God Mode (classic-premium.js) doubles the followers every stream brings.
 const gained=Math.max(1,Math.round(viewers*(.3+I.rng(s)*.2)*(1+.06*tier)*room*(1-.12*heat)*group*(godModeAccess()?GOD_FOLLOWERS:1)));
 const clips=Math.round(gained*(.15+I.rng(s)*.15));
 const tips=Math.round(viewers*(.1+I.rng(s)*.2));
 return {viewers,gained,clips,tips};
}
/** Scales a stream's numbers (a viral clip, a loss in the ring). */
export function scaleStream(r,{viewers=1,followers=1}={}){
 return {...r,viewers:Math.max(3,Math.round(r.viewers*viewers)),gained:Math.max(1,Math.round(r.gained*followers)),clips:Math.round(r.clips*followers),tips:Math.round(r.tips*viewers)};
}
export function activeContract(s){const c=ensureStream(s).contract;return c&&s.week<=c.until?c:null;}
/** An exclusive deal with your main platform halves what your clips bring on the other one. */
const clipShare=s=>{const c=activeContract(s);return c?.exclusive?.5:1;};

/** Puts a stream on the record: followers on both platforms, the peak, the week and the year. `kind` says what kind of
 * stream it was for the Big Stream hype ('move', 'offer', 'event', 'big', 'rival'), `place` and `id` which brand job
 * it might count for. */
export function record(s,r,what,{kind='move',place='',id='',wild=false,charity=false}={}){
 const st=ensureStream(s),on=liveOn(s),other=clipsTo(on),y=new Date(s.date).getUTCFullYear();
 const clips=banned(s)?0:Math.round(r.clips*clipShare(s));
 st.followers[on]+=r.gained;st.followers[other]+=clips;
 st.streams++;st.peak=Math.max(st.peak,r.viewers);
 st.weeks[s.week]=(st.weeks[s.week]||0)+r.gained+clips;
 const best=st.weekBest[s.week];
 if(!best||r.viewers>best.viewers)st.weekBest[s.week]={viewers:r.viewers,what};
 const yr=st.years[y]||(st.years[y]={gained:0,streams:0,best:null,byPlatform:{twitch:0,youtube:0,kick:0}});
 yr.gained+=r.gained+clips;yr.streams++;yr.byPlatform[on]=(yr.byPlatform[on]||0)+r.gained;yr.byPlatform[other]=(yr.byPlatform[other]||0)+clips;
 if(!yr.best||r.viewers>yr.best.viewers)yr.best={viewers:r.viewers,what,week:s.week};
 if(!charity)s.player.money+=r.tips;
 if(st.beef>0&&kind!=='big')st.beef--;
 const notes=[];
 // Building up to your Big Stream: everything you stream before the night gets people talking about it.
 const big=st.big,building=!!big&&s.week<big.week&&kind!=='big';
 if(building)big.hype=Math.min(BIG_HYPE_MAX,(big.hype||0)+(kind==='event'?3:kind==='offer'||wild?2:1));
 // Brand jobs: a stream at the right kind of place counts.
 for(const d of st.duties){
  if(d.done>=d.need||s.week>d.until||!(DUTY_PLACES[d.cat]||[]).some(x=>x===place||x===id))continue;
  d.done++;
  if(d.done>=d.need){s.player.money+=d.bonus;notes.push(`That was the last ${DUTY_NAMES[d.cat]} stream ${d.brand} wanted. They paid the rest of the deal: ${I.money(d.bonus)}.`);}
  else notes.push(`${d.brand} counted that one: ${d.done} of ${d.need} ${DUTY_NAMES[d.cat]} streams.`);
 }
 return {platform:on,platformName:PLATFORMS[on].name,viewers:r.viewers,followers:r.gained,clips,clipsOn:PLATFORMS[other].name,tips:charity?0:r.tips,peak:st.peak===r.viewers,
  banned:on!==st.platform?PLATFORMS[st.platform].name:null,hype:building?{name:big.name,hype:big.hype,max:BIG_HYPE_MAX}:null,notes};
}
export const BIG_HYPE_MAX=12;
/** What kind of stream each brand job asks for, and the places (or actions) that count. */
export const DUTY_PLACES={
 food:['versailles','vc.home.cook'],
 irl:['bayfront','crandon','vizcaya','jungleisland','metromover','umiami','venetianpool'],
 gaming:['birdbowl','edgewater','vc.home.game-night','vc.home.react','vc.knightcenter.show-floor'],
 cars:['speedway'],
 nightlife:['club','grovehouse','yacht'],
};
export const DUTY_NAMES={food:'food',irl:'IRL',gaming:'gaming',cars:'car',nightlife:'nightlife'};

// What can happen when you do something wild live: it goes viral, or it gets you in trouble.
const VIRAL_LINES=['A clip of it hit {n} views overnight.','Every clip channel posted it. {n} views and counting.','It’s the top clip on the whole platform this week: {n} views.'];
const BAN_LINES=['{p} suspended you for a week. Chat is already spamming #Free{name}.','Someone reported it and {p} pulled your channel for a week.'];
const pickLine=(s,list,tag)=>list[Math.floor(liveRoll(s,tag)*list.length)];
/** Rolls what happens on a stream: a viral clip, a suspension or a controversy. Wild streams roll both ways. */
function riskRoll(s,hype){
 const st=ensureStream(s),wild=hype>=1.2,r=liveRoll(s,'risk'),viralAt=wild?.09:.03;
 if(r<viralAt)return {viral:true};
 const trouble=wild?Math.min(.16,.05+(hype-1.2)*.12):0;
 if(r<viralAt+trouble){
  if(hype>=1.5&&liveRoll(s,'ban')<.5&&!banned(s))return {ban:true};
  if((st.heat||0)<3)return {heat:true};
 }
 return {};
}
/** Puts a risk roll's result on the record and in the stream's notes. Called after the stream is recorded. */
function applyRisk(s,risk,r,rec){
 const st=ensureStream(s),name=String(s.player?.name||'You').replace(/\s+/g,'');
 if(risk.viral)rec.notes.unshift(pickLine(s,VIRAL_LINES,'viralline').replace('{n}',fmt(r.viewers*40)));
 if(risk.ban){
  st.banUntil=s.week+1;rec.trouble='ban';
  rec.notes.unshift(`${pickLine(s,BAN_LINES,'banline').replace('{p}',PLATFORMS[st.platform].name).replace('{name}',name)} Until then you go live on ${PLATFORMS[backupOf(s)].name}.`);
 }
 if(risk.heat){
  st.heat=Math.min(3,(st.heat||0)+1);rec.trouble='heat';
  // No note: the controversy plays as its own scene straight after the stream (stream-moments.js CONTROVERSIES).
 }
}
/** Edition of an event (1 the first year, 2 the next...). Every year it's back it's bigger. */
export const eventEdition=(s,id)=>ensureStream(s).events[id]?.edition||1;
/** Called by classic-star.js after an action in Miami: the action went out live. */
// Time off camera (stream-offcam.js) gives you something to talk about: the next stream after it draws more.
const freshFrom=s=>takeFresh(ensureStream(s),s.week);
const FRESH_LINES=['Chat wants to know where you disappeared to. {pct} more viewers than usual.','You open with what happened at {from}, off camera. Nobody leaves. {pct} more viewers.','You look rested and chat can tell. {pct} more viewers stick around.'];
const freshLine=(s,f)=>FRESH_LINES[ensureStream(s).streams%FRESH_LINES.length].replace('{pct}',`${Math.round(f.boost*100)}%`).replace('{from}',f.from||'the weekend');
export function streamMove(s,m,info){
 const edition=m.ev&&!EVENTS.get(m.ev)?.awards?eventEdition(s,m.ev):1;
 const wildness=m.hype||KIT_HYPE[m.kit]||1;
 const hype=wildness*(m.ev?1.8*(1+.15*Math.min(4,edition-1)):1);
 const risk=riskRoll(s,wildness);
 let r=rollStream(s,{tier:info.tier||0,hype});
 if(risk.viral)r=scaleStream(r,{viewers:1.5,followers:3});
 const fresh=freshFrom(s);if(fresh)r=scaleStream(r,{viewers:1+fresh.boost,followers:1+fresh.boost/2});
 const peakBefore=ensureStream(s).peak;
 const rec=record(s,r,info.title||m.name,{kind:m.ev?'event':'move',place:m.place,id:m.id,wild:wildness>=1.2});
 if(fresh)rec.notes.unshift(freshLine(s,fresh));
 if(risk.viral)rec.viral=true;
 applyRisk(s,risk,r,rec);
 // Sometimes something awkward happens live and you have to answer it, one way or the other (stream-moments.js).
 // Not on a stream that just got you suspended: that's enough for one night.
 // A stream that started a controversy always gets one: the fallout, with two opposite ways to answer it.
 if(!risk.ban){
  const st=ensureStream(s),force=st.forceMoment||null;if(force)delete st.forceMoment;
  const moment=Moments.rollMoment(s,st,m,rec,{roll:tag=>liveRoll(s,tag),tier:followerTier(s),peakBefore,on:liveOn(s),other:clipsTo(liveOn(s)),force,controversy:!!risk.heat});
  if(moment)rec.moment=moment;
 }
 return rec;
}
/** Called after showing up to an opportunity in Miami: you streamed that too, and those draw bigger crowds.
 * `outcome` (classic-stream-deals.js) says how it went: a win, a loss, a clip that blew up. */
export function streamOffer(s,o,tier,title,outcome=null){
 let r=rollStream(s,{tier:tier||0,hype:1.5});
 if(outcome)r=scaleStream(r,{viewers:outcome.viewers||1,followers:outcome.followers||1});
 const fresh=freshFrom(s);if(fresh)r=scaleStream(r,{viewers:1+fresh.boost,followers:1+fresh.boost/2});
 const rec=record(s,r,title||o?.id||'',{kind:'offer',charity:!!outcome?.charity});
 if(fresh)rec.notes.unshift(freshLine(s,fresh));
 if(outcome?.text)rec.notes.unshift(outcome.text);
 return rec;
}
/** One line for the scene after an action. */
export function streamLine(r){
 if(!r)return '';
 const where=r.banned?` (${r.banned} has you suspended)`:'';
 return `🔴 LIVE on ${r.platformName}${where}: ${r.viewers.toLocaleString('en-US')} watching${r.peak?' (a new peak)':''}. +${r.followers.toLocaleString('en-US')} ${r.platform==='youtube'?'subscribers':'followers'}, +${r.clips.toLocaleString('en-US')} on ${r.clipsOn} from clips${r.tips?`, ${I.money(r.tips)} in tips`:''}.`;
}
/** The lines after the stream line: how it went, trouble, brand jobs and the Big Stream build-up. */
export function streamNotes(r){
 if(!r)return [];
 const out=[...(r.notes||[])];
 if(r.hype)out.push(`Hype for your ${r.hype.name.toLowerCase()}: ${r.hype.hype} of ${r.hype.max}.`);
 return out;
}

// ---- Next Week ----
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
export const monthName=m=>MONTHS[m];
/** Subs pay every week; milestones you crossed open what they open, and events start (or come back for the year). */
export function streamWeek(s,result){
 const st=ensureStream(s),main=st.followers[st.platform],contract=activeContract(s);
 st.subs=Math.round(main*.02);
 const subPay=Math.round(st.subs*PLATFORMS[st.platform].subPay*(contract?.subMult||1));
 s.player.money+=subPay;
 const total=totalFollowers(s),opened=[],events=[],news=[...(result?.streamNews||[])],moments=[...(result?.streamMoments||[])];
 const date=new Date(s.date),year=date.getUTCFullYear(),month=date.getUTCMonth();
 for(const at of MILESTONES){if(total>=at&&!st.milestones.includes(at)){st.milestones.push(at);opened.push(at);}}
 for(const e of STREAM_EVENTS){
  if(e.awards||total<e.at)continue;
  const t=st.events[e.id];
  if(!t){
   st.events[e.id]={from:s.week,to:s.week+e.weeks-1,year,edition:1};events.push(e.id);
   mail(s,e.name,`${e.name} is on`,`${e.blurb} It runs for ${e.weeks} weeks. Go to the place on the map to stream it: there are actions there you can only do while it's on. It comes back every ${monthName(e.month)}.`);
   continue;
  }
  // Saves from before yearly events: the year it first ran.
  if(t.year==null)t.year=new Date(Date.parse(s.date)-(s.week-t.from)*7*864e5).getUTCFullYear();
  // Every year in its month it comes back, bigger.
  if(month===e.month&&year>t.year&&s.week>t.to){
   const edition=(t.edition||1)+1;
   st.events[e.id]={from:s.week,to:s.week+e.weeks-1,year,edition};events.push(e.id);
   mail(s,e.name,`${e.name} is back`,`${e.name} is back for year ${edition}, and it’s bigger than last time: streams there draw more people every year. It runs for ${e.weeks} weeks.`);
  }
 }
 const awards=STREAM_EVENTS.find(e=>e.awards);
 if(awards&&opened.includes(awards.at))mail(s,'The Streamer Awards','You’re on the list','You crossed a million followers. From now on you’re invited to the Streamer Awards every December at the Arsht Center. Stream the night.');
 // Controversy cools a notch a week; a suspension runs out.
 if(st.heat>0){st.heat--;if(!st.heat){news.push('The controversy blew over. Chat moved on.');moments.push({type:'heat-cleared',line:news.at(-1)});}}
 if(st.banUntil!=null&&s.week>st.banUntil){st.banUntil=null;news.push(`${PLATFORMS[st.platform].name} gave you your channel back.`);moments.push({type:'unbanned',platform:st.platform,line:news.at(-1)});}
 // Brand jobs you didn't finish: they keep the rest of the money.
 for(const d of st.duties)if(d.done<d.need&&s.week>d.until)news.push(`${d.brand} wanted ${d.need} ${DUTY_NAMES[d.cat]} streams and got ${d.done}. They kept the other ${I.money(d.bonus)}.`);
 st.duties=st.duties.filter(d=>d.done<d.need&&s.week<=d.until);
 if(st.contract&&s.week>st.contract.until){news.push(`Your ${PLATFORMS[st.contract.platform].name} deal ran out. You’re free to stream anywhere.`);st.contract=null;}
 if(st.group&&s.week>st.group.until){news.push(`Your season with ${st.group.name} ended.`);st.group=null;}
 for(const k of Object.keys(st.weeks))if(+k<s.week-60)delete st.weeks[k];
 for(const k of Object.keys(st.weekBest))if(+k<s.week-10)delete st.weekBest[k];
 switchOfferWeek(s,news,moments);
 rankingsWeek(s);
 if(result)result.stream={subs:st.subs,subPay,milestones:opened,events,followers:{...st.followers},total,news,moments,...(result.bigStream?{big:result.bigStream}:{})};
 return result?.stream;
}

// ---- rankings ----
// Every streamer in the city is on one platform. What they have is worked out from their grade, their own steady level
// and the week, so it's the same every time it's asked and costs nothing to keep.
const BASE={D:6e4,C:4e5,B:2e6,A:8e6,S:2.4e7};
const hash=t=>{let h=2166136261;for(const ch of String(t))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h;};
const unit=t=>hash(t)/4294967296;
// The rest of each top 50: handles, not people you can meet. Mid-size and small channels, so the people you can meet
// stay at the top of the boards and you have someone to pass on the way up.
const HANDLES={
 twitch:['xNovaPlays','GrimeTime','PixelPrincess','SlowJamz','Rekt_Ricky','MiloMakes','CozyCass','TurboTom','LagLord','SnackAttack','Kitsu','BigDipper','RoboRae','Mercury_Live','JustJules','Toxic_Tilly','NightOwlNate','CaptainCrit','Bunz','HexHayes','ZoeZero','GG_Gabe','Moonbeam','FrostByte','LilPeanut','DoubleDee','Ratatat','Sprocket','Velvetine','Wrecker'],
 youtube:['DailyDrew','ChefChaos','TheBoredBros','SkylineSam','PrankPatrol','MiaMoves','TechTalia','BudgetBrad','GlowUpGina','UrbanOtis','FactsWithFrankie','RunRuby','CarlosCooks','ThriftQueen','DeepDiveDan','KidKool','LensLuca','WhatTheWes','PeachyPaige','StreetEats','HoopsHank','BeautyBex','RetroRiley','PawsAndPals','ZenZara','HypeHouseHal','LoudLexi','VanLifeVic','QuizQuinn','DIYDot'],
 kick:['BrickhouseBen','SpinTheBlock','Rook2Mate','DegenDev','OceanDriveOlly','ColdPlunge','SlotsSally','HoodieHank','NightShiftNico','BaitAndSwitch','Kickflip_Kev','MoneyMila','RooftopRay','DizzyDani','Grindset_Gus','LateCheckout','ChatJail','ChippedTooth','VeniceVinnie','NoSleepNia','BurnerBo','HotSauceHal','MotelMarco','Skrrt','QuietQuinn','JetLagJo','Cutthroat','SundaySam','BigTipTina','Overtime_Otto']};
const FILLER=Object.entries(HANDLES).flatMap(([platform,list])=>list.map((name,i)=>({id:`h_${platform}_${i}`,name,platform,grade:i<8?'C':'D',handle:true})));
/** The city's streamers: everyone in classic-data/vice-people.js with a platform, then the handles that fill the boards. */
export const roster=()=>[...VICE_PEOPLE.filter(p=>p.platform),...FILLER];
export function npcFollowers(p,w){
 const level=.55+unit(`${p.id}:level`)*.9,growth=1+w*.004*(.5+unit(`${p.id}:grow`)),wobble=.97+unit(`${p.id}:${w}`)*.06;
 return Math.round(BASE[p.grade]*level*growth*wobble);
}
export const RANK_SIZE=50;
export function rankings(s,platform){
 const st=ensureStream(s),w=s.week;
 const rows=roster().filter(p=>p.platform===platform).map(p=>({id:p.id,name:p.name,grade:p.grade,followers:npcFollowers(p,w),you:false}));
 rows.push({id:'player',name:s.player?.name||'You',grade:null,followers:st.followers[platform],you:true});
 rows.sort((a,b)=>b.followers-a.followers);
 const prev=st.ranks[platform]||{};
 return rows.map((r,i)=>({...r,rank:i+1,last:prev[r.id]||null}));
}
function rankingsWeek(s){
 const st=ensureStream(s);
 for(const p of PLATFORM_IDS){const map={};for(const r of rankings(s,p).slice(0,RANK_SIZE+1))map[r.id]=r.rank;st.ranks[p]=map;}
}
/** Both boards as the Live tab and the Rankings app show them: the top 50, and where you are even if you're off it. */
export function rankingsView(s,platform){
 const all=rankings(s,platform),you=all.find(r=>r.you);
 return {platform,name:PLATFORMS[platform].name,rows:all.slice(0,RANK_SIZE),you,cutoff:all[RANK_SIZE-1]?.followers||0};
}
/** Everything the Live tab needs. */
export function streamView(s,awardsOn=false){
 const st=ensureStream(s),total=totalFollowers(s),next=MILESTONES.find(m=>m>total)||null;
 return {platform:st.platform,platforms:PLATFORM_IDS.map(id=>({...PLATFORMS[id],followers:st.followers[id],rank:rankings(s,id).find(r=>r.you).rank})),
  total,next,streams:st.streams,peak:st.peak,subs:st.subs,events:eventsView(s,awardsOn)};
}
// ---- switching platforms ----
// You stream on one platform at a time, exclusively: Twitch or Kick (YouTube is where your clips land). As you grow,
// the other one comes for you with an offer at each tier (SWITCH_TIERS): a signing bonus, a multi-week exclusive and
// a front-page push that brings most of your audience across. Take it and `share` of your followers move over; the rest
// stay behind on the old channel, which keeps its own count. Turn it down and your platform rewards you for staying:
// a smaller loyalty bonus and a partner deal. Each offer plays as a weekly showcase scene that ends on that choice
// (Fortune, 2026-11-30: "the player starts off with streaming on one of them exclusively, but can receive offers to
// switch to the other ... transfer most of them over when they switch, maybe not all").
// State on s.stream: `switchOffer` (the open offer), `switchTiers` (tiers already offered), `switchedAt` (week).
export const SWITCH_TIERS=[
 {at:2000,bonus:8000,share:.6,weeks:26,outlet:'Dexerto',
  kick:{who:'Marco Bellini',role:'Kick creator partnerships',pitch:'Marco from Kick slides into your DMs with a contract: eight thousand up front, 95% of every sub, and a spot on Kick’s Miami front page the night you move.'},
  twitch:{who:'Priya Shah',role:'Twitch Partnerships',pitch:'Priya Shah from Twitch Partnerships emails: Partner status on day one, a 70/30 sub split and eight thousand to come home.'}},
 {at:25000,bonus:60000,share:.65,weeks:52,outlet:'Dexerto',
  kick:{who:'Marco Bellini',role:'Kick creator partnerships',pitch:'Kick flies Marco Bellini down to meet you at Soho House on Collins. Sixty thousand to sign, a year exclusive, and Adin Ross raiding you on your first night.'},
  twitch:{who:'Priya Shah',role:'Twitch Partnerships',pitch:'Priya Shah takes you to lunch at Joe’s Stone Crab. Sixty thousand, a year exclusive, and a featured slot on Twitch’s home page.'}},
 {at:150000,bonus:400000,share:.7,weeks:52,outlet:'The Verge',
  kick:{who:'Ed Craven',role:'Kick co-founder',pitch:'Ed Craven, who co-founded Kick, calls you himself. Four hundred thousand, a year exclusive, and your face on the billboard over I-95 by the Kaseya Center.'},
  twitch:{who:'Dan Clancy',role:'Twitch CEO',pitch:'Twitch’s CEO, Dan Clancy, calls you himself. Four hundred thousand, a year exclusive, and the main stage at the next TwitchCon.'}},
 {at:1000000,bonus:3000000,share:.75,weeks:104,outlet:'ESPN',
  kick:{who:'Ed Craven',role:'Kick co-founder',pitch:'Ed Craven lands at Opa-locka on a jet with the contract printed. Three million, two years exclusive, the same kind of deal that brought xQc over.'},
  twitch:{who:'Dan Clancy',role:'Twitch CEO',pitch:'Dan Clancy books the whole top floor of the Faena for one meeting. Three million, two years exclusive, and Twitch’s homepage on the night you return.'}},
 {at:5000000,bonus:15000000,share:.8,weeks:156,outlet:'Bloomberg',
  kick:{who:'Ed Craven',role:'Kick co-founder',pitch:'Ed Craven offers the biggest contract Kick has ever written: fifteen million over three years. Bloomberg has the story before you’ve even answered.'},
  twitch:{who:'Dan Clancy',role:'Twitch CEO',pitch:'Twitch puts fifteen million on the table over three years: the biggest offer in its history. Bloomberg has the story before you’ve even answered.'}},
];
export const SWITCH_COOLDOWN=12;
/** The platform that would come for you: Kick if you're on Twitch (or YouTube), Twitch if you're on Kick. */
export const rivalPlatform=s=>ensureStream(s).platform==='kick'?'twitch':'kick';
/** Next Week: maybe the other platform makes you an offer. An offer runs for two weeks. Returns the moment, or null. */
function switchOfferWeek(s,news,moments){
 const st=ensureStream(s);st.switchTiers=st.switchTiers||[];
 if(st.switchOffer&&s.week>st.switchOffer.until){news.push(`${PLATFORMS[st.switchOffer.from].name}’s offer ran out.`);st.switchOffer=null;}
 if(st.switchOffer||(st.switchedAt!=null&&s.week-st.switchedAt<SWITCH_COOLDOWN))return null;
 const total=totalFollowers(s),open=SWITCH_TIERS.map((t,i)=>i).filter(i=>total>=SWITCH_TIERS[i].at&&!st.switchTiers.includes(i));
 if(!open.length)return null;
 const i=open[open.length-1],t=SWITCH_TIERS[i],from=rivalPlatform(s),who=t[from];
 st.switchTiers=[...new Set([...st.switchTiers,...open])];
 st.switchOffer={tier:i,from,bonus:t.bonus,share:t.share,weeks:t.weeks,who:who.who,role:who.role,pitch:who.pitch,outlet:t.outlet,week:s.week,until:s.week+1};
 const subject=`${PLATFORMS[from].name} wants you`;
 mail(s,who.who,subject,`${who.pitch} About ${Math.round(t.share*100)}% of your followers would come with you.`);
 news.push(`${PLATFORMS[from].name} made you an offer: ${I.money(t.bonus)} to stream there exclusively.`);
 const m={type:'switch-offer',id:`${from}-${i}`,...st.switchOffer,to:from,leave:st.platform,followers:st.followers[st.platform],line:news.at(-1),subject};
 moments.push(m);return m;
}
/** Answers the open offer: 'accept' (sign and move) or 'decline' (stay and take the loyalty deal). Returns {text}. */
export function answerSwitch(s,how){
 I.active(s);const st=ensureStream(s),o=st.switchOffer;
 if(!o||s.week>o.until)I.fail('That offer isn’t on the table any more.');
 const from=PLATFORMS[o.from].name,old=st.platform,oldName=PLATFORMS[old].name;
 st.switchOffer=null;
 if(how==='decline'){
  const loyalty=Math.round(o.bonus*.25);s.player.money+=loyalty;
  st.contract={platform:old,exclusive:true,until:s.week+25,subMult:1.2,tier:o.tier};
  return {text:`You told ${o.who} no. ${oldName} heard about it within the hour and sent ${I.money(loyalty)} to say thanks, with a six-month partner deal: subs pay 20% more.`,stay:true,loyalty};
 }
 if(how!=='accept')I.fail('Sign or stay.');
 const moved=Math.round(st.followers[old]*o.share),left=st.followers[old]-moved;
 st.followers[old]=left;st.followers[o.from]=(st.followers[o.from]||0)+moved;
 st.platform=o.from;st.switchedAt=s.week;s.player.money+=o.bonus;
 st.contract={platform:o.from,exclusive:true,until:s.week+o.weeks-1,subMult:1.25,tier:o.tier};
 // A rival on the board you left can't follow you there.
 if(st.rival&&st.rival.platform===old){st.lastRival=st.rival.id;st.rival=null;st.beef=0;}
 return {text:`You signed with ${from}: ${I.money(o.bonus)} and ${o.weeks} weeks exclusive. ${fmt(moved)} of your followers came with you; ${fmt(left)} stayed on ${oldName}.`,moved,left,bonus:o.bonus};
}

/** The player answered a stream's awkward moment (stream-moments.js): choice 0 or 1. */
export function chooseMoment(s,key,i){return Moments.resolveMoment(s,ensureStream(s),key,i);}
export {hash as streamHash,unit as streamUnit};
