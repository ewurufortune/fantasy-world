// Streamer Life: awkward moments. Every so often something happens mid-stream that you have to answer live, and there
// is no safe middle answer: you get two choices that pull hard in opposite directions. Each choice plays its own
// reaction (what happens, and what chat says about it) and changes how the stream went before its result card shows:
// viewers, followers, tips, money, the controversy meter (heat) and burnout.
//
// The predicaments are loosely based on things that have really happened to streamers and people in public (a parent
// walking in, a stranger who won't be filmed, a sponsor's chair collapsing mid-ad, a card declined after promising to
// pay), fictionalised, with no real names.
//
// How it fits: classic-stream.js streamMove() calls rollMoment() after the stream is recorded. If a moment comes up,
// the record carries `moment` (the predicament, both choices and the stream's numbers after each) and the save holds a
// pending copy. The scene (CityScreens.tsx, StarSceneView) shows it before the result card; picking calls
// resolveMoment(), which puts the difference on the record. If the app closes before a pick, the stream stands as it was.
//
// Picking which moment: not every stream (CHANCE), never two streams in a row, never one of the last RECENT again, and
// only ones that fit where you are (`where`: place groups or place ids) and how big you are (`tier`: [min,max] of
// followerTier, 0 under 1K followers up to 4 at 1M+).

/** How often a stream gets a moment, once you've streamed a couple of times. */
export const CHANCE=.3;
/** How many of your last moments can't come back yet. */
export const RECENT=14;

/** What kind of place each Miami place is. Anywhere not listed (the World IRL Tour's cities) counts as public. */
export const PLACE_GROUP={
 bayfront:'public',worldcenter:'public',designdistrict:'public',jungleisland:'public',frost:'public',vizcaya:'public',
 venetianpool:'public',umiami:'public',crandon:'public',metromover:'public',knightcenter:'public',mia:'public',
 versailles:'food',
 edgewater:'studio',grovehouse:'studio',home:'studio',
 birdbowl:'sport',speedway:'sport',loandepot:'sport',gym:'sport',
 club:'night',yacht:'night',
};
/** The groups a stream counts as: its place's group, plus 'night' for a party and 'food' for a meal. */
export function groupsFor(m){
 const place=m?.place||'',out=new Set([PLACE_GROUP[place]||'public',place]);
 if(m?.kit==='party')out.add('night');
 if(/cook|mukbang|meal|eat|food|ventanita/.test(m?.id||''))out.add('food');
 return out;
}

// fx: v viewers ×, f followers × (below 0 means you lose followers), t tips ×, heat +/- on the controversy meter (0-3),
// cash money in dollars at the smallest size (it grows with your level), burn burnout (0-100).
// pose: how you react on screen (the scene maps it to a character move).
export const MOMENTS=[
 {id:'mom-walks-in',where:['studio'],pose:'facepalm',
  setup:'Your mom walks in behind you mid-stream with a laundry basket and asks, very loudly, if you’re “still doing the computer thing.” Chat starts typing her name before she’s even finished the sentence.',
  a:{label:'Put Mom on camera',pose:'laugh',fx:{v:1.6,f:1.8,t:1.4,burn:5},
   lines:['You pull her into frame. She tells chat a story about you crying at a school play, then asks what a “sub” is and whether it pays.','By the time she leaves, chat has voted her a better streamer than you.'],
   chat:['MOM STREAM MOM STREAM','she is the main character now','never seen {name} this red 😭']},
  b:{label:'Shut the door on her',pose:'arms',fx:{v:.8,f:.6,t:.8,burn:-2},
   lines:['You say “not now” without turning around and shut the door on her.','You can hear her talking to herself in the hallway for ten minutes, and so can your mic.'],
   chat:['locking out your own mom is crazy','she’s still out there 💀','apologise to her RIGHT NOW']}},
 {id:'stranger-no-film',where:['public','food','sport'],pose:'look',
  setup:'A man in a hi-vis vest with a name tag that says DENNIS stops right in front of your lens. He says he never agreed to be on anyone’s stream and wants it off, right now.',
  a:{label:'Keep filming, it’s public',pose:'point',fx:{v:1.5,f:1.1,heat:1},
   lines:['You tell him it’s a public place and keep the camera on him. He gets louder, chat gets louder, and people start filming you filming him.','A clip of the argument is going around before you’ve even walked away.'],
   chat:['he’s not wrong tho','W {name} doesn’t back down','this is going to be a whole video by tomorrow']},
  b:{label:'Apologise and turn away',pose:'plead',fx:{v:.85,f:1.3,t:1.2},
   lines:['You apologise, tilt the camera up at the sky and wait until he’s gone.','A few people in chat call it boring. A lot of new people say it’s the reason they followed.'],
   chat:['respect honestly','that’s how you do irl right','sky cam for 2 minutes lmao']}},
 {id:'fan-cries',where:['public','food','sport'],tier:[1,4],pose:'shy',
  setup:'A teenager spots you, freezes on the spot and bursts into tears. They tell you your streams got them through the worst year of their life.',
  a:{label:'Hug them, camera on',pose:'applause',fx:{v:1.3,f:1.7,t:1.8},
   lines:['You give them a long hug, sign their phone case and turn the camera so they can say hi to chat.','Their friend films it from the other side, and both clips make the whole internet soft for an evening.'],
   chat:['NOT ME CRYING TOO','protect this kid at all costs','{name} is a real one']},
  b:{label:'Turn it into a bit',pose:'laugh',fx:{v:1.6,f:.7,heat:1},
   lines:['You do a dramatic slow-motion run away from them for the camera. Chat laughs. The teenager stops crying and just looks embarrassed.','Their friend posts their side of it that night, and the comments are not on your side.'],
   chat:['LMAOOO the slow mo','ok that was kind of mean','their face 😬']}},
 {id:'ex-walks-in',where:['public','food','night'],pose:'look',
  setup:'Your ex walks in and sits a few tables away with their new partner, a personal trainer chat finds on Instagram in a minute. Chat recognises them in about four seconds and the messages turn into one long scream.',
  a:{label:'Go say hi, camera rolling',pose:'wave',fx:{v:1.9,f:1.3,heat:1},
   lines:['You walk straight over and introduce yourself to the new partner, live. Your ex stares at the camera, then at you, then at the exit.','It’s the most uncomfortable minute of your career and the most watched one.'],
   chat:['NO WAY THEY DID THAT','the secondhand embarrassment','this is cinema']},
  b:{label:'Grab your stuff and run',pose:'facepalm',fx:{v:.7,f:.9,burn:-4},
   lines:['You stop mid-sentence, grab your bag and walk out the side door without looking back.','Chat spams “RUN” and spends the rest of the stream asking what happened between you two.'],
   chat:['RUN RUN RUN','fastest exit in stream history','we need the full story']}},
 {id:'card-declined',where:['food','night'],pose:'facepalm',
  setup:'You told chat dinner was on you tonight. Then your card gets declined at the counter, in front of the cashier, the line behind you and everyone watching.',
  a:{label:'Make chat pay for it',pose:'plead',fx:{v:1.2,f:.7,t:2.6,heat:1},
   lines:['You put up a tip goal for the bill. Chat covers it in under a minute.','By morning the clip is called “streamer makes viewers pay for dinner,” and it has more views than anything you’ve made on purpose.'],
   chat:['we really paid for your food','tipped for the croquetas','this clip is going to follow you forever']},
  b:{label:'Wash dishes to pay it off',pose:'arms',fx:{v:1.4,f:1.6,t:1.3,burn:5},
   lines:['You ask the manager if you can work it off. They look at you for a long time, then hand you an apron.','The dish pit stream runs for forty minutes and somehow becomes the coziest thing you’ve ever done live.'],
   chat:['DISH PIT ARC','the manager is so done','scrub harder chat is watching']}},
 {id:'food-terrible',where:['food'],pose:'think',
  setup:'The owner brings out their brand-new dish, made just for you, and stands beside the table waiting for your verdict. It is honestly the worst thing you’ve tasted this year.',
  a:{label:'Tell them the truth',pose:'shrug',fx:{v:1.5,f:1.2,heat:1},
   lines:['You put the fork down and tell them, kindly but clearly, that it isn’t good. Their smile drops all at once.','The restaurant’s page posts about “streamers who expect free food” before you’ve left the parking lot.'],
   chat:['honesty arc','their face when you said it 😭','the restaurant is clapping back already']},
  b:{label:'Rave about it',pose:'praise',fx:{v:1,f:.85,t:1.2,cash:40},
   lines:['You call it amazing and clean the plate. The owner is thrilled and refuses to let you pay.','Chat saw exactly what your face did on the first bite and won’t stop posting it.'],
   chat:['LIAR LIAR','your eye twitched','the free meal was worth it tho']}},
 {id:'tts-roast',where:['studio','public'],pose:'look',
  setup:'A $50 text-to-speech tip reads out a very personal joke about your haircut in a robot voice, at full volume, while everyone is watching.',
  a:{label:'Laugh and read it again',pose:'laugh',fx:{v:1.3,f:1.4,t:1.8,burn:4},
   lines:['You laugh harder than anyone and read it back in an even worse robot voice.','Chat floods you with tips trying to get their own roasts read out.'],
   chat:['ok you can take a joke','READ MINE','the robot voice impression 💀']},
  b:{label:'Refund it and ban them',pose:'arms',fx:{v:.9,f:1.1,t:.5,burn:-4},
   lines:['You refund the fifty dollars on stream and ban the account.','Half of chat says it’s the right call. The other half spends the next hour testing what else gets an account banned.'],
   chat:['W mod energy','thin skin detected','respect the boundaries honestly']}},
 {id:'security-no-filming',where:['public','sport','food'],pose:'look',
  setup:'A security guard walks up and tells you there’s no filming allowed here. You’ve been streaming for twenty minutes already.',
  a:{label:'Argue your rights',pose:'point',fx:{v:1.7,f:1,heat:1},
   lines:['You argue with the guard, on camera, and refuse to stop. Two more guards show up.','They walk you out to the street, and you narrate the whole thing like a nature documentary.'],
   chat:['they’re not playing','GET THE CAMERA IN THEIR FACE','escorted out speedrun']},
  b:{label:'Thank them and leave',pose:'wave',fx:{v:.9,f:1.25,t:1.1},
   lines:['You thank the guard and walk out without a fuss.','You finish on the sidewalk, and chat says it’s the most polite they’ve ever seen you.'],
   chat:['character development','the guard waved back lol','polite {name} is weird but ok']}},
 {id:'kid-beats-you',where:['sport','public','studio'],pose:'facepalm',
  setup:'A ten-year-old challenges you and beats you so badly that the people around you start clapping for them.',
  a:{label:'Demand a rematch',pose:'point',fx:{v:1.5,f:1.05,burn:4},
   lines:['You demand a rematch, lose again and get visibly heated about it. The kid’s dad has to tell you to calm down.','Chat will never, ever let this go.'],
   chat:['LOST TO A CHILD TWICE','the dad stepping in 💀','clip it clip it clip it']},
  b:{label:'Crown them champion',pose:'applause',fx:{v:1.2,f:1.6,t:1.4},
   lines:['You put the kid on camera, introduce them as the new champion and give them your hat.','They wave to chat like a pro, and their mom asks for the clip.'],
   chat:['the kid is a natural','new co-host?','wholesome arc']}},
 {id:'wrong-streamer',where:['public','food','night','sport'],tier:[1,4],pose:'shy',
  setup:'A teenager in a Sidemen hoodie runs up screaming “Jynxzi!” You are not Jynxzi. They want a selfie anyway.',
  a:{label:'Play along as the other one',pose:'pose',fx:{v:1.6,f:.85,heat:1},
   lines:['You sign Jynxzi’s name and do a shoutout in his voice.','Jynxzi’s fans find the clip within the hour, and they are not amused.'],
   chat:['identity theft is not a joke','the impression was kinda good tho','their fans are coming 😬']},
  b:{label:'Correct them, a little hurt',pose:'shrug',fx:{v:1,f:1.4,t:1.1},
   lines:['You tell them who you actually are. They go red, then get curious, then follow you on the spot.','Chat welcomes the newest viewer and roasts them gently.'],
   chat:['welcome to the real stream','they really mixed you up 😭','converted a fan live']}},
 {id:'pants-split',where:['sport','public','night'],pose:'facepalm',
  setup:'Halfway through, your pants split at the seam with a sound the mic picks up perfectly. Everyone nearby heard it too.',
  a:{label:'Finish like nothing happened',pose:'praise',fx:{v:1.5,f:1.35},
   lines:['You don’t look down once. You finish the whole thing with your head high.','The clip is pinned within minutes, and chat starts calling you “the professional.”'],
   chat:['THE SOUND 😭','didn’t even flinch','legend behaviour']},
  b:{label:'Kill the stream instantly',pose:'facepalm',fx:{v:.6,f:.7,burn:-5},
   lines:['You shove the phone in your pocket and end it.','Chat assumes the worst, and the “what happened??” posts outnumber the actual clips.'],
   chat:['WHAT HAPPENED','stream died??','we heard something']}},
 {id:'sponsor-chair',where:['studio'],tier:[1,4],pose:'facepalm',
  setup:'You’re in the middle of reading the ad for your sponsored gaming chair when it collapses under you, live, mid-sentence.',
  a:{label:'Roast the sponsor',pose:'laugh',fx:{v:1.8,f:1.6,cash:-150},
   lines:['You lie on the floor and roast the chair, the brand and the guy who built it.','It’s the clip of the week. The brand quietly ends the rest of the deal.'],
   chat:['CODE BROKEN FOR 10% OFF','the ad read from the floor','best ad ever made honestly']},
  b:{label:'Stand up and finish the ad',pose:'pose',fx:{v:.9,f:.8,cash:120},
   lines:['You stand up, dust yourself off and finish the ad, word for word, standing.','The brand sends a bonus for professionalism. Chat says you’ve officially sold out.'],
   chat:['sold out','corporate {name} unlocked','the chair is in pieces and they’re still reading']}},
 {id:'search-history',where:['studio'],pose:'shy',
  setup:'You share your screen and, for one full second, your search bar shows what you last typed: “how to seem funny on camera.”',
  a:{label:'Read out the rest',pose:'laugh',fx:{v:1.4,f:1.5},
   lines:['You open your history and read your last ten searches out loud.','Chat finds every one of them painfully relatable, and “how to seem funny” becomes the stream’s catchphrase.'],
   chat:['how to seem funny on camera 😭','the honesty','search 7 was crazy']},
  b:{label:'Blame your cousin',pose:'shrug',fx:{v:1.7,f:.8},
   lines:['You claim your little cousin used your laptop.','Nobody believes it, and “the cousin” becomes a running joke you can’t shake.'],
   chat:['the cousin did it 💀','sure buddy','free the cousin']}},
 {id:'fell-asleep',where:['studio'],pose:'think',
  setup:'Seven hours in, you close your eyes “for one second.” When you open them, chat has been watching you sleep for forty minutes.',
  a:{label:'Make it a sleep stream',pose:'wave',fx:{v:1.4,f:1.2,t:1.8,burn:-8},
   lines:['You announce a sleep stream, get into bed and let chat buy alarms with tips.','You wake up four times to air horns, and you somehow feel better than you have all week.'],
   chat:['sleep stream gang','$5 for an air horn','goodnight {name}']},
  b:{label:'Slap your face and grind on',pose:'praise',fx:{v:1.2,f:1.45,burn:9},
   lines:['You splash water on your face, open two energy drinks and stream for three more hours.','Chat respects the grind. Your body does not, and you feel it all week.'],
   chat:['GRINDSET','the energy drink count is concerning','go to bed {name} 😭']}},
 {id:'neighbour-bangs',where:['studio'],pose:'look',
  setup:'Your neighbour bangs on the wall, then on your door, yelling about the noise, loud enough for the mic to catch every word.',
  a:{label:'Bring the neighbour on',pose:'wave',fx:{v:1.5,f:1.4,t:1.2},
   lines:['You open the door and introduce them to chat. They ask chat to vote on a curfew.','The vote says 11 PM, and the neighbour becomes a recurring character.'],
   chat:['NEIGHBOUR SEGMENT','they’re funnier than you','11pm curfew is fair']},
  b:{label:'Turn the music up',pose:'praise',fx:{v:1.8,f:.9,heat:1},
   lines:['You turn the music all the way up and keep going.','Your landlord emails before the stream ends, and the subject line is just your unit number.'],
   chat:['villain arc','the landlord email 💀','eviction speedrun']}},
 {id:'proposal',where:['public','food','night'],pose:'look',
  setup:'The couple right in front of your camera is in the middle of a proposal. The person on one knee glances up and sees the phone pointed at them.',
  a:{label:'Commentate it like a final',pose:'point',fx:{v:2,f:.9,heat:1},
   lines:['You commentate it like the last minute of a cup final. The answer is no.','Your commentary keeps going for one second too long, and that second goes everywhere.'],
   chat:['NOOOO','the commentary 💀','you should not have kept talking']},
  b:{label:'Point the camera away',pose:'shy',fx:{v:.8,f:1.4,t:1.3},
   lines:['You point the camera at the ground and step back to give them the moment.','Afterwards they come over to thank you, and chat calls it the classiest thing on the platform this week.'],
   chat:['class act','ground cam respect','wait what did they say??']}},
 {id:'hostile-raid',where:['studio'],tier:[1,4],pose:'look',
  setup:'A raid comes in from a bigger streamer you criticised months ago. Five hundred people arrive at once, and the first message is “say it to their face now.”',
  a:{label:'Say it again, louder',pose:'point',fx:{v:1.8,f:1.15,heat:1},
   lines:['You look into the camera and repeat every word.','The raiders lose it, your chat rallies behind you, and the commentary channels have their next video.'],
   chat:['THEY SAID IT AGAIN','no fear','this is war now']},
  b:{label:'Apologise and welcome them',pose:'bow',fx:{v:1.3,f:1.5,t:1.1},
   lines:['You apologise for the old comment and give the raider a real shoutout.','Some of the raiders stay and follow. A few of your old viewers call you soft.'],
   chat:['mature honestly','welcome raiders','the apology tour begins']}},
 {id:'dm-on-screen',where:['studio'],tier:[1,4],pose:'facepalm',
  setup:'A message pops up on screen from a famous streamer: “hey, can we talk about what happened last night?” Chat saw every word of it.',
  a:{label:'Read it out to chat',pose:'laugh',fx:{v:1.9,f:1.15,heat:1},
   lines:['You read it out and tell chat the whole story of last night.','The other streamer is not happy, and the story is on every clip page by midnight.'],
   chat:['WHAT HAPPENED LAST NIGHT','storytime!!!','they’re going to be mad']},
  b:{label:'Say nothing, change topic',pose:'shy',fx:{v:1.15,f:.85,burn:3},
   lines:['You close the message and start talking about the weather.','Chat speculates for the rest of the night. Your friend texts you later to say thanks.'],
   chat:['the weather??','we saw it','loyal friend tho']}},
 {id:'hot-wing',where:['food'],pose:'look',
  setup:'Chat crowdfunds the hottest wing on the menu, the one with a waiver. The cook comes out personally to tell you not to do it.',
  a:{label:'Eat the whole thing',pose:'praise',fx:{v:1.6,f:1.4,t:1.5,burn:5},
   lines:['You eat the whole wing. For four minutes you can’t speak, and for two of them you can’t see.','The cook shakes your hand afterwards. Chat ranks it the best four minutes of silence ever streamed.'],
   chat:['THE SWEAT','they can’t talk 😭','milk milk milk']},
  b:{label:'Refuse in front of everyone',pose:'arms',fx:{v:.8,f:.9,t:.4},
   lines:['You push the plate back and say there’s no amount of money that makes it worth it.','Chat asks for refunds, and “scared” gets spammed for ten minutes.'],
   chat:['SCARED','refund my 5 dollars','honestly smart']}},
 {id:'knockoff-merch',where:['public','food','night'],tier:[1,4],pose:'think',
  setup:'A proud fan shows you the hoodie they bought with your face on it. Your name is spelled wrong. It’s a knockoff from a site you’ve never heard of.',
  a:{label:'Call out the knockoff site',pose:'point',fx:{v:1.4,f:1.1,heat:1,cash:60},
   lines:['You put the hoodie on camera and go after the site that made it, by name.','Fans report it until it’s taken down, but the fan who bought it looks like they’ve been told off in public.'],
   chat:['report the site','scammers getting exposed','poor fan though']},
  b:{label:'Sign it anyway',pose:'applause',fx:{v:1.1,f:1.5,t:1.3},
   lines:['You sign it right over the misspelled name and tell them it’s a collector’s item now.','They’re over the moon, and the misspelling becomes a chat inside joke.'],
   chat:['collector’s edition','we have a new name now','W {name}']}},
 {id:'seagull-sandwich',where:['public'],pose:'look',
  setup:'A seagull swoops down and steals your entire sandwich out of your hand, live, in one clean move.',
  a:{label:'Chase it down the beach',pose:'run',fx:{v:1.6,f:1.3,burn:3},
   lines:['You chase it for a full minute, shouting at it, while three more gulls join in.','You don’t get the sandwich back, but the clip of you losing to birds goes everywhere.'],
   chat:['RUN','the seagull won','nature is undefeated']},
  b:{label:'Feed the rest to the gulls',pose:'shrug',fx:{v:1.1,f:1.2,t:1.5},
   lines:['You throw your chips into the air and let the gulls have the whole lunch.','About forty birds show up. Chat calls you the bird king and tips for a new lunch.'],
   chat:['bird king','you’ve made it worse','tipping for lunch']}},
 {id:'date-finds-out',where:['food','night'],pose:'shy',
  setup:'Halfway through dinner, your date notices the camera and asks if you’ve been streaming the whole time. You have.',
  a:{label:'Introduce them to chat',pose:'wave',fx:{v:1.8,f:1.2,heat:1},
   lines:['You turn the camera around and introduce them to forty thousand strangers. Their face says everything.','They leave before dessert. The clip doesn’t.'],
   chat:['NOT LIKE THIS','they did not know 😭','dessert for one']},
  b:{label:'End it and apologise',pose:'plead',fx:{v:.6,f:1.1,burn:-5},
   lines:['You end the stream on the spot and apologise properly.','Chat is annoyed about the cut, but the date stays, and you have a good night for once.'],
   chat:['where did the stream go','they ended it for the date??','good for them honestly']}},
 {id:'phone-fountain',where:['public'],pose:'facepalm',
  setup:'Your backup phone slips out of your pocket and lands in a fountain. Security is watching from across the plaza.',
  a:{label:'Jump in after it',pose:'run',fx:{v:1.6,f:1.3,heat:1},
   lines:['You climb in up to your knees and fish it out while a guard blows a whistle at you.','You’re thrown out of the plaza, soaking wet, still live.'],
   chat:['IN THE FOUNTAIN','the whistle 😭','was it worth it']},
  b:{label:'Let it go',pose:'shrug',fx:{v:.9,f:1,cash:-90},
   lines:['You look at it for a long moment, salute it and walk away.','Chat holds a funeral in the comments, and you buy a new one tomorrow.'],
   chat:['rip phone','salute 🫡','the respect for the plaza']}},
 {id:'rival-sets-up',where:['public','sport','food'],tier:[1,4],pose:'look',
  setup:'A rival streamer sets up ten metres away and starts pulling your crowd over to them, while they’re both live.',
  a:{label:'Challenge them on the spot',pose:'point',fx:{v:1.7,f:1.2,heat:1},
   lines:['You walk over and challenge them to whatever they’re doing, best of three, in front of both crowds.','Both streams merge into one loud mess, and both sets of fans say their side won.'],
   chat:['1v1 RIGHT NOW','the crowd chose you','this is the content']},
  b:{label:'Invite them into your stream',pose:'wave',fx:{v:1.3,f:1.5,t:1.1},
   lines:['You wave them over and do a collab, right there.','Their fans start following you too, and a couple of your loyal viewers call it a betrayal.'],
   chat:['collab arc?','unexpected alliance','betrayal honestly']}},
 {id:'lecture-lady',where:['public','food'],pose:'think',
  setup:'An older woman stops in front of your camera and tells you that people like you are wasting their lives talking to phones.',
  a:{label:'Debate her, live',pose:'point',fx:{v:1.7,f:1.05,heat:1},
   lines:['You argue back, with stats. She argues back, with forty more years of practice.','It goes on for fifteen minutes and the comments split straight down the middle.'],
   chat:['she’s winning','grandma is undefeated','why are you arguing with her 😭']},
  b:{label:'Let her take over the stream',pose:'applause',fx:{v:1.3,f:1.6,t:1.5},
   lines:['You hand her the camera. She gives chat ten minutes of life advice and tells someone named Kevin to call his mother.','Chat adores her and begs you to bring her back.'],
   chat:['GRANDMA STREAM','kevin call your mom','she should have her own channel']}},
 {id:'internet-drops',where:['studio'],pose:'facepalm',
  setup:'Your internet drops right before the biggest moment of the stream. Chat is frozen on your face mid-scream.',
  a:{label:'Run to the neighbour’s porch',pose:'run',fx:{v:1.4,f:1.3,burn:4},
   lines:['You grab your phone, run outside and finish the stream on mobile data from your neighbour’s porch.','The neighbour comes out in a robe halfway through, and chat is delighted.'],
   chat:['we’re back!!','porch stream lmao','who is that in the robe']},
  b:{label:'Call it a night',pose:'shrug',fx:{v:.7,f:.85,burn:-6},
   lines:['You post “internet died, see you tomorrow” and go to bed early.','Chat is annoyed, but you sleep for nine hours and feel human again.'],
   chat:['NOOOO','the cliffhanger','sleep well i guess']}},
 {id:'hater-in-person',where:['public','food','night','sport'],tier:[1,4],pose:'look',
  setup:'A delivery rider still in his Uber Eats jacket recognises you, walks right up and tells you, to your face and on your own stream, that your content is cringe.',
  a:{label:'Roast him back',pose:'point',fx:{v:1.6,f:1.1,heat:1},
   lines:['You roast his shoes, his haircut and his hobbies in about twenty seconds.','Your chat is screaming. His friends post the clip with a very different caption.'],
   chat:['OOOOOOH','the shoes comment 💀','that was personal']},
  b:{label:'Ask what you should fix',pose:'think',fx:{v:1.1,f:1.4,t:1.1},
   lines:['You ask him, seriously, what he’d change. He’s so thrown that he actually answers.','It turns into a real conversation, and he leaves as a reluctant follower.'],
   chat:['the hater got converted','mature king/queen behaviour','he gave real notes lol']}},
 {id:'eyebrow-dare',pose:'look',
  setup:'A huge tip arrives with a message: half your monthly rent if you shave off one eyebrow, live, right now.',
  a:{label:'Shave it off',pose:'praise',fx:{v:1.6,f:1.2,t:3},
   lines:['You do it in one go. It looks exactly as bad as you thought.','The tip clears, the clip goes wide, and you’ll be drawing on an eyebrow for the next month.'],
   chat:['THEY ACTUALLY DID IT','the eyebrow 😭','a legend and a fool']},
  b:{label:'Refuse and send it back',pose:'arms',fx:{v:.9,f:1.6,t:.3},
   lines:['You refund the whole tip and say your face isn’t for sale.','Some of chat calls you boring. The rest respect it more than they expected to.'],
   chat:['face not for sale','boring but fair','i would’ve done it']}},
 {id:'drunk-guest',where:['night','studio'],pose:'facepalm',
  setup:'Your collab guest is clearly drunk and starts insulting your chat by username, one by one.',
  a:{label:'Kick them off the stream',pose:'arms',fx:{v:1,f:1.3},
   lines:['You cut their mic, walk them to a car and come back to apologise to chat.','Chat appreciates it. The guest posts a sad story about you the next morning.'],
   chat:['W protecting chat','the mic cut was clean','they’re posting about you now']},
  b:{label:'Let the chaos run',pose:'laugh',fx:{v:1.8,f:1,heat:1},
   lines:['You let them keep going. They get through about three hundred usernames.','It’s chaos, it’s clipped, and half the people they insulted are now proudly using it as their bio.'],
   chat:['I GOT ROASTED','do me next','this is so wrong 😭']}},
 {id:'rival-soda',tier:[2,4],pose:'think',
  setup:'Your sponsor’s biggest competitor messages you mid-stream: they’ll pay you right now to take one sip of their drink on camera.',
  a:{label:'Take the money and sip',pose:'pose',fx:{v:1.2,f:.75,cash:300,heat:1},
   lines:['You take the sip and say “refreshing” with a straight face.','The money lands, and so does an angry email from your actual sponsor.'],
   chat:['sold out live','your sponsor is watching','refreshing 💀']},
  b:{label:'Pour it out on camera',pose:'point',fx:{v:1.4,f:1.3,cash:60},
   lines:['You pour the can out slowly, staring into the camera.','Your sponsor sends a thank-you bonus, and the competitor unfollows you.'],
   chat:['LOYALTY','the slow pour','they didn’t even blink']}},
 {id:'outfit-roast',where:['public','food','night'],tier:[1,4],pose:'shy',
  setup:'You roast a stranger’s outfit for chat. Chat immediately tells you the stranger is Marco Reyes, a striker with ten million followers, who is standing right there, and who heard every word.',
  a:{label:'Double down',pose:'point',fx:{v:1.8,f:1.1,heat:1},
   lines:['You tell Marco Reyes, politely, that the outfit is still a crime. His teammates fall over laughing.','Marco does not laugh, and his fans flood your comments.'],
   chat:['DOUBLED DOWN','his whole team heard','we are being raided by football fans']},
  b:{label:'Apologise and ask for a photo',pose:'plead',fx:{v:1.2,f:1.4,t:1.2},
   lines:['You apologise and ask for a photo. He laughs it off and poses with you.','The photo does better than anything you’ve posted this month.'],
   chat:['saved it','the photo is fire','smooth recovery']}},
 {id:'lost-kid',where:['public'],pose:'look',
  setup:'A little kid who can’t find their parents grabs your hand and won’t let go. A lot of people are watching.',
  a:{label:'Ask chat to help find them',pose:'point',fx:{v:1.4,f:1.4,heat:1},
   lines:['You put the kid’s description on stream and chat finds the parents in six minutes.','The parents are grateful, then furious that their child was on a live stream.'],
   chat:['FOUND THEM','chat is the best search party','the parents don’t look happy']},
  b:{label:'Turn the camera off for this',pose:'shy',fx:{v:.8,f:1.25,t:1.2},
   lines:['You put the camera away and walk the kid to security yourself.','When you come back, you just tell chat it’s handled, and they trust you.'],
   chat:['where’d they go','everything ok?','trust {name} on this']}},
 {id:'portrait-gift',where:['public','food','studio'],tier:[1,4],pose:'shy',
  setup:'A fan named Delia gives you a hand-painted portrait of you that took her three months. It looks nothing like you. Chat thinks it looks like a potato.',
  a:{label:'Hang it up proudly',pose:'applause',fx:{v:1.1,f:1.5,t:1.4},
   lines:['You hang it behind your setup and say it’s staying there forever.','The fan cries, and “the potato” becomes your channel mascot.'],
   chat:['THE POTATO STAYS','channel mascot','this is love']},
  b:{label:'Tell her it’s not you',pose:'shrug',fx:{v:1.5,f:.8,heat:1},
   lines:['You squint at it and ask, honestly, who it’s supposed to be.','It’s funny for exactly one second, and then it’s really not.'],
   chat:['NO WHY 😭','three months!!','the fan’s face']}},
 {id:'breakup-text',pose:'look',
  setup:'Your partner texts you that it’s over, right while you’re live. Chat sees your face change before you can say anything.',
  a:{label:'Tell chat everything',pose:'plead',fx:{v:1.9,f:1.15,burn:10},
   lines:['You read the text out and tell chat the whole story.','The stream becomes a three-hour group therapy session, and the clip makes the rounds.'],
   chat:['we’re here for you','storytime but sad','too much info maybe']},
  b:{label:'Fake a smile and carry on',pose:'pose',fx:{v:1,f:.9,burn:4},
   lines:['You put the phone face down and keep going like nothing happened.','Chat can tell. Nobody says it. You feel it for the rest of the week.'],
   chat:['you ok?','smile looks forced','we noticed {name}']}},
 {id:'hot-mic-vent',where:['studio'],pose:'facepalm',
  setup:'You think you muted your mic to vent about a regular viewer. You didn’t. They heard every word, and so did everyone else.',
  a:{label:'Stand by what you said',pose:'arms',fx:{v:1.6,f:.9,heat:1},
   lines:['You unmute and say you meant every word.','The viewer leaves, posts a thread about it, and the thread goes further than you’d like.'],
   chat:['oh no','not the regular','the thread is long']},
  b:{label:'Apologise to them directly',pose:'plead',fx:{v:1.1,f:1.2,t:1.2},
   lines:['You apologise to them by name, live, without making excuses.','They accept it. Chat says it’s the most real you’ve ever been.'],
   chat:['real apology','respect','they forgave you 🙏']}},
 {id:'rage-quit',where:['studio','sport'],pose:'facepalm',
  setup:'You lose in the dumbest possible way, live, after telling chat for an hour that you couldn’t possibly lose.',
  a:{label:'Rage at the desk',pose:'point',fx:{v:1.6,f:1,burn:5},
   lines:['You slam the desk so hard your camera falls over.','The clip of the camera falling becomes the most-watched thing on your channel.'],
   chat:['THE CAMERA FELL','rage quit speedrun','clip clip clip']},
  b:{label:'Give chat the controller',pose:'laugh',fx:{v:1.2,f:1.35,t:1.4},
   lines:['You laugh, hand the next round to chat, and they make every decision by vote.','Chat does even worse than you did, and everyone has a great time.'],
   chat:['chat plays!!','we are so bad','best stream in weeks']}},
 {id:'lookalike',where:['public','food','night'],tier:[2,4],pose:'look',
  setup:'A street performer in a perfect copy of your outfit is charging tourists twenty dollars for photos with “you.” There’s a line.',
  a:{label:'Challenge them to a look-off',pose:'pose',fx:{v:1.7,f:1.4},
   lines:['You walk up and challenge them to a look-off, judged by the tourists in line.','You lose two votes to one. The lookalike follows you afterwards.'],
   chat:['LOOK OFF','you lost to yourself','the lookalike is better tbh']},
  b:{label:'Take over their photo line',pose:'arms',fx:{v:1.1,f:.9,heat:1,cash:100},
   lines:['You tell the line the real one is here and start charging twenty dollars yourself. The lookalike leaves without a word.','You make good money. A local news page posts that you “stole a street performer’s job.”'],
   chat:['the boos 💀','fair but harsh','they were making rent']}},
 {id:'follow-fan',where:['public','food','night'],tier:[2,4],pose:'look',
  setup:'Chat points out that the same fan has followed you to your last three stops today, and they’re standing just behind you again.',
  a:{label:'Call them out on stream',pose:'point',fx:{v:1.4,f:1,heat:1},
   lines:['You turn around and ask them, on camera, why they keep showing up.','They panic and run. Half the comments say you scared a harmless fan.'],
   chat:['they ran','that was scary','safety first though']},
  b:{label:'Talk to them off camera',pose:'shy',fx:{v:.8,f:1.2,burn:-2},
   lines:['You put the phone down and have a quiet word. They apologise and head home.','You tell chat it’s sorted, and you feel a lot safer.'],
   chat:['handled','good call','stay safe']}},
 {id:'trend-dance',where:['public','night'],pose:'shy',
  setup:'A group of teenagers asks you to do the trending dance with them on camera. You don’t know a single step of it.',
  a:{label:'Freestyle with full confidence',pose:'dance',fx:{v:1.6,f:1.5},
   lines:['You do something no one has ever seen, with total commitment.','The teenagers love it, the clip goes up on their account, and people start stitching it.'],
   chat:['THAT IS NOT THE DANCE','but the confidence','new trend unlocked']},
  b:{label:'Say no and walk on',pose:'arms',fx:{v:.8,f:.8,heat:1,burn:-5},
   lines:['You tell them you don’t do dances and keep walking.','You get to finish your walk in peace. They post a clip of you saying no, with a caption calling you a snob.'],
   chat:['they’re posting it','that was cold','just dance next time']}},
 {id:'bumped-flight',where:['mia'],pose:'facepalm',
  setup:'The gate agent tells you your flight is overbooked and you’ve been bumped to tomorrow, right as you announce your trip to chat.',
  a:{label:'Livestream your complaint',pose:'point',fx:{v:1.5,f:1.1,heat:1},
   lines:['You turn the camera on the gate agent and ask for a manager, live.','The airline’s social team replies within the hour. So do a lot of angry people who don’t like you.'],
   chat:['MANAGER MANAGER','the agent is just doing their job','airline replied lol']},
  b:{label:'Take the voucher and nap',pose:'shrug',fx:{v:.8,f:1,cash:200,burn:-6},
   lines:['You take the travel voucher and fall asleep across three chairs.','Chat watches you sleep for an hour, and you get paid to wait.'],
   chat:['voucher W','sleeping at the gate','airport stream ASMR']}},
 {id:'rent-tip',tier:[1,4],pose:'look',
  setup:'A viewer tips you a thousand dollars, then messages ten minutes later begging for it back. They say it was their rent.',
  a:{label:'Refund it on stream',pose:'bow',fx:{v:1.2,f:1.6,t:0},
   lines:['You refund every cent, live, and tell them to look after themselves first.','It takes your tips for the night down to nothing, and chat calls you the most decent person on the platform.'],
   chat:['W HUMAN','they got their rent back','respect forever']},
  b:{label:'No refunds, a tip is a tip',pose:'arms',fx:{v:1.4,f:.7,t:3,heat:1},
   lines:['You keep it and say the rules are the rules.','By morning there’s a video titled “streamer keeps fan’s rent money.”'],
   chat:['that’s cold','rules are rules i guess','oh this is going to be bad']}},
 {id:'old-post',tier:[2,4],pose:'facepalm',
  setup:'Chat digs up a cringe post you made when you were fifteen and puts it in front of everyone.',
  a:{label:'Read it out dramatically',pose:'laugh',fx:{v:1.4,f:1.4},
   lines:['You read it like a Shakespeare speech, with hand gestures.','Chat finds three more, and you read those too.'],
   chat:['THE POETRY','fifteen year old {name} was going through it','read the next one']},
  b:{label:'Say it’s fake',pose:'arms',fx:{v:1.8,f:.8,heat:1},
   lines:['You say a clipper faked it.','A Reddit mod posts the archive link within a minute.'],
   chat:['ARCHIVE LINK','it’s real 💀','denial era']}},
 {id:'fan-waiter',where:['food'],pose:'shy',
  setup:'Your waiter is a huge fan and keeps leaning into frame to answer chat questions. The manager is watching from the kitchen door.',
  a:{label:'Make them co-host',pose:'applause',fx:{v:1.4,f:1.5,t:1.3,burn:3},
   lines:['You pull up a chair for them and they co-host the rest of the meal.','The manager makes them finish their shift an hour late, but they say it was worth it.'],
   chat:['WAITER CO HOST','they’re so funny','give them a channel']},
  b:{label:'Ask for a different server',pose:'arms',fx:{v:1.1,f:.8,heat:1,burn:-4},
   lines:['You quietly ask the manager for a new server. Your waiter’s face falls.','Chat saw the whole thing and isn’t letting it go.'],
   chat:['NOT THE WAITER','that was cold','they were just excited']}},
 {id:'chat-picks-haircut',pose:'look',
  setup:'Chat spends an hour building a huge tip goal: if it fills, they get to choose your next haircut. It just filled.',
  a:{label:'Honour it, whatever it is',pose:'praise',fx:{v:1.7,f:1.4,t:1.4,cash:-60},
   lines:['Chat votes for a bowl cut. You book the barber on stream.','The bowl cut is real, it’s live, and it’s the most clipped moment of your month.'],
   chat:['BOWL CUT BOWL CUT','they actually did it','it… kind of works?']},
  b:{label:'Back out of the deal',pose:'shrug',fx:{v:.9,f:.75,t:.3,heat:1},
   lines:['You tell chat you were joking and refund what you can.','Chat calls you a coward, and the goal screenshot follows you for weeks.'],
   chat:['COWARD','we had a deal','screenshot saved']}},
 {id:'live-wipeout',where:['sport','public'],pose:'facepalm',
  setup:'You wipe out hard, in front of everyone, live. You’re fine, but your knee is bleeding and people are filming.',
  a:{label:'Get up and go again',pose:'praise',fx:{v:1.5,f:1.45,burn:5},
   lines:['You get straight back up and go again. And again. On the third try you land it.','The crowd cheers, and chat makes a montage of every fall.'],
   chat:['NEVER GIVE UP','the third try 🔥','montage incoming']},
  b:{label:'Call it and get it patched',pose:'shrug',fx:{v:.8,f:.95,burn:-4},
   lines:['You stop, find a first aid kit and end early.','Chat sends get-well tips, and you’re fine by the weekend.'],
   chat:['get well soon','smart honestly','the knee 😬']}},
 {id:'chat-says-ugly',where:['studio'],tier:[0,2],pose:'look',
  setup:'There are only twelve people watching, and one of them has been typing that you should quit, every two minutes, for an hour.',
  a:{label:'Make the hater a mod',pose:'laugh',fx:{v:1.3,f:1.5,t:1.2},
   lines:['You make them a moderator, on the spot. They’re so confused that they start actually moderating.','Chat thinks it’s the funniest thing they’ve seen, and the hater sticks around.'],
   chat:['modded the hater 😭','power changes people','they’re actually good at it']},
  b:{label:'Rant about them for 10 minutes',pose:'point',fx:{v:1.6,f:.75,burn:4},
   lines:['You spend ten minutes telling the hater exactly what you think of them.','They win. Three of your other viewers leave.'],
   chat:['ignore them','we lost three people','this is what they wanted']}},
 {id:'cosplay-confusion',where:['public'],tier:[1,4],pose:'shy',
  setup:'A group in elaborate costumes asks you to judge their contest, live. You have no idea what show any of them are from.',
  a:{label:'Pretend you know every one',pose:'point',fx:{v:1.5,f:1.05,heat:1},
   lines:['You judge with total confidence and call the winner by the wrong character’s name.','The fandom finds out, and the comments become a lecture.'],
   chat:['WRONG CHARACTER','the fandom is coming','confidence is everything except here']},
  b:{label:'Admit it and let them teach you',pose:'think',fx:{v:1.2,f:1.5,t:1.2},
   lines:['You admit you’ve never seen it, and each of them gives you a thirty-second pitch.','You promise to watch the show live next week, and they all follow you.'],
   chat:['WATCH IT','the pitches were fire','new fandom unlocked']}},
];

// Controversies. When a wild stream starts one (classic-stream.js riskRoll), it plays straight after that stream as its
// own scene: the post that broke it (`post`, from a real outlet or account), then two answers that pull opposite ways.
// The first always cools things down and costs you something; the second always makes it worse and pays in numbers.
// They replace the old Controversy strip on the Live tab, which had an Address button and a one-line toast.
export const CONTROVERSIES=[
 {id:'contro-dexerto',pose:'facepalm',
  post:{who:'Dexerto',handle:'@Dexerto',text:'Miami streamer {name} crosses the line live. Clip is already at 2M views.'},
  setup:'By the time you log off, Dexerto has the clip on its front page. penguinz0 is reacting to it in his monotone, and your mentions on X are a wall of red.',
  a:{label:'Post an apology video',pose:'plead',fx:{v:.85,f:.7,t:.8,heat:-1},
   lines:['You film it in one take at your desk. No music, no excuses, just you saying you got it wrong.','Half the comments say it’s sincere. The other half count how many times you blinked. Dexerto updates the headline: “…has apologised.”'],
   chat:['respect for owning it','the blinking 💀','ok we move on']},
  b:{label:'Go back live and double down',pose:'point',fx:{v:1.7,f:1.25,t:1.5,heat:1,cash:-300},
   lines:['You go straight back live and play the clip again, louder, with commentary.','It’s the biggest crowd you’ve ever had. G FUEL emails to say they’re pausing your code “while they review.”'],
   chat:['{name} DID IT AGAIN','G FUEL fumbled','this is either genius or the end']}},
 {id:'contro-dramaalert',pose:'look',
  post:{who:'DramaAlert',handle:'@DramaAlert',text:'🚨 #DramaAlert {name} under fire after last night’s stream. Full story tonight.'},
  setup:'DramaAlert posts it at 2 AM with a siren emoji. Keemstar wants you on the show tomorrow night, and Asmongold has already watched the clip twice with his chat voting on whether you’re finished.',
  a:{label:'Go on DramaAlert and explain',pose:'think',fx:{v:1.3,f:.95,heat:-1},
   lines:['You sit in a call with Keemstar for forty minutes and walk through exactly what happened.','He calls it “a fair explanation,” which from him is a standing ovation. The interview clip does better than the clip that started it.'],
   chat:['keem was actually fair??','W explanation','case closed']},
  b:{label:'Drop a diss track about all of them',pose:'dance',fx:{v:1.6,f:1.3,t:1.3,heat:1,burn:6},
   lines:['You make a beat in FL Studio on stream and record a diss track about everyone talking about you.','It’s bad. It’s also top of SoundCloud’s trending chart by morning, and the commentary channels have a second video to make.'],
   chat:['THE BARS 😭','asmon is gonna react to this too','certified banger (it is not)']}},
 {id:'contro-sponsor',tier:[1,4],pose:'facepalm',
  post:{who:'Megan (Secretlab)',handle:'text message',text:'Call me before you go live again.'},
  setup:'Your Secretlab rep, Megan, texts you a screenshot of the clip with no message. Then a second text. A thread with four thousand replies is asking whether Secretlab still stands with you.',
  a:{label:'Delete the VOD and call Megan',pose:'plead',fx:{v:.8,f:.8,t:.7,heat:-1},
   lines:['You delete the VOD, run a week of quiet streams and call Megan before breakfast.','Secretlab keeps you on. Chat calls it corporate. Your manager calls it the smartest thing you’ve done all year.'],
   chat:['corporate {name} 😔','smart tbh','the VOD is on youtube anyway lol']},
  b:{label:'Tell Secretlab to drop you, live',pose:'arms',fx:{v:1.5,f:1.4,t:1.6,heat:1,cash:-500},
   lines:['You read Megan’s text out live and say that if they want to leave, they can leave.','Secretlab ends the deal by email an hour later. Chat crowdfunds you a $40 IKEA chair as a joke, and it becomes the stream’s whole bit.'],
   chat:['IKEA CHAIR ARC','bro chose violence','secretlab in shambles']}},
 {id:'contro-newtimes',pose:'look',
  post:{who:'Miami New Times',handle:'@MiamiNewTimes',text:'Streamers Are Ruining Miami Again. This Week: {name}.'},
  setup:'Miami New Times runs it with a screenshot from your stream. A Miami-Dade commissioner shares it with “Not in our city.” Your DMs are half threats, half fan mail.',
  a:{label:'Go back and make it right',pose:'plead',fx:{v:1.1,f:1.2,t:.9,heat:-1,cash:-150},
   lines:['You go back the next morning, on camera, apologise to the people who were there and pay for the trouble out of your own pocket.','Miami New Times runs a follow-up: “The Streamer Came Back.” Locals in the comments say fair play.'],
   chat:['ok that’s actually decent','paid out of pocket 😮','new times follow-up lol']},
  b:{label:'Say Miami should be thanking you',pose:'point',fx:{v:1.6,f:1.2,t:1.4,heat:1},
   lines:['You go live from Ocean Drive and tell the commissioner the tourism board should be paying you.','WSVN and Local 10 both run the clip at six. Out-of-towners love it. Locals do not.'],
   chat:['MIAMI OWES YOU','the commissioner is typing…','local 10 at 6 lmaooo']}},
 {id:'contro-lsf',tier:[0,2],pose:'shy',
  post:{who:'r/LivestreamFail',handle:'11.2K upvotes',text:'who even is this'},
  setup:'Reddit’s r/LivestreamFail has your clip at the top of the page. It’s the most people who have ever heard of you, and almost all of them are angry.',
  a:{label:'Own it in the thread yourself',pose:'think',fx:{v:1.2,f:1.5,heat:-1},
   lines:['You make an account, post a long comment owning it and answer questions for an hour.','The top reply: “ok this is actually based.” A few hundred of them come to your next stream just to see.'],
   chat:['the reddit arc','we came from LSF','based reply ngl']},
  b:{label:'Print “who even is this” shirts',pose:'laugh',fx:{v:1.5,f:1.3,t:1.5,heat:1,cash:200},
   lines:['You put “who even is this” on a shirt by midnight and sell it on stream.','It sells. The thread gets a second post: “they’re profiting off it now.” It gets more upvotes than the first.'],
   chat:['BUYING ONE','profiting off the hate is crazy','merch drop of the year']}},
];

const POSE_KEYS=new Set(['facepalm','look','shy','think','laugh','arms','point','plead','wave','applause','praise','shrug','pose','bow','run','dance']);

/** Money scales with your level: what's a lot at 500 followers is nothing at 5 million. */
const CASH_SCALE=[1,3,10,40,150];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

/** The moments that could come up on a stream: right place, right size, not one you've had lately. */
export function eligible(st,m,tier){
 const groups=groupsFor(m),recent=new Set(st.momentLog||[]);
 return MOMENTS.filter(x=>!recent.has(x.id)&&(!x.where||x.where.some(g=>groups.has(g)))&&(!x.tier||(tier>=x.tier[0]&&tier<=x.tier[1])));
}

/** What a choice does to a recorded stream: the numbers after it, and the difference to put on the save. */
function outcome(rec,fx,tier,peakBefore){
 const viewers=Math.max(3,Math.round(rec.viewers*(fx.v??1)));
 const followers=Math.round(rec.followers*(fx.f??1));
 const clips=Math.round(rec.clips*Math.max(0,fx.f??1));
 const tips=Math.round(rec.tips*(fx.t??1));
 const cash=Math.round((fx.cash||0)*CASH_SCALE[tier]);
 return {rec:{...rec,viewers,followers,clips,tips,peak:viewers>peakBefore},
  d:{followers:followers-rec.followers,clips:clips-rec.clips,tips:tips-rec.tips,cash,heat:fx.heat||0,burn:fx.burn||0,viewers}};
}

/**
 * Called after a stream is recorded. Maybe puts an awkward moment on it. `roll(tag)` is the stream's own dice
 * (classic-stream.js liveRoll), `tier` the stream's level band, `peakBefore` your peak before this stream.
 * Returns the moment for the scene, or null.
 */
export function rollMoment(s,st,m,rec,{roll,tier,peakBefore,on,other,force=null,controversy=false}){
 st.momentLog=st.momentLog||[];
 let pick=force?[...MOMENTS,...CONTROVERSIES].find(x=>x.id===force):null;
 // A stream that started a controversy gets one, whatever else: not the one you had last, and one that fits your size.
 if(!pick&&controversy){
  const pool=CONTROVERSIES.filter(x=>x.id!==st.lastControversy&&(!x.tier||(tier>=x.tier[0]&&tier<=x.tier[1])));
  pick=pool[Math.floor(roll('controversypick')*pool.length)]||null;
  if(pick)st.lastControversy=pick.id;
 }
 if(!pick){
  if(st.streams<3)return null;
  if(st.momentAt!=null&&st.streams-st.momentAt<2)return null;
  if(roll('moment')>=CHANCE)return null;
  const pool=eligible(st,m,tier);
  if(!pool.length)return null;
  pick=pool[Math.floor(roll('momentpick')*pool.length)];
 }
 const key=`${s.week}:${st.streams}:${pick.id}`;
 const opts=[pick.a,pick.b].map(o=>({label:o.label,pose:o.pose,lines:o.lines,chat:o.chat,...outcome(rec,o.fx,tier,peakBefore)}));
 st.momentAt=st.streams;
 st.momentLog=[...st.momentLog.filter(x=>x!==pick.id),pick.id].slice(-RECENT);
 st.moment={key,on,other,peakBefore,base:{viewers:rec.viewers},options:opts.map(o=>o.d)};
 const name=String(s.player?.name||'You');
 const post=pick.post?{...pick.post,text:pick.post.text.replace(/\{name\}/g,name)}:null;
 return {key,id:pick.id,kind:CONTROVERSIES.includes(pick)?'controversy':'moment',post,setup:pick.setup,pose:pick.pose,options:opts.map(({d,...o})=>({...o,fx:d}))};
}

/**
 * The player picked choice `i` (0 or 1) of the pending moment `key`: puts the difference on the save. Picking twice,
 * or a moment that's gone, does nothing. Returns what changed, or null.
 */
export function resolveMoment(s,st,key,i){
 const p=st.moment;
 if(!p||p.key!==key||!p.options[i])return null;
 const d=p.options[i];st.moment=null;
 st.followers[p.on]=Math.max(0,st.followers[p.on]+d.followers);
 st.followers[p.other]=Math.max(0,st.followers[p.other]+d.clips);
 if(s.player)s.player.money=(s.player.money||0)+d.tips+d.cash;
 st.weeks[s.week]=(st.weeks[s.week]||0)+d.followers+d.clips;
 const y=new Date(s.date).getUTCFullYear(),yr=st.years?.[y];
 if(yr){yr.gained+=d.followers+d.clips;yr.byPlatform[p.on]=(yr.byPlatform[p.on]||0)+d.followers;yr.byPlatform[p.other]=(yr.byPlatform[p.other]||0)+d.clips;}
 // The peak: this stream's viewers move with the choice, so the peak is worked out again from before it.
 if(st.peak===p.base.viewers)st.peak=Math.max(p.peakBefore,d.viewers);else st.peak=Math.max(st.peak,d.viewers);
 const best=st.weekBest?.[s.week];
 if(best&&best.viewers===p.base.viewers)best.viewers=d.viewers;
 if(d.heat)st.heat=clamp((st.heat||0)+d.heat,0,3);
 if(d.burn){const w=s.wellness||(s.wellness={});w.burnout=clamp(Math.round((w.burnout||0)+d.burn),0,100);}
 return d;
}

export {POSE_KEYS};
