// Classic mode money curve: a bot plays the real game code for N weeks and reports when it first reaches each
// money milestone, and where the money came from.
//
//   node strategy/scripts/money-curve.mjs [weeks=520] [seeds=3]
//
// Two players: "active" takes up to six career actions a week (as many as energy allows), picking the best-paying
// ones it can afford, and books and shows up for every paid offer in the city it's in. "casual" takes one action a
// week and shows up for one offer. Neither buys anything, so this is the fastest money the game allows without
// spending.
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as D from '../classic-drama.js';

export const MILESTONES=[1e5,1e6,1e7,1e8,1e9];

function safely(f){try{return f();}catch{return null;}}

/** Plays one career. Returns {first:{[milestone]:week}, money:[per week], sources:{...}}. */
export function playCareer({seed=1,weeks=520,actionsPerWeek=6,offersPerWeek=99}={}){
 // Popstar's money curve, played where Popstar's actions still live (Vice City switches them off, classic-vice.js).
 const s=C.createClassicGame({name:'Bot',seed,startDate:'2026-01-05T12:00:00Z'});s.star={...(s.star||{}),city:'poppywood'};
 const first={},money=[],sources={actions:0,offers:0,weekly:0,court:0,other:0};
 for(let w=0;w<weeks&&s.status==='active';w++){
  // Court first: a hearing you skip goes against you.
  let mark=s.player.money;
  for(const c of D.cases(s))if(c.live)safely(()=>D.hearing(s,c.key,'court'));
  sources.court+=s.player.money-mark;
  // Offers: say yes to the ones in this city it can afford (a booking you miss ends in court), and show up for
  // the ones that are on this week.
  for(const o of S.awaitingAnswer(s)){
   const here=!S.offerCity(o)||S.offerCity(o)===S.cityOf(s).id;
   safely(()=>here&&o.cost<=s.player.money?S.book(s,o.key):S.pass(s,o.key));
  }
  let shown=0;
  for(const o of S.allOffers(s)){
   if(shown>=offersPerWeek)break;
   const before=s.player.money;
   if(safely(()=>S.showUp(s,o.key,o.place))){sources.offers+=s.player.money-before;shown++;}
  }
  // Anything booked that it couldn't make and runs out this week, it cancels (lighter than not showing up).
  for(const o of S.allOffers(s))if(o.booked&&!o.story&&o.expires<=s.week+1)safely(()=>S.pass(s,o.key));
  // Career actions: the best net pay first, XP-only ones to fill the rest (they level the stats that open tiers). It
  // trains its weakest stat first, and only pays for an action when the cost is small next to its money.
  for(let i=0;i<actionsPerWeek;i++){
   const list=S.careerActions(s).filter(a=>!a.locked&&!a.wait&&s.energy.current>=a.energy&&(a.pay>=a.cost||a.cost<=s.player.money*.02))
    .sort((a,b)=>(b.pay-b.cost)-(a.pay-a.cost)||S.level(s,a.stat)-S.level(s,b.stat)||b.xp-a.xp);
   const a=list[0];if(!a)break;
   const before=s.player.money;
   if(!safely(()=>S.doAction(s,a.id)))break;
   sources.actions+=s.player.money-before;
  }
  const before=s.player.money;
  safely(()=>C.nextWeek(s));
  sources.weekly+=s.player.money-before;
  money.push(s.player.money);
  for(const m of MILESTONES)if(first[m]==null&&s.player.money>=m)first[m]=s.week;
 }
 sources.other=s.player.money-10000-Object.entries(sources).reduce((t,[k,v])=>k==='other'?t:t+v,0);
 return {first,money,sources,final:s.player.money,grade:S.artistGrade(s)};
}

const fmtWeek=w=>w==null?'never':`wk ${w} (${(w/52).toFixed(1)} yr)`;
const fmtMoney=n=>{const a=Math.abs(n),sign=n<0?'-':'';return a>=1e9?`${sign}$${(a/1e9).toFixed(2)}B`:a>=1e6?`${sign}$${(a/1e6).toFixed(1)}M`:a>=1e3?`${sign}$${(a/1e3).toFixed(0)}K`:`${sign}$${Math.round(a)}`;};

if(import.meta.url===`file://${process.argv[1]}`){
 const weeks=Number(process.argv[2])||520,seeds=Number(process.argv[3])||3;
 for(const [label,opts] of [['active',{actionsPerWeek:6}],['casual',{actionsPerWeek:1,offersPerWeek:1}]]){
  console.log(`\n== ${label} player, ${weeks} weeks`);
  for(let seed=1;seed<=seeds;seed++){
   const r=playCareer({seed,weeks,...opts});
   const at=y=>fmtMoney(r.money[Math.min(r.money.length-1,y*52-1)]??r.final);
   console.log(`seed ${seed}: ${MILESTONES.map(m=>`${fmtMoney(m)} ${fmtWeek(r.first[m])}`).join(' · ')}`);
   console.log(`   money at yr1 ${at(1)}, yr2 ${at(2)}, yr3 ${at(3)}, yr5 ${at(5)}, yr10 ${at(10)} · grade ${r.grade} · from actions ${fmtMoney(r.sources.actions)}, offers ${fmtMoney(r.sources.offers)}, weekly (sales, brands, rent, drama) ${fmtMoney(r.sources.weekly)}, court ${fmtMoney(r.sources.court)}, other ${fmtMoney(r.sources.other)}`);
  }
 }
}
