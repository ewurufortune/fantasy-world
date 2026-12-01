// Adds the scene moves (story actions 55 to 63, scene.mjs) and their props to a Rive file that already has the first
// two batches (apply.mjs, apply-combat.mjs). Part of `npm run rive:moves`, so it runs after every new export:
//   node scripts/rive-moves/apply-scene.mjs assets/character/episodes.riv [out.riv]
// Each move is a function of the frame; it is sampled every SAMPLE frames into linear keyframes, with the IK in
// scene-kit.mjs keeping the feet planted and the hands on their targets.
import fs from 'node:fs';import {load,patch,compose} from './patch.mjs';import {rig} from './rig.mjs';import {str,tname} from './riv.mjs';
import {CH,STEPPED,FACE,solver,curve} from './scene-kit.mjs';
const path=process.argv[2]??'assets/character/episodes.riv',out=process.argv[3]??path;
const mod=await import(process.env.SCENE_MOVES?new URL(process.env.SCENE_MOVES,`file://${process.cwd()}/`).href:'./scene.mjs');
const {SCENE_CH,SCENE_PROPS,SCENE_HIDDEN,SCENE_MOVES}=mod;
const SAMPLE=2;
const F=load(path);const base=F.comp.length;
if(!F.anims.some(a=>a.name==='Story - Shoot revolver'))throw Error('Run apply.mjs and apply-combat.mjs (npm run rive:moves) on this file first.');
const reset=F.anims.find(a=>a.name==='Story - Reset');
const restVal=(id,key)=>reset.keyed.find(x=>x.id==id)?.props.find(p=>p.key==key)?.frames[0].v;
const R=rig(F);
const rest={};for(const [k,[id,key]] of Object.entries(CH)){const v=restVal(id,key);rest[k]=v??(key===18?0:key===121?0:R.node(id)[{15:'rot',90:'x',91:'y'}[key]]);}
// Mouth pictures: the images Story - Laugh Chuckle switches.
const laugh=F.anims.find(a=>a.name==='Story - Laugh Chuckle');
const mouthIds=laugh.keyed.filter(k=>tname(F.r.objects[F.comp[k.id]].type)==='Image'&&k.props.some(p=>p.key===18)).map(k=>k.id);
const solve=solver(R,rest,mouthIds);
const named=n=>F.comp.findIndex(i=>F.r.objects[i].props.some(q=>q.key===4&&q.t===1&&str(F.buf,q.v)===n));
// Earlier batches' props stay hidden.
const otherProps=['Toast glass','Revolver','Muzzle flash'].map(named).filter(i=>i>=0);
const resolve=id=>typeof id==='string'?base+(+id.slice(1)):id;
const channel=k=>k.startsWith('m')&&/^m\d+$/.test(k)?[+k.slice(1),18]:CH[k]??(SCENE_CH[k]&&[resolve(SCENE_CH[k][0]),SCENE_CH[k][1]]);

// Lets a move borrow an existing animation's curves (the vlog walk reuses Walking's legs): ctx.from('walking','tA')(f).
const ctx={rest,from(name,ch){const a=F.anims.find(x=>x.name===name);const [id,key]=CH[ch];
  const kp=a.keyed.find(k=>k.id===id)?.props.find(p=>p.key===key);if(!kp)return ()=>rest[ch];
  const keys=kp.frames.map(fr=>[fr.f,fr.v]);if(keys.at(-1)[0]===a.dur)keys.pop();return curve(keys,a.loop?a.dur:0);}};
function tracksFor(m){
  const frames=[];for(let f=0;f<m.dur;f+=SAMPLE)frames.push(f);frames.push(m.dur);
  const poses=frames.map(f=>{const p=m.pose(f,ctx);const o=solve(p);for(const k of Object.keys(SCENE_CH))if(k in p)o[k]=p[k];return o;});
  const tracks={};
  for(const [rel,key,val] of SCENE_HIDDEN)(tracks[base+rel]??={})[key]=[[0,val,0]];
  for(const id of otherProps)(tracks[id]??={})[18]=[[0,0,0]];
  const names=new Set(poses.flatMap(p=>Object.keys(p)));
  for(const n of names){const ch=channel(n);if(!ch)throw Error(`${m.name}: unknown channel ${n}`);const [id,key]=ch;
    const stepped=STEPPED.has(n)||key===18||key===121;
    let fr=[];let last=rest[n]??restVal(id,key)??0;
    poses.forEach((p,i)=>{if(n in p)last=p[n];fr.push([frames[i],last,stepped?0:1]);});
    if(stepped)fr=fr.filter((k,i)=>i===0||k[1]!==fr[i-1][1]);
    else fr=fr.filter((k,i)=>{if(i===0||i===fr.length-1)return true;const a=fr[i-1],b=fr[i+1];// drop keys on a straight line
      return Math.abs(a[1]+(b[1]-a[1])*(k[0]-a[0])/(b[0]-a[0])-k[1])>1e-4;});
    (tracks[id]??={})[key]=fr;}
  return tracks;}
const moves=SCENE_MOVES.map(m=>({id:m.id,exit:!m.loop,anim:compose(F,{name:'Story - '+m.name,dur:m.dur,loop:m.loop?1:0,tracks:tracksFor(m)})}));
// Other story moves that don't set the face themselves get the resting mouth and neutral brows, and hide this
// batch's props, so an interrupted scene move can't leave them on.
const closeMouth=[...Object.entries(FACE.mouthOff).map(([id,v])=>[id-base,18,v]),
  ...Object.entries(FACE.expression).map(([n,id])=>[id-base,18,n==='neutral'?1:0])];
fs.writeFileSync(out,patch(F,moves,{components:SCENE_PROPS,hideInOtherAnims:[...SCENE_HIDDEN,...closeMouth],reuseEvent:true}));
console.log(`Added ${moves.length} scene moves (${moves.map(m=>m.id).join(', ')}) to ${out}.`);
