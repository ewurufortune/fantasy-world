// Vice City: the people you can bring on an operation, the way a song brings a producer, a writer and a feature.
// Three jobs: Wheels (gets everyone there and away), Muscle (keeps it calm) and the Fixer (knows who to pay and who to
// ask). Every job is optional: you can always run it yourself.
// `grade` is the tier they work at (D to S): big names only pick up once your Celebrity says you're worth the risk.
// `skill` adds to the odds the operation comes together; `cut` is the share of the take they keep, in percent;
// `fee` is paid up front, in dollars.

export const CREW_ROLES={
 wheels:{name:'Wheels',job:'Driver',blurb:'Gets everyone there, and gets everyone home. A good driver turns a close call into a story.'},
 muscle:{name:'Muscle',job:'Muscle',blurb:'Keeps the room calm without anyone noticing. Fewer surprises, more nights that run long.'},
 fixer:{name:'Fixer',job:'Fixer',blurb:'Knows which door to knock on and which envelope goes with it. Opens bigger money.'},
};

export const CREW=[
 // Wheels
 {id:'tito-reyes',name:'Tito Reyes',role:'wheels',grade:'D',skill:4,cut:6,fee:800,line:'Biscayne Boulevard at two in the morning? I could do it with my eyes closed.'},
 {id:'lourdes-vega',name:'Lourdes “Lulu” Vega',role:'wheels',grade:'C',skill:7,cut:8,fee:4000,line:'I don’t do getaways. I do exits. There’s a difference.'},
 {id:'dante-moreau',name:'Dante Moreau',role:'wheels',grade:'B',skill:10,cut:10,fee:15000,line:'Boat, bike or Testarossa. Tell me the hour and I’ll tell you the route.'},
 {id:'santo-alvarez',name:'Santo Alvarez',role:'wheels',grade:'A',skill:14,cut:12,fee:60000,line:'They still talk about the causeway run. I was there.'},
 // Muscle
 {id:'big-junior',name:'Big Junior',role:'muscle',grade:'D',skill:4,cut:6,fee:700,line:'I stand by the door. People decide to behave.'},
 {id:'nadia-cruz',name:'Nadia Cruz',role:'muscle',grade:'C',skill:7,cut:8,fee:3500,line:'Former bodyguard to a soap star. Nothing surprises me anymore.'},
 {id:'marcus-hale',name:'Marcus Hale',role:'muscle',grade:'B',skill:10,cut:10,fee:14000,line:'I don’t start trouble. I finish conversations.'},
 {id:'the-colonel',name:'The Colonel',role:'muscle',grade:'A',skill:14,cut:12,fee:55000,line:'Nobody remembers my real name. Everyone remembers my rules.'},
 // Fixers
 {id:'rosie-bell',name:'Rosie Bell',role:'fixer',grade:'D',skill:5,cut:7,fee:1000,line:'Coat check girl at three clubs. I hear everything.'},
 {id:'ezra-lyle',name:'Ezra Lyle',role:'fixer',grade:'C',skill:8,cut:9,fee:5000,line:'A permit here, a quiet word there. Paper is my weapon.'},
 {id:'celeste-duval',name:'Celeste Duval',role:'fixer',grade:'B',skill:11,cut:11,fee:18000,line:'I hosted the mayor’s birthday. And his ex-wife’s.'},
 {id:'mr-sol',name:'Mr. Sol',role:'fixer',grade:'S',skill:16,cut:14,fee:120000,line:'You don’t find me. I find you, when you’re ready.'},
];
