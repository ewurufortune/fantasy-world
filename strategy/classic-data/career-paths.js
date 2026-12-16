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
// Fantasy World's backstories (docs/world.md). The ids stay the ones Popstar used (saves, Premium, the origin art and the
// letters in hometown.js key on them); the names, lines, perks and offers are Fantasy World's own. `offers` are The
// Realms' offers (vice-city.js). `paths` still links each backstory to its Career Paths; the first is its focus.
export const ORIGINS=[
 {id:'small-town',name:'Sellsword from Bree',icon:'🗡️',line:'A notched sword, a room over the yard at The Prancing Pony and a purse that never stays full. Every road in the world runs through Bree, and you mean to ride all of them.',
  perk:'Starts with +150 Gracefulness XP. Heroes who want a riding partner and seats at high tables find you more often',xp:[{stat:STAR,amount:150}],paths:['talent-show','pop-diva','idol'],
  offers:['sl-collab','sl-guest']},
 {id:'child-actor',name:'Narnian foundling',icon:'🦁',line:'The fauns found you by the lamp-post in the Lantern Waste and Cair Paravel raised you. Every talking beast knows your story. Now you want one of your own.',
  perk:'Starts with +150 Patronage XP. Courts who want to hear from you and legends who want to join you find you more often',xp:[{stat:CELEB,amount:150}],paths:['disney-kid','actor'],
  offers:['sl-talkshow','sl-celeb-guest']},
 {id:'famous-parent',name:'Highborn second son or daughter',icon:'👑',line:'Your house’s banner hangs in every great hall. The heir gets the castle. You get a horse, a purse of gold and a name half the realm wants to see you fail.',
  perk:'Starts with +250,000 gold and +100 Renown XP. Merchants, bards and feasts find you more often',money:250000,xp:[{stat:FAME,amount:100}],paths:['nepo-baby'],
  offers:['sl-brand','sl-podcast','sl-house-party'],
  parents:[{name:'Lord Aldous Merriforth of Highmere',role:'your father',known:'has held the Highmere fords for three kings and never once been late with his levies'},{name:'Lady Isobel Starbrook',role:'your mother',known:'has sat on the high council at Stonemarch for twenty years and outlasted every rival at it'},{name:'Ser Roland Thornleigh',role:'your father',known:'won the grand melee at Stonemarch three years running, and the tapestry in the hall proves it'}]},
 {id:'bedroom-producer',name:'Hogwarts dropout',icon:'🪄',line:'Five years in the castle on the loch, a wand you’re good with and a Charms exam you walked out of. You’d rather learn out on the road.',
  perk:'Starts with +150 Gracefulness XP. Places in the lists and heroes who want a riding partner find you more often',xp:[{stat:STAR,amount:150}],paths:['producer','soundcloud'],
  offers:['sl-showmatch','sl-collab']},
 {id:'the-block',name:'Hobbit who left the Shire',icon:'🍄',line:'All of Bywater watched you grow up, and all of Bywater thinks you’ve gone a bit cracked. They’ll be the first at the Green Dragon every time a tale of you comes in.',
  perk:'Starts with +150 Renown XP. Admirers who want to meet you and calls for help find you more often',xp:[{stat:FAME,amount:150}],paths:['trap','mogul'],
  offers:['sl-meetup','sl-charity']},
 {id:'quiet-loner',name:'Night’s Watch deserter turned honest',icon:'🐦‍⬛',line:'Two winters at Castle Black, one night you rode south and never looked back. You hid your face long enough. Now you mean to earn the right to show it.',
  perk:'Starts with +150 Gracefulness XP. Bards and seats at high tables find you more often',xp:[{stat:STAR,amount:150}],paths:['recluse','tortured'],
  offers:['sl-podcast','sl-guest']},
 {id:'garage-band',name:'Witcher school washout',icon:'🐺',line:'Six years running the Gauntlet at Kaer Morhen, then the Trial of the Grasses said no. You kept the sword forms. Now you need a crowd to prove it.',
  perk:'Starts with +100 Renown and +75 Gracefulness XP. Quidditch matches, dares and challengers find you more often',xp:[{stat:FAME,amount:100},{stat:STAR,amount:75}],paths:['rock','indie','legacy','reinvention'],
  offers:['sl-football','sl-challenge','sl-fight']},
 {id:'always-online',name:'Novigrad street bard',icon:'🪕',line:'You’ve sung on Hierarch Square since you were twelve. You know which song will be in every tavern by Sunday before anyone else does.',
  perk:'Starts with +150 Patronage XP. Craftsmen, merchants and dares find you more often',xp:[{stat:CELEB,amount:150}],paths:['tiktok'],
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
 {id:'pop-diva',name:'Court singer',title:'Voice of the Realm',icon:'👑',stat:STAR,look:LOOK.rose,origin:'small-town',
  tagline:'From the Pony’s common room to singing for the king at the Red Keep.',
  story:'Songs learned at your mother’s knee, a lute and a good cloak, a patron at court, then a season so grand every hall in Westeros copies your colours.',
  chapters:[
   {id:'start',name:'The start',line:'A herald has to hear you before anyone else will.',goals:[
    {id:'ar',name:'Sing for the heralds',how:'Sing for the master of revels at the Red Keep, or for Barliman Butterbur in The Prancing Pony’s common room.',check:q=>q.move('label.pitch')+q.move('label.boss')>0},
    {id:'polish',name:'Get a proper cloak',how:'Say yes to a Novigrad tailor’s offer, or have your cloak made over at the Street of Steel.',check:q=>q.offer('stylist-offer')+q.action('starQuality.style',1)>0},
    {id:'deal',name:'Win a patron',how:'Swear yourself to a patron house that offers you its protection.',check:q=>q.signed()},
   ]},
   {id:'debut',name:'The debut',line:'One perfect song in the Great Hall at Winterfell, and the bards do the rest.',goals:[
    {id:'tv-vocal',name:'Sing at a great feast',how:'Sing in the Great Hall at Winterfell, or hold the high note at the victory feast at the Tourney Grounds.',check:q=>q.action('fame.talk-show',2)+q.move('arena.big-note')>0},
    {id:'top10',name:'Have your song in every tavern',how:'Get one of your songs sung in ten taverns between Bree and Novigrad.',check:q=>q.songs.some(p=>q.charted(p,10))},
    {id:'routine',name:'Rehearse until the dance is in your bones',how:'Dance a full court dance at Cair Paravel three times.',count:q=>q.move('arena.routine')+q.offer('choreographer'),of:3},
    {id:'duet',name:'Sing with a legend',how:'Say yes when a legend wants to sing beside you.',check:q=>q.offer('collab-offer',2)>0},
   ]},
   {id:'era',name:'The season',line:'New colours, new songs and a banner of your own. This is your season.',goals:[
    {id:'concept',name:'Begin a season of your own',how:'Announce your season three weeks ahead and have two tapestries woven for its songs.',check:q=>q.albums.some(a=>a.announced&&q.videos.filter(v=>(a.childPackageIds||[]).includes((v.childPackageIds||[])[0])).length>=2)},
    {id:'diva-life',name:'Live like a queen of song',how:'Own a hall, a swan ship and two horses worth 250,000 gold or more.',check:q=>q.ownsHome(3)&&q.ownsJet()&&q.carsOver(250000)>=2},
    {id:'stadium',name:'Sing at the biggest feast there is',how:'Sing at the Coronation at Cair Paravel, or ride a tour of every great hall in Westeros.',check:q=>q.offer('tv-appearance',4)+q.action('fame.tour',4)>0},
   ]},
   {id:'peak',name:'The peak',line:'A standing place at court, and a perfume named after you in Hogsmeade.',goals:[
    {id:'residency',name:'Win a standing place at court',how:'Say yes when the Red Keep offers you a standing place in the king’s hall.',check:q=>q.offer('residency')>0},
    {id:'beauty',name:'Launch a perfume in Hogsmeade',how:'Have Honeydukes’ neighbours bottle a perfume in your name.',check:q=>q.brand('Beauty')},
    {id:'family',name:'Start a family',how:'Start a family with your love, from your circle.',check:q=>q.kids()>0},
    {id:'rest',name:'Rest the voice',how:'Take a week of quiet at Rivendell and walk in Elrond’s gardens.',needs:'wellness',check:q=>q.move('wellness.vocal-rest')>0&&q.move('wellness.therapy')>0},
   ]},
  ],
  scars:[
   {id:'tabloid-romance',name:'The heralds’ romance',line:'Courted another famous name in public, and the heralds never left you alone.',check:q=>q.story('pr-done')+q.story('pr-exposed')>0||q.dating()&&q.event('bad-photo')+q.event('car-chase')>0},
   {id:'skimmed',name:'The ledger doesn’t add up',line:'Someone you trusted took gold from your strongbox.',check:q=>q.event('theft')>0},
   {id:'meltdown',name:'The fainting',line:'Collapsed from exhaustion in front of a whole hall.',check:q=>q.event('collapse')+q.log('burnout.collapse')>0},
  ]},

 {id:'tiktok',name:'Tavern-song sensation',title:'The Song on Every Lip',icon:'📱',stat:CELEB,look:LOOK.teal,origin:'always-online',
  tagline:'Forty listeners a night, then one verse that swept the Continent.',
  story:'A lute and a loud voice, a chorus every tavern in Novigrad learned in a week, a scramble to prove it wasn’t luck, and the long work of keeping the crowd that found you by chance.',
  chapters:[
   {id:'before',name:'Before fame',line:'Sing, sing, sing. Somebody bigger has to notice.',goals:[
    {id:'post',name:'Sing in the square',how:'Sing on Hierarch Square in Novigrad five times.',count:q=>q.tiktokPosts(),of:5},
    {id:'duet',name:'Share a song with a bigger bard',how:'Sing a verse with a bard bigger than you.',check:q=>q.featuredPosts()>0},
   ]},
   {id:'explosion',name:'The explosion',line:'One chorus is everywhere. The letters pour in.',goals:[
    {id:'viral',name:'Have a song catch fire',how:'Have a song of yours sung in every tavern on the Novigrad waterfront.',check:q=>q.viralPosts().length>0},
    {id:'fast',name:'Finish the whole ballad before it fades',how:'Finish the full ballad within two weeks of your chorus catching on.',check:q=>releasedAfter(q.singles,q.viralPosts().map(p=>p.week),2)},
    {id:'read',name:'Read the oath before you swear it',how:'Ask for better terms before you swear yourself to any patron.',check:q=>q.log('label.countered')>0},
   ]},
   {id:'scramble',name:'The scramble',line:'Great halls, the king’s court and a new city to live in.',goals:[
    {id:'chart',name:'Be sung in two realms',how:'Have a song sung in Westeros and on the Continent in the same season.',check:q=>q.songs.some(p=>q.charted(p)&&(p.sales?.radio?.peak||p.sales?.radio?.spins||p.sales?.radio))},
    {id:'house',name:'Move to a new city',how:'Take rooms in another city, or buy a house away from Bree.',check:q=>q.livingAway()||q.ownsAwayHome()},
    {id:'late-night',name:'A great hall and a festival stage',how:'Sing at a lord’s high table and on a festival stage.',check:q=>(q.offer('late-show')+q.offer('tv-appearance',2)+q.offer('guest-appearance',2))>0&&q.offer('festival-slot')>0},
    {id:'look',name:'Find your colours',how:'Say yes to a Novigrad tailor’s offer.',check:q=>q.offer('stylist-offer')>0},
   ]},
   {id:'long',name:'The long game',line:'Staying power is a choice you make every week.',goals:[
    {id:'break',name:'Take a real rest',how:'Tell your bannermen you’re resting for a season, or take a full week off at The Prancing Pony.',check:q=>q.action('celebrity.announcement',2)+q.log('burnout.week-off')>0},
    {id:'community',name:'Sing for the common room',how:'Sing for the common room of The Prancing Pony three times.',count:q=>q.move('home.live'),of:3},
    {id:'collab',name:'Ride with a legend',how:'Say yes when a legend wants to ride beside you.',check:q=>q.offer('collab-offer',2)>0},
    {id:'rainy-day',name:'Save for a hard winter',how:'Keep 500,000 gold you earned yourself in your strongbox.',check:q=>q.money-q.headStart>=500000},
    {id:'album',name:'Prove your staying power',how:'Have your songbook bound, then sing at a great festival.',check:q=>q.albums.length>0&&q.offer('festival-slot')+q.action('fame.festival',1)>0},
   ]},
  ],
  scars:[
   {id:'cancelled',name:'Disgraced',line:'An old insult of yours came back to light, and your patrons rode away.',check:q=>q.event('old-tweets')+q.story('posts-receipts')+q.story('posts-noshow')>0},
   {id:'first-cheque',name:'The first purse, gone',line:'Spent your first purse of gold on a horse.',check:q=>q.carsOver(0)>0&&q.albums.length===0},
   {id:'every-deal',name:'Took every coin offered',line:'A merchant house pulled its name from yours, and your bannermen noticed.',check:q=>q.event('brand-pullout')>0},
  ]},

 {id:'disney-kid',name:'Child of the court',title:'Former Court Darling',icon:'🎠',stat:CELEB,look:LOOK.violet,origin:'child-actor',
  tagline:'The darling of Cair Paravel, a spotless name, and the day you break it.',
  story:'Page at the four thrones, five years of pageants, a ballad about you on every Narnian lip. Then the turning point: a heartbreak, a new look, and a deed nobody saw coming.',
  chapters:[
   {id:'casting',name:'The court',line:'Six presentations and a dance at Cair Paravel.',goals:[
    {id:'commercial',name:'Carry a banner in a procession',how:'Carry a banner in a procession at Cair Paravel.',check:q=>q.action('fame.screen')+q.move('backlot.jingle')+q.offer('acting-role')>0},
    {id:'callbacks',name:'Win the court over',how:'Win a presentation and a dance at Cair Paravel.',check:q=>q.move('backlot.screen-test')>0&&q.move('backlot.chemistry-read')>0},
    {id:'series',name:'Win a place at court',how:'Accept a place in the royal household at Cair Paravel.',check:q=>q.offer('acting-role',1)+q.action('fame.screen',2)>0},
   ]},
   {id:'rise',name:'The rise',line:'The court loves you and the ballad is on every lip.',goals:[
    {id:'soundtrack',name:'Lend your voice to the fauns’ song',how:'Say yes when the fauns of the Lantern Waste want your voice in their winter song.',check:q=>q.offer('voice-role')>0},
    {id:'pop-deal',name:'Swear to a patron and sell your sigil',how:'Swear to a patron house and sell your own sigil.',check:q=>q.signed()&&q.offer('business-launch')+q.offer('lifestyle-brand')>0},
    {id:'mall-tour',name:'Your songbook and a tour',how:'Have your songbook bound and ride a tour of the great halls.',check:q=>q.albums.length>0&&q.tours.length>0},
   ]},
   {id:'turning',name:'The turning point',line:'The spotless name starts to feel like a cage.',goals:[
    {id:'chop',name:'Change your look',how:'Cut your hair and change your colours in your room at The Prancing Pony.',needs:'restyle',check:q=>q.log('look.changed')>0},
    {id:'edgier',name:'Turn heads',how:'Wear something daring at The Chameleon, or in the champions’ procession at the Tourney Grounds.',check:q=>q.move('club.outfit')+q.move('arena.stage-outfit')+q.action('celebrity.outfit',1)>0},
    {id:'breakup-album',name:'Write the heartbreak songs',how:'Have a songbook bound within eight weeks of a heartbreak.',check:q=>releasedAfter(q.albums,q.exes().map(e=>e.week),BREAKUP_WEEKS)},
   ]},
   {id:'peak',name:'The peak',line:'The realms respect the new you. Now look after yourself.',goals:[
    {id:'host',name:'Host the great feast',how:'Host the victory feast at the Tourney Grounds when the court asks.',check:q=>q.offer('guest-appearance',4)+q.action('fame.talk-show',4)>0},
    {id:'year-off',name:'Take a year away',how:'Tell your bannermen you’re resting for a season, or take a full week off.',check:q=>q.action('celebrity.announcement',2)+q.log('burnout.week-off')>0},
    {id:'away',name:'Buy a house far from court',how:'Buy a house far from Bree.',check:q=>q.ownsAwayHome()},
   ]},
  ],
  scars:[
   {id:'breakup',name:'The public heartbreak',line:'Your first great romance ended in every herald’s mouth.',check:q=>q.exes().length>0},
   {id:'night-out',name:'The night out in every song',line:'One night at The Chameleon, one verse everyone sings.',check:q=>q.log('trigger:partying')>0},
   {id:'burnout',name:'Spent in private',line:'Exhaustion caught up with you in front of a crowd.',check:q=>q.event('collapse')+q.log('burnout.collapse')>0},
  ]},

 {id:'actor',name:'Player turned bard',title:'Stage-to-Saga Hero',icon:'🎭',stat:FAME,look:LOOK.night,origin:'child-actor',
  tagline:'Famous for the role. Now make them believe the deeds.',
  story:'A great role with a travelling company, your face on every playbill, a vain ballad the bards laughed at, then the slow road back: small taverns, lessons in Rivendell and a song the court remembers.',
  chapters:[
   {id:'acting',name:'The player’s break',line:'One role and suddenly everyone knows your face.',goals:[
    {id:'breakout',name:'Land a great role',how:'Take a leading role with a travelling company in Novigrad.',check:q=>q.offer('acting-role',2)+q.action('fame.screen',2)>0},
    {id:'cheque',name:'Spend the first big purse',how:'Buy a horse, and move into rooms of your own or better.',check:q=>q.carsOver(0)>0&&(['home','penthouse'].includes(q.residence()?.home||q.residence()?.kind)||q.ownsHome(1))},
    {id:'covers',name:'Be on every playbill',how:'Have your portrait painted for three playbills.',count:q=>q.offer('magazine-cover')+q.offer('cover-story'),of:3},
   ]},
   {id:'music',name:'The turn to song',line:'Singing in a play was the easy part.',goals:[
    {id:'role',name:'Sing in a play',how:'Sing in a play at the Rosemary and Thyme, or stand in for the lead at a Cair Paravel masque.',check:q=>q.move('broadway.audition')+q.move('westend.understudy')+q.offer('broadway-lead')+q.offer('westend-lead')>0},
    {id:'soundtrack',name:'Write a song for a play',how:'Say yes when a company wants a song from you.',needs:'placements',check:q=>q.offer('soundtrack-offer')>0},
    {id:'name-deal',name:'Swear on your name alone',how:'Swear to a patron house while your Patronage is higher than your Renown.',check:q=>q.log('label.signed-on-name')>0},
    {id:'small-rooms',name:'Earn respect in small rooms',how:'Win over the common room at The Prancing Pony, or play a quiet set at The Chameleon.',check:q=>q.move('apollo.amateur')+q.move('arena.acoustic')+q.move('lantern.acoustic')>0},
   ]},
   {id:'peak',name:'The peak',line:'Plays and songs on the same calendar, and both taken seriously.',goals:[
    {id:'fyc',name:'Have the court notice your song',how:'Petition the small council for an honour, then attend the Tourney of the Hand.',check:q=>q.move('events.fyc')>0&&q.action('celebrity.ceremony',4)+q.offer('award-invite',4)+q.offer('red-carpet-invite',4)>0},
    {id:'lessons',name:'Take singing lessons',how:'Say yes to lessons from a singing master in Rivendell.',check:q=>q.offer('vocal-coach')>0},
    {id:'marry',name:'Marry another player or bard',how:'Marry your love, from your circle.',check:q=>q.married()},
    {id:'balance',name:'Balance plays and songs',how:'Have a role and a songbook in the same year.',check:q=>(q.s.star.credits||[]).some(c=>q.albums.some(a=>Math.abs((a.releaseWeek||0)-c.week)<=52))},
   ]},
  ],
  scars:[
   {id:'panned',name:'The vain ballad',line:'The bards called it vanity, and they sang that instead.',check:q=>q.albums.some(a=>q.metascore(a)&&q.metascore(a)<50)},
   {id:'empty-tour',name:'The tour that lost gold',line:'Half the benches stayed empty.',check:q=>q.tours.some(t=>t.sales?.totals?.played>0&&t.sales.totals.played===t.sales.totals.shows&&t.sales.totals.selloutPct<50)},
  ]},

 {id:'trap',name:'Hero of the Shire',title:'Legend of the Shire',icon:'🔥',stat:FAME,look:LOOK.ember,origin:'the-block',
  tagline:'From the Green Dragon’s back room to a song every hobbit-hole knows.',
  story:'A pack, a walking stick and a deed nobody in Bywater believed. A tale the tinkers can’t stop telling, a lord who comes calling. Whether you rise or fall depends on who you keep close.',
  chapters:[
   {id:'street',name:'The Shire years',line:'Tall tales at the Green Dragon and a tinker who believes you.',goals:[
    {id:'mixtape',name:'Make your own way',how:'Do a great deed before any patron has your oath.',check:q=>q.albums.some(a=>!a.deal)},
    {id:'dj',name:'Get the Green Dragon talking',how:'Have your tale told at the Green Dragon in Bywater.',check:q=>q.move('club.dj-single')+q.action('fame.radio')>0},
   ]},
   {id:'break',name:'The break',line:'One tale reaches the big folk. Bree wants to hear it.',goals:[
    {id:'majors',name:'A tale draws the great houses',how:'Have a tale of yours carried to another realm, then win a patron’s offer.',check:q=>q.songs.some(p=>q.charted(p))&&(q.offer('label-offer')>0||q.signed())},
    {id:'atlanta',name:'Ride with the big folk',how:'Say yes when a hero from Bree wants you on a ride.',check:q=>q.offer('trap-feature')>0},
    {id:'pain',name:'Turn the hard nights into songs',how:'Write a song in a cell at the Gold Cloaks’ Barracks.',check:q=>q.move('police.cell-song')>0},
   ]},
   {id:'rise',name:'The rise',line:'A name people know in two words.',goals:[
    {id:'platinum',name:'Be sung in every hall',how:'Have one of your tales sung in a hundred halls.',check:q=>q.certCount('Platinum')>0},
    {id:'endorse',name:'Patrons and a tour',how:'Show up for a merchant house’s offer, and ride a tour of the great halls.',check:q=>q.offer('brand-endorsement')>0&&q.tours.length>0},
   ]},
   {id:'peak',name:'The peak or the fall',line:'Honest work, a family, and something back for Bywater.',goals:[
    {id:'business',name:'Build an honest business',how:'Put your sigil on a shop in Hogsmeade, and own land.',check:q=>q.brand()&&q.owns('Real Estate')>0},
    {id:'give-back',name:'Give back to Bywater',how:'Throw a free feast on the Party Field in Hobbiton, or give gold to the Bywater poor.',check:q=>q.move('piedmont.blockparty')+q.action('celebrity.donation')>0},
    {id:'parent',name:'Become a parent',how:'Start a family from your circle.',check:q=>q.kids()>0},
    {id:'awards',name:'Ride with the greatest and win an honour',how:'Ride with an S-list hero and win any honour.',check:q=>q.offer('collab-offer',3)+q.action('fame.collab',3)>0&&q.awards.length>0},
   ]},
  ],
  scars:[
   {id:'arrest',name:'Taken',line:'Seized by the Gold Cloaks and marched through King’s Landing.',check:q=>q.notice('arrest')>0},
   {id:'banned',name:'Barred from the gates',line:'A city decided you were trouble and shut its gates.',check:q=>q.notice('ban')>0},
   {id:'robbed',name:'Robbed',line:'Waylaid on the road or burgled at home.',check:q=>q.event('attacked')+q.event('break-in')>0},
   {id:'beef',name:'The feud',line:'A letter you sent started something real.',check:q=>q.drama('feud:started')>0},
   {id:'overdose',name:'Too much ale',line:'Feasting turned into a long talk in the Houses of Healing.',check:q=>q.story('rehab-in')+q.story('rehab-meltdown')+q.story('rehab-dodged')>0},
  ]},

 {id:'soundcloud',name:'Hedge wizard',title:'Wandless Wonder',icon:'☁️',stat:FAME,look:LOOK.violet,origin:'bedroom-producer',
  tagline:'Three new spells a week from a cupboard under the stairs at the Pony.',
  story:'Spells worked out one by one, a performance at the Three Broomsticks that changes everything, two houses bidding for you, and their gold gone in a month. Then the real work: taking charge of your own name.',
  chapters:[
   {id:'before',name:'Before fame',line:'A cupboard, a borrowed wand and friends who watch for the landlord.',goals:[
    {id:'closet',name:'Practise in your room',how:'Practise spells in your room at The Prancing Pony.',check:q=>q.move('home.demo')>0},
    {id:'flow',name:'Study the old charms',how:'Study in the library at Rivendell three times.',count:q=>q.move('studio.freestyle'),of:3},
   ]},
   {id:'grind',name:'The grind',line:'Practise, practise, practise.',goals:[
    {id:'catalog',name:'Build a book of spells',how:'Master ten spells.',count:q=>q.singles.length,of:10},
    {id:'playlist',name:'Perform at the Three Broomsticks',how:'Say yes when Madam Rosmerta wants you to perform.',check:q=>q.offer('playlist-add')>0},
   ]},
   {id:'break',name:'The break',line:'A crowd at the Three Broomsticks and every house sending owls.',goals:[
    {id:'club-tour',name:'Tour the taverns',how:'Ride a tour of the taverns between Bree and Novigrad.',check:q=>q.tours.length>0},
    {id:'bidding',name:'Start a bidding war',how:'Have two patron houses’ offers on the table at once.',check:q=>q.openLabelOffers()>=2||q.log('label.bidding-war')>0},
    {id:'studio-house',name:'Move in with your company',how:'Take rooms or a hall with your company.',check:q=>['home','penthouse'].includes(q.residence()?.home||q.residence()?.kind)||q.ownsHome(2)},
   ]},
   {id:'rise',name:'The rise',line:'Famous friends, a festival stage, a fine pair of boots.',goals:[
    {id:'stacked',name:'Debut with famous friends',how:'Have three or more heroes ride with you on one quest.',check:q=>q.albums.some(a=>q.collabs(a)>=3)||q.albums.some(a=>(a.childPackageIds||[]).reduce((t,id)=>t+((q.released.find(p=>p.id===id)?.collaborators||[]).length),0)>=3)},
    {id:'mom',name:'Look after your mum',how:'Send gold when your mum, dad, brother or cousin writes, or buy a second house.',check:q=>q.handout('parent')+q.handout('brother')+q.handout('cousin')>0||q.owns('Real Estate')>=2},
    {id:'main-stage',name:'A festival stage and fine boots',how:'Perform at a great festival and wear a Novigrad cobbler’s boots for coin.',check:q=>q.offer('festival-slot')+q.action('fame.festival',2)>0&&q.offer('brand-endorsement',2)+q.action('fame.brand',2)>0},
   ]},
   {id:'peak',name:'The peak',line:'A portrait in the hall, a tailor’s line, and a scribe always within call.',goals:[
    {id:'plaque',name:'A portrait and a tailor’s line',how:'Have your portrait hung at the Three Broomsticks and your colours sold by a Novigrad tailor.',check:q=>q.certCount('Platinum')>0&&q.brand('Fashion')},
    {id:'control',name:'Take charge of your name',how:'Buy yourself out of an oath, or found your own company.',check:q=>q.boughtOut()||q.log('label.started')>0},
    {id:'sober',name:'Give up the ale, find a trainer and a cook',how:'Train with the masters at Kaer Morhen and eat from Vesemir’s kitchen.',needs:'wellness',check:q=>q.move('wellness.trainer')>0&&q.move('wellness.chef')>0},
    {id:'gated',name:'A walled house outside the city',how:'Buy a walled hall or better.',check:q=>q.ownsHome(3)},
   ]},
  ],
  scars:[
   {id:'beef',name:'The feud by owl',line:'A feud spilled out of the letters and into the street.',check:q=>q.drama('feud:started')>0},
   {id:'lawsuit',name:'Summoned',line:'Called before the small council with your name on the charge.',check:q=>q.notice('arrest')+q.notice('lawsuit')+q.notice('charges')>0},
   {id:'advance',name:'The gold, gone',line:'Spent a patron’s gold on rings and a horse in a month.',check:q=>q.signed()&&q.money<0},
  ]},

 {id:'mogul',name:'Merchant prince',title:'Merchant Prince',icon:'💼',stat:FAME,look:LOOK.gold,origin:'the-block',
  tagline:'From selling pies at the Bree market to a merchant house of your own.',
  story:'Goods out of a pony cart, a mentor’s real shop, a breakout season. Then the house: cloth, ships of your own, apprentices of your own, halls in several cities.',
  chapters:[
   {id:'grind',name:'The grind',line:'Market days, taverns and a company that looks out for each other.',goals:[
    {id:'cypher',name:'Work the market',how:'Haggle at the Bree market.',check:q=>q.move('studio.freestyle')>0},
    {id:'crew',name:'Form a company',how:'Get invited into one of the realms’ companies and join it.',check:q=>q.cliques()>0},
    {id:'clubs',name:'Be known in the taverns',how:'Talk your way onto the stage at The Chameleon, and have your name cried by the heralds.',check:q=>q.move('club.surprise-set')>0&&q.action('fame.radio')>0},
    {id:'mentor',name:'Learn from a master',how:'Say yes when a master merchant offers to teach you.',check:q=>q.offer('producer-session')>0},
   ]},
   {id:'break',name:'The break',line:'A small patron, a great season, a house back in the Shire.',goals:[
    {id:'indie',name:'Win a small patron',how:'Swear to a small patron house.',check:q=>q.signed('indie')},
    {id:'breakout',name:'Have a breakout season',how:'Have your best season yet sung in a hundred halls.',check:q=>q.certCount('Platinum','Album')>0},
    {id:'endorse',name:'Your first great merchant offer',how:'Show up for a merchant house’s offer at B-list or above.',check:q=>q.offer('brand-endorsement',2)>0},
    {id:'home',name:'A house in the Shire',how:'Buy a house in the Realms.',check:q=>q.owns('Real Estate')>0&&q.s.player.properties.some(p=>p.type==='Real Estate'&&(p.city||'vicecity')==='vicecity')},
   ]},
   {id:'empire',name:'The merchant house',line:'Cloth, ships and apprentices of your own.',goals:[
    {id:'clothing',name:'Open a cloth house',how:'Put your colours on cloth sold in Hogsmeade.',check:q=>q.brand('Fashion')},
    {id:'equity',name:'Commission a ship',how:'Pay for a merchant ship to be built in Novigrad harbour when the offer comes.',needs:'investments',check:q=>q.log('investment.made')>0},
    {id:'sign',name:'Take on apprentices',how:'Found your own company and take someone on.',needs:'own-label',check:q=>q.log('label.signed')>0},
    {id:'feud',name:'Win a feud with a rival',how:'Win a feud with a rival before they win it from you.',check:q=>q.feudsWon()>0},
   ]},
   {id:'peak',name:'The peak',line:'A fortune, halls in several cities, and your name in the Hall of Heroes.',goals:[
    {id:'billion',name:'Become the richest in the realms',how:'Be worth a billion gold.',check:q=>q.worth()>=1e9},
    {id:'homes',name:'Halls in several cities',how:'Own halls in three different cities.',count:q=>q.homeCities(),of:3},
    {id:'give',name:'Give back and teach',how:'Found a house of charity in Minas Tirith, or teach at the Citadel.',check:q=>q.action('celebrity.donation',4)+q.action('starQuality.presence',4)>0},
    {id:'hall',name:'The Hall of Heroes and a statue',how:'Have a statue raised in your honour.',needs:'hall-of-fame',check:q=>q.log('legacy.hall-of-fame')+q.log('legacy.exhibit')>0},
   ]},
  ],
  scars:[
   {id:'bad-deal',name:'The bargain that cost a fortune',line:'Put your seal to something you shouldn’t have.',check:q=>q.event('bad-contract')>0},
   {id:'label-war',name:'The house war',line:'A public feud with a rival merchant house.',check:q=>q.drama('feud:started')>0},
   {id:'bridges',name:'Burned bridges',line:'Fell out with someone who was there at the start.',check:q=>q.handout('old-manager')+q.passed('collab-offer')>0&&q.exes().length+q.drama('feud:lost')>0},
  ]},

 {id:'recluse',name:'Hooded wanderer',title:'The Nameless Legend',icon:'🌫️',stat:STAR,look:LOOK.ink,origin:'quiet-loner',
  tagline:'No name. No face. Every inn full when the tale arrives.',
  story:'Deeds done alone at night, a great deed with no herald, a mystery the bards can’t stop feeding. You ride when you choose, and the realms wait.',
  chapters:[
   {id:'first',name:'The first deed',line:'A hood, a horse, one or two friends who know who you are.',goals:[
    {id:'home',name:'Keep to your room',how:'Practise alone in your room at The Prancing Pony.',check:q=>q.move('home.demo')>0},
    {id:'passed-on',name:'A friend passes your name on',how:'Have a friend introduce you, or win a patron’s offer.',check:q=>q.offer('intro-call')+q.offer('label-offer')>0||q.signed()},
    {id:'frugal',name:'Live plainly',how:'Save 100,000 gold of your own while still living in your room at the Pony.',check:q=>q.money-q.headStart>=100000&&(q.residence()?.home||q.residence()?.kind)==='starter'},
   ]},
   {id:'mystique',name:'The mystery',line:'Every refusal makes them want you more.',goals:[
    {id:'no-press',name:'Refuse the heralds',how:'Turn down five heralds, courts or portrait offers.',count:q=>q.passed('interview-special')+q.passed('cover-story')+q.passed('magazine-cover')+q.passed('radio-interview')+q.passed('tv-appearance'),of:5},
    {id:'no-cover',name:'Refuse a portrait',how:'Turn down a portrait offer.',check:q=>q.passed('magazine-cover')>0},
    {id:'low',name:'Keep your hood up',how:'Choose to keep a low profile, so every refusal keeps your name alive.',needs:'mystique',check:q=>q.log('mystique.on')>0},
    {id:'home-studio',name:'Train in your own yard',how:'Train in the yard of your own house.',check:q=>q.move('home.studio-session')>0},
   ]},
   {id:'surge',name:'The surge',line:'No herald, no warning. The bannermen come anyway.',goals:[
    {id:'surprise',name:'A great deed with no herald',how:'Do a great deed with no herald announcing it.',check:q=>q.albums.some(a=>!a.promoDone||!Object.keys(a.promoDone).length)},
    {id:'word',name:'Let rumour do the work',how:'Have a tale of yours sung in fifty halls.',check:q=>q.certCount('Gold','Album')>0},
    {id:'distro',name:'Keep your freedom',how:'Say yes to a patron that asks no oath of you.',check:q=>q.offer('distribution-deal')>0||q.signed('distribution')},
   ]},
   {id:'peak',name:'The peak',line:'A hidden house, rare appearances and one audience a decade.',goals:[
    {id:'remote',name:'Move somewhere far away',how:'Buy a house by the sea or an island of your own.',check:q=>q.ownsHome(4)},
    {id:'rare',name:'Rare appearances, every bench full',how:'Fill every bench on a tour of three halls or fewer.',check:q=>q.tours.some(t=>(t.sales?.totals?.shows||9)<=3&&t.sales.totals.selloutPct>=98.5)},
    {id:'oprah',name:'One rare audience',how:'Sit down with Elrond in the Hall of Fire for an audience.',check:q=>q.action('celebrity.interview',4)+q.offer('interview-special',4)>0},
   ]},
  ],
  scars:[
   {id:'leak',name:'The secret out',line:'Your true name got out before you were ready.',check:q=>q.event('leaked-song')+q.story('leak-out')>0},
   {id:'adviser',name:'The lone steward',line:'The one person you trusted with your gold took it.',check:q=>q.event('theft')>0},
  ]},

 {id:'reinvention',name:'Many-faced wanderer',title:'Shapeshifter',icon:'🦋',stat:STAR,look:LOOK.teal,origin:'garage-band',
  tagline:'A new face every season, and a tapestry of all of them at the end.',
  story:'Sword, wand and lute, a modest first season, a dramatic change in the second, a new name in the third. Some bannermen leave, more arrive.',
  chapters:[
   {id:'start',name:'The start',line:'Every craft, every look, every month.',goals:[
    {id:'genres',name:'Try every craft',how:'Do deeds with the sword, the wand and the lute.',count:q=>q.genres(q.songs).size,of:3},
    {id:'debut',name:'A first season in one craft',how:'Finish your first season.',check:q=>q.albums.length>0},
   ]},
   {id:'pivot',name:'The turn',line:'The second season looks nothing like the first.',goals:[
    {id:'shift',name:'Change your craft in the second season',how:'Spend your second season in a different craft from your first.',check:q=>{const a=[...q.albums].sort((x,y)=>(x.releaseWeek||0)-(y.releaseWeek||0));return a.length>=2&&a[1].genre!==a[0].genre;}},
    {id:'critics',name:'Win the bards over',how:'Have the bards of Novigrad praise a season of yours.',check:q=>q.albums.some(a=>q.metascore(a)>=80)},
    {id:'alter-ego',name:'Take a new name',how:'Change your look in your room at The Prancing Pony.',needs:'restyle',check:q=>q.log('look.changed')>0},
    {id:'fashion',name:'Wear a great house’s colours',how:'Say yes when a great house wants you to wear its colours.',check:q=>q.offer('fashion-ambassador')>0},
   ]},
   {id:'reinvention',name:'The reinvention',line:'Turn again. Some bannermen leave; others arrive.',goals:[
    {id:'third',name:'Turn again',how:'Spend seasons in three different crafts.',count:q=>q.genres(q.albums).size,of:3},
    {id:'aoty',name:'Deed of the Year',how:'Be named for the Deed of the Year at the Tourney of the Hand.',check:q=>q.grammys(/Album of the Year/)>0},
   ]},
   {id:'peak',name:'The peak',line:'Tapestries, a cloth house and a hall of your deeds.',goals:[
    {id:'gallery',name:'Tapestries and a cloth house',how:'Buy tapestries for your hall and put your colours on cloth.',check:q=>q.owns('Art')>0&&q.brand('Fashion')},
    {id:'parent',name:'Become a parent',how:'Start a family from your circle.',check:q=>q.kids()>0},
    {id:'retrospective',name:'A hall of your deeds',how:'Open a hall of your deeds in Minas Tirith.',needs:'hall-of-fame',check:q=>q.log('legacy.exhibit')+q.log('legacy.hall-of-fame')>0},
   ]},
  ],
  scars:[
   {id:'flop',name:'Chased a fashion',line:'A season nobody sang about.',check:q=>q.albums.some(a=>(a.weeksOut||0)>=4&&!q.charted(a,200))},
   {id:'perfectionist',name:'The perfectionist',line:'Fell out with a companion in the middle of a quest.',check:q=>q.event('set-feud')+q.move('studio.meltdown')>0},
  ]},

 // ───────────────────────────── Paths that use the new mechanics ─────────────────────────────
 {id:'talent-show',name:'Tourney champion',title:'Champion of the Lists',icon:'🎤',stat:STAR,look:LOOK.gold,origin:'small-town',
  tagline:'Nine hours waiting for your turn in the lists, ninety seconds to change your life.',
  story:'Village fairs and county melees, a friend who puts your name down without asking, a run to the final in front of the king, then the harder part: keeping the crown you won.',
  chapters:[
   {id:'grind',name:'The grind',line:'Every fair, every melee, every wedding that pays.',goals:[
    {id:'contest',name:'Win a village fair',how:'Win over the crowd at Bilbo’s Birthday Party, or win the archery at the Bree fair.',check:q=>q.move('apollo.amateur')+q.move('pier.busk')>0},
    {id:'radio',name:'Speak before a crowd',how:'Say yes when a lord wants to hear your story at his table.',check:q=>q.offer('radio-interview')>0},
    {id:'voice',name:'Learn to rest',how:'Take a week of rest at Rivendell.',needs:'wellness',check:q=>q.move('wellness.vocal-rest')>0},
   ]},
   {id:'break',name:'The break',line:'Your first tilt is in every tale.',goals:[
    {id:'audition',name:'Enter the lists',how:'Put your name down for the lists at the Tourney Grounds outside King’s Landing.',needs:'talent-show',check:q=>q.log('talent.audition')>0},
    {id:'final',name:'Make the final',how:'Survive the early rounds and the semi-final to ride in the final at the Tourney Grounds.',needs:'talent-show',check:q=>q.log('talent.final')>0},
    {id:'clip',name:'Your tilt in every tale',how:'Have a tale of your tilt carried to every realm.',check:q=>q.viralPosts().length>0},
    {id:'romance',name:'The whispered romance',how:'Start courting someone from your circle.',check:q=>q.dating()||q.married()},
   ]},
   {id:'rise',name:'The rise',line:'A patron, rooms near the Red Keep, and armour made by others.',goals:[
    {id:'win',name:'Win the whole thing',how:'Win the final tilt in front of the king.',needs:'talent-show',check:q=>q.log('talent.win')>0},
    {id:'contract',name:'Win a patron',how:'Swear to any patron house.',check:q=>q.signed()},
    {id:'apartment',name:'Leave the Pony for your own place',how:'Move into rooms of your own or better.',check:q=>['home','penthouse'].includes(q.residence()?.home||q.residence()?.kind)||q.ownsHome(1)},
    {id:'parents',name:'Buy your mother a house',how:'Send gold when your mother, father, brother or cousin writes, or buy a second house.',check:q=>q.handout('parent')+q.handout('brother')+q.handout('cousin')>0||q.owns('Real Estate')>=2},
   ]},
   {id:'peak',name:'The peak',line:'Your own colours, the grand melee, and a seat among the judges.',goals:[
    {id:'credits',name:'Ride in your own colours',how:'Do a great deed with no one else sharing the glory.',check:q=>q.albums.some(a=>noOutsiders(a))&&q.albums.length>=2},
    {id:'stadium',name:'The grand melee',how:'Ride a tour of every great tourney, or fight in the grand melee at King’s Landing.',check:q=>q.action('fame.tour',4)+q.offer('concert-booking',4)>0},
    {id:'judge',name:'A seat among the judges',how:'Sit among the judges of the lists at the Tourney Grounds.',check:q=>q.action('fame.judge',3)>0},
    {id:'wedding',name:'The wedding every herald cries',how:'Marry your love, and have a herald cry it through the streets.',check:q=>q.married()&&q.offer('cover-story')>0},
   ]},
  ],
  scars:[
   {id:'masters',name:'The patron owns your armour',line:'Swore an oath without reading it.',check:q=>q.story('masters-done')+q.story('masters-let')+q.story('masters-missed')>0},
   {id:'crunch',name:'Out of gold',line:'Spent too much, then had a bad season.',check:q=>q.log('trigger:debt')>0},
   {id:'nodules',name:'Fought through a wound',line:'Rode with a wound that hadn’t healed. The tourney went on without you.',needs:'wellness',check:q=>q.log('burnout.voice-out')>0},
  ]},

 {id:'idol',name:'Sworn company veteran',title:'Banner Bearer',icon:'💫',stat:STAR,look:LOOK.rose,origin:'small-town',
  tagline:'Drill nights at Castle Black to a company every realm knows, then the parting.',
  story:'Sword drills until midnight, the Lord Commander’s eye on you every month, a company that wins every song, and a ride through every realm. Then the parting, and a road of your own.',
  chapters:[
   {id:'casting',name:'Joining up',line:'A cold yard and a master-at-arms with a list.',goals:[
    {id:'trainee',name:'Survive the drills',how:'Drill with the recruits in the yard at Castle Black three times.',count:q=>q.move('academy.drill'),of:3},
    {id:'evaluation',name:'Pass the master-at-arms',how:'Spar for the master-at-arms at Castle Black.',check:q=>q.move('academy.evaluation')>0},
    {id:'audition',name:'Make it through the lists',how:'Win the judges’ favour in the lists at the Tourney Grounds.',needs:'talent-show',
     // Through means the judges said yes: a live round survived, or an audition whose season didn't end at the auditions.
     check:q=>q.log('talent.round')>0||q.items('talent.audition').some(a=>!q.items('talent.out').some(o=>o.season===a.season&&o.stage==='audition'))},
   ]},
   {id:'debut',name:'The first ride',line:'Drill, matching cloaks, the first victory.',goals:[
    {id:'media',name:'Learn to speak at court',how:'Take lessons in court manners at the Red Keep.',check:q=>q.move('label.media-training')>0},
    {id:'music-show',name:'Win the season’s honours',how:'Take the honours at a great tourney, or top the Hall of Heroes.',check:q=>q.offer('music-show-win')>0||q.songs.some(p=>q.charted(p,1))},
    {id:'comeback',name:'Ride with a famous company',how:'Say yes when a famous company wants you on its next ride.',check:q=>q.offer('kpop-collab')>0},
   ]},
   {id:'tour',name:'The great ride',line:'Cheering crowds, every great hall, cold suppers at midnight.',goals:[
    {id:'stadiums',name:'Ride for the great halls',how:'Say yes to a ride through the halls of Gondor, or ride a tour of every great hall.',check:q=>q.offer('dome-tour')+q.action('fame.tour',4)>0},
    {id:'merch',name:'Sigils and patrons at last',how:'Ride a tour with your own sigil sold, and show up for a merchant house’s offer.',check:q=>q.tours.some(t=>t.merchPlan||t.sales?.totals?.merch>0)&&q.offer('brand-endorsement')>0},
   ]},
   {id:'split',name:'The parting',line:'A rest, a scribe, and a road that’s only yours.',goals:[
    {id:'hiatus',name:'Take a rest',how:'Tell your bannermen you’re resting for a season.',check:q=>q.action('celebrity.announcement',2)>0},
    {id:'solo',name:'Find your own road',how:'Spend a season in a different craft from your first.',check:q=>q.genres(q.albums).size>=2},
    {id:'house',name:'A first real house',how:'Buy a house.',check:q=>q.owns('Real Estate')>0},
    {id:'solo-hit',name:'Your own great season',how:'Have a season of your own sung in a hundred halls.',check:q=>q.certCount('Platinum','Album')>0},
   ]},
  ],
  scars:[
   {id:'lip-sync',name:'Found out',line:'Someone else did the deed, and the crowd found out.',check:q=>q.event('lip-sync')>0},
   {id:'hidden',name:'The hidden romance',line:'A secret love your company wasn’t supposed to know about.',check:q=>(q.s.star.love?.flings||[]).length>0||q.notice('caught')>0},
   {id:'breakdown',name:'Lonely in a crowd',line:'Collapsed on the road, surrounded by people.',check:q=>q.event('collapse')+q.log('burnout.collapse')>0},
  ]},

 {id:'indie',name:'Free rider',title:'Free Blade',icon:'🌙',stat:STAR,look:LOOK.moss,origin:'garage-band',
  tagline:'Village fairs to the top of the Hall of Heroes, on your own terms.',
  story:'A first deed paid for yourself, a bard’s glowing verse, a cart tour selling your sigil at every stop, a song in a Novigrad play, and the crown’s oath you turned down.',
  chapters:[
   {id:'before',name:'Before fame',line:'Barn dances, taverns and friends who find each other work.',goals:[
    {id:'open-mic',name:'Play the tavern’s open night',how:'Play the open night at The Prancing Pony.',needs:'lantern',check:q=>q.move('lantern.open-mic')>0},
    {id:'busk',name:'Play for anyone who’ll listen',how:'Play by the West Gate of Bree, or a quiet set at The Chameleon.',check:q=>q.move('pier.busk')+q.move('arena.acoustic')>0},
   ]},
   {id:'grind',name:'The grind',line:'A deed of your own, a bard’s verse, a small purse.',goals:[
    {id:'ep',name:'Pay for your own deed',how:'Do a great deed with no patron behind you.',check:q=>q.action('fame.label')>0||q.released.some(p=>!p.deal&&p.type!=='Promotional Tours')},
    {id:'review',name:'A glowing verse',how:'Have a Novigrad bard praise you in verse.',check:q=>q.released.some(p=>q.pitchfork(p)>=8)},
    {id:'small-label',name:'A small patron',how:'Swear to a small patron house.',check:q=>q.signed('indie')},
   ]},
   {id:'break',name:'The break',line:'A cart, a cabin, a play, and a place in someone else’s company.',goals:[
    {id:'van',name:'Tour by cart and sell your sigil',how:'Ride a tour with your sigil sold at every stop.',check:q=>q.tours.some(t=>t.merchPlan||t.sales?.totals?.merch>0)},
    {id:'adored',name:'A season the bards adore',how:'Have the bards of Novigrad praise a season of yours.',check:q=>q.albums.some(a=>q.metascore(a)>=85)},
    {id:'drama',name:'A song in a play',how:'Say yes when a Novigrad company wants your song in its play.',needs:'placements',check:q=>q.log('sync.placed')>0},
    {id:'opener',name:'Ride in a famous company',how:'Say yes when a B-list hero or bigger wants you in their company.',check:q=>q.offer('opening-slot',2)>0},
   ]},
   {id:'rise',name:'The rise',line:'Turning down the crowns, a yard of your own, a love who rides too.',goals:[
    {id:'turn-down',name:'Turn down a crown',how:'Turn down a crown’s offer of an oath.',check:q=>q.declinedLabel('major')},
    {id:'home-studio',name:'A training yard of your own',how:'Train in the yard of your own house.',check:q=>q.move('home.studio-session')>0},
    {id:'partner',name:'Love someone who rides too',how:'Court or marry someone from your circle.',check:q=>q.dating()||q.married()},
   ]},
   {id:'peak',name:'The peak',line:'The top of the Hall, the year’s songs, a company of your own.',goals:[
    {id:'headline',name:'Top the festival and the year’s songs',how:'Lead a great festival and have the bards praise your season.',check:q=>q.offer('festival-slot',3)+q.action('fame.festival',3)>0&&q.albums.some(a=>q.metascore(a)>=85)},
    {id:'mentor',name:'Found a company and teach',how:'Found your own company and take someone on.',needs:'own-label',check:q=>q.log('label.signed')>0},
    {id:'grammy',name:'Named at the Tourney',how:'Be named for any honour at the Tourney of the Hand.',check:q=>q.nominations>0},
   ]},
  ],
  scars:[
   {id:'shelved',name:'The rent you missed',line:'Four of you in one room at the Pony, and still short for Barliman.',check:q=>q.log('trigger:debt')>0},
   {id:'sold-out',name:'Called a friend a sellout',line:'And lost the friendship.',check:q=>q.drama('social:breakup')>0},
  ]},

 {id:'tortured',name:'Wandering poet',title:'Poet of Lost Causes',icon:'🕯️',stat:STAR,look:LOOK.night,origin:'quiet-loner',
  tagline:'The songs make people weep. Writing about sorrow doesn’t mean living in it.',
  story:'Taverns and open nights, a raw songbook, a song sung at the saddest moment of a Novigrad play, long talks with Elrond, and the heartbreak songs that every realm learns by heart.',
  chapters:[
   {id:'grind',name:'The grind',line:'Nights scrubbing pots at the Pony, days writing.',goals:[
    {id:'cry',name:'Songs that make people weep',how:'Play the quiet night at The Chameleon, or a set by the fire at The Prancing Pony.',check:q=>q.move('lantern.acoustic')+q.move('arena.acoustic')>0},
    {id:'piano',name:'Write from nothing',how:'Write a song in the library at Rivendell three times.',count:q=>q.move('studio.write'),of:3},
    {id:'demo',name:'The heralds cry your song',how:'Have the heralds of Bree cry your song.',check:q=>q.action('fame.radio')>0},
    {id:'raw',name:'Bind a raw songbook yourself',how:'Have a songbook bound with no patron behind you.',check:q=>q.albums.some(a=>!a.deal)},
   ]},
   {id:'break',name:'The break',line:'A famous bard sings your song back to you.',goals:[
    {id:'covered',name:'A famous bard takes your song further',how:'Say yes when Dandelion wants to sing one of your songs.',check:q=>q.offer('remix-offer')>0},
    {id:'film',name:'A song at the saddest moment',how:'Say yes when a Novigrad company wants your song in its play.',needs:'placements',check:q=>q.log('sync.placed')>0},
    {id:'therapy',name:'Talk it through',how:'Sit with Elrond in the Hall of Fire.',needs:'wellness',check:q=>q.move('wellness.therapy')>0},
    {id:'solo-tour',name:'A small patron and a tour',how:'Swear to any patron and ride a tour of the halls.',check:q=>q.signed()&&q.tours.length>0},
   ]},
   {id:'peak',name:'The peak',line:'The songs that every realm learns by heart.',goals:[
    {id:'breakup-album',name:'Write the heartbreak songs',how:'Have a songbook bound within eight weeks of a heartbreak.',check:q=>releasedAfter(q.albums,q.exes().map(e=>e.week),BREAKUP_WEEKS)},
    {id:'soty',name:'Named for Song of the Year',how:'Be named for Song of the Year at the Tourney of the Hand.',check:q=>q.nominated(/Song of the Year/)},
    {id:'cabin',name:'A quiet cottage outside the city',how:'Buy a house far from Bree.',check:q=>q.ownsAwayHome()},
    {id:'others',name:'Write for others and speak out',how:'Swear to write songs for a patron, and speak at a lord’s table.',check:q=>q.offer('songwriting-deal')>0&&q.offer('panel')>0},
   ]},
  ],
  scars:[
   {id:'drinking',name:'The ale after the heartbreak',line:'Drank until someone sent for the Houses of Healing.',check:q=>q.story('rehab-in')+q.story('rehab-dodged')+q.story('rehab-meltdown')>0},
   {id:'burned',name:'Burned it down',line:'Dragged your love into the trouble and lost them.',check:q=>q.exes().length>=2},
  ]},

 {id:'nepo-baby',name:'Second-born heir',title:'Rightful Heir',icon:'🗝️',stat:CELEB,look:LOOK.gold,origin:'famous-parent',requires:'famous-parent',
  locked:'Only a career that starts as a highborn second son or daughter can live this story.',
  tagline:'Everyone knows the house. Now make them learn your name.',
  story:'Supper with a great lord, a place in your parent’s retinue, a portrait before your first deed and the whispers about the house’s gold. Then the deed you did alone, that proves it.',
  chapters:[
   {id:'start',name:'The start',line:'A parent’s letter opens every gate.',goals:[
    {id:'dinner',name:'Supper with a great lord',how:'Say yes to a lord’s supper, or a private supper aboard a ship at the Grey Havens.',check:q=>q.offer('producer-session')+q.offer('private-gathering')>0},
    {id:'vintage',name:'The old-house look',how:'Wear your grandmother’s cloak, or have your colours made over.',check:q=>q.action('starQuality.style')>0},
    {id:'guest',name:'A place in your parent’s retinue',how:'Say yes when a great hero wants you in their company.',check:q=>q.offer('opening-slot')>0},
   ]},
   {id:'debut',name:'The debut',line:'The portrait came before the deeds.',goals:[
    {id:'major',name:'A great purse from a crown',how:'Swear to one of the great crowns.',check:q=>q.signed('major')},
    {id:'cover-first',name:'A portrait before your first deed',how:'Sit for a portrait before you’ve done a great deed.',check:q=>q.log('cover.before-music')>0},
    {id:'own-it',name:'Own the privilege',how:'Tell your story to a bard at The Chameleon.',check:q=>q.move('backlot.podcast')>0},
   ]},
   {id:'rise',name:'The rise',line:'The deed done alone. Quiet counsel. A private life.',goals:[
    {id:'self-written',name:'Prove it alone',how:'Do a great deed with no one else sharing the glory.',check:q=>q.albums.some(noOutsiders)},
    {id:'bigger',name:'Ride with a greater hero',how:'Say yes when an S-list hero wants to ride with you.',check:q=>q.offer('collab-offer',3)>0},
    {id:'therapy',name:'Counsel, sleep and quiet',how:'Sit with Elrond and walk his gardens at Rivendell.',needs:'wellness',check:q=>q.move('wellness.therapy')>0&&q.move('wellness.sleep')>0},
    {id:'exclusive',name:'A grand hall and a private love',how:'Own a fine hall or better, and court someone from your circle.',check:q=>(q.ownsHome(2)||q.residence()?.home==='penthouse')&&(q.dating()||q.married())},
   ]},
   {id:'peak',name:'The peak',line:'Named for the deeds themselves.',goals:[
    {id:'nominated',name:'Named for the deeds',how:'Be named for an honour at the Tourney of the Hand.',check:q=>q.nominations>0},
    {id:'fund',name:'Help those with no house behind them',how:'Pay for the poor scholars at the Citadel, or take someone into your own company.',check:q=>q.action('celebrity.donation',1)+q.log('label.signed')>0},
   ]},
  ],
  scars:[
   {id:'plant',name:'The house’s puppet',line:'The bards sang about your house, not your deeds.',check:q=>q.albums.some(a=>q.metascore(a)&&q.metascore(a)<60)},
   {id:'coping',name:'Coping',line:'The weight of the name ended in the Houses of Healing.',check:q=>q.story('rehab-in')+q.story('rehab-dodged')+q.story('rehab-meltdown')>0},
  ]},

 {id:'producer',name:'Spellwright turned hero',title:'Master of Spells',icon:'🎚️',stat:STAR,look:LOOK.night,origin:'bedroom-producer',
  tagline:'Your spells won other people’s battles. Now your name is on the tale.',
  story:'Charms made for local heroes, a first great victory with your spell in it, a patron and a proper workshop. A house offers you a quest of your own, and you fill it with every hero who owes you one.',
  chapters:[
   {id:'grind',name:'The grind',line:'A cracked wand and charms given away for nothing.',goals:[
    {id:'bedroom',name:'Charms in your room',how:'Practise spells in your room at The Prancing Pony.',check:q=>q.move('home.demo')>0},
    {id:'beat',name:'A rising hero uses your charm',how:'Make a charm for a hero at Hogsmeade.',needs:'producing',check:q=>q.log('producer.beat')>0},
    {id:'credit',name:'Your first great victory',how:'Have a charm you made win someone a battle.',needs:'producing',check:q=>q.log('producer.credit-chart')>0},
    {id:'publishing',name:'A patron for your spells',how:'Swear to write spells for a patron house.',check:q=>q.offer('songwriting-deal')>0},
   ]},
   {id:'break',name:'The break',line:'A real workshop and a house that wants your own quest.',goals:[
    {id:'studio',name:'Build a workshop',how:'Work in the workshop of your own house.',check:q=>q.move('home.studio-session')>0},
    {id:'solo',name:'A house offers you a quest',how:'Swear to any patron house.',check:q=>q.signed()},
    {id:'tag',name:'A mark and a mask',how:'Change your look in your room at The Prancing Pony.',needs:'restyle',check:q=>q.log('look.changed')>0},
   ]},
   {id:'peak',name:'The peak',line:'Your quest, and every hero is on it.',goals:[
    {id:'guests',name:'A quest full of great heroes',how:'Ride a quest with four or more heroes beside you.',check:q=>q.albums.some(a=>(a.childPackageIds||[]).reduce((t,id)=>t+((q.released.find(p=>p.id===id)?.collaborators||[]).length),0)+q.collabs(a)>=4)},
    {id:'headline',name:'Lead a festival and win an honour',how:'Lead a great festival and win any honour.',check:q=>q.offer('festival-slot',3)+q.action('fame.festival',3)>0&&q.awards.length>0},
    {id:'gear',name:'A wand shop of your own',how:'Put your sigil on a wand shop in Hogsmeade.',check:q=>q.brand('Technology')},
   ]},
  ],
  scars:[
   {id:'sample',name:'The borrowed spell',line:'Called before the small council over a spell.',check:q=>q.event('song-lawsuit')>0},
   {id:'credit-stolen',name:'Credit stolen',line:'A bigger name took the glory for your idea.',check:q=>q.story('feat-pulled')>0},
  ]},

 {id:'legacy',name:'Old campaigner',title:'Living Legend',icon:'🏛️',stat:FAME,look:LOOK.ember,origin:'garage-band',
  tagline:'Deeds that defined an age, a long quiet, and a farewell ride to a standing crowd.',
  story:'A first great tale, years at the top and an island you didn’t need. Then the quiet, the quarrel over old debts, the chronicle and the tapestry, and a new generation finding you through a Novigrad play.',
  chapters:[
   {id:'grind',name:'The grind',line:'Five nights a week and one tale that changes everything.',goals:[
    {id:'radio',name:'The first great tale',how:'Have your tale cried by the heralds in every city.',check:q=>q.action('fame.radio',3)>0},
   ]},
   {id:'golden',name:'The golden years',line:'Deeds that define an age, great halls and excess.',goals:[
    {id:'era',name:'Deeds that define an age',how:'Have three seasons sung in a hundred halls.',count:q=>q.certCount('Platinum','Album'),of:3},
    {id:'stadiums',name:'Great halls and honours',how:'Ride a tour of every great hall and win three honours.',check:q=>q.action('fame.tour',4)+q.offer('concert-booking',4)>0&&q.awards.length>=3},
    {id:'island',name:'Excess: buy an island',how:'Own an island of your own.',check:q=>q.ownsHome(5)},
    {id:'look',name:'One look everyone knows',how:'Change your look in your room at The Prancing Pony.',needs:'restyle',check:q=>q.log('look.changed')>0},
   ]},
   {id:'slump',name:'The quiet',line:'Ten years in. Who remembers the old deeds?',goals:[
    {id:'decade',name:'Ten years on the road',how:'Keep riding for ten years.',count:q=>q.years,of:10},
    {id:'royalties',name:'Win back what you’re owed',how:'Win back what you’re owed, or win a hearing before the small council.',check:q=>q.story('masters-done')+q.courtWins()>0},
   ]},
   {id:'legacy',name:'The legacy',line:'A chronicle, a tapestry, a new generation and a farewell.',goals:[
    {id:'box-set',name:'A chronicle and a tapestry',how:'Have your chronicle written in Rivendell and your deeds woven in a tapestry.',check:q=>q.released.some(p=>/10.?Year|Anniversary/i.test(p.name)&&p.deluxeOf)&&(q.action('celebrity.documentary')>0||q.offer('documentary-offer')>0||(q.s.lifestyle?.documentaries||[]).length>0)},
    {id:'new-gen',name:'A play that finds a new generation',how:'Say yes when a Novigrad company wants to stage one of your old deeds.',needs:'placements',check:q=>q.log('sync.placed')>0},
    {id:'catalog',name:'Sell your chronicle',how:'Sell the rights to your chronicle in Hogsmeade.',needs:'hall-of-fame',check:q=>q.log('legacy.catalog-sold')>0},
    {id:'farewell',name:'The farewell ride and a statue',how:'Announce your last ride before the court and have a statue raised.',needs:'hall-of-fame',check:q=>q.action('celebrity.announcement',4)>0&&q.log('legacy.hall-of-fame')>0},
   ]},
  ],
  scars:[
   {id:'drained',name:'The steward',line:'Someone emptied your strongbox while you were on the road.',check:q=>q.event('theft')>0},
   {id:'divorce',name:'Married, parted, married again',line:'Love, settled before the small council.',check:q=>q.log('love.divorce')>0},
   {id:'road',name:'Missed them growing up',line:'Children at home, you on the road.',check:q=>q.kids()>0&&q.tours.length>=3},
  ]},

 {id:'rock',name:'Monster hunter',title:'Slayer of Beasts',icon:'🤘',stat:FAME,look:LOOK.ember,origin:'garage-band',
  tagline:'Village contracts, a cart, the griffin of every song, and the comeback everyone waited for.',
  story:'Second-hand armour and drowner contracts paid in turnips, a place in someone else’s hunt, a bad bargain with a patron, the road that never ends. The great beast, the wreckage, the sober years, the statue.',
  chapters:[
   {id:'grind',name:'The grind',line:'Village contracts, a job at the smithy and trophies sold at the door.',goals:[
    {id:'leather',name:'Second-hand armour and an old cloak',how:'Have your colours made over at the Street of Steel.',check:q=>q.action('starQuality.style')>0},
    {id:'demos',name:'Sell trophies by hand',how:'Sell drowner teeth at the door of The Prancing Pony, or at the Novigrad market.',check:q=>q.move('lantern.demos')+q.move('label.vinyl')>0},
    {id:'opener',name:'Join someone else’s hunt',how:'Say yes when a hunter wants you in their company.',check:q=>q.offer('opening-slot')>0},
   ]},
   {id:'break',name:'The break',line:'A patron, a loud deed and a road that never stops.',goals:[
    {id:'label',name:'Win a patron',how:'Swear to any patron house.',check:q=>q.signed()},
    {id:'anthem',name:'The deed everyone shouts about',how:'Have a deed of yours shouted in forty taverns.',check:q=>q.songs.some(p=>q.charted(p,40))},
    {id:'van',name:'Ride without rest',how:'Ride three tours of the realms.',count:q=>q.tours.length,of:3},
   ]},
   {id:'rise',name:'The rise',line:'The portrait, the great hunt, and giving up the ale.',goals:[
    {id:'arena',name:'A portrait and a great hunt',how:'Sit for a portrait and ride a hunt across the Continent or bigger.',check:q=>q.offer('magazine-cover')>0&&q.action('fame.tour',3)>0},
    {id:'sober',name:'Give up the ale and tell of the wreckage',how:'Spend time in the Houses of Healing, then finish a season.',check:q=>{const w=[...q.items('story:rehab-in'),...q.items('rehab.complete')].map(x=>x.week);return q.albums.some(a=>w.some(x=>(a.releaseWeek||0)>=x));}},
   ]},
   {id:'peak',name:'The peak',line:'The honour, the comeback, the farmhouse.',goals:[
    {id:'hall',name:'The honour',how:'Have a statue raised in your honour.',needs:'hall-of-fame',check:q=>q.log('legacy.hall-of-fame')>0},
    {id:'reunion',name:'The great comeback',how:'Tell your bannermen you’re resting for a season, then ride a tour afterwards.',check:q=>q.action('celebrity.announcement',2)>0&&q.tours.length>=2},
    {id:'farmhouse',name:'A farmhouse with a training yard',how:'Buy a walled hall or better and train in its yard.',check:q=>q.ownsHome(3)&&q.move('home.studio-session')>0},
    {id:'family',name:'Start a family',how:'Start a family from your circle.',check:q=>q.kids()>0},
   ]},
  ],
  scars:[
   {id:'evicted',name:'Thrown out',line:'Barliman finally changed the lock on your room.',check:q=>q.log('trigger:debt')>0},
   {id:'trashed',name:'The wrecked common room',line:'A feast that got out of hand.',check:q=>q.event('party-chaos')>0},
   {id:'no-show',name:'The no-show',line:'Missed a contract and got hauled before the council for it.',check:q=>q.log('trigger:missed')>0},
   {id:'rehab',name:'The bottom of the cup',line:'Too much ale, and a long stay in the Houses of Healing.',check:q=>q.story('rehab-in')>0},
  ]},
];
