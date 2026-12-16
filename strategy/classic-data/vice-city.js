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
 move('home','window','celebrity','Settle arguments for the people of Bree','settle arguments for the people of Bree','sitdown',{minutes:90,restHours:10,opportunities:[o('sl-guest',.1),o('sl-collab',.1),o('vc-hang-out',.08)]}),
 move('home','sharpen','starQuality','Sharpen your sword','sharpen your sword in the inn yard','extra',{minutes:60,restHours:10,opportunities:[o('sl-fight',.1),o('sl-showmatch',.06)]}),
 move('home','cook','celebrity','Cook stew for the whole inn','cook stew for the whole inn','extra',{minutes:90,restHours:12,cost:[10,30,100,300,800],opportunities:[o('sl-brand',.1),o('vc-hang-out',.06)]}),
 move('home','maps','starQuality','Plan a new route on your maps','plan a new route on your maps','interview',{minutes:120,restHours:12,opportunities:[o('sl-trip',.12),o('sl-speedrun',.06),o('sl-creator-group',.05)]}),
 move('home','tales-with','celebrity','Swap stories by the fire with {with}','swap stories by the fire with {with}','party',{needs:'friend',minutes:120,restHours:12,opportunities:[o('sl-collab',.15),o('vc-hang-out',.12)]}),
 move('home','vigil','fame','Open your doors to everyone in Bree','open your doors to everyone in Bree','hype',{minutes:300,restHours:72,followers:1000,opportunities:[o('sl-brand',.15),o('sl-guest',.12),o('sl-frontpage',.08),o('sl-charity',.08)]}),
 move('home','sleep','starQuality','Sleep for a whole day','sleep for a whole day','rest',{minutes:120,restHours:48,ease:14}),
 move('home','gifts','fame','Open gifts from the great houses','open gifts from the great houses','pose',{minutes:60,restHours:24,followers:25000,opportunities:[o('sl-brand',.2),o('sl-merch',.1),o('sl-early-access',.08),o('sl-adread',.05)]}),
 // The Chameleon (Dandelion's cabaret, Novigrad)
 move('club','cabaret','celebrity','Spend the night at The Chameleon','spend the night at The Chameleon','party',{restHours:12,cost:[20,100,500,2000,8000],opportunities:[o('sl-house-party',.15),o('vc-date',.08),o('vc-hang-out',.1)]}),
 // Feats (classic-feats.js): only while you prepare for a tourney, or tell of one.
 move('club','entrance-song','fame','Have your herald write your entrance song','have your entrance song written at The Chameleon','sitdown',{minutes:90,restHours:48}),
 move('club','ballad','fame','Hear Dandelion sing your ballad','hear Dandelion sing your ballad at The Chameleon','party',{minutes:90,restHours:48}),
 move('club','stage','fame','Perform on stage at The Chameleon','perform on stage at The Chameleon','hype',{minutes:30,restHours:10,opportunities:[o('sl-celeb-guest',.08),o('sl-podcast',.1),o('sl-reality',.05)]}),
 move('club','gwent','starQuality','Play a game of Gwent','play a game of Gwent at The Chameleon','sitdown',{minutes:90,restHours:10,opportunities:[o('sl-showmatch',.12),o('vc-hang-out',.06)]}),
 move('club','dance','starQuality','Start a dance on the floor','start a dance at The Chameleon','dance',{restHours:10,opportunities:[o('sl-challenge',.1),o('vc-date',.08)]}),
 move('club','balcony','celebrity','Take the best box with your friends','take the best box at The Chameleon','party',{needs:'entourage',restHours:12,cost:[200,1000,5000,20000,60000],followers:10000,opportunities:[o('sl-celeb-guest',.15),o('sl-brand',.1)]}),
 move('club','dance-with','celebrity','Dance with {with} at The Chameleon','dance with {with} at The Chameleon','dance',{needs:'partner',restHours:10,opportunities:[o('vc-hang-out',.15),o('sl-house-party',.1)]}),
 // The Tourney Grounds (outside King's Landing)
 move('events','tilt','starQuality','Practise jousting in front of the crowd','practise jousting at the Tourney Grounds','entrance',{restHours:24,opportunities:[o('sl-showmatch',.14),o('sl-fight',.08)]}),
 move('events','melee','fame','Fight in the open melee','fight in the open melee','stormoff',{restHours:24,followers:5000,hype:1.4,opportunities:[o('sl-fight',.15),o('sl-showmatch',.1),o('sl-celeb-guest',.06)]}),
 move('events','charity-joust','starQuality','Joust for charity','joust for charity','present',{cost:[100,500,2000,8000,25000],followers:50000,opportunities:[o('sl-charity',.2),o('vc-intro',.1)]}),
 move('events','host-feast','fame','Throw a feast for your followers','throw a feast at the Tourney Grounds','party',{minutes:180,restHours:48,cost:[1000,5000,20000,60000,150000],followers:100000,opportunities:[o('sl-meetup',.15),o('sl-brand',.12)]}),
 // Your ship at the Grey Havens (late game)
 move('yacht','sail-out','celebrity','Sail out with your friends','sail out from the Grey Havens','party',{needs:'entourage',restHours:24,cost:[1000,4000,15000,50000,120000],followers:250000,opportunities:[o('sl-house-party',.15),o('sl-brand',.12)]}),
 move('yacht','dolphins','starQuality','Learn to sail an elven ship','learn to sail an elven ship','hype',{minutes:60,restHours:16,followers:250000,opportunities:[o('sl-challenge',.15)]}),
 // The Gold Cloaks' barracks
 move('police','explain','starQuality','Explain yourself to the City Watch','explain yourself to the City Watch','interview',{minutes:45,restHours:24,hype:1.6,opportunities:[o('sl-podcast',.12),o('sl-talkshow',.06)]}),
 move('police','bail','celebrity','Pay the fine for {with} after a brawl','pay the fine for {with}','sitdown',{needs:'friend',minutes:60,opportunities:[o('vc-hang-out',.15)]}),
 // The Small Council Chamber
 move('court','petition','fame','Ask the small council for a favour','ask the small council for a favour','sitdown',{minutes:120,restHours:48,opportunities:[o('sl-podcast',.1)]}),
 move('court','steps','fame','Speak to the crowd outside the Red Keep','speak to the crowd outside the Red Keep','interview',{minutes:45,restHours:24,followers:100000,opportunities:[o('sl-talkshow',.12)]}),

 // ---------- event actions (only while the event is on) ----------
 // Bilbo's Birthday Party in Hobbiton (1K)
 move('hobbiton','feast','fame','Eat at every table at Bilbo’s party','eat at every table at Bilbo’s party','extra',{ev:'nightmarket',minutes:120,restHours:24,cost:[0,0,0,0,0],opportunities:[o('sl-collab',.15),o('sl-brand',.1)]}),
 move('hobbiton','fireworks','starQuality','Set off fireworks with Gandalf','set off fireworks with Gandalf','hype',{ev:'nightmarket',minutes:45,restHours:24,hype:1.5,opportunities:[o('sl-challenge',.15),o('sl-celeb-guest',.06)]}),
 // The Quidditch Final at Hogwarts (10K)
 move('hogwarts','final-stands','fame','Cheer at the Quidditch Final','cheer at the Quidditch Final','hype',{ev:'twitchcon',minutes:180,restHours:24,opportunities:[o('sl-football',.2),o('sl-brand',.12)]}),
 move('hogwarts','commentary','celebrity','Commentate the Quidditch Final','commentate the Quidditch Final','interview',{ev:'twitchcon',minutes:60,restHours:24,opportunities:[o('sl-podcast',.15),o('sl-frontpage',.1)]}),
 move('hogwarts','pitch-invasion','celebrity','Fly onto the pitch to celebrate','fly onto the pitch at the final','stormoff',{ev:'twitchcon',minutes:30,restHours:24,hype:1.6,opportunities:[o('sl-talkshow',.12),o('sl-collab',.1)]}),
 // The Council of Elrond in Rivendell (50K)
 move('rivendell','council-seat','starQuality','Speak at the Council of Elrond','speak at the Council of Elrond','interview',{ev:'fightnight',minutes:120,restHours:24,opportunities:[o('sl-creator-group',.2),o('sl-contract',.1)]}),
 move('rivendell','volunteer','fame','Volunteer to carry the Ring','volunteer at the Council of Elrond','entrance',{ev:'fightnight',minutes:30,restHours:24,hype:1.6,opportunities:[o('sl-trip',.2),o('sl-frontpage',.1)]}),
 // Priscilla sings at The Chameleon (100K)
 move('club','wolven-storm','celebrity','Get a front-row seat for Priscilla’s show','get a front-row seat for Priscilla’s show','sitdown',{ev:'charitymatch',minutes:120,restHours:24,opportunities:[o('sl-podcast',.15),o('sl-celeb-guest',.1)]}),
 move('club','duet','fame','Sing a duet with Priscilla','sing a duet with Priscilla','entrance',{ev:'charitymatch',minutes:30,restHours:24,hype:1.6,opportunities:[o('sl-brand',.15),o('sl-talkshow',.08)]}),
 // The Lighting of the Beacons at Minas Tirith (250K)
 move('minastirith','light-beacon','starQuality','Light the first beacon','light the first beacon of Gondor','hype',{ev:'carshow',minutes:120,restHours:24,opportunities:[o('sl-car',.15),o('sl-frontpage',.12)]}),
 move('minastirith','ride-west','fame','Ride to Rohan for help','ride to Rohan for help','entrance',{ev:'carshow',minutes:180,restHours:72,opportunities:[o('sl-car',.15),o('sl-contract',.1)]}),
 // The Coronation at Cair Paravel (500K)
 move('cairparavel','knighted','celebrity','Get knighted at Cair Paravel','get knighted at Cair Paravel','entrance',{ev:'worldtour',minutes:60,restHours:24,hype:1.8,opportunities:[o('sl-contract',.15),o('sl-celeb-guest',.1)]}),
 move('cairparavel','faun-dance','starQuality','Dance with the fauns all night','dance with the fauns at the coronation','dance',{ev:'worldtour',minutes:180,restHours:24,opportunities:[o('sl-house-party',.15),o('sl-meetup',.1)]}),
 // The Tourney of the Hand (1M, every December)
 move('events','procession','celebrity','Ride in the champions’ parade','ride in the champions’ parade','entrance',{ev:'awards',minutes:90,restHours:12,opportunities:[o('sl-talkshow',.15),o('sl-celeb-guest',.12)]}),
 move('events','joust-final','fame','Ride in the final joust','ride in the final joust','hype',{ev:'awards',minutes:120,restHours:12,opportunities:[o('sl-showmatch',.15)]}),
 move('events','crown-of-beauty','celebrity','Crown your love in front of the court','crown your love at the tourney','stormoff',{ev:'awards',minutes:30,restHours:24,hype:2,opportunities:[o('sl-talkshow',.2),o('sl-collab',.12),o('sl-documentary',.08)]}),
 move('events','victory-feast','celebrity','Stay at the victory feast all night','stay at the victory feast','party',{ev:'awards',minutes:150,restHours:12,opportunities:[o('sl-house-party',.2),o('vc-date',.1)]}),
];

// ---------- opportunities ----------
export const VICE_OPPORTUNITIES=[
 // ---- people (dates, nights out, introductions) ----
 opp('vc-hang-out','club','celebrity',{blurb:'One of your people wants a night out.',kit:'party',call:'hangout',minutes:120,
  names:['{who} wants a drink with you at the Prancing Pony','{who} wants butterbeer at The Three Broomsticks','{who} has two tickets for The Chameleon','{who} wants you at the Green Dragon','{who} wants you on their ship at the Grey Havens'],
  did:()=>'It turned into a long night with too many stories. Half of them will be songs by morning.'}),
 opp('vc-date','club','starQuality',{blurb:'A date, if you want one.',kit:'flirt',call:'date',minutes:150,
  names:['{who} wants a picnic by the river in the Shire','{who} wants a moonlit walk in Rivendell','{who} wants to go dancing at The Chameleon','{who} wants to watch the snow in Narnia','{who} wants a week at sea, just the two of you'],
  did:()=>'No crowd, no bards, for once. The whole inn is already whispering about you two.'}),
 opp('vc-intro','bree','celebrity',{blurb:'An introduction worth making.',kit:'interview',call:'intro',minutes:90,
  names:['{who} wants you to meet {who2} at the Prancing Pony','{who} wants you to meet {who2} in Novigrad','{who} wants you to meet {who2} at dinner in King’s Landing','{who} wants you to meet {who2} in Rivendell','{who} wants you to meet {who2} at the royal table in Narnia'],
  did:()=>'A handshake, a long talk and a promise to ride together one day. You have a new name to call on.'}),
 // ---- deeds ----
 opp('sl-collab','bree','celebrity',{blurb:'A hero wants to ride out with you.',caller:'a hero',kit:'party',minutes:120,
  names:['Clear the haunted hills near Bree with {caller|Samwise Gamgee}','Hunt a griffin with {caller|Ciri}','Ride north of Winterfell with {caller|Jon Snow}','Hunt a monster in Novigrad with {caller|Geralt of Rivia}','Ride east with {caller|Aragorn} and the Rangers'],
  cash:[0,200,1500,8000,30000],leadsTo:[o('sl-guest',.15),o('sl-house-party',.1)],contactLine:'Two swords are better than one. Ride with me.',
  did:()=>'Two names in one song now. Your bannermen grew the whole way home.'}),
 opp('sl-guest','winterfell','fame',{blurb:'A seat at someone else’s high table.',caller:'a lord’s steward',kit:'interview',minutes:90,
  names:['Eat at the Prancing Pony’s best table','Sit with Sansa Stark at a Winterfell feast','Have dinner with Tyrion Lannister','Be Elrond’s guest at a Rivendell feast','Sit beside Daenerys Targaryen at Dragonstone'],
  cash:[0,0,1000,5000,20000],leadsTo:[o('sl-collab',.15),o('sl-podcast',.1)],contactLine:'There’s a chair kept for you. Don’t be late.',
  did:()=>'You meant to stay an hour. Their whole hall knows your name now.'}),
 opp('sl-podcast','club','fame',{blurb:'A bard wants to make a song of you.',caller:'a bard',kit:'interview',minutes:90,
  names:['Have a Bree singer write a song about you','Have the Winterfell bards sing about you','Have your song played every night at The Chameleon','Have your song sung across the Continent','Get on the front page of the Daily Prophet'],
  cash:[0,300,2000,10000,40000],leadsTo:[o('sl-talkshow',.12),o('sl-brand',.1)],contactLine:'Tell me everything. I’ll make it rhyme.',
  did:()=>'Three hours of stories. The song is already in every tavern on the East Road.'}),
 opp('sl-brand','hogsmeade','fame',{blurb:'A merchant wants your name on their wares.',caller:'a merchant',kit:'present',minutes:60,
  names:['Have a Bree baker name a pie after you','Get a sweet named after you at Honeydukes','Model a cloak in Madam Malkin’s window','Get your own range at Weasleys’ Wizard Wheezes','Wear Dwarf armour from the Lonely Mountain across the Realms'],
  cash:[200,1500,9000,45000,180000],leadsTo:[o('sl-merch',.12),o('sl-contract',.06)],contactLine:'Wear it, mention it, and the gold is yours.',
  did:()=>'You wore it, the crowd noticed, and the gold arrived by morning.'}),
 opp('sl-contract','kingslanding','starQuality',{blurb:'A crown wants your oath.',caller:'a royal steward',kit:'deal',minutes:90,
  names:['Join the Bree town watch','Join the Guard of Minas Tirith','Get knighted and swear to Winterfell','Join the King’s Guard of Gondor under Aragorn','Join the Kingsguard of the Iron Throne'],
  cash:[1000,8000,50000,250000,1000000],leadsTo:[o('sl-brand',.12),o('sl-talkshow',.08)],contactLine:'The crown has noticed you. Kneel, and be rewarded.',
  did:()=>'You swore. The heralds cried it from every gate by noon.'}),
 opp('sl-meetup','bree','celebrity',{blurb:'Your admirers want to meet you.',caller:'a town crier',kit:'pose',minutes:120,
  names:['Meet twenty fans at the Prancing Pony','Meet a crowd of fans in Novigrad','Meet your fans in Hogsmeade','Meet a thousand fans outside Minas Tirith','Meet so many fans that King’s Landing shuts its gates'],
  cash:[0,500,3000,15000,60000],leadsTo:[o('sl-merch',.12),o('sl-charity',.08)],contactLine:'They’ve been asking for weeks. Give them a day.',
  did:()=>'Hands shaken, children lifted onto shoulders, tokens signed. Every bard in town saw it.'}),
 opp('sl-charity','minastirith','starQuality',{blurb:'There are people who need help.',caller:'a healer',kit:'present',minutes:180,
  names:['Feed the orphans of Flea Bottom for a week','Raise gold for the Houses of Healing','Rebuild the mill in the Shire','Raise the gold to rebuild Winterfell','Pay for St Mungo’s Hospital for a year'],
  cash:[0,0,0,0,0],leadsTo:[o('sl-talkshow',.1),o('sl-meetup',.1)],contactLine:'Every coin matters. Your name could fill the chest.',
  did:()=>'You filled the chest, then filled another. People wept. So did you.'}),
 opp('sl-celeb-guest','rivendell','celebrity',{blurb:'A legend wants to join you.',caller:'a legend’s herald',kit:'party',minutes:90,
  names:['Jon Snow wants to drink with you','Priscilla wants to sing at your fire','Legolas wants to shoot arrows with you','Harry Potter wants to meet you','Gandalf turns up at your door'],
  cash:[0,0,0,0,0],leadsTo:[o('sl-talkshow',.12),o('sl-collab',.1)],contactLine:'They’ve heard the songs. May they come?',
  did:()=>'The crowd went silent for one breath, then roared.'}),
 opp('sl-fight','kaermorhen','starQuality',{blurb:'Someone wants to cross swords with you.',caller:'a master-at-arms',kit:'stormoff',minutes:150,
  names:['Spar in a Flea Bottom yard','Duel a witcher at Kaer Morhen','Fight Brienne of Tarth at Winterfell','Fight a trial by combat in the Red Keep','Duel Geralt of Rivia in Novigrad'],
  cash:[500,5000,30000,150000,600000],leadsTo:[o('sl-brand',.12),o('sl-talkshow',.1)],contactLine:'People want to see it. Name the day.',
  did:()=>'Win or lose, nobody talked about anything else for a week.'}),
 opp('sl-football','hogwarts','starQuality',{blurb:'There’s a Quidditch match with your name on it.',caller:'a Quidditch captain',kit:'hype',minutes:120,
  names:['Play a Quidditch game with the Weasleys','Play Quidditch against the Hogwarts teachers','Play Quidditch for a pro team','Play Seeker in a big match at Hogwarts','Play for England at the Quidditch World Cup'],
  cash:[0,500,3000,15000,60000],leadsTo:[o('sl-celeb-guest',.1),o('sl-brand',.1)],contactLine:'We need someone the crowd will come to see.',
  did:()=>'One clean catch, and they’ll be talking about it for years.'}),
 opp('sl-trip','bree','fame',{blurb:'A journey is on the table.',caller:'a guide',kit:'entrance',minutes:240,
  names:['Walk the road from Bree to Weathertop','Ride from Winterfell to King’s Landing','Sail to Braavos','Cross the Misty Mountains to the Lonely Mountain','Sail the Dawn Treader to the end of the world'],
  cash:[0,0,2000,10000,40000],cost:[50,400,2000,8000,20000],leadsTo:[o('sl-meetup',.12),o('sl-collab',.1)],contactLine:'New roads, new songs. Pack light.',
  did:()=>'Every town you passed through came out to see you. The tale crossed every border.'}),
 opp('sl-showmatch','events','starQuality',{blurb:'There’s a place open in the lists.',caller:'a tourney marshal',kit:'sitdown',minutes:180,
  names:['Ride in the beginners’ joust at the Tourney Grounds','Enter an archery contest at Cair Paravel','Joust at the Highgarden tourney','Fight in the melee at the Tourney of the Hand','Ride in the final joust before the Iron Throne'],
  cash:[100,1000,6000,30000,120000],leadsTo:[o('sl-collab',.12),o('sl-brand',.08)],contactLine:'We need a name the crowd knows. Bring your best lance.',
  did:()=>'Close passes, a loud crowd. The heralds were singing your best ride before you’d unhelmed.'}),
 opp('sl-talkshow','kingslanding','celebrity',{blurb:'A court wants to hear from you.',caller:'a herald',kit:'interview',minutes:90,
  names:['Give a speech in Bree','Speak to the lords at Winterfell','Speak to the small council in King’s Landing','Speak to all of Gondor in Minas Tirith','Speak at the Ministry of Magic'],
  cash:[0,1000,5000,20000,80000],leadsTo:[o('sl-brand',.12),o('sl-podcast',.1)],contactLine:'The great and the good want to hear you. Choose your words.',
  did:()=>'Even the old lords nodded. Your mother would be proud.'}),
 opp('sl-merch','kingslanding','fame',{blurb:'Craftsmen want to make your sigil.',caller:'a guild master',kit:'pose',minutes:90,
  names:['Paint fifty shields with your crest in Bree','Sell cloaks with your crest on the Street of Steel','Sell your colours in Diagon Alley','Hang your banner across Novigrad','Fly your banner from Winterfell to Cair Paravel'],
  cash:[300,2500,15000,70000,250000],leadsTo:[o('sl-meetup',.1),o('sl-brand',.1)],contactLine:'Your bannermen would wear it. Let’s make it.',
  did:()=>'Sold out before the market closed. Everyone wants more.'}),
 opp('sl-car','minastirith','starQuality',{blurb:'A mount is in it for you.',caller:'a horse master',kit:'entrance',minutes:90,
  names:['Ride a pony from Bree','Ride a desert horse from Dorne','Ride a horse of Rohan','Ride a Hippogriff from Hogwarts','Ride Drogon with Daenerys'],
  cash:[0,0,5000,25000,100000],leadsTo:[o('sl-brand',.12)],contactLine:'Ride it, show it off, keep it if it takes to you.',
  did:()=>'Hooves, wings, a crowd that gasped. Everyone remembers the arrival.'}),
 opp('sl-house-party','hobbiton','celebrity',{blurb:'There’s a feast and you’re invited.',caller:'a host',kit:'party',minutes:150,
  names:['Go to a hobbit supper in the Shire','Go to a feast at the Green Dragon','Go to the harvest feast at Winterfell','Go to the midsummer feast in Rivendell','Go to the victory feast at the Tourney of the Hand'],
  cost:[0,10,50,200,0],leadsTo:[o('sl-collab',.15),o('vc-intro',.1)],contactLine:'Come hungry. Bring a song.',
  did:()=>'Five bards round one table. You were in every one of their songs.'}),
 opp('sl-challenge','bree','fame',{blurb:'A dare, in front of everyone.',caller:'a rival',kit:'hype',minutes:60,
  names:['Out-drink Gimli at the Prancing Pony','Race Legolas up Minas Tirith','Swim the river in your armour','Spend a night alone beyond the Wall','Beat Legolas in an archery contest'],
  cash:[0,300,2000,10000,40000],leadsTo:[o('sl-collab',.12),o('sl-brand',.08)],contactLine:'Dare you. Everyone says you will.',
  did:()=>'You did it. You regret some of it. Everyone is telling the story.'}),
 // ---- patrons ----
 opp('sl-early-access','hogsmeade','fame',{blurb:'A wizard wants you to try something new.',caller:'a wizard',kit:'present',minutes:120,
  names:['Try the Weasleys’ newest joke-shop trick','Wear Madam Malkin’s newest cloak first','Carry the newest sword from Rivendell','Step through Yennefer’s magic portal','Get a gift from Galadriel'],
  cash:[150,1000,6000,30000,120000],leadsTo:[o('sl-showmatch',.12),o('sl-brand',.08)],contactLine:'You try it first, in front of everyone. A few rules apply.',
  did:()=>'You tried it before anyone else. The crowd had a hundred questions and you answered every one.'}),
 opp('sl-adread','bree','fame',{blurb:'A merchant will pay you to promote their goods.',caller:'a merchant',kit:'deal',minutes:60,
  names:['Shout about a Bree baker’s pies','Promote a lord’s new wine','Wear a Quidditch team scarf for money','Promote the bathhouses of Novigrad','Be the face of a Highgarden estate'],
  cash:[800,6000,40000,200000,800000],leadsTo:[o('sl-podcast',.08)],contactLine:'Say a few nice words about us, and the gold is yours.',
  did:()=>'You said the words, and the gold arrived. People rolled their eyes, but they remembered the name.'}),
 // ---- companies ----
 opp('sl-raid-train','novigrad','celebrity',{blurb:'There’s a chain of feasts and you’re on it.',caller:'a host',kit:'party',minutes:120,
  names:['Sing in every tavern from Bree to the next town','Do a round of the Novigrad taverns','Feast your way from Minas Tirith to Rohan','Feast in every castle across the North','Join the midsummer feast across every realm'],
  leadsTo:[o('sl-collab',.15),o('sl-creator-group',.06)],contactLine:'Every hall sends its guests on to the next. You’re after me.',
  did:()=>'Hall after hall, crowd after crowd. Every one of them stopped at yours.'}),
 opp('sl-creator-group','castleblack','celebrity',{blurb:'A company wants you in.',caller:'a company captain',kit:'party',minutes:120,
  names:['Ride with the Rangers of the North','Join the Brotherhood Without Banners','Join the Night’s Watch rangers beyond the Wall','Join Dumbledore’s Army','Join a new Fellowship'],
  cash:[0,0,2000,10000,40000],leadsTo:[o('sl-collab',.15),o('sl-house-party',.1)],contactLine:'Ride with us and you’ll never ride alone.',
  did:()=>'You swore in front of the whole company. Both your names are in the same song now.'}),
 // ---- heralds ----
 opp('sl-frontpage','kingslanding','fame',{blurb:'The heralds want to proclaim you.',caller:'a herald',kit:'present',minutes:90,
  names:['Have your name called out in Bree','Have your deeds announced in Novigrad','Make the front page of the Daily Prophet','Have your name cried from every gate in King’s Landing','Have your name announced in every realm'],
  leadsTo:[o('sl-contract',.1),o('sl-brand',.1)],contactLine:'Tonight the whole realm hears your name. Make it count.',
  did:()=>'New faces at every door. Half of them swore to you.'}),
 opp('sl-platform-offer','novigrad','starQuality',{blurb:'A rival crown is throwing gold at heroes.',caller:'a rival realm’s envoy',kit:'deal',minutes:60,
  names:['Fight for Redania for one night','Raid with Skellige for a week','Ride with Nilfgaard’s army for a month','Fight for the Emperor of Nilfgaard all summer','Take the biggest offer Nilfgaard has ever made'],
  cash:[2000,15000,90000,400000,1500000],leadsTo:[o('sl-podcast',.1),o('sl-talkshow',.06)],contactLine:'We pay more than anyone. That’s the whole pitch.',
  did:()=>'The gold cleared. The crowds were quieter than you’re used to.'}),
 // ---- contests ----
 opp('sl-speedrun','kaermorhen','starQuality',{blurb:'There’s a race with a record to beat.',caller:'a race marshal',kit:'sitdown',minutes:180,
  names:['Race the Bree messenger','Race Ciri through the witcher obstacle course','Ride from Rohan to Minas Tirith in one night','Race Ciri around Novigrad','Beat Gandalf’s riding record across Rohan'],
  cash:[100,800,5000,25000,100000],leadsTo:[o('sl-showmatch',.12),o('sl-charity',.08)],contactLine:'Learn the road. The crowd will see every stumble.',
  did:()=>'Perfect when it mattered. The heralds are still arguing about the time.'}),
 opp('sl-rp-server','novigrad','celebrity',{blurb:'A troupe wants you in their play.',caller:'a troupe master',kit:'extra',minutes:180,
  names:['Play a small part in a Bree play','Act in a street play in Novigrad','Play the second lead at The Chameleon','Star in a play in Braavos','Star in your own play in every realm'],
  leadsTo:[o('sl-collab',.12),o('sl-raid-train',.08)],contactLine:'We wrote a part for you. Stay in it.',
  did:()=>'You stayed in character for six hours. Children were acting it out by morning.'}),
 // ---- chroniclers ----
 opp('sl-documentary','rivendell','celebrity',{blurb:'A chronicler wants to follow you.',caller:'a chronicler',kit:'interview',minutes:150,
  names:['Have a Bree writer tell your story','Have the Citadel write down your story','Have Samwell Tarly write a chapter about you','Get into Bilbo’s next book','Get your life written in the Red Book'],
  cash:[0,500,5000,25000,100000],leadsTo:[o('sl-talkshow',.12),o('sl-reality',.08)],contactLine:'I’ll be the quill behind your sword.',
  did:()=>'They wrote down everything. People are already quoting it back at you.'}),
 opp('sl-reality','novigrad','celebrity',{blurb:'A troupe wants to stage your life.',caller:'a playwright',kit:'party',minutes:150,
  names:['Get a puppet show about you in Bree','Get a comedy about you in Novigrad','Get a tragedy about you at The Chameleon','Get a play about you that tours the Free Cities','Have your life staged for the court in King’s Landing'],
  cash:[0,2000,15000,60000,250000],leadsTo:[o('sl-talkshow',.12),o('sl-podcast',.1)],contactLine:'Masks, songs and drama guaranteed.',
  did:()=>'You were the one everybody talked about after every show.'}),
 opp('sl-book','hogsmeade','fame',{blurb:'A publisher wants your story.',caller:'a publisher',kit:'deal',minutes:90,
  names:['Print a small book of your stories in Bree','Sell your life story at Flourish and Blotts','Write your life story for a wizard publisher','Write your life story for the Citadel','Sell your story in every realm'],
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
