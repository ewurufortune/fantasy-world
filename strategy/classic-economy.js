// Classic mode's money curve. The pay and costs in classic-data (copied from Essential Popstar 2.5) were tuned for a
// game where money came fast: an S-list star could net $10M a week from one career action, every week, and reach $1B
// in a year or two. Real careers are slower: a working artist sees their first million after a year or two, $100M
// takes many years at the top, and $1B is a rare, long career.
//
// So the data stays as exported, and Classic reads it through these scales when the module loads:
// - Every amount (pay and cost) is scaled by its tier. Tier 0 (D) is untouched, so the early game isn't starved;
//   the higher the tier, the more the big numbers come down.
// - Paid work at the top tiers needs longer rests: a stadium tour or a film is a big payday, but not a weekly one.
// - Paid work pays by your overall grade too (STANDING_PAY), so money grows as the whole career does.
// - Opportunities are rarer than career actions, so they come down less.
// Spending comes down with pay, so leveling actions that cost money (galas, donations, music videos) stay affordable.

/** Career actions and place actions: pay and cost × this, by tier (D, C, B, A, S). */
export const PAY_SCALE=[1,.3,.1,.05,.04];
/** Opportunities (calls, offers and storyline dates): cash and cost × this, by tier. */
export const OFFER_SCALE=[1,.5,.25,.15,.1];
/** Paid work rests at least this many weeks at each tier before you can do it again. */
export const PAID_REST_WEEKS=[0,0,1,2,3];

/** Paid work also pays by how big a star you are overall (your grade: Unknown, E, D, C, B, A, S), not only by the
 * stat that opened the tier. Renown climbs fastest, so a famous name who isn't yet a celebrity or a polished performer
 * gets booked for the big rooms at a fraction of an S-lister's fee. */
export const STANDING_PAY=[.04,.05,.07,.1,.5,.9,1.6];
/** The small jobs aren't cut: a D-tier gig always pays in full and a C-tier one at least half, so a new career can
 * pay its rent. */
export const STANDING_FLOOR=[1,.5,0,0,0];
const standing=(rank,tier)=>Math.max(STANDING_PAY[Math.max(0,Math.min(STANDING_PAY.length-1,rank))],STANDING_FLOOR[Math.max(0,Math.min(STANDING_FLOOR.length-1,tier))]);
/** What paid work at a tier pays you at your grade, rounded like a price. */
export const standingPay=(pay,gradeRank,tier)=>pay>0?nice(pay*standing(gradeRank,tier)):pay;
/** What paid work costs at your grade: a smaller booking costs less to put on. Unpaid actions keep their price. */
export const standingCost=(cost,pay,gradeRank,tier)=>pay>0&&cost>0?nice(cost*standing(gradeRank,tier)):cost;

/** Two significant figures, so scaled amounts still read like prices ($35,000, not $34,987). */
export function nice(n){
 if(!n)return 0;
 const sign=n<0?-1:1,a=Math.abs(n);
 if(a<100)return sign*Math.max(5,Math.round(a/5)*5);
 const step=10**(Math.floor(Math.log10(a))-1);
 return sign*Math.round(a/step)*step;
}
const scale=(amount,tier,table)=>nice((Number(amount)||0)*table[Math.max(0,Math.min(table.length-1,tier))]);
const SCALED=Symbol('scaled');
const restFloor=(hours,tier)=>Math.max(hours||0,PAID_REST_WEEKS[Math.min(PAID_REST_WEEKS.length-1,tier)]*168);

/** Career actions (the stats panel): each tier's pay, cost and, for paid work, rest. */
export function scaleActions(actions){
 for(const a of actions){
  if(a[SCALED])continue;a[SCALED]=true;
  a.tiers.forEach((t,i)=>{t.pay=scale(t.pay,i,PAY_SCALE);t.cost=scale(t.cost,i,PAY_SCALE);if(t.pay>0)t.restHours=restFloor(t.restHours,i);});
 }
}
/** Place actions (moves): pay and cost per tier. Their rest floor is applied when you do one (moveRestWeeks). */
export function scaleMoves(moves){
 for(const m of moves){
  if(m[SCALED])continue;m[SCALED]=true;
  m.pay=(m.pay||[]).map((x,i)=>scale(x,i,PAY_SCALE));m.cost=(m.cost||[]).map((x,i)=>scale(x,i,PAY_SCALE));
 }
}
/** Opportunities: each tier's cash and cost. */
export function scaleOpportunities(opps){
 for(const o of opps){
  if(o[SCALED])continue;o[SCALED]=true;
  (o.tiers||[]).forEach((t,i)=>{t.cash=scale(t.cash,i,OFFER_SCALE);t.cost=scale(t.cost,i,OFFER_SCALE);});
 }
}
/** Weeks a place action rests: its own rest, or the paid-work floor of the tier you did it at. */
export const moveRestWeeks=(ownWeeks,tier,pay)=>Math.max(ownWeeks,pay>0?PAID_REST_WEEKS[Math.min(PAID_REST_WEEKS.length-1,tier)]:0);

/** The most a share-of-your-cash hit (a tax audit, a theft, a hit to your net worth) can take at each tier (D up to S).
 * Without a ceiling those hits take more the richer you get, which held every career under a few hundred million;
 * with it, the rare long career at the top can still reach $1B. */
export const SHARE_LOSS_CAP=[100000,300000,1000000,2500000,5000000];
export const capShareLoss=(amount,tier)=>Math.min(amount,SHARE_LOSS_CAP[Math.max(0,Math.min(SHARE_LOSS_CAP.length-1,tier))]);
