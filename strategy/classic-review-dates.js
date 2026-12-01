// Classic mode: when the critics publish. An album's Metascore and its Pitchfork review are worked out on release day
// (classic.js, classic-metacritic.js, classic-pitchfork.js) but they go public later, as real reviews do:
//  - Pitchfork runs its review about a week after release, sometimes in release week, sometimes a week late.
//  - Metacritic shows a Metascore once enough reviews are in. A star's album gathers its panel within a week; a
//    smaller act waits a week or two longer.
// Until then the sites show the album as awaiting reviews, and the week the score lands it plays as a full-screen
// reveal after Next Week (src/classic/spotlight).
// Singles keep their track reviews on release day: Metacritic doesn't give singles a Metascore. A deluxe edition
// shares its album's Metascore and gets a fresh Pitchfork review as a reissue.
//
// This module imports nothing, so classic.js and classic-career.js can both load it (scripts/strategy-load-order.test.mjs).
// It never draws from the game's random stream: each delay comes from a hash of the release's id.

const unit=key=>{let h=2166136261;for(const c of String(key)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};

/** How many weeks after release each site publishes, as {pitchfork, metacritic} (metacritic is null for a deluxe). */
export function reviewDelays(p){
 const id=p?.id??'';
 const pitchfork=unit(`pfdue:${id}`)<.7?1:2;
 if(p?.deluxeOf)return {pitchfork,metacritic:null};
 // More reviews arrive faster: a big panel reaches Metacritic's minimum within the week.
 const count=p?.criticCount||0,base=count>=20?1:2;
 const metacritic=Math.min(3,base+(unit(`mcdue:${id}`)<.3?1:0));
 return {pitchfork,metacritic};
}

/** Stamps an album (or deluxe edition) released this week with the weeks its reviews go public. */
export function scheduleReviews(s,p){
 if(p?.type!=='Album')return p;
 const d=reviewDelays(p),week=p.releaseWeek??s.week;
 p.reviewsDue={pitchfork:week+d.pitchfork,metacritic:d.metacritic==null?null:week+d.metacritic};
 return p;
}

/** Whether `site` ('pitchfork' or 'metacritic') has published its review of a release yet. Releases from before
 * reviews were dated have no schedule and count as out. */
export function reviewOut(s,p,site){const due=p?.reviewsDue?.[site];return due==null||(s?.week??0)>=due;}
/** Weeks until a site's review lands (0 once it is out). */
export const weeksUntilReview=(s,p,site)=>{const due=p?.reviewsDue?.[site];return due==null?0:Math.max(0,due-(s?.week??0));};

/** Your albums whose reviews have landed and haven't been revealed yet, in the order they play: Pitchfork, then
 * Metacritic. Each has a stable key, so the spotlight queue plays it once. */
export function dueReviewReveals(s){
 const out=[];
 const mine=(s?.packages?.released||[]).filter(p=>p.type==='Album'&&p.reviewsDue).sort((a,b)=>(a.releaseWeek??0)-(b.releaseWeek??0));
 for(const site of ['pitchfork','metacritic'])for(const p of mine){
  if(p.reviewsDue[site]==null||!reviewOut(s,p,site))continue;
  if(site==='metacritic'&&!(p.criticScore>0))continue;
  out.push({key:`${site}-${p.id}`,site,id:p.id});
 }
 return out;
}
