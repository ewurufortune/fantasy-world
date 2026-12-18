// Turns a deed's casting (casting.mjs) and its template (templates.mjs) into one timeline the scene player
// (DeedCinema.tsx) runs: who plays which move when, where the camera goes, which particles and sounds fire, the cards.
import {TEMPLATES,GAP} from './templates.mjs';
import {CASTING,LOCALS} from './casting.mjs';

/** The gap in rig units turned into LocationScene's spacing (1 is the usual 180 world units at a 0.6 seat). */
export const stretchFor=gap=>+(gap*0.66*0.6/180).toFixed(3);
const sides={face:{maya:'right',jordan:'left'},side:{maya:'right',jordan:'right'},behind:{maya:'right',jordan:'right'}};
/** Rooms with their own crowd drawn in (stands, the square, the feast hall): only there do petals come down on you. */
export const CROWD_ROOMS=new Set(['sl-arsht','fw-royalbox','fw-procession','fw-keepsteps','fw-market','fw-feasthall']);
const CROWD_SOUNDS=new Set(['sfx-cheer','sfx-applause']);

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
 const timeline=[],set=[];let t=0,gap=base;
 const add=(at,e)=>timeline.push({...e,t:Math.round(at)});
 for(const b of beats){
  if(b.title)add(t,{type:'title'});
  if(b.strip!=null)add(t+b.strip,{type:'strip'});
  add(t,{type:'talk',who:b.talk??null});
  if(!side&&b.gap&&b.gap!==gap){gap=b.gap;add(t,{type:'gap',gap,ms:380});}
  for(const who of ['you','them']){const q=b[who];if(q)add(t+(q.at??0),{type:'cue',who,move:q.move,...(q.sword!==undefined?{sword:q.sword}:{})});}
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
 timeline.sort((a,b)=>a.t-b.t);
 return {id,template:c.t,room:c.room,set,layout,facing:sides[layout],swap:layout==='behind',gap:base,spacing:stretchFor(base),ms:t,
  where:c.where,says:c.says,extras:c.extras??[],partner:partnerOf(c,withId),timeline,crowd:!!c.crowd};
}
export const hasDeedScene=id=>!!CASTING[id];
