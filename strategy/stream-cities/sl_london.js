// Streamer Life's London: north and east London, where Britain's creators actually live and film. Football is the
// language here: Sunday league on Hackney Marshes, watch-alongs at Boxpark, the charity match at London Stadium and the
// group of friends in the big house up in Highgate who made it all a sport. Around that, Camden Market, Soho's all-night
// espresso bar, a chicken shop on Kingsland Road, the 24-hour beigel counter on Brick Lane, the skaters under the South
// Bank, the screens at Piccadilly Circus, ExCeL's comic con and creator boxing at Wembley.
// The map is scripts/city-map/sl_london.js (assets/city/sl_london/), every place has its own room
// (scripts/blender-streamer/london_rooms.py) and street front, and the app side is src/classic/cities/sl_london.tsx.
// Real places, real events and real UK creators (built from the game's own rig, never drawn to look like them, and never
// dates: romance only goes to the made-up locals).
import {defineCity,move,opp,op} from './kit.js';

const ID='sl_london';
const m=(place,key,stat,name,seen,kit,o)=>move(ID,place,key,stat,name,seen,kit,o);

// ---------- places ----------
const UNIQUE=[
 {id:'ld-camden',name:'Camden Market',icon:'🎪',color:'#e2558f',at:[445,250],like:'club',room:'sl-london-camden',
  blurb:'The market round Camden Lock: food stalls by the canal, vintage in the Stables, tourists, punks and anyone with a camera.',
  moves:[m('ld-camden','food-tour','fame','Eat your way round Camden Market with chat picking every stall','eat round Camden Market','extra',{minutes:90,restHours:12,cost:[15,40,120,400,1000],opportunities:[op('ld-market-pop-up',.08),op('sl-collab',.1),op('vc-hang-out',.06)]}),
   m('ld-camden','vintage','starQuality','Let chat dress you from the vintage stalls for twenty quid','let chat dress you in vintage','pose',{minutes:60,restHours:12,cost:[20,60,200,600,1500],opportunities:[op('sl-merch',.12),op('sl-brand',.08)]}),
   m('ld-camden','lock-irl','celebrity','Walk the towpath from Camden Lock and talk to everyone you pass','walk Camden Lock live','pose',{minutes:60,restHours:10,opportunities:[op('sl-meetup',.1),op('vc-date',.05),op('sl-challenge',.08)]}),
   m('ld-camden','pop-up','fame','Run your own merch stall in the Stables for a Saturday','run a merch stall in Camden','deal',{minutes:180,restHours:72,followers:25000,cost:[200,600,2000,6000,15000],opportunities:[op('ld-market-pop-up',.15),op('sl-merch',.15),op('sl-meetup',.1)]})]},
 {id:'ld-primrose',name:'Primrose Hill',icon:'🌳',color:'#6a9a4c',at:[206,286],like:'club',room:'sl-london-primrose',
  blurb:'The grassy hill north of Regent’s Park with the best free view of London. Sunsets, picnics, and somebody filming a proposal.',
  moves:[m('ld-primrose','sunset','celebrity','Watch the sun go down over London with chat','watch the sunset from Primrose Hill','rest',{minutes:60,restHours:24,opportunities:[op('vc-hang-out',.08),op('sl-podcast',.06)]}),
   m('ld-primrose','run','starQuality','Run up Primrose Hill ten times with chat counting','run Primrose Hill with chat counting','extra',{minutes:60,restHours:12,opportunities:[op('sl-challenge',.12),op('ld-sunday-league',.06)]}),
   m('ld-primrose','picnic','starQuality','Take {with} for a picnic on Primrose Hill, camera off for once','picnic with {with} on Primrose Hill','rest',{needs:'partner',minutes:90,restHours:24,opportunities:[op('vc-date',.12)]})]},
 {id:'ld-kingscross',name:'Coal Drops Yard',icon:'🏭',color:'#a8603f',at:[742,310],like:'events',room:'sl-london-kingscross',
  blurb:'The old coal sheds at King’s Cross, all shops and restaurants now, with the offices of the platforms, agencies and brands next door.',
  moves:[m('ld-kingscross','creator-day','fame','Go to a creator day at the platform’s King’s Cross office and vlog it','vlog a creator day at King’s Cross','interview',{minutes:120,restHours:48,followers:5000,opportunities:[op('sl-brand',.15),op('sl-early-access',.08),op('sl-contract',.05)]}),
   m('ld-kingscross','pitch','starQuality','Pitch your own series to a platform commissioner','pitch your own series at King’s Cross','deal',{minutes:90,restHours:72,followers:50000,opportunities:[op('sl-contract',.15),op('sl-platform-offer',.1),op('sl-documentary',.08),op('sl-book',.06)]}),
   m('ld-kingscross','fountains','celebrity','Dodge the Granary Square fountains with {with}','dodge the fountains with {with}','hype',{needs:'friend',minutes:45,restHours:10,opportunities:[op('sl-collab',.12),op('vc-hang-out',.08)]})]},
 {id:'ld-soho',name:'Bar Italia',icon:'☕',color:'#c8102e',at:[630,780],like:'club',room:'sl-london-soho',
  blurb:'The espresso bar on Frith Street that has stayed open almost all night since 1949. Every comedian, editor and streamer in Soho ends up here.',
  moves:[m('ld-soho','three-am','celebrity','Sit at the counter at 3 AM and talk to chat about life','talk to chat at 3 AM in Soho','sitdown',{minutes:60,restHours:10,opportunities:[op('sl-podcast',.12),op('sl-book',.04),op('vc-intro',.08)]}),
   m('ld-soho','soho-walk','fame','Walk Soho after midnight and interview whoever’s still out','interview Soho after midnight','interview',{minutes:90,restHours:12,opportunities:[op('ld-chicken-interview',.06),op('sl-talkshow',.06),op('sl-collab',.08)]}),
   m('ld-soho','edit-night','starQuality','Edit your week’s video at the counter with chat giving notes','edit your video live in Soho','sitdown',{minutes:120,restHours:12,opportunities:[op('sl-documentary',.05),op('sl-brand',.08)]}),
   m('ld-soho','coffee-with','celebrity','Have an espresso with {with} at Bar Italia, live','have an espresso with {with}','sitdown',{needs:'friend',minutes:45,restHours:10,opportunities:[op('vc-intro',.12),op('sl-collab',.1)]})]},
 {id:'ld-piccadilly',name:'Piccadilly Circus',icon:'📺',color:'#2f6bd8',at:[548,858],like:'events',room:'sl-london-piccadilly',
  blurb:'The curved wall of screens over the West End’s busiest corner, the statue on the steps and buses going round all night.',
  moves:[m('ld-piccadilly','fan-swarm','fame','Tell chat you’re at Piccadilly Circus and see who turns up','announce Piccadilly Circus to chat','entrance',{minutes:60,restHours:48,followers:25000,hype:1.6,opportunities:[op('sl-meetup',.2),op('ld-billboard',.06)]}),
   m('ld-piccadilly','tourists','celebrity','Be a tour guide for tourists who have no idea who you are','give a tour of the West End','pose',{minutes:60,restHours:10,opportunities:[op('sl-challenge',.1),op('vc-date',.05)]}),
   m('ld-piccadilly','screens','fame','Buy a minute on the Piccadilly screens and film the reactions','put your face on the Piccadilly screens','hype',{minutes:60,restHours:168,followers:100000,cost:[1500,4000,10000,25000,60000],hype:1.8,opportunities:[op('ld-billboard',.18),op('sl-brand',.15)]})]},
 {id:'ld-hydepark',name:'Hyde Park',icon:'🎡',color:'#1d3a5f',at:[255,820],like:'club',room:'sl-london-hydepark',
  blurb:'The big park in the west, with the Serpentine, the bandstand and, every winter, the rides, chalets and lights of Winter Wonderland.',
  moves:[m('ld-hydepark','wonderland','celebrity','Do every ride at Winter Wonderland and try not to be sick','ride everything at Winter Wonderland','hype',{minutes:90,restHours:24,cost:[30,80,200,500,1200],opportunities:[op('ld-wonderland',.08),op('vc-hang-out',.08),op('sl-challenge',.08)]}),
   m('ld-hydepark','serpentine','starQuality','Take a dip in the Serpentine with the year-round swimmers','swim in the Serpentine','extra',{minutes:60,restHours:24,opportunities:[op('sl-challenge',.15),op('sl-charity',.06)]}),
   m('ld-hydepark','skate-date','starQuality','Go ice skating with {with} at Winter Wonderland','go skating with {with}','dance',{needs:'partner',minutes:90,restHours:24,cost:[30,60,150,400,1000],opportunities:[op('vc-date',.12)]})]},
 {id:'ld-southbank',name:'Southbank Skate Space',icon:'🛹',color:'#7a4fd6',at:[727,1050],like:'club',room:'sl-london-southbank',
  blurb:'The Undercroft under the Southbank Centre, skated since the seventies and sprayed over a thousand times. The skaters saved it from developers, twice.',
  moves:[m('ld-southbank','learn','starQuality','Learn to skate in the Undercroft and fall in front of the locals','learn to skate in the Undercroft','extra',{minutes:60,restHours:10,opportunities:[op('ld-skate-film',.08),op('sl-challenge',.1)]}),
   m('ld-southbank','book-stalls','celebrity','Let chat pick you a book from the stalls under Waterloo Bridge','buy a book chat picks on the South Bank','pose',{minutes:45,restHours:12,cost:[5,10,20,40,80],opportunities:[op('sl-book',.04),op('vc-intro',.06)]}),
   m('ld-southbank','river-walk','celebrity','Walk the South Bank with {with} from the Eye to the Tate','walk the South Bank with {with}','pose',{needs:'friend',minutes:60,restHours:10,opportunities:[op('vc-hang-out',.12),op('sl-collab',.08)]})]},
 {id:'ld-wembley',name:'OVO Arena Wembley',icon:'🥊',color:'#1d3a8a',at:[144,190],like:'events',room:'sl-london-wembley',
  blurb:'The arena in the shadow of Wembley’s arch, where the creator boxing cards come when the whole country wants to watch.',
  moves:[m('ld-wembley','ringside','celebrity','Stream from ringside at a Misfits Boxing night','stream from ringside at Wembley','hype',{minutes:150,restHours:48,followers:10000,cost:[150,500,2000,6000,15000],opportunities:[op('ld-fight-card',.1),op('sl-fight',.08),op('sl-celeb-guest',.06)]}),
   m('ld-wembley','camp','starQuality','Do a week of fight camp with a real boxing coach, on stream','do fight camp on stream','extra',{minutes:120,restHours:72,followers:25000,opportunities:[op('ld-fight-card',.18),op('sl-fight',.1)]}),
   m('ld-wembley','walkout','fame','Walk out at Wembley for your own fight, live','walk out for your own fight at Wembley','entrance',{minutes:180,restHours:504,followers:500000,cost:[2000,6000,20000,60000,150000],hype:2.6,opportunities:[op('sl-talkshow',.15),op('sl-brand',.2),op('sl-contract',.08)]})]},
 {id:'ld-highgate',name:'The Highgate House',icon:'🏡',color:'#b07a5a',at:[704,150],like:'events',room:'sl-london-highgate',
  blurb:'The big Victorian house up in Highgate where a group of YouTubers live and film: football in the garden, a wall of screens and a kitchen where every video gets planned.',
  moves:[m('ld-highgate','visit','celebrity','Get invited round to the Highgate House and meet everyone','visit the Highgate House','pose',{minutes:60,restHours:24,followers:5000,opportunities:[op('ld-house-video',.12),op('sl-house-party',.1),op('sl-creator-group',.05)]}),
   m('ld-highgate','garden-match','starQuality','Play crossbar challenge in the garden with the whole house','play crossbar challenge in the garden','hype',{minutes:60,restHours:24,followers:25000,opportunities:[op('ld-sunday-league',.1),op('ld-charity-squad',.06),op('ld-house-video',.1)]}),
   m('ld-highgate','fifa-night','fame','Play a football game tournament on the big screen, loser does a forfeit','play a football game tournament at the house','party',{minutes:150,restHours:24,followers:50000,opportunities:[op('sl-showmatch',.12),op('sl-collab',.12)]}),
   m('ld-highgate','move-in','fame','Move into the Highgate House, live','move into the Highgate House','entrance',{minutes:120,restHours:504,followers:500000,cost:[3000,10000,30000,70000,160000],opportunities:[op('ld-house-video',.25),op('sl-brand',.15)]})]},
 {id:'ld-chicken',name:'Sam’s Chicken',icon:'🍗',color:'#d0202e',at:[1023,270],like:'club',room:'sl-london-chicken',
  blurb:'The chicken shop on Kingsland Road in Dalston: two-piece meals, a fridge of cans and a window counter that has hosted a hundred interviews.',
  moves:[m('ld-chicken','rate','fame','Rate every box on the menu with chat scoring','rate the whole chicken shop menu','sitdown',{minutes:45,restHours:10,cost:[8,20,50,120,300],opportunities:[op('ld-chicken-interview',.1),op('sl-challenge',.1)]}),
   m('ld-chicken','hot-wings','starQuality','Eat the hottest wings in Dalston without a drink','eat the hottest wings in Dalston','hype',{minutes:30,restHours:24,opportunities:[op('sl-challenge',.18),op('sl-brand',.06)]}),
   m('ld-chicken','interview','celebrity','Interview {with} over a two-piece at the window counter','interview {with} at the chicken shop','interview',{needs:'friend',minutes:60,restHours:12,opportunities:[op('ld-chicken-interview',.15),op('sl-collab',.1)]})]},
 {id:'ld-boxpark',name:'Boxpark Shoreditch',icon:'⚽',color:'#1f2024',at:[1135,630],like:'club',room:'sl-london-boxpark',
  blurb:'Shipping containers turned into food stalls and bars at the top of Shoreditch High Street. On England nights it is the loudest place in London.',
  moves:[m('ld-boxpark','watch-along','fame','Do a live watch-along of the England game from the Boxpark terrace','do an England watch-along at Boxpark','party',{minutes:120,restHours:24,cost:[20,60,200,600,1500],opportunities:[op('sl-football',.12),op('vc-hang-out',.1),op('ld-charity-squad',.04)]}),
   m('ld-boxpark','food-wars','starQuality','Order from every unit and let chat crown a winner','rank every Boxpark stall','extra',{minutes:90,restHours:12,cost:[20,60,180,500,1200],opportunities:[op('sl-brand',.1),op('sl-challenge',.08)]}),
   m('ld-boxpark','crew-night','celebrity','Take the whole crew to Boxpark for the late game','take the crew to Boxpark','party',{needs:'entourage',minutes:120,restHours:12,cost:[60,200,600,1800,4500],opportunities:[op('vc-hang-out',.15),op('sl-collab',.1)]})]},
 {id:'ld-bricklane',name:'Beigel Bake',icon:'🥯',color:'#8e4a35',at:[1222,720],like:'club',room:'sl-london-bricklane',
  blurb:'The 24-hour beigel shop on Brick Lane: salt beef, mustard and a queue out the door at 3 AM. Next door, the Old Truman Brewery and the Sunday market.',
  moves:[m('ld-bricklane','salt-beef','fame','Get a salt beef beigel at 3 AM and review it live','review a 3 AM salt beef beigel','sitdown',{minutes:30,restHours:10,cost:[9,9,20,40,80],opportunities:[op('sl-podcast',.08),op('vc-hang-out',.08)]}),
   m('ld-bricklane','market','celebrity','Hunt the Sunday market on Brick Lane for the strangest thing under a tenner','hunt Brick Lane market with chat','pose',{minutes:90,restHours:24,cost:[10,10,30,60,120],opportunities:[op('sl-merch',.1),op('sl-challenge',.08)]}),
   m('ld-bricklane','murals','starQuality','Shoot thumbnails against the Brick Lane murals','shoot thumbnails on Brick Lane','pose',{minutes:60,restHours:12,opportunities:[op('sl-brand',.1),op('ld-skate-film',.04)]})]},
 {id:'ld-studio',name:'Hackney Wick Studio',icon:'🎥',color:'#8e5a42',at:[1444,470],like:'label',room:'sl-london-studio',
  blurb:'Your unit in a painted warehouse on the canal at Hackney Wick: three cameras, a green screen, a leather sofa and a timer on the wall for subathons.',
  moves:[m('ld-studio','studio-stream','fame','Run a full studio stream with three cameras and a guest chair','run a studio stream at Hackney Wick','present',{minutes:150,restHours:24,cost:[80,300,1200,4000,12000],opportunities:[op('sl-guest',.12),op('sl-collab',.12),op('sl-brand',.08),op('sl-rp-server',.06),op('sl-raid-train',.06)]}),
   m('ld-studio','subathon','fame','Start a subathon in the studio: every new sub adds time to the clock','start a subathon at Hackney Wick','hype',{minutes:480,restHours:168,followers:100000,hype:2.2,opportunities:[op('sl-celeb-guest',.25),op('sl-brand',.2),op('sl-frontpage',.12),op('sl-contract',.1)]}),
   m('ld-studio','collab','celebrity','Bring {with} to Hackney Wick for a collab','collab with {with} at your studio','party',{needs:'friend',minutes:120,restHours:12,opportunities:[op('sl-collab',.18),op('ld-house-video',.05)]}),
   m('ld-studio','canal','starQuality','Paddle a canoe down the canal from the studio with chat steering','canoe the canal with chat steering','extra',{minutes:60,restHours:12,opportunities:[op('sl-challenge',.12),op('vc-hang-out',.06)]})]},
 {id:'ld-marshes',name:'Hackney Marshes',icon:'🥅',color:'#2f6b4a',at:[1388,150],like:'club',room:'sl-london-marshes',
  blurb:'Dozens of football pitches side by side on the Lea. Every Sunday morning, hundreds of teams, one tea hut and a lot of shouting.',
  moves:[m('ld-marshes','sunday','starQuality','Turn up on Sunday morning and ask any team if they need a player','ask for a game on Hackney Marshes','hype',{minutes:120,restHours:24,opportunities:[op('ld-sunday-league',.18),op('sl-football',.1)]}),
   m('ld-marshes','crossbar','fame','Try the crossbar challenge until you hit it, however long it takes','do the crossbar challenge on the Marshes','extra',{minutes:60,restHours:12,opportunities:[op('sl-challenge',.12),op('ld-charity-squad',.04)]}),
   m('ld-marshes','creator-five','celebrity','Organise a creators’ five-a-side and bring {with}','play creator five-a-side with {with}','hype',{needs:'friend',minutes:90,restHours:24,followers:10000,opportunities:[op('sl-football',.15),op('ld-charity-squad',.06),op('sl-collab',.1)]})]},
 {id:'ld-stadium',name:'London Stadium',icon:'🏟️',color:'#7a2f5f',at:[1710,560],like:'events',room:'sl-london-stadium',
  blurb:'The Olympic stadium in Stratford with the red Orbit next to it. Football on Saturdays, and every couple of years the YouTube charity match fills it.',
  moves:[m('ld-stadium','matchday','celebrity','Stream your matchday from the stands','stream a matchday at London Stadium','hype',{minutes:150,restHours:24,cost:[50,150,500,1500,4000],opportunities:[op('sl-football',.1),op('sl-celeb-guest',.06)]}),
   m('ld-stadium','orbit','starQuality','Ride the Orbit slide with chat counting how loud you scream','ride the Orbit slide','hype',{minutes:45,restHours:24,cost:[20,20,40,80,150],opportunities:[op('sl-challenge',.12)]}),
   m('ld-stadium','charity-match','fame','Play in the charity match in front of sixty thousand people','play in the charity match at London Stadium','hype',{minutes:180,restHours:504,followers:250000,hype:2.4,opportunities:[op('sl-charity',.25),op('sl-brand',.15),op('sl-celeb-guest',.12)]})]},
 {id:'ld-westfield',name:'Westfield Stratford City',icon:'🛍️',color:'#2a3a5a',at:[1870,460],like:'events',room:'sl-london-westfield',
  blurb:'The biggest shopping centre in town, next to the Olympic Park. Mall IRL streams, pop-up stages and meet-and-greets that close the atrium.',
  moves:[m('ld-westfield','haul','fame','Spend whatever chat donates in one hour at Westfield','spend chat’s donations at Westfield','pose',{minutes:60,restHours:24,followers:5000,cost:[50,200,800,3000,8000],opportunities:[op('sl-brand',.12),op('sl-merch',.08)]}),
   m('ld-westfield','meet','celebrity','Hold a meet-and-greet on the pop-up stage','hold a meet-and-greet at Westfield','pose',{minutes:120,restHours:72,followers:50000,hype:1.6,opportunities:[op('sl-meetup',.2),op('sl-merch',.1)]}),
   m('ld-westfield','hide-seek','starQuality','Play hide and seek in Westfield with {with}','play hide and seek in Westfield with {with}','hype',{needs:'friend',minutes:90,restHours:24,opportunities:[op('sl-collab',.15),op('ld-house-video',.05)]})]},
 {id:'ld-excel',name:'ExCeL London',icon:'🎮',color:'#1d3a5f',at:[1895,860],like:'events',room:'sl-london-excel',
  blurb:'The long exhibition halls on the Royal Victoria Dock. MCM Comic Con twice a year, gaming expos, and queues for anybody with a following.',
  moves:[m('ld-excel','con-floor','celebrity','Walk the MCM Comic Con floor and stream every booth','stream the comic con floor at ExCeL','pose',{minutes:120,restHours:24,followers:10000,cost:[30,30,60,120,200],opportunities:[op('ld-comic-con',.15),op('sl-early-access',.1),op('sl-showmatch',.06)]}),
   m('ld-excel','tournament','starQuality','Enter the open tournament at the gaming expo','enter the ExCeL tournament','sitdown',{minutes:180,restHours:48,followers:25000,opportunities:[op('sl-showmatch',.18),op('sl-speedrun',.1)]}),
   m('ld-excel','cosplay','fame','Turn up in a cosplay chat voted for','cosplay at comic con','pose',{minutes:120,restHours:48,followers:5000,cost:[40,120,400,1200,3000],opportunities:[op('ld-comic-con',.12),op('sl-merch',.08)]})]},
 {id:'ld-airport',name:'London City Airport',icon:'✈️',color:'#4a3a8a',at:[1862,1000],like:'events',room:'sl-london-airport',
  blurb:'The little airport between the docks, five minutes from Canary Wharf. Private jets on one side, the short hops to Europe on the other.',
  moves:[m('ld-airport','plane-spot','fame','Watch the jets come in over the dock and guess who’s on them','plane-spot at City Airport','rest',{minutes:60,restHours:24,followers:100000,opportunities:[op('sl-trip',.12)]}),
   m('ld-airport','weekend','celebrity','Take chat on a weekend hop to Europe and back','take chat on a weekend in Europe','entrance',{minutes:240,restHours:168,followers:250000,cost:[800,2500,8000,25000,60000],opportunities:[op('sl-trip',.15),op('sl-brand',.1)]})]},
];

// ---------- London's own opportunities ----------
const o=(id,place,stat,x)=>opp(ID,id,place,stat,x);
const OPPORTUNITIES=[
 o('ld-sunday-league','ld-marshes','starQuality',{blurb:'A Sunday league side wants you up front.',caller:'a Sunday league manager',kit:'hype',minutes:120,
  names:['Make up the numbers for Gaz’s Sunday side on Hackney Marshes','Play ninety minutes for Royal Oak FC as they chase promotion','Captain a creators’ five-a-side against the Arsenal academy','Play a streamed exhibition with ex-pros on the Marshes','Lead a creator side against the Chelsea Legends'],
  cash:[0,0,1500,8000,30000],leadsTo:[op('ld-charity-squad',.08),op('sl-football',.1)],contactLine:'We’re a man short and kick-off is at ten. Boots on.',
  did:()=>'You ran yourself into the ground on the Marshes. One tackle is already a clip everybody is sending each other.'}),
 o('ld-chicken-interview','ld-chicken','celebrity',{blurb:'A chicken-shop interview show wants you.',caller:'an interview-show producer',kit:'interview',minutes:60,
  names:['A UCL student channel interviews you over wings at Sam’s Chicken','Hassan films you rating every box on the Sam’s Chicken menu','Amelia Dimoldenberg sits you down for Chicken Shop Date','Chicken Shop Date’s Christmas special books you','A Chicken Shop Date that ends up trending everywhere'],
  cash:[0,200,1500,8000,25000],leadsTo:[op('sl-talkshow',.1),op('sl-podcast',.1)],contactLine:'Two-piece and chips, one camera, and nowhere to hide. Are you in?',
  did:()=>'The awkward silences made the cut. People are quoting your answers back to you in the street.'}),
 o('ld-charity-squad','ld-stadium','fame',{blurb:'The charity match wants you in the squad.',caller:'the charity match organiser',kit:'hype',minutes:180,
  names:['Be a ball kid at the charity match','Sit on the bench at the charity match','Come on in the second half of the charity match','Start up front at London Stadium','Captain a side in front of sixty thousand at London Stadium'],
  cash:[0,0,2000,10000,40000],leadsTo:[op('sl-charity',.15),op('sl-brand',.12)],contactLine:'Every penny goes to charity, and the whole internet is watching. We want you there.',
  did:()=>'Sixty thousand people sang your name for about four seconds. The total for charity broke the record.'}),
 o('ld-fight-card','ld-wembley','starQuality',{blurb:'A creator boxing card wants you.',caller:'a fight promoter',kit:'hype',minutes:150,
  names:['Spar on the Misfits undercard livestream','Fight on the undercard at OVO Arena Wembley','Take the co-main event at OVO Arena Wembley','Headline a creator fight night at Wembley','A Wembley Stadium fight against Deji with the whole country watching'],
  cash:[500,3000,20000,90000,350000],leadsTo:[op('sl-talkshow',.12),op('sl-brand',.12)],contactLine:'We’ve got a slot on the card and an opponent who has been talking about you. Want it?',
  did:()=>'You made the walk, you made the weight and you made it to the final bell. The face-off clip did numbers on its own.'}),
 o('ld-comic-con','ld-excel','celebrity',{blurb:'MCM Comic Con wants you on the bill.',caller:'an MCM Comic Con booker',kit:'present',minutes:150,
  names:['Run a table in Artist Alley at MCM Comic Con','Host a panel on the creator stage','Do a signing with a queue round the hall','Headline the main stage at MCM Comic Con','Be the face of MCM Comic Con'],
  cash:[0,500,3000,12000,40000],leadsTo:[op('sl-merch',.12),op('sl-meetup',.1)],contactLine:'The hall is booked solid and people keep asking if you’re coming.',
  did:()=>'The queue went round the hall twice. You signed things you will never be able to explain.'}),
 o('ld-skate-film','ld-southbank','starQuality',{blurb:'The Southbank skaters want you in their film.',caller:'a Southbank skater',kit:'extra',minutes:120,
  names:['Hold the camera for Kieran’s Southbank skate clip','Be in the slam section of a Southbank skate video','Get a part in Palace Skateboards’ new video','Premiere the Palace video on your stream','Fund and star in a skate film about the Undercroft'],
  cash:[0,0,500,3000,0],cost:[0,0,0,0,8000],leadsTo:[op('sl-collab',.1),op('sl-documentary',.06)],contactLine:'You’re terrible, but you keep coming back. That’s what we want on film.',
  did:()=>'The locals clapped when you finally landed it. Nobody mentions the forty times before.'}),
 o('ld-house-video','ld-highgate','fame',{blurb:'The Highgate House wants you in a video.',caller:'the Highgate House manager',kit:'party',minutes:120,
  names:['Be an extra in a Highgate House video','Play in a Highgate House hide and seek','Join a Highgate House twenty-versus-one','Co-star in a Highgate House road trip','Be the special guest in the Christmas video'],
  cash:[0,300,2500,12000,40000],leadsTo:[op('sl-collab',.15),op('ld-charity-squad',.06)],contactLine:'The lads asked for you by name. Filming starts at eleven, so don’t be late.',
  did:()=>'You got roasted for an hour and loved every second of it. The comments want you back.'}),
 o('ld-billboard','ld-piccadilly','fame',{blurb:'A brand wants your face on the Piccadilly screens.',caller:'a brand manager',kit:'present',minutes:60,
  names:['Your clip plays on a Piccadilly screen for one minute','An Adidas ad with you on the Piccadilly lights','A Samsung Galaxy launch with you on the curve for a week','You take over the whole Piccadilly curve for a night','Your own campaign on the Piccadilly lights for a month'],
  cash:[300,2500,15000,60000,200000],leadsTo:[op('sl-brand',.15),op('sl-merch',.1)],contactLine:'The whole of the West End will see it. We just need you for the shoot.',
  did:()=>'You stood at the statue and watched your own face go up on the lights. Your mum has the photo as her background now.'}),
 o('ld-market-pop-up','ld-camden','fame',{blurb:'Camden Market wants your merch.',caller:'a Camden stallholder',kit:'deal',minutes:120,
  names:['Sell a box of your stickers on Roxy’s stall','Share Roxy’s stall for a Saturday','Your own stall in the Stables for a weekend','A pop-up shop by Camden Lock for a month','A permanent shop in Camden with your name over it'],
  cash:[100,600,3000,12000,45000],leadsTo:[op('sl-merch',.15),op('sl-meetup',.1)],contactLine:'Tourists buy anything with a face on it. Might as well be yours.',
  did:()=>'You sold out by four, mostly to people who had never heard of you until today.'}),
 o('ld-wonderland','ld-hydepark','celebrity',{blurb:'A brand books you to stream from Winter Wonderland.',caller:'a brand manager',kit:'party',minutes:120,
  names:['A free Winter Wonderland wristband for one stream','A Coca-Cola night on the rides','A sponsored chalet with your name on it','Host Winter Wonderland’s opening night stream','Light up the big wheel to open the season'],
  cash:[0,800,4000,15000,50000],leadsTo:[op('sl-brand',.12),op('vc-hang-out',.08)],contactLine:'Mulled wine, the big wheel, and a camera crew that does the hard work. Easy money.',
  did:()=>'You screamed on every ride and chat loved it. The brand has already asked about next year.'}),
];

// ---------- London's people ----------
// Rows: [key, name, grade, sex (m/f), skin (0 light, 1 dark), platform, who they are, offers]
// How London's people dress (rig values from src/controls.json, the same ones src/classic/vice/npc-looks.mjs uses): a
// grey, rainy city, so long trousers, trainers, knits, jackets and caps, in navy, black, grey, stone and the odd club
// red. `top` and `bottom` are the rig's fabric numbers (2 navy, 3 grey, 4 stone, 5 black, 7 red, 8 sky, 9 claret,
// 14 denim); `coat` is the outer layer (5 navy, 6 olive, 7 cream jacket, 8 varsity, 9 blazer) and its fabric.
const fabric=(top,bottom)=>{const o={waistClothingVariant:bottom};
 for(const side of ['front','back']){
  for(const k of ['Extended','Short','Shoulder'])o[`${side}${k}SleeveVariant`]=top;
  o[`${side}FullSleeveVariant`]=0;// no forearm sleeve under a short one (it leaves a bare elbow)
  for(const k of ['ThighPants','ShinPants','ShinPants2','ThighShorts'])o[`${side}${k}Variant`]=bottom;
 }
 return o;};
const dress=({top=2,bottom=2,coat=0,coatFabric=1,shoe=3,shoeColor=1,...o})=>({eyes:1,eyebrows:1,frontSleeveStyle:2,backSleeveStyle:2,
 frontThighStyle:1,backThighStyle:1,frontShinStyle:1,backShinStyle:1,frontShoe:shoe,backShoe:shoe,shoeColor,
 ...fabric(top,bottom),...(coat?{vestStyle:coat,outerwearVariant:coatFabric}:{}),...o});
const man=({hair=1,colour=2,shirt=6,top=2,...o})=>dress({bodyType:0,hairSet:o.bald?0:1,maleHairStyle:o.bald?0:hair,hairColor:colour,shirtStyle:shirt,shirtVariant:top,top,...o});
const woman=({hair=14,colour=2,shirt=1,top=5,...o})=>dress({bodyType:1,hairSet:2,femaleHairStyle:hair,hairColor:colour,femaleShirtStyle:shirt,femaleShirtVariant:top,top,...o});
const LOOKS={
 // The big house and the Twitch lads: hoodies-and-trainers creators, a jacket for the one who runs the business.
 angryginge:man({hair:6,colour:4,top:7,bottom:5,headwear:23}),
 miniminter:man({hair:3,colour:2,top:5,bottom:3,coat:5,coatFabric:5}),
 w2s:man({hair:9,colour:4,top:8,bottom:2,headwear:21}),
 zerkaa:man({hair:10,colour:2,shirt:10,top:2,bottom:4,coat:9,coatFabric:1,shoe:1,shoeColor:5,headStyle:12}),
 tbjzl:man({hair:12,colour:1,top:5,bottom:5,coat:8,coatFabric:5}),
 behzinga:man({hair:2,colour:2,top:3,bottom:5,headStyle:11}),
 'danny-aarons':man({hair:7,colour:2,top:9,bottom:2,headwear:25}),
 'sophie-reid':woman({hair:16,colour:4,top:2,bottom:14,coat:5,coatFabric:2}),
 // Football creators: club colours, tracksuit dark, caps.
 chunkz:man({hair:13,colour:1,top:5,bottom:5,headStyle:11,headwear:25}),
 'yung-filly':man({hair:11,colour:1,top:7,bottom:5,necklace:1}),
 'harry-pinero':man({hair:1,colour:1,top:4,bottom:2,coat:6,coatFabric:6,headStyle:12}),
 'niko-omilana':man({hair:14,colour:1,top:8,bottom:2,headwear:21}),
 'gaz-sunday-league':man({hair:4,colour:2,top:7,bottom:3,headStyle:11,coat:5,coatFabric:5}),
 // Creators: Amelia's red, Max's jumper, Deji's fight-week black.
 'amelia-dimoldenberg':woman({hair:15,colour:2,top:7,bottom:5,coat:9,coatFabric:1,shoe:1,shoeColor:3,lipColor:3,earrings:1}),
 'nella-rose':woman({hair:17,colour:1,top:9,bottom:14,earrings:2,lipColor:5}),
 'max-fosh':man({hair:5,colour:2,shirt:10,top:8,bottom:4,coat:7,coatFabric:7,shoe:2,shoeColor:6}),
 deji:man({hair:12,colour:1,top:5,bottom:5,headStyle:12,necklace:5}),
 'kieran-southbank':man({hair:8,colour:2,top:3,bottom:14,headwear:25,shoe:2,shoeColor:3}),
 // Locals.
 'ruby-hale':woman({hair:18,colour:4,top:4,bottom:14,earrings:1}),
 'theo-marsh':man({hair:3,colour:2,top:9,bottom:2,coat:6,coatFabric:6}),
 'zara-okafor':woman({hair:17,colour:1,top:5,bottom:5,coat:7,coatFabric:7,earrings:3}),
 'jamal-pierce':man({hair:11,colour:1,top:4,bottom:2,headStyle:12,headwear:21}),
 'roxy-camden':woman({hair:16,colour:3,top:9,bottom:5,coat:8,coatFabric:5,shoe:4,shoeColor:3,earrings:4}),
 'enzo-bar-italia':man({hair:2,colour:3,shirt:10,top:4,bottom:5,coat:9,coatFabric:1,shoe:1,shoeColor:3}),
 'hassan-chicken-shop':man({hair:1,colour:1,top:7,bottom:5,headStyle:11}),
 'irene-beigel-bake':woman({hair:14,colour:3,top:4,bottom:3,glasses:1,shoe:1,shoeColor:5}),
 'dev-boxpark':man({hair:13,colour:1,top:5,bottom:3,coat:5,coatFabric:5,headStyle:12}),
 // Industry: King's Cross offices.
 'priya-shah':woman({hair:19,colour:1,top:1,bottom:5,coat:9,coatFabric:1,shoe:1,shoeColor:3,earrings:3,lipColor:5}),
 'olly-grant':man({hair:10,colour:4,shirt:10,top:8,bottom:4,coat:5,coatFabric:5,shoe:3,shoeColor:1}),
};

const PEOPLE={
 streamers:{name:'London’s streamers and YouTubers',rows:[
  ['angryginge','AngryGinge','A','m',0,'twitch','Twitch’s biggest name in Britain. Football, chaos and a chat that never sleeps',['sl-collab','ld-sunday-league','sl-guest']],
  ['miniminter','Miniminter','A','m',0,'youtube','One of the lads in the big house. Football videos, challenges and losing every bet',['ld-house-video','ld-charity-squad','sl-collab']],
  ['w2s','W2S','B','m',0,'youtube','The loudest one in the house. Pranks, forfeits and a lot of shouting',['ld-house-video','sl-challenge']],
  ['zerkaa','Zerkaa','B','m',0,'youtube','Keeps the house running. Quietly runs half the group’s businesses',['ld-house-video','sl-brand']],
  ['tbjzl','TBJZL','B','m',1,'youtube','The house’s most competitive player. Hates losing at anything',['ld-house-video','sl-showmatch']],
  ['behzinga','Behzinga','B','m',0,'youtube','From the loudest in the house to marathon runner. Will race anyone',['ld-charity-squad','sl-challenge']],
  ['danny-aarons','Danny Aarons','C','m',0,'twitch','Football streamer who rages at every result and never misses a game',['sl-collab','ld-sunday-league']],
  ['sophie-reid','Sophie Reid','D','f',0,'twitch','Thirty viewers and a lot of plans. Streams from her flat in Walthamstow',['sl-collab','vc-hang-out']],
 ]},
 footy:{name:'Football creators',rows:[
  ['chunkz','Chunkz','A','m',1,'youtube','Comedian, presenter and the funniest man on any charity-match pitch',['ld-charity-squad','sl-talkshow','sl-collab']],
  ['yung-filly','Yung Filly','B','m',1,'youtube','Footballer turned presenter. Can talk anyone into anything',['ld-charity-squad','sl-football']],
  ['harry-pinero','Harry Pinero','B','m',1,'youtube','Comedy, a podcast and a crowd wherever he goes',['sl-podcast','ld-chicken-interview']],
  ['niko-omilana','Niko Omilana','B','m',1,'youtube','Prank videos with impossible stunts, once ran for Mayor of London',['sl-challenge','ld-comic-con']],
  ['gaz-sunday-league','Gaz (Sunday League Manager)','D','m',0,'','Runs a Sunday side on the Marshes. Always a man short',['ld-sunday-league']],
 ]},
 creators:{name:'Creators and personalities',rows:[
  ['amelia-dimoldenberg','Amelia Dimoldenberg','A','f',0,'youtube','Hosts the most awkward interview show in Britain, in a chicken shop',['ld-chicken-interview','sl-talkshow']],
  ['nella-rose','Nella Rose','B','f',1,'youtube','Storytimes, challenges and a laugh you can hear from the next room',['sl-collab','sl-podcast']],
  ['max-fosh','Max Fosh','B','m',0,'youtube','Polite pranks in the street that somehow always work',['sl-challenge','ld-billboard']],
  ['deji','Deji','B','m',1,'youtube','Creator boxer. Never turns down a fight on any card',['ld-fight-card','sl-fight']],
  ['kieran-southbank','Kieran (Southbank Skater)','D','m',0,'','Has skated the Undercroft every day since he was eleven',['ld-skate-film']],
 ]},
 locals:{name:'Locals',rows:[
  ['ruby-hale','Ruby Hale','C','f',0,'','Barista in Camden who films short sketches on her breaks',['vc-date','vc-hang-out']],
  ['theo-marsh','Theo Marsh','C','m',0,'','Plays Sunday league and works in a record shop on Berwick Street',['vc-date','ld-sunday-league']],
  ['zara-okafor','Zara Okafor','C','f',1,'','Photographer in Hackney Wick who shoots every creator’s thumbnails',['vc-date','vc-intro']],
  ['jamal-pierce','Jamal Pierce','C','m',1,'','Runs a food stall at Boxpark and knows everyone in Shoreditch',['vc-date','vc-hang-out']],
  ['roxy-camden','Roxy (Camden Stallholder)','D','f',0,'','Has run the same vintage stall by the lock for twenty years',['ld-market-pop-up']],
  ['enzo-bar-italia','Enzo (Bar Italia)','D','m',0,'','Has made coffee on Frith Street every night for thirty years',['vc-intro']],
  ['hassan-chicken-shop','Hassan (Chicken Shop)','D','m',1,'','Runs the counter at Sam’s Chicken and remembers everyone’s order',['ld-chicken-interview']],
  ['irene-beigel-bake','Irene (Beigel Bake)','D','f',0,'','Cuts the salt beef at Beigel Bake and has seen every famous face at 3 AM',['vc-hang-out']],
  ['dev-boxpark','Dev (Boxpark)','D','m',1,'','Manages the Boxpark terrace on match nights',['vc-hang-out','sl-football']],
 ]},
 industry:{name:'Managers, agents and brands',rows:[
  ['priya-shah','Priya Shah','B','f',1,'','Talent manager with an office at King’s Cross. Signs the creators everyone else missed',['sl-contract','sl-brand','vc-intro']],
  ['olly-grant','Olly Grant','C','m',0,'','Brand partnerships for a sportswear company',['ld-billboard','ld-wonderland','sl-brand']],
 ]},
};
const HANGOUTS={
 streamers:['ld-highgate','ld-studio','ld-boxpark','ld-wembley','ld-kingscross','ld-excel'],
 footy:['ld-marshes','ld-stadium','ld-boxpark','ld-highgate','ld-chicken'],
 creators:['ld-chicken','ld-soho','ld-southbank','ld-piccadilly','ld-camden','ld-westfield'],
 locals:['ld-camden','ld-soho','ld-bricklane','ld-boxpark','ld-primrose','ld-hydepark','ld-chicken'],
 industry:['ld-kingscross','ld-soho','ld-wembley'],
 // KSI runs the creator fight cards and co-founded the big house; Miami's travelling stars turn up at the big nights.
 visitors:{'ld-wembley':['vc_ksi','vc_jake-paul'],'ld-stadium':['vc_ishowspeed','vc_chrismd','vc_ksi'],'ld-highgate':['vc_ksi'],'ld-excel':['vc_valkyrae']},
};

// Miami's everyday opportunities, where they happen in London, and London's own titles for them.
const HOSTS={
 'sl-collab':'ld-studio','sl-guest':'ld-highgate','sl-podcast':'ld-soho','sl-brand':'ld-kingscross','sl-contract':'ld-kingscross',
 'sl-meetup':'ld-westfield','sl-charity':'ld-stadium','sl-celeb-guest':'ld-highgate','sl-fight':'ld-wembley','sl-football':'ld-marshes',
 'sl-trip':'ld-airport','sl-showmatch':'ld-excel','sl-talkshow':'ld-soho','sl-merch':'ld-camden','sl-house-party':'ld-highgate',
 'sl-challenge':'ld-chicken','sl-early-access':'ld-excel','sl-adread':'ld-kingscross','sl-raid-train':'ld-studio','sl-creator-group':'ld-highgate',
 'sl-frontpage':'ld-kingscross','sl-platform-offer':'ld-kingscross','sl-speedrun':'ld-excel','sl-rp-server':'ld-studio','sl-documentary':'ld-soho',
 'sl-reality':'ld-soho','sl-book':'ld-soho','sl-car':'ld-westfield','vc-hang-out':'ld-boxpark','vc-date':'ld-primrose','vc-intro':'ld-soho',
 default:'ld-studio',
};
const RENAMES={
 'vc-hang-out':{blurb:'One of your people wants a night out.',names:['{who} wants a salt beef beigel on Brick Lane','{who} wants you at Boxpark for the game','{who} has two tickets for the match at London Stadium','{who} wants you round at the Highgate House','{who} wants you at their table at Winter Wonderland']},
 'vc-date':{blurb:'A date, if you want one.',names:['{who} wants to walk up Primrose Hill at sunset','{who} wants an espresso at Bar Italia','{who} wants to go skating at Winter Wonderland','{who} wants dinner at Coal Drops Yard','{who} wants a weekend in Paris, cameras off']},
 'vc-intro':{blurb:'An introduction worth making.',names:['{who} wants you to meet {who2} at Bar Italia','{who} wants you to meet {who2} at Boxpark','{who} wants you to meet {who2} at Coal Drops Yard','{who} wants you to meet {who2} at the Highgate House','{who} wants you to meet {who2} at ringside at Wembley']},
 'sl-meetup':{blurb:'Fans want a meetup.',names:['Meet twenty fans at Beigel Bake','A meet-and-greet at Camden Market','A pop-up stage at Westfield Stratford City','A sold-out fan event at ExCeL London','A meetup so big they close Piccadilly Circus']},
 'sl-football':{blurb:'There’s a match with your name on it.',names:['Five-a-side with chat on Hackney Marshes','A creators’ street match in Shoreditch','A creator team against ex-West Ham pros on the Marshes','Captain the creator side at the charity match','Walk out at London Stadium with the pros']},
 'sl-charity':{blurb:'A charity wants a fundraiser stream.',names:['A sponsored run up Primrose Hill for Battersea Dogs & Cats Home','A 12-hour fundraiser for Great Ormond Street from Hackney Wick','A charity marathon with Behzinga, Zerkaa and TBJZL','A record-breaking fundraiser at the Sidemen Charity Match','Host Comic Relief’s Red Nose Day telethon']},
 'sl-fight':{blurb:'A promoter wants you in the ring.',names:['Spar on stream at the Peacock Gym in Canning Town','An exhibition bout at York Hall in Bethnal Green','The undercard at OVO Arena Wembley','The co-main event against Deji at Wembley','Headline a Misfits Boxing night at Wembley']},
 'sl-house-party':{blurb:'There’s a party at the Highgate House.',names:['Drinks in the Highgate House kitchen','A Highgate House birthday party','The Highgate House summer party','The Highgate House Christmas party','The Sidemen Charity Match afterparty']},
 'sl-challenge':{blurb:'A dare, live on stream.',names:['Eat a whole family bucket at Sam’s Chicken','Swim the Serpentine in December','Run the length of Regent’s Canal','Spend 24 hours on the Tube','Do every ride at Winter Wonderland in one go']},
 'sl-showmatch':{blurb:'There’s a tournament spot open.',names:['A Street Fighter bracket at Loading Bar in Dalston','A bracket at EGX at ExCeL London','A creator FC tournament at ExCeL London','The main stage final at ExCeL London','The ePremier League final in front of a full hall']},
 'sl-trip':{blurb:'An IRL trip is on the table.',names:['A day trip to Brighton','A weekend in Amsterdam','Paris on the Eurostar for a stream','A European tour with Chunkz and Yung Filly','A private jet from City Airport to wherever chat picks']},
 'sl-merch':{blurb:'A merch deal is on the table.',names:['Stickers on Roxy’s stall in Camden','A hoodie drop printed on Brick Lane','A capsule with Trapstar','A Camden Market pop-up shop','Your own shop on Carnaby Street']},
 'sl-podcast':{blurb:'A podcast wants you on.',names:['Ruby Hale’s two-mic podcast in a Soho basement','JaackMaate’s Happy Hour','What’s Good with Miniminter','The Rest Is Football','The Diary of a CEO']},
 'sl-talkshow':{blurb:'A TV show wants you.',names:['A segment on BBC Breakfast','A panel spot on Channel 4’s 8 Out of 10 Cats','An interview on BBC One’s The One Show','A sofa spot on The Graham Norton Show','Your own show on Channel 4']},
 'sl-car':{blurb:'A car is in it for you.',names:['A loaned Vauxhall Corsa for a week of vlogs','A Polestar 2 for a London road trip','A Range Rover with your logo on it','A McLaren 750S for a drive through Mayfair','An Aston Martin DB12 delivered to Highgate']},
 'sl-collab':{names:['Duo stream with {caller|Sophie Reid} after a raid','Co-stream EA FC launch night with {caller|Danny Aarons}','Join {caller|Max Fosh}’s four-person challenge on the Tube','Headline a collab with {caller|Miniminter}','Co-stream a whole weekend with {caller|AngryGinge}']},
 'sl-guest':{names:['Guest on {caller|Sophie Reid}’s late-night stream in Hackney','Guest on {caller|Harry Pinero}’s Just Chatting show','Guest on a Highgate House stream with {caller|W2S}','Sit on the couch for {caller|AngryGinge}’s subathon','Be the surprise guest on {caller|Chunkz}’s birthday stream']},
 'sl-brand':{names:['Morley’s sponsors one stream','Secretlab sends a chair and a cheque','Lucozade Sport sponsors a month of streams','EE builds a campaign around you','Adidas makes you the face of a campaign']},
 'sl-celeb-guest':{names:['Jess Rowe from Capital FM’s breakfast show pulls up','Amelia Dimoldenberg wants a segment','Bukayo Saka wants to play FC with you','Idris Elba wants to promote his new film on your stream','Ed Sheeran wants your couch']},
 'sl-speedrun':{names:['A speedrun night at Loading Bar in Dalston','An online Mario Kart 8 speedrun race','A charity run at Awesome Games Done Quick','The headline slot at Summer Games Done Quick','Race the Super Mario 64 world record holder live']},
 'sl-raid-train':{names:['A raid train with Sophie Reid and her Hackney mates','Danny Aarons’s Saturday raid train','A raid train through every streamer at the Highgate House','AngryGinge’s raid train of top-50 streamers','The biggest raid train Twitch has seen, ending on AngryGinge']},
 'sl-creator-group':{names:['Sophie Reid’s group chat of Hackney streamers asks you in','Nella Rose’s crew wants a new member','The Highgate House wants you for a season','Beta Squad wants you in a video','The Sidemen want you in the group']},
 'sl-documentary':{names:['A London Film School student’s short about you','A short web documentary for VICE','A feature for Netflix','A docuseries for Prime Video','The HBO documentary everyone talks about this year']},
 'sl-reality':{names:['A Highgate House reality series on YouTube','An episode of MTV’s Ex on the Beach','A season of Netflix’s Too Hot to Handle','A lead role on ITV2’s Love Island','Your own reality series on Netflix']},
 'sl-adread':{names:['Lucozade wants a shout-out','Deliveroo wants a weekend of streams','RAID: Shadow Legends wants a month of streams','Surfshark wants you as its face','Surfshark wants you exclusive for the biggest ad deal in streaming']},
};

export default defineCity({
 id:ID,name:'London',region:'United Kingdom',
 places:{home:{name:'Your flat',blurb:'A rented flat in Hackney with a desk, a ring light and a view of the canal.'}},
 hide:['club','events','label','arena','studio','backlot','court','police','yacht','jet'],
 unique:UNIQUE,opportunities:OPPORTUNITIES,hosts:HOSTS,renames:RENAMES,people:PEOPLE,looks:LOOKS,hangouts:HANGOUTS,
 hours:{vicecity:9,sl_lagos:6.5,sl_tokyo:14,sl_losangeles:11,sl_saopaulo:11.5,sl_sydney:22},
 hotel:{name:'The Standard, London',icon:'🏨',rooms:[
  {name:'Cosy room',blurb:'A big bed and the red brick of St Pancras out of the window',rate:260},
  {name:'Terrace room',blurb:'Your own terrace over King’s Cross and a bath on it',rate:680},
  {name:'Corner suite',blurb:'Two rooms, a record player and the trains coming in below',rate:1500},
  {name:'Penthouse',blurb:'The top floor, a living room for the crew and the whole city lit up',rate:4200}]},
 rent:1.3,
 swaps:[[/\bthe diner\b/g,'Beigel Bake'],[/\bOcean Drive\b/g,'Camden High Street'],[/\bCalle Ocho\b/g,'Brick Lane'],[/\bthe Star Island House\b/g,'the Highgate House'],
  [/\bthe Fontainebleau\b/g,'The Standard'],[/\bLucky Strike\b/g,'Boxpark'],[/\bSouth Beach\b/g,'Hackney Marshes'],[/\bLIV\b/g,'Boxpark'],[/\bMiami\b/g,'London'],
  [/\bthe mall\b/g,'Westfield'],[/\bdollar\b/g,'pound'],[/\bdollars\b/g,'pounds']],
});
