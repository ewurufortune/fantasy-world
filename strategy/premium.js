// Strategy Mode is a Premium mode, so its old Premium perks are now optional boosts the player picks when starting a
// new game. They live in the save (s.boosts). Saves made before boosts existed keep the old rule: on while Premium is.
// Membership is hydrated from the device entitlement cache, never trusted from a career save.
export const PREMIUM_BENEFITS={crewBonus:25,successBonus:10,recruitmentMultiplier:.75,weeklyConnectionIncome:14};
export const STRATEGY_BOOSTS=[
 {id:'income',name:'Connection income',description:'+$14K added to your weekly income from connections.'},
 {id:'crew',name:'Bigger crew',description:'+25 Crew.'},
 {id:'odds',name:'Better odds',description:'+10 percentage points to tactic success chance.'},
 {id:'recruit',name:'Faster recruitment',description:'Recruitment prep and execution take 25% fewer days.'},
];
export function premiumActive(s,now=Date.now()){return Number.isFinite(s?.membership?.expiresAt)&&s.membership.expiresAt>now;}
export function boostOn(s,id){return Array.isArray(s?.boosts)?s.boosts.includes(id):premiumActive(s);}
export function chosenBoosts(list){return STRATEGY_BOOSTS.filter(b=>Array.isArray(list)&&list.includes(b.id)).map(b=>b.id);}
export function crewPeople(s){const base=s.groups.filter(g=>g.side==='movement').reduce((n,g)=>n+g.people,0);return boostOn(s,'crew')?base+PREMIUM_BENEFITS.crewBonus:base;}
export function recruitmentWork(s,days){return boostOn(s,'recruit')?Math.max(1,Math.ceil(days*PREMIUM_BENEFITS.recruitmentMultiplier)):days;}
