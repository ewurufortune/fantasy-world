// Lagos: Streamer Life's West African city. Afrobeats on every speaker, skit makers on every corner, Detty December
// every year, and one of the fastest-growing creator scenes in the world. The map (scripts/city-map/sl_lagos.js) is
// the heart of the city: Lagos Island's markets and the Marina, Ikoyi and Banana Island across the creek, Victoria
// Island's towers and beach, Eko Atlantic on the reclaimed shore, Lekki Phase 1 over the Link Bridge, and Yaba on the
// mainland where the city's creators rent their first studios.
// Real places, real events and real creators (built from the game's own rig, never drawn to look like them; the
// romance opportunities only go to made-up people). Every action here is a stream (classic-stream.js).
import {defineCity,move,opp,op} from './kit.js';

const ID='sl_lagos';
const m=(place,key,stat,name,seen,kit,o)=>move(ID,place,key,stat,name,seen,kit,o);
const o=(id,place,stat,spec)=>opp(ID,id,place,stat,spec);

// ---------- the places ----------
const UNIQUE=[
 {id:'lg-yaba',name:'Yaba Creator Loft',icon:'🎥',color:'#2f9e6b',at:[318,212],like:'label',room:'sl-lagos-loft',
  blurb:'Your rented studio over a phone shop on Herbert Macaulay Way in Yaba, the mainland’s tech district. Two ring lights, a backup generator and a fan that never stops.',
  moves:[m('lg-yaba','studio-stream','fame','Run a full studio stream with a guest chair and the generator humming','run a studio stream in Yaba','present',{minutes:150,restHours:24,cost:[40,150,600,2000,6000],opportunities:[op('sl-guest',.12),op('sl-collab',.12),op('lg-skit-collab',.1),op('sl-brand',.08)]}),
   m('lg-yaba','light-off','starQuality','Keep the stream going through a power cut','stream through a power cut','extra',{minutes:90,restHours:24,opportunities:[op('sl-challenge',.12),op('lg-telco-deal',.08)]}),
   m('lg-yaba','subathon','fame','Start a Lagos subathon: every new sub adds time to the clock','start a subathon in Yaba','hype',{minutes:480,restHours:168,followers:100000,hype:2.2,opportunities:[op('sl-celeb-guest',.25),op('lg-telco-deal',.18),op('sl-frontpage',.12),op('sl-contract',.1)]}),
   m('lg-yaba','collab-room','celebrity','Bring {with} to the loft for a collab','collab with {with} in Yaba','party',{needs:'friend',minutes:120,restHours:12,opportunities:[op('sl-collab',.18),op('lg-skit-collab',.12)]})]},
 {id:'lg-balogun',name:'Balogun Market',icon:'🧵',color:'#e2892f',at:[452,512],like:'club',room:'sl-lagos-balogun',
  blurb:'Miles of stalls on Lagos Island: ankara and lace by the bolt, shoes stacked to the ceiling, and traders who can sell you anything if you stand still long enough.',
  moves:[m('lg-balogun','haggle','starQuality','Haggle for fabric in Yoruba with chat coaching you','haggle in Balogun with chat coaching','deal',{minutes:90,restHours:12,cost:[20,60,200,600,1500],opportunities:[op('lg-fashion-week',.1),op('sl-merch',.1)]}),
   m('lg-balogun','tailor','celebrity','Get a full agbada made and wear it out of the market','get an agbada made live','pose',{minutes:120,restHours:48,cost:[60,200,600,1800,5000],opportunities:[op('lg-owambe',.15),op('lg-fashion-week',.1)]}),
   m('lg-balogun','walk','fame','Walk the whole market live and talk to every trader','walk Balogun live','extra',{minutes:60,restHours:10,opportunities:[op('sl-meetup',.1),op('lg-skit-collab',.08),op('vc-date',.04)]})]},
 {id:'lg-freedom',name:'Freedom Park',icon:'🎭',color:'#b0532f',at:[604,628],like:'events',room:'sl-lagos-freedom',
  blurb:'The old colonial prison on Broad Street, turned into a park of courtyards, a stage and food stalls. Poetry nights, live bands and Lagos at its most relaxed.',
  moves:[m('lg-freedom','open-mic','starQuality','Read your own poem at the Freedom Park open mic, live','read at the open mic','sitdown',{minutes:90,restHours:24,opportunities:[op('lg-afrobeats-video',.08),op('sl-podcast',.1)]}),
   m('lg-freedom','history','celebrity','Stream a walk through the prison’s history with the park guide','walk Freedom Park’s history live','interview',{minutes:60,restHours:24,opportunities:[op('sl-documentary',.08),op('sl-charity',.1)]}),
   m('lg-freedom','band-night','fame','Stream the Sunday band night from the front of the crowd','stream the Sunday band night','dance',{minutes:120,restHours:24,opportunities:[op('lg-afrobeats-video',.12),op('vc-hang-out',.08)]})]},
 {id:'lg-onikan',name:'Mobolaji Johnson Arena',icon:'🏟️',color:'#1f8a4c',at:[772,630],like:'events',room:'sl-lagos-onikan',
  blurb:'The rebuilt Onikan stadium on the Island: a small, loud bowl for league football, boxing nights and creator matches.',
  moves:[m('lg-onikan','stands','celebrity','Stream from the stands at a Lagos league match','stream from the stands','hype',{minutes:120,restHours:24,cost:[10,40,150,500,1500],opportunities:[op('lg-five-a-side',.12),op('sl-football',.08)]}),
   m('lg-onikan','train','starQuality','Train with a Lagos boxer at the arena gym','train with a Lagos boxer','extra',{minutes:90,restHours:12,followers:25000,opportunities:[op('sl-fight',.18)]})]},
 {id:'lg-cms',name:'CMS Bus Stop',icon:'🚌',color:'#f2c230',at:[520,676],like:'club',room:'sl-lagos-cms',
  blurb:'The busiest bus stop on the Marina: yellow danfos three deep, conductors shouting the route, and the whole Island going home at once.',
  moves:[m('lg-cms','danfo','fame','Ride a danfo across the city with chat picking every stop','ride a danfo with chat','extra',{minutes:90,restHours:10,opportunities:[op('lg-skit-collab',.12),op('sl-challenge',.08)]}),
   m('lg-cms','conductor','celebrity','Work an hour as a danfo conductor, shouting the route','work as a danfo conductor','hype',{minutes:60,restHours:24,followers:5000,opportunities:[op('lg-skit-collab',.15),op('sl-meetup',.08)]})]},
 {id:'lg-banana',name:'The Banana Island House',icon:'🏡',color:'#7a5cff',at:[1262,318],like:'events',room:'sl-lagos-house',
  blurb:'A white villa on Banana Island where five of the city’s biggest skit makers and streamers live and film. Somebody is always shooting something by the pool.',
  moves:[m('lg-banana','house-tour','celebrity','Get a tour of the Banana Island House and meet everyone','tour the Banana Island House','pose',{minutes:60,restHours:24,followers:5000,opportunities:[op('sl-house-party',.15),op('lg-skit-collab',.12),op('sl-creator-group',.06)]}),
   m('lg-banana','skit-day','starQuality','Shoot a day of skits with the whole house','shoot skits with the house','party',{minutes:180,restHours:48,followers:25000,opportunities:[op('lg-skit-collab',.2),op('lg-nollywood',.08)]}),
   m('lg-banana','move-in','fame','Move into the Banana Island House, live','move into the Banana Island House','entrance',{minutes:120,restHours:504,followers:250000,cost:[1500,6000,20000,50000,120000],opportunities:[op('sl-collab',.25),op('lg-telco-deal',.15)]})]},
 {id:'lg-link',name:'Lekki-Ikoyi Link Bridge',icon:'🌉',color:'#3a8fd8',at:[1470,600],like:'club',room:'sl-lagos-bridge',
  blurb:'The cable-stayed bridge over the lagoon from Ikoyi to Lekki. Runners at six in the morning, photo shoots at sunset and the best view of the city at night.',
  moves:[m('lg-link','run','starQuality','Run the Link Bridge at sunrise with chat timing you','run the Link Bridge at sunrise','extra',{minutes:60,restHours:12,opportunities:[op('sl-challenge',.15)]}),
   m('lg-link','sunset-shoot','celebrity','Shoot thumbnails on the bridge at golden hour','shoot thumbnails on the bridge','pose',{minutes:60,restHours:12,opportunities:[op('sl-brand',.1),op('lg-afrobeats-video',.06)]}),
   m('lg-link','night-walk','celebrity','Walk the bridge at night with {with}, camera off for once','walk the bridge with {with}','rest',{needs:'partner',minutes:60,restHours:24,opportunities:[op('vc-date',.12)]})]},
 {id:'lg-civic',name:'Civic Towers',icon:'🏢',color:'#4fa3c7',at:[900,790],like:'events',room:'sl-lagos-civic',
  blurb:'The glass tower on Ozumba Mbadiwe Avenue, on the lagoon at Victoria Island. Agencies, telecom offices and brand managers, twelve floors of meetings.',
  moves:[m('lg-civic','agency','fame','Vlog your first meeting with a Lagos talent agency','vlog an agency meeting','interview',{minutes:60,restHours:24,followers:5000,opportunities:[op('sl-brand',.18),op('lg-telco-deal',.08),op('sl-contract',.06)]}),
   m('lg-civic','pitch','starQuality','Pitch your own show to a streaming platform’s Africa team','pitch your own show','deal',{minutes:90,restHours:72,followers:50000,opportunities:[op('sl-contract',.15),op('sl-platform-offer',.1),op('lg-nollywood',.08),op('sl-documentary',.08)]})]},
 {id:'lg-quilox',name:'Quilox',icon:'🪩',color:'#c23a8a',at:[1012,850],like:'club',room:'sl-lagos-quilox',
  blurb:'The club on Ozumba Mbadiwe where Lagos goes out: gold everywhere, Afrobeats until five, and a table in the corner that costs more than a car.',
  moves:[m('lg-quilox','table','celebrity','Stream from a table at Quilox while the DJ runs Afrobeats','stream from a table at Quilox','party',{minutes:120,restHours:24,cost:[100,400,1500,5000,15000],opportunities:[op('vc-hang-out',.1),op('sl-celeb-guest',.08),op('lg-afrobeats-video',.08)]}),
   m('lg-quilox','dance','starQuality','Learn the newest Afrobeats dance on the floor and post it','learn the new dance at Quilox','dance',{minutes:90,restHours:12,opportunities:[op('lg-afrobeats-video',.15),op('lg-skit-collab',.06)]}),
   m('lg-quilox','crew-night','celebrity','Take your whole crew to Quilox on camera','take the crew to Quilox','party',{needs:'entourage',minutes:120,restHours:24,cost:[200,800,3000,10000,30000],opportunities:[op('sl-house-party',.12),op('vc-intro',.08)]})]},
 {id:'lg-eko',name:'Eko Convention Centre',icon:'🎤',color:'#d8a72f',at:[1196,912],like:'events',room:'sl-lagos-eko',
  blurb:'The big hall at the Eko Hotel on Victoria Island. Concerts, award shows, creator conventions, and in December the biggest shows of the year.',
  moves:[m('lg-eko','convention','fame','Stream a creator convention from the show floor','stream the creator convention','pose',{minutes:120,restHours:48,cost:[20,60,200,600,1500],opportunities:[op('sl-meetup',.12),op('sl-collab',.1),op('lg-detty-december',.08)]}),
   m('lg-eko','backstage','celebrity','Get backstage at an Eko concert and stream it','get backstage at an Eko concert','hype',{minutes:120,restHours:48,followers:50000,opportunities:[op('lg-detty-december',.15),op('sl-celeb-guest',.1),op('lg-afrobeats-video',.08)]})]},
 {id:'lg-landmark',name:'Landmark Beach',icon:'🏖️',color:'#f2b84b',at:[1362,1000],like:'club',room:'sl-lagos-beach',
  blurb:'The beach at Oniru on the Atlantic: cabanas, a sand pitch, horse rides along the waterline and a sound system that never stops.',
  moves:[m('lg-landmark','football','starQuality','Play beach football with strangers, live','play beach football at Landmark','hype',{minutes:60,restHours:10,opportunities:[op('lg-five-a-side',.15),op('sl-football',.1)]}),
   m('lg-landmark','cabana','celebrity','Rent a cabana and let chat pick who you invite over','host a cabana with chat','party',{minutes:90,restHours:24,cost:[40,150,500,1500,4000],opportunities:[op('sl-house-party',.1),op('vc-hang-out',.08),op('lg-detty-december',.06)]}),
   m('lg-landmark','sunset','starQuality','Watch the sun go down over the Atlantic with {with}','watch the sunset with {with}','rest',{needs:'partner',minutes:60,restHours:24,opportunities:[op('vc-date',.12)]})]},
 {id:'lg-atlantic',name:'Eko Atlantic',icon:'🌆',color:'#2fb6c4',at:[580,950],like:'events',room:'sl-lagos-atlantic',
  blurb:'The new city built on land taken back from the Atlantic: wide empty boulevards, glass towers going up, and the sea wall where supercars come out on Sundays.',
  moves:[m('lg-atlantic','sea-wall','fame','Stream the Sunday car meet on the Eko Atlantic sea wall','stream the Sunday car meet','pose',{minutes:90,restHours:24,opportunities:[op('sl-car',.15),op('lg-afrobeats-video',.06)]}),
   m('lg-atlantic','supercar','celebrity','Rent a supercar for an hour and drive the empty boulevards','drive a supercar at Eko Atlantic','entrance',{minutes:60,restHours:48,followers:25000,cost:[300,1000,3000,9000,25000],opportunities:[op('sl-car',.18),op('sl-brand',.08)]})]},
 {id:'lg-admiralty',name:'Admiralty Way',icon:'🍢',color:'#d9534f',at:[1660,770],like:'club',room:'sl-lagos-admiralty',
  blurb:'Lekki Phase 1’s main street: suya grills on the roadside, small-chops stalls, phone shops and a queue outside every new restaurant.',
  moves:[m('lg-admiralty','suya','fame','Rank every suya spot on Admiralty Way, live','rank the suya spots','sitdown',{minutes:60,restHours:10,cost:[5,20,60,200,500],opportunities:[op('sl-brand',.1),op('sl-challenge',.1)]}),
   m('lg-admiralty','pepper','starQuality','Eat the hottest pepper soup in Lekki with chat watching','eat the hottest pepper soup','hype',{minutes:30,restHours:24,opportunities:[op('sl-challenge',.18)]}),
   m('lg-admiralty','street-interview','celebrity','Ask strangers on Admiralty Way the questions chat sends in','do street interviews on Admiralty Way','interview',{minutes:60,restHours:10,opportunities:[op('lg-skit-collab',.12),op('sl-podcast',.08),op('vc-date',.04)]})]},
 {id:'lg-nike',name:'Nike Art Gallery',icon:'🖼️',color:'#8a4fb8',at:[1812,664],like:'events',room:'sl-lagos-nike',
  blurb:'Five floors of Nigerian art in Lekki, from adire cloth to huge canvases, run by the painter Nike Okundaye herself.',
  moves:[m('lg-nike','tour','celebrity','Stream a tour of all five floors with chat picking a favourite','tour the Nike Art Gallery live','interview',{minutes:90,restHours:24,opportunities:[op('lg-fashion-week',.08),op('sl-documentary',.06)]}),
   m('lg-nike','adire','starQuality','Learn to dye adire cloth in the gallery workshop','learn to dye adire','extra',{minutes:120,restHours:48,cost:[20,50,150,400,1000],opportunities:[op('sl-merch',.15),op('lg-fashion-week',.1)]})]},
 {id:'lg-lcc',name:'Lekki Conservation Centre',icon:'🌳',color:'#3f8f3f',at:[1916,900],like:'events',room:'sl-lagos-canopy',
  blurb:'Wetland forest in the middle of Lekki, with monkeys in the trees and the longest canopy walkway in Africa swinging forty metres above the ground.',
  moves:[m('lg-lcc','canopy','starQuality','Cross the whole canopy walkway live without looking down','cross the canopy walkway live','extra',{minutes:90,restHours:24,cost:[10,30,80,200,500],opportunities:[op('sl-challenge',.15),op('sl-trip',.06)]}),
   m('lg-lcc','quiet','fame','Stream a quiet morning in the forest, just the birds and chat','stream a quiet morning in the forest','rest',{minutes:60,restHours:24,opportunities:[op('sl-podcast',.08),op('sl-charity',.08)]})]},
];

// ---------- Lagos's own opportunities ----------
const OPPS=[
 o('lg-skit-collab','lg-banana','celebrity',{blurb:'A skit maker wants you in a skit.',caller:'a skit maker',kit:'party',minutes:120,
  names:['A walk-on part in Tobi Adeyemi’s skit','A speaking role in a Broda Shaggi skit','Co-star in a skit series with Taaooma','Play the lead in a Mr Macaroni skit that tops every feed in Nigeria','Star in a skit with Sabinus'],
  cash:[0,150,1200,6000,25000],leadsTo:[op('lg-nollywood',.12),op('sl-collab',.1)],contactLine:'I have a script with your name on it. Come and shoot.',
  did:()=>'Three takes, one ad-lib, and your line is the one everyone is quoting by evening.'}),
 o('lg-afrobeats-video','lg-atlantic','fame',{blurb:'An Afrobeats artist wants you in a music video.',caller:'a music video director',kit:'dance',minutes:150,
  names:['Dance in the background of Ayo Dele’s new video','A cameo in a Temi Blue video on Eko Atlantic','A speaking part at the start of a Rema video','Co-star in a Tems video','The love interest in a Wizkid video'],
  cash:[0,200,1500,8000,30000],leadsTo:[op('lg-detty-december',.12),op('sl-brand',.08)],contactLine:'We’re shooting at Eko Atlantic. The song is going to be huge.',
  did:()=>'The director shouts cut, the artist laughs, and they ask you to stay for the last scene too.'}),
 o('lg-detty-december','lg-eko','fame',{blurb:'It’s Detty December, and a show wants you on its stage.',caller:'a concert promoter',kit:'hype',minutes:180,
  names:['Hype the crowd before DJ Kemi’s Landmark Beach set','Host Bayo Lawal’s December show at Quilox','Host the warm-up at a sold-out show at the Eko Convention Centre','Walk out on stage at Flytime Fest','Close Detty December on stage in front of the whole city'],
  cash:[100,600,4000,20000,80000],leadsTo:[op('lg-afrobeats-video',.12),op('sl-celeb-guest',.08)],contactLine:'Everyone is home for December. Let’s give them a show.',
  did:()=>'It’s three in the morning, the whole hall is singing, and nobody wants to go home.'}),
 o('lg-nollywood','lg-civic','starQuality',{blurb:'A Nollywood director wants you in a film.',caller:'a Nollywood producer',kit:'interview',minutes:180,
  names:['One line in Ngozi Eze’s new Nollywood film','A supporting role in a Funke Akindele comedy','A main role in a Filmhouse cinema release','The lead in a Nollywood film on Netflix','Star in the biggest Nollywood release of the year'],
  cash:[100,800,6000,30000,120000],leadsTo:[op('lg-skit-collab',.1),op('sl-talkshow',.08)],contactLine:'Your audience would come to the cinema for you. Let’s prove it.',
  did:()=>'They shot your scene in one take. The crew clapped when the director called it.'}),
 o('lg-telco-deal','lg-civic','fame',{blurb:'A telecom network wants you in its campaign.',caller:'a telecom brand manager',kit:'present',minutes:90,
  names:['An Airtel data bundle sponsors one stream','A month of sponsored streams for Glo','Your face on MTN billboards across Lagos','An MTN campaign with a data plan named after you','The face of Airtel across Africa'],
  cash:[150,1000,7000,35000,150000],leadsTo:[op('sl-contract',.08),op('sl-merch',.1)],contactLine:'Everyone in Nigeria streams you on their phone. Let’s put our name on it.',
  did:()=>'You read the ad, chat flooded the stream with the network’s colours, and the money landed the next morning.'}),
 o('lg-owambe','lg-balogun','celebrity',{blurb:'You’re invited to an owambe.',caller:'the party planner',kit:'party',minutes:150,
  names:['Mama Sikira’s niece’s birthday owambe','An Island wedding owambe at Harbour Point','A society wedding at the Eko Hotel with a live highlife band','An owambe where the guests spray you with naira notes','The wedding of the year, with the whole city watching'],
  cash:[0,100,800,4000,15000],leadsTo:[op('lg-afrobeats-video',.08),op('vc-hang-out',.1)],contactLine:'Wear the agbada. Everyone will be there.',
  did:()=>'Matching aso-ebi, jollof by the plate, and a dance floor that never empties. Chat lived through every minute of it.'}),
 o('lg-fashion-week','lg-nike','celebrity',{blurb:'Lagos Fashion Week wants you there.',caller:'a fashion week producer',kit:'pose',minutes:120,
  names:['A seat at Zainab Bello’s Lagos Fashion Week show','The front row at Lagos Fashion Week','Walk in a Lagos Fashion Week show','Close Lisa Folawiyo’s show in the final look','Become the face of Orange Culture’s new collection'],
  cash:[0,300,2500,12000,50000],leadsTo:[op('sl-merch',.1),op('lg-owambe',.08)],contactLine:'Our designer made something for you. Come and wear it.',
  did:()=>'The lights hit the runway and the photographers turn as one. Your outfit is trending before the show ends.'}),
 o('lg-five-a-side','lg-onikan','starQuality',{blurb:'A creator five-a-side tournament wants your team.',caller:'the tournament organiser',kit:'hype',minutes:150,
  names:['Play in a street five-a-side game in Surulere','Captain a team in Emeka Nwosu’s creator five-a-side league','Play the final of a creator tournament at Onikan','A charity match at Onikan with retired Super Eagles','Captain the creator match the whole country streams'],
  cash:[0,200,1500,7000,25000],leadsTo:[op('sl-football',.15),op('sl-charity',.08)],contactLine:'We need one more captain, and chat says it should be you.',
  did:()=>'You scored one, missed an open goal, and the clip of the miss has more views than the goal.'}),
];

// ---------- Miami's everyday streamer opportunities, as they happen in Lagos ----------
const HOSTS={default:'lg-yaba',
 'vc-hang-out':'lg-quilox','vc-date':'lg-landmark','vc-intro':'lg-quilox',
 'sl-collab':'lg-yaba','sl-raid-train':'lg-yaba','sl-rp-server':'lg-yaba','sl-showmatch':'lg-yaba','sl-speedrun':'lg-yaba',
 'sl-guest':'lg-banana','sl-celeb-guest':'lg-banana','sl-house-party':'lg-banana','sl-creator-group':'lg-banana',
 'sl-podcast':'lg-civic','sl-brand':'lg-civic','sl-contract':'lg-civic','sl-early-access':'lg-civic','sl-adread':'lg-civic','sl-frontpage':'lg-civic','sl-platform-offer':'lg-civic','sl-book':'lg-civic',
 'sl-meetup':'lg-eko','sl-charity':'lg-freedom','sl-talkshow':'lg-eko','sl-documentary':'lg-freedom','sl-reality':'lg-eko',
 'sl-fight':'lg-onikan','sl-football':'lg-landmark','sl-trip':'lg-lcc','sl-merch':'lg-balogun','sl-car':'lg-atlantic','sl-challenge':'lg-admiralty'};
const RENAMES={
 'vc-hang-out':{names:['{who} wants suya on Admiralty Way tonight','{who} wants you at Freedom Park for the band','{who} has two tickets to the match at Onikan','{who} wants you at their table at Quilox','{who} wants you on a boat out on the lagoon this weekend']},
 'vc-date':{names:['{who} wants small chops on Admiralty Way','{who} wants dinner at RSVP on Victoria Island','{who} wants to go dancing at Quilox','{who} wants a sunset dinner by the beach at Landmark','{who} wants a weekend at La Campagne Tropicana, cameras off']},
 'vc-intro':{names:['{who} wants you to meet {who2} at Hard Rock Cafe Lagos','{who} wants you to meet {who2} at Quilox','{who} wants you to meet {who2} over dinner at Nok by Alara','{who} wants you to meet {who2} at the Banana Island House','{who} wants you to meet {who2} on a boat on the lagoon']},
 'sl-meetup':{names:['Meet twenty fans at Mallam Garba’s suya spot on Admiralty Way','A meet and greet at The Palms in Lekki','A pop-up at Freedom Park','A sold-out fan day at the Eko Convention Centre','A meetup so big Ozumba Mbadiwe closes for the afternoon']},
 'sl-fight':{names:['A sparring stream with Kola Bankole at a Surulere boxing gym','An undercard bout on GOtv Boxing Night','The co-main event against Kunle Moves at Onikan','The main event at Mobolaji Johnson Arena','A pay-per-view against Kola Bankole']},
 'sl-showmatch':{names:['A Friday bracket at Tolu Plays’s Yaba gaming lounge','An EA FC creator showmatch online with Tolu Plays','A creator tournament with a ₦5 million prize pool at Lagos Comic Con','Captain a team at the Lagos Comic Con showmatch','The creator showmatch before the FC Pro World Championship final']},
 'sl-car':{names:['Wrap your old Toyota Corolla in your logo','Coscharis Motors lends you a BMW M4 for a week','Build a custom car at Ladipo Market','Mercedes-Benz gives you a G-Wagon for content','A one-of-one Bugatti built around your channel']},
 'sl-house-party':{blurb:'There’s a party at the Banana Island House.',names:['A small party in Ada Vlogs’s Lekki apartment','A pool party at the Banana Island House','A rooftop party at the Eko Hotel with half the city’s creators','The Banana Island House anniversary party','The Detty December party everyone streams from at once']},
 'sl-challenge':{names:['Eat the hottest pepper soup in Lekki','Race a sprinter down Admiralty Way','Cross the canopy walkway backwards','Spend 24 hours in a glass box on Eko Atlantic','Run the Link Bridge ten times with the city watching']},
 'sl-speedrun':{names:['A speedrun night at Tolu Plays’s Yaba gaming lounge','An online Mario Kart 8 speedrun race','A charity run at Awesome Games Done Quick','The headline slot at Summer Games Done Quick','Race the Super Mario 64 world record holder live']},
 'sl-collab':{names:['Duo stream with {caller|Kunle Moves} after a raid','Co-stream EA FC launch night with {caller|Tolu Plays}','Join {caller|Jarvis}’s four-person challenge stream','Headline a collab with {caller|Taaooma}','Co-stream a whole weekend with {caller|Peller}']},
 'sl-guest':{names:['Guest on {caller|Kunle Moves}’s late-night walk across the Island','Guest on {caller|Ada Vlogs}’s Lekki Q&A stream','Guest on a Banana Island House stream with {caller|Enioluwa}','Sit on the couch for {caller|Hilda Baci}’s cook-a-thon','Be the surprise guest on {caller|Peller}’s birthday stream']},
 'sl-podcast':{names:['Tobi Adeyemi’s two-mic podcast in his Surulere room','I Said What I Said','#WithChude','Afrobeats Intelligence on Spotify','The Joe Rogan Experience in Austin']},
 'sl-brand':{names:['Mr Bigg’s sponsors one stream','Secretlab sends a chair and a cheque','Bigi Cola sponsors a month of streams','Indomie builds a campaign around you','Pepsi makes you the face of its Africa campaign']},
 'sl-celeb-guest':{names:['DJ Kemi pulls up with her Quilox crew','Kiekie wants a segment','Victor Osimhen wants to play FC with you','Funke Akindele wants to promote her new film on your stream','Burna Boy wants your couch']},
 'sl-football':{names:['Five-a-side with chat on Elegushi Beach','A streamer street match in Surulere','A creator team against ex-Super Eagles at Onikan','Captain the creator side at the charity match at Teslim Balogun Stadium','Walk out at Godswill Akpabio Stadium with the Super Eagles']},
 'sl-trip':{names:['A road trip to Abeokuta to climb Olumo Rock','A weekend IRL in Accra','A week of IRL streams in London','An IRL tour from Nairobi to Johannesburg','A world tour on a chartered jet from Murtala Muhammed with a camera crew']},
 'sl-talkshow':{names:['A segment on Channels TV’s Sunrise Daily','A guest spot on The Morning Show on Arise TV','A seat on Channels TV’s Rubbin’ Minds','A prime-time interview on Arise News','Host Big Brother Naija’s live eviction show for one night']},
 'sl-merch':{names:['Sell fifty catchphrase shirts with Mama Sikira at Balogun Market','A hoodie drop with Zainab Bello’s Lekki studio','A merch line at The Palms that sells out in an hour','A collection with Lagos Space Programme','Your own clothing brand in Alara on Victoria Island']},
 'sl-charity':{names:['A charity stream for the Lagos Food Bank','A 12-hour fundraiser for Slum2School','A charity marathon with Peller, Jarvis and Tolu Plays','A record-breaking fundraiser with Hilda Baci','Host a global telethon for UNICEF']},
 'sl-raid-train':{names:['A raid train with Kunle Moves and Tobi Adeyemi','Tolu Plays’s FC raid train','A raid train of Island IRL streamers ending on Ada Vlogs','Jarvis’s raid train of top-50 streamers','The biggest raid train Africa has seen, ending on Peller']},
 'sl-creator-group':{names:['Tobi Adeyemi’s group chat of Surulere skit makers asks you in','Broda Shaggi’s skit crew wants a new member','Mr Macaroni’s cast wants you for a season','Sabinus’s crew wants you in','Peller’s crew wants you in the group']},
 'sl-documentary':{names:['A Del-York Creative Academy student’s short about you','A short web documentary for VICE','A feature for Netflix','A docuseries for Prime Video','The HBO documentary everyone talks about this year']},
 'sl-reality':{names:['A Banana Island House reality series on YouTube','An episode of MTV’s Ex on the Beach','A season of Netflix’s Too Hot to Handle','A lead role on Big Brother Naija','Your own reality series on Netflix']},
 'sl-adread':{names:['Indomie wants a shout-out','Tecno wants a weekend of streams','RAID: Shadow Legends wants a month of streams','MTN wants you as its face','Infinix wants you exclusive for the biggest ad deal in streaming']},
};

// ---------- the people ----------
// Row: [key, name, grade, sex, skin, platform, who they are, offers]. Real creators are built from the rig.
const PEOPLE={
 skits:{name:'Skit makers and comedians',rows:[
  ['mr-macaroni','Mr Macaroni','A','m',1,'','Plays the strict old man in a buba in every skit. The whole country quotes him',['lg-skit-collab','lg-nollywood']],
  ['taaooma','Taaooma','A','f',1,'youtube','Plays her own mother and herself in the same skit. Nobody does family arguments better',['lg-skit-collab','sl-collab']],
  ['sabinus','Sabinus','A','m',1,'','His skits always end with him losing. Everybody has a favourite',['lg-skit-collab','sl-guest']],
  ['broda-shaggi','Broda Shaggi','B','m',1,'','Loud, proud and always in a tight shirt. Starts trouble in every scene',['lg-skit-collab','lg-nollywood']],
  ['kiekie','Kiekie','B','f',1,'','Comedian and host. Wears the boldest outfits on every red carpet in Lagos',['lg-fashion-week','sl-talkshow']],
  ['tobi-adeyemi','Tobi Adeyemi','D','m',1,'','Shoots skits on a cracked phone in Surulere. Two thousand followers and growing',['lg-skit-collab','vc-hang-out']],
 ]},
 streamers:{name:'Streamers and creators',rows:[
  ['peller','Peller','A','m',1,'twitch','The biggest live streamer in Nigeria. Dances, shouts and keeps a hundred thousand people watching at once',['sl-collab','sl-guest','sl-house-party']],
  ['hilda-baci','Hilda Baci','A','f',1,'','Cooked for four days straight for a world record. Lagos stopped to watch',['sl-challenge','sl-charity','sl-brand']],
  ['enioluwa','Enioluwa','B','m',1,'','Beauty and lifestyle creator with the softest voice and the biggest brand deals',['lg-fashion-week','sl-brand']],
  ['jarvis','Jarvis','B','f',1,'twitch','Streams with Peller and runs her own chat like a radio show',['sl-collab','sl-guest']],
  ['tolu-gamer','Tolu Plays','C','m',1,'twitch','Plays every new football game on release night from a Yaba lounge',['sl-showmatch','sl-collab']],
  ['ada-vlogs','Ada Vlogs','C','f',1,'youtube','Day-in-the-life vlogs from a Lekki apartment. Every video starts in traffic',['sl-collab','vc-intro']],
  ['kunle-irl','Kunle Moves','D','m',1,'twitch','Walks the Island with a phone on a stick. Twenty viewers on a good night',['sl-collab','sl-meetup']],
 ]},
 music:{name:'Afrobeats and the industry',rows:[
  ['ayo-dele','Ayo Dele','B','m',1,'','A rising Afrobeats singer with one hit and a video every month',['lg-afrobeats-video','lg-detty-december']],
  ['temi-blue','Temi Blue','B','f',1,'','A music video director who shoots on Eko Atlantic every week',['lg-afrobeats-video','sl-brand']],
  ['dj-kemi','DJ Kemi','C','f',1,'','Resident DJ at Quilox. Breaks every new Afrobeats song first',['lg-detty-december','vc-hang-out']],
  ['bayo-promoter','Bayo Lawal','B','m',1,'','Promoter behind half of Detty December. His phone never stops ringing',['lg-detty-december','sl-meetup']],
 ]},
 industry:{name:'Agencies and brands',rows:[
  ['funke-agency','Funke Adebayo','A','f',1,'','Runs the agency that manages the city’s biggest skit makers',['sl-contract','lg-telco-deal','vc-intro']],
  ['chidi-brands','Chidi Okafor','B','m',1,'','Brand partnerships at a telecom network. Pays well and pays on time',['lg-telco-deal','sl-brand']],
  ['ngozi-films','Ngozi Eze','B','f',1,'','Nollywood producer. Casts creators because their fans buy tickets',['lg-nollywood','sl-documentary']],
  ['seun-booker','Seun Alade','C','m',1,'','Books guests for every podcast in Lagos',['sl-podcast','sl-talkshow']],
 ]},
 athletes:{name:'Athletes and fighters',rows:[
  ['kola-boxer','Kola Bankole','B','m',1,'','Lagos heavyweight. Trains at Onikan and fights creators for charity',['sl-fight','lg-five-a-side']],
  ['emeka-baller','Emeka Nwosu','C','m',1,'','Plays in the Lagos league and organises the creator five-a-side',['lg-five-a-side','sl-football']],
 ]},
 locals:{name:'Locals',rows:[
  ['mama-sikira','Mama Sikira','C','f',1,'','Sells lace in Balogun. Has opinions about your outfit',['lg-owambe','sl-merch']],
  ['mallam-suya','Mallam Garba','C','m',1,'','Grills the best suya on Admiralty Way and refuses to say what’s in the spice',['sl-challenge','vc-hang-out']],
  ['conductor-tunde','Tunde the Conductor','D','m',1,'','Hangs off a danfo at CMS shouting the route. Knows every street on the Island',['lg-skit-collab','vc-hang-out']],
  ['yemi-guide','Yemi Ojo','D','f',1,'','Guide at Freedom Park. Tells the prison’s history better than any museum',['sl-documentary','sl-charity']],
  ['zainab-date','Zainab Bello','C','f',1,'','Designer with a studio in Lekki. Not impressed by followers',['vc-date','lg-fashion-week']],
  ['dayo-date','Dayo Martins','C','m',1,'','Architect working on Eko Atlantic. Runs the Link Bridge every morning',['vc-date','vc-hang-out']],
 ]},
};
const HANGOUTS={
 skits:['lg-banana','lg-cms','lg-admiralty','lg-quilox','lg-civic'],
 streamers:['lg-yaba','lg-banana','lg-eko','lg-quilox','lg-landmark','lg-admiralty'],
 music:['lg-quilox','lg-eko','lg-atlantic','lg-freedom'],
 industry:['lg-civic','lg-eko','lg-quilox'],
 athletes:['lg-onikan','lg-landmark','lg-link'],
 locals:['lg-balogun','lg-admiralty','lg-cms','lg-freedom','lg-nike','lg-link','lg-lcc'],
 // Miami's biggest names fly in for the big rooms
 visitors:{'lg-eko':['vc_ishowspeed','vc_kai-cenat'],'lg-quilox':['vc_duke-dennis'],'lg-onikan':['vc_ksi']},
};

const room=(name,blurb,rate)=>({name,blurb,rate});
export default defineCity({id:ID,name:'Lagos',region:'Nigeria',
 places:{home:{name:'Your Lekki flat',blurb:'A two-bed flat in Lekki Phase 1 with a balcony, a generator out back and your setup in the spare room.'}},
 unique:UNIQUE,opportunities:OPPS,hosts:HOSTS,renames:RENAMES,people:PEOPLE,hangouts:HANGOUTS,
 hours:{vicecity:12,sl_london:6.5,sl_losangeles:17,sl_saopaulo:9,sl_tokyo:18,sl_sydney:21},
 hotel:{name:'Eko Hotel & Suites',icon:'🏨',rooms:[room('Classic room','A king bed and the Atlantic over the hotel gardens',150),room('Club room','Lounge access and the lagoon at sunset',420),room('Kuramo suite','Two rooms over Victoria Island and a butler on call',1100),room('Presidential suite','The top floor, a private terrace and the whole city at night',3800)]},
 rent:.45,
 // Natural black hair. The outfit generator rolls again for anyone whose roll doesn't fit:
 hair:[1],looks:{'ngozi-films':200},
 // Everyday Lagos clothes that render cleanly on the rig: no crop, strapless or bandeau tops (women wear the T-shirt, blouse or tank), no jackets in the heat, sleeves
 // in the shirt's own fabric (the tucked, untucked and turtleneck shirts number fabrics the other way round from the
 // sleeves, shoulder sleeves and long arm sleeves don't line up, so those are left out), no silver boots, no sport
 // visors, and none of the trapper hat, police cap or fedora.
 dress:l=>[0,10,12,13].includes(l.femaleShirtStyle)&&![1,2,3].includes(l.shirtStyle)
  &&!l.vestStyle&&l.frontSleeveStyle!==1&&!l.frontFullSleeveVariant&&(!l.frontSleeveStyle||l.frontShortSleeveVariant===(l.shirtStyle?l.shirtVariant:l.femaleShirtVariant))
  &&!(l.frontShoe===4&&l.shoeColor===1)&&![2,11,12].includes(l.headwear)&&l.glasses!==2,
 swaps:[[/\bthe diner\b/g,'the suya spot'],[/\bOcean Drive\b/g,'Admiralty Way'],[/\bthe Fontainebleau\b/g,'the Eko Hotel'],[/\bLIV\b/g,'Quilox'],[/\bCalle Ocho\b/g,'Balogun'],[/\bthe Star Island House\b/g,'the Banana Island House'],[/\bKaseya Center\b/g,'Mobolaji Johnson Arena'],[/\bThe Fillmore\b/g,'the Eko Convention Centre'],[/\bSouth Beach\b/g,'Landmark Beach'],[/\bMiami\b/g,'Lagos']],
});
