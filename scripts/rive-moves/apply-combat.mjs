// Adds the fighting and revolver story moves (49 to 54, combat.mjs) to a Rive file that already has the first batch
// (apply.mjs). Run after `npm run rive:moves` on every new export:
//   node scripts/rive-moves/apply-combat.mjs assets/character/episodes.riv
import fs from 'node:fs';import {load,patch,compose} from './patch.mjs';import {BONES} from './moves.mjs';
import {COMBAT_BONES,COMBAT_MOVES,COMBAT_PROPS,COMBAT_HIDDEN} from './combat.mjs';
const path=process.argv[2]??'assets/character/episodes.riv',out=process.argv[3]??path;
const F=load(path);const base=F.comp.length;const bones={...BONES,...COMBAT_BONES};
const reset=F.anims.find(a=>a.name==='Story - Reset');
if(!F.anims.some(a=>a.name==='Story - Fashion poses'))throw Error('Run apply.mjs (npm run rive:moves) on this file first.');
const resolve=id=>typeof id==='string'?(id==='@g'?null:base+(+id.slice(1))):id;
const restVal=(id,key)=>reset.keyed.find(x=>x.id==id)?.props.find(p=>p.key==key)?.frames[0].v??0;
// The toast glass and phone stay hidden; this batch's own props are hidden unless a move shows them.
const glass=F.comp.findIndex(i=>F.r.objects[i].props.some(q=>q.key===4&&q.t===1&&F.buf.toString('utf8',q.v.off,q.v.off+q.v.len)==='Toast glass'));
function tracksFor(m){const names=new Set(m.keys.flatMap(([,k])=>Object.keys(k)));const tracks={};
 for(const [rel,key,val] of COMBAT_HIDDEN)(tracks[base+rel]??={})[key]=[[0,val,0]];
 if(glass>=0)(tracks[glass]??={})[18]=[[0,0,0]];
 for(const n of names){const [id0,key]=bones[n];const id=resolve(id0);let last=restVal(id,key);const fr=[];
  const stepped=key==121||(key==18&&(typeof id0==='string'||n.startsWith('phone')));
  for(const [f,k] of m.keys){if(n in k)last=k[n];fr.push([f,last,stepped?0:2]);}
  if(fr[0][0]!==0)fr.unshift([0,restVal(id,key),2]);(tracks[id]??={})[key]=fr;}
 return tracks;}
const moves=COMBAT_MOVES.map(m=>({id:m.id,anim:compose(F,{name:'Story - '+m.name,dur:m.dur,tracks:tracksFor(m)})}));
fs.writeFileSync(out,patch(F,moves,{components:COMBAT_PROPS,hideInOtherAnims:COMBAT_HIDDEN,reuseEvent:true}));
console.log(`Added ${moves.length} story moves (${moves.map(m=>m.id).join(', ')}) and the revolver to ${out}.`);
