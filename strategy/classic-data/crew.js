// Fantasy World (seeded from Vice City): the people you can bring on a venture, the way a song brings a producer, a
// writer and a feature. Three jobs: the Outrider (gets everyone there and away), the Sword-arm (keeps it calm) and the
// Go-between (knows who to pay and who to ask). Every job is optional: you can always run it yourself.
// Ids keep Vice City's names so saves and portraits (src/classic/vice/art.ts crew.<id>) still line up.
// `grade` is the tier they work at (D to S): big names only pick up once your Patronage says you're worth the risk.
// `skill` adds to the odds the venture comes together; `cut` is the share of the take they keep, in percent;
// `fee` is paid up front, in gold.

export const CREW_ROLES={
 wheels:{name:'Outrider',job:'Rider',blurb:'Gets everyone there, and gets everyone home. A good rider turns a close call into a song.'},
 muscle:{name:'Sword-arm',job:'Guard',blurb:'Keeps the hall calm without anyone noticing. Fewer surprises, more nights that run long.'},
 fixer:{name:'Go-between',job:'Go-between',blurb:'Knows which door to knock on and which purse goes with it. Opens bigger gold.'},
};

export const CREW=[
 // Outriders
 {id:'tito-reyes',name:'Tam Ferny',role:'wheels',grade:'D',skill:4,cut:6,fee:800,line:'The East Road at two in the morning? I could ride it with my eyes shut.'},
 {id:'lourdes-vega',name:'Lise “Lark” Vane',role:'wheels',grade:'C',skill:7,cut:8,fee:4000,line:'I don’t do running away. I do leaving. There’s a difference.'},
 {id:'dante-moreau',name:'Dain Morrow',role:'wheels',grade:'B',skill:10,cut:10,fee:15000,line:'Horse, cart or ferry. Tell me the hour and I’ll tell you the road.'},
 {id:'santo-alvarez',name:'Sander of Rohan',role:'wheels',grade:'A',skill:14,cut:12,fee:60000,line:'They still sing about the ride from Edoras to the Fords of Isen. I was there.'},
 // Sword-arms
 {id:'big-junior',name:'Big Hamfast',role:'muscle',grade:'D',skill:4,cut:6,fee:700,line:'I stand by the door. People decide to behave.'},
 {id:'nadia-cruz',name:'Nell Crane',role:'muscle',grade:'C',skill:7,cut:8,fee:3500,line:'Guarded a Lannister cousin for two years. Nothing surprises me anymore.'},
 {id:'marcus-hale',name:'Marten Hale',role:'muscle',grade:'B',skill:10,cut:10,fee:14000,line:'I don’t start fights. I finish arguments.'},
 {id:'the-colonel',name:'The Old Captain',role:'muscle',grade:'A',skill:14,cut:12,fee:55000,line:'Nobody remembers my real name. Everyone remembers my rules.'},
 // Go-betweens
 {id:'rosie-bell',name:'Rosie Bell',role:'fixer',grade:'D',skill:5,cut:7,fee:1000,line:'I pour ale at three inns in Bree. I hear everything.'},
 {id:'ezra-lyle',name:'Ezra Lyle',role:'fixer',grade:'C',skill:8,cut:9,fee:5000,line:'A seal here, a quiet word there. Parchment is my sword.'},
 {id:'celeste-duval',name:'Celeste Duval',role:'fixer',grade:'B',skill:11,cut:11,fee:18000,line:'I arranged the Hierarch’s name-day feast. And his rival’s.'},
 {id:'mr-sol',name:'Master Sol',role:'fixer',grade:'S',skill:16,cut:14,fee:120000,line:'You don’t find me. I find you, when you’re ready.'},
];
