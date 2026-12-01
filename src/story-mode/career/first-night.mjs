import {scene,l} from '../quest-authoring.mjs';
const gestures={kind:2,happy:10,worried:9,shy:18,sad:12,hurt:12,angry:11,resentful:8,soft:4,pleading:21};
const speak=(speaker,text,emotion='neutral',action=gestures[emotion]??1)=>l(speaker,text,emotion,action);
const p=(text,emotion,action)=>speak('player',text,emotion,action);
const m=(text,emotion,action)=>speak('mentor',text,emotion,action);
const b=(text,emotion,action)=>speak('singer',text,emotion,action);
const r=(text,emotion,action)=>speak('rival',text,emotion,action);
const n=text=>l('narrator',text);
const music=(line,performers)=>({...line,performers});
const ask=(line,id,options)=>({...line,reply:{id,options:options.map(([suffix,label,...lines])=>({id:`${id}-${suffix}`,label,lines}))}});
const stage={scenery:'open-mic',setup:'quest-standing',seated:false};
export const FIRST_NIGHT={
 id:'unwanted-favorite-02',revision:8,title:'Your first night',arc:'career',chapter:2,
 brief:'You finally have an audience at The Lantern. Then Bodak hears someone say you should replace her.',
 careerTime:'That evening',venue:'The Lantern',requires:[],slots:[],
 cast:{singer:'story-bodak',rival:'social_normani'},
 repeatable:true,rewardOnce:true,coins:150,xp:50,careerReward:{fame:15,celebrity:5,craft:10},approaches:[],
 blocks:[
  scene('street',['mentor'],[
   n('That evening, **Martin** meets you outside **The Lantern**. **Bodak** was going to sing with you, but after **Normani** twisted your worried remarks, she decided you should face the audience alone.'),
   m('She told me what happened. I’ve heard your message, and I know you weren’t making fun of her.','worried'),
   p('Then why am I the one being punished?','hurt'),
   m('Because you bruised her pride. She’s expecting you to hide behind me now. Don’t give her the satisfaction; your name is still on that door.','neutral',6),
n('The doorman starts to send you toward the queue, then spots **Martin** and opens the rope. Your uncle greets him by name and introduces you as tonight’s singer. Two people in line turn to look.'),
   p('You could have warned me that was going to happen. I’d have walked slower.','happy'),
   m('Save it for when they’re asking for your picture. Come on.','happy'),
   ask(m('You don’t have to sing tonight just to prove something to her. We can go home.' ,'kind'),'before-show',[
    ['leave','I want to leave, but I’ll hate myself if I do.',p('I want to leave, but I’ll hate myself if I do. I’ve wanted a chance like this for so long.','worried'),m('Then do it because you want to sing. I’ll be right here when you come off.','kind')],
    ['fight','I want her to hear why you believe in me.',p('I want her to hear why you believe in me. I’m tired of being somebody’s favor.','angry',6),m('You have nothing to prove to me. But I’d love to see her face when she hears you.','kind')],
   ]),
   n('Inside, **Normani** and her friends have claimed a table near the front. She sees you approaching the **stage** and leans over to whisper to **Winnie**.'),
  ],{next:1}),
  scene('club',[],[
   p('Hi, I’m **{player}**. This is my first time singing here, so if I look scared, that’s why.','shy'),
   music(n('A few people laugh kindly. You start your **song**, and by the second verse the conversations near the bar have stopped.'),{player:1}),
   music(n('You spot **Martin** grinning at the back. Even **Bodak** is smiling now, and for a moment you forget about **Normani’s** table.'),{player:1}),
   p('Thank you! I really didn’t know whether anyone would listen.','happy',14),
n('Someone near the front calls your name. You turn toward them, delighted, and another table starts clapping. For a few seconds you forget to look for **Bodak**.'),
   n('Someone near the bar shouts, “Keep this one! **Bodak** can go home!” A few people laugh, and you watch her smile disappear.'),
   p('Hey, don’t do that. **Bodak** invited me here.','angry',8),
   n('**Bodak** pushes her chair back and comes straight toward you, glaring. She catches the edge of a table as she passes, but shakes off the person who tries to steady her. **Normani** lifts her **phone**.'),
   {...p('Uh-oh… **Bodak**, wait. I didn’t say that!','worried',9),camera:{shot:'close',target:'player'}},
  ],{...stage,next:2}),
  scene('club',['singer'],[
   n('**Bodak** takes the other **microphone**. Up close, you can smell the drink on her breath. **Normani** raises her **phone** at the front table.'),
   b('Since everybody’s enjoying themselves, let’s give them a song they actually know.','angry',6),
   p('Are we doing this together?','worried'),
   b('You said you knew my songs. Sing with me.'),
   music(n('She starts **“Come Back for Me,”** the song you used to sing at school. The audience cheers when they recognize it, and you hope this might save the night.'),{singer:1}),
   n('But when the next verse arrives, **Bodak** stops. She looks at you, then out at the crowd, while the music keeps going.'),
   b('I know this. Give me a second.','worried',18),
   p('**Bodak**…','worried',22),
   b('What comes next?','pleading',22),
  ],{...stage,choices:[
   {id:'lantern-help',label:'Stay beside her and help her finish.',next:3,kind:'response'},
   {id:'lantern-spotlight',label:'Take over and make the moment yours.',next:4,kind:'response',careerDelta:{fame:10,celebrity:5}},
  ]}),
  scene('club',['singer'],[
   p('“You left your coat beside the door.” I’ll start it with you.','soft',22),
   music(n('You sing the next words quietly beside **Bodak**. She comes in late, so you keep singing until she catches up.'),{player:1,singer:1}),
   music(n('When she finds the chorus, you ease back and let her voice carry it. She grips your arm for the last line, and the audience applauds.'),{singer:1}),
   b('Thank you. Stay with me until we get off, okay?','soft',21),
   p('I’m here.','kind'),
   n('You leave the **stage** together. At the front table, **Normani** replays the moment **Bodak** forgot her words, then starts typing. You hear **Winnie** laugh and say, “You’re not actually posting that, are you?”'),
  ],{...stage,next:5}),
  scene('club',['singer'],[
   p('I’ve got it.','neutral',6),
   music(n('You step forward and sing the missing verse. The audience cheers, and instead of stepping back, you carry on into the chorus.'),{player:1}),
   b('I remember it now.','worried'),
   music(n('You hear her, but the audience is singing with you. You turn toward them and finish the **song** while **Bodak** stands beside you, holding her silent **microphone**.'),{player:1}),
   p('Thank you, **The Lantern**!','happy',14),
   {...b('Are you finished?','hurt',8),camera:{shot:'close',target:'singer'}},
   n('She leaves before you can answer. **Normani** keeps her **phone** pointed at you as you follow her off the **stage**.'),
  ],{...stage,next:5}),
  scene('street',['singer'],[
   n('Outside, **Bodak** sits beside you while **Martin** goes to get the car. Without the audience watching, she finally looks at you.'),
   b('Well, you certainly didn’t need me to hold your hand. Half the room was leaning over the tables to look at you.','resentful'),
   p('You sent me out there to scare me. I liked hearing them clap anyway.','neutral',6),
   {...b(''),condition:{quest:'unwanted-favorite-02',choice:'lantern-help',yes:'You caught the verse when I lost it. I noticed. You’ve earned that seat beside me upstairs.',no:'But when I said I remembered the words, you heard me. You kept going anyway.'},emotion:'hurt',action:12},
   ask(p('I didn’t come here wanting a fight with you.','soft'),'after-show',[
    ['honest','I need to know I can trust you next time.',p('I need to know I can trust you next time. You can’t invite me in and then punish me for being there.','hurt',6),b('Then we rehearse together next time. Come to my room tomorrow. You can even be bossy for the first ten minutes.','neutral',6)],
    ['close','I still want to sing with you again.',p('I still want to sing with you again. I just don’t want another night like this.','soft'),b('Of course you do. You looked far too pleased with yourself when they joined in. We’ll choose the next song together.','happy')],
   ]),
   {...p(''),condition:{quest:'unwanted-favorite-02',choice:'lantern-help',yes:'I’m glad you let me stay beside you at the end.',no:'I did hear you. They were cheering for me, and I wanted to keep them. I’m not going to pretend I didn’t.'},emotion:'soft',action:18},
   {...b(''),condition:{quest:'unwanted-favorite-02',choice:'lantern-help',yes:'Next time, look at me when I come back in. I’m not having us fight over the chorus.',no:'Yes, I remember discovering applause. Just remember whose song they were singing.'},emotion:'neutral',action:2},
   n('A guest catches up with you outside to ask your name and whether you’ll sing here again. **Bodak** answers “with me” before you can speak. You’re still enjoying being asked when her **phone** starts buzzing.'),
   b('**Normani** has posted something.','worried',24),
   {...n(''),condition:{quest:'unwanted-favorite-02',choice:'lantern-help',yes:'The **video** shows **Bodak** forgetting her words and you singing instead. It cuts out her coming onto the **stage** herself, asking for help and recovering to finish the song.',no:'The **video** starts with **Bodak** forgetting her words, then cuts to you enjoying the attention. It leaves out her coming onto the **stage** herself and asking you for help.'}},
   b('“Imagine inviting someone onstage and they do this to you.”','hurt',26),
   n('Under it, **Normani** has added, “Brought her up there just to humiliate her. Hope the applause was worth it.”'),
   p('I didn’t bring you up there. You came up yourself! She’s telling them I planned this.','angry',6),
   {...n('A comment under the **video** says, “Who is this? Never invite them back.” Before you can answer, three more people repeat it.'),social:{id:'lantern-backlash',platform:'twitter',context:'People who watched The Lantern show are sharing Normani’s version of what happened.',posts:[{author:'rival',text:'Brought her up there just to humiliate her. Hope the applause was worth it.',likes:34,reposts:9,comments:[{name:'frontrowliv',text:'Who is this? Never invite them back.'},{name:'lanternregular',text:'I was there. That clip starts halfway through.'}]},{name:'Westhaven After Dark',handle:'@westhavenafterdark',text:'{player} was the new singer at The Lantern tonight. Was anyone there for the whole thing?',likes:12,reposts:3,comments:[{name:'marieafterhours',text:'Why is nobody asking Bodak what happened?'}]}]}},
   b('I’m sitting right here, and they’re telling me what happened.','angry',17),
   p('Then tell them. Please, **Bodak**.','pleading'),
   n('**Bodak** opens the reply box but doesn’t type. **Normani’s video** is spreading, and the person who could defend you is still staring at her **phone**.'),
  ],{end:true,outcome:'You finished your first performance, but Normani’s video makes it look like you deliberately humiliated Bodak. Will she defend you?'}),
 ],
};
