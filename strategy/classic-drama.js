// Classic mode: feuds that hit back, trouble and the contacts who make it smaller, and random events, from Essential
// Popstar 2.5 (PoppyFeuds.cs, PoppyTrouble.cs, PoppyWorld.cs, themselves ported from Poppywood's feuds.js, trouble.js,
// relations.js and events.js). The text and numbers come from classic-data/drama.js (scripts/export-drama-data.mjs).
//
// 2.5 counts game hours; Classic counts weeks and energy. So an answer is due by the next Next Week, a court date is
// next week at the courthouse, a night in a cell lasts until you post bail, serve the time or the week ends, and a ban
// lasts a week. Everything that happens to you lands as a notice (s.star.drama.notices), shown one card at a time.
import {isVice} from './classic-vice.js';
import {logPath} from './classic-path-log.js';
import {internals as I} from './classic.js';
import {DRAMA} from './classic-data/drama.js';
import {STAR} from './classic-data/star.js';
import {capShareLoss} from './classic-economy.js';
import {ensureStar,isPartner,dropPartner,level,artistTier,tierAt,levelFor,xpForLevel,celebrity,place,presentAt,energyFor,offerName,offerWhere,here,TIERS,FRIENDS_AT} from './classic-star.js';
import {energyMax} from './classic-premium.js';
import {mail} from './classic-career.js';
export {DRAMA};

// ---- numbers, by artist tier (D to S) ----
export const LAWSUIT_FLOOR=[500,2500,15000,75000,300000],FINE=[150,750,4000,20000,75000],BAIL=[500,2500,12000,60000,250000],LAWYER=[300,1500,8000,40000,150000];
export const HOSPITAL_BILL=[300,1500,8000,40000,150000];
export const LAWSUIT_SHARE=[.1,.3],SETTLE_SHARE=.6,SERVICE_HOURS=[4,8],SERVICE_SHIFT=4,SERVICE_ENERGY=20,HEARING_ENERGY=15,MAX_NOTICES=12;
// Feuds: heat cools each week; the hotter it is the sooner they hit again. The score is a tug of war, -100 to 100.
export const START_HEAT=40,SHOT_HEAT=15,HEAT_COOL=15,RALLY_MAX=3,TRUCE_ODDS=.35;
const REPEAT=.5,IGNORED_POWER=20,IGNORED_HIT=.4,PUNCH=1.6,PAYOFF=1.5,THEIR_PUNCH=1.3;
const POWER_BY_GRADE=[.7,.85,1,1.15,1.3],HIT_BY_GRADE=[.6,.8,1,1.2,1.4];
export const MADE_UP='npc-old-';
export const isMadeUp=id=>typeof id==='string'&&id.startsWith(MADE_UP);
// Contacts can be called once every few weeks each.
export const CONTACT_WEEKS=4;
// Random events: their odds are scaled down so they stay a surprise; at most one from what you do each week, plus one that comes on its own.
export const EVENT_RATE=.4;

const MESSY={'backlot.storm-off':'storming off the players\' stage','studio.meltdown':'that tantrum in the Hall of Fire','label.contract-drama':'leaking your quarrel with your patron'};
const PARTY={'yacht.hot-tub':'the feast on your ship','club.bottle-parade':'the night you bought every barrel at The Chameleon','home.party':'the revel in your room at the Pony','club.release-party':'the feast for your new song','studio.listening-party':'the song night in the Hall of Fire'};
const CHEATING=['backlot.flirt-costar','club.dance-celeb'];
const BYSTANDERS=['Bill Ferny at the bar','a drunk sellsword from the Street of Steel','a rival’s sworn shield','a wildling who crashed the feast'];
// [who claims it, their song, when they first sang it]
const SONG_CLAIMS=[['Dandelion of Oxenfurt','The Wolven Storm','three summers ago'],['The choir of the Night’s Watch at Castle Black','The Long Night Is Coming','twenty winters ago'],['Hob Ferny, the Bree tanner’s boy','The Pony’s Last Barrel','last harvest'],['Fíli Stonehand, a dwarf harper from the Blue Mountains','Gold Under The Mountain','a hundred years ago'],['The Weird Sisters','Do The Hippogriff','before the war'],['Odda Brightwater, a fiddler from Hobbiton','The Party Tree Reel','the summer of the Long-expected Party'],['The minstrels of Cair Paravel','Four Thrones By The Sea','the Golden Age'],['Priscilla of The Chameleon','The Wolf’s Lullaby','last winter']];

const MOVES=new Map(DRAMA.npcMoves.map(m=>[m.id,m]));
const KINDS=new Map(DRAMA.clapKinds.map(k=>[k.id,k]));
const CLAPS=new Map(DRAMA.clapbacks.map(c=>[c.id,c]));
export const npcMove=id=>MOVES.get(id);
export const clapKind=id=>KINDS.get(id);
export const clapback=id=>CLAPS.get(id);

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const between=([a,b],r)=>a+Math.floor(r*(b-a+1));
const round50=v=>Math.round(v/50)*50;
const first=name=>String(name||'Them').split(' ')[0];
const money=n=>I.money(n);

// ---- state ----
export function ensureDrama(s){
 ensureStar(s);
 const d=s.star.drama||(s.star.drama={});
 d.notices=d.notices||[];d.feuds=d.feuds||[];d.cases=d.cases||[];d.bans=d.bans||{};d.blacklist=d.blacklist||[];d.restraining=d.restraining||[];d.markers=d.markers||[];
 d.relations=d.relations||{};d.counts=d.counts||{};d.jail=d.jail||null;d.service=d.service||null;d.warrant=d.warrant||'';d.debtWeeks=d.debtWeeks||0;
 d.eventWeek=d.eventWeek??-1;d.lastScandal=d.lastScandal??-99;d.clubWeek=d.clubWeek??-1;
 return s;
}
const D=s=>ensureDrama(s).star.drama;
// Drama rolls its own dice, seeded once from the game's, so feuds, trouble and storylines never shift what the charts
// and the rest of the week would otherwise have done.
function droll(s){const d=D(s);if(d.rng==null)d.rng=((s.rng||1)^0x9E3779B9)>>>0;let t=(d.rng=(d.rng+0x6D2B79F5)>>>0);t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;}
export const R={rng:droll,pick:(s,list)=>list[Math.floor(droll(s)*list.length)],shuffle:(s,items)=>{for(let i=items.length-1;i>0;i--){const j=Math.floor(droll(s)*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;}};
const count=(s,key,by=1)=>{const c=D(s).counts;c[key]=(c[key]||0)+by;};
/** Adds a notice with its own key from the counter offers use. */
// 2.5's text names Velour and Peach Records: a notice reads them as the city it happened in names them (cityText).
function inCity(x,seen=new Set()){
 if(!x||typeof x!=='object'||seen.has(x))return x;seen.add(x);
 for(const k of Object.keys(x)){const v=x[k];if(typeof v==='string')x[k]=here(v);else inCity(v,seen);}
 return x;
}
export function addNotice(s,n){
 inCity(n);const d=D(s);n.key=s.star.nextOffer++;n.week=s.week;d.notices.push(n);
 // Career Paths read what happened to you from here (classic-path-log.js): the kind, the random event, the storyline scene, the trigger.
 logPath(s,`notice:${n.kind}`,{});if(n.event)logPath(s,`event:${n.event}`,{});if(n.kind==='story'&&n.scene)logPath(s,`story:${n.scene}`,{});if(n.trigger)logPath(s,`trigger:${n.trigger}`,{});
 if(d.notices.length>MAX_NOTICES)d.notices.splice(0,d.notices.length-MAX_NOTICES);
 return n;
}
/** The notices still to show, oldest first. */
export const notices=s=>D(s).notices.slice();
export function seeNotice(s,key){
 const d=D(s),n=d.notices.find(x=>x.key===key);
 if(n&&waitsForAnswer(s,n))I.fail('Pick an answer first.');
 d.notices=d.notices.filter(x=>x.key!==key);
}
/** A storyline's card that still waits for an answer can't just be dismissed. */
export const waitsForAnswer=(s,n)=>n.kind==='story'&&/-ask$/.test(n.scene)&&n.scene!=='tax-ask'&&!!s.star.stories?.list?.some(x=>x.key===n.story&&x.stage==='asked');

// ---- XP ----
const tierXp=(s,stat,mult)=>Math.round(STAR.locationXp[tierAt(level(s,stat))]*mult);
/** XP lost (never below zero): how much, and the new level when it dropped (0 when not). */
export function loseXp(s,stat,amount){
 const before=s.star.xp[stat]||0,after=Math.max(0,before-Math.max(0,amount));s.star.xp[stat]=after;
 const lb=levelFor(before),la=levelFor(after);return {lost:before-after,levelDown:la<lb?la:0};
}
export function hurt(s,hits,scale=1){
 const lost=[];let levelDrop=null;
 for(const h of hits||[]){const d=loseXp(s,h.stat,Math.round(tierXp(s,h.stat,h.amount)*scale));if(d.lost>0)lost.push({stat:h.stat,amount:d.lost});if(!levelDrop&&d.levelDown)levelDrop={stat:h.stat,level:d.levelDown};}
 return {lost,levelDrop};
}
export function help(s,gains,scale=1){
 const got=[];
 for(const g of gains||[]){const n=Math.round(tierXp(s,g.stat,g.amount)*scale);if(n>0){s.star.xp[g.stat]=(s.star.xp[g.stat]||0)+n;got.push({stat:g.stat,amount:n});}}
 return got;
}
// ---- talked about ----
// A scandal people can't stop talking about grows your Patronage: the cameras follow you more, not less. The cost lands
// on Renown (your name in the industry: lawsuits, no-shows, rivals' shots at your music) or Gracefulness (your image and
// polish: leaked photos, meltdowns, a mugshot). The Patronage it gives is never more than the XP it takes, so drama never
// comes out ahead of normal progression. Genuinely harmful trouble (fines, bans, cancellations, blacklists, being
// cancelled) still only hurts.
/** Takes `costs` (Renown or Gracefulness) and gives up to `gain` Patronage, capped at what was taken. Returns {got,lost,levelDrop}. */
export function buzz(s,gain,costs,scale=1){
 const h=hurt(s,costs,scale);
 const spent=h.lost.reduce((t,x)=>t+x.amount,0),n=Math.min(spent,Math.round(tierXp(s,'celebrity',gain)*scale));
 if(n>0)s.star.xp.celebrity=(s.star.xp.celebrity||0)+n;
 return {got:n>0?[{stat:'celebrity',amount:n}]:[],lost:h.lost,levelDrop:h.levelDrop};
}
/** Where a scandal's cost lands, by what set it off: letting people down costs Renown; everything else, your image. */
export const SCANDAL_COST=t=>t==='missed'||t==='stood-up'?'fame':'starQuality';
// Trouble that makes the papers: Patronage up a little, the cost on Renown or Gracefulness.
export const TROUBLE_BUZZ={
 scandal:{gain:.8,cost:1.5},
 arrest:{gain:.6,stat:'starQuality',cost:.9},
 fight:{gain:.5,stat:'starQuality',cost:.8},
 lawsuit:{gain:.4,stat:'fame',cost:.6},
 charges:{gain:.4,stat:'fame',cost:.6},
};
// Lawsuits a storyline's own card already counts (or that nobody gossips about) don't buzz a second time.
const QUIET_SUITS=new Set(['debt','divorce','crypto','regime']);
// Random events that get people talking: the cost (the event's own size) moves off Patronage, and Patronage goes up by `gain`.
export const EVENT_BUZZ={
 wardrobe:{gain:.6,stat:'starQuality'},'worst-dressed':{gain:.4,stat:'starQuality'},'bad-photo':{gain:.3,stat:'starQuality'},
 'blind-item':{gain:.6,stat:'fame'},'private-leak':{gain:.7,stat:'starQuality'},'ex-story':{gain:.6,stat:'starQuality'},
 'lip-sync':{gain:.6,stat:'starQuality'},'set-feud':{gain:.4,stat:'fame'},
};
// A rival's public shots: the Patronage they used to cost lands on `stat`, and you get talked about. Moves that
// blackball you, ban you or pull your bookings stay as they are.
export const MOVE_BUZZ={
 'diss-track':{gain:.5,stat:'fame'},subliminal:{gain:.3,stat:'fame'},'lyric-jab':{gain:.5,stat:'fame'},'on-air':{gain:.8,stat:'fame'},
 roast:{gain:.6,stat:'starQuality'},'interview-shade':{gain:.4,stat:'fame'},'reaction-video':{gain:.5,stat:'fame'},
 'shady-drop':{gain:.3,stat:'starQuality'},courtside:{gain:.3,stat:'starQuality'},'stage-read':{gain:.5,stat:'starQuality'},'art-piece':{gain:.4,stat:'starQuality'},
};
/** `hits` with every Patronage cost moved onto `stat` (merged with any cost already there). */
export function shiftHits(hits,stat){
 const out=[];
 for(const h of hits||[]){const to=h.stat==='celebrity'?stat:h.stat,e=out.find(x=>x.stat===to);if(e)e.amount=Math.round((e.amount+h.amount)*100)/100;else out.push({stat:to,amount:h.amount});}
 return out;
}
// A clapback that backfires: everyone saw it. Half its Patronage cost comes back as talk; the cost lands on Star
// Quality for a creative flop, Renown otherwise.
const BACKFIRE_GAIN=.5;
export const FEUD_LOST={gain:1,stat:'starQuality',cost:2.5};

/** A scandal big enough to cost a whole artist tier: takes the highest stat down a level at a time until the tier drops. Returns the tier fallen to, or null. */
export function fallTier(s,lost){
 const from=artistTier(s);if(from===0)return null;
 for(let i=0;i<40&&artistTier(s)>=from;i++){
  const stat=['fame','celebrity','starQuality'].sort((a,b)=>levelFor(s.star.xp[b]||0)-levelFor(s.star.xp[a]||0)||(s.star.xp[b]||0)-(s.star.xp[a]||0))[0];
  const xp=s.star.xp[stat]||0,to=Math.max(0,xpForLevel(levelFor(xp))-1);
  const e=lost.find(x=>x.stat===stat);if(e)e.amount+=xp-to;else lost.push({stat,amount:xp-to});s.star.xp[stat]=to;
 }
 return TIERS[artistTier(s)];
}

// ---- who's who ----
const gradeIdx=g=>Math.max(0,TIERS.indexOf(g));
const circle=s=>s.star.circle;
export const tieOf=(s,id)=>isPartner(s,id)?'dating':circle(s)[id]?.tie||'';
export const isFeuding=(s,id)=>circle(s)[id]?.tie==='feud';
export const feudWith=(s,id)=>D(s).feuds.find(f=>f.id===id)||null;
const gradeIn=f=>f?.npc?gradeIdx(f.npcGrade):gradeIdx(celebrity(f?.id)?.grade);
const rolesOf=id=>celebrity(id)?.roles||[];
/** Starts a feud: they're a rival in your circle now, with a tug of war of their own. `npc` keeps a made-up person's grade and line of work. */
export function startFeud(s,who,npc=null){
 if(!who?.id)return null;
 const d=D(s);
 dropPartner(s,who.id);
 const c=celebrity(who.id);
 circle(s)[who.id]={...(circle(s)[who.id]||{}),name:who.name||c?.name,grade:npc?.grade||c?.grade||who.grade||'D',bond:0,tie:'feud',...(npc?{npc:true,role:npc.role,tag:npc.tag}:{})};
 d.feuds=d.feuds.filter(f=>f.id!==who.id);
 const f={id:who.id,name:who.name||c?.name,heat:START_HEAT,heatWeek:s.week,started:s.week,score:0,next:s.week+1,rounds:0,pending:null,theirs:null,mine:null,truceWeek:-1,allies:{},...(npc?{npc:true,npcGrade:npc.grade,npcRole:npc.role,npcTag:npc.tag}:{})};
 d.feuds.push(f);count(s,'feud:started');
 return f;
}
/** Ends a feud on good terms (a rival you agreed to work with). True when there was one. */
export function makePeace(s,id){if(!feudWith(s,id))return false;endFeud(s,id);return true;}
function endFeud(s,id){
 const d=D(s);d.feuds=d.feuds.filter(f=>f.id!==id);
 const e=circle(s)[id];if(e?.tie==='feud'){if(e.npc)delete circle(s)[id];else{e.tie='acquainted';e.bond=0;}}
}
export const heatAt=(f,week)=>Math.max(0,Math.round(f.heat-HEAT_COOL*Math.max(0,week-f.heatWeek)));
function warm(f,week,by){f.heat=clamp(heatAt(f,week)+by,0,100);f.heatWeek=week;}
/** When they hit again: next week when it's hot, in two when it's warm, in three when it's cooling. */
const nextShot=(heat,week)=>week+(heat>=70?1:heat>=35?2:3);
export const scoreText=score=>score>=60?"you're winning big":score>=15?"you're ahead":score>-15?"it's neck and neck":score>-60?"they're ahead":"they're winning big";
/** A made-up name for a diss track at `name`. */
export const dissTitle=(name,roll)=>{const n=first(name);return [`${n} Who?`,`Dear ${n}`,`${n}'s Funeral`,'Hit Back','Smoke','Receipts',`Sorry Not Sorry, ${n}`,'Free Smoke',`${n} Fell Off`,'Paper Crown'][Math.floor(roll*10)%10];};
const fill=(text,me,them,song='')=>here(String(text||'')).replaceAll('{me}',me).replaceAll('{Me}',first(me)).replaceAll('{them}',them).replaceAll('{song}',song);
function movesFor(f,big=false,id=f?.id){
 const roles=f?.npc?[f.npcRole]:rolesOf(id),grade=f?gradeIn(f):gradeIdx(celebrity(id)?.grade);
 const fits=DRAMA.npcMoves.filter(m=>m.roles.some(r=>roles.includes(r))&&(!m.big||big||grade>=3));
 return fits.length?fits:DRAMA.npcMoves.filter(m=>m.roles.includes('socialite'));
}
/** A feud lasts at most this many weeks: then whoever is ahead wins it. */
export const FEUD_WEEKS=3;
const timeUp=(s,f)=>s.week-(f.started??s.week)>=FEUD_WEEKS;
function finish(s,f){
 const up=timeUp(s,f);
 if(Math.abs(f.score)<100&&!up)return false;
 const won=f.score>0,b=won?null:buzz(s,FEUD_LOST.gain,[{stat:FEUD_LOST.stat,amount:FEUD_LOST.cost}]);
 const xp=won?help(s,[{stat:'fame',amount:5},{stat:'celebrity',amount:5}]):b.lost;
 endFeud(s,f.id);count(s,`feud:${won?'won':'lost'}`);
 addNotice(s,{kind:'feud-end',who:{id:f.id,name:f.name},won,xp,...(b?{got:b.got}:{}),...(up&&Math.abs(f.score)<100?{weeks:FEUD_WEEKS}:{})});
 return true;
}

/** Their turn, each week: an unanswered hit goes to them, and whoever's due hits you with whatever platform they have. */
export function settleFeuds(s){
 const d=D(s),me=s.player.name;
 d.feuds=d.feuds.filter(f=>circle(s)[f.id]?.tie==='feud');
 for(const f of [...d.feuds]){
  f.started??=s.week;// Old saves: the three weeks start now.
  if(f.pending&&f.pending.until<=s.week){
   const h=hurt(s,[{stat:'celebrity',amount:IGNORED_HIT}]);f.pending=null;f.score-=IGNORED_POWER;
   addNotice(s,{kind:'feud-reply',who:{id:f.id,name:f.name},ignored:true,xp:h.lost,score:f.score});
   if(finish(s,f))continue;
  }
  // Three weeks in, it's over: whoever is ahead wins.
  if(timeUp(s,f)){finish(s,f);continue;}
  if(f.next>s.week||f.pending)continue;
  const heat=heatAt(f,s.week);
  if(heat<=0){f.next=s.week+1;continue;}
  const all=movesFor(f,heat>=70),pool=all.filter(m=>m.id!==f.theirs).length?all.filter(m=>m.id!==f.theirs):all;
  const move=R.pick(s,pool),grade=gradeIn(f),song=move.songs?.length?R.pick(s,move.songs):'';
  const talk=MOVE_BUZZ[move.id],h=talk?buzz(s,talk.gain,shiftHits(move.hit,talk.stat),HIT_BY_GRADE[grade]):hurt(s,move.hit,HIT_BY_GRADE[grade]);
  const n={kind:'feud-hit',who:{id:f.id,name:f.name},move:move.id,song,headline:fill(move.title,me,f.name,fill(song,me,f.name)),xp:h.lost,...(h.got?{got:h.got}:{}),levelDrop:h.levelDrop,until:s.week+1};
  if(move.blackball&&!f.npc){d.blacklist=d.blacklist.filter(b=>b.id!==f.id);d.blacklist.push({id:f.id,name:f.name,until:s.week+2});n.blackball=true;}
  if(move.ban){d.bans[move.ban]=s.week+1;n.place=move.ban;}
  if(move.cancel?.length){const gone=s.star.offers.find(o=>move.cancel.includes(o.id));if(gone){s.star.offers=s.star.offers.filter(o=>o!==gone);n.cancelled=[offerTitle(gone)];}}
  const power=Math.round(move.power*THEIR_PUNCH*POWER_BY_GRADE[grade]);
  warm(f,s.week,SHOT_HEAT);f.score=Math.max(-100,f.score-power);f.theirs=move.id;f.rounds++;
  f.pending={move:move.id,until:s.week+1};f.next=nextShot(heatAt(f,s.week),s.week);
  n.score=f.score;addNotice(s,n);
  finish(s,f);
 }
}
const offerTitle=o=>offerName(o);

/** What stops you making clapback `c`, or ''. Classic has no team to hire, so a publicist's receipts and a lawyer's case cost a fee instead. */
export function clapLocked(s,c){
 const need=clapKind(c.kind)?.needs;
 if(need==='music')return [...s.packages.released,...s.packages.unreleased].some(p=>p.type==='Studio Recording')?'':'Write a song first.';
 return '';
}
export const clapFee=(s,c)=>{const need=clapKind(c.kind)?.needs;return need==='publicist'||need==='lawyer'?LAWYER[artistTier(s)]:0;};
/** Your odds of landing a clapback of `kind` against them (0 to 1). Truces go by the score. */
export function oddsOf(s,kind,f){
 if(kind==='truce')return clamp(TRUCE_ODDS+(f?.score||0)/200,.1,.95);
 const k=clapKind(kind),gap=artistTier(s)-gradeIn(f),sq=tierAt(level(s,'starQuality'));
 return k.odds>=1?1:clamp(k.odds+gap*.08+(k.creative?sq*.04:0)+(k.court?.1:0),.1,.95);
}
/** The 🔥 pins at a place while you're feuding: one per clapback, with its odds against each rival. */
export function clapbacksAt(s,pl){
 const d=D(s);if(!d.feuds.length)return [];
 return DRAMA.clapbacks.filter(c=>c.place===pl&&c.kind!=='rally').map(c=>{
  const k=clapKind(c.kind),wait=Math.max(0,(s.star.cooldowns[`clap:${c.id}`]||0)-s.week);
  return {...c,energy:energyFor(k.minutes),fee:clapFee(s,c),locked:clapLocked(s,c),wait,odds:Object.fromEntries(d.feuds.map(f=>[f.id,oddsOf(s,c.kind,f)]))};
 });
}
const target=(s,id)=>{if(id)return id;const list=D(s).feuds;if(list.length===1)return list[0].id;I.fail('Who are you hitting back at?');};
/** You hit back at a rival with a 🔥 pin where you are: answering their last hit, or a shot of your own. */
export function fireBack(s,clapId,at,rivalId,title){
 I.active(s);ensureDrama(s);
 const c=clapback(clapId);if(!c||c.kind==='rally')I.fail('That move does not exist.');
 if(at!==c.place)I.fail('You can\'t do that here.');
 barredCheck(s,at);
 const id=target(s,rivalId);if(!isFeuding(s,id))I.fail('You\'re not feuding with them.');
 const lock=clapLocked(s,c);if(lock)I.fail(lock);
 if((s.star.cooldowns[`clap:${clapId}`]||0)>s.week)I.fail('You did that not long ago. Try another way to hit back.');
 const k=clapKind(c.kind),fee=clapFee(s,c);
 if(s.player.money<fee)I.fail(`You need ${money(fee)}.`);
 I.spendEnergy(s,energyFor(k.minutes),'do that');
 s.player.money-=fee;
 const f=feudWith(s,id),answering=!!f.pending;
 const landed=R.rng(s)<oddsOf(s,c.kind,f);
 const repeat=f.mine===c.kind?REPEAT:1,scale=POWER_BY_GRADE[artistTier(s)]*repeat;
 s.star.cooldowns[`clap:${clapId}`]=s.week+1;
 const track=k.track?(String(title||'').trim()||dissTitle(f.name,R.rng(s))):null;
 let xp,got=null,earned=0,spent=fee;
 if(landed){
  xp=help(s,k.gain,PAYOFF);
  // A diss track that lands goes out as a single, with a release week's push behind it.
  if(k.track)releaseSong(s,track,60);
  if(k.court){earned=LAWSUIT_FLOOR[gradeIn(f)];s.player.money+=earned;}
 } else {
  const cel=(k.loss||[]).filter(x=>x.stat==='celebrity').reduce((t,x)=>t+x.amount,0);
  const b=buzz(s,cel*BACKFIRE_GAIN,shiftHits(k.loss,k.creative?'starQuality':'fame'));xp=b.lost;got=b.got;
  // Leaked receipts that don't land: they sue.
  if(k.sue)consequence(s,'lawsuit',{who:{id,name:f.name},trigger:'feud',why:'of the letters you leaked'});
 }
 const power=Math.round(landed?k.power*PUNCH*scale:k.miss);
 warm(f,s.week,k.hasHeat?k.heat:SHOT_HEAT);f.score=clamp(f.score+power,-100,100);f.mine=c.kind;f.pending=null;f.rounds++;
 // A shot of your own wakes them up: they answer next week.
 if(!answering&&c.kind!=='highroad')f.next=Math.min(f.next,s.week+1);
 count(s,`clap:${c.kind}`);
 const n=addNotice(s,{kind:'feud-reply',who:{id,name:f.name},clap:clapId,landed,xp,...(got?{got}:{}),gained:landed,track,repeat:repeat<1,score:f.score,earned,spent});
 const ended=finish(s,f);
 return {kind:'clapback',id:clapId,place:at,title:c.name,landed,track,energy:energyFor(k.minutes),ended,notice:n.key,score:f.score,who:f.name};
}
/** Offer a rival a truce, face to face. Made-up rivals from before you were famous never take one. */
export function tryTruce(s,id,at){
 I.active(s);ensureDrama(s);
 const f=feudWith(s,id)||I.fail('You\'re not feuding with them.');
 if(f.npc)I.fail(`${f.name} isn't interested in making peace. Beat them from the 🔥 beef strip.`);
 if(at&&!presentAt(s,at).some(c=>c.id===id))I.fail(`${f.name} isn't here this week.`);
 if(f.truceWeek>s.week)I.fail(`${f.name} isn't ready to hear it yet. Give it a week.`);
 I.spendEnergy(s,5,'talk');
 if(R.rng(s)<oddsOf(s,'truce',f)){
  endFeud(s,id);const xp=help(s,[{stat:'fame',amount:.5}]);count(s,'social:makeup');
  if(circle(s)[id])circle(s)[id].bond=1;
  addNotice(s,{kind:'feud-reply',who:{id,name:f.name},clap:'truce',landed:true,truce:true,xp});
  return {kind:'truce',who:f.name,landed:true};
 }
 f.score=clamp(f.score-5,-100,100);f.truceWeek=s.week+1;
 addNotice(s,{kind:'feud-reply',who:{id,name:f.name},clap:'truce',score:f.score});
 return {kind:'truce',who:f.name,landed:false};
}
/** How likely a friend is to back you against a rival: a partner nearly always, a friend by how close you are. */
export function backChance(s,friend){
 const tie=tieOf(s,friend);if(tie==='feud')return 0;
 const bond=circle(s)[friend]?.bond||0;
 return clamp(tie==='dating'?.85:tie==='friends'?.4+bond/20:circle(s)[friend]?.introduced?.1:.03,0,.95);
}
/** Up to three friends (your closest) are asked to back you. Whoever says yes hits them with their own platform. */
export function rally(s,rivalId,at='home'){
 I.active(s);ensureDrama(s);
 if(at!=='home')I.fail('Send for your friends from your room.');
 const id=target(s,rivalId),f=feudWith(s,id)||I.fail('You\'re not feuding with them.');
 const asked=Object.entries(circle(s)).filter(([cid,c])=>cid!==id&&c.tie!=='feud'&&celebrity(cid)&&(f.allies?.[cid]||0)<=s.week)
  .sort(([a,x],[b,y])=>(b===s.star.partner)-(a===s.star.partner)||(y.bond||0)-(x.bond||0)).slice(0,RALLY_MAX).map(([cid])=>cid);
 if(!asked.length)I.fail('You don\'t have any famous friends to send for. Make some around the Realms first.');
 I.spendEnergy(s,10,'send those ravens');
 const answers=asked.map(cid=>{
  const c=celebrity(cid);
  if(R.rng(s)>=backChance(s,cid))return {id:cid,name:c.name,yes:false,line:R.pick(s,DRAMA.feudNoLines).replaceAll('{them}',f.name)};
  const move=R.pick(s,movesFor(null,false,cid));
  return {id:cid,name:c.name,yes:true,move:move.id,power:Math.round(move.power*PUNCH*.8*POWER_BY_GRADE[gradeIdx(c.grade)]),line:(DRAMA.feudVows.find(v=>v.id===move.id)?.text||'I have your back. Watch this.').replaceAll('{them}',f.name)};
 });
 const power=answers.reduce((t,a)=>t+(a.power||0),0);
 warm(f,s.week,answers.some(a=>a.yes)?SHOT_HEAT:0);f.score=clamp(f.score+power,-100,100);
 f.allies=f.allies||{};for(const cid of asked)f.allies[cid]=s.week+1;
 addNotice(s,{kind:'feud-rally',who:{id,name:f.name},answers,score:f.score});
 const ended=finish(s,f);
 return {kind:'rally',answers,ended,score:f.score,who:f.name};
}
/** Start a public feud with someone in the room (anyone but your partner and people you've never met). */
export function pickFight(s,id,at){
 I.active(s);ensureDrama(s);
 const c=celebrity(id)||I.fail('They are not here.');
 if(at&&!presentAt(s,at).some(x=>x.id===id))I.fail(`${c.name} isn't here this week.`);
 if(isFeuding(s,id))I.fail(`You're already feuding with ${c.name}.`);
 if(isPartner(s,id))I.fail(`${c.name} is your sweetheart. End it with them first if you want a fight.`);
 I.spendEnergy(s,5,'do that');
 const f=startFeud(s,{id,name:c.name});
 const xp=help(s,[{stat:'fame',amount:.6}]);
 addNotice(s,{kind:'relationship',who:{id,name:c.name},tieNow:'feud',started:true,xp});
 return {kind:'social',social:'feud',who:c.name,whoId:id,stat:'fame',xp:xp[0]?.amount||0,energy:5,levelUps:{},tie:'feud',feud:f.id};
}

// ---- songs (a diss track, a rush release, a re-record) ----
export function releaseSong(s,title,hype=40){
 const p={id:`p${s.nextId++}`,type:'Studio Recording',name:title,isPlayerPackage:true,isReleased:false,salesMultiplier:1.2,priceMultiplier:.02,totalFutureSales:Math.floor(R.rng(s)*10000),collaborators:[],royalties:{},hype:0,hypeIds:[],isSingle:true,playerPercentage:100,currentPosition:500,lastPosition:null,peakPosition:500,weeksAtPeak:0,weeksOnChart:0,movement:'new',possibleWeeklySales:0,weeklySales:[],totalSales:0,weeksOut:0,childPackageIds:[],genre:s.genre.last,releaseDate:null,setList:[],venues:[],isFinished:false};
 Object.assign(p,{hype},I.metacriticScores(s,[],0));
 I.releasePackage(s,p);I.note(s,`The bards are singing “${title}” now.`);
 return p;
}
/** A push behind your latest song. */
export function pushLatest(s,hype=40){
 const p=[...s.packages.released].filter(x=>x.type==='Studio Recording').sort((a,b)=>(b.releaseWeek??0)-(a.releaseWeek??0))[0];
 if(p)p.hype=(p.hype||0)+hype;
 return p||null;
}

// ---- trouble: what gets you in it, and what happens ----
/** Chance a move gets you in trouble, and the trigger it sets off, or null. */
export function moveTrouble(s,id,withName){
 if(MESSY[id])return {trigger:'messy',chance:.35,ctx:{what:MESSY[id]}};
 if(PARTY[id])return {trigger:'partying',chance:.25,ctx:{what:PARTY[id]}};
 const partner=s.star.partner&&circle(s)[s.star.partner];
 if(CHEATING.includes(id)&&partner)return {trigger:'cheating',chance:.5,ctx:{what:id==='club.dance-celeb'?`dancing with ${withName||'a stranger at The Chameleon'}`:'flirting with your fellow player',partner:{id:s.star.partner,name:partner.name}}};
 return null;
}
const headline=(trigger,s)=>{const h=DRAMA.headlines.find(x=>x.trigger===trigger)||DRAMA.headlines.find(x=>x.trigger==='missed');return R.pick(s,h.lines);};
// ---- Vice City ----
// Nobody in Vice City sues you over a deal you skipped. Letting people down costs you a debt, a beating (from them or
// someone they send), your name with their crowd, a tip to the police, or a setback on an operation. Court is only for
// charges the police bring.
export const viceNow=s=>isVice(s.star?.city||'vicecity');
// Streamer Life (Miami): no markers, tip-offs or collectors. Letting someone down starts drama, gets you talked
// about or loses you a booking; debts and lawsuits run the usual way.
const VICE_TRIGGERS={
 missed:[{id:'fight',weight:3,needs:'who'},{id:'word',weight:3,needs:'who'},{id:'cancelled',weight:2,needs:'booked'},{id:'fameLoss',weight:1}],
 messy:[{id:'scandal',weight:3},{id:'fight',weight:2},{id:'cancelled',weight:2,needs:'booked'},{id:'fameLoss',weight:2},{id:'ban',weight:1}],
};
const LACKEYS=['a big sellsword called Tiny','Hob the Hammer','a Flea Bottom boy called Rat','Two-Swords','Moose of the Street of Steel','Lefty','a man with a cudgel','two men in a hay wagon'];
const VICE_CHARGES=['poaching the king\'s deer in the kingswood','brawling on the Street of Steel','smuggling Dornish red past the Mud Gate','receiving stolen silver in Flea Bottom'];
const MARKER_SHARE=[.08,.18],MARKER_WEEKS=2;
const settingUp=s=>(s.ops?.list||[]).find(o=>o.status==='setup')||null;
/** The big names don't come themselves: they send someone. */
function sentFor(s,who){const c=who?.id?celebrity(who.id):null;return c&&['B','A','S'].includes(c.grade)?R.pick(s,LACKEYS):null;}
/** What you owe someone you let down. They come to collect in two weeks. */
function owe(s,ctx){
 const d=D(s),cash=Math.max(0,s.player.money),share=MARKER_SHARE[0]+(MARKER_SHARE[1]-MARKER_SHARE[0])*R.rng(s);
 const amount=Math.max(LAWSUIT_FLOOR[artistTier(s)],round50(cash*share)),who=ctx.who||{id:null,name:'The people you let down'};
 d.markers.push({key:s.star.nextOffer++,who:{id:who.id||null,name:who.name},amount,due:s.week+MARKER_WEEKS,why:ctx.why});
 return addNotice(s,{kind:'marker',trigger:ctx.trigger,why:ctx.why,who:{id:who.id||null,name:who.name},amount,due:s.week+MARKER_WEEKS});
}
/** Debts that come due: paid out of your cash if it's there; if it isn't, they take it out of you. */
function collectMarkers(s){
 const d=D(s);
 for(const m of d.markers.filter(m=>m.due<=s.week)){
  d.markers=d.markers.filter(x=>x!==m);
  if(s.player.money>=m.amount){s.player.money-=m.amount;addNotice(s,{kind:'collected',who:m.who,amount:m.amount,why:m.why});}
  else consequence(s,'fight',{who:m.who,why:`you never paid the ${money(m.amount)} you owed`,trigger:'debt',forceLoss:true,sent:true});
 }
}
/** One of trouble's consequences. */
export function consequence(s,id,ctx={}){
 const d=D(s),tier=artistTier(s),w=s.week;
 switch(id){
  case 'fight':{
   const boss=ctx.who||ctx.partner;
   const lackey=null;// Miami: nobody sends someone else to settle it.
   const them=lackey?{name:lackey}:boss||{name:R.pick(s,BYSTANDERS)};
   const won=!ctx.forceLoss&&R.rng(s)<Math.min(.75,.2+.4*s.energy.current/Math.max(1,energyMax(s))+.02*level(s,'starQuality'));
   const lost=won?between([5,15],R.rng(s)):between([18,40],R.rng(s));
   const rounds=[];let mine=100,theirs=100;
   for(let i=0;i<6&&mine>0&&theirs>0;i++){const me=R.rng(s)<(won?.62:.38),hit=between([12,28],R.rng(s));if(me)theirs=Math.max(0,theirs-hit);else mine=Math.max(0,mine-hit);rounds.push({by:me?'me':'them',hit});}
   rounds.push({by:won?'me':'them',hit:won?theirs:mine,ko:true});
   s.energy.current=Math.max(0,s.energy.current-lost);
   const b=troubleBuzz(s,'fight');
   return addNotice(s,{kind:'fight',trigger:ctx.trigger,why:ctx.why,who:{id:them.id||null,name:them.name},...(lackey?{sentBy:boss.name}:{}),won,energy:lost,rounds,xp:b.lost,got:b.got});
  }
  case 'marker':return owe(s,ctx);
  case 'collect':return consequence(s,'fight',{...ctx,who:{id:null,name:'A Flea Bottom moneylender'},sent:true});
  case 'word':{
   const who=ctx.who,c=who?.id?celebrity(who.id):null;if(!c)return consequence(s,'fameLoss',ctx);
   const crowd=(c.roles||[]).find(r=>r!=='vice');
   const crew=(STAR.celebrities||[]).filter(p=>p.vice&&crowd&&(p.roles||[]).includes(crowd)).slice(0,12);
   for(const p of [c,...crew.filter(p=>p.id!==c.id)]){d.blacklist=d.blacklist.filter(b=>b.id!==p.id);d.blacklist.push({id:p.id,name:p.name,until:w+2});}
   const r=loseXp(s,'fame',tierXp(s,'fame',1));
   return addNotice(s,{kind:'word',trigger:ctx.trigger,why:ctx.why,who:{id:c.id,name:c.name},crowd:crew.length,until:w+2,xp:[{stat:'fame',amount:r.lost}],levelDown:r.levelDown});
  }
  case 'tipoff':return consequence(s,'charges',{...ctx,why:'somebody tipped off the Gold Cloaks about you',charge:R.pick(s,VICE_CHARGES),tipBy:ctx.who?.name||null});
  case 'setback':{
   const op=settingUp(s);if(!op)return consequence(s,'fameLoss',ctx);
   const weeks=between([1,2],R.rng(s));op.readyWeek+=weeks;op.odds=Math.max(5,op.odds-8);
   return addNotice(s,{kind:'setback',trigger:ctx.trigger,why:ctx.why,who:ctx.who||null,op:op.name,weeks});
  }
  case 'lawsuit':{
   const share=LAWSUIT_SHARE[0]+(LAWSUIT_SHARE[1]-LAWSUIT_SHARE[0])*R.rng(s),cash=s.player.money;
   const claim=ctx.trigger==='debt'?round50(-cash*.25)+LAWSUIT_FLOOR[tier]:Math.max(LAWSUIT_FLOOR[tier],round50(Math.max(0,cash)*share));
   const plaintiff=ctx.trigger==='debt'?'Your moneylenders':ctx.who?.name||ctx.plaintiff||'The master of the Tourney Grounds';
   const b=QUIET_SUITS.has(ctx.trigger)?null:troubleBuzz(s,'lawsuit',ctx.trigger==='song'?'starQuality':null);
   return openCase(s,{kind:'civil',claim,plaintiff,reason:ctx.why,trigger:ctx.trigger},b);
  }
  case 'charges':return openCase(s,{kind:'criminal',plaintiff:'The Crown',reason:ctx.why,trigger:ctx.trigger,charge:ctx.charge||(ctx.trigger==='reckless'?'reckless riding':ctx.trigger==='partying'?'disturbing the king\'s peace':'conduct unbecoming')},troubleBuzz(s,'charges'));
  case 'fine':{const amount=FINE[tier];s.player.money-=amount;return addNotice(s,{kind:'fine',trigger:ctx.trigger,why:ctx.why,amount,what:ctx.trigger==='reckless'?'speeding ticket':'noise complaint'});}
  case 'arrest':return jail(s,ctx,troubleBuzz(s,'arrest'));
  case 'service':{const hours=between(SERVICE_HOURS,R.rng(s));d.service={hours,done:0,by:w+2,reason:ctx.why};return addNotice(s,{kind:'service',trigger:ctx.trigger,why:ctx.why,hours,by:w+2});}
  case 'fameLoss':{const r=loseXp(s,'fame',tierXp(s,'fame',1.5));return addNotice(s,{kind:'fameLoss',trigger:ctx.trigger,why:ctx.why,xp:[{stat:'fame',amount:r.lost}],levelDown:r.levelDown});}
  case 'scandal':{const b=troubleBuzz(s,'scandal',SCANDAL_COST(ctx.trigger));d.lastScandal=w;return addNotice(s,{kind:'scandal',trigger:ctx.trigger,why:ctx.why,headline:headline(ctx.trigger,s),who:ctx.who||ctx.partner||null,what:ctx.what,xp:b.lost,got:b.got,levelDown:b.levelDrop?.level||0});}
  case 'cancelled':{
   const gone=s.star.offers.filter(o=>o.booked&&!o.story).slice(0,2);
   if(!gone.length)return consequence(s,'fameLoss',ctx);
   s.star.offers=s.star.offers.filter(o=>!gone.includes(o));
   return addNotice(s,{kind:'cancelled',trigger:ctx.trigger,why:ctx.why,offers:gone.map(o=>({id:o.id,name:offerTitle(o),caller:o.caller||o.who||null}))});
  }
  case 'ban':{
   const pl=ctx.place&&ctx.place!=='home'&&ctx.place!=='police'&&ctx.place!=='court'?ctx.place:R.pick(s,['club','events','yacht','label']);
   d.bans[pl]=w+1;return addNotice(s,{kind:'ban',trigger:ctx.trigger,why:ctx.why,place:pl,until:w+1});
  }
  case 'relationship':{
   let target=ctx.partner||(ctx.who?.id&&circle(s)[ctx.who.id]?ctx.who:null);
   if(!target){const f=Object.entries(circle(s)).filter(([,c])=>c.tie==='friends').pop();target=f?{id:f[0],name:f[1].name}:ctx.who;}
   if(!target?.id||!celebrity(target.id))return consequence(s,'scandal',ctx);
   const was=tieOf(s,target.id),feud=!was||was==='acquainted'||R.rng(s)<.4;
   dropPartner(s,target.id);
   if(feud)startFeud(s,target);else if(circle(s)[target.id]){circle(s)[target.id].tie='acquainted';circle(s)[target.id].bond=0;}
   return addNotice(s,{kind:'relationship',trigger:ctx.trigger,why:ctx.why,who:{id:target.id,name:target.name},was,tieNow:feud?'feud':null});
  }
  case 'blacklist':{
   const who=ctx.who;if(!who?.id||!celebrity(who.id))return consequence(s,'fameLoss',ctx);
   d.blacklist=d.blacklist.filter(b=>b.id!==who.id);d.blacklist.push({id:who.id,name:who.name,until:w+2});
   return addNotice(s,{kind:'blacklist',trigger:ctx.trigger,why:ctx.why,who:{id:who.id,name:who.name},until:w+2});
  }
  case 'restraining':{
   const who=ctx.partner||ctx.who;if(!who?.id)return consequence(s,'scandal',ctx);
   if(circle(s)[who.id]&&!isFeuding(s,who.id))startFeud(s,who);
   d.restraining=d.restraining.filter(r=>r.id!==who.id);d.restraining.push({id:who.id,name:who.name,until:w+2});
   return addNotice(s,{kind:'restraining',trigger:ctx.trigger,why:ctx.why,who:{id:who.id,name:who.name},until:w+2});
  }
 }
 return null;
}
/** Trouble that makes the papers (TROUBLE_BUZZ): Patronage up, the cost on Renown or Gracefulness. */
function troubleBuzz(s,kind,stat=null){const t=TROUBLE_BUZZ[kind];return buzz(s,t.gain,[{stat:stat||t.stat,amount:t.cost}]);}
const buzzed=b=>b?{xp:b.lost,got:b.got}:{};
function openCase(s,c,b=null){
 const d=D(s);c.key=s.star.nextOffer++;c.at=s.week+1;c.lawyer=false;d.cases.push(c);
 return addNotice(s,{kind:c.kind==='civil'?'lawsuit':'charges',trigger:c.trigger,why:c.reason,case:{...c},...buzzed(b)});
}
function jail(s,ctx,b=null){
 const d=D(s),bail=BAIL[artistTier(s)];
 d.jail={until:s.week+1,bail,reason:ctx.why};d.warrant='';
 return addNotice(s,{kind:'arrest',trigger:ctx.trigger,why:ctx.why,bail,...buzzed(b)});
}
/** Picks what a trigger leads to, by weight, and does it. Bad press travels: now and then a booking pulls out too. */
export function trigger(s,id,ctx={}){
 const def=DRAMA.triggers.find(t=>t.id===id);if(!def)return null;
 const booked=s.star.offers.some(o=>o.booked&&!o.story);
 const has=needs=>needs==='who'?!!ctx.who:needs==='partner'?!!ctx.partner:needs==='booked'?booked:needs==='op'?!!settingUp(s):true;
 const base=viceNow(s)?(VICE_TRIGGERS[id]||def.list):def.list;
 const list=base.filter(x=>!x.needs||has(x.needs));
 let at=R.rng(s)*list.reduce((t,x)=>t+x.weight,0),pick=list[list.length-1];
 for(const x of list){if(at<x.weight){pick=x;break;}at-=x.weight;}
 const n=consequence(s,pick.id,{...ctx,trigger:id});
 if(['scandal','arrest','charges','fight'].includes(pick.id)&&booked&&R.rng(s)<.35)consequence(s,'cancelled',{...ctx,trigger:id});
 return n;
}

// ---- where you can go ----
export function tidy(s){
 const d=D(s);
 for(const [pl,until] of Object.entries(d.bans))if(until<=s.week)delete d.bans[pl];
 d.blacklist=d.blacklist.filter(b=>b.until>s.week);d.restraining=d.restraining.filter(r=>r.until>s.week);
}
/** Why you can't go to a place right now, or ''. */
export function barredFrom(s,pl){
 const d=D(s);
 if(d.jail&&pl!=='police')return `You're in a cell at ${place('police')?.name||'the Gold Cloaks’ Barracks'}. Pay your bail or serve your time first.`;
 if((d.bans[pl]||0)>s.week)return `You're banned from ${place(pl)?.name||'there'} until next week.`;
 const order=d.restraining.find(r=>r.until>s.week&&presentAt(s,pl).some(c=>c.id===r.id));
 return order?`${order.name} is there, and a writ from the Small Council keeps you away from them.`:'';
}
export function barredCheck(s,pl){const why=barredFrom(s,pl);if(why)I.fail(why);}
/** Is a call from this person blocked (they, or their circle, are blacklisting you)? */
export const blacklisted=(s,offer)=>{const id=(offer.who||offer.caller)?.id;return !!id&&D(s).blacklist.some(b=>b.id===id&&b.until>s.week);};

// ---- random events ----
const ownCar=s=>(s.player.properties||[]).some(p=>p.type==='Cars');
const homePrice=s=>(s.player.properties||[]).filter(p=>p.type==='Real Estate').reduce((t,p)=>t+(p.price||0),0);
export const netWorth=s=>Math.max(0,s.player.money)+(s.player.properties||[]).reduce((t,p)=>t+(p.price||0),0);
const latestSong=s=>[...s.packages.released].filter(p=>p.type==='Studio Recording').sort((a,b)=>(b.releaseWeek??0)-(a.releaseWeek??0))[0]?.name||null;
function context(s,extra={}){
 const fame=level(s,'fame'),d=D(s);
 return {fame,cash:s.player.money,partner:s.star.partner?{id:s.star.partner,name:circle(s)[s.star.partner]?.name}:null,feud:d.feuds.length>0,
  exes:d.counts['social:breakup']||0,worn:s.energy.current<25,song:latestSong(s),ownCar:ownCar(s),homePrice:homePrice(s),netWorth:netWorth(s),afterClub:d.clubWeek===s.week,late:extra.place==='club',...extra};
}
function eventIf(id,c){
 switch(id){
  case 'bad-photo':case 'old-tweets':return c.fame>=(id==='bad-photo'?3:5);
  case 'stalker':return c.fame>=5;case 'mobbed':return c.fame>=3&&!c.ownCar;case 'attacked':return c.place==='club'||c.late;case 'break-in':return c.homePrice>0;
  case 'car-chase':return c.fame>=7&&c.ownCar;case 'blind-item':return c.feud;case 'private-leak':return !!c.partner;case 'ex-story':return c.exes>0&&!c.partner;
  case 'collapse':return c.worn;case 'dui':return c.ownCar&&c.afterClub;case 'theft':return c.cash>=50000;case 'tax-audit':return c.netWorth>=25000000;case 'song-lawsuit':return !!c.song;
  default:return true;
 }
}
function happen(s,e,c){
 const tier=artistTier(s),eff=e.effects;
 const n={kind:'event',event:e.id,icon:e.icon,title:e.name,who:{name:e.who.name},whoTag:e.who.tag,lines:e.lines.map(l=>l.replaceAll('{me}','You').replaceAll('{partner}',c.partner?.name||'your partner')),headline:e.headline,partner:c.partner?.name||null};
 const talk=EVENT_BUZZ[e.id];
 if(talk&&eff.xpStat){const b=buzz(s,talk.gain,[{stat:talk.stat,amount:eff.xpMult}]);n.xp=b.lost;n.got=b.got;n.levelDown=b.levelDrop?.level||0;}
 else if(eff.xpStat){const r=loseXp(s,eff.xpStat,tierXp(s,eff.xpStat,eff.xpMult));n.xp=[{stat:eff.xpStat,amount:r.lost}];n.levelDown=r.levelDown;}
 let loss=0;
 if(eff.cash?.length)loss+=eff.cash[tier];
 if(eff.payCut>0&&c.pay)loss+=Math.round(c.pay*eff.payCut);
 let share=0;
 if(eff.cashShare>0)share+=round50(Math.max(0,s.player.money)*eff.cashShare);
 if(eff.worthShare>0)share+=Math.round(c.netWorth*eff.worthShare/1000)*1000;
 loss+=capShareLoss(share,tier);
 if(eff.bill)loss+=HOSPITAL_BILL[tier];
 n.cash=loss;s.player.money-=loss;
 const energy=(eff.health||0)+(eff.minutes?energyFor(eff.minutes):0);
 if(energy){const took=Math.min(s.energy.current,energy);s.energy.current-=took;n.energy=took;}
 if(eff.bond>0&&c.partner&&circle(s)[c.partner.id])circle(s)[c.partner.id].bond=Math.max(0,(circle(s)[c.partner.id].bond||0)-1);
 if(e.headline||e.gossip)D(s).lastScandal=s.week;
 if(eff.xpStat||n.cash||n.energy)addNotice(s,n);
 if(eff.then){
  const ctx={why:e.why||`of ${e.name.toLowerCase()}`,trigger:eff.trigger||'messy',place:c.place};
  if(e.id==='song-lawsuit'){const [who,theirs,year]=R.pick(s,SONG_CLAIMS);ctx.plaintiff=who;ctx.why=`your song “${c.song}” sounds a lot like “${theirs}”, which they first sang ${year}`;}
  consequence(s,eff.then,ctx);
 }
 return n;
}
/** Makes random event `id` happen now, whatever its odds and conditions (for tests and tools). */
export function fireEvent(s,id,extra={}){const e=DRAMA.events.find(x=>x.id===id);return e?happen(s,e,context(s,extra)):null;}
/** Rolls the events for one moment: 'loc' (a move), 'show' (showing up), 'arrive'; `extra` is what happened (id, place, pay). At most one a week. */
export function rollEvents(s,when,extra={}){
 const d=D(s);d.outWeek=s.week;
 if(when==='loc'&&extra.place==='club')d.clubWeek=s.week;
 if(d.eventWeek===s.week)return null;
 const c=context(s,extra);
 for(const e of DRAMA.events){
  if(!e.when.includes(when)||(e.on&&!e.on.includes(extra.id))||!eventIf(e.id,c))continue;
  const recent=e.scandalChance>0&&s.week-d.lastScandal<=1;
  if(R.rng(s)>=(recent?e.scandalChance:e.chance)*EVENT_RATE)continue;
  d.eventWeek=s.week;return happen(s,e,c);
 }
 return null;
}
function weekEvents(s){
 const c=context(s);
 for(const when of ['day','week'])for(const e of DRAMA.events){
  if(!e.when.includes(when)||!eventIf(e.id,c))continue;
  // 2.5 rolls the day's events every day; a Classic week rolls them once, a little likelier.
  if(R.rng(s)>=e.chance*EVENT_RATE*(when==='day'?2:1))continue;
  return happen(s,e,c);
 }
 return null;
}

// ---- hooks the rest of Classic calls ----
/** After a move: messy moves, parties and cheating can get you in trouble, and random events roll. */
export function afterMove(s,m,withName){
 const t=moveTrouble(s,m.id,withName);
 if(t&&R.rng(s)<t.chance)trigger(s,t.trigger,{...t.ctx,place:m.place,why:t.ctx.what?`of ${t.ctx.what}`:''});
 rollEvents(s,'loc',{id:m.id,place:m.place,pay:0});
}
export function afterShow(s,offer,pay){rollEvents(s,'show',{id:offer.id,place:offer.place,pay});}
/** Going somewhere: a ban or a cell keeps you out; a warrant gets you picked up; a fast car can get you pulled over; arrival events roll. */
export function arrive(s,pl){
 ensureDrama(s);const d=D(s);tidy(s);courtMail(s);
 if(d.warrant&&pl!=='home'&&!d.jail){consequence(s,'arrest',{why:d.warrant,trigger:'skipped'});return {arrested:true};}
 barredCheck(s,pl);
 if(pl!=='home'){
  const car=(s.player.properties||[]).filter(p=>p.type==='Cars').sort((a,b)=>b.price-a.price)[0];
  if(car&&car.price>=250000&&R.rng(s)<(car.price>=2000000?.25:.15)*.5)trigger(s,'reckless',{why:`of how you rode your ${car.name}`,what:car.name,place:pl});
  else rollEvents(s,'arrive',{place:pl});
 }
 return {arrested:false};
}
// ---- court mail: a letter the week your hearing is, and word the week after if you never went ----
const courtName=()=>place('court')?.name||'the Small Council Chamber';
const clerk=()=>'Maester Tybalt, clerk of the Small Council';
const attorney=()=>`${here(DRAMA.staff.lawyer.name)}, your advocate`;
const caseTitle=c=>`${c.kind==='civil'?c.plaintiff:'The Crown'} v. you`;
const weekOf=s=>new Date(s.date).toLocaleDateString('en-US',{month:'long',day:'numeric',timeZone:'UTC'});
/** The hearing-week letter, once per case. Runs at Next Week and when you go out, so a save already in its court
 * week still gets one. */
export function courtMail(s){
 const d=D(s);
 for(const c of d.cases){
  if(c.reminded||c.at!==s.week)continue;
  c.reminded=true;
  const court=courtName(),because=c.reason?` because ${c.reason}`:'',lawyer=here(DRAMA.staff.lawyer.name);
  if(c.kind==='civil'){
   const settle=money(round50(c.claim*SETTLE_SHARE));
   if(c.lawyer)mail(s,attorney(),'Your hearing before the Small Council is this week',`A quick word: ${caseTitle(c)} is heard this week, the week of ${weekOf(s)}, at ${court}. They are claiming ${money(c.claim)}${because}.\n\nI'll be there, and I like our chances better with me standing beside you. Come to ${court} and we'll face the Small Council together, or we can settle in the antechamber for ${settle}.\n\nPlease don't skip it. If you don't come, the Small Council rules for them and the full ${money(c.claim)} comes out of your purse.\n\n${lawyer}`);
   else mail(s,clerk(),'Your hearing before the Small Council is this week',`This letter is to remind you that the claim ${caseTitle(c)} is heard this week, the week of ${weekOf(s)}, at ${court}.\n\nClaim: ${money(c.claim)}${because}.\n\nCome in person to face the Small Council, or settle for ${settle} in the antechamber before your hearing. You can still hire an advocate there (${money(LAWYER[artistTier(s)])}).\n\nIf you do not come, the Small Council will rule against you and the full ${money(c.claim)} will be taken from your purse.`);
  } else {
   if(c.lawyer)mail(s,attorney(),'Your hearing before the Small Council is this week',`A quick word: ${caseTitle(c)} is heard this week, the week of ${weekOf(s)}, at ${court}. The charge is ${c.charge}${because}.\n\nI'll be there with you. Come to ${court} and face the Small Council. With me speaking for you, your chances of walking out innocent are a lot better.\n\nWhatever you do, don't skip it. If you're not there, the Hand puts out a warrant and the Gold Cloaks drag you in the next time you go out.\n\n${lawyer}`);
   else mail(s,clerk(),'Your hearing before the Small Council is this week',`This letter is to remind you that your hearing, ${caseTitle(c)}, is this week, the week of ${weekOf(s)}, at ${court}.\n\nCharge: ${c.charge}${because}.\n\nCome in person to face the Small Council. It may fine you, sentence you to penance work in Flea Bottom or send you to the cells. You can still hire an advocate in the antechamber (${money(LAWYER[artistTier(s)])}).\n\nIf you do not come, the Hand will put out a warrant for your arrest.`);
  }
 }
}
/** Word that you missed your hearing, with what it cost you (dramaWeek has already done it). */
function missedCourtMail(s,c){
 const court=courtName(),lawyer=here(DRAMA.staff.lawyer.name);
 if(c.kind==='civil'){
  if(c.lawyer)mail(s,attorney(),'You missed your hearing last week',`You missed your hearing last week. I stood in ${court} for ${caseTitle(c)}, but without you there the Small Council ruled for ${c.plaintiff}.\n\n${money(c.claim)} has been taken from your purse, and there is no one left to appeal to.\n\nNext time, send me a raven if you can't come.\n\n${lawyer}`);
  else mail(s,clerk(),'You missed your hearing last week',`You did not come to your hearing last week in ${caseTitle(c)} at ${court}.\n\nThe Small Council has ruled for ${c.plaintiff} in your absence, and the full claim of ${money(c.claim)} has been taken from your purse.\n\nThis claim is now closed.`);
 } else {
  if(c.lawyer)mail(s,attorney(),'You missed your hearing last week',`You missed your hearing last week. I waited at ${court}, but the Small Council wasn't going to hold ${caseTitle(c)} for you, and now there's a warrant out for your arrest over the charge of ${c.charge}.\n\nThe next time you leave your room, the Gold Cloaks will drag you in. Pay your bail at the barracks or serve your time, and it's behind you.\n\n${lawyer}`);
  else mail(s,clerk(),'You missed your hearing last week',`You did not come to your hearing last week in ${caseTitle(c)} (${c.charge}) at ${court}.\n\nThe Hand has put out a warrant for your arrest. The Gold Cloaks will take you the next time you leave your room. Once you are in a cell, you can pay your bail at the barracks or serve your time.`);
 }
}

/** Mark an opportunity you said yes to: not showing up for it now counts as a no-show. */
export function book(s,key){const o=s.star.offers.find(x=>x.key===key);if(o)o.booked=true;}

// ---- at the courthouse and the police station ----
export function caseInfo(s,c){const tier=artistTier(s);return {...c,live:s.week>=c.at,settle:c.kind==='civil'?round50(c.claim*SETTLE_SHARE):0,lawyerFee:LAWYER[tier]};}
export const cases=s=>D(s).cases.map(c=>caseInfo(s,c));
/** Your day in court: the verdict (Marcus Bell helps). */
export function hearing(s,key,at){
 I.active(s);ensureDrama(s);const d=D(s),c=d.cases.find(x=>x.key===key)||I.fail('That case is closed.');
 if(at!=='court')I.fail(`Your hearing is at ${place('court')?.name||'the Small Council Chamber'}.`);
 if(s.week<c.at)I.fail('The Small Council won\'t hear your case until next week.');
 I.spendEnergy(s,HEARING_ENERGY,'face the Small Council');
 d.cases=d.cases.filter(x=>x!==c);const odds=c.lawyer?.25:0,roll=R.rng(s),tier=artistTier(s);let verdict,amount=0,paid=false;
 if(c.kind==='civil'){
  paid=c.trigger==='debt'&&s.player.money>=0;
  verdict=paid||roll<.35+odds?'dismissed':'liable';
  if(verdict==='liable'){amount=c.claim;s.player.money-=amount;}
  if(verdict==='dismissed')count(s,'court:won');
 } else {
  const w=[['not-guilty',.3+odds],['fine',.3],['service',.25],['jail',Math.max(.03,.15-odds/2)]];
  let r=roll*w.reduce((t,x)=>t+x[1],0);verdict='jail';for(const [v,x] of w){r-=x;if(r<0){verdict=v;break;}}
  if(verdict==='fine'){amount=FINE[tier]*2;s.player.money-=amount;}
  if(verdict==='not-guilty')count(s,'court:won');
 }
 addNotice(s,{kind:'verdict',case:{...c},verdict,amount,paid});
 if(verdict==='service')consequence(s,'service',{why:`your ${c.charge} conviction`,trigger:'court'});
 if(verdict==='jail')jail(s,{why:`your ${c.charge} conviction`,trigger:'court'});
 return {kind:'court',verdict,amount,energy:HEARING_ENERGY};
}
export function settleCase(s,key,at){
 I.active(s);const d=D(s),c=d.cases.find(x=>x.key===key&&x.kind==='civil')||I.fail('There is no claim to settle.');
 if(at!=='court')I.fail(`Settle it at ${place('court')?.name||'the Small Council Chamber'}.`);
 const amount=round50(c.claim*SETTLE_SHARE);if(s.player.money<amount)I.fail(`You need ${money(amount)}.`);
 s.player.money-=amount;d.cases=d.cases.filter(x=>x!==c);
 addNotice(s,{kind:'settled',case:{...c},amount});
 return {amount};
}
export function hireLawyer(s,key,at){
 I.active(s);const c=D(s).cases.find(x=>x.key===key)||I.fail('That case is closed.');
 if(c.lawyer)I.fail(`You've already got ${DRAMA.staff.lawyer.name} speaking for you.`);
 if(at!=='court')I.fail(`Advocates wait at ${place('court')?.name||'the Small Council Chamber'}.`);
 const fee=LAWYER[artistTier(s)];if(s.player.money<fee)I.fail(`You need ${money(fee)}.`);
 s.player.money-=fee;c.lawyer=true;count(s,'lawyer');
 return {amount:fee};
}
export function postBail(s,at){
 I.active(s);const d=D(s);if(!d.jail)I.fail('You\'re not locked up.');
 if(at!=='police')I.fail(`Bail is paid at ${place('police')?.name||'the Gold Cloaks’ Barracks'}.`);
 const bail=d.jail.bail;if(s.player.money<bail)I.fail(`Bail is ${money(bail)}, and you don't have it. Serve your time instead.`);
 s.player.money-=bail;d.jail=null;return {amount:bail};
}
/** Serves the rest of your time: the week's energy goes on it, and you walk out. */
export function serveTime(s,at){
 I.active(s);const d=D(s);if(!d.jail)I.fail('You\'re not locked up.');
 if(at!=='police')I.fail('You\'re not in a cell.');
 const energy=s.energy.current;s.energy.current=0;d.jail=null;return {energy};
}
export function doService(s,at){
 I.active(s);const d=D(s),v=d.service||I.fail('You don\'t have any penance work to do.');
 if(at!=='police')I.fail(`Penance work starts at ${place('police')?.name||'the Gold Cloaks’ Barracks'}.`);
 if(d.jail)I.fail('You\'re in a cell.');
 I.spendEnergy(s,SERVICE_ENERGY,'do a shift');
 const hours=Math.min(SERVICE_SHIFT,v.hours-v.done);v.done+=hours;
 if(v.done>=v.hours){d.service=null;addNotice(s,{kind:'serviceDone',hours:v.hours});}
 return {hours,left:d.service?d.service.hours-d.service.done:0};
}
/** What's hanging over you, in words (the chip's explanation). */
export function troubleStatus(s){
 const d=D(s),lines=[],court=place('court')?.name||'the Small Council Chamber',police=place('police')?.name||'the Gold Cloaks’ Barracks';
 if(d.jail)lines.push(`You're in a cell at ${police}. Pay your bail there (${money(d.jail.bail)}) or serve your time.`);
 if(d.warrant)lines.push(`There's a warrant out for you (${d.warrant}). The Gold Cloaks will drag you in the next time you go out.`);
 for(const c of d.cases)lines.push(`${c.kind==='civil'?`${c.plaintiff} v. you (${money(c.claim)})`:`The Crown v. you (${c.charge})`}: heard ${c.at>s.week?'next week':'this week'} at ${court}.`);
 if(d.service)lines.push(`${d.service.hours-d.service.done} hours of penance work in Flea Bottom left, starting at ${police}, due ${d.service.by-s.week<=1?'this week':'by the end of next week'}.`);
 for(const [pl,until] of Object.entries(d.bans))if(until>s.week)lines.push(`Banned from ${place(pl)?.name||pl} this week.`);
 for(const b of d.blacklist)lines.push(`${b.name}'s household won't deal with you for ${b.until-s.week>1?'two weeks':'a week'}.`);
 for(const r of d.restraining)lines.push(`A writ from the Small Council keeps you away from ${r.name}.`);
 const chip=d.jail?'🔒 In a cell':d.warrant?'🚨 Wanted':d.cases.length?'⚖️ A hearing':d.service?'🧹 Penance work':'';
 return {chip,lines,feuds:d.feuds.map(f=>{const left=Math.max(1,FEUD_WEEKS-(s.week-(f.started??s.week)));return {...f,heat:heatAt(f,s.week),left,say:`${scoreText(f.score)} · ${left<=1?'last week':`${left} weeks left`}`};})};
}

// ---- contacts (relations.js): people you know who step in after something has gone wrong ----
const doneCount=(s,prefix)=>Object.entries(s.star.done).filter(([k])=>k.startsWith(prefix)).reduce((t,[,v])=>t+v,0);
const closeFriend=s=>Object.entries(circle(s)).find(([id,c])=>c.tie==='friends'&&(c.bond||0)>=FRIENDS_AT*2)?.[0]||null;
const inClique=s=>{const q=s.star.cliques;return Array.isArray(q)?q.length>0:!!q&&(Array.isArray(q.memberships)?q.memberships.length>0:Object.keys(q.members||q.joined||{}).length>0);};
export function hasContact(s,id){
 const c=D(s).counts;
 switch(id){
  case 'bestFriend':return !!closeFriend(s);
  case 'partner':return !!s.star.partner;
  case 'cliqueLeader':return inClique(s);
  case 'editor':return (s.star.done['loc:events.carpet-interview']||0)>=2;
  case 'fixer':return (c.lawyer||0)+(c['court:won']||0)>=2;
  case 'judge':return (s.star.done['loc:events.auction']||0)>=1||(s.star.cooldowns['do:celebrity.donation']??-1)>=0;
  case 'clubOwner':return doneCount(s,'loc:club.')>=5;
  case 'labelBoss':return (s.star.done['loc:label.boss']||0)>=1;
  case 'brandContact':return doneCount(s,'brand-endorsement:')+doneCount(s,'luxury-partnership:')>=1;
  case 'ally':return (c['social:makeup']||0)>=1;
 }
 return false;
}
const xpNotice=n=>['scandal','fameLoss','event'].includes(n.kind)&&(n.xp||[]).some(x=>x.amount>0);
const gossip=n=>(n.kind==='scandal'&&(n.xp||[]).some(x=>x.amount>0))||(n.kind==='event'&&!!n.headline);
export function fixes(id,n){
 switch(id){
  case 'bestFriend':case 'ally':return xpNotice(n);
  case 'partner':case 'editor':return gossip(n);
  case 'cliqueLeader':return n.kind==='ban'||n.kind==='blacklist';
  case 'fixer':return n.kind==='lawsuit'||n.kind==='charges';
  case 'judge':return n.kind==='charges'||n.kind==='fine';
  case 'clubOwner':return n.kind==='ban'||(n.kind==='fine'&&n.trigger==='partying');
  case 'labelBoss':return n.kind==='event'&&(n.event==='leaked-song'||n.event==='bad-contract');
  case 'brandContact':return n.kind==='event'&&['brand-pullout','old-tweets','worst-dressed','wardrobe'].includes(n.event);
 }
 return false;
}
const usedRecently=(s,id)=>(D(s).relations[id]??-99)>s.week-CONTACT_WEEKS;
export function contactCost(s,id,n){
 const tier=artistTier(s);
 switch(id){
  case 'cliqueLeader':return {cash:[500,5000,25000,100000,400000][tier]};
  case 'judge':return {cash:[1000,10000,100000,1000000,5000000][tier]};
  case 'fixer':return {cash:n.case?.kind==='civil'?round50(n.case.claim*.2):BAIL[tier]*2};
  case 'editor':return {energy:10};case 'clubOwner':return {energy:20};
  case 'bestFriend':return {bond:1};case 'partner':return {bond:2};
 }
 return {};
}
/** Who could soften a notice right now, with what each call costs. */
export function fixersFor(s,n){
 if(n.fixed)return [];
 return DRAMA.relations.filter(r=>fixes(r.id,n)&&hasContact(s,r.id)&&!usedRecently(s,r.id)).map(r=>({...r,name:here(r.name),how:here(r.how),line:here(r.line),cost:contactCost(s,r.id,n)}));
}
export function callContact(s,id,key){
 I.active(s);const d=D(s),r=DRAMA.relations.find(x=>x.id===id)||I.fail('You don\'t know anyone like that.');
 if(!hasContact(s,id))I.fail(`You don't have ${r.name.replace(/^Your /,'your ')} yet: ${r.how.replace(/^./,ch=>ch.toLowerCase())}.`);
 if(usedRecently(s,id))I.fail(`You sent for ${r.name.replace(/^Your /,'your ')} not long ago. Give it a few weeks.`);
 const n=d.notices.find(x=>x.key===key);
 if(!n||n.fixed||!fixes(id,n))I.fail('There\'s nothing they can do about that.');
 const cost=contactCost(s,id,n);
 if(cost.cash&&s.player.money<cost.cash)I.fail(`That takes ${money(cost.cash)}.`);
 if(cost.energy)I.spendEnergy(s,cost.energy,'send for them');
 s.player.money-=cost.cash||0;
 let backXp=0,backCash=0;
 for(const x of n.xp||[]){const b=Math.round(x.amount*r.share);if(b>0){s.star.xp[x.stat]=(s.star.xp[x.stat]||0)+b;backXp+=b;}}
 if(n.kind==='event'&&n.cash>0)backCash=Math.round(n.cash*r.share);
 if(n.kind==='fine')backCash=n.amount;
 s.player.money+=backCash;
 if(n.kind==='ban')delete d.bans[n.place];
 if(n.kind==='blacklist')d.blacklist=d.blacklist.filter(b=>b.id!==n.who?.id);
 if(n.kind==='lawsuit'||n.kind==='charges')d.cases=d.cases.filter(c=>c.key!==n.case?.key);
 n.fixed=id;d.relations[id]=s.week;
 if(cost.bond){const who=id==='bestFriend'?closeFriend(s):s.star.partner;if(who&&circle(s)[who])circle(s)[who].bond=Math.max(0,(circle(s)[who].bond||0)-cost.bond);}
 return {name:r.name,line:r.line,spent:cost.cash||0,backXp,backCash};
}

// ---- Next Week ----
/** Settles what's due before calls come in: missed bookings, court dates you skipped, community service not done in
 * time, debt left too long, your sentence, rivals hitting back and the events that come on their own. */
export function dramaWeek(s,result){
 ensureDrama(s);const d=D(s);tidy(s);
 const before=d.notices.length;
 // Opportunities you said yes to and never showed up for (a storyline's dates settle in classic-stories).
 const missed=s.star.offers.filter(o=>o.booked&&!o.story&&o.expires<=s.week).slice(-2);
 for(const o of missed){
  const who=o.who||o.caller,plan=(o.call==='hangout'||o.call==='date')&&who;
  trigger(s,plan?'stood-up':'missed',{why:plan?`you stood ${who.name} up`:`you never showed up to ${offerTitle(o)} at ${offerWhere(o)}`,who:who?{id:who.id,name:who.name}:null,plaintiff:who?.name,place:o.place});
 }
 // Court dates you didn't make: a lawsuit goes against you; a criminal case puts out a warrant.
 for(const c of d.cases.filter(c=>c.at<s.week)){
  d.cases=d.cases.filter(x=>x!==c);missedCourtMail(s,c);
  if(c.kind==='civil'){s.player.money-=c.claim;addNotice(s,{kind:'judgment',why:c.reason,case:{...c},amount:c.claim});}
  else{d.warrant=`skipping your hearing for ${c.charge}`;addNotice(s,{kind:'warrant',why:`you skipped your hearing for ${c.charge}`,case:{...c}});}
 }
 collectMarkers(s);
 courtMail(s);
 if(d.service&&d.service.by<=s.week){d.service=null;d.warrant='not doing your penance work';addNotice(s,{kind:'warrant',why:'you never finished your penance work'});}
 // Debt: two weeks in the red and your creditors sue.
 if(s.player.money>=0)d.debtWeeks=0;
 else if(++d.debtWeeks>=2&&!d.cases.some(c=>c.trigger==='debt')){d.debtWeeks=0;trigger(s,'debt',{why:`you owe ${money(-s.player.money)} and haven't paid it back`});}
 // Time served: a night in a cell ends with the week.
 if(d.jail&&d.jail.until<=s.week){d.jail=null;addNotice(s,{kind:'released'});}
 settleFeuds(s);
 // The week's random events find you only if you were out there last week; a quiet week at home stays quiet.
 if(!d.jail&&d.outWeek>=s.week-1)weekEvents(s);
 // Calls from anyone blacklisting you don't come through.
 s.star.pending=s.star.pending.filter(o=>!blacklisted(s,o));
 result.drama={notices:d.notices.length-before};
}
