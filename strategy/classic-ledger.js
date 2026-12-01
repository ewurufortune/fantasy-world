// Vice City's rankings, in place of Popstar's Billboard charts. Two boards, updated every Next Week:
//  · The Street Ledger: the city's top operators by money moved over the last four weeks, you among them once you
//    move enough to make the board.
//  · Top Crews: the city's crews by what their people moved together over the same four weeks, yours among them.
// The Forbes list stays as it is (classic-forbes.js).
// "Money moved" is cash coming in: what actions pay, what opportunities pay when you show up, and what operations take.
// The city's operators are Vice City's people (classic-data/vice-people.js). What each of them moves in a week is worked
// out from who they are (their grade), their own steady level and that week's ups and downs, so it's the same every
// time it's asked and costs nothing to keep.
import {VICE_PEOPLE} from './classic-data/vice-city.js';

export const LEDGER_SIZE=50,CREWS_SIZE=20,WINDOW=4;
/** The crowds who move money. Cops, fixers and the entertainers aren't on the board. */
const OPERATOR_CROWDS=new Set(['cowboys','street','cooks','north','cons','muscle','wheels']);
export const OPERATORS=VICE_PEOPLE.filter(p=>OPERATOR_CROWDS.has(p.crowd));
const BASE={D:2e3,C:8e3,B:3e4,A:12e4,S:4e5};

const hash=t=>{let h=2166136261;for(const ch of String(t))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h;};
const unit=t=>hash(t)/4294967296;
/** How an operator is doing in game week `w`, as a multiplier: their own steady level, their good and bad months and
 * that week's luck. The Street Ledger and the rival operations (classic-standing.js) both read it. */
export function formOf(p,w){
 const level=.55+unit(`${p.id}:level`)*1.05;// their own steady level
 const period=8+hash(`${p.id}:period`)%10,phase=unit(`${p.id}:phase`)*6.283;
 const trend=1+.25*Math.sin(w/period+phase);// good months and bad months
 const week=.7+unit(`${p.id}:${w}`)*.6;// and this week's luck
 return level*trend*week;
}
/** What an operator moves in game week `w`. */
export function movedBy(p,w){return Math.round(BASE[p.grade]*formOf(p,w)/100)*100;}
export {hash as ledgerHash,unit as ledgerUnit};

// ---- the crews ----
// Each crew is a handful of the city's people who work together. Nobody runs the city: these are just crews.
const C=(id,name,keys)=>({id,name,members:keys.map(k=>`vc_${k}`)});
export const CREWS=[
 C('montero','The Montero crew',['tony-montero','manny-riviera','angel-fernandes','chi-chi']),
 C('blanca','Graciela’s people',['graciela-blanca','li-l-ze']),
 C('muchachos','Los Muchachos',['willie-halcon','sal-maguire','jon-robards','mickey-monday']),
 C('island','The island connection',['carlo-lederman','george-junger','alejandro-sosaya']),
 C('barkley','The Barkley organization',['avon-barkley','stringer-belle','snoop-pearsen','bodie-broadis','poot-carr','wallace']),
 C('stanford','The Stanford crew',['marlo-stanford']),
 C('lucius','The Lucius family',['frank-lucius']),
 C('brownlee','The Brownlee crew',['nino-brownlee','ace-bougie']),
 C('stpierre','Phantom’s people',['james-st-pierre','dushawn','ordell-robby']),
 C('whyte','Whyte & Pinkham',['walter-whyte','jesse-pinkham','skylar-whyte','badger','skinny-pete']),
 C('frangi','The Frangi operation',['gus-frangi','mike-ehrmann']),
 C('salamandra','The Salamandras',['tuco-salamandra','lalo-salamandra','hector-the-frog']),
 C('bird','The Birds',['marty-bird','wendy-bird','ruth-langmoore']),
 C('snell','The Snells',['darlene-snell']),
 C('north','The visitors from up north',['vito-corleano','michael-corleoni','tom-hagan','hyman-ruth','moe-green']),
 C('sopranzo','The Sopranzo crew',['tony-sopranzo','silvio-dantay','paulie-cicerone','chrissy-moltisanto','junior-sopranzo']),
 C('hull','The Hull crew',['henry-hull','jimmy-conwell','tommy-devino']),
 C('flamingo','The Flamingo Room crowd',['ace-rothman','nicky-santori','ginger-mckenzie']),
 C('oceano','The Oceano crew',['danny-oceano','rusty-rayne']),
 C('wallis','The Wallis outfit',['marsellus-wallis','jules-winfield','vincent-vegas']),
 C('mcauley','The McAuley crew',['neil-mcauley','the-driver','baby']),
 C('toretti','The Toretti family',['dom-toretti','letty-ortega','brian-oconnell']),
 C('raynes','The Raynes garage',['memphis-raynes','frank-marten']),
 C('waterfront','The waterfront',['johnny-friendley','frank-sobota','nick-sobota','the-bandit']),
 C('snatch','Brick Tap’s boys',['brick-tap','bullet-tooth-toni','hatchet-harold']),
 C('wolfpack','Bellport & partners',['jordan-bellport','gordon-gecko','frank-abagnalo']),
].map(c=>({...c,members:c.members.filter(id=>VICE_PEOPLE.some(p=>p.id===id))})).filter(c=>c.members.length);
const PEOPLE=new Map(VICE_PEOPLE.map(p=>[p.id,p]));

// ---- your money moved ----
export function ensureLedger(s){
 const l=s.ledger=s.ledger||{};
 if(l.started==null)l.started=s.week;
 l.weeks=l.weeks||{};l.years=l.years||{};l.peaks=l.peaks||{};l.onBoard=l.onBoard||{};l.crewPeaks=l.crewPeaks||{};
 return l;
}
const yearOf=s=>new Date(s.date).getUTCFullYear();
/** Counts cash coming in towards the boards. `what` names the payday ("Boat run"), for the Pelicans' Score of the Year. */
export function recordMoved(s,amount,what='',week=s.week){
 if(!(amount>0))return;
 const l=ensureLedger(s),y=yearOf(s);
 l.weeks[week]=(l.weeks[week]||0)+Math.round(amount);
 const yr=l.years[y]||(l.years[y]={moved:0,best:null,start:s.week});
 yr.moved+=Math.round(amount);
 if(what&&(!yr.best||amount>yr.best.amount))yr.best={amount:Math.round(amount),what,week:s.week};
}
/** What you moved over the four weeks up to `w`. */
export function yourMoved(s,w=s.week){const l=ensureLedger(s);let t=0;for(let i=w-WINDOW+1;i<=w;i++)t+=l.weeks[i]||0;return t;}
const npcWindow=(p,w)=>{let t=0;for(let i=w-WINDOW+1;i<=w;i++)t+=movedBy(p,i);return t;};
/** What an operator has moved this year, from the week the year started up to `w`. */
export function npcYear(p,start,w){let t=0;for(let i=start;i<=w;i++)t+=movedBy(p,i);return t;}

// ---- the boards ----
function rankOperators(s,w){
 const name=s.player?.name||'You';
 const rows=OPERATORS.map(p=>({id:p.id,name:p.name,grade:p.grade,crowd:p.crowd,moved:npcWindow(p,w),you:false}));
 const mine=yourMoved(s,w);
 if(mine>0)rows.push({id:'player',name,grade:null,crowd:null,moved:mine,you:true});
 return rows.sort((a,b)=>b.moved-a.moved);
}
function rankCrews(s,w){
 const rows=CREWS.map(c=>({id:c.id,name:c.name,members:c.members.map(id=>PEOPLE.get(id).name),lead:c.members[0],moved:c.members.reduce((t,id)=>t+npcWindow(PEOPLE.get(id),w),0),you:false}));
 const mine=yourMoved(s,w);
 if(mine>0)rows.push({id:'player',name:`${s.player?.name||'Your'}’s crew`,members:[s.player?.name||'You'],lead:null,moved:mine,you:true});
 return rows.sort((a,b)=>b.moved-a.moved);
}
/** Next Week: the boards are drawn for the week just finished. Remembers each name's best rank and weeks on the board. */
export function ledgerWeek(s,result){
 const l=ensureLedger(s),w=s.week-1;
 const ops=rankOperators(s,w).slice(0,LEDGER_SIZE),crews=rankCrews(s,w).slice(0,CREWS_SIZE);
 const last=l.chart?.week===w-1?l.chart:null;
 for(const [i,r] of ops.entries()){l.peaks[r.id]=Math.min(l.peaks[r.id]||99,i+1);l.onBoard[r.id]=(l.onBoard[r.id]||0)+1;}
 for(const [i,r] of crews.entries())l.crewPeaks[r.id]=Math.min(l.crewPeaks[r.id]||99,i+1);
 l.chart={week:w,ops:ops.map(r=>r.id),crews:crews.map(r=>r.id),prevOps:last?.ops||[],prevCrews:last?.crews||[]};
 const at=ops.findIndex(r=>r.you);
 if(at>=0&&result){const before=last?.ops.indexOf('player');result.ledger={rank:at+1,last:before>=0?before+1:null};}
 // Old weeks drop off once nothing reads them (the boards look back four weeks, the Pelicans a year).
 for(const k of Object.keys(l.weeks))if(+k<s.week-60)delete l.weeks[k];
}
const move=(id,prev,rank)=>{const i=prev.indexOf(id);return i<0?'new':i+1===rank?'same':i+1>rank?'up':'down';};
/** The Street Ledger as the app shows it. */
export function ledgerView(s){
 const l=ensureLedger(s),w=l.chart?.week??s.week-1,prev=l.chart?.prevOps||[];
 const rows=rankOperators(s,w).slice(0,LEDGER_SIZE).map((r,i)=>({...r,rank:i+1,last:prev.indexOf(r.id)+1||null,move:move(r.id,prev,i+1),peak:Math.min(l.peaks[r.id]||i+1,i+1),weeks:l.onBoard[r.id]||1}));
 const you=rows.find(r=>r.you)||null,cutoff=rows[rows.length-1]?.moved||0;
 return {week:w,rows,you,yourMoved:yourMoved(s,w),cutoff};
}
/** Top Crews as the app shows it. */
export function crewsView(s){
 const l=ensureLedger(s),w=l.chart?.week??s.week-1,prev=l.chart?.prevCrews||[];
 const rows=rankCrews(s,w).slice(0,CREWS_SIZE).map((r,i)=>({...r,rank:i+1,last:prev.indexOf(r.id)+1||null,move:move(r.id,prev,i+1),peak:Math.min(l.crewPeaks[r.id]||i+1,i+1)}));
 return {week:w,rows,you:rows.find(r=>r.you)||null,cutoff:rows[rows.length-1]?.moved||0};
}
export const person=id=>PEOPLE.get(id)||null;
