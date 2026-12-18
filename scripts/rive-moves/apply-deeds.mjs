// Adds the deed moves (story actions 70 to 95, deeds.mjs) and their props to a Rive file that already has the earlier
// batches. Part of `npm run rive:moves`, so it runs after every new export:
//   node scripts/rive-moves/apply-deeds.mjs assets/character/episodes.riv [out.riv]
// Each move is a function of the frame; it is sampled every SAMPLE frames into linear keyframes, with the IK in
// scene-kit.mjs keeping the feet planted and the hands on their targets. It also measures where the near hand, the
// sword's point and the held prop are on each move's event frames (DEED_EVENTS) and writes them to
// src/classic/deed-cinema/deed-anchors.json, so the scenes put sparks, coins and foam exactly where they happen.
import fs from 'node:fs';import {load,patch,compose} from './patch.mjs';import {rig} from './rig.mjs';import {str,tname} from './riv.mjs';
const vu=n=>{const o=[];do{let b=n%128;n=Math.floor(n/128);if(n)b|=128;o.push(b);}while(n);return Buffer.from(o);};
import {CH,STEPPED,FACE,solver,curve} from './scene-kit.mjs';
const path=process.argv[2]??'assets/character/episodes.riv',out=process.argv[3]??path;
const mod=await import(process.env.DEED_MOVES?new URL(process.env.DEED_MOVES,`file://${process.cwd()}/`).href:'./deeds.mjs');
const {DEED_CH,DEED_PROPS,DEED_HIDDEN,DEED_MOVES,DEED_EVENTS,DEED_KEY_OTHERS=[],DEED_SETUP=[],SWORD_GRIP={angle:0,at:[0,0]}}=mod;
const SAMPLE=2;
const F=load(path);const base=F.comp.length;
// The sword hand closes into a fist (Fortune, December 2026). heldProp shows the rig's fist from 1 (the water bottle)
// to 3 (the microphone), each with its object; widen the fist's own gate to 4 so heldProp 4 is the bare fist the
// sword's grip passes through (src/character.mjs SWORD_FIST). Same-length id swap, so nothing else in the file moves.
{const {r,buf}=F,convs=[];for(const o of r.objects){const t=tname(o.type);if(/^DataConverter/.test(t)&&!/GroupItem|Interpolator/.test(t))convs.push(o);}
  const named=n=>convs.findIndex(o=>{const q=o.props.find(q=>q.key===662);return q&&str(buf,q.v)===n;});
  const from=named('Accessory - 3,4,1,0'),to=named('Accessory - 4,5,1,0');if(from<0||to<0)throw Error('fist gate converters not found');
  let owner='',swapped=0;
  for(let i=F.ai;i<F.la;i++){const o=r.objects[i],t=tname(o.type);
    if(t!=='DataBindContext'){const q=o.props.find(q=>q.key===4);owner=q?str(buf,q.v):'';continue;}
    if(!/^Accessory gate - fist-/.test(owner))continue;
    const c=o.props.find(q=>q.key===660);if(!c||c.v!==from)continue;// the heldProp gate, not the skin-tone ones
    const old=buf.subarray(c.start,c.end),next=Buffer.concat([vu(660),vu(to)]);
    if(next.length!==old.length)throw Error('converter id changes length');next.copy(buf,c.start);swapped++;}
  if(swapped!==0&&swapped!==2)throw Error(`expected two fist gates, swapped ${swapped}`);}
if(!F.anims.some(a=>a.name==='Story - Paint'))throw Error('Run the earlier batches (npm run rive:moves) on this file first.');
const reset=F.anims.find(a=>a.name==='Story - Reset');
const restVal=(id,key)=>reset.keyed.find(x=>x.id==id)?.props.find(p=>p.key==key)?.frames[0].v;
const R=rig(F);
const rest={};for(const [k,[id,key]] of Object.entries(CH)){const v=restVal(id,key);rest[k]=v??(key===18?0:key===121?0:R.node(id)[{15:'rot',90:'x',91:'y'}[key]]);}
const laugh=F.anims.find(a=>a.name==='Story - Laugh Chuckle');
const mouthIds=laugh.keyed.filter(k=>tname(F.r.objects[F.comp[k.id]].type)==='Image'&&k.props.some(p=>p.key===18)).map(k=>k.id);
const solve=solver(R,rest,mouthIds);
const named=n=>F.comp.findIndex(i=>F.r.objects[i].props.some(q=>q.key===4&&q.t===1&&str(F.buf,q.v)===n));
// Earlier batches' props stay hidden in these moves.
const otherProps=['Toast glass','Revolver','Muzzle flash','Snack','Game controller','Paintbrush'].map(named).filter(i=>i>=0);
const resolve=id=>typeof id==='string'?base+(+id.slice(1)):id;
const channel=k=>/^m\d+$/.test(k)?[+k.slice(1),18]:CH[k]??(DEED_CH[k]&&[resolve(DEED_CH[k][0]),DEED_CH[k][1]]);
const ctx={rest,from(name,ch){const a=F.anims.find(x=>x.name===name);const [id,key]=CH[ch];
  const kp=a.keyed.find(k=>k.id===id)?.props.find(p=>p.key===key);if(!kp)return ()=>rest[ch];
  const keys=kp.frames.map(fr=>[fr.f,fr.v]);if(keys.at(-1)[0]===a.dur)keys.pop();return curve(keys,a.loop?a.dur:0);}};
const posed=(m,f)=>{const p=m.pose(f,ctx);const o=solve(p);for(const k of Object.keys(DEED_CH))if(k in p)o[k]=p[k];
  if('handFlip' in DEED_CH&&!('handFlip' in o))o.handFlip=1;// a move that doesn't turn the hand over keeps it the right way round
  return o;};
function tracksFor(m){
  const frames=[];for(let f=0;f<m.dur;f+=SAMPLE)frames.push(f);frames.push(m.dur);
  const poses=frames.map(f=>posed(m,f));
  const tracks={};
  for(const [rel,key,val] of DEED_HIDDEN)(tracks[base+rel]??={})[key]=[[0,val,0]];
  for(const id of otherProps)(tracks[id]??={})[18]=[[0,0,0]];
  const names=new Set(poses.flatMap(p=>Object.keys(p)));
  for(const n of names){const ch=channel(n);if(!ch)throw Error(`${m.name}: unknown channel ${n}`);const [id,key]=ch;
    const stepped=STEPPED.has(n)||key===18||key===121;
    let fr=[];let last=rest[n]??restVal(id,key)??0;
    poses.forEach((p,i)=>{if(n in p)last=p[n];fr.push([frames[i],last,stepped?0:1]);});
    // A rotation solved near its rest angle can come out a full turn away from the sample before it (an arm swinging
    // overhead crosses ±π). Keys are eased in a straight line, so that jump spun the limb round in the frame between
    // (the sword raise, December 2026): keep each sample within half a turn of the last.
    if(key===15&&!stepped){const near=fr.map(k=>[...k]);
      for(let i=1;i<near.length;i++){let v=near[i][1];const p=near[i-1][1];while(v-p>Math.PI)v-=2*Math.PI;while(v-p<-Math.PI)v+=2*Math.PI;near[i][1]=v;}
      // Unless the limb really goes all the way round, when it has to end where it rests for the blend out.
      if(Math.abs(near.at(-1)[1]-fr.at(-1)[1])<1e-6)fr=near;else console.warn(`${m.name}: ${n} goes all the way round`);}
    if(stepped)fr=fr.filter((k,i)=>i===0||k[1]!==fr[i-1][1]);
    else fr=fr.filter((k,i)=>{if(i===0||i===fr.length-1)return true;const a=fr[i-1],b=fr[i+1];
      return Math.abs(a[1]+(b[1]-a[1])*(k[0]-a[0])/(b[0]-a[0])-k[1])>1e-4;});
    (tracks[id]??={})[key]=fr;}
  return tracks;}
const moves=DEED_MOVES.map(m=>({id:m.id,exit:!m.loop&&!m.hold,anim:compose(F,{name:'Story - '+m.name,dur:m.dur,loop:m.loop?1:0,tracks:tracksFor(m)})}));
fs.writeFileSync(out,patch(F,moves,{components:DEED_PROPS,hideInOtherAnims:DEED_HIDDEN,keyInOtherAnims:DEED_KEY_OTHERS,setup:DEED_SETUP,reuseEvent:true}));
console.log(`Added ${moves.length} deed moves (${moves.map(m=>m.id).join(', ')}) to ${out}.`);

// Where things are on the event frames, in artboard units (the Main artboard is 1200 × 1250 with its origin 30% in).
const SWORD=262;// along the rig's sword from the middle of its grip: where its blows land (SWORD_GRIP sets it in the hand)
const PROP_REACH={bowFull:92,purse:75,bread:86,candle:56,notice:70,wand:120,tankard:60,drumstick:84,map:110,quill:30,hammer:104,lantern:60};
function at(m,f){
  const o=posed(m,f),ov={};
  for(const [k,v] of Object.entries(o)){const ch=CH[k];if(!ch)continue;const [id,key]=ch;if(key===15)(ov[id]??={}).rot=v;else if(key===90)(ov[id]??={}).x=v;else if(key===91)(ov[id]??={}).y=v;}
  const hand=CH.aH[0],wm=R.world(hand,ov),wrist=[wm[4],wm[5]],ang=Math.atan2(wm[1],wm[0]);
  const along=d=>[+(wrist[0]+Math.cos(ang)*d).toFixed(1),+(wrist[1]+Math.sin(ang)*d).toFixed(1)];
  const held=Object.keys(PROP_REACH).find(k=>o[k]===1||m.pose(f,ctx)[k]===1);
  const sword=R.apply(wm,[SWORD_GRIP.at[0]+Math.cos(SWORD_GRIP.angle)*SWORD,SWORD_GRIP.at[1]+Math.sin(SWORD_GRIP.angle)*SWORD]).map(v=>+v.toFixed(1));
  return {wrist:wrist.map(v=>+v.toFixed(1)),hand:along(60),sword,...(held?{prop:along(PROP_REACH[held]),held}:{})};
}
if(!process.env.DEED_MOVES){
  const anchors={artboard:{width:1200,height:1250,originX:0.3,originY:0},moves:{}};
  for(const m of DEED_MOVES){const ev=DEED_EVENTS[m.id];if(!ev)continue;
    anchors.moves[m.id]=Object.fromEntries(Object.entries(ev).map(([name,f])=>[name,{frame:f,seconds:+(f/60).toFixed(3),...at(m,f)}]));}
  fs.writeFileSync(new URL('../../src/classic/deed-cinema/deed-anchors.json',import.meta.url),JSON.stringify(anchors,null,1)+'\n');
  console.log('Wrote src/classic/deed-cinema/deed-anchors.json');
}
