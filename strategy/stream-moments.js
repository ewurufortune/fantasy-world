// Fantasy World: awkward moments (seeded from Going Live's stream moments; internal names kept). Every so often
// something happens in the middle of a deed that you have to answer on the spot, and there is no safe middle answer:
// you get two choices that pull hard in opposite directions. Each choice plays its own reaction (what happens, and what
// the crowd shouts about it) and changes how the deed went before its result card shows: onlookers, bannermen,
// tribute, money, the scandal meter (heat) and burnout.
//
// How it fits: classic-stream.js streamMove() calls rollMoment() after the deed is recorded. If a moment comes up,
// the record carries `moment` (the predicament, both choices and the deed's numbers after each) and the save holds a
// pending copy. The scene (CityScreens.tsx, StarSceneView) shows it before the result card; picking calls
// resolveMoment(), which puts the difference on the record. If the app closes before a pick, the deed stands as it was.
//
// Picking which moment: not every deed (CHANCE), never two deeds in a row, never one of the last RECENT again, and
// only ones that fit where you are (`where`: place groups or place ids) and how big you are (`tier`: [min,max] of
// followerTier, 0 under 1K bannermen up to 4 at 1M+).

/** How often a stream gets a moment, once you've streamed a couple of times. */
export const CHANCE=.3;
/** How many of your last moments can't come back yet. */
export const RECENT=14;

/** What kind of place each place in the Realms is. Anywhere not listed counts as public. */
export const PLACE_GROUP={
 winterfell:'public',castleblack:'public',kingslanding:'public',minastirith:'public',rivendell:'public',novigrad:'public',
 lanternwaste:'public',mountdoom:'public',cairparavel:'public',court:'public',police:'public',
 hobbiton:'food',bree:'food',hogsmeade:'food',
 home:'studio',
 kaermorhen:'sport',events:'sport',hogwarts:'sport',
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
  setup:'Your mum walks over from Staddle with a basket of clean washing and comes straight into your room at The Prancing Pony, asking very loudly if you’re “still doing the sword thing.” The travellers crowded in your doorway are shouting her name before she’s finished the sentence.',
  a:{label:'Bring Mum in to meet them',pose:'laugh',fx:{v:1.6,f:1.8,t:1.4,burn:5},
   lines:['You pull her into the room. She tells everyone about the time you cried at the Staddle harvest play, then asks what a “bannerman” is and whether it pays.','By the time she leaves, the common room has decided she tells a better tale than you do.'],
   chat:['MORE OF YOUR MUM','she’s the hero of this story now','never seen {name} this red']},
  b:{label:'Shut the door on her',pose:'arms',fx:{v:.8,f:.6,t:.8,burn:-2},
   lines:['You say “not now” without turning round and shut the door on her.','You can hear her talking to herself on the landing for ten minutes, and so can everyone in the room.'],
   chat:['shutting out your own mother!','she’s still out there','go and say sorry RIGHT NOW']}},
 {id:'stranger-no-film',where:['public','food','sport'],pose:'look',
  setup:'A carter in a mud-spattered smock, DENNIS stitched on his collar, plants himself in front of you. He says he never asked to be in anyone’s song and wants your bard to stop scribbling him down, right now.',
  a:{label:'Carry on, it’s the King’s road',pose:'point',fx:{v:1.5,f:1.1,heat:1},
   lines:['You tell him it’s the King’s road and keep your bard writing. He gets louder, the crowd gets louder, and two more bards start writing down you arguing with him.','A verse about the row is in the taproom before you’ve even walked away.'],
   chat:['he’s not wrong though','{name} doesn’t back down','there’ll be a whole ballad by tomorrow']},
  b:{label:'Apologise and step aside',pose:'plead',fx:{v:.85,f:1.3,t:1.2},
   lines:['You apologise, send your bard to look at the sky and wait until he’s gone.','A few onlookers call it dull. Plenty of new faces say it’s the reason they rode over to your banner.'],
   chat:['respect, honestly','that’s how it’s done','two minutes of cloud-watching']}},
 {id:'fan-cries',where:['public','food','sport'],tier:[1,4],pose:'shy',
  setup:'A young squire in Stark grey spots you, freezes and bursts into tears. They tell you the tales of your deeds got them through the worst winter of their life.',
  a:{label:'Hug them in front of everyone',pose:'applause',fx:{v:1.3,f:1.7,t:1.8},
   lines:['You give them a long hug, sign the inside of their shield and turn them round so the crowd can cheer.','Their friend tells it to a Winterfell minstrel that night, and the whole North goes soft for an evening.'],
   chat:['I’M CRYING TOO','protect that squire','{name} is the real thing']},
  b:{label:'Turn it into a jest',pose:'laugh',fx:{v:1.6,f:.7,heat:1},
   lines:['You do a dramatic slow-motion flight from them for the crowd. The crowd laughs. The squire stops crying and just looks ashamed.','Their friend tells their side of it in the Winterfell mess that night, and nobody is on yours.'],
   chat:['the slow running!','that was a bit cruel','the poor lad’s face']}},
 {id:'ex-walks-in',where:['public','food','night'],pose:'look',
  setup:'Corin, the Minas Tirith gate guard you stepped out with last spring, walks in and sits three tables away with his new sweetheart, a Rohirrim horse trainer the crowd recognises in a minute. The whole room starts whispering at once.',
  a:{label:'Go and say hello, loudly',pose:'wave',fx:{v:1.9,f:1.3,heat:1},
   lines:['You walk straight over and introduce yourself to the horse trainer in front of everyone. Corin stares at the crowd, then at you, then at the door.','It’s the most uncomfortable minute of your life and the most talked about.'],
   chat:['THEY DIDN’T','I can’t watch','this is better than a play']},
  b:{label:'Grab your cloak and run',pose:'facepalm',fx:{v:.7,f:.9,burn:-4},
   lines:['You stop mid-sentence, grab your cloak and slip out through the kitchen without looking back.','The crowd shouts “RUN” after you and spends the rest of the night asking what happened between you two.'],
   chat:['RUN RUN RUN','fastest exit in Middle-earth','we need the whole story']}},
 {id:'card-declined',where:['food','night'],pose:'facepalm',
  setup:'You told the whole room supper was on you tonight. Then you open your purse at the counter of the Green Dragon and find it empty, in front of the landlord, the queue behind you and everyone watching.',
  a:{label:'Pass the hat round the room',pose:'plead',fx:{v:1.2,f:.7,t:2.6,heat:1},
   lines:['You pass your helmet round for the bill. The room fills it in under a minute.','By morning the Bywater gossips call it “the sellsword who made his own guests pay,” and it’s told more than anything you’ve done on purpose.'],
   chat:['we really paid for our own supper','I gave you my last copper','they’ll never let you forget this']},
  b:{label:'Wash pots to pay it off',pose:'arms',fx:{v:1.4,f:1.6,t:1.3,burn:5},
   lines:['You ask the landlord if you can work it off. He looks at you for a long time, then hands you an apron.','You scrub pots for forty minutes with half of Bywater watching through the hatch, and it’s somehow the cosiest night you’ve ever had.'],
   chat:['THE POT-SCRUBBING SAGA','the landlord is so tired of you','scrub harder, we’re watching']}},
 {id:'food-terrible',where:['food'],pose:'think',
  setup:'Madam Rosmerta brings out her brand-new pie, baked just for you, and stands by the table waiting for your verdict. It is honestly the worst thing you’ve eaten this year.',
  a:{label:'Tell her the truth',pose:'shrug',fx:{v:1.5,f:1.2,heat:1},
   lines:['You put the fork down and tell her, kindly but clearly, that it isn’t good. Her smile drops all at once.','The Three Broomsticks pins a notice by the door about “heroes who expect free suppers” before you’ve left the village.'],
   chat:['honest to the end','her face when you said it','Rosmerta is already hitting back']},
  b:{label:'Praise it to the rafters',pose:'praise',fx:{v:1,f:.85,t:1.2,cash:40},
   lines:['You call it wonderful and clear the plate. Rosmerta is thrilled and won’t let you pay.','Everyone saw exactly what your face did on the first bite, and they keep acting it out.'],
   chat:['LIAR','your eye twitched','free supper though']}},
 {id:'tts-roast',where:['studio','public'],pose:'look',
  setup:'A Howler arrives with a fat purse of tribute tied to it, bursts open and screams a very personal joke about your haircut at full volume, while everyone is watching.',
  a:{label:'Laugh and do it again',pose:'laugh',fx:{v:1.3,f:1.4,t:1.8,burn:4},
   lines:['You laugh harder than anyone and shout it back in an even worse Howler voice.','The crowd starts throwing coin, all of them hoping you’ll read their insult out next.'],
   chat:['fair play, you can take a joke','DO MINE','the Howler voice!']},
  b:{label:'Send it back and bar them',pose:'arms',fx:{v:.9,f:1.1,t:.5,burn:-4},
   lines:['You send the purse back with the owl and tell Butterbur the sender isn’t welcome at the Pony.','Half the room says it’s the right call. The other half spends an hour working out what else gets you barred.'],
   chat:['good on you','a bit thin-skinned','fair enough, honestly']}},
 {id:'security-no-filming',where:['public','sport','food'],pose:'look',
  setup:'A guard in the livery of the house walks up and tells you no bards are allowed to write anything down here. Yours has already filled three pages.',
  a:{label:'Argue your rights',pose:'point',fx:{v:1.7,f:1,heat:1},
   lines:['You argue with the guard in front of everyone and refuse to stop. Two more guards turn up.','They march you out through the gate, and you narrate the whole thing like a Citadel maester describing a rare bird.'],
   chat:['they mean it','don’t let them push you','out through the gate in record time']},
  b:{label:'Thank them and go',pose:'wave',fx:{v:.9,f:1.25,t:1.1},
   lines:['You thank the guard and leave without a fuss.','You finish the tale outside the gate, and the crowd says it’s the most polite they’ve ever seen you.'],
   chat:['look at you, growing up','the guard waved back','polite {name} is strange but fine']}},
 {id:'kid-beats-you',where:['sport','public','studio'],pose:'facepalm',
  setup:'A ten-year-old hobbit from Tuckborough challenges you at quoits and beats you so badly that the people around you start clapping for her.',
  a:{label:'Demand a rematch',pose:'point',fx:{v:1.5,f:1.05,burn:4},
   lines:['You demand a rematch, lose again and get visibly cross about it. Her father has to ask you to calm down.','Nobody watching will ever, ever let this go.'],
   chat:['LOST TO A HOBBIT TWICE','her dad stepping in!','tell the bards, tell all the bards']},
  b:{label:'Crown her champion',pose:'applause',fx:{v:1.2,f:1.6,t:1.4},
   lines:['You lift her onto a barrel, name her the new champion and give her your hat.','She waves to the crowd like a queen, and her mother asks the bard for a copy of the verse.'],
   chat:['she’s a natural','new squire?','that was lovely']}},
 {id:'wrong-streamer',where:['public','food','night','sport'],tier:[1,4],pose:'shy',
  setup:'A lad from Archet in a home-stitched Ranger cloak runs up shouting “Strider!” You are not Aragorn. He wants you to sign his cloak anyway.',
  a:{label:'Play along as Aragorn',pose:'pose',fx:{v:1.6,f:.85,heat:1},
   lines:['You sign “Elessar” on his cloak and give a speech about the Dúnedain in your best kingly voice.','The Rangers of the North hear about it within the week, and they are not amused.'],
   chat:['that’s a king you’re pretending to be','the voice was quite good though','the Rangers are coming']},
  b:{label:'Correct him, a little hurt',pose:'shrug',fx:{v:1,f:1.4,t:1.1},
   lines:['You tell him who you actually are. He goes red, then gets curious, then swears to ride under your banner on the spot.','The crowd welcomes its newest member and teases him gently.'],
   chat:['welcome to the real thing','he really mixed you up','won one over right there']}},
 {id:'pants-split',where:['sport','public','night'],pose:'facepalm',
  setup:'Halfway through, your breeches split at the seam with a sound the whole yard hears perfectly.',
  a:{label:'Finish like nothing happened',pose:'praise',fx:{v:1.5,f:1.35},
   lines:['You don’t look down once. You finish the whole thing with your chin up.','By supper the bards have a verse about it, and the crowd starts calling you “the professional.”'],
   chat:['THAT SOUND','didn’t even flinch','a true hero']},
  b:{label:'Bolt for the stables',pose:'facepalm',fx:{v:.6,f:.7,burn:-5},
   lines:['You wrap your cloak round your waist and run for the stables.','Everyone assumes the worst, and the “what happened?” gossip outruns the actual story.'],
   chat:['WHAT HAPPENED','where did they go?','we heard something']}},
 {id:'sponsor-chair',where:['studio'],tier:[1,4],pose:'facepalm',
  setup:'You’re in the middle of praising the carved oak chair Hal the smith’s cousin made for you, the one with his mark on the back, when it collapses under you, mid-sentence.',
  a:{label:'Mock the chair-maker',pose:'laugh',fx:{v:1.8,f:1.6,cash:-150},
   lines:['You lie on the floorboards and mock the chair, the carving and the man who built it.','It’s the tale of the week. The cousin quietly takes back the rest of his gold.'],
   chat:['TEN PERCENT OFF A BROKEN CHAIR','praising it from the floor','best thing you’ve ever said for him']},
  b:{label:'Stand up and finish',pose:'pose',fx:{v:.9,f:.8,cash:120},
   lines:['You stand up, dust yourself off and finish praising the chair, word for word, standing.','The cousin sends extra coin for your good manners. The crowd says you’ve sold your soul.'],
   chat:['sold your soul','the chair is in pieces and you’re still praising it','a merchant’s hero now']}},
 {id:'search-history',where:['studio'],pose:'shy',
  setup:'You open your journal to read the crowd a passage and, for one full second, everyone sees the page you last wrote: “how to seem funny at feasts.”',
  a:{label:'Read out the rest',pose:'laugh',fx:{v:1.4,f:1.5},
   lines:['You turn back the pages and read out the last ten things you wrote to yourself.','Everyone finds them painfully familiar, and “how to seem funny at feasts” becomes the night’s catchphrase.'],
   chat:['how to seem funny at feasts!','so honest','number seven was something']},
  b:{label:'Blame your cousin',pose:'shrug',fx:{v:1.7,f:.8},
   lines:['You claim your little cousin from Combe wrote in your journal.','Nobody believes it, and “the cousin” becomes a joke you can’t shake.'],
   chat:['the cousin did it','of course they did','free the cousin']}},
 {id:'fell-asleep',where:['studio'],pose:'think',
  setup:'Seven hours into telling the tale of your last quest, you close your eyes “for one second.” When you open them, the room has been watching you snore for forty minutes.',
  a:{label:'Sleep on, crowd and all',pose:'wave',fx:{v:1.4,f:1.2,t:1.8,burn:-8},
   lines:['You announce that you’re going to bed and let the crowd throw coppers to wake you.','Butterbur rings the dinner bell four times in the night, and you still wake up better than you’ve felt all week.'],
   chat:['sweet dreams, hero','a copper for the bell','goodnight {name}']},
  b:{label:'Splash your face and go on',pose:'praise',fx:{v:1.2,f:1.45,burn:9},
   lines:['You splash cold water on your face, ask Wren for two pots of the Pony’s strongest tea and talk for three more hours.','The crowd respects the stamina. You feel it all week.'],
   chat:['NO STOPPING','that’s a lot of tea','go to bed {name}']}},
 {id:'neighbour-bangs',where:['studio'],pose:'look',
  setup:'The dwarf in the room next door bangs on the wall, then on your door, shouting about the noise loud enough for the whole landing to hear every word.',
  a:{label:'Invite the dwarf in',pose:'wave',fx:{v:1.5,f:1.4,t:1.2},
   lines:['You open the door and introduce him to everyone. He asks the room to vote on a curfew.','The vote says eleven bells, and the dwarf turns up every night after that.'],
   chat:['MORE OF THE DWARF','he’s funnier than you','eleven bells is fair']},
  b:{label:'Sing louder',pose:'praise',fx:{v:1.8,f:.9,heat:1},
   lines:['You strike up a marching song and sing it at the top of your lungs.','Barliman Butterbur knocks before you’ve finished, holding a bill with the words “broken peace” underlined twice.'],
   chat:['that’s villain behaviour','Butterbur’s face!','out on your ear by morning']}},
 {id:'proposal',where:['public','food','night'],pose:'look',
  setup:'The couple right in front of you is in the middle of a proposal. The man on one knee glances up and sees your bard writing it all down.',
  a:{label:'Call it like a joust',pose:'point',fx:{v:2,f:.9,heat:1},
   lines:['You call it like the last pass of a tourney joust. The answer is no.','Your commentary goes on one second too long, and that second is repeated in every inn.'],
   chat:['NOOOO','the commentary!','you should have stopped talking']},
  b:{label:'Turn everyone away',pose:'shy',fx:{v:.8,f:1.4,t:1.3},
   lines:['You turn the crowd round, send your bard off and step back to give them the moment.','Afterwards the pair come over to thank you, and everyone calls it the most gracious thing they’ve seen all week.'],
   chat:['class','well done, that','wait, what did they say?']}},
 {id:'hostile-raid',where:['studio'],tier:[1,4],pose:'look',
  setup:'Ser Rolland Storm, a bigger name you mocked at the Pony months ago, marches in with five hundred of his bannermen. The first thing anyone shouts is “say it to his face now.”',
  a:{label:'Say it again, louder',pose:'point',fx:{v:1.8,f:1.15,heat:1},
   lines:['You look Ser Rolland in the eye and repeat every word.','His men lose their tempers, your own crowd rallies behind you, and every bard in Bree has a new song.'],
   chat:['THEY SAID IT AGAIN','no fear at all','this is war now']},
  b:{label:'Apologise and welcome them',pose:'bow',fx:{v:1.3,f:1.5,t:1.1},
   lines:['You apologise for the old jibe and raise a cup to Ser Rolland in front of everyone.','Some of his men stay and swear to your banner. A few of your old crowd call you soft.'],
   chat:['very grown-up','welcome, all of you','the apology tour begins']}},
 {id:'dm-on-screen',where:['studio'],tier:[1,4],pose:'facepalm',
  setup:'A raven lands on your windowsill with a note from Dandelion: “can we talk about what happened last night?” Everyone in the room read it over your shoulder.',
  a:{label:'Read it out loud',pose:'laugh',fx:{v:1.9,f:1.15,heat:1},
   lines:['You read it out and tell everyone the whole story of last night.','Dandelion is not pleased, and the story is in every tavern in Novigrad by midnight.'],
   chat:['WHAT HAPPENED LAST NIGHT','tell us everything','Dandelion will be furious']},
  b:{label:'Say nothing, change topic',pose:'shy',fx:{v:1.15,f:.85,burn:3},
   lines:['You fold the note away and start talking about the weather.','The room guesses for the rest of the night. Dandelion sends another raven later to say thanks.'],
   chat:['the weather?','we all saw it','a loyal friend though']}},
 {id:'hot-wing',where:['food'],pose:'look',
  setup:'The crowd pools its coppers for a bowl of the Green Dragon’s dragon-pepper stew, the one nobody has ever finished. The cook comes out in person to tell you not to.',
  a:{label:'Eat the whole bowl',pose:'praise',fx:{v:1.6,f:1.4,t:1.5,burn:5},
   lines:['You eat the whole bowl. For four minutes you can’t speak, and for two of them your eyes won’t stop watering.','The cook shakes your hand afterwards. Everyone agrees it was the best four minutes of silence the Shire has ever heard.'],
   chat:['LOOK AT THE SWEAT','they can’t talk!','milk, somebody fetch milk']},
  b:{label:'Refuse in front of everyone',pose:'arms',fx:{v:.8,f:.9,t:.4},
   lines:['You push the bowl back and say no amount of coppers makes it worth it.','The crowd asks for its coppers back, and “scared” gets shouted for ten minutes.'],
   chat:['SCARED','give me my copper back','honestly, sensible']}},
 {id:'knockoff-merch',where:['public','food','night'],tier:[1,4],pose:'think',
  setup:'A proud admirer shows you the tunic they bought with your face stitched on it. Your name is spelled wrong. It’s a fake from a Flea Bottom stall you’ve never heard of.',
  a:{label:'Name the Flea Bottom stall',pose:'point',fx:{v:1.4,f:1.1,heat:1,cash:60},
   lines:['You hold the tunic up and go after the stall that made it, by name.','The Gold Cloaks shut it down, but the admirer who bought it looks like they’ve been told off in public.'],
   chat:['shut that stall down','cheats, all of them','the poor admirer though']},
  b:{label:'Sign it anyway',pose:'applause',fx:{v:1.1,f:1.5,t:1.3},
   lines:['You sign it right over the misspelled name and tell them it’s a rare piece now.','They’re over the moon, and the misspelling becomes your crowd’s private joke.'],
   chat:['a rare piece','that’s your new name now','well done {name}']}},
 {id:'seagull-sandwich',where:['public'],pose:'look',
  setup:'A crow swoops down and takes your entire honey cake out of your hand in one clean move, in front of everyone.',
  a:{label:'Chase it across the square',pose:'run',fx:{v:1.6,f:1.3,burn:3},
   lines:['You chase it for a full minute, shouting at it, while three more crows join in.','You don’t get the cake back, but the tale of you losing to birds goes everywhere.'],
   chat:['RUN','the crow won','you can’t beat nature']},
  b:{label:'Feed the rest to the crows',pose:'shrug',fx:{v:1.1,f:1.2,t:1.5},
   lines:['You throw your bread in the air and let the crows have the whole lunch.','About forty birds turn up. The crowd crowns you King of Crows and throws coin for a new lunch.'],
   chat:['King of Crows','you’ve made it worse','a copper for lunch']}},
 {id:'date-finds-out',where:['food','night'],pose:'shy',
  setup:'Halfway through supper, your date notices your bard in the corner taking notes and asks if the whole evening is going into a song. It is.',
  a:{label:'Introduce them to the room',pose:'wave',fx:{v:1.8,f:1.2,heat:1},
   lines:['You stand up and introduce them to forty strangers who have been listening all night. Their face says everything.','They leave before the pudding. The song doesn’t.'],
   chat:['NOT LIKE THIS','they had no idea','pudding for one']},
  b:{label:'Send the bard off, apologise',pose:'plead',fx:{v:.6,f:1.1,burn:-5},
   lines:['You send the bard home on the spot and apologise properly.','The crowd grumbles about the ending, but your date stays, and you have a good night for once.'],
   chat:['where did the bard go?','sent him off for a date?','good for them, honestly']}},
 {id:'phone-fountain',where:['public'],pose:'facepalm',
  setup:'Your spare dagger slips out of your belt and lands in the fountain in Hierarch Square. A Temple Guard is watching from the other side.',
  a:{label:'Wade in after it',pose:'run',fx:{v:1.6,f:1.3,heat:1},
   lines:['You climb in up to your knees and fish it out while the guard blows a whistle at you.','You’re thrown out of the square, dripping, still talking to the crowd.'],
   chat:['IN THE FOUNTAIN','the whistle!','was it worth it?']},
  b:{label:'Let it go',pose:'shrug',fx:{v:.9,f:1,cash:-90},
   lines:['You look at it for a long moment, salute it and walk away.','The crowd holds a little funeral for it, and you buy a new one from Hal tomorrow.'],
   chat:['farewell, dagger','a salute for the fallen','respect for the fountain']}},
 {id:'rival-sets-up',where:['public','sport','food'],tier:[1,4],pose:'look',
  setup:'Ser Gareth of Duskendale sets up ten paces away with his own bard and starts drawing your crowd over to him.',
  a:{label:'Challenge him on the spot',pose:'point',fx:{v:1.7,f:1.2,heat:1},
   lines:['You walk over and challenge him to whatever he’s doing, best of three, in front of both crowds.','The two crowds merge into one loud mess, and both sides swear their hero won.'],
   chat:['ONE ON ONE, NOW','the crowd picked you','this is what we came for']},
  b:{label:'Invite him to join you',pose:'wave',fx:{v:1.3,f:1.5,t:1.1},
   lines:['You wave him over and the two of you put on a show together, right there.','His people start riding under your banner too, and a couple of your oldest call it a betrayal.'],
   chat:['a new alliance?','didn’t see that coming','betrayal, honestly']}},
 {id:'lecture-lady',where:['public','food'],pose:'think',
  setup:'An old woman with a basket of turnips stops in front of you and says people like you are wasting their lives swinging swords for applause.',
  a:{label:'Debate her, right here',pose:'point',fx:{v:1.7,f:1.05,heat:1},
   lines:['You argue back with every deed you’ve ever done. She argues back with forty more years of practice.','It goes on for fifteen minutes and the crowd splits straight down the middle.'],
   chat:['she’s winning','grandmother can’t be beaten','why are you arguing with her?']},
  b:{label:'Let her have the crowd',pose:'applause',fx:{v:1.3,f:1.6,t:1.5},
   lines:['You hand her the floor. She gives the crowd ten minutes of life lessons and tells a lad called Kevin to write to his mother.','Everyone adores her and begs you to bring her back.'],
   chat:['MORE GRANDMOTHER','Kevin, write to your mum','she should have her own bard']}},
 {id:'internet-drops',where:['studio'],pose:'facepalm',
  setup:'Your candles gutter out right before the best part of the tale, and the whole room is left in the dark mid-scream.',
  a:{label:'Finish it on the landing',pose:'run',fx:{v:1.4,f:1.3,burn:4},
   lines:['You grab the crowd, march them out to the landing and finish the tale by the light of the dwarf next door’s lamp.','The dwarf comes out in his nightshirt halfway through, and everyone is delighted.'],
   chat:['we’re back!','tales on the landing!','who’s that in the nightshirt?']},
  b:{label:'Call it a night',pose:'shrug',fx:{v:.7,f:.85,burn:-6},
   lines:['You say “candles are out, finish it tomorrow” and go to bed early.','The crowd grumbles, but you sleep for nine hours and feel human again.'],
   chat:['NOOOO','what a place to stop','sleep well, I suppose']}},
 {id:'hater-in-person',where:['public','food','night','sport'],tier:[1,4],pose:'look',
  setup:'A post-rider still in his Bree saddlebags recognises you, walks right up and tells you, to your face and in front of your own crowd, that your deeds are an embarrassment.',
  a:{label:'Mock him back',pose:'point',fx:{v:1.6,f:1.1,heat:1},
   lines:['You mock his boots, his haircut and his horse in about twenty seconds.','Your crowd roars. His friends tell it round Bree with a very different ending.'],
   chat:['OOOOOH','the boots!','that was personal']},
  b:{label:'Ask what you should fix',pose:'think',fx:{v:1.1,f:1.4,t:1.1},
   lines:['You ask him, seriously, what he’d change. He’s so thrown that he actually answers.','It turns into a real conversation, and he rides off as a reluctant bannerman.'],
   chat:['he’s been won over','very grown-up of you','he had real advice']}},
 {id:'eyebrow-dare',pose:'look',
  setup:'A huge purse of tribute lands at your feet with a note from a Braavosi merchant: half a season’s board at the Pony if you shave off one eyebrow, right now.',
  a:{label:'Shave it off',pose:'praise',fx:{v:1.6,f:1.2,t:3},
   lines:['You do it in one go with your own dagger. It looks exactly as bad as you thought.','The purse is yours, the tale goes everywhere, and you’ll be drawing on an eyebrow with charcoal for a month.'],
   chat:['THEY ACTUALLY DID IT','the eyebrow!','a legend and a fool']},
  b:{label:'Refuse and send it back',pose:'arms',fx:{v:.9,f:1.6,t:.3},
   lines:['You send the whole purse back and say your face isn’t for sale.','Some of the crowd calls you dull. The rest respect it more than they expected to.'],
   chat:['face not for sale','dull but fair','I would have done it']}},
 {id:'drunk-guest',where:['night','studio'],pose:'facepalm',
  setup:'Your guest for the night, Lambert, has had far too much Toussaint red and starts insulting your crowd by name, one by one.',
  a:{label:'Show Lambert the door',pose:'arms',fx:{v:1,f:1.3},
   lines:['You take his cup, walk him out to his horse and come back to apologise to everyone.','The crowd appreciates it. Lambert grumbles about you to every witcher at Kaer Morhen the next morning.'],
   chat:['you looked after us','that was cleanly done','he’s complaining about you already']},
  b:{label:'Let the chaos run',pose:'laugh',fx:{v:1.8,f:1,heat:1},
   lines:['You let him keep going. He gets through about three hundred names.','It’s chaos, the bards love it, and half the people he insulted now introduce themselves with his insult.'],
   chat:['HE INSULTED ME','do me next','this is so wrong']}},
 {id:'rival-soda',tier:[2,4],pose:'think',
  setup:'Bronn sends his steward over mid-feast: he’ll pay you on the spot to take one sip of his new Highgarden wine where everyone can see, while your patron Honeydukes is watching.',
  a:{label:'Take the gold and sip',pose:'pose',fx:{v:1.2,f:.75,cash:300,heat:1},
   lines:['You take the sip and say “refreshing” with a straight face.','The gold arrives, and so does a very cross owl from Honeydukes.'],
   chat:['sold out in front of us','Honeydukes saw that','“refreshing”!']},
  b:{label:'Pour it out in front of him',pose:'point',fx:{v:1.4,f:1.3,cash:60},
   lines:['You pour the cup out slowly onto the rushes, looking straight at Bronn’s steward.','Honeydukes sends a box of thank-you toffee and a little extra coin. Bronn stops nodding to you in the street.'],
   chat:['LOYALTY','the slow pour','they didn’t even blink']}},
 {id:'outfit-roast',where:['public','food','night'],tier:[1,4],pose:'shy',
  setup:'You mock a stranger’s armour for the crowd. Someone hisses that the stranger is Boromir, Captain of the White Tower, who is standing right there and heard every word.',
  a:{label:'Double down',pose:'point',fx:{v:1.8,f:1.1,heat:1},
   lines:['You tell Boromir, politely, that the armour is still a crime. His Gondor men fall over laughing.','Boromir does not laugh, and half of Minas Tirith takes his side.'],
   chat:['DOUBLED DOWN','his whole company heard','Gondor is coming for you']},
  b:{label:'Apologise, ask for a portrait',pose:'plead',fx:{v:1.2,f:1.4,t:1.2},
   lines:['You apologise and ask if a painter can sketch the two of you. He laughs it off and poses with his hand on your shoulder.','The sketch does better in the taverns than anything you’ve done this month.'],
   chat:['saved','what a sketch','smooth recovery']}},
 {id:'lost-kid',where:['public'],pose:'look',
  setup:'A little girl who can’t find her parents grabs your hand and won’t let go. A lot of people are watching.',
  a:{label:'Ask the crowd to help',pose:'point',fx:{v:1.4,f:1.4,heat:1},
   lines:['You stand her on a barrel, describe her to the crowd, and they find her parents in six minutes.','Her parents are grateful, then furious that their daughter is now in a song.'],
   chat:['FOUND THEM','best search party in the Realms','the parents don’t look happy']},
  b:{label:'Send the bard away for this',pose:'shy',fx:{v:.8,f:1.25,t:1.2},
   lines:['You send your bard off and walk her to the Watch yourself.','When you come back, you just tell everyone it’s handled, and they trust you.'],
   chat:['where did they go?','everything all right?','trust {name} on this']}},
 {id:'portrait-gift',where:['public','food','studio'],tier:[1,4],pose:'shy',
  setup:'An admirer named Delia gives you a portrait of you that took her three months to paint. It looks nothing like you. Everyone thinks it looks like a turnip.',
  a:{label:'Hang it up proudly',pose:'applause',fx:{v:1.1,f:1.5,t:1.4},
   lines:['You hang it over your bed at the Pony and say it’s staying there for ever.','Delia cries, and “the turnip” goes on your banner.'],
   chat:['THE TURNIP STAYS','the turnip banner','that’s love']},
  b:{label:'Tell her it’s not you',pose:'shrug',fx:{v:1.5,f:.8,heat:1},
   lines:['You squint at it and ask, honestly, who it’s supposed to be.','It’s funny for exactly one second, and then it’s really not.'],
   chat:['NO, WHY','three months!','Delia’s face']}},
 {id:'breakup-text',pose:'look',
  setup:'A raven arrives from your sweetheart: it’s over. Everyone watching sees your face change before you can say a word.',
  a:{label:'Tell everyone everything',pose:'plead',fx:{v:1.9,f:1.15,burn:10},
   lines:['You read the letter aloud and tell the whole room the story.','It turns into three hours of everyone sharing their own heartbreaks, and the bards carry it all the way to Rivendell.'],
   chat:['we’re here for you','a sad story, but a story','perhaps too much']},
  b:{label:'Smile and carry on',pose:'pose',fx:{v:1,f:.9,burn:4},
   lines:['You fold the letter away and carry on like nothing happened.','Everyone can tell. Nobody says it. You feel it for the rest of the week.'],
   chat:['are you all right?','that smile looks forced','we noticed, {name}']}},
 {id:'hot-mic-vent',where:['studio'],pose:'facepalm',
  setup:'You think the door to the landing is shut while you complain to Wren about a regular at the Pony. It isn’t. He heard every word, and so did everyone else.',
  a:{label:'Stand by what you said',pose:'arms',fx:{v:1.6,f:.9,heat:1},
   lines:['You open the door and say you meant every word.','He storms out, tells it to every table in Bree, and the story goes further than you’d like.'],
   chat:['oh no','not the regular','it’s all over Bree']},
  b:{label:'Apologise to him directly',pose:'plead',fx:{v:1.1,f:1.2,t:1.2},
   lines:['You apologise to him by name, in front of the room, with no excuses.','He accepts it. Everyone says it’s the most honest you’ve ever been.'],
   chat:['a real apology','respect','he forgave you']}},
 {id:'rage-quit',where:['studio','sport'],pose:'facepalm',
  setup:'You lose a hand of Gwent in the silliest way possible, in front of everyone, after an hour of telling them you couldn’t possibly lose.',
  a:{label:'Slam the table',pose:'point',fx:{v:1.6,f:1,burn:5},
   lines:['You slam the table so hard the candle falls over.','The tale of the falling candle becomes the most told thing about you.'],
   chat:['THE CANDLE FELL','temper, temper','tell the bards']},
  b:{label:'Let the crowd play your cards',pose:'laugh',fx:{v:1.2,f:1.35,t:1.4},
   lines:['You laugh, hand your deck to the crowd, and they pick every card by shouting.','They do even worse than you did, and everyone has a great time.'],
   chat:['our turn!','we are so bad','best night in weeks']}},
 {id:'lookalike',where:['public','food','night'],tier:[2,4],pose:'look',
  setup:'A street player in a perfect copy of your armour is charging travellers twenty coppers to shake hands with “you.” There’s a queue.',
  a:{label:'Challenge him to a look-off',pose:'pose',fx:{v:1.7,f:1.4},
   lines:['You walk up and challenge him to a look-off, judged by the travellers in the queue.','You lose two votes to one. The lookalike swears to your banner afterwards.'],
   chat:['LOOK-OFF','you lost to yourself','he does you better, to be fair']},
  b:{label:'Take over his queue',pose:'arms',fx:{v:1.1,f:.9,heat:1,cash:100},
   lines:['You tell the queue the real one is here and start charging twenty coppers yourself. The lookalike leaves without a word.','You make good coin. The town crier announces that you “stole a poor player’s living.”'],
   chat:['the boos!','fair, but harsh','that was his living']}},
 {id:'follow-fan',where:['public','food','night'],tier:[2,4],pose:'look',
  setup:'Someone points out that the same admirer has trailed you to your last three stops today, and he’s standing just behind you again.',
  a:{label:'Call him out in front of all',pose:'point',fx:{v:1.4,f:1,heat:1},
   lines:['You turn round and ask him, in front of everyone, why he keeps turning up.','He panics and runs. Half the crowd says you frightened a harmless admirer.'],
   chat:['he ran','that was frightening','better safe though']},
  b:{label:'Have a quiet word',pose:'shy',fx:{v:.8,f:1.2,burn:-2},
   lines:['You step away from the crowd and have a quiet word. He apologises and heads home.','You tell everyone it’s sorted, and you feel a lot safer.'],
   chat:['handled','good call','stay safe']}},
 {id:'trend-dance',where:['public','night'],pose:'shy',
  setup:'A group of young hobbits asks you to join the new Shire reel with them in front of everyone. You don’t know a single step of it.',
  a:{label:'Make it up with confidence',pose:'dance',fx:{v:1.6,f:1.5},
   lines:['You do something nobody has ever seen, with total commitment.','The hobbits love it, they teach it to the whole of Bywater, and soon everyone is doing your version.'],
   chat:['THAT’S NOT THE REEL','but the confidence','a new dance is born']},
  b:{label:'Say no and walk on',pose:'arms',fx:{v:.8,f:.8,heat:1,burn:-5},
   lines:['You tell them you don’t dance and keep walking.','You get to finish your walk in peace. They tell the whole Shire you’re too grand for a reel.'],
   chat:['they’re telling everyone','that was cold','just dance next time']}},
 {id:'bumped-flight',where:['yacht'],pose:'facepalm',
  setup:'The harbourmaster at the Grey Havens tells you your ship can’t sail today: Círdan has given the morning tide to an elven ship bound west, right as you announce your voyage to everyone on the quay.',
  a:{label:'Complain on the quay',pose:'point',fx:{v:1.5,f:1.1,heat:1},
   lines:['You turn on the harbourmaster and demand to see Círdan himself, in front of everyone.','Círdan sends a polite note within the hour. So do a lot of cross elves who don’t think much of you.'],
   chat:['FETCH CÍRDAN','the harbourmaster is only doing his job','Círdan wrote back!']},
  b:{label:'Take the berth fee and nap',pose:'shrug',fx:{v:.8,f:1,cash:200,burn:-6},
   lines:['You take the harbour’s apology purse and fall asleep across three coils of rope.','The crowd on the quay watches you sleep for an hour, and you get paid to wait.'],
   chat:['a purse for waiting','asleep on the ropes','the gulls are so peaceful']}},
 {id:'rent-tip',tier:[1,4],pose:'look',
  setup:'A farmhand throws you a purse of a thousand gold as tribute, then comes back ten minutes later begging for it back. He says it was his whole harvest.',
  a:{label:'Give it back in front of all',pose:'bow',fx:{v:1.2,f:1.6,t:0},
   lines:['You hand back every coin in front of everyone and tell him to look after himself first.','It takes your tribute for the night down to nothing, and the crowd calls you the most decent sword in the Realms.'],
   chat:['A GOOD SOUL','he got his harvest back','respect for ever']},
  b:{label:'Tribute is tribute',pose:'arms',fx:{v:1.4,f:.7,t:3,heat:1},
   lines:['You keep it and say rules are rules.','By morning a ballad is going round called “The Hero Who Kept the Farmhand’s Harvest.”'],
   chat:['that’s cold','rules are rules, I suppose','this is going to be bad']}},
 {id:'old-post',tier:[2,4],pose:'facepalm',
  setup:'Someone in the crowd digs up a dreadful love poem you wrote when you were fifteen and reads the first line to everyone.',
  a:{label:'Read it out dramatically',pose:'laugh',fx:{v:1.4,f:1.4},
   lines:['You take it and read it like a speech at the Council of Elrond, with gestures.','They find three more, and you read those too.'],
   chat:['THE POETRY','fifteen-year-old {name} was going through something','read the next one']},
  b:{label:'Say it’s a forgery',pose:'arms',fx:{v:1.8,f:.8,heat:1},
   lines:['You say a jealous minstrel forged it.','Samwell Tarly produces the original from the Citadel’s records within a week.'],
   chat:['THE CITADEL HAS IT','it’s real!','in denial']}},
 {id:'fan-waiter',where:['food'],pose:'shy',
  setup:'The pot-boy at your table is your biggest admirer and keeps leaning in to answer the crowd’s questions for you. The landlord is watching from the kitchen door.',
  a:{label:'Give him a seat at the table',pose:'applause',fx:{v:1.4,f:1.5,t:1.3,burn:3},
   lines:['You pull up a stool for him and he tells half your tale for you.','The landlord makes him work an hour late, but he says it was worth it.'],
   chat:['THE POT-BOY!','he’s so funny','give that lad his own bard']},
  b:{label:'Ask for someone else',pose:'arms',fx:{v:1.1,f:.8,heat:1,burn:-4},
   lines:['You quietly ask the landlord for someone else. The pot-boy’s face falls.','Everyone saw it and nobody is letting it go.'],
   chat:['NOT THE POT-BOY','that was cold','he was just excited']}},
 {id:'chat-picks-haircut',pose:'look',
  setup:'The crowd has spent an hour filling a helmet with coppers: if it fills, they choose your next haircut. It just filled.',
  a:{label:'Honour it, whatever it is',pose:'praise',fx:{v:1.7,f:1.4,t:1.4,cash:-60},
   lines:['They shout for a pudding-bowl cut. You sit down in front of the Bree barber with everyone watching.','The pudding bowl is real, and it’s the most told tale of your month.'],
   chat:['PUDDING BOWL','they really did it','it… sort of works?']},
  b:{label:'Back out of the deal',pose:'shrug',fx:{v:.9,f:.75,t:.3,heat:1},
   lines:['You tell them you were joking and hand back what coppers you can.','The crowd calls you a coward, and someone chalks the deal on the Pony’s wall where it stays for weeks.'],
   chat:['COWARD','we had a deal','it’s on the wall now']}},
 {id:'live-wipeout',where:['sport','public'],pose:'facepalm',
  setup:'You go down hard in the mud, in front of everyone. You’re fine, but you’re covered head to toe and people are pointing.',
  a:{label:'Get up and go again',pose:'praise',fx:{v:1.5,f:1.45,burn:5},
   lines:['You get straight back up and go again. And again. On the third try you land it.','The crowd cheers, and a bard writes a verse for every fall.'],
   chat:['NEVER GIVE UP','the third try!','a verse for every fall']},
  b:{label:'Call it and clean up',pose:'shrug',fx:{v:.8,f:.95,burn:-4},
   lines:['You stop, wash off in the horse trough and call it a day.','The crowd throws a few coppers for a bath, and you’re back on your feet by the weekend.'],
   chat:['rest up','sensible, honestly','the mud!']}},
 {id:'chat-says-ugly',where:['studio'],tier:[0,2],pose:'look',
  setup:'There are only twelve people listening to your tale, and one of them has been calling out that you should give up, every two minutes, for an hour.',
  a:{label:'Put the heckler in charge',pose:'laugh',fx:{v:1.3,f:1.5,t:1.2},
   lines:['You make him keeper of the door, on the spot. He’s so confused that he actually starts keeping order.','Everyone thinks it’s the funniest thing they’ve seen, and the heckler keeps coming back.'],
   chat:['the heckler got a job!','power changes people','he’s actually good at it']},
  b:{label:'Rant at him for ten minutes',pose:'point',fx:{v:1.6,f:.75,burn:4},
   lines:['You spend ten minutes telling the heckler exactly what you think of him.','He wins. Three of your other listeners leave.'],
   chat:['ignore him','three people just left','this is what he wanted']}},
 {id:'cosplay-confusion',where:['public'],tier:[1,4],pose:'shy',
  setup:'A troupe of players in elaborate costumes asks you to judge their contest, in front of everyone. You have no idea which old legends any of them are dressed as.',
  a:{label:'Pretend you know every one',pose:'point',fx:{v:1.5,f:1.05,heat:1},
   lines:['You judge with total confidence and name the winner as the wrong legend.','Every loremaster in the crowd finds out, and the evening becomes a lecture.'],
   chat:['WRONG LEGEND','the loremasters are coming','confidence works everywhere but here']},
  b:{label:'Admit it, let them teach you',pose:'think',fx:{v:1.2,f:1.5,t:1.2},
   lines:['You admit you don’t know them, and each player tells you their legend in thirty seconds.','You promise to hear the whole cycle sung next week, and the whole troupe rides under your banner.'],
   chat:['GO AND HEAR IT','the tellings were wonderful','new favourite legends']}},
];

// Scandals. When a wild deed starts one (classic-stream.js riskRoll), it plays straight after that deed as its own
// scene: the word that broke it (`post`, from a herald, a broadsheet or tavern gossip), then two answers that pull
// opposite ways. The first always cools things down and costs you something; the second always makes it worse and pays
// in numbers.
export const CONTROVERSIES=[
 {id:'contro-dexerto',pose:'facepalm',
  post:{who:'The Daily Prophet',handle:'by Rita Skeeter',text:'{name} goes too far in front of a crowd. Half the Realms have heard the tale already.'},
  setup:'By the time you’re home, Rita Skeeter has it on the front page of the Daily Prophet. Lee Jordan is reading it out on the wireless in his slowest voice, and the owls at your window are a wall of red envelopes.',
  a:{label:'Write a public apology',pose:'plead',fx:{v:.85,f:.7,t:.8,heat:-1},
   lines:['You write it in one sitting at the Pony’s corner table. No flourishes, no excuses, just you saying you got it wrong.','Half the letters say it’s sincere. The other half count the ink blots. The Prophet adds a line to the headline: “…has apologised.”'],
   chat:['fair play for owning it','the ink blots!','all right, we move on']},
  b:{label:'Do it again, bigger',pose:'point',fx:{v:1.7,f:1.25,t:1.5,heat:1,cash:-300},
   lines:['You go straight back out and do the whole thing again, louder, with a speech about it.','It’s the biggest crowd you’ve ever had. Honeydukes sends an owl to say it’s taking your toffee off the shelves “while it thinks.”'],
   chat:['{name} DID IT AGAIN','Honeydukes lost its nerve','this is either brilliant or the end']}},
 {id:'contro-dramaalert',pose:'look',
  post:{who:'Varys',handle:'the little birds',text:'The little birds are singing about {name}. The Master of Whisperers would like a word.'},
  setup:'The little birds have it all over King’s Landing by dawn. Varys wants you in the Red Keep tomorrow night, and Tyrion has already read the account twice, asking everyone at his table whether you’re finished.',
  a:{label:'Go to the Red Keep, explain',pose:'think',fx:{v:1.3,f:.95,heat:-1},
   lines:['You sit with Varys by a single candle for forty minutes and walk him through exactly what happened.','He calls it “a fair account,” which from the Spider is a standing ovation. The story of the meeting goes further than the deed that started it.'],
   chat:['Varys was actually fair?','well explained','that settles it']},
  b:{label:'Sing a mocking ballad at them',pose:'dance',fx:{v:1.6,f:1.3,t:1.3,heat:1,burn:6},
   lines:['You borrow Dandelion’s lute and write a ballad about everyone who is talking about you.','It’s bad. It’s also in every tavern from Novigrad to King’s Landing by morning, and the little birds have a second song to carry.'],
   chat:['THE RHYMES!','Tyrion will hear this too','a masterpiece (it is not)']}},
 {id:'contro-sponsor',tier:[1,4],pose:'facepalm',
  post:{who:'Verity (Weasleys’ Wizard Wheezes)',handle:'by owl',text:'Come to the shop before you do anything else.'},
  setup:'Verity from Weasleys’ Wizard Wheezes sends you a cutting from the Prophet with no note. Then a second owl. Half of Diagon Alley is asking whether the Weasleys still stand with you.',
  a:{label:'Lie low and go see Verity',pose:'plead',fx:{v:.8,f:.8,t:.7,heat:-1},
   lines:['You keep your head down for a week and are at the shop in Hogsmeade before breakfast.','The Weasleys keep you on. The crowd calls it cowardly. Sansa Stark, of all people, writes to call it the smartest thing you’ve done all year.'],
   chat:['playing it safe, {name}','sensible, to be fair','everyone already read it anyway']},
  b:{label:'Tell the Weasleys to drop you',pose:'arms',fx:{v:1.5,f:1.4,t:1.6,heat:1,cash:-500},
   lines:['You read Verity’s note out in Hogsmeade high street and say that if they want to go, they can go.','George Weasley ends the arrangement by owl an hour later. The crowd chips in to buy you a single Fizzing Whizbee as a joke, and it becomes the whole joke of the season.'],
   chat:['THE FIZZING WHIZBEE','you chose violence','the Weasleys in shambles']}},
 {id:'contro-newtimes',pose:'look',
  post:{who:'The Novigrad town crier',handle:'Hierarch Square',text:'Sellswords are ruining Novigrad again. This week: {name}.'},
  setup:'The town crier reads it out in Hierarch Square at noon. The Church of the Eternal Fire nails a copy to the temple door with “Not in our city” written across it. Your letters are half threats, half admiration.',
  a:{label:'Go back and make it right',pose:'plead',fx:{v:1.1,f:1.2,t:.9,heat:-1,cash:-150},
   lines:['You go back the next morning, apologise to the people who were there and pay for the trouble out of your own purse.','The crier reads out a second notice: “The Sellsword Came Back.” The fishwives at the harbour say fair play.'],
   chat:['that’s actually decent','out of your own purse!','the crier had to take it back']},
  b:{label:'Say Novigrad should thank you',pose:'point',fx:{v:1.6,f:1.2,t:1.4,heat:1},
   lines:['You climb onto the fountain in Hierarch Square and tell the Church that the city council should be paying you.','Every tavern in the city is arguing about it by six bells. Travellers love it. Locals do not.'],
   chat:['NOVIGRAD OWES YOU','the priests are furious','six bells and still going']}},
 {id:'contro-lsf',tier:[0,2],pose:'shy',
  post:{who:'Barliman Butterbur',handle:'The Prancing Pony taproom',text:'Who even is this?'},
  setup:'The whole taproom of The Prancing Pony is talking about what you did. It’s the most people who have ever heard of you, and almost all of them are cross.',
  a:{label:'Own it in the taproom',pose:'think',fx:{v:1.2,f:1.5,heat:-1},
   lines:['You climb onto a bench, own it in front of everyone and answer questions for an hour.','Butterbur says “well, that’s fair enough,” which from him is high praise. A few hundred come to your next deed just to see.'],
   chat:['standing on the bench!','we came from the taproom','fair answer, I’ll give you that']},
  b:{label:'Sell “Who Even Is This” tunics',pose:'laugh',fx:{v:1.5,f:1.3,t:1.5,heat:1,cash:200},
   lines:['You have “Who Even Is This?” stitched on a stack of tunics by midnight and sell them in the yard.','They sell. The taproom has a second argument: “now they’re making coin off it.” It’s louder than the first.'],
   chat:['I’LL TAKE ONE','making coin off it, the nerve','best tunic of the year']}},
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
