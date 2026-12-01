// Classic mode: the people from your backstory, in Miami. Your backstory (Career Paths' ORIGINS) decides who is still
// in your phone from before you blew up, and they text you through the career. classic-messages.js sends them (see
// homeWeek there). `c` is the same as the handouts' (handouts.js), plus:
//   c.cast(role)  the display name of someone else from your backstory ("Mom", "Coach Reyes")
//   c.parent      the head of the family on a Famous parent save: {name, role, known, word:'Mom'|'Dad'}
//
// HOME_CAST: who each backstory gives you. name(n)/tag(n) build the contact from n = {first,last,nick,handle,body,parent}.
// body is 0 (a man) or 1 (a woman); leave it out and it's a coin flip. nick: 'block' or 'online' draws a nickname.
// HOME_SCENES: texts. on: 'start' (the first week of the career, one per backstory), 'quiet' (any week), or a big moment
// from classic-messages ('award','payday','car','home','jet','yacht','levelup').
// Streamer Life's first pass has plain texts only; asks (favours and money requests) can come back later.

const s1=(...t)=>()=>t;
const sib=n=>n.body===0?'brother':'sister';
const word=c=>c.parent?.word||'Mom';

export const HOME_CAST={
 'small-town':[
  {role:'mama',body:1,name:()=>'Mom',tag:n=>`Your mom, ${n.first} ${n.last}. Still back home, watches every stream on the TV`},
  {role:'bestie',name:n=>`${n.first} ${n.last}`,tag:()=>'Best friend from home. Your first moderator'},
  {role:'cousin',name:n=>`${n.first} ${n.last}`,tag:()=>'Your cousin in Miami. Let you sleep on the couch when you moved'},
  {role:'viewer',nick:'online',name:n=>`@${n.handle}`,tag:()=>'One of your original twelve viewers'},
 ],
 'child-actor':[
  {role:'mom',body:1,name:()=>'Mom',tag:n=>`Your mom, ${n.first}. Was your manager when you were nine`},
  {role:'agent',name:n=>`${n.first} ${n.last}`,tag:()=>'Your old acting agent. Still sends you audition links'},
  {role:'costar',name:n=>`${n.first} ${n.last}`,tag:()=>'Played your sibling on the show. Now sells real estate'},
  {role:'fan',nick:'online',name:n=>`@${n.handle}`,tag:()=>'Runs a fan account for the show. Since 2014'},
 ],
 'famous-parent':[
  {role:'parent',name:n=>n.parent?.word||'Mom',tag:n=>n.parent?`${n.parent.name}, who ${n.parent.known}`:'Your famous parent'},
  {role:'manager',body:0,name:n=>`${n.first} ${n.last}`,tag:n=>`Has managed ${n.parent?.name||'your parent'} for thirty years`},
  {role:'sibling',name:n=>n.first,tag:n=>`Your ${sib(n)}. Thinks streaming is beneath the family`},
  {role:'trust',name:n=>`${n.first} ${n.last}`,tag:()=>'Your best friend from boarding school'},
 ],
 'bedroom-producer':[
  {role:'mom',body:1,name:()=>'Mom',tag:n=>`Your mom, ${n.first}. Still calls it "your computer games"`},
  {role:'duo',nick:'online',name:n=>n.handle,tag:()=>'Your ranked duo partner for six years. Never met in person'},
  {role:'coach',body:0,name:n=>`Coach ${n.last}`,tag:()=>'Ran your old amateur team'},
  {role:'sibling',name:n=>n.first,tag:n=>`Your little ${sib(n)}. Watches you instead of doing homework`},
 ],
 'the-block':[
  {role:'ma',body:1,name:()=>'Ma',tag:n=>`Your mom, ${n.first}. Tells the whole street when you go live`},
  {role:'homie',body:0,nick:'block',name:n=>n.nick,tag:()=>'Your day one from the neighbourhood'},
  {role:'store',body:0,name:n=>`Mr. ${n.last}`,tag:()=>'Runs the corner store on your old street. Has your clip on his wall'},
  {role:'sibling',name:n=>n.first,tag:n=>`Your little ${sib(n)}`},
 ],
 'quiet-loner':[
  {role:'mom',body:1,name:()=>'Mom',tag:n=>`Your mom, ${n.first}. The only one who knows your face is on the internet now`},
  {role:'mod',nick:'online',name:n=>`@${n.handle}`,tag:()=>'Your head moderator since the camera-off days'},
  {role:'roommate',name:n=>`${n.first} ${n.last}`,tag:()=>'Your old roommate. Heard every stream through the wall'},
  {role:'sibling',name:n=>n.first,tag:n=>`Your older ${sib(n)}`},
 ],
 'garage-band':[
  {role:'dad',body:0,name:()=>'Dad',tag:n=>`Your dad, ${n.first}. Drove you to every academy session`},
  {role:'coach',body:0,name:n=>`Coach ${n.last}`,tag:()=>'Your old academy coach'},
  {role:'teammate',body:0,name:n=>`${n.first} ${n.last}`,tag:()=>'Came up through the academy with you. Made it to the pros'},
  {role:'sibling',name:n=>n.first,tag:n=>`Your little ${sib(n)}. Wants to be on stream`},
 ],
 'always-online':[
  {role:'mom',body:1,name:()=>'Mom',tag:n=>`Your mom, ${n.first}. Likes every post within a minute`},
  {role:'bestie',nick:'online',name:n=>`@${n.handle}`,tag:()=>'Your internet best friend since you were thirteen'},
  {role:'hater',nick:'online',name:n=>`@${n.handle}`,tag:()=>'Has hated everything you’ve posted for five years. Never misses one'},
  {role:'sibling',name:n=>n.first,tag:n=>`Your ${sib(n)}. Pretends not to know you online`},
 ],
};

const T=(id,origin,role,on,...lines)=>({id,origin,role,on,texts:typeof lines[0]==='function'?lines[0]:s1(...lines)});
export const HOME_SCENES=[
 // ---- Small-town streamer ----
 T('st-start','small-town','mama',['start'],'Did you make it to Miami? Text me the minute you get this.','I set the TV up so I can watch your streams. Your aunt says I have to "follow". I followed.'),
 T('st-eat','small-town','mama',['quiet'],'Are you eating real food, or just energy drinks? I saw the cans on stream.','Chat agrees with me, by the way. I read the chat.'),
 T('st-bestie','small-town','bestie',['quiet'],'Banned three people in your chat tonight. You’re welcome.','Everyone at the gas station asks about you. I tell them I’m your manager.'),
 T('st-bestie-lvl','small-town','bestie',['levelup'],'Bro your viewer count is bigger than our whole town now.','Like actually. I checked.'),
 T('st-cousin','small-town','cousin',['quiet'],'You can keep the couch as long as you need it. Just stop yelling at 3 AM.','Or yell quieter. I’m not your mom.'),
 T('st-cousin-home','small-town','cousin',['home'],'You got your OWN PLACE? Who’s going to yell at 3 AM on my couch now?','I’ll miss it. Don’t tell anyone.'),
 T('st-viewer','small-town','viewer',['quiet'],'Remember when it was just twelve of us in chat?','Still here. Still lurking. Proud of you.'),
 T('st-award','small-town','mama',['award'],'I SAW YOU WIN. I screamed. The neighbours came over.','I don’t understand what it was for, but I’ve never been prouder.'),
 // ---- Former child star ----
 T('ca-start','child-actor','mom',['start'],'I saw your first stream. You still do the face you did in the cereal ad.','People will remember you. Use it.'),
 T('ca-agent','child-actor','agent',['quiet'],'Got a commercial audition Thursday. Before you say no: it pays.','Fine. But call me when the streaming thing gets big enough for TV.'),
 T('ca-agent-lvl','child-actor','agent',['levelup'],'Okay. The streaming thing is big enough for TV.','Three networks called me asking about you. I told them I still represent you. Do I?'),
 T('ca-costar','child-actor','costar',['quiet'],'Saw you on stream doing our old catchphrase. I want royalties.','Kidding. Sort of. Let’s do a reunion stream.'),
 T('ca-fan','child-actor','fan',['quiet'],'The fan account has 40K followers now and it’s 90% your clips.','I’m not complaining. Keep doing that bit with the hat.'),
 T('ca-mom-car','child-actor','mom',['car'],'A new car? Remember when we couldn’t afford gas to get you to auditions?','Drive safe. Don’t stream while driving. I mean it.'),
 // ---- Famous parent ----
 T('fp-start','famous-parent','parent',['start'],c=>[`It's ${word(c)}. I watched. You were good. Nervous, but good.`,'Don’t read the comments about me. I never do.']),
 T('fp-parent-lvl','famous-parent','parent',['levelup'],c=>['Someone at dinner asked if I was your parent. Not the other way around.',`I liked that more than I thought I would. ${word(c)}.`]),
 T('fp-manager','famous-parent','manager',['quiet'],'A brand called. They want you, not your parent. First time that’s happened.','I said I’d pass it on. Call me.'),
 T('fp-sibling','famous-parent','sibling',['quiet'],'You know the family has a reputation, right? You were on stream eating cereal off a skateboard.','It got two million views. I hate that it was funny.'),
 T('fp-trust','famous-parent','trust',['quiet'],'Remember when we got caught sneaking out of school and you said “do you know who my parent is”?','Now people say “do you know who THEY are” about you. Wild.'),
 T('fp-award','famous-parent','parent',['award'],'An award. Your own. Not mine.','Put it somewhere I can see it when I visit.'),
 // ---- Gamer ----
 T('bp-start','bedroom-producer','mom',['start'],'You moved all the way there to play computer games?','I’m not saying no. I’m saying wear a jacket.'),
 T('bp-duo','bedroom-producer','duo',['quiet'],'Duo queue tonight? Or are you too famous now.','Your chat flamed me for missing a shot. I didn’t miss. Lag.'),
 T('bp-coach','bedroom-producer','coach',['quiet'],'Watched your ranked stream. Your aim is still lazy on the left side.','Fix that and nobody in that city beats you.'),
 T('bp-sibling','bedroom-producer','sibling',['quiet'],'Everyone at school knows you now. I’m popular. Thanks.','Can you say my name on stream? Please. PLEASE.'),
 T('bp-sibling-lvl','bedroom-producer','sibling',['levelup'],'You said my name on stream and now my phone won’t stop.','Best day of my life. Never do it again.'),
 T('bp-mom-home','bedroom-producer','mom',['home'],'A whole house! From computer games!','I take it all back. Well, most of it. Still wear a jacket.'),
 // ---- Hometown hero ----
 T('tb-start','the-block','ma',['start'],'I told the whole street you’re going live tonight. Don’t make me look bad.','Mrs. Johnson is making popcorn.'),
 T('tb-homie','the-block','homie',['quiet'],'Saw your Bayfront Park stream. You forgot to say what’s up to the block.','Next time. We’re all watching.'),
 T('tb-store','the-block','store',['quiet'],'Kids come in asking for the snack you rated ten out of ten. I sold out.','Do another one. I have a lot of the weird chips.'),
 T('tb-sibling','the-block','sibling',['quiet'],'Kids at school want your autograph. I told them five dollars each.','I’ll split it with you. Sixty-forty. My way.'),
 T('tb-ma-award','the-block','ma',['award'],'The whole street watched you win. Somebody brought a speaker.','Come home and see them. They miss you.'),
 T('tb-homie-car','the-block','homie',['car'],'You pulled up in THAT? On stream?','Come do a lap of the block. The kids will lose it.'),
 // ---- Faceless streamer ----
 T('ql-start','quiet-loner','mom',['start'],'So you’re showing your face now? You have a nice face. I made it.','Smile a little. Not too much.'),
 T('ql-mod','quiet-loner','mod',['quiet'],'Chat is still adjusting to seeing your face. Half of them thought you were a cartoon.','Mod team is holding the line.'),
 T('ql-mod-lvl','quiet-loner','mod',['levelup'],'We need more mods. Like, ten more. Chat moves too fast to read now.','This is a good problem.'),
 T('ql-roommate','quiet-loner','roommate',['quiet'],'Heard your voice in a coffee shop. Someone was watching your clip.','Weirdest thing that’s ever happened to me.'),
 T('ql-sibling','quiet-loner','sibling',['quiet'],'People at work don’t believe I’m related to you.','Send me a selfie. A proof selfie.'),
 // ---- Athlete ----
 T('gb-start','garage-band','dad',['start'],'The academy was their loss. Go show them.','I’ll be watching. Probably on my phone at work. Don’t tell my boss.'),
 T('gb-coach','garage-band','coach',['quiet'],'Saw your beach football stream. Your first touch is still there.','Keep your fitness. Cameras add ten pounds and ten seconds to your sprint.'),
 T('gb-teammate','garage-band','teammate',['quiet'],'The lads in the dressing room watch your streams before games.','Come do a charity match. We’ll let you score. Maybe.'),
 T('gb-sibling','garage-band','sibling',['quiet'],'Can I be in a stream? I can do keepy-ups. Forty-two in a row.','Forty-three yesterday.'),
 T('gb-dad-award','garage-band','dad',['award'],'Never got a trophy at the academy. Now you have one anyway.','Proud of you. Always was.'),
 // ---- Chronically online ----
 T('ao-start','always-online','mom',['start'],'Liked your stream. Also liked your post. Also liked the clip of your stream.','Is that how it works? I liked everything.'),
 T('ao-bestie','always-online','bestie',['quiet'],'You’re trending. Not the bad kind. I checked twice.','Screenshotted for the archive.'),
 T('ao-hater','always-online','hater',['quiet'],'Your stream was mid.','Watched all six hours though. Mid.'),
 T('ao-hater-lvl','always-online','hater',['levelup'],'Okay fine, that one was good.','Don’t screenshot this.'),
 T('ao-sibling','always-online','sibling',['quiet'],'My friends found out we’re related. My life is over.','Also can you follow my friend back. She’s asking.'),
];
