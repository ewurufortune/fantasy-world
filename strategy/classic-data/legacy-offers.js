// Classic mode: the opportunities for song placements, soundtracks and investments, and the storyline dates for the
// Hall of Fame, a museum exhibit of your career and selling your catalogue (strategy/classic-legacy.js runs them).
// Same shape as classic-data/star.js's opportunities. Their titles are `{what}`: the song, the production, the film or
// the company is filled in when the offer is made, so a call always names the real thing.
// Every show, film, ad, game and company here is made up.
const GRADES=['D','C','B','A','S'];
const tiers=(names,stat,xp,second,cash=[0,0,0,0,0],cost=[0,0,0,0,0])=>names.map((name,i)=>({name,grade:GRADES[i],
 xp:[{stat,amount:xp[i]},...(second?[{stat:second,amount:Math.round(xp[i]/4)}]:[])],cash:cash[i],cost:cost[i]}));
const XP=[40,90,180,320,500];

// ---- song placements: a show, an ad, a game or a film wants a song you already put out ----
// `line` is the production as the title says it, `scene` is where in it your song plays.
export const PRODUCTIONS=[
 // D: small screens, small budgets
 [{kind:'show',name:'Hallway Rules',line:'an episode of Hallway Rules, a web series about four roommates in a college dorm',scene:'over the scene where the roommates finally make up'},
  {kind:'film',name:'Small Hours',line:'Small Hours, an indie film premiering at the Poppywood Film Festival',scene:'over the closing credits'},
  {kind:'ad',name:'Ridgeline Skate Co.',line:'an online ad for Ridgeline Skate Co.',scene:'over a kid landing a kickflip at sunset'},
  {kind:'game',name:'Pocket Kingdoms',line:'Pocket Kingdoms, a mobile game',scene:'on the title screen, every time someone opens the game'}],
 // C: network TV, national ads
 [{kind:'show',name:'Harbor Lights',line:'the season premiere of Harbor Lights, a network drama about a family of fishermen',scene:'over the storm at the end of the episode'},
  {kind:'ad',name:'a phone carrier',line:"a phone carrier's back-to-school TV ad",scene:'over kids racing to catch the school bus'},
  {kind:'game',name:'Neon Drift',line:'the launch trailer for Neon Drift, a racing game',scene:'over the night race through the city'},
  {kind:'show',name:'Second Shift',line:'an episode of Second Shift, a hospital comedy',scene:'over the slow walk out of the operating room'}],
 // B: the shows and ads everyone sees
 [{kind:'show',name:'Glasshouse',line:'the season finale of Glasshouse, the streaming drama everyone is talking about',scene:'over the last scene, as the house goes up in flames'},
  {kind:'show',name:'Velvet County',line:'the opening scene of Velvet County, a crime drama',scene:'over the car chase that opens the season'},
  {kind:'ad',name:'Aurion Motors',line:"Aurion Motors' electric-car ad, on every channel this month",scene:'over the car crossing a desert highway at dawn'},
  {kind:'film',name:'Paper Moons',line:'the trailer for Paper Moons, the big romantic comedy this spring',scene:'over the kiss in the rain'}],
 // A: the biggest screens there are
 [{kind:'film',name:'Skyward',line:"the end credits of Skyward, the summer's biggest blockbuster",scene:'as the credits roll and nobody leaves their seat'},
  {kind:'ad',name:'Fizz Cola',line:"Fizz Cola's Super Bowl ad",scene:'over the stadium lights coming on in the last shot'},
  {kind:'show',name:'Kingsgate',line:'the series finale of Kingsgate, a fantasy show watched in 190 countries',scene:'over the coronation'},
  {kind:'game',name:'Arcadia Online',line:'the reveal trailer for Arcadia Online, the most anticipated video game of the year',scene:'over the first look at its world'}],
 // S: once a decade
 [{kind:'film',name:'Meridian',line:'the opening scene of Meridian, the most expensive film ever made',scene:'over the very first shot of the film'},
  {kind:'show',name:'Northern Lights',line:'the final episode of Northern Lights, the most-watched TV finale in ten years',scene:'over the last two minutes of the show'},
  {kind:'ad',name:'the Summer Games',line:"the worldwide ad for the Summer Games",scene:'over the athletes walking into the stadium'}],
];

// ---- soundtracks: write and record a new song for a film ----
export const FILMS=[
 [{film:'Kite Season',about:'a small indie film about two sisters who run a kite shop',use:'the song over the closing credits of'},
  {film:'Night Bus',about:'a student film about a bus driver on the late shift',use:'the theme song for'}],
 [{film:'Sunday Best',about:'a romantic comedy set at a wedding',use:'the song the couple dances to in'},
  {film:'Blue Hour',about:'a teen drama about a summer swim team',use:'the song over the final race in'}],
 [{film:'The Long Way Home',about:'a streaming musical about a band on its last tour',use:'the lead single from the soundtrack of'},
  {film:'Wildflower',about:'an animated film about a fox who wants to sing',use:'the big song in'}],
 [{film:'Titan Rising',about:"the summer's biggest superhero film",use:'the end-credits song for'},
  {film:'The Glass Crown',about:'a fantasy epic shot on three continents',use:'the love theme for'}],
 [{film:'Agent Zero: Last Light',about:'the newest film in the biggest spy series in the world',use:'the title song for'},
  {film:'Oceanborn',about:"the year's biggest animated musical",use:'the song every kid will be singing from'}],
];

// ---- investments: a company wants your money, and your name ----
// `win` is how it pays off, `sour` how it shrinks, `bust` how it goes under, each as the news your business manager
// reads you. `buyer` is who wants to buy your stake when it does well.
export const COMPANIES=[
 {name:'Fizzwell',what:'a sparkling water made with real fruit',founder:'Dana Okafor',sector:'drinks',
  pitch:"We're in four hundred stores already, and we can't make it fast enough.",
  win:'A soft-drink giant wants to buy Fizzwell outright.',buyer:'the soft-drink giant',
  sour:'Fizzwell lost its biggest supermarket deal, and the company is worth a lot less.',bust:'Fizzwell had to recall two hundred thousand cans and ran out of money.'},
 {name:'Loop',what:'an app where fans swap concert tickets at face value',founder:'Arjun Mehta',sector:'tech',
  pitch:"Every artist hates scalpers. Your fans would use this tomorrow.",
  win:'A ticketing company wants to buy Loop before it gets any bigger.',buyer:'the ticketing company',
  sour:'The big venues refused to work with Loop, and it is growing much more slowly.',bust:"Loop couldn't get the big venues to sign up, and it shut down."},
 {name:'Kindred Coffee',what:'a chain of coffee bars that stay open until 2am',founder:'Maya Lindqvist',sector:'food',
  pitch:"Students and night-shift workers have nowhere to go. We're opening our tenth bar this month.",
  win:'Kindred Coffee opened its two-hundredth bar, and an investment firm wants your stake.',buyer:'the investment firm',
  sour:'Kindred Coffee closed half its bars after a bad winter.',bust:'Kindred Coffee closed every bar and sold the coffee machines.'},
 {name:'Halo',what:'a smart ring that tracks your sleep',founder:'Theo Park',sector:'tech',
  pitch:"Athletes swear by it. With your name on it, everyone else will too.",
  win:'Halo is going public, and a bank wants to buy your stake first.',buyer:'the bank',
  sour:'A cheaper ring came out, and Halo is selling far fewer than it planned.',bust:'Halo rings started overheating, and the company went under.'},
 {name:'Coil & Crown',what:'a hair-care line made for curly hair',founder:'Simone Adeyemi',sector:'beauty',
  pitch:"Women with curls have been ignored by the big brands forever. Not anymore.",
  win:'Coil & Crown is in every big pharmacy now, and a beauty company wants your stake.',buyer:'the beauty company',
  sour:'Coil & Crown lost its pharmacy deal, and sales dropped by half.',bust:'Coil & Crown spent everything on one ad campaign and went bankrupt.'},
 {name:'Volta',what:'electric scooters you rent with your phone',founder:'Luca Moretti',sector:'transport',
  pitch:"We're in six cities. By next summer we want to be in sixty.",
  win:'Volta is in forty cities now, and a car maker wants to buy your stake.',buyer:'the car maker',
  sour:'Two cities banned rental scooters, and Volta had to pull out.',bust:'Volta was banned in its three biggest cities and shut down.'},
 {name:'Saffron Table',what:'frozen meals from famous home cooks',founder:'Priyanka Rao',sector:'food',
  pitch:"Real home cooking, in the freezer aisle. The first batch sold out in a weekend.",
  win:'Saffron Table is in every supermarket now, and a food company wants your stake.',buyer:'the food company',
  sour:'Saffron Table had to raise its prices, and fewer people are buying.',bust:'A supplier problem emptied Saffron Table\'s freezers, and it never recovered.'},
 {name:'Pulse',what:'a fitness app with live classes from real trainers',founder:'Jordan Ellis',sector:'tech',
  pitch:"Two hundred thousand people work out with us every morning.",
  win:"Pulse has two million members, and a sportswear brand wants to buy your stake.",buyer:'the sportswear brand',
  sour:'People stopped paying for Pulse after the new year, and it is worth much less.',bust:'Pulse ran out of money before it ran out of members.'},
];

// ---- the opportunities ----
const base={career:'',leadsTo:[],contacts:[],contactLine:''};
export const LEGACY_OPPS=[
 {...base,id:'sync-placement',stat:'fame',call:'',place:'backlot',kit:'deal',caller:'the music supervisor',showMinutes:45,
  blurb:'A show, a film, an ad or a game wants one of your songs.',
  did:()=>'You sign the licence, then sit in the edit suite while they lay your song under the picture.',
  after:t=>`your song "${(t.match(/^"([^"]+)"/)||[])[1]||'that song'}" played in ${t.replace(/^"[^"]+" in /,'')}`,
  tiers:tiers(['{what}','{what}','{what}','{what}','{what}'],'fame',XP,'celebrity',[2000,15000,75000,300000,1000000])},
 {...base,id:'soundtrack-offer',stat:'starQuality',call:'',place:'studio',kit:'record',caller:"the film's music supervisor",showMinutes:240,
  blurb:'A film wants a new song from you for its soundtrack.',
  did:()=>'You watch the scene on a loop with the director until the song comes, then record it in one long night.',
  after:t=>`you wrote ${t.replace(/^Write /,'').replace(/, [^,]+$/,'')}`,
  tiers:tiers(['Write {what}','Write {what}','Write {what}','Write {what}','Write {what}'],'starQuality',XP,'fame',[1500,12000,60000,250000,900000])},
 {...base,id:'investment-offer',stat:'celebrity',call:'',place:'label',kit:'deal',caller:'a founder',showMinutes:60,
  blurb:'A young company wants your money, and your name next to theirs.',
  costText:'for your stake',did:()=>"You read the numbers twice, sign for your stake and shake the founder's hand.",
  after:t=>`you put money into ${t.replace(/^(Put money into|Buy a stake in|Join the funding round for|Lead the funding round for|Become a co-owner of) /,'').replace(/, .+$/,'')}`,
  tiers:tiers(['Put money into {what}','Buy a stake in {what}','Join the funding round for {what}','Lead the funding round for {what}','Become a co-owner of {what}'],'celebrity',[20,45,90,160,250],null,[0,0,0,0,0],[2500,25000,150000,750000,4000000])},
];

// ---- storyline dates (classic-legacy.js books them; they only exist once you've said yes) ----
const story={...base,call:'story'};
const same=n=>[n,n,n,n,n];
export const LEGACY_STORY_OPPS=[
 {...story,id:'hall-of-fame',stat:'fame',city:'poppywood',place:'events',kit:'present',caller:'the Hall of Fame',showMinutes:180,
  blurb:'Your induction into the Poppywood Music Hall of Fame.',
  tiers:tiers(same('Your induction into the Poppywood Music Hall of Fame, with {what} inducting you'),'fame',XP,'starQuality')},
 {...story,id:'exhibit-opening',stat:'celebrity',city:'poppywood',place:'events',kit:'present',caller:'the curator',showMinutes:120,
  blurb:'The opening night of an exhibit of your career.',
  tiers:tiers(same('Open {what}, the exhibit of your career'),'celebrity',XP,'fame')},
 {...story,id:'catalogue-signing',stat:'fame',place:'label',kit:'deal',caller:'the label',showMinutes:60,
  blurb:'Sign the sale of your catalogue.',
  tiers:tiers(same('Sign the sale of your catalogue to {what}'),'fame',[20,45,90,160,250],null)},
];
