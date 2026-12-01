import * as Star from '../../../strategy/classic-star.js';
import {celebLook} from '../celeb-look.mjs';
import type {Appearance} from '../../character-types';
import type {Beat} from './timing';
import type {FramePlan,FrameKind} from './plans';

// Who else is in the picture: the celebrity you're out with (Drake at his birthday party, Bad Bunny on the remix, your
// partner on the yacht), drawn beside you as a still picture of them (a cached pose, PortraitCache) rather than a
// second live character. A live character is its own WebView holding the whole character file; a picture is one small
// PNG that's on disk after the first time.
const ST:any=Star;

/** Frames with nobody else in them: a post you wrote alone, a text thread, a booking photo, a billboard. */
const ALONE=new Set<FrameKind>(['x','texts','mugshot','billboard','sketch','news']);
/** Opportunities whose title names a star who isn't there: you open for Taylor Swift, Beyoncé's coach teaches you. */
const NOT_THERE=new Set(['opening-slot','vocal-coach']);
// The walk in to a carpet or a club: the partner's picture is taken from the move after it.
const WALK=29;

export type Partner={id:string;name:string;look:Appearance};

function byId(id:string|null|undefined):Partner|null{
 const c=id?ST.celebrity(id):null;
 return c?.look&&Object.keys(c.look).length?{id:c.id,name:c.name,look:celebLook(c.look) as Appearance}:null;
}
function byName(name:string|null|undefined):Partner|null{
 const c=name?ST.celebrityNamed(name):null;
 return c?byId(c.id):null;
}
/** The celebrity who is there with you for this result, if anyone. */
export function scenePartner(result:any,plan:FramePlan|null):Partner|null{
 if(!result||!plan)return null;
 // A Vice City frame names who is in it with you (vice-plans.ts): the person who brought you the job, the friend
 // you're with, or someone the scene needs (the bouncer, the tourist, the man who throws the first punch).
 if(plan.cast){
  const c=plan.cast,alt=c.alt?byName(c.alt):null;
  if(c.who==='contact')return byId(result.who?.id)||byId(result.who2?.id)||alt;
  if(c.who==='met')return byId(result.who2?.id)||byId(result.who?.id)||alt;
  if(c.who==='with')return byId(result.withId)||byName(result.with)||alt;
  return byName(c.who)||alt;
 }
 if(ALONE.has(plan.kind))return null;
 switch(result.kind){
  case 'move':return byId(result.withId)||byName(result.with);
  case 'social':return result.social==='photo'||result.social==='date'?byId(result.whoId):null;
  case 'offer':{
   if(NOT_THERE.has(result.id))return null;
   // An introduction is about the person you meet; anyone else is there only if the offer is about them (a party
   // that's theirs, their remix, their session), not when they just passed the offer on.
   if(result.who2?.id)return byId(result.who2.id);
   const who=result.who;
   return who?.id&&typeof result.title==='string'&&result.title.includes(who.name)?byId(who.id):null;
  }
  case 'action':{const m=String(result.title||'').match(/ with (.+)$/);return m?byName(m[1]):null;}
 }
 return null;
}
/** The beat the partner's picture is taken from: the move you strike in the frame, past the walk in. */
export const partnerBeat=(plan:FramePlan):Beat=>plan.beats.find(x=>x.action!==WALK)||plan.beats[0];
/** The partner's move on each of your beats: their own moves when the frame gives them (you jab, they take the hit),
 * else the one move of partnerBeat throughout. */
export function partnerBeats(plan:FramePlan):Beat[]{
 const own=plan.cast?.actions;
 if(!own?.length){const b=partnerBeat(plan);return plan.beats.map(()=>b);}
 return plan.beats.map((_,i)=>({action:own[Math.min(i,own.length-1)],talking:!!plan.cast?.talking}));
}
