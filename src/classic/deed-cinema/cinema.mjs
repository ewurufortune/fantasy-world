// Turns a deed's casting (casting.mjs) and its template (templates.mjs) into one timeline the scene player
// (DeedCinema.tsx) runs: who plays which move when, where the camera goes, which particles and sounds fire, the cards.
import {TEMPLATES,GAP} from './templates.mjs';
import {CASTING,LOCALS} from './casting.mjs';
import {storyActionSeconds} from '../../character.mjs';

/** The gap in rig units turned into LocationScene's spacing (1 is the usual 180 world units at a 0.6 seat). */
export const stretchFor=gap=>+(gap*0.66*0.6/180).toFixed(3);
const sides={face:{maya:'right',jordan:'left'},side:{maya:'right',jordan:'right'},behind:{maya:'right',jordan:'right'}};
/** Rooms with their own crowd drawn in (stands, the square, the feast hall): only there do petals come down on you. */
export const CROWD_ROOMS=new Set(['sl-arsht','fw-royalbox','fw-procession','fw-keepsteps','fw-market','fw-feasthall']);
const CROWD_SOUNDS=new Set(['sfx-cheer','sfx-applause']);
/** The rig's state machine blends ~0.1 s into each move and out of a move that ends; a playStoryAction trigger fired
 *  during either blend is dropped, so the actor would stand still through the beat. CUE_BLEND is that blend with margin. */
export const CUE_BLEND=120;
/** Moves that reach toward the other actor at head height (arms out, explaining, pointing, pleading, cheering, a wobble).
 *  Whoever makes one stands a step behind the other for that beat, so the arm passes behind them, never across a face. */
export const WIDE=new Set([6,7,11,21,42,58,61]);
/** Moves with something in your hands for them to see: the purse, bread, candle, notice, wand, tankard, drumstick, map,
 *  quill, hammer, lantern and lute. */
const HELD=new Set([75,76,77,78,79,80,81,82,83,84,87,90,91,92,93,94,96]);
/** How long after a beat starts you come forward again: the outstretched arm is back by then. */
const FORWARD_AFTER=350;
const moveEnd=(cue)=>{const s=storyActionSeconds[cue.move];return s==null?null:cue.t+Math.round(s*1000);};
/** Moves each actor's cue out of the blend after their previous cue: to just before a finished move's end when that is
 *  closest (the move is cut 20 ms short), otherwise to just after the blend. Never more than CUE_BLEND ms. */
export function settleCues(timeline){
 for(const who of ['you','them']){let prev=null;
  for(const cue of timeline.filter(e=>e.type==='cue'&&e.who===who)){
   if(prev){const end=moveEnd(prev),earliest=prev.t+CUE_BLEND;
    if(end!=null&&cue.t>=end-20&&cue.t<end+CUE_BLEND){const before=end-20;
     cue.t=before>=earliest&&cue.t-before<=end+CUE_BLEND-cue.t?before:end+CUE_BLEND;}
    if(cue.t<earliest)cue.t=earliest;}
   prev=cue;}}
 return timeline.sort((a,b)=>a.t-b.t);
}

/** The partner: a celebrity id, or a named local with a seeded look. */
export function partnerOf(c,withId){
 if(c.who==='@with')return withId?{celeb:withId,role:c.role}:{celeb:c.alt,role:null};
 if(c.who.startsWith('local:')){const local=LOCALS[c.who.slice(6)];return {local,role:c.role,name:local.name};}
 return {celeb:c.who,role:c.role};
}

/**
 * The scene for a deed, or null when it has none.
 * @param {string} id the deed (strategy/classic-cities.js, classic-data/vice-city.js)
 * @param {{withId?:string|null}} [opts] the friend or partner who came along, for '@with' deeds
 */
export function deedScene(id,{withId=null}={}){
 const c=CASTING[id];if(!c)return null;
 const make=TEMPLATES[c.t];if(!make)throw Error(`${id}: no template ${c.t}`);
 const beats=make(c),layout=c.layout??'face';
 const side=layout!=='face';
 const base=side?GAP.side:(beats.find(b=>b.gap)?.gap??GAP.talk);
 const timeline=[],set=[];let t=0,gap=base,front=null,front0='you';
 const add=(at,e)=>timeline.push({...e,t:Math.round(at)});
 for(const b of beats){
  if(b.title)add(t,{type:'title'});
  if(b.strip!=null)add(t+b.strip,{type:'strip'});
  add(t,{type:'talk',who:b.talk??null});
  if(!side&&b.gap&&b.gap!==gap){gap=b.gap;add(t,{type:'gap',gap,ms:380});}
  for(const who of ['you','them']){const q=b[who];if(q)add(t+(q.at??0),{type:'cue',who,move:q.move,...(q.sword!==undefined?{sword:q.sword}:{})});}
  // You are drawn in front (your hands, purse and tankard stay in view), except while your reach would cross their face:
  // you step behind as the move starts, and come forward again for the next thing in your hands, once the arm is back.
  const wide=w=>WIDE.has(b[w]?.move),held=HELD.has(b.you?.move);
  const next=wide('you')&&!wide('them')?'them':held||(wide('them')&&!wide('you'))?'you':front??'you';
  if(front===null)front0=next;else if(next!==front)add(t+(next==='you'?FORWARD_AFTER:0),{type:'front',who:next});front=next;
  if(b.cam)add(t+(b.cam.at??0),{type:'cam',shot:b.cam.shot??'establish',dur:b.cam.dur??600,ease:b.cam.ease??'decel',zoom:b.cam.zoom,tilt:b.cam.tilt??0,
   on:b.cam.on,drift:b.cam.drift??.03,low:!!b.cam.low,who:b.cam.who,rest:Math.max(0,b.ms-(b.cam.at??0)-(b.cam.dur??600))});
  // Petals are thrown by a crowd you can see; cheering and applause need people there (casting's `crowd`).
  for(const f of b.fx??[])if(f.kind!=='petals'||(c.crowd&&CROWD_ROOMS.has(c.room)))add(t+f.t,{type:'fx',...f});
  for(const [name,at] of b.sfx??[])if(c.crowd||!CROWD_SOUNDS.has(name))add(t+at,{type:'sfx',name});
  for(const p of b.set??[])set.push(p);
  if(b.hit)add(t+b.hit.t,{type:'hit',...b.hit});
  if(b.fade)add(t+b.fade.t,{type:'fade',ms:b.fade.ms});
  t+=b.ms;
 }
 add(t,{type:'end'});
 settleCues(timeline);
 return {id,template:c.t,room:c.room,set,front:front0,layout,facing:sides[layout],swap:layout==='behind',gap:base,spacing:stretchFor(base),ms:t,
  where:c.where,says:c.says,extras:c.extras??[],partner:partnerOf(c,withId),timeline,crowd:!!c.crowd};
}
export const hasDeedScene=id=>!!CASTING[id];
