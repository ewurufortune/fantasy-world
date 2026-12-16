// Vice City: operations, the city's answer to making records. Booking one works like booking a studio session
// (classic-studio.js): pick what kind of operation and how big, bring a crew the way a song brings a producer, a
// writer and a feature (or run it yourself), see the forecast, then one call pays, spends energy and sets it up.
// After its setup weeks it either comes together or the heat shuts it down. One that comes together pays you a take
// every Next Week until it winds down; one-off scores pay once, big. Your crew keeps their cut, as a hire keeps royalty.
// The stats don't change: Renown, Patronage and Gracefulness, from classic-star.js. Renown opens the bigger scales,
// Patronage decides who picks up your call, Gracefulness lifts the odds.
import {internals as I} from './classic.js';
import {level,starInternals} from './classic-star.js';
import {mail} from './classic-career.js';
import {recordMoved} from './classic-ledger.js';
import {CREW,CREW_ROLES} from './classic-data/crew.js';
export {CREW,CREW_ROLES};

const fail=m=>{throw new Error(m);};
const usd=n=>'$'+Math.round(n).toLocaleString('en-US');
const lv=(s,stat)=>s.star?.xp?level(s,stat):1;

// ---------- what you can run ----------
/** Operation kinds, the genres of Vice City. `take` is a week's base take at the smallest scale; `weeks` how long it
 * runs once it's up; `risk` takes away from the odds; `score` kinds pay once instead of weekly; `favors` is the crew
 * job that matters most to it (+5 to the odds when that seat is filled). `stat` earns the XP. */
export const OPERATION_KINDS={
 // The rackets every crime story is built on: Scarface and Narcos, Goodfellas, Heat, Casino, and every Vice City
 // that came after. Small hustles (a dice game, a fence, a boat party) live inside these now, not beside them.
 drugs:{name:'Drug trade',emoji:'❄️',take:5600,style:'hit',fade:.14,weeks:6,risk:14,favors:'wheels',stat:'fame',blurb:'Product comes in by boat at night and goes out through every corner in the city. The biggest money there is, and the most heat.'},
 club:{name:'Nightclub',emoji:'🪩',take:2400,style:'hit',fade:.1,weeks:8,risk:0,favors:'muscle',stat:'celebrity',blurb:'Run a South Beach club: the door, the bottles, the back office. Steady money every weekend, and the perfect front.'},
 racket:{name:'Protection racket',emoji:'🤝',take:1400,style:'steady',fade:.02,weeks:10,risk:4,favors:'muscle',stat:'fame',blurb:'Every shop and bar on the block pays to stay safe, and the ones who borrow from you pay interest on top. Slow, steady, feared.'},
 cars:{name:'Chop shop',emoji:'🏎️',take:4800,style:'hit',fade:.14,weeks:6,risk:12,favors:'wheels',stat:'fame',blurb:'Stolen cars come in the back of the body shop and leave in pieces, or on a freighter out of the port. Fast money, fast questions.'},
 gambling:{name:'Gambling house',emoji:'🃏',take:2600,style:'steady',fade:.05,weeks:7,risk:8,favors:'fixer',stat:'starQuality',blurb:'Back-room card tables, dice and a book on every game in town. The house always wins, if the house stays quiet.'},
 heist:{name:'Heist',emoji:'💰',take:16000,style:'score',fade:0,weeks:1,risk:18,favors:'muscle',stat:'fame',score:true,blurb:'An armoured truck, a jewellery store or a bank vault. One night, one big score, then you were never there.'},
 laundering:{name:'Laundering front',emoji:'🧺',take:1200,style:'steady',fade:.02,weeks:12,risk:-6,favors:'fixer',stat:'fame',blurb:'Car washes, condos and a restaurant nobody eats at. Dirty money goes in, clean money comes out. Slow, safe, respectable.'},
};
/** Scales, the studio rooms of Vice City. Bigger ones cost more, take longer to set up, pay far more and open with Renown. */
export const OPERATION_SCALES={
 corner:{name:'Small time',cost:3000,weeks:1,mult:1,odds:6,fame:1,xp:25,blurb:'A few friends and a good idea. Nobody’s watching yet.'},
 serious:{name:'Serious money',cost:35000,weeks:2,mult:7,odds:0,fame:3,xp:70,blurb:'Real backers, real payroll. People start to notice your name.'},
 citywide:{name:'Citywide',cost:220000,weeks:3,mult:30,odds:-8,fame:5,xp:180,blurb:'Your name on every corner from the causeway to the Keys.'},
};
export const OPERATION_ENERGY=20,CREW_ENERGY=5;
/** The odds can never be certain or hopeless. */
export const ODDS={base:50,min:15,max:92,favored:5,starQuality:2};
/** A take fades by this share every week it runs, as a song's sales fall off, unless the kind sets its own `fade`.
 * Hits (`style:'hit'`) open big and fall off fast, like a single: a load lands, sells through and runs dry, and you go
 * looking for the next one. Steady kinds barely fade and run for months. A score pays once. */
export const TAKE_FADE=.08;
export const fadeOf=kind=>kind?.fade??TAKE_FADE;
/** How each style plays, for the booking screen. */
export const STYLE_LABEL={hit:'Hit: opens big, burns out fast',steady:'Steady: slow money for months',score:'Score: one night, paid once'};
/** Patronage level each crew grade needs before they pick up. */
export const CREW_GRADE_LEVEL={D:1,C:2,B:4,A:6,S:8};
export const scaleLocked=(s,id)=>{const r=OPERATION_SCALES[id];return r&&lv(s,'fame')<r.fame?`Needs Renown level ${r.fame}`:null;};

// ---------- the crew ----------
/** Saves from before the operations were cut to the serious ones: what each old kind became. */
export const LEGACY_KINDS={fence:'cars',dice:'gambling',cards:'gambling',boat:'club',warehouse:'heist',condos:'laundering'};
export function ensureOps(s){s.ops??={list:[],nextId:1};s.ops.list??=[];s.ops.nextId??=1;
 for(const o of s.ops.list)if(LEGACY_KINDS[o.kind])o.kind=LEGACY_KINDS[o.kind];
 return s.ops;}
/** Crew members busy on another operation that hasn't finished. */
const busyCrew=s=>new Set(ensureOps(s).list.filter(o=>o.status==='setup'||o.status==='running').flatMap(o=>o.crew.map(c=>c.id)));
/** Whether someone picks up. Higher grades want a bigger Patronage: they need to know your name is worth it. */
export function crewReason(s,c){
 if(busyCrew(s).has(c.id))return 'On another operation right now.';
 const need=CREW_GRADE_LEVEL[c.grade]||1;
 return lv(s,'celebrity')<need?`Won’t pick up yet. Needs Patronage level ${need}.`:null;
}
/** People you could bring for a job, with their fee, cut and whether they'd say yes. */
export function crewChoices(s,role){
 return CREW.filter(c=>c.role===role).map(c=>({...c,reason:crewReason(s,c)})).sort((a,b)=>(a.reason?1:0)-(b.reason?1:0)||b.skill-a.skill);
}
function recruit(s,role,id){
 if(id==null||id==='')return null;
 const c=CREW.find(x=>x.id===id)||fail('That person isn’t around anymore.');
 if(c.role!==role)fail(`${c.name} doesn’t do that job.`);
 const reason=crewReason(s,c);if(reason)fail(`${c.name}: ${reason}`);
 return c;
}

// ---------- Start an operation ----------
function opPlan(s,d){
 ensureOps(s);
 const kind=OPERATION_KINDS[d.kind],scale=OPERATION_SCALES[d.scale],name=String(d.name||'').trim();
 const crew=[recruit(s,'wheels',d.wheelsId),recruit(s,'muscle',d.muscleId),recruit(s,'fixer',d.fixerId)].filter(Boolean);
 const favored=!!kind&&crew.some(c=>c.role===kind.favors);
 const sq=(lv(s,'starQuality')-1)*ODDS.starQuality;
 const odds=Math.round(Math.max(ODDS.min,Math.min(ODDS.max,ODDS.base+(scale?.odds||0)-(kind?.risk||0)+crew.reduce((t,c)=>t+c.skill,0)+(favored?ODDS.favored:0)+sq)));
 const cuts=crew.reduce((t,c)=>t+c.cut,0),keep=100-cuts;
 // The take before cuts: the crew make it bigger (each skill point is 2%), you keep `keep` percent of it.
 const lift=1+crew.reduce((t,c)=>t+c.skill,0)*.02;
 const weekly=kind&&scale?Math.round(kind.take*scale.mult*lift*keep/100):0;
 const total=kind?.score?weekly:Math.round([...Array(kind?.weeks||0)].reduce((t,_,i)=>t+weekly*(1-fadeOf(kind))**i,0));
 const cost=(scale?.cost||0)+crew.reduce((t,c)=>t+c.fee,0),energy=OPERATION_ENERGY+crew.length*CREW_ENERGY;
 const error=!name?'Name the operation.':!kind?'Choose what you’re running.':!scale?'Choose how big.':scaleLocked(s,d.scale)||(s.player.money<cost?`You need ${usd(cost)}.`:s.energy.current<energy?`Not enough energy. You need ${energy}.`:null);
 return {error,name,kind,scale,crew,favored,odds,cuts,keep,weekly,total,cost,energy,setupWeeks:scale?.weeks||1,runWeeks:kind?.score?1:(kind?.weeks||0)};
}
export function operationForecast(s,d){
 try{const p=opPlan(s,d);return {...p,crew:p.crew.map(c=>({id:c.id,name:c.name,role:c.role,fee:c.fee,cut:c.cut,skill:c.skill}))};}
 catch(e){return {error:String(e?.message||e),crew:[],odds:0,cuts:0,keep:100,weekly:0,total:0,cost:0,energy:0,setupWeeks:0,runWeeks:0,favored:false};}
}
export function startOperation(s,d){
 const p=opPlan(s,d);if(p.error)fail(p.error);
 s.player.money-=p.cost;s.energy.current-=p.energy;
 const ops=ensureOps(s);
 const op={id:`op${ops.nextId++}`,name:p.name,kind:d.kind,scale:d.scale,crew:p.crew.map(c=>({id:c.id,name:c.name,role:c.role,cut:c.cut})),
  odds:p.odds,keep:p.keep,weekly:p.weekly,cost:p.cost,startWeek:s.week,readyWeek:s.week+p.setupWeeks,runWeeks:p.runWeeks,weeksRun:0,earned:0,status:'setup'};
 ops.list.unshift(op);
 I.note(s,`You set ${op.name} in motion${op.crew.length?` with ${op.crew.map(c=>c.name).join(', ')}`:', on your own'}.`);
 return op;
}
/** Walk away from an operation that's still being set up or running. Nothing spent comes back. */
export function shutDown(s,id){
 const op=ensureOps(s).list.find(o=>o.id===id)||fail('No such operation.');
 if(op.status!=='setup'&&op.status!=='running')fail(`${op.name} is already over.`);
 op.status='closed';op.endWeek=s.week;I.note(s,`You shut ${op.name} down.`);
 return op;
}

// ---------- Push it ----------
/** Pushing a running operation for a week: more hands, more hours, more noise. It costs cash and energy now and lifts
 * next Next Week's take by PUSH.lift, once. It's how you climb past the rival above you (classic-standing.js). */
export const PUSH={lift:.35,energy:10,share:.4,min:500};
export function pushForecast(s,id){
 const op=ensureOps(s).list.find(o=>o.id===id);
 if(!op||op.status!=='running')return {error:'Only a running operation can be pushed.',cost:0,energy:PUSH.energy,gain:0};
 const kind=OPERATION_KINDS[op.kind];
 const cost=Math.max(PUSH.min,Math.round(op.weekly*PUSH.share/100)*100),gain=Math.round(op.weekly*(1-fadeOf(kind))**op.weeksRun*PUSH.lift);
 const error=kind?.score?'A one-night score can’t be pushed.':op.pushWeek===s.week?'Already pushed this week.':s.player.money<cost?`You need ${usd(cost)}.`:s.energy.current<PUSH.energy?`Not enough energy. You need ${PUSH.energy}.`:null;
 return {error,cost,energy:PUSH.energy,gain,pushed:op.pushWeek===s.week};
}
export function pushOperation(s,id){
 const f=pushForecast(s,id);if(f.error)fail(f.error);
 const op=ensureOps(s).list.find(o=>o.id===id);
 s.player.money-=f.cost;s.energy.current-=f.energy;op.pushWeek=s.week;
 I.note(s,`You pushed ${op.name} for the week.`);
 return op;
}

// ---------- Next Week ----------
/** Called from classic.js nextWeek: operations come together or don't, then running ones pay. */
export function operationsWeek(s,result){
 const ops=ensureOps(s),log=[];let income=0;
 for(const op of ops.list){
  const kind=OPERATION_KINDS[op.kind],scale=OPERATION_SCALES[op.scale];if(!kind||!scale)continue;
  if(op.status==='setup'&&s.week>=op.readyWeek){
   if(I.rng(s)*100<op.odds){
    op.status='running';
    const ups=starInternals.addXp(s,{[kind.stat]:scale.xp,fame:kind.stat==='fame'?0:Math.round(scale.xp/2)});
    log.push({id:op.id,name:op.name,event:'live',ups});
    mail(s,op.crew[0]?.name||'Your phone',`${op.name} is live`,`It came together. ${kind.score?'Tonight is the night.':`Expect around ${usd(op.weekly)} a week for you, after the crew’s cut.`}`);
   }else{
    op.status='busted';op.endWeek=s.week;
    log.push({id:op.id,name:op.name,event:'busted'});
    mail(s,'A friend downtown',`${op.name} is off`,'Somebody talked, or somebody noticed. The heat came down before it opened. Lay low, then try again with a better crew.');
    continue;
   }
  }
  if(op.status!=='running')continue;
  // Pushes around the city (classic-op-push.js) add to the take on top of what the crew brings.
  const luck=.85+I.rng(s)*.3,pushed=op.pushWeek===s.week-1,take=Math.round(op.weekly*(1+(op.boost||0)/100)*(1-fadeOf(kind))**op.weeksRun*luck*(pushed?1+PUSH.lift:1));
  op.weeksRun++;op.earned+=take;income+=take;
  // It counts towards the week just finished, the one the Street Ledger draws tonight, so your standing moves with it.
  recordMoved(s,take,op.name,s.week-1);
  (op.takes??=[]).push({week:s.week-1,take,luck:Math.round(luck*100)/100,...(pushed?{pushed:true}:{})});
  log.push({id:op.id,name:op.name,event:'paid',amount:take});
  if(op.weeksRun>=op.runWeeks){op.status='done';op.endWeek=s.week;log.push({id:op.id,name:op.name,event:'done',earned:op.earned});}
 }
 s.player.money+=income;
 if(result){result.operations=log;result.operationsIncome=income;}
 return log;
}

// ---------- reading ----------
export const STATUS_LABEL={setup:'Setting up',running:'Running',done:'Wrapped',busted:'Shut down by the heat',closed:'Walked away'};
export function operationView(s,op){
 const kind=OPERATION_KINDS[op.kind],scale=OPERATION_SCALES[op.scale];
 return {...op,kindName:kind?.name,emoji:kind?.emoji,style:kind?.style,styleLabel:STYLE_LABEL[kind?.style],scaleName:scale?.name,statusLabel:STATUS_LABEL[op.status],
  weeksToReady:op.status==='setup'?Math.max(0,op.readyWeek-s.week):0,weeksLeft:op.status==='running'?op.runWeeks-op.weeksRun:0,
  boost:op.boost||0,pushes:op.pushes||0,extraWeeks:op.extraWeeks||0};
}
export function operationsView(s){
 const ops=ensureOps(s).list.map(o=>operationView(s,o));
 return {active:ops.filter(o=>o.status==='setup'||o.status==='running'),past:ops.filter(o=>o.status!=='setup'&&o.status!=='running'),
  earned:ops.reduce((t,o)=>t+o.earned,0)};
}
const NAMES=['Neon Tide','Pastel Sunday','Ocean Avenue','Midnight Palms','Flamingo Run','Coral Gables','Velvet Rope','Night Heron','Collins After Dark','Little Havana Hours','Bayside Glow','Palm Shadow'];
export function suggestName(s){const used=new Set(ensureOps(s).list.map(o=>o.name));const free=NAMES.filter(n=>!used.has(n));return I.pick(s,free.length?free:NAMES);}
