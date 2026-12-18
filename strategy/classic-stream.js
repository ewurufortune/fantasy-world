// Fantasy World's core loop (seeded from Going Live's stream loop; internal names kept). There are no releases: going
// somewhere on the map and doing something there IS the deed, and the bards carry it. Every action brings back what a
// deed brings: onlookers, new bannermen in the realm whose banner you ride under (Westeros, Middle-earth or the
// Continent), tales that spill into another realm, tribute thrown by the crowd and, every Next Week, your tithes. The
// usual rewards still come on top: Renown / Patronage / Gracefulness XP, money and opportunities.
//
// Progression is by bannermen. Crossing a milestone opens new deeds on the map (a move's `followers`), and some
// milestones open a great event at one place for a few weeks (STREAM_EVENTS). The top of it is the Tourney of the Hand
// (classic-pelicans.js) at the Tourney Grounds outside King's Landing.
//
// Internal ids: realms stay 'twitch' (Westeros), 'youtube' (Middle-earth) and 'kick' (The Continent); followers are
// bannermen, viewers onlookers, clips tales, tips tribute, subs tithes. The Realms' internal city id is 'vicecity'
// (classic-vice.js), so saves, map art and tests keep working.
import {internals as I} from './classic.js';
import {mail} from './classic-career.js';
import {VICE_PEOPLE} from './classic-data/vice-city.js';
import {REALM_HAPPENINGS} from './classic-data/realm-happenings.js';
import {godModeAccess,GOD_FOLLOWERS} from './classic-premium.js';
import * as Moments from './stream-moments.js';

// `subPay` is what one sworn bannerman tithes you a week after the crown's cut. Westeros has the biggest crowds but the
// Iron Throne takes half; Middle-earth's kings take less; the Continent is small and lets you keep almost all of it.
// The Continent's catch is that nobody there has heard of you: you start with nobody and grow only from your own deeds.
export const PLATFORMS={
 twitch:{id:'twitch',name:'Westeros',color:'#9B2226',unit:'bannermen',live:'sung across Westeros',subPay:2,cut:'50%'},
 youtube:{id:'youtube',name:'Middle-earth',color:'#3A6B35',unit:'bannermen',live:'sung across Middle-earth',subPay:2.4,cut:'30%'},
 kick:{id:'kick',name:'The Continent',color:'#33508F',unit:'bannermen',live:'sung across the Continent',subPay:3.6,cut:'5%'},
};
export const PLATFORM_IDS=Object.keys(PLATFORMS);
/** Where a deed's tale spills over: bards carry Westeros and Continent deeds into Middle-earth, and Middle-earth deeds
 * south to Westeros. */
// Fortune removed the bannermen mechanic (December 2026): deeds and opportunities no longer go out live, so no
// bannermen, onlookers, tithes, milestones, Great Quests, rivals, realm oaths or banishments. The engine below stays so old
// saves load; classic-star.js, classic.js and classic-career.js check this before calling into it. Only the engine's
// own tests turn it back on (setBannermen), to keep the code honest until Fortune decides what comes back.
export let BANNERMEN=false;
export const setBannermen=on=>{BANNERMEN=!!on;};
export const clipsTo=on=>on==='youtube'?'twitch':'youtube';

/** Follower milestones. Each one says what it opens; the actions and events themselves carry the same numbers. */
/** Roughly everyone in the Realms who hears the songs: nobody gets much past this. The most famous hero has about 55M. */
export const MARKET=90e6;
export const MILESTONES=[100,1000,5000,10000,25000,50000,100000,250000,500000,1000000,5000000,10000000];

/** Great events that open at one place for a few weeks when your bannermen cross `at`. Their deeds carry `ev:<id>`.
 * Ids are the template's. `awards` events don't run on a timer: the Tourney of the Hand is on during its weeks every
 * December once you're in. */
export const STREAM_EVENTS=[
 {id:'nightmarket',month:8,name:'Bilbo’s Birthday Party',place:'hobbiton',at:1000,weeks:2,
  blurb:'Bilbo Baggins is throwing another birthday party in the Party Field below Bag End: a pavilion under the Party Tree, Gandalf’s fireworks in a cart and every hobbit in the Shire at the long tables.'},
 {id:'twitchcon',month:4,name:'The Quidditch Final',place:'hogwarts',at:10000,weeks:2,
  blurb:'The Holyhead Harpies play the Chudley Cannons on the Hogwarts pitch, with Lee Jordan on commentary and Ginny Potter in the press box. The stands are full by dawn.'},
 {id:'fightnight',month:9,name:'The Council of Elrond',place:'rivendell',at:50000,weeks:2,
  blurb:'Elrond calls the free peoples to his terrace in Rivendell: elves, dwarves, men and hobbits round one stone table, and the question of who will ride east.'},
 {id:'charitymatch',month:6,name:'Priscilla Sings at The Chameleon',place:'club',at:100000,weeks:2,
  blurb:'Dandelion has Priscilla back for a summer run at The Chameleon in Novigrad. The Wolven Storm every night, and half the Continent trying to get in the door.'},
 {id:'carshow',month:2,name:'The Lighting of the Beacons',place:'minastirith',at:250000,weeks:2,
  blurb:'Minas Tirith lights the beacons from Amon Dîn to Halifirien, one hilltop at a time, and Gondor and Rohan ride out to meet under the White Tree.'},
 {id:'worldtour',month:5,name:'The Coronation at Cair Paravel',place:'cairparavel',at:500000,weeks:3,
  blurb:'Cair Paravel crowns the new season’s knights in the four-throne hall by the Eastern Sea. High King Peter presides, the fauns dance on the lawn and everyone in Narnia comes.'},
 {id:'awards',name:'The Tourney of the Hand',place:'events',at:1000000,awards:true,
  blurb:'The Tourney of the Hand at the lists outside King’s Landing: jousts, the melee, the champions of every realm in one stand and the crown of laurels for the greatest of them.'},
];
const EVENTS=new Map(STREAM_EVENTS.map(e=>[e.id,e]));

export function ensureStream(s){
 const st=s.stream=s.stream||{};
 st.platform=PLATFORMS[st.platform]?st.platform:'youtube';
 st.followers=st.followers||{twitch:15,youtube:40,kick:0};
 for(const p of PLATFORM_IDS)st.followers[p]=Math.max(0,Math.round(st.followers[p]||0));
 st.streams=st.streams||0;st.peak=st.peak||0;st.hours=st.hours||0;
 st.weeks=st.weeks||{};st.years=st.years||{};st.events=st.events||{};st.milestones=st.milestones||[];
 st.ranks=st.ranks||{};st.subs=st.subs||0;
 st.weekBest=st.weekBest||{};st.duties=st.duties||[];st.heat=st.heat||0;st.allies=st.allies||[];
 return st;
}
export const totalFollowers=s=>{const st=ensureStream(s);return PLATFORM_IDS.reduce((t,p)=>t+st.followers[p],0);};
export function setPlatform(s,id){
 I.active(s);if(!PLATFORMS[id])I.fail('Pick Westeros, Middle-earth or the Continent.');
 const c=activeContract(s);
 if(c?.exclusive&&c.platform!==id)I.fail(`You’re sworn to ${PLATFORMS[c.platform].name} for ${c.until-s.week+1} more week${c.until-s.week?'s':''}.`);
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
 if(m.followers&&totalFollowers(s)<m.followers)return `Unlocks at ${fmt(m.followers)} bannermen.`;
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
/** The events on now, and the next one to open, for the Deeds tab. */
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
/** What else is on at a place this week, at your tier (0 D to 4 S): one line from classic-data/realm-happenings.js, the
 * same all week. A great event (happeningAt) comes first. */
export function whatsOnAt(s,pl,tier=0){
 const lists=REALM_HAPPENINGS[pl];if(!lists)return '';
 const list=lists[Math.max(0,Math.min(lists.length-1,tier|0))]||[];
 return list.length?list[Math.floor(unit(`whatson:${s.week}:${pl}`)*list.length)%list.length]:'';
}

// ---- a stream ----
const KIT_HYPE={hype:1.35,party:1.25,dance:1.2,entrance:1.2,stormoff:1.3,flirt:1.1,extra:1.1,present:1.15,pose:1.05,deal:1,interview:1,sitdown:.9,rest:.8};
/** A deed's own dice: seeded from the save and the stream count, so they never move the game's other rolls. */
export const liveRoll=(s,tag)=>unit(`${(s.rng>>>0)}:${ensureStream(s).streams}:${s.week}:${tag}`);
/** Your level band from your followers (0-4), for the streams that don't come from a move. */
export const followerTier=s=>Math.max(0,Math.min(4,Math.floor(Math.log10(totalFollowers(s)+1))-2));
/** Are you banished from your realm right now? */
export const banned=s=>{const st=ensureStream(s);return st.banUntil!=null&&s.week<=st.banUntil;};
/** Where your deeds are sung while you're banished: your biggest other realm. */
export function backupOf(s){const st=ensureStream(s);return PLATFORM_IDS.filter(p=>p!==st.platform).sort((a,b)=>st.followers[b]-st.followers[a])[0];}
/** Where a deed is sung: your realm, or your biggest other one while you're banished from yours. */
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
  if(d.done>=d.need){s.player.money+=d.bonus;notes.push(`That was the last ${DUTY_NAMES[d.cat]} deed ${d.brand} wanted under their name. They paid the rest: ${I.money(d.bonus)}.`);}
  else notes.push(`${d.brand} counted that one: ${d.done} of ${d.need} ${DUTY_NAMES[d.cat]} deeds.`);
 }
 return {platform:on,platformName:PLATFORMS[on].name,viewers:r.viewers,followers:r.gained,clips,clipsOn:PLATFORMS[other].name,tips:charity?0:r.tips,peak:st.peak===r.viewers,
  banned:on!==st.platform?PLATFORMS[st.platform].name:null,hype:building?{name:big.name,hype:big.hype,max:BIG_HYPE_MAX}:null,notes};
}
export const BIG_HYPE_MAX=12;
/** What kind of stream each brand job asks for, and the places (or actions) that count. */
export const DUTY_PLACES={
 food:['hobbiton','bree','home','vc.home.cook'],
 irl:['winterfell','castleblack','rivendell','lanternwaste','minastirith','kaermorhen','mountdoom'],
 gaming:['events','kingslanding','kaermorhen','vc.club.gwent'],
 cars:['cairparavel','hogwarts','kingslanding'],
 nightlife:['club','hogsmeade','yacht','novigrad'],
};
export const DUTY_NAMES={food:'feast',irl:'quest',gaming:'tourney',cars:'riding',nightlife:'revel'};

// What can happen when you do something wild live: it goes viral, or it gets you in trouble.
const VIRAL_LINES=['Every bard from Bree to Novigrad is singing it. {n} people have heard the song.','The tale reached the Citadel by raven before you got home. {n} people know it already.','It’s the song in every tavern this week: {n} people have heard it.'];
const BAN_LINES=['{p} has banished you for a week. Your bannermen are already chalking “Free {name}” on the walls.','Someone complained to the crown and {p} banished you for a week.'];
const pickLine=(s,list,tag)=>list[Math.floor(liveRoll(s,tag)*list.length)];
/** Rolls what happens on a deed: a song that spreads, a banishment or a scandal. Wild deeds roll both ways. */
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
  rec.notes.unshift(`${pickLine(s,BAN_LINES,'banline').replace('{p}',PLATFORMS[st.platform].name).replace('{name}',name)} Until then your deeds are sung in ${PLATFORMS[backupOf(s)].name}.`);
 }
 if(risk.heat){
  st.heat=Math.min(3,(st.heat||0)+1);rec.trouble='heat';
  // No note: the controversy plays as its own scene straight after the stream (stream-moments.js CONTROVERSIES).
 }
}
/** Edition of an event (1 the first year, 2 the next...). Every year it's back it's bigger. */
export const eventEdition=(s,id)=>ensureStream(s).events[id]?.edition||1;
/** Called by classic-star.js after an action in Miami: the action went out live. */
export function streamMove(s,m,info){
 const edition=m.ev&&!EVENTS.get(m.ev)?.awards?eventEdition(s,m.ev):1;
 const wildness=m.hype||KIT_HYPE[m.kit]||1;
 const hype=wildness*(m.ev?1.8*(1+.15*Math.min(4,edition-1)):1);
 const risk=riskRoll(s,wildness);
 let r=rollStream(s,{tier:info.tier||0,hype});
 if(risk.viral)r=scaleStream(r,{viewers:1.5,followers:3});
 const peakBefore=ensureStream(s).peak;
 const rec=record(s,r,info.title||m.name,{kind:m.ev?'event':'move',place:m.place,id:m.id,wild:wildness>=1.2});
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
 const rec=record(s,r,title||o?.id||'',{kind:'offer',charity:!!outcome?.charity});
 if(outcome?.text)rec.notes.unshift(outcome.text);
 return rec;
}
/** One line for the scene after an action. */
export function streamLine(r){
 if(!r)return '';
 const where=r.banned?` (banished from ${r.banned})`:'';
 return `📜 Sung across ${r.platformName}${where}: ${r.viewers.toLocaleString('en-US')} onlookers${r.peak?' (your biggest crowd yet)':''}. +${r.followers.toLocaleString('en-US')} bannermen, +${r.clips.toLocaleString('en-US')} in ${r.clipsOn} from the tale${r.tips?`, ${I.money(r.tips)} in tribute`:''}.`;
}
/** The lines after the stream line: how it went, trouble, brand jobs and the Big Stream build-up. */
export function streamNotes(r){
 if(!r)return [];
 const out=[...(r.notes||[])];
 if(r.hype)out.push(`Talk of your quest, ${r.hype.name}: ${r.hype.hype} of ${r.hype.max}.`);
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
   mail(s,e.name,`${e.name} is on`,`${e.blurb} It runs for ${e.weeks} weeks. Go there on the map: there are deeds you can only do while it’s on. It comes back every ${monthName(e.month)}.`);
   continue;
  }
  // Saves from before yearly events: the year it first ran.
  if(t.year==null)t.year=new Date(Date.parse(s.date)-(s.week-t.from)*7*864e5).getUTCFullYear();
  // Every year in its month it comes back, bigger.
  if(month===e.month&&year>t.year&&s.week>t.to){
   const edition=(t.edition||1)+1;
   st.events[e.id]={from:s.week,to:s.week+e.weeks-1,year,edition};events.push(e.id);
   mail(s,e.name,`${e.name} is back`,`${e.name} is back for year ${edition}, and it’s bigger than last time: deeds there draw more people every year. It runs for ${e.weeks} weeks.`);
  }
 }
 const awards=STREAM_EVENTS.find(e=>e.awards);
 if(awards&&opened.includes(awards.at))mail(s,'Tyrion Lannister','A seat in the champions’ stand','A million bannermen ride under your name. From now on the crown invites you to the Tourney of the Hand every December, at the lists outside King’s Landing. Bring your best armour.');
 // Controversy cools a notch a week; a suspension runs out.
 if(st.heat>0){st.heat--;if(!st.heat){news.push('The scandal blew over. The taverns found something else to talk about.');moments.push({type:'heat-cleared',line:news.at(-1)});}}
 if(st.banUntil!=null&&s.week>st.banUntil){st.banUntil=null;news.push(`${PLATFORMS[st.platform].name} lifted your banishment. You can ride home.`);moments.push({type:'unbanned',platform:st.platform,line:news.at(-1)});}
 // Brand jobs you didn't finish: they keep the rest of the money.
 for(const d of st.duties)if(d.done<d.need&&s.week>d.until)news.push(`${d.brand} wanted ${d.need} ${DUTY_NAMES[d.cat]} deeds under their name and got ${d.done}. They kept the other ${I.money(d.bonus)}.`);
 st.duties=st.duties.filter(d=>d.done<d.need&&s.week<=d.until);
 if(st.contract&&s.week>st.contract.until){news.push(`Your oath to ${PLATFORMS[st.contract.platform].name} ran out. You can ride under any banner.`);st.contract=null;}
 if(st.group&&s.week>st.group.until){news.push(`Your season riding with ${st.group.name} ended.`);st.group=null;}
 for(const k of Object.keys(st.weeks))if(+k<s.week-60)delete st.weeks[k];
 for(const k of Object.keys(st.weekBest))if(+k<s.week-10)delete st.weekBest[k];
 switchOfferWeek(s,news,moments);
 rankingsWeek(s);
 if(result)result.stream={subs:st.subs,subPay,milestones:opened,events,followers:{...st.followers},total,news,moments,...(result.bigStream?{big:result.bigStream}:{})};
 return result?.stream;
}

// ---- rankings ----
// Every hero on the boards belongs to one realm. What they have is worked out from their grade, their own steady level
// and the week, so it's the same every time it's asked and costs nothing to keep.
const BASE={D:6e4,C:4e5,B:2e6,A:8e6,S:2.4e7};
const hash=t=>{let h=2166136261;for(const ch of String(t))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h;};
const unit=t=>hash(t)/4294967296;
// The rest of each top 50: sellswords and adventurers you hear of but never meet. Mid-size and small names, so the
// people you can meet stay at the top of the boards and you have someone to pass on the way up.
const HANDLES={
 twitch:['Ser Gareth of Duskendale','Alys Rivers','Ser Lothor of Stokeworth','Jeyne Poole','Ser Rolland Storm','Maege the Bold','Ser Harwin of Maidenpool','Old Nan’s Grandson','Ser Owen Hightower','Lyanna of Bear Island','Ser Tallad the Tall','Dacey of the Rills','Ser Clement Piper','Wat the Whitesmile','Ser Brus Buckler','Lady Mya Stone','Ser Josmyn of Fair Isle','Gilly of Craster’s Keep','Ser Hosteen Frey','Rhaella Waters','Ser Kyle the Cat','Jory of the Kingsroad','Ser Patrek of King’s Mountain','Meera of Greywater','Ser Dennis of Saltpans','Ygritte’s Cousin','Ser Arlan of Pennytree','Leaf of the Wolfswood','Ser Morros Slynt','Big Walder of the Twins'],
 youtube:['Halbarad of the Dúnedain','Elfhelm of the Mark','Beregond of the Guard','Fredegar Bolger','Imrahil’s Herald','Haldir of Lórien','Gamling the Old','Bergil son of Beregond','Lotho Sackville','Damrod the Ranger','Erkenbrand of Westfold','Rosie Cotton','Hirgon the Messenger','Folco Boffin','Grimbold of Grimslade','Mablung of Ithilien','Ted Sandyman','Ingold of the Wall','Lobelia’s Niece','Celeborn’s Steward','Háma the Doorward','Fatty Lumpkin’s Rider','Bard of Dale','Dáin’s Captain','Iorlas the Gatekeeper','Ioreth of the Houses','Harding of the Mark','Odo Proudfoot','Dúnhere of Harrowdale','Targon of the Stores'],
 kick:['Letho of Gulet','Keira Metz','Jacques of Toussaint','Ves of the Blue Stripes','Roche the Commander','Olgierd von Everec','Shani of Oxenfurt','Count Reynart','Mousesack’s Apprentice','Fringilla Vigo','Coën of the Griffin','Milva of Brokilon','Regis the Barber','Cahir aep Ceallach','Angoulême','Thaler the Fixer','Gaunter of the Crossroads','Elihal of the Elves','Ewald Borsodi','Cerys an Craite','Hjalmar the Brave','Ermion’s Student','Philippa’s Courier','Graham of Velen','Ravix of Fourhorn','Bart the Troll','Marlene de Trastamara','Evangelina Parr','Gaspard the Smuggler','Iorveth of the Scoia’tael'],
};
const FILLER=Object.entries(HANDLES).flatMap(([platform,list])=>list.map((name,i)=>({id:`h_${platform}_${i}`,name,platform,grade:i<8?'C':'D',handle:true})));
/** The Realms' heroes: everyone in classic-data/vice-people.js with a realm, then the names that fill the boards. */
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
/** Each Hall of Heroes as the Deeds tab and the app show it: the top 50, and where you are even if you're off it. */
export function rankingsView(s,platform){
 const all=rankings(s,platform),you=all.find(r=>r.you);
 return {platform,name:PLATFORMS[platform].name,rows:all.slice(0,RANK_SIZE),you,cutoff:all[RANK_SIZE-1]?.followers||0};
}
/** Everything the Deeds tab needs. */
export function streamView(s,awardsOn=false){
 const st=ensureStream(s),total=totalFollowers(s),next=MILESTONES.find(m=>m>total)||null;
 return {platform:st.platform,platforms:PLATFORM_IDS.map(id=>({...PLATFORMS[id],followers:st.followers[id],rank:rankings(s,id).find(r=>r.you).rank})),
  total,next,streams:st.streams,peak:st.peak,subs:st.subs,events:eventsView(s,awardsOn)};
}
// ---- changing banners ----
// You ride under one realm's banner at a time, sworn. As you grow, a rival realm comes for you with an offer at each
// tier (SWITCH_TIERS): gold to swear, a sworn term and a herald's proclamation that brings most of your bannermen across.
// Take it and `share` of your bannermen follow you; the rest stay behind under the old banner, which keeps its own count.
// Turn it down and your own realm rewards you for staying: a smaller gift and a better tithe.
// (Template: Fortune, 2026-11-30, Going Live's platform switch.) State on s.stream: `switchOffer`, `switchTiers`,
// `switchedAt`. Internal ids: 'kick' = The Continent, 'twitch' = Westeros.
export const SWITCH_TIERS=[
 {at:2000,bonus:8000,share:.6,weeks:26,outlet:'Ravens from the Citadel',
  kick:{who:'Sigismund Dijkstra',role:'Novigrad’s fixer',pitch:'Sigismund Dijkstra sends a letter sealed in red wax from his bathhouse in Novigrad: eight thousand crowns to ride under the Continent’s banner, and you keep almost every tithe.'},
  twitch:{who:'Varys',role:'Master of Whisperers',pitch:'Varys’s little birds find you before his letter does: eight thousand gold dragons to swear to the Iron Throne, and a seat at the Hand’s table.'}},
 {at:25000,bonus:60000,share:.65,weeks:52,outlet:'Ravens from the Citadel',
  kick:{who:'Sigismund Dijkstra',role:'Novigrad’s fixer',pitch:'Dijkstra takes you to supper at the Rosemary and Thyme. Sixty thousand to swear for a year, and Dandelion singing your name at The Chameleon the night you arrive.'},
  twitch:{who:'Tyrion Lannister',role:'Hand of the King',pitch:'Tyrion pours you a glass of Arbor gold in the Tower of the Hand. Sixty thousand, a year sworn, and your banner hung in the Red Keep’s throne room.'}},
 {at:150000,bonus:400000,share:.7,weeks:52,outlet:'The Daily Prophet',
  kick:{who:'Emhyr var Emreis',role:'Emperor of Nilfgaard',pitch:'The Emperor of Nilfgaard himself sends an envoy in black and gold. Four hundred thousand to swear for a year, and the Continent’s heralds crying your name in every square.'},
  twitch:{who:'Cersei Lannister',role:'Queen in the Red Keep',pitch:'Queen Cersei summons you to the small council. Four hundred thousand, a year sworn, and the place of honour at the next Tourney of the Hand.'}},
 {at:1000000,bonus:3000000,share:.75,weeks:104,outlet:'The Daily Prophet',
  kick:{who:'Emhyr var Emreis',role:'Emperor of Nilfgaard',pitch:'Emhyr’s envoy lands at the Novigrad docks with the oath already written. Three million, two years sworn, and a palace in Vizima.'},
  twitch:{who:'Daenerys Targaryen',role:'Mother of Dragons',pitch:'Daenerys lands Drogon on the cliffs to deliver the offer herself. Three million, two years sworn, and a dragon’s escort the day you ride in.'}},
 {at:5000000,bonus:15000000,share:.8,weeks:156,outlet:'Every herald in the Realms',
  kick:{who:'Emhyr var Emreis',role:'Emperor of Nilfgaard',pitch:'Nilfgaard offers the biggest oath it has ever written: fifteen million crowns over three years. Every herald has the story before you’ve even answered.'},
  twitch:{who:'Daenerys Targaryen',role:'Mother of Dragons',pitch:'The Iron Throne puts fifteen million on the table over three years, the richest oath in the history of Westeros. Every herald has the story before you’ve even answered.'}},
];
export const SWITCH_COOLDOWN=12;
/** The realm that would come for you: the Continent if you ride for Westeros (or Middle-earth), Westeros if you ride for the Continent. */
export const rivalPlatform=s=>ensureStream(s).platform==='kick'?'twitch':'kick';
/** Next Week: maybe the other platform makes you an offer. An offer runs for two weeks. Returns the moment, or null. */
function switchOfferWeek(s,news,moments){
 const st=ensureStream(s);st.switchTiers=st.switchTiers||[];
 if(st.switchOffer&&s.week>st.switchOffer.until){news.push(`${PLATFORMS[st.switchOffer.from].name}’s offer lapsed.`);st.switchOffer=null;}
 if(st.switchOffer||(st.switchedAt!=null&&s.week-st.switchedAt<SWITCH_COOLDOWN))return null;
 const total=totalFollowers(s),open=SWITCH_TIERS.map((t,i)=>i).filter(i=>total>=SWITCH_TIERS[i].at&&!st.switchTiers.includes(i));
 if(!open.length)return null;
 const i=open[open.length-1],t=SWITCH_TIERS[i],from=rivalPlatform(s),who=t[from];
 st.switchTiers=[...new Set([...st.switchTiers,...open])];
 st.switchOffer={tier:i,from,bonus:t.bonus,share:t.share,weeks:t.weeks,who:who.who,role:who.role,pitch:who.pitch,outlet:t.outlet,week:s.week,until:s.week+1};
 const subject=`${PLATFORMS[from].name} wants your oath`;
 mail(s,who.who,subject,`${who.pitch} About ${Math.round(t.share*100)}% of your bannermen would follow you.`);
 news.push(`${PLATFORMS[from].name} made you an offer: ${I.money(t.bonus)} to ride under its banner.`);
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
  return {text:`You told ${o.who} no. ${oldName} heard within the hour and sent ${I.money(loyalty)} to say thanks, with six months of better terms: tithes pay 20% more.`,stay:true,loyalty};
 }
 if(how!=='accept')I.fail('Swear or stay.');
 const moved=Math.round(st.followers[old]*o.share),left=st.followers[old]-moved;
 st.followers[old]=left;st.followers[o.from]=(st.followers[o.from]||0)+moved;
 st.platform=o.from;st.switchedAt=s.week;s.player.money+=o.bonus;
 st.contract={platform:o.from,exclusive:true,until:s.week+o.weeks-1,subMult:1.25,tier:o.tier};
 // A rival on the board you left can't follow you there.
 if(st.rival&&st.rival.platform===old){st.lastRival=st.rival.id;st.rival=null;st.beef=0;}
 return {text:`You swore to ${from}: ${I.money(o.bonus)} and ${o.weeks} weeks under its banner. ${fmt(moved)} of your bannermen followed you; ${fmt(left)} stayed in ${oldName}.`,moved,left,bonus:o.bonus};
}

/** The player answered a stream's awkward moment (stream-moments.js): choice 0 or 1. */
export function chooseMoment(s,key,i){return Moments.resolveMoment(s,ensureStream(s),key,i);}
export {hash as streamHash,unit as streamUnit};
