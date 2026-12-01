// Streamer Life: things to do with the phone away. Every place in the streamer world has one or two of these beside
// its streams. Nothing goes out live, so there are no viewers, followers or tips. Instead an off-camera action:
//  - takes burnout down (`ease`, classic-wellness.js afterMove),
//  - gives more XP than a stream at the same place would (`xpMul`, classic-star.js moveInfo),
//  - gives you something to talk about: your next stream draws more viewers (`boost`, classic-stream.js streamMove).
// The scene plays plainly, or now and then as a group chat or a Close Friends story (src/classic/frames/offcam-plans.ts).
// This file imports nothing from the game, so classic-cities.js can attach these before it builds its move lists.

/** What each kind of off-camera action does. `stat` is where its XP goes. */
export const OFFCAM_KINDS={
 rest:{ease:14,xpMul:1.25,boost:.10,stat:'starQuality',kit:'rest',note:'📵 Phone off · rest'},
 practice:{ease:6,xpMul:1.75,boost:.15,stat:'starQuality',kit:'extra',note:'📵 Off camera · practice'},
 people:{ease:10,xpMul:1.5,boost:.18,stat:'celebrity',kit:'sitdown',note:'📵 Off camera · your people'},
 treat:{ease:12,xpMul:1.25,boost:.12,stat:'celebrity',kit:'rest',note:'📵 Off camera · treat yourself',cost:[25,45,90,180,350]},
 scout:{ease:5,xpMul:1.5,boost:.30,stat:'fame',kit:'interview',note:'📵 Off camera · plan something big'},
};
/** How much the next stream can be boosted at most, however many off-camera actions you stack up. */
export const MAX_BOOST=.45;
/** How many weeks the stories you came back with stay fresh. */
export const BOOST_WEEKS=3;

// [place, key, kind, what the player is seen doing (src/classic/stream-activities.mjs OFFCAM), name]
// The name is what the tile says; the scene reads "You <name, lower-cased>."
const ROWS=[
 // ---- Miami ----
 ['bayfront','offcam-plan','scout','quietWalk','Walk the park with your phone off and plan your next big stream'],
 ['worldcenter','offcam-workshop','practice','plan','Sit in on a creator workshop and take notes, camera off'],
 ['designdistrict','offcam-shop','treat','quietWalk','Shop for yourself for once: no haul, no camera'],
 ['edgewater','offcam-edit','practice','editing','Edit a week of videos with the studio lights off'],
 ['grovehouse','offcam-late','people','catchUp','Stay up talking with the house after the cameras go off'],
 ['birdbowl','offcam-bowl','people','catchUp','Bowl a few frames with old friends, nobody filming'],
 ['speedway','offcam-lesson','practice','thrill','Take a real driving lesson on the skid pad, no cameras'],
 ['jungleisland','offcam-keepers','rest','animals','Help the keepers at feeding time before the park opens'],
 ['frost','offcam-tank','rest','unwind','Sit by the shark tank on a quiet weekday and just watch'],
 ['vizcaya','offcam-read','rest','unwind','Read on a bench in the gardens till closing'],
 ['venetianpool','offcam-swim','rest','swimming','Swim laps in the grotto with no camera on you'],
 ['umiami','offcam-class','practice','plan','Audit a media class from the back row'],
 ['loandepot','offcam-family','people','fan','Watch the game from the cheap seats with your family'],
 ['gym','offcam-train','practice','boxing','Train with your phone in the locker'],
 ['crandon','offcam-nap','rest','unwind','Fall asleep on the sand with your phone at home'],
 ['metromover','offcam-ideas','scout','plan','Ride the loop with headphones in and write down stream ideas'],
 ['versailles','offcam-cafecito','treat','quietEat','Have a cafecito and pastelitos with your phone face down'],
 ['knightcenter','offcam-talk','practice','plan','Go to a creator talk as a regular ticket holder'],
 ['mia','offcam-pickup','people','catchUp','Pick a friend up from arrivals, no camera'],
 // ---- Tokyo ----
 ['tk-scramble','offcam-watch','scout','unwind','People-watch the scramble from the café window, phone away'],
 ['tk-shibuyasky','offcam-morning','rest','unwind','Go up on a quiet weekday morning and just look at the city'],
 ['tk-donki','offcam-errands','treat','quietWalk','Buy what you actually need at Don Quijote, no haul'],
 ['tk-konbini','offcam-onigiri','rest','quietEat','Eat an onigiri at the window counter with your phone in your bag'],
 ['tk-takeshita','offcam-friend','people','catchUp','Spend the afternoon on Takeshita with a friend from home'],
 ['tk-yoyogi','offcam-grass','rest','unwind','Lie on the grass in Yoyogi with your phone switched off'],
 ['tk-goldengai','offcam-master','people','catchUp','Sit in a six-seat bar and just talk to the bar master'],
 ['tk-akiba','offcam-repair','practice','crafting','Learn to fix your own capture card at a repair counter'],
 ['tk-arcade','offcam-combos','practice','gaming','Practise the fighting game alone on a weekday until the combos stick'],
 ['tk-sensoji','offcam-dawn','rest','quietWalk','Visit Senso-ji at dawn before the crowds, phone in your bag'],
 ['tk-tsukiji','offcam-knife','practice','crafting','Take a knife-skills lesson from a stall owner, camera off'],
 ['tk-seaside','offcam-beach','rest','quietWalk','Walk the Odaiba beach alone at night with no phone'],
 ['tk-bigsight','offcam-study','practice','plan','Go to a convention as a regular visitor and study the booths'],
 // ---- Los Angeles ----
 ['la-smpier','offcam-wheel','people','catchUp','Ride the Ferris wheel with someone who knew you before all this'],
 ['la-venice','offcam-lift','practice','lifting','Lift at Muscle Beach early: no phone, no mirror selfies'],
 ['la-erewhon','offcam-smoothie','treat','quietEat','Drink your smoothie in the car with the phone in the glovebox'],
 ['la-creatorhouse','offcam-pool','people','catchUp','Hang out by the pool after the house turns the cameras off'],
 ['la-runyon','offcam-hike','rest','hiking','Hike Runyon alone with no phone and no playlist'],
 ['la-hollywoodsign','offcam-year','scout','plan','Sit under the Sign and write down where you want to be in a year'],
 ['la-griffith','offcam-planetarium','rest','unwind','Watch the planetarium show with your phone left in the car'],
 ['la-comedystore','offcam-study','practice','unwind','Watch the late show from the back and study how they work a room'],
 ['la-rodeo','offcam-onething','treat','quietWalk','Buy one nice thing for yourself and don’t post it'],
 ['la-walkoffame','offcam-dawn','scout','quietWalk','Walk the Boulevard at 6 AM and work out your next big idea'],
 ['la-pinks','offcam-chilidog','treat','quietEat','Eat a chili dog in the line with your phone in your pocket'],
 ['la-melrose','offcam-film','practice','plan','Learn to shoot film from the camera shop owner on Melrose'],
 ['la-paramount','offcam-acting','practice','stageQuiet','Take an acting class on the lot, no cameras of your own'],
 ['la-thegrove','offcam-family','people','catchUp','Take your family to lunch at The Grove'],
 ['la-koreatown','offcam-spa','treat','unwind','Spend an evening at a Koreatown spa with your phone in a locker'],
 ['la-cryptoarena','offcam-seats','people','fan','Watch the game from regular seats with friends, no stream'],
 ['la-artsdistrict','offcam-edit','practice','editing','Spend a full day editing with the loft’s cameras switched off'],
 ['la-sofi','offcam-cousins','people','fan','Go to the game with your cousins and keep your phone in your pocket'],
 ['la-lax','offcam-goodbye','people','catchUp','Drop a friend at departures and actually say goodbye'],
 // ---- São Paulo ----
 ['sp-paulista','offcam-spots','scout','quietWalk','Walk Paulista with your phone off and find new stream spots'],
 ['sp-masp','offcam-easels','rest','unwind','Spend an afternoon with the glass easels: no commentary, no camera'],
 ['sp-batman','offcam-learn','practice','crafting','Paint a small piece with the crew, off camera, just to learn'],
 ['sp-ibirapuera','offcam-run','rest','running','Run the lake loop alone with no tracker and no phone'],
 ['sp-mercadao','offcam-slow','treat','quietEat','Eat a mortadella sandwich slowly at the counter, phone face down'],
 ['sp-liberdade','offcam-ramen','people','catchUp','Have ramen with a local friend who doesn’t watch you'],
 ['sp-25marco','offcam-haggle','practice','catchUp','Learn to haggle properly from a stallholder, off camera'],
 ['sp-allianz','offcam-torcida','people','fan','Sing with the torcida: no phone, just the match'],
 ['sp-pacaembu','offcam-street','people','ballSport','Play a street match with the locals, nobody filming'],
 ['sp-interlagos','offcam-karting','practice','thrill','Take a proper karting lesson with no camera on your helmet'],
 ['sp-anhembi','offcam-samba','practice','dancing','Take a private samba lesson before the school’s rehearsal'],
 ['sp-expo','offcam-study','practice','plan','Walk the games fair as a regular visitor and study the booths'],
 ['sp-dedge','offcam-dance','people','dancing','Dance all night with your phone in the cloakroom'],
 ['sp-italia','offcam-dinner','treat','quietEat','Have dinner on the 41st floor with your phone left in the car'],
 ['sp-studio','offcam-portuguese','practice','catchUp','Learn real Portuguese with a tutor at the loft, camera off'],
 ['sp-farialima','offcam-agent','scout','catchUp','Have coffee with an agent, off the record, about next year'],
 ['sp-estadao','offcam-pernil','rest','quietEat','Eat a pernil sandwich at 4 AM with nobody watching'],
 ['sp-gru','offcam-pickup','people','catchUp','Pick up a friend from arrivals and drive them into the city'],
 // ---- Sydney ----
 ['sy-opera','offcam-steps','rest','unwind','Sit on the Opera House steps at sunset with your phone switched off'],
 ['sy-bridge','offcam-dawn','scout','quietWalk','Walk the bridge at dawn and think up your next big stream'],
 ['sy-quay','offcam-ferry','rest','unwind','Ride the Manly ferry with no phone, just the harbour'],
 ['sy-rocks','offcam-pint','people','catchUp','Have a quiet drink with locals who have no idea who you are'],
 ['sy-botanic','offcam-read','rest','unwind','Read under a fig tree by Farm Cove till the light goes'],
 ['sy-luna','offcam-mates','people','thrill','Ride everything with your mates: no heart-rate monitor, no camera'],
 ['sy-taronga','offcam-volunteer','people','animals','Volunteer a morning at the wildlife hospital, no camera'],
 ['sy-manly','offcam-surf','practice','balance','Take a surf lesson with no camera on the board'],
 ['sy-icc','offcam-panel','practice','plan','Sit at the back of a creator panel and take notes'],
 ['sy-fishmarket','offcam-chips','treat','quietEat','Eat fish and chips on the wharf with your phone in your bag'],
 ['sy-newtown','offcam-records','rest','quietWalk','Dig through the record shops for yourself, nothing for chat'],
 ['sy-studio','offcam-edit','practice','editing','Edit at the studio all night with the stream key unplugged'],
 ['sy-scg','offcam-hill','people','fan','Watch the cricket from the Hill with mates, no stream'],
 ['sy-bondi','offcam-swim','rest','swimming','Do the sunrise swim with the regulars, phone at home'],
 ['sy-icebergs','offcam-laps','rest','swimming','Swim slow laps in the ocean pool with nobody filming'],
 ['sy-ivy','offcam-dance','people','dancing','Dance with your friends at The Ivy, phone in the cloakroom'],
 ['sy-theatre','offcam-film','practice','unwind','Watch a festival film like everyone else in the room'],
 ['sy-rosebay','offcam-jetty','rest','unwind','Sit on the jetty and watch the seaplanes, phone off'],
 ['sy-airport','offcam-arrivals','people','catchUp','Wait at arrivals for someone you love'],
 // ---- London ----
 ['ld-camden','offcam-towpath','rest','quietWalk','Walk the canal towpath with no phone'],
 ['ld-primrose','offcam-clouds','rest','unwind','Lie on Primrose Hill and watch the clouds go over London'],
 ['ld-kingscross','offcam-coffee','scout','catchUp','Have a quiet coffee with someone from the platform, off the record'],
 ['ld-soho','offcam-scripts','practice','plan','Write next week’s scripts at the counter, camera in your bag'],
 ['ld-piccadilly','offcam-midnight','scout','quietWalk','Walk through Piccadilly at midnight and dream up something bigger'],
 ['ld-hydepark','offcam-serpentine','rest','swimming','Swim in the Serpentine with the regulars, phone on the bank'],
 ['ld-southbank','offcam-early','practice','balance','Practise skating in the Undercroft at 7 AM when nobody’s there'],
 ['ld-wembley','offcam-camp','practice','boxing','Do a fight-camp session with your phone in the locker'],
 ['ld-highgate','offcam-roast','people','catchUp','Stay for Sunday roast at the Highgate House, cameras off'],
 ['ld-chicken','offcam-bus','treat','quietEat','Eat a two-piece on the bus home: no review, no score'],
 ['ld-boxpark','offcam-mates','people','fan','Watch the England game with your mates, phone in your pocket'],
 ['ld-bricklane','offcam-beigel','rest','quietEat','Eat a salt beef beigel at 3 AM with nobody watching'],
 ['ld-studio','offcam-edit','practice','editing','Spend a day learning to edit properly, the studio lights off'],
 ['ld-marshes','offcam-league','people','ballSport','Play Sunday league for a team that doesn’t know who you are'],
 ['ld-stadium','offcam-family','people','fan','Watch the match from the stands with your family, no stream'],
 ['ld-westfield','offcam-shop','treat','quietWalk','Do your own shopping at Westfield: no haul, no camera'],
 ['ld-excel','offcam-study','practice','plan','Walk the con floor as a fan and study what draws a crowd'],
 ['ld-airport','offcam-weekend','treat','unwind','Take a weekend hop to Europe and don’t post a thing'],
 // ---- Lagos ----
 ['lg-yaba','offcam-edit','practice','editing','Edit by generator light with the stream switched off'],
 ['lg-balogun','offcam-sellers','people','catchUp','Spend the afternoon with the fabric sellers, no camera'],
 ['lg-freedom','offcam-band','rest','unwind','Sit through the Sunday band with your phone in your pocket'],
 ['lg-onikan','offcam-train','practice','boxing','Train with the Lagos boxers, phone in your bag'],
 ['lg-cms','offcam-ideas','scout','plan','Ride a danfo across the city and write down ideas'],
 ['lg-banana','offcam-late','people','catchUp','Stay up talking with the house after the skits are done'],
 ['lg-link','offcam-run','rest','running','Run the Link Bridge at sunrise with no tracker'],
 ['lg-civic','offcam-agency','scout','catchUp','Have a quiet meeting with an agency about the next year'],
 ['lg-quilox','offcam-dance','people','dancing','Dance with your friends at Quilox, phone in your pocket'],
 ['lg-eko','offcam-crowd','practice','fan','Watch an Eko concert from the crowd like any other fan'],
 ['lg-landmark','offcam-cabana','rest','unwind','Lie in a cabana and watch the Atlantic, phone off'],
 ['lg-atlantic','offcam-dusk','rest','quietWalk','Walk the sea wall at dusk with nobody filming'],
 ['lg-admiralty','offcam-suya','treat','quietEat','Eat suya in the car with your phone in the glovebox'],
 ['lg-nike','offcam-sketch','practice','crafting','Sit with a painter in the gallery and learn to sketch'],
 ['lg-lcc','offcam-canopy','rest','quietWalk','Walk the canopy alone at opening time, phone off'],
];
// Home goes wherever you live (classic-star.js streamMoveHere), so its off-camera actions belong to Miami (vc.home.…).
const HOME_ROWS=[
 ['home','offcam-sleep','rest','unwind','Sleep in with your phone on airplane mode'],
 ['home','offcam-call','people','callHome','Call home and catch up properly'],
 ['home','offcam-cook','treat','quietEat','Cook yourself a real dinner, no stream'],
 ['home','offcam-whiteboard','scout','plan','Plan a month of streams on the whiteboard'],
];

const lowerFirst=t=>t[0].toLowerCase()+t.slice(1);
function build(city,[place,key,kind,act,name],prefix=''){
 const k=OFFCAM_KINDS[kind];
 if(!k)throw new Error(`stream-offcam: ${place}.${key} has no kind ${kind}`);
 return {id:`${prefix}${place}.${key}`,city,place,stat:k.stat,name,seen:lowerFirst(name),kit:k.kit,needs:'',opportunities:[],restHours:24,minutes:kind==='rest'?120:90,
  cost:k.cost||[0,0,0,0,0],pay:[0,0,0,0,0],offStream:true,offKind:kind,act,ease:k.ease,xpMul:k.xpMul,boost:k.boost,note:k.note};
}
/** Every place's off-camera actions, by place id. */
export const OFFCAM_BY_PLACE={};
for(const r of ROWS)(OFFCAM_BY_PLACE[r[0]]??=[]).push(r);
/** Home's off-camera actions, as moves (Miami's, so they follow you to whichever city you live in). */
export const HOME_OFFCAM=HOME_ROWS.map(r=>build('vicecity',r,'vc.'));
/** Which scene activity each off-camera action plays (src/classic/stream-activities.mjs). */
export const OFFCAM_ACTIVITY=Object.fromEntries([...ROWS.map(r=>['',r]),...HOME_ROWS.map(r=>['vc.',r])].map(([pre,[place,key,,act]])=>[`${pre}${place}.${key}`,act]));

/** Adds each place's off-camera actions to its moves, for the streamer world's cities (Miami and stream-cities/).
 * Called by classic-cities.js before it reads the places' moves. Throws if a row names a place that doesn't exist. */
export function attachOffcam(cities){
 const seen=new Set();
 for(const c of cities){
  if(c.id!=='vicecity'&&!c.stream)continue;
  for(const p of c.unique||[]){
   const rows=OFFCAM_BY_PLACE[p.id];if(!rows)continue;seen.add(p.id);
   for(const r of rows){const m=build(c.id,r);if(!(p.moves||[]).some(x=>x.id===m.id))(p.moves??=[]).push(m);}
  }
 }
 const missing=Object.keys(OFFCAM_BY_PLACE).filter(id=>!seen.has(id));
 if(missing.length)throw new Error(`stream-offcam: no such place ${missing.join(', ')}`);
}

/** The next stream's boost from what you did off camera, or 0. Stored on the save's stream state as `fresh`. */
export function freshBoost(st,week){const f=st?.fresh;return f&&week-f.week<BOOST_WEEKS?f.boost:0;}
/** After an off-camera action: the next stream draws more (stacks up to MAX_BOOST). Returns the boost now waiting. */
export function addFresh(st,m,week,where=''){
 const had=freshBoost(st,week);
 st.fresh={boost:Math.min(MAX_BOOST,Math.round((had+m.boost)*100)/100),week,from:where};
 return st.fresh.boost;
}
/** Takes the waiting boost for a stream that's starting. Returns {boost, from} or null. */
export function takeFresh(st,week){
 const b=freshBoost(st,week),from=st?.fresh?.from||'';
 if(st)delete st.fresh;
 return b?{boost:b,from}:null;
}

// What the scene says after an off-camera action: how it felt, then what it did for you.
const FELT={
 rest:['Nobody asked you to say hi to anyone. It was quiet in your head for once.','Two hours with no notifications. Your shoulders came down from your ears.','You forgot to check the numbers. That’s the whole point.'],
 practice:['No chat to perform for, so you got to be bad at it until you weren’t.','With nobody watching you tried the hard version, and failed, and tried again.','You learned more in an hour off camera than in a week of streams.'],
 people:['Nobody called you by your handle once.','You laughed at things that would never make a clip.','For a few hours you were just someone’s friend again.'],
 treat:['You did it for you. Not for content.','It tasted better without a camera in its face.','No thumbnail, no caption. Just nice.'],
 scout:['By the end you had a page of ideas, and one of them is really good.','You worked out what your next big stream should be.','You came back with a plan, not a clip.'],
};
/** The lines the scene shows after an off-camera action, with what it did: burnout, and the next stream's boost. */
export function offcamLines(m,{eased,boost,pick=0}){
 const felt=FELT[m.offKind]||FELT.rest;
 const out=[felt[Math.abs(pick)%felt.length]];
 // Burnout itself stays hidden (classic-wellness.js), so the scene says how it feels.
 out.push(`📵 Off camera: no viewers, no tips.${eased>=10?' You feel a lot less burnt out.':eased>0?' You feel a little less burnt out.':''}`);
 if(boost)out.push(`You’ve got stories nobody’s heard yet. Your next stream draws ${Math.round(boost*100)}% more viewers.`);
 return out;
}
