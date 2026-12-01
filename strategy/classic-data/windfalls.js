// Classic mode: the bookings windfall storylines put on your opportunities list (classic-stories, classic-luck).
// Same shape as DRAMA.storyOpportunities. The fee isn't in the tiers: the storyline sets it on the booking (offer.cash),
// as a multiple of what a paid appearance pays at your tier, so it follows the money curve.
const XP=[40,90,180,320,500],GRADES=['D','C','B','A','S'];
const tiers=(name,stat,second)=>GRADES.map((grade,i)=>({name,grade,xp:[{stat,amount:XP[i]},{stat:second,amount:Math.round(XP[i]/5)}],cash:0,cost:0}));
const base={call:'story',leadsTo:[],contacts:[],contactLine:''};
export const WINDFALL_OPPS=[
 {...base,id:'yacht-party',stat:'celebrity',blurb:'A billionaire flies you out to sing on their yacht.',place:'yacht',kit:'sing',caller:'a private events agent',showMinutes:180,tiers:tiers("Sing at {what}'s yacht party",'celebrity','fame')},
 {...base,id:'royal-wedding',stat:'celebrity',blurb:'A royal wedding on Mykonos, and you are the first dance.',place:'jet',kit:'sing',caller:'the palace',showMinutes:240,tiers:tiers('Sing at the royal wedding of {what} on Mykonos','celebrity','fame')},
];
