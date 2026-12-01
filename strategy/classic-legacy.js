// Classic mode: the long game. Song placements and soundtracks, investments, selling your catalogue, the Poppywood
// Music Hall of Fame and a museum exhibit of your career (docs/career-paths.md: placements, hall-of-fame, investments).
//
// Placements, soundtracks and investments are opportunities like any other (classic-data/legacy-offers.js): a music
// supervisor or a founder calls at Next Week, and you show up at the Backlot, Starlight Studios or the label.
// - A placement puts a song you already released in a show, ad, game or film: a licensing fee, and the song catches a
//   wave of new listeners (classic-market buzz), however old it is.
// - A soundtrack is a new song written for a film, released the day you record it.
// - An investment costs your stake up front. A couple of months later your business manager calls: someone wants to
//   buy it (sell, or hold for six months and take your chances), or it comes back flat, shrunk or gone.
// The catalogue sale, the Hall of Fame and the exhibit are storylines (classic-stories): a card asks you, saying yes
// books a date, and you have to turn up for it.
// - Your catalogue: the Record Label page values it from what your released songs earned you over the last year. Put it
//   up for sale and an offer comes at Next Week. Sign at the label, and every song in it stops paying you for good.
// - The Hall of Fame needs ten years in music (520 weeks) and a career worth inducting. You choose who inducts you.
// - The exhibit comes after five years and a Platinum record, or soon after you're inducted. You choose its centrepiece.
import {internals as I,suggestSongName} from './classic.js';
import * as Star from './classic-star.js';
import * as Stories from './classic-stories.js';
import {addBuzz,quality,audience,ensurePackageSales} from './classic-market.js';
import {help,hurt,releaseSong} from './classic-drama.js';
import * as Cal from './classic-calendar.js';
import {logPath,featureOn} from './classic-path-log.js';
import {PRODUCTIONS,FILMS,COMPANIES} from './classic-data/legacy-offers.js';

featureOn('placements');featureOn('hall-of-fame');featureOn('investments');

// ---- pacing (weeks) and odds ----
export const SYNC_CHANCE=.06,SYNC_GAP=6,SOUNDTRACK_CHANCE=.035,SOUNDTRACK_GAP=12,INVEST_CHANCE=.06,INVEST_GAP=10,MAX_STAKES=3;
export const HOF_WEEKS=520,HOF_SCORE=12,EXHIBIT_WEEKS=260,ASK_AGAIN=52,CATALOGUE_MIN_SONGS=6,CATALOGUE_TRACK=4,RESELL_WEEKS=104,CATALOGUE_MIN_VALUE=25000;
// A placement's wave of streams: at least this many, or this share of your audience, by tier.
const SYNC_FLOOR=[25e3,150e3,800e3,3e6,10e6],SYNC_SHARE=[.05,.1,.2,.35,.6];
const SOUNDTRACK_FLOOR=[15e3,90e3,500e3,2e6,7e6];
// What a stake does: the odds of each outcome and its multiple of what you paid (or of the buyer's offer, once held).
const STAKE_ODDS=[['boom',.1,3,5],['good',.3,1.3,1.8],['flat',.25,.9,1.1],['sour',.2,.3,.6],['bust',.15,0,0]];
const HOLD_ODDS=[['ipo',.45,1.5,2.5],['settled',.35,.8,1],['crash',.2,.2,.5]];
const NUMBER_WORDS=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen','Twenty'];
const GENRE_WORDS={Pop:'Pop',Rap:'Rap','R&B':'R&B',Country:'Country',Latin:'Latin Music','K-Pop':'K-Pop',Rock:'Rock',Alternative:'Alternative'};
const CATALOGUE_TYPES=['Studio Recording','Album','Video Shoots'];

// ---- state ----
export function ensureLegacy(s){
 const L=s.legacy||(s.legacy={});
 L.placements=L.placements||[];L.investments=L.investments||[];L.used=L.used||[];
 L.catalogue={weeks:[],listed:null,sales:[],cooldown:0,...(L.catalogue||{})};
 L.hof={inducted:null,asked:null,...(L.hof||{})};L.exhibit={opened:null,asked:null,soon:null,...(L.exhibit||{})};
 return L;
}
const kit=()=>Stories.storyKit;
// Everything here rolls its own dice, seeded from the save, so adding these never moves the rest of a seeded game.
function onSide(s,fn){
 const L=ensureLegacy(s),main=s.rng;s.rng=L.dice??((s.rng^0x6c8e9cf5)>>>0);
 try{return fn();}finally{L.dice=s.rng;s.rng=main;}
}
const M=n=>I.money(n);
const nice=n=>n>=1e6?Math.round(n/1e5)*1e5:n>=1e4?Math.round(n/1000)*1000:Math.round(n/50)*50;
const rand=(s,lo,hi)=>lo+I.rng(s)*(hi-lo);
const yearOf=(s,week=s.week)=>new Date(new Date(s.date).getTime()-(s.week-week)*7*864e5).getFullYear();
const mine=s=>(s.packages?.released||[]).filter(p=>p.isPlayerPackage!==false);
const songs=s=>mine(s).filter(p=>p.type==='Studio Recording');
const offerOut=(s,id)=>[...(s.star?.offers||[]),...(s.star?.pending||[])].some(o=>o.id===id);
const opp=id=>Star.opportunity(id);
// These happen in the city you're in: the licence, the studio and the founder's meeting come to you.
const call=(s,id,tier,extra)=>Star.starInternals.callLater(s,Star.starInternals.makeOffer(s,opp(id),Math.max(0,Math.min(4,tier)),`legacy:${id}`,{extra:{city:Star.cityOf(s).id,...extra}}));
/** The song people know you for: your best chart peak, then the most plays. */
function biggestHit(s){
 const list=songs(s);if(!list.length)return null;
 const units=p=>p.sales?.totals?.certUnits||p.totalSales||0;
 return [...list].sort((a,b)=>(a.peakPosition||500)-(b.peakPosition||500)||units(b)-units(a))[0];
}
const firstRelease=s=>[...mine(s)].filter(p=>p.type==='Studio Recording'||p.type==='Album').sort((a,b)=>(a.releaseWeek??0)-(b.releaseWeek??0))[0]||null;
/** Plaques on the wall: Gold counts once, each Platinum once more, Diamond ten. */
function plaques(s){
 let n=0;for(const p of mine(s)){const c=p.sales?.certification;if(!c)continue;n+=c.level==='Gold'?1:c.level==='Platinum'?1+(c.times||1):10+(c.times||1);}
 return n;
}
const platinums=s=>mine(s).filter(p=>p.sales?.certification&&p.sales.certification.level!=='Gold').length;
const numberOnes=s=>mine(s).filter(p=>(p.type==='Studio Recording'||p.type==='Album')&&p.peakPosition===1).length;
/** How strong a case the committee has: plaques, number ones and awards. */
export const legacyScore=s=>plaques(s)+2*numberOnes(s)+2*(s.player?.awards||[]).length;
const placeName=id=>Star.place(id)?.name||id;
const POPPYWOOD_HALL=()=>Star.PLACES.find(p=>p.id==='events')?.name||'The Grand Hall';
const lowerThe=t=>t.replace(/^The /,'the ');

// ---- Next Week ----
/** Runs after the label's week and before calls come in (classic.js nextWeek). */
export function legacyWeek(s,result={}){
 if(!s.star)return result;
 const L=ensureLegacy(s);
 trackCatalogue(s,L,result);
 onSide(s,()=>{rollPlacement(s,L);rollSoundtrack(s,L);rollInvestment(s,L);settleStakes(s,L);startStory(s,L);});
 return result;
}

// ---- song placements ----
function rollPlacement(s,L){
 const list=songs(s);
 if(!list.length||s.week-(L.lastSync??-99)<SYNC_GAP||offerOut(s,'sync-placement'))return;
 if(I.rng(s)>=SYNC_CHANCE+.01*Math.min(5,Math.floor(list.length/3)))return;
 // Music supervisors dig through old records as much as new ones.
 const old=list.filter(p=>(p.weeksOut||0)>=26),song=old.length&&I.rng(s)<.4?I.pick(s,old):I.pick(s,list);
 const tier=Math.min(4,Math.max(0,Star.artistTier(s)+(I.rng(s)<.2?1:0))),prod=I.pick(s,PRODUCTIONS[tier]);
 L.lastSync=s.week;
 call(s,'sync-placement',tier,{song:song.id,production:prod,what:`"${song.name}" in ${prod.line}`,job:`the music supervisor on ${prod.name.replace(/^the /,'')}`,why:syncWhy(s,song,prod)});
}
function syncWhy(s,p,prod){
 const t=`"${p.name}"`,lines={
  show:[`I've had ${t} on repeat in the edit suite all week. It's exactly what our scene needs.`,`Our showrunner heard ${t} on the radio and asked me to find out who sang it.`],
  film:[`Our director put ${t} under the cut as a placeholder, and now nobody wants to replace it.`,`I played ${t} for our director, and she stopped the screening to ask who it was.`],
  ad:[`Our creative team put ${t} under the rough cut, and the client said yes on the spot.`,`We tried forty songs under this ad. ${t} is the only one that worked.`],
  game:[`Our developers have been playing ${t} in the studio for months. They want it in the game.`,`The whole team voted, and ${t} won by a mile.`]}[prod.kind]||[`We need ${t}.`];
 const line=I.pick(s,lines),age=p.weeksOut||0;
 return age>=52?`${line} I know it came out ${age>=104?`${Math.floor(age/52)} years`:'over a year'} ago. A song that good deserves a second life.`:line;
}
function rollSoundtrack(s,L){
 if(Star.artistTier(s)<1||songs(s).length<3||s.week-(L.lastSoundtrack??-99)<SOUNDTRACK_GAP||offerOut(s,'soundtrack-offer'))return;
 if(I.rng(s)>=SOUNDTRACK_CHANCE)return;
 const tier=Star.artistTier(s),f=I.pick(s,FILMS[Math.min(4,tier)]),hit=biggestHit(s);
 L.lastSoundtrack=s.week;
 call(s,'soundtrack-offer',tier,{film:f.film,what:`${f.use} ${f.film}, ${f.about}`,job:`the music supervisor on ${f.film}`,
  why:hit?`Our director listened to "${hit.name}" the whole way through the edit. She doesn't want a song that already exists. She wants a new one, from you.`:'Our director wants a new song for the film, and she wants it from you.'});
}

// ---- investments ----
const STAKE_COST=()=>opp('investment-offer').tiers.map(t=>t.cost);
// Startup stakes are switched off: a cash-in, random-payout offer reads as financial speculation to App Review.
// Stakes already in a save still settle (settleStakes).
const INVESTMENTS_ON=false;
function rollInvestment(s,L){
 if(!INVESTMENTS_ON)return;
 const tier=Star.artistTier(s),costs=STAKE_COST();
 if(tier<1||s.week-(L.lastInvest??-99)<INVEST_GAP||offerOut(s,'investment-offer')||L.investments.length>=MAX_STAKES)return;
 // Founders pitch what you can afford with half your cash, never above your tier.
 let at=-1;for(let i=0;i<=tier;i++)if(costs[i]*2<=s.player.money)at=i;
 if(at<0||I.rng(s)>=INVEST_CHANCE)return;
 const held=new Set([...L.investments.map(x=>x.name),...L.used.slice(-4)]),pool=COMPANIES.filter(c=>!held.has(c.name));
 if(!pool.length)return;
 const c=I.pick(s,pool);L.lastInvest=s.week;
 call(s,'investment-offer',at,{company:c.name,what:`${c.name}, ${c.what}`,job:`the founder of ${c.name}`,why:c.pitch});
}
/** What your open stakes cost you (Forbes counts them at what you paid). */
export const stakesValue=s=>(s.legacy?.investments||[]).reduce((t,x)=>t+(x.paid||0),0);
/** Your open stakes, for the screens: what you paid and roughly when you'll hear. */
export function stakes(s){
 return (s.legacy?.investments||[]).map(x=>({name:x.name,what:x.what,paid:x.paid,week:x.week,offer:x.offer||null,held:!!x.held,weeksLeft:Math.max(0,(x.due??s.week)-s.week)}));
}
function pickOutcome(s,table){let r=I.rng(s);for(const row of table){if(r<row[1])return row;r-=row[1];}return table[table.length-1];}
function settleStakes(s,L){
 for(const x of L.investments.filter(x=>x.due<=s.week&&!x.asking)){
  if(kit().busy(s)){x.due=s.week+1;continue;}
  if(x.held){
   const [kind,,lo,hi]=pickOutcome(s,HOLD_ODDS),payout=nice(x.offer*rand(s,lo,hi));
   closeStake(s,L,x,payout);storyCard(s,'stake',`stake-${kind}`,{...stakeFacts(s,x),payout});continue;
  }
  const [kind,,lo,hi]=pickOutcome(s,STAKE_ODDS),value=nice(x.paid*rand(s,lo,hi));
  if(kind==='boom'||kind==='good'){
   x.asking=true;x.offer=value;
   kit().ask(s,'stake','stake-offer',{stake:x.id,...stakeFacts(s,x),offer:value});continue;
  }
  closeStake(s,L,x,value);storyCard(s,'stake',`stake-${kind}`,{...stakeFacts(s,x),payout:value});
 }
}
function stakeFacts(s,x){return {name:x.name,what:x.what,paid:x.paid,weeks:Math.max(1,s.week-x.week),buyer:x.buyer,win:x.win,sour:x.sour,bust:x.bust,offer:x.offer||0};}
function closeStake(s,L,x,payout){
 L.investments=L.investments.filter(y=>y!==x);L.used.push(x.name);if(L.used.length>8)L.used.shift();
 s.player.money+=payout;
 if(payout>=x.paid*1.25)logPath(s,'investment.won',{company:x.name,paid:x.paid,payout});
}
/** A card that only tells you something, outside any storyline. */
function storyCard(s,id,scene,facts){const st={key:s.star.nextOffer++,id};return kit().card(s,st,scene,facts);}

// ---- showing up (classic-star showUp) ----
/** What a placement, soundtrack or investment does when you show up for it. Returns words for the result, or ''. */
export function shownUp(s,offer){
 if(offer.id==='sync-placement')return onSide(s,()=>placed(s,offer));
 if(offer.id==='soundtrack-offer')return onSide(s,()=>scored(s,offer));
 if(offer.id==='investment-offer')return onSide(s,()=>invested(s,offer));
 return '';
}
function placed(s,offer){
 const L=ensureLegacy(s),prod=offer.production||{kind:'show',name:'the show',scene:'in a key scene'};
 const p=mine(s).find(x=>x.id===offer.song)||biggestHit(s);if(!p)return '';
 ensurePackageSales(s,p);
 const t=Math.min(offer.tier,4),streams=Math.round(Math.max(SYNC_FLOOR[t],audience(s)*SYNC_SHARE[t])*(.5+quality(p)));
 addBuzz(s,p,'tv',streams,`"${p.name}" played in ${prod.name}`);
 L.placements.push({song:p.id,name:p.name,production:prod.name,kind:prod.kind,week:s.week,tier:t});
 logPath(s,'sync.placed',{song:p.id,name:p.name,production:prod.name});
 const airs={show:'The episode airs this week',film:'It hits cinemas this week',ad:'The ad starts running this week',game:'It goes out to players this week'}[prod.kind]||'It comes out this week';
 return `🎬 "${p.name}" plays ${prod.scene}. ${airs}, and new listeners will come looking for the song.`;
}
function scored(s,offer){
 const L=ensureLegacy(s),film=offer.film||'the film',name=suggestSongName(s),title=`${name} (From "${film}")`;
 const p=releaseSong(s,title,60);ensurePackageSales(s,p);
 const t=Math.min(offer.tier,4),streams=Math.round(Math.max(SOUNDTRACK_FLOOR[t],audience(s)*SYNC_SHARE[t]*.8)*(.5+quality(p)));
 addBuzz(s,p,'tv',streams,`On the ${film} soundtrack`);
 L.placements.push({song:p.id,name:title,production:film,kind:'soundtrack',week:s.week,tier:t});
 logPath(s,'sync.placed',{song:p.id,name:title,production:film});
 return `🎞️ "${name}" is finished and out now, on the ${film} soundtrack.`;
}
function invested(s,offer){
 const L=ensureLegacy(s),c=COMPANIES.find(x=>x.name===offer.company)||COMPANIES[0],paid=Star.offerTerms(offer).cost;
 const x={id:`stake${s.nextId++}`,key:offer.key||0,name:c.name,what:c.what,buyer:c.buyer,win:c.win,sour:c.sour,bust:c.bust,paid,week:s.week,due:s.week+8+Math.floor(I.rng(s)*9)};
 L.investments.push(x);
 logPath(s,'investment.made',{company:c.name,paid});
 return `📈 You own a stake in ${c.name} now. Your business manager will call when there's news, usually within a few months.`;
}

// ---- your catalogue ----
const catalogueIncome=(s,result)=>(result.releases||[]).filter(r=>CATALOGUE_TYPES.includes(r.type)).reduce((t,r)=>t+(r.revenue||0),0);
function trackCatalogue(s,L,result){
 if(!result.releases)return;
 L.catalogue.weeks.push(Math.round(catalogueIncome(s,result)));
 if(L.catalogue.weeks.length>52)L.catalogue.weeks.shift();
}
/** Is this release in your catalogue to sell: yours, released, not sold already, and not owned by a label. */
const sellable=p=>CATALOGUE_TYPES.includes(p.type)&&!p.catalog&&p.deal?.masters!=='label';
/** The Record Label page's catalogue panel: what you own, what it earned you over the last year and what it would fetch. */
export function catalogueView(s){
 const L=ensureLegacy(s),C=L.catalogue,own=mine(s).filter(sellable);
 const songCount=own.filter(p=>p.type==='Studio Recording').length,albumCount=own.filter(p=>p.type==='Album').length;
 const labelOwned=mine(s).filter(p=>CATALOGUE_TYPES.includes(p.type)&&!p.catalog&&p.deal?.masters==='label').length;
 // Buyers pay for what the songs earn week in, week out: the lower of the average and the latest week, so a release
 // week's spike doesn't count as a whole year of it.
 const weeks=C.weeks.length,avg=weeks?C.weeks.reduce((a,b)=>a+b,0)/weeks:0,yearly=weeks?Math.round(Math.min(avg,C.weeks[weeks-1])*52):0;
 const hits=own.filter(p=>p.type==='Studio Recording'&&((p.peakPosition||500)<=10||(p.sales?.certification&&p.sales.certification.level!=='Gold'))).length;
 const multiple=10+Math.min(6,hits),value=nice(yearly*multiple);
 const sold=mine(s).filter(p=>p.catalog).length,last=C.sales[C.sales.length-1]||null;
 const busy=Stories.activeStories(s).some(x=>x.id==='catalogue');
 const block=busy?'An offer for your catalogue is on the table. Answer it first.'
  :C.listed!=null?'Your catalogue is out to buyers. Their offer should reach you within a week or two.'
  :songCount<CATALOGUE_MIN_SONGS?`Buyers want at least ${CATALOGUE_MIN_SONGS} songs. You have ${songCount} of your own to sell.`
  :weeks<CATALOGUE_TRACK?`Buyers want to see a few weeks of earnings first. Check back in ${CATALOGUE_TRACK-weeks} week${CATALOGUE_TRACK-weeks===1?'':'s'}.`
  :yearly<=0?'Your songs earned nothing in the last few weeks, so nobody will make an offer.'
  :value<CATALOGUE_MIN_VALUE?`At the rate your songs earn now, about ${M(yearly)} a year, they're worth around ${M(value)}. Buyers don't make offers under ${M(CATALOGUE_MIN_VALUE)}.`
  :last&&s.week-last.week<RESELL_WEEKS?`You sold a catalogue ${s.week-last.week} weeks ago. Buyers will look again after two years.`
  :C.cooldown>s.week?`Buyers passed recently. Try again in ${C.cooldown-s.week} week${C.cooldown-s.week===1?'':'s'}.`:'';
 return {songs:songCount,albums:albumCount,labelOwned,weeks,yearly,multiple,value,hits,sold,lastSale:last,buyer:buyerOf(s).name,canList:!block,block,listed:C.listed};
}
/** Who buys: the label you're signed to, or the label in your city. */
function buyerOf(s){
 const label=s.recordLabel?.contract?.label;
 const name=label||placeName('label');
 return {name,rep:{name:'Simone Hart',tag:`Head of catalogue, ${name}`},yours:!!label};
}
/** Puts your catalogue up for sale. The offer comes at Next Week. */
export function listCatalogue(s){
 I.active(s);Star.ensureStar(s);const v=catalogueView(s);
 if(!v.canList)I.fail(v.block);
 ensureLegacy(s).catalogue.listed=s.week;
 return {text:`Your manager has sent your catalogue to ${v.buyer}: ${v.songs} songs${v.albums?` and ${v.albums} album${v.albums===1?'':'s'}`:''}. Their offer should reach you within a week or two.`};
}
function catalogueOffer(s,L){
 const v=catalogueView(s),b=buyerOf(s),own=mine(s).filter(sellable);
 L.catalogue.listed=null;
 if(v.yearly<=0||!own.length)return false;
 const top=biggestHit(s)&&sellable(biggestHit(s))?biggestHit(s):own.find(p=>p.type==='Studio Recording');
 return kit().ask(s,'catalogue','catalogue-ask',{ids:own.map(p=>p.id),buyer:b.name,rep:b.rep,yours:b.yours,price:v.value,yearly:v.yearly,tracked:v.weeks,multiple:v.multiple,songs:v.songs,albums:v.albums,labelOwned:v.labelOwned,label:s.recordLabel?.contract?.label||null,top:top?.name||''});
}
/** Signing: the songs change hands and the money lands. */
function sellCatalogue(s,st){
 const L=ensureLegacy(s),ids=new Set(st.ids),sold=mine(s).filter(p=>ids.has(p.id)&&sellable(p));
 for(const p of sold)p.catalog={buyer:st.buyer,week:s.week,price:st.price};
 s.player.money+=st.price;
 L.catalogue.sales.push({week:s.week,buyer:st.buyer,price:st.price,count:sold.length});
 logPath(s,'legacy.catalog-sold',{buyer:st.buyer,price:st.price,count:sold.length});
 return sold;
}

// ---- the Hall of Fame and the exhibit ----
/** Who could induct you: your partner or closest friend among the stars, and a legend the committee would ask. */
function inductors(s){
 const circle=Star.circleList(s).filter(c=>c.tie!=='feud'&&Star.celebrity(c.id)&&(c.partner||c.tie==='friends'||c.tie==='dating'));
 const friend=circle[0]?{id:circle[0].id,name:Star.celebrity(circle[0].id).name,grade:Star.celebrity(circle[0].id).grade}:null;
 const legends=Star.STAR.celebrities.filter(c=>c.grade==='S'&&c.roles?.some(r=>r==='singer'||r==='rapper')&&c.id!==friend?.id&&s.star.circle[c.id]?.tie!=='feud');
 const l=legends.length?I.pick(s,legends):null;
 return {friend,legend:l?{id:l.id,name:l.name,grade:l.grade}:null};
}
function careerFacts(s){
 const first=firstRelease(s),hit=biggestHit(s);
 return {first:first?.name||'',firstYear:first?yearOf(s,first.releaseWeek??0):yearOf(s,0),years:Math.max(1,Math.floor(s.week/52)),
  plaques:plaques(s),awards:(s.player?.awards||[]).length,hit:hit?.name||'',peak:hit?.peakPosition<=100?hit.peakPosition:null,hitId:hit?.id||null};
}
const hofReady=(s,L)=>!L.hof.inducted&&s.week>=HOF_WEEKS&&Star.artistTier(s)>=2&&legacyScore(s)>=HOF_SCORE&&(L.hof.asked==null||s.week-L.hof.asked>=ASK_AGAIN);
const exhibitReady=(s,L)=>!L.exhibit.opened&&(L.exhibit.asked==null||s.week-L.exhibit.asked>=ASK_AGAIN)&&mine(s).length>0&&
 ((L.exhibit.soon!=null&&s.week>=L.exhibit.soon)||(s.week>=EXHIBIT_WEEKS&&Star.artistTier(s)>=2&&platinums(s)>=1&&songs(s).length>=8));
function exhibitTitle(s){
 const years=Math.max(1,Math.floor(s.week/52)),count={};for(const p of songs(s))count[p.genre]=(count[p.genre]||0)+1;
 const genre=Object.entries(count).sort((a,b)=>b[1]-a[1])[0]?.[0],word=NUMBER_WORDS[years]||String(years);
 return `${s.player.name}: ${word} Year${years===1?'':'s'} of ${GENRE_WORDS[genre]||'Music'}`;
}
function outfitOf(s){
 const award=(s.player?.awards||[])[0];
 return award?{label:'The look from your first award win',desc:'the look you wore the night you won your first award'}:{label:'Your first stage outfit',desc:'your first stage outfit'};
}
/** One storyline at a time, and never on top of another card. The catalogue offer you asked for comes first. */
function startStory(s,L){
 const K=kit();if(K.busy(s)||s.star.drama?.jail)return;
 if(L.catalogue.listed!=null&&s.week>L.catalogue.listed){catalogueOffer(s,L);return;}
 if(hofReady(s,L)){
  L.hof.asked=s.week;const who=inductors(s),c=careerFacts(s);
  K.ask(s,'hof','hof-ask',{...c,friend:who.friend,legend:who.legend,year:yearOf(s),hall:lowerThe(POPPYWOOD_HALL())});return;
 }
 if(exhibitReady(s,L)){
  L.exhibit.asked=s.week;const c=careerFacts(s),o=outfitOf(s);
  K.ask(s,'exhibit','exhibit-ask',{...c,title:exhibitTitle(s),outfit:o.label,outfitDesc:o.desc,hall:lowerThe(POPPYWOOD_HALL())});
 }
}

// ---- the storylines, as classic-stories plays them ----
const C=(pick,label,kind='yes')=>({pick,label,kind});
/** classic-stories looks these up by storyline id: the card's choices, answering it, its dates and what comes due. */
export const LEGACY_STORIES={
 catalogue:{
  choices:(n)=>n.scene==='catalogue-ask'?[C('sell',`✍️ Sell it for ${M(n.facts.price)}`),C('push',`📈 Ask for ${M(nice(n.facts.price*1.2))}`),C('keep','Keep your songs','no')]:[],
  answer(s,st,pickId,d){
   const K=kit(),L=ensureLegacy(s);
   if(pickId==='keep'){K.drop(s,st.key);L.catalogue.cooldown=s.week+26;d.text=`You told ${st.buyer} your songs aren't for sale. You can put them up again in six months.`;return d;}
   if(pickId==='push'){st.stage='waiting';st.due=s.week+1;st.asked=nice(st.price*1.2);d.text=`📈 You told ${st.buyer} it's ${M(st.asked)} or nothing. They'll answer next week.`;return d;}
   if(pickId!=='sell')I.fail('Unknown answer.');
   st.stage='on';const b=K.book(s,st,'catalogue-signing',st.buyer);
   d.text=`✍️ The papers will be ready at ${lowerThe(K.where(b))}, ${K.when(s,b)}. Sign them in person, or the deal is off.`;return d;
  },
  due:(s,st)=>onSide(s,()=>{
   const K=kit(),hits=Math.min(3,st.multiple-10)*.05;
   if(I.rng(s)<.5+hits){st.price=st.asked;st.stage='on';st.due=null;const b=K.book(s,st,'catalogue-signing',st.buyer);
    K.card(s,st,'catalogue-raised',{buyer:st.buyer,rep:st.rep,price:st.price,at:lowerThe(K.where(b)),when:K.when(s,b)});return;}
   K.drop(s,st.key);ensureLegacy(s).catalogue.cooldown=s.week+26;K.card(s,st,'catalogue-walked',{buyer:st.buyer,rep:st.rep,price:st.price});
  }),
  ignore(s,st){const K=kit();K.drop(s,st.key);ensureLegacy(s).catalogue.cooldown=s.week+13;K.card(s,st,'catalogue-lapsed',{buyer:st.buyer});},
  show(s,st,offer,d){
   const K=kit();K.drop(s,st.key);const sold=sellCatalogue(s,st);
   K.card(s,st,'catalogue-sold',{buyer:st.buyer,price:st.price,count:sold.length,top:st.top});
   d.text=`✍️ Signed. +${M(st.price)}, and ${sold.length} of your releases now pay ${st.buyer}.`;return d;
  },
  miss(s,st){const K=kit();K.drop(s,st.key);ensureLegacy(s).catalogue.cooldown=s.week+52;K.card(s,st,'catalogue-noshow',{buyer:st.buyer,rep:st.rep,at:placeName('label'),lost:hurt(s,[{stat:'fame',amount:.4}]).lost});},
 },
 hof:{
  choices:(n)=>n.scene==='hof-ask'?[...(n.facts.friend?[C('friend',`🤝 Ask ${n.facts.friend.name} to induct you`)]:[]),...(n.facts.legend?[C('legend',`🌟 Ask ${n.facts.legend.name} to induct you`)]:[C('legend','🌟 Let the committee choose')]),C('decline','Turn it down','no')]:[],
  answer(s,st,pickId,d){
   const K=kit();
   if(pickId==='decline'){K.drop(s,st.key);d.text='You thanked the committee and turned the Hall of Fame down. They may ask again next year.';return d;}
   if(pickId!=='friend'&&pickId!=='legend')I.fail('Unknown answer.');
   const who=pickId==='friend'?st.friend:st.legend;if(pickId==='friend'&&!who)I.fail('Unknown answer.');
   st.inductor=who||{name:'the committee chair'};st.stage='on';
   const b=K.book(s,st,'hall-of-fame',st.inductor.name,who);
   d.text=`🏛️ Your induction is at ${lowerThe(POPPYWOOD_HALL())} in Poppywood, ${K.when(s,b)}. ${who?`${who.name} will introduce you.`:'The committee chair will introduce you.'}`;return d;
  },
  ignore(s,st){kit().drop(s,st.key);},
  show(s,st,offer,d){
   const K=kit(),L=ensureLegacy(s);K.drop(s,st.key);
   L.hof.inducted=s.week;L.exhibit.soon=L.exhibit.opened?null:s.week+6;
   s.player.awards.push(`Poppywood Music Hall of Fame - Class of ${st.year}`);
   logPath(s,'legacy.hall-of-fame',{year:st.year,inductor:st.inductor?.name||null});
   const got=help(s,[{stat:'fame',amount:2.5},{stat:'starQuality',amount:2},{stat:'celebrity',amount:1.5}]);
   const hit=mine(s).find(p=>p.id===st.hitId);let streams=0;
   if(hit){ensurePackageSales(s,hit);streams=Math.round(Math.max(5e4,audience(s)*.08));addBuzz(s,hit,'celebrity',streams,'You were inducted into the Hall of Fame');}
   K.card(s,st,'hof-done',{...st,got,streams});return d;
  },
  miss(s,st){const K=kit();K.drop(s,st.key);ensureLegacy(s).hof.asked=s.week+ASK_AGAIN;K.card(s,st,'hof-missed',{inductor:st.inductor,lost:hurt(s,[{stat:'celebrity',amount:2.5},{stat:'fame',amount:1}]).lost});},
 },
 exhibit:{
  choices:(n)=>n.scene==='exhibit-ask'?[C('notebook','📓 Your lyric notebook'),C('outfit',`👗 ${n.facts.outfit}`),C('demo','🎧 Your first demo'),C('no','Keep your life private','no')]:[],
  answer(s,st,pickId,d){
   const K=kit();
   if(pickId==='no'){K.drop(s,st.key);d.text=`You told the curator you'd rather keep your past to yourself. Nothing is booked.`;return d;}
   if(!['notebook','outfit','demo'].includes(pickId))I.fail('Unknown answer.');
   st.piece=pickId;st.stage='on';const b=K.book(s,st,'exhibit-opening',st.title);
   d.text=`🖼️ ${st.title} opens at ${lowerThe(POPPYWOOD_HALL())} in Poppywood, ${K.when(s,b)}. Be there for the opening night.`;return d;
  },
  ignore(s,st){kit().drop(s,st.key);},
  show(s,st,offer,d){
   const K=kit(),L=ensureLegacy(s);K.drop(s,st.key);L.exhibit.opened=s.week;L.exhibit.soon=null;
   logPath(s,'legacy.exhibit',{title:st.title,piece:st.piece});
   const gain={notebook:[{stat:'starQuality',amount:2},{stat:'fame',amount:1}],outfit:[{stat:'celebrity',amount:2},{stat:'fame',amount:1}],demo:[{stat:'fame',amount:2},{stat:'starQuality',amount:1}]}[st.piece]||[{stat:'fame',amount:1.5}];
   K.card(s,st,'exhibit-open',{...st,visitors:['1,200','4,000','11,000','30,000','80,000'][Star.artistTier(s)],got:help(s,gain)});return d;
  },
  miss(s,st){const K=kit();K.drop(s,st.key);ensureLegacy(s).exhibit.asked=s.week+ASK_AGAIN;K.card(s,st,'exhibit-missed',{title:st.title,lost:hurt(s,[{stat:'celebrity',amount:1.5}]).lost});},
 },
 stake:{
  choices:(n)=>n.scene==='stake-offer'?[C('sell',`💰 Sell for ${M(n.facts.offer)}`),C('hold','⏳ Hold on for six months')]:[],
  answer(s,st,pickId,d){
   const K=kit(),L=ensureLegacy(s),x=L.investments.find(y=>y.id===st.stake);K.drop(s,st.key);
   if(!x)I.fail('That\'s in the past now.');
   x.asking=false;
   if(pickId==='hold'){x.held=true;x.due=s.week+20+(x.key%11);d.text=`⏳ You're holding on to your ${x.name} stake. Your business manager will call in about six months.`;return d;}
   if(pickId!=='sell')I.fail('Unknown answer.');
   closeStake(s,L,x,x.offer);d.text=`💰 You sold your ${x.name} stake to ${x.buyer} for ${M(x.offer)}. You paid ${M(x.paid)}.`;return d;
  },
  ignore(s,st){
   const K=kit(),L=ensureLegacy(s),x=L.investments.find(y=>y.id===st.stake);K.drop(s,st.key);if(!x)return;
   closeStake(s,L,x,x.offer);storyCard(s,'stake','stake-auto',{...stakeFacts(s,x)});
  },
 },
};
/** The room each legacy card plays in. */
export const LEGACY_ROOMS={'hof-done':'awards','hof-missed':'awards','exhibit-open':'awards','exhibit-missed':'office'};
export const legacyInternals={plaques,numberOnes,biggestHit,firstRelease,exhibitTitle,inductors,careerFacts,catalogueOffer,sellable};
