import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CITY_MOVES} from '../strategy/classic-cities.js';
import {VICE_MOVES} from '../strategy/classic-data/vice-city.js';
import {celebrity} from '../strategy/classic-star.js';
import {actions,storyActionSeconds,toRiveAppearance,defaultAppearance,SWORD_IN_HAND,SWORD_FIST} from '../src/character.mjs';
import {CASTING,LOCALS} from '../src/classic/deed-cinema/casting.mjs';
import {TEMPLATES,M} from '../src/classic/deed-cinema/templates.mjs';
import {deedScene,CROWD_ROOMS,CUE_BLEND} from '../src/classic/deed-cinema/cinema.mjs';
import {isMedieval} from '../src/realm-rooms.mjs';
import {load} from './rive-moves/patch.mjs';
import {tname,str} from './rive-moves/riv.mjs';
import {DEED_PROPS,DEED_MOVES} from './rive-moves/deeds.mjs';
import {SCENE_PROPS} from './rive-moves/scene.mjs';

// The deed scenes (src/classic/deed-cinema): every Realms deed plays as a short scene with a named partner, in a room that
// fits it, and nothing in it acts on something that isn't there.
const ids=Object.keys(CASTING);
const audio=fs.readFileSync(new URL('../src/audio-assets.ts',import.meta.url),'utf8');
const fxSrc=fs.readFileSync(new URL('../src/classic/deed-cinema/DeedFX.tsx',import.meta.url),'utf8');
const assets=fs.readFileSync(new URL('../src/location-assets.ts',import.meta.url),'utf8');
const realmPrefixes=new Set(ids.filter(id=>!id.startsWith('vc.')).map(id=>id.split('.')[0]));

test('every Realms deed and every Realms event deed has a scene',()=>{
 const missing=[...CITY_MOVES.filter(m=>realmPrefixes.has(m.id.split('.')[0])),...VICE_MOVES].map(m=>m.id).filter(id=>!CASTING[id]);
 assert.deepEqual(missing,[]);
 assert.ok(ids.length>=110);
});

test('no move is cued while the rig is still blending, so every cue plays',()=>{
 // The state machine drops a trigger fired within ~0.1 s of the actor's previous cue, or of a finished move's end.
 for(const id of ids){const s=deedScene(id);
  for(const who of ['you','them']){const cues=s.timeline.filter(e=>e.type==='cue'&&e.who===who);
   cues.slice(1).forEach((cue,i)=>{const prev=cues[i],sec=storyActionSeconds[prev.move],end=sec==null?null:prev.t+Math.round(sec*1000);
    assert.ok(cue.t-prev.t>=CUE_BLEND,`${id}: ${who} cued ${cue.t-prev.t} ms after their last move`);
    assert.ok(end==null||cue.t<end-15||cue.t>=end+CUE_BLEND,`${id}: ${who} cued ${cue.t-end} ms after move ${prev.move} ends`);});}}
});

test('no scene plays a move whose blend breaks the body, and the stage bow is not the longbow',()=>{
 // The Greeting wave (14), Dismissive wave (8) and Large shrug (5) flip an arm's scale, so the blend into them or out of
 // them part-way folds the arm into a stick.
 const flips=new Set([5,8,14]);
 for(const id of ids)for(const e of deedScene(id).timeline.filter(e=>e.type==='cue'))assert.ok(!flips.has(e.move),`${id}: ${actions[e.move]}`);
 assert.equal(actions[M.bow],'Stage bow');
 assert.equal(actions[M.longbow],'Draw and loose');
 const src=fs.readFileSync(new URL('../src/classic/deed-cinema/templates.mjs',import.meta.url),'utf8');
 const keys=src.slice(src.indexOf('export const M={'),src.indexOf('};',src.indexOf('export const M={'))).match(/([A-Za-z]+):\d+/g).map(k=>k.split(':')[0]);
 assert.deepEqual(keys.filter((k,i)=>keys.indexOf(k)!==i),[],'a move name used twice in M');
});

test('cheering only where people are drawn, and no blade is held on someone handing you something',()=>{
 // Rooms with people painted in (stands, the square, halls, taverns, the yard, the deck): elsewhere nobody is there to cheer.
 const people=new Set([...CROWD_ROOMS,'fw-winterfell','fw-kaermorhen','fw-castleblack','fw-godswood','fw-hobbiton','fw-bree',
  'fw-hogwarts','fw-novigrad','sl-yacht','sl-club']);
 const handovers=new Set([75,76,77,78,79,80,91,92,93,94]);
 for(const id of ids){const c=CASTING[id],s=deedScene(id);
  if(c.crowd)assert.ok(people.has(c.room),`${id}: a crowd cheers in ${c.room}, where nobody is drawn`);
  const armed={you:false,them:false};
  for(const e of s.timeline.filter(e=>e.type==='cue')){
   if(e.sword!==undefined)armed[e.who]=e.sword;
   if(handovers.has(e.move))assert.ok(!armed.you&&!armed.them,`${id}: a sword is drawn during the handover at ${e.t} ms`);}}
});

test('each scene runs three and a half to seven and a half seconds, with moves the rig has',()=>{
 for(const id of ids){
  const s=deedScene(id);
  assert.ok(TEMPLATES[CASTING[id].t],`${id}: template ${CASTING[id].t}`);
  assert.ok(s.ms>=3400&&s.ms<=7500,`${id}: ${s.ms} ms`);
  assert.equal(s.timeline.at(-1).type,'end');
  for(const e of s.timeline.filter(e=>e.type==='cue')){
   assert.ok(Number.isInteger(e.move)&&e.move>0&&e.move<actions.length,`${id}: move ${e.move}`);
   assert.ok(!/not made yet/.test(actions[e.move]),`${id}: ${actions[e.move]}`);
  }
 }
 assert.equal(storyActionSeconds.length,actions.length);
});

test('every sound is a scene sound and every particle is one DeedFX draws',()=>{
 for(const id of ids){
  const s=deedScene(id);
  for(const e of s.timeline.filter(e=>e.type==='sfx'))assert.ok(audio.includes(`'${e.name}'`),`${id}: sound ${e.name}`);
  for(const e of s.timeline.filter(e=>e.type==='fx'))assert.ok(fxSrc.includes(`case '${e.kind}'`),`${id}: particle ${e.kind}`);
 }
});

test('flashes are at least half a second apart',()=>{
 for(const id of ids){
  const flashes=deedScene(id).timeline.filter(e=>e.type==='hit'&&e.flash).map(e=>e.t);
  for(let i=1;i<flashes.length;i++)assert.ok(flashes[i]-flashes[i-1]>=500,`${id}: flashes at ${flashes}`);
 }
});

test('every partner is a named person with a look, and says something in full sentences',()=>{
 for(const id of ids){
  const c=CASTING[id],s=deedScene(id);
  const p=s.partner;
  if(p.local)assert.ok(LOCALS[c.who.slice(6)]?.name);
  else{const who=celebrity(p.celeb);assert.ok(who?.name,`${id}: ${p.celeb}`);assert.ok(who.look&&Object.keys(who.look).length,`${id}: ${p.celeb} has no look`);}
  for(const extra of s.extras)assert.ok(celebrity(extra)?.look,`${id}: onlooker ${extra}`);
  assert.ok(c.says&&/[.!?]$/.test(c.says)&&c.says.split(' ').length>=8,`${id}: says`);
  assert.ok(c.where&&!/\b(somebody|a cable show|some guy|some place)\b/i.test(c.where+' '+c.says),`${id}: vague`);
 }
});

test('the scenes stay clear of gambling, betting and money advice (App Review)',()=>{
 const text=JSON.stringify(CASTING);
 assert.doesNotMatch(text,/gambl|\bbet\b|betting|wager|casino|lotter|dice|high.roller|invest|crypto/i);
});

test('each deed plays in a medieval room that fits it, never with water drawn over it',()=>{
 const outdoors=new Set(['fw-kingslanding','fw-minastirith','fw-rivendell','fw-novigrad','fw-kaermorhen','fw-lanternwaste','fw-mountdoom','fw-godswood','sl-arsht','fw-royalbox','fw-market','sl-yacht']);
 const yards=new Set(['fw-kaermorhen','sl-arsht','fw-keepsteps','fw-royalbox','fw-lanternwaste','fw-godswood']);
 for(const id of ids){
  const c=CASTING[id],s=deedScene(id);
  assert.ok(c.room&&isMedieval(c.room)&&assets.includes(`"${c.room}":[{`),`${id}: room ${c.room}`);
  // Sword fights, the quintain and archery happen in a yard, on the lists or out in the open, not in a hall.
  if(['duel','quintain','archery','tourney','skirmish'].includes(c.t))assert.ok(yards.has(c.room)||outdoors.has(c.room),`${id}: ${c.t} in ${c.room}`);
  // Sailing is on the ship, the snow is in the Lantern Waste, the forge has its anvil.
  if(c.t==='sail')assert.equal(c.room,'sl-yacht',id);
  if(c.t==='snowball')assert.equal(c.room,'fw-lanternwaste',id);
  if(c.t==='smith')assert.ok(s.set.some(p=>p.prop==='anvil'),`${id}: no anvil`);
  if(c.t==='quintain'||c.t==='archery')assert.ok(s.set.some(p=>p.prop==='dummy'),`${id}: nothing to hit`);
  if(c.t==='game')assert.ok(s.set.some(p=>p.prop==='table'),`${id}: no table`);
  // Fireworks and sky-wide effects only where there's sky; snow only in the snow.
  for(const e of s.timeline.filter(e=>e.type==='fx')){
   if(e.kind==='fireworks'&&c.t!=='tricks')assert.ok(outdoors.has(c.room),`${id}: fireworks indoors in ${c.room}`);
   if(e.kind==='flakes'||e.kind==='snow')assert.equal(c.room,'fw-lanternwaste',id);
   if(e.kind==='petals')assert.ok(c.crowd&&CROWD_ROOMS.has(c.room),`${id}: petals with nobody to throw them`);
  }
  for(const e of s.timeline.filter(e=>e.type==='sfx'&&/cheer|applause/.test(e.name)))assert.ok(c.crowd,`${id}: a crowd sound with no crowd`);
 }
});

test('no sword strike lands on thin air: every cut meets a blade, a pell or a body',()=>{
 for(const id of ids){
  const c=CASTING[id],s=deedScene(id);
  const strikes=s.timeline.filter(e=>e.type==='cue'&&[71,73].includes(e.move));
  if(!strikes.length)continue;
  const parried=s.timeline.some(e=>e.type==='cue'&&e.move===72),pell=s.set.some(p=>p.prop==='dummy'),bothStrike=c.t==='tourney';
  assert.ok(parried||pell||bothStrike,`${id}: ${c.t} swings at nothing`);
 }
});

test('every prop held in the hand is drawn under it, so the fingers close over the handle',()=>{
 // A DrawTarget's placement 0 draws its owner over the hand's picture: the purse, the tankard or the hammer then
 // floats in front of the palm instead of sitting in it (Fortune, December 2026).
 // A prop's draw rule hangs off its own node ('@i'); the sword's off the rig's node (a number), checked below.
 const named=list=>list.filter(o=>o.type==='DrawRules'&&typeof o.props.find(([k])=>k===5)[1]==='string').map(o=>list[+o.props.find(([k])=>k===5)[1].slice(1)].props.find(([k])=>k===4)[1]);
 const held=new Set([...named(DEED_PROPS),...named(SCENE_PROPS)]);
 assert.ok(held.size>=18);
 const {r,buf,P,comp}=load(new URL('../assets/character/episodes.riv',import.meta.url).pathname);
 const at=id=>r.objects[comp[id]],seen=new Set();
 for(const i of comp){const t=r.objects[i];if(tname(t.type)!=='DrawTarget')continue;
  const owner=at(P(at(P(t,5)),5)),name=P(owner,4)?str(buf,P(owner,4)):'';
  if(!held.has(name))continue;seen.add(name);
  assert.equal(P(t,120)??0,1,`${name} is drawn over the hand`);
 }
 assert.deepEqual([...held].filter(n=>!seen.has(n)),[],'held props missing from the rig');
 // The rig's own longsword (node 4111) too.
 const swordRule=comp.map(i=>r.objects[i]).find(o=>tname(o.type)==='DrawRules'&&P(o,5)===4111);
 assert.ok(swordRule,'the sword has no draw rule');
 const targets=comp.map((i,id)=>[id,r.objects[i]]).filter(([,o])=>tname(o.type)==='DrawTarget'&&r.objects[comp[P(o,5)]]===swordRule);
 assert.ok(targets.some(([,o])=>P(o,120)===1),'the sword is drawn over the hand');
});

const rig=load(new URL('../assets/character/episodes.riv',import.meta.url).pathname);
const story=rig.anims.filter(a=>a.name.startsWith('Story - '));
const keysOf=(a,id,key)=>a.keyed.find(k=>k.id===id)?.props.find(p=>p.key===key)?.frames??[];

test('the eyes only glance: no move turns the eye bone far enough to roll, cross or lose the pupils',()=>{
 // 2260 is the root bone of the eyes, clipped to the whites (scene-kit.mjs EYE_TRAVEL; Fortune, December 2026).
 const rest=keysOf(story.find(a=>a.name==='Story - Reset'),2260,15)[0].v;
 for(const a of story)for(const k of keysOf(a,2260,15))assert.ok(Math.abs(k.v-rest)<=0.05,`${a.name}: eyes turned ${(k.v-rest).toFixed(3)}`);
});

test('a hand turned over is always turned back: every move keys the near hand the right way round',()=>{
 // Applause turns the palm in to meet the other hand; every other move keys it back, so it can't leave the hand
 // mirrored for the next one. The sword moves never turn it: mirrored, the fist would put the blade out the wrong side.
 for(const a of story){const f=keysOf(a,4046,17);assert.ok(f.length,`${a.name} doesn't key the hand's flip`);
  if(a.name==='Story - Applause'){assert.ok(f.every(k=>k.v===-1));continue;}
  assert.ok(f.every(k=>k.v===1),`${a.name} turns the hand over`);}
});

test('no deed move spins a limb round between two keys',()=>{
 // Keys ease in a straight line, so two keys a near-full turn apart spin the limb round in the frames between.
 // Draw and loose's far arm still windmills once at the release (its IK path goes over the top); listed until fixed.
 const known=new Set(['Story - Draw and loose:6721','Story - Draw and loose:7407']);
 for(const m of DEED_MOVES){const a=story.find(x=>x.name==='Story - '+m.name);assert.ok(a,m.name);
  for(const k of a.keyed){if(known.has(`${a.name}:${k.id}`))continue;const f=k.props.find(p=>p.key===15)?.frames??[];
   for(let i=1;i<f.length;i++)assert.ok(Math.abs(f[i].v-f[i-1].v)<Math.PI,`${a.name}: ${k.id} turns ${(f[i].v-f[i-1].v).toFixed(2)} between frames ${f[i-1].f} and ${f[i].f}`);}}
});

test('the sword hand is a closed fist round the grip, and the fist shows on its own',()=>{
 // heldProp 1-3 show the rig's fist with a bottle, a briefcase or a microphone; apply-deeds.mjs widens the fist's own
 // gate so 4 is the bare fist (Fortune, December 2026).
 assert.equal(toRiveAppearance({...defaultAppearance,heldWeapon:SWORD_IN_HAND}).heldProp,SWORD_FIST);
 assert.equal(toRiveAppearance({...defaultAppearance}).heldProp,0);
 const {r,buf,P}=rig,convs=r.objects.filter(o=>/^DataConverter/.test(tname(o.type))&&!/GroupItem|Interpolator/.test(tname(o.type)));
 const convName=i=>{const q=convs[i]?.props.find(q=>q.key===662);return q?str(buf,q.v):'';};
 let owner='',gates=0;
 for(let i=rig.ai;i<rig.la;i++){const o=r.objects[i],t=tname(o.type);
  if(t!=='DataBindContext'){const q=o.props.find(q=>q.key===4);owner=q?str(buf,q.v):'';continue;}
  const path=o.props.find(q=>q.key===588),c=P(o,660);if(!/^Accessory gate - fist-/.test(owner)||!path)continue;
  if(buf[path.v.off+1]!==96)continue;// heldProp
  gates++;assert.equal(convName(c),'Accessory - 4,5,1,0',`${owner} still hides the fist at heldProp ${SWORD_FIST}`);}
 assert.equal(gates,2);
});

test('the sword crosses the fist, blade out past the thumb, and no sword move bends the wrist further than a real one',()=>{
 // The blade came straight out of the knuckles while it lay along the hand (Fortune, December 2026). It now sits across
 // the fist like the rig's microphone, so each move points it by turning the wrist, which only goes so far.
 const sword=rig.r.objects[rig.comp[4111]],at=k=>rig.P(sword,k)??0;
 assert.ok(at(15)<=-1.0&&at(15)>=-1.6,`the sword is at ${at(15).toFixed(2)} to the hand, not across it`);
 assert.ok(Math.hypot(at(13)-38,at(14)+4)<12,'the grip is not in the fist');
 const rest=keysOf(story.find(a=>a.name==='Story - Reset'),4046,15)[0].v;
 for(const name of ['Sword guard','Sword slash','Sword parry','Sword thrust','Raise the sword']){
  const keys=keysOf(story.find(a=>a.name==='Story - '+name),4046,15);assert.ok(keys.length>1,name);
  for(const k of keys)assert.ok(k.v-rest>-0.45&&k.v-rest<0.8,`${name}: the wrist bends ${(k.v-rest).toFixed(2)} at frame ${k.f}`);}
});

// Nothing from the modern world in the Realms (Fortune, December 2026: "Microphone doesn't belong in medieval times").
// The songs are sung to a lute with the near hand closed round its neck, and no deed's scene or the picture on its card
// holds the rig's microphones, guitar or decks, a phone, a burger or a flute of champagne.
test('the songs are played on a lute, with the near hand closed round its neck',async()=>{
 const {FIST_MOVES}=await import('../src/character.mjs');
 assert.equal(actions[M.lute],'Play the lute');assert.ok(FIST_MOVES.has(M.lute));
 assert.equal(toRiveAppearance(defaultAppearance,M.lute).heldProp,SWORD_FIST);
 assert.equal(toRiveAppearance(defaultAppearance,M.nod).heldProp,0);
 for(const id of ids.filter(id=>CASTING[id].t==='song')){const s=deedScene(id);
  assert.ok(s.timeline.some(e=>e.type==='cue'&&e.move===M.lute),`${id}: nobody plays the lute`);}
});
test('no deed card or scene holds a modern prop',async()=>{
 const {activityFor}=await import('../src/classic/stream-activities.mjs');
 const MODERN=new Map([[24,'a phone'],[37,'a phone call'],[46,'a selfie'],[47,'a champagne flute'],[55,'a burger'],[56,'a vlog camera'],[60,'a game controller'],[53,'a revolver'],[54,'a revolver']]);
 for(const id of ids){const a=activityFor(id);if(!a)continue;
  assert.ok(!a.musicMode,`${id}: holds the rig's instrument ${a.musicMode}`);
  for(const m of [...a.combo,a.still??a.combo[0]])assert.ok(!MODERN.has(m),`${id}: ${MODERN.get(m)}`);}
 for(const id of ids)for(const e of deedScene(id).timeline)if(e.type==='cue')assert.ok(!MODERN.has(e.move),`${id}: ${MODERN.get(e.move)} in the scene`);
});
