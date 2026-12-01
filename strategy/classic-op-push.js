// Vice City: pushing an operation, the way a release is promoted in Essential Popstar (classic-promo.js). Things you do
// around the city get people talking about what you're running, keep the cops looking elsewhere, or bring bigger money
// through the door. Each push lands on one live operation and says exactly what it did:
//  word   more people hear about it: better odds it comes together while it's being set up, a bigger take once it runs
//  heat   the cops look the other way: better odds while it's being set up, an extra week once it runs
//  money  bigger spenders come through: a bigger take once it runs (a little better odds before)
// The first push from an action counts in full, a repeat counts half, and after that it's spent for that operation.
// No imports, so classic-star.js and classic-operations.js can both read it whatever loads first.

/** How much each size of push does: `odds` points while it's being set up, `take` percent on the weekly take once it runs. */
export const PUSH_SIZES={small:{odds:4,take:6},medium:{odds:6,take:10},big:{odds:9,take:16}};
/** The most a push can add up to on one operation. */
export const PUSH_CAPS={odds:92,take:60,weeks:3};

/** Place actions that push an operation. `only`: the action exists to push one, so it only shows while one is live.
 * `kinds`: it only helps those kinds of operation (a drag race moves cars, not a laundering front). No `kinds`: it helps any. */
export const PUSH_MOVES={
 // Actions made for it.
 'vc.oceandrive.flyers':{size:'small',type:'word',only:true},
 'vc.corner.street-team':{size:'medium',type:'word',only:true},
 'vc.neonbar.radio':{size:'medium',type:'word',only:true},
 'vc.club.opening-night':{size:'big',type:'word',only:true},
 'vc.police.look-away':{size:'medium',type:'heat',only:true},
 'vc.hotel.out-of-town':{size:'medium',type:'money',only:true},
 'vc.home.ledger-night':{size:'small',type:'heat',only:true},
 // Everyday actions that happen to suit one kind.
 'vc.club.neon-entrance':{size:'small',type:'word',kinds:['club']},
 'vc.club.vip-booth':{size:'medium',type:'money',kinds:['club']},
 'vc.yacht.bay-cruise':{size:'small',type:'word',kinds:['club']},
 'vc.yacht.deck-party':{size:'medium',type:'word',kinds:['club']},
 'marina.meet-boat':{size:'small',type:'money',kinds:['drugs']},
 'marina.dockmaster':{size:'small',type:'heat',kinds:['drugs']},
 'corner.shift':{size:'small',type:'money',kinds:['drugs']},
 'corner.lookout':{size:'small',type:'heat',kinds:['drugs']},
 'corner.run-off':{size:'small',type:'word',kinds:['drugs','racket']},
 'oceandrive.collect':{size:'medium',type:'money',kinds:['racket']},
 'corner.regulars':{size:'small',type:'word',kinds:['racket','gambling']},
 'carlot.testarossa':{size:'small',type:'word',kinds:['cars']},
 'causeway.drag-race':{size:'small',type:'word',kinds:['cars']},
 'bodyshop.paint-job':{size:'small',type:'money',kinds:['cars']},
 'bodyshop.strip':{size:'small',type:'money',kinds:['cars']},
 'carlot.not-yours':{size:'small',type:'word',kinds:['cars']},
 'wynwood.truckload':{size:'small',type:'money',kinds:['cars','heist']},
 'bodyshop.bays':{size:'small',type:'heat',kinds:['cars']},
 'casino.high-roller':{size:'medium',type:'money',kinds:['gambling']},
 'mansion.cards':{size:'small',type:'word',kinds:['gambling']},
 'corner.dice':{size:'small',type:'word',kinds:['gambling']},
 'neonbar.bet-tv':{size:'small',type:'money',kinds:['gambling']},
 'warehouse.hire':{size:'medium',type:'heat',kinds:['heist']},
 'warehouse.night-watch':{size:'small',type:'heat',kinds:['heist']},
 'bank.banker-lunch':{size:'small',type:'money',kinds:['laundering']},
 'bank.suitcase':{size:'small',type:'heat',kinds:['laundering']},
 'casino.cage':{size:'small',type:'money',kinds:['laundering']},
 'hotel.poolside':{size:'medium',type:'word',kinds:['laundering','gambling']},
 'vc.police.cop-coffee':{size:'small',type:'heat'},
 'vc.home.work-phone':{size:'small',type:'word'},
};
/** Opportunities that push an operation when you show up for them (classic-data/vice-city.js). */
export const PUSH_OFFERS={
 'vc-gazette':{size:'big',type:'word'},
 'vc-radio-spot':{size:'medium',type:'word'},
 'vc-investor':{size:'big',type:'money'},
 'vc-heat-warning':{size:'medium',type:'heat'},
 'vc-grand-opening':{size:'big',type:'word'},
};
export const isPushOnly=id=>!!PUSH_MOVES[id]?.only;

/** One-night scores pay once, so they can't run an extra week (classic-operations.js OPERATION_KINDS score). */
const SCORE_KINDS=new Set(['heist']);
const LEGACY={fence:'cars',dice:'gambling',cards:'gambling',boat:'club',warehouse:'heist',condos:'laundering'};
const liveOps=s=>(s?.ops?.list||[]).map(o=>{if(LEGACY[o.kind])o.kind=LEGACY[o.kind];return o;}).filter(o=>o.status==='setup'||o.status==='running');
/** Whether anything is live to push. */
export const hasLiveOp=s=>liveOps(s).length>0;
/** The operation a push lands on: the newest live one it suits. */
function targetOf(s,p){
 const live=liveOps(s);
 return (p.kinds?live.find(o=>p.kinds.includes(o.kind)):live[0])||null;
}
const pct=n=>`${n>0?'+':''}${n}%`;

/** What a push would do right now: {kind:'op', opId, name, type, odds, take, weeks, spent, effect}, or null when it
 * wouldn't land on anything. */
export function pushFor(s,id,table=PUSH_MOVES){
 const p=table[id];if(!p)return null;
 const op=targetOf(s,p);if(!op)return null;
 const done=op.pushed?.[id]||0,spent=done>=2,share=done?.5:1,sz=PUSH_SIZES[p.size]||PUSH_SIZES.small;
 let odds=0,take=0,weeks=0;
 if(op.status==='setup'){
  odds=Math.round((p.type==='heat'?sz.odds+2:p.type==='money'?sz.odds/2:sz.odds)*share);
  odds=Math.max(0,Math.min(odds,PUSH_CAPS.odds-op.odds));
 }else if(p.type==='heat'&&!done&&(op.extraWeeks||0)<PUSH_CAPS.weeks&&!SCORE_KINDS.has(op.kind))weeks=1;
 else{
  take=Math.round((p.type==='money'?sz.take*1.3:p.type==='heat'?sz.take/3:sz.take)*share);
  take=Math.max(0,Math.min(take,PUSH_CAPS.take-(op.boost||0)));
 }
 const effect=spent?`Done twice already for ${op.name}`:odds?`${pct(odds)} odds ${op.name} comes together`:weeks?`${op.name} runs an extra week`:take?`${pct(take)} on ${op.name}’s weekly take`:`${op.name} can’t go any higher`;
 return {kind:'op',opId:op.id,name:op.name,status:op.status,type:p.type,size:p.size,odds,take,weeks,spent:spent||!(odds||take||weeks),effect};
}

const WORD_LINES={
 word:['Word gets around.','People are talking about it on every corner.','The whole strip knows the name now.'],
 heat:['The cops look the other way.','Nobody downtown is asking questions.','The heat cools off.'],
 money:['Bigger money comes through the door.','Out-of-town wallets start showing up.','The high rollers have heard.'],
};
/** Does the push: marks it on the operation and moves its odds, take or weeks. Returns the result with a `line`. */
export function applyPush(s,id,table=PUSH_MOVES){
 const r=pushFor(s,id,table);if(!r||r.spent)return null;
 const op=liveOps(s).find(o=>o.id===r.opId);
 op.pushed={...(op.pushed||{}),[id]:(op.pushed?.[id]||0)+1};
 op.pushes=(op.pushes||0)+1;
 if(r.odds)op.odds+=r.odds;
 if(r.take)op.boost=(op.boost||0)+r.take;
 if(r.weeks){op.runWeeks+=r.weeks;op.extraWeeks=(op.extraWeeks||0)+r.weeks;}
 const lead=WORD_LINES[r.type][op.pushes%WORD_LINES[r.type].length];
 const line=r.odds?`${lead} ${op.name} is ${op.odds}% likely to come together now (${pct(r.odds)}).`
  :r.weeks?`${lead} ${op.name} gets to run an extra week before it winds down.`
  :`${lead} ${op.name}’s weekly take is up ${r.take}% (${pct(op.boost)} in all).`;
 return {...r,line};
}
