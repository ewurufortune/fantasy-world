const line=(speaker,text,action=1,emotion)=>({speaker,text,action,emotion,target:speaker==='boyfriend'?'producer':speaker==='producer'?'boyfriend':undefined});
const m=(text,action,emotion)=>line('mentor',text,action,emotion),p=(text,action,emotion)=>line('player',text,action,emotion),c=(text,action,emotion)=>line('boyfriend',text,action,emotion),i=(text,action,target='boyfriend',emotion)=>({...line('producer',text,action,emotion),target});
const choice=(id,label,next)=>({id,label,next});
const office=(id,lines,extra={})=>({id,type:'scene',location:'office',seated:true,cast:['mentor'],lines,...extra});
const roof=(id,lines,extra={})=>({id,type:'scene',location:'rooftop',setup:'rooftop-meeting',seated:true,cast:['boyfriend','producer'],lines,...extra});
const nodes=[
 office('briefing',[
 m('You remember Bodak W.A.P., the rapper? She has been one of my biggest stars for years, but after her last baby she needed some time away.'),
 p('Of course! I used to practise her verses before school. I could never get through the fast one without running out of breath.',10),
 m('She would love hearing that. She finally called me about recording again, and I thought… thank God, she sounds like herself.',1,'soft'),
 m('But her boyfriend, Chinedu Okeke, has been pitching a reality show where he gets her pregnant and they film their life together.'),
 p('He wants to get her—wait. Another baby? Does she actually want that?',11),
 m('She told me she wants to finish her album. He plays football for CD Valdemar, a smaller club in Spain’s top division, but now he wants a television career as well.'),
 p('And he needs her name to get it. Does she know he is selling this show?'),
 m('No. Inez Sol, the producer, sent me his proposal. He claims Bodak agreed privately and I am just arranging her schedule. I told Inez that was a lie.',11),
 p('Then why is there still a meeting?'),
 m('Because he told her I am trying to control Bodak. Inez thinks she has walked into a fight over who gets paid, so she wants to hear him out tonight.'),
 m('I spent months getting the label to fund this album. If Bodak drops it to film a show, they could pull the money. I cannot let him sell her another year away from music.',11,'angry'),
 p('Why send me? Surely Inez knows you better.'),
 m('She does, but Chinedu knows I dislike him. He has never met you. I asked Inez to invite a newer artist for an audience’s view of the show. She agreed not to mention me.'),
 m('That is what your team can do for you tonight: get you a seat at a meeting you would never normally enter. Once you are there, I need you to make this deal fall apart.'),
 p('All right… I want to help her. What have you given me to work with?',4,'kind'),
 m('Inez has not promised him money yet. His proposal also offers access to his football club, but his agent told me the club refused filming. Inez has not heard that part.'),
 m('Keep me out of it. If Bodak hears I sent someone after her boyfriend, she could fire me before I can explain.'),
 p('So I am an artist giving an honest opinion. I can manage that.'),
 m('One more thing. Inez just sent a message. He has changed tonight’s meeting… he is asking her to pay him before Bodak even comes in.')
 ],{next:'arrival'}),
 roof('arrival',[
 i('You must be {player}. I am Inez, and this is Chinedu. I wanted an artist’s opinion before I put money into his show.'),
 c('Good timing. I was saying Bodak does not need another room full of people telling her to work.'),
 p('Is that what you think her album is? People making her work?'),
 c('I think she deserves to enjoy her family. People will watch us being happy together.'),
 i('People watched Saffron Saint’s wedding special too. Then the groom’s other fiancée sold her interview to a rival channel. I am being rather more careful this time.'),
 c('Sorry, let me put my phone away. Bodak keeps messaging.',24),
 c('There is no other woman. I am asking for an advance so we can start planning.'),
 i('And you want that payment sent to you, although Bodak has not spoken to me.'),
 {...c('She trusts me to handle it. And you could appear in the show, {player}. A studio visit, perhaps. That would be good exposure for someone starting out.',10),target:'player'}
 ],{choices:[choice('angry','“Wait… are you offering me a part so I will back you?”','angry'),choice('playalong','“A part in her show? Does she know you are casting it?”','playalong')]}),
 roof('angry',[
 p('Wait… are you offering me a part so I will back you?',11),
 c('I offered you an opportunity. You do not have to make it ugly.'),
 p('You brought up my career the moment Inez questioned where the money was going. I heard you.'),
 i('So did I. Let us get back to what I am actually buying.')
 ],{next:'terms'}),
 roof('playalong',[
 p('A part in her show? Does she know you are casting it?',4),
 c('She will be glad I brought people in. I am trying to make this bigger than the two of us.'),
 p('Oh… so she has not asked for that either.'),
 i('You can discuss guest appearances after we establish whether there is a show.')
 ],{next:'terms'}),
 roof('terms',[
 c('Inez, if you wait for everyone to be comfortable, someone else will buy it. Bodak talks about having a family with me all the time.'),
 i('Talking about a family is not agreeing to a television series. But I do want a show with her, and I am willing to pay for one.'),
 c('Then let me handle her. Once the money is there, she will see that I am serious.'),
 p('You want the payment first… and then you will ask her?',11),
 c('I want to bring her something real. You are making that sound sinister.'),
 i('You have heard the proposal, {player}. Tell me what you think I should do.',1,'player')
 ],{choices:[choice('replace','“Buy her comeback story—with her in charge.”','replace'),choice('turn','“Ask about the football access he is selling you.”','turn')]}),
 roof('replace',[
 p('Buy her comeback story—with her in charge. I would watch her making a record again. I do not need her to have another baby to care about her.'),
 c('You are pitching a documentary about going to work. Where is the story?'),
 p('She is trying to come back after being away. What if the songs are not ready? What if she walks into rehearsal and cannot do what she used to? That matters to her fans.'),
 i('It could work. But if I am paying, I need more than footage of her singing beautifully and going home.'),
 c('Exactly. She hates people seeing her struggle. My show gives her something happy.'),
 i('And you are happy to promise that for her. {player}, I can pay you 150 for developing this pitch. But are you actually suggesting she would let us film the difficult parts?',1,'player')
 ],{choices:[choice('boundary','“I cannot promise that for her. Let her hear the offer.”','boundary'),{...choice('oversell','“I want the pitch credit. I think she would agree.”','oversell'),bonus:{coins:150}}]}),
 roof('boundary',[
 p('I cannot promise that for her. Let her hear the offer. If she says no, you have your answer.'),
 i('That is less convenient than the answer I wanted… but at least you know where your authority ends.'),
 c('So you are dropping a whole series for a maybe?'),
 i('Your series is also a maybe. You just asked me to pay you as though it wasn’t. I will approach Bodak about the album, and I am passing on your pitch.'),
 c('She will ask where this idea came from.'),
 p('You can tell her someone wanted to hear her music again.'),
 c('Oh, I will tell her about you. Do not worry about that.')
 ],{next:'after-replace',outcome:'Inez dropped Chinedu’s pitch and will offer Bodak a comeback documentary. You promised no access on her behalf.'}),
 roof('oversell',[
 p('I want the pitch credit and the development fee. She wants this comeback badly, so… yes, I think she would agree.'),
 i('The fee is yours for bringing me the idea, not for speaking for Bodak. I will tell her you thought she would let us film the difficult parts.'),
 p('Wait—I said I think. I cannot agree for her.'),
 c('There it is. You are selling her too. You just want the cameras in a different room.',10),
 i('Which is why I will get an answer from her myself. Chinedu, I am passing on your proposal. There is no advance.'),
 c('Enjoy explaining this when she calls. Both of you.')
 ],{next:'after-oversell',bonus:{coins:150,reason:'Comeback pitch development fee'},outcome:'Chinedu lost the deal, but you overstated Bodak’s willingness to be filmed. Inez will bring your suggestion to her.'}),
 roof('turn',[
 p('Ask about the football access he is selling you. Has CD Valdemar agreed to let the cameras in?'),
 c('That is between me and the club.'),
 i('You put training and match-day access in the proposal. I included that when I worked out what the show was worth.'),
 c('They have not agreed yet. Clubs always complain until they see the money.'),
 p('Then you cannot sell that access tonight. Would you at least agree to cameras following your own setbacks, including being left out of the team?'),
 c('Absolutely not. People will use that to laugh at me.',11),
 i('Chinedu… you offered football access you do not have, and now you refuse the part you can control. Why should I trust the promises about Bodak?'),
 c('Take the football out. Make it about us. I will accept a smaller advance.'),
 p('She has not spoken to Inez either. You are asking her to pay for two people’s agreement when you have neither.'),
 i('There will be no advance. I am withdrawing from this proposal.'),
 c('You asked about the club before anyone mentioned it tonight. Someone has been talking to you.'),
 p('You are a footballer selling a reality show. It is hardly a strange question.'),
 c('No… but you were very sure where to push. I will remember that.')
 ],{next:'after-turn',outcome:'The missing club permission and Chinedu’s refusal to be filmed broke Inez’s confidence in his pitch. He suspects the player came prepared.'}),
 office('after-replace',[
 p('Inez wants to offer Bodak a comeback documentary instead. He tried to save his pitch, but she would not pay him.'),
 m('You got her interested in the album? That is better than I dared hope.',10),
 p('Maybe. She wants to film the difficult parts too. I told her she has to ask Bodak herself.'),
 m('Good. Bodak might hate the idea, and she has every right to. I will help her think it through if Inez calls.',1,'soft'),
 p('Chinedu said he would tell her about me. He did not sound grateful.'),
 m('No… I imagine he didn’t. Thank you for doing this anyway. Tonight, at least, he has no deal to sell her.')
 ],{next:'call'}),
 office('after-oversell',[
 p('His deal is dead. But I may have said too much while I was selling Inez on a comeback documentary.',18,'shy'),
 m('What did you promise her?'),
 p('I accepted a fee for the pitch, then said I thought Bodak would let them film her struggling. I took it back, but Inez will mention it to her.'),
 m('You—oh, {player}. Bodak has barely let me see her nervous about recording. You cannot offer that up to a camera crew.',11),
 p('I know. I got carried away trying to beat him, and then he called me out for doing the same thing.',18,'shy'),
 m('You stopped his deal, and I am grateful. But if Bodak asks, you will have to own what you said. I am not going to blame that part on him.')
 ],{next:'call'}),
 office('after-turn',[
 p('Inez cancelled the deal when he admitted he had no club permission. Then he refused to let them film his own setbacks.'),
 m('He promised all that in writing. Inez hates being made to look careless—he picked the wrong person to bluff.',10),
 p('He offered to take less money, and she still said no. But he noticed I knew what to ask about.'),
 m('Did you mention his agent?'),
 p('No. I said it was an obvious question for a footballer selling a show. I do not think he believed me.'),
 m('Then we need to be careful. You stopped him getting paid tonight, but he is not going to forget who was sitting across from him.')
 ],{next:'call'}),
 office('call',[
 m('Hold on… Bodak is calling.',24,'worried'),
 p('Already? Did he tell her?'),
 m('I have not answered. She sent a message first: “Chinedu says someone tried to embarrass him tonight. He showed me their photo.”'),
 p('He took a photo of us at the table? I thought he was checking his phone.'),
 m('There is another message… “Is that your new artist? I want to meet them.”',9)
 ],{end:true})
];
// Two tactical routes; keep the in-conversation response choices within them.
const approaches=[{name:'Redirect the pitch',tactics:['Meet With','Craft Message']},{name:'Challenge his promises',tactics:['Infiltrate','Meet With']}];
for(const c of nodes.find(b=>b.id==='terms').choices){const a=approaches[c.id==='replace'?0:1];c.approach=a.name;c.tactics=a.tactics;}
const index=Object.fromEntries(nodes.map((b,n)=>[b.id,n]));
export const BODAK_QUEST={id:'bodak-deal',revision:6,approaches,title:'Not your baby deal',brief:'Rapper Bodak W.A.P. is preparing her comeback, but her boyfriend is secretly selling a show about her next pregnancy. Martin needs you inside his pitch meeting.',slots:[{id:'team',label:'Your team · Martin’s introduction',groupId:'playerTeam',specialty:null}],cast:{boyfriend:'story-chinedu',producer:'story-inez'},requires:[],repeatable:true,rewardOnce:true,coins:250,xp:70,blocks:nodes.map(b=>({...b,next:b.next===undefined?undefined:index[b.next],choices:b.choices?.map(c=>({...c,next:index[c.next]}))}))};
