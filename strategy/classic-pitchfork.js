// Classic mode: Pitchfork, the Browser's music review site. It reviews albums (yours and the NPC artists'),
// deluxe editions as reissues, and picks a few Best New Tracks.
// Everything here is read-only and derived from a release's stable id, so a review never changes between renders
// and the game's random sequence is untouched.
import {findNPC} from './classic.js';
import {reviewOut,weeksUntilReview} from './classic-review-dates.js';

const last=a=>a?.length?a[a.length-1]||0:0;
const allReleased=s=>[...s.packages.released,...s.npcPackages.released];
// A stable 0..1 number for a key.
function h(key){let x=2166136261;const str=String(key);for(let i=0;i<str.length;i++){x^=str.charCodeAt(i);x=Math.imul(x,16777619);}return ((x>>>0)%100000)/100000;}
const pick=(key,list)=>list[Math.floor(h(key)*list.length)%list.length];
const fill=(t,v)=>t.replace(/\{(\w+)\}/g,(_,k)=>v[k]??'');

// Pitchfork's scale is harsher and wider than Metacritic's: most records land between 6.0 and 8.0,
// 8.0 and up is uncommon, 9.0 and up is rare, and a new album almost never gets a 10.
// The score follows the release's critic score, plus the site's own taste (a stable, bell-shaped lean of about a point).
export function score(p){
 const c=Number(p.criticScore)||0,key=`pf${p.id}`;
 const base=!c?6.8:c>=40?5.8+(c-40)*.06:5.8-(40-c)*.1;
 const lean=(h(`${key}a`)+h(`${key}b`)+h(`${key}c`))/3-.5;
 let v=base+lean*2.4+(p.deluxeOf?.3:0);
 if(v>=9&&h(`${key}t`)<.6)v=8.5+h(`${key}u`)*.4; // most near-masterpieces still come in under 9
 if(v>=9.7&&h(`${key}x`)<.97)v=9.2+h(`${key}y`)*.4; // a 10.0 is a once-in-years event
 return Math.round(Math.max(1,Math.min(10,v))*10)/10;
}
export const isBestNewMusic=p=>!p.deluxeOf&&(score(p)>=8.4||score(p)>=8.1&&h(`bnm${p.id}`)<.45);
export const isBestNewReissue=p=>!!p.deluxeOf&&score(p)>=8.3;

const GENRE={Pop:'Pop/R&B','R&B':'Pop/R&B',Rap:'Rap',Country:'Folk/Country',Latin:'Global','K-Pop':'Pop/R&B',Rock:'Rock',Alternative:'Rock',Electronic:'Electronic',Jazz:'Jazz',Afrobeats:'Global'};
const genreOf=p=>GENRE[p.genre]||'Pop/R&B';
const WRITERS=['Marisol Okafor','Dev Lindqvist','Hana Whitlock','Theo Abernathy','Priya Castellanos','Jonah Achterberg','Imani Rourke','Felix Dunmore','Sloane Mbatha','Ruth Calloway','Kofi Andersen','Lena Varga','Miles Ostrander','Noor Delacroix'];
const INDIE=['Matador Lane','Sub Rosa Records','Hollow Pine','Warp & Weft','Domino Street','Saddle Creek Road','Ghostly Hours','Jagjaguwar Hill','Paper Moon Music','Kranky Sound'];
const artistOf=(s,p)=>p.isPlayerPackage?s.player.name:p.collaborators.find(c=>c.role==='Artiste')?.name||p.collaborators[0]?.name||'Various Artists';
const artistIdOf=p=>p.isPlayerPackage?'player':String(p.collaborators.find(c=>c.role==='Artiste')?.id??p.collaborators[0]?.id??'');
const features=(s,p)=>p.collaborators.filter(c=>c.role==='Artiste'&&c.name!==artistOf(s,p)).map(c=>c.name);
function labelOf(s,p){
 if(p.isPlayerPackage)return p.deal?.label||'Self-released';
 const n=findNPC(s,p.collaborators[0]?.id);
 return n?.company||(n&&n.fans>3e7?pick(`lbl${n.id}`,['Columbia','Interscope','Atlantic','Republic','RCA','Def Jam']):pick(`lbl${p.id}`,INDIE));
}
function dateOf(s,p){
 if(p.releaseDate)return p.releaseDate;
 const d=new Date(s.date||Date.now());d.setDate(d.getDate()-7*(p.weeksOut||0));return d.toISOString();
}

// ---- the writing ----
const DEK={
 rave:[
  'On {album}, {artist} turns every instinct up to its most vivid setting and lands a record that already sounds like a reference point.',
  '{artist} has never sounded this sure of where they are going. {album} is the rare {genre} album that rewards every listen.',
  'Bold, strange and warm all at once, {album} is the sound of {artist} stepping into a league of their own.',
  'With {album}, {artist} makes the case that {genre} can still surprise us, and wins it in style.',
 ],
 strong:[
  '{artist} sharpens the formula on {album}, trading a little of the old chaos for hooks that stick.',
  '{album} is a confident, often gorgeous record that finds {artist} getting closer to the album they keep promising.',
  'Tight and smart, {album} shows {artist} learning exactly what to leave out.',
  'There are a couple of detours, but {album} mostly plays like {artist} at full strength.',
 ],
 mixed:[
  '{album} has some of the best moments of {artist}’s career and some of the most forgettable, often on the same side.',
  '{artist} plays it safe on {album}. It is pleasant, polished and a little too eager to please everyone.',
  'For every song on {album} that crackles, there is another that settles for being merely fine.',
  '{album} is easy to like and hard to love, a {genre} record that never quite commits to an idea.',
 ],
 pan:[
  '{album} sounds expensive and says almost nothing. {artist} deserves better songs than these.',
  'A tired, overlong record that mistakes volume for feeling, {album} is the low point so far for {artist}.',
  'On {album}, {artist} chases trends that had already moved on before the record came out.',
 ],
};
const OPEN=[
 'Every few years an artist reaches the point where the expectations around them get louder than the music. {artist} has been at that point for a while, and {album} is how they answer it.',
 'It is worth remembering how {artist} first sounded: raw, a little unsure, obviously gifted. {album} is a long way from there.',
 'There is a moment early on {album} where everything drops out except the voice, and you can hear {artist} decide what kind of record this is going to be.',
 '{genreName} in {year} is crowded, loud and fast, and {artist} seems to know it. {album} was clearly made to cut through.',
];
const MIDDLE={
 rave:['The production is detailed without ever feeling fussy, and the sequencing pulls you forward like a good novel. Even the interludes earn their place.','Nothing here is wasted. The hooks arrive late and land hard, and the quieter songs carry as much weight as the singles.'],
 strong:['The best songs are lean and generous with melody, and the middle stretch is as strong as anything {artist} has put out. A couple of filler tracks keep it from the very top shelf.','{artist} sounds relaxed here, and the songs breathe because of it. When the album reaches for something bigger, it usually gets there.'],
 mixed:['The singles do their job, but the deep cuts blur together, and the features often feel like they were booked rather than invited.','There are real ideas buried in the arrangements, yet the mix sands them down until the album feels like background.'],
 pan:['The songs lean on the same tempo and the same tricks, and the lyrics rarely get past the obvious. Even the guests sound bored.','It is hard to find the person behind the polish. The hooks are borrowed and the risks are nowhere to be found.'],
};
const CLOSE={
 rave:['It is the kind of album people will measure the rest of the year against.','Put simply, this is the one to beat.'],
 strong:['It is not a reinvention, but it is a very good record by an artist still getting better.','Whatever comes next, {album} is a high point worth returning to.'],
 mixed:['There is a great EP hidden in here somewhere.','It is a step sideways, and a reminder that {artist} is best when they take a chance.'],
 pan:['Next time, fewer songwriters and more nerve would help.','It is a record that will be gone from the conversation in a week.'],
};
const band=v=>v>=8?'rave':v>=7?'strong':v>=5.5?'mixed':'pan';
const TRACK_DEK=['A slow-burning hook that sneaks up on you and refuses to leave.','{artist} at their most playful, over a beat that never sits still.','The kind of chorus that feels like it has always existed.','A tender, stripped-back moment that might be the best thing {artist} has done.','Glossy, weird and impossible to skip.','A late-night drive of a song, all neon and nerves.'];

function review(s,p){
 const v=score(p),b=band(v),artist=artistOf(s,p),date=dateOf(s,p),year=new Date(date).getUTCFullYear();
 const g=p.genre&&GENRE[p.genre]?p.genre:'Pop',vars={artist,album:p.name,genre:g==='K-Pop'?g:g.toLowerCase(),genreName:g,year};
 return {
  id:p.id,name:p.name,artist,artistId:artistIdOf(p),features:features(s,p),score:v,
  bnm:isBestNewMusic(p),bnr:isBestNewReissue(p),reissue:!!p.deluxeOf,isPlayer:!!p.isPlayerPackage,
  genre:genreOf(p),label:labelOf(s,p),year,date,weeksOut:p.weeksOut||0,author:pick(`w${p.id}`,WRITERS),
  dek:fill(pick(`d${p.id}`,DEK[b]),vars),
  body:[fill(pick(`o${p.id}`,OPEN),vars),fill(pick(`m${p.id}`,MIDDLE[b]),vars),fill(pick(`c${p.id}`,CLOSE[b]),vars)],
  lastWeek:last(p.weeklySales),
 };
}
// An album is on the site once its review has run (about a week after release, classic-review-dates.js).
const albums=s=>allReleased(s).filter(p=>p.type==='Album'&&reviewOut(s,p,'pitchfork'));
const newestFirst=(a,b)=>(a.weeksOut||0)-(b.weeksOut||0)||String(b.id).localeCompare(String(a.id));

/** The front page: the lead review, the latest albums, Best New Music, Best New Tracks and the lists. */
export function home(s){
 const all=albums(s).sort(newestFirst).map(p=>review(s,p));
 const fresh=all.filter(r=>!r.reissue);
 const bnm=fresh.filter(r=>r.bnm);
 const tracks=allReleased(s).filter(p=>p.type==='Studio Recording'&&(p.weeksOut||0)<6&&(p.criticScore||0)>=72)
  .sort((a,b)=>(b.criticScore||0)-(a.criticScore||0)).slice(0,6)
  .map(p=>({id:p.id,name:p.name,artist:artistOf(s,p),isPlayer:!!p.isPlayerPackage,dek:fill(pick(`t${p.id}`,TRACK_DEK),{artist:artistOf(s,p)})}));
 const lead=bnm.find(r=>r.weeksOut<4)||fresh[0]||null;
 // Your albums whose review hasn't run yet.
 const awaiting=s.packages.released.filter(p=>p.type==='Album'&&!reviewOut(s,p,'pitchfork')).map(p=>({id:p.id,name:p.name,dueIn:weeksUntilReview(s,p,'pitchfork'),reissue:!!p.deluxeOf}));
 return {lead,latest:fresh.filter(r=>r!==lead).slice(0,12),bnm:bnm.slice(0,8),tracks,reissues:all.filter(r=>r.reissue).slice(0,6),you:all.filter(r=>r.isPlayer),awaiting};
}
export function reviewOf(s,id){const p=allReleased(s).find(x=>x.id===id);return p&&(p.type!=='Album'||reviewOut(s,p,'pitchfork'))?review(s,p):null;}

/** The lists: the year's best, every Best New Music pick, reissues, and an artist's own page. */
export function list(s,id){
 const all=albums(s).map(p=>review(s,p));
 const byScore=(a,b)=>b.score-a.score||a.name.localeCompare(b.name);
 if(id==='year')return {title:'The 20 Best Albums of the Past Year',kicker:'Lists',ranked:true,rows:all.filter(r=>!r.reissue&&r.weeksOut<52).sort(byScore).slice(0,20)};
 if(id==='bnm')return {title:'Best New Music',kicker:'Archive',rows:all.filter(r=>r.bnm).sort((a,b)=>a.weeksOut-b.weeksOut)};
 if(id==='reissues')return {title:'Reissues',kicker:'Reviews',rows:all.filter(r=>r.reissue).sort((a,b)=>a.weeksOut-b.weeksOut)};
 if(id==='latest')return {title:'Album Reviews',kicker:'Reviews',rows:all.filter(r=>!r.reissue).sort((a,b)=>a.weeksOut-b.weeksOut)};
 const artistId=String(id).replace(/^artist:/,'');
 const rows=all.filter(r=>r.artistId===artistId).sort((a,b)=>a.weeksOut-b.weeksOut);
 const name=artistId==='player'?s.player.name:findNPC(s,Number(artistId))?.name||rows[0]?.artist||'Artist';
 const avg=rows.length?Math.round(rows.reduce((n,r)=>n+r.score,0)/rows.length*10)/10:null;
 return {title:name,kicker:'Artist',artist:true,isPlayer:artistId==='player',avg,bnmCount:rows.filter(r=>r.bnm||r.bnr).length,rows};
}
