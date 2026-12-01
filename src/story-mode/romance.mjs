// Original adult locals. Identity is separate from the appearance template.
export const ROMANTIC_INTERESTS=[
 {id:'romance-riley',name:'Riley Brooks',age:24,role:'Café worker',template:'social_jordynwoods',bio:'Works at Juniper Café. Warm, direct, and hard to impress with name-dropping.',intro:'I work at **Juniper Café**. It’s nice to sit down here without someone asking me for another spoon.'},
 {id:'romance-cam',name:'Cam Ellis',age:26,role:'Drummer',template:'social_paulmescal',bio:'Plays drums at small venues around town. Quiet at first, with a dry sense of humour.',intro:'I play drums in a couple of bands around town. Usually at this hour I’m helping someone carry something heavy.'},
 {id:'romance-morgan',name:'Morgan Reed',age:25,role:'Photographer',template:'social_hunterschafer',bio:'Photographs local performers. Observant, a little shy, and happiest away from the crowd.',intro:'I take photos for local singers. I left my camera at home today because I wanted to actually talk to you.'},
];
// The same date plot carries a different voice for each chosen person.
const voices={
 'romance-riley':{
  Greeting:'You found my favourite table. I was ready to argue with whoever was sitting here, but you can stay.',
  Flirt:'Then order another. I swapped my shift so I wouldn’t have to rush off.',
  Plan:'There’s a tiny late-night dessert place I want to take you to. The owner gives me the corner booth because I used to work there.',
  Threat:'Oh, absolutely not. I changed my plans for this date, and I’m not cancelling them because my ex has found another number to text from.',
  Care:'Good. I like you too, and I refuse to let them be the most interesting thing about this evening.',
 },
 'romance-cam':{
  Greeting:'I got here early, saw you through the window, and went round the block. I needed a minute. You look really good.',
  Flirt:'I was hoping you’d say something like that. I’ve been checking whether you messaged all afternoon.',
  Plan:'My band plays downstairs at The Lantern on Sunday. Come early and I’ll introduce you to everyone before it gets loud.',
  Threat:'I’m not going out there. I made the mistake of answering last week and spent an hour arguing on the pavement.',
  Care:'Me too. I was already thinking about how long I could make one coffee last.',
 },
 'romance-morgan':{
  Greeting:'I nearly walked past you. You look different when you’re looking at me instead of a camera. I like it.',
  Flirt:'We could take a walk afterward. I know a place where the city looks amazing just before the lights come on.',
  Plan:'I want to take you to the little gallery near the river. My photos are in the window this month, and I’ve been looking for an excuse to show off.',
  Threat:'They’ve been watching the window. I’m not giving them another picture of me doing what they want.',
  Care:'Stay, then. I was enjoying looking at you without having to pretend I was adjusting a camera.',
 },
};
for(const person of ROMANTIC_INTERESTS)person.voice=voices[person.id];
export function romanticLine(s,p,key){
 const person=ROMANTIC_INTERESTS.find(c=>c.id===p.cast.interest);
 return key==='interestWork'?person?.intro:person?.voice?.[key.slice('interest'.length)];
}
export function prepareRomance(s){
 s.romance??={selectedId:null,scores:{},awarded:{}};
 s.romance.scores??={};s.romance.awarded??={};
 if(!ROMANTIC_INTERESTS.some(c=>c.id===s.romance.selectedId))s.romance.selectedId=null;
 return s.romance;
}
export const romanceCandidates=s=>ROMANTIC_INTERESTS.map(info=>({...s.roster.find(c=>c.id===info.id),...info})).filter(c=>s.roster.some(person=>person.id===c.id));
export function selectRomanticInterest(s,id){
 if(!romanceCandidates(s).some(c=>c.id===id))throw Error('Choose someone from the Romance list.');
 const r=prepareRomance(s);if(r.selectedId===id)return;
 r.selectedId=id;
 // A date already in progress belongs to its original guest; switching starts fresh.
 const old=s.progress['romance-01'];if(old?.status==='active'){if(old.previousCompletion)s.progress['romance-01']=old.previousCompletion;else delete s.progress['romance-01'];}
}
export function awardRomance(s,quest,progress,block,choice){
 delete progress.lastRomanceGain;
 if(!choice.romance)return;
 const target=progress.cast[choice.romance.target],r=prepareRomance(s);
 if(!ROMANTIC_INTERESTS.some(c=>c.id===target))throw Error('Invalid romantic interest.');
 const key=`${target}:${quest.id}:${(block.decisionId||String(progress.block)).replace(/-(cafe|street)$/, '')}`;
 if(r.awarded[key])return;
 const before=r.scores[target]||0,after=Math.min(100,before+Math.max(0,choice.romance.amount||0));
 r.awarded[key]=true;r.scores[target]=after;
 if(after>before)progress.lastRomanceGain={amount:after-before,name:s.roster.find(c=>c.id===target).name};
}
