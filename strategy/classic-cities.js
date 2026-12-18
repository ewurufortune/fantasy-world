// Classic mode's cities. Every city has the eleven places from Essential Popstar 2.5 (classic-data/star.js), drawn on
// its own map (src/classic/cities), under the city's own names: Paris's arena is the Accor Arena, Seoul's red carpet
// is at Dongdaemun Design Plaza. Universal Records is the one label, with an office in every city; every city has its
// own nightclub, recording studio and airport, each under its own name (`label`, `studio`, `club` and `jet`).
// On top of those, each city has places no other city has (`unique`), with their own actions and opportunities:
// the West End in London, the music-show stage in Seoul, Copacabana in Rio. Their opportunities belong to that city
// (`city`), and calls for them can reach you anywhere (`invites`, and opportunities that lead to another city's), so
// a good week in London can send you to Broadway.
// The player lives in one city at a time and flies between them from the city's airport (the `jet` place).
// To add a city: one entry here, its art in assets/city/<id>/ and its entry in src/classic/cities/index.ts.

import {featureOn} from './classic-path-log.js';
import {STREAM_CITIES} from './stream-cities/index.js';

const GRADES=['D','C','B','A','S'];
const XP=[40,90,180,320,500];
/** One of a city's own opportunities. `names` and `cash` run D to S; XP follows 2.5's usual steps. */
function opp(id,city,place,stat,{blurb,caller,kit,minutes=150,names,cash,cost=[0,0,0,0,0],leadsTo=[],did,contactLine=''}){
 return {id,city,place,stat,blurb,call:'',career:'',kit,caller,showMinutes:minutes,contacts:[],contactLine,did,leadsTo,
  tiers:names.map((name,i)=>({name,grade:GRADES[i],xp:[{stat,amount:XP[i]}],cash:cash[i],cost:cost[i]}))};
}
/** One of a unique place's actions, in the same shape as 2.5's moves. */
function move(place,key,stat,name,seen,kit,{needs='',opportunities=[],restHours=24,minutes=90,cost=[0,0,0,0,0],pay=[0,0,0,0,0]}={}){
 return {id:`${place}.${key}`,place,stat,name,seen,kit,needs,opportunities,restHours,minutes,cost,pay};
}

// ---------- the opportunities only one city has ----------
export const CITY_OPPORTUNITIES=[
 // Poppywood
 opp('pier-show','poppywood','pier','fame',{blurb:'The pier wants you on its stage at sunset.',caller:"the pier's events manager",kit:'sing',
  names:["Play the sunset slot at the pier's summer series","Headline the pier's Twilight Concerts","Close the pier's summer series live on TV",'Film a surprise pier show for a streaming special','Play a free pier show to 100,000 people on the sand'],
  cash:[300,3000,25000,120000,400000],leadsTo:[{id:'copacabana-show',chance:.15}],did:()=>'The sun drops into the sea behind you, and the whole boardwalk sings along.'}),
 // Seoul
 opp('music-show-win','seoul','musicshow','fame',{blurb:'The weekly music show has a stage for you.',caller:"the music show's producer",kit:'sing',
  names:["Your debut stage on the weekly music show","Your first music-show win",'A Triple Crown: three wins in a row',"Close the year-end music festival broadcast",'A Grand Slam: first place on every music show in one week'],
  cash:[500,5000,40000,200000,600000],leadsTo:[{id:'dome-tour',chance:.2},{id:'kpop-collab',chance:.2}],did:()=>'The fan chant comes in right on cue, and the trophy is yours by the end of the broadcast.'}),
 opp('kpop-collab','seoul','academy','fame',{blurb:'A K-pop group wants you on their comeback.',caller:"the group's A&R director",kit:'dance',
  names:["Feature on a rookie group's B-side","Feature on a K-pop group's comeback single","Guest on a K-pop group's world tour","A collab single with a top K-pop girl group",'A collab with the biggest K-pop group in the world'],
  cash:[400,4000,30000,180000,700000],leadsTo:[{id:'music-show-win',chance:.25}],did:()=>'You learn the point choreography in one night and nail it in the music video.'}),
 // Tokyo
 opp('anime-theme','tokyo','anime','fame',{blurb:'An anime needs a theme song, and they want your voice.',caller:"the anime's music producer",kit:'record',
  names:['Sing the ending theme of a late-night anime','Sing the opening theme of a seasonal anime','The theme song for a hit shōnen anime','The theme for an anime blockbuster film','The opening theme of the biggest anime of the decade'],
  cash:[400,4000,35000,200000,800000],leadsTo:[{id:'dome-tour',chance:.2}],did:()=>'You sing the theme over the opening animation. It already sounds like a fan favourite.'}),
 opp('dome-tour','tokyo','arena','fame',{blurb:'Japan wants you in its biggest rooms.',caller:'the Japanese promoter',kit:'sing',minutes:180,
  names:['Open for a J-pop group at the Tokyo Dome','Play a sold-out night at the Budokan','Headline the Tokyo Dome','Two sold-out nights at the Tokyo Dome','A five-dome tour of Japan'],
  cash:[500,6000,50000,300000,1200000],leadsTo:[{id:'music-show-win',chance:.15},{id:'anime-theme',chance:.15}],did:()=>'Fifty thousand penlights change colour with your song.'}),
 // London
 opp('westend-lead','london','westend','starQuality',{blurb:'A West End producer wants you on stage.',caller:'the West End producer',kit:'acting',minutes:180,
  names:["Join the ensemble of a West End musical","A supporting role in a West End revival","Lead a West End musical","Win an Olivier for your West End lead","Your own life story as a West End musical"],
  cash:[300,3000,25000,150000,500000],leadsTo:[{id:'broadway-lead',chance:.25}],did:()=>'The curtain comes down, and the whole theatre is on its feet.'}),
 opp('radio-session','london','radio','fame',{blurb:'Radio House wants you live in the studio.',caller:"the station's head of music",kit:'sing',
  names:['Play a session on a London community station',"Radio House makes your song Record of the Week","Your own hour-long Radio House special","Headline the station's Big Weekend festival","Host your own weekly show on Radio House"],
  cash:[200,2000,15000,100000,400000],leadsTo:[{id:'afrobeats-collab',chance:.15}],did:()=>'The red ON AIR light comes on, and you play it live to the whole country.'}),
 // Atlanta
 opp('park-festival','atlanta','piedmont','fame',{blurb:"The park's summer festival has a slot for you.",caller:'the festival booker',kit:'sing',minutes:180,
  names:["Play the side stage at a Piedmont Park festival","An afternoon set on the park's main stage","Headline Saturday night at the park festival","Bring out surprise guests for your park headline set","Headline the park festival in front of 100,000"],
  cash:[300,3500,30000,180000,700000],leadsTo:[{id:'trap-feature',chance:.2}],did:()=>'The whole park bounces at once. You can feel it through the stage.'}),
 opp('trap-feature','atlanta','studio','fame',{blurb:'An Atlanta rapper wants you on the record.',caller:"the rapper's manager",kit:'record',
  names:['Trade verses with a SoundCloud rapper from Zone 6',"Feature on a rising Atlanta rapper's single","A verse on a platinum Atlanta trap album","Your verse on Atlanta's biggest record of the year","Co-headline an Atlanta takeover album"],
  cash:[300,3000,25000,150000,600000],leadsTo:[{id:'afrobeats-collab',chance:.15}],did:()=>'The producer runs the beat back three times. Your verse goes in first take.'}),
 // Paris
 opp('couture-show','paris','events','celebrity',{blurb:'A Paris couture house wants you at its show.',caller:'the couture house',kit:'pose',
  names:['Sit in the back row at a Paris couture show','Front row at a Paris couture show','Walk in a couture show at the Grand Palais','Close a couture show in the final look','Become the face of a Paris couture house'],
  cash:[0,2000,20000,120000,600000],leadsTo:[{id:'westend-lead',chance:.1}],did:()=>'The music drops, the lights hit the runway, and Paris is looking at you.'}),
 opp('eiffel-show','paris','eiffel','fame',{blurb:'Paris wants a show under the tower.',caller:"the city's events office",kit:'sing',minutes:180,
  names:['Busk on the Trocadéro steps for a viral video','Play the Fête de la Musique under the tower','Headline Bastille Day on the Champ de Mars','A live broadcast from the Eiffel Tower at midnight','Close the Paris New Year show as the tower sparkles'],
  cash:[100,3000,30000,180000,700000],leadsTo:[{id:'couture-show',chance:.2}],did:()=>'The tower starts to sparkle right on your last chorus.'}),
 // Lagos
 opp('afrobeats-collab','lagos','shrine','fame',{blurb:'An Afrobeats star wants to make a record with you.',caller:"the artist's manager",kit:'record',
  names:['Feature on a Lagos street-pop single',"Feature on a rising Afrobeats star's single",'A collab with an Afrobeats heavyweight','Your collab tops the Afrobeats charts worldwide',"Co-headline a sold-out night with Afrobeats' biggest star"],
  cash:[300,3000,25000,160000,650000],leadsTo:[{id:'detty-december',chance:.2},{id:'radio-session',chance:.1}],did:()=>'The talking drum comes in, and the whole room starts to move.'}),
 opp('detty-december','lagos','beach','fame',{blurb:'Lagos in December: everyone is home, and everyone wants a show.',caller:'the promoter',kit:'sing',minutes:180,
  names:["Play a beach party's sunset set","Play a December festival on the beach","Headline a Detty December concert at the beach","Close the biggest December festival in Lagos","Sell out the National Stadium on Boxing Day"],
  cash:[300,4000,35000,200000,800000],leadsTo:[{id:'afrobeats-collab',chance:.2}],did:()=>'It is past three in the morning, and nobody on the beach wants to go home.'}),
 // Rio de Janeiro
 opp('copacabana-show','rio','copacabana','fame',{blurb:'Rio wants you on the sand.',caller:'the concert promoter',kit:'sing',minutes:180,
  names:['Play a kiosk stage on the boardwalk',"Open the New Year's Eve show on the sand","Headline New Year's Eve on Copacabana",'A free Copacabana show for a million people','The biggest free concert in history, on Copacabana'],
  cash:[200,4000,40000,250000,900000],leadsTo:[{id:'carnival-float',chance:.2},{id:'funk-collab',chance:.15}],did:()=>'The crowd runs down the beach as far as you can see.'}),
 opp('carnival-float','rio','events','celebrity',{blurb:'A samba school wants you in its parade.',caller:'the samba school president',kit:'dance',minutes:180,
  names:["Dance with a samba school's community wing","Ride a float in the Sambadrome parade","Be a samba school's queen of the drums","Lead a champion samba school's parade",'The Carnival parade theme is your life story'],
  cash:[0,2000,20000,120000,500000],leadsTo:[{id:'copacabana-show',chance:.2}],did:()=>'The drums hit, the float rolls into the Sambadrome, and the grandstands explode.'}),
 opp('funk-collab','rio','baile','fame',{blurb:'A funk carioca MC wants you on a track.',caller:"the MC's producer",kit:'record',
  names:['A funk carioca MC samples your song','Feature on a funk carioca hit','Your funk remix goes viral across Brazil','A collab with the queen of Brazilian pop','Headline the main stage at a Rio rock festival'],
  cash:[200,3000,25000,150000,600000],leadsTo:[{id:'trap-feature',chance:.1}],did:()=>'The beat drops, and the whole hill answers back.'}),
 // New York
 opp('broadway-lead','newyork','broadway','starQuality',{blurb:'A Broadway producer wants you for a show.',caller:'the Broadway producer',kit:'acting',minutes:180,
  names:["Join a Broadway show's ensemble","A featured role in a Broadway revival","Lead a Broadway musical","Win a Tony for your Broadway lead","A Broadway musical written around your songs"],
  cash:[400,4000,35000,200000,700000],leadsTo:[{id:'westend-lead',chance:.2}],did:()=>'Your name is on the marquee, and the house is sold out.'}),
 opp('late-show','newyork','backlot','fame',{blurb:'A late-night show wants you as its musical guest.',caller:"the late-night show's booker",kit:'sing',
  names:["Play a late-night show's web-only segment",'Your late-night TV debut','Musical guest on the biggest late-night show','Host the sketch show and play two songs','Host and musical guest on the season finale'],
  cash:[300,3000,25000,150000,500000],leadsTo:[{id:'broadway-lead',chance:.1}],did:()=>'The band counts you in, and the studio audience goes wild.'}),
];

// ---------- the places only one city has ----------
// at: the pin, in map units, over a landmark already in the city's art. like: the 2.5 place it borrows its scenes,
// people and arrival from. room: a different close-up scene (src/location-assets.ts) for its actions.
const PIER={id:'pier',name:'Poppywood Pier',icon:'🎡',color:'#e8664f',at:[1150,980],like:'club',room:'street',
 blurb:'The pier and its Ferris wheel over the beach: buskers, food stands and a sunset stage at the end.',
 moves:[move('pier','busk','fame','Busk for the crowds on the boardwalk','busk on the pier','busk',{minutes:60,restHours:10,pay:[50,200,600,1500,3000],opportunities:[{id:'pier-show',chance:.2},{id:'residency',chance:.05}]}),
  move('pier','ferris','celebrity','Ride the Ferris wheel with {with} for the photographers','on the Ferris wheel with {with}','pose',{needs:'entourage',minutes:60,restHours:10,opportunities:[{id:'cover-story',chance:.1},{id:'date-call',chance:.1}]})]};
// The Linden and The Lantern: two more of Poppywood's own. The Linden is where the city's stars go to get well, so
// nothing done there is seen: its actions bring no calls, nobody walks up, and its rooms are empty of other famous
// faces (`private`). What each action does for your burnout is classic-wellness.js. The Lantern is the small indie club
// that 2.5's text already names ("Open for The Velvet Rooms at The Lantern, Poppywood's indie club").
const WELLNESS={id:'wellness',name:'The Linden Wellness Centre',icon:'🌿',color:'#5f9e7f',at:[1764,250],like:'label',room:'landmark-therapy',private:true,
 blurb:'A quiet clinic up the canyon road, built round an old linden tree: therapists\' rooms upstairs, a voice doctor, a courtyard gym and a residential wing where nobody takes photos.',
 moves:[move('wellness','therapy','starQuality','Talk it through with your therapist, Dr. Imani Hale','talk it through with Dr. Hale for an hour','therapy',{minutes:60,restHours:168,cost:[150,600,2500,8000,20000]}),
  move('wellness','vocal-rest','starQuality','Rest your voice for a week with the voice doctor','let Dr. Rao scope your throat, then go quiet for a week','rest',{minutes:120,restHours:336,cost:[200,900,3500,12000,30000]}),
  move('wellness','trainer','starQuality','Train in the courtyard gym with a personal trainer','train in the courtyard with Dex, your trainer','train',{minutes:90,restHours:24,cost:[80,300,1200,4000,10000]}),
  move('wellness','chef','celebrity','Plan a week of meals with the private chef','sit down with Chef Aiko and plan a week of proper meals','chef',{minutes:60,restHours:168,cost:[120,500,2000,7000,18000]}),
  move('wellness','sleep','starQuality','Fix your sleep with the sleep coach','work out a sleep routine with Nell, the sleep coach','sleep',{minutes:60,restHours:168,cost:[100,400,1500,5000,12000]}),
  move('wellness','rehab','celebrity','Check into the residential programme for a week','check into the residential wing at the Linden for a week','checkin',{minutes:30,restHours:672,cost:[1500,6000,25000,80000,200000]})]};
const LANTERN={id:'lantern',name:'The Lantern',icon:'🏮',color:'#d9822b',at:[1003,890],like:'club',room:'landmark-lantern',
 blurb:'Poppywood\'s indie club, in an old print shop by the boardwalk: eighty people on mismatched chairs, a brick wall behind the stage, and a paper lantern over the mic.',
 moves:[move('lantern','open-mic','fame','Put your name on the open-mic sheet and play two songs','play two songs at the open mic at The Lantern','openmic',{minutes:60,restHours:24,opportunities:[{id:'opening-slot',chance:.2},{id:'residency',chance:.05},{id:'playlist-add',chance:.05}]}),
  move('lantern','tips','fame','Play a two-hour set for the tip jar','play two hours for the tip jar at The Lantern','busk',{minutes:120,restHours:24,pay:[40,180,600,1500,3000],opportunities:[{id:'residency',chance:.1},{id:'paid-appearance',chance:.05}]}),
  move('lantern','demos','celebrity','Sell burned demos by hand at the door','sell your burned demos by hand at the door of The Lantern','demos',{minutes:60,restHours:24,cost:[20,60,200,500,1000],pay:[60,250,800,2000,4000],opportunities:[{id:'playlist-add',chance:.1},{id:'collab-offer',chance:.05},{id:'remix-offer',chance:.05}]}),
  move('lantern','acoustic','starQuality','Play the Sunday acoustic night on a stool','play the Sunday acoustic night at The Lantern','acoustic',{minutes:90,restHours:168,opportunities:[{id:'songwriting-deal',chance:.1},{id:'vocal-coach',chance:.1},{id:'opening-slot',chance:.1}]})]};
const SEOUL=[
 {id:'musicshow',name:'Yeouido Broadcast Hall',icon:'📺',color:'#e2468a',at:[455,755],like:'arena',
  blurb:'The weekly music show films here: fan chants, dawn pre-recordings, and a trophy every Friday.',
  moves:[move('musicshow','prerecord','fame','Pre-record your stage at dawn for the fans','pre-record that stage','sing',{minutes:150,restHours:24,pay:[100,1500,12000,60000,200000],opportunities:[{id:'music-show-win',chance:.25},{id:'kpop-collab',chance:.1}]}),
   move('musicshow','fansign','celebrity','Hold a fan-sign event after the broadcast','sign albums for the fans','pose',{minutes:90,restHours:24,opportunities:[{id:'cover-story',chance:.1},{id:'music-show-win',chance:.1}]}),
   move('musicshow','comeback','fame','Hold your comeback stage on the music show','hold that comeback stage','sing',{minutes:120,restHours:168,cost:[300,2000,10000,40000,120000],opportunities:[{id:'music-show-win',chance:.3},{id:'tv-appearance',chance:.1}]})]},
 {id:'academy',name:'Gangnam Trainee Academy',icon:'🩰',color:'#7d5cd6',at:[1090,925],like:'studio',room:'rehearsal',
  blurb:'Mirrored practice rooms in a Gangnam tower, where trainees drill until midnight before monthly evaluations.',
  moves:[move('academy','drill','starQuality','Drill choreography with the trainees until midnight','drill choreography with the trainees','dance',{minutes:150,restHours:24,cost:[0,500,3000,15000,50000],opportunities:[{id:'kpop-collab',chance:.2},{id:'choreographer',chance:.1}]}),
   move('academy','evaluation','starQuality','Sing for the monthly evaluation in front of the CEO','nail the monthly evaluation','sing',{minutes:60,restHours:48,opportunities:[{id:'music-show-win',chance:.15},{id:'vocal-coach',chance:.1}]})]},
];
const TOKYO=[
 {id:'karaoke',name:'Shinjuku Karaoke Tower',icon:'🎤',color:'#ff5f8f',at:[330,160],like:'club',room:'club',
  blurb:'Twelve floors of private karaoke rooms under the Shinjuku towers, open all night.',
  moves:[move('karaoke','allnight','celebrity','Sing all night in a private room with {with}','sing all night with {with}','sing',{needs:'entourage',minutes:150,restHours:10,cost:[100,500,2000,8000,20000],opportunities:[{id:'hang-out',chance:.2},{id:'anime-theme',chance:.05}]}),
   move('karaoke','openmic','fame','Crash a karaoke bar open mic with your own song','sing your own song at the open mic','sing',{minutes:60,restHours:10,opportunities:[{id:'anime-theme',chance:.15},{id:'dome-tour',chance:.05}]})]},
 {id:'anime',name:'Akihabara Anime Studio',icon:'🎌',color:'#2fa8d8',at:[740,150],like:'studio',
  blurb:'A sound stage above the electronics stores where anime voices and theme songs are recorded.',
  moves:[move('anime','voice','starQuality','Voice a side character in a late-night anime','voice that anime character','record',{minutes:120,restHours:24,pay:[100,800,5000,25000,80000],opportunities:[{id:'anime-theme',chance:.2},{id:'voice-role',chance:.1}]}),
   move('anime','convention','celebrity','Sign autographs at an Akihabara anime convention','sign at the anime convention','pose',{minutes:90,restHours:24,opportunities:[{id:'anime-theme',chance:.15},{id:'cover-story',chance:.05}]})]},
];
const LONDON=[
 {id:'westend',name:'The West End',icon:'🎭',color:'#b8323f',at:[490,555],like:'arena',
  blurb:"Theatreland: musicals in gilded Victorian theatres, and fans waiting at the stage door after every show.",
  moves:[move('westend','understudy','starQuality','Go on as the understudy in a West End matinee','go on for the lead in that matinee','acting',{minutes:180,restHours:48,pay:[100,800,4000,15000,40000],opportunities:[{id:'westend-lead',chance:.2},{id:'acting-role',chance:.05}]}),
   move('westend','stagedoor','celebrity','Sign programmes at the stage door','sign programmes at the stage door','pose',{minutes:45,restHours:10,opportunities:[{id:'westend-lead',chance:.1},{id:'cover-story',chance:.05}]})]},
 {id:'radio',name:'Radio House',icon:'📻',color:'#3b7fd8',at:[905,245],like:'studio',room:'podcast',
  blurb:"The national pop station's studios by the railway: the live lounge, the breakfast show and a wall of signed guitars.",
  moves:[move('radio','livelounge','fame','Play a cover in the live lounge','play that live-lounge cover','sing',{minutes:60,restHours:24,opportunities:[{id:'radio-session',chance:.2},{id:'playlist-add',chance:.1}]}),
   move('radio','breakfast','fame',"Do the 7am breakfast-show interview",'on the breakfast show','interview',{minutes:45,restHours:24,opportunities:[{id:'radio-session',chance:.15},{id:'radio-interview',chance:.1}]}),
   move('radio','premiere','fame','World-premiere it on the breakfast show','premiere it on the breakfast show','interview',{minutes:45,restHours:168,opportunities:[{id:'radio-session',chance:.25},{id:'playlist-add',chance:.15}]})]},
];
const ATLANTA=[
 {id:'piedmont',name:'Piedmont Park',icon:'🌳',color:'#3f9b4f',at:[1310,270],like:'arena',
  blurb:'The big park in Midtown: the lake, the meadow where the festivals set up, and the BeltLine running past.',
  moves:[move('piedmont','blockparty','fame','Throw a free block party in the park','throw that block party','hype',{minutes:150,restHours:48,cost:[200,1500,8000,30000,80000],opportunities:[{id:'park-festival',chance:.2},{id:'trap-feature',chance:.1}]}),
   move('piedmont','run','starQuality','Run the BeltLine loop while fans film you','run the BeltLine','extra',{minutes:60,restHours:10,opportunities:[{id:'park-festival',chance:.1},{id:'brand-endorsement',chance:.05}]})]},
 {id:'ponce',name:'Ponce City Market',icon:'🛍️',color:'#b5562f',at:[1445,445],like:'label',room:'cafe',
  blurb:'The old brick warehouse turned food hall and shops, with a rooftop fair and the skyline behind it.',
  moves:[move('ponce','popup','celebrity','Open a merch pop-up in the market hall','open that pop-up','deal',{minutes:120,restHours:48,cost:[300,2000,10000,40000,100000],pay:[500,4000,25000,100000,300000],opportunities:[{id:'lifestyle-brand',chance:.1},{id:'trap-feature',chance:.1}]}),
   move('ponce','listening','fame','Host a rooftop listening party for your next single','host that rooftop listening party','party',{minutes:150,restHours:24,cost:[200,1000,5000,20000,60000],opportunities:[{id:'trap-feature',chance:.2},{id:'playlist-add',chance:.1}]})]},
];
const PARIS=[
 {id:'opera',name:'Opéra Garnier',icon:'🎼',color:'#c9a03a',at:[862,275],like:'events',
  blurb:'The gilded opera house: the grand staircase, the Chagall ceiling, and a gala every season.',
  moves:[move('opera','gala','celebrity','Arrive at the opera gala in couture','sweep up the grand staircase','entrance',{minutes:150,restHours:48,cost:[500,3000,15000,60000,150000],opportunities:[{id:'couture-show',chance:.2},{id:'designer-dress',chance:.1}]}),
   move('opera','aria','starQuality','Take a private lesson on the grand stage with an opera coach','sing on the opera stage','sing',{minutes:90,restHours:48,cost:[200,1000,4000,10000,25000],opportunities:[{id:'vocal-coach',chance:.15},{id:'eiffel-show',chance:.1}]})]},
 {id:'eiffel',name:'Eiffel Tower',icon:'🗼',color:'#8a5a3a',at:[355,730],like:'events',room:'rooftop',
  blurb:'The tower over the Seine: dinner on the second floor, the view from the top, and the sparkle every hour after dark.',
  moves:[move('eiffel','dinner','celebrity','Dinner with {with} on the second floor of the tower','at dinner in the Eiffel Tower with {with}','flirt',{needs:'partner',minutes:120,restHours:24,cost:[200,1000,4000,10000,25000],opportunities:[{id:'cover-story',chance:.15},{id:'couture-show',chance:.05}]}),
   move('eiffel','cover','celebrity','Shoot an album cover at sunrise on the Trocadéro','shoot at sunrise under the tower','pose',{minutes:90,restHours:24,cost:[100,800,4000,15000,40000],opportunities:[{id:'eiffel-show',chance:.2},{id:'magazine-cover',chance:.1}]})]},
];
const LAGOS=[
 {id:'shrine',name:'The Shrine',icon:'🥁',color:'#d1782a',at:[1700,70],like:'club',room:'club',
  blurb:'The open-sided music hall where Afrobeat was born: the house band plays until dawn every weekend.',
  moves:[move('shrine','jam','fame','Jam with the house band at the Sunday Jump','jam with the house band','sing',{minutes:150,restHours:24,opportunities:[{id:'afrobeats-collab',chance:.25},{id:'remix-offer',chance:.05}]}),
   move('shrine','horns','starQuality','Learn horn arrangements from the bandleader','learn the horn lines','session',{minutes:90,restHours:24,opportunities:[{id:'afrobeats-collab',chance:.15},{id:'producer-session',chance:.1}]})]},
 {id:'beach',name:'Elegushi Beach',icon:'🏖️',color:'#e2a72f',at:[1150,975],like:'club',room:'street',
  blurb:'The private beach on the Lekki coast: horses on the sand, pepper soup stands and the biggest parties in December.',
  moves:[move('beach','party','celebrity','Throw a beach party with a DJ and a bonfire','throw that beach party','party',{minutes:150,restHours:48,cost:[300,2000,10000,40000,100000],opportunities:[{id:'detty-december',chance:.2},{id:'hang-out',chance:.1}]}),
   move('beach','video','fame','Shoot a dance video on the sand with the local crew','dance on the beach with the crew','dance',{minutes:90,restHours:24,opportunities:[{id:'afrobeats-collab',chance:.15},{id:'detty-december',chance:.1}]})]},
];
const RIO=[
 {id:'copacabana',name:'Copacabana Beach',icon:'⛱️',color:'#f08a3a',at:[1150,935],like:'arena',
  blurb:'Four kilometres of sand under the boardwalk waves: volleyball nets, kiosk stages and the New Year show.',
  moves:[move('copacabana','kiosk','fame','Sing on a beach-kiosk stage at sunset','sing at the kiosk at sunset','sing',{minutes:90,restHours:24,pay:[50,500,3000,15000,50000],opportunities:[{id:'copacabana-show',chance:.2},{id:'funk-collab',chance:.1}]}),
   move('copacabana','volley','celebrity','Play beach volleyball with {with} for the cameras','play volleyball with {with}','pose',{needs:'entourage',minutes:60,restHours:10,opportunities:[{id:'cover-story',chance:.1},{id:'carnival-float',chance:.1}]})]},
 {id:'baile',name:'Baile in Rocinha',icon:'🔊',color:'#9c3fd6',at:[925,375],like:'club',room:'club',
  blurb:'The Friday baile funk on the hill: speaker walls in the street, MCs on the mic and passinho dancers till sunrise.',
  moves:[move('baile','mic','fame','Jump on the mic at the baile funk','on the mic at the baile','hype',{minutes:90,restHours:24,opportunities:[{id:'funk-collab',chance:.25},{id:'remix-offer',chance:.05}]}),
   move('baile','passinho','starQuality','Learn passinho from the dancers on the hill','learn passinho','dance',{minutes:90,restHours:24,opportunities:[{id:'funk-collab',chance:.15},{id:'carnival-float',chance:.1}]})]},
];
const NEWYORK=[
 {id:'broadway',name:'Broadway',icon:'🎭',color:'#c23a4a',at:[1100,745],like:'arena',
  blurb:'The theatres around Times Square: marquee lights, the ticket booth on the steps and the stage doors on 44th Street.',
  moves:[move('broadway','audition','starQuality','Audition for a Broadway revival','nail that Broadway audition','acting',{minutes:120,restHours:48,opportunities:[{id:'broadway-lead',chance:.2},{id:'acting-role',chance:.05}]}),
   move('broadway','matinee','celebrity','Hand out tickets in Times Square for a charity matinee','hand out tickets in Times Square','pose',{minutes:60,restHours:24,opportunities:[{id:'broadway-lead',chance:.1},{id:'late-show',chance:.1}]}),
   move('broadway','billboard','fame','Take over a Times Square billboard','light up Times Square','present',{minutes:60,restHours:168,cost:[5000,40000,250000,1000000,3000000],opportunities:[{id:'tv-appearance',chance:.15},{id:'brand-endorsement',chance:.1}]})]},
 {id:'apollo',name:'The Apollo',icon:'🌟',color:'#d8402f',at:[1860,250],like:'arena',
  blurb:"Harlem's legendary theatre: Amateur Night every week, and a crowd that tells you exactly what it thinks.",
  moves:[move('apollo','amateur','fame','Win over the crowd at Amateur Night','win Amateur Night','sing',{minutes:120,restHours:48,pay:[100,1000,5000,0,0],opportunities:[{id:'late-show',chance:.15},{id:'concert-booking',chance:.1}]}),
   move('apollo','legends','starQuality','Rehearse on the stage the legends played','rehearse on the Apollo stage','sing',{minutes:90,restHours:24,opportunities:[{id:'late-show',chance:.1},{id:'broadway-lead',chance:.1}]})]},
];

// The Realms (Fantasy World): one continent with the big fantasy worlds' landmarks on it (docs/world.md). Westeros in
// the cold north and east, Middle-earth across the middle, the Wizarding World in the north-west glens, the Witcher's
// Continent in the east and Narnia on the south-west coast. Their buildings are drawn in the map render at the same
// `at` spots. Every action here is a deed the bards carry (classic-stream.js). `followers` (bannermen) opens one later.
// Like Popstar's places, every deed is something a hero would really do to get on: Renown comes from feats done in front
// of a crowd (bounties, contracts, songs, bouts), Patronage from being received and seen by the great and the good,
// Gracefulness from training under a named master. Some pay a wage or a purse (`pay`), the way busking and the tip jar
// do in Popstar, training costs coin (`cost`), and a few let you rest (`ease` takes weariness off, classic-wellness.js).
function sm(place,key,stat,name,seen,kit,opts={}){const {followers=0,hype=0,ease=0,...rest}=opts;return {...move(place,key,stat,name,seen,kit,rest),...(followers?{followers}:{}),...(hype?{hype}:{}),...(ease?{ease}:{})};}
const op=(id,chance)=>({id,chance});
const VICECITY=[
 {id:'winterfell',name:'Winterfell',icon:'🐺',color:'#7d8a96',at:[950,280],like:'events',room:'fw-winterfell',
  blurb:'The Starks’ grey castle in the North: the Great Hall with its long tables, the training yard, the godswood’s white heart tree and the hot springs that keep the walls warm.',
  moves:[sm('winterfell','yard','starQuality','Train with a sword in the Winterfell yard','train with a sword in the Winterfell yard','stormoff',{minutes:90,restHours:12,opportunities:[op('sl-fight',.15),op('sl-collab',.08)]}),
   sm('winterfell','great-hall','celebrity','Tell your best story in the Great Hall','tell your best story in Winterfell’s Great Hall','interview',{minutes:120,restHours:24,opportunities:[op('sl-guest',.12),op('sl-podcast',.1),op('vc-intro',.06)]}),
   sm('winterfell','wolf-bounty','fame','Hunt wolves for the Stark bounty','hunt wolves for the Stark bounty','stormoff',{minutes:120,restHours:24,hype:1.3,pay:[30,120,400,1200,3000],opportunities:[op('sl-challenge',.12),op('sl-meetup',.08),op('sl-contract',.05)]}),
   sm('winterfell','feast-with','celebrity','Feast at Winterfell with {with}','feast at Winterfell with {with}','party',{needs:'friend',minutes:120,restHours:12,opportunities:[op('vc-hang-out',.15),op('sl-house-party',.08)]}),
   sm('winterfell','springs','starQuality','Soak in the Winterfell hot springs','soak in the Winterfell hot springs','rest',{minutes:120,restHours:48,ease:14})]},
 {id:'castleblack',name:'Castle Black',icon:'🧊',color:'#9fb7c9',at:[900,90],like:'label',room:'fw-castleblack',
  blurb:'The Night’s Watch fortress at the foot of the Wall: seven hundred feet of ice, the winch cage, the ravens in the maester’s tower and a mess hall that never runs out of stew.',
  moves:[sm('castleblack','range','fame','Scout beyond the Wall','scout beyond the Wall','extra',{minutes:180,restHours:48,followers:10000,hype:1.6,opportunities:[op('sl-fight',.14),op('sl-creator-group',.08),op('sl-frontpage',.05)]}),
        sm('castleblack','quintain','starQuality','Tilt at the quintain with Jon Snow','tilt at the quintain with Jon Snow at Castle Black','entrance',{minutes:90,restHours:24}),
   sm('castleblack','ride-cage','fame','Stand guard on top of the Wall','stand guard on top of the Wall','sitdown',{minutes:120,restHours:12,pay:[20,80,250,800,2000],opportunities:[op('sl-challenge',.1),op('sl-creator-group',.05)]}),
   sm('castleblack','drill','starQuality','Train with the Night’s Watch recruits','train with the Night’s Watch recruits','stormoff',{minutes:90,restHours:12,opportunities:[op('sl-fight',.12),op('sl-showmatch',.06)]}),
   sm('castleblack','mess-hall','celebrity','Arm-wrestle the Night’s Watch','arm-wrestle the Night’s Watch','party',{minutes:60,restHours:12,opportunities:[op('sl-house-party',.1),op('vc-hang-out',.08)]})]},
 {id:'kingslanding',name:'King’s Landing',icon:'👑',color:'#b23a2e',at:[1300,560],like:'events',room:'fw-kingslanding',
  blurb:'The capital on Blackwater Bay: the Red Keep on Aegon’s High Hill, the dome of the Great Sept of Baelor, Flea Bottom’s pot shops and the forges on the Street of Steel.',
  moves:[sm('kingslanding','syrio','starQuality','Take sword lessons in the Red Keep','take sword lessons in the Red Keep','extra',{minutes:90,restHours:24,cost:[20,80,300,1000,3000],opportunities:[op('sl-fight',.12),op('sl-showmatch',.1)]}),
   // Feat-only deeds (classic-feats.js: the quintain, armour fitting, Vesemir's stables, The Quibbler, Gladrags and the Green Dragon prize) sit at places with room for them: a place keeps to five deeds in one room.
   sm('kingslanding','street-of-steel','starQuality','Get a sword made on the Street of Steel','get a sword made on the Street of Steel','stormoff',{minutes:90,restHours:72,cost:[50,200,800,3000,10000],opportunities:[op('sl-merch',.12),op('sl-fight',.08)]}),
   sm('kingslanding','flea-bottom','celebrity','Feed the poor of Flea Bottom','feed the poor of Flea Bottom','extra',{minutes:60,restHours:24,cost:[20,80,300,1000,3000],opportunities:[op('sl-charity',.12),op('sl-meetup',.1)]}),
   sm('kingslanding','throne-room','fame','Kneel before the Iron Throne','kneel before the Iron Throne','entrance',{minutes:60,restHours:168,followers:50000,opportunities:[op('sl-contract',.14),op('sl-frontpage',.1),op('sl-talkshow',.08)]}),
   sm('kingslanding','sept-with','starQuality','Light candles in the Great Sept with {with}','light candles in the Great Sept with {with}','rest',{needs:'partner',minutes:60,restHours:24,opportunities:[op('vc-date',.12)]})]},
 {id:'minastirith',name:'Minas Tirith',icon:'🏰',color:'#e8e2d0',at:[960,860],like:'events',room:'fw-minastirith',
  blurb:'The White City of Gondor: seven walled circles climbing the mountain, the Citadel at the top, the White Tree in the fountain court and the beacon on Amon Dîn across the plain.',
  moves:[sm('minastirith','guard','fame','Guard the gate of Minas Tirith','guard the gate of Minas Tirith','sitdown',{minutes:120,restHours:12,pay:[25,100,300,900,2500],opportunities:[op('sl-contract',.1),op('sl-collab',.06)]}),
   sm('minastirith','climb','fame','Race to the top of Minas Tirith','race to the top of Minas Tirith','hype',{minutes:60,restHours:24,hype:1.3,opportunities:[op('sl-speedrun',.12),op('sl-challenge',.1)]}),
   sm('minastirith','pelennor','celebrity','Ride with the Riders of Rohan','ride with the Riders of Rohan','entrance',{minutes:120,restHours:48,followers:25000,opportunities:[op('sl-car',.14),op('sl-fight',.08)]}),
   sm('minastirith','archives','starQuality','Study old battle maps in the Citadel','study old battle maps in the Citadel','interview',{minutes:120,restHours:24,opportunities:[op('sl-documentary',.08),op('sl-book',.06)]}),
   sm('minastirith','houses-of-healing','starQuality','Heal your wounds in the Houses of Healing','heal your wounds in the Houses of Healing','rest',{minutes:120,restHours:48,cost:[10,40,150,500,1500],ease:18,opportunities:[op('sl-charity',.08)]})]},
 {id:'rivendell',name:'Rivendell',icon:'🌿',color:'#6fae8a',at:[730,520],like:'events',room:'fw-rivendell',
  blurb:'Elrond’s house in the hidden valley of Imladris: waterfalls on every side, the Hall of Fire where the elves sing all night, the great library and the terrace where councils sit.',
  moves:[sm('rivendell','hall-of-fire','fame','Sing your own song for the elves','sing your own song for the elves of Rivendell','interview',{minutes:120,restHours:24,opportunities:[op('sl-podcast',.12),op('sl-guest',.1)]}),
   sm('rivendell','lessons','starQuality','Learn archery from Legolas','learn archery from Legolas','extra',{minutes:90,restHours:12,opportunities:[op('sl-showmatch',.12),op('sl-collab',.06)]}),
   sm('rivendell','library','starQuality','Study old wars with Elrond','study old wars with Elrond','interview',{minutes:120,restHours:24,followers:1000,opportunities:[op('sl-book',.08),op('sl-documentary',.06)]}),
   sm('rivendell','reforge','fame','Have the elves reforge your sword','have the elves of Rivendell reforge your sword','present',{minutes:90,restHours:168,followers:100000,cost:[1000,4000,15000,50000,120000],opportunities:[op('sl-early-access',.15),op('sl-frontpage',.08)]}),
   sm('rivendell','falls-with','starQuality','Watch the waterfalls with {with}','watch the Rivendell waterfalls with {with}','rest',{needs:'partner',minutes:60,restHours:24,opportunities:[op('vc-date',.12)]})]},
 {id:'hobbiton',name:'Hobbiton',icon:'🍄',color:'#8cb54b',at:[250,640],like:'club',room:'fw-hobbiton',
  blurb:'The Shire village under the Hill: Bag End’s green door, the Party Tree in its field, the mill on the Water and the Green Dragon in Bywater with its round windows lit.',
  moves:[sm('hobbiton','green-dragon','fame','Sing at the Green Dragon inn','sing at the Green Dragon inn','dance',{minutes:90,restHours:12,pay:[10,40,120,350,900],opportunities:[op('sl-house-party',.12),op('vc-hang-out',.1)]}),
        sm('hobbiton','lay-prize','fame','Hang your prize over the bar at the Green Dragon','hang your prize over the bar at the Green Dragon','entrance',{minutes:60,restHours:168}),
   sm('hobbiton','pumpkin','fame','Enter the giant pumpkin contest','enter the giant pumpkin contest','pose',{minutes:60,restHours:24,cost:[10,30,80,200,500],opportunities:[op('sl-challenge',.12),op('sl-meetup',.08)]}),
   sm('hobbiton','bag-end','starQuality','Help Frodo write his book at Bag End','help Frodo write his book at Bag End','sitdown',{minutes:90,restHours:24,followers:1000,opportunities:[op('sl-book',.1),op('sl-guest',.08)]}),
   sm('hobbiton','party-with','celebrity','Dance at a hobbit party with {with}','dance at a hobbit party with {with}','dance',{needs:'friend',minutes:60,restHours:12,opportunities:[op('vc-hang-out',.15),op('vc-date',.06)]})]},
 {id:'bree',name:'Bree',icon:'🍺',color:'#b5874a',at:[470,620],like:'club',room:'fw-bree',
  blurb:'The crossroads town where the East Road meets the Greenway: thatched roofs, the West Gate, and The Prancing Pony, where Barliman Butterbur pours and Rangers sit in the dark corner.',
  moves:[sm('bree','taproom','celebrity','Buy a round at the Prancing Pony','buy a round at the Prancing Pony','party',{minutes:90,restHours:10,cost:[10,40,150,600,2000],opportunities:[op('vc-intro',.1),op('sl-guest',.08),op('vc-hang-out',.08)]}),
   sm('bree','tell-tale','fame','Tell your tale at The Prancing Pony','tell your tale at The Prancing Pony','interview',{minutes:60,restHours:24,opportunities:[op('sl-podcast',.15),op('sl-documentary',.1)]}),
   sm('bree','notice-board','fame','Take a bounty in Bree','take a bounty in Bree','stormoff',{minutes:120,restHours:24,pay:[25,100,350,1000,2500],opportunities:[op('sl-fight',.12),op('sl-trip',.08),op('sl-collab',.08)]}),
   sm('bree','caravan','fame','Guard a Dwarf caravan on the road','guard a Dwarf caravan on the road','extra',{minutes:180,restHours:24,pay:[40,150,450,1300,3200],opportunities:[op('sl-trip',.12),op('sl-collab',.06)]}),
   sm('bree','ranger','starQuality','Learn tracking from a Ranger','learn tracking from a Ranger','extra',{minutes:120,restHours:24,followers:5000,opportunities:[op('sl-creator-group',.08),op('sl-speedrun',.08)]})]},
 {id:'hogwarts',name:'Hogwarts',icon:'🪄',color:'#5b4a8a',at:[300,170],like:'events',room:'fw-hogwarts',
  blurb:'The castle on the loch: the Great Hall’s floating candles, moving staircases, the Defence Against the Dark Arts classroom, the greenhouses and the Quidditch pitch beyond the lake.',
  moves:[sm('hogwarts','guest-lecture','fame','Teach a class at Hogwarts','teach a class at Hogwarts','present',{minutes:90,restHours:72,followers:10000,opportunities:[op('sl-talkshow',.12),op('sl-book',.08)]}),
        sm('hogwarts','quibbler','celebrity','Give Luna Lovegood the story for The Quibbler','tell Luna Lovegood the story for The Quibbler','interview',{minutes:60,restHours:48,opportunities:[op('sl-frontpage',.15),op('sl-book',.1)]}),
   sm('hogwarts','broom','starQuality','Fly a broom over the Quidditch pitch','fly a broom over the Quidditch pitch','hype',{minutes:60,restHours:24,hype:1.4,opportunities:[op('sl-football',.15),op('sl-challenge',.08)]}),
   sm('hogwarts','great-hall','celebrity','Dine with the teachers in the Great Hall','dine with the teachers at Hogwarts','sitdown',{minutes:90,restHours:24,opportunities:[op('sl-guest',.1),op('vc-intro',.06)]}),
   sm('hogwarts','hagrid','starQuality','Help Hagrid with the magical creatures','help Hagrid with the magical creatures','extra',{minutes:60,restHours:12,opportunities:[op('sl-car',.1),op('sl-challenge',.06)]})]},
 {id:'hogsmeade',name:'Hogsmeade',icon:'🍬',color:'#c96d4b',at:[470,250],like:'club',room:'fw-hogsmeade',
  blurb:'The only all-wizard village in Britain, under snow: The Three Broomsticks, Honeydukes, Weasleys’ Wizard Wheezes, Ollivanders’ branch shop and the Shrieking Shack on the hill.',
  moves:[sm('hogsmeade','broomsticks','celebrity','Drink butterbeer at The Three Broomsticks','drink butterbeer at The Three Broomsticks','party',{minutes:90,restHours:10,cost:[5,15,50,150,400],opportunities:[op('sl-house-party',.12),op('vc-intro',.08),op('vc-hang-out',.08)]}),
   sm('hogsmeade','gladrags','celebrity','Have your banner stitched at Gladrags Wizardwear','have your banner stitched at Gladrags Wizardwear','pose',{minutes:45,restHours:72,cost:[20,80,300,1000,3000]}),
   sm('hogsmeade','wand','starQuality','Buy a wand at Ollivanders','buy a wand at Ollivanders','present',{minutes:60,restHours:168,cost:[70,70,70,70,70],opportunities:[op('sl-early-access',.12)]}),
   sm('hogsmeade','wheezes','fame','Show off joke-shop tricks for the crowd','show off joke-shop tricks in Hogsmeade','hype',{minutes:60,restHours:24,hype:1.4,pay:[15,60,200,600,1500],opportunities:[op('sl-adread',.1),op('sl-merch',.1),op('sl-challenge',.08)]}),
   sm('hogsmeade','shack-with','starQuality','Visit the Shrieking Shack with {with}','visit the Shrieking Shack with {with}','flirt',{needs:'partner',minutes:60,restHours:24,opportunities:[op('vc-date',.12)]})]},
 {id:'novigrad',name:'Novigrad',icon:'⚓',color:'#5a7aa8',at:[1720,420],like:'events',room:'fw-novigrad',
  blurb:'The free city on the Pontar delta: Hierarch Square and its fountain, the harbour full of Skellige longships, the Temple Isle and the Rosemary and Thyme on Glory Lane.',
  moves:[sm('novigrad','notice-board','fame','Take a monster contract in Novigrad','take a monster contract in Novigrad','stormoff',{minutes:120,restHours:24,hype:1.3,pay:[35,140,450,1300,3500],opportunities:[op('sl-fight',.14),op('sl-collab',.08)]}),
        sm('novigrad','armour','starQuality','Have Fergus Graem fit your armour','have Fergus Graem fit your armour in Novigrad','pose',{minutes:90,restHours:72,cost:[60,250,1000,4000,12000]}),
   sm('novigrad','fistfight','fame','Win a fistfight for prize money','win a fistfight in Novigrad','stormoff',{minutes:60,restHours:24,followers:5000,pay:[30,120,400,1200,3000],opportunities:[op('sl-fight',.16),op('sl-showmatch',.08)]}),
   sm('novigrad','harbour','celebrity','Drink with the sailors at the harbour','drink with the sailors at Novigrad harbour','sitdown',{minutes:60,restHours:12,opportunities:[op('sl-trip',.12),op('sl-raid-train',.08),op('sl-rp-server',.05),op('vc-hang-out',.08)]}),
   sm('novigrad','square-with','celebrity','Walk through Novigrad with {with}','walk through Novigrad with {with}','flirt',{needs:'partner',minutes:60,restHours:24,opportunities:[op('vc-date',.12)]})]},
 {id:'kaermorhen',name:'Kaer Morhen',icon:'⚔️',color:'#6d6a63',at:[1780,180],like:'label',room:'fw-kaermorhen',
  blurb:'The witchers’ ruined keep in the Blue Mountains: the Gauntlet’s swinging pendulums, the cracked courtyard, the great hall with its one long table and Vesemir’s kitchen.',
  moves:[sm('kaermorhen','gauntlet','starQuality','Run the witcher obstacle course','run the witcher obstacle course','hype',{minutes:90,restHours:24,opportunities:[op('sl-speedrun',.12),op('sl-fight',.1)]}),
        sm('kaermorhen','stables','starQuality','Have Vesemir shoe your horse','have Vesemir shoe your horse at Kaer Morhen','rest',{minutes:30,restHours:24,cost:[5,15,50,150,400]}),
   sm('kaermorhen','spar','starQuality','Spar with Geralt of Rivia','spar with Geralt of Rivia','stormoff',{minutes:60,restHours:24,followers:25000,hype:1.5,opportunities:[op('sl-fight',.2),op('sl-creator-group',.06)]}),
   sm('kaermorhen','contract','fame','Hunt a griffin for the villages','hunt a griffin for the villages','stormoff',{minutes:180,restHours:48,followers:10000,hype:1.4,pay:[60,240,800,2400,6000],opportunities:[op('sl-fight',.14),op('sl-collab',.1)]}),
   sm('kaermorhen','winter-with','celebrity','Spend the winter with the witchers and {with}','spend the winter at Kaer Morhen with {with}','party',{needs:'friend',minutes:120,restHours:24,opportunities:[op('vc-hang-out',.15),op('sl-collab',.08)]})]},
 {id:'cairparavel',name:'Cair Paravel',icon:'🦁',color:'#d9a441',at:[420,1040],like:'events',room:'fw-cairparavel',
  blurb:'Narnia’s castle by the sea at the mouth of the Great River: the four thrones in the great hall, peacock feathers on the doors, mermaids singing in the bay below.',
  moves:[sm('cairparavel','court','celebrity','Speak for the fauns at the royal court','speak for the fauns at Cair Paravel','interview',{minutes:90,restHours:48,opportunities:[op('sl-talkshow',.12),op('sl-contract',.06),op('sl-platform-offer',.05)]}),
   sm('cairparavel','maps','starQuality','Study the Narnian roads with Doctor Cornelius','study the Narnian roads with Doctor Cornelius','interview',{minutes:90,restHours:24}),
   sm('cairparavel','lists','starQuality','Take a lesson in the lists from High King Peter','take a lesson in the lists from High King Peter','extra',{minutes:90,restHours:24}),
   sm('cairparavel','sail','fame','Sail with King Caspian','sail with King Caspian','entrance',{minutes:120,restHours:48,followers:50000,opportunities:[op('sl-trip',.15),op('sl-car',.08)]}),
   sm('cairparavel','archery','starQuality','Practise archery at Cair Paravel','practise archery at Cair Paravel','extra',{minutes:60,restHours:12,opportunities:[op('sl-showmatch',.14),op('sl-collab',.06)]})]},
 {id:'lanternwaste',name:'The Lantern Waste',icon:'🏮',color:'#cfe3ea',at:[200,900],like:'club',room:'fw-lanternwaste',
  blurb:'The snowy wood around the lamp-post, where Lucy first came through the wardrobe: Mr. Tumnus’s cave in the rocks, the beavers’ dam and the long path south to the Stone Table.',
  moves:[sm('lanternwaste','lamp-post','fame','Guide travellers through the snowy woods','guide travellers through the Lantern Waste','extra',{minutes:120,restHours:12,pay:[15,60,200,600,1500],opportunities:[op('sl-meetup',.12),op('vc-intro',.08)]}),
   sm('lanternwaste','provisions','celebrity','Pack Mrs. Beaver’s provisions for the road','pack Mrs. Beaver’s provisions for the road','sitdown',{minutes:60,restHours:72,cost:[10,40,150,500,1500]}),
   sm('lanternwaste','snowball','fame','Start a snowball fight','start a snowball fight','hype',{minutes:60,restHours:12,hype:1.3,opportunities:[op('sl-challenge',.14),op('sl-collab',.06)]}),
   sm('lanternwaste','tumnus','celebrity','Have tea with Mr. Tumnus','have tea with Mr. Tumnus','sitdown',{minutes:90,restHours:12,opportunities:[op('vc-intro',.1),op('vc-hang-out',.08)]}),
   sm('lanternwaste','stone-table','fame','Fight off the White Witch’s wolves','fight off the White Witch’s wolves','stormoff',{minutes:240,restHours:72,followers:25000,hype:1.5,opportunities:[op('sl-documentary',.1),op('sl-book',.06)]})]},
 {id:'mountdoom',name:'Mount Doom',icon:'🌋',color:'#8a2b1d',at:[1260,1000],like:'label',room:'fw-mountdoom',
  blurb:'Orodruin in the plateau of Gorgoroth: ash plains, the long road spiralling up the cone, and the Sammath Naur glowing red at the top. Few go. Fewer come back to tell it.',
  moves:[sm('mountdoom','ash-road','starQuality','Climb Mount Doom','climb Mount Doom','hype',{minutes:240,restHours:168,followers:1000000,hype:2,opportunities:[op('sl-documentary',.15),op('sl-frontpage',.12),op('sl-book',.1)]}),
   sm('mountdoom','sammath-naur','fame','Stand at the top of Mount Doom','stand at the top of Mount Doom','entrance',{minutes:120,restHours:504,followers:1000000,hype:2.4,opportunities:[op('sl-talkshow',.2),op('sl-contract',.12),op('sl-celeb-guest',.12)]})]},
];

const AIRPORT=(name,where)=>({jet:{name,blurb:`${where}: the private terminal, your jet on the apron with its leather club seats, lounge and bedroom suite, and flights to every other city.`}});
const LABEL=where=>({label:{name:'Universal Records',blurb:`Universal Records ${where}. Everyone passes through the lobby.`}});
const YACHT=where=>({yacht:{blurb:`The superyacht ${where}: a hot tub on the aft deck, a bar in the salon and a helipad on the bow.`}});

export const CITIES=[
 {id:'vicecity',name:'The Realms',unique:VICECITY,invites:[],places:{
  // Off the Realms' map (classic-vice.js POPSTAR_PLACES), named only so the world reads right wherever old text says them.
  arena:{name:'The Tourney Grounds',blurb:'The lists outside King’s Landing.'},
  label:{name:'The Citadel',blurb:'The maesters’ Citadel in Oldtown.'},
  studio:{name:'The Hall of Fire',blurb:'Rivendell’s singing hall.'},
  backlot:{name:'The Pelennor Fields',blurb:'The plain below Minas Tirith.'},
  jet:{name:'The Grey Havens',blurb:'Círdan’s harbour on the Gulf of Lune.'},
  club:{name:'The Chameleon',blurb:'Dandelion’s cabaret in Novigrad: Priscilla on the little stage, Gwent at the corner tables (played for fun, never for coin), wine from Toussaint and songs until dawn.'},
  events:{name:'The Tourney Grounds',blurb:'The lists outside the Mud Gate of King’s Landing: stands hung with every house’s banner, pavilions, the melee field and, every December, the Tourney of the Hand.'},
  home:{name:'Your room at The Prancing Pony',blurb:'A low room over the inn yard in Bree, with a bed that creaks, a window on the East Road and Barliman Butterbur forgetting your breakfast.'},
  court:{name:'The Small Council Chamber',blurb:'The chamber in the Red Keep where the small council hears charges, with the Hand at the head of the table.'},police:{name:'The Gold Cloaks’ Barracks',blurb:'The City Watch of King’s Landing at the Mud Gate, gold cloaks on every peg.'},
  yacht:{name:'Your ship at the Grey Havens',blurb:'A swan-prowed elven ship at Círdan’s harbour: white sails, a deck of pale wood and the open sea to the west.'}}},
 {id:'poppywood',name:'Poppywood',unique:[PIER,WELLNESS,LANTERN],invites:['broadway-lead','copacabana-show','kpop-collab'],places:{
  arena:{name:'Poppywood Bowl',blurb:'The big bowl in the hills: the main stage, the floor and backstage.'},
  ...LABEL('on the boulevard'),
  studio:{name:'Canyon Sound Studios',blurb:'The studios up the canyon road. Record singles and albums, shoot videos, push them up the charts.'},
  club:{name:'Nightingale',blurb:'The nightclub on the Strip. Make an entrance, take the VIP booth, shut it down.'},
  ...AIRPORT('Poppywood International','Poppywood International, out by the beach')}},
 {id:'seoul',name:'Seoul',unique:SEOUL,invites:['dome-tour','anime-theme','late-show'],places:{
  arena:{name:'KSPO Dome',blurb:'The Olympic Park arena: the stage, the floor, and lightsticks in every seat.'},
  ...LABEL('in its Gangnam tower'),
  studio:{name:'Seongsu Soundworks',blurb:'Brick warehouse studios in Seongsu. Record singles and albums, shoot videos, push them up the charts.'},
  club:{name:'Club Octave',blurb:'The nightclub in Hongdae, where the buskers end the night. Make an entrance, take the VIP booth, shut it down.'},
  events:{name:'Dongdaemun Design Plaza',blurb:'The silver curve of DDP: Seoul Fashion Week, the red carpet and a new event every hour.'},
  backlot:{name:'Sangam Media Lot',blurb:'The broadcasters\' lot in Sangam. Shoot music videos, film variety shows and dramas, make the cover.'},
  court:{name:'Seoul Central District Court'},police:{name:'Seoul PD'},
  ...AIRPORT('Incheon Airport','Incheon International Airport, out on the island'),...YACHT('on the Han by Yeouido')}},
 {id:'london',name:'London',unique:LONDON,invites:['couture-show','afrobeats-collab','broadway-lead'],places:{
  studio:{name:'Abbey Row Studios',blurb:'The most famous studio in the world, with the zebra crossing outside: the control room, the live room and a piano on a hundred hits.'},
  label:{name:'Universal Records',blurb:'Universal Records in the old power station by the river. Everyone passes through the lobby.'},
  club:{name:'The Vaults',blurb:'The nightclub in the railway arches up in Camden. Make an entrance, take the VIP booth, shut it down.'},
  events:{name:'Fashion Week',blurb:'The shows in a stone courtyard off the Strand: a black catwalk between the front-row benches, hair and makeup backstage and the photocall in the foyer.'},
  arena:{name:'Wembley Stadium'},court:{name:'The Old Bailey'},backlot:{name:'Thameside Studios',blurb:'The film lot west of the river. Shoot music videos, star in films and TV, make the cover.'},
  police:{name:'Scotland Yard',blurb:'The police station: the front desk, booking and three cells out back.'},
  ...YACHT('moored on the Thames by Tower Bridge'),...AIRPORT('Heathrow','Heathrow, west of the city')}},
 {id:'atlanta',name:'Atlanta',unique:ATLANTA,invites:['afrobeats-collab','funk-collab','late-show'],places:{
  arena:{name:'State Farm Arena',blurb:'Downtown\'s arena, next to the stadium: the main stage, the floor and backstage.'},
  ...LABEL('in its Midtown tower'),
  studio:{name:'Bankhead Sound',blurb:'The Westside studio where half the city\'s hits were cut. Record singles and albums, shoot videos.'},
  club:{name:'Club Opal',blurb:'The nightclub on Edgewood. Make an entrance, take the VIP booth, shut it down.'},
  events:{name:'The Fox Theatre',blurb:'The domed movie palace on Peachtree: the red carpet, the big screen and a premiere every week.'},
  backlot:{name:'Peachtree Film Studios',blurb:'The sound stages by the river, where half of Hollywood shoots now. Music videos, films and the cover.'},
  court:{name:'Fulton County Courthouse'},police:{name:'Atlanta PD'},
  ...AIRPORT('Hartsfield–Jackson','Hartsfield–Jackson, the busiest airport in the world'),...YACHT('moored at the lake marina')}},
 {id:'tokyo',name:'Tokyo',unique:TOKYO,invites:['music-show-win','kpop-collab','couture-show'],places:{
  arena:{name:'Tokyo Dome',blurb:'The Big Egg: the main stage, fifty thousand seats and backstage.'},
  ...LABEL('in its Roppongi tower'),
  studio:{name:'Studio Sakura',blurb:'The studios in Ikebukuro. Record singles and albums, shoot videos, push them up the Oricon charts.'},
  club:{name:'Sonar',blurb:'The nightclub by the scramble crossing. Make an entrance, take the VIP booth, shut it down.'},
  events:{name:'Tokyo International Forum',blurb:'The glass hall in Yūrakuchō: the red carpet, the big screen and a new theme every hour.'},
  backlot:{name:'Odaiba TV Lot',blurb:'The TV studios on the bay. Shoot music videos, variety shows and dramas, make the cover.'},
  court:{name:'Tokyo District Court'},police:{name:'Tokyo Metro PD'},
  ...AIRPORT('Haneda','Haneda, the airport on the bay'),...YACHT('moored in Tokyo Bay off Odaiba')}},
 {id:'paris',name:'Paris',unique:PARIS,invites:['westend-lead','afrobeats-collab','late-show'],places:{
  arena:{name:'Accor Arena',blurb:'The grass-walled arena at Bercy: the main stage, the floor and backstage.'},
  label:{name:'Universal Records',blurb:'Universal Records on the boulevards behind the opera house. Everyone passes through the lobby.'},
  studio:{name:'Studio Pigalle',blurb:'The studios under the Pigalle rooftops. Record singles and albums, shoot videos, push them up the charts.'},
  club:{name:'Le Faubourg',blurb:'The nightclub off the Rue du Faubourg Saint-Honoré. Make an entrance, take the VIP booth, shut it down.'},
  events:{name:'Grand Palais',blurb:'The glass-roofed palace off the Champs-Élysées: Paris Fashion Week, the red carpet and a new event every hour.'},
  backlot:{name:'La Plaine Studios',blurb:'The film and TV stages north of the city. Shoot music videos, star in films, make the cover.'},
  court:{name:'Palais de Justice'},police:{name:'Préfecture de Police'},
  ...YACHT('moored on the Seine below the Eiffel Tower'),...AIRPORT('Charles de Gaulle','Charles de Gaulle, north of the city')}},
 {id:'lagos',name:'Lagos',unique:LAGOS,invites:['trap-feature','radio-session','copacabana-show'],places:{
  arena:{name:'National Stadium, Surulere',blurb:'The big stadium on the mainland: the stage on the pitch, the stands and backstage.'},
  ...LABEL('in its tower on the Marina'),
  studio:{name:'Yaba Soundhouse',blurb:'The studios in Yaba. Record singles and albums, shoot videos, push them up the charts.'},
  club:{name:'Club Eko',blurb:'The nightclub on Victoria Island. Make an entrance, take the VIP booth, shut it down.'},
  events:{name:'National Theatre',blurb:'The domed theatre at Iganmu: the red carpet, the big screen and a premiere every week.'},
  backlot:{name:'Nollywood Lot',blurb:'The film lot out on Lekki. Shoot music videos, star in Nollywood films, make the cover.'},
  court:{name:'Lagos High Court'},police:{name:'Lagos PD'},
  ...AIRPORT('Murtala Muhammed Airport','Murtala Muhammed International Airport, up in Ikeja'),...YACHT('moored in the lagoon off Apapa')}},
 {id:'rio',name:'Rio de Janeiro',unique:RIO,invites:['park-festival','couture-show','afrobeats-collab'],places:{
  arena:{name:'Maracanã',blurb:'The great football stadium: the stage on the pitch, the stands and backstage.'},
  ...LABEL('in its tower downtown'),
  studio:{name:'Estúdio Maré',blurb:'The studios in Botafogo. Record singles and albums, shoot videos, push them up the charts.'},
  club:{name:'Arcos',blurb:'The nightclub under the Lapa arches. Make an entrance, take the VIP booth, shut it down.'},
  events:{name:'Sambadrome',blurb:'The parade avenue between the grandstands: the red carpet, the big screen, and Carnival every February.'},
  backlot:{name:'Estúdios do Rio',blurb:'The telenovela lot. Shoot music videos, star in novelas, make the cover.'},
  court:{name:'Palácio da Justiça'},police:{name:'Rio PD'},
  ...AIRPORT('Galeão','Galeão, the international airport on the bay'),...YACHT('anchored off Copacabana')}},
 {id:'newyork',name:'New York',unique:NEWYORK,invites:['westend-lead','trap-feature','couture-show'],places:{
  arena:{name:'Madison Square Garden',blurb:'The Garden, over Penn Station: the main stage, the floor and backstage.'},
  ...LABEL('in its Midtown tower'),
  studio:{name:'Hudson Sound',blurb:'The studio by the Hudson piers in Chelsea. Record singles and albums, shoot videos, push them up the charts.'},
  club:{name:'Halcyon',blurb:'The nightclub in Tribeca. Make an entrance, take the VIP booth, shut it down.'},
  events:{name:'The Met',blurb:'The museum steps on Fifth Avenue: the red carpet, the big screen and the biggest gala of the year.'},
  backlot:{name:'Queens Studio Lot',blurb:'The sound stages in Queens where the late-night shows tape. Music videos, TV and the cover.'},
  court:{name:'Manhattan Criminal Court'},
  police:{name:'NYPD',blurb:'The Midtown precinct house: the front desk, booking and three cells out back.'},
  ...AIRPORT('JFK','JFK, out in Queens'),...YACHT('moored on the Hudson')}},
];
// Streamer Life's other cities (stream-cities/): each brings its own places and opportunities, and keeps only the shared
// places it names (POPSTAR_PLACES and its own `hide` list stay off there, classic-star.js placesHere).
for(const c of STREAM_CITIES){
 const taken=new Set(CITIES.flatMap(x=>(x.unique||[]).map(p=>p.id)));
 for(const p of c.unique)if(taken.has(p.id))throw new Error(`${c.id}: place id ${p.id} is already used by another city`);
 CITIES.push({id:c.id,name:c.name,region:c.region,unique:c.unique,invites:[],places:c.places,stream:true});
}
/** The other streamer cities' own opportunities (read with Miami's, classic-star.js). */
export const STREAM_OPPORTUNITIES=STREAM_CITIES.flatMap(c=>c.opportunities);
// Vice City is home: a new career starts there, and its text keeps its own names.
export const DEFAULT_CITY='vicecity';
// The Lantern is on the map, so Career Paths can ask for its open mic, tips, demos and acoustic night.
featureOn('lantern');
const BY_ID=new Map(CITIES.map(c=>[c.id,c]));
export const city=id=>BY_ID.get(id)||BY_ID.get(DEFAULT_CITY);
/** The city the player is in now. */
export const cityOf=s=>city(s?.star?.city);
/** A 2.5 place as it is in a city: the city's own name and blurb for it, if it has them. */
export const placeIn=(cityId,p)=>p&&{...p,...(city(cityId).places[p.id]||{})};
// 2.5's text names its label, studio, club and jet (Peach Records, Starlight Studios, Velour, the Skylark). Each city
// has its own, so text is read in a city before it's shown.
// The Grand Hall, the Concert Arena, the Backlot, the County Courthouse and Poppywood PD are Poppywood's names too:
// in New York the red carpet is at The Met, so "arriving together at the Grand Hall" reads "at the Met" there.
const OLD_NAMES=[[/Peach Records/g,'label'],[/Starlight Studios/g,'studio'],[/\bVelour\b/g,'club'],[/\b(the )?Skylark\b/g,'jet'],
 [/\b([Tt]he )?Grand Hall\b/g,'events'],[/\b([Tt]he )?Concert Arena\b/g,'arena'],[/\b([Tt]he )?Backlot\b(?! [a-z])/g,'backlot'],
 [/\b([Tt]he )?County Courthouse\b/g,'court'],[/\bPoppywood PD\b/g,'police']];
// Names that take "the" in a sentence though they don't start with it: "at the Grand Palais", "at the Sambadrome".
const TAKES_THE=new Set(['Dade County Courthouse','Grand Palais','Sambadrome','National Theatre','Tokyo International Forum','Maracanã','Palais de Justice','Préfecture de Police','Nollywood Lot','Queens Studio Lot','Sangam Media Lot','Odaiba TV Lot']);
/** A city's name for a place, read where 2.5's name stood: "the Grand Hall" → "the Met" / "the Grand Palais" / "Fashion Week". */
function swapName(name,article){
 if(!article)return name;
 const cap=article[0]==='T';
 if(/^The /.test(name))return (cap?'The ':'the ')+name.slice(4);
 return TAKES_THE.has(name)?article+name:name;
}
/** Text with 2.5's place names swapped for the city's own: "a party at Velour" is "a party at Le Faubourg" in Paris. */
export function cityText(cityId,text){
 if(typeof text!=='string'||!text)return text;
 const c=city(cityId);
 const swapped=OLD_NAMES.reduce((t,[re,id])=>{const name=c.places[id]?.name;return name?t.replace(re,(m,article)=>swapName(name,article)):t;},text);
 // 2.5's hometown, in another city's text, is that city: the children's hospital gala is New York's in New York.
 const out=c.id==='poppywood'?swapped:swapped.replace(/\bPoppywood\b/g,c.name);
 // A streamer city's own words for Miami wording ("the diner" → its late-night spot).
 const sc=c.stream&&STREAM_CITIES.find(x=>x.id===c.id);
 return sc?sc.swaps.reduce((t,[re,to])=>t.replace(re,to),out):out;
}

// ---------- unique places ----------
/** Every city's own places, each knowing its city, with x and y set to its pin. */
export const UNIQUE_PLACES=CITIES.flatMap(c=>(c.unique||[]).map(p=>({...p,city:c.id,x:p.at[0],y:p.at[1]})));
const UNIQUE=new Map(UNIQUE_PLACES.map(p=>[p.id,p]));
export const uniquePlace=id=>UNIQUE.get(id)||null;
/** The 2.5 place a place borrows its scenes, people and arrival from: itself for the eleven shared ones. */
export const baseOf=id=>UNIQUE.get(id)?.like||id;
/** The close-up scene a unique place's actions play in instead of its base place's, if it has one. */
export const roomOf=id=>UNIQUE.get(id)?.room||null;
export const CITY_MOVES=UNIQUE_PLACES.flatMap(p=>p.moves);
/** A place where nothing you do is seen: no calls from it, nobody walks up, no famous faces in the room. */
export const isPrivate=id=>!!UNIQUE.get(id)?.private;
/** Is this place in that city? The eleven shared places are in every city. */
export const placeInCity=(cityId,id)=>{const u=UNIQUE.get(id);return u?u.city===cityId:true;};

/** Fly to another city. Places, people and opportunities keep their ids, so nothing else changes. */
export function flyTo(s,id){
 if(!BY_ID.has(id))throw new Error('That city is not on the map yet.');
 s.star=s.star||{};
 if((s.star.city||DEFAULT_CITY)===id)throw new Error(`You're already in ${city(id).name}.`);
 s.star.city=id;
 return {city:id,name:city(id).name};
}
