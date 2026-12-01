import {activityFor} from '../stream-activities.mjs';
import {place as placeInfo} from '../../../strategy/classic-star.js';

// Streamer Life off camera (strategy/stream-offcam.js): nothing went out live, so most of these play plainly, in the
// place's own scene. Now and then you see the other side of it: the group chat noticing you've gone quiet, or a
// Close Friends story only your people can see. Never a clip or a fan page: nobody filmed it.
// All words are they/them: the player can be anyone.

type Kind='rest'|'practice'|'people'|'treat'|'scout';
type Thread={from:string;lines:string[]};

/** How often an off-camera action shows a frame at all. The rest play plainly. */
export const OFFCAM_FRAMED=.4;

const DAY_ONES='day ones 🫶',FAMILY='Family 🏠',MANAGER='Manager';
const TEXTS:Record<Kind,Thread[]>={
 rest:[
  {from:DAY_ONES,lines:['them: no stream today??','them: are you ok','me: phone’s been off all day','me: best day i’ve had in months','them: proud of you fr']},
  {from:FAMILY,lines:['them: you looked tired on the last stream','me: taking today off. no camera','them: good. eat something green','me: 😂 yes']},
  {from:MANAGER,lines:['them: chat’s asking where you are','me: tell them i’m touching grass','them: lmao. ok. enjoy it','them: back tomorrow?','me: back tomorrow']},
 ],
 practice:[
  {from:MANAGER,lines:['them: no stream today?','me: learning something. off camera','them: love that','me: you’ll see it next week','them: can’t wait']},
  {from:DAY_ONES,lines:['them: where are you','me: practising','me: i’m terrible at it','them: perfect. that’s how it starts']},
 ],
 people:[
  {from:DAY_ONES,lines:['them: today was so good','them: you didn’t check your phone once','me: i know 😭','them: same time next week?','me: same time next week']},
  {from:FAMILY,lines:['them: so good to see you properly','them: you looked happy','me: i was','them: come home more ❤️']},
 ],
 treat:[
  {from:DAY_ONES,lines:['them: is that a day OFF','me: no camera, no haul','me: just for me','them: who are you and what have you done with our friend']},
 ],
 scout:[
  {from:MANAGER,lines:['me: ok. i’ve got it','me: the idea for the next big stream','them: tell me','me: not over text. it’s too good','them: calling you now']},
  {from:DAY_ONES,lines:['me: i figured out the next big stream','them: 👀','them: is it legal','me: mostly','them: i’m in']},
 ],
};
// A Close Friends story: green ring, a handful of people, nobody's clipping it.
const CLOSE_CAPTIONS=['phone off era 💚','no stream today. just this','best day in months','{place} without a camera hits different','not content. just a nice day'];
const CLOSE_COMMENTS=['who is this rested person','finally a day off 😭','save me some','you deserve this','wait where is this','look at you not working'];
const CLOSE_KINDS=new Set<Kind>(['rest','people','treat']);

let last='';
// Previews only (StreamFramePreview ?angle=texts|close|plain): pins how the next off-camera action plays.
let pinned:''|'texts'|'close'|'plain'='';
export function pinOffcam(a:string|null){pinned=(a==='texts'||a==='close'||a==='plain')?a:'';}
const pick=<T,>(list:T[],r:()=>number)=>list[Math.floor(r()*list.length)%list.length];

/** The frame an off-camera action plays in, or null to play plainly. `rng` is for tests. */
export function offcamSpec(result:any,rng:()=>number=Math.random):any{
 if(result?.kind!=='move'||!result.offcam)return null;
 // Fantasy World: quiet hours play plainly (no phone texts or stories in the Realms).
 if(!pinned)return null;
 if(pinned==='plain'||(!pinned&&rng()>=OFFCAM_FRAMED))return null;
 const kind=(result.offcam.kind||'rest') as Kind;
 const story=pinned?pinned==='close':CLOSE_KINDS.has(kind)&&(last==='texts'||rng()<.5);
 last=story?'story':'texts';
 if(!story){const t=pick(TEXTS[kind]||TEXTS.rest,rng);return {kind:'texts',from:t.from,lines:t.lines,steady:true};}
 const where=result.place==='home'?'home':placeInfo(result.place)?.name||'this place';
 const a=activityFor(result.id) as any;
 // A friend films you mid-whatever: your own phone stays away.
 const action=a?(a.still??a.combo[0]):1;
 const comments=[...CLOSE_COMMENTS].sort(()=>rng()-.5).slice(0,3);
 return {kind:'igStory',variant:'close',beats:[{action,seconds:2.6},{action:a?.combo?.[1]??2,seconds:1.6}],
  caption:pick(CLOSE_CAPTIONS,rng).replace('{place}',where),tag:result.place==='home'?undefined:where,comments,steady:true};
}
