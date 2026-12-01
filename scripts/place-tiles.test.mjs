// Every place action tile has its own picture (src/classic/places/tile-shots.ts).
// Run: node --experimental-strip-types --test scripts/place-tiles.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {STAR} from '../strategy/classic-data/star.js';
import {CITY_MOVES} from '../strategy/classic-cities.js';
import {NEW_EVENT_MOVES,RETIRED_MOVES} from '../strategy/classic-event.js';
import {NEW_PROMO_MOVES} from '../strategy/classic-promo-moves.js';
import {TILE_SHOTS} from '../src/classic/places/tile-shots.ts';
import {STREAM_CITIES} from '../strategy/stream-cities/index.js';
import {existsSync} from 'node:fs';

const moves=[...STAR.moves,...NEW_EVENT_MOVES,...NEW_PROMO_MOVES,...CITY_MOVES].filter(m=>!RETIRED_MOVES.has(m.id));
const rooms=new Set([...readFileSync(new URL('../src/location-assets.ts',import.meta.url),'utf8').match(/^export type LocationId = (.*);$/m)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]));
// Streamer cities register their own rooms (src/classic/cities/stream.ts): rendered ones count once their layers exist.
for(const c of STREAM_CITIES)for(const p of c.unique)if(existsSync(new URL(`../assets/scene/locations/${p.room}/layer-0.webp`,import.meta.url)))rooms.add(p.room);
const npcPoses=readFileSync(new URL('../src/classic/vice/crew-faces.ts',import.meta.url),'utf8');
// A silhouette, or a Vice City NPC's colour cut-out ('npc:<id>:hip|hips') that src/classic/vice/crew-faces.ts has.
const knownPerson=who=>{
 if(/^(stand-[0-4]|clap-[01]|film-[01]|cheer-[01])$/.test(who))return true;
 const m=who.match(/^npc:([a-z0-9-]+):(hips?)$/);
 return !!m&&new RegExp(`"${m[1]}":\\{[^\\n]*\\b${m[2]}:require`).test(npcPoses);
};
// Streamer Life's cities bring rooms of their own (src/classic/cities/<city>-rooms.ts or <city>-art.ts, registered at load by stream.ts).
const cityRooms=readdirSync(new URL('../src/classic/cities/',import.meta.url)).filter(f=>f.endsWith('-rooms.ts')||f.endsWith('-art.ts'))
 .map(f=>readFileSync(new URL(`../src/classic/cities/${f}`,import.meta.url),'utf8'));
for(const src of cityRooms)for(const [,id] of src.matchAll(/^ '(sl-[a-z0-9-]+)':\[/gm))rooms.add(id);
const layers=(readFileSync(new URL('../src/location-assets.ts',import.meta.url),'utf8')+cityRooms.join('\n')).replace(/\\u([0-9a-f]{4})/g,(_,h)=>String.fromCharCode(parseInt(h,16)));

/** What makes two pictures look the same: the room, the move, what you hold, sitting, the framing and where you stand. */
function look(t){
 const spot=t.room==='concert'||t.seated?'':`${Math.round((t.spot?.x??960)/150)}:${Math.round((t.spot?.feet??1010)/40)}`;
 return [t.room,t.pose.action,t.pose.musicMode||0,t.seated?'sit':'stand',t.frame||'full',spot].join('|');
}

test('every place action has a tile shot', ()=>{
 const missing=moves.filter(m=>!TILE_SHOTS[m.id]).map(m=>m.id);
 assert.deepEqual(missing,[]);
});

test('tile shots only use rooms that exist', ()=>{
 for(const [id,t] of Object.entries(TILE_SHOTS)){
  if(t.room==='concert'||t.room==='@home')continue;
  assert.ok(rooms.has(t.room),`${id}: unknown room ${t.room}`);
  for(const [who] of t.people||[])assert.ok(knownPerson(who),`${id}: unknown person ${who}`);
  for(const name of [...(t.hide||[]),...(t.front||[])])assert.ok(layers.includes(`"${name}"`),`${id}: unknown layer ${name}`);
 }
});

test('no two tiles at a place share a picture', ()=>{
 const byPlace={};
 for(const m of moves)(byPlace[m.place]??=[]).push(m.id);
 for(const [place,ids] of Object.entries(byPlace)){
  const seen=new Map();
  for(const id of ids){const k=look(TILE_SHOTS[id]);assert.ok(!seen.has(k),`${place}: ${id} looks like ${seen.get(k)} (${k})`);seen.set(k,id);}
  // No pose is repeated more than twice at a place.
  const poses={};for(const id of ids){const p=TILE_SHOTS[id].pose;const k=`${p.action}/${p.musicMode||0}`;poses[k]=(poses[k]||0)+1;}
  for(const [k,n] of Object.entries(poses))assert.ok(n<=2,`${place}: pose ${k} used ${n} times`);
 }
});

test('places with many actions spread them over more than one room', ()=>{
 const byPlace={};
 // Off-camera actions (strategy/stream-offcam.js) take whichever room the place's streams use, so they don't count.
 const streamed=moves.filter(m=>!m.offStream);
 for(const m of streamed)(byPlace[m.place]??=new Set()).add(TILE_SHOTS[m.id].room);
 for(const [place,set] of Object.entries(byPlace)){
  const n=streamed.filter(m=>m.place===place).length;
  if(n>=6)assert.ok(set.size>=2,`${place}: ${n} tiles in one room`);
 }
});

test('every hit-back has its own picture, unlike the action tiles where it happens', async()=>{
 const {DRAMA}=await import('../strategy/classic-data/drama.js');
 const {CLAP_SHOTS}=await import('../src/classic/places/tile-shots.ts');
 for(const c of DRAMA.clapbacks){
  const t=CLAP_SHOTS[c.id];assert.ok(t,`${c.id}: no hit-back picture`);
  if(t.room!=='concert'&&t.room!=='@home')assert.ok(rooms.has(t.room),`${c.id}: unknown room ${t.room}`);
  for(const name of [...(t.hide||[]),...(t.front||[])])assert.ok(layers.includes(`"${name}"`),`${c.id}: unknown layer ${name}`);
  const k=look(t);
  for(const m of moves.filter(m=>m.place===c.place))assert.notEqual(look(TILE_SHOTS[m.id]),k,`${c.id} looks like ${m.id}`);
  for(const o of DRAMA.clapbacks.filter(o=>o.place===c.place&&o.id!==c.id))assert.notEqual(look(CLAP_SHOTS[o.id]),k,`${c.id} looks like ${o.id}`);
 }
});
