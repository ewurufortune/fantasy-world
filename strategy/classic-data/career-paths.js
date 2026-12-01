// The seventeen Career Paths, from Fortune's musician-career-timelines sheet (docs/career-paths.md). Each path keeps the
// sheet's stages as chapters; each goal says what to do in this game, at a named place, offer or action. A goal's
// check (or count + of) reads the helpers `q` from strategy/classic-paths.js. `needs` hides a goal until that mechanic
// is in the game. Scars are the sheet's bad moves: never required, ticked when they happen.
//
// Wording rules: name the real place, offer or action; say it the way the player will see it on screen; no filler.

const STAR='starQuality',FAME='fame',CELEB='celebrity';
const within=(after,before,weeks)=>after!=null&&before!=null&&before>=after&&before-after<=weeks;
/** A release that came out within `weeks` after any of `moments` (weeks). */
const releasedAfter=(list,moments,weeks)=>list.some(p=>moments.some(w=>within(w,p.releaseWeek,weeks)));
const noOutsiders=p=>!(p.collaborators||[]).length;
const BREAKUP_WEEKS=8;

// ---- Where you came from (picked after the character creator) ----
// `offers`: the opportunities this backstory's world sends your way. Each comes in ORIGIN_LEAN times as often
// (Star.rollOpportunity), for the whole career; everything else is unchanged.
export const ORIGIN_LEAN=1.5;
export const AGES=Array.from({length:18},(_,i)=>18+i);
// Streamer Life's backstories. The ids stay the ones Popstar used (saves, Premium and the backstory texts in hometown.js key
// on them); the names, lines, perks and offers are Streamer Life's own. `offers` are Miami opportunities (vice-city.js).
// `paths` still links each backstory to its Career Paths for the old Challenges screen; the picker doesn't show them.
export const ORIGINS=[
 {id:'small-town',name:'Small-town streamer',icon:'🚌',line:'A laptop, bad Wi-Fi and twelve loyal viewers back home. You moved to Miami because this is where streamers blow up.',
  perk:'Starts with +150 Star quality XP. Collabs and guest spots call more often',xp:[{stat:STAR,amount:150}],paths:['talent-show','pop-diva','idol'],
  offers:['sl-collab','sl-guest']},
 {id:'child-actor',name:'Former child star',icon:'🎬',line:'You were the kid in a cereal commercial everyone remembers. Now you want an audience that’s actually yours.',
  perk:'Starts with +150 Celebrity XP. Talk shows and celebrity guests call more often',xp:[{stat:CELEB,amount:150}],paths:['disney-kid','actor'],
  offers:['sl-talkshow','sl-celeb-guest']},
 {id:'famous-parent',name:'Famous parent',icon:'👑',line:'Your parent is a household name. Half of chat is here to see if you’re any good. The other half is here to watch you fail.',
  perk:'Starts with +$250,000 and +100 Fame XP. Brand deals, podcasts and parties call more often',money:250000,xp:[{stat:FAME,amount:100}],paths:['nepo-baby'],
  offers:['sl-brand','sl-podcast','sl-house-party'],
  parents:[{name:'Rico Valdez',role:'your father',known:'was a world champion boxer and still does the late-night talk shows'},{name:'Diana Shore',role:'your mother',known:'hosted the country’s biggest morning show for fifteen years'},{name:'Marcus Ferrell',role:'your father',known:'scored the goal that won the cup, and has the statue to prove it'}]},
 {id:'bedroom-producer',name:'Gamer',icon:'🎮',line:'Ten thousand hours in ranked and a clip that went viral once. You know you can do it again.',
  perk:'Starts with +150 Star quality XP. Tournaments and showmatches call more often',xp:[{stat:STAR,amount:150}],paths:['producer','soundcloud'],
  offers:['sl-showmatch','sl-collab']},
 {id:'the-block',name:'Hometown hero',icon:'🏙️',line:'The whole neighbourhood watched you grow up. They’re the first ones in chat every night.',
  perk:'Starts with +150 Fame XP. Meetups and charity streams call more often',xp:[{stat:FAME,amount:150}],paths:['trap','mogul'],
  offers:['sl-meetup','sl-charity']},
 {id:'quiet-loner',name:'Faceless streamer',icon:'🕶️',line:'Two years of streaming with the camera off. Your voice has a fanbase. Your face doesn’t, yet.',
  perk:'Starts with +150 Star quality XP. Podcasts and guest spots call more often',xp:[{stat:STAR,amount:150}],paths:['recluse','tortured'],
  offers:['sl-podcast','sl-guest']},
 {id:'garage-band',name:'Athlete',icon:'⚽',line:'An academy contract that didn’t work out. You still have the skills, and now you have a camera.',
  perk:'Starts with +100 Fame and +75 Star quality XP. Matches, challenges and fight nights call more often',xp:[{stat:FAME,amount:100},{stat:STAR,amount:75}],paths:['rock','indie','legacy','reinvention'],
  offers:['sl-football','sl-challenge','sl-fight']},
 {id:'always-online',name:'Chronically online',icon:'📱',line:'You’ve been on every app since you were twelve. You know what goes viral before it does.',
  perk:'Starts with +150 Celebrity XP. Merch, brand deals and challenges call more often',xp:[{stat:CELEB,amount:150}],paths:['tiktok'],
  offers:['sl-merch','sl-brand','sl-challenge']},
];

// ---- Looks: each path's colours on its card and its finishing moment ----
const LOOK={
 gold:{bg:['#5a3306','#2a1603','#100801'],accent:'#ffd24d',ink:'#4a2a02',card:['#fff7dc','#ffe7a3']},
 rose:{bg:['#5c1238','#2c0820','#10030b'],accent:'#ff8fc7',ink:'#4d0a2c',card:['#ffeef7','#ffd2e8']},
 teal:{bg:['#0d3a3a','#09242c','#050f14'],accent:'#4fe3c1',ink:'#06352d',card:['#e9fff8','#c2f5e6']},
 violet:{bg:['#2a0f5c','#120633','#04020d'],accent:'#c9a6ff',ink:'#251056',card:['#f3ecff','#dccbff']},
 ember:{bg:['#4a1a0a','#240c05','#0d0402'],accent:'#ff9b5c',ink:'#4a1a06',card:['#fff1e8','#ffd7bf']},
 night:{bg:['#17306a','#0d1a3d','#050a1c'],accent:'#8fd0ff',ink:'#1b2c45',card:['#ecf6ff','#cfe6fb']},
 moss:{bg:['#22361a','#121f0e','#060b04'],accent:'#b5e07a',ink:'#22361a',card:['#f4fbe9','#dcefc0']},
 ink:{bg:['#2b2b33','#16161b','#060608'],accent:'#e6e1d6',ink:'#24242a',card:['#f6f4ef','#e3ded2']},
};

export const PATHS=[
 // ───────────────────────────── Ready with today's game ─────────────────────────────
 {id:'pop-diva',name:'Pop diva',title:'Pop Diva',icon:'👑',stat:STAR,look:LOOK.rose,origin:'small-town',
  tagline:'Pageant stages to a residency with your name in lights.',
  story:'Voice, dance and piano lessons from six, a polished demo, a development deal, then an era so big it gets its own colour.',
  chapters:[
   {id:'start',name:'The start',line:'An A&R has to hear it before anyone else will.',goals:[
    {id:'ar',name:'Sing for the people who sign',how:'Pitch your demo to an A&R, or sing for the label boss unannounced, at Peach Records.',check:q=>q.move('label.pitch')+q.move('label.boss')>0},
    {id:'polish',name:'Get a polished look',how:'Say yes to a stylist\'s offer, or work through the style action on your Star screen.',check:q=>q.offer('stylist-offer')+q.action('starQuality.style',1)>0},
    {id:'deal',name:'Sign a development deal',how:'Sign any label\'s term sheet on the Record Label page.',check:q=>q.signed()},
   ]},
   {id:'debut',name:'The debut',line:'One flawless live vocal on TV and the single does the rest.',goals:[
    {id:'tv-vocal',name:'Deliver a flawless live vocal on TV',how:'Perform on Jimmy Kimmel Live!, The Tonight Show or SNL (the talk-show action), or hold the big note at the Concert Arena.',check:q=>q.action('fame.talk-show',2)+q.move('arena.big-note')>0},
    {id:'top10',name:'Land a top 10 single',how:'Get a single into the top 10 of the Hot 100.',check:q=>q.songs.some(p=>q.charted(p,10))},
    {id:'routine',name:'Rehearse until the routine is muscle memory',how:'Perform a full choreographed routine at the Concert Arena three times.',count:q=>q.move('arena.routine')+q.offer('choreographer'),of:3},
    {id:'duet',name:'Duet with an established star',how:'Say yes to a collaboration offer from a B-list star or bigger.',check:q=>q.offer('collab-offer',2)>0},
   ]},
   {id:'era',name:'The era',line:'Visuals, choreography and a signature colour. This is your era.',goals:[
    {id:'concept',name:'Launch a concept era',how:'Announce an album three or more weeks ahead and release two music videos for its songs.',check:q=>q.albums.some(a=>a.announced&&q.videos.filter(v=>(a.childPackageIds||[]).includes((v.childPackageIds||[])[0])).length>=2)},
    {id:'diva-life',name:'Live like a diva',how:'Own a Hills mansion or better, a private jet and two cars worth $250,000 or more.',check:q=>q.ownsHome(3)&&q.ownsJet()&&q.carsOver(250000)>=2},
    {id:'stadium',name:'Play the biggest stage there is',how:'Do the Super Bowl halftime show, or go on a world stadium tour.',check:q=>q.offer('tv-appearance',4)+q.action('fame.tour',4)>0},
   ]},
   {id:'peak',name:'The peak',line:'Every night in the same city, and a beauty line that outsells the records.',goals:[
    {id:'residency',name:'Land a residency',how:'Say yes to a residency offer. The biggest is Caesars Palace in Las Vegas.',check:q=>q.offer('residency')>0},
    {id:'beauty',name:'Launch a beauty or fragrance line',how:'Set up your brand in the Beauty category on the Lifestyle Site.',check:q=>q.brand('Beauty')},
    {id:'family',name:'Start a family',how:'Start a family with your partner from your circle on the Star screen.',check:q=>q.kids()>0},
    {id:'rest',name:'Protect the voice',how:'Take a week of vocal rest and see your therapist at the Linden Wellness Centre.',needs:'wellness',check:q=>q.move('wellness.vocal-rest')>0&&q.move('wellness.therapy')>0},
   ]},
  ],
  scars:[
   {id:'tabloid-romance',name:'The tabloid romance',line:'Dated another celebrity in public and the photographers never left.',check:q=>q.story('pr-done')+q.story('pr-exposed')>0||q.dating()&&q.event('bad-photo')+q.event('car-chase')>0},
   {id:'skimmed',name:'The books don\'t add up',line:'Someone you trusted skimmed your money.',check:q=>q.event('theft')>0},
   {id:'meltdown',name:'The meltdown',line:'Collapsed from exhaustion in front of a crowd.',check:q=>q.event('collapse')+q.log('burnout.collapse')>0},
  ]},

 {id:'tiktok',name:'Viral TikTok star',title:'Viral Sensation',icon:'📱',stat:CELEB,look:LOOK.teal,origin:'always-online',
  tagline:'Forty views a video, then fifteen seconds that changed everything.',
  story:'A ring light, a hook that took over the app in a week, a scramble to prove it wasn\'t luck, and the long game of keeping fans who found you in a feed.',
  chapters:[
   {id:'before',name:'Before fame',line:'Post, post, post. Somebody bigger has to notice.',goals:[
    {id:'post',name:'Post your songs to TikTok',how:'Make five TikTok posts from the TikTok app on the Apps tab.',count:q=>q.tiktokPosts(),of:5},
    {id:'duet',name:'Get a duet from a bigger creator',how:'Post a TikTok featuring another artist.',check:q=>q.featuredPosts()>0},
   ]},
   {id:'explosion',name:'The explosion',line:'A 15-second hook is everywhere. The DMs flood in.',goals:[
    {id:'viral',name:'Go viral',how:'Have a TikTok post take off.',check:q=>q.viralPosts().length>0},
    {id:'fast',name:'Get the full song out before the trend dies',how:'Release a single within two weeks of a viral post.',check:q=>releasedAfter(q.singles,q.viralPosts().map(p=>p.week),2)},
    {id:'read',name:'Read the contract before you sign',how:'Counter a label\'s offer on the Record Label page before you sign anything.',check:q=>q.log('label.countered')>0},
   ]},
   {id:'scramble',name:'The scramble',line:'Charts, late-night TV and a content house in a new city.',goals:[
    {id:'chart',name:'Chart on streaming and radio',how:'Get a song onto the Hot 100 and into radio rotation.',check:q=>q.songs.some(p=>q.charted(p)&&(p.sales?.radio?.peak||p.sales?.radio?.spins||p.sales?.radio))},
    {id:'house',name:'Move into a content house',how:'Fly to another city and rent a place there, or buy a home away from Poppywood.',check:q=>q.livingAway()||q.ownsAwayHome()},
    {id:'late-night',name:'Late-night TV and a festival slot',how:'Show up for a late-night TV spot and a festival slot.',check:q=>(q.offer('late-show')+q.offer('tv-appearance',2)+q.offer('guest-appearance',2))>0&&q.offer('festival-slot')>0},
    {id:'look',name:'Build a signature look',how:'Say yes to a stylist\'s offer.',check:q=>q.offer('stylist-offer')>0},
   ]},
   {id:'long',name:'The long game',line:'Staying power is a choice you make every week.',goals:[
    {id:'break',name:'Take a real break',how:'Make the big announcement from your Star screen (a hiatus at C-list), or take a full week off.',check:q=>q.action('celebrity.announcement',2)+q.log('burnout.week-off')>0},
    {id:'community',name:'Build a community off the app',how:'Go live and play a new song from home three times.',count:q=>q.move('home.live'),of:3},
    {id:'collab',name:'Collab with an established artist',how:'Say yes to a collaboration offer from a B-list star or bigger.',check:q=>q.offer('collab-offer',2)>0},
    {id:'rainy-day',name:'Save a rainy-day fund',how:'Have $500,000 you earned yourself in the bank.',check:q=>q.money-q.headStart>=500000},
    {id:'album',name:'Prove staying power',how:'Release a debut album, then play a festival.',check:q=>q.albums.length>0&&q.offer('festival-slot')+q.action('fame.festival',1)>0},
   ]},
  ],
  scars:[
   {id:'cancelled',name:'Cancelled',line:'An old post resurfaced and the sponsors ran.',check:q=>q.event('old-tweets')+q.story('posts-receipts')+q.story('posts-noshow')>0},
   {id:'first-cheque',name:'The first cheque, gone',line:'Blew the first royalty cheque on a car.',check:q=>q.carsOver(0)>0&&q.albums.length===0},
   {id:'every-deal',name:'Took every deal',line:'A brand pulled out and the fans noticed.',check:q=>q.event('brand-pullout')>0},
  ]},

 {id:'disney-kid',name:'Disney or Nickelodeon kid',title:'Former Child Star',icon:'🎠',stat:CELEB,look:LOOK.violet,origin:'child-actor',
  tagline:'A kids\' network show, a squeaky-clean image, and the day you break it.',
  story:'Callbacks, a five-year series contract, a soundtrack single on the radio. Then the turning point: a messy breakup, a new haircut and an album nobody saw coming.',
  chapters:[
   {id:'casting',name:'Casting',line:'Six callbacks and a chemistry read for the lead.',goals:[
    {id:'commercial',name:'Book a commercial',how:'Be an extra in the Big Al\'s Auto commercial (the screen action on your Star screen), or record a commercial jingle on the Backlot.',check:q=>q.action('fame.screen')+q.move('backlot.jingle')+q.offer('acting-role')>0},
    {id:'callbacks',name:'Win the callbacks',how:'Nail a screen test and do a chemistry read on the Backlot.',check:q=>q.move('backlot.screen-test')>0&&q.move('backlot.chemistry-read')>0},
    {id:'series',name:'Land a TV series',how:'Show up for an acting role offer at C-list or above, or land a recurring role on Euphoria.',check:q=>q.offer('acting-role',1)+q.action('fame.screen',2)>0},
   ]},
   {id:'rise',name:'The rise',line:'The show is a hit and the soundtrack single is on the radio.',goals:[
    {id:'soundtrack',name:'Get your voice into an animated musical',how:'Say yes to a voice role. The biggest is the lead in a Disney animated musical.',check:q=>q.offer('voice-role')>0},
    {id:'pop-deal',name:'Sign a pop deal with a merch tie-in',how:'Sign with a label and sell your own merch (the business offer at Peach Records).',check:q=>q.signed()&&q.offer('business-launch')+q.offer('lifestyle-brand')>0},
    {id:'mall-tour',name:'Debut album and a tour',how:'Release an album and launch a tour.',check:q=>q.albums.length>0&&q.tours.length>0},
   ]},
   {id:'turning',name:'The turning point',line:'The clean image starts to feel like a cage.',goals:[
    {id:'chop',name:'Chop the hair and change the image',how:'Change your look in the glam room at home.',needs:'restyle',check:q=>q.log('look.changed')>0},
    {id:'edgier',name:'Post edgier photos',how:'Wear a head-turning outfit at Velour or a jaw-dropping one on stage at the Concert Arena.',check:q=>q.move('club.outfit')+q.move('arena.stage-outfit')+q.action('celebrity.outfit',1)>0},
    {id:'breakup-album',name:'Write the angry breakup album',how:`Release an album within ${BREAKUP_WEEKS} weeks of a breakup.`,check:q=>releasedAfter(q.albums,q.exes().map(e=>e.week),BREAKUP_WEEKS)},
   ]},
   {id:'peak',name:'The peak',line:'Critics respect the reinvention. Now look after yourself.',goals:[
    {id:'host',name:'Host the big show',how:'Host Saturday Night Live when the guest-appearance offer comes at the top tier.',check:q=>q.offer('guest-appearance',4)+q.action('fame.talk-show',4)>0},
    {id:'year-off',name:'Take a year off',how:'Announce a hiatus from your Star screen, or take a full week off.',check:q=>q.action('celebrity.announcement',2)+q.log('burnout.week-off')>0},
    {id:'away',name:'Buy a house away from the industry',how:'Buy a home in a city other than Poppywood from the Shopping app.',check:q=>q.ownsAwayHome()},
   ]},
  ],
  scars:[
   {id:'breakup',name:'The public breakup',line:'Your first big romance ended on every gossip page.',check:q=>q.exes().length>0},
   {id:'night-out',name:'The headline night out',line:'One night out, one tabloid cover.',check:q=>q.log('trigger:partying')>0},
   {id:'burnout',name:'Burned out in private',line:'Exhaustion caught up with you on stage.',check:q=>q.event('collapse')+q.log('burnout.collapse')>0},
  ]},

 {id:'actor',name:'Actor turned musician',title:'Screen-to-Stage Star',icon:'🎭',stat:FAME,look:LOOK.night,origin:'child-actor',
  tagline:'Famous for the role. Now make them believe the voice.',
  story:'A breakout role, magazine covers, a vanity album the critics pan, then the slow way back: small rooms, vocal lessons and a song the Academy notices.',
  chapters:[
   {id:'acting',name:'The acting break',line:'One role and suddenly everyone knows your face.',goals:[
    {id:'breakout',name:'Land a breakout role',how:'Show up for an acting role offer at B-list or above, or land a recurring role on Euphoria.',check:q=>q.offer('acting-role',2)+q.action('fame.screen',2)>0},
    {id:'cheque',name:'Spend the first big cheque',how:'Buy a car and move into an apartment or better.',check:q=>q.carsOver(0)>0&&(['home','penthouse'].includes(q.residence()?.home||q.residence()?.kind)||q.ownsHome(1))},
    {id:'covers',name:'Become a fashion-magazine regular',how:'Show up for three magazine cover shoots.',count:q=>q.offer('magazine-cover')+q.offer('cover-story'),of:3},
   ]},
   {id:'music',name:'The music move',line:'Singing in a role was the easy part.',goals:[
    {id:'role',name:'Sing in a role',how:'Audition for a Broadway revival in New York, or go on as the understudy in a West End matinee in London.',check:q=>q.move('broadway.audition')+q.move('westend.understudy')+q.offer('broadway-lead')+q.offer('westend-lead')>0},
    {id:'soundtrack',name:'Write a song for a film',how:'Say yes to a soundtrack offer.',needs:'placements',check:q=>q.offer('soundtrack-offer')>0},
    {id:'name-deal',name:'Sign on name recognition',how:'Sign a label deal while your Celebrity level is higher than your Fame.',check:q=>q.log('label.signed-on-name')>0},
    {id:'small-rooms',name:'Earn credibility in small rooms',how:'Win over the crowd at Amateur Night at the Apollo, or play an acoustic set at the Concert Arena.',check:q=>q.move('apollo.amateur')+q.move('arena.acoustic')+q.move('lantern.acoustic')>0},
   ]},
   {id:'peak',name:'The peak',line:'Film and music on the same calendar, and both taken seriously.',goals:[
    {id:'fyc',name:'Get awards attention for a movie song',how:'Run a For Your Consideration campaign at the Grand Hall, then attend the Oscars.',check:q=>q.move('events.fyc')>0&&q.action('celebrity.ceremony',4)+q.offer('award-invite',4)+q.offer('red-carpet-invite',4)>0},
    {id:'lessons',name:'Take vocal lessons',how:'Say yes to a vocal coach\'s offer.',check:q=>q.offer('vocal-coach')>0},
    {id:'marry',name:'Marry another artist or actor',how:'Get married to your partner (propose and plan the wedding from your circle).',check:q=>q.married()},
    {id:'balance',name:'Balance film and music',how:'Have a film role and an album out in the same year.',check:q=>(q.s.star.credits||[]).some(c=>q.albums.some(a=>Math.abs((a.releaseWeek||0)-c.week)<=52))},
   ]},
  ],
  scars:[
   {id:'panned',name:'The vanity album',line:'Critics called it a vanity project. The Metascore agreed.',check:q=>q.albums.some(a=>q.metascore(a)&&q.metascore(a)<50)},
   {id:'empty-tour',name:'The tour that lost money',line:'Half the seats stayed empty.',check:q=>q.tours.some(t=>t.sales?.totals?.played>0&&t.sales.totals.played===t.sales.totals.shows&&t.sales.totals.selloutPct<50)},
  ]},

 {id:'trap',name:'Trap artist',title:'Trap Legend',icon:'🔥',stat:FAME,look:LOOK.ember,origin:'the-block',
  tagline:'A mixtape from a friend\'s basement to platinum plaques.',
  story:'A cheap local studio, a song about real events the DJ can\'t stop playing, a label that comes calling. The peak or the fall depends on who you keep around.',
  chapters:[
   {id:'street',name:'The street years',line:'Phone recordings, a basement studio and a DJ who believes.',goals:[
    {id:'mixtape',name:'Drop a mixtape',how:'Release an album while you\'re not signed to a label.',check:q=>q.albums.some(a=>!a.deal)},
    {id:'dj',name:'Get the local DJ to play it',how:'Get the DJ to play your single at Velour, or get played on WPOP 88.1 college radio.',check:q=>q.move('club.dj-single')+q.action('fame.radio')>0},
   ]},
   {id:'break',name:'The break',line:'A hit draws the majors. Atlanta wants you on the record.',goals:[
    {id:'majors',name:'A hit draws the majors',how:'Get a single onto the Hot 100, then get a label offer.',check:q=>q.songs.some(p=>q.charted(p))&&(q.offer('label-offer')>0||q.signed())},
    {id:'atlanta',name:'Get on an Atlanta record',how:'Say yes when an Atlanta rapper wants you on a track.',check:q=>q.offer('trap-feature')>0},
    {id:'pain',name:'Write the pain into songs',how:'Write a song in an empty cell at Poppywood PD.',check:q=>q.move('police.cell-song')>0},
   ]},
   {id:'rise',name:'The rise',line:'A sound people know in two notes.',goals:[
    {id:'platinum',name:'Go platinum',how:'Get a single or album certified Platinum.',check:q=>q.certCount('Platinum')>0},
    {id:'endorse',name:'Endorsements and tour money',how:'Show up for a brand endorsement, and launch a tour.',check:q=>q.offer('brand-endorsement')>0&&q.tours.length>0},
   ]},
   {id:'peak',name:'The peak or the fall',line:'Legal businesses, a family, and something back to the old neighbourhood.',goals:[
    {id:'business',name:'Build legal businesses',how:'Set up a brand on the Lifestyle Site and own real estate.',check:q=>q.brand()&&q.owns('Real Estate')>0},
    {id:'give-back',name:'Give back to the neighbourhood',how:'Throw a free block party in Piedmont Park in Atlanta, or donate from your Star screen.',check:q=>q.move('piedmont.blockparty')+q.action('celebrity.donation')>0},
    {id:'parent',name:'Become a parent',how:'Start a family from your circle on the Star screen.',check:q=>q.kids()>0},
    {id:'awards',name:'Collabs with the biggest names and an award',how:'Do a collaboration with an A-list star and win any award.',check:q=>q.offer('collab-offer',3)+q.action('fame.collab',3)>0&&q.awards.length>0},
   ]},
  ],
  scars:[
   {id:'arrest',name:'Booked',line:'Arrested, fingerprinted, photographed.',check:q=>q.notice('arrest')>0},
   {id:'banned',name:'Banned from the venue',line:'A city decided you were a safety concern.',check:q=>q.notice('ban')>0},
   {id:'robbed',name:'Targeted',line:'Robbed on the street or at home.',check:q=>q.event('attacked')+q.event('break-in')>0},
   {id:'beef',name:'The beef',line:'A social-media post started something real.',check:q=>q.drama('feud:started')>0},
   {id:'overdose',name:'The scare',line:'Partying turned into a rehab conversation.',check:q=>q.story('rehab-in')+q.story('rehab-meltdown')+q.story('rehab-dodged')>0},
  ]},

 {id:'soundcloud',name:'SoundCloud rapper',title:'Internet Rap Star',icon:'☁️',stat:FAME,look:LOOK.violet,origin:'bedroom-producer',
  tagline:'Three uploads a week from a closet with a USB mic.',
  story:'A catalogue built track by track, a playlist that changes everything, a bidding war, and the advance gone in a month. Then the real work: taking control.',
  chapters:[
   {id:'before',name:'Before fame',line:'A closet, a USB mic and a crew filming on phones.',goals:[
    {id:'closet',name:'Record in the closet',how:'Record a demo in your bedroom at home.',check:q=>q.move('home.demo')>0},
    {id:'flow',name:'Study the flows',how:'Freestyle in the vocal booth at Starlight Studios three times.',count:q=>q.move('studio.freestyle'),of:3},
   ]},
   {id:'grind',name:'The grind',line:'Upload, upload, upload.',goals:[
    {id:'catalog',name:'Build a catalogue',how:'Release ten singles.',count:q=>q.singles.length,of:10},
    {id:'playlist',name:'Hit a major playlist',how:'Say yes when a playlist curator wants your song.',check:q=>q.offer('playlist-add')>0},
   ]},
   {id:'break',name:'The break',line:'A streaming spike and every label in your DMs.',goals:[
    {id:'club-tour',name:'Club tour in a few cities',how:'Launch a tour.',check:q=>q.tours.length>0},
    {id:'bidding',name:'Start a bidding war',how:'Have two label offers on the table at once.',check:q=>q.openLabelOffers()>=2||q.log('label.bidding-war')>0},
    {id:'studio-house',name:'Move into a studio house with the crew',how:'Move into an apartment or a penthouse.',check:q=>['home','penthouse'].includes(q.residence()?.home||q.residence()?.kind)||q.ownsHome(2)},
   ]},
   {id:'rise',name:'The rise',line:'Stacked features, a festival main stage, a sneaker deal.',goals:[
    {id:'stacked',name:'Debut with stacked features',how:'Release an album with three or more collaborators on it.',check:q=>q.albums.some(a=>q.collabs(a)>=3)||q.albums.some(a=>(a.childPackageIds||[]).reduce((t,id)=>t+((q.released.find(p=>p.id===id)?.collaborators||[]).length),0)>=3)},
    {id:'mom',name:'Look after your mom',how:'Send money when your mom, dad, brother or cousin texts, or buy a second home.',check:q=>q.handout('parent')+q.handout('brother')+q.handout('cousin')>0||q.owns('Real Estate')>=2},
    {id:'main-stage',name:'Festival main stage and a sneaker deal',how:'Play a festival slot and show up for a brand endorsement at B-list (Nike) or above.',check:q=>q.offer('festival-slot')+q.action('fame.festival',2)>0&&q.offer('brand-endorsement',2)+q.action('fame.brand',2)>0},
   ]},
   {id:'peak',name:'The peak',line:'A plaque on the wall, a clothing line, and a lawyer on speed dial.',goals:[
    {id:'plaque',name:'Platinum plaque and a clothing line',how:'Go Platinum and set up a Fashion brand on the Lifestyle Site.',check:q=>q.certCount('Platinum')>0&&q.brand('Fashion')},
    {id:'control',name:'Take control of your music',how:'Buy yourself out of a label contract, or start your own label.',check:q=>q.boughtOut()||q.log('label.started')>0},
    {id:'sober',name:'Go sober, add a trainer and a chef',how:'Train with a personal trainer and start a meal plan with a private chef at the Linden Wellness Centre.',needs:'wellness',check:q=>q.move('wellness.trainer')>0&&q.move('wellness.chef')>0},
    {id:'gated',name:'A gated home outside the city',how:'Buy a Hills mansion or better.',check:q=>q.ownsHome(3)},
   ]},
  ],
  scars:[
   {id:'beef',name:'The online beef',line:'A rap beef spilled out of the comments.',check:q=>q.drama('feud:started')>0},
   {id:'lawsuit',name:'Served',line:'An arrest or a lawsuit with your name on it.',check:q=>q.notice('arrest')+q.notice('lawsuit')+q.notice('charges')>0},
   {id:'advance',name:'The advance, gone',line:'Spent the advance on jewelry and a car in a month.',check:q=>q.signed()&&q.money<0},
  ]},

 {id:'mogul',name:'Hip-hop mogul',title:'Mogul',icon:'💼',stat:FAME,look:LOOK.gold,origin:'the-block',
  tagline:'From hallway cyphers to a billion-dollar empire.',
  story:'Mixtapes out of a car trunk, a mentor\'s real studio, a breakout album. Then the empire: clothing, equity, artists of your own, homes in several cities.',
  chapters:[
   {id:'grind',name:'The grind',line:'Cyphers, clubs and a crew that looks out for each other.',goals:[
    {id:'cypher',name:'Run the cyphers',how:'Freestyle in the vocal booth at Starlight Studios.',check:q=>q.move('studio.freestyle')>0},
    {id:'crew',name:'Form a crew',how:'Get invited into one of the city\'s cliques and join it.',check:q=>q.cliques()>0},
    {id:'clubs',name:'Rap in clubs and on local radio',how:'Jump on the mic for a surprise set at Velour and get played on college radio.',check:q=>q.move('club.surprise-set')>0&&q.action('fame.radio')>0},
    {id:'mentor',name:'A mentor brings you into a real studio',how:'Say yes to a producer\'s session offer.',check:q=>q.offer('producer-session')>0},
   ]},
   {id:'break',name:'The break',line:'An indie label, a breakout album, a house back home.',goals:[
    {id:'indie',name:'Sign with an indie label',how:'Sign an indie label\'s term sheet.',check:q=>q.signed('indie')},
    {id:'breakout',name:'Drop the breakout album',how:'Get an album certified Platinum.',check:q=>q.certCount('Platinum','Album')>0},
    {id:'endorse',name:'First major endorsement',how:'Show up for a brand endorsement at B-list or above.',check:q=>q.offer('brand-endorsement',2)>0},
    {id:'home',name:'First house in the old neighbourhood',how:'Buy a home in Miami.',check:q=>q.owns('Real Estate')>0&&q.s.player.properties.some(p=>p.type==='Real Estate'&&(p.city||'vicecity')==='vicecity')},
   ]},
   {id:'empire',name:'The empire',line:'Clothing, equity and artists of your own.',goals:[
    {id:'clothing',name:'Launch a clothing line',how:'Set up a Fashion brand on the Lifestyle Site.',check:q=>q.brand('Fashion')},
    {id:'equity',name:'Take an equity stake',how:'Buy into a company when an investment offer comes in.',needs:'investments',check:q=>q.log('investment.made')>0},
    {id:'sign',name:'Sign and develop young artists',how:'Start your own label and sign an artist.',needs:'own-label',check:q=>q.log('label.signed')>0},
    {id:'feud',name:'Win a feud with a rival',how:'Take a feud to 100 before your rival does.',check:q=>q.feudsWon()>0},
   ]},
   {id:'peak',name:'The peak',line:'A billion dollars, homes in several cities, and a name in a museum.',goals:[
    {id:'billion',name:'Become a billionaire',how:'Reach a net worth of $1 billion on the Forbes app.',check:q=>q.worth()>=1e9},
    {id:'homes',name:'Own homes in several cities',how:'Own homes in three different cities.',count:q=>q.homeCities(),of:3},
    {id:'give',name:'Give back and mentor',how:'Start your own $100M foundation (the donation action at the top tier), or give a masterclass at the BRIT School.',check:q=>q.action('celebrity.donation',4)+q.action('starQuality.presence',4)>0},
    {id:'hall',name:'Hall of Fame and a museum exhibit',how:'Be inducted into the Hall of Fame at the Grand Hall.',needs:'hall-of-fame',check:q=>q.log('legacy.hall-of-fame')+q.log('legacy.exhibit')>0},
   ]},
  ],
  scars:[
   {id:'bad-deal',name:'The deal that cost millions',line:'Signed something you shouldn\'t have.',check:q=>q.event('bad-contract')>0},
   {id:'label-war',name:'The label war',line:'A public feud with a rival camp.',check:q=>q.drama('feud:started')>0},
   {id:'bridges',name:'Burned bridges',line:'Fell out with someone who was there at the start.',check:q=>q.handout('old-manager')+q.passed('collab-offer')>0&&q.exes().length+q.drama('feud:lost')>0},
  ]},

 {id:'recluse',name:'Mysterious recluse',title:'Cult Icon',icon:'🌫️',stat:STAR,look:LOOK.ink,origin:'quiet-loner',
  tagline:'No interviews. No photos. Sold out in minutes.',
  story:'Songs recorded alone on cheap gear, a surprise album with no promo, a mystique the blogs can\'t stop feeding. You release on your own schedule, and the world waits.',
  chapters:[
   {id:'first',name:'The first release',line:'Cheap gear, one or two friends who know the music.',goals:[
    {id:'home',name:'Record at home on cheap gear',how:'Record a demo in your bedroom at home.',check:q=>q.move('home.demo')>0},
    {id:'passed-on',name:'A friend passes the demo on',how:'Get an introduction from a friend, or a label offer.',check:q=>q.offer('intro-call')+q.offer('label-offer')>0||q.signed()},
    {id:'frugal',name:'Live frugally',how:'Save $100,000 of your own money while still living in a studio flat.',check:q=>q.money-q.headStart>=100000&&(q.residence()?.home||q.residence()?.kind)==='starter'},
   ]},
   {id:'mystique',name:'The mystique',line:'Every no makes them want you more.',goals:[
    {id:'no-press',name:'Refuse interviews and photos',how:'Turn down five interview, TV special or cover offers.',count:q=>q.passed('interview-special')+q.passed('cover-story')+q.passed('magazine-cover')+q.passed('radio-interview')+q.passed('tv-appearance'),of:5},
    {id:'no-cover',name:'Decline a magazine cover',how:'Turn down a magazine cover offer.',check:q=>q.passed('magazine-cover')>0},
    {id:'low',name:'Choose a low profile',how:'Choose the low profile, so turning down press keeps your name alive.',needs:'mystique',check:q=>q.log('mystique.on')>0},
    {id:'home-studio',name:'Record in a home studio',how:'Cut a track in your home studio.',check:q=>q.move('home.studio-session')>0},
   ]},
   {id:'surge',name:'The surge',line:'No promo, no warning. The streams come anyway.',goals:[
    {id:'surprise',name:'Drop a surprise album with no promo',how:'Release an album with no promo actions on it.',check:q=>q.albums.some(a=>!a.promoDone||!Object.keys(a.promoDone).length)},
    {id:'word',name:'Let word of mouth do the work',how:'Get an album certified Gold.',check:q=>q.certCount('Gold','Album')>0},
    {id:'distro',name:'Keep control with a distribution deal',how:'Say yes to a distribution deal offer, or sign a distribution-only label deal.',check:q=>q.offer('distribution-deal')>0||q.signed('distribution')},
   ]},
   {id:'peak',name:'The peak',line:'A remote house, rare shows, and one interview a decade.',goals:[
    {id:'remote',name:'Move somewhere remote',how:'Buy a beach estate or a private island.',check:q=>q.ownsHome(4)},
    {id:'rare',name:'Rare shows sell out in minutes',how:'Sell out every date of a tour with three dates or fewer.',check:q=>q.tours.some(t=>(t.sales?.totals?.shows||9)<=3&&t.sales.totals.selloutPct>=98.5)},
    {id:'oprah',name:'One rare interview',how:'Sit down with Oprah Winfrey (the interview action at the top tier, or a prime-time sit-down offer).',check:q=>q.action('celebrity.interview',4)+q.offer('interview-special',4)>0},
   ]},
  ],
  scars:[
   {id:'leak',name:'The leak',line:'Unreleased tracks surfaced online.',check:q=>q.event('leaked-song')+q.story('leak-out')>0},
   {id:'adviser',name:'The lone adviser',line:'The one person you trusted with money took it.',check:q=>q.event('theft')>0},
  ]},

 {id:'reinvention',name:'Reinvention artist',title:'Shapeshifter',icon:'🦋',stat:STAR,look:LOOK.teal,origin:'garage-band',
  tagline:'A new sound every album, and a museum retrospective at the end.',
  story:'Jazz, punk and hip-hop bands, a modest debut, a dramatic shift on album two, an alter ego on album three. Some fans leave, more arrive.',
  chapters:[
   {id:'start',name:'The start',line:'Every genre, every look, every month.',goals:[
    {id:'genres',name:'Play every genre',how:'Release songs in three different genres.',count:q=>q.genres(q.songs).size,of:3},
    {id:'debut',name:'A first record in one genre',how:'Release your first album.',check:q=>q.albums.length>0},
   ]},
   {id:'pivot',name:'The pivot',line:'Album two sounds nothing like album one.',goals:[
    {id:'shift',name:'Shift the sound on album two',how:'Release a second album in a different genre from your first.',check:q=>{const a=[...q.albums].sort((x,y)=>(x.releaseWeek||0)-(y.releaseWeek||0));return a.length>=2&&a[1].genre!==a[0].genre;}},
    {id:'critics',name:'A critical breakthrough',how:'Get a Metascore of 80 or more.',check:q=>q.albums.some(a=>q.metascore(a)>=80)},
    {id:'alter-ego',name:'Adopt an alter ego',how:'Change your look in the glam room at home.',needs:'restyle',check:q=>q.log('look.changed')>0},
    {id:'fashion',name:'A fashion house partnership',how:'Say yes when a fashion house wants you as its ambassador.',check:q=>q.offer('fashion-ambassador')>0},
   ]},
   {id:'reinvention',name:'The reinvention',line:'Pivot again. Some fans leave; others arrive.',goals:[
    {id:'third',name:'Pivot again',how:'Release albums in three different genres.',count:q=>q.genres(q.albums).size,of:3},
    {id:'aoty',name:'Album of the Year',how:'Win the Grammy for Album of the Year.',check:q=>q.grammys(/Album of the Year/)>0},
   ]},
   {id:'peak',name:'The peak',line:'Galleries, a clothing line and a retrospective.',goals:[
    {id:'gallery',name:'A gallery and a clothing line',how:'Buy art from the Shopping app and set up a Fashion brand.',check:q=>q.owns('Art')>0&&q.brand('Fashion')},
    {id:'parent',name:'Become a parent',how:'Start a family from your circle.',check:q=>q.kids()>0},
    {id:'retrospective',name:'A museum retrospective',how:'Open a museum exhibit of your career at the Grand Hall.',needs:'hall-of-fame',check:q=>q.log('legacy.exhibit')+q.log('legacy.hall-of-fame')>0},
   ]},
  ],
  scars:[
   {id:'flop',name:'Chased a trend',line:'An album that never made the chart.',check:q=>q.albums.some(a=>(a.weeksOut||0)>=4&&!q.charted(a,200))},
   {id:'perfectionist',name:'The perfectionist',line:'Fell out with a collaborator mid-session.',check:q=>q.event('set-feud')+q.move('studio.meltdown')>0},
  ]},

 // ───────────────────────────── Paths that use the new mechanics ─────────────────────────────
 {id:'talent-show',name:'Talent show winner',title:'Talent Show Champion',icon:'🎤',stat:STAR,look:LOOK.gold,origin:'small-town',
  tagline:'Nine hours in the audition line, ninety seconds to change your life.',
  story:'Open mics and local contests, a friend who sends in the form without asking, a televised run to the final, then the harder part: owning your songs.',
  chapters:[
   {id:'grind',name:'The grind',line:'Every open mic, every contest, every wedding that pays.',goals:[
    {id:'contest',name:'Win a local contest',how:'Win over the crowd at Amateur Night at the Apollo in New York, or busk on Poppywood Pier.',check:q=>q.move('apollo.amateur')+q.move('pier.busk')>0},
    {id:'radio',name:'A radio interview and a small crowd',how:'Say yes when a station wants you in for an interview.',check:q=>q.offer('radio-interview')>0},
    {id:'voice',name:'Learn to rest the voice',how:'Take a week of vocal rest at the Linden Wellness Centre.',needs:'wellness',check:q=>q.move('wellness.vocal-rest')>0},
   ]},
   {id:'break',name:'The break',line:'The audition airs and the clip is everywhere.',goals:[
    {id:'audition',name:'Audition for the show',how:'Sing at The Golden Mic\'s open auditions in Studio 4 at the Backlot.',needs:'talent-show',check:q=>q.log('talent.audition')>0},
    {id:'final',name:'Make the final',how:'Survive The Golden Mic\'s live shows and the semi-final to sing in the final at the Concert Arena.',needs:'talent-show',check:q=>q.log('talent.final')>0},
    {id:'clip',name:'The clip hits millions',how:'Have a TikTok post take off.',check:q=>q.viralPosts().length>0},
    {id:'romance',name:'The rumoured romance',how:'Start dating someone from your circle.',check:q=>q.dating()||q.married()},
   ]},
   {id:'rise',name:'The rise',line:'A contract, an apartment near the label, and songs written by others.',goals:[
    {id:'win',name:'Win the whole thing',how:'Win the public vote in The Golden Mic final and take the Golden Mic home.',needs:'talent-show',check:q=>q.log('talent.win')>0},
    {id:'contract',name:'Sign the recording contract',how:'Sign any label\'s term sheet.',check:q=>q.signed()},
    {id:'apartment',name:'Leave home for your own place',how:'Move into an apartment or better.',check:q=>['home','penthouse'].includes(q.residence()?.home||q.residence()?.kind)||q.ownsHome(1)},
    {id:'parents',name:'Buy your parents a house',how:'Send money when your mom, dad, brother or cousin texts, or buy a second home.',check:q=>q.handout('parent')+q.handout('brother')+q.handout('cousin')>0||q.owns('Real Estate')>=2},
   ]},
   {id:'peak',name:'The peak',line:'Your own songs, a stadium, and a seat on the judging panel.',goals:[
    {id:'credits',name:'Fight for writing credits',how:'Release an album with no outside collaborators.',check:q=>q.albums.some(a=>noOutsiders(a))&&q.albums.length>=2},
    {id:'stadium',name:'Stadium tour',how:'Go on a world stadium tour, or get booked at Wembley Stadium.',check:q=>q.action('fame.tour',4)+q.offer('concert-booking',4)>0},
    {id:'judge',name:'A judge\'s seat',how:'Become a coach on The Voice or a judge on American Idol (the judging action on your Star screen).',check:q=>q.action('fame.judge',3)>0},
    {id:'wedding',name:'The magazine-sold wedding',how:'Get married, and show up for a cover story.',check:q=>q.married()&&q.offer('cover-story')>0},
   ]},
  ],
  scars:[
   {id:'masters',name:'The label owns the masters',line:'Signed without your own lawyer.',check:q=>q.story('masters-done')+q.story('masters-let')+q.story('masters-missed')>0},
   {id:'crunch',name:'The cash crunch',line:'Overspent, then the album underperformed.',check:q=>q.log('trigger:debt')>0},
   {id:'nodules',name:'The nodules',line:'Pushed through a sick voice. The show was cancelled.',needs:'wellness',check:q=>q.log('burnout.voice-out')>0},
  ]},

 {id:'idol',name:'Boy band or girl group alum',title:'Idol',icon:'💫',stat:STAR,look:LOOK.rose,origin:'small-town',
  tagline:'Trainee nights in Gangnam to a world tour, then the split.',
  story:'Choreography until midnight, a monthly evaluation in front of the CEO, a debut that tops the charts and a stadium world tour. Then the hiatus, and a solo sound of your own.',
  chapters:[
   {id:'casting',name:'Casting',line:'Mirrored practice rooms and a CEO with a clipboard.',goals:[
    {id:'trainee',name:'Survive trainee life',how:'Drill choreography with the trainees at the Gangnam Trainee Academy in Seoul three times.',count:q=>q.move('academy.drill'),of:3},
    {id:'evaluation',name:'Pass the monthly evaluation',how:'Sing for the monthly evaluation in front of the CEO.',check:q=>q.move('academy.evaluation')>0},
    {id:'audition',name:'Make it through the TV auditions',how:'Get at least two yeses from the judges at The Golden Mic\'s open auditions in Studio 4 at the Backlot.',needs:'talent-show',
     // Through means the judges said yes: a live round survived, or an audition whose season didn't end at the auditions.
     check:q=>q.log('talent.round')>0||q.items('talent.audition').some(a=>!q.items('talent.out').some(o=>o.season===a.season&&o.stage==='audition'))},
   ]},
   {id:'debut',name:'The debut',line:'Media training, matching outfits, a number one.',goals:[
    {id:'media',name:'Media training',how:'Do media training at Peach Records.',check:q=>q.move('label.media-training')>0},
    {id:'music-show',name:'Win the weekly music show',how:'Take the trophy at Yeouido Broadcast Hall, or hit number 1 on the Hot 100.',check:q=>q.offer('music-show-win')>0||q.songs.some(p=>q.charted(p,1))},
    {id:'comeback',name:'Join a K-pop comeback',how:'Say yes when a K-pop group wants you on their comeback.',check:q=>q.offer('kpop-collab')>0},
   ]},
   {id:'tour',name:'The world tour',line:'Screaming fans, stadiums, room service at 3am.',goals:[
    {id:'stadiums',name:'Stadium shows with screaming fans',how:'Say yes to a Japan dome tour, or go on a world stadium tour.',check:q=>q.offer('dome-tour')+q.action('fame.tour',4)>0},
    {id:'merch',name:'Merch and endorsements finally boost the pay',how:'Launch a tour with merch and show up for a brand endorsement.',check:q=>q.tours.some(t=>t.merchPlan||t.sales?.totals?.merch>0)&&q.offer('brand-endorsement')>0},
   ]},
   {id:'split',name:'The split',line:'A hiatus, a lawyer, and a sound that\'s only yours.',goals:[
    {id:'hiatus',name:'Go on hiatus',how:'Announce a hiatus from your Star screen.',check:q=>q.action('celebrity.announcement',2)>0},
    {id:'solo',name:'Find a solo sound',how:'Release an album in a different genre from your first.',check:q=>q.genres(q.albums).size>=2},
    {id:'house',name:'A first real house',how:'Buy a home.',check:q=>q.owns('Real Estate')>0},
    {id:'solo-hit',name:'The solo album hits big',how:'Get an album certified Platinum.',check:q=>q.certCount('Platinum','Album')>0},
   ]},
  ],
  scars:[
   {id:'lip-sync',name:'Lip-sync exposed',line:'The voice gave out and the playback didn\'t.',check:q=>q.event('lip-sync')>0},
   {id:'hidden',name:'The hidden relationship',line:'A secret fling the fans weren\'t supposed to know about.',check:q=>(q.s.star.love?.flings||[]).length>0||q.notice('caught')>0},
   {id:'breakdown',name:'Lonely in a stadium',line:'Collapsed on tour, surrounded by people.',check:q=>q.event('collapse')+q.log('burnout.collapse')>0},
  ]},

 {id:'indie',name:'Indie darling',title:'Indie Darling',icon:'🌙',stat:STAR,look:LOOK.moss,origin:'garage-band',
  tagline:'Coffeehouse open mics to a festival headline, on your own terms.',
  story:'A self-released EP, a blogger\'s glowing review, a van tour selling merch at every show, a song in a TV drama, and the major-label deal you turned down.',
  chapters:[
   {id:'before',name:'Before fame',line:'House parties, coffeehouses, a friend group that books each other\'s gigs.',goals:[
    {id:'open-mic',name:'Play the coffeehouse open mic',how:'Play the open mic at The Lantern.',needs:'lantern',check:q=>q.move('lantern.open-mic')>0},
    {id:'busk',name:'Play for anyone who\'ll listen',how:'Busk on Poppywood Pier or play an acoustic set at the Concert Arena.',check:q=>q.move('pier.busk')+q.move('arena.acoustic')>0},
   ]},
   {id:'grind',name:'The grind',line:'An EP on your own, a blog post, a tiny advance.',goals:[
    {id:'ep',name:'Self-release an EP',how:'Release music on your own through DistroKid (the label action on your Star screen), or release while unsigned.',check:q=>q.action('fame.label')>0||q.released.some(p=>!p.deal&&p.type!=='Promotional Tours')},
    {id:'review',name:'A glowing review',how:'Get a Pitchfork score of 8.0 or more.',check:q=>q.released.some(p=>q.pitchfork(p)>=8)},
    {id:'small-label',name:'A small label deal',how:'Sign an indie label\'s term sheet.',check:q=>q.signed('indie')},
   ]},
   {id:'break',name:'The break',line:'A van, a cabin, a TV drama, and an opening slot.',goals:[
    {id:'van',name:'Tour in a van and sell merch',how:'Launch a tour with merch.',check:q=>q.tours.some(t=>t.merchPlan||t.sales?.totals?.merch>0)},
    {id:'adored',name:'A critically adored album',how:'Get a Metascore of 85 or more.',check:q=>q.albums.some(a=>q.metascore(a)>=85)},
    {id:'drama',name:'A song in a TV drama',how:'Say yes when a TV drama wants one of your songs.',needs:'placements',check:q=>q.log('sync.placed')>0},
    {id:'opener',name:'Open on a big tour',how:'Say yes to an opening slot from a B-list star or bigger.',check:q=>q.offer('opening-slot',2)>0},
   ]},
   {id:'rise',name:'The rise',line:'Turning down the majors, a home studio, a partner who plays too.',goals:[
    {id:'turn-down',name:'Turn down a major label',how:'Decline a major label\'s offer on the Record Label page.',check:q=>q.declinedLabel('major')},
    {id:'home-studio',name:'Add a home studio',how:'Cut a track in your home studio.',check:q=>q.move('home.studio-session')>0},
    {id:'partner',name:'Partner with another musician',how:'Date or marry someone from your circle.',check:q=>q.dating()||q.married()},
   ]},
   {id:'peak',name:'The peak',line:'Headliner, year-end lists, a label of your own.',goals:[
    {id:'headline',name:'Festival headliner and the year-end lists',how:'Headline a festival and get a Metascore of 85 or more.',check:q=>q.offer('festival-slot',3)+q.action('fame.festival',3)>0&&q.albums.some(a=>q.metascore(a)>=85)},
    {id:'mentor',name:'Run a label and mentor young artists',how:'Start your own label and sign someone.',needs:'own-label',check:q=>q.log('label.signed')>0},
    {id:'grammy',name:'A Grammy nomination',how:'Earn any Grammy nomination.',check:q=>q.nominations>0},
   ]},
  ],
  scars:[
   {id:'shelved',name:'The rent you missed',line:'Four roommates and the rent still came up short.',check:q=>q.log('trigger:debt')>0},
   {id:'sold-out',name:'Accused a friend of selling out',line:'And lost the friendship.',check:q=>q.drama('social:breakup')>0},
  ]},

 {id:'tortured',name:'Tortured singer-songwriter',title:'Poet Laureate of Heartbreak',icon:'🕯️',stat:STAR,look:LOOK.night,origin:'quiet-loner',
  tagline:'The songs make people cry. Writing about pain doesn\'t mean living in it.',
  story:'Coffee shops and open mics, a raw acoustic album, a song in a film at the emotional moment, therapy, and the devastating breakup album that becomes a generational touchstone.',
  chapters:[
   {id:'grind',name:'The grind',line:'Nights washing dishes, days writing.',goals:[
    {id:'cry',name:'Songs that make people cry',how:'Play the Sunday acoustic night at The Lantern, or an acoustic set at the Concert Arena.',check:q=>q.move('lantern.acoustic')+q.move('arena.acoustic')>0},
    {id:'piano',name:'Write from scratch',how:'Write a song from scratch at the piano at Starlight Studios three times.',count:q=>q.move('studio.write'),of:3},
    {id:'demo',name:'Local radio plays the demo',how:'Get played on WPOP 88.1 college radio.',check:q=>q.action('fame.radio')>0},
    {id:'raw',name:'Self-release a raw acoustic album',how:'Release an album while you\'re not signed.',check:q=>q.albums.some(a=>!a.deal)},
   ]},
   {id:'break',name:'The break',line:'A famous artist sings your song back to you.',goals:[
    {id:'covered',name:'A famous artist takes your song further',how:'Say yes when a DJ wants to remix your single.',check:q=>q.offer('remix-offer')>0},
    {id:'film',name:'A song in a film at the emotional moment',how:'Say yes when a film wants one of your songs.',needs:'placements',check:q=>q.log('sync.placed')>0},
    {id:'therapy',name:'Start therapy',how:'See your therapist at the Linden Wellness Centre.',needs:'wellness',check:q=>q.move('wellness.therapy')>0},
    {id:'solo-tour',name:'A small label and a solo tour',how:'Sign with any label and launch a tour.',check:q=>q.signed()&&q.tours.length>0},
   ]},
   {id:'peak',name:'The peak',line:'The album that becomes a touchstone.',goals:[
    {id:'breakup-album',name:'Write the devastating breakup album',how:`Release an album within ${BREAKUP_WEEKS} weeks of a breakup.`,check:q=>releasedAfter(q.albums,q.exes().map(e=>e.week),BREAKUP_WEEKS)},
    {id:'soty',name:'A Song of the Year nomination',how:'Get nominated for the Grammy for Song of the Year.',check:q=>q.nominated(/Song of the Year/)},
    {id:'cabin',name:'A quiet cabin outside the city',how:'Buy a home outside Poppywood.',check:q=>q.ownsAwayHome()},
    {id:'others',name:'Write for others and speak out',how:'Sign a songwriting deal, and speak on a celebrity panel.',check:q=>q.offer('songwriting-deal')>0&&q.offer('panel')>0},
   ]},
  ],
  scars:[
   {id:'drinking',name:'The bottle after the breakup',line:'Partied until someone said the word rehab.',check:q=>q.story('rehab-in')+q.story('rehab-dodged')+q.story('rehab-meltdown')>0},
   {id:'burned',name:'Burned it down',line:'Pulled a partner into the drama and lost them.',check:q=>q.exes().length>=2},
  ]},

 {id:'nepo-baby',name:'Nepo baby',title:'Rightful Heir',icon:'🗝️',stat:CELEB,look:LOOK.gold,origin:'famous-parent',requires:'famous-parent',
  locked:'Only a career that starts with a famous parent can live this story.',
  tagline:'Everyone knows the last name. Now make them learn the first.',
  story:'Dinner with a top producer, a guest spot on the parent\'s tour, a magazine cover before the first single and the "industry plant" reviews. Then the self-written album that proves it.',
  chapters:[
   {id:'start',name:'The start',line:'A parent\'s contact opens every door.',goals:[
    {id:'dinner',name:'Dinner with a top producer',how:'Say yes to a producer\'s session or a private dinner on the Serenade.',check:q=>q.offer('producer-session')+q.offer('private-gathering')>0},
    {id:'vintage',name:'The vintage-chic image',how:'Thrift a new look, or do the style action on your Star screen.',check:q=>q.action('starQuality.style')>0},
    {id:'guest',name:'A guest spot on your parent\'s tour',how:'Say yes to an opening slot.',check:q=>q.offer('opening-slot')>0},
   ]},
   {id:'debut',name:'The debut',line:'The magazine cover came before the music.',goals:[
    {id:'major',name:'A big advance from a major',how:'Sign a major label\'s term sheet.',check:q=>q.signed('major')},
    {id:'cover-first',name:'A magazine cover before the first single',how:'Show up for a magazine cover before you\'ve released a single.',check:q=>q.log('cover.before-music')>0},
    {id:'own-it',name:'Own the privilege',how:'Go on a podcast and tell your story on the Backlot.',check:q=>q.move('backlot.podcast')>0},
   ]},
   {id:'rise',name:'The rise',line:'The self-written album. Therapy. A private life.',goals:[
    {id:'self-written',name:'Prove it with a self-written album',how:'Release an album with no outside collaborators.',check:q=>q.albums.some(noOutsiders)},
    {id:'bigger',name:'Collab with a bigger star',how:'Say yes to a collaboration offer from an A-list star.',check:q=>q.offer('collab-offer',3)>0},
    {id:'therapy',name:'Therapy, sleep and quiet time',how:'See your therapist and start a sleep routine at the Linden Wellness Centre.',needs:'wellness',check:q=>q.move('wellness.therapy')>0&&q.move('wellness.sleep')>0},
    {id:'exclusive',name:'An exclusive home and a private love life',how:'Own a penthouse or better and date someone from your circle.',check:q=>(q.ownsHome(2)||q.residence()?.home==='penthouse')&&(q.dating()||q.married())},
   ]},
   {id:'peak',name:'The peak',line:'Nominated for the work itself.',goals:[
    {id:'nominated',name:'Nominated for the work',how:'Earn a Grammy nomination.',check:q=>q.nominations>0},
    {id:'fund',name:'Fund young artists with no connections',how:'Fund the music programme at your old school (the donation action), or sign an artist to your own label.',check:q=>q.action('celebrity.donation',1)+q.log('label.signed')>0},
   ]},
  ],
  scars:[
   {id:'plant',name:'Industry plant',line:'The reviews talked about your parent, not your record.',check:q=>q.albums.some(a=>q.metascore(a)&&q.metascore(a)<60)},
   {id:'coping',name:'Coping',line:'The pressure to prove yourself ended in a rehab conversation.',check:q=>q.story('rehab-in')+q.story('rehab-dodged')+q.story('rehab-meltdown')>0},
  ]},

 {id:'producer',name:'Producer turned artist',title:'Hitmaker',icon:'🎚️',stat:STAR,look:LOOK.night,origin:'bedroom-producer',
  tagline:'Your tag was on the hits. Now your name is on the cover.',
  story:'Beats for local rappers, a first hit credit, a publishing deal and a real studio. A label offers a solo project, and you fill it with every artist who owes you one.',
  chapters:[
   {id:'grind',name:'The grind',line:'A cracked laptop and beats sent out for free.',goals:[
    {id:'bedroom',name:'Beats in the bedroom',how:'Record a demo in your bedroom at home.',check:q=>q.move('home.demo')>0},
    {id:'beat',name:'A rising rapper uses your beat',how:'Make a beat for a roster artist at Starlight Studios.',needs:'producing',check:q=>q.log('producer.beat')>0},
    {id:'credit',name:'First hit credit',how:'Have a song you produced for someone chart.',needs:'producing',check:q=>q.log('producer.credit-chart')>0},
    {id:'publishing',name:'A publishing deal',how:'Sign a songwriting deal with a publisher.',check:q=>q.offer('songwriting-deal')>0},
   ]},
   {id:'break',name:'The break',line:'A real studio and a label that wants your own record.',goals:[
    {id:'studio',name:'Build a studio',how:'Cut a track in your home studio.',check:q=>q.move('home.studio-session')>0},
    {id:'solo',name:'A label offers a solo project',how:'Sign any label\'s term sheet.',check:q=>q.signed()},
    {id:'tag',name:'A signature tag and a mask',how:'Change your look in the glam room at home.',needs:'restyle',check:q=>q.log('look.changed')>0},
   ]},
   {id:'peak',name:'The peak',line:'Your album, everyone\'s on it.',goals:[
    {id:'guests',name:'A solo album stacked with big guests',how:'Release an album with four or more collaborators across its songs.',check:q=>q.albums.some(a=>(a.childPackageIds||[]).reduce((t,id)=>t+((q.released.find(p=>p.id===id)?.collaborators||[]).length),0)+q.collabs(a)>=4)},
    {id:'headline',name:'Festival headliner and an award',how:'Headline a festival and win any award.',check:q=>q.offer('festival-slot',3)+q.action('fame.festival',3)>0&&q.awards.length>0},
    {id:'gear',name:'A sample pack and a gear brand',how:'Set up a Technology brand on the Lifestyle Site.',check:q=>q.brand('Technology')},
   ]},
  ],
  scars:[
   {id:'sample',name:'The uncleared sample',line:'Sued over a song.',check:q=>q.event('song-lawsuit')>0},
   {id:'credit-stolen',name:'Credit stolen',line:'A bigger name took the credit for your idea.',check:q=>q.story('feat-pulled')>0},
  ]},

 {id:'legacy',name:'Legacy act',title:'Living Legend',icon:'🏛️',stat:FAME,look:LOOK.ember,origin:'garage-band',
  tagline:'Era-defining albums, a slump, and a farewell tour with a standing ovation.',
  story:'A first big radio hit, stadium years and an island you didn\'t need. Then the slump, the lawsuit over old royalties, the box set and documentary, and a new generation finding you through a TV show.',
  chapters:[
   {id:'grind',name:'The grind',line:'Five nights a week and a radio hit that changes everything.',goals:[
    {id:'radio',name:'The first big radio hit',how:'Top the Billboard Radio Songs chart (the radio action at the top tier), or land heavy rotation.',check:q=>q.action('fame.radio',3)>0},
   ]},
   {id:'golden',name:'The golden years',line:'Era-defining albums, stadiums and excess.',goals:[
    {id:'era',name:'Era-defining albums',how:'Have three albums certified Platinum.',count:q=>q.certCount('Platinum','Album'),of:3},
    {id:'stadiums',name:'Stadium tours and awards',how:'Go on a world stadium tour and win three awards.',check:q=>q.action('fame.tour',4)+q.offer('concert-booking',4)>0&&q.awards.length>=3},
    {id:'island',name:'Excess: buy an island',how:'Own a private island.',check:q=>q.ownsHome(5)},
    {id:'look',name:'One iconic look',how:'Change your look in the glam room at home.',needs:'restyle',check:q=>q.log('look.changed')>0},
   ]},
   {id:'slump',name:'The slump',line:'Ten years in. Who owns the old songs?',goals:[
    {id:'decade',name:'Ten years in the business',how:'Keep your career going for ten years.',count:q=>q.years,of:10},
    {id:'royalties',name:'Win back what you\'re owed',how:'Re-record or buy back your masters, or win a case in court.',check:q=>q.story('masters-done')+q.courtWins()>0},
   ]},
   {id:'legacy',name:'The legacy',line:'A box set, a documentary, a new generation and a farewell.',goals:[
    {id:'box-set',name:'A box set and a documentary',how:'Release a 10-year anniversary edition of an album and release a documentary.',check:q=>q.released.some(p=>/10.?Year|Anniversary/i.test(p.name)&&p.deluxeOf)&&(q.action('celebrity.documentary')>0||q.offer('documentary-offer')>0||(q.s.lifestyle?.documentaries||[]).length>0)},
    {id:'new-gen',name:'A song in a hit show finds a new generation',how:'Say yes when a TV show wants one of your old songs.',needs:'placements',check:q=>q.log('sync.placed')>0},
    {id:'catalog',name:'Sell the catalogue',how:'Sell your catalogue at Peach Records.',needs:'hall-of-fame',check:q=>q.log('legacy.catalog-sold')>0},
    {id:'farewell',name:'The farewell tour and the Hall of Fame',how:'Announce your retirement on live TV and be inducted into the Hall of Fame.',needs:'hall-of-fame',check:q=>q.action('celebrity.announcement',4)>0&&q.log('legacy.hall-of-fame')>0},
   ]},
  ],
  scars:[
   {id:'drained',name:'The business manager',line:'Someone drained the accounts while you were on the road.',check:q=>q.event('theft')>0},
   {id:'divorce',name:'Married, divorced, married again',line:'Love, settled in court.',check:q=>q.log('love.divorce')>0},
   {id:'road',name:'Missed them growing up',line:'Kids at home, you on the road.',check:q=>q.kids()>0&&q.tours.length>=3},
  ]},

 {id:'rock',name:'Rock rebel',title:'Rock God',icon:'🤘',stat:FAME,look:LOOK.ember,origin:'garage-band',
  tagline:'Dive bars, a van, an arena, rehab, and the reunion everyone waited for.',
  story:'Thrift-shop leather and demos sold by hand, an opening slot, a label with a bad management deal, relentless touring. The magazine cover, the wreckage, the sobriety, the Hall of Fame.',
  chapters:[
   {id:'grind',name:'The grind',line:'Dive bars, a record-store job and demos sold at the door.',goals:[
    {id:'leather',name:'Thrift-shop leather and band tees',how:'Do the style action on your Star screen (Poppywood Vintage at the start).',check:q=>q.action('starQuality.style')>0},
    {id:'demos',name:'Sell demos by hand',how:'Sell burned demos at the door at The Lantern, or hand out signed vinyl at Peach Records.',check:q=>q.move('lantern.demos')+q.move('label.vinyl')>0},
    {id:'opener',name:'Open for a touring band',how:'Say yes to an opening slot.',check:q=>q.offer('opening-slot')>0},
   ]},
   {id:'break',name:'The break',line:'A label, a loud single and a van that never stops.',goals:[
    {id:'label',name:'Sign with a label',how:'Sign any label\'s term sheet.',check:q=>q.signed()},
    {id:'anthem',name:'Write the loud, anthemic single',how:'Get a single into the top 40.',check:q=>q.songs.some(p=>q.charted(p,40))},
    {id:'van',name:'Tour relentlessly',how:'Launch three tours.',count:q=>q.tours.length,of:3},
   ]},
   {id:'rise',name:'The rise',line:'The cover, the arena, and getting sober.',goals:[
    {id:'arena',name:'A magazine cover and an arena tour',how:'Show up for a magazine cover and tour Europe\'s arenas or bigger.',check:q=>q.offer('magazine-cover')>0&&q.action('fame.tour',3)>0},
    {id:'sober',name:'Get sober and write about the wreckage',how:'Check into rehab, then release an album.',check:q=>{const w=[...q.items('story:rehab-in'),...q.items('rehab.complete')].map(x=>x.week);return q.albums.some(a=>w.some(x=>(a.releaseWeek||0)>=x));}},
   ]},
   {id:'peak',name:'The peak',line:'The nod, the reunion, the farmhouse.',goals:[
    {id:'hall',name:'The Hall of Fame nod',how:'Be inducted into the Hall of Fame at the Grand Hall.',needs:'hall-of-fame',check:q=>q.log('legacy.hall-of-fame')>0},
    {id:'reunion',name:'The legendary reunion tour',how:'Announce a hiatus, then launch a tour afterwards.',check:q=>q.action('celebrity.announcement',2)>0&&q.tours.length>=2},
    {id:'farmhouse',name:'A farmhouse with a recording studio',how:'Buy a Hills mansion or better and cut a track in its home studio.',check:q=>q.ownsHome(3)&&q.move('home.studio-session')>0},
    {id:'family',name:'Start a family',how:'Start a family from your circle.',check:q=>q.kids()>0},
   ]},
  ],
  scars:[
   {id:'evicted',name:'Evicted',line:'The landlord finally changed the locks on the band house.',check:q=>q.log('trigger:debt')>0},
   {id:'trashed',name:'The trashed hotel room',line:'A party that got out of hand.',check:q=>q.event('party-chaos')>0},
   {id:'no-show',name:'The no-show',line:'Missed a booking and got sued for it.',check:q=>q.log('trigger:missed')>0},
   {id:'rehab',name:'Rehab',line:'The overdose scare that ended in a clinic.',check:q=>q.story('rehab-in')>0},
  ]},
];
