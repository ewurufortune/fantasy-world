// Maximum per effect, never a sum of owned items. Different effects combine.
export const LUXURY_BONUSES={
 'city-hatch':{community:{people:1}},'executive-sedan':{meet:{chance:5}},
 'roadster':{fraternize:{chance:4}},'grand-tourer':{meet:{chance:5}},
 'chauffeur-saloon':{meet:{chance:5}},'sports-car':{fraternize:{chance:8}},'hypercar':{fraternize:{chance:8}},
 'luxury-suv':{community:{people:2}},'coupe-suv':{community:{people:2}},'three-row-suv':{community:{people:2}},
 'speedboat':{fraternize:{discount:.15}},'cabin-cruiser':{fundraise:{chance:5}},'superyacht':{fundraise:{payout:.2}},
 helicopter:{recruit:{days:1}},'private-jet':{recruit:{days:2}},'flagship-jet':{recruit:{days:2}},
 'starter-home':{rest:{fear:5,enthusiasm:5}},townhouse:{train:{learning:.05}},'waterfront-villa':{train:{learning:.10}}
};
export function luxuryBonuses(s,tactic){const result={};for(const asset of s.luxuryAssets||[])for(const [key,value]of Object.entries(LUXURY_BONUSES[asset.id]?.[tactic]||{}))result[key]=Math.max(result[key]||0,value);return result;}
export function luxuryBonusText(tactic,b){const name={meet:'Talk privately',fraternize:'Hang out',community:'Do a favor',fundraise:'Raise money',recruit:'Recruitment',rest:'Rest',train:'Practice'}[tactic]||tactic;const lines=[];
 if(b.chance)lines.push(`${name}: +${b.chance} percentage points to success (96% maximum).`);
 if(b.people)lines.push(`${name}: ${b.people} fewer people needed (minimum 1).`);
 if(b.discount)lines.push(`${name}: ${Math.round(b.discount*100)}% lower cost.`);
 if(b.payout)lines.push(`${name}: ${Math.round(b.payout*100)}% more cash on success.`);
 if(b.days)lines.push(`${name}: ${b.days} fewer work days (minimum 1 execution day).`);
 if(b.learning)lines.push(`${name}: ${Math.round((.1+b.learning)*100)}% chance per member to learn a new skill or quality.`);
 if(b.fear)lines.push(`Rest: removes ${15+b.fear} fear and restores ${18+(b.enthusiasm||0)} enthusiasm for the coordinator, plus the usual completion bonus.`);
 return lines;}
export function luxuryItemBenefits(id){return Object.entries(LUXURY_BONUSES[id]||{}).flatMap(([t,b])=>luxuryBonusText(t,b));}
