import {scene} from '../quest-authoring.mjs';
import {say,n,ask} from './scene-helpers.mjs';
const p=(...a)=>say('player',...a),b=(...a)=>say('singer',...a),t=(...a)=>say('host',...a);
const stage={scenery:'open-mic',setup:'quest-standing',seated:false};
export const NOT_HER_REPLACEMENT={
 id:'unwanted-favorite-04',title:'Don’t call me her replacement',arc:'career',thread:'fame',chapter:4,
 brief:'The Lantern offers you another show. You arrive to find Bodak’s name crossed out—and her fans waiting for her.',
 careerTime:'Your return to The Lantern',venue:'The Lantern',requires:['unwanted-favorite-03'],slots:[],cast:{singer:'story-bodak',host:'social_teyanataylor'},
 repeatable:true,rewardOnce:true,coins:150,xp:60,careerReward:{fame:12},approaches:[],
 blocks:[
 scene('backstage',['host'],[
 n('You come to **The Lantern** without **Martin**, as requested. The manager introduces you to **Teyana Taylor**, who is putting on Friday’s guest show. She wants to hear your side before offering you a place.'),
 t('I saw **Bodak’s correction**. I run **The Lantern**, and I want your version before we discuss another show. Tell me what happened.','neutral',6),
 {...p(''),condition:{quest:'unwanted-favorite-02',choice:'lantern-help',yes:'She forgot the words and asked me to help. I stayed beside her until she could finish. I didn’t know somebody was going to make it look cruel.',no:'She forgot the words and I took over. I liked the applause too much. But I didn’t bring her up there or plan to embarrass her.'},emotion:'hurt',action:12},
 t('Thank you for telling me yourself. I can offer you two songs on Friday. It’s a small show, but I want people to hear you properly.','kind'),
 ask(t('Would you like to do it?','kind'),'return-offer',[
 ['want','Yes. I want them to remember my singing.',p('Yes. I want somebody to hear my name and remember a song instead of an argument.','pleading'),t('Then come prepared to sing. You don’t owe the room another apology.','kind')],
 ['worry','Is Bodak okay with me coming back?',p('Is **Bodak** okay with me coming back? I don’t want to walk into another fight I didn’t know was happening.','worried'),t('You don’t need her permission. I’m offering you your own place.','neutral',6)],
 ]),
 n('You accept. But when you return on Friday, a **poster** by the door has **Bodak’s name** crossed out and yours written underneath. A woman in the queue asks if you are the person taking her place.'),
 p('No. I’m doing two songs. She’s still…','worried',22),
 n('You stop because you don’t actually know. Before you can get inside, **Bodak** steps out of a car behind you.'),
 ],{next:1}),
 scene('street',['singer'],[
 b('Tell me you didn’t know about that poster.','hurt'),
 p('I didn’t. They offered me two songs. What did they tell you?','worried'),
 b('They cancelled me yesterday. Said they wanted a quiet night. Then someone sent me a picture of your name over mine.','angry'),
 p('They should have told me it was your place.','hurt'),
 ask(b('And would you have said no?','hurt'),'return-honesty',[
 ['yes','I would have asked them to tell you first.',p('I would have asked them to tell you first. I don’t want my first proper show to be the night everyone watched you find out you’d been replaced.','hurt'),b('I knew I was cancelled. I didn’t agree that I was finished. Those people out there still came to see me.','angry')],
 ['want','I don’t know. I really wanted the show.',p('I don’t know. I really wanted the show. I’m not going to pretend I’d find it easy to turn down.','shy'),b('At least you said it. I’ve been telling myself I just came to talk, but I brought my song with me.','hurt')],
 ]),
 n('A fan comes over and says they bought a ticket to hear **Bodak**. Two more people recognise her, and someone calls toward the door that she has arrived.'),
 b('I’m here now. They can let me sing.','angry',6),
 p('Please talk to **Teyana** before you go in there. They haven’t agreed to that.','worried'),
 b('I’m not standing outside my own show while you ask them whether I’m allowed in.','angry'),
 n('She walks into **The Lantern**. You follow as the people in the queue begin chanting her name.'),
 ],{seated:false,setup:'quest-standing',next:2}),
 scene('backstage',['host','singer'],[
 t('**Bodak**, we spoke yesterday. You can’t promise people a performance we cancelled.','angry'),
 b('You said you were changing the night. You didn’t say you were replacing me with the person I brought here.','hurt'),
 p('And you didn’t tell me either. You made it sound like a chance to start again.','angry'),
 t('I offered you the show because people asked to hear you again. If you and **Bodak** turn it into an argument, I’m the one refunding the tickets.','worried'),
 n('A staff member comes backstage to say people are asking for their money back. Someone near the stage shouts **Bodak’s name**, followed by “Give her the microphone!”'),
 b('If they want me, why are we even discussing this?','angry'),
 t('Because wanting you doesn’t mean I can trust tonight to go well.','hurt'),
 n('**Bodak** reaches for the door. **Teyana** steps in front of it and asks the staff to hold the music. If this becomes a fight in the room, neither of you will sing.'),
 t('I won’t give **Bodak** her old set back. But you can give her one of your two songs if you want. You’ll have one together, then one of your own. I’ll stay beside the stage.','worried'),
 t('Otherwise, I’ll tell the audience myself that she isn’t performing, and you keep both songs. Either way, nobody goes out there until we agree.','neutral',6),
 ],{choices:[
 {id:'return-share',label:'Give Bodak one of your songs. Sing it together.',kind:'response',next:3},
 {id:'return-solo',label:'Keep your songs. Ask Teyana to tell the crowd why.',kind:'response',next:4},
 ]}),
 scene('backstage',['host','singer'],[
 p('One together, then one on my own. But you have to agree to finish when she asks, **Bodak**. I won’t fight you for a microphone.','pleading'),
 b('You want a duet with me? You could have led with that.','neutral'),
 p('I wanted both songs to myself. I still do. Please don’t make me regret this.','hurt'),
 b('One song. But I’m choosing it. I’m not being wheeled out for something nobody remembers.','neutral',6),
 t('Then I’ll introduce both of you. Nobody is sneaking anybody onto my stage.','neutral',6),
 n('**Teyana** goes out first and explains the change. You wait for **Bodak** to reach for a drink, but she takes your hand instead.'),
 ],{next:5}),
 scene('backstage',['host','singer'],[
 p('I’m keeping my songs. But you need to tell them you cancelled **Bodak**. I’m not going out there to be blamed for another decision I didn’t make.','angry',6),
 t('I will.','neutral'),
 b('You know they’re going to watch me leave while you stay?','hurt'),
 p('I know. I hate that. But I can’t give up this chance to prove I care about you.','hurt'),
 {...b('Don’t ask me to stand at the back and clap.','resentful'),camera:{shot:'close',target:'singer'}},
 n('**Bodak** leaves by the side door. **Teyana** tells the audience that the venue cancelled her appearance and offers refunds. Several people leave, and you can see the empty spaces from backstage.'),
 ],{next:6}),
 scene('club',['singer'],[
 n('You begin **“Come Back for Me”** together. Before the second verse, someone shouts that **Bodak** should tell everyone why they cancelled her. She stops singing and lifts the **microphone** to answer.'),
 b('They said they couldn’t trust me to—','angry'),
 {...p('**Bodak**, please. We agreed to sing. Don’t let them take that from us as well.','pleading',22),target:'singer'},
 {...n('She looks back at you and comes in on the next line. You finish together, and this time she hands over the **microphone** when the song ends.'),performers:{player:1,singer:1}},
 b('You kept up. I’ll give you that.','happy'),
 p('Now let me show them the other song.','happy',10),
 n('The applause follows **Bodak** offstage, but a table near the front calls your name too. You’ve used half your time on her song. When you start your own, they stay facing you; for once you don’t have to compete with a conversation.'),
 ],{...stage,next:7}),
 scene('club',[],[
 p('I know some of you came for **Bodak**. I’m **{player}**, and you’re going to know my song before you leave.','neutral',6),
 n('A man near the front stands up and demands to know why you took **Bodak’s** place. Two people join in. **Teyana** signals for the music to wait while you stand there with the silent **microphone**.'),
 p('I didn’t cancel her show. **Teyana** has told you that herself. If you don’t want to hear me, you can get your money back. But if you’re staying, let me sing.','hurt'),
 n('The man swears and walks out. Someone follows him, but the others sit down. You nod to **Teyana** to start the music before you lose your nerve.'),
 {...n('You sing your first song into an uncomfortable silence. By the second, people have moved closer and someone sings the words back at you. You finish both songs, then make them cheer once more before you leave.'),performers:{player:1}},
 p('That’s more like it! Remember my name when they ask who you saw tonight.','happy',14),
 n('You leave the stage without **Bodak** waiting for you. For once the singing went right, but you don’t know what it has cost you with her.'),
 ],{...stage,next:7}),
 scene('backstage',['host'],[
 {...t(''),condition:{quest:'unwanted-favorite-04',choice:'return-share',yes:'People stayed for your song after hers. You’ve got their attention now. I want you back.',no:'You turned that room around. I like a singer who makes people change their minds. I want you back.'},emotion:'soft',action:2},
 ask(t('I’d like you back next week. But you should hear the offer before you answer.','kind'),'return-boundary',[
 ['terms','Tell me everything this time.',p('Tell me everything this time. I can take disappointing news. I can’t keep discovering it in front of people.','hurt'),t('Fine. You hear the whole offer before I print anything. But I need an answer tonight.','neutral')],
 ['proud','I did get through it, didn’t I?',p('I did get through it, didn’t I? I thought they were going to hate me before I even opened my mouth.','shy'),t('You did more than get through it. Someone asked when your tickets go on sale. Enjoy that for a second.','happy')],
 ]),
 t('**Normani** is singing next week. She asked if you would do a duet with her. I told her I’d ask you, not answer for you.','worried'),
 {...p('After that video? Why would she want to sing with me?','worried'),camera:{shot:'close',target:'player'}},
 t('I don’t know. She’s waiting in the bar if you want to ask her.','neutral'),
 n('Through the doorway, you see **Normani** waiting beside an empty chair. She calls, “Come on. You wouldn’t turn me down in front of everyone, would you?” The people at her table turn to look before you’ve even agreed to speak to her.'),
 ],{end:true,outcome:'You got through the return show. Now Teyana has another offer: a duet with Normani, who is waiting to speak to you.'}),
 ]};
