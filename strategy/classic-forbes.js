// Classic mode: the rich list, ported from Essential Popstar 2.5's Forbes list (src/stats/forbes.js). In Fantasy World it
// is The Ledger of the Realm's Richest, kept at the Citadel in Oldtown: the richest lords, dwarves, wizards and merchants
// of the Realms with you slotted in by your net worth: your gold, everything you own from the market at what you paid,
// and your sigil's shop. Function names keep "forbes" so saves and screens keep working.
import {REALM_RICH_LIST as RICH_LIST} from './classic-data/rich-list.js';
import {brandValuation} from './classic-lifestyle.js';
import {stakesValue} from './classic-legacy.js';

export const LIST_SIZE=100;
export {RICH_LIST};
/** What the list is called and who keeps it, for the screens. */
export const LEDGER={name:"The Ledger of the Realm's Richest",short:'The Ledger',keeper:'Archmaester Ebrose',keeperTitle:'Archmaester Ebrose of the Citadel',place:'the Citadel in Oldtown',youSource:'Deeds and tribute'};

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
 if(r.ranked)all.splice(r.rank-1,0,{name:s.player?.name||'You',worth,source:LEDGER.youSource,you:true});
 return all;
}
/** "1.6B gold", "45M gold", "120K gold", "800 gold". */
export function worthText(n){
 const short=(v,whole)=>{const t=v.toFixed(whole?0:1);return t.endsWith('.0')?t.slice(0,-2):t;};
 if(n<0)return '-'+worthText(-n);
 if(n>=1e9)return `${short(n/1e9,n>=1e10)}B gold`;if(n>=1e6)return `${short(n/1e6,n>=1e8)}M gold`;if(n>=1e4)return `${Math.round(n/1e3)}K gold`;
 return Math.round(n).toLocaleString('en-US')+' gold';
}
/** The list as the app shows it: the top 100 (with you in it if you made it), and the rows around you if you didn't.
 *  Unranked, you're on neither: the rows below the cut are the bottom of the list, the people you're chasing. */
export function forbesList(s){
 const worth=netWorth(s),r=forbesRank(worth.total);
 const all=withYou(s,worth.total,r);
 const onList=r.ranked&&r.rank<=LIST_SIZE,rows=all.slice(0,LIST_SIZE+(onList?1:0)).map((c,i)=>({...c,rank:i+1}));
 const near=onList?[]:(r.ranked?all.slice(Math.max(0,r.rank-3),Math.min(all.length,r.rank+2)):all.slice(-3)).map(c=>({...c,rank:all.indexOf(c)+1}));
 const gap=r.above?Math.max(0,r.above.worth-worth.total):0;
 const summary=!r.ranked?`Archmaester Ebrose hasn't written your name in the Ledger yet. ${r.last.name} is last at #${RICH_LIST.length} with ${worthText(r.last.worth)}, so you need ${worthText(gap+1)} more to get in.`
  :r.rank===1?'You are the richest soul in the Realms. Tywin Lannister himself is chasing you now.'
  :onList?`You're #${r.rank} in the Ledger. ${worthText(gap+1)} more and you pass ${r.above.name}.`
  :`You're #${r.rank}, outside the top ${LIST_SIZE}. Number ${LIST_SIZE} is worth ${worthText(r.cutoff)}, so you need ${worthText(Math.max(0,r.cutoff-worth.total))} more.`;
 return {worth,rank:r.rank,ranked:r.ranked,onList,cutoff:r.cutoff,above:r.above,last:r.last,rows,near,summary};
}

/** The trade the Ledger files a fortune under, from its source of wealth ("Casterly Rock gold mines" files under Mines & Treasure). */
export function industryOf(source){
 const first=String(source||'').split(/,|&| and /)[0].trim().toLowerCase();
 if(!first)return 'Deeds & Renown';
 if(/deed|tribute/.test(first))return 'Deeds & Renown';
 if(/\bwine/.test(first))return 'Inns, Food & Drink';
 if(/gold|mine|silver|iron hills|cave|chest|heirloom/.test(first))return 'Mines & Treasure';
 if(/sorcery|wand|apothecary|magic/.test(first))return 'Magic & Lore';
 if(/smith|forge|armour|silverwork|tailor|robes|weaving|pottery|tannery|candle|quill|dye|wool/.test(first))return 'Smiths & Crafts';
 if(/\bwine|vineyard|cellar|\binn|pony|broomsticks|cauldron|head|bakery|sweet|ice cream|cheese|honey|mushroom|pipe-weed|orchard|farm|harvest|mill|salt|fish/.test(first))return 'Inns, Food & Drink';
 if(/horse|herd/.test(first))return 'Horses & Herds';
 if(/shipbuilding|fleet|galley|harbour|trade|auction|toll|ferry|boat|timber|shop|wheezes|borgin/.test(first))return 'Trade & Shipping';
 if(/ballad|book|prophet|quibbler|history|gift/.test(first))return 'Songs & Letters';
 if(/quidditch|tourney/.test(first))return 'Tourneys & Sport';
 return 'Lands & Lordship';
}
/** One person's page in the Ledger: where they rank, who's either side, and how they compare with you. id is a name, or 'you'. */
export function forbesProfile(s,id){
 const worth=netWorth(s),r=forbesRank(worth.total),me=s.player?.name||'You';
 const all=withYou(s,worth.total,r);
 const ranked=(c)=>c&&{...c,rank:all.indexOf(c)+1};
 if(id==='you'&&!r.ranked){
  // Not on the list: no rank, no neighbours either side, just the bottom of the list you're chasing.
  const person={name:me,worth:worth.total,source:LEDGER.youSource,you:true,rank:null,industry:industryOf(LEDGER.youSource)};
  const above=ranked(all[all.length-1]),nearby=all.slice(-4).map(ranked);
  const about=`${me} isn't in the Ledger yet. You have ${worthText(worth.total)}. To be written in, you need more than ${worthText(r.last.worth)}, what ${r.last.name} is worth at #${all.length}.`;
  return {person,above,below:null,nearby,richerThan:0,vsYou:null,about,worth,ranked:false,onList:false,cutoff:r.cutoff};
 }
 const at=id==='you'?r.rank-1:all.findIndex(c=>!c.you&&c.name===id);
 if(at<0)return null;
 const person={...all[at],rank:at+1,industry:industryOf(all[at].source)};
 const above=ranked(all[at-1]),below=ranked(all[at+1]);
 const nearby=all.slice(Math.max(0,at-2),at+3).filter(c=>c!==all[at]).map(ranked);
 const richerThan=Math.round(100*(all.length-at-1)/Math.max(1,all.length-1));
 const vsYou=person.you?null:person.worth-worth.total;
 const word=person.source?person.source.replace(/^(The|A|Goblin|Gold|Two|Books|Gifts|Ballads|Sorcery|Horse|Shipbuilding|Ice|Fish|Ferry|Eel|Salt|Orchards|Rents|Armour|Elven|Dye|Wool|Pottery|Smithy|Weaving|Candle|Quill|Bakery|River|Iron fleet|Ironwood|Honey|Deeds|Sales)(?=[ ,])/,m=>m.toLowerCase()):'deeds';
 const about=person.you
  ?(person.rank===1?`${me} is the richest soul in the Realms, with ${worthText(person.worth)} won by deeds and tribute.`
   :person.rank<=LIST_SIZE?`${me} is #${person.rank} in the Ledger of the Realm's Richest, with ${worthText(person.worth)} won by deeds and tribute.`
   :`${me} is #${person.rank} with ${worthText(person.worth)}, outside the top ${LIST_SIZE}. You need ${worthText(r.cutoff)} to get into it.`)
  :`${person.name} is #${person.rank} in the Ledger of the Realm's Richest. Archmaester Ebrose puts the fortune at ${worthText(person.worth)}, from ${word}.`;
 return {person,above,below,nearby,richerThan,vsYou,about,worth:person.you?worth:null,ranked:true,onList:person.rank<=LIST_SIZE,cutoff:r.cutoff};
}
