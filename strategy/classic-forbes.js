// Classic mode: the Forbes rich list, ported from Essential Popstar 2.5 (src/stats/forbes.js, PoppyAwards.Forbes and
// PoppyWorld.ForbesRank). The richest celebrities in the world with you slotted in by your net worth: your cash,
// everything you own from the Shopping app at what you paid, and your lifestyle brand's valuation.
import {RICH_LIST} from './classic-data/rich-list.js';
import {brandValuation} from './classic-lifestyle.js';
import {stakesValue} from './classic-legacy.js';

export const LIST_SIZE=100;
export {RICH_LIST};

/** Your net worth and what it's made of. */
export function netWorth(s){
 const cash=Math.round(s.player?.money||0);
 const owned=s.player?.properties||[];
 const sum=type=>owned.filter(p=>type(p.type)).reduce((t,p)=>t+(p.price||0),0);
 const property=sum(t=>t==='Real Estate'),vehicles=sum(t=>['Cars','Aircrafts','Ships'].includes(t)),other=sum(t=>!['Real Estate','Cars','Aircrafts','Ships'].includes(t));
 const brand=s.lifestyle?.brand?brandValuation(s):0,stakes=stakesValue(s);
 return {cash,property,vehicles,other,brand,stakes,total:cash+property+vehicles+other+brand+stakes};
}
/** Where you'd stand: your rank (1 is the richest), what #100 is worth, and who's just above and below you. You only get a
 *  rank once you're worth more than the last person on the list; until then ranked is false, rank is null and above is
 *  that last person, the one to pass to get on it. */
export function forbesRank(worth){
 const me=Math.max(0,worth),last=RICH_LIST[RICH_LIST.length-1];
 const at=RICH_LIST.findIndex(c=>c.worth<me);
 const cutoff=RICH_LIST[LIST_SIZE-1].worth;
 if(at<0)return {rank:null,ranked:false,cutoff,above:last,below:null,last};
 return {rank:at+1,ranked:true,cutoff,above:at>0?RICH_LIST[at-1]:null,below:RICH_LIST[at]||null,last};
}
/** "Everyone with you slotted in": the rich list with you inserted at your rank, or left off if you're unranked. */
function withYou(s,worth,r){
 const all=RICH_LIST.map(c=>({...c,you:false}));
 if(r.ranked)all.splice(r.rank-1,0,{name:s.player?.name||'You',worth,source:'Music',you:true});
 return all;
}
/** "$1.6B", "$45M", "$120K", "$800". */
export function worthText(n){
 const short=(v,whole)=>{const t=v.toFixed(whole?0:1);return t.endsWith('.0')?t.slice(0,-2):t;};
 if(n<0)return '-'+worthText(-n);
 if(n>=1e9)return `$${short(n/1e9,n>=1e10)}B`;if(n>=1e6)return `$${short(n/1e6,n>=1e8)}M`;if(n>=1e4)return `$${Math.round(n/1e3)}K`;
 return '$'+Math.round(n).toLocaleString('en-US');
}
/** The list as the app shows it: the top 100 (with you in it if you made it), and the rows around you if you didn't.
 *  Unranked, you're on neither: the rows below the cut are the bottom of the list, the people you're chasing. */
export function forbesList(s){
 const worth=netWorth(s),r=forbesRank(worth.total);
 const all=withYou(s,worth.total,r);
 const onList=r.ranked&&r.rank<=LIST_SIZE,rows=all.slice(0,LIST_SIZE+(onList?1:0)).map((c,i)=>({...c,rank:i+1}));
 const near=onList?[]:(r.ranked?all.slice(Math.max(0,r.rank-3),Math.min(all.length,r.rank+2)):all.slice(-3)).map(c=>({...c,rank:all.indexOf(c)+1}));
 const gap=r.above?Math.max(0,r.above.worth-worth.total):0;
 const summary=!r.ranked?`You're not ranked yet. ${r.last.name} is last on the list at #${RICH_LIST.length} with ${worthText(r.last.worth)}, so that's ${worthText(gap+1)} to get on it.`
  :r.rank===1?'You are the richest star in the world. Everyone else is chasing you now.'
  :onList?`You're #${r.rank} on the list. ${worthText(gap+1)} more and you pass ${r.above.name}.`
  :`You're #${r.rank}, outside the top ${LIST_SIZE}. Number ${LIST_SIZE} is worth ${worthText(r.cutoff)}, so that's ${worthText(Math.max(0,r.cutoff-worth.total))} to go.`;
 return {worth,rank:r.rank,ranked:r.ranked,onList,cutoff:r.cutoff,above:r.above,last:r.last,rows,near,summary};
}

/** The industry Forbes files a fortune under, from its source of wealth ("Rare Beauty, music" files under Beauty). */
export function industryOf(source){
 const first=String(source||'').split(/,|&| and /)[0].trim().toLowerCase();
 if(!first)return 'Entertainment';
 if(/beauty|cosmetic|rhode|tilbury|mcgrath|goop|wellness|honest/.test(first))return 'Beauty & Wellness';
 if(/fashion|model|skims|yeezy|vuitton|hello sunshine/.test(first))return 'Fashion & Retail';
 if(/football|basketball|sport/.test(first))return 'Sports';
 if(/music|record|song|dj/.test(first))return 'Music';
 if(/film|tv|broadway|comedy|streaming|drag|podcast|reality/.test(first))return 'Film & Television';
 if(/youtube|social/.test(first))return 'Digital Media';
 if(/business|management|talent/.test(first))return 'Business & Investments';
 return 'Media & Entertainment';
}
/** One person's Forbes profile: where they rank, who's either side, and how they compare with you. id is a name, or 'you'. */
export function forbesProfile(s,id){
 const worth=netWorth(s),r=forbesRank(worth.total),me=s.player?.name||'You';
 const all=withYou(s,worth.total,r);
 const ranked=(c)=>c&&{...c,rank:all.indexOf(c)+1};
 if(id==='you'&&!r.ranked){
  // Not on the list: no rank, no neighbours either side, just the bottom of the list you're chasing.
  const person={name:me,worth:worth.total,source:'Music',you:true,rank:null,industry:'Music'};
  const above=ranked(all[all.length-1]),nearby=all.slice(-4).map(ranked);
  const about=`${me} isn't on the list yet. With ${worthText(worth.total)}, it takes more than ${worthText(r.last.worth)}, what ${r.last.name} is worth at #${all.length}, to get ranked.`;
  return {person,above,below:null,nearby,richerThan:0,vsYou:null,about,worth,ranked:false,onList:false,cutoff:r.cutoff};
 }
 const at=id==='you'?r.rank-1:all.findIndex(c=>!c.you&&c.name===id);
 if(at<0)return null;
 const person={...all[at],rank:at+1,industry:industryOf(all[at].source)};
 const above=ranked(all[at-1]),below=ranked(all[at+1]);
 const nearby=all.slice(Math.max(0,at-2),at+3).filter(c=>c!==all[at]).map(ranked);
 const richerThan=Math.round(100*(all.length-at-1)/Math.max(1,all.length-1));
 const vsYou=person.you?null:person.worth-worth.total;
 const word=person.source?person.source.toLowerCase():'entertainment';
 const about=person.you
  ?(person.rank===1?`${me} is the richest celebrity in the world, with a fortune of ${worthText(person.worth)} built on music.`
   :person.rank<=LIST_SIZE?`${me} ranks #${person.rank} among the world's richest celebrities, with a fortune of ${worthText(person.worth)} built on music.`
   :`${me} ranks #${person.rank} with ${worthText(person.worth)}, outside the top ${LIST_SIZE}; it takes ${worthText(r.cutoff)} to crack it.`)
  :`${person.name} ranks #${person.rank} among the world's richest celebrities, with an estimated fortune of ${worthText(person.worth)} from ${word}.`;
 return {person,above,below,nearby,richerThan,vsYou,about,worth:person.you?worth:null,ranked:true,onList:person.rank<=LIST_SIZE,cutoff:r.cutoff};
}
