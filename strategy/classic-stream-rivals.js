// Rivals, and dealing with trouble. Once you're big enough to be noticed (5K followers), a streamer near you on the
// rankings can call you out. You clap back (a beef: your next streams draw bigger, angrier crowds), offer a make-up
// collab (they may say yes, and then they raid you now and then), or ignore it. Pass them on the board and it's over.
//
// Trouble from classic-stream.js (a controversy, `heat` 1-3) can be addressed live (it might work) or waited out by
// going dark for the week (you lose a few followers, and it's over).
//
// State on s.stream: `rival` ({id, name, platform, status: 'callout'|'beef', since, reason}), `allies` (ids of
// streamers who made up with you), `beef` (streams left with the beef crowd), `rivalCool` (no new rival before then).
import {internals as I} from './classic.js';
import {mail} from './classic-career.js';
import {ensureStream,totalFollowers,fmt,rollStream,scaleStream,record,followerTier,roster,npcFollowers,liveRoll,streamUnit as unit,
 PLATFORMS,MARKET} from './classic-stream.js';

export const RIVAL_AT=5000;
export const RIVAL_ENERGY=15;
const CALLOUTS=[
 '{name} said on stream that you’re “a clip farmer with no personality.”',
 '{name} reacted to your last stream and laughed for ten straight minutes.',
 '{name} says you copied their whole format. Their chat agrees.',
 '{name} called your viewers bots, live, in front of everyone.',
 '{name} said you wouldn’t last a week doing what they do.',
];
const REASONS={collab:'after your collab went sideways',callout:''};
const person=(s,id)=>{const p=roster().find(x=>x.id===id);return p?{...p,followers:npcFollowers(p,s.week)}:null;};

/** The streamer who'd pick a fight with you: the nearest one above you on your main platform's board (or below, if
 * you're at the top). Not someone who's already your ally, and not the last rival. */
export function pickRival(s){
 const st=ensureStream(s),mine=st.followers[st.platform],skip=new Set([...(st.allies||[]),st.lastRival].filter(Boolean));
 const people=roster().filter(p=>p.platform===st.platform&&!skip.has(p.id)).map(p=>({...p,followers:npcFollowers(p,s.week)})).sort((a,b)=>a.followers-b.followers);
 // A named streamer within reach (up to four times your size) first; a smaller handle only when nobody is.
 const near=people.find(p=>!p.handle&&p.followers>=mine&&p.followers<=Math.max(mine*4,2e4));
 return near||people.find(p=>p.followers>=mine)||people[people.length-1]||null;
}
/** Starts a rivalry (a call-out). `reason` is 'callout' (they noticed you) or 'collab' (a collab went wrong). */
export function startRival(s,reason='callout',who=null){
 const st=ensureStream(s);
 if(st.rival)return null;
 const p=who||pickRival(s);if(!p)return null;
 const line=CALLOUTS[Math.floor(liveRoll(s,'callout')*CALLOUTS.length)].replace('{name}',p.name);
 st.rival={id:p.id,name:p.name,platform:p.platform,status:'callout',since:s.week,reason,said:line};
 mail(s,p.name,`${p.name} called you out`,`${line}${REASONS[reason]?` It started ${REASONS[reason]}.`:''} Clap back, offer to make up, or let it go: it’s on the Live tab.`);
 return st.rival;
}

/** The rival as the Live tab shows it, with their followers this week. */
export function rivalView(s){
 const st=ensureStream(s),r=st.rival;
 const allies=(st.allies||[]).map(id=>person(s,id)).filter(Boolean).map(p=>({id:p.id,name:p.name,followers:p.followers}));
 if(!r)return {rival:null,allies,heat:st.heat||0,beef:st.beef||0};
 const p=person(s,r.id),mine=st.followers[r.platform];
 return {rival:{...r,followers:p?.followers||0,gap:Math.max(0,(p?.followers||0)-mine),makeUp:makeUpChance(s)},allies,heat:st.heat||0,beef:st.beef||0};
}
/** How likely they are to take a make-up collab: better the closer you are to their size. */
export function makeUpChance(s){
 const st=ensureStream(s),r=st.rival;if(!r)return 0;
 const p=person(s,r.id),mine=st.followers[r.platform]||1;
 return Math.max(.15,Math.min(.9,.3+.5*Math.min(1,mine/Math.max(1,p?.followers||1))))-(r.status==='beef'?.1:0);
}

/** Answers a rival: 'clapback', 'makeup' or 'ignore'. Returns {text, stream?}. */
export function answerRival(s,how){
 I.active(s);const st=ensureStream(s),r=st.rival||I.fail('Nobody is calling you out right now.');
 if(how==='ignore'){
  st.rival=null;st.lastRival=r.id;st.rivalCool=s.week+3;
  return {text:`You let ${r.name} talk. Some of chat wishes you’d said something.`};
 }
 if(how==='clapback'){
  if(r.status==='beef')I.fail(`You and ${r.name} are already at it.`);
  r.status='beef';r.beefFrom=s.week;st.beef=3;st.heat=Math.min(3,(st.heat||0)+1);
  return {text:`You went live and answered ${r.name} point by point. It’s a beef now: your next three streams will draw a big crowd, and things are heated.`};
 }
 if(how==='makeup'){
  I.spendEnergy(s,RIVAL_ENERGY,'do that');
  const p=person(s,r.id),yes=liveRoll(s,`makeup:${r.id}`)<makeUpChance(s);
  if(!yes){return {text:`${r.name} left your message on read. Maybe later.`};}
  // The make-up collab: their chat watches too.
  let roll=rollStream(s,{tier:followerTier(s),hype:2.2,draw:.03*Math.pow(p?.followers||0,.88)});
  roll=scaleStream(roll,{followers:1.3});
  const stream=record(s,roll,`A make-up collab with ${r.name}`,{kind:'rival'});
  st.rival=null;st.beef=0;st.rivalCool=s.week+4;
  st.allies=[...new Set([...(st.allies||[]),r.id])].slice(-3);
  stream.notes.unshift(`You and ${r.name} talked it out live. Now you’re friends, and they’ll raid you now and then.`);
  return {text:`You and ${r.name} made up on stream.`,stream};
 }
 I.fail('Clap back, make up or ignore it.');
}

// ---- dealing with trouble ----
/** Address a controversy live. Most of the time it works and the apology stream does big numbers; sometimes it makes it
 * worse. Returns {text, stream}. */
export function addressHeat(s){
 I.active(s);const st=ensureStream(s);
 if(!st.heat)I.fail('There’s nothing to apologise for right now.');
 if(st.addressed===s.week)I.fail('You already addressed it this week.');
 I.spendEnergy(s,RIVAL_ENERGY,'do that');
 st.addressed=s.week;
 const worked=liveRoll(s,'address')<.65;
 const stream=record(s,rollStream(s,{tier:followerTier(s),hype:1.8}),'Addressing it live',{kind:'rival'});
 if(worked){st.heat=0;stream.notes.unshift('You owned it, chat listened, and it’s over. The stream did huge numbers.');return {text:'You addressed it. It worked.',stream};}
 st.heat=Math.min(3,st.heat+1);
 stream.notes.unshift('It came out wrong. Now there’s a clip of the apology too.');
 return {text:'You addressed it. It made it worse.',stream};
}
/** Go dark for the week: you lose a few followers and the controversy is over. */
export function goDark(s){
 I.active(s);const st=ensureStream(s);
 if(!st.heat)I.fail('There’s nothing to hide from right now.');
 const lost=Math.round(st.followers[st.platform]*.03);
 st.followers[st.platform]-=lost;st.heat=0;
 return {text:`You went quiet and let it pass. ${fmt(lost)} people unfollowed, and nobody is talking about it now.`};
}

// ---- every week ----
/** At Next Week: a new rival might call you out, a beef plays out, you might pass your rival, and your allies raid.
 * Lines go on `result.streamNews` for the weekly report. */
export function rivalWeek(s,result){
 // `moments` say the same things as `news` with who and how much, for the weekly showcase (classic-stream-showcase.js).
 const st=ensureStream(s),news=[],moments=[],total=totalFollowers(s),room=Math.max(.03,Math.pow(Math.max(0,1-total/MARKET),1.6));
 const r=st.rival;
 if(r){
  const p=person(s,r.id),mine=st.followers[r.platform];
  if(p&&mine>=p.followers){
   const bonus=Math.round(mine*.02);st.followers[r.platform]+=bonus;
   news.push(`You passed ${r.name} on the ${PLATFORMS[r.platform].name} board. Chat is calling it: you won. +${fmt(bonus)} followers.`);
   moments.push({type:'rival-win',id:r.id,name:r.name,platform:r.platform,bonus,line:news.at(-1),subject:`You passed ${r.name}`});
   mail(s,'Going Live',`You passed ${r.name}`,`You’re ahead of ${r.name} on ${PLATFORMS[r.platform].name} now. They’ve gone quiet about you.`);
   st.rival=null;st.lastRival=r.id;st.rivalCool=s.week+3;st.beef=0;
  }else if(r.status==='beef'&&s.week-(r.beefFrom||r.since)>=6){
   news.push(`The beef with ${r.name} fizzled out. Nobody won.`);
   st.rival=null;st.lastRival=r.id;st.rivalCool=s.week+3;st.beef=0;
  }else if(r.status==='beef'&&unit(`${s.rng>>>0}:${s.week}:diss`)<.4){
   st.beef=Math.max(st.beef||0,2);
   news.push(`${r.name} dissed you again this week. Your next two streams will be packed.`);
  }
 }else if(total>=RIVAL_AT&&!(st.rivalCool>s.week)&&unit(`${s.rng>>>0}:${s.week}:rival`)<.22){
  const started=startRival(s,'callout');
  if(started){news.push(`${started.name} called you out. Answer them on the Live tab.`);moments.push({type:'callout',id:started.id,name:started.name,platform:started.platform||null,said:started.said,reason:started.reason,line:news.at(-1),subject:`${started.name} called you out`});}
 }
 // Allies raid you now and then.
 for(const id of st.allies||[]){
  if(unit(`${s.rng>>>0}:${s.week}:raid:${id}`)>=.15)continue;
  const p=person(s,id);if(!p)continue;
  const gained=Math.max(10,Math.round(p.followers*.002*room));
  st.followers[st.platform]+=gained;
  news.push(`${p.name} raided you at the end of their stream. +${fmt(gained)} followers.`);
  moments.push({type:'raid',id,name:p.name,platform:p.platform,viewers:Math.max(gained*3,Math.round(p.followers*.006)),gained,line:news.at(-1)});
 }
 if(result){result.streamNews=[...(result.streamNews||[]),...news];result.streamMoments=[...(result.streamMoments||[]),...moments];}
 return news;
}
