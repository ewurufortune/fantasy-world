import {scene} from '../quest-authoring.mjs';
import {say,n,ask} from './scene-helpers.mjs';
const p=(...a)=>say('player',...a),m=(...a)=>say('mentor',...a),b=(...a)=>say('singer',...a),r=(...a)=>say('rival',...a),law=(...a)=>say('stylist',...a),c=(...a)=>say('boyfriend',...a),i=(...a)=>say('producer',...a),h=(...a)=>say('host',...a);
const close=line=>({...line,camera:{shot:'close',target:line.speaker}});
const stage={scenery:'open-mic',setup:'quest-standing',seated:false};
const standing={setup:'quest-standing',seated:false};
const beat=(id,location,cast,lines,extra)=>({...scene(location,cast,lines,{...(location==='hotel'?standing:{}),...extra}),id});
const choice=(id,label,next)=>({id,label,next,kind:'response'});
const remember=(line,quest,choice,yes,no)=>({...line,condition:{quest,choice,yes,no}});
const message=(id,context,posts)=>({...n(context),social:{id,platform:'messages',context,posts}});
function chapter(number,title,brief,venue,cast,blocks,extra={}){
 const id=`fame-${String(number).padStart(2,'0')}`,indices=Object.fromEntries(blocks.map((b,j)=>[b.id,j]));
 for(const block of blocks){if(block.next!==undefined)block.next=indices[block.next];if(block.choices)block.choices=block.choices.map(c=>({...c,next:indices[c.next]}));}
 return {id,title,brief,venue,arc:'career',thread:'fame',chapter:number,revision:1,careerTime:'Your first months in Westhaven',requires:[number===5?'unwanted-favorite-04':`fame-${String(number-1).padStart(2,'0')}`],cast,slots:[],repeatable:true,rewardOnce:true,coins:150,xp:60,careerReward:{fame:8,celebrity:3,craft:5},approaches:[],blocks,...extra};
}
export const WANT_ME_TO_DO_WHAT=chapter(5,'You want me to do what?','Normani has invited you into a room you used to see in photos. Before the night ends, she will ask you to disappear.', 'The Velvet Room', {singer:'story-bodak',boyfriend:'story-chinedu',rival:'social_normani',stylist:'fashion_3'},[
 beat('gift','livingroom',['singer','boyfriend'],[
 n('Before your duet with **Normani**, you stop at **Bodak’s** house. She waves you over to admire a glittering bracelet. Beside her is **Chinedu Okeke**, her boyfriend, who plays football for **CD Valdemar**, a smaller club in Spain’s top division.'),
 b('Look at this! I told him I don’t wear apologies unless they come in a box.','happy'),
 c('She makes me sound terrible. I flew in to spend time with her.','happy'),
 b('And I’m recording again next week. Tell **Martin** I want the room with the good piano.','happy'),
 c('We’ll talk about that. You’ve only just had a baby. You don’t need to run back to work for people who laughed at you.','neutral'),
 b('I said I wanted to record. I didn’t ask whether I was allowed.','angry'),
 ask(c('I’m looking after her. You understand that, don’t you?','neutral'),'velvet-boyfriend',[
 ['challenge','She sounded excited until you interrupted.',p('She sounded excited until you interrupted. I want to hear what she’s making.','neutral'),b('Thank you! Someone in this room remembers I’m a rapper.','happy'),c('We’ll discuss it when we’re alone.','resentful')],
 ['singer','Bodak, what are you going to record?',p('**Bodak**, what are you going to record? You haven’t told me yet.','happy'),b('Something loud enough to annoy him in the car. Come over next week and I’ll play it for you.','happy'),c('If we’re here next week. I’ve got plans for us too.','neutral')],
 ]),
 n('As you leave, you hear **Chinedu** say, “You promised me we’d talk about television.” **Bodak** answers, “Then talk. Stop deciding everything before I’m in the room.”'),
 ],{next:'velvet',roomTier:2}),
 beat('velvet','rooftop',['rival','stylist'],[
 n('**The Velvet Room** has a private terrace above the club. **Normani** greets you beside **Law Roach**, the stylist whose celebrity looks you have saved on your phone. A guest recognises you from **The Lantern** and asks whether you’re singing tonight.'),
 r('This is **{player}**. We’re performing together.','happy'),
 law('I saw a little of your show. You looked like you wanted that audience. That’s a good start.','happy'),
 p('I did. I still can’t believe you watched it.','happy'),
 law('I’m helping dress a launch next month. Give me your number before you leave. I’m always meeting new people through the same five people.','neutral'),
 r('Later. We need to get ready.','worried'),
 n('**Normani** has hardly touched her drink. When someone calls her name, she waves instead of answering. Once **Law** turns to another guest, her smile disappears.'),
 ],{next:'request'}),
 beat('request','backstage',['rival'],[
 r('My voice is gone. I thought it would come back by tonight.','worried'),
 p('Then tell them. We can sing another night.','neutral'),
 r('You don’t understand. People I begged to come are here. I need you to sing behind the curtain while I do the song.','pleading'),
 close(p('You want me to hide while you pretend that’s your voice?!','angry',11)),
 r('One song. I introduced you to **Law**. I can introduce you to more people.','neutral'),
 ask(r('Nobody has to know.','pleading'),'velvet-reaction',[
 ['insult','You invited me because you needed my voice.',p('You invited me because you needed my voice. Was any of that upstairs real?','hurt'),r('I could have asked someone else. I thought we could help each other.','resentful')],
 ['tempted','You’re offering something I actually want.',p('You’re offering something I actually want. That doesn’t mean you get to humiliate me to give it to me.','angry'),r('Then tell me what it will take. Quickly.','worried')],
 ]),
 n('The host calls for applause for **Normani’s solo performance**. Through the curtain, you hear the guest who recognised you ask what happened to the duet. **Normani** reaches for your microphone.'),
 close(p('You’ve already told them I’m not singing?','angry')),
 ],{choices:[choice('velvet-refuse','Refuse to sing from hiding.','refuse'),choice('velvet-credit','Offer to help only if she introduces you onstage.','credit')]}),
 beat('refuse','backstage',['rival'],[
 p('No. You can explain why you’re not singing, or you can introduce me. I’m not your secret.','angry'),
 r('They’re waiting!','worried'),
 p('I can hear them. Make up your mind.','angry'),
 n('Someone knocks on the dressing-room door. **Normani** shuts her eyes, then tells the host she is unwell and you will sing instead. She lets you pass without looking at you.'),
 r('Enjoy it. You’ve been wanting a night without me anyway.','resentful'),
 ],{next:'perform'}),
 beat('credit','backstage',['rival'],[
 p('Say my name. Tell them I’m singing because you can’t. Then come and stand beside me if you want.','neutral'),
 r('You really want everyone to watch me admit that?','hurt'),
 p('I’m not making you sing with no voice. Don’t make me disappear because mine works.','angry'),
 n('**Normani** goes out and tells the audience she has lost her voice. She introduces you, then moves aside. You step into the light beside her instead of waiting behind the curtain.'),
 ],{next:'perform'}),
 beat('perform','club',[],[
 {...n('You sing **“Stay With Me Tonight.”** A woman from **The Lantern** calls your name before the chorus. The terrace guests keep talking at first, but the people near the stage turn to listen.'),performers:{player:1}},
 p('Thank you! Especially whoever remembered my name before I told you.','happy',14),
 message('velvet-first-fan','After the song, a message arrives from someone who has now heard you twice.',[{name:'Mina',text:'I was at The Lantern too! You sounded so good tonight. Where can I hear that song again?',comments:[{name:'Mina',text:'My friend asked who you were. I got to say I saw you before this 😭'}]}]),
 close(p('Someone came back to hear me. I’m saving this.','happy')),
 ],{...stage,next:'after'}),
 beat('after','rooftop',['stylist','rival'],[
 law('Now I’ve heard a whole song. Send me the dates of your next shows.','happy'),
 remember(r('','neutral'),'fame-05','velvet-credit','I told you I could get you in front of people.','You got what you wanted. I hope you remember how you got into this club.'),
 p('I’ll remember the person who asked where they could hear me again.','neutral'),
 n('**Law** gives you his number. As you save it, a message from **Martin** covers the screen: “Come to my office tomorrow. Chinedu has been selling something that doesn’t belong to him.”'),
 ],{end:true,outcome:'You sang under your own name, met Law Roach and received your first message from a returning listener. Martin needs to speak about Chinedu.'}),
]);

export const SELLING_HER_FUTURE=chapter(6,'He’s selling her future','Bodak thinks her boyfriend supports her comeback. Martin has seen the television show he is trying to sell.', 'Inez’s rooftop dinner',{boyfriend:'story-chinedu',producer:'story-inez'},[
 beat('brief','office',['mentor'],[
 m('Remember **Chinedu** telling her she didn’t need to record? He’s pitching a show where she has his baby and they film the pregnancy.','angry'),
 p('Another baby? She just told us she wants to make music!','angry'),
 m('She hasn’t agreed. **Inez Sol**, the producer, sent me his proposal because he put my name on it too. He says we’re all delighted.','angry'),
 p('Oh, he’s brave. Does **Bodak** know?','worried'),
 m('No. And if I confront him, he’ll tell her I’m trying to control their relationship. Inez has invited you to dinner as a newer artist who might appear on the show.','neutral'),
 p('You want me to ruin it before he gets paid.','neutral'),
 m('Exactly. He’s promised cameras inside his football club. His agent told me the club refused. Inez doesn’t know that yet.','neutral'),
 ask(m('Her label has set money aside for this album. If he talks her into cancelling it, they could spend that money on someone else.','angry'),'deal-stakes',[
 ['loyal','She was so happy talking about recording.',p('She was so happy talking about recording. Then he made her feel selfish for wanting it. I’ll go.','angry'),m('Make him answer questions in front of someone he needs to impress. He can’t just send you out of the room.','neutral')],
 ['ambition','And I get to meet a television producer.',p('And I get to meet a television producer. I can stop him and give her a reason to remember me.','neutral'),m('You can. Just don’t sell **Bodak** something else while you’re stopping him.','neutral')],
 ]),
 m('Keep me out of it. **Inez** knows why you’re there. Chinedu thinks this dinner ends with money in his account.','neutral'),
 ],{next:'dinner'}),
 beat('dinner','rooftop',['boyfriend','producer'],[
 n('**Inez Sol** makes entertainment shows. At her rooftop table, **Chinedu** has already ordered champagne. He greets you like a friend, then moves his phone beside his glass with its camera facing you.'),
 i('I asked you here because you’re starting a career. Would you stop recording to make a show like this?','neutral'),
 p('Does **Bodak** want to stop? I heard her making plans to go into the studio.','neutral'),
 c('She gets excited about everything. I know what she really needs.','neutral'),
 p('Then why isn’t she at the table?','angry'),
 c('Because I’m doing the boring part for her. You could have a regular place on the show. People would learn your name very quickly.','happy'),
 ask(c('I could put that in writing tonight.','neutral'),'deal-offer',[
 ['reject','I’m not helping you talk over her.',p('I’m not helping you talk over her because you offered me a camera.','angry'),i('Good. I’d rather hear what you think than watch you agree for a part.','neutral')],
 ['price','You must really need me to agree.',p('You must really need me to agree if I got promoted from guest to regular this quickly.','neutral'),c('I’m being generous. Don’t confuse that with desperation.','resentful')],
 ]),
 i('I haven’t approved an advance. I still need to know what I’d be paying to film.','neutral'),
 c('You’ll have her home, the baby, my club. Nobody else can give you that.','neutral'),
 ],{choices:[choice('deal-expose','Ask why the club has refused filming.','expose'),choice('deal-reverse','Pitch a show that follows him instead.','reverse')]}),
 beat('expose','rooftop',['boyfriend','producer'],[
 p('Except the club has refused to let you film there. Your agent knows. Why are you still promising it?','neutral'),
 c('Who told you that?','angry'),
 i('Is it true?','neutral'),
 c('They’ll change their minds when they see the money.','angry'),
 i('My money? You want me to pay you for permission you don’t have?','angry'),
 p('And you’ve promised **Bodak’s** year without having her here to agree. What else are we supposed to take your word for?','angry'),
 c('You’re barely in this business. Watch how you speak to people.','angry'),
 i('The answer is no, **Chinedu**. I’m not paying for this show.','neutral'),
 ],{next:'threat'}),
 beat('reverse','rooftop',['boyfriend','producer'],[
 p('Why not make it about you? Your matches, your mistakes, what happens when you don’t get picked. **Bodak** can make her record.','neutral'),
 i('A boyfriend trying to become famous in his own right. That could be interesting. Would you let us film the bad days too?','neutral'),
 c('Not if you’re trying to make me look pathetic.','angry'),
 p('But you were happy for cameras to follow her when she was exhausted with a new baby?','angry'),
 c('People already care about her! They’re not paying to watch me sit on a bench.','angry'),
 i('Then she is the show, and she hasn’t agreed to it. I’m not giving you an advance.','neutral'),
 c('You’ve let this nobody waste my evening.','angry'),
 ],{next:'threat'}),
 beat('threat','rooftop',['boyfriend','producer'],[
 close(c('Did **Martin** send you?','angry',6)),
 ask(p('I asked questions you couldn’t answer.','neutral'),'deal-exit',[
 ['leave','I’ve heard enough. I’m leaving.',p('I’ve heard enough. I’m leaving. Thank you for dinner, **Inez**.','neutral'),c('You think she’ll thank you when she hears about this?','angry')],
 ['answer','Bodak gets to decide what she does next.',p('**Bodak** gets to decide what she does next. You don’t get paid for deciding before she does.','angry'),c('You can explain that to her yourself.','angry')],
 ]),
 n('**Chinedu** picks up his phone and leaves. **Inez** doesn’t follow. She asks you to stay until his car has gone.'),
 ],{next:'contact'}),
 beat('contact','rooftop',['producer'],[
 i('He thought you’d agree because you wanted a part. You didn’t. I can use someone who keeps their head in a room like that.','neutral'),
 p('If you call, tell me what I’m walking into next time.','neutral'),
 i('Fair. Give me your number.','happy'),
 n('As you leave, **Bodak** calls. “Why is my boyfriend saying I need to keep you away from him?” Before you answer, she adds, “And why has he sent me a picture of you at that table?”'),
 ],{end:true,outcome:'Chinedu lost the television deal. Inez has your number, but he has shown Bodak you were at the dinner.',coins:0}),
]);

export const MORE_THAN_COMMENTS=chapter(7,'More than the comments','Bodak wants an explanation. But when you reach her house, she won’t let anyone see her.', 'Bodak’s house and The Lantern',{singer:'story-bodak',stylist:'fashion_3'},[
 beat('house','livingroom',['singer'],[
 n('You arrive expecting **Bodak** to shout about the dinner. Instead, she is curled on the sofa with the curtains closed. A photograph from her last party is open on her phone, surrounded by cruel jokes about her body.'),
 b('Before you start, **Chinedu** says you called him a liar. He wouldn’t tell me what you said he lied about.','neutral'),
 remember(p('','neutral'),'fame-06','deal-expose','He promised **Inez** she could film inside his football club. The club won’t let him. I asked him why he was still promising it.','I asked why he couldn’t make a show about himself. He said people only cared because of you. **Inez** wouldn’t pay him for that.'),
 b('Then he can explain that to her. He’s been ringing me all morning as if I’m supposed to fix it.','resentful'),
 p('You don’t look like you’ve slept.','worried'),
 b('I haven’t. Apparently my backside is the most interesting thing I’ve done in twenty years.','resentful'),
 p('You’ve been reading all of them?','worried'),
 b('I kept thinking I’d reach a nice one. Then I got angry at myself for looking. **Chinedu** says I should stop going out if I can’t take it.','hurt'),
 ask(b('Maybe I should. Nobody’s making jokes about me in this room.','sad'),'comments-invite',[
 ['music','Come hear music with me. No cameras.',p('Come hear music with me. **The Lantern** is having a quiet evening for the singers. We can leave whenever you want.','kind'),b('If somebody sings my song badly, I’m leaving before the chorus.','neutral')],
 ['company','I want to go with you, not look after you.',p('I want to go with you, not sit here looking worried until you send me home. Get dressed. I’ll wait.','neutral'),b('You’ve got very bossy for someone who still needs directions everywhere. Give me twenty minutes.','neutral')],
 ]),
 n('She opens her wardrobe and rejects your first suggestion immediately. By the time she finds what she wants, she is arguing about your taste instead of refreshing the comments.'),
 ],{next:'room',roomTier:2}),
 beat('room','club',['singer'],[
 n('At **The Lantern**, a regular saves two seats. Another guest hands you an envelope with your name on it. Inside is a note: “I brought my sister after I heard you last time. Please keep singing.” You read it twice before putting it carefully away.'),
 p('That’s the first thing anyone’s written to me because they liked my music.','happy'),
 b('Keep it. You’ll want it on the night one idiot makes you forget the people who came for you.','neutral'),
 n('She enjoys telling the table about an old tour until someone near the bar repeats a joke from the photograph. Two people laugh. **Bodak** stops in the middle of her sentence.'),
 close(b('I heard you. Say it properly if you’re so proud of it.','angry',11)),
 n('The person looks away, but **Bodak** has already reached for her bag. She tells you to stay if you want; she is going home.'),
 ],{...stage,choices:[choice('comments-confront','Make the person answer for it.','confront'),choice('comments-sing','Ask Bodak to sing with you before she goes.','sing')]}),
 beat('confront','club',['singer'],[
 p('You were loud enough a second ago. She came here to hear music. What did you come here to do?','angry',6),
 n('The person says it was only a joke. A singer at the next table tells them to leave it. Nobody laughs when they try to repeat it, and they move to the other end of the bar.'),
 b('Don’t look at me like I’m about to shatter. Order me something to eat. I got dressed for this.','neutral'),
 p('You’re staying?','happy'),
 b('I’m not giving them my seat as well.','resentful'),
 ],{...stage,next:'after'}),
 beat('sing','club',['singer'],[
 p('Sing **“Come Back for Me”** with me. Not to prove anything to that table. I wanted to do it with you before any of this happened.','kind'),
 b('And if I forget it again?','worried'),
 p('Then I’ll be beside you. We can stop if you want.','kind'),
 n('She watches the musicians for a moment, then leaves her bag on the chair and walks up with you. She tells the room she chooses the song tonight.'),
 {...n('You begin quietly together. **Bodak** gets through the verse and makes you wait while she stretches the last note. A regular cheers. This time she grins at you before taking a bow.'),performers:{player:1,singer:1}},
 b('You nearly came in too early. You know I like that bit.','happy'),
 ],{...stage,next:'after'}),
 beat('after','livingroom',['singer'],[
 n('A few days later, **Bodak** plays you part of a new song at her house. She still checks the photograph sometimes, but today she puts the phone down herself.'),
 b('I’m thinking about talking to a doctor about a reduction. I’ve been uncomfortable for a while. I don’t want those strangers deciding when I do it.','neutral'),
 ask(b('And I’m still going to look expensive. Don’t start bringing me sensible clothes.','neutral'),'comments-future',[
 ['tease','I wouldn’t dare. You hated my first choice.',p('I wouldn’t dare. You looked at my first choice like I’d insulted your mother.','happy'),b('It was beige. You brought that on yourself.','happy')],
 ['support','Do what makes you comfortable.',p('Do what makes you comfortable. You don’t owe the people in those comments a new body.','kind'),b('I know. I just need to remember it when I’m looking at my phone at two in the morning.','neutral')],
 ]),
 n('Your **phone** rings. **Law Roach** wants you at the **Maison Lune** boutique launch. He liked how you carried yourself at the club and has suggested you for a paid performance.'),
 p('A booking? For me? Yes, I’d love—','happy'),
 b('You’ll have to ask my manager.','neutral'),
 close(p('**Bodak**… he called my phone.','neutral')),
 ],{end:true,outcome:'You stood beside Bodak without deciding her future for her. Law called with a booking for you, and she tried to answer it.',roomTier:2}),
]);

export const INVITATION_FOR_ME=chapter(8,'The invitation was for me','Your name is on a fashion-launch invitation. Someone wants you back outside before the cameras arrive.', 'Maison Lune at the Bellwether Hotel',{singer:'story-bodak',stylist:'fashion_3',host:'reality_2',rival:'social_normani'},[
 beat('answer','livingroom',['singer'],[
 p('**Law** asked me. I want to finish the call.','neutral'),
 b('You still need someone to ask what they’re paying. People hear “new singer” and suddenly everybody’s doing you a favour.','neutral'),
 ask(b('Don’t look at me like I’m trying to keep you here.','resentful'),'invitation-bodak',[
 ['own','Then let me answer for myself.',p('Then let me answer for myself. I’m excited. I want to enjoy being asked before you start warning me.','neutral'),b('Fine. Tell me what they offered when you’re done. I reserve the right to laugh at it.','neutral')],
 ['help','Help me with the money, not the answer.',p('Help me ask about the money afterward. But the yes or no is mine.','neutral'),b('All right. Say yes if you want. Just don’t let them pay you in little bottles of perfume.','happy')],
 ]),
 n('You accept. **Maison Lune** is a local boutique holding its launch in the **Bellwether Hotel**. **Law** is styling the guests, and **Kris Jenner**, an invited host, is helping run the evening. Your invitation lists you as a performer.'),
 ],{roomTier:2,next:'entry'}),
 beat('entry','redcarpet',['stylist'],[
 n('At the hotel, **Law** checks your look while a photographer asks your name for the caption. A guest recognises you from the **Velvet Room**. Most people still need an introduction, but you no longer have to explain why you’re at the door.'),
 law('Turn a little. Let them get the whole look before they move you along.','happy'),
 p('I’ve practised this in mirrors. It’s very different when someone’s actually waiting.','happy'),
 law('Then make them wait two more seconds. You look good.','happy'),
 n('A staff member interrupts to say your performance has been cancelled. Someone has told the host that you refused to sing unless **Bodak** came with you.'),
 close(p('I didn’t say that. Who told them I said that?','angry')),
 ],{...standing,next:'lie'}),
 beat('lie','hotel',['host','stylist'],[
 h('I’m told you won’t perform alone. We’re not chasing another singer an hour before the event.','neutral'),
 p('I agreed to sing alone. I have the message on my phone.','angry'),
 law('I booked **{player}**. If that changed, I would have heard about it.','neutral'),
 h('**Normani** called. She said she was saving us an embarrassment.','neutral'),
 p('Of course she did.','angry'),
 n('**Law** shows **Kris** your reply. She restores the booking, then a staff member brings another request: the featured guest wants your look. You can change into something else while the guests finish taking photographs.'),
 law('No. I approved this look for **{player}**. It isn’t available because somebody likes it better now.','angry'),
 h('I’m asking, not taking it. But I need to get this evening moving.','neutral'),
 ],{choices:[choice('launch-keep','Keep your look and refuse to be pushed aside.','keep'),choice('launch-trade','Ask for a proper solo photo session in exchange.','trade')]}),
 beat('keep','hotel',['host','stylist'],[
 p('I’m keeping it. Someone tried to cancel me before I arrived. I’m not going to spend what’s left of the evening changing for someone else.','angry'),
 law('We’re done discussing the clothes. Where does the singer need to be?','neutral'),
 h('By the stage in ten minutes. And ready to sing.','neutral'),
 p('I was ready before anyone called you.','neutral'),
 ],{next:'normani'}),
 beat('trade','hotel',['host','stylist'],[
 p('If I agree, I want ten minutes with the photographer afterward. My name on the pictures, and nobody pulling me away for someone more famous.','neutral'),
 law('You can have a second look. I’ll arrange the pictures myself if that is what you want.','neutral'),
 h('Done. I’ll have someone keep the photographer here.','neutral'),
 n('**Law** takes you to change into a second version of the look in another fabric. He checks that the pieces match. You have traded away a moment you wanted, but this time somebody has agreed to give you something in return.'),
 ],{next:'normani'}),
 beat('normani','backstage',['rival'],[
 n('Outside the dressing room, **Normani** is talking to a guest. She stops when she sees you still wearing your performer’s pass.'),
 p('You told them I wouldn’t sing without **Bodak**. You tried to get me cancelled.','angry'),
 r('I said they should be careful. You’ve had a lot of help getting here.','neutral'),
 ask(r('Did you think one nice evening meant we were friends?','resentful'),'launch-sabotage',[
 ['expose','I told Law exactly who made that call.',p('I told **Law** exactly who made that call. If you try again, he’ll already know why.','angry'),r('Enjoy being his new project while it lasts.','resentful')],
 ['dismiss','You failed. I’m going to sing.',p('You failed. I’m going to sing, and you can watch or go home.','neutral'),r('You’d better be good. People are expecting quite a lot after all this fuss.','resentful')],
 ]),
 n('The host calls your name. As you walk toward the stage, she adds, “Let’s see whether all this fuss was worth it.” Conversations continue over the applause. Your first paid audience is already looking for a reason to be unimpressed.'),
 ],{end:true,outcome:'Normani tried to cancel your booking with a lie. You kept the performance and chose how to handle the clothing demand. Now you have to face the room.'}),
]);

export const CAME_FOR_SOMEONE_ELSE=chapter(9,'They came for somebody else','You kept the booking. Now you have to win over a room that was promised someone else.', 'Maison Lune at the Bellwether Hotel',{host:'reality_2',stylist:'fashion_3',producer:'story-inez'},[
 beat('stage','club',[],[
 n('You step onto the small stage at the **Maison Lune** launch. Two guests near the front turn toward you. Most keep talking. Before you can introduce the song, someone asks what time **Bodak** is coming.'),
 p('I’m singing tonight. I’m **{player}**.','neutral'),
 n('The guest holds up the launch invitation on their phone. Under the performance time it says **“Bodak and special guest.”** You can see your own name nowhere on it.'),
 close(p('They put her name on it? She isn’t even here.','worried',9)),
 ask(p('I need you to give me a minute.','neutral'),'launch-room',[
 ['direct','I’m the person singing. Give me one song.',p('I’m the person singing. Give me one song before you decide you’d rather keep talking.','neutral'),n('A woman at the front tells her friend to put the phone down. You hold her eye while the music starts.')],
 ['playful','I know you weren’t expecting me.',p('I know you weren’t expecting me. If I’m terrible, at least you’ll have something new to discuss at that table.','happy'),n('The nearest table laughs. You start before their attention drifts back to the drinks.')],
 ]),
 {...n('You sing **“Stay With Me Tonight.”** The first verse has to compete with conversation. Then a couple near the bar come closer. By the chorus, you can hear yourself clearly, and somebody asks their friend for your name.'),performers:{player:1}},
 p('There you are. I was starting to think I’d have to come and sing at your table.','happy'),
 ],{...stage,next:'decision'}),
 beat('decision','club',[],[
 n('The applause is real this time. Someone calls for another song, but the guest with the invitation asks again whether **Bodak** is coming. You see **Kris** shaking her head at you from beside the stage.'),
 ],{...stage,choices:[choice('booking-public','Tell the room Bodak was never booked with you.','public'),choice('booking-private','Finish, then demand an explanation backstage.','private')]}),
 beat('public','club',[],[
 p('I was booked on my own. **Bodak** never agreed to sing with me tonight. I only saw that invitation when you showed it to me.','neutral'),
 n('A few guests turn toward the host. You let them look, then ask the musicians to play the next song. You’re not leaving your own performance unfinished.'),
 {...n('You finish **“Come Back for Me”** and introduce yourself again. This time several guests say your name back. **Law** is applauding; **Kris** waits by the exit without joining him.'),performers:{player:1}},
 ],{...stage,next:'pay'}),
 beat('private','club',[],[
 p('You’ve got me tonight. And you’ve just asked for another song, so I’m taking that as permission to stay.','happy'),
 {...n('You finish **“Come Back for Me.”** The people closest to the stage join the chorus, and two guests ask for a picture afterward. You enjoy taking it before following **Kris** backstage.'),performers:{player:1}},
 ],{...stage,next:'pay'}),
 beat('pay','backstage',['host','stylist'],[
 p('Why was **Bodak’s** name on an invitation for my performance?','angry'),
 h('The boutique sent an early version. They hoped she would attend. It should have been corrected.','neutral'),
 law('You knew she wasn’t here before the introduction. You could have corrected it then.','angry'),
 remember(h('','neutral'),'fame-09','booking-public','You made the mistake public. Now guests want an explanation from us.','You finished the show. I appreciate that you didn’t turn it into an argument onstage.'),
 ask(h('What do you want me to do now?','neutral'),'booking-terms',[
 ['credit','Correct the invitation where you posted it.',p('Tell them who actually performed. Use my name, and say **Bodak** never agreed. Don’t leave me looking like someone who promised her to get a job.','angry'),h('I’ll have the boutique post the correction tonight.','neutral'),n('**Law** stays while the host sends the correction. You read it before she puts the phone away.')],
 ['pay','Pay me what we agreed. I did the show.',p('Pay me what we agreed. I did the show, and I’m not accepting excuses because your guests wanted someone else.','neutral'),h('You’ll receive the agreed fee. The performance was good.','neutral'),n('You wait until the payment arrives. Only then do you take off the performer’s pass.')],
 ]),
 law('Send me a picture from tonight. I want people to know who was wearing the look. Next time they call you, make them put your name on the invitation first.','neutral'),
 ],{next:'fans'}),
 beat('fans','hotel',['stylist'],[
 message('launch-fan-chat','Mina sends you a screenshot of her conversation with a friend after the show.',[{name:'Ellie',text:'Do you know the name of that singer?',comments:[{name:'Mina',text:'That’s {player}! I told you to listen instead of talking.'},{name:'Ellie',text:'Okay you were right. I asked for another song. Are we going to the next one?'},{name:'Mina',text:'If we can find out when it is. I sent a message.'}]}]),
 p('They want to come again. Not to see **Bodak**. To see me.','happy'),
 law('Then tell them when you’re singing. Two people bringing a friend is how a room starts looking familiar.','happy'),
 n('**Inez Sol** catches your eye from the doorway. **Law** says he’ll send your photographs and leaves you to speak to her.'),
 ],{next:'next'}),
 beat('next','hotel',['producer'],[
 i('You looked as though you belonged up there. That wasn’t an easy room.','happy'),
 p('I wanted the money. Then I wanted them to stop talking. Now I want to do it again.','happy'),
 i('Come to lunch this week. I have a client who needs someone discreet, and I’ll pay for your time.','neutral'),
 p('What kind of problem?','neutral'),
 i('An actress has decided who her husband should kiss in his next film. The producers have chosen someone else. She thinks you might help change their minds.','neutral'),
 close(p('She wants me to get someone replaced?','worried')),
 i('She wants to meet you first. And before you ask, **Chinedu** says I should never put you in a room with someone I like. I took that as a recommendation.','happy'),
 ],{end:true,outcome:'You earned your first paid performance outside The Lantern, gained returning listeners and kept Law’s support. Inez has offered a paid introduction to another client.'}),
],{coins:300,careerReward:{fame:12,celebrity:5,craft:10}});
export const BEYOND_BODAK=[WANT_ME_TO_DO_WHAT,SELLING_HER_FUTURE,MORE_THAN_COMMENTS,INVITATION_FOR_ME,CAME_FOR_SOMEONE_ELSE];
