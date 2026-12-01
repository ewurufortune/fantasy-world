// A once-per-career, saved encounter. It does not remove an actual booked performance.
export function introductionCast(game){return {boss:game.characters.find(c=>c.id==='mayor'),manager:game.characters.find(c=>c.id==='playerCrew0')||game.characters.find(c=>c.group==='playerTeam'&&c.id!=='ivan')};}
export function needsIndustryIntroduction(game){const cast=introductionCast(game);return !game.industryIntroduction?.completed&&!!cast.boss&&!!cast.manager;}
export function introductionBeat(game){
 const progress=game.industryIntroduction||{step:'arrival',choices:{}};
 const anger=progress.choices.reaction==='angry',fear=progress.choices.reaction==='shaken';
 const publicResponse=progress.choices.answer==='public';
 const beats={
 arrival:{who:'narrator',location:'backstage',text:'Your manager brings you to a small showcase at the Glasshouse Club, where the host has agreed to hear you sing before the doors open. You are waiting for your turn when someone stops the sound check.',next:'boss'},
 boss:{who:'boss',text:'You must be the one putting a team together. I’m Lucian Grange. The people who run this place answer to me, so I thought we should meet before you get too comfortable.',emotion:'confident',action:5,next:'offer'},
 offer:{who:'boss',text:'You want a place in this industry? Then you work with the people I choose. I decide who gets introduced to the right people, and I can make sure those people never answer your calls.',emotion:'confident',action:4,next:'cut'},
 cut:{who:'narrator',text:'Lucian turns to the host and tells them to cancel your audition. The host takes your name off the list without looking at you, while the other singers watch.',next:'reaction'},
 reaction:{who:'boss',text:'There. Now you understand why I came over. I haven’t even heard you sing, and I’ve already decided whether you get to. Would you like me to put your name back?',emotion:'confident',action:5,options:[{id:'angry',label:'What?! You can’t just take my turn because I won’t work for you!',next:'playerReaction'},{id:'shaken',label:'You’re really doing this in front of everyone? I haven’t done anything to you!',next:'playerReaction'},{id:'careful',label:'You came all the way over here to stop someone you’ve never heard sing?',next:'playerReaction'}],choice:'reaction'},
 playerReaction:{who:'player',text:anger?'What?! You can’t just take my turn because I won’t work for you!':fear?'You’re really doing this in front of everyone? I haven’t done anything to you!':'You came all the way over here to stop someone you’ve never heard sing?',emotion:anger?'angry':fear?'hurt':'disgusted',action:anger?3:4,next:'answer'},
 answer:{who:'boss',text:anger?'I just did. Look at your manager—do you see them telling the host to put you back? Everybody here knows who keeps this place open.':fear?'Then let this be the last embarrassing conversation we have. Say you understand, and I’ll give you your turn back. You can even thank me afterward.':'I came to make sure your friends understand the arrangement. If they help you go around me, they can join you outside. Now tell me we understand each other.',emotion:'angry',action:5,choice:'answer',options:[{id:'public',label:'Let everyone hear exactly why you cancelled my audition.',next:'playerAnswer'},{id:'private',label:'I’m furious, but I’m not giving you a scene to enjoy. I’m leaving.',next:'playerAnswer'}]},
 playerAnswer:{who:'player',text:publicResponse?'Everyone heard that, right? I was supposed to sing here, but he cancelled my turn because I wouldn’t let him choose who I work with!':'I’m furious, but I’m not giving you a scene to enjoy. Keep your audition. I’m leaving.',emotion:'angry',action:3,next:'threat'},
 threat:{who:'boss',text:publicResponse?'Go on, look around. Who is coming outside with you? They’ve all worked too hard to lose their place over someone they barely know.':'You can walk out of this room. You’ll still find my people in the next one. Remember that when you start asking for favors.',emotion:'confident',action:5,next:'outside'},
 outside:{who:'narrator',location:'office',text:publicResponse?'Nobody follows you out except your manager. Back at the office, you are still shaking with anger, and your manager has barely put their phone down before it starts ringing again.':'Your manager follows you out without asking you to reconsider. Back at the office, you can finally let your expression slip, but their phone rings before either of you sits down.',next:'manager'},
 manager:{who:'manager',location:'office',text:publicResponse?'I heard you, and so did everybody else. I’m glad you said it! But he wants you to believe that nobody will stand beside you. We need people who have a reason to stick with us when he starts making calls.':'You didn’t give him what he wanted. I know walking out hurt, but you don’t owe that man your career because he owns a few doors. We’ll find people who are willing to open theirs.',emotion:'angry',action:3,next:'message'},
 message:{who:'manager',location:'office',text:'Wait… the host just sent me a message. Lucian wants the names of everyone on your team. He’s already asking who he can put pressure on to make you come back.',emotion:'worried',action:4,next:'last'},
 last:{who:'player',location:'office',text:'He’s going after my team because I said no?! Then we need to talk to them before he does.',emotion:'angry',action:3,next:'done'},
 };
 return {...beats[progress.step]||beats.arrival,step:progress.step||'arrival'};
}
export function advanceIndustryIntroduction(game,choice){
 const beat=introductionBeat(game);game.industryIntroduction??={step:'arrival',choices:{}};
 let next=beat.next;
 if(beat.options){const option=beat.options.find(o=>o.id===choice);if(!option)throw Error('Choose a response.');game.industryIntroduction.choices[beat.choice]=choice;next=option.next;}
 if(next==='done'){game.industryIntroduction.completed=true;game.industryIntroduction.completedDay=game.day;}
 else game.industryIntroduction.step=next;
}
