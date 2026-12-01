// Streamer Life's own actions and opportunities. Every action here is a stream: classic-stream.js turns it into viewers,
// followers, clips and tips on your main platform. Same shapes as classic-cities.js's opp() and move(), so
// classic-star.js reads them like any others. They belong to Miami (internal city id 'vicecity').
// The stats stay the three: fame, celebrity and starQuality. Opportunities have five versions, D (small) to S (the
// biggest in the city), and you get the one that matches your level.
// Actions can open later: `followers` is the follower count that opens one, and `ev` ties an action to an event that
// runs at that place for a few weeks once you cross its milestone (classic-stream.js STREAM_EVENTS).
// The actions at Miami's own places are in classic-cities.js; the ones here are at the places every city has
// (home, the club, the Arsht Center, the yacht, the police station, the courthouse) plus every event's actions.
// Miami's people (classic-data/vice-people.js) join the celebrity roster here, and each opportunity's contacts are
// the people who call with it.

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
function move(place,key,stat,name,seen,kit,{needs='',opportunities=[],restHours=24,minutes=90,cost=[0,0,0,0,0],pay=[0,0,0,0,0],followers=0,ev='',hype=0}={}){
 return {id:`vc.${place}.${key}`,city:VICE_CITY,place,stat,name,seen,kit,needs,opportunities,restHours,minutes,cost,pay,
  ...(followers?{followers}:{}),...(ev?{ev}:{}),...(hype?{hype}:{})};
}
const o=(id,chance)=>({id,chance});

// ---------- actions at the places every city has ----------
export const VICE_MOVES=[
 // Your apartment: the setup
 move('home','just-chatting','celebrity','Go live from your bedroom and just talk to chat','go live and just chat','sitdown',{minutes:120,restHours:10,opportunities:[o('sl-guest',.12),o('sl-collab',.1),o('sl-raid-train',.06),o('vc-hang-out',.06)]}),
 move('home','react','fame','React to the internet’s worst videos live','react to videos with chat','interview',{minutes:90,restHours:10,opportunities:[o('sl-podcast',.1),o('sl-collab',.1)]}),
 move('home','cook','starQuality','Cook a three-course meal on stream and burn all three','cook on stream','extra',{minutes:90,restHours:12,cost:[20,60,200,600,1500],opportunities:[o('sl-brand',.1),o('vc-hang-out',.06)]}),
 move('home','game-night','starQuality','Grind ranked until 4 AM with chat backseating','grind ranked all night','sitdown',{minutes:180,restHours:12,opportunities:[o('sl-showmatch',.12),o('sl-collab',.08),o('sl-early-access',.06),o('sl-speedrun',.05),o('sl-rp-server',.05)]}),
 move('home','duo-stream','celebrity','Duo stream with {with} from your couch','duo stream with {with}','party',{needs:'friend',minutes:120,restHours:12,opportunities:[o('sl-collab',.15),o('vc-hang-out',.12)]}),
 move('home','24-hour','fame','Stream for 24 hours straight','stream for 24 hours straight','hype',{minutes:300,restHours:72,followers:1000,opportunities:[o('sl-brand',.15),o('sl-guest',.12),o('sl-frontpage',.08),o('sl-charity',.08)]}),
 move('home','sleep-stream','celebrity','Fall asleep on stream and let chat watch','fall asleep on stream','rest',{minutes:240,restHours:24,followers:5000,opportunities:[o('sl-collab',.08)]}),
 move('home','unboxing','fame','Open the PR packages brands keep sending you','open your PR packages live','pose',{minutes:60,restHours:24,followers:25000,opportunities:[o('sl-brand',.2),o('sl-merch',.1),o('sl-early-access',.08),o('sl-adread',.05)]}),
 // The club: Club Space (nightlife IRL)
 move('club','club-irl','celebrity','Stream your night out at the club, phone in hand','stream your night out','party',{restHours:12,cost:[50,300,1500,6000,20000],opportunities:[o('sl-house-party',.15),o('vc-date',.08),o('vc-hang-out',.1)]}),
 move('club','dj-booth','fame','Talk your way into the DJ booth on camera','get into the DJ booth on camera','hype',{minutes:30,restHours:10,opportunities:[o('sl-celeb-guest',.08),o('sl-house-party',.1)]}),
 move('club','dance-off','starQuality','Start a dance-off in the middle of the floor','start a dance-off','dance',{restHours:10,opportunities:[o('sl-challenge',.12),o('vc-date',.08)]}),
 move('club','vip-table','celebrity','Get a VIP table and bring chat along','take a VIP table with chat watching','party',{needs:'entourage',restHours:12,cost:[400,2500,12000,40000,120000],followers:10000,opportunities:[o('sl-celeb-guest',.15),o('sl-brand',.1)]}),
 move('club','dance-with','celebrity','Dance with {with} on stream','dance with {with} on stream','dance',{needs:'partner',restHours:10,opportunities:[o('vc-hang-out',.15),o('sl-house-party',.1)]}),
 // The Arsht Center (theatre, galas and award nights)
 move('events','premiere','celebrity','Stream the red carpet at a film premiere','stream a premiere red carpet','entrance',{restHours:24,followers:5000,opportunities:[o('sl-talkshow',.12),o('sl-celeb-guest',.1),o('sl-documentary',.06),o('sl-reality',.05)]}),
 move('events','charity-gala','starQuality','Host a charity gala stream in a borrowed suit','host a charity gala stream','present',{cost:[300,2000,9000,30000,90000],followers:50000,opportunities:[o('sl-charity',.2),o('vc-intro',.1)]}),
 move('events','watch-party','fame','Rent the Arsht Center for a watch party with five hundred fans','throw a watch party at the Arsht Center','party',{minutes:180,restHours:48,cost:[1000,5000,20000,60000,150000],followers:100000,opportunities:[o('sl-meetup',.15),o('sl-brand',.12)]}),
 // The yacht (late game)
 move('yacht','yacht-stream','celebrity','Stream a day on the yacht with the whole crew','stream a yacht day','party',{needs:'entourage',restHours:24,cost:[2000,8000,30000,90000,240000],followers:250000,opportunities:[o('sl-house-party',.15),o('sl-brand',.12)]}),
 move('yacht','jet-ski','starQuality','Race jet skis around the yacht live','race jet skis off the yacht','hype',{minutes:60,restHours:16,followers:250000,opportunities:[o('sl-challenge',.15)]}),
 // Police station
 move('police','explain','starQuality','Explain to an officer, live, why you were on the roof','explain yourself to an officer on stream','interview',{minutes:45,restHours:24,hype:1.6,opportunities:[o('sl-podcast',.12),o('sl-talkshow',.06)]}),
 move('police','pick-up','celebrity','Pick up {with} after they got kicked out of the mall','pick up {with} from the station','sitdown',{needs:'friend',minutes:60,opportunities:[o('vc-hang-out',.15)]}),
 // Courthouse
 move('court','jury-duty','fame','Get called for jury duty and vlog the waiting room','vlog jury duty','sitdown',{minutes:120,restHours:48,opportunities:[o('sl-podcast',.1)]}),
 move('court','steps','fame','Talk to chat on the courthouse steps after a copyright hearing','talk to chat on the courthouse steps','interview',{minutes:45,restHours:24,followers:100000,opportunities:[o('sl-talkshow',.12)]}),

 // ---------- event actions (only while the event is on) ----------
 // Ultra Music Festival at Bayfront Park (1K)
 move('bayfront','eat-everything','fame','Eat something from every food stall at the festival','eat your way through the festival','extra',{ev:'nightmarket',minutes:120,restHours:24,cost:[30,100,300,900,2000],opportunities:[o('sl-collab',.15),o('sl-brand',.1)]}),
 move('bayfront','ride-cam','starQuality','Dance in front of the main stage with a camera strapped to your head','dance at the main stage on stream','hype',{ev:'nightmarket',minutes:45,restHours:24,opportunities:[o('sl-challenge',.15)]}),
 // TwitchCon at the Knight Center (10K)
 move('knightcenter','show-floor','fame','Stream the TwitchCon show floor and play every demo','stream the TwitchCon show floor','present',{ev:'twitchcon',minutes:180,restHours:24,opportunities:[o('sl-showmatch',.2),o('sl-brand',.12),o('sl-early-access',.12),o('sl-speedrun',.08)]}),
 move('knightcenter','booth-meet','celebrity','Meet your fans at a booth they made for you','meet fans at TwitchCon','pose',{ev:'twitchcon',minutes:120,restHours:24,opportunities:[o('sl-meetup',.15),o('sl-merch',.1)]}),
 move('knightcenter','crash-panel','celebrity','Sneak your camera into a sold-out panel','crash a TwitchCon panel','stormoff',{ev:'twitchcon',minutes:60,restHours:24,opportunities:[o('sl-podcast',.12),o('sl-collab',.1),o('sl-creator-group',.06)]}),
 // Misfits Boxing Fight Night at loanDepot park (50K)
 move('loandepot','weigh-in','fame','Stare down your opponent at the weigh-in, live','stare down your opponent at the weigh-in','stormoff',{ev:'fightnight',minutes:60,restHours:24,opportunities:[o('sl-fight',.25)]}),
 move('loandepot','ringside','celebrity','Stream from ringside and lose your mind at every punch','stream from ringside','hype',{ev:'fightnight',minutes:120,restHours:24,opportunities:[o('sl-celeb-guest',.12),o('sl-collab',.1)]}),
 // Sidemen Charity Match on Crandon Park Beach (100K)
 move('crandon','play-match','starQuality','Play ninety minutes in the charity match with a chest cam on','play in the charity match','hype',{ev:'charitymatch',minutes:120,restHours:24,opportunities:[o('sl-football',.2),o('sl-charity',.12)]}),
 move('crandon','celebrate','celebrity','Score and do your celebration in front of the whole internet','do your goal celebration','entrance',{ev:'charitymatch',minutes:30,restHours:24,opportunities:[o('sl-brand',.15),o('sl-talkshow',.08)]}),
 // Cleetus and Cars at the speedway (250K)
 move('speedway','test-drive','starQuality','Make a drag pass in a hypercar with chat picking the tune','make a drag pass in a hypercar','hype',{ev:'carshow',minutes:60,restHours:24,opportunities:[o('sl-car',.25)]}),
 move('speedway','buy-live','fame','Buy a supercar in the pits live and let chat pick the colour','buy a supercar live','entrance',{ev:'carshow',minutes:60,restHours:72,cost:[20000,60000,150000,300000,600000],opportunities:[o('sl-car',.15),o('sl-brand',.12)]}),
 // The World IRL Tour (500K)
 move('mia','flight-stream','celebrity','Stream the whole overseas flight','stream the flight','sitdown',{ev:'worldtour',minutes:240,restHours:24,opportunities:[o('sl-trip',.2)]}),
 move('mia','arrival','fame','Land and get swarmed by fans at the arrivals gate','get swarmed at arrivals','entrance',{ev:'worldtour',minutes:60,restHours:24,hype:1.8,opportunities:[o('sl-meetup',.15),o('sl-celeb-guest',.1)]}),
 // The Streamer Awards (1M, every December)
 move('events','gold-carpet','celebrity','Stream the red carpet and interview everyone who walks it','stream the red carpet','entrance',{ev:'awards',minutes:90,restHours:12,opportunities:[o('sl-talkshow',.15),o('sl-celeb-guest',.12)]}),
 move('events','front-row','fame','Sneak your camera into the front row and react to every category','react live from the front row','hype',{ev:'awards',minutes:120,restHours:12,opportunities:[o('sl-podcast',.15)]}),
 move('events','crash-stage','celebrity','Run on stage during Kai Cenat’s acceptance speech','crash the stage','stormoff',{ev:'awards',minutes:30,restHours:24,hype:2,opportunities:[o('sl-talkshow',.2),o('sl-collab',.12),o('sl-documentary',.08)]}),
 move('events','afterparty','celebrity','Stream the afterparty until security takes your phone','stream the afterparty','party',{ev:'awards',minutes:150,restHours:12,opportunities:[o('sl-house-party',.2),o('vc-date',.1)]}),
];

// ---------- opportunities ----------
export const VICE_OPPORTUNITIES=[
 // ---- people (dates, nights out, introductions) ----
 opp('vc-hang-out','club','celebrity',{blurb:'One of your people wants a night out.',kit:'party',call:'hangout',minutes:120,
  names:['{who} wants late-night croquetas at Versailles','{who} wants you at Bird Bowl for Friday cosmic bowling','{who} has two tickets to the Heat at Kaseya Center','{who} wants you at their table at Club Space','{who} wants you on their yacht off Star Island this weekend'],
  did:()=>'It turns into a long night with too many stories. Half of it ended up on stream anyway.'}),
 opp('vc-date','club','starQuality',{blurb:'A date, if you want one.',kit:'flirt',call:'date',minutes:150,
  names:['{who} wants cafecito at the Versailles ventanita','{who} wants a picnic in Bayfront Park','{who} wants to go dancing at Club Space','{who} wants a sunset walk through the Vizcaya gardens','{who} wants a weekend in Key West, cameras off'],
  did:()=>'You kept the camera off for once. Chat is already shipping you two.'}),
 opp('vc-intro','birdbowl','celebrity',{blurb:'An introduction worth making.',kit:'interview',call:'intro',minutes:90,
  names:['{who} wants you to meet {who2} at Bird Bowl','{who} wants you to meet {who2} at E11EVEN','{who} wants you to meet {who2} over stone crabs at Joe’s','{who} wants you to meet {who2} at the Grove House','{who} wants you to meet {who2} on a yacht off Fisher Island'],
  did:()=>'A handshake, a long talk, a follow back. You have a new name in your phone.'}),
 // ---- streaming ----
 opp('sl-collab','edgewater','celebrity',{blurb:'A streamer wants to collab.',caller:'a streamer',kit:'party',minutes:120,
  names:['Duo stream with {caller|Noah Blake} after a raid','Co-stream NBA 2K launch night with {caller|Duke Dennis}','Join {caller|Ludwig}’s four-person chess boxing stream','Headline a collab with {caller|Pokimane}','Co-stream a whole weekend with {caller|Kai Cenat}'],
  cash:[0,200,1500,8000,30000],leadsTo:[o('sl-guest',.15),o('sl-house-party',.1)],contactLine:'Our chats would love each other. Let’s do something.',
  did:()=>'Two chats, one stream. Your follower count climbed the whole time.'}),
 opp('sl-guest','grovehouse','fame',{blurb:'A guest spot on another channel.',caller:'a streamer',kit:'interview',minutes:90,
  names:['Guest on {caller|Priya Dev}’s late-night stream','Guest on {caller|Valkyrae}’s Just Chatting show','Guest on a Grove House stream with {caller|Fanum}','Sit on the couch for {caller|Kai Cenat}’s subathon','Be the surprise guest on {caller|IShowSpeed}’s birthday stream'],
  cash:[0,0,1000,5000,20000],leadsTo:[o('sl-collab',.15),o('sl-podcast',.1)],contactLine:'Pull up. Chat keeps asking for you.',
  did:()=>'You only meant to stay an hour. Their chat followed you home.'}),
 opp('sl-podcast','worldcenter','fame',{blurb:'A podcast wants you on.',caller:'a podcast booker',kit:'interview',minutes:90,
  names:['Clip King’s two-mic podcast above a Bird Road vape shop','Alix Earle’s Hot Mess podcast','Drink Champs at their Miami studio','Impaulsive in front of a studio audience','The Joe Rogan Experience in Austin'],
  cash:[0,300,2000,10000,40000],leadsTo:[o('sl-talkshow',.12),o('sl-brand',.1)],contactLine:'Three hours, no edits. Tell the story.',
  did:()=>'Three hours of stories. The clips are already everywhere.'}),
 opp('sl-brand','worldcenter','fame',{blurb:'A brand wants a sponsored stream.',caller:'a brand manager',kit:'present',minutes:60,
  names:['Pollo Tropical sponsors one stream','Secretlab sends a chair and a cheque','G Fuel sponsors a month of streams','Samsung builds a Galaxy campaign around you','Nike makes you the face of a campaign'],
  cash:[200,1500,9000,45000,180000],leadsTo:[o('sl-merch',.12),o('sl-contract',.06)],contactLine:'We love what you do. Mention us twice an hour?',
  did:()=>'You read the ad, chat spammed the emote, and the money cleared by morning.'}),
 opp('sl-contract','worldcenter','starQuality',{blurb:'A platform wants to sign you.',caller:'a platform partnerships manager',kit:'deal',minutes:90,
  names:['A Twitch Partner badge and a 70/30 split','A YouTube signing bonus to stream there first','A one-year Twitch exclusive','A multi-year YouTube exclusive','The biggest Twitch contract ever signed'],
  cash:[1000,8000,50000,250000,1000000],leadsTo:[o('sl-brand',.12),o('sl-talkshow',.08)],contactLine:'We think you belong here. Let’s talk numbers.',
  did:()=>'You signed. The announcement clip has more views than anything you’ve ever posted.'}),
 opp('sl-meetup','bayfront','celebrity',{blurb:'Fans want a meetup.',caller:'a meetup organiser',kit:'pose',minutes:120,
  names:['Meet twenty fans at the Versailles ventanita','A meet and greet by the Bayfront Park fountain','A pop-up under the Worldcenter screens','A sold-out fan event at the Knight Center','A meetup so big the city closes Ocean Drive'],
  cash:[0,500,3000,15000,60000],leadsTo:[o('sl-merch',.12),o('sl-charity',.08)],contactLine:'They’ve been asking for months. Let’s give them a day.',
  did:()=>'Hugs, selfies, signed foreheads. The crowd was on every stream in the city.'}),
 opp('sl-charity','events','starQuality',{blurb:'A charity wants a fundraiser stream.',caller:'a charity fundraiser',kit:'present',minutes:180,
  names:['A bake-sale stream for the Miami-Dade Animal Shelter','A 12-hour fundraiser for St. Jude','A charity marathon with Pokimane, Ludwig and QTCinderella','A record-breaking fundraiser for Feeding South Florida','Host a global telethon for UNICEF'],
  cash:[0,0,0,0,0],leadsTo:[o('sl-talkshow',.1),o('sl-meetup',.1)],contactLine:'Every dollar matters. Your chat could change lives.',
  did:()=>'You hit the goal, then doubled it. Chat cried. You cried.'}),
 opp('sl-celeb-guest','grovehouse','celebrity',{blurb:'A celebrity wants to come on your stream.',caller:'a celebrity’s manager',kit:'party',minutes:90,
  names:['DJ Rico Vega from Power 96 pulls up','Coco Lux wants a segment','Noah Lyles wants to race you in a game','Camila Cabello wants to promote her album on your stream','Beyoncé wants your couch'],
  cash:[0,0,0,0,0],leadsTo:[o('sl-talkshow',.12),o('sl-collab',.1)],contactLine:'They’re a big fan. Can they come through?',
  did:()=>'Your chat went quiet for one second, then lost its mind.'}),
 opp('sl-fight','gym','starQuality',{blurb:'A promoter wants you in the ring.',caller:'a fight promoter',kit:'stormoff',minutes:150,
  names:['Spar on stream at the 5th Street Gym','An undercard bout on a Misfits Boxing card','The co-main event against Jynxzi','The main event at loanDepot park','A pay-per-view against Jake Paul'],
  cash:[500,5000,30000,150000,600000],leadsTo:[o('sl-brand',.12),o('sl-talkshow',.1)],contactLine:'The internet wants to see it. Name your weight.',
  did:()=>'Win or lose, nobody streamed anything else that night.'}),
 opp('sl-football','crandon','starQuality',{blurb:'There’s a match with your name on it.',caller:'a match organiser',kit:'hype',minutes:120,
  names:['Five-a-side with chat on the sand at Lummus Park','A streamer street match in Wynwood','ChrisMD’s creator team against ex-Inter Miami pros','Captain the creator side at the charity match at Chase Stadium','Walk out at Chase Stadium with Inter Miami'],
  cash:[0,500,3000,15000,60000],leadsTo:[o('sl-celeb-guest',.1),o('sl-brand',.1)],contactLine:'We need a striker who can draw a crowd.',
  did:()=>'You hit one shot clean, and that clip will outlive everyone.'}),
 opp('sl-trip','mia','fame',{blurb:'An IRL trip is on the table.',caller:'your travel manager',kit:'entrance',minutes:240,
  names:['A road trip down the Overseas Highway to Key West','A weekend IRL at the Orlando theme parks','A week of IRL streams in Tokyo','An IRL tour from London to Rome','A world tour on a chartered Gulfstream with a camera crew'],
  cash:[0,0,2000,10000,40000],cost:[100,800,4000,15000,40000],leadsTo:[o('sl-meetup',.12),o('sl-collab',.1)],contactLine:'New city, new chat. Pack light.',
  did:()=>'Every street you walked filled up behind you. The clips crossed every language.'}),
 opp('sl-showmatch','birdbowl','starQuality',{blurb:'There’s a tournament spot open.',caller:'a tournament organiser',kit:'sitdown',minutes:180,
  names:['A Bird Bowl Friday bracket','A Fortnite creator showmatch online with Tfue','A $50,000 Rocket League tournament at the Miami Beach Convention Center','Captain a team at the TwitchCon showmatch','The creator showmatch before the League of Legends Worlds final'],
  cash:[100,1000,6000,30000,120000],leadsTo:[o('sl-collab',.12),o('sl-brand',.08)],contactLine:'We need a name on the bracket. Bring your best.',
  did:()=>'Close games, loud chat. Someone made an edit of your best play in minutes.'}),
 opp('sl-talkshow','events','celebrity',{blurb:'A TV show wants you.',caller:'a TV booker',kit:'interview',minutes:90,
  names:['A segment on WPLG Local 10’s morning news','A guest spot on Univision’s Despierta América','A seat on the Tonight Show couch','A prime-time interview on 60 Minutes','Guest-host Jimmy Kimmel Live! for one night'],
  cash:[0,1000,5000,20000,80000],leadsTo:[o('sl-brand',.12),o('sl-podcast',.1)],contactLine:'Old media wants a piece. Show them how it’s done.',
  did:()=>'Your mum finally understands what you do for a living.'}),
 opp('sl-merch','designdistrict','fame',{blurb:'A merch deal is on the table.',caller:'a merch designer',kit:'pose',minutes:90,
  names:['Print fifty catchphrase shirts at Calle Ocho Tees','A hoodie drop with Jay Styles','A Fanatics merch line that sells out in an hour','A capsule with Kith','Your own clothing line in Bloomingdale’s at Aventura Mall'],
  cash:[300,2500,15000,70000,250000],leadsTo:[o('sl-meetup',.1),o('sl-brand',.1)],contactLine:'Your chat would wear this. Let’s print it.',
  did:()=>'Sold out before the stream ended. Chat wants a restock.'}),
 opp('sl-car','speedway','starQuality',{blurb:'A car is in it for you.',caller:'a car brand’s marketing manager',kit:'entrance',minutes:90,
  names:['Wrap your old Honda Civic in your logo','Braman Motors lends you a Porsche 911 for a week','Build a Mustang for a Homestead-Miami Speedway track day with Cleetus McFarland','Lamborghini gives you a Revuelto for content','A one-of-one Pagani built around your channel'],
  cash:[0,0,5000,25000,100000],leadsTo:[o('sl-brand',.12)],contactLine:'Drive it, film it, keep it if chat loves it.',
  did:()=>'Engine noises, chat spam and a reveal everyone clipped.'}),
 opp('sl-house-party','grovehouse','celebrity',{blurb:'There’s a party at the Grove House.',caller:'a content house manager',kit:'party',minutes:150,
  names:['A small party in Noah Blake’s Brickell apartment','A Grove House pool party','A rooftop party at Sugar in Brickell with half the city’s streamers','The Grove House anniversary party','The Streamer Awards afterparty everyone streams from at once'],
  cost:[0,100,500,2000,0],leadsTo:[o('sl-collab',.15),o('vc-intro',.1)],contactLine:'Come through. Bring your camera. Or don’t.',
  did:()=>'Five streams pointed at one pool. You were in all of them.'}),
 opp('sl-challenge','metromover','fame',{blurb:'A dare, live on stream.',caller:'a creator',kit:'hype',minutes:60,
  names:['Eat a Carolina Reaper on the Metromover','Race Noah Lyles round Bayfront Park','Swim across the Venetian Pool in jeans','Spend 24 hours in a glass box under the Worldcenter screens','Ride the Metromover for 24 hours straight'],
  cash:[0,300,2000,10000,40000],leadsTo:[o('sl-collab',.12),o('sl-brand',.08)],contactLine:'Dare you. Chat already says you will.',
  did:()=>'You did it. You regret some of it. The clip is everywhere.'}),
 // ---- sponsors ----
 opp('sl-early-access','worldcenter','fame',{blurb:'A game publisher wants you on their new game.',caller:'a game publisher’s community manager',kit:'present',minutes:120,
  names:['Devolver Digital sends early keys to its next indie','Annapurna Interactive gives you a first look at its new release','Activision’s early-access weekend for the next Call of Duty','Nintendo’s reveal stream for its biggest game of the year','Rockstar lets you play its next game before anyone else'],
  cash:[150,1000,6000,30000,120000],leadsTo:[o('sl-showmatch',.12),o('sl-brand',.08)],contactLine:'You play it first, on stream, before anyone else. A few rules apply.',
  did:()=>'You played it before anyone else. Chat had a hundred questions and you answered every one.'}),
 opp('sl-adread','worldcenter','fame',{blurb:'The sponsor everyone skips wants an ad read.',caller:'an influencer agency’s account manager',kit:'deal',minutes:60,
  names:['RAID: Shadow Legends wants a shout-out','Temu wants a weekend of streams','NordVPN wants a month of streams','Shein wants you as its face','RAID: Shadow Legends wants you exclusive for the biggest ad deal in streaming'],
  cash:[800,6000,40000,200000,800000],leadsTo:[o('sl-podcast',.08)],contactLine:'The money is real. Chat will skip it, then roast you for it.',
  did:()=>'You read the ad. The money cleared. Chat spammed the skip button the whole time.'}),
 // ---- collabs ----
 opp('sl-raid-train','edgewater','celebrity',{blurb:'There’s a raid train and you’re on it.',caller:'a streamer',kit:'party',minutes:120,
  names:['A raid train with Noah Blake and Priya Dev','Emiru’s Friday raid train','A Miami raid train from Dash Delgado to Tiny Tee','CaseOh’s raid train of top-50 streamers','Kai Cenat’s Mafiathon raid train'],
  leadsTo:[o('sl-collab',.15),o('sl-creator-group',.06)],contactLine:'Everyone raids the next one. You’re after me.',
  did:()=>'Raid after raid, chat after chat. Every one of them stopped at yours.'}),
 opp('sl-creator-group','grovehouse','celebrity',{blurb:'A creator group wants you in.',caller:'a creator group’s manager',kit:'party',minutes:120,
  names:['Noah Blake’s group chat of Brickell streamers asks you in','Dash Delgado’s IRL crew wants a new member','The Grove House crew wants you for a season','AMP wants you in its next video','The Sidemen want you in the group'],
  cash:[0,0,2000,10000,40000],leadsTo:[o('sl-collab',.15),o('sl-house-party',.1)],contactLine:'Group videos, group streams, a group chat that never sleeps.',
  did:()=>'You filmed the announcement video in one take. Both chats lost it.'}),
 // ---- platform ----
 opp('sl-frontpage','worldcenter','fame',{blurb:'The platform wants to feature you.',caller:'a platform partnerships manager',kit:'present',minutes:90,
  names:['A spot in Twitch’s Rising Stars row','A Just Chatting front-page feature on Twitch','A Twitch homepage banner for a night','The main Twitch homepage slot on a Friday','The Twitch front page on Streamer Awards night'],
  leadsTo:[o('sl-contract',.1),o('sl-brand',.1)],contactLine:'You’re on the front page tonight. Make it count.',
  did:()=>'New faces in chat all night. Half of them stayed.'}),
 opp('sl-platform-offer','worldcenter','starQuality',{blurb:'A new platform is throwing money at streamers.',caller:'a rival platform’s recruiter',kit:'deal',minutes:60,
  names:['Kick pays you to stream there for one night','Rumble wants you for a weekend','A month on Kick','A summer exclusive on Kick','Kick offers the biggest money anyone has offered a streamer'],
  cash:[2000,15000,90000,400000,1500000],leadsTo:[o('sl-podcast',.1),o('sl-talkshow',.06)],contactLine:'We pay more than anyone. That’s the whole pitch.',
  did:()=>'The cheque cleared. The stream was quieter than you’re used to.'}),
 // ---- competition ----
 opp('sl-speedrun','birdbowl','starQuality',{blurb:'A speedrun marathon wants a runner.',caller:'a marathon organiser',kit:'sitdown',minutes:180,
  names:['A Bird Bowl speedrun night','An online Mario Kart 8 speedrun race','A charity run at Awesome Games Done Quick','The headline slot at Summer Games Done Quick','Race the Super Mario 64 world record holder live'],
  cash:[100,800,5000,25000,100000],leadsTo:[o('sl-showmatch',.12),o('sl-charity',.08)],contactLine:'Practise the route. Chat will notice every mistake.',
  did:()=>'Frame-perfect when it mattered. The splits are already on a hundred clips.'}),
 opp('sl-rp-server','edgewater','celebrity',{blurb:'A roleplay server wants you as a character.',caller:'a server owner',kit:'extra',minutes:180,
  names:['A walk-on cop on Eclipse RP','A regular character on Prodigy RP','A gang lead on NoPixel’s public server','A main character on NoPixel','Your own storyline that all of NoPixel follows'],
  leadsTo:[o('sl-collab',.12),o('sl-raid-train',.08)],contactLine:'We wrote a character for you. Stay in it.',
  did:()=>'You stayed in character for six hours. Chat made fan art of him by morning.'}),
 // ---- media ----
 opp('sl-documentary','events','celebrity',{blurb:'A film crew wants to follow you.',caller:'a documentary producer',kit:'interview',minutes:150,
  names:['A University of Miami student film about you','A short web documentary for VICE','A feature for Netflix','A docuseries for Prime Video','The HBO documentary everyone talks about this year'],
  cash:[0,500,5000,25000,100000],leadsTo:[o('sl-talkshow',.12),o('sl-reality',.08)],contactLine:'We’ll be the camera behind your camera.',
  did:()=>'They filmed you filming. The trailer already has more views than most of your streams.'}),
 opp('sl-reality','events','celebrity',{blurb:'A reality show wants streamers.',caller:'a TV producer',kit:'party',minutes:150,
  names:['A Grove House reality series on YouTube','An episode of MTV’s Ex on the Beach','A season of Netflix’s Too Hot to Handle','A lead role on Love Island USA','Your own reality series on Netflix'],
  cash:[0,2000,15000,60000,250000],leadsTo:[o('sl-talkshow',.12),o('sl-podcast',.1)],contactLine:'Cameras everywhere, drama guaranteed.',
  did:()=>'You were the one everyone talked about after every episode.'}),
 opp('sl-book','worldcenter','fame',{blurb:'A publisher wants your story.',caller:'a book editor',kit:'deal',minutes:90,
  names:['Self-publish an e-book of your best stories on Kindle','Gallery Books wants a memoir','Penguin Random House wants a memoir','A Simon & Schuster deal for a New York Times bestseller','A global book deal with HarperCollins'],
  cash:[500,3000,20000,80000,300000],leadsTo:[o('sl-podcast',.12),o('sl-talkshow',.1)],contactLine:'Your chat would read it. Their parents would too.',
  did:()=>'You wrote the first chapter live. Chat edited it.'}),
];

// ---------- calls of their own ----------
// At Next Week the city brings calls of its own, not only after something you did on the map (classic-star.js
// viceWeekCalls): one a week from the places you streamed lately. Most work comes in person after an action instead
// (classic-star.js VICE_IN_PERSON_SHARE). Dates, nights out and introductions stay personal.
export const VICE_WEEK_CALLS={base:1,live:0};
// Streamer Life has no operations, so nothing below brings extra calls. Kept so classic-star.js reads the same shape.
export const VICE_OP_LEADS={};
export const VICE_PUSH_CALLS=[];
export const VICE_OP_WHY={setup:[],running:[]};
