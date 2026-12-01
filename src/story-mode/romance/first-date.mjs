import {scene} from '../quest-authoring.mjs';
import {say,n,ask} from '../career/scene-helpers.mjs';
const p=(...a)=>say('player',...a),d=(...a)=>say('interest',...a);
function flirt(line,id,options){const result=ask(line,id,options);result.reply.options[0].romance={target:'interest',amount:5};return result;}
export const FIRST_DATE={
 id:'romance-01',title:'Just us, apparently',arc:'romance',thread:'romance',romance:true,
 brief:'Your first coffee together is going better than you expected—until someone outside takes your picture, and your date gets a message telling them to leave you.',
 venue:'Juniper Café',requires:[],slots:[],cast:{},repeatable:true,rewardOnce:true,coins:0,xp:0,approaches:[],
 blocks:[
 scene('cafe',['interest'],[
 n('You arranged to meet **{interest}** at **Juniper Café** after exchanging messages. It’s your first date together. When they walk in and smile directly at you, you’re suddenly very pleased with the outfit you chose.'),
 d('{interestGreeting}','happy'),
 flirt(d('You look even better than your picture. Am I allowed to say that this early?','happy'),'date-arrival',[
 ['honest','I was fine until I saw you.',p('I was fine until I saw you. Now I’m trying to remember why I thought one coffee would be enough time.','shy'),d('{interestFlirt}','happy')],
 ['gentle','We can start with coffee and see how it goes.',p('We can start with coffee and see how it goes. I want to find out whether you’re as good company as you were in your messages.','kind'),d('Fair. I did have more time to think before sending those.','happy')],
 ]),
 p('What do you do when you’re not distracting people from ordering their coffee?','happy'),
 d('{interestWork}','kind'),
 p('I’m trying to become a singer. My uncle **Martin** manages me, which means I get career advice even when I’m eating breakfast.','shy'),
 d('So when you’re famous, do I get to say I knew you before all this?','happy'),
 p('If tonight goes well, you can sit beside me and tell everyone. Just don’t tell **Martin** I’m planning my famous life before I’ve ordered.','happy'),
 {...d('You haven’t told him about me?','happy'),camera:{shot:'close',target:'interest'}},
 p('Not yet. I’d like to have the date before he gives me advice about it.','happy'),
n('The conversation gets easier. You share a slice of cake, argue over the best song on the café playlist, and discover you both know the words to the one that comes next.'),
 d('{interestPlan}','happy'),
 p('You’ve already thought about a second date? I haven’t even decided which side of the cake is mine.','happy'),
 n('**{interest}** laughs and reaches across the table to steal a napkin. You almost cover their hand with yours, but a flash through the window makes you look up. Someone outside has just photographed you together.'),
 p('Was that a photo of us?','worried'),
 n('Before **{interest}** can answer, their **phone** lights up with the same picture. Underneath it is a message: “Come outside. Now. Or I post the video.”'),
 {...d('No… I blocked that number. How did they know I was here?','worried'),camera:{shot:'close',target:'interest'}},
 ],{next:1}),
 scene('cafe',['interest'],[
 p('Who is it? And what video?','worried'),
 d('My ex. We broke up last month. There’s a video of me crying after I lost a job, saying my work was embarrassing and I’d never make it. I thought they were trying to comfort me. I didn’t know they were recording.','hurt'),
 p('And now they’re threatening to show people because you came out with me?','angry'),
 d('They wanted me to come over tonight. I said no. I thought if I kept saying no, eventually they’d listen.','hurt'),
 n('You look back at the window, but the person with the phone has moved out of sight. **{interest}** starts putting their things into their bag.'),
 d('{interestThreat}','angry'),
 p('You don’t have to meet them because they sent you a threat. Do you even want to see them?','soft'),
 d('No. I want the video gone. I was upset when I said those things, and they know exactly how to use them against me.','angry'),
 flirt(d('I’m not going outside. But I hate that you’re having to watch this on our first date.','worried'),'date-stay',[
 ['care','I came to see you. I’m still glad I did.',p('I came to see you. I’m still glad I did. Someone being cruel to you doesn’t make me like you less.','soft'),d('{interestCare}','soft')],
 ['steady','We can decide what to do together.',p('We can decide what to do together. We don’t have to rush outside just because they’re waiting.','kind'),d('Okay. Give me a minute. I can think better if I stop looking at my phone.','worried')],
 ]),
 d('I don’t want to sit where they can watch us. But I don’t want to leave alone either.','worried'),
 ],{choices:[
 {id:'date-stay-inside',label:'Ask the staff for a table away from the window.',kind:'response',next:2},
 {id:'date-leave-together',label:'Ask the staff to help you leave together.',kind:'response',next:3},
 ]}),
 scene('cafe',['interest'],[
 n('You tell a member of staff that someone outside is threatening your date. They move you away from the window and agree not to let that person approach your table.'),
 p('I’m staying for the cake we ordered. Want to help me finish it?','kind'),
 d('I’m staying. I’ve cancelled enough things because of them. I wanted to spend tonight with you.','angry'),
 p('Then we’re still on a date. Although I think our coffee has gone cold.','soft'),
 d('I’ll buy the next one. I want another reason to stay.','soft'),
 ],{next:4}),
 scene('street',['interest'],[
 n('A member of staff helps you leave through the side door onto a busy street. You wait together near the café while **{interest}** calls a friend to pick them up.'),
 d('My friend’s coming. I’m going to stay with them tonight. I don’t want my ex waiting outside my home.','worried'),
 p('I’ll wait with you until they get here.','kind'),
 d('I’m still going to ask you out again. Preferably somewhere my ex doesn’t know the address.','neutral'),
 p('I can remember more than one thing about you.','soft'),
 ],{seated:false,setup:'quest-standing',next:5}),
 ...['cafe','street'].map(location=>scene(location,['interest'],[
 flirt(d('I know where I’d take you next time. But first, would you want there to be a next time?','happy'),'date-again-'+location,[
 ['yes','Yes. And I’d like it to be another date.',p('Yes. And I’d like it to be another date. I was having a good time before that message, and I’m not going to pretend I wasn’t.','soft'),d('So was I. I’m glad I didn’t get up and leave you sitting there.','soft')],
 ['friends','I’d like to see you again, but as friends.',p('I’d like to see you again, but as friends. I don’t want to promise something just because tonight was hard.','soft'),d('Thank you for telling me. I’d rather know than spend the whole night guessing.','soft')],
 ]),
 n('Their **phone** buzzes again. This time it’s a message from a friend: “Please tell me you’ve seen what’s been posted about you.” There is a link underneath.'),
 d('They posted it. They actually posted it.','hurt'),
 p('We don’t have to watch it.','soft'),
 d('Wait… that’s not what I said.','worried'),
 {...n('The post pairs your photo with **{interest}** saying “embarrassing” and “never going to make it.” Everything about their lost job has been cut out, and the caption says **“Your date doesn’t believe in you either.”**'),social:{id:'date-edited-post',platform:'instagram',context:'The private recording has been edited to sound like an insult aimed at you.',posts:[{name:'afterdark.receipts',text:'Your date doesn’t believe in you either. @ {player}',photo:{location:'cafe',people:['player','interest'],label:'“embarrassing” · “never going to make it”'},likes:18,reposts:4,comments:[{name:'juniperregular',text:'They’re literally at the café together right now.'},{name:'notyouraudience',text:'This sounds cut up. Where’s the rest?'}]}]}},
 p('But you were talking about yourself. They’ve made it look like you were talking about me.','angry'),
 d('They’re not getting away with this. I’m finding the full video.','angry'),
 n('You reach for your phone to help, but **Martin** calls before you can open it. He has seen it too.'),
 ],{...(location==='street'?{seated:false,setup:'quest-standing'}:{}),end:true,outcome:'Someone twisted a private video to humiliate your date and make you turn against them. Now Martin has seen it.'})),
 ]};
