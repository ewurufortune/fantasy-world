// Handouts and freeloaders: when something big happens (a ballad on the Bards' Board, a prize, a big payday, a new
// mount, house, winged mount or ship, a Renown level up, a full tourney stand), someone writes you a letter wanting a
// piece of it. The scenes follow docs/ideas/handouts.md. Each one is read by classic-messages.js, which supplies `c`:
//   c.first, c.name, c.me, c.amount (what they asked for), c.small (a small ask's size), c.song, c.label, c.roll()
//   c.cost(n,why) c.earn(n,why) c.fame(x) c.celeb(x) c.sq(x) c.fans(x) c.gossip(headline) c.post(text) c.bond(n)
//   c.energy(n) c.hype(n) c.peace() c.later(weeks,key) c.note(text)
// XP amounts are a share of what an hour at a place pays at your tier; fans(x) is a share of your audience.
//
// kind: 'stranger' writes once and is never heard from again. 'friend', 'acquaint' and 'rival' are heroes in your
// circle; 'contact:<role>' is a regular contact (CONTACTS below). Those can ask again later.
// size: 'small' (1% of your gold), 'medium' (5%) or 'big' (15%) is a money request; no size is a favour with two replies.
// yes / no: what you send, what they reply, and what it does. ignored: their reaction when you never answer (it then
// counts as a no and runs no.fx, unless ignored.fx is given; null means nothing happens).
// Internal trigger names stay as they were: 'car' is a new mount, 'jet' a winged mount, 'yacht' a ship, 'charts' and
// 'number1' your ballad on the Bards' Board, 'soldout' a full stand.

// Bree-land, Shire, Northern and Novigrad names. None of them is a franchise character's, and none is in
// hometown-names.js (tests check it).
export const STRANGER_FIRST=[
 ['Hob','Nob','Tam','Wat','Perrin','Dickon','Gaff','Lem','Jory','Osmund','Halbert','Fenn','Cobb','Willem','Rudd','Ansel'],
 ['Tansy','Mags','Nell','Bess','Hildy','Poppy','Jenna','Wynn','Cass','Elsa','Gretl','Mabel','Lotte','Berta','Ysa','Kerra'],
];
export const STRANGER_LAST=['Thistlewool','Applecart','Sandheap','Mossbottom','Haybrook','Puddifoot','Rushlight','Tanglebrook','Goodbody','Oakbottle','Ditchwater','Pennyroyal','Crowbarrow','Fennick','Brockhurst','Weatherwick'];

// Regular contacts: the same person each time, so they can ask again.
export const CONTACTS={
 fanclub:{tag:'Keeps the roll of your bannermen in Bree',fans:180000},
 label:{tag:'Steward of the Bards\' College in Oxenfurt',fans:9000},
 brand:{tag:'Steward to Madam Malkin\'s Robes, Diagon Alley',fans:60000},
 reporter:{tag:'Writes for the Daily Prophet, and has always been fair to you',fans:90000},
 crew:{tag:'Head of your squires and pack-hands',fans:3000},
};

const s1=(...t)=>()=>t;

// The asks about ballads, the Bards' Board, patrons and tourney stands: the Realms never send these
// (classic-messages.js candidates). They are written for the Realms anyway, for the dev tools.
export const POP_SCENES=new Set(['ex','brother','save-career','shout-out','music-school','free-tickets','friend-feature','broke-star','rival-feature','fan-promo','chart-fix','reporter-trip','crew-bonus']);
export const SCENES=[
 // ---------- strangers: people from your past ----------
 {id:'rolling',kind:'stranger',on:['payday'],size:'small',who:n=>({name:n.full,tag:'Went to the Archet village school with you'}),
  ask:c=>[`It's ${c.first} from the Archet school, remember me? I sat behind you at Master Tobold's lessons.`,`I heard the bards singing your name in the Bree market yesterday. You must be rolling in gold now, so send me a little something for old times' sake.`],
  note:()=>'For old times\' sake',
  yes:{reply:s1('You actually sent it! You are still the same person I knew.')},
  no:{say:"I'm not a moneylender.",reply:s1('Wow. Renown really changed you. I am telling everybody in Archet.'),
   fx:c=>{c.post(`I went to school in Archet with ${c.me}. I asked for a tiny bit of help and got told "I'm not a moneylender." Renown changes people.`);c.gossip(`${c.me}'s old Archet schoolmate says fame changed them`);c.celeb(.3);}},
  ignored:{reply:s1('No answer at all. Okay. I see how it is now.')},
  nudge:'Did my letter reach you? I know it did.'},

 {id:'driver',kind:'stranger',on:['number1'],size:'medium',who:n=>({name:n.full,tag:'Drove you to your first harvest fairs'}),
  ask:c=>[`It's ${c.first}. I don't know if you remember all those nights I drove you to the harvest fairs in my uncle's hay cart, but I do. That was two years of muddy roads and cold suppers.`,`My old pony went lame last week, and I can't get my turnips to the Bree market without one. I hate asking, but could you help me buy another pony?`],
  note:()=>'For a new pony',
  yes:{reply:s1("I'm actually crying right now. Thank you so much. I'm going to tell everyone what kind of person you are."),
   fx:c=>{c.post(`Two years ago I was driving ${c.me} to every harvest fair from Archet to Combe. My pony went lame, and they bought me a new one without a second thought. Some people never forget where they started.`);c.fans(.1);}},
  no:{say:'Gold is tight right now, sorry.',reply:s1('Tight. Right. Your ballad is top of the Bards\' Board, but okay.'),
   fx:c=>{c.post(`I drove ${c.me} to every harvest fair for two years. When my pony went lame I asked for help, and they told me gold was tight. They forgot about us.`);c.fans(-.06);}},
  ignored:{reply:s1("You didn't even answer me. After everything we went through.")},
  nudge:'Did my letter reach you? I really need to know either way.'},

 {id:'restaurant',kind:'stranger',on:['home'],size:'big',who:n=>({name:n.full,tag:'Old schoolmate from Archet'}),
  ask:c=>[`Congratulations on the new house! It's ${c.first} from the Archet school. I have an idea, and you were the first person I thought of.`,`An inn with your name over the door, in the old mill at Staddle. People would ride in from every realm just to drink where you drink. I just need you to put up the gold to get it open.`],
  note:()=>'To open the inn',
  yes:{reply:s1("YES! You won't regret this. Opening night is going to be huge."),fx:c=>c.later(4,'closed')},
  no:{say:"I'll come to the opening, but I'm not paying for it.",reply:s1("Fair enough. I'll save you a seat by the fire if it ever happens.")},
  ignored:{reply:s1('I guess that is a no. Enjoy the house.'),fx:null},
  later:{closed:c=>{c.gossip(`${c.me}'s inn at Staddle closes after just one month`);return {texts:['So, about the inn. We had to close it. The rent on the mill was far more than I thought, and nobody came after the first week. I am really sorry.']};}},
  nudge:'Just checking my letter reached you! The old mill will not stay empty forever.'},

 {id:'ex',kind:'stranger',on:['award'],size:'medium',who:n=>({name:n.full,tag:'Courted you before you were famous'}),
  ask:c=>['Congratulations on the prize. I was in the stands for the whole tourney.',`You know the ballad the bards sing about you has me in it, right? Everybody who knew us in Bree can tell. I think I deserve something for my part in it.`],
  note:()=>'"For my part in it"',
  yes:{reply:s1("Thank you. I won't say anything to anyone.")},
  no:{say:"It's not about you.",reply:s1('Okay. Then you won\'t mind if I tell my side of the story.'),
   fx:c=>{c.gossip(`${c.me}'s old sweetheart says the famous ballad is about them`);c.celeb(.4);c.note('Patronage goes up, but Renown does not.');}},
  ignored:{reply:s1('No answer? Fine. Rita Skeeter already asked to talk to me.')},
  nudge:'I am being patient here. Do not make me regret it.'},

 {id:'photos',kind:'stranger',on:['levelup'],size:'small',who:n=>({name:n.full,tag:'Went to the Archet village school with you'}),
  ask:c=>[`It's ${c.first}, from the Archet school. I found a box of the charcoal sketches Master Tobold's pupils drew of each other, and the ones of you are really bad. The bucket haircut, the missing tooth, all of it.`,`The Daily Prophet would pay good gold for these. But I'd rather you had them, if you make it worth my while.`],
  note:()=>'To keep the sketches quiet',
  yes:{reply:s1("Pleasure doing business. They're all yours.")},
  no:{say:'Go ahead and send them.',reply:s1('You asked for it.'),
   fx:c=>{c.gossip(`See ${c.me}'s awkward childhood sketches from the Archet school`);c.celeb(.3);c.note('Your bannermen actually love them.');}},
  ignored:{reply:s1('Your silence is an answer. They go to the Daily Prophet tonight.')},
  nudge:'Time is running out on those sketches.'},

 // ---------- strangers: family ----------
 {id:'cousin',kind:'stranger',on:['home'],size:'medium',who:n=>({name:n.full,tag:'Says they are your cousin'}),
  ask:c=>[`Hello, cousin! I'm your cousin on your father's side, from Combe. We've never met, but kin is kin, right?`,`I heard you bought a big house. We're behind on the rent for our cottage this month, and I knew you'd want to help.`],
  note:()=>'For the cottage rent',
  yes:{reply:s1('Bless you. I knew you were one of us.')},
  no:{say:"I don't know you.",reply:s1('Wow. You really forgot where you came from.'),
   fx:c=>{c.post(`My own cousin ${c.me} told me "I don't know you." Gold really changes people.`);c.fans(-.03);}},
  ignored:{reply:s1("You read it and said nothing. Your father's side won't forget this.")},
  nudge:'Cousin? The rent is due at the end of the week.'},

 {id:'hospital',kind:'stranger',on:['any'],size:'big',who:n=>({name:`Aunt ${n.first}`,tag:'Your aunt in Archet'}),body:1,
  ask:()=>["Child, it's your aunt in Archet. I'm sorry to write to you like this.",'Lightning hit our barn last week. It burned to the ground, and the whole harvest went with it. We have nothing to get us through the winter, and I don\'t know who else to ask.'],
  note:()=>'For the barn and the lost harvest',
  yes:{reply:s1("I can't stop crying. Thank you, child. Your uncle says he loves you."),fx:c=>c.later(2,'thanks')},
  no:{say:"I can't right now. I'm so sorry.",reply:s1('I understand. I just hoped.'),
   fx:c=>{c.gossip(`${c.me} wouldn't help kin whose barn burned down, Archet folk say`);c.fans(-.08);c.fame(-.2);}},
  ignored:{reply:s1("I guess you're busy. We'll get through the winter somehow.")},
  later:{thanks:c=>{c.post(`${c.me} paid to rebuild our barn in Archet and fill it with grain, and never told a soul. We are so proud of them.`);c.fans(.15);return {texts:['People found out what you did for us. I hope that is all right. I just wanted everyone to know.']};}},
  nudge:'Child, please write back when you can.'},

 {id:'brother',kind:'stranger',on:['charts'],who:n=>({name:n.pick(STRANGER_FIRST[0]),tag:'Your brother'}),body:0,
  ask:()=>['I heard your ballad is on the Bards\' Board. I\'m proud of you, truly.','Put me in the next one. Just one verse about me. You owe me that much after everything.'],
  yes:{label:'Fine. One verse.',reply:s1('That is what I am talking about! I am already telling the bards what to sing.'),
   fx:c=>{c.sq(-.3);c.note('His verse drags your next ballad down a little.');}},
  no:{say:'Make your own name.',reply:s1('Fine. Watch what I do next.'),
   fx:c=>{c.post('New song tonight at the Pony. It is about a certain sibling who forgot who carried their pack.');c.gossip(`${c.me}'s brother has the bards singing a mocking song about them`);c.celeb(.3);}},
  ignored:{reply:s1("You're really going to ignore your own brother?")},
  nudge:'Answer me.'},

 {id:'parent',kind:'stranger',on:['award'],size:'medium',need:s=>s.paths?.origin!=='famous-parent',who:n=>({name:n.pick(['Father','Mother']),tag:'Your parent'}),
  ask:()=>['I was in the stands when they gave you the prize. I always believed in you, you know.',`I know I wasn't around much when you were growing up. But I'm going through a hard time, and I could really use some help.`],
  note:()=>'To help with a hard time',
  yes:{reply:s1('Thank you. Maybe we can share a supper sometime.'),fx:c=>c.note('Your bannermen are split, so nothing changes.')},
  no:{say:'Where were you before?',reply:s1("That's not fair. You don't know what I was going through."),
   fx:c=>{c.gossip(`"Where were you before?" ${c.me}'s answer to an absent parent goes round every tavern`);c.fame(.3);}},
  ignored:{reply:s1('I guess I deserve that.'),fx:null},
  nudge:'Did my letter reach you?'},

 // ---------- strangers: struggling bards ----------
 {id:'save-career',kind:'stranger',on:['number1'],who:n=>({name:n.full,tag:'Bard, last famous ballad ten winters ago'}),
  ask:c=>[`I hope this letter reaches you. I'm ${c.name}. Ten winters ago every tavern in Bree sang my ballad, and nobody has sung one of mine since.`,`I have a new ballad I really believe in, and one verse sung by you would bring me back. I can't pay you. I'm asking you to save my name.`],
  yes:{label:'Send me the ballad. I will do it.',reply:s1("I don't even know what to say. Thank you. Thank you."),fx:c=>{c.energy(15);c.fans(.08);}},
  no:{say:"I can't right now, sorry.",reply:s1('I understand. I guess everyone forgets where they came from.'),
   fx:c=>c.post(`I asked ${c.me} for one verse to get back on my feet. I got a no. I guess everyone forgets where they came from.`)},
  ignored:{reply:s1("I guess my letter didn't reach you after all."),fx:null},
  nudge:'Sorry to trouble you again. Did you get a chance to read the ballad?'},

 {id:'shout-out',kind:'stranger',on:['award'],who:n=>({name:n.full,tag:'New bard in Bree'}),
  ask:c=>[`Hello! I'm a huge admirer. I'm ${c.name}, and I just sang my first ballad at The Prancing Pony.`,'If you spoke about it even once, it would change my life. No pressure, I know how busy you are.'],
  yes:{label:'I\'ll speak about it tonight.',reply:s1('I just screamed. Thank you!!'),fx:c=>{if(c.roll()<.5)c.later(1,'blew');else c.note('The ballad does not take off, but they are grateful.');}},
  no:{say:'Not right now, sorry.',reply:s1('No worries! Thanks for reading my letter.'),fx:c=>{if(c.roll()<.3)c.later(2,'never');}},
  ignored:{reply:()=>[],fx:c=>{if(c.roll()<.3)c.later(2,'never');}},
  later:{
   blew:c=>{c.post(`Every tavern in Bree is singing my ballad now, and it started when ${c.me} spoke about it. I will never forget that.`);c.fans(.08);return {texts:['It took off!! I thank you every time I sing it.']};},
   never:c=>{c.post(`Funny how the great names never help when you need it. ${c.me} read my letter and did nothing.`);return {};},
  },
  nudge:'Just making sure my letter reached you!'},

 // ---------- strangers: hangers-on ----------
 {id:'party-bill',kind:'stranger',on:['payday'],size:'medium',who:n=>({name:n.full,tag:'Met you at a feast once'}),
  ask:c=>[`It's ${c.first}, we met at the Midsummer feast in Hobbiton. I threw a feast in your honour at the Green Dragon in Bywater last night, and it was wild.`,'Everybody was asking where you were. Anyway, here is the bill. You are welcome!'],
  note:()=>'The feast bill',
  yes:{reply:s1('You legend. Every tavern from here to Bree is talking about it.'),fx:c=>{c.gossip(`Inside the wild feast thrown in ${c.me}'s honour at the Green Dragon`);c.celeb(.4);}},
  no:{say:"I didn't plan this, so I'm not paying for it.",reply:s1('Wow. Tight-fisted, are we?'),
   fx:c=>c.post(`I threw ${c.me} the feast of the year at the Green Dragon, and they won't even chip in. Tight-fisted.`)},
  ignored:{reply:s1('Seriously? Not even a reply?')},
  nudge:'The landlord of the Green Dragon keeps asking me about this.'},

 {id:'car',kind:'stranger',on:['car'],who:n=>({name:n.full,tag:'Friend of a friend in Staddle'}),
  ask:c=>[`It's ${c.first}, from Staddle. A friend told me where to send this. Congratulations on your new horse, she is beautiful.`,`Can I borrow her this week? I'm courting a girl in Combe and I want to ride up looking like somebody. I'll bring her back fed and brushed.`],
  yes:{label:'Fine. Take care of her.',reply:s1("You're the best. I'll treat her like she's mine."),fx:c=>c.later(1,c.roll()<.5?'scratched':'fine')},
  no:{say:'Nobody rides her but me.',reply:s1('Okay then. Enjoy riding her alone.'),
   fx:c=>c.post(`I asked ${c.me} to borrow their horse for one week. "Nobody rides her but me." Tight-fisted.`)},
  ignored:{reply:s1('I guess I am walking to Combe.')},
  later:{
   scratched:c=>{c.cost(c.small,'a new saddle');return {texts:["Okay, don't be angry. The saddle has a long tear down one side. It was like that when I tied her up, I swear."]};},
   fine:()=>({texts:['I brought her back without a scratch, fed and brushed like I said. Thanks again!']}),
  },
  nudge:'So is that a yes?'},

 {id:'jet',kind:'stranger',on:['jet'],who:n=>({name:n.full,tag:'Met you at a feast once'}),
  ask:c=>[`It's ${c.first}, from the Midsummer feast at the Three Broomsticks. I heard you got a hippogriff!`,'My friends and I are going to the spring fair in Hogsmeade next week. Could we fly there on your hippogriff? We would sing about you the whole way.'],
  yes:{label:'You can take it, just this once.',reply:s1("You're an angel. Listen for the songs!"),
   fx:c=>{c.cost(c.small,'fresh ferrets for the hippogriff');c.gossip(`${c.me}'s hippogriff flies a gang of revellers to the Hogsmeade fair`);c.celeb(.4);}},
  no:{say:"It's not a hired coach.",reply:s1('Okay, fair. Sorry for asking.')},
  ignored:{reply:s1('I guess that is a no.'),fx:null},
  nudge:'The fair is next week!!'},

 {id:'yacht',kind:'stranger',on:['yacht'],who:n=>({name:n.full,tag:'Leads the Brokenshield Players'}),
  ask:()=>['We are the Brokenshield Players, a troupe of eight who play every town square from Bree to Novigrad.','We would love to stage our new play on your ship at the Grey Havens this week. You would be in every scene, and every tavern would hear about it.'],
  yes:{label:'Fine. Come aboard and play.',reply:s1("Wonderful! We'll put your name in every song."),
   fx:c=>{c.celeb(.5);c.cost(c.small,'cleaning up after them');}},
  no:{say:'No, sorry.',reply:s1('How dull. Okay.'),fx:c=>c.post(`We asked ${c.me} if we could stage our play on their ship and got a no. So dull.`)},
  ignored:{reply:s1('Fine, we will find a livelier ship.')},
  nudge:'We need to know by the end of the week!'},

 // ---------- strangers: swindles and false charities ----------
 {id:'charity',kind:'stranger',on:['award'],size:'big',who:n=>({name:n.full,tag:'The Archet Orphans\' Fund'}),body:0,
  ask:c=>[`Good day to you. My name is ${c.name}, and I run the Archet Orphans' Fund.`,'We feed and clothe the orphans of the village where you grew up. A gift from someone like you would change hundreds of lives. Can we count on you?'],
  note:()=>'A gift for the orphans',
  yes:{reply:s1("On behalf of the children, thank you. A sealed letter of thanks is on its way to you."),fx:c=>c.later(3,'fake')},
  no:{say:"Send me your ledgers first, and then we'll talk.",reply:()=>[],fx:c=>c.note('He never writes back.')},
  ignored:{reply:()=>[],fx:null},
  later:{fake:c=>{c.gossip(`The Archet orphans' fund ${c.me} gave to was a swindle`);c.fame(-.3);c.note('The letter of thanks never came. The fund was a swindle.');return {};}},
  nudge:'The orphans are still waiting to hear from you.'},

 {id:'double',kind:'stranger',on:['payday'],size:'big',who:n=>({name:n.full,tag:'Says he is an alchemist in Novigrad'}),body:0,
  ask:()=>['Greetings, hero. I am an alchemist with a shop by the Novigrad harbour, and a few names you would know have been to see me.',"Leave your gold with me for one month and my alchemy will turn it into twice as much. It never fails, and I only work with people I trust."],
  note:()=>'"Twice as much in a month"',
  yes:{reply:s1('A wise choice. Come and see me in a month.'),fx:c=>c.later(4,'gone')},
  no:{say:'That sounds too good to be true.',reply:s1('Your loss, hero.'),fx:c=>c.later(1,'exposed')},
  later:{
   gone:c=>{c.note('His shop by the Novigrad harbour is empty. The gold is gone.');return {};},
   exposed:c=>{c.gossip('Novigrad "alchemist" vanishes with a fortune from several heroes');c.note('You dodged that one.');return {};},
  },
  nudge:'My offer ends this week, hero.'},

 {id:'house-fire',kind:'stranger',on:['levelup'],size:'medium',who:n=>({name:n.full,tag:'Says they are one of your bannermen'}),
  ask:()=>["I don't know if you read these letters, but I've followed your deeds for years.",'Last week our cottage in Staddle burned down, and we lost everything. Anything at all would help me and my children start over.'],
  note:()=>'To start over',
  yes:{reply:s1("Thank you. I don't know what else to say."),fx:c=>c.later(2,c.roll()<.5?'real':'fake')},
  no:{say:"I'm sorry, I can't.",reply:s1('I understand.')},
  ignored:{reply:()=>[],fx:null},
  later:{
   real:c=>{c.post(`Our cottage burned down, and ${c.me} helped us start over. My children have beds again.`);c.fans(.1);return {texts:['We found a new cottage. The children have their own beds again. Thank you.']};},
   fake:c=>{c.gossip('Heroes fall for a made-up cottage fire in Staddle');c.note('It was made up.');return {};},
  },
  nudge:'Sorry to ask again. Anything helps.'},

 {id:'music-school',kind:'stranger',on:['award'],size:'medium',who:n=>({name:n.full,tag:'Master of the Bree Song School'}),
  ask:c=>[`Good day. My name is ${c.name}. I run the Bree Song School, a small school where children learn the harp and the fiddle for free.`,'We are three months behind on the rent, and we close at the end of the month unless someone helps. The ballads about you are the reason half of our pupils signed up.'],
  note:()=>'To keep the school open',
  yes:{reply:s1('The children are going to be beside themselves. Thank you from all of us.'),fx:c=>{c.fans(.1);c.fame(.3);}},
  no:{say:'Not right now, sorry.',reply:s1('I understand. Thank you for reading my letter.')},
  ignored:{reply:()=>[],fx:null},
  nudge:'We have two weeks left before we close.'},

 {id:'old-manager',kind:'stranger',on:['payday'],size:'big',who:n=>({name:n.full,tag:'Says he got you your first caravan job'}),body:0,
  ask:()=>['Remember me? I got you your first job guarding caravans on the Greenway, back when nobody knew your name.','I have a contract that says I get a tenth of everything you earn. I will settle quietly. Otherwise, we take it before the magistrate in Bree.'],
  note:()=>'"What I\'m owed"',
  yes:{reply:s1('A pleasure. Glad we kept the magistrate out of it.')},
  no:{say:'See you before the magistrate.',reply:()=>[],fx:c=>c.note('He disappeared. The contract was forged.')},
  nudge:'The magistrate is waiting on your answer.'},

 // ---------- strangers: the Daily Prophet and bannermen ----------
 {id:'reporter-story',kind:'stranger',on:['award'],size:'medium',who:n=>({name:n.full,tag:'Writes for the Daily Prophet'}),
  ask:c=>[`This is ${c.name}. I write for the Daily Prophet.`,"I have a story about you that I think you'd rather keep quiet. Pay me and it never runs."],
  note:()=>'To keep the story quiet',
  yes:{reply:s1('A wise choice.'),fx:c=>{if(c.roll()<.5)c.later(1,'ran');}},
  no:{say:'Print it.',reply:s1('Your choice.'),fx:c=>{c.gossip(`What ${c.me} doesn't want you to know`);c.celeb(.4);c.note('It blows over in a week.');}},
  ignored:{reply:s1('No answer means it runs.')},
  later:{ran:c=>{c.gossip(`${c.me} tried to pay the Daily Prophet to bury a story`);c.fame(-.3);c.note('The story ran anyway, and now it says you tried to pay.');return {};}},
  nudge:'It goes to print tomorrow.'},

 {id:'wedding',kind:'stranger',on:['payday'],size:'medium',who:n=>({name:n.full,tag:'One of your bannermen, from Hobbiton'}),
  ask:()=>['Hearing the tales of your deeds got me through the worst year of my life, and I mean that.',"I'm getting married under the Party Tree in Hobbiton at midsummer, and we can't afford the wedding we dreamed of. Would you help us pay for it?"],
  note:()=>'For the wedding',
  yes:{reply:s1("I'm shaking. Thank you. You're invited, of course!"),
   fx:c=>{c.post(`${c.me} paid for our wedding under the Party Tree. I still can't believe it. The whole Shire is talking about it.`);c.fame(.3);}},
  no:{say:"I'll write you a letter in my own hand instead.",reply:s1("A letter from you? Honestly, that's even better. Thank you!"),fx:c=>c.fans(.04)},
  ignored:{reply:s1("I guess you're really busy. That's all right."),fx:null},
  nudge:'Sorry to ask again! I just had to try.'},

 {id:'free-tickets',kind:'stranger',on:['soldout'],who:n=>({name:n.full,tag:'Keeps a roll of your bannermen in Combe'}),
  ask:()=>['A lot of us could not get seats in the stands at your tourneys because they cost too much.','Could you give some seats away to bannermen who cannot afford them? It would mean everything to us.'],
  yes:{label:"Fine, I'll give some away.",reply:s1('THANK YOU. Everyone in Combe is cheering.'),fx:c=>{c.cost(c.small,'in seats you gave away');c.fans(.08);}},
  no:{say:'The price is the price.',reply:s1('Okay. Noted.'),fx:c=>c.fans(-.04)},
  ignored:{reply:s1('We will take that as a no.')},
  nudge:'Please think about it!'},

 // ---------- people you know: they can ask again ----------
 {id:'friend-feature',kind:'friend',on:['number1'],
  ask:()=>['Your ballad is top of the Bards\' Board! I am so happy for you.',"The bards are making a ballad about my deeds, and I'd love you in it. Is there any way you'd do it as a favour, without the usual fee? It would mean a lot to me."],
  yes:{label:"For you? I'll do it for free.",reply:s1("You're the best. I won't forget this."),fx:c=>c.bond(2)},
  no:{say:'I would love to, but I need my usual fee.',reply:s1("Okay, that's fair. I'll send the gold over."),fx:c=>{c.earn(c.fee,'for the verse');c.bond(-1);}},
  ignored:{reply:s1("I guess you're busy. Don't worry about it."),fx:c=>c.bond(-1)},
  nudge:'Did you get my letter about the ballad?'},

 {id:'friend-rent',kind:'friend',on:['payday'],size:'medium',
  ask:()=>['I hate even writing this.',"I lost my place in the Bree watch last month and the pay stopped. The rent on my room is due and I'm short. Could you help me out? I'll pay you back when I can."],
  note:()=>'For rent',
  yes:{reply:s1('You have no idea what this means. I owe you big.'),fx:c=>c.bond(2)},
  no:{say:"I can't this time, sorry.",reply:s1('Okay. I thought we were closer than that.'),fx:c=>c.bond(-2)},
  ignored:{reply:s1("You read it. That's fine. I know where I stand now.")},
  nudge:'Sorry to push. The rent is due this week.'},

 {id:'broke-star',kind:'acquaint',on:['award'],size:'medium',
  ask:c=>[`It's ${c.first}. We met a little while ago. Congratulations on the prize.`,"This is embarrassing, but my patron house keeps almost all my gold and I'm broke. If you could help me out, I won't forget it."],
  note:()=>'To get by',
  yes:{reply:s1("Truly? Thank you. Let's share a supper soon."),fx:c=>c.bond(3)},
  no:{say:"Sort out your patron first, then we'll talk.",reply:s1('Yes. Okay.'),fx:c=>c.bond(-1)},
  ignored:{reply:s1('Forget I asked.')},
  nudge:'Sorry, I know this is awkward.'},

 {id:'rival-feature',kind:'rival',on:['charts'],
  ask:()=>["I know we haven't been on good terms.",'But the ballad about you is in every tavern, and I want a verse in it. Let us put everything behind us. What do you say?'],
  yes:{label:"Fine. Let's do it.",reply:s1('Respect. A truce, then.'),fx:c=>{c.peace();c.fans(-.04);c.note('Some of your bannermen do not like it.');}},
  no:{label:'Turn them down in public',say:"Not a chance. And I'm saying it out loud.",reply:s1('Wow. Okay. Remember you chose this.'),
   fx:c=>{c.gossip(`${c.me} publicly turns down ${c.name}'s plea for a verse`);c.celeb(.4);}},
  ignored:{reply:s1('Silence. Of course.'),fx:null},
  nudge:'The offer is still open. For now.'},

 {id:'fan-promo',kind:'contact:fanclub',on:['charts'],size:'medium',
  ask:c=>[`It's ${c.first}, who keeps the roll of your bannermen. Your ballad on the Bards' Board is everything to us.`,"If you can send us some gold, we'll push it everywhere: town criers, painted banners and every tavern from Bree to Novigrad. All of it."],
  note:()=>'For town criers',
  yes:{reply:s1("Say no more. We start tonight."),fx:c=>{c.fans(.1);c.hype(40);}},
  no:{say:"My bannermen don't need paying.",reply:s1("Okay, fair. We'll keep singing it anyway.")},
  ignored:{reply:s1('No worries, we know you are busy!'),fx:null},
  nudge:'We are ready to go whenever you are!'},

 {id:'chart-fix',kind:'contact:label',on:['charts'],size:'big',need:(s,{isSigned})=>isSigned(s),
  ask:()=>['A quick word. I know people who can move your ballad up the Bards\' Board.',"It's not cheap, but it's certain. Nobody will ever know. Are you in?"],
  note:()=>'To move you up the Bards\' Board',
  yes:{reply:s1('Done. Watch the Board next week.'),fx:c=>c.later(3,'caught')},
  no:{say:"I'll keep my real place.",reply:s1('Suit yourself.')},
  ignored:{reply:s1('The offer is off the table.'),fx:null},
  later:{caught:c=>{c.gossip(`${c.me} paid to cheat their place on the Bards' Board, Oxenfurt masters say`);c.fame(-.4);c.note('The ballad never moved, and now everyone knows you paid.');return {texts:['Bad news. Someone talked. Sorry.']};}},
  nudge:'I need an answer by the end of the week.'},

 {id:'brand-free',kind:'contact:brand',on:['levelup'],
  ask:()=>['Congratulations on everything lately, from all of us at Madam Malkin\'s.',"We'd love you to wear our new travelling robes at your next few deeds. We can't pay right now, but having you seen in them would be good for both of us."],
  yes:{label:"Send them over. I'll wear them.",reply:s1("Wonderful, they're on their way by owl!"),fx:c=>c.celeb(.3)},
  no:{say:"My name doesn't come free anymore.",reply:s1('Understood. Maybe next season.')},
  ignored:{reply:s1('We will write to you again next season.'),fx:null},
  nudge:'Just following up on our letter!'},

 {id:'reporter-trip',kind:'contact:reporter',on:['award'],size:'medium',
  ask:c=>[`It's ${c.first}, from the Daily Prophet. Congratulations on the prize. I've been writing about you since the start.`,"I'd love to sit down with you this week, just the two of us. The Prophet won't pay for my journey, so would you be able to help with the cost?"],
  note:()=>'The journey',
  yes:{reply:s1("Thank you. I'll make sure it's a great piece."),fx:c=>{c.celeb(.5);c.fans(.06);}},
  no:{say:"I'll talk to you, but I can't pay for the journey.",reply:s1("That's fair. I'll find a way."),fx:c=>c.celeb(.2)},
  ignored:{reply:s1("I'll take that as a no. No hard feelings."),fx:null},
  nudge:'Do you have time this week?'},

 {id:'crew-bonus',kind:'contact:crew',on:['soldout'],size:'small',
  ask:c=>[`It's ${c.first}, head of your squires. What a tourney yesterday!`,'The squires worked through the night polishing armour and mending tack to make it happen. Would you send a little extra for everyone? It would mean a lot to them.'],
  note:()=>'A little extra for the squires',
  yes:{reply:s1("They're going to love you for this. Thank you."),fx:c=>{c.sq(.3);c.note('The squires talk you up in every yard they work.');}},
  no:{say:'You were paid what we agreed.',reply:s1("Understood. I'll let them know."),
   fx:c=>{c.post('Worked all night before a tourney with a full stand. Nothing extra, not even a thank-you. Back to the stables tomorrow.');c.fans(-.03);}},
  ignored:{reply:s1("I guess I'll tell them no.")},
  nudge:'The squires keep asking me about this.'},
];
