// Handouts and freeloaders: when something big happens (a song charts or goes #1, an award, a plaque, a big payday, a
// new car, home, jet or yacht, a Fame level up, a sold-out show), someone texts you wanting a piece of it. The scenes
// follow docs/ideas/handouts.md. Each one is read by classic-messages.js, which supplies `c`:
//   c.first, c.name, c.me, c.amount (what they asked for), c.small (a small ask's size), c.song, c.label, c.roll()
//   c.cost(n,why) c.earn(n,why) c.fame(x) c.celeb(x) c.sq(x) c.fans(x) c.gossip(headline) c.post(text) c.bond(n)
//   c.energy(n) c.hype(n) c.peace() c.later(weeks,key) c.note(text)
// XP amounts are a share of what an hour at a place pays at your tier; fans(x) is a share of your audience.
//
// kind: 'stranger' writes once and is never heard from again. 'friend', 'acquaint' and 'rival' are celebrities in your
// circle; 'contact:<role>' is a regular contact (CONTACTS below). Those can ask again later.
// size: 'small' (1% of your cash), 'medium' (5%) or 'big' (15%) is a money request; no size is a favour with two replies.
// yes / no: what you send, what they reply, and what it does. ignored: their reaction when you never answer (it then
// counts as a no and runs no.fx, unless ignored.fx is given; null means nothing happens).

export const STRANGER_FIRST=[
 ['Marcus','Dre','Tyler','Jamal','Kevin','Luis','Brandon','Darnell','Cody','Ricky','Malik','Jordan','Trevor','Andre','Nate','Eli'],
 ['Tasha','Brianna','Keisha','Megan','Alyssa','Destiny','Rosa','Jade','Courtney','Shay','Nicole','Tiana','Kayla','Monique','Erin','Lena'],
];
export const STRANGER_LAST=['Pruitt','Okafor','Delgado','Whitmore','Banks','Kowalski','Reyes','Holloway','Mensah','Stroud','Fairchild','Booker','Castillo','Dunn','Abernathy','Greer'];

// Regular contacts: the same person each time, so they can ask again.
export const CONTACTS={
 fanclub:{tag:'Runs your biggest fan account',fans:180000},
 label:{tag:s=>`A&R at ${s.recordLabel?.contract?.label||'your label'}`,fans:9000},
 brand:{tag:'Partnerships, Velvet & Co.',fans:60000},
 reporter:{tag:'Music reporter who has always been fair to you',fans:90000},
 crew:{tag:'Your stage crew lead',fans:3000},
};

const s1=(...t)=>()=>t;

// The asks about songs, charts, labels, tours and shows: Vice City never sends these (classic-messages.js candidates).
export const POP_SCENES=new Set(['ex','brother','save-career','shout-out','music-school','free-tickets','friend-feature','broke-star','rival-feature','fan-promo','chart-fix','reporter-trip','crew-bonus']);
export const SCENES=[
 // ---------- strangers: people from your past ----------
 {id:'rolling',kind:'stranger',on:['payday'],size:'small',who:n=>({name:n.full,tag:'Went to high school with you'}),
  ask:c=>[`Yooo it's ${c.first} from high school, remember me? I sat behind you in chemistry.`,`I saw you on TV last night. You must be rolling in money now, so let me get a little something for old times' sake.`],
  note:()=>'For old times\' sake',
  yes:{reply:s1('Ayyy, you actually sent it! Respect. You are still the same person.')},
  no:{say:"I'm not a bank.",reply:s1('Wow. Fame really changed you, huh? I am telling everybody.'),
   fx:c=>{c.post(`Went to school with ${c.me}. Asked for a tiny bit of help and got told "I'm not a bank." Fame changes people.`);c.gossip(`${c.me}'s old classmate says fame changed them`);c.celeb(.3);}},
  ignored:{reply:s1('Left me on read. Okay. I see how it is now.')},
  nudge:'Hello?? I know you saw my message.'},

 {id:'driver',kind:'stranger',on:['number1'],size:'medium',who:n=>({name:n.full,tag:'Drove you to your first gigs'}),
  ask:c=>[`Hey, it's ${c.first}. I don't know if you remember all those nights I drove you to open mics, but I do. That was two years of gas money and bad coffee.`,`My car finally died last week, and I can't get to work without one. I hate asking, but could you help me get another car?`],
  note:()=>'For a new car',
  yes:{reply:s1("I'm actually crying right now. Thank you so much. I'm going to tell everyone what kind of person you are."),
   fx:c=>{c.post(`Two years ago I was driving ${c.me} to every open mic in town. My car just died, and they bought me a new one without a second thought. Some people never forget where they started.`);c.fans(.1);}},
  no:{say:'Things are tight right now, sorry.',reply:s1('Tight. Right. You just went number one, but okay.'),
   fx:c=>{c.post(`I drove ${c.me} to every open mic for two years. When my car died I asked for help, and they told me things were tight. They forgot about us.`);c.fans(-.06);}},
  ignored:{reply:s1("You didn't even answer me. After everything we went through.")},
  nudge:'Did you get my message? I really need to know either way.'},

 {id:'restaurant',kind:'stranger',on:['home'],size:'big',who:n=>({name:n.full,tag:'Old classmate'}),
  ask:c=>[`Congrats on the new house!! It's ${c.first} from school. I have a business idea, and you were the first person I thought of.`,`A restaurant with your name on the sign. People would come from everywhere just to eat where you eat. I just need you to put up the money to get it open.`],
  note:()=>'To open the restaurant',
  yes:{reply:s1("YES! You won't regret this. The grand opening is going to be huge."),fx:c=>c.later(4,'closed')},
  no:{say:"I'll come to the opening, but I'm not paying for it.",reply:s1("Fair enough. I'll save you a table if it ever happens.")},
  ignored:{reply:s1('Guess that is a no. Enjoy the house.'),fx:null},
  later:{closed:c=>{c.gossip(`${c.me}'s restaurant closes after just one month`);return {texts:['So, about the restaurant. We had to close it. The rent was way more than I thought, and nobody came after the first week. I am really sorry.']};}},
  nudge:'Just checking you saw this! The space will not stay empty forever.'},

 {id:'ex',kind:'stranger',on:['award'],size:'medium',who:n=>({name:n.full,tag:'Your ex from before you were famous'}),
  ask:c=>['Congrats on the award. I watched the whole show.',`You know that song is about me, right? Everybody who knew us can tell. I think I deserve something for my part in it.`],
  note:()=>'"For my part in it"',
  yes:{reply:s1("Thank you. I won't say anything to anyone.")},
  no:{say:"It's not about you.",reply:s1("Okay. Then you won't mind if I tell my side of the story."),
   fx:c=>{c.gossip(`${c.me}'s ex says the award-winning song is about them`);c.celeb(.4);c.note('Celebrity goes up, but Fame does not.');}},
  ignored:{reply:s1('No answer? Fine. A gossip site already asked to talk to me.')},
  nudge:'I am being patient here. Do not make me regret it.'},

 {id:'photos',kind:'stranger',on:['levelup'],size:'small',who:n=>({name:n.full,tag:'Went to school with you'}),
  ask:c=>['Hey superstar. I found a box of our old school photos, and some of yours are really bad. Braces, the haircut, all of it.',`A gossip site would pay for these. But I'd rather you have them, if you make it worth my while.`],
  note:()=>'To keep the photos quiet',
  yes:{reply:s1("Pleasure doing business. They're all yours.")},
  no:{say:'Go ahead and send them.',reply:s1('You asked for it.'),
   fx:c=>{c.gossip(`See ${c.me}'s awkward school photos`);c.celeb(.3);c.note('Fans actually love them.');}},
  ignored:{reply:s1('Your silence is an answer. I am sending them tonight.')},
  nudge:'Clock is ticking on those photos.'},

 // ---------- strangers: family ----------
 {id:'cousin',kind:'stranger',on:['home'],size:'medium',who:n=>({name:n.full,tag:'Says they are your cousin'}),
  ask:c=>[`Hi cuz! I'm your cousin on your dad's side. We've never met, but family is family, right?`,`I heard you bought a big house. We're behind on rent this month, and I knew you'd want to help.`],
  note:()=>'For rent',
  yes:{reply:s1('God bless you. I knew you were one of us.')},
  no:{say:"I don't know you.",reply:s1('Wow. You really forgot where you came from.'),
   fx:c=>{c.post(`My own cousin ${c.me} told me "I don't know you." Money really changes people.`);c.fans(-.03);}},
  ignored:{reply:s1("You read it and said nothing. Your dad's side won't forget this.")},
  nudge:'Cuz? Rent is due Friday.'},

 {id:'hospital',kind:'stranger',on:['any'],size:'big',who:n=>({name:`Aunt ${n.first}`,tag:'Your aunt'}),body:1,
  ask:()=>["Baby, it's your aunt. I'm sorry to message you like this.",`Your uncle had surgery last week, and the hospital bill came today. It's more than we make in a year, and I don't know who else to ask.`],
  note:()=>'For the hospital bill',
  yes:{reply:s1("I can't stop crying. Thank you, baby. Your uncle says he loves you."),fx:c=>c.later(2,'thanks')},
  no:{say:"I can't right now. I'm so sorry.",reply:s1('I understand. I just hoped.'),
   fx:c=>{c.gossip(`${c.me} wouldn't help with a family hospital bill, relatives say`);c.fans(-.08);c.fame(-.2);}},
  ignored:{reply:s1("I guess you're busy. We'll figure it out somehow.")},
  later:{thanks:c=>{c.post(`${c.me} paid my husband's whole hospital bill and never told a soul. We are so proud of them.`);c.fans(.15);return {texts:['People found out what you did for us. I hope that is okay. I just wanted everyone to know.']};}},
  nudge:'Baby, please call me when you can.'},

 {id:'brother',kind:'stranger',on:['charts'],who:n=>({name:n.pick(STRANGER_FIRST[0]),tag:'Your brother'}),body:0,
  ask:()=>['Saw your song on the chart. Proud of you, for real.','Put me on the next one. Just one verse. You owe me that much after everything.'],
  yes:{label:'Okay. One verse.',reply:s1('That is what I am talking about! I am already writing.'),
   fx:c=>{c.sq(-.3);c.note('His verse drags your next song down a little.');}},
  no:{say:'Make your own name.',reply:s1('Bet. Watch what I do next.'),
   fx:c=>{c.post('New song tonight. It is about a certain sibling who forgot who carried their bags.');c.gossip(`${c.me}'s brother drops a diss track about them`);c.celeb(.3);}},
  ignored:{reply:s1("You're really going to leave your own brother on read?")},
  nudge:'Yo. Answer me.'},

 {id:'parent',kind:'stranger',on:['award'],size:'medium',need:s=>s.paths?.origin!=='famous-parent',who:n=>({name:n.pick(['Dad','Mom']),tag:'Your parent'}),
  ask:()=>['I watched you win last night. I always believed in you, you know.',`I know I wasn't around much when you were growing up. But I'm going through a hard time, and I could really use some help.`],
  note:()=>'To help with a hard time',
  yes:{reply:s1('Thank you. Maybe we can get dinner sometime.'),fx:c=>c.note('Fans are split, so nothing changes.')},
  no:{say:'Where were you before?',reply:s1("That's not fair. You don't know what I was going through."),
   fx:c=>{c.gossip(`"Where were you before?" ${c.me}'s answer to an absent parent goes around`);c.fame(.3);}},
  ignored:{reply:s1('I guess I deserve that.'),fx:null},
  nudge:'Did you see my message?'},

 // ---------- strangers: struggling artists ----------
 {id:'save-career',kind:'stranger',on:['number1'],who:n=>({name:n.full,tag:'Singer, last hit in 2014'}),
  ask:c=>[`Hi, I hope this reaches you. I'm ${c.name}. I had a hit back in 2014, and I haven't had one since.`,`I have a song I really believe in, and one verse from you would bring me back. I can't pay you. I'm asking you to save my career.`],
  yes:{label:'Send me the song. I will do it.',reply:s1("I don't even know what to say. Thank you. Thank you."),fx:c=>{c.energy(15);c.fans(.08);}},
  no:{say:"I can't right now, sorry.",reply:s1('I understand. I guess everyone forgets where they came from.'),
   fx:c=>c.post(`Asked ${c.me} for one verse to get back on my feet. Got a no. I guess everyone forgets where they came from.`)},
  ignored:{reply:s1("I guess this didn't reach you after all."),fx:null},
  nudge:'Sorry to bother you again. Did you get a chance to listen?'},

 {id:'shout-out',kind:'stranger',on:['award'],who:n=>({name:n.full,tag:'New artist'}),
  ask:c=>[`Hi!! Huge fan. I'm ${c.name}, and I just put out my first song.`,'If you posted about it even once, it would change my life. No pressure, I know how busy you are.'],
  yes:{label:'Posting it now.',reply:s1('OMG. I just screamed. Thank you!!'),fx:c=>{if(c.roll()<.5)c.later(1,'blew');else c.note('The song does not take off, but they are grateful.');}},
  no:{say:'Not right now, sorry.',reply:s1('No worries! Thanks for reading it.'),fx:c=>{if(c.roll()<.3)c.later(2,'never');}},
  ignored:{reply:()=>[],fx:c=>{if(c.roll()<.3)c.later(2,'never');}},
  later:{
   blew:c=>{c.post(`My song just went viral, and it started when ${c.me} posted about it. I will never forget that.`);c.fans(.08);return {texts:['It blew up!! I am thanking you in every interview.']};},
   never:c=>{c.post(`Funny how the big names never helped when I needed it. ${c.me} saw my message and did nothing.`);return {};},
  },
  nudge:'Just making sure you saw this!'},

 // ---------- strangers: hangers-on ----------
 {id:'party-bill',kind:'stranger',on:['payday'],size:'medium',who:n=>({name:n.full,tag:'Met you at a party once'}),
  ask:c=>[`Hey!! It's ${c.first}, we met at that rooftop thing. I threw a party in your honor last night, and it was insane.`,'Everybody was asking where you were. Anyway, here is the bill. You are welcome!'],
  note:()=>'The party bill',
  yes:{reply:s1('Legend. The photos are already everywhere.'),fx:c=>{c.gossip(`Inside the wild party thrown in ${c.me}'s honor`);c.celeb(.4);}},
  no:{say:"I didn't plan this, so I'm not paying for it.",reply:s1('Wow. Stingy much?'),
   fx:c=>c.post(`Threw ${c.me} the party of the year, and they won't even chip in. Stingy.`)},
  ignored:{reply:s1('Seriously? Not even a reply?')},
  nudge:'The venue keeps calling me about this.'},

 {id:'car',kind:'stranger',on:['car'],who:n=>({name:n.full,tag:'Friend of a friend'}),
  ask:c=>['Yo! A friend gave me your number. Congrats on the new car, it is beautiful.',`Can I borrow it this weekend? I have a date and I want to make an impression. I'll bring it back with a full tank.`],
  yes:{label:'Fine. Take care of it.',reply:s1("You're the best. I'll treat it like it's mine."),fx:c=>c.later(1,c.roll()<.5?'scratched':'fine')},
  no:{say:'Nobody drives it but me.',reply:s1('Okay then. Enjoy driving it alone.'),
   fx:c=>c.post(`Asked ${c.me} to borrow the car for one weekend. "Nobody drives it but me." Stingy.`)},
  ignored:{reply:s1('Guess I am taking the bus to my date.')},
  later:{
   scratched:c=>{c.cost(c.small,'the repair');return {texts:["Okay, don't be mad. There's a small scratch on the door. It was there when I parked, I swear."]};},
   fine:()=>({texts:['Brought it back without a scratch, with a full tank like I said. Thanks again!']}),
  },
  nudge:'So is that a yes?'},

 {id:'jet',kind:'stranger',on:['jet'],who:n=>({name:n.full,tag:'Met you at a party once'}),
  ask:c=>[`Hiii! It's ${c.first} from that party in the hills. I heard you got a jet!`,'My friends and I are going to a festival next weekend. Could we take the jet? We would post about you the whole time.'],
  yes:{label:'You can take it, just this once.',reply:s1("You're an angel. Look out for the photos!"),
   fx:c=>{c.cost(c.small,'fuel');c.gossip(`${c.me}'s private jet flies influencers to a festival`);c.celeb(.4);}},
  no:{say:"It's not a taxi.",reply:s1('Okay, fair. Sorry for asking.')},
  ignored:{reply:s1('Guess that is a no, lol.'),fx:null},
  nudge:'Festival is this weekend!!'},

 {id:'yacht',kind:'stranger',on:['yacht'],who:n=>({name:n.full,tag:'Influencer'}),
  ask:()=>['Hey! We are a group of creators with about four million followers between us.','We would love to film on your yacht this weekend. You would be in every video, and it would be huge for you too.'],
  yes:{label:'Okay, come film.',reply:s1("Amazing! We'll tag you in everything."),
   fx:c=>{c.celeb(.5);c.cost(c.small,'cleaning up after them');}},
  no:{say:'No, sorry.',reply:s1('Wow, boring. Okay.'),fx:c=>c.post(`Asked ${c.me} if we could film on their yacht and got a no. So boring.`)},
  ignored:{reply:s1('Okay, we will find a cooler yacht.')},
  nudge:'We need to know by Friday!'},

 // ---------- strangers: scams and fake charities ----------
 {id:'charity',kind:'stranger',on:['award'],size:'big',who:n=>({name:n.full,tag:'Hometown Kids Foundation'}),body:0,
  ask:c=>[`Good afternoon. My name is ${c.name}, and I run the Hometown Kids Foundation.`,'We help children in the town where you grew up. A donation from someone like you would change hundreds of lives. Can we count on you?'],
  note:()=>'A donation for the kids',
  yes:{reply:s1("On behalf of the children, thank you. You'll receive a certificate shortly."),fx:c=>c.later(3,'fake')},
  no:{say:"Send me your reports first, and then we'll talk.",reply:()=>[],fx:c=>c.note('He never writes back.')},
  ignored:{reply:()=>[],fx:null},
  later:{fake:c=>{c.gossip(`The kids' charity ${c.me} gave to was fake`);c.fame(-.3);c.note('The certificate never came. The charity was fake.');return {};}},
  nudge:'The children are still waiting to hear from you.'},

 {id:'double',kind:'stranger',on:['payday'],size:'big',who:n=>({name:n.full,tag:'Says he manages money for stars'}),body:0,
  ask:()=>['Hey superstar. I manage money for a few names you would recognise.',"Give me your money for one month and I'll give you back double. It's a sure thing, and I only work with people I trust."],
  note:()=>'"Double it in a month"',
  yes:{reply:s1('Smart move. Talk in a month.'),fx:c=>c.later(4,'gone')},
  no:{say:'That sounds too good to be true.',reply:s1('Your loss, superstar.'),fx:c=>c.later(1,'exposed')},
  later:{
   gone:c=>{c.note('His number is out of service. The money is gone.');return {};},
   exposed:c=>{c.gossip('Smooth-talking "money manager" took millions from several stars');c.note('You dodged that one.');return {};},
  },
  nudge:'Offer ends this week, superstar.'},

 {id:'house-fire',kind:'stranger',on:['levelup'],size:'medium',who:n=>({name:n.full,tag:'Says they are a fan'}),
  ask:()=>["I don't know if you read these, but I've followed you for years.",'Last week my house burned down, and we lost everything. Anything at all would help me and my kids start over.'],
  note:()=>'To start over',
  yes:{reply:s1("Thank you. I don't know what else to say."),fx:c=>c.later(2,c.roll()<.5?'real':'fake')},
  no:{say:"I'm sorry, I can't.",reply:s1('I understand.')},
  ignored:{reply:()=>[],fx:null},
  later:{
   real:c=>{c.post(`Our house burned down, and ${c.me} helped us start over. My kids have beds again.`);c.fans(.1);return {texts:['We found a new place. The kids have their own beds again. Thank you.']};},
   fake:c=>{c.gossip('Stars fall for fake house fire story online');c.note('It was fake.');return {};},
  },
  nudge:'Sorry to ask again. Anything helps.'},

 {id:'music-school',kind:'stranger',on:['award'],size:'medium',who:n=>({name:n.full,tag:'Director, Northside Music School'}),
  ask:c=>[`Hello, my name is ${c.name}. I run Northside Music School, a small school where kids learn to play for free.`,'We are three months behind on rent, and we close at the end of the month unless someone helps. Your music is the reason half of our students signed up.'],
  note:()=>'To keep the school open',
  yes:{reply:s1('The kids are going to lose their minds. Thank you from all of us.'),fx:c=>{c.fans(.1);c.fame(.3);}},
  no:{say:'Not right now, sorry.',reply:s1('I understand. Thank you for reading.')},
  ignored:{reply:()=>[],fx:null},
  nudge:'We have two weeks left before we close.'},

 {id:'old-manager',kind:'stranger',on:['payday'],size:'big',who:n=>({name:n.full,tag:'Says he got you your first gig'}),body:0,
  ask:()=>['Remember me? I got you your first gig, back when nobody knew your name.','I have a contract that says I get ten percent of everything you make. I will settle quietly. Otherwise, we can talk about it in court.'],
  note:()=>'"What I\'m owed"',
  yes:{reply:s1('Pleasure. Glad we kept the lawyers out of it.')},
  no:{say:'See you in court.',reply:()=>[],fx:c=>c.note('He disappeared. The contract was fake.')},
  nudge:'My lawyer is waiting on your answer.'},

 // ---------- strangers: reporters and fans ----------
 {id:'reporter-story',kind:'stranger',on:['award'],size:'medium',who:n=>({name:n.full,tag:'Writes for a gossip site'}),
  ask:c=>[`This is ${c.name}. I write for a gossip site.`,"I have a story about you that I think you'd rather keep quiet. Pay me and it never runs."],
  note:()=>'To keep the story quiet',
  yes:{reply:s1('Smart choice.'),fx:c=>{if(c.roll()<.5)c.later(1,'ran');}},
  no:{say:'Run it.',reply:s1('Your call.'),fx:c=>{c.gossip(`What ${c.me} doesn't want you to know`);c.celeb(.4);c.note('It blows over in a week.');}},
  ignored:{reply:s1('No answer means it runs.')},
  later:{ran:c=>{c.gossip(`${c.me} tried to pay a reporter to bury a story`);c.fame(-.3);c.note('The story ran anyway, and now it says you tried to pay.');return {};}},
  nudge:'Deadline is tomorrow.'},

 {id:'wedding',kind:'stranger',on:['payday'],size:'medium',who:n=>({name:n.full,tag:'Fan'}),
  ask:()=>['Hi. Watching you make it got me through the worst year of my life, and I mean that.',"I'm getting married in June, and we can't afford the wedding we dreamed of. Would you help us pay for it?"],
  note:()=>'For the wedding',
  yes:{reply:s1("I'm shaking. Thank you. You're invited, obviously!"),
   fx:c=>{c.post(`${c.me} paid for our wedding. I still can't believe it. The video is up now.`);c.fame(.3);}},
  no:{say:"I'll send you a video message instead.",reply:s1("A video from you? Honestly, that's even better. Thank you!"),fx:c=>c.fans(.04)},
  ignored:{reply:s1("I guess you're really busy. That's okay."),fx:null},
  nudge:'Sorry to ask again! I just had to try.'},

 {id:'free-tickets',kind:'stranger',on:['soldout'],who:n=>({name:n.full,tag:'Runs a fan account'}),
  ask:()=>['Hey, a lot of us could not get tickets to your shows because they cost too much.','Could you give some away to fans who cannot afford them? It would mean everything to us.'],
  yes:{label:"Okay, I'll give some away.",reply:s1('THANK YOU. The group chat is going crazy.'),fx:c=>{c.cost(c.small,'in lost ticket sales');c.fans(.08);}},
  no:{say:'Prices are what they are.',reply:s1('Okay. Noted.'),fx:c=>c.fans(-.04)},
  ignored:{reply:s1('We will take that as a no.')},
  nudge:'Please think about it!'},

 // ---------- people you know: they can ask again ----------
 {id:'friend-feature',kind:'friend',on:['number1'],
  ask:()=>['Congrats on number one!! I am so happy for you.',"I have a song coming out, and I'd love you on it. Is there any way you'd do it as a favour, without the usual fee? It would mean a lot to me."],
  yes:{label:"For you? I'll do it for free.",reply:s1("You're the best. I won't forget this."),fx:c=>c.bond(2)},
  no:{say:'I would love to, but I need my usual fee.',reply:s1("Okay, that's fair. I'll get it sent over."),fx:c=>{c.earn(c.fee,'for the feature');c.bond(-1);}},
  ignored:{reply:s1("I guess you're busy. Don't worry about it."),fx:c=>c.bond(-1)},
  nudge:'Did you see my message about the song?'},

 {id:'friend-rent',kind:'friend',on:['payday'],size:'medium',
  ask:()=>['Hey. I hate even sending this.',"I lost my work last month and the money stopped. Rent is due and I'm short. Could you help me out? I'll pay you back when I can."],
  note:()=>'For rent',
  yes:{reply:s1('You have no idea what this means. I owe you big.'),fx:c=>c.bond(2)},
  no:{say:"I can't this time, sorry.",reply:s1('Okay. I thought we were closer than that.'),fx:c=>c.bond(-2)},
  ignored:{reply:s1("You read it. That's fine. I know where I stand now.")},
  nudge:'Hey, sorry to push. Rent is due this week.'},

 {id:'broke-star',kind:'acquaint',on:['award'],size:'medium',
  ask:c=>[`Hey, it's ${c.first}. We met a little while ago. Congrats on the win.`,"This is embarrassing, but my label keeps almost all my money and I'm broke. If you could help me out, I won't forget it."],
  note:()=>'To get by',
  yes:{reply:s1("Seriously? Thank you. Let's hang out soon, for real."),fx:c=>c.bond(3)},
  no:{say:"Sort out your deal first, then we'll talk.",reply:s1('Yeah. Okay.'),fx:c=>c.bond(-1)},
  ignored:{reply:s1('Forget I asked.')},
  nudge:'Sorry, I know this is awkward.'},

 {id:'rival-feature',kind:'rival',on:['charts'],
  ask:()=>["I know we haven't been on good terms.",'But your song is everywhere, and I want to be on the remix. Let us put everything behind us. What do you say?'],
  yes:{label:"Fine. Let's do it.",reply:s1('Respect. Truce, then.'),fx:c=>{c.peace();c.fans(-.04);c.note('Some of your fans do not like it.');}},
  no:{label:'Turn them down in public',say:"Not a chance. And I'm saying it out loud.",reply:s1('Wow. Okay. Remember you chose this.'),
   fx:c=>{c.gossip(`${c.me} publicly shuts down ${c.name}'s remix request`);c.celeb(.4);}},
  ignored:{reply:s1('Silence. Classic.'),fx:null},
  nudge:'Offer is still open. For now.'},

 {id:'fan-promo',kind:'contact:fanclub',on:['charts'],size:'medium',
  ask:c=>[`Hi!! It's ${c.first} from the fan account. Your song charting is everything to us.`,"If you can send us some money for promo, we'll push it everywhere: billboards, edits and trending tags. All of it."],
  note:()=>'For promo',
  yes:{reply:s1("Say less. We're on it tonight."),fx:c=>{c.fans(.1);c.hype(40);}},
  no:{say:"My fans don't need paying.",reply:s1("Okay, fair. We'll keep streaming anyway.")},
  ignored:{reply:s1('No worries, we know you are busy!'),fx:null},
  nudge:'We are ready to go whenever you are!'},

 {id:'chart-fix',kind:'contact:label',on:['charts'],size:'big',need:(s,{isSigned})=>isSigned(s),
  ask:()=>['Hey, quick one. I know people who can move your song up the chart.',"It's not cheap, but it's guaranteed. Nobody will ever know. You in?"],
  note:()=>'To move you up the chart',
  yes:{reply:s1('Done. Watch the numbers next week.'),fx:c=>c.later(3,'caught')},
  no:{say:"I'll take my real number.",reply:s1('Suit yourself.')},
  ignored:{reply:s1('Offer is off the table.'),fx:null},
  later:{caught:c=>{c.gossip(`${c.me} paid to fake their chart position, insiders say`);c.fame(-.4);c.note('The song never moved, and now everyone knows you paid.');return {texts:['Bad news. Someone talked. Sorry.']};}},
  nudge:'Need an answer before Friday.'},

 {id:'brand-free',kind:'contact:brand',on:['levelup'],
  ask:()=>['Hi! Congratulations on everything lately.',"We'd love you to wear our new line in your next few photos. We can't pay right now, but the exposure would be great for both of us."],
  yes:{label:"Send it over. I'll wear it.",reply:s1("Amazing, it's on its way!"),fx:c=>c.celeb(.3)},
  no:{say:"I'm not cheap anymore.",reply:s1('Understood. Maybe next season.')},
  ignored:{reply:s1('We will try you again next season.'),fx:null},
  nudge:'Just following up on this!'},

 {id:'reporter-trip',kind:'contact:reporter',on:['award'],size:'medium',
  ask:c=>[`Hi, it's ${c.first}. Congratulations on the award. I've been covering you since the start.`,"I'd love an exclusive interview this week. The magazine won't cover my trip, so would you be able to help with the travel costs?"],
  note:()=>'Travel costs',
  yes:{reply:s1("Thank you. I'll make sure it's a great piece."),fx:c=>{c.celeb(.5);c.fans(.06);}},
  no:{say:"I'll do the interview, but I can't pay for the trip.",reply:s1("That's fair. I'll find a way."),fx:c=>c.celeb(.2)},
  ignored:{reply:s1("I'll take that as a no. No hard feelings."),fx:null},
  nudge:'Do you have time this week?'},

 {id:'crew-bonus',kind:'contact:crew',on:['soldout'],size:'small',
  ask:c=>[`Hey, it's ${c.first}, your crew lead. What a show last night!`,'The crew worked through the night to make it happen. Would you send a small bonus for everyone? It would mean a lot to them.'],
  note:()=>'A bonus for the crew',
  yes:{reply:s1("They're going to love you for this. Thank you."),fx:c=>{c.sq(.3);c.note('The crew talks you up everywhere they work.');}},
  no:{say:'You were paid what we agreed.',reply:s1("Understood. I'll let them know."),
   fx:c=>{c.post('Worked all night on a sold-out show. No bonus, not even a thank-you. Back to work Monday.');c.fans(-.03);}},
  ignored:{reply:s1("Guess I'll tell them no.")},
  nudge:'The crew keeps asking me about this.'},
];
