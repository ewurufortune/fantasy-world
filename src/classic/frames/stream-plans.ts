import type {Beat} from './timing';
import type {FrameKind,FramePlan,Poster} from './plans';
import {ACTIVITIES,activityFor} from '../stream-activities.mjs';
import {move as moveOf} from '../../../strategy/classic-star.js';
import {totalFollowers} from '../../../strategy/classic-stream.js';

// Streamer Life: how a place action looks from the outside. Every action goes out live, but nobody sees all of it:
// some people catch you live, most see the clip later, posted by a clipper or a local page, and bigger names get
// posted by bigger pages. So an action plays as one of:
//  live   your own stream: the chat scrolling past, about exactly what you're doing
//  clip   a clipper's TikTok of the moment, with its comments opened under it
//  local  a local page's Instagram post ("spotted at…"), comments opened
//  story  your own story from the spot
//  vlog   your YouTube upload of the day (walks, tours, hauls)
//  x      a clip account on X (once you're big)
//  news   the local news picking it up (once you're very big, or a crowd stops a street)
//  pap    a paparazzi shot (once you're very big)
// or plainly, with no frame at all, about one action in five. Who posts it follows your followers: a city's own page
// and a small clipper at first, clip channels later, the big stream news accounts at the top.
// {name}, {with}, {venue}, {event} are filled in by the frame player; {seen} and {city} are filled in here.

type Angle='live'|'clip'|'local'|'story'|'vlog'|'x'|'news'|'pap';
type Words={
 /** Your chat while you're live: about exactly this. */
 chat:string[];
 /** A clipper's caption for the clip. */
 clip:string[];
 /** A local page's caption. */
 local:string[];
 /** Comments under a post of it. */
 comments:string[];
 /** Your own story's caption. */
 story?:string[];
 /** Your upload's title. */
 vlog?:string[];
 /** The news headline and its sub line. */
 news?:[string,string][];
 /** The angles this kind of action can play as, most likely first. */
 angles:Angle[];
 /** Beats for actions with no activity of their own (stream-activities.mjs). */
 beats?:Beat[];
};

const talk=(seconds=3):Beat=>({action:1,talking:true,seconds});
// The live chat and the comments on every post also get a few of these.
const CHAT_ANY=['W stream','chat is moving crazy rn','who else is here from the clip','{name} never has a boring stream','LMAOOO','clip that','someone clip that','first time catching you live 😭'];
const COMMENTS_ANY=['the way i found this at 3am','{name} content is undefeated','not me watching this 6 times','who\'s here after the live','this deserves way more views','the edit 🔥'];

// ---- What each kind of action looks like, by activity (src/classic/stream-activities.mjs) ----
const BY_ACTIVITY:Record<string,Words>={
 boxing:{angles:['clip','live','local','x'],
  chat:['KEEP YOUR HANDS UP','jab jab right hook','they\'re going easy on you lol','the coach is NOT impressed','body shot incoming 😭','ref stop it 💀','ok that combo was clean','chat calling the punches is crazy','bro is SWEATING','ring the bell'],
  clip:['{name} stepped in the ring at {venue} and caught a body shot LIVE 😭','streamer vs a real boxer. you already know how this went','{name} thought they could hang with an actual fighter 💀'],
  local:['{name} trained at {venue} today 🥊 the coach says they\'ve "got heart"','spotted: {name} on the bags at {venue} 👀'],
  comments:['the body shot sound effect 😭','they really thought they could hang','coach was holding back and still','give it 6 months and they\'re fighting on a card','the way chat was calling the punches','{venue} is legit, i train there','their footwork is actually not bad','that jab was clean ngl','someone book the fight already','the face they made after the body shot 💀'],
  story:['the coach at {venue} is not human 🥊','every muscle hurts. worth it']},
 dancing:{angles:['clip','story','live','local'],
  chat:['THE FOOTWORK','ok who taught you that','learn it chat','the hips 😭','do it again','this is going viral','the crowd is joining in','NAH {name} CAN DANCE'],
  clip:['{name} pulled up to {venue} and danced with everyone 🕺','nobody expected {name} to actually be able to dance','the way the whole place joined {name}'],
  local:['{name} dancing at {venue} tonight 🔥','the energy at {venue} with {name} in the building 🪩'],
  comments:['they can actually dance??','the guy in the back copying them 😭','the second move though','i need this on loop','tutorial please','{venue} was a movie tonight','the confidence alone','this is going on my fyp forever'],
  story:['{venue} tonight 🪩','they taught me the dance. i taught them nothing']},
 clubbing:{angles:['story','clip','live','local'],
  chat:['take us to the VIP','the music is so loud lol','who\'s that next to you','turn the camera around','bottle service on stream is crazy','are you even allowed to stream in there','the lights 😍','BRING CHAT INSIDE'],
  clip:['{name} brought their whole stream into {venue} 😭','security at {venue} did not know what to do with {name}\'s camera'],
  local:['{name} out at {venue} last night 👀🍾','{venue} was packed for {name}'],
  comments:['the bouncer\'s face 😭','how did they get the camera in','{venue} on a weekend is crazy','invite me next time','the girl in the back saw the camera and ran','vibes immaculate'],
  story:['{venue} 🍾','we were not supposed to stay this long']},
 vlogWalk:{angles:['live','vlog','clip','local'],
  chat:['where are we going','turn left turn left','the city is so pretty','someone just waved at you','ask them where they got the jacket','is it safe there','show us the food stalls','{city} looks unreal','stop walking so fast lol','say hi to the guy behind you'],
  clip:['{name} walking through {venue} live and the city just kept happening around them','the funniest 30 seconds of {name}\'s {city} stream'],
  local:['{name} spotted walking around {venue} with a camera 📹','if you saw a streamer at {venue} today, that was {name}'],
  comments:['i walked past them and didn\'t realise 😭','{venue} looks so different on stream','the man waving in the back','best irl streamer rn','{city} episodes are the best ones','they talk to everyone','they got lost twice and it was the best part'],
  vlog:['I Walked Through {venue} Live (Chat Picked Everything)','{city} IRL: {venue} At Night','24 Hours In {city} | Day 1']},
 tour:{angles:['vlog','live','clip'],
  chat:['open that door','what\'s in the back room','ask how much it costs','this place is huge','the tour guide is a legend','is that allowed lol','show the view','bro is touching everything 😭'],
  clip:['{name} got a full tour of {venue} and asked the worst possible questions 😭','the tour guide at {venue} had no idea who {name} was'],
  local:['{name} took their stream inside {venue} today 👀','inside {venue} with {name} 📹'],
  comments:['they asked how much the building costs 💀','the guide was so patient','i\'ve been wanting to go here','the way they touched the exhibit','this was actually educational','10/10 tour, would watch again'],
  vlog:['I Got A Private Tour Of {venue}','Inside {venue} (They Let Me Film Everything)']},
 running:{angles:['story','live','clip','local'],
  chat:['pace?? 😭','you\'re breathing so loud lol','RUN FORREST','how many km','the scenery is crazy','don\'t stop now','chat run with them'],
  clip:['{name} went for a run at {venue} and chat wouldn\'t let them stop 😭'],
  local:['{name} out running at {venue} this morning 🏃'],
  comments:['they\'re not built for cardio 😭','respect for streaming while running','the breathing 💀','{venue} is the best run in {city}','the people overtaking them','consistency era'],
  story:['5km at {venue} 🏃','chat made me do another lap']},
 hiking:{angles:['story','local','vlog','live'],
  chat:['how far up are we','the view!!','bro needs water','we can see the whole city','is that the sign??','your legs must be dead'],
  clip:['{name} hiked {venue} live and almost gave up halfway 😭'],
  local:['{name} up at {venue} today ⛰️','the view from {venue} hits different 📸 ft. {name}'],
  comments:['the view at the top was worth it','they complained the whole way 😭','i do this hike every week','the sunrise version is better','proud of them for finishing','they sat down every 4 minutes'],
  story:['made it to the top of {venue} ⛰️','never again (i\'ll be back next week)']},
 haul:{angles:['vlog','live','clip','local'],
  chat:['BUY IT','that\'s so overpriced','the green one','rate it out of 10','how much was that??','ok that\'s actually fire','return it lol','show the receipt'],
  clip:['{name} spent HOW much at {venue}?? 😭','chat picked every item in {name}\'s {venue} haul'],
  local:['{name} shopping at {venue} today 🛍️'],
  comments:['the receipt at the end 💀','the second item is fire','they let chat pick and regretted it','{venue} has the best stuff','i need that jacket','they\'re going to wear it once'],
  vlog:['Chat Picked My Whole {venue} Haul','I Let Chat Spend My Money At {venue}']},
 outfit:{angles:['local','clip','story','pap'],
  chat:['FIT CHECK','the jacket is fire','no not that one','give it a 10','you look like a dad 😭','spin around','buy all of it'],
  clip:['{name}\'s fit check at {venue} has chat divided 😭','{name} let chat dress them at {venue}'],
  local:['{name} trying on fits at {venue} today 👀','{name} spotted at {venue} 🧥'],
  comments:['the second fit was the one','chat has no taste','they look so good in that','where is that jacket from','the shop owner hyping them up 😭','10/10 no notes'],
  story:['fit check from {venue} 🧥','chat dressed me. thoughts?']},
 eating:{angles:['clip','live','local','story'],
  chat:['how is it??','rate it out of 10','eat it all','that looks so good','the face 😭','order another one','is it better than back home','chew with your mouth closed lol','i\'m so hungry now','what\'s it called'],
  clip:['{name} tried the food at {venue} and their face said everything 😭','{name} rating everything at {venue} live'],
  local:['{name} eating at {venue} today 🍽️ they gave it a 9','{name} stopped by {venue} and cleared the plate 👀'],
  comments:['their face after the first bite 😭','{venue} never misses','the 9/10 was deserved','i went there because of this','they ate that in 30 seconds','the guy behind the counter was so proud','i\'m hungry now thanks','the honest review we needed'],
  story:['{venue} 🤤','9/10. would eat again tomorrow']},
 spicy:{angles:['clip','live','local'],
  chat:['DRINK MILK','they\'re crying 😭','that\'s not even the hot one','no water allowed','their face is red','tap out bro','chat look at their eyes 💀','ONE MORE BITE'],
  clip:['{name} tried the hottest thing at {venue} live and immediately regretted it 😭🔥','the exact second the heat hit {name}'],
  local:['{name} took on the spice at {venue} 🌶️ they did not win'],
  comments:['the delay before it hit 😭','they started sweating instantly','the shop owner laughing in the back','i can\'t even do the mild one','the milk at the end 💀','they said "it\'s fine" and then it wasn\'t']},
 toast:{angles:['story','local','live','clip'],
  chat:['cheers!!','who\'s at the table','introduce us','what are you drinking','the food looks crazy','this is so wholesome','save me a seat'],
  clip:['{name} and the crew at {venue} 🥂','the toast {name} gave at {venue} was actually sweet'],
  local:['{name} and friends at {venue} tonight 🥂'],
  comments:['the friend group is goals','the toast speech 😭','{venue} is so nice','who\'s the guy on the left','wholesome content','invite me next time'],
  story:['{venue} with the crew 🥂','good people, good food']},
 fan:{angles:['live','clip','x','local'],
  chat:['GOOOAL','we\'re on the big screen!!','the seats are crazy','who are we supporting','LET\'S GOOO','the crowd is so loud','ref is blind','show us the pitch'],
  clip:['{name} on the big screen at {venue} and the whole stadium noticed 😭','{name}\'s reaction to the winner live from {venue}'],
  local:['{name} in the stands at {venue} today 🏟️','who saw {name} at {venue}? 👀'],
  comments:['their reaction to the goal 😭','they were on the jumbotron!!','the guy next to them celebrating with them','best seats in the house','i was in the same section','they don\'t even know the rules 💀'],
  story:['{venue} 🏟️','what a game']},
 ballSport:{angles:['clip','live','local'],
  chat:['SHOOT','that was so bad lol','pass it','the kids are cooking you 😭','NUTMEGGED','ok that was clean','one more go','they\'re actually decent'],
  clip:['{name} got cooked by a kid at {venue} 😭','{name} hit the shot of their life at {venue} live'],
  local:['{name} playing at {venue} today ⚽'],
  comments:['the kid nutmegging them 😭','they celebrated like they won the league','that shot was actually clean','they\'ve been practising','the trip at the start 💀','{venue} games are always crazy']},
 gaming:{angles:['live','clip','local'],
  chat:['NOOO','you\'re so bad 😭','the combo!!','pick a different character','they\'re getting smoked','LET THEM COOK','ok that was clean','rematch rematch','chat they\'re actually good'],
  clip:['{name} got destroyed at {venue} by a random and the whole room cheered 😭','{name} hit the comeback of the year live at {venue}'],
  local:['{name} gaming at {venue} today 🎮'],
  comments:['the random who beat them 😭','that comeback was insane','they blamed the controller 💀','{venue} is the best spot','the crowd behind them','rematch when']},
 thrill:{angles:['clip','live','local'],
  chat:['THEY\'RE SCREAMING','turn the camera around','you\'re fine lol','i would never','the drop 😭','look down','they\'re gonna throw up','one more time'],
  clip:['{name}\'s scream on {venue} is the funniest thing you\'ll hear today 😭','{name} tried to stay calm at {venue}. they did not'],
  local:['{name} at {venue} today 🎢 we heard the scream from the car park'],
  comments:['the scream 😭😭','they said "i\'m not scared" right before','the guy next to them laughing','i\'d have done the same','the camera angle when it dropped','again again again']},
 spooky:{angles:['live','clip'],
  chat:['what was that','behind you 😭','i\'m not watching this alone','turn the light on','did something move','LEAVE','why is it so quiet','i heard it too'],
  clip:['{name} heard something at {venue} and chat lost it 😭'],
  local:['{name} streamed from {venue} tonight 👻'],
  comments:['the sound at 0:12 😭','i would have left immediately','they jumped so high','i\'m sleeping with the light on','the way they whispered','not watching this at night']},
 balance:{angles:['clip','live','local','story'],
  chat:['don\'t fall','THEY\'RE UP','oh no 😭','bend your knees','they\'re doing it!!','first try??','the wobble 💀','respect'],
  clip:['{name} tried it for the first time at {venue} 😭','{name} stood up for 3 seconds and celebrated like they won gold'],
  local:['{name} learning at {venue} today 🏄'],
  comments:['the wobble 😭','they actually got it','the fall at the end','respect for trying live','3 seconds of glory','they\'ll be a pro by summer']},
 swimming:{angles:['story','live','clip','local'],
  chat:['is it cold','don\'t drop the phone 😭','swim swim swim','the water looks so clear','how is the camera alive','race someone','the view from the water'],
  clip:['{name} streaming from the water at {venue} is peak content'],
  local:['{name} swimming at {venue} today 🌊'],
  comments:['how is their phone still alive','the water looks amazing','{venue} is the best spot','they swim like a dog 😭','i\'m going this weekend','summer content is back'],
  story:['{venue} 🌊','the water was freezing. 10/10']},
 stage:{angles:['clip','local','live'],
  chat:['TELL A JOKE','they\'re nervous lol','the crowd is quiet 😭','that one was good','bomb or not?','LMAOOO','encore'],
  clip:['{name} got on stage at {venue} and actually killed 😭','{name}\'s set at {venue}, the crowd work at the end 💀'],
  local:['{name} on stage at {venue} tonight 🎤'],
  comments:['the crowd work 😭','they were so nervous at the start','the second joke was actually funny','they should do a tour','the heckler got destroyed','{venue} crowds are tough']},
 karaoke:{angles:['clip','story','live'],
  chat:['SING','they\'re off key 😭','the high note!!','who picked this song','ok they can sing','duet duet','encore'],
  clip:['{name} attempted the high note at {venue} 😭','{name}\'s karaoke at {venue} is either amazing or terrible, we can\'t decide'],
  local:['{name} singing at {venue} tonight 🎤'],
  comments:['the high note 😭😭','they actually can sing??','the friend hyping them up','song choice was perfect','i\'m crying','that last chorus']},
 busking:{angles:['clip','local','live'],
  chat:['play something we know','people are stopping!!','the tip jar 👀','they\'re actually good','play it again','someone gave them 20'],
  clip:['{name} busked at {venue} and a crowd actually stopped 😭'],
  local:['{name} busking at {venue} today 🎸'],
  comments:['people actually stopped','the guy dancing in the front','the tip jar at the end','they\'re talented fr','{venue} has the best buskers','respect']},
 drumming:{angles:['clip','live','local'],
  chat:['THE RHYTHM','they\'re keeping up!!','louder','the whole crowd is dancing','they missed a beat 😭','ok they\'re cooking'],
  clip:['{name} joined the drummers at {venue} and kept up 🥁'],
  local:['{name} with the drummers at {venue} 🥁'],
  comments:['they kept up!!','the drummers were impressed','the energy is crazy','i need the full video','the rhythm','{venue} on a night like this']},
 djing:{angles:['clip','story','live'],
  chat:['DROP IT','the transition!!','the crowd is going crazy','play the song','they\'re actually good at this','turn it up'],
  clip:['{name} took the decks at {venue} and the crowd went off 🎧'],
  local:['{name} behind the decks at {venue} tonight 🎧'],
  comments:['the transition at 0:20','the crowd lost it','they\'re a natural','track id??','{venue} was shaking','book them again']},
 meetup:{angles:['news','clip','live','local','x'],
  chat:['THE CROWD 😭','how many people is that','security??','i\'m here!! front row','say hi to me','the whole street is blocked','LOOK AT THE CROWD','i can see myself on stream'],
  clip:['{name} said "pull up to {venue}" and the whole of {city} came 😭','the moment {name} saw the crowd at {venue}'],
  local:['{venue} is FULL right now. {name} is here 📍','huge crowd for {name} at {venue} this afternoon 👀'],
  comments:['i was there!!! i\'m in the back','the crowd was insane','police had to come 😭','they took a photo with everyone','{city} showed up','best day ever','i saw the crowd from the bus','legend behaviour'],
  news:[['Fans Swarm {venue}','Streamer {name} draws a crowd. Police close part of the area'],['{name} Stops {venue}','Hundreds turn up after a single post from the streamer']],
  story:['{city} you are crazy 😭❤️','thank you to everyone who came']},
 moveIn:{angles:['vlog','live','story','local'],
  chat:['ROOM TOUR','the view!!','how much is rent 😭','which room is yours','the pool??','this is a mansion','house warming when'],
  clip:['{name} just moved into {venue} and the house is insane'],
  local:['{name} has a new place 👀🏠'],
  comments:['the pool 😭','they deserve it','the kitchen is bigger than my house','house tour part 2 please','the view from the balcony','we\'ve come so far'],
  vlog:['I Moved In! Full Tour Of {venue}','Moving Day At {venue}'],
  story:['new place 🏠','we made it']},
 photoshoot:{angles:['local','story','clip','pap'],
  chat:['POSE','the lighting is so good','that\'s the one','do the serious face 😭','thumbnail material','send the photos'],
  clip:['behind the scenes of {name}\'s shoot at {venue} 📸'],
  local:['{name} shooting at {venue} today 📸','{name} x {venue} 📸'],
  comments:['the lighting 😍','that\'s the new pfp','the photographer cooked','the third one is the best','they look so good','thumbnail of the year'],
  story:['shoot day at {venue} 📸','new pictures soon']},
 crafting:{angles:['live','clip','local','story'],
  chat:['that\'s actually good','paint a cat','the colours!!','is it supposed to look like that 😭','sign it','i\'d buy that'],
  clip:['{name} painted a whole thing at {venue} live and it\'s actually decent 🎨'],
  local:['{name} made something at {venue} today 🎨'],
  comments:['it\'s actually good??','the before and after','they have talent','i\'d frame that','the teacher was so patient','sell it']},
 animals:{angles:['clip','story','live'],
  chat:['IT\'S SO CUTE','hold it gently','name it','i want one','it likes you!!','the little hands 😭'],
  clip:['the animal at {venue} picked {name} and they almost cried 😭'],
  local:['{name} at {venue} today 🦥'],
  comments:['they were so gentle','the way it held on 😭','i need to go there','cutest stream ever','they were scared at first','my heart']},
 koala:{angles:['clip','story','live'],
  chat:['A KOALA 😭','it\'s hugging you','don\'t move','i\'m crying','it\'s asleep lol','best stream ever'],
  clip:['a koala at {venue} fell asleep on {name} live 😭'],
  local:['{name} met the koalas at {venue} 🐨'],
  comments:['i\'m crying 😭','the koala looked so comfy','they didn\'t move for 10 minutes','core memory','i need to go to {city}','cutest thing ever']},
 planeSpot:{angles:['live','clip'],
  chat:['A380!!','what\'s that one','the landing was so smooth','chat is full of plane nerds','wave at the pilot','that one is private 👀'],
  clip:['{name} plane spotting at {venue} and chat turned into air traffic control 😭'],
  local:['{name} watching the planes at {venue} ✈️'],
  comments:['the plane nerds in chat 😭','the landing at 0:30','i didn\'t know i needed this','relaxing content','that was a 747','they waved at a pilot']},
 sunset:{angles:['story','local','live'],
  chat:['the colours 😍','so peaceful','turn the camera to the sky','this is my favourite stream','wish i was there','{city} is beautiful'],
  clip:['the sunset from {venue} on {name}\'s stream 🌅'],
  local:['sunset at {venue} with {name} on the camera 🌅'],
  comments:['so peaceful','the colours are unreal','i needed this today','{venue} at golden hour','calm stream era','beautiful'],
  story:['{venue} 🌅','no words']},
 subathon:{angles:['live','clip','x'],
  chat:['+10 SUBS','DON\'T SLEEP','how many hours left','the timer is going up 😭','HYPE TRAIN','we\'re never ending this','gifted 5!!','they look so tired lol'],
  clip:['{name}\'s subathon timer went up 4 hours in 10 minutes 😭','hour 30 of {name}\'s subathon is something else'],
  local:['{name}\'s subathon is still going 😭'],
  comments:['the hype train 😭','they haven\'t slept','the gifted subs!!','the timer at the end','i was there at hour 20','record breaking']},
 puzzle:{angles:['live','clip'],
  chat:['the answer is B','you\'re so wrong 😭','think think','big brain','chat knows more than you','ok that was smart'],
  clip:['{name} got the easiest question wrong at {venue} 😭'],
  local:['{name} at {venue} tonight 🧠'],
  comments:['the easiest question 😭','chat knew it','big brain moment at the end','the team carried them','they guessed every one','fun stream']},
 hustle:{angles:['clip','live','local'],
  chat:['they\'re actually doing it 😭','the passengers are confused','shout louder','this is the best stream','give them a job','LMAO the uncle'],
  clip:['{name} actually worked a shift at {venue} and they\'re good at it 😭'],
  local:['{name} working at {venue} today 😂'],
  comments:['they\'re a natural','the uncle laughing 😭','give them the job','the shouting','respect the hustle','funniest stream of the week']},
 powerCut:{angles:['live','clip'],
  chat:['NOOO the lights','we can\'t see you 😭','is the stream still on','generator time','classic','chat stay calm'],
  clip:['the power went out on {name}\'s stream and they kept going in the dark 😭'],
  local:['{name}\'s stream lost power tonight 😂'],
  comments:['the way they kept talking in the dark','the generator sound 😭','this is so relatable','they didn\'t miss a beat','lights out stream was the best one','respect']},
 lifting:{angles:['clip','live','local'],
  chat:['LIGHT WEIGHT','one more rep','their face 😭','spot them!!','that\'s heavy','they\'re getting big'],
  clip:['{name} tried to lift at {venue} with the regulars watching 😭'],
  local:['{name} working out at {venue} today 💪'],
  comments:['the regulars watching 😭','their form though','one more rep','glow up loading','{venue} is legendary','they\'re getting stronger']},
};

// ---- Actions with no activity of their own, by what they are ----
const GROUPS:Record<string,{ids:string[];words:Words}>={
 streetInterview:{ids:['tk-scramble.interview-strangers','la-pinks.line','sp-farialima.lunch-run','ld-soho.soho-walk','lg-admiralty.street-interview','la-thegrove.interview','tk-goldengai.master'],words:{angles:['clip','live','local'],
  beats:[talk(2.5),{action:7},{action:10}],
  chat:['ask them their job','the guy is so funny 😭','ask her where she\'s from','they don\'t know who you are lol','best interview yet','ask the next one','the accent!!','they\'re nervous'],
  clip:['{name} asked strangers at {venue} one question and the answers were crazy 😭','the man at {venue} who had no idea who {name} was'],
  local:['{name} doing street interviews at {venue} 🎤 did you get stopped?'],
  comments:['the second guy 😭😭','they know everyone','i got interviewed and didn\'t know who they were','the last answer was the best','{city} people are something else','more of these please']}},
 talk:{ids:['frost.aquarium','tk-shibuyasky.qna','tk-konbini.night-chat','versailles.ventanita','sp-estadao.4am-talk','ld-soho.three-am','sy-opera.steps-irl','venetianpool.float','sy-bondi.beach-stream','lg-lcc.quiet','sp-studio.pt-stream','sy-studio.timezone','mia.airport-irl'],words:{angles:['live','clip'],
  beats:[talk(3),{action:2},talk(2.5)],
  chat:['what time is it there','we love chill streams','answer my question pls','what\'s next week','the background!!','so cozy','this is my favourite kind of stream','you look tired lol','can you say hi to my mum','storytime storytime'],
  clip:['{name} told the craziest story on a chill stream at {venue} 😭','{name}\'s Q&A at {venue} got real for a second'],
  local:['{name} live from {venue} right now 📍'],
  comments:['chill streams are the best ones','the story at the end 😭','they answered my question!!','the background at {venue}','they\'re so real','more of these']}},
 studio:{ids:['edgewater.studio-stream','la-artsdistrict.studio','sp-studio.studio-stream','sy-studio.studio-stream','ld-studio.studio-stream','lg-yaba.studio-stream','worldcenter.screen-takeover','sp-masp.free-span','ld-soho.edit-night','birdbowl.bracket'],words:{angles:['live','clip','x'],
  beats:[talk(2.5),{action:16},{action:44}],
  chat:['the setup is crazy','the new lights!!','what are we doing today','the production value 😭','they\'ve gone pro','studio streams hit different','the overlay is clean','turn the music up'],
  clip:['{name}\'s new setup at {venue} is a whole TV studio now','the moment chat saw {name}\'s new studio'],
  local:['{name} streaming from {venue} today 🎥'],
  comments:['the glow up of the setup','production value is insane','they\'re like a TV show now','the lights 😍','remember when they streamed from their bedroom','pro era']}},
 podcast:{ids:['la-artsdistrict.podcast','knightcenter.panel','sy-icc.creator-panel','sp-expo.cosplay'],words:{angles:['clip','live'],
  beats:[{action:5,talking:true,seconds:3},{action:41},talk(2.5)],
  chat:['the guest is so funny','tell them about the thing','they\'re cooking','that\'s a clip','the mic is so good','ask about the beef'],
  clip:['{name} said THIS at {venue} and the room went quiet 😭','the best 40 seconds of {name}\'s panel at {venue}'],
  local:['{name} on the mic at {venue} today 🎙️'],
  comments:['they spoke facts','the room went silent','the guest\'s face 😭','full episode when','best panel of the day','that\'s going to get clipped everywhere']}},
 pitch:{ids:['worldcenter.pitch','la-paramount.pitch','sp-farialima.pitch','ld-kingscross.pitch','lg-civic.pitch','worldcenter.agency-lobby','sp-farialima.agency','lg-civic.agency','ld-kingscross.creator-day'],words:{angles:['vlog','live','story'],
  beats:[talk(3),{action:26},{action:2}],
  chat:['is this the big meeting','good luck!!','they\'re gonna sign you','don\'t mess it up 😭','the office is fancy','what are they offering','they\'re so nervous'],
  clip:['{name} vlogged the meeting at {venue} and it was more stressful than we thought 😭'],
  local:['{name} spotted going into {venue} 👀 a big deal coming?'],
  comments:['the nerves 😭','they\'re going to the top','the office is so nice','i hope they get it','the way they prepared','big things coming'],
  vlog:['I Pitched My Own Show At {venue}','Big Meeting At {venue} (Vlog)'],
  story:['big meeting today 🤞','can\'t say anything yet 🤐']}},
 withSomeone:{ids:['bayfront.picnic-with','vizcaya.sunset-with','la-runyon.with','la-griffith.sunset-with','sp-ibirapuera.picnic-with','sp-ibirapuera.sunset-with','sp-italia.dinner-with','sy-luna.wheel-with','ld-primrose.picnic','ld-soho.coffee-with','lg-link.night-walk','lg-landmark.sunset','ld-westfield.hide-seek','ld-chicken.interview'],words:{angles:['story','local','pap','live'],
  beats:[{action:10},{action:2},talk(2.5)],
  chat:['who\'s that 👀','they\'re so cute','is this a date??','introduce them','the vibes','chat calm down 😭','soft launch??'],
  clip:['{name} and {with} at {venue} 👀','the way {name} looks at {with} 😭'],
  local:['{name} and {with} spotted at {venue} 👀','{name} out with {with} at {venue} today'],
  comments:['they\'re so cute together','soft launch confirmed','the way they laughed 😭','i knew it','{venue} date is so romantic','protect them'],
  story:['{venue} with {with} 🤍','good day']}},
 spot:{ids:['la-erewhon.spot','la-lax.arrivals','la-rodeo.window','la-rodeo.cars','la-walkoffame.characters','sy-fishmarket.auction','la-melrose.sneakers','sp-dedge.get-in','la-comedystore.watch','sp-liberdade.karaoke','sy-quay.busk','tk-yoyogi.picnic','sy-botanic.picnic','sy-taronga.charity-stream'],words:{angles:['live','clip','local'],
  beats:[{action:23},{action:7},talk(2.5)],
  chat:['WHO IS THAT','zoom in zoom in','is that who i think it is','that costs HOW much 😭','guess the price','chat is going crazy','no way','they saw the camera'],
  clip:['{name} at {venue} and chat spotted something they didn\'t 😭','the price guess at {venue} was so far off 💀'],
  local:['{name} at {venue} today 👀'],
  comments:['the zoom in 😭','chat saw it first','the price was crazy','i love these streams','{venue} is always eventful','the reaction at the end']}},
 carpetStream:{ids:['sy-opera.gala-stream','sy-theatre.premiere','ld-piccadilly.screens','ld-airport.weekend'],words:{angles:['live','pap','local','clip'],
  beats:[{action:29,seconds:1.3},{action:43},{action:14}],
  chat:['RED CARPET','the outfit!!','who else is there','they belong here','the cameras 😭','wave at us','main character'],
  clip:['{name} on the carpet at {venue} looking like a whole celebrity'],
  local:['{name} arriving at {venue} tonight 📸'],
  comments:['they look like a movie star','the photographers loved them','from bedroom streams to this','the fit 🔥','they deserve this','icon']}},
};
const GROUP_OF:Record<string,Words>={};
for(const g of Object.values(GROUPS))for(const id of g.ids)GROUP_OF[id]=g.words;
// Anything else falls back on what kind of action it is.
const BY_KIT:Record<string,keyof typeof GROUPS>={sitdown:'talk',interview:'streetInterview',deal:'pitch',present:'studio',rest:'talk',entrance:'carpetStream',party:'withSomeone',pose:'spot',extra:'spot',hype:'spot'};

// ---- Who posts it ----
/** Your follower tier: 0 a few thousand, 1 tens of thousands, 2 hundreds of thousands, 3 millions. */
function tierOf(followers:number){return followers>=2e6?3:followers>=2e5?2:followers>=2e4?1:0;}
const LOCAL_PAGES:Record<string,[string,string][]>={
 vicecity:[['Miami Now','miami.now'],['305 Daily','305daily'],['Spotted Miami','spotted.miami']],
 sl_tokyo:[['Tokyo Nights','tokyonights.daily'],['Shibuya Now','shibuya.now'],['Spotted in Tokyo','spotted.tokyo']],
 sl_losangeles:[['LA Scene','la.scene'],['Spotted LA','spotted.la'],['Westside Daily','westside.daily']],
 sl_saopaulo:[['Sampa Agora','sampa.agora'],['SP Nightlife','sp.nightlife'],['Spotted SP','spotted.sp']],
 sl_sydney:[['Sydney Feed','sydney.feed'],['Spotted Sydney','spotted.syd'],['Eastern Suburbs','easties.daily']],
 sl_london:[['London Ends','londonends'],['Spotted London','spotted.ldn'],['East London Daily','eastlondon.daily']],
 sl_lagos:[['Lagos Gist','lagosgist'],['Island Gist','islandgist'],['Spotted Lagos','spotted.lagos']],
};
const CLIPPERS:[string,string][][]=[
 [['clips by kay','clipsbykay'],['chat went crazy','chatwentcrazy'],['irl moments','irl.moments']],
 [['Stream Clips HQ','streamclips.hq'],['IRL Clipz','irlclipz'],['Chat Clips','chatclips']],
 [['Streamer Updates','streamerupdates'],['Clip Nation','clipnation'],['IRL Daily','irl.daily']],
 [['Daily Stream Base','dailystreambase'],['Streamer News','streamernews'],['Clip Nation','clipnation']],
];
const NEWS_DESK:Record<string,string>={vicecity:'Miami 7 News',sl_tokyo:'Tokyo Evening News',sl_losangeles:'LA Channel 4',sl_saopaulo:'Jornal SP',sl_sydney:'Sydney Nine News',sl_london:'London Tonight',sl_lagos:'Lagos TV News'};
// Usernames for the comment sheets, a few from the city itself.
const COMMENTERS:Record<string,string[]>={
 vicecity:['dani.mia','jaylenthegoat','305kid'],sl_tokyo:['yuki_0402','ren.tk','haru__'],sl_losangeles:['brookelyn','ty.la','westsidemarco'],
 sl_saopaulo:['gabi.sp','lucas_mrq','juuh.santos'],sl_sydney:['bondi.jess','liam.au','tash_m'],sl_london:['kemi.ldn','harryyy','zainab.x'],
 sl_lagos:['tunde_x','ada.baby','seyi.wav'],
};
const COMMENTERS_ANY=['lunaa.x','its_marcus','nightowl','vibecheck','user8812','kaylaa','dre.jpg','mo_salah_fan','bigzee','sofiaaa'];

// ---- Picking ----
function hash(s:string){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rand(seed:string){let x=hash(seed)||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
const pick=<T,>(list:T[],r:()=>number)=>list[Math.floor(r()*list.length)%list.length];
function pickSome<T>(list:T[],n:number,r:()=>number){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a.slice(0,n);}
let lastAngle:Angle|null=null;
// Development previews (StreamFramePreview) pin the angle, or 'plain' for no frame.
let pinned:Angle|'plain'|null=null;
export function pinAngle(a:Angle|'plain'|null){pinned=a;}

/** The words for an action: its activity's, its group's, or its kind's. */
function wordsFor(id:string,kit:string):Words|null{
 const a=activityFor(id);if(a){const name=Object.entries(ACTIVITIES).find(([,x])=>x===a)?.[0];if(name&&BY_ACTIVITY[name])return BY_ACTIVITY[name];}
 return GROUP_OF[id]||(BY_KIT[kit]?GROUPS[BY_KIT[kit]].words:null);
}

/** The character's beats: the activity's own moves, in a loop that fills the clip. */
function beatsFor(id:string,w:Words):Beat[]{
 const a=activityFor(id) as any;
 if(!a)return w.beats||[talk(3)];
 // The looping scene moves (eat, vlog walk, cheer…) get two cycles' worth so a bite or a stroke isn't cut short.
 const seconds=(n:number)=>n>=55&&n<=63&&n!==57?2.4:undefined;
 return a.combo.slice(0,4).map((n:number)=>({action:n,seconds:seconds(n),musicMode:a.musicMode,talking:!!a.talking}));
}

/**
 * A frame for a Streamer Life place action (it went out live: result.stream), or null to play it plainly.
 * `game` gives the follower tier; without it the tier is read from how many watched.
 */
// How someone reposting a clip opens their caption.
const CLIP_LEADS=['did y’all see this 😭','nah look at this 💀','this was LIVE btw.','not me watching this 20 times.','the clip that’s on everyone’s fyp rn:','someone explain this 😭'];
const LOCAL_LEADS=['Did you see this? 👀','Caught on stream:','Spotted 📍','In case you missed it:','This happened today:'];
const X_LEADS=['🚨','this clip is everywhere rn','did you see this??','I can’t stop watching this.','the internet is not ready for this clip.'];
/** How far into the stream a clip was cut: 0:14:08 to 3:59:59. */
const vodTime=(r:()=>number)=>{const t=Math.floor(840+r()*13560),h=Math.floor(t/3600),m=Math.floor(t/60)%60,sec=t%60;return `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;};
const FANTASY_PLAIN=true;
export function streamSpec(result:any,game?:any):(Partial<FramePlan>&{kind:FrameKind})|null{
 // Fantasy World: deeds play plainly (you, the place, and how it went). The streamer frames below (live chat, clips,
 // posts) don't belong in the Realms; fantasy frames (a herald's scroll, a bard's song) would plug in here.
 if(FANTASY_PLAIN)return null;
 if(result?.kind!=='move'||!result.stream)return null;
 const m:any=moveOf(result.id);
 const w=wordsFor(result.id,result.kit||m?.kit||'');
 if(!w)return null;
 const week=game?.week??0,streams=game?.stream?.streams??0;
 const r=rand(`${result.id}|${week}|${streams}`);
 // About one action in five plays plainly: you, the room, and how the stream went.
 const plain=r()<.2;
 if(pinned==='plain'||(plain&&!pinned))return null;
 const followers=game?.stream?totalFollowers(game):(result.stream.viewers||0)*25;
 const tier=tierOf(followers);
 const city=m?.city||game?.star?.city||'vicecity';
 const cityName=({vicecity:'Miami',sl_tokyo:'Tokyo',sl_losangeles:'LA',sl_saopaulo:'São Paulo',sl_sydney:'Sydney',sl_london:'London',sl_lagos:'Lagos'} as Record<string,string>)[city]||'the city';
 // Which angle: the activity's own, the bigger ones only once you're big, and not the same one twice running.
 let angles=w.angles.filter(a=>(a!=='x'||tier>=2)&&(a!=='pap'||tier>=2)&&(a!=='news'||tier>=2||result.id.endsWith('swarm')));
 if(tier===0)angles=angles.filter(a=>a!=='x');
 if(angles.length>1&&lastAngle)angles=angles.filter(a=>a!==lastAngle);
 const weights=angles.map((a,i)=>(angles.length-i)+(a==='local'&&tier<=1?1.5:0)+(a==='clip'&&tier>=1?1:0));
 let roll=r()*weights.reduce((n,x)=>n+x,0),angle=angles[0];
 for(let i=0;i<angles.length;i++){roll-=weights[i];if(roll<=0){angle=angles[i];break;}}
 if(pinned)angle=pinned;
 lastAngle=angle;
 const seen=String(result.seen||m?.seen||'');
 const sub=(t:string)=>t.replace(/\{seen\}/g,seen).replace(/\{city\}/g,cityName);
 const subAll=(l:string[])=>l.map(sub);
 const beats=beatsFor(result.id,w);
 const people=[...(COMMENTERS[city]||[]),...COMMENTERS_ANY];
 const comments=subAll(pickSome([...w.comments,...pickSome(COMMENTS_ANY,2,r)],8,r));
 const sheet={sheet:true,commenters:pickSome(people,8,r)};
 const viewers=result.stream.viewers||0;
 // A post's reach: a local page or a small clipper's few thousand, up to millions on the big clip accounts.
 const reachViews=Math.round([9e3,7e4,7e5,5e6][tier]*(.55+r()*.9));
 // Shared clips say they're shares: a lead-in like a person reposting it, and where it was cut from.
 const platform=(result.stream.platform==='youtube'?'youtube':'twitch') as 'twitch'|'youtube';
 const source={platform,at:vodTime(r)};
 const share=(t:string,leads:string[])=>r()<.65?`${pick(leads,r)} ${t}`:t;
 switch(angle){
  case 'live':return {kind:'live',beats,caption:sub(seen),comments:subAll(pickSome([...w.chat,...pickSome(CHAT_ANY,3,r)],11,r)),variant:'stream',views:Math.round(viewers/.004),source};
  case 'clip':{const [n,h]=pick(CLIPPERS[tier],r);return {kind:'tiktok',beats,caption:share(sub(pick(w.clip,r)),CLIP_LEADS),tag:`original sound · ${h}`,comments,poster:{name:n,handle:'@'+h},views:reachViews,source,...sheet};}
  case 'local':{const [n,h]=pick(LOCAL_PAGES[city]||LOCAL_PAGES.vicecity,r);return {kind:'igPost',beats,caption:share(sub(pick(w.local,r)),LOCAL_LEADS),comments,poster:{name:n,handle:'@'+h},views:Math.round(reachViews*.6),source,...sheet};}
  case 'story':return {kind:'igStory',beats,caption:sub(pick(w.story||w.local,r)),tag:'{venue}',comments:subAll(pickSome(w.comments,3,r))};
  case 'vlog':return {kind:'youtube',beats,title:sub(pick(w.vlog||[`{name} at {venue}`],r)),comments};
  case 'x':{const [n,h]=pick(CLIPPERS[Math.max(2,tier)],r);return {kind:'x',beats,caption:share(sub(pick(w.clip,r)),X_LEADS),comments,poster:{name:n,handle:'@'+h},views:reachViews*2,commenters:sheet.commenters,source};}
  case 'news':{const [t,s]=pick(w.news||[[`{name} Draws A Crowd`,`The streamer was live from {venue} this afternoon`]],r);return {kind:'news',beats,title:sub(t),sub:sub(s),lines:[`${NEWS_DESK[city]||'Local News'} · live`,'Fans say they saw the post online',`More on ${cityName}'s streamers tonight`]};}
  case 'pap':return {kind:'paparazzi',beats,title:sub(pick([`{name} Out In ${cityName}`,`{name} Steps Out At {venue}`],r)),sub:sub(pick(w.local,r)).replace(/ ?[📍👀📸🧥🍾🔥]+/gu,'')};
 }
 return null;
}
