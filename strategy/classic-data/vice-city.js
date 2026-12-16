// Fantasy World's own actions and opportunities. Every action here is a deed: classic-stream.js turns it into
// onlookers, bannermen, tales and tribute in your realm. Same shapes as classic-cities.js's opp() and move(), so
// classic-star.js reads them like any others. They belong to the Realms (internal city id 'vicecity').
// The stats stay the three: fame, celebrity and starQuality. Opportunities have five versions, D (small) to S (the
// biggest in the Realms), and you get the one that matches your level.
// Actions can open later: `followers` is the bannermen count that opens one, and `ev` ties an action to a great event
// at that place for a few weeks once you cross its milestone (classic-stream.js STREAM_EVENTS).
// The actions at the Realms' own places are in classic-cities.js; the ones here are at the shared places (your room at
// The Prancing Pony, The Chameleon, the Tourney Grounds, your ship, the Gold Cloaks, the small council) plus every
// event's actions. The Realms' people (classic-data/vice-people.js) join the celebrity roster here, and each
// opportunity's contacts are the people who call with it. Opportunity ids are the template's.

import {STAR} from './star.js';
import {vicePeople,viceVenues,streamCityPeople,streamCityVenues} from './vice-people.js';
import {STREAM_CITIES} from '../stream-cities/index.js';

export const VICE_CITY='vicecity';
if(!STAR.celebrities.some(c=>c.vice))STAR.celebrities.push(...vicePeople(STAR.celebrities));
/** Vice City's people, by place: who can be in the room there. */
// The other streamer cities' people join the same roster (the rankings, socials and calls read them all).
// They're kept off Popstar's celebrity list (STAR.celebrities), so Popstar's own careers never meet them.
export const STREAM_PEOPLE=STREAM_CITIES.flatMap(c=>streamCityPeople(c,STAR.celebrities));
/** Miami's people (the other streamer cities' are STREAM_PEOPLE). */
export const VICE_PEOPLE=STAR.celebrities.filter(c=>c.vice);
export const VICE_VENUES=viceVenues(VICE_PEOPLE,STAR.celebrities);
/** Who can be in the room in each streamer city beyond Miami: {cityId: {place: [ids]}}. */
export const STREAM_CITY_VENUES=Object.fromEntries(STREAM_CITIES.map(c=>[c.id,streamCityVenues(c,STREAM_PEOPLE)]));

const GRADES=['D','C','B','A','S'];
const XP=[40,90,180,320,500];
const CONTACTS=new Map();
for(const p of VICE_PEOPLE)for(const id of p.offers)(CONTACTS.get(id)||CONTACTS.set(id,[]).get(id)).push(p.name);
// A streamer city's own opportunities are brought by its own people.
for(const c of STREAM_CITIES)for(const o of c.opportunities)if(!o.call&&!o.contacts.length)o.contacts=STREAM_PEOPLE.filter(p=>p.city===c.id&&p.offers.includes(o.id)).map(p=>p.name);
function opp(id,place,stat,{blurb,caller='',kit,minutes=150,names,cash=[0,0,0,0,0],cost=[0,0,0,0,0],leadsTo=[],did,contactLine='',call=''}){
 return {id,city:VICE_CITY,place,stat,blurb,call,career:'',kit,caller,showMinutes:minutes,contacts:call?[]:(CONTACTS.get(id)||[]),contactLine,did,leadsTo,
  tiers:names.map((name,i)=>({name,grade:GRADES[i],xp:[{stat,amount:XP[i]}],cash:cash[i],cost:cost[i]}))};
}
function move(place,key,stat,name,seen,kit,{needs='',opportunities=[],restHours=24,minutes=90,cost=[0,0,0,0,0],pay=[0,0,0,0,0],followers=0,ev='',hype=0,ease=0}={}){
 return {id:`vc.${place}.${key}`,city:VICE_CITY,place,stat,name,seen,kit,needs,opportunities,restHours,minutes,cost,pay,
  ...(followers?{followers}:{}),...(ev?{ev}:{}),...(hype?{hype}:{}),...(ease?{ease}:{})};
}
const o=(id,chance)=>({id,chance});

// ---------- actions at the places every city has ----------
export const VICE_MOVES=[
 // Your room at The Prancing Pony
 move('home','window','celebrity','Hear out the Bree folk who come to your window and settle their quarrels','settle Bree’s quarrels from your window','sitdown',{minutes:90,restHours:10,opportunities:[o('sl-guest',.1),o('sl-collab',.1),o('vc-hang-out',.08)]}),
 move('home','sharpen','starQuality','Sharpen and oil your blade while the yard watches','sharpen your blade in the inn yard','extra',{minutes:60,restHours:10,opportunities:[o('sl-fight',.1),o('sl-showmatch',.06)]}),
 move('home','cook','celebrity','Cook a coney stew in the Pony’s kitchen for the whole common room','cook stew for the common room','extra',{minutes:90,restHours:12,cost:[10,30,100,300,800],opportunities:[o('sl-brand',.1),o('vc-hang-out',.06)]}),
 move('home','maps','starQuality','Spread your maps on the table and plan a route nobody has ridden','plan a new route over your maps','interview',{minutes:120,restHours:12,opportunities:[o('sl-trip',.12),o('sl-speedrun',.06),o('sl-creator-group',.05)]}),
 move('home','tales-with','celebrity','Swap tales by your fire with {with}','swap tales by the fire with {with}','party',{needs:'friend',minutes:120,restHours:12,opportunities:[o('sl-collab',.15),o('vc-hang-out',.12)]}),
 move('home','vigil','fame','Keep open house all night for anyone in Bree who wants to meet you','keep open house all night','hype',{minutes:300,restHours:72,followers:1000,opportunities:[o('sl-brand',.15),o('sl-guest',.12),o('sl-frontpage',.08),o('sl-charity',.08)]}),
 move('home','sleep','starQuality','Sleep a whole day in your room while Barliman keeps the yard quiet','sleep a whole day over the inn yard','rest',{minutes:120,restHours:48,ease:14}),
 move('home','gifts','fame','Open the gifts the great houses keep sending you','open the great houses’ gifts','pose',{minutes:60,restHours:24,followers:25000,opportunities:[o('sl-brand',.2),o('sl-merch',.1),o('sl-early-access',.08),o('sl-adread',.05)]}),
 // The Chameleon (Dandelion's cabaret, Novigrad)
 move('club','cabaret','celebrity','Take a front table at The Chameleon and stay for every act','spend the night at The Chameleon','party',{restHours:12,cost:[20,100,500,2000,8000],opportunities:[o('sl-house-party',.15),o('vc-date',.08),o('vc-hang-out',.1)]}),
 move('club','stage','fame','Talk Dandelion into letting you on stage between Priscilla’s sets','get up on The Chameleon’s stage','hype',{minutes:30,restHours:10,opportunities:[o('sl-celeb-guest',.08),o('sl-podcast',.1),o('sl-reality',.05)]}),
 move('club','gwent','starQuality','Play Gwent against Zoltan Chivay for the fun of it','play Gwent with Zoltan','sitdown',{minutes:90,restHours:10,opportunities:[o('sl-showmatch',.12),o('vc-hang-out',.06)]}),
 move('club','dance','starQuality','Start a reel on The Chameleon’s floor','start a reel at The Chameleon','dance',{restHours:10,opportunities:[o('sl-challenge',.1),o('vc-date',.08)]}),
 move('club','balcony','celebrity','Take the balcony box with your company','take the balcony box at The Chameleon','party',{needs:'entourage',restHours:12,cost:[200,1000,5000,20000,60000],followers:10000,opportunities:[o('sl-celeb-guest',.15),o('sl-brand',.1)]}),
 move('club','dance-with','celebrity','Dance with {with} while Priscilla sings','dance with {with} at The Chameleon','dance',{needs:'partner',restHours:10,opportunities:[o('vc-hang-out',.15),o('sl-house-party',.1)]}),
 // The Tourney Grounds (outside King's Landing)
 move('events','tilt','starQuality','Ride a pass at the quintain in front of the stands','tilt at the quintain','entrance',{restHours:24,opportunities:[o('sl-showmatch',.14),o('sl-fight',.08)]}),
 move('events','melee','fame','Join the open melee and stay on your feet','fight in the open melee','stormoff',{restHours:24,followers:5000,hype:1.4,opportunities:[o('sl-fight',.15),o('sl-showmatch',.1),o('sl-celeb-guest',.06)]}),
 move('events','charity-joust','starQuality','Ride a charity joust for the Flea Bottom orphans','ride a charity joust','present',{cost:[100,500,2000,8000,25000],followers:50000,opportunities:[o('sl-charity',.2),o('vc-intro',.1)]}),
 move('events','host-feast','fame','Pay for a feast in the pavilions for five hundred of your bannermen','throw a feast at the Tourney Grounds','party',{minutes:180,restHours:48,cost:[1000,5000,20000,60000,150000],followers:100000,opportunities:[o('sl-meetup',.15),o('sl-brand',.12)]}),
 // Your ship at the Grey Havens (late game)
 move('yacht','sail-out','celebrity','Sail out past the Havens with your whole company','sail out from the Grey Havens','party',{needs:'entourage',restHours:24,cost:[1000,4000,15000,50000,120000],followers:250000,opportunities:[o('sl-house-party',.15),o('sl-brand',.12)]}),
 move('yacht','dolphins','starQuality','Learn to sail the elven ship from Círdan’s mariners','learn to sail from Círdan’s mariners','hype',{minutes:60,restHours:16,followers:250000,opportunities:[o('sl-challenge',.15)]}),
 // The Gold Cloaks' barracks
 move('police','explain','starQuality','Explain to the Gold Cloaks why you were on the roof of the Sept','explain yourself to the Gold Cloaks','interview',{minutes:45,restHours:24,hype:1.6,opportunities:[o('sl-podcast',.12),o('sl-talkshow',.06)]}),
 move('police','bail','celebrity','Pay the fine for {with}, who started a brawl in Flea Bottom','pay the fine for {with}','sitdown',{needs:'friend',minutes:60,opportunities:[o('vc-hang-out',.15)]}),
 // The Small Council Chamber
 move('court','petition','fame','Wait all day to petition the small council','petition the small council','sitdown',{minutes:120,restHours:48,opportunities:[o('sl-podcast',.1)]}),
 move('court','steps','fame','Speak to the crowd on the Red Keep steps after your hearing','speak on the Red Keep steps','interview',{minutes:45,restHours:24,followers:100000,opportunities:[o('sl-talkshow',.12)]}),

 // ---------- event actions (only while the event is on) ----------
 // Bilbo's Birthday Party in Hobbiton (1K)
 move('hobbiton','feast','fame','Eat from every table at Bilbo’s party','eat your way through Bilbo’s party','extra',{ev:'nightmarket',minutes:120,restHours:24,cost:[0,0,0,0,0],opportunities:[o('sl-collab',.15),o('sl-brand',.1)]}),
 move('hobbiton','fireworks','starQuality','Help Gandalf set off the dragon firework','set off Gandalf’s dragon firework','hype',{ev:'nightmarket',minutes:45,restHours:24,hype:1.5,opportunities:[o('sl-challenge',.15),o('sl-celeb-guest',.06)]}),
 // The Quidditch Final at Hogwarts (10K)
 move('hogwarts','final-stands','fame','Cheer from the top of the stands at the Quidditch Final','cheer at the Quidditch Final','hype',{ev:'twitchcon',minutes:180,restHours:24,opportunities:[o('sl-football',.2),o('sl-brand',.12)]}),
 move('hogwarts','commentary','celebrity','Join Lee Jordan in the commentary box for a quarter','commentate the final with Lee Jordan','interview',{ev:'twitchcon',minutes:60,restHours:24,opportunities:[o('sl-podcast',.15),o('sl-frontpage',.1)]}),
 move('hogwarts','pitch-invasion','celebrity','Fly onto the pitch to congratulate the winners','fly onto the pitch at the final','stormoff',{ev:'twitchcon',minutes:30,restHours:24,hype:1.6,opportunities:[o('sl-talkshow',.12),o('sl-collab',.1)]}),
 // The Council of Elrond in Rivendell (50K)
 move('rivendell','council-seat','starQuality','Take a seat at the Council of Elrond and speak','speak at the Council of Elrond','interview',{ev:'fightnight',minutes:120,restHours:24,opportunities:[o('sl-creator-group',.2),o('sl-contract',.1)]}),
 move('rivendell','volunteer','fame','Stand up and say you’ll go','volunteer at the Council of Elrond','entrance',{ev:'fightnight',minutes:30,restHours:24,hype:1.6,opportunities:[o('sl-trip',.2),o('sl-frontpage',.1)]}),
 // Priscilla sings at The Chameleon (100K)
 move('club','wolven-storm','celebrity','Get a seat at the front for The Wolven Storm','hear Priscilla sing The Wolven Storm','sitdown',{ev:'charitymatch',minutes:120,restHours:24,opportunities:[o('sl-podcast',.15),o('sl-celeb-guest',.1)]}),
 move('club','duet','fame','Sing a duet with Priscilla in front of all Novigrad','sing a duet with Priscilla','entrance',{ev:'charitymatch',minutes:30,restHours:24,hype:1.6,opportunities:[o('sl-brand',.15),o('sl-talkshow',.08)]}),
 // The Lighting of the Beacons at Minas Tirith (250K)
 move('minastirith','light-beacon','starQuality','Climb Amon Dîn and light the first beacon','light the beacon on Amon Dîn','hype',{ev:'carshow',minutes:120,restHours:24,opportunities:[o('sl-car',.15),o('sl-frontpage',.12)]}),
 move('minastirith','ride-west','fame','Ride the beacon road to Rohan with the answer','ride the beacon road to Rohan','entrance',{ev:'carshow',minutes:180,restHours:72,opportunities:[o('sl-car',.15),o('sl-contract',.1)]}),
 // The Coronation at Cair Paravel (500K)
 move('cairparavel','knighted','celebrity','Kneel before High King Peter and be knighted','be knighted at Cair Paravel','entrance',{ev:'worldtour',minutes:60,restHours:24,hype:1.8,opportunities:[o('sl-contract',.15),o('sl-celeb-guest',.1)]}),
 move('cairparavel','faun-dance','starQuality','Dance with the fauns on the lawn all night','dance with the fauns at the coronation','dance',{ev:'worldtour',minutes:180,restHours:24,opportunities:[o('sl-house-party',.15),o('sl-meetup',.1)]}),
 // The Tourney of the Hand (1M, every December)
 move('events','procession','celebrity','Ride the champions’ procession past every stand','ride the champions’ procession','entrance',{ev:'awards',minutes:90,restHours:12,opportunities:[o('sl-talkshow',.15),o('sl-celeb-guest',.12)]}),
 move('events','joust-final','fame','Ride in the final joust in front of the king','ride in the final joust','hype',{ev:'awards',minutes:120,restHours:12,opportunities:[o('sl-showmatch',.15)]}),
 move('events','crown-of-beauty','celebrity','Crown your love the queen of love and beauty in front of the court','name the queen of love and beauty','stormoff',{ev:'awards',minutes:30,restHours:24,hype:2,opportunities:[o('sl-talkshow',.2),o('sl-collab',.12),o('sl-documentary',.08)]}),
 move('events','victory-feast','celebrity','Stay at the victory feast until the Hand sends everyone home','stay at the victory feast','party',{ev:'awards',minutes:150,restHours:12,opportunities:[o('sl-house-party',.2),o('vc-date',.1)]}),
];

// ---------- opportunities ----------
export const VICE_OPPORTUNITIES=[
 // ---- people (dates, nights out, introductions) ----
 opp('vc-hang-out','club','celebrity',{blurb:'One of your people wants a night out.',kit:'party',call:'hangout',minutes:120,
  names:['{who} wants a pint and a pipe-free corner at the Prancing Pony','{who} wants you at The Three Broomsticks for butterbeer','{who} has two seats for Priscilla at The Chameleon','{who} wants you at their table at the Green Dragon','{who} wants you aboard their ship off the Grey Havens this week'],
  did:()=>'It turned into a long night with too many stories. Half of them will be songs by morning.'}),
 opp('vc-date','club','starQuality',{blurb:'A date, if you want one.',kit:'flirt',call:'date',minutes:150,
  names:['{who} wants to share honey cakes by the Brandywine','{who} wants a moonlit walk by the falls in Rivendell','{who} wants to dance at The Chameleon','{who} wants to ride out to the Lantern Waste and watch the snow','{who} wants a week sailing to Tol Eressëa, just the two of you'],
  did:()=>'No crowd, no bards, for once. The whole inn is already whispering about you two.'}),
 opp('vc-intro','bree','celebrity',{blurb:'An introduction worth making.',kit:'interview',call:'intro',minutes:90,
  names:['{who} wants you to meet {who2} at the Prancing Pony','{who} wants you to meet {who2} at the Rosemary and Thyme','{who} wants you to meet {who2} over supper in the Tower of the Hand','{who} wants you to meet {who2} in Elrond’s library','{who} wants you to meet {who2} at High King Peter’s table'],
  did:()=>'A handshake, a long talk and a promise to ride together one day. You have a new name to call on.'}),
 // ---- deeds ----
 opp('sl-collab','bree','celebrity',{blurb:'A hero wants to ride out with you.',caller:'a hero',kit:'party',minutes:120,
  names:['Clear the Barrow-downs with {caller|Podrick Payne}','Hunt a griffin near White Orchard with {caller|Eskel}','Ride the Wolfswood with {caller|Jon Snow}','Hunt a basilisk in the sewers of Novigrad with {caller|Geralt of Rivia}','Ride east with {caller|Aragorn} and a company of Rangers'],
  cash:[0,200,1500,8000,30000],leadsTo:[o('sl-guest',.15),o('sl-house-party',.1)],contactLine:'Two swords are better than one. Ride with me.',
  did:()=>'Two names in one song now. Your bannermen grew the whole way home.'}),
 opp('sl-guest','winterfell','fame',{blurb:'A seat at someone else’s high table.',caller:'a lord’s steward',kit:'interview',minutes:90,
  names:['Sit at Barliman Butterbur’s table on market day','Sit with Sansa Stark at a Winterfell feast','Join Tyrion Lannister for supper in the Tower of the Hand','Be Elrond’s honoured guest at a Rivendell feast','Sit at Daenerys Targaryen’s right hand at Dragonstone'],
  cash:[0,0,1000,5000,20000],leadsTo:[o('sl-collab',.15),o('sl-podcast',.1)],contactLine:'There’s a chair kept for you. Don’t be late.',
  did:()=>'You meant to stay an hour. Their whole hall knows your name now.'}),
 opp('sl-podcast','club','fame',{blurb:'A bard wants to make a song of you.',caller:'a bard',kit:'interview',minutes:90,
  names:['A Bree minstrel wants your story for a ballad','Podrick Payne wants to sing your tale at Winterfell','Dandelion wants to write your ballad at The Chameleon','Priscilla wants to sing your song across the Continent','Luna Lovegood wants your story on the front of The Quibbler'],
  cash:[0,300,2000,10000,40000],leadsTo:[o('sl-talkshow',.12),o('sl-brand',.1)],contactLine:'Tell me everything. I’ll make it rhyme.',
  did:()=>'Three hours of stories. The song is already in every tavern on the East Road.'}),
 opp('sl-brand','hogsmeade','fame',{blurb:'A merchant wants your name on their wares.',caller:'a merchant',kit:'present',minutes:60,
  names:['Hot Pie wants your face on his direwolf loaves','Honeydukes makes a toffee named after you','Madam Malkin’s makes your cloak its window piece','Weasleys’ Wizard Wheezes builds a whole range around you','Dáin of Erebor wants you to wear his smiths’ mail across the Realms'],
  cash:[200,1500,9000,45000,180000],leadsTo:[o('sl-merch',.12),o('sl-contract',.06)],contactLine:'Wear it, mention it, and the gold is yours.',
  did:()=>'You wore it, the crowd noticed, and the gold arrived by morning.'}),
 opp('sl-contract','kingslanding','starQuality',{blurb:'A crown wants your oath.',caller:'a royal steward',kit:'deal',minutes:90,
  names:['A post in the Bree town watch','A captaincy in the Guard of the Citadel at Minas Tirith','A knighthood and a year’s oath to Winterfell','A seat in Gondor’s royal guard, sworn to King Elessar','A place on the Kingsguard of the Iron Throne'],
  cash:[1000,8000,50000,250000,1000000],leadsTo:[o('sl-brand',.12),o('sl-talkshow',.08)],contactLine:'The crown has noticed you. Kneel, and be rewarded.',
  did:()=>'You swore. The heralds cried it from every gate by noon.'}),
 opp('sl-meetup','bree','celebrity',{blurb:'Your admirers want to meet you.',caller:'a town crier',kit:'pose',minutes:120,
  names:['Twenty admirers waiting in the Prancing Pony yard','A crowd at the Hierarch Square fountain in Novigrad','A gathering on the Hogsmeade high street','A thousand people on the Pelennor Fields','A crowd so big King’s Landing closes the Mud Gate'],
  cash:[0,500,3000,15000,60000],leadsTo:[o('sl-merch',.12),o('sl-charity',.08)],contactLine:'They’ve been asking for weeks. Give them a day.',
  did:()=>'Hands shaken, children lifted onto shoulders, tokens signed. Every bard in town saw it.'}),
 opp('sl-charity','minastirith','starQuality',{blurb:'There are people who need help.',caller:'a healer',kit:'present',minutes:180,
  names:['Feed the Flea Bottom orphans for a week','Raise gold for the Houses of Healing in Minas Tirith','Rebuild the Shire mill with Samwise and Lucy Pevensie','Raise the gold to rebuild Winterfell’s broken tower','Fund the free hospital of St. Mungo’s for a year'],
  cash:[0,0,0,0,0],leadsTo:[o('sl-talkshow',.1),o('sl-meetup',.1)],contactLine:'Every coin matters. Your name could fill the chest.',
  did:()=>'You filled the chest, then filled another. People wept. So did you.'}),
 opp('sl-celeb-guest','rivendell','celebrity',{blurb:'A legend wants to join you.',caller:'a legend’s herald',kit:'party',minutes:90,
  names:['Tormund Giantsbane wants to drink with you','Priscilla wants to sing at your fire','Legolas wants to shoot alongside you','Harry Potter wants to see what the fuss is about','Gandalf turns up at your door, exactly when he means to'],
  cash:[0,0,0,0,0],leadsTo:[o('sl-talkshow',.12),o('sl-collab',.1)],contactLine:'They’ve heard the songs. May they come?',
  did:()=>'The crowd went silent for one breath, then roared.'}),
 opp('sl-fight','kaermorhen','starQuality',{blurb:'Someone wants to cross swords with you.',caller:'a master-at-arms',kit:'stormoff',minutes:150,
  names:['Spar with Bronn in a Flea Bottom yard','A duel with Lambert at Kaer Morhen','Fight Brienne of Tarth in front of the Winterfell garrison','Champion a lady’s cause in a trial by combat at the Red Keep','A duel with Geralt of Rivia in Hierarch Square'],
  cash:[500,5000,30000,150000,600000],leadsTo:[o('sl-brand',.12),o('sl-talkshow',.1)],contactLine:'People want to see it. Name the day.',
  did:()=>'Win or lose, nobody talked about anything else for a week.'}),
 opp('sl-football','hogwarts','starQuality',{blurb:'There’s a Quidditch match with your name on it.',caller:'a Quidditch captain',kit:'hype',minutes:120,
  names:['A pick-up game on the Weasleys’ orchard pitch','A friendly against the Hogwarts staff team','Play Chaser for the Holyhead Harpies reserves','Seeker in a charity match on the Hogwarts pitch','Play for England at the Quidditch World Cup'],
  cash:[0,500,3000,15000,60000],leadsTo:[o('sl-celeb-guest',.1),o('sl-brand',.1)],contactLine:'We need someone the crowd will come to see.',
  did:()=>'One clean catch, and they’ll be talking about it for years.'}),
 opp('sl-trip','bree','fame',{blurb:'A journey is on the table.',caller:'a guide',kit:'entrance',minutes:240,
  names:['Walk the East Road to Weathertop and back','Ride the Kingsroad from Winterfell to King’s Landing','Sail to Braavos and see the Titan','Cross the Misty Mountains to the Lonely Mountain','Sail the Dawn Treader to the edge of the world'],
  cash:[0,0,2000,10000,40000],cost:[50,400,2000,8000,20000],leadsTo:[o('sl-meetup',.12),o('sl-collab',.1)],contactLine:'New roads, new songs. Pack light.',
  did:()=>'Every town you passed through came out to see you. The tale crossed every border.'}),
 opp('sl-showmatch','events','starQuality',{blurb:'There’s a place open in the lists.',caller:'a tourney marshal',kit:'sitdown',minutes:180,
  names:['The squires’ bracket at the Tourney Grounds','An archery contest at Cair Paravel','The joust at Lord Tyrell’s tourney in Highgarden','A place in the melee at the Tourney of the Hand','The final joust before the Iron Throne'],
  cash:[100,1000,6000,30000,120000],leadsTo:[o('sl-collab',.12),o('sl-brand',.08)],contactLine:'We need a name the crowd knows. Bring your best lance.',
  did:()=>'Close passes, a loud crowd. The heralds were singing your best ride before you’d unhelmed.'}),
 opp('sl-talkshow','kingslanding','celebrity',{blurb:'A court wants to hear from you.',caller:'a herald',kit:'interview',minutes:90,
  names:['Speak at the Bree moot','Address the lords at Winterfell','Speak before the small council in King’s Landing','Address all Gondor from the Citadel steps','Speak before the Wizengamot in the Ministry of Magic'],
  cash:[0,1000,5000,20000,80000],leadsTo:[o('sl-brand',.12),o('sl-podcast',.1)],contactLine:'The great and the good want to hear you. Choose your words.',
  did:()=>'Even the old lords nodded. Your mother would be proud.'}),
 opp('sl-merch','kingslanding','fame',{blurb:'Craftsmen want to make your sigil.',caller:'a guild master',kit:'pose',minutes:90,
  names:['Paint fifty shields with your sigil in Bree','Hal stitches your sigil on cloaks on the Street of Steel','Madam Malkin’s sells your colours in Diagon Alley','The weavers of Novigrad hang your banner across the Continent','Your sigil on every banner from Winterfell to Cair Paravel'],
  cash:[300,2500,15000,70000,250000],leadsTo:[o('sl-meetup',.1),o('sl-brand',.1)],contactLine:'Your bannermen would wear it. Let’s make it.',
  did:()=>'Sold out before the market closed. Everyone wants more.'}),
 opp('sl-car','minastirith','starQuality',{blurb:'A mount is in it for you.',caller:'a horse master',kit:'entrance',minutes:90,
  names:['A sturdy Bree-land pony','A Dornish sand steed from the royal stables','A horse of Rohan from Éowyn’s own herd','A Hippogriff from Hagrid’s paddock','Daenerys offers a ride on Drogon'],
  cash:[0,0,5000,25000,100000],leadsTo:[o('sl-brand',.12)],contactLine:'Ride it, show it off, keep it if it takes to you.',
  did:()=>'Hooves, wings, a crowd that gasped. Everyone remembers the arrival.'}),
 opp('sl-house-party','hobbiton','celebrity',{blurb:'There’s a feast and you’re invited.',caller:'a host',kit:'party',minutes:150,
  names:['A supper in Merry and Pippin’s smial in Buckland','A feast at the Green Dragon','A Winterfell harvest feast with half the North','A Rivendell midsummer feast','The victory feast after the Tourney of the Hand'],
  cost:[0,10,50,200,0],leadsTo:[o('sl-collab',.15),o('vc-intro',.1)],contactLine:'Come hungry. Bring a song.',
  did:()=>'Five bards round one table. You were in every one of their songs.'}),
 opp('sl-challenge','bree','fame',{blurb:'A dare, in front of everyone.',caller:'a rival',kit:'hype',minutes:60,
  names:['Out-drink Gimli at the Prancing Pony','Race Legolas up the stairs of Minas Tirith','Swim the Brandywine in your armour','Spend a night alone beyond the Wall','Out-shoot Legolas and Susan Pevensie on the same day'],
  cash:[0,300,2000,10000,40000],leadsTo:[o('sl-collab',.12),o('sl-brand',.08)],contactLine:'Dare you. Everyone says you will.',
  did:()=>'You did it. You regret some of it. Everyone is telling the story.'}),
 // ---- patrons ----
 opp('sl-early-access','hogsmeade','fame',{blurb:'A wizard wants you to try something new.',caller:'a wizard',kit:'present',minutes:120,
  names:['George Weasley wants you to try his newest Skiving Snackbox','Madam Malkin’s wants you in the first cloak of its new range','Elrond wants you to carry his smiths’ newest blade before anyone else','Yennefer wants you to step through her newest portal, if you dare','Galadriel wants you to have a gift, given only to you'],
  cash:[150,1000,6000,30000,120000],leadsTo:[o('sl-showmatch',.12),o('sl-brand',.08)],contactLine:'You try it first, in front of everyone. A few rules apply.',
  did:()=>'You tried it before anyone else. The crowd had a hundred questions and you answered every one.'}),
 opp('sl-adread','bree','fame',{blurb:'The patron everyone groans at wants a word from you.',caller:'a merchant',kit:'deal',minutes:60,
  names:['Hot Pie wants you to shout about his pies','Bronn wants you to mention his new castle’s wine','Ron Weasley wants you in a Chudley Cannons scarf','Sigismund Dijkstra wants you seen at his bathhouses','Bronn wants you as the face of his whole Highgarden estate'],
  cash:[800,6000,40000,200000,800000],leadsTo:[o('sl-podcast',.08)],contactLine:'The gold is real. People will groan, then laugh about it.',
  did:()=>'You said the words. The gold arrived. Everyone groaned the whole time.'}),
 // ---- companies ----
 opp('sl-raid-train','novigrad','celebrity',{blurb:'There’s a chain of feasts and you’re on it.',caller:'a host',kit:'party',minutes:120,
  names:['A chain of tavern songs from Bree to Archet','Dandelion’s Friday round of the Novigrad taverns','A Gondor beacon feast from Minas Tirith to Edoras','A hall-to-hall feast across the North','The great feast-chain across every realm on Midsummer'],
  leadsTo:[o('sl-collab',.15),o('sl-creator-group',.06)],contactLine:'Every hall sends its guests on to the next. You’re after me.',
  did:()=>'Hall after hall, crowd after crowd. Every one of them stopped at yours.'}),
 opp('sl-creator-group','castleblack','celebrity',{blurb:'A company wants you in.',caller:'a company captain',kit:'party',minutes:120,
  names:['The Bree Rangers ask you to ride with them','The Brotherhood Without Banners wants you for a season','The Night’s Watch rangers want you beyond the Wall','Dumbledore’s Army meets again and wants you in','A new Fellowship forms, and they want you'],
  cash:[0,0,2000,10000,40000],leadsTo:[o('sl-collab',.15),o('sl-house-party',.1)],contactLine:'Ride together, feast together, a company that never sleeps.',
  did:()=>'You swore in front of the whole company. Both your names are in the same song now.'}),
 // ---- heralds ----
 opp('sl-frontpage','kingslanding','fame',{blurb:'The heralds want to proclaim you.',caller:'a herald',kit:'present',minutes:90,
  names:['Your name cried at the Bree West Gate','Your deeds proclaimed in Hierarch Square','Your face on the front page of the Daily Prophet','The heralds cry your name from every gate in King’s Landing','Proclaimed in every realm on the eve of the Tourney of the Hand'],
  leadsTo:[o('sl-contract',.1),o('sl-brand',.1)],contactLine:'Tonight the whole realm hears your name. Make it count.',
  did:()=>'New faces at every door. Half of them swore to you.'}),
 opp('sl-platform-offer','novigrad','starQuality',{blurb:'A rival crown is throwing gold at heroes.',caller:'a rival realm’s envoy',kit:'deal',minutes:60,
  names:['Redania pays you to ride under its banner for one night','Skellige wants you for a week of raids','A month with Nilfgaard’s cavalry','A summer sworn to the Emperor of Nilfgaard','Nilfgaard offers the most gold anyone has offered a sword'],
  cash:[2000,15000,90000,400000,1500000],leadsTo:[o('sl-podcast',.1),o('sl-talkshow',.06)],contactLine:'We pay more than anyone. That’s the whole pitch.',
  did:()=>'The gold cleared. The crowds were quieter than you’re used to.'}),
 // ---- contests ----
 opp('sl-speedrun','kaermorhen','starQuality',{blurb:'There’s a race with a record to beat.',caller:'a race marshal',kit:'sitdown',minutes:180,
  names:['Race the Bree post-rider to Archet','Run the Gauntlet against Ciri','Ride from Edoras to Minas Tirith in one night','Race Ciri and Kelpie round the walls of Novigrad','Beat Shadowfax’s record across the Riddermark'],
  cash:[100,800,5000,25000,100000],leadsTo:[o('sl-showmatch',.12),o('sl-charity',.08)],contactLine:'Learn the road. The crowd will see every stumble.',
  did:()=>'Perfect when it mattered. The heralds are still arguing about the time.'}),
 opp('sl-rp-server','novigrad','celebrity',{blurb:'A troupe wants you in their play.',caller:'a troupe master',kit:'extra',minutes:180,
  names:['A walk-on in a Bree mummers’ show','A part in a Novigrad street play','The second lead at the Chameleon theatre','The lead in a Braavos mummers’ play about the Mad King','Your own play, staged in every realm'],
  leadsTo:[o('sl-collab',.12),o('sl-raid-train',.08)],contactLine:'We wrote a part for you. Stay in it.',
  did:()=>'You stayed in character for six hours. Children were acting it out by morning.'}),
 // ---- chroniclers ----
 opp('sl-documentary','rivendell','celebrity',{blurb:'A chronicler wants to follow you.',caller:'a chronicler',kit:'interview',minutes:150,
  names:['A young scribe from Bree wants to write you down','A Citadel acolyte wants your story for the archives','Samwell Tarly wants a chapter on you for the Citadel','Bilbo wants to put you in his next book','Your life recorded in the Red Book of Westmarch'],
  cash:[0,500,5000,25000,100000],leadsTo:[o('sl-talkshow',.12),o('sl-reality',.08)],contactLine:'I’ll be the quill behind your sword.',
  did:()=>'They wrote down everything. People are already quoting it back at you.'}),
 opp('sl-reality','novigrad','celebrity',{blurb:'A troupe wants to stage your life.',caller:'a playwright',kit:'party',minutes:150,
  names:['A Bree puppet show about you','A Novigrad comedy about your misadventures','A tragedy about you at the Chameleon','A Braavosi play about you that tours the Free Cities','Your life staged in King’s Landing for the court'],
  cash:[0,2000,15000,60000,250000],leadsTo:[o('sl-talkshow',.12),o('sl-podcast',.1)],contactLine:'Masks, songs and drama guaranteed.',
  did:()=>'You were the one everybody talked about after every show.'}),
 opp('sl-book','hogsmeade','fame',{blurb:'A publisher wants your story.',caller:'a publisher',kit:'deal',minutes:90,
  names:['A pamphlet of your tales printed in Bree','Flourish and Blotts wants your memoir','Obscurus Books wants your memoir','The Citadel wants your memoir for every maester','Your tale bound and sold in every realm'],
  cash:[500,3000,20000,80000,300000],leadsTo:[o('sl-podcast',.12),o('sl-talkshow',.1)],contactLine:'Your bannermen would read it. Their children would too.',
  did:()=>'You wrote the first chapter by candlelight. Everyone wants the second.'}),
];

// ---------- calls of their own ----------
// At Next Week the world brings calls of its own, not only after something you did on the map (classic-star.js
// viceWeekCalls): one a week from the places you visited lately. Most work comes in person after an action instead
// (classic-star.js VICE_IN_PERSON_SHARE). Dates, nights out and introductions stay personal.
export const VICE_WEEK_CALLS={base:1,live:0};
// Fantasy World has no operations, so nothing below brings extra calls. Kept so classic-star.js reads the same shape.
export const VICE_OP_LEADS={};
export const VICE_PUSH_CALLS=[];
export const VICE_OP_WHY={setup:[],running:[]};
