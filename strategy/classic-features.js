// Classic mode: features. When an artist wants you on their record, the offer names who it is, and the song you
// record with them really comes out.
// Each feature offer below draws its artist from the roster (s.npcs), from a pool that fits the place: Atlanta's
// studio calls come from Atlanta rappers, Lagos from Afrobeats stars. The artist's tier follows the offer's tier, so
// a D-tier offer comes from someone up-and-coming and an S-tier one from a big name. Who it is is fixed on the offer
// (`offer.artist`) when the call is made, so the title, the caller and the song all agree.
// Showing up records the song. It comes out under the artist's name a week or two later as an AI release
// (s.npcPackages, like the songs you produce in classic-producing), with you on it as a featured artist, so the
// charts, Spotify ("Appears On"), A Music and Billboard all show it as "Artist, You" / "Artist ft. You".
// Everything here rolls on its own side stream, so features never change the rest of a seeded game.
import {internals as I} from './classic.js';
import {mail} from './classic-career.js';
import {npcSong,releaseNpcSong,findNpcPackage,chartNow} from './classic-producing.js';
import {audience} from './classic-market.js';
import {generateSongName,setNameRandom} from './classic-data/names.js';

const GRADES=['D','C','B','A','S'];
const gi=g=>Math.max(0,GRADES.indexOf(g));

// The feature offers and their titles are data (classic-data/feature-offers.js), so classic-star can put the titles on
// its opportunities while it loads.
export {FEATURE_OPPS,isFeatureOpp,applyFeatureNames} from './classic-data/feature-offers.js';
import {FEATURE_OPPS} from './classic-data/feature-offers.js';

// ---------- state and dice ----------
export function ensureFeatures(s){
 const f=s.features||(s.features={});
 f.songs=f.songs||[];f.nextId=f.nextId||1;
 if(!Number.isFinite(f.rng))f.rng=((s.rng??1)^0x0fea7ed5)>>>0;
 return f;
}
const roll=s=>I.rng(ensureFeatures(s));
/** A steady roll for one offer: picking its artist never moves any dice. */
function offerRoll(s,made,salt){return I.rng({rng:((s.rng>>>0)^Math.imul((made.key||0)+1,0x85ebca6b)^salt)>>>0});}

// ---------- who's asking ----------
const asPerson=n=>({id:n.celebId||null,name:n.name,grade:n.grade});
/** The artist an offer is from, as stored on it. */
const artistRef=n=>({npc:n.id,celebId:n.celebId||null,name:n.name,grade:n.grade,genre:n.genre,pronoun:n.pronoun||'they'});
/** Roster artists who could make this offer at this tier: the right pool, nearest tier first, nobody you already have
 * a feature on the way with. */
export function candidates(s,id,tier){
 const def=FEATURE_OPPS[id];if(!def)return [];
 const busy=new Set([...(s.star?.offers||[]),...(s.star?.pending||[])].map(o=>o.artist?.npc).filter(x=>x!=null));
 for(const c of ensureFeatures(s).songs)if(!c.released)busy.add(c.npcId);
 const pool=(s.npcs||[]).filter(n=>n.role==='Artiste'&&(!def.artists||def.artists.includes(n.name)));
 const free=pool.filter(n=>!busy.has(n.id)),list=free.length?free:pool;
 if(!list.length)return [];
 const gap=n=>Math.abs(gi(n.grade)-tier),best=Math.min(...list.map(gap));
 // Within one tier of the offer's, so the pick still varies; the nearest tier if nobody is that close.
 return list.filter(n=>gap(n)<=Math.max(1,best)).sort((a,b)=>gap(a)-gap(b)||a.id-b.id);
}
/** Names the artist on a feature offer as it's made. `face`: a star in the room making the offer, who is the artist
 * when they're in the pool. Fills in `made.artist`, and `made.caller` when the artist calls you themselves. */
export function castFeature(s,made,o,face=null){
 const def=FEATURE_OPPS[o.id];if(!def||made.artist)return made;
 const list=candidates(s,o.id,made.tier);
 const inRoom=face&&list.find(n=>n.celebId===face.id);
 const close=list.filter(n=>gi(n.grade)===made.tier),from=close.length&&offerRoll(s,made,0x1b873593)<.6?close:list;
 const n=inRoom||from[Math.floor(offerRoll(s,made,0x2c1b3c6d)*from.length)];
 if(!n)return made;
 made.artist=artistRef(n);
 if(!face&&!made.who&&(def.direct>=1||offerRoll(s,made,0x7f4a7c15)<def.direct)){made.caller=asPerson(n);delete made.via;}
 return made;
}
/** The artist's name for a title: the one on the offer, or the old wording on a save from before. */
export function artistName(offer,{start=false}={}){
 const n=offer?.artist?.name;if(n)return n;
 const f=FEATURE_OPPS[offer?.id]?.fallback||'an artist';
 return start?f[0].toUpperCase()+f.slice(1):f;
}
/** "Future's manager" for the person calling on the artist's behalf. */
export const managerRole=offer=>offer?.artist?.name?`${offer.artist.name}'s manager`:null;

// ---------- the song ----------
function songTitle(s){
 const f=ensureFeatures(s),main=s.rng;s.rng=f.rng;
 try{setNameRandom(()=>I.rng(s));try{return generateSongName();}finally{setNameRandom(null);}}finally{f.rng=s.rng;s.rng=main;}
}
/** You on someone else's record, as a collaborator: what Spotify, the charts and Billboard read to credit you. */
export const playerCredit=s=>({id:'player',name:s.player.name,role:'Artiste',fans:audience(s),quality:s.player.quality||2,genre:s.genre?.last||s.player.genre||'Pop',isPlayer:true});
export const featuresPlayer=p=>!!(p?.collaborators||[]).some(c=>c.id==='player');
/** Showing up for a feature: you record your part, and the artist puts the song out in a week or two.
 * Returns {song,artist,due} or null when the offer isn't a feature. */
export function recordFeature(s,offer){
 if(!FEATURE_OPPS[offer?.id])return null;
 const f=ensureFeatures(s);
 const npc=offer.artist?(s.npcs||[]).find(n=>n.id===offer.artist.npc):candidates(s,offer.id,offer.tier||0)[0];
 if(!npc)return null;
 const song=songTitle(s),tier=offer.tier||0,wait=1+Math.floor(roll(s)*2);
 // A bigger offer is a bigger record: better songwriting, more push behind it.
 const craft=Math.round((54+tier*5+25*Math.min(1,(npc.fans||0)/1e8)+(roll(s)*2-1)*6)*10)/10;
 const pkg=npcSong(s,npc,{name:song,craft,hype:60+tier*40});
 pkg.collaborators.push(playerCredit(s));
 pkg.credit={kind:'feature',by:'player'};
 const c={id:f.nextId++,packageId:pkg.id,offerId:offer.id,tier,npcId:npc.id,artist:npc.name,celebId:npc.celebId||null,grade:npc.grade,
  song,week:s.week,due:s.week+wait,peak:null,released:false,pkg};
 f.songs.unshift(c);
 npc.relationship=[...(npc.relationship||[]),{text:`Featured you on “${song}”`,change:'positive'}];
 return {song,artist:npc.name,due:c.due,wait};
}
/** The line after the session: what the song is called and when it's out. */
export function featureLine(r){
 if(!r)return '';
 return `${r.artist} is calling the song “${r.song}”. It comes out ${r.wait===1?'next week':'in two weeks'}, with your name on it as the featured artist.`;
}

// ---------- Next Week (from classic-label's labelWeek, after the charts) ----------
export function featuresWeek(s,result){
 const f=ensureFeatures(s),out={released:[],charted:[]};
 for(const c of f.songs){
  if(c.pkg&&s.week>=c.due){
   // The name you go by now, in case you changed it since the session.
   const me=c.pkg.collaborators.find(x=>x.id==='player');if(me){me.name=s.player.name;me.fans=audience(s);}
   releaseNpcSong(s,c.pkg);delete c.pkg;c.released=true;c.releaseWeek=s.week;
   out.released.push({song:c.song,artist:c.artist});
   mail(s,c.artist,`“${c.song}” is out`,`“${c.song}” by ${c.artist} featuring ${s.player.name} came out today. It's on Spotify now, and it counts on the charts like any other single.`);
   continue;
  }
  if(!c.released||c.done)continue;
  const p=findNpcPackage(s,c.packageId);if(!p){c.done=true;continue;}
  const ch=chartNow(p);if(!ch.peak)continue;
  const first=!c.peak,was=c.peak;
  if(first||ch.peak<c.peak){
   c.peak=ch.peak;
   if(first||(ch.peak<=10&&was>10)||(ch.peak===1&&was>1)){
    out.charted.push({song:c.song,artist:c.artist,peak:ch.peak});
    mail(s,c.artist,ch.peak===1?`“${c.song}” is number one`:first?`“${c.song}” made the Hot 100`:`“${c.song}” is top 10`,
     ch.peak===1?`“${c.song}”, ${c.artist}'s song with you on it, is the number one song in the country.`
     :first?`“${c.song}”, ${c.artist}'s song with you on it, entered the Hot 100 at number ${ch.peak}.`
     :`“${c.song}”, ${c.artist}'s song with you on it, climbed to number ${ch.peak} on the Hot 100.`);
   }
  }
 }
 if(out.released.length||out.charted.length)result.features=out;
 return out;
}

/** Your features, newest first, with where each one is now. */
export function featuresView(s){
 return ensureFeatures(s).songs.map(c=>{
  const p=c.released?findNpcPackage(s,c.packageId):null,ch=chartNow(p);
  const {pkg,...rest}=c;
  return {...rest,position:ch.position,status:!c.released?`Out ${c.due-s.week<=1?'next week':`in ${c.due-s.week} weeks`}`:ch.position?`Number ${ch.position} on the Hot 100`:c.peak?`Peaked at number ${c.peak}`:'Out now'};
 });
}

// ---------- on the call ----------
const PRONOUNS={she:{they:'she',their:'her',s:'s'},he:{they:'he',their:'his',s:'s'},they:{they:'they',their:'their',s:''}};
/** What the caller says about the record, so the call itself names whose song it is. `direct`: the artist is calling. */
export function featurePitch(offer,direct){
 const a=offer?.artist;if(!FEATURE_OPPS[offer?.id]||!a)return null;
 if(direct)return "I've got a record I want you on, and I think your voice is exactly what it needs.";
 const p=PRONOUNS[a.pronoun]||PRONOUNS.they;
 return `${a.name} wants you on ${p.their} new record, and ${p.they} asked me to call you personally.`;
}
