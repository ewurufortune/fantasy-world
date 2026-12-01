// Classic mode: the people from your backstory. Your backstory (Career Paths' ORIGINS) decides who still writes to you
// from before the bards knew your name, and their letters arrive through the career. classic-messages.js sends them (see
// homeWeek there). The screen is a message thread, but every line reads as a letter or a raven: no phones, no apps.
// `c` is the same as the handouts' (handouts.js), plus:
//   c.cast(role)  the display name of someone else from your backstory ("Mother", "Master Corwin")
//   c.parent      the head of the house on a Highborn save: {name, role, known, word:'Mom'|'Dad'}
//
// HOME_CAST: who each backstory gives you. name(n)/tag(n) build the contact from n = {first,last,nick,handle,body,parent}.
// body is 0 (a man) or 1 (a woman); leave it out and it's a coin flip. nick: 'block' draws a Shire nickname, 'online' a
// road name (hometown-names.js).
// HOME_SCENES: letters. on: 'start' (the first week of the career, one per backstory), 'quiet' (any week), or a big
// moment from classic-messages ('award','payday','car' = a new mount,'home','jet','yacht' = a ship,'levelup').
// Plain letters only for now; asks (favours and requests for gold) can come later.

const s1=(...t)=>()=>t;
const sib=n=>n.body===0?'brother':'sister';
// The head of a highborn house signs as Father or Mother (classic-messages gives 'Dad' or 'Mom').
const word=c=>c.parent?.word==='Dad'?'Father':'Mother';
const parentWord=n=>n.parent?.word==='Dad'?'Father':'Mother';

export const HOME_CAST={
 'small-town':[
  {role:'mama',body:1,name:()=>'Mother',tag:n=>`Your mother, ${n.first} ${n.last}. Keeps the pie stall by the West Gate of Bree`},
  {role:'bestie',name:n=>`${n.first} ${n.last}`,tag:()=>'Rode in your first sellsword company, the Greyfield Lances. Still guards caravans on the Greenway'},
  {role:'cousin',name:n=>`${n.first} ${n.last}`,tag:()=>'Your cousin in Staddle. Let you sleep in the hayloft between contracts'},
  {role:'viewer',name:n=>`Old ${n.first} ${n.last}`,tag:()=>'Drinks in the corner of The Prancing Pony every night. Was there for your first brawl'},
 ],
 'child-actor':[
  {role:'mom',body:1,name:n=>`Mistress ${n.first}`,tag:n=>`${n.first} ${n.last}, the dryad-tender at Cair Paravel who raised you after the fauns found you in the Lantern Waste`},
  {role:'agent',name:n=>`${n.first} ${n.last}`,tag:()=>'Steward of the royal household at Cair Paravel. Still writes to offer you a post'},
  {role:'costar',name:n=>`${n.first} ${n.last}`,tag:()=>'The other foundling at court. You were page and squire together. Now keeps the lighthouse at the mouth of the Great River'},
  {role:'fan',name:n=>`${n.first} the Badger`,tag:()=>'A talking badger from the Lantern Waste. Has told your story to every burrow since you were small'},
 ],
 'famous-parent':[
  {role:'parent',name:n=>parentWord(n),tag:n=>n.parent?`${n.parent.name}, who ${n.parent.known}`:'The head of your house'},
  {role:'manager',body:0,name:n=>`Maester ${n.first}`,tag:n=>`${n.first} ${n.last}, who has kept the books and the ravens for ${n.parent?.name||'your house'} for thirty years`},
  {role:'sibling',name:n=>n.first,tag:n=>`Your elder ${sib(n)}, the heir. Thinks riding for songs is beneath the house`},
  {role:'trust',name:n=>`${n.first} ${n.last}`,tag:()=>'Your oldest friend, fostered with you at Highmere'},
 ],
 'bedroom-producer':[
  {role:'mom',body:1,name:()=>'Mum',tag:n=>`Your mum, ${n.first} ${n.last}. Runs the owl post counter in Ottery-under-Wold and still calls it “your wand business”`},
  {role:'duo',name:n=>`${n.first} ${n.last}`,tag:()=>'Your duelling partner from the Defence Against the Dark Arts classroom. Stayed on and sat their exams'},
  {role:'coach',body:0,name:n=>`Professor ${n.last}`,tag:()=>'Taught you Charms before you walked out of Hogwarts in fifth year'},
  {role:'sibling',name:n=>n.first,tag:n=>`Your little ${sib(n)}. A second-year at Hogwarts, and the only one who thinks you were right to leave`},
 ],
 'the-block':[
  {role:'ma',body:1,name:()=>'Ma',tag:n=>`Your ma, ${n.first} ${n.last}. Tells all of Bywater every time a tale of you reaches the Green Dragon`},
  {role:'homie',body:0,nick:'block',name:n=>n.nick,tag:()=>'Your oldest friend in the Shire. Never been further than the Brandywine Bridge'},
  {role:'store',body:0,name:n=>`Mr. ${n.last}`,tag:()=>'Keeps the pantry shop on Bagshot Row. Pinned the first song about you over his counter'},
  {role:'sibling',name:n=>n.first,tag:n=>`Your little ${sib(n)}, still at home under the Hill`},
 ],
 'quiet-loner':[
  {role:'mom',body:1,name:()=>'Mother',tag:n=>`Your mother, ${n.first} ${n.last}, in Mole’s Town. The only one who knows where you went when you left the Wall`},
  {role:'mod',nick:'online',name:n=>n.handle,tag:()=>'Your old ranging brother from Castle Black. Never told the Lord Commander which way you rode'},
  {role:'roommate',name:n=>`${n.first} ${n.last}`,tag:()=>'Kept the cell next to yours in the King’s Tower. Heard every nightmare through the wall'},
  {role:'sibling',name:n=>n.first,tag:n=>`Your older ${sib(n)}, who farms near Last Hearth`},
 ],
 'garage-band':[
  {role:'dad',body:0,name:()=>'Father',tag:n=>`Your father, ${n.first} ${n.last}. A cooper in Ard Carraigh who walked you to the foot of the Blue Mountains`},
  {role:'coach',body:0,name:n=>`Master ${n.first} of the Wolf School`,tag:()=>'Ran you through the Gauntlet at Kaer Morhen every morning for six years'},
  {role:'teammate',body:0,nick:'online',name:n=>n.handle,tag:()=>'Went through the training with you. Passed the Trial of the Grasses. You didn’t'},
  {role:'sibling',name:n=>n.first,tag:n=>`Your little ${sib(n)}. Practises your sword forms with a broom handle`},
 ],
 'always-online':[
  {role:'mom',body:1,name:()=>'Mother',tag:n=>`Your mother, ${n.first} ${n.last}. Sells fish on the Novigrad docks and hums every song you’ve ever written`},
  {role:'bestie',name:n=>`${n.first} ${n.last}`,tag:()=>'Played the lute beside you on Hierarch Square since you were thirteen'},
  {role:'hater',name:n=>`Master ${n.last}`,tag:()=>'A rival bard at the Rosemary and Thyme. Has mocked every verse of yours for five years. Never misses one'},
  {role:'sibling',name:n=>n.first,tag:n=>`Your ${sib(n)}. Pretends not to know you when you sing in the square`},
 ],
};

const T=(id,origin,role,on,...lines)=>({id,origin,role,on,texts:typeof lines[0]==='function'?lines[0]:s1(...lines)});
export const HOME_SCENES=[
 // ---- Sellsword from Bree ----
 T('st-start','small-town','mama',['start'],'Barliman says you’ve taken the room over the yard at The Prancing Pony. Is it true? Come by the stall at the West Gate.','I’ll bring you a pork pie. You look thin every time I see you.'),
 T('st-eat','small-town','mama',['quiet'],'Are you eating proper meals, or living on Barliman’s ale and stale bread?','Mrs. Butterbur told me what you ordered. I have spies, my love.'),
 T('st-bestie','small-town','bestie',['quiet'],'The Greyfield Lances drank your health at Sarn Ford last night. Even the captain.','Every carter on the Greenway asks if I know you. I tell them I taught you to hold a sword.'),
 T('st-bestie-lvl','small-town','bestie',['levelup'],'There are more people singing about you than there are in all of Bree now.','Truly. I counted at the market. Lost count.'),
 T('st-cousin','small-town','cousin',['quiet'],'The hayloft in Staddle is yours whenever you need it. Just stop sharpening your sword at midnight.','The cows can’t sleep. Neither can I.'),
 T('st-cousin-home','small-town','cousin',['home'],'A house of your OWN? Who will keep the cows awake in Staddle now?','I’ll miss it. Tell no one I said so.'),
 T('st-viewer','small-town','viewer',['quiet'],'Remember your first brawl in the Pony’s common room? Over a bowl of stew?','I still sit in the same corner. Still watching. Proud of you.'),
 T('st-award','small-town','mama',['award'],'They read your name out at the market cross. I dropped a whole tray of pies.','I don’t understand what it was for, but I’ve never been prouder.'),
 // ---- Narnian foundling ----
 T('ca-start','child-actor','mom',['start'],'The robins tell me you’ve gone east to Bree. Bree! With all those Men and no trees worth talking to.','Every dryad in the Lantern Waste remembers the little thing the fauns found by the lamp-post. Make them proud.'),
 T('ca-agent','child-actor','agent',['quiet'],'There is still a post for you in the royal household at Cair Paravel. Keeper of the Eastern Stair. It pays in silver.','Very well. But write to me when you are famous enough to be knighted.'),
 T('ca-agent-lvl','child-actor','agent',['levelup'],'Very well. You are famous enough to be knighted.','Three great houses have written to ask about you. I told them you are still of this court. Are you?'),
 T('ca-costar','child-actor','costar',['quiet'],'A minstrel at the lighthouse sang about you tonight. He got the bit with the river otter wrong.','You still owe me for that. Come and see the light at the river mouth.'),
 T('ca-fan','child-actor','fan',['quiet'],'I have told your story in forty-one burrows this winter. The young ones want the part about the snow every time.','I am not complaining. Do something new so I have more to tell.'),
 T('ca-mom-car','child-actor','mom',['car'],'A horse of your own? Remember when you rode the Great River ferry because you couldn’t afford a pony?','Be kind to it. Horses talk here, you know. Somewhere they might.'),
 // ---- Highborn second son or daughter ----
 T('fp-start','famous-parent','parent',['start'],c=>[`It is your ${word(c)} who writes. I heard the tale of your first deed in Bree. You did well. Nervous, but well.`,'Pay no mind to what they say about our house. I never have.']),
 T('fp-parent-lvl','famous-parent','parent',['levelup'],c=>['A guest at our table asked whether I was your parent. Not the other way around.',`I liked that more than I expected. Your ${word(c)}.`]),
 T('fp-manager','famous-parent','manager',['quiet'],'A merchant house sent a raven today. They want you, not the house’s name. The first time in thirty years.','I have the letter sealed and waiting. Write back soon.'),
 T('fp-sibling','famous-parent','sibling',['quiet'],'You know our house has a name to keep, yes? The bards in Highmere sing that you fell in the river at Bree.','The whole hall laughed. I hate that it was funny.'),
 T('fp-trust','famous-parent','trust',['quiet'],'Remember when we were caught climbing the curtain wall at Highmere and you said “do you know who my mother is”?','Now people say “do you know who that is” about you. Strange times.'),
 T('fp-award','famous-parent','parent',['award'],'An honour of your own. Not the house’s. Yours.','Hang it in the great hall, where I can see it when I visit.'),
 // ---- Hogwarts dropout ----
 T('bp-start','bedroom-producer','mom',['start'],'You left Hogwarts to go and live in an inn in Bree? With Muggles and horses?','I’m not saying no. I’m saying wear your cloak. And write by owl every week.'),
 T('bp-duo','bedroom-producer','duo',['quiet'],'Duelling practice on Saturday at the Three Broomsticks? Or are you too famous for Hogsmeade now.','Someone in a Bree tavern told me you beat me in fourth year. You didn’t. My wand slipped.'),
 T('bp-coach','bedroom-producer','coach',['quiet'],'Word of your Disarming Charm reached the staff room. Your wrist is still lazy on the flick.','Correct that, and nobody between here and Bree will best you.'),
 T('bp-sibling','bedroom-producer','sibling',['quiet'],'Everyone in Gryffindor Tower knows who you are now. I’m popular. Thank you.','Can you mention me in a tale? Just once. PLEASE.'),
 T('bp-sibling-lvl','bedroom-producer','sibling',['levelup'],'A bard said my name in a song about you and now the owls won’t stop coming.','Best week of my life. Never do it again.'),
 T('bp-mom-home','bedroom-producer','mom',['home'],'A whole house! Without a single O.W.L.!','I take it all back. Well, most of it. Still wear your cloak.'),
 // ---- Hobbit who left the Shire ----
 T('tb-start','the-block','ma',['start'],'I told all of Bywater you were off to Bree to do great deeds. Don’t make a fool of me.','Mrs. Proudneck has already baked a seed cake for when the first tale arrives.'),
 T('tb-homie','the-block','homie',['quiet'],'A tinker at the Green Dragon told us about your deed at Rivendell. Elves! You never said hello to us in it.','Next time. The whole Green Dragon is listening.'),
 T('tb-store','the-block','store',['quiet'],'Folk come in asking for the mushrooms you said were the best in the West. I’ve run clean out.','Say something about my pickles next. I’ve a whole cellar of them.'),
 T('tb-sibling','the-block','sibling',['quiet'],'The little ones on Bagshot Row want your mark on a bit of parchment. I told them a penny each.','I’ll share it with you. Sixty-forty. My way.'),
 T('tb-ma-award','the-block','ma',['award'],'The whole of Bywater heard you won. Someone rang the bell at the Mill.','Come home and see them. They miss you terribly.'),
 T('tb-homie-car','the-block','homie',['car'],'You’ve a horse now? A proper big one? Not a pony?','Ride it down the Bywater Road. The children will lose their minds.'),
 // ---- Night's Watch deserter turned honest ----
 T('ql-start','quiet-loner','mom',['start'],'So you show your face in Bree now, under your own name. You have a good face. I gave it to you.','Keep your hood down when you can. Not too often.'),
 T('ql-mod','quiet-loner','mod',['quiet'],'The brothers at Castle Black still don’t know it was you they hear the songs about. Half of them think you died beyond the Wall.','I keep my mouth shut. Always have.'),
 T('ql-mod-lvl','quiet-loner','mod',['levelup'],'Your name reached the mess hall today. I choked on my porridge.','I said nothing. Nothing at all. This is a good problem.'),
 T('ql-roommate','quiet-loner','roommate',['quiet'],'Heard your name in a song at an inn in White Harbor. A whole table singing it.','Strangest thing that’s ever happened to me, and I’ve seen wights.'),
 T('ql-sibling','quiet-loner','sibling',['quiet'],'Folk at the Last Hearth market don’t believe we share blood.','Send me a letter in your own hand. Proof.'),
 // ---- Witcher school washout ----
 T('gb-start','garage-band','dad',['start'],'Kaer Morhen’s loss. Go and show them what they let ride away.','I’ll hear every tale. Probably in the cooperage, with the hammer going. Don’t tell the guild.'),
 T('gb-coach','garage-band','coach',['quiet'],'A merchant from Novigrad told me about your fight. Your footwork in the second turn is still there.','Keep your strength up. A crowd watching makes every swing feel heavier.'),
 T('gb-teammate','garage-band','teammate',['quiet'],'The lads in the keep listen to the tales of you over supper. Even Vesemir pretends not to.','Come and spar on the courtyard sometime. We’ll let you win. Maybe.'),
 T('gb-sibling','garage-band','sibling',['quiet'],'Can I ride out with you once? I can do all of Sign of Quen with the broom. Forty-two times in a row.','Forty-three yesterday.'),
 T('gb-dad-award','garage-band','dad',['award'],'Never got a medallion at Kaer Morhen. Now you’ve an honour that’s bigger anyway.','Proud of you. Always was.'),
 // ---- Novigrad street bard ----
 T('ao-start','always-online','mom',['start'],'A sailor off the Bree road told me you sang at The Prancing Pony. The whole dock heard me shout.','I sang it for the fishwives after. They clapped. I clapped too.'),
 T('ao-bestie','always-online','bestie',['quiet'],'Your new ballad is in every tavern on the Novigrad waterfront. The good kind of famous. I asked twice.','I copied the verses down for the songbook.'),
 T('ao-hater','always-online','hater',['quiet'],'Your last song was dreadful.','I stood through all six verses though. Dreadful.'),
 T('ao-hater-lvl','always-online','hater',['levelup'],'Very well, that one was good.','Burn this letter.'),
 T('ao-sibling','always-online','sibling',['quiet'],'My friends found out we’re family. My life in Novigrad is over.','Also, can you sing my friend’s name in a song. She keeps asking.'),
];
