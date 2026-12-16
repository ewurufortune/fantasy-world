// Classic mode: the Messages app. Texts from people in your life land here through the week, and some of them ask you
// for money (an Apple Cash style request you can pay or decline) or for a favour (two quick replies). Leave a request
// unanswered for IGNORE_WEEKS and it counts as a no: the sender reacts (angry, hurt, guilt-tripping) and the refusal's
// consequence happens. Everything here moves real game money and uses the game's own stats: Renown, Patronage and Star
// Quality XP (classic-drama help/hurt), how much your fans like you right now (Momentum, classic-market), posts and
// gossip on X (classic-social tweet), and your bond with celebrities you know (s.star.circle).
//
// The asks themselves are the handout scenes in classic-data/handouts.js: strangers write once and never again; people
// you know (friends, rivals and a few regular contacts) can ask again later. The "someone from your past wants hush
// money" storyline (classic-stories 'old') also arrives here instead of as a card.
import {isVice} from './classic-vice.js';
import {logPath} from './classic-path-log.js';
import {internals as I} from './classic.js';
import {ensureStar,level,isPartner} from './classic-star.js';
import {ensureDrama,help,hurt,pushLatest,makePeace,MADE_UP} from './classic-drama.js';
import {boostAudience,coolAudience,audience} from './classic-market.js';
import {tweet} from './classic-social.js';
import {isSigned} from './classic-label.js';
import {SCENES,POP_SCENES,STRANGER_FIRST,STRANGER_LAST,CONTACTS} from './classic-data/handouts.js';
import * as Stories from './classic-stories.js';
import {HOME_CAST,HOME_SCENES} from './classic-data/hometown.js';
import {HOME_FIRST,HOME_LAST,BLOCK_NICKS,ONLINE_HANDLES} from './classic-data/hometown-names.js';

// ---- pacing (in weeks) ----
/** An unanswered request counts as a no after this many weeks. */
export const IGNORE_WEEKS=3;
/** A nudge ("hello??") goes out this many weeks after an unanswered request. */
export const NUDGE_WEEKS=2;
/** Weeks between new asks, the chance one comes when something big happened, and how many can wait at once. */
export const ASK_GAP=2,ASK_CHANCE=.6,MAX_WAITING=2;
/** People you know can ask again this many weeks after their last ask. */
export const AGAIN_WEEKS=12;
const KEEP_THREADS=40,KEEP_MESSAGES=60;
/** People from your backstory text at most this often (weeks), with this chance on a week where nothing big happened. */
export const HOME_GAP=2,HOME_CHANCE=.7;
// How much they ask for grows with your cash, so it always stings: 1%, 5% or 15%, never under $1,000.
export const SIZES={small:.01,medium:.05,big:.15},MIN_ASK=1000;
export const FRIENDS_AT=3;
// Who posts the gossip.
const GOSSIP={author:'The Daily Prophet',handle:'@dailyprophet',fans:24000000,verified:true};

const M=n=>I.money(n);
const fail=m=>I.fail(m);
const nice=n=>{if(n<MIN_ASK)return MIN_ASK;const p=Math.pow(10,Math.max(0,Math.floor(Math.log10(n))-1));return Math.round(n/p)*p;};
export function askAmount(s,size){const k=SIZES[size];return k?nice(Math.max(MIN_ASK,Math.max(0,s.player.money)*k)):0;}

// ---- state ----
export function ensureMessages(s){
 const m=s.messages&&!Array.isArray(s.messages)?s.messages:(s.messages={});
 m.threads=m.threads||[];m.used=m.used||[];m.lastAsk=m.lastAsk??-99;m.later=m.later||[];m.nextId=m.nextId||1;
 m.contacts=m.contacts||{};m.recent=m.recent||{};m.seen=m.seen||null;m.banner=m.banner||null;
 const h=m.home&&typeof m.home==='object'?m.home:(m.home={});
 h.cast=h.cast||{};h.names=h.names||[];h.used=h.used||[];h.last=h.last??-99;h.started=!!h.started;
 return m;
}
const MS=s=>ensureMessages(s);
// Its own dice, seeded once from the game's, so texts never shift what the charts and the rest of the week do.
function rand(s){const m=MS(s);if(!Number.isFinite(m.rng))m.rng=((s.rng??1)^0x5bd1e995)>>>0;let t=(m.rng=(m.rng+0x6D2B79F5)>>>0);t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;}
const pick=(s,list)=>list[Math.floor(rand(s)*list.length)];

// ---- when a text arrives ----
// Texts that come with Next Week land on a day and time during the week just gone; replies to what you do land now.
const DAY=86400000;
// `follow` is the next text in a burst: a minute or two after the one before.
function stamp(s,th,during,follow=false){
 const end=new Date(s.date).getTime(),last=th.msgs.length?new Date(th.msgs[th.msgs.length-1].date).getTime():0;
 let t=during?end-DAY*(1+Math.floor(rand(s)*6))+(9+Math.floor(rand(s)*14))*3600000+Math.floor(rand(s)*60)*60000:end+6*3600000;
 if(follow||t<=last)t=last+(1+Math.floor(rand(s)*2))*60000;
 return new Date(t).toISOString();
}
function thread(s,key,who){
 const m=MS(s);let th=m.threads.find(t=>t.key===key);
 if(!th){th={id:`t${m.nextId++}`,key,name:who.name,tag:who.tag||'',kind:who.kind||'stranger',celebId:who.celebId||null,fans:who.fans||0,msgs:[],unread:0};m.threads.push(th);}
 else{th.name=who.name||th.name;th.tag=who.tag||th.tag;}
 return th;
}
function add(s,th,from,text,extra={},during=false,follow=false){
 const m=MS(s),msg={id:`m${m.nextId++}`,from,text,date:stamp(s,th,during,follow),week:s.week,...extra};
 th.msgs.push(msg);if(th.msgs.length>KEEP_MESSAGES)th.msgs.splice(0,th.msgs.length-KEEP_MESSAGES);
 if(from==='them'){th.unread=(th.unread||0)+1;if(during)(m.incoming||(m.incoming=[])).push({thread:th.id,name:th.name,text:text||(extra.request?requestLine(extra.request):'')});}
 return msg;
}
const requestLine=r=>r.cash?`Requested ${M(r.amount)}`:'';
function trim(s){
 const m=MS(s);if(m.threads.length<=KEEP_THREADS)return;
 const waiting=t=>t.msgs.some(x=>x.request?.status==='pending');
 const old=[...m.threads].filter(t=>!waiting(t)).sort((a,b)=>lastDate(a)-lastDate(b)).slice(0,m.threads.length-KEEP_THREADS).map(t=>t.id);
 m.threads=m.threads.filter(t=>!old.includes(t.id));
}
const lastDate=t=>t.msgs.length?new Date(t.msgs[t.msgs.length-1].date).getTime():0;

// ---- who you know ----
const circle=s=>ensureStar(s).star.circle;
const known=(s,id)=>!!id&&!String(id).startsWith(MADE_UP)&&circle(s)[id];
function circleFor(s,kind){
 const all=Object.entries(circle(s)).filter(([id,c])=>!String(id).startsWith(MADE_UP)&&!c.npc);
 if(kind==='friend')return all.filter(([id,c])=>c.tie==='friends'||isPartner(s,id));
 if(kind==='acquaint')return all.filter(([,c])=>c.tie==='acquainted');
 if(kind==='rival')return all.filter(([,c])=>c.tie==='feud');
 return [];
}
function contactFor(s,role){
 const m=MS(s),c=CONTACTS[role];if(!c)return null;
 if(!m.contacts[role])m.contacts[role]={name:`${pick(s,STRANGER_FIRST[c.body??Math.floor(rand(s)*2)])} ${pick(s,STRANGER_LAST)}`};
 return {name:m.contacts[role].name,tag:typeof c.tag==='function'?c.tag(s):c.tag,kind:'contact',fans:c.fans||5000};
}

// ---- consequences: each one does something real and says so in plain words ----
function context(s,th,scene,req,lines){
 const me=s.player.name,them=th.name;
 const xp=(stat,x)=>{
  const name={fame:'Renown',celebrity:'Patronage',starQuality:'Gracefulness'}[stat];
  if(x>0){const g=help(s,[{stat,amount:x}]);if(g[0])lines.push(`${name} +${g[0].amount} XP`);}
  else if(x<0){const h=hurt(s,[{stat,amount:-x}]);if(h.lost[0])lines.push(`${name} −${h.lost[0].amount} XP`);}
 };
 const c={
  me,first:String(them).split(' ')[0],name:them,amount:req?.amount||0,song:latestSong(s),label:s.recordLabel?.contract?.label||'your patron house',
  small:askAmount(s,'small'),fee:Stories.usualFee(s),roll:()=>rand(s),
  cost(n,why){n=Math.round(n);s.player.money-=n;lines.push(`−${M(n)}${why?` for ${why}`:''}`);},
  earn(n,why){n=Math.round(n);s.player.money+=n;lines.push(`+${M(n)}${why?` ${why}`:''}`);},
  fame:x=>xp('fame',x),celeb:x=>xp('celebrity',x),sq:x=>xp('starQuality',x),
  fans(x){const a=Math.max(1,audience(s));if(x>0){boostAudience(s,a*x,`${them} talked you up`);lines.push(x>=.1?'Your bannermen like you a lot more':'Your bannermen like you more');}
   else if(x<0){coolAudience(s,a*-x,`${them} talked you down`);lines.push(x<=-.08?'Your bannermen like you a lot less':'Your bannermen like you a little less');}},
  gossip(headline){if(s.social)tweet(s,GOSSIP.author,headline,GOSSIP);lines.push(`In the Daily Prophet: “${headline}”`);},
  post(text){if(s.social)tweet(s,them,text,{fans:th.fans||Math.round(2000+rand(s)*40000)});lines.push(`${them} sent ravens about you across the Realms`);},
  bond(n){
   const e=known(s,th.celebId);if(!e||e.tie==='feud')return;
   const before=e.tie;e.bond=Math.max(0,(e.bond||0)+n);
   if(e.bond>=FRIENDS_AT&&e.tie==='acquainted')e.tie='friends';
   if(e.bond<FRIENDS_AT&&e.tie==='friends'&&!isPartner(s,th.celebId))e.tie='acquainted';
   lines.push(`Bond with ${them} ${n>0?'+':'−'}${Math.abs(n)}`);
   if(before!=='friends'&&e.tie==='friends')lines.push(`You and ${them} are friends now`);
   if(before==='friends'&&e.tie!=='friends')lines.push(`You and ${them} aren't friends anymore`);
  },
  energy(n){const took=Math.min(s.energy.current,n);s.energy.current-=took;if(took)lines.push(`−${took} energy`);},
  hype(n){const p=pushLatest(s,n);if(p)lines.push(`“${p.name}” gets a push (+${n} hype)`);},
  peace(){if(makePeace(s,th.celebId))lines.push(`Your feud with ${them} is over`);},
  later(weeks,key){MS(s).later.push({week:s.week+weeks,thread:th.id,scene:scene.id,key,amount:req?.amount||0});},
  note(text){lines.push(text);},
  cast:role=>homeContact(s,role)?.name||'',
  parent:parentOf(s),
 };
 return c;
}
const latestSong=s=>[...(s.packages?.released||[])].filter(p=>p.type==='Studio Recording').sort((a,b)=>(b.releaseWeek??0)-(a.releaseWeek??0))[0]?.name||'your new ballad';
const sceneOf=id=>SCENES.find(x=>x.id===id)||HOME_SCENES.find(x=>x.id===id);

// ---- the people from your backstory (classic-data/hometown.js) ----
const originOf=s=>s.paths?.origin||null;
function parentOf(s){const p=s.paths?.parent;return p?{...p,word:/father/i.test(p.role||'')?'Dad':'Mom'}:null;}
// A name nobody else in this save's backstory cast has.
function freshName(s,list){
 const h=MS(s).home,free=list.filter(x=>!h.names.includes(x)),n=free.length?pick(s,free):pick(s,list);
 h.names.push(n);return n;
}
/** The contact for someone from your backstory, named the first time they're needed and the same name for good. */
export function homeContact(s,role){
 const h=MS(s).home,cast=(HOME_CAST[originOf(s)]||[]).find(x=>x.role===role);if(!cast)return null;
 if(!h.cast[role]){
  const body=cast.body??Math.floor(rand(s)*2),first=freshName(s,HOME_FIRST[body]),last=freshName(s,HOME_LAST);
  const nick=cast.nick==='block'?freshName(s,BLOCK_NICKS):null,handle=cast.nick==='online'?freshName(s,ONLINE_HANDLES):null;
  const n={first,last,nick,handle,body,parent:parentOf(s)};
  h.cast[role]={name:cast.name(n),tag:cast.tag(n)};
 }
 return {name:h.cast[role].name,tag:h.cast[role].tag,kind:'contact',fans:cast.fans||2500};
}
/** Sends backstory text `id` now (for tests, previews and the dev tools). Returns the last message sent, or null. */
export function sendHome(s,id,{during=false}={}){
 ensureMessages(s);const sc=HOME_SCENES.find(x=>x.id===id);
 if(!sc||sc.origin!==originOf(s))return null;
 const h=MS(s).home,who=homeContact(s,sc.role),key=`home:${sc.role}`;if(!who)return null;
 if(!h.used.includes(sc.id))h.used.push(sc.id);h.last=s.week;
 if(sc.ask)return ask(s,sc,who,key,during);
 const th=thread(s,key,who),c=context(s,th,sc,{amount:0},[]);
 let msg=null;sc.texts(c).forEach((t,i)=>{msg=add(s,th,'them',t,{},during,i>0);});
 return msg;
}
// Every couple of weeks someone from home writes: about whatever big thing just happened if they have something to say
// about it, otherwise just checking in. Their first text comes the first week of the career.
function homeWeek(s,triggers){
 const o=originOf(s);if(!o||!HOME_CAST[o])return;
 const h=MS(s).home,mine=HOME_SCENES.filter(x=>x.origin===o);
 if(!h.started){h.started=true;const first=mine.find(x=>x.on.includes('start'));if(first){sendHome(s,first.id,{during:true});return;}}
 if(s.week-h.last<HOME_GAP)return;
 if(!triggers.size&&rand(s)>=HOME_CHANCE)return;
 const can=x=>!x.on.includes('start')&&!h.used.includes(x.id)&&(!x.ask||(!waitingFrom(s,`home:${x.role}`)&&waiting(s)<MAX_WAITING&&(!x.size||s.player.money>=MIN_ASK*3)));
 const open=mine.filter(can),hit=open.filter(x=>x.on.some(t=>triggers.has(t))),quiet=open.filter(x=>x.on.includes('quiet'));
 const sc=hit.length?pick(s,hit):quiet.length?pick(s,quiet):null;
 if(sc){sendHome(s,sc.id,{during:true});return;}
 // Everyone has said everything once: their check-ins can come round again, the asks stay one-offs.
 const plain=mine.filter(x=>!x.ask&&!x.on.includes('start')).map(x=>x.id);
 h.used=h.used.filter(id=>!plain.includes(id));
}

// ---- big moments that set people off ----
function moments(s,result){
 const m=MS(s),out=new Set();
 const props=(s.player.properties||[]).map(p=>({id:p.id,type:p.type}));
 const fameLevel=level(s,'fame');
 const now={awards:(s.player.awards||[]).length,props:props.map(p=>p.id),charted:[],number1:[],fame:fameLevel};
 const chart=(s.music?.chart||[]).filter(r=>r.owned);
 now.charted=[...new Set([...(m.seen?.charted||[]),...chart.map(r=>r.id)])].slice(-200);
 now.number1=[...new Set([...(m.seen?.number1||[]),...chart.filter(r=>r.rank===1).map(r=>r.id)])].slice(-200);
 const seen=m.seen;m.seen=now;
 if(!seen)return out;// the first week only learns what you already had
 if(chart.some(r=>!seen.charted.includes(r.id)))out.add('charts');
 if(chart.some(r=>r.rank===1&&!seen.number1.includes(r.id)))out.add('number1');
 if(now.awards>seen.awards)out.add('award');
 if((s.sales?.certifications||[]).some(c=>c.week===s.week))out.add('plaque');
 for(const p of props.filter(p=>!seen.props.includes(p.id))){
  if(p.type==='Cars')out.add('car');else if(p.type==='Real Estate')out.add('home');else if(p.type==='Aircrafts')out.add('jet');else if(p.type==='Ships')out.add('yacht');
 }
 if(fameLevel>seen.fame)out.add('levelup');
 const shows=result?.shows||[];
 if(shows.some(x=>x.capacity&&x.crowd>=x.capacity*.95))out.add('soldout');
 const showPay=shows.reduce((t,x)=>t+(x.revenue||0),0),pay=(result?.income||0);
 if(pay>=Math.max(25000,(result?.startMoney||0)*.2)||showPay>=50000)out.add('payday');
 if(out.has('plaque'))out.add('payday');
 return out;
}

// ---- who can ask ----
function candidates(s,triggers){
 const m=MS(s),out=[];
 const vice=isVice(s.star?.city||'vicecity');
 for(const sc of SCENES){
  if(vice&&POP_SCENES.has(sc.id))continue;
  if(!sc.on.some(t=>t==='any'?triggers.size>0:triggers.has(t)))continue;
  if(sc.size&&s.player.money<MIN_ASK*3)continue;
  if(sc.need&&!sc.need(s,{isSigned}))continue;
  if(sc.kind==='stranger'){if(m.used.includes(sc.id))continue;out.push({sc});continue;}
  if(m.recent[sc.id]!=null&&s.week-m.recent[sc.id]<AGAIN_WEEKS)continue;
  if(sc.kind.startsWith('contact:')){
   const role=sc.kind.slice(8),who=contactFor(s,role);if(!who)continue;
   if(waitingFrom(s,`contact:${role}`))continue;
   out.push({sc,who,key:`contact:${role}`});continue;
  }
  const people=circleFor(s,sc.kind).filter(([id])=>!waitingFrom(s,`c:${id}`));
  if(!people.length)continue;
  const [id,c]=pick(s,people);
  out.push({sc,who:{name:c.name,tag:{friend:'Friend',acquaint:'Someone you met',rival:'Rival'}[sc.kind]||'',kind:'npc',celebId:id,fans:500000},key:`c:${id}`});
 }
 return out;
}
const waitingFrom=(s,key)=>MS(s).threads.some(t=>t.key===key&&t.msgs.some(x=>x.request?.status==='pending'));
const waiting=s=>MS(s).threads.reduce((n,t)=>n+t.msgs.filter(x=>x.request?.status==='pending').length,0);

/** Sends handout scene `id` now (for tests and the dev tools). Returns the request message, or null when it can't. */
export function sendHandout(s,id,{during=false}={}){
 ensureMessages(s);const sc=sceneOf(id);if(!sc)return null;
 let who,key;
 if(sc.kind==='stranger'){who=null;}
 else if(sc.kind.startsWith('contact:')){const role=sc.kind.slice(8);who=contactFor(s,role);key=`contact:${role}`;}
 else{const people=circleFor(s,sc.kind);if(!people.length)return null;const [cid,c]=pick(s,people);who={name:c.name,tag:{friend:'Friend',acquaint:'Someone you met',rival:'Rival'}[sc.kind]||'',kind:'npc',celebId:cid,fans:500000};key=`c:${cid}`;}
 return ask(s,sc,who,key,during);
}
function ask(s,sc,who,key,during){
 const m=MS(s);
 if(sc.kind==='stranger'){
  const body=sc.body??Math.floor(rand(s)*2),first=pick(s,STRANGER_FIRST[body]),last=pick(s,STRANGER_LAST);
  who={...sc.who({first,last,full:`${first} ${last}`,pick:list=>pick(s,list)}),kind:'stranger',fans:Math.round(800+rand(s)*30000)};
  key=`s:${sc.id}:${m.nextId}`;m.used.push(sc.id);
 }
 const th=thread(s,key,who),amount=sc.size?askAmount(s,sc.size):0,c=context(s,th,sc,{amount},[]);
 const texts=sc.ask(c);
 texts.slice(0,-1).forEach((t,i)=>add(s,th,'them',t,{},during,i>0));
 const request={scene:sc.id,cash:!!sc.size,amount,status:'pending',due:s.week+IGNORE_WEEKS,nudged:false,
  note:sc.note?sc.note(c):'',yes:sc.size?null:sc.yes.label,no:sc.no.label||sc.no.say};
 const msg=add(s,th,'them',texts[texts.length-1],{request},during,texts.length>1);
 m.lastAsk=s.week;m.recent[sc.id]=s.week;
 return msg;
}

// ---- answering ----
function find(s,threadId,msgId){
 const th=MS(s).threads.find(t=>t.id===threadId)||fail('Those letters are gone.');
 const msg=th.msgs.find(x=>x.id===msgId)||fail('That letter is gone.');
 if(!msg.request)fail('There is nothing to answer.');
 if(msg.request.status!=='pending')fail('You already answered that.');
 return {th,msg,req:msg.request};
}
/** Pays a money request (or says yes to a favour). Returns {lines}: what it did, in plain words. */
export function payRequest(s,threadId,msgId){
 I.active(s);const {th,msg,req}=find(s,threadId,msgId);
 if(req.story)return answerStory(s,th,msg,req,'pay');
 const sc=sceneOf(req.scene)||fail('Unknown request.');
 if(req.cash&&s.player.money<req.amount)fail(`You don't have ${M(req.amount)} to send.`);
 const lines=[],c=context(s,th,sc,req,lines);
 if(req.cash){s.player.money-=req.amount;lines.unshift(`−${M(req.amount)} sent to ${th.name}`);add(s,th,'me','',{payment:{amount:req.amount}});}
 else add(s,th,'me',sc.yes.say||sc.yes.label);
 req.status='paid';logPath(s,`handout:${req.scene}`,{});
 for(const t of sc.yes.reply?.(c)||[])add(s,th,'them',t);
 sc.yes.fx?.(c);
 if(!sc.yes.fx&&lines.length<=(req.cash?1:0))lines.push('Nothing else happens.');
 th.unread=0;add(s,th,'system','',{result:lines});
 return {lines};
}
/** Declines a request with the scene's own line. Returns {lines}. */
export function declineRequest(s,threadId,msgId){
 I.active(s);const {th,msg,req}=find(s,threadId,msgId);
 if(req.story)return answerStory(s,th,msg,req,'deny');
 const sc=sceneOf(req.scene)||fail('Unknown request.');
 const lines=[],c=context(s,th,sc,req,lines);
 add(s,th,'me',sc.no.say);req.status='declined';
 for(const t of sc.no.reply?.(c)||[])add(s,th,'them',t);
 sc.no.fx?.(c);
 if(!lines.length)lines.push('Nothing else happens.');
 th.unread=0;add(s,th,'system','',{result:lines});
 return {lines};
}
// No answer in time: it counts as a no. They react, and the refusal's consequence happens (or the scene's own).
function expire(s,th,msg){
 const req=msg.request;req.status='ignored';
 if(req.story){add(s,th,'them',req.ignored||'Fine. Everybody is about to hear my side.',{},true);add(s,th,'system','',{result:[`You never answered ${th.name}'s letter, so it counts as a no.`,`${th.name} is telling every tavern their side. It's a feud now: find them by the 🔥 on the map and beat them.`]},true);return;}
 const sc=sceneOf(req.scene);if(!sc)return;
 const lines=[],c=context(s,th,sc,req,lines),ig=sc.ignored||{};
 for(const t of (ig.reply||sc.no.reply)?.(c)||[])add(s,th,'them',t,{},true);
 const fx=ig.fx===undefined?sc.no.fx:ig.fx;fx?.(c);
 lines.unshift(`You never answered ${th.name}'s letter, so it counts as a no.`);
 if(lines.length===1)lines.push('Nothing else happens.');
 add(s,th,'system','',{result:lines},true,true);
}

// ---- the "old friend wants hush money" storyline ----
/** Called by classic-stories instead of putting the 'old-ask' card on screen. */
export function storyAsk(s,st){
 ensureMessages(s);
 const npc=st.npc,th=thread(s,`story:${st.key}`,{name:npc.name,tag:npc.tag,kind:'stranger',fans:20000});
 add(s,th,'them',`Remember me? It's ${npc.name.split(' ')[0]}, from back in ${st.town}.`,{},true);
 add(s,th,'them',`${(st.vice?Stories.VICE_CLAIMS:Stories.CLAIMS)[st.claim]}. I think you owe me, and I want it paid back. If you don't, I'm telling everyone.`,{request:{story:st.key,cash:true,amount:st.demand,status:'pending',due:st.until,nudged:false,note:'What they say you owe them',no:'Never heard of you.',ignored:"Nothing? Fine. Everybody's about to hear my side."}},true,true);
 MS(s).lastAsk=s.week;
}
function answerStory(s,th,msg,req,choice){
 const lines=[];
 if(choice==='pay'){
  if(s.player.money<req.amount)fail(`You don't have ${M(req.amount)} to send.`);
  Stories.answer(s,req.story,'pay');req.status='paid';
  add(s,th,'me','',{payment:{amount:req.amount}});add(s,th,'them',"Smart. I'll keep my mouth shut. For now.");
  lines.push(`−${M(req.amount)} sent to ${th.name}`,'They have gone quiet.');
 }else{
  Stories.answer(s,req.story,'deny');req.status='declined';
  add(s,th,'me',req.no);add(s,th,'them','You are going to regret saying that.');
  lines.push(`${th.name} is telling every tavern their side. It's a feud now: find them by the 🔥 on the map and beat them.`);
 }
 th.unread=0;add(s,th,'system','',{result:lines});
 return {lines};
}

// ---- each week ----
/** Runs after the rest of Next Week: follow-ups come due, nudges go out, ignored requests count as a no, and someone
 *  may ask for a piece of whatever big thing just happened. Puts this week's new texts on result.messages. */
export function messagesWeek(s,result){
 const m=ensureMessages(s);ensureDrama(s);m.incoming=[];
 // Follow-ups that were waiting (a restaurant closing, a scam coming out).
 for(const f of m.later.filter(x=>x.week<=s.week)){
  const th=m.threads.find(t=>t.id===f.thread),sc=sceneOf(f.scene),fn=sc?.later?.[f.key];
  if(!th||!fn)continue;
  const lines=[],c=context(s,th,sc,{amount:f.amount},lines),out=fn(c)||{};
  for(const t of out.texts||[])add(s,th,'them',t,{},true);
  if(lines.length)add(s,th,'system','',{result:lines},true,true);
 }
 m.later=m.later.filter(x=>x.week>s.week);
 for(const th of m.threads)for(const msg of th.msgs){
  const req=msg.request;if(!req||req.status!=='pending')continue;
  // A storyline answered or settled some other way is over here too.
  if(req.story&&!Stories.activeStories(s).some(x=>x.key===req.story&&x.stage==='asked')){expire(s,th,msg);continue;}
  if(s.week>=req.due){if(!req.story)expire(s,th,msg);continue;}
  if(!req.nudged&&s.week-msg.week>=NUDGE_WEEKS){req.nudged=true;add(s,th,'them',sceneOf(req.scene)?.nudge||'Did my letter reach you? I know it did.',{},true);}
 }
 const triggers=moments(s,result);
 homeWeek(s,triggers);
 if(s.week-m.lastAsk>=ASK_GAP&&waiting(s)<MAX_WAITING&&triggers.size&&rand(s)<ASK_CHANCE){
  const list=candidates(s,triggers);
  if(list.length){const {sc,who,key}=pick(s,list);ask(s,sc,who,key,true);}
 }
 trim(s);
 const fresh=m.incoming.slice();delete m.incoming;
 if(fresh.length)m.banner={week:s.week,...fresh[fresh.length-1],count:fresh.length};
 if(result)result.messages=fresh;
 return fresh;
}

// ---- for the screens ----
export function threads(s){return [...MS(s).threads].sort((a,b)=>lastDate(b)-lastDate(a));}
export const unread=s=>MS(s).threads.reduce((n,t)=>n+(t.unread||0),0);
export function readThread(s,id){const th=MS(s).threads.find(t=>t.id===id);if(th)th.unread=0;}
export function deleteThread(s,id){
 const m=MS(s),th=m.threads.find(t=>t.id===id);if(!th)return;
 if(th.msgs.some(x=>x.request?.status==='pending'))fail('Answer their letter before you burn these.');
 m.threads=m.threads.filter(t=>t.id!==id);
}
/** Weeks left before a pending request counts as a no. */
export const weeksLeft=(s,req)=>Math.max(0,(req?.due??s.week)-s.week);
/** The banner for texts that came in with the latest week, once. */
export function takeBanner(s){const m=MS(s),b=m.banner;m.banner=null;return b&&b.week===s.week?b:null;}
