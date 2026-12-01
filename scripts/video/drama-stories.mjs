// Trailer-only fictional vignettes, not changes to playable quests.
// Cast: 0 You, 1 Manager, 2 Producer, 3 Artist, 4 Friend, 5 Publicist, 6 Rival.
export const stories={
 'the-stolen-song':{title:'The stolen song',cast:[4,2],beats:[
 {room:'office',other:1,speaker:1,name:'Your manager',line:'Your best friend just released your song. She even kept the verse about your mother.',emotion:2,action:24},
 {room:'office',other:1,speaker:0,name:'You',line:'No… I played that for her in my kitchen. She cried. She told me not to change a word.',emotion:2,action:20},
 {room:'rooftop',other:4,speaker:4,name:'Your best friend',line:'My label was about to drop me. They heard your demo and suddenly everyone wanted to take my calls.',emotion:2,action:21},
 {room:'rooftop',other:4,speaker:0,name:'You',line:'So you gave them my song? You were sleeping on my sofa while you did this!',emotion:3,action:11},
 {stage:true,caption:'TONIGHT, THEY HEAR YOUR VOICE.'},
 {room:'backstage',other:2,speaker:2,name:'Her producer',line:'Sing it with her tonight and we’ll add your name to the credits. Make this ugly and we won’t.',emotion:1,action:6},
 {room:'backstage',other:2,speaker:0,name:'You',line:'You want me beside her? Fine. But I’m telling that crowd who I wrote it for.',emotion:3,action:8}
 ]},
 'you-sold-my-breakdown':{title:'You sold my breakdown',cast:[5,4],beats:[
 {room:'office',other:1,speaker:1,name:'Your manager',line:'That voice note of you crying is everywhere. They’re calling you unstable. Who had it?',emotion:2,action:24},
 {room:'office',other:1,speaker:0,name:'You',line:'My publicist. I sent it because I needed help. Please tell me he didn’t sell it.',emotion:2,action:12},
 {room:'backstage',other:5,speaker:5,name:'Your publicist',line:'The tour wasn’t selling. Now everyone’s talking about you. I thought you’d be relieved.',emotion:1,action:4},
 {room:'backstage',other:5,speaker:0,name:'You',line:'You heard me begging you to call me back… and you sent it to a gossip page?',emotion:3,action:11},
 {stage:true,caption:'THEY CAME TO WATCH YOU FALL.'},
 {room:'backstage',other:1,speaker:1,name:'Your manager',line:'The show sold out. He’s asking whether you want him to leak the second recording.',emotion:3,action:24},
 {room:'backstage',other:1,speaker:0,name:'You',line:'There’s another one? Give me your phone. He’s going to hear this from me.',emotion:3,action:6}
 ]},
 'the-replacement':{title:'The replacement',cast:[3,6],beats:[
 {room:'rooftop',other:6,speaker:6,name:'Another singer',line:'Your boyfriend asked me to take your place on the duet. He said you were having a breakdown.',emotion:2,action:22},
 {room:'rooftop',other:6,speaker:0,name:'You',line:'He said what? I paid for that session. He was holding my hand in the studio yesterday.',emotion:3,action:20},
 {room:'backstage',other:3,speaker:3,name:'Your boyfriend',line:'They offered me a deal if she sang your part. I was going to tell you after the show.',emotion:2,action:9},
 {room:'backstage',other:3,speaker:0,name:'You',line:'You let me rehearse all week. Were you going to let me walk out there and embarrass myself?',emotion:3,action:11},
 {stage:true,caption:'YOUR NAME IS STILL ON THE BILL.'},
 {room:'backstage',other:1,speaker:1,name:'Your manager',line:'He wants you to pretend you’re sick. The cameras are already on. What do you want to do?',emotion:2,action:7},
 {room:'backstage',other:1,speaker:0,name:'You',line:'I’m going out there. If he wants her beside him, he can tell me in front of everyone.',emotion:3,action:6}
 ]}
};
