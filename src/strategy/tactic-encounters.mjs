// Paired situations, not independently shuffled sentences. Stable across save reloads.
const choose=(e,items)=>{let h=0;for(const c of `${e.id}:${e.day}:${e.action?.target}`)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return items[h%items.length];};
const situations={
 community:[
 ['I heard your date bailed before the premiere. I’ll come with you. We’ll give them something better to look at.','You’d do that? Thank you. I was dreading walking in alone.','I need someone I’m comfortable with, not someone looking for a photo.'],
 ['I heard you still need someone to host your birthday. Let me do it. You should get to enjoy your own party.','Please! I’m tired of spending my birthday looking after everybody else.','Thanks, but I don’t think we have the same idea of a good party.'],
 ['I heard your livestream guest canceled. I can join you, if you still want some company.','Yes! You’ve saved me from talking to myself for an hour.','I’d rather cancel than force a conversation that won’t work.'],
 ['I heard you’re worried nobody will come to your friend’s opening. I can bring a few people.','Really? That would mean a lot. I don’t want my friend standing there alone.','I need people who actually care about it. I’m not convinced you do.']
 ],
 fundraise:[
 ['I heard you paid for half that party last night. Next time, put some of that money behind me. At least you’ll have someone worth taking a picture with.','You’ve got a mouth on you. All right, I’ll contribute. But remember who answered your calls first.','You’re asking me for money while insulting my friends? That’s brave.'],
 ['I’m not going to pretend I came over just to say hello. I need money, and I think I’m worth backing.','I appreciate you being straight with me. I’ll put something towards it.','So does everybody else who comes over here. My answer is no.'],
 ['I want to do something bigger, but I can’t afford it yet. Would you help me get there?','All right. I’ll contribute, but don’t disappear when things start going well.','I like you. That doesn’t mean I’m ready to spend money on you.']
 ],
 meet:[
 ['I want to be the person everyone in this town calls first. Help me get there, and you’ll never have to ask twice for anything.','You’re ambitious. I like that. I have a feeling knowing you could pay off.','You’re promising an awful lot for someone asking me for help.'],
 ['I want you on my side before everybody else decides they want a piece of me. You’d be good for me, and I could be good for you.','You might be useful to know. Keep talking; I’m listening.','You’ve already decided you’re going to be a star? How convenient.'],
 ['I’m trying to get somewhere, and I know you could help. I’d rather ask you myself than spend months pretending I don’t want anything.','Finally, someone honest about wanting something. I’m interested in you.','Being honest doesn’t make me owe you a favor.']
 ],
 recruit:[['Every time I see you with them, you’re doing all the work while somebody else gets the attention. Come with me. I actually want you around.','I wondered how long it would take somebody to notice. All right, I’m joining you.','You don’t know anything about my friendships. Don’t flatter me by insulting them.']],
 press:[['Of course I want to be famous! I want people arguing over tickets to see me. I’m not going to pretend I fell into this by accident.','Finally, someone who admits it! Okay, you’ve got my attention.','You’ve told us how much you want the attention. I’m still waiting to hear why we should give it to you.']],
 petition:[['This petition asks event organizers to stop leaving performers’ names off their posters. Will you sign it? Everybody agrees in private, but I need people willing to say it publicly.','Give it here. And leave my name visible. If somebody has a problem, they can call me.','I said I understood you. I didn’t say you could put me in the middle of it.']],
 boycott:[['They won’t even invite you inside, but you’re still spending money with them? Come on. Stop paying people who treat you like that.','You know what? You’re right. I’m cutting back on what I spend with them.','I like what they sell. I’m not giving it up because you’ve fallen out with them.']],
 noncooperation:[['They call whenever they need a favor, but somehow they’re always busy when you need one. Stop making yourself available to them.','I’ve wanted to say that for months. Next time they ask for a favor, they can find somebody else.','And when I need a door opened, are you going to open it? Because they still can.']],
 strike:[['You keep saying they couldn’t do it without you. Then stop doing it for them. Let them find out.','Fine. We’ll withhold some work. But when they call us difficult, I expect you beside us.','Easy for you to say. They’re paying me next week. Are you?']],
 protest:[['Come stand beside me. You don’t even have to speak. Just don’t leave me looking like everyone’s ashamed to know me.','Move over. And if anyone takes a picture, make sure they get both of us.','I’ll talk to you here, but I’m not walking out there with you. You know what people will say.']],
 rest:[['If anyone asks, we’re in a very important meeting.','Honestly, I needed this. I’d forgotten I could spend an afternoon doing something I actually wanted to do.','I thought I’d enjoy this, but I keep checking my phone. I can’t switch off.']]
};
export function encounter(s,e,card){
 const t=e.action.tactic;
 if(t==='fraternize'){
  if(!e.success){
   const manager=s.characters.find(c=>c.id==='playerCrew0')||s.characters.find(c=>c.id===e.action.coordinator&&c.id!=='ivan')||s.characters.find(c=>c.side==='movement'&&c.id!=='ivan'&&c.status==='available');
   if(!manager)return card;
   const [report,reply]=choose(e,[
    [`I asked about arranging dinner with ${card.speakerName}. They asked for your name, then suddenly the dinner was “full.” They’re still inviting other people.`,`Wow. Okay, I’ll remember that.`],
    [`I tried to arrange a night out with ${card.speakerName}. Their reply was, “Who?” I sent your name again. They left it there.`,`They could have just said no.`],
    [`I followed up about meeting ${card.speakerName}. They told me to stop asking. Apparently you’re “not a priority.”`,`Not a priority? Fine. We’re done asking.`]
   ]);
   return {...card,location:'office',speaker:manager.id,speakerName:manager.name,attribution:manager.name,dialogue:[{speaker:'npc',text:report,action:3}],line:reply,finalSpeaker:'player',action:3};
  }
  const [location,narration,reply,answer]=choose(e,[
   ['rooftop',`Your team got you onto the guest list for ${card.speakerName}’s rooftop party. By the end of the night, you’re still talking while the other guests start leaving.`,`My friends loved you! You have to come with us next time.`,`Anytime. Just make sure you invite me!`],
   ['cafe',`After a few calls, your team arranged dinner with ${card.speakerName}. You ended up staying long after the plates were cleared.`,`I really liked hanging out with you. We should do this again.`,`Me too. I’m glad we finally made it happen.`],
   ['club',`Your team found a way onto the list for ${card.speakerName}’s night out. What started as a quick hello turned into an evening with their friends.`,`Thanks for hanging out with us. You fit right in.`,`I had a great time. Tell your friends I said so.`]
  ]);
  return {...card,location,dialogue:[{speaker:'narrator',text:narration,action:0},{speaker:'npc',text:reply,action:2}],line:answer,finalSpeaker:'player',action:2};
 }
 const rows=situations[t];
 if(t==='train')return {...card,dialogue:[{speaker:'player',text:'I hate watching somebody make something look easy when I can’t do it. Come practice with me before I get jealous enough to dislike them.',action:5}],line:card.line.includes('I’ve learned')?`Wait… I actually got it! ${card.line} Do it again with me. I want to make sure that wasn’t an accident.`:'I know what I’m trying to do. It’s just not happening yet, and it’s driving me mad.'};
 if(!rows)return card;
 const [request,yes,no]=choose(e,rows);
 let reply=e.success?yes:no;
 if(t==='recruit'&&e.success&&!e.detail?.includes('joins personally'))reply=e.detail?.includes('fear prevents')?'I want to, but I’m too afraid of what they’ll do if I join you.':'You’re tempting me, but you still need to convince me before I join.';
 return {...card,dialogue:[...(t==='rest'?[{speaker:'narrator',text:'You spend a quiet afternoon at the hotel, away from rehearsals and people asking you for things.',action:0}]:[]),{speaker:'player',text:request,action:5}],line:reply};
}

export function favorContext(e){return choose(e,[
 'having someone beside me at the premiere',
 'finding someone to host my birthday',
 'finding a guest for my livestream',
 'bringing people to my friend’s opening'
]);}
