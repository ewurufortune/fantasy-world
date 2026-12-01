// Classic mode: listeners come from the player's own fans and buzz,
// never from industry allegiance or supporter counts.
export const isClassic=s=>s?.mode==='classic';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// 0 fans → 0, 10K → about 26, 100K → 50, 1M → 75, 10M → 100.
export function classicFame(fans){return clamp(Math.log10(1+Math.max(0,Number(fans)||0)/1000)/4*100,0,100);}
export function classicAudience(s){const c=s?.classic||{};return clamp(classicFame(c.fans)+clamp(Number(c.hype)||0,0,100)*.25,0,100);}
