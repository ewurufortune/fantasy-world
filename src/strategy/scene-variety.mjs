// Presentation-only variety for the scenes that play after an action finishes.
// The result of each action is untouched: only the place, framing, banner and an
// optional lead-in line change. Choices are derived from the log, so reloading a
// save or replaying the same week gives the same scene, and two scenes in a row
// never share a banner, and only share a place when the action has a single home.
import {completedSceneEvent} from './direct-scenes.mjs';

// FNV-1a with a final mix, so the low bits used by small pools are well spread.
const hash=value=>{let h=2166136261;for(const c of String(value))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);h^=h>>>16;return h>>>0;};
const keyOf=e=>JSON.stringify([e.id,e.day,e.action?.tactic,e.action?.target]);
const pickAvoiding=(items,seed,avoid)=>{
 const open=items.map((item,index)=>({item,index})).filter(({index})=>!avoid.includes(index));
 const pool=open.length?open:items.map((item,index)=>({item,index}));
 return pool[hash(seed)%pool.length];
};

// Only places these scenes already stage two people in. Press stays at the podcast
// because answers given there are quoted later; rest keeps its hotel narration.
const PLACES={
 meet:['cafe','rooftop','hotel','backstage'],
 recruit:['cafe','rooftop','backstage','club'],
 community:['street','cafe','rooftop'],
 charity:['street','cafe'],
 fundraise:['rooftop','club','hotel'],
 socialEvent:['rooftop','club','hotel'],
 concert:['club','backstage'],
 train:['rehearsal','backstage','club'],
 protest:['street'],
 picket:['street'],
 strike:['street','backstage'],
 dramatize:['street','club'],
 harass:['street','club','backstage','rooftop'],
 petition:['street','cafe','backstage'],
 boycott:['cafe','street'],
 noncooperation:['cafe','backstage','street'],
};
const AT={cafe:'at the café',rooftop:'on the rooftop',hotel:'at the hotel',backstage:'behind the stage',club:'at the club',street:'out on the street',rehearsal:'in the rehearsal room',podcast:'in the podcast studio',office:'at the office',recording:'in the studio'};
const PLACE_LABEL={cafe:'The café',rooftop:'Rooftop',hotel:'Hotel lounge',backstage:'Backstage',club:'The club',street:'Street level',rehearsal:'Rehearsal room',podcast:'Podcast studio',office:'The office',recording:'The studio'};
const TIMES=['Morning','Midday','Late afternoon','Golden hour','Early evening','Tonight'];
const ICONS=['✦','★','♪','✧','◆','❖'];
const ACCENTS=[
 {colors:['#ff7ac8','#9b3fd1'],ink:'#fff6fc'},
 {colors:['#ffd36e','#ff7a59'],ink:'#2a1430'},
 {colors:['#7fe3ff','#5a6cff'],ink:'#0f1640'},
 {colors:['#b4ff9a','#2fb58a'],ink:'#0f2a22'},
 {colors:['#ffffff','#e5d0f1'],ink:'#3b2147'},
 {colors:['#2b1838','#120a17'],ink:'#ffe1a5'},
];
const FRAMING=[1.22,1.3,1.4];

// Banners name what is happening in ordinary words. {name} is the person being seen.
const BANNERS={
 meet:['A quiet word with {name}','Face to face with {name}','Making the case to {name}','Pulling {name} aside'],
 fraternize:['A night out with {name}','Hanging with {name}','Off the clock with {name}'],
 recruit:['The big ask for {name}','Inviting {name} in','Room for {name}?'],
 community:['A favor for {name}','Showing up for {name}','Helping {name} out'],
 charity:['Giving back with {name}','Helping where {name} can see it'],
 fundraise:['Money talk with {name}','Asking {name} to invest','Backers wanted: {name}'],
 socialEvent:['Party for {name}','Hosting {name}','Guest list: {name}'],
 concert:['A set for {name}','Playing for {name}','Live for {name}'],
 press:['On the record with {name}','Mic check with {name}','Going public with {name}'],
 train:['Practice with {name}','Drills with {name}','Running it back with {name}'],
 rest:['Time off with {name}','Switching off with {name}','Recharge with {name}'],
 protest:['Standing up with {name}','Out in public with {name}'],
 picket:['On the line with {name}','Holding the line with {name}'],
 strike:['Walking out with {name}','Putting the work down with {name}'],
 dramatize:['A scene for {name}','Making it loud for {name}'],
 harass:['Calling out {name}','Confronting {name}','In {name}’s face'],
 petition:['Signatures from {name}','Asking {name} to sign'],
 boycott:['Asking {name} to stop paying','Spending power with {name}'],
 noncooperation:['Cutting ties with {name}','No more favors, {name}'],
 changeLeader:['A new leader for {name}','Who leads {name}?'],
};
const GENERIC_BANNERS=['Moving with {name}','Next up: {name}','Your move with {name}'];

// Lead-ins only appear when something repeats, so a back-to-back scene admits it.
const SAME_PERSON=[
 'It’s {name} again. You only saw them a moment ago, so neither of you bothers with small talk.',
 'You’re with {name} again. They smile, because they can tell you want something else.',
 '{name} sees you coming back and laughs. “You again? Fine. What is it this time?”',
];
const SAME_PERSON_PLACE=[
 'You’re back {at} with {name}. They haven’t even moved since last time.',
 'Same spot, same person. {name} is still {at}, and this time you get straight to the point.',
];
const SAME_PLACE=[
 'You’re back {at} again. This time {name} is the one waiting for you.',
 'Back {at} for the second time today. {name} is already there when you walk in.',
 'You barely left {at} before you’re back. Now it’s {name}’s turn to hear you out.',
];
// The same repeats across days, worded without "today" or "a moment ago".
const LATER_PERSON=[
 'You’re seeing {name} again. Your last conversation is still fresh for both of you.',
 '{name} recognizes you before you say a word. “Back already? Go on, then.”',
];
const LATER_PLACE=[
 'You’re back {at}. This time you’re here to see {name}.',
 'The staff {at} know your face by now. Today you’re meeting {name}.',
];
const SAME_PLAN=[
 'Same plan, different person. This time you take it to {name}.',
 'You’ve done this once already today. Now you try it with {name}.',
 'One down. Next on your list is {name}.',
];

const fill=(text,values)=>text.replace(/\{(\w+)\}/g,(_,k)=>values[k]??'');
const nameOf=(s,id)=>s.characters?.find(c=>c.id===id)?.name||s.groups?.find(g=>g.id===id)?.name||'';

/** Shared chooser so earlier log events and this batch use exactly the same rules. */
function choose(prev,e,speakerName,fallbackLocation){
 const t=e.action.tactic,key=keyOf(e);
 const places=PLACES[t];
 const placeIndex=places?pickAvoiding(places,`${key}:place`,prev&&places.length>1?[places.indexOf(prev.location)]:[]).index:-1;
 const location=places?places[placeIndex]:fallbackLocation;
 const banners=BANNERS[t]||GENERIC_BANNERS;
 const banner=pickAvoiding(banners,`${key}:banner`,prev?.tactic===t?[prev.banner]:[]).index;
 const avoid=(n,field)=>prev&&prev[field]!==undefined?[prev[field]]:[];
 const accent=pickAvoiding(ACCENTS,`${key}:accent`,avoid(ACCENTS.length,'accent')).index;
 const time=pickAvoiding(TIMES,`${key}:time`,avoid(TIMES.length,'time')).index;
 const icon=pickAvoiding(ICONS,`${key}:icon`,avoid(ICONS.length,'icon')).index;
 const framing=pickAvoiding(FRAMING,`${key}:framing`,avoid(FRAMING.length,'framing')).index;
 return {key,day:e.day,tactic:t,target:e.action.target,speaker:speakerName,location,banner,accent,time,icon,framing};
}

/** Recent completed actions before this batch, oldest first, so "last used" survives turns. */
function priorContext(s,events){
 const log=s.log||[];
 const first=events.find(e=>log.includes(e));
 const before=(first?log.slice(0,log.indexOf(first)):log.filter(e=>!events.includes(e))).filter(completedSceneEvent).slice(-4);
 let prev=null;
 for(const e of before){
  const fallback=e.action.tactic==='press'?'podcast':e.action.tactic==='rest'?'hotel':'cafe';
  prev=choose(prev,e,nameOf(s,e.action.target),fallback);
 }
 return prev;
}

function leadIn(prev,current,card){
 if(!prev)return null;
 const samePerson=prev.target===current.target||(!!card.speaker&&prev.speakerId===card.speaker);
 const samePlace=prev.location===current.location;
 const values={name:card.speakerName,at:AT[current.location]||'here'};
 const seed=`${current.key}:lead`;
 const sameDay=prev.day===current.day;
 if(!sameDay&&!(current.day-prev.day<=7))return null;
 const pool=sameDay?(samePerson&&samePlace?SAME_PERSON_PLACE:samePerson?SAME_PERSON:samePlace?SAME_PLACE:prev.tactic===current.tactic?SAME_PLAN:null):(samePerson?LATER_PERSON:samePlace?LATER_PLACE:null);
 return pool?fill(pool[hash(seed)%pool.length],values):null;
}

/**
 * Restyle the finished-action scenes in one recap. Non-scene cards pass through, but their
 * place still counts so a scene does not open in the room the previous card just used.
 */
export function varySceneCards(s,cards,events){
 let prev=priorContext(s,events),lastLocation=prev?.location||null;
 return cards.map(card=>{
  const e=events.find(e=>e.id===card.id);
  if(!card.direct||!e||!completedSceneEvent(e)||card.location==='office'){lastLocation=card.location||lastLocation;return card;}
  const context=prev&&lastLocation&&lastLocation!==prev.location?{...prev,location:lastLocation}:prev||(lastLocation?{location:lastLocation}:null);
  const current=choose(context,e,card.speakerName,card.location);
  // An encounter that narrates its own place (hang outs, rest) keeps it.
  const narratesPlace=card.dialogue?.some(line=>line.speaker==='narrator');
  const location=narratesPlace?card.location:current.location;
  const chosen={...current,location,speakerId:card.speaker};
  const lead=narratesPlace?null:leadIn(prev&&{...prev,location:lastLocation||prev.location},chosen,card);
  const name=card.speakerName||nameOf(s,e.action.target);
  const banners=BANNERS[e.action.tactic]||GENERIC_BANNERS;
  const repeatTag=prev&&(prev.target===chosen.target||prev.speakerId===card.speaker)?'Again':prev&&prev.location===location?'Back again':null;
  prev=chosen;lastLocation=location;
  return {
   ...card,
   location,
   sceneKey:card.sceneKey,
   cameraZoom:FRAMING[chosen.framing],
   showcase:{
    title:fill(banners[chosen.banner],{name}),
    kicker:`${PLACE_LABEL[location]||'On location'} · ${TIMES[chosen.time]}`,
    tag:repeatTag,
    icon:ICONS[chosen.icon],
    colors:ACCENTS[chosen.accent].colors,
    ink:ACCENTS[chosen.accent].ink,
   },
   dialogue:lead?[{speaker:'narrator',text:lead,action:0},...(card.dialogue||[])]:card.dialogue,
  };
 });
}

// Backstage before a show: a different greeting each night, and a nod when it's the same venue.
const DOORS=[
 {line:'The doors are open at {venue}, and people in the line are already singing your songs. How are you feeling?',
  choices:[['I was born for this. Let’s go.','That’s the look I wanted to see. Go and show them.'],['My hands are shaking. Stay close to me.','I’m right here at the side of the stage the whole time. Breathe, then go.'],['Tonight I’m proving everyone wrong.','Good. Let them remember they doubted you.']]},
 {line:'Sound check went perfectly, and {venue} is filling up faster than we expected. Are you ready?',
  choices:[['Ready. Turn the lights down.','Then let’s not keep them waiting.'],['Give me one more minute with the mirror.','Take two. They’ll wait for you, I promise.'],['I want them screaming before the first chorus.','With that energy? They’ll be screaming at the intro.']]},
 {line:'Someone in the front row at {venue} made a sign with your face on it. It’s huge. How do you want to start tonight?',
  choices:[['I’m going to find them and wave.','They’re going to lose their mind. I love it.'],['Quietly. Let the first song do the talking.','Smart. Make them lean in.'],['Loud. Straight into the big one.','Then I’m telling the band right now.']]},
 {line:'The crew just told me the merch line at {venue} goes around the corner. What are you thinking right now?',
  choices:[['I’m thinking I need a bigger venue.','One show at a time. But yes, you probably do.'],['I’m thinking I can’t let them down.','You won’t. You never do once you’re out there.'],['I’m thinking about the after-party.','Show first. Then you can celebrate all you want.']]},
];
const RETURN=[
 {line:'We’re back at {venue}. Last time this crowd wouldn’t let you leave the stage. Think you can top it?',
  choices:[['Watch me.','That’s exactly what I wanted to hear.'],['I just hope they remember me.','They remember. Half of them are wearing your shirt.'],['I owe them something new tonight.','Then give it to them. They came back for you.']]},
 {line:'{venue} again, and it sold faster than last time. The regulars are already in their spots. How are you feeling?',
  choices:[['Like I’m coming home.','Then go and say hello to the family.'],['Nervous. Repeat crowds expect more.','They expect you. That’s all you have to bring.'],['Like it’s my room now.','It is. Go and remind them.']]},
];

export function dressingRoomGreeting(s,e){
 const venue=e.show?.venue||'the venue';
 const shows=(s.log||[]).filter(x=>x!==e&&x.type==='performance'&&x.show&&(x.day<e.day||(x.day===e.day&&(x.id??0)<(e.id??0))));
 const returning=shows.some(x=>x.show.venue===venue);
 const pool=returning?RETURN:DOORS;
 // Avoid repeating the previous show's greeting.
 const previous=shows.at(-1);
 const prevIndex=previous?hash(keyOf(previous)+':doors')%DOORS.length:-1;
 const {item}=pickAvoiding(pool,keyOf(e)+':doors',!returning&&prevIndex>=0?[prevIndex]:[]);
 return {line:fill(item.line,{venue}),choices:item.choices.map(([label,reply])=>({label,reply})),returning};
}

// The "Scheduled!" pop-up after dispatching. Same plan, different wording each time.
const STATUS=['Scheduled!','Locked in!','On it!','Done deal!','In motion!','Booked!'];
const AGAIN={
 target:['Back to {name} again.','{name} one more time.','Round two with {name}.'],
 tactic:['Another one lined up.','Same plan, new target: {name}.','Your team knows this one by heart now.'],
};
export function scheduledNotice({tactic,target,targetName,message},previous){
 const key=JSON.stringify([tactic,target,message,previous?.status]);
 const status=pickAvoiding(STATUS,key,previous?[previous.status]:[]).index;
 const kind=previous&&previous.target===target?'target':previous&&previous.tactic===tactic?'tactic':null;
 const lead=kind?fill(AGAIN[kind][hash(key+':again')%AGAIN[kind].length],{name:targetName||'them'}):null;
 return {tactic,target,status,statusText:STATUS[status],again:lead,accent:ACCENTS[(status+(kind?2:0))%ACCENTS.length]};
}
