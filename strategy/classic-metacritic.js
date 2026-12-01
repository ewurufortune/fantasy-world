// Classic mode: how Metacritic reviews a release.
//
// Two numbers live on a release and they do different jobs:
//  - `craft` is how good the record really is, on the game's old 0 to 100 recipe scale (base roll, producers and
//    writers, studio room, Star quality, album shape). Sales read it (classic-market.js quality()), so the economy
//    is exactly what it was before this module.
//  - `criticScore` (the Metascore) and `audienceScore` (the user score, out of 100, shown out of 10) are what
//    critics and listeners publish about it. They follow real Metacritic for music:
//      * a Metascore is a weighted average of professional reviews, at least 4 of them, and an album from a big
//        star gets 30 to 40 while a newcomer gets a handful;
//      * most albums land between 60 and 85, 90+ is rare, under 40 is rare;
//      * the user score is shown separately and can disagree with the critics.
//    Real Metacritic scores albums, not singles. Songs still get critic reviews here (the game sells songs), but
//    the Metacritic site lists albums.
//
// This module imports nothing, so it is safe to load from anywhere (see scripts/strategy-load-order.test.mjs).
// It never draws from the game's random stream: each release's reviews come from a hash of the release, so
// adding them changed no other roll in the game.

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const hashOf=str=>{let h=2166136261;for(const c of String(str)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
/** A small seeded generator (mulberry32). */
export function seeded(seed){
 let a=seed>>>0;
 return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
}
const normal=r=>{let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};

/** What critics would give a record of this craft on average. It saturates: real Metascores bunch up in the 60s to
 * 80s, and only a record far beyond the usual recipe reaches 90 on a good day. */
export const criticTarget=craft=>91-56*Math.exp(-(Math.max(0,craft)-25)/40);
/** Listeners are less polite than critics in both directions. */
const userTarget=craft=>92-58*Math.exp(-(Math.max(0,craft)-25)/42);

/** 0 for an unknown, 1 for a global star, from fans (an NPC's fans or the player's audience). */
export const reachOf=fans=>clamp((Math.log10(Math.max(1,fans||0))-3.5)/5,0,1);

/** How many professional reviews a release gets. Real Metacritic needs 4 for an album's Metascore. */
export function reviewCount(kind,reach,r){
 return kind==='Album'?Math.round(4+reach*32+r()*4):Math.round(1+reach*10+r()*3);
}

/**
 * Publish the reception of a release.
 * @param craft the record's real quality on the old recipe scale (it can pass 100; sales cap it themselves)
 * @param o.kind 'Album' or 'Studio Recording'
 * @param o.fans how many people follow the act (sets the number of reviews and user ratings)
 * @param o.key a stable string for this release (its id), so the same release always reads the same
 */
export function publishScores(craft,{kind='Studio Recording',fans=0,key=''}={}){
 const r=seeded(hashOf(`mc:${key}:${Math.round(craft*10)}`)),reach=reachOf(fans);
 const criticCount=reviewCount(kind,reach,r);
 // Critics share a consensus (the record's reception) and then each one adds their own taste. The Metascore is
 // the weighted average of the panel, so a bigger panel sits closer to the consensus.
 const consensus=criticTarget(craft)+normal(r)*6;
 let total=0,weight=0;
 for(let i=0;i<criticCount;i++){const w=i<3?1.5:1,x=clamp(consensus+normal(r)*10,10,100);total+=x*w;weight+=w;}
 const criticScore=Math.round(clamp(total/weight,1,99));
 // Users: fans of a big act pile in (and so do detractors), which makes the user score swing wider.
 const userRatings=kind==='Album'?Math.round(6+Math.pow(reach,2)*2400+r()*40):Math.round(2+Math.pow(reach,2)*600+r()*15);
 const audienceScore=Math.round(clamp(userTarget(craft)+normal(r)*(6+reach*5),8,97));
 return {craft:Math.round(craft*10)/10,criticScore,audienceScore,criticCount,userRatings,metaV:2};
}

/** A release's real quality on the recipe scale. Releases from before `craft` existed use their old scores, as
 * sales did (classic-market.js quality()). */
export function craftOf(p){
 if(p?.craft!=null)return p.craft;
 const a=p?.audienceScore,c=p?.criticScore;return a!=null||c!=null?((a??c)+(c??a))/2:55;
}

// ---- reading a score ----
/** Metacritic's music descriptors and colours. */
export function verdict(score){
 if(score==null||!(score>0))return {label:'No score yet',tone:'tbd'};
 if(score>=81)return {label:'Universal acclaim',tone:'good'};
 if(score>=61)return {label:'Generally favorable',tone:'good'};
 if(score>=40)return {label:'Mixed or average',tone:'mixed'};
 if(score>=20)return {label:'Generally unfavorable',tone:'bad'};
 return {label:'Overwhelming dislike',tone:'bad'};
}
export const toneOf=score=>verdict(score).tone;
/** The user score on its own 0 to 10 scale. */
export const userScoreText=a=>a==null||!(a>0)?'tbd':(a/10).toFixed(1);
export const userTone=a=>a==null||!(a>0)?'tbd':a>=61?'good':a>=40?'mixed':'bad';

// ---- the review panel shown on a release page ----
// Publications score on their own scales; Metacritic converts each to 0 to 100.
const OUTLETS=[
 {name:'Rolling Stone',scale:'stars5h',w:1.5},{name:'Pitchfork',scale:'ten1',w:1.5},{name:'The Guardian',scale:'stars5',w:1.5},
 {name:'NME',scale:'stars5',w:1},{name:'AllMusic',scale:'stars5h',w:1.5},{name:'Clash',scale:'ten',w:1},
 {name:'The Line of Best Fit',scale:'ten',w:1},{name:'Slant Magazine',scale:'stars5h',w:1},{name:'Consequence',scale:'letter',w:1},
 {name:'PopMatters',scale:'ten',w:1},{name:'DIY',scale:'stars5',w:1},{name:'Paste Magazine',scale:'ten1',w:1},
 {name:'The Independent',scale:'stars5',w:1},{name:'Exclaim!',scale:'ten',w:1},{name:'musicOMH',scale:'stars5h',w:1},
 {name:'Under the Radar',scale:'ten',w:1},{name:'The Skinny',scale:'stars5',w:1},{name:'Uproxx',scale:'ten',w:1},
 {name:'Spectrum Culture',scale:'ten1',w:1},{name:'Sputnikmusic',scale:'stars5h',w:1},{name:'The Observer',scale:'stars5',w:1},
 {name:'Evening Standard',scale:'stars5',w:1},{name:'Mojo',scale:'stars5',w:1},{name:'Q Magazine',scale:'stars5',w:1},
];
const LETTERS=[[95,'A+'],[91,'A'],[83,'A-'],[75,'B+'],[67,'B'],[58,'B-'],[50,'C+'],[42,'C'],[33,'C-'],[25,'D+'],[16,'D'],[0,'F']];
function onScale(scale,x){
 if(scale==='stars5'){const n=clamp(Math.round(x/20),1,5);return {score:n*20,shown:`${n}/5`};}
 if(scale==='stars5h'){const n=clamp(Math.round(x/10)/2,.5,5);return {score:Math.round(n*20),shown:`${n}/5`};}
 if(scale==='ten'){const n=clamp(Math.round(x/10),1,10);return {score:n*10,shown:`${n}/10`};}
 if(scale==='ten1'){const n=clamp(Math.round(x)/10,1,10);return {score:Math.round(n*10),shown:n.toFixed(1)};}
 const [score,shown]=LETTERS.find(([min])=>x>=min);return {score,shown};
}
const QUOTES={
 great:['A rare record that sounds like nobody else and still feels inevitable.','Every song earns its place. This is the one people will measure the rest of the year against.','Confident, generous and wildly replayable: a career high.','The hooks land, the writing cuts deep, and the production never gets in the way.','It takes real risks and almost all of them pay off.'],
 good:['Sharper and more assured than anything before it, even if it plays a little safe.','A strong set of songs held together by a clear point of view.','The highs are high enough to forgive the odd filler track.','Polished without losing its personality.','A satisfying listen that grows with each spin.'],
 mixed:['There is a great EP hiding in here, surrounded by songs that never take off.','Pleasant in the moment and gone the second it ends.','The voice is there; the material often is not.','It chases too many sounds at once and never settles into its own.','Glossy, competent and a little forgettable.'],
 bad:['Overproduced and underwritten, it rarely gives you a reason to care.','A collection of trends rather than songs.','Even the singles sound tired by the second chorus.','It is hard to hear what anyone involved was going for.'],
};
/** Every review in a release's panel we can name (up to one per outlet), spread around its Metascore, best first. */
function fullPanel(p){
 const score=p?.criticScore;if(!(score>0))return [];
 const n=Math.min(Math.max(1,p.criticCount||6),OUTLETS.length),r=seeded(hashOf(`panel:${p.id}:${score}`));
 const outlets=[...OUTLETS].map(o=>({o,k:r()+(o.w>1?-.6:0)})).sort((a,b)=>a.k-b.k).slice(0,n).map(x=>x.o);
 const raw=outlets.map(()=>clamp(score+normal(r)*9,10,100)),mean=raw.reduce((t,x)=>t+x,0)/(raw.length||1);
 const used=new Set();
 return outlets.map((o,i)=>{const x=clamp(raw[i]+score-mean,5,100),{score:val,shown}=onScale(o.scale,x),t=toneOf(val);
  const pool=val>=85?QUOTES.great:t==='good'?QUOTES.good:t==='mixed'?QUOTES.mixed:QUOTES.bad;
  // No two critics on one page use the same line while the pool still has fresh ones.
  const fresh=pool.filter(q=>!used.has(q)),quote=(fresh.length?fresh:pool)[Math.floor(r()*(fresh.length||pool.length))];used.add(quote);
  return {outlet:o.name,score:val,shown,tone:t,quote};}).sort((a,b)=>b.score-a.score);
}
/** The reviews a release page shows: up to `count`, picked evenly from best to worst so the page shows the spread. */
export function reviewPanel(p,count=8){
 const all=fullPanel(p);if(all.length<=count)return all;
 return Array.from({length:count},(_,i)=>all[Math.round(i*(all.length-1)/(count-1))]);
}
/** How the whole panel splits, as Metacritic shows it: positive (61+), mixed (40 to 60), negative. It counts the same
 * reviews the page shows, plus rolls for reviews from outlets past the named list. */
export function reviewSplit(p){
 const total=p?.criticCount||0;if(!(p?.criticScore>0)||!total)return {positive:0,mixed:0,negative:0,total:0};
 const named=fullPanel(p),out={positive:0,mixed:0,negative:0,total};
 const add=x=>{if(x>=61)out.positive++;else if(x>=40)out.mixed++;else out.negative++;};
 named.forEach(v=>add(v.score));
 const r=seeded(hashOf(`split:${p.id}:${p.criticScore}`));for(let i=named.length;i<total;i++)add(p.criticScore+normal(r)*9);
 return out;
}
