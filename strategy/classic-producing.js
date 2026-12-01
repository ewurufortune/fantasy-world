// Classic mode: producing and writing for other artists (Career Paths feature `producing`, docs/career-paths.md).
// Roster artists ask for a beat or a song. You take the session at the studio, they pay a fee when you deliver and
// put the song out under their own name a week or three later. You keep a small share of what it earns ("points"),
// and when it charts the credit counts for your Career Path goals. Songs are AI releases (s.npcPackages), so the
// charts, Spotify and Billboard treat them like any other artist's single.
// Everything here rolls on its own side stream, so taking sessions never changes the rest of a seeded game.
import {internals as I} from './classic.js';
import {mail} from './classic-career.js';
import {level,artistTier,TIERS} from './classic-star.js';
import {publishScores} from './classic-metacritic.js';
import {PAYOUT} from './classic-sales.js';
import {generateSongName,setNameRandom} from './classic-data/names.js';
import {logPath,pathItems,featureOn} from './classic-path-log.js';

featureOn('producing');

// ---------- what a session pays ----------
/** The fee an artist pays on delivery, by their grade. Writing pays a smaller fee and a bigger share. */
export const FEES={D:2500,C:9000,B:35000,A:110000,S:300000};
export const WRITE_FEE=.6;
/** Your share of what the song earns, in percent: a producer's points on a beat, a writer's share of a song. */
export const POINTS={beat:3,write:8};
export const BRIEF_WEEKS=2,BRIEFS_MAX=3;
/** The chance a new artist calls at Next Week. Work is not guaranteed: most weeks nobody new asks. */
export const BRIEF_ODDS=.35;
/** Paid sessions you can take in one week. */
export const SESSIONS_PER_WEEK=1;
export const KINDS={
 beat:{name:'Make a beat',credit:'Producer',done:'Send the beat'},
 write:{name:'Write a song',credit:'Songwriter',done:'Send the song'},
};

/** How long you give it. More time costs more energy, makes a better record and earns more of the fee. */
export const EFFORTS={
 night:{name:'One late night',energy:10,craft:0,pay:.5,about:'Work on it at home in one sitting and send it over by morning.'},
 day:{name:'A full day in the studio',energy:25,craft:7,pay:1,about:'Book a room, work through it with them in person and get it mixed properly.'},
 week:{name:'Lock in for the week',energy:45,craft:13,pay:1.2,about:'Cancel everything else and stay in the studio until every part is right.'},
};
/** The idea behind it. `spread` is how far the result can land either side; `hype` is how much talk it starts. */
export const APPROACHES={
 beat:{
  pocket:{name:'Stay in their pocket',craft:5,spread:4,hype:0,about:'Build it around the sound {their} fans already love. It’s the safest way to a song {they} will actually put out.'},
  stretch:{name:'Take {them} somewhere new',craft:3,spread:16,hype:40,about:'Bring a sound nobody has heard {them} on before. It could be the best thing on {their} record, or it could miss completely.'},
  trend:{name:'Chase this month’s sound',craft:-3,spread:6,hype:160,about:'Borrow the sound that’s all over TikTok right now. It catches on fast, but it gets old just as fast.'},
 },
 write:{
  life:{name:'Write from {their} life',craft:6,spread:5,hype:0,about:'Sit down with {them}, find something that really happened and turn it into the song.'},
  hook:{name:'Start with the hook',craft:2,spread:6,hype:120,about:'Write a chorus people can sing back after one listen, then build the verses around it.'},
  bold:{name:'Write what nobody expects',craft:3,spread:16,hype:40,about:'Give {them} a song that breaks {their} image. It could change how people see {them}, or fall flat.'},
 },
};

/** What you're known as behind the board. Each rank opens bigger artists. */
export const STANDINGS=[
 {name:'Unknown producer',about:'Nobody has heard your work yet, so only D-list artists will take a chance on you.',next:'Deliver your first session and C-list artists start calling.'},
 {name:'Working producer',about:'You have credits now, so C-list artists have started calling.',next:'Get three of your songs onto the Hot 100 and B-list artists start calling.'},
 {name:'Charting producer',about:'Three songs you worked on made the Hot 100, so B-list artists want a session.',next:'Land a top-10 credit, or four top-40 credits, and A-list artists start calling.'},
 {name:'In demand',about:'You have a top-10 credit or four top-40 credits, so A-list artists are calling.',next:'Land a number one, or three top-10 credits, and S-list artists start calling.'},
 {name:'Hitmaker',about:'You have a number one or three top-10 credits. Anyone in the business will work with you.'},
];
const RANK_GRADES=[['D'],['D','C'],['C','B'],['B','A'],['A','S']];

// ---------- what they ask for ----------
// {name} is the artist; {they}/{them}/{their} follow their pronoun. Each line is what the artist actually wants.
const ASKS={
 beat:{
  Rap:['{name} wants a beat with a dark piano loop to open {their} next mixtape.',
   '{name} needs something bouncy for the club, with an 808 that rattles car speakers.',
   '{name} is looking for a slow, moody beat to rap about where {they} grew up.',
   '{name} wants a hard drill beat for a song {they} plan to drop with no warning.'],
  'R&B':['{name} wants a late-night slow jam with live bass and room to stack harmonies.',
   '{name} is after a 90s-style groove for a single about getting back with an ex.',
   '{name} wants something warm and stripped back, just keys, drums and {their} voice.'],
  Pop:['{name} wants a bright synth track that sounds like the first week of summer.',
   '{name} needs a big drop for the chorus of {their} comeback single.',
   '{name} wants a dance track that still works when {they} sing it on a piano.'],
  Country:['{name} wants pedal steel and a modern drum loop that still sounds right on country radio.',
   '{name} needs a stomp-and-clap beat for a song about a small-town Friday night.'],
  Latin:['{name} wants a reggaeton beat with a dembow rhythm for a dance-floor single.',
   '{name} is looking for a slow Latin trap beat for a song about a breakup.'],
  Afrobeats:['{name} wants a log drum groove with shakers, the sound every club in Lagos is playing.',
   '{name} needs a mid-tempo Afrobeats track with a guitar line that loops forever.'],
  'K-Pop':['{name} needs a track with three beat switches for a big comeback performance.',
   '{name} wants a sleek, minimal beat with a chorus built for the dance break.'],
  Rock:['{name} wants the band recorded live in one room, loud enough that the drums bleed into every microphone.',
   '{name} needs a riff for the opening song of the next album, the kind a stadium claps along to.'],
  Alternative:['{name} wants a track built from a drum machine and a broken tape loop that still feels warm.',
   '{name} needs a slow, hazy guitar track for a song {they} wrote at four in the morning.'],
 },
 write:{
  Rap:['{name} has the beat but no hook. {They} need{s} a chorus crowds can shout back at shows.',
   '{name} wants verses about {their} first year of real money, written in {their} voice.',
   '{name} wants a diss track that hits hard without starting a war {they} can’t finish.'],
  'R&B':['{name} wants a love song that sounds like a voice note to someone {they} miss.',
   '{name} needs a song about being the one who left, and not feeling sorry about it.'],
  Pop:['{name} needs a breakup song for {their} next single: sad enough to cry to, but still something to dance to.',
   '{name} wants a confident song about walking into a party alone and owning the room.',
   '{name} wants a song about {their} hometown that doesn’t sound like a postcard.'],
  Country:['{name} wants a story song about leaving home, the kind with a twist in the last verse.',
   '{name} needs a drinking song for the summer tour that isn’t about trucks.'],
  Latin:['{name} wants Spanish verses and an English hook so the song can cross over.',
   '{name} needs a romantic song for a duet that {they} can sing at weddings.'],
  Afrobeats:['{name} wants a love song that mixes English and Pidgin and still makes sense to everyone.',
   '{name} needs a hook for a party song that works in any language.'],
  'K-Pop':['{name} needs English lines for the chorus of a comeback single, simple enough to chant.',
   '{name} wants a ballad for the end of {their} concert, the song fans hold up their lights for.'],
  Rock:['{name} wants a chorus a festival crowd can scream back without knowing the verses.',
   '{name} needs lyrics about the band nearly breaking up, honest enough that the others will be uncomfortable.'],
  Alternative:['{name} wants a song about a friendship that ended without a fight, just silence.',
   '{name} needs lyrics that sound like a diary page, for a song {they} want to whisper more than sing.'],
 },
};

// ---------- state and dice ----------
export function ensureProducing(s){
 const p=s.producing||(s.producing={});
 p.briefs=p.briefs||[];p.credits=p.credits||[];p.nextId=p.nextId||1;p.tag=p.tag??'';p.earned=p.earned||0;
 return p;
}
function side(s){const p=ensureProducing(s);if(!Number.isFinite(p.rng))p.rng=((s.rng??1)^0x5eed1e55)>>>0;return p;}
const roll=s=>I.rng(side(s));
/** Runs `fn` with the game's random numbers drawn from the side stream. */
function onSide(s,fn){const p=side(s),main=s.rng;s.rng=p.rng;try{return fn();}finally{p.rng=s.rng;s.rng=main;}}
const pickOn=(s,list)=>list[Math.floor(roll(s)*list.length)];
export const songName=s=>onSide(s,()=>{setNameRandom(()=>I.rng(s));try{return generateSongName();}finally{setNameRandom(null);}});

// ---------- words ----------
const PRONOUNS={she:{they:'she',them:'her',their:'her',They:'She',s:'s'},he:{they:'he',them:'him',their:'his',They:'He',s:'s'},they:{they:'they',them:'them',their:'their',They:'They',s:''}};
/** Fills {name}, {they}, {them}, {their}, {They} and {s} (needs → need/needs) for an artist. */
export function say(text,npc){
 const p=PRONOUNS[npc?.pronoun]||PRONOUNS.they;
 return String(text).replace(/\{(name|they|them|their|They|s)\}/g,(m,k)=>k==='name'?npc?.name||'They':p[k]);
}
const genreKey=g=>ASKS.beat[g]?g:'Pop';
export const verbFor=genre=>genre==='Rap'?'rap':'sing';

// ---------- standing ----------
export function standing(s){
 const pr=ensureProducing(s),charted=pr.credits.filter(c=>c.peak);
 const best=charted.length?Math.min(...charted.map(c=>c.peak)):null;
 const top10=charted.filter(c=>c.peak<=10).length,top40=charted.filter(c=>c.peak<=40).length;
 const rank=best===1||top10>=3?4:top10>=1||top40>=4?3:charted.length>=3?2:pr.credits.length?1:0;
 return {rank,...STANDINGS[rank],credits:pr.credits.length,charted:charted.length,best,earned:pr.earned};
}
/** The grades of artist who'd ask you: from your credits, or one grade under your own fame, whichever is higher.
 * Nobody more than one grade above your own fame will call, however many hits you have produced. */
export function gradesFor(s){
 const out=new Set(RANK_GRADES[standing(s).rank]),t=s.star?.xp?artistTier(s):0,top=Math.min(4,t+1);
 if(t>=1)out.add(TIERS[Math.min(4,t-1)]);
 const open=[...out].filter(g=>TIERS.indexOf(g)<=top);
 return open.length?open:[TIERS[top]];
}
/** What a session pays: the artist's fee, scaled by how long you give it. */
export const sessionFee=(b,effort)=>Math.round((b?.fee||0)*(effort?.pay??1)/100)*100;
/** Paid sessions left this week. */
export const sessionsLeft=s=>{const pr=ensureProducing(s);return Math.max(0,SESSIONS_PER_WEEK-(pr.sessionWeek===s.week?pr.sessionsThisWeek||0:0));};
/** How good your work is right now: Star quality, plus what you've learned from every session so far (up to 8). */
export function skillOf(s){
 const sq=s.star?.xp?level(s,'starQuality'):1;
 return Math.round((sq-1)*1.5+Math.min(8,ensureProducing(s).credits.length));
}
const baseCraft=npc=>50+25*Math.min(1,(npc?.fans||0)/1e8);

// ---------- briefs ----------
function makeBrief(s){
 const pr=ensureProducing(s),grades=gradesFor(s);
 const busy=new Set([...pr.briefs.map(b=>b.npcId),...pr.credits.filter(c=>c.pkg).map(c=>c.npcId)]);
 const pool=s.npcs.filter(n=>n.role==='Artiste'&&grades.includes(n.grade)&&!busy.has(n.id));
 if(!pool.length)return null;
 const npc=pickOn(s,pool),g=genreKey(npc.genre);
 const beatOdds=g==='Rap'?.7:g==='Pop'||g==='Country'||g==='Alternative'?.4:.5,kind=roll(s)<beatOdds?'beat':'write';
 const fee=Math.round((FEES[npc.grade]||FEES.D)*(kind==='write'?WRITE_FEE:1)*(.9+roll(s)*.2)/100)*100;
 const b={id:pr.nextId++,npcId:npc.id,artist:npc.name,celebId:npc.celebId||null,grade:npc.grade,genre:npc.genre,kind,
  line:say(pickOn(s,ASKS[kind][g]),npc),fee,points:POINTS[kind],posted:s.week,expires:s.week+BRIEF_WEEKS};
 pr.briefs.push(b);
 return b;
}
/** Tops up the artists asking for a session. Called at Next Week, and once when the screen first opens. */
export function refreshBriefs(s,{sure=false}={}){
 const pr=ensureProducing(s);
 pr.briefs=pr.briefs.filter(b=>b.expires>s.week&&s.npcs.some(n=>n.id===b.npcId));
 let added=0;
 if(sure){if(makeBrief(s))added++;}
 else if(pr.briefs.length<BRIEFS_MAX&&roll(s)<BRIEF_ODDS){if(makeBrief(s))added++;}
 pr.lastRefresh=s.week;
 return added;
}
export const needsBriefs=s=>ensureProducing(s).lastRefresh==null;

// ---------- a session ----------
function plan(s,briefId,effortId,approachId){
 const pr=ensureProducing(s),b=pr.briefs.find(x=>x.id===briefId);
 if(!b)return {error:'That artist has moved on. Pick someone else who’s asking.'};
 const npc=s.npcs.find(n=>n.id===b.npcId);
 if(!npc)return {error:`${b.artist} has left the industry.`};
 const effort=EFFORTS[effortId],approach=APPROACHES[b.kind][approachId];
 if(!effort)return {error:'Choose how long you’ll spend on it.',b,npc};
 if(!approach)return {error:'Choose the idea behind it.',b,npc};
 const skill=skillOf(s),mid=baseCraft(npc)+skill+effort.craft+approach.craft;
 const error=!sessionsLeft(s)?'You already took a session this week. Take the next one after Next Week.':s.energy.current<effort.energy?`You need ${effort.energy} energy for this. You have ${s.energy.current}.`:null;
 return {error,b,npc,effort,approach,skill,mid,low:mid-approach.spread,high:mid+approach.spread};
}
/** What the session is likely to give: how good the record should be, and what it pays. */
export function sessionForecast(s,briefId,effortId,approachId){
 const p=plan(s,briefId,effortId,approachId);
 return {error:p.error||null,fee:p.b?sessionFee(p.b,p.effort):0,points:p.b?.points||0,energy:p.effort?.energy||0,skill:p.skill||skillOf(s),
  odds:p.mid==null?null:chartOdds(p.npc,p.mid)};
}
/** Plain words for how likely the song is to chart, from the artist's size and the record you'll make. */
/** How likely a record is to chart. `label`: a single you fund for your own artist, which has no fee, only streams. */
export function chartOdds(npc,craft,{label=false}={}){
 const fans=npc?.fans||0,need=fans>=6e6?55:fans>=1.5e6?70:80;
 const d=craft-need;
 return d>=8?'Very likely to make the Hot 100':d>=0?'A real shot at the Hot 100':d>=-8?'Could sneak onto the Hot 100':label?'Unlikely to chart, but it will still earn from streams':'Unlikely to chart. It’ll still pay the fee';
}
function creditFor(s,npc,{kind,song,craft,hype,fee,points,approach,effort,brief,imprint=false,due}){
 const pr=ensureProducing(s);
 const pkg=npcSong(s,npc,{name:song,craft,hype});
 pkg.credit={kind,by:'player'};
 const c={id:pr.nextId++,packageId:pkg.id,kind,npcId:npc.id,artist:npc.name,celebId:npc.celebId||null,grade:npc.grade,genre:npc.genre,
  song,week:s.week,due,fee,points,approach,effort,brief:brief||null,imprint,earned:0,peak:null,released:false,pkg};
 pr.credits.unshift(c);
 npc.relationship=[...(npc.relationship||[]),{text:`Worked on “${song}” together`,change:'positive'}];
 logPath(s,'producer.beat',{song,artist:npc.name,kind});
 return c;
}
/** A single you fund for an artist on your own label and produce yourself: a beat credit with no fee. */
export function creditForImprint(s,npc,{song,craft,hype,due}){
 return creditFor(s,npc,{kind:'beat',song,craft,hype,fee:0,points:POINTS.beat,approach:'pocket',effort:'day',imprint:true,due});
}
/** Takes the session: spends the energy, makes the record, collects the fee. The artist puts it out in 1 to 3 weeks. */
export function produce(s,briefId,effortId,approachId){
 I.active(s);const p=plan(s,briefId,effortId,approachId);if(p.error)I.fail(p.error);
 const pr=ensureProducing(s),{b,npc,effort,approach}=p;
 I.spendEnergy(s,effort.energy,'take the session');
 pr.sessionsThisWeek=(pr.sessionWeek===s.week?pr.sessionsThisWeek||0:0)+1;pr.sessionWeek=s.week;
 const fee=sessionFee(b,effort);
 const craft=Math.round((p.mid+(roll(s)*2-1)*approach.spread)*10)/10,song=songName(s),wait=1+Math.floor(roll(s)*3);
 const c=creditFor(s,npc,{kind:b.kind,song,craft,hype:50+approach.hype,fee,points:b.points,approach:approachId,effort:effortId,brief:b.line,due:s.week+wait});
 pr.briefs=pr.briefs.filter(x=>x!==b);
 s.player.money+=fee;
 const what=b.kind==='beat'?`made the beat for “${song}”`:`wrote “${song}”`;
 I.note(s,`You ${what} for ${npc.name}.`);
 return {credit:c,text:`You ${what}. ${npc.name} paid ${I.money(fee)} and plans to put it out in ${wait===1?'a week':`${wait} weeks`}. You get ${b.points}% of what it earns.`};
}
export function declineBrief(s,briefId){
 const pr=ensureProducing(s),b=pr.briefs.find(x=>x.id===briefId)||I.fail('That request is gone.');
 pr.briefs=pr.briefs.filter(x=>x!==b);
 return {text:`You passed on ${b.artist}’s session. Someone else will ask.`};
}
/** The few words that play at the start of every beat you make. */
export function setProducerTag(s,tag){
 const t=String(tag||'').replace(/\s+/g,' ').trim();
 if(t.length>40)I.fail('Keep your tag under 40 characters.');
 ensureProducing(s).tag=t;
 return t;
}
export function tagSuggestions(s){
 const first=String(s.player?.name||'').trim().split(/\s+/)[0]||'You';
 return [`${first} on the track`,`It’s a ${first} production`,`${first}, run it back`];
}

// ---------- the songs themselves ----------
/** A single by a roster artist, built the way the AI market builds its own (classic.js produceNPCPackage). */
export function npcSong(s,npc,{name,craft,hype=0}){
 const id=`n${s.nextId++}`;
 return {id,type:'Studio Recording',name,isPlayerPackage:false,isReleased:false,salesMultiplier:1.3,priceMultiplier:1.3,
  collaborators:[{id:npc.id,name:npc.name,role:npc.role,fans:npc.fans,quality:npc.quality,genre:npc.genre}],weeksOut:0,genre:npc.genre,
  weeklySales:[],totalSales:0,hype,currentPosition:500,lastPosition:null,peakPosition:500,weeksAtPeak:0,weeksOnChart:0,movement:'new',
  possibleWeeklySales:0,childPackageIds:[],isSingle:true,...publishScores(craft,{kind:'Studio Recording',fans:npc.fans,key:id})};
}
/** Puts a finished single out this week. Its first chart week is the next Next Week. */
export function releaseNpcSong(s,pkg){
 Object.assign(pkg,{isReleased:true,weeksOut:0,releaseWeek:s.week,releaseDate:s.date});
 s.npcPackages.released.push(pkg);
 return pkg;
}
/** What a release made this week in dollars, from the week the market just tracked. */
export function weekRevenue(s,p){
 const weeks=p?.sales?.weeks,row=weeks?.[weeks.length-1];if(!row||row.week!==s.week)return 0;
 if(p.type==='Album')return (row.physical||0)*PAYOUT.physical+(row.digital||0)*PAYOUT.albumDownload;
 const st=row.streams||{},sp=st.spotify||{},yt=Math.max(0,(st.youtube||0)-(row.videoViews||0));
 return (sp.premium||0)*PAYOUT.spotifyPremium+(sp.free||0)*PAYOUT.spotifyFree+(st.aMusic||0)*PAYOUT.aMusic+yt*PAYOUT.youtube+(row.downloads||0)*PAYOUT.download;
}
export const findNpcPackage=(s,id)=>s.npcPackages.released.find(p=>p.id===id)||null;
/** The chart a release counts on, and its position there now (null when it's off). */
export function chartNow(p){
 const album=p?.type==='Album',limit=album?200:100;
 return {chart:album?'Billboard 200':'Hot 100',position:p&&p.currentPosition<=limit&&p.weeksOut>0?p.currentPosition:null,peak:p&&p.peakPosition<=limit?p.peakPosition:null};
}
/** Logs a chart run once per release, keeping its best peak up to date in the log's details. */
export function logChart(s,event,id,detail){
 const item=pathItems(s,event).find(x=>x.packageId===id);
 if(item){if(detail.peak<item.peak)item.peak=detail.peak;return false;}
 logPath(s,event,{packageId:id,...detail});
 return true;
}

// ---------- Next Week (called from classic-label's labelWeek, after the charts) ----------
export function producingWeek(s,result){
 const pr=ensureProducing(s),out={paid:0,released:[],charted:[]};
 for(const c of pr.credits){
  if(c.pkg&&s.week>=c.due){
   releaseNpcSong(s,c.pkg);delete c.pkg;c.released=true;c.releaseWeek=s.week;
   out.released.push({song:c.song,artist:c.artist});
   mail(s,c.artist,`“${c.song}” is out`,c.kind==='beat'
    ?`“${c.song}” came out today, and your beat is the first thing people hear.${pr.tag?` Your tag, “${pr.tag}”, opens the song.`:''} You’re credited as producer, and your ${c.points}% comes in every week it plays.`
    :`“${c.song}” came out today with your name in the writing credits. Your ${c.points}% comes in every week it plays.`);
   continue;
  }
  if(!c.released)continue;
  const p=findNpcPackage(s,c.packageId);if(!p){c.done=true;continue;}
  const cut=Math.floor(weekRevenue(s,p)*c.points/100);
  if(cut>0){c.earned+=cut;pr.earned+=cut;out.paid+=cut;}
  const ch=chartNow(p);if(!ch.peak)continue;
  const first=!c.peak,better=c.peak&&ch.peak<c.peak;
  if(first||better){
   const was=c.peak;c.peak=ch.peak;
   logChart(s,'producer.credit-chart',c.packageId,{peak:ch.peak,song:c.song,artist:c.artist,kind:c.kind});
   if(first||(ch.peak<=10&&was>10)||(ch.peak===1&&was>1)){
    out.charted.push({song:c.song,artist:c.artist,peak:ch.peak});
    const role=c.kind==='beat'?'produced':'wrote';
    mail(s,c.artist,ch.peak===1?`“${c.song}” is number one`:first?`“${c.song}” made the Hot 100`:`“${c.song}” is top 10`,
     ch.peak===1?`The song you ${role} for ${c.artist} is the number one song in the country. Every producer in town just learned your name.`
     :first?`The song you ${role} for ${c.artist} entered the Hot 100 at number ${ch.peak}. That’s a chart credit with your name on it.`
     :`The song you ${role} for ${c.artist} climbed to number ${ch.peak} on the Hot 100.`);
   }
  }
 }
 if(out.paid)s.player.money+=out.paid;
 refreshBriefs(s);
 if(out.paid||out.released.length||out.charted.length)result.producing=out;
 return out;
}

// ---------- for the screens ----------
export function producingView(s){
 const pr=ensureProducing(s);
 const credits=pr.credits.map(c=>{
  const p=c.released?findNpcPackage(s,c.packageId):null,ch=chartNow(p);
  const status=!c.released?`Out ${c.due-s.week<=1?'next week':`in ${c.due-s.week} weeks`}`
   :ch.position?`Number ${ch.position} on the Hot 100 this week`:c.peak?`Peaked at number ${c.peak}`:!p?'Its run is over':s.week-c.releaseWeek<=0?'Out now. Its first chart week is next week':`Out for ${s.week-c.releaseWeek===1?'a week':`${s.week-c.releaseWeek} weeks`}, not on the Hot 100`;
  const {pkg,...rest}=c;
  return {...rest,status,position:ch.position,live:!!p};
 });
 return {standing:standing(s),skill:skillOf(s),grades:gradesFor(s),tag:pr.tag,briefs:pr.briefs.map(b=>({...b,weeksLeft:Math.max(0,b.expires-s.week)})),sessionsLeft:sessionsLeft(s),credits,needsBriefs:needsBriefs(s)};
}
