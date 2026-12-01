export const isAudience=e=>!!e&&(e.audience===true||e.id==='public');
export const audienceGroups=s=>s.groups.filter(isAudience);
export const audienceSupport=(s,side='movement')=>{const groups=audienceGroups(s);return groups.length?groups.reduce((n,g)=>n+g[side].legitimacy,0)/groups.length:0;};
// General publicity reaches all audiences. A targeted action also applies its
// target bonus only to the selected segment, using the existing tactic amounts.
export function shiftAudience(s,side,amount){for(const g of audienceGroups(s))g[side].legitimacy=Math.max(0,Math.min(100,g[side].legitimacy+amount));}
