import {scene} from '../quest-authoring.mjs';
import {say,n,ask} from './scene-helpers.mjs';
const p=(...a)=>say('player',...a),j=(...a)=>say('friend',...a);
export const DONT_TAG_ME={
 id:'celebrity-01',title:'Don’t tag me',arc:'career',thread:'celebrity',chapter:1,
 brief:'Jordyn invites you out without Normani. You’re glad someone wants to know you—until she asks you to hide it.',
 careerTime:'Your first week in Westhaven',venue:'Juniper Café',requires:['unwanted-favorite-01'],slots:[],cast:{friend:'social_jordynwoods'},
 repeatable:true,rewardOnce:true,coins:100,xp:45,careerReward:{celebrity:10},approaches:[],
 blocks:[
 scene('cafe',['friend'],[
 n('**Jordyn Woods** belongs to **Normani’s** circle, **Close Friends Only**. You know her name, but this is the first time you’ve spoken. Now she has invited you to **Juniper Café**, without the others.'),
 j('You came! I’ve already ordered the thing they claim they never have. Sit down before someone tries to take your chair.','happy'),
n('The table has a little **Reserved** card with **Jordyn’s** name on it. You recognise the corner from photos of other singers. She slides the card away and asks whether you want the seat with the better view.'),
 p('The one people can see from the door. I didn’t dress up to face a wall.','happy'),
 j('There you go. I knew you weren’t as shy as she made you sound.','happy'),
 p('Because you’re friends with **Normani**? I did wonder why you wanted to see me.','worried'),
 j('**Normani** gave us a whole speech about you. I wanted to find out whether you were actually that interesting or she was just annoyed.','happy'),
 ask(j('I haven’t told her I invited you. I wanted to meet you without an audience.','neutral'),'jordyn-arrival',[
 ['guarded','It sounds like I’d be on my own again.',p('It sounds like I’d be on my own again if she walked in right now.','hurt'),j('You haven’t even tried the food yet. Give me until dessert before you decide I’m exactly like her.','happy')],
 ['lonely','I was just glad somebody invited me out.',p('Honestly? I wanted to go somewhere without being introduced as my uncle’s latest project.','shy'),j('Excellent. I have much better questions. Starting with who caught your eye at **The Lantern**.','happy')],
 ]),
 n('Over lunch, **Jordyn** tells you about a disastrous date whose mother came along. You tell her about getting lost on your first morning, and soon you’re laughing hard enough for people to look over.'),
 j('Wait, you stayed on the bus all the way back because you were too embarrassed to ask?','happy'),
 p('I thought it went in a circle! You don’t get to repeat that.','happy'),
 j('I won’t. Come here, let’s get a **photo**.','kind',24),
 {...n('She takes a **selfie** with you and sends you a copy. You open it to post, but she puts a hand over your **phone**.'),social:{id:'jordyn-selfie',platform:'instagram',draft:true,context:'You open your photo with Jordyn to post it. She puts a hand over your phone.',posts:[{author:'player',text:'Lunch with {friend} at Juniper Café.',photo:{location:'cafe',people:['player','friend']},comments:[]}]}},
 j('You can keep it, but don’t tag me. Actually… please don’t post it at all.','worried'),
 p('Why?','hurt'),
 j('I told **Normani** I was having lunch by myself. I didn’t want a whole argument about you.','shy'),
 p('So I can be your friend as long as nobody knows?','angry'),
 j('That isn’t what I meant. I wanted us to have a nice afternoon without her ruining it.','pleading'),
 n('Before you can answer, **Jordyn’s phone** rings. **Normani’s** name fills the screen, and **Jordyn** turns the camera away from your chair.'),
 ],{next:1}),
 scene('cafe',['friend'],[
 n('**Jordyn** answers the video call. You hear **Normani** ask, “Who keeps making you laugh?” **Jordyn** looks straight at you before answering.'),
 j('Nobody. I’m watching something.','worried',24),
 n('She ends the call quickly, but you have already picked up your bag.'),
 {...p('You could have said my name. You actually looked at me and said nobody.','hurt'),camera:{shot:'close',target:'player'}},
 j('I panicked. Please sit down. I don’t want you to leave like this.','pleading'),
 ],{choices:[
 {id:'jordyn-boundary',label:'Leave. You won’t be somebody’s secret friend.',kind:'response',next:2},
 {id:'jordyn-chance',label:'Stay, but ask her to tell Normani the truth.',kind:'response',next:3},
 ]}),
 scene('street',['friend'],[
 n('You leave **Juniper Café**, but **Jordyn** follows before you reach the corner.'),
 p('You don’t have to post me or prove anything online. But I’m not sitting there while you pretend I don’t exist.','angry',6),
 j('I thought I could have one lunch without her demanding to know why she wasn’t invited. That clearly worked beautifully.','angry'),
 p('I heard you. That’s why I left.','hurt'),
 j('I’m going to tell her who I was with. You don’t have to stay and watch me do it.','soft'),
 n('She calls **Normani** back while you stand a few steps away. This time she says your name.'),
 ],{seated:false,setup:'quest-standing',next:4}),
 scene('cafe',['friend'],[
 p('Call her back. Tell her you had lunch with me because you wanted to. Don’t say I made you.','angry',6),
 j('She’ll ask why I lied.','worried'),
 p('You did lie. I’m not going to help you invent another one.','hurt'),
 n('**Jordyn** holds her **phone** without dialling. You start to stand, and she finally makes the call.'),
 j('I’m having lunch with **{player}**. I invited them. You don’t have to like it, but I’m not leaving my own table.','worried',24),
 n('You can hear **Normani** talking, but not the words. **Jordyn’s** face changes before she ends the call.'),
 ],{next:4}),
 scene('street',['friend'],[
 n('Outside the café, **Jordyn** shows you her **phone**. She has been removed from the circle’s group chat.'),
 j('She said I should enjoy my new best friend. She was laughing when she said it.','hurt'),
 ask(j('She’s removed me. Over lunch! Is she going to collect my keys next?','angry'),'jordyn-aftermath',[
 ['care','You don’t have to pretend you don’t miss them.',p('You don’t have to pretend you don’t miss them. But you’re allowed to have lunch with someone she dislikes.','soft'),j('I want them to call so I can ignore it for a while. Then I’ll probably answer.','resentful')],
 ['honest','Please don’t make this my fault.',p('Please don’t make this my fault. I asked you not to hide me, not to stop being their friend.','worried'),j('It isn’t your fault. I’m furious with her. Don’t steal her moment.','angry')],
 ]),
 j('I’m keeping our photo, by the way. I look fantastic in it, and you’re not bad either.','happy'),
 p('Next time, invite me somewhere you’re allowed to admit I’m there.','neutral'),
 n('**Jordyn’s phone** lights up again. It is a private message from **Lori**, another member of the circle: “Come over tonight. Just you. We can fix this.”'),
 j('I haven’t been inside her house in weeks. Now she wants me there tonight.','worried'),
 {...p('Wait. What does she want you to do before they’ll let you back in? **Jordyn**… why did you hide your phone?','worried'),camera:{shot:'close',target:'player'}},
 ],{seated:false,setup:'quest-standing',end:true,outcome:'Jordyn admitted she was with you, and Normani shut her out. Now Lori wants to meet her alone.'}),
 ]};
