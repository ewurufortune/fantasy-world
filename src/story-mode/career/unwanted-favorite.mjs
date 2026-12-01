import {scene,l} from '../quest-authoring.mjs';
const n=text=>l('narrator',text);
// Emotions are authored, not inferred from words; individual beats can override the gesture.
const gestures={kind:2,happy:10,worried:9,shy:18,sad:12,hurt:12,angry:11,resentful:8,soft:4,pleading:21};
const speak=(speaker,text,emotion='neutral',action=gestures[emotion]??1)=>l(speaker,text,emotion,action);
const p=(text,emotion,action)=>speak('player',text,emotion,action);
const m=(text,emotion,action)=>speak('mentor',text,emotion,action);
const b=(text,emotion,action)=>speak('singer',text,emotion,action);
const r=(text,emotion,action)=>speak('rival',text,emotion,action);
const w=(text,emotion,action)=>speak('friend',text,emotion,action);
const react=(line,reactions)=>({...line,reactions});
const ask=(line,id,options)=>({...line,reply:{id,options:options.map(([suffix,label,...lines])=>({id:`${id}-${suffix}`,label,lines}))}});
export const UNWANTED_FAVORITE={
 id:'unwanted-favorite-01',title:'The Unwanted Favorite',arc:'career',chapter:1,
 brief:'Your uncle introduces you to Bodak W.A.P., who offers you your first chance to sing. But her favorite girl has no intention of sharing her.',
 careerTime:'Your first day in Westhaven',venue:'Bodak’s home',requires:[],slots:[],
 cast:{singer:'story-bodak',rival:'social_normani',friend:'social_winnieharlow'},
 repeatable:true,rewardOnce:true,coins:100,xp:40,careerReward:{fame:5,celebrity:0,craft:0},approaches:[],
 blocks:[
  scene('office',['mentor'],[
   n('You have just moved to Westhaven to become a singer. Your uncle, **Martin**, manages artists here, and he has offered to help you get started.'),
   m('Come here, let me look at you! You really packed up and came. Your mum has already called twice.' ,'kind',14),
   p('She thinks I’ll be back by Friday. Please tell me you have better news.','worried',4),
   m('I have someone I want you to meet. Do you remember **Bodak W.A.P.**? You used to sing her songs around the house.'),
   {...p('Of course I remember **Bodak**. You’re taking me to meet her?','happy'),camera:{shot:'close',target:'player'}},
   m('I still manage her. She’ll tell you I work for her, which is true whenever she needs something. She’s been drinking before her shows, and lately she’s been letting people down.','sad'),
   m('But walk into a club with her and watch what happens. People still want her at their table. Learn what she knows, enjoy yourself, and don’t let her talk you into carrying her handbag all night.','happy'),
   ask(m('And being my {relative} gets you through her door. It won’t make everyone inside happy to see you.'),'arrival',[
    ['eager','I can handle them. Just get me through the door.',p('I can handle them. Just get me through the door.'),m('Good. I got you the invitation; you make them glad I brought you. If you need me, I’m one call away.','happy')],
    ['nervous','You’re making me nervous now.',p('You’re making me nervous now.','worried'),m('You’re meeting a singer, not sitting an exam. She already said yes, so stop trying to talk her out of it before we arrive.','happy')],
   ]),
  ],{next:1}),
  scene('livingroom',['mentor','singer'],[
   n('At **Bodak’s** house, an assistant waves you past a rack of borrowed designer clothes. You recognise the silver jacket from her biggest video. **Bodak** is still in yesterday’s outfit and slides her **glass** behind a cushion when she sees **Martin**.'),
   react(m('**Bodak**, please tell me that isn’t another drink.','worried',7),{singer:18}),
   b('Can you at least introduce me before you start? I have a guest.','angry'),
   m('This is **{player}**, my {relative}. The one I told you about.','neutral',6),
   b('Oh! Come and sit down. Your uncle says you can sing. He’s usually very stingy with compliments.','kind'),
   p('I used to sing your songs at school. I never thought I’d actually meet you.','shy'),
   b('Which songs? If you say the one my label made me do with that man, I’m sending you back with your uncle.','happy'),
   react(n('You name **“Come Back for Me,”** and **Bodak** sings the first line just for you. You join in before you can stop yourself. She laughs and reaches for her hidden **glass**, but catches **Martin** watching.'),{singer:10,mentor:12}),
   b('I’m singing at **The Lantern** tonight. Come up with me for a song. You won’t have to face everybody alone.','kind',6),
   p('Tonight? I thought I was just coming to say hello!','worried'),
   b('You did. Now I’m asking you to sing with me. Unless your uncle has been lying about you?'),
   p('He hasn’t. I’d love to.','happy'),
n('**Bodak** tells her assistant to put your name beside hers on the **guest list**. You ask whether she means tonight’s show, and she grins: the little room upstairs afterward is invitation only.'),
   b('You’re coming with me. Don’t stand outside explaining who your uncle is.','happy'),
   p('I was absolutely going to do that.','happy'),
   n('**Martin** leaves to take a call. **Bodak** sends you onto the terrace to meet **Normani**, the singer she has been helping, and her friend **Winnie**.'),
  ],{next:2,roomTier:2}),
  scene('rooftop',['rival','friend'],[
   n('**Normani** leads **Close Friends Only**, a circle that includes **Winnie**, **Lori** and **Jordyn**. She has spent months trying to become **Bodak’s** favorite, and she has just heard about your invitation.'),
   {...r('So you’re **Martin’s** {relative}. That explains how you got in.','neutral',23),camera:{shot:'close',target:'rival'}},
   p('He introduced us. **Bodak** asked me to sing with her tonight.'),
   r('What?! I was supposed to sing with her tonight! We practised all week, but apparently all you needed was an uncle.','resentful',11),
   w('Don’t scare {playerObject} off, **Normani**. {PlayerHave} only just arrived.','neutral',10),
   ask(r('You could tell her you’re not ready. Nobody would blame you.','neutral',4),'terrace',[
    ['stand','Hell no, I’m not turning her down to make you happy!',p('Hell no, I’m not turning her down to make you happy!','angry'),r('Then don’t expect me to hold your hand tonight.','angry')],
    ['friendly','I’m not trying to take anything from you.',p('I’m not trying to take anything from you.','soft'),r('You’ve already taken my place tonight. Being nice about it doesn’t change that.','hurt')],
   ]),
   n('**Normani** goes back inside. **Winnie** stays on the terrace, filming herself on her **phone**, while you step away to call your uncle.'),
  ],{next:3}),
  scene('rooftop',['friend'],[
   n('You leave **Martin** a **voice message**. You keep your voice low because you don’t want **Bodak** to hear, but **Winnie** is closer than you realize.'),
   ask(p('Uncle **Martin**, I’m excited, but I need to ask you something.','worried',37),'concern',[
    ['scared','What if she’s too drunk to sing tonight?',p('What if she’s too drunk to sing tonight? I’ve never done this before. I’m scared I won’t know how to help her.','worried',37),react(n('Behind you, **Winnie** lowers her **phone**. You assume she has finished filming herself.'),{friend:24})],
    ['protect','Is she well enough to do this tonight?',p('Is she well enough to do this tonight? She’s been drinking already. I don’t want people laughing at her if something goes wrong.','worried',37),react(n('You stop the **message** before you say anything else. **Winnie** is looking down at her **phone**.'),{friend:24})],
   ]),
   n('**Winnie** takes her **phone** inside. When she comes back a minute later, she won’t look you in the eye.'),
   w('**Bodak** wants you inside.'),
   p('Already? Did she say why?','neutral',4),
   {...w('She heard what you said about her. I wouldn’t keep her waiting.','neutral',23),camera:{shot:'close',target:'friend'}},
  ],{next:4}),
  scene('livingroom',['singer','rival'],[
   n('When you return, **Normani** is sitting beside **Bodak**, who is holding **Winnie’s phone**. You sit down, but nobody greets you.'),
   b('You’ve been in my house for half an hour and you’re already telling people I’m too drunk to sing?','hurt'),
   p('What? I was talking to my uncle. How did you—','worried',18),
   r('**Winnie** heard you. You’re worried **Bodak** will embarrass you tonight. That’s what you meant, isn’t it?','accusing',6),
   b('You were singing my song on my sofa ten minutes ago. Now I’m some drunk you need rescuing from?','angry'),
   ask(react(b('Tell me. I’d rather hear it from you.','angry',6),{player:9}),'accusation',[
    ['care','I was worried about you. I wasn’t laughing at you.',p('I was worried about you. I wasn’t laughing at you.','pleading'),b('You could have asked me instead of discussing me outside my own house.','hurt'),r('That’s all she wanted. A little respect.')],
    ['whole','Ask her to play the whole thing.',p('Ask her to play the whole thing. I said I was scared something would go wrong, not that I wanted it to.','angry'),r('It’s on **Winnie’s phone**, not mine. I’m not the one who said it.','angry',8),b('I heard enough to know you don’t think I can do this.','hurt')],
   ]),
   b('You’re still coming tonight. But you can sing first, without me.','angry'),
   p('On my own? **Bodak**, I’ve never sung in a place like that.','worried',21),
   b('Then tonight we’ll both find out what you can do.'),
   n('**Normani** smiles as **Bodak** reaches for her **glass**. Your first performance is only hours away, and you’ll have to face the audience without the help she promised.'),
  ],{end:true,outcome:'Bodak still expects you at The Lantern, but now you must sing alone. Normani has turned your first invitation into a test.',roomTier:2}),
 ],
};
