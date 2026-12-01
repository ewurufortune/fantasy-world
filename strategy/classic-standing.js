// Vice City: where your operations stand in the world, week by week. Essential Popstar tells you where your song sits
// on the charts; this is the same feeling for a racket. After every Next Week each of your operations is ranked against
// the city's rival operations of the same kind, and you see the Street Ledger and Top Crews move with it.
//
// The rivals are the Street Ledger's own operators (classic-ledger.js): each of them runs one racket, picked from what
// their crowd does, and how well it does in a week follows the same form (their level, good and bad months, that week's
// luck) the Ledger reads. So "Stringer Belle's card room" has a good month exactly when Stringer climbs the Ledger.
// Nothing is stored for the rivals; only your own ranks are remembered, to show which way you're moving.
import {OPERATORS,formOf,ledgerHash,ledgerUnit,ledgerView,crewsView} from './classic-ledger.js';
import {OPERATION_KINDS,OPERATION_SCALES,fadeOf,PUSH,ensureOps,pushForecast} from './classic-operations.js';

/** What each crowd runs. */
const CROWD_KINDS={cowboys:['drugs','cars','laundering'],street:['drugs','racket','cars'],cooks:['drugs','heist'],north:['gambling','club','laundering'],
 cons:['gambling','laundering','heist'],muscle:['racket','club','heist'],wheels:['cars','drugs','heist']};
/** A rival's weekly take is their kind's base take times this for their grade, times their form. Lands a small-time
 * operation near the bottom of its board, a serious one mid-table and a citywide one in the top few. */
const GRADE_SIZE={D:.6,C:1.5,B:5,A:18,S:45};
/** The noun for one of a kind: "#3 of 11 card rooms". */
export const KIND_NOUN={drugs:['drug operation','drug operations'],club:['nightclub','nightclubs'],racket:['protection racket','protection rackets'],
 cars:['chop shop','chop shops'],gambling:['gambling house','gambling houses'],heist:['heist crew','heist crews'],laundering:['laundering front','laundering fronts']};

/** The city's rival operations, one per operator, each tagged with its kind. */
export const RIVALS=OPERATORS.map(p=>{const kinds=CROWD_KINDS[p.crowd]||['racket'];const kind=kinds[ledgerHash(`${p.id}:racket`)%kinds.length];
 return {id:p.id,name:p.name,grade:p.grade,kind,racket:`${p.name.split(' ')[0]}’s ${KIND_NOUN[kind][0]}`,person:p};});
/** What a rival operation took in game week `w`: the operator's form, and on top of it the racket's own week (a raid
 * next door, a slow weekend, a big night), so places on a board change hands week to week. */
export const rivalTake=(r,w)=>Math.round(OPERATION_KINDS[r.kind].take*GRADE_SIZE[r.grade]*formOf(r.person,w)*(.5+ledgerUnit(`${r.id}:${r.kind}:${w}`))/100)*100;

/** Your operation's take in week `w` (0 if it didn't pay that week). */
const takeIn=(op,w)=>(op.takes||[]).find(t=>t.week===w)?.take||0;
/** Ranks a take among the rivals of a kind in week `w`. Returns the board rows (you included) and your rank. */
export function kindBoard(kind,take,w,you='You'){
 const rows=RIVALS.filter(r=>r.kind===kind).map(r=>({id:r.id,name:r.racket,owner:r.name,take:rivalTake(r,w),you:false}));
 rows.push({id:'player',name:you,owner:you,take,you:true});
 rows.sort((a,b)=>b.take-a.take||(a.you?-1:b.you?1:0));
 return {rows:rows.map((r,i)=>({...r,rank:i+1})),rank:rows.findIndex(r=>r.you)+1,of:rows.length};
}

/** Next Week, after the operations pay and the Ledger is drawn: remembers each running operation's rank. */
export function standingWeek(s,result){
 const w=s.week-1;
 for(const op of ensureOps(s).list){
  const take=takeIn(op,w);if(!take)continue;
  const b=kindBoard(op.kind,take,w);
  (op.ranks??=[]).push({week:w,rank:b.rank,of:b.of});
  op.peak=Math.min(op.peak||99,b.rank);
  if(op.ranks.length>16)op.ranks.splice(0,op.ranks.length-16);
  if(op.takes?.length>16)op.takes.splice(0,op.takes.length-16);
 }
 if(result)result.standing=standingView(s);
}

const pct=(a,b)=>b?Math.round((a-b)/b*100):null;
const usd=n=>'$'+Math.round(n).toLocaleString('en-US');
const ordinal=n=>`#${n}`;

/** One operation's standing for the week just finished: rank among its kind, movement, rivals either side, a verdict
 * and what's driving it. `null` for operations with nothing to say this week. */
export function opStanding(s,op,w=s.week-1){
 const kind=OPERATION_KINDS[op.kind],scale=OPERATION_SCALES[op.scale];if(!kind||!scale)return null;
 const base={id:op.id,name:op.name,kind:op.kind,kindName:kind.name,noun:KIND_NOUN[op.kind],status:op.status,score:!!kind.score};
 const name=s.player?.name||'You';
 if(op.status==='setup'){
  const b=kindBoard(op.kind,op.weekly,w,name);
  return {...base,verdict:'opening',signal:'wait',headline:op.readyWeek-s.week>0?`Opens in ${op.readyWeek-s.week} week${op.readyWeek-s.week===1?'':'s'}.`:'Opens next week.',
   line:`If it comes together, around ${usd(op.weekly)} a week would put it ${ordinal(b.rank)} of ${b.of} ${KIND_NOUN[op.kind][1]} in Vice City.`,
   drivers:[{up:op.odds>=60,text:`${op.odds}% odds it comes together`}],rank:null,projected:b.rank,of:b.of,board:near(b)};
 }
 if(op.status==='busted'&&op.endWeek===s.week)return {...base,verdict:'busted',signal:'bad',headline:'The heat shut it down.',
  line:'It never opened. Nothing you put in comes back.',drivers:[{up:false,text:`It had ${op.odds}% odds`},...(op.crew.length<2?[{up:false,text:'A fuller crew lifts the odds next time'}]:[])],rank:null,of:null,board:[]};
 const take=takeIn(op,w);if(!take)return null;
 const b=kindBoard(op.kind,take,w,name),ranks=op.ranks||[],now=ranks.find(r=>r.week===w),prev=ranks.find(r=>r.week===w-1);
 const rank=now?.rank??b.rank,last=prev?.rank??null,move=last==null?0:last-rank;
 const prevTake=takeIn(op,w-1),change=pct(take,prevTake);
 const above=b.rows[rank-2]||null,below=b.rows[rank]||null;
 // Who you went past, or who went past you, since last week.
 const prevRank=last?new Map(kindBoard(op.kind,prevTake,w-1,name).rows.map(r=>[r.id,r.rank])):null;
 const passed=move>0?b.rows.filter(r=>!r.you&&r.rank>rank&&prevRank.get(r.id)<last).map(r=>r.id):[];
 const passedBy=move<0?b.rows.filter(r=>!r.you&&r.rank<rank&&prevRank.get(r.id)>last).map(r=>r.id):[];
 const nameOf=id=>b.rows.find(r=>r.id===id)?.name;
 const weeksLeft=op.status==='running'?op.runWeeks-op.weeksRun:0,paid=op.takes?.find(t=>t.week===w),luck=paid?.luck??1;
 const share=rank/b.of;
 // The verdict: rising and falling first, then where on the board it sits.
 let verdict,signal,headline;
 if(kind.score){verdict=rank===1?'top':share<=.34?'rising':share>.75?'failing':'holding';signal=share<=.5?'good':share>.75?'bad':'hold';
  headline=rank===1?'The biggest score in the city this week.':share<=.34?`One of the biggest scores in Vice City this week.`:share>.75?'A small score, by this city’s standards.':'A decent night’s work.';}
 else if(rank===1){verdict='top';signal='good';headline=last===1?`Still the top ${kind.name.toLowerCase()} in Vice City.`:`The top ${kind.name.toLowerCase()} in Vice City.`;}
 else if(move>=2||(move>=1&&share<=.5)){verdict='rising';signal='good';headline=`Up ${move} to ${ordinal(rank)}.${passed.length?` Passed ${nameOf(passed[0])}.`:''}`;}
 else if(move<=-2||(move<0&&share>.66)){verdict=share>.75?'failing':'slipping';signal='bad';headline=`Down ${-move} to ${ordinal(rank)}.${passedBy.length?` ${nameOf(passedBy[0])} went past.`:''}`;}
 else if(move<0){verdict='slipping';signal='bad';headline=`Slipped to ${ordinal(rank)}.${passedBy.length?` ${nameOf(passedBy[0])} went past.`:''}`;}
 else if(move>0){verdict='rising';signal='good';headline=`Up to ${ordinal(rank)}.${passed.length?` Passed ${nameOf(passed[0])}.`:''}`;}
 else if(share>.75){verdict='failing';signal='bad';headline=`Stuck near the bottom at ${ordinal(rank)}.`;}
 else if(last==null){verdict=share<=.5?'rising':share>.75?'failing':'holding';signal=share<=.5?'good':share>.75?'bad':'hold';headline=`Opens at ${ordinal(rank)}.`;}
 else{verdict='holding';signal='hold';headline=`Holding at ${ordinal(rank)}.`;}
 if(op.status==='done'&&op.endWeek===s.week)headline+=kind.score?'':' Its last week.';
 // What's driving it.
 const drivers=[];
 if(paid?.pushed)drivers.push({up:true,text:`You pushed it (+${Math.round(PUSH.lift*100)}%)`});
 if(luck>=1.07)drivers.push({up:true,text:`A good week on the street (+${Math.round((luck-1)*100)}%)`});
 else if(luck<=.93)drivers.push({up:false,text:`A slow week on the street (−${Math.round((1-luck)*100)}%)`});
 if(!kind.score&&op.weeksRun>1&&fadeOf(kind)>=.05)drivers.push({up:false,text:kind.style==='hit'?`It’s cooling off like a hit past its peak: ${Math.round(fadeOf(kind)*100)}% less every week`:`The novelty wears off: ${Math.round(fadeOf(kind)*100)}% less every week`});
 const lift=op.crew.length?op.crew.length:0;
 if(lift)drivers.push({up:true,text:`${op.crew.map(c=>c.name.replace(/ “.*”/,'')).join(' and ')} on the crew`});
 else drivers.push({up:false,text:'Running it alone: no crew lifting the take'});
 if(op.scale==='corner'&&share>.5)drivers.push({up:false,text:'Small time: the big players run Serious or Citywide'});
 // Something to push for.
 let push=null;
 if(above&&!kind.score)push={target:above.name,rank:rank-1,gap:above.take-take,text:`${usd(above.take-take)} more a week passes ${above.name} for ${ordinal(rank-1)}.`};
 else if(above)push={target:above.name,rank:rank-1,gap:above.take-take,text:`${usd(above.take-take)} more would have beaten ${above.name}.`};
 const threat=below&&!kind.score&&(take-below.take)/take<.12?{name:below.name,gap:take-below.take,text:`${below.name} is ${usd(take-below.take)} behind you.`}:null;
 // A push (classic-operations.js) is the way to close the gap.
 const canPush=weeksLeft>0&&!kind.score?pushForecast(s,op.id):null;
 if(push&&canPush&&!canPush.pushed&&canPush.gain>=push.gap)push={...push,reachable:true,text:`${push.text} A push could do it.`};
 if(weeksLeft===1)push={...(push||{}),text:`Last week before it winds down.${push?' '+push.text:''}`};
 return {...base,verdict,signal,headline,rank,last,move,of:b.of,weeksRun:op.weeksRun,runWeeks:op.runWeeks,peak:op.peak||rank,take,prevTake,change,weeksLeft,
  line:`${ordinal(rank)} of ${b.of} ${KIND_NOUN[op.kind][1]} in Vice City.`,drivers,push,threat,pushable:!!canPush,board:near(b),
  history:(op.takes||[]).slice(-8).map(t=>({week:t.week,take:t.take,rank:ranks.find(r=>r.week===t.week)?.rank??null}))};
}
/** The rows around you on a kind board: the leader, the two above, you and the one below. */
function near(b){
 const at=b.rank-1,keep=new Set([0,at-2,at-1,at,at+1].filter(i=>i>=0&&i<b.rows.length));
 return [...keep].sort((a,c)=>a-c).map(i=>b.rows[i]);
}

/** The whole week's standing: your Street Ledger and Top Crews ranks with movement, and each operation's standing. */
export function standingView(s){
 const w=s.week-1,ledger=ledgerView(s),crews=crewsView(s);
 const you=ledger.you,cy=crews.you;
 const ledgerAbove=you&&you.rank>1?ledger.rows[you.rank-2]:null;
 const crewAbove=cy&&cy.rank>1?crews.rows[cy.rank-2]:null;
 const move=r=>r&&r.last?r.last-r.rank:null;
 const ops=ensureOps(s).list.map(op=>opStanding(s,op,w)).filter(Boolean)
  .sort((a,b)=>(a.verdict==='opening'?1:0)-(b.verdict==='opening'?1:0)||(a.rank||99)-(b.rank||99));
 return {
  week:w,
  ledger:you?{rank:you.rank,last:you.last,move:move(you),peak:you.peak,moved:ledger.yourMoved,
   push:ledgerAbove?{name:ledgerAbove.name,id:ledgerAbove.id,gap:ledgerAbove.moved-ledger.yourMoved}:null}
   :{rank:null,moved:ledger.yourMoved,cutoff:ledger.cutoff,gap:Math.max(0,ledger.cutoff-ledger.yourMoved)},
  crews:cy?{rank:cy.rank,last:cy.last,move:move(cy),push:crewAbove?{name:crewAbove.name,gap:crewAbove.moved-ledger.yourMoved}:null}
   :{rank:null,cutoff:crews.cutoff,gap:Math.max(0,crews.cutoff-ledger.yourMoved)},
  ops,
 };
}
export const hasStanding=view=>!!view?.ops?.length;
