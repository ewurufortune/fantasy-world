// Whole lines keep each tone conversational. Labels are for menus, not forms of address.
export const TONES=['friendly','confident','ambitious','humble','haughty'];
export const REQUESTS={
 meet:[
 'Thanks for meeting me. I’d love your support, and I wanted to ask you myself.',
 'I asked for this meeting because I want your support. I believe in what I’m doing, and I want you behind me.',
 'I want to go further, and your support could help me get there. Will you back me?',
 'I know I still have a lot to prove. Would you give me a chance to earn your support?',
 'I’m going to make a name for myself. You could wait until everyone else notices, but I’d rather have your support now.'
 ],
 fraternize:[
 'I wanted to spend some time with you without making it all about work. Come sit with me?',
 'I think we’d get along. Come hang out with me and let’s find out.',
 'I’d like to get to know you and your friends. I’m trying to meet people I actually want around me.',
 'I’m glad you could come. I’m still finding my feet here, and it would be nice to know you better.',
 'We keep ending up in the same places. We might as well get to know each other, right?'
 ],
 recruit:[
 'I’d love to have you with me. Would you join my circle?',
 'I want you in my circle. Can I count on you?',
 'I’m trying to build something bigger, and I want you involved. Will you join me?',
 'I can’t do everything on my own. Would you consider joining my circle?',
 'I’m choosing who I want around me, and I want you. Are you in?'
 ],
 community:[
 'You could use a hand, so I came to help. What can I take off your plate?',
 'Let me help you with this. I want you to know you can count on me.',
 'I want you to remember me as someone who showed up for you. Let me lend a hand.',
 'I’d like to do something useful for you. Where could you use some help?',
 'I could have sent someone else, but I came myself. Come on, let me help you.'
 ],
 fundraise:[
 'I’m raising money for what I want to do next. Would you be willing to put something towards it?',
 'I’m asking you to back me with some money. I’m serious about making this work.',
 'I have bigger plans than I can afford right now. Would you help me fund them?',
 'I hate having to ask, but I need some financial help. Could you contribute?',
 'I believe I’m worth backing. Are you willing to put some money behind me?'
 ],
 press:[
 'Thanks for coming. I want people to hear from me directly and decide for themselves whether to support me.',
 'I called this press conference because I want to speak for myself. I’m asking people to give me a chance.',
 'I want more people to know who I am and what I stand for. That’s why I’m speaking to the press today.',
 'I know I haven’t earned everyone’s trust. I’m here to answer your questions and try to change that.',
 'People have plenty to say about me. Now that the press is here, I’d like a turn to speak for myself.'
 ],
 petition:[
 'Will you sign this petition? I want to show that other people stand with me.',
 'I’m asking you to put your name on this petition and show your support.',
 'If enough people sign, it will be harder to brush me off. Will you add your name?',
 'Your signature would help. Would you consider supporting this petition?',
 'They’re acting as if nobody backs me. Sign this petition and help me prove them wrong.'
 ],
 boycott:[
 'Will you stop spending money with them? I’m asking you to join the boycott.',
 'They’re still getting your money. Join the boycott and stop paying them.',
 'They can ignore what I say, but losing money is harder to ignore. Will you join the boycott?',
 'I know this asks something of you, but will you stop spending money with them?',
 'I’m done asking nicely while they keep getting paid. Will you boycott them with me?'
 ],
 noncooperation:[
 'Will you stop helping them? I’m asking you to cut ties.',
 'They depend on people like you cooperating. I want you to stop doing that.',
 'If you cut ties, they lose someone they rely on. Will you do it?',
 'I know walking away isn’t easy, but would you stop working with them?',
 'They’ve had your help for long enough. It’s time to cut ties. Are you willing?'
 ],
 strike:[
 'Will you join the strike? We need people willing to stop working with them.',
 'I’m asking you to join the strike and withhold your work.',
 'They’re relying on everyone carrying on as usual. Will you join the strike and change that?',
 'I know stopping work is a lot to ask. Would you stand with us in this strike?',
 'Let them see how far they get without the people doing the work. Will you strike with us?'
 ],
 protest:[
 'I’m taking a stand in public, and I’d like you beside me. Will you come?',
 'I want people to see that I’m not standing alone. Will you join this protest?',
 'If we turn up together, more people will pay attention. Will you take a stand with me?',
 'It’s easier to speak up when you’re not alone. Would you come to the protest with me?',
 'I’m not going to quietly disappear because it suits them. Will you stand beside me?'
 ],
 train:[
 'Let’s practice together. What do you want to get better at?',
 'Let’s put the time in and improve. Ready to practice?',
 'I want us ready for bigger opportunities. Let’s work on our skills.',
 'There’s plenty left to learn. Let’s give this some proper practice.',
 'I want us to be good enough that nobody can dismiss us. Let’s practice.'
 ],
 rest:[
 'You’ve been working hard. Take a break with me.',
 'Let’s stop for a while and get some rest.',
 'We need some energy left for what comes next. Let’s rest.',
 'I’ve asked a lot of you. Take some time to recover.',
 'Nobody’s getting my best when I’m exhausted. We’re taking a break.'
 ]
};
// Responses may be warm, reserved or haughty, but never change the recorded result.
export const REPLIES={
 hang:[['I’m glad we did this. I’d like to get to know you better.','You’re good company. I’m warming to you.','You’re more fun than I expected. We should do this again.'],['I don’t think we’re clicking.','Thanks for coming, but I don’t see us getting closer.','Honestly? I’d rather spend my time with someone else.']],
 progress:[['I’m interested. You still need to convince me before I commit.','You’ve given me a reason to listen. I’m not ready to commit yet.','You’ve got my attention. Don’t mistake that for a yes just yet.'],['I’m not ready to back you. You haven’t convinced me.','I heard you, but I’m not interested.','You’ll need more than that to win me over.']],
 ally:[['You have my support. I’m glad we talked.','I’m still with you. You can count on that.','You already have me on your side. Let’s keep it that way.'],['That didn’t convince me.','I don’t agree with you on this.','Being on your side doesn’t mean I agree with everything you say.']],
 community:[['Thank you for showing up. I trust you a little more after this.','You actually helped. I’ll remember that.','Okay, you’ve earned some credit with me.'],['This isn’t the help I needed.','I don’t feel any better about trusting you after this.','If you wanted to impress me, this wasn’t it.']],
 fundraise:[['I’ll contribute. I want to see you do well.','All right, I’m putting some money towards it.','I’ll contribute, but don’t get used to me saying yes.'],['I’m not putting money into this.','Sorry, I’m not contributing this time.','You haven’t given me a reason to open my wallet.']],
 press:[['I like hearing from you directly. I trust you more after that.','You made your point. I’m taking you more seriously now.','That was better than I expected. You’ve earned some credit.'],['I heard you, but you didn’t win me over.','That hasn’t changed my opinion of you.','You had my attention. You didn’t do much with it.']],
 withdraw:[['You got through to us. We’re pulling some of our backing from them.','We’re giving them less support after this.','They won’t be getting as much support from us now.'],['We’re not pulling our support from them.','You haven’t persuaded us to pull back.','No. We’re not changing who we support for you.']]
};
export function tacticRequest(tactic,tone){return REQUESTS[tactic]?.[TONES.indexOf(tone)]||REQUESTS[tactic]?.[0];}
export function tacticReply(kind,success,variant){return REPLIES[kind]?.[success?0:1]?.[variant];}
