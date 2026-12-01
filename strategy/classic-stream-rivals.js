// Rivals, and dealing with trouble. Once you're big enough to be noticed (5K bannermen), a hero near you in the Hall of
// Heroes can call you out. You answer back (a feud: your next deeds draw bigger, angrier crowds), offer to make peace
// (they may say yes, and then they send their bannermen your way now and then), or ignore it. Pass them in the Hall and
// it's over. (Internal names kept from Going Live: rival, beef, allies, raid.)
//
// Trouble from classic-stream.js (a scandal, `heat` 1-3) can be answered in public (it might work) or waited out by
// lying low for the week (you lose a few bannermen, and it's over).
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
 '{name} stood up in The Chameleon and called you “a sellsword who chases songs and has no sword arm.”',
 '{name} heard the tale of your last deed in a Novigrad tavern and laughed for ten straight minutes.',
 '{name} says you stole their whole way of fighting, move for move. Their bannermen agree.',
 '{name} told the whole mess hall at Castle Black that your bannermen are paid men who’d run at the first arrow.',
 '{name} said in front of the Tourney Grounds stands that you wouldn’t last a week on the road they ride.',
 '{name} sent a raven to every inn in Bree: you broke your word on a hunt, and they want it known.',
];
const REASONS={collab:'after your ride together went wrong',callout:''};
const person=(s,id)=>{const p=roster().find(x=>x.id===id);return p?{...p,followers:npcFollowers(p,s.week)}:null;};

/** The hero who'd pick a fight with you: the nearest one above you in your realm's Hall of Heroes (or below, if
 * you're at the top). Not someone who's already your ally, and not the last rival. */
export function pickRival(s){
 const st=ensureStream(s),mine=st.followers[st.platform],skip=new Set([...(st.allies||[]),st.lastRival].filter(Boolean));
 const people=roster().filter(p=>p.platform===st.platform&&!skip.has(p.id)).map(p=>({...p,followers:npcFollowers(p,s.week)})).sort((a,b)=>a.followers-b.followers);
 // A named hero within reach (up to four times your size) first; a smaller handle only when nobody is.
 const near=people.find(p=>!p.handle&&p.followers>=mine&&p.followers<=Math.max(mine*4,2e4));
 return near||people.find(p=>p.followers>=mine)||people[people.length-1]||null;
}
/** Starts a rivalry (a call-out). `reason` is 'callout' (they noticed you) or 'collab' (a ride together went wrong). */
export function startRival(s,reason='callout',who=null){
 const st=ensureStream(s);
 if(st.rival)return null;
 const p=who||pickRival(s);if(!p)return null;
 const line=CALLOUTS[Math.floor(liveRoll(s,'callout')*CALLOUTS.length)].replace('{name}',p.name);
 st.rival={id:p.id,name:p.name,platform:p.platform,status:'callout',since:s.week,reason,said:line};
 mail(s,p.name,`${p.name} called you out`,`${line}${REASONS[reason]?` It started ${REASONS[reason]}.`:''} Answer them, offer to make peace, or let it go: it’s on the Deeds tab.`);
 return st.rival;
}

/** The rival as the Deeds tab shows it, with their bannermen this week. */
export function rivalView(s){
 const st=ensureStream(s),r=st.rival;
 const allies=(st.allies||[]).map(id=>person(s,id)).filter(Boolean).map(p=>({id:p.id,name:p.name,followers:p.followers}));
 if(!r)return {rival:null,allies,heat:st.heat||0,beef:st.beef||0};
 const p=person(s,r.id),mine=st.followers[r.platform];
 return {rival:{...r,followers:p?.followers||0,gap:Math.max(0,(p?.followers||0)-mine),makeUp:makeUpChance(s)},allies,heat:st.heat||0,beef:st.beef||0};
}
/** How likely they are to make peace: better the closer you are to their size. */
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
  return {text:`You let ${r.name} talk. Some of your bannermen wish you’d said something.`};
 }
 if(how==='clapback'){
  if(r.status==='beef')I.fail(`You and ${r.name} are already at it.`);
  r.status='beef';r.beefFrom=s.week;st.beef=3;st.heat=Math.min(3,(st.heat||0)+1);
  return {text:`You stood on the steps of the Great Sept and answered ${r.name} point by point. It’s a feud now: your next three deeds will draw a big crowd, and tempers are hot.`};
 }
 if(how==='makeup'){
  I.spendEnergy(s,RIVAL_ENERGY,'do that');
  const p=person(s,r.id),yes=liveRoll(s,`makeup:${r.id}`)<makeUpChance(s);
  if(!yes){return {text:`${r.name} read your letter and sent no reply. Maybe later.`};}
  // Making peace: their bannermen watch too.
  let roll=rollStream(s,{tier:followerTier(s),hype:2.2,draw:.03*Math.pow(p?.followers||0,.88)});
  roll=scaleStream(roll,{followers:1.3});
  const stream=record(s,roll,`Making peace with ${r.name}`,{kind:'rival'});
  st.rival=null;st.beef=0;st.rivalCool=s.week+4;
  st.allies=[...new Set([...(st.allies||[]),r.id])].slice(-3);
  stream.notes.unshift(`You and ${r.name} shared a cup in front of everyone and talked it out. Now you’re friends, and they’ll send their bannermen your way now and then.`);
  return {text:`You and ${r.name} made peace in front of the crowd.`,stream};
 }
 I.fail('Answer back, make peace or ignore it.');
}

// ---- dealing with trouble ----
/** Answer a scandal in public. Most of the time it works and the apology draws a huge crowd; sometimes it makes it
 * worse. Returns {text, stream}. */
export function addressHeat(s){
 I.active(s);const st=ensureStream(s);
 if(!st.heat)I.fail('There’s nothing to apologise for right now.');
 if(st.addressed===s.week)I.fail('You already addressed it this week.');
 I.spendEnergy(s,RIVAL_ENERGY,'do that');
 st.addressed=s.week;
 const worked=liveRoll(s,'address')<.65;
 const stream=record(s,rollStream(s,{tier:followerTier(s),hype:1.8}),'Answering the scandal in Hierarch Square',{kind:'rival'});
 if(worked){st.heat=0;stream.notes.unshift('You stood in Hierarch Square and owned it, the crowd listened, and it’s over. Half of Novigrad came to hear you.');return {text:'You answered for it in public. It worked.',stream};}
 st.heat=Math.min(3,st.heat+1);
 stream.notes.unshift('It came out wrong. Now the bards have a song about the apology too.');
 return {text:'You answered for it in public. It made it worse.',stream};
}
/** Lie low for the week: you lose a few bannermen and the scandal is over. */
export function goDark(s){
 I.active(s);const st=ensureStream(s);
 if(!st.heat)I.fail('There’s nothing to hide from right now.');
 const lost=Math.round(st.followers[st.platform]*.03);
 st.followers[st.platform]-=lost;st.heat=0;
 return {text:`You kept to your room at the Pony and let it pass. ${fmt(lost)} bannermen rode off, and nobody is talking about it now.`};
}

// ---- every week ----
/** At Next Week: a new rival might call you out, a feud plays out, you might pass your rival, and your allies send help.
 * Lines go on `result.streamNews` for the weekly report. */
export function rivalWeek(s,result){
 // `moments` say the same things as `news` with who and how much, for the weekly showcase (classic-stream-showcase.js).
 const st=ensureStream(s),news=[],moments=[],total=totalFollowers(s),room=Math.max(.03,Math.pow(Math.max(0,1-total/MARKET),1.6));
 const r=st.rival;
 if(r){
  const p=person(s,r.id),mine=st.followers[r.platform];
  if(p&&mine>=p.followers){
   const bonus=Math.round(mine*.02);st.followers[r.platform]+=bonus;
   news.push(`You passed ${r.name} in the ${PLATFORMS[r.platform].name} Hall of Heroes. Every tavern is calling it: you won. ${fmt(bonus)} more bannermen rode in.`);
   moments.push({type:'rival-win',id:r.id,name:r.name,platform:r.platform,bonus,line:news.at(-1),subject:`You passed ${r.name}`});
   mail(s,'The Hall of Heroes',`You passed ${r.name}`,`You’re ahead of ${r.name} in the ${PLATFORMS[r.platform].name} Hall of Heroes now. They’ve gone quiet about you.`);
   st.rival=null;st.lastRival=r.id;st.rivalCool=s.week+3;st.beef=0;
  }else if(r.status==='beef'&&s.week-(r.beefFrom||r.since)>=6){
   news.push(`The feud with ${r.name} fizzled out. Nobody won.`);
   st.rival=null;st.lastRival=r.id;st.rivalCool=s.week+3;st.beef=0;
  }else if(r.status==='beef'&&unit(`${s.rng>>>0}:${s.week}:diss`)<.4){
   st.beef=Math.max(st.beef||0,2);
   news.push(`${r.name} insulted you again this week. Your next two deeds will be packed.`);
  }
 }else if(total>=RIVAL_AT&&!(st.rivalCool>s.week)&&unit(`${s.rng>>>0}:${s.week}:rival`)<.22){
  const started=startRival(s,'callout');
  if(started){news.push(`${started.name} called you out. Answer them on the Deeds tab.`);moments.push({type:'callout',id:started.id,name:started.name,platform:started.platform||null,said:started.said,reason:started.reason,line:news.at(-1),subject:`${started.name} called you out`});}
 }
 // Allies send their bannermen your way now and then.
 for(const id of st.allies||[]){
  if(unit(`${s.rng>>>0}:${s.week}:raid:${id}`)>=.15)continue;
  const p=person(s,id);if(!p)continue;
  const gained=Math.max(10,Math.round(p.followers*.002*room));
  st.followers[st.platform]+=gained;
  news.push(`${p.name} sent their bannermen to cheer your last deed. ${fmt(gained)} of them stayed under your banner.`);
  moments.push({type:'raid',id,name:p.name,platform:p.platform,viewers:Math.max(gained*3,Math.round(p.followers*.006)),gained,line:news.at(-1)});
 }
 if(result){result.streamNews=[...(result.streamNews||[]),...news];result.streamMoments=[...(result.streamMoments||[]),...moments];}
 return news;
}
